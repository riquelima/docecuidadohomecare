import { Badge, Button, Field, Input, KpiCard } from '@ds';
import { Mono, Nota, Palco, Secao, Subtitulo, Tabela, Titulo } from '@/components/Doc.jsx';
import { contarCamadas } from '@/lib/tokenGroups.js';

/**
 * HomePage — a prova visual de consistência
 * ============================================================================
 * A definição de pronto da v1.0 exige “uma página índice que renderiza todas
 * as famílias na mesma tela — a prova visual de consistência”. É esta.
 */
export function HomePage({ irPara }) {
  const total = contarCamadas();

  return (
    <article>
      <Titulo>Design System · Salutis Care OS</Titulo>
      <Subtitulo>
        Quatro famílias implementadas,{' '}
        {total.primitivos + total.semanticos + total.componentes} tokens em três camadas, e a
        identidade institucional congelada. Esta aplicação consome a Component Library exatamente
        como um consumidor externo faria.
      </Subtitulo>

      <Secao id="prova" titulo="Prova visual de consistência">
        <p>
          As quatro famílias na mesma tela. É aqui que uma deriva aparece: se uma família tivesse
          adotado outro raio, outra altura ou outro cinza, a diferença saltaria.
        </p>
        <Palco titulo="as quatro famílias juntas">
          <div className="grid w-full gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary">Novo paciente</Button>
              <Button>Filtros</Button>
              <Button variant="outline">Exportar</Button>
              <Badge tone="positive">ATIVO</Badge>
              <Badge tone="attention">ADMISSÃO</Badge>
              <Badge tone="critical">SUSPENSO</Badge>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome do paciente" hint="Como consta no documento oficial">
                <Input placeholder="Ex.: Maria Aparecida Souza" />
              </Field>
              <KpiCard
                label="Plantões hoje"
                value="47"
                unit="plantões"
                signal="attention"
                context="2 sem cobertura"
              />
            </div>
          </div>
        </Palco>
        <Nota tom="regra">
          Mesma altura de controle, mesmo raio, mesmo cinza de borda, mesma família tipográfica. A
          consistência não é disciplina de quem escreve — é consequência de todo mundo ler do mesmo
          token.
        </Nota>
      </Secao>

      <Secao id="familias" titulo="Famílias">
        <Tabela
          colunas={['família', 'estado', 'o que resolve']}
          linhas={[
            [
              <button key="b" type="button" className="font-medium text-teal-800 underline" onClick={() => irPara('button')}>Botões</button>,
              '✅ aceita',
              'Executar uma ação. Uma primária por tela.',
            ],
            [
              <button key="f" type="button" className="font-medium text-teal-800 underline" onClick={() => irPara('field')}>Campos</button>,
              '✅ aceita',
              'Capturar dado com o menor esforço e a menor chance de erro.',
            ],
            [
              <button key="g" type="button" className="font-medium text-teal-800 underline" onClick={() => irPara('badge')}>Badges</button>,
              '✅ aceita',
              'Comunicar estado de forma escaneável — sempre com texto.',
            ],
            [
              <button key="c" type="button" className="font-medium text-teal-800 underline" onClick={() => irPara('card')}>Cards</button>,
              '✅ aceita',
              'Agrupar informação que é lida junta.',
            ],
            ['Tabela · Feedback · Navegação · Formulários · Dashboard', '⬜ não iniciadas', 'Famílias 5 a 9.'],
          ]}
        />
      </Secao>

      <Secao id="arquitetura" titulo="A arquitetura em uma frase">
        <p>
          O Design System define a identidade institucional padrão e a anatomia dos componentes; o
          Theme Global personaliza os <strong>valores</strong> dos tokens autorizados, sem alterar a
          anatomia nem a implementação. Os componentes leem exclusivamente da camada 3 e respondem em
          runtime.
        </p>
        <p>
          Esta aplicação <strong>não pertence ao ERP</strong>: não compartilha <Mono>App.jsx</Mono>,
          não cria rotas no sistema e não importa nada além da biblioteca.
        </p>
      </Secao>
    </article>
  );
}

export default HomePage;
