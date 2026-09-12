
import React, { useState, useEffect } from 'react';
import BaseModal, { ModalField } from '@/components/BaseModal';
import { Label } from '@/components/ui/label';
import { Button, Input, Select, CurrencyInput, DatePicker, Textarea } from '@/design-system';
// Bloco B: Plus/Trash2/Calculator migraram junto com o markup extraído para
// CenarioDetalheSection/CenariosSection.
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatNome } from '@/lib/inputFormatters';
// Homologação Etapa Proposta Rascunho/Negociação — a decisão "atualizar x
// nova versão x bloquear" NÃO mora mais aqui. Esta tela só monta o payload e
// chama `salvarProposta()`; quem decide é `propostaVersioningService`
// (dentro do hook). `PropostaBloqueadaError` é o único sinal que esta tela
// precisa reconhecer (status terminal — nada a salvar).
import { usePropostas, PropostaBloqueadaError, WorkflowIncompletoError } from '@/hooks/usePropostas';
// Bloco B: TIPOS_ITEM/formatBRL/subtotalItem/TIPOS_PRECIFICACAO_COM_PERIODO/
// PERIODICIDADE/DIAS_SEMANA migraram com o markup para CenarioDetalheSection.
import {
  STATUS_PROPOSTA, TIPO_ATENDIMENTO_PROPOSTA, totalProposta, TIPO_PRECIFICACAO_PROPOSTA,
} from '@/lib/propostasShared';
// TASK-COM-003 — única fonte de cálculo comercial. A tela NUNCA importa
// pricingEngine/calculator/validator/memoryBuilder diretamente.
import {
  calcularPrecificacaoProposta,
  calcularQuantidadePlantoesProposta,
  calcularValorPlantaoAPartirDoMensal,
  calcularComposicaoComercialProposta,
} from '@/services/pricingService';
// CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — alíquota
// padrão de imposto (missão §20): reaproveita o ÚNICO resolver de alíquota
// já existente no sistema (`financialEngine.resolverAliquotaImposto` —
// FIN-028/FEW002, lê `config_faturamento.aliquota_imposto` com cache e
// fallback de 15%). Diferente de `pricingEngine` (motor PURO, que exige um
// `pricingService` como fachada — TASK-COM-003), este resolver já É a
// própria fachada de IO/cache; não há service intermediário no sistema para
// duplicar aqui.
import { resolverAliquotaImposto } from '@/lib/financialEngine';
// EPIC-CORE-001 — a Proposta deixa de ser o centro do processo comercial e
// passa a "publicar" uma versão do Estudo Comercial (núcleo único). A prévia
// ao vivo abaixo (useEffect por tecla) continua chamando pricingService
// diretamente — SEM persistência — apenas para feedback visual instantâneo.
// No momento do Save, o resultado JÁ CALCULADO (nunca recalculado) é
// persistido no Estudo Comercial, que passa a ser a origem única da memória
// de cálculo. Ver docs/crm/anexos/ESTUDO_COMERCIAL.md
// §"Modelo transitório: cálculo único, dupla escrita".
import { estudoComercialService } from '@/services/estudoComercialService';
import { useAuth } from '@/contexts/AuthContext';
// Bug de Homologação (Edição de Proposta): fonte única "Pricing → itens" —
// compartilhada com workflowExecutor.js (criação via Lead). Enquanto a
// precificação estiver ativa, os itens tipo "cuidador" NUNCA são editados à
// mão — são sempre regenerados a partir do resultado do Pricing Engine.
import { gerarItensPricing } from '@/lib/propostaItensPricing';
// EPIC CRM-002 Bloco A — seção de Cenários (entidade Cenário Comercial, mig
// 106). Decisão P1 (ajustada pelo product owner): proposta NOVA mantém
// cenários em MEMÓRIA e só persiste EC + cenários no primeiro save da
// Proposta (zero EC/simulações/timeline órfãos); proposta JÁ salva com EC
// vinculado persiste direto via cenarioService (a proposta existe — sem
// risco de órfão).
import CenariosSection from '@/components/CenariosSection';
// Bloco B — detalhe do cenário selecionado: EXTRAÇÃO literal das seções
// "Itens" e "Precificação" que viviam neste arquivo (regiões 605–788).
// Toda a lógica (estados, efeitos, save síncrono BUG-021) permanece AQUI;
// o componente é apresentacional.
import CenarioDetalheSection from '@/components/CenarioDetalheSection';
import {
  listarCenarios, criarCenario, duplicarCenario, atualizarCenario, calcularPricingCenario,
  reordenarCenarios, buildScenarioProjection, gerarTituloVariacao, marcarEscolhaCliente,
  // CORREÇÃO 24 (Integridade dos Cenários Comerciais, 2026-08-20) — mesma
  // função pura já usada em todo o domínio para achar o Base dinamicamente
  // (nunca um flag armazenado); reaproveitada aqui para sincronizar o editor
  // com o Base real ao carregar uma Proposta existente (causa raiz A) e para
  // decidir qual cenário representa oficialmente a Proposta ao salvar
  // (causa raiz B).
  encontrarCenarioBase,
  // REESTRUTURAÇÃO VISUAL DOS CARDS (2026-08-21): mesma dupla de funções PURAS
  // já usada por `CenariosSection`/`ComparadorCenarios` — a numeração amigável
  // do cenário tem UMA fonte só em toda a tela.
  numerarCenarios, nomeExibidoCenario,
} from '@/services/cenarioService';

const ITEM_VAZIO = { tipo_item: 'cuidador', descricao: '', quantidade: '1', valor_unitario: '', observacoes: '' };

const ENTRADA_PRECIFICACAO_VAZIA = {
  tipo_precificacao: '', valor_plantao: '', periodicidade: 'mensal',
  data_inicio_periodo: '', data_fim_periodo: '', dias_selecionados: [],
  quantidade_personalizada: '', exibir_memoria_calculo: true,
  // Pedido do usuário — "valor mensal fechado": campo só de UI (não é
  // persistido na Proposta), usado apenas para derivar `valor_plantao`
  // automaticamente. `valor_plantao` continua sendo o único campo salvo e a
  // única entrada que o Pricing Engine/gerarItensPricing enxergam.
  modo_valor_fechado: false, valor_mensal_fechado: '',
  // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — desconto e
  // imposto são campos COMERCIAIS DO CENÁRIO (mig 210, `CAMPOS_COMERCIAIS_
  // CENARIO`), editados pelo mesmo "editor de um cenário por vez" que já
  // trata `tipo_precificacao`/`valor_plantao`/etc. — mesma disciplina.
  desconto_percentual: '', imposto_percentual: '',
};

// PASTA DE DOCUMENTOS / LINHAGEM DOCUMENTAL (24/08/2026) — §13 da missão de
// implementação (docs/document-platform/PASTA_DOCUMENTOS_AUDITORIA_LINHAGEM_2026-08-24.md):
// a auditoria confirmou que Propostas criadas pelo botão "+ Nova Proposta"
// (PropostasPage.jsx) NUNCA recebiam `lead_id`, por desenho — nenhum chamador
// hoje abre este modal com um Lead em contexto (confirmado por varredura de
// todo o código-fonte; `LeadViewModal.jsx` usa seu próprio mini-formulário via
// workflow, não este componente). Regra da missão: se a Proposta nasceu de um
// Lead, `lead_id = lead.id`; se não nasceu, `lead_id = null` — nunca inventado.
// `leadId` é um prop NOVO, opcional, default `null` — nenhum chamador atual
// precisa mudar; abre caminho para um futuro "Nova Proposta" a partir de um
// Lead sem exigir nova alteração estrutural aqui.
const PropostaFormModal = ({ isOpen, onClose, onSuccess, initialData = null, leadId = null }) => {
  const { currentUser } = useAuth();
  const { loading, salvarProposta, fetchItens, proximoNumero } = usePropostas();
  const FORM_VAZIO = {
    numero_proposta: '', data_emissao: '', cliente: '', paciente: '',
    status: 'rascunho', observacoes: '', versao: 1,
    responsavel_financeiro: '', telefone_financeiro: '', email_financeiro: '',
    tipo_atendimento: '', inicio_previsto_atendimento: '',
    valor_equipamentos: '', valor_insumos: '', valor_implantacao: '',
    ...ENTRADA_PRECIFICACAO_VAZIA,
  };
  const [form, setForm] = useState(FORM_VAZIO);
  const [itens, setItens] = useState([{ ...ITEM_VAZIO }]);
  const [carregando, setCarregando] = useState(false);
  // TASK-COM-003 — resultado bruto de `pricingService.calcularPrecificacaoProposta`.
  // A tela apenas renderiza este objeto; nunca deriva/recalcula nenhum de seus campos.
  const [precificacao, setPrecificacao] = useState(null);
  // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — alíquota
  // padrão de imposto (missão §20), resolvida uma vez ao abrir a proposta.
  // Puramente informativa/fallback — nunca decide nada sozinha; o operador
  // sempre pode sobrescrever por cenário no campo "Imposto (%)".
  const [aliquotaPadraoImposto, setAliquotaPadraoImposto] = useState(null);
  // CRM-002 Bloco A — cenários da proposta. Registros persistidos (contrato
  // Scenario) e/ou cenários em memória (`_memoria:true`, P1 ajustada). A
  // seleção é apenas visual neste bloco (edição por cenário = Bloco B).
  const [cenarios, setCenarios] = useState([]);
  const [cenarioAtivoKey, setCenarioAtivoKey] = useState(null);
  // Ajuste pós-Bloco B (item 5 da homologação): proteção contra perda de
  // trabalho — fechar/cancelar com alterações não salvas abre o diálogo
  // Salvar / Descartar / Cancelar.
  const [confirmarSaidaOpen, setConfirmarSaidaOpen] = useState(false);

  // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — DIAGNÓSTICO
  // DA REGRESSÃO ("criar um cenário novo muda a configuração do Base"):
  //
  //   `capturarSnapshotDoCenarioAtivo()` grava a edição pendente do cenário
  //   antes ativo APENAS EM MEMÓRIA (`_alterado: true` — REGRA CONGELADA de
  //   FLUXO_CENARIO_ATIVO.md: "nenhum save automático", único ponto de
  //   persistência é o save da Proposta). `handleDuplicarCenarioAtual`/
  //   `handleNovoCenarioEmBranco` (ramos persistidos) chamam esse snapshot e,
  //   em seguida, criam o cenário NOVO no servidor e recarregam a lista via
  //   `carregarCenariosPersistidos`. Esta função fazia `setCenarios(lista)`
  //   — uma SOBRESCRITA TOTAL, incondicional, a partir de uma busca FRESCA
  //   no servidor. Como o snapshot do cenário antes ativo nunca foi
  //   persistido, a sobrescrita descartava silenciosamente a edição
  //   pendente — reproduzindo exatamente o sintoma relatado (Base editado,
  //   sem salvar, "perde" a edição ao criar uma Alternativa).
  //
  //   CORREÇÃO ESTRUTURAL: em vez de sobrescrever às cegas, cada cenário
  //   fresco do servidor é comparado à lista LOCAL atual (lida via updater
  //   funcional — sempre o estado mais recente, imune a stale closures); se
  //   o cenário tinha edição pendente (`_alterado`) ainda não persistida,
  //   os campos de pricing/itens dessa edição são REAPLICADOS sobre o
  //   registro fresco do servidor (que continua a fonte de verdade para
  //   tudo o mais: código, status, favorito, escolhido_pelo_cliente,
  //   timestamps). Cada cenário é tratado de forma TOTALMENTE independente
  //   (nunca um objeto/array compartilhado entre linhas) — isolamento
  //   absoluto exigido pela missão (§2/§8/§30). Aplica-se a QUALQUER
  //   cenário com edição pendente, não só o ativo — cobre também o caso de
  //   várias trocas de contexto acumularem mais de um `_alterado` antes do
  //   próximo save.
  const carregarCenariosPersistidos = async (estudoComercialId) => {
    try {
      const lista = await listarCenarios(estudoComercialId);
      setCenarios((atual) => {
        const pendentesPorId = new Map(
          (atual || []).filter((c) => c._alterado && c.id).map((c) => [c.id, c])
        );
        if (pendentesPorId.size === 0) return lista || [];
        return (lista || []).map((servidor) => {
          const pendente = pendentesPorId.get(servidor.id);
          if (!pendente) return servidor;
          const dadosPendentes = {};
          CAMPOS_PRICING_CENARIO.forEach((k) => {
            dadosPendentes[k] = Array.isArray(pendente[k]) ? [...pendente[k]] : pendente[k];
          });
          return {
            ...servidor,
            ...dadosPendentes,
            itens_complementares: Array.isArray(pendente.itens_complementares)
              ? pendente.itens_complementares.map((it) => ({ ...it }))
              : servidor.itens_complementares,
            resultado_pricing: pendente.resultado_pricing ?? servidor.resultado_pricing,
            _alterado: true,
          };
        });
      });
      if (lista?.length) {
        setCenarioAtivoKey((atual) => {
          // MISSÃO — ESTABILIZAÇÃO DEFINITIVA DO EDITOR DE CENÁRIOS
          // COMERCIAIS (2026-08-20), Problema 1 — INVARIANTE OBRIGATÓRIA:
          // `form` sempre representa EXATAMENTE o cenário de `cenarioAtivoKey`.
          // Esta é a ÚNICA função que decide um novo cenário ativo "por conta
          // própria" (carregamento inicial com `cenarioAtivoKey` zerado antes
          // da chamada; ou uma recarga depois de excluir/arquivar o que
          // estava ativo, que também some da lista) — centralizar a
          // sincronização AQUI, dentro do mesmo updater, fecha a janela para
          // TODOS os chamadores de uma vez (mount, "onRecarregar" após
          // Arquivar/Excluir/Favoritar/Escolher cliente/Renomear), em vez de
          // reproduzir a sincronização em cada call site — a mesma causa raiz
          // do bug de contaminação encontrado na gravação do usuário
          // (2026-08-20): a CORREÇÃO 24 sincronizava só `form`, nunca
          // `cenarioAtivoKey`, deixando os dois COMBINAREM por acaso ou não.
          if (atual && lista.some((c) => c.id === atual)) return atual; // ainda válido — nada muda
          const novoAtivo = encontrarCenarioBase(lista) || lista[0];
          aplicarCenarioNoEditor(novoAtivo);
          return novoAtivo.id;
        });
      }
      return lista || [];
    } catch (e) {
      console.warn('[PropostaFormModal] Falha ao carregar cenários (não-fatal):', e?.message);
      return [];
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const init = async () => {
      setCarregando(true);
      try {
        if (initialData) {
          const dStr = (d) => d ? String(d).slice(0, 10) : '';
          const nStr = (n) => n != null ? String(n) : '';
          setForm({
            numero_proposta: initialData.numero_proposta || '',
            data_emissao: dStr(initialData.data_emissao),
            cliente: initialData.cliente || '',
            paciente: initialData.paciente || '',
            status: initialData.status || 'rascunho',
            observacoes: initialData.observacoes || '',
            versao: initialData.versao || 1,
            responsavel_financeiro: initialData.responsavel_financeiro || '',
            telefone_financeiro: initialData.telefone_financeiro || '',
            email_financeiro: initialData.email_financeiro || '',
            tipo_atendimento: initialData.tipo_atendimento || '',
            inicio_previsto_atendimento: dStr(initialData.inicio_previsto_atendimento),
            valor_equipamentos: nStr(initialData.valor_equipamentos),
            valor_insumos: nStr(initialData.valor_insumos),
            valor_implantacao: nStr(initialData.valor_implantacao),
            tipo_precificacao: initialData.tipo_precificacao || '',
            valor_plantao: nStr(initialData.valor_plantao),
            periodicidade: initialData.periodicidade || 'mensal',
            data_inicio_periodo: dStr(initialData.data_inicio_periodo),
            data_fim_periodo: dStr(initialData.data_fim_periodo),
            dias_selecionados: Array.isArray(initialData.dias_selecionados) ? initialData.dias_selecionados : [],
            quantidade_personalizada: nStr(initialData.quantidade_personalizada),
            exibir_memoria_calculo: initialData.exibir_memoria_calculo !== false,
          });
          const its = await fetchItens(initialData.id);
          setItens(its.length ? its.map(i => ({
            tipo_item: i.tipo_item || 'cuidador', descricao: i.descricao || '',
            quantidade: i.quantidade != null ? String(i.quantidade) : '1',
            valor_unitario: i.valor_unitario != null ? String(i.valor_unitario) : '',
            observacoes: i.observacoes || '',
          })) : [{ ...ITEM_VAZIO }]);
          // CRM-002 Bloco A: proposta já salva → cenários persistidos do EC.
          // Item 8 (Homologação Jornada Comercial, 2026-07-21): propostas
          // SEM `estudo_comercial_id` (criadas antes do EPIC CRM-002, ou via
          // "Nova Proposta" fora do fluxo Lead→Estudo Comercial) ficavam
          // permanentemente com `cenarios: []`/`cenarioAtivoKey: null` — o
          // "Duplicar cenário atual" ficava desabilitado para sempre, sem
          // nenhum Cenário Base para representar a oferta já digitada no
          // formulário. Corrigido com o MESMO tratamento que uma proposta
          // NOVA já recebia (linha ~163 abaixo): nasce com um Cenário Base em
          // memória espelhando o formulário — um Estudo Comercial real é
          // criado no primeiro save, se necessário (ver handleSubmit).
          if (initialData.estudo_comercial_id) {
            setCenarios([]); setCenarioAtivoKey(null);
            // CORREÇÃO 24 (2026-08-20) identificou que `form` e
            // `cenarioAtivoKey` podiam divergir logo após o carregamento
            // inicial — mas sincronizava só um dos dois (causa raiz do bug
            // de contaminação reproduzido na gravação do usuário: um
            // cenário recebia silenciosamente os valores de outro assim que
            // o operador trocava de card). MISSÃO — ESTABILIZAÇÃO DEFINITIVA
            // DO EDITOR DE CENÁRIOS COMERCIAIS (2026-08-20), Problema 1: a
            // sincronização dos DOIS estados juntos agora é responsabilidade
            // de `carregarCenariosPersistidos` (fonte única — ver ali),
            // usada por TODOS os chamadores (mount e "onRecarregar"), não
            // repetida aqui.
            await carregarCenariosPersistidos(initialData.estudo_comercial_id);
          } else {
            setCenarios([{ _memoria: true, _key: 'base', _espelhaFormulario: true, titulo: 'Cenário 1', status: 'rascunho' }]);
            setCenarioAtivoKey('base');
          }
        } else {
          const numero = await proximoNumero();
          setForm({ ...FORM_VAZIO, numero_proposta: numero, data_emissao: new Date().toISOString().slice(0, 10) });
          setItens([{ ...ITEM_VAZIO }]);
          // CRM-002 Bloco A (P1): proposta nova nasce com o CENÁRIO BASE em
          // MEMÓRIA, espelhando ao vivo a precificação do formulário. Nada é
          // persistido até o primeiro save da Proposta. Nomenclatura exibida
          // ao operador (missão ESTABILIZAÇÃO DEFINITIVA, 2026-08-20):
          // "Cenário 1", nunca mais "Cenário Base".
          setCenarios([{ _memoria: true, _key: 'base', _espelhaFormulario: true, titulo: 'Cenário 1', status: 'rascunho' }]);
          setCenarioAtivoKey('base');
        }
      } catch { toast.error('Erro ao carregar proposta.'); }
      finally { setCarregando(false); }
    };
    init();
  }, [isOpen, initialData]); // eslint-disable-line react-hooks/exhaustive-deps

  // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — resolve a
  // alíquota padrão de imposto UMA VEZ ao abrir a proposta (missão §20:
  // reuso do resolver já existente do financialEngine, com seu próprio
  // cache/fallback — nunca uma segunda implementação aqui).
  useEffect(() => {
    if (!isOpen) return;
    let cancelado = false;
    resolverAliquotaImposto()
      .then((aliq) => { if (!cancelado) setAliquotaPadraoImposto(aliq); })
      .catch(() => { if (!cancelado) setAliquotaPadraoImposto(null); });
    return () => { cancelado = true; };
  }, [isOpen]);

  // Pedido do usuário — "valor mensal fechado": quando ativo, deriva
  // `valor_plantao` (única entrada que o resto da tela conhece) a partir do
  // valor mensal informado ÷ quantidade de plantões do tipo/período
  // selecionado. Mesma disciplina do resto da tela — nenhum cálculo na UI,
  // só repassa para o Pricing Engine (via pricingService) e usa o retorno.
  useEffect(() => {
    if (!form.modo_valor_fechado || !form.tipo_precificacao || !form.valor_mensal_fechado) return;
    const qtdResultado = calcularQuantidadePlantoesProposta({
      tipoAtendimento: form.tipo_precificacao,
      dataInicio: form.data_inicio_periodo || undefined,
      dataFim: form.data_fim_periodo || undefined,
      diasSelecionados: form.dias_selecionados?.length ? form.dias_selecionados : undefined,
      quantidadePersonalizada: form.quantidade_personalizada || undefined,
    });
    if (!qtdResultado.ok || !qtdResultado.valor) return;
    // Sem arredondar para 2 casas aqui: o valor do plantão fica com a divisão
    // "cheia" (ex.: 225,80645...), exibido arredondado no campo (CurrencyInput
    // só formata para exibição), mas usado com a precisão real no cálculo dos
    // itens — assim quantidade × valor bate exatamente com o valor mensal
    // fechado informado, sem sobrar/faltar centavos no total (bug reportado:
    // R$ 14.000,22 em vez de R$ 14.000,00 ao arredondar o valor do plantão
    // antes de multiplicar pela quantidade de plantões).
    const valorPlantaoCalculado = calcularValorPlantaoAPartirDoMensal(form.valor_mensal_fechado, qtdResultado.valor);
    setForm(p => (Math.abs(Number(p.valor_plantao) - valorPlantaoCalculado) < 1e-9 ? p : { ...p, valor_plantao: String(valorPlantaoCalculado) }));
  }, [
    form.modo_valor_fechado, form.valor_mensal_fechado, form.tipo_precificacao,
    form.data_inicio_periodo, form.data_fim_periodo, form.dias_selecionados, form.quantidade_personalizada,
  ]);

  // TASK-COM-003 — atualização automática: sempre que um campo comercial muda,
  // o Pricing Engine é chamado de novo. A tela nunca calcula nada sozinha,
  // apenas repassa a entrada e renderiza o retorno.
  useEffect(() => {
    if (!form.tipo_precificacao) { setPrecificacao(null); return; }
    const entrada = {
      tipoAtendimento: form.tipo_precificacao,
      valorPlantao: form.valor_plantao,
      periodicidade: form.periodicidade || undefined,
      dataInicio: form.data_inicio_periodo || undefined,
      dataFim: form.data_fim_periodo || undefined,
      diasSelecionados: form.dias_selecionados?.length ? form.dias_selecionados : undefined,
      quantidadePersonalizada: form.quantidade_personalizada || undefined,
      mostrarMemoriaCalculo: form.exibir_memoria_calculo,
    };
    setPrecificacao(calcularPrecificacaoProposta(entrada));
  }, [
    form.tipo_precificacao, form.valor_plantao, form.periodicidade,
    form.data_inicio_periodo, form.data_fim_periodo, form.dias_selecionados,
    form.quantidade_personalizada, form.exibir_memoria_calculo,
  ]);

  // Bug de Homologação (Edição de Proposta): Pricing, Itens e Total Geral
  // viravam 3 fontes de verdade diferentes porque os itens eram editados à
  // mão, sem nenhuma relação com o resultado do Pricing. Correção: sempre que
  // o Pricing recalcula com sucesso, os itens "cuidador" são REGERADOS a
  // partir dele (mesma regra usada na criação via Lead — ver
  // `propostaItensPricing.js`); qualquer item de outro tipo (equipamento,
  // insumo, outros — fora do escopo do Pricing Engine) permanece intocado.
  // Enquanto a precificação estiver ativa, o próprio carregamento de uma
  // proposta existente já "cura" itens antigos que tivessem ficado
  // desatualizados (o cenário reportado no bug).
  useEffect(() => {
    if (!carregando && form.tipo_precificacao && precificacao?.ok) {
      const itensGerados = gerarItensPricing({
        tipoPrecificacao: form.tipo_precificacao,
        quantidadePlantoes: precificacao.dados.quantidadePlantoes,
        valorPlantao: form.valor_plantao,
        tituloFallback: 'Atendimento Home Care',
      }).map(it => ({ ...it, quantidade: String(it.quantidade), valor_unitario: String(it.valor_unitario) }));
      setItens(atual => {
        const manuais = atual.filter(it => it.tipo_item !== 'cuidador');
        return [...itensGerados, ...manuais];
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [precificacao, carregando]);

  const toggleDiaSelecionado = (dia) => setForm(p => ({
    ...p,
    dias_selecionados: p.dias_selecionados.includes(dia)
      ? p.dias_selecionados.filter(d => d !== dia)
      : [...p.dias_selecionados, dia],
  }));

  const total = totalProposta(itens);
  const precificacaoAtiva = !!form.tipo_precificacao;
  const precificacaoValida = !precificacaoAtiva || precificacao?.ok === true;
  // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — composição
  // comercial da Negociação (subtotal → desconto → subtotal líquido →
  // impostos → total), SEMPRE via `pricingService.calcularComposicaoComercialProposta`
  // (ponto único, missão §19) — esta tela nunca calcula, só repassa o `total`
  // (subtotal de itens já oficial) e renderiza o retorno. Quando o imposto
  // não foi informado pelo operador, usa a alíquota padrão do sistema
  // (fallback) — nunca uma segunda regra de cálculo.
  const impostoEfetivo = form.imposto_percentual !== ''
    ? Number(form.imposto_percentual)
    : (aliquotaPadraoImposto ?? 15);
  const composicaoComercial = calcularComposicaoComercialProposta({
    subtotal: total,
    descontoPercentual: form.desconto_percentual !== '' ? Number(form.desconto_percentual) : 0,
    impostoPercentual: impostoEfetivo,
  });
  // Bug de Homologação (Edição de Proposta): enquanto a precificação estiver
  // ativa, itens "cuidador" são de leitura — pertencem exclusivamente ao
  // Pricing Engine (ver useEffect de regeneração acima). Edição manual só
  // faz sentido para o que está fora do escopo do Pricing (equipamentos,
  // insumos, serviços avulsos).
  const itemBloqueado = (it) => precificacaoAtiva && it.tipo_item === 'cuidador';

  // ── CRM-002 Bloco A: novo cenário ──────────────────────────────────────────
  // Snapshot do pricing atual do formulário → dados do cenário (mesmos campos
  // de CAMPOS_COMERCIAIS_CENARIO que o cenarioService/engine esperam).
  //
  // BUG-COM-010 (Fase Final de Homologação, 2026-07-21): este payload nunca
  // incluía `estudo_comercial_id` — o único chamador (`handleNovoCenarioEmBranco`)
  // só chega aqui quando `estudoComercialId` já existe (o branch sem EC usa o
  // caminho em memória, mais acima), mas o valor nunca era repassado ao
  // objeto entregue a `criarCenario`→`criarSimulacao`→`validarCriacaoSimulacao`,
  // que exige o campo (SM001). Resultado: "Novo cenário em branco" falhava
  // com "Estudo Comercial é obrigatório para criar uma simulação" em TODA
  // Proposta com Estudo Comercial vinculado — ou seja, sempre que a Proposta
  // nascia do fluxo oficial Lead → Visita → Avaliação → Estudo Comercial.
  // BUG-COM-012 (Fase Final de Homologação, 2026-07-21): o fallback usava
  // TIPO_PRECIFICACAO_PROPOSTA[tipo_precificacao] (ex.: "12 horas diário") —
  // um rótulo do vocabulário de PRECIFICAÇÃO. Esse valor é gravado no
  // `tipo_atendimento` do Cenário e, no aceite (TransicaoComercialDialog →
  // buildScenarioProjection), é ESPELHADO 1:1 para `propostas.tipo_atendimento`
  // — campo de select fechado com o vocabulário de ATENDIMENTO (ADR-D018,
  // TIPO_ATENDIMENTO_PROPOSTA). PocketBase rejeitava com 400 ("Invalid value
  // 12 horas diário") assim que esse cenário virava vencedor no aceite —
  // reproduzido ao vivo (Marcar como Aprovada → "Failed to update record").
  // Corrigido usando um código REAL do vocabulário de atendimento
  // ('personalizado' — o mais genérico, já que não há mapeamento 1:1 de
  // tipo_precificacao para um tipo_atendimento específico).
  const montarDadosCenarioDoFormulario = (titulo) => ({
    titulo,
    estudo_comercial_id: initialData?.estudo_comercial_id,
    tipo_atendimento: form.tipo_atendimento || 'personalizado',
    tipo_precificacao: form.tipo_precificacao || null,
    valor_plantao: form.valor_plantao,
    periodicidade: form.periodicidade || 'mensal',
    // Isolamento entre cenários (missão §2/§8/§30): nunca repassar a
    // referência do array do form — cada cenário precisa do seu PRÓPRIO
    // array, nunca um compartilhado que uma edição futura em outro cenário
    // possa mutar-em-lugar.
    dias_selecionados: Array.isArray(form.dias_selecionados) ? [...form.dias_selecionados] : [],
    quantidade_personalizada: form.quantidade_personalizada || null,
    data_inicio_periodo: form.data_inicio_periodo || null,
    data_fim_periodo: form.data_fim_periodo || null,
    // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — desconto/
    // imposto nascem com o cenário SEMPRE como valores CONCRETOS (nunca
    // `null` propagando ambiguidade): desconto sem informação = 0%; imposto
    // sem informação = alíquota padrão do sistema JÁ RESOLVIDA no momento da
    // criação (`impostoEfetivo`) — o valor fica gravado no cenário e não
    // muda mais sozinho se a configuração global mudar depois (totais
    // determinísticos, missão §24).
    desconto_percentual: form.desconto_percentual !== '' ? Number(form.desconto_percentual) : 0,
    imposto_percentual: impostoEfetivo,
  });

  // ── Bloco B: edição por cenário — REGRA CONGELADA (homologação 2026-07-13,
  // ver docs/auditoria-go-live/FLUXO_CENARIO_ATIVO.md) ──────────────────────
  //
  //   SEMPRE EXISTE EXATAMENTE UM CENÁRIO ATIVO enquanto houver cenários.
  //   Nunca dois ativos; nunca nenhum (proposta legada sem cenários é o
  //   único caso sem ativo — e nela a tela opera no modo original).
  //
  // Fluxo oficial: usuário seleciona cenário → SNAPSHOT TEMPORÁRIO do
  // cenário atual (estado em memória, zero IO — nenhum save automático) →
  // carrega o escolhido no editor → edita → Salvar proposta → persiste
  // todos os cenários. "Snapshot temporário / troca de contexto" é o
  // vocabulário oficial de domínio (nunca "buffer").

  // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — desconto_
  // percentual/imposto_percentual entram na detecção de alteração/snapshot
  // do editor, exatamente como os demais campos comerciais do cenário.
  const CAMPOS_PRICING_CENARIO = ['tipo_precificacao', 'valor_plantao', 'periodicidade', 'dias_selecionados', 'quantidade_personalizada', 'data_inicio_periodo', 'data_fim_periodo', 'desconto_percentual', 'imposto_percentual'];

  /** Fotografa o editor atual → dados do cenário (pricing + itens complementares). */
  const extrairEdicaoDoForm = () => ({
    tipo_precificacao: form.tipo_precificacao || null,
    valor_plantao: form.valor_plantao,
    periodicidade: form.periodicidade || 'mensal',
    // Isolamento entre cenários (missão §2/§8/§30) — nunca a referência
    // direta de `form.dias_selecionados`: cada snapshot precisa do seu
    // PRÓPRIO array, para que uma edição futura no form (ou em outro
    // cenário) nunca mute em-lugar o que já foi fotografado aqui.
    dias_selecionados: Array.isArray(form.dias_selecionados) ? [...form.dias_selecionados] : [],
    quantidade_personalizada: form.quantidade_personalizada || null,
    data_inicio_periodo: form.data_inicio_periodo || null,
    data_fim_periodo: form.data_fim_periodo || null,
    // Mesmo racional de `montarDadosCenarioDoFormulario`: valores sempre
    // concretos (desconto 0% por padrão; imposto usa a alíquota já
    // resolvida `impostoEfetivo` quando o operador não sobrescreveu).
    desconto_percentual: form.desconto_percentual !== '' ? Number(form.desconto_percentual) : 0,
    imposto_percentual: impostoEfetivo,
    itens_complementares: itens
      .filter((it) => it.tipo_item !== 'cuidador' && (it.tipo_item || it.descricao || Number(it.valor_unitario) || Number(it.quantidade) > 1))
      .map((it) => ({ tipo_item: it.tipo_item || '', descricao: it.descricao || '', quantidade: it.quantidade, valor_unitario: it.valor_unitario, observacoes: it.observacoes || '' })),
    resultado_pricing: precificacao?.ok ? { valorMensal: precificacao.dados.valorMensal, quantidadePlantoes: precificacao.dados.quantidadePlantoes } : null,
  });

  /** Grava o editor no cenário ativo (estado local, zero IO). */
  const capturarSnapshotDoCenarioAtivo = () => {
    if (!cenarioAtivoKey) return;
    const snapshot = extrairEdicaoDoForm();
    setCenarios((arr) => arr.map((c) => {
      if ((c.id || c._key) !== cenarioAtivoKey) return c;
      const mudou = CAMPOS_PRICING_CENARIO.some((k) => JSON.stringify(c[k] ?? null) !== JSON.stringify(snapshot[k] ?? null))
        || JSON.stringify(c.itens_complementares ?? []) !== JSON.stringify(snapshot.itens_complementares);
      return { ...c, ...snapshot, _espelhaFormulario: false, _alterado: c._alterado || mudou };
    }));
  };

  /** Carrega um cenário no editor (form pricing + itens complementares; os
   *  itens "cuidador" são regenerados pelos efeitos existentes do Pricing). */
  const aplicarCenarioNoEditor = (c) => {
    setForm((p) => ({
      ...p,
      tipo_precificacao: c.tipo_precificacao || '',
      valor_plantao: c.valor_plantao != null && c.valor_plantao !== '' ? String(c.valor_plantao) : '',
      periodicidade: c.periodicidade || 'mensal',
      // Isolamento entre cenários — nunca a referência do array do cenário:
      // o editor precisa da sua PRÓPRIA cópia (mesmo racional do snapshot).
      dias_selecionados: Array.isArray(c.dias_selecionados) ? [...c.dias_selecionados] : [],
      quantidade_personalizada: c.quantidade_personalizada != null ? String(c.quantidade_personalizada) : '',
      data_inicio_periodo: c.data_inicio_periodo ? String(c.data_inicio_periodo).slice(0, 10) : '',
      data_fim_periodo: c.data_fim_periodo ? String(c.data_fim_periodo).slice(0, 10) : '',
      modo_valor_fechado: false, valor_mensal_fechado: '',
      // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17)
      desconto_percentual: c.desconto_percentual != null ? String(c.desconto_percentual) : '',
      imposto_percentual: c.imposto_percentual != null ? String(c.imposto_percentual) : '',
    }));
    const complementares = (Array.isArray(c.itens_complementares) ? c.itens_complementares : [])
      .map((it) => ({ tipo_item: it.tipo_item || 'equipamento', descricao: it.descricao || '', quantidade: it.quantidade != null ? String(it.quantidade) : '1', valor_unitario: it.valor_unitario != null ? String(it.valor_unitario) : '', observacoes: it.observacoes || '' }));
    setItens(complementares.length || c.tipo_precificacao ? complementares : [{ ...ITEM_VAZIO }]);
  };

  const selecionarCenario = (key) => {
    if (key === cenarioAtivoKey) return;
    capturarSnapshotDoCenarioAtivo();
    const alvo = cenarios.find((c) => (c.id || c._key) === key);
    if (alvo && !alvo._espelhaFormulario) aplicarCenarioNoEditor(alvo);
    setCenarioAtivoKey(key);
  };

  // ── Proteção de saída (item 5) ─────────────────────────────────────────────
  // "Alterações não salvas" = variações em memória com conteúdo, cenários
  // persistidos alterados, ou o editor do ativo divergindo do último snapshot.
  // O Cenário Base virgem de uma proposta nova (sem pricing digitado) NÃO
  // conta — fechar uma proposta em branco nunca deve perguntar nada.
  const existemAlteracoesNaoSalvas = () => {
    if (cenarios.some((c) => c._alterado)) return true;
    if (cenarios.some((c) => c._memoria && !c._espelhaFormulario)) return true;
    const ativo = cenarios.find((c) => (c.id || c._key) === cenarioAtivoKey);
    if (!ativo) return false;
    if (ativo._espelhaFormulario) return !!(form.tipo_precificacao || Number(form.valor_plantao));
    const snapshot = extrairEdicaoDoForm();
    return CAMPOS_PRICING_CENARIO.some((k) => JSON.stringify(ativo[k] ?? null) !== JSON.stringify(snapshot[k] ?? null))
      || JSON.stringify(ativo.itens_complementares ?? []) !== JSON.stringify(snapshot.itens_complementares);
  };

  const handleFecharComProtecao = () => {
    if (loading) return;
    if (existemAlteracoesNaoSalvas()) { setConfirmarSaidaOpen(true); return; }
    onClose();
  };

  // Refinamento de UX homologado: o menu "Novo ▾" tem duas ações — DUPLICAR
  // o cenário atual (fluxo padrão do comercial) e NOVO EM BRANCO.

  /** Duplicar o cenário SELECIONADO. Persistido → cenarioService.duplicarCenario
   *  (linhagem/título/código oficiais). Em memória (P1) → cópia em memória
   *  com snapshot estático do que o card exibe hoje. */
  const handleDuplicarCenarioAtual = async () => {
    const ativo = cenarios.find((c) => (c.id || c._key) === cenarioAtivoKey);
    if (!ativo) { toast.error('Selecione um cenário para duplicar.'); return; }

    if (ativo._memoria || !ativo.id) {
      // Bloco B: a cópia parte do que o EDITOR mostra agora (snapshot
      // síncrono); o cenário original recebe seu snapshot temporário antes
      // da troca de contexto.
      const snapshot = extrairEdicaoDoForm();
      capturarSnapshotDoCenarioAtivo();
      const chave = `mem_${Date.now()}`;
      // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — missão
      // §5-6: nomenclatura oficial ("Alternativa-1", "Alternativa-2"...),
      // nunca "<título> — Alternativa". Mesmo gerador usado no service para
      // cenários persistidos (`cenarioService.gerarTituloVariacao`) — uma
      // única regra, aqui aplicada em memória.
      const copia = {
        _memoria: true, _key: chave, _espelhaFormulario: false,
        titulo: gerarTituloVariacao(null, cenarios.map((c) => c.titulo)),
        status: 'rascunho', favorito: false, escolhido_pelo_cliente: false,
        ...snapshot,
      };
      setCenarios((arr) => [...arr, copia]);
      setCenarioAtivoKey(chave);
      // O editor já exibe exatamente estes dados (cópia do estado atual) — nada a aplicar.
      return;
    }
    capturarSnapshotDoCenarioAtivo();
    const resultado = await duplicarCenario(ativo.id, currentUser?.email || 'Sistema');
    if (!resultado.ok) { toast.error(resultado.erro?.mensagem || 'Erro ao duplicar cenário.'); return; }
    // R9.2 (DECISOES_ARQUITETURAIS_CENARIOS.md:527-533): o `codigo` (CEN-NN) é
    // identificador INTERNO e não pode aparecer na apresentação. O nome de
    // origem passa pela mesma função pura que os cards usam; o cenário recém
    // criado ainda não tem número (a lista só é recarregada na linha seguinte),
    // então a mensagem não tenta nomeá-lo.
    toast.success(`Novo cenário criado a partir de ${nomeExibidoCenario(ativo, numerarCenarios(cenarios).get(ativo.id || ativo._key))}.`);
    await carregarCenariosPersistidos(initialData?.estudo_comercial_id);
    aplicarCenarioNoEditor(resultado.dados);
    setCenarioAtivoKey(resultado.dados.id);
  };

  /** Novo cenário EM BRANCO. Em memória (P1): card vazio, sem pricing — o
   *  operador define tudo no Bloco B. Persistido (BUGFIX-025, 2026-08-20):
   *  também nasce vazio — nunca herda pricing do cenário aberto no editor. */
  const handleNovoCenarioEmBranco = async () => {
    // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — missão
    // §5-6: mesmo padrão oficial de nomenclatura de `handleDuplicarCenarioAtual`
    // (nunca "Cenário N").
    const titulo = gerarTituloVariacao(null, cenarios.map((c) => c.titulo));
    const estudoComercialId = initialData?.estudo_comercial_id;
    if (!estudoComercialId) {
      capturarSnapshotDoCenarioAtivo();
      const chave = `mem_${Date.now()}`;
      const emBranco = { _memoria: true, _key: chave, titulo, status: 'rascunho', escolhido_pelo_cliente: false };
      setCenarios((arr) => [...arr, emBranco]);
      aplicarCenarioNoEditor(emBranco); // editor limpo — o operador define tudo
      setCenarioAtivoKey(chave);
      return;
    }
    // BUGFIX-025 (2026-08-20) — achado da Validação Funcional Final (CASO 09):
    // esta rota (Proposta já tem Estudo Comercial persistido) usava
    // `montarDadosCenarioDoFormulario`, que lê `valor_plantao`, `tipo_precificacao`,
    // `periodicidade`, datas e `quantidade_personalizada` do `form` — ou seja, do
    // cenário que estivesse ABERTO no editor no momento do clique. O nome do botão
    // ("Novo cenário em branco") promete um cenário vazio; na prática ele nascia
    // como cópia do pricing do cenário aberto e isso era REALMENTE persistido via
    // `criarCenario`. Decisão de produto pré-autorizada (Opção A, mandato
    // CORREÇÃO 25): o nome do botão não muda — o comportamento passa a cumpri-lo.
    //
    // A validação estrita de pricing (guard acima desta linha na versão anterior)
    // também foi removida: ela existia só porque o payload sempre carregava
    // pricing do editor. Sem essa herança, não há mais pricing algum para validar
    // aqui — o cenário nasce parcial e o operador o preenche no Bloco B, exatamente
    // como já acontece no branch em memória acima.
    //
    // O payload abaixo é construído por campo, NUNCA a partir de `form` — apenas
    // metadados estruturais (obrigatórios pelo domínio) e defaults neutros de
    // sistema (não copiados de nenhum cenário existente):
    //   - `estudo_comercial_id`/`titulo`: obrigatórios (SM001/SM002).
    //   - `tipo_atendimento: 'personalizado'`: obrigatório (SM003); mesmo default
    //     genérico já usado em `montarDadosCenarioDoFormulario` quando o form não
    //     tem tipo definido — não é um valor "herdado", é o neutro do domínio.
    //   - `desconto_percentual: 0` / `imposto_percentual: impostoEfetivo`: mesmos
    //     defaults concretos de sistema definidos pela missão de 2026-08-17 (nunca
    //     `null` ambíguo) — `impostoEfetivo` aqui é a alíquota padrão do sistema,
    //     não o imposto do cenário aberto (só divergiria se o operador tivesse
    //     digitado um valor customizado no campo Imposto do form ATUAL — caso de
    //     borda aceito: mesmo assim não é "pricing", é config de sistema).
    //   - Pricing propriamente dito (`valor_plantao`, `tipo_precificacao`,
    //     `periodicidade`, `dias_selecionados`, `quantidade_personalizada`,
    //     `data_inicio_periodo`, `data_fim_periodo`) fica de fora — `criarCenario`
    //     é chamado com `{ parcial: true }`, modo que `validarCriacaoSimulacao`
    //     já suportava (SM004 ignorado) e que `criarSimulacao` agora repassa.
    capturarSnapshotDoCenarioAtivo();
    const dadosCenarioVazio = {
      titulo,
      estudo_comercial_id: estudoComercialId,
      tipo_atendimento: 'personalizado',
      desconto_percentual: 0,
      imposto_percentual: impostoEfetivo,
    };
    const resultado = await criarCenario(dadosCenarioVazio, currentUser?.email || 'Sistema', undefined, { parcial: true });
    if (!resultado.ok) { toast.error(resultado.erro?.mensagem || 'Erro ao criar cenário.'); return; }
    // R9.2: sem código técnico na mensagem; o número só existe depois do
    // recarregamento da linha seguinte.
    toast.success('Novo cenário criado.');
    await carregarCenariosPersistidos(estudoComercialId);
    aplicarCenarioNoEditor(resultado.dados);
    setCenarioAtivoKey(resultado.dados.id);
  };

  // Persistência dos cenários DENTRO do save da proposta (diretriz 4: nenhum
  // salvamento independente — este é o único momento de IO dos cenários).
  // Memória → criarCenario (P1); persistido com `_alterado` → atualizarCenario
  // + recálculo oficial do pricing (funções existentes do cenarioService).
  // Não-fatal: falha vira aviso, nunca desfaz o save da proposta.
  // PEDIDO DO USUÁRIO (2026-08-20) — "Salvar Alterações" não fecha mais a
  // tela sozinho (ver handleSubmit); por isso, a partir de agora, esta
  // função também DEVOLVE a lista com o resultado real da persistência
  // (id/código definitivos para quem nasceu em memória, `_alterado`
  // limpo para quem foi atualizado) — o chamador usa isso para sincronizar
  // `cenarios`/`cenarioAtivoKey` com o que acabou de ser gravado. Sem isso,
  // a tela continuaria "achando" que havia alterações pendentes logo após
  // salvar (disparando o diálogo de saída à toa), e um cenário recém-criado
  // continuaria parecendo "em memória" — um 2º Save o duplicaria.
  const persistirCenarios = async (lista, estudoComercialId, operadorId) => {
    if (!estudoComercialId) return lista;
    const ordemIds = [];
    const resultado = [];
    for (const c of lista) {
      const campos = {
        tipo_precificacao: c.tipo_precificacao || null,
        valor_plantao: c.valor_plantao,
        periodicidade: c.periodicidade || 'mensal',
        // Isolamento entre cenários — cópia própria, nunca a referência do
        // array em memória de outro cenário/render.
        dias_selecionados: Array.isArray(c.dias_selecionados) ? [...c.dias_selecionados] : [],
        quantidade_personalizada: c.quantidade_personalizada || null,
        data_inicio_periodo: c.data_inicio_periodo || null,
        data_fim_periodo: c.data_fim_periodo || null,
        itens_complementares: Array.isArray(c.itens_complementares) ? c.itens_complementares.map((it) => ({ ...it })) : [],
        // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17)
        desconto_percentual: c.desconto_percentual != null ? c.desconto_percentual : null,
        imposto_percentual: c.imposto_percentual != null ? c.imposto_percentual : null,
      };
      if (c._memoria || !c.id) {
        if (!campos.valor_plantao || !Number(campos.valor_plantao)) {
          console.warn(`[CRM-002] Cenário "${c.titulo}" sem pricing — não persistido (defina a precificação e salve de novo).`);
          resultado.push(c);
          continue;
        }
        const r = await criarCenario({
          ...campos,
          titulo: c.titulo,
          favorito: undefined, // favorito de memória é aplicado abaixo, pela regra do service
          // BUG-COM-012 — mesma causa raiz de `montarDadosCenarioDoFormulario`
          // acima: nunca usar rótulo de TIPO_PRECIFICACAO_PROPOSTA aqui (vocabulário
          // errado — quebra o espelhamento no aceite, ver nota acima).
          tipo_atendimento: c.tipo_atendimento || form.tipo_atendimento || 'personalizado',
          estudo_comercial_id: estudoComercialId,
        }, operadorId);
        if (!r.ok) { toast.warning(`Cenário "${c.titulo}" não pôde ser criado: ${r.erro?.mensagem || 'erro'}.`); resultado.push(c); continue; }
        ordemIds.push(r.dados.id);
        // BUGFIX-023 (A-01) — `criarCenario`/`criarSimulacao` não persistem
        // `escolhido_pelo_cliente` (whitelist de payload não inclui o campo,
        // e o patch de acabamento de `criarCenario` também não o encaminha).
        // Sem isto, a escolha do cliente feita em memória (ainda antes do
        // cenário existir como registro) é perdida silenciosamente ao salvar.
        // Reaproveita-se `marcarEscolhaCliente` (já correto/testado, e que já
        // garante a unicidade entre irmãos do mesmo estudo_comercial_id) em
        // vez de estender o patch de `criarCenario` — estender o patch
        // afetaria também `criarNovaVersaoCenario`, cujo arquivamento da
        // versão de origem zera `favorito` mas não `escolhido_pelo_cliente`,
        // o que criaria uma 2ª violação de unicidade (origem arquivada +
        // nova versão ambas com escolhido_pelo_cliente=true). Fora de escopo
        // desta correção (ver A-02) — não alterado aqui.
        if (c.escolhido_pelo_cliente === true) {
          await marcarEscolhaCliente(r.dados.id, operadorId, true).catch(() => null);
        }
        if (Number(campos.valor_plantao)) await calcularPricingCenario(r.dados.id).catch(() => null);
        // Sincroniza o local com o registro real recém-criado — id/código
        // definitivos, sem os marcadores de memória/edição pendente.
        resultado.push({ ...c, ...r.dados, escolhido_pelo_cliente: c.escolhido_pelo_cliente === true, _memoria: false, _key: undefined, _alterado: false });
      } else {
        ordemIds.push(c.id);
        if (c._alterado) {
          const r = await atualizarCenario(c.id, campos, operadorId);
          // R9.2: nome amigável, nunca o código técnico.
          if (!r.ok) { toast.warning(`${nomeExibidoCenario(c, numerarCenarios(cenarios).get(c.id || c._key))}: ${r.erro?.mensagem || 'não pôde ser atualizado'}.`); resultado.push(c); continue; }
          // atualizarSimulacao rebaixa p/ rascunho e limpa o resultado quando o
          // pricing muda — recalcula na sequência para restaurar o valor oficial.
          if (Number(campos.valor_plantao) && campos.tipo_precificacao) await calcularPricingCenario(c.id).catch(() => null);
          resultado.push({ ...c, _alterado: false });
        } else {
          resultado.push(c);
        }
      }
    }
    // Bloco C: a ordem VISUAL da lista (Base + variações arrastadas) vira
    // `ordem_apresentacao` — persistida aqui, no save (fluxo congelado).
    if (ordemIds.length > 1) await reordenarCenarios(ordemIds).catch(() => null);
    return resultado;
  };

  const setItem = (idx, campo, valor) => setItens(arr => arr.map((it, i) => (i === idx && !itemBloqueado(it)) ? { ...it, [campo]: valor } : it));
  const addItem = () => setItens(arr => [...arr, { ...ITEM_VAZIO, tipo_item: precificacaoAtiva ? 'equipamento' : 'cuidador' }]);
  const removeItem = (idx) => setItens(arr => {
    if (itemBloqueado(arr[idx])) return arr; // itens do Pricing não são removíveis manualmente
    return arr.length > 1 ? arr.filter((_, i) => i !== idx) : arr;
  });

  const handleSubmit = async () => {
    if (!form.cliente.trim() && !form.paciente.trim()) { toast.error('Informe ao menos o cliente ou o paciente.'); return; }
    if (precificacaoAtiva && !precificacaoValida) {
      toast.error(precificacao?.erro?.mensagem || 'Corrija a precificação antes de salvar.');
      return;
    }
    // BUG-021 (Pricing x Itens x Total divergentes ao editar Proposta):
    // `precificacao`/`itens` (estado React) são atualizados por dois
    // useEffect ENCADEADOS (linhas ~122 e ~151) — existe uma janela real em
    // que o usuário clica em Salvar entre um recálculo e o outro, e o payload
    // sai com pricing fresco mas itens ainda desatualizados (às vezes vazios,
    // causando itens_ok:false em propostaVersioningService). Correção:
    // recalcular pricing E regenerar os itens de forma SÍNCRONA aqui, no
    // exato momento do Save — nunca reaproveitar o estado assíncrono para o
    // que é efetivamente persistido. Os useEffect continuam existindo só para
    // a prévia ao vivo na tela (UX), não são mais a fonte do que é salvo.
    const precificacaoFinal = precificacaoAtiva
      ? calcularPrecificacaoProposta({
          tipoAtendimento: form.tipo_precificacao,
          valorPlantao: form.valor_plantao,
          periodicidade: form.periodicidade || undefined,
          dataInicio: form.data_inicio_periodo || undefined,
          dataFim: form.data_fim_periodo || undefined,
          diasSelecionados: form.dias_selecionados?.length ? form.dias_selecionados : undefined,
          quantidadePersonalizada: form.quantidade_personalizada || undefined,
          mostrarMemoriaCalculo: form.exibir_memoria_calculo,
        })
      : null;

    if (precificacaoAtiva && !precificacaoFinal?.ok) {
      toast.error(precificacaoFinal?.erro?.mensagem || 'Corrija a precificação antes de salvar.');
      return;
    }

    // CORREÇÃO 24 (Integridade dos Cenários Comerciais, 2026-08-20) — causa
    // raiz B / INVARIANTE 4. Os campos comerciais soltos da Proposta
    // (`valor_mensal` etc.) precisam representar DETERMINISTICAMENTE o
    // cenário OFICIAL da negociação — o `escolhido_pelo_cliente`, se algum
    // cenário já foi escolhido; senão o Cenário Base (`encontrarCenarioBase`,
    // mesma função pura usada em todo o domínio) — NUNCA "o que estava
    // aberto no editor" no momento do clique em Salvar. Provado por teste
    // (PropostaFormModal.correcao24.test.jsx) que, sem esta regra, a
    // Proposta assumia o valor de qualquer Alternativo simplesmente por ele
    // estar ativo na tela, mesmo sem nenhuma escolha do cliente — e que
    // `escolhido_pelo_cliente` nunca era consultado por este caminho.
    const cenarioEscolhidoPeloCliente = cenarios.find((c) => c.escolhido_pelo_cliente === true);
    const cenarioBaseAtual = encontrarCenarioBase(cenarios);
    const cenarioOficialDaProposta = cenarioEscolhidoPeloCliente || cenarioBaseAtual;
    // Se o cenário oficial é o que está ativo no editor agora — ou não há
    // nenhum cenário oficial ainda (Proposta nova, sem Estudo Comercial) —
    // usamos o `form` AO VIVO, exatamente como antes (mesmo racional do
    // BUG-021: nunca o estado assíncrono). Caso contrário, projetamos
    // DIRETO os dados JÁ PERSISTIDOS do cenário oficial — nunca o que o
    // operador está olhando/editando em outro cenário no momento do Salvar.
    const oficialEhOAtivo = !cenarioOficialDaProposta
      || (cenarioOficialDaProposta.id || cenarioOficialDaProposta._key) === cenarioAtivoKey;

    // Bloco E0 (C7 FECHADO): campos comerciais e itens do espelho saem da
    // PROJEÇÃO oficial (commercialProjectionEngine via fachada do
    // cenarioService) — a MESMA fonte usada pelo workflow GERAR_PROPOSTA_
    // RASCUNHO. Quando o cenário oficial é o ativo, este modal monta o
    // Scenario do editor (dados objetivos, recalculados SINCRONAMENTE acima
    // — racional do BUG-021 preservado); quando não é, a projeção usa
    // diretamente o registro já persistido do cenário oficial.
    const projecao = oficialEhOAtivo
      ? buildScenarioProjection({
          tipo_precificacao: precificacaoAtiva ? form.tipo_precificacao : null,
          tipo_atendimento: form.tipo_atendimento || '',
          valor_plantao: form.valor_plantao,
          periodicidade: form.periodicidade,
          dias_selecionados: form.dias_selecionados,
          quantidade_personalizada: form.quantidade_personalizada || null,
          data_inicio_periodo: form.data_inicio_periodo || null,
          data_fim_periodo: form.data_fim_periodo || null,
          itens_complementares: itens
            .filter(it => it.tipo_item !== 'cuidador')
            .map(it => ({ tipo_item: it.tipo_item, descricao: it.descricao, quantidade: it.quantidade, valor_unitario: it.valor_unitario, observacoes: it.observacoes })),
          resultado_pricing: precificacaoAtiva && precificacaoFinal?.ok ? precificacaoFinal.dados : null,
        })
      : buildScenarioProjection(cenarioOficialDaProposta);

    const itensFinais = projecao.pricingAtivo
      ? projecao.itens.map(it => ({ ...it, quantidade: String(it.quantidade), valor_unitario: String(it.valor_unitario) }))
      : itens;

    // `tipo_atendimento`/`simulacao_id` da projeção não sobrescrevem os da
    // proposta manual (a projeção do editor não tem id de cenário; e o
    // tipo_atendimento operacional já viaja em `form`).
    const dadosPrecificacao = { ...projecao.campos, exibir_memoria_calculo: form.exibir_memoria_calculo };
    try {
      const operadorId = currentUser?.email || 'Sistema';

      // EPIC-CORE-001 — se há precificação ativa, o Estudo Comercial (não a
      // Proposta) é a origem oficial do cálculo. Persiste o resultado JÁ
      // CALCULADO acima (precificacaoFinal.dados) — nunca recalcula aqui.
      let estudoComercialId = initialData?.estudo_comercial_id || null;
      let estudoVersao = initialData?.estudo_versao || null;
      if (precificacaoAtiva && precificacaoFinal?.ok) {
        try {
          if (estudoComercialId) {
            const estudoBase = await estudoComercialService.buscarPorId(estudoComercialId);
            const versaoResultado = await estudoComercialService.criarNovaVersao(estudoBase.numero_estudo, {
              criadoPor: operadorId,
              status: 'precificado',
              dados: { pricing_atual: precificacaoFinal.dados, memoria_calculo: precificacaoFinal.dados.memoriaCalculo },
            });
            if (versaoResultado.ok) {
              estudoComercialId = versaoResultado.dados.id;
              estudoVersao = versaoResultado.dados.versao;
            }
          } else {
            const criacao = await estudoComercialService.criarEstudo({
              pacienteNomeReferencia: form.paciente || form.cliente,
              origem: 'manual',
              criadoPor: operadorId,
            });
            if (criacao.ok) {
              const persistido = await estudoComercialService.persistirPrecificacaoCalculada(criacao.dados.id, precificacaoFinal.dados, operadorId);
              if (persistido.ok) {
                estudoComercialId = persistido.dados.id;
                estudoVersao = persistido.dados.versao;
              }
            }
          }
        } catch (ecErr) {
          // Fail-open — mesmo padrão de sincronizarComercial() em PacienteFormModal:
          // falha no Estudo Comercial nunca bloqueia o salvamento da Proposta.
          console.error('[EPIC-CORE-001] Falha ao persistir Estudo Comercial:', ecErr);
          toast.warning('Proposta será salva, mas houve falha ao registrar o Estudo Comercial.');
        }
      } else if (!estudoComercialId && cenarios.some((c) => c.id || (c._memoria && !c._espelhaFormulario))) {
        // Item 5/7 (Homologação Jornada Comercial, 2026-07-21) — CAUSA RAIZ:
        // `persistirCenarios` (abaixo) só roda se `estudoComercialId` existir
        // (linha "if (estudoComercialId) {...}"), mas o ÚNICO lugar que criava
        // um Estudo Comercial era o ramo de precificação ATIVA acima. Uma
        // proposta cuja oferta vive inteiramente nos Cenários (formulário
        // principal sem `tipo_precificacao`/`valor_plantao` preenchidos —
        // exatamente o caso de uso do multi-cenário) nunca ganhava um Estudo
        // Comercial: "Novo cenário em branco"/"Duplicar" pareciam funcionar
        // na tela (o card aparecia), mas eram descartados em silêncio no
        // Save. Cria aqui um Estudo Comercial "vazio" (sem pricing_atual —
        // cada Cenário carrega o seu próprio pricing via cenarioService) só
        // para que os Cenários tenham onde ser gravados. Mesma função já
        // usada acima (`criarEstudo`) — nenhuma API nova.
        try {
          const criacao = await estudoComercialService.criarEstudo({
            pacienteNomeReferencia: form.paciente || form.cliente,
            origem: 'manual',
            criadoPor: operadorId,
          });
          if (criacao.ok) estudoComercialId = criacao.dados.id;
        } catch (ecErr) {
          console.error('[CRM-002] Falha ao criar Estudo Comercial para os Cenários:', ecErr);
          toast.warning('Proposta será salva, mas houve falha ao registrar os Cenários.');
        }
      }

      // Homologação Etapa Proposta Rascunho/Negociação — ÚNICA chamada que
      // decide o destino da edição (atualizar/nova versão/bloquear); a
      // decisão em si mora inteiramente em `propostaVersioningService`,
      // acionado dentro do hook. Esta tela nunca ramifica esse `if`.
      //
      // PASTA DE DOCUMENTOS / LINHAGEM DOCUMENTAL (24/08/2026) — §13: `lead_id`
      // só entra no payload em CRIAÇÃO (`!initialData`). Em EDIÇÃO, a chave é
      // deliberadamente OMITIDA (não `lead_id: null`) — `processarEdicaoProposta`
      // clona o registro atual (`{...cloneBase, ...dadosEditados}`,
      // propostaVersioningService.js) e um `lead_id` ausente aqui preserva o
      // valor já persistido; incluí-lo sempre apagaria o vínculo de propostas
      // que já nasceram de um Lead (workflowExecutor.js) a cada nova versão.
      const { proposta, versionou } = await salvarProposta(
        {
          ...form, ...dadosPrecificacao, estudo_comercial_id: estudoComercialId, estudo_versao: estudoVersao,
          ...(!initialData ? { lead_id: leadId || null } : {}),
        },
        itensFinais,
        initialData?.id,
        operadorId,
      );

      if (estudoComercialId) {
        try { await estudoComercialService.publicarComoProposta(estudoComercialId, proposta.id, operadorId); }
        catch (pubErr) { console.error('[EPIC-CORE-001] Falha ao vincular Estudo→Proposta:', pubErr); }
        // CRM-002 Blocos A/B (P1 + diretriz 4): a Proposta acabou de ser
        // persistida — agora (e só agora) os cenários são gravados. O ativo
        // entra com o snapshot SÍNCRONO do editor (nunca estado assíncrono —
        // mesmo racional do BUG-021).
        try {
          const snapshotAtivo = extrairEdicaoDoForm();
          const chaveAtivaAntes = cenarioAtivoKey;
          const listaFinal = cenarios.map((c) => (c.id || c._key) === chaveAtivaAntes
            ? { ...c, ...snapshotAtivo, _alterado: true, _espelhaFormulario: false }
            : c);
          const idxAtivo = listaFinal.findIndex((c) => (c.id || c._key) === chaveAtivaAntes);
          const listaPersistida = await persistirCenarios(listaFinal, estudoComercialId, operadorId);
          // PEDIDO DO USUÁRIO (2026-08-20) — Salvar não fecha mais a tela
          // (ver abaixo); sincroniza `cenarios`/`cenarioAtivoKey` com o que
          // acabou de ser persistido (ids/códigos reais + `_alterado`
          // limpo) para que fechar logo em seguida não dispare à toa o
          // diálogo de "alterações não salvas", e um 2º Save não duplique
          // um cenário recém-criado.
          setCenarios(listaPersistida);
          if (idxAtivo >= 0 && listaPersistida[idxAtivo]) {
            setCenarioAtivoKey(listaPersistida[idxAtivo].id || listaPersistida[idxAtivo]._key);
          }
        }
        catch (cenErr) { console.warn('[CRM-002] Falha ao persistir cenários (não-fatal):', cenErr?.message); }
      }

      if (versionou) {
        toast.success(`Nova versão (V${proposta.versao}) criada a partir de ${proposta.numero_proposta}. A versão anterior foi marcada como Histórica.`);
      } else {
        toast.success(initialData ? 'Proposta atualizada!' : 'Proposta criada!');
      }
      onSuccess?.();
      // PEDIDO DO USUÁRIO (2026-08-20) — ao EDITAR uma proposta existente,
      // Salvar não fecha mais a tela sozinha; o operador fecha quando
      // quiser (X ou "Cancelar"). `onSuccess?.()` acima já atualiza a
      // lista/kanban por trás, então nada fica desatualizado lá fora.
      // Continua fechando ao CRIAR uma proposta nova ("Criar Proposta"):
      // `initialData` é `null` nesse fluxo, e o botão/lógica de salvar
      // (usePropostas.salvarProposta) decide CRIAR ou EDITAR unicamente
      // pela presença de um id — deixar a tela aberta sem fechar faria um
      // 2º clique em "Salvar" cair de novo no ramo de criação e duplicar a
      // proposta inteira. Sem essa distinção, o fluxo de criação quebraria.
      if (!initialData) onClose();
    } catch (e) {
      if (e instanceof PropostaBloqueadaError) {
        toast.error(e.message);
        return; // mantém o formulário aberto — nada foi perdido, nada foi salvo.
      }
      if (e instanceof WorkflowIncompletoError) {
        toast.error('Esta proposta tem um workflow de versionamento incompleto. Feche este formulário e resolva-o (Continuar/Cancelar) na listagem antes de editar.');
        return;
      }
      toast.error(e.message || 'Erro ao salvar proposta.');
    }
  };

  return (
    <>
    <BaseModal
      isOpen={isOpen}
      onClose={handleFecharComProtecao}
      title={initialData ? 'Editar Proposta' : 'Nova Proposta'}
      size="xl"
      loading={loading}
      footer={(
        <>
          <Button type="button" variant="outline" onClick={handleFecharComProtecao} disabled={loading}>Cancelar</Button>
          <Button variant="primary" type="button" onClick={handleSubmit} disabled={loading || carregando || !precificacaoValida}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {initialData ? 'Salvar Alterações' : 'Criar Proposta'}
          </Button>
        </>
      )}
    >
        {carregando ? (
          <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : (
          <div className="space-y-4">
            {/* Cabeçalho */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {/* BUG-019: numeração é gerada pelo sistema (ADR-D030, PR-DDMMAAAA-NNN)
                  e nunca deve ser editável manualmente — travado. */}
              <ModalField label="Nº Proposta"><Input value={form.numero_proposta} disabled readOnly title="Gerado automaticamente pelo sistema — não editável." /></ModalField>
              <ModalField label="Data de Emissão"><DatePicker value={form.data_emissao} onChange={value => setForm(p => ({ ...p, data_emissao: value }))} /></ModalField>
              {/* 2026-07-30 (Frente 2 — eliminação de legado, domínio Comercial):
                  migração completa para `ModalField` (padrão oficial de
                  BaseModal.jsx) — conclui o follow-up que a EXCEÇÃO de
                  2026-07-27 (Cliente/Paciente, patch manual de htmlFor/id)
                  já deixava registrado como próximo passo. `ModalField` gera
                  o mesmo id/htmlFor automaticamente (ou reaproveita o `id`
                  já definido no `Input`, como em Cliente/Paciente abaixo),
                  com a MESMA tipografia (`text-xs font-medium text-foreground`)
                  que este arquivo já usava — zero mudança visual. */}
              <ModalField label="Cliente"><Input id="proposta-cliente" value={form.cliente} onChange={e => setForm(p => ({ ...p, cliente: formatNome(e.target.value) }))} placeholder="Nome do cliente/pagador" /></ModalField>
              <ModalField label="Paciente"><Input id="proposta-paciente" value={form.paciente} onChange={e => setForm(p => ({ ...p, paciente: formatNome(e.target.value) }))} placeholder="Nome do paciente" /></ModalField>
              <ModalField label="Status">
                <Select value={form.status} onChange={v => setForm(p => ({ ...p, status: v }))}>

                    {/* BUG-017 (TASK-HML-007): "historica" e "processando_versionamento"
                        nunca são selecionáveis manualmente — são estados internos
                        geridos exclusivamente por propostaVersioningService durante
                        o workflow de versionamento. Selecionar "processando_versionamento"
                        manualmente deixava a proposta num estado de workflow falso
                        (sem workflow_origem_id) que o Cancelar interpretava como uma
                        V2 abandonada segura para apagar — apagando a proposta real. */}
                    {Object.entries(STATUS_PROPOSTA).filter(([k]) => k !== 'historica' && k !== 'processando_versionamento').map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
                </Select>
              </ModalField>
            </div>

            {/* Atendimento */}
            <div className="grid grid-cols-2 gap-3">
              <ModalField label="Tipo de Atendimento">
                <Select value={form.tipo_atendimento} onChange={v => setForm(p => ({ ...p, tipo_atendimento: v }))} placeholder="Selecione...">
                  {Object.entries(TIPO_ATENDIMENTO_PROPOSTA).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
                </Select>
              </ModalField>
              {/* 2026-07-30 (Frente 3 — Precisa de cuidado, documentado, não
                  migrado): mantido como <Label title="..."> legado
                  DELIBERADAMENTE — o `title` (tooltip explicando por que este
                  campo substituiu o antigo "Validade") não tem equivalente em
                  `ModalField` (props fixas: label/required/error/span/hint;
                  sem passthrough de atributos arbitrários do rótulo). Trocar
                  por `hint` mudaria o layout (linha de texto permanente
                  abaixo do campo, em vez de tooltip só-no-hover) — alteração
                  visual perceptível, fora do critério de migração "segura"
                  desta Frente. */}
              <div className="space-y-1">
                <Label className="text-xs" title="Data em que se espera iniciar o atendimento — substitui o antigo campo 'Validade' da proposta.">Data Prevista de Início</Label>
                <DatePicker value={form.inicio_previsto_atendimento} onChange={value => setForm(p => ({ ...p, inicio_previsto_atendimento: value }))} />
              </div>
            </div>

            {/* Responsável Financeiro */}
            <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Responsável Financeiro</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <ModalField label="Nome"><Input value={form.responsavel_financeiro} onChange={e => setForm(p => ({ ...p, responsavel_financeiro: formatNome(e.target.value) }))} /></ModalField>
                <ModalField label="Telefone"><Input value={form.telefone_financeiro} onChange={e => setForm(p => ({ ...p, telefone_financeiro: e.target.value }))} placeholder="(00) 00000-0000" /></ModalField>
                <ModalField label="E-mail"><Input value={form.email_financeiro} onChange={e => setForm(p => ({ ...p, email_financeiro: e.target.value }))} placeholder="email@exemplo.com" /></ModalField>
              </div>
            </div>

            {/* CRM-002 Bloco A — Cenários (acima de Itens, conforme desenho
                aprovado). Seleção apenas visual neste bloco; a edição por
                cenário (Itens/Pricing operando sobre o selecionado) é o
                Bloco B. */}
            <CenariosSection
              cenarios={cenarios}
              cenarioAtivoKey={cenarioAtivoKey}
              onSelecionar={selecionarCenario}
              onDuplicarAtual={handleDuplicarCenarioAtual}
              onNovoEmBranco={handleNovoCenarioEmBranco}
              onAtualizarCenarios={setCenarios}
              onRecarregar={() => carregarCenariosPersistidos(initialData?.estudo_comercial_id)}
              operadorId={currentUser?.email || 'Sistema'}
              previewFormulario={{
                tipoPrecificacao: form.tipo_precificacao,
                valorMensal: precificacao?.ok ? precificacao.dados.valorMensal : null,
              }}
              carregando={carregando}
            />

            {/* Bloco B — Itens + Precificação EXTRAÍDOS para CenarioDetalheSection
                (extração literal; lógica/estados/efeitos permanecem neste modal).
                As seções agora representam o cenário SELECIONADO. */}
            <CenarioDetalheSection
              cenarioAtivo={cenarios.find((c) => (c.id || c._key) === cenarioAtivoKey) || null}
              // REESTRUTURAÇÃO VISUAL DOS CARDS (2026-08-21): o nome amigável
              // é derivado AQUI (mesma numeração dos cards e do comparador) e
              // entregue pronto, mantendo `CenarioDetalheSection` puramente
              // apresentacional.
              nomeCenarioAtivo={(() => {
                const ativo = cenarios.find((c) => (c.id || c._key) === cenarioAtivoKey);
                if (!ativo) return '';
                return nomeExibidoCenario(ativo, numerarCenarios(cenarios).get(ativo.id || ativo._key));
              })()}
              form={form}
              setForm={setForm}
              itens={itens}
              setItem={setItem}
              addItem={addItem}
              removeItem={removeItem}
              itemBloqueado={itemBloqueado}
              precificacao={precificacao}
              precificacaoAtiva={precificacaoAtiva}
              toggleDiaSelecionado={toggleDiaSelecionado}
              total={total}
              composicaoComercial={composicaoComercial}
              aliquotaPadraoImposto={aliquotaPadraoImposto}
            />

            {/* Itens complementares (equipamentos/insumos/implantação — fora do escopo do Pricing Engine) */}
            <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Equipamentos, insumos e implantação</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <ModalField label="Equipamentos"><CurrencyInput name="v_equip" value={form.valor_equipamentos} onChange={e => setForm(p => ({ ...p, valor_equipamentos: e.target.value }))} placeholder="0,00" /></ModalField>
                <ModalField label="Insumos"><CurrencyInput name="v_insumos" value={form.valor_insumos} onChange={e => setForm(p => ({ ...p, valor_insumos: e.target.value }))} placeholder="0,00" /></ModalField>
                <ModalField label="Implantação"><CurrencyInput name="v_implant" value={form.valor_implantacao} onChange={e => setForm(p => ({ ...p, valor_implantacao: e.target.value }))} placeholder="0,00" /></ModalField>
              </div>
            </div>

            <ModalField label="Observações">
              <Textarea value={form.observacoes} onChange={e => setForm(p => ({ ...p, observacoes: e.target.value }))} className="h-16 text-sm" />
            </ModalField>
          </div>
        )}
    </BaseModal>

    {/* Item 5 da homologação: proteção contra perda de trabalho */}
    <BaseModal
      isOpen={confirmarSaidaOpen}
      onClose={() => setConfirmarSaidaOpen(false)}
      title="Existem alterações não salvas"
      description="Os cenários editados nesta proposta ainda não foram gravados."
      size="sm"
      footer={(
        <>
          <Button type="button" variant="outline" onClick={() => setConfirmarSaidaOpen(false)}>Cancelar</Button>
          <Button type="button" variant="danger" onClick={() => { setConfirmarSaidaOpen(false); onClose(); }}>Descartar</Button>
          <Button variant="primary" type="button" onClick={async () => { setConfirmarSaidaOpen(false); await handleSubmit(); }}>Salvar</Button>
        </>
      )}
    >
      <p className="text-sm text-muted-foreground">
        Salvar grava a proposta e todos os cenários; Descartar fecha sem gravar; Cancelar volta para a edição.
      </p>
    </BaseModal>
    </>
  );
};

export default PropostaFormModal;
