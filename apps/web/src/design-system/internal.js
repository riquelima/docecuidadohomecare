/**
 * internal.js — Superfície INTERNA da Component Library
 * ============================================================================
 * DS v1.0.0 · Fase 5.1 · DS API Freeze v1.
 *
 * O que sai por aqui **não é API pública** e pode mudar em qualquer versão,
 * sem ADR e sem aviso. Consumidor legítimo deste barrel:
 *
 *   • as próximas famílias da própria biblioteca;
 *   • os contratos automatizados;
 *   • a ponte com o Theme Global (`configurationEngine.js`), que hoje importa
 *     por caminho direto e segue funcionando.
 *
 * Módulo do ERP e aplicação de documentação **não importam daqui** — há
 * contrato que falha se importarem.
 *
 * O critério de classificação foi uso externo real, não conveniência: um item
 * só ficou público se algum consumidor fora da biblioteca precisa dele hoje.
 */

// ── Fábricas e ganchos de composição ───────────────────────────────────────
// `criarPreset` monta tipos de domínio sobre Input; `useFieldContext` é o
// canal entre Field e controle. Quem escreve tela consome o preset pronto,
// não a fábrica.
export { criarPreset, useFieldContext } from './primitives/Field/index.js';
export { resolverEstado } from './primitives/Field/Input.jsx';

// ── Máscaras ───────────────────────────────────────────────────────────────
// A arquitetura está pronta e nenhuma máscara foi implementada. Registrar
// máscara é trabalho de fase futura da biblioteca, não de tela.
export {
  MASCARAS_PREVISTAS,
  PRESETS_PENDENTES,
  registrarMascara,
  temMascara,
  mascarasRegistradas,
  aplicarMascara,
  alinhamentoDe,
} from './primitives/Field/index.js';

// ── Grafo e modo derivado dos tokens ───────────────────────────────────────
// Ler o valor de um token é público (`resolveDsToken`); percorrer o grafo de
// dependências e inspecionar o modo white-label é ferramenta de contrato.
export { DS_TOKENS_DERIVED, dsTokenDependencies } from './tokens/tokens.js';

// ── Detalhe da camada 3 ────────────────────────────────────────────────────
// Slots de token e a lista de formas existem para os contratos verificarem a
// anatomia. Não são vocabulário de prop.
export { DS_BUTTON_SLOTS, DS_BADGE_FORMS } from './tokens/components.js';

// ── Ponte com o Theme Global ───────────────────────────────────────────────
// Tabela de tradução entre o vocabulário legado e o do Design System.
// Consumida por `applyThemeToDom()`; nenhuma tela precisa dela.
export {
  DS_THEME_BRIDGE,
  DS_BRIDGED_FIELDS,
  bridgeThemeField,
  tokensDoCampo,
} from './tokens/bridge.js';
