# IPAD-AUTHORIZATION.md — Domain Authorization do IPAD (Missão 018)

> Enunciado, seção 4: "Definir uma matriz específica de autorização para
> Pacientes. Separar: identidade do agente; identidade do usuário;
> domínio; entidade paciente. Nunca liberar dados de um paciente apenas
> por nome/telefone/CPF/texto da mensagem. Exigir vínculo/autorização
> comprovável." Mesmo racional de `ICON-SECURITY.md` §2/§3 (Missão 015) e
> `iwaAuthorization.js` (Missão 014), generalizado aqui para o domínio
> Pacientes.

## 1. Quatro camadas, nunca confundidas

| Camada | Pergunta que responde | Onde |
|---|---|---|
| **Identidade do agente** (Agent Identity, Policy Layer) | "O IPAD pode executar esta AÇÃO agora?" (autonomia/kill switch) | `ipadFoundation.js::autorizarExecucaoIpad`, chamado a cada invocação por `executarAcaoDeAgente` |
| **Identidade de rede** (Network Identity) | "Com qual credencial de rede o IPAD acessa o banco?" | `networkIdentityRegistry.js`/`networkIdentityClient.js` (Missão 017) — ver `IPAD-IDENTITY.md` §2 |
| **Domínio** (escopo/Client Guard) | "Quais collections o IPAD pode tocar, e em que modo?" | `ipadScope.js` — `pacientes`/`documento_vinculos`, ambas `read` |
| **Identidade do usuário × entidade paciente** (Domain Authorization, nova) | "Esta IDENTIDADE específica pode ver ESTE paciente específico?" | `ipadAuthorization.js`, dentro de `ipadAgent.js`, antes de qualquer dado ser retornado |

As quatro são independentes: um agente autorizado a executar (camada 1)
com credencial de rede própria (camada 2) e dentro do escopo de domínio
(camada 3) ainda pode ser negado na camada 4 (registro específico) —
nenhuma das quatro substitui as demais.

## 2. Matriz de acesso por tipo de identidade (`ipadAuthorization.js::autorizarAcessoPaciente`)

| Tipo de identidade (`isaIdentity.js`) | Acesso a um paciente | Motivo |
|---|---|---|
| ausente / não `CONFIRMADO` | **NEGADO** sempre | "IPAD nunca infere identidade a partir de conteúdo de mensagem" |
| tipo não reconhecido (`tipoReconhecido:false`) | **NEGADO** sempre | fail-closed, idêntico ao ICON |
| `colaborador` / `sistema` | **PERMITIDO** (nível `INTERNO`) | equivalente ao que as próprias API Rules do banco já concedem a qualquer usuário autenticado (`pacientes`: `@request.auth.id != ''`) — não é um aumento de acesso |
| `paciente` | **PERMITIDO somente se `paciente.id === identidade.id`** (nível `PROPRIO`); caso contrário **NEGADO** (acesso cruzado) | DISCOVERY (CONFIRMADO): quando a identidade é do tipo `paciente`, `identidade.id` (resolvido pela ISA) É o próprio id do registro em `pacientes` — a relação mais direta possível, sem um segundo campo de vínculo a verificar |
| `cliente` / `cuidadora` / `profissional` | **NEGADO por padrão** | mesmo achado já registrado pelo ICON (Missão 015): `clientes` NÃO possui relation (FK) indexada para `pacientes` — apenas texto livre (`parentesco_paciente`, etc.). Reafirmado, não reinvestigado (enunciado: "não duplicar regras") |

Testado exaustivamente em `ipadAuthorization.test.js` (11 testes) e
`ipadAgent.test.js` (cenários de acesso cruzado/não autorizado nas 5
tools).

## 3. `localizarPaciente` — proteção adicional contra "fishing" (enunciado, seção 4)

Ao contrário de `contratos` (que tem `numero`, um identificador
não-pessoal presentável — `iconAgent.js::localizarContratos`), `pacientes`
**não tem nenhum identificador seguro para busca além do próprio `id`** —
nome/CPF/telefone são exatamente os identificadores que o enunciado
proíbe usar para liberar dado. Por isso `localizarPaciente` aceita
SOMENTE `criterio.pacienteId` já resolvido — uma restrição deliberada,
documentada, não um "localizar" incompleto por descuido. Além disso:
exige identidade `CONFIRMADO` (nunca localiza para identidade pendente) e
nega busca de paciente de terceiro mesmo para identidade tipo `paciente`
(só pode localizar o PRÓPRIO id).

## 4. Least privilege mesmo após autorização concedida (LGPD)

Autorização concedida (`permitido: true`) NÃO significa "devolver o
registro completo" — `ipadAgent.js::resumirPaciente()` exclui
deliberadamente `diagnostico` (dado de saúde), CPF/telefone/e-mail do
responsável e todo campo financeiro de TODAS as tools, mesmo para
identidade `INTERNO`. Ver `IPAD-SECURITY.md` §3 para a lista completa e a
prova por teste.

## 5. Estado de implementação

Matriz completa implementada e testada. Nenhuma correspondência por
nome/CPF/telefone/texto foi implementada em nenhum ponto do código do
IPAD — verificado por leitura direta de `ipadAgent.js`/
`ipadAuthorization.js` (nenhuma das duas funções aceita ou compara esses
campos).
