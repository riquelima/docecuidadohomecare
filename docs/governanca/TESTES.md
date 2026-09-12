# Testes automatizados

```bash
npm test
```

É o comando oficial. Roda `node --test` sobre `tests/**/*.test.mjs` e sai 0
quando tudo passa. `npm run validar` o executa como um de seus portões, antes
de lint e build.

## Por que esta suíte é pequena de propósito

A suíte anterior foi removida junto com o repositório antigo. Não foi restaurada
— e a razão não é preguiça: ela testava um sistema que não existe mais, com
fixtures, mocks e um ambiente que saíram com ele. Restaurá-la produziria centenas
de testes verdes sobre suposições vencidas, que é a pior espécie de cobertura:
dá confiança sem dar informação.

O que existe aqui nasceu ao contrário. **Cada teste corresponde a um defeito que
já aconteceu neste repositório, foi medido e foi corrigido.** Se um deles falhar,
alguma coisa concreta regrediu — não é um alarme de estilo.

## Camada estrutural — `tests/estrutura.test.mjs`

Roda sempre, sem depender de nenhum serviço no ar.

| teste | o defeito que ele trava |
|---|---|
| bind de rede | o PocketBase escutava em `0.0.0.0` e o vite em `::`. A checagem normaliza o array de argumentos antes de olhar, porque a flag e o valor ficam em elementos separados — foi assim que a varredura anterior não viu. |
| varredor de segredo | um `.env` real renomeado passou pelo `pre-commit` com a chave de criptografia dentro. Três formas exigiam o valor entre aspas; uma linha dotenv não tem aspas. O teste cobre os dois lados: a credencial tem que ser vista, e o gabarito não pode virar alarme. |
| árvore limpa | nenhum `.env` real, arquivo compactado ou credencial embutida versionada. Com guarda anti-vacuidade: uma varredura que não viu nada não prova nada. |
| fronteira de HTML | `conteudo_html` ia cru para `dangerouslySetInnerHTML`. Todo ponto de injeção precisa passar por `htmlSeguro`/`sanitizarHtml` ou declarar `HTML-CONFIAVEL` com justificativa — e as isenções são **contadas**, para não crescerem em silêncio. |
| independência do legado | nenhum arquivo executável aponta para o checkout antigo. Comentário e documentação são referência, não dependência, e ficam de fora. |

## Camada de integração — `tests/pocketbase.test.mjs`

Prova o que só a instância viva pode provar: autenticação de superusuário,
legibilidade de todas as coleções, CRUD com contagem restaurada, o hook
`paciente-codigo-operacional` (gera `codigo` e recusa alterá-lo) e o endpoint
de captcha falhando fechado diante de um token inventado.

**Nada deixa resíduo.** Tudo que é criado é apagado, e cada teste confere que a
contagem da coleção voltou ao valor de antes.

**Com o PocketBase fora do ar, esses testes são PULADOS** — e cada linha diz por
quê, com o comando para subir o ambiente. Pular em silêncio seria pior do que
falhar: um verde vazio não prova nada. O portão completo roda com o ambiente de
pé, e é lá que a camada conta.

## O que esta suíte não cobre, e por quê

Navegação, autorização por papel e os fluxos de tela não estão aqui. Cobri-los
exigiria um navegador automatizado e um provedor de captcha de teste — outra
ordem de infraestrutura, e a decisão de montá-la é de produto, não de migração.
Hoje essa verificação é manual e está registrada nos relatórios de fase.

A sanitização é verificada pela **fronteira** (todo ponto de injeção passa pelo
sanitizador), não pelo comportamento do DOMPurify. Testar o comportamento em
Node exigiria um DOM de servidor — uma dependência nova para testar uma
biblioteca de terceiro que já tem a sua própria suíte. O que é nosso, e pode
regredir, é a fronteira.

## Acrescentar um teste

Vale a pena quando responde sim a uma destas: *já quebrou?*, *quebraria calado?*,
*a correção é sutil o bastante para alguém desfazer sem perceber?*

Não vale para aumentar contagem.
