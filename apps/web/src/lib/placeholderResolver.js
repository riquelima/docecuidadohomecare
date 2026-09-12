/**
 * placeholderResolver.js — Sistema de resolução de placeholders para o Motor Documental
 * Sprint 8.1 — Suporte a arrays, índices e placeholders compostos
 *
 * SINTAXE SUPORTADA:
 *   {{paciente.nome}}            — acesso a campo simples
 *   {{contrato.vigencia_inicio}} — campo de data (já formatado pelo contextBuilder)
 *   {{empresa.cnpj}}             — campo em qualquer namespace
 *   {{profissionais[0].nome}}    — índice em array de objetos
 *   {{equipamentos[2].descricao}}— índice com acesso a campo
 *   {{equipamentos}}             — array inteiro → renderizado como lista HTML
 *   {{dados.campo.subcampo}}     — notação de ponto aninhada
 *
 * CATÁLOGO DE PLACEHOLDERS:
 *   Não existe mais catálogo estático neste arquivo.
 *   O catálogo é gerado dinamicamente por placeholderCatalogService.js
 *   (schemaInspector.js, citado aqui em versões anteriores, foi removido
 *   por consumo zero na DDS-1/B14 — nunca foi de fato o catálogo usado
 *   em produção).
 *   Esta separação garante que novos campos no PocketBase apareçam
 *   automaticamente sem alterar código.
 */

// ── Escape de HTML (Fase 6 — Hardening Pre-Go-Live) ────────────────────────────
/**
 * Escapa caracteres especiais de HTML antes de injetar um valor de campo no
 * documento renderizado. CAUSA RAIZ do achado corrigido aqui: `resolverCampo`/
 * `renderizarArray` injetavam valores de campos (potencialmente vindos de
 * formularios livres — observacoes de paciente, endereco, nome de
 * responsavel etc.) diretamente no HTML do documento, sem nenhum escape.
 * Como o resultado e renderizado via `dangerouslySetInnerHTML`
 * (DocumentoViewer.jsx), um valor contendo marcacao/script executava no
 * navegador de quem abrisse o documento (stored XSS). Esta funcao e aplicada
 * em todo ponto onde um valor de campo (nao a marcacao do template em si)
 * e interpolado no HTML de saida.
 *
 * @param {*} valor
 * @returns {string}
 */
const escaparHtml = (valor) => {
  if (valor === null || valor === undefined) return '';
  return String(valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

// ── Parser de caminho ─────────────────────────────────────────────────────────

/**
 * Parseia um caminho de placeholder em segmentos tipados.
 * Suporta notação de ponto e índice de array.
 *
 * Exemplo: "profissionais[0].nome"
 * Resultado: [
 *   { tipo: 'chave', valor: 'profissionais' },
 *   { tipo: 'indice', valor: 0 },
 *   { tipo: 'chave', valor: 'nome' },
 * ]
 *
 * @param {string} caminho
 * @returns {Array<{tipo: 'chave'|'indice', valor: string|number}>}
 */
export const parsearCaminho = (caminho) => {
  const segmentos = [];
  // Dividir por '.' mas respeitar '[n]' dentro dos segmentos
  const partes = caminho.split('.');

  for (const parte of partes) {
    // Verificar se a parte contém índice de array: "lista[0]" ou "lista[0][1]"
    const matchArray = /^([^\[]+)((?:\[\d+\])+)$/.exec(parte);
    if (matchArray) {
      // Parte antes do colchete
      if (matchArray[1]) {
        segmentos.push({ tipo: 'chave', valor: matchArray[1] });
      }
      // Cada índice de array
      const indices = matchArray[2].match(/\[(\d+)\]/g) || [];
      for (const idx of indices) {
        segmentos.push({ tipo: 'indice', valor: parseInt(idx.replace(/[\[\]]/g, ''), 10) });
      }
    } else {
      segmentos.push({ tipo: 'chave', valor: parte });
    }
  }

  return segmentos;
};

// ── Renderizador de array ─────────────────────────────────────────────────────

/**
 * Renderiza um array de valores como lista HTML ou texto CSV.
 * Arrays de objetos são renderizados como HTML <ul>.
 * Arrays de primitivos são renderizados como texto separado por ", ".
 *
 * @param {Array} arr
 * @param {boolean} [comoHtml=true]
 * @returns {string}
 */
const renderizarArray = (arr, comoHtml = true) => {
  if (!arr || arr.length === 0) return '';

  const primeiros = arr.slice(0, 50); // limitar para não explodir o HTML

  const temObjetos = primeiros.some(item => item !== null && typeof item === 'object');

  if (!temObjetos) {
    // Array de primitivos
    return primeiros.map(v => escaparHtml(v ?? '')).join(', ');
  }

  if (!comoHtml) {
    // Modo texto: JSON minificado
    return primeiros.map(v => typeof v === 'object' ? Object.values(v).map(escaparHtml).join(' ') : escaparHtml(v ?? '')).join('; ');
  }

  // Array de objetos: renderizar como <ul>
  const itens = primeiros.map(obj => {
    if (typeof obj !== 'object') return `<li>${escaparHtml(obj ?? '')}</li>`;
    const campos = Object.entries(obj)
      .filter(([k]) => !['id', 'collectionId', 'collectionName', 'created', 'updated', 'expand'].includes(k))
      .map(([k, v]) => `<strong>${escaparHtml(k)}:</strong> ${escaparHtml(v ?? '')}`)
      .join(' | ');
    return `<li>${campos}</li>`;
  });

  return `<ul>${itens.join('')}</ul>`;
};

// ── Resolvedor de campo ───────────────────────────────────────────────────────

/**
 * Resolve um caminho pontual no objeto contexto, com suporte a arrays e índices.
 * Retorna string vazia se o caminho não existir, o valor for nulo,
 * ou o tipo não for serializável de forma legível.
 *
 * @param {string} caminho - e.g. "paciente.nome", "profissionais[0].nome", "equipamentos"
 * @param {Object} contexto - dados organizados por namespace
 * @returns {string}
 */
export const resolverCampo = (caminho, contexto) => {
  const segmentos = parsearCaminho(caminho.trim());
  let valor = contexto;

  for (const seg of segmentos) {
    if (valor == null) return '';

    if (seg.tipo === 'chave') {
      if (typeof valor !== 'object' || Array.isArray(valor)) return '';
      // Suporte a placeholders em maiúsculas (ex: {{DATA.HOJE_EXTENSO}} → data.hoje_extenso)
      // Tenta chave exata primeiro; se não encontrar, tenta em minúsculas.
      const chave = seg.valor;
      valor = (chave in valor) ? valor[chave] : valor[String(chave).toLowerCase()];
    } else if (seg.tipo === 'indice') {
      if (!Array.isArray(valor)) return '';
      valor = valor[seg.valor];
    }
  }

  if (valor == null) return '';

  // Array sem índice específico → renderizar lista
  if (Array.isArray(valor)) {
    return renderizarArray(valor);
  }

  // Objeto sem campo específico → JSON legível (útil para debug)
  if (typeof valor === 'object') {
    return escaparHtml(JSON.stringify(valor, null, 0));
  }

  return escaparHtml(valor);
};

// ── Resolvedor principal ──────────────────────────────────────────────────────

/**
 * Substitui todos os {{placeholders}} no conteúdo usando o contexto fornecido.
 * Placeholders não encontrados no contexto são substituídos por string vazia.
 *
 * @param {string} conteudo - HTML ou texto com placeholders
 * @param {Object} contexto - dados organizados por namespace
 * @returns {string} conteúdo renderizado
 */
export const resolverPlaceholders = (conteudo, contexto) => {
  if (!conteudo) return '';
  return conteudo.replace(/\{\{([^}]+)\}\}/g, (match, caminho) => {
    try {
      return resolverCampo(caminho, contexto);
    } catch (err) {
      console.warn(`[placeholderResolver] Erro ao resolver '${caminho}':`, err.message);
      return '';
    }
  });
};

// ── Extrator de placeholders ──────────────────────────────────────────────────

/**
 * Extrai todos os placeholders únicos de um conteúdo de template.
 * Útil para cache do campo `placeholders_usados` e para exibição na UI.
 *
 * @param {string} conteudo
 * @returns {string[]} Array de caminhos únicos, e.g. ["paciente.nome", "profissionais[0].nome"]
 */
export const extrairPlaceholders = (conteudo) => {
  if (!conteudo) return [];
  const encontrados = new Set();
  const regex = /\{\{([^}]+)\}\}/g;
  let match;
  while ((match = regex.exec(conteudo)) !== null) {
    encontrados.add(match[1].trim());
  }
  return Array.from(encontrados);
};

/**
 * Extrai e agrupa os namespaces únicos dos placeholders de um conteúdo.
 * Ex: ["paciente.nome", "data.hoje"] → ["paciente", "data"]
 *
 * @param {string} conteudo
 * @returns {string[]}
 */
export const extrairNamespaces = (conteudo) => {
  const placeholders = extrairPlaceholders(conteudo);
  const namespaces = new Set(placeholders.map(p => p.split('.')[0].split('[')[0]));
  return Array.from(namespaces);
};

/**
 * Valida se um contexto cobre todos os placeholders de um conteúdo.
 * Retorna os placeholders que ficaram sem dados (para alertas na UI).
 *
 * @param {string} conteudo
 * @param {Object} contexto
 * @returns {string[]} Placeholders sem dados no contexto
 */
export const validarCoberturaContexto = (conteudo, contexto) => {
  const placeholders = extrairPlaceholders(conteudo);
  return placeholders.filter(p => {
    const valor = resolverCampo(p, contexto);
    return valor === '';
  });
};
