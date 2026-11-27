/**
 * estudoComercialService.js — EPIC-CORE-001 (Consolidação da Jornada Comercial)
 *
 * Fachada pública + Data Access Layer do núcleo comercial único "Estudo
 * Comercial" — ver docs/crm/anexos/ESTUDO_COMERCIAL.md. Camada de IO
 * (PocketBase) + orquestração de versionamento (mirror do padrão já
 * comprovado em `usePlanoAssistencial.js` / `contratosService.planos`).
 *
 * REGRA DE OURO: nenhuma tela deve calcular precificação diretamente. Toda
 * tela que precisa de um valor chama `estudoComercialService.calcularEPersistir`
 * (que delega a `estudoComercialEngine` → `pricingEngine`, nunca reimplementa)
 * e lê o resultado a partir do Estudo Comercial persistido.
 *
 * Consumidores devem importar exclusivamente daqui — nunca de
 * `@/lib/estudoComercialEngine` diretamente (mesmo princípio de
 * `comercialService.js`/ADR-D017).
 *
 * TASK-CRM-003 (2026-07-05) — tratamento de erro definitivo: este Service é
 * consumido diretamente por `leadService.converterParaEstudoComercial` (única
 * conversão permitida do CRM de Leads) e por `EstudoComercialFormModal`/
 * `PropostaFormModal`. Antes desta correção, nenhuma função tinha try/catch —
 * qualquer falha real do PocketBase (rede, schema, permissão) escapava crua,
 * quebrando a mesma cadeia que motivou a correção de `leadService.js` em
 * TASK-CRM-002. Adotado exatamente o mesmo padrão (`comTratamentoDeErro` +
 * `getPbErrorMessage`) — nunca uma segunda implementação divergente.
 */
import pb from '@/lib/pocketbaseClient';
import { listaLimitada, primeiro } from '@/lib/pbClient';
import {
  calcularPrecificacaoEstudo,
  proximaVersaoEstudo,
  decidirVersoesParaDesativar,
  criarEntradaTimeline,
  validarPublicacaoComoProposta,
  validarIdentificacaoEstudo,
} from '@/lib/estudoComercialEngine';
import { EC_ERROR_CODES, resultadoSucesso, resultadoErro } from '@/lib/estudoComercialEngine/errorCodes';
import {
  eventBus,
  estudoComercialCriado,
  estudoAtualizado,
  simulacaoCriada,
  planoEstudoAlterado,
  pricingCalculado,
  propostaPublicada,
} from '@/lib/domainEvents';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

const COL = 'estudos_comerciais';
const hoje = () => new Date().toISOString();

/**
 * Envolve uma operação assíncrona capturando qualquer exceção do PocketBase
 * (rede, schema, permissão) — nunca deixa escapar crua para a UI. Mesmo
 * wrapper de `leadService.js` (TASK-CRM-002) — nunca reimplementar um segundo
 * formato de tratamento de erro.
 */
async function comTratamentoDeErro(operacao, fn) {
  try {
    return await fn();
  } catch (err) {
    const status = err?.status ?? err?.response?.status ?? null;
    const pbResponse = err?.response ?? err?.data ?? null;
    console.error(`[estudoComercialService] Falha em "${operacao}" — status:${status ?? 'n/d'}`, {
      status, pocketbaseResponse: pbResponse, message: err?.message, stack: err?.stack,
    });
    return resultadoErro('EC_IO', getPbErrorMessage(err, 'Erro ao salvar Estudo Comercial.'), {
      status, original: pbResponse ?? err?.message ?? String(err),
    });
  }
}

// ── DAL — leitura ─────────────────────────────────────────────────────────────

export const listar = (opcoes = {}) =>
  listaLimitada(COL, 500, { sort: '-created', $autoCancel: false, ...opcoes });

export const buscarPorId = (id, opcoes = {}) =>
  pb.collection(COL).getOne(id, { $autoCancel: false, ...opcoes });

/** Busca a versão mais recente de um numero_estudo (mirror de planos.buscarUltimaVersao). */
export const buscarUltimaVersao = (numeroEstudo) =>
  primeiro(COL, { filter: `numero_estudo = "${numeroEstudo}"`, sort: '-versao', $autoCancel: false });

/** Busca a versão vigente de um numero_estudo — a que o restante do sistema deve consumir. */
export const buscarVigente = (numeroEstudo) =>
  primeiro(COL, { filter: `numero_estudo = "${numeroEstudo}" && vigente = true`, $autoCancel: false });

/** Lista versões vigentes de um numero_estudo (para garantir a invariante de unicidade). */
const listarVigentesPorNumero = (numeroEstudo, excluirId) =>
  listaLimitada(COL, 20, {
    filter: `numero_estudo = "${numeroEstudo}" && vigente = true${excluirId ? ` && id != "${excluirId}"` : ''}`,
    $autoCancel: false,
  });

// ── Geração de identificador ──────────────────────────────────────────────────

/**
 * Gera número do EC: EC-DDMMAAAA-NNN (ADR-D030, sequencial diário; BUG-019: 4→3 dígitos).
 */
async function gerarNumeroEstudo() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const aaaa = String(d.getFullYear());
  const prefixo = `EC-${dd}${mm}${aaaa}-`;

  try {
    const existentes = await listaLimitada(COL, 1, {
      filter: `numero_estudo ~ "${prefixo}"`,
      sort: '-numero_estudo',
      $autoCancel: false,
    });
    if (existentes.length > 0) {
      const ultimo = existentes[0].numero_estudo;
      const seq = parseInt(ultimo.split('-').pop(), 10) || 0;
      return `${prefixo}${String(seq + 1).padStart(3, '0')}`;
    }
  } catch { /* fallback */ }
  return `${prefixo}001`;
}

// ── Invariante de versionamento (mirror de garantirUmaVigente) ───────────────

async function garantirUmaVigente(numeroEstudo, vigenteId) {
  const outras = await listarVigentesPorNumero(numeroEstudo, vigenteId);
  const idsParaDesativar = decidirVersoesParaDesativar(outras, vigenteId);
  for (const id of idsParaDesativar) {
    await pb.collection(COL).update(id, { vigente: false }, { $autoCancel: false });
  }
}

// ── Criação e versionamento ───────────────────────────────────────────────────

/**
 * Cria um novo Estudo Comercial (versão 1). Ponto de entrada oficial para a
 * abertura de uma jornada comercial — usado pelo `EstudoComercialFormModal`
 * (redirecionado a partir do botão "Novo Paciente", ver ESTUDO_COMERCIAL.md).
 *
 * @param {{ pacienteNomeReferencia?, cidade?, origem?, leadReferencia?,
 *   responsavelReferencia?, observacoes?, responsavelAtual?, criadoPor? }} dados
 */
export async function criarEstudo(dados = {}) {
  const numeroEstudo = dados.numeroEstudo || await gerarNumeroEstudo();
  const versao = 1;
  const validacao = validarIdentificacaoEstudo({ numero_estudo: numeroEstudo, versao });
  if (!validacao.ok) return validacao;

  return comTratamentoDeErro('criarEstudo', async () => {
    const timeline = [criarEntradaTimeline({
      evento: 'Estudo Comercial criado', autor: dados.criadoPor, quando: hoje(),
    })];

      // TASK-HML-004: origem do EC é select com enum fixo — usar fallback se valor não reconhecido
      const ORIGENS_EC_VALIDAS = ['whatsapp', 'instagram', 'telefone', 'google', 'site', 'indicacao', 'parceiro', 'hospital', 'medico', 'manual'];
      const origemValida = ORIGENS_EC_VALIDAS.includes(dados.origem) ? dados.origem : 'manual';

      const payload = {
      numero_estudo: numeroEstudo,
      versao,
      vigente: true,
      status: 'em_andamento',
      origem: origemValida,
      ...(dados.lead_id ? { lead_id: dados.lead_id } : {}),
      ...(dados.cliente_id ? { cliente_id: dados.cliente_id } : {}),
      lead_referencia: dados.leadReferencia || {},
      responsavel_referencia: dados.responsavelReferencia || {},
      paciente_nome_referencia: dados.pacienteNomeReferencia || dados.paciente_nome || '',
      cidade: dados.cidade || '',
      // TASK-CRM-004/HML-001: campos do pré-cadastro (zero redigitação Lead→EC)
      // Campos select/date usam || null; o nome de referência do paciente
      // é persistido exclusivamente em `paciente_nome_referencia` (PostgREST
      // rejeita colunas inexistentes em `estudos_comerciais`).
      paciente_idade: dados.paciente_idade || null,
      paciente_sexo: dados.paciente_sexo || null,
      paciente_data_nascimento: dados.paciente_data_nascimento || null,
      paciente_telefone: dados.paciente_telefone || '',
      paciente_endereco: dados.paciente_endereco || '',
      paciente_cidade: dados.paciente_cidade || dados.cidade || '',
      paciente_estado: dados.paciente_estado || '',
      paciente_cep: dados.paciente_cep || '',
      paciente_bairro: dados.paciente_bairro || '',
      paciente_complemento: dados.paciente_complemento || '',
      paciente_ponto_referencia: dados.paciente_ponto_referencia || '',
      hipotese_diagnostica: dados.hipotese_diagnostica || '',
      mobilidade: dados.mobilidade || null,
      cognicao: dados.cognicao || null,
      condicoes: dados.condicoes || [],
      equipamentos: dados.equipamentos || [],
      riscos: dados.riscos || [],
      medicamentos: dados.medicamentos || [],
      cuidados_especiais: dados.cuidados_especiais || '',
      rotina_paciente: dados.rotina_paciente || '',
      ambiente_domiciliar: dados.ambiente_domiciliar || '',
      observacoes_clinicas: dados.observacoes_clinicas || '',
      tipo_atendimento: dados.tipo_atendimento || null,
      data_prevista_inicio: dados.data_prevista_inicio || null,
      urgencia: dados.urgencia || null,
      preferencias_familiares: dados.preferencias_familiares || '',
      // Campos existentes preservados
      avaliacao_inicial: {},
      plano_assistencial_estudo: {},
      simulacoes: [],
      cenario_escolhido_index: null,
      pricing_atual: {},
      memoria_calculo: {},
      observacoes: dados.observacoes || '',
      documentos: [],
      responsavel_atual: dados.responsavelAtual || '',
      criado_por: dados.criadoPor || '',
      timeline,
    };

    const registro = await pb.collection(COL).create(payload, { $autoCancel: false });
    eventBus.publish(estudoComercialCriado({ estudoId: registro.id, numeroEstudo, origem: payload.origem, operadorId: dados.criadoPor }));
    return resultadoSucesso(registro);
  });
}

/**
 * Cria a PRÓXIMA versão de um Estudo Comercial existente — mirror de
 * `usePlanoAssistencial.criarNovaVersao`: herda os dados da versão base,
 * marca a anterior como não-vigente, garante unicidade.
 */
export async function criarNovaVersao(numeroEstudo, overrides = {}) {
  return comTratamentoDeErro('criarNovaVersao', async () => {
    const base = await buscarUltimaVersao(numeroEstudo);
    if (!base) return resultadoErro(EC_ERROR_CODES.EC006);

    const versao = proximaVersaoEstudo(base.versao);
    const timeline = [
      ...(Array.isArray(base.timeline) ? base.timeline : []),
      criarEntradaTimeline({ evento: `Nova versão criada (v${versao})`, autor: overrides.criadoPor, quando: hoje() }),
    ];

    const payload = {
      numero_estudo: numeroEstudo,
      versao,
      vigente: true,
      status: overrides.status || base.status,
      origem: base.origem,
      // BUG-COM-014 (Fase Final de Homologação, 2026-07-21): esta versão nova
      // é um REGISTRO NOVO no PocketBase (mesmo padrão do BUG-COM-011) — o
      // payload copiava `lead_referencia`/`responsavel_referencia` (snapshots
      // denormalizados) mas não os FKs reais `lead_id`/`cliente_id`/
      // `visita_tecnica_id`. Resultado ao vivo: `ATIVACAO_CONTRATO` busca
      // `estudo.lead_id` para carregar o Lead e montar o Cliente — com
      // `lead_id` vazio na versão vigente após qualquer edição que dispare
      // versionamento, `criarClienteDeAtivacaoWF` recebia um Lead `{}` e
      // falhava em CL001 ("Nome do cliente é obrigatório"), sem nunca
      // enviar a requisição de criação — Contrato ficava sem Cliente/
      // Paciente. Uma nova versão é a MESMA linhagem, não um fork: os FKs
      // devem migrar junto, como `vigente` já migra.
      lead_id: base.lead_id,
      cliente_id: base.cliente_id,
      visita_tecnica_id: base.visita_tecnica_id,
      lead_referencia: base.lead_referencia,
      responsavel_referencia: base.responsavel_referencia,
      paciente_nome_referencia: base.paciente_nome_referencia,
      cidade: base.cidade,
      avaliacao_inicial: base.avaliacao_inicial,
      plano_assistencial_estudo: base.plano_assistencial_estudo,
      simulacoes: base.simulacoes,
      cenario_escolhido_index: base.cenario_escolhido_index,
      pricing_atual: base.pricing_atual,
      memoria_calculo: base.memoria_calculo,
      observacoes: base.observacoes,
      documentos: base.documentos,
      responsavel_atual: base.responsavel_atual,
      criado_por: base.criado_por,
      timeline,
      ...overrides.dados,
    };

    const nova = await pb.collection(COL).create(payload, { $autoCancel: false });
    await pb.collection(COL).update(base.id, { vigente: false }, { $autoCancel: false });
    await garantirUmaVigente(numeroEstudo, nova.id);

    // BUG-COM-011 (Fase Final de Homologação, 2026-07-21): versionar o Estudo
    // Comercial cria um REGISTRO NOVO (`nova.id` acima) — os Cenários
    // (`estudos_comerciais_simulacoes`) continuavam apontando para o
    // `estudo_comercial_id` da versão ANTERIOR (agora `vigente:false`), que
    // nunca mais é consultada por `listarPorEstudo`/`carregarCenariosPersistidos`
    // (ambos filtram pela versão vigente atual). Resultado: em qualquer
    // Proposta com precificação ativa no formulário principal + Cenários
    // (Base e/ou variações), TODO "Salvar Alterações" reabria a próxima vez
    // com "Nenhum cenário ainda" — os Cenários não eram apagados, ficavam
    // órfãos, presos na versão anterior, invisíveis para sempre. Uma nova
    // versão do Estudo Comercial é a MESMA linhagem (não um fork) — os
    // Cenários devem migrar junto, do mesmo jeito que `vigente` já migra.
    try {
      const cenariosDaVersaoAnterior = await pb.collection('estudos_comerciais_simulacoes').getFullList({
        filter: `estudo_comercial_id = "${base.id}"`,
        $autoCancel: false,
      });
      for (const c of cenariosDaVersaoAnterior) {
        await pb.collection('estudos_comerciais_simulacoes').update(c.id, { estudo_comercial_id: nova.id }, { $autoCancel: false });
      }
    } catch (cenErr) {
      // Não-fatal (mesmo padrão do resto do arquivo): a nova versão do EC já
      // foi criada e marcada vigente — uma falha aqui não deve desfazer isso,
      // só fica registrada para investigação.
      console.error('[estudoComercialService] Falha ao migrar Cenários para a nova versão do EC:', cenErr);
    }

    eventBus.publish(estudoAtualizado({ estudoId: nova.id, numeroEstudo, versao, operadorId: overrides.criadoPor }));
    return resultadoSucesso(nova);
  });
}

/** Atualiza campos da versão vigente (edição, sem criar nova versão). */
export async function atualizarEstudo(id, patch = {}, operadorId) {
  return comTratamentoDeErro('atualizarEstudo', async () => {
    const atual = await buscarPorId(id);
    const timeline = [
      ...(Array.isArray(atual.timeline) ? atual.timeline : []),
      criarEntradaTimeline({ evento: 'Estudo atualizado', autor: operadorId, quando: hoje() }),
    ];
    const registro = await pb.collection(COL).update(id, { ...patch, timeline }, { $autoCancel: false });
    eventBus.publish(estudoAtualizado({ estudoId: id, numeroEstudo: registro.numero_estudo, versao: registro.versao, operadorId }));
    return resultadoSucesso(registro);
  });
}

// ── Simulações / Plano Assistencial (estudo) ─────────────────────────────────

/** Adiciona um cenário à lista de simulações do Estudo (não recalcula — o valor já vem calculado). */
export async function registrarSimulacao(id, cenario, operadorId) {
  return comTratamentoDeErro('registrarSimulacao', async () => {
    const atual = await buscarPorId(id);
    const simulacoes = [...(Array.isArray(atual.simulacoes) ? atual.simulacoes : []), cenario];
    const timeline = [
      ...(Array.isArray(atual.timeline) ? atual.timeline : []),
      criarEntradaTimeline({ evento: 'Simulação adicionada', autor: operadorId, quando: hoje() }),
    ];
    const registro = await pb.collection(COL).update(id, { simulacoes, status: 'simulacao', timeline }, { $autoCancel: false });
    eventBus.publish(simulacaoCriada({ estudoId: id, cenarioIndex: simulacoes.length - 1, operadorId }));
    return resultadoSucesso(registro);
  });
}

/** Atualiza o Plano Assistencial (estudo/hipótese) — nunca o Plano Oficial (ver ESTUDO_COMERCIAL.md). */
export async function atualizarPlanoEstudo(id, planoEstudo, operadorId) {
  return comTratamentoDeErro('atualizarPlanoEstudo', async () => {
    const registro = await pb.collection(COL).update(id, { plano_assistencial_estudo: planoEstudo }, { $autoCancel: false });
    eventBus.publish(planoEstudoAlterado({ estudoId: id, operadorId }));
    return resultadoSucesso(registro);
  });
}

// ── Precificação — ÚNICO ponto de cálculo consumido pela UI ─────────────────

/**
 * Calcula (via estudoComercialEngine → pricingEngine, nunca reimplementa) e
 * PERSISTE o resultado no Estudo Comercial. Esta é a única função que a UI
 * (PropostaFormModal, futuras telas de Simulação) deve chamar para obter um
 * valor oficial — o resultado nunca deve ser recalculado por outro módulo.
 */
export async function calcularEPersistir(id, entradaPricing, operadorId) {
  const resultado = calcularPrecificacaoEstudo(entradaPricing);
  if (!resultado.ok) return resultado;

  return comTratamentoDeErro('calcularEPersistir', async () => {
    const atual = await buscarPorId(id);
    const timeline = [
      ...(Array.isArray(atual.timeline) ? atual.timeline : []),
      criarEntradaTimeline({ evento: 'Precificação calculada', autor: operadorId, quando: hoje() }),
    ];
    const registro = await pb.collection(COL).update(id, {
      pricing_atual: resultado.dados,
      memoria_calculo: resultado.dados.memoriaCalculo,
      status: 'precificado',
      timeline,
    }, { $autoCancel: false });

    eventBus.publish(pricingCalculado({
      estudoId: id, valorMensal: resultado.dados.valorMensal, tipoAtendimento: resultado.dados.tipoEscala, operadorId,
    }));
    return resultadoSucesso({ estudo: registro, precificacao: resultado.dados });
  });
}

/**
 * Persiste um resultado de precificação JÁ CALCULADO (não invoca o engine de
 * novo) — usado quando a tela já mantém uma prévia ao vivo (ex.:
 * `PropostaFormModal`, que chama `pricingService.calcularPrecificacaoProposta`
 * a cada tecla apenas para feedback visual) e só precisa gravar o resultado
 * final no Estudo Comercial no momento do Save, sem recalcular uma segunda
 * vez. Ver ESTUDO_COMERCIAL.md §"Modelo transitório: cálculo único, dupla
 * escrita".
 */
export async function persistirPrecificacaoCalculada(id, dadosPricingJaCalculado, operadorId) {
  return comTratamentoDeErro('persistirPrecificacaoCalculada', async () => {
    const atual = await buscarPorId(id);
    const timeline = [
      ...(Array.isArray(atual.timeline) ? atual.timeline : []),
      criarEntradaTimeline({ evento: 'Precificação persistida (calculada previamente)', autor: operadorId, quando: hoje() }),
    ];
    const registro = await pb.collection(COL).update(id, {
      pricing_atual: dadosPricingJaCalculado,
      memoria_calculo: dadosPricingJaCalculado.memoriaCalculo || {},
      status: 'precificado',
      timeline,
    }, { $autoCancel: false });

    eventBus.publish(pricingCalculado({
      estudoId: id, valorMensal: dadosPricingJaCalculado.valorMensal, tipoAtendimento: dadosPricingJaCalculado.tipoEscala, operadorId,
    }));
    return resultadoSucesso(registro);
  });
}

// ── Publicação como Proposta ──────────────────────────────────────────────────

/**
 * Vincula uma Proposta já criada à versão vigente do Estudo Comercial e
 * marca o Estudo como "publicado". Não cria a Proposta (isso continua sendo
 * responsabilidade de `PropostaFormModal`/`propostasService`) — apenas
 * formaliza a referência Estudo→Proposta e fecha o ciclo de precificação.
 */
export async function publicarComoProposta(estudoId, propostaId, operadorId) {
  return comTratamentoDeErro('publicarComoProposta', async () => {
    const estudo = await buscarPorId(estudoId);
    const validacao = validarPublicacaoComoProposta(estudo);
    if (!validacao.ok) return validacao;

    const timeline = [
      ...(Array.isArray(estudo.timeline) ? estudo.timeline : []),
      criarEntradaTimeline({ evento: `Publicado como Proposta ${propostaId}`, autor: operadorId, quando: hoje() }),
    ];
    const registro = await pb.collection(COL).update(estudoId, { status: 'publicado', timeline }, { $autoCancel: false });
    eventBus.publish(propostaPublicada({ estudoId, propostaId, estudoVersao: estudo.versao, operadorId }));
    return resultadoSucesso(registro);
  });
}

export const estudoComercialService = {
  listar, buscarPorId, buscarUltimaVersao, buscarVigente,
  criarEstudo, criarNovaVersao, atualizarEstudo,
  registrarSimulacao, atualizarPlanoEstudo,
  calcularEPersistir, persistirPrecificacaoCalculada, publicarComoProposta,
};

export { EC_ERROR_CODES };
