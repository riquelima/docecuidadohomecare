
import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { Label } from '@/components/ui/label';
import { Badge, Field, Select, Textarea, Checkbox } from '@/design-system';
// 2026-07-30 (Frente 3 — Precisa de cuidado): `Label` legado mantido
// DELIBERADAMENTE em `ListaCuidadoras` (rótulo de uma LISTA de linhas com
// Checkbox, não de um único controle) e em "Profissional por Dia da Semana"
// (rótulo de uma GRADE de sete Selects, um por dia) — `Field` associa um
// rótulo a um único filho bindável, o que não se aplica a nenhum dos dois.
// Só "Modo de Escala" (um único `<Select>`) foi migrado para `Field` abaixo.
import { Sun, Moon, Clock } from 'lucide-react';
import { toast } from 'sonner';
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import { escalasPadrao as escalasSvc } from '@/services/escalasService'; // A0.3: DAL
import { useEscalaPadrao } from '@/hooks/useEscalaPadrao';
import { DIAS_SEMANA, getConfiguracaoModalidade } from '@/lib/modalidadeAtendimento';
// M2: EscalaValidator — gate antes de salvar
import { validarEscalaPadrao, formatarMensagemErro } from '@/services/escalaEngineService';
// F2.1: CoverageEngine — indisponíveis (COV-004) e sugestão de equipe (COV-007)
import { calcularIndisponivelsPorEscalas, estimarEquipePorGrade } from '@/services/coverageService';

const MODOS = {
  nenhum:    'Sem escala neste turno',
  '24x24':   '24x24 — profissional cobre o dia inteiro e descansa no seguinte',
  rotativo:  'Rotativo 12x36 — alterna a cada dia (só diurno ou só noturno)',
  fixo:      'Fixo — um profissional por dia da semana',
};

// ── Componente de seleção de cuidadoras em ordem ──────────────────────────────
const ListaCuidadoras = ({ cuidadoras, selecionadas, setSelecionadas, label24x24, indisponiveis = new Set() }) => {
  const toggle = (id) => {
    const jaSelecionada = selecionadas.includes(id);
    // Permite desmarcar mesmo se indisponível, mas não permite marcar se indisponível
    if (indisponiveis.has(id) && !jaSelecionada) return;
    setSelecionadas(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };

  return (
    <div className="space-y-2">
      <Label>{label24x24 ? 'Profissionais no rodízio 24x24 (ordem = sequência de dias)' : 'Profissionais no rodízio'}</Label>
      {indisponiveis.size > 0 && (
        <p className="text-xs text-muted-foreground">Profissionais marcados como <span className="text-destructive font-medium">Já escalada</span> estão alocados em outro paciente e não podem ser selecionados.</p>
      )}
      <div className="flex flex-col gap-2">
        {cuidadoras.map((c) => {
          const pos = selecionadas.indexOf(c.id);
          const selected = pos !== -1;
          const indisponivel = indisponiveis.has(c.id);
          const podeClicar = !indisponivel || selected; // pode desmarcar mas não marcar
          return (
            <label key={c.id} className={`flex items-center gap-3 rounded-lg border px-3 py-2 transition-colors
              ${!podeClicar ? 'opacity-40 cursor-not-allowed bg-muted/20' :
                selected && indisponivel ? 'border-amber-400/40 bg-amber-50/50 dark:bg-amber-900/10 cursor-pointer' :
                selected ? 'border-primary/40 bg-primary/5 cursor-pointer' : 'hover:bg-muted/30 cursor-pointer'}`}>
              <Checkbox checked={selected} disabled={!podeClicar} onCheckedChange={() => toggle(c.id)} />
              <span className="text-sm flex-1">{c.nome}</span>
              {/* Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor
                  atual: destructive → critical, amber → attention, primary/
                  teal → positive). */}
              {indisponivel && !selected && (
                <Badge tone="critical" className="text-xs">Já escalada</Badge>
              )}
              {indisponivel && selected && (
                <Badge tone="attention" className="text-xs">⚠️ Clique para remover</Badge>
              )}
              {!indisponivel && selected && label24x24 && (
                <Badge tone="positive" className="text-xs font-medium">Dia {pos + 1}</Badge>
              )}
              {!indisponivel && selected && !label24x24 && (
                <span className="text-xs text-muted-foreground">#{pos + 1}</span>
              )}
            </label>
          );
        })}
      </div>
      {label24x24 && selecionadas.length >= 2 && (
        <div className="rounded-lg bg-muted/40 border p-3 text-xs text-muted-foreground space-y-1">
          <p className="font-medium text-foreground">Exemplo com {selecionadas.length} profissionais:</p>
          {selecionadas.map((id, i) => {
            const c = cuidadoras.find(x => x.id === id);
            return (
              <p key={id}>
                Dia {i + 1}: <span className="font-medium text-foreground">{c?.nome}</span> — cobre 24h (diurno + noturno)
              </p>
            );
          })}
          <p>Dia {selecionadas.length + 1}: volta para <span className="font-medium text-foreground">{cuidadoras.find(x => x.id === selecionadas[0])?.nome}</span></p>
        </div>
      )}
      {!label24x24 && (
        <p className="text-xs text-muted-foreground">A ordem do rodízio segue a ordem em que foram marcadas.</p>
      )}
    </div>
  );
};

// ── Componente de turno individual (diurno ou noturno) ────────────────────────
const TurnoConfig = ({ label, icon: Icon, modo, setModo, cuidadoras, selecionadas, setSelecionadas, mapa, setMapa, hide24x24, indisponiveis = new Set() }) => (
  <div className="rounded-lg border p-4 space-y-3">
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-primary" />
      <p className="text-sm font-medium text-foreground">{label}</p>
    </div>

    <Field label="Modo de Escala">
      <Select value={modo} onChange={setModo}>

          {Object.entries(MODOS)
            .filter(([k]) => hide24x24 ? k !== '24x24' : true)
            .map(([key, lbl]) => (
              <Select.Option key={key} value={key}>{lbl}</Select.Option>
            ))}
      </Select>
    </Field>

    {modo === 'rotativo' && (
      <ListaCuidadoras cuidadoras={cuidadoras} selecionadas={selecionadas} setSelecionadas={setSelecionadas} indisponiveis={indisponiveis} />
    )}

    {modo === 'fixo' && (
      <div className="space-y-2">
        <Label>Profissional por Dia da Semana</Label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {Object.entries(DIAS_SEMANA).map(([key, lbl]) => (
            <div key={key} className="flex items-center justify-between gap-2 rounded border px-2 py-1.5">
              <span className="text-sm text-muted-foreground w-20">{lbl}</span>
              <Select value={mapa[key] || 'none'} onChange={(val) => setMapa(prev => ({ ...prev, [key]: val === 'none' ? '' : val }))} placeholder="Selecione...">
                  <Select.Option value="none">-</Select.Option>
                  {cuidadoras.map(c => <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>)}
              </Select>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
);

/**
 * EscalaPadraoForm.jsx — formulário reutilizável (ver convenção em
 * `docs/design-system/anexos/REUSABLE_FORMS.md`). Configura a Escala Padrão de um
 * paciente, SEM container de modal/wizard.
 *
 * Extraído de `EscalaPadraoModal.jsx` (Fase A, `JORNADA_PACIENTE.md`) —
 * MESMO hook (`useEscalaPadrao`), MESMA validação
 * (`escalaEngineService.validarEscalaPadrao`), MESMO cálculo de
 * indisponibilidade (`coverageService`). Nenhuma regra de negócio, payload
 * ou fluxo foi alterado nesta extração.
 *
 * @param {object} paciente
 * @param {boolean} [isOpen=true]
 * @param {Function} [onSaved]
 * @param {Function} [onStateChange] — `({ loading, saving, podeSalvar }) => void`.
 * Ref imperativo: `{ submit(): Promise<boolean> }`.
 */
const EscalaPadraoForm = forwardRef(({ paciente, isOpen = true, onSaved, onStateChange }, ref) => {
  const { getByPaciente, save } = useEscalaPadrao();
  const [loading, setLoading]   = useState(false);
  const [saving, setSaving]     = useState(false);
  const [cuidadoras, setCuidadoras] = useState([]);
  const [cuidadorasIndisponiveis, setCuidadorasIndisponiveis] = useState(new Set());
  const [existingId, setExistingId] = useState(null);

  // Estado principal
  const [modo24x24, setModo24x24]           = useState(false);
  const [cuidadoras24x24, setCuidadoras24x24] = useState([]);

  const [diurnoModo, setDiurnoModo]           = useState('nenhum');
  const [diurnoCuidadoras, setDiurnoCuidadoras] = useState([]);
  const [diurnoMapa, setDiurnoMapa]           = useState({});

  const [noturnoModo, setNoturnoModo]           = useState('nenhum');
  const [noturnoCuidadoras, setNoturnoCuidadoras] = useState([]);
  const [noturnoMapa, setNoturnoMapa]           = useState({});

  const [observacoes, setObservacoes] = useState('');

  useEffect(() => {
    if (!isOpen || !paciente) return;
    const load = async () => {
      setLoading(true);
      try {
        const [cRes, eRes] = await Promise.all([
          cuidadorasSvc.listarAtivas({ sort: 'nome' }), // PERF-035. A0.3: via service
          getByPaciente(paciente.id)
        ]);
        setCuidadoras(cRes);

        // Buscar escala do paciente atual para saber quais dias ele usa
        const escalaPacienteAtual = eRes;
        const diasPacienteAtual = new Set();

        // Descobre quais dias da semana o paciente atual usa
        // TASK-OPS-001A: único campo oficial de tipo de atendimento
        const modalidade = paciente.tipo_atendimento;
        const { dias: diasConfig } = getConfiguracaoModalidade({ ...paciente, tipo_atendimento: modalidade });
        diasConfig.forEach(d => diasPacienteAtual.add(d));

        // Se não tem config ainda, considera todos os dias como possíveis
        if (diasPacienteAtual.size === 0) {
          ['seg','ter','qua','qui','sex','sab','dom'].forEach(d => diasPacienteAtual.add(d));
        }

        // Buscar cuidadoras já escaladas em OUTROS pacientes nos MESMOS dias
        // A0.1 P-009: getList com limite — escalas_padrao cresce com cada paciente adicionado
        // A0.3: via service
        const outrasEscalas = await escalasSvc.listar({
          filter: `paciente_id != "${paciente.id}"`,
          expand: 'paciente_id',
        });

        // F2.1: COV-004 → CoverageEngine.calcularIndisponivelsPorEscalas
        const indisponiveis = calcularIndisponivelsPorEscalas({
          paciente,
          escalasPadrao: outrasEscalas,
          diasDoPaciente: diasPacienteAtual,
          getConfiguracaoModalidade,
        });
        setCuidadorasIndisponiveis(indisponiveis);
        if (eRes) {
          setExistingId(eRes.id);
          const is24 = eRes.diurno_modo === '24x24';
          setModo24x24(is24);
          setCuidadoras24x24(is24 ? (eRes.diurno_cuidadoras || []) : []);
          setDiurnoModo(is24 ? 'nenhum' : (eRes.diurno_modo || 'nenhum'));
          setDiurnoCuidadoras(eRes.diurno_cuidadoras || []);
          setDiurnoMapa(eRes.diurno_mapa || {});
          setNoturnoModo(is24 ? 'nenhum' : (eRes.noturno_modo || 'nenhum'));
          setNoturnoCuidadoras(eRes.noturno_cuidadoras || []);
          setNoturnoMapa(eRes.noturno_mapa || {});
          setObservacoes(eRes.observacoes || '');
        } else {
          setExistingId(null);
          setModo24x24(false);
          setCuidadoras24x24([]);
          setDiurnoModo('nenhum'); setDiurnoCuidadoras([]); setDiurnoMapa({});
          setNoturnoModo('nenhum'); setNoturnoCuidadoras([]); setNoturnoMapa({});
          setObservacoes('');
        }
      } catch (e) {
        toast.error('Erro ao carregar escala padrão.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isOpen, paciente]);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const payload = modo24x24
        ? {
            diurno_modo: '24x24',
            diurno_cuidadoras: cuidadoras24x24,
            diurno_mapa: {},
            noturno_modo: '24x24',
            noturno_cuidadoras: cuidadoras24x24, // mesmas cuidadoras, mesma ordem
            noturno_mapa: {},
            observacoes
          }
        : {
            diurno_modo: diurnoModo,
            diurno_cuidadoras: diurnoModo === 'rotativo' ? diurnoCuidadoras : [],
            diurno_mapa: diurnoModo === 'fixo' ? diurnoMapa : {},
            noturno_modo: noturnoModo,
            noturno_cuidadoras: noturnoModo === 'rotativo' ? noturnoCuidadoras : [],
            noturno_mapa: noturnoModo === 'fixo' ? noturnoMapa : {},
            observacoes
          };

      // M2: gate do Validator — nunca persiste escala inválida
      const cuidadorasMap = Object.fromEntries(cuidadoras.map(c => [c.id, c]));
      const validacao = validarEscalaPadrao(
        { ...payload, paciente_id: paciente?.id },
        cuidadorasMap
      );
      if (!validacao.valido) {
        toast.error(formatarMensagemErro(validacao.erros[0]));
        return false;
      }
      if (validacao.avisos.length > 0) {
        toast.warning(formatarMensagemErro(validacao.avisos[0]));
      }

      await save(paciente.id, payload, existingId);
      toast.success('Escala padrão salva com sucesso!');
      onSaved?.();
      return true;
    } catch (e) {
      toast.error(e.message || 'Erro ao salvar escala padrão.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  useImperativeHandle(ref, () => ({ submit: handleSubmit }), [
    modo24x24, cuidadoras24x24, diurnoModo, diurnoCuidadoras, diurnoMapa,
    noturnoModo, noturnoCuidadoras, noturnoMapa, observacoes, cuidadoras, existingId, paciente,
  ]);

  // TASK-OPS-001A: único campo oficial de tipo de atendimento
  const modalidade = paciente?.tipo_atendimento;
  const { turnos: turnosModalidade, dias: diasModalidade } = paciente
    ? getConfiguracaoModalidade({ ...paciente, tipo_atendimento: modalidade })
    : { turnos: [], dias: [] };
  // F2.1: COV-007 → CoverageEngine.estimarEquipePorGrade (substituiu sugerirEquipe)
  const _gradeParaSugestao = paciente
    ? getConfiguracaoModalidade({ ...paciente, tipo_atendimento: modalidade })
    : null;
  const _sugestaoRes = _gradeParaSugestao
    ? estimarEquipePorGrade(
        Object.fromEntries(
          (_gradeParaSugestao.dias || []).map(d => [d, _gradeParaSugestao.turnos || []])
        )
      )
    : null;
  const sugestao = _sugestaoRes?.ok ? _sugestaoRes.dados : null;
  const is24h = turnosModalidade.includes('diurno') && turnosModalidade.includes('noturno');

  useEffect(() => {
    onStateChange?.({ loading, saving, podeSalvar: !!modalidade && !loading && !saving });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, saving, modalidade]);

  if (loading) {
    return <div className="py-8 text-center text-sm text-muted-foreground">Carregando...</div>;
  }

  return (
    <div className="space-y-4">

      {!modalidade && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/10 p-3 text-sm text-amber-800">
          Este paciente não tem tipo de atendimento definido. Configure-o na aba "Atendimento" do cadastro primeiro.
        </div>
      )}

      {modalidade && (
        <div className="rounded-lg border bg-muted/30 p-3 text-sm space-y-1">
          <p><span className="font-medium">Dias: </span>{diasModalidade.map(d => DIAS_SEMANA[d]).join(', ') || 'Todos'}</p>
          <p><span className="font-medium">Turnos: </span>{turnosModalidade.map(t => t === 'diurno' ? 'Diurno' : 'Noturno').join(' + ') || '-'}</p>
          {sugestao && <p><span className="font-medium">Sugestão: </span>{sugestao.detalhe}</p>}
        </div>
      )}

      {/* Opção 24x24 — só aparece quando o atendimento é 24h */}
      {is24h && (
        <div className={`rounded-xl border-2 p-4 space-y-3 transition-colors ${modo24x24 ? 'border-primary/40 bg-primary/5' : 'border-border'}`}>
          <label className="flex items-center gap-3 cursor-pointer">
            <Checkbox checked={modo24x24} onCheckedChange={(v) => { setModo24x24(!!v); }} />
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">Escala 24x24 — profissional cobre o dia inteiro</span>
            </div>
          </label>
          <p className="text-xs text-muted-foreground pl-7">
            Um profissional trabalha as <strong>24 horas</strong> do dia (diurno + noturno juntos) e descansa no dia seguinte enquanto a próxima assume. Ideal para escala 24x24 ou 36x12.
          </p>

          {modo24x24 && (
            <div className="pl-2">
              <ListaCuidadoras
                cuidadoras={cuidadoras}
                selecionadas={cuidadoras24x24}
                setSelecionadas={setCuidadoras24x24}
                label24x24={true}
                indisponiveis={cuidadorasIndisponiveis}
              />
            </div>
          )}
        </div>
      )}

      {/* Turnos separados — aparece quando não é 24x24 */}
      {!modo24x24 && (
        <>
          {turnosModalidade.includes('diurno') && (
            <TurnoConfig
              label="Turno Diurno (☀️)"
              icon={Sun}
              modo={diurnoModo}
              setModo={setDiurnoModo}
              cuidadoras={cuidadoras}
              selecionadas={diurnoCuidadoras}
              setSelecionadas={setDiurnoCuidadoras}
              mapa={diurnoMapa}
              setMapa={setDiurnoMapa}
              hide24x24={!is24h}
              indisponiveis={cuidadorasIndisponiveis}
            />
          )}
          {turnosModalidade.includes('noturno') && (
            <TurnoConfig
              label="Turno Noturno (🌙)"
              icon={Moon}
              modo={noturnoModo}
              setModo={setNoturnoModo}
              cuidadoras={cuidadoras}
              selecionadas={noturnoCuidadoras}
              setSelecionadas={setNoturnoCuidadoras}
              mapa={noturnoMapa}
              setMapa={setNoturnoMapa}
              hide24x24={true}
              indisponiveis={cuidadorasIndisponiveis}
            />
          )}
        </>
      )}

      <Field label="Observações">
        <Textarea value={observacoes} onChange={e => setObservacoes(e.target.value)} className="min-h-[60px]" placeholder="Anotações sobre a escala deste paciente..." />
      </Field>
    </div>
  );
});

EscalaPadraoForm.displayName = 'EscalaPadraoForm';

export default EscalaPadraoForm;
