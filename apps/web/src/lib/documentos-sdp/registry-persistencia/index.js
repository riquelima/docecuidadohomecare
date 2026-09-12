/**
 * documentos-sdp/registry-persistencia · index.js
 *
 * B13 — Template Registry PERSISTENTE sobre PocketBase, para consumidores
 * reais da SDP (workflowExecutor, ContratoViewModal, PropostaViewModal,
 * GestaoDocumentosPage, contratoDocumentoService). Fecha a lacuna registrada
 * desde o B8 ("uma implementação real sobre PocketBase... é responsabilidade
 * de wiring de implantação, fora do escopo") — este é exatamente esse
 * wiring, vivendo fora de `lib/sdp/` (SC-ARQ-02 · CT-04: nenhum import de
 * `lib/sdp/engine|dds|platform`; usa exclusivamente `criarTemplateRegistry`
 * reexportado por `@/lib/sdp` desde o B13).
 *
 * DESENHO (documentado em detalhe no B13_HOMOLOGACAO.md):
 * - Núcleo síncrono intocado: `criarTemplateRegistry({ store })` é o MESMO
 *   factory já testado desde o B8 — nenhuma lógica de validação/versionamento
 *   /integridade/permissão é duplicada aqui.
 * - Leitura (obter/listar/historico/templatesQueReferenciam) permanece
 *   100% SÍNCRONA — o núcleo lê do store em memória já hidratado. É o que
 *   permite injetar esta instância em `gerarDocumento({ registry })`, cujo
 *   caminho quente chama `registry.obter(...)` sem await.
 * - Escrita (registrar/atualizar/publicar/arquivar) é ASSÍNCRONA: delega
 *   primeiro ao núcleo síncrono (que já valida/versiona/verifica integridade
 *   em memória) e, só depois de sucesso, grava (write-through) em
 *   `sdp_templates`/`sdp_template_versoes`. Falha na escrita em PocketBase
 *   reverte o núcleo em memória para o estado anterior (fail-closed, mesmo
 *   espírito de CT-08) e propaga o erro — nunca deixa memória e banco
 *   divergentes silenciosamente.
 * - `hidratar()` deve ser chamado (e aguardado) uma vez, no boot do
 *   consumidor, ANTES de qualquer geração — replay direto no store (bypassa
 *   as regras de `registrar`/`atualizar`, que não aceitam re-injetar um
 *   registro já em versão N/histórico completo; a validação já ocorreu
 *   quando o registro foi escrito pela primeira vez).
 */
import { criarTemplateRegistry } from '@/lib/sdp';
import { criarStoreHidratavel } from './store-hidratavel.js';
import {
  carregarTudoParaHidratacao,
  criarTemplatePersistido,
  atualizarTemplatePersistido,
  reverterCriacao,
} from './pocketbase-adapter.js';

export function criarRegistryPersistente({ pb }) {
  if (!pb) throw new Error('criarRegistryPersistente exige { pb } — cliente PocketBase');

  const store = criarStoreHidratavel();
  const nucleo = criarTemplateRegistry({ store });
  const idParaLinhaPb = new Map();
  let hidratado = false;

  async function hidratar() {
    const registros = await carregarTudoParaHidratacao(pb);
    for (const registro of registros) {
      const { _pbRowId, ...registroPuro } = registro;
      store._hidratarRegistroBruto(registroPuro.id, registroPuro);
      idParaLinhaPb.set(registroPuro.id, _pbRowId);
    }
    hidratado = true;
    return registros.length;
  }

  function exigirHidratado() {
    if (!hidratado) {
      throw new Error('registry-persistencia: hidratar() precisa ser chamado (e aguardado) antes de qualquer operação — nenhum dado carregado do PocketBase ainda');
    }
  }

  async function registrar(definicao, opcoesOp = {}) {
    exigirHidratado();
    const registro = nucleo.registrar(definicao, opcoesOp); // síncrono — já validado/versionado/íntegro em memória
    try {
      const pbRowId = await criarTemplatePersistido(pb, registro);
      idParaLinhaPb.set(registro.id, pbRowId);
      return registro;
    } catch (e) {
      store.remover(registro.id); // rollback em memória — nunca deixa registro "fantasma" sem persistência real
      throw e;
    }
  }

  async function atualizar(id, definicaoParcial = {}, opcoesOp = {}) {
    exigirHidratado();
    const anterior = store.obter(id);
    const registro = nucleo.atualizar(id, definicaoParcial, opcoesOp); // síncrono — CT-09/CT-08 já aplicados em memória
    const pbRowId = idParaLinhaPb.get(id);
    const novaEntrada = registro.historico[registro.historico.length - 1];
    try {
      await atualizarTemplatePersistido(pb, pbRowId, registro, novaEntrada);
      return registro;
    } catch (e) {
      if (anterior) store.atualizar(id, anterior); // rollback em memória para o estado pré-update
      throw e;
    }
  }

  async function publicar(id, opcoesOp = {}) {
    exigirHidratado();
    const anterior = store.obter(id);
    const registro = nucleo.publicar(id, opcoesOp);
    const pbRowId = idParaLinhaPb.get(id);
    try {
      await atualizarTemplatePersistido(pb, pbRowId, registro, null); // publicar() não cria entrada de histórico
      return registro;
    } catch (e) {
      if (anterior) store.atualizar(id, anterior);
      throw e;
    }
  }

  async function arquivar(id, opcoesOp = {}) {
    exigirHidratado();
    const anterior = store.obter(id);
    const registro = nucleo.arquivar(id, opcoesOp);
    const pbRowId = idParaLinhaPb.get(id);
    try {
      await atualizarTemplatePersistido(pb, pbRowId, registro, null); // arquivar() não cria entrada de histórico
      return registro;
    } catch (e) {
      if (anterior) store.atualizar(id, anterior);
      throw e;
    }
  }

  function obter(id, opcoesOp = {}) {
    exigirHidratado();
    return nucleo.obter(id, opcoesOp);
  }

  function listar(filtro = {}) {
    exigirHidratado();
    return nucleo.listar(filtro);
  }

  function historico(id) {
    exigirHidratado();
    return nucleo.historico(id);
  }

  function templatesQueReferenciam(chave) {
    exigirHidratado();
    return nucleo.templatesQueReferenciam(chave);
  }

  return Object.freeze({
    hidratar,
    registrar, atualizar, publicar, arquivar, obter, listar, historico, templatesQueReferenciam,
    /** Exposto só para diagnóstico/testes deste wiring — nunca consumido pela SDP. */
    _diagnostico: Object.freeze({ estaHidratado: () => hidratado, totalPersistido: () => idParaLinhaPb.size }),
  });
}

export { reverterCriacao };
