/**
 * documentos-premium/viewModel/construir.js — SDP-PO-014.
 *
 * O VIEW-MODEL É A FONTE CANÔNICA (§4). Preview, impressão, PDF e DOCX
 * consomem este objeto e mais nada: mesma modalidade, mesmo conteúdo, mesma
 * ordem de blocos, mesmos dados resolvidos, mesmos cenários, mesmas regras
 * de ocultação, mesmo snapshot comercial, mesmo snapshot de branding, mesmo
 * versionamento, mesmas assinaturas, mesmo rodapé.
 *
 * PROPRIEDADES QUE ESTE MÓDULO GARANTE:
 *
 *  1. PURO. Zero IO, zero `Date.now()` implícito (o instante entra por
 *     `entrada.agora`), zero acesso a DOM. É por isso que ele pode ser
 *     testado sem navegador e reexecutado a partir de um snapshot com o
 *     resultado byte-a-byte idêntico.
 *  2. SERIALIZÁVEL. Só objetos simples. O view-model inteiro é persistido
 *     no `documentos_gerados.dados_snapshot`, e a reexportação pela Central
 *     reconstrói o documento a partir dele — sem reconsultar o domínio e sem
 *     risco de a proposta ter mudado depois da emissão.
 *  3. JÁ FORMATADO. Todo valor exibível chega como string pronta
 *     (`viewModel/formatar.js`). Nenhum renderer formata nada.
 *  4. SEM REGRA NOVA DE NEGÓCIO. Cenários, snapshot, versionamento e
 *     precificação continuam vindo dos serviços aprovados; aqui eles são
 *     apenas PROJETADOS para exibição. Nada é recalculado.
 */
import { MODALIDADE, TITULO_DOCUMENTO, modalidadeValida } from '../blocos.js';
import { CATEGORIA, CODIGO_DOCUMENTAL } from './compatibilidade.js';
import { TEXTOS } from '../textos.js';
import { moeda, data, dataMaisDias, texto, juntar, versaoProposta, paraNumero, telefoneBr } from './formatar.js';
import { TIPO_ATENDIMENTO_PROPOSTA, PERIODICIDADE_PROPOSTA, TIPO_PRECIFICACAO_PROPOSTA } from '@/lib/propostasShared';
import { VERSAO_VIEW_MODEL } from '../versoes.js';

/**
 * Prazo de validade da proposta, em dias corridos a partir da emissão
 * (decisão do PO, 15/08/2026). Uma constante, num lugar: quando o prazo
 * comercial mudar, muda aqui e vale para as três portas e para o documento
 * em branco.
 */
const VALIDADE_DIAS = 10;


export { VERSAO_VIEW_MODEL };

/**
 * Tipos de item que compõem EQUIPE (o restante é serviço). Mesma
 * classificação já usada pelo pipeline comercial — reaproveitada, não
 * reinventada.
 */
const TIPOS_EQUIPE = new Set([
  'cuidador', 'enfermagem', 'fisioterapia', 'nutricao', 'fonoaudiologia', 'supervisao_enfermagem',
]);

const SITUACAO_ESCOLHIDA = 'escolhida';
const SITUACAO_ARQUIVADA = 'arquivada';

/* ───────────────────────────── Cenários ───────────────────────────── */

/**
 * Tradução de chave de catálogo para rótulo humano.
 *
 * Duas regras, e as duas importam:
 *  · o catálogo oficial da interface é a fonte — o documento do cliente
 *    NUNCA exibe a chave crua ('12x36_diurno', 'quantidade_personalizada');
 *  · uma chave desconhecida (catálogo evoluiu, dado legado) não é escondida
 *    — seria perder informação —, mas também não sai como slug: vira texto
 *    legível. Um rótulo aproximado é recuperável por quem lê; um slug num
 *    documento comercial é um defeito visível para o cliente.
 */
function humanizar(chave) {
  const t = texto(chave);
  if (!t) return '';
  const legivel = t.replace(/[_-]+/g, ' ').trim();
  return legivel.charAt(0).toUpperCase() + legivel.slice(1);
}

function rotuloDoCatalogo(catalogo, chave) {
  const t = texto(chave);
  if (!t) return '';
  return catalogo[t] || humanizar(t);
}

const rotuloAtendimento = (chave) => rotuloDoCatalogo(TIPO_ATENDIMENTO_PROPOSTA, chave);
const rotuloPeriodicidade = (chave) => rotuloDoCatalogo(PERIODICIDADE_PROPOSTA, chave);
const rotuloPrecificacao = (chave) => rotuloDoCatalogo(TIPO_PRECIFICACAO_PROPOSTA, chave);

function escalaResumida(campos = {}) {
  return juntar([
    rotuloAtendimento(campos.tipo_atendimento),
    campos.periodicidade ? rotuloPeriodicidade(campos.periodicidade) : '',
  ]);
}

function classificarItens(itens = []) {
  const validos = (itens || []).filter((it) => it && (it.descricao || it.tipo_item));
  const equipe = [];
  const servicos = [];
  for (const it of validos) {
    const alvo = TIPOS_EQUIPE.has(it.tipo_item) ? equipe : servicos;
    alvo.push({
      descricao: texto(it.descricao) || rotuloAtendimento(it.tipo_item),
      quantidade: it.quantidade != null ? String(it.quantidade) : '',
      valorUnitario: moeda(it.valor_unitario),
      subtotal: moeda((paraNumero(it.quantidade) || 0) * (paraNumero(it.valor_unitario) || 0)),
    });
  }
  return { equipe, servicos };
}

/**
 * Projeta os cenários resolvidos para exibição e decide o MODO multicenário
 * (§10). Três modos, mutuamente exclusivos, nunca inferidos duas vezes:
 *
 *   'unico'        — proposta sem negociação multicenário
 *   'alternativas' — há cenários e nenhum foi escolhido ainda
 *   'escolhido'    — há cenários e um deles é o escolhido
 *
 * Em NENHUM modo os valores dos cenários são somados. O bloco Investimento
 * só recebe um valor único quando existe um valor único legítimo — em
 * 'alternativas' ele é deliberadamente omitido, porque qualquer número
 * exibido ali seria ou uma soma indevida ou uma escolha arbitrária.
 */
function projetarCenarios(opcoes, proposta) {
  if (!Array.isArray(opcoes) || opcoes.length === 0) {
    return { modo: 'unico', itens: [], escolhido: null, aviso: null };
  }

  const itens = opcoes.map((opcao, indice) => {
    const campos = opcao.campos || {};
    const { equipe, servicos } = classificarItens(opcao.itens);
    const situacao = texto(opcao.situacao).toLowerCase();
    return {
      id: texto(opcao.codigo) || `cenario-${indice + 1}`,
      nome: texto(opcao.titulo) || texto(opcao.codigo) || `Cenário ${indice + 1}`,
      situacao,
      escolhido: situacao === SITUACAO_ESCOLHIDA,
      arquivado: situacao === SITUACAO_ARQUIVADA,
      escala: escalaResumida(campos),
      tipoAtendimento: rotuloAtendimento(campos.tipo_atendimento),
      periodicidade: rotuloPeriodicidade(campos.periodicidade),
      plantoesMes: campos.quantidade_plantoes != null ? String(campos.quantidade_plantoes) : '',
      valorMensal: moeda(campos.valor_mensal),
      valorMensalNumero: paraNumero(campos.valor_mensal),
      equipe: equipe.map((e) => e.descricao),
      servicos: servicos.map((s) => s.descricao),
      observacoes: texto(campos.observacoes),
    };
  });

  const escolhido = itens.find((c) => c.escolhido) || null;
  const modo = escolhido ? 'escolhido' : 'alternativas';
  const aviso = escolhido ? TEXTOS.avisoEscolhido() : TEXTOS.avisoAlternativas();
  // Depois da escolha o documento apresenta o cenário escolhido em primeiro
  // lugar; os demais permanecem como histórico da negociação, sem sumir —
  // rastreabilidade é requisito, não detalhe visual.
  const ordenados = escolhido
    ? [escolhido, ...itens.filter((c) => !c.escolhido)]
    : itens;

  return { modo, itens: ordenados, escolhido, aviso, propostaBase: proposta };
}

function projetarComparativo(cenarios, modalidade) {
  if (!cenarios.itens.length) return { colunas: [], linhas: [], compacto: false, nota: null };

  const compacto = modalidade === MODALIDADE.SIMPLIFICADA;
  const colunas = compacto
    ? [
      { chave: 'nome', rotulo: 'Cenário' },
      { chave: 'escala', rotulo: 'Escala' },
      { chave: 'plantoesMes', rotulo: 'Plantões/mês', numerico: true },
      { chave: 'valorMensal', rotulo: 'Valor mensal', numerico: true },
    ]
    : [
      { chave: 'nome', rotulo: 'Cenário' },
      { chave: 'escala', rotulo: 'Escala' },
      { chave: 'plantoesMes', rotulo: 'Plantões/mês', numerico: true },
      { chave: 'equipe', rotulo: 'Equipe' },
      { chave: 'valorMensal', rotulo: 'Valor mensal', numerico: true },
    ];

  const linhas = cenarios.itens.map((c) => ({
    id: c.id,
    escolhido: c.escolhido,
    nome: c.nome,
    escala: c.escala,
    plantoesMes: c.plantoesMes,
    equipe: c.equipe.join(' · '),
    valorMensal: c.valorMensal,
  }));

  return { colunas, linhas, compacto, nota: cenarios.aviso };
}

/* ───────────────────────────── Campos ─────────────────────────────── */

function campo(rotulo, valor) {
  return { rotulo, valor: texto(valor) };
}


function camposPartes(proposta) {
  return [
    campo('Cliente', proposta.cliente),
    campo('Responsável financeiro', proposta.responsavel_financeiro),
    campo('Paciente', proposta.paciente),
    campo('Telefone', proposta.telefone_financeiro),
    campo('E-mail', proposta.email_financeiro),
    campo('Início previsto', data(proposta.inicio_previsto_atendimento)),
  ].filter((c) => c.valor !== '' || true);
}

function camposCondicoes(proposta, cenarios) {
  const campos = [
    campo('Forma de precificação', rotuloPrecificacao(proposta.tipo_precificacao)),
    campo('Periodicidade', rotuloPeriodicidade(proposta.periodicidade)),
    campo('Início previsto do atendimento', data(proposta.inicio_previsto_atendimento)),
  ];
  if (cenarios.modo === 'unico') {
    campos.splice(1, 0, campo('Tipo de atendimento', rotuloAtendimento(proposta.tipo_atendimento)));
  }
  return campos;
}

/* ─────────────────────────── Investimento ─────────────────────────── */

/**
 * Um único valor de investimento só existe quando existe um único cenário
 * contratável: proposta de cenário único, ou multicenário já decidido. Em
 * 'alternativas' o bloco é omitido pelo catálogo (requer `investimento.valor`)
 * — é a tradução estrutural de "cenários nunca devem ser somados".
 */
function projetarInvestimento(proposta, cenarios, marca) {
  if (cenarios.modo === 'alternativas') {
    return { rotulo: 'Valor mensal', valor: '', valorNumero: null, detalhe: TEXTOS.reajuste(marca) };
  }
  const fonte = cenarios.modo === 'escolhido' && cenarios.escolhido
    ? { mensal: cenarios.escolhido.valorMensalNumero, plantoes: cenarios.escolhido.plantoesMes, escala: cenarios.escolhido.escala }
    : { mensal: paraNumero(proposta.valor_mensal), plantoes: proposta.quantidade_plantoes != null ? String(proposta.quantidade_plantoes) : '', escala: escalaResumida(proposta) };

  return {
    rotulo: 'Valor mensal',
    valor: moeda(fonte.mensal),
    valorNumero: fonte.mensal,
    // `detalhe` é a linha de nota logo abaixo do cartão. Até a 7ª rodada ela
    // repetia escala e plantões/mês — informação que já está nas Condições
    // Comerciais e no cartão de cenário. Por decisão do PO (8ª rodada) o slot
    // passou a carregar a regra de REAJUSTE, que antes vivia três blocos
    // adiante, num bloco que foi retirado.
    detalhe: TEXTOS.reajuste(marca),
    total: moeda(proposta.valor_total),
  };
}

function projetarMemoria(proposta, itens) {
  if (!proposta.exibir_memoria_calculo) return { colunas: [], linhas: [], total: '' };
  const validos = (itens || []).filter((it) => it && (it.descricao || it.tipo_item));
  if (!validos.length) return { colunas: [], linhas: [], total: '' };
  const linhas = validos.map((it) => ({
    descricao: texto(it.descricao) || rotuloAtendimento(it.tipo_item),
    quantidade: it.quantidade != null ? String(it.quantidade) : '',
    valorUnitario: moeda(it.valor_unitario),
    subtotal: moeda((paraNumero(it.quantidade) || 0) * (paraNumero(it.valor_unitario) || 0)),
  }));
  const total = linhas.reduce((s, _l, i) => s + ((paraNumero(validos[i].quantidade) || 0) * (paraNumero(validos[i].valor_unitario) || 0)), 0);
  return {
    colunas: [
      { chave: 'descricao', rotulo: 'Descrição' },
      { chave: 'quantidade', rotulo: 'Qtd.', numerico: true },
      { chave: 'valorUnitario', rotulo: 'Valor unitário', numerico: true },
      { chave: 'subtotal', rotulo: 'Subtotal', numerico: true },
    ],
    linhas,
    total: moeda(total),
  };
}

/* ──────────────────────────── Assinaturas ─────────────────────────── */

function projetarAceite(proposta, modalidade) {
  return {
    declaracao: TEXTOS.declaracaoAceite(modalidade === MODALIDADE.SIMPLIFICADA),
    nome: texto(proposta.responsavel_financeiro) || texto(proposta.cliente),
    papel: 'Cliente / Responsável Financeiro',
    rotuloData: 'Data',
  };
}

function projetarValidacao(assinantes) {
  const lista = (assinantes || [])
    .filter((a) => a && (a.nome || a.papel))
    .map((a) => ({
      nome: texto(a.nome),
      cargo: texto(a.papel),
      imagem: a.assinatura ? String(a.assinatura) : '',
      proporcao: a.proporcao != null ? Number(a.proporcao) : null,
    }));
  return { assinantes: lista };
}

/* ───────────────────────────── Rodapé ─────────────────────────────── */

/**
 * RODAPÉ — decisão do PO de 15/08/2026 (2ª rodada).
 *
 * Número, versão, emissão e validade saíram daqui: eles passaram a ser os
 * chips do cabeçalho, e repeti-los no pé era duplicação, não redundância
 * útil. A §12 continua atendida — os dados identificadores do documento
 * seguem presentes em toda página, apenas no topo em vez do pé. O rodapé
 * mantém identificação da empresa, canais, data de geração e paginação.
 */
function projetarRodape(marca, proposta, dataGeracao) {
  const enderecoResumido = texto(marca.enderecoResumido) || texto(marca.endereco);

  return {
    /**
     * AS DUAS COLUNAS DO RODAPÉ, já na ordem de leitura (decisão do PO, 5ª
     * rodada): identificação institucional à esquerda, canais e paginação à
     * direita.
     *
     * A composição é feita AQUI, uma vez, e não em cada porta. Três
     * renderizadores montando a mesma lista de linhas é a receita para o
     * rodapé do Word divergir do rodapé do PDF sem ninguém perceber — foi
     * assim que a camada legada terminou com quatro rodapés diferentes.
     */
    identificacao: [
      { texto: texto(marca.nomeFantasia), forte: true },
      { texto: texto(marca.razaoSocial) },
      { texto: texto(marca.cnpj) ? `CNPJ: ${texto(marca.cnpj)}` : '' },
      { texto: enderecoResumido },
    ].filter((l) => l.texto),

    canais: marca.canais || [],

    // Campos escalares preservados: são o dado, e há consumidores fora do
    // desenho do rodapé (rastreabilidade, reexportação, testes de contrato).
    nomeFantasia: texto(marca.nomeFantasia),
    razaoSocial: texto(marca.razaoSocial),
    cnpj: texto(marca.cnpj),
    endereco: texto(marca.endereco),
    enderecoResumido,
    canal: texto(marca.canal),

    /**
     * `dataGeracao` continua no view-model — é rastreabilidade da emissão —,
     * mas saiu do DESENHO do rodapé por decisão do PO (5ª rodada). O
     * documento não exibe mais "Gerado em".
     */
    dataGeracao,
  };
}

/* ─────────────────── Cabeçalho documental (modelo Biblioteca) ─────────── */

/**
 * Código documental e categoria vivem em `compatibilidade.js` porque o
 * adaptador de snapshot antigo precisa das MESMAS tabelas: duas cópias
 * divergiriam, e a divergência só apareceria numa reexportação antiga.
 * O código não é a chave técnica do template — a §7 proíbe expor chave
 * técnica, e essa vedação continua de pé.
 */
/**
 * DOIS ELEMENTOS FORAM RETIRADOS DO CABEÇALHO por decisão do PO, e nenhum
 * dos dois deixou campo morto para trás:
 *
 *   · o selo de situação ("APROVADA"), na 3ª rodada de refino;
 *   · a linha de controle ("Documento controlado · Gestão Comercial"), na
 *     4ª — junto com a repetição dela no rodapé.
 *
 * Ambos saíram daqui, das três portas e dos tokens. Reinstalar qualquer um
 * é acrescentar um campo e um bloco de desenho, não reativar código
 * adormecido esperando por uma condição.
 */
function projetarCabecalho(marca, modalidade, documento) {
  return {
    categoria: CATEGORIA[modalidade] || '',
    instituicao: texto(marca.nomeFantasia),
    tipoDocumento: documento.titulo,
    chips: [
      // Ordem de PREENCHIMENTO da grade de duas colunas, decidida pelo PO
      // (6ª rodada): Número em cima à esquerda, Versão em cima à direita,
      // Emissão embaixo à esquerda, Validade embaixo à direita.
      { rotulo: 'Número', valor: documento.numero },
      { rotulo: 'Versão', valor: documento.versao },
      { rotulo: 'Emissão', valor: documento.emissao },
      { rotulo: 'Validade', valor: documento.validade },
    ],
  };
}

/**
 * Adapta o CompanyTheme da Brand Layer para o objeto plano que o documento
 * consome.
 *
 * O CompanyTheme tem forma própria e NÃO é a forma do documento:
 *   logo: { referencia }        · companyName  (nome fantasia)
 *   legalName (razão social)    · cnpj         · address
 *   contacts: [{ tipo, valor }] — 'email' | 'telefone' | 'site' | 'whatsapp'
 *
 * Este adaptador existe exatamente para que essa diferença fique num lugar
 * só. Ler `marca.razaoSocial` direto (nome que a Brand Layer não usa)
 * produziria um rodapé silenciosamente vazio — o campo simplesmente não
 * apareceria, sem erro nenhum, e o defeito só seria visto no PDF impresso.
 *
 * A forma plana também é aceita, para os testes e para um snapshot já
 * normalizado de emissão anterior (a reexportação recebe o view-model
 * pronto, não o CompanyTheme).
 */
function contato(marca, tipo) {
  const lista = Array.isArray(marca?.contacts) ? marca.contacts : [];
  const achado = lista.find((c) => c && c.tipo === tipo);
  return texto(achado?.valor);
}

/**
 * ENDEREÇO EM DUAS FORMAS, a partir do MESMO dado estruturado.
 *
 * `organization_settings.address` é um JSON com logradouro, complemento,
 * bairro, cidade, uf e cep. O documento nunca precisou do endereço completo:
 * o PO pediu (15/08, 3ª rodada) que o rodapé mostre apenas bairro e
 * cidade/UF — "Jardim Irajá - Ribeirão Preto/SP".
 *
 * A redução é feita a partir dos CAMPOS, não por corte da string pronta.
 * Recortar texto formatado é o tipo de solução que funciona até alguém
 * cadastrar um endereço com outra pontuação; ler `bairro` e `cidade` não
 * tem esse problema. Quando o endereço vier como string única (cadastro
 * antigo), o resumido simplesmente repete a string — nada é inventado.
 */
function projetarEndereco(valor) {
  if (!valor) return { completo: '', resumido: '' };
  if (typeof valor === 'string') {
    const t = texto(valor);
    return { completo: t, resumido: t };
  }
  const logradouro = juntar([texto(valor.logradouro), texto(valor.complemento)], ', ');
  const cidadeUf = [texto(valor.cidade), texto(valor.uf)].filter(Boolean).join('/');
  const cep = texto(valor.cep);
  return {
    completo: juntar([logradouro, texto(valor.bairro), cep ? `CEP ${cep}` : '', cidadeUf], ' — '),
    resumido: [texto(valor.bairro), cidadeUf].filter(Boolean).join(' - '),
  };
}

/**
 * Provedores públicos: um endereço nesses domínios é conta pessoal ou
 * administrativa, não canal institucional. A §12 pede o canal
 * institucional no rodapé, então quando a organização tem mais de um
 * e-mail o documento escolhe o de domínio próprio.
 */
const PROVEDORES_PUBLICOS = /@(gmail|hotmail|outlook|live|yahoo|bol|uol|terra|icloud)\./i;

function emailInstitucional(marca) {
  const candidatos = [];
  for (const c of (marca.contacts || [])) {
    if (String(c?.tipo || '').toLowerCase() === 'email' && texto(c.valor)) candidatos.push(texto(c.valor));
  }
  if (texto(marca.email)) candidatos.push(texto(marca.email));
  if (!candidatos.length) return '';
  return candidatos.find((e) => !PROVEDORES_PUBLICOS.test(e)) || candidatos[0];
}

function projetarMarca(marca = {}) {
  const logo = typeof marca.logo === 'string' ? marca.logo : texto(marca.logo?.referencia);
  const logoDocx = texto(marca.logoDocx?.referencia) || logo;

  const email = emailInstitucional(marca);
  const telefone = telefoneBr(contato(marca, 'telefone') || marca.telefone);
  const site = contato(marca, 'site') || texto(marca.site);
  const instagram = contato(marca, 'instagram') || texto(marca.instagram);
  const endereco = projetarEndereco(marca.address ?? marca.endereco);
  // O cadastro guarda o domínio; o documento imprime o endereço como o
  // cliente o digitaria. Prefixar aqui, e não no cadastro, mantém o dado
  // limpo para quem o consome de outra forma (link, integração).
  const siteExibicao = site && !/^(www\.|https?:)/i.test(site) ? `www.${site}` : site;

  return {
    logo,
    logoDocx,
    nomeFantasia: texto(marca.companyName) || texto(marca.nomeFantasia),
    razaoSocial: texto(marca.legalName) || texto(marca.razaoSocial),
    cnpj: texto(marca.cnpj),
    endereco: endereco.completo,
    enderecoResumido: endereco.resumido,
    email,
    telefone,
    site,
    siteExibicao,
    instagram,
    /**
     * CANAIS INSTITUCIONAIS DO DOCUMENTO, na ordem em que ele os imprime e
     * já com o TIPO de cada um (decisão do PO, 6ª rodada): site, e-mail e
     * WhatsApp.
     *
     * O tipo não é enfeite — é o que diz a cada porta qual pictograma
     * desenhar ao lado da linha. Sem ele, os três renderizadores teriam de
     * adivinhar pelo formato do texto, e a primeira exceção (um e-mail sem
     * arroba, um telefone internacional) quebraria a leitura em silêncio.
     *
     * O perfil social continua cadastrado e disponível em `marca.instagram`,
     * mas saiu da lista impressa por decisão do PO — mesmo tratamento que o
     * site teve por duas rodadas.
     */
    canais: [
      { tipo: 'site', texto: siteExibicao },
      { tipo: 'email', texto: email },
      { tipo: 'whatsapp', texto: telefone },
    ].filter((c) => c.texto),
    canal: juntar([siteExibicao, email, telefone], ' · '),
  };
}

/* ─────────────────────────── Construtor ───────────────────────────── */

/**
 * @param {object} entrada
 * @param {string} entrada.modalidade      MODALIDADE.COMPLETA | MODALIDADE.SIMPLIFICADA
 * @param {boolean} [entrada.emBranco]     emissão em branco (§13)
 * @param {object} [entrada.proposta]      registro cru de `propostas`
 * @param {Array}  [entrada.itens]         `proposta_itens`
 * @param {Array|null} [entrada.cenarios]  opções já resolvidas (nunca resolvidas aqui)
 * @param {object} entrada.marca           CompanyTheme documental já resolvido
 * @param {Array}  [entrada.assinantes]    assinantes institucionais
 * @param {Array}  [entrada.revisoes]      histórico de revisões
 * @param {Date}   [entrada.agora]         instante da geração (injetável)
 */
export function construirViewModelPremium(entrada = {}) {
  const {
    modalidade,
    emBranco = false,
    proposta: propostaEntrada,
    itens = [],
    cenarios: opcoes = null,
    marca: marcaEntrada = {},
    assinantes = [],
    revisoes = [],
    agora = new Date(),
  } = entrada;

  if (!modalidadeValida(modalidade)) {
    throw new Error(`[documentos-premium] modalidade inválida: ${String(modalidade)}`);
  }
  if (!emBranco && !propostaEntrada) {
    throw new Error('[documentos-premium] emissão real exige o registro da proposta; use emBranco: true para o documento em branco.');
  }

  const proposta = propostaEntrada || {};
  const marca = projetarMarca(marcaEntrada);
  const dataGeracao = data(agora);

  const cenarios = emBranco
    ? { modo: 'unico', itens: [], escolhido: null, aviso: null }
    : projetarCenarios(opcoes, proposta);

  const { equipe, servicos } = classificarItens(itens);
  const investimento = emBranco
    ? { rotulo: 'Valor mensal', valor: '', valorNumero: null, detalhe: TEXTOS.reajuste(marca), total: '' }
    : projetarInvestimento(proposta, cenarios, marca);

  const emissao = data(proposta.data_emissao);

  const documento = {
    titulo: TITULO_DOCUMENTO,
    numero: texto(proposta.numero_proposta),
    versao: versaoProposta(proposta.versao),
    emissao,
    /**
     * VALIDADE = EMISSÃO + 10 DIAS CORRIDOS (decisão do PO, 15/08, 6ª
     * rodada). É regra documental, calculada aqui e não lida do registro.
     *
     * O campo `propostas.validade` continua existindo e é preservado abaixo
     * em `validadeRegistro`: ele é o dado do domínio, e quem decide sobre
     * expiração da proposta continua sendo ele. Se os dois divergirem, é
     * porque o registro foi gravado com outra regra — e a divergência fica
     * visível no view-model em vez de escondida.
     */
    validade: dataMaisDias(proposta.data_emissao, VALIDADE_DIAS) || data(proposta.validade),
    validadeRegistro: data(proposta.validade),
    dataGeracao,
  };

  const vm = {
    versao: VERSAO_VIEW_MODEL,
    modalidade,
    emBranco: !!emBranco,

    documento,

    /**
     * Cabeçalho documental resolvido AQUI, não no renderizador: é o mesmo
     * princípio de todo o resto do view-model (§4). Categoria, código,
     * chips e situação são dado editorial, e as duas portas — HTML e DOCX —
     * consomem exatamente os mesmos valores, sem recalcular nada.
     */
    cabecalho: projetarCabecalho(marca, modalidade, documento),

    marca,

    apresentacao: { paragrafos: TEXTOS.apresentacao(marca) },
    partes: { campos: camposPartes(proposta) },
    objetivo: { texto: texto(proposta.objetivo_atendimento || proposta.objetivo) },
    contexto: {
      itens: String(proposta.contexto_necessidades || '')
        .split(/\r?\n/)
        .map((l) => texto(l))
        .filter(Boolean),
    },
    // Bloco de estrutura MISTA (7ª rodada, 16/08/2026): parágrafos →
    // lista de atividades → parágrafo de fechamento. As três coleções
    // viajam separadas até as portas justamente para que cada uma componha
    // o tipo de unidade correto, sem marcação embutida em string.
    solucao: {
      paragrafos: TEXTOS.solucao(marca),
      itens: TEXTOS.solucaoItens(marca),
      fechamento: TEXTOS.solucaoFechamento(marca),
    },

    cenarios: {
      modo: cenarios.modo,
      itens: cenarios.itens,
      escolhido: cenarios.escolhido ? cenarios.escolhido.id : null,
      aviso: cenarios.aviso,
    },
    comparativo: projetarComparativo(cenarios, modalidade),

    servicos: { itens: servicos.map((s) => s.descricao) },
    equipe: { itens: equipe.map((e) => e.descricao) },
    cobertura: { paragrafos: TEXTOS.cobertura(marca) },

    investimento,
    memoria: emBranco ? { colunas: [], linhas: [], total: '' } : projetarMemoria(proposta, itens),

    condicoes: { campos: camposCondicoes(proposta, cenarios) },

    aceite: projetarAceite(proposta, modalidade),
    validacao: projetarValidacao(assinantes),

    revisoes: {
      colunas: [
        { chave: 'versao', rotulo: 'Versão' },
        { chave: 'data', rotulo: 'Data' },
        { chave: 'motivo', rotulo: 'Motivo' },
      ],
      linhas: (revisoes || []).map((r) => ({
        versao: versaoProposta(r.versao),
        data: data(r.data),
        motivo: texto(r.motivo),
      })),
    },

    rodape: projetarRodape(marca, proposta, dataGeracao),

    /**
     * Fotografias congeladas da emissão. Guardadas no view-model porque é
     * ele que é persistido: a reexportação pela Central reconstrói o mesmo
     * documento sem reconsultar o domínio nem a organização.
     */
    snapshots: {
      comercial: opcoes ? { opcoes } : null,
      branding: marca,
      assinantes: (assinantes || []).map((a) => ({ ...a })),
    },
  };

  return vm;
}
