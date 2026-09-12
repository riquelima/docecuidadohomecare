/**
 * B13 - Fase 4B - mapper do template `contrato-particular-servicos`
 * (contrato). Namespace `contratoParticularServicos`. Derivavel do dominio:
 * responsavelNome, responsavelCpf (de `responsavel_financeiro`),
 * responsavelEndereco/pacienteEndereco (de `paciente.endereco` - mesmo
 * endereco de atendimento), pacienteNome, cargaHoraria, valorMensal,
 * formaCobranca, dataInicio (de `contrato`). Extras (dados nao presentes em
 * nenhum dominio generico): numero, ano (numeracao formal do contrato,
 * distinta de `contrato.numero`), responsavelRg, valorDiario, signatarios.
 */
import { exigirExtras } from './_shared.js';

// SDP CUTOVER FINAL (2026-07-22) — o Resolver da SDP (validarOuFalhar,
// lib/sdp/engine/placeholder/index.js) é fail-closed para todo Field marcado
// `obrigatorio: true` na árvore deste template: "Paciente", "Nome"
// (responsavelNome) e "Início dos Serviços" (dataInicio) são obrigatórios —
// e valor === '' conta como não-resolvido (ERR_PLACEHOLDER_NAO_RESOLVIDO),
// mesmo com a chave presente. O motor legado (`resolverPlaceholders`,
// placeholderResolver.js) nunca teve esse conceito — substituía qualquer
// placeholder ausente por string vazia, sem nunca lançar. Isso é o que
// permitia "Gerar Contrato" (Documento Vivo) num Contrato Rascunho ANTES da
// Ativação, quando o Paciente ainda não existe (`pacienteExiste` falso —
// ver ContratoViewModal.jsx, comentário TASK-CRM-007: "o motor de
// documentos já lida bem com Paciente ausente ... esperado, é rascunho").
// Não altera nenhuma regra de negócio: o marcador abaixo só aparece quando o
// dado de origem realmente não existe ainda — o mesmo cenário que antes
// ficava em branco — só que agora de forma explícita (nunca um campo em
// branco num documento jurídico) e sem exigir enfraquecer `obrigatorio` no
// template (que continua protegendo os outros consumidores deste mesmo
// Modelo Jurídico).
//
// IMPORTANTE — só se aplica a campos `tipoDado: 'texto'` (Paciente, Nome).
// `dataInicio` é `tipoDado: 'data'` (Field "Início dos Serviços"): o
// Formatting Engine tenta formatar QUALQUER valor não-vazio como data antes
// da Etapa 3 (Validar) — um marcador de texto aqui NUNCA passaria
// (`ERR_PLACEHOLDER_TIPO: valor incompatível com tipoDado "data"`, achado em
// regressão, campanha SDP CUTOVER FINAL, 2026-07-22, contrato
// CT-21072026-056: `vigencia_inicio` vazio mesmo em contrato Vigente — falha
// de dados pré-existente, tarefa #79, não coberta retroativamente). Por isso
// `dataInicio` propositalmente NÃO recebe marcador — mantém `|| ''`
// (comportamento original): se `vigencia_inicio` estiver ausente, a geração
// corretamente falha apontando a causa raiz real (data de início ausente no
// Contrato), em vez de inventar uma data ou mascarar o problema.
const PENDENTE_ATIVACAO = '(a preencher na Ativação do Contrato)';
const PENDENTE_CADASTRO = '(a confirmar)';

export function mapearContextoContratoParticularServicos(contextoRaw, extras) {
  exigirExtras(extras, ['numero', 'ano', 'responsavelRg', 'valorDiario', 'signatarios'], 'ContratoParticularServicos');
  const { paciente = {}, contrato = {}, responsavel_financeiro: respFin = {} } = contextoRaw ?? {};
  return {
    contratoParticularServicos: {
      numero: extras.numero,
      ano: extras.ano,
      responsavelNome: respFin.nome || PENDENTE_CADASTRO,
      responsavelEndereco: paciente.endereco || '',
      responsavelCpf: respFin.cpf || '',
      responsavelRg: extras.responsavelRg,
      pacienteEndereco: paciente.endereco || '',
      pacienteNome: paciente.nome || PENDENTE_ATIVACAO,
      cargaHoraria: contrato.carga_horaria || '',
      valorMensal: contrato.valor_mensal ?? 0,
      formaCobranca: contrato.forma_cobranca || '',
      valorDiario: extras.valorDiario ?? contrato.valor_diario ?? 0,
      dataInicio: contrato.vigencia_inicio || '',
      signatarios: extras.signatarios,
      // SDP Publishing (2026-07-17) — data de geração exibida na coluna
      // direita do DocFooter v1.2 (`footerOpcoes.dataGeracao`, SDP
      // Configuration Fase 1). Calculada no momento do mapeamento (mesmo
      // padrão já usado em `geracao-consumidor/index.js` para fallback de
      // título) — não é dado de negócio, é a data de emissão do documento em
      // si, distinta de `dataEmissao` da Proposta (data comercial do negócio).
      dataGeracao: new Date().toLocaleDateString('pt-BR'),
    },
  };
}
