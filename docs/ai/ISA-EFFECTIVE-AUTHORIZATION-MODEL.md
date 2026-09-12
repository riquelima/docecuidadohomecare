# ISA Effective Authorization Model — Missão 039, Fase B

> Formaliza IDENTITY+ROLE+CAPABILITY+ACTION+POLICY+PERMISSION+RISK+CONTEXT+APPROVAL=EFFECTIVE
> AUTHORIZATION. Implementação real associada: `apps/agent-runtime/src/isa/
> isaAutonomyProfileModel.js` (modelo puro, 15 testes, nunca chamado por código de decisão — mesma
> disciplina de `isaCapabilityCatalog.js`, Missão 038). **Nenhuma escrita habilitada, nenhuma
> autonomia real elevada, nenhum caso fictício gravado em banco.**

## 1. Role Model — papéis reais (não inventados)

Fonte única: `apps/web/src/lib/permissions.js::ROLE_DESCRIPTIONS` — os 8 papéis RBAC que já existem
em produção:

| Papel | Descrição real |
|---|---|
| `admin` | Acesso total |
| `financeiro` | Pagamentos/recebíveis/fluxo de caixa; sem escala/config |
| `coordenacao` | Operacional completo: escalas/pacientes/alertas/profissionais; financeiro só leitura |
| `enfermagem` | Planos de cuidado/agenda clínica; leitura de pacientes/profissionais |
| `comercial` | Propostas + criação de paciente a partir de conversão de proposta |
| `rh` | Profissionais/documentos/RH; sem financeiro |
| `cuidador` | Somente dashboard |
| `visualizacao` | Somente leitura (pacientes+dashboard) |

Estes 8 papéis, e nenhum outro, são a base de `PAPEIS_REAIS` em `isaAutonomyProfileModel.js`.
Nenhum perfil "Operacional/Supervisor/Gestor" (exemplos do enunciado da Missão 038) foi criado como
papel real — os exemplos do enunciado são ilustrativos, não uma lista definitiva a implementar.

## 2. Capability/Action Model

Toda capability (Tool ou Workflow, `ISA-ENTERPRISE-CAPABILITY-MODEL.md`) pode, em tese, ter uma
`operation` de qualquer tipo: `READ`, `CREATE`, `UPDATE`, `DELETE`, `EXECUTE`, `SEND`, `APPROVE`,
`PAY`, `SIGN` — o enum de `operation` em `isaOperation.js` já não impõe um teto artificial de tipo
(confirmado na Missão 037C, D-275). O que falta, e que este modelo formaliza, é o segundo eixo: uma
`operation` só é executável de fato para um USUÁRIO específico se seu PAPEL tiver essa capability no
escopo (`escopoPapel`) — hoje esse mapeamento papel→capability não existe como dado real em nenhum
lugar (nem em `permissions.js`, que mapeia papel→rota/tela da UI, não papel→capability da ISA).
**Gap de produto registrado, não corrigido nesta missão**: quando a ISA ganhar capabilities de
escrita reais, alguém precisa decidir e popular esse mapeamento — `isaAutonomyProfileModel.js` é o
formato de referência para quando essa decisão for tomada.

## 3. Risk Model (reusado, não reinventado)

`resolverAutorizacaoEfetiva`/`podeAprovar` usam exclusivamente `ORDEM_AUTONOMIA`
(`LOW`/`MEDIUM`/`HIGH`/`CRITICAL`, `agent-os-core`) — o mesmo enum já usado por `policyLayer.js` e
`agentRegistry.js`. Nenhuma taxonomia nova. `ISA-RISK-MODEL.md` (Missão 037C) permanece o critério
objetivo de classificação de uma capability nesses 4 níveis.

## 4. Approval Model — extensão formal

`approvalLayer.js` (Missão 007) já cobre ciclo de vida, expiração e registro. Este modelo acrescenta
a peça que faltava (`ISA-APPROVAL-MODEL.md` §3, Missão 038): **de onde vem a autoridade de
aprovar**. `podeAprovar()` formaliza:

- **Autoridade deriva do papel**: um aprovador só pode decidir uma solicitação se `tetoAutonomiaApro
 vador` (derivado do seu papel para aquela capability) cobrir o `risco` da ação — nunca um
 `aprovadorId` livre sem checagem, como é hoje em `approvalLayer.decidirAprovacao()`.
- **Self-approval é sempre bloqueado**: `aprovadorId === solicitanteId` → `pode: false`,
 incondicionalmente, mesmo que o papel tenha teto suficiente.
- **Registro**: inalterado — continua sendo `approvalLayer.js` (approvalId, timestamps, motivo).
 Este modelo não substitui o registro, apenas formaliza o critério de "quem pode decidir" que
 deveria ser checado antes de chamar `decidirAprovacao()`.
- **Expiração**: inalterada — TTL de `approvalLayer.js` (default 24h) permanece o mecanismo.
- **Não implementado nesta missão**: conectar `podeAprovar()` a `approvalLayer.decidirAprovacao()`
 seria uma mudança de comportamento real do fluxo de aprovação (hoje aceita qualquer
 `aprovadorId`) — fora da autorização desta missão ("não alterar o approval layer sem
 necessidade"; a necessidade existe, mas a mudança em si é estrutural, não aditiva-segura).

## 5. Autonomy Model

`resolverAutorizacaoEfetiva({ papel, capability, risco, escopoPapel, tetoAutonomiaPapel })` →
`ALLOW` | `DENY` | `APPROVAL_REQUIRED`:

1. Capability fora do escopo do papel → `DENY` incondicional (nunca chega a comparar risco).
2. Capability no escopo e risco ≤ teto de autonomia do papel → `ALLOW`.
3. Capability no escopo e risco > teto → `APPROVAL_REQUIRED` (nunca `DENY` automático para
 HIGH/CRITICAL em escopo — mesma filosofia HITL de `policyLayer.js`: alto risco sempre vai a um
 humano, nunca é silenciosamente recusado nem silenciosamente aprovado).

Fail-closed em toda entrada fora do enum conhecido (papel ou risco inválido lança, nunca assume
permissivo).

## 6. Multi-User Model — prova conceitual (testada, não fictícia no banco)

Exemplo do enunciado ("Dê baixa no pagamento", capability `financeiro.darBaixaPagamento`, risco
CRITICAL — baixa de pagamento é irreversível), provado por teste real em
`isaAutonomyProfileModel.test.js` (`describe` "prova conceitual multi-usuário"):

| Usuário | Papel | Capability em escopo? | Teto de autonomia do papel | Decisão |
|---|---|---|---|---|
| A | `cuidador` | Não | LOW | **DENY** |
| B | `coordenacao` | Sim | MEDIUM | **APPROVAL_REQUIRED** |
| C | `financeiro` | Sim | CRITICAL | **ALLOW** |

Nenhum registro foi criado em nenhum banco — o teste chama a função pura 3 vezes com parâmetros
diferentes e verifica que as 3 decisões são distintas (`decisoes.size === 3`), provando
formalmente que "mesma capability, papéis diferentes → decisões diferentes" sem tocar em dado real.

## 7. Entity Resolution — dependência registrada, sem alteração

Nenhuma mudança em `ENTITY-RESOLUTION-ENTERPRISE.md`/`PATIENT-ENTITY-RESOLUTION.md` nesta missão.
Dependência registrada: qualquer capability futura de escrita (ex. `financeiro.darBaixaPagamento`)
vai precisar resolver a entidade PAGAMENTO/CONTRATO/PACIENTE correta antes de chegar à checagem de
autorização deste modelo — a ordem correta no pipeline seria ENTITY RESOLUTION → CAPABILITY LOOKUP →
EFFECTIVE AUTHORIZATION (este modelo) → APPROVAL (se necessário) → EXECUTION, nunca o inverso.

## 8. Second Brain — relação Capability→Conhecimento (registro, sem infraestrutura)

| Capability (exemplo) | Conhecimento necessário | Fonte | Autoridade | Validade |
|---|---|---|---|---|
| `financeiro.darBaixaPagamento` | Regra "todo valor financeiro vinculado a plantão real, nunca duplicado" | Instrução geral do projeto (Cowork) | Responsável do projeto | Permanente até revisão explícita |
| `escalas.alterarCobertura` | Definição de plantão (`Cuidadora + Data + Turno`) | Instrução geral do projeto | Responsável do projeto | Permanente |
| `patientEntityResolution` (Opção B) | `ESTRATEGIAS_DERIVACAO` / modo "UNICO" de `ICON.consultarContrato` | `PATIENT-ENTITY-RESOLUTION.md` (Missão 037B/038) | Arquitetura ISA | Válida até implementação (muda de DESIGN para IMPLEMENTED) |
| Qualquer capability com `risco` HIGH/CRITICAL | Critério objetivo de classificação de risco | `ISA-RISK-MODEL.md` | Arquitetura ISA | Permanente até nova taxonomia (não prevista) |

Nenhuma infraestrutura de indexação criada — mesma decisão de `SECOND-BRAIN-KNOWLEDGE-MODEL.md`
(Missão 038): a tabela acima é o formato de referência para quando/se o volume justificar
automação.

## 9. GitHub — verificação (reconfirmação, não nova auditoria)

`.gitignore` real reconferido: continua cobrindo todos os `.env` por ambiente (mesma lista da
Missão 038, `SECOND-BRAIN-INGESTION.md` §4). Nenhum segredo encontrado nos documentos desta missão.
Status documental de `apps/agent-runtime/`/`apps/agent-os-core`/`docs/ai/` não rastreados no git
principal — inalterado, fora do escopo de correção.

## 10. Rastreabilidade

- Implementação: `apps/agent-runtime/src/isa/isaAutonomyProfileModel.js` (142 linhas) +
 `test/isaAutonomyProfileModel.test.js` (15 testes, 15/15 passando).
- Base: `ISA-AUTONOMY-MODEL.md` (Missão 037C), `ISA-APPROVAL-MODEL.md`/`ISA-RISK-MODEL.md`
 (Missões 037C/038), `permissions.js` (RBAC real), `policyLayer.js`/`approvalLayer.js`
 (agent-os-core, Missão 007).
- Autorização: Missão 039, Fase B.
- Decisão: `DECISIONS.md` §96 (D-296 a D-300).
