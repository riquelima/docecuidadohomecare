
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { toast } from 'sonner';
// Wave 3 — Badge, Field e Select do Design System. O par `<Label>` + `<p>` de
// ajuda vira `Field label hint`: rótulo associado e ajuda descrita por
// `aria-describedby`, sem `id` escrito à mão.
import { Badge, Field, Select } from '@/design-system';
import { Loader2 } from 'lucide-react';
import WizardLayout from '@/components/wizard';
import { useFocusModeLock } from '@/design-system/overlay/useFocusModeLock.js';
import EscalaPadraoForm from '@/components/forms/EscalaPadraoForm';
import PlanoForm from '@/components/forms/PlanoForm';
import PacienteAnexosSection from '@/components/PacienteAnexosSection';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { contratos as contratosSvc, planos as planosSvc } from '@/services/contratosService'; // A0.3: DAL
import { configFaturamento as cfSvc } from '@/services/financeiroService'; // A0.3: DAL
import { useEscalaCatalogos } from '@/hooks/useEscalaCatalogos';
import { formatCurrency } from '@/lib/formatters';

/**
 * WizardConfiguracaoOperacional.jsx — Fase A de
 * `docs/architecture/JORNADA_PACIENTE.md`.
 *
 * ORQUESTRADOR fino, não dono de nenhuma regra de negócio. Cada etapa reusa
 * o MESMO formulário/hook/serviço que a tela independente correspondente já
 * usa — nenhuma lógica duplicada:
 *   - Modalidade   → `pacientesService` (mesmo campo `tipo_atendimento` já
 *                     usado por `PacienteFormModal`/`EscalaPadraoModal`).
 *   - Escala/Equipe→ `EscalaPadraoForm` (extraído de `EscalaPadraoModal`).
 *   - Plano (PAD)  → `PlanoForm` (extraído de `PlanoFormModal`).
 *   - Financeiro   → leitura de `config_faturamento` (já criado pelo
 *                     `ATIVACAO_CONTRATO` — nada a configurar, só confirmar).
 *   - Documentos   → `PacienteAnexosSection`, reusado sem alteração.
 *
 * Não cria nenhuma collection nova, não altera `ATIVACAO_CONTRATO`, não
 * introduz nenhum status novo — opera inteiramente sobre um Paciente já
 * `ativo` (ver correção do usuário em `JORNADA_PACIENTE.md` v0.2.0).
 *
 * @param {boolean} isOpen
 * @param {Function} onClose
 * @param {Function} [onSuccess] — chamado ao concluir a última etapa.
 * @param {object} paciente
 */
const WizardConfiguracaoOperacional = ({ isOpen, onClose, onSuccess, paciente }) => {
  const { tiposAtendimento } = useEscalaCatalogos();
  const [stepIndex, setStepIndex] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [pacienteAtual, setPacienteAtual] = useState(paciente);
  const [contrato, setContrato] = useState(null);
  const [planoExistente, setPlanoExistente] = useState(null);
  const [configFat, setConfigFat] = useState(null);
  const [tipoAtendimento, setTipoAtendimento] = useState(paciente?.tipo_atendimento || '');

  const escalaFormRef = useRef(null);
  const planoFormRef = useRef(null);
  const [escalaEstado, setEscalaEstado] = useState({ loading: false, saving: false, podeSalvar: false });
  const [planoEstado, setPlanoEstado] = useState({ loading: false, carregando: true, podeSalvar: false });

  // BUGFIX (2026-08-17) — mesma correção de VisitaTecnicaWizard.jsx: este
  // componente é sempre `fixed inset-0 z-50`, mas só o estado final
  // (`<WizardLayout variant="fullscreen">`) já ganhava o `dc_focus_mode`
  // (via WizardLayout). O estado de "carregando" abaixo (linha ~207),
  // renderizado ANTES do WizardLayout montar, ficava de fora — mesmo
  // "resíduo" do chrome institucional visível por trás. Cobrindo aqui, no
  // nível do próprio `isOpen`, elimina a lacuna nos dois estados de uma vez.
  // Contador (`useFocusModeLock`, não dispatch cru) pelo mesmo motivo do
  // WizardLayout — evita corrida quando a trava daqui se sobrepõe à do
  // WizardLayout interno.
  useFocusModeLock(isOpen);

  useEffect(() => {
    if (!isOpen || !paciente) return;
    const carregar = async () => {
      setCarregando(true);
      try {
        setPacienteAtual(paciente);
        setTipoAtendimento(paciente.tipo_atendimento || '');

        // Contrato do paciente (âncora para PAD e Financeiro) — A0.3: via service
        const cts = await contratosSvc.listar({ filter: `paciente_id = "${paciente.id}"`, sort: '-created' }).catch(() => []);
        const ct = cts[0] || null;
        setContrato(ct);

        if (ct) {
          // Plano Assistencial já existente para este contrato (criado pelo
          // ATIVACAO_CONTRATO) — passado como initialData ao PlanoForm para
          // CONFIRMAR/ajustar, nunca recriar do zero.
          const pls = await planosSvc.listar({ filter: `contrato_id = "${ct.id}"`, sort: '-versao' }).catch(() => []);
          setPlanoExistente(pls[0] || null);

          const cfs = await cfSvc.listar({ filter: `contrato_id = "${ct.id}"` }).catch(() => []);
          setConfigFat(cfs[0] || null);
        } else {
          setPlanoExistente(null);
          setConfigFat(null);
        }
      } catch (e) {
        toast.error('Erro ao carregar dados para a Configuração Operacional.');
      } finally {
        setCarregando(false);
      }
    };
    carregar();
  }, [isOpen, paciente]);

  // ── Passo 1: Modalidade de Atendimento ────────────────────────────────────────
  const validarModalidade = async () => {
    if (!tipoAtendimento) return 'Selecione o tipo de atendimento.';
    try {
      await pacientesSvc.atualizar(pacienteAtual.id, { tipo_atendimento: tipoAtendimento });
      // Reflete localmente para as etapas seguintes (Escala depende de
      // paciente.tipo_atendimento já salvo) sem precisar recarregar do banco.
      setPacienteAtual((p) => ({ ...p, tipo_atendimento: tipoAtendimento }));
      return true;
    } catch (e) {
      return e.message || 'Erro ao salvar a modalidade de atendimento.';
    }
  };

  const RenderModalidade = () => (
    <div className="space-y-4 max-w-md">
      <Field
        label="Tipo de Atendimento Contratado"
        hint="Define os turnos/dias que a etapa de Escala vai considerar a seguir."
      >
        <Select
          value={tipoAtendimento}
          onChange={setTipoAtendimento}
          placeholder="Selecione..."
          emptyState="Nenhum tipo de atendimento ativo"
        >
          {tiposAtendimento.filter(t => t.ativo).map(t => (
            <Select.Option key={t.codigo} value={t.codigo}>{t.nome}</Select.Option>
          ))}
        </Select>
      </Field>
    </div>
  );

  // ── Passo 2: Escala / Equipe (EscalaPadraoForm reaproveitado) ─────────────────
  const validarEscala = async () => {
    const ok = await escalaFormRef.current?.submit();
    return ok || 'Não foi possível salvar a Escala Padrão. Verifique os avisos acima.';
  };

  const RenderEscala = () => (
    <EscalaPadraoForm
      ref={escalaFormRef}
      paciente={pacienteAtual}
      isOpen={isOpen}
      onStateChange={setEscalaEstado}
    />
  );

  // ── Passo 3: Plano Assistencial / PAD (PlanoForm reaproveitado) ───────────────
  const validarPlano = async () => {
    const ok = await planoFormRef.current?.submit();
    return ok || 'Não foi possível salvar o Plano Assistencial.';
  };

  const RenderPlano = () => (
    <PlanoForm
      ref={planoFormRef}
      isOpen={isOpen}
      initialData={planoExistente}
      onStateChange={setPlanoEstado}
    />
  );

  // ── Passo 4: Financeiro (confirmação — config_faturamento já criado) ─────────
  const RenderFinanceiro = () => (
    <div className="max-w-lg space-y-3">
      {!contrato && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/10 p-3 text-sm text-amber-800">
          Nenhum contrato encontrado para este paciente ainda.
        </div>
      )}
      {contrato && !configFat && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/10 p-3 text-sm text-amber-800">
          Configuração de faturamento ainda não encontrada para este contrato. Configure em Financeiro → Configuração Financeira.
        </div>
      )}
      {configFat && (
        <div className="rounded-lg border bg-muted/30 p-4 space-y-2 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Configuração de Faturamento (já criada na ativação do contrato)</p>
          {configFat.base_calculo && <p><span className="font-medium">Base de cálculo: </span>{configFat.base_calculo}</p>}
          {configFat.ciclo && <p><span className="font-medium">Ciclo: </span>{configFat.ciclo}</p>}
          {configFat.valor != null && <p><span className="font-medium">Valor: </span>{formatCurrency(configFat.valor)}</p>}
        </div>
      )}
      <p className="text-xs text-muted-foreground">Esta etapa é apenas de confirmação — o financeiro já nasce pronto quando o Contrato entra em vigência. Ajustes devem ser feitos em Configuração Financeira.</p>
    </div>
  );

  // ── Passo 5: Documentos (PacienteAnexosSection reaproveitado) ─────────────────
  const RenderDocumentos = () => (
    <PacienteAnexosSection paciente={pacienteAtual} />
  );

  const STEPS_DEF = useMemo(() => ([
    { key: 'modalidade', label: 'Modalidade', render: RenderModalidade, validate: validarModalidade },
    { key: 'escala', label: 'Escala e Equipe', render: RenderEscala, validate: validarEscala },
    { key: 'plano', label: 'Plano Assistencial', render: RenderPlano, validate: validarPlano },
    { key: 'financeiro', label: 'Financeiro', render: RenderFinanceiro, validate: async () => true },
    { key: 'documentos', label: 'Documentos', render: RenderDocumentos, validate: async () => true },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ]), [pacienteAtual, tipoAtendimento, tiposAtendimento, contrato, planoExistente, configFat]);

  const wizardSteps = STEPS_DEF.map(s => ({ key: s.key, label: s.label, validate: s.validate }));

  const handleSubmit = async () => {
    toast.success('Configuração Operacional concluída!');
    onSuccess?.();
    onClose?.();
  };

  if (!isOpen) return null;

  if (carregando) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <WizardLayout
      variant="fullscreen"
      isOpen
      onClose={onClose}
      title="Configuração Operacional"
      description={pacienteAtual?.nome}
      badge={<Badge tone="neutral">Paciente</Badge>}
      steps={wizardSteps}
      activeStep={stepIndex}
      onStepChange={setStepIndex}
      onValidationError={(msg) => toast.error(msg)}
      onSubmit={handleSubmit}
      submitLabel="Concluir"
      nextLabel="Salvar e continuar"
    >
      {STEPS_DEF[stepIndex]?.render()}
    </WizardLayout>
  );
};

export default WizardConfiguracaoOperacional;
