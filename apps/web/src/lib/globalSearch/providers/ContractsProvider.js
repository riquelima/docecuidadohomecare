/**
 * ContractsProvider.js — Busca Global, categoria "Contratos" (Fase 1 →
 * HOTFIX ranking).
 * Campos pesquisados (README): paciente, profissional, número.
 * RBAC: MODULES.COMERCIAL (mesmo módulo que governa PERMISSIONS/ROUTE_ROLES
 * de /contratos — ver lib/permissions.js e lib/roles.js).
 *
 * HOTFIX (ranking) — troca de `bestFieldScore` por `rankMatch`: número do
 * contrato = "título" (tiers 5/4 — o identificador principal do contrato);
 * paciente/profissional = keywords (tier 1).
 */
import { MODULES, canReadModule } from '@/lib/permissions';
import { contratos } from '@/services/contratosService';
import { rankMatch } from '../rankMatch';
import { createDatasetCache } from './datasetCache';

const dataset = createDatasetCache(() => contratos.listar({
  expand: 'paciente_id',
}));

export const ContractsProvider = {
  id: 'contratos',
  label: 'Contratos',
  icon: 'FileSignature',
  isAllowed: (role) => canReadModule(role, MODULES.COMERCIAL),

  // Fase 1.1 — "preload dos providers após login" (ver PatientsProvider.js).
  preload: () => dataset.preload(),

  async search(normalizedQuery, { limit = 10 } = {}) {
    const lista = await dataset.get();
    return lista
      .map((contrato) => {
        const pacienteNome = contrato.expand?.paciente_id?.nome;
        return {
          contrato,
          pacienteNome,
          ...rankMatch(normalizedQuery, {
            title: contrato.numero,
            // Fase 1.1 — âncora de sinônimo (ver PatientsProvider.js).
            keywords: [pacienteNome, contrato.profissional_nome, 'contrato'],
          }),
        };
      })
      .filter((entry) => entry.tier > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ contrato, pacienteNome, score }) => ({
        id: contrato.id,
        type: 'contratos',
        title: contrato.numero ? `Contrato ${contrato.numero}` : 'Contrato',
        subtitle: pacienteNome || 'Contrato',
        route: '/contratos',
        score,
      }));
  },
};

export default ContractsProvider;
