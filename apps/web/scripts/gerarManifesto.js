/**
 * gerarManifesto.js — Gera o manifesto da API pública a partir dos `.d.ts`
 * ============================================================================
 * DS v1.0.0 · Fase 5.1 · CT-DS-03.
 *
 * O manifesto **não é escrito à mão**. Ele é derivado das declarações de tipo
 * que já existem, para que não haja como divergir do que o componente aceita:
 * renomear uma prop no `.d.ts` muda o manifesto, e a mudança aparece no diff
 * da revisão — que é onde ela deve ser discutida.
 *
 * Duas saídas, um gerador:
 *   • o script `gerar-api-manifest` escreve `api.manifest.json`;
 *   • o contrato CT-DS-03 regenera e compara com o arquivo versionado.
 *
 * Divergência = build vermelho. Mudança intencional = regerar e commitar.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Os caminhos de tipos do manifesto sao relativos a raiz do Design System.
const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../src/design-system');

/** As famílias e onde vivem seus tipos. Ordem de implementação. */
export const FAMILIAS = Object.freeze([
  { familia: 'Button', tipos: 'primitives/Button/Button.types.d.ts' },
  { familia: 'Field', tipos: 'primitives/Field/Field.types.d.ts' },
  { familia: 'Badge', tipos: 'primitives/Badge/Badge.types.d.ts' },
  { familia: 'Card', tipos: 'primitives/Card/Card.types.d.ts' },
  { familia: 'Select', tipos: 'primitives/Select/Select.types.d.ts' },
  { familia: 'Dialog', tipos: 'primitives/Dialog/Dialog.types.d.ts' },
  { familia: 'Empty', tipos: 'primitives/Empty/Empty.types.d.ts' },
  { familia: 'Skeleton', tipos: 'primitives/Skeleton/Skeleton.types.d.ts' },
  { familia: 'Alert', tipos: 'primitives/Alert/Alert.types.d.ts' },
  { familia: 'DatePicker', tipos: 'primitives/DatePicker/DatePicker.types.d.ts' },
  { familia: 'Checkbox', tipos: 'primitives/Checkbox/Checkbox.types.d.ts' },
  { familia: 'Radio', tipos: 'primitives/Radio/Radio.types.d.ts' },
  { familia: 'Switch', tipos: 'primitives/Switch/Switch.types.d.ts' },
]);

const limparJsDoc = (bruto) =>
  bruto
    .split('\n')
    .map((linha) => linha.replace(/^\s*\/?\*+\/?/, '').trim())
    .filter(Boolean)
    .join(' ')
    .trim();

/** Conteúdo entre a chave em `inicio` e sua correspondente. */
function corpoDeBloco(fonte, inicio) {
  let profundidade = 0;
  for (let i = inicio; i < fonte.length; i += 1) {
    if (fonte[i] === '{') profundidade += 1;
    if (fonte[i] === '}') {
      profundidade -= 1;
      if (profundidade === 0) return fonte.slice(inicio + 1, i);
    }
  }
  return '';
}

/** `export type X = 'a' | 'b'` → { X: "'a' | 'b'" } */
export function extrairAliases(fonte) {
  const aliases = {};
  const regex = /export\s+type\s+(\w+)\s*=\s*([^;]+);/g;
  let encontro = regex.exec(fonte);
  while (encontro) {
    aliases[encontro[1]] = encontro[2].replace(/\s+/g, ' ').trim();
    encontro = regex.exec(fonte);
  }
  return aliases;
}

/**
 * Valores de uma union literal, ou `null` quando o tipo não é uma.
 *
 * Cobre union de string (`'a' | 'b'`) e union NUMÉRICA (`1 | 2 | 3`). A
 * segunda entrou na Fase 6.0 com a escala categórica da DS-006 — e a
 * primeira versão deste parser não a enxergava, ou seja, a union teria sido
 * congelada sem cobertura. É a mesma classe de defeito que o CT-DS-03 achou
 * na Fase 5.1 com as props herdadas: o que o manifesto não vê, o contrato não
 * protege. Os valores saem como texto nos dois casos, porque o manifesto é
 * JSON de documentação, não tipo executável.
 */
export function valoresDaUnion(tipo) {
  const textos = tipo.match(/'[^']+'/g);
  if (textos && textos.length > 1) return textos.map((v) => v.replace(/'/g, ''));

  // Só aceita a forma pura `n | n | n`: qualquer outro token no tipo (nome
  // de interface, generic, chamada) descarta — evita ler `Array<1|2>` ou um
  // tipo composto como se fosse union de valores.
  const limpo = tipo.trim();
  if (/^\d+(\s*\|\s*\d+)+$/.test(limpo)) {
    return limpo.split('|').map((v) => v.trim());
  }

  return null;
}

/**
 * Remove o conteúdo de objetos aninhados, preservando as chaves de primeiro
 * nível. Sem isto, `delta?: { value: string, tone?: ... }` faria `value` e
 * `tone` parecerem props do componente — foi o que CT-DS-03 acusou no
 * `KpiCard`, onde o `tone` do delta se passava por qualificador do card.
 */
function achatarAninhados(corpo) {
  let resultado = '';
  let profundidade = 0;
  for (const caractere of corpo) {
    if (caractere === '{') {
      profundidade += 1;
      if (profundidade === 1) resultado += '{…}';
      continue;
    }
    if (caractere === '}') {
      profundidade -= 1;
      continue;
    }
    if (profundidade === 0) resultado += caractere;
  }
  return resultado;
}

function propsDeCorpo(corpoBruto) {
  const corpo = achatarAninhados(corpoBruto);
  const props = [];
  const regex = /(\/\*\*[\s\S]*?\*\/)?\s*(?:readonly\s+)?(['"]?[\w-]+['"]?)(\?)?\s*:\s*([^;\n]+)/g;

  let encontro = regex.exec(corpo);
  while (encontro) {
    const [, jsdoc, nomeBruto, opcional, tipo] = encontro;
    const nome = nomeBruto.replace(/['"]/g, '');
    if (nome && !nome.startsWith('[')) {
      props.push({
        nome,
        tipo: tipo.trim().replace(/\s+/g, ' '),
        obrigatoria: !opcional,
        descricao: jsdoc ? limparJsDoc(jsdoc) : '',
      });
    }
    encontro = regex.exec(corpo);
  }
  return props;
}

/** Interfaces exportadas de um `.d.ts`. */
export function extrairInterfaces(fonte) {
  const interfaces = [];
  const regex = /export\s+interface\s+(\w+)(?:\s+extends\s+([^{]+))?\s*\{/g;

  let encontro = regex.exec(fonte);
  while (encontro) {
    const [, nome, heranca] = encontro;
    interfaces.push({
      nome,
      estende: heranca ? heranca.split(',').map((h) => h.trim()).filter(Boolean) : [],
      props: propsDeCorpo(corpoDeBloco(fonte, encontro.index + encontro[0].length - 1)),
    });
    encontro = regex.exec(fonte);
  }
  return interfaces;
}

/**
 * Nomes exportados por um barrel, lidos do FONTE.
 *
 * O gerador precisa rodar em `node` puro — os barrels importam `.jsx`, que
 * `node` não sabe carregar, e trazer um runner só para isso seria dependência
 * nova. A leitura textual resolve, e CT-DS-03 confere o resultado contra os
 * exports REAIS em runtime, onde o Vitest já resolve `.jsx`. Se o parser
 * errar, o contrato acusa.
 *
 * @param {string} fonte Conteúdo do arquivo de barrel.
 * @returns {string[]}
 */
export function extrairExports(fonte) {
  const nomes = new Set();
  const semComentarios = fonte.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  // export { a, b as c } from '...'   ·   export { a, b }
  const blocos = /export\s*\{([^}]*)\}/g;
  let bloco = blocos.exec(semComentarios);
  while (bloco) {
    bloco[1]
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => {
        const comAlias = /\s+as\s+(\w+)$/.exec(item);
        nomes.add(comAlias ? comAlias[1] : item);
      });
    bloco = blocos.exec(semComentarios);
  }

  // export const X = ...   ·   export function y() {}
  const diretos = /export\s+(?:const|let|function|class)\s+(\w+)/g;
  let direto = diretos.exec(semComentarios);
  while (direto) {
    nomes.add(direto[1]);
    direto = diretos.exec(semComentarios);
  }

  nomes.delete('default');
  return [...nomes];
}

/** Prop cujo nome segue `onAlgumaCoisa` é evento. */
export const ehEvento = (prop) => /^on[A-Z]/.test(prop.nome);

/** Prop que aceita conteúdo React em vez de valor é slot. */
export const ehSlot = (prop) => /ReactNode/.test(prop.tipo) && !ehEvento(prop);

/** Categoria de uma prop no manifesto. */
export const categoriaDe = (prop) => (ehEvento(prop) ? 'evento' : ehSlot(prop) ? 'slot' : 'prop');

/**
 * Gera o manifesto completo.
 *
 * @param {string[]} exportsPublicos Nomes exportados pelo barrel público.
 * @param {string[]} exportsInternos Nomes exportados pelo barrel interno.
 * @returns {object} manifesto serializável
 */
export function gerarManifesto(exportsPublicos, exportsInternos) {
  const familias = FAMILIAS.map(({ familia, tipos }) => {
    const fonte = readFileSync(resolve(RAIZ, tipos), 'utf8');
    const aliases = extrairAliases(fonte);
    const todas = extrairInterfaces(fonte);
    const porNome = Object.fromEntries(todas.map((i) => [i.nome, i]));

    /**
     * Junta as props herdadas de interfaces declaradas no MESMO arquivo. Sem
     * isto, um controle que herda `variant`, `size`, `state` e `disabled` de
     * uma interface compartilhada teria metade da API fora do congelamento.
     * Heranças externas (`Omit<InputHTMLAttributes…>`) são props nativas do
     * DOM — não fazem parte da superfície do Design System.
     */
    const comHeranca = (iface, vistas = new Set()) => {
      if (vistas.has(iface.nome)) return [];
      vistas.add(iface.nome);
      const herdadas = iface.estende
        .map((nome) => porNome[nome.replace(/<.*/, '').trim()])
        .filter(Boolean)
        .flatMap((pai) => comHeranca(pai, vistas));
      const proprias = iface.props;
      const nomesProprios = new Set(proprias.map((p) => p.nome));
      return [...herdadas.filter((p) => !nomesProprios.has(p.nome)), ...proprias];
    };

    const interfaces = todas
      .filter((i) => /Props$/.test(i.nome) && i.nome !== 'FieldControlProps')
      .map((i) => ({ ...i, props: comHeranca(i) }));

    return {
      familia,
      arquivoDeTipos: tipos,
      unions: Object.fromEntries(
        Object.entries(aliases)
          .map(([nome, tipo]) => [nome, valoresDaUnion(tipo)])
          .filter(([, valores]) => valores),
      ),
      componentes: interfaces.map((iface) => ({
        interface: iface.nome,
        componente: iface.nome.replace(/Props$/, ''),
        estende: iface.estende,
        props: iface.props.map((p) => ({
          nome: p.nome,
          categoria: categoriaDe(p),
          tipo: p.tipo,
          obrigatoria: p.obrigatoria,
        })),
      })),
    };
  });

  return {
    versao: '1.0.0',
    congelado: 'DS API Freeze v1',
    gerado: 'automaticamente a partir dos .d.ts — não editar à mão',
    exports: {
      publicos: [...exportsPublicos].sort(),
      internos: [...exportsInternos].sort(),
    },
    familias,
  };
}
