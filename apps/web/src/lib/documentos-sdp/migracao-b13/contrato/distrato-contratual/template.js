/**
 * B13 · Fase 3 (Batch 1 — Contrato) — Distrato Contratual (categoria
 * `contrato`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `ihrmcj7ugitv8uk`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'distrato-contratual';
export const NOME = 'Distrato Contratual';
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
      { tipo: 'Field', props: { rotulo: 'Nome', valor: '{{distratoContratual.responsavelNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'CPF', valor: '{{distratoContratual.responsavelCpf}}', tipoDado: 'cpfCnpj', obrigatorio: true } },
    ],
  });
  builder
    .Field('Paciente', '{{distratoContratual.pacienteNome}}', { obrigatorio: true })
    .Field('Contrato n.º', '{{distratoContratual.numero}}', { obrigatorio: true })
    .Field('Firmado em', '{{distratoContratual.dataInicioContratoOriginal}}', { tipoDado: 'data' });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'As partes acima identificadas têm entre si, justa e acordada, a rescisão amigável do Contrato de Prestação de Serviços n.º {{distratoContratual.numero}}, nos termos a seguir.' } });

  builder.Section('I. Do Objeto', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'As partes resolvem, de comum acordo e sem litigiosidade, rescindir o contrato supracitado, que tinha como objeto a intermediação de profissionais de home care para atendimento domiciliar do(a) paciente {{distratoContratual.pacienteNome}}.' } });

  builder.Section('II. Da Data de Encerramento', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Fica estabelecido que os serviços serão encerrados na data abaixo, a partir da qual cessam todos os direitos e obrigações decorrentes do referido contrato, exceto aquelas expressamente ressalvadas neste instrumento.' } });
  builder.Field('Data de encerramento', '{{distratoContratual.dataEncerramento}}', { tipoDado: 'data', obrigatorio: true });

  builder.Section('III. Das Obrigações Pendentes', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'A CONTRATANTE declara que todos os valores relativos aos serviços prestados até a presente data estão devidamente quitados, não restando qualquer débito pendente.' } });
  builder.Callout('info', 'Não há débitos pendentes entre as partes, declarando-se plena quitação mútua.');

  builder.Section('IV. Da Devolução de Materiais', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Eventuais materiais, equipamentos ou documentos de propriedade de qualquer das partes deverão ser devolvidos em até 5 (cinco) dias úteis contados desta data.' } });

  builder.Section('V. Da Declaração de Quitação', { nivel: 1, numerada: false, quebra: 'evitar-interna' });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Rescindido o contrato nos termos acima, as partes declaram-se mutuamente quites e nada mais têm a reclamar uma da outra a qualquer título, seja no presente ou no futuro, dando-se plena, geral e irrevogável quitação.' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{distratoContratual.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
