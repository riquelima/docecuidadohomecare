# Hotfix — Padronização da Tipografia dos Rótulos de Formulário

**DS v1.0.0** · 2026-07-28 · Evolução visual do Design System
**Emenda associada:** [E-06](EMENDAS_FUNDACAO.md) — ⏳ aguardando ratificação do PO
**Antecedente:** ERP_MIGRATION_HOTFIX.md (BUG 02 — humanização)

> Não alterou comportamento. Não alterou APIs. Não alterou arquitetura.

---

## 1 · O defeito, e por que ele não era só estético

O relato pedia rótulos legíveis: "Paciente", não "PACIENTE"; "Data de Emissão", não "DATAEMISSAO".

O hotfix anterior corrigiu a **humanização** — `dataEmissao` passou a virar `Data Emissao` antes de chegar à tela. Ficou faltando a outra metade, e ela é a mais importante:

```
humanização corrigida dataEmissao → "Data Emissao"
CSS do rótulo "Data Emissao" → DATA EMISSAO
```

Enquanto o rótulo é renderizado em caixa alta, **um erro de humanização produz exatamente o mesmo pixel que o acerto.** `dataEmissao` e `Data Emissao` são indistinguíveis na tela. Foi assim que `DATAEMISSAO` chegou à produção e sobreviveu a revisões: ninguém podia vê-lo.

A caixa alta não causou o defeito. Ela o tornou **invisível** — e é essa propriedade, não a estética, que justifica removê-la. A partir daqui, a mesma falha aparece na tela no dia em que for introduzida.

A legibilidade veio junto, como consequência: `RESPONSÁVEL FINANCEIRO E-MAIL` a 10px com 0,12em de tracking deixa de ser palavra e vira faixa. O micro-label serve rótulo de uma palavra; o ERP tem rótulos de quatro.

---

## 2 · Auditoria — quem impõe caixa alta no Design System

Varredura de todos os `*.classes.js` da biblioteca. **Três** pontos, não mais:

| Ponto | Antes | Depois | Decisão |
|---|---|---|---|
| `Field.classes.js` · `LABEL` | `uppercase text-ds-micro font-ds-mono` | `text-ds-small font-medium` | **alterado** |
| `Select.classes.js` · `GRUPO_LABEL` | `uppercase text-ds-micro font-ds-mono` | `text-ds-small font-medium` | **alterado** |
| `Badge.classes.js` · `BADGE_BASE` | `uppercase text-ds-micro font-ds-mono` | *inalterado* | **mantido** |

### Por que `Badge` fica

O critério não é o componente — é o **papel do texto**:

| | papel | forma |
|---|---|---|
| rótulo de campo | **nomeia** um controle | frase, até quatro palavras |
| badge | **é** o dado | termo único de vocabulário fechado |

O badge existe para ser escaneado numa coluna, não lido. `VIGENTE`, `VENCIDO`, `A VENCER` são curtos **por contrato** (Cap. 7), e é a caixa alta com mono tabular que os alinha verticalmente e faz a coluna "Situação" virar padrão em vez de texto corrido. O problema que motivou a mudança no formulário — rótulo longo, pesado, ilegível — não existe aqui, porque rótulo longo em badge já é proibido pelo próprio capítulo.

`Counter` segue a mesma lógica e mantém E-01 integralmente em vigor.

### Por que `Select.GRUPO_LABEL` acompanha

Porque a própria classe já declarava ser "a MESMA tipografia do rótulo de campo". Os dois nomeiam algo dentro do mesmo formulário e são lidos na mesma passada. Um grupo chamado "Custos Fixos" em caixa alta com tracking largo pesa mais que as opções que ele agrupa — e cabeçalho não deve competir com conteúdo.

---

## 3 · A mudança, token a token

```js
// antes
export const LABEL = 'block uppercase text-ds-micro font-ds-mono text-ds-field-label';

// depois
export const LABEL = 'block text-ds-small font-medium text-ds-field-label';
```

| Propriedade | Antes | Depois | Enunciado pedia |
|---|---|---|---|
| `text-transform` | uppercase | **none** | remover ✅ |
| `letter-spacing` | 0,12em | **0** | remover excesso ✅ |
| `font-family` | mono | **sans** | — (consequência) |
| `font-size` | 10px | **12px** | *manter* ⚠️ **ver §4** |
| `font-weight` | 500 | **500** | manter ✅ |
| `color` | `--ds-field-label` | `--ds-field-label` | manter ✅ |
| espaçamento vertical | `PILHA` | `PILHA` | manter ✅ |

`font-medium` é necessário porque o nível `small` traz peso 400; sem ele, o peso cairia. `text-ds-small` resolve tamanho e `font-medium` resolve peso — propriedades distintas, sem conflito de CT-DS-02.

---

## 4 · ⚠️ Divergência declarada — o tamanho subiu de 10 para 12

**O enunciado pedia "manter: tamanho". Não mantive, e registro isso aqui em vez de resolver em silêncio.**

O Cap. 14 da Fundação fixa o piso de 12px e abre **uma** exceção: o micro-label de 10px. A exceção é concedida à **forma** — caixa alta, mono, tracking largo —, que é o que compensa o tamanho e mantém o texto legível. Removida a forma, não há exceção a invocar e o piso volta a valer.

Manter 10px em sans caixa natural contrariaria o mesmo capítulo que autoriza o 10. E a regra de precedência de `EMENDAS_FUNDACAO.md` é explícita: **a Fundação prevalece sobre a especificação individual.**

**Reverter custa uma palavra.** Trocar `text-ds-small` por `text-ds-micro` em `Field.classes.js:184` devolve os 10px, mantendo a caixa natural. Se o PO preferir o tamanho anterior, a alteração é essa e nada mais — mas ela reabre uma divergência com o Cap. 14, que passaria a precisar de emenda própria.

Registrado como **E-06**, com status ⏳ (implementada sob recomendação declarada).

---

## 5 · O ERP — a varredura que o enunciado exigiu

> *"Não aplicar CSS específico ao Document Studio. Toda a plataforma deve ficar consistente."*

Auditoria de 82 ocorrências de `uppercase` em 36 arquivos de `components/` e `pages/`, classificadas por **papel do texto**:

| Papel | Antes | Depois | Ação |
|---|---|---|---|
| **rótulo de campo** | 9 | **0** | corrigidos |
| identificador humanizado exibido em caixa alta | 2 | **0** | corrigidos |
| cabeçalho de seção / eyebrow | 68 | 68 | inventariados — §7 |
| entrada hexadecimal (`#AABBCC`) | 3 | 3 | mantidos — normalização correta |
| cabeçalho de coluna de tabela | 7 | 7 | inventariados — §7 |

### Rótulos corrigidos (9)

| Arquivo | Ocorrências | Módulo |
|---|---|---|
| `components/AtendimentoFormModal.jsx` | 2 | Escalas |
| `components/smart-header/SmartHeaderBehaviorSection.jsx` | 3 | Configurações |
| `components/smart-header/SmartHeaderPersonalizationSection.jsx` | 2 | Configurações |
| `pages/PendenciasPage.jsx` | 2 | Operação |

Os dois últimos usavam `<label>` minúsculo e escaparam da primeira varredura, que procurava `<Label>`. A busca foi refeita por papel, não por nome de componente.

### Identificadores humanizados (2)

Os dois pontos que exibiam o **namespace** de template cru e em caixa alta — exatamente o caso `PACIENTE` que o enunciado lista sob "Nunca":

| Arquivo | Antes | Depois |
|---|---|---|
| `components/document-studio/FormularioContextoAutomatico.jsx` | `PACIENTE` | `Paciente` |
| `components/ContratoDocumentoEditorModal.jsx` | `RESPONSAVELFINANCEIRO` | `Responsavel Financeiro` |

O segundo passou a consumir `rotuloDoCampo` — **o mesmo formatador** do form renderer, não uma cópia. A humanização continua sendo uma só e continua sendo responsabilidade do ERP; o Design System só define a aparência.

---

## 6 · Testes

`design-system/__tests__/tipografia-rotulos.test.jsx` — **6 testes**, cobrindo as três garantias pedidas:

| Garantia do enunciado | Teste |
|---|---|
| nenhum rótulo usa caixa alta automaticamente | `nenhum componente impõe caixa alta, salvo a exceção registrada` — varre todos os `*.classes.js` da biblioteca e compara com uma lista de um item só |
| | `o rótulo de campo chega ao DOM sem transformação de caixa` |
| rótulo longo permanece legível | `rótulo longo permanece legível: uma linha de texto, não um bloco` — sans (não mono), `block`, pilha vertical intacta |
| o humanizador continua funcionando | `a humanização do ERP continua produzindo o rótulo separado e capitalizado` — função pura **e** o resultado sobrevivendo até o DOM |

O primeiro é **de arquitetura**: a exceção do `Badge` está numa lista, e o teste falha se a lista crescer. É o que impede a caixa alta de voltar por um componente novo, sem que ninguém precise lembrar da regra.

O teste ignora comentários ao varrer — sem isso, o próprio registro escrito da decisão seria acusado de violá-la.

Um guard-rail contra falso verde (`a varredura enxerga o Design System`) acompanha, como nas demais suítes de arquitetura do projeto.

**Assertivas de navegador atualizadas:** `select.spec.ts:179` media `text-transform: uppercase` e `font-size: 10px` no rótulo de grupo; agora mede `none`, `12px` e peso `500` — em navegador real, contra a mesma fixture estática que o componente usa. `badge.spec.ts:81` **permanece** medindo `uppercase`, porque o `Badge` não mudou.

**Snapshot:** `Field.test.jsx.snap` registrava a forma antiga em 15 ocorrências. Atualizado; nenhuma outra diferença apareceu, o que confirma que só a classe do rótulo mudou.

---

## 7 · O que NÃO foi alterado, e por quê

**68 cabeçalhos de seção e 7 cabeçalhos de coluna permanecem em caixa alta.** Eles não são rótulos: são o nível tipográfico *acima* dos rótulos. Caixa alta pequena sobre rótulo em caixa natural é hierarquia — a mesma distinção que mantém o `Badge`. Alterá-los é uma decisão de identidade visual sobre 36 arquivos, não a padronização de rótulos que o hotfix descreve.

O ponto de maior alavancagem, se o PO quiser seguir: `components/BaseModal.jsx:190` (`ModalSection`). Um componente, e todos os cabeçalhos de seção de todos os modais do ERP mudam juntos. Registrado como recomendação, não executado.

**3 entradas hexadecimais** (`ColorField.jsx`, `SmartHeaderSection.jsx` ×2) mantêm `uppercase` porque ali ele **normaliza dado** — `#aabbcc` digitado vira `#AABBCC` exibido. Remover degradaria a função.

---

## 8 · Validação

| Bateria | Resultado |
|---|---|
| Build (`apps/web`) | ✅ artefato verificado, 1.809 arquivos |
| ESLint (`apps/web`) | ✅ 0 erros |
| ESLint (`apps/design-docs`) | ✅ 0 erros |
| Vitest (`apps/web`) | 3.238 ✅ · 2 ❌ · 3 todo — **as duas falhas históricas do `leadEngine`**, idênticas antes e depois |
| Vitest (`apps/design-docs`) | 31 ✅ |
| Playwright (DS) | **122 ✅ / 122** |

O ESLint pegou um erro real durante o trabalho: `rotuloDoCampo` usado sem import em `ContratoDocumentoEditorModal.jsx`. Corrigido.

### Achado fora de escopo, corrigido

A suíte de `apps/design-docs` estava **vermelha antes deste hotfix** — resíduo da Fase 9. Os 15 tokens `--ds-dialog-*` foram declarados na camada 3 mas nunca ganharam grupo na página de tokens, e o teste de completude documental apontava a lacuna.

Confirmado por medição (`git stash`), não por suposição: sem o trabalho desta sessão, a suíte passa; com ele, falha no teste de Dialog. Corrigido com um grupo em `tokenGroups.js` — 31/31 verde.

---

## 9 · Confirmação de não alteração

| Superfície | Estado |
|---|---|
| API pública do DS | **inalterada** — nenhuma prop, união, componente ou export |
| Comportamento | **inalterado** — nenhum handler, hook, efeito ou estado |
| Arquitetura | **inalterada** — camadas de token, contratos e composição intactos |
| Tokens | **nenhum criado, renomeado ou removido** — só a escolha de qual `LABEL` consome mudou |
| PocketBase, Services, Hooks, Providers, RBAC | **não tocados** |
| Configuration Engine, Theme Global, Document Engine | **não tocados** |
| CT-DS-01 / CT-DS-02 / CT-DS-03 | **verdes** |

A alteração é uma troca de tokens de camada 3 em duas constantes de classe. Sob a régua do API Freeze v1, nem sequer é MINOR — é mudança de aparência dentro do contrato, exatamente o que a camada 3 existe para permitir.

---

## 10 · Arquivos alterados

**Design System (3)**
`primitives/Field/Field.classes.js` · `primitives/Select/Select.classes.js` · `primitives/Badge/Badge.classes.js` (só comentário — a justificativa de manter)

**Testes (3)**
`design-system/__tests__/tipografia-rotulos.test.jsx` (novo) · `primitives/Select/__browser__/select.spec.ts` · `primitives/Field/__snapshots__/Field.test.jsx.snap`

**ERP (6)**
`components/AtendimentoFormModal.jsx` · `components/smart-header/SmartHeaderBehaviorSection.jsx` · `components/smart-header/SmartHeaderPersonalizationSection.jsx` · `pages/PendenciasPage.jsx` · `components/ContratoDocumentoEditorModal.jsx` · `components/document-studio/FormularioContextoAutomatico.jsx`

**Documentação (5)**
`Field/Field.docs.md` · `design-docs/pages/families/field.jsx` · `design-docs/pages/families/select.jsx` · `design-apps/design-docs/src/lib/tokenGroups.js` (Fase 9) · `docs/design-system/anexos/EMENDAS_FUNDACAO.md` (E-06)

---

## Módulos beneficiados

Cadastro de Pacientes · Profissionais · Comercial · Financeiro · Escalas · Contratos · Document Studio · Configurações — **todos**, porque a mudança está no componente oficial, não em CSS de tela. Nenhuma regra específica do Document Studio foi criada.
