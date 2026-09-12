/**
 * Proposta Comercial v1.0 — sentinela 3/5 da SDP (DDS-1 · B11)
 *
 * MESMA REGRA FUNDAMENTAL do B10/B11 (ver `ata-reuniao/template.js` e
 * `contrato/template.js`): árvore semântica construída EXCLUSIVAMENTE via
 * DocumentBuilder (`@/lib/sdp`). Nenhum HTML/CSS/layout/componente próprio.
 *
 * TODOS os dados variáveis usam Placeholders oficiais (`{{proposta.*}}`) —
 * nenhum valor de negócio hardcoded. Textos de escopo/condições comerciais
 * (marketing/procedimento padrão) são texto PROCEDIMENTAL FIXO do template
 * — mesmo padrão normativo já usado pela Ata (B10) e pelo Contrato (B11).
 *
 * ESTRUTURA — documento comercial com CAPA (Cover) + tabela de valores
 * (SC-GLD-01/03): Identificação · Atendimento Proposto · Escopo dos Serviços
 * · Itens e Valores (tabela extensa — quebra entre páginas, SC-PRT-06) ·
 * Condições Comerciais · Responsável Financeiro · Observações · Validade e
 * Aceite · Assinaturas.
 *
 * COBERTURA DA MATRIZ COMPONENTE × SENTINELA (05 §5) exigida para a
 * Proposta: DocHeader/DocFooter ● · Section/Paragraph ● · Cover ● · Table ●
 * · PageBreak/Divider ● · ListBlock ○ (usada) · Field ○ (usado) · Callout ○
 * (usada) · SignatureBlock ○ (usada) · Badge — (não usada) · RevisionHistory
 * — (não se aplica a este documento — proposta não é documento controlado
 * por histórico de revisões, diferente de Ata/Contrato/PAD).
 */
import { criarBuilder } from '@/lib/sdp';

export const PROPOSTA_CODIGO = 'proposta-comercial';
export const PROPOSTA_NOME = 'Proposta Comercial';
export const PROPOSTA_CATEGORIA = 'comercial';

/**
 * Constrói a árvore semântica da Proposta Comercial v1.0. Função pura:
 * nenhuma leitura de banco, nenhum conhecimento de empresa (marca só entra
 * via slots da Brand Layer em tempo de render/geração — SC-FUND-02/SC-ARQ-06).
 */
export function construirArvoreProposta() {
  const builder = criarBuilder({ template: PROPOSTA_CODIGO, categoria: PROPOSTA_CATEGORIA });

  // SDP-PO-012 (rodada de acabamento visual — correção 1 do PO): o cabeçalho
  // repetido em toda página deve mostrar o TÍTULO DO DOCUMENTO em destaque
  // (logo + título, nunca "Doce Cuidado Home Care" como texto principal — a
  // fantasia já aparece no conteúdo institucional e no rodapé). O prop
  // `documento` é o mecanismo JÁ DOCUMENTADO para isto desde a v1.1 do
  // DocHeader (component-library.js, ficha.propriedades.documento e o
  // próprio `exemplo` do componente usam exatamente este padrão para
  // Contrato) — nunca existia um chamador real que o usasse; corrigido aqui
  // e na hierarquia visual da porta (html.js/docx.js/structural-stylesheet),
  // de forma genérica (qualquer template que passe `documento` ganha o
  // mesmo tratamento — nenhum CSS específico de Proposta).
  builder.Header({ variante: 'padrao', documento: { nome: 'Proposta Comercial de Assistência Domiciliar' } });

  // Capa (Cover) — primeiro nó de conteúdo, obrigatório (05 §2.7 · matriz §5 ●).
  builder.anexar({
    tipo: 'Cover',
    props: {
      titulo: 'Proposta Comercial de Prestação de Serviços de Home Care',
      subtitulo: '{{proposta.tipoAtendimento}}',
      destinatario: '{{proposta.clienteNome}}',
      data: '{{proposta.dataEmissao}}',
      variante: 'comercial',
    },
  });

  // 1 — Identificação (SDP-PO-013, rodada 20: grade em cartão — padrão
  // definitivo de todos os documentos SDP, ver FieldGroup em builder.js)
  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.FieldGroup([
    { rotulo: 'Nº da Proposta', valor: '{{proposta.numeroProposta}}', obrigatorio: false },
    { rotulo: 'Cliente', valor: '{{proposta.clienteNome}}', obrigatorio: true },
    { rotulo: 'Paciente', valor: '{{proposta.pacienteNome}}', obrigatorio: false },
    { rotulo: 'Data de Emissão', valor: '{{proposta.dataEmissao}}', tipoDado: 'data', obrigatorio: true },
    { rotulo: 'Validade da Proposta', valor: '{{proposta.validade}}', tipoDado: 'data', obrigatorio: false },
  ], { colunas: 3 });

  // 2 — Atendimento Proposto
  builder.Section('Atendimento Proposto', { nivel: 1, numerada: true });
  builder.FieldGroup([
    { rotulo: 'Tipo de Atendimento', valor: '{{proposta.tipoAtendimento}}', obrigatorio: true },
    { rotulo: 'Início Previsto do Atendimento', valor: '{{proposta.inicioPrevisto}}', tipoDado: 'data', obrigatorio: false },
  ], { colunas: 2 });
  builder.anexar({
    tipo: 'Paragraph',
    props: { conteudo: 'A presente proposta descreve as condições comerciais para a prestação de serviços de home care ao paciente {{proposta.pacienteNome}}, na modalidade {{proposta.tipoAtendimento}}.' },
  });

  // 3 — Escopo dos Serviços
  builder.Section('Escopo dos Serviços', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Seleção e alocação de profissional qualificado, conforme a modalidade contratada.',
        'Supervisão técnica periódica da equipe assistencial.',
        'Suporte operacional para substituição em caso de afastamento do profissional.',
        'Canal de atendimento dedicado para dúvidas e ajustes durante a vigência.',
      ],
    },
  });

  builder.PageBreak();

  // 4 — Itens e Valores (tabela extensa — SC-PRT-06, quebra entre páginas)
  builder.Section('Itens e Valores', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'tipo', rotulo: 'Tipo' },
      { chave: 'descricao', rotulo: 'Descrição' },
      { chave: 'quantidade', rotulo: 'Qtd.', alinhamento: 'centro' },
      { chave: 'valorUnitario', rotulo: 'Valor Unitário', tipoDado: 'moeda', alinhamento: 'fim' },
      { chave: 'subtotal', rotulo: 'Subtotal', tipoDado: 'moeda', alinhamento: 'fim' },
    ],
    linhas: '{{proposta.itens}}',
    variante: 'zebrada',
  });

  // 5 — Condições Comerciais
  builder.Section('Condições Comerciais', { nivel: 1, numerada: true });
  builder
    .FieldGroup([
      { rotulo: 'Forma de Precificação', valor: '{{proposta.formaPrecificacao}}', obrigatorio: false },
      { rotulo: 'Valor Mensal Estimado', valor: '{{proposta.valorMensal}}', tipoDado: 'moeda', obrigatorio: false },
      { rotulo: 'Valor no Período', valor: '{{proposta.valorPorPeriodo}}', tipoDado: 'moeda', obrigatorio: false },
    ], { colunas: 3 })
    .Callout('info', 'Os valores desta proposta são estimativas com base nas informações fornecidas até a data de emissão e podem ser ajustados após avaliação técnica presencial.');

  builder.anexar({ tipo: 'Divider', props: { variante: 'padrao' } });

  // 6 — Responsável Financeiro
  builder.Section('Responsável Financeiro', { nivel: 1, numerada: true });
  builder.FieldGroup([
    { rotulo: 'Nome', valor: '{{proposta.responsavelFinanceiroNome}}', obrigatorio: false },
    { rotulo: 'Telefone', valor: '{{proposta.responsavelFinanceiroTelefone}}', tipoDado: 'telefone', obrigatorio: false },
    { rotulo: 'E-mail', valor: '{{proposta.responsavelFinanceiroEmail}}', obrigatorio: false },
  ], { colunas: 3 });

  // 7 — Observações
  builder.Section('Observações', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{proposta.observacoes}}' } });

  // 8 — Validade e Aceite
  builder.Section('Validade e Aceite', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'Paragraph',
    props: { conteudo: 'Esta proposta é válida até a data indicada na seção "Identificação" e não constitui contrato — a formalização do atendimento depende da assinatura do respectivo Contrato de Prestação de Serviços.' },
  });
  builder.Callout('nota', 'Documento de caráter comercial, sem efeito contratual até a assinatura do instrumento definitivo.');

  // 9 — Assinaturas
  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{proposta.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });

  return builder.build();
}
