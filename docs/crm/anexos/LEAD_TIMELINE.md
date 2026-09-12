# LEAD_TIMELINE.md — Timeline Compartilhada (Lead e além)

> **EPIC-CRM-001**. Documenta o formato único de entrada de Timeline e a
> extração de `timelineShared` como módulo reutilizável — Melhoria
> Obrigatória #2 da EPIC ("a mesma Timeline deverá futuramente servir para:
> Lead, Estudo Comercial, Paciente, Contrato, Implantação").
>
> Versão: 1.0.0 · Criado em: 2026-07-05

## 1. Origem — por que não é uma Timeline nova por domínio

Antes desta EPIC, `estudoComercialEngine` já implementava sua própria
função local `criarEntradaTimeline` para a Timeline de
`estudos_comerciais`. Criar uma segunda implementação equivalente dentro de
`leadEngine` violaria diretamente a regra "Nunca criar lógica duplicada" da
EPIC. Em vez disso, a função foi **extraída** para um módulo novo e
neutro, `apps/web/src/lib/timelineShared/index.js`, e ambos os Engines
(`estudoComercialEngine` e `leadEngine`) passaram a importar dali —
`estudoComercialEngine` reexporta a função (`export { criarEntradaTimeline
}`) para que `estudoComercialService.js` continue funcionando sem nenhuma
mudança de import, preservando 100% de compatibilidade.

```mermaid
flowchart TD
 Shared["timelineShared/index.js (única implementação)"] --> EC["estudoComercialEngine (reexporta)"]
 Shared --> LE["leadEngine (importa direto)"]
 EC --> ECS["estudoComercialService.js"]
 LE --> LS["leadService.js"]
 ECS --> UI1["EstudoComercialFormModal (futuro consumo de timeline)"]
 LS --> UI2["LeadTimeline.jsx"]
```

## 2. Formato oficial de uma entrada

```js
{
 evento: string, // descrição curta e humana do que aconteceu
 autor: string, // e-mail/id do operador, ou 'Sistema' se automático
 quando: string, // ISO datetime (new Date().toISOString())
 detalhes: object, // livre — payload específico do evento (ex.: { de, para })
}
```

Duas funções puras, zero IO:

- `criarEntradaTimeline({ evento, autor, quando, detalhes = {} })` — monta
 uma entrada, aplicando `autor: autor || 'Sistema'` como único default.
- `adicionarEntradaTimeline(timelineAtual, novaEntrada)` — retorna um novo
 array (`[...timelineAtual, novaEntrada]`), imutável — nunca muta o array
 original, mesmo padrão de todo o `leadEngine`/`estudoComercialEngine`
 (funções puras, zero efeito colateral).

## 3. Onde a Timeline de Lead é alimentada

`leadService.js` adiciona uma entrada em cada uma destas operações
(satisfazendo a lista exigida pela EPIC — "criação/ligações/mensagens/
e-mails/observações/mudança de responsável/mudança de status/envio de
proposta/criação do estudo"):

| Operação | Evento gravado |
|---|---|
| `criarLead` | `"Lead criado"` |
| `atualizarLead` | `"Lead atualizado"` (genérico — para edições de campo) |
| `mudarStatus` | `"Status alterado"` com `detalhes:{de,para}` |
| `mudarResponsavel` | `"Responsável alterado"` com `detalhes:{de,para}` |
| `criarFollowup` | `"Follow-up registrado"` com `detalhes:{tipo,resultado}` |
| `converterParaEstudoComercial` | `"Convertido em Estudo Comercial"` com `detalhes:{estudoComercialId,numeroEstudo}` |

"Ligações/mensagens/e-mails" concretos hoje nascem como `tipo` de um
Follow-up (`ligacao`/`mensagem`/`email`/`visita`/`outro`, ver
`LeadFollowupModal.jsx`) — cada Follow-up criado já gera automaticamente
sua entrada de Timeline (linha da tabela acima), sem exigir um segundo
mecanismo de registro manual. "Envio de proposta" ainda não tem gatilho
próprio nesta EPIC porque Propostas nascem apenas depois do Estudo
Comercial — quando o Lead já está convertido; será natural estendido
quando `PropostaFormModal`/`estudoComercialService` também passarem a
escrever na Timeline compartilhada de um Lead vinculado (ver §5).

## 4. `LeadTimeline.jsx` — componente de apresentação genérico

`apps/web/src/components/LeadTimeline.jsx` recebe apenas
`{ timeline: array, vazio?: string }` — nenhuma dependência de "Lead"
específica no seu corpo (não importa `leadService`, não conhece o schema de
`leads`). Renderiza a lista invertida (mais recente primeiro), com ícone,
`evento`, `autor`, `quando` formatado e `detalhes` (quando presentes).

**Consequência prática da Melhoria Obrigatória #2**: para reusar em
Paciente/Contrato/Implantação/Estudo Comercial no futuro, basta:

1. Aquele domínio já gravar entradas no mesmo formato (`criarEntradaTimeline`/
 `adicionarEntradaTimeline` de `timelineShared`).
2. A tela daquele domínio importar `<LeadTimeline timeline={registro.timeline} />`
 sem nenhuma alteração ao componente — o nome do arquivo é histórico
 (nasceu para Lead), mas o componente já é genérico hoje. Uma renomeação
 para algo como `EntityTimeline.jsx` é uma limpeza cosmética futura
 opcional, não uma mudança de comportamento.

## 5. Preparação explícita para integrações futuras (Melhoria Obrigatória #5)

O formato `{ evento, autor, quando, detalhes }` já é suficiente para
armazenar eventos futuros de canais externos sem qualquer mudança de
schema:

- **WhatsApp/Evolution API**: `evento: "Mensagem recebida (WhatsApp)"`,
 `detalhes: { texto, mediaUrl, direcao: 'entrada'|'saida' }`.
- **n8n**: `evento: "Automação executada"`, `detalhes: { workflowId, resultado }`.
- **OpenAI/Claude (ISA)**: `evento: "Resumo gerado pela ISA"`,
 `detalhes: { resumo, modeloUsado }`.
- **Portal do Cliente**: `evento: "Cliente visualizou Proposta"`,
 `detalhes: { propostaId }`.

Nenhuma dessas integrações é implementada nesta EPIC — o ponto é que,
quando forem, nenhuma migração de schema de Timeline será necessária:
basta chamar `adicionarEntradaTimeline` com o `evento`/`detalhes`
apropriado.

## Referências

- `apps/web/src/lib/timelineShared/index.js` — implementação real.
- `apps/web/src/components/LeadTimeline.jsx` — componente de apresentação.
- `docs/crm/anexos/LEADS_ARCHITECTURE.md` — schema de `leads.timeline`.
- `docs/crm/anexos/ESTUDO_COMERCIAL.md` — Timeline de `estudos_comerciais` (mesma origem, `timelineShared`).
