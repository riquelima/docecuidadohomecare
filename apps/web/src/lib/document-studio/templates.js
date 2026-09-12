/**
 * Document Studio · Gestão de Templates via Fachada (B12)
 * Especificação: DDS1_IMPLEMENTATION_PLAN.md §2-B12 ("gestão de
 * templates/documentos pelas operações da fachada, G-AR04").
 *
 * FRONTEIRA (CT-04 · SC-ARQ-02 · SC-ARQ-08): toda operação de ciclo de vida
 * de template delega EXCLUSIVAMENTE às funções da Document API (`@/lib/sdp`)
 * — nenhum import de `platform/template-registry` nem de qualquer collection.
 * O ÚNICO agregado próprio deste módulo é o ciclo de edição do CT-07/ADR-004:
 * abrir (árvore → projeção) e salvar (projeção → árvore validada → fachada).
 */
import {
  registrarTemplate, atualizarTemplate, publicarTemplate, arquivarTemplate,
  listarTemplates, obterTemplate, historicoTemplate, templatesQueReferenciam,
} from '@/lib/sdp';
import { arvoreParaProjecao, projecaoParaArvore } from './projecao.js';

/** Cria um template em `rascunho` (09 §3.4) — mesma operação da fachada, sem lógica adicional. */
export function criarRascunhoNoStudio(definicao, opcoes = {}) {
  return registrarTemplate(definicao, opcoes);
}

/**
 * Abre um template do Registry para edição no Studio: obtém a árvore
 * publicada/rascunho via fachada e converte para a projeção de edição
 * (ADR-004) — o editor nunca recebe a árvore diretamente, nem HTML.
 */
export function abrirTemplateParaEdicao(id, opcoes = {}) {
  const template = obterTemplate(id, opcoes);
  return Object.freeze({ template, projecao: arvoreParaProjecao(template.arvore) });
}

/**
 * Salva uma edição feita no Studio: converte a projeção de volta para
 * árvore semântica (validação estrutural embutida — fail-closed, CT-07) e
 * persiste via `atualizarTemplate` (snapshot-antes-de-update, CT-09,
 * integridade pós-escrita, CT-08 — ambos já garantidos pelo Registry na
 * fachada, este módulo não os reimplementa). NUNCA persiste a projeção nem
 * HTML — somente o resultado de `projecaoParaArvore` (árvore).
 */
export function salvarEdicaoDoStudio(id, projecao, opcoes = {}) {
  const arvore = projecaoParaArvore(projecao);
  return atualizarTemplate(id, { arvore }, opcoes);
}

export function publicarDoStudio(id, opcoes = {}) {
  return publicarTemplate(id, opcoes);
}

export function arquivarDoStudio(id, opcoes = {}) {
  return arquivarTemplate(id, opcoes);
}

export function listarTemplatesDoStudio(filtro = {}) {
  return listarTemplates(filtro);
}

export function historicoDoStudio(id, opcoes = {}) {
  return historicoTemplate(id, opcoes);
}

/** G-AR11 — consulta de impacto do catálogo (10 §2.1), exposta ao Studio para administração segura de placeholders. */
export function templatesQueReferenciamDoStudio(chave, opcoes = {}) {
  return templatesQueReferenciam(chave, opcoes);
}
