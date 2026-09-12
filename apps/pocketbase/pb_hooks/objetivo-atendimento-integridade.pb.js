/// <reference path="../pb_data/types.d.ts" />
//
// objetivo-atendimento-integridade.pb.js
// ============================================================================
// SDP-PO-006 §6.2/§6.4 — Checkpoint 1 (ajustes obrigatórios do PO, 2026-08-10),
// item "Proteger o espelho de versão" + validação de `tipo_conteudo`.
//
// O QUE ESTE HOOK FAZ (6 responsabilidades, 2 collections)
// ----------------------------------------------------------------------------
// `modelos_objetivo_atendimento`:
//   1. Valida (fail-closed, BLOQUEIA a escrita) a consistência entre
//      `tipo_conteudo` e `texto_singular`/`texto_plural`:
//        - `texto_publicado`  → `texto_singular` NÃO pode ser vazio.
//        - `complemento_estruturado` → `texto_singular` E `texto_plural`
//          DEVEM ser vazios (nenhum texto fictício, marcador ou espaço —
//          checkpoint 1 do PO). O conteúdo real deste tipo é composto em
//          tempo de emissão pela aplicação (fora de escopo aqui).
//   2. Quando um registro é salvo com `status = "publicado"`, rebaixa
//      automaticamente para `"inativo"` qualquer OUTRO registro do MESMO
//      `codigo` que estivesse `"publicado"` — garante no máximo 1 versão
//      vigente por família (pré-requisito de dados para "o combo mostra
//      só a versão vigente"; o filtro de combo em si é UI, fase posterior).
//      Roda em `onRecordAfter*Success` (side-effect em OUTROS registros,
//      só depois que o registro atual está de fato persistido — mesmo
//      raciocínio de `alerta-escala.pb.js`).
//
// `leads`:
//   3. `objetivo_atendimento_versao` é SEMPRE recalculado a partir da
//      relação `objetivo_atendimento_id` (nunca aceito do cliente) — "sem
//      edição manual, nunca diverge" (checkpoint 1 do PO). Se a relação
//      estiver vazia, a versão é limpa junto; se houver relação, o espelho
//      SEMPRE recebe a versão real do modelo relacionado.
//   4. Em UPDATE, a validação comercial anterior
//      (`objetivo_atendimento_complemento_validado_por`/`..._validado_em`) é
//      limpa automaticamente quando QUALQUER um destes mudar em relação ao
//      valor persistido anterior: `paciente_nome` (identificação atual do
//      paciente — decisão do PO no ajuste final: "mesmo sendo um Lead de
//      paciente único, esse é o campo atual de identificação do paciente";
//      NENHUMA lista de pacientes foi criada), `objetivo_atendimento_id`, ou
//      `objetivo_atendimento_complemento` — OU [SDP-PO-012/013, 2026-08-11]
//      quando o MESMO modelo (`objetivo_atendimento_id` inalterado) tiver
//      uma versão atual (`modelos_objetivo_atendimento.versao`, recarregada
//      do banco a cada write, nunca aceita do cliente) diferente da versão
//      que estava persistida no Lead antes deste write — publicar uma nova
//      versão do mesmo registro de modelo invalida qualquer validação feita
//      sob a versão anterior, do mesmo jeito que trocar de modelo invalida.
//   5. Consistência residual: se o modelo selecionado (via
//      `objetivo_atendimento_id`) não for `tipo_conteudo = "complemento_estruturado"`
//      (inclui o caso de nenhum modelo selecionado), `objetivo_atendimento_complemento`
//      E a validação são limpos incondicionalmente — nunca fica complemento
//      nem validação residual "pendurados" num objetivo que não os usa.
//      Aplicado em CREATE e em UPDATE.
//   6. [SDP-PO-006 Checkpoint 2 — correção autorizada pelo PO em 2026-08-10;
//      reforçada por SDP-PO-007 em 2026-08-10 — autoria/data não falsificáveis;
//      reforçada de novo por SDP-PO-009 em 2026-08-10 — rejeição de estado
//      final ASSIMÉTRICO, ver bloco dedicado em cada handler abaixo]
//      Uma TRANSIÇÃO para o estado "validado" (o cliente enviando
//      `objetivo_atendimento_complemento_validado_por`/`..._validado_em` com
//      valor não vazio, quando esse valor está de fato mudando em relação ao
//      persistido anterior — usado só como SINAL de intenção, nunca como
//      valor final gravado, ver abaixo) só é aceita quando:
//        a) o usuário está autenticado E tem perfil `comercial`/`admin` (ou é
//           superusuário) — nunca confia em nada enviado pelo cliente, só no
//           contexto autenticado real da requisição (`e.auth`);
//        b) o modelo selecionado é `complemento_estruturado` (defesa em
//           profundidade — o item 5 acima já garante isso estruturalmente);
//        c) `objetivo_atendimento_complemento`, após `trim()`, não é vazio.
//      Um resave que NÃO altera validado_por/validado_em (ex.: perfil sem
//      permissão editando outro campo de um Lead já validado) não é uma
//      transição e passa sem checagem — sem regressão para o fluxo comum.
//      Reduzir/limpar a validação (voltar a vazio) nunca é bloqueado.
//
//      AUTORIA E DATA NUNCA SÃO ACEITAS DO CLIENTE (SDP-PO-007): mesmo após
//      passar pelas 3 checagens acima, os valores finais gravados em
//      `validado_por`/`validado_em` são SEMPRE recalculados pelo servidor a
//      partir de `e.auth` (nome/e-mail/id do usuário autenticado da própria
//      requisição) e do relógio do servidor (`new DateTime()`, sem
//      argumento = "agora") — o que o cliente mandou nesses dois campos é
//      usado apenas para detectar a INTENÇÃO de validar, nunca persistido
//      como veio. Fecha duas falhas: (i) um perfil autorizado atribuir a
//      validação a OUTRO usuário só por saber o nome dele; (ii) uma data
//      arbitrária (passada ou futura) forjada pelo cliente. Por construção,
//      os dois campos são sempre escritos juntos pelo mesmo bloco — nunca
//      existe um gravado sem o outro (sem estado parcial/contraditório).
//
// DECISÃO DO PO (ajuste final, 2026-08-10): a modelagem de múltiplos
// pacientes fica para a etapa em que Cenário/Proposta for integrado —
// nenhuma lista de pacientes foi inventada em `leads` nesta rodada.
// `paciente_nome` (campo único já existente) é o gatilho de invalidação
// aceito para esta etapa.
//
// ⚠️ RESTRIÇÃO DE ESCOPO DO JSVM (lição de BUG-006, ver
// `bloqueio-conflito-escala.pb.js`/`seguranca-role-guard.pb.js`)
// ----------------------------------------------------------------------------
// Cada callback roda em VM ISOLADA sem acesso ao escopo de topo deste
// arquivo. Tudo que um handler usa está declarado DENTRO dele (nada de
// função helper compartilhada no topo) e todo `catch` de handler usa apenas
// literais e a própria variável de erro.
//
// POSTURA EM CASO DE ERRO INTERNO: FAIL-CLOSED
// ----------------------------------------------------------------------------
// Se qualquer validação/lookup deste hook não puder ser concluída com
// certeza, a operação é NEGADA (mesma decisão de `seguranca-role-guard.pb.js`
// e `bloqueio-conflito-escala.pb.js`).
// ============================================================================

// ── 1. modelos_objetivo_atendimento — validação tipo_conteudo × textos ──────
onRecordCreateRequest((e) => {
  try {
    const tipo = e.record.get('tipo_conteudo');
    const singular = e.record.get('texto_singular') || '';
    const plural = e.record.get('texto_plural') || '';

    if (tipo === 'texto_publicado' && singular.trim() === '') {
      throw new BadRequestError('texto_singular é obrigatório quando tipo_conteudo = "texto_publicado".');
    }
    if (tipo === 'complemento_estruturado' && (singular.trim() !== '' || plural.trim() !== '')) {
      throw new BadRequestError('Modelos "complemento_estruturado" não podem ter texto_singular/texto_plural preenchidos (o conteúdo vem do Complemento do Lead).');
    }
  } catch (err) {
    if (err && err.status) throw err;
    console.error('[objetivo-atendimento-integridade] erro na validação tipo_conteudo (CREATE): ' + (err && err.message ? err.message : String(err)));
    throw new BadRequestError('Não foi possível validar tipo_conteudo/textos do modelo de objetivo. Operação bloqueada por segurança.');
  }
  e.next();
}, 'modelos_objetivo_atendimento');

onRecordUpdateRequest((e) => {
  try {
    const tipo = e.record.get('tipo_conteudo');
    const singular = e.record.get('texto_singular') || '';
    const plural = e.record.get('texto_plural') || '';

    if (tipo === 'texto_publicado' && singular.trim() === '') {
      throw new BadRequestError('texto_singular é obrigatório quando tipo_conteudo = "texto_publicado".');
    }
    if (tipo === 'complemento_estruturado' && (singular.trim() !== '' || plural.trim() !== '')) {
      throw new BadRequestError('Modelos "complemento_estruturado" não podem ter texto_singular/texto_plural preenchidos (o conteúdo vem do Complemento do Lead).');
    }
  } catch (err) {
    if (err && err.status) throw err;
    console.error('[objetivo-atendimento-integridade] erro na validação tipo_conteudo (UPDATE): ' + (err && err.message ? err.message : String(err)));
    throw new BadRequestError('Não foi possível validar tipo_conteudo/textos do modelo de objetivo. Operação bloqueada por segurança.');
  }
  e.next();
}, 'modelos_objetivo_atendimento');

// ── 2. modelos_objetivo_atendimento — supersede automático ao publicar ─────
onRecordAfterCreateSuccess((e) => {
  try {
    const status = e.record.get('status');
    if (status === 'publicado') {
      const codigo = e.record.get('codigo');
      const outrosPublicados = $app.findRecordsByFilter(
        'modelos_objetivo_atendimento',
        'codigo = {:codigo} && status = "publicado" && id != {:id}',
        '-created', 50, 0,
        { codigo: codigo, id: e.record.id }
      );
      outrosPublicados.forEach((r) => {
        r.set('status', 'inativo');
        $app.save(r);
        console.log('[objetivo-atendimento-integridade] versão anterior rebaixada a inativo: codigo=' + codigo + ' id=' + r.id);
      });
    }
  } catch (err) {
    console.error('[objetivo-atendimento-integridade] erro ao rebaixar versões anteriores (CREATE): ' + (err && err.message ? err.message : String(err)));
  }
  e.next();
}, 'modelos_objetivo_atendimento');

onRecordAfterUpdateSuccess((e) => {
  try {
    const status = e.record.get('status');
    if (status === 'publicado') {
      const codigo = e.record.get('codigo');
      const outrosPublicados = $app.findRecordsByFilter(
        'modelos_objetivo_atendimento',
        'codigo = {:codigo} && status = "publicado" && id != {:id}',
        '-created', 50, 0,
        { codigo: codigo, id: e.record.id }
      );
      outrosPublicados.forEach((r) => {
        r.set('status', 'inativo');
        $app.save(r);
        console.log('[objetivo-atendimento-integridade] versão anterior rebaixada a inativo: codigo=' + codigo + ' id=' + r.id);
      });
    }
  } catch (err) {
    console.error('[objetivo-atendimento-integridade] erro ao rebaixar versões anteriores (UPDATE): ' + (err && err.message ? err.message : String(err)));
  }
  e.next();
}, 'modelos_objetivo_atendimento');

// ── 3+4+5+6. leads — espelho de versão + validação comercial do complemento ─
onRecordCreateRequest((e) => {
  try {
    // 3. Espelho de versão — sempre recalculado, nunca aceito do cliente.
    const modeloId = e.record.get('objetivo_atendimento_id');
    let modelo = null;
    if (!modeloId) {
      e.record.set('objetivo_atendimento_versao', null);
    } else {
      try {
        modelo = $app.findRecordById('modelos_objetivo_atendimento', modeloId);
      } catch (err) {
        modelo = null;
      }
      if (!modelo) {
        throw new BadRequestError('objetivo_atendimento_id não corresponde a um modelo de objetivo existente.');
      }
      e.record.set('objetivo_atendimento_versao', modelo.get('versao'));
    }

    // 5. Consistência residual — só complemento_estruturado pode ter
    // complemento/validação. Em CREATE, qualquer coisa que não seja
    // complemento_estruturado começa limpa (não há "residual anterior" a
    // preservar numa criação).
    const tipoConteudo = modelo ? modelo.get('tipo_conteudo') : null;
    if (tipoConteudo !== 'complemento_estruturado') {
      e.record.set('objetivo_atendimento_complemento', '');
      e.record.set('objetivo_atendimento_complemento_validado_por', '');
      e.record.set('objetivo_atendimento_complemento_validado_em', null);
    }

    // 6. Validação comercial do complemento (Checkpoint 2) — em CREATE não
    // existe "estado anterior": qualquer validado_por/validado_em não vazio
    // enviado já é, por definição, uma tentativa de transição para o estado
    // validado, e precisa das mesmas garantias descritas no cabeçalho do
    // arquivo (item 6) e replicadas em detalhe no handler de UPDATE abaixo.
    //
    // BUG-006b (mesma lição de `alerta-escala.pb.js`): `.get()` num campo
    // `date` devolve um `types.DateTime` proxiado pela JSVM — NÃO uma
    // string, NÃO `null` — mesmo quando o valor persistido é "vazio"
    // (comprovado ao vivo: um `!== ''` ingênuo aqui bloqueava incorretamente
    // TODO objetivo comum, porque o objeto DateTime nunca é `===''`). Usa-se
    // `.isZero()` (método próprio do tipo) para checar vazio.
    const validadoPorFinalCreate = e.record.get('objetivo_atendimento_complemento_validado_por') || '';
    const validadoEmObjCreate = e.record.get('objetivo_atendimento_complemento_validado_em');
    const validadoEmVazioCreate = !validadoEmObjCreate || (typeof validadoEmObjCreate.isZero === 'function' && validadoEmObjCreate.isZero());

    // SDP-PO-009: rejeita estado final ASSIMÉTRICO (um dos dois campos
    // preenchido, o outro vazio) — checado sobre os valores finais já
    // normalizados acima, ANTES de decidir autorização ou sobrescrever
    // autoria/data. Sem isto, um payload que só preenche um dos dois campos
    // (ex.: só validado_por, por bug do cliente ou chamada direta de API)
    // seria tratado como tentativa de validação válida e, vindo de um
    // perfil autorizado, revalidaria SILENCIOSAMENTE com a identidade/
    // relógio desse usuário — mesmo que a intenção real fosse outra.
    // Sempre 400, independente de quem está pedindo (checagem de forma,
    // não de permissão).
    const assimetricoCreate = (validadoPorFinalCreate !== '') !== (!validadoEmVazioCreate);
    if (assimetricoCreate) {
      throw new BadRequestError('Estado de validação comercial inconsistente: informe autor e data juntos, ou nenhum dos dois.');
    }

    if (validadoPorFinalCreate !== '' || !validadoEmVazioCreate) {
      let autorizado = false;
      try {
        const col = e.auth && e.auth.collection ? e.auth.collection() : null;
        const ehSuperuser = !!(col && col.name === '_superusers');
        const roleSolicitante = e.auth && e.auth.get ? (e.auth.get('role') || '') : '';
        autorizado = ehSuperuser || roleSolicitante === 'comercial' || roleSolicitante === 'admin';
      } catch (errAuth) {
        autorizado = false;
      }
      if (!autorizado) {
        throw new ForbiddenError('Validação comercial do Objetivo do Atendimento permitida apenas aos perfis Comercial ou Administrador.');
      }
      if (!modelo || modelo.get('tipo_conteudo') !== 'complemento_estruturado') {
        throw new BadRequestError('Validação comercial só é aplicável ao objetivo "Outro objetivo" (complemento estruturado).');
      }
      const complementoFinalCreate = (e.record.get('objetivo_atendimento_complemento') || '').trim();
      if (complementoFinalCreate === '') {
        throw new BadRequestError('Não é possível validar um complemento vazio ou apenas com espaços.');
      }

      // SDP-PO-007: autoria e data NUNCA vêm do cliente — sempre atribuídas
      // pelo servidor a partir do próprio contexto autenticado da requisição
      // e do relógio do servidor. O que veio no payload até aqui só serviu
      // para detectar a intenção de validar; é descartado agora.
      const autorEmailCreate = e.auth && e.auth.get ? (e.auth.get('email') || '') : '';
      const autorNomeCreate = e.auth && e.auth.get ? (e.auth.get('name') || '') : '';
      const autorIdCreate = e.auth ? e.auth.id : '';
      e.record.set('objetivo_atendimento_complemento_validado_por', autorNomeCreate || autorEmailCreate || autorIdCreate || 'desconhecido');
      e.record.set('objetivo_atendimento_complemento_validado_em', new DateTime());
    }
  } catch (err) {
    if (err && err.status) throw err;
    console.error('[objetivo-atendimento-integridade] erro ao proteger espelho de versão (leads CREATE): ' + (err && err.message ? err.message : String(err)));
    throw new BadRequestError('Não foi possível validar o Objetivo do Atendimento selecionado. Operação bloqueada por segurança.');
  }
  e.next();
}, 'leads');

onRecordUpdateRequest((e) => {
  try {
    // 3. Espelho de versão — sempre recalculado, nunca aceito do cliente.
    const modeloId = e.record.get('objetivo_atendimento_id');
    let modelo = null;
    if (!modeloId) {
      e.record.set('objetivo_atendimento_versao', null);
    } else {
      try {
        modelo = $app.findRecordById('modelos_objetivo_atendimento', modeloId);
      } catch (err) {
        modelo = null;
      }
      if (!modelo) {
        throw new BadRequestError('objetivo_atendimento_id não corresponde a um modelo de objetivo existente.');
      }
      e.record.set('objetivo_atendimento_versao', modelo.get('versao'));
    }

    // 4. Gatilhos de invalidação da validação comercial: paciente_nome,
    // objetivo_atendimento_id ou objetivo_atendimento_complemento mudaram
    // em relação ao valor persistido anterior. Fail-closed: se não
    // conseguirmos ler o estado anterior, tratamos como "mudou".
    let anterior = null;
    let leituraAnteriorFalhou = false;
    try {
      anterior = e.record.original();
      if (!anterior) leituraAnteriorFalhou = true;
    } catch (err) {
      leituraAnteriorFalhou = true;
    }

    const pacienteNomeMudou = leituraAnteriorFalhou || (e.record.get('paciente_nome') !== anterior.get('paciente_nome'));
    const objetivoIdMudou = leituraAnteriorFalhou || (e.record.get('objetivo_atendimento_id') !== anterior.get('objetivo_atendimento_id'));
    const complementoMudou = leituraAnteriorFalhou || (e.record.get('objetivo_atendimento_complemento') !== anterior.get('objetivo_atendimento_complemento'));

    // SDP-PO-012/013: MESMO modelo (objetivoIdMudou=false), mas a versão
    // ATUAL do modelo (recém-carregada do banco no bloco 3, nunca do
    // cliente) diverge da versão que estava persistida no Lead ANTES deste
    // write (anterior.objetivo_atendimento_versao — nunca a versão que o
    // bloco 3 acabou de recalcular para este mesmo write, que já seria
    // sempre igual à do modelo). Isso cobre o caso relatado pelo PO: alguém
    // publica uma nova versão do MESMO registro de modelo (mesmo
    // `objetivo_atendimento_id`) depois de uma validação já ter sido
    // registrada — a validação anterior refletia o texto/regras da versão
    // antiga, então precisa ser invalidada como qualquer outra mudança
    // relevante. Quando objetivoIdMudou já é true, este flag fica
    // deliberadamente false (o modelo é outro; a invalidação já acontece
    // pelo gatilho de objetivoIdMudou, sem sobreposição de causa).
    const versaoModeloMudou = leituraAnteriorFalhou || (
      !!modelo && !objetivoIdMudou &&
      Number(modelo.get('versao')) !== Number(anterior.get('objetivo_atendimento_versao') || 0)
    );

    // 5. Consistência residual — só complemento_estruturado pode ter
    // complemento/validação preenchidos. Incondicional (independe de ter
    // mudado ou não), para nunca deixar resíduo "pendurado".
    const tipoConteudo = modelo ? modelo.get('tipo_conteudo') : null;
    const naoEhComplementoEstruturado = tipoConteudo !== 'complemento_estruturado';

    if (naoEhComplementoEstruturado) {
      e.record.set('objetivo_atendimento_complemento', '');
    }
    if (naoEhComplementoEstruturado || pacienteNomeMudou || objetivoIdMudou || complementoMudou || versaoModeloMudou) {
      e.record.set('objetivo_atendimento_complemento_validado_por', '');
      e.record.set('objetivo_atendimento_complemento_validado_em', null);
    }

    // 6. Validação comercial do complemento (Checkpoint 2) — só entra em
    // cena quando validado_por/validado_em REALMENTE mudam neste write em
    // relação ao valor persistido anterior. Um resave que não altera nenhum
    // dos dois (ex.: perfil sem permissão editando telefone de um Lead já
    // validado) não é uma transição para o estado validado e não deve
    // regredir — qualquer mudança relevante (paciente/objetivo/complemento)
    // já zerou os dois campos no bloco 5 acima; se, mesmo assim, chegarem
    // aqui não vazios E diferentes do valor anterior, é porque o próprio
    // cliente está tentando fixá-los nesta requisição, e é exatamente esse
    // caso que precisa de autorização de perfil. Reduzir/limpar a validação
    // (voltar a vazio) nunca passa por esta checagem.
    //
    // BUG-006b (mesma lição de `alerta-escala.pb.js`): `.get()` num campo
    // `date` devolve um `types.DateTime` proxiado pela JSVM — comparar dois
    // desses objetos com `!==` compara IDENTIDADE de objeto, não valor (dois
    // DateTime do MESMO instante são sempre `!==` um do outro) — e um
    // `|| ''` ingênuo nunca cai no fallback porque o objeto é sempre
    // "truthy", mesmo representando "vazio". Usa-se `.isZero()` para checar
    // vazio e `.string()` (acessor próprio do tipo) para comparar valor.
    const validadoPorFinal = e.record.get('objetivo_atendimento_complemento_validado_por') || '';
    const validadoEmObjFinal = e.record.get('objetivo_atendimento_complemento_validado_em');
    const validadoEmVazioFinal = !validadoEmObjFinal || (typeof validadoEmObjFinal.isZero === 'function' && validadoEmObjFinal.isZero());
    const validadoEmStrFinal = validadoEmVazioFinal ? '' : (typeof validadoEmObjFinal.string === 'function' ? validadoEmObjFinal.string() : String(validadoEmObjFinal));

    // SDP-PO-009: rejeita estado final ASSIMÉTRICO — mesmo racional do
    // handler de CREATE acima (ver comentário lá para o racional completo).
    // Avaliado sobre os valores JÁ NORMALIZADOS e JÁ PÓS-bloco-5 (ou seja:
    // se um gatilho de invalidação legítimo (paciente/objetivo/complemento)
    // já zerou os dois campos acima, eles chegam aqui simétricos — vazio/
    // vazio — e este bloqueio nunca dispara para esse caso; ele só pega o
    // caso em que o CLIENTE está tentando fixar/alterar validado_por/em
    // diretamente, de forma inconsistente, sem nenhum gatilho de
    // invalidação em jogo. Sempre 400, antes de checar autorização.
    const assimetricoFinal = (validadoPorFinal !== '') !== (!validadoEmVazioFinal);
    if (assimetricoFinal) {
      throw new BadRequestError('Estado de validação comercial inconsistente: informe autor e data juntos, ou nenhum dos dois.');
    }

    const validadoEmObjAnterior = leituraAnteriorFalhou ? null : anterior.get('objetivo_atendimento_complemento_validado_em');
    const validadoEmVazioAnterior = !validadoEmObjAnterior || (typeof validadoEmObjAnterior.isZero === 'function' && validadoEmObjAnterior.isZero());
    const validadoEmStrAnterior = validadoEmVazioAnterior ? '' : (typeof validadoEmObjAnterior.string === 'function' ? validadoEmObjAnterior.string() : String(validadoEmObjAnterior));

    const validadoPorMudou = leituraAnteriorFalhou || (validadoPorFinal !== (anterior.get('objetivo_atendimento_complemento_validado_por') || ''));
    const validadoEmMudou = leituraAnteriorFalhou || (validadoEmStrFinal !== validadoEmStrAnterior);

    if ((validadoPorFinal !== '' || !validadoEmVazioFinal) && (validadoPorMudou || validadoEmMudou)) {
      let autorizado = false;
      try {
        const col = e.auth && e.auth.collection ? e.auth.collection() : null;
        const ehSuperuser = !!(col && col.name === '_superusers');
        const roleSolicitante = e.auth && e.auth.get ? (e.auth.get('role') || '') : '';
        autorizado = ehSuperuser || roleSolicitante === 'comercial' || roleSolicitante === 'admin';
      } catch (errAuth) {
        autorizado = false;
      }
      if (!autorizado) {
        throw new ForbiddenError('Validação comercial do Objetivo do Atendimento permitida apenas aos perfis Comercial ou Administrador.');
      }
      if (!modelo || modelo.get('tipo_conteudo') !== 'complemento_estruturado') {
        throw new BadRequestError('Validação comercial só é aplicável ao objetivo "Outro objetivo" (complemento estruturado).');
      }
      const complementoFinal = (e.record.get('objetivo_atendimento_complemento') || '').trim();
      if (complementoFinal === '') {
        throw new BadRequestError('Não é possível validar um complemento vazio ou apenas com espaços.');
      }

      // SDP-PO-007: autoria e data NUNCA vêm do cliente — mesma garantia do
      // handler de CREATE acima (ver comentário lá para o racional completo).
      const autorEmail = e.auth && e.auth.get ? (e.auth.get('email') || '') : '';
      const autorNome = e.auth && e.auth.get ? (e.auth.get('name') || '') : '';
      const autorId = e.auth ? e.auth.id : '';
      e.record.set('objetivo_atendimento_complemento_validado_por', autorNome || autorEmail || autorId || 'desconhecido');
      e.record.set('objetivo_atendimento_complemento_validado_em', new DateTime());
    }
  } catch (err) {
    if (err && err.status) throw err;
    console.error('[objetivo-atendimento-integridade] erro ao proteger espelho de versão (leads UPDATE): ' + (err && err.message ? err.message : String(err)));
    throw new BadRequestError('Não foi possível validar o Objetivo do Atendimento selecionado. Operação bloqueada por segurança.');
  }
  e.next();
}, 'leads');

console.log('[objetivo-atendimento-integridade] hook registrado — modelos_objetivo_atendimento (tipo_conteudo + supersede) e leads (espelho de versão + validação comercial do complemento)');
