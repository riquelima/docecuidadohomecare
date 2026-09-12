/**
 * B13 · Fase 3 (Batch 2 — Proposta) — Estudo Comercial (categoria
 * `proposta`, RE-AUTORIA MANUAL conforme G-10.2 §6.1). Árvore construída
 * EXCLUSIVAMENTE via `DocumentBuilder` (`@/lib/sdp`) — zero HTML/CSS
 * próprios. Conteúdo fielmente re-autorado a partir do template legado real
 * (`legado.js`, banco vivo id `7wfyn8ej0zq7lx9`).
 *
 * Achado do lote: a Cláusula "3. Opções de Atendimento" do legado é uma
 * tabela com 2 linhas de valor literal "A consultar" e só a 3ª linha
 * (24h Contínuo) tem valor dinâmico — mistura de literal+placeholder na
 * MESMA coluna de uma `Table`. Re-autorada com `Field` (rótulo = modalidade,
 * valor = texto literal ou placeholder conforme o caso), evitando o
 * antipadrão de `Table.linhas` literal com placeholder embutido em célula
 * (ver B13_FASE3_BATCH2.md §1 — não é resolvido pelo pipeline).
 * `EMPRESA.RESPONSAVEL`/`EMPRESA.TELEFONE` não têm campo escalar em
 * `empresa.*` (catálogo oficial só expõe `nome`/`razaoSocial`/`cnpj`/
 * `slogan`/`endereco`/`contatos[]`) — mapeados para campos de negócio.
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'estudo-comercial';
export const NOME = 'Estudo Comercial';
export const CATEGORIA = 'proposta';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.Section('1. Dados do Paciente', { nivel: 1, numerada: false });
  builder
    .Field('Paciente', '{{estudoComercial.pacienteNome}}', { obrigatorio: true })
    .Field('Idade', '{{estudoComercial.pacienteIdade}}')
    .Field('Diagnóstico', '{{estudoComercial.pacienteDiagnostico}}')
    .Field('Plano de Saúde', '{{estudoComercial.pacientePlanoSaude}}')
    .Field('Endereço de Atendimento', '{{estudoComercial.pacienteEndereco}}', { tipoDado: 'endereco' });

  builder.Section('2. Avaliação das Necessidades', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Com base nas informações coletadas durante a avaliação inicial, identificamos as seguintes necessidades de cuidado:' } });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      itens: [
        'Cuidados básicos de higiene pessoal e conforto',
        'Acompanhamento e suporte à mobilidade',
        'Controle e administração de medicamentos conforme prescrição médica',
        'Monitoramento de sinais vitais',
        'Suporte à alimentação e hidratação',
      ],
    },
  });

  builder.Section('3. Opções de Atendimento', { nivel: 1, numerada: false });
  builder
    .Field('12h Diurno', 'A consultar — profissional das 07h às 19h, 30 plantões/mês')
    .Field('12h Noturno', 'A consultar — profissional das 19h às 07h, 30 plantões/mês')
    .Field('24h Contínuo', '{{estudoComercial.valorMensal}}', { tipoDado: 'moeda' });

  builder.Section('4. Simulação Financeira — Opção Recomendada', { nivel: 1, numerada: false });
  builder
    .Field('Modalidade Recomendada', '{{estudoComercial.modalidadeRecomendada}}', { obrigatorio: true })
    .Field('Carga Horária', '{{estudoComercial.cargaHoraria}}')
    .Field('Valor Mensal', '{{estudoComercial.valorMensal}}', { tipoDado: 'moeda', obrigatorio: true })
    .Field('Valor Diário', '{{estudoComercial.valorDiario}}', { tipoDado: 'moeda' })
    .Field('Plantões/Mês', '{{estudoComercial.plantoesMes}}')
    .Field('Forma de Pagamento', '{{estudoComercial.formaCobranca}}')
    .Field('Dia de Vencimento', '{{estudoComercial.diaVencimento}}');

  builder.Section('5. Equipe Técnica', { nivel: 1, numerada: false });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'O atendimento será supervisionado pela nossa coordenação de enfermagem:' } });
  builder
    .Field('Enfermeiro(a) Responsável', '{{estudoComercial.enfermeiroNome}}', { obrigatorio: true })
    .Field('Registro COREN', '{{estudoComercial.enfermeiroCoren}}');

  builder.Callout('info', 'Nosso compromisso: todo paciente da {{empresa.nome}} recebe Plano Assistencial individualizado e supervisão periódica de enfermagem, garantindo qualidade e segurança no cuidado domiciliar.');

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: 'Estudo elaborado por: {{estudoComercial.elaboradoPor}} · Contato: {{estudoComercial.telefoneContato}}', alinhamento: 'inicio' } });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: false });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
