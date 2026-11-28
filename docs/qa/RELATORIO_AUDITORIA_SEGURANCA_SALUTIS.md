# Relatório de Auditoria de Segurança e Proteção de Dados
**Sistema:** Salutis Care OS  
**Domínio de Produção:** https://www.salutiscareos.com.br/  
**Ambiente Tecnológico:** Supabase PostgreSQL (RLS), Edge Functions, React SPA, Vercel Edge Network  
**Data da Avaliação:** 28 de novembro de 2026  
**Classificação:** Auditoria de Segurança de Código e Infraestrutura (OWASP Top 10)

---

## 1. Resumo Executivo para a Diretoria e Clientes

Este documento apresenta a análise de segurança realizada no sistema **Salutis Care OS**. O objetivo deste trabalho foi verificar se o sistema possui vulnerabilidades que poderiam permitir acesso indevido a dados de pacientes, vazamento de prontuários, manipulação financeira ou invasão por agentes maliciosos.

A avaliação seguiu as melhores práticas internacionais de segurança da informação (OWASP Top 10 e diretrizes da LGPD para dados de saúde). O sistema foi examinado em todas as suas camadas: o código do aplicativo web, a comunicação de rede, os mecanismos de autenticação com proteção anti-robôs, as funções na nuvem e o banco de dados.

### Resultado Geral da Auditoria

O sistema apresenta uma arquitetura sólida com **Defesa em Profundidade**. Todas as 94 tabelas de dados possuem regras de isolamento rígidas (**Row Level Security - RLS**) no banco de dados. Não foram encontrados vazamentos de senhas no código versionado, nem brechas de injeção direta de comandos no banco.

Durante a inspeção técnica, identificamos oportunidades de reforço na camada de cabeçalhos de rede HTTP, na política de restrição de robôs de busca e na blindagem de links externos. Essas correções foram implementadas diretamente no código, validadas na bateria de testes e publicadas neste ciclo.

```mermaid
flowchart TD
    subgraph Camada1["1. Entrada do Usuário e Rede"]
        A["Navegador do Usuário / Celular"] --> B["Vercel Edge Network (HTTPS + HSTS)"]
        B --> C["Cabeçalhos de Segurança (CSP, Anti-Clickjacking, Anti-Sniffing)"]
    end

    subgraph Camada2["2. Autenticação e Proteção Anti-Robô"]
        C --> D["Tela de Login (/login)"]
        D --> E["Desafio Cloudflare Turnstile (Anti-Força Bruta)"]
        E --> F["Supabase Auth (Criptografia de Senhas + Sessão JWT)"]
    end

    subgraph Camada3["3. Aplicação e Lógica de Negócio"]
        F --> G["Painel Salutis Care OS (React SPA)"]
        G --> H["Sanitização com DOMPurify (Anti-XSS)"]
        G --> I["Edge Functions com Verificação de Perfil Admin"]
    end

    subgraph Camada4["4. Banco de Dados e Isolamento de Dados"]
        I --> J["PostgreSQL com Row Level Security (RLS)"]
        J --> K["Separação por Perfil: Admin, Coordenação, Financeiro, Enfermagem"]
        J --> L["Proteção Imutável de Histórico e Auditoria"]
    end
```

---

## 2. Diagnóstico Técnico por Categoria de Segurança

### 2.1. Controle de Acesso aos Dados (Row Level Security - RLS)
* **Como funciona:** O Row Level Security é a barreira máxima no banco de dados. Mesmo que alguém tente fazer uma consulta direta, o próprio banco PostgreSQL verifica quem é o usuário autenticado e qual é o seu perfil de acesso antes de entregar qualquer linha.
* **Diagnóstico:** As 94 tabelas migradas possuem RLS ativado (`ENABLE ROW LEVEL SECURITY`). Nenhum usuário anônimo consegue ler ou alterar registros de pacientes, escalas, prontuários ou financeiro. As funções auxiliares de verificação de permissões (`current_user_role` e `is_agent`) foram construídas com proteção `SECURITY DEFINER` e caminho de busca fixado em `search_path = public`, eliminando riscos de desvio de privilégios.
* **Situação:** **Aprovado e Seguro.**

### 2.2. Proteção contra Injeção de Dados (SQL Injection)
* **Como funciona:** Ocorre quando um invasor insere comandos de banco de dados em campos de texto (como busca de paciente ou senha) tentando burlar a validação.
* **Diagnóstico:** O sistema não utiliza concatenação manual de SQL em rotas de usuário. Todas as operações passam pela biblioteca do Supabase e pelo parser de filtros, que utiliza parâmetros tipados e sanitização de caracteres especiais (`postgrestEscapeScalar` e `bindPocketBaseFilter`).
* **Situação:** **Aprovado e Seguro.**

### 2.3. Proteção contra Execução de Scripts Maliciosos (Cross-Site Scripting - XSS)
* **Como funciona:** Acontece quando um texto gravado por um usuário mal-intencionado contém código JavaScript que é executado no navegador de outro usuário.
* **Diagnóstico:** O sistema utiliza a biblioteca `DOMPurify` de forma centralizada em [sanitizarHtml.js](file:///Users/teste/Documents/Projetos%20Sistemas/Cuidado%20Home%20Care/apps/web/src/lib/sanitizarHtml.js). Ela remove automaticamente scripts (`<script>`), manipuladores de evento (`onerror`, `onload`) e proíbe formulários falsos (`<form>`, `<input>`) dentro de componentes visuais.
* **Situação:** **Aprovado e Seguro.**

### 2.4. Proteção contra Ataques de Força Bruta no Login (Cloudflare Turnstile)
* **Como funciona:** Invasores frequentemente utilizam listas automatizadas de senhas para tentar adivinhar acessos administrativos repetidamente.
* **Diagnóstico:** A tela de login integra o desafio de segurança Cloudflare Turnstile. A validação do token é feita no backend via Edge Function `captcha-validate`, operando no modo *fail-closed* (se a chave secreta não estiver presente ou a validação falhar, o acesso é sumariamente bloqueado).
* **Situação:** **Aprovado e Seguro.**

### 2.5. Funções Administrativas na Nuvem (Edge Functions)
* **Como funciona:** Operações sensíveis, como criar ou excluir usuários do sistema, não podem ser feitas pelo cliente diretamente no banco.
* **Diagnóstico:** A Edge Function `admin-users` exige token de autenticação válido (`Authorization: Bearer`), consulta a linha do autor no banco e só permite as ações `create` e `delete` caso o perfil do solicitante seja comprovadamente `admin`. Usuários com outros papéis recebem erro de autorização HTTP 403.
* **Situação:** **Aprovado e Seguro.**

---

## 3. Vulnerabilidades e Oportunidades Identificadas e Corrigidas

Durante a varredura, encontramos 3 pontos de melhoria defensiva na infraestrutura e nos arquivos de entrega. Todos foram corrigidos no código e validados:

| Vulnerabilidade / Fragilidade | Risco Identificado | Ação Corretiva Implementada | Status Atual |
| :--- | :--- | :--- | :--- |
| **Ausência de Cabeçalho HSTS e CSP no Vercel** | Sem HSTS, navegadores poderiam aceitar conexões HTTP sem criptografia caso o usuário digitasse o endereço sem HTTPS. Sem CSP, scripts externos não autorizados poderiam ser carregados caso houvesse falha em alguma biblioteca de terceiros. | Adicionados cabeçalhos de proteção estrita em `vercel.json`: `Strict-Transport-Security` (2 anos + includeSubDomains + preload), `Content-Security-Policy` completo, `Permissions-Policy` (bloqueando sensores) e `X-XSS-Protection`. | **Corrigido no código** |
| **Indexação de Telas Internas no robots.txt** | O arquivo `robots.txt` permitia leitura indiscriminada (`Allow: /`), o que poderia fazer com que buscadores como Google indexassem links de telas administrativas internas. | O arquivo `robots.txt` foi reconfigurado com regras de `Disallow` explícitas para `/dashboard`, `/pacientes`, `/escala`, `/financeiro`, `/configuracoes`, `/saude-sistema` e `/prontuarios`. | **Corrigido no código** |
| **Proteção de Link Externo (Reverse Tabnabbing)** | Um link para visualização de anexo acadêmico em `AcademiaAdminPage.jsx` abria nova aba (`target="_blank"`) com `rel="noreferrer"`, sem a declaração explícita `noopener`. | O atributo foi ajustado para `rel="noopener noreferrer"`, garantindo que a página aberta não tenha referência ao objeto `window.opener` da aba principal. | **Corrigido no código** |

---

## 4. Detalhamento das Correções no Código

### 4.1. Configuração de Cabeçalhos em `vercel.json`

O arquivo de configuração de borda [vercel.json](file:///Users/teste/Documents/Projetos%20Sistemas/Cuidado%20Home%20Care/vercel.json) recebeu as seguintes diretivas obrigatórias de segurança:

1. **Strict-Transport-Security (HSTS):** `max-age=63072000; includeSubDomains; preload`
   * Garante que o navegador do usuário só aceitará se comunicar com o domínio via HTTPS criptografado.
2. **Permissions-Policy:** `camera=(), microphone=(), geolocation=(), payment=(), usb=()`
   * Bloqueia o uso de câmera, microfone, sensores de localização e conexões USB pelo navegador dentro da aplicação.
3. **Content-Security-Policy (CSP):**
   * Delimita com exatidão de onde a aplicação pode carregar scripts (próprio domínio e Cloudflare Turnstile), estilos (Google Fonts e próprio), conexões de banco e realtime (`*.supabase.co` e websockets) e consultas de CEP (`viacep.com.br`).
4. **X-Frame-Options:** `DENY`
   * Impede que o Salutis Care OS seja aberto dentro de um iframe em outro site, neutralizando ataques de sequestro de clique (Clickjacking).
5. **X-Content-Type-Options:** `nosniff`
   * Impede que o navegador interprete arquivos com tipos MIME trocados.

### 4.2. Proteção de Rastreamento em `apps/web/public/robots.txt`

O arquivo [robots.txt](file:///Users/teste/Documents/Projetos%20Sistemas/Cuidado%20Home%20Care/apps/web/public/robots.txt) foi configurado para permitir a indexação apenas das páginas institucionais públicas do site (`/` e `/site/`), bloqueando qualquer tentativa de indexação dos painéis autenticados do sistema operacional de Home Care.

---

## 5. Validação com Testes Automatizados

Após a aplicação das correções, a suíte de testes de integridade, estrutura e segurança foi executada:

* **Varredura de Segredos no Repositório:** Aprovada (`a arvore versionada esta limpa de segredo`). Nenhum token, senha de banco ou chave privada consta nos arquivos versionados.
* **Higienização de HTML:** Aprovada (`todo HTML injetado no DOM passa por sanitizacao`).
* **Testes de Permissão e CRUD no Banco:** Aprovados (21 de 21 testes unitários e de integração com o Supabase com 0 falhas).
* **Compilação de Produção (Vite Build):** Concluída com sucesso gerando o pacote em `dist/apps/web` sem erros de importação ou scripts órfãos.

---

## 6. Recomendações Operacionais para o Cliente

A segurança de uma aplicação em nuvem é um processo contínuo que envolve também as práticas do dia a dia da equipe:

1. **Gestão de Perfis de Acesso (RBAC):** Mantenha cada colaborador estritamente no perfil correspondente à sua função (ex.: utilizar perfil `coordenacao` para alocação de cuidadores e `financeiro` para pagamentos, reservando o perfil `admin` para os gestores responsáveis).
2. **Desativação Imediata de Acessos:** Ao desligar um colaborador ou profissional de saúde, desative o usuário correspondente imediatamente na aba de **Configurações > Usuários**.
3. **Senhas Seguras:** Estimule o uso de senhas com no mínimo 10 caracteres, combinando letras maiúsculas, números e símbolos especiais.
4. **Proteção de Credenciais:** Nunca compartilhe logins de administradores por aplicativos de mensagem ou e-mails abertos.

O sistema encontra-se auditado, protegido com regras ativas no banco de dados, blindado na borda com cabeçalhos modernos e pronto para operação segura.
