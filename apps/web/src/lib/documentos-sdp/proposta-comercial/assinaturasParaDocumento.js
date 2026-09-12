/**
 * SDP-PO-012 (rodada multicenário) — Checkpoint D, itens 8/9/10: montagem
 * PURA dos signatários do documento da Proposta Comercial (consumidos pelo
 * SignatureBlock da árvore publicada via placeholder
 * `{{propostaComercial.signatarios}}` — migration 187).
 *
 * Composição:
 *   1. Aceite do cliente — o responsável financeiro da proposta, sempre a
 *      primeira assinatura (o campo de DATA do aceite é o Paragraph
 *      dedicado da Section "Aceite", também da migration 187).
 *   2. Validação institucional — os assinantes de
 *      `organization_settings.assinantes_institucionais` (migration 186;
 *      seed do PO: Fernanda — Enfermeira | Diretora Técnica; William —
 *      Diretor Comercial), entregues ao mapper via
 *      `extras.assinantesInstitucionais` (injetados por
 *      `gerarDocumentoViaSdp` — o mapper continua sem IO).
 *
 * Compatibilidade: sem assinantes institucionais (chamadas antigas/testes
 * que não passam a chave), reproduz EXATAMENTE o par da árvore pré-187
 * (cliente + representante da empresa — em branco por decisão anterior do
 * PO), para que nenhum consumidor existente mude de forma não intencional.
 */
export function montarSignatariosProposta(propostaRaw = {}, extras = {}) {
  const cliente = {
    nome: propostaRaw.responsavel_financeiro || '',
    papel: 'Cliente / Responsável Financeiro',
  };

  const institucionais = Array.isArray(extras.assinantesInstitucionais)
    ? extras.assinantesInstitucionais
        .filter((a) => a && (a.nome || a.papel))
        .map((a) => ({
          nome: a.nome || '',
          papel: a.papel || '',
          // SDP-PO-012 (assinaturas premium): ativo de assinatura tratado do
          // signatário institucional (organization_settings.assinantes_
          // institucionais[].assinatura — migration 188) + metadados de
          // apresentação. Renderizado sobre a linha em Preview/PDF e
          // embutido em word/media no DOCX.
          ...(a.assinatura ? { imagem: { referencia: a.assinatura, proporcao: a.proporcao ?? null } } : {}),
        }))
    : [];

  if (institucionais.length > 0) return [cliente, ...institucionais];

  // Fallback de compatibilidade — shape idêntico ao da árvore pré-187.
  return [cliente, { nome: extras.representanteEmpresa || '', papel: 'empresa' }];
}
