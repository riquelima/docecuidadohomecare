/**
 * SDP-PO-013 (FASE 1 — origem Profissional, 2026-08-31) — montagem PURA dos
 * signatários dos 8 modelos da origem Profissional (Declaração de Função,
 * Termo de Confidencialidade, Termo LGPD, Advertência, Contrato do
 * Prestador, Suspensão de Prestador, Comunicação ao Profissional, Avaliação
 * do Profissional). Todos os 8 mappers em `context-builder/mappers/`
 * exigem `extras.signatarios` (via `exigirExtras`) e o repassam intacto —
 * nenhum deles constrói o array sozinho (confirmado por leitura direta dos
 * 8 arquivos). Esta é a MESMA responsabilidade de orquestração que
 * `proposta-comercial/assinaturasParaDocumento.js` já tem para Proposta —
 * mesmo padrão, replicado aqui em vez de generalizado, porque a composição
 * é diferente (Profissional, não Cliente/Responsável Financeiro).
 *
 * Composição:
 *   1. O próprio profissional (cuidadora) — sempre a primeira assinatura.
 *   2. Validação institucional — os assinantes de
 *      `organization_settings.assinantes_institucionais` (migration 186;
 *      seed do PO: Fernanda — Enfermeira | Diretora Técnica; William —
 *      Diretor Comercial), entregues pelo CHAMADOR (Wizard) via
 *      `extras.assinantesInstitucionais` — resolvidos com
 *      `obterAssinantesInstitucionais()` (`marca-organizacao/index.js`),
 *      mesma fonte institucional única usada por Proposta. Diferente do
 *      caminho de Proposta (onde `gerarDocumentoViaSdp` já injeta essa
 *      chave automaticamente nos extras ANTES de chamar o mapper), os 8
 *      mappers de Profissional não fazem essa leitura — por isso o Wizard
 *      resolve e monta o array ele mesmo, ANTES de chamar
 *      `documentGenerationService.gerarDocumento` (nenhum mapper foi
 *      alterado; a orquestração fica inteira na camada de chamada, mesmo
 *      princípio já usado para `signatarios` de Contrato).
 *
 * Compatibilidade: sem assinantes institucionais configurados (organização
 * ainda não cadastrou `assinantes_institucionais`, ou a chamada não os
 * passa — ex.: testes), cai para o par profissional + representante da
 * empresa em branco — nunca lança, nunca produz um SignatureBlock vazio.
 */
export function montarSignatariosProfissional(profissionalRaw = {}, extras = {}) {
  const profissional = {
    nome: profissionalRaw?.nome || '',
    papel: 'Profissional',
  };

  const institucionais = Array.isArray(extras.assinantesInstitucionais)
    ? extras.assinantesInstitucionais
        .filter((a) => a && (a.nome || a.papel))
        .map((a) => ({
          nome: a.nome || '',
          papel: a.papel || '',
          // Mesmo tratamento de ativo de assinatura de
          // `proposta-comercial/assinaturasParaDocumento.js` (migration 188)
          // — reaproveitado aqui, não uma convenção nova.
          ...(a.assinatura ? { imagem: { referencia: a.assinatura, proporcao: a.proporcao ?? null } } : {}),
        }))
    : [];

  if (institucionais.length > 0) return [profissional, ...institucionais];

  // Fallback de compatibilidade — mesmo shape do par [cliente, empresa] de
  // `montarSignatariosProposta`, adaptado para Profissional.
  return [profissional, { nome: extras.representanteEmpresa || '', papel: 'empresa' }];
}
