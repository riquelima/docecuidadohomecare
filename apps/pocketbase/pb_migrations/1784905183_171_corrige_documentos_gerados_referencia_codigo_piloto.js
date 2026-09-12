/// <reference path="../pb_data/types.d.ts" />
//
// Migration 171 — a 170 corrigiu o TEMPLATE no Registry (`sdp_templates`/
// `sdp_template_versoes`), mas o print mais recente do usuário mostrou a
// palavra "piloto" ainda visível em CARTÕES da Central de Documentos — ou
// seja, em `documentos_gerados` já existentes, não no template. Pedido
// explícito do usuário: "replica esse ajuste para todos os documentos que
// já ajustamos o título com a palavra piloto".
//
// Causa raiz (uma terceira, distinta das 168/169/170, no mesmo tema):
// `documentos_gerados` é uma coleção INDEPENDENTE do Registry — cada linha
// grava, no momento da geração, um SNAPSHOT do que foi gerado NAQUELE
// instante (por design — `conteudo_gerado`/`template_content_snapshot` são
// o HTML já congelado; `codigo_template_sdp` e `dados_snapshot._meta.
// codigo_sdp` gravam qual `codigo` de template foi usado). Todo documento
// gerado ANTES da migration 167 (renomeação piloto-* -> *) tem esses 4
// campos carregando o `codigo` ANTIGO — a renomeação do Registry não
// alcança (e não deveria, por design) linhas de dados já persistidas.
//
// Isso causa DOIS problemas, não só um:
//   1. Cosmético — o rodapé do HTML congelado (`conteudo_gerado`/
//      `template_content_snapshot`) mostra "piloto-proposta-comercial"
//      (o que o usuário está vendo nos cartões da Central de Documentos).
//   2. Funcional (mais sério, silencioso) — a reconstrução usada pela
//      exportação nativa Word/PDF (`reconstruirExportacaoSdp`,
//      `documentos-sdp/geracao-consumidor/reconstruirExportacao.js`)
//      procura o template no Registry por `documento.codigo_template_sdp
//      || dados_snapshot._meta.codigo_sdp`. Como o Registry só conhece o
//      `codigo` NOVO (pós-167) e o documento antigo referencia o `codigo`
//      ANTIGO, a busca não encontra o template — a reconstrução retorna
//      `null` silenciosamente (contrato de "melhor esforço" da própria
//      função) e a exportação desses documentos específicos cai no
//      caminho legado (.doc HTML), mesmo depois de toda a evolução do
//      motor DOCX nativo. Ninguém tinha notado ainda porque não gera erro.
//
// Correção: mesma técnica SQL cru já validada na migration 170 (nenhuma
// camada de (des)serialização de objeto do ORM pelo meio) — substitui a
// string literal `piloto-<codigo>` por `<codigo>` em `documentos_gerados`,
// nas 4 colunas onde ela pode ter sido gravada (`codigo_template_sdp` é
// texto simples; `conteudo_gerado`/`template_content_snapshot` são HTML;
// `dados_snapshot` é JSON-como-texto — substituição de string literal é
// segura nos 3 formatos, mesmo raciocínio da 170).
//
// Escopo: SOMENTE essas 4 colunas, SOMENTE linhas que contêm a string
// antiga, para os 5 códigos já renomeados na migration 167. Nenhuma outra
// coluna (`titulo`, `paciente_id`, `contrato_id`, `status`, etc.) é
// tocada — o conteúdo semântico/de negócio do documento não muda, só a
// etiqueta de código do template que aparece nele.
//
// Idempotente: `WHERE coluna LIKE '%piloto-...%'` só afeta linhas que
// ainda contêm o valor antigo.

migrate((app) => {
  const RENOMEACOES = [
    { antigo: 'piloto-proposta-comercial', novo: 'proposta-comercial' },
    { antigo: 'piloto-declaracao-prestacao-servicos', novo: 'declaracao-prestacao-servicos' },
    { antigo: 'piloto-ordem-servico', novo: 'ordem-servico' },
    { antigo: 'piloto-plano-assistencial', novo: 'plano-assistencial' },
    { antigo: 'piloto-recibo-pagamento', novo: 'recibo-pagamento' },
  ];

  const COLUNAS = ['codigo_template_sdp', 'conteudo_gerado', 'template_content_snapshot', 'dados_snapshot'];

  for (const { antigo, novo } of RENOMEACOES) {
    const padrao = `%${antigo}%`;
    for (const coluna of COLUNAS) {
      try {
        const res = app.db()
          .newQuery(`UPDATE documentos_gerados SET ${coluna} = REPLACE(${coluna}, {:antigo}, {:novo}) WHERE ${coluna} LIKE {:padrao}`)
          .bind({ antigo, novo, padrao })
          .execute();
        console.log(`[171] documentos_gerados.${coluna} ("${antigo}" -> "${novo}"): ${res.rowsAffected()} linha(s) corrigida(s).`);
      } catch (e) {
        console.warn(`[171] documentos_gerados.${coluna} ("${antigo}"): falhou (${e && e.message ? e.message : e}) — verificar manualmente.`);
      }
    }
  }
}, (app) => {
  const RENOMEACOES = [
    { atual: 'proposta-comercial', antigo: 'piloto-proposta-comercial' },
    { atual: 'declaracao-prestacao-servicos', antigo: 'piloto-declaracao-prestacao-servicos' },
    { atual: 'ordem-servico', antigo: 'piloto-ordem-servico' },
    { atual: 'plano-assistencial', antigo: 'piloto-plano-assistencial' },
    { atual: 'recibo-pagamento', antigo: 'piloto-recibo-pagamento' },
  ];

  const COLUNAS = ['codigo_template_sdp', 'conteudo_gerado', 'template_content_snapshot', 'dados_snapshot'];

  for (const { atual, antigo } of RENOMEACOES) {
    const padrao = `%${atual}%`;
    for (const coluna of COLUNAS) {
      try {
        app.db()
          .newQuery(`UPDATE documentos_gerados SET ${coluna} = REPLACE(${coluna}, {:atual}, {:antigo}) WHERE ${coluna} LIKE {:padrao}`)
          .bind({ atual, antigo, padrao })
          .execute();
      } catch (e) {
        console.warn(`[171 down] documentos_gerados.${coluna} ("${atual}"): falhou (${e && e.message ? e.message : e}).`);
      }
    }
  }
});
