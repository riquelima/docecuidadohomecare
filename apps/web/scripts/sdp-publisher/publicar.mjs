/**
 * SDP Publishing (2026-07-17) · script de execução real do Publisher oficial
 * contra o PocketBase de PRODUÇÃO (ou qualquer instância real acessível a
 * partir de onde este script rodar). Mesmo padrão já homologado em
 * `apps/web/scripts/migracao-b13/batch-1/carregar-lote-1.mjs` (autenticação,
 * variáveis de ambiente, wiring `registry-persistencia`) — nenhuma lógica de
 * conexão nova.
 *
 * O QUE ESTE SCRIPT FAZ, EXATAMENTE:
 *  1. Autentica como superuser no PocketBase (`PB_URL`/`PB_SUPERUSER_EMAIL`/
 *     `PB_SUPERUSER_PASSWORD`).
 *  2. Hidrata um Registry PERSISTENTE (`criarRegistryPersistente`) — carrega
 *     todos os templates hoje existentes em `sdp_templates`/
 *     `sdp_template_versoes`.
 *  3. Roda `publicarTemplates()` (`documentos-sdp/publisher/index.js`) sobre
 *     o manifesto oficial (`documentos-sdp/publisher/manifesto.js`) — hoje,
 *     `contrato-particular-servicos` e `piloto-proposta-comercial`.
 *  4. Grava um relatório JSON com o resultado (antes/depois de cada
 *     template) em `scripts/sdp-publisher/_relatorio-publicacao-<timestamp>.json`.
 *  5. Encerra com código de saída != 0 se qualquer item falhar.
 *
 * POR QUE VOCÊ RODA ESTE SCRIPT (E NÃO O AGENTE):
 * o ambiente onde a IA processa este pedido não tem acesso de rede ao seu
 * PocketBase real (`http://localhost:8091` só existe na sua máquina/servidor).
 * A publicação de verdade — a escrita em `sdp_templates`/`sdp_template_versoes`
 * do banco que o sistema realmente usa — precisa rodar de onde o PocketBase
 * está de fato acessível.
 *
 * EXECUÇÃO (a partir de `apps/web/`):
 *   PB_URL=http://127.0.0.1:8091 \
 *   PB_SUPERUSER_EMAIL=admin@docecuidado.com.br \
 *   PB_SUPERUSER_PASSWORD='***' \
 *   node --experimental-loader ./scripts/sdp-publisher/alias-loader.mjs \
 *        ./scripts/sdp-publisher/publicar.mjs
 *
 * Procedimento completo, validação visual pós-publicação e leitura do
 * relatório: `docs/architecture/document-platform/19_SDP_PUBLISHING.md`.
 */
import PocketBase from 'pocketbase';
import { writeFileSync } from 'node:fs';
import { criarRegistryPersistente } from '@/lib/documentos-sdp/registry-persistencia/index.js';
import { publicarTemplates, MANIFESTO_TEMPLATES } from '@/lib/documentos-sdp/publisher/index.js';

const AUTOR = 'sdp-publisher-cli';

/**
 * Instrumentação diagnóstica (2026-07-17, autorização pontual — ver
 * `19_SDP_PUBLISHING.md` / homologação Sprint 0, Gate 4). Extrai, de forma
 * estruturada, todo detalhe que o PocketBase (via SDK `pocketbase`,
 * `ClientResponseError`) devolve numa falha — sem alterar a lógica de
 * publicação, o fluxo do Publisher, o Adapter, o Registry ou os templates.
 * Serve só para o relatório JSON e o console trazerem collection/campo/
 * motivo/índice violado, em vez de apenas `.message`.
 */
function detalharErro(erro) {
  if (!erro) return null;
  return {
    mensagem: erro.message ?? String(erro),
    status: erro.status ?? null,
    url: erro.url ?? null,
    data: erro.data ?? null,
    response: erro.response ?? null,
    originalError: erro.originalError
      ? { mensagem: erro.originalError.message ?? String(erro.originalError) }
      : null,
  };
}

async function main() {
  const pbUrl = process.env.PB_URL ?? 'http://127.0.0.1:8091';
  const email = process.env.PB_SUPERUSER_EMAIL;
  const senha = process.env.PB_SUPERUSER_PASSWORD;
  if (!email || !senha) {
    console.error('ERRO: defina PB_SUPERUSER_EMAIL e PB_SUPERUSER_PASSWORD antes de rodar este script.');
    process.exit(1);
  }

  console.log(`[sdp-publisher] manifesto: ${MANIFESTO_TEMPLATES.length} template(s) — ${MANIFESTO_TEMPLATES.map((m) => m.codigo).join(', ')}`);

  const pb = new PocketBase(pbUrl);
  console.log(`[sdp-publisher] autenticando como superuser em ${pbUrl} ...`);
  await pb.collection('_superusers').authWithPassword(email, senha);
  console.log('[sdp-publisher] autenticado.');

  const registry = criarRegistryPersistente({ pb });
  const totalHidratado = await registry.hidratar();
  console.log(`[sdp-publisher] registry hidratado — ${totalHidratado} template(s) já persistido(s) encontrados.`);

  let resultados;
  let falhaFatal = null;
  try {
    resultados = await publicarTemplates({ registry, autor: AUTOR });
  } catch (erro) {
    falhaFatal = erro;
    resultados = [];
  }

  console.log('\n[sdp-publisher] ── resultado por template ──────────────────────');
  for (const r of resultados) {
    console.log(`  ${r.codigo}`);
    console.log(`    ação:            ${r.acao}`);
    console.log(`    versão:          ${r.versaoAnterior ?? '(novo)'} → ${r.versaoNova}`);
    console.log(`    estado:          ${r.estadoAnterior ?? '(novo)'} → ${r.estadoNovo}`);
    console.log(`    id (registry):   ${r.id}`);
    console.log(`    componentes:     ${r.componentes.map((c) => c.nome).join(', ')}`);
  }

  const relatorio = {
    executadoEm: new Date().toISOString(),
    pbUrl,
    autor: AUTOR,
    resultados,
    falhaFatal: detalharErro(falhaFatal),
  };
  const nomeArquivo = new URL(`./_relatorio-publicacao-${Date.now()}.json`, import.meta.url);
  writeFileSync(nomeArquivo, JSON.stringify(relatorio, null, 2));
  console.log(`\n[sdp-publisher] relatório gravado em ${nomeArquivo.pathname}`);

  if (falhaFatal) {
    console.error('\n[sdp-publisher] FALHA FATAL:', falhaFatal.message);
    console.error('[sdp-publisher] detalhe estruturado:', JSON.stringify(relatorio.falhaFatal, null, 2));
    process.exitCode = 1;
    return;
  }
  console.log('\n[sdp-publisher] concluído com sucesso.');
}

main().catch((e) => {
  console.error('[sdp-publisher] erro fatal:', e);
  process.exitCode = 1;
});
