# ORDEM_SERVICO

## Objetivo

Definir a estrutura, regras e comportamento da Ordem de Serviço gerada pelo Salutis Care OS.

---

# Finalidade

Formalizar solicitações operacionais relacionadas ao início, alteração, suspensão ou encerramento de atendimentos.

---

# Origem

A Ordem de Serviço poderá ser gerada manualmente ou automaticamente a partir de eventos do sistema.

---

# Dados Utilizados

A Ordem de Serviço deverá utilizar automaticamente informações provenientes dos módulos de:

* Clientes
* Pacientes
* Contratos
* Escalas
* Operacional

---

# Estrutura

A Ordem de Serviço deverá conter:

* Número da OS
* Tipo da solicitação
* Cliente
* Paciente
* Descrição
* Responsável
* Data da solicitação
* Prazo
* Observações

---

# Regras de Negócio

A Ordem de Serviço deverá:

* possuir numeração automática;
* permitir definição de prioridade;
* registrar responsável;
* manter histórico de alterações;
* permitir emissão em PDF.

---

# Status

* Aberta
* Em andamento
* Concluída
* Cancelada

---

# Integrações

* Operacional
* Escalas
* Contratos
* Clientes
* ISA

---

# Critérios de Aceite

A funcionalidade deverá permitir:

* geração da Ordem de Serviço;
* acompanhamento do status;
* emissão em PDF;
* rastreabilidade completa.

---

# Resultado Esperado

Gerar Ordens de Serviço padronizadas, permitindo o controle e acompanhamento das atividades operacionais relacionadas aos atendimentos.
