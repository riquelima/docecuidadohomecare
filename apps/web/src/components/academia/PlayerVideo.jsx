/**
 * components/academia/PlayerVideo.jsx — player de vídeo da Academia.
 * ============================================================================
 * ACADEMIA-001.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. HONESTIDADE ANTES DE PLAYER (mandato §48). O catálogo referencia vídeos
 *    por código (`VIDEO-FIN-003`); o asset correspondente só existe quando a
 *    gravação foi publicada em `academia_assets`. Enquanto não existe,
 *    `useAssetDeVideo` devolve `prontoParaGravacao: true` e esta tela mostra
 *    um aviso que diz a verdade — roteiro aprovado, gravação pendente, o
 *    conteúdo escrito cobre o mesmo procedimento. NUNCA um `<video>` vazio,
 *    um play que não toca, ou a promessa de um vídeo que não existe. O código
 *    do vídeo aparece no aviso porque é o que permite ao aluno cobrar a
 *    gravação pelo nome e à produção rastrear a pendência. ACAD-QA-018: falha
 *    ao CONSULTAR o acervo não é "gravação pendente" — é um terceiro estado,
 *    com nome próprio e botão de tentar de novo. Dizer "o vídeo ainda não foi
 *    gravado" porque a rede caiu seria a mesma mentira, ao contrário.
 *
 * 2. PROGRESSO COM THROTTLE DE 5s. `onTimeUpdate` dispara ~4x por segundo; sem
 *    freio, uma aula de 6 minutos geraria ~1.400 escritas no PocketBase. O
 *    freio é um `useRef` com carimbo de tempo (e não `useState`, que
 *    re-renderizaria o player a cada tique e poderia interromper a
 *    reprodução). 5s é folgado o bastante para o backend e fino o bastante
 *    para não perder a marca de 90% (`PERCENTUAL_CONCLUSAO_VIDEO`) quando o
 *    aluno fecha a aba logo depois do fim.
 *
 * 3. O FIM DO VÍDEO IGNORA O THROTTLE. `onEnded` reporta 100% sempre: é o
 *    evento que decide se a aula conta como assistida, e perdê-lo por causa
 *    do freio faria o aluno assistir tudo e continuar com a aula em aberto.
 *    Mesma razão para reportar em `onPause`.
 *
 * 4. `Skeleton` com o delay PADRÃO (200ms), não `delay={0}`. A regra do DS
 *    manda usar 0 quando quem chama já tem um gate de loading com debounce
 *    próprio; aqui o gate é o `carregando` cru do fetch do asset, sem
 *    debounce nenhum — é exatamente o caso que o delay padrão protege do
 *    "véu cinza" em resolução rápida.
 *
 * 5. `<track>` de legenda CONDICIONAL. A produção audiovisual passou a emitir
 *    um `captions.vtt` por vídeo, com tempos derivados da contagem de quadros
 *    da captura (ver `docs/academia/VIDEO_CAPTURE_BASELINE.md` §5). O elemento
 *    só é renderizado quando o acervo devolve a URL da legenda — apontar para
 *    um `.vtt` inexistente daria erro de rede silencioso, que era a razão de
 *    ele não existir aqui antes.
 *
 *    A cadeia está FECHADA desde a migration 259: `academia_assets.legenda`
 *    (file, protected) → `assets.urlProtegidaDaLegenda` → `useAssetDeVideo` →
 *    este `<track>`. Asset sem legenda continua tocando sem `<track>`, que é
 *    o comportamento anterior — nada quebra.
 *
 *    `crossOrigin="anonymous"` é OBRIGATÓRIO e não é detalhe: o frontend e o
 *    PocketBase estão em ORIGENS DIFERENTES, e o `<track>` — ao contrário do
 *    `<source>` — é submetido a CORS pelo navegador, porque expõe texto ao
 *    documento. Sem este atributo a legenda falha em silêncio: o vídeo toca,
 *    o `<track>` não carrega e ninguém percebe. Com ele, o `<source>` também
 *    passa a exigir CORS — o que o PocketBase atende.
 *
 * ONDE RENDERIZAR: o estado "em produção" é um `WarningCard`, que compõe
 * `Card`. O DS proíbe card dentro de card (Cap. 5) — renderize este
 * componente como irmão dos cards da página, nunca dentro de um.
 */
import { useCallback, useEffect, useRef } from 'react';
import { Button, Skeleton, WarningCard } from '@/design-system';
import { useAssetDeVideo } from '@/hooks/useAcademia';

/** Intervalo mínimo entre dois registros de progresso, em milissegundos. */
const INTERVALO_MINIMO_MS = 5000;

/**
 * @param {object} props
 * @param {string} props.codigo — código do vídeo no catálogo (ex.: `VIDEO-FIN-003`).
 * @param {string} [props.aulaId] — aula a que o vídeo pertence; só serve para
 *   reiniciar o freio de progresso ao trocar de aula sem desmontar o player.
 * @param {(percentual:number, segundos:number) => void} [props.onProgresso]
 *   — recebe o percentual inteiro (0–100) e os segundos assistidos. A página
 *   liga isto em `registrarVideo(aulaId, pct, seg)` do `useAcademia`.
 */
export function PlayerVideo({ codigo, aulaId, onProgresso }) {
  const {
    url, thumbnail, legenda, carregando, prontoParaGravacao, falhouAoCarregar, recarregar,
  } = useAssetDeVideo(codigo);

  // Carimbo do último envio. `useRef` e não `useState`: mudar isto NÃO pode
  // provocar re-render — re-renderizar o `<video>` durante a reprodução é o
  // caminho conhecido para o player "pular" ou reiniciar.
  const ultimoEnvioMs = useRef(0);

  // Trocar de aula (ou de vídeo) zera o freio: o primeiro tique da aula nova
  // deve ser registrado na hora, não daqui a 5 segundos.
  useEffect(() => { ultimoEnvioMs.current = 0; }, [aulaId, codigo]);

  const reportar = useCallback((elemento, forcar) => {
    if (typeof onProgresso !== 'function' || !elemento) return;
    const duracao = Number(elemento.duration);
    // `duration` é NaN até os metadados chegarem, e Infinity em stream ao
    // vivo. Sem duração confiável não há percentual honesto a reportar.
    if (!Number.isFinite(duracao) || duracao <= 0) return;

    const agora = Date.now();
    if (!forcar && agora - ultimoEnvioMs.current < INTERVALO_MINIMO_MS) return;
    ultimoEnvioMs.current = agora;

    const segundos = Math.max(0, Math.round(Number(elemento.currentTime) || 0));
    const percentual = Math.max(0, Math.min(100, Math.round((segundos / duracao) * 100)));
    onProgresso(percentual, segundos);
  }, [onProgresso]);

  // Sem código no catálogo não há vídeo previsto para esta aula: nada a dizer.
  if (!codigo) return null;

  if (carregando) {
    return <Skeleton className="aspect-video w-full" />;
  }

  /**
   * ACAD-QA-018 (2026-08-28): antes, qualquer falha na consulta ao acervo caía
   * no mesmo caminho de "asset inexistente" e esta tela afirmava ao aluno que
   * a gravação estava pendente — afirmação sobre o acervo que a falha de rede
   * não autoriza, e falsa sempre que o vídeo existe. Rede que caiu é um estado
   * próprio, com nome honesto e com saída (tentar de novo).
   */
  if (falhouAoCarregar) {
    return (
      <WarningCard
        tone="critical"
        title="Não foi possível carregar o vídeo"
        description={(
          <>
            <span className="block">
              A consulta ao acervo falhou — não dá para saber se a gravação existe. O conteúdo
              escrito abaixo cobre o mesmo procedimento; se o vídeo for importante para você,
              tente de novo.
            </span>
            <span className="mt-2 block text-xs texto-secundario-academia">
              Referência do vídeo: <span className="font-mono font-semibold">{codigo}</span>
            </span>
          </>
        )}
        action={(
          <div className="mt-3">
            <Button variant="secondary" onClick={recarregar}>Tentar novamente</Button>
          </div>
        )}
      />
    );
  }

  if (prontoParaGravacao) {
    return (
      <WarningCard
        tone="info"
        title="Vídeo em produção"
        description={(
          <>
            <span className="block">
              O roteiro deste vídeo está pronto e aprovado; a gravação ainda não foi publicada.
              O conteúdo escrito abaixo cobre o mesmo procedimento.
            </span>
            <span className="mt-2 block text-xs texto-secundario-academia">
              Referência do vídeo: <span className="font-mono font-semibold">{codigo}</span>
            </span>
          </>
        )}
      />
    );
  }

  // Defesa: o hook só marca `prontoParaGravacao` quando terminou de carregar.
  // Se por qualquer motivo chegarmos aqui sem URL, o silêncio é melhor do que
  // um player quebrado.
  if (!url) return null;

  return (
    <video
      key={url}
      controls
      // Ver decisão 5: sem isto o `<track>` cross-origin falha em silêncio.
      crossOrigin="anonymous"
      // `metadata` e não `auto`: precisamos da duração para calcular o
      // percentual, mas baixar o vídeo inteiro de toda aula aberta é caro
      // para quem só vai ler o texto.
      preload="metadata"
      poster={thumbnail || undefined}
      className="w-full rounded-ds-card border border-ds-card-border bg-black"
      onTimeUpdate={(evento) => reportar(evento.currentTarget, false)}
      onPause={(evento) => reportar(evento.currentTarget, true)}
      onEnded={(evento) => reportar(evento.currentTarget, true)}
    >
      <source src={url} />
      {legenda && (
        <track
          kind="captions"
          srcLang="pt-BR"
          label="Português (Brasil)"
          src={legenda}
          default
        />
      )}
      Seu navegador não reproduz vídeo. O conteúdo escrito desta aula cobre o mesmo procedimento.
    </video>
  );
}

export default PlayerVideo;
