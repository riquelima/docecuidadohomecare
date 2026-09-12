/// <reference path="../pb_data/types.d.ts" />
// Migration 138 - Sprint 0 (Gate 4, ADR-013): saneamento de numeracao
// historica (Reparo B) do template "piloto-proposta-comercial". NAO
// implementa/altera a ADR-013, NAO altera o Template Registry, NAO cria
// versao nova, NAO toca em arvore/componentes/placeholders/permissoes/
// autor/motivo/data de nenhuma linha.
//
// Diagnostico que autoriza este reparo (Gate 4): a linha `versao=3` de
// `sdp_template_versoes` para este template e, por hash (SHA-256 sobre JSON
// canonico), BYTE A BYTE identica ao artefato oficial
// `_arvore-depois-proposta.json` (gerado pela rotina de snapshot da migracao
// Smart Layout v1.2, 2026-07-17T14:50:34, antes de qualquer tentativa de
// publicacao) - e o `template.js`-fonte nao foi alterado entre esse
// snapshot e a publicacao de hoje (mesmo mtime, nenhum commit no
// intervalo). Ou seja: so existiram DOIS conteudos distintos para este
// template (a arvore original de 2026-07-15 e a arvore Smart Layout v1.2);
// o rotulo "3" nao corresponde a uma terceira mudanca de conteudo - e a
// mesma segunda mudanca que uma tentativa anterior (2026-07-17T20:34,
// codigo ainda sem a correcao da ADR-013) tentou registrar como "2" e
// falhou por colisao de unicidade (template+versao), deixando
// `versao_atual` adiantado sem a linha correspondente. Esta migration so
// corrige a NUMERACAO - nao recria conteudo, nao move dado, nao altera a
// arvore ja correta.
//
// CORRECAO 31/07/2026 (homologacao isolada, achado real de execucao):
// `app.findFirstRecordByFilter` lanca excecao quando nao encontra nada -
// nao retorna null/undefined. Os `if (!tpl)`/`if (!linhaVersao)` originais
// nunca chegavam a rodar nesse caso: a migration inteira abortava com
// "sql: no rows in result set" antes do guard. Isso so se manifestou ao
// tentar aplicar a cadeia de migrations do zero (banco novo) - no dev, o
// registro ja existe por historico acumulado, entao o caminho de excecao
// nunca foi exercitado. A correcao abaixo so troca a captura do "nao
// encontrado" para funcionar de verdade; a logica e o comportamento
// pretendido (registrados nos comentarios acima) sao exatamente os mesmos.
function primeiroOuNulo(app, colecao, filtro) {
  try {
    return app.findFirstRecordByFilter(colecao, filtro);
  } catch (e) {
    return null;
  }
}

migrate((app) => {
  const CODIGO = 'piloto-proposta-comercial';
  const VERSAO_ORIGINAL_ERRADA = 3;
  const VERSAO_CORRIGIDA = 2;

  const tpl = primeiroOuNulo(app, 'sdp_templates', `codigo = "${CODIGO}"`);
  if (!tpl) {
    console.log(`[138-reparo] template "${CODIGO}" nao encontrado em sdp_templates - nada a fazer.`);
    return;
  }

  const linhaVersao = primeiroOuNulo(
    app,
    'sdp_template_versoes',
    `template = "${tpl.id}" && versao = ${VERSAO_ORIGINAL_ERRADA}`,
  );
  if (!linhaVersao) {
    console.log(`[138-reparo] nenhuma linha com versao=${VERSAO_ORIGINAL_ERRADA} para "${CODIGO}" - nada a fazer (reparo ja aplicado ou estado mudou).`);
  } else {
    linhaVersao.set('versao', VERSAO_CORRIGIDA);
    app.save(linhaVersao);
    console.log(`[138-reparo] sdp_template_versoes id=${linhaVersao.id}: versao ${VERSAO_ORIGINAL_ERRADA} -> ${VERSAO_CORRIGIDA} (arvore/componentes/placeholders/autor/motivo/data inalterados).`);
  }

  const versaoAtual = tpl.get('versao_atual');
  if (versaoAtual !== VERSAO_ORIGINAL_ERRADA) {
    console.log(`[138-reparo] sdp_templates.versao_atual atual e ${versaoAtual} (esperado ${VERSAO_ORIGINAL_ERRADA}) - nao alterado.`);
  } else {
    tpl.set('versao_atual', VERSAO_CORRIGIDA);
    app.save(tpl);
    console.log(`[138-reparo] sdp_templates.versao_atual de "${CODIGO}" corrigido: ${VERSAO_ORIGINAL_ERRADA} -> ${VERSAO_CORRIGIDA}.`);
  }

  // Validacao (somente leitura) - estado final apos o reparo.
  const tplDepois = primeiroOuNulo(app, 'sdp_templates', `codigo = "${CODIGO}"`);
  if (!tplDepois) {
    console.log(`[138-reparo][validacao] template "${CODIGO}" nao encontrado apos o reparo - inesperado, mas nao bloqueante.`);
    return;
  }
  const versoesDepois = app.findRecordsByFilter('sdp_template_versoes', `template = "${tplDepois.id}"`, '+versao', 100, 0);
  console.log('[138-reparo][validacao] sdp_templates.versao_atual =', tplDepois.get('versao_atual'));
  console.log('[138-reparo][validacao] total de linhas em sdp_template_versoes:', versoesDepois.length);
  for (const v of versoesDepois) {
    console.log(`[138-reparo][validacao]   versao=${v.get('versao')} motivo="${v.get('motivo')}" data=${v.get('data')}`);
  }
}, (app) => {
  const CODIGO = 'piloto-proposta-comercial';
  const tpl = primeiroOuNulo(app, 'sdp_templates', `codigo = "${CODIGO}"`);
  if (!tpl) return;

  const linhaVersao = primeiroOuNulo(app, 'sdp_template_versoes', `template = "${tpl.id}" && versao = 2`);
  if (linhaVersao) {
    linhaVersao.set('versao', 3);
    app.save(linhaVersao);
  }
  tpl.set('versao_atual', 3);
  app.save(tpl);
  console.log(`[138-reparo][down] "${CODIGO}": versao 2 -> 3 e versao_atual 2 -> 3 revertidos.`);
});
