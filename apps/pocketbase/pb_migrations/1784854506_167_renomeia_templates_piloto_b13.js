/// <reference path="../pb_data/types.d.ts" />
//
// Migration 167 — remove o prefixo `piloto-` (nome interno do piloto B13,
// nunca destinado a aparecer para o usuário final) do `codigo`/`registry_id`
// dos templates SDP que ainda o carregavam, a pedido explícito do usuário
// (a palavra aparecia na tela "Estúdio de Modelos" — ver captura de tela
// anexada ao pedido, subtítulo "piloto-proposta-comercial · versão 1").
//
// Renomeações (5 templates — o 6º, `piloto-contrato-particular`, já havia
// sido excluído definitivamente do banco na migration 165, arquivado e sem
// uso; nada a fazer para ele aqui):
//   piloto-proposta-comercial              -> proposta-comercial
//   piloto-contrato-particular              -> (já excluído, migration 165)
//   piloto-declaracao-prestacao-servicos    -> declaracao-prestacao-servicos
//   piloto-ordem-servico                    -> ordem-servico
//   piloto-plano-assistencial               -> plano-assistencial
//   piloto-recibo-pagamento                 -> recibo-pagamento
//
// Escopo desta migration: SOMENTE os campos `codigo`, `registry_id` (ambos
// em `sdp_templates`) e a chave `meta.template` dentro do JSON `arvore`
// (tanto na linha viva de `sdp_templates` quanto na(s) linha(s) de
// `sdp_template_versoes` do mesmo template — após a Base Zero (migration
// 164) existe exatamente 1 linha de versão por template, mas o loop abaixo
// atualiza todas as que encontrar, por segurança). NADA MAIS é alterado:
// `nome`, `categoria`, `estado`, `versao_atual`, `versao_dds`,
// `componentes`, `placeholders`, `permissoes`, `autor`, datas — todos
// preservados exatamente como estavam. Nenhuma regra de negócio, layout,
// conteúdo de documento ou histórico de versão é tocado.
//
// Por que é seguro: `registry_id`/`codigo` NÃO são chave de relacionamento
// em nenhuma outra tabela — `documentos_gerados.template_id` e
// `sdp_template_versoes.template` referenciam sempre o `id` interno
// (autogerado, 15 caracteres, nunca contém "piloto") das linhas de
// `sdp_templates`, nunca o `codigo`. Documentos já gerados a partir destes
// templates continuam corretamente vinculados após esta renomeação.
//
// Correspondência obrigatória no código-fonte (já aplicada na mesma
// rodada): `context-builder/mappers/index.js` (chaves de despacho),
// `publisher/manifesto.js` (`codigo` de cada entrada), `workflowExecutor.js`
// e `PropostaViewModal.jsx` (`CODIGO_SDP_PROPOSTA`), `GerarDocumentoWizard.jsx`
// (`codigoSdp`), e o `CODIGO` exportado por cada `template.js`-fonte em
// `lib/documentos-sdp/piloto-b13/`. Sem essa correspondência, a próxima
// geração de documento via SDP para estes 5 tipos falharia por não
// encontrar o template pelo `codigo` antigo.
//
// Idempotente: cada bloco confere se o `codigo` antigo ainda existe antes
// de renomear; se não existir (já renomeado, ou nunca existiu), pula com
// log — mesmo padrão já usado nas demais migrations desta collection.

migrate((app) => {
  const RENOMEACOES = [
    { antigo: 'piloto-proposta-comercial', novo: 'proposta-comercial' },
    { antigo: 'piloto-declaracao-prestacao-servicos', novo: 'declaracao-prestacao-servicos' },
    { antigo: 'piloto-ordem-servico', novo: 'ordem-servico' },
    { antigo: 'piloto-plano-assistencial', novo: 'plano-assistencial' },
    { antigo: 'piloto-recibo-pagamento', novo: 'recibo-pagamento' },
  ];

  for (const { antigo, novo } of RENOMEACOES) {
    const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${antigo}"`);
    if (!tpl) {
      console.log(`[167] template "${antigo}" não encontrado em sdp_templates — nada a fazer (já renomeado ou nunca existiu).`);
      continue;
    }

    const registryIdAntigo = tpl.get('registry_id');
    const prefixoEsperado = `tpl_${antigo}_`;
    if (typeof registryIdAntigo !== 'string' || !registryIdAntigo.startsWith(prefixoEsperado)) {
      console.warn(`[167] template "${antigo}" (${tpl.id}) com registry_id inesperado ("${registryIdAntigo}") — abortando este item por segurança, nada foi alterado.`);
      continue;
    }
    const sufixoUuid = registryIdAntigo.slice(prefixoEsperado.length);
    const registryIdNovo = `tpl_${novo}_${sufixoUuid}`;

    const arvore = tpl.get('arvore');
    if (arvore && arvore.meta && arvore.meta.template === antigo) {
      arvore.meta.template = novo;
    }

    tpl.set('codigo', novo);
    tpl.set('registry_id', registryIdNovo);
    tpl.set('arvore', arvore);
    app.save(tpl);

    const versoes = app.findRecordsByFilter('sdp_template_versoes', `template = "${tpl.id}"`, '', 0, 0);
    let versoesAtualizadas = 0;
    for (const v of versoes) {
      const arvoreVersao = v.get('arvore');
      if (arvoreVersao && arvoreVersao.meta && arvoreVersao.meta.template === antigo) {
        arvoreVersao.meta.template = novo;
        v.set('arvore', arvoreVersao);
        app.save(v);
        versoesAtualizadas++;
      }
    }

    console.log(`[167] "${antigo}" -> "${novo}" (${tpl.id}): codigo/registry_id renomeados, ${versoesAtualizadas} linha(s) de sdp_template_versoes atualizada(s).`);
  }
}, (app) => {
  const REVERSOES = [
    { atual: 'proposta-comercial', antigo: 'piloto-proposta-comercial' },
    { atual: 'declaracao-prestacao-servicos', antigo: 'piloto-declaracao-prestacao-servicos' },
    { atual: 'ordem-servico', antigo: 'piloto-ordem-servico' },
    { atual: 'plano-assistencial', antigo: 'piloto-plano-assistencial' },
    { atual: 'recibo-pagamento', antigo: 'piloto-recibo-pagamento' },
  ];

  for (const { atual, antigo } of REVERSOES) {
    const tpl = app.findFirstRecordByFilter('sdp_templates', `codigo = "${atual}"`);
    if (!tpl) {
      console.log(`[167 down] template "${atual}" não encontrado — nada a reverter.`);
      continue;
    }
    const registryIdAtual = tpl.get('registry_id');
    const prefixoEsperado = `tpl_${atual}_`;
    if (typeof registryIdAtual !== 'string' || !registryIdAtual.startsWith(prefixoEsperado)) {
      console.warn(`[167 down] template "${atual}" (${tpl.id}) com registry_id inesperado — abortando reversão deste item por segurança.`);
      continue;
    }
    const sufixoUuid = registryIdAtual.slice(prefixoEsperado.length);

    const arvore = tpl.get('arvore');
    if (arvore && arvore.meta && arvore.meta.template === atual) {
      arvore.meta.template = antigo;
    }
    tpl.set('codigo', antigo);
    tpl.set('registry_id', `tpl_${antigo}_${sufixoUuid}`);
    tpl.set('arvore', arvore);
    app.save(tpl);

    const versoes = app.findRecordsByFilter('sdp_template_versoes', `template = "${tpl.id}"`, '', 0, 0);
    for (const v of versoes) {
      const arvoreVersao = v.get('arvore');
      if (arvoreVersao && arvoreVersao.meta && arvoreVersao.meta.template === atual) {
        arvoreVersao.meta.template = antigo;
        v.set('arvore', arvoreVersao);
        app.save(v);
      }
    }
    console.log(`[167 down] "${atual}" -> "${antigo}" (${tpl.id}) revertido.`);
  }
});
