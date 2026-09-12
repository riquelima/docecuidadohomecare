/**
 * B13 - Fase 3 (Batch 3 - Plano Assistencial/PAD) - Avaliacao Inicial de
 * Enfermagem (categoria `plano_assistencial`, RE-AUTORIA MANUAL conforme
 * G-10.2 par.6.1). Arvore construida EXCLUSIVAMENTE via `DocumentBuilder`
 * (`@/lib/sdp`) - zero HTML/CSS proprios. Conteudo fielmente re-autorado a
 * partir do template legado real (`legado.js`, banco vivo id `v8w7npqq6h810cn`).
 *
 * ACHADO 1 DO LOTE (ver B13_FASE3_BATCH3.md): as tabelas "Avaliacao Fisica"
 * e "Avaliacao Funcional" sao checklists clinicos de estrutura repetida
 * (mesmas colunas, N linhas) e 100% em branco no legado (preenchimento
 * manual a beira-leito). Re-autoradas como `Table.linhas` apontando para UM
 * UNICO placeholder de array (`{{avaliacaoInicial.avaliacaoFisica}}` /
 * `...avaliacaoFuncional`) - mesmo padrao ja usado no piloto para
 * "Necessidades Identificadas" (nao e o antipadrao do Batch 2: aqui nao
 * ha placeholder embutido DENTRO de celula, a linha inteira vem resolvida
 * pelo consumidor no momento da geracao).
 *
 * ACHADO 2 DO LOTE - CRITICO (ver B13_FASE3_BATCH3.md): `SignatureBlock.
 * signatarios` como ARRAY LITERAL com placeholder embutido em cada objeto
 * (ex.: `[{ nome: '{{ns.campo}}', papel: '...' }]`) NAO e resolvido pelo
 * Placeholder Engine - mesma classe do achado de Batch 2 (Table.linhas),
 * confirmada agora tambem em SignatureBlock (`engine/placeholder/index.js`:
 * o modo `lista` so resolve quando a prop INTEIRA e um placeholder puro).
 * Este e o mesmo padrao usado (incorretamente) pelo piloto
 * `piloto-plano-assistencial`, nao detectado la porque o teste "sem residuo"
 * daquele template checa so sintaxe MAIUSCULA. Corrigido aqui usando
 * `signatarios: '{{avaliacaoInicial.signatarios}}'` (array-placeholder
 * unico, mesmo padrao ja usado em `contrato`/`proposta`), com os nomes
 * literais ja resolvidos entregues pelo contexto.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'avaliacao-inicial-enfermagem';
export const NOME = 'Avaliação Inicial de Enfermagem';
export const CATEGORIA = 'plano_assistencial';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Elaboração', { nivel: 1, numerada: false });
  builder
    .Field('Enfermeiro(a) Responsável', '{{avaliacaoInicial.enfermeiroNome}}', { obrigatorio: true })
    .Field('COREN', '{{avaliacaoInicial.enfermeiroCoren}}', { obrigatorio: true });

  builder.Section('Identificação', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Paciente', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{avaliacaoInicial.pacienteNome}}', tipoDado: 'nomeCompleto', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Data de Nascimento', valor: '{{avaliacaoInicial.pacienteDataNascimento}}', tipoDado: 'data' } },
      { tipo: 'Field', props: { rotulo: 'Idade', valor: '{{avaliacaoInicial.pacienteIdade}}' } },
      { tipo: 'Field', props: { rotulo: 'Sexo', valor: '{{avaliacaoInicial.pacienteSexo}}' } },
      { tipo: 'Field', props: { rotulo: 'Endereço', valor: '{{avaliacaoInicial.pacienteEndereco}}', tipoDado: 'endereco' } },
      { tipo: 'Field', props: { rotulo: 'Responsável', valor: '{{avaliacaoInicial.responsavelNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Telefone do Responsável', valor: '{{avaliacaoInicial.responsavelTelefone}}', tipoDado: 'telefone' } },
    ],
  });

  builder.Section('Diagnóstico e Histórico', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Histórico Clínico', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Diagnóstico Principal', valor: '{{avaliacaoInicial.diagnosticoPrincipal}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Diagnósticos Associados', valor: '{{avaliacaoInicial.diagnosticosAssociados}}' } },
      { tipo: 'Field', props: { rotulo: 'Medicamentos em Uso', valor: '{{avaliacaoInicial.medicamentosEmUso}}' } },
      { tipo: 'Field', props: { rotulo: 'Alergias', valor: '{{avaliacaoInicial.alergias}}' } },
      { tipo: 'Field', props: { rotulo: 'Internações Anteriores', valor: '{{avaliacaoInicial.internacoesAnteriores}}' } },
      { tipo: 'Field', props: { rotulo: 'Cirurgias', valor: '{{avaliacaoInicial.cirurgias}}' } },
    ],
  });

  builder.Section('Avaliação Física', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'parametro', rotulo: 'Parâmetro' },
      { chave: 'resultado', rotulo: 'Resultado' },
      { chave: 'observacao', rotulo: 'Observação' },
    ],
    linhas: '{{avaliacaoInicial.avaliacaoFisica}}',
    variante: 'zebrada',
  });

  builder.Section('Avaliação Funcional', { nivel: 1, numerada: true });
  builder.Table({
    colunas: [
      { chave: 'atividade', rotulo: 'Atividade' },
      { chave: 'independente', rotulo: 'Independente', alinhamento: 'centro' },
      { chave: 'assistido', rotulo: 'Assistido', alinhamento: 'centro' },
      { chave: 'dependente', rotulo: 'Dependente', alinhamento: 'centro' },
    ],
    linhas: '{{avaliacaoInicial.avaliacaoFuncional}}',
    variante: 'zebrada',
  });

  builder.Section('Avaliação do Ambiente Domiciliar', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Ambiente', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Condições do domicílio', valor: '( ) Adequado ( ) Necessita adaptação' } },
      { tipo: 'Field', props: { rotulo: 'Risco de queda', valor: '( ) Baixo ( ) Moderado ( ) Alto' } },
      { tipo: 'Field', props: { rotulo: 'Adaptações necessárias', valor: '{{avaliacaoInicial.adaptacoesNecessarias}}' } },
      { tipo: 'Field', props: { rotulo: 'Cuidador familiar treinado', valor: '( ) Sim ( ) Não' } },
    ],
  });

  builder.Section('Parecer de Enfermagem e Plano', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{avaliacaoInicial.parecerEnfermagem}}' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: true });
  builder.Signature('{{avaliacaoInicial.signatarios}}', { layoutGrupo: 'empilhado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
