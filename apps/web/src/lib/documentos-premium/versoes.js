/**
 * documentos-premium/versoes.js — SDP-PO-014.
 *
 * Versões dos contratos da camada premium, isoladas num módulo sem
 * dependências. Isolado de propósito: o gerador do manifesto e a migration
 * de publicação precisam destas constantes, e nenhum dos dois pode arrastar
 * o grafo de imports da aplicação (alias `@/`, catálogos de domínio, React).
 *
 * Regra de bumping: qualquer mudança que altere o documento emitido — token,
 * folha, ordem/regra de bloco ou forma do view-model — sobe a versão
 * correspondente. É o que torna o manifesto publicado uma evidência
 * verificável de QUAL pipeline gerou um documento.
 */
/**
 * 1.1.0 (tokens e folha) — cabeçalho documental no modelo da Biblioteca e
 * selo numerado reduzido, na decisão do PO de 15/08/2026. Ambos alteram o
 * documento emitido, então ambos sobem: é isso que faz o manifesto publicado
 * identificar sem ambiguidade qual pipeline gerou um documento.
 */
export const VERSAO_TOKENS = '1.3.0';
export const VERSAO_FOLHA = '1.3.0';
/**
 * 1.1.0 — cabeçalho documental (modelo Biblioteca, decisão do PO 15/08/2026).
 * Acrescenta `vm.cabecalho` e remove número/versão/emissão/validade de
 * `vm.rodape`. Snapshots 1.0.0 continuam renderizáveis: o adaptador em
 * `viewModel/compatibilidade.js` os promove na leitura, sem reescrever o
 * registro persistido.
 */
export const VERSAO_VIEW_MODEL = '1.3.0';
/**
 * 1.1.0 — catálogo sem o bloco "Identificação da Proposta" e com
 * "Cliente, Responsável e Paciente" valendo para as duas modalidades
 * (decisão do PO, 15/08/2026, 6ª rodada). Muda a ordem e a numeração dos
 * blocos publicados, então sobe.
 */
export const VERSAO_CATALOGO = '1.3.0';
