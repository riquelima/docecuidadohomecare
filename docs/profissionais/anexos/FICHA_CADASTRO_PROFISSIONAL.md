# FICHA_CADASTRO_PROFISSIONAL

## Objetivo

Definir a estrutura, regras e comportamento da Ficha de Cadastro do Profissional gerada pelo Salutis Care OS.

---

# Finalidade

Registrar todas as informações cadastrais, profissionais, financeiras e operacionais dos profissionais vinculados à empresa.

---

# Origem

A ficha deverá ser criada durante o cadastro inicial do profissional e permanecer atualizada durante todo o período de atuação.

---

# Dados Utilizados

A ficha deverá utilizar automaticamente informações provenientes dos módulos de:

* Profissionais
* Escalas
* Financeiro
* Documentos
* ISA

---

# Estrutura

A ficha deverá conter:

* Dados pessoais
* Contatos
* Endereço
* Documentação
* Formação
* Especialidades
* Disponibilidade
* Dados bancários
* Informações contratuais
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
* Bloqueado
* Arquivado

> **Estado atual do código.** Divergência
> objetiva: o campo `status` real da collection `cuidadoras`
> (`apps/pocketbase/pb_migrations/1781622000_profissionais_upgrade.js`,
> refletido em `STATUS_PROFISSIONAL` de
> `apps/web/src/components/CuidadoraFormModal.jsx`) possui os valores
> `ativo`, `inativo`, `bloqueado`, `ferias`, `afastado` — não existe valor
> `arquivado` no código, e os valores `Férias`/`Afastado` não constavam
> nesta lista. Lista acima preservada como registrada originalmente
> (requisito funcional); divergência de nomenclatura não corrigida
> diretamente na lista por não haver certeza se `Arquivado` é um
> requisito futuro ainda não implementado ou um erro de documentação —
> registrada como pendência para o PO.

---

# Integrações

* Escalas
* Financeiro
* Contratos
* Documentos
* ISA

---

# Critérios de Aceite

A funcionalidade deverá permitir:

* cadastro completo do profissional;
* atualização controlada;
* emissão em PDF;
* rastreabilidade completa.

---

# Resultado Esperado

Manter um cadastro único, completo e integrado dos profissionais, servindo como referência para toda a operação assistencial, operacional e financeira do sistema.
