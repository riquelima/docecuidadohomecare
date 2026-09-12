# ROTEIROS — Documentos, Administração e Integração (VIDEO-DOC-001..003 · ADM-001..003 · FIM-001)

> Convenções: ver ROTEIROS-ONB.md.

---

## VIDEO-DOC-001 — Gerar um documento oficial (5 min · 6 perfis · Básico)

**Telas:** SCR-DOC-001/002/003.

1. **Introdução** — NARRAÇÃO: "Documento oficial não nasce no editor de texto:
 nasce de um modelo, com dados reais, e fica arquivado com código."
2. **Aprendizado** — A ordem que o wizard "Gerar Documento" impõe; conferência
 antes de gerar; onde o documento vai parar.
3. **Contexto** — NARRAÇÃO: "O wizard tem três etapas — Origem, Detalhes e
 Confirmação — e uma ordem que ele impõe: primeiro a **origem**, depois o
 **registro**, e só então o **tipo de documento**. Ele cruza um modelo publicado
 com uma entidade real e preenche tudo sozinho. O que ele ainda não faz é mostrar
 uma prévia antes de gerar; por isso a conferência é sua."
4. **Navegação** — [TELA: Documentos → Novo; o wizard **"Gerar Documento"** abre na
 **Etapa 1 de 3 — Origem**, com um único campo visível: **`Origem do Documento *`**
 (Contrato · Proposta · Em branco); escolher **Contrato** e ver os campos seguintes
 aparecerem — **`Contrato *`** e, por último, **`Tipo de Documento *`**] NARRAÇÃO:
 "Se o campo que você procura não aparece, quase sempre é porque a Origem do
 Documento ainda não foi escolhida: é ela que faz o resto do formulário existir.
 Na origem Proposta não há essa terceira escolha — o modelo vem da própria origem;
 na origem Em branco o wizard pede direto o Modelo, e o documento sai com os
 campos vazios para preencher à mão depois de imprimir."
5. **Execução** — NARRAÇÃO: "⚠️ Duas atenções nesta versão: não há preview antes
 de gerar, e o seletor de contrato mostra só o número, sem o nome do paciente.
 Confira o número duas vezes — documento gerado não se apaga, fica no arquivo."
 [TELA: **Próximo** → etapa **Detalhes**, com o `Título do Documento` (opcional —
 em branco, o sistema gera o título) e os campos extras do modelo → etapa
 **Confirmação**; gerar; documento abre; mostrar código TIPO-AAAA-NNNNN]
 "Clique duplo não duplica — o sistema protege."
6. **Resultado** — Documento em Gerados, com código único e rastreável.
7. **Erros comuns** — Gerar com a entidade errada (conferir!); esperar validade
 jurídica do bloco de assinatura (⚠️ é visual — assinatura real segue o processo
 externo; DOCX é nativo, PDF é rasterizado).
8. **Encerramento** — "Gerado e arquivado. O arquivo e os anexos são o próximo tema."

## VIDEO-DOC-002 — Gerados e Anexos (4 min · 6 perfis · Básico)

**Telas:** SCR-DOC-003/004.

1. **Introdução** — NARRAÇÃO: "Dois arquivos diferentes: o que o sistema produz, e
 o que o mundo entrega para a gente guardar."
2. **Aprendizado** — Consultar Gerados; montar dossiês em Anexos.
3. **Contexto** — NARRAÇÃO: "Gerados é o cartório: cada documento com seu código.
 Anexos é o dossiê: arquivos enviados — RG, laudos, comprovantes — vinculados à
 entidade certa."
4. **Navegação** — [TELA: Gerados; busca/filtros; visualizar] [TELA: Anexos;
 entidade → registro → enviar arquivo com categoria].
5. **Execução** — NARRAÇÃO: "A regra dos anexos é vínculo e categoria: documento
 do paciente na entidade paciente, do profissional na entidade profissional —
 o dossiê também aparece na aba Documentos do Workspace."
6. **Resultado** — Nada em pasta pessoal; tudo localizável (inclusive pela busca).
7. **Erros comuns** — Anexar na entidade errada; guardar documento de paciente
 fora do sistema (LGPD).
8. **Encerramento** — "Arquivo sob controle. Quem mantém os modelos, vem comigo."

## VIDEO-DOC-003 — Modelos: Studio e Biblioteca (6 min · admin/coord/rh · Avançado)

**Telas:** SCR-DOC-005/006.

1. **Introdução** — NARRAÇÃO: "Os modelos são a fonte de todos os documentos —
 mantê-los bem é padronizar a empresa inteira."
2. **Aprendizado** — Capacidades por perfil; editar/versionar/publicar/arquivar;
 Biblioteca de Componentes.
3. **Contexto** — NARRAÇÃO: "Todos os perfis documentais entram na mesma tela de
 Modelos; o que muda é o poder: gestão completa para administração, coordenação
 e RH; consulta e histórico para financeiro e comercial; pré-visualização para a
 enfermagem."
4. **Navegação** — [TELA: Documentos → Modelos; um modelo aberto no Studio].
5. **Execução** — NARRAÇÃO: "O ciclo do modelo: rascunho, publicado, arquivado —
 não existe exclusão definitiva; aposentar é arquivar. Alteração relevante gera
 versão, com histórico consultável. Na Biblioteca ficam os blocos reutilizáveis
 — cabeçalhos, cláusulas: editar um bloco afeta todo modelo que o usa."
 [TELA: publicar; ver o modelo aparecer no wizard]
6. **Resultado** — Catálogo de modelos versionado e publicado com intenção.
7. **Erros comuns** — ⚠️ Dois editores no mesmo modelo podem se sobrescrever
 (combine quem edita); despublicar modelo em uso sem avisar as áreas.
8. **Encerramento** — "Base documental viva e governada."

---

## VIDEO-ADM-001 — Usuários e perfis (5 min · admin · Intermediário)

**Telas:** SCR-ADM-001.

1. **Introdução** — NARRAÇÃO: "Toda a segurança do sistema começa num cadastro bem
 feito de usuário."
2. **Aprendizado** — Criar usuário com os cinco campos obrigatórios; escolher
 perfil pelo menor privilégio; desligamento.
3. **Contexto** — NARRAÇÃO: "Oito perfis, cada um com a descrição oficial na
 própria tela. A regra é dar o que a função exige — 'admin para facilitar' é o
 erro que destrói a rastreabilidade."
4. **Navegação** — [TELA: Configurações → aba Usuários → **`Novo Usuário`**].
5. **Execução** — [TELA: preencher os cinco obrigatórios — `Nome *`, **`CPF *`**,
 **`Celular *`**, **`Cargo *`** e `E-mail *` (CPF e Celular formatam enquanto se
 digita) —, a `Senha *` (mínimo 8 caracteres) e o `Perfil de Acesso`, que já vem
 em Visualização; **`Criar Usuário`**] ⚠️ NARRAÇÃO: "São cinco campos
 obrigatórios, e três deles pegam quase todo mundo de surpresa: CPF, Celular e
 Cargo. Faltando qualquer um, o sistema recusa com 'Nome completo, CPF, Cargo,
 Celular e E-mail são obrigatórios' e não grava nada — junte os dados ANTES de
 abrir o formulário. Cargo não é enfeite: é o campo que documenta, dentro do
 sistema, por que aquele perfil foi concedido. O padrão é Visualização, o menor
 privilégio; elevar é decisão consciente. No desligamento, desative — nunca
 exclua: a autoria histórica das ações permanece. E lembre: o servidor impede que
 alguém eleve o próprio papel; troca de perfil é ato do administrador — mas essa
 troca **não** fica na aba Auditoria, então formalize por fora quem autorizou,
 quando e por quê."
6. **Resultado** — Acesso correto, reversível, e a concessão registrada onde ela de
 fato fica: fora do sistema.
7. **Erros comuns** — Contas compartilhadas de setor; admin distribuído; ⚠️ contar
 com a aba Auditoria para reconstituir quem concedeu qual acesso.
8. **Encerramento** — "Pessoas certas, poderes certos."

## VIDEO-ADM-002 — Sistema e Motor de Escalas (6 min · admin · Avançado)

**Telas:** SCR-ADM-002/003/006.

1. **Introdução** — NARRAÇÃO: "Aqui mora a identidade da empresa e a estrutura da
 operação."
2. **Aprendizado** — Tema Global × Personalizar; Perfis/Módulos; catálogos do
 Motor de Escalas.
3. **Contexto** — NARRAÇÃO: "O Tema Global define a identidade visual para todos;
 o Personalizar de cada usuário só mexe no conforto individual. Perfis ajustam
 permissões e comportamentos; Módulos ligam e desligam áreas."
4. **Navegação** — [TELA: aba Sistema; aba Perfis; aba Motor de Escalas].
5. **Execução** — NARRAÇÃO no Motor de Escalas: "Turnos, tipos de atendimento,
 tipos e regras de escala — mudar um catálogo muda a geração de escala da
 empresa inteira: trate como mudança de processo, com comunicação e
 treinamento. ⚠️ E não use a variante 24x48: está no catálogo, mas o gerador
 não a implementa nesta versão."
6. **Resultado** — Estrutura configurada com consciência de impacto.
7. **Erros comuns** — Mexer em catálogo em produção sem comunicar; confundir
 branding com preferência pessoal.
8. **Encerramento** — "Estrutura firme. Falta o seguro de tudo: backup e saúde."

## VIDEO-ADM-003 — Backup, Auditoria e Saúde (6 min · admin · Avançado)

**Telas:** SCR-ADM-004/005/007.

1. **Introdução** — NARRAÇÃO: "Três rotinas que ninguém vê — até o dia em que
 salvam a empresa."
2. **Aprendizado** — Rotina de backup; leitura da Auditoria; Saúde do Sistema no
 escopo certo.
3. **Contexto** — NARRAÇÃO: "Backup antes de qualquer operação de risco e em
 rotina; restauração só com plano e janela — o procedimento completo foi
 certificado. E a Auditoria: ela é o painel 'Log de alterações' das
 **configurações** — dados da empresa, tema global, preferências por perfil,
 reset e importação —, não a trilha de todos os atos de administração. Revise
 periodicamente, e sabendo o que cabe ali."
4. **Navegação** — [TELA: aba Backup/Restauração; aba Auditoria; Saúde do Sistema].
5. **Execução** — [TELA: aba **Auditoria** → filtro **`Filtrar por tipo`** →
 escolher **`Usuário`** e mostrar a lista **vazia**] ⚠️ NARRAÇÃO: "Esta origem
 existe no filtro e nunca é escrita: criar, editar ou excluir usuário não deixa
 registro nenhum aqui. A lista volta vazia sempre — o vazio não é informação sobre
 o que aconteceu com os acessos. O registro de quem concedeu acesso a quem é o que
 você fizer fora do sistema, com data, autorizador e motivo."
 NARRAÇÃO na Saúde: "São dezessete verificações de integridade de
 DADOS — contratos sem configuração, registros órfãos. ⚠️ Duas expectativas
 corretas: ela não monitora servidor nem infraestrutura; e, acima de quinhentos
 registros, subconta — em base grande, trate como amostra sinalizadora. Rode
 semanalmente e após grandes movimentações; encaminhe os achados."
6. **Resultado** — Dados segurados, ações rastreadas, integridade vigiada.
7. **Erros comuns** — Backup "quando lembrar"; tratar a Saúde como monitor de
 servidor; ⚠️ concluir que "ninguém mexeu em usuário" porque a Auditoria filtrada
 por Usuário voltou vazia.
8. **Encerramento** — "Governança completa. Sistema em boas mãos."

---

## VIDEO-FIM-001 — Jornada completa: do lead ao caixa (8 min · todos · Síntese)

**Telas:** sequência SIM-A (SCR-COM-001→011, SCR-OPS-006/008, SCR-FIN-002/004/005).

1. **Introdução** — NARRAÇÃO: "Uma família liga pedindo atendimento. Oito minutos
 depois, você terá visto o caminho inteiro — do primeiro alô ao dinheiro em
 conta."
2. **Aprendizado** — A esteira completa em ação, com os pontos de conferência.
3. **Contexto** — NARRAÇÃO: "Cada área verá o seu pedaço — e, principalmente, o
 que entrega para a próxima."
4–5. **Navegação + Execução** — [TELA em sequência, narração de ligação]:
 Lead criado → follow-up (funil anda) → Estudo Comercial → cenários calculados →
 escolha do cliente conferida ⚠️ → proposta V1 → envio registrado → aceite com
 vencedor → conversão → contrato → assinatura → **Ativação** (cliente + paciente
 + PAD + config criados) → conferência pós-ativação ⚠️ → escala gerada →
 cobertura diagnosticada na visão Cobertura → falta resolvida na visão Lista pelo
 botão ⟳ (escolha manual da substituta, ⚠️ sem ranking e sem timeline; anotada
 nas observações) → mês virou: competências criadas → apuração →
 **Conferência** ⚠️ → fechamento → geração (recebimento por
 cliente, pagamento por profissional com adiantamento abatido) → vencimentos
 completados ⚠️ → baixas → Fluxo de Caixa e Dashboard refletindo tudo.
6. **Resultado** — NARRAÇÃO: "Nenhum dado digitado duas vezes; nenhuma decisão sem
 rastro; nenhum valor sem origem no plantão real."
7. **Erros comuns** — NARRAÇÃO: "Os quatro pontos de conferência que separam uma
 operação profissional de um retrabalho: cenário escolhido antes do aceite;
 cadastro e config depois da ativação; Conferência antes do fechamento;
 vencimentos depois da geração."
8. **Encerramento** — NARRAÇÃO: "Este é o Salutis Care OS operando como uma só
 esteira. Bem-vindo à operação."
