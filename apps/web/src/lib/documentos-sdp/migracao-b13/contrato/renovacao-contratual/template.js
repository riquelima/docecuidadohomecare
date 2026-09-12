/**
 * B13 · Fase 3 (Batch 1 — Contrato) — Renovação Contratual (categoria
 * `contrato`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `vl9ayef2plsexgc`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'renovacao-contratual';
export const NOME = 'Renovação Contratual';
export const CATEGORIA = 'contrato';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Partes', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Prestadora', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Razão Social', valor: '{{empresa.razaoSocial}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CNPJ', valor: '{{empresa.cnpj}}', tipoDado: 'cpfCnpj', obrigatorio: true } },
    ],
  });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Contratante', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Nome', valor: '{{renovacaoContratual.responsavelNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CPF', valor: '{{renovacaoContratual.responsavelCpf}}', tipoDado: 'cpfCnpj', obrigatorio: true } },
    ],
  });
  builder.Field('Paciente', '{{renovacaoContratual.pacienteNome}}', { obrigatorio: true });

  builder.Section('I. Do Contrato Original', { nivel: 1, numerada: false });
  builder
    .Field('Contrato n.º', '{{renovacaoContratual.numero}}', { obrigatorio: true })
    .Field('Firmado em', '{{renovacaoContratual.dataInicioOriginal}}', { tipoDado: 'data' })
    .Field('Vencimento em', '{{renovacaoContratual.dataFimOriginal}}', { tipoDado: 'data' });

  builder.Section('II. Da Renovação', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'As partes resolvem renovar o contrato acima por mais 12 (doze) meses, a partir de {{renovacaoContratual.dataFimOriginal}}, mantendo-se todas as demais cláusulas e condições do contrato original, exceto as aqui expressamente alteradas.' } });

  builder.Section('III. Dos Valores Renovados', { nivel: 1, numerada: false });
  builder
    .Field('Valor Mensal dos Serviços', '{{renovacaoContratual.valorMensal}}', { tipoDado: 'moeda', obrigatorio: true })
    .Field('Dia de Vencimento', '{{renovacaoContratual.diaVencimento}}')
    .Field('Forma de Cobrança', '{{renovacaoContratual.formaCobranca}}');

  builder.Section('IV. Do Reajuste', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O valor aqui estabelecido já contempla o reajuste anual pelo índice IPCA aplicado sobre o período anterior. A próxima atualização ocorrerá após 12 (doze) meses da data de renovação.' } });

  builder.Section('V. Das Demais Condições', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Permanecem inalteradas todas as demais cláusulas e condições do Contrato de Prestação de Serviços original n.º {{renovacaoContratual.numero}}, passando este Termo a fazer parte integrante do referido instrumento.' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{renovacaoContratual.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
