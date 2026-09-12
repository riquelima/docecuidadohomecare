/**
 * components/header/SmartHeaderRotation.jsx
 *
 * Hook de rotação do Smart Header — o ÚNICO lugar da camada visual que
 * possui o timer real (RotationEngine.js é puro e nunca agenda nada
 * sozinho, por design — ver seu cabeçalho). Este arquivo só chama as
 * funções já existentes e frozen de `lib/smartHeader/RotationEngine.js`
 * (`criarEstadoInicial`, `tick`, `interromperPorAlerta`, `retomarRotacao`)
 * — nenhuma regra de negócio nova, nenhuma alteração de engine.
 *
 * "Alertas interrompem rotação" (checkbox da Fase 3, ETAPA 3): RB-001 do
 * RotationEngine sempre COMPUTA `interrupted = temAlertaCritico` dentro de
 * `criarEstadoInicial` — isso não muda. O que este hook faz quando a
 * preferência está desligada é simplesmente chamar `retomarRotacao()` (já
 * exportada, já usada para "após resolução, volta à rotação normal") logo
 * em seguida — 100% composição de funções já existentes, zero alteração em
 * RotationEngine.js.
 *
 * O estado de rotação (índice atual) fica isolado neste hook — nunca sobe
 * até Header.jsx — para que um tick (a cada 5-15s) re-renderize só a
 * subárvore do SmartHeader, nunca o Header inteiro (ETAPA 7).
 *
 * REFINAMENTO DA TRANSIÇÃO — "congelar rotação" (2026-08-04): opção `paused`
 * (default `false`, zero regressão) — enquanto `true`, o `setInterval` do
 * timer real simplesmente não é agendado; `estado` (índice atual, widget
 * atual) fica exatamente onde estava, nunca é reconstruído/resetado. Ao
 * voltar para `false`, o efeito abaixo roda de novo e agenda um novo
 * `setInterval` a partir do MESMO índice — a rotação "continua de onde
 * parou", nunca reinicia do zero. Ver `SmartHeaderRotationFreezeContext.js`
 * para o motivo de existir (sincronizar a rotação com a transição Smart
 * Header ↔ Busca Global) — este arquivo não sabe nada sobre busca/transição,
 * só recebe um booleano.
 */
import { useState, useEffect, useRef, useMemo } from 'react';
import {
  criarEstadoInicial,
  tick,
  retomarRotacao,
} from '@/lib/smartHeader/RotationEngine';

function construirEstado(widgets, mode, speedMs, alertasInterrompemRotacao) {
  // speedMs já vem resolvido pelo SmartHeaderEngine (resolverVelocidadeMs) —
  // repassado aqui como "speed" em ms; resolverVelocidadeMs aceita >=1000 como ms.
  let estado = criarEstadoInicial(widgets, { mode, speed: speedMs });
  if (!alertasInterrompemRotacao && estado.interrupted) {
    estado = retomarRotacao(estado);
  }
  return estado;
}

/**
 * Chave de conteúdo (não de referência) da lista de widgets. `widgets` pode
 * chegar com uma nova identidade de array a cada render (ex.: `useMemo` de
 * useSmartHeaderData recalculando por outro motivo) sem que o CONTEÚDO
 * relevante para a rotação tenha mudado — comparar por referência faria o
 * efeito abaixo reconstruir o estado (e reiniciar o índice) a cada render,
 * inclusive em loop, quando o chamador não memoiza o array. Comparar pelo
 * conteúdo evita isso sem alterar nenhuma regra do RotationEngine.
 */
function chaveDosWidgets(widgets) {
  return (widgets || []).map(w => `${w.id}:${w.texto}:${w.priorityGroup}`).join('|');
}

/**
 * @param {Array} widgets
 * @param {{mode?:string, speedMs?:number, alertasInterrompemRotacao?:boolean, paused?:boolean}} opcoes
 * @param {{onLap?:Function}} callbacks — onLap: chamado quando a rotação completa uma volta inteira
 * @returns {{atual:object|null, index:number, rotating:boolean}}
 */
export function useSmartHeaderRotation(widgets, { mode = 'rotacao', speedMs = 8000, alertasInterrompemRotacao = true, paused = false } = {}, { onLap } = {}) {
  const [estado, setEstado] = useState(() => construirEstado(widgets, mode, speedMs, alertasInterrompemRotacao));
  const onLapRef = useRef(onLap);
  onLapRef.current = onLap;
  const widgetsRef = useRef(widgets);
  widgetsRef.current = widgets;
  const widgetsKey = useMemo(() => chaveDosWidgets(widgets), [widgets]);

  // Nova leitura de widgets/preferências (refresh manual, não polling) —
  // reconstrói o estado do zero, nunca mantém índice fora dos limites.
  // Depende de `widgetsKey` (conteúdo), não da referência do array — ver
  // `chaveDosWidgets` acima.
  useEffect(() => {
    setEstado(construirEstado(widgetsRef.current, mode, speedMs, alertasInterrompemRotacao));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [widgetsKey, mode, speedMs, alertasInterrompemRotacao]);

  // Timer real — único lugar do Smart Header com setInterval. Deps restritas
  // a rotating/speedMs/paused: o índice muda via functional update (não
  // força recriação do interval a cada tick — ETAPA 7). `paused`: só
  // desarma/rearma o `setInterval` (`clearInterval` no cleanup, quando
  // `paused` vira `true`) — nunca mexe em `estado` diretamente, então o
  // índice/widget atual não pulam nem reiniciam ao congelar/descongelar.
  useEffect(() => {
    if (!estado.rotating || paused) return undefined;
    const id = setInterval(() => {
      setEstado(prev => {
        const proximo = tick(prev);
        if (proximo.index === 0 && prev.index !== 0) onLapRef.current?.();
        return proximo;
      });
    }, estado.speedMs);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado.rotating, estado.speedMs, paused]);

  const atual = estado.widgets[estado.index] ?? null;
  return { atual, index: estado.index, rotating: estado.rotating && !paused };
}

export default useSmartHeaderRotation;
