# CHECKIN_CHECKOUT

## Objetivo

Definir a estrutura, regras e comportamento do registro de Check-in e Check-out do Salutis Care OS.

---

# Finalidade

Registrar o início e o término de cada atendimento, garantindo controle operacional, rastreabilidade e comprovação da execução do plantão.

---

# Origem

O Check-in e o Check-out deverão estar vinculados a uma Escala de Atendimento.

---

# Dados Utilizados

O registro deverá utilizar automaticamente informações provenientes dos módulos de:

* Pacientes
* Profissionais
* Escalas
* Geolocalização
* ISA

---

# Estrutura

O registro deverá conter:

* Paciente
* Profissional
* Data
* Hora do Check-in
* Hora do Check-out
* Localização
* Observações

---

# Regras de Negócio

O registro deverá:

* estar vinculado à escala;
* registrar data e hora automaticamente;
* registrar localização quando disponível;
* permitir justificativa para inconsistências;
* manter histórico completo.

---

# Status

* Pendente
* Check-in realizado
* Em atendimento
* Check-out realizado
* Divergência

---

# Integrações

* Escalas
* Pacientes
* Profissionais
* Financeiro
* Relatórios
* ISA

---

# Critérios de Aceite

A funcionalidade deverá permitir:

* registro do Check-in;
* registro do Check-out;
* validação de horário;
* registro de localização;
* emissão em PDF;
* rastreabilidade completa.

---

# Resultado Esperado

Registrar automaticamente o início e o término dos atendimentos, permitindo controle operacional, auditoria, conferência das escalas e integração com os módulos financeiro e assistencial.
