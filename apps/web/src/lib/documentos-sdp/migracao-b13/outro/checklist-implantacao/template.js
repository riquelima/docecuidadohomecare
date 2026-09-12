/**
 * B13 - Fase 3 (Batch 4 - Outro) - Checklist de Implantacao (categoria
 * `outro`, CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida
 * via `DocumentBuilder`. Conteudo fielmente re-autorado a partir do
 * template legado real (`legado.js`, banco vivo id `crv7rrrnhtvrz7e`). As 4
 * tabelas de checklist via `Table.linhas` de ARRAY-PLACEHOLDER UNICO (mesmo
 * padrao ja estabelecido no Batch 3 para checklists clinicos).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'checklist-implantacao';
export const NOME = 'Checklist de Implantação';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Field('Data de Início', '{{checklistImplantacao.contratoDataInicio}}', { tipoDado: 'data', obrigatorio: true });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{checklistImplantacao.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Responsável', valor: '{{checklistImplantacao.responsavelNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Profissional Escalado', valor: '{{checklistImplantacao.profissionalNome}}', tipoDado: 'nomeCompleto' } },
      { tipo: 'Field', props: { rotulo: 'Enfermeiro Responsável', valor: '{{checklistImplantacao.enfermeiroNome}}' } },
    ],
  });

  builder.Section('Documentação — Paciente', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'item', rotulo: 'Item' },
      { chave: 'ok', rotulo: 'OK', alinhamento: 'centro' },
      { chave: 'responsavel', rotulo: 'Responsável' },
    ],
    linhas: '{{checklistImplantacao.documentacaoPaciente}}',
    variante: 'zebrada',
  });

  builder.Section('Documentação — Profissional', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'item', rotulo: 'Item' },
      { chave: 'ok', rotulo: 'OK', alinhamento: 'centro' },
    ],
    linhas: '{{checklistImplantacao.documentacaoProfissional}}',
    variante: 'zebrada',
  });

  builder.Section('Ambiente e Materiais', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'item', rotulo: 'Item' },
      { chave: 'ok', rotulo: 'OK', alinhamento: 'centro' },
      { chave: 'observacoes', rotulo: 'Observações' },
    ],
    linhas: '{{checklistImplantacao.ambienteMateriais}}',
    variante: 'zebrada',
  });

  builder.Section('Orientações à Família', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'item', rotulo: 'Item' },
      { chave: 'realizado', rotulo: 'Realizado', alinhamento: 'centro' },
    ],
    linhas: '{{checklistImplantacao.orientacoesFamilia}}',
    variante: 'zebrada',
  });

  builder.Signature('{{checklistImplantacao.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
