// state.mjs — Salutis Launcher: estado persistente e snapshot de status.
//
// Dois arquivos, com papeis distintos e deliberados:
//
//  state.json   Verdade operacional MINIMA e durável: quem o Launcher
//               iniciou (PID + identidade do processo para conferencia
//               contra reuso de PID) e qual supervisor esta ativo. E o que
//               permite `stop` funcionar mesmo depois de o supervisor ter
//               sido morto, sem nunca encerrar processo de terceiros.
//
//  status.json  Snapshot LEGIVEL do ultimo ciclo de saude, reescrito pelo
//               supervisor a cada ciclo. Existe para que a bandeja e o
//               `status` nao precisem sondar nada quando o supervisor ja
//               esta sondando — barato de ler, sem efeito colateral.
//
// Nenhum dos dois contem segredo: apenas ids, PIDs, portas, estados e
// mensagens de erro ja redigidas.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { RUNTIME_DIR, STATE_FILE, STATUS_FILE } from './config.mjs';

export const ESTADOS = Object.freeze({
  STOPPED: 'STOPPED',
  STARTING: 'STARTING',
  ONLINE: 'ONLINE',
  DEGRADED: 'DEGRADED',
  FAILED: 'FAILED',
  STOPPING: 'STOPPING',
  UNAVAILABLE: 'UNAVAILABLE',
  DISABLED: 'DISABLED',
  UNKNOWN: 'UNKNOWN',
});

const ESTADO_VAZIO = { schema: 1, root: null, supervisor: null, services: {} };

export function garantirRuntimeDir() {
  if (!existsSync(RUNTIME_DIR)) mkdirSync(RUNTIME_DIR, { recursive: true });
}

/** Escrita atomica: grava em .tmp e renomeia, para que um leitor
 *  concorrente nunca veja JSON pela metade. */
function escreverJsonAtomico(file, data) {
  garantirRuntimeDir();
  const temporario = `${file}.tmp`;
  writeFileSync(temporario, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  renameSync(temporario, file);
}

function lerJson(file, padrao) {
  if (!existsSync(file)) return structuredClone(padrao);
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return structuredClone(padrao);
  }
}

export function lerEstado() {
  const estado = lerJson(STATE_FILE, ESTADO_VAZIO);
  if (!estado.services || typeof estado.services !== 'object') estado.services = {};
  return estado;
}

export function gravarEstado(estado) {
  escreverJsonAtomico(STATE_FILE, estado);
}

/** Atualiza o estado sob leitura-modificacao-escrita curta. */
export function atualizarEstado(mutador) {
  const estado = lerEstado();
  const resultado = mutador(estado);
  gravarEstado(estado);
  return resultado;
}

export function lerStatus() {
  return lerJson(STATUS_FILE, null);
}

export function gravarStatus(status) {
  escreverJsonAtomico(STATUS_FILE, status);
}

export function limparStatus() {
  try {
    if (existsSync(STATUS_FILE)) unlinkSync(STATUS_FILE);
  } catch {
    // best-effort
  }
}

export function caminhoRuntime(...partes) {
  return path.join(RUNTIME_DIR, ...partes);
}
