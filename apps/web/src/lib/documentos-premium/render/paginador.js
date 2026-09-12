/**
 * documentos-premium/render/paginador.js — SDP-PO-014.
 *
 * DECIDE A PAGINAÇÃO UMA ÚNICA VEZ, para os três destinos que compartilham
 * HTML. Recebe as unidades e as alturas medidas; devolve páginas
 * materializadas. Depois disto, Preview, impressão e PDF apenas apresentam o
 * mesmo resultado — nenhum deles corta nada por conta própria.
 *
 * REGRAS EDITORIAIS IMPLEMENTADAS (todas exigidas pelo comando do PO):
 *
 *   R1 — Nenhum título de seção fica sozinho no pé da página. Um título só
 *        entra numa página junto de pelo menos `alturaMinimaAposTitulo` de
 *        conteúdo do próprio bloco.
 *   R2 — Assinaturas nunca ocupam uma página isolada (§9, §16). A página que
 *        contém Aceite/Validação Institucional precisa conter também
 *        conteúdo não-assinatura; se não contiver, o balanceamento puxa
 *        conteúdo da página anterior.
 *   R3 — A última página não pode ficar quase vazia. Abaixo da ocupação
 *        mínima, o balanceamento puxa unidades da página anterior até que a
 *        última página tenha corpo — o que elimina a "página órfã com uma
 *        faixa".
 *   R4 — Nenhuma página vazia é emitida, em nenhuma circunstância.
 *   R5 — Tabelas e listas longas quebram por fatias que já vêm com cabeçalho
 *        próprio (decidido em `unidades.js`), então uma quebra nunca produz
 *        cabeçalho órfão nem continuação sem cabeçalho.
 *
 * O paginador é PURO: recebe alturas, não mede nada. Medir é papel de
 * `medidor.js`, que precisa de DOM. Essa separação é o que permite testar
 * as cinco regras acima sem navegador.
 */
import { PAGINA, ESPACO, QUEBRA } from '../tokens.js';

/**
 * @param {Array} unidades  saída de `construirUnidades`
 * @param {object} medidas
 * @param {number[]} medidas.unidades  altura em mm de cada unidade (mesma ordem)
 * @param {number} medidas.titulo      altura em mm do título de bloco
 * @param {number} [medidas.alturaCorpo] altura útil do corpo (padrão: token)
 * @returns {{paginas: Array<Array>, diagnostico: object}}
 */
export function paginar(unidades, medidas) {
  const alturas = medidas?.unidades || [];
  const alturaTitulo = medidas?.titulo ?? 6;
  const alturaCorpo = medidas?.alturaCorpo ?? PAGINA.area.corpo;

  if (unidades.length !== alturas.length) {
    throw new Error(`[documentos-premium/paginador] ${unidades.length} unidades para ${alturas.length} alturas medidas.`);
  }
  if (!unidades.length) return { paginas: [], diagnostico: { motivo: 'sem-unidades' } };

  const custo = (indice) => alturas[indice] || 0;

  /** Altura ocupada por um conjunto de índices, com títulos e respiros. */
  function alturaDe(indices) {
    if (!indices.length) return 0;
    let total = 0;
    let grupos = 0;
    let blocoAtual = null;
    for (const i of indices) {
      const un = unidades[i];
      if (un.blocoId !== blocoAtual) {
        grupos += 1;
        blocoAtual = un.blocoId;
        total += alturaTitulo + ESPACO.aposTituloSecao;
      }
      total += custo(i);
    }
    return total + ESPACO.entreSecoes * Math.max(0, grupos - 1);
  }

  const limite = alturaCorpo + QUEBRA.toleranciaMm;

  /* ─────────── Empacotamento guloso com R1 ─────────── */
  const paginas = [];
  let atual = [];

  for (let i = 0; i < unidades.length; i += 1) {
    const tentativa = [...atual, i];
    if (alturaDe(tentativa) <= limite) {
      atual = tentativa;
      continue;
    }
    // Não coube. Fecha a página atual (se tiver algo) e recomeça com esta
    // unidade. Uma unidade maior que a página inteira ocupa a sua própria
    // página — é o único caso em que o transbordo é aceito, e ele é
    // registrado no diagnóstico em vez de ser escondido.
    if (atual.length) paginas.push(atual);
    atual = [i];
  }
  if (atual.length) paginas.push(atual);

  /* ─────────── R1: abertura de bloco órfã no pé da página ─────────── */
  // Uma unidade que ABRE um bloco e fecha a página, enquanto o resto do
  // bloco começa na página seguinte, produz a faixa órfã: o leitor vê
  // título (e às vezes um aviso) sem o conteúdo a que eles se referem.
  //
  // Duas condições disparam a mudança, e ambas importam:
  //   · a unidade tem pouco corpo — abaixo do mínimo absoluto, OU o bloco
  //     realmente continua na página seguinte e a unidade é pequena o
  //     bastante para não desperdiçar a página ao ser movida;
  //   · a página seguinte absorve a unidade sem transbordar.
  // Sem a segunda condição, mover só empurraria o problema adiante.
  const limiteAberturaOrfa = alturaCorpo * QUEBRA.fracaoMaximaAberturaOrfa;

  for (let p = 0; p < paginas.length - 1; p += 1) {
    const pagina = paginas[p];
    if (pagina.length < 2) continue;
    const ultimo = pagina[pagina.length - 1];
    const un = unidades[ultimo];
    if (un.indiceNoBloco !== 0) continue;

    const proxima = paginas[p + 1];
    const blocoContinua = proxima.length > 0 && unidades[proxima[0]].blocoId === un.blocoId;
    const pequenaDemais = custo(ultimo) < QUEBRA.alturaMinimaAposTitulo;
    const aberturaOrfa = blocoContinua && custo(ultimo) < limiteAberturaOrfa;
    if (!pequenaDemais && !aberturaOrfa) continue;

    const destino = [ultimo, ...proxima];
    if (alturaDe(destino) <= limite) {
      pagina.pop();
      paginas[p + 1] = destino;
    }
  }

  /* ─────────── R2 + R3: balanceamento da última página ─────────── */
  const diagnostico = { balanceamentos: [], transbordos: [] };

  function soAssinaturas(pagina) {
    return pagina.length > 0 && pagina.every((i) => unidades[i].assinatura);
  }

  function ocupacao(pagina) {
    return alturaCorpo > 0 ? alturaDe(pagina) / alturaCorpo : 1;
  }

  /**
   * Puxa unidades do fim da página anterior para o início da última, uma a
   * uma, enquanto couber e enquanto a página anterior não ficar vazia.
   */
  function puxarDaAnterior(indiceUltima, condicaoParar) {
    let movidas = 0;
    while (indiceUltima > 0) {
      const anterior = paginas[indiceUltima - 1];
      const ultima = paginas[indiceUltima];
      if (anterior.length <= 1) break;              // R4: nunca esvaziar uma página
      const candidata = anterior[anterior.length - 1];
      const destino = [candidata, ...ultima];
      if (alturaDe(destino) > limite) break;
      anterior.pop();
      paginas[indiceUltima] = destino;
      movidas += 1;
      if (condicaoParar()) break;
    }
    return movidas;
  }

  if (paginas.length >= 2) {
    const ultimaIdx = paginas.length - 1;

    if (soAssinaturas(paginas[ultimaIdx])) {
      const n = puxarDaAnterior(ultimaIdx, () => !soAssinaturas(paginas[ultimaIdx]));
      diagnostico.balanceamentos.push({ regra: 'R2-assinatura-isolada', unidadesMovidas: n });
    }

    if (ocupacao(paginas[ultimaIdx]) < QUEBRA.ocupacaoMinimaUltimaPagina) {
      const n = puxarDaAnterior(ultimaIdx, () => ocupacao(paginas[ultimaIdx]) >= QUEBRA.ocupacaoMinimaUltimaPagina);
      diagnostico.balanceamentos.push({ regra: 'R3-ultima-pagina-vazia', unidadesMovidas: n });
    }
  }

  /* ─────────── R4: nenhuma página vazia sai daqui ─────────── */
  const finais = paginas.filter((p) => p.length > 0);

  finais.forEach((pagina, indice) => {
    const altura = alturaDe(pagina);
    if (altura > limite) {
      diagnostico.transbordos.push({ pagina: indice + 1, alturaMm: Number(altura.toFixed(2)), limiteMm: Number(limite.toFixed(2)) });
    }
  });

  diagnostico.totalPaginas = finais.length;
  diagnostico.ocupacao = finais.map((p) => Number(ocupacao(p).toFixed(3)));

  return {
    paginas: finais.map((indices) => indices.map((i) => unidades[i])),
    diagnostico,
  };
}

/**
 * Agrupa as unidades de uma página por bloco consecutivo. É aqui que se
 * decide se a seção exibe o título normal ou o título de continuação — e
 * por isso "(continuação)" só aparece quando a quebra realmente aconteceu.
 */
export function agruparPagina(unidadesDaPagina) {
  const grupos = [];
  for (const un of unidadesDaPagina) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.blocoId === un.blocoId) {
      ultimo.unidades.push(un);
      continue;
    }
    grupos.push({
      blocoId: un.blocoId,
      titulo: un.titulo,
      numero: un.numero,
      continuacao: un.indiceNoBloco > 0,
      unidades: [un],
    });
  }
  return grupos;
}
