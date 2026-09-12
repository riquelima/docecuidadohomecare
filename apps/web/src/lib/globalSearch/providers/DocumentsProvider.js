/**
 * DocumentsProvider.js — Busca Global, categoria "Documentos" (Fase 1 →
 * HOTFIX ranking).
 * Campos pesquisados (README): documentos, templates, contratos, SDP —
 * cobertos aqui pelos campos-snapshot de `documentos_gerados`
 * (`template_nome_snapshot`/`codigo_template_sdp`/`categoria_documento`),
 * que já são a fonte de verdade pós SDP Cutover Final (ver
 * `documentosService.js`) — cobre "documento gerado" e "modelo/template" que
 * o originou num único resultado, sem duplicar contra um ContractsProvider
 * (contratos têm sua própria categoria).
 * RBAC: mesma matriz de rota de `/documentos-central/todos` (roles.js) — não
 * existe um MODULES.* dedicado a Documentos nesta versão do RBAC funcional,
 * então este Provider usa `podeAcessar()` diretamente (a mesma checagem que
 * já protege a navegação real para essa tela).
 *
 * HOTFIX (ranking) — troca de `bestFieldScore` por `rankMatch`: título do
 * documento/template = "título" (tiers 5/4); código SDP, categoria e
 * paciente = keywords (tier 1).
 */
import { podeAcessar } from '@/lib/roles';
import { docsGerados } from '@/services/documentosService';
import { rankMatch } from '../rankMatch';
import { createDatasetCache } from './datasetCache';

const ROTA_DOCUMENTOS = '/documentos-central/todos';

const dataset = createDatasetCache(async () => {
  const { dados } = await docsGerados.listarPaginado(1, 200);
  return dados;
});

export const DocumentsProvider = {
  id: 'documentos',
  label: 'Documentos',
  icon: 'FileText',
  isAllowed: (role) => podeAcessar(role, ROTA_DOCUMENTOS),

  // Fase 1.1 — "preload dos providers após login" (ver PatientsProvider.js).
  preload: () => dataset.preload(),

  async search(normalizedQuery, { limit = 10 } = {}) {
    const lista = await dataset.get();
    return lista
      .map((documento) => {
        const pacienteNome = documento.expand?.paciente_id?.nome;
        const titulo = documento.template_nome_snapshot || documento.categoria_documento || 'Documento';
        return {
          documento,
          titulo,
          pacienteNome,
          ...rankMatch(normalizedQuery, {
            title: titulo,
            // Fase 1.1 — âncora de sinônimo (ver PatientsProvider.js).
            keywords: [documento.codigo_template_sdp, documento.categoria_documento, pacienteNome, 'documento'],
          }),
        };
      })
      .filter((entry) => entry.tier > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ documento, titulo, pacienteNome, score }) => ({
        id: documento.id,
        type: 'documentos',
        title: titulo,
        subtitle: pacienteNome ? `Paciente: ${pacienteNome}` : 'Documento gerado',
        route: ROTA_DOCUMENTOS,
        score,
      }));
  },
};

export default DocumentsProvider;
