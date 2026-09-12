/**
 * ProfessionalsProvider.js — Busca Global, categoria "Profissionais"
 * (Fase 1 → HOTFIX ranking).
 * Campos pesquisados (README): nome, cpf, profissão, coren.
 * RBAC: MODULES.CUIDADORAS (mesmo módulo que já protege a rota /cuidadoras —
 * label de menu "Profissionais", ver menuConfig.js).
 *
 * Nota de implementação: `profissao`/`coren` são os nomes de campo pedidos
 * pela especificação; se o schema real da collection `cuidadoras` usar outro
 * nome, o `rankMatch` abaixo simplesmente ignora o campo ausente (não
 * lança) — vale conferir contra o schema do PocketBase numa validação
 * funcional posterior.
 *
 * HOTFIX (ranking) — troca de `bestFieldScore` por `rankMatch` (ver
 * PatientsProvider.js para o mesmo raciocínio: nome = título/tiers 5-4,
 * demais campos = keywords/tier 1).
 */
import { MODULES, canReadModule } from '@/lib/permissions';
import * as cuidadorasService from '@/services/cuidadorasService';
import { rankMatch } from '../rankMatch';
import { createDatasetCache } from './datasetCache';

const dataset = createDatasetCache(() => cuidadorasService.listar());

function subtitleFor(cuidadora) {
  const partes = [cuidadora.profissao, cuidadora.coren].filter(Boolean);
  return partes.length ? partes.join(' · ') : 'Profissional';
}

export const ProfessionalsProvider = {
  id: 'profissionais',
  label: 'Profissionais',
  icon: 'Users',
  isAllowed: (role) => canReadModule(role, MODULES.CUIDADORAS),

  // Fase 1.1 — "preload dos providers após login" (ver PatientsProvider.js).
  preload: () => dataset.preload(),

  async search(normalizedQuery, { limit = 10 } = {}) {
    const cuidadoras = await dataset.get();
    return cuidadoras
      .map((cuidadora) => ({
        cuidadora,
        ...rankMatch(normalizedQuery, {
          title: cuidadora.nome,
          keywords: [
            cuidadora.cpf,
            cuidadora.profissao,
            cuidadora.coren,
            // Fase 1.1 — âncora de sinônimo (ver PatientsProvider.js).
            'profissional',
          ],
        }),
      }))
      .filter((entry) => entry.tier > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ cuidadora, score }) => ({
        id: cuidadora.id,
        type: 'profissionais',
        title: cuidadora.nome,
        subtitle: subtitleFor(cuidadora),
        route: '/cuidadoras',
        score,
      }));
  },
};

export default ProfessionalsProvider;
