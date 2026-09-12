# ENTITY-RESOLUTION-ICRM.md — Missão 034 (Entity Resolution Foundation)

## 1. Objetivo deste documento

Auditoria explícita de QUAIS identificadores de negócio são realmente suportados pelos
Services reais hoje, para que `isaEntityResolution.js::RESOLVEDORES` nunca invente um
critério de busca que o Service não sabe atender. Escopo fechado, por desenho — ver
`isaEntityResolution.js` (cabeçalho do arquivo).

## 2. Amostragem real (PocketBase, leitura read-only, `data.db` copiada para diagnóstico)

| Domínio | Campo | Formato observado | Exemplos reais |
|---|---|---|---|
| Leads (ICRM) | `codigo` | `<PREFIXO><dígitos>-LEAD-<dígitos>` | `GL003-LEAD-002` |
| Contratos (ICON) | `numero` | `<PREFIXO><dígitos>-CTR-<dígitos>` | `GL002-CTR-001`.. `GL002-CTR-010` |

Mesma convenção de código composto nos dois domínios — é essa coincidência **real e
observada**, não uma suposição de simetria, que justifica os dois casos abaixo
compartilharem a mesma heurística de extração de texto (`extrairReferenciaDeTexto`,
ver `ENTITY-RESOLUTION-ARCHITECTURE.md` seção 4) e o mesmo desenho de resolvedor.
Enunciado da Missão 034, seção 8: "só generalizar quando houver pelo menos 2 casos reais
justificados, nunca por simetria" — o segundo caso (CONTRATO) é o que autoriza a
generalização; um mecanismo hipotético para um TERCEIRO tipo exigiria um terceiro caso
real, nunca uma extrapolação automática.

## 3. Casos no escopo (RESOLVEDORES)

### 3.1 LEAD via `ICRM.localizarLead` (`icrmAgent.js`)

- **Critério suportado**: `{ codigo }` (busca por `codigo ~ "<valor>"`, contains) ou
 `{ leadId }` (busca direta por ID já resolvido). ICRM **nunca** localiza lead por
 nome/telefone/e-mail/texto livre (comentário original do arquivo, Missão 019,
 preservado sem alteração).
- **Autorização de entidade** (`icrmAuthorization.js`, chamada de dentro de
 `localizarLead`, INALTERADA por esta missão): exige identidade `CONFIRMADO` e tipo
 interno (`colaborador`/`sistema`) — identidade externa (`cliente`/`paciente`) nunca
 localiza lead por código, mesmo antes de qualquer resultado ser lido.
- **Resultado**: `{ ok, estado, leads: [...] }` — `estado: 'OK'` sempre com exatamente 1
 elemento (>1 é `AMBIGUO`, 0 é `NAO_ENCONTRADO`).
- **Argumento de destino**: `leadId` (`isaConversationContext.js::NOME_ARGUMENTO_POR_TIPO.ICRM.LEAD`).

### 3.2 CONTRATO via `ICON.localizarContratos` (`iconAgent.js`)

- **Critério suportado**: `{ numero }` (busca por `numero ~ "<valor>"`, contains, restrita
 a identidade interna — evita "fishing" de números por identidade externa) ou
 `{ pacienteId }` (busca por paciente, permitida também ao próprio paciente).
- **Resultado**: `{ ok, estado, contratos: [...] }` — mesma semântica de LEAD.
- **Argumento de destino**: `contratoId`.

## 4. Fora do escopo, deliberadamente: IPAD/PACIENTE

`ipadAgent.js::localizarPaciente` é **restrito por desenho** a receber SOMENTE um
`pacienteId` já resolvido — não existe, e não deve existir, nenhuma busca de paciente por
nome/CPF/telefone/texto livre (privacidade do paciente, boundary documentado desde antes
desta missão). `isaEntityResolution.js::RESOLVEDORES` NÃO inclui `ENTIDADES.PACIENTE` —
confirmado por teste (`isaEntityResolution.test.js`, "NAO_TENTADO: tipo de entidade fora
do escopo fechado (ex.: PACIENTE) -> nunca tenta resolver, mesmo com destino IPAD e
dígitos no texto"). Isto não é uma lacuna a preencher em uma missão futura por simetria —
é uma fronteira de segurança que só pode ser revisitada por uma decisão explícita e
documentada, nunca por generalização automática do mecanismo de LEAD/CONTRATO.

## 5. Outros identificadores ICRM existentes, também fora do escopo desta missão

`icrmTools.js` também expõe `consultarEstudoComercial`/`consultarProposta`/
`consultarHistoricoComercial`, todos operando sobre IDs internos (`estudoComercialId`/
`propostaId`) sem nenhuma tool de LOCALIZAÇÃO própria por código/texto livre hoje — não
há, portanto, nenhum caso real e auditado para generalizar a resolução de entidade a
ESTUDO_COMERCIAL/PROPOSTA nesta missão. Uma extensão futura exigiria: (a) uma tool de
localização real nesses Services, e (b) uma nova entrada explícita em `RESOLVEDORES`,
documentada aqui.
