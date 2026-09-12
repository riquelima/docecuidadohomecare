/**
 * reconstruirExportacao.js — 2026-07-24, complemento do Word OOXML real /
 * PDF vetorial ("Opção A" + "evoluir tudo que devemos nesse módulo").
 *
 * Problema real reportado pelo usuário: exportar um documento JÁ SALVO pela
 * Central de Documentos ainda produzia o ".doc" HTML legado (arquivo
 * "Teste.doc" verificado — HTML com xmlns:w), porque o caminho nativo só
 * existia para gerações recém-feitas (que carregam `_exportacaoSdp`
 * transiente). Documento persistido não guarda a árvore resolvida — mas
 * guarda TUDO que é preciso para reconstruí-la:
 *
 *   - `dados_snapshot` — o contexto MAPEADO exato usado na geração
 *     (gravado por `gerarDocumentoViaSdp`, com `_meta` à parte);
 *   - `codigo_template_sdp` + `versao_template` — qual template e qual
 *     versão dele geraram o documento;
 *   - a árvore do template — no Registry persistente (versão atual em
 *     `sdp_templates.arvore`; versões anteriores em `historico[].arvore`,
 *     hidratado de `sdp_template_versoes`).
 *
 * Reconstrução = reaplicar o snapshot sobre a árvore do template via
 * `SDP.preview(..., destino: 'renderizavel', modoEmBranco: true)` — o
 * `modoEmBranco` é seguro e necessário: um snapshot pode conter campos
 * vazios legítimos (emissão em branco); para documentos com dados, o
 * resultado é idêntico ao da geração original (mesmo motor, mesmo contexto,
 * mesma árvore). Tipo incompatível/catálogo continuam fail-closed.
 *
 * MELHOR ESFORÇO por contrato: qualquer falha (template excluído do
 * Registry, snapshot ilegível, rede) retorna `null` e o chamador
 * (`documentExportService`) cai no caminho legado — a exportação nunca
 * quebra por causa da reconstrução.
 */
import pb from '@/lib/pocketbaseClient';
import { SDP } from '@/lib/sdp';
import { criarRegistryPersistente } from '../registry-persistencia/index.js';
// SDP-PO-012 (Checkpoint D): reconstrução prefere o SNAPSHOT do branding da
// emissão (`_meta.marca`, gravado por gerarDocumentoViaSdp) — fidelidade ao
// que foi emitido; mudar o branding depois não reescreve documentos antigos.
// Fallback (documentos anteriores ao snapshot): marca DOCUMENTAL viva
// (mesmo bloqueio por Logo para Documentos da geração).
import { resolverMarcaDocumental } from '../marca-organizacao/index.js';

let registrySingleton = null;
async function obterRegistryHidratado() {
  if (!registrySingleton) registrySingleton = criarRegistryPersistente({ pb });
  if (!registrySingleton._diagnostico.estaHidratado()) {
    await registrySingleton.hidratar();
  }
  return registrySingleton;
}

/** Só para testes — permite injetar/limpar o singleton. */
export function _resetRegistryParaTeste() {
  registrySingleton = null;
}

/**
 * @param {Object} documento — registro de `documentos_gerados` (persistido).
 * @returns {Promise<{documentoRenderizavel: Object, marca: Object}|null>}
 */
export async function reconstruirExportacaoSdp(documento) {
  try {
    const snapshotBruto = documento?.dados_snapshot;
    if (!snapshotBruto) return null;
    const snapshot = typeof snapshotBruto === 'string' ? JSON.parse(snapshotBruto) : snapshotBruto;
    const codigo = documento?.codigo_template_sdp || snapshot?._meta?.codigo_sdp;
    if (!codigo) return null;

    // `_meta` é rastreabilidade, não contexto documental; `empresa` (se um
    // dia aparecer num snapshot) vem sempre da marca em tempo de render
    // (SC-FUND-02), nunca do snapshot.
    const { _meta, empresa, ...contexto } = snapshot;

    const registry = await obterRegistryHidratado();
    const resumo = registry.listar().find((t) => t.codigo === codigo);
    if (!resumo) return null;
    const completo = registry.obter(resumo.id);

    // Fidelidade de versão: usa a árvore da MESMA versão do template que
    // gerou o documento, quando disponível no histórico; caso contrário, a
    // versão atual (o conteúdo persistido `conteudo_gerado` permanece a
    // fonte de verdade do que foi emitido originalmente — esta reconstrução
    // serve à exportação nativa, nunca reescreve o documento salvo).
    const versaoAlvo = documento?.versao_template ?? _meta?.versao_template_sdp ?? null;
    const daVersao = versaoAlvo != null
      ? (completo?.historico ?? []).find((h) => h.versao === versaoAlvo)?.arvore
      : null;
    const arvoreTemplate = daVersao ?? completo?.arvore;
    if (!arvoreTemplate) return null;

    const marca = _meta?.marca && typeof _meta.marca === 'object'
      ? _meta.marca
      : await resolverMarcaDocumental();

    // SDP-PO-012 (correções do PO — fidelidade de reexportação): a
    // composição documental (modalidade Completa/Simplificada, blocos de
    // cenários, identificação real do rodapé) atua sobre a árvore SEMÂNTICA
    // resolvida — obtida via `SDP.generate` com o template EM MEMÓRIA (a
    // árvore da versão emitida, nunca refetch do Registry, que pode ter
    // avançado). Quando `_meta.composicao` foi persistida na emissão, a
    // MESMA função pura da geração/Preview é reaplicada aqui — a
    // reexportação pela Central de Documentos reproduz fielmente a
    // composição original (inclusive a Simplificada).
    const gerado = SDP.generate(
      { id: `reconstrucao-${codigo}`, estado: 'publicado', versaoAtual: versaoAlvo ?? completo?.versaoAtual ?? 1, arvore: arvoreTemplate, permissoes: {} },
      contexto,
      { marca, modoEmBranco: true },
    );
    let arvoreSemantica = gerado.arvore;
    const composicao = _meta?.composicao;
    if (composicao && typeof composicao === 'object') {
      const { comporArvoreDocumentoProposta } = await import('../proposta-comercial/composicaoDocumentoProposta.js');
      arvoreSemantica = comporArvoreDocumentoProposta(arvoreSemantica, {
        proposta: composicao.proposta || {},
        opcoes: composicao.opcoes || null,
        modalidade: composicao.modalidade,
        marca,
        assinantes: composicao.assinantes || null,
      });
    }
    // SDP-PO-013 (§12): emissão originalmente EM BRANCO (`_meta.em_branco`,
    // gravado pela geração) reaplica na reexportação a MESMA apresentação
    // editorial da emissão — linhas de preenchimento manual e omissão de
    // seções sem conteúdo. Documentos com dados reais não passam por aqui.
    if (_meta?.em_branco === true) {
      const { aplicarApresentacaoEmBranco } = await import('./apresentacaoEmBranco.js');
      arvoreSemantica = aplicarApresentacaoEmBranco(arvoreSemantica);
    }
    const documentoRenderizavel = SDP.preview(arvoreSemantica, { marca, destino: 'renderizavel' });
    return { documentoRenderizavel, marca };
  } catch (e) {
    // SDP-PO-012 (correção 8 do PO): o BLOQUEIO por logo documental ausente
    // NUNCA é contornado pelo caminho legado — propaga com a orientação ao
    // usuário (toast dos chamadores de exportação).
    if (e?.code === 'ERR_LOGO_DOCUMENTAL_AUSENTE' || e?.name === 'LogoDocumentalAusenteError') {
      throw e;
    }
    console.warn('[reconstruirExportacaoSdp] reconstrução indisponível — exportação seguirá pelo caminho legado:', e?.message);
    return null;
  }
}
