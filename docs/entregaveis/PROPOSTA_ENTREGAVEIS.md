# Proposta de Entregáveis — Cuidado Home Care (Salutis Care OS)

Este documento detalha o escopo, arquitetura operacional e os fluxos dos 5 entregáveis planejados para a evolução e escala do sistema **Cuidado Home Care**.

---

## 1. Roadmap Geral dos 5 Entregáveis

```mermaid
flowchart TD
    classDef e1 fill:#e0f2fe,stroke:#0284c7,stroke-width:2px,color:#0369a1
    classDef e2 fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#b45309
    classDef e3 fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#6d28d9
    classDef e4 fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#15803d
    classDef e5 fill:#ffe4e6,stroke:#e11d48,stroke-width:2px,color:#be123c

    subgraph E1 [ENTREGÁVEL 1: Estabilização, Infraestrutura e Segurança — R$ 500]
        D1[Deploy em Produção] --> B1[Correção de Bugs Iniciais]
        B1 --> M1[Primeira Adaptação Mobile]
        M1 --> T1[Testes de Estresse & Sanity Tests]
        T1 --> S1[Auditoria de Segurança & Vulnerabilidades]
    end
    class E1,D1,B1,M1,T1,S1 e1

    subgraph E2 [ENTREGÁVEL 2: Automações do Sistema Operacional]
        A1[Mapeamento dos Gargalos de Home Care] --> A2[Automação de Escalas & Furo de Plantão]
        A2 --> A3[Check-in/Check-out Georreferenciado]
        A3 --> A4[Disparo de Boletim Diário para Famílias]
        A4 --> A5[Fechamento de Plantões e Folha das Cuidadoras]
    end
    class E2,A1,A2,A3,A4,A5 e2

    subgraph E3 [ENTREGÁVEL 3: Integração de APIs Externas]
        I1[Gateway de Pagamento: PIX / Boleto / Recorrência]
        I2[API Oficial de WhatsApp: Mensageria & Alertas]
        I3[Assinatura Eletrônica de Contratos & PAD]
        I1 --- I2 --- I3
    end
    class E3,I1,I2,I3 e3

    subgraph E4 [ENTREGÁVEL 4: Bateria de Testes Finais e Refino Mobile]
        F1[Testes E2E de Ponta a Ponta] --> F2[Otimização UX Mobile Cuidadoras & Família]
        F2 --> F3[Testes de Regressão & Homologação Final]
    end
    class E4,F1,F2,F3 e4

    subgraph E5 [ENTREGÁVEL 5: Máquina de Marketing, Atendimento & Vendas]
        MK1[Anúncios Segmentados Meta Ads / Google] --> MK2[Agente de Triagem com IA no WhatsApp]
        MK2 --> MK3[Automação de Postagens & Conteúdo Educativo]
        MK3 --> MK4[Analytics & Otimização do Custo por Paciente]
    end
    class E5,MK1,MK2,MK3,MK4 e5

    S1 --> E2
    A5 --> E3
    E3 --> E4
    E4 --> E5
```

---

## 2. Detalhamento do Entregável 1: Estabilização e Segurança (R$ 500)

* **Deploy em Produção:** Publicação do frontend React/Vite e do backend PocketBase em ambiente de produção com alta disponibilidade e HTTPS.
* **Correção de Bugs:** Estabilização de fluxos críticos de cadastro, login e navegação.
* **Primeira Adaptação Mobile:** Garantia de layout responsivo para smartphones (resolução de quebras de tabela e formulários).
* **Testes de Estresse & Sanity Tests:** Validação da carga simultânea no banco de dados e testes de fumaça nas rotas vitais do sistema.
* **Auditoria de Segurança:** Varredura de credenciais expostas, políticas de acesso RBAC e proteção contra injeções ou acessos não autorizados a prontuários.

---

## 3. Detalhamento do Entregável 2: Proposta de Automações Internas

Em uma operação de Home Care, o maior custo e risco estão em **falhas de comunicação de plantão, furos de escala e retrabalho no fechamento financeiro**. As automações propostas para o sistema cobrem:

1. **Prevenção Ativa de Furo de Escala:**
   * Notificação automática via WhatsApp 24h antes do plantão para a cuidadora confirmar presença.
   * Se não houver confirmação em até 4 horas, o sistema alerta a coordenação e já consulta cuidadoras suplentes com o perfil do paciente.
2. **Check-in Georreferenciado (GPS/Geofence):**
   * A cuidadora registra a chegada pelo celular. Se o horário passar em 15 minutos sem registro no local do paciente, a coordenação recebe alerta imediato.
3. **Boletim Diário Assistencial para os Familiares:**
   * Ao finalizar o plantão (check-out), o sistema compila o relatório diário (alimentação, humor, medicações) e dispara um resumo limpo no WhatsApp do responsável financeiro/familiar. Reduz em mais de 70% as ligações de ansiedade da família para a agência.
4. **Alerta de Sinais Vitais Críticos:**
   * Caso a cuidadora insira uma aferição fora da faixa (ex: pressão 18/10 ou saturação < 90%), o sistema dispara notificação de emergência para a enfermagem de retaguarda.
5. **Fechamento de Plantão e Faturamento Automático:**
   * Cruzamento automático de horas confirmadas vs horas contratadas, gerando a prévia da folha da cuidadora e a fatura do cliente sem planilhas manuais.

---

## 4. Detalhamento do Entregável 3: Integração de APIs

* **Gateway de Pagamento (Asaas / Iugu / Mercado Pago):**
  * Geração automática de PIX, boleto e cartão de crédito recorrente para as famílias dos pacientes, com régua de cobrança automática (lembrete antes do vencimento e aviso amigável de cobrança).
* **API de WhatsApp (Evolution API / Z-API / Meta Cloud API):**
  * Conexão do sistema com o WhatsApp para envio de alertas operacionais, confirmações de escala e boletins diários.
* **Assinatura Eletrônica (ZapSign / ClickSign):**
  * Envio do contrato de prestação de serviços e Plano de Atenção Domiciliar (PAD) para assinatura digital com validade jurídica no celular do cliente.

---

## 5. Detalhamento do Entregável 4: Bateria de Testes Finais & Refinamento Mobile

* **Testes E2E (End-to-End):** Simulação de ponta a ponta: entrada do lead -> contratação -> escala -> execução de plantão -> faturamento.
* **Mobile First para Campo:** Refinamento da interface para cuidadores (botões grandes, facilidade de preenchimento com uma mão e comportamento PWA).
* **Homologação:** Treinamento e validação assistida com a equipe do cliente.

---

## 6. Detalhamento do Entregável 5: Máquina de Marketing, Atendimento e Vendas

* **Agente de IA no WhatsApp:**
  * Atendimento 24/7 de famílias que buscam home care (normalmente momentos de urgência após alta hospitalar).
  * Triagem clínica básica (idade do paciente, nível de dependência, necessidades de sondas/oxigênio) e agendamento da visita de avaliação.
* **Automação de Redes Sociais & Conteúdo:**
  * Criação de calendário, flyers e copies orientadas para a dor da família (como cuidar de idosos com Alzheimer, segurança do paciente em casa, prevenção de quedas).
* **Tráfego Pago (Meta Ads & Google Ads):**
  * Campanhas focadas em raio geográfico na área de atendimento da agência.
* **Facebook Analytics & Otimização de Conversão:**
  * Acompanhamento do Custo por Lead (CPL) e Custo por Contrato Fechado, realimentando a inteligência dos anúncios com dados reais do sistema.
