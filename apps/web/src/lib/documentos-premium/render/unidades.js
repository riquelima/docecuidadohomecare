/**
 * documentos-premium/render/unidades.js — SDP-PO-014.
 *
 * Converte o view-model nas UNIDADES DE PAGINAÇÃO do documento: pedaços de
 * conteúdo atômicos que o paginador empacota em páginas. É a única camada
 * que escreve marcação HTML do corpo do documento.
 *
 * POR QUE "UNIDADES" E NÃO "HTML CORRIDO":
 *
 *   O pipeline legado gerava um HTML contínuo e delegava o corte ao motor:
 *   ao navegador via `break-inside` (impressão) e a um algoritmo de fatiar
 *   bitmap por altura (PDF). Dois algoritmos diferentes cortando o mesmo
 *   documento produzem páginas diferentes — daí faixas órfãs, títulos
 *   sozinhos no pé da página, assinatura isolada e páginas quase vazias, que
 *   é a lista exata de defeitos do comando do PO.
 *
 *   Aqui o corte é decidido UMA vez, sobre unidades cuja indivisibilidade é
 *   declarada, e o resultado (páginas materializadas) é o mesmo objeto para
 *   Preview, impressão e PDF. Não sobrou decisão para o motor tomar.
 *
 * UMA UNIDADE NÃO CARREGA SEU TÍTULO. O título é decidido na montagem da
 * página (`html.js`), porque só lá se sabe se a unidade abre uma página — e
 * portanto se precisa repetir o título marcado como "(continuação)". Gerar o
 * título junto do conteúdo faria o rótulo "(continuação)" aparecer mesmo
 * quando o balanceamento reunisse as duas partes na mesma página.
 */
import { planoDeBlocos } from '../blocos.js';
import { QUEBRA, ASSINATURA } from '../tokens.js';

const AMP = /&/g;
const LT = /</g;
const GT = />/g;
const ASPA = /"/g;

/** Escape HTML. Todo texto do view-model passa por aqui, sem exceção. */
export function esc(valor) {
  if (valor == null) return '';
  return String(valor).replace(AMP, '&amp;').replace(LT, '&lt;').replace(GT, '&gt;').replace(ASPA, '&quot;');
}

/* ─────────────────────────── Primitivas ──────────────────────────── */

function campoHtml(c, modoLinhas) {
  const vazio = !c.valor;
  const valor = vazio && modoLinhas
    ? '<span class="pp-campo-valor pp-campo-valor--vazio"></span>'
    : `<span class="pp-campo-valor">${esc(c.valor)}</span>`;
  return `<div class="pp-campo"><span class="pp-campo-rotulo">${esc(c.rotulo)}</span>${valor}</div>`;
}

function gradeHtml(campos, colunas, modoLinhas) {
  const corpo = campos.map((c) => campoHtml(c, modoLinhas)).join('');
  return `<div class="pp-cartao"><div class="pp-grade pp-grade--${colunas}">${corpo}</div></div>`;
}

function paragrafoHtml(txt) {
  return `<p class="pp-paragrafo">${esc(txt)}</p>`;
}

/**
 * `continua` = esta fatia NÃO é a última da lista. O `<ul>` então não leva a
 * margem de fim de bloco: uma lista de 10 itens é fatiada em 6 + 4 para poder
 * quebrar entre páginas, e sem isto as duas fatias abriam um respiro visível
 * no meio da lista quando caíam na MESMA página — a lista parecia dois blocos.
 *
 * É classe declarada, não CSS neutralizando CSS: a margem nunca chega a ser
 * aplicada nas fatias intermediárias.
 */
function listaHtml(itens, continua = false) {
  const classe = continua ? 'pp-lista pp-lista--continua' : 'pp-lista';
  return `<ul class="${classe}">${itens.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
}

function avisoHtml(aviso) {
  if (!aviso) return '';
  return `<div class="pp-aviso"><span class="pp-aviso-titulo">${esc(aviso.titulo)}</span>${esc(aviso.texto)}</div>`;
}

function tabelaHtml(colunas, linhas, rodape) {
  const cabecalho = colunas
    .map((c) => `<th${c.numerico ? ' class="pp-numerico"' : ''}>${esc(c.rotulo)}</th>`)
    .join('');
  const corpo = linhas.map((l) => {
    const celulas = colunas
      .map((c) => `<td${c.numerico ? ' class="pp-numerico"' : ''}>${esc(l[c.chave])}</td>`)
      .join('');
    return `<tr${l.escolhido ? ' data-escolhido="1"' : ''}>${celulas}</tr>`;
  }).join('');
  const pe = rodape
    ? `<tfoot><tr><td colspan="${colunas.length - 1}">${esc(rodape.rotulo)}</td><td class="pp-numerico">${esc(rodape.valor)}</td></tr></tfoot>`
    : '';
  return `<div class="pp-tabela"><table><thead><tr>${cabecalho}</tr></thead><tbody>${corpo}</tbody>${pe}</table></div>`;
}

function cenarioHtml(c) {
  const chip = c.escolhido
    ? '<span class="pp-chip pp-chip--escolhido">Escolhido</span>'
    : '<span class="pp-chip pp-chip--alternativa">Alternativa</span>';
  const detalhes = [
    c.escala ? { rotulo: 'Escala', valor: c.escala } : null,
    c.plantoesMes ? { rotulo: 'Plantões/mês', valor: c.plantoesMes } : null,
    c.equipe.length ? { rotulo: 'Equipe', valor: c.equipe.join(' · ') } : null,
    c.servicos.length ? { rotulo: 'Serviços incluídos', valor: c.servicos.join(' · ') } : null,
  ].filter(Boolean);
  const grade = detalhes.length
    ? `<div class="pp-grade pp-grade--2">${detalhes.map((d) => campoHtml(d, false)).join('')}</div>`
    : '';
  const obs = c.observacoes ? `<p class="pp-nota">${esc(c.observacoes)}</p>` : '';
  // O nome e o selo do cenário ficam DENTRO do cartão, e o cartão é uma
  // unidade indivisível — é assim que "cada cenário deve ser identificável
  // mesmo após uma quebra de página" (§10) deixa de depender de sorte.
  return `<div class="pp-cenario${c.escolhido ? ' pp-cenario--escolhido' : ''}" data-cenario="${esc(c.id)}">`
    + '<div class="pp-cenario-topo">'
    + `<div class="pp-cenario-nome-celula"><span class="pp-cenario-nome">${esc(c.nome)}</span></div>`
    + `<div class="pp-cenario-valor-celula"><span class="pp-cenario-valor">${esc(c.valorMensal)}</span></div>`
    + '</div>'
    + `<div class="pp-cenario-selo">${chip}</div>${grade}${obs}</div>`;
}

/**
 * `imagens` é o mapa `url → {larguraMm, alturaMm}` medido em render/html.js.
 * Sem ele (teste sem DOM) a imagem sai só com a altura do token e a caixa
 * fica a cargo do object-fit — aceitável na tela, nunca no PDF, e é por isso
 * que o caminho real sempre mede.
 */
function assinaturaHtml(a, imagens) {
  const medida = a.imagem ? imagens?.get(a.imagem) : null;
  const dimensao = medida
    ? ` style="width:${medida.larguraMm.toFixed(2)}mm;height:${medida.alturaMm.toFixed(2)}mm"`
    : ` style="height:${ASSINATURA.alturaAtivo}mm"`;
  const ativo = a.imagem
    ? `<img class="pp-assinatura-ativo"${dimensao} src="${esc(medida?.src || a.imagem)}" alt="">`
    : '<div class="pp-assinatura-espaco"></div>';
  return `<div class="pp-assinatura">${ativo}<div class="pp-assinatura-linha"></div>`
    + `<span class="pp-assinatura-nome">${esc(a.nome)}</span>`
    + `<span class="pp-assinatura-cargo">${esc(a.cargo)}</span></div>`;
}

/* ────────────────────────────── Fatias ───────────────────────────── */

function fatiar(lista, tamanhoPrimeiro, tamanhoDemais) {
  const partes = [];
  let i = 0;
  while (i < lista.length) {
    const n = partes.length === 0 ? tamanhoPrimeiro : tamanhoDemais;
    partes.push(lista.slice(i, i + n));
    i += n;
  }
  return partes;
}

const u = (corpo, extras = {}) => ({ corpo, ...extras });

function deParagrafos(paragrafos) {
  return (paragrafos || []).filter(Boolean).map((p) => u(paragrafoHtml(p), { fundivel: true }));
}

function deLista(itens) {
  const lista = (itens || []).filter(Boolean);
  if (!lista.length) return [];
  const fatias = fatiar(lista, 6, 10);
  return fatias.map((g, i) => u(listaHtml(g, i < fatias.length - 1), { fundivel: true }));
}

function deTabela(colunas, linhas, rodape) {
  const dados = linhas || [];
  if (!colunas?.length || !dados.length) return [];
  // O cabeçalho é reemitido em cada fatia — é o que impede a faixa azul
  // órfã no pé da página e a continuação sem cabeçalho na página seguinte.
  const minimo = QUEBRA.linhasMinimasTabela;
  const grupos = fatiar(dados, Math.max(minimo, 8), Math.max(minimo, 12));
  return grupos.map((g, i) => u(tabelaHtml(colunas, g, i === grupos.length - 1 ? rodape : null)));
}

/* ─────────────────────── Construtores por bloco ──────────────────── */

const CONSTRUTORES = {
  apresentacao: (vm) => deParagrafos(vm.apresentacao.paragrafos),
  partes: (vm, item) => [u(gradeHtml(vm.partes.campos, 3, item.modo === 'linhas'))],
  objetivo: (vm) => (vm.objetivo.texto ? [u(paragrafoHtml(vm.objetivo.texto))] : []),
  contexto: (vm) => deLista(vm.contexto.itens),
  // Estrutura mista (7ª rodada): parágrafos → lista → fechamento. `itens` e
  // `fechamento` são lidos com fallback vazio DE PROPÓSITO: documentos
  // emitidos antes desta rodada têm snapshot só com `paragrafos`, e uma
  // reexportação pela Central precisa reproduzir o que foi emitido na época —
  // não enxertar a lista nova num documento histórico.
  solucao: (vm) => [
    ...deParagrafos(vm.solucao.paragrafos),
    ...deLista(vm.solucao.itens || []),
    ...deParagrafos(vm.solucao.fechamento || []),
  ],

  cenarios: (vm) => {
    const cartoes = vm.cenarios.itens.map((c) => cenarioHtml(c));
    if (!cartoes.length) return [];
    const unidades = [];
    if (vm.cenarios.aviso) unidades.push(u(avisoHtml(vm.cenarios.aviso), { fundivel: true }));
    for (const grupo of fatiar(cartoes, 1, 1)) {
      unidades.push(u(`<div class="pp-cenarios">${grupo.join('')}</div>`));
    }
    return unidades;
  },

  comparativo: (vm) => {
    const unidades = deTabela(vm.comparativo.colunas, vm.comparativo.linhas, null);
    if (unidades.length && vm.comparativo.nota) {
      unidades.push(u(avisoHtml(vm.comparativo.nota), { fundivel: true }));
    }
    return unidades;
  },

  servicos: (vm) => deLista(vm.servicos.itens),
  equipe: (vm) => deLista(vm.equipe.itens),
  cobertura: (vm) => deParagrafos(vm.cobertura.paragrafos),

  investimento: (vm) => {
    const inv = vm.investimento;
    const valor = inv.valor
      ? `<span class="pp-investimento-valor">${esc(inv.valor)}</span>`
      : '<span class="pp-investimento-valor pp-estado-vazio">—</span>';
    const detalhe = inv.detalhe ? `<p class="pp-nota">${esc(inv.detalhe)}</p>` : '';
    return [u('<div class="pp-investimento">'
      + `<div class="pp-investimento-celula"><span class="pp-investimento-rotulo">${esc(inv.rotulo)}</span></div>`
      + `<div class="pp-investimento-celula pp-investimento-celula--valor">${valor}</div>`
      + `</div>${detalhe}`)];
  },

  memoria: (vm) => deTabela(
    vm.memoria.colunas,
    vm.memoria.linhas,
    vm.memoria.total ? { rotulo: 'Total', valor: vm.memoria.total } : null,
  ),

  condicoes: (vm, item) => [u(gradeHtml(vm.condicoes.campos, 3, item.modo === 'linhas'))],

  aceite: (vm) => {
    const a = vm.aceite;
    const corpo = `<p class="pp-aceite-declaracao">${esc(a.declaracao)}</p>`
      + `<div class="pp-assinaturas">${assinaturaHtml({ nome: a.nome, cargo: a.papel, imagem: '' })}</div>`
      + `<p class="pp-aceite-data">${esc(a.rotuloData)}: ____ / ____ / ________</p>`;
    return [u(corpo, { assinatura: true })];
  },

  validacao: (vm, item, ctx) => {
    const lista = vm.validacao.assinantes;
    if (!lista.length) return [];
    const bloco = lista.map((a) => assinaturaHtml(a, ctx?.imagens)).join('');
    return [u(`<div class="pp-assinaturas">${bloco}</div>`, { assinatura: true })];
  },

  revisoes: (vm) => deTabela(vm.revisoes.colunas, vm.revisoes.linhas, null),
};

/**
 * Constrói todas as unidades do documento, na ordem canônica do catálogo.
 * Um bloco que não produza nenhuma unidade simplesmente não aparece — é a
 * segunda linha de defesa contra seção vazia, complementar às regras de
 * ocultação declaradas em `blocos.js`.
 */
export function construirUnidades(vm, ctx = {}) {
  const plano = planoDeBlocos(vm);
  const unidades = [];
  for (const item of plano) {
    const construtor = CONSTRUTORES[item.id];
    if (!construtor) throw new Error(`[documentos-premium/render] sem construtor para o bloco ${item.id}`);
    const partes = construtor(vm, item, ctx) || [];
    partes.forEach((parte, indice) => {
      unidades.push({
        blocoId: item.id,
        titulo: item.titulo,
        numero: item.numero,
        corpo: parte.corpo,
        indiceNoBloco: indice,
        assinatura: !!parte.assinatura,
        fundivel: !!parte.fundivel,
      });
    });
  }
  return unidades;
}
