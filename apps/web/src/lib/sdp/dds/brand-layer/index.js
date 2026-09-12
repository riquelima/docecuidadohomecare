/**
 * SDP · Brand Layer — resolução organization_settings → CompanyTheme
 * Especificação congelada: 07_BRAND_LAYER.md · Cláusulas: §0/SC-BRD-01..04,
 * SC-ARQ-05..06, SC-FUND-01..03, CT-03/CT-13 · Implementado no B3.
 *
 * Contrato (07 §2): CompanyTheme imutável por render. Obrigatórios: logo,
 * companyName, legalName, cnpj — ausência = ERR_BRAND_AUSENTE/INCOMPLETO
 * (fail-closed; NUNCA fallback para valor embutido — ADR-002). Opcionais
 * (slogan, typography, colors, itens de contacts): omissão é estado válido
 * do slot — distinto de fallback proibido.
 *
 * Modelo single-tenant por instância (07 §1, declaração DDS-0.7A/AR-23):
 * a fonte é o registro `organization_settings` de slug `main`.
 *
 * ISOLAMENTO B3 (determinação do PO): este módulo NÃO integra com renderers,
 * componentes ou tokens. O preenchimento dos slots de identidade
 * (color.brand.*, typography.brand.*) ocorre exclusivamente no render (B6),
 * após homologação individual de B2 e B3. A leitura física da collection
 * (cliente PocketBase) é ligada na fachada (B8); aqui o resolver é PURO:
 * recebe o registro, devolve o CompanyTheme.
 *
 * FRONTEIRA: módulo interno do DDS — consumo externo somente via Document API
 * (SC-ARQ-02 · CT-04). Único módulo do DDS que conhece o SHAPE de
 * organization_settings (SC-BRD-02 — única ponte).
 */
import { ERR, SdpError } from '../../engine/document-api/error-codes.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Brand Layer',
  camada: 'dds',
  especificacao: '07_BRAND_LAYER.md',
  implementadoEm: 'B3',
  implementado: true,
});

/** Campos obrigatórios do CompanyTheme (07 §2 regra 1) ← campos de organization_settings. */
export const OBRIGATORIOS = Object.freeze({
  logo: 'logo',
  companyName: 'trade_name',
  legalName: 'name',
  cnpj: 'document',
});

const RE_CNPJ = /^(\d{14}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})$/;
const texto = (v) => (typeof v === 'string' ? v.trim() : '');

function congelarProfundo(valor) {
  if (valor && typeof valor === 'object' && !Object.isFrozen(valor)) {
    Object.freeze(valor);
    for (const v of Object.values(valor)) congelarProfundo(v);
  }
  return valor;
}

/**
 * Resolve um registro de organization_settings em um CompanyTheme imutável.
 * Fail-closed (SC-ARQ-05): registro ausente → ERR_BRAND_AUSENTE; campo
 * obrigatório ausente ou malformado → ERR_BRAND_INCOMPLETO com a lista
 * completa de pendências no contexto (explicabilidade).
 */
export function resolverCompanyTheme(registro) {
  if (!registro || typeof registro !== 'object') {
    throw new SdpError(ERR.BRAND_AUSENTE, 'organization_settings ausente — não existe documento sem marca (SC-ARQ-05)');
  }

  const pendencias = [];
  for (const [campoTheme, campoOrigem] of Object.entries(OBRIGATORIOS)) {
    if (!texto(registro[campoOrigem])) pendencias.push(`${campoTheme} (organization_settings.${campoOrigem})`);
  }
  const cnpjBruto = texto(registro[OBRIGATORIOS.cnpj]);
  if (cnpjBruto && !RE_CNPJ.test(cnpjBruto)) {
    pendencias.push('cnpj (formato inválido — exigido 14 dígitos ou formato fiscal padrão)');
  }
  if (pendencias.length > 0) {
    throw new SdpError(ERR.BRAND_INCOMPLETO, `CompanyTheme incompleto: ${pendencias.length} pendência(s)`, { pendencias });
  }

  const contacts = [];
  if (texto(registro.email)) contacts.push({ tipo: 'email', valor: texto(registro.email) });
  if (texto(registro.phone)) contacts.push({ tipo: 'telefone', valor: texto(registro.phone) });
  if (texto(registro.site)) contacts.push({ tipo: 'site', valor: texto(registro.site) });
  if (texto(registro.whatsapp)) contacts.push({ tipo: 'whatsapp', valor: texto(registro.whatsapp) });
  // Perfil social institucional (migration 206). Entra como contato para não
  // criar um caminho paralelo: quem consome canais consome todos do mesmo
  // jeito, e a ordem de exibição é decisão do documento, não daqui.
  if (texto(registro.social_instagram)) contacts.push({ tipo: 'instagram', valor: texto(registro.social_instagram) });

  return congelarProfundo({
    // Identidade visual (07 §2) — logo como REFERÊNCIA de asset, nunca data-URI (anti-padrão migs 077/085)
    logo: { referencia: texto(registro.logo), dimensoes: registro.logo_dimensoes ?? null },
    colors: registro.brand_colors ?? null,         // opcional — atenção B6 registrada na homologação
    typography: registro.brand_typography ?? null, // opcional — ausência ativa fallback ESTRUTURAL (06 §2.2)
    // Identidade institucional
    companyName: texto(registro.trade_name),
    slogan: texto(registro.slogan) || null,        // opcional — slot renderiza vazio de forma prevista
    legalName: texto(registro.name),
    cnpj: cnpjBruto,                               // exibição formatada é do Formatting (B5)
    address: registro.address ?? null,
    contacts,
    // Rastreabilidade (07 §3.3 — política de snapshot: gate G-AR08/B8)
    origem: { colecao: 'organization_settings', registroId: registro.id ?? null, slug: registro.slug ?? null },
  });
}

/** Namespace `empresa` do contexto de placeholders (07 §2 regra 3) — a partir do CompanyTheme, nunca de outra fonte. */
export function namespaceEmpresa(companyTheme) {
  return congelarProfundo({
    nome: companyTheme.companyName,
    razaoSocial: companyTheme.legalName,
    cnpj: companyTheme.cnpj,
    slogan: companyTheme.slogan,
    endereco: companyTheme.address,
    contatos: companyTheme.contacts,
  });
}
