
import React, { useMemo } from 'react';
import { HelpCircle } from 'lucide-react';
import { useHelp } from '@/contexts/HelpContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { featuresDaRota, aulasParaFeature } from '@/lib/academy';

/**
 * HelpTitleButton — ícone "?" de Ajuda contextual, colocado ao lado do
 * título de cada página (dentro do próprio <h1>), nunca no <Header> global
 * nem como barra/botão flutuante acima do conteúdo.
 *
 * Tamanho alinhado à altura das letras dos títulos (~26px/ícone ~15px —
 * reduzido ~5% do h-7/h-4 anterior, por pedido da sprint de refinamento
 * visual, mantendo alinhamento e proporção).
 *
 * Sem atributo `title` (tooltip nativo do navegador) — a sprint pediu a
 * remoção de qualquer tooltip "Ajuda: <página>"; `aria-label` cobre a
 * acessibilidade sem exibir texto visual ao passar o mouse.
 *
 * Cor de fundo e do símbolo são personalizáveis em Configurações → Aparência
 * (seção "Ícone de Ajuda"), pelo mesmo mecanismo de cor do Header/Sidebar:
 * guarda hex em localStorage e dispara `dc_help_icon_changed` para todo
 * botão já montado atualizar sem precisar recarregar a página. Sem
 * personalização definida, cai no estilo padrão do design system (bg-card,
 * texto/borda muted).
 *
 * currentHelp já é resolvido por rota (via HelpContext + lib/helpContent.js);
 * este componente único é reaproveitado em cada página (import + colocar
 * dentro do <h1>), sem duplicar a lógica de abrir/fechar o painel.
 * ACAD-NEW-002 (2026-08-28): o botão também aparece quando a rota NÃO tem
 * verbete em `lib/helpContent.js` mas TEM aula da Academia mapeada por Feature
 * ID. O `HelpPanel` já renderiza "Aprender esta funcionalidade" fora do ramo de
 * `currentHelp` — de propósito, para valer em tela com e sem ajuda mapeada —,
 * mas o gatilho anulava essa intenção: em 9 rotas com aula (`/competencias`
 * com 14, `/pacientes/:id` com 8, `/documentos-central/anexos` com 7, entre
 * outras) não havia "?" para abrir o painel. O conteúdo existia e não tinha
 * porta de entrada; só o link "Suporte" do rodapé chegava lá.
 *
 * Não renderiza nada quando a rota não tem ajuda mapeada NEM aula associada.
 */
const HelpTitleButton = () => {
  const { currentHelp, toggleHelp } = useHelp();
  const { preferences } = usePreferences();
  const { pathname } = useLocation();
  const { user } = useAuth();

  const bg = preferences.theme.helpIconBg;
  const fg = preferences.theme.helpIconFg;

  // Mesma resolução usada pelo painel: rota → Feature IDs → aulas do perfil.
  const temAulaDaAcademia = useMemo(() => {
    try {
      return featuresDaRota(pathname)
        .some((featureId) => aulasParaFeature(featureId, user?.role).length > 0);
    } catch {
      return false;
    }
  }, [pathname, user?.role]);

  if (!currentHelp && !temAulaDaAcademia) return null;

  return (
    <button
      type="button"
      onClick={toggleHelp}
      aria-label="Ajuda desta página"
      className="inline-flex h-[26px] w-[26px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-border shadow-sm transition-all duration-200 hover:brightness-95 hover:shadow"
      style={{
        background: bg || 'hsl(var(--card))',
        color: fg || 'hsl(var(--muted-foreground))',
      }}
    >
      <HelpCircle className="h-[15px] w-[15px]" strokeWidth={1.75} />
    </button>
  );
};

export default HelpTitleButton;
