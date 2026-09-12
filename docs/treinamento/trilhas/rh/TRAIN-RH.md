# TRILHA RH — TRAIN-RH (módulos 01–02 + guias)

| Metadados | |
|---|---|
| Código / Versão / Data | TRAIN-RH · 1.0.0 · 21/08/2026 |
| Perfil | rh (executa) · coordenacao · admin |
| Pré-requisitos | Trilha 00 |
| Avaliação | [AVAL-RH](../../avaliacoes/AVAL-RH.md) · [EX-RH](../../exercicios/EX-RH.md) |

## TRAIN-RH-01 — Cadastro e ciclo do profissional (1h)

**Tela:** `Assistência → Profissionais` (`/cuidadoras`, SCR-OPS-005).

### GUIA-RH-001 — Cadastrar/atualizar profissional
1. **Novo Profissional** (ou ✏ na linha).
2. Preencha com atenção aos campos que a operação e o financeiro consomem:
 - **Profissão** (cuidador, técnico de enfermagem, enfermeiro, fisioterapeuta,
 nutricionista) e **classificação** (Cuidadora Diurna/Noturna, Folguista,
 Plantonista, Técnico de Enfermagem) — influenciam alocação;
 - **Tipo de contrato** (CLT/Autônomo/PJ), dados pessoais e de contato;
 - **Status** — a chave do ciclo: profissional **inativo não deve ser escalado**
 (⚠️ o sistema aceita hoje — a trava é o processo de RH: inativou, avise a
 coordenação para revisar a escala futura da pessoa).
3. Salvar e conferir pela busca.
4. **Financeiro do profissional:** garanta com o financeiro a **configuração de
 pagamento** (valor por plantão/hora) — sem ela o profissional aparece na Saúde
 do Sistema e o pagamento do período não calcula.
 *Não fazer:* duplicar cadastro (Ctrl+K antes); "excluir" profissional com
 histórico (inative — o histórico de plantões/pagamentos é patrimônio da empresa).

## TRAIN-RH-02 — Documentos do profissional (45 min)

**Telas:** `Documentos → Anexos` (SCR-DOC-004) · `Documentos → Novo` / `Modelos`.

O RH usa o ecossistema documental único do sistema (não há módulo paralelo):

### GUIA-RH — Documentos na prática
1. **Arquivos do profissional** (RG, certificados, comprovantes, contratos
 assinados digitalizados): `Documentos → Anexos` → entidade **Profissionais** →
 selecionar a pessoa → enviar arquivo com categoria correta. É o dossiê digital.
2. **Documentos institucionais de RH** (declarações, termos — conforme modelos
 publicados): `Documentos → Novo` (wizard) → escolher o modelo → conferir os
 dados → gerar; o resultado fica em **Gerados** com código único.
3. **Modelos**: o perfil rh tem **gestão completa** no Document Studio
 (criar/editar/versionar/publicar/arquivar) — ver
 [TRAIN-DOC-02](../documentos/TRAIN-DOC.md).
 ⚠️ Assinatura digital com validade jurídica **não está implementada** (o bloco
 de assinatura é visual) — colha assinaturas pelo processo físico/externo da
 empresa e anexe o comprovante.

**LGPD no RH:** dados de profissionais também são dados pessoais — mesmas regras
do TRAIN-ONB-03 (need-to-know, nada de cópias fora do sistema, anexos na entidade
certa).
