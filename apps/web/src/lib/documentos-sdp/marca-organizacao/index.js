/**
 * documentos-sdp/marca-organizacao · index.js
 *
 * B13 — Cutover Final: wiring mínimo entre `organization_settings` (dados
 * reais da organização, via DAL já existente `services/settingsService.js`)
 * e o CompanyTheme da SDP (`SDP.resolveBrand`, Brand Layer B3 —
 * SC-FUND-02/ADR-002). Mesma fronteira arquitetural de `context-builder/` e
 * `registry-persistencia/` (SC-ARQ-02 · CT-04): vive fora de `lib/sdp/`,
 * importa exclusivamente a fachada pública `@/lib/sdp`.
 *
 * Não é funcionalidade nova — `SDP.resolveBrand(registroOrganizationSettings)`
 * já existe desde o B3 exatamente para receber um registro cru de
 * `organization_settings` e devolver o CompanyTheme resolvido (fail-closed:
 * `ERR_BRAND_AUSENTE`/`ERR_BRAND_INCOMPLETO` se o registro estiver ausente
 * ou incompleto — nunca uma marca inventada). Este módulo só conecta essa
 * função já pronta ao cliente PocketBase real do app, mesmo padrão de
 * `getOrganizationSettings` (`services/settingsService.js`, já usado por
 * `ConfiguracoesPage`) — nenhuma consulta nova, nenhuma lógica de negócio
 * nova.
 *
 * Necessário para qualquer consumidor real migrado para `SDP.generate/
 * preview/print/export`: sem isto, a única marca disponível seria
 * `SDP.neutralBrandedTestBrand()` (uso de teste/homologação), o que
 * produziria documentos reais com identidade visual neutra em vez da marca
 * real da organização — regressão inaceitável para consumidores reais.
 */
import { SDP } from '@/lib/sdp';
import { getOrganizationSettings } from '@/services/settingsService';

/**
 * Resolve o CompanyTheme real da organização a partir de `organization_settings`
 * (slug 'main' por padrão — única organização hoje, mesmo default de
 * `getOrganizationSettings`). Fail-closed: se o registro estiver ausente ou
 * incompleto, `SDP.resolveBrand` lança `SdpError` (ERR_BRAND_AUSENTE/
 * ERR_BRAND_INCOMPLETO) — nunca retorna uma marca parcial ou inventada.
 *
 * @param {string} [slug='main']
 * @returns {Promise<Object>} CompanyTheme resolvido
 */
export async function resolverMarcaOrganizacao(slug = 'main') {
  const registro = await getOrganizationSettings(slug);
  return SDP.resolveBrand(registro);
}

/* ═══════ SDP-PO-012 (rodada multicenário) — Checkpoint D: branding documental ═══════ */

/**
 * Erro de BLOQUEIO da geração/exportação documental por ausência do
 * `Logo para Documentos` (organization_settings.logo_documentos —
 * migration 186). A mensagem alcança o usuário final via `toast.error`
 * nos consumidores (mesmo canal das demais falhas de geração).
 */
export class LogoDocumentalAusenteError extends Error {
  constructor() {
    super('Logo para Documentos não configurado. Configure-o em Configurações → Sistema → '
      + 'Identidade da Empresa antes de gerar PDF/Word — documentos nunca usam o logo da '
      + 'interface nem o logo do produto como substituto.');
    this.name = 'LogoDocumentalAusenteError';
    this.code = 'ERR_LOGO_DOCUMENTAL_AUSENTE';
  }
}

/**
 * Resolve o CompanyTheme DOCUMENTAL da organização: idêntico ao
 * `resolverMarcaOrganizacao`, exceto que o logo vem EXCLUSIVAMENTE de
 * `logo_documentos` (`Logo para Documentos`, migration 186) — nunca do
 * `logo` (Logo Principal, da interface) e nunca do logo do produto
 * (`Salutis Care OS`, permitido apenas como fallback de interface).
 *
 * Fail-closed reforçado (decisão do PO, ordem multicenário): sem
 * `logo_documentos`, lança `LogoDocumentalAusenteError` — geração e
 * exportação de PDF/DOCX ficam BLOQUEADAS até o campo ser configurado.
 * O restante do CompanyTheme (razão social, CNPJ, endereço, contatos,
 * cores, tipografia) continua vindo dos mesmos campos de sempre, validado
 * pela mesma Brand Layer (`SDP.resolveBrand` — nenhuma lógica duplicada).
 */
export async function resolverMarcaDocumental(slug = 'main') {
  const registro = await getOrganizationSettings(slug);
  const logoDocumental = typeof registro?.logo_documentos === 'string' ? registro.logo_documentos.trim() : '';
  if (!logoDocumental) {
    throw new LogoDocumentalAusenteError();
  }
  const marca = SDP.resolveBrand({ ...registro, logo: logoDocumental });
  // Variante PNG para a porta DOCX (correção 5 do PO): quando o ativo
  // documental é SVG, o upload gera e persiste uma variante PNG
  // (`logo_documentos_png`, migration 189) — o Word não renderiza SVG de
  // forma confiável. Chave ADITIVA sobre uma cópia da marca congelada
  // (spread de objeto frozen produz objeto novo); nenhum consumidor
  // existente é afetado.
  const variantePng = typeof registro?.logo_documentos_png === 'string' ? registro.logo_documentos_png.trim() : '';
  if (variantePng) {
    return Object.freeze({ ...marca, logoDocx: { referencia: variantePng } });
  }
  return marca;
}

/**
 * Verificação NÃO-lançante da disponibilidade do branding documental —
 * para telas que precisam AVISAR (Preview/modal) antes de o usuário tentar
 * gerar. Retorna `{ disponivel, motivo }`; nunca lança.
 */
export async function verificarBrandingDocumental(slug = 'main') {
  try {
    await resolverMarcaDocumental(slug);
    return { disponivel: true, motivo: null };
  } catch (e) {
    return { disponivel: false, motivo: e?.message || 'Branding documental indisponível.' };
  }
}

/**
 * Assinantes institucionais (validação institucional dos documentos) —
 * `organization_settings.assinantes_institucionais` (migration 186; seed:
 * Fernanda — Enfermeira | Diretora Técnica; William — Diretor Comercial).
 * Dado da organização, nunca hardcoded em template/mapper. Melhor esforço:
 * qualquer falha retorna lista vazia (a geração nunca quebra por isto — o
 * documento sai sem as assinaturas institucionais e o fato fica logado).
 */
export async function obterAssinantesInstitucionais(slug = 'main') {
  try {
    const registro = await getOrganizationSettings(slug);
    const lista = registro?.assinantes_institucionais;
    if (!Array.isArray(lista)) return [];
    return lista.filter((a) => a && (typeof a.nome === 'string' || typeof a.papel === 'string'));
  } catch (e) {
    console.warn('[obterAssinantesInstitucionais] indisponível (não-fatal):', e?.message);
    return [];
  }
}
