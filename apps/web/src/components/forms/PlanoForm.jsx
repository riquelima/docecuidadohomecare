
import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
// Wave 3 — Field, Input, Textarea, Select e Button do Design System.
// `DatePicker` migrado na Wave 10 (Data Entry Avançado, consolidação de imports).
//
// Os 22 pares `<Label>` + `<div className="space-y-1">` viraram `<Field>`. Os
// três `<Label>` que sobravam NÃO rotulavam controle nenhum — eram títulos de
// grupos de botões, e um `<label>` sem `htmlFor` e sem controle dentro não faz
// nada. Viraram texto, e o import legado saiu inteiro.
import { Button, Field, Input, Select, Textarea, DatePicker } from '@/design-system';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { contratos as contratosSvc } from '@/services/contratosService'; // A0.3: DAL
import { usePlanoAssistencial } from '@/hooks/usePlanoAssistencial';
import {
  STATUS_PLANO, COMPLEXIDADE, CRITICIDADE, PRIORIDADE, REQUISITOS, NATUREZA, MODALIDADES, SERVICOS,
  RECURSOS, PERFIL_PROFISSIONAL, FREQUENCIA, TURNO, DIAS_SEMANA,
} from '@/lib/planoAssistencialShared';

const ITEM_VAZIO = { natureza: 'modalidade_assistencial', modalidade: '24h', servico: '', recurso: '', descricao: '', perfil_profissional_requerido: 'cuidador', frequencia: 'diaria', intervalo_dias: '', dias_semana: [], turno: 'diurno', carga_horaria: '', quantidade_profissionais: '1', observacoes: '' };
const HEADER_VAZIO = { contrato_id: '', paciente_id: '', versao: '', status: 'rascunho', vigencia_inicio: '', vigencia_fim: '', grau_complexidade: '', criticidade: '', prioridade: '', requisitos_assistenciais: [], observacoes: '' };
const optsArr = (o) => Object.entries(o);

/**
 * PlanoForm.jsx — formulário reutilizável (ver convenção em
 * `docs/design-system/anexos/REUSABLE_FORMS.md`). Cria/edita o Plano Assistencial
 * (PAD), SEM container de modal/wizard.
 *
 * Extraído de `PlanoFormModal.jsx` (Fase A, `JORNADA_PACIENTE.md`) — MESMO
 * hook (`usePlanoAssistencial`), MESMOS campos/payload. Nenhuma regra de
 * negócio foi alterada nesta extração.
 *
 * @param {boolean} [isOpen=true]
 * @param {object|null} [initialData=null]
 * @param {boolean} [readOnly=false]
 * @param {Function} [onSaved]
 * @param {Function} [onStateChange] — `({ loading, carregando, podeSalvar }) => void`.
 * Ref imperativo: `{ submit(): Promise<boolean> }`.
 */
const PlanoForm = forwardRef(({ isOpen = true, initialData = null, readOnly = false, onSaved, onStateChange }, ref) => {
  const { loading, salvarPlano, fetchItens, proximaVersao } = usePlanoAssistencial();
  const [contratos, setContratos] = useState([]);
  const [header, setHeader] = useState(HEADER_VAZIO);
  const [itens, setItens] = useState([{ ...ITEM_VAZIO }]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const init = async () => {
      setCarregando(true);
      try {
        // PERF-041. A0.3: via service
        const cts = await contratosSvc.listar({ expand: 'paciente_id', sort: '-created' }).catch(() => []);
        setContratos(cts);
        if (initialData) {
          setHeader({
            contrato_id: initialData.contrato_id || '', paciente_id: initialData.paciente_id || '',
            versao: initialData.versao != null ? String(initialData.versao) : '',
            status: initialData.status || 'rascunho',
            vigencia_inicio: initialData.vigencia_inicio ? String(initialData.vigencia_inicio).slice(0, 10) : '',
            vigencia_fim: initialData.vigencia_fim ? String(initialData.vigencia_fim).slice(0, 10) : '',
            grau_complexidade: initialData.grau_complexidade || '', criticidade: initialData.criticidade || '', prioridade: initialData.prioridade || '',
            requisitos_assistenciais: Array.isArray(initialData.requisitos_assistenciais) ? initialData.requisitos_assistenciais : [],
            observacoes: initialData.observacoes || '',
          });
          const its = await fetchItens(initialData.id);
          setItens(its.length ? its.map(i => ({
            natureza: i.natureza || 'modalidade_assistencial', modalidade: i.modalidade || '', servico: i.servico || '', recurso: i.recurso || '',
            descricao: i.descricao || '', perfil_profissional_requerido: i.perfil_profissional_requerido || '', frequencia: i.frequencia || '',
            intervalo_dias: i.intervalo_dias != null ? String(i.intervalo_dias) : '', dias_semana: Array.isArray(i.dias_semana) ? i.dias_semana : [],
            turno: i.turno || '', carga_horaria: i.carga_horaria != null ? String(i.carga_horaria) : '', quantidade_profissionais: i.quantidade_profissionais != null ? String(i.quantidade_profissionais) : '',
            observacoes: i.observacoes || '',
          })) : [{ ...ITEM_VAZIO }]);
        } else {
          setHeader({ ...HEADER_VAZIO, vigencia_inicio: new Date().toISOString().slice(0, 10) });
          setItens([{ ...ITEM_VAZIO }]);
        }
      } catch { toast.error('Erro ao carregar o plano.'); }
      finally { setCarregando(false); }
    };
    init();
  }, [isOpen, initialData]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ao escolher contrato (novo plano): deriva paciente + próxima versão
  const escolherContrato = async (contratoId) => {
    const ct = contratos.find(c => c.id === contratoId);
    const pacienteId = ct?.expand?.paciente_id?.id || ct?.paciente_id || '';
    let versao = '1';
    try { versao = String(await proximaVersao(contratoId)); } catch { /* ignore */ }
    setHeader(h => ({ ...h, contrato_id: contratoId, paciente_id: pacienteId, versao }));
  };

  const setItem = (idx, campo, valor) => setItens(arr => arr.map((it, i) => i === idx ? { ...it, [campo]: valor } : it));
  const toggleDia = (idx, dia) => setItens(arr => arr.map((it, i) => {
    if (i !== idx) return it;
    const has = it.dias_semana.includes(dia);
    return { ...it, dias_semana: has ? it.dias_semana.filter(d => d !== dia) : [...it.dias_semana, dia] };
  }));
  const addItem = () => setItens(arr => [...arr, { ...ITEM_VAZIO }]);
  const removeItem = (idx) => setItens(arr => arr.length > 1 ? arr.filter((_, i) => i !== idx) : arr);
  const toggleReq = (req) => setHeader(h => ({ ...h, requisitos_assistenciais: h.requisitos_assistenciais.includes(req) ? h.requisitos_assistenciais.filter(r => r !== req) : [...h.requisitos_assistenciais, req] }));

  const handleSubmit = async () => {
    if (!header.contrato_id) { toast.error('Selecione o contrato.'); return false; }
    try {
      await salvarPlano(header, itens, initialData?.id);
      toast.success(initialData ? 'Programa atualizado!' : 'Programa criado!');
      onSaved?.();
      return true;
    } catch (e) {
      toast.error(e.message || 'Erro ao salvar o programa.');
      return false;
    }
  };

  useImperativeHandle(ref, () => ({ submit: handleSubmit }), [header, itens, initialData]);

  useEffect(() => {
    onStateChange?.({ loading, carregando, podeSalvar: !loading && !carregando });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, carregando]);

  if (carregando) {
    return <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <fieldset disabled={readOnly} className={readOnly ? 'contents [&_*]:!cursor-default' : 'contents'}>
      <div className="space-y-4">
        {/* Cabeçalho */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {/* O `*` escrito no texto do rótulo vira `required`: o Field marca
              a obrigatoriedade e a anuncia, em vez de depender de um
              caractere que leitor de tela lê como "asterisco". */}
          <Field label="Contrato" required className="col-span-2">
            <Select
              value={header.contrato_id}
              onChange={escolherContrato}
              disabled={!!initialData}
              disabledReason="O contrato não muda depois que o plano é criado."
              placeholder="Selecione o contrato..."
              emptyState="Nenhum contrato disponível"
            >
              {contratos.map(c => (
                <Select.Option key={c.id} value={c.id}>
                  {`${c.numero || 'Contrato'} · ${c.expand?.paciente_id?.nome || 'paciente'}`}
                </Select.Option>
              ))}
            </Select>
          </Field>
          <Field label="Versão">
            <Input value={header.versao} disabled disabledReason="A versão é atribuída pelo sistema." />
          </Field>
          <Field label="Status">
            <Select value={header.status} onChange={v => setHeader(h => ({ ...h, status: v }))}>
              {optsArr(STATUS_PLANO).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
            </Select>
          </Field>
          <Field label="Vigência Início"><DatePicker value={header.vigencia_inicio} onChange={value => setHeader(h => ({ ...h, vigencia_inicio: value }))} /></Field>
          <Field label="Vigência Fim"><DatePicker value={header.vigencia_fim} onChange={value => setHeader(h => ({ ...h, vigencia_fim: value }))} /></Field>
        </div>

        {/* Camada clínica */}
        <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Camada Clínica</p>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Complexidade">
              <Select value={header.grau_complexidade} onChange={v => setHeader(h => ({ ...h, grau_complexidade: v }))} placeholder="—">{optsArr(COMPLEXIDADE).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select>
            </Field>
            <Field label="Criticidade">
              <Select value={header.criticidade} onChange={v => setHeader(h => ({ ...h, criticidade: v }))} placeholder="—">{optsArr(CRITICIDADE).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select>
            </Field>
            <Field label="Prioridade">
              <Select value={header.prioridade} onChange={v => setHeader(h => ({ ...h, prioridade: v }))} placeholder="—">{optsArr(PRIORIDADE).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select>
            </Field>
          </div>
          <div className="space-y-1">
            <span className="text-xs">Requisitos assistenciais</span>
            <div className="flex flex-wrap gap-1.5">
              {optsArr(REQUISITOS).map(([k, l]) => (
                <button key={k} type="button" onClick={() => toggleReq(k)} className={`text-[11px] px-2 py-1 rounded-full border transition-colors ${header.requisitos_assistenciais.includes(k) ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-muted-foreground hover:bg-muted'}`}>{l}</button>
              ))}
            </div>
          </div>
        </div>

        {/* Itens */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Itens do plano</span>
            <Button
              type="button"
              size="compact"
              variant="outline"
              onClick={addItem}
              iconStart={<Plus className="h-4 w-4" />}
            >
              Adicionar item
            </Button>
          </div>

          {itens.map((it, idx) => (
            <div key={idx} className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Field label="Natureza" className="flex-1">
                  <Select value={it.natureza} onChange={v => setItem(idx, 'natureza', v)}>
                    {optsArr(NATUREZA).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
                  </Select>
                </Field>
                {/* `size="icon"` do DS exige nome acessível — o botão só tinha
                    ícone e era anônimo para leitor de tela. */}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="mt-5"
                  aria-label="Remover item do plano"
                  onClick={() => removeItem(idx)}
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>

              {it.natureza === 'modalidade_assistencial' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <Field label="Modalidade"><Select value={it.modalidade} onChange={v => setItem(idx, 'modalidade', v)} placeholder="—">{optsArr(MODALIDADES).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select></Field>
                  <Field label="Turno"><Select value={it.turno} onChange={v => setItem(idx, 'turno', v)} placeholder="—">{optsArr(TURNO).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select></Field>
                  <Field label="Carga Horária"><Input type="number" value={it.carga_horaria} onChange={e => setItem(idx, 'carga_horaria', e.target.value)} placeholder="12" /></Field>
                  <Field label="Perfil Requerido"><Select value={it.perfil_profissional_requerido} onChange={v => setItem(idx, 'perfil_profissional_requerido', v)} placeholder="—">{optsArr(PERFIL_PROFISSIONAL).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select></Field>
                  <Field label="Qtd Profissionais"><Input type="number" value={it.quantidade_profissionais} onChange={e => setItem(idx, 'quantidade_profissionais', e.target.value)} placeholder="1" /></Field>
                </div>
              )}

              {it.natureza === 'servico_assistencial' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <Field label="Serviço"><Select value={it.servico} onChange={v => setItem(idx, 'servico', v)} placeholder="—">{optsArr(SERVICOS).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select></Field>
                  <Field label="Perfil Requerido"><Select value={it.perfil_profissional_requerido} onChange={v => setItem(idx, 'perfil_profissional_requerido', v)} placeholder="—">{optsArr(PERFIL_PROFISSIONAL).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select></Field>
                  <Field label="Qtd Profissionais"><Input type="number" value={it.quantidade_profissionais} onChange={e => setItem(idx, 'quantidade_profissionais', e.target.value)} placeholder="1" /></Field>
                </div>
              )}

              {it.natureza === 'recurso_material' && (
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Recurso"><Select value={it.recurso} onChange={v => setItem(idx, 'recurso', v)} placeholder="—">{optsArr(RECURSOS).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select></Field>
                  <Field label="Descrição"><Input value={it.descricao} onChange={e => setItem(idx, 'descricao', e.target.value)} placeholder="Ex: Cama hospitalar" /></Field>
                </div>
              )}

              {/* Frequência (modalidade e serviço) */}
              {it.natureza !== 'recurso_material' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 items-end">
                  <Field label="Frequência"><Select value={it.frequencia} onChange={v => setItem(idx, 'frequencia', v)} placeholder="—">{optsArr(FREQUENCIA).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}</Select></Field>
                  {it.frequencia === 'a_cada_x_dias' && (
                    <Field label="A Cada X Dias"><Input type="number" value={it.intervalo_dias} onChange={e => setItem(idx, 'intervalo_dias', e.target.value)} placeholder="21" /></Field>
                  )}
                  {it.frequencia === 'personalizada' && (
                    <div className="space-y-1 col-span-2 sm:col-span-3">
                      <span className="text-[10px] text-muted-foreground">Dias da semana</span>
                      <div className="flex flex-wrap gap-1">
                        {DIAS_SEMANA.map(d => (
                          <button key={d} type="button" onClick={() => toggleDia(idx, d)} className={`text-[11px] px-2 py-1 rounded border capitalize ${it.dias_semana.includes(d) ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-muted-foreground hover:bg-muted'}`}>{d}</button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <Field label="Observações do Plano"><Textarea value={header.observacoes} onChange={e => setHeader(h => ({ ...h, observacoes: e.target.value }))} className="h-16 text-sm" /></Field>
        <p className="text-[11px] text-muted-foreground">PA-1: este plano define a estrutura assistencial. A geração de escala/alocações a partir do plano será habilitada em fase posterior (PA-3).</p>
      </div>
    </fieldset>
  );
});

PlanoForm.displayName = 'PlanoForm';

export default PlanoForm;
