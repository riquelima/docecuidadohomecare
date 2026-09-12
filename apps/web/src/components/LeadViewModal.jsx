
import React, { useState, useEffect, useCallback } from 'react';
import BaseModal, { ModalField } from '@/components/BaseModal';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// Wave 6 Fase 1 — swap mecânico p/ DS Badge. O badge de status do Lead (linha
// "Proposta já gerada...") usa `statusCatalogo[].cor`, um hex EDITÁVEL pelo
// usuário na collection `leads_catalogos` (ver useLeadCatalogos.js) — cor
// dinâmica de catálogo, não um enum fechado do código. BLOCKED nesse ponto
// específico: mantido como Badge legado (alias `LegacyBadge`), fora do
// escopo mecânico da Fase 1 (consolidação de vocabulário é Fase 2).
import { Badge as LegacyBadge } from '@/components/ui/badge';
import { Badge, Button, Input, Select, CurrencyInput, DatePicker } from '@/design-system';
// 2026-07-30 (Frente 2/3 — eliminação de legado): `Label` legado mantido só
// para o rótulo do grupo de botões "Dias da semana" (fieldset de múltiplos
// controles, sem alvo único para `ModalField` associar via id) — ver
// comentário no ponto de uso. Todos os demais rótulos desta tela migraram
// para `ModalField` (padrão oficial de BaseModal.jsx).
import { Label } from '@/components/ui/label';
import { Loader2, Phone, Mail, MapPin, ArrowRightCircle, Plus, Pencil, FileText, ClipboardCheck, FolderOpen, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { uiFeedbackService } from '@/lib/uiFeedbackService';
import { useAuth } from '@/contexts/AuthContext';
import { leadService } from '@/services/leadService';
import { estudoComercialService } from '@/services/estudoComercialService';
// PASTA DE DOCUMENTOS / LINHAGEM DOCUMENTAL (24/08/2026) — aba "Documentos"
// (§"UI — Lead" da missão). Toda leitura vem de `documentFolderService`
// (agregador único — nunca monta filtro PocketBase aqui); a visualização do
// conteúdo (`documentos_gerados.conteudo_gerado`, HTML) reaproveita o MESMO
// `DocumentoViewer` já usado por `ContratoDocumentosSection.jsx` — nenhum
// viewer novo criado.
//
// Import DINÂMICO deliberado (mesmo racional já documentado acima para
// `proposalsService`/`workflowService`, CORREÇÃO 26): `documentFolderService`,
// `DocumentoViewer` e `document-workflow/index.js` puxam `pocketbaseClient`
// estaticamente na cadeia de import. Um import estático aqui arrastaria o
// cliente PocketBase real para `LeadViewModal.tabs.test.jsx` (que só mocka
// leadService/estudoComercialService/usuariosService) — quebrando esse teste
// sem nenhuma relação com a aba Documentos. Carregados sob demanda, só quando
// a aba é aberta / um documento é clicado.
// TASK-CRM-005: mesmas regras do pricingEngine (validator.js) usadas no
// formulário completo de Proposta — "Finais de Semana"/"Dias Personalizados"
// exigem período (dataInicio/dataFim), "Dias Personalizados" também exige os
// dias da semana, "Quantidade Personalizada" exige a quantidade. Este
// diálogo rápido do Lead pulava esses campos e o Calcular Pricing sempre
// falhava pra esses 3 tipos — reaproveita o mesmo vocabulário/labels do
// formulário completo, nunca duplica a regra (a validação real continua
// 100% em pricingEngine/validator.js).
// CORREÇÃO 26 (2026-08-20): `STATUS_PROPOSTA` entra na mesma importação já
// existente — rótulo humano do status da Proposta ativa do Estudo Comercial
// ("Rascunho", "Em Negociação"...), reusando o catálogo oficial em vez de
// repetir os textos aqui.
import { TIPOS_PRECIFICACAO_COM_PERIODO, DIAS_SEMANA_PROPOSTA, SUGESTAO_TIPO_PRECIFICACAO, STATUS_PROPOSTA } from '@/lib/propostasShared';
// EPIC-CRM-002/DEC-006/ADR-D034: Lead congelado (status "ganho") não aceita
// edição — mesma fonte da regra usada pelo backend (leadEngine).
import { STATUS_LEAD } from '@/lib/leadEngine';
import { useLeadCatalogos } from '@/hooks/useLeadCatalogos';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';
import * as usuariosService from '@/services/usuariosService';
import LeadTimeline from '@/components/LeadTimeline';
import LeadFollowupModal from '@/components/LeadFollowupModal';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';

const fmtData = (d) => d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '-';

// PASTA DE DOCUMENTOS (24/08/2026) — mesmo mapeamento tom×status de
// `ContratoDocumentosSection.jsx` (fonte única de rótulo: `WORKFLOW_ESTADOS`
// do document-workflow; só o tom visual é reproduzido aqui, não uma segunda
// definição de vocabulário).
const TOM_ESTADO_DOCUMENTO_LEAD = {
  rascunho: 'neutral', gerado: 'info', em_revisao: 'attention', aprovado: 'positive',
  pdf_gerado: 'info', assinado: 'positive', arquivado: 'neutral', cancelado: 'critical', excluido: 'critical',
};
// `estados` vem de `document-workflow/index.js` (ESTADOS_METADATA),
// carregado dinamicamente pela Pasta de Documentos — ver comentário de
// import acima. Sem ele ainda carregado, cai no status cru (nunca quebra).
const BadgeStatusDocumentoLead = ({ status, estados }) => {
  const estado = estados?.[status];
  if (!estado) return status ? <Badge tone="neutral" className="text-[11px]">{status}</Badge> : null;
  return <Badge tone={TOM_ESTADO_DOCUMENTO_LEAD[status] || 'neutral'} className="text-[11px]">{estado.label}</Badge>;
};

// TASK-HML-006: mesmos 7 códigos fechados do pricingEngine (ADR-D002) — único
// vocabulário aceito pelo campo select `tipo_precificacao` de Simulação/Proposta.
const TIPOS_PRECIFICACAO = [
  { codigo: 'doze_horas_diario', nome: '12 Horas Diário' },
  { codigo: 'vinte_quatro_horas', nome: '24 Horas' },
  { codigo: 'segunda_a_sexta', nome: 'Segunda a Sexta' },
  { codigo: 'segunda_a_sabado', nome: 'Segunda a Sábado' },
  { codigo: 'finais_de_semana', nome: 'Finais de Semana' },
  { codigo: 'dias_personalizados', nome: 'Dias Personalizados' },
  { codigo: 'quantidade_personalizada', nome: 'Quantidade Personalizada' },
];

/**
 * LeadViewModal — visão completa de um Lead: dados, timeline, follow-ups,
 * mudança de status/responsável, e a única conversão permitida
 * (Lead → Estudo Comercial), sempre uma ação explícita do usuário.
 *
 * TASK-CRM-002: migrado para o BaseModal oficial (container/header/body/
 * footer padronizados); erros de `leadService` sempre exibidos com detalhe
 * técnico real (nunca só "Erro ao salvar Lead").
 */
/**
 * @param {function} [onAbrirProposta] CORREÇÃO 26 (2026-08-20) — opcional e
 *   ADITIVO: recebe o registro da Proposta ativa do Estudo Comercial quando o
 *   operador pede para abri-la. Fica a cargo do container (a página que rende
 *   o modal) decidir COMO abrir — este modal deliberadamente não conhece
 *   roteamento (`useNavigate` aqui quebraria os testes que o renderizam fora
 *   de um Router, e criaria um acoplamento que nenhum outro modal do projeto
 *   tem). Sem esta prop, a tela ainda informa qual Proposta existe e continua
 *   impedindo a criação de uma segunda — só não exibe o botão de atalho.
 */
const LeadViewModal = ({ isOpen, onClose, lead, onEdit, onSuccess, onIniciarVisita, autoAbrirProposta, onAbrirProposta }) => {
  const { currentUser } = useAuth();
  const { status: statusCatalogo } = useLeadCatalogos();
  const [leadAtual, setLeadAtual] = useState(lead);
  const [followups, setFollowups] = useState([]);
  const [loadingFups, setLoadingFups] = useState(false);
  const [convertendo, setConvertendo] = useState(false);
  const [fupModalOpen, setFupModalOpen] = useState(false);
  const [tab, setTab] = useState('detalhes');

  // PASTA DE DOCUMENTOS (24/08/2026) — carregada só quando a aba é aberta
  // (evita 1 leitura agregada extra em todo carregamento do Lead), e mantida
  // em cache por `leadId` enquanto o modal permanece aberto (troca de aba não
  // busca de novo).
  const [pastaDocumentos, setPastaDocumentos] = useState(null);
  const [pastaDocumentosLeadId, setPastaDocumentosLeadId] = useState(null);
  const [carregandoPasta, setCarregandoPasta] = useState(false);
  const [erroPasta, setErroPasta] = useState(null);
  const [estadosDocumento, setEstadosDocumento] = useState(null);
  const [viewerDocId, setViewerDocId] = useState(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [DocumentoViewerLazy, setDocumentoViewerLazy] = useState(null);

  useEffect(() => {
    if (!isOpen || tab !== 'documentos' || !leadAtual?.id) return;
    if (pastaDocumentosLeadId === leadAtual.id && pastaDocumentos) return; // já em cache
    let cancelado = false;
    setCarregandoPasta(true);
    setErroPasta(null);
    Promise.all([
      import('@/services/documentFolderService'),
      import('@/lib/document-workflow/index.js'),
    ])
      .then(([{ documentFolderService }, { ESTADOS_METADATA }]) => {
        if (cancelado) return;
        setEstadosDocumento(ESTADOS_METADATA);
        return documentFolderService.obterPastaLead(leadAtual.id);
      })
      .then((pasta) => { if (!cancelado && pasta) { setPastaDocumentos(pasta); setPastaDocumentosLeadId(leadAtual.id); } })
      .catch((err) => {
        if (cancelado) return;
        console.error('[LeadViewModal] Falha ao carregar Pasta de Documentos:', err);
        setErroPasta('Não foi possível carregar os documentos deste Lead.');
      })
      .finally(() => { if (!cancelado) setCarregandoPasta(false); });
    return () => { cancelado = true; };
  }, [isOpen, tab, leadAtual?.id, pastaDocumentosLeadId, pastaDocumentos]);

  const handleVerDocumentoLead = async (docId) => {
    if (!DocumentoViewerLazy) {
      const mod = await import('@/components/DocumentoViewer');
      setDocumentoViewerLazy(() => mod.default);
    }
    setViewerDocId(docId);
    setViewerOpen(true);
  };

  // TASK-HML-006: geração manual da Proposta Rascunho (separada da conversão do Lead)
  const [gerandoProposta, setGerandoProposta] = useState(false);
  const [mostrarFormProposta, setMostrarFormProposta] = useState(false);
  const [valorPlantao, setValorPlantao] = useState('');
  const [tipoPrecificacao, setTipoPrecificacao] = useState('');
  // TASK-CRM-005: campos condicionais exigidos pelo pricingEngine para
  // finais_de_semana/dias_personalizados (período) e quantidade_personalizada.
  const [dataInicioPeriodo, setDataInicioPeriodo] = useState('');
  const [dataFimPeriodo, setDataFimPeriodo] = useState('');
  const [diasSelecionados, setDiasSelecionados] = useState([]);
  const [quantidadePersonalizada, setQuantidadePersonalizada] = useState('');
  const exigePeriodo = TIPOS_PRECIFICACAO_COM_PERIODO.has(tipoPrecificacao);
  const exigeDiasSemana = tipoPrecificacao === 'dias_personalizados';
  const exigeQuantidade = tipoPrecificacao === 'quantidade_personalizada';
  const toggleDiaSemana = (valor) => {
    setDiasSelecionados((prev) => prev.includes(valor) ? prev.filter((d) => d !== valor) : [...prev, valor]);
  };
  const limparCamposProposta = () => {
    setValorPlantao(''); setTipoPrecificacao('');
    setDataInicioPeriodo(''); setDataFimPeriodo(''); setDiasSelecionados([]); setQuantidadePersonalizada('');
  };
  // CORREÇÃO 26 (2026-08-20) — "1 Estudo Comercial = 1 Proposta ativa".
  // Esta tela era o gatilho do problema reproduzido pelo PO (1 Lead → 3
  // Propostas): o botão "Gerar Proposta Rascunho" NUNCA desaparecia, porque o
  // Lead permanece em `status='estudo_comercial'` para sempre depois de gerar
  // a Proposta (remoção deliberada de `avancarLeadPropostaRascunhoWF`,
  // ADR-CRM-004 Fase 3 — decisão correta em si, mas que deixou esta tela sem
  // nenhum sinal para desabilitar o botão). Agora a tela consulta o slot do
  // Estudo Comercial e oferece a ação COERENTE com o que já existe.
  // ⚠️ Esta é APENAS a camada de UX. A regra real vive no workflow
  // (`criarSimulacaoInicialWF`/`criarPropostaRascunhoWF`) e no guarda
  // server-side (`pb_hooks/bloqueio-proposta-duplicada.pb.js`) — esconder o
  // botão nunca foi, sozinho, uma proteção (exigência explícita do mandato).
  const [propostaAtivaEC, setPropostaAtivaEC] = useState(null);
  // TASK-CRM-006: pré-preenche (nunca trava) o formulário de "Gerar Proposta"
  // com o que já foi cadastrado na Necessidade do Lead — ADR-D018 continua
  // valendo (tipo_atendimento/tipo_precificacao são vocabulários
  // independentes), isto é só uma SUGESTÃO via SUGESTAO_TIPO_PRECIFICACAO
  // (propostasShared.js); o operador pode trocar tudo antes de confirmar.
  const abrirFormProposta = () => {
    const sugestao = SUGESTAO_TIPO_PRECIFICACAO[leadAtual.tipo_atendimento];
    if (sugestao) {
      setTipoPrecificacao(sugestao);
      if (TIPOS_PRECIFICACAO_COM_PERIODO.has(sugestao) && leadAtual.previsao_inicio) {
        setDataInicioPeriodo(String(leadAtual.previsao_inicio).slice(0, 10));
      }
    }
    setMostrarFormProposta(true);
  };

  // TASK-HML-007: "Responsável Comercial" (interno, usuário do sistema que
  // trabalha o Lead) é um conceito DIFERENTE de "Responsável pelo Paciente"
  // (o cliente/família — lead.responsavel_nome, na aba "Responsável" do
  // formulário). `lead.responsavel_id` hoje guarda o e-mail de quem criou/
  // move o Lead (ver leadService.criarLead) — nunca o e-mail do usuário
  // logado por acaso, mas o rótulo genérico "Responsável" e a ausência de
  // exibição do responsável pelo paciente causavam a confusão. Resolvido
  // aqui só a exibição (nome em vez de e-mail cru, quando encontrado) — sem
  // criar relação nova no schema (`users` continua referenciado por
  // e-mail/texto, não por relation; ver Pendência de Homologação registrada).
  const [usuariosPorEmail, setUsuariosPorEmail] = useState({});
  const [delOpen, setDelOpen] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    usuariosService.listar().then(lista => {
      const mapa = {};
      (lista || []).forEach(u => { if (u.email) mapa[u.email] = u; });
      setUsuariosPorEmail(mapa);
    }).catch(() => {});
  }, [isOpen]);
  const responsavelComercial = usuariosPorEmail[leadAtual?.responsavel_id] || null;

  const carregarFollowups = useCallback(async (leadId) => {
    setLoadingFups(true);
    try { setFollowups(await leadService.listarFollowups(leadId)); }
    catch (err) {
      console.error('[LeadViewModal] Erro ao carregar follow-ups:', err);
      toast.error(getPbErrorMessage(err, 'Erro ao carregar follow-ups.'));
    }
    finally { setLoadingFups(false); }
  }, []);

  useEffect(() => {
    setLeadAtual(lead);
    if (isOpen && lead?.id) { setTab('detalhes'); carregarFollowups(lead.id); }
  }, [isOpen, lead, carregarFollowups]);

  // TASK-CRM-007: o card "Visita Técnica e Avaliação" era estático (sempre
  // "Iniciar Visita Técnica", nenhuma indicação de status) — busca o Estudo
  // Comercial (se já existir) só para refletir o status real e trocar o
  // rótulo do botão. Não cria nada aqui — buscarOuCriarPorLead (que cria a
  // Visita) só roda dentro do próprio Assistente, ao ser aberto.
  const [estudoAvaliacao, setEstudoAvaliacao] = useState(null);
  useEffect(() => {
    if (!isOpen || !leadAtual?.estudo_comercial_id) { setEstudoAvaliacao(null); return; }
    let cancelado = false;
    estudoComercialService.buscarPorId(leadAtual.estudo_comercial_id)
      .then((ec) => { if (!cancelado) setEstudoAvaliacao(ec); })
      .catch(() => { if (!cancelado) setEstudoAvaliacao(null); });
    return () => { cancelado = true; };
  }, [isOpen, leadAtual?.estudo_comercial_id]);

  const statusAvaliacaoTecnica = (() => {
    if (estudoAvaliacao?.avaliacao_tecnica_concluida) {
      return { badge: 'Avaliação concluída', botao: 'Ver Resultado da Avaliação', variant: 'success' };
    }
    const iniciada = !!(estudoAvaliacao?.visita_tecnica_id
      || estudoAvaliacao?.avaliacao_tecnica_escala
      || estudoAvaliacao?.avaliacao_tecnica_tipo_atendimento);
    if (iniciada) {
      return { badge: 'Em andamento', botao: 'Continuar Avaliação', variant: 'progress' };
    }
    return { badge: null, botao: 'Iniciar Visita Técnica', variant: 'none' };
  })();

  // EPIC-CRM-003: ao voltar do Resumo Executivo do Assistente de Visita/
  // Avaliação Técnica com "Gerar Proposta Comercial", abre direto o
  // formulário rápido de Proposta desta tela — zero cliques extras.
  useEffect(() => {
    if (isOpen && autoAbrirProposta && lead?.status === 'estudo_comercial' && lead?.estudo_comercial_id) {
      abrirFormProposta();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, autoAbrirProposta, lead?.id]);

  // CORREÇÃO 26 (2026-08-20) — consulta o slot de Proposta ativa do Estudo
  // Comercial para decidir QUAL ação oferecer (gerar × abrir a existente).
  //
  // Import DINÂMICO e try/catch deliberados: esta tela tem testes que a
  // renderizam com apenas alguns serviços mockados (`LeadViewModal.tabs.test.
  // jsx`). Um import estático de `proposalsService` arrastaria o cliente
  // PocketBase real para dentro desses testes. Falha aqui é NÃO-FATAL — a
  // tela apenas volta a oferecer "Gerar Proposta", e a criação indevida
  // continua barrada pelo workflow e pelo hook server-side (que são as
  // proteções reais).
  useEffect(() => {
    let cancelado = false;
    (async () => {
      if (!isOpen || !lead?.estudo_comercial_id) { setPropostaAtivaEC(null); return; }
      try {
        const [{ propostas: propSvc }, { ehPropostaAtiva }] = await Promise.all([
          import('@/services/proposalsService'),
          import('@/lib/propostaVersioningEngine'),
        ]);
        const lista = await propSvc.listar({
          filter: `estudo_comercial_id = "${lead.estudo_comercial_id}"`,
        });
        if (cancelado) return;
        setPropostaAtivaEC((lista || []).find((p) => ehPropostaAtiva(p.status)) || null);
      } catch (err) {
        if (!cancelado) setPropostaAtivaEC(null);
        console.warn('[LeadViewModal] Não foi possível verificar a Proposta ativa do Estudo Comercial (não-fatal):', err?.message);
      }
    })();
    return () => { cancelado = true; };
  }, [isOpen, lead?.estudo_comercial_id]);

  if (!leadAtual) return null;

  const operadorId = currentUser?.email || 'Sistema';

  const handleMudarStatus = async (novoStatus) => {
    const resultado = await leadService.mudarStatus(leadAtual.id, novoStatus, operadorId);
    if (!resultado.ok) {
      console.error('[LeadViewModal] Erro ao mudar status:', resultado.erro);
      toast.error(resultado.erro?.mensagem || 'Erro ao mudar status.');
      return;
    }
    setLeadAtual(resultado.dados);
    toast.success('Status atualizado.');
    onSuccess?.();
  };

  const handleConverter = async () => {
    setConvertendo(true);
    try {
      // TASK-HML-004: Idempotência — 4 casos
      // Caso 2: EC já existe → abrir EC (não recriar)
      if (leadAtual.estudo_comercial_id) {
        toast.info('Estudo Comercial já existe para este Lead. Abrindo...');
        // TODO: navegar para tela do EC quando implementada
        onSuccess?.();
        return;
      }

      // Caso 1: EC não existe → criar via Workflow
      const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
      const resultado = await wfe.executar(WORKFLOW_IDS.CONVERSAO_LEAD_EC, {
        leadId: leadAtual.id,
        lead: leadAtual,
        operadorId,
      });
      if (!resultado.ok) {
        console.error('[LeadViewModal] Erro ao converter Lead via Workflow:', resultado.erro);
        toast.error(resultado.erro?.mensagem || 'Erro ao converter Lead.');
        return;
      }
      // Recarrega o Lead atualizado
      // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos.
      uiFeedbackService.avisosDeWorkflow(resultado);
      const leadAtualizado = await leadService.buscarPorId(leadAtual.id);
      setLeadAtual(leadAtualizado);
      toast.success('Estudo Comercial criado com sucesso!');
      onSuccess?.();
    } catch (err) {
      console.error('[LeadViewModal] Exceção inesperada ao converter Lead:', err);
      toast.error(getPbErrorMessage(err, 'Erro ao converter Lead.'));
    } finally { setConvertendo(false); }
  };

  // TASK-HML-006: ação manual e separada — cria Simulação → calcula Pricing →
  // cria Proposta Rascunho → avança Lead no Kanban, tudo em um único clique,
  // mas só depois que o operador informa o valor do plantão e o tipo de
  // precificação (nunca herdados automaticamente do Lead — ADR-D018).
  const handleGerarProposta = async () => {
    if (!valorPlantao || Number(valorPlantao) <= 0) {
      toast.error('Informe o valor do plantão para gerar a proposta.');
      return;
    }
    if (!tipoPrecificacao) {
      toast.error('Selecione o tipo de precificação.');
      return;
    }
    if (exigePeriodo && (!dataInicioPeriodo || !dataFimPeriodo)) {
      toast.error('Informe o período (data início e fim) — obrigatório para este tipo de precificação.');
      return;
    }
    if (exigeDiasSemana && diasSelecionados.length === 0) {
      toast.error('Selecione ao menos um dia da semana.');
      return;
    }
    if (exigeQuantidade && (!quantidadePersonalizada || Number(quantidadePersonalizada) <= 0)) {
      toast.error('Informe a quantidade personalizada de plantões.');
      return;
    }
    setGerandoProposta(true);
    try {
      // CORREÇÃO 26 (2026-08-20) — releitura FRESCA do banco no momento do
      // clique, no mesmo espírito de `handleConverter` (que já fazia isso para
      // a conversão Lead → Estudo Comercial). Não confia no estado da tela:
      // entre o carregamento do modal e o clique, outra sessão/aba pode ter
      // criado a Proposta. Não substitui o guarda do workflow nem o hook
      // server-side — é a primeira das três camadas, a que dá o melhor
      // feedback ao operador.
      try {
        const [{ propostas: propSvc }, { ehPropostaAtiva }] = await Promise.all([
          import('@/services/proposalsService'),
          import('@/lib/propostaVersioningEngine'),
        ]);
        const lista = await propSvc.listar({
          filter: `estudo_comercial_id = "${leadAtual.estudo_comercial_id}"`,
        });
        const jaAtiva = (lista || []).find((p) => ehPropostaAtiva(p.status));
        if (jaAtiva) {
          setPropostaAtivaEC(jaAtiva);
          setMostrarFormProposta(false);
          limparCamposProposta();
          toast.info(`Este Estudo Comercial já possui a Proposta ${jaAtiva.numero_proposta || jaAtiva.id}. Para apresentar outros valores ao cliente, adicione Cenários dentro dela.`);
          return;
        }
      } catch (errCheck) {
        // Não-fatal: segue para o workflow, que tem o próprio guarda (e o
        // servidor tem o dele). Nunca bloqueia o operador por uma falha de
        // leitura desta checagem de conveniência.
        console.warn('[LeadViewModal] Checagem de Proposta ativa falhou (não-fatal, workflow/servidor ainda protegem):', errCheck?.message);
      }

      const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');
      const resultado = await wfe.executar(WORKFLOW_IDS.GERAR_PROPOSTA_RASCUNHO, {
        leadId: leadAtual.id,
        lead: leadAtual,
        estudoComercialId: leadAtual.estudo_comercial_id,
        valorPlantao: Number(valorPlantao),
        tipoPrecificacao,
        dataInicio: exigePeriodo ? dataInicioPeriodo : null,
        dataFim: exigePeriodo ? dataFimPeriodo : null,
        diasSelecionados: exigeDiasSemana ? diasSelecionados : null,
        quantidadePersonalizada: exigeQuantidade ? Number(quantidadePersonalizada) : null,
        operadorId,
      });
      if (!resultado.ok) {
        console.error('[LeadViewModal] Erro ao gerar Proposta Rascunho:', resultado.erro);
        // BUG (mesmo padrão de useConverterProposta.js/useContratos.js):
        // resultadoErro() do WorkflowEngine grava `erro` como STRING, não
        // `{mensagem}` — corrigido para não esconder o motivo real atrás de
        // um texto genérico.
        toast.error(resultado.erro || 'Erro ao gerar Proposta Rascunho.');
        return;
      }
      const leadAtualizado = await leadService.buscarPorId(leadAtual.id);
      setLeadAtual(leadAtualizado);
      setMostrarFormProposta(false);
      limparCamposProposta();
      toast.success('Proposta Rascunho criada com sucesso!');
      // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos — aqui,
      // tipicamente, o documento da Proposta que não pôde ser gerado.
      uiFeedbackService.avisosDeWorkflow(resultado);
      onSuccess?.();
    } catch (err) {
      console.error('[LeadViewModal] Exceção inesperada ao gerar Proposta Rascunho:', err);
      toast.error(getPbErrorMessage(err, 'Erro ao gerar Proposta Rascunho.'));
    } finally { setGerandoProposta(false); }
  };

  const handleExcluir = () => setDelOpen(true);

  const confirmarExcluir = async () => {
    setExcluindo(true);
    try {
      const resultado = await leadService.excluirLead(leadAtual.id);
      if (!resultado.ok) {
        toast.error(resultado.erro?.mensagem || 'Erro ao excluir Lead.');
        return;
      }
      toast.success('Lead excluído com sucesso.');
      setDelOpen(false);
      onClose();
      onSuccess?.();
    } catch (err) {
      toast.error(getPbErrorMessage(err, 'Erro ao excluir Lead.'));
    } finally {
      setExcluindo(false);
    }
  };

  const jaConvertido = !!leadAtual.estudo_comercial_id;
  const leadCongelado = leadAtual.status === STATUS_LEAD.GANHO;

  return (
    <>
      <BaseModal
        isOpen={isOpen}
        onClose={onClose}
        title={leadAtual.nome}
        headerExtra={<Badge tone="neutral" className="text-[10px] font-normal w-fit">{leadAtual.codigo}</Badge>}
        size="lg"
        footer={(
          <div className="flex w-full justify-between">
            <Button type="button" variant="danger" size="compact" onClick={handleExcluir}>
              Excluir lead
            </Button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>Fechar</Button>
              <Button
                variant="primary"
                disabled={leadCongelado}
                title={leadCongelado ? 'Edição bloqueada — Lead ganho (congelado)' : undefined}
                onClick={() => onEdit?.(leadAtual)}
              >
                <Pencil className="h-4 w-4" /> Editar
              </Button>
            </div>
          </div>
        )}
      >
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="detalhes">Detalhes</TabsTrigger>
            <TabsTrigger value="followups">Follow-ups ({followups.length})</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="documentos"><FolderOpen className="h-3.5 w-3.5 mr-1" />Documentos</TabsTrigger>
          </TabsList>

          <TabsContent value="detalhes" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {leadAtual.telefone && <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />{leadAtual.telefone}</div>}
              {leadAtual.whatsapp && <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />{leadAtual.whatsapp} (WhatsApp)</div>}
              {leadAtual.email && <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" />{leadAtual.email}</div>}
              {leadAtual.cidade && <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" />{leadAtual.cidade}{leadAtual.estado ? `/${leadAtual.estado}` : ''}</div>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ModalField label="Status (Pipeline)">
                <Select value={leadAtual.status} onChange={handleMudarStatus} disabled={jaConvertido && leadAtual.status === 'estudo_comercial'}>
                  {statusCatalogo.map(s => <Select.Option key={s.codigo} value={s.codigo}>{s.nome}</Select.Option>)}
                </Select>
              </ModalField>
              <ModalField label="Responsável Comercial (interno)">
                <p className="text-sm py-2 px-3 rounded-md border bg-muted/30">
                  {responsavelComercial?.name || leadAtual.responsavel_id || '—'}
                </p>
              </ModalField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div><p className="text-xs text-muted-foreground">Primeiro contato</p><p>{fmtData(leadAtual.data_primeiro_contato)}</p></div>
              <div><p className="text-xs text-muted-foreground">Último contato</p><p>{fmtData(leadAtual.data_ultimo_contato)}</p></div>
              <div><p className="text-xs text-muted-foreground">Próximo follow-up</p><p>{fmtData(leadAtual.proximo_followup)}</p></div>
              <div><p className="text-xs text-muted-foreground">Origem</p><p className="capitalize">{leadAtual.origem || '—'}</p></div>
            </div>

            {/* TASK-HML-007: Responsável pelo Paciente/Financeiro — conceito
                distinto do Responsável Comercial acima. Dados vêm da aba
                "Responsável" do LeadFormModal (lead.responsavel_*), nunca do
                usuário logado. É esta pessoa (não o operador) que alimenta o
                bloco "Responsável Financeiro" da Proposta/snapshot_comercial. */}
            {(leadAtual.responsavel_nome || leadAtual.responsavel_cpf || leadAtual.responsavel_telefone) && (
              <div className="rounded-lg border p-3 space-y-1.5">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Responsável pelo Paciente</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <div><span className="text-muted-foreground">Nome: </span>{leadAtual.responsavel_nome || '—'}</div>
                  <div><span className="text-muted-foreground">Parentesco: </span>{leadAtual.responsavel_parentesco || '—'}</div>
                  <div><span className="text-muted-foreground">CPF: </span>{leadAtual.responsavel_cpf || '—'}</div>
                  <div><span className="text-muted-foreground">Telefone: </span>{leadAtual.responsavel_telefone || '—'}</div>
                  <div><span className="text-muted-foreground">WhatsApp: </span>{leadAtual.responsavel_whatsapp || '—'}</div>
                  <div><span className="text-muted-foreground">Email: </span>{leadAtual.responsavel_email || '—'}</div>
                </div>
              </div>
            )}

            {Array.isArray(leadAtual.tags) && leadAtual.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {leadAtual.tags.map((t, i) => <Badge key={i} tone="neutral" className="text-[11px]">{t}</Badge>)}
              </div>
            )}

            {leadAtual.observacoes && (
              <div className="rounded-lg border bg-muted/20 p-3 text-sm text-muted-foreground">{leadAtual.observacoes}</div>
            )}

            {/* EPIC-CRM-003: entrada única da Jornada Comercial Guiada — a
                Visita Técnica NUNCA é um módulo à parte, só se abre a partir
                daqui. O próprio Assistente decide a fase certa (Visita,
                Avaliação ou Resumo) ao carregar. */}
            {!leadCongelado && (
              <div className="rounded-xl border bg-accent/5 border-accent/20 p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">Visita Técnica e Avaliação</p>
                  {statusAvaliacaoTecnica.badge && (
                    <Badge
                      tone={statusAvaliacaoTecnica.variant === 'success' ? 'positive' : 'neutral'}
                      className="text-[11px]"
                    >
                      {statusAvaliacaoTecnica.badge}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Assistente guiado: registra a visita, conduz a avaliação técnica e gera o Resumo Executivo — sem redigitar nada do Lead.
                </p>
                <Button size="compact" variant="primary" onClick={() => onIniciarVisita?.(leadAtual)}>
                  <ClipboardCheck className="h-4 w-4" /> {statusAvaliacaoTecnica.botao}
                </Button>
              </div>
            )}

            <div className="rounded-xl border bg-primary/5 border-primary/20 p-4 space-y-2">
              <p className="text-sm font-semibold">Estudo Comercial</p>
              {jaConvertido ? (
                <>
                  <p className="text-xs text-muted-foreground">
                    Este Lead já possui um Estudo Comercial vinculado.
                  </p>
                  {/* CORREÇÃO 26 (2026-08-20) — "1 Estudo Comercial = 1
                      Proposta ativa". Quando o slot já está ocupado, a tela
                      NÃO oferece mais uma ação que aparenta criar outra
                      Proposta: mostra qual Proposta já existe e oferece abri-la
                      (quando o container souber navegar até ela). */}
                  {leadAtual.status === 'estudo_comercial' && propostaAtivaEC && (
                    <div className="rounded-lg border bg-card p-3 space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Este Estudo Comercial já possui uma Proposta:{' '}
                        <span className="font-medium text-foreground">
                          {propostaAtivaEC.numero_proposta || propostaAtivaEC.id}
                        </span>
                        {STATUS_PROPOSTA[propostaAtivaEC.status] ? ` — ${STATUS_PROPOSTA[propostaAtivaEC.status]}` : ''}.
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Para apresentar valores, jornadas ou combinações diferentes ao cliente, adicione
                        <strong> Cenários</strong> dentro dessa Proposta — não é preciso (nem permitido) criar outra Proposta.
                      </p>
                      {onAbrirProposta && (
                        <Button variant="primary" size="compact" onClick={() => onAbrirProposta(propostaAtivaEC)}>
                          <FileText className="h-4 w-4" />
                          Abrir Proposta
                        </Button>
                      )}
                    </div>
                  )}
                  {leadAtual.status === 'estudo_comercial' && !propostaAtivaEC && !mostrarFormProposta && (
                    <Button variant="primary" size="compact" onClick={abrirFormProposta}>
                      <FileText className="h-4 w-4" />
                      Gerar Proposta Rascunho
                    </Button>
                  )}
                  {leadAtual.status === 'estudo_comercial' && !propostaAtivaEC && mostrarFormProposta && (
                    <div className="rounded-lg border bg-card p-3 space-y-3">
                      {SUGESTAO_TIPO_PRECIFICACAO[leadAtual.tipo_atendimento] && (
                        <p className="text-[11px] text-muted-foreground">
                          Tipo de precificação {TIPOS_PRECIFICACAO_COM_PERIODO.has(SUGESTAO_TIPO_PRECIFICACAO[leadAtual.tipo_atendimento]) && leadAtual.previsao_inicio ? 'e período ' : ''}
                          sugeridos a partir da Necessidade cadastrada no Lead — revise antes de confirmar.
                        </p>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <ModalField label="Valor do plantão (R$)">
                          <CurrencyInput value={valorPlantao} onChange={e => setValorPlantao(e.target.value)} placeholder="0,00" />
                        </ModalField>
                        <ModalField label="Tipo de Precificação">
                          <Select value={tipoPrecificacao} onChange={setTipoPrecificacao} placeholder="Selecione...">
                            {TIPOS_PRECIFICACAO.map(t => <Select.Option key={t.codigo} value={t.codigo}>{t.nome}</Select.Option>)}
                          </Select>
                        </ModalField>
                      </div>
                      {/* TASK-CRM-005: campos condicionais — mesma exigência de
                          pricingEngine/validator.js usada no formulário completo
                          de Proposta (nunca duplicar a regra, só a coleta aqui). */}
                      {exigePeriodo && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <ModalField label="Período — Início" required>
                            <DatePicker name="dataInicioPeriodo" value={dataInicioPeriodo} onChange={setDataInicioPeriodo} />
                          </ModalField>
                          <ModalField label="Período — Fim" required>
                            <DatePicker name="dataFimPeriodo" value={dataFimPeriodo} onChange={setDataFimPeriodo} />
                          </ModalField>
                        </div>
                      )}
                      {exigeDiasSemana && (
                        <div className="space-y-1.5">
                          {/* 2026-07-30 (Frente 2/3 — eliminação de legado):
                              <Label> legado mantido DELIBERADAMENTE — rótulo de
                              um grupo de botões (fieldset), não de um único
                              controle bindável; `ModalField` não se aplica aqui
                              (mesmo caso documentado em TransicaoComercialDialog.jsx). */}
                          <Label className="text-xs">Dias da semana <span className="text-destructive">*</span></Label>
                          <div className="flex flex-wrap gap-1.5">
                            {DIAS_SEMANA_PROPOSTA.map((d) => (
                              <Button
                                key={d.valor} type="button" size="compact"
                                variant={diasSelecionados.includes(d.valor) ? 'primary' : 'outline'}
                                className="text-xs"
                                onClick={() => toggleDiaSemana(d.valor)}
                              >
                                {d.label}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}
                      {exigeQuantidade && (
                        <div className="sm:w-1/2">
                          <ModalField label="Quantidade de Plantões" required>
                            <Input type="number" min="1" value={quantidadePersonalizada} onChange={e => setQuantidadePersonalizada(e.target.value)} placeholder="0" />
                          </ModalField>
                        </div>
                      )}
                      <div className="flex justify-end gap-2">
                        <Button size="compact" variant="outline" onClick={() => { setMostrarFormProposta(false); limparCamposProposta(); }} disabled={gerandoProposta}>Cancelar</Button>
                        <Button variant="primary" size="compact" onClick={handleGerarProposta} disabled={gerandoProposta}>
                          {gerandoProposta ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                          Confirmar e Gerar Proposta
                        </Button>
                      </div>
                    </div>
                  )}
                  {leadAtual.status !== 'estudo_comercial' && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
                      Proposta já gerada — status atual do Lead:
                      {(() => {
                        const statusInfo = statusCatalogo.find(s => s.codigo === leadAtual.status);
                        // BLOCKED — cor dinâmica de catálogo (leads_catalogos.cor,
                        // editável pelo usuário), fora do escopo mecânico da Fase 1.
                        return (
                          <LegacyBadge
                            className="text-[11px] border"
                            style={statusInfo?.cor ? { background: `${statusInfo.cor}1A`, color: statusInfo.cor, borderColor: `${statusInfo.cor}40` } : undefined}
                          >
                            {statusInfo?.nome || leadAtual.status}
                          </LegacyBadge>
                        );
                      })()}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="text-xs text-muted-foreground">
                    Cria um Estudo Comercial com todos os dados deste Lead (zero redigitação).
                  </p>
                  <Button variant="primary" size="compact" onClick={handleConverter} disabled={convertendo}>
                    {convertendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRightCircle className="h-4 w-4" />}
                    Criar Estudo Comercial
                  </Button>
                </>
              )}
            </div>
          </TabsContent>

          <TabsContent value="followups" className="mt-4 space-y-3">
            <div className="flex justify-end">
              <Button size="compact" variant="outline" onClick={() => setFupModalOpen(true)}><Plus className="h-4 w-4" /> Novo Follow-up</Button>
            </div>
            {loadingFups ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
            ) : followups.length === 0 ? (
              <div className="text-center text-muted-foreground py-8 text-sm">Nenhum follow-up registrado.</div>
            ) : (
              <div className="space-y-2">
                {followups.map(f => (
                  <div key={f.id} className="rounded-lg border bg-card p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium capitalize">{f.tipo || 'Follow-up'}</span>
                      <span className="text-xs text-muted-foreground">{fmtData(f.data)}</span>
                    </div>
                    {f.resultado && <p className="text-xs text-muted-foreground mt-1">{f.resultado}</p>}
                    {f.proxima_acao && <p className="text-xs mt-1"><span className="text-muted-foreground">Próxima ação:</span> {f.proxima_acao}</p>}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="timeline" className="mt-4">
            <LeadTimeline timeline={leadAtual.timeline} />
          </TabsContent>

          {/* PASTA DE DOCUMENTOS (24/08/2026) — "UM DOCUMENTO OFICIAL, MÚLTIPLAS
              VISÕES CONTEXTUAIS": esta aba só EXIBE o que já existe (Estudo
              Comercial, Propostas nascidas deste Lead e seus documentos,
              documentos ligados diretamente ao Lead) — nunca cria uma segunda
              Central de Documentos nem duplica um `documentos_gerados`. */}
          <TabsContent value="documentos" className="mt-4 space-y-4">
            {carregandoPasta ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
            ) : erroPasta ? (
              <div className="text-center text-muted-foreground py-8 text-sm">{erroPasta}</div>
            ) : !pastaDocumentos ? null : (
              <>
                <div className="rounded-lg border bg-card p-3 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Estudo Comercial</p>
                  {!pastaDocumentos.estudoComercial?.atual ? (
                    <p className="text-xs text-muted-foreground">Nenhum Estudo Comercial vinculado ainda.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {(pastaDocumentos.estudoComercial.versoes?.length
                        ? pastaDocumentos.estudoComercial.versoes
                        : [pastaDocumentos.estudoComercial.atual]
                      ).map((ec) => (
                        <div key={ec.id} className="flex items-center justify-between text-sm gap-2">
                          <span className="truncate">{ec.numero_estudo} — v{ec.versao}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            {ec.vigente && <Badge tone="positive" className="text-[11px]">Vigente</Badge>}
                            <span className="text-xs text-muted-foreground">{fmtData(ec.created)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-lg border bg-card p-3 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Propostas ({pastaDocumentos.propostas.length})
                  </p>
                  {pastaDocumentos.propostas.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Nenhuma Proposta nascida deste Lead ainda.</p>
                  ) : (
                    <div className="space-y-2">
                      {pastaDocumentos.propostas.map((p) => (
                        <div key={p.id} className="rounded-lg border bg-muted/10 p-3 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium truncate">{p.numeroProposta || p.id} · v{p.versao}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              {STATUS_PROPOSTA[p.status] && <Badge tone="neutral" className="text-[11px]">{STATUS_PROPOSTA[p.status]}</Badge>}
                              {onAbrirProposta && (
                                <Button size="icon" variant="ghost" title="Abrir Proposta" onClick={() => onAbrirProposta(p)}>
                                  <FileText className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground">{fmtData(p.dataEmissao)}</p>
                          {p.documentos.length > 0 && (
                            <div className="pl-2 border-l space-y-1">
                              {p.documentos.map((doc) => (
                                <div key={doc.id} className="flex items-center justify-between gap-2 text-xs">
                                  <span className="truncate text-muted-foreground">{doc.titulo} · v{doc.versao}</span>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <BadgeStatusDocumentoLead status={doc.status} estados={estadosDocumento} />
                                    <Button size="icon" variant="ghost" title="Visualizar documento" onClick={() => handleVerDocumentoLead(doc.id)}>
                                      <Eye className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {pastaDocumentos.documentos.length > 0 && (
                  <div className="rounded-lg border bg-card p-3 space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Documentos ({pastaDocumentos.documentos.length})
                    </p>
                    <div className="space-y-1.5">
                      {pastaDocumentos.documentos.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between gap-2 text-sm">
                          <div className="min-w-0">
                            <p className="truncate">{doc.titulo}</p>
                            <p className="text-xs text-muted-foreground">{doc.tipo || 'Documento'} · {fmtData(doc.criadoEm)}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <BadgeStatusDocumentoLead status={doc.status} estados={estadosDocumento} />
                            <Button size="icon" variant="ghost" title="Visualizar documento" onClick={() => handleVerDocumentoLead(doc.id)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </BaseModal>

      <LeadFollowupModal
        isOpen={fupModalOpen}
        onClose={() => setFupModalOpen(false)}
        lead={leadAtual}
        onSuccess={() => { carregarFollowups(leadAtual.id); onSuccess?.(); }}
      />

      {/* PASTA DE DOCUMENTOS — mesmo DocumentoViewer usado por
          ContratoDocumentosSection.jsx; nenhum viewer novo. Carregado
          dinamicamente (ver handleVerDocumentoLead) — só existe no DOM depois
          do primeiro clique em "Visualizar documento". */}
      {DocumentoViewerLazy && (
        <DocumentoViewerLazy
          isOpen={viewerOpen}
          onClose={() => { setViewerOpen(false); setViewerDocId(null); }}
          documentoId={viewerDocId}
        />
      )}

      <BaseConfirmDialog
        isOpen={delOpen}
        onClose={() => setDelOpen(false)}
        onConfirm={confirmarExcluir}
        loading={excluindo}
        title="Excluir Lead"
        description="Tem certeza que deseja excluir este Lead? Esta ação não pode ser desfeita."
      />
    </>
  );
};

export default LeadViewModal;
