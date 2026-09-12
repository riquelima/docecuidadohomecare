/**
 * documentos-premium/blocos.js — SDP-PO-014.
 *
 * CATÁLOGO CANÔNICO DOS BLOCOS DOCUMENTAIS. Este arquivo é a fonte única
 * exigida pela §4 do comando do PO para: modalidade, conteúdo, ORDEM dos
 * blocos e REGRAS DE OCULTAÇÃO. Preview, impressão, PDF, DOCX, o paginador,
 * o manifesto publicado no `sdp_templates` e os testes leem daqui — não
 * existe uma segunda lista em lugar nenhum.
 *
 * O QUE ISTO SUBSTITUI (e por quê):
 *
 *   O pipeline legado decidia composição por TÍTULO LITERAL DE SEÇÃO. A
 *   modalidade Simplificada removia seções comparando `titulo === 'Sobre a
 *   Prestadora de Serviços'`; a composição multicenário localizava onde
 *   inserir cartões procurando a string 'Comparativo dos Cenários'; as
 *   migrations 190→201 renomearam essas mesmas seções. Ou seja: renomear um
 *   título — ato puramente editorial — silenciosamente desligava regra de
 *   negócio. Aqui título é DADO (`titulo`), identidade é CHAVE (`id`), e
 *   nenhuma regra jamais compara texto visível.
 *
 * CONTRATO DE UM BLOCO:
 *   id            chave estável, nunca exibida, nunca traduzida
 *   titulo        texto editorial exibido (pode mudar sem efeito colateral)
 *   numerado      participa da numeração em círculo dourado
 *   modalidades   em quais modalidades o bloco existe
 *   requer        chaves do view-model que precisam ter conteúdo; sem elas o
 *                 bloco é OMITIDO (§13: nada de seção vazia, quadro quebrado
 *                 ou dado fictício silencioso)
 *   emBranco      comportamento na emissão em branco:
 *                   'omitir'  — some (bloco 100% dependente de dado)
 *                   'linhas'  — mantém rótulos com linha de preenchimento
 *                   'estatico'— conteúdo institucional fixo, sai igual
 *   quebravel     se o paginador pode dividir o bloco entre páginas
 *   coeso         se o bloco precisa ficar junto do seguinte (título+conteúdo)
 */

export const MODALIDADE = Object.freeze({
  COMPLETA: 'completa-premium',
  SIMPLIFICADA: 'simplificada-premium',
});

export const CODIGO_TEMPLATE = Object.freeze({
  [MODALIDADE.COMPLETA]: 'proposta-completa-premium',
  [MODALIDADE.SIMPLIFICADA]: 'proposta-simplificada-premium',
});

export const NOME_TEMPLATE = Object.freeze({
  [MODALIDADE.COMPLETA]: 'Proposta Comercial Completa (Premium)',
  [MODALIDADE.SIMPLIFICADA]: 'Proposta Comercial Simplificada (Premium)',
});

/** Título documental exato — §7. Não é derivado de nome fantasia nem de marca. */
export const TITULO_DOCUMENTO = 'Proposta Comercial de Assistência Domiciliar';

const AMBAS = [MODALIDADE.COMPLETA, MODALIDADE.SIMPLIFICADA];
const SO_COMPLETA = [MODALIDADE.COMPLETA];

/**
 * ORDEM CANÔNICA. A ordem do array É a ordem do documento, nos quatro
 * destinos. Nenhum renderer reordena, nenhum consumidor injeta bloco fora
 * desta lista.
 */
export const BLOCOS = Object.freeze([
  {
    id: 'apresentacao',
    titulo: 'Apresentação',
    numerado: true,
    modalidades: SO_COMPLETA,
    requer: ['apresentacao.paragrafos'],
    emBranco: 'estatico',
    quebravel: true,
    coeso: true,
  },
  {
    /**
     * O bloco "Identificação da Proposta" foi RETIRADO por decisão do PO
     * (15/08, 6ª rodada): número, emissão, versão e validade migraram para
     * os chips do cabeçalho, onde já apareciam em toda página. Mantê-lo era
     * imprimir a mesma informação duas vezes na primeira folha.
     *
     * Ele carregava, na Simplificada, as partes do atendimento — sem o bloco
     * abaixo, aquela modalidade não dizia para quem o documento era. Por
     * isso "Cliente, Responsável e Paciente" passou a valer para AMBAS as
     * modalidades: a informação não pode depender de qual bloco sobrou.
     */
    id: 'partes',
    titulo: 'Cliente, Responsável e Paciente',
    numerado: true,
    modalidades: AMBAS,
    requer: ['partes.campos'],
    emBranco: 'linhas',
    quebravel: false,
    coeso: true,
  },
  {
    id: 'objetivo',
    titulo: 'Objetivo do Atendimento',
    numerado: true,
    modalidades: SO_COMPLETA,
    requer: ['objetivo.texto'],
    emBranco: 'omitir',
    quebravel: true,
    coeso: true,
  },
  {
    id: 'contexto',
    titulo: 'Contexto e Necessidades',
    numerado: true,
    modalidades: SO_COMPLETA,
    requer: ['contexto.itens'],
    emBranco: 'omitir',
    quebravel: true,
    coeso: true,
  },
  {
    id: 'solucao',
    titulo: 'Solução Proposta',
    numerado: true,
    modalidades: SO_COMPLETA,
    requer: ['solucao.paragrafos'],
    emBranco: 'estatico',
    quebravel: true,
    coeso: true,
  },
  {
    id: 'cenarios',
    titulo: 'Cenários Propostos',
    numerado: true,
    modalidades: AMBAS,
    requer: ['cenarios.itens'],
    emBranco: 'omitir',
    quebravel: true,
    coeso: true,
  },
  {
    id: 'comparativo',
    titulo: 'Comparativo dos Cenários',
    numerado: true,
    modalidades: AMBAS,
    requer: ['comparativo.linhas'],
    emBranco: 'omitir',
    quebravel: true,
    coeso: true,
  },
  {
    id: 'servicos',
    titulo: 'Serviços Incluídos',
    numerado: true,
    modalidades: SO_COMPLETA,
    requer: ['servicos.itens'],
    emBranco: 'omitir',
    quebravel: true,
    coeso: true,
  },
  {
    id: 'equipe',
    titulo: 'Equipe Assistencial',
    numerado: true,
    modalidades: SO_COMPLETA,
    requer: ['equipe.itens'],
    emBranco: 'omitir',
    quebravel: true,
    coeso: true,
  },
  {
    id: 'cobertura',
    titulo: 'Cobertura e Continuidade',
    numerado: true,
    modalidades: SO_COMPLETA,
    requer: ['cobertura.paragrafos'],
    emBranco: 'estatico',
    quebravel: true,
    coeso: true,
  },
  {
    id: 'investimento',
    // 'Investimento' → 'Valores' (PO, 16/08/2026): o bloco lista preço, não
    // retorno de investimento; o nome anterior era eufemismo comercial.
    titulo: 'Valores',
    numerado: true,
    modalidades: AMBAS,
    requer: ['investimento.valor'],
    emBranco: 'linhas',
    quebravel: false,
    coeso: true,
  },
  {
    id: 'memoria',
    titulo: 'Memória de Cálculo',
    numerado: true,
    modalidades: SO_COMPLETA,
    requer: ['memoria.linhas'],
    emBranco: 'omitir',
    quebravel: true,
    coeso: true,
  },
  {
    id: 'condicoes',
    titulo: 'Condições Comerciais',
    numerado: true,
    modalidades: AMBAS,
    requer: ['condicoes.campos'],
    emBranco: 'linhas',
    quebravel: false,
    coeso: true,
  },
  /**
   * BLOCO 'validade' RETIRADO — PO, 16/08/2026 (8ª rodada).
   *
   * Ele carregava duas frases e nenhuma precisava de um bloco próprio:
   *   · a validade da proposta já aparece no chip "Validade" do cabeçalho,
   *     em TODA página, desde a 6ª rodada — repetir aqui era a mesma
   *     duplicação que aposentou o bloco "Identificação da Proposta";
   *   · o reajuste virou a nota logo abaixo do cartão de Valores (ver
   *     `TEXTOS.reajuste` e `projetarInvestimento`), onde o leitor faz a
   *     pergunta que a frase responde.
   *
   * O campo `vm.validade` deixou de ser projetado. Snapshots antigos que o
   * carregam continuam válidos: sem bloco no catálogo, o campo simplesmente
   * não é composto — nenhuma porta o alcança.
   */
  {
    id: 'aceite',
    titulo: 'Aceite do Cliente',
    numerado: true,
    modalidades: AMBAS,
    requer: [],
    emBranco: 'linhas',
    quebravel: false,
    coeso: true,
  },
  {
    id: 'validacao',
    // 'Validação Institucional' → 'Assinaturas Institucionais' (PO,
    // 16/08/2026): o bloco É o par de assinaturas da empresa; o título
    // antigo descrevia um ato abstrato, não o que está na folha.
    titulo: 'Assinaturas Institucionais',
    numerado: true,
    modalidades: AMBAS,
    requer: ['validacao.assinantes'],
    emBranco: 'estatico',
    quebravel: false,
    coeso: true,
  },
  {
    id: 'revisoes',
    titulo: 'Histórico de Revisões',
    numerado: true,
    modalidades: SO_COMPLETA,
    requer: ['revisoes.linhas'],
    emBranco: 'omitir',
    quebravel: true,
    coeso: true,
  },
]);

const PORID = new Map(BLOCOS.map((b) => [b.id, b]));

export function bloco(id) {
  const b = PORID.get(id);
  if (!b) throw new Error(`[documentos-premium/blocos] bloco desconhecido: ${id}`);
  return b;
}

export function modalidadeValida(m) {
  return m === MODALIDADE.COMPLETA || m === MODALIDADE.SIMPLIFICADA;
}

export function blocosDaModalidade(modalidade) {
  if (!modalidadeValida(modalidade)) {
    throw new Error(`[documentos-premium/blocos] modalidade inválida: ${String(modalidade)}`);
  }
  return BLOCOS.filter((b) => b.modalidades.includes(modalidade));
}

/** Leitura de caminho pontuado no view-model, sem lançar. */
function valorEm(objeto, caminho) {
  return caminho.split('.').reduce((atual, chave) => (atual == null ? undefined : atual[chave]), objeto);
}

/**
 * Um requisito é satisfeito quando o valor existe E não é vazio.
 * Array vazio, string em branco, `null` e `undefined` são todos "sem dado" —
 * a distinção entre eles nunca deve virar diferença visual no documento.
 */
export function requisitoSatisfeito(vm, caminho) {
  const v = valorEm(vm, caminho);
  if (v == null) return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'string') return v.trim().length > 0;
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'object') return Object.keys(v).length > 0;
  return Boolean(v);
}

/**
 * DECISÃO ÚNICA DE OCULTAÇÃO (§13). Devolve, na ordem canônica, os blocos
 * que de fato entram no documento, já resolvidos quanto ao modo de emissão.
 * Retorna `{ bloco, modo }` onde modo ∈ 'normal' | 'linhas' | 'estatico'.
 */
export function blocosVisiveis(vm) {
  const { modalidade, emBranco } = vm;
  const saida = [];
  for (const b of blocosDaModalidade(modalidade)) {
    if (emBranco) {
      if (b.emBranco === 'omitir') continue;
      saida.push({ bloco: b, modo: b.emBranco === 'linhas' ? 'linhas' : 'estatico' });
      continue;
    }
    const satisfeito = b.requer.every((caminho) => requisitoSatisfeito(vm, caminho));
    if (!satisfeito) continue;
    saida.push({ bloco: b, modo: 'normal' });
  }
  return saida;
}

/**
 * Numeração dos círculos dourados: sequencial sobre os blocos EFETIVAMENTE
 * visíveis. Calculada uma vez e carregada no plano, para que HTML e DOCX
 * exibam exatamente o mesmo número — numerar em cada renderer foi como o
 * pipeline legado passou a divergir entre Preview e Word.
 */
export function planoDeBlocos(vm) {
  let n = 0;
  return blocosVisiveis(vm).map(({ bloco: b, modo }) => {
    const numero = b.numerado ? ++n : null;
    return { id: b.id, titulo: b.titulo, numero, modo, quebravel: b.quebravel, coeso: b.coeso };
  });
}

export { VERSAO_CATALOGO } from './versoes.js';
