import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import WizardLayout from '@/components/wizard';
// Wave 3 — Field, Input e Select do Design System. `DatePicker` e
// `CurrencyInput` seguem legados: Data Entry Avançado é da Fase 11.
//
// Os selects de origem/modelo/registro trocaram `disabled={carregando…}` por
// `loading`: o Select do DS abre durante o carregamento e diz "Carregando
// opções…" no painel, em vez de ficar mudo e inerte.
import { Field, Input, Select, CurrencyInput, DatePicker, Alert, Textarea, Button } from '@/design-system';
import { documentGenerationService } from '@/services/documentGenerationService';
import { contratos as contratosSvc, aditivos as aditivosSvc } from '@/services/contratosService';
import { propostas as propostasSvc } from '@/services/proposalsService';
// SDP-PO-013 (FASE 1 — origem Profissional, 2026-08-31): mesma DAL
// já usada por `GerarDocumentoModal.jsx` para o mesmo fim (dropdown de
// cuidadoras ativas) — nenhum serviço novo criado.
import * as cuidadorasSvc from '@/services/cuidadorasService';
// FASE 2 (origem Paciente, SDP-PO-013 2026-08-31): mesmo padrão de
// `cuidadorasSvc` acima — dropdown de pacientes ativos (dataProvider real
// da Matriz Central, `DATA_PROVIDER_PACIENTE`).
import * as pacientesSvc from '@/services/pacientesService';
import { calcularIdade } from '@/lib/dateUtils.js';
import pb from '@/lib/pocketbaseClient';
import { ROUTE_ROLES } from '@/lib/roles.js';
import { useSdpTemplateRegistry } from '@/hooks/useSdpTemplateRegistry';
import { obterMapper } from '@/lib/documentos-sdp/context-builder/mappers/index.js';
import { construirSignatariosPadrao, NOME_TESTEMUNHA_2_PADRAO } from '@/lib/documentos-sdp/signatariosPadrao.js';
import { construirExtrasEmBranco } from '@/lib/documentos-sdp/context-builder/extrasEmBranco.js';
import { obterCatalogoPorCodigo } from '@/lib/documentos-sdp/publisher/catalogo-por-codigo.js';
import FormularioContextoAutomatico from '@/components/document-studio/FormularioContextoAutomatico.jsx';
import { MOTIVO_ADITIVO, STATUS_ADITIVO } from '@/lib/aditivosShared';
// SDP-PO-013 (2026-08-30) — Etapa "Origem: Proposta" ganha seletor de
// modelo dinâmico (mesmo padrão do item 1 do cabeçalho abaixo, já usado por
// "Contrato"): reaproveita `montarSignatariosProposta` (já usada pelo
// mapper de `proposta-comercial`, mesmo "cliente + representante da
// empresa" que é a convenção real dos outros mappers de proposta que
// exigem `signatarios` — nenhuma convenção nova inventada).
import { montarSignatariosProposta } from '@/lib/documentos-sdp/proposta-comercial/assinaturasParaDocumento.js';
// SDP-PO-013 (2026-08-31) — FASE 0 do "MASTER PROMPT: CONSOLIDAÇÃO COMPLETA
// DO GERADOR DE DOCUMENTOS": a seleção de modelos de Contrato e Proposta
// deixa de vir de `templatesAtivos.filter(t => t.categoria === '...')`
// (frágil — acopla a UI à `categoria` do Registry, que nem sempre bate com
// o fato gerador real, ver `ordem-servico`/`declaracao-prestacao-servicos`)
// e passa a vir da Matriz Central (`wizard-matrix/matriz-geracao.js`),
// única fonte de verdade sobre origem/registro/disponibilidade dos 55
// modelos publicados. Nesta Fase 0 o conjunto de modelos exibidos para
// Contrato (9) e Proposta (8) é INTENCIONALMENTE idêntico ao de antes —
// só a fonte da decisão mudou, não o comportamento (validação #3 da Fase 0).
import { SOURCE_TYPE, listarCodigosImplementados, obterModeloPorCodigo } from '@/lib/documentos-sdp/wizard-matrix/matriz-geracao.js';
// CORREÇÃO — ORDENAÇÃO ALFABÉTICA DEFINITIVA (2026-09-01): as 6 listas de
// modelo deste Wizard (Contrato/Proposta/Profissional/Paciente/Financeiro/
// Em branco) tinham a ordenação alfabética perdida numa refatoração
// anterior (migração para a Matriz Central, SDP-PO-013) — os `.filter()`
// abaixo preservam a ordem crua do Registry (cronológica de `created`,
// acidente de seed), nunca uma decisão de produto. `ordenarModelosDocumentos`
// (mesma fonte central usada por `GerarDocumentoModal`/`DocumentStudioPage`)
// é aplicada ao CONJUNTO FINAL de cada origem, sempre DEPOIS do filtro da
// Matriz — nunca altera disponibilidade, só a ordem de exibição.
import { ordenarModelosDocumentos } from '@/lib/documentos-sdp/taxonomia/index.js';
// SDP-PO-013 (FASE 1 — origem Profissional, 2026-08-31): mesmo princípio de
// `montarSignatariosProposta` acima — os 8 mappers de Profissional exigem
// `extras.signatarios` pronto (nenhum o constrói sozinho), então a
// orquestração (este Wizard) monta o array: o próprio profissional +
// assinantes institucionais reais da organização (nunca uma convenção
// nova/manual).
import { montarSignatariosProfissional } from '@/lib/documentos-sdp/profissional/assinaturasParaDocumento.js';
// FASE 2 (origem Paciente, SDP-PO-013 2026-08-31): mesmo princípio de
// `montarSignatariosProfissional` acima — 15 dos 16 mappers de Paciente
// exigem `extras.signatarios` pronto (o 16º, plano-assistencial, não usa
// signatarios via extras — ver pendência registrada na Matriz Central).
import { montarSignatariosPaciente } from '@/lib/documentos-sdp/paciente/assinaturasParaDocumento.js';
import { obterAssinantesInstitucionais, resolverMarcaOrganizacao } from '@/lib/documentos-sdp/marca-organizacao/index.js';
// FASE 3 (origem Financeiro, SDP-PO-013 2026-08-31): mesmo princípio de
// `pacientesSvc`/`cuidadorasSvc` acima — DAL real das 3 coleções
// financeiras que servem de Registro para os 7 modelos implementados
// (recebimentos_clientes, historico_pagamentos; Contrato reaproveita
// `contratosSvc` já importado). Nenhum acesso direto a `pb.collection(...)`
// dentro deste Wizard — sempre via serviço já existente (regra explícita
// do PO da Fase 3, "DADOS E RELACIONAMENTOS").
import { recebimentos as recebimentosSvc, historicoPagamentos as historicoPagamentosSvc } from '@/services/financeiroService';
import { formatCurrency, formatDate } from '@/lib/formatters';
import EditorListaObjetos from './EditorListaObjetos.jsx';
// SDP-PO-014B (2026-08-31) — os 2 modelos Premium de Proposta convergem
// para `emitirDocumentoPremium`/`documentos-premium/index.js`, o MESMO
// pipeline já ao vivo via `PropostaViewModal.jsx` (handleGerarDocumento/
// handleAbrirPreview) — nenhuma lógica nova de emissão ou preview, só um
// novo call-site. Módulo leve (só o enum), igual ao já feito em
// `PropostaViewModal.jsx` — o resto do pipeline (emissao.js, index.js)
// continua em import dinâmico dentro do handler (code-splitting).
import { MODALIDADE as MODALIDADE_PREMIUM } from '@/lib/documentos-premium/blocos.js';

/**
 * GerarDocumentoWizard.jsx — Wizard "Gerar Documento" da Central de
 * Documentos (Sprint B1 · B-04, Plano Técnico de Implementação · Document
 * Center)
 *
 * Responsabilidade EXCLUSIVA: coletar a origem (Contrato ou Proposta),
 * título e motivo opcionais do usuário, apresentar um resumo de
 * confirmação e chamar `documentGenerationService.gerarDocumento` — ÚNICO
 * ponto de contato deste componente com a camada de geração. Nunca importa
 * `gerarDocumentoViaSdp` (proibido pela regra vigente) nem
 * `documentosService.js` (DAL da Central de Documentos — fora do escopo
 * deste artefato). Não implementa autorização, validação de negócio ou
 * idempotência — todas essas responsabilidades já vivem em
 * `documentGenerationService.js` (AUD-005, congelado, não alterado nesta
 * entrega).
 *
 * ── UI reutilizada ──────────────────────────────────────────────────────
 * Construído sobre o framework oficial `components/wizard/` (`WizardLayout`,
 * ver ADR-011 §Fase 2/§Fase 3), variant="modal" — mesmo padrão de
 * `WizardConfiguracaoOperacional.jsx`. Nenhum novo componente de layout de
 * wizard foi criado.
 *
 * ── EPIC-021, expansão para os 9 modelos da categoria "contrato"
 * (2026-07-24, aprovado pelo usuário) ─────────────────────────────────────
 * Até esta entrega, a origem "Contrato" só gerava 1 modelo fixo
 * (`contrato-particular-servicos`), com `signatarios: []` e
 * `responsavelRg: ''` sempre vazios — limitação documentada no cabeçalho
 * anterior deste arquivo. Os outros 8 modelos da categoria "contrato" já
 * tinham mapper pronto no backend (`context-builder/mappers/`), mas
 * nenhuma tela os expunha. Mudanças desta entrega:
 *
 *   1. Seletor de modelo dirigido pelo Registry — quando a origem é
 *      "Contrato", a Etapa 1 passa a listar os modelos publicados com
 *      `categoria = 'contrato'` (via `useSdpTemplateRegistry`, mesmo padrão
 *      já usado por `ContratoViewModal.jsx`/`abrirSeletorModelo`), em vez do
 *      único `codigoSdp` fixo de antes. Qualquer modelo novo publicado no
 *      futuro aparece aqui automaticamente, sem alteração de código. A
 *      resolução do mapper também passou a ser dinâmica, via `obterMapper`
 *      (dispatch estático já usado por `ContratoViewModal.jsx` — troca a
 *      importação dinâmica por modelo fixo que existia antes só para
 *      Contrato; Proposta continua com importação dinâmica de 1 único
 *      mapper, sem mudança).
 *   2. Etapa "Detalhes" dinâmica por modelo — `CAMPOS_EXTRAS_POR_CODIGO`
 *      abaixo é uma tabela declarativa (código do template → campos extras
 *      exigidos pelo mapper, com tipo de input) que decide o que aparece.
 *      Nenhum dado é inventado: cada campo veio de ler o `exigirExtras(...)`
 *      real de cada mapper (`context-builder/mappers/*.js`).
 *   3. `signatarios` — a lista de assinantes (Contratante + slot `empresa`
 *      + Testemunha 1 + Testemunha 2) que antes só existia hardcoded e não
 *      exportada dentro de `ContratoViewModal.jsx` virou o helper
 *      compartilhado `lib/documentos-sdp/signatariosPadrao.js`
 *      (`construirSignatariosPadrao`), usado tanto por `ContratoViewModal`
 *      (refatoração, mesmo comportamento) quanto por este Wizard, para os 9
 *      modelos da categoria "contrato" — nenhum dos 8 novos mappers define
 *      uma convenção de papéis diferente (todos só repassam
 *      `extras.signatarios` adiante). O nome da Testemunha 2 agora é
 *      editável no formulário (antes ficava fixo e invisível).
 *   4. "Aditivo Contratual" tem tratamento especial: em vez de um campo de
 *      texto livre, o usuário escolhe um Aditivo já cadastrado (coleção
 *      `aditivos`, criada pelo botão "Criar Aditivo" do Contrato) e o
 *      `alteracoesDescricao` exigido pelo mapper vem do campo `alteracoes`
 *      desse registro — decisão tomada para nunca duplicar/divergir do
 *      texto do Aditivo real já salvo no sistema. Este Wizard NUNCA cria,
 *      edita nem avança o ciclo de vida de um Aditivo — só lê um já
 *      existente para gerar o documento.
 *   5. `responsavelRg` deixou de ficar sempre em branco — é campo de texto
 *      manual agora (usado por Contrato, Procuração e Termo de
 *      Responsabilidade).
 *   6. Proposta (2026-07-24): fluxo intocado nesta entrega original — 1
 *      único modelo fixo (`proposta-comercial`).
 *
 * ── EPIC-021-B, expansão para os 8 modelos da categoria "proposta"
 * (2026-08-30, achado real do PO: "em Novo, não aparece todos os modelos
 * publicados que podemos gerar") ───────────────────────────────────────────
 * Mesmo problema que a origem "Contrato" já tinha antes do EPIC-021: a
 * origem "Proposta" ficava fixa em `proposta-comercial`, mas o Registry já
 * tinha 8 modelos publicados na categoria `proposta` (Carta de
 * Apresentação, Carta de Negociação, Comparativo de Planos, Escopo de
 * Atendimento, Estudo Comercial, Orçamento Simplificado, Proposta
 * Comercial, Simulação Financeira) — os outros 7 nunca apareciam neste
 * Wizard. Mesma solução do item 1: seletor de modelo dirigido pelo Registry
 * (`modelosProposta`, filtro `categoria === 'proposta'`), resolução de
 * mapper dinâmica via `obterMapper` (os 8 mappers já existiam prontos em
 * `context-builder/mappers/` — nenhum mapper novo criado aqui).
 *
 *   - `CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO` — mesma tabela declarativa do
 *     item 2, uma entrada por modelo, lida do `exigirExtras(...)` real de
 *     cada mapper. `comparativo-planos` não aparece (mapper sem `extras`
 *     nenhum, 100% derivável do domínio); `proposta-comercial` também não
 *     aparece — mantém o caminho próprio e intocado (só
 *     `representanteEmpresa`, em branco, paridade com
 *     `PropostaViewModal.jsx`).
 *   - `signatarios` — 4 dos 8 mappers exigem (`carta-apresentacao`,
 *     `carta-negociacao`, `escopo-atendimento`, `simulacao-financeira`),
 *     mas nenhum é um documento testemunhado (sem Testemunha 1/2, diferente
 *     de Contrato) — a convenção real desses 4 é "cliente + representante
 *     da empresa", a MESMA já usada pelo próprio `proposta-comercial`
 *     internamente (`montarSignatariosProposta`, fallback de
 *     compatibilidade da árvore pré-187) — reaproveitada aqui como `extras`
 *     função (mesmo padrão de `contratoRaw.responsavel_financeiro.nome` do
 *     item 1), nunca uma convenção nova inventada. Os outros 4 modelos
 *     (`comparativo-planos`, `estudo-comercial`, `orcamento-simplificado`,
 *     `proposta-comercial`) não têm bloco de assinatura na árvore
 *     publicada — não recebem `signatarios`.
 *
 * ── "Documento em Branco" (2026-07-24, decisão do usuário) ────────────────
 * Terceira origem: "Em branco (preenchimento manual)". Emite QUALQUER modelo
 * publicado no Registry (todas as categorias) com o MESMO layout premium da
 * geração automática (mesma árvore, DDS, Placeholder Engine e Render
 * Engine — nenhum fluxo paralelo), diferindo apenas por os campos de
 * preenchimento saírem vazios, para preenchimento à mão após a impressão.
 * Como funciona:
 *   - Sem vínculo de origem (nenhum contratoId/propostaId/pacienteId) —
 *     `documentGenerationService` aceita isso apenas com o flag explícito
 *     `emBranco: true`, que desce até o Placeholder Engine como
 *     `modoEmBranco` (campos `obrigatorio` vazios deixam de abortar a
 *     geração — ver `validar()` em `lib/sdp/engine/placeholder/index.js`).
 *   - A Etapa "Detalhes" reutiliza o Form Renderer genérico oficial
 *     (`FormularioContextoAutomatico`, o mesmo do Document Studio e do
 *     seletor de Modelo Jurídico do Contrato) com TODOS os campos
 *     OPCIONAIS — o usuário pode pré-preencher o que quiser; o que ficar
 *     vazio sai em branco no documento.
 *   - Os extras exigidos pelo mapper do modelo são satisfeitos com valores
 *     vazios TIPADOS a partir do CATALOGO do template
 *     (`obterCatalogoPorCodigo`): `''` para escalares, `[]` para listas —
 *     nunca um `''` onde o Placeholder Engine espera array
 *     (`ERR_PLACEHOLDER_NAO_ARRAY`). `signatarios`, quando o modelo tem
 *     bloco de assinatura, usa `construirSignatariosPadrao` — as linhas de
 *     assinatura saem impressas normalmente, para assinar à mão.
 *
 * ── Sem preview de HTML ───────────────────────────────────────────────────
 * Este Wizard não tenta reproduzir um preview fiel do documento final antes
 * da geração (mesmo motivo já registrado no cabeçalho de
 * `documentGenerationService.js`, AUD-005). A etapa de confirmação mostra
 * um resumo textual (origem, registro, modelo, campos preenchidos), não o
 * conteúdo renderizado.
 */

const ORIGEM = { CONTRATO: 'contrato', PROPOSTA: 'proposta', PROFISSIONAL: 'profissional', PACIENTE: 'paciente', FINANCEIRO: 'financeiro', EM_BRANCO: 'em_branco' };

// Papéis autorizados a gerar documentos vinculados a um Profissional
// (FASE 1, SDP-PO-013 2026-08-31) — reaproveita a MESMA composição de
// papéis já usada pela consolidação do módulo Anexos para conteúdo
// vinculado a cuidadora (`ROUTE_ROLES['/documentos-central/anexos']`,
// migration 166: admin/coordenacao/rh podem sempre ver; financeiro/
// comercial/enfermagem são excluídos quando o vínculo é com uma
// cuidadora). Gerar um documento de RH sobre uma profissional é a MESMA
// natureza de acessar o anexo dela — nunca ampliamos o acesso de
// Comercial/Financeiro/Enfermagem a este domínio só porque o Wizard
// passou a listar profissionais. Gate só de UI/UX (esconde a opção antes
// de o usuário preencher o formulário todo); a autorização real é
// aplicada em `documentGenerationService.js` e nas regras do PocketBase —
// ver relatório da Fase 1.
const PAPEIS_AUTORIZADOS_ORIGEM_PROFISSIONAL = ROUTE_ROLES['/documentos-central/anexos'] || ['admin', 'coordenacao', 'rh'];

// Papéis autorizados a gerar documentos vinculados a um Paciente (FASE 2,
// SDP-PO-013 2026-08-31) — mesma composição já usada pelo módulo
// assistencial existente (`ROUTE_ROLES['/plano-assistencial']` ===
// `ROUTE_ROLES['/eventos-assistenciais']`, migration original desses
// módulos: admin/coordenacao/enfermagem). Gate só de UI/UX (mesmo
// comentário de `PAPEIS_AUTORIZADOS_ORIGEM_PROFISSIONAL` acima) — a
// autorização REAL vive em `documentGenerationService.js`
// (`PAPEIS_AUTORIZADOS_GERACAO_PACIENTE`) e nas regras do PocketBase.
const PAPEIS_AUTORIZADOS_ORIGEM_PACIENTE = ROUTE_ROLES['/plano-assistencial'] || ['admin', 'coordenacao', 'enfermagem'];

// Papéis autorizados a gerar documentos vinculados a Financeiro (FASE 3,
// SDP-PO-013 2026-08-31) — mesma composição já usada pelas telas reais do
// módulo (`ROUTE_ROLES['/recebimentos']` === `ROUTE_ROLES['/pagamentos']`:
// admin/financeiro/coordenacao). Gate só de UI/UX (mesmo comentário de
// `PAPEIS_AUTORIZADOS_ORIGEM_PROFISSIONAL` acima) — a autorização REAL vive
// em `documentGenerationService.js` (`PAPEIS_AUTORIZADOS_GERACAO_FINANCEIRO`)
// e nas regras do PocketBase.
const PAPEIS_AUTORIZADOS_ORIGEM_FINANCEIRO = ROUTE_ROLES['/recebimentos'] || ['admin', 'financeiro', 'coordenacao'];

// FASE 3 — o "Registro" de cada um dos 7 modelos Financeiro implementados
// vem de uma coleção DIFERENTE (nunca uma regra única "Financeiro → X" —
// a Matriz Central é a fonte única de verdade por modelo, ver
// `regrasCompatibilidade` de cada um em `matriz-geracao.js`). Estes 3 Sets
// só decidem qual LISTA a UI carrega — a decisão de negócio (fato gerador)
// já está documentada na Matriz.
const MODELOS_FINANCEIRO_REGISTRO_RECEBIMENTO = new Set(['demonstrativo-financeiro', 'cobranca', 'prestacao-contas']);
const MODELOS_FINANCEIRO_REGISTRO_PAGAMENTO = new Set(['recibo-pagamento-prestador']);
const MODELOS_FINANCEIRO_REGISTRO_CONTRATO = new Set(['nota-debito', 'fatura-servicos', 'recibo-pagamento']);

const MESES_PT_BR = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

/**
 * Converte o formato REAL armazenado em recebimentos_clientes/
 * pagamentos_cuidadoras/historico_pagamentos (`mes`, formato "MM/AAAA" —
 * ver `lib/competenciaGeracaoFinanceira/index.js`, `_mesLegado`) para o
 * rótulo por extenso usado nos documentos financeiros ("Julho/2026",
 * mesma convenção das fixtures reais dos templates — ver `migracao-b13/
 * recibo/*\/contexto.js`).
 */
function formatarMesAnoExtenso(mesLegado) {
  const m = /^(\d{2})\/(\d{4})$/.exec(String(mesLegado || '').trim());
  if (!m) return String(mesLegado || '');
  const idx = Number(m[1]) - 1;
  return idx >= 0 && idx < 12 ? `${MESES_PT_BR[idx]}/${m[2]}` : String(mesLegado);
}

/**
 * Checkbox "( ) Pago ( ) Parcial ( ) Em aberto ( ) Vencido" (formato real
 * exigido pela árvore publicada de `demonstrativo-financeiro`, ver
 * `migracao-b13/recibo/demonstrativo-financeiro/contexto.js`) a partir do
 * `status` REAL de um recebimento (`recebimentos_clientes.status`:
 * pendente/parcial/recebido) — nunca um texto livre inventado.
 */
function formatarSituacaoRecebimento(recebimento) {
  const opcoes = ['Pago', 'Parcial', 'Em aberto', 'Vencido'];
  let selecionada;
  if (recebimento?.status === 'recebido') selecionada = 'Pago';
  else if (recebimento?.status === 'parcial') selecionada = 'Parcial';
  else {
    const vencimento = recebimento?.data_vencimento ? new Date(recebimento.data_vencimento) : null;
    selecionada = vencimento && !isNaN(vencimento.getTime()) && vencimento.getTime() < Date.now() ? 'Vencido' : 'Em aberto';
  }
  return opcoes.map((op) => `(${op === selecionada ? 'X' : ' '}) ${op}`).join(' ');
}

/** Rótulo do campo "Registro" na Etapa Origem — varia por modelo (ver os 3 Sets acima). */
function rotuloCampoRegistroFinanceiro(codigo) {
  if (MODELOS_FINANCEIRO_REGISTRO_RECEBIMENTO.has(codigo)) return 'Recebimento';
  if (MODELOS_FINANCEIRO_REGISTRO_PAGAMENTO.has(codigo)) return 'Pagamento';
  return 'Contrato';
}

/** Rótulo de cada opção do Select "Registro" — varia por tipo de registro. */
function rotuloOpcaoRegistroFinanceiro(codigo, r) {
  if (MODELOS_FINANCEIRO_REGISTRO_RECEBIMENTO.has(codigo)) {
    const nomePaciente = r.expand?.paciente_id?.nome || r.id.slice(0, 8);
    return `${nomePaciente} — ${formatarMesAnoExtenso(r.mes)} (${r.status})`;
  }
  if (MODELOS_FINANCEIRO_REGISTRO_PAGAMENTO.has(codigo)) {
    const nomeProfissional = r.expand?.cuidadora_id?.nome || r.id.slice(0, 8);
    return `${nomeProfissional} — ${formatarMesAnoExtenso(r.mes)} — ${formatCurrency(r.valor_pagamento)}`;
  }
  return r.numero ? `Nº ${r.numero}` : r.id.slice(0, 8);
}

// Rótulos das categorias do Registry — exibidos no seletor de modelo do
// modo "Em branco" (todas as categorias aparecem juntas; o rótulo evita
// ambiguidade entre modelos de nomes parecidos).
const CATEGORIA_LABEL = {
  contrato: 'Contrato',
  declaracao: 'Declaração',
  outro: 'Operacional',
  plano_assistencial: 'Assistencial',
  proposta: 'Proposta',
  recibo: 'Financeiro',
};

// "Proposta Comercial" mantém o caminho original e intocado (item 6/EPIC-021-B
// do cabeçalho) — único dos 8 modelos de "proposta" que constrói os próprios
// `signatarios` internamente e não passa por `CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO`.
const CODIGO_PROPOSTA_COMERCIAL = 'proposta-comercial';

// SDP-PO-014B (2026-08-31) — os 2 modelos Premium de Proposta (publicados,
// sourceType=proposta na Matriz Central, disponibilidade agora
// IMPLEMENTADO). Mesmo princípio de isolamento de CODIGO_PROPOSTA_COMERCIAL
// acima, só que para o pipeline NOVO: NUNCA passam por `obterMapper`/
// `CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO`/`documentGenerationService` — ver o
// branch dedicado em `handleSubmit`. A modalidade (Completa/Simplificada) é
// 1:1 com o código escolhido na Etapa "Tipo de Documento" — não existe um
// segundo seletor de modalidade no Wizard, diferente de `PropostaViewModal.jsx`
// (lá a Proposta já está aberta e a modalidade é do documento avulso "Gerar
// PDF/Word"; aqui a origem é o próprio Gerador de Documentos, e o modelo
// escolhido já É a modalidade).
const CODIGO_PROPOSTA_COMPLETA_PREMIUM = 'proposta-completa-premium';
const CODIGO_PROPOSTA_SIMPLIFICADA_PREMIUM = 'proposta-simplificada-premium';
const CODIGOS_PROPOSTA_PREMIUM = new Set([CODIGO_PROPOSTA_COMPLETA_PREMIUM, CODIGO_PROPOSTA_SIMPLIFICADA_PREMIUM]);

const CODIGO_ADITIVO_CONTRATUAL = 'aditivo-contratual';
const CODIGO_CONTRATO_PARTICULAR = 'contrato-particular-servicos';

// Tipos de input suportados na Etapa "Detalhes" — sem lógica de negócio,
// só decide qual componente de formulário renderizar.
const CAMPO_TEXTO = 'texto';
const CAMPO_DATA = 'data';
const CAMPO_MOEDA = 'moeda';
const CAMPO_NUMERO = 'numero';
// FASE 1 (origem Profissional) — os mappers de Profissional têm vários
// campos de texto corrido (ex.: `conteudo`, `motivo`, `pontosFortes`), bem
// diferentes dos rótulos curtos (RG, dia de vencimento) da Etapa
// "Detalhes" de Contrato/Proposta. `CAMPO_TEXTO` (um `<Input>` de 1 linha)
// não é adequado para eles — renderizado como `<Textarea>`.
const CAMPO_TEXTO_LONGO = 'texto_longo';

// Campos extras exigidos por cada modelo da categoria "contrato" — lidos
// direto do `exigirExtras(...)` de cada mapper em `context-builder/mappers/`.
// `aditivo-contratual` não aparece aqui: tratado à parte (vínculo com um
// Aditivo já cadastrado, ver item 4 do cabeçalho).
const CAMPOS_EXTRAS_POR_CODIGO = {
  [CODIGO_CONTRATO_PARTICULAR]: [
    { chave: 'responsavelRg', label: 'RG do Responsável', tipo: CAMPO_TEXTO },
  ],
  'distrato-contratual': [
    { chave: 'dataEncerramento', label: 'Data de Encerramento', tipo: CAMPO_DATA },
  ],
  'procuracao': [
    { chave: 'outorganteRg', label: 'RG do Outorgante', tipo: CAMPO_TEXTO },
    { chave: 'outorganteEndereco', label: 'Endereço do Outorgante', tipo: CAMPO_TEXTO },
  ],
  'reajuste-contratual': [
    { chave: 'valorMensalNovo', label: 'Novo Valor Mensal (R$)', tipo: CAMPO_MOEDA },
    { chave: 'diaVencimento', label: 'Dia de Vencimento', tipo: CAMPO_NUMERO },
  ],
  'renovacao-contratual': [
    { chave: 'valorMensal', label: 'Valor Mensal (R$)', tipo: CAMPO_MOEDA },
    { chave: 'diaVencimento', label: 'Dia de Vencimento', tipo: CAMPO_NUMERO },
    { chave: 'formaCobranca', label: 'Forma de Cobrança', tipo: CAMPO_TEXTO },
  ],
  'retorno-contratual': [
    { chave: 'dataRetorno', label: 'Data de Retorno', tipo: CAMPO_DATA },
  ],
  'suspensao-atendimento': [
    { chave: 'dataSuspensao', label: 'Data da Suspensão', tipo: CAMPO_DATA },
    { chave: 'motivo', label: 'Motivo', tipo: CAMPO_TEXTO },
    { chave: 'duracaoPrevista', label: 'Duração Prevista', tipo: CAMPO_TEXTO },
    { chave: 'dataRetornoEstimada', label: 'Data de Retorno Estimada', tipo: CAMPO_DATA },
  ],
  'termo-responsabilidade': [
    { chave: 'responsavelRg', label: 'RG do Responsável', tipo: CAMPO_TEXTO },
  ],
};

// Campos extras exigidos por cada modelo da categoria "proposta" — mesmo
// princípio de `CAMPOS_EXTRAS_POR_CODIGO` (lido direto do `exigirExtras(...)`
// real de cada mapper). `comparativo-planos` não aparece (mapper sem
// `extras`) e `proposta-comercial` também não (caminho próprio, ver
// `CODIGO_PROPOSTA_COMERCIAL`) — ambos tratados à parte em `handleSubmit`.
const CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO = {
  'carta-apresentacao': [
    { chave: 'telefoneContato', label: 'Telefone de Contato', tipo: CAMPO_TEXTO },
    { chave: 'emailContato', label: 'E-mail de Contato', tipo: CAMPO_TEXTO },
    { chave: 'siteContato', label: 'Site', tipo: CAMPO_TEXTO },
  ],
  'carta-negociacao': [
    { chave: 'formaCobranca', label: 'Forma de Cobrança', tipo: CAMPO_TEXTO },
    { chave: 'diaVencimento', label: 'Dia de Vencimento', tipo: CAMPO_NUMERO },
  ],
  'escopo-atendimento': [
    { chave: 'enfermeiroNome', label: 'Nome do Enfermeiro Responsável', tipo: CAMPO_TEXTO },
  ],
  'estudo-comercial': [
    { chave: 'pacienteIdade', label: 'Idade do Paciente', tipo: CAMPO_NUMERO },
    { chave: 'pacientePlanoSaude', label: 'Plano de Saúde do Paciente', tipo: CAMPO_TEXTO },
    { chave: 'modalidadeRecomendada', label: 'Modalidade Recomendada', tipo: CAMPO_TEXTO },
    { chave: 'valorDiario', label: 'Valor Diário (R$)', tipo: CAMPO_MOEDA },
    { chave: 'enfermeiroNome', label: 'Nome do Enfermeiro Responsável', tipo: CAMPO_TEXTO },
    { chave: 'enfermeiroCoren', label: 'COREN do Enfermeiro', tipo: CAMPO_TEXTO },
    { chave: 'elaboradoPor', label: 'Elaborado por', tipo: CAMPO_TEXTO },
    { chave: 'telefoneContato', label: 'Telefone de Contato', tipo: CAMPO_TEXTO },
  ],
  'orcamento-simplificado': [
    { chave: 'validade', label: 'Validade', tipo: CAMPO_DATA },
    { chave: 'valorDiario', label: 'Valor Diário (R$)', tipo: CAMPO_MOEDA },
    { chave: 'telefoneContato', label: 'Telefone de Contato', tipo: CAMPO_TEXTO },
  ],
  'simulacao-financeira': [
    { chave: 'valorDiario', label: 'Valor Diário (R$)', tipo: CAMPO_MOEDA },
  ],
};

// Modelos de "proposta" cujo mapper exige `signatarios` (ver item
// EPIC-021-B do cabeçalho) — nenhum é documento testemunhado; a convenção
// real é "cliente + representante da empresa", mesma de `proposta-comercial`.
const CODIGOS_PROPOSTA_COM_SIGNATARIOS = new Set([
  'carta-apresentacao', 'carta-negociacao', 'escopo-atendimento', 'simulacao-financeira',
]);

// ── FASE 1 — origem Profissional (SDP-PO-013, 2026-08-31) ─────────────────
//
// Diferente de `CAMPOS_EXTRAS_POR_CODIGO`/`CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO`
// acima (uma tabela completa por modelo, repetindo campo+rótulo+tipo), o
// CONJUNTO de campos manuais de cada um dos 8 modelos de Profissional vem
// exclusivamente da Matriz Central (`obterModeloPorCodigo(codigo).
// requiredFields`, já corrigido nesta Fase para conter só os campos
// REALMENTE manuais — ver o relatório da Fase 1 para a lista completa do
// que passou a ser automático: profissionalNome/Cpf vêm do Context
// Builder, empresaNomeFantasia/RazaoSocial/Cnpj vêm da marca da
// organização, signatarios é montado por `montarSignatariosProfissional`).
// Este componente NUNCA relista os campos por modelo — só traduz cada
// CHAVE de campo (compartilhada entre vários modelos) em rótulo + tipo de
// input, e resolve os campos-lista (Table real na árvore publicada) à
// parte, com `EditorListaObjetos`.
const METADADOS_CAMPO_PROFISSIONAL = {
  dataEmissao: { label: 'Data de Emissão', tipo: CAMPO_DATA },
  profissionalFuncao: { label: 'Função do Profissional', tipo: CAMPO_TEXTO },
  finalidade: { label: 'Finalidade', tipo: CAMPO_TEXTO },
  cidade: { label: 'Cidade', tipo: CAMPO_TEXTO },
  motivo: { label: 'Motivo', tipo: CAMPO_TEXTO_LONGO },
  // Placeholder `{{advertencia.datasOcorrencia}}` é um `Paragraph` de texto
  // corrido na árvore publicada — NÃO é uma lista/tabela (conferido direto
  // na árvore real do template; corrigido na Matriz Central nesta Fase).
  datasOcorrencia: { label: 'Datas das Ocorrências', tipo: CAMPO_TEXTO_LONGO, hint: 'Descreva as datas/ocorrências em texto corrido.' },
  baseLegal: { label: 'Base Legal', tipo: CAMPO_TEXTO },
  periodoDias: { label: 'Período (dias)', tipo: CAMPO_NUMERO },
  condicaoRetorno: { label: 'Condição para Retorno', tipo: CAMPO_TEXTO },
  assunto: { label: 'Assunto', tipo: CAMPO_TEXTO },
  conteudo: { label: 'Conteúdo', tipo: CAMPO_TEXTO_LONGO },
  acaoNecessaria: { label: 'Ação Necessária', tipo: CAMPO_TEXTO },
  prazoConfirmacao: { label: 'Prazo para Confirmação', tipo: CAMPO_TEXTO },
  telefoneContato: { label: 'Telefone de Contato', tipo: CAMPO_TEXTO },
  periodoAvaliado: { label: 'Período Avaliado', tipo: CAMPO_TEXTO },
  avaliadoPor: { label: 'Avaliado por', tipo: CAMPO_TEXTO },
  cargoAvaliador: { label: 'Cargo do Avaliador', tipo: CAMPO_TEXTO },
  mediaGeral: { label: 'Média Geral', tipo: CAMPO_NUMERO },
  // Mesmo caso de `datasOcorrencia`: `Paragraph` de texto corrido na árvore
  // real, não uma lista — só `criterios` é Table de fato (ver abaixo).
  pontosFortes: { label: 'Pontos Fortes', tipo: CAMPO_TEXTO_LONGO },
  pontosMelhoria: { label: 'Pontos de Melhoria', tipo: CAMPO_TEXTO_LONGO },
  recomendacao: { label: 'Recomendação', tipo: CAMPO_TEXTO_LONGO },
};

// Campos que são LISTA de objetos estruturados de verdade (uma Table real
// na árvore publicada) — hoje só `criterios` (Avaliação do Profissional:
// colunas criterio/nota/observacoes, conferidas direto na árvore
// publicada do template). Renderizados com `EditorListaObjetos`, nunca
// como `<Textarea>` de JSON (comando explícito da Fase 1).
const CAMPOS_LISTA_PROFISSIONAL = {
  criterios: {
    label: 'Critérios de Avaliação',
    colunas: [
      { chave: 'criterio', label: 'Critério', tipo: 'texto' },
      { chave: 'nota', label: 'Nota', tipo: 'numero' },
      { chave: 'observacoes', label: 'Observações', tipo: 'texto' },
    ],
  },
};

// ── FASE 2 — origem Paciente (SDP-PO-013, 2026-08-31) ──────────────────────
//
// Mesmo princípio de `METADADOS_CAMPO_PROFISSIONAL`/`CAMPOS_LISTA_PROFISSIONAL`
// acima: o CONJUNTO de campos manuais de cada um dos 16 modelos vem
// exclusivamente da Matriz Central (`obterModeloPorCodigo(codigo).
// requiredFields`/`optionalFields`/`listFields`) — nunca relistado aqui.
// Diferença real em relação a Profissional: `CAMPOS_LISTA_PACIENTE` é
// keyed por `codigo → chave`, não só por `chave` — a verificação campo a
// campo desta Fase (leitura de todos os 16 template.js, não só dos
// mappers) encontrou colisões reais de nome com colunas DIFERENTES por
// modelo (`sinaisVitais`, `estadoGeral`, `orientacoesFamilia`,
// `providencias` — mesma chave, um modelo tem Table real, outro tem
// `Field`/`Paragraph` de texto simples). Resolver só por `chave` teria
// renderizado a tabela errada (ou uma tabela onde deveria haver texto) em
// pelo menos 4 dos 16 modelos.
const METADADOS_CAMPO_PACIENTE = {
  dataEmissao: { label: 'Data de Emissão', tipo: CAMPO_DATA },
  dataOcorrencia: { label: 'Data da Ocorrência', tipo: CAMPO_DATA },
  dataAvaliacao: { label: 'Data da Avaliação', tipo: CAMPO_DATA },
  dataAlta: { label: 'Data da Alta', tipo: CAMPO_DATA },
  dataHoraVisita: { label: 'Data/Hora da Visita', tipo: CAMPO_DATA },
  dataHoraCobertura: { label: 'Data/Hora da Cobertura', tipo: CAMPO_DATA },
  dataHoraEmissao: { label: 'Data/Hora de Emissão', tipo: CAMPO_DATA },
  proximaAvaliacaoData: { label: 'Data da Próxima Avaliação', tipo: CAMPO_DATA },
  proximaVisitaData: { label: 'Data da Próxima Visita', tipo: CAMPO_DATA },
  // `contratoDataInicio` é `Field.obrigatorio=true` na árvore de
  // checklist-implantacao; o mapper prefere `contrato.vigencia_inicio`
  // quando o contrato é resolvido — este campo manual é o fallback/edição
  // (ver `MODELOS_COM_CONTRATO_RELACIONADO` e `handleSubmit`), nunca
  // ignorado mesmo quando o contrato já preencheu.
  contratoDataInicio: { label: 'Data de Início do Contrato', tipo: CAMPO_DATA },
  dataHora: { label: 'Data/Hora', tipo: CAMPO_DATA },

  horarioEntrada: { label: 'Horário de Entrada', tipo: CAMPO_TEXTO },
  horarioSaida: { label: 'Horário de Saída', tipo: CAMPO_TEXTO },
  horarioOcorrencia: { label: 'Horário da Ocorrência', tipo: CAMPO_TEXTO },
  horarioRegistro: { label: 'Horário do Registro', tipo: CAMPO_TEXTO },

  cuidadorPresente: { label: 'Cuidador Presente', tipo: CAMPO_TEXTO },
  notificadoPor: { label: 'Notificado por', tipo: CAMPO_TEXTO },
  motivoReinternacao: { label: 'Motivo da Reinternação', tipo: CAMPO_TEXTO_LONGO },
  sinaisSintomas: { label: 'Sinais e Sintomas', tipo: CAMPO_TEXTO_LONGO },
  // `providencias` é lista real (Table) em comunicado-reinternacao — só
  // usada como campo escalar aqui quando o modelo é registro-ocorrencia
  // (CAMPOS_LISTA_PACIENTE não tem entrada 'providencias' para esse
  // código, então o Wizard cai neste metadado escalar).
  providencias: { label: 'Providências', tipo: CAMPO_TEXTO_LONGO },
  hospitalNome: { label: 'Nome do Hospital', tipo: CAMPO_TEXTO },
  hospitalEndereco: { label: 'Endereço do Hospital', tipo: CAMPO_TEXTO },
  hospitalContato: { label: 'Contato do Hospital', tipo: CAMPO_TEXTO },
  hospitalMedicoResponsavel: { label: 'Médico Responsável no Hospital', tipo: CAMPO_TEXTO },
  observacoesAdicionais: { label: 'Observações Adicionais', tipo: CAMPO_TEXTO_LONGO },

  periodo: { label: 'Período', tipo: CAMPO_TEXTO },
  enfermeiroNome: { label: 'Nome do Enfermeiro(a) Responsável', tipo: CAMPO_TEXTO },
  enfermeiroCoren: { label: 'COREN do Enfermeiro(a)', tipo: CAMPO_TEXTO },
  evolucaoClinica: { label: 'Evolução Clínica', tipo: CAMPO_TEXTO_LONGO },
  // Paragraph de texto corrido em relatorio-mensal-acompanhamento e
  // avaliacao-enfermagem (nunca Table, achado 2 da Fase 2 — ver cabeçalho
  // da Matriz Central).
  intercorrencias: { label: 'Intercorrências', tipo: CAMPO_TEXTO_LONGO },
  avaliacaoEnfermagem: { label: 'Avaliação de Enfermagem', tipo: CAMPO_TEXTO_LONGO },
  recomendacoes: { label: 'Recomendações', tipo: CAMPO_TEXTO_LONGO },

  condutaOrientacoes: { label: 'Conduta / Orientações', tipo: CAMPO_TEXTO_LONGO },
  descricaoDetalhada: { label: 'Descrição Detalhada', tipo: CAMPO_TEXTO_LONGO },
  condutaImediata: { label: 'Conduta Imediata', tipo: CAMPO_TEXTO_LONGO },
  avaliacaoEnfermeiro: { label: 'Avaliação do Enfermeiro', tipo: CAMPO_TEXTO_LONGO },

  duracaoAtendimento: { label: 'Duração do Atendimento', tipo: CAMPO_TEXTO },
  motivoAlta: { label: 'Motivo da Alta', tipo: CAMPO_TEXTO_LONGO },
  estadoAdmissao: { label: 'Estado na Admissão', tipo: CAMPO_TEXTO_LONGO },
  principaisIntercorrencias: { label: 'Principais Intercorrências', tipo: CAMPO_TEXTO_LONGO },
  estadoAlta: { label: 'Estado na Alta', tipo: CAMPO_TEXTO_LONGO },
  orientacoesResponsavel: { label: 'Orientações ao Responsável', tipo: CAMPO_TEXTO_LONGO },
  encaminhamentoEspecialidade: { label: 'Encaminhamento — Especialidade', tipo: CAMPO_TEXTO },
  encaminhamentoExames: { label: 'Encaminhamento — Exames', tipo: CAMPO_TEXTO },

  pressaoArterial: { label: 'Pressão Arterial', tipo: CAMPO_TEXTO },
  frequenciaCardiaca: { label: 'Frequência Cardíaca', tipo: CAMPO_TEXTO },
  frequenciaRespiratoria: { label: 'Frequência Respiratória', tipo: CAMPO_TEXTO },
  temperatura: { label: 'Temperatura', tipo: CAMPO_TEXTO },
  saturacaoO2: { label: 'Saturação de O2', tipo: CAMPO_TEXTO },
  glicemia: { label: 'Glicemia', tipo: CAMPO_TEXTO },
  // `estadoGeral` é lista real (Table) em avaliacao-enfermagem — só usada
  // como campo escalar aqui em evolucao-enfermagem/plano-assistencial (sem
  // entrada em CAMPOS_LISTA_PACIENTE para esses códigos).
  estadoGeral: { label: 'Estado Geral', tipo: CAMPO_TEXTO_LONGO },
  alimentacaoHidratacao: { label: 'Alimentação e Hidratação', tipo: CAMPO_TEXTO_LONGO },
  eliminacoes: { label: 'Eliminações', tipo: CAMPO_TEXTO },
  mobilidadePosicionamento: { label: 'Mobilidade e Posicionamento', tipo: CAMPO_TEXTO_LONGO },
  medicacao: { label: 'Medicação', tipo: CAMPO_TEXTO_LONGO },
  // `orientacoesFamilia` é lista real (Table) em checklist-implantacao — só
  // usada como campo escalar aqui em evolucao-enfermagem (sem entrada em
  // CAMPOS_LISTA_PACIENTE para esse código).
  orientacoesFamilia: { label: 'Orientações à Família', tipo: CAMPO_TEXTO_LONGO },
  planoProximoPeriodo: { label: 'Plano para o Próximo Período', tipo: CAMPO_TEXTO_LONGO },

  dietaPrescricao: { label: 'Dieta Prescrita', tipo: CAMPO_TEXTO_LONGO },
  restricoesAlimentares: { label: 'Restrições Alimentares', tipo: CAMPO_TEXTO_LONGO },
  fisioterapia: { label: 'Fisioterapia', tipo: CAMPO_TEXTO_LONGO },
  estimulacaoCognitiva: { label: 'Estimulação Cognitiva', tipo: CAMPO_TEXTO_LONGO },
  alergias: { label: 'Alergias', tipo: CAMPO_TEXTO_LONGO },
  contraindicacoes: { label: 'Contraindicações', tipo: CAMPO_TEXTO_LONGO },
  sinaisAlertaSamu: { label: 'Sinais de Alerta (acionar SAMU)', tipo: CAMPO_TEXTO_LONGO },

  diagnosticosAssociados: { label: 'Diagnósticos Associados', tipo: CAMPO_TEXTO_LONGO },
  medicamentosEmUso: { label: 'Medicamentos em Uso', tipo: CAMPO_TEXTO_LONGO },
  internacoesAnteriores: { label: 'Internações Anteriores', tipo: CAMPO_TEXTO_LONGO },
  cirurgias: { label: 'Cirurgias', tipo: CAMPO_TEXTO_LONGO },
  adaptacoesNecessarias: { label: 'Adaptações Necessárias', tipo: CAMPO_TEXTO_LONGO },
  parecerEnfermagem: { label: 'Parecer de Enfermagem', tipo: CAMPO_TEXTO_LONGO },

  peso: { label: 'Peso', tipo: CAMPO_TEXTO },
  nivelConsciencia: { label: 'Nível de Consciência', tipo: CAMPO_TEXTO },
  condutasOrientacoes: { label: 'Condutas / Orientações', tipo: CAMPO_TEXTO_LONGO },

  diagnosticosSecundarios: { label: 'Diagnósticos Secundários', tipo: CAMPO_TEXTO_LONGO },
  grauDependencia: { label: 'Grau de Dependência', tipo: CAMPO_TEXTO },
  medicoResponsavel: { label: 'Médico Responsável', tipo: CAMPO_TEXTO },
  contatoMedico: { label: 'Contato do Médico', tipo: CAMPO_TEXTO },
  cuidadorTitular: { label: 'Cuidador Titular', tipo: CAMPO_TEXTO },

  assunto: { label: 'Assunto', tipo: CAMPO_TEXTO },
  conteudo: { label: 'Conteúdo', tipo: CAMPO_TEXTO_LONGO },
  acoesFamilia: { label: 'Ações da Família', tipo: CAMPO_TEXTO_LONGO },
  prazoResposta: { label: 'Prazo para Resposta', tipo: CAMPO_TEXTO },
  telefoneContato: { label: 'Telefone de Contato', tipo: CAMPO_TEXTO },

  numero: { label: 'Número', tipo: CAMPO_TEXTO },
  registradoPor: { label: 'Registrado por', tipo: CAMPO_TEXTO },
  tipoOcorrencia: { label: 'Tipo de Ocorrência', tipo: CAMPO_TEXTO },
  descricao: { label: 'Descrição', tipo: CAMPO_TEXTO_LONGO },
  encaminhamento: { label: 'Encaminhamento', tipo: CAMPO_TEXTO_LONGO },

  urgencia: { label: 'Urgência', tipo: CAMPO_TEXTO },
  profissionalAusente: { label: 'Profissional Ausente', tipo: CAMPO_TEXTO },
  turno: { label: 'Turno', tipo: CAMPO_TEXTO },
  duracao: { label: 'Duração', tipo: CAMPO_TEXTO },
  motivoAusencia: { label: 'Motivo da Ausência', tipo: CAMPO_TEXTO_LONGO },
  funcaoNecessaria: { label: 'Função Necessária', tipo: CAMPO_TEXTO },
  experienciaMinima: { label: 'Experiência Mínima', tipo: CAMPO_TEXTO },
  telefoneCoordenacao: { label: 'Telefone da Coordenação', tipo: CAMPO_TEXTO },
  requisitosEspeciais: { label: 'Requisitos Especiais (opcional)', tipo: CAMPO_TEXTO_LONGO },

  visitanteEmpresa: { label: 'Visitante / Empresa', tipo: CAMPO_TEXTO },
  objetivoVisita: { label: 'Objetivo da Visita', tipo: CAMPO_TEXTO_LONGO },
  demandas: { label: 'Demandas', tipo: CAMPO_TEXTO_LONGO },

  ocorrenciasObservacoes: { label: 'Ocorrências / Observações', tipo: CAMPO_TEXTO_LONGO },
};

// Campos-lista (Table real na árvore publicada) por modelo — keyed por
// `codigo → chave` (ver comentário acima sobre colisões reais de nome com
// colunas diferentes por modelo). Colunas conferidas direto em cada
// `template.js` publicado (`migracao-b13/pad/`, `migracao-b13/outro/`,
// `piloto-b13/plano-assistencial/`), mesmo método da Fase 1.
const CAMPOS_LISTA_PACIENTE = {
  'checklist-assistencial': {
    higieneConforto: {
      label: 'Higiene e Conforto',
      colunas: [
        { chave: 'atividade', label: 'Atividade', tipo: 'texto' },
        { chave: 'realizado', label: 'Realizado', tipo: 'texto' },
        { chave: 'horario', label: 'Horário', tipo: 'texto' },
        { chave: 'observacoes', label: 'Obs.', tipo: 'texto' },
      ],
    },
    alimentacaoMedicacao: {
      label: 'Alimentação e Medicação',
      colunas: [
        { chave: 'item', label: 'Item', tipo: 'texto' },
        { chave: 'horario1', label: 'Horário 1', tipo: 'texto' },
        { chave: 'horario2', label: 'Horário 2', tipo: 'texto' },
        { chave: 'horario3', label: 'Horário 3', tipo: 'texto' },
        { chave: 'observacoes', label: 'Obs.', tipo: 'texto' },
      ],
    },
    mobilizacaoPosicionamento: {
      label: 'Mobilização e Posicionamento',
      colunas: [
        { chave: 'atividade', label: 'Atividade', tipo: 'texto' },
        { chave: 'realizado', label: 'Realizado', tipo: 'texto' },
        { chave: 'horario', label: 'Horário', tipo: 'texto' },
      ],
    },
    sinaisVitais: {
      label: 'Sinais Vitais (por turno)',
      colunas: [
        { chave: 'parametro', label: 'Parâmetro', tipo: 'texto' },
        { chave: 'manha', label: 'Manhã', tipo: 'texto' },
        { chave: 'tarde', label: 'Tarde', tipo: 'texto' },
        { chave: 'noite', label: 'Noite', tipo: 'texto' },
      ],
    },
  },
  'registro-intercorrencia': {
    encaminhamentos: {
      label: 'Encaminhamentos',
      colunas: [
        { chave: 'acao', label: 'Ação', tipo: 'texto' },
        { chave: 'realizada', label: 'Realizada?', tipo: 'texto' },
        { chave: 'porQuem', label: 'Por quem', tipo: 'texto' },
      ],
    },
  },
  'comunicado-reinternacao': {
    providencias: {
      label: 'Providências Tomadas',
      colunas: [
        { chave: 'acao', label: 'Ação', tipo: 'texto' },
        { chave: 'responsavel', label: 'Responsável', tipo: 'texto' },
        { chave: 'horario', label: 'Horário', tipo: 'texto' },
      ],
    },
  },
  'relatorio-mensal-acompanhamento': {
    sinaisVitaisMedias: {
      label: 'Sinais Vitais — Médias do Período',
      colunas: [
        { chave: 'parametro', label: 'Parâmetro', tipo: 'texto' },
        { chave: 'media', label: 'Média', tipo: 'texto' },
        { chave: 'minimo', label: 'Mínimo', tipo: 'texto' },
        { chave: 'maximo', label: 'Máximo', tipo: 'texto' },
        { chave: 'observacoes', label: 'Observações', tipo: 'texto' },
      ],
    },
    aderenciaPlano: {
      label: 'Aderência ao Plano',
      colunas: [
        { chave: 'item', label: 'Item', tipo: 'texto' },
        { chave: 'aderencia', label: 'Aderência', tipo: 'texto' },
        { chave: 'observacao', label: 'Observação', tipo: 'texto' },
      ],
    },
  },
  'avaliacao-enfermagem': {
    // Colunas DIFERENTES de checklist-assistencial.sinaisVitais (mesma
    // chave, modelos diferentes — ver comentário no topo do bloco).
    sinaisVitais: {
      label: 'Sinais Vitais',
      colunas: [
        { chave: 'parametro', label: 'Parâmetro', tipo: 'texto' },
        { chave: 'valor', label: 'Valor', tipo: 'texto' },
        { chave: 'referencia', label: 'Referência', tipo: 'texto' },
        { chave: 'status', label: 'Status', tipo: 'texto' },
      ],
    },
    estadoGeral: {
      label: 'Estado Geral (avaliação por item)',
      colunas: [
        { chave: 'item', label: 'Item', tipo: 'texto' },
        { chave: 'avaliacao', label: 'Avaliação', tipo: 'texto' },
      ],
    },
    integridadePele: {
      label: 'Integridade da Pele',
      colunas: [
        { chave: 'item', label: 'Item', tipo: 'texto' },
        { chave: 'avaliacao', label: 'Avaliação', tipo: 'texto' },
      ],
    },
    nutricaoHidratacao: {
      label: 'Nutrição e Hidratação',
      colunas: [
        { chave: 'item', label: 'Item', tipo: 'texto' },
        { chave: 'avaliacao', label: 'Avaliação', tipo: 'texto' },
      ],
    },
    medicamentos: {
      label: 'Medicamentos',
      colunas: [
        { chave: 'medicamento', label: 'Medicamento', tipo: 'texto' },
        { chave: 'dose', label: 'Dose', tipo: 'texto' },
        { chave: 'horario', label: 'Horário', tipo: 'texto' },
        { chave: 'via', label: 'Via', tipo: 'texto' },
        { chave: 'observacoes', label: 'Observações', tipo: 'texto' },
      ],
    },
  },
  'relatorio-alta': {
    medicamentosAlta: {
      label: 'Medicamentos na Alta',
      colunas: [
        { chave: 'medicamento', label: 'Medicamento', tipo: 'texto' },
        { chave: 'dose', label: 'Dose', tipo: 'texto' },
        { chave: 'horario', label: 'Horário', tipo: 'texto' },
        { chave: 'via', label: 'Via', tipo: 'texto' },
      ],
    },
  },
  'plano-terapeutico': {
    diagnosticosComorbidades: {
      label: 'Diagnósticos / Comorbidades',
      colunas: [
        { chave: 'numero', label: '#', tipo: 'texto' },
        { chave: 'condicao', label: 'Diagnóstico / Condição', tipo: 'texto' },
        { chave: 'status', label: 'Status', tipo: 'texto' },
      ],
    },
    metasTerapeuticas: {
      label: 'Metas Terapêuticas',
      colunas: [
        { chave: 'meta', label: 'Meta', tipo: 'texto' },
        { chave: 'prazo', label: 'Prazo', tipo: 'texto' },
        { chave: 'indicador', label: 'Indicador', tipo: 'texto' },
      ],
    },
    medicamentosPrescritos: {
      label: 'Medicamentos Prescritos',
      colunas: [
        { chave: 'medicamento', label: 'Medicamento', tipo: 'texto' },
        { chave: 'dose', label: 'Dose', tipo: 'texto' },
        { chave: 'horario', label: 'Horário', tipo: 'texto' },
        { chave: 'via', label: 'Via', tipo: 'texto' },
        { chave: 'prescritor', label: 'Prescritor', tipo: 'texto' },
      ],
    },
    cronogramaRevisao: {
      label: 'Cronograma de Revisão',
      colunas: [
        { chave: 'data', label: 'Data', tipo: 'texto' },
        { chave: 'tipoRevisao', label: 'Tipo de Revisão', tipo: 'texto' },
        { chave: 'responsavel', label: 'Responsável', tipo: 'texto' },
      ],
    },
  },
  'avaliacao-inicial-enfermagem': {
    avaliacaoFisica: {
      label: 'Avaliação Física',
      colunas: [
        { chave: 'parametro', label: 'Parâmetro', tipo: 'texto' },
        { chave: 'resultado', label: 'Resultado', tipo: 'texto' },
        { chave: 'observacao', label: 'Observação', tipo: 'texto' },
      ],
    },
    avaliacaoFuncional: {
      label: 'Avaliação Funcional',
      colunas: [
        { chave: 'atividade', label: 'Atividade', tipo: 'texto' },
        { chave: 'independente', label: 'Independente', tipo: 'texto' },
        { chave: 'assistido', label: 'Assistido', tipo: 'texto' },
        { chave: 'dependente', label: 'Dependente', tipo: 'texto' },
      ],
    },
  },
  'registro-visita-tecnica': {
    avaliacaoAmbiente: {
      label: 'Avaliação do Ambiente',
      colunas: [
        { chave: 'item', label: 'Item', tipo: 'texto' },
        { chave: 'status', label: 'Status', tipo: 'texto' },
        { chave: 'observacoes', label: 'Observações', tipo: 'texto' },
      ],
    },
    avaliacaoCuidador: {
      label: 'Avaliação do Cuidador',
      colunas: [
        { chave: 'criterio', label: 'Critério', tipo: 'texto' },
        { chave: 'status', label: 'Status', tipo: 'texto' },
      ],
    },
  },
  'plano-assistencial': {
    necessidades: {
      label: 'Necessidades Identificadas',
      colunas: [
        { chave: 'area', label: 'Área', tipo: 'texto' },
        { chave: 'necessidade', label: 'Necessidade', tipo: 'texto' },
        { chave: 'prioridade', label: 'Prioridade', tipo: 'texto' },
      ],
    },
  },
  'checklist-implantacao': {
    documentacaoPaciente: {
      label: 'Documentação do Paciente',
      colunas: [
        { chave: 'item', label: 'Item', tipo: 'texto' },
        { chave: 'ok', label: 'OK', tipo: 'texto' },
        { chave: 'responsavel', label: 'Responsável', tipo: 'texto' },
      ],
    },
    documentacaoProfissional: {
      label: 'Documentação do Profissional',
      colunas: [
        { chave: 'item', label: 'Item', tipo: 'texto' },
        { chave: 'ok', label: 'OK', tipo: 'texto' },
      ],
    },
    ambienteMateriais: {
      label: 'Ambiente e Materiais',
      colunas: [
        { chave: 'item', label: 'Item', tipo: 'texto' },
        { chave: 'ok', label: 'OK', tipo: 'texto' },
        { chave: 'observacoes', label: 'Observações', tipo: 'texto' },
      ],
    },
    orientacoesFamilia: {
      label: 'Orientações à Família',
      colunas: [
        { chave: 'item', label: 'Item', tipo: 'texto' },
        { chave: 'realizado', label: 'Realizado', tipo: 'texto' },
      ],
    },
  },
  'registro-ocorrencia': {
    testemunhas: {
      label: 'Testemunhas',
      colunas: [
        { chave: 'nome', label: 'Nome', tipo: 'texto' },
        { chave: 'vinculo', label: 'Vínculo', tipo: 'texto' },
        { chave: 'contato', label: 'Contato', tipo: 'texto' },
      ],
    },
  },
  'registro-visita-domiciliar': {
    pontosAbordados: {
      label: 'Pontos Abordados',
      colunas: [
        { chave: 'assunto', label: 'Assunto', tipo: 'texto' },
        { chave: 'status', label: 'Status', tipo: 'texto' },
      ],
    },
    proximosPassos: {
      label: 'Próximos Passos',
      colunas: [
        { chave: 'acao', label: 'Ação', tipo: 'texto' },
        { chave: 'responsavel', label: 'Responsável', tipo: 'texto' },
        { chave: 'prazo', label: 'Prazo', tipo: 'texto' },
      ],
    },
  },
};

// Os 2 modelos cujo profissional/enfermeiro é OBRIGATÓRIO (a árvore
// publicada marca `Field.obrigatorio=true` para `profissionalNome` — o
// Placeholder Engine lança `ERR_PLACEHOLDER_NAO_RESOLVIDO` se ficar vazio
// em geração real, ver `lib/sdp/engine/placeholder/index.js`). Os demais
// modelos com relação a Profissional/Enfermeiro (via `enfermeiroNome`
// manual OU `profissionalId` relacional) têm essa seleção OPCIONAL.
const MODELOS_COM_PROFISSIONAL_OBRIGATORIO = new Set(['checklist-assistencial', 'evolucao-enfermagem']);

// Modelos que aceitam (opcionalmente) selecionar um Profissional/Cuidadora
// relacionado via `profissionalId` (contexto resolvido pelo Context
// Builder — `contextoRaw.profissional`), além dos 2 obrigatórios acima.
// `enfermeiroNome`/`enfermeiroCoren` continuam sendo campos MANUAIS de
// texto nesses modelos (não são o mesmo dado que `profissionalId`) — ver
// `montarSignatariosPaciente`.
const MODELOS_COM_PROFISSIONAL_OPCIONAL = new Set([
  'relatorio-mensal-acompanhamento', 'avaliacao-enfermagem', 'registro-visita-tecnica',
  'checklist-implantacao', 'registro-ocorrencia',
]);

// Modelos que resolvem um Contrato relacionado ao Paciente (0 contratos →
// em branco; 1 → auto-selecionado; >1 → seleção explícita, nunca escolhido
// silenciosamente — regra explícita do PO desta Fase).
const MODELOS_COM_CONTRATO_RELACIONADO = new Set([
  'relatorio-mensal-acompanhamento', 'relatorio-alta', 'plano-terapeutico', 'plano-assistencial', 'checklist-implantacao',
]);

// Os 3 modelos cujo `pacienteIdade` é CALCULADO (nunca pedido ao usuário —
// a própria árvore publicada documenta "não é um campo persistido"), via
// `calcularIdade()` (`lib/dateUtils.js`) — nunca reimplementado aqui.
const MODELOS_COM_IDADE_CALCULADA = new Set(['plano-terapeutico', 'avaliacao-inicial-enfermagem', 'plano-assistencial']);

// Os 3 modelos cujo `empresaNomeFantasia` é resolvido automaticamente via
// marca da organização (mesmo padrão da Fase 1) — nunca digitado.
const MODELOS_COM_EMPRESA_AUTOMATICA = new Set(['checklist-implantacao', 'solicitacao-cobertura', 'registro-visita-domiciliar']);

// Mesma regra trivial (regex de parsing, sem julgamento de negócio) usada
// por `ContratoViewModal.jsx` para separar "AAAA/NNNN" — replicá-la aqui
// não duplica lógica de negócio, apenas parsing de um campo já disponível.
function extrairNumeroEAno(numeroContrato) {
  const m = /^(\d{4})\/(\d+)$/.exec(String(numeroContrato || '').trim());
  return m ? { ano: m[1], numero: m[2] } : { ano: String(new Date().getFullYear()), numero: numeroContrato || '' };
}

// FASE 3 (origem Financeiro, SDP-PO-013 2026-08-31) — mesmo padrão de
// `CAMPOS_LISTA_PACIENTE` acima: só os campos-lista que continuam MANUAIS
// (não resolvidos automaticamente a partir do Registro financeiro
// selecionado) aparecem aqui. Colunas vêm das fixtures reais dos templates
// (`migracao-b13/recibo/<modelo>/contexto.js`), nunca inventadas.
const CAMPOS_LISTA_FINANCEIRO = {
  'demonstrativo-financeiro': {
    servicos: {
      label: 'Serviços do Mês',
      colunas: [
        { chave: 'servico', label: 'Serviço' },
        { chave: 'qtd', label: 'Qtd' },
        { chave: 'valorUnit', label: 'Valor Unit.' },
        { chave: 'total', label: 'Total' },
      ],
    },
    signatarios: {
      label: 'Assinantes',
      colunas: [
        { chave: 'nome', label: 'Nome' },
        { chave: 'papel', label: 'Papel' },
      ],
    },
  },
  'cobranca': {
    valoresEmAberto: {
      label: 'Valores em Aberto',
      colunas: [
        { chave: 'referencia', label: 'Referência' },
        { chave: 'vencimento', label: 'Vencimento' },
        { chave: 'valorOriginal', label: 'Valor Original' },
        { chave: 'correcaoJuros', label: 'Correção/Juros' },
        { chave: 'totalAtualizado', label: 'Total Atualizado' },
      ],
    },
  },
  'nota-debito': {
    itens: {
      label: 'Itens do Débito',
      colunas: [
        { chave: 'descricao', label: 'Descrição' },
        { chave: 'qtd', label: 'Qtd' },
        { chave: 'valorUnit', label: 'Valor Unit.' },
        { chave: 'total', label: 'Total' },
      ],
    },
  },
};

// FASE 3 — metadados (label/tipo/hint) dos campos ESCALARES manuais dos 7
// modelos Financeiro implementados. Mesmo padrão de
// `METADADOS_CAMPO_PACIENTE`/`METADADOS_CAMPO_PROFISSIONAL` — campos
// automáticos (mesAno/valores/situacao/paciente/contrato/profissional
// resolvidos do Registro selecionado) NUNCA aparecem aqui.
const METADADOS_CAMPO_FINANCEIRO = {
  dataPagamento: { label: 'Data do Pagamento', tipo: CAMPO_DATA },
  observacoes: { label: 'Observações', tipo: CAMPO_TEXTO_LONGO },
  periodo: { label: 'Período (texto)', tipo: undefined, hint: 'Ex.: "01/07/2026 a 31/07/2026" — sem coluna real equivalente em historico_pagamentos.' },
  quantidadePlantoes: { label: 'Quantidade de Plantões', tipo: CAMPO_NUMERO },
  valorPorExtenso: { label: 'Valor por Extenso', tipo: undefined },
  chavePix: { label: 'Chave PIX', tipo: undefined },
  representanteEmpresa: { label: 'Representante da Empresa', tipo: undefined, hint: 'Ex.: "Financeiro Doce Cuidado".' },
  dataEmissao: { label: 'Data de Emissão', tipo: CAMPO_DATA, hint: 'Deixe em branco para usar a data de hoje.' },
  numero: { label: 'Número do Documento', tipo: undefined },
  mesAno: { label: 'Mês/Competência (texto)', tipo: undefined, hint: 'Ex.: "Julho/2026".' },
  vencimentoTexto: { label: 'Texto de Vencimento', tipo: CAMPO_TEXTO_LONGO },
  banco: { label: 'Banco', tipo: undefined },
  agenciaConta: { label: 'Agência/Conta', tipo: undefined },
};

// ── FASE 4 (SDP-PO-013, 2026-08-31) — Órfãos de Contrato + Documentos
// Institucionais ─────────────────────────────────────────────────────────
//
// Os 2 modelos "órfãos" de Contrato (Ordem de Serviço, Declaração de
// Prestação de Serviços) e os 4 modelos "Em Branco" institucionais
// (Memorando, Comunicação Interna, Ofício, Ata de Reunião Corporativa) NÃO
// entram nas tabelas legadas `CAMPOS_EXTRAS_POR_CODIGO`/no formulário
// genérico `FormularioContextoAutomatico` — comando explícito do PO desta
// Fase: "Utilizar exclusivamente requiredFields/optionalFields/listFields
// da Matriz Central. Reutilizar EditorListaObjetos para estruturas de
// lista. Não transformar arrays em JSON/textarea." Mesmo princípio já
// usado por Profissional/Paciente/Financeiro (Fases 1-3): o CONJUNTO de
// campos de cada modelo vem exclusivamente de `obterModeloPorCodigo(codigo)`,
// nunca relistado numa segunda tabela paralela.

// Os 2 códigos de Contrato tratados nesta Fase — seletor dedicado, fora de
// `CAMPOS_EXTRAS_POR_CODIGO` (que continua intocada para os 9 modelos
// originais, "não alterar comportamento já homologado").
const CODIGOS_CONTRATO_MATRIZ = new Set(['ordem-servico', 'declaracao-prestacao-servicos']);

// Nenhum dos 2 modelos usa `signatarios`/testemunhas (ver
// `regrasCompatibilidade` de cada um na Matriz Central: ordem-servico não
// exige a chave; declaracao-prestacao-servicos usa assinatura institucional
// fixa via `assinantesInstitucionais`, injetada globalmente por
// `gerarDocumentoViaSdp`) — por isso não entram na convenção de
// "Testemunha 2" que os outros 9 modelos de Contrato usam
// (`construirSignatariosPadrao`).
const METADADOS_CAMPO_CONTRATO_MATRIZ = {
  telefoneCoordenacao: { label: 'Telefone da Coordenação', tipo: CAMPO_TEXTO },
  bairro: { label: 'Bairro (Paciente)', tipo: CAMPO_TEXTO, hint: 'Preencha se o endereço do paciente não tiver bairro cadastrado.' },
  profissionalFuncao: { label: 'Função do Profissional', tipo: CAMPO_TEXTO, hint: 'Contrato não vincula uma cuidadora específica — preencha manualmente se souber.' },
  dataEmissaoExtenso: { label: 'Data de Emissão (por extenso)', tipo: CAMPO_TEXTO, hint: 'Ex.: "31 de agosto de 2026".' },
  representanteEmpresa: { label: 'Representante da Empresa', tipo: CAMPO_TEXTO },
};

// Os 4 códigos "Em Branco" institucionais tratados nesta Fase — seletor
// dedicado, fora do formulário genérico `FormularioContextoAutomatico`
// (que continua intocado para os ~50 outros modelos alcançáveis via "Em
// branco").
const CODIGOS_BLANK_MATRIZ = new Set(['memorando', 'comunicacao-interna', 'oficio', 'ata-reuniao-corporativa']);

// Campos-lista reais (Table) dos 4 modelos — colunas conferidas direto nas
// fixtures reais dos mappers (`migracao-b13/declaracao/<modelo>/contexto.js`),
// mesmo método das Fases 1-3. `signatarios` tem a MESMA forma
// (nome/papel) em comunicacao-interna/oficio/ata-reuniao-corporativa —
// mesma convenção usada em todo o resto do código-base.
const CAMPOS_LISTA_BLANK = {
  'comunicacao-interna': {
    signatarios: {
      label: 'Assinantes',
      colunas: [
        { chave: 'nome', label: 'Nome', tipo: 'texto' },
        { chave: 'papel', label: 'Papel', tipo: 'texto' },
      ],
    },
  },
  'oficio': {
    signatarios: {
      label: 'Assinantes',
      colunas: [
        { chave: 'nome', label: 'Nome', tipo: 'texto' },
        { chave: 'papel', label: 'Papel', tipo: 'texto' },
      ],
    },
  },
  'ata-reuniao-corporativa': {
    // O mais denso dos 55 modelos: 7 campos de lista/tabela estruturada
    // distintos — validado especialmente nesta Fase (comando explícito do
    // PO), colunas conferidas direto em `contextoDeTeste()`/`CATALOGO` de
    // `migracao-b13/declaracao/ata-reuniao-corporativa/contexto.js`.
    participantes: {
      label: 'Participantes',
      colunas: [
        { chave: 'numero', label: '#', tipo: 'texto' },
        { chave: 'nome', label: 'Nome', tipo: 'texto' },
        { chave: 'cargo', label: 'Cargo', tipo: 'texto' },
        { chave: 'empresaDepto', label: 'Empresa/Depto.', tipo: 'texto' },
        { chave: 'telefone', label: 'Telefone', tipo: 'texto' },
        { chave: 'email', label: 'E-mail', tipo: 'texto' },
        { chave: 'assinatura', label: 'Assinatura', tipo: 'texto' },
      ],
    },
    pauta: {
      label: 'Pauta',
      colunas: [
        { chave: 'item', label: 'Item', tipo: 'texto' },
        { chave: 'descricao', label: 'Descrição', tipo: 'texto' },
        { chave: 'tempoPrevisto', label: 'Tempo Previsto', tipo: 'texto' },
        { chave: 'responsavel', label: 'Responsável', tipo: 'texto' },
        { chave: 'status', label: 'Status', tipo: 'texto' },
      ],
    },
    decisoes: {
      label: 'Decisões',
      colunas: [
        { chave: 'numero', label: '#', tipo: 'texto' },
        { chave: 'decisao', label: 'Decisão', tipo: 'texto' },
        { chave: 'justificativa', label: 'Justificativa', tipo: 'texto' },
        { chave: 'responsavel', label: 'Responsável', tipo: 'texto' },
      ],
    },
    planoAcao: {
      label: 'Plano de Ação',
      colunas: [
        { chave: 'id', label: '#', tipo: 'texto' },
        { chave: 'atividade', label: 'Atividade', tipo: 'texto' },
        { chave: 'responsavel', label: 'Responsável', tipo: 'texto' },
        { chave: 'prioridade', label: 'Prioridade', tipo: 'texto' },
        { chave: 'dataLimite', label: 'Data Limite', tipo: 'texto' },
        { chave: 'status', label: 'Status', tipo: 'texto' },
        { chave: 'observacoes', label: 'Observações', tipo: 'texto' },
      ],
    },
    pendencias: {
      label: 'Pendências',
      colunas: [
        { chave: 'pendencia', label: 'Pendência', tipo: 'texto' },
        { chave: 'responsavel', label: 'Responsável', tipo: 'texto' },
        { chave: 'prazo', label: 'Prazo', tipo: 'texto' },
        { chave: 'impacto', label: 'Impacto', tipo: 'texto' },
      ],
    },
    riscos: {
      label: 'Riscos',
      colunas: [
        { chave: 'risco', label: 'Risco', tipo: 'texto' },
        { chave: 'probabilidade', label: 'Probabilidade', tipo: 'texto' },
        { chave: 'impacto', label: 'Impacto', tipo: 'texto' },
        { chave: 'mitigacao', label: 'Mitigação', tipo: 'texto' },
      ],
    },
    signatarios: {
      label: 'Assinantes',
      colunas: [
        { chave: 'nome', label: 'Nome', tipo: 'texto' },
        { chave: 'papel', label: 'Papel', tipo: 'texto' },
      ],
    },
  },
};

// Metadados (label/tipo/hint) dos campos ESCALARES manuais dos 4 modelos —
// mesmo padrão de METADADOS_CAMPO_FINANCEIRO/PACIENTE/PROFISSIONAL acima.
// Campos automáticos (usuario.nome, assinantesInstitucionais) NUNCA
// aparecem aqui — resolvidos em `handleSubmit`/pelo mapper, sem input do
// usuário.
const METADADOS_CAMPO_BLANK = {
  // memorando
  numero: { label: 'Número', tipo: CAMPO_TEXTO },
  de: { label: 'De (remetente)', tipo: CAMPO_TEXTO },
  para: { label: 'Para (destinatário)', tipo: CAMPO_TEXTO },
  dataEmissao: { label: 'Data de Emissão', tipo: CAMPO_DATA },
  assunto: { label: 'Assunto', tipo: CAMPO_TEXTO },
  conteudo: { label: 'Conteúdo', tipo: CAMPO_TEXTO_LONGO },
  remetenteCargo: { label: 'Cargo do Remetente', tipo: CAMPO_TEXTO, hint: 'Deixe em branco para usar apenas o nome do autor logado.' },
  // comunicacao-interna (numero/dataEmissao/para/de/assunto/conteudo já
  // definidos acima — mesma chave, mesmo significado)
  urgencia: { label: 'Urgência', tipo: CAMPO_TEXTO, hint: 'Ex.: "Normal", "Urgente".' },
  acaoNecessaria: { label: 'Ação Necessária', tipo: CAMPO_TEXTO_LONGO },
  // oficio
  ano: { label: 'Ano', tipo: CAMPO_TEXTO },
  destinatarioNome: { label: 'Nome do Destinatário', tipo: CAMPO_TEXTO },
  destinatarioCargo: { label: 'Cargo do Destinatário', tipo: CAMPO_TEXTO },
  destinatarioInstituicao: { label: 'Instituição do Destinatário', tipo: CAMPO_TEXTO },
  saudacaoDestinatario: { label: 'Saudação', tipo: CAMPO_TEXTO, hint: 'Ex.: "Prezado(a) Senhor(a)".' },
  telefoneContato: { label: 'Telefone de Contato', tipo: CAMPO_TEXTO },
  emailContato: { label: 'E-mail de Contato', tipo: CAMPO_TEXTO },
  // ata-reuniao-corporativa
  titulo: { label: 'Título da Reunião', tipo: CAMPO_TEXTO },
  data: { label: 'Data da Reunião', tipo: CAMPO_DATA },
  horaInicio: { label: 'Hora de Início', tipo: CAMPO_TEXTO },
  horaFim: { label: 'Hora de Término', tipo: CAMPO_TEXTO },
  local: { label: 'Local', tipo: CAMPO_TEXTO },
  facilitador: { label: 'Facilitador', tipo: CAMPO_TEXTO },
  secretario: { label: 'Secretário(a)', tipo: CAMPO_TEXTO },
  tipo: { label: 'Tipo de Reunião', tipo: CAMPO_TEXTO },
  status: { label: 'Status', tipo: CAMPO_TEXTO },
  duracao: { label: 'Duração', tipo: CAMPO_TEXTO },
  modalidade: { label: 'Modalidade', tipo: CAMPO_TEXTO, hint: 'Ex.: "Presencial", "Remota", "Híbrida".' },
  link: { label: 'Link da Reunião (se remota)', tipo: CAMPO_TEXTO },
  solicitante: { label: 'Solicitante', tipo: CAMPO_TEXTO },
  departamento: { label: 'Departamento', tipo: CAMPO_TEXTO },
  projeto: { label: 'Projeto', tipo: CAMPO_TEXTO },
  objetivo: { label: 'Objetivo', tipo: CAMPO_TEXTO_LONGO },
  desenvolvimento: { label: 'Desenvolvimento da Reunião', tipo: CAMPO_TEXTO_LONGO },
  observacoesGerais: { label: 'Observações Gerais', tipo: CAMPO_TEXTO_LONGO },
  proximaReuniaoData: { label: 'Próxima Reunião — Data', tipo: CAMPO_DATA },
  proximaReuniaoHora: { label: 'Próxima Reunião — Hora', tipo: CAMPO_TEXTO },
  proximaReuniaoLocal: { label: 'Próxima Reunião — Local', tipo: CAMPO_TEXTO },
  proximaReuniaoResponsavel: { label: 'Próxima Reunião — Responsável', tipo: CAMPO_TEXTO },
  proximaReuniaoObjetivo: { label: 'Próxima Reunião — Objetivo', tipo: CAMPO_TEXTO },
};

const STEPS_DEF = [
  { key: 'origem', label: 'Origem' },
  { key: 'detalhes', label: 'Detalhes' },
  { key: 'confirmacao', label: 'Confirmação' },
];

/**
 * @param {boolean} isOpen
 * @param {Function} onClose
 * @param {Function} [onSuccess] — chamado com o documento retornado por
 *   `documentGenerationService.gerarDocumento` (novo ou já existente — o
 *   service não distingue os dois casos no retorno, ver AUD-005).
 */
const GerarDocumentoWizard = ({ isOpen, onClose, onSuccess }) => {
  const [stepIndex, setStepIndex] = useState(0);

  const [origemTipo, setOrigemTipo] = useState('');
  const [origemId, setOrigemId] = useState('');
  const [carregandoRegistros, setCarregandoRegistros] = useState(false);
  const [registrosContrato, setRegistrosContrato] = useState([]);
  const [registrosProposta, setRegistrosProposta] = useState([]);
  const [registrosProfissional, setRegistrosProfissional] = useState([]);
  // FASE 2 (origem Paciente) — mesmo padrão de `registrosProfissional`
  // acima, população da origem Paciente (`pacientesSvc.listarAtivos()`).
  const [registrosPaciente, setRegistrosPaciente] = useState([]);

  // FASE 1 (origem Profissional) — marca da organização (empresaNomeFantasia/
  // RazaoSocial/Cnpj, resolvidos automaticamente, nunca digitados pelo
  // usuário) e assinantes institucionais (mesma fonte real de Proposta),
  // carregados uma vez ao entrar nesta origem.
  const [marcaOrganizacao, setMarcaOrganizacao] = useState(null);
  const [assinantesInstitucionaisProfissional, setAssinantesInstitucionaisProfissional] = useState([]);

  // Modelo Jurídico (origem Contrato) — só relevante quando
  // origemTipo === CONTRATO. Ver item 1 do cabeçalho.
  //
  // SDP-PO-013 (2026-08-31, Fase 0) — filtro por `codigo` (Matriz Central),
  // não mais por `categoria` do Registry: `listarCodigosImplementados`
  // devolve exatamente os 9 códigos já expostos hoje (mesmo conjunto de
  // antes), mas a decisão de "quem pertence a Contrato" agora vive na
  // matriz, não espalhada neste componente.
  const { templatesAtivos, carregando: carregandoModelos, carregar: carregarRegistry } = useSdpTemplateRegistry();
  const codigosContratoImplementados = listarCodigosImplementados(SOURCE_TYPE.CONTRATO);
  const modelosContrato = ordenarModelosDocumentos(templatesAtivos.filter((t) => codigosContratoImplementados.has(t.codigo)));
  const [modeloContratoEscolhido, setModeloContratoEscolhido] = useState('');
  const modeloSelecionadoContrato = modelosContrato.find((t) => t.id === modeloContratoEscolhido) || null;
  const codigoContratoSelecionado = modeloSelecionadoContrato?.codigo || '';

  // Modelo de Proposta (origem Proposta) — só relevante quando
  // origemTipo === PROPOSTA. Ver item EPIC-021-B do cabeçalho. Mesma
  // migração para a Matriz Central da Fase 0 (ver comentário acima).
  const codigosPropostaImplementados = listarCodigosImplementados(SOURCE_TYPE.PROPOSTA);
  const modelosProposta = ordenarModelosDocumentos(templatesAtivos.filter((t) => codigosPropostaImplementados.has(t.codigo)));

  // Modelo de Profissional (origem Profissional, FASE 1) — só relevante
  // quando origemTipo === PROFISSIONAL. Mesmo padrão de Contrato/Proposta
  // acima: filtro por código via a Matriz Central, nunca por `categoria`.
  const codigosProfissionalImplementados = listarCodigosImplementados(SOURCE_TYPE.PROFISSIONAL);
  const modelosProfissional = ordenarModelosDocumentos(templatesAtivos.filter((t) => codigosProfissionalImplementados.has(t.codigo)));
  const [modeloProfissionalEscolhido, setModeloProfissionalEscolhido] = useState('');
  const modeloSelecionadoProfissional = modelosProfissional.find((t) => t.id === modeloProfissionalEscolhido) || null;
  const codigoProfissionalSelecionado = modeloSelecionadoProfissional?.codigo || '';
  const [modeloPropostaEscolhido, setModeloPropostaEscolhido] = useState('');
  const modeloSelecionadoProposta = modelosProposta.find((t) => t.id === modeloPropostaEscolhido) || null;
  const codigoPropostaSelecionado = modeloSelecionadoProposta?.codigo || '';
  // SDP-PO-014B — Preview do documento Premium na Etapa "Confirmação" (§9:
  // "Integrar o preview existente do pipeline Premium. Não criar preview
  // paralelo."). Reaproveita `construirDocumentoPremium`/`previewPremium`
  // (mesmo par usado por `PropostaViewModal.jsx`), só um novo call-site.
  // null = fechado; { html, paginas } = aberto. Descartado sempre que a
  // Proposta ou o modelo mudam — mesmo motivo já documentado em
  // `PropostaViewModal.jsx` (não deixar o painel montado com o documento de
  // uma seleção anterior).
  const [previewPremiumDoc, setPreviewPremiumDoc] = useState(null);
  const [abrindoPreviewPremium, setAbrindoPreviewPremium] = useState(false);
  useEffect(() => {
    setPreviewPremiumDoc(null);
  }, [origemId, modeloPropostaEscolhido]);

  // Modelo de Paciente (origem Paciente, FASE 2) — só relevante quando
  // origemTipo === PACIENTE. Mesmo padrão de Contrato/Proposta/Profissional
  // acima: filtro por código via a Matriz Central, nunca por `categoria`
  // (os 16 modelos vêm de 3 categorias reais diferentes do Registry —
  // `plano_assistencial` e `outro` — a Matriz é a única fonte de verdade
  // sobre quem pertence a Paciente, nunca `categoria` isolada).
  const codigosPacienteImplementados = listarCodigosImplementados(SOURCE_TYPE.PACIENTE);
  const modelosPaciente = ordenarModelosDocumentos(templatesAtivos.filter((t) => codigosPacienteImplementados.has(t.codigo)));
  const [modeloPacienteEscolhido, setModeloPacienteEscolhido] = useState('');
  const modeloSelecionadoPaciente = modelosPaciente.find((t) => t.id === modeloPacienteEscolhido) || null;
  const codigoPacienteSelecionado = modeloSelecionadoPaciente?.codigo || '';
  const modeloMatrizPaciente = codigoPacienteSelecionado ? obterModeloPorCodigo(codigoPacienteSelecionado) : null;

  // Contrato relacionado ao Paciente (FASE 2) — só carregado para os 5
  // modelos de `MODELOS_COM_CONTRATO_RELACIONADO`. 0 contratos → em branco
  // (mapper resolve `contrato = {}`); 1 → auto-selecionado; >1 → seleção
  // explícita obrigatória (nunca escolhido silenciosamente — regra
  // explícita do PO desta Fase, ver cabeçalho de `MODELOS_COM_CONTRATO_
  // RELACIONADO`). Reaproveita `contratosSvc.listar` já importado acima
  // (mesmo padrão já usado por `pages/pacienteWorkspace/tabs/ComercialTab.jsx`
  // para o mesmo fim) — nenhuma consulta paralela nova criada.
  const [contratosDoPaciente, setContratosDoPaciente] = useState([]);
  const [carregandoContratosPaciente, setCarregandoContratosPaciente] = useState(false);
  const [contratoPacienteEscolhidoId, setContratoPacienteEscolhidoId] = useState('');

  // Profissional/Cuidadora relacionado ao Paciente (FASE 2) — seleção
  // manual via `cuidadorasSvc.listarAtivas()` (mesma DAL já importada
  // acima para a origem Profissional; nunca resolvido silenciosamente a
  // partir de `profissional_clientes`, que pode ter mais de um vínculo
  // ativo por paciente — ver decisão registrada no checkpoint da Fase 2).
  // Obrigatória para `MODELOS_COM_PROFISSIONAL_OBRIGATORIO`, opcional para
  // `MODELOS_COM_PROFISSIONAL_OPCIONAL`, oculta para os demais.
  const [cuidadorasAtivas, setCuidadorasAtivas] = useState([]);
  const [carregandoCuidadorasPaciente, setCarregandoCuidadorasPaciente] = useState(false);
  const [profissionalPacienteEscolhidoId, setProfissionalPacienteEscolhidoId] = useState('');

  // Modelo de Financeiro (origem Financeiro, FASE 3) — só relevante quando
  // origemTipo === FINANCEIRO. Mesmo padrão de Contrato/Proposta/
  // Profissional/Paciente acima: filtro por código via a Matriz Central.
  // DIFERENÇA REAL em relação às outras origens: aqui o "Tipo de Documento"
  // é escolhido ANTES do "Registro" (o Registro varia de coleção conforme
  // o modelo — Recebimento, Pagamento ou Contrato — nunca um único tipo de
  // registro fixo por origem, regra explícita do PO da Fase 3).
  const codigosFinanceiroImplementados = listarCodigosImplementados(SOURCE_TYPE.FINANCEIRO);
  const modelosFinanceiro = ordenarModelosDocumentos(templatesAtivos.filter((t) => codigosFinanceiroImplementados.has(t.codigo)));
  const [modeloFinanceiroEscolhido, setModeloFinanceiroEscolhido] = useState('');
  const modeloSelecionadoFinanceiro = modelosFinanceiro.find((t) => t.id === modeloFinanceiroEscolhido) || null;
  const codigoFinanceiroSelecionado = modeloSelecionadoFinanceiro?.codigo || '';
  const modeloMatrizFinanceiro = codigoFinanceiroSelecionado ? obterModeloPorCodigo(codigoFinanceiroSelecionado) : null;

  // Registro correspondente ao Tipo de Documento escolhido (FASE 3) —
  // recebimentos_clientes, historico_pagamentos ou Contrato, conforme o
  // modelo (ver os 3 Sets `MODELOS_FINANCEIRO_REGISTRO_*`).
  const [registrosFinanceiro, setRegistrosFinanceiro] = useState([]);
  const [carregandoRegistrosFinanceiro, setCarregandoRegistrosFinanceiro] = useState(false);
  const [registroFinanceiroId, setRegistroFinanceiroId] = useState('');

  // Recibo de Pagamento (FASE 3, ATENÇÃO ESPECIAL do PO) — recebimentos
  // CONFIRMADOS (status="recebido") do Contrato/paciente escolhido como
  // Registro. 0 → geração bloqueada (nunca afirma pagamento sem prova
  // real); 1 → auto-selecionado; >1 (mais de uma competência confirmada) →
  // seleção explícita obrigatória, nunca silenciosa — mesmo padrão de
  // `contratosDoPaciente` (Fase 2).
  const [recebimentosConfirmados, setRecebimentosConfirmados] = useState([]);
  const [carregandoRecebimentosConfirmados, setCarregandoRecebimentosConfirmados] = useState(false);
  const [recebimentoConfirmadoId, setRecebimentoConfirmadoId] = useState('');

  // Prestação de Contas (FASE 3) — histórico REAL de recebimentos do mesmo
  // paciente (+ contrato, quando presente) do Recebimento selecionado como
  // Registro — nunca a coleção historico_pagamentos (outro domínio, ver
  // pendência resolvida na Matriz Central).
  const [historicoRecebimentosPaciente, setHistoricoRecebimentosPaciente] = useState([]);
  const [carregandoHistoricoRecebimentos, setCarregandoHistoricoRecebimentos] = useState(false);

  // Campos extras dinâmicos (Etapa "Detalhes") — chave -> valor, conforme
  // CAMPOS_EXTRAS_POR_CODIGO do modelo escolhido.
  const [camposExtras, setCamposExtras] = useState({});
  // Testemunha 2 — editável, usada pelos 9 modelos de "contrato" via
  // construirSignatariosPadrao.
  const [nomeTestemunha2, setNomeTestemunha2] = useState(NOME_TESTEMUNHA_2_PADRAO);

  // "Aditivo Contratual" — vínculo com um Aditivo já cadastrado do Contrato
  // selecionado (item 4 do cabeçalho), nunca texto livre.
  const [aditivosDoContrato, setAditivosDoContrato] = useState([]);
  const [carregandoAditivos, setCarregandoAditivos] = useState(false);
  const [aditivoEscolhidoId, setAditivoEscolhidoId] = useState('');

  // "Documento em Branco" — modelo escolhido (qualquer categoria) e o
  // contexto opcional pré-preenchido pelo Form Renderer genérico.
  const [modeloEmBrancoEscolhido, setModeloEmBrancoEscolhido] = useState('');
  const modeloSelecionadoEmBranco = templatesAtivos.find((t) => t.id === modeloEmBrancoEscolhido) || null;
  const [contextoFormulario, setContextoFormulario] = useState({});
  const [errosFormulario, setErrosFormulario] = useState([]);

  const [titulo, setTitulo] = useState('');
  const [motivo, setMotivo] = useState('');

  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState(null);

  // Reset ao abrir — mesmo padrão de GerarDocumentoModal.jsx.
  useEffect(() => {
    if (!isOpen) return;
    setStepIndex(0);
    setOrigemTipo('');
    setOrigemId('');
    setRegistrosContrato([]);
    setRegistrosProposta([]);
    setRegistrosProfissional([]);
    setRegistrosPaciente([]);
    setModeloContratoEscolhido('');
    setModeloPropostaEscolhido('');
    setModeloProfissionalEscolhido('');
    setModeloPacienteEscolhido('');
    setMarcaOrganizacao(null);
    setAssinantesInstitucionaisProfissional([]);
    setContratosDoPaciente([]);
    setContratoPacienteEscolhidoId('');
    setCuidadorasAtivas([]);
    setProfissionalPacienteEscolhidoId('');
    setModeloFinanceiroEscolhido('');
    setRegistrosFinanceiro([]);
    setRegistroFinanceiroId('');
    setRecebimentosConfirmados([]);
    setRecebimentoConfirmadoId('');
    setHistoricoRecebimentosPaciente([]);
    setCamposExtras({});
    setNomeTestemunha2(NOME_TESTEMUNHA_2_PADRAO);
    setAditivosDoContrato([]);
    setAditivoEscolhidoId('');
    setModeloEmBrancoEscolhido('');
    setContextoFormulario({});
    setErrosFormulario([]);
    setTitulo('');
    setMotivo('');
    setGerando(false);
    setErro(null);
  }, [isOpen]);

  // Carrega os registros da origem escolhida — apenas para popular o
  // seletor (dado de UI), não é validação de negócio nem checagem de
  // idempotência.
  useEffect(() => {
    if (!isOpen || !origemTipo) return;
    setOrigemId('');
    setModeloContratoEscolhido('');
    setModeloPropostaEscolhido('');
    setModeloProfissionalEscolhido('');
    setModeloPacienteEscolhido('');
    setModeloFinanceiroEscolhido('');
    setModeloEmBrancoEscolhido('');
    // "Em branco" não tem registro de origem para carregar; "Financeiro"
    // (FASE 3) tem seu PRÓPRIO efeito dedicado logo abaixo (o Registro só é
    // conhecido depois do Tipo de Documento, ordem inversa das outras
    // origens — ver comentário de `modeloFinanceiroEscolhido`).
    if (origemTipo === ORIGEM.EM_BRANCO || origemTipo === ORIGEM.FINANCEIRO) return;
    let cancelado = false;
    setCarregandoRegistros(true);

    // FASE 1 (origem Profissional) — mesma fonte definida na Matriz
    // Central (`dataProvider`): `cuidadorasService.listarAtivas()`, já
    // usada por `GerarDocumentoModal.jsx` para o mesmo dropdown. FASE 2
    // (origem Paciente) — mesmo princípio, `pacientesService.listarAtivos()`
    // (`DATA_PROVIDER_PACIENTE` na Matriz Central).
    const promessa = origemTipo === ORIGEM.CONTRATO
      // SDP-PO-013 (2026-08-30) — bug real encontrado em verificação no
      // ambiente real: o filtro usava `status = "ativo"`, valor que a
      // migration 056 (contrato_ciclo_vida_completo, ciclo de vida
      // rascunho→enviado→assinado→vigente→suspenso→encerrado) já tinha
      // migrado para `"vigente"` há tempos ("vigente" é o sucessor direto
      // de "ativo" — mesmo comentário da própria migration: "ele já
      // representava contrato em vigor operacional"). Com isso, o dropdown
      // de Contrato deste Wizard nunca mais listava nenhum registro no
      // banco real — mesmo filtro obsoleto também presente em
      // GerarDocumentoModal.jsx (corrigido junto, ver aquele arquivo).
      ? contratosSvc.listar({ filter: 'status = "vigente"', sort: 'numero' })
      : origemTipo === ORIGEM.PROFISSIONAL
      ? cuidadorasSvc.listarAtivas({ sort: 'nome' })
      : origemTipo === ORIGEM.PACIENTE
      ? pacientesSvc.listarAtivos({ sort: 'nome' })
      // Sem filtro de status para Proposta — não existe precedente
      // equivalente no código já existente; inventar um filtro aqui
      // arriscaria esconder registros válidos por uma regra de negócio não
      // aprovada.
      : propostasSvc.listar();

    promessa
      .then((lista) => {
        if (cancelado) return;
        if (origemTipo === ORIGEM.CONTRATO) setRegistrosContrato(lista || []);
        else if (origemTipo === ORIGEM.PROFISSIONAL) setRegistrosProfissional(lista || []);
        else if (origemTipo === ORIGEM.PACIENTE) setRegistrosPaciente(lista || []);
        else setRegistrosProposta(lista || []);
      })
      .catch(() => {
        if (!cancelado) toast.error('Erro ao carregar registros para seleção. Tente novamente.');
      })
      .finally(() => {
        if (!cancelado) setCarregandoRegistros(false);
      });

    return () => { cancelado = true; };
  }, [isOpen, origemTipo]);

  // FASE 1 (origem Profissional) — marca da organização + assinantes
  // institucionais, carregados uma única vez ao entrar nesta origem (não a
  // cada seleção de modelo/registro). Melhor esforço: falha aqui não
  // trava a Etapa "Detalhes" — só deixa os 3 campos de empresa vazios
  // (o mapper então bloqueia no envio com uma mensagem clara, mesma
  // política de falha de `obterAssinantesInstitucionais`, nunca um dado
  // inventado). FASE 2 (origem Paciente) — 3 dos 16 modelos também
  // precisam de `empresaNomeFantasia` (`MODELOS_COM_EMPRESA_AUTOMATICA`) —
  // mesma marca, mesmo carregamento único; `assinantesInstitucionaisProfissional`
  // fica sem uso em Paciente (nenhum mapper de Paciente lê essa chave),
  // sem custo real de carregar junto (mesma chamada institucional já feita
  // pela origem Profissional).
  useEffect(() => {
    if (!isOpen || (origemTipo !== ORIGEM.PROFISSIONAL && origemTipo !== ORIGEM.PACIENTE)) return;
    let cancelado = false;
    Promise.all([
      resolverMarcaOrganizacao().catch(() => null),
      obterAssinantesInstitucionais(),
    ]).then(([marca, institucionais]) => {
      if (cancelado) return;
      setMarcaOrganizacao(marca);
      setAssinantesInstitucionaisProfissional(institucionais || []);
    });
    return () => { cancelado = true; };
  }, [isOpen, origemTipo]);

  // Modelos do Registry — carregados quando a origem exige seletor de
  // modelo: "Contrato" (categoria contrato), "Proposta" (categoria
  // proposta, EPIC-021-B), "Profissional"/"Paciente" (Matriz Central) ou
  // "Em branco" (todas as categorias). Mesma fonte de
  // ContratoViewModal.jsx/abrirSeletorModelo.
  useEffect(() => {
    if (!isOpen || (origemTipo !== ORIGEM.CONTRATO && origemTipo !== ORIGEM.PROPOSTA && origemTipo !== ORIGEM.PROFISSIONAL && origemTipo !== ORIGEM.PACIENTE && origemTipo !== ORIGEM.FINANCEIRO && origemTipo !== ORIGEM.EM_BRANCO)) return;
    carregarRegistry().catch(() => {
      toast.error('Erro ao carregar os modelos disponíveis.');
    });
  }, [isOpen, origemTipo]); // eslint-disable-line react-hooks/exhaustive-deps

  // FASE 3 (origem Financeiro) — Registro correspondente ao Tipo de
  // Documento escolhido. Só é carregado DEPOIS do modelo (ordem inversa das
  // outras origens — o modelo decide QUAL coleção consultar, ver os 3 Sets
  // `MODELOS_FINANCEIRO_REGISTRO_*`).
  useEffect(() => {
    if (!isOpen || origemTipo !== ORIGEM.FINANCEIRO || !codigoFinanceiroSelecionado) {
      setRegistrosFinanceiro([]);
      return;
    }
    let cancelado = false;
    setCarregandoRegistrosFinanceiro(true);
    setRegistroFinanceiroId('');

    const promessa = MODELOS_FINANCEIRO_REGISTRO_RECEBIMENTO.has(codigoFinanceiroSelecionado)
      ? recebimentosSvc.listar(500, { sort: '-mes', expand: 'paciente_id,contrato_id' })
      : MODELOS_FINANCEIRO_REGISTRO_PAGAMENTO.has(codigoFinanceiroSelecionado)
      ? historicoPagamentosSvc.listar(200, { sort: '-mes', expand: 'cuidadora_id' })
      : contratosSvc.listar({ filter: 'status = "vigente"', sort: 'numero' });

    promessa
      .then((lista) => { if (!cancelado) setRegistrosFinanceiro(lista || []); })
      .catch(() => { if (!cancelado) toast.error('Erro ao carregar os registros financeiros para seleção.'); })
      .finally(() => { if (!cancelado) setCarregandoRegistrosFinanceiro(false); });

    return () => { cancelado = true; };
  }, [isOpen, origemTipo, codigoFinanceiroSelecionado]);

  // Recibo de Pagamento (FASE 3, ATENÇÃO ESPECIAL) — recebimentos
  // CONFIRMADOS (status="recebido") do Contrato escolhido como Registro.
  // Filtra por `contrato_id` (vínculo direto) OU `paciente_id` do próprio
  // Contrato (fallback honesto — nem todo recebimento histórico tem
  // `contrato_id` preenchido, campo opcional no schema real) — nunca
  // assume pagamento sem checar o dado real.
  useEffect(() => {
    if (!isOpen || origemTipo !== ORIGEM.FINANCEIRO || codigoFinanceiroSelecionado !== 'recibo-pagamento' || !registroFinanceiroId) {
      setRecebimentosConfirmados([]);
      return;
    }
    let cancelado = false;
    setCarregandoRecebimentosConfirmados(true);
    setRecebimentoConfirmadoId('');
    const contrato = registrosFinanceiro.find((c) => c.id === registroFinanceiroId);
    const partesFiltro = [
      'status = "recebido"',
      contrato?.paciente_id
        ? `(contrato_id = "${registroFinanceiroId}" || paciente_id = "${contrato.paciente_id}")`
        : `contrato_id = "${registroFinanceiroId}"`,
    ];
    recebimentosSvc.listar(200, { filter: partesFiltro.join(' && '), sort: '-mes' })
      .then((lista) => { if (!cancelado) setRecebimentosConfirmados(lista || []); })
      .catch(() => { if (!cancelado) toast.error('Erro ao verificar recebimentos confirmados deste Contrato.'); })
      .finally(() => { if (!cancelado) setCarregandoRecebimentosConfirmados(false); });
    return () => { cancelado = true; };
  }, [isOpen, origemTipo, codigoFinanceiroSelecionado, registroFinanceiroId, registrosFinanceiro]);

  // Recibo de Pagamento — auto-seleção quando existe exatamente 1
  // recebimento confirmado (mesmo padrão 0/1/>1 de `contratosDoPaciente`,
  // Fase 2 — nunca escolhido silenciosamente quando há mais de 1).
  useEffect(() => {
    if (recebimentosConfirmados.length === 1) {
      setRecebimentoConfirmadoId(recebimentosConfirmados[0].id);
    }
  }, [recebimentosConfirmados]);

  // Prestação de Contas (FASE 3) — histórico REAL de recebimentos do mesmo
  // paciente (+ contrato, quando presente) do Recebimento selecionado como
  // Registro — nunca a coleção historico_pagamentos (outro domínio).
  useEffect(() => {
    if (!isOpen || origemTipo !== ORIGEM.FINANCEIRO || codigoFinanceiroSelecionado !== 'prestacao-contas' || !registroFinanceiroId) {
      setHistoricoRecebimentosPaciente([]);
      return;
    }
    const registro = registrosFinanceiro.find((x) => x.id === registroFinanceiroId);
    if (!registro?.paciente_id) {
      setHistoricoRecebimentosPaciente([]);
      return;
    }
    let cancelado = false;
    setCarregandoHistoricoRecebimentos(true);
    const filtro = registro.contrato_id
      ? `paciente_id = "${registro.paciente_id}" && contrato_id = "${registro.contrato_id}"`
      : `paciente_id = "${registro.paciente_id}"`;
    recebimentosSvc.listar(200, { filter: filtro, sort: '-mes' })
      .then((lista) => { if (!cancelado) setHistoricoRecebimentosPaciente(lista || []); })
      .catch(() => { if (!cancelado) toast.error('Erro ao carregar o histórico de recebimentos deste paciente.'); })
      .finally(() => { if (!cancelado) setCarregandoHistoricoRecebimentos(false); });
    return () => { cancelado = true; };
  }, [isOpen, origemTipo, codigoFinanceiroSelecionado, registroFinanceiroId, registrosFinanceiro]);

  // Troca de modelo (contrato, proposta, profissional, paciente ou
  // financeiro) ou de registro limpa os campos extras dinâmicos e o
  // Aditivo escolhido — evita enviar dado de um modelo/registro anterior.
  useEffect(() => {
    setCamposExtras({});
    setAditivoEscolhidoId('');
  }, [modeloContratoEscolhido, modeloPropostaEscolhido, modeloProfissionalEscolhido, modeloPacienteEscolhido, modeloFinanceiroEscolhido, origemId, registroFinanceiroId]);

  // FASE 2 (origem Paciente) — troca de paciente ou de modelo limpa a
  // seleção de Contrato/Profissional relacionados (nunca deixa vazamento
  // de um paciente/modelo anterior — mesma garantia explícita pedida pelo
  // PO desta Fase: "nenhum campo/lista de um paciente anterior pode
  // persistir num novo documento").
  useEffect(() => {
    setContratoPacienteEscolhidoId('');
    setProfissionalPacienteEscolhidoId('');
  }, [origemId, modeloPacienteEscolhido]);

  // FASE 2 (origem Paciente) — Contratos do Paciente selecionado, só para
  // os 5 modelos de `MODELOS_COM_CONTRATO_RELACIONADO`. Mesmo padrão já
  // usado em `pages/pacienteWorkspace/tabs/ComercialTab.jsx` para o mesmo
  // fim (`contratosSvc.listar({ filter: 'paciente_id = "ID"' })`) — nenhuma
  // consulta paralela nova.
  useEffect(() => {
    if (!isOpen || origemTipo !== ORIGEM.PACIENTE || !origemId || !MODELOS_COM_CONTRATO_RELACIONADO.has(codigoPacienteSelecionado)) {
      setContratosDoPaciente([]);
      return;
    }
    let cancelado = false;
    setCarregandoContratosPaciente(true);
    contratosSvc.listar({ filter: `paciente_id = "${origemId}"`, sort: 'numero' })
      .then((lista) => { if (!cancelado) setContratosDoPaciente(lista || []); })
      .catch(() => {
        if (!cancelado) toast.error('Erro ao carregar os Contratos deste Paciente.');
      })
      .finally(() => { if (!cancelado) setCarregandoContratosPaciente(false); });
    return () => { cancelado = true; };
  }, [isOpen, origemTipo, origemId, codigoPacienteSelecionado]);

  // FASE 2 (origem Paciente) — Cuidadoras ativas para a seleção manual de
  // Profissional/Enfermeiro relacionado, só para os modelos que precisam
  // (obrigatória ou opcionalmente). Mesma DAL já usada pela origem
  // Profissional (`cuidadorasSvc.listarAtivas`) — nenhuma consulta nova.
  useEffect(() => {
    const precisaDeProfissional = MODELOS_COM_PROFISSIONAL_OBRIGATORIO.has(codigoPacienteSelecionado)
      || MODELOS_COM_PROFISSIONAL_OPCIONAL.has(codigoPacienteSelecionado);
    if (!isOpen || origemTipo !== ORIGEM.PACIENTE || !precisaDeProfissional) {
      setCuidadorasAtivas([]);
      return;
    }
    let cancelado = false;
    setCarregandoCuidadorasPaciente(true);
    cuidadorasSvc.listarAtivas({ sort: 'nome' })
      .then((lista) => { if (!cancelado) setCuidadorasAtivas(lista || []); })
      .catch(() => {
        if (!cancelado) toast.error('Erro ao carregar as Cuidadoras/Profissionais ativas.');
      })
      .finally(() => { if (!cancelado) setCarregandoCuidadorasPaciente(false); });
    return () => { cancelado = true; };
  }, [isOpen, origemTipo, codigoPacienteSelecionado]);

  // FASE 2 (origem Paciente) — auto-seleção do Contrato quando existe
  // exatamente 1 (regra explícita do PO: 0 → em branco, 1 → automático,
  // >1 → seleção manual obrigatória, NUNCA escolhido silenciosamente).
  useEffect(() => {
    if (contratosDoPaciente.length === 1) {
      setContratoPacienteEscolhidoId(contratosDoPaciente[0].id);
    }
  }, [contratosDoPaciente]);

  // Troca do modelo "Em branco" limpa o formulário genérico pré-preenchido.
  useEffect(() => {
    setContextoFormulario({});
    setErrosFormulario([]);
  }, [modeloEmBrancoEscolhido]);

  // Lista de Aditivos do Contrato selecionado — só quando o modelo
  // escolhido é "Aditivo Contratual" (item 4 do cabeçalho).
  useEffect(() => {
    if (!isOpen || origemTipo !== ORIGEM.CONTRATO || codigoContratoSelecionado !== CODIGO_ADITIVO_CONTRATUAL || !origemId) {
      setAditivosDoContrato([]);
      return;
    }
    let cancelado = false;
    setCarregandoAditivos(true);
    aditivosSvc.listarPorContrato(origemId)
      .then((lista) => { if (!cancelado) setAditivosDoContrato(lista || []); })
      .catch(() => {
        if (!cancelado) toast.error('Erro ao carregar os Aditivos deste Contrato.');
      })
      .finally(() => { if (!cancelado) setCarregandoAditivos(false); });
    return () => { cancelado = true; };
  }, [isOpen, origemTipo, origemId, codigoContratoSelecionado]);

  const registrosDaOrigem = origemTipo === ORIGEM.CONTRATO
    ? registrosContrato
    : origemTipo === ORIGEM.PROFISSIONAL
    ? registrosProfissional
    : origemTipo === ORIGEM.PACIENTE
    ? registrosPaciente
    : registrosProposta;
  const registroSelecionado = registrosDaOrigem.find((r) => r.id === origemId) || null;
  const aditivoSelecionado = aditivosDoContrato.find((a) => a.id === aditivoEscolhidoId) || null;
  const contratoPacienteSelecionado = contratosDoPaciente.find((c) => c.id === contratoPacienteEscolhidoId) || null;
  const profissionalPacienteSelecionado = cuidadorasAtivas.find((c) => c.id === profissionalPacienteEscolhidoId) || null;
  // FASE 3 (origem Financeiro) — o Registro tem tipo dinâmico por modelo
  // (Recebimento/Pagamento/Contrato), por isso NÃO entra no `registrosDaOrigem`
  // genérico acima (que assume 1 tipo fixo de registro por origem).
  const registroFinanceiroSelecionado = registrosFinanceiro.find((r) => r.id === registroFinanceiroId) || null;
  const recebimentoConfirmadoSelecionado = recebimentosConfirmados.find((r) => r.id === recebimentoConfirmadoId) || null;
  // Prestação de Contas — linhas reais da tabela historicoPagamentos,
  // derivadas de historicoRecebimentosPaciente (recebimentos_clientes do
  // mesmo paciente/contrato) — nunca texto manual, nunca a coleção
  // historico_pagamentos (outro domínio).
  const historicoRecebimentosPrestacaoContasLinhas = historicoRecebimentosPaciente.map((h) => ({
    mes: formatarMesAnoExtenso(h.mes),
    faturado: formatCurrency(h.valor_receber ?? 0),
    pago: formatCurrency(h.total_recebido ?? 0),
    dataPgto: h.data_vencimento ? formatDate(h.data_vencimento) : '—',
    status: h.status === 'recebido' ? 'Ok' : h.status === 'parcial' ? 'Parcial' : 'Pendente',
  }));

  const handleCampoExtraChange = (e) => {
    const { name, value } = e.target;
    setCamposExtras((prev) => ({ ...prev, [name]: value }));
  };

  // ── Validação de completude do formulário (não é validação de negócio —
  // apenas garante que os campos exigidos pelo próprio formulário foram
  // preenchidos antes de avançar).
  const validarOrigem = async () => {
    if (!origemTipo) return 'Selecione a origem (Contrato, Proposta, Profissional, Paciente, Financeiro ou Em branco).';
    if (origemTipo === ORIGEM.EM_BRANCO) {
      return modeloEmBrancoEscolhido ? true : 'Selecione o modelo do documento em branco.';
    }
    // FASE 3 (origem Financeiro) — ordem INVERSA das outras origens: o
    // Tipo de Documento é escolhido ANTES do Registro (o Registro varia de
    // coleção conforme o modelo — regra explícita do PO, ver comentário de
    // `modeloFinanceiroEscolhido`).
    if (origemTipo === ORIGEM.FINANCEIRO) {
      if (!modeloFinanceiroEscolhido) return 'Selecione o tipo de documento a gerar.';
      if (!registroFinanceiroId) return `Selecione o ${rotuloCampoRegistroFinanceiro(codigoFinanceiroSelecionado)} correspondente.`;
      return true;
    }
    if (!origemId) return 'Selecione o registro específico.';
    if (origemTipo === ORIGEM.CONTRATO && !modeloContratoEscolhido) return 'Selecione o tipo de documento a gerar.';
    if (origemTipo === ORIGEM.PROPOSTA && !modeloPropostaEscolhido) return 'Selecione o tipo de documento a gerar.';
    if (origemTipo === ORIGEM.PROFISSIONAL && !modeloProfissionalEscolhido) return 'Selecione o tipo de documento a gerar.';
    if (origemTipo === ORIGEM.PACIENTE && !modeloPacienteEscolhido) return 'Selecione o tipo de documento a gerar.';
    return true;
  };

  const validarDetalhes = async () => {
    if (origemTipo === ORIGEM.EM_BRANCO) {
      const codigoBlank = modeloSelecionadoEmBranco?.codigo;
      // FASE 4 — os 4 modelos institucionais têm campos REALMENTE
      // obrigatórios (Matriz Central), diferente do formulário genérico
      // "Em branco" (onde tudo é opcional) — mesmo princípio de validação
      // de Profissional/Paciente/Financeiro.
      if (codigoBlank && CODIGOS_BLANK_MATRIZ.has(codigoBlank)) {
        const modeloMatriz = obterModeloPorCodigo(codigoBlank);
        const listaDoModelo = CAMPOS_LISTA_BLANK[codigoBlank] || {};
        const chavesRequeridas = modeloMatriz?.requiredFields || [];
        const chavesEscalares = chavesRequeridas.filter((chave) => !listaDoModelo[chave]);
        const faltandoEscalares = chavesEscalares.filter((chave) => !String(camposExtras[chave] ?? '').trim());
        if (faltandoEscalares.length > 0) {
          const rotulos = faltandoEscalares.map((chave) => METADADOS_CAMPO_BLANK[chave]?.label || chave);
          return `Preencha: ${rotulos.join(', ')}.`;
        }
        const chavesLista = chavesRequeridas.filter((chave) => listaDoModelo[chave]);
        for (const chave of chavesLista) {
          const linhas = Array.isArray(camposExtras[chave]) ? camposExtras[chave] : [];
          if (linhas.length === 0) return `Adicione ao menos uma linha em "${listaDoModelo[chave].label}".`;
        }
        return true;
      }
      // Todos os campos são opcionais no modo em branco genérico — só
      // bloqueia JSON inválido em campo de lista (erro reportado pelo Form
      // Renderer).
      if (errosFormulario.length > 0) return errosFormulario.map((e) => e.mensagem).join('; ');
      return true;
    }
    if (origemTipo === ORIGEM.CONTRATO && codigoContratoSelecionado) {
      if (codigoContratoSelecionado === CODIGO_ADITIVO_CONTRATUAL) {
        return aditivoEscolhidoId ? true : 'Selecione o Aditivo cujas alterações serão documentadas.';
      }
      // FASE 4 — Ordem de Serviço / Declaração de Prestação de Serviços:
      // campos exclusivamente da Matriz Central, nunca de
      // CAMPOS_EXTRAS_POR_CODIGO (tabela legada, intocada para os 9
      // modelos originais).
      if (CODIGOS_CONTRATO_MATRIZ.has(codigoContratoSelecionado)) {
        const modeloMatriz = obterModeloPorCodigo(codigoContratoSelecionado);
        const chaves = modeloMatriz?.requiredFields || [];
        const faltando = chaves.filter((chave) => !String(camposExtras[chave] ?? '').trim());
        if (faltando.length > 0) {
          const rotulos = faltando.map((chave) => METADADOS_CAMPO_CONTRATO_MATRIZ[chave]?.label || chave);
          return `Preencha: ${rotulos.join(', ')}.`;
        }
        return true;
      }
      const campos = CAMPOS_EXTRAS_POR_CODIGO[codigoContratoSelecionado] || [];
      const faltando = campos.filter((c) => !String(camposExtras[c.chave] ?? '').trim());
      if (faltando.length > 0) return `Preencha: ${faltando.map((c) => c.label).join(', ')}.`;
      return true;
    }
    if (origemTipo === ORIGEM.PROPOSTA && codigoPropostaSelecionado) {
      const campos = CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO[codigoPropostaSelecionado] || [];
      const faltando = campos.filter((c) => !String(camposExtras[c.chave] ?? '').trim());
      if (faltando.length > 0) return `Preencha: ${faltando.map((c) => c.label).join(', ')}.`;
    }
    if (origemTipo === ORIGEM.PROFISSIONAL && codigoProfissionalSelecionado) {
      // Conjunto de campos vem exclusivamente da Matriz Central — nunca
      // relistado aqui (ver comentário de `METADADOS_CAMPO_PROFISSIONAL`).
      const modeloMatriz = obterModeloPorCodigo(codigoProfissionalSelecionado);
      const chavesCampo = (modeloMatriz?.requiredFields || []).filter((chave) => !CAMPOS_LISTA_PROFISSIONAL[chave]);
      const faltandoEscalares = chavesCampo.filter((chave) => !String(camposExtras[chave] ?? '').trim());
      if (faltandoEscalares.length > 0) {
        const rotulos = faltandoEscalares.map((chave) => METADADOS_CAMPO_PROFISSIONAL[chave]?.label || chave);
        return `Preencha: ${rotulos.join(', ')}.`;
      }
      const chavesLista = (modeloMatriz?.requiredFields || []).filter((chave) => CAMPOS_LISTA_PROFISSIONAL[chave]);
      for (const chave of chavesLista) {
        const linhas = Array.isArray(camposExtras[chave]) ? camposExtras[chave] : [];
        if (linhas.length === 0) return `Adicione ao menos uma linha em "${CAMPOS_LISTA_PROFISSIONAL[chave].label}".`;
      }
    }
    if (origemTipo === ORIGEM.PACIENTE && codigoPacienteSelecionado) {
      // Conjunto de campos vem exclusivamente da Matriz Central — nunca
      // relistado aqui (mesmo princípio de Profissional). Campos-lista são
      // resolvidos por (código, chave) — ver comentário de
      // `CAMPOS_LISTA_PACIENTE`.
      const listaDoModelo = CAMPOS_LISTA_PACIENTE[codigoPacienteSelecionado] || {};
      const chavesRequeridas = modeloMatrizPaciente?.requiredFields || [];
      const chavesEscalares = chavesRequeridas.filter((chave) => !listaDoModelo[chave]);
      const faltandoEscalares = chavesEscalares.filter((chave) => !String(camposExtras[chave] ?? '').trim());
      if (faltandoEscalares.length > 0) {
        const rotulos = faltandoEscalares.map((chave) => METADADOS_CAMPO_PACIENTE[chave]?.label || chave);
        return `Preencha: ${rotulos.join(', ')}.`;
      }
      const chavesLista = chavesRequeridas.filter((chave) => listaDoModelo[chave]);
      for (const chave of chavesLista) {
        const linhas = Array.isArray(camposExtras[chave]) ? camposExtras[chave] : [];
        if (linhas.length === 0) return `Adicione ao menos uma linha em "${listaDoModelo[chave].label}".`;
      }
      // Profissional/Enfermeiro relacionado — obrigatório só para
      // checklist-assistencial/evolucao-enfermagem (Field.obrigatorio=true
      // na árvore publicada, ver `MODELOS_COM_PROFISSIONAL_OBRIGATORIO`).
      if (MODELOS_COM_PROFISSIONAL_OBRIGATORIO.has(codigoPacienteSelecionado) && !profissionalPacienteEscolhidoId) {
        return 'Selecione o Profissional/Cuidadora do plantão.';
      }
      // Contrato relacionado — quando o Paciente tem mais de um Contrato, a
      // seleção é obrigatória e explícita (nunca escolhida silenciosamente
      // — regra do PO).
      if (MODELOS_COM_CONTRATO_RELACIONADO.has(codigoPacienteSelecionado) && contratosDoPaciente.length > 1 && !contratoPacienteEscolhidoId) {
        return 'Este Paciente tem mais de um Contrato — selecione qual Contrato está relacionado a este documento.';
      }
    }
    if (origemTipo === ORIGEM.FINANCEIRO && codigoFinanceiroSelecionado) {
      // Conjunto de campos vem exclusivamente da Matriz Central — nunca
      // relistado aqui (mesmo princípio de Profissional/Paciente). Campos-
      // lista são resolvidos por (código, chave) — ver comentário de
      // `CAMPOS_LISTA_FINANCEIRO`.
      const listaDoModelo = CAMPOS_LISTA_FINANCEIRO[codigoFinanceiroSelecionado] || {};
      const chavesRequeridas = modeloMatrizFinanceiro?.requiredFields || [];
      const chavesEscalares = chavesRequeridas.filter((chave) => !listaDoModelo[chave]);
      const faltandoEscalares = chavesEscalares.filter((chave) => !String(camposExtras[chave] ?? '').trim());
      if (faltandoEscalares.length > 0) {
        const rotulos = faltandoEscalares.map((chave) => METADADOS_CAMPO_FINANCEIRO[chave]?.label || chave);
        return `Preencha: ${rotulos.join(', ')}.`;
      }
      const chavesLista = chavesRequeridas.filter((chave) => listaDoModelo[chave]);
      for (const chave of chavesLista) {
        const linhas = Array.isArray(camposExtras[chave]) ? camposExtras[chave] : [];
        if (linhas.length === 0) return `Adicione ao menos uma linha em "${listaDoModelo[chave].label}".`;
      }
      // Recibo de Pagamento (ATENÇÃO ESPECIAL do PO) — nunca gerar sem
      // recebimento confirmado; nunca escolher a competência silenciosamente
      // quando há mais de uma.
      if (codigoFinanceiroSelecionado === 'recibo-pagamento') {
        if (carregandoRecebimentosConfirmados) return 'Aguarde a verificação dos recebimentos confirmados deste Contrato.';
        if (recebimentosConfirmados.length === 0) {
          return 'Não há recebimento confirmado (status "recebido") para este Contrato — não é possível gerar o Recibo de Pagamento sem prova real de pagamento.';
        }
        if (!recebimentoConfirmadoId) {
          return 'Este Contrato tem mais de uma competência com recebimento confirmado — selecione qual competência este recibo documenta.';
        }
      }
    }
    return true;
  };

  const steps = [
    { ...STEPS_DEF[0], validate: validarOrigem },
    { ...STEPS_DEF[1], validate: validarDetalhes },
    { ...STEPS_DEF[2] },
  ];

  // ── Submissão final — único ponto de chamada a
  // documentGenerationService.gerarDocumento.
  const handleSubmit = async () => {
    setErro(null);

    const selecaoValida = origemTipo === ORIGEM.EM_BRANCO
      ? !!modeloSelecionadoEmBranco
      : origemTipo === ORIGEM.FINANCEIRO
      ? (!!modeloSelecionadoFinanceiro
        && !!registroFinanceiroSelecionado
        && (codigoFinanceiroSelecionado !== 'recibo-pagamento' || !!recebimentoConfirmadoSelecionado))
      : (!!registroSelecionado
        && (origemTipo !== ORIGEM.CONTRATO || !!modeloSelecionadoContrato)
        && (origemTipo !== ORIGEM.PROPOSTA || !!modeloSelecionadoProposta)
        && (origemTipo !== ORIGEM.PROFISSIONAL || !!modeloSelecionadoProfissional)
        && (origemTipo !== ORIGEM.PACIENTE || !!modeloSelecionadoPaciente));
    if (!selecaoValida) {
      // Guarda de consistência do próprio formulário (ex.: a lista recarregou
      // e o registro selecionado sumiu) — não é uma regra de negócio.
      const msg = 'A seleção ficou inconsistente. Volte à primeira etapa e selecione novamente.';
      setErro(msg);
      toast.error(msg);
      return;
    }

    setGerando(true);
    try {
      let mapper;
      let codigoSdp;
      let nomeTemplateLegado;
      let extras;
      let paramsOrigem;

      if (origemTipo === ORIGEM.EM_BRANCO) {
        // "Documento em Branco" — ver bloco dedicado no cabeçalho do arquivo.
        codigoSdp = modeloSelecionadoEmBranco.codigo;
        nomeTemplateLegado = modeloSelecionadoEmBranco.nome;
        mapper = obterMapper(codigoSdp);

        if (CODIGOS_BLANK_MATRIZ.has(codigoSdp)) {
          // FASE 4 — os 4 modelos institucionais: extras construídos
          // EXPLICITAMENTE a partir da Matriz Central (requiredFields +
          // optionalFields), mesmo padrão de Profissional/Paciente/
          // Financeiro — nunca via `FormularioContextoAutomatico`/catálogo
          // genérico (não usado para estes 4 códigos). Cada chave sai com
          // um default TIPADO ('' escalar / [] lista) mesmo quando o
          // usuário não tocou o campo, para nunca deixar `exigirExtras`
          // lançar por uma chave opcional intocada.
          const modeloMatriz = obterModeloPorCodigo(codigoSdp);
          const listaDoModelo = CAMPOS_LISTA_BLANK[codigoSdp] || {};
          const chavesTodas = [
            ...(modeloMatriz?.requiredFields || []),
            ...(modeloMatriz?.optionalFields || []),
          ];
          const extrasManuais = {};
          for (const chave of chavesTodas) {
            extrasManuais[chave] = listaDoModelo[chave]
              ? (Array.isArray(camposExtras[chave]) ? camposExtras[chave] : [])
              : (camposExtras[chave] ?? '');
          }
          extras = extrasManuais;
        } else {
          // Extras vazios TIPADOS a partir do CATALOGO do template ('' para
          // escalar, [] para lista) — satisfaz o `exigirExtras` do mapper e o
          // Placeholder Engine sem inventar nenhum dado. `empresa` nunca é
          // input do usuário (vem da marca, SC-FUND-02).
          // FASE 4 (2026-09-11): a construção saiu daqui para
          // `context-builder/extrasEmBranco.js`. Ela vivia triplicada — aqui e
          // copiada byte a byte em dois testes fim a fim — e derivava os extras
          // só do CATÁLOGO do template (a saída), ignorando o contrato de
          // ENTRADA do mapper. Foi assim que a emissão em branco do
          // `recibo-pagamento` quebrou quando a decisão do PO de 31/08 passou a
          // exigir `valorRecebidoConfirmado`, chave que não existe no catálogo.
          const extrasVazios = await construirExtrasEmBranco(codigoSdp);

          // Valores opcionalmente pré-preenchidos no Form Renderer genérico —
          // achatados por namespace, mesmo padrão do ContratoViewModal
          // (BUG-SDP-001).
          const extrasForm = Object.assign({}, ...Object.values(contextoFormulario));
          extras = { ...extrasVazios, ...extrasForm };

          // Bloco de assinatura: linhas impressas normalmente (para assinar à
          // mão) — nunca um bloco vazio/omitido. Repetido aqui porque
          // `extrasForm` pode sobrescrever `signatarios` com lista vazia.
          if ('signatarios' in extras && (!Array.isArray(extras.signatarios) || extras.signatarios.length === 0)) {
            extras.signatarios = construirSignatariosPadrao({});
          }
        }

        paramsOrigem = {
          emBranco: true,
          titulo: titulo || `${modeloSelecionadoEmBranco.nome} (em branco)`,
        };
      } else if (origemTipo === ORIGEM.CONTRATO) {
        codigoSdp = modeloSelecionadoContrato.codigo;
        nomeTemplateLegado = modeloSelecionadoContrato.nome;
        mapper = obterMapper(codigoSdp);

        if (CODIGOS_CONTRATO_MATRIZ.has(codigoSdp)) {
          // FASE 4 — Ordem de Serviço / Declaração de Prestação de
          // Serviços: extras construídos EXPLICITAMENTE a partir da
          // Matriz Central (mesmo padrão de Profissional/Paciente/
          // Financeiro), nunca de CAMPOS_EXTRAS_POR_CODIGO. Nenhum dos 2
          // usa `signatarios`/testemunhas (ver regrasCompatibilidade na
          // Matriz Central) — por isso, ao contrário dos outros 9 modelos
          // de Contrato, `extras` não é função e não chama
          // `construirSignatariosPadrao`.
          const modeloMatriz = obterModeloPorCodigo(codigoSdp);
          const chavesTodas = [
            ...(modeloMatriz?.requiredFields || []),
            ...(modeloMatriz?.optionalFields || []),
          ];
          const extrasManuais = {};
          for (const chave of chavesTodas) {
            extrasManuais[chave] = camposExtras[chave] ?? '';
          }
          extras = extrasManuais;

          paramsOrigem = {
            contratoId: registroSelecionado.id,
            pacienteId: registroSelecionado.paciente_id,
            titulo: titulo || `${modeloSelecionadoContrato.nome} — ${registroSelecionado.numero || registroSelecionado.id}`,
          };
        } else {
          // Campos "de sempre" do modelo original — preservados como antes.
          const extrasBase = codigoSdp === CODIGO_CONTRATO_PARTICULAR
            ? (() => {
                const { numero, ano } = extrairNumeroEAno(registroSelecionado.numero);
                return { numero, ano, valorDiario: registroSelecionado.valor_diario ?? 0 };
              })()
            : {};

          // Extras específicos do modelo: "Aditivo Contratual" vem do Aditivo
          // já cadastrado escolhido (item 4 do cabeçalho); os demais, dos
          // campos dinâmicos da Etapa "Detalhes".
          const extrasEspecificos = codigoSdp === CODIGO_ADITIVO_CONTRATUAL
            ? { alteracoesDescricao: aditivoSelecionado?.alteracoes || '' }
            : { ...camposExtras };

          // extras como função: nome do responsável financeiro vem do MESMO
          // `contextoRaw.responsavel_financeiro` já resolvido pelo Context
          // Builder oficial (DEC-009) — nunca uma busca paralela.
          extras = (contextoRaw) => ({
            ...extrasBase,
            ...extrasEspecificos,
            signatarios: construirSignatariosPadrao({
              nomeContratante: contextoRaw?.responsavel_financeiro?.nome || '',
              nomeTestemunha2,
            }),
          });

          paramsOrigem = {
            contratoId: registroSelecionado.id,
            pacienteId: registroSelecionado.paciente_id,
            leadId: registroSelecionado.lead_id || null,
            titulo: titulo || `${modeloSelecionadoContrato.nome} — ${registroSelecionado.numero || registroSelecionado.id}`,
          };
        }
      } else if (origemTipo === ORIGEM.PROFISSIONAL) {
        // Profissional (FASE 1, SDP-PO-013) — modelo dinâmico do Registry,
        // filtrado pela Matriz Central (sourceType=profissional). Extras:
        //   - campos manuais digitados na Etapa "Detalhes" (`camposExtras`,
        //     conjunto vem de `obterModeloPorCodigo(...).requiredFields`,
        //     nunca relistado aqui);
        //   - empresaNomeFantasia/empresaRazaoSocial/empresaCnpj resolvidos
        //     automaticamente da marca da organização (`resolverMarcaOrganizacao`,
        //     carregada uma vez ao entrar nesta origem) — nunca digitados
        //     pelo usuário. Passar as 3 chaves sempre é seguro mesmo para
        //     modelos cujo mapper não as exige (`exigirExtras` só valida as
        //     chaves que o mapper realmente lista).
        //   - `signatarios` montado por `montarSignatariosProfissional`
        //     (nenhum dos 8 mappers constrói o array sozinho — todos exigem
        //     `extras.signatarios` pronto, ver cabeçalho do helper).
        codigoSdp = modeloSelecionadoProfissional.codigo;
        nomeTemplateLegado = modeloSelecionadoProfissional.nome;
        mapper = obterMapper(codigoSdp);

        extras = {
          empresaNomeFantasia: marcaOrganizacao?.companyName || '',
          empresaRazaoSocial: marcaOrganizacao?.legalName || '',
          empresaCnpj: marcaOrganizacao?.cnpj || '',
          ...camposExtras,
          signatarios: montarSignatariosProfissional(registroSelecionado, {
            assinantesInstitucionais: assinantesInstitucionaisProfissional,
          }),
        };

        paramsOrigem = {
          profissionalId: registroSelecionado.id,
          titulo: titulo || `${modeloSelecionadoProfissional.nome} — ${registroSelecionado.nome || registroSelecionado.id}`,
        };
      } else if (origemTipo === ORIGEM.PACIENTE) {
        // Paciente (FASE 2, SDP-PO-013) — modelo dinâmico do Registry,
        // filtrado pela Matriz Central (sourceType=paciente). Extras
        // construídas EXPLICITAMENTE iterando requiredFields+optionalFields
        // (nunca um spread cego de `camposExtras`) — cada chave sai com um
        // default TIPADO ('' escalar / [] lista) mesmo quando o usuário não
        // tocou o campo, para nunca deixar `exigirExtras` lançar por uma
        // chave opcional intocada (ex.: `requisitosEspeciais` de
        // solicitacao-cobertura).
        codigoSdp = modeloSelecionadoPaciente.codigo;
        nomeTemplateLegado = modeloSelecionadoPaciente.nome;
        mapper = obterMapper(codigoSdp);

        const listaDoModelo = CAMPOS_LISTA_PACIENTE[codigoSdp] || {};
        const chavesTodas = [
          ...(modeloMatrizPaciente?.requiredFields || []),
          ...(modeloMatrizPaciente?.optionalFields || []),
        ];
        const extrasManuais = {};
        for (const chave of chavesTodas) {
          extrasManuais[chave] = listaDoModelo[chave]
            ? (Array.isArray(camposExtras[chave]) ? camposExtras[chave] : [])
            : (camposExtras[chave] ?? '');
        }

        // `pacienteIdade` (3 modelos) — CALCULADA via `calcularIdade()`
        // (`lib/dateUtils.js`), nunca pedida ao usuário. `registroSelecionado`
        // É o próprio registro do Paciente selecionado (origem = Paciente),
        // então `data_nascimento` já está disponível aqui sem consulta
        // adicional.
        if (MODELOS_COM_IDADE_CALCULADA.has(codigoSdp)) {
          const idade = calcularIdade(registroSelecionado?.data_nascimento);
          extrasManuais.pacienteIdade = idade != null ? String(idade) : '';
        }

        // `empresaNomeFantasia` (3 modelos) — resolvida automaticamente da
        // marca da organização (mesmo padrão da Fase 1), nunca digitada.
        if (MODELOS_COM_EMPRESA_AUTOMATICA.has(codigoSdp)) {
          extrasManuais.empresaNomeFantasia = marcaOrganizacao?.companyName || '';
        }

        // extras como função: `signatarios` (15 dos 16 modelos — o 16º,
        // plano-assistencial, não lê essa chave, receber é inofensivo)
        // depende de `contextoRaw.profissional`/`contextoRaw.responsavel`,
        // já resolvidos pelo Context Builder oficial a partir de
        // `pacienteId`/`profissionalId` — nunca uma busca paralela (mesmo
        // padrão de Contrato/Proposta acima).
        extras = (contextoRaw) => ({
          ...extrasManuais,
          signatarios: montarSignatariosPaciente(contextoRaw, {
            enfermeiroNome: extrasManuais.enfermeiroNome || '',
          }),
        });

        paramsOrigem = {
          pacienteId: registroSelecionado.id,
          origemPaciente: true,
          // Contrato/Profissional relacionados — só para os modelos que
          // realmente usam (ver `MODELOS_COM_CONTRATO_RELACIONADO`/
          // `MODELOS_COM_PROFISSIONAL_*`); `null` nos demais, nunca um id
          // de uma seleção que não se aplica a este modelo.
          contratoId: MODELOS_COM_CONTRATO_RELACIONADO.has(codigoSdp) ? (contratoPacienteEscolhidoId || null) : null,
          profissionalId: (MODELOS_COM_PROFISSIONAL_OBRIGATORIO.has(codigoSdp) || MODELOS_COM_PROFISSIONAL_OPCIONAL.has(codigoSdp))
            ? (profissionalPacienteEscolhidoId || null)
            : null,
          titulo: titulo || `${modeloSelecionadoPaciente.nome} — ${registroSelecionado.nome || registroSelecionado.id}`,
        };
      } else if (origemTipo === ORIGEM.FINANCEIRO) {
        // Financeiro (FASE 3, SDP-PO-013) — cada um dos 7 modelos usa a
        // amarração e o fato gerador INDIVIDUAIS documentados na Matriz
        // Central (nunca uma regra genérica "Financeiro → X"). Prioridade
        // de dados (regra explícita do PO): 1) registro financeiro
        // selecionado, 2) relacionamentos reais resolvidos a partir dele,
        // 3) Context Builder (via pacienteId/contratoId/profissionalId,
        // resolvidos a seguir), 4) dados derivados, 5) campos manuais
        // (`camposExtras`, só o que sobrou depois de tudo isso).
        codigoSdp = modeloSelecionadoFinanceiro.codigo;
        nomeTemplateLegado = modeloSelecionadoFinanceiro.nome;
        mapper = obterMapper(codigoSdp);

        const r = registroFinanceiroSelecionado;
        const hoje = new Date().toLocaleDateString('pt-BR');

        if (codigoSdp === 'demonstrativo-financeiro') {
          extras = {
            mesAno: formatarMesAnoExtenso(r.mes),
            totalDoMes: r.valor_receber ?? 0,
            valorFaturado: r.valor_receber ?? 0,
            valorPago: r.total_recebido ?? 0,
            saldo: r.saldo_receber ?? 0,
            situacao: formatarSituacaoRecebimento(r),
            dataPagamento: camposExtras.dataPagamento || '',
            observacoes: camposExtras.observacoes || r.descricao || '',
            servicos: Array.isArray(camposExtras.servicos) ? camposExtras.servicos : [],
            signatarios: Array.isArray(camposExtras.signatarios) ? camposExtras.signatarios : [],
          };
          paramsOrigem = {
            pacienteId: r.paciente_id || null,
            contratoId: r.contrato_id || null,
            origemFinanceiro: true,
            titulo: titulo || `${modeloSelecionadoFinanceiro.nome} — ${formatarMesAnoExtenso(r.mes)}`,
          };
        } else if (codigoSdp === 'recibo-pagamento-prestador') {
          // Distinção mantida (regra do PO): a origem é o Pagamento — o
          // Profissional é dado RELACIONADO resolvido via cuidadora_id,
          // nunca tratado como origem Profissional (ver `origemFinanceiro`
          // no `documentGenerationService.js`, checado ANTES do fallback
          // de `profissionalId` para os papéis de RH).
          extras = {
            mesAno: formatarMesAnoExtenso(r.mes),
            valor: r.valor_pagamento ?? 0,
            dataPagamento: r.data_pagamento ? formatDate(r.data_pagamento) : '',
            periodo: camposExtras.periodo || '',
            quantidadePlantoes: camposExtras.quantidadePlantoes || '',
            valorPorExtenso: camposExtras.valorPorExtenso || '',
            chavePix: camposExtras.chavePix || '',
          };
          paramsOrigem = {
            profissionalId: r.cuidadora_id || null,
            origemFinanceiro: true,
            titulo: titulo || `${modeloSelecionadoFinanceiro.nome} — ${formatarMesAnoExtenso(r.mes)}`,
          };
        } else if (codigoSdp === 'cobranca') {
          extras = {
            dataEmissao: camposExtras.dataEmissao || (r.data_vencimento ? formatDate(r.data_vencimento) : hoje),
            representanteEmpresa: camposExtras.representanteEmpresa || '',
            valoresEmAberto: Array.isArray(camposExtras.valoresEmAberto) ? camposExtras.valoresEmAberto : [],
          };
          paramsOrigem = {
            pacienteId: r.paciente_id || null,
            contratoId: r.contrato_id || null,
            origemFinanceiro: true,
            titulo: titulo || `${modeloSelecionadoFinanceiro.nome} — ${r.expand?.paciente_id?.nome || formatarMesAnoExtenso(r.mes)}`,
          };
        } else if (codigoSdp === 'prestacao-contas') {
          extras = {
            mesAno: formatarMesAnoExtenso(r.mes),
            saldoEmAberto: r.saldo_receber ?? 0,
            observacoes: camposExtras.observacoes || '',
            dataEmissao: camposExtras.dataEmissao || hoje,
            // Histórico REAL derivado de recebimentos_clientes do mesmo
            // paciente/contrato (ver `historicoRecebimentosPrestacaoContasLinhas`) —
            // nunca a coleção historico_pagamentos (outro domínio, colisão
            // de nome resolvida na Matriz Central).
            historicoPagamentos: historicoRecebimentosPrestacaoContasLinhas,
          };
          paramsOrigem = {
            pacienteId: r.paciente_id || null,
            contratoId: r.contrato_id || null,
            origemFinanceiro: true,
            titulo: titulo || `${modeloSelecionadoFinanceiro.nome} — ${formatarMesAnoExtenso(r.mes)}`,
          };
        } else if (codigoSdp === 'nota-debito') {
          extras = {
            numero: camposExtras.numero || '',
            dataEmissao: camposExtras.dataEmissao || hoje,
            mesAno: camposExtras.mesAno || '',
            itens: Array.isArray(camposExtras.itens) ? camposExtras.itens : [],
            vencimentoTexto: camposExtras.vencimentoTexto || '',
          };
          paramsOrigem = {
            contratoId: r.id,
            pacienteId: r.paciente_id || null,
            origemFinanceiro: true,
            titulo: titulo || `${modeloSelecionadoFinanceiro.nome} — ${r.numero || r.id}`,
          };
        } else if (codigoSdp === 'fatura-servicos') {
          extras = {
            numero: camposExtras.numero || '',
            mesAno: camposExtras.mesAno || '',
            dataEmissao: camposExtras.dataEmissao || hoje,
            chavePix: camposExtras.chavePix || '',
            banco: camposExtras.banco || '',
            agenciaConta: camposExtras.agenciaConta || '',
          };
          paramsOrigem = {
            contratoId: r.id,
            pacienteId: r.paciente_id || null,
            origemFinanceiro: true,
            titulo: titulo || `${modeloSelecionadoFinanceiro.nome} — ${r.numero || r.id}`,
          };
        } else if (codigoSdp === 'recibo-pagamento') {
          // ATENÇÃO ESPECIAL (DECISÃO DO PO 2026-08-31, evoluída nesta
          // Fase): NUNCA gerar sem recebimento confirmado — `validarDetalhes`
          // já bloqueia o avanço da Etapa "Detalhes" sem isso, mas o
          // guard abaixo é a última linha de defesa antes de chamar o
          // mapper (nunca confiar só na validação de UI).
          if (!recebimentoConfirmadoSelecionado) {
            throw new Error('Não há recebimento confirmado selecionado — não é possível gerar o Recibo de Pagamento sem prova real de pagamento.');
          }
          extras = {
            numero: camposExtras.numero || '',
            dataEmissao: camposExtras.dataEmissao || hoje,
            mesAno: formatarMesAnoExtenso(recebimentoConfirmadoSelecionado.mes),
            representanteEmpresa: camposExtras.representanteEmpresa || '',
            // DECISÃO DO PO (2026-08-31): nunca contrato.valor_mensal — o
            // valor vem do total_recebido do recebimento CONFIRMADO.
            valorRecebidoConfirmado: recebimentoConfirmadoSelecionado.total_recebido ?? 0,
          };
          paramsOrigem = {
            contratoId: r.id,
            pacienteId: r.paciente_id || null,
            origemFinanceiro: true,
            titulo: titulo || `${modeloSelecionadoFinanceiro.nome} — ${formatarMesAnoExtenso(recebimentoConfirmadoSelecionado.mes)}`,
          };
        }
      } else if (CODIGOS_PROPOSTA_PREMIUM.has(modeloSelecionadoProposta.codigo)) {
        // SDP-PO-014B — Premium converge para `emitirDocumentoPremium`, o
        // MESMO pipeline já ao vivo via `PropostaViewModal.jsx` (nenhuma
        // lógica de emissão reproduzida aqui, nenhum segundo pipeline
        // criado dentro do Wizard). `profissional_id` sai sempre nulo e
        // `categoria_documento` sempre 'proposta' de dentro de
        // `emitirDocumentoPremium` — a regra RBAC do Comercial (Migration
        // 254) é satisfeita por CONSTRUÇÃO do pipeline, não por uma
        // checagem deste componente. `contratoId`/`leadId` vêm da própria
        // Proposta selecionada, mesma convenção de `PropostaViewModal.jsx`.
        const { emitirDocumentoPremium } = await import('@/lib/documentos-premium/emissao.js');
        const modalidade = modeloSelecionadoProposta.codigo === CODIGO_PROPOSTA_SIMPLIFICADA_PREMIUM
          ? MODALIDADE_PREMIUM.SIMPLIFICADA
          : MODALIDADE_PREMIUM.COMPLETA;
        const documentoPremium = await emitirDocumentoPremium({
          proposta: registroSelecionado,
          propostaId: registroSelecionado.id,
          modalidade,
          contratoId: registroSelecionado.contrato_id || null,
          leadId: registroSelecionado.lead_id || null,
          titulo: titulo || undefined,
          motivo: motivo || 'Gerado via Gerador de Documentos (Wizard) — origem Proposta',
        });

        toast.success('Documento gerado com sucesso.');
        onSuccess?.(documentoPremium);
        onClose?.();
        return;
      } else {
        // Proposta (EPIC-021-B) — modelo dinâmico do Registry, mesmo padrão
        // de Contrato (item 1 do cabeçalho): resolução do mapper via
        // `obterMapper`, extras conforme `CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO`.
        codigoSdp = modeloSelecionadoProposta.codigo;
        nomeTemplateLegado = modeloSelecionadoProposta.nome;
        mapper = obterMapper(codigoSdp);

        if (codigoSdp === CODIGO_PROPOSTA_COMERCIAL) {
          // Proposta Comercial: caminho original, intocado — constrói os
          // próprios `signatarios` internamente (paridade com
          // PropostaViewModal.jsx, já em branco lá).
          extras = { representanteEmpresa: '' };
        } else {
          const extrasEspecificos = { ...camposExtras };
          extras = CODIGOS_PROPOSTA_COM_SIGNATARIOS.has(codigoSdp)
            // extras como função: nome do responsável financeiro vem do
            // MESMO `contextoRaw.responsavel_financeiro` já resolvido pelo
            // Context Builder oficial (DEC-009) — nunca uma busca paralela,
            // mesmo padrão do ramo "Contrato" acima.
            ? (contextoRaw) => ({
                ...extrasEspecificos,
                signatarios: montarSignatariosProposta(
                  { responsavel_financeiro: contextoRaw?.responsavel_financeiro?.nome || '' },
                  { representanteEmpresa: '' },
                ),
              })
            : extrasEspecificos;
        }

        paramsOrigem = {
          propostaId: registroSelecionado.id,
          contratoId: registroSelecionado.contrato_id || null,
          leadId: registroSelecionado.lead_id || null,
          titulo: titulo || `${modeloSelecionadoProposta.nome} — ${registroSelecionado.numero_proposta || registroSelecionado.id}`,
        };
      }

      const doc = await documentGenerationService.gerarDocumento({
        ...paramsOrigem,
        codigoSdp,
        nomeTemplateLegado,
        mapper,
        extras,
        motivo: motivo || undefined,
      });

      toast.success('Documento gerado com sucesso.');
      onSuccess?.(doc);
      onClose?.();
    } catch (e) {
      // Erros de autorização, validação ou geração propriamente dita vêm
      // todos de documentGenerationService/gerarDocumentoViaSdp — este
      // Wizard só exibe a mensagem, nunca reinterpreta o motivo do erro.
      console.error('[GerarDocumentoWizard] gerarDocumento:', e);
      const mensagem = e?.message || 'Erro ao gerar o documento. Tente novamente.';
      setErro(mensagem);
      toast.error(mensagem);
    } finally {
      setGerando(false);
    }
  };

  // ── Renders por etapa ────────────────────────────────────────────────────

  // FASE 1 (origem Profissional) — gate só de UI/UX: esconde a opção de
  // quem não tem papel autorizado, para nunca deixar o usuário preencher o
  // Wizard inteiro e só descobrir o bloqueio na submissão. A autorização
  // REAL vive em `documentGenerationService.js` (RBAC de verdade, não
  // contorna nada escondendo aqui) e nas regras do PocketBase.
  const podeGerarParaProfissional = PAPEIS_AUTORIZADOS_ORIGEM_PROFISSIONAL.includes(pb.authStore.model?.role);
  // FASE 2 (origem Paciente) — mesmo gate só de UI/UX de Profissional acima.
  const podeGerarParaPaciente = PAPEIS_AUTORIZADOS_ORIGEM_PACIENTE.includes(pb.authStore.model?.role);
  // FASE 3 (origem Financeiro) — mesmo gate só de UI/UX acima.
  const podeGerarParaFinanceiro = PAPEIS_AUTORIZADOS_ORIGEM_FINANCEIRO.includes(pb.authStore.model?.role);

  const renderOrigem = () => (
    <div className="space-y-4 max-w-md">
      <Field label="Origem do Documento" required>
        <Select value={origemTipo} onChange={setOrigemTipo} placeholder="Selecione a origem...">
            <Select.Option value={ORIGEM.CONTRATO}>Contrato</Select.Option>
            <Select.Option value={ORIGEM.PROPOSTA}>Proposta</Select.Option>
            {podeGerarParaProfissional && (
              <Select.Option value={ORIGEM.PROFISSIONAL}>Profissional</Select.Option>
            )}
            {podeGerarParaPaciente && (
              <Select.Option value={ORIGEM.PACIENTE}>Paciente</Select.Option>
            )}
            {podeGerarParaFinanceiro && (
              <Select.Option value={ORIGEM.FINANCEIRO}>Financeiro</Select.Option>
            )}
            <Select.Option value={ORIGEM.EM_BRANCO}>Em branco (preenchimento manual)</Select.Option>
        </Select>
      </Field>

      {origemTipo === ORIGEM.EM_BRANCO && (
        <Field label="Modelo" required>
          <Select
            value={modeloEmBrancoEscolhido || '__none__'}
            onChange={(v) => setModeloEmBrancoEscolhido(v === '__none__' ? '' : v)}
            loading={carregandoModelos}
            loadingLabel="Carregando opções"
            placeholder="Selecionar..."
          >
              <Select.Option value="__none__" disabled>Selecione...</Select.Option>
              {/* Rótulo em string única, não em nós interpolados: ele também
                  alimenta o type-ahead do teclado, e um array de nós não vira
                  texto legível.
                  CORREÇÃO — ORDENAÇÃO ALFABÉTICA DEFINITIVA (2026-09-01):
                  `ordenarModelosDocumentos` — lista plana A→Z por nome. O
                  sufixo "— <categoria>" no rótulo de CADA item é só texto de
                  apoio por opção (não é `Select.Group`/seção visual), então
                  não reintroduz o agrupamento removido dos outros seletores. */}
              {ordenarModelosDocumentos(templatesAtivos).map((t) => (
                <Select.Option key={t.id} value={t.id}>
                  {`${t.nome} — ${CATEGORIA_LABEL[t.categoria] || t.categoria}`}
                </Select.Option>
              ))}
          </Select>
          <p className="text-xs text-muted-foreground">
            O documento sai com o layout oficial completo, com os campos de preenchimento vazios para preencher à mão após a impressão.
          </p>
        </Field>
      )}

      {origemTipo && origemTipo !== ORIGEM.EM_BRANCO && origemTipo !== ORIGEM.FINANCEIRO && (
        <Field label={origemTipo === ORIGEM.CONTRATO ? 'Contrato *'
          : origemTipo === ORIGEM.PROFISSIONAL ? 'Profissional *'
          : origemTipo === ORIGEM.PACIENTE ? 'Paciente *'
          : 'Proposta *'}>
          <Select
            value={origemId || '__none__'}
            onChange={(v) => setOrigemId(v === '__none__' ? '' : v)}
            loading={carregandoRegistros}
            loadingLabel="Carregando opções"
            placeholder="Selecionar..."
          >
              <Select.Option value="__none__" disabled>Selecione...</Select.Option>
              {registrosDaOrigem.map((r) => (
                <Select.Option key={r.id} value={r.id}>
                  {origemTipo === ORIGEM.CONTRATO
                    ? (r.numero ? `Nº ${r.numero}` : r.id.slice(0, 8))
                    : (origemTipo === ORIGEM.PROFISSIONAL || origemTipo === ORIGEM.PACIENTE)
                    ? (r.nome || r.id.slice(0, 8))
                    : (r.numero_proposta ? `Nº ${r.numero_proposta}` : r.id.slice(0, 8))}
                </Select.Option>
              ))}
          </Select>
        </Field>
      )}

      {origemTipo === ORIGEM.CONTRATO && origemId && (
        <Field label="Tipo de Documento" required>
          <Select
            value={modeloContratoEscolhido || '__none__'}
            onChange={(v) => setModeloContratoEscolhido(v === '__none__' ? '' : v)}
            loading={carregandoModelos}
            loadingLabel="Carregando opções"
            placeholder="Selecionar..."
          >
              <Select.Option value="__none__" disabled>Selecione...</Select.Option>
              {modelosContrato.map((t) => (
                <Select.Option key={t.id} value={t.id}>{t.nome}</Select.Option>
              ))}
          </Select>
        </Field>
      )}

      {/* EPIC-021-B: mesmo bloco do Contrato acima, para a origem Proposta —
          antes fixo em "Proposta Comercial", agora lista os 8 modelos
          publicados na categoria proposta. */}
      {origemTipo === ORIGEM.PROPOSTA && origemId && (
        <Field label="Tipo de Documento" required>
          <Select
            value={modeloPropostaEscolhido || '__none__'}
            onChange={(v) => setModeloPropostaEscolhido(v === '__none__' ? '' : v)}
            loading={carregandoModelos}
            loadingLabel="Carregando opções"
            placeholder="Selecionar..."
          >
              <Select.Option value="__none__" disabled>Selecione...</Select.Option>
              {modelosProposta.map((t) => (
                <Select.Option key={t.id} value={t.id}>{t.nome}</Select.Option>
              ))}
          </Select>
        </Field>
      )}

      {/* FASE 1 — mesmo bloco de Contrato/Proposta acima, para a origem
          Profissional: só os 8 modelos com sourceType=profissional (Matriz
          Central), nunca uma lista paralela recriada aqui. */}
      {origemTipo === ORIGEM.PROFISSIONAL && origemId && (
        <Field label="Tipo de Documento" required>
          <Select
            value={modeloProfissionalEscolhido || '__none__'}
            onChange={(v) => setModeloProfissionalEscolhido(v === '__none__' ? '' : v)}
            loading={carregandoModelos}
            loadingLabel="Carregando opções"
            placeholder="Selecionar..."
          >
              <Select.Option value="__none__" disabled>Selecione...</Select.Option>
              {modelosProfissional.map((t) => (
                <Select.Option key={t.id} value={t.id}>{t.nome}</Select.Option>
              ))}
          </Select>
        </Field>
      )}

      {/* FASE 2 — mesmo bloco de Contrato/Proposta/Profissional acima, para
          a origem Paciente: só os 16 modelos com sourceType=paciente
          (Matriz Central), nunca filtro independente por categoria do
          Registry (o mesmo `codigo` pode vir de categorias reais
          diferentes — `plano_assistencial` e `outro`). */}
      {origemTipo === ORIGEM.PACIENTE && origemId && (
        <Field label="Tipo de Documento" required>
          <Select
            value={modeloPacienteEscolhido || '__none__'}
            onChange={(v) => setModeloPacienteEscolhido(v === '__none__' ? '' : v)}
            loading={carregandoModelos}
            loadingLabel="Carregando opções"
            placeholder="Selecionar..."
          >
              <Select.Option value="__none__" disabled>Selecione...</Select.Option>
              {modelosPaciente.map((t) => (
                <Select.Option key={t.id} value={t.id}>{t.nome}</Select.Option>
              ))}
          </Select>
        </Field>
      )}

      {/* FASE 3 — origem Financeiro: ordem INVERSA das outras origens
          (Tipo de Documento ANTES do Registro), porque o Registro varia de
          coleção conforme o modelo escolhido — regra explícita do PO
          ("o usuário nunca deve precisar entender essa complexidade"). */}
      {origemTipo === ORIGEM.FINANCEIRO && (
        <>
          <Field label="Tipo de Documento" required>
            <Select
              value={modeloFinanceiroEscolhido || '__none__'}
              onChange={(v) => setModeloFinanceiroEscolhido(v === '__none__' ? '' : v)}
              loading={carregandoModelos}
              loadingLabel="Carregando opções"
              placeholder="Selecionar..."
            >
                <Select.Option value="__none__" disabled>Selecione...</Select.Option>
                {modelosFinanceiro.map((t) => (
                  <Select.Option key={t.id} value={t.id}>{t.nome}</Select.Option>
                ))}
            </Select>
          </Field>

          {codigoFinanceiroSelecionado && (
            <Field label={`${rotuloCampoRegistroFinanceiro(codigoFinanceiroSelecionado)} *`}>
              <Select
                value={registroFinanceiroId || '__none__'}
                onChange={(v) => setRegistroFinanceiroId(v === '__none__' ? '' : v)}
                loading={carregandoRegistrosFinanceiro}
                loadingLabel="Carregando opções"
                placeholder="Selecionar..."
              >
                  <Select.Option value="__none__" disabled>Selecione...</Select.Option>
                  {registrosFinanceiro.map((r) => (
                    <Select.Option key={r.id} value={r.id}>{rotuloOpcaoRegistroFinanceiro(codigoFinanceiroSelecionado, r)}</Select.Option>
                  ))}
              </Select>
            </Field>
          )}

          {/* Recibo de Pagamento (ATENÇÃO ESPECIAL do PO) — competência com
              recebimento CONFIRMADO. Nunca gera afirmando pagamento sem
              prova real; nunca escolhe a competência silenciosamente
              quando há mais de uma. */}
          {codigoFinanceiroSelecionado === 'recibo-pagamento' && registroFinanceiroId && (
            <Field
              label={`Competência com Recebimento Confirmado${recebimentosConfirmados.length > 1 ? ' *' : ''}`}
              hint={
                carregandoRecebimentosConfirmados
                  ? 'Verificando recebimentos confirmados deste Contrato...'
                  : recebimentosConfirmados.length === 0
                  ? 'Nenhum recebimento confirmado (status "recebido") encontrado para este Contrato — a geração fica bloqueada.'
                  : recebimentosConfirmados.length === 1
                  ? 'Única competência confirmada — selecionada automaticamente.'
                  : 'Mais de uma competência confirmada — selecione qual este recibo documenta.'
              }
            >
              <Select
                value={recebimentoConfirmadoId || '__none__'}
                onChange={(v) => setRecebimentoConfirmadoId(v === '__none__' ? '' : v)}
                loading={carregandoRecebimentosConfirmados}
                loadingLabel="Verificando..."
                placeholder="Selecionar..."
                disabled={recebimentosConfirmados.length <= 1}
                disabledReason={
                  recebimentosConfirmados.length === 0
                    ? 'Sem recebimento confirmado para selecionar.'
                    : recebimentosConfirmados.length === 1
                    ? 'Competência única, já selecionada.'
                    : undefined
                }
              >
                  <Select.Option value="__none__" disabled>Selecione...</Select.Option>
                  {recebimentosConfirmados.map((r) => (
                    <Select.Option key={r.id} value={r.id}>
                      {`${formatarMesAnoExtenso(r.mes)} — ${formatCurrency(r.total_recebido)}`}
                    </Select.Option>
                  ))}
              </Select>
              {!carregandoRecebimentosConfirmados && recebimentosConfirmados.length === 0 && (
                <Alert tone="critical" className="text-xs mt-2">
                  Não há recebimento confirmado para este Contrato — o sistema não emite Recibo de Pagamento sem prova real de pagamento.
                </Alert>
              )}
            </Field>
          )}
        </>
      )}
    </div>
  );

  const renderCampoExtra = (campo) => {
    const valor = camposExtras[campo.chave] ?? '';
    if (campo.tipo === CAMPO_DATA) {
      return (
        <DatePicker
          id={campo.chave}
          name={campo.chave}
          value={valor}
          onChange={(value) => handleCampoExtraChange({ target: { name: campo.chave, value } })}
        />
      );
    }
    if (campo.tipo === CAMPO_MOEDA) {
      return (
        <CurrencyInput
          id={campo.chave}
          name={campo.chave}
          value={valor}
          onChange={handleCampoExtraChange}
        />
      );
    }
    if (campo.tipo === CAMPO_NUMERO) {
      return (
        <Input
          id={campo.chave}
          name={campo.chave}
          type="number"
          value={valor}
          onChange={handleCampoExtraChange}
        />
      );
    }
    // FASE 1 (origem Profissional) — campos de texto corrido (motivo,
    // conteúdo, pontos fortes/melhoria etc.) usam Textarea, não Input de 1
    // linha (ver comentário de CAMPO_TEXTO_LONGO acima).
    if (campo.tipo === CAMPO_TEXTO_LONGO) {
      return (
        <Textarea
          id={campo.chave}
          name={campo.chave}
          value={valor}
          onChange={handleCampoExtraChange}
          rows={4}
        />
      );
    }
    return (
      <Input
        id={campo.chave}
        name={campo.chave}
        value={valor}
        onChange={handleCampoExtraChange}
      />
    );
  };

  const renderDetalhesContrato = () => {
    if (!codigoContratoSelecionado) return null;

    if (codigoContratoSelecionado === CODIGO_ADITIVO_CONTRATUAL) {
      return (
        <Field label="Aditivo" required>
          <Select
            value={aditivoEscolhidoId || '__none__'}
            onChange={(v) => setAditivoEscolhidoId(v === '__none__' ? '' : v)}
            loading={carregandoAditivos}
            loadingLabel="Carregando opções"
            placeholder="Selecionar..."
          >
              <Select.Option value="__none__" disabled>Selecione...</Select.Option>
              {aditivosDoContrato.map((a) => (
                <Select.Option key={a.id} value={a.id}>
                  {`${a.numero} — ${MOTIVO_ADITIVO[a.motivo] || a.motivo} (${STATUS_ADITIVO[a.status] || a.status})`}
                </Select.Option>
              ))}
          </Select>
          {aditivosDoContrato.length === 0 && !carregandoAditivos && (
            <p className="text-xs text-muted-foreground">
              Este Contrato ainda não tem nenhum Aditivo cadastrado — crie um pela tela do Contrato antes de gerar este documento.
            </p>
          )}
        </Field>
      );
    }

    // FASE 4 — Ordem de Serviço / Declaração de Prestação de Serviços:
    // campos manuais vêm exclusivamente da Matriz Central (requiredFields/
    // optionalFields), nunca de CAMPOS_EXTRAS_POR_CODIGO (tabela legada,
    // intocada para os 9 modelos originais). Sem campos-lista nestes 2
    // modelos (listFields: [] na Matriz Central).
    if (CODIGOS_CONTRATO_MATRIZ.has(codigoContratoSelecionado)) {
      const modeloMatriz = obterModeloPorCodigo(codigoContratoSelecionado);
      const chaves = modeloMatriz?.requiredFields || [];
      const chavesOpcionais = modeloMatriz?.optionalFields || [];
      const todasAsChaves = [...chaves, ...chavesOpcionais];
      return (
        <>
          {todasAsChaves.map((chave) => {
            const metadados = METADADOS_CAMPO_CONTRATO_MATRIZ[chave];
            if (!metadados) return null; // campo automático/desconhecido — não exibido manualmente
            const obrigatorio = chaves.includes(chave);
            return (
              <Field key={chave} label={metadados.label} htmlFor={chave} hint={metadados.hint} required={obrigatorio}>
                {renderCampoExtra({ chave, tipo: metadados.tipo })}
              </Field>
            );
          })}
        </>
      );
    }

    const campos = CAMPOS_EXTRAS_POR_CODIGO[codigoContratoSelecionado] || [];
    return (
      <>
        {/* `htmlFor` explícito porque estes campos podem ser `DatePicker` ou
            `CurrencyInput` — ainda legados (Fase 11), que não leem o contexto
            do Field e por isso não recebem o id gerado. Passar a chave mantém
            o vínculo rótulo↔controle enquanto essa família não chega. */}
        {campos.map((campo) => (
          <Field key={campo.chave} label={campo.label} htmlFor={campo.chave} required>
            {renderCampoExtra(campo)}
          </Field>
        ))}
      </>
    );
  };

  // EPIC-021-B: espelha `renderDetalhesContrato` acima para a origem
  // Proposta — sem o caso especial de Aditivo (não existe para Proposta) e
  // sem campo de testemunha (convenção de assinatura de Proposta é
  // cliente + representante da empresa, não testemunhado — ver cabeçalho).
  // "Proposta Comercial" (CODIGO_PROPOSTA_COMERCIAL) não entra na tabela
  // `CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO`, então `campos` fica vazio e este
  // bloco não renderiza nada para ela — caminho original intocado.
  const renderDetalhesProposta = () => {
    if (!codigoPropostaSelecionado) return null;
    if (CODIGOS_PROPOSTA_PREMIUM.has(codigoPropostaSelecionado)) {
      // SDP-PO-014B — nenhum campo manual: número, cliente, responsável,
      // paciente, contrato (quando existente), modalidade (já decidida pelo
      // modelo escolhido acima), escopo, investimento, cenários, condições,
      // validade, marca/dados institucionais e assinantes são resolvidos
      // automaticamente pelo pipeline Premium a partir da própria Proposta
      // e da configuração da organização (`reunirInsumos`,
      // `documentos-premium/viewModel/fontes.js`) — pedir de novo ao
      // usuário duplicaria dado que já existe no cadastro.
      return (
        <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
          Nenhum dado adicional é necessário aqui — número, cliente, responsável, paciente,
          contrato (quando existente), escopo, investimento, cenários, condições, validade,
          marca institucional e assinantes são carregados automaticamente da Proposta
          selecionada. Use "Visualizar" na próxima etapa para revisar o documento antes de gerar.
        </div>
      );
    }
    const campos = CAMPOS_EXTRAS_PROPOSTA_POR_CODIGO[codigoPropostaSelecionado] || [];
    if (campos.length === 0) return null;
    return (
      <>
        {campos.map((campo) => (
          <Field key={campo.chave} label={campo.label} htmlFor={campo.chave} required>
            {renderCampoExtra(campo)}
          </Field>
        ))}
      </>
    );
  };

  // FASE 1 (origem Profissional, SDP-PO-013 2026-08-31) — mesmo espelho de
  // `renderDetalhesContrato`/`renderDetalhesProposta`, mas o CONJUNTO de
  // campos vem exclusivamente de `obterModeloPorCodigo(...).requiredFields`
  // (Matriz Central) — nunca uma tabela local por modelo. Campos-lista
  // (hoje só `criterios`) usam `EditorListaObjetos`, nunca `<Textarea>`
  // (comando explícito da Fase 1: "não transformar arrays em textarea").
  // Campos automáticos (profissionalNome/Cpf, empresa*, signatarios) NUNCA
  // aparecem aqui — são resolvidos em `handleSubmit`, sem input do usuário.
  const renderDetalhesProfissional = () => {
    if (!codigoProfissionalSelecionado) return null;
    const modeloMatriz = obterModeloPorCodigo(codigoProfissionalSelecionado);
    const chaves = modeloMatriz?.requiredFields || [];
    const chavesOpcionais = modeloMatriz?.optionalFields || [];
    const todasAsChaves = [...chaves, ...chavesOpcionais];

    return (
      <>
        {todasAsChaves.map((chave) => {
          const campoLista = CAMPOS_LISTA_PROFISSIONAL[chave];
          if (campoLista) {
            return (
              <EditorListaObjetos
                key={chave}
                label={campoLista.label}
                colunas={campoLista.colunas}
                valor={camposExtras[chave]}
                onChange={(novoValor) => setCamposExtras((prev) => ({ ...prev, [chave]: novoValor }))}
              />
            );
          }
          const metadados = METADADOS_CAMPO_PROFISSIONAL[chave];
          if (!metadados) return null; // campo automático/desconhecido — não exibido manualmente
          const obrigatorio = chaves.includes(chave);
          return (
            <Field key={chave} label={metadados.label} htmlFor={chave} hint={metadados.hint} required={obrigatorio}>
              {renderCampoExtra({ chave, tipo: metadados.tipo })}
            </Field>
          );
        })}
      </>
    );
  };

  // FASE 2 (origem Paciente, SDP-PO-013 2026-08-31) — mesmo espelho de
  // `renderDetalhesProfissional` acima, com 2 diferenças reais: (1)
  // campos-lista resolvidos por (código, chave), nunca só por chave (ver
  // `CAMPOS_LISTA_PACIENTE`); (2) 2 seletores relacionais adicionais
  // (Contrato/Profissional), renderizados condicionalmente conforme
  // `MODELOS_COM_CONTRATO_RELACIONADO`/`MODELOS_COM_PROFISSIONAL_*` — nunca
  // uma segunda origem, só contexto relacional do mesmo documento de
  // Paciente. Campos automáticos (paciente/responsável, empresa*,
  // pacienteIdade, signatarios) NUNCA aparecem aqui — resolvidos em
  // `handleSubmit`, sem input do usuário.
  const renderDetalhesPaciente = () => {
    if (!codigoPacienteSelecionado) return null;
    const listaDoModelo = CAMPOS_LISTA_PACIENTE[codigoPacienteSelecionado] || {};
    const chaves = modeloMatrizPaciente?.requiredFields || [];
    const chavesOpcionais = modeloMatrizPaciente?.optionalFields || [];
    const todasAsChaves = [...chaves, ...chavesOpcionais];
    const precisaProfissionalObrigatorio = MODELOS_COM_PROFISSIONAL_OBRIGATORIO.has(codigoPacienteSelecionado);
    const precisaProfissionalOpcional = MODELOS_COM_PROFISSIONAL_OPCIONAL.has(codigoPacienteSelecionado);
    const precisaContrato = MODELOS_COM_CONTRATO_RELACIONADO.has(codigoPacienteSelecionado);

    return (
      <>
        {precisaContrato && (
          <Field
            label={`Contrato Relacionado${contratosDoPaciente.length > 1 ? ' *' : ''}`}
            hint={contratosDoPaciente.length === 0
              ? 'Este Paciente não tem Contrato vigente vinculado — o documento sai sem os dados de contrato.'
              : contratosDoPaciente.length === 1
              ? 'Único Contrato deste Paciente — selecionado automaticamente.'
              : 'Este Paciente tem mais de um Contrato — selecione qual está relacionado a este documento.'}
          >
            <Select
              value={contratoPacienteEscolhidoId || '__none__'}
              onChange={(v) => setContratoPacienteEscolhidoId(v === '__none__' ? '' : v)}
              loading={carregandoContratosPaciente}
              loadingLabel="Carregando opções"
              placeholder="Selecionar..."
              disabled={contratosDoPaciente.length <= 1}
              disabledReason={
                contratosDoPaciente.length === 0
                  ? 'Sem Contrato vigente para selecionar.'
                  : contratosDoPaciente.length === 1
                  ? 'Contrato único, já selecionado.'
                  : undefined
              }
            >
                <Select.Option value="__none__" disabled>Selecione...</Select.Option>
                {contratosDoPaciente.map((c) => (
                  <Select.Option key={c.id} value={c.id}>{c.numero ? `Nº ${c.numero}` : c.id.slice(0, 8)}</Select.Option>
                ))}
            </Select>
          </Field>
        )}

        {(precisaProfissionalObrigatorio || precisaProfissionalOpcional) && (
          <Field label={`Profissional / Cuidadora do Plantão${precisaProfissionalObrigatorio ? ' *' : ' (opcional)'}`} required={precisaProfissionalObrigatorio}>
            <Select
              value={profissionalPacienteEscolhidoId || '__none__'}
              onChange={(v) => setProfissionalPacienteEscolhidoId(v === '__none__' ? '' : v)}
              loading={carregandoCuidadorasPaciente}
              loadingLabel="Carregando opções"
              placeholder="Selecionar..."
            >
                <Select.Option value="__none__" disabled>Selecione...</Select.Option>
                {cuidadorasAtivas.map((c) => (
                  <Select.Option key={c.id} value={c.id}>{c.nome || c.id.slice(0, 8)}</Select.Option>
                ))}
            </Select>
          </Field>
        )}

        {todasAsChaves.map((chave) => {
          const campoLista = listaDoModelo[chave];
          if (campoLista) {
            return (
              <EditorListaObjetos
                key={chave}
                label={campoLista.label}
                colunas={campoLista.colunas}
                valor={camposExtras[chave]}
                onChange={(novoValor) => setCamposExtras((prev) => ({ ...prev, [chave]: novoValor }))}
              />
            );
          }
          const metadados = METADADOS_CAMPO_PACIENTE[chave];
          if (!metadados) return null; // campo automático/desconhecido — não exibido manualmente
          const obrigatorio = chaves.includes(chave);
          return (
            <Field key={chave} label={metadados.label} htmlFor={chave} hint={metadados.hint} required={obrigatorio}>
              {renderCampoExtra({ chave, tipo: metadados.tipo })}
            </Field>
          );
        })}
      </>
    );
  };

  const renderDetalhesFinanceiro = () => {
    if (!codigoFinanceiroSelecionado) return null;
    const listaDoModelo = CAMPOS_LISTA_FINANCEIRO[codigoFinanceiroSelecionado] || {};
    const chaves = modeloMatrizFinanceiro?.requiredFields || [];
    const chavesOpcionais = modeloMatrizFinanceiro?.optionalFields || [];
    const todasAsChaves = [...chaves, ...chavesOpcionais];
    return (
      <>
        {todasAsChaves.map((chave) => {
          const campoLista = listaDoModelo[chave];
          if (campoLista) {
            return (
              <EditorListaObjetos
                key={chave}
                label={campoLista.label}
                colunas={campoLista.colunas}
                valor={camposExtras[chave]}
                onChange={(novoValor) => setCamposExtras((prev) => ({ ...prev, [chave]: novoValor }))}
              />
            );
          }
          const metadados = METADADOS_CAMPO_FINANCEIRO[chave];
          if (!metadados) return null; // campo automático/resolvido do registro — não exibido manualmente
          const obrigatorio = chaves.includes(chave);
          return (
            <Field key={chave} label={metadados.label} htmlFor={chave} hint={metadados.hint} required={obrigatorio}>
              {renderCampoExtra({ chave, tipo: metadados.tipo })}
            </Field>
          );
        })}
      </>
    );
  };

  // FASE 4 (SDP-PO-013) — os 4 modelos "Em Branco" institucionais: mesmo
  // espelho de `renderDetalhesFinanceiro`/`renderDetalhesPaciente` acima,
  // campos exclusivamente da Matriz Central. Substitui
  // `FormularioContextoAutomatico` só para estes 4 códigos — os demais ~50
  // modelos "Em branco" continuam no formulário genérico, intocado (ver
  // `renderDetalhes` abaixo).
  const renderDetalhesBlank = () => {
    const codigo = modeloSelecionadoEmBranco?.codigo;
    if (!codigo || !CODIGOS_BLANK_MATRIZ.has(codigo)) return null;
    const modeloMatriz = obterModeloPorCodigo(codigo);
    const listaDoModelo = CAMPOS_LISTA_BLANK[codigo] || {};
    const chaves = modeloMatriz?.requiredFields || [];
    const chavesOpcionais = modeloMatriz?.optionalFields || [];
    const todasAsChaves = [...chaves, ...chavesOpcionais];
    return (
      <>
        {todasAsChaves.map((chave) => {
          const campoLista = listaDoModelo[chave];
          if (campoLista) {
            return (
              <EditorListaObjetos
                key={chave}
                label={campoLista.label}
                colunas={campoLista.colunas}
                valor={camposExtras[chave]}
                onChange={(novoValor) => setCamposExtras((prev) => ({ ...prev, [chave]: novoValor }))}
              />
            );
          }
          const metadados = METADADOS_CAMPO_BLANK[chave];
          if (!metadados) return null; // campo automático/desconhecido — não exibido manualmente
          const obrigatorio = chaves.includes(chave);
          return (
            <Field key={chave} label={metadados.label} htmlFor={chave} hint={metadados.hint} required={obrigatorio}>
              {renderCampoExtra({ chave, tipo: metadados.tipo })}
            </Field>
          );
        })}
      </>
    );
  };

  const renderDetalhes = () => (
    <div className="space-y-4 max-w-md">
      <Field label="Título do Documento">
        <Input
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          placeholder="Deixe em branco para usar o título automático"
        />
      </Field>
      <Field label="Motivo (opcional)">
        <Input
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder='Ex.: "Solicitado pelo responsável financeiro"'
        />
        <p className="text-xs text-muted-foreground">Registrado no histórico do documento para rastreabilidade.</p>
      </Field>

      {origemTipo === ORIGEM.CONTRATO && codigoContratoSelecionado && (
        <>
          {renderDetalhesContrato()}
          {/* FASE 4 — Ordem de Serviço / Declaração de Prestação de
              Serviços não usam a convenção "Testemunha 2" (nenhum dos 2
              mappers lê `signatarios`, ver METADADOS_CAMPO_CONTRATO_MATRIZ
              acima) — campo oculto só para estes 2 códigos. */}
          {!CODIGOS_CONTRATO_MATRIZ.has(codigoContratoSelecionado) && (
            // A ajuda vira `hint`: descrita por `aria-describedby`, em vez de
            // um `<p>` solto que leitor de tela não liga ao campo.
            <Field
              label="Testemunha 2 (nome)"
              hint="Assinantes deste documento: Contratante, Empresa (via marca), Testemunha 1 (em branco) e Testemunha 2."
            >
              <Input
                value={nomeTestemunha2}
                onChange={(e) => setNomeTestemunha2(e.target.value)}
              />
            </Field>
          )}
        </>
      )}

      {origemTipo === ORIGEM.PROPOSTA && codigoPropostaSelecionado && (
        renderDetalhesProposta()
      )}

      {origemTipo === ORIGEM.PROFISSIONAL && codigoProfissionalSelecionado && (
        renderDetalhesProfissional()
      )}

      {origemTipo === ORIGEM.PACIENTE && codigoPacienteSelecionado && (
        renderDetalhesPaciente()
      )}

      {origemTipo === ORIGEM.FINANCEIRO && codigoFinanceiroSelecionado && (
        renderDetalhesFinanceiro()
      )}

      {/* FASE 4 — os 4 modelos institucionais (Memorando, Comunicação
          Interna, Ofício, Ata de Reunião Corporativa) têm formulário
          dedicado (campos REALMENTE obrigatórios, Matriz Central) — os
          demais ~50 modelos "Em branco" continuam no formulário genérico
          abaixo, intocado. */}
      {origemTipo === ORIGEM.EM_BRANCO && modeloSelecionadoEmBranco && CODIGOS_BLANK_MATRIZ.has(modeloSelecionadoEmBranco.codigo) && (
        <div className="space-y-4">
          {renderDetalhesBlank()}
        </div>
      )}

      {origemTipo === ORIGEM.EM_BRANCO && modeloSelecionadoEmBranco && !CODIGOS_BLANK_MATRIZ.has(modeloSelecionadoEmBranco.codigo) && (
        <div className="space-y-2">
          <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
            Todos os campos abaixo são <span className="font-medium">opcionais</span> — o
            que ficar vazio sai em branco no documento, para preenchimento manual.
          </div>
          <FormularioContextoAutomatico
            codigo={modeloSelecionadoEmBranco.codigo}
            placeholdersRegistry={modeloSelecionadoEmBranco.placeholders}
            value={contextoFormulario}
            onChange={(contexto, erros) => {
              setContextoFormulario(contexto);
              setErrosFormulario(erros || []);
            }}
          />
        </div>
      )}
    </div>
  );

  const renderConfirmacao = () => {
    const nomeTemplate = origemTipo === ORIGEM.EM_BRANCO
      ? modeloSelecionadoEmBranco?.nome
      : origemTipo === ORIGEM.CONTRATO ? modeloSelecionadoContrato?.nome
      : origemTipo === ORIGEM.PROFISSIONAL ? modeloSelecionadoProfissional?.nome
      : origemTipo === ORIGEM.PACIENTE ? modeloSelecionadoPaciente?.nome
      : origemTipo === ORIGEM.FINANCEIRO ? modeloSelecionadoFinanceiro?.nome
      : modeloSelecionadoProposta?.nome;
    const labelOrigem = origemTipo === ORIGEM.EM_BRANCO
      ? 'Em branco (preenchimento manual)'
      : origemTipo === ORIGEM.CONTRATO ? 'Contrato'
      : origemTipo === ORIGEM.PROFISSIONAL ? 'Profissional'
      : origemTipo === ORIGEM.PACIENTE ? 'Paciente'
      : origemTipo === ORIGEM.FINANCEIRO ? 'Financeiro'
      : 'Proposta';
    return (
      <div className="space-y-4 max-w-md">
        <p className="text-sm text-muted-foreground">Revise antes de confirmar a geração.</p>
        <div className="rounded-lg border bg-muted/30 p-4 space-y-2 text-sm">
          <p><span className="font-medium">Origem: </span>{labelOrigem}</p>
          {origemTipo !== ORIGEM.EM_BRANCO && origemTipo !== ORIGEM.FINANCEIRO && (
            <p>
              <span className="font-medium">Registro: </span>
              {registroSelecionado
                ? (origemTipo === ORIGEM.CONTRATO
                  ? (registroSelecionado.numero || registroSelecionado.id)
                  : (origemTipo === ORIGEM.PROFISSIONAL || origemTipo === ORIGEM.PACIENTE)
                  ? (registroSelecionado.nome || registroSelecionado.id)
                  : (registroSelecionado.numero_proposta || registroSelecionado.id))
                : '-'}
            </p>
          )}
          {origemTipo === ORIGEM.FINANCEIRO && (
            <p>
              <span className="font-medium">{rotuloCampoRegistroFinanceiro(codigoFinanceiroSelecionado)}: </span>
              {registroFinanceiroSelecionado
                ? rotuloOpcaoRegistroFinanceiro(codigoFinanceiroSelecionado, registroFinanceiroSelecionado)
                : '-'}
            </p>
          )}
          {origemTipo === ORIGEM.FINANCEIRO && codigoFinanceiroSelecionado === 'recibo-pagamento' && (
            <p>
              <span className="font-medium">Competência confirmada: </span>
              {recebimentoConfirmadoSelecionado
                ? `${formatarMesAnoExtenso(recebimentoConfirmadoSelecionado.mes)} — valor recebido: ${formatCurrency(recebimentoConfirmadoSelecionado.total_recebido ?? 0)}`
                : '-'}
            </p>
          )}
          <p><span className="font-medium">Modelo: </span>{nomeTemplate || '-'}</p>
          {origemTipo === ORIGEM.CONTRATO && codigoContratoSelecionado === CODIGO_ADITIVO_CONTRATUAL && aditivoSelecionado && (
            <p><span className="font-medium">Aditivo: </span>{aditivoSelecionado.numero}</p>
          )}
          {origemTipo === ORIGEM.PACIENTE && MODELOS_COM_CONTRATO_RELACIONADO.has(codigoPacienteSelecionado) && (
            <p><span className="font-medium">Contrato relacionado: </span>{contratoPacienteSelecionado?.numero || (contratoPacienteEscolhidoId ? contratoPacienteEscolhidoId.slice(0, 8) : 'nenhum')}</p>
          )}
          {origemTipo === ORIGEM.PACIENTE && (MODELOS_COM_PROFISSIONAL_OBRIGATORIO.has(codigoPacienteSelecionado) || MODELOS_COM_PROFISSIONAL_OPCIONAL.has(codigoPacienteSelecionado)) && (
            <p><span className="font-medium">Profissional/Cuidadora: </span>{profissionalPacienteSelecionado?.nome || (profissionalPacienteEscolhidoId ? profissionalPacienteEscolhidoId.slice(0, 8) : 'nenhum')}</p>
          )}
          {titulo && <p><span className="font-medium">Título: </span>{titulo}</p>}
        </div>

        {/* GO-LIVE-001 (B4-D-006): as 2 caixas de aviso/erro abaixo eram
            <div> com paleta Tailwind amber e red manual — trocadas pelo
            Alert do Design System, já padrão no resto do domínio Documentos
            (NovoTemplateModal, TemplateEditorPanel, DocumentStudioPage). A
            caixa neutra ("preview") não é aviso nem erro — mantida como
            estava. */}
        {origemTipo === ORIGEM.EM_BRANCO && (
          <Alert tone="attention" className="text-xs">
            Documento em branco: o layout oficial completo é gerado, com os campos
            de preenchimento vazios (exceto os que você pré-preencheu na etapa
            anterior) — pronto para imprimir e preencher à mão.
          </Alert>
        )}

        {/* SDP-PO-014B (§9) — Premium tem preview real (mesmo par
            construirDocumentoPremium/previewPremium de PropostaViewModal.jsx,
            nenhum preview paralelo criado); os demais modelos mantêm a
            decisão original (AUD-005, "Sem preview de HTML", ver cabeçalho). */}
        {origemTipo === ORIGEM.PROPOSTA && CODIGOS_PROPOSTA_PREMIUM.has(codigoPropostaSelecionado) ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                Composição exata que será gerada (branding, cenários e assinaturas).
              </p>
              <Button
                type="button"
                size="compact"
                variant="outline"
                disabled={abrindoPreviewPremium || !registroSelecionado}
                onClick={async () => {
                  setAbrindoPreviewPremium(true);
                  try {
                    const { construirDocumentoPremium, previewPremium } = await import('@/lib/documentos-premium/index.js');
                    const modalidade = codigoPropostaSelecionado === CODIGO_PROPOSTA_SIMPLIFICADA_PREMIUM
                      ? MODALIDADE_PREMIUM.SIMPLIFICADA
                      : MODALIDADE_PREMIUM.COMPLETA;
                    const vm = await construirDocumentoPremium({ proposta: registroSelecionado, modalidade });
                    const { html, paginas } = await previewPremium(vm);
                    setPreviewPremiumDoc({ html, paginas });
                  } catch (e) {
                    toast.error(e.message || 'Falha ao montar o Preview do documento.');
                  } finally {
                    setAbrindoPreviewPremium(false);
                  }
                }}
              >
                {abrindoPreviewPremium ? 'Carregando…' : 'Visualizar'}
              </Button>
            </div>
            {previewPremiumDoc && (
              <div className="rounded-md border bg-card" data-testid="preview-documento-premium-wizard">
                <div className="border-b px-3 py-1.5 text-xs text-muted-foreground">
                  {previewPremiumDoc.paginas ? `${previewPremiumDoc.paginas} página(s)` : ''}
                </div>
                <div style={{ width: '100%', height: 420, overflow: 'auto', background: '#fff' }}>
                  <iframe
                    title="Preview do documento Premium da Proposta"
                    srcDoc={previewPremiumDoc.html}
                    style={{ width: '100%', height: 1600, border: 0, background: '#fff' }}
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
            Este Wizard não exibe um preview do documento final antes da geração.
          </div>
        )}

        {erro && (
          <Alert tone="critical" className="text-sm">
            {erro}
          </Alert>
        )}
      </div>
    );
  };

  const stepContent = [renderOrigem, renderDetalhes, renderConfirmacao];

  return (
    <WizardLayout
      variant="modal"
      isOpen={isOpen}
      onClose={onClose}
      title="Gerar Documento"
      description="Contrato, Proposta, Profissional, Paciente, Financeiro ou documento em branco"
      steps={steps}
      activeStep={stepIndex}
      onStepChange={setStepIndex}
      onValidationError={(msg) => toast.error(msg)}
      onSubmit={handleSubmit}
      loading={gerando}
      submitLabel="Confirmar e Gerar"
      nextLabel="Próximo"
    >
      {stepContent[stepIndex]?.()}
    </WizardLayout>
  );
};

export default GerarDocumentoWizard;
