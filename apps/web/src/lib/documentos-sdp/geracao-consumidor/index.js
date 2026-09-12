/**
 * documentos-sdp/geracao-consumidor · index.js
 *
 * B13 — Cutover Final: ponto único de geração via SDP para consumidores
 * reais com template FIXO e conhecido (nunca escolhido pelo usuário entre
 * uma lista aberta — esses continuam no motor legado, ver
 * `B13_CUTOVER_FINAL.md`). Hoje: `ContratoViewModal` (botão "Gerar
 * PDF/Word"), `PropostaViewModal` (idem) e as duas gerações automáticas de
 * `workflowExecutor.js` (`gerarDocumentoPropostaWF`/`gerarDocumentoContratoWF`).
 *
 * DESENHO — preserva 100% o contrato de persistência/auditoria/workflow que
 * `DocumentEngine.generate()` já garantia (mesma collection
 * `documentos_gerados`, mesmos campos, mesmo `doc_historico`, mesmo evento
 * de domínio `documentoGerado`) — o que muda é EXCLUSIVAMENTE a etapa de
 * RENDERIZAÇÃO: em vez de `templates`(HTML legado) + `documentContextBuilder`
 * + `resolverPlaceholders` legados, usa o Template Registry persistente +
 * Context Builder oficial + Placeholder Engine da SDP (`@/lib/sdp`).
 *
 * SDP CUTOVER FINAL — Etapa 3 (2026-07-22): removida a última consulta a
 * `templates` (collection legada) que ainda existia aqui — servia
 * exclusivamente para preencher `documentos_gerados.template_id`, de onde
 * `useContratoDocumentos.fetchContratoDocumentos` e outros consumidores
 * liam `expand.template_id.categoria`/`.nome` para categorizar/exibir
 * documentos. Essa informação (categoria, nome) já está disponível em
 * memória neste módulo via `resumoTemplate` (resultado de `registry.listar()`
 * — SDP Template Registry, `sdp_templates.categoria`), sem nenhuma consulta
 * adicional ao banco. Agora é gravada diretamente como snapshot de primeira
 * classe (`categoria_documento`, `codigo_template_sdp`, `template_nome_snapshot`
 * — migration 155), tornando `documentos_gerados` autossuficiente.
 * `template_id` (relation legada) deixa de ser populado em documentos novos
 * — o campo permanece no schema só para preservar o histórico de documentos
 * gerados antes deste cutover (nunca mais escrito, nunca mais consultado em
 * runtime; ver migration 156 para o backfill one-time desses registros
 * antigos). `templates` deixa de ser tocada por este módulo em qualquer
 * hipótese — nem para renderizar (já era assim), nem para categorizar
 * (mudança desta etapa).
 *
 * Vive fora de `lib/sdp/` (SC-ARQ-02 · CT-04) — importa exclusivamente a
 * fachada pública `@/lib/sdp` + os módulos de wiring já existentes
 * (`context-builder/`, `registry-persistencia/`, `marca-organizacao/`),
 * nunca `lib/sdp/engine|dds|platform` diretamente.
 */
import pb from '@/lib/pocketbaseClient';
import { SDP } from '@/lib/sdp';
import { criarRegistryPersistente } from '../registry-persistencia/index.js';
import { montarContextoDocumental } from '../context-builder/index.js';
// SDP-PO-012 (Checkpoint D): a geração de documentos passa a resolver a
// marca pelo caminho DOCUMENTAL (`resolverMarcaDocumental` — logo vem
// exclusivamente de `organization_settings.logo_documentos`, migration 186;
// sem ele, BLOQUEIA com `LogoDocumentalAusenteError`). Também injeta os
// assinantes institucionais nos extras de todo mapper (ver passo 3 abaixo).
import { resolverMarcaDocumental, obterAssinantesInstitucionais } from '../marca-organizacao/index.js';
// C26 (PD-03): o import de `podeGerarDocumento` saiu junto com o gate de
// Estado Operacional — ver o bloco "1." no corpo de `gerarDocumentoViaSdp`.
import { eventBus, documentoGerado } from '@/lib/domainEvents';
import { criarDocumentoLogico, apontarVersaoAtual, localizarUltimaVersaoGerada } from '@/lib/documentoLogicoWritePath.js';
import { logTelemetryEvent } from '@/services/telemetryService.js';
// SDP-PO-013 (pipeline canônico, 13/08/2026): apresentação editorial da
// emissão em branco — Field vazio vira linha de preenchimento manual,
// Section que ficaria totalmente vazia é omitida (§12 do comando do PO).
import { aplicarApresentacaoEmBranco } from './apresentacaoEmBranco.js';

// ── Proposta Comercial: pipeline legado DESATIVADO (SDP-PO-014) ──────────
//
// A Proposta deixou de ser emitida por este funil. Ela tem camada
// documental própria (`@/lib/documentos-premium`), com view-model canônico,
// paginação decidida uma vez e renderizadores próprios para HTML e DOCX.
//
// Esta guarda existe porque desativar o template no banco (migration 203)
// impede a emissão, mas produziria a mensagem genérica "modelo não
// encontrado" — que é indistinguível de um template ausente por engano.
// Aqui o caminho legado falha dizendo exatamente o que aconteceu e para
// onde ir. Nenhum fallback: enquanto o caminho antigo continuar
// alcançável, um defeito no caminho novo se manifesta como "saiu com o
// layout velho", que ninguém percebe sem comparar pixel — foi assim que
// três dos quatro call-sites passaram meses emitindo um documento
// estruturalmente diferente com o mesmo código de template.
const CODIGO_SDP_PROPOSTA_COMERCIAL = 'proposta-comercial';

export class PipelineDaPropostaDesativadoError extends Error {
  constructor() {
    super('A Proposta Comercial não é mais emitida por este pipeline. '
      + 'Use a camada documental premium (@/lib/documentos-premium): '
      + '`emitirDocumentoPremium` para gerar e persistir, `previewPremium`/'
      + '`exportarPdfPremium`/`exportarDocxPremium` para os destinos. '
      + 'O layout legado foi desativado e não é usado como alternativa.');
    this.name = 'PipelineDaPropostaDesativadoError';
    this.code = 'ERR_PIPELINE_PROPOSTA_DESATIVADO';
  }
}

async function resolverComposicaoCanonica({ codigoSdp, propostaId, emBranco, composicao, processarArvoreResolvida }) {
  if (codigoSdp === CODIGO_SDP_PROPOSTA_COMERCIAL) throw new PipelineDaPropostaDesativadoError();
  return { composicao, processarArvoreResolvida };
}

// Registry hidratado 1x por sessão de página (mesma disciplina de
// `useSdpTemplateRegistry.js` — nunca re-hidrata a cada geração).
let registrySingleton = null;
async function obterRegistryHidratado() {
  if (!registrySingleton) {
    registrySingleton = criarRegistryPersistente({ pb });
  }
  if (!registrySingleton._diagnostico.estaHidratado()) {
    await registrySingleton.hidratar();
  }
  return registrySingleton;
}

/** Hash não-criptográfico (djb2) — mesmo algoritmo/propósito de `documentEngine/index.js` (detecção de drift, Sprint 11). */
function hashConteudo(str) {
  let hash = 5381;
  const s = str || '';
  for (let i = 0; i < s.length; i++) {
    hash = ((hash << 5) + hash) + s.charCodeAt(i);
    hash = hash | 0;
  }
  return (hash >>> 0).toString(16);
}

/**
 * Gera um documento via a fachada pública da SDP para um template FIXO e
 * conhecido, preservando o contrato de persistência/auditoria/workflow de
 * `documentos_gerados` (ver cabeçalho do módulo).
 *
 * @param {Object} params
 * @param {string} params.codigoSdp          - `codigo` do template publicado no Registry da SDP
 * @param {Function} params.mapper           - mapper de contexto do template (`context-builder/mappers/`)
 * @param {string} [params.nomeTemplateLegado] - DEPRECATED (SDP CUTOVER FINAL, Etapa 3): não é mais usado para nenhuma consulta — `titulo`/`template_nome_snapshot` agora vêm de `resumoTemplate.nome` (Registry SDP). Mantido como parâmetro aceito (não lançamos erro se vier preenchido) só para não quebrar call-sites existentes durante a transição; será removido numa limpeza futura.
 * @param {string} [params.titulo]
 * @param {string} [params.pacienteId]
 * @param {string} [params.profissionalId]
 * @param {string} [params.contratoId]
 * @param {string} [params.leadId]
 * @param {string} [params.propostaId]
 * @param {string} [params.aditivoId]         - id de `contrato_aditivos`, só quando `codigoSdp` for o modelo "Aditivo Contratual" (PASTA DE DOCUMENTOS, 24/08/2026 — ver docs/document-platform/PASTA_DOCUMENTOS_AUDITORIA_LINHAGEM_2026-08-24.md §6/§11). Sem isso, dois Aditivos diferentes do MESMO Contrato compartilhavam `contrato_id`+`codigo_sdp` e colidiam na mesma cadeia de versão (bug real encontrado na auditoria).
 * @param {Object|Function} [params.extras]  - dados de negócio que o Context Builder genérico não cobre (assinado pelo mapper específico). Pode ser um objeto fixo OU uma função `(contextoRaw) => extras` — preferível quando o extra depende de um dado que o próprio Context Builder já resolve (ex.: nome do responsável financeiro), para nunca divergir da fonte oficial (DEC-009) buscando o mesmo dado por um caminho paralelo.
 * @param {string} [params.motivo]
 * @returns {Promise<Object>} Registro criado em `documentos_gerados` (mesmo shape do legado)
 */
export async function gerarDocumentoViaSdp({
  codigoSdp, mapper,
  // DEPRECATED (Etapa 3): aceito por compat com call-sites existentes, nunca lido (ver JSDoc acima).
  // eslint-disable-next-line no-unused-vars
  nomeTemplateLegado,
  titulo, pacienteId, profissionalId, contratoId, leadId, propostaId, aditivoId,
  extras, motivo,
  // SDP-PO-012 (correção 7 do PO): metadados de COMPOSIÇÃO do documento —
  // `{ modalidade, opcoes, proposta }` — persistidos em
  // `dados_snapshot._meta.composicao` para que a reexportação pela Central
  // de Documentos reaplique fielmente a mesma composição (Simplificada
  // continua Simplificada; cenários e rodapé idênticos aos da emissão).
  composicao = null,
  // "Documento em Branco" (2026-07-24): quando true, é uma emissão oficial
  // para preenchimento manual — sem vínculo de origem (nenhum
  // pacienteId/contratoId/propostaId), com o Placeholder Engine instruído a
  // aceitar campos obrigatórios vazios (`modoEmBranco`, ver SDP.generate).
  // Todo o resto do fluxo (persistência, histórico, evento, telemetria) é
  // idêntico ao de qualquer geração.
  emBranco = false,
  // SDP-PO-012 (rodada multicenário) — hook OPCIONAL, no-op por padrão:
  // aplicado à árvore JÁ RESOLVIDA (`gerado.arvore`), imediatamente antes do
  // preview/persistência. Permite a um consumidor específico (ex.:
  // `PropostaViewModal` selecionando a modalidade Completa/Simplificada,
  // `filtrarArvorePorModalidade`) ajustar a árvore final SEM que este módulo
  // genérico — usado por Proposta, Contrato e as gerações automáticas de
  // `workflowExecutor.js` — precise conhecer o conceito de "modalidade" ou
  // qualquer outra regra específica de um template. Assinatura:
  // `(arvoreResolvida, contextoMapeado) => arvoreResolvida` (pura,
  // idealmente). Nenhum call-site existente passa este parâmetro — este
  // cutover é 100% aditivo/retrocompatível.
  processarArvoreResolvida,
}) {
  // 1. [REMOVIDO — CICLO 26, decisão de produto PD-03] Gate de Estado
  // Operacional. O bloco lia o paciente e chamava
  // `operationalStateEngine.podeGerarDocumento`, que decidia a partir de
  // `pacientes.estado_operacional`.
  //
  // Por que sai: `estado_operacional` foi congelado como legado no C23/C25 —
  // não recebe escritas, nasce vazio em todo paciente criado depois da
  // migration 025, e o único valor que existiu veio do backfill único daquela
  // migration. Na prática o gate resolvia sempre 'ativo' (fallback BR-049) e
  // sempre permitia: era uma barreira desligada que parecia ligada.
  //
  // O que NÃO entra no lugar: nada. PD-03 é explícito em não reapontar o gate
  // para `pacientes.status`. Fazer isso criaria uma regra que nunca existiu —
  // documento bloqueado para paciente com alta ou óbito — herdada de um
  // catálogo (`estados_paciente`, onde 'encerrado' e 'obito' têm
  // `permite_documentos: false`) que nunca esteve efetivamente ligado. Se
  // restringir documento por estado do paciente for desejado, tem de ser
  // especificado como regra de produto própria, não herdado por acidente.
  //
  // As barreiras REAIS da emissão continuam intactas e são outras. Medidas no
  // C26, em ordem de força:
  //   • as API rules de `documentos_gerados`/`doc_historico`/`documentos_logicos`
  //     no servidor — discriminam por papel + `codigo_template_sdp` + vínculo, e
  //     são a única barreira que um cliente não consegue contornar;
  //   • `documentGenerationService.autorizado()`, RBAC por origem do documento;
  //   • template publicado no Registry e marca documental obrigatória.
  //
  // NÃO conte `template.permissoes.gerar` entre elas: a checagem só roda
  // `if (papel !== undefined)` e nenhum chamador de produção passa `papel` —
  // e, se passasse, os 56 templates têm `gerar: []`, o que negaria tudo.
  // Registrado como GAP-SEC-002; não é consequência do PD-03.

  // 2. [REMOVIDO — SDP CUTOVER FINAL, Etapa 3] Consulta a `templates`
  // (collection legada) para resolver categoria/nome — eliminada. Essa
  // informação já é resolvida abaixo, a partir do Registry SDP
  // (`resumoTemplate`, passo 4), sem nenhuma consulta adicional ao banco.

  // 2.5. SDP-PO-013 — pipeline canônico da Proposta Comercial (ver o bloco
  // `resolverComposicaoCanonica` no topo): composição premium aplicada
  // automaticamente quando há proposta vinculada; bloqueio claro quando um
  // caminho tentar gerar a Proposta real sem composição e sem emBranco.
  ({ composicao, processarArvoreResolvida } = await resolverComposicaoCanonica({ codigoSdp, propostaId, emBranco, composicao, processarArvoreResolvida }));

  // 3. Contexto oficial da SDP (genérico) + mapper específico do template.
  const contextoRaw = await montarContextoDocumental(pb, { pacienteId, profissionalId, contratoId, leadId, propostaId });
  const extrasBase = typeof extras === 'function' ? extras(contextoRaw) : (extras || {});
  // SDP-PO-012 (Checkpoint D): assinantes institucionais (organization_settings.
  // assinantes_institucionais, migration 186) disponíveis a TODO mapper via
  // extras — é dado institucional da organização, mesma natureza da marca
  // (o mapper decide se usa; hoje: proposta-comercial monta o SignatureBlock
  // com eles). O chamador pode sobrescrever passando a chave explicitamente.
  const extrasResolvidos = {
    assinantesInstitucionais: await obterAssinantesInstitucionais(),
    ...extrasBase,
  };
  const contextoMapeado = mapper(contextoRaw, extrasResolvidos);

  // 4. Registry real + marca real (DOCUMENTAL — Checkpoint D) + geração via
  // fachada pública da SDP. `resolverMarcaDocumental` BLOQUEIA a geração
  // quando `Logo para Documentos` não está configurado (nunca fallback).
  const registry = await obterRegistryHidratado();
  const marca = await resolverMarcaDocumental();

  // BUG-002 (homologação B15, 2026-07-16): o Registry indexa cada template
  // pelo seu `id` interno (registry_id — string longa gerada pelas
  // migrations de seed, ex. "tpl_piloto-proposta-comercial_<uuid>"), NUNCA
  // pelo `codigo` de negócio (ex. "piloto-proposta-comercial") que este
  // módulo recebe como parâmetro — `gerarDocumento`/`registry.obter` fazem
  // lookup exato por `id` e lançam ERR_TEMPLATE_NAO_ENCONTRADO se receberem
  // o `codigo` diretamente (confirmado em produção: botão "Gerar PDF" da
  // Proposta). `registry.listar()` expõe `codigo` e `id` lado a lado
  // (resumoDe, platform/template-registry/index.js) — por isso resolvemos
  // aqui antes de qualquer chamada à Document API, em vez de assumir que
  // codigoSdp É o id.
  const resumoTemplate = registry.listar().find((t) => t.codigo === codigoSdp);
  if (!resumoTemplate) {
    // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: mensagem de erro alcança o
    // usuário final (via `toast.error(e.message)` em `ContratoViewModal.jsx`
    // e demais consumidores) — "Registry da SDP" trocado por "catálogo de
    // modelos" para não vazar nomenclatura interna. Nenhuma mudança de
    // comportamento/condição de erro, só o texto.
    throw new Error(`Modelo "${codigoSdp}" não encontrado ou não publicado no catálogo de modelos.`);
  }
  const idRegistrySdp = resumoTemplate.id;

  const gerado = SDP.generate(idRegistrySdp, contextoMapeado, { registry, marca, modoEmBranco: emBranco === true });
  // SDP-PO-012: aplica o hook opcional (ex.: filtro de modalidade da
  // Proposta) sobre a árvore JÁ RESOLVIDA. `gerado` é congelado
  // (Object.freeze) — nunca mutado; `arvoreFinal` é a árvore efetivamente
  // usada no preview/exportação imediata desta geração.
  const arvoreComposta = typeof processarArvoreResolvida === 'function'
    ? (processarArvoreResolvida(gerado.arvore, contextoMapeado, marca) || gerado.arvore)
    : gerado.arvore;
  // SDP-PO-013 (§12 do comando do PO): emissão em branco recebe a
  // apresentação editorial própria — Field vazio vira linha de
  // preenchimento manual; Section que ficaria totalmente vazia é omitida.
  // Gerações com dados reais passam intactas por aqui.
  const arvoreFinal = emBranco === true ? aplicarApresentacaoEmBranco(arvoreComposta) : arvoreComposta;
  const previa = SDP.preview(arvoreFinal, { marca, destino: 'html' });
  const conteudoGerado = previa.html;

  // 5. Título automático + rastreabilidade (mesmo padrão Sprint 11 do legado).
  // SDP CUTOVER FINAL, Etapa 3: nome vem do Registry SDP (`resumoTemplate.nome`),
  // não mais de `templates` (collection legada).
  const tituloFinal = titulo?.trim() || `${resumoTemplate.nome} — ${new Date().toLocaleDateString('pt-BR')}`;
  const hashDocumento = hashConteudo(conteudoGerado);
  // H-03 (Hardening B-10): investigado por que `gerado_por` apareceu vazio
  // em um documento real (homologação B-10) mesmo com
  // `dados_snapshot._meta.autor` preenchido. Esta cadeia de fallback não
  // pode produzir string vazia — a causa mais provável é um bundle de
  // frontend desatualizado no momento daquela geração (o registro tinha
  // `created === updated`, nunca foi modificado depois de criado).
  // Hardening aplicado abaixo (`|| 'desconhecido'` no campo persistido)
  // como segunda camada de proteção — nenhuma mudança nesta lógica.
  const autor = pb.authStore.model?.name || pb.authStore.model?.email || pb.authStore.model?.id || 'desconhecido';
  const dataGeracao = new Date().toISOString();
  const templatePublicado = registry.obter(idRegistrySdp);
  const versaoTemplateSdp = templatePublicado?.versaoAtual ?? 1;

  const contextoComMeta = {
    ...contextoMapeado,
    _meta: {
      motor: 'sdp',
      codigo_sdp: codigoSdp,
      // Item 6 (Homologação Jornada Comercial, 2026-07-21): chave nova
      // dentro do JSON já existente `dados_snapshot` — permite localizar,
      // na próxima geração, a que par proposta/template este documento
      // pertence sem precisar de coluna ou collection nova (ver
      // `localizarUltimaVersaoGerada`, documentoLogicoWritePath.js).
      // PASTA DE DOCUMENTOS (24/08/2026): a partir da migration 213, a coluna
      // estrutural `documentos_gerados.proposta_id` é a fonte OFICIAL — esta
      // chave dentro do JSON é preservada por compatibilidade histórica
      // (documentos gerados antes da migration continuam legíveis do mesmo
      // jeito), não é mais o único lugar onde o vínculo existe.
      proposta_id: propostaId || null,
      aditivo_id: aditivoId || null,
      versao_template_sdp: versaoTemplateSdp,
      data_geracao: dataGeracao,
      hash_documento: hashDocumento,
      autor,
      // SDP-PO-012 (correção 7) — composição da emissão (modalidade +
      // cenários + identificação), para reconstrução fiel.
      ...(composicao ? { composicao } : {}),
      // SDP-PO-013 — marca a emissão em branco para que a reexportação pela
      // Central reaplique a MESMA apresentação editorial (§12).
      ...(emBranco === true ? { em_branco: true } : {}),
      // SDP-PO-012 (Checkpoint D) — SNAPSHOT DO BRANDING DA EMISSÃO: o
      // CompanyTheme documental exato usado nesta geração (logo documental,
      // razão social, CNPJ, endereço, contatos, cores, tipografia) fica
      // congelado junto do contexto em `dados_snapshot`. Mudar o branding
      // depois NÃO reescreve documentos já emitidos: a reconstrução para
      // exportação (`reconstruirExportacao.js`) prefere este snapshot à
      // marca viva. `marca` já é um objeto plano congelado (Brand Layer) —
      // JSON-serializável por construção.
      marca,
    },
  };

  // 6. Passo 0 (Item 6, idempotência) — localizar se já existe uma cadeia
  // de Documento Lógico para este MESMO par proposta/contrato + template
  // SDP antes de decidir criar um novo. Primeira geração → cria Documento
  // Lógico (comportamento anterior, inalterado). Demais gerações →
  // reaproveitam o MESMO Documento Lógico, só incrementando `versao`
  // (nunca cria um segundo Documento Lógico para o mesmo documento).
  const ultimaVersaoExistente = await localizarUltimaVersaoGerada({ propostaId, contratoId, aditivoId, codigoSdp });

  let documentoLogicoId;
  let novaVersao;
  if (ultimaVersaoExistente?.documento_logico_id) {
    documentoLogicoId = ultimaVersaoExistente.documento_logico_id;
    novaVersao = (ultimaVersaoExistente.versao || 1) + 1;
  } else {
    // Sprint Técnico 2 · B-10 — correção do write-path: cria o Documento
    // Lógico ANTES do `documentos_gerados`, para que seu `id` já entre como
    // `documento_logico_id` na própria criação (nunca vazio) — fecha a
    // lacuna que causava colisão no índice único `(documento_logico_id,
    // versao)` (migration 148) a partir do segundo documento gerado (ver
    // `@/lib/documentoLogicoWritePath.js`).
    const documentoLogico = await criarDocumentoLogico(tituloFinal);
    documentoLogicoId = documentoLogico.id;
    novaVersao = 1;
  }

  // Persistência — MESMA collection/shape do legado (compat total com
  // useDocGerados/useContratoDocumentos/ContratoDocumentosSection/
  // GestaoDocumentosPage, que continuam lendo `documentos_gerados`).
  const doc = await pb.collection('documentos_gerados').create({
    // SDP CUTOVER FINAL, Etapa 3: `template_id` (relation legada) deixa de
    // ser populado — `templates` não é mais consultada por este módulo.
    // Categoria/nome agora são snapshots de primeira classe, vindos do
    // Registry SDP (`resumoTemplate`), tornando este registro autossuficiente
    // (migration 155).
    titulo:                     tituloFinal,
    conteudo_gerado:            conteudoGerado,
    dados_snapshot:             JSON.stringify(contextoComMeta),
    status:                     'gerado',
    paciente_id:                pacienteId     || null,
    profissional_id:            profissionalId || null,
    contrato_id:                contratoId     || null,
    // PASTA DE DOCUMENTOS (24/08/2026, migrations 213/214): colunas
    // estruturais — antes só existiam dentro de `dados_snapshot._meta`
    // (busca por substring de texto, sem integridade referencial). Ver
    // docs/document-platform/PASTA_DOCUMENTOS_AUDITORIA_LINHAGEM_2026-08-24.md.
    proposta_id:                propostaId     || null,
    aditivo_id:                 aditivoId      || null,
    versao:                     novaVersao,
    documento_logico_id:        documentoLogicoId,
    versao_template:            versaoTemplateSdp,
    data_versao_template:       dataGeracao,
    template_nome_snapshot:     resumoTemplate.nome,
    template_content_snapshot:  conteudoGerado,
    categoria_documento:        resumoTemplate.categoria,
    codigo_template_sdp:        codigoSdp,
    // Sprint Técnico 1 · B-09 (Document Center) — `autor` já era calculado
    // acima (linha ~145) e gravado dentro de `dados_snapshot._meta.autor`;
    // promovido aqui também para campo de primeira classe (migration 141),
    // sem alterar o cálculo existente nem duplicar lógica.
    gerado_por:                 autor || 'desconhecido', // H-03 (hardening): nunca vazio, mesmo que 'autor' seja alterado no futuro
  }, { $autoCancel: false });

  // Ponteiro de versão atual (Documento Lógico) — aponta para o documento
  // recém-criado, mesma semântica do backfill da migration 146 (agora
  // também usado para apontar a nova versão de um documento reaproveitado).
  await apontarVersaoAtual(documentoLogicoId, doc.id);

  // 7. Histórico — mesma collection/shape do legado.
  // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: `descricao` é texto livre
  // exibido verbatim nas listas de histórico (`DocumentoViewer.jsx`,
  // `DocumentCenterHistoricoPanel.jsx`) — "via SDP"/"template" trocados por
  // "a partir do modelo" para não vazar nomenclatura interna a quem lê o
  // histórico depois. Nenhum campo estruturado/collection mudou.
  await pb.collection('doc_historico').create({
    documento_id: doc.id,
    acao:         'gerado',
    descricao:    `Documento gerado a partir do modelo "${codigoSdp}" por ${autor} (hash ${hashDocumento})${motivo ? ` — ${motivo}` : ''}`,
  }, { $autoCancel: false });

  // 8. Evento de domínio — mesmo shape do legado (fire-and-forget).
  eventBus.publish(documentoGerado({
    documentoId:    doc.id,
    pacienteId:     pacienteId || null,
    contratoId:     contratoId || null,
    // SDP CUTOVER FINAL, Etapa 3: não há mais `template_id` legado —
    // `codigoSdp` (Registry SDP) é o identificador estável do template.
    templateId:     codigoSdp,
    titulo:         tituloFinal,
    versaoTemplate: versaoTemplateSdp,
  }));

  // 9. Telemetria de uso (EPIC-ARCH-002 / EPIC-021 Fase 0, Etapa 2.1) —
  // fire-and-forget, nunca pode afetar o resultado da geração (por isso
  // sem `await`, mesmo padrão do `eventBus.publish` acima). Este é o ÚNICO
  // ponto de chamada desta função (Publisher SDP — ContratoViewModal,
  // PropostaViewModal, workflowExecutor.js) e só é alcançado após a
  // criação bem-sucedida do documento (passo 6) — exatamente um evento
  // `document_generated` por documento realmente criado, nunca por
  // tentativa. `origem` é sempre "sdp" aqui — este módulo nunca gera pelo
  // motor legado (ver cabeçalho do arquivo).
  logTelemetryEvent({
    eventName:  'document_generated',
    module:     'geracao_documento',
    categoria:  resumoTemplate.categoria,
    origem:     'sdp',
    entityType: 'documento_gerado',
    entityId:   doc.id,
    actorId:    pb.authStore.model?.id,
    payload: {
      categoria: resumoTemplate.categoria,
      origem: 'sdp',
      codigo_template_sdp: codigoSdp,
      versao_template: versaoTemplateSdp,
      render_engine: 'sdp',
    },
  });

  // Word OOXML real (2026-07-24, "Opção A"): a árvore RESOLVIDA e a marca
  // desta geração acompanham o registro retornado, como campo TRANSIENTE
  // (nunca persistido — `doc` já foi criado acima; isto só enriquece o
  // objeto em memória). É o insumo que `exportarDocumentoWord`
  // (documentExportService.js) usa para exportar .docx nativo via
  // `SDP.export(..., 'docx')` sem re-gerar nada. Consumidores que ignoram o
  // campo continuam funcionando exatamente como antes (aditivo).
  return Object.assign({}, doc, { _exportacaoSdp: { arvore: arvoreFinal, marca } });
}


/**
 * SDP-PO-012 (correção 6 do PO) — PREVIEW documental REAL: produz o HTML da
 * EXATA composição que a geração/exportação produziria (mesmo Registry,
 * mesma marca documental com bloqueio, mesmos extras institucionais, mesmo
 * hook de composição), SEM persistir nada — nenhum registro em
 * `documentos_gerados`, nenhum Documento Lógico, nenhum evento/telemetria.
 * É a interface de conferência antes da exportação (cenários, rodapé,
 * assinaturas, modalidade).
 */
export async function previewDocumentoViaSdp({
  codigoSdp, mapper,
  pacienteId, profissionalId, contratoId, leadId, propostaId,
  extras, processarArvoreResolvida,
  emBranco = false,
}) {
  // SDP-PO-013: mesma resolução canônica da geração — o Preview NUNCA pode
  // mostrar uma composição diferente da que será exportada.
  ({ processarArvoreResolvida } = await resolverComposicaoCanonica({ codigoSdp, propostaId, emBranco, composicao: null, processarArvoreResolvida }));

  const contextoRaw = await montarContextoDocumental(pb, { pacienteId, profissionalId, contratoId, leadId, propostaId });
  const extrasBase = typeof extras === 'function' ? extras(contextoRaw) : (extras || {});
  const extrasResolvidos = {
    assinantesInstitucionais: await obterAssinantesInstitucionais(),
    ...extrasBase,
  };
  const contextoMapeado = mapper(contextoRaw, extrasResolvidos);

  const registry = await obterRegistryHidratado();
  const marca = await resolverMarcaDocumental(); // mesmo bloqueio da geração
  const resumoTemplate = registry.listar().find((t) => t.codigo === codigoSdp);
  if (!resumoTemplate) {
    throw new Error(`Modelo "${codigoSdp}" não encontrado ou não publicado no catálogo de modelos.`);
  }
  const gerado = SDP.generate(resumoTemplate.id, contextoMapeado, { registry, marca, modoEmBranco: emBranco === true });
  const arvoreComposta = typeof processarArvoreResolvida === 'function'
    ? (processarArvoreResolvida(gerado.arvore, contextoMapeado, marca) || gerado.arvore)
    : gerado.arvore;
  const arvoreFinal = emBranco === true ? aplicarApresentacaoEmBranco(arvoreComposta) : arvoreComposta;
  // SDP-PO-013 (§2 do comando do PO): o Preview consome a MESMA composição
  // paginada do Print Engine usada por impressão e PDF (`SDP.print` —
  // cabeçalho/rodapé, @page e regras de quebra idênticos), não mais o
  // render contínuo (`SDP.preview`). Na tela, o navegador exibe o fluxo
  // contínuo dessa mesma composição; ao imprimir/salvar PDF, a paginação
  // física é exatamente a que o Preview carregou.
  const { html } = SDP.print(arvoreFinal, { marca });
  return { html, arvoreFinal, marca };
}
