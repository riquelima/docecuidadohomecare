# FAQ — Perguntas Frequentes · Salutis Care OS

| Código / Versão / Data | TRAIN-FAQ-001 · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003) |
|---|---|

## Acesso e navegação

**1. Esqueci minha senha / quero trocar.**
Peça ao administrador (Configurações → Usuários). Nunca use a conta de um colega.

**2. Todas as telas ficaram zeradas do nada. Perdi os dados?**
Não — quase sempre é **sessão expirada** (o sistema hoje não avisa — ressalva
conhecida). Saia (seu nome → Sair) e entre de novo. Não lance nada em tela zerada.

**3. Uma tela que deveria ser minha abre vazia.**
Para alguns perfis há divergência conhecida entre a permissão da tela e a da API
(ex.: enfermagem × propostas) — a tela abre, os dados não vêm. Confirme com o
administrador antes de concluir que "não há dados".

**4. Como acho rapidamente um paciente/contrato/documento?**
**Ctrl+K** (Busca Global). Também é a checagem anti-duplicidade antes de cadastrar.

**5. O sino mostra "9+". São só 9 alertas?**
Não — o badge satura em 9+. O número real está na tela **Alertas**.

## Comercial

**6. Criei o Estudo Comercial e quero outra proposta do mesmo estudo.**
Não existe segunda proposta ativa por EC (**1 EC = 1 proposta ativa**, travado no
servidor). Trabalhe versões da proposta existente.

**7. O cliente mudou de ideia sobre o cenário depois do aceite.**
A decisão aceita é imutável (decision_id). Mudança agora = **Aditivo** (nova
decisão comercial).

**8. Posso reabrir um Lead cancelado?**
Hoje não (definitivo). `Perdido` pode voltar para negociação. Na dúvida, marque
como perdido, não cancelado.

**9. Ativei o contrato. Preciso cadastrar o paciente?**
Não — a Ativação **já criou** Cliente, Paciente, PAD e a regra de faturamento. Seu
trabalho é **conferir** (modalidade/dias do paciente e a config financeira).

## Operação

**10. A cuidadora atendeu 3 pacientes no mesmo turno. Quantos plantões pago?**
**1 plantão** (Cuidadora + Data + Turno). Os 3 registros são atendimentos de
pacientes, não 3 plantões.

**11. O sistema deixou eu escalar uma profissional inativa. Está certo?**
Não — é comportamento com ressalva (não bloqueia hoje). Verifique o status antes
de escalar; inativação deve disparar revisão da escala futura da pessoa.

**12. Faltou profissional amanhã. O que faço?**
Dois passos, em duas visões diferentes. **Diagnosticar:** Escala → visão
**Cobertura**, que classifica os pacientes em Coberto / Parcialmente Coberto / Sem
Cobertura / Sem Configuração — ⚠️ ela **não tem botão de ação e as linhas não são
clicáveis**. **Agir:** volte à visão **Lista**, ache a data e clique no botão
**⟳** da célula do turno ("Substituir diurno", ou "Atribuir diurno" se estiver
vazio); no modal **"🔄 Substituir Profissional(is)"** escolha o campo
**`Substituta`** e **Salvar Atendimento**.
⚠️ **Não existe** botão "Solicitar Cobertura" nem ranking de candidatas: a lista é
alfabética, com **todas as ativas**, e as checagens (ativa? sem conflito? sem 24h
em duas casas?) são suas. Conflito real o servidor recusa no salvamento.
⚠️ A troca **não gera timeline nem auditoria**, e um turno que estava **vazio** é
gravado como **`titular`** — escreva a substituição nas observações do
atendimento. Nunca resolva "por fora" do sistema: a escala e o pagamento saem
errados.

**13. Por que não recebi alerta de um plantão descoberto?**
Limitação atual: o alerta só dispara quando o registro do dia está com os **dois**
turnos vazios; buraco isolado não alerta. A fonte da verdade é a visão
**Cobertura**, conferida diariamente.

**14. Preciso corrigir um atendimento de um mês já fechado.**
Os campos financeiros estão bloqueados de propósito (competência fechada). Fale
com o financeiro: **competência de ajuste** ou **reabertura auditada**.

**15. Registrei óbito/alta. E a escala futura?**
O sistema cancela os atendimentos futuros automaticamente. Não crie novos
manuais para esse paciente (hoje o sistema aceitaria — não faça) e revise a
agenda das profissionais liberadas.

## Financeiro

**16. Fechei a competência. O dinheiro "entrou"?**
Não — fechar **congela o valor apurado**. A entrada é registrada em
**Recebimentos** (pendente → parcial → recebido), no ritmo real do cliente.

**17. Gerei o financeiro e os recebimentos nasceram sem vencimento.**
Comportamento atual conhecido: complete a **data de vencimento** imediatamente
após gerar — sem isso o alerta de "vencido" dispara no mesmo dia e vira ruído.

**18. O valor apurado de um contrato de valor fixo veio maior que o contratado.**
Ressalva **crítica** conhecida (P0): atendimentos **fora da grade contratada**
distorcem a apuração de contrato fixo. NÃO feche: confira na tela **Conferência**,
trate os dias extras com a gestão e reapure.

**19. Cliquei duas vezes em "Gerar Financeiro". Dupliquei?**
Não — a geração é idempotente (o sistema responde "já gerado"). Confirmado em
certificação.

**20. Paguei adiantamento à profissional. Preciso descontar na mão?**
Não — a geração do pagamento do período **abate automaticamente** os adiantamentos
lançados. Confira o valor final na tela Pagamentos.

**21. O widget do topo diz "Recebimentos previstos: R$ 0,00", mas tenho contas a
receber.**
O rótulo engana (ressalva conhecida): o widget mostra o realizado de lançamentos
criados **hoje**. Use **Fluxo de Caixa**/**Recebimentos** para números.

## Documentos

**22. Gerei o documento com o contrato errado.**
O seletor mostra só o número do contrato (sem nome — ressalva). Gere novamente com
o correto; o gerado errado fica no arquivo (não há exclusão) — registre a
observação. Confira SEMPRE antes de confirmar.

**23. Quero excluir um modelo antigo.**
Não existe exclusão definitiva de modelos — **Arquivar** (sai do wizard, preserva
histórico).

**24. A assinatura no documento vale juridicamente?**
O bloco de assinatura é **visual**. Assinatura com validade segue o processo
físico/externo da empresa; anexe o comprovante ao registro.

## Administração

**25. Posso dar perfil admin para agilizar?**
Não. Menor privilégio sempre — cada função tem seu perfil. Auditoria e LGPD
dependem disso.

**26. A Saúde do Sistema diz que está tudo OK; então o servidor está saudável?**
A Saúde audita **dados** (17 checks de integridade), não infraestrutura. Servidor/
backup são rotina própria do administrador.

**27. Como sei o que mudou no sistema/treinamento?**
Treinamento: a versão no cabeçalho de cada documento. Sistema: comunicados da
gestão + versão no rodapé.
