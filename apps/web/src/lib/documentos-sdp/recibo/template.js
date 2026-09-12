/**
 * Recibo v1.0 — sentinela 5/5 da SDP (DDS-1 · B11)
 *
 * MESMA REGRA FUNDAMENTAL do B10/B11 (ver `ata-reuniao/template.js`,
 * `contrato/template.js`, `proposta-comercial/template.js`, `pad/template.js`):
 * árvore semântica construída EXCLUSIVAMENTE via DocumentBuilder
 * (`@/lib/sdp`). Nenhum HTML/CSS/layout/componente próprio.
 *
 * TODOS os dados variáveis usam Placeholders oficiais (`{{recibo.*}}`) —
 * nenhum valor de negócio hardcoded.
 *
 * ESTRUTURA — documento CURTO de PÁGINA ÚNICA, dados financeiros, rodapé
 * ancorado (SC-GLD-01/03 — "Recibo: página única, rodapé ancorado" · SC-PRT-03):
 * Identificação do Recibo · Dados do Pagador · Valores · Declaração de
 * Quitação · Assinaturas. Deliberadamente enxuto — nenhuma seção
 * dispensável (um recibo real cabe em uma página).
 *
 * COBERTURA DA MATRIZ COMPONENTE × SENTINELA (05 §5) exigida para o Recibo:
 * DocHeader/DocFooter ● · Section/Paragraph ● · Field/FieldGroup ● · Table ●
 * · SignatureBlock ● · Callout ○ (usada) · ListBlock — · Cover — · Badge —
 * · RevisionHistory — · PageBreak/Divider — (nenhum destes cinco é usado —
 * não se aplica a um documento financeiro de página única).
 */
import { criarBuilder } from '@/lib/sdp';

export const RECIBO_CODIGO = 'recibo';
export const RECIBO_NOME = 'Recibo';
export const RECIBO_CATEGORIA = 'financeiro';

/**
 * Constrói a árvore semântica do Recibo v1.0. Função pura: nenhuma leitura
 * de banco, nenhum conhecimento de empresa (marca só entra via slots da
 * Brand Layer em tempo de render/geração — SC-FUND-02/SC-ARQ-06).
 */
export function construirArvoreRecibo() {
  const builder = criarBuilder({ template: RECIBO_CODIGO, categoria: RECIBO_CATEGORIA });

  builder.Header({ variante: 'compacta' });

  // 1 — Identificação do Recibo
  // SDP-PO-013 rodada 20: o Recibo mantém a exceção documentada no cabeçalho
  // deste arquivo (05 §5 — matriz componente×sentinela, coberta por
  // recibo.test.js "cobre a matriz..."): "documento CURTO de página única"
  // ("deliberadamente enxuto") — FieldGroup é explicitamente NÃO aplicável
  // aqui (contrato de teste já congelado exige tipos.has('FieldGroup') ===
  // false). O padrão "cartão" desta rodada se aplica aos demais 4 tipos de
  // documento SDP; o Recibo, por desenho, permanece na lista simples.
  builder.Section('Identificação do Recibo', { nivel: 1, numerada: true });
  builder
    .Field('Nº do Recibo', '{{recibo.numero}}', { obrigatorio: true })
    .Field('Data de Emissão', '{{recibo.dataEmissao}}', { tipoDado: 'data', obrigatorio: true })
    .Field('Referente a', '{{recibo.referenteA}}', { obrigatorio: true })
    .Field('Competência', '{{recibo.competencia}}', { obrigatorio: false });

  // 2 — Dados do Pagador
  builder.Section('Dados do Pagador', { nivel: 1, numerada: true });
  builder
    .Field('Nome / Razão Social', '{{recibo.pagadorNome}}', { obrigatorio: true })
    .Field('CPF / CNPJ', '{{recibo.pagadorDocumento}}', { tipoDado: 'cpfCnpj', obrigatorio: false });

  // 3 — Valores
  builder.Section('Valores', { nivel: 1, numerada: true });
  builder
    .Table({
      colunas: [
        { chave: 'descricao', rotulo: 'Descrição' },
        { chave: 'valor', rotulo: 'Valor', tipoDado: 'moeda', alinhamento: 'fim' },
      ],
      linhas: '{{recibo.itens}}',
    })
    .Field('Valor Total', '{{recibo.valorTotal}}', { tipoDado: 'moeda', obrigatorio: true })
    .Field('Valor por Extenso', '{{recibo.valorExtenso}}', { obrigatorio: false });

  // 4 — Declaração de Quitação
  builder.Section('Declaração de Quitação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'Paragraph',
    props: { conteudo: 'Recebemos de {{recibo.pagadorNome}} a quantia de {{recibo.valorTotal}} ({{recibo.valorExtenso}}), referente a {{recibo.referenteA}}, dando plena, geral e irrevogável quitação, para nada mais reclamar sobre o valor e o período aqui descritos.' },
  });
  builder.Callout('nota', 'Este recibo comprova exclusivamente o recebimento do valor aqui descrito — não substitui nota fiscal ou documento fiscal equivalente, quando exigido.');

  // 5 — Assinaturas
  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{recibo.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });

  return builder.build();
}
