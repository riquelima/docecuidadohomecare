/**
 * components/smart-header/SmartHeaderSettingsModal.jsx
 *
 * Modal de configurações do Smart Header (Fase 3, ETAPA 3). Composto pelas
 * 3 seções pedidas (Visualização/Comportamento/Prioridade) + Cancelar/Salvar.
 * Toda a leitura/gravação passa por `useSmartHeaderPreferences` (hook Fase
 * 3) → `smartHeaderService` (Fase 2, frozen) — este arquivo não toca
 * PocketBase nem services diretamente.
 *
 * ETAPA 4 — carregamento: `valorAtual` já é a cadeia inteira resolvida
 * (user → organization_settings.smart_header_defaults → PREFERENCE_DEFAULTS),
 * nada hardcoded aqui além dos rótulos/estrutura da UI.
 * ETAPA 5 — salvamento: salva → fecha o modal → Smart Header do Header
 * atualiza sozinho (via PreferencesContext + useSmartHeaderData), sem
 * reload/remontagem manual deste componente.
 *
 * FASE 5 (Smart Header — UX, Personalização e Consolidação): `hideEmpty`
 * (renomeado de `ocultarWidgetsVazios` para bater com o schema de
 * persistência da Fase 5) agora tem efeito real dentro de
 * `SmartHeaderEngine.montarSmartHeader()` — o checkbox em
 * `SmartHeaderPrioritySection` voltou a ser interativo (não é mais
 * "(Em breve)"). Também adicionados: ON/OFF global (`enabled`), seletor de
 * animação (`animation`) e a seção de Personalização visual (`theme`,
 * `background`, `textColor`, `border`, `shadow`) — todos com efeito real,
 * nenhum campo apenas visual.
 *
 * FASE 5.2 ("Refinamento de UX, Preview em Tempo Real e Correções de
 * Layout"): adicionados Preview em tempo real (Etapa 2, logo abaixo do
 * título — reflete `form` a cada tecla/clique, ANTES de salvar), a seção
 * "Mensagens personalizadas" (Etapa 3) e os 2 campos novos de cor
 * (Etapa 4, dentro de `SmartHeaderPersonalizationSection`). `form` nesta
 * fase passou a incluir `customMessages`/`iconColorMode`/`iconColorHex`/
 * `separatorColorMode`/`separatorColorHex` — todos com efeito real,
 * mesma garantia das fases anteriores.
 *
 * WAVE 4.5 (2026-07-28) — migrado do Dialog LEGADO (Radix,
 * `components/ui/dialog.jsx`) para o `Dialog` do Design System.
 *
 * CAUSA RAIZ (achada e reproduzida em Chromium real, Playwright, não
 * jsdom — ver ERP_MIGRATION_HANDOFF.md §6.3): o `Select` do DS (usado nas
 * seções Comportamento e Personalização, abaixo) e o `Dialog` legado usam
 * pilhas de overlay não coordenadas. O painel flutuante do `Select` sobe
 * com `z-index: 30`; o `DialogContent` do Radix legado usa `z-50`. Como o
 * painel do Select nasce geometricamente sobreposto à caixa do Dialog (o
 * gatilho do Select fica dentro dele), a caixa do Dialog absorvia o clique
 * mesmo sem pintar nada visível ali — o Chromium confirmou via hit-test:
 * "<div role='dialog'> subtree intercepts pointer events". Foi isso, e não
 * `pointer-events: none`, que fazia os seletores parecerem "inoperantes"
 * no navegador real sem quebrar nenhum teste em jsdom (jsdom não faz
 * layout/paint real, então `z-index` nunca entra em jogo lá).
 *
 * A correção é migrar a CAMADA, não subir um `z-index` isolado: o `Dialog`
 * e o `Select` do DS compartilham a mesma pilha de overlay
 * (`design-system/overlay`, Fase 8) e coordenam `z-index` entre si por
 * desenho — é exatamente o que aquela infraestrutura foi construída para
 * garantir. Com o Dialog migrado, as duas seções abaixo voltam a importar
 * `Select` de `@/design-system` (a versão que já tinha passado nos 84
 * testes automatizados da tentativa anterior — só o Dialog ao redor
 * estava errado).
 *
 * Não usa `BaseModal`: o Preview (abaixo) precisa ficar FORA da área de
 * rolagem, sempre visível — e o contrato do `BaseModal` é único ponto de
 * rolagem dentro do `children`. Construído sobre os primitivos do `Dialog`
 * do DS diretamente, no mesmo padrão que `BaseModal.jsx` já usa
 * internamente (X explícito, `Dialog.Close`, footer Cancelar/Salvar).
 *
 * Largura: o legado usava `sm:max-w-[480px]`, um valor que não bate com
 * nenhum dos 5 tamanhos oficiais do DS (sm=440px/md=600px/lg=720px/
 * xl=900px/2xl=1100px). Ficou em `size="sm"` (440px, -40px) em vez de
 * empilhar um `className` de largura customizado por cima do `size`: o
 * `cx` do DS é `join`, não `twMerge` (Armadilha 8.2 do handoff) — duas
 * classes de largura concorrentes na mesma tag têm o vencedor decidido
 * pela ORDEM NA FOLHA DE ESTILO, não pela ordem escrita, e as classes do
 * próprio DS venceram esse empate nas medições da Wave 5. Arriscar um
 * `max-w-[480px]` que a cascata ignora silenciosamente é pior do que
 * aceitar a largura oficial mais próxima.
 */
import React, { useState, useEffect } from 'react';
import { Dialog, Button, IconButton, Switch } from '@/design-system';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { Settings2, X } from 'lucide-react';
import { useSmartHeaderPreferences } from '@/hooks/useSmartHeaderPreferences';
import SmartHeaderWidgetList from './SmartHeaderWidgetList';
import SmartHeaderBehaviorSection from './SmartHeaderBehaviorSection';
import SmartHeaderPrioritySection from './SmartHeaderPrioritySection';
import SmartHeaderPersonalizationSection from './SmartHeaderPersonalizationSection';
import SmartHeaderCustomMessagesSection from './SmartHeaderCustomMessagesSection';
import SmartHeaderPreview from './SmartHeaderPreview';
import { DEFAULT_ANIMATION } from '@/lib/smartHeader/AnimationRegistry';
import { DEFAULT_PERSONALIZACAO } from '@/lib/smartHeader/PersonalizationRegistry';
import { WIDGET_IDS, CUSTOM_MESSAGES_TOGGLE_ID } from '@/lib/smartHeader/WidgetRegistry';

// HOTFIX — Correção das Mensagens Personalizadas, BUG 2 (2026-07-20): a
// mesma lista canônica de ids usada por `SmartHeaderWidgetList.jsx`
// (`TODOS_ITENS`) — os 6 widgets do WIDGET_REGISTRY + "Mensagens
// personalizadas", que NÃO pertence ao WIDGET_REGISTRY (é um toggle
// próprio, ver `WidgetRegistry.js`). Usada só pelo guard defensivo de
// `handleSalvar`, abaixo — a UI (`SmartHeaderWidgetList`) já usava a
// leitura correta; nenhuma lista nova é criada aqui, só reaproveitada.
const TODOS_IDS_WIDGETS = [...WIDGET_IDS, CUSTOM_MESSAGES_TOGGLE_ID];

// Compat: `speed` pode chegar como enum legado (RotationEngine.VELOCIDADES_MS)
// vindo de PREFERENCE_DEFAULTS.smartHeader (Fase 2) — convertido para segundos
// só para exibição nesta tela; o que é salvo a partir daqui é sempre numérico.
const ENUM_PARA_SEGUNDOS = { lenta: 12, normal: 8, rapida: 5 };

function construirForm(valorAtual) {
  return {
    enabled: valorAtual?.enabled !== false, // Fase 5, Etapa 2
    widgets: { ...(valorAtual?.widgets ?? {}) },
    hideEmpty: valorAtual?.hideEmpty !== false, // Fase 5, Etapa 4 — agora com efeito real
    mode: valorAtual?.mode === 'estatico' ? 'estatico' : 'rotacao',
    animation: valorAtual?.animation ?? DEFAULT_ANIMATION, // Fase 5, Etapa 6
    speed: typeof valorAtual?.speed === 'number'
      ? valorAtual.speed
      : (ENUM_PARA_SEGUNDOS[valorAtual?.speed] ?? 8),
    alertasInterrompemRotacao: valorAtual?.alertasInterrompemRotacao !== false,
    // Fase 5, Etapa 5 — personalização visual
    theme:      valorAtual?.theme ?? DEFAULT_PERSONALIZACAO.theme,
    background: valorAtual?.background ?? DEFAULT_PERSONALIZACAO.background,
    textColor:  valorAtual?.textColor ?? DEFAULT_PERSONALIZACAO.textColor,
    border:     valorAtual?.border ?? DEFAULT_PERSONALIZACAO.border,
    shadow:     valorAtual?.shadow ?? DEFAULT_PERSONALIZACAO.shadow,
    // Fase 5.2, Etapa 4 — cores independentes de ícones/separadores
    iconColorMode:      valorAtual?.iconColorMode ?? DEFAULT_PERSONALIZACAO.iconColorMode,
    iconColorHex:       valorAtual?.iconColorHex ?? DEFAULT_PERSONALIZACAO.iconColorHex,
    separatorColorMode: valorAtual?.separatorColorMode ?? DEFAULT_PERSONALIZACAO.separatorColorMode,
    separatorColorHex:  valorAtual?.separatorColorHex ?? DEFAULT_PERSONALIZACAO.separatorColorHex,
    // Fase 5.2, Etapa 3 — mensagens personalizadas
    customMessages: Array.isArray(valorAtual?.customMessages) ? valorAtual.customMessages : [],
  };
}

const SmartHeaderSettingsModal = ({ isOpen, onClose }) => {
  const { valorAtual, salvar, restaurarPadrao, salvando } = useSmartHeaderPreferences();
  const [form, setForm] = useState(() => construirForm(valorAtual));
  const [restaurando, setRestaurando] = useState(false);

  // ETAPA 4: recarrega sempre que o modal abre (ou quando a cadeia resolvida
  // mudar enquanto está aberto — ex.: logo após "Restaurar padrão").
  useEffect(() => {
    if (isOpen) setForm(construirForm(valorAtual));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, valorAtual]);

  const atualizarCampo = (campo, valor) => setForm(prev => ({ ...prev, [campo]: valor }));

  const handleSalvar = async () => {
    // Defensivo: SmartHeaderWidgetList já impede desmarcar o último widget,
    // mas nunca confiar só na UI para invariantes de dados.
    //
    // HOTFIX — Correção das Mensagens Personalizadas, BUG 2 (2026-07-20):
    // a versão anterior deste guard (`Object.values(form.widgets).some(v =>
    // v !== false)`) só considerava chaves EXPLICITAMENTE presentes em
    // `form.widgets`. Como "Mensagens personalizadas" (e qualquer widget)
    // fica ativa por padrão SEM precisar ser tocada (mesma convenção
    // `value?.[id] !== false` usada em toda a UI/engine — ausência =
    // ativo), desmarcar manualmente os OUTROS itens sem nunca tocar em
    // "Mensagens personalizadas" deixava `form.widgets` só com chaves
    // explícitas em `false` — o guard lia isso como "nenhum widget ativo"
    // e bloqueava o Salvar, mesmo com "Mensagens personalizadas"
    // genuinamente ativa. Corrigido lendo pela MESMA convenção usada pela
    // UI (`TODOS_IDS_WIDGETS`, idêntica a `SmartHeaderWidgetList.jsx`),
    // considerando ausência = ativo — nenhuma lógica nova, só a leitura
    // correta do mesmo dado.
    const algumWidgetAtivo = TODOS_IDS_WIDGETS.some((id) => (form.widgets?.[id] ?? true) !== false);
    if (!algumWidgetAtivo) return;

    const resultado = await salvar(form);
    if (resultado?.ok !== false) onClose();
  };

  const handleRestaurarPadrao = async () => {
    setRestaurando(true);
    try {
      await restaurarPadrao();
    } finally {
      setRestaurando(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose?.(); }}>
      <Dialog.Content size="sm" className="max-h-[85vh]">
        {/* X explícito — o `DialogContent` legado desenhava um sozinho; o
            Dialog do DS não desenha o que não foi pedido (mesmo motivo do
            BaseModal, ver seu comentário equivalente). */}
        <div className="absolute right-3 top-3 z-10">
          <Dialog.Close>
            <IconButton variant="ghost" aria-label="Fechar">
              <X className="h-4 w-4" />
            </IconButton>
          </Dialog.Close>
        </div>

        <Dialog.Header className="pr-12">
          <Dialog.Title className="flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-primary" /> Configurar Smart Header
          </Dialog.Title>
          <Dialog.Description>
            Escolha quais informações aparecem no topo do sistema e como elas se revezam. Toda mudança abaixo aparece no preview na hora.
          </Dialog.Description>
        </Dialog.Header>

        {/* Fase 5.2, Etapa 2 — fora da área de scroll, sempre visível
            enquanto o usuário mexe nas configurações abaixo.
            Fase 5.3, Etapa 5/6 — encapsulado em `PreviewViewport`, nunca
            mais pode alterar a altura deste bloco nem do modal, mesmo com
            Bloomberg. Continua fora do `Dialog.Body` de propósito: é o
            único jeito de ficar `shrink-0` quando o corpo é o ÚNICO ponto
            de rolagem do diálogo (contrato do Dialog do DS, igual ao do
            BaseModal). */}
        <div className="shrink-0 px-ds-dialog pt-ds-2">
          <SmartHeaderPreview form={form} />
        </div>

        <Dialog.Body className="space-y-4 pt-1">
          <div className="flex items-center justify-between gap-3 rounded-md border border-border/60 px-3 py-2.5">
            <div>
              <Label htmlFor="sh-enabled" className="cursor-pointer">Smart Header Ativado</Label>
              <p id="sh-enabled-desc" className="text-xs text-muted-foreground mt-0.5">
                Exibe ou oculta o painel inteligente do cabeçalho. Desligado, o espaço volta para o Breadcrumb.
              </p>
            </div>
            <Switch
              id="sh-enabled"
              checked={form.enabled}
              onCheckedChange={(v) => atualizarCampo('enabled', v)}
              aria-describedby="sh-enabled-desc"
            />
          </div>

          <Separator />

          <div className={form.enabled ? '' : 'opacity-50 pointer-events-none'}>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">
              Visualização
            </h3>
            <SmartHeaderWidgetList
              value={form.widgets}
              onChange={(widgets) => atualizarCampo('widgets', widgets)}
            />
          </div>

          <Separator />

          <div className={form.enabled ? '' : 'opacity-50 pointer-events-none'}>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">
              Comportamento
            </h3>
            <SmartHeaderBehaviorSection
              speed={form.speed}
              mode={form.mode}
              animation={form.animation}
              onSpeedChange={(v) => atualizarCampo('speed', v)}
              onModeChange={(v) => atualizarCampo('mode', v)}
              onAnimationChange={(v) => atualizarCampo('animation', v)}
            />
          </div>

          <Separator />

          <div className={form.enabled ? '' : 'opacity-50 pointer-events-none'}>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">
              Prioridade
            </h3>
            <SmartHeaderPrioritySection
              alertasInterrompemRotacao={form.alertasInterrompemRotacao}
              hideEmpty={form.hideEmpty}
              onChange={atualizarCampo}
              onRestaurarPadrao={handleRestaurarPadrao}
              restaurando={restaurando}
            />
          </div>

          <Separator />

          <div className={form.enabled ? '' : 'opacity-50 pointer-events-none'}>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">
              Personalização
            </h3>
            <SmartHeaderPersonalizationSection
              theme={form.theme}
              background={form.background}
              textColor={form.textColor}
              border={form.border}
              shadow={form.shadow}
              iconColorMode={form.iconColorMode}
              iconColorHex={form.iconColorHex}
              separatorColorMode={form.separatorColorMode}
              separatorColorHex={form.separatorColorHex}
              onChange={atualizarCampo}
            />
          </div>

          <Separator />

          <div className={form.enabled ? '' : 'opacity-50 pointer-events-none'}>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">
              Mensagens personalizadas
            </h3>
            <SmartHeaderCustomMessagesSection
              mensagens={form.customMessages}
              onChange={(customMessages) => atualizarCampo('customMessages', customMessages)}
            />
          </div>
        </Dialog.Body>

        <Dialog.Footer>
          <Button variant="outline" onClick={onClose} disabled={salvando}>Cancelar</Button>
          <Button variant="primary" onClick={handleSalvar} disabled={salvando} loading={salvando} loadingLabel="Salvando">
            Salvar
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
};

export default SmartHeaderSettingsModal;
