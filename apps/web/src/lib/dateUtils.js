/**
 * Converte uma data ('yyyy-MM-dd' ou ISO completo) para um objeto Date
 * ancorado ao meio-dia no horário LOCAL do dia correto.
 *
 * Por que isso existe:
 * `new Date('yyyy-MM-dd')` é interpretado pelo motor JS como meia-noite em UTC.
 * Em fusos atrás de UTC (Brasil = UTC-3), aplicar `.setHours(12)` nesse objeto
 * NÃO corrige a data — porque setHours opera no horário local, e a meia-noite UTC
 * já corresponde às 21h do dia ANTERIOR em horário local. O resultado final fica
 * um dia inteiro atrasado em relação ao pretendido.
 *
 * Esta função evita o round-trip por UTC: extrai apenas a parte 'yyyy-MM-dd'
 * (funciona tanto para strings de input type="date" quanto para valores ISO
 * completos vindos do banco) e constrói o Date já em horário local, sem
 * ambiguidade de fuso.
 */
export function toLocalNoonDate(dateInput) {
  if (!dateInput) return null;
  const datePart = String(dateInput).slice(0, 10); // 'yyyy-MM-dd'
  return new Date(`${datePart}T12:00:00`);
}

/**
 * Mesma conversão acima, retornando direto o ISO string (UTC) pronto para
 * salvar no PocketBase no campo `data`.
 */
export function toLocalNoonISO(dateInput) {
  const d = toLocalNoonDate(dateInput);
  return d ? d.toISOString() : null;
}

/**
 * Calcula idade em anos completos a partir de uma data de nascimento
 * ('yyyy-MM-dd' ou ISO completo), comparada a hoje (horário local).
 * Usa toLocalNoonDate para evitar o mesmo problema de fuso horário
 * documentado acima. Retorna null se a data for inválida/vazia/futura.
 *
 * TASK-HML-005 (P3): usado para exibir idade calculada automaticamente
 * a partir da Data de Nascimento, sem exigir ação do usuário.
 */
export function calcularIdade(dataNascimento) {
  const nascimento = toLocalNoonDate(dataNascimento);
  if (!nascimento || isNaN(nascimento.getTime())) return null;

  const hoje = new Date();
  if (nascimento > hoje) return null;

  let idade = hoje.getFullYear() - nascimento.getFullYear();
  const aindaNaoFezAniversario =
    hoje.getMonth() < nascimento.getMonth() ||
    (hoje.getMonth() === nascimento.getMonth() && hoje.getDate() < nascimento.getDate());
  if (aindaNaoFezAniversario) idade -= 1;

  return idade >= 0 ? idade : null;
}

/**
 * Compara apenas dia+mês de uma data de nascimento ('yyyy-MM-dd' ou ISO
 * completo) contra uma data de referência (default: hoje) — ignora o ano,
 * propositalmente (é o que faz "aniversário" fazer sentido independente
 * de quando a pessoa nasceu). Usa `toLocalNoonDate` para evitar o mesmo
 * problema de fuso horário documentado acima. `false` para data
 * inválida/vazia — nunca lança.
 *
 * HOTFIX — Aniversários no painel inteligente (2026-07-24): widget
 * "Aniversários" (`lib/smartHeader/providers/AniversarioProvider.js`)
 * usa esta função pura como única fonte da regra "é aniversário hoje?" —
 * nenhuma lógica de data duplicada lá.
 */
export function ehAniversarioHoje(dataNascimento, referencia = new Date()) {
  const nascimento = toLocalNoonDate(dataNascimento);
  if (!nascimento || isNaN(nascimento.getTime())) return false;
  if (!(referencia instanceof Date) || isNaN(referencia.getTime())) return false;
  return nascimento.getDate() === referencia.getDate() && nascimento.getMonth() === referencia.getMonth();
}

/**
 * Converte um valor de data vindo do PocketBase (ISO completo, ex.:
 * '1990-07-24 00:00:00.000Z') para o formato 'yyyy-MM-dd' que os campos
 * `<DatePicker>`/`type="date"` do projeto esperam como `value`. `''` para
 * vazio/null/undefined — nunca lança.
 *
 * Extraído para cá (2026-07-24) como fonte única — antes só existia uma
 * cópia local idêntica dentro de `PacienteFormModal.jsx` (`dti`); esse
 * arquivo não foi tocado (fora do escopo desta mudança), mas todo USO
 * NOVO (ex.: `CuidadoraFormModal.jsx`) já parte daqui, para não repetir a
 * mesma lógica trivial pela terceira vez no projeto.
 */
export function paraCampoData(valor) {
  return valor ? String(valor).slice(0, 10) : '';
}
