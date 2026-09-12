# FATURA

## Objetivo

Definir a estrutura, regras e comportamento da Fatura gerada pelo Salutis Care OS.

---

# Finalidade

Formalizar a cobrança dos serviços prestados ao cliente durante um período de faturamento.

---

# Origem

A Fatura deverá ser gerada automaticamente a partir do contrato vigente, das escalas realizadas e das regras de faturamento definidas para o cliente.

---

# Dados Utilizados

A Fatura deverá utilizar automaticamente informações provenientes dos módulos de:

* Clientes
* Pacientes
* Contratos
* Escalas
* Financeiro

---

# Estrutura

A Fatura deverá conter:

* Número da fatura
* Cliente
* Paciente
* Período de faturamento
* Descrição dos serviços
* Valores
* Descontos
* Acréscimos
* Valor total
* Vencimento

---

# Regras de Negócio

A Fatura deverá:

* possuir numeração automática;
* calcular valores automaticamente;
* permitir ajustes autorizados;
* registrar histórico;
* permitir emissão em PDF.

---

# Status

* Em elaboração
* Emitida
* Enviada
* Paga
* Vencida
* Cancelada

---

# Integrações

* Contratos
* Escalas
* Financeiro
* Recebimentos
* ISA

---

# Critérios de Aceite

A funcionalidade deverá permitir:

* geração automática;
* cálculo automático dos valores;
* emissão em PDF;
* rastreabilidade completa.

---

# Resultado Esperado

Gerar faturas padronizadas, integradas ao contrato e ao financeiro, garantindo controle do faturamento e das cobranças realizadas.
