/**
 * telemetryService.js
 *
 * Infraestrutura de telemetria de uso — transversal ao Salutis Care OS,
 * não exclusiva de nenhum módulo de negócio.
 * Coleção: telemetry_events (migration 158, EPIC-ARCH-002 — Fase 0)
 *
 * Diferença de `auditService.js`: aquele responde "quem alterou o
 * sistema" (auditoria de configuração); este responde "como o sistema é
 * usado" (telemetria de produto). Domínios paralelos — nenhum substitui
 * o outro. Ver docs/governanca/anexos/EPIC-ARCH-002_TELEMETRIA_PLATAFORMA.md.
 *
 * REGRA NÃO-NEGOCIÁVEL: logTelemetryEvent é fire-and-forget — uma falha
 * de gravação AQUI nunca pode bloquear, atrasar perceptivelmente ou
 * lançar exceção para a ação real do chamador (gerar documento, salvar
 * template, etc.). Mesma blindagem de `logAudit` em auditService.js.
 *
 * Minimização de dado: nenhum evento deve carregar texto de documento,
 * dado clínico ou identificador direto de paciente/cuidadora — apenas
 * metadados de uso. Responsabilidade do chamador; o limite de tamanho do
 * payload (16KB, migration 158) é a única blindagem estrutural.
 *
 * Envelope indexável (filtro/agregação) x payload (snapshot completo do
 * evento) são responsabilidades separadas, não uma escolha entre uma ou
 * outra — `categoria`/`origem` são colunas de primeira classe E também
 * podem constar no payload, por completude e auditabilidade do registro.
 */

import pb from '@/lib/pocketbaseClient';

const COL = 'telemetry_events';
const DEFAULT_EVENT_VERSION = '1';

// ─── logTelemetryEvent ─────────────────────────────────────────────────────────

/**
 * Registra um evento de telemetria de uso.
 * Fire-and-forget — nunca lança exceção; falhas são apenas logadas no
 * console. O chamador NUNCA precisa (nem deve) fazer `await` bloqueante
 * esperando confirmação de escrita para prosseguir com a ação real.
 *
 * @param {object} entry
 *   eventName     string (obrigatório) — snake_case, ex.: "document_generated"
 *   eventVersion  string|undefined — versão do formato do payload deste
 *                 event_name (default: "1")
 *   module        string (obrigatório) — namespace de origem, ex.:
 *                 "geracao_documento", "document_studio_legacy"
 *   occurredAt    Date|string|undefined — momento do evento (default: agora)
 *   categoria     string|undefined — dimensão de classificação de negócio,
 *                 genérica por desenho (indexada)
 *   origem        string|undefined — dimensão de proveniência/motor/canal,
 *                 genérica por desenho (indexada)
 *   entityType    string|undefined — ex.: "template", "documento_gerado"
 *   entityId      string|undefined — id/código da entidade referida
 *   actorId       string|undefined — id de `users`; omitido para eventos
 *                 disparados por sistema/script (o payload pode registrar
 *                 o detalhe, ex.: `{ actor: "sistema" }`)
 *   payload       object|undefined — snapshot completo do evento; nunca
 *                 dado clínico/documento/PII direto (ver cabeçalho)
 *
 * @returns {Promise<void>} nunca rejeita
 */
export async function logTelemetryEvent({
  eventName,
  eventVersion,
  module,
  occurredAt,
  categoria,
  origem,
  entityType,
  entityId,
  actorId,
  payload,
} = {}) {
  try {
    if (!eventName || !module) {
      // Falha de uso do chamador (não de infraestrutura) — ainda assim
      // não lança: fire-and-forget é absoluto, mesmo para erro de chamada.
      console.warn('[telemetryService] logTelemetryEvent chamado sem eventName/module — evento descartado.');
      return;
    }

    const occurred = occurredAt instanceof Date
      ? occurredAt.toISOString()
      : (occurredAt ?? new Date().toISOString());

    await pb.collection(COL).create({
      event_name:    eventName,
      event_version: eventVersion ?? DEFAULT_EVENT_VERSION,
      occurred_at:   occurred,
      module,
      categoria:     categoria ?? '',
      origem:        origem ?? '',
      entity_type:   entityType ?? '',
      entity_id:     entityId ?? '',
      actor_id:      actorId ?? '',
      payload:       payload ?? {},
    }, { $autoCancel: false });
  } catch (err) {
    console.warn('[telemetryService] logTelemetryEvent falhou (não crítico — ação do usuário não é afetada):', err?.message ?? err);
  }
}

// ─── getTelemetryEvents ─────────────────────────────────────────────────────────

/**
 * Busca eventos de telemetria com paginação e filtros — nunca carrega
 * tudo de uma vez.
 *
 * @param {object} options
 *   page       number (default: 1)
 *   perPage    number (default: 25)
 *   eventName  string — filtrar por evento específico ('' = todos)
 *   module     string — filtrar por módulo ('' = todos)
 *   categoria  string — filtrar por categoria ('' = todas)
 *   origem     string — filtrar por origem ('' = todas)
 *   de         string|Date — início do período (occurred_at >=)
 *   ate        string|Date — fim do período (occurred_at <=)
 * @returns {Promise<{items, totalItems, totalPages, page, perPage}>}
 */
export async function getTelemetryEvents({
  page      = 1,
  perPage   = 25,
  eventName = '',
  module    = '',
  categoria = '',
  origem    = '',
  de        = '',
  ate       = '',
} = {}) {
  try {
    const filters = [];
    if (eventName) filters.push(`event_name="${eventName}"`);
    if (module)    filters.push(`module="${module}"`);
    if (categoria) filters.push(`categoria="${categoria}"`);
    if (origem)    filters.push(`origem="${origem}"`);
    if (de)        filters.push(`occurred_at>="${de instanceof Date ? de.toISOString() : de}"`);
    if (ate)       filters.push(`occurred_at<="${ate instanceof Date ? ate.toISOString() : ate}"`);

    return await pb.collection(COL).getList(page, perPage, {
      sort:        '-occurred_at',
      filter:      filters.join(' && ') || '',
      $autoCancel: false,
    });
  } catch (err) {
    console.warn('[telemetryService] getTelemetryEvents falhou:', err?.message ?? err);
    return { items: [], totalItems: 0, totalPages: 0, page: 1, perPage };
  }
}

// ─── aggregateTelemetryEvents ───────────────────────────────────────────────────

/**
 * Agregação (contagem) de eventos, agrupada por qualquer combinação dos
 * campos indexados do envelope (nunca sobre `payload` bruto). É a
 * consulta que responde diretamente perguntas como "quantos documentos
 * gerados por origem, por categoria, neste período?" — o KPI decisório
 * do gate do EPIC-023 (Fase 0 §7).
 *
 * Implementação: busca em lote (paginação interna do PocketBase,
 * `getFullList`) restrita por `eventName` (obrigatório) e período
 * opcional, projetando apenas os campos indexados usados no `groupBy` —
 * nunca o `payload`. Adequado ao volume esperado de eventos desta fase;
 * se o volume crescer a ponto de `getFullList` deixar de ser adequado,
 * a evolução natural é mover a agregação para uma view/consulta no
 * próprio PocketBase — decisão de implementação futura, não desta fase.
 *
 * @param {object} options
 *   eventName  string (obrigatório) — evento a agregar, ex.: "document_generated"
 *   groupBy    string[] — subconjunto de ['module','categoria','origem'] (default: ['origem'])
 *   de         string|Date — início do período (occurred_at >=)
 *   ate        string|Date — fim do período (occurred_at <=)
 * @returns {Promise<Array<{ chave: object, contagem: number }>>}
 */
export async function aggregateTelemetryEvents({
  eventName,
  groupBy = ['origem'],
  de  = '',
  ate = '',
} = {}) {
  const camposValidos = ['module', 'categoria', 'origem'];
  const grupos = groupBy.filter((campo) => camposValidos.includes(campo));

  if (!eventName) {
    console.warn('[telemetryService] aggregateTelemetryEvents chamado sem eventName.');
    return [];
  }

  try {
    const filters = [`event_name="${eventName}"`];
    if (de)  filters.push(`occurred_at>="${de instanceof Date ? de.toISOString() : de}"`);
    if (ate) filters.push(`occurred_at<="${ate instanceof Date ? ate.toISOString() : ate}"`);

    const registros = await pb.collection(COL).getFullList({
      filter:      filters.join(' && '),
      fields:      ['module', 'categoria', 'origem'].join(','), // nunca payload
      $autoCancel: false,
    });

    const contagemPorChave = new Map();
    for (const registro of registros) {
      const chave = grupos.map((campo) => `${campo}=${registro[campo] ?? ''}`).join('|');
      contagemPorChave.set(chave, (contagemPorChave.get(chave) ?? 0) + 1);
    }

    return [...contagemPorChave.entries()].map(([chave, contagem]) => {
      const partes = chave.split('|');
      const grupo = {};
      partes.forEach((parte, i) => { grupo[grupos[i]] = parte.slice(grupos[i].length + 1); });
      return { chave: grupo, contagem };
    });
  } catch (err) {
    console.warn('[telemetryService] aggregateTelemetryEvents falhou:', err?.message ?? err);
    return [];
  }
}
