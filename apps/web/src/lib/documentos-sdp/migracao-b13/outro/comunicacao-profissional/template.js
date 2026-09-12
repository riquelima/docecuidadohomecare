/**
 * B13 - Fase 3 (Batch 4 - Outro) - Comunicacao ao Profissional (categoria
 * `outro`, CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida
 * via `DocumentBuilder`. Conteudo fielmente re-autorado a partir do
 * template legado real (`legado.js`, banco vivo id `uzjyn58eee1zolt`).
 * `EMPRESA.NOME_FANTASIA`/`EMPRESA.TELEFONE` mapeados para campos de
 * negocio proprios (achado ja registrado nos lotes anteriores).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'comunicacao-profissional';
export const NOME = 'Comunicação ao Profissional';
export const CATEGORIA = 'outro';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Data', '{{comunicacaoProfissional.dataEmissao}}', { tipoDado: 'data', obrigatorio: true })
    .Field('Para', '{{comunicacaoProfissional.profissionalNome}}', { tipoDado: 'nomeCompleto', obrigatorio: true })
    .Field('Função', '{{comunicacaoProfissional.profissionalFuncao}}');

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A coordenação da {{comunicacaoProfissional.empresaNomeFantasia}} comunica as seguintes informações referentes à sua escala/atendimento:' } });
  builder.Callout('info', 'Assunto: {{comunicacaoProfissional.assunto}}. {{comunicacaoProfissional.conteudo}}');

  builder.Section('Ação Necessária', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{comunicacaoProfissional.acaoNecessaria}}' } });

  builder.Section('Prazo para Confirmação', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Solicitamos confirmação de recebimento e ação até: {{comunicacaoProfissional.prazoConfirmacao}}.' } });
  builder.Callout('atencao', 'A não confirmação neste prazo poderá resultar em remanejamento da escala e aplicação das penalidades previstas no contrato de prestação.');
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Dúvidas: {{comunicacaoProfissional.telefoneContato}}.' } });

  builder.Signature('{{comunicacaoProfissional.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
