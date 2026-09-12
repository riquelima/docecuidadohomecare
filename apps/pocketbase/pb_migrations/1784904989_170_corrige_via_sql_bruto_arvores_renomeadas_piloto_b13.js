/// <reference path="../pb_data/types.d.ts" />
//
// Migration 170 — as migrations 168 e 169 (mesma campanha, minutos antes)
// rodaram sem erro, foram registradas como aplicadas, mas a palavra
// "piloto" continuou no rodapé depois de reiniciar o PocketBase e testar de
// novo — confirmado por leitura direta do `data.db` (cópia local, fora do
// PocketBase): o valor gravado continuava `"piloto-proposta-comercial"`,
// tanto em `sdp_templates.arvore` quanto no que seria a versão corrigida.
//
// Causa raiz (a real desta vez, confirmada por inspeção do `pb_data/
// types.d.ts` — os tipos do próprio runtime JS do PocketBase instalado
// aqui): `record.get('arvore')`/`record.set('arvore', objeto)` para um
// campo `json`, seguido de `app.save(record)`, NÃO estava persistindo a
// mutação de um objeto/array aninhado — nem a leitura+reatribuição direta
// (167), nem o clone via `JSON.parse(JSON.stringify(...))` (169). As duas
// migrations anteriores rodaram, não lançaram erro, e mesmo assim nada foi
// gravado — sintoma de uma camada de serialização do ORM/JSVM que não
// reconhece a mutação como uma mudança real do campo.
//
// Correção definitiva: em vez de passar pelo mapeamento objeto↔JSON do
// ORM, esta migration escreve diretamente na coluna via SQL cru
// (`app.db().newQuery(...)`, API confirmada em `pb_data/types.d.ts` —
// `BaseApp.db(): dbx.Builder`, `BaseBuilder.newQuery(sql): dbx.Query`,
// `Query.execute(): sql.Result`), usando a função `REPLACE()` nativa do
// SQLite sobre o TEXTO da coluna `arvore` — sem nenhuma camada de
// (des)serialização de objeto pelo meio. Substituição de string literal
// segura: o padrão (`"piloto-xxx"`) não contém aspas/backslash que
// exigissem escape especial dentro do JSON.
//
// Escopo — igual ao da migration 167 mais os dois campos identificados
// depois (167/168/169), agora numa única passada e para os 5 templates
// renomeados de uma vez (pedido explícito do usuário: "replica esse ajuste
// para todos os documentos que já ajustamos o título com a palavra
// piloto"): toda ocorrência de `piloto-<codigo-novo>` dentro da coluna
// `arvore` (texto JSON) de `sdp_templates` E `sdp_template_versoes`, para
// os 5 códigos já renomeados na migration 167. Nada além disso — nenhuma
// outra coluna, nenhum outro template, nenhuma regra de negócio tocada.
//
// Idempotente: a cláusula `WHERE arvore LIKE '%piloto-...%'` só afeta
// linhas que ainda contêm o valor antigo; rodar de novo não faz nada.

migrate((app) => {
  const RENOMEACOES = [
    { antigo: 'piloto-proposta-comercial', novo: 'proposta-comercial' },
    { antigo: 'piloto-declaracao-prestacao-servicos', novo: 'declaracao-prestacao-servicos' },
    { antigo: 'piloto-ordem-servico', novo: 'ordem-servico' },
    { antigo: 'piloto-plano-assistencial', novo: 'plano-assistencial' },
    { antigo: 'piloto-recibo-pagamento', novo: 'recibo-pagamento' },
  ];

  for (const { antigo, novo } of RENOMEACOES) {
    const padrao = `%${antigo}%`;

    try {
      const resTpl = app.db()
        .newQuery('UPDATE sdp_templates SET arvore = REPLACE(arvore, {:antigo}, {:novo}) WHERE codigo = {:novo} AND arvore LIKE {:padrao}')
        .bind({ antigo, novo, padrao })
        .execute();
      console.log(`[170] sdp_templates "${novo}": ${resTpl.rowsAffected()} linha(s) corrigida(s) via SQL cru.`);
    } catch (e) {
      console.warn(`[170] sdp_templates "${novo}": falhou (${e && e.message ? e.message : e}) — verificar manualmente.`);
    }

    try {
      const resVer = app.db()
        .newQuery(`UPDATE sdp_template_versoes SET arvore = REPLACE(arvore, {:antigo}, {:novo})
                   WHERE arvore LIKE {:padrao}
                     AND template IN (SELECT id FROM sdp_templates WHERE codigo = {:novo})`)
        .bind({ antigo, novo, padrao })
        .execute();
      console.log(`[170] sdp_template_versoes "${novo}": ${resVer.rowsAffected()} linha(s) corrigida(s) via SQL cru.`);
    } catch (e) {
      console.warn(`[170] sdp_template_versoes "${novo}": falhou (${e && e.message ? e.message : e}) — verificar manualmente.`);
    }
  }
}, (app) => {
  // Espelho exato do up() — mesma substituição de string, na direção
  // inversa (novo -> antigo), pelo mesmo motivo (nenhuma camada de
  // (des)serialização de objeto pelo meio).
  const RENOMEACOES = [
    { atual: 'proposta-comercial', antigo: 'piloto-proposta-comercial' },
    { atual: 'declaracao-prestacao-servicos', antigo: 'piloto-declaracao-prestacao-servicos' },
    { atual: 'ordem-servico', antigo: 'piloto-ordem-servico' },
    { atual: 'plano-assistencial', antigo: 'piloto-plano-assistencial' },
    { atual: 'recibo-pagamento', antigo: 'piloto-recibo-pagamento' },
  ];

  for (const { atual, antigo } of RENOMEACOES) {
    const padrao = `%${atual}%`;

    try {
      app.db()
        .newQuery('UPDATE sdp_templates SET arvore = REPLACE(arvore, {:atual}, {:antigo}) WHERE codigo = {:atual} AND arvore LIKE {:padrao}')
        .bind({ atual, antigo, padrao })
        .execute();
    } catch (e) {
      console.warn(`[170 down] sdp_templates "${atual}": falhou (${e && e.message ? e.message : e}).`);
    }

    try {
      app.db()
        .newQuery(`UPDATE sdp_template_versoes SET arvore = REPLACE(arvore, {:atual}, {:antigo})
                   WHERE arvore LIKE {:padrao}
                     AND template IN (SELECT id FROM sdp_templates WHERE codigo = {:atual})`)
        .bind({ atual, antigo, padrao })
        .execute();
    } catch (e) {
      console.warn(`[170 down] sdp_template_versoes "${atual}": falhou (${e && e.message ? e.message : e}).`);
    }
  }
});
