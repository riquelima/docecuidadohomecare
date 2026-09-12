import { DS_API_MANIFEST } from '@ds';
import { Mono, Nota, Secao, Subtitulo, Tabela, Titulo } from '@/components/Doc.jsx';

/**
 * ApiPage — referência gerada, não escrita
 * ============================================================================
 * Tudo nesta página sai do MANIFESTO — gerado dos `.d.ts` e dos barrels pelo
 * script `npm run ds:api`, e congelado por CT-DS-03. A documentação não tem
 * parser próprio: um segundo leitor dos mesmos tipos seria livre para divergir
 * do primeiro, e a doc passaria a descrever uma API que não existe.
 */

function tipoLegivel(tipo, unions) {
  const valores = unions[tipo.replace(/\[\]$/, '')];
  return valores ? valores.map((v) => `'${v}'`).join(' | ') : tipo;
}

export function ApiPage() {
  const publicos = DS_API_MANIFEST.exports.publicos;
  const componentes = publicos.filter((nome) => /^[A-Z]/.test(nome) && !/^DS_/.test(nome));
  const vocabularios = publicos.filter((nome) => /^DS_|^[A-Z_]+$/.test(nome));
  const funcoes = publicos.filter((nome) => /^[a-z]/.test(nome));

  return (
    <article>
      <Titulo>API Reference</Titulo>
      <Subtitulo>
        {publicos.length} exports públicos, congelados no <strong>DS API Freeze v1</strong>. Esta
        página é gerada do manifesto — se um rename acontecer sem passar pela governança, o contrato
        CT-DS-03 fica vermelho antes de a tabela mudar.
      </Subtitulo>

      <Secao id="importacao" titulo="Como importar">
        <p>
          Tudo por <Mono>@/design-system</Mono>. Nunca por caminho interno — o caminho interno não é
          API pública e pode mudar sem aviso.
        </p>
        <Nota tom="regra">
          A fronteira vale nos dois sentidos: <Mono>design-system/</Mono> não importa de{' '}
          <Mono>components/ui/</Mono>, e <Mono>components/ui/</Mono> não importa de{' '}
          <Mono>design-system/</Mono>.
        </Nota>
      </Secao>

      <Secao id="superficie" titulo="Superfície pública">
        <Tabela
          colunas={['categoria', 'exports']}
          linhas={[
            [`Componentes · ${componentes.length}`, componentes.join(' · ')],
            [`Vocabulário e tokens · ${vocabularios.length}`, vocabularios.join(' · ')],
            [`Funções · ${funcoes.length}`, funcoes.join(' · ')],
          ]}
        />
      </Secao>

      {DS_API_MANIFEST.familias.map((familia) => (
        <Secao
          key={familia.familia}
          id={`api-${familia.familia.toLowerCase()}`}
          titulo={familia.familia}
        >
          <p>
            Gerado de <Mono>{familia.arquivoDeTipos}</Mono>.
          </p>
          <div className="space-y-6">
            {familia.componentes.map((componente) => (
              <div key={componente.interface}>
                <h3 className="mb-2 font-mono text-xs text-slate-700">
                  {componente.interface}
                  {componente.estende.length > 0 && (
                    <span className="text-slate-400"> extends {componente.estende.join(', ')}</span>
                  )}
                </h3>
                <Tabela
                  colunas={['nome', 'categoria', 'tipo', 'obrigatório']}
                  linhas={componente.props.map((p) => [
                    <Mono key="n">{p.nome}</Mono>,
                    p.categoria,
                    <span key="t" className="font-mono text-xs">
                      {tipoLegivel(p.tipo, familia.unions)}
                    </span>,
                    p.obrigatoria ? 'sim' : '—',
                  ])}
                />
              </div>
            ))}
          </div>
        </Secao>
      ))}

      <Secao id="freeze" titulo="DS API Freeze v1">
        <p>
          Está congelado exatamente o que esta página mostra: nomes de componente, nomes de prop,
          valores de union, estados, eventos e o ponto único de importação. Implementação, marcação
          interna e valores de token continuam livres — é o que permite corrigir um bug de composição
          sem quebrar ninguém.
        </p>
        <Tabela
          colunas={['mudança', 'classificação', 'precisa de']}
          linhas={[
            ['Componente novo · prop opcional nova · valor novo numa union', 'Minor', 'especificação aprovada'],
            ['Correção de implementação, classe, token ou marcação', 'Patch', 'segue direto'],
            ['Renomear · remover · tornar obrigatório · mudar default', 'Major', 'ADR e plano de migração'],
          ]}
        />
        <Nota tom="regra">
          <Mono>{DS_API_MANIFEST.exports.internos.length}</Mono> nomes ficaram deliberadamente fora
          da API pública e saem por <Mono>@/design-system/internal</Mono>. Esse barrel não é
          contrato: muda sem ADR e sem aviso. Nenhuma tela e nenhuma página desta documentação
          importa de lá — há contrato que falha se importarem.
        </Nota>
      </Secao>
    </article>
  );
}

export default ApiPage;
