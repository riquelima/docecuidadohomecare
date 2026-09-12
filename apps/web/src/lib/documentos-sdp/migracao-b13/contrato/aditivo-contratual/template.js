/**
 * B13 · Fase 3 (Batch 1 — Contrato) — Aditivo Contratual (categoria
 * `contrato`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `0mlnoatu1u23dqd`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'aditivo-contratual';
export const NOME = 'Aditivo Contratual';
export const CATEGORIA = 'contrato';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Partes', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Contratada', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Razão Social', valor: '{{empresa.razaoSocial}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CNPJ', valor: '{{empresa.cnpj}}', tipoDado: 'cpfCnpj', obrigatorio: true } },
    ],
  });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Contratante', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Nome', valor: '{{aditivoContratual.responsavelNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CPF', valor: '{{aditivoContratual.responsavelCpf}}', tipoDado: 'cpfCnpj', obrigatorio: true } },
    ],
  });
  builder.anexar({
    tipo: 'FieldGroup',
    props: { titulo: 'Paciente', colunas: 2 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Nome', valor: '{{aditivoContratual.pacienteNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CPF', valor: '{{aditivoContratual.pacienteCpf}}', tipoDado: 'cpfCnpj' } },
    ],
  });
  builder
    .Field('Contrato Original N.º', '{{aditivoContratual.numero}}', { obrigatorio: true })
    .Field('Celebrado em', '{{aditivoContratual.dataInicioContratoOriginal}}', { tipoDado: 'data' });

  builder.Section('Cláusula 1ª — Do Objeto do Aditivo', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O presente Termo Aditivo tem por objeto alterar as seguintes condições do Contrato original, permanecendo inalteradas todas as demais cláusulas e condições não expressamente modificadas por este instrumento.' } });

  builder.Section('Cláusula 2ª — Das Alterações', { nivel: 1, numerada: false });
  builder.Callout('info', [
    'Exemplos de alterações comuns:',
    'Alteração de modalidade de atendimento',
    'Alteração de valor mensal',
    'Alteração de carga horária',
    'Inclusão ou exclusão de serviços',
    'Alteração de forma de pagamento',
  ]);
  builder.Field('Alterações específicas deste aditivo', '{{aditivoContratual.alteracoesDescricao}}', { obrigatorio: true });

  builder.Section('Cláusula 3ª — Da Vigência', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'As alterações introduzidas por este Termo Aditivo entrarão em vigor na data de sua assinatura pelas partes.' } });

  builder.Section('Cláusula 4ª — Da Ratificação', { nivel: 1, numerada: false, quebra: 'evitar-interna' });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'As demais cláusulas e condições do Contrato N.º {{aditivoContratual.numero}}, não expressamente alteradas pelo presente Termo Aditivo, permanecem em pleno vigor e são ratificadas pelas partes.' } });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'E por estarem justas e acordadas, as partes assinam o presente instrumento em 2 (duas) vias de igual teor.' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{aditivoContratual.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
