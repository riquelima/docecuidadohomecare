# ADR-CONFIG-ERROR-FALLBACK — Fallback silencioso em serviços de configuração

**Status:** Proposto (documentação apenas — nenhuma mudança de código nesta Onda)
**Data:** 25/08/2026
**Contexto da descoberta:** ONDA 3 — Release Gate, FASE 10 (reconfirmando achado original da ONDA 2 — Hardening PocketBase, FASE 4 e FASE 9). Ver docs/hardening/pocketbase/ONDA_2_HARDENING_AUTOCANCEL_WORKSPACE_CACHE_2026-08-25.md.

## 1. Comportamento atual

As funções abaixo capturam **qualquer** exceção (não apenas 404 — o único status que legitimamente significa "registro ainda não existe") e devolvem um valor de fallback silencioso (`{}` ou `null`), sem relançar o erro nem registrar/expor de nenhuma forma que algo deu errado:

| Função | Arquivo | Fallback em qualquer erro |
|---|---|---|
| `getSystemSetting(key)` | `services/settingsService.js` | `null` |
| `getOrganizationSettings(slug)` | `services/settingsService.js` | `{}` |
| `getSmartHeaderDefaults(slug)` | `services/settingsService.js` | `null` |
| `getCompanyIdentity()` | (consumidor de `getSystemSetting`, mesmo padrão propagado) | objeto vazio/parcial |

Padrão do código (idêntico nas três primeiras):
```js
try {
 const rec = await pb.collection('...').getFirstListItem(..., { requestKey: null });
 return rec ?? {}; // ou rec?.campo ?? null
} catch {
 return {}; // ou null — SEM checar e.status === 404
}
```

## 2. Funções afetadas e quem consome

- `getSystemSetting`/`setSystemSetting` → `getCompanyIdentity()` → `PreferencesContext.loadPreferences()` (roda em toda carga de página).
- `getOrganizationSettings` → mesmo `PreferencesContext.loadPreferences()`; também usado em `lib/documentContextBuilder.js` (geração de documentos) e como leitura de referência em `ConfiguracoesPage.jsx`.
- `getSmartHeaderDefaults` → `SmartHeaderSection.jsx` (Theme Editor) e `lib/smartHeader/providers/QuoteProvider.js`.

Todos esses consumidores hoje **dependem implicitamente** desse fallback nunca lançar — nenhum deles tem tratamento de erro para essas chamadas (nenhum `try/catch` ao redor, nenhum estado de erro dedicado). Se o contrato mudar para relançar em erro real, esses três pontos de consumo precisam ganhar tratamento de erro antes.

## 3. Diferença entre "não configurado" e "erro real" — hoje indistinguível

O código de produção **não diferencia**:
- **404 genuíno** (`organization_settings`/`system_settings`/`smart_header_defaults` realmente nunca configurados para este `slug`/`key` — estado válido e esperado, especialmente em ambientes novos) — comportamento correto do fallback.
- **Erro real** (500 do servidor, 403 de permissão, falha de rede, `AbortError` residual) — hoje produz exatamente o mesmo resultado (`{}`/`null`), silenciosamente.

Consequência prática: se o PocketBase ficar fora do ar, ou se uma role perder permissão de leitura em `organization_settings`, a aplicação não mostra nenhum erro — ela simplesmente se comporta como se a organização "ainda não tivesse sido configurada", potencialmente escondendo branding/identidade da empresa (nome, logo, cores) sem qualquer sinalização ao usuário ou à equipe técnica.

## 4. Riscos

- **Silencioso por design, não por acidente** — dificulta diagnóstico: um operador vendo "Nenhuma configuração" não sabe se precisa configurar ou se há uma falha de infraestrutura.
- **Risco de produto, não de integridade de dados** — diferente do bug de cache cruzado (ONDA 2), aqui nenhum dado errado é mostrado; na pior hipótese, dado real deixa de aparecer. Severidade menor.
- **Risco de mascarar uma regressão futura** — se alguém introduzir um bug real nessas consultas (ex.: filtro errado, coleção renomeada), o sintoma observável seria idêntico a "ainda não configurado", atrasando a detecção.

## 5. Opções futuras

- **Opção A — Diferenciar 404 de erro real (`seNaoEncontrado`, já usado em `escalasService.js`)**: só absorve `status === 404`; qualquer outro erro propaga. Consistente com o padrão já adotado no Resumo do Paciente (ONDA 1). Exige adicionar tratamento de erro (mensagem/estado) nos 3 consumidores listados na Seção 2.
- **Opção B — Manter o fallback, mas registrar telemetria/log quando o erro NÃO for 404** (`console.warn`/`telemetryService`), sem mudar o valor de retorno. Menor risco de regressão de UX (nenhum consumidor precisa mudar), mas ainda esconde o problema do usuário final — só ajuda observabilidade interna.
- **Opção C — Manter como está.** Aceitável se a equipe considerar que a superfície de erro real nessas coleções é baixa (leitura de configuração, raramente sob carga concorrente) e preferir favorecer "nunca quebrar a tela" sobre "sempre mostrar erro real".

## 6. Recomendação

Opção B como primeiro passo (baixo risco, aumenta observabilidade sem mudar comportamento visível), com Opção A como evolução posterior se a telemetria mostrar erros reais sendo mascarados com frequência. Não recomendado implementar Opção A diretamente sem antes auditar os 3 consumidores e decidir o estado de erro apropriado para cada um (evitar guiar reflexivo).

## 7. Decisão

**Não implementada nesta Onda.** Registrado para decisão de produto/arquitetura futura, fora do escopo de hardening pontual desta missão (ONDA 3 — Release Gate explicitamente instruiu não alterar esse contrato: "NÃO alterar ainda o contrato dos serviços de configuração... Isso será uma decisão arquitetural futura separada").
