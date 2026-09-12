# RUNBOOK OPERACIONAL

> Escopo exclusivamente operacional — como qualquer alteração de arquivo é preparada, transmitida, validada e reportada. Não contém nem substitui decisão arquitetural. Decisões arquiteturais ficam em `DECISOES_ARQUITETURAIS.md` e nos ADRs/BPS de cada módulo; este runbook não redefine nenhuma delas.

---

## 1. Objetivo

Garantir que nenhuma alteração de arquivo do repositório seja declarada concluída sem evidência objetiva, obtida por releitura direta do conteúdo persistido — nunca apenas pela confirmação de sucesso emitida por uma ferramenta de escrita/commit.

---

## 2. Fluxo obrigatório para qualquer alteração de arquivos

### 2.1 Preparação
Preparar o conteúdo final da alteração numa cópia própria de trabalho, nunca editando diretamente a cópia local "staged" de um arquivo do dispositivo do usuário como se fosse o arquivo real do repositório.

### 2.2 Transmissão
Enviar o conteúdo preparado e gravá-lo no caminho de destino do repositório.

### 2.3 Validação
Reler o conteúdo diretamente do repositório (não a resposta da ferramenta de transmissão) e comparar com o conteúdo pretendido, conforme as regras de verificação mínima do item 5.

### 2.4 Confirmação
Só depois da validação em 2.3 é permitido declarar a alteração concluída, classificando-a conforme os critérios dos itens 3 e 4.

---

## 3. Critérios para considerar uma alteração concluída

Uma alteração só é **concluída** quando:

- o conteúdo foi transmitido e a ferramenta de escrita não reportou rejeição; **e**
- a releitura direta do repositório (não a resposta da ferramenta) corresponde ao conteúdo pretendido, byte a byte ou por marcador objetivo verificável; **e**
- essa correspondência foi confirmada no número mínimo de releituras exigido pelo item 5 (uma para arquivo novo, duas para arquivo existente).

Só então o arquivo pode ser classificado como **Atualizado** (ou **Criado**, se novo) nos relatórios.

---

## 4. Critérios para considerar uma alteração pendente

Uma alteração é **pendente** quando qualquer uma das condições abaixo ocorrer:

- a ferramenta de escrita reportou rejeição ou erro;
- a releitura do repositório não corresponde ao conteúdo pretendido;
- o número mínimo de releituras exigido (item 5) não foi cumprido;
- qualquer releitura, dentre as exigidas, divergir do conteúdo pretendido — mesmo que uma releitura anterior tenha batido corretamente.

Nesses casos o arquivo é classificado como **Pendente de Persistência**, mesmo que a ferramenta tenha informado sucesso. Não se assume persistência por passagem de tempo nem se tenta regravar automaticamente sem relatar o estado pendente primeiro.

---

## 5. Procedimento obrigatório de validação da persistência

1. Antes de transmitir, calcular hash (ex.: SHA-256) ou registrar tamanho/marcador objetivo do conteúdo pretendido.
2. Transmitir e gravar no destino.
3. Reler o conteúdo diretamente do repositório.
4. **Arquivo novo (CREATE):** uma releitura positiva — hash/conteúdo batendo — já é evidência suficiente.
5. **Arquivo existente (UPDATE):** exigir no mínimo **duas releituras**, em momentos distintos, separadas por ao menos uma chamada de ferramenta não relacionada entre elas. As duas precisam bater com o conteúdo pretendido. Uma única releitura positiva não basta.
6. Se qualquer releitura divergir, classificar como Pendente de Persistência (item 4) e reportar — não reter a informação nem assumir sucesso futuro sem nova verificação.

---

## 6. Formato padrão dos relatórios

Todo relatório de alteração de arquivos deve apresentar, para cada arquivo, exatamente esta tabela:

| Arquivo | Operação | Persistência | Evidência |
|---|---|---|---|

Onde:
- **Operação**: Criado ou Atualizado.
- **Persistência**: Confirmada ou Pendente.
- **Evidência**: trecho/marcador objetivo encontrado na releitura, ou motivo da divergência quando pendente.

Proibido usar apenas "gravado", "commitado" ou "enviado" como evidência de conclusão — esses termos descrevem a transmissão, não a persistência.

---

## 7. Lições aprendidas

- **CREATE pode ser confirmado por releitura** — arquivo novo não tem cache anterior concorrente no mesmo caminho; uma releitura positiva é evidência suficiente.
- **UPDATE somente é considerado concluído após releitura persistida** — já observado caso em que a ferramenta de escrita confirmou sucesso (sem rejeição) e a metadata (tamanho/data) do arquivo já refletia o valor novo, mas o conteúdo relido continuava sendo o anterior à edição, em múltiplas tentativas.
- **Confirmação da ferramenta nunca substitui validação do conteúdo** — resposta de sucesso da gravação e metadata de tamanho/data atualizada podem divergir do conteúdo realmente entregue na releitura; só a releitura do conteúdo é evidência válida.

---

## 8. Checklist operacional obrigatório antes de encerrar qualquer ciclo

- [ ] Todo arquivo alterado neste ciclo tem uma linha na tabela do item 6.
- [ ] Todo arquivo classificado como "Atualizado"/"Criado" tem evidência de releitura registrada (não apenas confirmação de gravação).
- [ ] Todo arquivo existente editado (UPDATE) tem no mínimo duas releituras registradas, em momentos distintos.
- [ ] Nenhum arquivo foi declarado concluído com base só em "gravado"/"commitado"/"enviado".
- [ ] Todo arquivo com releitura divergente está listado como "Pendente de Persistência", não omitido do relatório.
- [ ] Nenhuma cópia local "staged" do dispositivo do usuário foi editada diretamente como se fosse o arquivo real.
- [ ] O ciclo só é encerrado como concluído se a lista de pendências (se houver) estiver explícita no relatório final.
