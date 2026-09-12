# Arquitetura — Geração de Escala a partir do Plano Assistencial

> Define **exatamente** como cada `plano_item` é interpretado pela Escala. "PA-3" é o nome
> interno desta arquitetura, usado também em comentários do código.
>
> **O que já existe:** a geração de plantões a partir do plano vigente
> (`escalaEngine/generator.js::gerarPayloadsAtendimentoPorPlano`,
> `useGerarEscala.js::gerarEscalaPorPlano`, workflow `GERACAO_ESCALA_PLANO`, acionada em
> `GerarEscalaModal.jsx`). Os incrementos das seções 8 e 9 ainda não existem.

---

## 1. Princípio do gerador

O gerador do PA-3 lê a **versão VIGENTE** do plano (a que cobre a data a gerar), percorre os
`plano_itens` e despacha pelo campo **`natureza`**:

| Natureza | O gerador produz | Recorrência |
|---|---|---|
| `modalidade_assistencial` | **Plantões** (atendimentos por turno/dia) | contínua (por dia) |
| `servico_assistencial` | **Eventos/Visitas** (sessões pontuais) | conforme `frequencia` |
| `recurso_material` | **Nada operacional** | — (só financeiro/logística) |

Regras invariáveis: o gerador **cria slots/expectativas**, **não escolhe profissionais**
(alocação = coordenação/IA futura); é **idempotente** (não duplica datas já geradas); e
**não regenera o passado** (ao trocar de versão, só o futuro é afetado).

---

## 2. Modalidades Assistenciais → geram ESCALA (plantões)

Cada item gera atendimentos por turno. `frequencia`/`dias_semana` definem **quais dias**;
`carga_horaria` define a duração; `quantidade_profissionais` quantos por turno.

| Modalidade | Gera | Turnos/dia | Periodicidade | Observação |
|---|---|---|---|---|
| **24h** | escala | **2** (diurno + noturno) | diária | explode em 2 plantões 12x36 (ou 1 plantonista, se configurado) |
| **12h diurno** | escala | 1 (diurno) | diária/dias | turno ~07–19 |
| **12h noturno** | escala | 1 (noturno) | diária/dias | turno ~19–07 |
| **8h** | escala | 1 (**parcial**) | diária/dias | exige turno `parcial` + `carga_horaria=8` |
| **Fim de semana** | escala | 1–2 | semanal (sáb/dom) | só sábados e domingos |
| **Cobertura** | escala (pontual) | 1 | por evento (datas) | plantão de substituição em datas específicas (`substituicao`) |
| **Avulso** | escala (pontual) | 1 | por evento | plantão isolado, sem recorrência |

- **Impacto na agenda:** ocupam blocos de turno no Calendário/Lista/Semana (como hoje).
- **Impacto no financeiro:** cada plantão snapshota **faturamento (cliente)** e **custo (profissional, via alocação)** → alimenta competências/lotes (fundação financeira já existente).

---

## 3. Serviços Assistenciais → geram EVENTOS (visitas/sessões)

Não ocupam turno integral. Geram **eventos** nas datas ditadas pela `frequencia`.

| Serviço | Gera | Periodicidade típica | Perfil | Duração |
|---|---|---|---|---|
| **Supervisão de enfermagem** | evento | mensal · a_cada_x_dias (ex.: 21) | enfermeiro | curta |
| **Fisioterapia** | evento | semanal/personalizada (dias) | fisioterapeuta | sessão (~1h) |
| **Nutrição** | evento | mensal/quinzenal | nutricionista | consulta |
| **Fonoaudiologia** | evento | semanal/personalizada | fonoaudiólogo | sessão |
| **Psicologia** | evento | semanal/quinzenal | (psicólogo) | sessão |
| **Terapia ocupacional** | evento | semanal/personalizada | (terapeuta ocup.) | sessão |

- **Impacto na agenda:** aparecem como **marcadores/eventos** na data (não como plantão de 12h); ideal uma **agenda de serviços** distinta dos plantões.
- **Impacto no financeiro:** cada evento pode ser **faturável** (por sessão/visita) e tem **custo** do profissional → alimenta o financeiro por evento.
- **Lacuna de modelo (decisão do PA-3):** o `atendimentos` atual é centrado em **plantão (turno diurno/noturno)**. Serviços precisam de registro próprio (data, serviço, profissional, duração). Ver seção 6.

---

## 4. Recursos Materiais → NÃO geram nada operacional

| Recurso | Gera escala? | Gera evento? | Periodicidade | Impacto |
|---|---|---|---|---|
| **Equipamentos** | não | não | locação contínua (mensal) | **financeiro** (item de locação) + **logística** (entrega/retirada) |
| **Insumos** | não | não | reposição (mensal/semanal) | **financeiro** (consumo) + **logística** |

- **Impacto na agenda:** nenhum (no máximo, um lembrete logístico — fase futura).
- **Impacto no financeiro:** **sim** — entram como itens recorrentes de faturamento (locação/consumo), **sem** passar pela escala.

---

## 5. Resolução de periodicidade (`frequencia` → datas)

| frequencia | Datas geradas |
|---|---|
| `diaria` | todos os dias do período |
| `semanal` | 1x/semana (no `dias_semana` informado; senão 1 dia fixo) |
| `quinzenal` | a cada 14 dias a partir de `vigencia_inicio` |
| `mensal` | 1x/mês (dia base = início) |
| `a_cada_x_dias` | a cada `intervalo_dias` (ex.: 21) |
| `personalizada` | nos `dias_semana` marcados, a cada semana |

Para **modalidades**, a periodicidade define os dias dos plantões; para **serviços**, as datas dos eventos.

---

## 6. Onde registrar os Serviços (decisão de modelagem do PA-3)

Duas opções — recomendo a **B** (coleção separada), para não poluir o `atendimentos` (que é
plantão-cêntrico e snapshota financeiro por turno):

- **A.** Estender `atendimentos` com `tipo_registro` (`plantao` | `servico`) + campos de serviço.
- **B. (recomendado)** Nova coleção `eventos_assistenciais` (ou `atendimentos_servico`):
 `plano_item_id`, `paciente_id`, `data`, `servico`, `perfil`, `profissional_id` (alocação), `duracao`, `status`, `faturamento`/`custo` (snapshot), `origem=plano`.

Plantões continuam em `atendimentos`; serviços em `eventos_assistenciais`. A agenda mostra ambos,
com visual distinto.

---

## 7. Algoritmo do gerador (visão PA-3)

```
gerarEscalaPorPlano(contrato/paciente, período):
 plano = versão VIGENTE do plano (que cobre a data)
 para cada plano_item:
 se natureza = modalidade_assistencial:
 para cada dia do período que casa (frequencia/dias_semana):
 criar atendimento(s) por turno (24h→diurno+noturno; 8h→parcial; etc.)
 (NÃO atribui profissional; valor resolvido na alocação)
 se natureza = servico_assistencial:
 para cada data que casa (frequencia/intervalo/dias):
 criar evento_assistencial (serviço, perfil, data)
 se natureza = recurso_material:
 ignorar na escala (encaminhar ao financeiro/logística)
 idempotência: pular datas já geradas; preservar passado
```

Integra-se ao **Gerar Escala** como um novo modo "**Por Plano**" (ao lado de "Por Alocações" e
"Por Escala Padrão" já existentes). O Plano vigente passa a ser a fonte recomendada.

---

## 8. Integração futura com IA (preparado, não no PA-3 base)

- **Matching de profissional:** `perfil_profissional_requerido` + `requisitos_assistenciais` + `grau_complexidade`/`criticidade` → sugerir cuidadora/enfermeira/fisio adequada.
- **Cobertura automática:** detectar faltas/folgas e propor substituições (modalidade `cobertura`).
- **Previsão de demanda e rotas:** otimizar visitas (serviços) por região/dia.
- **Priorização:** `prioridade=urgente` / `criticidade=critico` sobem na fila de alocação.
- **Geração assistida do plano:** a partir da evolução clínica, sugerir nova versão do plano.

---

## 9. Incrementos do PA-3

- **PA-3.1** — gerar **plantões** das modalidades do plano vigente (modo "Por Plano" no Gerar Escala). Idempotente, sem atribuir profissional. **Existe.**
- **PA-3.2** — gerar **eventos de serviço** (coleção `eventos_assistenciais` + agenda de serviços).
- **PA-3.3** — **recursos** → integração financeira (faturamento de locação/insumo) e lembrete logístico.
- **PA-3.4** — **hooks de IA** (matching/cobertura/priorização) sobre a estrutura.

---

## 10. Riscos e decisões pendentes

1. **Serviços:** coleção separada `eventos_assistenciais` (recomendado) vs estender `atendimentos`.
2. **Turno parcial (8h):** o `atendimentos` precisa aceitar turno `parcial` + `carga_horaria`.
3. **Convivência de modos:** "Por Plano" passa a ser o recomendado; "Por Alocações"/"Por Escala Padrão" permanecem (compatibilidade).
4. **Versão × histórico:** ao trocar a versão vigente, regenerar só o **futuro**; o passado fica coerente com a versão que valia.
5. **Quem é o profissional:** o PA-3 cria slots; a **alocação** (quem cobre) segue manual/coordenação até a IA (PA-3.4). Os valores continuam vindo da alocação (snapshot no atendimento).

Nada será implementado até a aprovação desta arquitetura.
