/**
 * B13 - Fase 3 (Batch 4 - Outro) - Termo LGPD (categoria `outro`,
 * CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida via
 * `DocumentBuilder`. Conteudo fielmente re-autorado a partir do template
 * legado real (`legado.js`, banco vivo id `o412d5yza1a0bvd`). As listas das
 * secoes 1 e 2 sao 100% institucionais/fixas (nao variam por instancia) ->
 * `ListBlock.itens` re-autorado como array LITERAL (nao placeholder), uso
 * seguro ja documentado no achado de `advertencia`/`contrato-prestador`.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'termo-lgpd';
export const NOME = 'Termo LGPD';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Field('Data', '{{termoLgpd.dataEmissao}}', { tipoDado: 'data', obrigatorio: true });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Eu, {{termoLgpd.profissionalNome}}, CPF n.º {{termoLgpd.profissionalCpf}}, declaro ter sido informado(a) e consinto com o tratamento dos meus dados pessoais pela {{termoLgpd.empresaRazaoSocial}} (CNPJ: {{termoLgpd.empresaCnpj}}), conforme os termos abaixo:' } });

  builder.Section('1. Dados Coletados', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A empresa coletará os seguintes dados pessoais:' } });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Dados de identificação: nome, RG, CPF, data de nascimento, filiação',
        'Dados de contato: endereço, telefone, e-mail',
        'Dados profissionais: formação, certificações, registros profissionais (COREN, CREFITO, etc.)',
        'Dados bancários para pagamento',
        'Dados de saúde (quando obrigatório por lei ou segurança)',
      ],
    },
  });

  builder.Section('2. Finalidade do Tratamento', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Gestão do relacionamento contratual e pagamentos',
        'Controle de escalas e agenda de atendimento',
        'Cumprimento de obrigações legais e fiscais',
        'Gestão da segurança dos atendimentos domiciliares',
        'Comunicações relacionadas ao serviço prestado',
      ],
    },
  });

  builder.Section('3. Armazenamento e Segurança', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Os dados serão armazenados em sistema seguro, com acesso restrito, pelo período necessário ao cumprimento das finalidades acima e às obrigações legais aplicáveis.' } });

  builder.Section('4. Compartilhamento', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Os dados poderão ser compartilhados apenas com órgãos públicos quando exigido por lei. Não serão vendidos ou cedidos a terceiros para fins comerciais.' } });

  builder.Section('5. Direitos do Titular', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O(A) signatário(a) poderá, a qualquer momento: acessar seus dados, solicitar correção, portabilidade ou exclusão, além de revogar este consentimento mediante solicitação formal à empresa.' } });

  builder.Signature('{{termoLgpd.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
