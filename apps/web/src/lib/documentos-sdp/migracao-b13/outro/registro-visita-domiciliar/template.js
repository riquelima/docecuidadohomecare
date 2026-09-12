/**
 * B13 - Fase 3 (Batch 4 - Outro) - Registro de Visita Domiciliar (categoria
 * `outro`, CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida
 * via `DocumentBuilder`. Conteudo fielmente re-autorado a partir do
 * template legado real (`legado.js`, banco vivo id `3r3fdkvlheazing`).
 * "Pontos Abordados" e "Proximos Passos" via `Table.linhas` de
 * ARRAY-PLACEHOLDER UNICO.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'registro-visita-domiciliar';
export const NOME = 'Registro de Visita Domiciliar';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Field('Data', '{{registroVisitaDomiciliar.dataHoraEmissao}}', { tipoDado: 'data', obrigatorio: true });

  builder.Section('Dados da Visita', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{registroVisitaDomiciliar.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Endereço', valor: '{{registroVisitaDomiciliar.pacienteEndereco}}', tipoDado: 'endereco' } },
      { tipo: 'Field', props: { rotulo: 'Familiar Presente', valor: '{{registroVisitaDomiciliar.responsavelNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Visitante (Empresa)', valor: '{{registroVisitaDomiciliar.visitanteEmpresa}}' } },
      { tipo: 'Field', props: { rotulo: 'Data / Hora', valor: '{{registroVisitaDomiciliar.dataHoraVisita}}' } },
      { tipo: 'Field', props: { rotulo: 'Objetivo da Visita', valor: '{{registroVisitaDomiciliar.objetivoVisita}}' } },
    ],
  });

  builder.Section('Pontos Abordados', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'assunto', rotulo: 'Assunto' },
      { chave: 'status', rotulo: 'Status' },
    ],
    linhas: '{{registroVisitaDomiciliar.pontosAbordados}}',
    variante: 'zebrada',
  });

  builder.Section('Demandas e Resolutivas', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{registroVisitaDomiciliar.demandas}}' } });

  builder.Section('Próximos Passos', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'acao', rotulo: 'Ação' },
      { chave: 'responsavel', rotulo: 'Responsável' },
      { chave: 'prazo', rotulo: 'Prazo' },
    ],
    linhas: '{{registroVisitaDomiciliar.proximosPassos}}',
    variante: 'zebrada',
  });

  builder.Signature('{{registroVisitaDomiciliar.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
