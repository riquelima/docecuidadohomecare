/**
 * B13 · Fase 3 (Batch 1 — Contrato) — Contrato Particular de Prestação de
 * Serviços (categoria `contrato`, RE-AUTORIA MANUAL conforme G-10.2 §6.1).
 * Árvore construída EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) —
 * zero HTML/CSS próprios. Conteúdo fielmente re-autorado a partir do
 * template legado real (`legado.js`, banco vivo id `sebuf72dszvcg7c`).
 *
 * Achado do lote corrigido nesta re-autoria (documentado em legado.js):
 * razão social/CNPJ/representante da CONTRATADA estavam hardcoded no HTML
 * legado (antipadrão vedado por SC-FUND-02/CT-03) — aqui usam
 * exclusivamente `{{empresa.*}}` e o slot automático `{ papel: 'empresa' }`
 * do SignatureBlock. O witness fixo "William Galeno Mansur" (nome próprio,
 * não dado de negócio variável) é preservado como literal no signatário,
 * fielmente ao legado — único caso deste tipo no lote.
 *
 * SDP Publishing (2026-07-17) — migrado de `criarBuilder()` cru para
 * `montarDocumento()` (Smart Layout Engine, perfil `contrato` — v1.2), para
 * que o documento passe a usar o DocHeader/DocFooter v1.2 (identificação do
 * documento + data de geração) e as regras editoriais já configuradas na
 * SDP Configuration Fase 1 — sem alterar Semantic Tree/Smart Layout/
 * Component Library/DocumentBuilder/Render Engine/DocHeader/DocFooter em si.
 * Duas decisões de fidelidade, tomadas para não regredir nenhum
 * comportamento hoje testado (`migracao.test.js`):
 *  1. "Assinaturas" é montado como nó literal DENTRO de `secoes` (não via o
 *     parâmetro `signatarios` de `montarDocumento`), porque o perfil
 *     `contrato` fixa `signature.layoutGrupo: 'empilhado'` — o legado (e o
 *     teste) exigem `'lado-a-lado'`. Passar por fora preserva o layout
 *     original exatamente.
 *  2. "Histórico de Revisões" NÃO é montado manualmente aqui: o perfil
 *     `contrato` tem `revisionHistory.incluir: true`, então
 *     `montarDocumento()` já adiciona essa seção automaticamente ao final
 *     (mesmo título, mesmo nó `RevisionHistory` vazio/automático) — montá-la
 *     também à mão duplicaria a seção. Único efeito colateral, cosmético e
 *     aceito: a seção passa a ser numerada (`numerada: true`, padrão do
 *     Smart Layout Engine) em vez de não numerada como antes.
 * A "assinatura destacada" (quebra de página antes de Assinaturas) é obtida
 * via `secoes[].quebraAntes`, lendo o valor já configurado em
 * `regrasEditoriais.assinatura.quebraAntes` do perfil — sem hardcodar.
 */
import { montarDocumento, resolverPerfil } from '@/lib/sdp';

export const CODIGO = 'contrato-particular-servicos';
export const NOME = 'Contrato Particular de Prestação de Serviços';
export const CATEGORIA = 'contrato';

export function construirArvore() {
  const perfil = resolverPerfil(CATEGORIA);
  const assinaturaDestacada = !!perfil.regrasEditoriais.assinatura?.quebraAntes;

  return montarDocumento(CATEGORIA, {
    template: CODIGO,
    // Fase 4 (Campanha DDS Coverage 100%, 2026-07-21): MetadataBar — perfil
    // `contrato` já admite o componente (estrutura.metadataBar.permitido;
    // matriz de compatibilidade da Component Library marca "obrigatorio"
    // para Contrato), só nunca tinha sido fornecido por este template.
    // `responsavel`/`ultimaRevisao`/`status` ficam de fora: o namespace
    // `contratoParticularServicos` não modela esses dados — nada inventado.
    metadados: {
      codigo: '{{contratoParticularServicos.numero}}',
      versao: '1.0',
      categoria: 'Contratual',
      classificacao: 'Uso Interno',
      emissao: '{{contratoParticularServicos.dataGeracao}}',
    },
    secoes: [
      {
        titulo: 'Identificação',
        numerada: false,
        conteudo: [
          { tipo: 'Field', props: { rotulo: 'Contrato n.º', valor: '{{contratoParticularServicos.numero}}', obrigatorio: true } },
          { tipo: 'Field', props: { rotulo: 'Ano', valor: '{{contratoParticularServicos.ano}}', obrigatorio: true } },
        ],
      },
      {
        titulo: 'Partes',
        numerada: false,
        conteudo: [
          {
            tipo: 'FieldGroup',
            props: { titulo: 'Contratada', colunas: 2 },
            filhos: [
              { tipo: 'Field', props: { rotulo: 'Razão Social', valor: '{{empresa.razaoSocial}}', obrigatorio: true } },
              { tipo: 'Field', props: { rotulo: 'CNPJ', valor: '{{empresa.cnpj}}', tipoDado: 'cpfCnpj', obrigatorio: true } },
              { tipo: 'Field', props: { rotulo: 'Sede', valor: '{{empresa.endereco}}', tipoDado: 'endereco' } },
            ],
          },
          {
            tipo: 'FieldGroup',
            props: { titulo: 'Contratante', colunas: 2 },
            filhos: [
              { tipo: 'Field', props: { rotulo: 'Nome', valor: '{{contratoParticularServicos.responsavelNome}}', obrigatorio: true } },
              { tipo: 'Field', props: { rotulo: 'Residente em', valor: '{{contratoParticularServicos.responsavelEndereco}}', tipoDado: 'endereco' } },
              // BUG-COM-017 (Campanha de Robustez v1.1, Fase 3, 2026-07-21):
              // CPF do responsável era obrigatorio:true, mas
              // `cpf_responsavel_financeiro` é campo OPCIONAL no cadastro real
              // do Contrato (ContratoFormModal.jsx — sem `required`, sem
              // validação). Levantamento no banco: 61 de 61 Contratos
              // Assinado/Vigente (100%) estão com este campo vazio — ou seja,
              // NENHUM Contrato do sistema jamais conseguiu gerar Word/PDF
              // (fail-closed do Placeholder Engine, B5, abortando por um
              // campo que a própria tela nunca exigiu). Mesmo padrão do fix
              // histórico do RG logo abaixo (BUG-003/B15): tornar opcional
              // aqui, não inventar obrigatoriedade que não existe no domínio.
              // Quando/se o cadastro passar a exigir CPF do responsável,
              // reavaliar (ver DECISOES_PENDENTES.md).
              { tipo: 'Field', props: { rotulo: 'CPF', valor: '{{contratoParticularServicos.responsavelCpf}}', tipoDado: 'cpfCnpj', obrigatorio: false } },
              // BUG-003 (homologação B15, 2026-07-17): RG do responsável NÃO é
              // obrigatório — decisão temporária do PO. Não existe hoje campo de
              // RG no cadastro de responsável/cliente, e o consumidor real
              // (ContratoViewModal.jsx/workflowExecutor.js) sempre envia string
              // vazia para este placeholder. Marcá-lo obrigatório bloqueava
              // 100% das gerações de contrato (fail-closed do Placeholder
              // Engine, B5). Quando o campo/fluxo de RG existir no domínio,
              // reavaliar se volta a ser obrigatório (ver DECISOES_PENDENTES.md).
              { tipo: 'Field', props: { rotulo: 'RG', valor: '{{contratoParticularServicos.responsavelRg}}', obrigatorio: false } },
            ],
          },
          { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{contratoParticularServicos.pacienteNome}}', obrigatorio: true } },
          { tipo: 'Field', props: { rotulo: 'Endereço de Atendimento', valor: '{{contratoParticularServicos.pacienteEndereco}}', tipoDado: 'endereco' } },
        ],
      },
      {
        titulo: 'I. Do Objeto do Contrato',
        numerada: false,
        conteudo: [
          { tipo: 'Paragraph', props: { conteudo: 'O presente instrumento tem por objeto a intermediação de mão de obra de parceiros e profissionais autônomos devidamente capacitados para prestar apoio e assistência ao(à) paciente {{contratoParticularServicos.pacienteNome}} em domicílio, conforme as necessidades do CONTRATANTE e do PACIENTE. Os profissionais deverão ser habilitados, treinados e registrados no COREN, quando aplicável.' } },
          { tipo: 'Paragraph', props: { conteudo: 'Parágrafo Primeiro: Os serviços serão realizados no endereço indicado, com escalas e revezamentos organizados conforme orientações do CONTRATANTE, sem caracterização de subordinação hierárquica.' } },
          { tipo: 'Paragraph', props: { conteudo: 'Parágrafo Segundo: O presente contrato é de natureza civil, não gerando vínculo empregatício entre as partes ou com os profissionais parceiros.' } },
        ],
      },
      {
        titulo: 'II. Especificação dos Serviços',
        numerada: false,
        conteudo: [
          { tipo: 'Paragraph', props: { conteudo: 'A CONTRATADA compromete-se a indicar profissionais autônomos qualificados, organizar as escalas mediante solicitação do CONTRATANTE, e acompanhar o andamento dos serviços, sem que isso implique gestão direta sobre os profissionais.' } },
        ],
      },
      {
        titulo: 'III. Obrigações da Contratada',
        numerada: false,
        conteudo: [
          {
            tipo: 'ListBlock',
            props: {
              ordenada: true,
              itens: [
                'Indicar profissionais capacitados e acompanhar a prestação dos serviços.',
                'Cumprir normas de segurança e orientações legais.',
                'Gerir logisticamente o atendimento, sem ingerência na execução pessoal dos serviços.',
                'Recolher os tributos incidentes.',
                'Responsabilizar-se pelo repasse dos honorários aos profissionais.',
              ],
            },
          },
        ],
      },
      {
        titulo: 'IV. Obrigações da Contratante',
        numerada: false,
        conteudo: [
          {
            tipo: 'ListBlock',
            props: {
              ordenada: true,
              itens: [
                'Disponibilizar condições materiais para a prestação dos serviços.',
                'Realizar os pagamentos acordados.',
                'Não contratar diretamente os profissionais indicados, sob pena de multa e responsabilidade trabalhista.',
              ],
            },
          },
        ],
      },
      {
        titulo: 'V. Preço e Forma de Pagamento',
        numerada: false,
        conteudo: [
          { tipo: 'Field', props: { rotulo: 'Carga Horária Diária', valor: '{{contratoParticularServicos.cargaHoraria}}' } },
          { tipo: 'Field', props: { rotulo: 'Valor Mensal', valor: '{{contratoParticularServicos.valorMensal}}', tipoDado: 'moeda', obrigatorio: true } },
          { tipo: 'Field', props: { rotulo: 'Forma de Cobrança', valor: '{{contratoParticularServicos.formaCobranca}}' } },
          { tipo: 'Paragraph', props: { conteudo: 'O pagamento será efetuado pelo CONTRATANTE à CONTRATADA, de acordo com as condições e periodicidade estabelecidas neste contrato.' } },
          { tipo: 'Field', props: { rotulo: 'Acréscimo por plantão em feriado', valor: '{{contratoParticularServicos.valorDiario}}', tipoDado: 'moeda' } },
          { tipo: 'Callout', props: { tipo: 'info', conteudo: 'Excepcionalmente, os plantões realizados em feriados e nos dias 24/12 (noturno), 25/12 (diurno e noturno), 31/12 (noturno) e 1º/01 (diurno e noturno) terão o acréscimo acima por plantão, além do valor base estipulado.' } },
          { tipo: 'Paragraph', props: { conteudo: 'No primeiro mês de vigência deste contrato, o CONTRATANTE deverá adiantar 50% (cinquenta por cento) do valor correspondente. Em caso de necessidade de plantões extras, solicitados pelo CONTRATANTE, o mesmo valor de acréscimo por período de 12 horas será aplicado, com o pagamento ocorrendo no ciclo subsequente.' } },
          { tipo: 'Paragraph', props: { conteudo: 'Valores reajustados anualmente pelo IPCA.' } },
        ],
      },
      {
        titulo: 'VI. Prazo',
        numerada: false,
        conteudo: [
          { tipo: 'Paragraph', props: { conteudo: 'Este contrato tem duração de 12 (doze) meses e será renovado automaticamente a cada ciclo, salvo manifestação de cancelamento por escrito com 60 (sessenta) dias de antecedência do término.' } },
          { tipo: 'Paragraph', props: { conteudo: 'Em caso de óbito do paciente, a CONTRATANTE deverá realizar o pagamento somente dos plantões do mês vigente do contrato, encerrando o mesmo automaticamente.' } },
          { tipo: 'Field', props: { rotulo: 'Início dos Serviços', valor: '{{contratoParticularServicos.dataInicio}}', tipoDado: 'data', obrigatorio: true } },
        ],
      },
      {
        titulo: 'VII. Rescisão e Penalidades',
        numerada: false,
        quebra: 'evitar-interna',
        conteudo: [
          { tipo: 'Paragraph', props: { conteudo: 'A rescisão deste contrato sem justa causa implicará multa compensatória de 10% (dez por cento) do valor das parcelas vincendas, salvo manifestação de cancelamento por escrito com antecedência mínima acordada entre as partes.' } },
          { tipo: 'Paragraph', props: { conteudo: 'É vedada a contratação direta, pela parte contratante, de profissionais indicados pela contratada, sob pena de multa equivalente a três vezes o valor anual do contrato.' } },
          { tipo: 'Paragraph', props: { conteudo: 'Em caso de atraso no pagamento contratado na Cláusula V e encargos convencionais, serão cobrados juros de mora de 1% (um por cento) ao mês e multa de 2% (dois por cento) sobre a importância devida, além de correção monetária com base no índice IPCA.' } },
          { tipo: 'Paragraph', props: { conteudo: 'O não pagamento na data acordada poderá implicar na suspensão dos serviços, mediante prévia notificação, até a regularização dos valores pendentes.' } },
        ],
      },
      {
        titulo: 'VIII. Condições Gerais',
        numerada: false,
        conteudo: [
          {
            tipo: 'Section',
            props: { titulo: '1 - Ausência de Vínculo Empregatício', nivel: 2, numerada: false },
            filhos: [{ tipo: 'Paragraph', props: { conteudo: 'Fica expressamente estabelecido que não há, nem haverá, qualquer vínculo empregatício entre o CONTRATANTE e os profissionais indicados ou intermediados pela {{empresa.nome}}, sendo a relação contratual firmada de natureza exclusivamente civil.' } }],
          },
          {
            tipo: 'Section',
            props: { titulo: '2 - Sigilo e Confidencialidade', nivel: 2, numerada: false },
            filhos: [{ tipo: 'Paragraph', props: { conteudo: 'A CONTRATADA compromete-se a manter sigilo absoluto sobre todas as informações, dados pessoais, condições de saúde, rotinas e demais aspectos relativos ao CONTRATANTE e ao paciente atendido, obrigando-se a garantir que seus colaboradores e profissionais também o façam, sob pena de responsabilidade legal.' } }],
          },
          {
            tipo: 'Section',
            props: { titulo: '3 - Responsabilidade Tributária', nivel: 2, numerada: false },
            filhos: [{ tipo: 'Paragraph', props: { conteudo: 'É de inteira responsabilidade da CONTRATADA o recolhimento de todos os tributos, encargos fiscais, trabalhistas, previdenciários e demais obrigações legais decorrentes da execução do presente contrato, não podendo ser imputado ao CONTRATANTE qualquer ônus nesse sentido.' } }],
          },
          {
            tipo: 'Section',
            props: { titulo: '4 - Caráter Irrevogável e Irretratável', nivel: 2, numerada: false },
            filhos: [{ tipo: 'Paragraph', props: { conteudo: 'O presente contrato é celebrado em caráter irrevogável e irretratável, obrigando as partes por si e seus sucessores, salvo por rescisão nos termos aqui previstos.' } }],
          },
          {
            tipo: 'Section',
            props: { titulo: '5 - Isenção de Responsabilidade por Pertences Pessoais', nivel: 2, numerada: false },
            filhos: [
              { tipo: 'Paragraph', props: { conteudo: 'A {{empresa.nome}} não se responsabiliza por furtos, perdas, extravios ou qualquer tipo de desaparecimento de objetos pessoais, valores, joias, documentos ou bens localizados no ambiente onde os serviços forem prestados. A guarda e vigilância dos pertences são de responsabilidade exclusiva do CONTRATANTE e/ou de seus familiares.' } },
              { tipo: 'Paragraph', props: { conteudo: 'Excetua-se desta isenção a hipótese em que ficar comprovado, mediante apuração formal e evidências inequívocas, que o ato foi praticado por profissional vinculado e intermediado diretamente pela {{empresa.nome}}.' } },
            ],
          },
        ],
      },
      {
        titulo: 'IX – Autorização de Uso de Imagem',
        numerada: false,
        conteudo: [
          { tipo: 'Paragraph', props: { conteudo: 'O(a) Paciente e/ou seu Responsável Legal autoriza, de forma livre e informada, a {{empresa.nome}} a utilizar imagens, vídeos e demais registros captados durante o atendimento domiciliar, exclusivamente para fins institucionais e de divulgação em seu site, redes sociais e materiais promocionais. A utilização será realizada em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), podendo esta autorização ser revogada a qualquer tempo mediante solicitação expressa.' } },
        ],
      },
      {
        titulo: 'X. Foro',
        numerada: false,
        conteudo: [
          { tipo: 'Paragraph', props: { conteudo: 'Fica eleito o foro da Comarca de Ribeirão Preto/SP, para dirimir as eventuais dúvidas oriundas do não cumprimento do presente instrumento contratual, com renúncia expressa por qualquer outro, por mais privilegiado que seja.' } },
        ],
      },
      {
        titulo: 'XI. Fechamento',
        numerada: false,
        conteudo: [
          { tipo: 'Paragraph', props: { conteudo: 'E por estarem assim justos e contratados, assinam o presente instrumento em 02 (duas) vias de igual teor, juntamente com 02 (duas) testemunhas.' } },
        ],
      },
      {
        titulo: 'Assinaturas',
        numerada: false,
        quebraAntes: assinaturaDestacada,
        conteudo: [
          { tipo: 'SignatureBlock', props: { signatarios: '{{contratoParticularServicos.signatarios}}', layoutGrupo: 'lado-a-lado' } },
        ],
      },
      // "Histórico de Revisões" NÃO entra aqui — o perfil `contrato` tem
      // revisionHistory.incluir:true, então montarDocumento() já adiciona
      // essa seção automaticamente após Assinaturas (ver comentário de topo).
    ],
  }, {
    headerOpcoes: {
      documento: { nome: NOME, categoria: 'Contratual' },
    },
    footerOpcoes: {
      documento: { nome: NOME, codigo: CODIGO },
      dataGeracao: '{{contratoParticularServicos.dataGeracao}}',
    },
  });
}
