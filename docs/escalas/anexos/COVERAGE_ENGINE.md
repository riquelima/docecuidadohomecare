# Coverage Engine — Motor de Cobertura Inteligente

**Sprint F2 | Status: ✅ Implementado**

---

## Objetivo

Centralizar toda a lógica de cobertura de escalas em um único motor.

Antes da Sprint F2, decisões de cobertura estavam distribuídas em:
- `escalaShared.js` — classificar/calcular cobertura
- `useGerarEscala.js` — verificar conflitos inline (L98–233)
- `EscalaPadraoModal.jsx` — calcular indisponíveis inline
- `EscalaPage.jsx` — KPIs de cobertura inline
- `escalaEngine/validator.js` — stubs de férias/afastamento

O CoverageEngine unifica tudo. **Nenhuma decisão de cobertura deve permanecer fora deste motor.**

---

## Estrutura

```
apps/web/src/lib/coverageEngine/
├── errorCodes.js Leaf — CVE001-CVE099, CVW001-CVW006, resultadoSucesso/Erro
├── logger.js Leaf — logOperacao/Aviso/Erro/Debug, iniciarTimer
├── availability.js Disponibilidade cadastral + dinâmica + conflitos
├── matcher.js Compatibilidade profissional × paciente (score 0-100)
├── ranking.js Ranking por score composto (5 dimensões)
├── validator.js classificarAtendimento, calcularCobertura, calcularMetricas
├── simulator.js Simulações em memória (ausência, inclusão, redistribuição)
├── explainer.js Rastreabilidade completa de decisões
├── resolver.js Orquestrador — buscarDisponiveis + buscarCobertura
├── registry.js Leaf — catálogo de regras e eventos
└── index.js Singleton ce + API pública completa
```

### Grafo de dependências (sem circulares)

```
errorCodes (leaf) ←────────────────────────┐
logger (leaf) ←──────────────────┐ │
availability ←── errorCodes, logger │ │
matcher ←── errorCodes, logger │ │
ranking ←── errorCodes, logger │ │
validator ←── errorCodes, logger │ │
simulator ←── errorCodes, logger │ │
explainer ←── errorCodes │ │
registry (leaf) ←────────────────────│─────┘
resolver ←── todos acima │
index ←── resolver, registry, errorCodes, logger
```

---

## API Pública

```js
import ce from '@/lib/coverageEngine';

// Busca quem pode cobrir um slot
const { dados: disponiveis } = await ce.buscarDisponiveis({ paciente, data, turno, cuidadoras, atendExistentes });

// Busca e rankeia a melhor candidata
const { dados: { melhor, ranking } } = await ce.buscarCobertura({ paciente, data, turno, cuidadoras,... });

// Verificações individuais
ce.validarDisponibilidade({ cuidadora, data, turno, atendExistentes })
ce.validarCompatibilidade({ cuidadora, paciente, turno, vinculos })
ce.validarCargaHoraria({ cuidadora, plantoesPeriodo })
ce.validarConflitos({ cuidadoraId, data, turno, mapaAlocadas })

// Ranking explícito
ce.calcularRanking({ candidatas, paciente, data, turno, contextoCarga, contextoCusto, vinculos })

// Classificação de cobertura
ce.classificarAtendimento({ atendimento, paciente, getGrade })
ce.calcularCobertura({ pacientes, atendimentosLeves, startDate, endDate, getGrade })
ce.calcularMetricas(coberturas) // KPIs agregados

// Simulações (sem gravar no banco)
ce.simularCobertura('ausencia', { cuidadoraId, startDate, endDate, atendimentos, motivo })
ce.simularCobertura('inclusao', { novaCuidadora, slotsAbertos, vinculos })
ce.simularCobertura('redistribuicao', { slotsAbertos, rankeadas })
ce.simularCobertura('equipe', grade)

// Explainability
ce.explicar({ paciente, data, turno, profissional, score, disponibilidade, compatibilidade, ranking, resultado })
ce.explicarCobertura({ paciente, coberturas, startDate, endDate })

// Diagnóstico
ce.status()
```

Todas as funções retornam `{ ok, dados, avisos }` ou `{ ok: false, erro }`. **Nunca lançam exceção.**

---

## Scores e Pesos

### Ranking (score composto)
| Dimensão | Peso |
|-----------------|------|
| Disponibilidade | 30% |
| Compatibilidade | 30% |
| Carga horária | 15% |
| Plantões período | 15% |
| Custo | 10% |

Score mínimo recomendado: **60/100**

Níveis: `excelente` (≥90) | `bom` (≥75) | `adequado` (≥60) | `baixo` (≥40) | `inadequado` (<40)

### Compatibilidade (sub-score)
| Fator | Peso |
|-----------------|------|
| Vínculo ativo | 40% |
| Tipo compatível | 20% |
| Sexo compatível | 15% |
| Especialidade | 15% |
| Sem restrições | 10% |

---

## Regras Centralizadas

| Código | Origem anterior | Função CE |
|-----------|--------------------------------------|----------------------------------|
| COV-001 | `escalaShared.classificarAtendimento`| `validator.classificarAtendimento`|
| COV-002 | `escalaShared.calcularCobertura` | `validator.calcularCobertura` |
| COV-003 | `useGerarEscala.js` inline | `availability.verificarConflitoMapa`|
| COV-004 | `EscalaPadraoModal.jsx` inline | `availability.calcularIndisponivelsPorEscalas`|
| COV-006 | `escalaShared.acharVinculo` | `matcher.avaliarCompatibilidade` |
| COV-007 | `escalaEngine/utils` | `simulator.estimarEquipePorGrade`|
| COV-008 | `escalaEngine/simulator` (parcial) | `simulator.simularAusencia` |
| COV-009 | `EscalaPage.jsx` inline | `validator.calcularMetricas` |
| COV-011 | Stubs em escalaValidator | `availability.verificarDisponibilidade`|
| COV-012 | `useGerarEscala.js` inline | `availability.verificarDisponibilidade`|
| COV-014 | `escalaEngine/validator.js` | `validator.validarSobreposicaoHorarios`|
| COV-016/017| Folga/Ausência | `validator` (filtro de turno) |
| COV-RANKING| Não existia | `ranking.rankearCandidatas` |

---

## Eventos de Domínio

### Publicados
| Evento | Quando |
|--------------------------|-------------------------------|
| `CoberturaSolicitada` | Início de busca de cobertura |
| `CoberturaEncontrada` | Candidata disponível encontrada|
| `CoberturaNaoEncontrada` | Nenhuma candidata disponível |
| `ProfissionalSelecionado`| Melhor candidata rankeada |
| `CoberturaConfirmada` | Cobertura confirmada no PB |

### Consumidos
| Evento | Ação | Sprint |
|--------------------------|-------------------------------|--------|
| `EscalaGerada` | Invalida cache de conflitos | F3 |
| `PacienteEstadoAlterado` | Recalcula disponibilidade | F3 |

Consumidores registrados via `ce.registrarConsumidores()` — lazy import, fail-open.

---

## Códigos de Erro / Aviso

### Erros (CVE)
| Código | Título |
|--------|---------------------------|
| CVE001 | Parâmetro inválido |
| CVE002 | Paciente inválido |
| CVE003 | Profissional inválido |
| CVE004 | Período inválido |
| CVE010 | Profissional indisponível |
| CVE011 | Profissional inativa |
| CVE012 | Conflito de alocação |
| CVE013 | Carga horária excedida |
| CVE014 | Sobreposição de horários |
| CVE020 | Sem vínculo ativo |
| CVE021 | Tipo incompatível |
| CVE030 | Paciente bloqueado (OSE) |
| CVE090 | Catálogo indisponível |
| CVE099 | Erro interno |

### Avisos (CVW)
| Código | Título |
|--------|-------------------------------|
| CVW001 | Disponibilidade parcial |
| CVW002 | Sem vínculo formal |
| CVW003 | Sem compatibilidade completa |
| CVW004 | Férias não verificadas (stub) |
| CVW005 | Afastamento não verificado (stub)|
| CVW006 | Carga horária não configurada |

---

## Integração Pendente (Sprint F3)

| Item | Localização | Status |
|------|-------------|--------|
| Migrar `escalaShared.classificarAtendimento` para CE | `escalaShared.js:274` | Pendente |
| Migrar `escalaShared.calcularCobertura` para CE | `escalaShared.js:328` | Pendente |
| Migrar conflito inline para CE | `useGerarEscala.js:98-233` | Pendente |
| Migrar indisponíveis para CE | `EscalaPadraoModal.jsx:183` | Pendente |
| Migrar KPIs inline para CE | `EscalaPage.jsx:508` | Pendente |
| Coleções férias/afastamento no PB | Não existe ainda | F3+ |
| Disponibilidade dinâmica real | Campo estático hoje | F3+ |

---

## Princípios de Arquitetura

1. **Fail-open**: toda função pública retorna `resultadoSucesso/Erro`, nunca lança
2. **Leaf node puro**: `errorCodes.js`, `logger.js`, `registry.js` — zero imports
3. **Dependency injection**: `ranking.js` recebe `avaliarCompatib` como parâmetro para evitar circular
4. **Lazy imports**: integração com `DomainEventBus` e outros motores via `await import()` no runtime
5. **Zero acoplamento direto**: nenhum import direto de EscalaEngine, OSE, BRE, FinancialEngine

---

*Sprint F2 — Coverage Engine | 2026-06-27*
