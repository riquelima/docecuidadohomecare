# INTERCORRENCIA

## Objetivo

Definir a estrutura, regras e comportamento do Registro de Intercorrência gerado pelo Salutis Care OS.

---

# Finalidade

Registrar eventos inesperados ocorridos durante o atendimento que exijam comunicação, acompanhamento ou tomada de decisão.

---

# Origem

A Intercorrência deverá estar vinculada a um atendimento ou a uma Escala de Atendimento.

---

# Dados Utilizados

A Intercorrência deverá utilizar automaticamente informações provenientes dos módulos de:

* Pacientes
* Profissionais
* Escalas
* Evolução de Atendimento

---

# Estrutura

O registro deverá conter:

* Paciente
* Profissional responsável
* Data e horário
* Tipo de intercorrência
* Descrição
* Condutas adotadas
* Responsável pela comunicação
* Observações

---

# Regras de Negócio

A Intercorrência deverá:

* permanecer vinculada ao atendimento;
* registrar data e hora automaticamente;
* permitir anexos;
* permitir classificação por gravidade;
* manter histórico completo.

---

# Status

* Aberta
* Em acompanhamento
* Resolvida
* Encerrada

---

# Integrações

* Pacientes
* Profissionais
* Escalas
* Evolução de Atendimento
* Relatórios
* ISA

---

# Critérios de Aceite

A funcionalidade deverá permitir:

* registro da intercorrência;
* anexação de arquivos;
* emissão em PDF;
* rastreabilidade completa.

---

# Resultado Esperado

Registrar todas as intercorrências de forma padronizada, garantindo histórico, rastreabilidade e suporte à gestão assistencial e operacional.
