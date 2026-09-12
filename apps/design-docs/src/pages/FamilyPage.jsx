/**
 * FamilyPage.jsx — Renderizador único das páginas de família
 * ============================================================================
 * As quatro famílias documentam as MESMAS dezessete seções, na mesma ordem.
 * Quatro páginas escritas à mão divergiriam na terceira semana: uma ganharia
 * uma seção, outra perderia, e a documentação deixaria de ser comparável.
 *
 * Aqui a página é o renderizador e cada família entrega só o seu conteúdo.
 * Props, eventos e slots não são escritos por ninguém — vêm do manifesto da
 * API, gerado dos `.d.ts` e congelado por CT-DS-03.
 */
import { DS_API_MANIFEST, DS_COMPONENT_TOKENS, resolveDsToken } from '@ds';
import {
  CertoErrado,
  Codigo,
  Lista,
  Mono,
  Nota,
  Palco,
  Secao,
  Subtitulo,
  Tabela,
  Titulo,
} from '@/components/Doc.jsx';
import { AmostraDeToken } from '@/components/AmostraDeToken.jsx';

const TABELA = { extra: DS_COMPONENT_TOKENS };

/** Troca o nome do alias pelos valores que ele representa. */
function tipoLegivel(tipo, unions) {
  const valores = unions[tipo.replace(/\[\]$/, '')];
  return valores ? valores.map((v) => `'${v}'`).join(' | ') : tipo;
}

export function FamilyPage({ spec }) {
  // A superfície vem do MANIFESTO, gerado dos `.d.ts` e congelado por
  // CT-DS-03 — não de um parser próprio da documentação. Um parser aqui seria
  // uma segunda leitura dos mesmos tipos, livre para divergir.
  const doManifesto = DS_API_MANIFEST.familias.find((f) => f.familia === spec.familia);
  const unions = doManifesto.unions;
  const interfaces = doManifesto.componentes;

  const tokens = Object.keys(DS_COMPONENT_TOKENS)
    .filter((nome) => spec.prefixosDeToken.some((prefixo) => nome.startsWith(prefixo)))
    .map((nome) => ({
      nome,
      valor: DS_COMPONENT_TOKENS[nome],
      resolvido: resolveDsToken(nome, TABELA),
    }));

  const props = interfaces.flatMap((i) =>
    i.props.map((p) => ({ ...p, componente: i.componente })),
  );
  const eventos = props.filter((p) => p.categoria === 'evento');
  const slots = props.filter((p) => p.categoria === 'slot');
  const configuraveis = props.filter((p) => p.categoria === 'prop');

  const linhaDeProp = (p) => [
    <Mono key="n">{p.nome}</Mono>,
    <Mono key="c">{p.componente}</Mono>,
    <span key="t" className="font-mono text-xs">{tipoLegivel(p.tipo, unions)}</span>,
    p.obrigatoria ? 'sim' : '—',
  ];

  return (
    <article>
      <Titulo>{spec.titulo}</Titulo>
      <Subtitulo>{spec.objetivo}</Subtitulo>

      <Secao id="introducao" titulo="Introdução">
        {spec.introducao}
      </Secao>

      <Secao id="quando-usar" titulo="Quando usar">
        <Lista itens={spec.quandoUsar} />
      </Secao>

      <Secao id="quando-nao-usar" titulo="Quando NÃO usar">
        <Lista itens={spec.quandoNaoUsar} />
      </Secao>

      <Secao id="anatomia" titulo="Anatomia">
        {spec.anatomia.descricao}
        <Codigo>{spec.anatomia.diagrama}</Codigo>
        {spec.anatomia.palco && <Palco titulo="anatomia">{spec.anatomia.palco}</Palco>}
      </Secao>

      <Secao id="variantes" titulo="Variantes">
        {spec.variantes.descricao}
        <Palco titulo="variantes">{spec.variantes.palco}</Palco>
      </Secao>

      <Secao id="estados" titulo="Estados">
        {spec.estados.descricao}
        <Palco titulo="estados">{spec.estados.palco}</Palco>
      </Secao>

      {/* Só a família Badges declara esta seção (DS-006): é onde a escala
          categórica é apresentada ao lado dos tons, que é a única forma de a
          diferença entre "classifica" e "qualifica" ficar evidente. */}
      {spec.categorias && (
        <Secao id="categorias" titulo="Escala categórica">
          {spec.categorias.descricao}
          <Palco titulo="categorias">{spec.categorias.palco}</Palco>
        </Secao>
      )}

      <Secao id="tokens" titulo="Tokens utilizados">
        <p>
          {tokens.length} tokens da camada 3. Todos referenciam camada 1 ou 2 — é o que permite
          repintar esta família sem repintar o resto do produto.
        </p>
        <Tabela
          colunas={['token', 'referencia', 'resolve para']}
          linhas={tokens.map((t) => [
            <Mono key="n">{t.nome}</Mono>,
            <span key="v" className="font-mono text-xs text-slate-500">{t.valor}</span>,
            <AmostraDeToken key="r" valor={t.resolvido} />,
          ])}
        />
      </Secao>

      <Secao id="exemplos" titulo="Exemplos">
        <div className="space-y-6">
          {spec.exemplos.map((exemplo) => (
            <div key={exemplo.titulo}>
              <h3 className="text-sm font-semibold text-slate-900">{exemplo.titulo}</h3>
              <p className="mb-3 mt-1 text-sm text-slate-600">{exemplo.descricao}</p>
              <Palco>{exemplo.render}</Palco>
            </div>
          ))}
        </div>
      </Secao>

      <Secao id="boas-praticas" titulo="Boas práticas e anti-patterns">
        <CertoErrado certo={spec.boasPraticas} errado={spec.antiPatterns} />
      </Secao>

      <Secao id="acessibilidade" titulo="Acessibilidade">
        <Lista itens={spec.acessibilidade} />
        <Nota tom="regra">
          Verificado com <Mono>jest-axe</Mono> em todas as variantes e estados desta família, e o
          valor pintado é conferido em navegador real pela suíte do Playwright.
        </Nota>
      </Secao>

      <Secao id="codigo" titulo="Código de exemplo">
        <Codigo>{spec.codigo}</Codigo>
      </Secao>

      <Secao id="props" titulo="Props">
        <p>
          Gerado do manifesto da API (<Mono>{doManifesto.arquivoDeTipos}</Mono>) — não escrito
          à mão, e congelado por CT-DS-03.
        </p>
        <Tabela
          colunas={['prop', 'componente', 'tipo', 'obrigatória']}
          linhas={configuraveis.map(linhaDeProp)}
        />
      </Secao>

      <Secao id="eventos" titulo="Eventos">
        <Tabela
          colunas={['evento', 'componente', 'tipo', 'obrigatório']}
          linhas={eventos.map(linhaDeProp)}
          vazio="Esta família não expõe eventos."
        />
      </Secao>

      <Secao id="slots" titulo="Slots">
        <p>Props que aceitam conteúdo em vez de valor.</p>
        <Tabela
          colunas={['slot', 'componente', 'tipo', 'obrigatório']}
          linhas={slots.map(linhaDeProp)}
          vazio="Esta família não expõe slots."
        />
      </Secao>

      <Secao id="composicao" titulo="Composição">
        {spec.composicao.descricao}
        {spec.composicao.palco && <Palco titulo="composição">{spec.composicao.palco}</Palco>}
      </Secao>

      <Secao id="tema-global" titulo="Integração com Theme Global">
        {spec.temaGlobal}
        <Nota tom="info">
          A demonstração ao vivo está na página <strong>Theme Global</strong>: trocar um token da
          camada 3 repinta só esta família; trocar <Mono>--ds-brand-primary</Mono> repinta a cadeia
          inteira.
        </Nota>
      </Secao>
    </article>
  );
}

export default FamilyPage;
