# Convenção Tipográfica da Plataforma

**DS v1.0.0** · Criado em 2026-07-28 · Wave 4.5
**Decisão:** [ADR-DS-007](../adrs/ADR-DS-007-Convencao-Tipografica.md)
**Verificado por:** `design-system/__tests__/convencao-tipografica.test.js`

> Esta convenção integra a **Fundação** do Design System. Componente novo nasce
> obrigado a ela.

---

## A distinção que organiza tudo

Há duas perguntas diferentes sobre um texto na tela, e confundi-las produziu os
dois últimos hotfixes:

| | pergunta | onde mora | quem decide |
|---|---|---|---|
| **Forma** | como o texto é DESENHADO | `*.classes.js` | Design System |
| **Conteúdo** | o que está ESCRITO | o código da tela | esta convenção |

O hotfix de tipografia tratou a forma: tirou `text-transform: uppercase` do
rótulo. Não bastava — um rótulo sem caixa alta continuava podendo dizer
"nome completo". Esta convenção trata o conteúdo.

---

## A régua, por papel

| Papel | Convenção | Exemplo | Nunca |
|---|---|---|---|
| Rótulo de formulário | **Title Case** | Responsável Financeiro | RESPONSAVEL FINANCEIRO · responsável financeiro |
| Título de página | **Title Case** | Escalas · Documentos | ESCALAS |
| Título de card | **Title Case** | Dados do Paciente | Dados do paciente |
| Cabeçalho de modal | **Title Case** | Gerar Escala | GERAR ESCALA |
| Cabeçalho de tabela | **Title Case** | Data Inicial · Valor | DATA INICIAL |
| Item de menu | **Title Case** | Profissionais · Financeiro | PROFISSIONAIS |
| **Botão** | **Sentence case** | Salvar alterações · Gerar escala | SALVAR · Salvar Alterações |
| **Nome acessível** (`aria-label`) | **Sentence case** | Remover anexo · Buscar componente | Remover Anexo |
| **Badge e status** | **CAIXA ALTA** | VIGENTE · PENDENTE · CANCELADO | Vigente |

### Por que o botão é a exceção

Rótulo, título e cabeçalho **nomeiam**: são substantivos, e Title Case os marca
como nome próprio da coisa. Botão **manda**: é frase verbal, e frase se escreve
como frase. "Salvar alterações" é uma ordem; "Salvar Alterações" parece o nome
de um relatório.

`aria-label` segue o botão porque é a mesma coisa dita de outro jeito — o nome
que o leitor de tela anuncia no lugar do texto visível.

### Por que o badge continua em caixa alta

Badge **é** o dado, não o nome de um controle: termo único de vocabulário
fechado, curto por contrato (Cap. 7), escaneado numa coluna. A caixa alta com
mono tabular é o que alinha a coluna "Situação" verticalmente e a transforma em
padrão em vez de texto corrido. `Counter` segue o mesmo raciocínio (E-01).

Esta é a **única** exceção de caixa alta do sistema, e um teste de arquitetura
mantém a lista de um item só.

---

## As três regras que evitam falso defeito

Sem elas, a régua acusaria como erro exatamente o que ela manda escrever.

### 1 · Siglas ficam intactas

Em qualquer posição, em qualquer papel:

```
CPF · CNPJ · RG · CRM · COREN · PIX · CID · LGPD · SUS · PAD · CEP
UF · ID · CNS · RQE · IR · INSS · FGTS · DRE · KPI · PDF · CSV · JSON
API · URL · SLA · ERP · NF · NFS · ANS · OS
```

✅ "CPF do Responsável" · "Exportar PDF" · "Número do CNS"

### 2 · Palavras de ligação são minúsculas fora da primeira posição

```
de · do · da · dos · das · e · em · no · na · nos · nas
para · por · com · a · o · ao · à · ou · vs · pela · pelo
```

✅ "Dados do Paciente" · "Quantidade de Plantões"
❌ "Dados Do Paciente" · "Quantidade De Plantões"

### 3 · Parêntese, dois-pontos e travessão introduzem frase, não título

O rótulo é o que vem antes; o resto explica, e explicação se escreve como
frase.

✅ "Forçar Valor (opcional)" · "Exibir Memória de Cálculo (impressão/PDF)"
❌ "Forçar Valor (Opcional)"

---

## Humanização — o Design System nunca exibe identificador interno

```
dataEmissao → Data de Emissão
inicioPrevisto → Início Previsto
responsavel_fin → Responsável Financeiro
```

Nunca `DATAEMISSAO`, nunca `dataEmissao`, nunca `DATA EMISSAO`.

**A divisão de trabalho é fixa:**

| | responsabilidade |
|---|---|
| ERP | humanizar o identificador (`rotuloDoCampo`, em `form-renderer-utils.js`) |
| Design System | não deformar o que recebeu |

Um humanizador só — nunca uma segunda cópia. E a caixa natural do rótulo é o
que torna uma falha de humanização **visível**: em caixa alta, o erro e o
acerto produziam o mesmo pixel, e foi assim que `DATAEMISSAO` sobreviveu a
revisões.

---

## Como isto é verificado

`design-system/__tests__/convencao-tipografica.test.js` varre todo o ERP e
falha quando um literal em posição conhecida foge da régua. Cobre:

- `label="…"` de `Field` e `Select`, e conteúdo de `<Label>` → Title Case;
- `<CardTitle>` e `<DialogTitle>` → Title Case;
- `<Button>` → Sentence case.

O teste inclui casos-espelho das três regras acima: se alguém apertar a régua a
ponto de recusar "CPF do Responsável", esses casos falham antes que o ERP
inteiro fique vermelho.

**O que ele não cobre:** texto vindo de variável, de serviço ou do banco. O que
é estático é verificado estaticamente; o resto é revisão.

`design-system/__tests__/tipografia-rotulos.test.jsx` cuida do outro lado — a
FORMA — e mantém a lista de quem pode impor caixa alta.

---

## Estado na data desta convenção

| Papel | Conformes | Fora do padrão |
|---|---|---|
| Rótulo de formulário | 249 | 0 |
| Título de card e modal | 30 | 0 |
| Botão | 64 | 0 |

133 textos foram normalizados na Wave 4.5 para chegar a este estado.
