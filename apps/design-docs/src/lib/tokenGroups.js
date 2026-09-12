/**
 * tokenGroups.js — Agrupamento das três camadas de token
 * ============================================================================
 * DS v1.0.0 · ADR-DS-002 · D23.
 *
 *   Camada 1 · Primitivos   a paleta bruta
 *   Camada 2 · Semânticos   o papel no produto
 *   Camada 3 · Componente   o slot editável pelo Theme Global
 *
 * A separação não é decorativa: é o que permite repintar um componente sem
 * repintar link, foco e gráfico junto. A página de tokens existe para tornar
 * essa cadeia visível.
 */
import { DS_TOKENS, DS_COMPONENT_TOKENS, resolveDsToken } from '@ds';

const TABELA_COMPLETA = { extra: DS_COMPONENT_TOKENS };

/**
 * Camada 2 — papéis semânticos, estruturais e a escala categórica.
 *
 * `--ds-categorical-` mora na camada 2 por ser palavra de VOCABULÁRIO, não
 * parada de paleta: é do mesmo nível dos papéis semânticos, ainda que
 * responda a outra pergunta (DS-006). Fica em grupo próprio na página, nunca
 * dentro dos papéis semânticos — misturar os dois na documentação é o
 * primeiro passo para misturá-los no produto.
 */
const PREFIXOS_SEMANTICOS = [
  '--ds-semantic-',
  '--ds-text-color-',
  '--ds-border-',
  '--ds-action-',
  '--ds-signal-',
  '--ds-brand-',
  '--ds-categorical-',
];

const ehSemantico = (nome) => PREFIXOS_SEMANTICOS.some((p) => nome.startsWith(p));

/** Um token é de cor quando resolve para hex, gradiente ou mistura. */
export const ehCor = (valor) => /^(#|linear-gradient|color-mix)/.test(valor);

/**
 * Monta os grupos exibidos na página de tokens.
 * @returns {Array<{camada: string, titulo: string, descricao: string,
 *   grupos: Array<{titulo: string, tokens: Array<{nome, valor, resolvido}>}>}>}
 */
export function montarCamadas() {
  const primitivos = Object.keys(DS_TOKENS).filter((n) => !ehSemantico(n));
  const semanticos = Object.keys(DS_TOKENS).filter(ehSemantico);
  const componentes = Object.keys(DS_COMPONENT_TOKENS);

  const comValor = (nomes, tabela) =>
    nomes.map((nome) => ({
      nome,
      valor: tabela[nome],
      resolvido: resolveDsToken(nome, TABELA_COMPLETA),
    }));

  return [
    {
      camada: 'Camada 1',
      titulo: 'Primitivos',
      descricao:
        'A paleta bruta: cor, espaço, raio, sombra, tipografia, motion, z-index. Nenhum componente consome esta camada diretamente — ela existe para que a camada 2 tenha de onde escolher.',
      grupos: [
        { titulo: 'Cor — escala institucional', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-color-teal-')), DS_TOKENS) },
        { titulo: 'Cor — chrome (navy)', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-color-navy-')), DS_TOKENS) },
        { titulo: 'Cor — conteúdo (neutros)', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-color-neutral-')), DS_TOKENS) },
        { titulo: 'Gradientes', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-gradient-')), DS_TOKENS) },
        { titulo: 'Tipografia', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-text-') || n.startsWith('--ds-font-')), DS_TOKENS) },
        { titulo: 'Espaço', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-space-')), DS_TOKENS) },
        { titulo: 'Raio', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-radius-')), DS_TOKENS) },
        { titulo: 'Sombra', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-shadow-')), DS_TOKENS) },
        { titulo: 'Tamanhos de controle', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-size-')), DS_TOKENS) },
        { titulo: 'Motion', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-motion-') || n.startsWith('--ds-ease-')), DS_TOKENS) },
        { titulo: 'Z-index e opacidade', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-z-') || n.startsWith('--ds-opacity-')), DS_TOKENS) },
        { titulo: 'Grade e breakpoints', tokens: comValor(primitivos.filter((n) => n.startsWith('--ds-grid-') || n.startsWith('--ds-breakpoint-') || n === '--ds-content-max'), DS_TOKENS) },
      ],
    },
    {
      camada: 'Camada 2',
      titulo: 'Semânticos',
      descricao:
        'O papel que o valor cumpre no produto. "positive" não é uma cor: é o que significa vigente, ativo, pago, aprovado e coberto. Trocar o significado de um papel muda o sistema inteiro de forma controlada.',
      grupos: [
        { titulo: 'Marca', tokens: comValor(semanticos.filter((n) => n.startsWith('--ds-brand-')), DS_TOKENS) },
        { titulo: 'Papéis semânticos', tokens: comValor(semanticos.filter((n) => n.startsWith('--ds-semantic-')), DS_TOKENS) },
        { titulo: 'Cor de texto', tokens: comValor(semanticos.filter((n) => n.startsWith('--ds-text-color-')), DS_TOKENS) },
        { titulo: 'Estruturais', tokens: comValor(semanticos.filter((n) => n.startsWith('--ds-border-')), DS_TOKENS) },
        { titulo: 'Ações e sinais', tokens: comValor(semanticos.filter((n) => n.startsWith('--ds-action-') || n.startsWith('--ds-signal-')), DS_TOKENS) },
        // DS-006 — grupo PRÓPRIO, ao lado dos papéis semânticos e nunca
        // dentro deles: a escala categórica é outro vocabulário, e misturar
        // os dois na documentação é o primeiro passo para misturá-los no
        // produto.
        { titulo: 'Escala categórica', tokens: comValor(semanticos.filter((n) => n.startsWith('--ds-categorical-')), DS_TOKENS) },
      ],
    },
    {
      camada: 'Camada 3',
      titulo: 'Componente',
      descricao:
        'O slot que o Theme Global escreve. Todo token desta camada referencia a camada 1 ou 2 — nunca carrega valor literal. É o que permite ao administrador repintar o botão sem repintar link, foco e gráfico junto.',
      grupos: [
        { titulo: 'Superfície', tokens: comValor(componentes.filter((n) => n === '--ds-surface-default'), DS_COMPONENT_TOKENS) },
        { titulo: 'Botão', tokens: comValor(componentes.filter((n) => n.startsWith('--ds-button-')), DS_COMPONENT_TOKENS) },
        { titulo: 'Campo', tokens: comValor(componentes.filter((n) => n.startsWith('--ds-field-')), DS_COMPONENT_TOKENS) },
        // Fase 7 — grupo próprio, e curto de propósito: o CONTROLE do select
        // não tem token nenhum. Tudo aqui é painel, opção, grupo ou estado
        // vazio; a casca aparece no grupo "Campo", acima.
        { titulo: 'Select — painel', tokens: comValor(componentes.filter((n) => n.startsWith('--ds-select-')), DS_COMPONENT_TOKENS) },
        // Fase 9 — o Dialog é o primeiro componente construído sobre a
        // infraestrutura de Overlay, e ela não tem token próprio: portal,
        // pilha e descarte são comportamento, não aparência.
        { titulo: 'Dialog', tokens: comValor(componentes.filter((n) => n.startsWith('--ds-dialog-')), DS_COMPONENT_TOKENS) },
        { titulo: 'Badge, tag, chip, contador e ponto', tokens: comValor(componentes.filter((n) => /^--ds-(badge|tag|chip|counter|dot)-/.test(n)), DS_COMPONENT_TOKENS) },
        { titulo: 'Card e KPI', tokens: comValor(componentes.filter((n) => /^--ds-(card|kpi|empty|skeleton|sparkline)-/.test(n)), DS_COMPONENT_TOKENS) },
      ],
    },
  ];
}

/** Total de tokens por camada, para o resumo da página. */
export function contarCamadas() {
  const semanticos = Object.keys(DS_TOKENS).filter(ehSemantico).length;
  return {
    primitivos: Object.keys(DS_TOKENS).length - semanticos,
    semanticos,
    componentes: Object.keys(DS_COMPONENT_TOKENS).length,
  };
}
