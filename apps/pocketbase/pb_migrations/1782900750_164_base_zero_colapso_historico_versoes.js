/// <reference path="../pb_data/types.d.ts" />
//
// Migration 164 — Base Zero: colapso do historico de versoes de sdp_templates
//
// Decisao arquitetural do usuario (23/07/2026): a Plataforma Documental passa a
// ser tratada como Base Zero. Nao existe ambiente de producao anterior a
// preservar — o backup pre-reset usado nas Fases 4/5 serviu apenas como fonte
// de leitura para recuperar o CONTEUDO final aprovado de cada template, nao
// como historico de negocio a manter.
//
// Efeito desta migration (dado, nao estrutura — nenhuma coluna/tabela/regra
// de acesso e alterada aqui):
//   - todas as linhas de `sdp_template_versoes` sao substituidas por
//     exatamente 1 linha por template (versao 1), com a MESMA arvore (arvore
//     semantica) que o template ja tinha — nenhum conteudo reconstruido ou
//     sintetizado, apenas o historico de revisoes anteriores e removido;
//   - `sdp_templates.versao_atual` e redefinido para 1 em todas as linhas;
//   - `registry_id`, `codigo`, `nome`, `categoria`, `estado`, `versao_dds`,
//     `componentes`, `placeholders`, `permissoes`, `autor`, `criado_em`,
//     `atualizado_em` permanecem exatamente como estavam.
//
// Idempotente: se todas as linhas de sdp_templates ja tiverem versao_atual=1
// E cada template ja tiver exatamente 1 linha em sdp_template_versoes com
// versao=1, a migration nao faz nada (up() e um no-op nesse caso).
//
// down(): este e um IMPORTANTE AVISO — a reversao completa (restaurar as 236
// versoes historicas originais) NAO e possivel a partir desta migration
// sozinha, porque descartar o historico antigo e o proprio objetivo
// arquitetural desta mudanca (nao um efeito colateral reversivel). Uma
// reversao real exigiria restaurar o backup
// `backups_pre_reset/FASE6_BASEZERO_data_backup_pre_migration_20260723.db`
// manualmente. O down() abaixo e deliberadamente um no-op que apenas avisa —
// ele NAO tenta recriar o historico removido.

migrate((app) => {
  const templates = app.findRecordsByFilter("sdp_templates", "", "", 0, 0);

  let templatesAlterados = 0;
  let versoesRemovidas = 0;
  let versoesCriadas = 0;

  for (const tpl of templates) {
    const codigo = tpl.get("codigo");
    const versoesExistentes = app.findRecordsByFilter(
      "sdp_template_versoes",
      `template = "${tpl.id}"`,
      "-versao",
      0,
      0
    );

    const jaColapsado =
      tpl.get("versao_atual") === 1 &&
      versoesExistentes.length === 1 &&
      versoesExistentes[0].get("versao") === 1;

    if (jaColapsado) {
      continue; // idempotente: nada a fazer para este template
    }

    // remove todas as versoes historicas deste template
    for (const v of versoesExistentes) {
      app.delete(v);
      versoesRemovidas++;
    }

    // recria exatamente 1 versao (v1), com o MESMO conteudo (arvore) que o
    // template ja tem hoje — nenhuma reconstrucao/sintese de conteudo.
    const versoesCollection = app.findCollectionByNameOrId("sdp_template_versoes");
    const novaVersao = new Record(versoesCollection, {
      template: tpl.id,
      versao: 1,
      arvore: tpl.get("arvore"),
      motivo:
        "Base Zero — versão final aprovada (histórico de desenvolvimento anterior removido por decisão arquitetural; conteúdo idêntico à última versão publicada pré-Base-Zero)",
      autor: tpl.get("autor"),
      data: tpl.get("atualizado_em"),
    });
    app.save(novaVersao);
    versoesCriadas++;

    tpl.set("versao_atual", 1);
    app.save(tpl);
    templatesAlterados++;
  }

  console.log(
    `[164] Base Zero: ${templatesAlterados} templates ajustados, ` +
      `${versoesRemovidas} versoes removidas, ${versoesCriadas} versoes v1 criadas.`
  );
}, (app) => {
  console.warn(
    "[164] down() e um NO-OP intencional: o colapso do historico de " +
      "versoes (Base Zero) nao e reversivel a partir desta migration, pois " +
      "descartar o historico antigo e o proprio objetivo da mudanca. Para " +
      "reverter de fato, restaure manualmente o backup " +
      "backups_pre_reset/FASE6_BASEZERO_data_backup_pre_migration_20260723.db"
  );
});
