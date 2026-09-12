/**
 * SchedulesProvider.js — Busca Global, categoria "Escalas" (Fase 1 →
 * HOTFIX ranking).
 *
 * Escopo desta Fase — decisão deliberada, documentada aqui por transparência
 * (ver "AUTONOMIA TOTAL" da especificação): a especificação pede busca por
 * "paciente, profissional, data, turno". Este sistema, porém, NÃO guarda o
 * plantão-dia-a-dia como um registro individual no PocketBase — a grade real
 * (`EscalaPage.jsx`) é COMPUTADA em runtime por `lib/escalaEngine/generator.js`
 * a partir de `escalas_padrao` (o padrão semanal por paciente: cuidadora do
 * turno diurno/noturno). Reimplementar aqui uma segunda leitura desse motor
 * só para a busca arriscaria divergir da contagem oficial de plantões — e a
 * regra de negócio deste projeto é explícita: um plantão é
 * `Cuidadora + Data + Turno`, nunca "quantidade de registros".
 *
 * Por isso, Fase 1 busca sobre `escalas_padrao` (o cadastro-fonte, paciente +
 * cuidadoras diurno/noturno) — cobre "paciente" e "profissional" da
 * especificação com dado real e correto. Um resultado leva à página
 * `/escala`, onde a grade computada (data/turno reais) já existe e pode ser
 * filtrada visualmente. Busca por data/turno específico (ex.: "12/08 Diurno")
 * fica registrada aqui como extensão de Fase 2 — precisa invocar o mesmo
 * `escalaEngine` usado pela página, não uma leitura paralela.
 *
 * RBAC: MODULES.OPERACIONAL (mesmo módulo da rota /escala em roles.js).
 *
 * HOTFIX (ranking) — troca de `bestFieldScore` por `rankMatch`: paciente da
 * escala = "título" (tiers 5/4), nomes de cuidadoras = keywords (tier 1) —
 * mesma prioridade relativa que já tinham (paciente sempre pesava mais que
 * cuidadora antes desta hotfix também).
 */
import { MODULES, canReadModule } from '@/lib/permissions';
import { escalasPadrao } from '@/services/escalasService';
import { rankMatch } from '../rankMatch';
import { createDatasetCache } from './datasetCache';

const dataset = createDatasetCache(() => escalasPadrao.listar({
  expand: 'paciente_id,diurno_cuidadoras,noturno_cuidadoras',
}));

function nomesCuidadoras(escala, campo) {
  const expandido = escala.expand?.[campo];
  if (!expandido) return [];
  const lista = Array.isArray(expandido) ? expandido : [expandido];
  return lista.map((c) => c?.nome).filter(Boolean);
}

export const SchedulesProvider = {
  id: 'escalas',
  label: 'Escalas',
  icon: 'Calendar',
  isAllowed: (role) => canReadModule(role, MODULES.OPERACIONAL),

  // Fase 1.1 — "preload dos providers após login" (ver PatientsProvider.js).
  preload: () => dataset.preload(),

  async search(normalizedQuery, { limit = 10 } = {}) {
    const escalas = await dataset.get();
    return escalas
      .map((escala) => {
        const pacienteNome = escala.expand?.paciente_id?.nome;
        const cuidadoras = [
          ...nomesCuidadoras(escala, 'diurno_cuidadoras'),
          ...nomesCuidadoras(escala, 'noturno_cuidadoras'),
        ];
        return {
          escala,
          pacienteNome,
          cuidadoras,
          ...rankMatch(normalizedQuery, {
            title: pacienteNome,
            // Fase 1.1 — âncora de sinônimo (ex.: "plantao"/"agenda" → "escala"; ver PatientsProvider.js).
            keywords: [...cuidadoras, 'escala'],
          }),
        };
      })
      .filter((entry) => entry.tier > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ escala, pacienteNome, cuidadoras, score }) => ({
        id: escala.id,
        type: 'escalas',
        title: pacienteNome || 'Escala padrão',
        subtitle: cuidadoras.length ? `Profissionais: ${cuidadoras.join(', ')}` : 'Escala padrão',
        route: '/escala',
        score,
      }));
  },
};

export default SchedulesProvider;
