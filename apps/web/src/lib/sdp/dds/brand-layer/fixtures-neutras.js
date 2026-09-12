/**
 * SDP · Brand Layer de TESTE — fixtures neutras (SC-BRD-03 · SC-GLD-04 · B3)
 * Mecanismo SANCIONADO pelo contrato: fixtures, previews e suíte-sentinela
 * obtêm marca por esta Brand Layer de teste — nunca por dados reais de
 * empresa (anti-padrão documentPreviewSample.js — DDS-0 §1.1).
 *
 * NOTA DE ESTEIRA: este arquivo contém, por ofício, dados NEUTROS em formato
 * real (ex.: CNPJ de exemplo) — está nas exclusões documentadas do scanner
 * CT-03 (ver ct-03-sem-empresa.test.js) e do CT-02 (ver
 * ct-02-valores-fora-de-token.test.js — as cores de `REGISTRO_NEUTRO_COM_MARCA`
 * abaixo). Nenhum dado aqui pertence a implantação alguma.
 */
import { resolverCompanyTheme } from './index.js';

/** Registro neutro no shape de organization_settings (forma INALTERADA desde o B3 — SC-BRD-03). */
export const REGISTRO_NEUTRO = Object.freeze({
  id: 'fixture-org-neutra',
  slug: 'main',
  name: 'Empresa Exemplo Serviços Ltda',
  trade_name: 'Empresa Exemplo',
  document: '00.000.000/0001-91',
  logo: 'fixture://logo-neutro.svg',
  logo_dimensoes: { largura: 240, altura: 80 },
  email: 'contato@exemplo.test',
  phone: '(00) 0000-0000',
  site: 'exemplo.test',
  address: { logradouro: 'Rua Exemplo', numero: '100', cidade: 'Cidade Exemplo', uf: 'EX', cep: '00000-000' },
});

/** CompanyTheme neutro — passa pelo MESMO resolver do caminho real (nenhum segundo caminho). */
export function companyThemeNeutro() {
  return resolverCompanyTheme(REGISTRO_NEUTRO);
}

/**
 * AMPLIAÇÃO B6 (autorizada pelo PO — decisão registrada em B6_HOMOLOGACAO.md):
 * variante ADITIVA e SEPARADA do registro neutro, exclusiva para exercitar a
 * resolução de slots de identidade do Render Engine (`color.brand.*`/
 * `typography.brand.*` — 06 §2.1-2.2). `REGISTRO_NEUTRO`/`companyThemeNeutro()`
 * (acima) permanecem INTOCADOS — todo consumidor já homologado (B3/B4/B5)
 * continua vendo exatamente a mesma fixture de antes, sem colors/typography.
 * `organization_settings` (produção) e a Brand Layer real
 * (`dds/brand-layer/index.js`) NÃO foram alterados — os campos continuam
 * opcionais e ausentes em qualquer registro real hoje (gate de implantação
 * pendente para o B10). Shape documentado em `engine/render/index.js`
 * (ACESSOR_SLOT_MARCA).
 */
export const REGISTRO_NEUTRO_COM_MARCA = Object.freeze({
  ...REGISTRO_NEUTRO,
  // Neutros de teste — cores em formato fixture, não pertencem a implantação alguma.
  brand_colors: Object.freeze({
    primary: '#3A4A63', primaryDark: '#232E40', primarySoft: '#DCE2EA',
    secondary: '#9C7A2E', secondaryDark: '#6E561F', secondarySoft: '#F0E6CC',
    accent: '#2E7C7A', accentSoft: '#DCEEED',
  }),
  brand_typography: Object.freeze({
    heading: '"Fixture Serif", "DejaVu Serif", serif',
    body: '"Fixture Sans", "DejaVu Sans", sans-serif',
  }),
});

/** CompanyTheme neutro COM marca (cores/tipografia de fixture) — uso exclusivo do B6. */
export function companyThemeNeutroComMarca() {
  return resolverCompanyTheme(REGISTRO_NEUTRO_COM_MARCA);
}
