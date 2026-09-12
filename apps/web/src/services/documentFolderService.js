/**
 * documentFolderService.js — Pasta de Documentos (Lead / Cliente / Paciente)
 * 24/08/2026 — MISSÃO — IMPLEMENTAÇÃO DA PASTA DE DOCUMENTOS + LINHAGEM
 * DOCUMENTAL. Baseline: docs/document-platform/PASTA_DOCUMENTOS_AUDITORIA_
 * LINHAGEM_2026-08-24.md.
 *
 * PRINCÍPIO ARQUITETURAL (não negociável): "UM DOCUMENTO OFICIAL. MÚLTIPLAS
 * VISÕES CONTEXTUAIS." Este service NUNCA cria uma segunda Central de
 * Documentos, NUNCA duplica um `documentos_gerados`/`documentos_arquivos`
 * físico, NUNCA inventa vínculo por heurística (título, data aproximada,
 * nome). Cada função abaixo apenas AGREGA leituras que já existem em outros
 * services (DAL), usando os elos estruturais reais do schema:
 *
 *   Lead      → propostas.lead_id (text) · leads.estudo_comercial_id (relation)
 *               · documento_vinculos (entidade_colecao='leads')
 *   Cliente   → contratos.cliente_id (text) · propostas.cliente_id (text)
 *               · pacientes.cliente_id (text) · documento_vinculos (entidade_colecao='clientes')
 *   Paciente  → documentos_gerados.paciente_id (relation)
 *               · documentos_arquivos.paciente_id (relation)
 *               · pacientes.cliente_id (text, navegação — nunca duplica documentos do Cliente)
 *
 * Nenhuma consulta aqui carrega "todos os documentos do sistema" para
 * filtrar em memória — todo filtro é enviado ao PocketBase via `filter`
 * (mesma disciplina de `documentCenterService.montarFiltro`).
 *
 * A camada de UI (LeadViewModal, ClienteDocumentosModal, DocumentosTab) NUNCA
 * deve montar queries PocketBase diretamente — sempre consome as funções
 * deste arquivo, que por sua vez só chamam DAL (`documentosService`,
 * `documentosArquivosService`, `documentoVinculosService`, `contratosService`,
 * `proposalsService`, `leadService`, `clienteService`, `pacientesService`,
 * `estudoComercialService`) — nenhuma lógica de query nova é reimplementada
 * aqui além de agregação/normalização.
 */

import { docsGerados } from '@/services/documentosService';
import * as arquivosSvc from '@/services/documentosArquivosService';
import * as documentoVinculosService from '@/services/documentoVinculosService';
import { contratos, aditivos } from '@/services/contratosService';
import { propostas } from '@/services/proposalsService';
import { leadService } from '@/services/leadService';
import { estudoComercialService } from '@/services/estudoComercialService';
import * as clienteService from '@/services/clienteService';
import * as pacientesService from '@/services/pacientesService';

// ── Normalização — shape único de "linha de documento" para a UI ───────────
//
// Independente da coleção de origem (`documentos_gerados` ou
// `documentos_arquivos`) ou do caminho de descoberta (filtro estrutural ou
// `documento_vinculos`), toda linha devolvida por este service tem o MESMO
// formato — a UI nunca precisa saber de onde veio.

function normalizarDocumentoGerado(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    colecao: 'documentos_gerados',
    titulo: doc.titulo || '(sem título)',
    tipo: doc.categoria_documento || doc.template_nome_snapshot || null,
    status: doc.status || null,
    versao: doc.versao ?? null,
    documentoLogicoId: doc.documento_logico_id || null,
    criadoEm: doc.created || null,
    origem: {
      propostaId: doc.proposta_id || null,
      aditivoId: doc.aditivo_id || null,
      contratoId: doc.contrato_id || null,
      pacienteId: doc.paciente_id || null,
    },
  };
}

function normalizarDocumentoArquivo(doc) {
  if (!doc) return null;
  return {
    id: doc.id,
    colecao: 'documentos_arquivos',
    titulo: doc.titulo || '(sem título)',
    tipo: doc.tipo_documento || null,
    status: doc.status || null,
    versao: doc.versao ?? null,
    documentoLogicoId: null,
    criadoEm: doc.created || null,
    origem: {
      propostaId: null,
      aditivoId: null,
      contratoId: doc.contrato_id || null,
      pacienteId: doc.paciente_id || null,
    },
  };
}

/** Chave estável (colecao+id) usada para deduplicar documentos entre seções — nunca duplicar o MESMO documento físico em duas listas da mesma Pasta. */
function chaveDocumento(linha) {
  return `${linha.colecao}:${linha.id}`;
}

/**
 * Resolve uma lista de `documento_vinculos` para linhas de documento
 * normalizadas. Melhor esforço: um vínculo cujo documento referenciado não
 * existe mais (nunca deveria acontecer — `documento_vinculos` não tem
 * cascadeDelete — mas é tratado defensivamente) é ignorado e logado, nunca
 * lança exceção para a Pasta inteira.
 */
async function resolverVinculos(vinculos) {
  const resolvidos = await Promise.all(
    (vinculos || []).map(async (v) => {
      try {
        if (v.documento_colecao === 'documentos_gerados') {
          return normalizarDocumentoGerado(await docsGerados.buscarPorId(v.documento_id));
        }
        if (v.documento_colecao === 'documentos_arquivos') {
          return normalizarDocumentoArquivo(await arquivosSvc.buscarPorId(v.documento_id));
        }
        return null;
      } catch (err) {
        console.warn(
          `[documentFolderService] Vínculo ${v.id} aponta para documento inexistente ` +
          `(${v.documento_colecao}/${v.documento_id}) — ignorado.`, err?.message,
        );
        return null;
      }
    }),
  );
  return resolvidos.filter(Boolean);
}

/** Executa uma leitura auxiliar sem deixar sua falha derrubar a Pasta inteira (fail-open, mesmo padrão de PropostaFormModal/PacienteFormModal para Estudo Comercial). */
async function melhorEsforco(rotulo, fn, fallback) {
  try {
    return await fn();
  } catch (err) {
    console.warn(`[documentFolderService] Falha em "${rotulo}" — seção retorna vazia.`, err?.message);
    return fallback;
  }
}

// ── Pasta do Lead ────────────────────────────────────────────────────────
//
// Seções (UI spec da missão, §"UI — Lead"):
//   estudoComercial — versões do Estudo Comercial do Lead (doc/data/status)
//   propostas       — Propostas nascidas deste Lead + seus documentos gerados
//   documentos      — documentos ligados diretamente ao Lead via documento_vinculos
//                      (ex.: material comercial anexado manualmente)

export async function obterPastaLead(leadId) {
  if (!leadId) throw new Error('obterPastaLead: leadId é obrigatório.');

  const lead = await leadService.buscarPorId(leadId);

  const [estudoComercial, propostasDoLead, vinculos] = await Promise.all([
    melhorEsforco('estudoComercial do Lead', async () => {
      if (!lead.estudo_comercial_id) return null;
      const atual = await estudoComercialService.buscarPorId(lead.estudo_comercial_id);
      if (!atual?.numero_estudo) return { atual, versoes: [atual].filter(Boolean) };
      const versoes = await estudoComercialService.listar({
        filter: `numero_estudo = "${atual.numero_estudo}"`,
        sort: 'versao',
      });
      return { atual, versoes };
    }, null),

    melhorEsforco('propostas do Lead', async () => {
      // propostas.lead_id é TEXT (mig 046) — confiável para propostas nascidas
      // do fluxo automático Lead→Estudo Comercial (workflowExecutor.js:
      // criarPropostaRascunhoWF/criarPropostaDeSimulacaoWF); propostas criadas
      // via "+ Nova Proposta" nunca têm lead_id (ver PropostaFormModal.jsx —
      // corrigido para nunca inventar esse vínculo em vez de reconstruí-lo).
      const lista = await propostas.listar({ filter: `lead_id = "${leadId}"` });
      return Promise.all(lista.map(async (p) => {
        const docs = await melhorEsforco(
          `documentos da Proposta ${p.id}`,
          async () => (await docsGerados.listarPaginado(1, 50, {
            filter: `proposta_id = "${p.id}"`,
            sort: '-versao',
          })).dados.map(normalizarDocumentoGerado),
          [],
        );
        return {
          id: p.id,
          numeroProposta: p.numero_proposta || null,
          versao: p.versao ?? null,
          status: p.status || null,
          dataEmissao: p.data_emissao || null,
          valorTotal: p.valor_total ?? null,
          documentos: docs,
        };
      }));
    }, []),

    melhorEsforco(
      'vínculos diretos do Lead',
      () => documentoVinculosService.listarPorEntidade('leads', leadId),
      [],
    ),
  ]);

  const documentosDiretos = await resolverVinculos(vinculos);

  return {
    lead: {
      id: lead.id,
      nome: lead.nome,
      status: lead.status || null,
      temperatura: lead.temperatura || null,
      origem: lead.origem || null,
    },
    estudoComercial,
    propostas: propostasDoLead,
    documentos: documentosDiretos,
  };
}

// ── Pasta do Cliente ─────────────────────────────────────────────────────
//
// Seções (UI spec da missão, §"UI — Cliente"):
//   comercial   — Propostas ligadas ao Cliente (propostas.cliente_id) + seus docs
//   contratual  — Contratos do Cliente, cada um com seus Aditivos — CADA Aditivo
//                 com a SUA lista de documentos, nunca compartilhando cadeia de
//                 versão com outro Aditivo do mesmo Contrato (regra central da
//                 missão — ver documentoLogicoWritePath.js/localizarUltimaVersaoGerada)
//   outros      — documento_vinculos diretos no Cliente, deduplicados contra o
//                 que já apareceu em comercial/contratual (nunca mostra o MESMO
//                 documento físico duas vezes na mesma Pasta)
//
// Também devolve `pacientes` (só id/nome, sem documentos) — awareness do caso
// "Cliente com múltiplos Pacientes": a Pasta do Paciente nunca duplica estes
// documentos, apenas linka de volta para cá ("Ver documentos do Cliente").

export async function obterPastaCliente(clienteId) {
  if (!clienteId) throw new Error('obterPastaCliente: clienteId é obrigatório.');

  const cliente = await clienteService.buscarPorId(clienteId);
  const chavesUsadas = new Set();

  const [pacientesDoCliente, contratosDoCliente, propostasDoCliente, vinculos] = await Promise.all([
    melhorEsforco(
      'pacientes do Cliente',
      async () => (await pacientesService.listar({ filter: `cliente_id = "${clienteId}"` }))
        .map((p) => ({ id: p.id, nome: p.nome })),
      [],
    ),

    // Resolução Cliente → Contratos do Cliente → Aditivos/Documentos —
    // NUNCA o caminho reverso (varrer documentos_gerados inteiro), conforme
    // exigência de performance da missão (§20/§21).
    melhorEsforco('contratos do Cliente', async () => {
      const listaContratos = await contratos.listar({ filter: `cliente_id = "${clienteId}"` });
      return Promise.all(listaContratos.map(async (c) => {
        const [listaAditivos, docsDoContrato] = await Promise.all([
          melhorEsforco(`aditivos do Contrato ${c.id}`, () => aditivos.listarPorContrato(c.id), []),
          melhorEsforco(
            `documentos do Contrato ${c.id}`,
            async () => (await docsGerados.listarPaginado(1, 100, {
              filter: `contrato_id = "${c.id}"`,
              sort: '-versao',
            })).dados.map(normalizarDocumentoGerado),
            [],
          ),
        ]);
        docsDoContrato.forEach((d) => chavesUsadas.add(chaveDocumento(d)));

        // Partição determinística por aditivo_id — é EXATAMENTE isto que
        // impede "Aditivo 001" e "Aditivo 002" de aparecerem misturados
        // (mesma cadeia de versão) — cada aditivo só recebe os documentos
        // cujo `aditivo_id` estrutural aponta para ELE.
        const documentosBase = docsDoContrato.filter((d) => !d.origem.aditivoId);
        const aditivosComDocs = listaAditivos.map((a) => ({
          id: a.id,
          numero: a.numero || null,
          status: a.status || null,
          dataVigencia: a.data_vigencia || null,
          documentos: docsDoContrato.filter((d) => d.origem.aditivoId === a.id),
        }));

        return {
          id: c.id,
          numero: c.numero || null,
          status: c.status || null,
          vigenciaInicio: c.vigencia_inicio || null,
          vigenciaFim: c.vigencia_fim || null,
          documentos: documentosBase,
          aditivos: aditivosComDocs,
        };
      }));
    }, []),

    melhorEsforco('propostas do Cliente', async () => {
      // propostas.cliente_id é TEXT (mig 046) — elo direto Cliente→Proposta,
      // não depende de Contrato ter proposta_id (contratos NÃO tem esse campo
      // — confirmado; o único caminho estrutural é este).
      const lista = await propostas.listar({ filter: `cliente_id = "${clienteId}"` });
      return Promise.all(lista.map(async (p) => {
        const docs = await melhorEsforco(
          `documentos da Proposta ${p.id}`,
          async () => (await docsGerados.listarPaginado(1, 50, {
            filter: `proposta_id = "${p.id}"`,
            sort: '-versao',
          })).dados.map(normalizarDocumentoGerado),
          [],
        );
        docs.forEach((d) => chavesUsadas.add(chaveDocumento(d)));
        return {
          id: p.id,
          numeroProposta: p.numero_proposta || null,
          versao: p.versao ?? null,
          status: p.status || null,
          dataEmissao: p.data_emissao || null,
          documentos: docs,
        };
      }));
    }, []),

    melhorEsforco(
      'vínculos diretos do Cliente',
      () => documentoVinculosService.listarPorEntidade('clientes', clienteId),
      [],
    ),
  ]);

  const outrosResolvidos = await resolverVinculos(vinculos);
  // Deduplicação — um documento já mostrado em Contratual/Comercial nunca
  // reaparece em "Outros" só porque também tem um documento_vinculos
  // apontando pro Cliente (mesmo documento físico, uma visão só).
  const outros = outrosResolvidos.filter((d) => !chavesUsadas.has(chaveDocumento(d)));

  return {
    cliente: {
      id: cliente.id,
      nome: cliente.nome,
      status: cliente.status || null,
    },
    pacientes: pacientesDoCliente,
    comercial: { propostas: propostasDoCliente },
    contratual: { contratos: contratosDoCliente },
    outros,
  };
}

// ── Pasta do Paciente ────────────────────────────────────────────────────
//
// Seções (UI spec da missão, §"UI — Paciente"):
//   assistencial   — documentos_gerados ligados ao Paciente (planos, avaliações)
//   anexos         — documentos_arquivos ligados ao Paciente (RG/CPF/exames/etc.
//                    — mesma fonte já usada por PacienteAnexosSection, reaproveitada
//                    aqui, nunca duplicada)
//   relacionamento — apenas REFERÊNCIAS de navegação (Cliente/Contratos) — NUNCA
//                    os documentos do Cliente em si. "Ver documentos do Cliente"
//                    navega para obterPastaCliente(), não copia nada para cá.

export async function obterPastaPaciente(pacienteId) {
  if (!pacienteId) throw new Error('obterPastaPaciente: pacienteId é obrigatório.');

  const paciente = await pacientesService.buscarPorId(pacienteId);

  const [assistencial, anexos, contratosDoPaciente, clienteRef] = await Promise.all([
    melhorEsforco(
      'documentos assistenciais do Paciente',
      async () => (await docsGerados.listarPorPaciente(pacienteId)).map(normalizarDocumentoGerado),
      [],
    ),
    melhorEsforco(
      'anexos do Paciente',
      async () => (await arquivosSvc.listarPorPaciente(pacienteId)).map(normalizarDocumentoArquivo),
      [],
    ),
    melhorEsforco(
      'contratos do Paciente (navegação)',
      async () => (await contratos.listar({ filter: `paciente_id = "${pacienteId}"` }))
        .map((c) => ({ id: c.id, numero: c.numero || null, status: c.status || null })),
      [],
    ),
    melhorEsforco('cliente do Paciente (navegação)', async () => {
      if (!paciente.cliente_id) return null;
      const cliente = await clienteService.buscarPorId(paciente.cliente_id);
      return { id: cliente.id, nome: cliente.nome };
    }, null),
  ]);

  return {
    paciente: {
      id: paciente.id,
      nome: paciente.nome,
      status: paciente.status || null,
    },
    assistencial,
    anexos,
    relacionamento: {
      cliente: clienteRef,
      contratos: contratosDoPaciente,
    },
  };
}

export const documentFolderService = {
  obterPastaLead,
  obterPastaCliente,
  obterPastaPaciente,
};

export default documentFolderService;
