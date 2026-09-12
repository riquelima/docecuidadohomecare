/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-014 — publicação dos templates premium da Proposta Comercial.
//
// ARQUIVO GERADO. Não editar à mão.
//   fonte    : apps/web/src/lib/documentos-premium/templates/manifesto.js
//   gerador  : apps/web/scripts/premium/gerar-migration-publicacao.mjs
//   contrato : apps/web/src/lib/documentos-premium/templates/__tests__/
//              manifesto-publicado.test.js  (reexecuta o gerador e compara)
//
// POR QUE ESTA MIGRATION É DIFERENTE DAS 185→201:
//
//   Aquelas mutavam a árvore publicada do `proposta-comercial` no banco,
//   porque a árvore só existia no banco — o arquivo-fonte em disco estava
//   morto. Cada ajuste editorial virava uma migration, e os ambientes
//   divergiram a ponto de precisarem da migration 200 para se reconciliar.
//
//   Esta publica um MANIFESTO derivado do código: ordem canônica dos blocos,
//   modalidade, regras de ocultação e versões de tokens/folha/view-model. Não
//   há HTML nem árvore de componentes aqui. Ajustar uma frase do documento
//   deixou de ser uma migration — passou a ser um diff em `textos.js`.
//
// IDEMPOTÊNCIA: por VALOR. Se o registro já existe com o manifesto atual,
// nada é escrito. Se existe com manifesto anterior, é atualizado e uma nova
// linha de `sdp_template_versoes` registra a transição (histórico
// preservado, §5 do comando do PO).
//
// DOIS CUIDADOS COM OS CAMPOS JSON, e eles são diferentes:
//
//   ESCRITA NO SAVE — `sdp_templates.arvore` e `sdp_template_versoes.arvore`
//   são `required: true` (migrations 126 e 127). O registro precisa nascer
//   COM o JSON preenchido; salvar primeiro e completar depois falha a
//   validação com "arvore: cannot be blank" e aborta a migration inteira
//   (foi exatamente o que aconteceu na primeira tentativa de aplicar esta
//   migration, 14/08). Por isso todo campo JSON é atribuído ANTES do save.
//
//   LEITURA E NORMALIZAÇÃO — `record.get('arvore')` devolve um proxy
//   `types.JSONMap` do Go, cujo acesso a propriedade e `JSON.stringify`
//   falham silenciosamente no JSVM. Por isso a comparação de idempotência lê
//   por SQL cru, e o UPDATE por SQL logo após o save garante que o texto
//   gravado seja exatamente `JSON.stringify(manifesto)` — condição para a
//   comparação por valor funcionar na próxima execução. Mesma disciplina
//   causal das migrations 185/193/194/199/200/201.

const REGISTROS = [
    {
      "codigo": "proposta-completa-premium",
      "nome": "Proposta Comercial Completa (Premium)",
      "categoria": "proposta",
      "estado": "publicado",
      "versao_atual": 3,
      "versao_dds": "2.0",
      "autor": "sdp-po-014-premium",
      "arvore": {
        "tipo": "manifesto-documental-premium",
        "modalidade": "completa-premium",
        "codigo": "proposta-completa-premium",
        "nome": "Proposta Comercial Completa (Premium)",
        "categoria": "proposta",
        "titulo": "Proposta Comercial de Assistência Domiciliar",
        "versoes": {
          "catalogo": "1.1.0",
          "tokens": "1.1.0",
          "folha": "1.1.0",
          "viewModel": "1.1.0"
        },
        "renderizadores": {
          "html": "documentos-premium/render/html.js",
          "docx": "documentos-premium/render/docx.js",
          "pdf": "documentos-premium/exportacao/pdf.js",
          "impressao": "documentos-premium/exportacao/imprimir.js"
        },
        "blocos": [
          {
            "id": "apresentacao",
            "titulo": "Apresentação",
            "numerado": true,
            "requer": [
              "apresentacao.paragrafos"
            ],
            "emBranco": "estatico",
            "quebravel": true
          },
          {
            "id": "partes",
            "titulo": "Cliente, Responsável e Paciente",
            "numerado": true,
            "requer": [
              "partes.campos"
            ],
            "emBranco": "linhas",
            "quebravel": false
          },
          {
            "id": "objetivo",
            "titulo": "Objetivo do Atendimento",
            "numerado": true,
            "requer": [
              "objetivo.texto"
            ],
            "emBranco": "omitir",
            "quebravel": true
          },
          {
            "id": "contexto",
            "titulo": "Contexto e Necessidades",
            "numerado": true,
            "requer": [
              "contexto.itens"
            ],
            "emBranco": "omitir",
            "quebravel": true
          },
          {
            "id": "solucao",
            "titulo": "Solução Proposta",
            "numerado": true,
            "requer": [
              "solucao.paragrafos"
            ],
            "emBranco": "estatico",
            "quebravel": true
          },
          {
            "id": "cenarios",
            "titulo": "Cenários Propostos",
            "numerado": true,
            "requer": [
              "cenarios.itens"
            ],
            "emBranco": "omitir",
            "quebravel": true
          },
          {
            "id": "comparativo",
            "titulo": "Comparativo dos Cenários",
            "numerado": true,
            "requer": [
              "comparativo.linhas"
            ],
            "emBranco": "omitir",
            "quebravel": true
          },
          {
            "id": "servicos",
            "titulo": "Serviços Incluídos",
            "numerado": true,
            "requer": [
              "servicos.itens"
            ],
            "emBranco": "omitir",
            "quebravel": true
          },
          {
            "id": "equipe",
            "titulo": "Equipe Assistencial",
            "numerado": true,
            "requer": [
              "equipe.itens"
            ],
            "emBranco": "omitir",
            "quebravel": true
          },
          {
            "id": "cobertura",
            "titulo": "Cobertura e Continuidade",
            "numerado": true,
            "requer": [
              "cobertura.paragrafos"
            ],
            "emBranco": "estatico",
            "quebravel": true
          },
          {
            "id": "investimento",
            "titulo": "Investimento",
            "numerado": true,
            "requer": [
              "investimento.valor"
            ],
            "emBranco": "linhas",
            "quebravel": false
          },
          {
            "id": "memoria",
            "titulo": "Memória de Cálculo",
            "numerado": true,
            "requer": [
              "memoria.linhas"
            ],
            "emBranco": "omitir",
            "quebravel": true
          },
          {
            "id": "condicoes",
            "titulo": "Condições Comerciais",
            "numerado": true,
            "requer": [
              "condicoes.campos"
            ],
            "emBranco": "linhas",
            "quebravel": false
          },
          {
            "id": "validade",
            "titulo": "Validade, Reajuste e Observações",
            "numerado": true,
            "requer": [
              "validade.paragrafos"
            ],
            "emBranco": "estatico",
            "quebravel": true
          },
          {
            "id": "aceite",
            "titulo": "Aceite do Cliente",
            "numerado": true,
            "requer": [],
            "emBranco": "linhas",
            "quebravel": false
          },
          {
            "id": "validacao",
            "titulo": "Validação Institucional",
            "numerado": true,
            "requer": [
              "validacao.assinantes"
            ],
            "emBranco": "estatico",
            "quebravel": false
          },
          {
            "id": "revisoes",
            "titulo": "Histórico de Revisões",
            "numerado": true,
            "requer": [
              "revisoes.linhas"
            ],
            "emBranco": "omitir",
            "quebravel": true
          }
        ]
      },
      "componentes": [
        {
          "nome": "PremiumHeader",
          "versao": "1.0"
        },
        {
          "nome": "PremiumFooter",
          "versao": "1.0"
        },
        {
          "nome": "PremiumSection",
          "versao": "1.0"
        },
        {
          "nome": "PremiumFieldGrid",
          "versao": "1.0"
        },
        {
          "nome": "PremiumTable",
          "versao": "1.0"
        },
        {
          "nome": "PremiumScenarioCard",
          "versao": "1.0"
        },
        {
          "nome": "PremiumInvestment",
          "versao": "1.0"
        },
        {
          "nome": "PremiumNotice",
          "versao": "1.0"
        },
        {
          "nome": "PremiumSignature",
          "versao": "1.0"
        }
      ],
      "placeholders": [
        {
          "chave": "apresentacao.paragrafos",
          "namespace": "apresentacao"
        },
        {
          "chave": "cenarios.itens",
          "namespace": "cenarios"
        },
        {
          "chave": "cobertura.paragrafos",
          "namespace": "cobertura"
        },
        {
          "chave": "comparativo.linhas",
          "namespace": "comparativo"
        },
        {
          "chave": "condicoes.campos",
          "namespace": "condicoes"
        },
        {
          "chave": "contexto.itens",
          "namespace": "contexto"
        },
        {
          "chave": "documento.dataGeracao",
          "namespace": "documento"
        },
        {
          "chave": "documento.emissao",
          "namespace": "documento"
        },
        {
          "chave": "documento.numero",
          "namespace": "documento"
        },
        {
          "chave": "documento.titulo",
          "namespace": "documento"
        },
        {
          "chave": "documento.validade",
          "namespace": "documento"
        },
        {
          "chave": "documento.versao",
          "namespace": "documento"
        },
        {
          "chave": "equipe.itens",
          "namespace": "equipe"
        },
        {
          "chave": "investimento.valor",
          "namespace": "investimento"
        },
        {
          "chave": "marca.canal",
          "namespace": "marca"
        },
        {
          "chave": "marca.cnpj",
          "namespace": "marca"
        },
        {
          "chave": "marca.endereco",
          "namespace": "marca"
        },
        {
          "chave": "marca.logo",
          "namespace": "marca"
        },
        {
          "chave": "marca.nomeFantasia",
          "namespace": "marca"
        },
        {
          "chave": "marca.razaoSocial",
          "namespace": "marca"
        },
        {
          "chave": "memoria.linhas",
          "namespace": "memoria"
        },
        {
          "chave": "objetivo.texto",
          "namespace": "objetivo"
        },
        {
          "chave": "partes.campos",
          "namespace": "partes"
        },
        {
          "chave": "revisoes.linhas",
          "namespace": "revisoes"
        },
        {
          "chave": "servicos.itens",
          "namespace": "servicos"
        },
        {
          "chave": "solucao.paragrafos",
          "namespace": "solucao"
        },
        {
          "chave": "validacao.assinantes",
          "namespace": "validacao"
        },
        {
          "chave": "validade.paragrafos",
          "namespace": "validade"
        }
      ],
      "permissoes": {
        "editar": [],
        "gerar": [],
        "publicar": [],
        "visualizar": []
      },
      "registry_id": "tpl_proposta-completa-premium_0f1c4a26-8d54-4a9e-9f2b-5c7d1e60a341"
    },
    {
      "codigo": "proposta-simplificada-premium",
      "nome": "Proposta Comercial Simplificada (Premium)",
      "categoria": "proposta",
      "estado": "publicado",
      "versao_atual": 3,
      "versao_dds": "2.0",
      "autor": "sdp-po-014-premium",
      "arvore": {
        "tipo": "manifesto-documental-premium",
        "modalidade": "simplificada-premium",
        "codigo": "proposta-simplificada-premium",
        "nome": "Proposta Comercial Simplificada (Premium)",
        "categoria": "proposta",
        "titulo": "Proposta Comercial de Assistência Domiciliar",
        "versoes": {
          "catalogo": "1.1.0",
          "tokens": "1.1.0",
          "folha": "1.1.0",
          "viewModel": "1.1.0"
        },
        "renderizadores": {
          "html": "documentos-premium/render/html.js",
          "docx": "documentos-premium/render/docx.js",
          "pdf": "documentos-premium/exportacao/pdf.js",
          "impressao": "documentos-premium/exportacao/imprimir.js"
        },
        "blocos": [
          {
            "id": "partes",
            "titulo": "Cliente, Responsável e Paciente",
            "numerado": true,
            "requer": [
              "partes.campos"
            ],
            "emBranco": "linhas",
            "quebravel": false
          },
          {
            "id": "cenarios",
            "titulo": "Cenários Propostos",
            "numerado": true,
            "requer": [
              "cenarios.itens"
            ],
            "emBranco": "omitir",
            "quebravel": true
          },
          {
            "id": "comparativo",
            "titulo": "Comparativo dos Cenários",
            "numerado": true,
            "requer": [
              "comparativo.linhas"
            ],
            "emBranco": "omitir",
            "quebravel": true
          },
          {
            "id": "investimento",
            "titulo": "Investimento",
            "numerado": true,
            "requer": [
              "investimento.valor"
            ],
            "emBranco": "linhas",
            "quebravel": false
          },
          {
            "id": "condicoes",
            "titulo": "Condições Comerciais",
            "numerado": true,
            "requer": [
              "condicoes.campos"
            ],
            "emBranco": "linhas",
            "quebravel": false
          },
          {
            "id": "validade",
            "titulo": "Validade, Reajuste e Observações",
            "numerado": true,
            "requer": [
              "validade.paragrafos"
            ],
            "emBranco": "estatico",
            "quebravel": true
          },
          {
            "id": "aceite",
            "titulo": "Aceite do Cliente",
            "numerado": true,
            "requer": [],
            "emBranco": "linhas",
            "quebravel": false
          },
          {
            "id": "validacao",
            "titulo": "Validação Institucional",
            "numerado": true,
            "requer": [
              "validacao.assinantes"
            ],
            "emBranco": "estatico",
            "quebravel": false
          }
        ]
      },
      "componentes": [
        {
          "nome": "PremiumHeader",
          "versao": "1.0"
        },
        {
          "nome": "PremiumFooter",
          "versao": "1.0"
        },
        {
          "nome": "PremiumSection",
          "versao": "1.0"
        },
        {
          "nome": "PremiumFieldGrid",
          "versao": "1.0"
        },
        {
          "nome": "PremiumTable",
          "versao": "1.0"
        },
        {
          "nome": "PremiumScenarioCard",
          "versao": "1.0"
        },
        {
          "nome": "PremiumInvestment",
          "versao": "1.0"
        },
        {
          "nome": "PremiumNotice",
          "versao": "1.0"
        },
        {
          "nome": "PremiumSignature",
          "versao": "1.0"
        }
      ],
      "placeholders": [
        {
          "chave": "cenarios.itens",
          "namespace": "cenarios"
        },
        {
          "chave": "comparativo.linhas",
          "namespace": "comparativo"
        },
        {
          "chave": "condicoes.campos",
          "namespace": "condicoes"
        },
        {
          "chave": "documento.dataGeracao",
          "namespace": "documento"
        },
        {
          "chave": "documento.emissao",
          "namespace": "documento"
        },
        {
          "chave": "documento.numero",
          "namespace": "documento"
        },
        {
          "chave": "documento.titulo",
          "namespace": "documento"
        },
        {
          "chave": "documento.validade",
          "namespace": "documento"
        },
        {
          "chave": "documento.versao",
          "namespace": "documento"
        },
        {
          "chave": "investimento.valor",
          "namespace": "investimento"
        },
        {
          "chave": "marca.canal",
          "namespace": "marca"
        },
        {
          "chave": "marca.cnpj",
          "namespace": "marca"
        },
        {
          "chave": "marca.endereco",
          "namespace": "marca"
        },
        {
          "chave": "marca.logo",
          "namespace": "marca"
        },
        {
          "chave": "marca.nomeFantasia",
          "namespace": "marca"
        },
        {
          "chave": "marca.razaoSocial",
          "namespace": "marca"
        },
        {
          "chave": "partes.campos",
          "namespace": "partes"
        },
        {
          "chave": "validacao.assinantes",
          "namespace": "validacao"
        },
        {
          "chave": "validade.paragrafos",
          "namespace": "validade"
        }
      ],
      "permissoes": {
        "editar": [],
        "gerar": [],
        "publicar": [],
        "visualizar": []
      },
      "registry_id": "tpl_proposta-simplificada-premium_7b93e5d1-2f60-4c88-bd14-9a3f8e207c56"
    }
  ];

migrate((app) => {
  const colecao = app.findCollectionByNameOrId('sdp_templates');
  const agora = new Date().toISOString();

  function lerTexto(tabela, coluna, id) {
    const linha = new DynamicModel({ [coluna]: '' });
    app.db().newQuery(`SELECT ${coluna} FROM ${tabela} WHERE id = {:id}`).bind({ id }).one(linha);
    return linha[coluna];
  }

  function gravarJson(tabela, id, campos) {
    const atribuicoes = Object.keys(campos).map((c) => `${c} = {:${c}}`).join(', ');
    const parametros = { id };
    for (const [c, v] of Object.entries(campos)) parametros[c] = JSON.stringify(v);
    app.db().newQuery(`UPDATE ${tabela} SET ${atribuicoes} WHERE id = {:id}`).bind(parametros).execute();
  }

  let criados = 0;
  let atualizados = 0;
  let inalterados = 0;

  for (const dados of REGISTROS) {
    let registro = null;
    try {
      registro = app.findFirstRecordByFilter('sdp_templates', `codigo = {:c}`, { c: dados.codigo });
    } catch (e) {
      registro = null;
    }

    const manifestoNovo = JSON.stringify(dados.arvore);

    if (registro) {
      const manifestoAtual = lerTexto('sdp_templates', 'arvore', registro.id);
      if (manifestoAtual === manifestoNovo && registro.get('estado') === 'publicado') {
        inalterados += 1;
        continue;
      }
      const versaoNova = (Number(registro.get('versao_atual')) || 1) + 1;

      // Histórico ANTES da atualização: a linha de versão guarda o manifesto
      // que está saindo, para que a transição seja reconstituível.
      try {
        const colVersoes = app.findCollectionByNameOrId('sdp_template_versoes');
        const versao = new Record(colVersoes);
        versao.set('template', registro.id);
        versao.set('versao', registro.get('versao_atual') || 1);
        versao.set('motivo', 'SDP-PO-014: substituído pelo manifesto premium gerado do código');
        versao.set('autor', 'sdp-po-014-premium');
        versao.set('data', agora);
        // O manifesto que está SAINDO, preenchido antes do save (required).
        versao.set('arvore', JSON.parse(manifestoAtual || '{}'));
        app.save(versao);
        app.db().newQuery('UPDATE sdp_template_versoes SET arvore = {:a} WHERE id = {:id}')
          .bind({ a: manifestoAtual, id: versao.id }).execute();
      } catch (e) {
        console.log('[204] histórico de versão não registrado (não-fatal): ' + e);
      }

      registro.set('nome', dados.nome);
      registro.set('categoria', dados.categoria);
      registro.set('estado', 'publicado');
      registro.set('versao_atual', versaoNova);
      registro.set('versao_dds', dados.versao_dds);
      registro.set('autor', dados.autor);
      registro.set('atualizado_em', agora);
      app.save(registro);

      gravarJson('sdp_templates', registro.id, {
        arvore: dados.arvore,
        componentes: dados.componentes,
        placeholders: dados.placeholders,
        permissoes: dados.permissoes,
      });
      atualizados += 1;
      continue;
    }

    const novo = new Record(colecao);
    novo.set('codigo', dados.codigo);
    novo.set('nome', dados.nome);
    novo.set('categoria', dados.categoria);
    novo.set('estado', 'publicado');
    novo.set('versao_atual', dados.versao_atual);
    novo.set('versao_dds', dados.versao_dds);
    novo.set('registry_id', dados.registry_id);
    novo.set('autor', dados.autor);
    novo.set('criado_em', agora);
    novo.set('atualizado_em', agora);
    // JSON obrigatório ANTES do save (ver cabeçalho): sem isto a validação
    // rejeita o registro com "arvore: cannot be blank".
    novo.set('arvore', dados.arvore);
    novo.set('componentes', dados.componentes);
    novo.set('placeholders', dados.placeholders);
    novo.set('permissoes', dados.permissoes);
    app.save(novo);

    gravarJson('sdp_templates', novo.id, {
      arvore: dados.arvore,
      componentes: dados.componentes,
      placeholders: dados.placeholders,
      permissoes: dados.permissoes,
    });

    try {
      const colVersoes = app.findCollectionByNameOrId('sdp_template_versoes');
      const versao = new Record(colVersoes);
      versao.set('template', novo.id);
      versao.set('versao', 1);
      versao.set('motivo', 'SDP-PO-014: publicação inicial do template premium');
      versao.set('autor', 'sdp-po-014-premium');
      versao.set('data', agora);
      versao.set('arvore', dados.arvore);   // required: true (migration 127)
      app.save(versao);
      app.db().newQuery('UPDATE sdp_template_versoes SET arvore = {:a} WHERE id = {:id}')
        .bind({ a: manifestoNovo, id: versao.id }).execute();
    } catch (e) {
      console.log('[204] histórico inicial não registrado (não-fatal): ' + e);
    }

    criados += 1;
  }

  console.log(`[204] templates premium — criados: ${criados}, atualizados: ${atualizados}, já corretos: ${inalterados}.`);
}, (app) => {
  // down(): remove os templates premium e o histórico deles. O legado é
  // reativado pela migration 203 (down), não aqui — cada migration desfaz
  // exatamente o que fez.
  for (const dados of REGISTROS) {
    try {
      const registro = app.findFirstRecordByFilter('sdp_templates', `codigo = {:c}`, { c: dados.codigo });
      app.db().newQuery('DELETE FROM sdp_template_versoes WHERE template = {:t}').bind({ t: registro.id }).execute();
      app.delete(registro);
      console.log(`[204][down] removido ${dados.codigo}`);
    } catch (e) {
      console.log(`[204][down] ${dados.codigo} ausente, nada a remover.`);
    }
  }
});
