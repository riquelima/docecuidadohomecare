/**
 * uiFeedbackService.js — TASK-CRM-003 (Melhoria Obrigatória #3).
 *
 * Único ponto oficial de disparo de toasts do sistema. Antes desta task, cada
 * Modal/Page chamava `toast.success(...)`/`toast.error(...)` (sonner) direto,
 * com textos e comportamento ligeiramente divergentes entre módulos. Este
 * helper padroniza a linguagem (sempre a mesma voz/tom) e centraliza qualquer
 * evolução futura (ex.: log de telemetria de erros, duração customizada,
 * agrupamento de toasts repetidos) em um único lugar — nunca espalhado.
 *
 * Nunca reimplementar chamadas a `toast.*` fora daqui em código novo. Código
 * legado com `toast.success/error` direto continua funcionando (sonner
 * continua sendo a biblioteca por baixo), mas todo Component/Hook/Service
 * novo deve consumir exclusivamente `uiFeedbackService`.
 */
import { toast } from 'sonner';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

export const uiFeedbackService = {
  /** Sucesso — ação concluída (salvar, excluir, converter, etc.). */
  sucesso: (mensagem) => toast.success(mensagem),

  /** Erro genérico — já com mensagem amigável pronta. */
  erro: (mensagem) => toast.error(mensagem || 'Ocorreu um erro inesperado.'),

  /**
   * Erro a partir de uma exceção crua (ClientResponseError do PocketBase, erro
   * de rede, etc.) — sempre passa por `getPbErrorMessage`, nunca expõe
   * `err.message` cru ao usuário. Uso: `uiFeedbackService.erroDeExcecao(err, 'Erro ao salvar Lead.')`.
   */
  erroDeExcecao: (err, fallback = 'Erro ao processar a solicitação.') =>
    toast.error(getPbErrorMessage(err, fallback)),

  /**
   * Erro a partir do envelope oficial de Service `{ ok:false, erro:{mensagem} }`.
   * Uso: `uiFeedbackService.erroDeResultado(resultado, 'Erro ao salvar.')`.
   */
  erroDeResultado: (resultado, fallback = 'Erro ao processar a solicitação.') =>
    toast.error(resultado?.erro?.mensagem || fallback),

  /** Aviso — situação que não impede a ação mas merece atenção do usuário. */
  aviso: (mensagem) => toast.warning ? toast.warning(mensagem) : toast(mensagem),

  /** Informação — feedback neutro (ex.: "Nenhuma alteração para salvar"). */
  info: (mensagem) => toast.info ? toast.info(mensagem) : toast(mensagem),

  /**
   * Avisos não-fatais de uma execução de workflow — GAP-WF-001 (CICLO 21).
   *
   * O WorkflowEngine acumula em `ctx._avisos` tudo que concluiu MAS deixou uma
   * consequência por fazer: o documento não foi gerado, a escala saiu vazia, o
   * Lead não foi congelado, os atendimentos não foram suspensos. São caminhos
   * de exceção — num sistema saudável a lista vem vazia.
   *
   * Este helper existe porque o CAMINHO até esses avisos é fácil de errar, e
   * errar significa silêncio total. `executarWorkflow` devolve o contexto
   * ANINHADO (`{ok, dados: {workflowRunId, ..., contexto}}`), mas vários hooks
   * repassam só `resultado.dados` para a tela. No C20 a primeira tentativa leu
   * `dados._avisos` — sempre `undefined` — e nenhum aviso apareceu, com todos
   * os testes de unidade verdes. Aceitar as DUAS formas elimina essa classe de
   * bug de uma vez; ambas ocorrem de verdade no código.
   *
   * NÃO é um toast global automático: quem chama é a tela, no ponto em que ela
   * já sabe que a operação terminou e já deu o `sucesso(...)`. Assim o aviso
   * chega no contexto certo, uma vez só, depois da confirmação — nunca no
   * lugar dela.
   *
   * @param {object} resultado - retorno de `wfe.executar(...)` OU o `.dados` dele
   * @param {object} [opcoes]
   * @param {number} [opcoes.duracao=12000] - avisos costumam dizer onde
   *   resolver; precisam de mais tempo em tela que um sucesso.
   * @param {number} [opcoes.maximo=4] - teto de toasts. O excedente NÃO some
   *   em silêncio: vira um toast final que diz quantos foram.
   * @returns {number} quantidade de avisos encontrados (0 quando não há)
   */
  avisosDeWorkflow: (resultado, { duracao = 12000, maximo = 4 } = {}) => {
    const lista = resultado?.dados?.contexto?._avisos
      || resultado?.contexto?._avisos
      || [];
    if (!Array.isArray(lista) || lista.length === 0) return 0;

    // Ordem preservada — é a ordem das etapas, e ela carrega significado.
    // A deduplicação só colapsa strings IDÊNTICAS; como o executor prefixa
    // cada aviso com o nome da etapa, dois avisos distintos nunca colidem.
    const unicos = [...new Set(lista.filter((a) => typeof a === 'string' && a.trim()))];
    if (unicos.length === 0) return 0;

    for (const aviso of unicos.slice(0, maximo)) {
      toast.warning ? toast.warning(aviso, { duration: duracao }) : toast(aviso);
    }
    const excedente = unicos.length - maximo;
    if (excedente > 0) {
      const m = `E mais ${excedente} aviso(s) desta operação — consulte o histórico do workflow.`;
      toast.warning ? toast.warning(m, { duration: duracao }) : toast(m);
    }
    return unicos.length;
  },
};

export default uiFeedbackService;
