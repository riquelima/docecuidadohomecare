# Mapa dos Templates SDP — Fonte Real vs. Registry Publicado

_Levantamento SDP-PO-013, 13/08/2026 — feito por leitura direta do Template Registry real (PocketBase) através de uma sessão autenticada, comparando a árvore que cada `template.js` produz hoje contra a árvore realmente publicada. Nenhuma alteração foi feita nesta etapa._

## Por que este mapa existe

Nesta rodada, aplicar o layout premium (cabeçalho em 2 faixas + campos em cartão) só na Proposta Comercial exigiu descobrir, na hora, que o arquivo que parecia ser a fonte (`documentos-sdp/proposta-comercial/template.js`) não é o que gera o documento real — e que a árvore de fato publicada já havia divergido do arquivo-fonte correto (`piloto-b13/proposta-comercial/template.js`) por 12 migrations aplicadas direto no banco (185 a 195), que corrigiram coisas na árvore ao vivo sem atualizar nenhum arquivo. Esse tipo de descoberta, feita de novo a cada template, é o principal motivo do trabalho ter parecido lento. Este mapa resolve isso de uma vez para os 55 templates publicados: para cada um, mostra o arquivo-fonte certo e se ele ainda bate com o que está publicado.

## Resumo

- **55 templates** publicados no Template Registry — todos os 55 do manifesto do Publisher estão registrados (nenhum "órfão").
- **43** têm a árvore publicada **idêntica** ao que o `template.js` produz hoje — para esses, editar o arquivo-fonte e republicar é seguro e direto.
- **10** têm divergência **leve** (mesmas seções, só valores/textos de campo diferentes — provavelmente pequenos ajustes aplicados depois da publicação) — vale um diff campo-a-campo antes de republicar, para não perder essas correções.
- **2** têm divergência **estrutural** (seções diferentes) — republicar por cima reverteria mudanças reais feitas na árvore ao vivo; precisa de migração cirúrgica, como foi feito com a Proposta nesta rodada.

## Divergências estruturais (tratar com migração cirúrgica, nunca republicar direto)

- **proposta-comercial** (Proposta) — `apps/web/src/lib/documentos-sdp/piloto-b13/proposta-comercial/template.js`, v2
- **registro-visita-tecnica** (Plano Assistencial) — `apps/web/src/lib/documentos-sdp/migracao-b13/pad/registro-visita-tecnica/template.js`, v1

## Tabela completa, por categoria

### Proposta (8)

| código | arquivo-fonte | versão | status |
|---|---|---|---|
| `carta-apresentacao` | `apps/web/src/lib/documentos-sdp/migracao-b13/proposta/carta-apresentacao/template.js` | v1 | divergência leve (só campos) |
| `carta-negociacao` | `apps/web/src/lib/documentos-sdp/migracao-b13/proposta/carta-negociacao/template.js` | v1 | idêntico à fonte |
| `comparativo-planos` | `apps/web/src/lib/documentos-sdp/migracao-b13/proposta/comparativo-planos/template.js` | v1 | divergência leve (só campos) |
| `escopo-atendimento` | `apps/web/src/lib/documentos-sdp/migracao-b13/proposta/escopo-atendimento/template.js` | v1 | idêntico à fonte |
| `estudo-comercial` | `apps/web/src/lib/documentos-sdp/migracao-b13/proposta/estudo-comercial/template.js` | v1 | divergência leve (só campos) |
| `orcamento-simplificado` | `apps/web/src/lib/documentos-sdp/migracao-b13/proposta/orcamento-simplificado/template.js` | v1 | idêntico à fonte |
| `proposta-comercial` | `apps/web/src/lib/documentos-sdp/piloto-b13/proposta-comercial/template.js` | v2 | DIVERGÊNCIA ESTRUTURAL |
| `simulacao-financeira` | `apps/web/src/lib/documentos-sdp/migracao-b13/proposta/simulacao-financeira/template.js` | v1 | idêntico à fonte |

### Contrato (9)

| código | arquivo-fonte | versão | status |
|---|---|---|---|
| `aditivo-contratual` | `apps/web/src/lib/documentos-sdp/migracao-b13/contrato/aditivo-contratual/template.js` | v1 | idêntico à fonte |
| `contrato-particular-servicos` | `apps/web/src/lib/documentos-sdp/migracao-b13/contrato/contrato-particular-servicos/template.js` | v1 | idêntico à fonte |
| `distrato-contratual` | `apps/web/src/lib/documentos-sdp/migracao-b13/contrato/distrato-contratual/template.js` | v1 | idêntico à fonte |
| `procuracao` | `apps/web/src/lib/documentos-sdp/migracao-b13/contrato/procuracao/template.js` | v1 | idêntico à fonte |
| `reajuste-contratual` | `apps/web/src/lib/documentos-sdp/migracao-b13/contrato/reajuste-contratual/template.js` | v1 | idêntico à fonte |
| `renovacao-contratual` | `apps/web/src/lib/documentos-sdp/migracao-b13/contrato/renovacao-contratual/template.js` | v1 | idêntico à fonte |
| `retorno-contratual` | `apps/web/src/lib/documentos-sdp/migracao-b13/contrato/retorno-contratual/template.js` | v1 | idêntico à fonte |
| `suspensao-atendimento` | `apps/web/src/lib/documentos-sdp/migracao-b13/contrato/suspensao-atendimento/template.js` | v1 | idêntico à fonte |
| `termo-responsabilidade` | `apps/web/src/lib/documentos-sdp/migracao-b13/contrato/termo-responsabilidade/template.js` | v1 | idêntico à fonte |

### Plano Assistencial (11)

| código | arquivo-fonte | versão | status |
|---|---|---|---|
| `avaliacao-enfermagem` | `apps/web/src/lib/documentos-sdp/migracao-b13/pad/avaliacao-enfermagem/template.js` | v1 | divergência leve (só campos) |
| `avaliacao-inicial-enfermagem` | `apps/web/src/lib/documentos-sdp/migracao-b13/pad/avaliacao-inicial-enfermagem/template.js` | v1 | idêntico à fonte |
| `checklist-assistencial` | `apps/web/src/lib/documentos-sdp/migracao-b13/pad/checklist-assistencial/template.js` | v1 | idêntico à fonte |
| `comunicado-reinternacao` | `apps/web/src/lib/documentos-sdp/migracao-b13/pad/comunicado-reinternacao/template.js` | v1 | divergência leve (só campos) |
| `evolucao-enfermagem` | `apps/web/src/lib/documentos-sdp/migracao-b13/pad/evolucao-enfermagem/template.js` | v1 | idêntico à fonte |
| `plano-assistencial` | `apps/web/src/lib/documentos-sdp/piloto-b13/plano-assistencial/template.js` | v1 | divergência leve (só campos) |
| `plano-terapeutico` | `apps/web/src/lib/documentos-sdp/migracao-b13/pad/plano-terapeutico/template.js` | v1 | divergência leve (só campos) |
| `registro-intercorrencia` | `apps/web/src/lib/documentos-sdp/migracao-b13/pad/registro-intercorrencia/template.js` | v1 | divergência leve (só campos) |
| `registro-visita-tecnica` | `apps/web/src/lib/documentos-sdp/migracao-b13/pad/registro-visita-tecnica/template.js` | v1 | DIVERGÊNCIA ESTRUTURAL |
| `relatorio-alta` | `apps/web/src/lib/documentos-sdp/migracao-b13/pad/relatorio-alta/template.js` | v1 | idêntico à fonte |
| `relatorio-mensal-acompanhamento` | `apps/web/src/lib/documentos-sdp/migracao-b13/pad/relatorio-mensal-acompanhamento/template.js` | v1 | divergência leve (só campos) |

### Recibo (8)

| código | arquivo-fonte | versão | status |
|---|---|---|---|
| `cobranca` | `apps/web/src/lib/documentos-sdp/migracao-b13/recibo/cobranca/template.js` | v1 | idêntico à fonte |
| `demonstrativo-financeiro` | `apps/web/src/lib/documentos-sdp/migracao-b13/recibo/demonstrativo-financeiro/template.js` | v1 | idêntico à fonte |
| `fatura-servicos` | `apps/web/src/lib/documentos-sdp/migracao-b13/recibo/fatura-servicos/template.js` | v1 | idêntico à fonte |
| `nota-debito` | `apps/web/src/lib/documentos-sdp/migracao-b13/recibo/nota-debito/template.js` | v1 | idêntico à fonte |
| `prestacao-contas` | `apps/web/src/lib/documentos-sdp/migracao-b13/recibo/prestacao-contas/template.js` | v1 | idêntico à fonte |
| `recibo-pagamento` | `apps/web/src/lib/documentos-sdp/piloto-b13/recibo-pagamento/template.js` | v1 | idêntico à fonte |
| `recibo-pagamento-prestador` | `apps/web/src/lib/documentos-sdp/migracao-b13/recibo/recibo-pagamento-prestador/template.js` | v1 | idêntico à fonte |
| `reembolso` | `apps/web/src/lib/documentos-sdp/migracao-b13/recibo/reembolso/template.js` | v1 | idêntico à fonte |

### Declaração (6)

| código | arquivo-fonte | versão | status |
|---|---|---|---|
| `ata-reuniao-corporativa` | `apps/web/src/lib/documentos-sdp/migracao-b13/declaracao/ata-reuniao-corporativa/template.js` | v1 | idêntico à fonte |
| `comunicacao-interna` | `apps/web/src/lib/documentos-sdp/migracao-b13/declaracao/comunicacao-interna/template.js` | v1 | idêntico à fonte |
| `declaracao-funcao` | `apps/web/src/lib/documentos-sdp/migracao-b13/declaracao/declaracao-funcao/template.js` | v1 | idêntico à fonte |
| `declaracao-prestacao-servicos` | `apps/web/src/lib/documentos-sdp/piloto-b13/declaracao-prestacao-servicos/template.js` | v1 | idêntico à fonte |
| `memorando` | `apps/web/src/lib/documentos-sdp/migracao-b13/declaracao/memorando/template.js` | v1 | idêntico à fonte |
| `oficio` | `apps/web/src/lib/documentos-sdp/migracao-b13/declaracao/oficio/template.js` | v1 | idêntico à fonte |

### Outro (13)

| código | arquivo-fonte | versão | status |
|---|---|---|---|
| `advertencia` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/advertencia/template.js` | v1 | idêntico à fonte |
| `avaliacao-profissional` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/avaliacao-profissional/template.js` | v1 | idêntico à fonte |
| `checklist-implantacao` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/checklist-implantacao/template.js` | v1 | divergência leve (só campos) |
| `comunicacao-cliente` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/comunicacao-cliente/template.js` | v1 | idêntico à fonte |
| `comunicacao-profissional` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/comunicacao-profissional/template.js` | v1 | idêntico à fonte |
| `contrato-prestador` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/contrato-prestador/template.js` | v1 | idêntico à fonte |
| `ordem-servico` | `apps/web/src/lib/documentos-sdp/piloto-b13/ordem-servico/template.js` | v1 | idêntico à fonte |
| `registro-ocorrencia` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/registro-ocorrencia/template.js` | v1 | idêntico à fonte |
| `registro-visita-domiciliar` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/registro-visita-domiciliar/template.js` | v1 | idêntico à fonte |
| `solicitacao-cobertura` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/solicitacao-cobertura/template.js` | v1 | idêntico à fonte |
| `suspensao-prestador` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/suspensao-prestador/template.js` | v1 | idêntico à fonte |
| `termo-confidencialidade` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/termo-confidencialidade/template.js` | v1 | idêntico à fonte |
| `termo-lgpd` | `apps/web/src/lib/documentos-sdp/migracao-b13/outro/termo-lgpd/template.js` | v1 | idêntico à fonte |

## Caminho recomendado a partir daqui

1. **Formalizar a checklist do "premium"** como um contrato automatizado (mesmo padrão dos CT-01 a CT-13 já existentes) — hoje ela só existe na forma como apliquei na Proposta: cabeçalho em 2 faixas, `FieldGroup` em cartão (nunca `variante: 'tabela'`), qualidade de imagem isonômica entre Imprimir/PDF/Word. Formalizada, qualquer template pode ser auditado automaticamente contra ela.
2. **Priorizar por categoria/uso real**, não por ordem alfabética — os 43 templates "idênticos à fonte" são os mais baratos e seguros de atualizar primeiro (edita o `template.js`, roda o Publisher, sem risco de reverter nada). Os que têm divergência leve exigem um diff antes. Os 2 com divergência estrutural (Proposta já feita; falta pelo menos `registro-visita-tecnica`) exigem migração cirúrgica dedicada.
3. **Decidir o escopo com o PO**: os 55 templates cobrem 6 categorias de uso bem diferente (Proposta e Contrato provavelmente têm volume real alto; muitos de "Outro" e "Plano Assistencial" podem ser de uso raro) — vale eu levantar frequência de geração real antes de decidir a ordem, em vez de assumir.
