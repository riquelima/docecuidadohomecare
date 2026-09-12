# EVOLUCAO_ATENDIMENTO

## Objetivo

Definir a estrutura, regras e comportamento da Evolução de Atendimento gerada pelo Salutis Care OS.

---

# Finalidade

Registrar, de forma cronológica, todas as informações relevantes sobre o atendimento realizado ao paciente durante cada plantão.

---

# Origem

A Evolução de Atendimento deverá estar vinculada a uma Escala de Atendimento concluída.

---

# Dados Utilizados

A Evolução de Atendimento deverá utilizar automaticamente informações provenientes dos módulos de:

* Pacientes
* Profissionais
* Escalas
* Plano Assistencial

---

# Estrutura

A Evolução deverá conter:

* Paciente
* Profissional responsável
* Data e horário
* Turno
* Descrição do atendimento
* Procedimentos realizados
* Intercorrências
* Observações

---

# Regras de Negócio

A Evolução deverá:

* estar vinculada a uma escala;
* permitir anexos quando necessário;
* registrar data e hora automaticamente;
* impedir exclusão após finalização;
* manter histórico completo das alterações.

---

# Status

* Em preenchimento
* Finalizada
* Revisada
* Arquivada

---

# Integrações

* Pacientes
* Profissionais
* Escalas
* Plano Assistencial
* Relatórios
* ISA

---

# Critérios de Aceite

A funcionalidade deverá permitir:

* registro da evolução;
* anexação de documentos e imagens;
* emissão em PDF;
* rastreabilidade completa.

---

# Resultado Esperado

Gerar registros padronizados da evolução de cada atendimento, garantindo histórico clínico, rastreabilidade das informações e apoio à continuidade da assistência.
