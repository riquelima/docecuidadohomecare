/**
 * B13 - Fase 3 (Batch 4 - Recibo) - Reembolso (categoria `recibo`,
 * RE-AUTORIA MANUAL conforme G-10.2 par.6.1). Arvore construida
 * EXCLUSIVAMENTE via `DocumentBuilder` - zero HTML/CSS proprios. Conteudo
 * fielmente re-autorado a partir do template legado real (`legado.js`,
 * banco vivo id `soz88wi7s5l2ujw`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'reembolso';
export const NOME = 'Reembolso';
export const CATEGORIA = 'recibo';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Field('Data', '{{reembolso.dataEmissao}}', { tipoDado: 'data', obrigatorio: true });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Solicitante', valor: '{{reembolso.solicitanteNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{reembolso.pacienteNome}}', tipoDado: 'nomeCompleto' } },
      { tipo: 'Field', props: { rotulo: 'Tipo', valor: '{{reembolso.tipo}}' } },
    ],
  });

  builder.Section('Despesas para Reembolso', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'data', rotulo: 'Data' },
      { chave: 'descricao', rotulo: 'Descrição' },
      { chave: 'notaRecibo', rotulo: 'Nota/Recibo' },
      { chave: 'valor', rotulo: 'Valor', alinhamento: 'fim' },
    ],
    linhas: '{{reembolso.despesas}}',
    variante: 'zebrada',
  });
  builder.Field('Total Reembolso', '{{reembolso.totalReembolso}}', { tipoDado: 'moeda', obrigatorio: true });

  builder.Section('Forma de Devolução', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Forma', valor: '{{reembolso.formaDevolucao}}' } },
      { tipo: 'Field', props: { rotulo: 'Chave PIX / Dados', valor: '{{reembolso.chavePixDados}}' } },
    ],
  });

  builder.Signature('{{reembolso.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
