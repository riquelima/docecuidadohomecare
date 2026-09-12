/**
 * GerarContratoModal.jsx — Modal de geração de contrato a partir da tela do paciente
 * Sprint 9 — Integração Motor Documental com Contratos
 *
 * SDP CUTOVER FINAL (2026-07-22) — MIGRADO INTEGRALMENTE para o SDP. Antes:
 * template escolhido da collection legada `templates` (categoria='contrato'),
 * preview via `DocumentEngine.buildContexto()` + `DocumentEngine.render()`,
 * persistido via `useContratoDocumentos.gerarContrato()` (que orquestrava
 * `DocumentEngine.generate()` através do workflow GERACAO_CONTRATO, hoje
 * removido). Agora: template vem do SDP Template Registry
 * (`useSdpTemplateRegistry`, filtrado por `categoria === 'contrato'`),
 * preview via Context Builder oficial + mapper + `SDP.generate/preview`, e
 * persistência via `useContratoDocumentos.gerarContrato()` — que agora chama
 * `gerarDocumentoViaSdp()` diretamente (ver hook). Nenhuma linha deste
 * arquivo importa `DocumentEngine`/`documentEngineService`/`templatesService`.
 *
 * Fluxo:
 *   1. SELECIONAR — Escolher template (SDP Registry, categoria='contrato')
 *   2. DADOS      — Título + selecionar contrato financeiro (collection contratos)
 *   3. EXTRAS     — Form Renderer genérico (`FormularioContextoAutomatico`,
 *                   MESMO componente do Document Studio e do
 *                   GerarDocumentoModal — Etapa 3.1/3.4, não duplicado aqui)
 *   4. PREVIEW    — Renderiza com Context Builder oficial + mapper + marca real
 *   5. CONCLUIDO  — Documento salvo e pronto
 *
 * Diferença do GerarDocumentoModal genérico:
 *   - Paciente PRÉ-SELECIONADO e bloqueado (vem da tela do paciente)
 *   - Templates filtrados a categoria='contrato'
 *   - Se houver apenas 1 template, pula step 1 automaticamente
 *
 * ── extras vs. CATALOGO/Form Renderer — mesma decisão de integração do
 * GerarDocumentoModal.jsx (ver seu cabeçalho para a justificativa completa e
 * o histórico do BUG-SDP-001): funde TODOS os namespaces retornados pelo
 * formulário num único objeto flat, em vez de pegar só o primeiro.
 *
 * SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: todo o texto VISÍVEL AO USUÁRIO
 * neste modal (labels de step, placeholders, mensagens) trocou "template"/
 * "Template" por "modelo"/"Modelo" — nomes internos (`templateId`,
 * `templatesContrato`, `carregandoRegistry`, etc.) e comentários de
 * arquitetura acima permanecem inalterados, por não serem lidos pelo usuário
 * final. Nenhuma lógica de seleção/geração foi tocada.
 */

import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import { Button, Field, Input, Select } from '@/design-system';
import { Loader2, Eye, FileText, ChevronLeft, CheckCircle2, Info } from 'lucide-react';
import { toast } from 'sonner';
import { formatNome } from '@/lib/inputFormatters';
import { formatCurrency } from '@/lib/formatters';
import pb from '@/lib/pocketbaseClient';
import { useSdpTemplateRegistry } from '@/hooks/useSdpTemplateRegistry';
import FormularioContextoAutomatico from '@/components/document-studio/FormularioContextoAutomatico.jsx';
import { obterMapper } from '@/lib/documentos-sdp/context-builder/mappers/index.js';
import { montarContextoDocumental } from '@/lib/documentos-sdp/context-builder/index.js';
import { resolverMarcaOrganizacao } from '@/lib/documentos-sdp/marca-organizacao/index.js';
import { useContratoDocumentos } from '@/hooks/useContratoDocumentos';
import { ordenarTemplates } from '@/lib/documentos-sdp/taxonomia/index.js';

const STEPS = { SELECIONAR: 1, DADOS: 2, EXTRAS: 3, PREVIEW: 4, CONCLUIDO: 5 };
const STEP_LABELS = ['Selecionar Modelo', 'Dados do Contrato', 'Extras', 'Preview', 'Concluído'];

const GerarContratoModal = ({ isOpen, onClose, onSuccess, paciente }) => {
  const { templatesAtivos, carregando: carregandoRegistry, carregar, gerar, previsualizar } = useSdpTemplateRegistry();
  const { fetchContratosPaciente, gerarContrato } = useContratoDocumentos();

  // Templates de contrato publicados no Registry SDP.
  // DOCUMENT TYPE UX (2026-08-26): já filtrado a uma única categoria — só
  // precisa da ordenação alfabética da taxonomia central (ver
  // lib/documentos-sdp/taxonomia). Antes: ordem cronológica de `created`
  // (acidente de seed, não decisão de produto).
  const templatesContrato = ordenarTemplates(templatesAtivos.filter(t => t.categoria === 'contrato'));

  const [step, setStep]                 = useState(STEPS.SELECIONAR);
  const [loadingDados, setLoadingDados] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [generating, setGenerating]     = useState(false);

  // Dados carregados
  const [contratos, setContratos]       = useState([]);

  // Seleções
  const [templateId, setTemplateId]     = useState(''); // id do Registry SDP
  const [contratoId, setContratoId]     = useState('');
  const [titulo, setTitulo]             = useState('');
  const [contextoFormulario, setContextoFormulario] = useState({});
  const [errosFormulario, setErrosFormulario]       = useState([]);

  // Resultado
  const [previewHtml, setPreviewHtml]   = useState('');
  const [docGerado, setDocGerado]       = useState(null);

  const templateSelecionado = templatesContrato.find(t => t.id === templateId);
  const contratoSelecionado = contratos.find(c => c.id === contratoId);

  // Reset e carga ao abrir
  useEffect(() => {
    if (!isOpen || !paciente) return;
    setStep(STEPS.SELECIONAR);
    setTemplateId('');
    setContratoId('');
    setTitulo('');
    setContextoFormulario({});
    setErrosFormulario([]);
    setPreviewHtml('');
    setDocGerado(null);
    carregarDados();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, paciente]);

  const carregarDados = async () => {
    setLoadingDados(true);
    try {
      const [, cts] = await Promise.all([
        carregar().catch(() => []),
        fetchContratosPaciente(paciente?.id),
      ]);
      setContratos(cts);

      // Auto-selecionar contrato ativo se existir só 1
      if (cts.length === 1) {
        setContratoId(cts[0].id);
      }
    } catch (err) {
      console.error('[GerarContratoModal] carregarDados:', err);
      toast.error('Erro ao carregar dados. Tente novamente.');
    } finally {
      setLoadingDados(false);
    }
  };

  // Auto-avançar quando só existe 1 template (mesmo comportamento do legado).
  useEffect(() => {
    if (isOpen && !carregandoRegistry && templatesContrato.length === 1 && step === STEPS.SELECIONAR && !templateId) {
      setTemplateId(templatesContrato[0].id);
      setStep(STEPS.DADOS);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, carregandoRegistry, templatesContrato.length]);

  const handleGerarPreview = async () => {
    if (errosFormulario.length > 0) {
      toast.error(errosFormulario.map((e) => e.mensagem).join('; '));
      return;
    }
    setLoadingPreview(true);
    try {
      const mapper = obterMapper(templateSelecionado.codigo);
      const contextoRaw = await montarContextoDocumental(pb, { pacienteId: paciente?.id, contratoId });
      // Funde TODOS os namespaces do formulário num objeto flat — mesma
      // correção do BUG-SDP-001 (ver GerarDocumentoModal.jsx).
      const extras = Object.assign({}, ...Object.values(contextoFormulario));
      const contextoMapeado = mapper(contextoRaw, extras);
      const marca = await resolverMarcaOrganizacao();

      const gerado = gerar(templateId, contextoMapeado, { marca });
      const { html } = previsualizar(gerado.arvore, { marca });
      setPreviewHtml(html);
      setStep(STEPS.PREVIEW);
    } catch (err) {
      console.error('[GerarContratoModal] preview:', err);
      toast.error(err.message || 'Erro ao gerar preview. Tente novamente.');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConfirmarGeracao = async () => {
    setGenerating(true);
    try {
      const tituloFinal = titulo.trim() || `Contrato — ${paciente?.nome} — ${new Date().toLocaleDateString('pt-BR')}`;
      const mapper = obterMapper(templateSelecionado.codigo);
      const extras = Object.assign({}, ...Object.values(contextoFormulario));
      const doc = await gerarContrato({
        codigoSdp:          templateSelecionado.codigo,
        mapper,
        nomeTemplateLegado: templateSelecionado.nome,
        pacienteId:         paciente?.id,
        contratoId:         contratoId || null,
        titulo:             tituloFinal,
        extras,
      });
      setDocGerado(doc);
      setStep(STEPS.CONCLUIDO);
      toast.success('Contrato gerado com sucesso!');
      onSuccess?.(doc);
    } catch (err) {
      console.error('[GerarContratoModal] confirmar:', err);
      toast.error(err.message || 'Erro ao gerar contrato.');
    } finally {
      setGenerating(false);
    }
  };

  // ── Renders por step ─────────────────────────────────────────────────────────

  const renderStep1 = () => (
    <div className="space-y-4">
      {carregandoRegistry ? (
        <div className="flex items-center gap-2 text-muted-foreground py-4">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">Carregando modelos...</span>
        </div>
      ) : templatesContrato.length === 0 ? (
        <div className="rounded-lg border bg-amber-50 dark:bg-amber-900/20 p-4 flex gap-3">
          <Info className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">Nenhum modelo de contrato publicado</p>
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
              Acesse <strong>Modelos</strong> e publique um modelo com categoria
              <strong> Contrato</strong>.
            </p>
          </div>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Selecione o modelo de contrato que deseja usar para <strong>{paciente?.nome}</strong>.
          </p>
          <Field label="Modelo de Contrato *">
            <Select value={templateId} onChange={setTemplateId} placeholder="Selecione um modelo...">

                {templatesContrato.map(t => (
                  <Select.Option key={t.id} value={t.id}>
                    {t.nome}
                    <span className="ml-2 text-xs text-muted-foreground">v{t.versaoAtual}</span>
                  </Select.Option>
                ))}
            </Select>
          </Field>

          {templateSelecionado && (
            <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Versão {templateSelecionado.versaoAtual}</span>
                <span>·</span>
                <span>código {templateSelecionado.codigo}</span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-4">
      <div className="rounded-lg bg-muted/30 border px-4 py-3 flex items-center gap-3">
        <div className="flex-1">
          <p className="text-xs text-muted-foreground">Paciente</p>
          <p className="font-semibold text-sm">{paciente?.nome}</p>
        </div>
        <div className="flex-1">
          <p className="text-xs text-muted-foreground">Modelo</p>
          <p className="font-medium text-sm">{templateSelecionado?.nome} <span className="text-muted-foreground text-xs">v{templateSelecionado?.versaoAtual}</span></p>
        </div>
      </div>

      <Field label="Título do Documento" hint="Deixe em branco para usar o título automático.">
        <Input
          value={titulo}
          onChange={e => setTitulo(formatNome(e.target.value))}
          placeholder={`Contrato — ${paciente?.nome} — ${new Date().toLocaleDateString('pt-BR')}`}
        />
      </Field>

      {contratos.length > 0 && (
        <Field label="Contrato Financeiro" hint="Vincular um contrato preenche automaticamente: valores, vigência, forma de cobrança e responsável financeiro.">
          <Select
            value={contratoId || '__nenhum__'}
            onChange={(v) => setContratoId(v === '__nenhum__' ? '' : v)}
           placeholder="Selecionar contrato para dados financeiros...">

              {/* BUG-SDP-002 (encontrado em homologação, 2026-07-22): Radix Select
                  proíbe SelectItem com value="" (reservado internamente para limpar
                  a seleção/mostrar o placeholder) — quebrava esta tela com
                  "A <Select.Item /> must have a value prop that is not an empty
                  string.". Corrigido com sentinela não-vazia, traduzida de volta
                  para "" no onValueChange (mantém o resto do arquivo, que trata
                  contratoId === "" como "sem contrato", inalterado). */}
              <Select.Option value="__nenhum__">Sem contrato financeiro</Select.Option>
              {contratos.map(c => (
                <Select.Option key={c.id} value={c.id}>
                  {c.numero ? `Nº ${c.numero}` : 'Contrato'} — {c.cliente_pagador || 'Sem responsável'}
                  {c.valor_mensal ? ` — R$ ${Number(c.valor_mensal).toLocaleString('pt-BR')}` : ''}
                </Select.Option>
              ))}
          </Select>
        </Field>
      )}

      {contratos.length === 0 && (
        <div className="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground">
          Nenhum contrato financeiro ativo encontrado para este paciente.
          Os campos de valores e vigência ficarão em branco no documento.
        </div>
      )}

      {contratoSelecionado && (
        <div className="rounded-lg border bg-muted/20 p-3 grid grid-cols-2 gap-2 text-xs">
          {contratoSelecionado.valor_mensal && (
            <div>
              <p className="text-muted-foreground">Valor Mensal</p>
              <p className="font-medium text-positive">
                {formatCurrency(contratoSelecionado.valor_mensal)}
              </p>
            </div>
          )}
          {contratoSelecionado.vigencia_inicio && (
            <div>
              <p className="text-muted-foreground">Vigência</p>
              <p className="font-medium">
                {new Date(contratoSelecionado.vigencia_inicio).toLocaleDateString('pt-BR')}
                {contratoSelecionado.vigencia_fim && ` – ${new Date(contratoSelecionado.vigencia_fim).toLocaleDateString('pt-BR')}`}
              </p>
            </div>
          )}
          {contratoSelecionado.forma_cobranca && (
            <div>
              <p className="text-muted-foreground">Forma de Cobrança</p>
              <p className="font-medium capitalize">{contratoSelecionado.forma_cobranca}</p>
            </div>
          )}
          {contratoSelecionado.tipo_servico && (
            <div>
              <p className="text-muted-foreground">Tipo de Serviço</p>
              <p className="font-medium">{contratoSelecionado.tipo_servico}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Preencha os dados adicionais exigidos por este modelo (o que já vem do cadastro do paciente/contrato não precisa ser repetido).
      </p>
      <FormularioContextoAutomatico
        codigo={templateSelecionado?.codigo}
        value={contextoFormulario}
        onChange={(contexto, erros) => { setContextoFormulario(contexto); setErrosFormulario(erros || []); }}
      />
    </div>
  );

  const renderStep4 = () => (
    <div className="flex flex-col space-y-3 overflow-hidden" style={{ minHeight: 320 }}>
      <p className="text-sm text-muted-foreground shrink-0">
        Revise o contrato abaixo antes de confirmar. Este é o conteúdo exato que será salvo.
      </p>
      <iframe
        title="Preview do contrato"
        srcDoc={previewHtml || '<p style="font-family:sans-serif;color:#888;font-style:italic;padding:16px;">Preview vazio.</p>'}
        className="flex-1 w-full rounded-lg border bg-white"
        style={{ minHeight: 400 }}
      />
      <p className="text-xs text-muted-foreground shrink-0">
        Após confirmação, o documento será salvo e ficará disponível no histórico de contratos.
      </p>
    </div>
  );

  const renderStep5 = () => (
    <div className="flex flex-col items-center justify-center py-10 space-y-4">
      <div className="h-16 w-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
        <CheckCircle2 className="h-8 w-8 text-emerald-600" />
      </div>
      <div className="text-center space-y-1">
        <p className="font-semibold text-lg">Contrato Gerado!</p>
        <p className="text-sm text-muted-foreground">{docGerado?.titulo}</p>
        <p className="text-xs text-muted-foreground">
          Modelo v{docGerado?.versao_template} · Salvo com snapshot completo
        </p>
      </div>
    </div>
  );

  const stepContent = {
    [STEPS.SELECIONAR]: renderStep1,
    [STEPS.DADOS]:      renderStep2,
    [STEPS.EXTRAS]:     renderStep3,
    [STEPS.PREVIEW]:    renderStep4,
    [STEPS.CONCLUIDO]:  renderStep5,
  };

  const stepsExtra = (
    <div className="flex gap-2 mt-1 flex-wrap">
      {STEP_LABELS.map((label, idx) => (
        <span
          key={idx}
          className={`text-xs px-2 py-0.5 rounded-full transition-colors ${
            step === idx + 1
              ? 'bg-primary text-primary-foreground'
              : step > idx + 1
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
              : 'bg-muted text-muted-foreground'
          }`}
        >
          {label}
        </span>
      ))}
    </div>
  );

  let footerContent;
  if (step === STEPS.SELECIONAR) {
    footerContent = (
      <>
        <Button variant="outline" onClick={onClose} disabled={generating || loadingPreview}>Cancelar</Button>
        <Button variant="primary" onClick={() => setStep(STEPS.DADOS)} disabled={!templateId || loadingDados}>Próximo</Button>
      </>
    );
  } else if (step === STEPS.DADOS) {
    footerContent = (
      <>
        <Button variant="outline" onClick={onClose} disabled={generating || loadingPreview}>Cancelar</Button>
        <Button variant="outline" onClick={() => setStep(STEPS.SELECIONAR)}>
          <ChevronLeft className="h-4 w-4 mr-1" /> Voltar
        </Button>
        <Button variant="primary" onClick={() => setStep(STEPS.EXTRAS)}>Próximo</Button>
      </>
    );
  } else if (step === STEPS.EXTRAS) {
    footerContent = (
      <>
        <Button variant="outline" onClick={onClose} disabled={generating || loadingPreview}>Cancelar</Button>
        <Button variant="outline" onClick={() => setStep(STEPS.DADOS)}>
          <ChevronLeft className="h-4 w-4 mr-1" /> Voltar
        </Button>
        <Button variant="primary" onClick={handleGerarPreview} disabled={loadingPreview}>
          {loadingPreview ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Eye className="mr-2 h-4 w-4" />}
          Ver Preview
        </Button>
      </>
    );
  } else if (step === STEPS.PREVIEW) {
    footerContent = (
      <>
        <Button variant="outline" onClick={onClose} disabled={generating || loadingPreview}>Cancelar</Button>
        <Button variant="outline" onClick={() => setStep(STEPS.EXTRAS)}>
          <ChevronLeft className="h-4 w-4 mr-1" /> Voltar
        </Button>
        <Button variant="primary" onClick={handleConfirmarGeracao} disabled={generating}>
          {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
          Confirmar e Gerar
        </Button>
      </>
    );
  } else {
    footerContent = <Button variant="primary" onClick={onClose}>Fechar</Button>;
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title="Gerar Contrato"
      headerExtra={stepsExtra}
      size="lg"
      footer={footerContent}
    >
        {stepContent[step]?.()}
    </BaseModal>
  );
};

export default GerarContratoModal;
