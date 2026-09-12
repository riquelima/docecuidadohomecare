# ESCALA_ATENDIMENTO

## Objetivo

Definir a estrutura, regras e comportamento da Escala de Atendimento gerada pelo Salutis Care OS.

---

# Finalidade

Organizar e controlar os atendimentos programados, vinculando pacientes, profissionais, turnos e períodos de atendimento.

---

# Origem

A Escala de Atendimento deverá ser gerada a partir do Plano Assistencial, podendo sofrer ajustes operacionais quando necessário.

---

# Dados Utilizados

A Escala de Atendimento deverá utilizar automaticamente informações provenientes dos módulos de:

* Pacientes
* Profissionais
* Plano Assistencial
* Coberturas
* Escalas

---

# Estrutura

A Escala deverá conter:

* Paciente
* Profissional
* Data
* Turno
* Horário
* Tipo de atendimento
* Status
* Observações

---

# Regras de Negócio

A Escala deverá:

* ser gerada automaticamente;
* permitir alterações controladas;
* registrar substituições;
* registrar coberturas;
* manter histórico das alterações;
* evitar conflitos de horário entre profissionais.

---

# Status

* Planejada
* Confirmada
* Em andamento
* Concluída
* Cobertura
* Cancelada

---

# Integrações

* Pacientes
* Profissionais
* Plano Assistencial
* Coberturas
* Financeiro
* ISA

---

# Critérios de Aceite

A funcionalidade deverá permitir:

* geração automática da escala;
* edição controlada;
* registro de coberturas;
* emissão em PDF;
* rastreabilidade completa.

---

# Resultado Esperado

Gerar escalas de atendimento padronizadas, integradas aos demais módulos do sistema, garantindo organização operacional, rastreabilidade e suporte à gestão das equipes assistenciais.
