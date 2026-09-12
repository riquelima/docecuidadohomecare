
// ─────────────────────────────────────────────────────────────────────────────
// Biblioteca de formatadores e validadores de entrada para padronização de dados
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Capitaliza nomes: primeira letra de cada palavra em maiúscula, resto minúsculo.
 * Trata preposições comuns (de, da, do, dos, das, e) que ficam em minúsculo,
 * exceto se forem a primeira palavra.
 * Ex: "joão  DA silva" -> "João da Silva"
 */
const PREPOSICOES = ['de', 'da', 'do', 'das', 'dos', 'e'];

/**
 * BUGFIX-018 (BUG-E2E-001, 2026-08-19) — registro centralizado de
 * siglas/abreviações que `formatNome` deve preservar exatamente como estão,
 * em vez de reduzir tudo a minúsculas e capitalizar só a 1ª letra (o que
 * antes desta correção destruía qualquer sigla digitada em maiúsculas, ex.:
 * "UTI" -> "Uti", "CRM" -> "Crm").
 *
 * `formatNome` é reutilizado por ~10 formulários e não só para nomes de
 * pessoas — também para cidade, endereço, diagnóstico principal, concorrente,
 * campanha e título de documento (ver consumidores de `formatNome`/
 * `handleNomeChange` em `apps/web/src/components/*FormModal.jsx`). Por isso a
 * lista abaixo é deliberadamente pequena, centralizada num único ponto
 * (facilmente extensível por quem mantiver o sistema, bastando adicionar uma
 * linha aqui, sem tocar na lógica de `formatNome`) e formada só por termos já
 * comprovados no próprio repositório: os exemplos do relato original de
 * BUG-E2E-001 (E2E, UTI, USA, RPA, CPF, CRM, Enf., Dr., Dra.) e "AVC", que já
 * existe como opção literal de diagnóstico em `LeadFormModal.jsx`
 * (`{ id: 'avc', label: 'AVC' }`, placeholder "Ex: Alzheimer, Pós-AVC...").
 * Comparação sempre case-insensitive; o valor do mapa é a forma canônica
 * usada no resultado. "E2E" não precisa constar aqui — é coberto pela regra
 * de identificador alfanumérico logo abaixo (contém dígito).
 */
const SIGLAS_E_ABREVIACOES = new Map(
  ['UTI', 'USA', 'RPA', 'CPF', 'CNPJ', 'CEP', 'CRM', 'AVC', 'Enf.', 'Dr.', 'Dra.'].map((sigla) => [
    sigla.toLowerCase(),
    sigla,
  ])
);

const TEM_DIGITO = /\d/;

/**
 * Capitaliza um único fragmento (sem espaços/hífen/apóstrofo internos):
 * preserva siglas conhecidas (`SIGLAS_E_ABREVIACOES`) e identificadores
 * alfanuméricos (contêm dígito, ex.: "E2E123", "ABC123") exatamente como
 * foram digitados; caso contrário aplica a regra padrão (minúsculas +
 * capitaliza só a 1ª letra, preservando acentos).
 */
const capitalizarFragmento = (fragmento) => {
  if (!fragmento) return fragmento;
  const chave = fragmento.toLowerCase();
  if (SIGLAS_E_ABREVIACOES.has(chave)) return SIGLAS_E_ABREVIACOES.get(chave);
  if (TEM_DIGITO.test(fragmento)) return fragmento;
  return chave.charAt(0).toUpperCase() + chave.slice(1);
};

/**
 * BUGFIX-018: dentro de uma "palavra" (já separada por espaço), hífen e
 * apóstrofo também delimitam nomes compostos que precisam de capitalização
 * própria em cada lado — ex.: "joão-pedro" -> "João-Pedro", "d'ávila" ->
 * "D'Ávila". A regra de preposição (de/da/do/dos/das/e) continua avaliada
 * apenas no nível de palavra inteira (separada por espaço), não dentro
 * desses fragmentos — nenhum consumidor atual produz esse caso e alterar
 * esse comportamento estaria fora do escopo desta correção.
 */
const capitalizarComFronteiras = (palavra) =>
  palavra
    .split(/([-'’])/)
    .map((parte) => (parte === '-' || parte === "'" || parte === '’' ? parte : capitalizarFragmento(parte)))
    .join('');

export const formatNome = (value) => {
  if (!value) return value;
  // Remove espaços duplicados e nas pontas
  const limpo = value.replace(/\s+/g, ' ').trimStart();
  return limpo
    .split(' ')
    .map((palavra, index) => {
      if (!palavra) return palavra;
      const lower = palavra.toLowerCase();
      if (index > 0 && PREPOSICOES.includes(lower)) return lower;
      return capitalizarComFronteiras(palavra);
    })
    .join(' ');
};

/**
 * Formata telefone brasileiro conforme digita: (00) 00000-0000 ou (00) 0000-0000
 */
export const formatTelefone = (value) => {
  if (!value) return value;
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

export const isTelefoneValido = (value) => {
  const digits = (value || '').replace(/\D/g, '');
  return digits.length === 10 || digits.length === 11;
};

/**
 * Email: sempre minúsculo, sem espaços
 */
export const formatEmail = (value) => {
  if (!value) return value;
  return value.toLowerCase().trim();
};

export const isEmailValido = (value) => {
  if (!value) return true; // campo opcional vazio é válido
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
};

/**
 * CPF: formata como 000.000.000-00 conforme digita
 */
export const formatCPF = (value) => {
  if (!value) return value;
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
};

export const isCPFValido = (value) => {
  const digits = (value || '').replace(/\D/g, '');
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false; // todos iguais
  let soma = 0;
  for (let i = 0; i < 9; i++) soma += parseInt(digits[i]) * (10 - i);
  let resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(digits[9])) return false;
  soma = 0;
  for (let i = 0; i < 10; i++) soma += parseInt(digits[i]) * (11 - i);
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  return resto === parseInt(digits[10]);
};

/**
 * CNPJ: formata como 00.000.000/0000-00
 */
export const formatCNPJ = (value) => {
  if (!value) return value;
  const digits = value.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
};

/**
 * CEP: formata como 00000-000
 */
export const formatCEP = (value) => {
  if (!value) return value;
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
};

export const isCEPValido = (value) => {
  const digits = (value || '').replace(/\D/g, '');
  return digits.length === 8;
};

/**
 * Endereço: capitaliza palavras, mantém abreviações comuns em maiúsculo (UF não tratado aqui)
 */
export const formatEndereco = (value) => {
  if (!value) return value;
  const limpo = value.replace(/\s+/g, ' ').trimStart();
  return limpo
    .split(' ')
    .map((palavra) => {
      if (!palavra) return palavra;
      const lower = palavra.toLowerCase();
      if (PREPOSICOES.includes(lower)) return lower;
      // Números e siglas como "nº" ficam como digitado
      if (/^\d/.test(palavra)) return palavra;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
};

/**
 * UF: sempre 2 letras maiúsculas
 */
export const formatUF = (value) => {
  if (!value) return value;
  return value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
};

/**
 * Item 2 (Homologação Jornada Comercial, 2026-07-21) — capitaliza SOMENTE a
 * primeira letra do texto e a primeira letra de cada frase (depois de
 * `.`/`!`/`?` seguido de espaço) — sem alterar mais NADA do que foi
 * digitado. Diferente de `formatNome`/`formatEndereco` (que reconstroem
 * palavra por palavra, minúsculas + recapitalização): aqui o texto passa
 * praticamente intocado, só o caractere de início de frase muda de caixa —
 * preserva siglas, acentuação, maiúsculas propositais no meio do texto etc.
 *
 * Comportamento COMPARTILHADO — único local desta regra em todo o sistema.
 * Usado por TODOS os campos de texto livre do Comercial (Objetivo do
 * Atendimento, Expectativa Financeira, Observações Gerais, Tags, campos de
 * Visita Técnica e Avaliação Técnica) via `FormattedInput`/`FormattedTextarea`
 * (`formatType="frase"`) — nunca reimplementado campo a campo.
 *
 * Ex.: "preciso de ajuda. o paciente está em SP" -> "Preciso de ajuda. O paciente está em SP"
 */
export const capitalizarFrases = (value) => {
  if (!value) return value;
  return value.replace(/(^\s*|[.!?]\s+)([a-zà-ÿ])/g, (_, separador, letra) => separador + letra.toUpperCase());
};

/**
 * Bloqueia entrada de texto totalmente em caixa alta forçando capitalização,
 * usado em handlers onChange para nome e endereço.
 */
export const handleNomeChange = (e, setter, field = 'nome') => {
  const formatted = formatNome(e.target.value);
  setter(prev => ({ ...prev, [field]: formatted }));
};

export const handleTelefoneChange = (e, setter, field = 'telefone') => {
  const formatted = formatTelefone(e.target.value);
  setter(prev => ({ ...prev, [field]: formatted }));
};

export const handleEmailChange = (e, setter, field = 'email') => {
  const formatted = formatEmail(e.target.value);
  setter(prev => ({ ...prev, [field]: formatted }));
};

export const handleCPFChange = (e, setter, field = 'cpf') => {
  const formatted = formatCPF(e.target.value);
  setter(prev => ({ ...prev, [field]: formatted }));
};

export const handleCEPChange = (e, setter, field = 'cep') => {
  const formatted = formatCEP(e.target.value);
  setter(prev => ({ ...prev, [field]: formatted }));
};

export const handleEnderecoChange = (e, setter, field = 'endereco') => {
  const formatted = formatEndereco(e.target.value);
  setter(prev => ({ ...prev, [field]: formatted }));
};
