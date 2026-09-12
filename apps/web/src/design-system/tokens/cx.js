/**
 * cx.js — merge de classes Tailwind com reconhecimento do tema do DS
 * ============================================================================
 * DS v1.0.0 · Correção 2026-07-29 (handoff §6.1/§8.2).
 *
 * ORIGEM DA CORREÇÃO
 * A conferência visual pendente da Wave 5 (handoff §6.1, nunca feita em tela
 * real do ERP) encontrou dois botões em produção com estilo de ponto de uso
 * perdendo silenciosamente para a classe do DS — `ConfiguracoesPage.jsx`
 * (cor de aviso do botão "Restaurar") e `RelatorioPreview.jsx` (fundo do
 * botão "Excel"). Causa: `cx()` era um `.join(' ')` simples, decisão tomada
 * de propósito (§8.2, "para a biblioteca não depender de nada") — mas quem
 * venceria o conflito passou a ser a ordem em que o Tailwind gerou o CSS, não
 * a ordem no `className`. Não era caso isolado: qualquer `className` de
 * ponto de uso que precisasse sobrescrever cor/fundo/borda de um componente
 * já migrado corria o mesmo risco, e ia se repetir em toda wave futura.
 *
 * CONSOLIDAÇÃO
 * Até esta correção, `cx()` existia como seis cópias idênticas — uma por
 * família (Badge, Button, Card, Dialog, Field, Select). Cópia múltipla de uma
 * correção de bug é o próprio risco que a correção existe para eliminar: se
 * as seis divergissem no futuro, a família que ficasse para trás
 * reintroduziria o defeito nela sozinha, silenciosamente. Este módulo é a
 * única definição; as seis `*.classes.js` importam daqui.
 *
 * POR QUE `twMerge` NU NÃO BASTA
 * `tailwind-merge` desconhece, por padrão, a escala customizada deste
 * projeto. Sem ajuda, ele classifica `text-ds-body` (TAMANHO de fonte, D2)
 * como cor — "ds-body" não bate com nenhum tamanho que ele reconhece — e
 * descarta um dos dois ao ver `text-ds-field-text` (cor de verdade) na mesma
 * composição. O mesmo acontece com `ring-ds-field` (LARGURA do halo, 3px,
 * Cap. 4) contra `ring-ds-field-focus-ring` (COR do halo), e com
 * `border-l-ds-accent` (LARGURA do filete de acento, E-02) contra
 * `border-l-ds-card-accent-attention` (COR do filete) — nos três casos, sem
 * ajuda, os dois lados caem no grupo de cor e um desaparece. Achado real:
 * `Card.test.jsx` acusou `border-l-ds-accent` sumindo antes desta lista
 * existir. As três listas abaixo existem só para fechar essa lacuna — todo o
 * resto da escala (cor, espaçamento, raio, sombra, z-index) já usa nomes que
 * o `twMerge` classifica corretamente sem ajuda nenhuma, confirmado nos
 * testes de `cx.contract.test.js`.
 *
 * NÃO É IMPORT DINÂMICO DE `tailwind.config.js`
 * Tentado e descartado: `tailwind.config.js` usa `module.exports` e importa
 * `require("tailwindcss-animate")` — carregá-lo via `import()` ou
 * `createRequire()` a partir de um módulo `"type": "module"` falha neste
 * projeto (confirmado; só a ferramentação do próprio Tailwind sabe carregá-lo).
 * As três listas abaixo são por isso uma cópia deliberada, não uma referência
 * — e por isso `cx.contract.test.js` lê `tailwind.config.js` como TEXTO
 * (sem executá-lo) e falha se as listas divergirem das seções `fontSize`,
 * `ringWidth` e `borderWidth` de `theme.extend`. Se um `ADR` acrescentar um
 * nível tipográfico, uma largura de halo ou um filete novo, o contrato avisa
 * aqui.
 */
import { extendTailwindMerge } from 'tailwind-merge';

/** Espelha `theme.extend.fontSize` de tailwind.config.js — os doze níveis do D2. */
export const NOMES_FONT_SIZE = [
  'ds-display',
  'ds-h1',
  'ds-h2',
  'ds-h3',
  'ds-body',
  'ds-body-strong',
  'ds-table',
  'ds-small',
  'ds-numeric',
  'ds-kpi',
  'ds-micro',
  // AUDITORIA DE TESTES (2026-08-02): 'ds-footer' foi acrescentado a
  // theme.extend.fontSize (tailwind.config.js) em 2026-08-02 (rodapés
  // Sidebar/AppFooter — ver tokens.css) mas esta cópia à mão nunca
  // acompanhou — causa raiz de cx.contract.test.js falhando.
  'ds-footer',
];

/** Espelha `theme.extend.ringWidth` de tailwind.config.js — halo de foco do campo (Cap. 4). */
export const NOMES_RING_WIDTH = ['ds-field'];

/** Espelha `theme.extend.borderWidth` de tailwind.config.js — filete de acento do Card (E-02). */
export const NOMES_BORDER_WIDTH = ['ds-accent'];

/**
 * Lados físicos do `border-{lado}-`. O token de largura hoje só é usado no
 * lado esquerdo (E-02), mas registrar os seis evita a mesma lacuna se algum
 * dia aparecer `border-t-ds-accent` ou similar — mais barato que descobrir
 * de novo em produção.
 */
const CLASSGROUP_POR_LADO = {
  l: 'border-w-l',
  r: 'border-w-r',
  t: 'border-w-t',
  b: 'border-w-b',
  x: 'border-w-x',
  y: 'border-w-y',
};

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: NOMES_FONT_SIZE }],
      'ring-w': [{ ring: NOMES_RING_WIDTH }],
      ...Object.fromEntries(
        Object.entries(CLASSGROUP_POR_LADO).map(([lado, grupo]) => [
          grupo,
          [{ [`border-${lado}`]: NOMES_BORDER_WIDTH }],
        ]),
      ),
    },
  },
});

/** Junta classes com merge por especificidade Tailwind, ciente do tema do DS. */
export const cx = (...partes) => twMerge(partes.filter(Boolean).join(' '));
