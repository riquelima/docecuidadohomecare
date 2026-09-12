
import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
// 2026-07-30 (Migração DS — domínio Escalas, Etapa 5/7): `Label` legado
// removido — os 9 rótulos deste arquivo são 1 rótulo : 1 controle (nenhum
// é cabeçalho de seção/grupo), convertidos para `Field`. Nenhuma regra de
// cálculo, handler, integração ou estrutura de negócio foi alterada.
import { Button, Field, Select, CurrencyInput, DatePicker } from '@/design-system';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import { useAtendimentos } from '@/hooks/useAtendimentos';
import { acharVinculo, resolverCustoPlantao, custoCuidadora, faturamentoDiarioPaciente } from '@/lib/escalaShared';
import { formatCurrency } from '@/lib/formatters';
// TASK-FIN-006 — migrado do comercialEngine direto (piloto TASK-FIN-002) para o
// financeiroAdapter, única fonte da decisão comercial-vs-legado no projeto.
// Ver uso no efeito de cálculo de faturamento, abaixo.
import { resolverConfiguracaoFinanceira, sobrescreverCamposLegados } from '@/lib/financeiroAdapter';

const AtendimentoFormModal = ({ isOpen, onClose, onSuccess, initialData = null, substituicaoTurno = null, readOnly = false }) => {
  const { saveAtendimento, checkDuplicate } = useAtendimentos();
  
  const [formData, setFormData] = useState({
    data: '',
    paciente_id: '',
    cuidadora_diurno_id: 'none',
    observacoes_diurno: '',
    tipo_diurno: 'titular',
    cuidadora_diurno_titular_id: 'none',
    cuidadora_noturno_id: 'none',
    observacoes_noturno: '',
    tipo_noturno: 'titular',
    cuidadora_noturno_titular_id: 'none',
    valor_pago_diurno: '',
    valor_pago_noturno: ''
  });
  
  const [pacientes, setPacientes] = useState([]);
  const [cuidadoras, setCuidadoras] = useState([]);
  const [vinculos, setVinculos] = useState([]); // profissional_clientes (ativos)
  const [loading, setLoading] = useState(false);
  const [fetchingDeps, setFetchingDeps] = useState(false);

  // Calculated fields
  const [faturamento, setFaturamento] = useState(0);
  const [custoTotal, setCustoTotal] = useState(0);
  const [lucro, setLucro] = useState(0);

  useEffect(() => {
    const fetchDependencies = async () => {
      if (!isOpen) return;
      setFetchingDeps(true);
      try {
        // PERF-031/031b. A0.3: via services
        const [pacientesRes, cuidadorasRes, vinculosRes] = await Promise.all([
          pacientesSvc.listarAtivos({ sort: 'nome' }),
          cuidadorasSvc.listarAtivas({ sort: 'nome' }),
          // Vínculos profissional×paciente. Resiliente: se a coleção ainda não
          // existir (migration não aplicada), segue com lista vazia e o cálculo
          // cai no valor-base do cadastro.
          cuidadorasSvc.listarVinculos({ filter: 'ativo = true' }).catch(() => []),
        ]);
        setPacientes(pacientesRes);
        setCuidadoras(cuidadorasRes);
        setVinculos(vinculosRes);
      } catch (error) {
        console.error('Error fetching dependencies:', error);
        toast.error('Erro ao carregar pacientes e profissionais.');
      } finally {
        setFetchingDeps(false);
      }
    };
    fetchDependencies();
  }, [isOpen]);

  useEffect(() => {
    if (initialData && isOpen) {
      const dateObj = new Date(initialData.data);
      const formattedDate = dateObj.toISOString().split('T')[0];

      const base = {
        data: formattedDate,
        paciente_id: initialData.paciente_id || '',
        cuidadora_diurno_id: initialData.cuidadora_diurno_id || 'none',
        observacoes_diurno: initialData.observacoes_diurno || '',
        tipo_diurno: initialData.tipo_diurno || 'titular',
        cuidadora_diurno_titular_id: initialData.cuidadora_diurno_titular_id || 'none',
        cuidadora_noturno_id: initialData.cuidadora_noturno_id || 'none',
        observacoes_noturno: initialData.observacoes_noturno || '',
        tipo_noturno: initialData.tipo_noturno || 'titular',
        cuidadora_noturno_titular_id: initialData.cuidadora_noturno_titular_id || 'none',
        valor_pago_diurno: initialData.valor_pago_diurno != null ? initialData.valor_pago_diurno.toString() : '',
        valor_pago_noturno: initialData.valor_pago_noturno != null ? initialData.valor_pago_noturno.toString() : ''
      };

      // Modo "Substituir Plantão": pré-marca a cuidadora atual como titular substituída
      // e limpa o campo para que o usuário escolha a substituta.
      // TASK-PAG-001: delega à função oficial (custoCuidadora, de escalaShared/
      // financialEngine) em vez de reimplementar a fórmula localmente.
      const calcCusto = (cuidadora) => {
        if (!cuidadora) return '';
        return custoCuidadora(cuidadora).toString();
      };

      // Substituição: 'diurno', 'noturno' ou 'ambos'
      if ((substituicaoTurno === 'diurno' || substituicaoTurno === 'ambos') && base.cuidadora_diurno_id !== 'none') {
        base.cuidadora_diurno_titular_id = base.cuidadora_diurno_id;
        base.cuidadora_diurno_id = 'none';
        base.tipo_diurno = 'substituicao';
        base.valor_pago_diurno = '';
      }
      if ((substituicaoTurno === 'noturno' || substituicaoTurno === 'ambos') && base.cuidadora_noturno_id !== 'none') {
        base.cuidadora_noturno_titular_id = base.cuidadora_noturno_id;
        base.cuidadora_noturno_id = 'none';
        base.tipo_noturno = 'substituicao';
        base.valor_pago_noturno = '';
      }
      // Preserva o custo do turno que NÃO foi substituído
      if (substituicaoTurno === 'diurno') {
        base.valor_pago_noturno = calcCusto(initialData?.expand?.cuidadora_noturno_id);
      }
      if (substituicaoTurno === 'noturno') {
        base.valor_pago_diurno = calcCusto(initialData?.expand?.cuidadora_diurno_id);
      }

      setFormData(base);
    } else if (!isOpen) {
      setFormData({
        data: new Date().toISOString().split('T')[0],
        paciente_id: '',
        cuidadora_diurno_id: 'none',
        observacoes_diurno: '',
        tipo_diurno: 'titular',
        cuidadora_diurno_titular_id: 'none',
        cuidadora_noturno_id: 'none',
        observacoes_noturno: '',
        tipo_noturno: 'titular',
        cuidadora_noturno_titular_id: 'none',
        valor_pago_diurno: '',
        valor_pago_noturno: ''
      });
    }
  }, [initialData, isOpen, substituicaoTurno]);

  // Recalculate financials when selections change
  //
  // TASK-FIN-006: a origem dos dados comerciais (tipo_cobranca/valor_*) é
  // resolvida integralmente pelo financeiroAdapter — resolverConfiguracaoFinanceira()
  // decide comercial-vs-legado e sobrescreverCamposLegados() aplica o resultado
  // sobre o objeto `paciente` (interpretação de base_calculo/ciclo/valor_fixo,
  // TD-006 e fallback já centralizados lá — nada disso é feito aqui). A FÓRMULA
  // em si (ramificações mensal/quinzenal/semanal/por_plantao/por_hora/diário e
  // as contas de custo por turno) não foi alterada — só QUAIS valores
  // alimentam essas contas mudou (antes: comercialEngine chamado direto aqui;
  // agora: mesma decisão, via financeiroAdapter — TASK-FIN-002 descontinuado).
  useEffect(() => {
    let cancelado = false;

    const recalcular = async () => {
      if (!formData.paciente_id || cuidadoras.length === 0) {
        if (!cancelado) { setFaturamento(0); setCustoTotal(0); setLucro(0); }
        return;
      }

      const paciente = pacientes.find(p => p.id === formData.paciente_id);
      const dataAtend = new Date(formData.data || new Date());

      // ── TASK-FIN-006: origem dos dados comerciais via financeiroAdapter ───
      // pacienteFat começa como o próprio `paciente` (campos legados); só é
      // substituído por sobrescreverCamposLegados() quando há contrato/config
      // comercial utilizável — em qualquer fallback (sem contrato, sem config,
      // config vencida, inconsistência COM003/COM008, TD-006 por_plantao/
      // por_hora/pacote, ou adapter indisponível) ele volta idêntico a
      // `paciente`, preservando o comportamento anterior.
      let pacienteFat = paciente;
      if (paciente?.id) {
        try {
          const resolvido = await resolverConfiguracaoFinanceira(paciente.id, paciente);
          if (!cancelado) {
            pacienteFat = sobrescreverCamposLegados(paciente, resolvido);
            if (resolvido.fallback && resolvido.erro) {
              // Inconsistência comercial (COM003/COM008) ou falha técnica —
              // nunca corrigida automaticamente, só registrada aqui para
              // visibilidade (mesmo tratamento de antes, agora vindo do adapter).
              console.warn(`[TASK-FIN-006] Fallback comercial para paciente ${paciente.id} (${resolvido.status}) — usando campos legados de pacientes.`, resolvido.erro);
            }
          }
        } catch (e) {
          // financeiroAdapter indisponível (rede/PocketBase) — mantém o paciente legado original.
          console.warn('[TASK-FIN-006] financeiroAdapter indisponível — usando campos legados de pacientes.', e);
        }
      }

      if (cancelado) return;

      // TASK-FIN-023 (consolidação de fórmula): antes, este bloco reimplementava
      // manualmente as mesmas ramificações de `faturamentoDiarioPaciente()`
      // (escalaShared.js) mas sem aplicar o arredondamento final da função
      // oficial — risco real de divergência de centavos entre o valor gravado
      // aqui e o valor que qualquer outro fluxo (Escala Padrão, Alocações,
      // Plano Assistencial) produziria para o mesmo paciente/dia. Agora reusa
      // integralmente a função única, mesma entrada (`pacienteFat`, já
      // resolvida pelo financeiroAdapter acima) e mesmo arredondamento.
      const temDiurno = !!(formData.cuidadora_diurno_id && formData.cuidadora_diurno_id !== 'none');
      const temNoturno = !!(formData.cuidadora_noturno_id && formData.cuidadora_noturno_id !== 'none'
        && formData.cuidadora_noturno_id !== formData.cuidadora_diurno_id);
      const is24x24 = !!(formData.cuidadora_diurno_id && formData.cuidadora_diurno_id !== 'none'
        && formData.cuidadora_diurno_id === formData.cuidadora_noturno_id);

      const fat = faturamentoDiarioPaciente(pacienteFat, dataAtend, { temDiurno, temNoturno, is24x24 });

      // Custo do turno: usa o valor do VÍNCULO profissional×paciente; se o
      // vínculo não definir valor, cai no valor-base do cadastro (custoCuidadora).
      // Não faz parte do domínio Comercial (é custo de cuidadora) — inalterado.
      const pacienteId = formData.paciente_id;
      let custo = 0;

      // Turno diurno
      if (substituicaoTurno && formData.cuidadora_diurno_id === 'none') {
        // Sem substituta selecionada no diurno: usa o valor original da titular
        const titularDiurno = initialData?.expand?.cuidadora_diurno_id;
        custo += resolverCustoPlantao({ vinculo: acharVinculo(vinculos, titularDiurno?.id, pacienteId), cuidadora: titularDiurno, turno: 'diurno' });
      } else if (formData.cuidadora_diurno_id !== 'none') {
        if (formData.valor_pago_diurno !== '') {
          custo += parseFloat(formData.valor_pago_diurno.toString().replace(',', '.')) || 0;
        } else {
          const cDiurno = cuidadoras.find(c => c.id === formData.cuidadora_diurno_id);
          custo += resolverCustoPlantao({ vinculo: acharVinculo(vinculos, formData.cuidadora_diurno_id, pacienteId), cuidadora: cDiurno, turno: 'diurno' });
        }
      }

      // Turno noturno
      if (substituicaoTurno && formData.cuidadora_noturno_id === 'none') {
        // Sem substituta selecionada no noturno: usa o valor original da titular
        const titularNoturno = initialData?.expand?.cuidadora_noturno_id;
        custo += resolverCustoPlantao({ vinculo: acharVinculo(vinculos, titularNoturno?.id, pacienteId), cuidadora: titularNoturno, turno: 'noturno' });
      } else if (formData.cuidadora_noturno_id !== 'none') {
        if (formData.valor_pago_noturno !== '') {
          custo += parseFloat(formData.valor_pago_noturno.toString().replace(',', '.')) || 0;
        } else if (formData.cuidadora_noturno_id === formData.cuidadora_diurno_id) {
          // BUG-E2E-016 (CORREÇÃO 09, 18/08/2026): mesma cuidadora no diurno
          // e no noturno (24x24 manual, é o mesmo `is24x24` calculado acima)
          // — já foi paga no bloco "Turno diurno"; somar de novo aqui
          // dobrava o custo (mesmo defeito de escalaEngine/generator.js,
          // corrigido na mesma correção). Só não entra aqui quando há um
          // valor_pago_noturno explícito (acima) — override manual do
          // coordenador é respeitado, não "corrigido" automaticamente.
        } else {
          const cNoturno = cuidadoras.find(c => c.id === formData.cuidadora_noturno_id);
          custo += resolverCustoPlantao({ vinculo: acharVinculo(vinculos, formData.cuidadora_noturno_id, pacienteId), cuidadora: cNoturno, turno: 'noturno' });
        }
      }

      if (!cancelado) {
        setFaturamento(fat);
        setCustoTotal(custo);
        setLucro(fat - custo);
      }
    };

    recalcular();
    return () => { cancelado = true; };
  }, [formData.paciente_id, formData.cuidadora_diurno_id, formData.cuidadora_noturno_id, formData.valor_pago_diurno, formData.valor_pago_noturno, pacientes, cuidadoras, vinculos, substituicaoTurno, initialData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Aplica uma alocação (profissional×paciente×turno) escolhida: coloca o
  // profissional no turno certo. O valor é recalculado automaticamente pelo
  // efeito financeiro (que resolve o custo pelo vínculo).
  const aplicarAlocacao = (vincId) => {
    const v = vinculos.find(x => x.id === vincId);
    if (!v) return;
    setFormData(prev => {
      const next = { ...prev };
      if (v.turno === 'noturno') {
        next.cuidadora_noturno_id = v.profissional_id;
      } else if (v.turno === '24h') {
        next.cuidadora_diurno_id = v.profissional_id;
        next.cuidadora_noturno_id = v.profissional_id;
      } else {
        next.cuidadora_diurno_id = v.profissional_id;
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.data || !formData.paciente_id) {
      toast.error('Data e Paciente são obrigatórios.');
      return;
    }

    setLoading(true);
    try {
      // Check for duplicates if creating new
      if (!initialData) {
        const duplicate = await checkDuplicate(formData.data, formData.paciente_id);
        if (duplicate) {
          toast.error('Já existe um atendimento para este paciente nesta data.');
          setLoading(false);
          return;
        }
      }

      // No modo substituição, se o turno não teve substituta, mantém a cuidadora original e seu custo
      const cuidadoraDiurnoFinal = substituicaoTurno && formData.cuidadora_diurno_id === 'none'
        ? (initialData?.cuidadora_diurno_id || null)
        : (formData.cuidadora_diurno_id === 'none' ? null : formData.cuidadora_diurno_id);

      const cuidadoraNoturnoFinal = substituicaoTurno && formData.cuidadora_noturno_id === 'none'
        ? (initialData?.cuidadora_noturno_id || null)
        : (formData.cuidadora_noturno_id === 'none' ? null : formData.cuidadora_noturno_id);

      // Rastreabilidade: vínculo que originou o valor de cada turno (se houver)
      const vinculoDiurnoId = acharVinculo(vinculos, cuidadoraDiurnoFinal, formData.paciente_id)?.id || null;
      const vinculoNoturnoId = acharVinculo(vinculos, cuidadoraNoturnoFinal, formData.paciente_id)?.id || null;

      const payload = {
        data: formData.data,
        paciente_id: formData.paciente_id,
        // A-5: registra origem apenas na criação; edições não sobrescrevem o valor original
        ...(!initialData && { origem: 'manual' }),
        vinculo_diurno_id: vinculoDiurnoId,
        vinculo_noturno_id: vinculoNoturnoId,
        cuidadora_diurno_id: cuidadoraDiurnoFinal,
        observacoes_diurno: formData.observacoes_diurno,
        tipo_diurno: formData.cuidadora_diurno_id === 'none' ? (initialData?.tipo_diurno || '') : formData.tipo_diurno,
        cuidadora_diurno_titular_id: (formData.tipo_diurno === 'substituicao' && formData.cuidadora_diurno_titular_id !== 'none') ? formData.cuidadora_diurno_titular_id : null,
        cuidadora_noturno_id: cuidadoraNoturnoFinal,
        observacoes_noturno: formData.observacoes_noturno,
        tipo_noturno: formData.cuidadora_noturno_id === 'none' ? (initialData?.tipo_noturno || '') : formData.tipo_noturno,
        cuidadora_noturno_titular_id: (formData.tipo_noturno === 'substituicao' && formData.cuidadora_noturno_titular_id !== 'none') ? formData.cuidadora_noturno_titular_id : null,
        valor_pago_diurno: formData.valor_pago_diurno !== '' ? parseFloat(formData.valor_pago_diurno.toString().replace(',', '.')) : null,
        valor_pago_noturno: formData.valor_pago_noturno !== '' ? parseFloat(formData.valor_pago_noturno.toString().replace(',', '.')) : null,
        faturamento,
        custo_total: custoTotal,
        lucro
      };

      await saveAtendimento(payload, initialData?.id);
      toast.success(initialData ? 'Atendimento atualizado!' : 'Atendimento criado!');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.message || 'Erro ao salvar atendimento.');
    } finally {
      setLoading(false);
    }
  };

  

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={readOnly
        ? `Visualizar — ${pacientes.find(p => p.id === formData.paciente_id)?.nome || 'Atendimento'}`
        : (substituicaoTurno ? '🔄 Substituir Profissional(is)' : (initialData ? 'Editar Atendimento' : 'Adicionar Atendimento'))}
      size="md"
      loading={loading}
      footer={readOnly ? (
        <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
      ) : (
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-atendimento" disabled={loading || fetchingDeps}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar Atendimento
          </Button>
        </>
      )}
    >
        {fetchingDeps ? (
          <div className="flex justify-center py-8"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : (
          <form id="form-atendimento" onSubmit={handleSubmit} className="space-y-4">
          <fieldset disabled={readOnly} className={readOnly ? 'contents [&_*]:!cursor-default' : 'contents'}>

            {/* Data e Paciente */}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Data *" htmlFor="data">
                <DatePicker id="data" name="data" value={formData.data} onChange={(value) => handleChange({ target: { name: 'data', value } })} />
              </Field>
              <Field label="Paciente *">
                <Select value={formData.paciente_id} onChange={(val) => handleSelectChange('paciente_id', val)} placeholder="Selecione...">
                  {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
                </Select>
              </Field>
            </div>

            {/* Alocações deste paciente — escolher preenche turno + profissional + valor */}
            {!substituicaoTurno && formData.paciente_id && (() => {
              const alocacoesPaciente = vinculos.filter(v => v.paciente_id === formData.paciente_id);
              if (alocacoesPaciente.length === 0) return null;
              return (
                <Field label="Alocação (preenche turno, profissional e valor)" className="rounded-lg border border-dashed border-primary/30 bg-primary/5 p-2.5">
                  <Select value="" onChange={aplicarAlocacao} placeholder="Escolher alocação...">

                      {alocacoesPaciente.map(v => {
                        const nome = cuidadoras.find(c => c.id === v.profissional_id)?.nome || 'Profissional';
                        const turnoLbl = v.turno === 'noturno' ? 'Noturno' : v.turno === '24h' ? '24h' : 'Diurno';
                        const valor = v.valor_plantao ?? v.valor_diurno ?? v.valor_noturno;
                        return (
                          <Select.Option key={v.id} value={v.id}>
                            {nome} · {turnoLbl}{v.escala ? ` · ${v.escala}` : ''}{valor != null ? ` · ${formatCurrency(valor)}` : ''}
                          </Select.Option>
                        );
                      })}
                  </Select>
                </Field>
              );
            })()}

            {/* Turnos — layout lado a lado no modo substituição */}
            <div className={substituicaoTurno ? 'grid grid-cols-2 gap-3' : 'space-y-3'}>

              {/* TURNO DIURNO */}
              <div className="rounded-xl border bg-amber-50/50 dark:bg-amber-500/5 border-amber-200 dark:border-amber-500/20 p-3 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-base">☀️</span>
                  <span className="font-semibold text-sm text-amber-800 dark:text-amber-400">Diurno</span>
                </div>

                {/* Titular original */}
                {substituicaoTurno && formData.cuidadora_diurno_titular_id !== 'none' && (() => {
                  const titular = cuidadoras.find(c => c.id === formData.cuidadora_diurno_titular_id);
                  const custo = titular ? custoCuidadora(titular) : 0;
                  return (
                    <div className="rounded-lg bg-white dark:bg-card border border-amber-200 dark:border-amber-500/30 px-3 py-2">
                      <p className="text-xs text-muted-foreground mb-0.5">Titular</p>
                      <p className="text-sm font-semibold text-foreground">{titular?.nome || '-'}</p>
                      <p className="text-xs text-muted-foreground">Custo cadastrado: <span className="font-medium text-destructive">{formatCurrency(custo)}</span></p>
                    </div>
                  );
                })()}

                {/* Seleção substituta ou cuidadora normal */}
                <Field label={substituicaoTurno ? 'Substituta' : 'Profissional'}>
                  <Select value={formData.cuidadora_diurno_id} onChange={(val) => handleSelectChange('cuidadora_diurno_id', val)} placeholder="Nenhuma">
                      <Select.Option value="none">Nenhuma</Select.Option>
                      {cuidadoras.map(c => <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>)}
                  </Select>
                </Field>

                {/* Info e valor forçado da substituta */}
                {formData.cuidadora_diurno_id !== 'none' && (() => {
                  const subst = cuidadoras.find(c => c.id === formData.cuidadora_diurno_id);
                  const custoSubst = resolverCustoPlantao({ vinculo: acharVinculo(vinculos, formData.cuidadora_diurno_id, formData.paciente_id), cuidadora: subst, turno: 'diurno' });
                  return (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">Valor padrão: <span className="font-medium text-foreground">{formatCurrency(custoSubst)}</span></p>
                      <Field label="Forçar Valor (opcional)">
                        <CurrencyInput name="valor_pago_diurno"  value={formData.valor_pago_diurno} onChange={handleChange} placeholder={formatCurrency(custoSubst)} />
                      </Field>
                    </div>
                  );
                })()}

                {!substituicaoTurno && (
                  <Field label="Observações">
                    <Textarea name="observacoes_diurno" value={formData.observacoes_diurno} onChange={handleChange} placeholder="Opcional..." maxLength={500} className="h-16 text-sm" />
                  </Field>
                )}
              </div>

              {/* TURNO NOTURNO */}
              <div className="rounded-xl border bg-blue-50/50 dark:bg-blue-500/5 border-blue-200 dark:border-blue-500/20 p-3 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-base">🌙</span>
                  <span className="font-semibold text-sm text-blue-800 dark:text-blue-400">Noturno</span>
                </div>

                {/* Titular original */}
                {substituicaoTurno && formData.cuidadora_noturno_titular_id !== 'none' && (() => {
                  const titular = cuidadoras.find(c => c.id === formData.cuidadora_noturno_titular_id);
                  const custo = titular ? custoCuidadora(titular) : 0;
                  return (
                    <div className="rounded-lg bg-white dark:bg-card border border-blue-200 dark:border-blue-500/30 px-3 py-2">
                      <p className="text-xs text-muted-foreground mb-0.5">Titular</p>
                      <p className="text-sm font-semibold text-foreground">{titular?.nome || '-'}</p>
                      <p className="text-xs text-muted-foreground">Custo cadastrado: <span className="font-medium text-destructive">{formatCurrency(custo)}</span></p>
                    </div>
                  );
                })()}

                {/* Seleção substituta ou cuidadora normal */}
                <Field label={substituicaoTurno ? 'Substituta' : 'Profissional'}>
                  <Select value={formData.cuidadora_noturno_id} onChange={(val) => handleSelectChange('cuidadora_noturno_id', val)} placeholder="Nenhuma">
                      <Select.Option value="none">Nenhuma</Select.Option>
                      {cuidadoras.map(c => <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>)}
                  </Select>
                </Field>

                {/* Info e valor forçado da substituta */}
                {formData.cuidadora_noturno_id !== 'none' && (() => {
                  const subst = cuidadoras.find(c => c.id === formData.cuidadora_noturno_id);
                  const custoSubst = resolverCustoPlantao({ vinculo: acharVinculo(vinculos, formData.cuidadora_noturno_id, formData.paciente_id), cuidadora: subst, turno: 'noturno' });
                  return (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">Valor padrão: <span className="font-medium text-foreground">{formatCurrency(custoSubst)}</span></p>
                      <Field label="Forçar Valor (opcional)">
                        <CurrencyInput name="valor_pago_noturno"  value={formData.valor_pago_noturno} onChange={handleChange} placeholder={formatCurrency(custoSubst)} />
                      </Field>
                    </div>
                  );
                })()}

                {!substituicaoTurno && (
                  <Field label="Observações">
                    <Textarea name="observacoes_noturno" value={formData.observacoes_noturno} onChange={handleChange} placeholder="Opcional..." maxLength={500} className="h-16 text-sm" />
                  </Field>
                )}
              </div>
            </div>

            {/* Resumo financeiro */}
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-card border p-3">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-0.5">Faturamento</p>
                <p className="font-bold text-sm text-foreground">{formatCurrency(faturamento)}</p>
              </div>
              <div className="text-center border-x">
                <p className="text-xs text-muted-foreground mb-0.5">Custo</p>
                <p className="font-bold text-sm text-destructive">{formatCurrency(custoTotal)}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-0.5">Lucro</p>
                <p className={`font-bold text-sm ${lucro >= 0 ? 'text-positive' : 'text-destructive'}`}>{formatCurrency(lucro)}</p>
              </div>
            </div>
          </fieldset>
          </form>
        )}
    </BaseModal>
  );
};

export default AtendimentoFormModal;
