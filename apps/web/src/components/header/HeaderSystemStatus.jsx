import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { SYSTEM_THEME } from '@/lib/designTokens';

/**
 * HeaderSystemStatus.jsx — BRAND-001 (2026-08-01), Header institucional.
 *
 * Ajuste 4 da revisão de ETAPA 3 do PO (diverge do texto literal do README,
 * §3, que pedia "nunca uma pílula permanente — só aparece quando
 * degradado"): o indicador agora É PERMANENTE — sempre renderizado, nunca
 * escondido/mostrado condicionalmente — e muda só de COR entre 3 estados
 * (verde/âmbar/vermelho). O layout do Header nunca muda de tamanho por
 * causa deste componente (badge 32×32 fixo nos 3 estados).
 *
 * HDR-STATUS (2026-08-01) — pedido do usuário: "vincular esse icone com o
 * alarme critico da pagina de saude do sistema... que seja um botão que ao
 * clicar nele direciona direto para a pagina da saude do sistema... esse
 * icone irá contar e mostrar apenas os alarmes criticos". Mudanças:
 *   - Vira um `<button>` (antes era `<div role="status">`) — clique navega
 *     para `/saude-sistema` via `useNavigate`.
 *   - Nova prop `count` (número de findings críticos, vindo de
 *     `useHeaderStatusCounts` → `runCriticalChecksOnly` +
 *     `countBySeverity(...).critico` em systemHealthService.js — mesma
 *     fonte de dado/lógica da página Saúde do Sistema, sem duplicação).
 *   - `status` agora é DERIVADO de `count` (count > 0 → 'critical', senão
 *     'ok') em vez de fixo em 'ok' — o parâmetro `status` continua
 *     aceito/exportado para não quebrar quem já chama este componente sem
 *     `count`, mas na prática o Header agora sempre passa `count`.
 *   - Contador visual: badge numérico vermelho substitui o pontinho (5×5px)
 *     quando `count > 0`; com `count === 0` mantém o pontinho verde
 *     original — o badge 32×32 nunca muda de tamanho (mesma garantia de
 *     antes), só o conteúdo do indicador de 3º plano no canto.
 *
 * Ajuste 2026-08-02 (pedido do usuário — "a quantificação dos alarmes ser
 * mais discreta"): badge reduzido (14px → 11px), peso da fonte normal em
 * vez de semibold, anel de contorno mais fino (1.5px → 1px) — mesma cor e
 * posição geral, só menos "gritante".
 */
const STATUS_LABEL = {
  ok: 'Sistema operando normalmente',
  warning: 'Sistema com alertas — verifique Saúde do Sistema',
  critical: 'Sistema com problema crítico — verifique Saúde do Sistema',
};

const HeaderSystemStatus = ({ status, count = 0 }) => {
  const navigate = useNavigate();
  const resolvedStatus = status || (count > 0 ? 'critical' : 'ok');
  const color = SYSTEM_THEME.header.statusColors[resolvedStatus] || SYSTEM_THEME.header.statusColors.ok;
  const label = count > 0
    ? `${STATUS_LABEL.critical} (${count} crítico${count > 1 ? 's' : ''})`
    : (STATUS_LABEL[resolvedStatus] || STATUS_LABEL.ok);

  return (
    <button
      type="button"
      onClick={() => navigate('/saude-sistema')}
      aria-label={label}
      title={label}
      data-testid="header-system-status-button"
      className="relative flex items-center justify-center shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
      style={{ width: SYSTEM_THEME.header.avatarSizePx, height: SYSTEM_THEME.header.avatarSizePx }}
    >
      <ShieldCheck className="h-4 w-4" style={{ color: SYSTEM_THEME.header.roleColor }} aria-hidden="true" />
      {count > 0 ? (
        <span
          aria-hidden="true"
          className="absolute flex items-center justify-center rounded-full leading-none"
          style={{
            minWidth: 11,
            height: 11,
            padding: '0 2px',
            right: -1,
            top: -1,
            fontSize: 8,
            fontWeight: 500,
            color: '#FFFFFF',
            background: color,
            boxShadow: '0 0 0 1px rgba(13,27,42,0.9)',
          }}
        >
          {count > 9 ? '9+' : count}
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="absolute rounded-full"
          style={{ width: 5, height: 5, right: 2, top: 2, background: color, boxShadow: '0 0 0 1.5px rgba(13,27,42,0.9)' }}
        />
      )}
    </button>
  );
};

export default HeaderSystemStatus;
