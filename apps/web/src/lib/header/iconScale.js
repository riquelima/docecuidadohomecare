/**
 * lib/header/iconScale.js
 *
 * Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-07).
 *
 * Antes desta rodada, cada região do Header calibrava o tamanho do próprio
 * ícone isoladamente, ao longo de várias etapas/hotfixes independentes,
 * sem nenhuma referência compartilhada entre elas: 19px (Home do
 * Breadcrumb — `RouteBreadcrumb.jsx`), 18px (ícone de widget rotativo —
 * `SmartHeaderContent.jsx` — e ícone de mensagem fixa —
 * `SmartHeaderPanelBody.jsx`), 15px (ícone do ticker Bloomberg/Marquee —
 * `SmartHeaderTicker.jsx`). Cada valor tinha sua própria justificativa
 * pontual ("+10% sobre o tamanho anterior") mas nenhuma delas se
 * referenciava — resultado: 3 tamanhos de ícone distintos convivendo lado
 * a lado no mesmo Header, sem hierarquia visual intencional (achado
 * HDR-07 do UI_POLISH_CORRECTIONS_BACKLOG.md).
 *
 * Escala compartilhada — 2 tamanhos apenas, como pedido:
 *   PADRAO   (16px) — ícones em conteúdo denso/repetido: itens do ticker,
 *             ícones de widget/mensagem do Smart Header, itens de menu do
 *             UserPopover. É o tamanho de ícone "de corpo de texto" do
 *             sistema (mesmo valor já usado em quase toda a UI fora do
 *             Header — `h-4 w-4`).
 *   DESTAQUE (20px) — ícone único, ponto de ancoragem da navegação (Home
 *             do Breadcrumb) — o único elemento do Header que é, ao mesmo
 *             tempo, ícone E link de navegação primário.
 *
 * Cada consumidor mantém sua PRÓPRIA "caixa de layout" (o `<span>` de
 * tamanho fixo que envolve o ícone, técnica já documentada em cada
 * arquivo) inalterada — só o `size` do SVG lucide-react passa a vir
 * daqui. Mudar o tamanho da caixa mudaria espaçamento/gap já calibrado
 * por vários hotfixes anteriores (fora do escopo desta sprint, que é
 * "correção visual", não estrutural); mudar só o `size` do ícone
 * (dentro da MESMA caixa, técnica de "ícone maior que a caixa" já em
 * uso) é puramente cosmético.
 */
export const ICON_SIZE_PADRAO = 16;
export const ICON_SIZE_DESTAQUE = 20;
