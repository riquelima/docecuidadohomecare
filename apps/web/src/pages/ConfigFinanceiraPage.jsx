
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
// BUSCA GLOBAL — FASE FINAL (2026-08-03): suporte aditivo a `?aba=` — as 3
// seções abaixo (`tabs`) não eram navegáveis por URL. Mesmo padrão já usado
// em ConfiguracoesPage.jsx/EscalaPage.jsx/HistoricoPage.jsx/DashboardPage.jsx.
import { useSearchParams } from 'react-router-dom';
// 2026-07-30 (Hardening Retroativo Controlado — Financeiro, Tipo B eliminado):
// `Card` importado via barrel único, não deep import — mesmo ajuste já feito
// em `PacientesPage.jsx`/`CuidadorasPage.jsx`.
import { Button, Card, Select, Badge, Tag, mapaDeCategorias, Field, Input, Skeleton, DatePicker } from '@/design-system';
import { Plus, Trash2, Pencil, Landmark, CalendarRange, FileText } from 'lucide-react';
import { toast } from 'sonner';
import PageLayout from '@/components/PageLayout';
import { BASE_CALCULO_FAT, CICLO_FAT } from '@/lib/configFinanceiraShared';
// A0.3: DAL — acesso via services
import { centrosCusto as ccSvc, competencias as compSvc, configFaturamento as cfSvc } from '@/services/financeiroService';
import { contratos as contratosSvc } from '@/services/contratosService';
import * as pacientesSvc from '@/services/pacientesService';
import { formatNome } from '@/lib/inputFormatters';
// TASK-COMERCIAL-002: criação de contrato+config passa pelo comercialEngine —
// única implementação da regra, compartilhada com PacienteFormModal e o Workflow
// de Conversão de Proposta. cfSvc/contratosSvc continuam usados para leitura
// (listagem) nesta página.
import { comercialEngine, CE_ERROR_CODES } from '@/services/comercialService';
// UI Polish Program — Fase 1, Wave 1.1 (2026-07-30): adicionada confirmação de
// exclusão (C2) — antes as 3 exclusões desta página (Centros de Custo,
// Competências, Contratos) não tinham nenhuma confirmação.
import BaseConfirmDialog from '@/components/BaseConfirmDialog';

const fmtData = (d) => d ? new Date(`${String(d).slice(0,10)}T12:00:00`).toLocaleDateString('pt-BR') : '-';
const num = (v) => (v === '' || v == null) ? null : parseFloat(String(v).replace(',', '.'));

// ─── Centros de Custo ─────────────────────────────────────────────────────────
const SecaoCentros = () => {
  const [lista, setLista] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ nome: '', codigo: '', ativo: true });

  const load = useCallback(async () => {
    setLoading(true);
    try { setLista(await ccSvc.listar({ sort: 'nome' })); } // A0.3: via service
    catch { toast.error('Erro ao carregar centros de custo (migrations aplicadas?).'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const salvar = async () => {
    if (!form.nome.trim()) { toast.error('Informe o nome.'); return; }
    try {
      await ccSvc.criar({ ...form, origem: 'manual' }); // A0.3: via service
      toast.success('Centro de custo criado!');
      setForm({ nome: '', codigo: '', ativo: true });
      load();
    } catch { toast.error('Erro ao salvar.'); }
  };
  const [centroParaExcluir, setCentroParaExcluir] = useState(null);
  const [excluindoCentro, setExcluindoCentro] = useState(false);
  const excluir = (c) => setCentroParaExcluir(c); // A0.3: via service
  const confirmarExclusaoCentro = async () => {
    if (!centroParaExcluir) return;
    setExcluindoCentro(true);
    try {
      await ccSvc.deletar(centroParaExcluir.id);
      load();
      setCentroParaExcluir(null);
    } catch { toast.error('Erro ao excluir.'); }
    finally { setExcluindoCentro(false); }
  };

  return (
    <>
    <Card>
      <Card.Header>
        <span className="flex items-center gap-2 text-base font-semibold leading-none tracking-tight"><Landmark className="h-4 w-4" /> Centros de Custo</span>
      </Card.Header>
      <Card.Body className="space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Nome"><Input value={form.nome} onChange={e => setForm(p => ({ ...p, nome: formatNome(e.target.value) }))} placeholder="Ex: Home Care SP" className="w-48" /></Field>
          <Field label="Código"><Input value={form.codigo} onChange={e => setForm(p => ({ ...p, codigo: e.target.value }))} placeholder="Ex: HC-SP" className="w-32" /></Field>
          <Button variant="primary" size="compact" onClick={salvar}><Plus className="h-4 w-4" /> Adicionar</Button>
        </div>
        {loading ? <Skeleton delay={0} className="h-20 w-full" /> : lista.length === 0 ? (
          <p className="text-sm text-muted-foreground py-3">Nenhum centro de custo cadastrado.</p>
        ) : (
          <div className="space-y-1.5">
            {lista.map(c => (
              <div key={c.id} className="flex items-center justify-between rounded-lg border bg-card px-3 py-2">
                <span className="text-sm">{c.nome} {c.codigo && <span className="text-muted-foreground text-xs">({c.codigo})</span>} {c.ativo === false && <Badge tone="neutral" className="ml-1">Inativo</Badge>}</span>
                <Button variant="ghost" size="icon" onClick={() => excluir(c)}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
              </div>
            ))}
          </div>
        )}
      </Card.Body>
    </Card>
    <BaseConfirmDialog
      isOpen={!!centroParaExcluir}
      onClose={() => setCentroParaExcluir(null)}
      onConfirm={confirmarExclusaoCentro}
      title="Excluir centro de custo"
      description={centroParaExcluir ? `Excluir o centro de custo "${centroParaExcluir.nome}"? Esta ação não pode ser desfeita.` : ''}
      confirmLabel="Excluir"
      loadingLabel="Excluindo..."
      loading={excluindoCentro}
      variant="destructive"
    />
    </>
  );
};

// ─── Competências ───────────────────────────────────────────────────────────
// Conjunto fechado (ver Select.Option abaixo): faturamento | pagamento.
const TIPO_COMPETENCIA_CATEGORIAS = mapaDeCategorias(['faturamento', 'pagamento']);

const SecaoCompetencias = () => {
  const [lista, setLista] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ tipo: 'faturamento', label: '', data_inicio: '', data_fim: '', status: 'aberta' });

  const load = useCallback(async () => {
    setLoading(true);
    try { setLista(await compSvc.listar({ sort: '-data_inicio' })); } // A0.3: via service
    catch { toast.error('Erro ao carregar competências (migrations aplicadas?).'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const salvar = async () => {
    if (!form.data_inicio || !form.data_fim) { toast.error('Informe início e fim da competência.'); return; }
    try {
      await compSvc.criar({ ...form, origem: 'manual' }); // A0.3: via service
      toast.success('Competência criada!');
      setForm({ tipo: 'faturamento', label: '', data_inicio: '', data_fim: '', status: 'aberta' });
      load();
    } catch { toast.error('Erro ao salvar.'); }
  };
  const [competenciaParaExcluir, setCompetenciaParaExcluir] = useState(null);
  const [excluindoCompetencia, setExcluindoCompetencia] = useState(false);
  const excluir = (c) => setCompetenciaParaExcluir(c); // A0.3: via service
  const confirmarExclusaoCompetencia = async () => {
    if (!competenciaParaExcluir) return;
    setExcluindoCompetencia(true);
    try {
      await compSvc.deletar(competenciaParaExcluir.id);
      load();
      setCompetenciaParaExcluir(null);
    } catch { toast.error('Erro ao excluir.'); }
    finally { setExcluindoCompetencia(false); }
  };

  return (
    <>
    <Card>
      <Card.Header>
        <span className="flex items-center gap-2 text-base font-semibold leading-none tracking-tight"><CalendarRange className="h-4 w-4" /> Competências</span>
      </Card.Header>
      <Card.Body className="space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-36">
            <Field label="Tipo">
              <Select value={form.tipo} onChange={v => setForm(p => ({ ...p, tipo: v }))}>
                <Select.Option value="faturamento">Faturamento</Select.Option><Select.Option value="pagamento">Pagamento</Select.Option>
              </Select>
            </Field>
          </div>
          <Field label="Rótulo"><Input value={form.label} onChange={e => setForm(p => ({ ...p, label: e.target.value }))} placeholder="Ex: 20/05–19/06" className="w-40" /></Field>
          <Field label="Início"><DatePicker value={form.data_inicio} onChange={value => setForm(p => ({ ...p, data_inicio: value }))} /></Field>
          <Field label="Fim"><DatePicker value={form.data_fim} onChange={value => setForm(p => ({ ...p, data_fim: value }))} /></Field>
          <Button variant="primary" size="compact" onClick={salvar}><Plus className="h-4 w-4" /> Adicionar</Button>
        </div>
        {loading ? <Skeleton delay={0} className="h-20 w-full" /> : lista.length === 0 ? (
          <p className="text-sm text-muted-foreground py-3">Nenhuma competência cadastrada.</p>
        ) : (
          <div className="space-y-1.5">
            {lista.map(c => (
              <div key={c.id} className="flex items-center justify-between rounded-lg border bg-card px-3 py-2">
                <span className="text-sm">
                  <Tag category={TIPO_COMPETENCIA_CATEGORIAS[c.tipo] ?? 1} className="mr-2 capitalize">{c.tipo}</Tag>
                  {c.label || `${fmtData(c.data_inicio)} – ${fmtData(c.data_fim)}`}
                  <span className="text-muted-foreground text-xs ml-2">{fmtData(c.data_inicio)} a {fmtData(c.data_fim)}</span>
                  {c.status && <Badge tone="neutral" className="ml-2">{c.status}</Badge>}
                </span>
                <Button variant="ghost" size="icon" onClick={() => excluir(c)}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
              </div>
            ))}
          </div>
        )}
      </Card.Body>
    </Card>
    <BaseConfirmDialog
      isOpen={!!competenciaParaExcluir}
      onClose={() => setCompetenciaParaExcluir(null)}
      onConfirm={confirmarExclusaoCompetencia}
      title="Excluir competência"
      description={competenciaParaExcluir ? `Excluir a competência "${competenciaParaExcluir.label || (fmtData(competenciaParaExcluir.data_inicio) + ' – ' + fmtData(competenciaParaExcluir.data_fim))}"? Esta ação não pode ser desfeita.` : ''}
      confirmLabel="Excluir"
      loadingLabel="Excluindo..."
      loading={excluindoCompetencia}
      variant="destructive"
    />
    </>
  );
};

// ─── Contratos & Faturamento ────────────────────────────────────────────────
const SecaoContratos = () => {
  const [pacientes, setPacientes] = useState([]);
  const [pacienteId, setPacienteId] = useState('');
  const [contratos, setContratos] = useState([]);
  const [configs, setConfigs] = useState({}); // contrato_id -> config_faturamento
  const [loading, setLoading] = useState(false);
  // form de novo contrato + faturamento
  const [form, setForm] = useState({
    numero: '', cliente_pagador: '', vigencia_inicio: '', status: 'ativo',
    base_calculo: 'valor_fixo', ciclo: 'mensal', gatilho_data: 'dia_do_mes',
    dia_vencimento: '', valor_fixo: '',
  });

  useEffect(() => {
    pacientesSvc.listarAtivos({ sort: 'nome' }).then(setPacientes).catch(() => {}); // A0.3: via service
  }, []);

  const load = useCallback(async () => {
    if (!pacienteId) { setContratos([]); setConfigs({}); return; }
    setLoading(true);
    try {
      // A0.3: via services
      const cts = await contratosSvc.listar({ filter: `paciente_id = "${pacienteId}"`, sort: '-created' }); // PERF-030b
      setContratos(cts);
      // PERF-N+1-002: busca todas as configs do paciente de uma vez (1 req HTTP)
      const ctIds = cts.map(ct => ct.id);
      const map = {};
      if (ctIds.length > 0) {
        const filterIds = ctIds.map(id => `contrato_id = "${id}"`).join(' || ');
        const cfItems = await cfSvc.listarPorContratos(`(${filterIds}) && ativo = true`).catch(() => []);
        for (const cf of cfItems) {
          // keepfirst — sort: -created garante a mais recente por contrato
          if (!map[cf.contrato_id]) map[cf.contrato_id] = cf;
        }
      }
      setConfigs(map);
    } catch { toast.error('Erro ao carregar contratos (migrations aplicadas?).'); }
    finally { setLoading(false); }
  }, [pacienteId]);
  useEffect(() => { load(); }, [load]);

  const salvar = async () => {
    if (!pacienteId) { toast.error('Selecione um paciente.'); return; }
    // TASK-COMERCIAL-002: via comercialEngine (única implementação da regra de
    // criação comercial — antes esta função duplicava a lógica também presente no
    // Workflow de Conversão de Proposta e em PacienteFormModal).
    const resultado = await comercialEngine.criarContratoCompleto({
      pacienteId,
      contrato: { numero: form.numero, cliente_pagador: form.cliente_pagador, vigencia_inicio: form.vigencia_inicio || undefined, status: form.status },
      config: {
        base_calculo: form.base_calculo, ciclo: form.ciclo, gatilho_data: form.gatilho_data,
        dia_vencimento: num(form.dia_vencimento),
        valor_fixo: form.base_calculo === 'valor_fixo' ? num(form.valor_fixo) : null,
        vigencia_inicio: form.vigencia_inicio || undefined,
      },
      origem: 'manual',
    });
    if (!resultado.ok) {
      if (resultado.erro.codigo === CE_ERROR_CODES.COM005) {
        toast.error('Este paciente já tem um contrato ativo. Encerre-o antes de criar um novo, ou edite a configuração existente.');
      } else {
        toast.error('Erro ao salvar contrato.');
      }
      return;
    }
    toast.success('Contrato + faturamento criados!');
    setForm({ numero: '', cliente_pagador: '', vigencia_inicio: '', status: 'ativo', base_calculo: 'valor_fixo', ciclo: 'mensal', gatilho_data: 'dia_do_mes', dia_vencimento: '', valor_fixo: '' });
    load();
  };
  // GAP-UI-005 (CICLO 14): edição da configuração já existente.
  //
  // Até aqui esta seção só sabia CRIAR e EXCLUIR. Para um paciente que já tem
  // contrato ativo, `criarContratoCompleto` responde COM005 sugerindo "edite a
  // configuração existente" — uma ação que a tela não oferecia. Consequência
  // medida no CICLO 13: `dia_vencimento` nascia 0 na ativação do contrato e
  // nenhum operador conseguia corrigi-lo; a apuração ficava sem vencimento e o
  // fechamento passou a ser (corretamente) bloqueado por um dado que a
  // interface não deixava resolver.
  //
  // `comercialEngine.atualizarContratoCompleto` já existia e não tinha nenhum
  // consumidor de UI. É ele que este formulário usa.
  const [editando, setEditando] = useState(null); // { contratoId, ...campos }
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  const abrirEdicao = (ct, cf) => setEditando({
    contratoId: ct.id,
    numero: ct.numero || '',
    cliente_pagador: ct.cliente_pagador || '',
    base_calculo: cf?.base_calculo || 'valor_fixo',
    ciclo: cf?.ciclo || 'mensal',
    dia_vencimento: cf?.dia_vencimento ? String(cf.dia_vencimento) : '',
    valor_fixo: cf?.valor_fixo ? String(cf.valor_fixo) : '',
  });

  const salvarEdicao = async () => {
    if (!editando) return;
    const dia = editando.dia_vencimento === '' ? null : parseInt(editando.dia_vencimento, 10);
    if (dia !== null && (!Number.isFinite(dia) || dia < 1 || dia > 31)) {
      toast.error('Dia de vencimento deve ser um número entre 1 e 31.');
      return;
    }
    setSalvandoEdicao(true);
    try {
      const resultado = await comercialEngine.atualizarContratoCompleto({
        pacienteId,
        // Mantém o contrato alinhado à config: o dia impresso nos documentos
        // gerados vem de `contratos.dia_vencimento` (GAP-UI-006).
        contrato: { numero: editando.numero, cliente_pagador: editando.cliente_pagador, dia_vencimento: dia },
        config: {
          base_calculo: editando.base_calculo,
          ciclo: editando.ciclo,
          dia_vencimento: dia,
          valor_fixo: editando.base_calculo === 'valor_fixo' ? num(editando.valor_fixo) : null,
        },
        origem: 'manual',
      });
      if (!resultado.ok) {
        toast.error(`Não foi possível salvar: ${resultado.erro?.mensagem || 'erro desconhecido'}`);
        return;
      }
      toast.success('Configuração de faturamento atualizada.');
      setEditando(null);
      load();
    } catch (e) {
      toast.error(`Erro ao salvar a configuração: ${e.message}`);
    } finally {
      setSalvandoEdicao(false);
    }
  };

  const [contratoParaExcluir, setContratoParaExcluir] = useState(null);
  const [excluindoContrato, setExcluindoContrato] = useState(false);
  const excluir = (ct) => setContratoParaExcluir(ct); // A0.3: via service
  const confirmarExclusaoContrato = async () => {
    if (!contratoParaExcluir) return;
    setExcluindoContrato(true);
    try {
      await contratosSvc.deletar(contratoParaExcluir.id);
      load();
      setContratoParaExcluir(null);
    } catch { toast.error('Erro ao excluir.'); }
    finally { setExcluindoContrato(false); }
  };

  return (
    <>
    <Card>
      <Card.Header>
        <span className="flex items-center gap-2 text-base font-semibold leading-none tracking-tight"><FileText className="h-4 w-4" /> Contratos & Faturamento</span>
      </Card.Header>
      <Card.Body className="space-y-3">
        <div className="max-w-sm">
          <Field label="Paciente / Cliente">
            <Select value={pacienteId} onChange={setPacienteId} placeholder="Selecione o paciente...">
              {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
            </Select>
          </Field>
        </div>

        {pacienteId && (
          <>
            <div className="rounded-lg border border-dashed p-3 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Novo contrato + regra de faturamento</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Field label="Nº Contrato"><Input value={form.numero} onChange={e => setForm(p => ({ ...p, numero: e.target.value }))} /></Field>
                <Field label="Pagador"><Input value={form.cliente_pagador} onChange={e => setForm(p => ({ ...p, cliente_pagador: formatNome(e.target.value) }))} placeholder="Quem paga" /></Field>
                <Field label="Início Vigência"><DatePicker value={form.vigencia_inicio} onChange={value => setForm(p => ({ ...p, vigencia_inicio: value }))} /></Field>
                <Field label="Status">
                  <Select value={form.status} onChange={v => setForm(p => ({ ...p, status: v }))}>
                    <Select.Option value="ativo">Ativo</Select.Option><Select.Option value="suspenso">Suspenso</Select.Option><Select.Option value="encerrado">Encerrado</Select.Option>
                  </Select>
                </Field>
                <Field label="Base">
                  <Select value={form.base_calculo} onChange={v => setForm(p => ({ ...p, base_calculo: v }))}>
                    {BASE_CALCULO_FAT.map(o => <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>)}
                  </Select>
                </Field>
                <Field label="Ciclo">
                  <Select value={form.ciclo} onChange={v => setForm(p => ({ ...p, ciclo: v }))}>
                    {CICLO_FAT.map(o => <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>)}
                  </Select>
                </Field>
                <Field label="Dia Vencimento"><Input type="number" value={form.dia_vencimento} onChange={e => setForm(p => ({ ...p, dia_vencimento: e.target.value }))} placeholder="ex: 25" /></Field>
                {form.base_calculo === 'valor_fixo' && (
                  <Field label="Valor fixo (R$)"><Input value={form.valor_fixo} onChange={e => setForm(p => ({ ...p, valor_fixo: e.target.value }))} placeholder="0,00" /></Field>
                )}
              </div>
              <Button variant="primary" size="compact" onClick={salvar}><Plus className="h-4 w-4" /> Criar contrato</Button>
            </div>

            {loading ? <Skeleton delay={0} className="h-20 w-full" /> : contratos.length === 0 ? (
              <p className="text-sm text-muted-foreground py-3">Nenhum contrato para este paciente.</p>
            ) : (
              <div className="space-y-1.5">
                {contratos.map(ct => {
                  const cf = configs[ct.id];
                  const emEdicao = editando?.contratoId === ct.id;
                  return (
                    <div key={ct.id} className="rounded-lg border bg-card px-3 py-2">
                      <div className="flex items-center justify-between">
                        <div className="text-sm">
                          <span className="font-medium">{ct.numero || 'Contrato'}</span>
                          <Badge tone="neutral" className="ml-2">{ct.status || 'ativo'}</Badge>
                          {ct.vigencia_inicio && <span className="text-muted-foreground text-xs ml-2">desde {fmtData(ct.vigencia_inicio)}</span>}
                          {cf && <span className="text-muted-foreground text-xs ml-2">· {cf.base_calculo} / {cf.ciclo}{cf.dia_vencimento ? ` · vence dia ${cf.dia_vencimento}` : ' · sem dia de vencimento'}{cf.valor_fixo ? ` · R$ ${cf.valor_fixo}` : ''}</span>}
                        </div>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" title="Editar faturamento"
                            onClick={() => (emEdicao ? setEditando(null) : abrirEdicao(ct, cf))}>
                            <Pencil className="h-4 w-4 text-muted-foreground" />
                          </Button>
                          <Button variant="ghost" size="icon" title="Excluir contrato" onClick={() => excluir(ct)}>
                            <Trash2 className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </div>
                      </div>

                      {emEdicao && (
                        <div className="mt-3 border-t pt-3 space-y-2">
                          <p className="text-xs font-medium text-muted-foreground">Editar contrato + regra de faturamento</p>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <Field label="Nº Contrato">
                              <Input value={editando.numero} onChange={e => setEditando(p => ({ ...p, numero: e.target.value }))} />
                            </Field>
                            <Field label="Pagador">
                              <Input value={editando.cliente_pagador} onChange={e => setEditando(p => ({ ...p, cliente_pagador: formatNome(e.target.value) }))} />
                            </Field>
                            <Field label="Base">
                              <Select value={editando.base_calculo} onChange={v => setEditando(p => ({ ...p, base_calculo: v }))}>
                                {BASE_CALCULO_FAT.map(o => <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>)}
                              </Select>
                            </Field>
                            <Field label="Ciclo">
                              <Select value={editando.ciclo} onChange={v => setEditando(p => ({ ...p, ciclo: v }))}>
                                {CICLO_FAT.map(o => <Select.Option key={o.value} value={o.value}>{o.label}</Select.Option>)}
                              </Select>
                            </Field>
                            <Field
                              label="Dia Vencimento"
                              hint="Define a data de vencimento do Recebimento gerado no fechamento da Competência."
                            >
                              <Input type="number" min="1" max="31" value={editando.dia_vencimento}
                                onChange={e => setEditando(p => ({ ...p, dia_vencimento: e.target.value }))} placeholder="1 a 31" />
                            </Field>
                            {editando.base_calculo === 'valor_fixo' && (
                              <Field label="Valor fixo (R$)">
                                <Input value={editando.valor_fixo} onChange={e => setEditando(p => ({ ...p, valor_fixo: e.target.value }))} placeholder="0,00" />
                              </Field>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button variant="primary" size="compact" onClick={salvarEdicao} disabled={salvandoEdicao}>
                              {salvandoEdicao ? 'Salvando...' : 'Salvar alterações'}
                            </Button>
                            <Button variant="outline" size="compact" onClick={() => setEditando(null)} disabled={salvandoEdicao}>Cancelar</Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </Card.Body>
    </Card>
    <BaseConfirmDialog
      isOpen={!!contratoParaExcluir}
      onClose={() => setContratoParaExcluir(null)}
      onConfirm={confirmarExclusaoContrato}
      title="Excluir contrato"
      description={contratoParaExcluir ? `Excluir o contrato "${contratoParaExcluir.numero || 'Contrato'}"? Esta ação não pode ser desfeita.` : ''}
      confirmLabel="Excluir"
      loadingLabel="Excluindo..."
      loading={excluindoContrato}
      variant="destructive"
    />
    </>
  );
};

const ConfigFinanceiraPage = () => {
  const tabs = [
    { id: 'contratos', label: 'Contratos & Faturamento' },
    { id: 'competencias', label: 'Competências' },
    { id: 'centros', label: 'Centros de Custo' },
  ];
  // BUSCA GLOBAL — FASE FINAL (2026-08-03): leitura inicial de `?aba=` +
  // sincronização no clique, mesma lógica já usada em ConfiguracoesPage.jsx.
  const [searchParams, setSearchParams] = useSearchParams();
  const abaDaUrl = searchParams.get('aba');
  const [secao, setSecaoState] = useState(
    tabs.some((t) => t.id === abaDaUrl) ? abaDaUrl : 'contratos',
  );
  useEffect(() => {
    const valido = tabs.some((t) => t.id === abaDaUrl);
    const alvo = valido ? abaDaUrl : 'contratos';
    setSecaoState((atual) => (atual === alvo ? atual : alvo));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abaDaUrl]);
  const setSecao = (id) => {
    setSecaoState(id);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('aba', id);
      return next;
    }, { replace: true });
  };
  // DS-022 FASE 2 — restaurado na Fase 3 (11/09/2026). A página voltou a
  // receber título/ícone/subtítulo por `PageLayout`, que é o único ponto de
  // chamada autorizado de `usePageHeader()` fora das 2 exceções formais
  // (LoginPage, PacienteWorkspacePage). A prop `breadcrumbs`, passada aqui
  // desde 2026-07-17, foi REMOVIDA de `usePageHeader` e de `PageLayout` na
  // DS-022 FASE 1 (2026-08-03) e já era inerte — por isso o `secaoAtivaLabel`,
  // que só a alimentava, sai junto. Nenhuma mudança de comportamento.
  return (
    <>
      <Helmet><title>Configuração Financeira</title></Helmet>
      <PageLayout
        title="Configuração Financeira"
        icon={Landmark}
        subtitle="Fundação do módulo financeiro (V1): contratos, regras de faturamento, competências e centros de custo. A geração de faturas/pagamentos virá em fases seguintes."
      >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {tabs.map(t => (
            <Button key={t.id} variant={secao === t.id ? 'primary' : 'outline'} size="compact" onClick={() => setSecao(t.id)}>{t.label}</Button>
          ))}
        </div>
        {secao === 'contratos' && <SecaoContratos />}
        {secao === 'competencias' && <SecaoCompetencias />}
        {secao === 'centros' && <SecaoCentros />}
      </div>
      </PageLayout>
    </>
  );
};

export default ConfigFinanceiraPage;
