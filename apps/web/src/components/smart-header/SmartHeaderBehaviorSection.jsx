/**
 * components/smart-header/SmartHeaderBehaviorSection.jsx
 *
 * Seção "Comportamento" — Velocidade, Modo (Rotação/Estático) e, desde a
 * Fase 5 (Etapa 6/7), Animação.
 *
 * Velocidade: persistida como número de SEGUNDOS. Isso já é aceito
 * nativamente por `RotationEngine.resolverVelocidadeMs()` — o cabeçalho
 * daquela função já documentava, desde a Fase 1, suporte a "um valor
 * numérico explícito em segundos". Fase 5 expandiu de 4 para os 7 valores
 * pedidos (3/5/8/10/15/20/30s) — nenhuma alteração em RotationEngine.js foi
 * necessária, o motor já aceita qualquer segundo.
 *
 * Modo: 'rotacao' | 'estatico'. `SmartHeaderEngine.montarSmartHeader()`
 * repassa `mode` sem validação; `RotationEngine.criarEstadoInicial()` só
 * ativa `rotating` quando `mode === 'rotacao'` — qualquer outro valor
 * (incluindo 'estatico') já resulta em "não gira", sem exigir nenhum case
 * novo no engine.
 *
 * Animação (Fase 5, Etapa 6): só faz sentido com `mode === 'rotacao'` (em
 * modo Estático só há 1 widget fixo, sem transição) — por isso o seletor
 * fica desabilitado quando Estático está selecionado, em vez de escondido
 * (o usuário vê a opção e entende por que ela não se aplica agora).
 *
 * Fase 5.2, Etapa 1 ("Descrição das configurações"): cada controle ganhou
 * uma descrição curta abaixo do rótulo — texto vem de `DESCRICOES_ANIMACAO`
 * (ligado a `AnimationRegistry.ANIMATION_IDS`, nenhuma lista duplicada de
 * ids) e das constantes locais para Velocidade/Modo.
 *
 * WAVE 4.5 (2026-07-28) — `Select` migrado de `@/components/ui/select`
 * para `@/design-system`. Segunda tentativa: a primeira (Wave 4) tinha
 * sido revertida por relato de "seletor não funciona" no navegador real,
 * não reproduzível em jsdom. A causa raiz era do `Dialog` que envolve esta
 * seção (`SmartHeaderSettingsModal.jsx`), não deste componente — o Dialog
 * legado (Radix, z-index 50) ficava por cima do painel do Select do DS
 * (z-index 30) e absorvia o clique nas opções. Com o Dialog migrado junto
 * nesta mesma wave, o Select volta para o DS — a versão abaixo é a mesma
 * que já tinha passado nos 84 testes automatizados da tentativa anterior.
 * Ver ERP_MIGRATION_HANDOFF.md §6.3.
 */
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, RadioGroup, RadioGroupItem } from '@/design-system';
import { ANIMATION_TYPES, DEFAULT_ANIMATION } from '@/lib/smartHeader/AnimationRegistry';

const VELOCIDADES = [
  { value: 3,  label: '3 s' },
  { value: 5,  label: '5 s' },
  { value: 8,  label: '8 s' },
  { value: 10, label: '10 s' },
  { value: 15, label: '15 s' },
  { value: 20, label: '20 s' },
  { value: 30, label: '30 s' },
];

const MODOS = [
  { value: 'rotacao',  label: 'Rotação',  descricao: 'Os widgets ativos se revezam automaticamente no espaço do Smart Header.' },
  { value: 'estatico', label: 'Estático', descricao: 'Mostra sempre o widget de maior prioridade, sem alternar — nenhuma animação.' },
];

// Fase 5.2, Etapa 1 — 1 frase curta por animação, id a id (mesma fonte de
// verdade de ANIMATION_TYPES — nenhuma lista de ids duplicada aqui).
const DESCRICOES_ANIMACAO = Object.freeze({
  fade:             'Troca suavemente um conteúdo pelo outro.',
  'slide-horizontal': 'As informações entram lateralmente.',
  'slide-vertical':   'As informações entram de cima para baixo.',
  bloomberg:        'Exibe as informações em rolagem contínua, semelhante aos terminais financeiros.',
  marquee:          'Texto contínuo em uma única linha, rolando mais devagar que o Bloomberg.',
  crossfade:        'Uma informação some enquanto a próxima já aparece por cima, sobrepostas.',
  flip:             'O conteúdo gira como um cartão sendo virado.',
  cards:             'O conteúdo desliza para cima como um cartão novo entrando na pilha.',
  auto:             'O sistema escolhe automaticamente entre algumas animações, variando a cada troca.',
});

const SmartHeaderBehaviorSection = ({ speed, mode, animation, onSpeedChange, onModeChange, onAnimationChange }) => {
  const modoEstatico = mode === 'estatico';
  const descricaoAnimacaoAtual = DESCRICOES_ANIMACAO[animation] ?? DESCRICOES_ANIMACAO[DEFAULT_ANIMATION];

  return (
    <div className="space-y-4">
      <div>
        <Label id="sh-speed-label" className="text-xs text-muted-foreground">Velocidade</Label>
        <p className="text-xs text-muted-foreground/80 mt-0.5 mb-2">
          Define a velocidade da troca (modo Rotação) ou do deslocamento (Bloomberg/Marquee) das informações.
        </p>
        <RadioGroup
          className="grid grid-cols-4 gap-2"
          value={String(speed ?? 8)}
          onValueChange={(v) => onSpeedChange(Number(v))}
          aria-labelledby="sh-speed-label"
        >
          {VELOCIDADES.map((v) => (
            <div key={v.value} className="flex items-center gap-1.5">
              <RadioGroupItem value={String(v.value)} id={`sh-speed-${v.value}`} />
              <Label htmlFor={`sh-speed-${v.value}`} className="cursor-pointer font-normal">{v.label}</Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      <div>
        <Label id="sh-mode-label" className="text-xs text-muted-foreground">Modo</Label>
        <p className="text-xs text-muted-foreground/80 mt-0.5 mb-2">
          Controla se os widgets permanecem fixos ou alternam automaticamente.
        </p>
        <RadioGroup
          className="grid grid-cols-2 gap-2"
          value={mode ?? 'rotacao'}
          onValueChange={onModeChange}
          aria-labelledby="sh-mode-label"
        >
          {MODOS.map((m) => (
            <div key={m.value} className="flex items-start gap-1.5">
              <RadioGroupItem value={m.value} id={`sh-mode-${m.value}`} className="mt-0.5" />
              <div>
                <Label htmlFor={`sh-mode-${m.value}`} className="cursor-pointer font-normal">{m.label}</Label>
                <p className="text-[11px] text-muted-foreground/70 leading-tight">{m.descricao}</p>
              </div>
            </div>
          ))}
        </RadioGroup>
      </div>

      <div className={modoEstatico ? 'opacity-50 pointer-events-none' : ''}>
        <Label htmlFor="sh-animation" className="text-xs text-muted-foreground">
          Animação{modoEstatico ? ' (inativa em modo Estático)' : ''}
        </Label>
        <p id="sh-animation-desc" className="text-xs text-muted-foreground/80 mt-0.5 mb-1.5">
          {modoEstatico ? 'Só se aplica quando o Modo está em Rotação.' : descricaoAnimacaoAtual}
        </p>
        <Select value={animation ?? DEFAULT_ANIMATION} onChange={onAnimationChange} disabled={modoEstatico} id="sh-animation" aria-describedby="sh-animation-desc">
            {ANIMATION_TYPES.map((a) => (
              <Select.Option key={a.id} value={a.id} description={DESCRICOES_ANIMACAO[a.id]}>{a.label}</Select.Option>
            ))}
        </Select>
      </div>
    </div>
  );
};

export default SmartHeaderBehaviorSection;
