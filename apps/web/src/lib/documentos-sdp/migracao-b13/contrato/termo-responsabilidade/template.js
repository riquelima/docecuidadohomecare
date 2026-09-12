/**
 * B13 · Fase 3 (Batch 1 — Contrato) — Termo de Responsabilidade (categoria
 * `contrato`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `aeegniba6fr9edt`).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'termo-responsabilidade';
export const NOME = 'Termo de Responsabilidade';
export const CATEGORIA = 'contrato';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('Declarante', { nivel: 1, numerada: false });
  builder
    .Field('Nome', '{{termoResponsabilidade.responsavelNome}}', { obrigatorio: true })
    .Field('CPF', '{{termoResponsabilidade.responsavelCpf}}', { tipoDado: 'cpfCnpj', obrigatorio: true })
    .Field('RG', '{{termoResponsabilidade.responsavelRg}}', { obrigatorio: true })
    .Field('Qualidade (parentesco)', '{{termoResponsabilidade.responsavelParentesco}}', { obrigatorio: true })
    .Field('Paciente', '{{termoResponsabilidade.pacienteNome}}', { obrigatorio: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O declarante acima identificado declara e assume as seguintes responsabilidades perante a {{empresa.nome}}.' } });

  builder.Section('I. Responsabilidades do Declarante', { nivel: 1, numerada: false });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: true,
      itens: [
        'Fornecer informações verdadeiras e completas sobre o estado de saúde, histórico médico, medicamentos em uso e condições gerais do paciente;',
        'Disponibilizar ambiente adequado, seguro e com as condições mínimas necessárias para a prestação dos cuidados domiciliares;',
        'Assegurar o fornecimento de materiais, equipamentos e medicamentos prescritos para o atendimento do paciente;',
        'Informar imediatamente a equipe coordenadora sobre quaisquer intercorrências, alterações no estado de saúde ou mudanças relevantes;',
        'Tratar com respeito e cordialidade todos os profissionais escalados para o atendimento do paciente;',
        'Não solicitar aos profissionais de cuidado a realização de tarefas alheias ao escopo contratado;',
        'Realizar os pagamentos nas datas acordadas em contrato;',
        'Comunicar com antecedência mínima de 48 horas sobre ausências, viagens ou alterações na rotina que impactem o atendimento.',
      ],
    },
  });

  builder.Section('II. Ciência sobre os Profissionais', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Declaro estar ciente de que os profissionais indicados pela {{empresa.nome}} são trabalhadores autônomos/parceiros, não existindo vínculo empregatício entre estes e a família, bem como que a contratação direta de qualquer profissional indicado constitui infração contratual sujeita às penalidades previstas.' } });

  builder.Section('III. Autorização para Emergências', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Em caso de emergência médica e na impossibilidade de contato imediato com o responsável, autorizo os profissionais de cuidado a acionar o SAMU (192) ou Corpo de Bombeiros (193) e a tomar as providências de primeiros socorros necessárias.' } });

  builder.Section('IV. Autorização de Imagem', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Autorizo o uso de imagens e vídeos do(a) paciente para fins exclusivamente institucionais da {{empresa.nome}}, conforme política de privacidade da empresa e em conformidade com a LGPD (Lei n.º 13.709/2018).' } });

  builder.Section('Assinaturas', { nivel: 1, numerada: false });
  builder.Signature('{{termoResponsabilidade.signatarios}}', { layoutGrupo: 'lado-a-lado' });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
