# Princípios de UX — Salutis Care OS

> Regras de experiência do usuário que devem ser respeitadas em toda implementação.

---

## Regra dos 3 cliques

> Qualquer informação deve estar acessível em no máximo 3 cliques a partir do menu.

| Destino | Caminho máximo |
|-----------------------------|-------------------------------------|
| Escala do dia | Menu → Escalas → (já está lá) |
| Ficha de um paciente | Menu → Pacientes → Clica no paciente |
| Pagamento de cuidadora | Menu → Financeiro → Cuidadoras |
| Contrato ativo | Menu → Contratos → Clica no contrato |

---

## Tabelas

Todo módulo com lista de registros deve ter:

- [ ] Campo de busca (filtro em tempo real ou via API)
- [ ] Ordenação por coluna (ao menos por nome/data)
- [ ] Estado vazio com mensagem amigável
- [ ] Paginação ou scroll infinito para > 50 registros
- [ ] Skeleton de carregamento (nunca deixar a tabela em branco piscando)

---

## Ações destrutivas

Toda ação irreversível deve seguir este fluxo:

```
Usuário clica em "Excluir"
 ↓
Modal de confirmação aparece
 ↓
"Tem certeza? Esta ação não pode ser desfeita."
 ↓
[Cancelar] [Sim, excluir]
```

- Botão de confirmação na cor `destructive`
- Botão cancelar em destaque menor
- Nunca excluir com um único clique

---

## Loading states

| Situação | Como implementar |
|---------------------------|-----------------------------------------------|
| Carregando página/dados | Skeleton (não spinner de página inteira) |
| Salvando formulário | Botão "Salvando..." + spinner + disabled |
| Carregando select/combo | Placeholder "Carregando..." |
| Upload de arquivo | Barra de progresso |
| Operação em background | Toast discreto: "Processando..." |

---

## Formulários

- Labels sempre visíveis (nunca apenas placeholder)
- Campos obrigatórios sinalizados (asterisco ou "Obrigatório")
- Erro exibido abaixo do campo específico, não apenas no topo do form
- Botão de submit sempre no fim do formulário
- `Tab` segue ordem lógica (top-to-bottom, left-to-right)
- Enter salva em formulários simples (modal/drawer)

---

## Feedback de ações

| Ação | Feedback |
|----------------|---------------------------------------------|
| Salvar | Toast: "Salvo com sucesso" |
| Excluir | Toast: "Excluído com sucesso" |
| Erro | Toast de erro OU mensagem inline no form |
| Copiar texto | Toast: "Copiado" |
| Export/Download | Toast: "Download iniciado" |

---

## Navegação por teclado

Toda tela deve funcionar sem mouse:

- `Tab` navega entre campos e botões
- `Enter` confirma / submete
- `Esc` fecha modais e drawers
- `Space` ativa checkboxes e toggles
- Foco visível em todos os elementos interativos

---

## Responsividade

| Breakpoint | Adaptação esperada |
|------------|-----------------------------------------------------------|
| Mobile | Menu colapsado, cards empilhados, tabelas com scroll |
| Tablet | Menu lateral estreito, layout de 2 colunas quando possível |
| Desktop | Layout completo, sidebar expandida |

---

## Estados que nunca podem ficar sem tratamento

- **Empty state**: toda lista vazia deve ter mensagem + ação sugerida
- **Error state**: todo erro de API deve ser exibido de forma legível
- **Loading state**: todo fetch deve ter skeleton ou spinner
- **Disabled state**: campos bloqueados devem ser visualmente distintos
