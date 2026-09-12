
import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
// 2026-07-30 (Migração DS — domínio Escalas, Etapa 3/7): `Label` legado
// removido — os 5 rótulos deste arquivo são 1 rótulo : 1 controle (nenhum
// é cabeçalho de seção/grupo). `GerarEscalaModal.jsx` não está na lista
// fechada de 7 arquivos da ADR-DS-011, logo usa `Field`, não `ModalField`.
import { Button, Field, Select, DatePicker, Alert } from '@/design-system';
import { Loader2, CalendarPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { useGerarEscala } from '@/hooks/useGerarEscala';
import { format, addDays } from 'date-fns';

const PERIODOS = {
  '30': '30 dias',
  '60': '60 dias',
  '90': '90 dias',
  'personalizado': 'Personalizado'
};

const GerarEscalaModal = ({ isOpen, onClose, onSuccess }) => {
  const { loading, gerarEscala, gerarEscalaPorAlocacoes, gerarEscalaPorPlano } = useGerarEscala();
  const [pacientes, setPacientes] = useState([]);
  const [pacienteId, setPacienteId] = useState('');
  const [origem, setOrigem] = useState('alocacoes'); // 'alocacoes' | 'escala_padrao'
  const [periodo, setPeriodo] = useState('30');
  const [dataInicio, setDataInicio] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [dataFim, setDataFim] = useState('');
  const [resultado, setResultado] = useState(null);
  const [gerado, setGerado] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!isOpen) return;
      setResultado(null);
      setGerado(false);
      setPacienteId('');
      setOrigem('alocacoes');
      setPeriodo('30');
      setDataInicio(format(new Date(), 'yyyy-MM-dd'));
      setDataFim('');
      try {
        // PERF-036. A0.3: via service
        const result = await pacientesSvc.listarAtivos({ sort: 'nome' });
        setPacientes(result);
      } catch (error) {
        toast.error('Erro ao carregar pacientes.');
      }
    };
    load();
  }, [isOpen]);

  const calcularDataFim = () => {
    if (periodo === 'personalizado') return dataFim;
    const dias = parseInt(periodo, 10);
    return format(addDays(new Date(dataInicio + 'T12:00:00'), dias - 1), 'yyyy-MM-dd');
  };

  const handleGerar = async () => {
    if (!pacienteId) {
      toast.error('Selecione um paciente.');
      return;
    }
    const fim = calcularDataFim();
    if (!dataInicio || !fim) {
      toast.error('Defina o período.');
      return;
    }

    const fn = origem === 'plano' ? gerarEscalaPorPlano : (origem === 'alocacoes' ? gerarEscalaPorAlocacoes : gerarEscala);
    const result = await fn(pacienteId, dataInicio, fim);
    setResultado(result);

    if (result.erro) {
      toast.error(result.erro);
    } else {
      toast.success(`${result.gerados} atendimento(s) gerado(s)!`);
      setGerado(true);
    }
    // onSuccess após exibir resultado
    if (!result.erro && onSuccess) onSuccess();
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={(
        <span className="flex items-center gap-2">
          <CalendarPlus className="h-5 w-5" />
          Gerar Escala
        </span>
      )}
      description="Gera automaticamente os atendimentos do período com base na Modalidade de Atendimento e na Escala Padrão configuradas para o paciente."
      size="md"
      loading={loading}
      footer={(
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Fechar</Button>
          <Button variant="primary" type="button" onClick={handleGerar} disabled={loading || gerado}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Gerar Escala
          </Button>
        </>
      )}
    >
        <div className="space-y-4">
          <Field label="Paciente">
            <Select value={pacienteId} onChange={setPacienteId} placeholder="Selecione...">
                {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
            </Select>
          </Field>

          <Field label="Origem da Escala">
            <Select value={origem} onChange={setOrigem}>
                <Select.Option value="plano">Pelo PAD (modalidades)</Select.Option>
                <Select.Option value="alocacoes">Pelas Alocações (profissional × paciente)</Select.Option>
                <Select.Option value="escala_padrao">Pela Escala Padrão do paciente</Select.Option>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              {origem === 'plano'
                ? 'Usa a versão vigente do PAD e gera os atendimentos (slots) das modalidades — sem atribuir profissional. A alocação fica para a coordenação.'
                : origem === 'alocacoes'
                  ? 'Usa as alocações ativas do paciente para definir quem trabalha em cada turno e o valor.'
                  : 'Usa a Escala Padrão configurada do paciente (modo anterior).'}
            </p>
          </Field>

          <Field label="Período">
            <Select value={periodo} onChange={setPeriodo}>
                {Object.entries(PERIODOS).map(([key, lbl]) => <Select.Option key={key} value={key}>{lbl}</Select.Option>)}
            </Select>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Data de Início">
              <DatePicker value={dataInicio} onChange={setDataInicio} className="text-foreground" />
            </Field>
            <Field label="Data de Fim">
              {periodo === 'personalizado' ? (
                <DatePicker value={dataFim} onChange={setDataFim} className="text-foreground" />
              ) : (
                <DatePicker value={calcularDataFim()} disabled className="text-foreground opacity-70" />
              )}
            </Field>
          </div>

          <p className="text-xs text-muted-foreground">
            Dias/turnos fora do padrão contratado pelo paciente não geram registro. Datas que já possuem atendimento lançado são puladas automaticamente (sem duplicar).
          </p>

          {/* GO-LIVE-001 (B4-B-004): os 2 banners abaixo (sucesso/erro) eram
              <div> artesanais duplicando manualmente os tokens
              --ds-semantic-* que já alimentam Alert/Badge — trocados pelo
              Alert do Design System (mesmo componente já usado no domínio
              Documentos). O sub-bloco de conflitos (âmbar, aninhado dentro
              do sucesso) manteve a estrutura de <div> — dois Alert
              empilhados dentro de um Alert duplicaria o filete lateral —
              mas trocou a paleta Tailwind crua pelos tokens semânticos de
              atenção. O sub-bloco de erros já usava `destructive` (token),
              não precisou de alteração. */}
          {resultado && !resultado.erro && (
            <Alert tone="positive" className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 mt-0.5" />
              <div>
                <p><span className="font-medium">{resultado.gerados}</span> atendimento(s) gerado(s) com sucesso.</p>
                <p><span className="font-medium">{resultado.pulados}</span> dia(s) pulado(s) (já existia atendimento ou conflito de cuidadora).</p>
                {resultado.conflitos?.length > 0 && (
                  <div className="mt-2 rounded border bg-ds-badge-attention-bg border-ds-badge-attention-fg/20 p-2">
                    <p className="text-ds-badge-attention-fg font-medium text-xs mb-1">⚠️ {resultado.conflitos.length} conflito(s) de profissional:</p>
                    {resultado.conflitos.slice(0, 5).map((e, i) => <p key={i} className="text-ds-badge-attention-fg text-xs">{e}</p>)}
                    {resultado.conflitos.length > 5 && <p className="text-xs text-muted-foreground">...e mais {resultado.conflitos.length - 5}</p>}
                  </div>
                )}
                {resultado.erros?.length > 0 && (
                  <div className="mt-2 rounded border border-destructive/20 bg-destructive/5 p-2">
                    <p className="text-destructive font-medium text-xs mb-1">❌ {resultado.erros.length} erro(s) de criação:</p>
                    {resultado.erros.slice(0, 5).map((e, i) => <p key={i} className="text-destructive text-xs">{e}</p>)}
                  </div>
                )}
              </div>
            </Alert>
          )}

          {resultado?.erro && (
            <Alert tone="critical" className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5" />
              <p>{resultado.erro}</p>
            </Alert>
          )}
        </div>
    </BaseModal>
  );
};

export default GerarEscalaModal;
