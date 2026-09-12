/**
 * IconRegistry.js
 *
 * HOTFIX FINAL DE CONSOLIDAÇÃO — HOTFIX 3 ("Registry de ícones") (2026-07-20).
 *
 * Módulo PURO (zero IO, zero React) — mesma família de `WidgetRegistry.js`/
 * `AnimationRegistry.js`. Fonte ÚNICA da lista de ícones disponíveis para
 * mensagens personalizadas (Hotfix 2 — seletor visual em grade) e da
 * tradução entre o identificador PERSISTIDO (curto, estável, ex.:
 * `"calendar"`) e o nome do componente da biblioteca de ícones em uso
 * (Lucide, ex.: `"CalendarDays"`).
 *
 * POR QUE não persistir o nome do componente React diretamente: o resto do
 * projeto já faz isso para os 6 widgets do Escopo Fase 1 (`WIDGET_REGISTRY.
 * icon`, ex. `'AlertTriangle'`) — funciona porque aqueles ícones são
 * DECLARADOS em código (nunca digitados/escolhidos por um usuário nem
 * gravados a partir de uma tela). Mensagens personalizadas são diferentes:
 * o valor vem de uma escolha do usuário, GRAVADA no banco (`customMessages[].
 * icon`). Se gravássemos o nome literal do componente Lucide, trocar de
 * biblioteca de ícones no futuro (ou só renomear um ícone numa versão nova
 * do Lucide) exigiria uma migração de dados. Gravando um identificador
 * ESTÁVEL e próprio do projeto (`"calendar"`), só este Registry precisa
 * mudar — nenhum dado persistido é afetado.
 *
 * `resolverNomeIconeLucide(id)` é o único ponto de tradução — devolve
 * sempre um nome de componente válido de `lucide-react` (nunca `undefined`,
 * mesmo com um `id` desconhecido/de uma versão futura ainda não suportada
 * — cai no ícone padrão, mesma filosofia defensiva de
 * `PersonalizationRegistry.resolverCorElemento`: nunca quebra o render).
 *
 * Todos os 20 ícones sugeridos explicitamente pelo usuário + o ícone padrão
 * de migração (Hotfix 4, `ICON_DEFAULT_ID = 'message'`) — só ícones já
 * existentes na biblioteca oficial do projeto (`lucide-react`, já usada por
 * `WidgetRegistry.js`/`SmartHeaderContent.jsx`/etc.), nenhum SVG próprio.
 *
 * EXCEÇÃO 2026-08-02 (pedido direto do usuário: colocar o logo da empresa
 * "Doce Cuidado Home Care" como ícone de uma mensagem personalizada no
 * Smart Header): 1ª entrada do Registry a fugir da regra "nenhum SVG
 * próprio" acima — quebra deliberada, pedida explicitamente, não um
 * descuido. Para não reescrever o contrato de `resolverNomeIconeLucide`
 * (que "nunca devolve `undefined`, sempre um nome de componente Lucide
 * válido" — usado por quem ainda não sabe renderizar imagem), toda entrada
 * do tipo imagem também carrega um `icon` de fallback Lucide válido
 * (`MessageSquare`, o mesmo padrão de migração) — nunca quebra quem só
 * conhece o contrato antigo. `type`/`image` são campos NOVOS, opcionais:
 * ausentes (`undefined`) nas 20 entradas antigas == comportamento 100%
 * inalterado (`tipoIcone` abaixo trata a ausência como `ICON_TYPE_LUCIDE`).
 * A imagem em si (`assets/logo-doce-cuidado-icon.png`) já chega pronta:
 * símbolo isolado do logotipo oficial (sem o texto "Doce Cuidado"/"HOME
 * CARE" — ilegível no tamanho de ícone, 16px), fundo já removido (o
 * arquivo original em `assets/branding/` é uma foto/render JPEG com fundo
 * branco opaco, não um vetor nem realmente transparente apesar do nome).
 */
// AJUSTE DE NITIDEZ (2026-08-02): usa a versão "-optimized" (128×128,
// derivada do arquivo original 631×631 por processo com correção de cor
// nas bordas — ver comentário em SmartHeaderContent.jsx/TAMANHO_ICONE_
// LOGO_CHIP para o diagnóstico completo do "borrão" relatado pelo
// cliente). O arquivo original (`logo-doce-cuidado-icon.png`, 631×631)
// permanece intacto — não é mais usado como ícone, mas fica disponível
// caso precise de uma versão de alta resolução no futuro.
import logoDoceCuidadoIcon from '@/assets/logo-doce-cuidado-icon-optimized.png';

export const ICON_DEFAULT_ID = 'message';

/** Tipo de ícone de uma entrada do Registry — ver EXCEÇÃO acima. */
export const ICON_TYPE_LUCIDE = 'lucide';
export const ICON_TYPE_IMAGE = 'image';

/**
 * Cada entrada: `{ id, label, icon }`.
 *   id    — identificador PERSISTIDO (curto, estável, o que vai no banco).
 *   label — rótulo em português, usado só como `aria-label`/`title`
 *           acessível de cada botão da grade (a grade em si é só ícones,
 *           "não utilizar texto", pedido explícito do Hotfix 2).
 *   icon  — nome do componente em `lucide-react` (biblioteca oficial do
 *           projeto — nenhum SVG próprio).
 */
export const ICON_OPTIONS = Object.freeze([
  { id: 'message',        label: 'Mensagem',      icon: 'MessageSquare' }, // padrão / migração (Hotfix 4)
  { id: 'chat',            label: 'Comunicação',   icon: 'MessageCircle' },
  { id: 'megaphone',       label: 'Aviso',         icon: 'Megaphone' },
  { id: 'calendar',        label: 'Agenda',        icon: 'CalendarDays' },
  { id: 'clock',           label: 'Horário',       icon: 'Clock' },
  { id: 'pin',             label: 'Lembrete',      icon: 'Pin' },
  { id: 'star',            label: 'Destaque',      icon: 'Star' },
  { id: 'heart',           label: 'Institucional', icon: 'Heart' },
  { id: 'party',           label: 'Comemoração',   icon: 'PartyPopper' },
  { id: 'cake',            label: 'Aniversário',   icon: 'Cake' },
  { id: 'trophy',          label: 'Conquista',     icon: 'Trophy' },
  { id: 'users',           label: 'Equipe',        icon: 'Users' },
  { id: 'trending-up',     label: 'Resultado',     icon: 'TrendingUp' },
  { id: 'trending-down',   label: 'Atenção',       icon: 'TrendingDown' },
  { id: 'siren',           label: 'Urgente',       icon: 'Siren' },
  { id: 'alert-triangle',  label: 'Alerta',        icon: 'AlertTriangle' },
  { id: 'info',            label: 'Informação',    icon: 'Info' },
  { id: 'check-circle',    label: 'Concluído',     icon: 'CheckCircle2' },
  { id: 'x-circle',        label: 'Cancelado',     icon: 'XCircle' },
  { id: 'refresh',         label: 'Atualização',   icon: 'RefreshCw' },
  { id: 'phone',           label: 'Contato',       icon: 'Phone' },
  // EXCEÇÃO — ver comentário de topo do arquivo. `icon: 'MessageSquare'` é
  // só o fallback defensivo do contrato antigo; quem já sabe ler `type`/
  // `image` (Registry novo) usa a imagem de verdade.
  { id: 'logo-doce-cuidado', label: 'Logo Doce Cuidado', icon: 'MessageSquare', type: ICON_TYPE_IMAGE, image: logoDoceCuidadoIcon },
]);

// Mapa id → nome do componente Lucide, derivado de ICON_OPTIONS (fonte
// única — nunca duplicar a lista acima num segundo formato).
const MAPA_ID_PARA_LUCIDE = Object.freeze(
  Object.fromEntries(ICON_OPTIONS.map((op) => [op.id, op.icon]))
);

/**
 * Traduz um identificador persistido (`customMessages[].icon`) para o nome
 * do componente Lucide correspondente. `id` desconhecido, vazio ou
 * ausente cai no ícone padrão (`ICON_DEFAULT_ID`) — nunca devolve
 * `undefined` (o chamador nunca precisa de um `Icons[...] &&` extra por
 * causa deste Registry).
 */
export function resolverNomeIconeLucide(id) {
  return MAPA_ID_PARA_LUCIDE[id] || MAPA_ID_PARA_LUCIDE[ICON_DEFAULT_ID];
}

/** true se `id` for um identificador conhecido do Registry. */
export function iconeExiste(id) {
  return Object.prototype.hasOwnProperty.call(MAPA_ID_PARA_LUCIDE, id);
}

// Mapa id → { type, image }, derivado de ICON_OPTIONS (mesma fonte única —
// nunca duplicar a lista principal num segundo formato). Só entradas com
// `type`/`image` de fato definidos entram aqui — as 20 entradas antigas
// (sem esses campos) não aparecem, por construção.
const MAPA_ID_PARA_TIPO_E_IMAGEM = Object.freeze(
  Object.fromEntries(
    ICON_OPTIONS.filter((op) => op.type === ICON_TYPE_IMAGE && op.image).map((op) => [op.id, op.image])
  )
);

/**
 * Tipo de um identificador do Registry — `ICON_TYPE_IMAGE` só para as
 * entradas que de fato carregam `type`/`image`; `ICON_TYPE_LUCIDE` para
 * todo o resto (inclusive `id` desconhecido) — mesma filosofia defensiva
 * de `resolverNomeIconeLucide` (nunca lança, sempre devolve um tipo válido).
 */
export function tipoIcone(id) {
  return Object.prototype.hasOwnProperty.call(MAPA_ID_PARA_TIPO_E_IMAGEM, id) ? ICON_TYPE_IMAGE : ICON_TYPE_LUCIDE;
}

/**
 * Devolve a imagem (já importada, pronta para `<img src={...}>`) de um
 * identificador do tipo imagem, ou `null` para qualquer outro caso (tipo
 * Lucide, id desconhecido, `id` vazio/ausente) — nunca lança, o chamador
 * nunca precisa de checagem extra além de `if (resolverImagemIcone(id))`.
 */
export function resolverImagemIcone(id) {
  return MAPA_ID_PARA_TIPO_E_IMAGEM[id] || null;
}
