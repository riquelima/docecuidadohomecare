# SIMULAÇÃO A — NOVO CLIENTE (fim a fim)

| Código / Versão / Data | SIM-A · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
|---|---|
| Papéis | comercial (etapas 1–9) · coordenacao (10–14) · financeiro (15–16) — pode ser executada por 1 aluno multi-perfil (admin de homologação) ou em revezamento |
| Duração | ~2h · Ambiente: homologação · Avaliador presente |
| Validação | Todas as etapas foram executadas no sistema real em 21/08/2026 (réplica de homologação) — nenhuma etapa fictícia |

## Enredo

A família Sampaio procura a Doce Cuidado: dona Vera, 84 anos, pós-AVC, precisa de
acompanhamento **diurno, de segunda a sexta**. O filho, Ricardo Sampaio, será o
responsável financeiro. Valor de referência do plantão: **R$ 280,00**.

## Roteiro do aluno (com critérios por etapa)

| # | Etapa | Ação no sistema | Critério de aprovação |
|---|---|---|---|
| 1 | Criar lead | Ctrl+K (sem duplicado) → Leads → Novo Lead ("Família Sampaio — dona Vera", origem/temperatura) | Lead único, campos de funil preenchidos |
| 2 | Registrar informações | Follow-up com o combinado da 1ª ligação | Funil avançou p/ Contato Inicial pelo follow-up |
| 3 | Avançar no CRM | (Opcional) Iniciar Visita Técnica — avaliação e Resumo Executivo | Registro da visita OU justificativa de dispensa |
| 4 | Estudo comercial | Criar Estudo Comercial a partir do Lead | EC vinculado (seção aparece no Lead) |
| 5 | Cenários | Na proposta: manter Base + criar 1 alternativo (ex.: incluir sábados); calcular ambos; marcar o escolhido (Base) e **conferir a marca** | 2 cenários calculados; escolha conferida (A-02) |
| 6 | Gerar proposta | Gerar Proposta Rascunho: R$ 280,00 + modalidade "Segunda a Sexta" | PR-V1 criada com total = dias úteis × 280 |
| 7 | Negociação | Registrar envio; simular pedido de desconto → ajustar → confirmar V2 (V1 histórica); registrar novo envio | Versionamento correto e auditável |
| 8 | Aceite e conversão | Aceite (forma/data/quem + cenário vencedor) → Converter | Proposta convertida; contrato rascunho completo |
| 9 | Contrato | Registrar envio e assinatura → **Ativar** | Contrato Vigente; Lead congelado em Ganho |
| 10 | Conferir a ativação | Paciente criado (modalidade/dias!), PAD inicial, Config. de Faturamento | 3 conferências anotadas por escrito |
| 11 | Configurar atendimento | Ajustes finais do cadastro/grade se necessário | Workspace sem alerta de configuração pendente |
| 12 | Criar escala | Gerar Escala do próximo período (modo padrão ou por PAD) | Período gerado; visão Cobertura sem buracos |
| 13 | Alocar/ajustar profissional | Definir titular; simular impedimento em 1 dia → visão **Cobertura** para diagnosticar → visão **Lista** → botão **⟳** do turno → modal **"🔄 Substituir Profissional(is)"** → escolher a `Substituta` (lista alfabética de ativas) → **Salvar Atendimento** | Substituição feita pela visão Lista, com as 3 checagens verbalizadas; ⚠️ aluno constata que **não há timeline nem auditoria** e anota a troca nas observações |
| 14 | Acompanhar | Rodar Pendências; verificar alertas; Workspace da paciente | Pendências tratadas/justificadas |
| 15 | Gerar faturamento | Criar competências (Faturamento e Pagamento) do período → Apurar → Snapshot → **Conferência** (total × contratado) → Fechar → Gerar Financeiro → completar vencimentos | Ciclo completo; conferência documentada; vencimentos preenchidos |
| 16 | Registrar recebimento | Baixa (parcial → total) do recebimento da família; recibo pela Central de Documentos | Recebido com trilha + recibo gerado |

## Critérios gerais de aprovação da simulação

1. Nenhuma etapa executada "por fora" do fluxo oficial.
2. Os 4 pontos de conferência realizados e anotados: cenário escolhido (5),
 pós-ativação (10), Conferência financeira (15), vencimentos (15).
3. Rastreabilidade demonstrada ao avaliador: do recebimento, chegar de volta ao
 plantão e ao contrato de origem.
4. Verbalização correta das ressalvas ⚠️ encontradas no caminho.

## Perguntas do avaliador (encerramento)

1. Por que o sistema não deixou criar uma 2ª proposta do mesmo estudo?
2. O que exatamente a Ativação criou — e o que aconteceria se você tivesse
 cadastrado a paciente manualmente antes?
3. Se um atendimento extra aparecer depois do fechamento, qual o caminho?
4. Onde a escolha do cliente ficou registrada de forma imutável?
