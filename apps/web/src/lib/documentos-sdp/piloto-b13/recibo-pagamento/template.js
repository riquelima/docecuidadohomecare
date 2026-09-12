/**
 * B13 · Piloto — Recibo de Pagamento (categoria `recibo`, RE-AUTORIA MANUAL
 * conforme G-10.2 §6.1). Árvore construída EXCLUSIVAMENTE via
 * `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS próprios. Conteúdo
 * fielmente re-autorado a partir do template legado real (`legado.js`,
 * banco vivo id `fey5iivh0mz371t`), que é um documento em prosa corrida
 * (sem seções tituladas no corpo).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'recibo-pagamento'; // renomeado nesta rodada — removido o prefixo `piloto-` (nome interno do piloto B13); ver migration de renomeação e manifesto.js
export const NOME = 'Recibo de Pagamento';
export const CATEGORIA = 'recibo';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Identificação', { nivel: 1, numerada: false });
  builder
    .Field('Número', '{{reciboPagamento.numero}}', { obrigatorio: true })
    .Field('Emissão', '{{reciboPagamento.dataEmissao}}', { tipoDado: 'data' });

  builder.Section('Declaração de Recebimento', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Recebi de {{reciboPagamento.respFinanceiroNome}}, CPF {{reciboPagamento.respFinanceiroCpf}}, a quantia de:' } });
  builder.Callout('info', 'Valor recebido: {{reciboPagamento.valorMensal}}');
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Referente à prestação de serviços de home care ao(à) paciente {{reciboPagamento.pacienteNome}}, contrato N.º {{reciboPagamento.contratoNumero}}, competência: {{reciboPagamento.mesAno}}.' } });

  builder.Section('Detalhamento', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Detalhamento', colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Prestador', valor: '{{empresa.razaoSocial}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CNPJ', valor: '{{empresa.cnpj}}', tipoDado: 'cpfCnpj' } },
      { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{reciboPagamento.pacienteNome}}' } },
      { tipo: 'Field', props: { rotulo: 'Contrato', valor: '{{reciboPagamento.contratoNumero}}' } },
      { tipo: 'Field', props: { rotulo: 'Competência', valor: '{{reciboPagamento.mesAno}}' } },
      { tipo: 'Field', props: { rotulo: 'Valor', valor: '{{reciboPagamento.valorMensal}}', tipoDado: 'moeda', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Forma de Pagamento', valor: '{{reciboPagamento.formaCobranca}}' } },
    ],
  });

  builder.Section('Assinatura', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Por ser verdade, firmo o presente recibo para que produza seus devidos efeitos legais.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{reciboPagamento.pacienteCidade}}, {{reciboPagamento.dataEmissao}}.', alinhamento: 'centro' } });
  builder.Signature(
    [{ nome: '{{reciboPagamento.representanteEmpresa}}', papel: 'empresa' }],
    { layoutGrupo: 'lado-a-lado' },
  );

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
