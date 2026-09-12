
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home } from 'lucide-react';
import { MENU_GROUPS } from '@/lib/menuConfig';
import { ICON_SIZE_DESTAQUE } from '@/lib/header/iconScale';

/**
 * RouteBreadcrumb — antes uma trilha textual "Início > Módulo > Página" do
 * Header global; a partir do HOTFIX 1 (2026-07-20, pedido explícito do
 * usuário — "Remover apenas o texto do Breadcrumb ... Novo comportamento:
 * Apenas: 🏠"), passou a exibir SÓ o ícone de casa, sem nenhum texto.
 *
 * SUPERSESSÃO INTENCIONAL: a Fase 5.4 tinha introduzido 3 níveis de detalhe
 * responsivos (Grande/Médio/Pequeno — "Início > Comercial > Dashboard" /
 * "Comercial > Dashboard" / "Dashboard") para resolver o Breadcrumb
 * "interferindo" na largura da região central do Header. Este hotfix
 * resolve o mesmo problema de origem por um caminho mais direto (pedido do
 * usuário): sem nenhum texto, não há mais nada que possa crescer ou
 * interferir na largura do Smart Header — a região do Breadcrumb agora tem
 * uma largura mínima e constante (só o ícone), então a lógica dos 3 níveis
 * responsivos deixou de ser necessária e foi removida (não só desligada —
 * o código não existe mais, "sem alterações estruturais" no resto do
 * Header: a região continua `auto` no grid, do jeito que já estava).
 *
 * O ícone SEMPRE navega para o Dashboard (mesmo destino de sempre do nível
 * "Início") — preserva o único comportamento funcional que existia,
 * intacto: só a apresentação textual foi removida, nada de navegação.
 * Mesma regra de antes: não renderiza nada em rotas fora de qualquer grupo
 * do menu (evita um ícone "solto" apontando para lugar nenhum de contexto).
 *
 * `usePageHeaderContext`/níveis extras (ex.: nome do paciente) não são mais
 * lidos aqui — não há mais onde exibi-los (consequência direta e esperada
 * de "Apenas: 🏠", não uma remoção acidental de funcionalidade).
 *
 * HOTFIX — ÍCONE HOME (2026-07-20): ícone ~15% maior (15px → 17px; 15%
 * exatos seriam 17,25px, arredondado para o pixel inteiro mais próximo).
 * Aumentado via propriedade `size` do próprio componente Lucide (nunca
 * `transform: scale()` — preserva a nitidez do SVG, exatamente como
 * pedido). A CAIXA de layout do ícone continua com exatamente 15×15px
 * (`<span>` interno, `position: relative`) — o SVG fica absolutamente
 * posicionado e centralizado DENTRO dela, "vazando" visualmente para
 * fora só o quanto for maior, sem que a coluna `auto` do grid do Header
 * (`Header.jsx`) meça esse tamanho a mais. Resultado: o ícone aparenta
 * maior, mas a largura da coluna do Home, o alinhamento
 * vertical/horizontal e o espaçamento (`gap-4`) até o Smart Header
 * continuam bit-a-bit idênticos a antes deste hotfix — nada mais no
 * Header foi tocado.
 *
 * HOTFIX — ÍCONE HOME +10% (2026-07-20, pedido de ajuste sobre o hotfix
 * acima): 17px → 19px (17 × 1,10 = 18,7, arredondado para o pixel inteiro
 * mais próximo). Mesma técnica, mesmas garantias — só o valor de `size`
 * mudou.
 *
 * Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-07):
 * 19px substituído pela escala compartilhada do Header (`lib/header/
 * iconScale.js`) — 20px ("Destaque", o único ícone do Header que também é
 * o ponto de ancoragem da navegação primária). Mesma técnica, mesmas
 * garantias — caixa de layout continua 15×15px, só o valor de `size`
 * mudou.
 *
 * Também acrescentada uma área de clique mínima de 40×40px
 * (`HIT_AREA_CLASS` — pseudo-elemento `::before` absolutamente
 * posicionado e centralizado sobre o link, fora do fluxo do layout, sem
 * `overflow: hidden` em nenhum ancestral do Header que o recorte) —
 * usabilidade em toque/mobile sem alterar nenhuma medida visível.
 */

const findMenuMatch = (pathname) => {
  for (const group of MENU_GROUPS) {
    for (const item of group.items) {
      if (pathname === item.path || pathname.startsWith(`${item.path}/`)) {
        return { group, item };
      }
    }
  }
  return null;
};

// 40×40px mínimo (WCAG/usabilidade em toque), centralizado sobre o ícone,
// sem participar do fluxo do layout (position: absolute) — não altera a
// largura da coluna `auto` do Home nem o espaçamento até o Smart Header.
const HIT_AREA_CLASS =
  "relative before:content-[''] before:absolute before:left-1/2 before:top-1/2 before:h-10 before:w-10 before:-translate-x-1/2 before:-translate-y-1/2";

const RouteBreadcrumb = ({ textColor, mutedColor }) => {
  const location = useLocation();

  const match = findMenuMatch(location.pathname);
  if (!match) return null;

  // Mesma regra de sempre: sem link quando já está no Dashboard (não faz
  // sentido navegar para onde já se está).
  const isDashboard = location.pathname === '/dashboard';

  // Caixa de layout inalterada (15×15px) — o ícone de 19px é centralizado
  // dentro dela via posicionamento absoluto, ver comentário do hotfix acima.
  const icone = (
    <span className="relative inline-flex h-[15px] w-[15px] shrink-0 items-center justify-center">
      <Home size={ICON_SIZE_DESTAQUE} className="absolute" aria-hidden="true" />
    </span>
  );

  // Ajuste 2026-07-20 (a pedido do usuário — "Hoje" como contexto único da
  // barra, eliminando a repetição da palavra em cada widget do Smart
  // Header): texto FIXO, nunca varia por rota — não reintroduz o problema
  // que o HOTFIX 1 corrigiu (largura variável do Breadcrumb conforme o
  // nome da página). Cor herdada do próprio container (currentColor),
  // mesma técnica já usada pelo ícone — sempre a mesma cor dele, nos dois
  // estados (Dashboard/demais páginas). `aria-label="Início"` no elemento
  // pai continua sendo o nome acessível — este texto é só visual, não
  // muda a navegação nem a função do ícone.
  // Ajuste 2026-07-20 (mesmo dia, pedido de refinamento): ml-1 (4px) → ml-2
  // (8px) — espaçamento levemente maior entre o ícone e "Hoje", para os
  // dois formarem um grupo visual único sem ficarem colados.
  // Ajuste 2026-07-20 (mesmo dia, "mais um nível"): ml-2 (8px) → ml-3
  // (12px), +4px sobre o estado anterior. `font-medium` (Tailwind, mesmo
  // peso 500 que já estava aplicado via style — agora como classe
  // utilitária, exatamente como pedido) substitui o `style` inline;
  // tamanho (herda 12px do <nav>) e cor (herdada do container) inalterados.
  const textoHoje = <span className="ml-3 font-medium">Hoje</span>;

  return (
    <nav aria-label="breadcrumb" className="flex items-center min-w-0" style={{ fontSize: '12px' }}>
      {isDashboard ? (
        <span aria-current="page" aria-label="Início" className="flex items-center" style={{ color: textColor }}>
          {icone}
          {textoHoje}
        </span>
      ) : (
        <Link
          to="/dashboard"
          aria-label="Início"
          className={`flex items-center transition-opacity hover:opacity-70 ${HIT_AREA_CLASS}`}
          style={{ color: mutedColor }}
        >
          {icone}
          {textoHoje}
        </Link>
      )}
    </nav>
  );
};

export default RouteBreadcrumb;
