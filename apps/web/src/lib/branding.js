/**
 * branding.js — Configuração central de identidade do Salutis Care OS
 *
 * REGRA DE USO:
 *   - Nunca hardcode nomes de plataforma, empresa ou IA nos componentes.
 *   - Importe sempre deste arquivo para garantir consistência.
 *
 * IDENTIDADE OFICIAL:
 *   Plataforma : Salutis Care OS
 *   IA         : ISA (Inteligência de Serviços Assistenciais)
 *   Empresa    : Doce Cuidado Home Care
 */

// ── Plataforma ────────────────────────────────────────────────────────────────
export const PLATFORM_NAME     = 'Salutis Care OS';
export const PLATFORM_SUBTITLE = 'powered by ISA';
// PLATFORM_VERSION (2026-08-01) — versão exibida no rodapé da Sidebar
// institucional. Não existe hoje uma fonte única de versão semântica no
// projeto (package.json está em "0.0.0", placeholder de scaffold — não é
// a versão de produto). Reaplica o mesmo valor "v1.0.0" que já existiu no
// rodapé em modo Legado antes de ser removido a pedido do usuário em
// 2026-07-20 (ver histórico de comentários em Sidebar.jsx). Centralizado
// aqui (em vez de hardcoded no componente) para manter a mesma regra de
// uso deste arquivo — e para ser fácil de atualizar quando houver
// versionamento real.
export const PLATFORM_VERSION  = 'v1.0.0';

// ── Inteligência Artificial ───────────────────────────────────────────────────
export const AI_NAME      = 'ISA';
export const AI_FULL_NAME = 'Inteligência de Serviços Assistenciais';

// ── Empresa proprietária ──────────────────────────────────────────────────────
export const COMPANY_NAME      = 'Doce Cuidado Home Care';
export const COMPANY_SHORT     = 'Doce Cuidado';
export const COMPANY_COPYRIGHT = `© ${new Date().getFullYear()} Doce Cuidado Home Care. Todos os direitos reservados.`;

// ── Helpers de texto ──────────────────────────────────────────────────────────

/**
 * Gera o título padronizado para <title> / Helmet.
 * Ex.: pageTitle('Dashboard') → "Dashboard — Salutis Care OS"
 */
export const pageTitle = (page) => `${page} — ${PLATFORM_NAME}`;

/**
 * Rodapé padrão para relatórios e documentos exportados.
 * Ex.: "Gerado por Salutis Care OS powered by ISA"
 */
export const REPORT_FOOTER = `Gerado por ${PLATFORM_NAME} ${PLATFORM_SUBTITLE}`;

/**
 * Rodapé para tela de login.
 * Ex.: "Desenvolvido e utilizado por Doce Cuidado Home Care"
 */
export const LOGIN_FOOTER = `Desenvolvido e utilizado por ${COMPANY_NAME}`;

/**
 * Texto de geração de documentos (relatórios em tela).
 * Ex.: "Documento gerado pelo Salutis Care OS"
 */
export const DOCUMENT_GENERATED_BY = `Documento gerado pelo ${PLATFORM_NAME}`;
