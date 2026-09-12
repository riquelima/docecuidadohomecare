/**
 * Ata de Reunião v1.0 — primeiro consumidor oficial da SDP (DDS-1 · B10)
 *
 * REGRA FUNDAMENTAL DO BLOCO: este arquivo é uma composição da árvore
 * semântica, construída EXCLUSIVAMENTE através do DocumentBuilder da SDP
 * (`@/lib/sdp` — a fachada pública, SC-ARQ-02 · CT-04). Não existe HTML, CSS,
 * layout, cabeçalho, rodapé ou componente próprios aqui — apenas Header(),
 * Section(), Table(), Field(), Callout(), Signature(), RevisionHistory() e
 * `anexar()` (o mesmo builder — usado para os 3 tipos de nó do catálogo de
 * 15 componentes que a Document API não expõe como atalho fluente dedicado:
 * Paragraph, ListBlock e Badge — 04_DOCUMENT_API.md §2 documenta 9 operações,
 * não 15; os tipos restantes continuam "plenamente expressáveis via árvore
 * literal + Validation", nota já registrada em `builder.js` desde o B1).
 * Nenhum HTML manual, nenhuma montagem própria — cada `anexar()` recebe um
 * nó semântico tipado, validado por `validarNo`/`validarArvoreOuFalhar` no
 * `build()`, exatamente como os nós produzidos pelos atalhos fluentes.
 *
 * TODOS os dados variáveis usam Placeholders oficiais (`{{ata.*}}`,
 * `{{empresa.*}}` via CompanyTheme) — nenhum valor de negócio hardcoded. As
 * poucas strings literais que existem (ex.: os itens do ListBlock de
 * encerramento) são texto PROCEDIMENTAL fixo do template — o mesmo padrão já
 * usado pelo exemplo normativo da própria especificação (`04_DOCUMENT_API.md`
 * §2.10: `Callout('nota', 'Documento sem valor fiscal.')` é literal) — nunca
 * dado de uma reunião específica.
 *
 * ESTRUTURA — exatamente as 14 seções homologadas (nenhuma adicional,
 * nenhuma removida): Identificação da reunião · Participantes · Objetivos ·
 * Pauta · Desenvolvimento · Decisões · Plano de ação · Pendências · Riscos ·
 * Observações · Próxima reunião · Encerramento · Assinaturas · Histórico de
 * revisões.
 */
import { criarBuilder } from '@/lib/sdp';

export const ATA_REUNIAO_CODIGO = 'ata-reuniao';
export const ATA_REUNIAO_NOME = 'Ata de Reunião';
export const ATA_REUNIAO_CATEGORIA = 'governanca';

/**
 * Constrói a árvore semântica da Ata de Reunião v1.0. Função pura: nenhuma
 * leitura de banco, nenhum conhecimento de empresa (marca só entra via slots
 * da Brand Layer em tempo de render/geração — SC-FUND-02/SC-ARQ-06).
 */
export function construirArvoreAtaReuniao() {
  const builder = criarBuilder({ template: ATA_REUNIAO_CODIGO, categoria: ATA_REUNIAO_CATEGORIA });

  builder
    .Header({ variante: 'padrao' })

    // 1 — Identificação da reunião
    .Section('Identificação da Reunião', { nivel: 1, numerada: true })
    .FieldGroup([
      { rotulo: 'Título da Reunião', valor: '{{ata.titulo}}', obrigatorio: true },
      { rotulo: 'Data', valor: '{{ata.data}}', tipoDado: 'data', obrigatorio: true },
      { rotulo: 'Horário de Início', valor: '{{ata.horarioInicio}}', obrigatorio: true },
      { rotulo: 'Horário de Término', valor: '{{ata.horarioTermino}}', obrigatorio: false },
      { rotulo: 'Local', valor: '{{ata.local}}', obrigatorio: true },
      { rotulo: 'Tipo de Reunião', valor: '{{ata.tipoReuniao}}', obrigatorio: false },
      { rotulo: 'Convocada por', valor: '{{ata.convocadaPor}}', obrigatorio: false },
    ], { colunas: 3 });
  builder.anexar({ tipo: 'Badge', props: { texto: '{{ata.status}}', tom: 'info' } });

  builder
    // 2 — Participantes
    .Section('Participantes', { nivel: 1, numerada: true })
    .Table({
      colunas: [
        { chave: 'nome', rotulo: 'Nome', tipoDado: 'nomeCompleto' },
        { chave: 'papel', rotulo: 'Papel / Cargo' },
        { chave: 'presenca', rotulo: 'Presença', alinhamento: 'centro' },
      ],
      linhas: '{{ata.participantes}}',
      variante: 'zebrada',
    })

    // 3 — Objetivos
    .Section('Objetivos', { nivel: 1, numerada: true })
    .Field('Objetivo Principal', '{{ata.objetivoPrincipal}}', { obrigatorio: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{ata.objetivosDetalhados}}' } });

  builder
    // 4 — Pauta
    .Section('Pauta', { nivel: 1, numerada: true })
    .Table({
      colunas: [
        { chave: 'item', rotulo: 'Nº', alinhamento: 'centro' },
        { chave: 'assunto', rotulo: 'Assunto' },
        { chave: 'responsavel', rotulo: 'Responsável' },
      ],
      linhas: '{{ata.pauta}}',
    })

    // 5 — Desenvolvimento
    .Section('Desenvolvimento', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{ata.desenvolvimento}}' } });

  builder
    // 6 — Decisões
    .Section('Decisões', { nivel: 1, numerada: true })
    .Table({
      colunas: [
        { chave: 'decisao', rotulo: 'Decisão' },
        { chave: 'responsavel', rotulo: 'Responsável' },
        { chave: 'prazo', rotulo: 'Prazo', tipoDado: 'data' },
      ],
      linhas: '{{ata.decisoes}}',
    })

    // 7 — Plano de ação
    .Section('Plano de Ação', { nivel: 1, numerada: true })
    .Table({
      colunas: [
        { chave: 'acao', rotulo: 'Ação' },
        { chave: 'responsavel', rotulo: 'Responsável' },
        { chave: 'prazo', rotulo: 'Prazo', tipoDado: 'data' },
        { chave: 'status', rotulo: 'Status' },
      ],
      linhas: '{{ata.planoAcao}}',
    })

    // 8 — Pendências
    .Section('Pendências', { nivel: 1, numerada: true })
    .Table({
      colunas: [
        { chave: 'pendencia', rotulo: 'Pendência' },
        { chave: 'responsavel', rotulo: 'Responsável' },
        { chave: 'prazo', rotulo: 'Prazo', tipoDado: 'data' },
      ],
      linhas: '{{ata.pendencias}}',
    })

    // 9 — Riscos
    .Section('Riscos', { nivel: 1, numerada: true })
    .Table({
      colunas: [
        { chave: 'risco', rotulo: 'Risco Identificado' },
        { chave: 'impacto', rotulo: 'Impacto' },
        { chave: 'mitigacao', rotulo: 'Mitigação' },
      ],
      linhas: '{{ata.riscos}}',
    })
    .Callout('atencao', '{{ata.alertaRiscos}}')

    // 10 — Observações
    .Section('Observações', { nivel: 1, numerada: true });
  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{ata.observacoes}}' } });

  builder
    // 11 — Próxima reunião
    .Section('Próxima Reunião', { nivel: 1, numerada: true })
    .FieldGroup([
      { rotulo: 'Data Prevista', valor: '{{ata.proximaReuniaoData}}', tipoDado: 'data', obrigatorio: false },
      { rotulo: 'Local / Formato', valor: '{{ata.proximaReuniaoLocal}}', obrigatorio: false },
      { rotulo: 'Pauta Preliminar', valor: '{{ata.proximaReuniaoPauta}}', obrigatorio: false },
    ], { colunas: 3 })

    // 12 — Encerramento
    .Section('Encerramento', { nivel: 1, numerada: true });
  builder.anexar({
    tipo: 'Paragraph',
    props: { conteudo: 'Nada mais havendo a tratar, a reunião foi encerrada às {{ata.horarioEncerramento}} por {{ata.encerradaPor}}, lavrando-se a presente ata que, lida e aprovada, segue assinada pelos presentes.' },
  });
  builder.anexar({
    tipo: 'ListBlock',
    props: {
      ordenada: false,
      // Texto procedimental FIXO do template (mesmo padrão do Callout literal
      // do exemplo normativo 04 §2.10) — não é dado de uma reunião específica.
      itens: [
        'Esta ata é parte integrante dos registros oficiais da organização.',
        'Após aprovação, a ata é considerada documento final e não é passível de alteração unilateral.',
        'Divergências de conteúdo devem ser formalizadas em até 5 (cinco) dias úteis após a distribuição.',
      ],
    },
  });

  builder
    // 13 — Assinaturas
    .Section('Assinaturas', { nivel: 1, numerada: true })
    .Signature('{{ata.signatarios}}', { layoutGrupo: 'empilhado' })

    // 14 — Histórico de revisões
    .Section('Histórico de Revisões', { nivel: 1, numerada: true })
    .RevisionHistory('{{ata.historicoRevisoes}}', { titulo: 'Histórico de Revisões' })

    .Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });

  return builder.build();
}
