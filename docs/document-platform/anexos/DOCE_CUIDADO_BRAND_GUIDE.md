# Doce Cuidado — Brand Guide da Biblioteca Documental (DDS v2.0)

> 2026-07-17 · Extraído do logotipo oficial, do Cartão CNPJ e da Ata de Reunião v3.0 ("Padrão corporativo premium — referência da biblioteca", 14/07/2026), que passa a ser o **Golden Layout** oficial da plataforma documental do Salutis Care OS. Este guia não inventa identidade nova — consolida o que já está em produção (a paleta e a tipografia abaixo já existem em `organization_settings.brand_colors`/`brand_typography` desde a migration 121, homologadas na DDS-1) e a estende para cobrir o que o Golden Layout revela e os tokens estruturais ainda não usavam.

---

## 1. Identidade institucional (fonte: Cartão CNPJ + logotipo)

| Campo | Valor |
|---|---|
| Nome fantasia | Doce Cuidado Home Care |
| Razão social | GWF Intermediação e Gestão de Cuidadores LTDA |
| CNPJ | 65.800.822/0001-00 |
| Slogan | "Abraço que acolhe!" |
| Endereço | Rua Abraão Caixe, 430, Compl. 138, Jardim Irajá/Condomínio Itamaraty, CEP 14.020-630, Ribeirão Preto/SP |
| Telefone | (16) 98125-8339 |
| E-mail | comercial@docecuidadohomecare.com.br |

**Nota de dado**: o telefone acima já reflete a correção indicada pelo usuário ((16) 98125-8339, formato celular com 9º dígito) — o Cartão CNPJ oficial da Receita registra `(16) 8125-8339` (sem o 9), e o rodapé do Golden Layout já usa a forma corrigida. O endereço completo (logradouro/número/complemento/bairro/CEP/cidade) hoje **não está preenchido** em `organization_settings.address` (confirmado `null` na homologação da DDS-1) — é o único dado institucional do rodapé oficial que ainda depende de um cadastro manual antes de qualquer documento real poder exibi-lo automaticamente, sem digitação repetida.

## 2. Logotipo

Composição: silhueta de casa (linha navy) com uma pequena chaminé encimada por um coração dourado sólido; dentro da casa, um coração em gradiente teal (metade mais clara à esquerda, mais escura à direita) contendo duas mãos entrelaçadas em contorno branco (motivo de abraço/acolhimento). Abaixo: "Doce Cuidado" em serifada bold navy, "HOME CARE" em versalete navy com tracking largo, e o slogan "Abraço que acolhe!" em dourado.

**Regra de uso**: o logotipo nunca é embutido como imagem no HTML/CSS do documento (data-URI) — é sempre referência de asset resolvida pela Brand Layer (`CompanyTheme.logo.referencia`), conforme já implementado e testado (CT-03, anti-padrão migs 077/085/116). Área de proteção mínima: a altura do coração central, em todos os lados. Nunca distorcer, nunca recolorir o coração/mãos (branco fixo), nunca usar o coração isolado sem a casa em aplicações formais de documento (o conjunto completo é o selo institucional).

## 3. Paleta (tokens já em produção — `brand_colors`, migration 121/134/135)

| Papel | Token da Brand Layer | Hex | Uso observado no Golden Layout |
|---|---|---|---|
| Azul institucional | `colors.primary` | `#1B3C6F` | Barra superior, cabeçalhos de seção, título do documento, cabeçalho de tabelas |
| Azul institucional (escuro) | `colors.primaryDark` | `#0F2645` | Gradiente dos cabeçalhos de seção (base do degradê) |
| Azul institucional (suave) | `colors.primarySoft` | `#E8EEF6` | Fundo das células de rótulo (Identificação da Reunião), callout "Objetivo" |
| Dourado discreto | `colors.secondary` | `#A98547` | Barra superior (metade direita), selo numerado das seções, filete decorativo, slogan |
| Dourado (escuro) | `colors.secondaryDark` | `#7C6234` | Reservado para hover/estado ativo em UI (não aparece impresso) |
| Dourado (suave) | `colors.secondarySoft` | `#F6EFE1` | Fundo do callout "Observações Gerais" (nota) |
| Teal (do logotipo) | `colors.accent` | `#48B0AB` | Reservado ao logotipo — o Golden Layout não usa teal em nenhum elemento textual/tabular, propositalmente (o documento é navy+dourado; teal fica exclusivo da marca) |
| Teal (suave) | `colors.accentSoft` | `#EAF6F5` | Reservado, mesmo racional acima |

**Cinzas e branco** (já existentes como tokens estruturais, família `Colors` — `dds/design-tokens/index.js`, não precisam de criação): `color.surface.page` `#FFFFFF`, `color.surface.block` `#F7F8FA` (zebra de tabela), `color.text.primary` `#232A35`, `color.text.secondary` `#5B6472`, `color.border.default` `#D7DCE3`. O Golden Layout usa exatamente esta escala — nenhum cinza novo foi identificado.

**Vermelho (risco/crítico)** — já existe como `color.state.critical` `#C0392B` / `color.state.critical.soft` `#FBEAE8`, usado no filete esquerdo da tabela "Riscos Identificados". Nenhum token novo necessário.

**Achado relevante**: a paleta pedida no brief ("azul institucional, dourado discreto, cinzas, branco") **já está 100% coberta pelos tokens estruturais e de marca existentes** — não foi necessário criar nenhuma cor nova para cobrir o Golden Layout.

## 4. Tipografia

| Papel | Token | Fonte | Tamanho (token existente) |
|---|---|---|---|
| H1 (título do documento) | `typography.brand.heading` + `typography.size.display` | Nimbus Roman (serif) | 22pt |
| H2 (cabeçalho de seção numerada) | idem + `typography.size.title` | Nimbus Roman | 10.4pt (documento); usar `display`/`title` conforme hierarquia da página de rosto vs. corpo |
| H3 (subtítulo) | `typography.size.subtitle` | Nimbus Roman | 10.6pt |
| H4 (rótulo de subseção) | `typography.size.body` + peso forte | Nimbus Sans | 9.8pt |
| Corpo | `typography.brand.body` + `typography.size.body` | Nimbus Sans | 9.8pt |
| Labels (rótulos de tabela/campo) | `typography.size.caption` | Nimbus Sans, versalete, tracking largo | 7.8pt |
| Observações / nota | `typography.size.caption` | Nimbus Sans itálico (texto de encerramento) ou Nimbus Roman itálico (citação) — o Golden Layout usa serifada itálica para o parágrafo de encerramento, diferente do corpo comum em sans | 7.8–9.8pt conforme contexto |
| Rodapé | `typography.size.footnote` | Nimbus Sans | 6.9pt |

**Achado relevante**: a escala tipográfica pedida (H1-H4, corpo, labels, observações, rodapé) **já existe quase inteiramente** na família `Typography` dos Design Tokens (9 tamanhos definidos). O único ajuste de nomenclatura recomendado é formalizar, neste Brand Guide, qual token serve H1/H2/H3/H4 — os tokens já existiam sem esse mapeamento explícito por "H-nível", só por papel semântico (`display`/`title`/`subtitle`/`body`/`caption`/`footnote`/`tabular`). Nenhum tamanho novo foi necessário.

## 5. Ícones — família única

O Golden Layout usa exatamente **um** elemento icônico fora do logotipo: o selo numerado circular dourado à esquerda de cada cabeçalho de seção (círculo sólido dourado, número branco centralizado, serifado). Não há nenhum outro ícone no documento de referência.

**Decisão de família para a biblioteca (extensão, não invenção solta)**: qualquer ícone novo introduzido em templates futuros (ex.: um ícone de "assinatura eletrônica validada", um ícone de "confidencial") deve seguir a mesma gramática visual do selo de seção — formas geométricas simples (círculo/linha), traço único, sem gradiente, cor sólida em `color.brand.secondary` (dourado) para elementos de destaque institucional ou `color.text.secondary` (cinza) para elementos neutros/utilitários. Nunca misturar um estilo de ícone "outline fino" com outro "sólido preenchido" no mesmo documento — o Golden Layout usa preenchimento sólido, então essa é a regra da família. Ver `16_BRAND_ASSETS/selo-numerado-secao.svg` e `16_BRAND_ASSETS/icone-confidencial.svg` (especimes originais criados nesta Sprint, ver `16_BRAND_ASSETS/README.md` para a regra de uso — são peças de documentação, nunca imagem embutida em documento real).

## 6. Ilustrações e elementos gráficos

Nenhuma ilustração ou imagem de banco aparece no Golden Layout — a elegância vem inteiramente de tipografia, espaçamento e blocos de cor sólida, não de arte decorativa. **Recomendação para a biblioteca**: manter essa disciplina — documentos corporativos (contrato, ata, recibo) não devem ganhar ilustrações decorativas; reservar qualquer elemento gráfico ilustrativo (ex.: para a Cover de uma Proposta Comercial, que já é `variante: 'comercial'` na Component Library) a composições geométricas minimalistas na paleta oficial, nunca fotografia ou ícone de banco de imagens — consistente com a marca d'água em rede neural já usada na Sidebar do produto (`Sidebar.jsx`), que é um bom precedente de "ilustração geométrica própria" a seguir.

## 7. Elementos gráficos reutilizáveis identificados no Golden Layout

| Elemento | Descrição visual | Já existe como token/componente? |
|---|---|---|
| Barra superior bicolor | Filete fino no topo da página, navy (~70%) → dourado (~30%), sem transição suave (dois blocos sólidos) | Novo — não existe hoje na Master Layout/Design Tokens; ver gap analysis |
| Filete divisório sob o cabeçalho | Linha navy fina, largura total | `border.brand.strong`/`border.block.subtle` já cobrem |
| Selo numerado de seção | Círculo dourado + número branco serifado | Novo (refinamento do `Section`, ver Etapa de implementação) |
| Barra de metadados com acento lateral | Bloco com cabeçalho navy, corpo claro, acento vertical dourado na borda esquerda | Novo componente — `MetadataBar` (ver gap analysis) |
| Callout com acento lateral colorido | Fundo suave + acento vertical (azul=informativo, dourado/creme=nota, vermelho=risco) | Já existe — `Callout` (tipos `info`/`nota`/`atencao`/`critico`), zero mudança necessária |
| Linhas de assinatura duplas lado a lado | Duas linhas horizontais com rótulo centralizado abaixo | Já existe — `SignatureBlock` (`layoutGrupo: 'lado-a-lado'`) |
| Rodapé em duas colunas | Coluna esquerda: logo + razão social + CNPJ; coluna direita: endereço + telefone, alinhados à direita | Já existe — `DocFooter`, zero mudança necessária |

---

Este Brand Guide é a referência oficial para toda a biblioteca documental do Salutis Care OS a partir do DDS v2.0 (ver `DDS2_COMPONENT_GAP_ANALYSIS.md` para a decisão componente a componente, e `ADR-012` para o registro formal desta evolução MINOR do Design System).
