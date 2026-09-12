/**
 * B13 · Piloto — Proposta Comercial (categoria `proposta`, RE-AUTORIA MANUAL
 * conforme G-10.2 §6.1, mesmo método já homologado nos sentinelas B10/B11).
 * Árvore construída EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) —
 * zero HTML/CSS próprios. Conteúdo das 5 seções fielmente re-autorado a
 * partir do template legado real (`legado.js`, banco vivo id
 * `qaqoneg2mx30eyk`).
 *
 * SDP Publishing (2026-07-17) — migrado de `criarBuilder()` cru para
 * `montarDocumento()` (Smart Layout Engine, perfil `proposta` — v1.2), para
 * ganhar o DocHeader/DocFooter v1.2 (identificação do documento + data de
 * geração) sem alterar Semantic Tree/Smart Layout/Component Library/
 * DocumentBuilder/Render Engine/DocHeader/DocFooter em si. Duas decisões de
 * fidelidade, para não regredir nada hoje coberto por `piloto.test.js`:
 *  1. "Aceite" é montado como nó literal DENTRO de `secoes` (não via o
 *     parâmetro `signatarios` de `montarDocumento`): o perfil `proposta`
 *     fixa `signature.layoutGrupo: 'empilhado'` (o legado exige
 *     'lado-a-lado') e a closure interna do Smart Layout Engine hardcoda o
 *     título da seção como "Assinaturas" — o legado e o teste exigem
 *     "Aceite". Montar por fora preserva título e layout originais.
 *  2. "Histórico de Revisões" é montado manualmente aqui (ao contrário do
 *     Contrato): o perfil `proposta` tem `revisionHistory.incluir: false`
 *     (comercial, sem histórico de revisão formal por padrão), então
 *     `montarDocumento()` NÃO adicionaria essa seção sozinho — precisa vir
 *     de `secoes` para preservar o comportamento atual (a Proposta sempre
 *     teve essa seção no legado).
 * O perfil `proposta` já tem `assinatura.quebraAntes: false` (leitura
 * fluida, sem separação de página) — lido do perfil, não hardcodado, então
 * nenhuma quebra é inserida antes de "Aceite", igual ao comportamento atual.
 */
import { montarDocumento, resolverPerfil } from '@/lib/sdp';

export const CODIGO = 'proposta-comercial'; // renomeado nesta rodada — removido o prefixo `piloto-` (nome interno do piloto B13); ver migration de renomeação e manifesto.js
export const NOME = 'Proposta Comercial';
export const CATEGORIA = 'proposta';

export function construirArvore() {
  const perfil = resolverPerfil(CATEGORIA);
  const assinaturaDestacada = !!perfil.regrasEditoriais.assinatura?.quebraAntes;

  return montarDocumento(CATEGORIA, {
    template: CODIGO,
    // Fase 4 (Campanha DDS Coverage 100%, 2026-07-21): MetadataBar — perfil
    // `proposta` já admite o componente (estrutura.metadataBar.permitido),
    // só nunca tinha sido fornecido por este template. Substitui, pela
    // arquitetura oficial da SDP, a faixa de identidade do legado ("idbar")
    // sem copiar HTML/CSS legado. `responsavel`/`ultimaRevisao`/`status` são
    // opcionais e ficam de fora: o namespace `propostaComercial` não modela
    // "usuário do sistema que gerou o documento" — nenhum dado inventado.
    metadados: {
      codigo: '{{propostaComercial.numero}}',
      versao: '1.0',
      categoria: 'Comercial',
      classificacao: 'Uso Interno',
      emissao: '{{propostaComercial.dataEmissao}}',
    },
    secoes: [
      {
        titulo: 'Identificação',
        numerada: false,
        conteudo: [
          {
            // Fase 3 (Campanha DDS Coverage 100%, 2026-07-21): FieldGroup
            // variante "tabela", colunas: 2 — substituiu, pela arquitetura
            // oficial da SDP, a grade 2x2 do legado ("doc-5w2h"), sem copiar
            // HTML/CSS legado nem criar componente novo (SC-ARQ-04).
            // SDP-PO-013 (rodada 20, cartão definitivo — referência visual
            // homologada pelo PO, 13/08/2026): "tabela" (grade com linhas)
            // vira "padrao" (cartão arredondado) — mesmo componente
            // `.doc-fieldgroup`, só a variante visual muda; nenhum node
            // type novo. A árvore VIVA (Template Registry) recebe o mesmo
            // ajuste via migração direta (ver e2e-campanha/38-*.mjs) —
            // republicar por cima deste arquivo reverteria correções
            // aplicadas depois na árvore publicada (guard anti-deriva).
            tipo: 'FieldGroup',
            props: { colunas: 2, variante: 'padrao' },
            filhos: [
              { tipo: 'Field', props: { rotulo: 'Número', valor: '{{propostaComercial.numero}}', obrigatorio: true } },
              { tipo: 'Field', props: { rotulo: 'Emissão', valor: '{{propostaComercial.dataEmissao}}', tipoDado: 'data' } },
              { tipo: 'Field', props: { rotulo: 'Validade', valor: '{{propostaComercial.validade}}', tipoDado: 'data' } },
              { tipo: 'Field', props: { rotulo: 'Início Previsto', valor: '{{propostaComercial.inicioPrevisto}}', tipoDado: 'data' } },
            ],
          },
        ],
      },
      {
        // CT-01..03/SC-FUND-01: nome de marca literal em título é PROIBIDO no
        // núcleo agnóstico; substituído por rótulo neutro (nome real só via
        // {{empresa.nome}} no corpo).
        titulo: 'Sobre a Prestadora de Serviços',
        numerada: true,
        conteudo: [
          { tipo: 'Paragraph', props: { conteudo: 'Na {{empresa.nome}}, oferecemos atendimento domiciliar com dedicação e acolhimento, por meio de equipe especializada e disponível 24 horas por dia. Nossos serviços são planejados de forma individualizada, considerando as particularidades, rotinas e necessidades de cada paciente e de seus familiares.' } },
          {
            tipo: 'ListBlock',
            props: {
              ordenada: false,
              itens: [
                'Gerenciamento e administração correta de medicamentos',
                'Presença constante e companhia afetuosa',
                'Cuidados com a higiene pessoal e bem-estar',
                'Manutenção e organização do espaço do paciente',
                'Acompanhamento em exames, consultas médicas e internações',
                'Suporte à locomoção e mudanças de posição',
                'Apoio e orientação aos familiares',
                'Promoção de atividades recreativas e sociais',
              ],
            },
          },
        ],
      },
      {
        titulo: 'Dados do Cliente',
        numerada: true,
        conteudo: [
          {
            // Fase 3 (Campanha DDS Coverage 100%, 2026-07-21): variante
            // "tabela", colunas: 1 — substitui a tabela sombreada de
            // cadastro do legado ("doc-table--cadastro") pela arquitetura
            // oficial da SDP. Sem título de grupo (a Section já titula
            // "Dados do Cliente" — mesma composição do legado, que também
            // não duplica o rótulo).
            tipo: 'FieldGroup',
            props: { colunas: 1, variante: 'padrao' },
            filhos: [
              { tipo: 'Field', props: { rotulo: 'Cliente', valor: '{{propostaComercial.cliente}}', obrigatorio: true } },
              { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{propostaComercial.paciente}}', obrigatorio: true } },
              { tipo: 'Field', props: { rotulo: 'Responsável Financeiro', valor: '{{propostaComercial.responsavelFinanceiroNome}}' } },
              { tipo: 'Field', props: { rotulo: 'Telefone', valor: '{{propostaComercial.responsavelFinanceiroTelefone}}', tipoDado: 'telefone' } },
              { tipo: 'Field', props: { rotulo: 'E-mail', valor: '{{propostaComercial.responsavelFinanceiroEmail}}' } },
            ],
          },
        ],
      },
      {
        titulo: 'Serviço e Precificação',
        numerada: true,
        conteudo: [
          {
            tipo: 'Table',
            props: {
              colunas: [
                { chave: 'descricao', rotulo: 'Descrição' },
                { chave: 'periodicidade', rotulo: 'Periodicidade' },
                { chave: 'plantoes', rotulo: 'Plantões' },
                { chave: 'valorMensal', rotulo: 'Valor Mensal', tipoDado: 'moeda', alinhamento: 'fim' },
              ],
              linhas: [
                {
                  descricao: '{{propostaComercial.tipoAtendimento}}',
                  periodicidade: '{{propostaComercial.periodicidade}}',
                  plantoes: '{{propostaComercial.quantidadePlantoes}}',
                  valorMensal: '{{propostaComercial.valorMensal}}',
                },
              ],
              variante: 'padrao',
            },
          },
          // Fase 7 (Campanha DDS Coverage 100%, 2026-07-21) — BUG FIX: sem
          // `tipoDado: 'moeda'`, o conteúdo (um placeholder isolado de valor
          // monetário) formatava como 'texto' (passthrough), saindo como
          // "31000" em vez de "R$ 31.000,00" — achado real na verificação
          // visual desta campanha. O contexto (`propostaComercial.valorTotal`)
          // entrega o número bruto (`context-builder/mappers/
          // proposta-comercial.js`), sem equivalente pré-formatado — o
          // Callout agora usa a mesma arquitetura oficial de tipagem já usada
          // por Field (04 §2.5), sem inventar dado nem copiar legado.
          // SDP-PO-013 (achado da auditoria visual do PO, rodada premium
          // 2026-08-13): o número mais importante do documento pro cliente
          // tinha o MESMO peso tipográfico de um aviso qualquer. `enfase:
          // 'destaque'` (Callout.enfase, node-types.js — aditivo, domínio
          // fechado) dá o destaque real, sem novo node type nem valor
          // visual literal (só escala tokens já existentes).
          { tipo: 'Callout', props: { tipo: 'info', titulo: 'Valor Total da Proposta', conteudo: '{{propostaComercial.valorTotal}}', tipoDado: 'moeda', enfase: 'destaque' } },
        ],
      },
      {
        titulo: 'Condições Comerciais',
        numerada: true,
        conteudo: [
          {
            // Fase 3 (Campanha DDS Coverage 100%, 2026-07-21): variante
            // "tabela", colunas: 1 — mesma variante aditiva de "Dados do
            // Cliente", em vez do bloco em grade "padrao" usado antes.
            tipo: 'FieldGroup',
            props: { colunas: 1, variante: 'padrao' },
            filhos: [
              { tipo: 'Field', props: { rotulo: 'Proposta válida até', valor: '{{propostaComercial.validade}}', tipoDado: 'data' } },
              { tipo: 'Field', props: { rotulo: 'Forma de pagamento', valor: 'Transferência bancária, PIX ou outro meio previamente acordado' } },
              { tipo: 'Field', props: { rotulo: 'Adiantamento', valor: '50% (cinquenta por cento) do valor no primeiro mês de atendimento' } },
            ],
          },
          { tipo: 'Paragraph', props: { conteudo: 'Observações adicionais: {{propostaComercial.observacoes}}' } },
        ],
      },
      {
        titulo: 'Aceite',
        numerada: true,
        quebraAntes: assinaturaDestacada,
        conteudo: [
          {
            tipo: 'SignatureBlock',
            props: {
              signatarios: [
                { nome: '{{propostaComercial.responsavelFinanceiroNome}}', papel: 'Cliente / Responsável Financeiro' },
                { nome: '{{propostaComercial.representanteEmpresa}}', papel: 'empresa' },
              ],
              layoutGrupo: 'lado-a-lado',
            },
          },
        ],
      },
      {
        titulo: 'Histórico de Revisões',
        numerada: true,
        conteudo: [
          // Fase 7 (Campanha DDS Coverage 100%, 2026-07-21) — BUG FIX: props
          // vazias significavam "modo automático" (04 §2.8), mas esse modo
          // nunca foi implementado no motor (nem materialização, nem
          // ERR_HISTORICO_INDISPONIVEL) — resultado real: tabela sempre
          // vazia (só cabeçalho), regressão frente ao legado (que sempre
          // tinha 1 linha: versão/emissão/responsável/"Emissão inicial",
          // ver legado.js).
          //
          // Tentativa 1 (revertida): `entradas` como placeholder de ARRAY
          // INTEIRO (`'{{propostaComercial.historicoRevisoes}}'`) com o
          // "autor" resolvido no mapper a partir de `extras.
          // representanteEmpresa` — quebrou em produção com
          // ERR_ENTRADA_REVISAO_INCOMPLETA: o fluxo real (`PropostaViewModal.
          // jsx`/`GerarDocumentoWizard.jsx`/`workflowExecutor.js`) sempre
          // passa `representanteEmpresa: ''` (paridade deliberada, já em
          // branco nesses três lugares) — só os testes/fixtures deste piloto
          // usavam um valor não vazio, por isso o bug não apareceu nos 187
          // testes automatizados, só no "Gerar PDF" real.
          //
          // Correção final: array LITERAL com 1 entrada, mesmo padrão já
          // usado por `SignatureBlock.signatarios`/`Table.linhas` neste
          // mesmo arquivo — `data` e `autor` são placeholders EMBUTIDOS,
          // resolvidos pelo Placeholder Engine em modo "lista-item" (nunca
          // passam pelo Context Builder, que é proibido de montar `empresa`
          // — SC-FUND-02). `versao`/`descricao` são o mesmo texto fixo do
          // legado ("Emissão inicial"). `autor` usa `{{empresa.nome}}` —
          // dado real, já usado nesta mesma Proposta (Seção "Sobre a
          // Prestadora de Serviços") — nunca `representanteEmpresa` (vazio
          // em produção) nem dado inventado.
          {
            tipo: 'RevisionHistory',
            props: {
              entradas: [
                { versao: '1.0', data: '{{propostaComercial.dataEmissao}}', autor: '{{empresa.nome}}', descricao: 'Emissão inicial' },
              ],
            },
          },
        ],
      },
    ],
  }, {
    headerOpcoes: {
      documento: { nome: NOME, categoria: 'Comercial' },
    },
    footerOpcoes: {
      documento: { nome: NOME, codigo: CODIGO },
      dataGeracao: '{{propostaComercial.dataGeracao}}',
    },
  });
}
