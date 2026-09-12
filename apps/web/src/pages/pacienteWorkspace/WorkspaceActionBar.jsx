/**
 * WorkspaceActionBar — "barra de ações operacionais" do Workspace do
 * Paciente (substitui o header decorativo do wireframe original). Reusa
 * ações já existentes no sistema — nenhuma lógica de negócio nova:
 *   - Editar          → PacienteFormModal (mesmo modal da tabela de Pacientes)
 *   - Configurar Atendimento → abrirConfiguracaoOperacional (lib/pacienteWizards,
 *     criado na Fase A — mesmo ponto reutilizável usado por PacienteDetalheModal)
 *   - Nova Ocorrência  → navega para /eventos-assistenciais (o modal de
 *     criação de evento hoje é interno a EventosAssistenciaisPage, não
 *     exportado para reuso — abrir inline ficou fora do escopo desta fase,
 *     ver pendência no relatório final)
 *   - Gerar Documento  → GerarDocumentoModal (módulo Motor Documental)
 *   - Menu de ações    → Inativar paciente (reusa pacientesService.atualizar,
 *     mesmo padrão de PacientesTable)
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button } from '@/design-system';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ArrowLeft, Pencil, Settings2, ClipboardPlus, FileText, MoreVertical, PowerOff } from 'lucide-react';
import PacienteFormModal from '@/components/PacienteFormModal';
import GerarDocumentoModal from '@/components/GerarDocumentoModal';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import { abrirConfiguracaoOperacional } from '@/lib/pacienteWizards';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { TIPOS_ATENDIMENTO } from '@/lib/modalidadeAtendimento';

const WorkspaceActionBar = ({ paciente, from, onVoltar, onAtualizado }) => {
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [gerarDocOpen, setGerarDocOpen] = useState(false);
  const [inativarOpen, setInativarOpen] = useState(false);

  const { run: runInativar, loading: inativando } = useAsyncAction();

  const confirmarInativar = () => {
    runInativar(
      () => pacientesSvc.atualizar(paciente.id, { status: 'inativo' }),
      {
        successMessage: `"${paciente.nome}" foi inativado.`,
        errorMessage: 'Erro ao inativar paciente.',
        onSuccess: () => { setInativarOpen(false); onAtualizado?.(); },
      },
    );
  };

  return (
    <div className="border-b bg-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <Button variant="ghost" size="icon" onClick={onVoltar} title={from?.label ? `Voltar para ${from.label}` : 'Voltar para Pacientes'} aria-label={from?.label ? `Voltar para ${from.label}` : 'Voltar para Pacientes'}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-base font-semibold text-foreground truncate">{paciente.nome}</h1>
            {/* Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor
                atual: emerald p/ ativo, muted p/ demais; mesmo padrão de
                PacientesTable.jsx). */}
            <Badge tone={paciente.status === 'ativo' ? 'positive' : 'neutral'}>
              {paciente.status}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground truncate">
            {paciente.tipo_atendimento ? (TIPOS_ATENDIMENTO[paciente.tipo_atendimento] || paciente.tipo_atendimento) : 'Modalidade não definida'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <Button variant="outline" size="compact" onClick={() => setEditOpen(true)}>
          <Pencil className="h-3.5 w-3.5" /> Editar
        </Button>
        <Button variant="outline" size="compact" onClick={() => abrirConfiguracaoOperacional(paciente)}>
          <Settings2 className="h-3.5 w-3.5" /> Configurar Atendimento
        </Button>
        <Button variant="outline" size="compact" onClick={() => navigate('/eventos-assistenciais')}>
          <ClipboardPlus className="h-3.5 w-3.5" /> Nova Ocorrência
        </Button>
        <Button variant="outline" size="compact" onClick={() => setGerarDocOpen(true)}>
          <FileText className="h-3.5 w-3.5" /> Gerar Documento
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" title="Mais ações" aria-label="Mais ações">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setInativarOpen(true)} className="text-ds-badge-attention-fg focus:text-ds-badge-attention-fg">
              <PowerOff className="h-3.5 w-3.5 mr-2" /> Inativar paciente
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <PacienteFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        initialData={paciente}
        onSuccess={() => { setEditOpen(false); onAtualizado?.(); }}
      />

      <GerarDocumentoModal isOpen={gerarDocOpen} onClose={() => setGerarDocOpen(false)} />

      <BaseConfirmDialog
        isOpen={inativarOpen}
        onClose={() => setInativarOpen(false)}
        onConfirm={confirmarInativar}
        title="Inativar Paciente"
        description={`"${paciente.nome}" deixará de aparecer como ativo, mas todo o histórico será mantido.`}
        confirmLabel="Inativar"
        variant="default"
        loading={inativando}
      />
    </div>
  );
};

export default WorkspaceActionBar;
