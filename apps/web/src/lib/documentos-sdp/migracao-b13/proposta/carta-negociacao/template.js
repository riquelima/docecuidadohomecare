/**
 * B13 · Fase 3 (Batch 2 — Proposta) — Carta de Negociação (categoria
 * `proposta`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `vheb4koboluwv1n`).
 *
 * A cláusula "Condições Especiais Negociadas" do legado é uma `<table>` com
 * placeholders embutidos em célula (`{{CONTRATO.VALOR_MENSAL}}` etc.) — o
 * MESMO padrão identificado como não-resolvido pelo Placeholder Engine
 * (ver achado documentado em `estudo-comercial`/`simulacao-financeira` e
 * B13_FASE3_BATCH2.md §1, que também afeta o piloto `piloto-proposta-
 * comercial` já homologado). Re-autorada aqui como `Field`s individuais
 * (dado dinâmico por instância), nunca como `Table.linhas` literal.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'carta-negociacao';
export const NOME = 'Carta de Negociação';
export const CATEGORIA = 'proposta';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder
    .Field('Destinatário', '{{cartaNegociacao.responsavelNome}}', { obrigatorio: true })
    .Field('Responsável pelo(a) paciente', '{{cartaNegociacao.pacienteNome}}', { obrigatorio: true });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Carta de Condições Especiais de Negociação', alinhamento: 'centro' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Em atenção ao nosso entendimento sobre as necessidades do(a) paciente {{cartaNegociacao.pacienteNome}} e ao interesse da família em iniciar os serviços de home care com a {{empresa.nome}}, apresentamos formalmente as condições especiais acordadas:' } });

  builder.Section('Condições Especiais Negociadas', { nivel: 1, numerada: false });
  builder
    .Field('Valor Mensal Acordado', '{{cartaNegociacao.valorMensal}}', { tipoDado: 'moeda', obrigatorio: true })
    .Field('Início do Atendimento', '{{cartaNegociacao.dataInicio}}', { tipoDado: 'data', obrigatorio: true })
    .Field('Forma de Pagamento', '{{cartaNegociacao.formaCobranca}}')
    .Field('Dia do Vencimento', '{{cartaNegociacao.diaVencimento}}')
    .Field('Validade desta Proposta', '30 dias a partir desta data');

  builder.Section('Condições Gerais', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'As condições aqui apresentadas são válidas exclusivamente para a situação específica descrita neste documento e não constituem precedente para outros contratos. O valor acordado será reajustado anualmente pelo IPCA, independente de qualquer condição especial vigente.' } });

  builder.Section('Próximo Passo', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Para formalização, basta confirmar o aceite desta proposta e assinar o Contrato de Prestação de Serviços. Nossa equipe entrará em contato para agendar a implantação.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Agradecemos pela confiança e permanecemos à disposição.' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{cartaNegociacao.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
