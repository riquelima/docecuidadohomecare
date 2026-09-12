/**
 * escalasService.js — A0.3 Data Access Layer
 * Responsabilidade: coleções do motor de escalas.
 *   - escalas_padrao
 *   - regras_escala
 *   - tipos_escala
 *   - turnos
 *   - tipos_atendimento
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 */

import pb from '@/lib/pocketbaseClient';
import { listaLimitada } from '@/lib/pbClient';

// ── Escalas Padrão ────────────────────────────────────────────────────────────

const COL_ESC = 'escalas_padrao';

export const escalasPadrao = {
  listar: (opcoes = {}) =>
    listaLimitada(COL_ESC, 1000, { $autoCancel: false, ...opcoes }),

  // Correção (2026-08-25): `getFirstListItem` do SDK do PocketBase já define
  // seu próprio `requestKey` padrão (`"one_by_filter_" + coleção + "_" + filtro`)
  // ANTES de aplicar `$autoCancel` — ou seja, `$autoCancel:false` sozinho NUNCA
  // desativa o auto-cancelamento nesta chamada especificamente (só funciona em
  // `getList`/`create`/`update`/`delete`, que não pré-definem `requestKey`).
  // Isso causava um `AbortError` real e intermitente sempre que dois
  // componentes do Workspace do Paciente chamavam `buscarPorPaciente` para o
  // mesmo paciente quase ao mesmo tempo (`WorkspaceSidebar`, `ResumoTab` e
  // `OperacionalTab` fazem isso — o mesmo filtro gera a mesma `requestKey`, e
  // o SDK cancela a chamada mais antiga das duas), aparecendo na tela como
  // "Erro ao carregar dados" mesmo sem nenhuma falha real de rede/servidor.
  // `requestKey: null` é a forma correta e documentada de desativar o
  // auto-cancelamento por chamada, independente do tipo de método do SDK.
  buscarPorPaciente: (pacienteId, opcoes = {}) =>
    pb.collection(COL_ESC).getFirstListItem(`paciente_id = "${pacienteId}"`, {
      expand: 'diurno_cuidadoras,noturno_cuidadoras',
      requestKey: null,
      ...opcoes,
    }),

  criar: (payload) =>
    pb.collection(COL_ESC).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_ESC).update(id, payload, { $autoCancel: false }),
};

// ── Regras de Escala ──────────────────────────────────────────────────────────

const COL_REG = 'regras_escala';

export const regrasEscala = {
  listar: (opcoes = {}) =>
    listaLimitada(COL_REG, 500, { $autoCancel: false, ...opcoes }),

  criar: (payload) =>
    pb.collection(COL_REG).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_REG).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_REG).delete(id, { $autoCancel: false }),
};

// ── Tipos de Escala ───────────────────────────────────────────────────────────

const COL_TESC = 'tipos_escala';

export const tiposEscala = {
  listar: (opcoes = {}) =>
    listaLimitada(COL_TESC, 200, { $autoCancel: false, ...opcoes }),

  criar: (payload) =>
    pb.collection(COL_TESC).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_TESC).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_TESC).delete(id, { $autoCancel: false }),
};

// ── Turnos ────────────────────────────────────────────────────────────────────

const COL_TURN = 'turnos';

export const turnos = {
  listar: (opcoes = {}) =>
    listaLimitada(COL_TURN, 200, { $autoCancel: false, ...opcoes }),

  criar: (payload) =>
    pb.collection(COL_TURN).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_TURN).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_TURN).delete(id, { $autoCancel: false }),
};

// ── Tipos de Atendimento ──────────────────────────────────────────────────────

const COL_TATEND = 'tipos_atendimento';

export const tiposAtendimento = {
  listar: (opcoes = {}) =>
    listaLimitada(COL_TATEND, 200, { $autoCancel: false, ...opcoes }),

  criar: (payload) =>
    pb.collection(COL_TATEND).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_TATEND).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_TATEND).delete(id, { $autoCancel: false }),
};
