# SESSION-ARCHITECTURE.md — Conversation Context vs. Transactional State (Missão 014)

> Enunciado, seção 5. Módulo: `apps/agent-runtime/src/isa/channel/whatsapp/
> iwaSession.js`, sobre `channelSession.js` (Missão 012, reutilizado sem
> alteração).

## 1. TD-002 — o que continua bloqueado

`docs/ai/ISA-SPECIFICATION-V2.md` §7 e `GOVERNANCE-FREEZE.md` §4
continuam registrando TD-002 (histórico do WorkflowEngine só em memória)
como **PENDENTE** — sem mudança nesta missão. Isso bloqueia
explicitamente qualquer "memória persistente própria da ISA" enquanto
TD-002 não for resolvido. Esta missão **não resolve TD-002** e não
finge resolvê-lo: `iwaSession.js` nunca persiste em disco/collection,
nunca sobrevive a um restart do processo, e nunca é lido por nenhuma
etapa da ISA (Missão 011, inalterada) para decidir uma ação de negócio.

## 2. O que FOI implementado — "somente o necessário" (enunciado)

Uma janela curta (`JANELA_MAXIMA_TURNOS = 10`) de METADADOS de turnos
anteriores por sessão: `{direcao, dominio, resultadoTipo, timestamp}` —
nunca o texto da mensagem, nunca um ID de registro transacional do
Salutis Core. FIFO: o turno mais antigo é descartado ao ultrapassar o
limite — a janela nunca cresce sem limite. Usada apenas pelo próprio
adaptador (observabilidade/continuidade de curto prazo), nunca por
nenhuma etapa da ISA.

## 3. A separação exigida pelo enunciado

```
CONVERSATION CONTEXT SALUTIS TRANSACTIONAL STATE
(iwaSession.js — este módulo) (collections reais do PocketBase)
───────────────────────── ──────────────────────────────
- Metadados de roteamento - Atendimentos, contratos,
 (domínio, resultado, direção) faturas, escalas, etc.
- Em memória de processo - Persistente, fonte de verdade
- Perdido a cada restart - Sobrevive a qualquer restart
- Nunca decide nada de negócio - É onde toda decisão de negócio
 real deve se apoiar
- Chave: identidade+canal - Chave: ID real do registro
```

**"Não colocar dados transacionais importantes apenas na memória do
agente" (enunciado)**: nenhuma linha deste projeto usa `iwaSession.js`
como fonte de verdade para nada que precise sobreviver a um restart ou
influenciar uma decisão de negócio — se um dado precisar disso, ele DEVE
vir de uma collection real (Service/Engine), nunca deste módulo. Isto é
estrutural (nenhuma API deste módulo aceita nem devolve um identificador
de registro de negócio), não apenas uma convenção documentada.

## 4. Isolamento por identidade e sessão (enunciado)

A chave usada por `iwaSession.js` é **sempre** a mesma `chaveSessao` de
`channelSession.montarChaveSessao` (Missão 012, inalterado) — que já
incorpora tipo+id da identidade resolvida (`iwaIdentity.js`, Missão 014)
ou, na ausência dela, o `sender` bruto. Isso torna o vazamento de
contexto entre conversas de remetentes diferentes **estruturalmente
impossível** — não há nenhuma chave global nem compartilhada. Testado
explicitamente (`iwaSession.test.js`: "isolamento estrutural — chaves
diferentes nunca compartilham contexto").

## 5. Uma identidade CONHECIDA muda a chave, não o conteúdo

Quando `iwaIdentity.resolverIdentidadeWhatsapp` classifica CONHECIDO, a
chave de sessão passa a ser `whatsapp::<tipo>:<id>` (a mesma pessoa,
reconhecida de forma estável, mesmo que o número mude no futuro — embora
essa migração de sessão entre números não seja implementada nesta
missão, PENDENTE) em vez de `whatsapp::sender:<telefone>`. O CONTEÚDO da
janela (só metadados de roteamento) não muda — apenas a chave sob a qual
ele é agrupado. Testado em `whatsapp.e2e.test.js`.

## 6. Estado de implementação

Implementado e testado — 6 testes unitários (`iwaSession.test.js`:
janela vazia inicial, registro correto, campos restritos — nunca texto,
FIFO no limite, isolamento estrutural, imutabilidade do retorno) +
integração real em `whatsappChannelAdapter.test.js`/`whatsapp.e2e.test.js`
(turnos de entrada/saída registrados por mensagem processada, nunca
guarda texto sensível, chave usa identidade real quando CONHECIDA).
