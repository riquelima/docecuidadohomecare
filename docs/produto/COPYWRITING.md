# Copywriting — Salutis Care OS

> Padrão de texto para títulos, descrições, labels e comunicação da interface.

---

## Títulos de página

| Módulo | Título na página | Subtítulo (quando houver) |
|----------------|----------------------------|-----------------------------------------------|
| Dashboard | Dashboard | Visão geral da operação |
| Pacientes | Pacientes | Gerencie os pacientes em atendimento |
| Profissionais | Profissionais | Equipe de saúde cadastrada |
| Cuidadoras | Cuidadoras | Equipe de cuidado |
| Escalas | Escalas | Plantões e cobertura |
| Financeiro | Financeiro | Receitas, despesas e pagamentos |
| CRM | CRM | Leads, propostas e clientes em prospecção |
| Contratos | Contratos | Contratos ativos e histórico |
| Documentos | Documentos | Arquivos e anexos dos pacientes |
| Configurações | Configurações | Preferências e configurações do sistema |

---

## Botões de ação padrão

| Ação | Label no botão |
|-------------------|------------------------|
| Criar novo | + Novo [entidade] |
| Editar | Editar |
| Salvar | Salvar |
| Salvar e continuar | Salvar e continuar |
| Cancelar | Cancelar |
| Excluir | Excluir |
| Confirmar exclusão | Sim, excluir |
| Voltar | Voltar |
| Exportar | Exportar |
| Filtrar | Filtrar |
| Buscar | Buscar |
| Limpar filtros | Limpar filtros |
| Ver detalhes | Ver detalhes |
| Fechar | Fechar |

---

## Títulos de modais e drawers

| Ação | Título |
|-----------------------|--------------------------------|
| Criar paciente | Novo Paciente |
| Editar paciente | Editar Paciente |
| Confirmar exclusão | Excluir [Entidade] |
| Visualizar documento | Visualizar Documento |
| Criar plantão | Novo Plantão |
| Editar plantão | Editar Plantão |
| Lançamento financeiro | Novo Lançamento |

---

## Mensagens de estado vazio

| Módulo/lista | Mensagem |
|---------------------|-------------------------------------------------------------|
| Lista de pacientes | "Nenhum paciente encontrado." |
| Lista com filtro | "Nenhum resultado para os filtros aplicados." |
| Documentos | "Nenhum documento anexado." |
| Escalas | "Nenhum plantão encontrado para este período." |
| Financeiro | "Sem lançamentos neste mês." |
| CRM | "Nenhum lead cadastrado ainda." |

---

## Mensagens de confirmação de exclusão

```
Excluir [Entidade]

Tem certeza que deseja excluir [nome/identificador]?
Esta ação não pode ser desfeita.

[Cancelar] [Sim, excluir]
```

---

## Rótulos de status

| Status | Label exibido | Cor |
|----------------|-------------------|--------------|
| Ativo | Ativo | Verde |
| Inativo | Inativo | Cinza |
| Pendente | Pendente | Amarelo |
| Em andamento | Em andamento | Azul |
| Encerrado | Encerrado | Cinza escuro |
| Cancelado | Cancelado | Vermelho |
| Aguardando | Aguardando | Amarelo |

---

## Voz e Tom (fundido de VOICE.md)

> **Conteúdo fundido em:** este documento, a partir de `VOICE.md`. As seções abaixo definem o tom de voz que rege todo o copy catalogado acima.

### Identidade de voz

O Salutis Care OS fala como um **colega experiente e acolhedor** —
não como uma máquina, não como um burocrata.

| Atributo | Significa |
|------------|------------------------------------------------------|
| Humano | Linguagem natural, sem termos técnicos |
| Direto | Diz o que aconteceu e o que fazer, sem rodeios |
| Acolhedor | Não culpa o usuário pelo erro |
| Preciso | Não é vago — informa o que exatamente aconteceu |

### Mensagens de erro

#### ❌ NUNCA usar

```
Erro desconhecido
Fatal Error
Exception occurred
Stack trace:...
Error 500
Undefined is not a function
Network request failed
```

#### ✅ SEMPRE usar

```
Não foi possível salvar as informações.
Verifique sua conexão e tente novamente.

Não foi possível carregar os dados.
Tente atualizar a página.

Email ou senha incorretos.
Tente novamente.

Algo deu errado ao excluir o registro.
Se o problema persistir, entre em contato com o suporte.
```

### Mensagens de confirmação

| Ação | Mensagem |
|---------------------|--------------------------------------------------------------|
| Excluir paciente | "Tem certeza que deseja excluir este paciente? Esta ação não pode ser desfeita." |
| Excluir plantão | "Tem certeza que deseja remover este plantão da escala?" |
| Cancelar contrato | "Tem certeza que deseja cancelar este contrato?" |

### Mensagens de sucesso (Toasts)

| Ação | Toast |
|--------------------|-------------------------------|
| Salvar formulário | "Salvo com sucesso" |
| Criar registro | "Criado com sucesso" |
| Excluir registro | "Excluído com sucesso" |
| Enviar email | "Email enviado" |
| Exportar relatório | "Download iniciado" |
| Copiar | "Copiado" |

### Placeholders e labels

| ❌ Evitar | ✅ Preferir |
|------------------------|----------------------------------|
| "Digite aqui" | "Nome completo" |
| "Campo obrigatório" | "* Obrigatório" |
| "Selecione uma opção" | "Selecione o tipo de contrato" |
| "Data" | "Data de início" |
| "Valor" | "Valor do plantão (R$)" |

### Botões e ações (regras de tom)

| ❌ Evitar | ✅ Preferir |
|-------------------|----------------------------------|
| "OK" | "Confirmar" / "Salvar" |
| "Cancel" | "Cancelar" |
| "Submit" | "Enviar" / "Salvar" |
| "Delete" | "Excluir" |
| "Edit" | "Editar" |
| "Yes" / "No" | "Sim, excluir" / "Não, manter" |

### Estados vazios (Empty States) — regras de tom

| Tela | Mensagem sugerida |
|----------------|-----------------------------------------------------------|
| Lista de pacientes (vazia) | "Nenhum paciente cadastrado ainda. Que tal adicionar o primeiro?" |
| Escalas sem plantões | "Nenhum plantão encontrado para este período." |
| Financeiro sem lançamentos | "Sem lançamentos neste mês." |
| Documentos | "Nenhum documento anexado a este paciente." |

> Nota: a tabela "Mensagens de estado vazio" na seção de Copywriting acima traz a
> redação final adotada em produção; esta tabela (de VOICE.md) documenta a intenção de
> tom original — mantidas ambas para rastreabilidade, sem hierarquia declarada entre
> pequenas diferenças de redação.

### Idioma

- **Sempre em português do Brasil**
- Nunca misturar inglês na interface (exceto termos técnicos sem tradução consagrada)
- Termos técnicos aceitáveis: Dashboard, Status, Email, Login
- Termos proibidos na interface: Error, Cancel, Submit, Delete, Edit, Save
