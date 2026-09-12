/**
 * B13 - Fase 3 (Batch 4 - Outro) - Solicitacao de Cobertura (categoria
 * `outro`, CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida
 * via `DocumentBuilder`. Conteudo fielmente re-autorado a partir do
 * template legado real (`legado.js`, banco vivo id `w5aa9ewy0pmxk4i`). A
 * lista "Informacoes para o Profissional de Cobertura" mistura 2 itens
 * fixos com 2 itens dinamicos ("Familiar responsavel: {{...}}",
 * "Coordenacao: {{...}}") - re-autorada como `FieldGroup` (Fields
 * separados), NAO `ListBlock` (que exige array literal e nao resolveria os
 * 2 campos dinamicos - mesma classe do achado do Batch 3/relatorio-alta).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'solicitacao-cobertura';
export const NOME = 'Solicitação de Cobertura';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Field('Data', '{{solicitacaoCobertura.dataEmissao}}', { tipoDado: 'data', obrigatorio: true });
  builder.Callout('atencao', 'Urgência: {{solicitacaoCobertura.urgencia}}');

  builder.Section('Dados do Plantão', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{solicitacaoCobertura.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Endereço', valor: '{{solicitacaoCobertura.pacienteEndereco}}', tipoDado: 'endereco' } },
      { tipo: 'Field', props: { rotulo: 'Profissional Ausente', valor: '{{solicitacaoCobertura.profissionalAusente}}', tipoDado: 'nomeCompleto' } },
      { tipo: 'Field', props: { rotulo: 'Turno', valor: '{{solicitacaoCobertura.turno}}' } },
      { tipo: 'Field', props: { rotulo: 'Data/Hora da Cobertura', valor: '{{solicitacaoCobertura.dataHoraCobertura}}' } },
      { tipo: 'Field', props: { rotulo: 'Duração', valor: '{{solicitacaoCobertura.duracao}}' } },
    ],
  });

  builder.Section('Motivo da Ausência', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{solicitacaoCobertura.motivoAusencia}}' } });

  builder.Section('Perfil do Profissional para Cobertura', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Função Necessária', valor: '{{solicitacaoCobertura.funcaoNecessaria}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Experiência Mínima', valor: '{{solicitacaoCobertura.experienciaMinima}}' } },
      { tipo: 'Field', props: { rotulo: 'Requisitos Especiais', valor: '{{solicitacaoCobertura.requisitosEspeciais}}' } },
    ],
  });

  builder.Section('Informações para o Profissional de Cobertura', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'ListBlock', props: { ordenada: false, itens: ['Plano Assistencial disponível na residência', 'Medicamentos organizados no armário de medicamentos'] } });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Familiar Responsável', valor: '{{solicitacaoCobertura.responsavelNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Telefone do Familiar', valor: '{{solicitacaoCobertura.responsavelTelefone}}', tipoDado: 'telefone' } },
      { tipo: 'Field', props: { rotulo: 'Coordenação', valor: '{{solicitacaoCobertura.telefoneCoordenacao}}', tipoDado: 'telefone' } },
    ],
  });

  builder.Signature('{{solicitacaoCobertura.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
