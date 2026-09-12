/**
 * settingsService.js
 *
 * Acesso às configurações globais do sistema e da organização.
 *
 * Coleções gerenciadas:
 *   system_settings       — chave/valor técnico (ex.: default_theme)
 *   organization_settings — dados da organização operadora (migration 065)
 *                           Substituiu company_settings (migration 064).
 *                           Preparada para multiempresa/franquias/filiais.
 *
 * Backward compat: getCompanySettings / setCompanySettings mantidos como alias
 * para evitar quebra durante a transição. Serão removidos no próximo sprint
 * de limpeza após validação.
 *
 * REGRA: este service NÃO contém lógica de merge, defaults nem cache.
 * Essas responsabilidades pertencem ao configurationEngine.js.
 */

import pb from '@/lib/pocketbaseClient';
// CORREÇÃO (2026-07-24 — "cor pisca ao dar F5 e o Smart Header 'ativa'
// junto, só em Documentos Gerados"): ver comentário completo (causa raiz e
// solução) em `lib/pbRetry.js` — `getAllSystemSettings`/`getOrganizationSettings`
// abaixo são 2 das 4 leituras que compõem a `Promise.all` de
// `PreferencesContext.loadPreferences()`, por isso usam o mesmo helper
// compartilhado (as outras 2 — `getUserPreferences`/`getProfilePreferences`
// — ficam em `preferencesService.js`).
import { retryOnAbort } from '@/lib/pbRetry';

// ─── system_settings ──────────────────────────────────────────────────────────

/** Lê um valor de system_settings pela chave. Retorna null se não existir. */
export async function getSystemSetting(key) {
  try {
    // ONDA 2 (2026-08-25): requestKey:null, não $autoCancel:false —
    // getFirstListItem pré-define seu próprio requestKey no SDK do
    // PocketBase, tornando $autoCancel:false inoperante nesse método (ver
    // causa raiz completa em escalasService.js e docs/hardening/pocketbase/).
    const rec = await pb.collection('system_settings')
      .getFirstListItem(`key="${key}"`, { requestKey: null });
    return rec?.value ?? null;
  } catch {
    return null;
  }
}

/** Persiste um valor em system_settings. Faz upsert (update se existir, create se não). */
export async function setSystemSetting(key, value) {
  try {
    // ONDA 2 (2026-08-25): requestKey:null — ver nota em getSystemSetting() acima.
    const rec = await pb.collection('system_settings')
      .getFirstListItem(`key="${key}"`, { requestKey: null });
    return await pb.collection('system_settings')
      .update(rec.id, { value }, { $autoCancel: false });
  } catch {
    return await pb.collection('system_settings')
      .create({ key, value }, { $autoCancel: false });
  }
}

/** Retorna todas as configurações de sistema como { key: value }. */
export async function getAllSystemSettings() {
  try {
    const recs = await retryOnAbort(() => pb.collection('system_settings')
      .getFullList({ $autoCancel: false }));
    return Object.fromEntries(recs.map(r => [r.key, r.value]));
  } catch {
    return {};
  }
}

// ─── organization_settings ────────────────────────────────────────────────────
// Uma linha por organização. slug 'main' = organização padrão.
// No futuro cada slug representará uma franquia, clínica ou filial independente.

/**
 * Retorna os dados da organização pelo slug (padrão: 'main').
 * Retorna objeto vazio se ainda não existir.
 */
export async function getOrganizationSettings(slug = 'main') {
  try {
    // ONDA 2 (2026-08-25): requestKey:null — ver nota em getSystemSetting()
    // acima. `retryOnAbort` é mantido por segurança (não é mais necessário
    // para o AbortError deste método específico, mas ainda protege contra
    // falhas de rede transitórias reais) — ver FASE 4 do relatório da Onda 2.
    const rec = await retryOnAbort(() => pb.collection('organization_settings')
      .getFirstListItem(`slug="${slug}"`, { requestKey: null }));
    return rec ?? {};
  } catch {
    return {};
  }
}

/**
 * Persiste dados da organização. Faz upsert pelo slug.
 *
 * CORREÇÃO (2026-07-24 — auditoria "Sistema → Branding", Seção 1): esta
 * função montava o payload SOMENTE a partir de `data`, preenchendo com um
 * default fixo ('', null, 'empresa', etc.) todo campo que o chamador não
 * enviasse. Como `ConfiguracoesPage.jsx` (aba Sistema → Identidade da
 * Empresa) só edita/envia `{ name, logo }`, cada clique em "Salvar" APAGAVA
 * silenciosamente `trade_name`, `phone`, `email`, `address`, `document` e
 * `org_type` de volta para o default — mesmo que já tivessem sido
 * preenchidos antes (por outra tela, migration ou diretamente no banco).
 * Causa raiz: a função nunca lia o registro existente antes de decidir os
 * valores finais. Corrigido para fazer merge com o registro atual — só o
 * que vier explicitamente em `data` sobrescreve; qualquer campo ausente de
 * `data` agora preserva o valor já salvo (em vez de cair no default fixo).
 * Isso protege TODO chamador atual e futuro desta função, não só a tela
 * "Identidade da Empresa" — a mesma classe de bug poderia se repetir em
 * qualquer tela nova que reutilize `setOrganizationSettings()` editando só
 * um subconjunto de campos.
 *
 * @param {object} data — { name, trade_name, logo, phone, email, address,
 *                          document, org_type, active, slug? } — parcial aceito
 * @param {string} slug — organização alvo (padrão: 'main')
 */
export async function setOrganizationSettings(data, slug = 'main') {
  try {
    let existing = null;
    try {
      // ONDA 2 (2026-08-25): requestKey:null — ver nota em getSystemSetting() acima.
      existing = await pb.collection('organization_settings')
        .getFirstListItem(`slug="${slug}"`, { requestKey: null });
    } catch {
      existing = null; // ainda não existe registro para este slug — cria abaixo
    }

    const payload = {
      slug:           data.slug           ?? existing?.slug           ?? slug,
      name:           data.name           ?? existing?.name           ?? '',
      trade_name:     data.trade_name     ?? existing?.trade_name     ?? '',
      logo:           data.logo           ?? existing?.logo           ?? '',
      // SDP-PO-012 (Checkpoint D, migration 186) — Logo para Documentos:
      // separado do Logo Principal; consumido EXCLUSIVAMENTE pela geração
      // de documentos (resolverMarcaDocumental). Mesmo padrão de merge dos
      // demais campos (omitido no patch = preservado).
      logo_documentos: data.logo_documentos ?? existing?.logo_documentos ?? '',
      phone:          data.phone          ?? existing?.phone          ?? '',
      email:          data.email          ?? existing?.email          ?? '',
      address:        data.address        ?? existing?.address        ?? null,
      document:       data.document       ?? existing?.document       ?? '',
      org_type:       data.org_type       ?? existing?.org_type       ?? 'empresa',
      active:         data.active         ?? existing?.active         ?? true,
      schema_version: data.schema_version ?? existing?.schema_version ?? 'v1',
    };

    if (existing) {
      return await pb.collection('organization_settings')
        .update(existing.id, payload, { $autoCancel: false });
    }
    return await pb.collection('organization_settings')
      .create(payload, { $autoCancel: false });
  } catch (err) {
    throw new Error('Falha ao salvar configurações da organização: ' + (err?.message ?? err));
  }
}

// ─── Logo para Documentos (SDP-PO-012 — correção 5 do PO) ─────────────────────
// Upload REAL do ativo documental (SVG ou PNG transparente) + variante PNG
// para a porta DOCX quando a origem é SVG. Os arquivos vivem no campo file
// `logo_documentos_arquivo` (migration 189); as REFERÊNCIAS canônicas (URLs
// servidas pelo backend) ficam em `logo_documentos` (consumida por
// resolverMarcaDocumental) e `logo_documentos_png` (porta DOCX). Nenhum
// data-URI (anti-padrão migs 077/085), nenhum fallback, nenhum seed.

/**
 * @param {{ arquivo: File, variantePng?: Blob|null }} params — `arquivo` é o
 *   ativo escolhido; `variantePng` é a rasterização PNG gerada no cliente
 *   quando a origem é SVG (proporção preservada).
 * @param {string} [slug='main']
 * @returns {Promise<object>} registro atualizado
 */
export async function uploadLogoDocumental({ arquivo, variantePng = null }, slug = 'main') {
  // ONDA 2 (2026-08-25): requestKey:null — ver nota em getSystemSetting() acima.
  const existing = await pb.collection('organization_settings')
    .getFirstListItem(`slug="${slug}"`, { requestKey: null });

  const form = new FormData();
  // substituição: os arquivos novos SUBSTITUEM os anteriores (limpa antes)
  form.append('logo_documentos_arquivo', '');
  const atualizado0 = await pb.collection('organization_settings')
    .update(existing.id, form, { $autoCancel: false });

  const form2 = new FormData();
  form2.append('logo_documentos_arquivo', arquivo);
  if (variantePng) {
    form2.append('logo_documentos_arquivo', new File([variantePng], arquivo.name.replace(/\.svg$/i, '') + '_docx.png', { type: 'image/png' }));
  }
  const atualizado = await pb.collection('organization_settings')
    .update(atualizado0.id, form2, { $autoCancel: false });

  const arquivos = Array.isArray(atualizado.logo_documentos_arquivo) ? atualizado.logo_documentos_arquivo : [atualizado.logo_documentos_arquivo].filter(Boolean);
  // O PocketBase acrescenta um sufixo aleatório ANTES da extensão
  // (ex.: logo_documental_docx_k2gzg0ohlk.png) — a detecção é por extensão:
  // origem SVG → o .svg é o original e o .png é a variante DOCX; origem PNG
  // → o próprio .png é o original (sem variante).
  const ehOrigemSvg = /\.svg$/i.test(arquivo.name);
  const nomeOriginal = ehOrigemSvg
    ? (arquivos.find((f) => /\.svg$/i.test(f)) || arquivos[0] || '')
    : (arquivos.find((f) => /\.png$/i.test(f)) || arquivos[0] || '');
  const nomeVariante = ehOrigemSvg ? (arquivos.find((f) => /\.png$/i.test(f)) || '') : '';
  const urlDe = (nome) => (nome ? pb.files.getURL(atualizado, nome) : '');

  return await pb.collection('organization_settings').update(atualizado.id, {
    logo_documentos: urlDe(nomeOriginal),
    logo_documentos_png: urlDe(nomeVariante),
  }, { $autoCancel: false });
}

/** Remove o ativo documental — o campo volta a VAZIO e o bloqueio de geração reativa (regra aprovada). */
export async function removerLogoDocumental(slug = 'main') {
  // ONDA 2 (2026-08-25): requestKey:null — ver nota em getSystemSetting() acima.
  const existing = await pb.collection('organization_settings')
    .getFirstListItem(`slug="${slug}"`, { requestKey: null });
  const form = new FormData();
  form.append('logo_documentos_arquivo', '');
  await pb.collection('organization_settings').update(existing.id, form, { $autoCancel: false });
  return await pb.collection('organization_settings').update(existing.id, {
    logo_documentos: '',
    logo_documentos_png: '',
  }, { $autoCancel: false });
}

// ─── company_identity (Etapa 2 — Refatoração da Personalização, 2026-07-24) ────
// Campos NOVOS de identidade visual da empresa (Subtítulo, Logo Compacta,
// Logo Sidebar, Favicon) que a Etapa 2 pede. DECISÃO DE ARQUITETURA: em vez
// de migrar organization_settings para adicionar essas 4 colunas, reaproveita
// system_settings (chave/valor JSON já existente, usada por `default_theme`)
// com a chave 'company_identity' — zero migration nova. `organization_settings.
// brand_colors`/`brand_typography` FORAM CONSIDERADOS e descartados de
// propósito: já são um contrato vivo consumido pelo motor de renderização de
// documentos (lib/sdp/dds/brand-layer/index.js — Contratos, Propostas,
// Recibos, Atas etc.), com forma própria; reaproveitá-los para o Tema Global
// da UI misturaria dois domínios (identidade de documento × identidade de
// tela) e arriscaria quebrar geração de documentos ao salvar uma cor no
// Sistema. `name`/`trade_name`/`logo` (Nome Fantasia/Razão Social/Logo
// Principal) continuam em organization_settings — já existiam e já são
// editados via setOrganizationSettings(); só os 4 campos novos vivem aqui.
export async function getCompanyIdentity() {
  return (await getSystemSetting('company_identity')) || {};
}

/** Persiste (merge) os campos novos de identidade da empresa. Só sobrescreve o que vier em `data`. */
export async function setCompanyIdentity(data) {
  const current = await getCompanyIdentity();
  return setSystemSetting('company_identity', { ...current, ...data });
}

// ─── smart_header_defaults (Fase 2 do Smart Header Center — "Company Settings") ─
// Migration 150. Campo isolado em organization_settings — não reaproveita o
// payload de `setOrganizationSettings` acima de propósito: aquele função usa
// uma whitelist fixa de campos (`?? valorPadrão` para cada um), então uma
// chamada de uma tela que não conhece Smart Header apagaria este campo se
// ele fosse incluído ali. Os setters abaixo tocam SOMENTE smart_header_defaults,
// mesmo princípio já aplicado em smartHeaderService.js para user_preferences.

/**
 * Retorna o default de empresa do Smart Header (`organization_settings.
 * smart_header_defaults`). Retorna `null` se ainda não configurado — nesse
 * caso a cadeia do configurationEngine cai para PREFERENCE_DEFAULTS.smartHeader.
 */
export async function getSmartHeaderDefaults(slug = 'main') {
  try {
    // ONDA 2 (2026-08-25): requestKey:null — ver nota em getSystemSetting()
    // acima. Mesma coleção/filtro de getOrganizationSettings() — sem esta
    // correção, os dois colidiriam se chamados perto um do outro no tempo.
    const rec = await pb.collection('organization_settings')
      .getFirstListItem(`slug="${slug}"`, { requestKey: null });
    return rec?.smart_header_defaults ?? null;
  } catch {
    return null;
  }
}

/** Persiste o default de empresa do Smart Header. Toca só este campo. */
export async function setSmartHeaderDefaults(defaults, slug = 'main') {
  try {
    // ONDA 2 (2026-08-25): requestKey:null — ver nota em getSystemSetting() acima.
    const existing = await pb.collection('organization_settings')
      .getFirstListItem(`slug="${slug}"`, { requestKey: null });
    return await pb.collection('organization_settings')
      .update(existing.id, { smart_header_defaults: defaults ?? null }, { $autoCancel: false });
  } catch (err) {
    // Sem organization_settings ainda (não deveria ocorrer em produção —
    // seed criado na migration 065) — não cria um registro parcial aqui,
    // evita registro sem name/slug válidos.
    throw new Error('Falha ao salvar default de empresa do Smart Header: ' + (err?.message ?? err));
  }
}
