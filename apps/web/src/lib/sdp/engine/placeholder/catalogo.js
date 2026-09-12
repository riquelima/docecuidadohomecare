/**
 * SDP · Placeholder Engine — Catálogo dinâmico e único (10 §2)
 * Cada entrada: `namespace.campo`, tipo de dado, descrição, origem (módulo de
 * negócio), cardinalidade (escalar | array), formatos disponíveis. O catálogo
 * de negócio completo (paciente, responsavel, cuidadora, contrato, proposta,
 * financeiro, documento…) é montado pelo módulo de contexto/Registry (B8) —
 * este arquivo fornece o MECANISMO (`criarCatalogo`) mais a ÚNICA fatia que
 * pertence ao Engine: o namespace `empresa`, preenchido EXCLUSIVAMENTE pelos
 * campos do CompanyTheme (07 §2/§4 · SC-FUND-02) — elimina o acoplamento
 * legado (contexto de documento amarrado a um módulo de identidade visual
 * fixo da implantação — DDS-0 §4.3).
 *
 * Este módulo NÃO lê `organization_settings` nem importa a Brand Layer: os
 * nomes de campo abaixo espelham o CONTRATO DE FORMA publicado em
 * `07_BRAND_LAYER.md` §2 (`namespaceEmpresa()`), não um valor resolvido —
 * mantém o Engine puro (10 §4.1) e a Brand Layer isolada (nota B3 do módulo).
 */
import { ERR, SdpError } from '../document-api/error-codes.js';

const CAMPOS_OBRIGATORIOS = ['namespace', 'campo', 'tipo', 'cardinalidade'];
const CARDINALIDADES = ['escalar', 'array'];

function validarEntrada(entrada) {
  for (const campo of CAMPOS_OBRIGATORIOS) {
    if (!entrada || typeof entrada[campo] !== 'string' || entrada[campo].trim() === '') {
      throw new SdpError(ERR.PROP_INVALIDA, `entrada de catálogo inválida: campo "${campo}" ausente ou vazio`, { entrada });
    }
  }
  if (!CARDINALIDADES.includes(entrada.cardinalidade)) {
    throw new SdpError(
      ERR.PROP_INVALIDA,
      `entrada de catálogo "${entrada.namespace}.${entrada.campo}": cardinalidade deve ser 'escalar' ou 'array' (recebido: ${JSON.stringify(entrada.cardinalidade)})`,
      { entrada },
    );
  }
}

/**
 * Monta um catálogo imutável a partir de uma lista de entradas (10 §2).
 * Chave de lookup: "namespace.campo" (mesma chave produzida por
 * `caminho.js#chaveCatalogo`). Entrada malformada → `ERR_PROP_INVALIDA`
 * (fail-closed no momento da montagem, nunca em uso).
 */
export function criarCatalogo(entradas = []) {
  const mapa = new Map();
  for (const entrada of entradas) {
    validarEntrada(entrada);
    mapa.set(`${entrada.namespace}.${entrada.campo}`, Object.freeze({ ...entrada, formatosDisponiveis: Object.freeze([...(entrada.formatosDisponiveis ?? [])]) }));
  }
  return Object.freeze({
    possui: (chave) => mapa.has(chave),
    obter: (chave) => mapa.get(chave) ?? null,
    entradas: Object.freeze([...mapa.values()]),
  });
}

/**
 * Mescla catálogos (usado por quem compõe o catálogo completo — B8: entradas
 * de negócio + `entradasNamespaceEmpresa()`). Última entrada por chave vence.
 */
export function mesclarCatalogos(...catalogos) {
  const entradas = catalogos.flatMap((c) => c.entradas);
  return criarCatalogo(entradas);
}

/**
 * Entradas do namespace `empresa` (07 §2/§4 · SC-FUND-02) — a ÚNICA origem
 * válida é o CompanyTheme; contrato de campos fixo e estável (razão social,
 * documento fiscal, endereço e contatos institucionais, nunca dado livre).
 */
export function entradasNamespaceEmpresa() {
  return [
    { namespace: 'empresa', campo: 'nome', tipo: 'texto', descricao: 'Nome fantasia da empresa (CompanyTheme.companyName)', origem: 'brand-layer', cardinalidade: 'escalar', formatosDisponiveis: ['texto', 'caixaAlta', 'caixaBaixa', 'capitalizado'] },
    { namespace: 'empresa', campo: 'razaoSocial', tipo: 'texto', descricao: 'Razão social (CompanyTheme.legalName)', origem: 'brand-layer', cardinalidade: 'escalar', formatosDisponiveis: ['texto', 'nomeCompleto'] },
    { namespace: 'empresa', campo: 'cnpj', tipo: 'cpfCnpj', descricao: 'Documento fiscal (CompanyTheme.cnpj)', origem: 'brand-layer', cardinalidade: 'escalar', formatosDisponiveis: ['texto', 'cpfCnpj'] },
    { namespace: 'empresa', campo: 'slogan', tipo: 'texto', descricao: 'Slogan institucional — opcional (CompanyTheme.slogan)', origem: 'brand-layer', cardinalidade: 'escalar', formatosDisponiveis: ['texto'] },
    { namespace: 'empresa', campo: 'endereco', tipo: 'endereco', descricao: 'Endereço institucional estruturado (CompanyTheme.address)', origem: 'brand-layer', cardinalidade: 'escalar', formatosDisponiveis: ['texto', 'endereco'] },
    { namespace: 'empresa', campo: 'contatos', tipo: 'texto', descricao: 'Contatos institucionais — lista tipada (CompanyTheme.contacts)', origem: 'brand-layer', cardinalidade: 'array', formatosDisponiveis: ['texto'] },
  ];
}

/** Catálogo pronto contendo apenas o namespace `empresa` — uso direto ou como insumo de `mesclarCatalogos` (B8). */
export function catalogoEmpresa() {
  return criarCatalogo(entradasNamespaceEmpresa());
}
