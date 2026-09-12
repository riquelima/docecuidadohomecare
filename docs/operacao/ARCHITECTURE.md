# Arquitetura do Módulo Operação — Salutis Care OS

> **Documento mestre.** Nenhum conteúdo foi removido, apenas reorganizado sob seções `##` abaixo.

## Sumário

1. [Plano Assistencial / Operacional (proposta de modelagem)](#1-plano-assistencial--operacional-proposta-de-modelagem) — a partir de `ARQUITETURA_PLANO_ASSISTENCIAL.md`
2. [Business Rules Engine — BRE (implementado)](#2-business-rules-engine--bre-implementado) — a partir de `BUSINESS_RULES_ENGINE.md`
3. [Domain Event Architecture (implementado)](#3-domain-event-architecture-implementado) — a partir de `DOMAIN_EVENTS.md`
4. [OperationalStateEngine — OSE (implementado)](#4-operationalstateengine--ose-implementado) — a partir de `OPERATIONAL_STATE_ENGINE.md`
5. [Documentos Operacionais Gerados](#5-documentos-operacionais-gerados) — Check-in/Check-out, Escala de Atendimento, Ficha de Equipamento, Ficha de Insumo, Ordem de Serviço, movidos para `anexos/`

---

## 1. Plano Assistencial / Operacional (proposta de modelagem — **IMPLEMENTADA, ver nota**)

> Fonte: `ARQUITETURA_PLANO_ASSISTENCIAL.md` (20/06/2026). Documento de **modelagem
> para aprovação** — nada implementado. Descreve a ponte que falta entre Comercial e
> Operação, para que a Escala nunca dependa diretamente da Proposta comercial.

> A **ponte** que falta entre Comercial e Operação. Documento de **modelagem para aprovação**
> — nada implementado. Decisão do PO: modelar o Plano ANTES de qualquer V2.2, para que a
> Escala nunca dependa diretamente da Proposta.

> **CORREÇÃO — verificação código×doc:** apesar da
> nota de origem acima ("nada implementado", "pendente de aprovação"), o modelo
> descrito nesta seção **já está implementado no código hoje**, com fidelidade alta
> ao desenho abaixo:
> - Collections `planos_assistenciais` e `plano_itens` existem desde
> `apps/pocketbase/pb_migrations/1781321030_008_created_planos_assistenciais.js`
> (comentário da própria migration: *"PA-1 — Plano Assistencial VERSIONADO. Camada
> operacional entre Contrato e Escala"*) e `..._008_created_plano_itens.js`, com os
> campos `contrato_id`, `paciente_id`, `versao`, `status`
> (rascunho/vigente/substituido/encerrado), `vigencia_inicio`/`vigencia_fim`,
> `grau_complexidade`, `criticidade`, `prioridade`, `requisitos_assistenciais` —
> praticamente idênticos aos descritos na seção 3 abaixo. Migration
> `1782900031_097_planos_assistenciais_config_assistencial.js` (EPIC-OPS-001)
> expandiu ainda mais o schema. Alguns nomes de campo de `plano_itens` divergem do
> texto abaixo (código usa `perfil_profissional_requerido` e
> `quantidade_profissionais` onde o texto describe `categoria_profissional` e
> `qtd_profissionais` — mesma ideia, nome diferente).
> - UI: `apps/web/src/pages/PlanoAssistencialPage.jsx` + hook
> `apps/web/src/hooks/usePlanoAssistencial.js` implementam listagem por
> versão/status/vigência, criação de nova versão (`criarNovaVersao`) e ativação
> (`ativarVersao`, torna `vigente`) — o roadmap **PA-1** (seção 6 abaixo) está feito.
> - PA-2 (plano nasce automaticamente na ativação do Contrato): implementado em
> `apps/web/src/lib/workflowEngine/workflowExecutor.js`
> (`criarPlanoDeAtivacaoWF`, que cria o registro em `planos_assistenciais`).
> - PA-3 (geração de escala consumindo a versão vigente do Plano): implementado —
> `apps/web/src/lib/escalaEngine/generator.js`
> (`gerarPayloadsAtendimentoPorPlano`), exposto via `useGerarEscala.js`
> (`gerarEscalaPorPlano`) e workflow `GERACAO_ESCALA_PLANO`, e já consumido pela UI
> em `apps/web/src/components/GerarEscalaModal.jsx`.
>
> Ou seja: a seção 7 ("Pendente: aprovação final deste modelo revisado. Nada será
> implementado até sua confirmação") e o roadmap da seção 6 estão desatualizados —
> este documento nunca foi atualizado para refletir a implementação já concluída.
> Mesma observação vale para `docs/escalas/README.md`/`ARCHITECTURE.md`, que também
> descrevem PA-3 como "proposta, não implementada" (ver módulo Escalas).

---

### 1. Problema (Proposta ≠ Escala)

A **proposta** vende um resultado comercial (24h, 12h diurno, supervisão, fisioterapia 2x/semana)
e um preço. Ela **não** define a regra operacional nem as pessoas. Exemplos de ambiguidade que a
proposta sozinha não resolve:

- "24h" → é `12x36 diurno + 12x36 noturno`? `escala fixa`? `cobertura temporária`?
- "Supervisão" → 1x/semana? 21 dias? mensal?
- "Fisioterapia" → 2x/semana, quais dias?

Hoje a cadeia **Comercial → Contrato → Operação → Escala** tem um vão: não existe a camada que
traduz o que foi vendido em uma regra operacional estável. Ligar a Escala direto na Proposta
criaria acoplamento e inconsistências em escala (centenas de pacientes, reajustes, mudanças).

---

### 2. Solução: entidade Plano Assistencial

Um **Plano Assistencial** (operacional) por contrato/paciente ativo. Ele **nasce da proposta
convertida** (sugestão revisável) e é a **fonte que a geração de escala consome** — sem nomear
profissionais (isso continua sendo decisão da coordenação, virando Alocação).

```
Comercial: Proposta ──converte──▶ Contrato + Config Financeira
 │
Operação: ▼
 PLANO ASSISTENCIAL (revisado pela coordenação)
 │ (resolve a ambiguidade: turno + modalidade + frequência)
 ▼
 Geração de Escala ──▶ Alocações (profissional escolhido)
 ──▶ Atendimentos (valor snapshot)
```

---

### 3. Modelo de dados

#### `planos_assistenciais` (cada registro = uma VERSÃO do plano)
O plano é **versionado**: cada registro é uma versão. Várias versões compartilham o mesmo
`contrato_id` (a âncora estável); apenas **uma** fica `vigente` por vez. Versões antigas são
preservadas para histórico (nunca apagadas).

| Campo | Tipo | Obrig. | Observação |
|---|---|---|---|
| paciente_id | relation | sim | |
| contrato_id | relation | sim | âncora do grupo de versões |
| **versao** | number | **sim** | 1, 2, 3… (sequencial por contrato) |
| **vigencia_inicio** | date | **sim** | início desta versão |
| **vigencia_fim** | date | **sim*** | fim desta versão; *vazio = vigência aberta (versão atual) |
| **status** | select | **sim** | `rascunho`, `vigente`, `substituido`, `encerrado` |
| **grau_complexidade** | select | não | `baixa` · `media` · `alta` |
| **criticidade** | select | não | `estavel` · `instavel` · `critico` |
| **prioridade** | select | não | `rotina` · `prioritario` · `urgente` |
| **requisitos_assistenciais** | select (multi) | não | `alzheimer` · `parkinson` · `acamado` · `gtt` · `sne` · `traqueostomia` · `oxigenoterapia` · `mobilizacao` · `transferencia` · `outros` |
| requisitos_observacoes | text | não | detalhamento livre dos requisitos |
| origem | text | não | `proposta` / `manual` |
| observacoes | text | não | |
| audit | created/updated/criado_por | — | |

> A camada clínica (complexidade · criticidade · prioridade · requisitos) descreve o **paciente
> naquela versão** do plano e orienta a coordenação (e a IA futura) — ex.: paciente "alta
> complexidade / crítico / urgente" com requisitos `traqueostomia + oxigenoterapia` exige
> profissional de maior qualificação na alocação.

> *`vigencia_fim` é obrigatório no modelo, mas aceita vazio para representar a versão em aberto
> (a vigente). Ao criar a próxima versão, a anterior recebe `vigencia_fim` e `status=substituido`.

#### 3.1 Versionamento (regra)
- **Identidade da versão:** `contrato_id` + `versao`. Índices em `(contrato_id, versao)` e `(contrato_id, status)`.
- **Invariante:** no máximo **uma** versão com `status=vigente` por contrato.
- **Criar nova versão:** `versao = max(versao do contrato) + 1`; `vigencia_inicio` = data escolhida (default hoje); a versão anterior recebe `vigencia_fim = nova.vigencia_inicio − 1 dia` e `status=substituido`. A nova entra como `rascunho` e, ao ser ativada, vira `vigente`.
- **Itens por versão:** cada `plano_itens` pertence a uma versão (`plano_id`). Criar a v2 normalmente **copia** os itens da v1 como ponto de partida, que a coordenação edita.
- **Encerramento:** `status=encerrado` + `vigencia_fim` quando o atendimento termina (sem nova versão).

**Exemplo (evolução sem perda de histórico):**
| versão | vigência | status | conteúdo |
|---|---|---|---|
| v1 | 01/03 – 31/05 | substituido | 24h (diurno 12x36 + noturno 12x36) |
| v2 | 01/06 – 19/06 | substituido | 12h diurno |
| v3 | 20/06 – (aberta) | vigente | somente noturno |

#### 3.2 Modalidades Assistenciais × Serviços Assistenciais × Recursos
As linhas do plano se separam em **três naturezas** (conforme a Matriz Assistencial), e a
natureza governa o comportamento na escala:

| Natureza | O que é | Exemplos | Escala |
|---|---|---|---|
| **Modalidade Assistencial** | cuidado contínuo por turno | 24h, 12h diurno, 12h noturno, 8h, fim de semana, cobertura, avulso | gera atendimentos por dia/turno |
| **Serviço Assistencial** | visita/sessão periódica de especialista | supervisão de enfermagem, fisioterapia, nutrição, fonoaudiologia | gera atendimentos pontuais nas datas |
| **Recurso Material** | equipamentos e insumos | cama hospitalar, colchão, fraldas | não gera escala (financeiro/logística) |

#### `plano_itens` (linhas operacionais)
| Campo | Tipo | Observação |
|---|---|---|
| plano_id | relation (cascade) | |
| **natureza** | select | `modalidade_assistencial` · `servico_assistencial` · `recurso_material` |
| **categoria_profissional** | select | `cuidador` · `tecnico_enfermagem` · `auxiliar_enfermagem` · `enfermeiro` · `fisioterapeuta` · `nutricionista` · `fonoaudiologo` (vazio p/ recurso material) |
| tipo_recurso | select | quando recurso: `equipamento` · `insumo` · `outros` |
| turno | select | `diurno` · `noturno` · `24h` · `parcial` · `nao_aplica` |
| modalidade | select | `12x36` · `plantonista_24h` · `fixo` · `fins_de_semana` · `cobertura` · `avulso` · `personalizado` |
| **frequencia** | select | `diaria` · `semanal` · `quinzenal` · `mensal` · `a_cada_x_dias` · `personalizada` |
| intervalo_dias | number | para `a_cada_x_dias` (ex.: 21) |
| dias_semana | select (multi) | seg…dom (para `personalizada`/serviços; ex.: 2x/semana = seg+qui) |
| carga_horaria | number | horas/turno (ex.: 8, 12, 24) — habilita o **8h** (turno `parcial`) |
| qtd_profissionais | number | ex.: diurno = 1 |
| observacoes | text | |

**Exemplo (Paciente João):**
- modalidade · cuidador · turno diurno · 12x36 · diaria · carga 12 · qtd 1
- modalidade · cuidador · turno noturno · 12x36 · diaria · carga 12 · qtd 1
- serviço · enfermeiro (supervisao) · a_cada_x_dias · intervalo 21
- serviço · fisioterapeuta · personalizada · dias seg/qui (2x/semana)
- serviço · nutricionista · mensal
- recurso · equipamento · cama hospitalar (não gera escala)

A frequência personalizada (`personalizada` + `dias_semana`, ou `a_cada_x_dias` + `intervalo_dias`)
cobre qualquer cadência da operação. Não há ambiguidade: a escala sabe exatamente o que gerar.

#### Relacionamentos
```
paciente 1─N plano_assistencial (histórico) contrato 1─1/N plano_assistencial
plano_assistencial 1─N plano_itens
plano_itens → (gera) atendimentos/expectativas de turno (sem pessoa)
alocação (profissional_clientes) = quem cobre cada linha (passo da coordenação)
```

---

### 4. Como resolve os riscos

- **Desacopla Escala da Proposta:** a escala lê o **Plano** (estável, operacional, revisado), não a proposta (histórica/comercial).
- **Resolve ambiguidades:** turno + modalidade + frequência explícitos no `plano_itens`.
- **Versão vigente:** a Escala **sempre consome a versão vigente** do Plano. Para gerar uma data específica, usa a versão cuja **vigência cobre aquela data** (`vigencia_inicio ≤ data ≤ vigencia_fim`, ou vigência aberta) — assim a escala de períodos passados permanece coerente com o plano que valia na época.
- **Evolução sem perda de histórico:** mudou a operação (24h → 12h diurno → só noturno)? cria-se uma **nova versão**; as anteriores ficam preservadas e a escala antiga continua correta.
- **Escala:** a geração passa a iterar pelos `plano_itens` da **versão vigente** (turnos/dias/serviços) — substituindo/superando o atual baseado só em `paciente.modalidade`.

---

### 5. Integração com o que já existe

- **Conversão (V2):** ganha um passo opcional — **sugerir um Plano rascunho** a partir dos itens da proposta (cuidador→linhas de cuidado por turno; supervisão/fisio/nutri→linhas periódicas), que a coordenação **revisa e ativa**. Substitui o atual "resumo dos itens no contrato.observacoes" por algo estruturado.
- **Escala:** `useGerarEscala` ganha um modo "por Plano" (além de "por Alocações" e "por Escala Padrão" já existentes).
- **Financeiro:** inalterado — continua no contrato/competências/snapshot.

---

### 6. Roadmap do módulo Plano

- **PA-1:** entidades `planos_assistenciais` (versionado) + `plano_itens` (migrations) + tela do Plano (listar versões, criar/editar itens, **criar nova versão** com vigência/status). Inclui a regra de "uma vigente por contrato".
- **PA-2:** na conversão da proposta, criar a **versão 1 (vigente)** do Plano como rascunho revisável.
- **PA-3:** geração de escala consumindo a **versão vigente** do Plano (novo modo no Gerar Escala), resolvendo turno/modalidade/frequência por data.

---

### 7. Status e decisões

**Decidido:**
- Nome oficial: **Plano Assistencial**. Âncora das versões: **Contrato**.
- Cadeia: Paciente → Contrato → Plano Assistencial (versionado) → Plano Itens → Escala → Atendimentos.
- **Versionamento** (`versao`, `vigencia_inicio`, `vigencia_fim`, `status`); a Escala consome sempre a versão vigente.

**Incorporado nesta revisão (a partir da Matriz Assistencial):**
- Separação **Modalidades × Serviços × Recursos** (campo `natureza` no `plano_itens`).
- **Categorias profissionais** completas (incl. auxiliar de enfermagem).
- Camada clínica no plano: `grau_complexidade`, `criticidade`, `prioridade`.
- **Requisitos assistenciais** estruturados (multi-select: Alzheimer, Parkinson, Acamado, GTT, SNE, Traqueostomia, Oxigenoterapia, Mobilização, Transferência, Outros).
- **Frequência personalizada** (`diaria`, `semanal`, `quinzenal`, `mensal`, `a_cada_x_dias` + `intervalo_dias`, `personalizada` + `dias_semana`) e `carga_horaria`/turno `parcial` (8h).

**Pendente:** aprovação final deste modelo revisado. Nada será implementado até sua confirmação.

> Base de referência dos enums: `MATRIZ_ASSISTENCIAL_DOCE_CUIDADO.md`.

---

## 2. Business Rules Engine — BRE (implementado)

> Fonte: `BUSINESS_RULES_ENGINE.md` (Sprint M5, 27/06/2026). Motor central de decisões
> de regras de negócio, já implementado em `apps/web/src/lib/businessRulesEngine/`.

**Sprint M5 — 27/06/2026**

---

### 1. Objetivo

Centralizar **todas as decisões de regras de negócio** do sistema em um único módulo rastreável, auditável e explicável — eliminando regras espalhadas em switches, if-chains e constantes hardcoded nos motores.

---

### 2. Estrutura do Módulo

```
apps/web/src/lib/businessRulesEngine/
 errorCodes.js — Catálogo de erros (BRE001–BRE012, BRW001–BRW003) | ZERO imports
 logger.js — Logger [BusinessRule] centralizado | ZERO imports
 registry.js — Catálogo de regras + funções avaliadoras puras | ZERO imports
 evaluator.js — Motor de avaliação (avaliarRegra, avaliarLista, simularRegra, explicarRegra)
 resolver.js — Cache + PocketBase + fallback local
 index.js — Singleton `bre` + re-exports
 migration_seed.js — Seed para coleção `regras_negocio` no PocketBase
```

#### Grafo de dependências (leaf-first)

```
errorCodes ← 0 imports
logger ← 0 imports
registry ← 0 imports
evaluator ← registry + errorCodes + logger
resolver ← registry + logger + PocketBase (lazy)
index ← evaluator + resolver + logger
```

Zero dependências circulares — padrão idêntico ao EscalaEngine e OSE.

---

### 3. API do Singleton

```js
import { bre } from '@/lib/businessRulesEngine';

// Avaliação (síncrono)
const resultado = bre.avaliar('BR-011', contexto, 'EscalaEngine');
// → { permitido: boolean, regra, motivo, prioridade, observacoes }

// Lista de regras
bre.avaliarLista(['BR-011', 'BR-012'], contexto, 'EscalaEngine');

// Por categoria
bre.avaliarCategoria('escala.turno', contexto, 'EscalaEngine');

// Simulação (sem logging operacional)
bre.simular('BR-006', { diff_dias: 400 });

// Explainability
const exp = bre.explicar('BR-011', contexto);
// → { regra, nome, descricao, categoria, decisao: 'PERMITIDO'|'BLOQUEADO', motivo, contexto }

// Listagem
bre.listar; // todas as regras ativas, ordenadas por prioridade

// Cache
await bre.inicializar; // carrega do banco (opcional — fallback automático)
bre.invalidarCache; // força reload
bre.status; // { cacheValido, totalRegras, origemAtual, pbDisponivel }
```

#### Estrutura de retorno padrão

```ts
interface BREResult {
 permitido: boolean;
 regra: string; // código BR-NNN ou BR-NNN+BR-MMM
 motivo: string|null; // explicação da decisão
 prioridade: number|null;
 observacoes: BREObservacao[];
}

interface BREObservacao {
 codigo: string; // BRWxxx
 mensagem: string;
}
```

---

### 4. Catálogo de Regras — Sprint M5

| Código | Nome | Categoria | Prioridade | Motor |
|---|---|---|---|---|
| BR-002 | Duração de turno: 0 a 24 horas | escala.turno | 10 | EscalaEngine |
| BR-004 | Tipos de repetição aceitos | escala.tipo | 10 | EscalaEngine |
| BR-006 | Período máximo: 366 dias | escala.geracao | 5 | EscalaEngine |
| BR-007 | Modos diurno aceitos | escala.modo | 10 | EscalaEngine |
| BR-008 | Modos noturno aceitos | escala.modo | 10 | EscalaEngine |
| BR-009 | Rotativo exige cuidadoras | escala.rotativo | 8 | EscalaEngine |
| BR-011 | Exceções suspensivas de paciente | paciente.excecao | 1 | EscalaEngine |
| BR-012 | Status inativo bloqueia geração | paciente.status | 2 | EscalaEngine |
| BR-014 | Tipos 24x24: cobertura integral | escala.24x24 | 5 | EscalaEngine |
| BR-019 | Turno integral → slot diurno | escala.turno | 5 | EscalaEngine |
| BR-024 | Fórmula custo: base + encargos | financeiro.custo | 10 | EscalaShared |
| BR-026 | Cobrança mensal: valor / dias | financeiro.cobranca | 10 | EscalaShared |
| BR-027 | Cobrança quinzenal: (valor×2)/dias | financeiro.cobranca | 10 | EscalaShared |
| BR-028 | Cobrança semanal: valor / 7 | financeiro.cobranca | 10 | EscalaShared |
| BR-029 | Cobrança por plantão (24x24) | financeiro.cobranca | 10 | EscalaShared |
| BR-030 | Cobrança por hora | financeiro.cobranca | 10 | EscalaShared |
| BR-033 | 12h por turno — padrão Home Care | escala.turno | 20 | EscalaShared |
| BR-034 | Cobertura: cobertos === esperados | cobertura | 5 | EscalaShared |
| BR-036 | Modalidade fim_de_semana | plano.modalidade | 5 | UseGerarEscala |
| BR-037 | Modalidade cobertura/avulso | plano.modalidade | 5 | UseGerarEscala |
| BR-039 | Frequência diária | plano.frequencia | 10 | UseGerarEscala |
| BR-041 | Frequência semanal | plano.frequencia | 10 | UseGerarEscala |
| BR-042 | Frequência quinzenal | plano.frequencia | 10 | UseGerarEscala |
| BR-043 | Frequência mensal | plano.frequencia | 10 | UseGerarEscala |
| BR-044 | Frequência a_cada_x_dias | plano.frequencia | 10 | UseGerarEscala |
| BR-045 | Plano exige status vigente | plano.status | 3 | UseGerarEscala |
| BR-049 | Fallback estado paciente: ativo | estado.paciente | 1 | OSE |
| BR-053 | Estado crítico bloqueia tudo | estado.critico | 1 | OSE |
| BR-055 | Transições de workflow documental | documento.workflow | 5 | DocumentEngine |
| BR-058 | Estados terminais do documento | documento.workflow | 1 | DocumentEngine |
| BR-059 | Status inicial: "gerado" | documento.criacao | 5 | DocumentEngine |

**Total Sprint M5: 31 regras catalogadas**

---

### 5. Integração nos Motores

#### EscalaEngine — `validator.js`

```js
import { bre } from '@/lib/businessRulesEngine';

// verificarExcecaoPaciente — BR-011
const brExcecao = bre.avaliar('BR-011', { excecao_ativa, excecao_tipo, excecao_motivo }, 'EscalaEngine');

// BR-012
const brStatus = bre.avaliar('BR-012', { status: paciente.status }, 'EscalaEngine');

// validarPeriodoGeracao — BR-006
const brPeriodo = bre.avaliar('BR-006', { diff_dias: diffDias }, 'EscalaEngine');
```

#### OSE — `validator.js`

```js
import { bre } from '@/lib/businessRulesEngine';

// podeGerarEscala — BR-049 (fallback de estado)
const brFallback = bre.avaliar('BR-049', { estado_operacional: paciente?.estado_operacional }, 'OSE');
const codigoEstado = brFallback.estado_resolvido || paciente?.estado_operacional || 'ativo';
```

#### DocumentEngine — `documentEngine.js`

```js
import { bre } from '@/lib/businessRulesEngine';

// mudancaEstado — BR-058 + BR-055
const brTerminal = bre.avaliar('BR-058', { estado_atual: docAtual.status }, 'DocumentEngine');
const brTransicao = bre.avaliar('BR-055', { estado_atual: docAtual.status, novo_estado: novoEstado }, 'DocumentEngine');
```

---

### 6. Princípios de Design

#### Fail-open interno
Erros internos do BRE (bugs na função `avaliar`) **nunca bloqueiam a operação**. O evaluator captura a exceção e retorna `resultadoPermitido` com um aviso BRW001. O motor continua operando normalmente.

#### Fallback síncrono
O BRE funciona sem `await inicializar`. Se o cache estiver frio, usa o registry local diretamente (`buscarRegra` → síncrono). Nenhuma operação fica pendurada esperando o banco.

#### Explainability
Todo bloqueio pode ser explicado com `bre.explicar(codigo, contexto)`, que retorna: nome da regra, descrição, categoria, versão, contexto recebido, decisão e motivo em linguagem natural.

#### Imutabilidade
Todos os resultados são `Object.freeze`. Nenhum motor pode mutar um resultado do BRE.

---

### 7. PocketBase — Coleção `regras_negocio`

#### Schema

| Campo | Tipo | Descrição |
|---|---|---|
| codigo | text (único) | BR-NNN |
| nome | text | Nome legível |
| descricao | text | Explicação da regra |
| categoria | text | Grupo funcional |
| prioridade | number | 1 = máxima |
| ativo | bool | Se false, ignorada |
| versao | number | Versão do contrato |
| motor | text | Motor que usa |
| sprint | text | Sprint de criação |

#### Seed

```js
import { seedRegrasPocketBase } from '@/lib/businessRulesEngine/migration_seed';
await seedRegrasPocketBase;
// → { criadas: N, atualizadas: M, erros: 0 }
```

---

### 8. Como Adicionar uma Nova Regra

1. Adicionar entrada em `registry.js` com código BR-NNN, metadados e função `avaliar(ctx)`
2. Adicionar seed em `migration_seed.js` (SEEDS array)
3. Integrar no motor com `bre.avaliar('BR-NNN', contexto, 'NomeMotor')`
4. Registrar em `BUSINESS_RULES_AUDIT.md`
5. Atualizar CHANGELOG.md

---

### 9. Formato de Log

```
[BusinessRule] | BR-011 | motor=EscalaEngine | tempo=0ms | resultado=BLOQUEADO | motivo=Paciente com exceção ativa: hospitalizacao | 2026-06-27T...
[BusinessRule] | EXPLAIN | BR-011 | contexto=... | decisao=BLOQUEADO | motivo=...
[BusinessRule] | AVISO | Regra 'BR-999' não encontrada no registry local. | {"motor":"EscalaEngine"} |...
[BusinessRule] | CACHE_MISS | Recarregando regras do banco...
[BusinessRule] | CACHE_HIT | Cache válido — 31 regras em memória.
```

---

## 3. Domain Event Architecture (implementado)

> Fonte: `DOMAIN_EVENTS.md` (Sprint M4, 27/06/2026). Barramento de eventos de domínio
> em memória, já implementado em `apps/web/src/lib/domainEvents/`.

**Sprint M4 — 27/06/2026**
**Status:** ✅ Implementado e integrado

---

### 1. Visão Geral

O módulo `domainEvents` implementa um barramento de eventos de domínio em memória para o SalutisCareOS. Ele permite que os motores (EscalaEngine, DocumentEngine, OperationalStateEngine) publiquem eventos após operações bem-sucedidas, sem que precisem conhecer quem consome esses eventos.

**Filosofia:** O barramento é **observável, não obrigatório**. Os motores funcionam normalmente com zero subscribers registrados — os eventos são fire-and-forget.

---

### 2. Estrutura do Módulo

```
apps/web/src/lib/domainEvents/
├── eventTypes.js — catálogo de 18 TIPOS_EVENTO (zero imports — leaf node)
├── eventFactory.js — 18 factories de eventos com estrutura padronizada
├── logger.js — logger [DomainEvent] centralizado (zero imports — leaf node)
├── registry.js — EVENT_REGISTRY declarativo (zero imports — leaf node)
├── bus.js — classe DomainEventBus (imports: logger)
└── index.js — re-exports + singleton eventBus
```

**Grafo de dependências** (sem nenhum ciclo):

```
eventTypes ← zero imports
logger ← zero imports
registry ← zero imports
eventFactory ← eventTypes
bus ← logger
index ← eventFactory + eventTypes + registry + bus
```

---

### 3. Estrutura Padrão de Eventos

Todos os eventos têm a mesma estrutura:

```js
{
 id: string, // UUID ou timestamp+random (gerado automaticamente)
 tipo: string, // um dos TIPOS_EVENTO (ex: 'EscalaGerada')
 timestamp: string, // ISO 8601 UTC
 origem: string, // nome do motor/componente publicador
 entidade: {
 tipo: string, // 'paciente' | 'contrato' | 'documento' | 'atendimento' |...
 id: string, // ID do registro principal afetado
 },
 payload: object, // dados específicos do evento (imutável)
 versao: number, // versão do contrato do evento (1 para todos em M4)
 metadata: {
 correlationId: null, // extensão futura: rastreabilidade cross-request
 causedBy: null, // extensão futura: ID do evento causador
 },
}
```

**Imutabilidade:** todos os eventos são `Object.freeze` após criação. Nunca mutáveis.

---

### 4. Catálogo de Eventos (18 Tipos)

#### 4.1 Eventos Integrados em M4

| Tipo | Publicador | Status |
|---|---|---|
| `PacienteEstadoAlterado` | `workflowExecutor` (ALTA/OBITO/SUSPENSAO/CANCELAMENTO) | ✅ Integrado |
| `EscalaGerada` | `useGerarEscala` (3 funções) | ✅ Integrado |
| `DocumentoGerado` | `DocumentEngine.generate` | ✅ Integrado |

#### 4.2 Eventos Definidos (Sprint M5)

| Tipo | Publicador Planejado |
|---|---|
| `PacienteCriado` | PacienteFormModal |
| `PacienteAtualizado` | PacienteFormModal |
| `ContratoCriado` | ContratoFormModal |
| `ContratoAtualizado` | ContratoFormModal |
| `ContratoEncerrado` | OperationalStateEngine |
| `EscalaCancelada` | EscalaEngine |
| `EscalaAlterada` | EscalaEngine |
| `DocumentoAprovado` | DocumentEngine (workflow) |
| `DocumentoCancelado` | DocumentEngine (workflow) |
| `AtendimentoCriado` | EscalaEngine |
| `AtendimentoFinalizado` | EscalaPage |
| `PagamentoCriado` | MotorFinanceiro |
| `PagamentoEfetuado` | MotorFinanceiro |
| `RecebimentoCriado` | MotorFinanceiro |
| `RecebimentoEfetuado` | MotorFinanceiro |

---

### 5. API Pública

#### 5.1 DomainEventBus

```js
import { eventBus } from '@/lib/domainEvents';

// Publicar (fire-and-forget — NUNCA use await)
eventBus.publish(escalaGerada({ pacienteId, gerados, periodo, origem }));

// Subscribir (retorna função de cleanup)
const unsub = eventBus.subscribe('EscalaGerada', (evt) => {
 console.log('Gerados:', evt.payload.gerados);
});
unsub; // desregistrar

// Diagnóstico
const stats = eventBus.getStats;
// { EscalaGerada: 1, _total_tipos: 1, _total_handlers: 1 }
```

#### 5.2 Factories de Eventos

```js
import { escalaGerada, documentoGerado, pacienteEstadoAlterado } from '@/lib/domainEvents';

// Criar evento sem publicar (para testes)
const evt = escalaGerada({
 pacienteId: 'abc123',
 periodo: { inicio: '2026-06-01', fim: '2026-06-30' },
 gerados: 15,
 pulados: 0,
 origem: 'gerarEscala',
});
```

#### 5.3 Registry

```js
import { listarEventosIntegrados, resumoRegistry } from '@/lib/domainEvents';

const resumo = resumoRegistry;
// { total: 18, integrados: 3, pendentes: 15 }

const integrados = listarEventosIntegrados;
// [{ tipo: 'PacienteEstadoAlterado', publicadores: [...],... },...]
```

---

### 6. Pontos de Integração Implementados em M4

#### 6.1 OSE — `alterarEstadoPaciente` — **APOSENTADA (C25)**

**Arquivo:** `apps/web/src/lib/operationalStateEngine/validator.js`

> **Esta seção descreve o que a função FAZIA. Ela não faz mais nada disso.**
>
> Desde o CICLO 25 `alterarEstadoPaciente` sempre RECUSA (`resultadoBloqueado('OSE001')`): não escreve `estado_operacional`, não invalida cache e não publica `PacienteEstadoAlterado`. Ela é preservada, em vez de apagada, como guarda: qualquer chamada futura falha alto, com a decisão explicada, em vez de reintroduzir em silêncio um segundo modelo de estado.
>
> A porta oficial de mudança de estado do paciente é `workflowEngine/workflowExecutor.js::_transicaoEstadoPaciente`, que escreve `pacientes.status`, é idempotente, arbitra concorrência por índice único (migration 262) e grava auditoria.

Fluxo histórico da função:

```js
import { alterarEstadoPaciente } from '@/lib/operationalStateEngine';

const resultado = await alterarEstadoPaciente(
 pacienteId, // ID do paciente
 'hospitalizado', // novo estado (deve existir no catálogo)
 'Internação programada', // motivo (opcional)
 operadorId // ID do usuário (opcional)
);

if (!resultado.permitido) {
 console.error(resultado.motivo);
}
// O evento PacienteEstadoAlterado é publicado automaticamente se bem-sucedido.
```

**Fluxo interno:**
1. Valida que `novoEstado` existe no catálogo `estados_pacientes`
2. Carrega estado anterior do paciente
3. Não faz nada se estado não mudou (retorna aviso)
4. Atualiza banco (`pacientes.estado_operacional = novoEstado`)
5. Invalida cache do OSE
6. Publica `PacienteEstadoAlterado` (fire-and-forget)

#### 6.2 EscalaEngine — `escalaGerada`

**Arquivo:** `apps/web/src/hooks/useGerarEscala.js`

Publicado após cada geração bem-sucedida (`gerados > 0`) nas 3 funções:

```js
// Publicado em: gerarEscala, gerarEscalaPorAlocacoes, gerarEscalaPorPlano
if (gerados > 0) {
 eventBus.publish(escalaGerada({
 pacienteId,
 periodo: { inicio: startDate, fim: endDate },
 gerados,
 pulados,
 origem: 'gerarEscala', // identifica qual função gerou
 }));
}
```

#### 6.3 DocumentEngine — `documentoGerado`

**Arquivo:**

Publicado após criação bem-sucedida do documento:

```js
// Após doc = await pb.collection('documentos_gerados').create(...)
eventBus.publish(documentoGerado({
 documentoId: doc.id,
 pacienteId: pacienteId || null,
 contratoId: contratoId || null,
 templateId,
 titulo: tituloFinal,
 versaoTemplate,
}));
```

---

### 7. Retrocompatibilidade

O barramento é **transparente** para o sistema existente:

- Zero subscribers registrados → `publish` executa normalmente, sem handlers.
- Erro em um handler → não afeta outros handlers, não afeta o motor publicador.
- `publish` é síncrono na inicialização, os handlers rodam em microtasks separadas.
- Motores não precisam conhecer o bus para funcionar — integração é opcional.

---

### 8. Logger

**Formato dos logs:**

```
[DomainEvent] | PUBLISH | EscalaGerada | origem=EscalaEngine | entidade=paciente:abc123 | id=<uuid> | 2026-06-27T10:00:00.000Z | payload={"pacienteId":"abc123",...}
[DomainEvent] | DISPATCH | EscalaGerada | handlers=2 | id=<uuid> |...
[DomainEvent] | SUBSCRIBE | tipo=EscalaGerada | handler=onEscalaGerada |...
[DomainEvent] | ERRO | tipo=EscalaGerada | erro=... | eventId=<uuid> |...
```

---

### 9. Stubs de Extensão (Sprint M6)

O `DomainEventBus` já possui stubs para funcionalidades futuras:

| Método | Status | Sprint |
|---|---|---|
| `replay(tipo, fromTimestamp)` | Stub | M6 |
| `getDeadLetters` | Stub | M6 |
| `retry(eventId)` | Stub | M6 |
| `enablePersistence(true)` | Stub | M6 |
| `use(middleware)` | Funcional | M4 |

---

### 10. Diagrama de Fluxo

```
Motor (EscalaEngine) DomainEventBus Consumidores (futuro)
 │ │ │
 │ publish(escalaGerada(…)) │ │
 │─────────────────────────────►│ │
 │ retorno imediato │ handler1(event) │
 │◄─────────────────────────────│─────────────────────────────►│
 │ (continua execução) │ handler2(event) │
 │ │─────────────────────────────►│
 │ │ erros capturados/logados │
 │ │ (não propagados ao Motor) │
```

---

### 11. Pontos de Atenção

1. **Não use `await` com `eventBus.publish`** — é fire-and-forget por design.
2. **O gate síncrono do OSE no documentEngine.js é mantido** — eventos não substituem validações síncronas de segurança.
3. **Handlers devem ser rápidos** — operações lentas em handlers podem acumular microtasks.
4. **Em hot-reload do Vite** — o singleton pode ser recriado. Subscribers registrados em `useEffect` são limpos automaticamente se o cleanup é implementado corretamente.
5. **Correlação de eventos** — `metadata.correlationId` é `null` em M4. Será preenchido em M6 para rastreabilidade cross-request.

---

### 12. Como Adicionar um Novo Evento

1. Adicionar a constante em `eventTypes.js` (`TIPOS_EVENTO.MINHA_ENTIDADE_ACAO`)
2. Criar a factory em `eventFactory.js` usando `_criarEvento`
3. Registrar em `registry.js` com publicadores e consumidores
4. Exportar em `index.js`
5. Chamar `eventBus.publish(minhaEntidadeAcao({...}))` no motor responsável
6. Atualizar `registry.js` marcando `integrado: true`

---

## 4. OperationalStateEngine — OSE (implementado)

> Fonte: `OPERATIONAL_STATE_ENGINE.md` (Sprint M3, 27/06/2026). Camada de decisão que
> determina se uma operação crítica pode ou não ser executada, já implementada e
> operacional.

**Sprint M3 — 27/06/2026**
**Status:** Implementado e operacional

---

### 1. Visão Geral

O Motor de Estado Operacional (OperationalStateEngine — OSE) é a camada de decisão que determina se uma operação crítica pode ou não ser executada, independente do módulo que a solicita.

**Separação de responsabilidades:**

```
EscalaValidator
↓ Valida a configuração (turnos, tipos, regras, vigência).

OperationalStateEngine
↓ Valida a situação operacional (estado do paciente, contrato, plano).

EscalaEngine / DocumentEngine / MotorFinanceiro
↓ Executa a operação — somente após ambos aprovarem.
```

Nenhum motor mistura essas responsabilidades.

**Princípios:**
- Nunca lança exceções para erros de negócio
- Sempre retorna `{ permitido: boolean, codigo: string|null, motivo: string|null, avisos: [] }`
- Independente de interface — funciona de qualquer módulo
- **Nenhuma regra hardcoded** — toda decisão vem dos campos `permite_*` dos catálogos no banco

---

### 2. Arquitetura — Módulos

```
apps/web/src/lib/operationalStateEngine/
├── errorCodes.js ← Catálogo OSE001-OSE014 + OAW001-OAW002 + helpers (ZERO imports)
├── logger.js ← logOperacao/logErro/logAviso/logInfo (ZERO imports)
├── events.js ← Modelos de Eventos de Domínio (ZERO imports)
├── rules.js ← avaliarPermissao pura, ESTADO_PADRAO, codigoOSEPorEstado (ZERO imports)
├── resolver.js ← Cache + DB lookup dos catálogos → rules.js + logger.js
├── validator.js ← API pública: podeGerarEscala, podeFaturar, podePagar, podeEncerrarContrato, alterarEstadoAtendimento → resolver + rules + errorCodes + logger
└── index.js ← Re-exports + singleton OperationalStateEngine
```

**Grafo de dependências (sem circulares):**
```
errorCodes ← zero imports
logger ← zero imports
events ← zero imports
rules ← zero imports
resolver → rules, logger, pocketbaseClient
validator → resolver, rules, errorCodes, logger
index → todos os módulos (root)
```

---

### 3. Catálogos de Estado

Todos os estados são parametrizáveis — armazenados no PocketBase, sem hardcode.

#### 3.1 Estados do Paciente (`estados_paciente`)

> **C23/C26 — leia esta tabela como CATÁLOGO, não como comportamento vigente.** Ela transcreve fielmente o seed da migration 025, mas nenhuma dessas flags governa o produto hoje: o campo que as seleciona (`pacientes.estado_operacional`) está congelado e vazio, então tudo resolve `ativo`. A coluna **Documentos** ficou sem leitor nenhum no C26 (PD-03 removeu `podeGerarDocumento`); **Faturamento** e **Pagamentos** nunca tiveram call site; **Gerar Escala** nem chega a ser lida: `podeGerarEscala` está apenas importado em `hooks/useGerarEscala.js:17` e nunca é invocado. A barreira viva de escala é a BR-012, sobre `pacientes.status`.

| Código | Nome | Gerar Escala | Documentos | Faturamento | Pagamentos | Alertas |
|---|---|---|---|---|---|---|
| `ativo` | Ativo | ✅ | ✅ | ✅ | ✅ | ✅ |
| `suspenso` | Suspenso | ❌ | ✅ | ❌ | ✅ | ✅ |
| `hospitalizado` | Hospitalizado | ❌ | ✅ | ❌ | ✅ | ✅ |
| `em_observacao` | Em Observação | ✅ | ✅ | ✅ | ✅ | ✅ |
| `alta_temporaria` | Alta Temporária | ❌ | ✅ | ❌ | ✅ | ✅ |
| `viagem` | Em Viagem | ❌ | ✅ | ❌ | ✅ | ✅ |
| `familia_assumiu` | Família Assumiu | ❌ | ✅ | ❌ | ✅ | ❌ |
| `encerrado` | Encerrado | ❌ | ❌ | ❌ | ❌ | ❌ |
| `obito` | Óbito | ❌ | ❌ | ❌ | ❌ | ❌ |

#### 3.2 Estados do Contrato (`estados_contrato`)

| Código | Nome | Faturamento | Novos Atendimentos | Alterações | Consulta |
|---|---|---|---|---|---|
| `ativo` | Ativo | ✅ | ✅ | ✅ | ✅ |
| `suspenso` | Suspenso | ❌ | ❌ | ❌ | ✅ |
| `em_renovacao` | Em Renovação | ✅ | ❌ | ❌ | ✅ |
| `encerrado` | Encerrado | ❌ | ❌ | ❌ | ✅ |
| `cancelado` | Cancelado | ❌ | ❌ | ❌ | ✅ |

#### 3.3 Estados do Plano Assistencial (`estados_plano_assistencial`)

| Código | Nome | Gerar Escala | Alterações | Consulta |
|---|---|---|---|---|
| `vigente` | Vigente | ✅ | ✅ | ✅ |
| `em_revisao` | Em Revisão | ❌ | ✅ | ✅ |
| `suspenso` | Suspenso | ❌ | ❌ | ✅ |
| `expirado` | Expirado | ❌ | ❌ | ✅ |

#### 3.4 Estados da Escala (`estados_escala`)

| Código | Nome | Modificação | Geração Automática | Cancelamento |
|---|---|---|---|---|
| `normal` | Normal | ✅ | ✅ | ✅ |
| `suspensa` | Suspensa | ❌ | ❌ | ✅ |
| `parcial` | Parcial | ✅ | ✅ | ✅ |
| `cobertura` | Cobertura | ✅ | ❌ | ✅ |
| `excecao` | Exceção | ✅ | ❌ | ✅ |
| `extra` | Extra | ✅ | ❌ | ✅ |

#### 3.5 Estados do Atendimento (`estados_atendimento`)

> **C19/C26 — `Gera Cobrança` é metadado, não gatilho.** A coluna transcreve o seed da migration 025 corretamente, mas `gera_cobranca` não tem NENHUM leitor de decisão em todo o produto. Finalizar um atendimento não gera cobrança (PD-04): a receita nasce da cadeia Competência → Apuração → Snapshot → Conferência → Fechamento → Geração → Recebimento, e a elegibilidade lá só exclui `estado === 'cancelado'`.

| Código | Nome | Edição | Cancelamento | Gera Cobrança |
|---|---|---|---|---|
| `previsto` | Previsto | ✅ | ✅ | ❌ |
| `confirmado` | Confirmado | ✅ | ✅ | ❌ |
| `em_andamento` | Em andamento | ❌ | ❌ | ❌ |
| `finalizado` | Finalizado | ❌ | ❌ | ✅ |
| `cancelado` | Cancelado | ❌ | ❌ | ❌ |
| `glosado` | Glosado | ✅ | ❌ | ❌ |

---

### 4. API Pública — Funções

Todas as funções retornam `Promise<{ permitido, codigo, motivo, avisos }>`.
Nunca lançam exceção para regras de negócio.

#### `resolverEstado(entidade, tipoEntidade)`
Retorna o registro de estado do catálogo para uma entidade.

```js
const estado = await resolverEstado(paciente, 'paciente');
// { codigo: 'hospitalizado', nome: 'Hospitalizado', permite_gerar_escala: false,... }
```

#### `validarOperacao(operacao, entidade, tipoEntidade)`
Ponto de entrada genérico — despacha para a função especializada.

```js
const resultado = await validarOperacao('gerar_escala', paciente, 'paciente');
// { permitido: false, codigo: 'OSE002', motivo: 'Hospitalizado:...', avisos: [] }
```

#### `podeGerarEscala(paciente)`
~~Gate obrigatório em useGerarEscala.js (3 funções de geração).~~ **Medido no C26: não roda.** `useGerarEscala.js` apenas importa a função (linha 17) e nunca a invoca. Ver `GAP-OSE-013`.

#### `podeGerarDocumento(paciente)` — **REMOVIDA (C26, PD-03)**
A função saiu do motor. Não há substituto: nenhum estado do paciente restringe a emissão de documento. (`DocumentEngine` também não existe mais — a geração real passa por `documentos-sdp/geracao-consumidor` e `documentos-premium/emissao`.)

#### `podeFaturar(entidade, tipoEntidade)`
Suporta checagem por `'paciente'` ou `'contrato'`.

#### `podePagar(paciente)`
Verifica se o campo `permite_pagamentos` está ativo.

#### `podeEncerrarContrato(contrato)`
Verifica se o contrato permite alterações de estado.

---

### 5. Fluxo de Decisão

```
podeGerarEscala(paciente)
 │
 ├─ resolverEstadoPaciente(paciente.estado_operacional || 'ativo')
 │ ↓ busca no cache → DB → fallback ESTADO_PADRAO
 │
 ├─ avaliarPermissao(estadoRecord, 'gerar_escala')
 │ ↓ lê estadoRecord.permite_gerar_escala
 │ ↓ false → { permitido: false, motivo: 'Hospitalizado:...' }
 │ ↓ true → { permitido: true, motivo: null }
 │
 ├─ logOperacao({ operacao, entidade, estado, resultado, motivo })
 │
 └─ retorna { permitido, codigo, motivo, avisos }
```

**Fluxo completo de geração de escala (Sprint M3):**

```
useGerarEscala.gerarEscala(pacienteId, start, end)
 │
 ├─ validarPeriodoGeracao(start, end) ← EscalaValidator (M2)
 │ ↓ !valido → return { erro }
 │
 ├─ pb.getOne('pacientes', pacienteId)
 │
 ├─ podeGerarEscala(paciente) ← OperationalStateEngine (M3) ← NOVO
 │ ↓ !permitido → return { erro: motivo }
 │
 ├─ getByPaciente(pacienteId) ← escalas_padrao
 ├─ pb.getList('cuidadoras', ativo)
 │
 ├─ validarPacienteParaGeracao(...) ← EscalaValidator (M2)
 │ ↓ !valido → return { erro }
 │
 └─ getGradeDoPacienteAsync → [loop → criar atendimentos]
```

---

### 6. Eventos de Domínio

Definidos em `events.js` — apenas modelos de dados, sem mensageria.

```js
import { pacienteEstadoAlterado, TIPOS_EVENTO } from '@/lib/operationalStateEngine';

// Criar evento (não publica — apenas instancia o modelo)
const evento = pacienteEstadoAlterado({
 pacienteId: '123',
 estadoAnterior: 'ativo',
 estadoNovo: 'hospitalizado',
 motivo: 'Internação registrada em 27/06/2026.',
 operadorId: auth.user?.id,
});

// Futuramente: await eventBus.publish(evento);
// Evento: { tipo: 'PacienteEstadoAlterado', payload: {...}, ocorridoEm: '...', versao: 1 }
```

**Eventos disponíveis:**
- `PacienteEstadoAlterado`
- `ContratoEstadoAlterado`
- `PlanoEstadoAlterado`
- `EscalaEstadoAlterado`
- `AtendimentoEstadoAlterado`

---

### 7. Integração por Módulo

| Módulo | Função OSE | Momento |
|---|---|---|
| `useGerarEscala.gerarEscala` | `podeGerarEscala(paciente)` | Após carregar paciente, antes de carregar escala |
| `useGerarEscala.gerarEscalaPorAlocacoes` | `podeGerarEscala(paciente)` | Após carregar paciente, antes do EscalaValidator |
| `useGerarEscala.gerarEscalaPorPlano` | `podeGerarEscala(pacienteCheck)` | Após carregar paciente, antes do EscalaValidator |
| ~~`DocumentEngine.generate`~~ | ~~`podeGerarDocumento(paciente)`~~ | **REMOVIDO (C26, PD-03)** — a função e o `DocumentEngine` não existem mais |
| ~~Motor Financeiro (Sprint M4)~~ | ~~`podeFaturar(entidade, tipo)`~~ | **NUNCA INTEGRADO** — medido no C23/C26: zero call sites. Isto era plano, não implementação |
| ~~Motor de Pagamentos (Sprint M4)~~ | ~~`podePagar(paciente)`~~ | **NUNCA INTEGRADO** — idem, zero call sites |

---

### 8. Logger

Formato padronizado de todos os logs do OSE:

```
[OperationalState] | podeGerarEscala | entidade=abc123 | estado=hospitalizado | resultado=BLOQUEADO | motivo=Hospitalizado: Paciente em internação hospitalar — geração de escala suspensa. | 2026-06-27T10:30:00.000Z
```

**Níveis:**
- `logOperacao` → `console.info` (permitido) / `console.warn` (bloqueado)
- `logErro` → `console.error` — falha técnica (não de negócio)
- `logAviso` → `console.warn` — anomalia não-bloqueante
- `logInfo` → `console.info` — operações normais
- `logDebug` → `console.debug` — omitido em produção

---

### 9. Catálogo de Códigos

#### Erros bloqueantes (OSE)

| Código | Título | Contexto |
|---|---|---|
| OSE001 | Operação não permitida | Estado genérico não-permissivo |
| OSE002 | Paciente hospitalizado | Escala e faturamento suspensos |
| OSE003 | Atendimento suspenso | Suspenso, férias, afastamento |
| OSE004 | Paciente encerrado/óbito | Todas as operações bloqueadas |
| OSE005 | Contrato suspenso | Faturamento bloqueado |
| OSE006 | Contrato encerrado/cancelado | Alterações bloqueadas |
| OSE007 | Plano Assistencial expirado | Geração automática bloqueada |
| OSE008 | Plano em revisão/suspenso | Geração bloqueada até aprovação |
| OSE009 | Estado não encontrado | Código ausente no catálogo |
| OSE010 | Faturamento bloqueado | Estado proíbe faturamento — **sem emissor**: `podeFaturar` nunca teve call site |
| OSE011 | Documento bloqueado | Estado proíbe geração de documentos — **sem emissor desde o C26**: `podeGerarDocumento` foi removida (PD-03). Código mantido no catálogo para não renumerar a série |
| OSE012 | Paciente em viagem | Operações suspensas |
| OSE013 | Alta temporária | Escala suspensa até retorno |
| OSE014 | Família assumiu | Sem cuidadora externa |

#### Avisos não-bloqueantes (OAW)

| Código | Título | Contexto |
|---|---|---|
| OAW001 | Operação com restrições | Estado tem ressalvas |
| OAW002 | Estado padrão aplicado | Campo estado_operacional vazio |

---

### 10. Retrocompatibilidade

- ~~**Todos os pacientes existentes** têm `estado_operacional = 'ativo'` atribuído pela migration 025.~~ **FALSO, medido no C23/C26.** O backfill da 025 alcançou apenas os registros existentes naquele instante, e o campo foi criado SEM default — todo paciente criado depois nasce com ele vazio. Na base oficial de teste os 5 pacientes têm o campo vazio. Pior: nas bases de desenvolvimento e piloto a coluna **não existe** (67 colunas contra 68 na de teste), porque o passo que a cria na migration 025 está dentro de um `try/catch` que engole a falha — a migration é registrada como aplicada mesmo quando o campo não entra. Ver `GAP-SCHEMA-005`.
- **Fallback seguro:** se `estado_operacional` estiver vazio, o Resolver usa `ESTADO_PADRAO` (ativo) — nenhuma operação é bloqueada por ausência de estado.
- **Contratos:** o campo `status` existente (`ativo/suspenso/encerrado`) é mapeado diretamente para o catálogo `estados_contrato` pelo Resolver — nenhuma alteração no schema de contratos foi necessária.
- **Zero breaking changes** — módulos sem integração OSE continuam funcionando normalmente.

---

### 11. Pontos de Extensão

**Para adicionar um novo estado:**
1. Inserir registro no catálogo via Configurações → Estado Operacional (UI futura) ou diretamente no PocketBase.
2. Definir os campos `permite_*` conforme as regras do novo estado.
3. Chamar `invalidarCacheOSE` para o Resolver carregar o novo estado.
4. Zero alteração de código.

**Para adicionar uma nova operação verificável:**
1. Adicionar campo `permite_nova_operacao` (bool) em todos os registros dos catálogos relevantes.
2. Adicionar função `podeNovaOperacao(entidade)` em `validator.js` seguindo o padrão existente.
3. Exportar de `index.js`.
4. Integrar no módulo destino.

**Para integrar a mensageria de eventos (Sprint ISA):**
1. Os eventos já estão modelados em `events.js`.
2. Criar `eventBus.js` (pub/sub, WebSocket, ou n8n webhook).
3. Chamar `await eventBus.publish(evento)` nos pontos de alteração de estado.
4. Zero alteração nos modelos de evento.

---

### 12. Roadmap Sprint M4

- [x] ~~UI de alteração de estado: formulário para mudar `estado_operacional` do paciente~~ — **CANCELADO (C23/C25).** O campo foi congelado por decisão de PO; o estado do paciente é `pacientes.status`, alterado pelos workflows de ciclo de vida, que já registram motivo e auditoria.
- [ ] Histórico de estados: nova coleção `historico_estados` com os eventos de mudança de estado
- [ ] Motor Financeiro integrado: `podeFaturar` + `podePagar` integrados em `GestaoFinanceiraPage` e hooks financeiros
- [ ] Integrar eventos de domínio com n8n via webhook (notificação de hospitalização, encerramento, etc.)
- [ ] Consulta ao estado do plano em `gerarEscalaPorPlano`: verificar `plano.estado_plano` via OSE antes de gerar

---

## 5. Documentos Operacionais Gerados

Especificações curtas dos documentos/artefatos operacionais gerados pelo sistema —
cada um é um assunto próprio (documento/entidade distinta), por isso preservados
individualmente em `anexos/` em vez de fundidos nesta arquitetura:

| Documento | Artefato |
|---|---|
| [anexos/CHECKIN_CHECKOUT.md](anexos/CHECKIN_CHECKOUT.md) | Registro de Check-in / Check-out do atendimento |
| [anexos/ESCALA_ATENDIMENTO.md](anexos/ESCALA_ATENDIMENTO.md) | Escala de Atendimento |
| [anexos/FICHA_EQUIPAMENTO.md](anexos/FICHA_EQUIPAMENTO.md) | Ficha de Equipamento |
| [anexos/FICHA_INSUMO.md](anexos/FICHA_INSUMO.md) | Ficha de Insumo |
| [anexos/ORDEM_SERVICO.md](anexos/ORDEM_SERVICO.md) | Ordem de Serviço |
