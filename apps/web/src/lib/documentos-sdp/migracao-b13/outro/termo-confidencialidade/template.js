/**
 * B13 - Fase 3 (Batch 4 - Outro) - Termo de Confidencialidade (categoria
 * `outro`, CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida
 * via `DocumentBuilder`. Conteudo fielmente re-autorado a partir do
 * template legado real (`legado.js`, banco vivo id `lfzae1e05y60xvb`). O
 * legado continha 3 ocorrencias do literal "DOCE CUIDADO" no corpo do texto
 * -> re-autorado usando o placeholder `{{termoConfidencialidade.empresaRazaoSocial}}`
 * (ou termo generico "a empresa"), evitando `ERR_ARVORE_CONTEUDO_PROIBIDO`
 * (CT-01..03), mesmo achado ja registrado em `contrato-prestador`. Listas
 * das secoes I e II sao 100% institucionais/fixas -> `ListBlock.itens`
 * LITERAL (nao placeholder).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'termo-confidencialidade';
export const NOME = 'Termo de Confidencialidade';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Field('Data', '{{termoConfidencialidade.dataEmissao}}', { tipoDado: 'data', obrigatorio: true });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Eu, {{termoConfidencialidade.profissionalNome}}, CPF n.º {{termoConfidencialidade.profissionalCpf}}, na qualidade de prestador(a) de serviços à {{termoConfidencialidade.empresaRazaoSocial}}, assumo os seguintes compromissos:' } });

  builder.Section('I. Das Informações Confidenciais', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Compreendo que, no exercício de minhas atividades, terei acesso a informações sigilosas de natureza:' } });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Pessoal e familiar: dados, rotinas, histórico e situação familiar dos pacientes atendidos',
        'Clínica e de saúde: diagnósticos, medicamentos, prontuários, condições médicas',
        'Financeira: valores contratuais, situação econômica dos clientes',
        'Institucional: processos internos, estratégias, dados de clientes e colaboradores da empresa',
      ],
    },
  });

  builder.Section('II. Das Obrigações', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: true,
      itens: [
        'Não divulgar, sob nenhuma hipótese, quaisquer informações confidenciais a terceiros',
        'Não utilizar tais informações para proveito próprio ou de terceiros',
        'Não fotografar ou filmar pacientes, residências ou documentos sem expressa autorização',
        'Não comentar sobre os pacientes em redes sociais, aplicativos ou qualquer meio de comunicação',
        'Comunicar imediatamente à coordenação qualquer suspeita de violação de sigilo',
      ],
    },
  });

  builder.Section('III. Da Vigência', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O presente termo tem validade pelo período em que mantiver vínculo com {{termoConfidencialidade.empresaRazaoSocial}} e por prazo indeterminado após o encerramento, sendo os segredos industriais e dados de saúde protegidos permanentemente.' } });

  builder.Section('IV. Das Penalidades', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O descumprimento deste termo sujeitará o(a) signatário(a) às sanções cíveis e criminais previstas na legislação vigente, incluindo a Lei n.º 13.709/2018 (LGPD) e o Código Penal Brasileiro.' } });

  builder.Signature('{{termoConfidencialidade.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
