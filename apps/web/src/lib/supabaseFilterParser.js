/**
 * supabaseFilterParser.js
 * Traduz expressoes de filtro e sort do formato PocketBase para PostgREST (@supabase/supabase-js).
 */

function escapeValueForPb(val) {
  if (val === null || val === undefined) return '""';
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (val instanceof Date) return `"${val.toISOString()}"`;
  const str = String(val).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `"${str}"`;
}

/**
 * Replica pb.filter(raw, params) substituindo {:nome} com escape seguro.
 */
export function bindPocketBaseFilter(raw, params = {}) {
  if (!raw || typeof raw !== 'string') return '';
  if (!params || typeof params !== 'object') return raw;
  return raw.replace(/\{:([A-Za-z0-9_]+)\}/g, (match, key) => {
    if (!(key in params)) return match;
    return escapeValueForPb(params[key]);
  });
}

function normalizeDateLiteral(val) {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(trimmed)) {
    return trimmed.replace(' ', 'T') + 'Z';
  }
  return trimmed;
}

function postgrestEscapeScalar(val) {
  if (val === null || val === undefined) return 'null';
  const s = String(val);
  if (/[\s,()":]/.test(s) || s === '') {
    return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  }
  return s;
}

function compileComparison(field, op, litToken, tableMeta) {
  const isDate = tableMeta?.dates?.includes(field);
  const isRelation = Boolean(tableMeta?.relations?.[field] && !tableMeta.relations[field].multi);
  const isNullableText = isDate || isRelation;
  let val = litToken.value;

  if (litToken.type === 'NULL') {
    if (op === '=') return `${field}.is.null`;
    if (op === '!=') return `${field}.not.is.null`;
  }

  if (litToken.type === 'STRING' && val === '') {
    if (isDate || isRelation) {
      return op === '='
        ? (isDate ? `${field}.is.null` : `or(${field}.is.null,${field}.eq."")`)
        : (isDate ? `${field}.not.is.null` : `and(${field}.not.is.null,${field}.neq."")`);
    }
    if (op === '=') return `or(${field}.is.null,${field}.eq."")`;
    if (op === '!=') return `and(${field}.not.is.null,${field}.neq."")`;
  }

  if (isDate && litToken.type === 'STRING') {
    val = normalizeDateLiteral(val);
  }

  if (op === '~' || op === '!~') {
    const pattern = `*${String(val ?? '').replace(/\*/g, '')}*`;
    const pgOp = op === '~' ? 'ilike' : 'not.ilike';
    return `${field}.${pgOp}.${postgrestEscapeScalar(pattern)}`;
  }

  const map = {
    '=': 'eq',
    '!=': 'neq',
    '>': 'gt',
    '>=': 'gte',
    '<': 'lt',
    '<=': 'lte',
  };
  const pgOp = map[op] || 'eq';
  if (pgOp === 'neq' && isNullableText && val !== null && val !== '') {
    return `or(${field}.is.null,${field}.neq.${postgrestEscapeScalar(val)})`;
  }
  return `${field}.${pgOp}.${postgrestEscapeScalar(val)}`;
}

/**
 * Converte string de filtro PocketBase para expressao logica PostgREST (.or / .and).
 * Retorna null se filtro vazio.
 */
export function pocketBaseFilterToPostgrest(filterStr, tableMeta = null) {
  if (!filterStr || typeof filterStr !== 'string' || !filterStr.trim()) return null;

  // Tokenizador limpo sem flag global vazada
  const input = filterStr.trim();
  const tokens = [];
  let i = 0;
  const n = input.length;

  while (i < n) {
    const ch = input[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    if (ch === '(' || ch === ')') { tokens.push({ type: ch, value: ch }); i += 1; continue; }
    if (input.startsWith('&&', i)) { tokens.push({ type: 'AND', value: '&&' }); i += 2; continue; }
    if (input.startsWith('||', i)) { tokens.push({ type: 'OR', value: '||' }); i += 2; continue; }

    let matched = false;
    for (const op of ['!=', '>=', '<=', '!~', '?=', '=', '>', '<', '~']) {
      if (input.startsWith(op, i)) {
        tokens.push({ type: 'OP', value: op });
        i += op.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    if (ch === '"' || ch === "'") {
      const quote = ch;
      i += 1;
      let val = '';
      while (i < n && input[i] !== quote) {
        if (input[i] === '\\' && i + 1 < n) {
          val += input[i + 1];
          i += 2;
        } else {
          val += input[i];
          i += 1;
        }
      }
      if (i < n && input[i] === quote) i += 1;
      tokens.push({ type: 'STRING', value: val });
      continue;
    }

    let word = '';
    while (i < n && !/[\s()&|=!><~?]/.test(input[i])) {
      word += input[i];
      i += 1;
    }
    if (word === 'true' || word === 'false') {
      tokens.push({ type: 'BOOL', value: word === 'true' });
    } else if (word === 'null') {
      tokens.push({ type: 'NULL', value: null });
    } else if (/^-?\d+(\.\d+)?$/.test(word)) {
      tokens.push({ type: 'NUMBER', value: Number(word) });
    } else if (word) {
      tokens.push({ type: 'IDENT', value: word });
    }
  }

  let pos = 0;
  const peek = () => tokens[pos] || null;
  const consume = () => tokens[pos++];

  function parseOr() {
    const parts = [parseAnd()];
    while (peek()?.type === 'OR') {
      consume();
      parts.push(parseAnd());
    }
    if (parts.length === 1) return parts[0];
    return `or(${parts.join(',')})`;
  }

  function parseAnd() {
    const parts = [parsePrimary()];
    while (peek()?.type === 'AND') {
      consume();
      parts.push(parsePrimary());
    }
    if (parts.length === 1) return parts[0];
    return `and(${parts.join(',')})`;
  }

  function parsePrimary() {
    if (peek()?.type === '(') {
      consume();
      const inner = parseOr();
      if (peek()?.type === ')') consume();
      return inner;
    }
    const lhs = consume();
    const op = consume();
    const rhs = consume();
    if (!lhs || !op || !rhs) {
      throw new Error(`Filtro invalido proximo ao token ${pos}: "${filterStr}"`);
    }
    return compileComparison(lhs.value, op.value, rhs, tableMeta);
  }

  const expr = parseOr();
  if (!expr) return null;
  // PostgREST .or() exige lista separada por virgula ou grupo and(...)
  return expr;
}

/**
 * Aplica expressao de filtro PocketBase a uma query Supabase PostgREST.
 */
export function applyPocketBaseFilter(query, filterStr, tableMeta = null) {
  const expr = pocketBaseFilterToPostgrest(filterStr, tableMeta);
  if (!expr) return query;
  if (expr.startsWith('or(') && expr.endsWith(')')) {
    return query.or(expr.slice(3, -1));
  }
  if (expr.startsWith('and(') && expr.endsWith(')')) {
    return query.or(`and(${expr.slice(4, -1)})`);
  }
  return query.or(expr);
}

/**
 * Converte sort PocketBase ("-created,nome") em chamadas .order() do Supabase.
 */
export function applyPocketBaseSort(query, sortStr) {
  if (!sortStr || typeof sortStr !== 'string') return query;
  let q = query;
  for (const part of sortStr.split(',').map((s) => s.trim()).filter(Boolean)) {
    const desc = part.startsWith('-');
    const col = desc || part.startsWith('+') ? part.slice(1) : part;
    if (col) q = q.order(col, { ascending: !desc });
  }
  return q;
}
