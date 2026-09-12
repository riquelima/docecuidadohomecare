/**
 * apiErrors.js — helper mínimo para distinguir "não encontrado" (esperado)
 * de erro real, usado pelas abas do Workspace do Paciente (Fase B.1 —
 * homologação e correções).
 *
 * Contexto do porquê existe: chamadas do tipo `getFirstListItem`/
 * `buscarPorPaciente` do PocketBase lançam um erro HTTP 404 quando não há
 * registro — essa é a forma NORMAL do SDK dizer "não existe ainda" (ex.:
 * paciente sem escala padrão configurada). Antes da Fase B.1, o
 * `.catch(() => null)` em cada chamada tratava 404 (esperado) e qualquer
 * outro erro (rede fora do ar, 500, permissão) exatamente da mesma forma —
 * por isso uma falha de rede real aparecia como "sem dados", o achado #3
 * da homologação.
 *
 * Este helper só faz uma coisa: se o erro for um 404 do PocketBase, devolve
 * o valor "vazio" de fallback (comportamento já existente, preservado).
 * Qualquer outro status relança o erro, para ser capturado pelo try/catch
 * externo da aba e virar o estado `erro` (distinto de vazio). Não é uma
 * abstração nova de tratamento de erro — é o mesmo padrão de "catch
 * seletivo" já usado no restante do app, só nomeado para não repetir a
 * checagem `err?.status === 404` em cada aba.
 */
export function seNaoEncontrado(fallback) {
  return (err) => {
    if (err?.status === 404) return fallback;
    throw err;
  };
}
