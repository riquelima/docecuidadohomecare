/**
 * visitaTecnicaService.js — EPIC-CRM-003 (Jornada Comercial Guiada), Bloco 2.
 *
 * Fachada pública + Data Access Layer da etapa "Visita Técnica". Mesmo
 * padrão de `leadService.js`/`estudoComercialService.js`: nunca deixa
 * exceção do PocketBase escapar crua para a UI (`comTratamentoDeErro`),
 * sempre devolve `{ ok, dados }` ou `{ ok:false, erro }`.
 *
 * DECISÃO DE ARQUITETURA (usuário, 2026-07-11): Visita Técnica NÃO é módulo
 * independente — é uma etapa do Lead. Este service não tem tela de listagem
 * própria; é consumido exclusivamente pelo Assistente de Visita/Avaliação
 * Técnica (`VisitaTecnicaWizard.jsx`), sempre a partir do Lead.
 */
import pb from '@/lib/pocketbaseClient';
import { listaLimitada, primeiro } from '@/lib/pbClient';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

const COL = 'visitas_tecnicas';
const hoje = () => new Date().toISOString();

const resultadoSucesso = (dados) => ({ ok: true, dados });
const resultadoErro = (codigo, mensagem, detalhes = {}) => ({ ok: false, erro: { codigo, mensagem, ...detalhes } });

async function comTratamentoDeErro(operacao, fn) {
  try {
    return await fn();
  } catch (err) {
    const status = err?.status ?? err?.response?.status ?? null;
    const pbResponse = err?.response ?? err?.data ?? null;
    console.error(`[visitaTecnicaService] Falha em "${operacao}" — status:${status ?? 'n/d'}`, {
      status, pocketbaseResponse: pbResponse, message: err?.message, stack: err?.stack,
    });
    return resultadoErro('VT_IO', getPbErrorMessage(err, 'Erro ao salvar Visita Técnica.'), {
      status, original: pbResponse ?? err?.message ?? String(err),
    });
  }
}

export const buscarPorId = (id, opcoes = {}) =>
  pb.collection(COL).getOne(id, { $autoCancel: false, ...opcoes });

/** Última visita (qualquer status) registrada para o Lead — mais recente primeiro. */
export const buscarUltimaPorLead = (leadId) =>
  primeiro(COL, { filter: `lead_id = "${leadId}"`, sort: '-created', $autoCancel: false });

export const listarPorLead = (leadId) =>
  listaLimitada(COL, 50, { filter: `lead_id = "${leadId}"`, sort: '-created', $autoCancel: false });

/**
 * Retoma a visita em aberto do Lead (status "agendada") ou cria uma nova.
 * Ponto de entrada único do wizard — nunca duplica um registro "em
 * andamento" se o usuário fechar e reabrir o Assistente no meio do fluxo.
 */
export async function buscarOuCriarPorLead(leadId, operadorId) {
  return comTratamentoDeErro('buscarOuCriarPorLead', async () => {
    const emAberto = await primeiro(COL, { filter: `lead_id = "${leadId}" && status = "agendada"`, sort: '-created', $autoCancel: false });
    if (emAberto) return resultadoSucesso(emAberto);

    const payload = {
      lead_id: leadId,
      status: 'agendada',
      workflow_id: 'WF-VISITA-TECNICA',
      origem_execucao: 'manual',
      executado_por: operadorId || '',
    };
    const registro = await pb.collection(COL).create(payload, { $autoCancel: false });
    return resultadoSucesso(registro);
  });
}

/** Atualiza campos da visita (auto-save por etapa do wizard). */
export async function atualizar(id, patch = {}, operadorId) {
  return comTratamentoDeErro('atualizar', async () => {
    const registro = await pb.collection(COL).update(id, patch, { $autoCancel: false });
    return resultadoSucesso(registro);
  });
}

/** Conclui a Visita — marca status "realizada" e fecha a auditoria (workflow_id/origem/executado_por/executado_em). */
export async function concluir(id, patch = {}, operadorId) {
  return comTratamentoDeErro('concluir', async () => {
    const registro = await pb.collection(COL).update(id, {
      ...patch,
      status: 'realizada',
      data_realizacao: hoje(),
      origem_execucao: 'manual',
      executado_por: operadorId || '',
      executado_em: hoje(),
    }, { $autoCancel: false });
    return resultadoSucesso(registro);
  });
}

export const visitaTecnicaService = {
  buscarPorId, buscarUltimaPorLead, listarPorLead, buscarOuCriarPorLead, atualizar, concluir,
};
