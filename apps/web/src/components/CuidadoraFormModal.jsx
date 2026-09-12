
import React, { useState, useEffect, useCallback, useRef } from 'react';
import BaseModal from '@/components/BaseModal';
import { Input } from '@/components/ui/input';
// 2026-07-30 (Frente 7 — domínio Profissionais / ADR-DS-011): `Label`
// legado removido — todos os 43 rótulos deste arquivo são 1 rótulo : 1
// controle (nenhum é cabeçalho de seção/grupo), então migram para `Field`
// sem exceção. `CuidadoraFormModal.jsx` não está na lista fechada de 7
// arquivos da ADR-DS-011, logo `BaseModal` aqui usa `Field`, não `ModalField`.
// UI Polish Program — Fase 1, Wave 1.2 (2026-07-30, A2): `<input type="checkbox">`
// nativo substituído por `Checkbox` oficial do Design System.
import { Badge, Button, Checkbox, Counter, Field, Select, Skeleton, CurrencyInput, DatePicker } from '@/design-system';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Plus, Pencil, Trash2, UserRound, FolderOpen, DollarSign, Banknote } from 'lucide-react';
import { toast } from 'sonner';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import { BASE_CALCULO_PAG, CICLO_PAG } from '@/lib/configFinanceiraShared';
import { formatNome, formatTelefone, formatCPF, formatEndereco, formatCEP, formatUF } from '@/lib/inputFormatters';
import { buscarCEP } from '@/lib/cepLookup';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import { CLASSIFICACAO_ESCALA_OPTIONS, custoCuidadora } from '@/lib/escalaShared';
import { formatCurrency } from '@/lib/formatters';
import { calcularIdade, paraCampoData } from '@/lib/dateUtils';

// Sugestão automática de classificação ao escolher a profissão — só para os
// casos inequívocos. 'cuidador' fica em branco (depende do turno real que a
// coordenação define, não dá pra adivinhar pela profissão).
const SUGESTAO_CLASSIFICACAO_POR_PROFISSAO = {
  tecnico_enfermagem: 'Técnico de Enfermagem',
  enfermeiro: 'Enfermeiro',
  fisioterapeuta: 'Fisioterapeuta',
  nutricionista: 'Nutricionista',
};

// Mapeia profissão → conselho de classe correspondente. null = sem conselho aplicável.
const PROFISSOES = {
  cuidador:               { label: 'Cuidador(a)',                conselho: null },
  auxiliar_enfermagem:    { label: 'Auxiliar de Enfermagem',      conselho: 'COREN' },
  tecnico_enfermagem:     { label: 'Técnico(a) de Enfermagem',    conselho: 'COREN' },
  enfermeiro:             { label: 'Enfermeiro(a)',               conselho: 'COREN' },
  medico:                 { label: 'Médico(a)',                  conselho: 'CRM' },
  fisioterapeuta:         { label: 'Fisioterapeuta',              conselho: 'CREFITO' },
  nutricionista:          { label: 'Nutricionista',               conselho: 'CRN' },
};

const STATUS_PROFISSIONAL = {
  ativo:     'Ativo',
  inativo:   'Inativo',
  bloqueado: 'Bloqueado',
  ferias:    'Férias',
  afastado:  'Afastado',
};

const TIPOS_CONTRATO = ['CLT', 'Autônomo', 'PJ', 'Cooperado', 'Freelancer'];

const DISPONIBILIDADE_OPCOES = {
  disponivel:    'Disponível',
  parcial:       'Parcialmente Disponível',
  indisponivel:  'Sem Disponibilidade',
};

const ESPECIALIDADES = [
  'Geriatria', 'Home Care', 'UTI', 'Pediatria', 'Oncologia',
  'Cuidados Paliativos', 'Pós-operatório', 'Neurologia', 'Cardiologia', 'Outra',
];

// ─── Mini modal de vínculo profissional × paciente ───────────────────────────
// Cada vínculo guarda os valores que ESTE profissional cobra para UM paciente.
// É aqui que se resolve "Maria atende João por R$180 e Ana por R$220" sem
// duplicar o cadastro da Maria.
const VinculoModal = ({ isOpen, onClose, onSuccess, initialData, cuidadoraId, pacientes }) => {
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    paciente_id: '', turno: 'diurno', escala: '', tipo_atendimento: '',
    valor_plantao: '', valor_diurno: '', valor_noturno: '',
    percentual_encargos: '', tipo_pagamento: 'por_plantao', data_inicio: '', data_fim: '', ativo: true, observacoes: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    setForm(initialData ? {
      paciente_id: initialData.paciente_id || '',
      turno: initialData.turno || 'diurno',
      escala: initialData.escala || '',
      tipo_atendimento: initialData.tipo_atendimento || '',
      valor_plantao: initialData.valor_plantao != null ? String(initialData.valor_plantao) : '',
      valor_diurno: initialData.valor_diurno != null ? String(initialData.valor_diurno) : '',
      valor_noturno: initialData.valor_noturno != null ? String(initialData.valor_noturno) : '',
      percentual_encargos: initialData.percentual_encargos != null ? String(initialData.percentual_encargos) : '',
      tipo_pagamento: initialData.tipo_pagamento || 'por_plantao',
      data_inicio: initialData.data_inicio ? String(initialData.data_inicio).slice(0, 10) : '',
      data_fim: initialData.data_fim ? String(initialData.data_fim).slice(0, 10) : '',
      ativo: initialData.ativo !== false,
      observacoes: initialData.observacoes || '',
    } : {
      paciente_id: '', turno: 'diurno', escala: '', tipo_atendimento: '',
      valor_plantao: '', valor_diurno: '', valor_noturno: '',
      percentual_encargos: '', tipo_pagamento: 'por_plantao', data_inicio: '', data_fim: '', ativo: true, observacoes: '',
    });
  }, [isOpen, initialData]);

  const num = (v) => (v === '' || v == null) ? null : parseFloat(String(v).replace(',', '.'));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.paciente_id) { toast.error('Selecione o paciente.'); return; }
    if (!form.valor_plantao && !form.valor_diurno && !form.valor_noturno) {
      toast.error('Informe ao menos um valor (plantão, diurno ou noturno).'); return;
    }
    setLoading(true);
    try {
      const payload = {
        profissional_id: cuidadoraId,
        paciente_id: form.paciente_id,
        turno: form.turno || '',
        escala: form.escala || '',
        tipo_atendimento: form.tipo_atendimento || '',
        valor_plantao: num(form.valor_plantao),
        valor_diurno: num(form.valor_diurno),
        valor_noturno: num(form.valor_noturno),
        percentual_encargos: num(form.percentual_encargos) || 0,
        tipo_pagamento: form.tipo_pagamento || '',
        data_inicio: form.data_inicio || null,
        data_fim: form.data_fim || null,
        ativo: form.ativo,
        observacoes: form.observacoes || '',
      };
      // A0.3: via service
      if (initialData?.id) await cuidadorasSvc.atualizarVinculo(initialData.id, payload);
      else await cuidadorasSvc.criarVinculo(payload);
      toast.success(initialData ? 'Vínculo atualizado!' : 'Vínculo adicionado!');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(getPbErrorMessage(err, 'Erro ao salvar vínculo.'));
    } finally { setLoading(false); }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Editar Alocação' : 'Nova Alocação'}
      size="sm"
      loading={loading}
      footer={(
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-cuidadora-vinculo" disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salvar</Button>
        </>
      )}
    >
        <form id="form-cuidadora-vinculo" onSubmit={handleSubmit} className="space-y-3">
          <Field label="Paciente" required>
            <Select value={form.paciente_id} onChange={v => setForm(p => ({ ...p, paciente_id: v }))} placeholder="Selecione...">
              {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
            </Select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Turno" required>
              <Select value={form.turno} onChange={v => setForm(p => ({ ...p, turno: v }))} placeholder="Selecione...">
                  <Select.Option value="diurno">Diurno</Select.Option>
                  <Select.Option value="noturno">Noturno</Select.Option>
                  <Select.Option value="24h">24h</Select.Option>
              </Select>
            </Field>
            <Field label="Escala">
              <Input value={form.escala} onChange={e => setForm(p => ({ ...p, escala: e.target.value }))} placeholder="Ex: 12x36" />
            </Field>
          </div>

          <Field label="Tipo de Atendimento">
            <Input value={form.tipo_atendimento} onChange={e => setForm(p => ({ ...p, tipo_atendimento: e.target.value }))} placeholder="Ex: Home Care, Acompanhante..." />
          </Field>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Valor Plantão">
              <CurrencyInput name="valor_plantao" value={form.valor_plantao} onChange={e => setForm(p => ({ ...p, valor_plantao: e.target.value }))} placeholder="0,00" />
            </Field>
            <Field label="Valor Diurno">
              <CurrencyInput name="valor_diurno" value={form.valor_diurno} onChange={e => setForm(p => ({ ...p, valor_diurno: e.target.value }))} placeholder="0,00" />
            </Field>
            <Field label="Valor Noturno">
              <CurrencyInput name="valor_noturno" value={form.valor_noturno} onChange={e => setForm(p => ({ ...p, valor_noturno: e.target.value }))} placeholder="0,00" />
            </Field>
          </div>
          <p className="text-[11px] text-muted-foreground">Se diurno/noturno ficarem vazios, usa-se o Valor Plantão para ambos os turnos.</p>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Encargos (%)">
              <CurrencyInput name="percentual_encargos" value={form.percentual_encargos} onChange={e => setForm(p => ({ ...p, percentual_encargos: e.target.value }))} placeholder="0,00" />
            </Field>
            <Field label="Tipo de Pagamento">
              <Select value={form.tipo_pagamento} onChange={v => setForm(p => ({ ...p, tipo_pagamento: v }))} placeholder="Selecione...">
                  <Select.Option value="por_plantao">Por plantão</Select.Option>
                  <Select.Option value="diaria">Diária</Select.Option>
                  <Select.Option value="mensal">Mensal</Select.Option>
                  <Select.Option value="hora">Por hora</Select.Option>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Início">
              <DatePicker value={form.data_inicio} onChange={value => setForm(p => ({ ...p, data_inicio: value }))} />
            </Field>
            <Field label="Fim" optional>
              <DatePicker value={form.data_fim} onChange={value => setForm(p => ({ ...p, data_fim: value }))} />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={form.ativo} onCheckedChange={(checked) => setForm(p => ({ ...p, ativo: checked }))} />
            Vínculo ativo
          </label>

          <Field label="Observações">
            <Textarea value={form.observacoes} onChange={e => setForm(p => ({ ...p, observacoes: e.target.value }))} className="h-16 text-sm" />
          </Field>

        </form>
    </BaseModal>
  );
};

// ─── CuidadoraFormModal principal ─────────────────────────────────────────────
const CuidadoraFormModal = ({ isOpen, onClose, onSuccess, initialData = null, readOnly = false }) => {
  const [aba, setAba] = useState('cadastro');
  const [loading, setLoading] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [especialidadeOutra, setEspecialidadeOutra] = useState(false);
  const cepRequestRef = useRef(0);
  const cepDebounceRef = useRef(null);
  const [formData, setFormData] = useState({
    nome: '', tipo_contrato: '', valor_plantao: '', percentual_encargos: '',
    status: 'ativo', observacoes: '',
    contato: '', cpf: '', sexo: '', data_nascimento: '', escolaridade: '', profissao: '', tipo_conselho: '', numero_conselho: '',
    classificacao_escala: '',
    especialidade: '', disponibilidade: 'disponivel',
    cep: '', endereco: '', numero: '', complemento: '', cidade: '', uf: ''
  });
  // Idade calculada automaticamente a partir da Data de Nascimento — mesma
  // função pura (calcularIdade, dateUtils.js) já usada em PacienteFormModal.jsx,
  // reaproveitada aqui (não duplicada) para o campo novo de Profissionais.
  const idade = calcularIdade(formData.data_nascimento);

  // Vínculos (profissional × paciente)
  const [vinculos, setVinculos] = useState([]);
  const [vinculosLoading, setVinculosLoading] = useState(false);
  const [pacientesVinc, setPacientesVinc] = useState([]);
  const [vincModal, setVincModal] = useState(false);
  const [selectedVinc, setSelectedVinc] = useState(null);
  const [deleteVincModal, setDeleteVincModal] = useState(false);
  const [deleteVincLoading, setDeleteVincLoading] = useState(false);

  // Configuração de Pagamento (config_pagamento) — uma regra ativa por profissional
  const PAG_VAZIO = {
    base_calculo: 'valor_fixo', ciclo: 'mensal', gatilho_data: 'dia_do_mes',
    dia_do_mes: '', dia_da_semana: 'seg', nesimo_dia_util: '',
    forma_calculo: 'valor_fixo', valor_fixo: '', considera_feriado: false,
    ativo: true, observacoes: '',
  };
  const [pagConfig, setPagConfig] = useState(PAG_VAZIO);
  const [pagConfigId, setPagConfigId] = useState(null);
  const [pagLoading, setPagLoading] = useState(false);
  const [pagSaving, setPagSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAba('cadastro');
      if (initialData) {
        const especialidadeSalva = initialData.especialidade || '';
        const ehPredefinida = ESPECIALIDADES.slice(0, -1).includes(especialidadeSalva);
        setEspecialidadeOutra(!!especialidadeSalva && !ehPredefinida);
        setFormData({
          nome: initialData.nome || '',
          tipo_contrato: initialData.tipo_contrato === 'Autônoma' ? 'Autônomo' : (initialData.tipo_contrato || ''),
          valor_plantao: initialData.valor_plantao?.toString() || initialData.valor_diario?.toString() || '',
          percentual_encargos: initialData.percentual_encargos?.toString() || '',
          status: initialData.status || 'ativo',
          observacoes: initialData.observacoes || '',
          contato: initialData.contato || '',
          cpf: initialData.cpf || '',
          sexo: initialData.sexo || '',
          data_nascimento: paraCampoData(initialData.data_nascimento),
          escolaridade: initialData.escolaridade || '',
          profissao: initialData.profissao || 'cuidador',
          tipo_conselho: initialData.tipo_conselho || PROFISSOES[initialData.profissao]?.conselho || '',
          numero_conselho: initialData.numero_conselho || '',
          classificacao_escala: initialData.classificacao_escala || '',
          especialidade: initialData.especialidade || '',
          disponibilidade: initialData.disponibilidade || 'disponivel',
          cep: initialData.cep || '',
          endereco: initialData.endereco || '',
          numero: initialData.numero || '',
          complemento: initialData.complemento || '',
          cidade: initialData.cidade || '',
          uf: initialData.uf || '',
        });
      } else {
        setEspecialidadeOutra(false);
        setFormData({
          nome: '', tipo_contrato: '', valor_plantao: '', percentual_encargos: '',
          status: 'ativo', observacoes: '',
          contato: '', cpf: '', sexo: '', data_nascimento: '', escolaridade: '', profissao: '', tipo_conselho: '', numero_conselho: '',
          classificacao_escala: '',
          especialidade: '', disponibilidade: 'disponivel',
          cep: '', endereco: '', numero: '', complemento: '', cidade: '', uf: ''
        });
      }
    }
  }, [isOpen, initialData]);

  const loadVinculos = useCallback(async () => {
    if (!initialData?.id) return;
    setVinculosLoading(true);
    try {
      // PERF-034/034b. A0.3: via services
      const [vincRes, pacRes] = await Promise.all([
        cuidadorasSvc.listarVinculos({
          filter: `profissional_id = "${initialData.id}"`,
          expand: 'paciente_id',
          sort: '-ativo,paciente_id.nome',
        }),
        pacientesSvc.listarAtivos({ sort: 'nome' }),
      ]);
      setVinculos(vincRes);
      setPacientesVinc(pacRes);
    } catch (e) {
      toast.error('Erro ao carregar vínculos. Verifique se as migrations do PocketBase foram aplicadas.');
    } finally { setVinculosLoading(false); }
  }, [initialData?.id]);

  useEffect(() => {
    if (aba === 'vinculos' && initialData?.id) loadVinculos();
  }, [aba, loadVinculos]);

  const loadConfigPag = useCallback(async () => {
    if (!initialData?.id) return;
    setPagLoading(true);
    try {
      // A0.3: via service — listaLimitada(limit=1) retorna array direto
      const res = await cuidadorasSvc.listarConfigPagamento({
        filter: `profissional_id = "${initialData.id}" && ativo = true`,
        sort: '-created',
      });
      if (res.length) {
        const c = res[0];
        setPagConfigId(c.id);
        setPagConfig({
          base_calculo: c.base_calculo || 'valor_fixo',
          ciclo: c.ciclo || 'mensal',
          gatilho_data: c.gatilho_data || 'dia_do_mes',
          dia_do_mes: c.dia_do_mes != null ? String(c.dia_do_mes) : '',
          dia_da_semana: c.dia_da_semana || 'seg',
          nesimo_dia_util: c.nesimo_dia_util != null ? String(c.nesimo_dia_util) : '',
          forma_calculo: c.forma_calculo || 'valor_fixo',
          valor_fixo: c.valor_fixo != null ? String(c.valor_fixo) : '',
          considera_feriado: !!c.considera_feriado,
          ativo: c.ativo !== false,
          observacoes: c.observacoes || '',
        });
      } else {
        setPagConfigId(null);
        setPagConfig(PAG_VAZIO);
      }
    } catch (e) {
      toast.error('Erro ao carregar pagamento. Verifique se as migrations foram aplicadas.');
    } finally { setPagLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialData?.id]);

  useEffect(() => {
    if (aba === 'pagamento' && initialData?.id) loadConfigPag();
  }, [aba, loadConfigPag]);

  const savePagamento = async () => {
    if (!initialData?.id) return;
    setPagSaving(true);
    try {
      const num = (v) => (v === '' || v == null) ? null : parseFloat(String(v).replace(',', '.'));
      const payload = {
        profissional_id: initialData.id,
        base_calculo: pagConfig.base_calculo,
        ciclo: pagConfig.ciclo,
        gatilho_data: pagConfig.gatilho_data,
        dia_do_mes: pagConfig.gatilho_data === 'dia_do_mes' ? num(pagConfig.dia_do_mes) : null,
        dia_da_semana: pagConfig.gatilho_data === 'dia_da_semana' ? pagConfig.dia_da_semana : '',
        nesimo_dia_util: pagConfig.gatilho_data === 'nesimo_dia_util' ? num(pagConfig.nesimo_dia_util) : null,
        forma_calculo: pagConfig.forma_calculo,
        valor_fixo: pagConfig.base_calculo === 'valor_fixo' ? num(pagConfig.valor_fixo) : null,
        considera_feriado: pagConfig.considera_feriado,
        ativo: pagConfig.ativo,
        observacoes: pagConfig.observacoes || '',
        origem: 'manual',
      };
      // A0.3: via service
      if (pagConfigId) {
        await cuidadorasSvc.atualizarConfigPagamento(pagConfigId, payload);
      } else {
        payload.vigencia_inicio = new Date().toISOString().slice(0, 10);
        const novo = await cuidadorasSvc.criarConfigPagamento(payload);
        setPagConfigId(novo.id);
      }
      toast.success('Configuração de pagamento salva!');
    } catch (err) {
      toast.error(getPbErrorMessage(err, 'Erro ao salvar configuração de pagamento.'));
    } finally { setPagSaving(false); }
  };

  // Limpa o debounce de CEP pendente ao desmontar ou fechar o modal,
  // evitando updates de estado após o componente já não estar mais ativo
  useEffect(() => {
    return () => {
      if (cepDebounceRef.current) clearTimeout(cepDebounceRef.current);
    };
  }, []);

  const FORMATTERS_MAP = {
    nome: formatNome, contato: formatTelefone, cpf: formatCPF, endereco: formatEndereco,
    cep: formatCEP, uf: formatUF, cidade: formatNome,
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const formatter = FORMATTERS_MAP[name];
    const formatted = formatter ? formatter(value) : value;
    setFormData(prev => ({ ...prev, [name]: formatted }));

    // Busca automática de endereço quando o CEP estiver completo (com debounce e
    // descarte de respostas obsoletas para evitar condição de corrida ao digitar rápido)
    if (name === 'cep') {
      const digits = formatted.replace(/\D/g, '');
      if (cepDebounceRef.current) clearTimeout(cepDebounceRef.current);

      if (digits.length === 8) {
        const requestId = ++cepRequestRef.current;
        cepDebounceRef.current = setTimeout(() => {
          setCepLoading(true);
          buscarCEP(formatted)
            .then(result => {
              if (cepRequestRef.current !== requestId) return; // resposta obsoleta, ignora
              if (result) {
                setFormData(prev => ({
                  ...prev,
                  endereco: result.endereco || prev.endereco,
                  cidade: result.cidade || prev.cidade,
                  uf: result.uf || prev.uf,
                }));
              } else {
                toast.error('CEP não encontrado.');
              }
            })
            .catch(() => {
              if (cepRequestRef.current !== requestId) return;
              toast.error('Não foi possível buscar o CEP agora. Preencha o endereço manualmente.');
            })
            .finally(() => {
              if (cepRequestRef.current === requestId) setCepLoading(false);
            });
        }, 400);
      } else {
        setCepLoading(false);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nome.trim() || !formData.tipo_contrato || !formData.valor_plantao || !formData.profissao) {
      toast.error('Preencha todos os campos obrigatórios.');
      return;
    }
    const payload = {
      ...formData,
      valor_plantao: parseFloat(String(formData.valor_plantao).replace(',', '.')),
      percentual_encargos: formData.percentual_encargos ? parseFloat(String(formData.percentual_encargos).replace(',', '.')) : 0,
      // Mantém valor_diario espelhado por compatibilidade com cálculos existentes na Escala
      valor_diario: parseFloat(String(formData.valor_plantao).replace(',', '.')),
    };
    setLoading(true);
    try {
      // A0.3: via service
      if (initialData?.id) {
        await cuidadorasSvc.atualizar(initialData.id, payload);
        toast.success('Profissional atualizado(a)!');
      } else {
        await cuidadorasSvc.criar(payload);
        toast.success('Profissional cadastrado(a)!');
      }
      onSuccess();
      onClose();
    } catch (err) {
      console.error('Erro ao salvar profissional:', err);
      toast.error(getPbErrorMessage(err, 'Erro ao salvar profissional.'));
    }
    finally { setLoading(false); }
  };

  const confirmDeleteVinc = async () => {
    if (!selectedVinc) return;
    setDeleteVincLoading(true);
    try {
      await cuidadorasSvc.deletarVinculo(selectedVinc.id); // A0.3: via service
      toast.success('Vínculo excluído.');
      setDeleteVincModal(false);
      loadVinculos();
    } catch { toast.error('Erro ao excluir vínculo.'); }
    finally { setDeleteVincLoading(false); }
  };

  const fmtBRL = formatCurrency; // P4: alias → @/lib/formatters

  // TASK-PAG-001: delega à função oficial (custoCuidadora) — só converte os
  // campos do form (string, decimal com vírgula) para número antes de chamar.
  const custoEfetivo = custoCuidadora({
    valor_plantao:       parseFloat(String(formData.valor_plantao).replace(',', '.')) || 0,
    percentual_encargos: parseFloat(String(formData.percentual_encargos).replace(',', '.')) || 0,
  });

  const tabsExtra = initialData?.id && (
    <div className="flex rounded-lg border overflow-hidden w-fit">
      <button onClick={() => setAba('cadastro')}
        className={`flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium transition-colors ${aba==='cadastro'?'bg-primary text-primary-foreground':'bg-card text-muted-foreground hover:bg-muted'}`}>
        <UserRound className="h-3.5 w-3.5" /> Cadastro
      </button>
      <button onClick={() => setAba('vinculos')}
        className={`flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium transition-colors ${aba==='vinculos'?'bg-primary text-primary-foreground':'bg-card text-muted-foreground hover:bg-muted'}`}>
        <DollarSign className="h-3.5 w-3.5" /> Alocações {vinculos.length > 0 && <Counter value={vinculos.length} tone="neutral" className="ml-1 rounded-full border-0 bg-white/20 text-[10px] px-1.5 py-0.5 text-current shadow-none hover:bg-white/20" />}
      </button>
      <button onClick={() => setAba('pagamento')}
        className={`flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium transition-colors ${aba==='pagamento'?'bg-primary text-primary-foreground':'bg-card text-muted-foreground hover:bg-muted'}`}>
        <Banknote className="h-3.5 w-3.5" /> Pagamento
      </button>
    </div>
  );

  // Footer varia por aba — BaseModal aceita um `footer` custom por render.
  let footerContent;
  if (readOnly) {
    footerContent = <Button variant="outline" onClick={onClose}>Fechar</Button>;
  } else if (aba === 'cadastro') {
    footerContent = (
      <>
        <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
        <Button variant="primary" type="submit" form="form-cuidadora-cadastro" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {initialData ? 'Salvar Alterações' : 'Cadastrar'}
        </Button>
      </>
    );
  } else if (aba === 'pagamento') {
    footerContent = (
      <>
        <Button variant="outline" onClick={onClose} disabled={pagSaving}>Fechar</Button>
        <Button variant="primary" onClick={savePagamento} disabled={pagSaving || pagLoading}>{pagSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salvar Pagamento</Button>
      </>
    );
  } else {
    footerContent = <Button variant="outline" onClick={onClose}>Fechar</Button>;
  }

  return (
    <>
      <BaseModal
        isOpen={isOpen}
        onClose={onClose}
        title={(
          <span className="flex items-center gap-2">
            {aba === 'cadastro' ? <UserRound className="h-5 w-5" /> : <FolderOpen className="h-5 w-5" />}
            {readOnly ? `Visualizar — ${initialData?.nome || ''}` : (initialData ? 'Editar Profissional' : 'Novo Profissional')}
          </span>
        )}
        headerExtra={tabsExtra}
        size="lg"
        footer={footerContent}
      >
        {/* readOnly (modo "Visualizar", 2026-07-12): mesma técnica do
            PacienteFormModal — <fieldset disabled> desabilita de uma vez
            todos os campos/botões das 3 abas (cadastro/vínculos/pagamento —
            aba "Documentos" removida, Consolidação Documentos/Anexos,
            2026-07-23: gestão documental de Profissionais passou a viver
            exclusivamente no módulo Documentos, /documentos-central/anexos)
            sem precisar tocar em cada um. As abas em si
            (tabsExtra, no header) ficam FORA deste fieldset — continuam
            clicáveis, então dá pra navegar e visualizar cada seção. Cursor
            "not-allowed" nativo de campo desabilitado suprimido só aqui
            (!cursor-default) — deixava o hover pesado/carregado em modo
            Visualizar; edição normal mantém o cursor padrão. */}
        <fieldset disabled={readOnly} className={readOnly ? 'contents [&_*]:!cursor-default' : 'contents'}>
          {/* Aba Cadastro */}
          {aba === 'cadastro' && (
            <form id="form-cuidadora-cadastro" onSubmit={handleSubmit} className="space-y-4">

              {/* ── Dados Pessoais ── */}
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Dados Pessoais</p>

                <Field label="Nome Completo" required>
                  <Input id="nome" name="nome" value={formData.nome} onChange={handleChange} placeholder="Ex: Maria Souza" required />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="CPF">
                    <Input name="cpf" value={formData.cpf} onChange={handleChange} placeholder="000.000.000-00" />
                  </Field>
                  <Field label="Contato">
                    <Input name="contato" value={formData.contato} onChange={handleChange} placeholder="(00) 00000-0000" />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Sexo">
                    <Select value={formData.sexo} onChange={v => setFormData(p => ({ ...p, sexo: v }))} placeholder="Selecione...">
                        <Select.Option value="feminino">Feminino</Select.Option>
                        <Select.Option value="masculino">Masculino</Select.Option>
                        <Select.Option value="outro">Outro</Select.Option>
                    </Select>
                  </Field>
                  <Field label="Data de Nascimento">
                    <div className="flex items-center gap-2">
                      <DatePicker
                        value={formData.data_nascimento}
                        onChange={value => setFormData(p => ({ ...p, data_nascimento: value }))}
                      />
                      {idade !== null && (
                        <span className="text-sm font-semibold text-muted-foreground whitespace-nowrap">{idade} anos</span>
                      )}
                    </div>
                  </Field>
                </div>

                <div className="grid grid-cols-[1fr_1fr_1fr] gap-3">
                  <Field label="CEP">
                    <div className="relative">
                      <Input name="cep" value={formData.cep} onChange={handleChange} placeholder="00000-000" />
                      {cepLoading && <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />}
                    </div>
                  </Field>
                  <Field label="Endereço" className="col-span-2">
                    <Input name="endereco" value={formData.endereco} onChange={handleChange} placeholder="Rua, avenida..." />
                  </Field>
                </div>

                <div className="grid grid-cols-[1fr_1.5fr] gap-3">
                  <Field label="Número">
                    <Input name="numero" value={formData.numero} onChange={handleChange} placeholder="Nº" />
                  </Field>
                  <Field label="Complemento">
                    <Input name="complemento" value={formData.complemento} onChange={handleChange} placeholder="Apto, bloco..." />
                  </Field>
                </div>

                <div className="grid grid-cols-[2fr_1fr] gap-3">
                  <Field label="Cidade">
                    <Input name="cidade" value={formData.cidade} onChange={handleChange} placeholder="Cidade" />
                  </Field>
                  <Field label="UF">
                    <Input name="uf" value={formData.uf} onChange={handleChange} placeholder="UF" maxLength={2} />
                  </Field>
                </div>
              </div>

              {/* ── Formação ── */}
              <div className="space-y-3 pt-2 border-t border-border">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Formação</p>

                <Field label="Escolaridade">
                  <Select value={formData.escolaridade} onChange={v => setFormData(p => ({ ...p, escolaridade: v }))} placeholder="Selecione...">
                      <Select.Option value="fundamental">Ensino Fundamental</Select.Option>
                      <Select.Option value="medio">Ensino Médio</Select.Option>
                      <Select.Option value="tecnico">Técnico</Select.Option>
                      <Select.Option value="superior">Superior</Select.Option>
                      <Select.Option value="pos">Pós-graduação</Select.Option>
                  </Select>
                </Field>
              </div>

              {/* ── Dados Profissionais ── */}
              <div className="space-y-3 pt-2 border-t border-border">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Dados Profissionais</p>

                <div className="grid grid-cols-[1.3fr_1fr] gap-3">
                  <Field label="Profissão" required>
                    <Select
                      value={formData.profissao}
                      onChange={v => setFormData(p => ({
                        ...p,
                        profissao: v,
                        tipo_conselho: PROFISSOES[v]?.conselho || '',
                        numero_conselho: PROFISSOES[v]?.conselho ? p.numero_conselho : '',
                        // sugere a classificação só quando for um mapeamento direto;
                        // não sobrescreve se o usuário já tiver escolhido uma manualmente
                        classificacao_escala: p.classificacao_escala || SUGESTAO_CLASSIFICACAO_POR_PROFISSAO[v] || '',
                      }))}
                     placeholder="Selecione...">
                        {Object.entries(PROFISSOES).map(([k, v]) => <Select.Option key={k} value={k}>{v.label}</Select.Option>)}
                    </Select>
                  </Field>
                  <Field label={PROFISSOES[formData.profissao]?.conselho || 'Conselho de Classe'}>
                    <Input
                      name="numero_conselho"
                      value={formData.numero_conselho}
                      onChange={handleChange}
                      placeholder={PROFISSOES[formData.profissao]?.conselho ? `Nº do ${PROFISSOES[formData.profissao].conselho}` : 'Não aplicável'}
                      disabled={!PROFISSOES[formData.profissao]?.conselho}
                    />
                  </Field>
                </div>

                <Field label="Classificação na Escala" hint="Usada no Calendário, na Lista e nas visões de Escala. Para profissionais, defina se é Diurno, Noturno, Folguista ou Plantonista.">
                  <Select value={formData.classificacao_escala} onChange={v => setFormData(p => ({ ...p, classificacao_escala: v }))} placeholder="Selecione...">
                      {CLASSIFICACAO_ESCALA_OPTIONS.map(c => <Select.Option key={c} value={c}>{c}</Select.Option>)}
                  </Select>
                </Field>

                <Field label="Especialidade">
                  <Select
                    value={especialidadeOutra ? 'Outra' : formData.especialidade}
                    onChange={v => {
                      if (v === 'Outra') {
                        setEspecialidadeOutra(true);
                        setFormData(p => ({ ...p, especialidade: '' }));
                      } else {
                        setEspecialidadeOutra(false);
                        setFormData(p => ({ ...p, especialidade: v }));
                      }
                    }}
                   placeholder="Selecione...">
                      {ESPECIALIDADES.map(e => <Select.Option key={e} value={e}>{e}</Select.Option>)}
                  </Select>
                  {especialidadeOutra && (
                    <Input
                      name="especialidade"
                      value={formData.especialidade}
                      onChange={handleChange}
                      placeholder="Especifique a especialidade..."
                      className="mt-1.5"
                    />
                  )}
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Tipo de Contrato" required>
                    <Select value={formData.tipo_contrato} onChange={v => setFormData(p => ({ ...p, tipo_contrato: v }))} placeholder="Selecione...">
                        {TIPOS_CONTRATO.map(t => <Select.Option key={t} value={t}>{t}</Select.Option>)}
                    </Select>
                  </Field>
                  <Field label="Status" required>
                    <Select value={formData.status} onChange={v => setFormData(p => ({ ...p, status: v }))}>
                        {Object.entries(STATUS_PROFISSIONAL).map(([k, label]) => <Select.Option key={k} value={k}>{label}</Select.Option>)}
                    </Select>
                  </Field>
                </div>

                <Field label="Disponibilidade">
                  <Select value={formData.disponibilidade} onChange={v => setFormData(p => ({ ...p, disponibilidade: v }))}>
                      {Object.entries(DISPONIBILIDADE_OPCOES).map(([k, label]) => <Select.Option key={k} value={k}>{label}</Select.Option>)}
                  </Select>
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Valor Plantão (R$)" required>
                    <CurrencyInput name="valor_plantao" value={formData.valor_plantao} onChange={handleChange} placeholder="0,00" />
                  </Field>
                  <Field label="Encargos (%)">
                    <CurrencyInput name="percentual_encargos" value={formData.percentual_encargos} onChange={handleChange} placeholder="0,00" />
                  </Field>
                </div>

                <p className="text-xs text-muted-foreground">
                  Custo efetivo por plantão (com encargos): <span className="font-medium text-foreground">{formatCurrency(custoEfetivo)}</span>
                </p>
              </div>

              <Field label="Observações">
                <Textarea name="observacoes" value={formData.observacoes} onChange={handleChange} placeholder="Informações adicionais..." className="min-h-[50px]" />
              </Field>
            </form>
          )}

          {/* Aba Valores por paciente (vínculos) */}
          {aba === 'vinculos' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">Alocações desta profissional: por paciente, com turno, escala e valor. A Escala e o Financeiro usam estes dados automaticamente.</p>
                <Button variant="primary" size="compact" className="shrink-0" onClick={() => { setSelectedVinc(null); setVincModal(true); }}>
                  <Plus className="h-4 w-4" /> Nova alocação
                </Button>
              </div>

              {vinculosLoading ? (
                <div className="space-y-1.5">{Array(3).fill(0).map((_, i) => <Skeleton delay={0} key={i} className="h-14 w-full rounded-lg" />)}</div>
              ) : vinculos.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
                  <DollarSign className="h-10 w-10 opacity-30" />
                  <p className="text-sm">Nenhuma alocação cadastrada.</p>
                  <Button variant="outline" size="compact" onClick={() => { setSelectedVinc(null); setVincModal(true); }}>Adicionar primeira alocação</Button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {vinculos.map(v => (
                    <div key={v.id} className="flex items-center justify-between rounded-lg border bg-card px-4 py-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-foreground">{v.expand?.paciente_id?.nome || 'Paciente'}</p>
                          {v.ativo === false && <Badge tone="neutral" className="text-[10px] py-0">Inativo</Badge>}
                        </div>
                        {(v.turno || v.escala || v.tipo_atendimento) && (
                          <p className="text-[11px] text-muted-foreground capitalize">{[v.turno, v.escala, v.tipo_atendimento].filter(Boolean).join(' · ')}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {v.valor_plantao ? `Plantão: ${fmtBRL(v.valor_plantao)}` : ''}
                          {v.valor_diurno ? ` · D: ${fmtBRL(v.valor_diurno)}` : ''}
                          {v.valor_noturno ? ` · N: ${fmtBRL(v.valor_noturno)}` : ''}
                          {v.percentual_encargos ? ` · Encargos ${v.percentual_encargos}%` : ''}
                        </p>
                        {v.observacoes && <p className="text-xs text-muted-foreground italic truncate max-w-[300px]">{v.observacoes}</p>}
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => { setSelectedVinc(v); setVincModal(true); }}>
                          <Pencil className="h-4 w-4 text-muted-foreground" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => { setSelectedVinc(v); setDeleteVincModal(true); }}>
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Aba Pagamento (config_pagamento do profissional) */}
          {aba === 'pagamento' && (
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground">Define <strong>quando e como</strong> esta profissional é paga. O valor por paciente/turno vem das Alocações; aqui fica a periodicidade e o valor fixo (quando aplicável).</p>
              {pagLoading ? (
                <div className="space-y-2">{Array(3).fill(0).map((_, i) => <Skeleton delay={0} key={i} className="h-10 w-full" />)}</div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Base de Cálculo">
                      <Select value={pagConfig.base_calculo} onChange={v => setPagConfig(p => ({ ...p, base_calculo: v }))}>
                        {BASE_CALCULO_PAG.map(o => <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>)}
                      </Select>
                    </Field>
                    <Field label="Periodicidade (ciclo)">
                      <Select value={pagConfig.ciclo} onChange={v => setPagConfig(p => ({ ...p, ciclo: v }))}>
                        {CICLO_PAG.map(o => <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>)}
                      </Select>
                    </Field>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Gatilho de Data">
                      <Select value={pagConfig.gatilho_data} onChange={v => setPagConfig(p => ({ ...p, gatilho_data: v }))}>
                          <Select.Option value="dia_do_mes">Dia do mês</Select.Option>
                          <Select.Option value="dia_da_semana">Dia da semana</Select.Option>
                          <Select.Option value="nesimo_dia_util">N-ésimo dia útil</Select.Option>
                          <Select.Option value="na_realizacao">Na realização (avulso)</Select.Option>
                      </Select>
                    </Field>
                    <div>
                      {pagConfig.gatilho_data === 'dia_do_mes' && (<Field label="Dia do Mês"><Input type="number" value={pagConfig.dia_do_mes} onChange={e => setPagConfig(p => ({ ...p, dia_do_mes: e.target.value }))} placeholder="ex: 5" /></Field>)}
                      {pagConfig.gatilho_data === 'dia_da_semana' && (<Field label="Dia da Semana"><Select value={pagConfig.dia_da_semana} onChange={v => setPagConfig(p => ({ ...p, dia_da_semana: v }))}>{['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'].map(d => <Select.Option key={d} value={d}>{d}</Select.Option>)}</Select></Field>)}
                      {pagConfig.gatilho_data === 'nesimo_dia_util' && (<Field label="N-ésimo Dia Útil"><Input type="number" value={pagConfig.nesimo_dia_util} onChange={e => setPagConfig(p => ({ ...p, nesimo_dia_util: e.target.value }))} placeholder="ex: 5" /></Field>)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Forma de Cálculo">
                      <Select value={pagConfig.forma_calculo} onChange={v => setPagConfig(p => ({ ...p, forma_calculo: v }))}>
                          <Select.Option value="valor_fixo">Valor fixo</Select.Option>
                          <Select.Option value="por_plantao_realizado">Por plantão realizado</Select.Option>
                      </Select>
                    </Field>
                    {pagConfig.base_calculo === 'valor_fixo' && (
                      <Field label="Valor fixo (R$)">
                        <CurrencyInput name="valor_fixo" value={pagConfig.valor_fixo} onChange={e => setPagConfig(p => ({ ...p, valor_fixo: e.target.value }))} placeholder="0,00" />
                      </Field>
                    )}
                  </div>

                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={pagConfig.considera_feriado} onCheckedChange={(checked) => setPagConfig(p => ({ ...p, considera_feriado: checked }))} />
                    Considerar feriados no cálculo da data
                  </label>

                  <Field label="Observações">
                    <Textarea value={pagConfig.observacoes} onChange={e => setPagConfig(p => ({ ...p, observacoes: e.target.value }))} className="h-16 text-sm" />
                  </Field>

                  <p className="text-[11px] text-muted-foreground">Configuração base (V1). A geração automática de pagamentos virá em fase seguinte.</p>
                </>
              )}
            </div>
          )}
        </fieldset>
      </BaseModal>

      {/* Modal de vínculo (valores por paciente) */}
      <VinculoModal
        isOpen={vincModal}
        onClose={() => setVincModal(false)}
        onSuccess={loadVinculos}
        initialData={selectedVinc}
        cuidadoraId={initialData?.id}
        pacientes={pacientesVinc}
      />

      {/* Confirmação de exclusão de vínculo */}
      <BaseConfirmDialog
        isOpen={deleteVincModal}
        onClose={() => setDeleteVincModal(false)}
        onConfirm={confirmDeleteVinc}
        title="Excluir Alocação"
        description="Tem certeza que deseja excluir esta alocação? Os atendimentos já lançados não são afetados (mantêm o valor gravado)."
        loading={deleteVincLoading}
      />
    </>
  );
};

export default CuidadoraFormModal;
