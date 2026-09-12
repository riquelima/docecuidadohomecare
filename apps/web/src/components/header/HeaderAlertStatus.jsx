import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { SYSTEM_THEME } from '@/lib/designTokens';

/**
 * HeaderAlertStatus.jsx — HDR-STATUS (2026-08-01), Header institucional.
 *
 * Novo ícone, irmão de `HeaderSystemStatus.jsx` — mesmo comportamento,
 * fonte de dado diferente: pedido do usuário foi "criar um outro icone ao
 * lado deste [Saúde do Sistema] de alerta do sistema e fazer a mesma coisa
 * que o icone de saude faz, contar os alertas criticos e direcionar para a
 * pagina de alertas quando clicado".
 *
 * - Botão (`useNavigate`) → `/alertas` (mesma rota/label de menuConfig.js).
 * - Prop `count` = soma dos alertas ATIVOS cujos tipos são `tone: 'critical'`
 *   em `AlertaSummaryCards.jsx` (pagamento_cuidadora, recebimento_cliente,
 *   escala_sem_cobertura) — mesma classificação já usada na página de
 *   Alertas, calculada em `useHeaderStatusCounts` a partir de
 *   `getAlertasCount()` (hook já existente, PERF-004).
 * - Mesmo badge 32×32 fixo, mesmo padrão de pontinho verde (0 críticos) /
 *   número vermelho (>0) do HeaderSystemStatus — visual consistente entre
 *   os dois ícones lado a lado.
 *
 * Ajuste 2026-08-02 (pedido do usuário — "a quantificação dos alarmes ser
 * mais discreta"): badge reduzido (14px → 11px), peso da fonte normal em
 * vez de semibold, anel de contorno mais fino (1.5px → 1px) — mesmo ajuste
 * espelhado de HeaderSystemStatus.jsx, pros dois ícones ficarem consistentes.
 */
const STATUS_LABEL = {
  ok: 'Nenhum alerta crítico ativo',
  critical: 'Alertas críticos ativos — verifique a Central de Alertas',
};

const HeaderAlertStatus = ({ count = 0 }) => {
  const navigate = useNavigate();
  const resolvedStatus = count > 0 ? 'critical' : 'ok';
  const color = SYSTEM_THEME.header.statusColors[resolvedStatus] || SYSTEM_THEME.header.statusColors.ok;
  const label = count > 0
    ? `${STATUS_LABEL.critical} (${count} crítico${count > 1 ? 's' : ''})`
    : STATUS_LABEL.ok;

  return (
    <button
      type="button"
      onClick={() => navigate('/alertas')}
      aria-label={label}
      title={label}
      data-testid="header-alert-status-button"
      className="relative flex items-center justify-center shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
      style={{ width: SYSTEM_THEME.header.avatarSizePx, height: SYSTEM_THEME.header.avatarSizePx }}
    >
      <Bell className="h-4 w-4" style={{ color: SYSTEM_THEME.header.roleColor }} aria-hidden="true" />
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

export default HeaderAlertStatus;
