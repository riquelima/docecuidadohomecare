/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("despesas");
  const field = collection.fields.find((f) => f.name === "categoria");
  field.values = [
    "aluguel","energia_eletrica","agua","internet_telefone","iptu","condominio",
    "funcionario_admin","pro_labore","contador",
    "uniformes","transporte","materiais_insumos","equipamentos","manutencao",
    "administrativo","impostos_taxas","seguros","software_sistemas","marketing","juridico",
    "outros"
  ];
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("despesas");
  const field = collection.fields.find((f) => f.name === "categoria");
  field.values = ["uniformes","transporte","materiais_insumos","administrativo","manutencao","impostos_taxas","outros"];
  return app.save(collection);
})
