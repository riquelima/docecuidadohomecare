/**
 * GerarDocumentoModal.jsx — Modal de geração de documento a partir de um template
 * Sprint 8 — Módulo de Documentos (Fase 1)
 *
 * SDP CUTOVER FINAL · Etapa 3.4 (2026-07-22) — MIGRADO INTEGRALMENTE para o
 * SDP. Antes: template escolhido da collection legada `templates` (HTML +
 * `css_custom`), renderizado com `DocumentEngine.render()` para preview e
 * persistido via `DocumentEngine.generate()` (dentro de `useDocGerados.
 * gerarDocumento`). Agora, o ÚNICO motor de geração é `gerarDocumentoViaSdp()`
 * — nenhuma linha deste arquivo importa `DocumentEngine`/`documentEngineService`
 * /`useTemplates` (hook do CRUD legado) nem lê `template.conteudo`/`css_custom`.
 *
 * Fluxo (ver ETAPA_3.4 no changelog da campanha SDP CUTOVER FINAL):
 *   Selecionar Template (SDP Template Registry, `useSdpTemplateRegistry`)
 *     → Vincular dados (Paciente/Profissional/Contrato — inalterado, ainda
 *       preenche `documentos_gerados.paciente_id/profissional_id/contrato_id`
 *       e alimenta o Context Builder oficial)
 *     → Extras (Form Renderer genérico `FormularioContextoAutomatico`,
 *       MESMO componente já usado pelo Document Studio — Etapa 3.1, não
 *       duplicado aqui)
 *     → Preview (Context Builder oficial `montarContextoDocumental` + mapper
 *       do template via `obterMapper` + `SDP.generate`/`SDP.preview`, os
 *       MESMOS já expostos por `useSdpTemplateRegistry`, sem duplicar lógica
 *       de renderização)
 *     → Confirmar e Gerar (`gerarDocumentoViaSdp()` — cria `documentos_gerados`
 *       + `documentos_logicos` + `doc_historico` + evento de domínio, mesmo
 *       contrato de persistência que o legado já garantia)
 *
 * ── extras vs. CATALOGO/Form Renderer — decisão de integração ────────────
 * `gerarDocumentoViaSdp({ mapper, extras })` espera `extras` como objeto
 * FLAT de campos de negócio (ver `context-builder/mappers/_shared.js`
 * `exigirExtras` — sempre chamada com chaves de nível superior, nunca
 * aninhadas), enquanto `FormularioContextoAutomatico` (Etapa 3.1) produz um
 * objeto AGRUPADO POR NAMESPACE (`{ <namespace>: { campo: valor } }`, o mesmo
 * formato usado pelo Document Studio para chamar `SDP.generate` diretamente,
 * sem mapper).
 *
 * CORREÇÃO (homologação Etapa 3.4 — bug reproduzido ao vivo, ver relatório
 * final): a suposição original desta função era pegar apenas o PRIMEIRO
 * namespace (`Object.values(contextoFormulario)[0]`), a partir da leitura de
 * 2 dos 56 mappers reais, ambos de saída única. Isso quebrou ao testar
 * `piloto-declaracao-prestacao-servicos`: seu mapper é um "conversor
 * assistido" (ver cabeçalho de `declaracao-prestacao-servicos.js`) que
 * preserva os namespaces do legado e retorna QUATRO namespaces
 * (`paciente`/`contrato`/`documento`/`declaracaoPrestacaoServicos`), com o
 * CATALOGO do Form Renderer espelhando essa mesma estrutura de 4 grupos. Ao
 * pegar só o primeiro (`paciente`), os campos `dataEmissaoExtenso` e
 * `representanteEmpresa` (exigidos via `exigirExtras`, vivendo nos
 * namespaces `documento`/`declaracaoPrestacaoServicos`) nunca chegavam ao
 * mapper — erro "campo obrigatório ausente" ao gerar o preview.
 *
 * Correção: em vez de pegar só o primeiro namespace, funde TODOS os
 * namespaces retornados pelo formulário num único objeto flat
 * (`Object.assign({}, ...Object.values(contextoFormulario))`). Isso é
 * estruturalmente seguro para os dois casos: quando o CATALOGO tem 1 único
 * namespace (a maioria dos 56 templates), o resultado é idêntico ao
 * comportamento anterior; quando tem múltiplos (os poucos "conversores
 * assistidos" que preservam namespaces do legado), todos os campos digitados
 * pelo usuário ficam disponíveis como chaves de nível superior — exatamente
 * o que `exigirExtras`/`extras.<campo>` espera. Campos que o mapper não
 * referencia (porque já vêm do domínio real via `contextoRaw`, ex.:
 * `paciente.nome`) continuam simplesmente ignorados por ele — nenhum dado
 * inventado, nenhuma duplicação de lógica de negócio, nenhum novo Form
 * Renderer.
 *
 * ── Por que este arquivo importa `gerarDocumentoViaSdp` diretamente ───────
 * `documentGenerationService.gerarDocumento()` (o wrapper com
 * autorização/idempotência) é escopado e validado especificamente para o
 * Wizard da Central de Documentos — `validarParametros` exige EXATAMENTE uma
 * origem entre `contratoId`/`propostaId` (lança erro caso contrário). Este
 * modal é genérico (Paciente/Profissional/Contrato todos opcionais, cobre
 * templates sem nenhuma origem comercial, ex.: Ata de Reunião Corporativa) —
 * incompatível com aquele contrato. Por isso segue o MESMO padrão já
 * estabelecido pelos outros 4 consumidores diretos existentes
 * (`ContratoViewModal.jsx`, `PropostaViewModal.jsx`, 2 pontos de
 * `workflowExecutor.js`), e não o padrão do Wizard.
 *
 * SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: todo o texto VISÍVEL AO USUÁRIO
 * neste modal trocou "template"/"Template" por "modelo"/"Modelo" — nomes
 * internos e comentários de arquitetura permanecem inalterados. Nenhuma
 * lógica de seleção/geração foi tocada.
 */

import React, { useState, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import { Badge, Button, Field, Input, Select, Alert, AlertDescription } from '@/design-system';
import { Loader2, Eye, FileText, ChevronLeft, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import { contratos as contratosSvc } from '@/services/contratosService'; // A0.3: DAL
import { formatNome } from '@/lib/inputFormatters';
import pb from '@/lib/pocketbaseClient';
import { useSdpTemplateRegistry } from '@/hooks/useSdpTemplateRegistry';
import FormularioContextoAutomatico from '@/components/document-studio/FormularioContextoAutomatico.jsx';
import { gerarDocumentoViaSdp } from '@/lib/documentos-sdp/geracao-consumidor/index.js';
import { obterMapper } from '@/lib/documentos-sdp/context-builder/mappers/index.js';
import { montarContextoDocumental } from '@/lib/documentos-sdp/context-builder/index.js';
// SDP-PO-013 (equivalência Preview × exportação): o preview deste modal
// usava `resolverMarcaOrganizacao` (marca de INTERFACE, com fallback de
// produto) enquanto a geração usa `resolverMarcaDocumental` (fail-closed,
// logo documental obrigatório) — o usuário podia aprovar um preview com
// uma marca que a exportação nunca produziria. Unificado no resolver
// DOCUMENTAL — mesmo bloqueio, mesma marca, nas duas pontas.
import { resolverMarcaDocumental } from '@/lib/documentos-sdp/marca-organizacao/index.js';
// DOCUMENT TYPE UX (2026-08-26): ordem/rótulo de categoria deixaram de ser
// locais deste arquivo (`CATEGORIAS_SDP`, removido — divergia do vocabulário
// paralelo de GerarDocumentoWizard.jsx) e passaram a vir da fonte única
// `lib/documentos-sdp/taxonomia` — mesma ordem/rótulo usados por todo
// seletor de modelo do sistema. Ver docs/document-platform/
// DOCUMENT_TYPE_UX_AUDITORIA_2026-08-26.md.
//
// CORREÇÃO — ORDENAÇÃO ALFABÉTICA DEFINITIVA (2026-09-01): decisão de
// produto revista — este seletor não deve mais agrupar por categoria
// (`agruparTemplatesPorCategoria`/`Select.Group`, usados de 2026-08-26 até
// aqui). Passa a usar `ordenarModelosDocumentos` — lista ÚNICA, plana,
// alfabética por nome, cruzando todas as categorias. Nenhuma alteração em
// RBAC, Matriz ou regra de disponibilidade — só apresentação/ordenação.
import { ordenarModelosDocumentos } from '@/lib/documentos-sdp/taxonomia/index.js';

const STEPS = {
  SELECIONAR: 1,
  VINCULAR:   2,
  EXTRAS:     3,
  PREVIEW:    4,
  CONCLUIDO:  5,
};

const GerarDocumentoModal = ({ isOpen, onClose, onSuccess, preSelectedTemplateId }) => {
  const { templatesAtivos, carregando: carregandoRegistry, carregar, gerar, previsualizar } = useSdpTemplateRegistry();

  const [step, setStep] = useState(STEPS.SELECIONAR);
  const [generating, setGenerating] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);

  // Dados do formulário
  const [templateId, setTemplateId] = useState(''); // id do Registry SDP
  const [titulo, setTitulo] = useState('');
  const [pacientes, setPacientes] = useState([]);
  const [cuidadoras, setCuidadoras] = useState([]);
  const [contratos, setContratos] = useState([]);
  const [pacienteId, setPacienteId] = useState('');
  const [profissionalId, setProfissionalId] = useState('');
  const [contratoId, setContratoId] = useState('');
  const [contextoFormulario, setContextoFormulario] = useState({});
  const [errosFormulario, setErrosFormulario] = useState([]);
  const [previewHtml, setPreviewHtml] = useState('');
  const [docGerado, setDocGerado] = useState(null);

  const templateSelecionado = templatesAtivos.find(t => t.id === templateId);

  // Reset ao abrir
  useEffect(() => {
    if (isOpen) {
      setStep(preSelectedTemplateId ? STEPS.VINCULAR : STEPS.SELECIONAR);
      setTemplateId(preSelectedTemplateId || '');
      setTitulo('');
      setPacienteId('');
      setProfissionalId('');
      setContratoId('');
      setContextoFormulario({});
      setErrosFormulario([]);
      setPreviewHtml('');
      setDocGerado(null);
      carregarDados();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, preSelectedTemplateId]);

  // Carrega o Registry SDP (templates publicados) + entidades vinculáveis.
  const carregarDados = async () => {
    try {
      const [, pacs, cuids, cts] = await Promise.all([
        carregar().catch(() => []),
        // A0.1 P-006 / A0.3: via services
        pacientesSvc.listarAtivos({ sort: 'nome' }).catch(() => []),
        cuidadorasSvc.listarAtivas({ sort: 'nome' }).catch(() => []),
        // BUGFIX-015: mesma correção de GerarDocumentoWizard.jsx (ver
        // comentário lá para a causa raiz completa) — migration 056
        // removeu "ativo" do enum de contratos.status, substituído por
        // "vigente"; este filtro nunca havia sido atualizado, e o
        // dropdown "Contrato" deste modal (2º ponto de entrada
        // independente) ficava sempre vazia.
        contratosSvc.listar({ filter: 'status = "vigente"' }).catch(() => []),
      ]);
      setPacientes(pacs);
      setCuidadoras(cuids);
      setContratos(cts);
    } catch (err) {
      console.error('[GerarDocumentoModal] carregarDados:', err);
      toast.error('Erro ao carregar dados. Tente novamente.');
    }
  };

  function selecionarTemplateEAvancar() {
    setContextoFormulario({});
    setErrosFormulario([]);
    setStep(STEPS.VINCULAR);
  }

  const handleGerarPreview = async () => {
    if (errosFormulario.length > 0) {
      toast.error(errosFormulario.map((e) => e.mensagem).join('; '));
      return;
    }
    setLoadingPreview(true);
    try {
      const mapper = obterMapper(templateSelecionado.codigo);
      // Context Builder oficial — mesmos dados reais (paciente/profissional/
      // contrato) que `gerarDocumentoViaSdp` vai buscar de novo na confirmação
      // (aceitável: preview é uma operação de leitura, sem efeito colateral;
      // evita duplicar a lógica de resolução de contexto num "modo preview"
      // paralelo).
      const contextoRaw = await montarContextoDocumental(pb, { pacienteId, profissionalId, contratoId });
      // Funde TODOS os namespaces do formulário num objeto flat — ver nota
      // "CORREÇÃO" no cabeçalho do arquivo (bug real encontrado na
      // homologação: pegar só o primeiro namespace perdia campos de
      // mappers "conversor assistido" com múltiplos namespaces de saída).
      const extras = Object.assign({}, ...Object.values(contextoFormulario));
      const contextoMapeado = mapper(contextoRaw, extras);
      const marca = await resolverMarcaDocumental();

      const gerado = gerar(templateId, contextoMapeado, { marca });
      const { html } = previsualizar(gerado.arvore, { marca });
      setPreviewHtml(html);
      setStep(STEPS.PREVIEW);
    } catch (err) {
      console.error('[GerarDocumentoModal] preview:', err);
      toast.error(err.message || 'Erro ao gerar preview. Tente novamente.');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConfirmarGeracao = async () => {
    setGenerating(true);
    try {
      const mapper = obterMapper(templateSelecionado.codigo);
      // Mesma fusão flat usada no preview (ver nota "CORREÇÃO" no cabeçalho).
      const extras = Object.assign({}, ...Object.values(contextoFormulario));
      const doc = await gerarDocumentoViaSdp({
        codigoSdp: templateSelecionado.codigo,
        mapper,
        nomeTemplateLegado: templateSelecionado.nome,
        titulo,
        pacienteId, profissionalId, contratoId,
        extras,
      });
      setDocGerado(doc);
      setStep(STEPS.CONCLUIDO);
      toast.success('Documento gerado com sucesso!');
      onSuccess?.(doc);
    } catch (err) {
      console.error('[GerarDocumentoModal] gerar:', err);
      toast.error(err.message || 'Erro ao gerar documento.');
    } finally {
      setGenerating(false);
    }
  };

  // ── Renders por step ─────────────────────────────────────────────────────────

  // CORREÇÃO — ORDENAÇÃO ALFABÉTICA DEFINITIVA (2026-09-01): lista ÚNICA,
  // plana, alfabética por nome (`ordenarModelosDocumentos` — ver taxonomia)
  // — sem agrupar por categoria. Substitui `gruposDeModelos`/
  // `agruparTemplatesPorCategoria` (2026-08-26 a 2026-09-01). A ordenação é
  // aplicada sobre `templatesAtivos` tal como já filtrado pelo Registry —
  // nunca altera quais modelos aparecem, só a ordem de exibição.
  const modelosOrdenados = ordenarModelosDocumentos(templatesAtivos);

  const renderStep1 = () => (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Selecione o modelo que deseja usar para gerar o documento.</p>
      <Field label="Modelo" required>
        <Select value={templateId} onChange={setTemplateId} placeholder={carregandoRegistry ? 'Carregando modelos...' : 'Selecione um modelo...'}>

            {!carregandoRegistry && templatesAtivos.length === 0 && (
              <Select.Option value="__vazio__" disabled>Nenhum modelo publicado encontrado</Select.Option>
            )}
            {modelosOrdenados.map((t) => (
              // BUGFIX (2026-08-26): `Select.Option.children` é tipado/documentado
              // como `string` (Select.types.d.ts) — o `Select` faz `String(children)`
              // internamente para montar o rótulo (Select.jsx `lerFilhos`). Passar
              // JSX (dois `<span>`) fazia `String()` stringificar um ARRAY de
              // elementos React via `Array.prototype.toString()`, produzindo
              // literalmente "[object Object],[object Object]". Rótulo como string
              // única (`t.nome`).
              //
              // CORREÇÃO (2026-09-01): removido o agrupamento por categoria
              // (`Select.Group`) — lista agora é plana, uma única sequência A→Z.
              <Select.Option key={t.id} value={t.id}>
                {t.nome}
              </Select.Option>
            ))}
        </Select>
      </Field>

      {templateSelecionado && (
        <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
          <p className="text-xs text-muted-foreground">
            {templateSelecionado.codigo} · v{templateSelecionado.versaoAtual}
          </p>
          {templateSelecionado.placeholders?.length > 0 && (
            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
              {templateSelecionado.placeholders.map((p) => (
                <Badge key={p.chave || p} tone="neutral">
                  {`{{${p.chave || p}}}`}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Vincule os dados que serão usados para preencher os campos do modelo
        <strong className="text-foreground ml-1">{templateSelecionado?.nome}</strong>.
      </p>

      <Field label="Título do Documento" hint="Deixe em branco para usar o título automático.">
        <Input
          value={titulo}
          onChange={e => setTitulo(formatNome(e.target.value))}
          placeholder={`${templateSelecionado?.nome || 'Documento'} — ${new Date().toLocaleDateString('pt-BR')}`}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Paciente">
          <Select
            value={pacienteId || '__none__'}
            onChange={v => setPacienteId(v === '__none__' ? '' : v)}
           placeholder="Selecionar paciente...">
              <Select.Option value="__none__">Nenhum</Select.Option>
              {pacientes.map(p => <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>)}
          </Select>
        </Field>

        <Field label="Profissional">
          <Select
            value={profissionalId || '__none__'}
            onChange={v => setProfissionalId(v === '__none__' ? '' : v)}
           placeholder="Selecionar profissional...">
              <Select.Option value="__none__">Nenhum</Select.Option>
              {cuidadoras.map(c => <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>)}
          </Select>
        </Field>
      </div>

      <Field label="Contrato">
        <Select
          value={contratoId || '__none__'}
          onChange={v => setContratoId(v === '__none__' ? '' : v)}
         placeholder="Selecionar contrato...">
            <Select.Option value="__none__">Nenhum</Select.Option>
            {contratos.map(c => (
              <Select.Option key={c.id} value={c.id}>
                {c.numero ? `Nº ${c.numero}` : c.id.slice(0, 8)} — {c.cliente_pagador || ''}
              </Select.Option>
            ))}
        </Select>
      </Field>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Preencha os campos específicos de <strong className="text-foreground">{templateSelecionado?.nome}</strong> que
        não vêm automaticamente do paciente/profissional/contrato vinculados.
      </p>
      {templateSelecionado && (
        <FormularioContextoAutomatico
          codigo={templateSelecionado.codigo}
          placeholdersRegistry={templateSelecionado.placeholders}
          value={contextoFormulario}
          onChange={(contexto, erros) => { setContextoFormulario(contexto); setErrosFormulario(erros); }}
        />
      )}
      {errosFormulario.length > 0 && (
        <Alert tone="critical">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            {errosFormulario.map((e) => e.mensagem).join('; ')}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );

  const renderStep4 = () => (
    <div className="flex flex-col h-full overflow-hidden space-y-3">
      <p className="text-sm text-muted-foreground">Revise o documento antes de confirmar a geração.</p>
      <iframe
        title="Preview do documento"
        srcDoc={previewHtml || '<p style="font-family:sans-serif;color:#888;font-style:italic">Preview vazio.</p>'}
        // Defesa em profundidade (2026-08-26): o HTML do preview já sai
        // escapado do motor SDP (`renderizarHtml`, ver `html.js`/`html.test.js`
        // "conteúdo de dado nunca vira marcação"), mas o `sandbox` evita que
        // qualquer regressão futura no render engine vire execução de script
        // dentro do `srcDoc`. Mesmo atributo já usado por `DocumentoViewer.jsx`
        // e `DocumentCenterPreviewPanel.jsx` para o mesmo tipo de preview.
        sandbox="allow-same-origin"
        className="flex-1 w-full rounded-lg border bg-white dark:bg-zinc-900"
      />
    </div>
  );

  const renderStep5 = () => (
    <div className="flex flex-col items-center justify-center py-10 space-y-4">
      <div className="h-14 w-14 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
        <FileText className="h-7 w-7 text-emerald-600" />
      </div>
      <div className="text-center space-y-1">
        <p className="font-semibold text-lg">Documento Gerado!</p>
        <p className="text-sm text-muted-foreground">{docGerado?.titulo}</p>
        <p className="text-xs text-muted-foreground">O documento foi salvo e registrado no histórico.</p>
      </div>
    </div>
  );

  const stepContent = {
    [STEPS.SELECIONAR]: renderStep1,
    [STEPS.VINCULAR]:   renderStep2,
    [STEPS.EXTRAS]:     renderStep3,
    [STEPS.PREVIEW]:    renderStep4,
    [STEPS.CONCLUIDO]:  renderStep5,
  };

  const STEP_LABELS = ['Selecionar', 'Vincular Dados', 'Extras', 'Preview', 'Concluído'];

  const stepsExtra = (
    <span className="flex gap-2 mt-1 flex-wrap">
      {STEP_LABELS.map((label, idx) => (
        <span
          key={idx}
          className={`text-xs px-2 py-0.5 rounded-full ${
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
    </span>
  );

  let footerContent;
  if (step === STEPS.SELECIONAR) {
    footerContent = (
      <>
        <Button variant="outline" onClick={onClose} disabled={generating || loadingPreview}>Cancelar</Button>
        <Button variant="primary" onClick={selecionarTemplateEAvancar} disabled={!templateId}>Próximo</Button>
      </>
    );
  } else if (step === STEPS.VINCULAR) {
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
        <Button variant="outline" onClick={() => setStep(STEPS.VINCULAR)}>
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
          {generating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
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
      title="Gerar Documento"
      headerExtra={stepsExtra}
      size="lg"
      footer={footerContent}
    >
        {stepContent[step]?.()}
    </BaseModal>
  );
};

export default GerarDocumentoModal;
