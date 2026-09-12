/**
 * useContratoDocumentos.js — Hook especializado para contratos documentais de um paciente
 * Sprint 9 — Integração Motor Documental com Contratos
 *
 * Responsabilidades:
 *   - Listar documentos gerados do tipo "contrato" para um paciente
 *   - Gerar novo contrato via SDP (com snapshot completo)
 *   - Criar nova versão a partir de um contrato existente
 *   - Identificar o contrato vigente (não terminal, mais recente)
 *
 * SDP CUTOVER FINAL (2026-07-22) — MIGRADO INTEGRALMENTE. Antes: `gerarContrato`/
 * `criarNovaVersao` tentavam `wfe.executar(WORKFLOW_IDS.GERACAO_CONTRATO, ...)`
 * (workflow que só orquestrava validação + `DocumentEngine.generate()`) e, em
 * caso de falha do WFE, caíam (fail-open) para `DocumentEngine.generate()`
 * direto. Agora: chamam `gerarDocumentoViaSdp()` diretamente — sem WFE, sem
 * DocumentEngine, sem fallback duplo (o workflow GERACAO_CONTRATO foi
 * removido de workflowDefinitions.js/workflowRegistry.js/workflowExecutor.js
 * por não ter mais nenhum consumidor). `fetchTemplatesContrato` (que listava
 * a collection legada `templates`) foi removida deste hook — a seleção de
 * template agora vem do SDP Template Registry, resolvida em
 * `GerarContratoModal.jsx` (mesmo padrão do `GerarDocumentoModal.jsx`,
 * Etapa 3.4).
 *
 * SDP CUTOVER FINAL — Etapa 3 (2026-07-22): este hook deixou de depender de
 * `templates` (collection legada) para categorizar documentos. Antes:
 * filtrava por `template_id.categoria = 'contrato'` via `expand` em runtime
 * (relation para `templates`). Agora: filtra por `categoria_documento`, um
 * snapshot de primeira classe gravado por `gerarDocumentoViaSdp` no momento
 * da geração (migration 155/156, fonte: `sdp_templates.categoria` via
 * Registry SDP — nunca mais `templates`). Mesma mudança para o nome do
 * template usado como fallback em `criarNovaVersao` (agora sempre
 * `template_nome_snapshot`, nunca `expand.template_id.nome`) e para a
 * contagem de reemissões (agora por `codigo_template_sdp`, nunca por
 * `template_id`).
 */

import { useCallback } from 'react';
// SDP CUTOVER FINAL · Etapa 3.3 — arquivamento migrado para a camada
// independente de Workflow Documental (não mais DocumentEngine.arquivar).
import { podeTransicionar, arquivar as workflowArquivar } from '@/lib/document-workflow/index.js';
import { toast } from 'sonner';
// A0.3: DAL — acesso via services
import { docsGerados as docsSvc } from '@/services/documentosService';
import { contratos as contratosSvc } from '@/services/contratosService';
import { gerarDocumentoViaSdp } from '@/lib/documentos-sdp/geracao-consumidor/index.js';
import { obterMapper } from '@/lib/documentos-sdp/context-builder/mappers/index.js';

// ── Estados que indicam documento "ativo" (contrato vigente) ─────────────────
// Não são terminais e representam um contrato em uso
const ESTADOS_VIGENTE = ['gerado', 'em_revisao', 'aprovado'];

// ── Estados terminais (documento finalizado) ─────────────────────────────────
const ESTADOS_ANTERIORES = ['cancelado', 'arquivado'];

export const useContratoDocumentos = () => {

  /**
   * Busca todos os documentos gerados de categoria 'contrato' para um paciente.
   * Ordena do mais recente para o mais antigo.
   *
   * @param {string} pacienteId
   * @returns {Promise<Object[]>} Lista de documentos (categoria_documento já promovido a campo próprio)
   */
  const fetchContratoDocumentos = useCallback(async (pacienteId) => {
    if (!pacienteId) return [];
    try {
      // PERF-005: 1 req HTTP. Filtro client-side por categoria_documento
      // (snapshot próprio — Etapa 3, sem expand/sem `templates`). A0.3: via service
      const items = await docsSvc.listarPorPaciente(pacienteId);
      return items.filter(d => d.categoria_documento === 'contrato');
    } catch (err) {
      console.error('[useContratoDocumentos] fetchContratoDocumentos:', err);
      return [];
    }
  }, []);

  /**
   * Retorna o contrato vigente (mais recente não-terminal) a partir de uma lista.
   * Não faz nova chamada ao PocketBase — opera sobre a lista já carregada.
   *
   * @param {Object[]} documentos
   * @returns {Object|null}
   */
  const getContratoVigente = useCallback((documentos) => {
    if (!documentos?.length) return null;
    // Já ordenados por -created; pegar o primeiro em estado vigente
    return documentos.find(d => ESTADOS_VIGENTE.includes(d.status)) || null;
  }, []);

  /**
   * Retorna todos os documentos do histórico EXCETO o vigente atual.
   *
   * BUG-SDP-003 (homologação SDP CUTOVER FINAL, 2026-07-22): antes filtrava
   * só por status terminal (`ESTADOS_ANTERIORES` = cancelado/arquivado).
   * Isso deixava documentos "órfãos" invisíveis na tela sempre que
   * `criarNovaVersao` não conseguia arquivar o contrato anterior — o que
   * acontece sempre que o anterior está em `gerado` (o estado mais comum
   * logo após a geração, antes de qualquer revisão/aprovação): a tabela de
   * transições do Workflow Documental (`lib/document-workflow/index.js`,
   * idêntica à do motor legado) só permite `arquivado` a partir de
   * `aprovado`/`pdf_gerado`/`assinado` — nunca direto de `gerado`. Reproduzido
   * ao vivo nesta homologação: reemitir um contrato recém-gerado criava um
   * 2º documento "vigente" que ficava com "2 contratos no histórico" mas
   * apenas 1 visível (nem no card de vigente, nem em Anteriores, nem no
   * bloco de "outros estados" — que também excluía `gerado`).
   * Correção na origem (não pontual): em vez de decidir "anterior" pelo
   * status, decide pela IDENTIDADE — é "anterior" tudo que não é o
   * documento vigente selecionado por `getContratoVigente`, independente do
   * status em que ficou. Não altera a tabela de transições do Workflow
   * (mudança de regra de negócio mais ampla, fora do escopo desta correção)
   * — apenas garante que nenhum documento gerado fique invisível na UI.
   *
   * @param {Object[]} documentos
   * @param {Object|null} contratoVigente — o documento retornado por getContratoVigente(documentos)
   * @returns {Object[]}
   */
  const getContratosAnteriores = useCallback((documentos, contratoVigente) => {
    if (!documentos?.length) return [];
    if (!contratoVigente) return documentos;
    return documentos.filter(d => d.id !== contratoVigente.id);
  }, []);

  /**
   * Gera um novo contrato para o paciente, a partir de um template do SDP
   * Template Registry (categoria 'contrato'). Toda a lógica de snapshot,
   * versionamento, idempotência e histórico é feita por `gerarDocumentoViaSdp`.
   *
   * SDP CUTOVER FINAL (2026-07-22): chama `gerarDocumentoViaSdp` diretamente
   * — nenhum WFE, nenhum DocumentEngine (ver cabeçalho do arquivo).
   *
   * @param {Object} params
   * @param {string} params.codigoSdp          — `codigo` do template no Registry da SDP
   * @param {Function} params.mapper           — mapper de contexto do template selecionado
   * @param {string} [params.nomeTemplateLegado] — DEPRECATED (Etapa 3): não é mais usado, ver `geracao-consumidor/index.js`
   * @param {string} params.pacienteId         — ID do paciente
   * @param {string} [params.contratoId]       — ID do contrato (collection `contratos`) para dados financeiros
   * @param {string} [params.titulo]           — Título do documento (gerado automaticamente se omitido)
   * @param {Object} [params.extras]           — campos de negócio exigidos pelo mapper (Form Renderer)
   * @returns {Promise<Object>} Documento gerado
   */
  const gerarContrato = useCallback(async ({ codigoSdp, mapper, nomeTemplateLegado, pacienteId, contratoId, titulo, extras }) => {
    if (!codigoSdp || !pacienteId) {
      throw new Error('codigoSdp e pacienteId são obrigatórios para gerar um contrato.');
    }
    const tituloFinal = titulo?.trim() || `Contrato — ${new Date().toLocaleDateString('pt-BR')}`;
    return gerarDocumentoViaSdp({
      codigoSdp, mapper, nomeTemplateLegado,
      titulo: tituloFinal,
      pacienteId,
      contratoId: contratoId || null,
      extras,
      motivo: 'Geração de contrato via módulo de Contratos do Paciente',
    });
  }, []);

  /**
   * Cria uma nova versão de um contrato existente.
   * Gera um novo documento a partir do MESMO template SDP, com os dados
   * atuais do domínio (o resto — extras que o Context Builder não deriva —
   * é reaproveitado do documento original, sem pedir de novo ao usuário).
   * O documento original não é modificado — o histórico fica preservado.
   *
   * SDP CUTOVER FINAL (2026-07-22): chama `gerarDocumentoViaSdp` diretamente
   * (sem WFE/DocumentEngine). O `codigoSdp` e os `extras` da geração
   * original são recuperados de `documentoOriginal.dados_snapshot._meta` /
   * corpo (o mesmo JSON que `gerarDocumentoViaSdp` grava — ver
   * `geracao-consumidor/index.js`), fundindo todos os namespaces do
   * contexto mapeado anterior num objeto flat (mesma técnica do
   * BUG-SDP-001, `GerarDocumentoModal.jsx`) — campos que o mapper não
   * referencia são ignorados, sem duplicar lógica de negócio.
   *
   * Registro de histórico: a ação 'nova_versao' é registrada no novo documento,
   * e o documento anterior é arquivado para manter somente um vigente.
   *
   * @param {Object} documentoOriginal  — documento de origem (com dados_snapshot)
   * @param {string} [pacienteId]       — pacienteId para nova geração
   * @param {string} [contratoId]       — contratoId para nova geração
   * @returns {Promise<Object>} Novo documento gerado
   */
  const criarNovaVersao = useCallback(async (documentoOriginal, pacienteId, contratoId) => {
    let snapshot;
    try {
      snapshot = typeof documentoOriginal?.dados_snapshot === 'string'
        ? JSON.parse(documentoOriginal.dados_snapshot)
        : (documentoOriginal?.dados_snapshot || {});
    } catch {
      throw new Error('Não foi possível ler o snapshot do documento original (dados_snapshot inválido).');
    }
    const codigoSdp = snapshot?._meta?.codigo_sdp;
    if (!codigoSdp) {
      throw new Error('Documento original não possui codigo_sdp no snapshot — não é possível reemitir via SDP.');
    }
    const mapper = obterMapper(codigoSdp);
    // Etapa 3: nunca mais `expand.template_id.nome` — só o snapshot próprio.
    const nomeTemplateLegado = documentoOriginal.template_nome_snapshot;
    if (!nomeTemplateLegado) {
      throw new Error('Documento original não possui template_nome_snapshot — não é possível reemitir.');
    }
    // Funde todos os namespaces do contexto mapeado anterior (exceto _meta)
    // num objeto flat, reaproveitado como `extras` da nova geração.
    const { _meta, ...namespacesAnteriores } = snapshot;
    const extrasReaproveitados = Object.assign({}, ...Object.values(namespacesAnteriores));

    const tituloOriginal = documentoOriginal.titulo || 'Contrato';
    // Remove sufixos anteriores de reemissão antes de adicionar o novo
    const tituloBase = tituloOriginal.replace(/\s*\(Reemissão #\d+\)$/, '').trim();

    // Conta reemissões anteriores para numerar.
    // Etapa 3: filtra por `codigo_template_sdp` (snapshot próprio, Registry
    // SDP) em vez de `template_id` (relation legada — deixou de ser
    // populada por `gerarDocumentoViaSdp`, ver geracao-consumidor/index.js).
    let numeroReemissao = 1;
    try {
      // PERF-005b: bounded por paciente + template. A0.3: via service
      const anteriores = await docsSvc.listarPorPaciente(pacienteId, {
        filter: `paciente_id = "${pacienteId}" && codigo_template_sdp = "${codigoSdp}"`,
        fields: 'id,titulo',
      });
      const reemissoes = anteriores.filter(d => d.titulo?.includes('Reemissão'));
      numeroReemissao = reemissoes.length + 1;
    } catch {
      // Ignora — usa 1 como padrão
    }

    // Arquivar o documento original para manter apenas um vigente
    // (Etapa 3.3: via document-workflow — não mais DocumentEngine.arquivar)
    try {
      const estadoAtual = documentoOriginal.status;
      if (podeTransicionar(estadoAtual, 'arquivado')) {
        await workflowArquivar(documentoOriginal.id, { descricao: `Arquivado automaticamente — reemissão #${numeroReemissao}` });
      }
    } catch (err) {
      // Não bloqueia a nova geração se não conseguir arquivar o anterior
      console.warn('[useContratoDocumentos] Não foi possível arquivar o documento anterior:', err.message);
    }

    return gerarDocumentoViaSdp({
      codigoSdp,
      mapper,
      nomeTemplateLegado,
      titulo: `${tituloBase} (Reemissão #${numeroReemissao})`,
      pacienteId,
      contratoId: contratoId || null,
      extras: extrasReaproveitados,
      motivo: `Reemissão #${numeroReemissao} do contrato`,
    });
  }, []);

  /**
   * Busca contratos ativos (collection 'contratos') de um paciente.
   * Usado para pré-selecionar o contrato financeiro ao gerar o documento.
   * @param {string} pacienteId
   * @returns {Promise<Object[]>}
   */
  const fetchContratosPaciente = useCallback(async (pacienteId) => {
    if (!pacienteId) return [];
    try {
      // PERF-005d: um paciente tem poucos contratos. A0.3: via service
      return contratosSvc.listar({
        filter: `paciente_id = "${pacienteId}" && status = "vigente"`,
        sort: '-created',
      });
    } catch (err) {
      console.error('[useContratoDocumentos] fetchContratosPaciente:', err);
      return [];
    }
  }, []);

  return {
    fetchContratoDocumentos,
    getContratoVigente,
    getContratosAnteriores,
    gerarContrato,
    criarNovaVersao,
    fetchContratosPaciente,
    // Exporta constantes úteis para a UI
    ESTADOS_VIGENTE,
    ESTADOS_ANTERIORES,
  };
};

export default useContratoDocumentos;
