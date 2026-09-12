
import React, { useState, useEffect } from 'react';
import BaseModal, { ModalSection, ModalField } from '@/components/BaseModal';
import { Badge, Button, Select, ExportButton } from '@/design-system';
import { ArrowRightCircle, CheckCircle2, Loader2, Plus, Ban, Pencil, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { STATUS_CONTRATO, PROXIMA_TRANSICAO_MANUAL, formatBRL } from '@/lib/contratosShared';
import { STATUS_ADITIVO, MOTIVO_ADITIVO, PROXIMA_TRANSICAO_ADITIVO } from '@/lib/aditivosShared';
import { useAditivos } from '@/hooks/useAditivos';
import AditivoFormModal from '@/components/AditivoFormModal';
import ContratoDocumentoEditorModal from '@/components/ContratoDocumentoEditorModal';
import { leadService } from '@/services/leadService';
import * as contratoDocumentoService from '@/services/contratoDocumentoService';
import { extrairPlaceholders } from '@/lib/placeholderResolver';
// SDP CUTOVER FINAL (2026-07-22) — "Modelo Jurídico" do Documento Vivo
// (abrirSeletorModelo/handleGerarContrato) migrado da collection legada
// `templates` para o SDP Template Registry — nenhuma importação de
// `templatesService`/`DocumentEngine` neste arquivo. Ver
// docs/document-platform/adrs/ADR-020-documento-vivo-excecao-arquitetural.md
// e o cabeçalho de `contratoDocumentoService.gerarInicial`.
import { useSdpTemplateRegistry } from '@/hooks/useSdpTemplateRegistry';
import { obterMapper } from '@/lib/documentos-sdp/context-builder/mappers/index.js';
import { construirSignatariosPadrao } from '@/lib/documentos-sdp/signatariosPadrao.js';
import FormularioContextoAutomatico from '@/components/document-studio/FormularioContextoAutomatico.jsx';
import { ordenarTemplates } from '@/lib/documentos-sdp/taxonomia/index.js';

const fmtData = (d) => d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '-';

const BASE_CALCULO_LABEL = { valor_fixo: 'Valor Fixo', por_plantao: 'Por Plantão' };
const CICLO_LABEL = { mensal: 'Mensal', quinzenal: 'Quinzenal', semanal: 'Semanal' };

// Wave 6 Fase 1 — swap mecânico p/ DS Badge (tom preserva a cor atual de
// STATUS_CONTRATO_COLORS/STATUS_ADITIVO_COLORS; vocabulário em si intocado).
const TOM_STATUS_CONTRATO = {
  rascunho: 'attention',
  enviado: 'attention',
  assinado: 'attention',
  vigente: 'positive',
  suspenso: 'attention',
  encerrado: 'neutral',
};
const TOM_STATUS_ADITIVO = {
  rascunho: 'attention',
  emitido: 'attention',
  assinado: 'attention',
  vigente: 'positive',
  cancelado: 'neutral',
};

// Sprint Fluxo 001: mesmo template oficial usado pela geração automática em
// ATIVACAO_CONTRATO (workflowExecutor.js) — nunca um pipeline próprio desta tela.
const NOME_TEMPLATE_CONTRATO = 'Contrato Particular de Prestação de Serviços';

// B13 — Cutover Final: template fixo e conhecido — migrado para a fachada
// pública da SDP (`SDP.generate`, via `gerarDocumentoViaSdp`). `codigo`
// SDP publicado no Registry: `contrato-particular-servicos` (decisão do PO,
// ver B13_CUTOVER_FINAL.md). `numero`/`ano` derivados de `contrato.numero`
// ("AAAA/NNNN"); `responsavelRg` e o representante legal da empresa (usado
// no slot automático `{ papel: 'empresa' }` do SignatureBlock, resolvido
// pela Component Library a partir do CompanyTheme — não depende de extras)
// ficam em branco até existir fonte de dado real (decisão do PO).
const CODIGO_SDP_CONTRATO = 'contrato-particular-servicos';

function extrairNumeroEAno(numeroContrato) {
  const m = /^(\d{4})\/(\d+)$/.exec(String(numeroContrato || '').trim());
  return m ? { ano: m[1], numero: m[2] } : { ano: String(new Date().getFullYear()), numero: numeroContrato || '' };
}

async function gerarDocumentoDoContrato(contrato) {
  const { gerarDocumentoViaSdp } = await import('@/lib/documentos-sdp/geracao-consumidor/index.js');
  const { mapearContextoContratoParticularServicos } = await import('@/lib/documentos-sdp/context-builder/mappers/contrato-particular-servicos.js');

  const { ano, numero } = extrairNumeroEAno(contrato.numero);

  return gerarDocumentoViaSdp({
    codigoSdp:          CODIGO_SDP_CONTRATO,
    mapper:             mapearContextoContratoParticularServicos,
    nomeTemplateLegado: NOME_TEMPLATE_CONTRATO,
    pacienteId:         contrato.paciente_id,
    contratoId:         contrato.id,
    leadId:             contrato.lead_id || null,
    titulo:             `Contrato — ${contrato.numero || contrato.id}`,
    motivo:             'Gerado manualmente via "Gerar PDF/Word" no Contrato',
    // extras como função: nome do responsável financeiro vem do MESMO
    // `contextoRaw.responsavel_financeiro` já resolvido pelo Context Builder
    // oficial (DEC-009) — nunca uma busca paralela que poderia divergir da
    // fonte oficial. Lista de signatários: helper compartilhado
    // `signatariosPadrao.js` (extraído daqui — ver seu cabeçalho — para ser
    // reaproveitado também por `GerarDocumentoWizard.jsx` nos outros 8
    // modelos da categoria "contrato"); comportamento idêntico ao anterior.
    extras: (contextoRaw) => ({
      numero,
      ano,
      responsavelRg: '',
      valorDiario: contrato.valor_diario ?? 0,
      signatarios: construirSignatariosPadrao({
        nomeContratante: contextoRaw?.responsavel_financeiro?.nome || '',
      }),
    }),
  });
}

/**
 * ContratoViewModal — Sprint Fluxo 001: a tela de Contratos (ContratosPage)
 * até então só tinha ações de Kanban/lista (avançar status, ativar, excluir)
 * — não existia como ver o conteúdo do contrato nem gerar o documento antes
 * de ir para o módulo do Paciente. Este modal cobre exatamente essa lacuna,
 * no mesmo padrão de PropostaViewModal.jsx (BaseModal + Gerar PDF/Word via
 * a fachada pública da SDP, nunca um pipeline de exportação próprio).
 */
const ContratoViewModal = ({ isOpen, onClose, contrato, onAvancar, onAtivar, onAlterado, onEdit }) => {
  const { currentUser } = useAuth();
  const operadorId = currentUser?.email || 'Sistema';
  const [gerando, setGerando] = useState(null); // 'pdf' | 'docx' | null

  // EPIC-CTR-001, Bloco C.2 — "documento vivo" do Contrato (contratos_documento).
  // O Editor Contratual completo é o Bloco D; aqui só materializa a cópia
  // independente (Nível 3) e mostra o estado resultante — versão, status.
  const [documentoVivo, setDocumentoVivo] = useState(null);
  const [carregandoDocVivo, setCarregandoDocVivo] = useState(false);
  const [seletorModeloAberto, setSeletorModeloAberto] = useState(false);
  const [modeloEscolhido, setModeloEscolhido] = useState(''); // id do Registry SDP
  const [gerandoContrato, setGerandoContrato] = useState(false);
  const [editorAberto, setEditorAberto] = useState(false);
  // SDP CUTOVER FINAL — passo "Extras" do seletor de Modelo Jurídico
  // (mesmo Form Renderer genérico do GerarContratoModal/GerarDocumentoModal
  // — Etapa 3.1/3.4 — nunca duplicado aqui).
  const [etapaSeletor, setEtapaSeletor] = useState('modelo'); // 'modelo' | 'extras'
  const [contextoFormulario, setContextoFormulario] = useState({});
  const [errosFormulario, setErrosFormulario] = useState([]);
  const { templatesAtivos, carregando: carregandoRegistry, carregar: carregarRegistry } = useSdpTemplateRegistry();
  // DOCUMENT TYPE UX (2026-08-26): já filtrado a uma única categoria — só
  // precisa da ordenação alfabética da taxonomia central (ver
  // lib/documentos-sdp/taxonomia). Antes: ordem cronológica de `created`
  // (acidente de seed, não decisão de produto).
  const modelosDisponiveis = ordenarTemplates(templatesAtivos.filter((t) => t.categoria === 'contrato'));
  const modeloSelecionado = modelosDisponiveis.find((t) => t.id === modeloEscolhido);

  useEffect(() => {
    if (!isOpen || !contrato?.id) { setDocumentoVivo(null); return; }
    let cancelado = false;
    setCarregandoDocVivo(true);
    contratoDocumentoService.buscarPorContrato(contrato.id)
      .then((doc) => { if (!cancelado) setDocumentoVivo(doc); })
      .catch(() => { if (!cancelado) setDocumentoVivo(null); })
      .finally(() => { if (!cancelado) setCarregandoDocVivo(false); });
    return () => { cancelado = true; };
  }, [isOpen, contrato?.id]);

  const abrirSeletorModelo = async () => {
    setSeletorModeloAberto(true);
    setEtapaSeletor('modelo');
    setModeloEscolhido('');
    setContextoFormulario({});
    setErrosFormulario([]);
    try {
      // Modelos Jurídicos (Nível 1): hoje só a categoria "contrato" — vêm do
      // SDP Template Registry (nenhuma referência à collection legada
      // `templates`). Quando Hapvida/Unimed/etc. forem publicados no
      // Registry, aparecem aqui automaticamente, sem mudança de código.
      const lista = await carregarRegistry();
      const doContrato = (lista || []).filter((t) => t.categoria === 'contrato');
      if (doContrato.length === 1) setModeloEscolhido(doContrato[0].id);
    } catch (e) {
      toast.error(e.message || 'Falha ao carregar os Modelos Jurídicos.');
    }
  };

  const avancarParaExtras = () => {
    if (!modeloEscolhido) { toast.error('Selecione um Modelo Jurídico.'); return; }
    setEtapaSeletor('extras');
  };

  const handleGerarContrato = async () => {
    if (!modeloEscolhido || !modeloSelecionado) { toast.error('Selecione um Modelo Jurídico.'); return; }
    if (errosFormulario.length > 0) {
      toast.error(errosFormulario.map((e) => e.mensagem).join('; '));
      return;
    }
    setGerandoContrato(true);
    try {
      const mapper = obterMapper(modeloSelecionado.codigo);
      // Funde TODOS os namespaces do formulário num objeto flat — mesma
      // correção do BUG-SDP-001 (ver GerarDocumentoModal.jsx).
      const extras = Object.assign({}, ...Object.values(contextoFormulario));
      const doc = await contratoDocumentoService.gerarInicial({
        codigoSdp:   modeloSelecionado.codigo,
        mapper,
        contratoId:  contrato.id,
        pacienteId:  contrato.paciente_id || null,
        leadId:      contrato.lead_id || null,
        propostaId:  contrato.proposta_id || null,
        extras,
        operadorId,
      });
      setDocumentoVivo(doc);
      setSeletorModeloAberto(false);
      setModeloEscolhido('');
      setEtapaSeletor('modelo');
      toast.success('Documento do Contrato gerado — Versão 1 criada.');
    } catch (e) {
      toast.error(e.message || 'Falha ao gerar o documento do Contrato.');
    } finally {
      setGerandoContrato(false);
    }
  };
  // TASK-CRM-003: Aditivos deste Contrato — só existem/fazem sentido a
  // partir de "vigente" (formalizam mudança de um contrato já em vigor).
  const { fetchAditivos, avancarStatus: avancarAditivo, ativarAditivo, cancelarAditivo } = useAditivos();
  const [aditivos, setAditivos] = useState([]);
  const [novoAditivoOpen, setNovoAditivoOpen] = useState(false);
  // TASK-CRM-007: Rastreabilidade legível — proposta_id/estudo_comercial_id
  // são relations (expand direto); lead_id é texto (migration 056), não
  // relation, então precisa de uma busca à parte pra mostrar o código
  // (LD-...) em vez do ID interno do PocketBase.
  const [leadInfo, setLeadInfo] = useState(null);

  useEffect(() => {
    if (!isOpen || !contrato?.id) return;
    fetchAditivos(contrato.id).then(setAditivos).catch(() => setAditivos([]));
  }, [isOpen, contrato?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setLeadInfo(null);
    if (!isOpen || !contrato?.lead_id) return;
    leadService.buscarPorId(contrato.lead_id).then(setLeadInfo).catch(() => setLeadInfo(null));
  }, [isOpen, contrato?.lead_id]);

  if (!contrato) return null;

  const nomePaciente = contrato.expand?.paciente_id?.nome;
  const pacienteExiste = !!contrato.paciente_id;
  const transicao = PROXIMA_TRANSICAO_MANUAL[contrato.status];
  const podeAtivar = contrato.status === 'assinado';
  // TASK-CRM-007: o motor de documentos já lida bem com Paciente ausente
  // (documentContextBuilder.js pula o namespace silenciosamente quando
  // pacienteId não é passado) — não há motivo pra travar Gerar Word/PDF
  // antes da Ativação; só os placeholders {{PACIENTE.*}}/{{RESPONSAVEL.*}}
  // ficam em branco até lá (esperado, é rascunho).
  const podeGerarDocumento = true;
  // Aditivo só faz sentido em um Contrato já Vigente (formaliza mudança de
  // um contrato em vigor — não existe "aditivo de rascunho").
  const podeCriarAditivo = contrato.status === 'vigente';
  // TASK-CRM-007: edição livre só faz sentido em Rascunho — a partir de
  // Enviado o cliente já pode ter recebido uma cópia; mudanças depois disso
  // vão pelo Aditivo (uma vez Vigente) ou exigem reenvio manual (fora do
  // escopo desta tela).
  const podeEditar = contrato.status === 'rascunho';
  // Bloco D.7 (Workflow Jurídico): "Enviar para Assinatura" (rascunho →
  // enviado) só libera quando o Documento Vivo está com Checklist completo +
  // nenhuma pendência técnica + as 4 aprovações internas concluídas + o
  // Workflow Jurídico já em "Pronto para Envio". Quando não há Documento
  // Vivo ainda gerado, não há nada disso para exigir (nada a bloquear) —
  // mesma lógica de antes do D.7, só ampliada com aprovações + estado do fluxo.
  // Cálculo simples (sem hook — este componente já deriva tudo inline a cada
  // render, ver `podeEditar`/`transicao` acima; o `if (!contrato) return null`
  // logo acima impede usar `useMemo`/`useState` aqui sem violar Rules of Hooks).
  const pendenciasTecnicasDocVivo = (() => {
    if (!documentoVivo?.conteudo_html) return { placeholders: [], links: 0, imagens: 0 };
    try {
      const doc = new DOMParser().parseFromString(documentoVivo.conteudo_html, 'text/html');
      const links = Array.from(doc.querySelectorAll('a')).filter((a) => {
        const href = a.getAttribute('href');
        return !href || href === '#';
      }).length;
      const imagens = Array.from(doc.querySelectorAll('img')).filter((img) => !img.getAttribute('src')).length;
      return { placeholders: extrairPlaceholders(documentoVivo.conteudo_html), links, imagens };
    } catch {
      return { placeholders: [], links: 0, imagens: 0 };
    }
  })();
  const bloqueiaTransicaoPorChecklist = contrato.status === 'rascunho'
    && !!documentoVivo
    && !contratoDocumentoService.prontoParaEnvio(documentoVivo, pendenciasTecnicasDocVivo);

  const recarregarAditivos = () => fetchAditivos(contrato.id).then(setAditivos).catch(() => {});

  const handleAvancarAditivo = async (aditivo) => {
    try {
      const prox = PROXIMA_TRANSICAO_ADITIVO[aditivo.status];
      if (!prox) return;
      if (prox.status === 'vigente') {
        await ativarAditivo(aditivo);
        toast.success('Aditivo ativado' + (aditivo.motivo === 'reajuste_valor' ? ' — valor do contrato atualizado.' : '.'));
        onAlterado?.();
      } else {
        await avancarAditivo(aditivo.id, prox.status);
        toast.success(`Aditivo marcado como ${STATUS_ADITIVO[prox.status]}.`);
      }
      await recarregarAditivos();
    } catch (e) {
      toast.error(e.message || 'Falha ao avançar o Aditivo.');
    }
  };

  const handleCancelarAditivo = async (aditivo) => {
    try {
      await cancelarAditivo(aditivo.id);
      toast.success('Aditivo cancelado.');
      await recarregarAditivos();
    } catch (e) {
      toast.error(e.message || 'Falha ao cancelar o Aditivo.');
    }
  };

  const handleGerarDocumento = async (formato) => {
    setGerando(formato);
    try {
      const documento = await gerarDocumentoDoContrato(contrato);
      const nomeArquivo = `${contrato.numero || 'contrato'}`;
      if (formato === 'pdf') {
        // PDF oficial vetorial (2026-07-24): composição do Print Engine no
        // diálogo de impressão — "Salvar como PDF" gera o padrão da ATA
        // (texto selecionável, ~KB). Ver imprimirDocumentoPdf.
        const { imprimirDocumentoPdf } = await import('@/lib/documentExportService');
        await imprimirDocumentoPdf(documento, `${nomeArquivo}.pdf`);
      } else {
        // Word OOXML real (2026-07-24, "Opção A") — .docx nativo/editável a
        // partir da árvore resolvida desta geração; ver exportarDocumentoWord.
        const { exportarDocumentoWord } = await import('@/lib/documentExportService');
        await exportarDocumentoWord(documento, `${nomeArquivo}.docx`);
      }
    } catch (e) {
      toast.error(e.message || 'Falha ao gerar o documento do Contrato.');
    } finally {
      setGerando(null);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={(
        <span className="flex items-center gap-2">
          {contrato.numero || 'Contrato'}
          <Badge tone={TOM_STATUS_CONTRATO[contrato.status] || 'neutral'}>{STATUS_CONTRATO[contrato.status] || contrato.status}</Badge>
        </span>
      )}
      size="lg"
      footer={(
        <>
          {/* PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (2026-08-01, a
              pedido do usuário) — mesma migração de PropostaViewModal.jsx:
              `variant="outline"` para casar com Editar/demais botões do
              rodapé; `loading` oficial no lugar do Loader2 manual;
              `handleGerarDocumento` inalterado. */}
          <ExportButton
            type="word"
            label="Gerar Word"
            variant="outline"
            disabled={gerando !== null}
            loading={gerando === 'docx'}
            loadingLabel="Gerando Word…"
            title={pacienteExiste ? "Gera o documento a partir do modelo oficial de Contrato (repositório de Modelos)" : "Gera o documento a partir do modelo oficial — campos de Paciente ficam em branco até a Ativação"}
            onClick={() => handleGerarDocumento('docx')}
          />
          <ExportButton
            type="pdf"
            label="Gerar PDF"
            variant="outline"
            disabled={gerando !== null}
            loading={gerando === 'pdf'}
            loadingLabel="Gerando PDF…"
            title={pacienteExiste ? "Gera o documento a partir do modelo oficial de Contrato (repositório de Modelos)" : "Gera o documento a partir do modelo oficial — campos de Paciente ficam em branco até a Ativação"}
            onClick={() => handleGerarDocumento('pdf')}
          />
          {podeEditar && (
            <Button variant="outline" onClick={() => onEdit?.(contrato)}>
              <Pencil className="h-4 w-4" /> Editar
            </Button>
          )}
          {podeEditar && !documentoVivo && !carregandoDocVivo && (
            <Button variant="outline" onClick={abrirSeletorModelo}>
              <Sparkles className="h-4 w-4" /> Gerar Contrato
            </Button>
          )}
          {transicao && (
            <Button
              variant="outline"
              disabled={bloqueiaTransicaoPorChecklist}
              title={bloqueiaTransicaoPorChecklist ? 'Conclua o Checklist de Revisão, resolva as pendências técnicas, finalize as 4 aprovações internas e avance o Workflow Jurídico até "Pronto para Envio" (abas Revisão e Fluxo de Aprovação, no Editor Contratual) antes de enviar para assinatura.' : undefined}
              onClick={() => onAvancar?.(contrato)}
            >
              <ArrowRightCircle className="h-4 w-4" /> {transicao.label}
            </Button>
          )}
          {podeAtivar && (
            <Button variant="primary" onClick={() => onAtivar?.(contrato)}>
              <CheckCircle2 className="h-4 w-4" /> Ativar Contrato
            </Button>
          )}
          {podeCriarAditivo && (
            <Button variant="outline" onClick={() => setNovoAditivoOpen(true)}>
              <Plus className="h-4 w-4" /> Criar Aditivo
            </Button>
          )}
        </>
      )}
    >
      <div className="space-y-4">
        <ModalSection title="Partes" cols={2}>
          <ModalField label="Cliente/Pagador"><p className="text-sm font-medium">{contrato.cliente_pagador || '-'}</p></ModalField>
          <ModalField label="Paciente"><p className="text-sm font-medium">{nomePaciente || (pacienteExiste ? '-' : 'Ainda não existe — criado na Ativação')}</p></ModalField>
        </ModalSection>

        <ModalSection title="Vigência" cols={2}>
          <ModalField label="Início"><p className="text-sm">{fmtData(contrato.vigencia_inicio)}</p></ModalField>
          <ModalField label="Fim"><p className="text-sm">{fmtData(contrato.vigencia_fim)}</p></ModalField>
        </ModalSection>

        <ModalSection title="Condições Financeiras" cols={3}>
          <ModalField label="Base de Cálculo"><p className="text-sm">{BASE_CALCULO_LABEL[contrato.base_calculo] || contrato.base_calculo || '-'}</p></ModalField>
          <ModalField label="Valor"><p className="text-sm font-semibold tabular-nums">{contrato.valor_fixo ? formatBRL(contrato.valor_fixo) : '-'}</p></ModalField>
          <ModalField label="Ciclo"><p className="text-sm">{CICLO_LABEL[contrato.ciclo] || contrato.ciclo || '-'}</p></ModalField>
        </ModalSection>

        {(contrato.tipo_servico || contrato.carga_horaria || contrato.profissional_responsavel) && (
          <ModalSection title="Serviço" cols={2}>
            {contrato.tipo_servico && <ModalField label="Tipo de Serviço" span={2}><p className="text-sm">{contrato.tipo_servico}</p></ModalField>}
            {contrato.carga_horaria && <ModalField label="Carga Horária"><p className="text-sm">{contrato.carga_horaria}</p></ModalField>}
            {contrato.profissional_responsavel && <ModalField label="Profissional Responsável"><p className="text-sm">{contrato.profissional_responsavel}</p></ModalField>}
          </ModalSection>
        )}

        {contrato.observacoes && (
          <ModalSection title="Observações" cols={1}>
            <p className="text-sm text-muted-foreground">{contrato.observacoes}</p>
          </ModalSection>
        )}

        {(aditivos.length > 0 || podeCriarAditivo) && (
          <ModalSection title="Aditivos" cols={1}>
            {aditivos.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum aditivo ainda.</p>
            ) : (
              <div className="space-y-2">
                {aditivos.map((a) => {
                  const prox = PROXIMA_TRANSICAO_ADITIVO[a.status];
                  const podeCancelar = a.status !== 'vigente' && a.status !== 'cancelado';
                  return (
                    <div key={a.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{a.numero}</span>
                          <Badge tone={TOM_STATUS_ADITIVO[a.status] || 'neutral'}>{STATUS_ADITIVO[a.status] || a.status}</Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {MOTIVO_ADITIVO[a.motivo] || a.motivo}
                          {a.motivo === 'reajuste_valor' && a.valor_novo != null ? ` · ${formatBRL(a.valor_anterior)} → ${formatBRL(a.valor_novo)}` : ''}
                          {' · Vigência: '}{fmtData(a.data_vigencia)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {prox && (
                          <Button variant="outline" size="compact" onClick={() => handleAvancarAditivo(a)}>
                            <ArrowRightCircle className="h-3.5 w-3.5" /> {prox.label}
                          </Button>
                        )}
                        {podeCancelar && (
                          <Button variant="ghost" size="icon" title="Cancelar Aditivo" aria-label="Cancelar Aditivo" onClick={() => handleCancelarAditivo(a)}>
                            <Ban className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ModalSection>
        )}

        {documentoVivo && (
          <ModalSection title="Documento do Contrato" cols={1}>
            <div className="flex items-center gap-2">
              <Badge tone={documentoVivo.status === 'congelado' ? 'neutral' : 'positive'}>
                {documentoVivo.status === 'congelado' ? 'Congelado' : 'Documento Vivo — Rascunho'}
              </Badge>
              <span className="text-xs text-muted-foreground">Versão {documentoVivo.versao_atual || 1}</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1 mb-2">
              Materializado a partir do Modelo Jurídico — independente do template a partir de agora.
            </p>
            <Button variant="outline" size="compact" onClick={() => setEditorAberto(true)}>
              <Pencil className="h-3.5 w-3.5" /> {documentoVivo.status === 'congelado' ? 'Ver Documento' : 'Abrir Editor Contratual'}
            </Button>
          </ModalSection>
        )}

        <ModalSection title="Rastreabilidade" cols={1}>
          <p className="text-[11px] text-muted-foreground">
            Origem: Proposta {contrato.expand?.proposta_id?.numero_proposta || contrato.proposta_id || '-'}
            {contrato.estudo_comercial_id ? ` · Estudo Comercial ${contrato.expand?.estudo_comercial_id?.numero_estudo || contrato.estudo_comercial_id}` : ''}
            {contrato.lead_id ? ` · Lead ${leadInfo?.codigo || contrato.lead_id}` : ''}
          </p>
        </ModalSection>
      </div>

      <AditivoFormModal
        isOpen={novoAditivoOpen}
        onClose={() => setNovoAditivoOpen(false)}
        contrato={contrato}
        onSuccess={recarregarAditivos}
      />

      <BaseModal
        isOpen={seletorModeloAberto}
        onClose={() => !gerandoContrato && setSeletorModeloAberto(false)}
        title={`Gerar Contrato — ${etapaSeletor === 'modelo' ? 'Escolha o Modelo' : 'Dados Adicionais'}`}
        footer={(
          <>
            <Button variant="outline" onClick={() => setSeletorModeloAberto(false)} disabled={gerandoContrato}>Cancelar</Button>
            {etapaSeletor === 'modelo' ? (
              <Button variant="primary" onClick={avancarParaExtras} disabled={!modeloEscolhido || carregandoRegistry}>
                Próximo
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setEtapaSeletor('modelo')} disabled={gerandoContrato}>Voltar</Button>
                <Button variant="primary" onClick={handleGerarContrato} disabled={gerandoContrato}>
                  {gerandoContrato ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Gerar Contrato
                </Button>
              </>
            )}
          </>
        )}
      >
        {etapaSeletor === 'modelo' ? (
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted-foreground">
              O sistema resolve os placeholders e aplica o layout oficial, criando uma cópia independente deste Contrato — o Modelo Jurídico nunca é alterado.
            </p>
            {carregandoRegistry ? (
              <div className="flex items-center gap-2 text-muted-foreground py-4">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Carregando Modelos Jurídicos...</span>
              </div>
            ) : modelosDisponiveis.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum Modelo Jurídico publicado (categoria "Contrato") encontrado no catálogo de modelos.</p>
            ) : (
              <Select value={modeloEscolhido} onChange={setModeloEscolhido} placeholder="Selecione o Modelo Jurídico...">

                  {modelosDisponiveis.map((t) => (
                    <Select.Option key={t.id} value={t.id}>{t.nome} <span className="text-xs text-muted-foreground">v{t.versaoAtual}</span></Select.Option>
                  ))}
              </Select>
            )}
          </div>
        ) : (
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted-foreground">
              Preencha os dados adicionais exigidos por este Modelo (o que já vem do cadastro do paciente/contrato não precisa ser repetido).
            </p>
            <FormularioContextoAutomatico
              codigo={modeloSelecionado?.codigo}
              value={contextoFormulario}
              onChange={(contexto, erros) => { setContextoFormulario(contexto); setErrosFormulario(erros || []); }}
            />
          </div>
        )}
      </BaseModal>

      <ContratoDocumentoEditorModal
        isOpen={editorAberto}
        onClose={() => setEditorAberto(false)}
        documentoVivo={documentoVivo}
        contrato={contrato}
        onAlterado={(atualizado) => setDocumentoVivo(atualizado)}
      />
    </BaseModal>
  );
};

export default ContratoViewModal;
