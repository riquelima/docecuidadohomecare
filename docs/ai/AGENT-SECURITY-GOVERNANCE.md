# AGENT-SECURITY-GOVERNANCE.md — Segurança e Governança de Agentes

> Missão 003. Consolida e aprofunda `ARCHITECTURE-IRMA-ISA.md` §5/§6 e `AUTONOMY-GOVERNANCE.md` §6
> em regras concretas de segurança para o runtime decidido (`RUNTIME-DECISION.md`). Aplica-se a todo
> agente futuro, não só ao IOPS.

## 1. Princípio Central: Identidade Própria, Nunca Herdada

Nenhum agente deve autenticar-se como um usuário humano ou como o superusuário do PocketBase — a
mesma classe de risco do achado histórico S-001 (senha admin comprometida, `DISCOVERY-SALUTIS.md` §8)
não deve ser reintroduzida pela porta dos fundos ao dar a um agente uma credencial de conveniência.
Cada agente (ou, no mínimo, cada domínio de agente) tem uma conta técnica própria, com API Rules
explícitas por collection — nunca uma regra genérica `@request.auth.id != ""`.

## 2. Modelo de Contas Técnicas: Interina (piloto) vs. Formal (G-04)

**Fase atual (piloto IOPS shadow)**: uma conta técnica **escopada apenas ao necessário do piloto**
(`IOPS-SHADOW-DESIGN.md` §5) — não é o 9º papel RBAC formal do sistema todo, é uma exceção pontual,
documentada, e com escopo mínimo. Isso permite começar o piloto sem esperar pela formalização
completa do papel de automação (que é um trabalho maior, tocando RBAC de todo o sistema), mas exige
disciplina: essa conta interina não deve, sob nenhuma circunstância, ganhar permissão adicional "só
para adiantar" um próximo agente — cada extensão de escopo é uma decisão nova, revisada.

**Fase formal (G-04, pré-requisito antes de qualquer agente além do IOPS shadow)**: um 9º papel real
(`agente_sistema` ou equivalente), com sub-escopos por domínio (o IOPS herda um subconjunto, o futuro
IFIN herda outro, nunca o superconjunto — mesmo princípio já aplicado aos 8 papéis humanos existentes,
`AGENT-TOPOLOGY.md` §5).

## 3. Defesa em Profundidade (nunca uma única camada)

1. **Policy/Permission Layer** (dentro do Agent Runtime, `AGENT-OS-ARCHITECTURE.md` §7) — primeira
 barreira, decide se a chamada é sequer tentada.
2. **Tool Registry / allowlist** — segunda barreira, só expõe as funções de Service permitidas ao
 agente específico.
3. **API Rules do PocketBase** (por collection, na conta técnica) — terceira barreira, no nível do
 banco, independente do código do agente estar certo ou não.
4. **`pb_hooks` de bloqueio já existentes** (`bloqueio-*`, 5 hooks reais, `EVENT-AND-WORKFLOW-MAP.md`
 §4) — quarta barreira, protege contra escrita inválida mesmo que as três anteriores falhem. **Nunca
 deve ser contornada por um agente** — nenhum agente deve escrever via `pb.collection()` direto,
 mesma regra que hoje só existe como exceção documentada para 3 componentes administrativos
 (EXEMPT A0.3) — essa exceção não deve crescer para incluir agentes.

Para o IOPS shadow especificamente, a camada 3 e 4 nem chegam a ser exercitadas em escrita
operacional, porque o agente não tem permissão de escrita em nenhuma collection operacional — a
defesa em profundidade aqui protege principalmente contra um bug que tente escrever fora do escopo
das 2 collections novas permitidas.

## 4. Segurança de Dados e LGPD

**Minimização de dado desde o desenho**: a collection `agent_decisoes_cobertura` armazena referências
(IDs) a paciente/profissional, não dado clínico ou pessoal detalhado — mesmo quando `ce.explicar()`
internamente processa esse dado para gerar a explicação, o que é persistido é o resultado (texto de
explicação sobre disponibilidade/compatibilidade/custo), não o prontuário do paciente.

**Fora de escopo desta fase (shadow, uso 100% interno)**: parecer formal de DPO — recomendado apenas
quando (a) a sugestão passar a ser exibida a um humano fora do time técnico (Fase 2, ainda interno,
risco baixo) ou, mais criticamente, (b) quando um canal externo (WhatsApp, IWA) passar a transmitir
qualquer informação derivada de paciente — nesse ponto, PD-07 da Missão 002 (parecer LGPD/DPO) deixa
de ser uma pendência teórica e passa a ser um bloqueador real antes de produção.

## 5. Postura Fail-Closed

Mesmo padrão já em produção no `captchaService.js` (S-005, `DISCOVERY-SALUTIS.md` §8): qualquer falha
de comunicação entre o Agent Runtime e o Salutis Core (timeout, erro de autenticação, resposta
inesperada) resulta em **nenhuma ação**, nunca em uma ação default otimista. Para o IOPS shadow, uma
falha simplesmente significa "essa decisão não foi registrada desta vez" — sem consequência
operacional, porque não há escrita operacional em jogo.

## 6. Kill Switch

Todo agente deve ser desativável instantaneamente sem deploy de código — via desativação da conta
técnica no PocketBase (mecanismo já nativo do PocketBase para qualquer usuário/registro de auth) ou
via a flag `ativo` no Agent Registry (`AGENT-OS-ARCHITECTURE.md` §2). Este é um requisito de design
desde o primeiro agente (IOPS), não uma melhoria futura — um piloto sem forma de desligá-lo
instantaneamente não deveria começar a rodar, mesmo em shadow.

## 7. Separação de Responsabilidade para HIGH/CRITICAL (aplica-se a partir da Fase 3+, não ao piloto atual)

Herdado de `AUTONOMY-GOVERNANCE.md` §1: dupla aprovação humana (dois papéis distintos, nunca o mesmo
usuário que solicitou), janela de confirmação com timeout, proibição de reexecução automática de uma
ação CRITICAL que falhou. Registrado aqui por completude — não aplicável ao IOPS shadow (que nunca
atinge HIGH/CRITICAL).

## 8. O Que Nunca Deve Acontecer (lista de guarda, para qualquer agente futuro)

- Um agente autenticado como usuário humano ou superusuário.
- Um agente com permissão de escrita além do que sua Tool Registry declara explicitamente.
- Um agente que contorne os `pb_hooks bloqueio-*` escrevendo via `pb.collection()` direto.
- Um agente sem forma de ser desligado sem deploy.
- Dado clínico/pessoal detalhado persistido em uma collection de auditoria de agente sem necessidade
 operacional direta.
- Qualquer ação HIGH/CRITICAL executada sem aprovação humana explícita e registrada.

## 9. Missão 004 — Verificação Real de Cada Camada

- **§1 (Identidade própria)** — confirmado: `agentes_tecnicos` é uma collection auth separada de
 `users`; a conta `agente:iops` nunca herda credencial humana nem de superusuário.
- **§3 (Defesa em profundidade)** — implementado de forma mais simples do que o desenho de 4 camadas
 explícitas previa: as camadas 1 (Policy) e 2 (Tool Registry como módulo/gateway) **não existem como
 componentes de código separados** nesta v0 — a garantia de escopo vem da estrutura do próprio código
 (`iopsAgent.js` só importa `escalaEngine`/`coverageEngine`, nunca chama escrita fora das 3
 collections permitidas) mais teste automatizado (GATE 4). As camadas 3 (API Rules) e 4 (`pb_hooks`
 de bloqueio, N/A aqui pois não há escrita operacional) seguem valendo e foram verificadas por teste
 real de acesso (VIEW negado com 404 para collection fora do escopo). Isto é registrado como gap real
 (**G-11**, `GAPS-DEPENDENCIES-RISKS.md` §6) a resolver antes de um 2º agente de domínio, não como uma
 falha desta implementação — para 1 agente único, a garantia estrutural + testes + API Rules já cobre
 o requisito de segurança do piloto.
- **§4 (LGPD/minimização)** — confirmado: `agent_decisoes_cobertura` guarda só IDs, score numérico e
 o texto de `ce.explicar()`, nunca prontuário.
- **§5 (Fail-closed)** — confirmado: qualquer erro do `coverageEngine` ou de rede resulta em
 `marcarFalha` (retry ou terminal) — nunca numa ação otimista; o item de fila simplesmente não avança.
- **§6 (Kill switch)** — implementado e testado em 2 níveis independentes (flag `ativo` bloqueando
 login/rules + checagem ativa no loop do worker) — ver `docs/ai/IOPS-IMPLEMENTATION.md` §9 para o
 procedimento completo.
- **§8 (Lista de guarda)** — nenhum item da lista foi violado; o item "sem forma de ser desligado sem
 deploy" está explicitamente resolvido (§6 acima).
