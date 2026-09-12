/**
 * SDP · Placeholder Engine — pipeline Resolver → Formatar → Validar → Renderizar
 * Especificação congelada: 10_PLACEHOLDER_ENGINE.md §3 · Implementado no B5.
 *
 * Cláusulas: SC-ARQ-03/CT-07 (opera sobre NÓS da árvore, nunca sobre HTML —
 * correção do legado `placeholderResolver.js`, que resolve sobre string);
 * SC-FUND-02 (namespace `empresa` só via CompanyTheme — `catalogo.js`);
 * fail-closed (10 §3 Etapa 3); determinismo e pureza (10 §4.1-4.2); segurança
 * de conteúdo — valor resolvido entra como DADO, nunca como marcação (10 §4.3).
 *
 * NUNCA MODIFICA A ÁRVORE ORIGINAL: `renderizar()` sempre reconstrói uma nova
 * árvore (a entrada, produzida imutável pelo B1, já rejeitaria mutação em
 * modo estrito — mas a reconstrução é explícita, não incidental).
 *
 * FRONTEIRA: módulo interno da SDP — consumo externo somente via Document API
 * (SC-ARQ-02 · CT-04). Import direto externo é violação (CT-04).
 */
import { ERR, SdpError, falhar } from '../document-api/error-codes.js';
import { formatarValor } from '../formatting/index.js';
import {
  RE_PLACEHOLDER_OCORRENCIA, ehPlaceholderPuro, extrairCaminhoPuro,
  contemPlaceholder, resolverCaminho, chaveCatalogo,
} from './caminho.js';

export { criarCatalogo, mesclarCatalogos, entradasNamespaceEmpresa, catalogoEmpresa } from './catalogo.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Placeholder Engine',
  camada: 'engine',
  especificacao: '10_PLACEHOLDER_ENGINE.md',
  implementadoEm: 'B5',
  implementado: true,
});

/* ── Campos resolúveis por tipo de nó — fonte: props oficiais de 04 §2 ────── */

/** Props de TEXTO COMPOSTO (texto livre com 0+ placeholders embutidos — sempre formatados como 'texto'). */
const CAMPOS_COMPOSTOS = Object.freeze({
  Section: ['titulo'],
  Paragraph: ['conteudo'],
  Cover: ['titulo', 'subtitulo', 'destinatario', 'data'],
  FieldGroup: ['titulo'],
  Badge: ['texto'],
  Callout: ['titulo', 'conteudo'],
  /*
   * Fase 7 (Campanha DDS Coverage 100%, 2026-07-21) — BUG FIX, mesma classe do
   * fix de `DocFooter.dataGeracao` acima (2026-07-17): MetadataBar/ApprovalBlock
   * são aditivos da DDS v1.1 (Biblioteca Documental Premium) e sua ficha
   * (dds/component-library/index.js §5.1/§5.2) já documenta campos como
   * "texto/placeholder" (ex.: MetadataBar.responsavel/emissao/ultimaRevisao,
   * ApprovalBlock.titulo) — mas nenhum dos dois nós tinha sido registrado
   * aqui, então o Resolver nunca soube que esses campos podiam conter
   * `{{...}}`. Achado real: ao wirear `metadados` pela primeira vez em um
   * template de produção (piloto-proposta-comercial, Fase 4 desta campanha),
   * `{{propostaComercial.numero}}`/`{{propostaComercial.dataEmissao}}` saíam
   * literais no HTML gerado (mesmo sintoma do bug de 2026-07-17). Todos os
   * campos são texto passthrough (formatados como 'texto', mesmo raciocínio
   * do comentário de CAMPO_TIPADO acima — o mapper de contexto já entrega o
   * valor pronto para exibição). `codigo`/`versao`/`categoria`/`classificacao`/
   * `status` não são estritamente "compostos" hoje (não têm exemplo com texto
   * + placeholder misturado), mas registrá-los aqui é seguro e correto: o
   * Resolver só age se `contemPlaceholder()` for verdadeiro — texto literal
   * sem `{{}}` atravessa intocado, exatamente como já ocorre para Section.titulo.
   */
  MetadataBar: ['codigo', 'versao', 'categoria', 'classificacao', 'responsavel', 'emissao', 'ultimaRevisao', 'status'],
  ApprovalBlock: ['titulo'],
});

/**
 * Prop ESCALAR TIPADA — formato vem de `props.tipoDado` (04 §2.5: "tipoDado
 * orienta o Formatting"). `DocFooter: 'dataGeracao'` — BUG FIX (SDP
 * Publishing, 2026-07-17): `dataGeracao` é aditiva desde a v1.2 (SDP
 * Configuration Fase 1, `dds/component-library/index.js`/`platform/
 * smart-layout/index.js`) e já era documentada como "texto/placeholder de
 * data", mas nunca foi registrada aqui — o Resolver simplesmente não sabia
 * que esse campo podia conter `{{...}}`, então ele saía literal, sem nunca
 * passar pela Etapa 1 (10 §3). Sem `tipoDado` próprio no nó (DocFooter não
 * tem essa prop), o valor é tratado como 'texto' (formatação neutra,
 * passthrough) — correto, pois o mapper de contexto já entrega a data
 * pronta para exibição (`toLocaleDateString`), nunca uma data crua ISO.
 * Nenhuma outra prop de DocHeader/DocFooter (`documento`, `variante`,
 * `mostrarSlogan`, `mostrarPaginacao`, `mostrarDadosLegais`) é um
 * placeholder — são constantes de template, propositalmente fora deste mapa.
 */
const CAMPO_TIPADO = Object.freeze({ Field: 'valor', DocFooter: 'dataGeracao' });

/**
 * Props de ARRAY DE DADOS (placeholder de array — 04 §2.4/§2.8).
 * `SignatureBlock.signatarios` acrescentado no B10 (divergência aditiva
 * ADR-006, ver B10_HOMOLOGACAO.md e node-types.js): quem assina um documento
 * varia por instância (reunião/contrato) — mesmo padrão de Table/RevisionHistory,
 * o contexto entrega a lista JÁ PRONTA (inclusive entradas `{ papel: 'empresa' }`,
 * resolvidas por slots depois, na Component Library — 05 §4.1, inalterado).
 */
/*
 * Fase 7 (Campanha DDS Coverage 100%, 2026-07-21): `ApprovalBlock.aprovadores`
 * acrescentado — mesmo padrão de `SignatureBlock.signatarios` (ficha da
 * Component Library já documenta `{ nome: '{{responsavel.nome}}', ...,
 * data: '{{documento.dataAprovacao}}' }` como exemplo oficial), mas o campo
 * nunca tinha sido registrado aqui. Sem esta entrada, tanto o modo 'lista'
 * (placeholder de array inteiro) quanto o modo 'lista-item' (placeholder
 * embutido em nome/papel/data de cada aprovador — mesma mecânica SANEAMENTO
 * B13-R04 já usada por signatarios) nunca eram exercitados para este nó.
 */
const CAMPO_LISTA = Object.freeze({ Table: 'linhas', RevisionHistory: 'entradas', SignatureBlock: 'signatarios', ApprovalBlock: 'aprovadores' });

/** Colunas fixas do RevisionHistory (05 §4.2 — mesma forma usada pela Component Library). */
const COLUNAS_REVISION_HISTORY = Object.freeze([
  { chave: 'versao', tipoDado: 'texto' }, { chave: 'data', tipoDado: 'data' },
  { chave: 'autor', tipoDado: 'texto' }, { chave: 'descricao', tipoDado: 'texto' },
]);

/*
 * FRONTEIRA DELIBERADA DO B5 (registrar, não ajustar silenciosamente — ADR-006):
 * a única forma de "array de placeholders" definida literalmente pela
 * especificação (10 §3 Etapa 1: "arrays {{ns.lista}} para Table/RevisionHistory")
 * é coberta acima. `ListBlock.itens` (itens de lista livre) e o conteúdo RICO
 * de `Callout` (array de nós, não string) NÃO participam desta versão do
 * pipeline — nenhum dos dois é mencionado pelo texto congelado do §3, e
 * `ListBlock` sequer é uma operação do DocumentBuilder (04 §2). Ambos
 * atravessam Resolver→Renderizar intocados (nenhum erro, nenhuma resolução).
 * Divergência a registrar para v1.1+ se o PO decidir ampliar o escopo.
 *
 * SANEAMENTO B13-R04 (autorizado pelo PO, escopo exclusivo — ver
 * B13_SANEAMENTO_R04.md): a fronteira acima permanece intocada para
 * `ListBlock`/`Callout`. O que MUDA é dentro de `CAMPO_LISTA` (Table/
 * RevisionHistory/SignatureBlock): quando o array é LITERAL (não um
 * placeholder puro de array inteiro), cada item do array agora tem seus
 * próprios campos-string varridos por placeholders EMBUTIDOS (modo
 * 'lista-item', abaixo) — mesma semântica de resolução do modo 'composto'
 * (Paragraph/Section), aplicada por item/chave em vez de por nó. Motivação:
 * `SignatureBlock.signatarios`/`Table.linhas` legitimamente precisam ser
 * arrays LITERAIS (a posição/quantidade de assinantes ou linhas é decidida
 * pelo mapper de contexto, não é ela mesma um placeholder de array), mas até
 * aqui nenhum placeholder dentro de um item desses arrays era resolvido —
 * ficava como texto `{{...}}` literal na saída (4 dos 56 templates migrados
 * nos Batches 0-4 afetados, ver B13_FASE4B.md §3). Itens cujos campos já são
 * texto de exibição literal (sem `{{...}}`) continuam absolutamente
 * intocados — `contemPlaceholder` só é verdadeiro se houver de fato um
 * `{{...}}` na string.
 */

function caminharFilhos(filhos, caminhoBase, visitar) {
  (filhos ?? []).forEach((no, i) => {
    const caminho = caminhoBase === '' ? String(i) : `${caminhoBase}.${i}`;
    visitar(no, caminho);
    if (Array.isArray(no.filhos)) caminharFilhos(no.filhos, caminho, visitar);
  });
}

/* ═══════════════════════ ETAPA 1 — RESOLVER (10 §3) ═══════════════════════
 * Localiza placeholders nos nós e resolve cada caminho contra o `contexto`,
 * produzindo valores BRUTOS. "Nenhuma transformação de valor aqui" (10 §3) —
 * ausência ainda não é erro nesta etapa; o mapa alimenta a Validação. */
export function resolver(arvore, contexto = {}) {
  const mapa = [];

  caminharFilhos(arvore?.filhos, '', (no, caminhoNo) => {
    const props = no.props ?? {};

    for (const prop of CAMPOS_COMPOSTOS[no.tipo] ?? []) {
      const bruto = props[prop];
      if (!contemPlaceholder(bruto)) continue;
      const ocorrencias = [...bruto.matchAll(RE_PLACEHOLDER_OCORRENCIA)].map((m) => {
        const caminho = m[1];
        const { resolvido, valor } = resolverCaminho(contexto, caminho);
        return { placeholder: m[0], caminho, resolvido, valor };
      });
      // Fase 7 (Campanha DDS Coverage 100%, 2026-07-21): quando o próprio nó
      // declara `props.tipoDado` (hoje: Callout — mesmo domínio de
      // Field.tipoDado, 04 §2.5), esse valor tem prioridade sobre o mapa
      // TIPO_FORMATO_COMPOSTO abaixo na Etapa 2. Ausente na imensa maioria
      // dos nós 'composto' (Section/Paragraph/...) — undefined não altera o
      // comportamento já existente.
      mapa.push({ caminhoNo, tipoNo: no.tipo, prop, modo: 'composto', textoOriginal: bruto, ocorrencias, tipoDadoInstancia: props.tipoDado });
    }

    const propTipado = CAMPO_TIPADO[no.tipo];
    if (propTipado) {
      const bruto = props[propTipado];
      const tipoDado = props.tipoDado ?? 'texto';
      const obrigatorio = props.obrigatorio ?? false;
      if (ehPlaceholderPuro(bruto)) {
        const caminho = extrairCaminhoPuro(bruto);
        const { resolvido, valor } = resolverCaminho(contexto, caminho);
        mapa.push({ caminhoNo, tipoNo: no.tipo, prop: propTipado, modo: 'campo-tipado', caminho, tipoDado, resolvido, valorBruto: valor, obrigatorio });
      } else if (bruto !== undefined) {
        // Literal (não placeholder) — ainda passa pela Formatação (Field.valor + tipoDado é ortogonal à origem do dado).
        mapa.push({ caminhoNo, tipoNo: no.tipo, prop: propTipado, modo: 'campo-tipado', caminho: null, tipoDado, resolvido: true, valorBruto: bruto, obrigatorio });
      } else {
        mapa.push({ caminhoNo, tipoNo: no.tipo, prop: propTipado, modo: 'campo-tipado', caminho: null, tipoDado, resolvido: false, valorBruto: undefined, obrigatorio });
      }
    }

    const propLista = CAMPO_LISTA[no.tipo];
    if (propLista) {
      const bruto = props[propLista];
      if (ehPlaceholderPuro(bruto)) {
        const caminho = extrairCaminhoPuro(bruto);
        const { resolvido, valor } = resolverCaminho(contexto, caminho);
        mapa.push({ caminhoNo, tipoNo: no.tipo, prop: propLista, modo: 'lista', caminho, resolvido, valorBruto: valor });
      } else if (Array.isArray(bruto)) {
        // SANEAMENTO B13-R04: array LITERAL — varre cada item por placeholders
        // EMBUTIDOS em campos-string próprios (ex.: signatarios[i].nome),
        // mesma semântica do modo 'composto'. Itens sem {{...}} (a imensa
        // maioria — texto de exibição já formatado pelo mapper) não geram
        // nenhuma entrada no mapa, logo nao sao tocados no Renderizar.
        bruto.forEach((item, itemIndex) => {
          if (!item || typeof item !== 'object') return;
          for (const chave of Object.keys(item)) {
            const valorItem = item[chave];
            if (typeof valorItem !== 'string' || !contemPlaceholder(valorItem)) continue;
            const ocorrencias = [...valorItem.matchAll(RE_PLACEHOLDER_OCORRENCIA)].map((m) => {
              const caminho = m[1];
              const { resolvido, valor } = resolverCaminho(contexto, caminho);
              return { placeholder: m[0], caminho, resolvido, valor };
            });
            mapa.push({ caminhoNo, tipoNo: no.tipo, prop: propLista, modo: 'lista-item', itemIndex, chave, textoOriginal: valorItem, ocorrencias });
          }
        });
      }
      // array omissa (RevisionHistory automático — 04 §2.8): nunca chega aqui
      // como `undefined` — `resolverArvore()` já materializou um array
      // literal equivalente ANTES de chamar `resolver()` (ver
      // `materializarHistoricoAutomatico`, abaixo). Ramo mantido só para
      // chamadas diretas a `resolver()` fora de `resolverArvore()` (ex.:
      // testes unitários do módulo) — nesse caso, sim, nada a resolver; a
      // formatação de célula por coluna ocorre igual em Renderizar, independente da origem.
    }
  });

  return { mapa };
}

/**
 * Fase 7 (Campanha DDS Coverage 100%, 2026-07-21) — BUG FIX: campos 'composto'
 * são formatados como 'texto' (passthrough) por padrão — correto para a
 * imensa maioria (Section.titulo, Paragraph.conteudo, etc., onde o mapper de
 * contexto já entrega texto pronto para exibição). Achado real, mesma sessão
 * do fix de MetadataBar/ApprovalBlock acima: `MetadataBar.emissao` recebe o
 * valor BRUTO de data do contexto (ex.: `propostaComercial.dataEmissao`,
 * mesma origem que `Field.valor` com `tipoDado: 'data'` formata corretamente
 * para "21/07/2026") — sem este override, saía como timestamp ISO cru
 * ("2026-07-21 00:00:00.000Z") na faixa de identidade, ao lado da MESMA data
 * já corretamente formatada no corpo do documento. Mapa aditivo e opcional —
 * qualquer combinação (tipoNo, prop) ausente aqui continua 'texto' (nenhuma
 * mudança de comportamento para os campos compostos já existentes).
 */
const TIPO_FORMATO_COMPOSTO = Object.freeze({
  'MetadataBar.emissao': 'data',
  'MetadataBar.ultimaRevisao': 'data',
});

/* ═══════════════════════ ETAPA 2 — FORMATAR (10 §3) ═══════════════════════
 * Aplica o Formatting Engine por tipoDado/locale. Contrato DDS-0.7A (Etapa 2):
 * valor ausente ou tipo incompatível atravessa INTOCADO — nunca lança, nunca
 * mascara; determinístico. */
export function formatar(mapa, opcoes = {}) {
  return mapa.map((entrada) => {
    if (entrada.modo === 'composto' || entrada.modo === 'lista-item') {
      // Fase 7 (Campanha DDS Coverage 100%, 2026-07-21): `tipoDadoInstancia`
      // (só existe em modo 'composto', ver Resolver acima) tem prioridade
      // sobre o mapa fixo TIPO_FORMATO_COMPOSTO — é uma escolha por INSTÂNCIA
      // do template (props.tipoDado do próprio nó), não por (tipo, prop)
      // global. 'lista-item' nunca tem essa chave (undefined) e continua
      // exatamente como antes.
      const tipoFormato = entrada.tipoDadoInstancia ?? TIPO_FORMATO_COMPOSTO[`${entrada.tipoNo}.${entrada.prop}`] ?? 'texto';
      const ocorrencias = entrada.ocorrencias.map((oc) => {
        if (!oc.resolvido || oc.valor === null || oc.valor === undefined || typeof oc.valor === 'object') {
          return { ...oc, valorFormatado: '', compativel: false };
        }
        const r = formatarValor(oc.valor, tipoFormato, opcoes);
        return { ...oc, valorFormatado: r.ok ? r.valor : '', compativel: r.ok };
      });
      return { ...entrada, ocorrencias };
    }

    if (entrada.modo === 'campo-tipado') {
      if (!entrada.resolvido || entrada.valorBruto === null || entrada.valorBruto === undefined || entrada.valorBruto === '') {
        return { ...entrada, valorFormatado: null, compativel: null }; // ausente: Etapa 2 não decide (Etapa 3 julga)
      }
      const r = formatarValor(entrada.valorBruto, entrada.tipoDado, opcoes);
      return { ...entrada, valorFormatado: r.ok ? r.valor : entrada.valorBruto, compativel: r.ok };
    }

    return entrada; // 'lista' — formatação de células (por coluna) ocorre em Renderizar
  });
}

/* ═══════════════════════ ETAPA 3 — VALIDAR (10 §3) ═════════════════════════
 * Confronta o mapa com obrigatoriedade e tipo. Fail-closed: obrigatório não
 * resolvido ou tipo incompatível aborta a geração — nunca lacuna silenciosa.
 * Catálogo é OPCIONAL: se não fornecido, a checagem de existência é ignorada
 * (uso permissivo em testes unitários; B8/Registry sempre fornece um).
 *
 * `modoEmBranco` (2026-07-24, "Documento em Branco" — decisão do usuário):
 * modo OFICIAL de emissão de uma versão para preenchimento manual de
 * qualquer template publicado, com layout idêntico ao documento gerado
 * automaticamente (mesma árvore, mesmo DDS, mesmo Render Engine — nenhum
 * pipeline paralelo). Único efeito: um campo `obrigatorio` VAZIO deixa de
 * ser erro (imprime em branco, para preenchimento à mão). NÃO relaxa mais
 * nada — valor PREENCHIDO incompatível com o `tipoDado` continua sendo
 * `ERR_PLACEHOLDER_TIPO`, placeholder fora do catálogo continua sendo
 * `ERR_PLACEHOLDER_DESCONHECIDO`, e lista não-array continua sendo
 * `ERR_PLACEHOLDER_NAO_ARRAY` — o fail-closed permanece intacto para tudo
 * que não seja a simples ausência de valor. */
export function validar(mapaFormatado, opcoes = {}) {
  const { catalogo = null, modoEmBranco = false } = opcoes;
  const erros = [];

  const checarCatalogo = (caminho, caminhoNo) => {
    if (caminho && catalogo && !catalogo.possui(chaveCatalogo(caminho))) {
      erros.push({ codigo: ERR.PLACEHOLDER_DESCONHECIDO, caminho: caminhoNo, mensagem: `placeholder fora do catálogo: {{${caminho}}}` });
    }
  };

  for (const entrada of mapaFormatado) {
    if (entrada.modo === 'composto' || entrada.modo === 'lista-item') {
      for (const oc of entrada.ocorrencias) checarCatalogo(oc.caminho, entrada.caminhoNo);
      continue;
    }

    if (entrada.modo === 'campo-tipado') {
      checarCatalogo(entrada.caminho, entrada.caminhoNo);
      const vazio = !entrada.resolvido || entrada.valorBruto === null || entrada.valorBruto === undefined || entrada.valorBruto === '';
      if (vazio) {
        if (entrada.obrigatorio && !modoEmBranco) {
          erros.push({
            codigo: ERR.PLACEHOLDER_NAO_RESOLVIDO, caminho: entrada.caminhoNo,
            mensagem: `${entrada.prop} obrigatório não resolvido${entrada.caminho ? ` ({{${entrada.caminho}}})` : ''}`,
          });
        }
        continue;
      }
      if (entrada.compativel === false) {
        erros.push({ codigo: ERR.PLACEHOLDER_TIPO, caminho: entrada.caminhoNo, mensagem: `valor incompatível com tipoDado "${entrada.tipoDado}"` });
      }
      continue;
    }

    if (entrada.modo === 'lista') {
      checarCatalogo(entrada.caminho, entrada.caminhoNo);
      if (!entrada.resolvido || !Array.isArray(entrada.valorBruto)) {
        erros.push({ codigo: ERR.PLACEHOLDER_NAO_ARRAY, caminho: entrada.caminhoNo, mensagem: `${entrada.prop} deveria resolver para um array` });
      }
    }
  }

  return { valido: erros.length === 0, erros };
}

/**
 * Fail-closed: lança SdpError com o código do PRIMEIRO erro (todos no
 * contexto — mesmo padrão de `validation/index.js`).
 *
 * BUG-COM-017 (Campanha de Robustez v1.1, Fase 3, 2026-07-21): a mensagem
 * antes era só "pipeline de placeholders: N erro(s)" — sem dizer QUAL
 * placeholder falhou. Isso tornava o erro indiagnosticável para quem usa a
 * tela (só um alerta genérico, sem pista de qual campo do cadastro estava
 * faltando). Cada item de `erros` já trazia `mensagem` com o placeholder
 * específico (Etapa 3, acima) — só faltava expô-la na mensagem de topo.
 */
export function validarOuFalhar(mapaFormatado, opcoes) {
  const { valido, erros } = validar(mapaFormatado, opcoes);
  if (!valido) {
    const detalhe = erros.map((e) => e.mensagem).join('; ');
    falhar(erros[0].codigo, `pipeline de placeholders: ${erros.length} erro(s) — ${detalhe}`, { erros });
  }
  return true;
}

/* ═══════════════════════ ETAPA 4 — RENDERIZAR (10 §3) ══════════════════════
 * Materializa os valores formatados nos nós, produzindo uma árvore NOVA e
 * imutável — nunca modifica a entrada. "Renderizar" aqui = materializar
 * valores na árvore; a projeção visual (HTML/PDF) é exclusiva do Render
 * Engine (B6) — este módulo não conhece nem produz marcação (10 §3 Etapa 4). */

function congelarProfundo(v) {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) {
    Object.freeze(v);
    for (const x of Object.values(v)) congelarProfundo(x);
  }
  return v;
}

function materializarTextoComposto(entrada) {
  let resultado = entrada.textoOriginal;
  for (const oc of entrada.ocorrencias) {
    resultado = resultado.replace(oc.placeholder, oc.valorFormatado ?? '');
  }
  return resultado;
}

/** Formata cada célula de cada linha por coluna (tipoDado) — independe de a lista ter vindo de placeholder ou literal. */
function formatarCelulas(colunas, linhas, opcoes) {
  if (!Array.isArray(linhas)) return undefined;
  return linhas.map((linha) => {
    const celulas = {};
    for (const col of colunas) {
      const bruto = linha?.[col.chave];
      if (bruto === null || bruto === undefined || bruto === '') { celulas[col.chave] = bruto ?? null; continue; }
      const r = formatarValor(bruto, col.tipoDado ?? 'texto', opcoes);
      celulas[col.chave] = r.ok ? r.valor : bruto;
    }
    return celulas;
  });
}

export function renderizar(arvore, mapaFormatado, opcoes = {}) {
  const porNo = new Map();
  for (const entrada of mapaFormatado) {
    if (!porNo.has(entrada.caminhoNo)) porNo.set(entrada.caminhoNo, []);
    porNo.get(entrada.caminhoNo).push(entrada);
  }

  const reconstruirNo = (no, caminhoNo) => {
    const entradas = porNo.get(caminhoNo) ?? [];
    const props = { ...(no.props ?? {}) };
    const clonadoParaListaItem = new Set(); // SANEAMENTO B13-R04 — clona o array 1x por prop, nunca a árvore original

    for (const entrada of entradas) {
      if (entrada.modo === 'composto') {
        let texto = materializarTextoComposto(entrada);
        // modoEmBranco (2026-07-24): um texto composto cujo(s) placeholder(s)
        // materializaram vazio deixaria a prop com '' — e a Component Library
        // (B4, congelada — `validarNo`) corretamente rejeita Paragraph sem
        // conteúdo e MetadataBar sem código (fail-closed do documento
        // oficial). No documento em branco esse "vazio" é intencional (área
        // para preenchimento manual): materializa como ZERO-WIDTH SPACE
        // (U+200B — invisível, não altera o layout, e não é removido por
        // `trim()`, diferente do NBSP), preservando o bloco visual do
        // parágrafo/metadado sem afrouxar a validação da Component Library
        // para os documentos normais.
        if (opcoes.modoEmBranco === true && texto.trim().length === 0) {
          texto = '\u200B';
        }
        props[entrada.prop] = texto;
      } else if (entrada.modo === 'campo-tipado') {
        props[entrada.prop] = entrada.valorFormatado ?? (entrada.resolvido ? entrada.valorBruto : null);
      } else if (entrada.modo === 'lista') {
        props[entrada.prop] = Array.isArray(entrada.valorBruto) ? entrada.valorBruto : props[entrada.prop];
      } else if (entrada.modo === 'lista-item') {
        // SANEAMENTO B13-R04: materializa o placeholder embutido no item do
        // array LITERAL (Table.linhas/RevisionHistory.entradas/SignatureBlock.
        // signatarios) — nunca muta o array/itens originais (clona 1x por prop).
        if (!Array.isArray(props[entrada.prop])) continue;
        if (!clonadoParaListaItem.has(entrada.prop)) {
          props[entrada.prop] = props[entrada.prop].map((item) => (item && typeof item === 'object' ? { ...item } : item));
          clonadoParaListaItem.add(entrada.prop);
        }
        const item = props[entrada.prop][entrada.itemIndex];
        if (item && typeof item === 'object') {
          let textoItem = materializarTextoComposto(entrada);
          // modoEmBranco: mesma regra do modo 'composto' acima — um campo de
          // item (ex.: entrada de RevisionHistory com `{{...}}` que
          // materializou vazio) vira ZERO-WIDTH SPACE para atravessar a
          // validação fail-closed da Component Library (ex.:
          // ERR_ENTRADA_REVISAO_INCOMPLETA) imprimindo em branco.
          if (opcoes.modoEmBranco === true && textoItem.trim().length === 0) {
            textoItem = '\u200B';
          }
          item[entrada.chave] = textoItem;
        }
      }
    }

    if (no.tipo === 'Table' && Array.isArray(props.colunas)) {
      props.celulasFormatadas = formatarCelulas(props.colunas, props.linhas, opcoes);
    }
    if (no.tipo === 'RevisionHistory' && Array.isArray(props.entradas)) {
      props.celulasFormatadas = formatarCelulas(COLUNAS_REVISION_HISTORY, props.entradas, opcoes);
    }

    const noReconstruido = { tipo: no.tipo, props };
    if (Array.isArray(no.filhos)) {
      noReconstruido.filhos = no.filhos.map((filho, i) => reconstruirNo(filho, caminhoNo === '' ? String(i) : `${caminhoNo}.${i}`));
    }
    return noReconstruido;
  };

  const filhosResolvidos = (arvore?.filhos ?? []).map((no, i) => reconstruirNo(no, String(i)));
  const arvoreResolvida = { tipo: 'Document', meta: { ...(arvore?.meta ?? {}) }, filhos: filhosResolvidos };
  return congelarProfundo(arvoreResolvida);
}

/*
 * MATERIALIZAÇÃO AUTOMÁTICA — RevisionHistory (04 §2.8, DDS-0.7A/AR-07).
 *
 * `RevisionHistory()` sem `entradas` é o "modo automático" — documentado em
 * TRÊS lugares desde o B1 (`builder.js` §2.8, `node-types.js`, `component-
 * library/index.js` ficha) como "a Document API materializa antes do
 * render", mas nunca implementado em código nenhum. Achado real (Etapa 2 da
 * campanha SDP CUTOVER FINAL, 2026-07-22): dos 56 templates B13 já
 * re-autorados sobre `criarBuilder()`/`montarDocumento()`, 54 usam o modo
 * automático — todos renderizavam a seção "Histórico de Revisões" com a
 * tabela vazia (nenhuma linha), incluindo `contrato-particular-servicos`, o
 * único já publicado em produção hoje (`publisher/manifesto.js`).
 *
 * Implementação: materializa aqui, IMEDIATAMENTE ANTES do Resolver (Etapa
 * 1), como um array LITERAL de uma entrada — equivalente ao que um template
 * teria escrito à mão (mesmo padrão já usado manualmente em
 * `piloto-b13/proposta-comercial/template.js`, Fase 7 da Campanha DDS
 * Coverage 100%). Reaproveita 100% do pipeline 'lista-item' já existente
 * (SANEAMENTO B13-R04) — nenhuma lógica nova de resolução ou formatação.
 *
 * `autor` usa `{{empresa.nome}}` — único campo com origem universal e
 * determinística: `empresa.*` é SEMPRE mesclado por `montarContexto`/
 * CompanyTheme (SC-FUND-02), qualquer que seja o namespace de negócio do
 * template. `data` usa a data de materialização (ISO, mesma convenção de
 * `tipoDado: 'data'` já usada em qualquer Field/Table — a formatação
 * dd/mm/aaaa acontece na Etapa 4 pelo Formatting Engine, não aqui);
 * `opcoes.dataEmissaoHistorico` permite ao chamador informar a data real do
 * documento (mesmo padrão opcional/aditivo de `DocFooter.dataGeracao`) — sem
 * ela, cai no dia da geração, nunca lança, nunca bloqueia.
 *
 * NUNCA MODIFICA A ÁRVORE DE ENTRADA (mesma garantia do módulo inteiro,
 * cabeçalho do arquivo) — produz uma árvore nova; templates que já informam
 * `entradas` (2 dos 56) atravessam intocados.
 */
function materializarHistoricoAutomatico(arvore, opcoes = {}) {
  const dataEmissaoHistorico = opcoes.dataEmissaoHistorico ?? new Date().toISOString().slice(0, 10);
  const entradaAutomatica = Object.freeze([
    { versao: '1.0', data: dataEmissaoHistorico, autor: '{{empresa.nome}}', descricao: 'Emissão inicial' },
  ]);
  const materializarNo = (no) => {
    const comFilhosMaterializados = Array.isArray(no.filhos) ? { ...no, filhos: no.filhos.map(materializarNo) } : no;
    if (comFilhosMaterializados.tipo !== 'RevisionHistory' || comFilhosMaterializados.props?.entradas !== undefined) {
      return comFilhosMaterializados;
    }
    return { ...comFilhosMaterializados, props: { ...comFilhosMaterializados.props, entradas: entradaAutomatica } };
  };
  return { ...arvore, filhos: (arvore.filhos ?? []).map(materializarNo) };
}

/* ═══════════════════════ ORQUESTRAÇÃO DO PIPELINE (10 §3) ══════════════════
 * Resolver → Formatar → Validar → Renderizar sobre uma árvore JÁ validada
 * estruturalmente (B1). Fail-closed: erro de placeholder aborta ANTES de
 * renderizar — nunca retorna árvore parcialmente resolvida (10 §3 Etapa 3).
 * Determinístico: mesma árvore + mesmo contexto + mesmo catálogo → mesma
 * árvore resolvida (10 §4.2 — base da suíte-sentinela). */
export function resolverArvore(arvore, contexto = {}, opcoes = {}) {
  if (!arvore || arvore.tipo !== 'Document') {
    throw new SdpError(ERR.ARVORE_INVALIDA, 'resolverArvore exige uma árvore semântica válida ({ tipo: "Document", filhos: [...] })');
  }
  const arvorePreparada = materializarHistoricoAutomatico(arvore, opcoes);
  const { mapa } = resolver(arvorePreparada, contexto);
  const mapaFormatado = formatar(mapa, opcoes);
  validarOuFalhar(mapaFormatado, opcoes);
  const arvoreResolvida = renderizar(arvorePreparada, mapaFormatado, opcoes);
  return { arvore: arvoreResolvida, relatorio: relatorioDe(mapaFormatado) };
}

/** Relatório de resolução (insumo do `explicar()` — 10 §3 Etapa 3, materializado plenamente no B8). */
function relatorioDe(mapaFormatado) {
  return Object.freeze(mapaFormatado.map((e) => Object.freeze({
    caminhoNo: e.caminhoNo,
    tipoNo: e.tipoNo,
    prop: e.prop,
    modo: e.modo,
    resolvido: (e.modo === 'composto' || e.modo === 'lista-item') ? e.ocorrencias.every((o) => o.resolvido) : Boolean(e.resolvido),
  })));
}
