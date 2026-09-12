/**
 * resetService.js — execução da função destrutiva "Zerar Sistema".
 *
 * Consome EXCLUSIVAMENTE `lib/moduleRegistry.js` como fonte de verdade dos
 * módulos elegíveis e da ordem segura de exclusão (filtrando por
 * `module.reset === true`). Nenhuma tela deve manter sua própria lista de
 * módulos — `ConfiguracoesPage.jsx` e `UsuariosPage.jsx` (as duas telas que
 * oferecem "Zerar Sistema") importam exclusivamente este serviço.
 *
 * 2026-07-21 (fase 2): este arquivo importava de `lib/resetRegistry.js`
 * (fonte exclusiva do Reset). Esse arquivo foi generalizado para
 * `lib/moduleRegistry.js`, que também serve `backupService.js` — mesmo
 * catálogo de módulos, cada rotina filtrando pela sua própria flag
 * (`reset`/`backup`). Nada do algoritmo abaixo mudou.
 *
 * Algoritmo preservado do que já existia em `ConfiguracoesPage.jsx` (a
 * implementação mais robusta das duas cópias antigas), só extraído para ser
 * compartilhado:
 *   1. Expande a seleção do usuário com os bloqueadores automáticos
 *      (AUTO_BLOCKERS) — coleções filho com relação obrigatória e sem
 *      cascadeDelete, que o PocketBase rejeitaria apagar depois do pai.
 *   2. Reordena a seleção final segundo SAFE_DELETE_ORDER (ordem
 *      topológica: filhos antes dos pais) e apaga em sequência.
 */
// A0.3: reset itera coleções dinamicamente (pb.collection(col)) — mesmo
// padrão EXEMPT já documentado em ConfiguracoesPage.jsx/BackupPage.jsx.
import pb from '@/lib/pocketbaseClient';
import { MODULE_REGISTRY, SAFE_DELETE_ORDER, AUTO_BLOCKERS, RESET_KEYWORD } from '@/lib/moduleRegistry';

export { RESET_KEYWORD };

/** Módulos elegíveis para reset (module.reset === true), na ordem
 * alfabética oficial do catálogo (ver moduleRegistry.js) — é o que as
 * telas devem renderizar como checkboxes. Retorna um array novo a cada
 * chamada (somente leitura por convenção; nenhuma tela deve mutá-lo). */
export function listarModulos() {
  return MODULE_REGISTRY.filter(m => m.reset === true);
}

async function apagarColecao(col) {
  const records = await pb.collection(col).getFullList({ fields: 'id', $autoCancel: false });
  if (records.length > 0) {
    await Promise.all(records.map(r => pb.collection(col).delete(r.id, { $autoCancel: false })));
  }
  return records.length;
}

/**
 * Executa o reset para as chaves selecionadas pelo usuário na UI.
 *
 * @param {string[]} selecao — chaves de RESET_MODULOS marcadas pelo usuário.
 * @returns {Promise<{ total: number }>} total de registros removidos.
 * @throws {Error} se alguma coleção da seleção falhar ao apagar (ex.: ainda
 *   bloqueada por uma relação não mapeada em AUTO_BLOCKERS) — a tela deve
 *   mostrar essa mensagem ao usuário, igual já fazia antes desta unificação.
 */
export async function executarReset(selecao) {
  if (!selecao || selecao.length === 0) return { total: 0 };

  // Defesa em profundidade (2026-08-02): até a auditoria que introduziu
  // exceções `reset: false` em MODULE_REGISTRY (`users` e os catálogos de
  // motor), TODA entrada do catálogo era resetável — não existia como
  // `selecao` conter uma chave "proibida" sem uma tela quebrada de
  // propósito. Agora existe, então esta função (não só a tela, que hoje só
  // monta checkboxes a partir de `listarModulos()`) filtra `selecao` para
  // conter exclusivamente chaves com `reset === true` — mesmo que uma
  // chamada futura (bug de tela, script, nova UI de "selecionar tudo") passe
  // `users` ou um catálogo de motor por engano, `executarReset` nunca os
  // apaga. Chaves desconhecidas (fora do catálogo) também são descartadas
  // aqui, mesmo comportamento de segurança.
  const chavesResetaveis = new Set(listarModulos().map(m => m.key));
  const descartadas = selecao.filter(col => !chavesResetaveis.has(col));
  if (descartadas.length > 0) {
    console.warn('[Reset] Ignorando chave(s) fora de MODULE_REGISTRY.reset===true:', descartadas);
  }
  selecao = selecao.filter(col => chavesResetaveis.has(col));
  if (selecao.length === 0) return { total: 0 };

  let total = 0;

  // Passo 1 — bloqueadores automáticos: limpa coleções filho ANTES das
  // coleções pai selecionadas, mesmo que o usuário não as tenha marcado.
  const blockersToDelete = new Set();
  selecao.forEach(col => {
    (AUTO_BLOCKERS[col] || []).forEach(blocker => {
      if (!selecao.includes(blocker)) blockersToDelete.add(blocker);
    });
  });

  for (const col of blockersToDelete) {
    try {
      total += await apagarColecao(col);
    } catch (e) {
      // Coleção pode não existir neste ambiente — ignora silenciosamente,
      // mesmo comportamento já existente antes desta unificação.
      console.warn(`[Reset] Bloqueador ${col} não encontrado:`, e.message);
    }
  }

  // Passo 2 — seleção do usuário, reordenada por SAFE_DELETE_ORDER (filhos
  // antes dos pais); chaves fora do mapa de ordem vão ao final, na ordem em
  // que foram selecionadas.
  const ordered   = SAFE_DELETE_ORDER.filter(col => selecao.includes(col));
  const remaining = selecao.filter(col => !SAFE_DELETE_ORDER.includes(col));

  for (const col of [...ordered, ...remaining]) {
    try {
      total += await apagarColecao(col);
    } catch (e) {
      // Se ainda houver bloqueio (ex.: relação nova não mapeada), propaga
      // com contexto — a tela mostra esse erro e interrompe o reset.
      throw new Error(`Falha ao limpar "${col}": ${e.message}`);
    }
  }

  return { total };
}
