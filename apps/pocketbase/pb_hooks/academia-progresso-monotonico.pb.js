/// <reference path="../pb_data/types.d.ts" />
//
// academia-progresso-monotonico.pb.js
// ============================================================================
// ACAD-NEW-001 — progresso do aluno era PERDIDO em corrida entre duas escritas.
//
// DIAGNÓSTICO (reproduzido ao vivo: 19 perdas em 20 tentativas no serviço, e
// 3 em 3 pela interface, com cliques reais)
// ----------------------------------------------------------------------------
// Duas escritas concorrentes sobre a mesma aula — tipicamente o efeito de
// ABERTURA da aula e o clique em "Marcar como concluída", ou duas abas — leem
// o registro, calculam o próximo estado a partir do que leram, e gravam. Se a
// conclusão chega primeiro, a abertura (que leu o estado velho) sobrescreve o
// banco de volta para `em_andamento`, com `concluido_em: null`. A tela otimista
// segue exibindo "Concluída": o aluno acredita que concluiu, e o registro diz
// o contrário. A trilha nunca fecha e o certificado fica bloqueado sem
// explicação.
//
// POR QUE NÃO DÁ PARA CORRIGIR NO CLIENTE
// ---------------------------------------
// Foram tentadas duas defesas no serviço, e a medição mostrou que nenhuma
// fecha:
//
//   1. Reler imediatamente antes de gravar. Encurta a janela, não a elimina —
//      o trace mostra a releitura do perdedor voltando em t=32,5 ms e o PATCH
//      do vencedor chegando ao banco só em t=34,6 ms.
//   2. Conferir o resultado e reparar. Estruturalmente incapaz: a comparação é
//      entre o nosso próprio "antes" e o nosso próprio "depois", e o
//      PocketBase devolve exatamente o que enviamos. O perdedor NUNCA observa
//      `concluido` — nem na leitura, nem na releitura, nem na resposta. A
//      informação de que houve perda não existe naquele cliente.
//
// Só o servidor vê a ordenação real entre clientes independentes. É o mesmo
// raciocínio já aplicado em `academia-integridade-certificado.pb.js`: sem
// verificação no servidor, é conselho, não controle.
//
// A REGRA
// -------
// Progresso é MONOTÔNICO por natureza: o que foi concluído não desconclui, o
// percentual não anda para trás, e a data da conclusão original é a que vale
// (é ela que o certificado atesta). O servidor passa a garantir isso,
// CORRIGINDO o payload em vez de recusar a requisição — recusar transformaria
// uma corrida corriqueira em erro na tela do aluno, sem que ele tenha feito
// nada errado.
//
// A ÚNICA EXCEÇÃO: desmarcar a autodeclaração de um exercício feita por engano
// é ato deliberado do aluno, e precisa passar. O cliente sinaliza a intenção
// com o campo `rebaixamento_intencional` no corpo; o hook o consome e não o
// persiste (não existe coluna para ele). Sem o sinal, todo rebaixamento é
// tratado como acidente de corrida.
//
// ⚠️ `e.next()` fora do try — mesmo cuidado documentado em
// `bloqueio-conflito-escala.pb.js`.

onRecordUpdateRequest((e) => {
  const record = e.record;

  try {
    const corpo = e.requestInfo && e.requestInfo().body ? e.requestInfo().body : {};
    const intencional = corpo.rebaixamento_intencional === true || corpo.rebaixamento_intencional === 'true';

    if (!intencional) {
      // Estado ATUAL no banco, antes desta escrita.
      const anterior = $app.findRecordById('academia_progresso', record.id);

      const statusAntes = String(anterior.get('status') || '');
      const statusDepois = String(record.get('status') || '');
      const pctAntes = Number(anterior.get('percentual')) || 0;
      const pctDepois = Number(record.get('percentual')) || 0;

      // LEITURA DE CAMPO DATE NA JSVM — `record.get()` num campo `date` devolve
      // um `types.DateTime`, NÃO uma string nem null. O valor VAZIO continua
      // sendo um objeto, e portanto truthy: `!record.get('concluido_em')` nunca
      // era verdadeiro, e este ramo jamais disparava. Mesma armadilha que o hook
      // irmão documenta para campo `json`/`types.JSONRaw`, com outro tipo.
      // Medido: 17 de 20 corridas terminavam `concluido/100%` com a DATA vazia —
      // justo o dado que o certificado atesta. Comparar pela forma string dos
      // dois lados resolve.
      const comoTexto = (v) => {
        if (!v) return '';
        if (typeof v === 'string') return v;
        return v.string ? String(v.string()) : String(v);
      };
      const concluidoEmAntes = comoTexto(anterior.get('concluido_em'));
      const concluidoEmDepois = comoTexto(record.get('concluido_em'));

      let corrigiu = false;

      if (statusAntes === 'concluido' && statusDepois !== 'concluido') {
        record.set('status', 'concluido');
        corrigiu = true;
      }
      if (pctDepois < pctAntes) {
        record.set('percentual', pctAntes);
        corrigiu = true;
      }
      if (concluidoEmAntes && !concluidoEmDepois) {
        record.set('concluido_em', concluidoEmAntes);
        corrigiu = true;
      }

      if (corrigiu) {
        console.log(
          '[academia-progresso-monotonico] escrita obsoleta corrigida — conteudo=' + record.get('conteudo_id')
          + ' tentou ' + statusDepois + '/' + pctDepois + '%, preservado ' + statusAntes + '/' + pctAntes + '%',
        );
      }
    }
  } catch (err) {
    if (err && err.status) throw err;
    console.error('[academia-progresso-monotonico] erro não tratado: ' + (err && err.message ? err.message : String(err)));
    // Falha da verificação NÃO bloqueia o aluno: o pior caso volta a ser o
    // comportamento anterior, não uma tela de erro no meio de uma aula.
  }

  // Fora do try DE PROPÓSITO — ver nota no topo.
  e.next();
}, 'academia_progresso');

console.log('[academia-progresso-monotonico] hook registrado — progresso do aluno nunca regride por corrida (ACAD-NEW-001)');
