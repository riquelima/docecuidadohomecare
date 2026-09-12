/**
 * examples/button.jsx — Exemplos reais da família Botões
 * ============================================================================
 * Todos tirados de casos reais do produto: toolbar de Pacientes, modal de
 * alocação, linha de pendência do painel. Exemplo inventado ensina a usar o
 * componente; exemplo real ensina a usar o produto.
 */
import { useState } from 'react';
import { Button, IconButton } from '@ds';

const IconeFiltro = () => (
  <svg viewBox="0 0 16 16" fill="none" width="16" height="16" aria-hidden="true" focusable="false">
    <path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const IconeMais = () => (
  <svg viewBox="0 0 16 16" fill="none" width="16" height="16" aria-hidden="true" focusable="false">
    <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** 1 · Toolbar de Pacientes — secundária à esquerda, primária à direita. */
export function ToolbarPacientes() {
  return (
    <div className="flex w-full items-center justify-between gap-3">
      <Button size="compact" iconStart={<IconeFiltro />}>
        Filtros
      </Button>
      <Button size="compact" variant="primary" iconStart={<IconeMais />}>
        Novo paciente
      </Button>
    </div>
  );
}

/** 2 · Modal de alocação — a primária mostra progresso sem mover o layout. */
export function ModalAlocacao() {
  const [alocando, setAlocando] = useState(false);

  return (
    <div className="flex w-full items-center justify-end gap-2">
      <Button onClick={() => setAlocando(false)}>Cancelar</Button>
      <Button
        variant="primary"
        loading={alocando}
        loadingLabel="Alocando"
        onClick={() => {
          setAlocando(true);
          setTimeout(() => setAlocando(false), 2000);
        }}
      >
        Alocar
      </Button>
    </div>
  );
}

/** 3 · Linha de pendência do painel — ação compacta junto do dado. */
export function PendenciaDoPainel() {
  return (
    <div className="flex w-full items-center justify-between gap-4">
      <span className="text-sm text-slate-700">Contrato CT-0412 vence em 12 dias</span>
      <Button size="compact">Gerar aditivo</Button>
    </div>
  );
}

/** Destrutiva com confirmação — nunca adjacente à primária. */
export function AcaoDestrutiva() {
  return (
    <div className="flex w-full items-center gap-2">
      <Button>Cancelar</Button>
      <Button variant="danger">Suspender atendimento</Button>
    </div>
  );
}

/** Ação sem rótulo — `aria-label` deixa de ser opcional. */
export function AcaoSemRotulo() {
  return (
    <IconButton aria-label="Adicionar paciente" variant="primary">
      <IconeMais />
    </IconButton>
  );
}
