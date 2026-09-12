/// <reference path="../pb_data/types.d.ts" />
// BUG ENCONTRADO DURANTE A REESTRUTURAÇÃO DA ESCALA (não relacionado a ela
// diretamente, mas no mesmo campo): o formulário de cadastro de cuidadoras
// (CuidadoraFormModal.jsx) sempre ofereceu "Fisioterapeuta" e "Nutricionista"
// como opções de Profissão na interface, mas o campo `profissao` no banco
// (criado em 1781620000_add_cuidadora_fields.js) nunca incluiu esses valores
// na lista de opções permitidas do select. Resultado: qualquer tentativa de
// salvar uma cuidadora com uma dessas duas profissões falha com erro de
// validação do PocketBase ("value must be one of the predefined values").
// Esta migração apenas AMPLIA a lista de valores aceitos — não remove nem
// altera os já existentes, então não há registro algum a ser corrigido.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");
  const field = collection.fields.getByName("profissao");
  if (field) {
    const valoresAtuais = field.values || [];
    const faltantes = ["fisioterapeuta", "nutricionista"].filter(v => !valoresAtuais.includes(v));
    if (faltantes.length > 0) {
      field.values = [...valoresAtuais, ...faltantes];
      app.save(collection);
    }
  }
}, (app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");
  const field = collection.fields.getByName("profissao");
  if (field) {
    field.values = (field.values || []).filter(v => v !== "fisioterapeuta" && v !== "nutricionista");
    app.save(collection);
  }
});
