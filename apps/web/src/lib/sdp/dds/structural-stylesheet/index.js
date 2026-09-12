/**
 * SDP · Folha de Estilo Estrutural — Salutis Document Platform (camada dds)
 *
 * ORIGEM (Auditoria da Cadeia SDP, 2026-07-21): a Component Library (B4) e os
 * Design Tokens (B2) definem CONTEÚDO + REFERÊNCIAS DE APARÊNCIA de cada um
 * dos 19 componentes `doc-*`, e o Render Engine (B6) resolve essas referências
 * em custom properties `--kebab-nome` sempre presentes no `:root` de todo
 * documento (confirmado em `engine/render/index.js::resolverAparencia`, que
 * percorre a ÁRVORE INTEIRA de `aparencia` de cada componente presente no
 * documento — não apenas os campos que a porta HTML aplica inline). O que
 * NUNCA existiu é a camada que transforma essas custom properties em REGRAS
 * DE CAIXA (display/grid/padding/margin/font-size) para as classes `doc-*`
 * emitidas por `engine/render/renderers/html.js` e reaproveitadas por
 * `platform/print-engine/index.js` — os dois únicos lugares onde HTML/CSS é
 * uma porta sancionada (SC-ARQ-04). Esta folha preenche exatamente essa
 * lacuna estrutural, e SÓ ela.
 *
 * SC-DS-04 (rastreabilidade) — CUMPRIDO À RISCA, não só citado: esta folha
 * usa EXCLUSIVAMENTE `var(--token-existente)` já catalogado em
 * `dds/design-tokens/index.js`. Nenhum novo token foi criado e nenhum valor
 * literal (cor/medida) aparece neste arquivo — onde uma medida MENOR ou
 * MAIOR que um token existente era necessária (ex.: um gap pequeno, uma
 * altura máxima de logo), a solução foi `calc(var(--token) * escalar)` —
 * deriva do MESMO token, nunca inventa um segundo. Verificável mecanicamente:
 * este arquivo passa no mesmo scanner de "valor visual fora de token" que o
 * contrato CT-02 (`__contracts__/ct-02-valores-fora-de-token.test.js`) aplica
 * ao resto da SDP — não há exceção/allowlist para este arquivo, ele é limpo
 * pela mesma régua.
 *
 * ÚNICA: uma folha, reutilizada por TODOS os documentos e pelas DUAS portas
 * de saída (Render Engine contínuo — B6 — e Print Engine paginado — B7),
 * nunca uma exceção por template/documento (instrução explícita da auditoria,
 * 2026-07-21: "Não criar estilos específicos para Proposta ou Contrato").
 *
 * FRONTEIRA: módulo interno do DDS (mesma fronteira de `component-library` e
 * `design-tokens` — SC-ARQ-02 · CT-04). Consumida exclusivamente por
 * `engine/render/renderers/html.js` e `platform/print-engine/index.js`, que
 * concatenam `FOLHA_ESTRUTURAL_SDP` dentro do `<style>` que já emitem — nenhum
 * outro arquivo do Render Engine, Print Engine, Template Registry, Publisher,
 * Document Projection ou árvore semântica foi alterado por este módulo.
 */

export const SDP_MODULE = Object.freeze({
  nome: 'Structural Stylesheet',
  camada: 'dds',
  especificacao: 'complemento estrutural a 05_COMPONENT_LIBRARY.md/06_DESIGN_TOKENS.md — lacuna identificada na Auditoria da Cadeia SDP, 2026-07-21',
  implementadoEm: 'B6/B7 (aditivo, sem alteração de comportamento existente)',
  implementado: true,
});

/**
 * HISTÓRICO (Auditoria da Cadeia SDP, 2026-07-21 → Campanha DDS Coverage
 * 100%, 2026-07-21): estes 4 componentes tinham aparência+tokens completos
 * na Component Library desde a DDS v1.1 (homologada 2026-07-17), mas nenhuma
 * tradução em `RENDERIZADORES` (engine/render/renderers/html.js) — todo nó
 * desses tipos era descartado silenciosamente (SC-ARQ-04). A Campanha DDS
 * Coverage 100% adicionou os 4 renderers (MetadataBar/ApprovalBlock/
 * Watermark/ConfidentialityBanner) e as classes CSS correspondentes nesta
 * folha (ver blocos abaixo). Constante mantida vazia (não removida) para
 * preservar o ponto de rastreabilidade do relatório final da auditoria
 * anterior — o `Object.freeze([])` é a prova de que a lista de pendências
 * foi zerada.
 */
export const COMPONENTES_SEM_RENDERER_HTML = Object.freeze([]);

export const FOLHA_ESTRUTURAL_SDP = `
/* ═══════════════════════════════════════════════════════════════════════
   RESET + BASE DE PÁGINA — sem largura física fixa (nenhum token de
   medida em mm existe para isso; a largura de leitura é responsabilidade
   do container que embute o documento — Document Center/Export). O que
   esta folha garante é a base tipográfica (design-tokens/index.js).
   ═══════════════════════════════════════════════════════════════════════ */
.doc-page, .doc-page * { box-sizing: border-box; }
.doc-page {
  margin: 0 auto;
  font-family: var(--typography-brand-body);
  font-size: var(--typography-size-body);
  line-height: 1.6;
  color: var(--color-text-primary);
}
.doc-page h1, .doc-page h2, .doc-page h3, .doc-page h4 {
  font-family: var(--typography-brand-heading);
  margin: 0 0 var(--spacing-block-after) 0;
  font-weight: 700;
  line-height: 1.3;
}
.doc-page p { margin: 0; }
.doc-page ul, .doc-page ol { margin: 0; }

/* ═══════════════════════════════════════════════════════════════════════
   DocHeader — component-library.js §2.1 (aparencia.nome/slogan/documento)
   fileteInferior (border-bottom completo) já vem inline do Render Engine.
   Altura do logo: calc() sobre header.area.height (token já existente,
   derivado de page.margin.top) — nunca um valor novo.
   ═══════════════════════════════════════════════════════════════════════ */
.doc-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-rhythm);
  padding-bottom: var(--spacing-block-after);
  margin-bottom: var(--spacing-rhythm);
}
.doc-header__logo { max-height: calc(var(--header-area-height) * 0.75); width: auto; object-fit: contain; flex-shrink: 0; }
.doc-header__nome {
  font-family: var(--typography-brand-heading);
  font-size: var(--typography-size-title);
  font-weight: 700;
  line-height: 1.3;
  margin: 0;
}
.doc-header__documento, .doc-header__slogan {
  font-size: var(--typography-size-caption);
  color: var(--color-text-secondary);
  margin: 0;
}
/* SDP-PO-013 rodada 20 (cabeçalho definitivo — referência visual homologada
   pelo PO, 13/08/2026): quando o nó informa 'documento' (identificação do
   documento em si — ex.: "Proposta Comercial de Assistência Domiciliar"),
   o cabeçalho vira DUAS FAIXAS empilhadas em vez de uma única linha — a
   faixa única anterior espremia logo + nome fantasia + título no mesmo
   espaço e o logo saía pequeno demais ao lado de um título de destaque
   (achado do PO). Faixa 1 (.doc-header__marca): logo reduzido + nome
   fantasia — a "assinatura" da implantação, discreta; o filete dourado
   (fileteInferior) migra da faixa inteira para o pé desta faixa apenas.
   Faixa 2 (.doc-header__documento): título do documento sozinho, em
   destaque MAIOR — proporção sempre derivada de token (nunca medida
   literal nova fora do :root — CT-02). Modificador aditivo — SEM
   'documento' (a maioria dos templates hoje: Ata/Contrato/PAD/Recibo/etc.),
   o comportamento permanece EXATAMENTE o de antes (faixa única, nome da
   empresa como título, filete ao pé de toda a faixa) — nenhuma regressão
   para quem não usa o prop. */
.doc-header--documento {
  display: block;
  padding-bottom: 0;
}
.doc-header--documento .doc-header__marca {
  display: flex;
  align-items: center;
  gap: calc(var(--spacing-rhythm) * 0.6);
  padding-bottom: var(--spacing-block-before);
}
/* faixa de marca discreta — o logo aqui é a "assinatura" da implantação,
   não o elemento em destaque (esse papel passa ao título do documento). */
.doc-header--documento .doc-header__logo { max-height: calc(var(--header-area-height) * 0.4); }
.doc-header--documento .doc-header__nome {
  font-size: var(--typography-size-caption);
  font-weight: 600;
  color: var(--color-text-secondary);
  line-height: 1.3;
  margin: 0;
  text-transform: uppercase;
}
.doc-header--documento .doc-header__documento {
  margin: var(--spacing-block-before) 0 0 0;
  text-align: left;
  font-family: var(--typography-brand-heading);
  /* r20: título como bloco autônomo (não mais espremido ao lado do logo) —
     proporção maior que a anterior (era 1.25×), mesma razão aplicada na
     porta DOCX (tamTitulo × 1.5, ver docx.js). */
  font-size: calc(var(--typography-size-title) * 1.5);
  font-weight: 700;
  color: var(--color-text-primary);
  line-height: 1.3;
  /* bloco próprio, com a largura inteira da página — pode quebrar
     naturalmente em vez do "uma única linha com reticências" da faixa
     única anterior (aquele limite existia só porque dividia espaço com o
     logo; deixou de existir nesta hierarquia). */
  white-space: normal;
  text-transform: none;
}

/* ═══════════════════════════════════════════════════════════════════════
   DocFooter — component-library.js §2.2 (3 colunas, padrão definitivo v1.1)
   fileteSuperior (border-top completo) já vem inline do Render Engine.
   ═══════════════════════════════════════════════════════════════════════ */
.doc-footer {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--spacing-rhythm);
  margin-top: var(--spacing-rhythm);
  padding-top: var(--spacing-block-before);
  font-size: var(--footer-typography-size);
  color: var(--color-text-secondary);
}
.doc-footer__coluna { flex: 1 1 0; min-width: 0; }
.doc-footer__coluna--centro { text-align: center; }
.doc-footer__coluna--direita { text-align: right; }
.doc-footer__legal, .doc-footer__documento, .doc-footer__data { margin: 0; line-height: 1.45; }
/* SDP-PO-012 (rodada visual — legibilidade e equilíbrio do rodapé): o nome
   fantasia ancora a coluna institucional; as três áreas ganham separação
   sutil e respiro seguro em relação ao conteúdo (referência aprovada). */
.doc-footer__legal--fantasia { font-size: calc(var(--footer-typography-size) * 1.15); color: var(--color-text-primary); }
.doc-footer__coluna--centro, .doc-footer__coluna--direita {
  border-left: var(--border-block-subtle-largura) var(--border-block-subtle-estilo) var(--border-block-subtle-cor);
  padding-left: var(--spacing-rhythm);
}

/* ═══════════════════════════════════════════════════════════════════════
   Section — component-library.js §2.3 (aparencia.tituloPorNivel/selo)
   cor do título por nível já vem inline; tamanho/hierarquia é estrutural.
   ═══════════════════════════════════════════════════════════════════════ */
/* SDP-PO-012 (rodada visual — ocupação da página, achado do PO): respiro
   entre seções reduzido a 3/4 do ritmo — as faixas/painéis já delimitam
   visualmente; o excesso anterior verticalizava o documento. */
.doc-section { margin-bottom: calc(var(--spacing-rhythm) * 0.75); }
.doc-section .doc-section { margin-left: var(--spacing-rhythm); }
.doc-section__titulo { font-family: var(--typography-brand-heading); font-weight: 700; margin: 0 0 var(--spacing-block-before) 0; }
.doc-section--nivel-1 > .doc-section__titulo { font-size: var(--typography-size-title); }
.doc-section--nivel-2 > .doc-section__titulo { font-size: var(--typography-size-subtitle); }
.doc-section--nivel-3 > .doc-section__titulo { font-size: var(--typography-size-body); }
.doc-section--nivel-4 > .doc-section__titulo { font-size: var(--typography-size-body); font-weight: 600; }

/* ═══════════════════════════════════════════════════════════════════════
   Paragraph / ListBlock — §2.4/§2.5 (TIPOGRAFIA_CORPO)
   cor do texto e alinhamento já vêm inline.
   ═══════════════════════════════════════════════════════════════════════ */
.doc-paragraph { font-size: var(--typography-size-body); margin: 0 0 var(--spacing-block-after) 0; }
.doc-list { font-size: var(--typography-size-body); margin: 0 0 var(--spacing-block-after) 0; padding-left: var(--spacing-rhythm); }
.doc-list li { margin-bottom: var(--spacing-block-before); }
.doc-list ul, .doc-list ol { margin-top: var(--spacing-block-before); }

/* ═══════════════════════════════════════════════════════════════════════
   PageBreak / Divider — §2.6/§2.8. Divider já recebe border-top inline
   (variantes.padrao.linha); espessura/espaçamento aqui reaproveitam
   border.width.hairline e color.border.subtle já existentes.
   ═══════════════════════════════════════════════════════════════════════ */
.doc-pagebreak {
  border: 0;
  height: 0;
  margin: var(--spacing-rhythm) 0;
  border-top-width: var(--border-width-hairline);
  border-top-style: var(--border-estilo-solida);
  border-top-color: var(--color-border-subtle);
}
.doc-divider { height: 0; margin: var(--spacing-rhythm) 0; }

/* ═══════════════════════════════════════════════════════════════════════
   Cover — §2.7 (aparencia.titulo/subtitulo/destinatario/pagina/realce)
   NENHUM campo é emitido inline pelo Render Engine hoje — página inteira
   depende desta folha. Respiro vertical: múltiplo de spacing.rhythm
   (calc), nunca um mm novo.
   ═══════════════════════════════════════════════════════════════════════ */
.doc-cover {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  gap: var(--spacing-rhythm);
  padding: calc(var(--spacing-rhythm) * 6) 0;
}
.doc-cover__titulo {
  font-family: var(--typography-brand-heading);
  font-size: var(--typography-size-display);
  color: var(--color-brand-primary, var(--color-text-primary));
  margin: 0;
}
.doc-cover__subtitulo { font-size: var(--typography-size-subtitle); color: var(--color-text-secondary); margin: 0; }
.doc-cover__destinatario { font-size: var(--typography-size-body); color: var(--color-text-primary); margin: 0; }
.doc-cover__data { font-size: var(--typography-size-caption); color: var(--color-text-secondary); margin: 0; }
.doc-cover__marca {
  margin-top: var(--spacing-rhythm);
  font-size: var(--typography-size-caption);
  font-weight: 700;
  color: var(--color-brand-secondary, var(--color-text-secondary));
}

/* ═══════════════════════════════════════════════════════════════════════
   Field / FieldGroup — §3.1/§3.2. cor do rótulo já vem inline; layout de
   grade era a lacuna literal encontrada na auditoria: o Render Engine
   gravava colunas como custom property inline (--doc-fieldgroup-colunas)
   e nenhuma regra CSS a consumia. Corrigido na fonte (engine/render/
   renderers/html.js, FieldGroup): colunas é domínio fechado 1..3
   (node-types.js), então virou modificador de classe
   doc-fieldgroup--colunas-N — mesmo idioma já usado para outros domínios
   fechados nesta porta (doc-table--variante, doc-badge--tom) — em vez
   de uma custom property fora do :root (que o próprio scanner de
   rastreabilidade do CT-02(b) não reconhece como token). Gap rótulo/valor:
   fração de spacing.rhythm (calc), mesma técnica acima.
   ═══════════════════════════════════════════════════════════════════════ */
.doc-field {
  display: flex;
  flex-direction: column;
  gap: calc(var(--spacing-rhythm) / 5);
  margin-bottom: var(--spacing-block-before);
}
.doc-field__rotulo {
  font-size: var(--typography-size-caption);
  color: var(--color-text-secondary);
  text-transform: uppercase;
}
.doc-field__valor { font-size: var(--typography-size-body); color: var(--color-text-primary); }
/* SDP-PO-013 (rodada premium, 2026-08-13) — Field.tom (.doc-field--selo,
   classe explícita no HTML — ver renderers/html.js, Field): sem isto, o
   selo herda align-items:stretch (padrão) do container flex .doc-field
   (column) e vira um retângulo esticado na largura inteira do campo, em
   vez do "chip" compacto que .doc-badge tem em qualquer outro contexto
   (Badge isolado). Não afeta nenhum Field sem tom.
   ACHADO REAL (verificação via page.pdf() real, motor de rasterização de
   impressão do Chromium): tanto align-self:flex-start/width:fit-content no
   ITEM flex quanto o seletor :has(.doc-badge) são respeitados pelo DOM
   renderizado em tela e por screenshot (getComputedStyle confirma,
   screenshot confirma visualmente) — mas NÃO no passo de
   paginação/composição de PDF (page.pdf()), que usa um motor de layout
   interno separado do Chromium com divergência conhecida tanto para
   overrides de cross-axis em itens flex quanto (aparentemente) para
   suporte a :has() (o retângulo esticado só aparecia no PDF rasterizado,
   nunca em tela nem em screenshot). Correção robusta: marcação EXPLÍCITA
   no HTML (nunca um seletor condicional) + tirar o VALOR do fluxo flex por
   completo quando tem tom — .doc-field--selo vira display:block
   (empilhamento por block normal, nunca dependente do algoritmo de stretch
   do flex nem de suporte a :has()), o rótulo vira block ele mesmo para
   continuar empilhado. display:block é o modelo de caixa mais
   antigo/estável do Chromium — não sujeito a esta divergência entre tela e
   PDF. */
.doc-field--selo { display: block; }
.doc-field--selo .doc-field__rotulo {
  display: block;
  margin-bottom: calc(var(--spacing-rhythm) / 5);
}
/* .doc-field__valor NÃO vira block aqui — .doc-badge (regra já existente,
   acima nesta folha) já é display:inline-block, e isso é exatamente o que
   faz o selo "abraçar" o próprio texto em vez de esticar. Com
   .doc-field--selo agora em block (não mais flex) e o rótulo em block
   (força sua própria linha), o selo inline-block cai naturalmente na linha
   seguinte, do
   tamanho do próprio texto — sem depender de nenhum override de
   align-self/width dentro de um container flex. */

.doc-fieldgroup {
  display: grid;
  gap: calc(var(--spacing-rhythm) * 0.75);
  /* padding: token usado diretamente (não escalado) — spacing.cell.interno é
     um par vertical/horizontal (não um escalar único); envolvê-lo em calc()
     é CSS inválido e o navegador descarta a declaração inteira, caindo para
     padding:0 (defeito real: texto de campos finais tocando a borda do
     card — achado por inspeção do DOM ao vivo, não visual). */
  padding: var(--spacing-cell-interno);
  margin-bottom: calc(var(--spacing-block-after) * 0.75);
  border-width: var(--border-block-subtle-largura);
  border-style: var(--border-block-subtle-estilo);
  border-color: var(--border-block-subtle-cor);
  /* SDP-PO-012 (rodada de acabamento visual — correção 2 do PO): painel com
     fundo suave e cantos arredondados, na linha da referência homologada
     (evita "parecer apenas uma tabela simples com bordas retas"). A
     variante "tabela" (.doc-fieldgroup--tabela) sobrescreve display/padding/
     borda logo abaixo e não herda isto — mantém sua própria aparência
     tabular. Tokens reaproveitados (component-library.js, FieldGroup.
     aparencia.superficie/cantos → color.surface.block/radius.default,
     ambos já usados por outros componentes) — nenhum valor novo. */
  background: var(--color-surface-block);
  border-radius: var(--radius-default);
}
/* SDP-PO-012 (rodada visual): dentro de um FieldGroup a grade já governa o
   ritmo — o margin-bottom individual do Field duplicava o respiro vertical
   (páginas "verticalizadas, com muito espaço vazio", achado do PO). */
.doc-fieldgroup .doc-field { margin-bottom: 0; }
.doc-fieldgroup--colunas-1 { grid-template-columns: repeat(1, 1fr); }
.doc-fieldgroup--colunas-2 { grid-template-columns: repeat(2, 1fr); }
.doc-fieldgroup--colunas-3 { grid-template-columns: repeat(3, 1fr); }
/* Divisões internas SUTIS entre linhas do painel (correção 2 do PO) — um
   filete fino acima de CADA campo de cada nova linha da grade (não só o
   primeiro). Conta só .doc-field (div — Field nunca usa outra tag), então o
   título opcional (h4.doc-fieldgroup__titulo, tag diferente) não desalinha
   a contagem, e um campo opcional omitido (BUG-003 — Field vazio não
   renderiza) não deixa "buraco": a régua conta o que de fato existe no DOM.
   SDP-PO-013 (achado da auditoria visual do PO, rodada premium 2026-08-13):
   a regra original marcava só :nth-of-type(Nn+1) — a 1ª coluna de cada
   linha — então o filete aparecia só sob a coluna esquerda e "não batia"
   com a direita (2ª/3ª coluna da mesma linha ficavam sem divisor,
   parecendo desalinhadas). CSS Grid alinha a ALTURA de todas as células de
   uma mesma linha (row) automaticamente — basta aplicar o filete a TODAS as
   células a partir da 2ª linha (:nth-of-type(n+N), N = nº de colunas + 1),
   não só à 1ª de cada linha, para o traço cruzar a largura inteira da
   grade. A porta DOCX (renderers/docx.js, traduzirFieldGroup) já fazia
   exatamente isso — este ajuste fecha um gap de isonomia HTML×DOCX, não
   introduz comportamento novo.
   SDP-PO-012 (correção 5 do PO, rodada anterior): o gap da própria grade
   (.doc-fieldgroup acima) já abre 0.75x de respiro entre linhas — somar
   outro 0.75x de padding-top ao filete DOBRAVA esse respiro só nas linhas
   com divisor, empurrando o total do documento perto o bastante do limite
   de 1 página para expor um bug de paginação do motor de impressão em
   casos curtos (página em branco intercalada — Simplificada 1 cenário).
   0.35x mantém o filete visualmente perceptível sem duplicar o ritmo —
   preservado aqui, só a SELEÇÃO de quais células recebem o filete mudou. */
.doc-fieldgroup--colunas-2 .doc-field:nth-of-type(n+3) {
  border-top-width: var(--border-block-subtle-largura);
  border-top-style: var(--border-block-subtle-estilo);
  border-top-color: var(--border-block-subtle-cor);
  padding-top: calc(var(--spacing-rhythm) * 0.35);
}
.doc-fieldgroup--colunas-3 .doc-field:nth-of-type(n+4) {
  border-top-width: var(--border-block-subtle-largura);
  border-top-style: var(--border-block-subtle-estilo);
  border-top-color: var(--border-block-subtle-cor);
  padding-top: calc(var(--spacing-rhythm) * 0.35);
}
.doc-fieldgroup__titulo {
  grid-column: 1 / -1;
  font-family: var(--typography-brand-heading);
  /* SDP-PO-012 (rodada visual): título de grupo é um SUBTÍTULO de painel —
     a hierarquia dominante é da faixa de Section logo acima; o tamanho
     anterior competia com ela e desperdiçava altura (achado do PO). */
  font-size: var(--typography-size-body);
  color: var(--color-text-primary);
  font-weight: 700;
  margin: 0 0 calc(var(--spacing-block-before) * 0.5) 0;
}

/* Fase 3 (Campanha DDS Coverage 100%, 2026-07-21) — FieldGroup.variante
   "tabela": substitui, pela arquitetura oficial da SDP, os dois padrões
   legados sem equivalente no DDS (a grade 2x2 de identificação e a tabela
   sombreada de cadastro) por uma única variante aditiva de FieldGroup.
   Rótulo (th) usa a mesma superfície sutil já homologada para zebra de Table
   (tables.zebra.surface / color.surface.block) — nenhum valor visual novo. */
.doc-fieldgroup--tabela {
  /* Sobrescreve display/padding/borda do bloco .doc-fieldgroup base (o
     elemento é um <table> real, não o grid do bloco "padrao") — bordas e
     espaçamento ficam por célula (th/td), abaixo. */
  display: table;
  width: 100%;
  border-collapse: collapse;
  padding: 0;
  border-width: 0;
  margin-bottom: var(--spacing-block-after);
}
.doc-fieldgroup--tabela th,
.doc-fieldgroup--tabela td {
  padding: var(--spacing-cell-interno);
  border-width: var(--border-block-subtle-largura);
  border-style: var(--border-block-subtle-estilo);
  border-color: var(--border-block-subtle-cor);
  font-size: var(--typography-size-body);
  text-align: left;
}
.doc-fieldgroup--tabela th {
  background: var(--color-surface-block);
  color: var(--color-text-secondary);
  font-weight: 700;
  white-space: nowrap;
}
.doc-fieldgroup--tabela td { color: var(--color-text-primary); }

/* ═══════════════════════════════════════════════════════════════════════
   Table / RevisionHistory — §3.3/§4.2 (APARENCIA_TABELA). Nenhum campo de
   aparencia.cabecalho/celula/zebra/borda é aplicado inline pelo Render
   Engine hoje — só o text-align de cada <th> — folha inteira estrutural.
   Variante "compacta": reaproveita spacing.block.before (token menor já
   existente) como padding único — nunca um valor novo.
   ═══════════════════════════════════════════════════════════════════════ */
.doc-table {
  width: 100%;
  border-collapse: collapse;
  margin: var(--spacing-block-before) 0 var(--spacing-block-after) 0;
  border-width: var(--tables-borda-largura, var(--border-block-subtle-largura));
  border-style: var(--tables-borda-estilo, var(--border-block-subtle-estilo));
  border-color: var(--tables-borda-cor, var(--border-block-subtle-cor));
}
.doc-table thead th {
  background: var(--tables-header-surface, var(--color-brand-primary, var(--color-text-primary)));
  color: var(--tables-header-text, var(--color-text-invertido));
  font-size: var(--tables-header-typography-size);
  font-weight: 700;
  padding: var(--tables-cell-padding, var(--spacing-cell-interno));
}
.doc-table tbody td {
  font-size: var(--tables-cell-typography-size, var(--typography-size-tabular));
  color: var(--color-text-primary);
  padding: var(--tables-cell-padding, var(--spacing-cell-interno));
  border-bottom-width: var(--border-block-subtle-largura);
  border-bottom-style: var(--border-block-subtle-estilo);
  border-bottom-color: var(--border-block-subtle-cor);
}
.doc-table--zebrada tbody tr:nth-child(even) td {
  background: var(--tables-zebra-surface, var(--color-surface-block));
}
.doc-table--compacta thead th, .doc-table--compacta tbody td { padding: var(--spacing-block-before); }

.doc-revision__titulo {
  font-family: var(--typography-brand-heading);
  font-size: var(--typography-size-subtitle);
  color: var(--color-text-primary);
  font-weight: 700;
  margin: var(--spacing-rhythm) 0 var(--spacing-block-before) 0;
}

/* ═══════════════════════════════════════════════════════════════════════
   Badge — §3.4 (superficie/texto já vêm inline; forma/tamanho é estrutural)
   Padding reaproveita spacing.cell.interno (token já existente) — nunca um
   valor novo, mesmo sendo originalmente pensado para células de tabela.
   ═══════════════════════════════════════════════════════════════════════ */
.doc-badge {
  display: inline-block;
  font-size: var(--badges-typography-size);
  font-weight: 700;
  padding: var(--spacing-cell-interno);
  border-radius: var(--badges-radius);
  white-space: nowrap;
  line-height: 1.4;
}

/* ═══════════════════════════════════════════════════════════════════════
   Callout — §3.5 (filete/superficie já vêm inline; caixa é estrutural)
   ═══════════════════════════════════════════════════════════════════════ */
.doc-callout {
  border-left-width: var(--border-width-medium);
  border-left-style: var(--border-estilo-solida);
  padding: var(--callouts-padding);
  border-radius: var(--callouts-radius);
  margin-bottom: var(--spacing-block-after);
}
.doc-callout__titulo {
  display: block;
  font-size: var(--typography-size-body);
  margin-bottom: calc(var(--spacing-rhythm) / 5);
}
.doc-callout p { margin: 0; font-size: var(--typography-size-body); }
/* SDP-PO-013 (achado da auditoria visual do PO, rodada premium 2026-08-13):
   ".doc-callout--destaque" (Callout.enfase — node-types.js) dá peso real ao
   ÚNICO totalizador financeiro do documento ("Valor Total da Proposta"),
   que antes tinha o MESMO tratamento tipográfico de um aviso qualquer,
   apesar de ser o número mais importante da página para o cliente. Escala
   tokens JÁ existentes (typography.size.title, spacing.cell.interno) — não
   introduz nenhum valor visual novo, mesma disciplina do resto do arquivo.
   Default 'padrao' (sem esta classe ter efeito) preserva 100% dos Callouts
   já publicados nos 55 templates — mudança estritamente opt-in. */
.doc-callout--destaque {
  padding: calc(var(--callouts-padding) * 1.6);
  border-left-width: var(--border-width-medium);
}
.doc-callout--destaque .doc-callout__titulo {
  font-size: var(--typography-size-caption);
  text-transform: uppercase;
  color: var(--color-text-secondary);
  font-weight: 700;
}
.doc-callout--destaque p {
  font-size: calc(var(--typography-size-title) * 1.6);
  font-weight: 700;
  color: var(--color-brand-primary, var(--color-text-primary));
  margin-top: calc(var(--spacing-rhythm) * 0.3);
}

/* ═══════════════════════════════════════════════════════════════════════
   SignatureBlock — §4.1 (linhaAssinatura/nome/papel NUNCA aplicados
   inline hoje — a "linha" de assinatura em si nunca teve traço visível).
   ═══════════════════════════════════════════════════════════════════════ */
.doc-signature-block {
  page-break-inside: avoid;
  display: flex;
  gap: var(--spacing-rhythm);
  /* SDP-PO-012 (correção 5 do PO desta rodada — "DOCX tem área vazia muito
     maior na página final... compactar Aceite + Validação Institucional"):
     o respiro cheio (1x spacing.rhythm) de uma rodada anterior, somado ao
     aumento de altura das assinaturas (correção 3 desta mesma rodada),
     empurrava blocos com break-inside:avoid (Aceite do Cliente/Validação
     Institucional) inteiros para uma página 2 quase vazia em casos curtos
     (Simplificada 1 cenário) — meio caminho (0.5x) preserva respiro visível
     sem reintroduzir a folha final esparsa. */
  margin-top: calc(var(--spacing-rhythm) / 3);
}
.doc-signature-block--empilhado { flex-direction: column; }
.doc-signature-block--lado-a-lado { flex-direction: row; flex-wrap: wrap; }
.doc-signature-block--lado-a-lado .doc-signature { flex: 1 1 0; text-align: center; }
.doc-signature-block--lado-a-lado .doc-signature__nome,
.doc-signature-block--lado-a-lado .doc-signature__papel,
.doc-signature-block--lado-a-lado .doc-signature__data { text-align: center; }
.doc-signature { display: flex; flex-direction: column; gap: calc(var(--spacing-rhythm) / 5); break-inside: avoid; page-break-inside: avoid; }
.doc-signature__linha {
  display: block;
  height: 0;
  width: 100%;
  margin-bottom: calc(var(--spacing-rhythm) / 5);
  border-top-width: var(--border-width-medium);
  border-top-style: var(--border-estilo-solida);
  border-top-color: var(--color-text-primary);
}
.doc-signature__nome { font-size: var(--typography-size-body); color: var(--color-text-primary); font-weight: 700; }
/* SDP-PO-012 (correção 3 do PO — "nomes e cargos usem a mesma capitalização
   e hierarquia" nos dois formatos): a porta DOCX já usa allCaps para o
   cargo (traduzirSignatureBlock, docx.js) — a porta HTML não aplicava
   nenhuma transformação, então "Enfermeira | Diretora Técnica" saía em
   caixa mista no PDF/Preview e EM CAIXA ALTA no Word. Uniformizado para o
   tratamento que já é convenção neste documento para rótulos secundários
   (.doc-field__rotulo, acima, já usa a mesma transformação). */
.doc-signature__papel { font-size: var(--typography-size-caption); color: var(--color-text-secondary); text-transform: uppercase; }
.doc-signature__data { font-size: var(--typography-size-caption); color: var(--color-text-secondary); margin-top: calc(var(--spacing-rhythm) / 3); }

/* ═══════════════════════════════════════════════════════════════════════
   Section — selo numerado circular (DDS v1.1, Golden Layout: Ata de Reunião
   v3.0, 2026-07-17 — aparencia.selo). Diâmetro/raio/superficie/texto vêm
   inline (ver html.js Section()); aqui só o layout do selo em si (inline-
   flex centralizado) e o espaçamento entre selo e título — reaproveita
   spacing.rhythm, nenhum valor novo. Campanha DDS Coverage 100% (2026-07-21).
   ═══════════════════════════════════════════════════════════════════════ */
.doc-section__titulo { display: flex; align-items: center; gap: var(--spacing-rhythm); }
/* Fase 7 (Campanha DDS Coverage 100%, 2026-07-21) — faixa de fundo full-width
   para Section nivel 1 numerada (component-library/index.js, aparencia.faixa;
   html.js Section()). Fecha "Faixa de seção (banner navy full-width)" da
   Auditoria de Regressão do Layout Premium. Padding reaproveita
   spacing.cell.interno/spacing.rhythm (tokens já existentes) — nenhum valor
   novo. margin zera o espaçamento padrão de heading (spacing.block.after)
   só para este modificador — o respiro passa a vir do padding da própria
   faixa, para o fundo colorido cobrir a largura toda sem "sobra" de texto. */
.doc-section__titulo--faixa {
  width: 100%;
  /* SDP-PO-012 (correção 4 do PO — "o círculo do PDF fica muito próximo ou
     parcialmente cortado na margem"): padding vertical volta a 1x
     spacing.cell.interno (era 0.85x) — o selo (badges.selo.diametro) precisa
     de folga própria além do respiro do texto; o padding horizontal também
     ganha uma folga extra (1.15x spacing.rhythm) só neste modificador, para
     o círculo nunca ficar colado à borda da faixa. */
  padding: var(--spacing-cell-interno) calc(var(--spacing-rhythm) * 1.15);
  margin: 0 0 calc(var(--spacing-block-before) * 0.75) 0;
}
.doc-section__selo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  font-size: var(--typography-size-caption);
  font-weight: 700;
}

/* ═══════════════════════════════════════════════════════════════════════
   DDS v1.1 — MetadataBar / ApprovalBlock / Watermark / ConfidentialityBanner
   Campanha DDS Coverage 100% (2026-07-21): tradução em RENDERIZADORES
   adicionada (html.js) — classes abaixo alinhadas à marcação real emitida.
   MetadataBar reaproveita a mesma gramática visual de .doc-table (a
   própria ficha do componente declara "Tables (cabeçalho reaproveitado)"
   em tokensUtilizados — component-library/index.js linha 702), com o
   acento lateral (acentoLateral) aplicado inline pelo renderer.
   ═══════════════════════════════════════════════════════════════════════ */
.doc-metadatabar {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: var(--spacing-block-after);
  border-left-width: var(--border-width-medium);
  border-left-style: var(--border-estilo-solida);
}
.doc-metadatabar th, .doc-metadatabar td {
  padding: var(--tables-cell-padding, var(--spacing-cell-interno));
  text-align: left;
}
.doc-metadatabar td { font-size: var(--tables-cell-typography-size, var(--typography-size-tabular)); }

.doc-approval-block { display: flex; flex-direction: column; gap: var(--spacing-block-before); margin-bottom: var(--spacing-block-after); }
.doc-approval-block__titulo {
  font-family: var(--typography-brand-heading);
  font-size: var(--typography-size-subtitle);
  color: var(--color-text-primary);
  font-weight: 700;
  margin: 0 0 var(--spacing-block-before) 0;
}
.doc-approval-block__linha { display: flex; align-items: center; gap: var(--spacing-rhythm); font-size: var(--typography-size-body); }
.doc-approval-block__status {
  font-size: var(--typography-size-caption);
  font-weight: 700;
  padding: var(--spacing-cell-interno);
  border-radius: var(--badges-radius);
  white-space: nowrap;
}

.doc-watermark {
  position: absolute;
  opacity: var(--page-watermark-opacidade);
  transform: rotate(var(--page-watermark-rotacao));
  font-size: var(--typography-size-display);
  font-family: var(--typography-brand-heading);
  pointer-events: none;
  white-space: nowrap;
}

.doc-confidentiality-banner {
  display: inline-block;
  font-size: var(--typography-size-caption);
  font-weight: 700;
  padding: var(--spacing-cell-interno);
  border-radius: var(--badges-radius);
  margin-bottom: var(--spacing-block-before);
}
`.trim();

export function folhaEstruturalSDP() {
  return FOLHA_ESTRUTURAL_SDP;
}

/**
 * SDP-PO-013 (13/08/2026): versão EMITIDA da folha — os comentários de
 * rastreabilidade acima são para quem lê o FONTE; no documento entregue ao
 * cliente eles vazavam nomes internos de componentes/decisões (§11 do
 * comando do PO: nenhuma chave técnica no documento). As DUAS portas de
 * saída (Render Engine e Print Engine) embutem esta versão sem comentários;
 * o conteúdo CSS efetivo é idêntico após a remoção dos comentários de bloco.
 */
export const FOLHA_ESTRUTURAL_SDP_EMITIDA = FOLHA_ESTRUTURAL_SDP
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\n{3,}/g, '\n\n');
