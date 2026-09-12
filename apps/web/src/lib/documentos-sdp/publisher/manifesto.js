/**
 * SDP Publishing (2026-07-17, ampliado 2026-07-22 · SDP CUTOVER FINAL Etapa 2)
 * · Manifesto dos templates-fonte publicáveis.
 *
 * Cada entrada aponta para o MESMO módulo `template.js` já consumido em
 * produção (via `gerarDocumentoViaSdp` → `geracao-consumidor/index.js`) —
 * a árvore publicada é sempre a árvore realmente executada pela
 * infraestrutura atual (Master Layout + Smart Layout Engine + Component
 * Library v1.2), nunca uma cópia ou reconstrução paralela.
 *
 * "Localiza todos os templates-fonte" (requisito do brief) = este arquivo.
 * Adicionar um novo documento à publicação oficial é adicionar uma entrada
 * aqui e rodar o Publisher de novo — nenhuma migration manual por alteração
 * de layout (requisito 7 do brief).
 *
 * Renomeação de escopo (pedido explícito do usuário): os `codigo` que ainda
 * carregavam o prefixo `piloto-` (herdado do nome interno do piloto B13)
 * foram renomeados para o nome definitivo — `proposta-comercial`,
 * `declaracao-prestacao-servicos`, `ordem-servico`, `plano-assistencial`,
 * `recibo-pagamento` — tanto aqui quanto no registro persistido
 * (`sdp_templates`, via migration dedicada). `piloto-contrato-particular`
 * não precisou de renomeação: já havia sido excluído definitivamente do
 * banco (migration 165, arquivado e sem uso — ver nota abaixo).
 *
 * AMPLIAÇÃO 2026-07-22 (Etapa 2 do SDP CUTOVER FINAL): as 2 entradas
 * originais (`contrato-particular-servicos`, `proposta-comercial` — à época
 * ainda com o codigo `piloto-proposta-comercial`)
 * eram as ÚNICAS re-autoradas sobre `montarDocumento()` (Smart Layout Engine
 * v1.2) — as demais 53 ficaram deliberadamente de fora, aguardando
 * homologação individual. Essa homologação foi concluída nesta data:
 *
 *   1. Auditoria de compliance dos 56 template.js já escritos em
 *      `migracao-b13/*` (50) e `piloto-b13/*` (6) — suíte `migracao.test.js`/
 *      `piloto.test.js` de cada um, rodada integralmente: árvore válida
 *      (SDP.validate), HTML sem resíduo `{{...}}` nem placeholder legado,
 *      Preview/Print/Export compõem sem erro, Golden Flow completo
 *      (registrar→publicar→gerar→imprimir→exportar), determinismo, e
 *      comparação estrutural contra o HTML legado real (`legado.js`) —
 *      cláusulas/seções presentes, cobertura de campos de negócio. 56/56
 *      arquivos, ~504 testes, 100% verde.
 *   2. Verificação estática (equivalente ao CT-04 aplicado a este lote):
 *      zero `css_custom`, zero import de `documentEngine`, zero HTML/CSS
 *      embutido (`<style`/`style=`), zero import direto de `@/lib/sdp/
 *      {engine,dds,platform}` fora da fachada — em TODOS os 56 arquivos.
 *   3. BUG REAL encontrado e corrigido antes da publicação (não estava
 *      coberto pelos testes existentes): `RevisionHistory()` sem argumentos
 *      — usado em 54 dos 56 templates — renderizava a seção "Histórico de
 *      Revisões" com a tabela vazia. O "modo automático" estava documentado
 *      desde o B1 (`builder.js`/`node-types.js`/`component-library/
 *      index.js`) mas nunca implementado. Corrigido em
 *      `engine/placeholder/index.js` (`materializarHistoricoAutomatico`) —
 *      afeta também `contrato-particular-servicos`, já publicado. Suíte
 *      completa (56 templates + Placeholder Engine + DDS + CT-01..13)
 *      revalidada após o fix, 100% verde.
 *
 * `piloto-b13/contrato-particular` NÃO entra no manifesto: era uma
 * re-autoria alternativa do MESMO documento legado
 * (`Contrato Particular de Prestação de Serviços`, id `gdvwuobqvu9jrag`) já
 * coberto por `migracao-b13/contrato/contrato-particular-servicos`
 * (publicado desde 2026-07-17) — publicar as duas criaria 2 códigos para 1
 * documento legado, violando a regra "nenhuma duplicação" da Etapa 2. O
 * registro `piloto-contrato-particular` ficou arquivado e, sem nenhuma
 * referência cruzada em produção, foi excluído definitivamente do banco
 * (migration 165) — o diretório-fonte `piloto-b13/contrato-particular/`
 * (e o mapper dedicado que só ele usava) foram retirados nesta mesma rodada.
 *
 * 55 documentos legados (banco vivo) → 55 códigos publicáveis abaixo (2
 * originais + 53 novos) — mapeamento 1:1 confirmado contra a collection
 * `templates` (55 registros ativos, 6 categorias) antes da publicação.
 */
export const MANIFESTO_TEMPLATES = Object.freeze([
  /* ── Já publicados desde 2026-07-17 (mantidos, intocados) ────────────── */
  {
    codigo: 'contrato-particular-servicos',
    categoria: 'contrato',
    importarTemplate: () => import('../migracao-b13/contrato/contrato-particular-servicos/template.js'),
    importarCatalogo: () => import('../migracao-b13/contrato/contrato-particular-servicos/contexto.js'),
  },
  {
    codigo: 'proposta-comercial',
    categoria: 'proposta',
    importarTemplate: () => import('../piloto-b13/proposta-comercial/template.js'),
    importarCatalogo: () => import('../piloto-b13/proposta-comercial/contexto.js'),
  },

  /* ── contrato (8 novos) ───────────────────────────────────────────────── */
  { codigo: 'aditivo-contratual', categoria: 'contrato', importarTemplate: () => import('../migracao-b13/contrato/aditivo-contratual/template.js'), importarCatalogo: () => import('../migracao-b13/contrato/aditivo-contratual/contexto.js') },
  { codigo: 'distrato-contratual', categoria: 'contrato', importarTemplate: () => import('../migracao-b13/contrato/distrato-contratual/template.js'), importarCatalogo: () => import('../migracao-b13/contrato/distrato-contratual/contexto.js') },
  { codigo: 'procuracao', categoria: 'contrato', importarTemplate: () => import('../migracao-b13/contrato/procuracao/template.js'), importarCatalogo: () => import('../migracao-b13/contrato/procuracao/contexto.js') },
  { codigo: 'reajuste-contratual', categoria: 'contrato', importarTemplate: () => import('../migracao-b13/contrato/reajuste-contratual/template.js'), importarCatalogo: () => import('../migracao-b13/contrato/reajuste-contratual/contexto.js') },
  { codigo: 'renovacao-contratual', categoria: 'contrato', importarTemplate: () => import('../migracao-b13/contrato/renovacao-contratual/template.js'), importarCatalogo: () => import('../migracao-b13/contrato/renovacao-contratual/contexto.js') },
  { codigo: 'retorno-contratual', categoria: 'contrato', importarTemplate: () => import('../migracao-b13/contrato/retorno-contratual/template.js'), importarCatalogo: () => import('../migracao-b13/contrato/retorno-contratual/contexto.js') },
  { codigo: 'suspensao-atendimento', categoria: 'contrato', importarTemplate: () => import('../migracao-b13/contrato/suspensao-atendimento/template.js'), importarCatalogo: () => import('../migracao-b13/contrato/suspensao-atendimento/contexto.js') },
  { codigo: 'termo-responsabilidade', categoria: 'contrato', importarTemplate: () => import('../migracao-b13/contrato/termo-responsabilidade/template.js'), importarCatalogo: () => import('../migracao-b13/contrato/termo-responsabilidade/contexto.js') },

  /* ── declaracao (6 novos: 5 migracao-b13 + 1 piloto-b13) ─────────────── */
  { codigo: 'ata-reuniao-corporativa', categoria: 'declaracao', importarTemplate: () => import('../migracao-b13/declaracao/ata-reuniao-corporativa/template.js'), importarCatalogo: () => import('../migracao-b13/declaracao/ata-reuniao-corporativa/contexto.js') },
  { codigo: 'comunicacao-interna', categoria: 'declaracao', importarTemplate: () => import('../migracao-b13/declaracao/comunicacao-interna/template.js'), importarCatalogo: () => import('../migracao-b13/declaracao/comunicacao-interna/contexto.js') },
  { codigo: 'declaracao-funcao', categoria: 'declaracao', importarTemplate: () => import('../migracao-b13/declaracao/declaracao-funcao/template.js'), importarCatalogo: () => import('../migracao-b13/declaracao/declaracao-funcao/contexto.js') },
  { codigo: 'memorando', categoria: 'declaracao', importarTemplate: () => import('../migracao-b13/declaracao/memorando/template.js'), importarCatalogo: () => import('../migracao-b13/declaracao/memorando/contexto.js') },
  { codigo: 'oficio', categoria: 'declaracao', importarTemplate: () => import('../migracao-b13/declaracao/oficio/template.js'), importarCatalogo: () => import('../migracao-b13/declaracao/oficio/contexto.js') },
  { codigo: 'declaracao-prestacao-servicos', categoria: 'declaracao', importarTemplate: () => import('../piloto-b13/declaracao-prestacao-servicos/template.js'), importarCatalogo: () => import('../piloto-b13/declaracao-prestacao-servicos/contexto.js') },

  /* ── outro (13 novos: 12 migracao-b13 + 1 piloto-b13) ────────────────── */
  { codigo: 'advertencia', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/advertencia/template.js'), importarCatalogo: () => import('../migracao-b13/outro/advertencia/contexto.js') },
  { codigo: 'avaliacao-profissional', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/avaliacao-profissional/template.js'), importarCatalogo: () => import('../migracao-b13/outro/avaliacao-profissional/contexto.js') },
  { codigo: 'checklist-implantacao', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/checklist-implantacao/template.js'), importarCatalogo: () => import('../migracao-b13/outro/checklist-implantacao/contexto.js') },
  { codigo: 'comunicacao-cliente', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/comunicacao-cliente/template.js'), importarCatalogo: () => import('../migracao-b13/outro/comunicacao-cliente/contexto.js') },
  { codigo: 'comunicacao-profissional', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/comunicacao-profissional/template.js'), importarCatalogo: () => import('../migracao-b13/outro/comunicacao-profissional/contexto.js') },
  { codigo: 'contrato-prestador', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/contrato-prestador/template.js'), importarCatalogo: () => import('../migracao-b13/outro/contrato-prestador/contexto.js') },
  { codigo: 'registro-ocorrencia', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/registro-ocorrencia/template.js'), importarCatalogo: () => import('../migracao-b13/outro/registro-ocorrencia/contexto.js') },
  { codigo: 'registro-visita-domiciliar', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/registro-visita-domiciliar/template.js'), importarCatalogo: () => import('../migracao-b13/outro/registro-visita-domiciliar/contexto.js') },
  { codigo: 'solicitacao-cobertura', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/solicitacao-cobertura/template.js'), importarCatalogo: () => import('../migracao-b13/outro/solicitacao-cobertura/contexto.js') },
  { codigo: 'suspensao-prestador', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/suspensao-prestador/template.js'), importarCatalogo: () => import('../migracao-b13/outro/suspensao-prestador/contexto.js') },
  { codigo: 'termo-confidencialidade', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/termo-confidencialidade/template.js'), importarCatalogo: () => import('../migracao-b13/outro/termo-confidencialidade/contexto.js') },
  { codigo: 'termo-lgpd', categoria: 'outro', importarTemplate: () => import('../migracao-b13/outro/termo-lgpd/template.js'), importarCatalogo: () => import('../migracao-b13/outro/termo-lgpd/contexto.js') },
  { codigo: 'ordem-servico', categoria: 'outro', importarTemplate: () => import('../piloto-b13/ordem-servico/template.js'), importarCatalogo: () => import('../piloto-b13/ordem-servico/contexto.js') },

  /* ── plano_assistencial (11 novos: 10 migracao-b13 + 1 piloto-b13) ───── */
  { codigo: 'avaliacao-enfermagem', categoria: 'plano_assistencial', importarTemplate: () => import('../migracao-b13/pad/avaliacao-enfermagem/template.js'), importarCatalogo: () => import('../migracao-b13/pad/avaliacao-enfermagem/contexto.js') },
  { codigo: 'avaliacao-inicial-enfermagem', categoria: 'plano_assistencial', importarTemplate: () => import('../migracao-b13/pad/avaliacao-inicial-enfermagem/template.js'), importarCatalogo: () => import('../migracao-b13/pad/avaliacao-inicial-enfermagem/contexto.js') },
  { codigo: 'checklist-assistencial', categoria: 'plano_assistencial', importarTemplate: () => import('../migracao-b13/pad/checklist-assistencial/template.js'), importarCatalogo: () => import('../migracao-b13/pad/checklist-assistencial/contexto.js') },
  { codigo: 'comunicado-reinternacao', categoria: 'plano_assistencial', importarTemplate: () => import('../migracao-b13/pad/comunicado-reinternacao/template.js'), importarCatalogo: () => import('../migracao-b13/pad/comunicado-reinternacao/contexto.js') },
  { codigo: 'evolucao-enfermagem', categoria: 'plano_assistencial', importarTemplate: () => import('../migracao-b13/pad/evolucao-enfermagem/template.js'), importarCatalogo: () => import('../migracao-b13/pad/evolucao-enfermagem/contexto.js') },
  { codigo: 'plano-terapeutico', categoria: 'plano_assistencial', importarTemplate: () => import('../migracao-b13/pad/plano-terapeutico/template.js'), importarCatalogo: () => import('../migracao-b13/pad/plano-terapeutico/contexto.js') },
  { codigo: 'registro-intercorrencia', categoria: 'plano_assistencial', importarTemplate: () => import('../migracao-b13/pad/registro-intercorrencia/template.js'), importarCatalogo: () => import('../migracao-b13/pad/registro-intercorrencia/contexto.js') },
  { codigo: 'registro-visita-tecnica', categoria: 'plano_assistencial', importarTemplate: () => import('../migracao-b13/pad/registro-visita-tecnica/template.js'), importarCatalogo: () => import('../migracao-b13/pad/registro-visita-tecnica/contexto.js') },
  { codigo: 'relatorio-alta', categoria: 'plano_assistencial', importarTemplate: () => import('../migracao-b13/pad/relatorio-alta/template.js'), importarCatalogo: () => import('../migracao-b13/pad/relatorio-alta/contexto.js') },
  { codigo: 'relatorio-mensal-acompanhamento', categoria: 'plano_assistencial', importarTemplate: () => import('../migracao-b13/pad/relatorio-mensal-acompanhamento/template.js'), importarCatalogo: () => import('../migracao-b13/pad/relatorio-mensal-acompanhamento/contexto.js') },
  { codigo: 'plano-assistencial', categoria: 'plano_assistencial', importarTemplate: () => import('../piloto-b13/plano-assistencial/template.js'), importarCatalogo: () => import('../piloto-b13/plano-assistencial/contexto.js') },

  /* ── proposta (7 novos) ───────────────────────────────────────────────── */
  { codigo: 'carta-apresentacao', categoria: 'proposta', importarTemplate: () => import('../migracao-b13/proposta/carta-apresentacao/template.js'), importarCatalogo: () => import('../migracao-b13/proposta/carta-apresentacao/contexto.js') },
  { codigo: 'carta-negociacao', categoria: 'proposta', importarTemplate: () => import('../migracao-b13/proposta/carta-negociacao/template.js'), importarCatalogo: () => import('../migracao-b13/proposta/carta-negociacao/contexto.js') },
  { codigo: 'comparativo-planos', categoria: 'proposta', importarTemplate: () => import('../migracao-b13/proposta/comparativo-planos/template.js'), importarCatalogo: () => import('../migracao-b13/proposta/comparativo-planos/contexto.js') },
  { codigo: 'escopo-atendimento', categoria: 'proposta', importarTemplate: () => import('../migracao-b13/proposta/escopo-atendimento/template.js'), importarCatalogo: () => import('../migracao-b13/proposta/escopo-atendimento/contexto.js') },
  { codigo: 'estudo-comercial', categoria: 'proposta', importarTemplate: () => import('../migracao-b13/proposta/estudo-comercial/template.js'), importarCatalogo: () => import('../migracao-b13/proposta/estudo-comercial/contexto.js') },
  { codigo: 'orcamento-simplificado', categoria: 'proposta', importarTemplate: () => import('../migracao-b13/proposta/orcamento-simplificado/template.js'), importarCatalogo: () => import('../migracao-b13/proposta/orcamento-simplificado/contexto.js') },
  { codigo: 'simulacao-financeira', categoria: 'proposta', importarTemplate: () => import('../migracao-b13/proposta/simulacao-financeira/template.js'), importarCatalogo: () => import('../migracao-b13/proposta/simulacao-financeira/contexto.js') },

  /* ── recibo (8 novos: 7 migracao-b13 + 1 piloto-b13) ─────────────────── */
  { codigo: 'cobranca', categoria: 'recibo', importarTemplate: () => import('../migracao-b13/recibo/cobranca/template.js'), importarCatalogo: () => import('../migracao-b13/recibo/cobranca/contexto.js') },
  { codigo: 'demonstrativo-financeiro', categoria: 'recibo', importarTemplate: () => import('../migracao-b13/recibo/demonstrativo-financeiro/template.js'), importarCatalogo: () => import('../migracao-b13/recibo/demonstrativo-financeiro/contexto.js') },
  { codigo: 'fatura-servicos', categoria: 'recibo', importarTemplate: () => import('../migracao-b13/recibo/fatura-servicos/template.js'), importarCatalogo: () => import('../migracao-b13/recibo/fatura-servicos/contexto.js') },
  { codigo: 'nota-debito', categoria: 'recibo', importarTemplate: () => import('../migracao-b13/recibo/nota-debito/template.js'), importarCatalogo: () => import('../migracao-b13/recibo/nota-debito/contexto.js') },
  { codigo: 'prestacao-contas', categoria: 'recibo', importarTemplate: () => import('../migracao-b13/recibo/prestacao-contas/template.js'), importarCatalogo: () => import('../migracao-b13/recibo/prestacao-contas/contexto.js') },
  { codigo: 'recibo-pagamento-prestador', categoria: 'recibo', importarTemplate: () => import('../migracao-b13/recibo/recibo-pagamento-prestador/template.js'), importarCatalogo: () => import('../migracao-b13/recibo/recibo-pagamento-prestador/contexto.js') },
  { codigo: 'reembolso', categoria: 'recibo', importarTemplate: () => import('../migracao-b13/recibo/reembolso/template.js'), importarCatalogo: () => import('../migracao-b13/recibo/reembolso/contexto.js') },
  { codigo: 'recibo-pagamento', categoria: 'recibo', importarTemplate: () => import('../piloto-b13/recibo-pagamento/template.js'), importarCatalogo: () => import('../piloto-b13/recibo-pagamento/contexto.js') },
]);
