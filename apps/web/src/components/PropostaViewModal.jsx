
import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import BaseModal, { ModalSection, ModalField } from '@/components/BaseModal';
import { Badge, Button, Skeleton, ExportButton } from '@/design-system';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { Pencil, ArrowRightCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { usePropostas } from '@/hooks/usePropostas';
import {
  STATUS_PROPOSTA, TIPOS_ITEM, TIPO_ATENDIMENTO_PROPOSTA, formatBRL, subtotalItem, totalProposta,
  TIPO_PRECIFICACAO_PROPOSTA, TOM_STATUS_PROPOSTA,
} from '@/lib/propostasShared';
// SDP-PO-014 (reconstrução do zero da camada documental): a modalidade
// agora é a do catálogo premium — módulo puro e leve, sem dependência da
// SDP legada. Todo o pipeline pesado (view-model, renderers, PDF, DOCX)
// continua em import dinâmico dentro dos handlers (code-splitting).
import { MODALIDADE } from '@/lib/documentos-premium/blocos.js';

const fmtData = (d) => d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '-';

/**
 * SDP-PO-014 — geração/preview pela camada documental premium.
 *
 * Esta tela deixou de conhecer template, mapper, Registry, árvore, extras e
 * composição. Ela informa QUAL proposta e QUAL modalidade; a fachada
 * `documentos-premium` faz o resto. Foi justamente o conhecimento
 * espalhado por call-site que fez três dos quatro caminhos da Proposta
 * emitirem documentos estruturalmente diferentes com o mesmo código de
 * template.
 *
 * Não há fallback para o layout legado: se o template premium não estiver
 * publicado, a emissão falha com mensagem acionável (`resolucao.js`).
 */
function baixarBlob(blob, nomeArquivo) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Sprint Fluxo 001: status a partir dos quais "Aprovar" faz sentido — os
// demais são estados terminais/internos (não se aprova algo já convertido,
// rejeitado, expirado, histórico ou em versionamento).
const STATUS_NAO_APROVAVEIS = new Set(['aprovada', 'rejeitada', 'expirada', 'convertida', 'historica', 'processando_versionamento']);

const PropostaViewModal = ({ isOpen, onClose, proposta, onEdit, onConverter, onAprovado, onAprovar }) => {
  const { fetchItens, aprovarProposta, edicaoBloqueada, rotuloAcaoEdicao } = usePropostas();
  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [gerando, setGerando] = useState(null); // 'pdf' | 'docx' | null
  const [aprovando, setAprovando] = useState(false);
  // SDP-PO-012 (rodada multicenário) — seleção de modalidade do documento
  // gerado (Completa/Simplificada). "Completa" é o padrão: comportamento
  // idêntico ao de antes desta rodada quando o usuário não interage com o
  // seletor.
  const [modalidadeDocumento, setModalidadeDocumento] = useState(MODALIDADE.COMPLETA);
  // SDP-PO-012 (Checkpoint D) — disponibilidade do branding documental
  // (`Logo para Documentos`, migration 186). null = verificando; {disponivel,
  // motivo} depois. Sem logo documental: aviso visível + PDF/Word bloqueados
  // (o motor de geração também bloqueia — dupla camada, esta é a de UX).
  const [brandingDocumental, setBrandingDocumental] = useState(null);
  // SDP-PO-012 (correção 6 do PO) — Preview documental real: HTML da exata
  // composição que será exportada (null = fechado; {html} = aberto),
  // com alternância desktop/estreito (390px).
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewEstreito, setPreviewEstreito] = useState(false);
  const [abrindoPreview, setAbrindoPreview] = useState(false);
  // SDP-PO-014 — o documento premium tem largura FÍSICA fixa (A4 = 210mm ≈
  // 794px a 96dpi). O container do modal é mais estreito que isso, então sem
  // escala a folha aparece cortada à direita — foi o que a primeira geração
  // real mostrou. A escala é visual e não toca o documento: a paginação já
  // foi decidida em milímetros, e é a mesma da impressão e do PDF.
  const caixaPreviewRef = useRef(null);
  const [escalaPreview, setEscalaPreview] = useState(1);

  const LARGURA_A4_PX = 794;   // 210mm a 96dpi
  const ALTURA_A4_PX = 1123;  // 297mm a 96dpi

  useLayoutEffect(() => {
    const caixa = caixaPreviewRef.current;
    if (!previewDoc || !caixa) return undefined;
    const largura = () => (previewEstreito ? 390 : caixa.clientWidth);
    const recalcular = () => setEscalaPreview(Math.min(1, largura() / LARGURA_A4_PX));
    recalcular();
    const observador = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(recalcular) : null;
    if (observador) observador.observe(caixa);
    return () => observador?.disconnect();
  }, [previewDoc, previewEstreito]);

  useEffect(() => {
    if (!isOpen) return;
    let ativo = true;
    import('@/lib/documentos-sdp/marca-organizacao/index.js')
      .then(({ verificarBrandingDocumental }) => verificarBrandingDocumental())
      .then((r) => { if (ativo) setBrandingDocumental(r); })
      .catch(() => { if (ativo) setBrandingDocumental({ disponivel: false, motivo: 'Não foi possível verificar o branding documental.' }); });
    return () => { ativo = false; };
  }, [isOpen]);

  // SDP-PO-014 — o Preview pertence à proposta que estava aberta. Trocar de
  // proposta (ou fechar o modal) sem descartá-lo deixava o painel montado com
  // o documento anterior, exibindo contagem de páginas de uma proposta e
  // conteúdo de outra — apareceu na primeira sequência real de gerações.
  useEffect(() => {
    setPreviewDoc(null);
    setPreviewEstreito(false);
    setModalidadeDocumento(MODALIDADE.COMPLETA);
  }, [proposta?.id, isOpen]);

  useEffect(() => {
    if (!isOpen || !proposta?.id) return;
    setLoading(true);
    fetchItens(proposta.id).then(setItens).catch(() => setItens([])).finally(() => setLoading(false));
  }, [isOpen, proposta?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!proposta) return null;
  const total = totalProposta(itens);
  const podeConverter = proposta.status === 'aprovada';
  const podeAprovar = !STATUS_NAO_APROVAVEIS.has(proposta.status);

  const handleAprovar = async () => {
    // C3 (Consolidação Comercial): quando a tela-mãe fornece `onAprovar`
    // (PropostasPage), o aceite passa pelo diálogo de registro de auditoria
    // (forma_aceite/aceite_por — mig 093) antes do caminho sancionado.
    // O fallback interno permanece para retrocompatibilidade — nele o
    // carimbo mínimo (data/quem/origem) é aplicado automaticamente pelo
    // propostaVersioningService.
    if (onAprovar) { onAprovar(proposta); return; }
    setAprovando(true);
    try {
      await aprovarProposta(proposta);
      toast.success('Proposta aprovada.');
      onAprovado?.();
    } catch (e) {
      toast.error(e.message || 'Falha ao aprovar a proposta.');
    } finally {
      setAprovando(false);
    }
  };

  const handleAbrirPreview = async () => {
    setAbrindoPreview(true);
    try {
      const { construirDocumentoPremium, previewPremium } = await import('@/lib/documentos-premium/index.js');
      const vm = await construirDocumentoPremium({ proposta, modalidade: modalidadeDocumento });
      const { html, paginas } = await previewPremium(vm);
      setPreviewDoc({ html, paginas, vm });
    } catch (e) {
      toast.error(e.message || 'Falha ao montar o Preview do documento.');
    } finally {
      setAbrindoPreview(false);
    }
  };

  const handleGerarDocumento = async (formato) => {
    setGerando(formato);
    try {
      const { emitirDocumentoPremium } = await import('@/lib/documentos-premium/emissao.js');
      const { exportarPdfPremium, exportarDocxPremium } = await import('@/lib/documentos-premium/index.js');

      // A emissão persiste o documento (Documento Lógico, versão, histórico,
      // evento, telemetria) e devolve o MESMO view-model usado no Preview.
      // As exportações abaixo reaproveitam esse objeto: nenhum destino
      // reconstrói o documento e, portanto, nenhum destino pode ver um
      // estado diferente do domínio.
      const documento = await emitirDocumentoPremium({
        proposta,
        propostaId: proposta.id,
        modalidade: modalidadeDocumento,
        contratoId: proposta.contrato_id || null,
        leadId: proposta.lead_id || null,
        motivo: 'Gerado manualmente via "Gerar PDF/Word" na Proposta',
      });
      const vm = documento._premium.viewModel;

      if (formato === 'pdf') {
        const { blob, nomeArquivo } = await exportarPdfPremium(vm);
        baixarBlob(blob, nomeArquivo);
      } else {
        const { blob, nomeArquivo } = await exportarDocxPremium(vm);
        baixarBlob(blob, nomeArquivo);
      }
      toast.success(`Documento gerado (${documento._premium.paginas} página(s)).`);
    } catch (e) {
      toast.error(e.message || 'Falha ao gerar o documento da Proposta.');
    } finally {
      setGerando(null);
    }
  };

  /** Impressão — mesmo HTML do Preview, no diálogo do navegador (§15). */
  const handleImprimir = async () => {
    setGerando('print');
    try {
      const { construirDocumentoPremium, imprimirDocumentoPremium } = await import('@/lib/documentos-premium/index.js');
      const vm = previewDoc?.vm || await construirDocumentoPremium({ proposta, modalidade: modalidadeDocumento });
      await imprimirDocumentoPremium(vm);
    } catch (e) {
      toast.error(e.message || 'Falha ao imprimir o documento da Proposta.');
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
          {proposta.numero_proposta || 'Proposta'}
          <Badge tone={TOM_STATUS_PROPOSTA[proposta.status] || 'neutral'} className="text-[11px]">{STATUS_PROPOSTA[proposta.status] || proposta.status}</Badge>
        </span>
      )}
      size="lg"
      footer={(
        <>
          {/* SDP-PO-012 (rodada multicenário, item 11) — seleção de
              modalidade do documento a ser gerado. "Completa" é o padrão
              (mesmo comportamento de sempre); "Simplificada" remove as
              seções institucional/termos longos/histórico de revisões (ver
              `modalidadeDocumento.js` para o critério documentado — sujeito
              a revisão do PO). Não afeta os dados da Proposta em si, só a
              geração do documento. */}
          <div className="flex items-center gap-1 rounded-md border p-0.5 mr-1" role="group" aria-label="Modalidade do documento">
            <Button
              type="button"
              size="compact"
              variant={modalidadeDocumento === MODALIDADE.COMPLETA ? 'secondary' : 'ghost'}
              disabled={gerando !== null}
              title="Documento completo, com todas as seções (institucional, termos comerciais e histórico de revisões)"
              onClick={() => setModalidadeDocumento(MODALIDADE.COMPLETA)}
            >
              Completa
            </Button>
            <Button
              type="button"
              size="compact"
              variant={modalidadeDocumento === MODALIDADE.SIMPLIFICADA ? 'secondary' : 'ghost'}
              disabled={gerando !== null}
              title="Documento resumido: identificação, cenários, precificação, condições comerciais e aceite (sem seção institucional e sem histórico de revisões)"
              onClick={() => setModalidadeDocumento(MODALIDADE.SIMPLIFICADA)}
            >
              Simplificada
            </Button>
          </div>
          {/* PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (2026-08-01, a
              pedido do usuário): "Gerar Word"/"Gerar PDF" migraram para
              `<ExportButton>` — `variant="outline"` (não o `secondary`
              default do componente) para continuar visualmente igual aos
              botões vizinhos do rodapé do modal (Editar/Aprovar, também
              `outline`). `handleGerarDocumento` não muda — aqui "gerar" é
              async (cria o Documento Lógico e só então exporta), por isso
              o `loading` reflete `gerando === 'docx' | 'pdf'` em vez de um
              booleano fixo. */}
          <Button
            type="button"
            variant="outline"
            disabled={gerando !== null || abrindoPreview || brandingDocumental?.disponivel === false}
            title={brandingDocumental?.disponivel === false
              ? brandingDocumental.motivo
              : 'Visualiza a composição exata que será exportada (cenários, rodapé e assinaturas), sem gerar documento'}
            onClick={handleAbrirPreview}
          >
            {abrindoPreview ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Visualizar
          </Button>
          {/* SDP-PO-012 (Checkpoint D) — sem `Logo para Documentos`
              configurado, a exportação fica BLOQUEADA (disabled + título
              explicando; aviso visível no corpo do modal). O motor de
              geração bloqueia de novo por baixo (LogoDocumentalAusenteError)
              — esta camada só evita o clique fadado a falhar. */}
          <ExportButton
            type="word"
            label="Gerar Word"
            variant="outline"
            disabled={gerando !== null || brandingDocumental?.disponivel === false}
            loading={gerando === 'docx'}
            loadingLabel="Gerando Word…"
            title={brandingDocumental?.disponivel === false
              ? brandingDocumental.motivo
              : "Gera o documento a partir do modelo oficial 'Proposta Comercial' (repositório de Modelos)"}
            onClick={() => handleGerarDocumento('docx')}
          />
          <ExportButton
            type="pdf"
            label="Gerar PDF"
            variant="outline"
            disabled={gerando !== null || brandingDocumental?.disponivel === false}
            loading={gerando === 'pdf'}
            loadingLabel="Gerando PDF…"
            title={brandingDocumental?.disponivel === false
              ? brandingDocumental.motivo
              : "Gera o documento a partir do modelo oficial 'Proposta Comercial' (repositório de Modelos)"}
            onClick={() => handleGerarDocumento('pdf')}
          />
          <Button
            variant="outline"
            disabled={edicaoBloqueada(proposta.status)}
            title={rotuloAcaoEdicao(proposta.status)}
            onClick={() => onEdit?.(proposta)}
          >
            <Pencil className="h-4 w-4" /> Editar
          </Button>
          {podeAprovar && (
            <Button
              variant="outline"
              disabled={aprovando}
              title="Aprova a proposta, liberando a conversão em Contrato"
              onClick={handleAprovar}
            >
              {aprovando ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Aprovar
            </Button>
          )}
          <Button variant="primary"
            disabled={!podeConverter}
            title={podeConverter ? 'Converter esta proposta em contrato' : 'Disponível quando a proposta estiver Aprovada'}
            onClick={() => onConverter?.(proposta)}
          >
            <ArrowRightCircle className="h-4 w-4" /> Converter em Contrato
          </Button>
        </>
      )}
    >
        <div className="space-y-4">
          {/* SDP-PO-012 (Checkpoint D) — aviso de branding documental
              ausente (Logo para Documentos, Configurações → Sistema →
              Identidade da Empresa). Enquanto presente, PDF/Word ficam
              bloqueados — documentos nunca usam o logo da interface nem o
              logo do produto como substituto. */}
          {brandingDocumental?.disponivel === false && (
            <div className="rounded-md border border-amber-300 bg-amber-50 text-amber-900 px-3 py-2 text-sm" role="alert">
              <p className="font-medium">Logo para Documentos não configurado — geração de PDF/Word bloqueada.</p>
              <p className="text-xs mt-0.5">{brandingDocumental.motivo}</p>
            </div>
          )}
          {/* SDP-PO-012 (correção 6) — Preview documental real embutido:
              composição EXATA da exportação (mesma árvore composta), com
              alternância desktop/estreito (390px, ritmo real). */}
          {previewDoc && (
            <div className="rounded-md border bg-card" data-testid="preview-documento">
              <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
                <p className="text-sm font-medium">Preview do documento — {modalidadeDocumento === MODALIDADE.SIMPLIFICADA ? 'Simplificada' : 'Completa'}{previewDoc.paginas ? ` · ${previewDoc.paginas} página(s)` : ''}</p>
                <div className="flex items-center gap-1">
                  <Button type="button" size="compact" variant={previewEstreito ? 'ghost' : 'secondary'} onClick={() => setPreviewEstreito(false)}>Desktop</Button>
                  <Button type="button" size="compact" variant={previewEstreito ? 'secondary' : 'ghost'} onClick={() => setPreviewEstreito(true)}>Estreito (390px)</Button>
                  {/* SDP-PO-014 (§15/§16): a impressão consome o MESMO HTML
                      deste Preview, apenas no modo de papel — por isso o
                      botão vive aqui, ao lado do que está sendo conferido. */}
                  <Button type="button" size="compact" variant="ghost" disabled={gerando !== null} onClick={handleImprimir}>Imprimir</Button>
                  <Button type="button" size="compact" variant="ghost" onClick={() => setPreviewDoc(null)}>Fechar</Button>
                </div>
              </div>
              <div ref={caixaPreviewRef} className="flex justify-center bg-muted/30 p-3">
                <div
                  style={{
                    // A caixa tem a LARGURA-ALVO; o conteúdo dentro dela é a
                    // folha A4 escalada para caber exatamente nessa largura
                    // (794 × escala = alvo). Multiplicar a caixa pela escala
                    // também — como estava — encolhia a moldura junto e
                    // recortava o documento pela direita.
                    width: previewEstreito ? 390 : '100%',
                    height: 560,
                    overflow: 'auto',
                    border: '1px solid var(--border, #e5e7eb)',
                    background: '#fff',
                  }}
                >
                  <iframe
                    title="Preview do documento da Proposta"
                    srcDoc={previewDoc.html}
                    scrolling="no"
                    style={{
                      width: LARGURA_A4_PX,
                      height: ALTURA_A4_PX * ((previewDoc.paginas || 1) + 0.4),
                      border: 0,
                      background: '#fff',
                      transform: `scale(${escalaPreview})`,
                      transformOrigin: 'top left',
                    }}
                  />
                </div>
              </div>
            </div>
          )}
          <ModalSection title="Identificação" cols={3}>
            <ModalField label="Cliente"><p className="text-sm font-medium">{proposta.cliente || '-'}</p></ModalField>
            <ModalField label="Paciente"><p className="text-sm font-medium">{proposta.paciente || '-'}</p></ModalField>
            <ModalField label="Emissão"><p className="text-sm font-medium">{fmtData(proposta.data_emissao)}</p></ModalField>
          </ModalSection>

          <ModalSection title="Atendimento" cols={2}>
            <ModalField label="Tipo de Atendimento"><p className="text-sm font-medium">{TIPO_ATENDIMENTO_PROPOSTA[proposta.tipo_atendimento] || '-'}</p></ModalField>
            <ModalField label="Data Prevista de Início" hint="Data em que se espera iniciar o atendimento."><p className="text-sm font-medium">{fmtData(proposta.inicio_previsto_atendimento)}</p></ModalField>
          </ModalSection>

          {(proposta.responsavel_financeiro || proposta.telefone_financeiro || proposta.email_financeiro) && (
            <ModalSection title="Responsável Financeiro" cols={1}>
              <p className="text-sm">{[proposta.responsavel_financeiro, proposta.telefone_financeiro, proposta.email_financeiro].filter(Boolean).join(' · ') || '-'}</p>
            </ModalSection>
          )}

          <ModalSection title="Itens" cols={1}>
            {/* Wave 3 (DS-018) — BaseTable substitui a <table> nativa; wrapper
                manual removido (sem paginação nesta modal). O skeleton de
                carregamento (linha única, barra contínua) é mantido manual —
                não convertido para TableLoading, cuja grade rows×columns
                produziria uma forma visual diferente (5 chips em vez de 1 barra). */}
            <BaseTable className="text-sm">
              <BaseTable.Header className="bg-muted/50 text-xs text-muted-foreground">
                <BaseTable.Row className="hover:bg-transparent">
                  <BaseTable.Head className="text-left px-3 py-2">Tipo</BaseTable.Head>
                  <BaseTable.Head className="text-left px-3 py-2">Descrição</BaseTable.Head>
                  <BaseTable.Head className="text-right px-3 py-2">Qtd</BaseTable.Head>
                  <BaseTable.Head className="text-right px-3 py-2">Valor unit.</BaseTable.Head>
                  <BaseTable.Head className="text-right px-3 py-2">Subtotal</BaseTable.Head>
                </BaseTable.Row>
              </BaseTable.Header>
              <BaseTable.Body>
                {loading ? (
                  <BaseTable.Row className="hover:bg-transparent">
                    <BaseTable.Cell colSpan={5} className="p-3"><Skeleton delay={0} className="h-5 w-full" /></BaseTable.Cell>
                  </BaseTable.Row>
                ) : itens.length === 0 ? (
                  <TableEmptyState colSpan={5} title="Sem itens." />
                ) : itens.map(it => (
                  <BaseTable.Row key={it.id} className="border-t">
                    <BaseTable.Cell className="px-3 py-2">{TIPOS_ITEM[it.tipo_item] || it.tipo_item || '-'}</BaseTable.Cell>
                    <BaseTable.Cell className="px-3 py-2">{it.descricao || '-'}</BaseTable.Cell>
                    <BaseTable.Cell className="px-3 py-2 text-right tabular-nums">{it.quantidade || 0}</BaseTable.Cell>
                    <BaseTable.Cell className="px-3 py-2 text-right tabular-nums">{formatBRL(it.valor_unitario)}</BaseTable.Cell>
                    <BaseTable.Cell className="px-3 py-2 text-right tabular-nums font-medium">{formatBRL(subtotalItem(it))}</BaseTable.Cell>
                  </BaseTable.Row>
                ))}
              </BaseTable.Body>
              <BaseTable.Footer>
                <BaseTable.Row className="border-t bg-muted/30 hover:bg-muted/30">
                  <BaseTable.Cell colSpan={4} className="px-3 py-2 text-right font-semibold">Total geral</BaseTable.Cell>
                  <BaseTable.Cell className="px-3 py-2 text-right font-bold tabular-nums">{formatBRL(total)}</BaseTable.Cell>
                </BaseTable.Row>
              </BaseTable.Footer>
            </BaseTable>
          </ModalSection>

          {/* TASK-COM-003 — resultado persistido do Pricing Engine (nunca recalculado aqui) */}
          {proposta.tipo_precificacao && (
            <ModalSection title={`Precificação — ${TIPO_PRECIFICACAO_PROPOSTA[proposta.tipo_precificacao] || proposta.tipo_precificacao}`} cols={1}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-lg border bg-card p-2 text-center"><p className="text-[11px] text-muted-foreground">Valor do plantão</p><p className="text-sm font-semibold tabular-nums">{formatBRL(proposta.valor_plantao)}</p></div>
                <div className="rounded-lg border bg-card p-2 text-center"><p className="text-[11px] text-muted-foreground">Quantidade de plantões</p><p className="text-sm font-semibold tabular-nums">{proposta.quantidade_plantoes ?? '-'}</p></div>
                <div className="rounded-lg border bg-card p-2 text-center"><p className="text-[11px] text-muted-foreground">Valor mensal</p><p className="text-sm font-semibold tabular-nums">{formatBRL(proposta.valor_mensal)}</p></div>
                <div className="rounded-lg border bg-card p-2 text-center"><p className="text-[11px] text-muted-foreground">Valor no período</p><p className="text-sm font-semibold tabular-nums">{formatBRL(proposta.valor_por_periodo)}</p></div>
              </div>
              {/* Consome exatamente memoria_calculo.linhas persistida — nunca reconstruída aqui.
                  Exibição condicionada a exibir_memoria_calculo: quando false, a memória
                  continua salva (usada futuramente por PDF/Word/Auditoria) mas não aparece. */}
              {proposta.exibir_memoria_calculo && proposta.memoria_calculo?.linhas?.length > 0 && (
                <div className="mt-2 rounded-md bg-card border p-2 text-[11px] space-y-0.5">
                  {proposta.memoria_calculo.linhas.map((l, i) => (
                    <div key={i} className="flex justify-between"><span className="text-muted-foreground">{l.label}</span><span className="font-medium tabular-nums">{l.valor}</span></div>
                  ))}
                </div>
              )}
              {proposta.observacoes_precificacao?.length > 0 && (
                <ul className="mt-2 text-[11px] text-muted-foreground list-disc pl-4 space-y-0.5">
                  {proposta.observacoes_precificacao.map((o, i) => <li key={i}>{o}</li>)}
                </ul>
              )}
            </ModalSection>
          )}

          {(proposta.valor_equipamentos || proposta.valor_insumos || proposta.valor_implantacao) ? (
            <ModalSection title="Adicionais" cols={3}>
              {[
                { l: 'Equipamentos', v: proposta.valor_equipamentos },
                { l: 'Insumos', v: proposta.valor_insumos },
                { l: 'Implantação', v: proposta.valor_implantacao },
              ].map(x => (
                <div key={x.l} className="rounded-lg border bg-card p-2 text-center">
                  <p className="text-[11px] text-muted-foreground">{x.l}</p>
                  <p className="text-sm font-semibold tabular-nums">{formatBRL(x.v)}</p>
                </div>
              ))}
            </ModalSection>
          ) : null}

          {proposta.observacoes && (
            <ModalSection title="Observações" cols={1}>
              <p className="text-sm text-muted-foreground">{proposta.observacoes}</p>
            </ModalSection>
          )}
        </div>
    </BaseModal>
  );
};

export default PropostaViewModal;
