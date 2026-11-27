/**
 * components/user/UserPopover.jsx
 *
 * Fase 3, ETAPA 2. Substitui o clique direto no card do usuário → abre
 * `UserPopover`. "Meu Perfil" continua abrindo exatamente o mesmo
 * `MeuPerfilModal` de sempre — arquivo não alterado, só passou a ser
 * montado/disparado a partir daqui em vez de Header.jsx.
 *
 * Fase 4, ajuste de UX pedido na revisão: o menu tinha "Preferências" e
 * "Tema" como dois itens separados, mas ambos navegavam para a MESMA rota
 * (`/configuracoes`, página única, sem abas roteáveis — confirmado de novo
 * nesta fase: `ConfiguracoesPage.jsx` não usa `useSearchParams`/`?tab=`
 * nem tem componente de abas). Como não existe separação real entre os
 * dois conceitos hoje, os dois itens foram substituídos por um único
 * "Configurações". Se no futuro a página passar a suportar
 * `/configuracoes?tab=...`, é só trocar a navegação aqui — nenhuma outra
 * mudança necessária.
 *
 * Menu atual: Meu Perfil / Configurar Smart Header / Configurações / Sair.
 *
 * "Sair" — dentro do popover (ver relatório de entrega da Fase 3, item
 * "diferenças em relação ao Header anterior"). Lógica de logout idêntica à
 * que já existia (useAuth().logout + navigate('/login')).
 *
 * Fase 5.2, Etapa 6 introduziu um modo "compacto" (iniciais em vez do nome
 * completo, quando a Bloomberg/Marquee deixava a linha do Header sem
 * espaço) — REMOVIDO na Fase 5.4 ("Perfil ... Nunca encolher ... Nunca
 * mudar de posição"), que pede explicitamente o oposto. Na arquitetura de
 * grid `[auto_1fr_auto]` desta fase o Perfil vive numa região `auto`
 * própria (`HeaderProfileRegion.jsx`) que nunca compete por espaço com o
 * Smart Header — o nome completo + cargo aparecem sempre, sem exceção.
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, UserCircle2, Settings2, SlidersHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import pb from '@/lib/pocketbaseClient'; // EXEMPT A0.3: pb.files.getURL() — URL de avatar, mesmo uso já existente em Header.jsx
import { useAuth } from '@/contexts/AuthContext';
import { ROLES } from '@/lib/roles';
import MeuPerfilModal from '@/components/MeuPerfilModal';
import SmartHeaderSettingsModal from '@/components/smart-header/SmartHeaderSettingsModal';
import { SYSTEM_THEME } from '@/lib/designTokens';

// Ajuste 2026-08-04 (pedido direto do usuário — "reduzir o brilho do
// usuário e a abreviação e diminuir o tamanho da letra, somente do usuário
// em 1px"): "usuário" = o nome completo exibido ao lado do avatar
// ("William Mansur"); "a abreviação" = as iniciais dentro do avatar
// quadrado institucional ("WM"). Os dois ganham `filter: brightness(...)`
// (mesma técnica/valor já usados no Sidebar para o logo/wordmark — ver
// `Sidebar.jsx`); SÓ o nome também perde 1px de tamanho de fonte (14px →
// 13px, `text-sm` do Tailwind trocado por `fontSize` explícito para poder
// aplicar o ajuste fino de 1px). O cargo ("Administrador") não foi citado
// no pedido e não foi tocado — nem brilho, nem tamanho.
const PROFILE_DIM_BRIGHTNESS = 0.75;

// Ajuste 2026-08-04, 2ª rodada (pedido direto do usuário — "reduzir o
// tamanho do fundo/caixa onde estão as abreviaturas do usuario em 3px, não
// diminuir a abreviatura"): a caixa quadrada institucional (o "chip" atrás
// das iniciais, ex. "WM") usava `SYSTEM_THEME.header.avatarSizePx` (32px)
// — o MESMO token compartilhado por 3 outros ícones do Header
// (`HeaderGlobalSearchTrigger`/`HeaderAlertStatus`/`HeaderSystemStatus`,
// todos 32×32 por decisão explícita de alinhamento visual, ver o teste
// "mesmo tamanho de caixa dos ícones irmãos" em
// `HeaderGlobalSearchTrigger.test.jsx`). Reduzir o token global mudaria os
// 3 ícones irmãos também — fora do escopo do pedido ("somente" a caixa do
// usuário). Por isso, uma constante LOCAL e independente
// (`USER_AVATAR_BOX_SIZE_PX = avatarSizePx - 3` = 29px) é usada só aqui,
// deixando o token compartilhado intacto. O `fontSize` das iniciais
// (12px, no `<span>` interno) NÃO muda — exigência explícita do pedido.
const USER_AVATAR_BOX_SIZE_PX = SYSTEM_THEME.header.avatarSizePx - 3;

// BRAND-001 (2026-08-01) — iniciais para o avatar quadrado institucional
// (README §3: "iniciais em branco peso 600 tamanho 12 mono" quando não há
// foto). Primeira letra do primeiro e do último "nome" (mesma heurística
// comum de avatar de iniciais); cai para 1 letra se só houver uma palavra.
const iniciaisDe = (nome) => {
  if (!nome) return '?';
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  if (partes.length === 1) return partes[0][0]?.toUpperCase() || '?';
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
};

const UserPopover = ({ textSecondary, textFaint, userBg, institucional = false, compact = false }) => {
  const { currentUser, role, logout } = useAuth();
  const navigate = useNavigate();
  const [perfilOpen, setPerfilOpen] = useState(false);
  const [smartHeaderOpen, setSmartHeaderOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };
  const nomeCompleto = currentUser?.name || currentUser?.email;
  const avatarUrl = currentUser?.avatar ? pb.files.getURL(currentUser, currentUser.avatar, { thumb: '64x64' }) : null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title="Menu do usuário"
            aria-label="Menu do usuário"
            className={`flex items-center gap-2 rounded-lg transition-opacity hover:opacity-80 shrink-0 ${institucional ? '' : 'px-[9px] py-[2px]'}`}
            style={institucional ? undefined : { backgroundColor: userBg }}
          >
            {institucional ? (
              // BRAND-001 (2026-08-01) — README §3: avatar 32×32, quadrado
              // (border-radius 4px, NÃO circular), fundo translúcido neutro
              // (não mais teal-300 sólido — "elemento mais claro/chamativo
              // de toda a tela, errado para uso de 8h"), iniciais mono
              // quando não há foto.
              <span
                className="flex items-center justify-center shrink-0 overflow-hidden"
                style={{
                  width: USER_AVATAR_BOX_SIZE_PX,
                  height: USER_AVATAR_BOX_SIZE_PX,
                  borderRadius: 4,
                  background: userBg,
                }}
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={nomeCompleto || 'avatar'}
                    className="h-full w-full object-cover"
                    onError={e => { e.currentTarget.style.display = 'none'; }}
                  />
                ) : (
                  <span
                    style={{
                      fontFamily: 'var(--ds-font-mono)',
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#FFFFFF',
                      filter: `brightness(${PROFILE_DIM_BRIGHTNESS})`,
                    }}
                    aria-hidden="true"
                  >
                    {iniciaisDe(nomeCompleto)}
                  </span>
                )}
              </span>
            ) : (
              currentUser?.avatar && (
                <img
                  src={pb.files.getURL(currentUser, currentUser.avatar, { thumb: '32x32' })}
                  alt={nomeCompleto || 'avatar'}
                  className="h-4 w-4 rounded-full object-cover shrink-0"
                  onError={e => { e.currentTarget.style.display = 'none'; }}
                />
              )
            )}
            {!compact && (
              <div className="flex flex-col justify-center leading-tight whitespace-nowrap">
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 500,
                    color: textSecondary,
                    filter: `brightness(${PROFILE_DIM_BRIGHTNESS})`,
                  }}
                >
                  {nomeCompleto}
                </span>
                <span style={{ fontSize: '10px', fontWeight: 400, color: textFaint }}>
                  {ROLES[role] || 'Administrador'}
                </span>
              </div>
            )}
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onClick={() => setPerfilOpen(true)} className="gap-2">
            <UserCircle2 className="h-4 w-4" /> Meu Perfil
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setSmartHeaderOpen(true)} className="gap-2">
            <SlidersHorizontal className="h-4 w-4" /> Configurar Smart Header
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate('/configuracoes')} className="gap-2">
            <Settings2 className="h-4 w-4" /> Configurações
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout} className="gap-2 text-destructive focus:text-destructive">
            <LogOut className="h-4 w-4" /> Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <MeuPerfilModal isOpen={perfilOpen} onClose={() => setPerfilOpen(false)} />
      <SmartHeaderSettingsModal isOpen={smartHeaderOpen} onClose={() => setSmartHeaderOpen(false)} />
    </>
  );
};

export default UserPopover;
