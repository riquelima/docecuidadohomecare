
/**
 * Extrai uma mensagem de erro legível de um erro do PocketBase SDK.
 * O PocketBase retorna erros de validação por campo no formato:
 * { message: "...", data: { campo: { code: "...", message: "Mensagem específica" } } }
 *
 * Esta função monta uma mensagem amigável listando os campos com problema,
 * em vez do genérico "Failed to create record" / "Failed to update record".
 */

// Traduz nomes técnicos de campos para rótulos amigáveis exibidos no formulário
const FIELD_LABELS = {
  nome: 'Nome',
  cpf: 'CPF',
  cpf_responsavel: 'CPF do Responsável',
  email: 'E-mail',
  email_responsavel: 'E-mail do Responsável',
  telefone: 'Telefone',
  telefone_responsavel: 'Telefone do Responsável',
  whatsapp_responsavel: 'WhatsApp do Responsável',
  contato: 'Contato',
  cep: 'CEP',
  endereco: 'Endereço',
  numero: 'Número',
  complemento: 'Complemento',
  cidade: 'Cidade',
  uf: 'UF',
  status: 'Status',
  tipo_contrato: 'Tipo de Contrato',
  profissao: 'Profissão',
  tipo_conselho: 'Conselho de Classe',
  numero_conselho: 'Número do Conselho',
  especialidade: 'Especialidade',
  disponibilidade: 'Disponibilidade',
  valor_plantao: 'Valor Plantão',
  valor_diario: 'Valor Diário',
  percentual_encargos: 'Encargos (%)',
  sexo: 'Sexo',
  escolaridade: 'Escolaridade',
  data_nascimento: 'Data de Nascimento',
  observacoes: 'Observações',
  // TASK-CRM-002 — CRM de Leads (leadService.js/LeadFormModal/LeadFollowupModal)
  codigo: 'Código',
  whatsapp: 'WhatsApp',
  estado: 'UF',
  origem: 'Origem',
  responsavel_id: 'Responsável',
  temperatura: 'Temperatura',
  tags: 'Tags',
  data_primeiro_contato: 'Data do Primeiro Contato',
  data_ultimo_contato: 'Data do Último Contato',
  proximo_followup: 'Próximo Follow-up',
  lead_id: 'Lead',
  resultado: 'Resultado',
  proxima_acao: 'Próxima Ação',
};

/**
 * CONCURRENCY-HARDENING-IMPLEMENTATION-001 — detecta se um erro do
 * PocketBase SDK é uma violação de índice único (SQLite `UNIQUE constraint
 * failed` ou o código de validação `validation_not_unique` do PocketBase).
 * Usado em todos os pontos onde um índice único é a defesa real contra
 * concorrência (Escala/Substituição — migration 177; Reajuste — migration
 * 178; Competência — migration 179; Pagamentos/Recebimentos — migration 030)
 * para distinguir "conflito de concorrência esperado" de uma falha técnica
 * genuína — infraestrutura única e compartilhada, evitando duplicar esta
 * checagem em cada service.
 *
 * Achado real (revalidação com teste real de concorrência, mandato §19,
 * corrigido autonomamente): a mensagem de TOPO de um `ClientResponseError`
 * do SDK do PocketBase para violação de índice único é sempre o genérico
 * "Failed to create record." — o código `validation_not_unique` só aparece
 * ANINHADO em `e.response.data.<campo>.code` (um por campo do índice
 * composto, mais uma entrada sintética `data`), nunca em `e.message` direto.
 * A implementação original só olhava mensagens de topo e por isso NUNCA
 * reconhecia a violação real — toda colisão de índice único caía no
 * `catch` genérico de cada handler como se fosse uma falha técnica comum
 * (confirmado author dos 3 testes reais que exercitaram este caminho:
 * Substituição, Reajuste, Competência — todos retornavam o código de erro
 * genérico do handler, nunca WFE049/CE_SVC004/etc.).
 */
export const isUniqueConstraintViolation = (e) => {
  const msg = String(e?.message || '').toLowerCase();
  const raw = String(e?.originalError?.message || e?.response?.message || '').toLowerCase();
  if (msg.includes('unique constraint failed') || raw.includes('unique constraint failed')
      || msg.includes('validation_not_unique') || raw.includes('validation_not_unique')) {
    return true;
  }
  // Varre os erros por campo (formato real do PocketBase JS SDK:
  // e.response.data = { <campo>: { code, message }, data: { code, message } }).
  const fieldErrors = e?.response?.data || e?.data?.data;
  if (fieldErrors && typeof fieldErrors === 'object') {
    for (const value of Object.values(fieldErrors)) {
      if (value && typeof value === 'object' && String(value.code || '').toLowerCase() === 'validation_not_unique') {
        return true;
      }
    }
  }
  return false;
};

export const getPbErrorMessage = (err, fallback = 'Erro ao salvar registro.') => {
  // err.response.data costuma trazer os erros por campo no PocketBase SDK
  const fieldErrors = err?.response?.data || err?.data?.data;

  if (fieldErrors && typeof fieldErrors === 'object' && Object.keys(fieldErrors).length > 0) {
    const detalhes = Object.entries(fieldErrors)
      .map(([campo, info]) => {
        const label = FIELD_LABELS[campo] || campo;
        const msg = info?.message || 'valor inválido';
        return `${label}: ${msg}`;
      })
      .join(' | ');
    return `Não foi possível salvar — ${detalhes}`;
  }

  // Mensagem geral retornada pelo PocketBase, se houver
  if (err?.response?.message) return err.response.message;
  if (err?.message) return err.message;

  return fallback;
};
