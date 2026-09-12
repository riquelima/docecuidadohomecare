/**
 * B13 · Piloto — Ordem de Serviço (categoria `outro`, CONVERSÃO ASSISTIDA
 * conforme G-10.2 §6.1, via `_shared/conversor-assistido.js`). Documento
 * mais complexo dos 6 pilotos: 5 seções `<h2>`, 4 tabelas, 1 lista, 1
 * warning-box e 1 bloco de assinatura DUPLO — exercita o parser por
 * completo. A saída ainda passa por REVISÃO MANUAL obrigatória
 * (`aplicarRevisaoManual`) antes de ser publicável, conforme G-10.2 §6.1.
 */
import { converterDocumentoAssistido } from '../_shared/conversor-assistido.js';
import { LEGADO_HTML } from './legado.js';

export const CODIGO = 'ordem-servico'; // renomeado nesta rodada — removido o prefixo `piloto-` (nome interno do piloto B13); ver migration de renomeação e manifesto.js
export const NOME = 'Ordem de Serviço';
export const CATEGORIA = 'outro';

const MAPA_EXTRA = {
  // EMPRESA.NOME_FANTASIA não existe no catálogo `empresa.*` da SDP
  // (SC-FUND-01/02) — mapeado para o campo válido mais próximo (`nome`),
  // mesmo achado já visto no piloto PAD.
  'EMPRESA.NOME_FANTASIA': '{{empresa.nome}}',
  // EMPRESA.TELEFONE também não existe — e `empresa.contatos` (o campo
  // mais próximo) é `cardinalidade: 'array'` (lista de contatos
  // estruturada), não um telefone escalar: NÃO PODE ser usado direto em
  // `Field.valor` (que só aceita "campo-tipado" escalar — B5 Placeholder
  // Engine). Achado real do piloto, mais estrito que o do PAD. Mapeado
  // para um campo de negócio dedicado do próprio template.
  'EMPRESA.TELEFONE': '{{ordemServico.telefoneCoordenacao}}',
};

/**
 * Executa o parser e retorna `{ arvore, avisos }` SEM revisão manual —
 * usado pelo teste para inspecionar o que o conversor reconheceu sozinho.
 */
export function converterBruto() {
  return converterDocumentoAssistido({ codigo: CODIGO, categoria: CATEGORIA, htmlLegado: LEGADO_HTML, mapaExtra: MAPA_EXTRA });
}

/**
 * Revisão manual obrigatória (G-10.2 §6.1): o bloco de assinatura duplo tem
 * texto livre + placeholder na mesma linha ("{{PROFISSIONAL.NOME}} Ciente
 * da Ordem de Serviço"); a heurística de quebra nome/papel do conversor
 * (baseada em minúscula→maiúscula) confunde palavras capitalizadas do
 * próprio texto ("Ordem", "Serviço") com início de um novo campo — achado
 * real do piloto, sinalizado em `avisos`, corrigido aqui manualmente.
 *
 * CORREÇÃO B13-R04 (achado da validação end-to-end com PocketBase real e
 * isolado, fora do escopo do Placeholder Engine — 2 bugs locais pré-existentes
 * deste arquivo, nunca antes exercitados ponta-a-ponta):
 *
 * (1) `arvore.filhos.find(...)` só varria os filhos DIRETOS da raiz, mas
 * `SignatureBlock`/`FieldGroup` estão aninhados dentro de `Section` (a
 * estrutura real produzida por `converterBruto()` — ver árvore abaixo) —
 * nenhuma das duas correções manuais (substituição do SignatureBlock,
 * divisão de Fields compostos) jamais encontrava seu alvo; ambas eram
 * no-ops silenciosos desde a criação do piloto.
 *
 * (2) `builder.build()` (Document API, B1) devolve uma árvore PROFUNDAMENTE
 * congelada (`congelarProfundo` — mesma garantia de imutabilidade usada
 * pelo Placeholder Engine em `renderizar()`). Mutação in-place
 * (`bloco.props.signatarios = [...]`, `no.filhos = novosFilhos`) lança
 * `TypeError: Cannot assign to read only property` assim que de fato
 * alcança um nó real (o que só passou a acontecer depois de corrigir (1)).
 * Corrigido para RECONSTRUIR a árvore imutavelmente (clona nó a nó na
 * descida, nunca escreve num nó já congelado) — mesmo padrão de
 * `reconstruirNo` em `engine/placeholder/index.js`.
 */
function aplicarRevisaoManual(arvore) {
  return dividirCamposComPlaceholderComposto(substituirSignatureBlock(arvore));
}

/** Substitui o SignatureBlock (best-effort do parser) pelos signatários corretos — reconstrução imutável, ver nota B13-R04 acima. */
function substituirSignatureBlock(no) {
  if (no.tipo === 'SignatureBlock') {
    return {
      ...no,
      props: {
        ...no.props,
        signatarios: [
          { nome: '{{profissional.nome}}', papel: 'Ciente da Ordem de Serviço' },
          { nome: '{{empresa.nome}}', papel: 'Coordenação Operacional' },
        ],
      },
    };
  }
  if (Array.isArray(no.filhos)) {
    return { ...no, filhos: no.filhos.map(substituirSignatureBlock) };
  }
  return no;
}

/**
 * ACHADO REAL DO PILOTO (pipeline): `Field.valor` só aceita UM placeholder
 * puro (`ehPlaceholderPuro` — B5 Placeholder Engine, modo "campo-tipado");
 * texto composto/múltiplos placeholders só é suportado por `Paragraph`
 * (modo "composto"). A célula legada "{{RESPONSAVEL.NOME}} ·
 * {{RESPONSAVEL.TELEFONE}}" (2 placeholders em 1 `<td>`) vira, sem
 * correção, um Field cujo valor bruto NUNCA é interpolado e falha
 * ERR_PLACEHOLDER_TIPO na resolução — o parser não detecta isso sozinho
 * (avisos não cobre este caso ainda). Correção manual: divide qualquer
 * Field com 2+ placeholders em vários Fields de 1 placeholder cada — este
 * é o ajuste que precisa virar detecção automática no conversor antes da
 * migração em lote (ver relatório final §"ajustes necessários no
 * pipeline"). Reconstrução imutável — ver nota B13-R04 em `aplicarRevisaoManual`.
 */
function dividirCamposComPlaceholderComposto(no) {
  if (no.tipo === 'FieldGroup' && Array.isArray(no.filhos)) {
    const novosFilhos = [];
    for (const filho of no.filhos) {
      const valorBruto = filho.tipo === 'Field' ? String(filho.props.valor ?? '') : '';
      const ocorrencias = filho.tipo === 'Field' ? [...valorBruto.matchAll(/\{\{[^}]+\}\}/g)] : [];
      const ehPuro = ocorrencias.length === 1 && valorBruto.trim() === ocorrencias[0][0];
      if (ocorrencias.length > 1) {
        ocorrencias.forEach((m, i) => {
          novosFilhos.push({ tipo: 'Field', props: { rotulo: i === 0 ? filho.props.rotulo : `${filho.props.rotulo} (2)`, valor: m[0] } });
        });
      } else if (ocorrencias.length === 1 && !ehPuro) {
        // 1 placeholder + texto literal residual (ex.: "{{contrato.cargaHoraria}} por
        // dia") — achado adicional do B13-R04: `Field.valor` só resolve placeholder
        // PURO (campo-tipado); o texto literal ao redor nunca é interpolado e fica
        // como resíduo `{{...}}` na saída. Preserva o texto anexando-o ao rótulo em
        // vez de perdê-lo silenciosamente.
        const textoRestante = valorBruto.replace(ocorrencias[0][0], '').replace(/\s+/g, ' ').trim();
        const rotulo = textoRestante ? `${filho.props.rotulo} (${textoRestante})` : filho.props.rotulo;
        novosFilhos.push({ tipo: 'Field', props: { rotulo, valor: ocorrencias[0][0] } });
      } else {
        novosFilhos.push(filho);
      }
    }
    return { ...no, filhos: novosFilhos };
  }
  if (Array.isArray(no.filhos)) {
    return { ...no, filhos: no.filhos.map(dividirCamposComPlaceholderComposto) };
  }
  return no;
}

export function construirArvore() {
  const { arvore } = converterBruto();
  return aplicarRevisaoManual(arvore);
}
