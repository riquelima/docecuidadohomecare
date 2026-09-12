/**
 * providers/AniversarioProvider.js
 *
 * Busca os aniversariantes de HOJE — pacientes ativos + profissionais
 * (cuidadoras) ativas — para o widget `aniversarios` do painel inteligente.
 * (Feature nova, 2026-07-24, aprovada pelo usuário.)
 *
 * Fonte dupla, igual ao padrão já usado em `CoverageProvider.js`:
 * `pacientesService.listarAtivos()` + `cuidadorasService.listarAtivas()` em
 * paralelo (`Promise.all`). A regra "é aniversário hoje?" é 100% delegada a
 * `ehAniversarioHoje()` (`lib/dateUtils.js`) — comparação de dia+mês,
 * ano-agnóstica — nenhuma lógica de data duplicada aqui.
 *
 * Contrato:
 *   async buscarAniversariantesHoje(): Promise<Array<{id, nome, tipo}>>
 *   (tipo: 'paciente' | 'profissional'; SmartHeaderEngine espera este array
 *   em `dadosBrutos.aniversariantesHoje`)
 *
 * RB-008: nunca lança — qualquer falha (de qualquer uma das duas fontes) é
 * capturada e loga um `console.warn`, devolvendo `[]` (lista vazia é um
 * estado seguro: o AniversarioWidget resolve para `null` e o widget some da
 * rotação — RB-005 — em vez de quebrar o Smart Header inteiro).
 *
 * NÃO conectado a evento de domínio: não existe hoje nenhum
 * `TIPOS_EVENTO` para "paciente cadastrado"/"profissional cadastrado", e o
 * dado ("quem faz aniversário hoje") já muda naturalmente uma vez por dia —
 * mesmo padrão não-conectado de `AlertProvider.js`/`QuoteProvider.js`, com
 * `refresh()` manual disponível para quando o Smart Header for montado.
 */

import * as pacientesSvc from '@/services/pacientesService';
import * as cuidadorasSvc from '@/services/cuidadorasService';
import { ehAniversarioHoje } from '@/lib/dateUtils';
import { createObservableCache } from './createObservableCache';

/**
 * @returns {Promise<Array<{id: string, nome: string, tipo: 'paciente'|'profissional'}>>}
 */
export async function buscarAniversariantesHoje() {
  try {
    const [pacientes, cuidadoras] = await Promise.all([
      pacientesSvc.listarAtivos({ $autoCancel: false }),
      cuidadorasSvc.listarAtivas({ $autoCancel: false }),
    ]);

    const aniversariantesPacientes = (pacientes || [])
      .filter((p) => ehAniversarioHoje(p.data_nascimento))
      .map((p) => ({ id: p.id, nome: p.nome, tipo: 'paciente' }));

    const aniversariantesCuidadoras = (cuidadoras || [])
      .filter((c) => ehAniversarioHoje(c.data_nascimento))
      .map((c) => ({ id: c.id, nome: c.nome, tipo: 'profissional' }));

    return [...aniversariantesPacientes, ...aniversariantesCuidadoras];
  } catch (e) {
    console.warn('[AniversarioProvider] falha ao buscar aniversariantes de hoje:', e?.message ?? e);
    return []; // RB-008
  }
}

// ── cache observável (sem conexão a evento — ver nota acima) ───────────────

const cache = createObservableCache(buscarAniversariantesHoje);

export const invalidate = cache.invalidate;
export const refresh = cache.refresh;
export const getSnapshot = cache.getSnapshot;
export const subscribe = cache.subscribe;
