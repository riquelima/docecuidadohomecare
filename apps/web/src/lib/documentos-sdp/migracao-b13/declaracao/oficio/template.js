/**
 * B13 - Fase 3 (Batch 4 - Declaracao) - Oficio (categoria `declaracao`,
 * CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida via
 * `DocumentBuilder`. Conteudo fielmente re-autorado a partir do template
 * legado real (`legado.js`, banco vivo id `i3t7abu45gbuhkv`), documento em
 * prosa corrida. `EMPRESA.TELEFONE`/`EMPRESA.EMAIL` nao existem no catalogo
 * `empresa.*` da SDP (SC-FUND-01/02) - mapeados para campos de negocio
 * proprios, mesmo achado ja registrado nos lotes anteriores.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'oficio';
export const NOME = 'Ofício';
export const CATEGORIA = 'declaracao';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Ofício N.º', '{{oficio.numero}}', { obrigatorio: true })
    .Field('Data', '{{oficio.dataEmissao}}', { tipoDado: 'data' });

  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Destinatário', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'A', valor: '{{oficio.destinatarioNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Cargo/Setor', valor: '{{oficio.destinatarioCargo}}' } },
      { tipo: 'Field', props: { rotulo: 'Instituição', valor: '{{oficio.destinatarioInstituicao}}' } },
    ],
  });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{oficio.saudacaoDestinatario}},' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A {{empresa.razaoSocial}}, inscrita no CNPJ sob o n.º {{empresa.cnpj}}, com sede em {{empresa.endereco}}, vem mui respeitosamente à presença de Vossa Senhoria para {{oficio.conteudo}}' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Certos do atendimento, desde já agradecemos.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Atenciosamente,' } });

  builder.Signature('{{oficio.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Telefone', valor: '{{oficio.telefoneContato}}', tipoDado: 'telefone' } },
      { tipo: 'Field', props: { rotulo: 'E-mail', valor: '{{oficio.emailContato}}' } },
    ],
  });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
