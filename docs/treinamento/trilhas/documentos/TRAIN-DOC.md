# TRILHA DOCUMENTOS — TRAIN-DOC (módulos 01–03 + guias)

| Metadados | |
|---|---|
| Código / Versão / Data | TRAIN-DOC · 1.0.0 · 21/08/2026 |
| Perfil | Transversal: admin, coordenacao, rh (gestão completa de modelos) · financeiro, comercial (consulta+versões+preview) · enfermagem (consulta+preview) |
| Pré-requisitos | Trilha 00 |
| Avaliação | [AVAL-DOC](../../avaliacoes/AVAL-DOC.md) · [EX-DOC](../../exercicios/EX-DOC.md) |

O menu **Documentos** é o ecossistema documental único do sistema:
**Novo** (gerar) · **Modelos** (Document Studio) · **Gerados** (arquivo) ·
**Anexos** (arquivos por entidade). Não existem caminhos paralelos.

## TRAIN-DOC-01 — Gerar documentos (1h)

**Telas:** `Documentos → Novo` (wizard — SCR-DOC-001/002) · `Documentos → Gerados`
(SCR-DOC-003).

### GUIA-DOC-001 — Gerar um documento oficial
1. `Documentos → Novo` — o assistente de geração abre.
2. Escolha o **modelo** (apenas modelos **publicados** aparecem).
3. Selecione a **entidade de origem** (contrato, paciente…) — os dados reais
 preenchem o documento automaticamente.
 ⚠️ O assistente **não mostra preview antes de gerar**, e o seletor de contrato
 exibe **apenas o número** (sem o nome do paciente) — GL002-UX-003. **Confira o
 número/da entidade com atenção** antes de confirmar.
4. **Confirmar e gerar** (duplo clique não duplica — protegido). O documento nasce
 com código único `TIPO-AAAA-NNNNN` e fica em **Gerados**.
5. Em **Gerados**: visualizar, imprimir, exportar. **DOCX** tem geração nativa;
 **PDF** é gerado por rasterização (fidelidade menor que o DOCX — DOC-004);
 assinatura no documento é **bloco visual**, sem validade de assinatura
 eletrônica (DOC-001) — assinaturas reais seguem o processo externo da empresa.

## TRAIN-DOC-02 — Modelos: Document Studio e Biblioteca (1h)

**Telas:** `Documentos → Modelos` (`/document-studio`, SCR-DOC-005) ·
`Biblioteca de Componentes` (`/biblioteca-componentes`, SCR-DOC-006 — acesso pelo
Studio/link direto).

Todos os 6 perfis documentais entram na **mesma tela** de Modelos; o que muda são
as **capacidades**: **gestão completa** (criar, editar, **versionar**, **publicar**,
**arquivar**) = admin, coordenacao, rh; **ver histórico de versões** = + financeiro
e comercial; **preview** (preencher formulário e gerar exemplo) = + enfermagem.

### GUIA-DOC-003 — Manter modelos (quem tem gestão)
1. **Criar/editar** o modelo no Studio (conteúdo + placeholders de dados).
2. **Versionar**: alterações relevantes geram nova versão (histórico consultável).
3. **Publicar** para disponibilizar no wizard "Novo"; **Arquivar** para retirar de
 uso (não existe exclusão definitiva de modelo — arquivar é o caminho).
4. **Biblioteca de Componentes**: blocos reutilizáveis (cabeçalhos, cláusulas,
 assinaturas) usados pelos modelos — edite com consciência de que vários modelos
 podem consumir o mesmo bloco.
 ⚠️ Edição simultânea do mesmo modelo por 2 pessoas pode sobrescrever
 silenciosamente (DOC-002) — combine quem edita.
 *Não fazer:* despublicar/arquivar modelo em uso sem avisar as áreas; criar
 modelos duplicados em vez de versionar.

## TRAIN-DOC-03 — Anexos (30 min)

**Tela:** `Documentos → Anexos` (SCR-DOC-004) — o DMS do sistema: arquivos
(uploads) vinculados a **entidades** (pacientes, profissionais, contratos…), com
categorias.

### GUIA-DOC-002 — Anexar corretamente
1. `Documentos → Anexos` → escolha a **entidade** e o registro (a pessoa/contrato).
2. Envie o arquivo com **categoria** correta e descrição curta.
3. Consulta posterior: pelo próprio Anexos ou pela aba **Documentos** do Workspace
 do paciente.
 *Não fazer:* guardar documentos de pacientes/profissionais em pastas pessoais
 (LGPD — TRAIN-ONB-03); anexar na entidade errada (dossiê vira labirinto).

## Onde os documentos encontram os processos

| Processo | Documento típico | Caminho |
|---|---|---|
| Proposta enviada | Documento da proposta | Novo (modelo comercial) a partir da proposta |
| Contrato assinado | Contrato de prestação de serviços | Novo (modelo contratual) a partir do contrato · aba Documentos do contrato |
| PAD vigente | Plano assistencial formal | Novo (modelo assistencial) a partir do paciente |
| Recebimento baixado | Recibo | Novo (modelo financeiro) |
| Dossiê do profissional | RG, certificados, termos | Anexos (entidade Profissionais) |
