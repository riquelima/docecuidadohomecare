/**
 * PatientsProvider.js — Busca Global, categoria "Pacientes" (Fase 1 →
 * HOTFIX ranking).
 * Campos pesquisados (README): nome, cpf, telefone, responsável.
 * RBAC: MODULES.PACIENTES (mesmo módulo que já protege a rota /pacientes).
 *
 * HOTFIX (ranking) — troca de `bestFieldScore` por `rankMatch`, para
 * participar do ranking GLOBAL único (junto de Páginas/Configurações/etc.)
 * na mesma hierarquia de tiers. `nome` é o "título" (tiers 5/4 — nome exato
 * ou início do nome sempre vence); cpf/telefone/responsável (sem conceito de
 * alias/breadcrumb para um registro de paciente) entram como keywords
 * (tier 1) — mesma prioridade relativa que já tinham antes (nunca disputavam
 * posição com o nome). Ver `rankMatch.js`/`HOTFIX_RANKING_RELATORIO.md`.
 */
import { MODULES, canReadModule } from '@/lib/permissions';
import * as pacientesService from '@/services/pacientesService';
import { rankMatch } from '../rankMatch';
import { createDatasetCache } from './datasetCache';

const dataset = createDatasetCache(() => pacientesService.listar());

function subtitleFor(paciente) {
  const partes = [paciente.cpf, paciente.telefone].filter(Boolean);
  return partes.length ? partes.join(' · ') : 'Paciente';
}

export const PatientsProvider = {
  id: 'pacientes',
  label: 'Pacientes',
  icon: 'UserCheck',
  isAllowed: (role) => canReadModule(role, MODULES.PACIENTES),

  // Fase 1.1 — "preload dos providers após login" (requisito de
  // performance): aquece o cache em segundo plano assim que a Busca Global
  // é registrada (ver hooks/useGlobalSearch.js), sem esperar o usuário
  // digitar nada.
  preload: () => dataset.preload(),

  async search(normalizedQuery, { limit = 10 } = {}) {
    const pacientes = await dataset.get();
    return pacientes
      .map((paciente) => ({
        paciente,
        ...rankMatch(normalizedQuery, {
          title: paciente.nome,
          keywords: [
            paciente.cpf,
            paciente.telefone,
            // Campo de responsável varia por origem de cadastro — tenta as
            // variações mais comuns no schema sem quebrar se nenhuma existir.
            paciente.responsavel_nome ?? paciente.responsavel ?? paciente.nome_responsavel,
            // Fase 1.1 — "sinônimos" (ex.: "cliente" → "paciente"): âncora de
            // categoria — nunca disputa posição com um match real de
            // nome/cpf/telefone (tier 1, mesma faixa das demais keywords),
            // só amplia o alcance quando o termo digitado é um apelido
            // conhecido da categoria (ver SYNONYMS em normalizeSearchText.js).
            'paciente',
          ],
        }),
      }))
      .filter((entry) => entry.tier > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ paciente, score }) => ({
        id: paciente.id,
        type: 'pacientes',
        title: paciente.nome,
        subtitle: subtitleFor(paciente),
        route: `/pacientes/${paciente.id}`,
        score,
      }));
  },
};

export default PatientsProvider;
