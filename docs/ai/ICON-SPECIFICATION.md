# Especificação do Agente ICON

> ICON é um agente de domínio **operacional** sob a ISA. É o agente que
> exercita, em código, o pipeline completo ISA → DOMAIN AGENT →
> SERVICE/ENGINE → SALUTIS CORE → RESULT → ISA → RESPONSE → AUDIT.

## 1. Identidade

| Campo | Valor |
|---|---|
| agentId | `ICON` |
| nome | Intelligence Contratual |
| camada | `dominio` (`CAMADAS_AGENTE.DOMINIO`, agent-os-core) |
| parent | ISA |
| domínio | Contratos, Aditivos, Reajustes (`CONTRACTS`) |
| autonomiaAtual / autonomiaMaxima | **LOW / LOW** (nasce no teto, nunca acima) |
| ativo | `true` (kill switch em memória, sincronizado do banco — mesmo padrão de IOPS/IESC/IWA) |
| actorId | `agente:icon` |
| papelRbac | `agente_sistema` (mesma identidade RBAC formal de IOPS/IESC/IWA) |
| escopo | `iconScope.js` — 6 collections, todas `['read']` (ver `ICON-SECURITY.md` §1) |

O ICON tem registro real no Agent Registry; `AGENT-REGISTRY.md` e
`context/AGENTS/ICON.md` descrevem o mesmo agente no nível de catálogo.

## 2. Responsabilidades

1. Consultar contratos (`consultarContrato`).
2. Localizar contratos (`localizarContratos`, restrito a `numero` ou
 `pacienteId` — nunca nome/CPF/telefone).
3. Consultar estado (`consultarEstado` — os 6 estados reais do ciclo de
 vida, ver §4).
4. Consultar vigência (`consultarVigencia`).
5. Identificar pendências documentais relacionadas ao contrato, quando
 suportadas pelo sistema (`consultarPendenciasDocumentais` — CONFIRMADO
 suportado, reutiliza o checklist de revisão real do "documento vivo",
 ver `ICON-TOOLS.md` §5).
6. Preparar futuras operações de geração/envio, sem habilitá-las
 automaticamente — o Domain Contract (§3) está desenhado na forma
 INPUT→PROCESSING→OUTPUT que uma futura tool de escrita seguiria;
 nenhuma tool de escrita existe, nem como stub.

## 3. Domain Contract

```
INPUT -> { identidade, contratoId } ou { identidade, criterio }
PROCESSING -> Policy Layer (autonomia do ICON, agent-os-core) já validado
 por executarAcaoDeAgente ANTES da tool ser chamada
 -> Permission Model / Client Guard (iconScope.js) já validado
 para qualquer acesso direto a PocketBase que viesse a existir
 -> Tool Registry (iconTools.js) despacha para o núcleo puro
 (iconAgent.js)
 -> iconAuthorization.js decide, por REGISTRO, se esta
 identidade pode ver ESTE contrato (nunca por agente, nunca
 por conteúdo de mensagem)
 -> Service/Document API real (contratosService.js,
 contratoDocumentoService.js — nunca PocketBase direto)
OUTPUT -> resultado ESTRUTURADO para a ISA: { ok, estado,...dados }
 — nunca lança por regra de negócio/não encontrado/não
 autorizado (mesma filosofia de toda a fundação ISA:
 não-execução é um ESTADO, nunca uma exceção)
```

## 4. Estados reais do domínio (CONFIRMADO por leitura de migrations)

- **Contrato** (`contratos`, migration 006 + 056): 6 estados —
 `rascunho → enviado → assinado → vigente → suspenso → encerrado`
 (`"ativo"` foi descontinuado na migration 056, backfill para `vigente`).
- **Documento vivo** (`contratos_documento`, `contratoDocumentoService.js`):
 8 estados de workflow — `rascunho, em_revisao_comercial,
 em_revisao_juridica, aprovado, pronto_para_envio, enviado, assinado,
 congelado` — DISTINTO do estado do contrato em si (um contrato `vigente`
 pode ter seu documento vivo em qualquer um desses 8 estados).
- Ver `ICON-IMPLEMENTATION.md` §2 para o mapeamento completo de campos.

## 5. Autonomia

ICON pode SOMENTE: consultar, localizar, analisar estado, retornar
informações autorizadas. Nunca: alterar contrato, gerar contrato final,
enviar contrato, assinar, cancelar, excluir, nem qualquer ação HIGH/
CRITICAL. As 5 tools registradas (`ICON-TOOLS.md`) são **todas modo
`read`** — nenhuma função de escrita existe no código, nem como stub
inerte.

## 6. Estado de implementação

**IMPLEMENTADO.** 6 módulos em `apps/agent-runtime/src/`
(`iconScope.js`, `iconAuthorization.js`, `iconAgent.js`,
`iconFoundation.js`, `iconTools.js`, `iconIndex.js`), sem exigir
alteração nos módulos da fundação ISA. Ver `ICON-IMPLEMENTATION.md`.
