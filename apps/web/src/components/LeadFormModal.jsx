
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import WizardLayout, { readWizardDraft, clearWizardDraft, useWizardAutosave, WizardSidebar, SUBMISSION_MODES } from '@/components/wizard';
import { ModalSection, ModalField } from '@/components/BaseModal';
import { Input, Textarea, Select, Checkbox, RadioGroup, RadioGroupItem, CurrencyInput, DatePicker } from '@/design-system';
import { toast } from 'sonner';
import { User, MapPin, Stethoscope, Briefcase, MessageSquare, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { leadService } from '@/services/leadService';
import { useLeadCatalogos } from '@/hooks/useLeadCatalogos';
import { useObjetivosAtendimento } from '@/hooks/useObjetivosAtendimento';
import { buscarModeloPorId } from '@/services/objetivoAtendimentoService';
import { ObjetivoAtendimentoBloco } from '@/components/ObjetivoAtendimentoBloco';
import { formatNome, formatTelefone, formatEmail, formatUF, formatCEP, formatCPF, capitalizarFrases } from '@/lib/inputFormatters';
import { buscarCEP as buscarCEPViaCep } from '@/lib/cepLookup';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';
import { calcularIdade } from '@/lib/dateUtils';

// ── Condições clínicas (checkboxes) ──────────────────────────────────────────
const CONDICOES_CLINICAS = [
  { id: 'acamado', label: 'Acamado' },
  { id: 'cadeirante', label: 'Cadeirante' },
  { id: 'deambula', label: 'Deambula' },
  { id: 'parkinson', label: 'Parkinson' },
  { id: 'alzheimer', label: 'Alzheimer' },
  { id: 'demencia', label: 'Demência' },
  { id: 'avc', label: 'AVC' },
  { id: 'pos_operatorio', label: 'Pós-operatório' },
  { id: 'sonda', label: 'Uso de Sonda' },
  { id: 'gastrostomia', label: 'Gastrostomia' },
  { id: 'traqueostomia', label: 'Traqueostomia' },
  { id: 'oxigenoterapia', label: 'Oxigenoterapia' },
];

// ── "Quem solicitou o atendimento?" — WIZARD_DESIGN_SYSTEM.md §3, Etapa 1 ───
// Puramente front-end: define os valores-padrão das flags abaixo. Não é
// persistido no Lead (não existe campo correspondente no schema — nenhuma
// migration nova nesta fase); o usuário pode sempre corrigir as flags
// manualmente depois de escolher.
const QUEM_SOLICITOU_OPCOES = [
  { id: 'paciente', label: 'Paciente' },
  { id: 'familiar', label: 'Familiar' },
  { id: 'medico', label: 'Médico' },
  { id: 'hospital', label: 'Hospital' },
  { id: 'empresa', label: 'Empresa' },
  { id: 'ilpi', label: 'ILPI' },
  { id: 'outro', label: 'Outro' },
];

// Flags pré-marcadas por "quem solicitou" (tabela do WIZARD_DESIGN_SYSTEM.md §3).
const flagsPadraoPorSolicitante = (quem) => {
  if (quem === 'paciente') return { contatoEhResponsavel: true, responsavelEhPaciente: true };
  if (quem === 'familiar') return { contatoEhResponsavel: true, responsavelEhPaciente: false };
  return { contatoEhResponsavel: false, responsavelEhPaciente: false };
};

const EMPTY = () => ({
  // Básico
  nome: '', telefone: '', whatsapp: '', email: '',
  // Responsável
  responsavel_nome: '', responsavel_cpf: '', responsavel_parentesco: '',
  responsavel_telefone: '', responsavel_whatsapp: '', responsavel_email: '',
  // Endereço
  endereco_cep: '', endereco_logradouro: '', endereco_numero: '',
  endereco_complemento: '', endereco_referencia: '',
  cidade: '', estado: '', bairro: '',
  // Paciente
  paciente_nome: '', paciente_data_nascimento: '', paciente_sexo: '',
  paciente_altura: '', paciente_peso: '',
  // Clínico
  diagnostico_principal: '', condicoes_clinicas: [], observacoes_clinicas: '',
  // Necessidade
  tipo_atendimento: '', previsao_inicio: '', urgencia: '', objetivo_atendimento: '',
  // SDP-PO-006 Checkpoint 2 — Objetivo do Atendimento estruturado (migration 184)
  objetivo_atendimento_id: '', objetivo_atendimento_versao: null,
  objetivo_atendimento_complemento: '', objetivo_atendimento_complemento_validado_por: '',
  objetivo_atendimento_complemento_validado_em: null,
  // Comercial
  origem: '', campanha: '', temperatura: '', quem_indicou: '',
  concorrente_atual: '', valor_atualmente_pago: '', expectativa_financeira: '',
  // Geral
  observacoes: '', tagsTexto: '',
  // UX-only (não enviado ao backend — ver `montarPayload`)
  _quemSolicitou: '', _contatoEhResponsavel: false, _responsavelEhPaciente: false,
});

const fromRecord = (r) => ({
  nome: r.nome || '', telefone: r.telefone || '', whatsapp: r.whatsapp || '', email: r.email || '',
  responsavel_nome: r.responsavel_nome || '', responsavel_cpf: r.responsavel_cpf || '',
  responsavel_parentesco: r.responsavel_parentesco || '',
  responsavel_telefone: r.responsavel_telefone || '', responsavel_whatsapp: r.responsavel_whatsapp || '',
  responsavel_email: r.responsavel_email || '',
  endereco_cep: r.endereco_cep || '', endereco_logradouro: r.endereco_logradouro || '',
  endereco_numero: r.endereco_numero || '', endereco_complemento: r.endereco_complemento || '',
  endereco_referencia: r.endereco_referencia || '',
  cidade: r.cidade || '', estado: r.estado || '', bairro: r.bairro || '',
  paciente_nome: r.paciente_nome || '', paciente_data_nascimento: r.paciente_data_nascimento?.slice(0, 10) || '',
  paciente_sexo: r.paciente_sexo || '',
  paciente_altura: r.paciente_altura != null ? String(r.paciente_altura) : '',
  paciente_peso: r.paciente_peso != null ? String(r.paciente_peso) : '',
  diagnostico_principal: r.diagnostico_principal || '',
  condicoes_clinicas: Array.isArray(r.condicoes_clinicas) ? r.condicoes_clinicas : [],
  observacoes_clinicas: r.observacoes_clinicas || '',
  tipo_atendimento: r.tipo_atendimento || '', previsao_inicio: r.previsao_inicio?.slice(0, 10) || '',
  urgencia: r.urgencia || '', objetivo_atendimento: r.objetivo_atendimento || '',
  objetivo_atendimento_id: r.objetivo_atendimento_id || '',
  objetivo_atendimento_versao: r.objetivo_atendimento_versao ?? null,
  objetivo_atendimento_complemento: r.objetivo_atendimento_complemento || '',
  objetivo_atendimento_complemento_validado_por: r.objetivo_atendimento_complemento_validado_por || '',
  objetivo_atendimento_complemento_validado_em: r.objetivo_atendimento_complemento_validado_em || null,
  origem: r.origem || '', campanha: r.campanha || '', temperatura: r.temperatura || '',
  quem_indicou: r.quem_indicou || '', concorrente_atual: r.concorrente_atual || '',
  valor_atualmente_pago: r.valor_atualmente_pago || '', expectativa_financeira: r.expectativa_financeira || '',
  observacoes: r.observacoes || '',
  tagsTexto: Array.isArray(r.tags) ? r.tags.join(', ') : '',
  // Reabrir um Lead existente para edição: flags não são infeririam a partir
  // de dados históricos (poderia "esconder" um campo que hoje diverge) —
  // nascem sempre desmarcadas na edição; o usuário decide se quer religar.
  _quemSolicitou: '', _contatoEhResponsavel: false, _responsavelEhPaciente: false,
});

// ── Toggle "também é a mesma pessoa" (Etapa Pessoas — simplificação de UX) ───
// Checkbox + explicação visual do que acontece ao marcar: os dados são
// copiados automaticamente e os campos redundantes somem, mas o usuário
// sempre vê uma nota explícita no lugar deles (nunca um "sumiço" silencioso).
// Efeito puramente de UI — não altera banco, API nem payload (ver
// `montarPayload`, que já descarta as flags `_contatoEhResponsavel`/
// `_responsavelEhPaciente` antes de enviar).
const AutoCopyToggle = ({ checked, onChange, label, notaQuandoMarcado }) => (
  <div className="rounded-md border bg-muted/20 px-3 py-2.5 space-y-2">
    <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(!!v)} />
      {label}
    </label>
    {checked && (
      <p className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 pl-6">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        {notaQuandoMarcado}
      </p>
    )}
  </div>
);

// ── PessoaCard — "cartão de pergunta" da entrevista guiada da Etapa Pessoas ──
// Cada bloco (Contato/Responsável/Paciente) vira um cartão numerado com
// borda própria — reforça visualmente que são 3 perguntas sequenciais, não
// um formulário único. Efeito puramente visual/organizacional; nenhum campo,
// validação, payload ou etapa do WizardLayout muda por causa disso. Sem
// botão de ação — a revelação do próximo cartão é automática, guiada pelo
// preenchimento (ver `revealCard2`/`revealCard3` dentro do componente).
const PessoaCard = ({ numero, total, title, icon, children }) => (
  <div className="rounded-xl border bg-muted/10 p-4 space-y-4">
    <div className="flex items-center gap-2">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-[11px] font-semibold">
        {numero}
      </span>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
        {icon} {title}
      </h3>
      <span className="ml-auto text-[10px] text-muted-foreground/70">{numero} de {total}</span>
    </div>
    <div className="space-y-4">{children}</div>
  </div>
);

const STEP_KEYS = ['pessoas', 'local', 'avaliacao', 'comercial'];

// Rótulos legíveis para o WizardSidebar — mesmos vocabulários dos <Select>
// abaixo, só para exibição (nunca a fonte de verdade do valor salvo).
const URGENCIA_LABEL = { baixa: 'Baixa', media: 'Média', alta: 'Alta', imediata: 'Imediata' };
const TIPO_ATENDIMENTO_LABEL = {
  diurno_todos_dias: 'Diurno todos os dias', noturno_todos_dias: 'Noturno todos os dias',
  '24_horas': '24 horas', seg_sex: 'Segunda a sexta', fins_semana: 'Finais de semana',
  '12x36_diurno': '12x36 diurno', '12x36_noturno': '12x36 noturno', '3_dias': '3 dias/semana',
  '4_dias': '4 dias/semana', '5_dias': '5 dias/semana', avulsos: 'Plantões avulsos', personalizado: 'Personalizado',
};

/**
 * LeadFormModal — TASK-CRM-004 → ADR-011 (Wizard). Pré-cadastro comercial
 * conduzido em 4 etapas: Pessoas → Local do Atendimento → Avaliação
 * Assistencial → Comercial. Substitui as 7 abas antigas por processo
 * comercial real — ver `docs/design-system/anexos/WIZARD_DESIGN_SYSTEM.md`.
 *
 * Nenhum campo foi removido nem renomeado no payload — `leadService`
 * recebe exatamente o mesmo shape de antes (zero mudança de contrato).
 */
const LeadFormModal = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  const { currentUser } = useAuth();
  const { origens, temperaturas } = useLeadCatalogos();
  const { modelos: modelosObjetivo, loading: loadingModelosObjetivo, erro: erroModelosObjetivo } = useObjetivosAtendimento();
  const [fd, setFd] = useState(EMPTY());
  const [erros, setErros] = useState({});
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const nomeRef = useRef(null);
  // SDP-PO-006 Checkpoint 2 — último `paciente_nome` conhecido, usado só
  // para detectar edição real do usuário (ver efeito de invalidação da
  // validação comercial do complemento, abaixo).
  const pacienteNomeAnteriorRef = useRef('');

  const draftKey = `lead-form:${initialData?.id || 'novo'}`;

  useEffect(() => {
    if (!isOpen) return;
    const base = initialData ? fromRecord(initialData) : EMPTY();
    const draft = readWizardDraft(draftKey);
    const carregado = draft || base;
    setFd(carregado);
    setErros({});
    setStep(0);
    // Rebaseia a referência de "último nome de paciente conhecido" para o
    // valor recém-carregado, para que o efeito de invalidação da validação
    // comercial (abaixo) não dispare por causa da troca de Lead/abertura do
    // modal — só por edição real do usuário depois disso.
    pacienteNomeAnteriorRef.current = carregado.paciente_nome;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialData]);

  // BUG (2026-07-15): Cancelar/Fechar(X)/ESC nunca chamavam `clearWizardDraft`
  // — só o submit com sucesso limpava o rascunho (linha do `handleSubmit`
  // abaixo). Para "Novo Lead" (`initialData` nulo), `draftKey` é sempre o
  // mesmo (`lead-form:novo`), então o rascunho de uma sessão cancelada ficava
  // em localStorage e era restaurado silenciosamente na próxima abertura de
  // "Novo Lead" (efeito acima: `readWizardDraft(draftKey) || base`) — o
  // formulário nunca nascia realmente vazio. "Editar Lead" não tem esse
  // problema: cada Lead tem seu próprio `draftKey` (`lead-form:<id>`) e deve
  // continuar carregando do registro normalmente ao reabrir — por isso a
  // limpeza abaixo só se aplica quando `!initialData`.
  const handleClose = () => {
    if (!initialData) {
      clearWizardDraft(draftKey);
      setFd(EMPTY());
      setErros({});
      setStep(0);
    }
    onClose?.();
  };

  // ── Entrevista guiada da Etapa Pessoas — revelação automática ─────────────
  // Nada de "Continuar"/clique: o cartão seguinte aparece assim que a
  // pergunta do cartão atual foi respondida, guiado só pelo preenchimento de
  // `fd`. Isso também resolve sozinho o caso de editar um Lead que já tem
  // Responsável/Paciente preenchidos — os cartões já nascem abertos, porque
  // os campos já vêm preenchidos por `fromRecord`. Puramente derivado — não
  // é estado próprio, não faz parte do payload.
  const revelarCard2 = fd.nome.trim().length > 0;
  const revelarCard3 = revelarCard2 && (fd._contatoEhResponsavel || fd.responsavel_nome.trim().length > 0);

  // Rascunho automático (ADR-011 / WizardAutosave) — debounce + localStorage
  // por `leadId`/"novo". Limpo apenas no submit com sucesso (`handleSubmit`)
  // ou ao cancelar um "Novo Lead" (ver `handleClose`, acima).
  useWizardAutosave(draftKey, fd, isOpen);

  const set = (campo, valor) => setFd(p => ({ ...p, [campo]: valor }));

  // ── Etapa 1 — flags "quem é quem" (WIZARD_DESIGN_SYSTEM.md §3) ───────────
  const setQuemSolicitou = (quem) => {
    const padrao = flagsPadraoPorSolicitante(quem);
    setFd(p => ({ ...p, _quemSolicitou: quem, _contatoEhResponsavel: padrao.contatoEhResponsavel, _responsavelEhPaciente: padrao.responsavelEhPaciente }));
  };

  // Quando "contato é o responsável" está marcado, os campos de contato do
  // Responsável (nome/telefone/whatsapp/email) somem da tela e o valor
  // efetivamente salvo é espelhado do Contato — nunca exibido duplicado,
  // nunca redigitado (CPF e Parentesco continuam exclusivos do Responsável).
  useEffect(() => {
    if (!fd._contatoEhResponsavel) return;
    setFd(p => (p.responsavel_nome === p.nome && p.responsavel_telefone === p.telefone
      && p.responsavel_whatsapp === p.whatsapp && p.responsavel_email === p.email)
      ? p
      : { ...p, responsavel_nome: p.nome, responsavel_telefone: p.telefone, responsavel_whatsapp: p.whatsapp, responsavel_email: p.email });
  }, [fd._contatoEhResponsavel, fd.nome, fd.telefone, fd.whatsapp, fd.email]);

  // Quando "responsável é o paciente" está marcado, o nome do Paciente é
  // espelhado do Responsável (único campo em comum entre os dois blocos).
  useEffect(() => {
    if (!fd._responsavelEhPaciente) return;
    setFd(p => (p.paciente_nome === p.responsavel_nome) ? p : { ...p, paciente_nome: p.responsavel_nome });
  }, [fd._responsavelEhPaciente, fd.responsavel_nome]);

  const idadePaciente = useMemo(() => calcularIdade(fd.paciente_data_nascimento), [fd.paciente_data_nascimento]);

  const imcPaciente = useMemo(() => {
    const altura = Number(fd.paciente_altura);
    const peso = Number(fd.paciente_peso);
    if (!altura || !peso) return null;
    const valor = peso / (altura * altura);
    if (!isFinite(valor) || valor <= 0) return null;
    let classificacao = 'Peso normal';
    if (valor < 18.5) classificacao = 'Abaixo do peso';
    else if (valor < 25) classificacao = 'Peso normal';
    else if (valor < 30) classificacao = 'Sobrepeso';
    else if (valor < 35) classificacao = 'Obesidade grau I';
    else if (valor < 40) classificacao = 'Obesidade grau II';
    else classificacao = 'Obesidade grau III';
    return { valor, texto: valor.toFixed(1), classificacao };
  }, [fd.paciente_altura, fd.paciente_peso]);

  const toggleCondicao = (id) => {
    setFd(p => {
      const atual = p.condicoes_clinicas || [];
      return { ...p, condicoes_clinicas: atual.includes(id) ? atual.filter(c => c !== id) : [...atual, id] };
    });
  };

  // ── SDP-PO-006 Checkpoint 2 — Objetivo do Atendimento estruturado ────────
  // Modelo atualmente selecionado, resolvido a partir do catálogo elegível
  // (publicado/ativo) carregado por `useObjetivosAtendimento`.
  const modeloObjetivoSelecionado = useMemo(
    () => modelosObjetivo.find((m) => m.id === fd.objetivo_atendimento_id) || null,
    [modelosObjetivo, fd.objetivo_atendimento_id]
  );

  // Quando o Lead já tem uma seleção salva (`objetivo_atendimento_id`) que
  // não está entre os modelos elegíveis — porque foi inativado ou superado
  // por uma nova versão publicada depois — busca o registro isoladamente
  // para exibir sua identificação e sinalizar que uma nova seleção é
  // necessária (SDP-PO-005 REV01 §10: "Modelo de objetivo inativo após
  // seleção, antes da emissão → Solicitar nova seleção entre modelos
  // ativos"), em vez de mostrar o combo em branco como se nada tivesse sido
  // escolhido.
  const [modeloObjetivoForaDaLista, setModeloObjetivoForaDaLista] = useState(null);
  useEffect(() => {
    let cancelado = false;
    if (!fd.objetivo_atendimento_id || loadingModelosObjetivo || modeloObjetivoSelecionado) {
      setModeloObjetivoForaDaLista(null);
      return undefined;
    }
    buscarModeloPorId(fd.objetivo_atendimento_id).then((modelo) => {
      if (!cancelado) setModeloObjetivoForaDaLista(modelo);
    });
    return () => { cancelado = true; };
  }, [fd.objetivo_atendimento_id, loadingModelosObjetivo, modeloObjetivoSelecionado]);

  // Ao trocar de modelo (ou limpar a seleção), o espelho de versão local
  // acompanha o modelo escolhido, e o complemento/validação são limpos
  // sempre que o novo modelo não for "Outro objetivo" — mesma regra já
  // fail-closed no hook do backend (`objetivo-atendimento-integridade.pb.js`)
  // a cada escrita real; espelhada aqui só para a prévia do rascunho não
  // mostrar, mesmo que por um instante, um complemento que já não se aplica.
  const handleSelecionarModeloObjetivo = (modelo) => {
    setFd((p) => ({
      ...p,
      objetivo_atendimento_id: modelo?.id || '',
      objetivo_atendimento_versao: modelo?.versao ?? null,
      ...(modelo?.tipo_conteudo !== 'complemento_estruturado'
        ? {
            objetivo_atendimento_complemento: '',
            objetivo_atendimento_complemento_validado_por: '',
            objetivo_atendimento_complemento_validado_em: null,
          }
        : {}),
    }));
  };

  const handleChangeComplementoObjetivo = (texto) => {
    setFd((p) => ({
      ...p,
      objetivo_atendimento_complemento: texto,
      // SDP-PO-005 REV01 §6: qualquer alteração no complemento invalida uma
      // validação comercial anterior — refletido aqui para a UI e reforçado
      // de forma fail-closed no backend a cada escrita real.
      objetivo_atendimento_complemento_validado_por: '',
      objetivo_atendimento_complemento_validado_em: null,
    }));
  };

  const handleValidarComplementoObjetivo = ({ validadoPor, validadoEm }) => {
    setFd((p) => ({
      ...p,
      objetivo_atendimento_complemento_validado_por: validadoPor,
      objetivo_atendimento_complemento_validado_em: validadoEm,
    }));
  };

  // Terceiro gatilho de invalidação (SDP-PO-005 REV01 §6 / hook do backend):
  // mudar o nome do paciente também invalida uma validação comercial já
  // feita. `objetivo_atendimento_id` e `..._complemento` já invalidam nos
  // seus próprios handlers acima; `paciente_nome` é editado pelo setter
  // genérico `set()` em outro passo do wizard, por isso precisa deste
  // efeito dedicado em vez de um handler específico.
  useEffect(() => {
    if (pacienteNomeAnteriorRef.current === fd.paciente_nome) return;
    pacienteNomeAnteriorRef.current = fd.paciente_nome;
    setFd((p) => (p.objetivo_atendimento_complemento_validado_por || p.objetivo_atendimento_complemento_validado_em)
      ? { ...p, objetivo_atendimento_complemento_validado_por: '', objetivo_atendimento_complemento_validado_em: null }
      : p);
  }, [fd.paciente_nome]);

  const [buscandoCEP, setBuscandoCEP] = useState(false);
  const handleCEPBlur = async (cepDigitado) => {
    const limpo = (cepDigitado || '').replace(/\D/g, '');
    if (limpo.length !== 8) return;
    setBuscandoCEP(true);
    try {
      const resultado = await buscarCEPViaCep(cepDigitado);
      if (resultado) {
        setFd(p => ({
          ...p,
          endereco_logradouro: resultado.endereco || p.endereco_logradouro,
          bairro: resultado.bairro || p.bairro,
          cidade: resultado.cidade || p.cidade,
          estado: resultado.uf || p.estado,
        }));
      } else {
        toast.error('CEP não localizado.');
      }
    } finally {
      setBuscandoCEP(false);
    }
  };

  // ── Validação por etapa — só a Etapa 1 tem campo obrigatório hoje (nome
  // do contato), preservando exatamente a regra que já existia. Bloqueia
  // "Próximo"/"Salvar", nunca "Voltar" (regra do WizardLayout). ────────────
  const validarEtapaPessoas = useCallback(() => {
    if (!fd.nome.trim()) {
      setErros({ nome: 'Nome do contato é obrigatório.' });
      nomeRef.current?.focus();
      return 'Preencha o nome do contato antes de continuar.';
    }
    setErros({});
    return true;
  }, [fd.nome]);

  const montarPayload = () => {
    const tags = fd.tagsTexto.split(',').map(t => t.trim()).filter(Boolean);
    const payload = {
      ...fd,
      tags,
      valor_atualmente_pago: fd.valor_atualmente_pago ? Number(fd.valor_atualmente_pago) : null,
      paciente_altura: fd.paciente_altura ? Number(fd.paciente_altura) : null,
      paciente_peso: fd.paciente_peso ? Number(fd.paciente_peso) : null,
      paciente_sexo: fd.paciente_sexo || null,
      tipo_atendimento: fd.tipo_atendimento || null,
      urgencia: fd.urgencia || null,
      temperatura: fd.temperatura || null,
      origem: fd.origem || null,
    };
    delete payload.tagsTexto;
    // Campos de UX do Wizard (flags/quem-solicitou) nunca fazem parte do
    // contrato de API do Lead — payload idêntico ao formulário anterior.
    delete payload._quemSolicitou;
    delete payload._contatoEhResponsavel;
    delete payload._responsavelEhPaciente;
    return payload;
  };

  const handleSubmit = async () => {
    if (validarEtapaPessoas() !== true) {
      setStep(0);
      toast.error('Corrija os campos obrigatórios.');
      return;
    }

    setLoading(true);
    try {
      const operadorId = currentUser?.email || 'Sistema';
      const payload = montarPayload();

      const resultado = initialData?.id
        ? await leadService.atualizarLead(initialData.id, payload, operadorId)
        : await leadService.criarLead({ ...payload, responsavelId: operadorId }, operadorId);

      if (!resultado.ok) {
        toast.error(resultado.erro?.mensagem || 'Erro ao salvar Lead.');
        return;
      }
      clearWizardDraft(draftKey);
      toast.success(initialData ? 'Lead atualizado!' : 'Lead cadastrado!');
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(getPbErrorMessage(err, 'Erro ao salvar Lead.'));
    } finally { setLoading(false); }
  };

  // WizardSidebar — resumo contextual permanente (evita que o usuário se
  // perca ao longo das 4 etapas). Mapeado só a partir de campos que
  // realmente existem no Lead hoje; "Status" e "Próximo passo" do pedido
  // original não têm campo correspondente neste formulário (status é
  // controlado pela máquina de estados do Lead, fora deste modal) —
  // "Previsão de início" cobre a mesma necessidade prática de "o que vem a
  // seguir" sem inventar campo novo.
  const sidebarItems = useMemo(() => [
    { label: 'Contato', value: fd.nome },
    { label: 'Paciente', value: fd._responsavelEhPaciente ? fd.responsavel_nome : fd.paciente_nome },
    { label: 'Responsável', value: fd._contatoEhResponsavel ? fd.nome : fd.responsavel_nome },
    { label: 'Cidade', value: [fd.cidade, fd.estado].filter(Boolean).join('/') },
    { label: 'Urgência', value: URGENCIA_LABEL[fd.urgencia] },
    { label: 'Necessidade', value: TIPO_ATENDIMENTO_LABEL[fd.tipo_atendimento] },
    { label: 'Origem', value: origens.find((o) => o.codigo === fd.origem)?.nome },
    { label: 'Previsão de início', value: fd.previsao_inicio },
  ], [fd.nome, fd._responsavelEhPaciente, fd.responsavel_nome, fd.paciente_nome, fd._contatoEhResponsavel,
      fd.cidade, fd.estado, fd.urgencia, fd.tipo_atendimento, fd.origem, fd.previsao_inicio, origens]);

  const steps = [
    { key: 'pessoas', label: 'Pessoas', icon: User, validate: validarEtapaPessoas },
    { key: 'local', label: 'Local', icon: MapPin },
    { key: 'avaliacao', label: 'Avaliação', icon: Stethoscope },
    { key: 'comercial', label: 'Comercial', icon: Briefcase },
  ];

  const renderStep = () => {
    switch (STEP_KEYS[step]) {
      case 'pessoas':
        return (
          <div className="space-y-5">
            {/* Entrevista guiada (3 cartões sequenciais) — reduz decisões e
                campos visíveis simultaneamente. A revelação do próximo cartão
                é automática, guiada só pelo preenchimento (revelarCard2/
                revelarCard3, acima) — sem clique, sem botão "Continuar".
                Nenhuma mudança de dado, validação ou payload — só a
                apresentação. */}
            <PessoaCard numero={1} total={3} title="Contato" icon={<User className="h-3.5 w-3.5" />}>
              <div>
                <p className="text-xs font-medium text-foreground mb-2">Quem solicitou o atendimento?</p>
                <RadioGroup
                  value={fd._quemSolicitou}
                  onValueChange={setQuemSolicitou}
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                >
                  {QUEM_SOLICITOU_OPCOES.map(o => (
                    <label key={o.id} className="flex items-center gap-2 text-sm rounded-md border px-3 py-2 cursor-pointer hover:bg-muted/40">
                      <RadioGroupItem value={o.id} /> {o.label}
                    </label>
                  ))}
                </RadioGroup>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ModalField label="Nome do Contato" required error={erros.nome} span={2}>
                  <Input ref={nomeRef} value={fd.nome} onChange={e => set('nome', formatNome(e.target.value))} placeholder="Quem procurou a empresa" />
                </ModalField>
                <ModalField label="Telefone">
                  <Input value={fd.telefone} onChange={e => set('telefone', formatTelefone(e.target.value))} placeholder="(00) 0000-0000" />
                </ModalField>
                <ModalField label="WhatsApp">
                  <Input value={fd.whatsapp} onChange={e => set('whatsapp', formatTelefone(e.target.value))} placeholder="(00) 90000-0000" />
                </ModalField>
                <ModalField label="E-mail" span={2}>
                  <Input value={fd.email} onChange={e => set('email', formatEmail(e.target.value))} placeholder="email@exemplo.com" />
                </ModalField>
              </div>
            </PessoaCard>

            {revelarCard2 && (
              <PessoaCard numero={2} total={3} title="Responsável pelo Paciente" icon={<User className="h-3.5 w-3.5" />}>
                <AutoCopyToggle
                  checked={fd._contatoEhResponsavel}
                  onChange={(v) => set('_contatoEhResponsavel', v)}
                  label="Contato Também É o Responsável"
                  notaQuandoMarcado="Os dados do contato serão utilizados como responsável."
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {!fd._contatoEhResponsavel && (
                    <>
                      <ModalField label="Nome do Responsável" span={2}>
                        <Input value={fd.responsavel_nome} onChange={e => set('responsavel_nome', formatNome(e.target.value))} />
                      </ModalField>
                      <ModalField label="Telefone">
                        <Input value={fd.responsavel_telefone} onChange={e => set('responsavel_telefone', formatTelefone(e.target.value))} />
                      </ModalField>
                      <ModalField label="WhatsApp">
                        <Input value={fd.responsavel_whatsapp} onChange={e => set('responsavel_whatsapp', formatTelefone(e.target.value))} />
                      </ModalField>
                      <ModalField label="E-mail" span={2}>
                        <Input value={fd.responsavel_email} onChange={e => set('responsavel_email', formatEmail(e.target.value))} />
                      </ModalField>
                    </>
                  )}
                  {/* CPF e Parentesco são exclusivos do Responsável — não existem no
                      bloco "Contato", por isso continuam visíveis mesmo com o
                      toggle acima marcado (não há o que copiar/ocultar aqui). */}
                  <ModalField label="CPF">
                    <Input value={fd.responsavel_cpf} onChange={e => set('responsavel_cpf', formatCPF(e.target.value))} placeholder="000.000.000-00" />
                  </ModalField>
                  <ModalField label="Parentesco">
                    <Input value={fd.responsavel_parentesco} onChange={e => set('responsavel_parentesco', formatNome(e.target.value))} placeholder="Filho(a), Esposo(a)..." />
                  </ModalField>
                </div>
              </PessoaCard>
            )}

            {revelarCard3 && (
              <PessoaCard numero={3} total={3} title="Dados do Paciente" icon={<User className="h-3.5 w-3.5" />}>
                <AutoCopyToggle
                  checked={fd._responsavelEhPaciente}
                  onChange={(v) => set('_responsavelEhPaciente', v)}
                  label="Responsável Também É o Paciente"
                  notaQuandoMarcado="Os dados do responsável serão utilizados como paciente."
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {!fd._responsavelEhPaciente && (
                    <ModalField label="Nome do Paciente" span={2}>
                      <Input value={fd.paciente_nome} onChange={e => set('paciente_nome', formatNome(e.target.value))} />
                    </ModalField>
                  )}
                  <ModalField label="Data de Nascimento">
                    <DatePicker value={fd.paciente_data_nascimento} onChange={value => set('paciente_data_nascimento', value)} />
                  </ModalField>
                  <ModalField label="Idade">
                    <Input value={idadePaciente !== null ? `${idadePaciente} anos` : ''} placeholder="—" disabled readOnly />
                  </ModalField>
                  <ModalField label="Sexo">
                    <Select value={fd.paciente_sexo} onChange={v => set('paciente_sexo', v)} placeholder="Selecione...">
                        <Select.Option value="M">Masculino</Select.Option>
                        <Select.Option value="F">Feminino</Select.Option>
                    </Select>
                  </ModalField>
                  <ModalField label="Altura (m)">
                    <Input type="number" step="0.01" min="0" placeholder="1,70" value={fd.paciente_altura} onChange={e => set('paciente_altura', e.target.value)} />
                  </ModalField>
                  <ModalField label="Peso (kg)">
                    <Input type="number" step="0.1" min="0" placeholder="70" value={fd.paciente_peso} onChange={e => set('paciente_peso', e.target.value)} />
                  </ModalField>
                  <ModalField label="IMC">
                    <Input value={imcPaciente ? `${imcPaciente.texto} — ${imcPaciente.classificacao}` : ''} placeholder="—" disabled readOnly />
                  </ModalField>
                </div>
              </PessoaCard>
            )}
          </div>
        );

      case 'local':
        return (
          <ModalSection title="Endereço do Atendimento" icon={<MapPin className="h-3.5 w-3.5" />} cols={2}>
            <ModalField label="CEP" hint={buscandoCEP ? 'Buscando endereço...' : undefined}>
              <Input value={fd.endereco_cep} onChange={e => set('endereco_cep', formatCEP(e.target.value))} onBlur={e => handleCEPBlur(e.target.value)} placeholder="00000-000" disabled={buscandoCEP} />
            </ModalField>
            <ModalField label="Logradouro" span={2}>
              <Input value={fd.endereco_logradouro} onChange={e => set('endereco_logradouro', formatNome(e.target.value))} />
            </ModalField>
            <ModalField label="Número">
              <Input value={fd.endereco_numero} onChange={e => set('endereco_numero', e.target.value)} />
            </ModalField>
            <ModalField label="Complemento">
              <Input value={fd.endereco_complemento} onChange={e => set('endereco_complemento', formatNome(e.target.value))} />
            </ModalField>
            <ModalField label="Bairro">
              <Input value={fd.bairro} onChange={e => set('bairro', formatNome(e.target.value))} />
            </ModalField>
            <ModalField label="Cidade">
              <Input value={fd.cidade} onChange={e => set('cidade', formatNome(e.target.value))} />
            </ModalField>
            <ModalField label="UF">
              <Input value={fd.estado} onChange={e => set('estado', formatUF(e.target.value))} maxLength={2} />
            </ModalField>
            <ModalField label="Referência" span={2}>
              <Input value={fd.endereco_referencia} onChange={e => set('endereco_referencia', formatNome(e.target.value))} placeholder="Ponto de referência" />
            </ModalField>
          </ModalSection>
        );

      case 'avaliacao':
        return (
          <div className="space-y-5">
            <ModalSection title="Situação Clínica" icon={<Stethoscope className="h-3.5 w-3.5" />} cols={1}>
              <ModalField label="Diagnóstico Principal">
                <Input value={fd.diagnostico_principal} onChange={e => set('diagnostico_principal', formatNome(e.target.value))} placeholder="Ex: Alzheimer, Pós-AVC..." />
              </ModalField>
              <ModalField label="Condições">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {CONDICOES_CLINICAS.map(c => (
                    <label key={c.id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <Checkbox checked={fd.condicoes_clinicas.includes(c.id)} onCheckedChange={() => toggleCondicao(c.id)} />
                      {c.label}
                    </label>
                  ))}
                </div>
              </ModalField>
              <ModalField label="Observações Clínicas">
                <Textarea value={fd.observacoes_clinicas} onChange={e => set('observacoes_clinicas', capitalizarFrases(e.target.value))} className="min-h-[80px]" placeholder="Cuidados especiais, medicamentos, rotina..." />
              </ModalField>
            </ModalSection>

            <ModalSection title="Necessidade Inicial" icon={<Stethoscope className="h-3.5 w-3.5" />} cols={2}>
              <ModalField label="Tipo de Atendimento" span={2}>
                <Select value={fd.tipo_atendimento} onChange={v => set('tipo_atendimento', v)} placeholder="Selecione...">
                    <Select.Option value="diurno_todos_dias">Diurno Todos os Dias</Select.Option>
                    <Select.Option value="noturno_todos_dias">Noturno Todos os Dias</Select.Option>
                    <Select.Option value="24_horas">24 Horas</Select.Option>
                    <Select.Option value="seg_sex">Segunda a Sexta</Select.Option>
                    <Select.Option value="fins_semana">Finais de Semana</Select.Option>
                    <Select.Option value="12x36_diurno">12x36 Diurno</Select.Option>
                    <Select.Option value="12x36_noturno">12x36 Noturno</Select.Option>
                    <Select.Option value="3_dias">3 Dias por Semana</Select.Option>
                    <Select.Option value="4_dias">4 Dias por Semana</Select.Option>
                    <Select.Option value="5_dias">5 Dias por Semana</Select.Option>
                    <Select.Option value="avulsos">Plantões Avulsos</Select.Option>
                    <Select.Option value="personalizado">Personalizado</Select.Option>
                </Select>
              </ModalField>
              <ModalField label="Previsão de Início">
                <DatePicker value={fd.previsao_inicio} onChange={value => set('previsao_inicio', value)} />
              </ModalField>
              <ModalField label="Urgência">
                <Select value={fd.urgencia} onChange={v => set('urgencia', v)} placeholder="Selecione...">
                    <Select.Option value="baixa">Baixa</Select.Option>
                    <Select.Option value="media">Média</Select.Option>
                    <Select.Option value="alta">Alta</Select.Option>
                    <Select.Option value="imediata">Imediata</Select.Option>
                </Select>
              </ModalField>
              <ModalField label="Objetivo do Atendimento" span={2}>
                <Textarea value={fd.objetivo_atendimento} onChange={e => set('objetivo_atendimento', capitalizarFrases(e.target.value))} className="min-h-[60px]" placeholder="O que o cliente espera do atendimento..." />
              </ModalField>
              <ModalField label="Objetivo do Atendimento (estruturado — Proposta)" span={2}>
                <ObjetivoAtendimentoBloco
                  pacienteNome={fd.paciente_nome}
                  objetivoAtendimentoId={fd.objetivo_atendimento_id}
                  modeloSelecionado={modeloObjetivoSelecionado}
                  modeloSelecionadoForaDaLista={modeloObjetivoForaDaLista}
                  complemento={fd.objetivo_atendimento_complemento}
                  validadoPor={fd.objetivo_atendimento_complemento_validado_por}
                  validadoEm={fd.objetivo_atendimento_complemento_validado_em}
                  modelos={modelosObjetivo}
                  loadingModelos={loadingModelosObjetivo}
                  erroModelos={erroModelosObjetivo}
                  onSelecionarModelo={handleSelecionarModeloObjetivo}
                  onChangeComplemento={handleChangeComplementoObjetivo}
                  onValidar={handleValidarComplementoObjetivo}
                />
              </ModalField>
            </ModalSection>
          </div>
        );

      case 'comercial':
        return (
          <div className="space-y-5">
            <ModalSection title="Informações Comerciais" icon={<Briefcase className="h-3.5 w-3.5" />} cols={2}>
              <ModalField label="Origem">
                <Select value={fd.origem} onChange={v => set('origem', v)} placeholder="Selecione...">
                  {origens.map(o => <Select.Option key={o.codigo} value={o.codigo}>{o.nome}</Select.Option>)}
                </Select>
              </ModalField>
              <ModalField label="Temperatura">
                <Select value={fd.temperatura} onChange={v => set('temperatura', v)} placeholder="Selecione...">
                  {temperaturas.map(t => <Select.Option key={t.codigo} value={t.codigo}>{t.nome}</Select.Option>)}
                </Select>
              </ModalField>
              <ModalField label="Campanha">
                <Input value={fd.campanha} onChange={e => set('campanha', formatNome(e.target.value))} placeholder="Google Ads, Instagram..." />
              </ModalField>
              <ModalField label="Quem Indicou">
                <Input value={fd.quem_indicou} onChange={e => set('quem_indicou', formatNome(e.target.value))} placeholder="Nome de quem indicou" />
              </ModalField>
              <ModalField label="Concorrente Atual">
                <Input value={fd.concorrente_atual} onChange={e => set('concorrente_atual', formatNome(e.target.value))} />
              </ModalField>
              <ModalField label="Valor atualmente pago (R$)">
                <CurrencyInput value={fd.valor_atualmente_pago} onChange={e => set('valor_atualmente_pago', e.target.value)} placeholder="0,00" />
              </ModalField>
              <ModalField label="Expectativa Financeira" span={2}>
                <Input value={fd.expectativa_financeira} onChange={e => set('expectativa_financeira', capitalizarFrases(e.target.value))} placeholder="Orçamento do cliente, quanto espera pagar..." />
              </ModalField>
            </ModalSection>

            <ModalSection title="Observações" icon={<MessageSquare className="h-3.5 w-3.5" />} cols={1}>
              <ModalField label="Observações Gerais">
                <Textarea value={fd.observacoes} onChange={e => set('observacoes', capitalizarFrases(e.target.value))} className="min-h-[80px]" />
              </ModalField>
              <ModalField label="Tags" hint="Separadas por vírgula">
                <Input value={fd.tagsTexto} onChange={e => set('tagsTexto', capitalizarFrases(e.target.value))} placeholder="urgente, cardíaco, zona sul" />
              </ModalField>
            </ModalSection>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <WizardLayout
      variant="modal"
      isOpen={isOpen}
      onClose={handleClose}
      title={initialData ? `Editar Lead — ${initialData.nome}` : 'Novo Lead'}
      size="xl"
      fixedHeight
      steps={steps}
      activeStep={step}
      onStepChange={setStep}
      onValidationError={(msg) => toast.error(msg)}
      onSubmit={handleSubmit}
      loading={loading}
      submitLabel={initialData ? 'Salvar Alterações' : 'Cadastrar Lead'}
      // O Lead só exige o nome do contato (Etapa 1) — o atendente precisa
      // poder salvar assim que atende o telefone, sem ser obrigado a
      // percorrer as 4 etapas primeiro (fluxo real: nome + telefone → salva
      // → completa endereço/clínico/comercial depois, ou numa ligação
      // seguinte).
      submissionMode={SUBMISSION_MODES.ANY_STEP}
      sidebar={<WizardSidebar title="Resumo do Lead" items={sidebarItems} />}
    >
      {renderStep()}
    </WizardLayout>
  );
};

export default LeadFormModal;
