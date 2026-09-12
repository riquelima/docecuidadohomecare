/**
 * SDP-PO-013 (FASE 2 — origem Paciente, 2026-08-31) — montagem PURA dos
 * signatários dos 15 modelos (de 16) da origem Paciente que exigem
 * `extras.signatarios` (confirmado por leitura direta dos 15 mappers em
 * `context-builder/mappers/`: checklist-assistencial, registro-intercorrencia,
 * comunicado-reinternacao, relatorio-mensal-acompanhamento,
 * avaliacao-enfermagem, relatorio-alta, evolucao-enfermagem, plano-terapeutico,
 * avaliacao-inicial-enfermagem, registro-visita-tecnica, checklist-implantacao,
 * comunicacao-cliente, registro-ocorrencia, solicitacao-cobertura,
 * registro-visita-domiciliar — todos via `exigirExtras(..., 'signatarios')` e
 * repassados intactos). O 16º modelo, `plano-assistencial`, NÃO usa este
 * helper: seu mapper (`context-builder/mappers/plano-assistencial.js`) não
 * lista `signatarios` nos extras exigidos — a árvore publicada
 * (`piloto-b13/plano-assistencial/template.js`) monta o `Signature` com um
 * array literal de placeholders embutidos por item, padrão que o Placeholder
 * Engine NÃO resolve (mesmo defeito documentado em
 * `avaliacao-inicial-enfermagem/template.js`, "ACHADO 2"). Isso é uma
 * pendência de CONTEÚDO DO TEMPLATE, fora do escopo do Wizard — registrada em
 * `wizard-matrix/matriz-geracao.js` no campo `pendencia` da entrada
 * `plano-assistencial`, não corrigida aqui.
 *
 * Composição (2 assinaturas, mesma ordem sempre):
 *   1. Enfermeiro(a)/Profissional responsável pelo registro — resolvido, em
 *      ordem de prioridade:
 *        a. `extras.enfermeiroNome`, quando o modelo tem um campo manual de
 *           texto para o nome do enfermeiro (ex.: avaliacao-enfermagem,
 *           plano-terapeutico, avaliacao-inicial-enfermagem,
 *           registro-visita-tecnica, relatorio-mensal-acompanhamento,
 *           checklist-implantacao) — papel "Enfermeiro(a) Responsável".
 *        b. `contextoRaw.profissional.nome`, quando o modelo resolve o
 *           profissional via relação (`profissionalId` → `cuidadoras`,
 *           obrigatória para checklist-assistencial e evolucao-enfermagem;
 *           opcional para os demais que aceitam o select) — papel
 *           "Profissional".
 *        c. Nunca lança quando nenhum dos dois está presente — cai para nome
 *           vazio com papel "Enfermeiro(a) Responsável" (nunca deixa o
 *           SignatureBlock sem a primeira linha).
 *   2. Responsável pelo paciente — `contextoRaw.responsavel.nome` (já
 *      resolvido automaticamente pelo Context Builder a partir de
 *      `paciente.cliente_id → clientes`, nenhuma consulta paralela aqui) —
 *      papel fixo "Responsável pelo Paciente".
 *
 * Diferente de `profissional/assinaturasParaDocumento.js` (que injeta
 * assinantes institucionais da organização, migration 186), a origem
 * Paciente não tem essa exigência de negócio nesta Fase — os 15 mappers só
 * pedem um array `signatarios`, sem convenção de segunda assinatura
 * institucional. Se o PO decidir incluir assinante institucional em
 * documentos de Paciente numa fase futura, este helper é o único lugar a
 * ajustar (nenhum mapper precisa mudar).
 */
export function montarSignatariosPaciente(contextoRaw = {}, extras = {}) {
  const { profissional = {}, responsavel = {} } = contextoRaw ?? {};

  const enfermeiroNome = extras?.enfermeiroNome || '';
  const profissionalNome = profissional?.nome || '';

  const primeiraAssinatura = enfermeiroNome
    ? { nome: enfermeiroNome, papel: 'Enfermeiro(a) Responsável' }
    : profissionalNome
      ? { nome: profissionalNome, papel: 'Profissional' }
      : { nome: '', papel: 'Enfermeiro(a) Responsável' };

  return [primeiraAssinatura, { nome: responsavel?.nome || '', papel: 'Responsável pelo Paciente' }];
}
