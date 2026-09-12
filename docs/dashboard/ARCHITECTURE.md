# Dashboard — Arquitetura

Três dashboards (Executivo, Operacional, Minha Empresa Hoje) compartilham a mesma
arquitetura de **3 Zonas**. O Fluxo de Caixa tem estrutura própria e fica
deliberadamente fora dela.

## 1. As três zonas

```
ZONA 1 — VISÃO GERAL (sempre visível, nunca expande, leitura de 3-5s)
 → Painel de Saúde (1 pílula por área do layout, ordem = ORDEM_PRIORIDADE_KPI)
 → Executive Brief (manchete + 1 linha de apoio, quando resumoExecutivo:true)
 → Stat Strip (KPI Principal de até 4 grupos, mesma ordem das pílulas)
 → Atenção (condicional; alertas reais na fileira de cima, contagens derivadas
 embaixo; zero altura se ambos vazios)

ZONA 2 — ÁREAS (1 fileira de cards, fechados por padrão, mesma ordem da Zona 1)
 → Card fechado: nome + ícone + cor de status + 1 número-chave (o KPI Importante)
 → Card aberto: KPIs Importantes + Complementares → gráficos da área →
 mini-resumo em prosa, quando não duplica o Brief

ZONA 3 — DETALHE (tabelas paginadas/ordenáveis; ausente quando o layout não
 define tabelas)
```

A ordem dos blocos é Zona 1 (Painel de Saúde → Brief → Stat Strip → Atenção) →
Zona 2 → Zona 3, idêntica no Executivo, no Operacional (sem Brief) e em Minha
Empresa Hoje (sem Zona 3).

## 2. Ordem das áreas

Uma ordem só, em toda a tela: `ORDEM_PRIORIDADE_KPI = ['financeiro',
'competencias', 'contratos', 'comercial', 'leads']`, filtrada pelos grupos que o
layout tem. Vale igualmente para o Painel de Saúde, para o Stat Strip e para a
fileira de cards. A severidade é sinal de cor, nunca critério de posição — nada
se reordena dinamicamente a cada carregamento.

## 3. Hierarquia dos indicadores

**Essencial** define o valor mostrado no Stat Strip do seu grupo · **Importante**
é o número-chave do card fechado · **Complementar** só aparece com o card
expandido · **Descartável** sai do Dashboard e permanece no módulo de origem.

| KPI | Origem (grupo) | Tela(s) onde aparece | Importância |
|---|---|---|---|
| Margem Operacional | Financeiro | Executivo | **Essencial** |
| Receita Recebida | Financeiro | Executivo | Importante |
| Valor Pendente | Financeiro | Executivo | Importante |
| Receita Realizada | Financeiro | Executivo | Complementar |
| Receita Prevista | Financeiro | Executivo | Complementar |
| Valor Pago | Financeiro | Executivo | Complementar |
| Margem Bruta | Financeiro | Executivo | Complementar |
| Despesas + Adiantamentos | Financeiro | Executivo | Descartável (some do card; permanece implícito no cálculo de Margem) |
| Contratos Ativos | Contratos | Executivo, Operacional, Minha Empresa Hoje | Importante |
| Novos no Período | Contratos | Executivo, Operacional, Minha Empresa Hoje | Importante |
| Encerrados | Contratos | Executivo, Operacional, Minha Empresa Hoje | Complementar (candidato a Alerta se disparar) |
| Em Apuração | Competências | Executivo, Operacional, Minha Empresa Hoje | Importante |
| Fechadas | Competências | Executivo, Operacional, Minha Empresa Hoje | Complementar |
| Abertas | Competências | Executivo, Operacional, Minha Empresa Hoje | Complementar |
| Reabertas | Competências | Executivo, Operacional, Minha Empresa Hoje | Complementar (candidato a Alerta se disparar) |
| Canceladas | Competências | Executivo, Operacional, Minha Empresa Hoje | Descartável |
| Taxa de Conversão | Comercial | Executivo, Operacional | Importante |
| Valor Total Proposto | Comercial | Executivo, Operacional | Importante |
| Nº Propostas | Comercial | Executivo, Operacional | Complementar |
| Abertas | Comercial | Executivo, Operacional | Complementar |
| Aprovadas | Comercial | Executivo, Operacional | Complementar |
| Valor Médio | Comercial | Executivo, Operacional | Descartável |
| Taxa de Conversão | Leads | Executivo, Operacional | Importante |
| Total no Funil | Leads | Executivo, Operacional | Complementar |
| Novos no Período | Leads | Executivo, Operacional | Complementar |
| Ganhos | Leads | Executivo, Operacional | Complementar |
| Perdidos | Leads | Executivo, Operacional | Complementar (candidato a Alerta se disparar) |
| Entradas | Fluxo de Caixa | Fluxo de Caixa | Essencial (página própria) |
| Saídas | Fluxo de Caixa | Fluxo de Caixa | Essencial (página própria) |
| Saldo | Fluxo de Caixa | Fluxo de Caixa | Essencial (página própria) |
| A Receber | Fluxo de Caixa | Fluxo de Caixa | Importante |
| A Pagar | Fluxo de Caixa | Fluxo de Caixa | Importante |

### Stat Strip por tela

| Tela | Grupos disponíveis (ordem `ORDEM_PRIORIDADE_KPI`) | KPI Principal exibido no Stat Strip |
|---|---|---|
| Executivo | Financeiro, Competências, Contratos, Comercial *(Leads fica de fora — só cabem 4)* | Margem Operacional, Em Apuração, Contratos Ativos, Taxa de Conversão (Comercial) |
| Operacional | Competências, Contratos, Comercial, Leads *(sem Financeiro)* | Em Apuração, Contratos Ativos, Taxa de Conversão (Comercial), Taxa de Conversão (Leads) |
| Minha Empresa Hoje | Contratos, Competências | Contratos Ativos, Em Apuração |

## 4. Gráficos

Cada gráfico existe em exatamente um lugar e tem uma área dona.

| Gráfico | Tela(s) | Objetivo | Decisão que apoia | Substituível? |
|---|---|---|---|---|
| Margem por Mês | Executivo | Mostrar tendência de margem | "A margem está melhorando ou piorando?" | **Já substituído** — vira sparkline inline no Stat Strip; não existe mais como gráfico completo |
| Fluxo de Caixa (combo, embutido no Dashboard) | Executivo | Ilustrava entradas/saídas/saldo | Nenhuma decisão exclusiva — duplicava a página Fluxo de Caixa | **Eliminado do Dashboard** — substituído por card-link ("Ver Fluxo de Caixa completo →") |
| Receita por Mês | Executivo | Tendência de receita prevista × recebida | "A receita está entrando conforme o previsto?" | Não — mantido dentro do card Financeiro expandido |
| Pagamento por Mês | Executivo | Tendência de pagamentos feitos × pendentes | "Estamos pagando em dia?" | Não — mantido dentro do card Financeiro expandido |
| Novos Contratos por Mês | Executivo, Operacional | Tendência de crescimento da base | "A base de contratos está crescendo?" | Não — mantido dentro do card Contratos expandido |
| Conversão de Propostas (pizza) | Executivo, Operacional | Distribuição do funil comercial | "Onde o funil comercial perde força?" | Candidato de médio prazo a virar barra horizontal (mais legível que pizza) |
| Competências por Status (barra horizontal) | Executivo, Operacional | Fotografia do estado atual das competências | "Quantas competências estão em cada fase?" | Candidato de médio prazo a virar barra de progresso segmentada |
| Leads por Origem (barra horizontal) | Executivo | Atribuição de canal de captação | Dado de marketing, não decisão de diretor | Não — mantido só dentro do card Leads expandido, nunca resumido |
| Pipeline Comercial / Leads por Status | Executivo, Operacional | Onde o funil de Leads está represado | "Onde agir no funil de Leads?" | Não — mantido dentro do card Leads expandido |
| Leads por Responsável | Executivo | Atribuição de performance individual | Gestão de pessoas, não decisão executiva de topo | **Pendente de decisão do PO** — candidato a sair do Dashboard por completo |

## 5. Componentes

| Componente | Função clara? | Redundância? | Conflito? | Duplicidade? | Risco de interpretação diferente? |
|---|---|---|---|---|---|
| **Executive Brief** | Sim — 1 frase, "como estamos" em prosa | Não, fundido visualmente com Painel de Saúde e Stat Strip | Não | Não | Não — texto vem de `frasesPorGrupo`/`brief`, já implementado |
| **Painel de Saúde** | Sim — pílulas de status, 1 por área existente no layout | Não — sempre 1 pílula por área | Não | Não — reaproveita `status` já calculado, não introduz cálculo novo | Baixo — a cor por área vem do campo `status` já calculado |
| **KPIs (Stat Strip)** | KPI Principal de cada grupo, até 4 grupos de maior prioridade | Não | Não | Não | Baixo, com a matriz da seção 3 como referência |
| **Alertas** | Sim — eventos discretos, sempre na fileira de cima do bloco Atenção | Não | Não | Não | Baixo |
| **Cards de Área (Zona 2)** | Número-chave = sempre o Importante, nunca repete o Essencial do Stat Strip | Não | Não | Não | Baixo, com a matriz da seção 3 como referência |
| **Gráficos** | Sim — cada gráfico tem uma área dona (seção 4) | Não — o gráfico de Fluxo de Caixa embutido não existe e Margem por Mês não se repete | Não | Não | Baixo |
| **Tabelas (Zona 3)** | Sim — dado bruto, paginável/ordenável (ganho de usabilidade, não de arquitetura) | Não | Não | Não | Baixo |
| **Detalhamento** | Sim — mesma função das Tabelas, nome do bloco | Não | Não | Não | Nenhum |
| **Fluxo de Caixa (página)** | Sim — estrutura própria, intencionalmente fora das 3 Zonas | Não | Não | Não | Nenhum |

## 6. Invariantes

1. O Dashboard organiza-se por **prioridade de decisão**, nunca por
 origem/departamento do dado.
2. A primeira dobra responde às 5 perguntas do teste de diretor sem exigir scroll
 nem expandir nenhum card.
3. Nenhum KPI aparece 2 vezes na mesma tela com o mesmo papel. O Stat Strip
 mostra o resumo permanente; o card expandido mostra o mesmo número só quando o
 usuário pediu detalhe — a mesma informação em 2 profundidades, nunca 2 números
 "resumo" competindo.
4. A ordem das áreas é fixa e idêntica em toda a tela.
5. O Fluxo de Caixa não entra na arquitetura de 3 Zonas.
6. Nenhum gráfico decorativo ou duplicado sobrevive — todo gráfico responde
 "ajuda a decidir?" com sim.

## 7. Caminhos rejeitados

Registrados para não voltarem como ideia nova:

- Eliminar o agrupamento por área da Zona 2 — os cards continuam por área, só
 mudaram de "sempre aberto" para "fechado por padrão".
- Fundir Alertas e contagens derivadas numa lista única ordenada por severidade —
 continuam co-localizados em duas fileiras distintas.
- Reordenar dinamicamente as áreas por severidade.
- Painel de Saúde como bloco separado empilhado — ele é parte da Zona 1.
- Categoria "Coberturas" no Painel de Saúde — o dado não existe no payload.
- Repetir o gráfico Margem por Mês dentro do card Financeiro expandido — ele
 existe só como sparkline.
- Reorganizar as 5 áreas em categorias transversais de negócio — exigiria um
 `dashboardEngine` novo.
