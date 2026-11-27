import React, { useState, useEffect, useMemo } from 'react';
import { uiFeedbackService } from '@/lib/uiFeedbackService';
import { Badge, Button, Select, Field, Input, Textarea, RadioGroup, RadioGroupItem, DatePicker } from '@/design-system';
import { Loader2, MapPin, FileText, Pencil, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';
import { capitalizarFrases } from '@/lib/inputFormatters';
import { estudoComercialService } from '@/services/estudoComercialService';
import { visitaTecnicaService } from '@/services/visitaTecnicaService';
import WizardLayout from '@/components/wizard';
import { useFocusModeLock } from '@/design-system/overlay/useFocusModeLock.js';

/**
 * VisitaTecnicaWizard — EPIC-CRM-003 (Jornada Comercial Guiada), Bloco 2.
 * Migrado para `WizardLayout` na Fase 2 do Wizard Design System (ADR-011)
 * — era a implementação-fonte que o `WizardLayout` generalizou na Fase 1;
 * agora consome a própria generalização, provando que ela é reutilizável
 * fora do Lead.
 *
 * "Assistente de Avaliação Comercial": conduz o usuário por 3 fases em tela
 * cheia — Visita Técnica (10 passos) → Avaliação Técnica (5 passos) →
 * Resumo Executivo. Nunca uma tela "Visitas Técnicas" independente — só
 * abre a partir de um Lead.
 *
 * Decisão de arquitetura desta migração: as fases "visita" e "avaliacao"
 * (guiadas por passos, com progresso/validação) usam `WizardLayout
 * variant="fullscreen"`. A fase "resumo" (tela terminal, não-linear, com
 * ações "Revisar Avaliação"/"Revisar Visita"/"Gerar Proposta") **permanece
 * como tela própria**, fora do `WizardLayout` — forçar um resumo de
 * confirmação dentro do modelo de "etapas com Voltar/Próximo" seria uma
 * combinação artificial; o próprio Wizard Design System não obriga isso
 * (`WizardLayout` cobre o fluxo guiado, não toda tela relacionada a ele).
 *
 * Auto-preenchimento: tudo que já existe no Lead/Estudo Comercial (nome,
 * telefones, endereço, responsável) é só exibido — o usuário nunca
 * redigita. Auto-save por passo: cada "Salvar e continuar" grava o passo no
 * registro (`visitas_tecnicas` ou os campos `avaliacao_tecnica_*` do Estudo
 * Comercial) via `validate` assíncrono do passo (Fase 2 do WizardLayout) —
 * fechar no meio retoma de onde parou.
 */

const calcularIdade = (dataNasc) => {
  if (!dataNasc) return null;
  const nasc = new Date(String(dataNasc).slice(0, 10));
  if (isNaN(nasc.getTime())) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - nasc.getFullYear();
  const m = hoje.getMonth() - nasc.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
  return idade;
};

const Recap = ({ itens }) => (
  <div className="rounded-lg border bg-muted/20 p-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
    {itens.filter(([, v]) => v).map(([label, valor]) => (
      <div key={label}><span className="text-muted-foreground">{label}: </span>{valor}</div>
    ))}
    {itens.every(([, v]) => !v) && <p className="text-muted-foreground text-xs col-span-2">Nenhum dado cadastrado ainda.</p>}
  </div>
);

const StepShell = ({ titulo, dica, children }) => (
  <div className="space-y-4">
    <h3 className="text-base font-semibold">{titulo}</h3>
    {dica && (
      <div className="text-xs text-accent-foreground bg-accent/10 border border-accent/20 rounded-md px-3 py-2">
        {dica}
      </div>
    )}
    {children}
  </div>
);

const VisitaTecnicaWizard = ({ lead, onClose }) => {
  const { currentUser } = useAuth();
  const operadorId = currentUser?.email || 'Sistema';

  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState(null);

  const [estudo, setEstudo] = useState(null);
  const [visita, setVisita] = useState(null);

  // 'visita' | 'avaliacao' | 'resumo'
  const [fase, setFase] = useState('visita');
  const [stepIndex, setStepIndex] = useState(0);

  const [formVisita, setFormVisita] = useState({});
  const [formAvaliacao, setFormAvaliacao] = useState({});

  // BUGFIX (2026-08-17) — "mancha" do chrome institucional (plano/filete/
  // arco/linha de AppShell.jsx) visível sobre o cabeçalho deste wizard,
  // achado do usuário. Este componente inteiro é sempre `fixed inset-0
  // z-50` (carregando/erro/visita/avaliacao/resumo — 5 estados, só os 2 do
  // meio passam por WizardLayout) — por isso a trava fica aqui, cobrindo
  // os 5 de uma vez, e não só dentro do WizardLayout (que também ganhou o
  // mesmo fix, para os outros consumidores fullscreen do Design System).
  // Mesmo mecanismo já usado por EscalaPage.jsx ("Tela inteira").
  //
  // BUGFIX (2026-08-17, 2ª rodada) — trocado o `dispatchEvent` cru (booleano,
  // `[]` deps — só liga uma vez, no mount) por `useFocusModeLock` (contador).
  // Causa raiz do bug relatado pelo usuário ("depois que salva a avaliação
  // ainda está aparecendo a mancha"): ao trocar de fase 'avaliacao'→'resumo',
  // o `WizardLayout` interno (fase 'avaliacao') desmonta e seu próprio
  // dispatch cru mandava `false` DEPOIS que este efeito (que só roda uma vez)
  // já tinha mandado `true` — o `false` mais recente vencia e a mancha
  // reaparecia. Com o contador, a trava deste componente (ativa a vida
  // inteira do wizard) e a trava do WizardLayout interno (ativa só enquanto
  // ele está montado) se somam — só quando a ÚLTIMA soltar é que o chrome
  // volta a aparecer de verdade.
  useFocusModeLock(true);

  // ── Carregamento inicial: garante Estudo Comercial + Visita em aberto ────
  useEffect(() => {
    let cancelado = false;
    (async () => {
      setCarregando(true);
      setErroCarregar(null);
      try {
        let estudoId = lead.estudo_comercial_id;
        if (!estudoId) {
          const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
          const { leadService } = await import('@/services/leadService');
          const resultado = await wfe.executar(WORKFLOW_IDS.CONVERSAO_LEAD_EC, { leadId: lead.id, lead, operadorId });
          if (!resultado.ok) throw new Error(resultado.erro || 'Erro ao criar Estudo Comercial.');
          // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos.
          // Roda uma vez só — o workflow só é disparado quando o Lead ainda
          // não tem Estudo Comercial, e depois dele passa a ter.
          uiFeedbackService.avisosDeWorkflow(resultado);
          const leadAtualizado = await leadService.buscarPorId(lead.id);
          estudoId = leadAtualizado.estudo_comercial_id;
        }
        const [ec, vt] = await Promise.all([
          estudoId ? estudoComercialService.buscarPorId(estudoId) : Promise.resolve(null),
          visitaTecnicaService.buscarOuCriarPorLead(lead.id, operadorId),
        ]);
        if (cancelado) return;
        if (!vt.ok) throw new Error(vt.erro?.mensagem || 'Erro ao abrir Visita Técnica.');
        setEstudo(ec);
        setVisita(vt.dados);
        setFormVisita(vt.dados);
        setFormAvaliacao(ec || {});
        if (ec?.avaliacao_tecnica_concluida) setFase('resumo');
        else if (vt.dados.status === 'realizada') setFase('avaliacao');
      } catch (err) {
        if (!cancelado) setErroCarregar(getPbErrorMessage(err, 'Erro ao abrir o Assistente de Visita Técnica.'));
      } finally {
        if (!cancelado) setCarregando(false);
      }
    })();
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead.id]);

  // ── Geolocalização (Passo 4 — captura automática, silenciosa se negada) ──
  useEffect(() => {
    if (fase !== 'visita' || stepIndex !== 3) return;
    if (formVisita.latitude && formVisita.longitude) return;
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setFormVisita((f) => ({ ...f, latitude: pos.coords.latitude, longitude: pos.coords.longitude })),
      () => {}, { timeout: 5000 }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, stepIndex]);

  const setV = (campo) => (e) => setFormVisita((f) => ({ ...f, [campo]: e?.target ? e.target.value : e }));
  const setA = (campo) => (e) => setFormAvaliacao((f) => ({ ...f, [campo]: e?.target ? e.target.value : e }));

  const idadePaciente = useMemo(() => calcularIdade(estudo?.paciente_data_nascimento), [estudo]);

  const montarPatch = (campos, origem) => campos.reduce((acc, c) => { acc[c] = origem[c]; return acc; }, {});

  // `validate` de cada passo da fase "visita" — persiste os campos DESSE
  // passo em `visitas_tecnicas` (auto-save por passo, WizardLayout Fase 2:
  // `validate` assíncrono). Passos sem campo próprio (recaps) não gravam
  // nada — só deixam o WizardLayout avançar.
  const validarPassoVisita = (campos) => async () => {
    if (campos.length === 0) return true;
    const patch = montarPatch(campos, formVisita);
    const resultado = await visitaTecnicaService.atualizar(visita.id, patch, operadorId);
    if (!resultado.ok) return resultado.erro?.mensagem || 'Erro ao salvar.';
    setVisita(resultado.dados);
    return true;
  };

  const validarPassoAvaliacao = (campos) => async () => {
    if (campos.length === 0) return true;
    const patch = montarPatch(campos, formAvaliacao);
    const resultado = await estudoComercialService.atualizarEstudo(estudo.id, patch, operadorId);
    if (!resultado.ok) return resultado.erro?.mensagem || 'Erro ao salvar.';
    setEstudo(resultado.dados);
    return true;
  };

  // Último passo da Avaliação ("Confirmação") não persiste nada sozinho —
  // só valida os obrigatórios antes de permitir concluir (a conclusão real
  // acontece no `onSubmit` do WizardLayout, ver `concluirAvaliacao`).
  const validarConfirmacaoAvaliacao = () => {
    const camposObrigatorios = [
      ['avaliacao_tecnica_escala', 'Escala sugerida'],
      ['avaliacao_tecnica_carga_horaria', 'Carga horária'],
      ['avaliacao_tecnica_profissionais_necessarios', 'Profissionais necessários'],
    ];
    const faltando = camposObrigatorios.filter(([campo]) => {
      const v = formAvaliacao[campo];
      return v === undefined || v === null || v === '';
    });
    if (faltando.length > 0) {
      return `Preencha antes de concluir a Avaliação Técnica: ${faltando.map(([, label]) => label).join(', ')}.`;
    }
    return true;
  };

  // ── Passos — Visita Técnica ───────────────────────────────────────────────
  const stepsVisitaDef = [
    {
      titulo: 'Informações da Visita',
      campos: ['tipo_visita', 'data_agendada', 'horario_agendado', 'responsavel_id'],
      render: () => (
        <StepShell titulo="Informações da Visita">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Tipo de Visita">
              <Select value={formVisita.tipo_visita || ''} onChange={setV('tipo_visita')} placeholder="Selecione...">
                  <Select.Option value="inicial">Inicial</Select.Option>
                  <Select.Option value="retorno">Retorno</Select.Option>
                  <Select.Option value="supervisao">Supervisão</Select.Option>
                  <Select.Option value="comercial">Comercial</Select.Option>
                  <Select.Option value="emergencial">Emergencial</Select.Option>
              </Select>
            </Field>
            <Field label="Data">
              <DatePicker value={formVisita.data_agendada || ''} onChange={setV('data_agendada')} />
            </Field>
            <Field label="Horário">
              <Input placeholder="14:30" value={formVisita.horario_agendado || ''} onChange={setV('horario_agendado')} />
            </Field>
            <Field label="Responsável pela Visita">
              <Input value={formVisita.responsavel_id ?? operadorId} onChange={setV('responsavel_id')} />
            </Field>
          </div>
        </StepShell>
      ),
    },
    {
      titulo: 'Dados do Paciente',
      campos: [],
      render: () => (
        <StepShell titulo="Dados do Paciente" dica="Preenchido automaticamente a partir do Lead/Estudo Comercial — nada a redigitar.">
          <Recap itens={[
            ['Nome', estudo?.paciente_nome_referencia || estudo?.paciente_nome || lead.paciente_nome || lead.nome],
            ['Idade', idadePaciente != null ? `${idadePaciente} anos` : null],
            ['Sexo', estudo?.paciente_sexo || lead.paciente_sexo],
            ['Endereço', estudo?.paciente_endereco],
            ['Cidade/UF', [estudo?.paciente_cidade || lead.cidade, estudo?.paciente_estado || lead.estado].filter(Boolean).join('/')],
            ['Diagnóstico/hipótese', estudo?.hipotese_diagnostica || lead.diagnostico_principal],
          ]} />
        </StepShell>
      ),
    },
    {
      titulo: 'Responsável Familiar',
      campos: [],
      render: () => (
        <StepShell titulo="Responsável Familiar" dica="Preenchido automaticamente a partir do Lead.">
          <Recap itens={[
            ['Nome', lead.responsavel_nome],
            ['Parentesco', lead.responsavel_parentesco],
            ['Telefone', lead.responsavel_telefone],
            ['WhatsApp', lead.responsavel_whatsapp],
            ['E-mail', lead.responsavel_email],
          ]} />
        </StepShell>
      ),
    },
    {
      titulo: 'Condições do Domicílio',
      campos: ['endereco_validado', 'condicoes_domicilio', 'latitude', 'longitude'],
      render: () => (
        <StepShell titulo="Condições do Domicílio">
          <Field label="Endereço validado presencialmente?">
            <RadioGroup value={formVisita.endereco_validado ? 'sim' : 'nao'} onValueChange={(v) => setFormVisita((f) => ({ ...f, endereco_validado: v === 'sim' }))} className="flex gap-4">
              <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="sim" /> Sim</label>
              <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="nao" /> Não</label>
            </RadioGroup>
          </Field>
          <Field label="Condições do Domicílio">
            <Textarea rows={3} placeholder="Acesso, acomodação, estrutura para o cuidado..." value={formVisita.condicoes_domicilio || ''} onChange={(e) => setV('condicoes_domicilio')(capitalizarFrases(e.target.value))} />
          </Field>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            {formVisita.latitude ? `${Number(formVisita.latitude).toFixed(5)}, ${Number(formVisita.longitude).toFixed(5)} — capturada automaticamente` : 'Localização não disponível neste dispositivo/navegador.'}
          </p>
        </StepShell>
      ),
    },
    {
      titulo: 'Avaliação Assistencial',
      campos: ['necessidades_assistenciais', 'riscos_identificados'],
      render: () => (
        <StepShell titulo="Avaliação Assistencial">
          <Field label="Necessidades Assistenciais Observadas">
            <Textarea rows={3} value={formVisita.necessidades_assistenciais || ''} onChange={(e) => setV('necessidades_assistenciais')(capitalizarFrases(e.target.value))} />
          </Field>
          <Field label="Riscos Identificados">
            <Textarea rows={3} value={formVisita.riscos_identificados || ''} onChange={(e) => setV('riscos_identificados')(capitalizarFrases(e.target.value))} />
          </Field>
        </StepShell>
      ),
    },
    {
      titulo: 'Escala Recomendada',
      campos: ['escala_sugerida'],
      render: () => (
        <StepShell titulo="Escala Recomendada" dica="Sugestão observada em campo — a escala definitiva é confirmada na Avaliação Técnica.">
          <Field label="Escala Sugerida">
            <Input placeholder="Ex.: 12x36, diarista, 24h..." value={formVisita.escala_sugerida || ''} onChange={setV('escala_sugerida')} />
          </Field>
        </StepShell>
      ),
    },
    {
      titulo: 'Equipamentos',
      campos: ['equipamentos_necessarios'],
      render: () => (
        <StepShell titulo="Equipamentos" dica="O que foi encontrado/necessário no domicílio — a lista definitiva do plano fica na Avaliação Técnica.">
          <Field label="Equipamentos Observados/necessários">
            <Textarea rows={3} value={formVisita.equipamentos_necessarios || ''} onChange={(e) => setV('equipamentos_necessarios')(capitalizarFrases(e.target.value))} />
          </Field>
        </StepShell>
      ),
    },
    {
      titulo: 'Insumos',
      campos: ['insumos_observados'],
      render: () => (
        <StepShell titulo="Insumos" dica="O que foi encontrado no domicílio — os insumos prescritos para o plano ficam na Avaliação Técnica.">
          <Field label="Insumos Observados">
            <Textarea rows={3} value={formVisita.insumos_observados || ''} onChange={(e) => setV('insumos_observados')(capitalizarFrases(e.target.value))} />
          </Field>
        </StepShell>
      ),
    },
    {
      titulo: 'Observações',
      campos: ['observacoes', 'resultado_visita'],
      render: () => (
        <StepShell titulo="Observações">
          <Field label="Resultado da Visita">
            <Select value={formVisita.resultado_visita || ''} onChange={setV('resultado_visita')} placeholder="Selecione...">
                <Select.Option value="apto">Apto</Select.Option>
                <Select.Option value="apto_com_ressalvas">Apto com ressalvas</Select.Option>
                <Select.Option value="reavaliar">Reavaliar</Select.Option>
                <Select.Option value="nao_apto">Não apto</Select.Option>
            </Select>
          </Field>
          <Field label="Observações Gerais">
            <Textarea rows={3} value={formVisita.observacoes || ''} onChange={(e) => setV('observacoes')(capitalizarFrases(e.target.value))} />
          </Field>
        </StepShell>
      ),
    },
    {
      titulo: 'Resumo Final',
      campos: [],
      render: () => (
        <StepShell titulo="Resumo Final da Visita" dica="Confira antes de concluir — a Avaliação Técnica abre em seguida, automaticamente.">
          <Recap itens={[
            ['Tipo de visita', formVisita.tipo_visita],
            ['Resultado', formVisita.resultado_visita],
            ['Condições do domicílio', formVisita.condicoes_domicilio],
            ['Necessidades assistenciais', formVisita.necessidades_assistenciais],
            ['Riscos identificados', formVisita.riscos_identificados],
            ['Escala sugerida', formVisita.escala_sugerida],
            ['Equipamentos', formVisita.equipamentos_necessarios],
            ['Insumos observados', formVisita.insumos_observados],
          ]} />
        </StepShell>
      ),
    },
  ];

  // ── Passos — Avaliação Técnica ────────────────────────────────────────────
  const stepsAvaliacaoDef = [
    {
      titulo: 'Tipo de Atendimento e Complexidade',
      campos: ['avaliacao_tecnica_tipo_atendimento', 'avaliacao_tecnica_complexidade'],
      render: () => (
        <StepShell titulo="Tipo de Atendimento e Complexidade">
          <Field label="Tipo de Atendimento">
            <Input value={formAvaliacao.avaliacao_tecnica_tipo_atendimento || ''} onChange={setA('avaliacao_tecnica_tipo_atendimento')} />
          </Field>
          <Field label="Complexidade">
            <Select value={formAvaliacao.avaliacao_tecnica_complexidade || ''} onChange={setA('avaliacao_tecnica_complexidade')} placeholder="Selecione...">
                <Select.Option value="baixa">Baixa</Select.Option>
                <Select.Option value="media">Média</Select.Option>
                <Select.Option value="alta">Alta</Select.Option>
            </Select>
          </Field>
        </StepShell>
      ),
    },
    {
      titulo: 'Escala e Equipe',
      campos: ['avaliacao_tecnica_escala', 'avaliacao_tecnica_profissionais_necessarios', 'avaliacao_tecnica_carga_horaria'],
      render: () => (
        <StepShell titulo="Escala e Equipe">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Escala Definida">
              <Input value={formAvaliacao.avaliacao_tecnica_escala || ''} onChange={setA('avaliacao_tecnica_escala')} />
            </Field>
            <Field label="Profissionais Necessários">
              <Input type="number" min="0" value={formAvaliacao.avaliacao_tecnica_profissionais_necessarios ?? ''} onChange={setA('avaliacao_tecnica_profissionais_necessarios')} />
            </Field>
          </div>
          <Field label="Carga Horária">
            <Input placeholder="Ex.: 12h/dia, 24h..." value={formAvaliacao.avaliacao_tecnica_carga_horaria || ''} onChange={setA('avaliacao_tecnica_carga_horaria')} />
          </Field>
        </StepShell>
      ),
    },
    {
      titulo: 'Equipamentos, Insumos e Serviços Adicionais',
      campos: ['avaliacao_tecnica_equipamentos', 'avaliacao_tecnica_insumos', 'avaliacao_tecnica_servicos_adicionais'],
      render: () => (
        <StepShell titulo="Equipamentos, Insumos e Serviços Adicionais" dica={formVisita.equipamentos_necessarios || formVisita.insumos_observados ? 'O que foi observado na Visita Técnica está no rodapé, para referência — defina aqui o que entra no plano.' : undefined}>
          <Field label="Equipamentos Definidos para o Plano">
            <Textarea rows={2} value={formAvaliacao.avaliacao_tecnica_equipamentos || ''} onChange={(e) => setA('avaliacao_tecnica_equipamentos')(capitalizarFrases(e.target.value))} />
          </Field>
          <Field label="Insumos Definidos para o Plano">
            <Textarea rows={2} value={formAvaliacao.avaliacao_tecnica_insumos || ''} onChange={(e) => setA('avaliacao_tecnica_insumos')(capitalizarFrases(e.target.value))} />
          </Field>
          <Field label="Serviços Adicionais">
            <Textarea rows={2} value={formAvaliacao.avaliacao_tecnica_servicos_adicionais || ''} onChange={(e) => setA('avaliacao_tecnica_servicos_adicionais')(capitalizarFrases(e.target.value))} />
          </Field>
          {(formVisita.equipamentos_necessarios || formVisita.insumos_observados) && (
            <div className="rounded-md border bg-muted/20 p-2.5 text-xs text-muted-foreground space-y-1">
              {formVisita.equipamentos_necessarios && <p><span className="font-medium">Observado na visita (equip.): </span>{formVisita.equipamentos_necessarios}</p>}
              {formVisita.insumos_observados && <p><span className="font-medium">Observado na visita (insumos): </span>{formVisita.insumos_observados}</p>}
            </div>
          )}
        </StepShell>
      ),
    },
    {
      titulo: 'Observações Clínicas',
      campos: ['avaliacao_tecnica_observacoes_clinicas'],
      render: () => (
        <StepShell titulo="Observações Clínicas">
          <Textarea rows={4} value={formAvaliacao.avaliacao_tecnica_observacoes_clinicas || ''} onChange={(e) => setA('avaliacao_tecnica_observacoes_clinicas')(capitalizarFrases(e.target.value))} />
        </StepShell>
      ),
    },
    {
      titulo: 'Confirmação',
      campos: [],
      render: () => (
        <StepShell titulo="Confirmação da Avaliação Técnica" dica="Ao concluir, o Resumo Executivo é gerado automaticamente.">
          <Recap itens={[
            ['Tipo de atendimento', formAvaliacao.avaliacao_tecnica_tipo_atendimento],
            ['Complexidade', formAvaliacao.avaliacao_tecnica_complexidade],
            ['Escala', formAvaliacao.avaliacao_tecnica_escala],
            ['Profissionais necessários', formAvaliacao.avaliacao_tecnica_profissionais_necessarios],
            ['Carga horária', formAvaliacao.avaliacao_tecnica_carga_horaria],
            ['Equipamentos', formAvaliacao.avaliacao_tecnica_equipamentos],
            ['Insumos', formAvaliacao.avaliacao_tecnica_insumos],
            ['Serviços adicionais', formAvaliacao.avaliacao_tecnica_servicos_adicionais],
          ]} />
        </StepShell>
      ),
    },
  ];

  // Steps do WizardLayout: {key,label,validate} — cada `validate` persiste
  // os campos daquele passo (auto-save por passo), exceto o último de cada
  // fase, que só confirma/valida (a persistência final é o `onSubmit`).
  const wizardStepsVisita = stepsVisitaDef.map((s, i) => ({
    key: `visita-${i}`,
    label: s.titulo,
    validate: validarPassoVisita(s.campos),
  }));
  const wizardStepsAvaliacao = stepsAvaliacaoDef.map((s, i, arr) => ({
    key: `avaliacao-${i}`,
    label: s.titulo,
    validate: i === arr.length - 1 ? validarConfirmacaoAvaliacao : validarPassoAvaliacao(s.campos),
  }));

  const concluirVisita = async () => {
    const resultado = await visitaTecnicaService.concluir(visita.id, {}, operadorId);
    if (!resultado.ok) { toast.error(resultado.erro?.mensagem || 'Erro ao concluir a Visita Técnica.'); return; }
    setVisita(resultado.dados);
    toast.success('Visita Técnica concluída. Abrindo Avaliação Técnica...');
    setFase('avaliacao');
    setStepIndex(0);
  };

  const concluirAvaliacao = async () => {
    const resultado = await estudoComercialService.atualizarEstudo(estudo.id, {
      avaliacao_tecnica_concluida: true,
      avaliacao_tecnica_data_conclusao: new Date().toISOString(),
      avaliacao_tecnica_avaliado_por: operadorId,
      avaliacao_tecnica_workflow_id: 'WF-AVALIACAO-TECNICA',
      avaliacao_tecnica_origem_execucao: 'manual',
      avaliacao_tecnica_status: 'concluida',
      visita_tecnica_id: visita.id,
    }, operadorId);
    if (!resultado.ok) { toast.error(resultado.erro?.mensagem || 'Erro ao concluir a Avaliação Técnica.'); return; }
    setEstudo(resultado.dados);
    toast.success('Avaliação Técnica concluída.');
    setFase('resumo');
  };

  const handleFechar = () => onClose?.();
  const handleGerarProposta = () => onClose?.({ leadId: lead.id, abrirProposta: true });
  const handleRevisarAvaliacao = () => { setFase('avaliacao'); setStepIndex(0); };
  const handleRevisarVisita = () => { setFase('visita'); setStepIndex(0); };

  if (carregando) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (erroCarregar) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center gap-3 p-6">
        <p className="text-sm text-destructive text-center max-w-md">{erroCarregar}</p>
        <Button variant="outline" onClick={handleFechar}>Fechar</Button>
      </div>
    );
  }

  const descricaoLead = `${lead.nome}${lead.codigo ? ` · ${lead.codigo}` : ''}`;

  if (fase === 'visita') {
    return (
      <WizardLayout
        variant="fullscreen"
        isOpen
        onClose={handleFechar}
        title="Assistente de Avaliação Comercial"
        description={descricaoLead}
        badge={<Badge tone="neutral" className="text-[11px]">Visita Técnica</Badge>}
        steps={wizardStepsVisita}
        activeStep={stepIndex}
        onStepChange={setStepIndex}
        onValidationError={(msg) => toast.error(msg)}
        onSubmit={concluirVisita}
        submitLabel="Concluir Visita"
        nextLabel="Salvar e continuar"
      >
        {stepsVisitaDef[stepIndex]?.render()}
      </WizardLayout>
    );
  }

  if (fase === 'avaliacao') {
    return (
      <WizardLayout
        variant="fullscreen"
        isOpen
        onClose={handleFechar}
        title="Assistente de Avaliação Comercial"
        description={descricaoLead}
        badge={<Badge tone="neutral" className="text-[11px]">Avaliação Técnica</Badge>}
        steps={wizardStepsAvaliacao}
        activeStep={stepIndex}
        onStepChange={setStepIndex}
        onValidationError={(msg) => toast.error(msg)}
        onSubmit={concluirAvaliacao}
        submitLabel="Concluir Avaliação"
        nextLabel="Salvar e continuar"
      >
        {stepsAvaliacaoDef[stepIndex]?.render()}
      </WizardLayout>
    );
  }

  // ── fase === 'resumo' — tela terminal própria, fora do WizardLayout (ver
  // nota de arquitetura no topo do arquivo). ─────────────────────────────
  return (
    <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b px-4 sm:px-8 py-3 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Assistente de Avaliação Comercial</p>
          <p className="text-xs text-muted-foreground">{descricaoLead}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={handleFechar} title="Fechar" aria-label="Fechar"><X className="h-4 w-4" /></Button>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Badge tone="positive">Avaliação Técnica concluída</Badge>
            <Button variant="outline" size="compact" onClick={handleRevisarAvaliacao}>
              <Pencil className="h-3.5 w-3.5" /> Revisar/Editar Avaliação
            </Button>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Resumo Executivo — Avaliação Técnica</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                ['Paciente', estudo?.paciente_nome_referencia || estudo?.paciente_nome || lead.paciente_nome || lead.nome],
                ['Tipo de atendimento', formAvaliacao.avaliacao_tecnica_tipo_atendimento],
                ['Complexidade', formAvaliacao.avaliacao_tecnica_complexidade],
                ['Escala sugerida', formAvaliacao.avaliacao_tecnica_escala],
                ['Carga horária', formAvaliacao.avaliacao_tecnica_carga_horaria],
                ['Profissionais necessários', formAvaliacao.avaliacao_tecnica_profissionais_necessarios],
                ['Equipamentos', formAvaliacao.avaliacao_tecnica_equipamentos],
                ['Insumos', formAvaliacao.avaliacao_tecnica_insumos],
                ['Serviços adicionais', formAvaliacao.avaliacao_tecnica_servicos_adicionais],
                ['Valor estimado', 'a calcular'],
              ].map(([label, valor]) => (
                <div key={label} className="rounded-lg bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-sm font-medium">{valor || '—'}</p>
                </div>
              ))}
            </div>
            {formAvaliacao.avaliacao_tecnica_observacoes_clinicas && (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Observações críticas: </span>
                {formAvaliacao.avaliacao_tecnica_observacoes_clinicas}
              </p>
            )}
          </div>

          <div className="space-y-3 pt-2 border-t">
            <div className="flex items-center justify-between pt-4">
              <h3 className="text-base font-semibold">Visita Técnica</h3>
              <Button variant="outline" size="compact" onClick={handleRevisarVisita}>
                <Pencil className="h-3.5 w-3.5" /> Revisar/Editar Visita
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                ['Tipo de visita', formVisita.tipo_visita],
                ['Data', formVisita.data_agendada],
                ['Horário', formVisita.horario_agendado],
                ['Responsável pela visita', formVisita.responsavel_id],
                ['Resultado da visita', formVisita.resultado_visita],
                ['Endereço validado', formVisita.endereco_validado ? 'Sim' : 'Não'],
                ['Condições do domicílio', formVisita.condicoes_domicilio],
                ['Necessidades assistenciais', formVisita.necessidades_assistenciais],
                ['Riscos identificados', formVisita.riscos_identificados],
                ['Escala observada em campo', formVisita.escala_sugerida],
                ['Equipamentos observados', formVisita.equipamentos_necessarios],
                ['Insumos observados', formVisita.insumos_observados],
              ].map(([label, valor]) => (
                <div key={label} className="rounded-lg bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-sm font-medium">{valor || '—'}</p>
                </div>
              ))}
            </div>
            {formVisita.observacoes && (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Observações gerais da visita: </span>
                {formVisita.observacoes}
              </p>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <Button variant="primary" onClick={handleGerarProposta}>
              <FileText className="h-4 w-4" /> Gerar Proposta Comercial
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VisitaTecnicaWizard;
