/**
 * index.js — Superfície PÚBLICA da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · **DS API Freeze v1** · ADR-DS-001 · ADR-DS-002.
 *
 * Este é o contrato com quem consome a biblioteca. Tudo que sai por aqui está
 * congelado: nome de componente, nome de prop, valores de union, estados,
 * eventos e este ponto de entrada.
 *
 *   • prop opcional nova · valor novo numa union · componente novo → MINOR
 *   • renomear · remover · tornar obrigatório · mudar default      → MAJOR,
 *     com ADR e plano de migração
 *
 * NÃO está congelado: implementação, marcação interna, nomes de classe,
 * algoritmo, estrutura de renderização e valores de token — estes últimos são
 * governados por D21/D25, não por esta política.
 *
 * O que a biblioteca usa por dentro sai por `./internal.js`, que **não** é API
 * pública e pode mudar sem aviso. Há contrato que falha se uma tela do ERP ou
 * a documentação importarem de lá.
 *
 * Uso:  import { Button, Field, Input } from '@/design-system';
 * Nunca: import Button from '@/design-system/primitives/Button/Button.jsx';
 */

// ═══ Componentes ═══════════════════════════════════════════════════════════

/** Família 1 · Botões */
export { Button, IconButton } from './primitives/Button/index.js';

/** Família 2 · Campos */
export {
  Field,
  Input,
  Textarea,
  PasswordInput,
  SearchInput,
  NumberInput,
  EmailInput,
  UrlInput,
  TelInput,
} from './primitives/Field/index.js';

/**
 * `CurrencyInput` · Fase Data Entry Avançado (construção) · ADR-DS-009.
 * Primeira máscara do Cap. 4 (`currency`) implementada — preset de Campo,
 * não família nova. Ver comentário em `CurrencyInput.jsx` para o porquê de
 * não ser um `criarPreset()` de uma linha como os demais.
 */
export { CurrencyInput } from './primitives/Field/index.js';

/**
 * Família 5 · Select (Fase 7)
 *
 * `Select.Option` e `Select.Group` também saem nomeados, para quem prefere
 * import direto a acesso por propriedade. São o MESMO componente.
 */
export { Select, SelectOption, SelectGroup } from './primitives/Select/index.js';

/**
 * Família 6 · Dialog (Fase 9)
 *
 * A forma composta (`Dialog.Content`, `Dialog.Body`…) e os nomes soltos são o
 * MESMO componente — a segunda existe para quem prefere import explícito.
 */
export {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
  DialogClose,
} from './primitives/Dialog/index.js';

/** Família 3 · Badges */
export { Badge, StatusBadge, Tag, Chip, Counter, StatusDot } from './primitives/Badge/index.js';

/** Família 4 · Cards */
export {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  KpiCard,
  StatisticCard,
  Sparkline,
  SummaryCard,
  InfoCard,
  WarningCard,
  EmptyCard,
  CardSkeleton,
} from './primitives/Card/index.js';

/**
 * Família 7 · Empty (Fase Feedback, construção)
 *
 * O irmão embutível do `EmptyCard`: mesma linguagem visual, sem a superfície
 * do Card, para indicar "nada aqui ainda" dentro de um espaço que já tem
 * dono (painel, tabela, widget). Ver `Empty.docs.md`.
 */
export { Empty } from './primitives/Empty/index.js';

/**
 * Família 8 · Skeleton (Fase Feedback, construção)
 *
 * Espelha a forma do que ainda não chegou. Mesma classe visual que o
 * `CardSkeleton` já usa (família 4 reimporta daqui). Preserva o delay de
 * 200ms do BUG-024 (`delay={0}` desliga, quando já há gate externo de
 * loading). Ver `Skeleton.docs.md`.
 */
export { Skeleton } from './primitives/Skeleton/index.js';

/**
 * Família 9 · Alert (Fase Feedback, construção)
 *
 * Mensagem inline assertiva (`role="alert"`) com o MESMO filete de acento de
 * 3px do `WarningCard` (E-02, ratificada 27/07/2026). A forma composta
 * (`Alert.Title`, `Alert.Description`) e os nomes soltos são o MESMO
 * componente. Ver `Alert.docs.md`.
 */
export { Alert, AlertTitle, AlertDescription } from './primitives/Alert/index.js';

/**
 * Família 10 · DatePicker (Fase Data Entry Avançado, construção)
 *
 * Escolhe uma data sem depender do calendário nativo do navegador. Um
 * datepicker é um CAMPO (mesma casca do `Select`); navegação de mês/ano usa
 * o próprio `Select` da biblioteca. `onChange(value: string)` em
 * `'YYYY-MM-DD'` — não o formato de evento do input nativo, mesma régua do
 * `Select`. Ver `DatePicker.docs.md`.
 */
export { DatePicker } from './primitives/DatePicker/index.js';

/**
 * Família 11 · Checkbox (Fase Data Entry Avançado, construção) · ADR-DS-010
 *
 * `<input type="checkbox">` nativo — não envolve `@radix-ui/react-checkbox`
 * (ver ADR-DS-010). `checked` + `onCheckedChange(checked: boolean)` — mesmo
 * contrato do componente legado que substitui, para migração futura trocar
 * só o import. Ver `Checkbox.docs.md`.
 */
export { Checkbox } from './primitives/Checkbox/index.js';

/**
 * Família 12 · Radio (Fase Data Entry Avançado, construção) · ADR-DS-010
 *
 * Grupo de `<input type="radio">` nativos — não envolve
 * `@radix-ui/react-radio-group` (mesma razão do Checkbox, ver ADR-DS-010).
 * `value` + `onValueChange(value: string)` no `RadioGroup`, mesmo contrato
 * do componente legado que substitui. Ver `Radio.docs.md`.
 */
export { RadioGroup, RadioGroupItem } from './primitives/Radio/index.js';

/**
 * Família 13 · Switch (Fase Data Entry Avançado, construção) · ADR-DS-010
 * (reaplicada)
 *
 * `<input type="checkbox" role="switch">` nativo — não envolve
 * `@radix-ui/react-switch` (mesma razão do Checkbox/Radio, ver ADR-DS-010).
 * `checked` + `onCheckedChange(checked: boolean)`, mesmo contrato do
 * componente legado que substitui. Ver `Switch.docs.md`.
 */
export { Switch } from './primitives/Switch/index.js';

/**
 * Família ExportButton (Fase Ações de Exportação, construção)
 *
 * Padronização institucional das ações de exportação — ver especificação
 * "PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (EXPORT ACTIONS)"
 * (2026-08-01, a pedido do usuário). `type="excel|pdf|word|csv|print"`
 * decide ícone, cor do ícone e rótulo padrão — nenhuma tela deve montar
 * esse botão manualmente com `Button`/`SecondaryActionButton` + ícone
 * avulso. Ver `ExportButton.docs.md`.
 */
export { ExportButton, ExportButtonGroup, EXPORT_TYPES } from './primitives/ExportButton/index.js';

// ═══ Vocabulário de domínio ════════════════════════════════════════════════
// O ERP precisa disto para resolver aparência pelo domínio (D33) em vez de
// escolher cor diretamente.
export {
  BADGE_VOCABULARY,
  PRIORIDADE_TONS,
  DOMINIOS,
  tomDoEstado,
  mapaDeCategorias,
} from './primitives/Badge/index.js';

// ═══ Vocabulário de qualificação ═══════════════════════════════════════════
// O contrato oficial da distinção tone × state × signal (Fase 5.1).
export { DS_QUALIFIERS, DS_QUALIFIER_PROPS, valorPermitido } from './vocabulary.js';

// ═══ Unions públicas ═══════════════════════════════════════════════════════
// Os valores aceitos pelas props congeladas, para quem precisa iterar sobre
// eles (filtros, seletores, telas de configuração).
export {
  DS_BUTTON_VARIANTS,
  DS_FIELD_VARIANTS,
  DS_FIELD_STATES,
  DS_FIELD_SIZES,
  DS_TONES,
  DS_CATEGORIES,
  DS_SELECT_STATES,
} from './tokens/components.js';

// ═══ Leitura de tokens ═════════════════════════════════════════════════════
// Para consumidor em JavaScript puro que não resolve custom property no
// contexto em que roda — Recharts, canvas, geração de imagem. Componente
// NUNCA lê daqui: consome a classe Tailwind ou `var(--ds-*)`.
export { DS_TOKENS, DS_COMPONENT_TOKENS, DS_VERSION, resolveDsToken } from './tokens/index.js';

// ═══ Manifesto da API ══════════════════════════════════════════════════════
// Gerado dos `.d.ts` pelo script `gerar-api-manifest`. É o que a aplicação de
// documentação consome para montar a API Reference sem parser próprio.
export { default as DS_API_MANIFEST } from './api.manifest.json';
