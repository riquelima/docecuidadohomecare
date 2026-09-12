# RECIBO

## Objetivo

Definir a estrutura, regras e comportamento do Recibo gerado pelo Salutis Care OS.

---

# Finalidade

Comprovar o recebimento de valores referentes aos serviços prestados pela empresa.

---

# Origem

O Recibo deverá ser gerado automaticamente após a confirmação do recebimento financeiro.

---

# Dados Utilizados

O Recibo deverá utilizar automaticamente informações provenientes dos módulos de:

* Financeiro
* Clientes
* Contratos
* Recebimentos

---

# Estrutura

O Recibo deverá conter:

* Número do recibo
* Cliente
* Referência da fatura
* Valor recebido
* Forma de pagamento
* Data do pagamento
* Responsável pela emissão

---

# Regras de Negócio

O Recibo deverá:

* possuir numeração automática;
* ser vinculado a uma fatura;
* registrar a forma de pagamento;
* permitir emissão em PDF;
* manter histórico completo.

---

# Status

* Emitido
* Cancelado

---

# Integrações

* Financeiro
* Faturas
* Clientes
* Documentos
* ISA

---

# Critérios de Aceite

A funcionalidade deverá permitir:

* geração automática do recibo;
* vínculo com a fatura correspondente;
* emissão em PDF;
* rastreabilidade completa.

---

# Resultado Esperado

Gerar recibos padronizados, vinculados às faturas e aos recebimentos, garantindo comprovação financeira e controle documental do sistema.
