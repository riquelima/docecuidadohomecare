# Salutis Care OS

ERP de Home Care. Cobre o ciclo inteiro de uma operação de cuidado domiciliar:
do primeiro contato comercial ao pagamento do profissional que executou o
plantão.

---

## O que o sistema faz

| domínio | o que resolve |
|---|---|
| **Comercial** | leads, follow-ups, estudo comercial, cenários, propostas e contratos |
| **Pacientes** | cadastro, workspace por paciente, plano assistencial (PAD) |
| **Profissionais** | cuidadoras, vínculos, documentos e pagamentos |
| **Escalas** | motor de geração, validação de regras e cobertura de plantão |
| **Operação** | atendimentos, estados operacionais e eventos assistenciais |
| **Financeiro** | competências, apuração, conferência, fechamento, recebimentos e despesas |
| **Documentos** | geração, versionamento e exportação de documentos (SDP/DDS) |
| **Academia** | trilhas de treinamento, avaliações e certificados |
| **Plataforma** | dashboard, alertas, busca global, workflow, auditoria e RBAC |

---

## Estrutura

```
apps/
├── web/ front-end React/Vite — a aplicação
├── pocketbase/ banco, migrations e hooks de servidor (substrato único)
├── pocketbase-homolog/ instância isolada de homologação
├── site/ site institucional estático, sem dependências
├── design-docs/ documentação navegável do Design System
├── agent-os-core/ kernel de governança do Salutis Agent OS
└── agent-runtime/ runtime dos agentes (IOPS, IESC, ICRM, ICON, IPAD, ISA)

tools/
├── launcher/ orquestrador local com health check
├── portao/ portão de validação
└── seguranca/ varredura de segredo e inspeção de arquivo compactado

scripts/ pb.mjs — consulta ao PocketBase pela linha de comando
docs/ documentação do sistema
assets/ marca institucional usada pelos templates de documento
```

**Regra de sentido único:** `apps/web` nunca importa de `apps/agent-*`. A
plataforma de agentes conhece o produto; o produto não conhece os agentes.

---

## Como rodar

```bash
npm install
npm run dev
```

`npm run dev` sobe o front-end e o PocketBase juntos — a aplicação em
`http://localhost:3001` e o banco em `http://127.0.0.1:8091`.

Pelo Launcher, que faz health check e supervisão dos serviços:

```bash
npm run salutis:start
npm run salutis:status
```

### Comandos

| comando | o que faz |
|---|---|
| `npm run dev` | front-end + PocketBase |
| `npm run build` | build de produção do app e do site |
| `npm run lint` | ESLint |
| `npm run verificar` | portão rápido: varredura de segredo na árvore versionada e dentro de arquivo compactado |
| `npm run validar` | portão completo: o portão rápido mais lint e build |
| `npm run hooks:instalar` | liga o portão rápido no `pre-commit` |
| `npm run salutis` | Launcher (`start`/`stop`/`status`/`diagnose`) |
| `npm run site:dev` | só o site institucional |
| `npm run site:build` | build só do site institucional |

---

## Configuração

Copie `.env.example` para `.env` e preencha. Nenhum `.env` real é versionado, e
nenhum valor de exemplo é uma credencial de verdade.

Para o build de produção, exporte `SALUTIS_AMBIENTE=producao`: nesse modo o
build **falha** se o desafio de segurança do login não estiver configurado com
o Cloudflare Turnstile real, em vez de gerar um artefato que aceita qualquer um.

---

## Documentação

Uma pasta por domínio em `docs/`, cada uma com `README.md`, `ARCHITECTURE.md` e,
quando há fluxo operacional, `WORKFLOW.md`. O índice está em
[docs/README.md](docs/README.md).

---

## Requisitos

- Node.js 22, 23 ou 24 — o campo `engines` aceita `>=22 <25`; o `.nvmrc` e o CI
 fixam a 24, que é a versão de referência
- npm 10 ou superior
- Windows, Linux ou macOS — o Launcher tem integração adicional no Windows
