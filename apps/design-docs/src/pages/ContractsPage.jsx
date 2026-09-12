import { Codigo, Mono, Nota, Secao, Subtitulo, Tabela, Titulo } from '@/components/Doc.jsx';

/**
 * ContractsPage — os contratos de qualidade
 * ============================================================================
 * Um contrato não é um teste a mais: é uma regra do sistema que passou a ter
 * quem a cobre. Esta página existe para que a regra seja lida antes de ser
 * violada — e para que a violação, quando acontecer, tenha explicação.
 */

const CONTRATOS = [
  {
    id: 'CT-DS-01',
    nome: 'Zero valor visual cru',
    arquivo: '__contracts__/ct-ds-01-zero-valor-cru.test.js',
    problema:
      'Um hex, um px ou um cubic-bezier escrito direto no componente é um valor que o Theme Global nunca vai conseguir mudar. A regra “tudo por token” sem verificação é boa intenção: ela sobrevive à primeira semana e morre na terceira.',
    comoFunciona:
      'Varre todos os arquivos de src/design-system procurando hex, medida com unidade, duração, cubic-bezier, rgb/hsl, color-mix e classe Tailwind com valor arbitrário. Também proíbe margem externa e outline:none sem :focus-visible. As exclusões são fechadas e justificadas: só os arquivos que DEFINEM tokens podem conter literais.',
    trabalhou: [
      'Fase 3 — acusou os três literais novos de Badge (7px, 2px, 6px) e obrigou a registrá-los com o trecho da especificação que os autoriza.',
      'Fase 4 — acusou --ds-card-accent-width: 3px, idem.',
      'Fase 4 — acusou os títulos da matriz visual ("ponto de 6px") como medidas. Não se abriu exceção: os títulos foram reescritos.',
    ],
  },
  {
    id: 'CT-DS-02',
    nome: 'Uma única classe por propriedade CSS',
    arquivo: '__contracts__/ct-ds-02-uma-classe-por-propriedade.test.js',
    problema:
      'A família Campos compunha a classe do controle concatenando variante e estado: bg-ds-field-default-bg + bg-ds-field-disabled-bg. As duas são a MESMA propriedade CSS. Quando isso acontece, quem vence não é a ordem da string — é a ordem em que o Tailwind gerou a folha. Resultado medido em navegador: readonly e disabled perdiam a tinta. Nenhum teste unitário pegaria: as duas classes estavam lá.',
    comoFunciona:
      'Exercita as funções de composição reais de todas as famílias, com todas as combinações de variante e estado, e falha se duas classes disputarem a mesma propriedade dentro do mesmo namespace de variante. Sabe distinguir os falsos conflitos: text-ds-body é tamanho de fonte e text-ds-field-text é cor; ring-2 é largura e ring-ds-button-ring é cor; border-b é largura por lado e border-ds-card-header-border é cor.',
    trabalhou: [
      'Fase 3 — acusou um falso positivo do próprio classificador (ring-2 tratado como cor), corrigido com auto-teste.',
      'Fase 4 — acusou border-b × border-ds-card-header-border. O contrato foi ampliado para separar largura de cor por lado.',
    ],
  },
];

export function ContractsPage() {
  return (
    <article>
      <Titulo>Quality Contracts</Titulo>
      <Subtitulo>
        Regras do sistema que passaram a ter quem as cubra. Cada contrato existe porque alguma coisa
        quebrou — ou quebraria — sem ele.
      </Subtitulo>

      <Secao id="principio" titulo="O princípio">
        <Nota tom="regra">
          Toda correção de composição descoberta no futuro resulta em <strong>ampliação</strong> do
          contrato, <strong>nunca em exceção</strong> (D34). Um contrato que ganha exceções vira
          decoração.
        </Nota>
      </Secao>

      {CONTRATOS.map((contrato) => (
        <Secao key={contrato.id} id={contrato.id.toLowerCase()} titulo={`${contrato.id} · ${contrato.nome}`}>
          <p>
            <Mono>{contrato.arquivo}</Mono>
          </p>

          <h3 className="mt-4 text-sm font-semibold text-slate-900">O problema que evita</h3>
          <p>{contrato.problema}</p>

          <h3 className="mt-4 text-sm font-semibold text-slate-900">Como funciona</h3>
          <p>{contrato.comoFunciona}</p>

          <h3 className="mt-4 text-sm font-semibold text-slate-900">Quando trabalhou</h3>
          <ul className="list-disc space-y-1 pl-5">
            {contrato.trabalhou.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Secao>
      ))}

      <Secao id="ct-ds-03" titulo="CT-DS-03 · API pública congelada">
        <p>
          <Mono>__contracts__/ct-ds-03-api-publica.test.js</Mono>
        </p>

        <h3 className="mt-4 text-sm font-semibold text-slate-900">O problema que evita</h3>
        <p>
          A migração do ERP vai importar desta biblioteca em dezenas de telas. Um rename de prop, um
          export removido ou um valor a menos numa union quebram essas telas silenciosamente — o
          build passa, a tela some. Este contrato transforma cada uma dessas mudanças em build
          vermelho.
        </p>

        <h3 className="mt-4 text-sm font-semibold text-slate-900">Como funciona</h3>
        <p>
          Cruza <strong>quatro fontes</strong>: o manifesto versionado, os exports do barrel público
          em runtime, os do barrel interno em runtime e as declarações dos <Mono>.d.ts</Mono>. Nada é
          escrito à mão — o manifesto é gerado, e o contrato regenera e compara.
        </p>
        <Codigo>{`npm run ds:api --prefix apps/web     # gera api.manifest.json

CT-DS-03 verifica, entre outras coisas:
  · os exports em runtime são exatamente os congelados
  · nenhum nome sai pelos dois barrels ao mesmo tempo
  · nenhum componente foi parar no barrel interno
  · as unions declaradas no tipo batem com as publicadas como constante
  · nenhuma prop opcional virou obrigatória
  · nenhum componente mistura tone, state e signal na mesma interface`}</Codigo>

        <h3 className="mt-4 text-sm font-semibold text-slate-900">Quando trabalhou</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Fase 5.1 — acusou que as props herdadas de uma interface não exportada ficavam invisíveis
            ao manifesto: metade da superfície pública de <Mono>Input</Mono> e{' '}
            <Mono>Textarea</Mono> teria sido congelada sem cobertura.
          </li>
          <li>
            Fase 5.1 — acusou que o <Mono>tone</Mono> dentro do objeto <Mono>delta</Mono> do{' '}
            <Mono>KpiCard</Mono> estava sendo lido como qualificador do próprio card. O gerador
            passou a ignorar objetos aninhados.
          </li>
        </ul>
      </Secao>

      <Secao id="vocabulario" titulo="Vocabulário de qualificação · tone × state × signal">
        <p>
          As três props parecem a mesma ideia e não são. O contrato registra a distinção para que a
          próxima família não invente um quarto nome:
        </p>
        <Tabela
          colunas={['prop', 'responde', 'quem decide']}
          linhas={[
            [<Mono key="a">tone</Mono>, 'Que papel semântico este conteúdo cumpre?', 'o vocabulário do domínio'],
            [<Mono key="b">state</Mono>, 'Em que situação de interação este controle está?', 'o próprio componente'],
            [<Mono key="c">signal</Mono>, 'Este dado exige atenção operacional agora?', 'a regra de negócio'],
          ]}
        />
        <Nota tom="regra">
          CT-DS-03 falha se um componente expuser mais de um dos três na mesma interface — e falha se
          um quarto nome aparecer.
        </Nota>
      </Secao>

      <Secao id="demais" titulo="Os outros contratos da biblioteca">
        <Tabela
          colunas={['arquivo', 'cobre']}
          linhas={[
            [<Mono key="a">tokens.parity.test.js</Mono>, 'Paridade CSS ↔ JS das camadas 1 e 2 — nome, valor e ordem.'],
            [<Mono key="b">tokens.contract.test.js</Mono>, 'Inventário congelado da fundação, nomenclatura aprovada e Tema Global nos dois modos.'],
            [<Mono key="c">components.contract.test.js</Mono>, 'Camada 3: paridade, regra de composição, ponte com o Theme Global e anatomia de cada família.'],
            [<Mono key="d">configurationEngine.dsBridge.test.js</Mono>, 'A ponte ligada: campo preenchido pinta os dois mundos; campo vazio devolve a identidade congelada.'],
          ]}
        />
      </Secao>
    </article>
  );
}

export default ContractsPage;
