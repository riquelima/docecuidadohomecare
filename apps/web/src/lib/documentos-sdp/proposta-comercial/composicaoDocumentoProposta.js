/**
 * composicaoDocumentoProposta.js — SDP-PO-012, rodada de correções do PO.
 *
 * Composição PURA da árvore DOCUMENTAL FINAL da Proposta Comercial a partir
 * da árvore resolvida pelo motor (placeholders já aplicados) + o estado real
 * da proposta/negociação. É o ponto ÚNICO usado por geração, Preview e
 * reconstrução (Central de Documentos) — as três saídas consomem exatamente
 * a mesma composição.
 *
 * O que compõe (correções 1 e 4 da auditoria do PO):
 *
 * 1. "Cenários Propostos" (multicenário): um BLOCO COMPLETO por cenário
 *    (Section nível 2) com os dados disponíveis no domínio — código, título,
 *    escala/cobertura, plantões, equipe/serviços incluídos (itens),
 *    particularidades, forma de precificação, valores, memória de cálculo
 *    (quando habilitada na proposta), observações e a indicação textual de
 *    cenário escolhido. Inserida ANTES do "Comparativo de Cenários"
 *    (estrutura aprovada: Cenários Propostos → Comparativo).
 *    Construída com o vocabulário FECHADO da SDP (Section/FieldGroup/Field/
 *    Table/Paragraph) já em forma RESOLVIDA — nenhum node type novo.
 *
 * 2. Multicenário ANTES da escolha: a Section "Serviço e Precificação"
 *    (campos achatados de um único cenário) e o Callout "Valor Total da
 *    Proposta" são REMOVIDOS — não existe um "total" antes de o cliente
 *    escolher. DEPOIS da escolha os campos achatados SÃO o espelho oficial
 *    do vencedor (Princípio do Espelhamento, E2.1) e a seção permanece.
 *
 * 3. Rodapé com identificação REAL: nome fantasia + razão social + CNPJ +
 *    endereço (marca), número real da proposta, versão documental, emissão,
 *    validade, canal institucional e data de geração — tudo vindo do estado
 *    da proposta/branding/versão emitida (nunca do código fixo do template).
 *    "página X de Y" continua sendo do Print Engine/campo nativo do Word.
 *
 * 4. Modalidade (Completa/Simplificada) aplicada por último — "Cenários
 *    Propostos"/"Comparativo" sobrevivem à Simplificada por desenho.
 */
import { TIPO_PRECIFICACAO_PROPOSTA, formatBRL } from '@/lib/propostasShared';
import { rotuloTipoAtendimento } from './cenariosParaDocumento.js';
import { filtrarArvorePorModalidade } from './modalidadeDocumento.js';

const ROTULO_SITUACAO_BLOCO = Object.freeze({
  oferecida: 'Em análise',
  escolhida: 'CENÁRIO ESCOLHIDO',
  arquivada: 'Não escolhido',
});

const fmtDataBr = (d) => (d ? new Date(`${String(d).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '');

function campo(rotulo, valor, extra = {}) {
  return { tipo: 'Field', props: { rotulo, valor: String(valor), ...extra } };
}

function rotuloDias(dias) {
  const NOMES = { seg: 'Seg', ter: 'Ter', qua: 'Qua', qui: 'Qui', sex: 'Sex', sab: 'Sáb', dom: 'Dom' };
  return (Array.isArray(dias) ? dias : []).map((d) => NOMES[d] || d).join(', ');
}

/**
 * Bloco documental COMPLETO de um cenário (Section nível 2) a partir da
 * opção resolvida (shape `buildNegotiationSnapshot`). Pura.
 * @param {object} opcao
 * @param {number} indice
 * @param {{ exibirMemoriaCalculo?: boolean }} [config]
 */
export function montarBlocoCenario(opcao, indice, config = {}) {
  const campos = opcao.campos || {};
  const filhos = [];

  // ── Grade do cartão (formatação aprovada pelo PO — referência visual da
  // rodada: painel com rótulos em caixa alta e valores fortes, 3 colunas):
  //   linha 1: Código | Escala / Cobertura | Plantões por Mês
  //   linha 2: Equipe | Particularidades | Valor Mensal
  //   linha 3 (largura total): Serviços Incluídos (texto corrido)
  const escalaPartes = [];
  if (campos.tipo_atendimento) escalaPartes.push(rotuloTipoAtendimento(campos.tipo_atendimento));
  if (Array.isArray(campos.dias_selecionados) && campos.dias_selecionados.length > 0 && campos.dias_selecionados.length < 7) {
    escalaPartes.push(rotuloDias(campos.dias_selecionados));
  }
  if (campos.data_inicio_periodo || campos.data_fim_periodo) {
    escalaPartes.push(`${fmtDataBr(campos.data_inicio_periodo) || '—'} a ${fmtDataBr(campos.data_fim_periodo) || '—'}`);
  }
  if (campos.periodicidade) escalaPartes.push(`periodicidade ${campos.periodicidade}`);

  const plantoesPartes = [];
  if (campos.quantidade_plantoes != null) plantoesPartes.push(`${campos.quantidade_plantoes} plantões/mês`);
  if (campos.valor_plantao != null) plantoesPartes.push(`${formatBRL(campos.valor_plantao)} por plantão`);

  const itens = Array.isArray(opcao.itens) ? opcao.itens.filter((it) => it && (it.descricao || it.tipo_item)) : [];
  const TIPOS_EQUIPE = new Set(['cuidador', 'enfermagem', 'fisioterapia', 'nutricao', 'fonoaudiologia', 'supervisao_enfermagem']);
  const equipe = itens.filter((it) => TIPOS_EQUIPE.has(it.tipo_item)).map((it) => it.descricao).filter(Boolean);
  const servicos = itens.map((it) => it.descricao).filter(Boolean);

  const particularidades = Array.isArray(campos.observacoes_precificacao)
    ? campos.observacoes_precificacao.filter(Boolean)
    : (campos.observacoes_precificacao ? [String(campos.observacoes_precificacao)] : []);

  const linha1 = [];
  linha1.push(campo('Código', opcao.codigo || `CEN-${indice + 1}`));
  if (escalaPartes.length > 0) linha1.push(campo('Escala / Cobertura', escalaPartes.join(' · ')));
  if (plantoesPartes.length > 0) linha1.push(campo('Plantões por Mês', plantoesPartes.join(' · ')));

  const linha2 = [];
  if (equipe.length > 0) linha2.push(campo('Equipe', equipe.join(' · ')));
  if (particularidades.length > 0) linha2.push(campo('Particularidades', particularidades.join(' · ')));
  if (campos.valor_mensal != null) linha2.push(campo('Valor Mensal', formatBRL(campos.valor_mensal)));
  else if (campos.tipo_precificacao) linha2.push(campo('Forma de Precificação', TIPO_PRECIFICACAO_PROPOSTA[campos.tipo_precificacao] || campos.tipo_precificacao));

  const grade = [...linha1, ...linha2];
  if (opcao.situacao === 'escolhida' || opcao.situacao === 'arquivada') {
    // SDP-PO-013 (achado da auditoria visual do PO, rodada premium
    // 2026-08-13): "Situação" era texto cru sem nenhuma distinção visual
    // entre o cenário vencedor e os descartados — `tom` (Field.tom,
    // node-types.js) vira selo colorido (verde/cinza), mesma linguagem já
    // usada pelos Badges do resto do sistema. Só aparece DEPOIS da escolha
    // (situação 'oferecida' nunca cai aqui) — antes da escolha os cenários
    // são alternativas neutras (ver Callout "Alternativas em avaliação"
    // logo acima desta Section), sem nenhum selo de status.
    grade.push(campo('Situação', ROTULO_SITUACAO_BLOCO[opcao.situacao], { tom: opcao.situacao === 'escolhida' ? 'sucesso' : 'neutro' }));
  }
  filhos.push({ tipo: 'FieldGroup', props: { colunas: 3 }, filhos: grade });

  // SDP-PO-013 (reconciliação com a referência visual do PO, 2026-08-14):
  // "Serviços Incluídos" sai da grade 3-colunas e vira bloco de largura
  // total logo abaixo do card (Field isolado, fora do FieldGroup — o
  // vocabulário da SDP já permite Field solto direto numa Section, mesmo
  // padrão do rótulo/valor usado em qualquer outro lugar) — texto corrido
  // de serviços não cabe bem numa célula de grade, e a referência mostra
  // exatamente esse tratamento (rótulo em caixa alta + texto largo abaixo
  // do bloco, não uma célula a mais). Só quando acrescenta itens além da
  // Equipe já listada (duplicar a mesma lista era ruído e altura
  // desperdiçada) — mesmo filtro de antes, comportamento inalterado.
  const servicosAdicionais = servicos.filter((d) => !equipe.includes(d));
  const listaServicos = equipe.length > 0 ? servicosAdicionais : servicos;
  if (listaServicos.length > 0) filhos.push(campo('Serviços Incluídos', listaServicos.join(' · ')));

  // Valores complementares fora da grade (só quando existem e diferem)
  const extras = [];
  if (campos.valor_por_periodo != null && campos.valor_por_periodo !== campos.valor_mensal) extras.push(`Valor no período: ${formatBRL(campos.valor_por_periodo)}`);
  if (campos.valor_total != null && campos.valor_total !== campos.valor_mensal) extras.push(`Valor total do cenário: ${formatBRL(campos.valor_total)}`);
  if (extras.length > 0) filhos.push({ tipo: 'Paragraph', props: { conteudo: extras.join(' · ') } });

  // Memória de cálculo — quando persistida E habilitada na proposta
  const memoria = campos.memoria_calculo;
  const linhasMemoria = Array.isArray(memoria?.linhas) ? memoria.linhas : (Array.isArray(memoria) ? memoria : []);
  if (config.exibirMemoriaCalculo && linhasMemoria.length > 0) {
    filhos.push({
      tipo: 'Table',
      props: {
        colunas: [
          { chave: 'label', rotulo: 'Memória de Cálculo' },
          { chave: 'valor', rotulo: 'Valor', alinhamento: 'fim' },
        ],
        linhas: linhasMemoria.map((l) => ({ label: l.label ?? '', valor: l.valor ?? '' })),
        variante: 'padrao',
      },
    });
  }

  // Observações do cenário (campo oficial da definição comercial)
  if (campos.observacoes) {
    filhos.push({ tipo: 'Paragraph', props: { conteudo: `Observações: ${campos.observacoes}` } });
  }

  const escolhido = opcao.situacao === 'escolhida';
  return {
    tipo: 'Section',
    props: {
      titulo: `Cenário ${indice + 1} — ${opcao.titulo || opcao.codigo || `Alternativa ${indice + 1}`}${escolhido ? ' (Escolhido)' : ''}`,
      nivel: 2,
      numerada: false,
      quebra: 'auto',
    },
    filhos,
  };
}

/** true quando a negociação já tem um vencedor registrado. */
export function temCenarioEscolhido(opcoes) {
  return Array.isArray(opcoes) && opcoes.some((o) => o?.situacao === 'escolhida');
}

/**
 * Composição final da árvore documental. PURA — não muta a árvore recebida.
 *
 * @param {object} arvoreResolvida — árvore já resolvida pelo Placeholder Engine
 * @param {object} contexto
 * @param {object}   contexto.proposta — registro/estado real da proposta
 * @param {Array|null} contexto.opcoes — cenários resolvidos (null/[] = cenário único)
 * @param {string}   [contexto.modalidade] — MODALIDADE_PROPOSTA.*
 * @param {object}   [contexto.marca] — CompanyTheme documental (canal institucional)
 * @returns {object} nova árvore composta
 */
export function comporArvoreDocumentoProposta(arvoreResolvida, { proposta = {}, opcoes = null, modalidade, marca = null, assinantes = null } = {}) {
  if (!arvoreResolvida || !Array.isArray(arvoreResolvida.filhos)) return arvoreResolvida;
  const arvore = JSON.parse(JSON.stringify(arvoreResolvida));
  const multicenario = Array.isArray(opcoes) && opcoes.length > 0;
  const escolhido = temCenarioEscolhido(opcoes);

  if (multicenario) {
    // 1. Cenários Propostos — antes do Comparativo. Antes da escolha, abre
    //    com o aviso aprovado da referência visual ("Alternativas em
    //    avaliação") — nenhum cenário representa a opção vencedora ainda.
    const blocos = opcoes.map((o, i) => montarBlocoCenario(o, i, {
      // Simplificada compacta (meta do PO: até 2 páginas com três cenários):
      // a memória de cálculo detalhada é atributo da Completa.
      exibirMemoriaCalculo: !!proposta.exibir_memoria_calculo && modalidade !== 'simplificada',
    }));
    const filhosSecao = escolhido ? blocos : [{
      tipo: 'Callout',
      props: {
        tipo: 'info',
        titulo: 'Alternativas em avaliação',
        conteudo: 'Os cenários abaixo são alternativas equivalentes, apresentadas para avaliação do cliente. Nenhum deles representa a opção recomendada ou vencedora.',
      },
    }, ...blocos];
    const secaoCenarios = {
      tipo: 'Section',
      props: { titulo: 'Cenários Propostos', nivel: 1, numerada: true, quebra: 'auto' },
      filhos: filhosSecao,
    };
    const idxComparativo = arvore.filhos.findIndex((n) => n?.tipo === 'Section' && n?.props?.titulo === 'Comparativo dos Cenários');
    const posicao = idxComparativo >= 0 ? idxComparativo : Math.max(0, arvore.filhos.length - 1);
    arvore.filhos.splice(posicao, 0, secaoCenarios);

    // 2. Antes da escolha: sem campos achatados de um único cenário e sem
    //    "Valor Total da Proposta" — a decisão ainda não existe.
    if (!escolhido) {
      arvore.filhos = arvore.filhos.filter((n) => !(n?.tipo === 'Section' && n?.props?.titulo === 'Serviço e Precificação'));
    }

    // 2a. SDP-PO-013 (verificação página a página no fluxo real, 13/08/2026):
    //     "Comparativo de Cenários" só existe quando há o que COMPARAR (2+
    //     cenários). Com um único cenário, a tabela degenerava numa linha
    //     que apenas repetia o card do cenário — informação duplicada
    //     (regra premium: "sem duplicar informações") e, na Simplificada de
    //     1 cenário, era exatamente o excesso que empurrava a Validação
    //     Institucional para uma página isolada de assinaturas (proibido
    //     pelo §16 do comando do PO).
    if (opcoes.length < 2) {
      arvore.filhos = arvore.filhos.filter((n) => !(n?.tipo === 'Section' && n?.props?.titulo === 'Comparativo dos Cenários'));
    }
  }

  // 2b. ACEITE PREMIUM (acabamento aprovado pela referência visual): a
  //     Section "Aceite" é recomposta em dois grupos claramente separados —
  //     "Aceite do Cliente" (declaração + linha de assinatura + campo de
  //     data) e "Validação Institucional" (Fernanda e William com os ativos
  //     REAIS de assinatura, nomes completos e cargos, lado a lado). Só
  //     quando o chamador fornece `assinantes` (dado real resolvido) — sem
  //     eles, a Section publicada permanece como está (fail-safe).
  const secaoAceite = arvore.filhos.find((n) => n?.tipo === 'Section' && n?.props?.titulo === 'Aceite e Assinaturas');
  if (secaoAceite && Array.isArray(assinantes) && assinantes.length > 0) {
    const clienteNome = proposta.responsavel_financeiro || proposta.cliente || '';
    const declaracao = modalidade === 'simplificada'
      ? [] // Simplificada compacta: a declaração completa é atributo da Completa
      : [{ tipo: 'Paragraph', props: { conteudo: 'Ao assinar, o cliente/responsável financeiro declara estar de acordo com os termos, valores e condições descritos nesta proposta.' } }];
    secaoAceite.filhos = [
      {
        tipo: 'Section',
        props: { titulo: 'Aceite do Cliente', nivel: 3, numerada: false, quebra: 'evitar-interna' },
        filhos: [
          ...declaracao,
          {
            tipo: 'SignatureBlock',
            props: {
              layoutGrupo: 'empilhado',
              signatarios: [{ nome: clienteNome || 'Cliente / Responsável Financeiro', papel: 'Cliente / Responsável Financeiro', data: '______/______/__________' }],
            },
          },
        ],
      },
      {
        tipo: 'Section',
        props: { titulo: 'Validação Institucional', nivel: 3, numerada: false, quebra: 'evitar-interna' },
        filhos: [
          {
            tipo: 'SignatureBlock',
            props: {
              layoutGrupo: 'lado-a-lado',
              signatarios: assinantes.map((a2) => ({
                nome: a2.nome || '',
                papel: a2.papel || '',
                ...(a2.assinatura ? { imagem: { referencia: a2.assinatura, proporcao: a2.proporcao ?? null } } : {}),
              })),
            },
          },
        ],
      },
    ];
  }

  // 3. Rodapé com identificação real da proposta
  const footer = arvore.filhos.find((n) => n?.tipo === 'DocFooter');
  if (footer) {
    footer.props = footer.props || {};
    footer.props.documento = {
      nome: 'Proposta Comercial',
      codigo: proposta.numero_proposta || footer.props.documento?.codigo || '',
      versao: `V${proposta.versao || 1}`,
    };
    if (proposta.data_emissao) footer.props.emissao = `Emissão: ${fmtDataBr(proposta.data_emissao)}`;
    if (proposta.validade) footer.props.validade = `Válida até: ${fmtDataBr(proposta.validade)}`;
    const canal = (marca?.contacts || []).find((c) => c.tipo === 'site') || (marca?.contacts || []).find((c) => c.tipo === 'email');
    if (canal?.valor) footer.props.canal = canal.valor;
    footer.props.dataGeracao = footer.props.dataGeracao || new Date().toLocaleDateString('pt-BR');
  }

  // 3b. Higiene visual: parágrafos com rótulo pendurado e valor vazio
  //     ("Observações adicionais:" sem conteúdo) saem do documento.
  for (const secao of arvore.filhos) {
    if (secao?.tipo === 'Section' && Array.isArray(secao.filhos)) {
      secao.filhos = secao.filhos.filter((n) => {
        if (n?.tipo !== 'Paragraph') return true;
        const txt = String(n?.props?.conteudo ?? '').trim();
        return !(/^[^:]{0,60}:$/.test(txt)); // "Rótulo:" sem nada depois
      });
    }
  }

  // 4. Simplificada COMPACTA (meta do PO: 1 página com um cenário, até 2
  //    com três): numa proposta de CENÁRIO ÚNICO o "Comparativo de
  //    Cenários" (1 linha implícita) é redundante com "Serviço e
  //    Precificação" — na Simplificada ele sai; a Completa mantém tudo.
  if (modalidade === 'simplificada' && !multicenario) {
    arvore.filhos = arvore.filhos.filter((n) => !(n?.tipo === 'Section' && n?.props?.titulo === 'Comparativo dos Cenários'));
  }

  // 5. Modalidade por último (Cenários Propostos/Comparativo sobrevivem)
  return filtrarArvorePorModalidade(arvore, modalidade);
}
