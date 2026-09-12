# FICHA_INSUMO

## Objetivo

Definir a estrutura, regras e comportamento da Ficha de Insumo do Salutis Care OS.

---

# Finalidade

Registrar todos os insumos utilizados pela empresa, permitindo seu controle, consumo e vinculação aos pacientes.

---

# Origem

A ficha deverá ser criada durante o cadastro inicial do insumo.

---

# Dados Utilizados

A ficha deverá utilizar automaticamente informações provenientes dos módulos de:

* Insumos
* Estoque
* Pacientes
* Financeiro
* Documentos

---

# Estrutura

A ficha deverá conter:

* Código do insumo
* Descrição
* Categoria
* Unidade de medida
* Fabricante
* Situação
* Quantidade em estoque
* Estoque mínimo
* Observações

---

# Regras de Negócio

A ficha deverá:

* possuir identificação única;
* controlar entradas e saídas;
* registrar consumo por paciente;
* manter histórico completo;
* permitir emissão em PDF.

---

# Status

* Ativo
* Inativo
* Descontinuado

---

# Integrações

* Estoque
* Pacientes
* Financeiro
* Documentos

---

# Critérios de Aceite

A funcionalidade deverá permitir:

* cadastro completo;
* controle de estoque;
* controle de consumo;
* emissão em PDF;
* rastreabilidade completa.

---

# Resultado Esperado

Manter um cadastro único e atualizado dos insumos, permitindo controle de estoque, consumo, custos e apoio à gestão operacional.
