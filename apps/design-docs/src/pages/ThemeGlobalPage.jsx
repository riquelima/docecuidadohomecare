import { Badge, Button, Card, Field, Input, KpiCard, resolveDsToken, DS_COMPONENT_TOKENS } from '@ds';
import { Codigo, Mono, Nota, Palco, Secao, Subtitulo, Titulo } from '@/components/Doc.jsx';
import { useThemeOverride } from '@/hooks/useThemeOverride.js';

/**
 * ThemeGlobalPage — a demonstração do mecanismo
 * ============================================================================
 * Mostra o fluxo oficial: identidade congelada → alteração de token →
 * componentes repintando, sem rebuild e sem recarregar.
 *
 * **Não reutiliza o Configuration Engine do ERP.** A sobrescrita aqui é uma
 * implementação própria da doc app (`useThemeOverride`), que usa o mesmo
 * mecanismo de produção — `documentElement.style.setProperty()` — sem
 * arrastar preferências, cache e persistência para dentro da documentação.
 */

const CONTROLES = [
  {
    token: '--ds-brand-primary',
    rotulo: 'Marca (camada 1)',
    ajuda: 'Repinta a cadeia inteira: botão, foco do campo, ponto do sparkline.',
  },
  {
    token: '--ds-button-primary-bg',
    rotulo: 'Fundo do botão primário (camada 3)',
    ajuda: 'Repinta só o botão. Link, foco e gráfico continuam na cor da marca.',
  },
  {
    token: '--ds-field-focus-border',
    rotulo: 'Borda de foco do campo (camada 3)',
    ajuda: 'Repinta só o campo em foco.',
  },
  {
    token: '--ds-badge-positive-bg',
    rotulo: 'Fundo do badge positivo (camada 3)',
    ajuda: 'Repinta só o badge. O papel semântico permanece.',
  },
  {
    token: '--ds-card-border',
    rotulo: 'Borda do card (camada 3)',
    ajuda: 'Repinta só os cards. O cinza estrutural do sistema permanece.',
  },
];

const TABELA = { extra: DS_COMPONENT_TOKENS };

export function ThemeGlobalPage() {
  const { overrides, definir, restaurar } = useThemeOverride();
  const alterados = Object.entries(overrides).filter(([, valor]) => valor);

  return (
    <article>
      <Titulo>Theme Global</Titulo>
      <Subtitulo>
        A identidade institucional é congelada. A personalização acontece por token, em runtime, sem
        rebuild — e “Restaurar Tema Oficial” é apenas remover a sobrescrita.
      </Subtitulo>

      <Secao id="fluxo" titulo="O fluxo oficial">
        <Codigo>{`Design System  →  Tokens (1 · 2 · 3)  →  Configuration Engine / Theme Global
                                      →  Component Library  →  Telas

Precedência em runtime, sem !important e sem folha gerada:
  1. :root                        identidade institucional congelada
  2. [data-ds-profile]            perfil (fase futura)
  3. [data-ds-tenant="derived"]   white-label derivado da marca
  4. inline no documentElement    Theme Global / Configuration Engine`}</Codigo>
        <Nota tom="info">
          Esta página <strong>não</strong> usa o Configuration Engine do ERP. A sobrescrita é uma
          implementação própria da documentação, com o mesmo mecanismo de produção:{' '}
          <Mono>documentElement.style.setProperty()</Mono>.
        </Nota>
      </Secao>

      <Secao id="demonstracao" titulo="Demonstração">
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <div className="space-y-4">
            {CONTROLES.map((controle) => (
              <div key={controle.token} className="rounded-lg border border-slate-200 bg-white p-3">
                <label
                  className="block text-sm font-medium text-slate-800"
                  htmlFor={`cor-${controle.token}`}
                >
                  {controle.rotulo}
                </label>
                <p className="mb-2 mt-0.5 text-xs text-slate-500">{controle.ajuda}</p>
                <div className="flex items-center gap-2">
                  <input
                    id={`cor-${controle.token}`}
                    type="color"
                    className="h-8 w-12 cursor-pointer rounded border border-slate-300"
                    value={overrides[controle.token] || resolveDsToken(controle.token, TABELA) || '#0f766e'}
                    onChange={(evento) => definir(controle.token, evento.target.value)}
                  />
                  <code className="font-mono text-[10px] text-slate-500">{controle.token}</code>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={restaurar}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Restaurar Tema Oficial
            </button>

            <p className="text-xs text-slate-500">
              {alterados.length
                ? `${alterados.length} token(s) sobrescrito(s) — a identidade congelada volta ao restaurar.`
                : 'Nenhuma sobrescrita: identidade institucional congelada.'}
            </p>
          </div>

          <Palco titulo="componentes repintando">
            <div className="grid w-full gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary">Novo paciente</Button>
                <Button>Filtros</Button>
                <Button variant="danger">Suspender</Button>
                <Badge tone="positive">ATIVO</Badge>
                <Badge tone="critical">VENCIDO</Badge>
              </div>

              <div className="max-w-sm">
                <Field label="Nome do paciente" hint="Clique no campo para ver o foco repintado">
                  <Input placeholder="Ex.: Maria Aparecida Souza" />
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <KpiCard
                  label="Faturamento"
                  value="927.400"
                  unit="R$"
                  series={[812, 848, 866, 891, 903, 927]}
                />
                <Card>
                  <Card.Header title="Contrato vigente" />
                  <Card.Body>CT-0412 · 12h diurno</Card.Body>
                </Card>
              </div>
            </div>
          </Palco>
        </div>
      </Secao>

      <Secao id="dois-modos" titulo="Dois modos oficiais">
        <p>
          <strong>Institucional (padrão).</strong> É o modo do Salutis Care OS. Identidade congelada,
          gradientes com valores literais, nenhum token de marca derivado matematicamente.
        </p>
        <p>
          <strong>White-label (opt-in).</strong> Ativado por <Mono>data-ds-tenant=&quot;derived&quot;</Mono>{' '}
          no elemento raiz. Aí <Mono>--ds-brand-primary</Mono> vira a origem da escala e as demais
          paradas são calculadas por <Mono>color-mix()</Mono>. O produto padrão nunca passa por esse
          caminho.
        </p>
      </Secao>

      <Secao id="ponte" titulo="A ponte com o Theme Global do ERP">
        <p>
          Enquanto a biblioteca convive com os componentes legados, o <strong>mesmo campo</strong> do
          Theme Global pinta os dois mundos. O mapa campo→token vive em <Mono>bridge.js</Mono> e é
          consumido por <Mono>applyThemeToDom()</Mono>: nenhum campo novo no editor, nenhuma decisão
          duplicada para o administrador.
        </p>
        <p>
          Campo vazio não gera escrita — e limpar um campo <strong>remove</strong> a propriedade
          inline, devolvendo a identidade congelada na hora. É o que faz “Restaurar Tema Oficial”
          funcionar sem recarregar.
        </p>
      </Secao>
    </article>
  );
}

export default ThemeGlobalPage;
