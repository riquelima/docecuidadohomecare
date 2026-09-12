# FICHA_CADASTRO_PACIENTE

## Objetivo

Definir a estrutura, regras e comportamento da Ficha de Cadastro do Paciente gerada pelo Salutis Care OS.

---

# Finalidade

Registrar todas as informações cadastrais, assistenciais e administrativas necessárias para o atendimento do paciente.

---

# Origem

A ficha deverá ser criada durante o cadastro inicial do paciente e permanecer atualizada durante todo o período de atendimento.

---

# Dados Utilizados

A ficha deverá utilizar automaticamente informações provenientes dos módulos de:

* Pacientes
* Clientes
* Contratos
* Plano Assistencial
* Documentos

---

# Estrutura

A ficha deverá conter:

* Dados pessoais
* Contatos
* Endereço
* Responsáveis
* Informações clínicas
* Convênio (quando aplicável)
* Contatos de emergência
* Observações

---

# Regras de Negócio

A ficha deverá:

* possuir identificação única;
* permitir atualização controlada;
* manter histórico de alterações;
* permitir anexação de documentos;
* permitir emissão em PDF.

---

# Status

* Ativo
* Inativo
* Arquivado

---

# Integrações

* Clientes
* Contratos
* Plano Assistencial
* Escalas
* Financeiro
* Documentos

---

# Critérios de Aceite

A funcionalidade deverá permitir:

* cadastro completo do paciente;
* atualização controlada;
* emissão em PDF;
* rastreabilidade completa.

---

# Resultado Esperado

Manter um cadastro único, completo e integrado do paciente, servindo como fonte oficial de informações para todos os módulos do sistema.
