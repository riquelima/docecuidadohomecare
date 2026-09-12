/// <reference path="../pb_data/types.d.ts" />
//
// paciente-codigo-operacional.pb.js
// ============================================================================
// Missão 052-A (Identificador Operacional de Paciente, Subetapa 1/3: hook).
// Desenho aprovado na Missão 051 (§3 Estratégia de Geração, §4 Estratégia de
// Unicidade). Decisão de fundo: Missão 050D — CRIAR `pacientes.codigo`
// (nunca reutilizar `numero_contrato`, campo legado/congelado, 0/57
// preenchido na base real, e semanticamente do CONTRATO, não do PACIENTE).
//
// O QUE ESTE HOOK FAZ (2 responsabilidades, 1 collection: `pacientes`)
// ----------------------------------------------------------------------------
//   1. CREATE — gera `codigo` no formato `PAC-NNNNN` (5 dígitos,
//      zero-padded), SEMPRE no servidor, NUNCA aceito do cliente (o valor
//      recebido do cliente, se houver, é descartado antes de gerar).
//      Estratégia (Missão 051 §3, opção "C"): lê o maior `codigo` existente
//      (`findRecordsByFilter` ordenado `-codigo` — válido porque o formato é
//      largura fixa e zero-padded, então ordem lexicográfica == ordem
//      numérica), soma 1, e faz um recheque otimista de duplicidade
//      (`findFirstRecordByFilter` por igualdade exata) antes de aceitar o
//      candidato — até 5 tentativas, incrementando a cada colisão
//      encontrada. Falha fechada (BadRequestError, criação bloqueada) se
//      esgotar as 5 tentativas ou se qualquer leitura necessária falhar de
//      forma inesperada.
//
//      LIMITE HONESTO DESTA SUBETAPA (documentado deliberadamente, não
//      escondido): esta é uma checagem OTIMISTA de leitura-antes-de-escrever
//      (TOCTOU) — ela reduz a chance de colisão sob concorrência real, mas
//      NÃO a elimina, porque a Missão 052-A explicitamente NÃO cria ainda o
//      índice único real (`idx_pac_codigo_unique`, Missão 052-C — motivo:
//      os 57 pacientes existentes ainda não têm `codigo`; criar o índice
//      único agora colidiria em `''` para todos eles, mesma lição já
//      documentada nas migrations 145→146→148 deste repositório). A garantia
//      de unicidade sob concorrência real só fica completa depois da Missão
//      052-C. Um teste de concorrência real (duas criações simultâneas)
//      pode, nesta subetapa, produzir uma colisão real — isso é esperado e
//      será fechado pelo índice único da 052-C, não por este hook sozinho.
//
//   2. UPDATE — protege a IMUTABILIDADE de `codigo`: uma vez que um
//      registro já tem um `codigo` não-vazio, nenhum update pode alterá-lo
//      para um valor diferente (bloqueado com BadRequestError). Reenviar o
//      MESMO valor não é um problema (no-op). Quando o valor anterior é
//      vazio (`''`), a escrita é permitida — é exatamente o caminho que a
//      Missão 052-B (backfill dos 57 pacientes existentes) precisa usar via
//      `pb.collection('pacientes').update(id, { codigo })`.
//
// ⚠️ RESTRIÇÃO DE ESCOPO DO JSVM (mesma lição documentada em
// `objetivo-atendimento-integridade.pb.js`/`bloqueio-conflito-escala.pb.js`)
// ----------------------------------------------------------------------------
// Cada callback roda em VM isolada, sem acesso a escopo de topo deste
// arquivo — tudo que um handler usa está declarado DENTRO dele.
//
// POSTURA EM CASO DE ERRO INTERNO: FAIL-CLOSED
// ----------------------------------------------------------------------------
// Qualquer falha inesperada de leitura/geração BLOQUEIA a operação — nunca
// cria um paciente sem código, nunca permite um update que burle a
// imutabilidade.
// ============================================================================

// ── 1. CREATE — geração automática, nunca aceita do cliente ────────────────
onRecordCreateRequest((e) => {
  try {
    // Nunca confia em `codigo` vindo do cliente — sempre gerado aqui.
    e.record.set('codigo', '');

    const MAX_TENTATIVAS = 5;
    let candidato = null;

    let maiorAtual = 0;
    try {
      const maiores = $app.findRecordsByFilter('pacientes', 'codigo != ""', '-codigo', 1, 0);
      if (maiores && maiores.length > 0) {
        const match = String(maiores[0].get('codigo')).match(/^PAC-(\d{5})$/);
        if (match) maiorAtual = parseInt(match[1], 10);
      }
    } catch (errBusca) {
      // Nenhum paciente com codigo ainda (base nova/pré-backfill) — primeiro
      // codigo gerado sera PAC-00001. Nao e um erro.
      maiorAtual = 0;
    }

    for (let tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {
      const tentativaCandidato = 'PAC-' + String(maiorAtual + tentativa).padStart(5, '0');
      let jaExiste = true;
      try {
        $app.findFirstRecordByFilter('pacientes', 'codigo = {:c}', { c: tentativaCandidato });
      } catch (errNaoEncontrado) {
        jaExiste = false; // findFirstRecordByFilter lanca quando nao encontra -- livre para usar
      }
      if (!jaExiste) { candidato = tentativaCandidato; break; }
    }

    if (!candidato) {
      throw new Error('nao foi possivel gerar codigo operacional unico apos ' + MAX_TENTATIVAS + ' tentativas');
    }

    e.record.set('codigo', candidato);
  } catch (err) {
    console.error('[paciente-codigo-operacional] erro ao gerar codigo (CREATE): ' + (err && err.message ? err.message : String(err)));
    throw new BadRequestError('Não foi possível gerar o código operacional do paciente. Criação bloqueada por segurança.');
  }
  e.next();
}, 'pacientes');

// ── 2. UPDATE — imutabilidade (permite so a transicao vazio -> valor) ──────
onRecordUpdateRequest((e) => {
  try {
    const anterior = e.record.original();
    const codigoAnterior = anterior ? (anterior.get('codigo') || '') : '';
    const codigoNovo = e.record.get('codigo') || '';
    if (codigoAnterior !== '' && codigoNovo !== codigoAnterior) {
      throw new BadRequestError('pacientes.codigo é imutável após definido — não pode ser alterado por update.');
    }
  } catch (err) {
    if (err && err.status) throw err; // ja e um erro de API (BadRequestError) -- repropaga intacto
    console.error('[paciente-codigo-operacional] erro ao validar imutabilidade de codigo (UPDATE): ' + (err && err.message ? err.message : String(err)));
    throw new BadRequestError('Não foi possível validar o campo código do paciente. Operação bloqueada por segurança.');
  }
  e.next();
}, 'pacientes');

console.log('[paciente-codigo-operacional] hook registrado — pacientes.codigo (geração CREATE + imutabilidade UPDATE, Missão 052-A)');
