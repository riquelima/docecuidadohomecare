/**
 * widgets/CustomMessageWidget.js
 *
 * Fase 5.2 do Smart Header Center (Etapa 3 — "Frase personalizada").
 * Módulo PURO — mesma família de widgets/QuoteWidget.js e demais. Resolve
 * a lista de mensagens personalizadas configuradas pelo usuário
 * (`smartHeader.customMessages`, um array — decisão tomada com o usuário
 * nesta fase para não limitar a 1 única frase) em dois grupos:
 *
 *   • rotativas — participam do pool normal de widgets, no mesmo nível de
 *     prioridade das frases institucionais (`priorityGroup 4`,
 *     QuoteWidget.js) — inclusive a mesma supressão RB já aplicada a elas
 *     (nunca aparecem enquanto houver alerta crítico, ver PriorityEngine).
 *   • fixas ("Fixar como destaque") — NÃO entram na rotação/ticker; são
 *     devolvidas à parte (`fixedMessages`, ver SmartHeaderEngine.js) para
 *     a camada visual renderizar como um bloco fixo ao lado do conteúdo
 *     rotativo, sem competir pelo mesmo espaço de rotação. Também nunca
 *     aparecem durante um alerta crítico (mesma regra), para o alerta
 *     sempre ter o espaço todo do Smart Header quando importa.
 *
 * Cada mensagem: `{ id, texto, modo:'rotacao'|'fixo', textColor?, icon? }`.
 * `textColor` é um hex literal opcional (raiz, não usa o mesmo modelo
 * automático/tema/personalizado do PersonalizationRegistry — é uma
 * personalização POR MENSAGEM, mais simples por design: vazio = herda a
 * cor de texto normal do Smart Header).
 *
 * HOTFIX FINAL DE CONSOLIDAÇÃO — HOTFIX 2/3/4 (2026-07-20): "ícone por
 * mensagem" (adiado explicitamente na Fase 5.2, ver comentário histórico
 * abaixo) chegou nesta entrega. `icon` é o identificador PERSISTIDO do
 * `IconRegistry.js` (ex.: `"calendar"`), nunca o nome do componente Lucide
 * diretamente — `resolverNomeIconeLucide()` faz a única tradução, aqui,
 * na fronteira entre o dado persistido e o viewmodel consumido por
 * `SmartHeaderContent.jsx`/`SmartHeaderTicker.jsx` (que continuam
 * recebendo um nome de componente Lucide válido em `widget.icon`, exatamente
 * como sempre — nenhuma mudança na camada de renderização). MIGRAÇÃO
 * (Hotfix 4): mensagens gravadas antes deste hotfix não têm `icon` —
 * caem no padrão (`ICON_DEFAULT_ID = 'message'` → `MessageSquare`, o MESMO
 * ícone fixo que todas as mensagens já usavam) automaticamente, aqui, na
 * leitura — sem nenhuma migração em lote e sem perder nenhuma mensagem
 * (mesma filosofia "cada leitura já normaliza o que encontrar" de
 * `persistenceSchema.js`).
 *
 * Escopo original da Fase 5.2 (histórico): ícone por mensagem e período de
 * validade (expiração automática) ficaram FORA daquela entrega —
 * arquitetura em array já pronta para receber esses campos depois, sem
 * exigir nova migração de dado. Período de validade continua fora do
 * escopo deste hotfix.
 *
 * ÍCONE POR IMAGEM (2026-08-02, pedido direto do usuário — logo "Doce
 * Cuidado Home Care" como ícone de mensagem personalizada): novo campo
 * `iconImage` no viewmodel, ao lado de `icon` (que continua sendo
 * calculado normalmente, como fallback Lucide — contrato antigo
 * inalterado, ver `IconRegistry.js`). `iconImage` é `null` para as 20
 * entradas Lucide do Registry, e a imagem (já importada) só para a nova
 * entrada de imagem — quem renderiza (`SmartHeaderContent.jsx`/
 * `SmartHeaderTicker.jsx`/`SmartHeaderPanelBody.jsx`) checa `iconImage`
 * PRIMEIRO; só cai para `icon`/Lucide se `iconImage` for `null`.
 */
import { ICON_DEFAULT_ID, resolverNomeIconeLucide, resolverImagemIcone, iconeExiste } from '../IconRegistry.js';

// Alias de compatibilidade — nenhum outro arquivo importava `ICON_PADRAO`
// (grep confirmado), mantido só para não quebrar um import externo futuro.
const ICON_PADRAO = resolverNomeIconeLucide(ICON_DEFAULT_ID);
const HEX_VALIDO = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

function normalizar(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const texto = typeof msg.texto === 'string' ? msg.texto.trim() : '';
  if (!texto) return null; // RB-005 — sem texto, sem widget (mesma regra dos demais)

  // HOTFIX 4 — migração: sem `icon` (mensagem antiga) ou `icon` desconhecido
  // (id de uma versão futura ainda não suportada aqui) → ICON_DEFAULT_ID.
  const iconId = typeof msg.icon === 'string' && iconeExiste(msg.icon) ? msg.icon : ICON_DEFAULT_ID;

  return {
    id: typeof msg.id === 'string' && msg.id ? msg.id : `msg-${texto.slice(0, 24)}`,
    priorityGroup: 4, // mesmo nível institucional de QuoteWidget
    texto,
    icon: resolverNomeIconeLucide(iconId), // nome do componente Lucide — contrato inalterado para quem renderiza
    iconImage: resolverImagemIcone(iconId), // null, exceto para a entrada de imagem do Registry (ver topo do arquivo)
    tone: 'institucional',
    modo: msg.modo === 'fixo' ? 'fixo' : 'rotacao',
    textColorOverride: HEX_VALIDO.test(msg.textColor || '') ? msg.textColor : null,
    isCustomMessage: true,
  };
}

/**
 * @param {Array<{id?:string, texto:string, modo?:string, textColor?:string}>|undefined} customMessages
 * @returns {{ rotativas: Array, fixas: Array }}
 */
export function resolverMensagensPersonalizadas(customMessages) {
  const lista = Array.isArray(customMessages) ? customMessages : [];
  const resolvidas = lista.map(normalizar).filter(Boolean);
  return {
    rotativas: resolvidas.filter((m) => m.modo === 'rotacao'),
    fixas: resolvidas.filter((m) => m.modo === 'fixo'),
  };
}

export { ICON_PADRAO };
