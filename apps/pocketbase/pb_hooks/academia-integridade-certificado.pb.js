/// <reference path="../pb_data/types.d.ts" />
//
// academia-integridade-certificado.pb.js
// ============================================================================
// ACAD-SEC-001 — o certificado da Academia era autoemitido SEM verificação.
//
// DIAGNÓSTICO (auditoria pós-implementação, reproduzido ao vivo)
// -------------------------------------------------------------
// A regra de criação de `academia_certificados` (migration 228) é
// `@request.auth.id != '' && usuario_id = @request.auth.id` — ou seja, "cada
// um cria o seu". Todo o `certificationEngine` (elegibilidade, pendências,
// nota final) roda NO CLIENTE. Sem verificação no servidor, isso é conselho,
// não controle:
//
//   POST /api/collections/academia_certificados/records
//   { usuario_id: <o próprio>, nota_final: 100, status: "vigente",
//     evidencias: { aulas_concluidas: 0, total_aulas: 999 } }   -> HTTP 200
//
// Um colaborador com o DevTools aberto imprimia um certificado com nota 100 e
// evidências fabricadas, sem ter aberto uma aula. O RH arquivaria isso como
// comprovação de treinamento. Um certificado com evidência forjada é pior do
// que não ter certificado: ele destrói a confiança em todos os outros.
//
// O cabeçalho da migration 228 dizia que a integridade vinha de as TENTATIVAS
// serem append-only. Isso é verdade para as tentativas — mas o certificado não
// lia tentativa nenhuma no servidor. A cadeia de confiança estava cortada
// exatamente no último elo.
//
// CORREÇÃO — o servidor recalcula o que o certificado AFIRMA
// ----------------------------------------------------------
// Este hook não reimplementa o `certificationEngine`: ele verifica no servidor
// as três afirmações que o documento faz, contra os dados que o próprio
// servidor já protege (progresso e tentativas são "dono ou admin", e tentativa
// é append-only para o aluno):
//
//   1. AULAS   — existe registro de progresso `concluido` para cada aula
//                declarada em `evidencias.total_aulas`.
//   2. PROVA   — existe ao menos uma tentativa APROVADA nas avaliações da
//                trilha, e a `nota_final` declarada não é maior do que a média
//                das melhores notas aprovadas realmente gravadas.
//   3. POSSE   — o certificado é do próprio autenticado, e `status` de emissão
//                só pode nascer `vigente` (revogar/expirar é ato de admin,
//                via update, que a regra da coleção já restringe).
//
// O que este hook NÃO faz, de propósito: não valida os EXERCÍCIOS práticos.
// Eles são AUTODECLARADOS — e é assim que estão nomeados na tela e carimbados
// em `evidencias.pratica_validada_por_instrutor: false`. Verificar no servidor
// uma autodeclaração seria teatro: o servidor só saberia que o aluno declarou.
// A validação prática é a Certificação Operacional, presencial.
//
// ADMIN passa direto: o administrador pode emitir/corrigir manualmente pelo
// painel, e é papel dele responder por isso — a auditoria do PocketBase
// registra quem fez.
//
// ⚠️ `e.next()` fica FORA do try (mesmo cuidado documentado em
// `bloqueio-conflito-escala.pb.js`): ele é o que executa a persistência, e um
// erro de conflito legítimo do banco não pode ser reembalado como erro nosso.

onRecordCreateRequest((e) => {
  const record = e.record;

  try {
    const auth = e.auth;
    if (!auth) throw new BadRequestError('Certificado exige usuário autenticado.');

    // Administrador (perfil da aplicação) OU superusuário do painel emitem
    // manualmente por decisão própria e respondem por ela. O superusuário NÃO
    // tem o campo `role` — ele vive em `_superusers`, não em `users`; checar só
    // `role === 'admin'` o derrubaria no ramo de aluno e impediria a correção
    // administrativa de um certificado. Mesmo padrão de `seguranca-role-guard.pb.js`.
    const colAuth = auth.collection ? auth.collection() : null;
    const ehSuperuser = !!(colAuth && colAuth.name === '_superusers');
    if (ehSuperuser || auth.get('role') === 'admin') {
      console.log('[academia-integridade-certificado] emissão administrativa — verificação dispensada (ato auditável)');
    } else {
      const usuarioId = String(record.get('usuario_id') || '');
      const trilhaId  = String(record.get('trilha_id') || '');

      // 3. POSSE — o certificado é de quem está autenticado.
      if (usuarioId !== auth.id) {
        console.error('[academia-integridade-certificado] bloqueado: tentativa de emitir certificado em nome de terceiro');
        throw new BadRequestError('Não é possível emitir certificado em nome de outro usuário.');
      }
      if (!trilhaId) throw new BadRequestError('Certificado sem trilha de origem.');

      // Emissão nasce sempre vigente. Revogar/expirar é update, restrito a admin.
      const status = String(record.get('status') || '');
      if (status && status !== 'vigente') {
        console.error('[academia-integridade-certificado] bloqueado: emissão com status "' + status + '"');
        throw new BadRequestError('Um certificado só pode ser emitido com status vigente.');
      }

      // LEITURA DE CAMPO JSON NA JSVM — `record.get()` num campo `json` devolve
      // um `types.JSONRaw`, NÃO um objeto JS. Acessar propriedade nele dá
      // `undefined` em silêncio: foi exatamente esse o defeito da primeira
      // versão deste hook, que bloqueou 100% das emissões (inclusive as
      // legítimas) porque toda evidência era lida como zero. A convenção do
      // projeto é `.string()` + `JSON.parse` — ver o bloco equivalente em
      // `bloqueio-atendimento-pos-fechamento.pb.js`.
      let evid = {};
      try {
        const bruto = record.get('evidencias');
        if (bruto) {
          const txt = typeof bruto === 'string' ? bruto : (bruto.string ? bruto.string() : String(bruto));
          if (txt && txt !== 'null') evid = JSON.parse(txt) || {};
        }
      } catch (erroJson) {
        console.error('[academia-integridade-certificado] evidencias ilegível: ' + (erroJson && erroJson.message ? erroJson.message : String(erroJson)));
        throw new BadRequestError('Evidências do certificado em formato inválido.');
      }

      const declaradasConcluidas = Number(evid.aulas_concluidas || 0);
      const declaradasTotal      = Number(evid.total_aulas || 0);

      if (declaradasTotal <= 0 || declaradasConcluidas <= 0) {
        console.error('[academia-integridade-certificado] bloqueado: evidência de aulas ausente ou zerada');
        throw new BadRequestError('Certificado sem evidência de aulas concluídas.');
      }
      if (declaradasConcluidas > declaradasTotal) {
        console.error('[academia-integridade-certificado] bloqueado: aulas_concluidas > total_aulas');
        throw new BadRequestError('Evidência de aulas inconsistente.');
      }

      // 1. AULAS — quantas aulas ESTE usuário realmente concluiu nesta trilha,
      //    segundo os registros que o servidor protege.
      const concluidasReais = $app.countRecords(
        'academia_progresso',
        $dbx.exp(
          "usuario_id = {:u} AND trilha_id = {:t} AND tipo = 'aula' AND status = 'concluido'",
          { u: usuarioId, t: trilhaId },
        ),
      );

      if (concluidasReais < declaradasConcluidas) {
        console.error(
          '[academia-integridade-certificado] bloqueado: declara ' + declaradasConcluidas +
          ' aulas concluídas, servidor tem ' + concluidasReais,
        );
        throw new BadRequestError(
          'O progresso registrado não confirma as aulas declaradas neste certificado. ' +
          'Conclua a trilha pela Academia antes de emitir.',
        );
      }

      // 2. PROVA — as avaliações declaradas precisam ter tentativa APROVADA
      //    real, e a nota declarada não pode superar o que foi realmente obtido.
      const avaliacoesDeclaradas = Array.isArray(evid.avaliacoes) ? evid.avaliacoes : [];
      if (avaliacoesDeclaradas.length === 0) {
        console.error('[academia-integridade-certificado] bloqueado: nenhuma avaliação aprovada declarada');
        throw new BadRequestError('Certificado sem avaliação aprovada. Aprove a avaliação da trilha antes de emitir.');
      }

      let somaNotasReais = 0;
      for (let i = 0; i < avaliacoesDeclaradas.length; i++) {
        const av = avaliacoesDeclaradas[i] || {};
        const avaliacaoId = String(av.avaliacao_id || '');
        if (!avaliacaoId) throw new BadRequestError('Evidência de avaliação sem identificador.');

        let melhor = null;
        try {
          melhor = $app.findFirstRecordByFilter(
            'academia_avaliacao_tentativas',
            "usuario_id = {:u} && avaliacao_id = {:a} && aprovado = true",
            { u: usuarioId, a: avaliacaoId },
          );
        } catch (semTentativa) {
          melhor = null;
        }

        if (!melhor) {
          console.error('[academia-integridade-certificado] bloqueado: sem tentativa aprovada em ' + avaliacaoId);
          throw new BadRequestError('A avaliação "' + avaliacaoId + '" não tem aprovação registrada no servidor.');
        }
        somaNotasReais += Number(melhor.get('nota') || 0);
      }

      const mediaReal = Math.round(somaNotasReais / avaliacoesDeclaradas.length);
      const notaDeclarada = Number(record.get('nota_final') || 0);
      // Tolerância de 1 ponto: o cliente arredonda a média por avaliação, o
      // servidor recalcula sobre a PRIMEIRA tentativa aprovada de cada uma.
      if (notaDeclarada > mediaReal + 1) {
        console.error(
          '[academia-integridade-certificado] bloqueado: nota declarada ' + notaDeclarada +
          ' acima da média real ' + mediaReal,
        );
        throw new BadRequestError('A nota declarada não confere com as avaliações registradas.');
      }

      console.log(
        '[academia-integridade-certificado] emissão validada — usuario=' + usuarioId +
        ' trilha=' + trilhaId + ' aulas=' + concluidasReais + '/' + declaradasTotal +
        ' avaliacoes=' + avaliacoesDeclaradas.length + ' nota=' + notaDeclarada,
      );
    }
  } catch (err) {
    if (err && err.status) throw err; // já é erro de API — repropaga intacto
    console.error('[academia-integridade-certificado] erro não tratado na verificação: ' + (err && err.message ? err.message : String(err)));
    throw new BadRequestError('Não foi possível validar a emissão do certificado. Operação bloqueada por segurança.');
  }

  // Fora do try DE PROPÓSITO — ver nota no topo.
  e.next();
}, 'academia_certificados');

console.log('[academia-integridade-certificado] hook registrado — verificação server-side de emissão de certificado (ACAD-SEC-001)');
