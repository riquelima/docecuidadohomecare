import { AmostraDeToken } from '@/components/AmostraDeToken.jsx';
import { Codigo, Mono, Nota, Secao, Subtitulo, Tabela, Titulo } from '@/components/Doc.jsx';
import { contarCamadas, montarCamadas } from '@/lib/tokenGroups.js';

/**
 * TokensPage — as três camadas, visíveis
 * ============================================================================
 * Somente visualização. Editar token é responsabilidade do Theme Global no
 * produto — não desta documentação.
 */
export function TokensPage() {
  const camadas = montarCamadas();
  const total = contarCamadas();

  return (
    <article>
      <Titulo>Design Tokens</Titulo>
      <Subtitulo>
        {total.primitivos + total.semanticos + total.componentes} tokens em três camadas. Cada camada
        só referencia a anterior — é isso que permite repintar um componente sem repintar o produto
        inteiro.
      </Subtitulo>

      <Secao id="cadeia" titulo="A cadeia">
        <Codigo>{`Camada 1 · PRIMITIVOS      --ds-color-teal-700, --ds-space-4, --ds-radius-sm
   (a paleta bruta)        ${total.primitivos} tokens
        ↓ referencia
Camada 2 · SEMÂNTICOS      --ds-semantic-positive-bg, --ds-text-color-primary
   (o papel no produto)    ${total.semanticos} tokens
        ↓ referencia
Camada 3 · COMPONENTE      --ds-button-primary-bg, --ds-field-focus-border
   (o slot editável)       ${total.componentes} tokens
        ↓ consumido por
COMPONENTES  →  TELAS`}</Codigo>
        <Nota tom="regra">
          O componente lê <strong>só</strong> da camada 3. Se lesse da camada 1, mudar a cor do botão
          mudaria link, foco, filete da interseção e gráfico junto.
        </Nota>
      </Secao>

      {camadas.map((camada) => (
        <Secao
          key={camada.camada}
          id={camada.titulo.toLowerCase()}
          titulo={`${camada.camada} · ${camada.titulo}`}
        >
          <p>{camada.descricao}</p>
          <div className="space-y-6">
            {camada.grupos
              .filter((grupo) => grupo.tokens.length)
              .map((grupo) => (
                <div key={grupo.titulo}>
                  <h3 className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    {grupo.titulo} · {grupo.tokens.length}
                  </h3>
                  <Tabela
                    colunas={['token', 'declarado como', 'resolve para']}
                    linhas={grupo.tokens.map((t) => [
                      <Mono key="n">{t.nome}</Mono>,
                      <span key="v" className="font-mono text-xs text-slate-500">
                        {t.valor}
                      </span>,
                      <AmostraDeToken key="r" valor={t.resolvido} />,
                    ])}
                  />
                </div>
              ))}
          </div>
        </Secao>
      ))}

      <Secao id="governanca" titulo="Governança">
        <p>
          A <strong>definição</strong> de um token — nome, papel, camada e valor padrão — está
          congelada e só muda por ADR. O <strong>valor efetivo em runtime</strong> é configurável
          pelo Theme Global, dentro da superfície autorizada. É a distinção estabelecida em D25.
        </p>
        <p>
          O inventário está travado por contrato: renomear, remover ou acrescentar token quebra o
          build até que a mudança passe pela governança.
        </p>
      </Secao>
    </article>
  );
}

export default TokensPage;
