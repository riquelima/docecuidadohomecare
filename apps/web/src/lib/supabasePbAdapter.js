/**
 * supabasePbAdapter.js
 * Adaptador oficial sobre @supabase/supabase-js expondo o contrato consumido
 * pelos Services, Hooks, Engines e Agent Runtime do Salutis Care OS.
 */
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_SCHEMA_META } from './supabaseSchemaMeta.js';
import {
  applyPocketBaseFilter,
  applyPocketBaseSort,
  bindPocketBaseFilter,
} from './supabaseFilterParser.js';

const BUCKET_PUBLIC = 'salutis-public';
const BUCKET_PRIVATE = 'salutis-private';

function gerarId15() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < 15; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function toPbLikeError(err, fallbackStatus = 400) {
  if (!err) return Object.assign(new Error('Erro desconhecido'), { status: fallbackStatus });
  if (typeof err.status === 'number' && err.message) return err;

  const msg = err.message || String(err);
  let status = fallbackStatus;
  if (err.code === 'PGRST116') status = 404;
  else if (err.code === '42501') status = 403;
  else if (err.code === '23505' || err.code === '23503' || err.code === 'P0001') status = 400;
  else if (/invalid login credentials/i.test(msg)) status = 400;
  else if (/failed to fetch|network|fetcherror|econnrefused/i.test(msg)) status = 0;

  const wrapped = new Error(msg);
  wrapped.status = status;
  wrapped.code = err.code;
  wrapped.data = { message: msg, details: err.details, hint: err.hint };
  wrapped.originalError = err;
  return wrapped;
}

function isFileLike(v) {
  if (!v || typeof v !== 'object') return false;
  if (typeof File !== 'undefined' && v instanceof File) return true;
  if (typeof Blob !== 'undefined' && v instanceof Blob) return true;
  return typeof v.arrayBuffer === 'function' && typeof v.size === 'number';
}

export function createSupabasePbAdapter({
  supabaseUrl,
  supabaseKey,
  persistSession = true,
  isAgentRuntime = false,
  storageKey = 'salutis-supabase-auth',
} = {}) {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('[supabaseClient] SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY sao obrigatorios.');
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession,
      autoRefreshToken: persistSession,
      detectSessionInUrl: false,
      storageKey,
    },
  });

  const signedUrlCache = new Map();
  const authListeners = new Set();
  const PROFILE_CACHE_KEY = `${storageKey}:profile`;

  function readCachedProfile() {
    if (!persistSession || typeof window === 'undefined' || !window.localStorage) return null;
    try {
      const raw = window.localStorage.getItem(PROFILE_CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeCachedProfile(model) {
    if (!persistSession || typeof window === 'undefined' || !window.localStorage) return;
    try {
      if (model) window.localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(model));
      else window.localStorage.removeItem(PROFILE_CACHE_KEY);
    } catch {
      // ignora quota/privacy mode
    }
  }

  const authState = {
    token: '',
    model: readCachedProfile(),
  };

  // Hidrata token sincrono do localStorage quando disponivel no browser
  if (persistSession && typeof window !== 'undefined' && window.localStorage) {
    try {
      const rawSession = window.localStorage.getItem(storageKey);
      if (rawSession) {
        const parsed = JSON.parse(rawSession);
        if (parsed?.access_token) authState.token = parsed.access_token;
      }
    } catch {
      // ignora
    }
  }

  function notifyAuthChange() {
    for (const cb of authListeners) {
      try {
        cb(authState.token, authState.model);
      } catch {
        // isolamento
      }
    }
  }

  const authStore = {
    get token() {
      return authState.token;
    },
    get model() {
      return authState.model;
    },
    get record() {
      return authState.model;
    },
    get isValid() {
      return Boolean(authState.token && authState.model);
    },
    save(token, model) {
      authState.token = token || '';
      authState.model = model || null;
      writeCachedProfile(authState.model);
      notifyAuthChange();
    },
    clear() {
      authState.token = '';
      authState.model = null;
      writeCachedProfile(null);
      supabase.auth.signOut().catch(() => {});
      notifyAuthChange();
    },
    onChange(cb, fireImmediately = false) {
      if (typeof cb !== 'function') return () => {};
      authListeners.add(cb);
      if (fireImmediately) {
        try {
          cb(authState.token, authState.model);
        } catch {
          // ignora
        }
      }
      return () => authListeners.delete(cb);
    },
  };

  if (persistSession) {
    supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        if (authState.token || authState.model) {
          authState.token = '';
          authState.model = null;
          writeCachedProfile(null);
          notifyAuthChange();
        }
      } else if (session.access_token !== authState.token) {
        authState.token = session.access_token;
        notifyAuthChange();
      }
    });
  }

  async function resolveExpands(records, expandStr, tableName) {
    if (!expandStr || !Array.isArray(records) || records.length === 0) return records;
    const paths = expandStr.split(',').map((s) => s.trim()).filter(Boolean);
    if (!paths.length) return records;

    async function expandLevel(currentRecords, currentTable, relField, nestedPath) {
      const meta = SUPABASE_SCHEMA_META[currentTable];
      const relInfo = meta?.relations?.[relField];
      if (!relInfo?.target) return;

      const ids = new Set();
      for (const rec of currentRecords) {
        if (!rec) continue;
        const val = rec[relField];
        if (Array.isArray(val)) val.forEach((id) => id && ids.add(id));
        else if (val) ids.add(val);
      }
      if (!ids.size) return;

      const idList = [...ids];
      const relatedMap = new Map();
      for (let i = 0; i < idList.length; i += 200) {
        const chunk = idList.slice(i, i + 200);
        const { data } = await supabase.from(relInfo.target).select('*').in('id', chunk);
        for (const row of data || []) relatedMap.set(row.id, row);
      }

      const nextLevelRecords = [];
      for (const rec of currentRecords) {
        if (!rec) continue;
        const val = rec[relField];
        if (!rec.expand) rec.expand = {};
        if (Array.isArray(val)) {
          const resolved = val.map((id) => relatedMap.get(id)).filter(Boolean);
          rec.expand[relField] = resolved;
          nextLevelRecords.push(...resolved);
        } else if (val && relatedMap.has(val)) {
          const resolved = relatedMap.get(val);
          rec.expand[relField] = resolved;
          nextLevelRecords.push(resolved);
        }
      }

      if (nestedPath && nextLevelRecords.length) {
        const dotIdx = nestedPath.indexOf('.');
        const nextField = dotIdx === -1 ? nestedPath : nestedPath.slice(0, dotIdx);
        const rest = dotIdx === -1 ? null : nestedPath.slice(dotIdx + 1);
        await expandLevel(nextLevelRecords, relInfo.target, nextField, rest);
      }
    }

    for (const fullPath of paths) {
      const dotIdx = fullPath.indexOf('.');
      const firstField = dotIdx === -1 ? fullPath : fullPath.slice(0, dotIdx);
      const rest = dotIdx === -1 ? null : fullPath.slice(dotIdx + 1);
      await expandLevel(records, tableName, firstField, rest);
    }
    return records;
  }

  async function warmProtectedFileUrls(tableName, records) {
    const meta = SUPABASE_SCHEMA_META[tableName];
    if (!meta?.files || !records?.length) return;
    const protectedFields = Object.entries(meta.files).filter(([, cfg]) => cfg.protected);
    if (!protectedFields.length) return;

    const tasks = [];
    for (const rec of records) {
      if (!rec) continue;
      for (const [fieldName] of protectedFields) {
        const raw = rec[fieldName];
        const paths = Array.isArray(raw) ? raw : raw ? [raw] : [];
        for (const p of paths) {
          if (!p || /^https?:\/\//i.test(p)) continue;
          const objectPath = p.includes('/') ? p : `${tableName}/${rec.id}/${p}`;
          const cacheKey = `${tableName}:${rec.id}:${p}`;
          if (signedUrlCache.has(cacheKey)) continue;
          tasks.push(
            supabase.storage
              .from(BUCKET_PRIVATE)
              .createSignedUrl(objectPath, 3600)
              .then(({ data }) => {
                if (data?.signedUrl) signedUrlCache.set(cacheKey, data.signedUrl);
              })
              .catch(() => {}),
          );
        }
      }
    }
    if (tasks.length) await Promise.all(tasks);
  }

  async function uploadFileEntry(tableName, recordId, fieldName, fileObj) {
    const meta = SUPABASE_SCHEMA_META[tableName]?.files?.[fieldName];
    const bucket = meta?.protected ? BUCKET_PRIVATE : BUCKET_PUBLIC;
    const origName = (fileObj.name || 'arquivo').replace(/[^A-Za-z0-9._-]/g, '_');
    const objectPath = `${tableName}/${recordId}/${gerarId15().slice(0, 8)}_${origName}`;
    const { error } = await supabase.storage.from(bucket).upload(objectPath, fileObj, {
      upsert: true,
      contentType: fileObj.type || undefined,
    });
    if (error) throw toPbLikeError(error, 400);
    return objectPath;
  }

  async function preparePayload(tableName, rawInput, targetId) {
    const meta = SUPABASE_SCHEMA_META[tableName] || {};
    const out = {};
    const pendingUploads = [];

    if (typeof FormData !== 'undefined' && rawInput instanceof FormData) {
      const grouped = new Map();
      for (const [k, v] of rawInput.entries()) {
        if (!grouped.has(k)) grouped.set(k, []);
        grouped.get(k).push(v);
      }
      for (const [k, vals] of grouped.entries()) {
        const fileCfg = meta.files?.[k];
        if (fileCfg) {
          const onlyEmpty = vals.length === 1 && vals[0] === '';
          if (onlyEmpty) {
            out[k] = fileCfg.multi ? [] : '';
          } else {
            const filesOnly = vals.filter(isFileLike);
            if (filesOnly.length) {
              pendingUploads.push({ field: k, files: filesOnly, multi: fileCfg.multi });
            } else {
              out[k] = fileCfg.multi ? vals : vals[0];
            }
          }
        } else {
          out[k] = vals.length > 1 ? vals : vals[0];
        }
      }
    } else if (rawInput && typeof rawInput === 'object') {
      for (const [k, v] of Object.entries(rawInput)) {
        if (k === 'collectionId' || k === 'collectionName' || k === 'expand') continue;
        if (v === undefined) continue;
        const fileCfg = meta.files?.[k];
        if (fileCfg && (isFileLike(v) || (Array.isArray(v) && v.some(isFileLike)))) {
          const filesOnly = Array.isArray(v) ? v.filter(isFileLike) : [v];
          pendingUploads.push({ field: k, files: filesOnly, multi: fileCfg.multi });
        } else {
          out[k] = v;
        }
      }
    }

    // Executar uploads se houver arquivos
    const effectiveId = targetId || out.id || gerarId15();
    if (pendingUploads.length) {
      out.id = effectiveId;
      for (const item of pendingUploads) {
        const uploadedPaths = [];
        for (const f of item.files) {
          uploadedPaths.push(await uploadFileEntry(tableName, effectiveId, item.field, f));
        }
        out[item.field] = item.multi ? uploadedPaths : (uploadedPaths[0] || '');
      }
    }

    // Normalizacao de tipos para PostgreSQL
    for (const col of meta.dates || []) {
      if (col in out) {
        if (out[col] === '' || out[col] === null) out[col] = null;
        else if (typeof out[col] === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(out[col])) {
          out[col] = out[col].replace(' ', 'T') + (out[col].endsWith('Z') ? '' : 'Z');
        }
      }
    }
    for (const [relCol, relCfg] of Object.entries(meta.relations || {})) {
      if (relCol in out && !relCfg.multi && out[relCol] === '') {
        out[relCol] = null;
      }
    }
    for (const numCol of meta.numbers || []) {
      if (numCol in out) {
        if (out[numCol] === '' || out[numCol] === undefined) out[numCol] = null;
        else if (typeof out[numCol] === 'string') out[numCol] = Number(out[numCol]);
      }
    }
    for (const boolCol of meta.bools || []) {
      if (boolCol in out && typeof out[boolCol] === 'string') {
        out[boolCol] = out[boolCol] === 'true' || out[boolCol] === '1';
      }
    }

    return out;
  }

  // ── Realtime Foundation Adapter ───────────────────────────────────────────
  const realtimeChannels = new Map();
  const connectCallbacks = new Set();
  const realtime = {
    onDisconnect: undefined,
    async subscribe(topic, cb) {
      if (topic === 'PB_CONNECT') {
        connectCallbacks.add(cb);
        // Emite conexao pronta no proximo microtask se ja ha sessao/cliente pronto
        Promise.resolve().then(() => {
          if (connectCallbacks.has(cb)) cb({});
        });
        return async () => {
          connectCallbacks.delete(cb);
        };
      }
      return async () => {};
    },
  };

  function collection(name) {
    const tableMeta = SUPABASE_SCHEMA_META[name] || {};

    return {
      async authWithPassword(identity, password) {
        const { data, error } = await supabase.auth.signInWithPassword({ email: identity, password });
        if (error || !data?.session) {
          throw toPbLikeError(error || new Error('Credenciais invalidas'), 400);
        }

        const authUid = data.user.id;
        const profileTable = name === 'agentes_tecnicos' ? 'agentes_tecnicos' : 'users';
        const { data: rec, error: pErr } = await supabase
          .from(profileTable)
          .select('*')
          .eq('auth_uid', authUid)
          .single();

        if (pErr || !rec) {
          await supabase.auth.signOut().catch(() => {});
          throw toPbLikeError(pErr || new Error('Perfil nao encontrado'), 403);
        }
        if (profileTable === 'agentes_tecnicos' && rec.ativo === false) {
          await supabase.auth.signOut().catch(() => {});
          throw toPbLikeError(new Error('Agente desativado (kill switch)'), 403);
        }

        authStore.save(data.session.access_token, rec);
        return { token: data.session.access_token, record: rec };
      },

      async authRefresh() {
        const { data: sessionData, error: sErr } = await supabase.auth.getSession();
        if (sErr || !sessionData?.session) {
          authStore.clear();
          throw toPbLikeError(sErr || new Error('Sessao expirada'), 401);
        }
        const { data: userData, error: uErr } = await supabase.auth.getUser();
        if (uErr || !userData?.user) {
          authStore.clear();
          throw toPbLikeError(uErr || new Error('Sessao invalida'), 401);
        }

        const profileTable = name === 'agentes_tecnicos' ? 'agentes_tecnicos' : 'users';
        const { data: rec, error: pErr } = await supabase
          .from(profileTable)
          .select('*')
          .eq('auth_uid', userData.user.id)
          .single();

        if (pErr || !rec) {
          authStore.clear();
          throw toPbLikeError(pErr || new Error('Perfil nao encontrado'), 401);
        }
        if (profileTable === 'agentes_tecnicos' && rec.ativo === false) {
          authStore.clear();
          throw toPbLikeError(new Error('Agente desativado'), 403);
        }

        authStore.save(sessionData.session.access_token, rec);
        return { token: sessionData.session.access_token, record: rec };
      },

      async requestPasswordReset(email) {
        const { error } = await supabase.auth.resetPasswordForEmail(email);
        if (error) throw toPbLikeError(error, 400);
        return true;
      },

      async getList(page = 1, perPage = 30, opts = {}) {
        const p = Math.max(1, Number(page) || 1);
        const pp = Math.max(1, Number(perPage) || 30);
        const from = (p - 1) * pp;
        const to = from + pp - 1;

        const selectCols = opts.fields
          ? String(opts.fields).split(',').map((s) => s.trim()).filter(Boolean).join(',')
          : '*';

        let q = supabase.from(name).select(selectCols, { count: 'exact' });
        if (opts.filter) {
          const bound = opts.params ? bindPocketBaseFilter(opts.filter, opts.params) : opts.filter;
          q = applyPocketBaseFilter(q, bound, tableMeta);
        }
        if (opts.sort) q = applyPocketBaseSort(q, opts.sort);
        q = q.range(from, to);

        const { data, count, error } = await q;
        if (error) throw toPbLikeError(error, 400);

        const items = data || [];
        if (opts.expand) await resolveExpands(items, opts.expand, name);
        await warmProtectedFileUrls(name, items);

        const totalItems = count ?? items.length;
        const totalPages = Math.max(1, Math.ceil(totalItems / pp));
        return { page: p, perPage: pp, totalItems, totalPages, items };
      },

      async getFullList(opts = {}) {
        const all = [];
        const batch = 1000;
        let page = 1;
        for (;;) {
          const res = await this.getList(page, batch, opts);
          all.push(...res.items);
          if (res.items.length < batch || all.length >= res.totalItems) break;
          page += 1;
        }
        return all;
      },

      async getOne(id, opts = {}) {
        const selectCols = opts.fields
          ? String(opts.fields).split(',').map((s) => s.trim()).filter(Boolean).join(',')
          : '*';
        const { data, error } = await supabase.from(name).select(selectCols).eq('id', id).single();
        if (error) throw toPbLikeError(error, 404);
        if (opts.expand) await resolveExpands([data], opts.expand, name);
        await warmProtectedFileUrls(name, [data]);
        return data;
      },

      async getFirstListItem(filterStr, opts = {}) {
        const res = await this.getList(1, 1, { ...opts, filter: filterStr });
        if (!res.items.length) {
          const err = new Error('The requested resource wasn\'t found.');
          err.status = 404;
          throw err;
        }
        return res.items[0];
      },

      async create(rawData, opts = {}) {
        const payload = await preparePayload(name, rawData, rawData?.id);

        if (name === 'users' && !isAgentRuntime) {
          const { data, error } = await supabase.functions.invoke('admin-users', {
            body: { action: 'create', payload },
          });
          if (error || data?.message && !data?.id) {
            throw toPbLikeError(error || new Error(data?.message || 'Erro ao criar usuario'), 400);
          }
          return data;
        }

        const { data, error } = await supabase.from(name).insert(payload).select('*').single();
        if (error) throw toPbLikeError(error, 400);
        if (opts.expand) await resolveExpands([data], opts.expand, name);
        return data;
      },

      async update(id, rawData, opts = {}) {
        const payload = await preparePayload(name, rawData, id);
        delete payload.id;

        if (name === 'users' && !isAgentRuntime && ('email' in payload || 'password' in payload || 'role' in payload)) {
          const { data, error } = await supabase.functions.invoke('admin-users', {
            body: { action: 'update', id, payload },
          });
          if (error || (data?.message && !data?.id)) {
            throw toPbLikeError(error || new Error(data?.message || 'Erro ao atualizar usuario'), 400);
          }
          return data;
        }

        const { data, error } = await supabase.from(name).update(payload).eq('id', id).select('*').single();
        if (error) throw toPbLikeError(error, 400);
        if (opts.expand) await resolveExpands([data], opts.expand, name);
        return data;
      },

      async delete(id) {
        if (name === 'users' && !isAgentRuntime) {
          const { data, error } = await supabase.functions.invoke('admin-users', {
            body: { action: 'delete', id },
          });
          if (error || data?.message) {
            throw toPbLikeError(error || new Error(data?.message || 'Erro ao remover usuario'), 400);
          }
          return true;
        }

        const { error } = await supabase.from(name).delete().eq('id', id);
        if (error) throw toPbLikeError(error, 400);
        return true;
      },

      async subscribe(topic, callback) {
        const key = `${name}::${topic}`;
        const prev = realtimeChannels.get(key);
        if (prev) {
          realtimeChannels.delete(key);
          await supabase.removeChannel(prev).catch(() => {});
        }
        const pgOpts = {
          event: '*',
          schema: 'public',
          table: name,
          ...(topic && topic !== '*' ? { filter: `id=eq.${topic}` } : {}),
        };
        const ch = supabase
          .channel(`rt:${key}:${gerarId15().slice(0, 6)}`)
          .on('postgres_changes', pgOpts, (payload) => {
            const action =
              payload.eventType === 'INSERT'
                ? 'create'
                : payload.eventType === 'UPDATE'
                  ? 'update'
                  : 'delete';
            callback({ action, record: payload.new && Object.keys(payload.new).length ? payload.new : payload.old });
          })
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              for (const cb of connectCallbacks) cb({});
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
              realtime.onDisconnect?.([...realtimeChannels.keys()]);
            }
          });

        realtimeChannels.set(key, ch);
        return async () => {
          realtimeChannels.delete(key);
          await supabase.removeChannel(ch).catch(() => {});
          if (realtimeChannels.size === 0) realtime.onDisconnect?.([]);
        };
      },

      async unsubscribe(topic) {
        if (topic) {
          const key = `${name}::${topic}`;
          const ch = realtimeChannels.get(key);
          if (ch) {
            realtimeChannels.delete(key);
            await supabase.removeChannel(ch).catch(() => {});
          }
          return;
        }
        for (const [k, ch] of [...realtimeChannels.entries()]) {
          if (k.startsWith(`${name}::`)) {
            realtimeChannels.delete(k);
            await supabase.removeChannel(ch).catch(() => {});
          }
        }
      },
    };
  }

  const files = {
    async getToken() {
      return 'supabase-session';
    },
    getURL(record, filename) {
      if (!filename) return '';
      const raw = String(filename);
      if (/^https?:\/\//i.test(raw)) return raw;

      // Verifica se pertence a bucket privado (cache pre-aquecido)
      const possibleTables = Object.keys(SUPABASE_SCHEMA_META);
      if (record?.id) {
        for (const tbl of possibleTables) {
          const ck = `${tbl}:${record.id}:${raw}`;
          if (signedUrlCache.has(ck)) return signedUrlCache.get(ck);
        }
      }

      const objectPath = raw.includes('/')
        ? raw
        : `${record?.collectionName || 'documentos_arquivos'}/${record?.id || 'misc'}/${raw}`;
      const { data } = supabase.storage.from(BUCKET_PUBLIC).getPublicUrl(objectPath);
      return data?.publicUrl || '';
    },
  };

  return {
    supabase,
    baseUrl: supabaseUrl,
    authStore,
    realtime,
    files,
    collection,
    filter: bindPocketBaseFilter,
    autoCancellation() {},
    health: {
      async check() {
        const { error } = await supabase.from('system_settings').select('id').limit(1);
        if (error) throw toPbLikeError(error, 503);
        return { code: 200, message: 'API is healthy.' };
      },
    },
  };
}
