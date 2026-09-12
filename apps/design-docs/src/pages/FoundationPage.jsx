import { Mono, Nota, Secao, Subtitulo, Tabela, Titulo } from '@/components/Doc.jsx';

/**
 * FoundationPage — a Fundação e suas emendas
 * ============================================================================
 * Não duplica ADR nem o documento de emendas: referencia. Duplicar governança
 * é a forma mais rápida de ter duas versões da mesma regra.
 */

const EMENDAS = [
  {
    id: 'E-01',
    titulo: 'Counter — tamanho tipográfico',
    status: '✅ Aprovada',
    conflito: [
      ['Cap. 7 · Componentes', 'Counter em “mono 11”'],
      ['Cap. 14 · Fundação', '“nada abaixo de 12px, exceto o micro-label de 10px”'],
      ['Cap. 2.4 · Fundação', 'onze níveis tipográficos; 11px não é nenhum deles'],
    ],
    emenda:
      'O Counter usa --ds-text-micro (10px, mono, caixa alta). A exceção de micro-label do Cap. 14 passa a ser a definição oficial do Counter.',
    consequencia: '11px deixa de existir no sistema. Nenhum componente pode reintroduzi-lo sem ADR.',
  },
  {
    id: 'E-02',
    titulo: 'Filete de acento lateral — 3px',
    status: '⏳ Aguardando decisão',
    conflito: [
      ['Cap. 2.7 · Fundação', '“Borda: 1px sempre — 2px só em foco e em estado ativo de aba”'],
      ['Cap. 5 · Componentes', 'WarningCard com “borda esquerda 3px na cor do tom”'],
      ['Cap. 8 · Componentes', 'Toast com “borda esquerda 3px no tom”'],
      ['AppShell · Turno 4', 'removeu a barra de 3px DO KPI — “um alerta nunca é maior que o dado que ele qualifica”'],
    ],
    emenda:
      'Recomendação: manter 3px e emendar o Cap. 2.7 para distinguir borda de contorno (1px, 2px em foco) de filete de acento lateral (3px, exclusivo de WarningCard, Alert e Toast).',
    consequencia:
      'Implementado como --ds-card-accent-width: 3px, conforme a recomendação. Reversível em uma linha se a decisão for outra.',
  },
];

export function FoundationPage() {
  return (
    <article>
      <Titulo>Fundação</Titulo>
      <Subtitulo>
        Princípios, tokens, motion, ícones, acessibilidade e governança. Quando um capítulo de
        componente contraria a Fundação, a Fundação prevalece — e a divergência vira emenda
        registrada, em vez de folclore.
      </Subtitulo>

      <Secao id="precedencia" titulo="Regra de precedência">
        <Nota tom="regra">
          <strong>A Fundação prevalece sobre a especificação individual dos componentes.</strong>{' '}
          Esta regra resolve conflito entre dois trechos congelados; ela <strong>não</strong> autoriza
          reinterpretar identidade visual nem criar terceira via.
        </Nota>
        <p>
          Oficializada em D32. O documento vivo é{' '}
          <Mono>docs/design-system/anexos/EMENDAS_FUNDACAO.md</Mono> — esta página o espelha para leitura, sem
          duplicar a governança.
        </p>
      </Secao>

      {EMENDAS.map((emenda) => (
        <Secao key={emenda.id} id={emenda.id.toLowerCase()} titulo={`${emenda.id} · ${emenda.titulo}`}>
          <p className="font-mono text-xs uppercase tracking-wider text-slate-500">{emenda.status}</p>

          <h3 className="mt-4 text-sm font-semibold text-slate-900">O conflito</h3>
          <Tabela colunas={['fonte', 'diz']} linhas={emenda.conflito} />

          <h3 className="mt-4 text-sm font-semibold text-slate-900">A emenda</h3>
          <p>{emenda.emenda}</p>

          <h3 className="mt-4 text-sm font-semibold text-slate-900">Consequência</h3>
          <p>{emenda.consequencia}</p>
        </Secao>
      ))}

      <Secao id="valores-default" titulo="Valores Institucionais Default">
        <p>
          A Fundação não especifica tudo. Onde ela é omissa — o hover de uma variante secundária, o
          padding de um badge, a cor de um chip — o valor adotado é um{' '}
          <strong>Valor Institucional Default</strong>: representa o comportamento padrão do Salutis
          Care OS, <strong>não</strong> faz parte da anatomia congelada, e pode ser personalizado
          pelo Theme Global através da camada 3.
        </p>
        <p>
          Nenhum desses valores foi inventado em silêncio: cada um está registrado com a regra do
          sistema da qual foi derivado, e vive em token — reversível em uma linha.
        </p>
      </Secao>

      <Secao id="governanca" titulo="Governança">
        <Tabela
          colunas={['mudança', 'classificação', 'precisa de']}
          linhas={[
            ['Correção visual sem mudar API nem medida', 'Patch', 'segue direto'],
            ['Novo estado, nova variante, novo componente', 'Minor', 'especificação aprovada'],
            ['Token de fundação, geometria do shell, escala tipográfica ou densidade', 'Major', 'revisão de identidade e aprovação explícita'],
          ]}
        />
        <p>
          Depreciação: nada é removido sem substituto nomeado. Componente depreciado ganha aviso na
          especificação, sobrevive uma versão minor e sai na próxima major.
        </p>
      </Secao>

      <Secao id="referencias" titulo="Onde a governança vive">
        <Tabela
          colunas={['documento', 'cobre']}
          linhas={[
            [<Mono key="a">ADR-DS-001</Mono>, 'D1–D8 e D21: nomenclatura, camadas, namespace, precedência documental, versionamento.'],
            [<Mono key="b">ADR-DS-002</Mono>, 'D22–D34: Theme Global como editor de tokens, três camadas, semáforo de validação, ponte, contratos permanentes.'],
            [<Mono key="c">EMENDAS_FUNDACAO.md</Mono>, 'E-01, E-02 e as próximas — conflitos entre capítulos e sua resolução.'],
            [<Mono key="d">PROPOSTA_DS_API_FREEZE_V1.md</Mono>, 'O congelamento da API pública, proposto e aguardando decisão.'],
          ]}
        />
      </Secao>
    </article>
  );
}

export default FoundationPage;
