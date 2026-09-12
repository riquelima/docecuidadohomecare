/**
 * backupService.js — geração e restauração de "Fazer Backup" / "Restaurar
 * Backup".
 *
 * Consome EXCLUSIVAMENTE `lib/moduleRegistry.js` como fonte de verdade das
 * coleções elegíveis (filtrando por `module.backup === true`) — mesmo
 * catálogo usado por `resetService.js`, cada um filtrando pela sua própria
 * flag. `ConfiguracoesPage.jsx` (única tela que oferece Backup) importa
 * exclusivamente este serviço; não mantém mais sua própria lista de
 * coleções (`COLLECTIONS_BACKUP`, removida nesta consolidação).
 *
 * Diagnóstico que motivou este arquivo (2026-07-21): "Fazer Backup"/
 * "Restaurar Backup" usava uma TERCEIRA lista hardcoded (`COLLECTIONS_BACKUP`
 * em `ConfiguracoesPage.jsx`), com apenas 11 coleções legadas — sem
 * Competências, Snapshots, Contratos, Leads, Propostas, Templates,
 * Documentos e outros módulos criados depois. Mesma causa raiz do bug já
 * corrigido em "Zerar Sistema": lista mantida manualmente, nunca
 * sincronizada quando um módulo novo era criado.
 *
 * IMPORTANTE — nada do algoritmo de backup/restauração foi alterado nesta
 * consolidação: mesmo formato de arquivo (`{versao, sistema, data,
 * collections}`), mesma lógica de restauração (create; em conflito 400 com
 * id existente, tenta update). Apenas a ORIGEM da lista de coleções mudou,
 * de um array hardcoded para o catálogo compartilhado.
 *
 * Ordem:
 *  - `gerarBackup()` (exportação) não tem dependência de ordem — leitura é
 *    sempre segura independente da sequência.
 *  - `restaurarBackup()` (importação) TEM dependência de ordem: registros
 *    pai precisam existir antes de registros filho que os referenciam via
 *    relação obrigatória (ex.: `competencias` antes de
 *    `competencia_snapshots`). Essa ordem é `SAFE_RESTORE_ORDER`, derivada
 *    automaticamente em `moduleRegistry.js` como o inverso exato de
 *    `SAFE_DELETE_ORDER` (o mesmo grafo de dependências já validado pelo
 *    Reset, percorrido na direção oposta) — não é uma lista nova mantida à
 *    mão. Coleções presentes no arquivo de backup mas não mapeadas em
 *    `SAFE_RESTORE_ORDER` (ex.: um backup antigo com uma coleção já
 *    removida do catálogo) são restauradas por último, na ordem em que
 *    aparecem no arquivo — mesmo comportamento de fallback já usado em
 *    `resetService.js` para chaves fora de `SAFE_DELETE_ORDER`.
 */
// A0.3: backup itera coleções dinamicamente (pb.collection(col)) — mesmo
// padrão EXEMPT já documentado em ConfiguracoesPage.jsx/resetService.js.
import pb from '@/lib/pocketbaseClient';
import { MODULE_REGISTRY, SAFE_RESTORE_ORDER } from '@/lib/moduleRegistry';

/** Módulos elegíveis para backup (module.backup === true), na ordem
 * alfabética oficial do catálogo (ver moduleRegistry.js) — é o que as
 * telas devem renderizar como pills/checkboxes. Retorna um array novo a
 * cada chamada (somente leitura por convenção). */
export function listarModulosBackup() {
  return MODULE_REGISTRY.filter(m => m.backup === true);
}

/**
 * Gera o objeto de backup completo, lendo todas as coleções marcadas
 * `backup: true` no catálogo. Formato do objeto retornado inalterado desde
 * a versão anterior à consolidação: `{ versao, sistema, data, collections }`.
 *
 * @returns {Promise<{ backup: object, total: number }>}
 */
export async function gerarBackup() {
  const modulos = listarModulosBackup();
  const backup = {
    versao: '1.0',
    sistema: 'Salutis Care OS',
    data: new Date().toISOString(),
    collections: {},
  };
  for (const m of modulos) {
    try {
      // `users` (2026-08-02, auditoria de moduleRegistry.js): a partir desta
      // consolidação `users` entra no catálogo com `backup: true` (nunca com
      // `reset: true` — ver moduleRegistry.js). `getFullList()` sem `fields`
      // traria password/hash/tokenKey no JSON exportado — mesmo cuidado que
      // `BackupPage.jsx` já tomava para a rota própria dela; replicado aqui
      // porque esta é a OUTRA rota de Backup do sistema (AbaBackup em
      // Configurações), que passou a incluir `users` pela primeira vez nesta
      // mesma mudança.
      const opts = { $autoCancel: false };
      if (m.key === 'users') {
        opts.fields = 'id,email,name,role,created,updated,verified,emailVisibility';
      }
      backup.collections[m.key] = await pb.collection(m.key).getFullList(opts);
    } catch (e) {
      // Coleção pode não existir neste ambiente — mesmo comportamento já
      // existente antes desta unificação (array vazio, não interrompe o backup).
      backup.collections[m.key] = [];
    }
  }
  const total = Object.values(backup.collections).reduce((s, arr) => s + arr.length, 0);
  return { backup, total };
}

/**
 * Restaura um backup previamente gerado. Preserva exatamente a lógica de
 * conflito já existente: tenta `create`; se falhar com 400 e o registro já
 * tiver um `id`, tenta `update` nesse id (registro já existe → mescla).
 *
 * Diferença em relação à versão anterior (que apenas percorria o array
 * hardcoded `COLLECTIONS_BACKUP` sempre na mesma ordem): agora percorre as
 * coleções realmente presentes no arquivo carregado — permitindo restaurar
 * backups antigos (com menos coleções) ou futuros (com mais) sem alterar
 * este código — reordenadas por `SAFE_RESTORE_ORDER` para respeitar
 * dependências pai→filho.
 *
 * @param {{ collections: Record<string, any[]> }} data — conteúdo já
 *   parseado (JSON.parse) do arquivo de backup selecionado pelo usuário.
 * @returns {Promise<{ importados: number, erros: number, detalhes: Array<{col:string, importados:number, erros:number}> }>}
 */
export async function restaurarBackup(data) {
  const presentes = Object.keys(data?.collections || {});
  const ordered   = SAFE_RESTORE_ORDER.filter(col => presentes.includes(col));
  const remaining = presentes.filter(col => !SAFE_RESTORE_ORDER.includes(col));

  let importados = 0, erros = 0;
  const detalhes = [];

  for (const col of [...ordered, ...remaining]) {
    const records = data.collections[col];
    if (!Array.isArray(records) || records.length === 0) continue;
    let ci = 0, ce = 0;
    for (const record of records) {
      // `users`: nunca tentar repor senha — PocketBase rejeita, e o backup
      // nunca contém esses campos de qualquer forma (ver gerarBackup() acima
      // e BackupPage.jsx) — removidos defensivamente aqui também, para um
      // arquivo de backup de origem externa/antiga que ainda os contenha.
      const record_ = col === 'users'
        ? (() => { const { password, passwordHash, tokenKey, ...rest } = record; return rest; })()
        : record;
      try {
        try {
          await pb.collection(col).create(record_, { $autoCancel: false });
        } catch (err) {
          if (err.status === 400 && record_.id) {
            await pb.collection(col).update(record_.id, record_, { $autoCancel: false });
          } else {
            throw err;
          }
        }
        ci++; importados++;
      } catch {
        ce++; erros++;
      }
    }
    detalhes.push({ col, importados: ci, erros: ce });
  }

  return { importados, erros, detalhes };
}
