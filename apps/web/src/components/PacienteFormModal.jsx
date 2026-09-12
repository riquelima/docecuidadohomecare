
import React, { useState, useEffect } from 'react';
import { formatNome, formatTelefone, formatEmail, formatCPF, formatCEP, formatEndereco, formatUF } from '@/lib/inputFormatters';
import { buscarCEP } from '@/lib/cepLookup';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';
import BaseModal from '@/components/BaseModal';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Badge, Button, Field, Input, Select, Textarea, Checkbox, DatePicker } from '@/design-system';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { uiFeedbackService } from '@/lib/uiFeedbackService';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import { contratos as contratosSvc } from '@/services/contratosService'; // A0.3: DAL — Fase C, Grupo 2 (leitura da Fonte Oficial)
import { STATUS_CONTRATO as STATUS_CONTRATO_OFICIAL } from '@/lib/contratosShared'; // Fase C1, Grupo 5 (DEC-010) — vocabulário oficial de contratos.status
// TASK-COMERCIAL-002: sincronização de Contrato + Config. Faturamento a partir do
// cadastro de paciente via comercialEngine — única implementação da regra,
// compartilhada com ConfigFinanceiraPage e o Workflow de Conversão de Proposta
// (ver sincronizarComercial, abaixo).
import { comercialEngine, CE_ERROR_CODES, mapearTipoCobrancaLegado } from '@/services/comercialService';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
// M1: catálogos do Motor de Escalas — carregados do banco com fallback legado
import { useEscalaCatalogos } from '@/hooks/useEscalaCatalogos';
// M2: EscalaValidator — validação de configuração de escala antes de salvar
import { validarTipoAtendimento, formatarMensagemErro } from '@/services/escalaEngineService';


const toFloat = (v) => parseFloat((v || '0').toString().replace(',', '.')) || 0;

// Formata número para exibição (ex: 13330.00 → "13.330,00")
const fmtNum = (v) => v ? new Intl.NumberFormat('pt-BR', {minimumFractionDigits:2,maximumFractionDigits:2}).format(toFloat(v)) : '';
const fmt = formatCurrency; // P4 alias → @/lib/formatters
// Converte input com máscara para float string (ex: "13.330,00" → "13330.00")
const parseMask = (str) => { const raw = str.replace(/\D/g,''); return raw ? (parseInt(raw)/100).toFixed(2) : ''; };
// Input monetário com máscara
const MoneyInput = ({value, onChange, placeholder='R$ 0,00'}) => (
  <Input
    value={fmtNum(value)}
    onChange={e=>onChange(parseMask(e.target.value))}
    onFocus={e=>e.target.select()}
    placeholder={placeholder}
    className="text-right font-medium tabular-nums"
  />
);

// M1: TIPOS_ATENDIMENTO removido — carregado dinamicamente via useEscalaCatalogos() em TabGeral
const TIPOS_COBRANCA = {
  mensal:'Mensal',quinzenal:'Quinzenal',semanal:'Semanal',diario:'Diário (Pós Plantão)',
  por_hora:'Por Hora',por_plantao:'Por Plantão',pacote:'Pacote Fechado',personalizada:'Personalizada'
};
// Fase C1, Grupo 5 (DEC-010, 2026-07-14): vocabulário LEGADO de
// `pacientes.status_contrato` — congelado (sem novas escritas). Mantido só
// para exibir registros antigos sem contrato vinculado (fallback fail-open).
// 'renovacao' não é um estado do domínio contratual — é um EVENTO do ciclo de
// vida do contrato, já implementado pelo WF-018 (Renovação Contratual), que
// atualiza vigencia_fim e mantém o contrato em 'vigente'. Por isso não ganha
// correspondente em STATUS_CONTRATO_OFICIAL (contratosShared.js).
const STATUS_CONTRATO_LEGADO = { ativo:'Ativo',suspenso:'Suspenso',encerrado:'Encerrado',renovacao:'Em Renovação (legado)' };

// Wave 6 Fase 1 — swap mecânico p/ DS Badge.
const TOM_STATUS_CONTRATO = {
  rascunho: 'attention',
  enviado: 'attention',
  assinado: 'attention',
  vigente: 'positive',
  suspenso: 'attention',
  encerrado: 'neutral',
};
const TOM_STATUS_CONTRATO_LEGADO = {
  ativo: 'positive',
  suspenso: 'attention',
  encerrado: 'neutral',
  renovacao: 'attention',
};

/**
 * TASK-COMERCIAL-002 — sincroniza Contrato + Configuração de Faturamento a partir dos
 * dados comerciais preenchidos no cadastro de paciente, delegando toda a
 * criação/atualização/validação de duplicidade ao comercialEngine (única
 * implementação da regra na plataforma — ver lib/comercialEngine). Esta função é
 * apenas a tradução do formato legado de `pacientes` (tipo_cobranca) para o formato
 * nativo do engine (base_calculo/ciclo), mais a decisão de UX de quais avisos
 * mostrar. Escrita ADITIVA: os campos legados em `pacientes` continuam gravados
 * normalmente (payloadNovo, em handleSubmit) — os motores de cálculo que ainda leem
 * esses campos (IMPACT-001) não são alterados. Falha aqui nunca bloqueia o
 * cadastro/edição do paciente (fail-open).
 */
async function sincronizarComercial(pacienteId, fd) {
  if (!fd.tipo_cobranca) return; // sem dado comercial → pré-cadastro/avaliação, nada a criar

  const config = mapearTipoCobrancaLegado(fd);
  if (!config) {
    toast.warning('Forma de cobrança não é migrada automaticamente — configure o contrato manualmente em Configuração Financeira.');
    return;
  }

  const resultado = await comercialEngine.sincronizarContrato({
    pacienteId,
    contrato: {
      numero: fd.numero_contrato,
      cliente_pagador: fd.responsavel_financeiro,
      vigencia_inicio: fd.inicio_vigencia || fd.data_inicio_contrato || undefined,
      // Fase C (Grupo 2, 2026-07-14): vigencia_fim agora também sincronizada
      // com o Contrato (Fonte Oficial) — antes só numero/vigencia_inicio
      // eram enviados. status/data_assinatura permanecem fora (Grupo 5,
      // bloqueado — ligados ao ciclo de vida contratual, não a este sync).
      vigencia_fim: fd.fim_vigencia || fd.data_fim_contrato || undefined,
    },
    config,
    origem: 'paciente_form',
  });

  if (!resultado.ok) {
    if (resultado.erro.codigo === CE_ERROR_CODES.COM003) {
      console.warn(`[TASK-COMERCIAL-002] Paciente ${pacienteId}: ${resultado.erro.mensagem}`, resultado.erro);
      toast.warning('Este paciente tem mais de um contrato ativo — a configuração financeira não foi sincronizada automaticamente. Verifique em Configuração Financeira.');
    } else {
      console.error('[TASK-COMERCIAL-002] Falha ao sincronizar Contrato/Configuração Financeira:', resultado.erro);
      toast.warning('Paciente salvo, mas houve falha ao sincronizar Contrato/Configuração Financeira. Configure manualmente se necessário.');
    }
  }
}
const DIAS_SEMANA = [
  {key:'seg',label:'Segunda-feira'},{key:'ter',label:'Terça-feira'},{key:'qua',label:'Quarta-feira'},
  {key:'qui',label:'Quinta-feira'},{key:'sex',label:'Sexta-feira'},{key:'sab',label:'Sábado'},{key:'dom',label:'Domingo'}
];
const TURNOS_DIA = ['Diurno','Noturno','24h','Folga'];
const EQUIPAMENTOS_OPCOES = [
  'Cama Hospitalar','Colchão Pneumático','Concentrador de Oxigênio','Cilindro de Oxigênio',
  'Aspirador de Secreção','Suporte de Soro','Cadeira de Rodas','Cadeira de Banho','Outros'
];

const EMPTY = () => ({
  nome:'',status:'ativo',valor_diario:'',observacoes:'',cpf:'',telefone:'',email:'',
  cep:'',endereco:'',numero:'',complemento:'',cidade:'',uf:'',
  data_nascimento:'',sexo:'',diagnostico:'',tipo_atendimento:'',escala_personalizada:{},
  tipo_cobranca:'',valor_contrato_mensal:'',valor_quinzenal:'',valor_semanal:'',valor_hora:'',
  horas_contratadas:'',valor_plantao_diurno:'',valor_plantao_noturno:'',valor_plantao_24h:'',
  valor_pacote_total:'',pacote_data_inicio:'',pacote_data_fim:'',cobranca_auto_pos_plantao:false,
  dia_fechamento:'',dia_faturamento:'',dia_vencimento:'',regra_cobranca_personalizada:'',
  dia_fechamento_q1:'',dia_vencimento_q1:'',dia_inicio_q2:'',dia_fechamento_q2:'',dia_vencimento_q2:'',
  percentual_imposto:'',responsavel_financeiro:'',cpf_responsavel:'',telefone_responsavel:'',
  whatsapp_responsavel:'',email_responsavel:'',parentesco_cliente:'',numero_contrato:'',
  status_contrato:'',status_contrato_oficial:'',data_assinatura:'',inicio_vigencia:'',fim_vigencia:'',
  data_inicio_contrato:'',data_fim_contrato:'',equipamentos_locados:[]
});

const dti = (v) => v ? v.split('T')[0] : '';

const fromRecord = (r) => ({
  nome:r.nome||'',status:r.status||'ativo',valor_diario:r.valor_diario?.toString()||'',
  observacoes:r.observacoes||'',cpf:r.cpf||'',telefone:r.telefone||'',email:r.email||'',
  cep:r.cep||'',endereco:r.endereco||'',numero:r.numero||'',complemento:r.complemento||'',
  cidade:r.cidade||'',uf:r.uf||'',
  data_nascimento:dti(r.data_nascimento),sexo:r.sexo||'',
  diagnostico:r.diagnostico||'',tipo_atendimento:r.tipo_atendimento||'',
  escala_personalizada: (() => { try { return typeof r.escala_personalizada === 'string' ? JSON.parse(r.escala_personalizada) : (r.escala_personalizada||{}); } catch(e) { return {}; }})(),tipo_cobranca:r.tipo_cobranca||'',
  valor_contrato_mensal:r.valor_contrato_mensal?.toString()||'',
  valor_quinzenal:r.valor_quinzenal?.toString()||'',valor_semanal:r.valor_semanal?.toString()||'',
  valor_hora:r.valor_hora?.toString()||'',horas_contratadas:r.horas_contratadas?.toString()||'',
  valor_plantao_diurno:r.valor_plantao_diurno?.toString()||'',
  valor_plantao_noturno:r.valor_plantao_noturno?.toString()||'',
  valor_plantao_24h:r.valor_plantao_24h?.toString()||'',
  valor_pacote_total:r.valor_pacote_total?.toString()||'',
  pacote_data_inicio:dti(r.pacote_data_inicio),pacote_data_fim:dti(r.pacote_data_fim),
  cobranca_auto_pos_plantao:r.cobranca_auto_pos_plantao||false,
  dia_fechamento:r.dia_fechamento?.toString()||'',dia_faturamento:r.dia_faturamento?.toString()||'',
  dia_vencimento:r.dia_vencimento?.toString()||'',
  dia_fechamento_q1:r.dia_fechamento_q1||'',dia_vencimento_q1:r.dia_vencimento_q1||'',
  dia_inicio_q2:r.dia_inicio_q2||'',dia_fechamento_q2:r.dia_fechamento_q2||'',dia_vencimento_q2:r.dia_vencimento_q2||'',
  regra_cobranca_personalizada:r.regra_cobranca_personalizada||'',
  percentual_imposto:r.percentual_imposto?.toString()||'',
  responsavel_financeiro:r.responsavel_financeiro||'',cpf_responsavel:r.cpf_responsavel||'',
  telefone_responsavel:r.telefone_responsavel||'',whatsapp_responsavel:r.whatsapp_responsavel||'',
  email_responsavel:r.email_responsavel||'',
  // Fase C1 (Fonte Oficial Única, Grupo 1): `parentesco_cliente` é o campo
  // oficial (migration 046/EPIC-CRM-002, acompanha `pacientes.cliente_id`).
  // Fallback para o legado `parentesco_responsavel` apenas para registros
  // antigos que ainda não passaram pelo backfill da migration 122.
  parentesco_cliente:r.parentesco_cliente||r.parentesco_responsavel||'',
  numero_contrato:r.numero_contrato||'',status_contrato:r.status_contrato||'',status_contrato_oficial:'',
  data_assinatura:dti(r.data_assinatura),inicio_vigencia:dti(r.inicio_vigencia),
  fim_vigencia:dti(r.fim_vigencia),data_inicio_contrato:dti(r.data_inicio_contrato),
  data_fim_contrato:dti(r.data_fim_contrato),
  equipamentos_locados: (() => { try { const v = r.equipamentos_locados; return Array.isArray(v) ? v : (typeof v === 'string' ? JSON.parse(v) : []); } catch(e) { return []; }})()
});

// ─── Abas ─────────────────────────────────────────────────────────────────────

// 2026-07-30 (Frente 7 — hardening / ADR-DS-011): alias local `F` removido.
// Era um apelido de conveniência que já delegava 100% para `Field` do DS
// (nenhuma lógica própria além de `col2` → `className="sm:col-span-2"`) —
// wrapper temporário comprovadamente desnecessário agora que `Field` é a
// convenção única e explícita (ADR-DS-011). Todas as ~47 chamadas abaixo
// foram trocadas para `<Field ...>` direto; `col2` virou
// `className="sm:col-span-2"` inline nos 6 pontos que usavam a variante.

const TabGeral = ({fd, set, hc}) => {
  // M1: tipos de atendimento do banco (fallback automático para dict legado)
  const { tiposAtendimento } = useEscalaCatalogos();
  const [cepLoading, setCepLoading] = React.useState(false);
  const cepRequestRef = React.useRef(0);
  const cepDebounceRef = React.useRef(null);
  const idade = (() => {
    if (!fd.data_nascimento) return null;
    const n=new Date(fd.data_nascimento),h=new Date();
    let i=h.getFullYear()-n.getFullYear();
    const m=h.getMonth()-n.getMonth();
    if(m<0||(m===0&&h.getDate()<n.getDate()))i--;
    return i>=0?i:null;
  })();

  React.useEffect(() => {
    return () => {
      if (cepDebounceRef.current) clearTimeout(cepDebounceRef.current);
    };
  }, []);

  const handleCepChange = (e) => {
    hc(e);
    const digits = e.target.value.replace(/\D/g, '');
    const rawValue = e.target.value;
    if (cepDebounceRef.current) clearTimeout(cepDebounceRef.current);

    if (digits.length === 8) {
      const requestId = ++cepRequestRef.current;
      cepDebounceRef.current = setTimeout(() => {
        setCepLoading(true);
        buscarCEP(rawValue)
          .then(result => {
            if (cepRequestRef.current !== requestId) return;
            if (result) {
              set(p => ({ ...p, endereco: result.endereco || p.endereco, cidade: result.cidade || p.cidade, uf: result.uf || p.uf }));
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
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Field label="Nome Completo *" className="sm:col-span-2"><Input name="nome" value={fd.nome} onChange={hc} placeholder="Nome do paciente" /></Field>
      <Field label="CPF"><Input name="cpf" value={fd.cpf} onChange={hc} placeholder="000.000.000-00" /></Field>
      <Field label="Telefone"><Input name="telefone" value={fd.telefone} onChange={hc} placeholder="(00) 90000-0000" /></Field>
      <Field label="E-mail"><Input name="email" type="email" value={fd.email} onChange={hc} placeholder="email@exemplo.com" /></Field>
      <Field label="Sexo">
        <Select value={fd.sexo} onChange={v=>set(p=>({...p,sexo:v}))} placeholder="Selecione...">
          <Select.Option value="feminino">Feminino</Select.Option><Select.Option value="masculino">Masculino</Select.Option><Select.Option value="outro">Outro</Select.Option>
        </Select>
      </Field>
      <Field label="Data de Nascimento">
        <div className="flex items-center gap-2">
          <DatePicker name="data_nascimento" value={fd.data_nascimento} onChange={(value) => hc({ target: { name: 'data_nascimento', value } })}/>
          {idade!==null&&<span className="text-sm font-semibold text-muted-foreground whitespace-nowrap">{idade} anos</span>}
        </div>
      </Field>
      {/* C22 (GAP-OSE-001): "Alta" e "Óbito" passam a ser selecionáveis.
          O campo `pacientes.status` é um select cujo vocabulário sempre
          incluiu `alta` e `obito` (medido no schema real), e o
          `WFE_STATUS_MAP` logo abaixo já roteia os dois para
          ALTA_PACIENTE/OBITO_PACIENTE desde que foi escrito. Só a lista de
          opções desta tela não os oferecia — então os dois workflows eram
          INALCANÇÁVEIS pela interface, e todo o ciclo de vida assistencial
          era, na prática, código morto. `suspenso` e `internado` também
          existem no schema e ficam de fora aqui por escopo do C22. */}
      <Field label="Status">
        <Select value={fd.status} onChange={v=>set(p=>({...p,status:v}))}>
          <Select.Option value="ativo">Ativo</Select.Option>
          <Select.Option value="inativo">Inativo</Select.Option>
          <Select.Option value="alta">Alta</Select.Option>
          <Select.Option value="obito">Óbito</Select.Option>
        </Select>
      </Field>
      <Field label="CEP">
        <div className="relative">
          <Input name="cep" value={fd.cep} onChange={handleCepChange} placeholder="00000-000" />
          {cepLoading && <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />}
        </div>
      </Field>
      <Field label="Endereço"><Input name="endereco" value={fd.endereco} onChange={hc} placeholder="Rua, avenida..."/></Field>
      <Field label="Número"><Input name="numero" value={fd.numero} onChange={hc} placeholder="Nº"/></Field>
      <Field label="Complemento"><Input name="complemento" value={fd.complemento} onChange={hc} placeholder="Apto, bloco..."/></Field>
      <Field label="Cidade"><Input name="cidade" value={fd.cidade} onChange={hc} placeholder="Cidade"/></Field>
      <Field label="UF"><Input name="uf" value={fd.uf} onChange={hc} placeholder="UF" maxLength={2}/></Field>
      <Field label="Diagnóstico / Condição Clínica" className="sm:col-span-2"><Textarea name="diagnostico" value={fd.diagnostico} onChange={hc} className="min-h-[70px]" placeholder="Diagnóstico principal..."/></Field>
      <Field label="Observações Gerais" className="sm:col-span-2"><Textarea name="observacoes" value={fd.observacoes} onChange={hc} className="min-h-[70px]"/></Field>
    </div>
  );
};

const DIAS_SEMANA_COMPLETO = [
  {key:'seg',label:'Segunda-feira',short:'Seg'},
  {key:'ter',label:'Terça-feira',short:'Ter'},
  {key:'qua',label:'Quarta-feira',short:'Qua'},
  {key:'qui',label:'Quinta-feira',short:'Qui'},
  {key:'sex',label:'Sexta-feira',short:'Sex'},
  {key:'sab',label:'Sábado',short:'Sáb'},
  {key:'dom',label:'Domingo',short:'Dom'},
];

const TabAtendimento = ({fd, set}) => {
  // M1: mesma fonte única de dados usada em TabGeral (hook centralizado, sem duplicar catálogo)
  const { tiposAtendimento } = useEscalaCatalogos();
  const esc = fd.escala_personalizada || {};
  const diasSelecionados = DIAS_SEMANA_COMPLETO.filter(d => esc[d.key] && esc[d.key] !== 'Folga');
  const totalPlantoes = diasSelecionados.length;

  const toggleDia = (diaKey) => {
    set(p => {
      const atual = p.escala_personalizada?.[diaKey];
      const novoEsc = { ...p.escala_personalizada };
      if (!atual || atual === 'Folga') {
        // Determina turno padrão baseado no tipo de atendimento
        const tipo = p.tipo_atendimento;
        const turno = tipo?.includes('noturno') ? 'Noturno' : tipo === '24_horas' ? '24h' : 'Diurno';
        novoEsc[diaKey] = turno;
      } else {
        novoEsc[diaKey] = 'Folga';
      }
      return { ...p, escala_personalizada: novoEsc };
    });
  };

  const setTurno = (diaKey, turno) => {
    set(p => ({ ...p, escala_personalizada: { ...p.escala_personalizada, [diaKey]: turno } }));
  };

  const selecionarTodos = (turno) => {
    const novoEsc = {};
    DIAS_SEMANA_COMPLETO.forEach(d => { novoEsc[d.key] = turno; });
    set(p => ({ ...p, escala_personalizada: novoEsc }));
  };

  const limparTodos = () => {
    const novoEsc = {};
    DIAS_SEMANA_COMPLETO.forEach(d => { novoEsc[d.key] = 'Folga'; });
    set(p => ({ ...p, escala_personalizada: novoEsc }));
  };

  return (
    <div className="space-y-5">
      {/* Tipo de atendimento */}
      <Field label="Tipo de Atendimento Contratado">
        <Select value={fd.tipo_atendimento} onChange={v=>set(p=>({...p,tipo_atendimento:v}))} placeholder="Selecione...">
          {tiposAtendimento.filter(t => t.ativo).map(t=><Select.Option key={t.codigo} value={t.codigo}>{t.nome}</Select.Option>)}
        </Select>
      </Field>

      {/* Grade semanal — sempre visível */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          {/* 2026-07-30 (Frente 3 — Precisa de cuidado, documentado, NÃO
              migrado): mantido como <Label> legado DELIBERADAMENTE — é o
              título de uma seção (par com botões de ação "Todos Diurno/
              Noturno/24h/Limpar"), não o rótulo de um único controle
              bindável; `Field` não se aplica aqui (mesmo caso documentado em
              TransicaoComercialDialog.jsx/LeadViewModal.jsx no domínio
              Comercial). */}
          <Label>Grade Semanal de Atendimento</Label>
          <div className="flex gap-1">
            <Button type="button" variant="outline" size="compact" className="text-xs"
              onClick={() => selecionarTodos('Diurno')}>Todos Diurno</Button>
            <Button type="button" variant="outline" size="compact" className="text-xs"
              onClick={() => selecionarTodos('Noturno')}>Todos Noturno</Button>
            <Button type="button" variant="outline" size="compact" className="text-xs"
              onClick={() => selecionarTodos('24h')}>Todos 24h</Button>
            <Button type="button" variant="ghost" size="compact" className="text-xs text-muted-foreground"
              onClick={limparTodos}>Limpar</Button>
          </div>
        </div>

        {/* Botões de dia */}
        <div className="grid grid-cols-7 gap-1">
          {DIAS_SEMANA_COMPLETO.map(d => {
            const turno = esc[d.key];
            const ativo = turno && turno !== 'Folga';
            const cor = turno === 'Diurno' ? 'bg-amber-100 border-amber-400 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
              : turno === 'Noturno' ? 'bg-blue-100 border-blue-400 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
              : turno === '24h' ? 'bg-purple-100 border-purple-400 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
              : 'bg-muted border-border text-muted-foreground';
            return (
              <button key={d.key} type="button"
                onClick={() => toggleDia(d.key)}
                className={`rounded-lg border-2 p-2 text-center transition-all ${cor} ${ativo ? 'shadow-sm' : 'opacity-50'}`}>
                <p className="text-xs font-bold">{d.short}</p>
                <p className="text-[10px] mt-0.5">{turno && turno !== 'Folga' ? turno : 'Folga'}</p>
              </button>
            );
          })}
        </div>

        {/* Seleção de turno por dia ativo */}
        {diasSelecionados.length > 0 && (
          <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Ajustar turno por dia:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {diasSelecionados.map(d => (
                <div key={d.key} className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium w-28">{d.label}</span>
                  <div className="flex gap-1">
                    {TURNOS_DIA.filter(t => t !== 'Folga').map(t => (
                      <button key={t} type="button"
                        onClick={() => setTurno(d.key, t)}
                        className={`text-xs px-2 py-1 rounded border transition-colors ${esc[d.key]===t
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-card text-muted-foreground border-border hover:border-primary/50'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Resumo */}
        {totalPlantoes > 0 && (
          <div className="rounded-lg bg-muted/30 border px-3 py-2 text-xs text-muted-foreground flex items-center gap-4">
            <span>✅ <strong className="text-foreground">{totalPlantoes} dia{totalPlantoes!==1?'s':''}</strong> por semana</span>
            <span>≈ <strong className="text-foreground">{(totalPlantoes*4.3).toFixed(0)} plantões</strong>/mês</span>
            {fd.valor_diario&&<span>Custo/mês previsto: <strong className="text-foreground">{fmt(toFloat(fd.valor_diario)*totalPlantoes*4.3)}</strong></span>}
          </div>
        )}
      </div>
    </div>
  );
};

const TabFinanceiro = ({fd, set}) => {
  const tc = fd.tipo_cobranca;
  const hoje = new Date();
  const diasMesAtual = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();

  const recMensal = (() => {
    if(tc==='mensal') return toFloat(fd.valor_contrato_mensal);
    if(tc==='quinzenal') return toFloat(fd.valor_quinzenal)*2;
    if(tc==='semanal') return toFloat(fd.valor_semanal)*4.3;
    if(tc==='por_hora') return toFloat(fd.valor_hora)*toFloat(fd.horas_contratadas)*diasMesAtual;
    if(tc==='pacote'){const d1=new Date(fd.pacote_data_inicio),d2=new Date(fd.pacote_data_fim);const m=isNaN(d1)||isNaN(d2)?1:Math.max(1,(d2-d1)/(1000*60*60*24*30));return toFloat(fd.valor_pacote_total)/m;}
    return toFloat(fd.valor_diario)*diasMesAtual;
  })();
  const I=(l,n,v,ph)=><Field label={l}><Input type="number" step="0.01" min="0" value={v} onChange={e=>set(p=>({...p,[n]:e.target.value}))} placeholder={ph||"0.00"}/></Field>;
  const D=(l,n,v)=><Field label={l}><Input type="number" min="1" max="31" value={v} onChange={e=>set(p=>({...p,[n]:e.target.value}))} placeholder="Ex: 5"/></Field>;
  return (
    <div className="space-y-4">
      <Field label="Forma de Cobrança">
        <Select value={fd.tipo_cobranca} onChange={v=>set(p=>({...p,tipo_cobranca:v}))} placeholder="Selecione...">
          {Object.entries(TIPOS_COBRANCA).map(([k,l])=><Select.Option key={k} value={k}>{l}</Select.Option>)}
        </Select>
      </Field>
      {tc==='mensal'&&<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label="Valor Mensal (R$)">
          <Input
            value={fd.valor_contrato_mensal ? new Intl.NumberFormat('pt-BR', {minimumFractionDigits:2,maximumFractionDigits:2}).format(toFloat(fd.valor_contrato_mensal)) : ''}
            onChange={e=>{const raw=e.target.value.replace(/\D/g,'');const num=raw?(parseInt(raw)/100).toFixed(2):'';set(p=>({...p,valor_contrato_mensal:num,valor_quinzenal:num?(toFloat(num)/2).toFixed(2):''}));}}
            onFocus={e=>e.target.select()} placeholder="R$ 0,00" className="text-right font-medium tabular-nums"
          />
        </Field>
        {D('Dia de Faturamento (fechamento)','dia_faturamento',fd.dia_faturamento)}
        {D('Dia de Vencimento (pagamento)','dia_vencimento',fd.dia_vencimento)}
      </div>}
      {tc==='quinzenal'&&<div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Valor Mensal (R$)">
            <MoneyInput value={fd.valor_contrato_mensal}
              onChange={v=>set(p=>({...p,valor_contrato_mensal:v,valor_quinzenal:v?(toFloat(v)/2).toFixed(2):''}))}/>
          </Field>
          <Field label="Valor da Quinzena (R$)">
            <MoneyInput value={fd.valor_quinzenal}
              onChange={v=>set(p=>({...p,valor_quinzenal:v,valor_contrato_mensal:v?(toFloat(v)*2).toFixed(2):''}))}/>
          </Field>
        </div>
        {(fd.valor_quinzenal||fd.valor_contrato_mensal) && (
          <div className="rounded-lg border bg-primary/5 border-primary/20 p-4 space-y-3">
            <p className="font-semibold text-foreground text-sm">📅 Ciclo de faturamento quinzenal</p>
            <div className="grid grid-cols-2 gap-4">
              {/* 1ª quinzena */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-foreground">1ª quinzena</p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>Dias:</span>
                  <span className="font-medium text-foreground bg-card border rounded px-2 py-0.5">01</span>
                  <span>a</span>
                  {/* GO-LIVE-001 (B4-E-003): <select> HTML nativo trocado
                      pelo Select do Design System (já usado no resto deste
                      modal). */}
                  <Select
                    size="sm"
                    className="w-[76px]"
                    value={String(fd.dia_fechamento_q1||fd.dia_fechamento||'14')}
                    onChange={v=>set(p=>({...p,dia_fechamento_q1:v}))}>
                    {Array.from({length:28},(_,i)=>i+1).map(d=>(
                      <Select.Option key={d} value={String(d)}>{String(d).padStart(2,'0')}</Select.Option>
                    ))}
                  </Select>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>Pagamento dia:</span>
                  <Select
                    size="sm"
                    className="w-[76px]"
                    value={String(fd.dia_vencimento_q1||fd.dia_vencimento||'15')}
                    onChange={v=>set(p=>({...p,dia_vencimento_q1:v}))}>
                    {Array.from({length:31},(_,i)=>i+1).map(d=>(
                      <Select.Option key={d} value={String(d)}>{String(d).padStart(2,'0')}</Select.Option>
                    ))}
                  </Select>
                </div>
                <p className="text-xs font-bold text-positive">{fmt(toFloat(fd.valor_quinzenal))}</p>
              </div>
              {/* 2ª quinzena */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-foreground">2ª quinzena</p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>Dias:</span>
                  {/* GO-LIVE-001 (B4-E-003): <select> HTML nativo trocado
                      pelo Select do Design System. */}
                  <Select
                    size="sm"
                    className="w-[76px]"
                    value={String(fd.dia_inicio_q2||(fd.dia_fechamento_q1||fd.dia_fechamento ? String(parseInt(fd.dia_fechamento_q1||fd.dia_fechamento)+1) : '15'))}
                    onChange={v=>set(p=>({...p,dia_inicio_q2:v}))}>
                    {Array.from({length:31},(_,i)=>i+1).map(d=>(
                      <Select.Option key={d} value={String(d)}>{String(d).padStart(2,'0')}</Select.Option>
                    ))}
                  </Select>
                  <span>a</span>
                  <Select
                    size="sm"
                    className="w-[76px]"
                    value={String(fd.dia_fechamento_q2||'31')}
                    onChange={v=>set(p=>({...p,dia_fechamento_q2:v}))}>
                    {['28','29','30','31'].map(d=>(
                      <Select.Option key={d} value={d}>{d}</Select.Option>
                    ))}
                  </Select>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>Pagamento dia:</span>
                  <Select
                    size="sm"
                    className="w-[76px]"
                    value={String(fd.dia_vencimento_q2||'1')}
                    onChange={v=>set(p=>({...p,dia_vencimento_q2:v}))}>
                    {Array.from({length:31},(_,i)=>i+1).map(d=>(
                      <Select.Option key={d} value={String(d)}>{String(d).padStart(2,'0')}</Select.Option>
                    ))}
                  </Select>
                </div>
                <p className="text-xs font-bold text-positive">{fmt(toFloat(fd.valor_quinzenal))}</p>
              </div>
            </div>
            <div className="border-t border-border pt-2 text-xs text-muted-foreground">
              Total mensal: <strong className="text-foreground">{fmt(toFloat(fd.valor_contrato_mensal))}</strong>
            </div>
          </div>
        )}
      </div>}
      {tc==='semanal'&&<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Valor Mensal (R$)">
          <Input type="number" step="0.01" value={fd.valor_contrato_mensal}
            onChange={e=>{const v=e.target.value;set(p=>({...p,valor_contrato_mensal:v,valor_semanal:v?(parseFloat(v)/4.3).toFixed(2):''}))}} placeholder="0.00"/>
        </Field>
        <Field label="Valor Semanal (R$) ↔ calculado automaticamente">
          <Input type="number" step="0.01" value={fd.valor_semanal}
            onChange={e=>{const v=e.target.value;set(p=>({...p,valor_semanal:v,valor_contrato_mensal:v?(parseFloat(v)*4.3).toFixed(2):''}))}} placeholder="0.00"/>
        </Field>
        {D('Dia de Fechamento (semana)','dia_fechamento',fd.dia_fechamento)}
        {D('Dia de Vencimento','dia_vencimento',fd.dia_vencimento)}
      </div>}
      {tc==='diario'&&<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {I('Valor por Plantão (R$)','valor_diario',fd.valor_diario)}
        <Field label=" "><div className="flex items-center gap-3 pt-6"><Checkbox checked={fd.cobranca_auto_pos_plantao} onCheckedChange={v=>set(p=>({...p,cobranca_auto_pos_plantao:!!v}))}/><span className="text-sm">Cobrança automática após plantão</span></div></Field>
      </div>}
      {tc==='por_hora'&&<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{I('Valor por Hora (R$)','valor_hora',fd.valor_hora)}{I('Horas Contratadas','horas_contratadas',fd.horas_contratadas,'Ex: 12')}</div>}
      {tc==='por_plantao'&&<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">{I('Plantão Diurno (R$)','valor_plantao_diurno',fd.valor_plantao_diurno)}{I('Plantão Noturno (R$)','valor_plantao_noturno',fd.valor_plantao_noturno)}{I('Plantão 24h (R$)','valor_plantao_24h',fd.valor_plantao_24h)}</div>}
      {tc==='pacote'&&<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {I('Valor Total Pacote (R$)','valor_pacote_total',fd.valor_pacote_total)}
        <Field label="Data Inicial"><DatePicker value={fd.pacote_data_inicio} onChange={value=>set(p=>({...p,pacote_data_inicio:value}))}/></Field>
        <Field label="Data Final"><DatePicker value={fd.pacote_data_fim} onChange={value=>set(p=>({...p,pacote_data_fim:value}))}/></Field>
      </div>}
      {tc==='personalizada'&&<Field label="Regra de Cobrança"><Textarea value={fd.regra_cobranca_personalizada} onChange={e=>set(p=>({...p,regra_cobranca_personalizada:e.target.value}))} placeholder="Ex: Cobrar dia 05 e 20, ou após 10 plantões realizados..." className="min-h-[80px]"/></Field>}

      {/* Imposto */}
      <div className="rounded-lg border bg-muted/20 p-3">
        <Field label="Imposto / Tributo (%) — incide sobre a receita bruta">
          <div className="flex items-center gap-3">
            <Input type="number" step="0.01" min="0" max="100" value={fd.percentual_imposto}
              onChange={e=>set(p=>({...p,percentual_imposto:e.target.value}))} placeholder="Ex: 6" className="max-w-[120px]"/>
            {fd.percentual_imposto && toFloat(fd.percentual_imposto) > 0 && recMensal > 0 && (
              <span className="text-sm text-muted-foreground">
                = <strong className="text-foreground">{fmt(recMensal * toFloat(fd.percentual_imposto) / 100)}</strong>/mês de imposto
              </span>
            )}
          </div>
        </Field>
      </div>
      {tc&&recMensal>0&&(
        <div className="rounded-xl border bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div><p className="text-xs text-muted-foreground">Receita Mensal Est.</p><p className="font-bold text-positive">{fmt(recMensal)}</p></div>
          <div><p className="text-xs text-muted-foreground">Receita Anual Est.</p><p className="font-bold text-positive">{fmt(recMensal*12)}</p></div>
          {fd.valor_diario&&<div><p className="text-xs text-muted-foreground">Valor/Plantão</p><p className="font-bold">{fmt(toFloat(fd.valor_diario))}</p></div>}
          {fd.valor_hora&&toFloat(fd.valor_hora)>0&&<div><p className="text-xs text-muted-foreground">Valor/Hora</p><p className="font-bold">{fmt(toFloat(fd.valor_hora))}</p></div>}
        </div>
      )}
    </div>
  );
};

const TabContrato = ({fd, set}) => (
  <div className="space-y-5">
    <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Dados Contratuais</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Número do Contrato"><Input value={fd.numero_contrato} onChange={e=>set(p=>({...p,numero_contrato:e.target.value}))} placeholder="Ex: CTR-2026-001"/></Field>
        <Field label="Status do Contrato">
          {/* Fase C1, Grupo 5 (DEC-010, 2026-07-14): campo tornou-se somente
              leitura — Fonte Oficial passa a ser `contratos.status`, gerido
              pelo ciclo de vida jurídico do contrato (Rascunho→Enviado→
              Assinado→Vigente→Suspenso/Encerrado), não mais editável aqui.
              `pacientes.status_contrato` está congelado (ver handleSubmit).
              Fallback para o rótulo legado apenas quando não há contrato
              vinculado (registros antigos). */}
          {fd.status_contrato_oficial ? (
            <div className="flex h-9 items-center">
              <Badge tone={TOM_STATUS_CONTRATO[fd.status_contrato_oficial] || 'neutral'}>
                {STATUS_CONTRATO_OFICIAL[fd.status_contrato_oficial] || fd.status_contrato_oficial}
              </Badge>
            </div>
          ) : fd.status_contrato ? (
            <div className="flex h-9 items-center gap-2">
              <Badge tone={TOM_STATUS_CONTRATO_LEGADO[fd.status_contrato] || 'neutral'}>{STATUS_CONTRATO_LEGADO[fd.status_contrato] || fd.status_contrato}</Badge>
              <span className="text-[11px] text-muted-foreground">(legado, sem contrato vinculado)</span>
            </div>
          ) : (
            <div className="flex h-9 items-center text-xs text-muted-foreground">—</div>
          )}
        </Field>
        <Field label="Data de Assinatura"><DatePicker value={fd.data_assinatura} onChange={value=>set(p=>({...p,data_assinatura:value}))}/></Field>
        <Field label="Início da Vigência"><DatePicker value={fd.inicio_vigencia} onChange={value=>set(p=>({...p,inicio_vigencia:value}))}/></Field>
        <Field label="Fim da Vigência"><DatePicker value={fd.fim_vigencia} onChange={value=>set(p=>({...p,fim_vigencia:value}))}/></Field>
        <Field label="Início do Atendimento"><DatePicker value={fd.data_inicio_contrato} onChange={value=>set(p=>({...p,data_inicio_contrato:value}))}/></Field>
        <Field label="Previsão de Término"><DatePicker value={fd.data_fim_contrato} onChange={value=>set(p=>({...p,data_fim_contrato:value}))}/></Field>
      </div>
    </div>
    <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Responsável Financeiro</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Nome" className="sm:col-span-2"><Input value={fd.responsavel_financeiro} onChange={e=>set(p=>({...p,responsavel_financeiro:formatNome(e.target.value)}))} placeholder="Nome completo"/></Field>
        <Field label="CPF"><Input value={fd.cpf_responsavel} onChange={e=>set(p=>({...p,cpf_responsavel:formatCPF(e.target.value)}))} placeholder="000.000.000-00"/></Field>
        <Field label="Grau de Parentesco"><Input value={fd.parentesco_cliente} onChange={e=>set(p=>({...p,parentesco_cliente:e.target.value}))} placeholder="Ex: Filho(a), Cônjuge..."/></Field>
        <Field label="Telefone"><Input value={fd.telefone_responsavel} onChange={e=>set(p=>({...p,telefone_responsavel:formatTelefone(e.target.value)}))} placeholder="(00) 90000-0000"/></Field>
        <Field label="WhatsApp"><Input value={fd.whatsapp_responsavel} onChange={e=>set(p=>({...p,whatsapp_responsavel:formatTelefone(e.target.value)}))} placeholder="(00) 90000-0000"/></Field>
        <Field label="E-mail" className="sm:col-span-2"><Input type="email" value={fd.email_responsavel} onChange={e=>set(p=>({...p,email_responsavel:formatEmail(e.target.value)}))} placeholder="email@exemplo.com"/></Field>
      </div>
    </div>
  </div>
);

const TabEquipamentos = ({fd, set}) => {
  const eq = fd.equipamentos_locados||[];
  const total = eq.reduce((s,e)=>s+(parseFloat(e.valor_locacao)||0),0);
  const add = ()=>set(p=>({...p,equipamentos_locados:[...(p.equipamentos_locados||[]),{item:'',quantidade:1,data_instalacao:'',valor_locacao:'',observacao:''}]}));
  const upd = (i,f,v)=>set(p=>{const a=[...(p.equipamentos_locados||[])];a[i]={...a[i],[f]:v};return{...p,equipamentos_locados:a};});
  const rm = (i)=>set(p=>({...p,equipamentos_locados:p.equipamentos_locados.filter((_,j)=>j!==i)}));
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><p className="text-sm font-medium">Equipamentos e Materiais Locados</p>{total>0&&<p className="text-xs text-muted-foreground">Total mensal: <span className="font-semibold">{fmt(total)}</span></p>}</div>
        <Button type="button" variant="outline" size="compact" onClick={add}><Plus className="h-4 w-4"/>Adicionar</Button>
      </div>
      {eq.length===0&&<div className="rounded-xl border-2 border-dashed p-8 text-center text-muted-foreground text-sm">Nenhum equipamento. Clique em "Adicionar".</div>}
      {eq.map((e,i)=>(
        <div key={i} className="rounded-xl border bg-card p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between"><Badge tone="neutral">{`Equip. ${i+1}`}</Badge><Button type="button" variant="ghost" size="icon" onClick={()=>rm(i)}><Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive"/></Button></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Item"><Select value={e.item} onChange={v=>upd(i,'item',v)} placeholder="Selecione...">{EQUIPAMENTOS_OPCOES.map(op=><Select.Option key={op} value={op}>{op}</Select.Option>)}</Select></Field>
            <Field label="Quantidade"><Input type="number" min="1" value={e.quantidade} onChange={ev=>upd(i,'quantidade',ev.target.value)}/></Field>
            <Field label="Data de Instalação"><DatePicker value={e.data_instalacao} onChange={value=>upd(i,'data_instalacao',value)}/></Field>
            <Field label="Valor Locação Mensal (R$)"><Input type="number" step="0.01" value={e.valor_locacao} onChange={ev=>upd(i,'valor_locacao',ev.target.value)} placeholder="0.00"/></Field>
            <Field label="Observação" className="sm:col-span-2"><Input value={e.observacao} onChange={ev=>upd(i,'observacao',ev.target.value)} placeholder="Fabricante, modelo..."/></Field>
          </div>
        </div>
      ))}
    </div>
  );
};

const TabHistorico = ({historico}) => {
  const h = (() => { try { return Array.isArray(historico) ? historico : JSON.parse(historico||'[]'); } catch(e) { return []; }})();
  if(h.length===0) return <div className="text-center text-muted-foreground py-8 text-sm">Nenhuma alteração registrada.</div>;
  return (
    <div className="space-y-2">
      {h.slice().reverse().map((e,i)=>(
        <div key={i} className="rounded-lg border bg-card p-3 text-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="font-medium">{e.campo}</span>
            <span className="text-xs text-muted-foreground">{new Date(e.data).toLocaleString('pt-BR')}</span>
          </div>
          <p className="text-xs text-muted-foreground">Por: <span className="font-medium">{e.usuario}</span> · De: <span className="line-through">{e.anterior||'—'}</span> → <span className="font-medium text-foreground">{e.novo||'—'}</span></p>
        </div>
      ))}
    </div>
  );
};

const PacienteFormModal = ({ isOpen, onClose, onSuccess, initialData = null, readOnly = false }) => {
  const { currentUser } = useAuth();
  const [fd, setFd] = useState(EMPTY());
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('geral');
  const submittingRef = React.useRef(false);

  useEffect(() => {
    if (isOpen) { setTab('geral'); setFd(initialData ? fromRecord(initialData) : EMPTY()); submittingRef.current = false; }
  }, [isOpen, initialData]);

  // Fase C (Grupo 2, Fonte Oficial Única, 2026-07-14): assim que o modal abre
  // para edição, busca o contrato mais recente do paciente (mesmo padrão de
  // `ComercialTab.jsx` no Workspace — `contratosSvc.listar` por paciente_id,
  // ordenado por criação, sem filtrar por status) e sobrescreve os campos
  // contratuais/vigência com o valor oficial, assim que a busca resolver.
  // `fromRecord` já preencheu esses campos com o legado de `pacientes` (efeito
  // acima, síncrono) — isto aqui só troca pelo valor oficial quando existir,
  // preservando a UX (campo aparece preenchido imediatamente; corrige-se
  // depois, sem "piscar" para vazio). `data_assinatura` também é lido daqui
  // (leitura-apenas — a escrita continua em `pacientes`, sem alteração).
  //
  // Fase C1, Grupo 5 (DEC-010, 2026-07-14): `status_contrato_oficial` também
  // é lido daqui (`c.status`, vocabulário oficial rascunho/enviado/assinado/
  // vigente/suspenso/encerrado). É só leitura/exibição — `pacientes.
  // status_contrato` está congelado (não recebe mais escrita, ver
  // handleSubmit). Quando não há contrato vinculado, a UI cai no fallback do
  // rótulo legado (`status_contrato`), preservando a UX para registros antigos.
  useEffect(() => {
    if (!isOpen || !initialData?.id) return;
    let cancelado = false;
    (async () => {
      try {
        const contratos = await contratosSvc.listar({ filter: `paciente_id = "${initialData.id}"`, sort: '-created' });
        const c = contratos?.[0];
        if (!c || cancelado) return;
        setFd((prev) => ({
          ...prev,
          numero_contrato: c.numero || prev.numero_contrato,
          inicio_vigencia: dti(c.vigencia_inicio) || prev.inicio_vigencia,
          fim_vigencia: dti(c.vigencia_fim) || prev.fim_vigencia,
          data_inicio_contrato: dti(c.vigencia_inicio) || prev.data_inicio_contrato,
          data_fim_contrato: dti(c.vigencia_fim) || prev.data_fim_contrato,
          data_assinatura: dti(c.data_assinatura) || prev.data_assinatura,
          status_contrato_oficial: c.status || prev.status_contrato_oficial,
        }));
      } catch (e) {
        console.error('[PacienteFormModal] Falha ao buscar contrato vinculado (Fase C, Grupo 2/5):', e);
        // Fail-open: mantém os valores legados já exibidos por fromRecord — nunca bloqueia o formulário.
      }
    })();
    return () => { cancelado = true; };
  }, [isOpen, initialData?.id]);

  const FORMATTERS_MAP = {
    nome: formatNome, telefone: formatTelefone, telefone_responsavel: formatTelefone,
    whatsapp_responsavel: formatTelefone, email: formatEmail, email_responsavel: formatEmail,
    cpf: formatCPF, cpf_responsavel: formatCPF, cep: formatCEP, endereco: formatEndereco,
    responsavel_financeiro: formatNome, uf: formatUF, cidade: formatNome,
  };
  const hc = (e) => {
    const { name, value } = e.target;
    const formatter = FORMATTERS_MAP[name];
    setFd(p => ({ ...p, [name]: formatter ? formatter(value) : value }));
  };

  const handleSubmit = async () => {
    if (submittingRef.current) return; // bloqueia duplo clique
    if (!fd.nome.trim()) { toast.error('Nome é obrigatório.'); setTab('geral'); return; }

    // M2: validar tipo_atendimento via EscalaValidator
    // Aviso (não erro) — paciente pode ser cadastrado antes de configurar o tipo
    if (fd.tipo_atendimento) {
      const valTA = validarTipoAtendimento(
        { codigo: fd.tipo_atendimento, nome: fd.tipo_atendimento, turnos_ids: ['__skip__'] },
        // __skip__ evita o aviso "sem turnos" — turnos são gerenciados no catálogo, não no form
      );
      if (!valTA.valido) {
        toast.error(formatarMensagemErro(valTA.erros[0]));
        setTab('geral');
        return;
      }
    } else if (fd.status === 'ativo') {
      // Paciente ativo sem tipo de atendimento — aviso sem bloquear
      toast.warning('[ESC019] Paciente ativo sem Tipo de Atendimento. A geração de escala não será possível até que seja configurado.');
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const n=(v)=>v?parseFloat(v.toString().replace(',','.'))||null:null;
      const d=(v)=>v||null;
      const s=(v)=>v||null;

      const payloadBase = {
        nome: fd.nome, status: fd.status,
        valor_diario: n(fd.valor_diario), observacoes: s(fd.observacoes),
        cpf: s(fd.cpf), telefone: s(fd.telefone), email: s(fd.email),
        cep: s(fd.cep), endereco: s(fd.endereco), numero: s(fd.numero),
        complemento: s(fd.complemento), cidade: s(fd.cidade), uf: s(fd.uf),
        dia_faturamento: n(fd.dia_faturamento), dia_vencimento: n(fd.dia_vencimento),
        responsavel_financeiro: s(fd.responsavel_financeiro),
        horas_contratadas: n(fd.horas_contratadas),
        percentual_imposto: n(fd.percentual_imposto),
      };

      const payloadNovo = {
        tipo_atendimento: s(fd.tipo_atendimento),
        escala_personalizada: JSON.stringify(fd.escala_personalizada || {}),
        tipo_cobranca: s(fd.tipo_cobranca),
        valor_contrato_mensal: n(fd.valor_contrato_mensal), valor_quinzenal: n(fd.valor_quinzenal),
        valor_semanal: n(fd.valor_semanal), valor_hora: n(fd.valor_hora),
        valor_plantao_diurno: n(fd.valor_plantao_diurno), valor_plantao_noturno: n(fd.valor_plantao_noturno),
        valor_plantao_24h: n(fd.valor_plantao_24h), valor_pacote_total: n(fd.valor_pacote_total),
        pacote_data_inicio: d(fd.pacote_data_inicio), pacote_data_fim: d(fd.pacote_data_fim),
        cobranca_auto_pos_plantao: fd.cobranca_auto_pos_plantao,
        dia_fechamento: n(fd.dia_fechamento),
        regra_cobranca_personalizada: s(fd.regra_cobranca_personalizada),
        data_nascimento: d(fd.data_nascimento), sexo: s(fd.sexo) || null, diagnostico: s(fd.diagnostico),
        cpf_responsavel: s(fd.cpf_responsavel), telefone_responsavel: s(fd.telefone_responsavel),
        whatsapp_responsavel: s(fd.whatsapp_responsavel), email_responsavel: s(fd.email_responsavel),
        // Fase C1 (Fonte Oficial Única, Grupo 1): grava exclusivamente no
        // campo oficial `parentesco_cliente`. `parentesco_responsavel`
        // (legado) deixa de ser escrito a partir daqui — os registros
        // antigos já foram migrados pela migration 122; a coluna legada
        // fica congelada (não removida) até a homologação deste grupo.
        parentesco_cliente: s(fd.parentesco_cliente),
        // Fase C1 (Fonte Oficial Única, Grupo 2, 2026-07-14): numero_contrato/
        // inicio_vigencia/fim_vigencia/data_inicio_contrato/data_fim_contrato
        // deixam de ser gravados aqui — a Fonte Oficial passa a ser
        // `contratos.numero`/`vigencia_inicio`/`vigencia_fim`, sincronizada
        // via `sincronizarComercial` (comercialEngine.sincronizarContrato,
        // estendido nesta fase para também enviar vigencia_fim). Colunas
        // legadas ficam congeladas em `pacientes` (não removidas).
        // `status_contrato` deixou de ser gravado aqui (Fase C1, Grupo 5,
        // DEC-010, 2026-07-14) — Fonte Oficial passa a ser `contratos.status`,
        // já gerido pelo ciclo de vida jurídico do contrato (workflows de
        // envio/assinatura/ativação) e exibido somente-leitura na aba
        // Contrato (ver TabContrato). Coluna legada congelada, não removida.
        // `data_assinatura` continua gravada exatamente como antes (só a
        // leitura foi migrada, no Grupo 2) — não faz parte do escopo da
        // DEC-010, que tratou exclusivamente do campo `status_contrato`.
        data_assinatura: d(fd.data_assinatura),
        equipamentos_locados: JSON.stringify(fd.equipamentos_locados || []),
        historico_alteracoes: JSON.stringify([]),
      };

      if (initialData) {
        const histRaw = initialData.historico_alteracoes;
        const hist = (() => { try { return Array.isArray(histRaw) ? [...histRaw] : JSON.parse(histRaw||'[]'); } catch(e) { return []; }})();
        // 'status_contrato' removido deste diff (Fase C1, Grupo 5, DEC-010):
        // o campo não é mais editável pelo usuário neste formulário (ver
        // TabContrato — somente leitura, sourced de contratos.status), logo
        // rastrear sua "alteração" aqui deixaria de fazer sentido.
        ['valor_contrato_mensal','tipo_cobranca','tipo_atendimento'].forEach(campo => {
          const ant = (initialData[campo]?.toString() || '');
          const nv = ((fd[campo] || '').toString());
          if (ant !== nv) hist.push({ campo, anterior: ant, novo: nv, data: new Date().toISOString(), usuario: currentUser?.email || 'Sistema' });
        });
        payloadNovo.historico_alteracoes = JSON.stringify(hist);
      }

      const isEdit = !!initialData?.id;

      // W1.1: interceptar transições de status → WorkflowEngine (Alta, Óbito, Suspensão, Cancelamento)
      if (isEdit && initialData?.status && initialData.status !== fd.status) {
        const WFE_STATUS_MAP = {
          alta:      'ALTA_PACIENTE',
          obito:     'OBITO_PACIENTE',
          suspenso:  'SUSPENSAO_PACIENTE',
          cancelado: 'CANCELAMENTO_CONTRATO',
        };
        const wfId = WFE_STATUS_MAP[fd.status];
        if (wfId) {
          try {
            const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
            const wfRes = await wfe.executar(WORKFLOW_IDS[wfId], {
              pacienteId:  initialData.id,
              paciente:    initialData,
              motivo:      fd.observacoes || `Transição para ${fd.status}`,
              dataEfetiva: new Date().toISOString().slice(0, 10),
            });
            if (!wfRes.ok) {
              toast.error(wfRes.erro?.mensagem || `Falha ao registrar transição para "${fd.status}"`);
              return;
            }
            const labels = { alta: 'Alta', obito: 'Óbito', suspenso: 'Suspensão', cancelado: 'Cancelamento' };
            toast.success(`${labels[fd.status] || fd.status} registrado`);
            // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos.
            // Aqui é o caso mais crítico do sistema: estes workflows (alta,
            // óbito, suspensão, cancelamento) concluem mesmo quando a
            // validação de transição não roda ou os acertos financeiros não
            // são calculados. Sem esta linha o operador vê só
            // "Óbito registrado" e nada mais.
            uiFeedbackService.avisosDeWorkflow(wfRes);
            onSuccess(); onClose();
            return;
          } catch (wfErr) {
            // WFE indisponível — fall-through para o save direto (fail-open)
            //
            // GAP-WF-007 (registrado no C26, NÃO corrigido — é a decisão em
            // aberto nº 20 de `docs/governanca/DECISOES_PENDENTES.md`).
            // Medido: este catch não tem `return`. Se o `await import(...)`
            // acima falhar (ex.: chunk load error depois de um deploy), a
            // execução cai no save direto abaixo e grava
            // `pacientes.status = 'alta'|'obito'` sem NADA do ciclo de vida:
            // sem a reivindicação atômica de `paciente_transicao_estado`
            // (C24), sem cancelar atendimentos futuros, sem encerrar o
            // contrato, sem auditoria e sem publicar `PacienteEstadoAlterado`.
            // Em seguida `sincronizarComercial` roda e pode criar/atualizar
            // `config_faturamento` — a única forma pela qual uma alta ou um
            // óbito chegam perto de uma collection financeira. Ainda assim NÃO
            // é faturamento (PD-04): configuração não é lançamento, e nenhum
            // recebimento, pagamento ou competência nasce daqui.
            //
            // Só a EXCEÇÃO cai aqui; `wfRes.ok === false` retorna acima.
            // Fechar este caminho é decisão de produto (fail-open × fail-closed),
            // fora do escopo do C26.
            toast.warning('Não foi possível registrar a transição. Salvando status diretamente.');
          }
        }
      }

      // A0.3: via service
      const op = (p) => isEdit
        ? pacientesSvc.atualizar(initialData.id, p)
        : pacientesSvc.criar(p);

      const salvo = await op({ ...payloadBase, ...payloadNovo });
      // TASK-COMERCIAL-001: sincroniza Contrato + Config. Faturamento (aditivo,
      // fail-open — ver sincronizarComercial). Não altera o retorno nem o fluxo desta
      // função; qualquer falha aqui já é tratada internamente.
      await sincronizarComercial(isEdit ? initialData.id : salvo.id, fd);
      toast.success(isEdit ? 'Paciente atualizado!' : 'Paciente cadastrado!');
      onSuccess(); onClose();
    } catch(err) {
      console.error('Erro ao salvar paciente:', err);
      toast.error(getPbErrorMessage(err, 'Erro ao salvar paciente.'));
      submittingRef.current = false;
    }
    finally { setLoading(false); }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={readOnly ? `Visualizar — ${initialData?.nome || ''}` : initialData?`Editar — ${initialData.nome}`:'Novo Paciente'}
      size="lg"
      loading={loading}
      footer={readOnly ? (
        <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
      ) : (
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" onClick={handleSubmit} disabled={loading}>
            {loading&&<Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
            {initialData?'Salvar Alterações':'Cadastrar Paciente'}
          </Button>
        </>
      )}
    >
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid w-full grid-cols-6 text-xs">
            <TabsTrigger value="geral">Dados</TabsTrigger>
            <TabsTrigger value="atend">Escala Cliente</TabsTrigger>
            <TabsTrigger value="fin">Financeiro</TabsTrigger>
            <TabsTrigger value="cont">Contrato</TabsTrigger>
            <TabsTrigger value="equip">Equipamentos</TabsTrigger>
            <TabsTrigger value="hist">Histórico</TabsTrigger>
          </TabsList>
          {/* readOnly (modo "Visualizar", 2026-07-12): <fieldset disabled>
              desabilita nativamente todos os inputs/selects/botões/checkbox
              descendentes de uma vez, sem precisar tocar em cada campo dos
              6 tabs abaixo — inclusive os componentes do design system
              (Select/Checkbox/DatePicker do Radix), que renderizam como
              <button>/<input> nativos por baixo. display:contents (via
              className="contents") faz o <fieldset> não interferir em
              nenhum layout/grid existente. O navegador aplica cursor
              "not-allowed" a todo campo desabilitado por padrão — em modo
              Visualizar isso pesava visualmente em cada hover; `!cursor-default`
              (só quando readOnly) sobrescreve, sem mexer no modo de edição
              normal (onde campos individualmente desabilitados devem manter
              o cursor padrão do navegador). */}
          <fieldset disabled={readOnly} className={readOnly ? 'contents [&_*]:!cursor-default' : 'contents'}>
            <div className="mt-4 min-h-[350px]">
              <TabsContent value="geral"><TabGeral fd={fd} set={setFd} hc={hc}/></TabsContent>
              <TabsContent value="atend"><TabAtendimento fd={fd} set={setFd}/></TabsContent>
              <TabsContent value="fin"><TabFinanceiro fd={fd} set={setFd}/></TabsContent>
              <TabsContent value="cont"><TabContrato fd={fd} set={setFd}/></TabsContent>
              <TabsContent value="equip"><TabEquipamentos fd={fd} set={setFd}/></TabsContent>
              <TabsContent value="hist"><TabHistorico historico={initialData?.historico_alteracoes}/></TabsContent>
            </div>
          </fieldset>
        </Tabs>
    </BaseModal>
  );
};

export default PacienteFormModal;
