/**
 * documentos-premium/textos.js — SDP-PO-014.
 *
 * TEXTO EDITORIAL INSTITUCIONAL do documento — a parte da proposta que não
 * vem do registro comercial: apresentação, solução, cobertura e a cláusula
 * de validade/reajuste.
 *
 * Por que fica num arquivo próprio e declarado:
 *
 *  · Não é dado fictício (§13). É copy do template, do mesmo modo que o
 *    título "Proposta Comercial de Assistência Domiciliar" é. Por isso os
 *    blocos que o consomem são marcados `emBranco: 'estatico'`: o documento
 *    em branco os mantém, porque eles não dependem de nenhum dado do
 *    cliente e continuam verdadeiros com o formulário vazio.
 *  · Não fica embutido nos renderers, senão HTML e DOCX teriam duas cópias
 *    do mesmo parágrafo, que é exatamente como o pipeline legado passou a
 *    divergir entre Preview e Word.
 *  · Não fica no banco. Texto institucional é conteúdo versionado com o
 *    código, revisável em diff e igual em qualquer ambiente. Colocá-lo no
 *    `sdp_templates.arvore` foi o que exigiu 17 migrations para ajustar
 *    frases.
 *
 * A única interpolação permitida é a marca resolvida da organização
 * (`{{nomeFantasia}}`), nunca um dado do cliente — um parágrafo institucional
 * que mudasse por proposta deixaria de ser institucional.
 */

/** Substitui `{{chave}}` pelos valores da marca, sem deixar marcador órfão. */
function aplicar(texto, marca = {}) {
  return texto.replace(/\{\{(\w+)\}\}/g, (_, chave) => {
    const v = marca[chave];
    return v == null || v === '' ? '' : String(v);
  }).replace(/\s{2,}/g, ' ').trim();
}

/**
 * APRESENTAÇÃO — texto reescrito pelo PO em 16/08/2026 (7ª rodada).
 *
 * O primeiro parágrafo é uma linha-tese curta, deliberadamente isolada: ela
 * abre o documento com o posicionamento antes de qualquer descrição
 * operacional. Os dois seguintes trazem o que a empresa faz e como o cuidado
 * é planejado.
 *
 * A frase anterior ("Esta proposta apresenta o escopo assistencial... e
 * permanece válida pelo prazo indicado") saiu: o prazo já aparece no chip
 * "Validade" do cabeçalho, em toda página, e o escopo é justamente o que os
 * blocos seguintes detalham — era um índice do próprio documento.
 */
const APRESENTACAO = [
  'Cuidar é estar presente, com conhecimento, responsabilidade e acolhimento.',
  'A {{nomeFantasia}} oferece assistência domiciliar personalizada, unindo equipe própria, '
  + 'supervisão de enfermagem e gestão operacional dedicada para proporcionar um cuidado seguro, '
  + 'humanizado e contínuo.',
  'Nosso trabalho é planejado de acordo com as necessidades de cada paciente, respeitando sua '
  + 'rotina, seu ambiente e a participação de sua família. Dessa forma, buscamos oferecer não apenas '
  + 'assistência, mas também tranquilidade para quem recebe o cuidado e segurança para quem está ao '
  + 'seu lado.',
];

/**
 * SOLUÇÃO PROPOSTA — texto reescrito pelo PO em 16/08/2026 (7ª rodada).
 *
 * Este é o primeiro bloco editorial do documento com ESTRUTURA MISTA:
 * parágrafos → lista → parágrafo de fechamento. Antes eram só dois
 * parágrafos genéricos; agora o bloco enumera o que a cuidadora efetivamente
 * faz, que é a pergunta que o cliente traz para a mesa.
 *
 * Por que três constantes e não um texto só: cada uma vira um TIPO de unidade
 * diferente na composição (parágrafo justificado, item de lista com marcador,
 * parágrafo justificado). Fundi-las obrigaria cada porta a interpretar
 * marcação dentro da string — exatamente a substituição de texto pós-render
 * que a §4 proíbe.
 */
const SOLUCAO = [
  'A solução proposta é estruturada de acordo com o grau de dependência, a rotina e as necessidades '
  + 'individuais do paciente, combinando assistência domiciliar, profissionais adequados ao '
  + 'atendimento e supervisão de enfermagem.',
  'A atuação das cuidadoras é voltada ao apoio nas atividades de vida diária e à promoção de '
  + 'conforto, segurança e bem-estar no ambiente domiciliar, sempre de acordo com o plano de cuidados '
  + 'estabelecido.',
  'Entre as principais atividades de assistência estão:',
];

/** As dez atividades de assistência, na ordem definida pelo PO. */
const SOLUCAO_ITENS = [
  'auxílio e acompanhamento na higiene pessoal e no banho;',
  'apoio na troca de roupas, fraldas e cuidados de higiene íntima;',
  'auxílio durante a alimentação e hidratação, conforme as orientações estabelecidas;',
  'auxílio na mobilidade, transferências, posicionamento e conforto do paciente;',
  'acompanhamento da rotina diária e organização dos horários;',
  'estímulo à autonomia e à participação do paciente nas atividades que puder realizar;',
  'acompanhamento e apoio na realização das atividades previstas no plano assistencial;',
  'observação de alterações no estado geral do paciente e comunicação de intercorrências à família '
  + 'e à equipe responsável;',
  'companhia, escuta e apoio humanizado, contribuindo para o bem-estar emocional e a qualidade de '
  + 'vida;',
  'organização e manutenção do ambiente diretamente relacionado ao cuidado, dentro dos limites '
  + 'estabelecidos para a assistência domiciliar.',
];

/** Fecha o bloco: quem acompanha a execução e o que faz o plano ser revisto. */
const SOLUCAO_FECHAMENTO = [
  'O atendimento é acompanhado pela coordenação da {{nomeFantasia}}, com controle da presença dos '
  + 'profissionais, registro das ocorrências e acompanhamento periódico da assistência. Quando '
  + 'necessário, o plano de cuidados é reavaliado pela equipe responsável, permitindo que o '
  + 'atendimento acompanhe a evolução das necessidades do paciente.',
];

/**
 * COBERTURA E CONTINUIDADE — texto reescrito pelo PO em 16/08/2026 (7ª rodada).
 *
 * A versão anterior prometia cobertura "sem custo adicional para o cliente"
 * sem qualificar a origem da substituição, e "sem interrupção do atendimento"
 * como fato consumado. O texto novo mantém o compromisso, mas o amarra à
 * RESPONSABILIDADE OPERACIONAL da empresa — a gratuidade vale quando a
 * substituição decorre dela — e troca a promessa absoluta por obrigação de
 * meio ("trabalha para assegurar", "buscando preservar"). É a mesma
 * mensagem comercial, agora sustentável num documento que vira contrato.
 */
const COBERTURA = [
  'A {{nomeFantasia}} trabalha para assegurar a continuidade dos plantões contratados. Em situações '
  + 'de falta, afastamento ou necessidade de substituição de um profissional, nossa equipe realiza a '
  + 'gestão da cobertura necessária, sem cobrança adicional ao cliente quando a substituição decorrer '
  + 'de responsabilidade operacional da {{nomeFantasia}}.',
  'A substituição é organizada pela equipe responsável pela gestão operacional, buscando preservar a '
  + 'continuidade e a qualidade da assistência prestada ao paciente.',
  'Alterações de escala solicitadas pelo cliente serão previamente alinhadas e incorporadas ao '
  + 'planejamento operacional, considerando a disponibilidade dos profissionais e as condições '
  + 'estabelecidas na contratação.',
];

/**
 * REAJUSTE — PO, 16/08/2026 (8ª rodada).
 *
 * Era o segundo parágrafo do bloco "Validade, Reajuste e Observações", que
 * foi RETIRADO do catálogo nesta rodada. A frase migrou para a nota logo
 * abaixo do cartão de Valores, que é onde o leitor está olhando quando a
 * pergunta "e no ano que vem?" aparece — em vez de três blocos adiante.
 *
 * O índice passou de IGP-M/FGV para IPCA/IBGE por decisão do PO.
 *
 * O primeiro parágrafo do bloco antigo ("Esta proposta é válida pelo prazo
 * indicado...") NÃO foi realocado: o prazo já está no chip "Validade" do
 * cabeçalho, em toda página, desde a 6ª rodada.
 */
const REAJUSTE = 'Os valores contratados são reajustados anualmente pela variação acumulada do '
  + 'IPCA/IBGE, ou por índice que venha a substituí-lo, contados a partir da data de início do '
  + 'atendimento.';

const DECLARACAO_ACEITE = 'De acordo com os termos, condições e valores apresentados nesta proposta comercial, '
  + 'manifesto meu aceite e autorizo o início do atendimento nas condições aqui descritas.';

const DECLARACAO_ACEITE_SIMPLIFICADA = 'De acordo com os termos e valores apresentados nesta proposta, '
  + 'manifesto meu aceite.';

const AVISO_ALTERNATIVAS_TITULO = 'Alternativas em avaliação';
const AVISO_ALTERNATIVAS = 'Os cenários abaixo são alternativas independentes entre si. Seus valores não devem '
  + 'ser somados: apenas o cenário escolhido pelo cliente será contratado.';

const AVISO_ESCOLHIDO_TITULO = 'Cenário escolhido';
const AVISO_ESCOLHIDO = 'O cenário destacado foi o escolhido pelo cliente e é o único que integra o contrato. '
  + 'Os demais permanecem registrados apenas como histórico da negociação.';

const ORIENTACAO_EXCESSO = 'O conteúdo desta negociação excede a extensão editorial da Proposta Simplificada. '
  + 'Utilize a Proposta Completa para apresentá-lo sem compressão.';

export const TEXTOS = Object.freeze({
  apresentacao: (marca) => APRESENTACAO.map((p) => aplicar(p, marca)),
  solucao: (marca) => SOLUCAO.map((p) => aplicar(p, marca)),
  solucaoItens: (marca) => SOLUCAO_ITENS.map((i) => aplicar(i, marca)),
  solucaoFechamento: (marca) => SOLUCAO_FECHAMENTO.map((p) => aplicar(p, marca)),
  cobertura: (marca) => COBERTURA.map((p) => aplicar(p, marca)),
  reajuste: (marca) => aplicar(REAJUSTE, marca),
  declaracaoAceite: (simplificada) => (simplificada ? DECLARACAO_ACEITE_SIMPLIFICADA : DECLARACAO_ACEITE),
  avisoAlternativas: () => ({ titulo: AVISO_ALTERNATIVAS_TITULO, texto: AVISO_ALTERNATIVAS }),
  avisoEscolhido: () => ({ titulo: AVISO_ESCOLHIDO_TITULO, texto: AVISO_ESCOLHIDO }),
  orientacaoExcesso: () => ORIENTACAO_EXCESSO,
});

export const VERSAO_TEXTOS = '1.1.0';
