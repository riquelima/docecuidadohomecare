/**
 * components/academia/BlocoConteudo.jsx — um bloco de conteúdo de aula.
 * ============================================================================
 * ACADEMIA-001.
 *
 * O catálogo descreve cada aula como uma LISTA de blocos tipados
 * (`aula.conteudo: [{ tipo, ... }]`, ver `lib/academy/catalog/schema.js`).
 * Este componente renderiza UM bloco. Quem itera é a página da aula — assim o
 * mapeamento "tipo do catálogo → forma visual" existe em um lugar só, e uma
 * aula nova só precisa escrever conteúdo, nunca JSX.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. O `switch` é sobre `TIPO_BLOCO` importado de `@/lib/academy`, nunca sobre
 *    strings literais. Se um tipo for renomeado no catálogo, isto quebra no
 *    build e não silenciosamente na tela do aluno.
 *
 * 2. Tipo desconhecido devolve `null` — nunca um "bloco inválido" na cara do
 *    aluno. O catálogo já valida tipo na carga (`validarBloco`); um tipo
 *    desconhecido aqui só pode vir de conteúdo mais novo que este componente,
 *    e nesse caso a aula deve continuar legível sem o bloco que ainda não sei
 *    desenhar.
 *
 * 3. RESSALVA NUNCA É SUAVIZADA. `alerta` é ressalva ATIVA do produto (bug
 *    conhecido, comportamento que custa dinheiro ou retrabalho) e sai como
 *    `Alert tone="attention"`; `nao_fazer` sai como `Alert tone="critical"`
 *    com o título "O que NÃO fazer". Os três blocos da família Alert ganham
 *    título fixo ("Atenção" / "Dica" / "O que NÃO fazer") porque a cor sozinha
 *    não diz a que família a mensagem pertence — regra do DS: cor é reforço,
 *    nunca canal único.
 *
 * 4. `citacao` é regra institucional, não decoração: sai como `<blockquote>`
 *    de verdade (semântica preservada para leitor de tela) com filete lateral.
 *
 * 5. Screenshot que não carrega DESAPARECE. A imagem é apoio, não conteúdo —
 *    e um ícone de imagem quebrada num material de treinamento comunica
 *    "sistema mal cuidado". O estado de falha vive no subcomponente
 *    `FiguraScreenshot`, porque hook não pode ser condicional dentro do
 *    `switch`.
 *
 * 6. `video` delega inteiramente ao `PlayerVideo`, que é quem sabe distinguir
 *    "vídeo publicado" de "roteiro pronto, gravação pendente" (mandato §48:
 *    nunca prometer um vídeo que não existe).
 *
 * ONDE RENDERIZAR: os blocos são irmãos do conteúdo da página, NÃO filhos de
 * um `Card`. O bloco `video` pode virar um `WarningCard` (estado "em
 * produção"), e o DS proíbe card dentro de card (Cap. 5) — a página da aula
 * deve renderizar a lista de blocos fora de qualquer superfície de card.
 */
import { useState } from 'react';
import { Alert, AlertTitle, AlertDescription } from '@/design-system';
import { TIPO_BLOCO } from '@/lib/academy';
import PlayerVideo from './PlayerVideo.jsx';

/**
 * Base pública dos screenshots. Os arquivos-fonte auditados vivem em
 * `docs/treinamento/screenshots/`; a cópia servida pelo app fica em
 * `apps/web/public/academia/screenshots/`. O catálogo guarda só o nome do
 * arquivo — a URL é montada aqui, num lugar só.
 */
const BASE_SCREENSHOTS = '/academia/screenshots/';

/**
 * Figura de screenshot com degradação silenciosa.
 *
 * Subcomponente (e não um trecho do `switch`) porque precisa de estado: só
 * assim o `useState` do controle de falha respeita as regras dos hooks.
 */
function FiguraScreenshot({ arquivo, legenda }) {
  const [falhou, setFalhou] = useState(false);

  if (!arquivo || falhou) return null;

  return (
    <figure className="my-4">
      <img
        src={`${BASE_SCREENSHOTS}${arquivo}`}
        // Sem legenda a imagem ainda precisa de alternativa textual: o
        // fallback descreve o gênero do conteúdo, nunca fica vazio.
        alt={legenda || 'Tela do sistema'}
        loading="lazy"
        onError={() => setFalhou(true)}
        className="w-full rounded-ds-card border border-ds-card-border bg-ds-card-bg"
      />
      {legenda ? (
        <figcaption className="mt-2 text-xs texto-secundario-academia">{legenda}</figcaption>
      ) : null}
    </figure>
  );
}

/**
 * Tabela do catálogo. O container rola no eixo X em vez de a tabela encolher:
 * comparativo de campos financeiros com coluna espremida deixa de ser
 * comparável, que é a única coisa que a tabela existe para fazer.
 */
function TabelaBloco({ colunas = [], linhas = [] }) {
  return (
    <div className="my-4 overflow-x-auto rounded-ds-card border border-ds-card-border">
      <table className="w-full min-w-[32rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-ds-card-border bg-muted/40">
            {colunas.map((coluna, i) => (
              <th key={`col-${i}`} scope="col" className="px-3 py-2 text-left font-semibold text-ds-card-title">
                {coluna}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha, i) => (
            <tr key={`linha-${i}`} className="border-b border-ds-card-border last:border-b-0">
              {(linha || []).map((celula, j) => (
                <td key={`celula-${i}-${j}`} className="px-3 py-2 align-top texto-secundario-academia">
                  {celula}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Renderiza um bloco de conteúdo de aula.
 *
 * @param {object} props
 * @param {{ tipo: string } & Record<string, any>} props.bloco — nó de `aula.conteudo`.
 * @param {string} [props.aulaId] — repassado ao `PlayerVideo` (bloco `video`).
 * @param {(percentual:number, segundos:number) => void} [props.onProgresso]
 *   — repassado ao `PlayerVideo`. Opcional e aditivo: sem ele o vídeo toca
 *   normalmente, apenas não registra progresso. É o único jeito de o bloco
 *   `video` alimentar `registrarVideo(aulaId, pct, seg)` do hook.
 */
export function BlocoConteudo({ bloco, aulaId, onProgresso }) {
  if (!bloco || typeof bloco !== 'object') return null;

  switch (bloco.tipo) {
    // O "porquê" — parágrafo corrido.
    case TIPO_BLOCO.TEXTO:
      return <p className="my-3 text-sm leading-relaxed text-foreground">{bloco.texto}</p>;

    // O "como" — procedimento numerado. `<ol>` e não `<div>`: a ordem é
    // informação, e o leitor de tela precisa anunciá-la.
    case TIPO_BLOCO.PASSOS:
      return (
        <ol className="my-4 list-decimal space-y-2 pl-6 text-sm leading-relaxed text-foreground marker:font-semibold marker:text-ds-card-title">
          {(bloco.itens || []).map((item, i) => (
            <li key={`passo-${i}`} className="pl-1">{item}</li>
          ))}
        </ol>
      );

    // Ressalva REAL do produto (consequência concreta). Nunca escondida.
    case TIPO_BLOCO.ALERTA:
      return (
        <Alert tone="attention" className="my-4">
          <AlertTitle>Atenção</AlertTitle>
          <AlertDescription>{bloco.texto}</AlertDescription>
        </Alert>
      );

    // Boa prática.
    case TIPO_BLOCO.DICA:
      return (
        <Alert tone="info" className="my-4">
          <AlertTitle>Dica</AlertTitle>
          <AlertDescription>{bloco.texto}</AlertDescription>
        </Alert>
      );

    // Obrigatório em módulo crítico — o erro que custa caro.
    case TIPO_BLOCO.NAO_FAZER:
      return (
        <Alert tone="critical" className="my-4">
          <AlertTitle>O que NÃO fazer</AlertTitle>
          <AlertDescription>{bloco.texto}</AlertDescription>
        </Alert>
      );

    case TIPO_BLOCO.TABELA:
      return <TabelaBloco colunas={bloco.colunas} linhas={bloco.linhas} />;

    case TIPO_BLOCO.SCREENSHOT:
      return <FiguraScreenshot arquivo={bloco.arquivo} legenda={bloco.legenda} />;

    case TIPO_BLOCO.VIDEO:
      return (
        <div className="my-4">
          <PlayerVideo codigo={bloco.codigo} aulaId={aulaId} onProgresso={onProgresso} />
        </div>
      );

    // Regra institucional destacada — semântica de citação, não estilo solto.
    case TIPO_BLOCO.CITACAO:
      return (
        <blockquote className="my-4 border-l-4 border-ds-brand bg-muted/40 px-4 py-3 text-sm font-medium italic leading-relaxed text-ds-card-title">
          {bloco.texto}
        </blockquote>
      );

    // Conteúdo mais novo que este componente: a aula continua legível sem ele.
    default:
      return null;
  }
}

export default BlocoConteudo;
