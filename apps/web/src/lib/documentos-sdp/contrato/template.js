/**
 * Contrato de Prestação de Serviços v1.0 — sentinela 2/5 da SDP (DDS-1 · B11)
 *
 * MESMA REGRA FUNDAMENTAL do B10 (ver `ata-reuniao/template.js`): este
 * arquivo é uma composição da árvore semântica, construída EXCLUSIVAMENTE
 * através do DocumentBuilder da SDP (`@/lib/sdp` — a fachada pública,
 * SC-ARQ-02 · CT-04). Não existe HTML, CSS, layout, cabeçalho, rodapé ou
 * componente próprios aqui. `anexar()` é usado para os tipos de nó que a
 * Document API não expõe como atalho fluente dedicado (FieldGroup, Paragraph,
 * ListBlock, Divider, PageBreak) — mesmo padrão já usado pela Ata (B10).
 *
 * TODOS os dados variáveis usam Placeholders oficiais (`{{contrato.*}}`,
 * `{{empresa.*}}` via CompanyTheme) — nenhum valor de negócio hardcoded. As
 * cláusulas contratuais (texto jurídico-padrão) são texto PROCEDIMENTAL FIXO
 * do template — mesmo padrão normativo já usado pelo `ListBlock` de
 * Encerramento da Ata e pelo exemplo `Callout('nota', 'Documento sem valor
 * fiscal.')` de `04_DOCUMENT_API.md` §2.10: nunca dado de um contrato
 * específico, sempre cláusula-padrão do modelo jurídico.
 *
 * ESTRUTURA — documento longo e MULTIPÁGINA (SC-GLD-01 · SC-GLD-03): Partes
 * Contratantes · Objeto (Cláusula 1ª) · Vigência (2ª) · Condições Financeiras
 * (3ª) · Escopo dos Serviços (4ª) · Obrigações das Partes (5ª) · Rescisão
 * (6ª) · Confidencialidade e Proteção de Dados (7ª) · Disposições Gerais e
 * Foro (8ª) · Histórico de Revisões · Assinaturas.
 *
 * COBERTURA DA MATRIZ COMPONENTE × SENTINELA (05 §5) exigida para o Contrato:
 * DocHeader/DocFooter ● · Section/Paragraph ● · ListBlock ● · Field/FieldGroup
 * ● · Callout ● · SignatureBlock ● · RevisionHistory ● · PageBreak/Divider ●
 * · Table ○ (usada — resumo financeiro) · Cover ○ (não usada nesta versão —
 * um contrato particular não exige capa comercial, diferente da Proposta).
 */
import { criarBuilder } from '@/lib/sdp';

export const CONTRATO_CODIGO = 'contrato';
export const CONTRATO_NOME = 'Contrato de Prestação de Serviços';
export const CONTRATO_CATEGORIA = 'juridico';

/**
 * Constrói a árvore semântica do Contrato v1.0. Função pura: nenhuma leitura
 * de banco, nenhum conhecimento de empresa (marca só entra via slots da
 * Brand Layer em tempo de render/geração — SC-FUND-02/SC-ARQ-06).
 */
export function construirArvoreContrato() {
  const builder = criarBuilder({ template: CONTRATO_CODIGO, categoria: CONTRATO_CATEGORIA });

  builder.Header({ variante: 'padrao' });

  // 1 — Partes Contratantes
  builder.Section('Partes Contratantes', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Contratante', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Nome / Razão Social', valor: '{{contrato.contratanteNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CPF / CNPJ', valor: '{{contrato.contratanteDocumento}}', tipoDado: 'cpfCnpj', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Endereço', valor: '{{contrato.contratanteEndereco}}', tipoDado: 'endereco' } },
      { tipo: 'Field', props: { rotulo: 'Paciente Beneficiário', valor: '{{contrato.pacienteNome}}', obrigatorio: false } },
    ],
  });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Contratada', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Razão Social', valor: '{{empresa.razaoSocial}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CNPJ', valor: '{{empresa.cnpj}}', tipoDado: 'cpfCnpj', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Endereço', valor: '{{empresa.endereco}}', tipoDado: 'endereco' } },
    ],
  });

  // 2 — Cláusula 1ª: Objeto
  builder.Section('Cláusula 1ª — Objeto do Contrato', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'Paragraph',
    props: { conteudo: 'O presente instrumento tem por objeto a prestação, pela CONTRATADA à CONTRATANTE, de serviços de home care na modalidade {{contrato.tipoServico}}, destinados ao paciente {{contrato.pacienteNome}}, conforme as condições e especificações técnicas estabelecidas neste contrato e em seus eventuais anexos.' },
  });

  // 3 — Cláusula 2ª: Vigência
  builder.Section('Cláusula 2ª — Vigência', { nivel: 1, numerada: true });
  builder.FieldGroup([
    { rotulo: 'Início de Vigência', valor: '{{contrato.vigenciaInicio}}', tipoDado: 'data', obrigatorio: true },
    { rotulo: 'Término de Vigência', valor: '{{contrato.vigenciaFim}}', tipoDado: 'data', obrigatorio: false },
  ], { colunas: 2 });
  builder.anexar({
    tipo: 'Paragraph',
    props: { conteudo: 'O presente contrato vigorará pelo prazo acima indicado, renovando-se automaticamente por períodos iguais e sucessivos, salvo manifestação em contrário por qualquer das partes, mediante aviso prévio por escrito com antecedência mínima de 30 (trinta) dias.' },
  });

  // Quebra de página explícita antes do bloco de cláusulas financeiras/operacionais.
  builder.PageBreak();

  // 4 — Cláusula 3ª: Condições Financeiras
  builder.Section('Cláusula 3ª — Condições Financeiras', { nivel: 1, numerada: true });
  builder
    .FieldGroup([
      { rotulo: 'Base de Cálculo', valor: '{{contrato.baseCalculo}}' },
      { rotulo: 'Valor', valor: '{{contrato.valor}}', tipoDado: 'moeda', obrigatorio: true },
      { rotulo: 'Ciclo de Cobrança', valor: '{{contrato.cicloCobranca}}' },
      { rotulo: 'Dia de Vencimento', valor: '{{contrato.diaVencimento}}' },
    ], { colunas: 3 })
    .Table({
      colunas: [
        { chave: 'item', rotulo: 'Item' },
        { chave: 'valor', rotulo: 'Valor', tipoDado: 'moeda', alinhamento: 'fim' },
      ],
      linhas: '{{contrato.resumoFinanceiro}}',
    })
    .Callout('atencao', 'O atraso no pagamento sujeita a CONTRATANTE à incidência de multa de 2% (dois por cento) sobre o valor em aberto, juros de mora de 1% (um por cento) ao mês e correção monetária, sem prejuízo das demais medidas cabíveis.');

  // 5 — Cláusula 4ª: Escopo dos Serviços
  builder.Section('Cláusula 4ª — Escopo dos Serviços', { nivel: 1, numerada: true });
  builder.FieldGroup([
    { rotulo: 'Tipo de Serviço', valor: '{{contrato.tipoServico}}' },
    { rotulo: 'Carga Horária', valor: '{{contrato.cargaHoraria}}' },
    { rotulo: 'Profissional Responsável', valor: '{{contrato.profissionalResponsavel}}', obrigatorio: false },
  ], { colunas: 3 });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Fornecimento de profissional qualificado, conforme a modalidade contratada.',
        'Supervisão técnica periódica da equipe assistencial designada.',
        'Substituição de profissional em caso de afastamento, dentro do prazo operacional acordado.',
        'Comunicação tempestiva à CONTRATANTE sobre intercorrências relevantes ao atendimento.',
      ],
    },
  });

  // 6 — Cláusula 5ª: Obrigações das Partes
  builder.Section('Cláusula 5ª — Obrigações das Partes', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Constituem obrigações da CONTRATANTE, dentre outras previstas neste instrumento:' } });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: true,
      itens: [
        'Efetuar os pagamentos nas datas e condições pactuadas na Cláusula 3ª.',
        'Fornecer informações verídicas e completas sobre o paciente e o ambiente de atendimento.',
        'Comunicar à CONTRATADA, com antecedência razoável, qualquer alteração relevante nas condições do atendimento.',
      ],
    },
  });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Constituem obrigações da CONTRATADA, dentre outras previstas neste instrumento:' } });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: true,
      itens: [
        'Prestar os serviços contratados com zelo técnico e profissional qualificado.',
        'Manter sigilo sobre todas as informações do paciente e da CONTRATANTE (Cláusula 7ª).',
        'Emitir os documentos fiscais e comprobatórios pertinentes à prestação do serviço.',
      ],
    },
  });

  // 7 — Cláusula 6ª: Rescisão
  builder.Section('Cláusula 6ª — Rescisão', { nivel: 1, numerada: true, quebra: 'evitar-interna' });
  builder.anexar({
    tipo: 'Paragraph',
    props: { conteudo: 'O presente contrato poderá ser rescindido por qualquer das partes, mediante notificação por escrito com antecedência mínima de 30 (trinta) dias, sem prejuízo das obrigações já vencidas até a data da rescisão.' },
  });
  builder.anexar({ tipo: 'Divider', props: { variante: 'padrao' } });
  builder.anexar({
    tipo: 'Paragraph',
    props: { conteudo: 'A rescisão imotivada antes do prazo mínimo de permanência, quando pactuado, sujeita a parte infratora ao pagamento de multa proporcional ao período restante, nos termos definidos entre as partes.' },
  });

  // 8 — Cláusula 7ª: Confidencialidade e Proteção de Dados
  builder.Section('Cláusula 7ª — Confidencialidade e Proteção de Dados', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'Paragraph',
    props: { conteudo: 'As partes comprometem-se a tratar os dados pessoais e dados pessoais sensíveis do paciente exclusivamente para os fins deste contrato, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), adotando medidas técnicas e organizacionais adequadas de proteção.' },
  });

  // 9 — Cláusula 8ª: Disposições Gerais e Foro
  builder.Section('Cláusula 8ª — Disposições Gerais e Foro', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'Paragraph',
    props: { conteudo: 'Este contrato obriga as partes e seus sucessores a qualquer título. Alterações somente produzem efeito quando formalizadas por escrito e assinadas por ambas as partes, na forma de aditivo contratual.' },
  });
  builder.Field('Foro', '{{contrato.foro}}', { obrigatorio: false });

  // 10 — Histórico de Revisões
  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory('{{contrato.historicoRevisoes}}', { titulo: 'Histórico de Revisões' });

  // 11 — Assinaturas
  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'Paragraph',
    props: { conteudo: 'E por estarem justas e contratadas, as partes assinam o presente instrumento, obrigando-se por si e por seus sucessores a qualquer título, ao fiel cumprimento do aqui pactuado.' },
  });
  builder.Signature('{{contrato.signatarios}}', { layoutGrupo: 'empilhado' });

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });

  return builder.build();
}
