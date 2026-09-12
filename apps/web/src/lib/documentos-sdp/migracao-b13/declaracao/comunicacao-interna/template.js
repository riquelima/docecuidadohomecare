/**
 * B13 - Fase 3 (Batch 4 - Declaracao) - Comunicacao Interna (categoria
 * `declaracao`, CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore
 * construida via `DocumentBuilder`, informada pela taxonomia estrutural do
 * parser assistido do piloto (idbar removida, tabela 2-col -> FieldGroup,
 * checkboxes -> texto literal fixo escolhido por instancia, bloco de
 * assinatura -> Signature via array-placeholder unico). Conteudo fielmente
 * re-autorado a partir do template legado real (`legado.js`, banco vivo id
 * `4whh93sqcu5net2`). `EMPRESA.NOME_FANTASIA` nao existe no catalogo
 * `empresa.*` da SDP (SC-FUND-01/02) - mapeado para campo de negocio proprio
 * (`emitenteNome`), mesmo achado ja registrado nos lotes anteriores.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'comunicacao-interna';
export const NOME = 'Comunicação Interna';
export const CATEGORIA = 'declaracao';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('CI N.º', '{{comunicacaoInterna.numero}}', { obrigatorio: true })
    .Field('Data', '{{comunicacaoInterna.dataEmissao}}', { tipoDado: 'data' });

  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Para', valor: '{{comunicacaoInterna.para}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'De', valor: '{{comunicacaoInterna.de}}' } },
      { tipo: 'Field', props: { rotulo: 'Assunto', valor: '{{comunicacaoInterna.assunto}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Urgência', valor: '{{comunicacaoInterna.urgencia}}' } },
    ],
  });

  builder.Section('Conteúdo', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{comunicacaoInterna.conteudo}}' } });

  builder.Section('Ação Necessária', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{comunicacaoInterna.acaoNecessaria}}' } });

  builder.Signature('{{comunicacaoInterna.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
