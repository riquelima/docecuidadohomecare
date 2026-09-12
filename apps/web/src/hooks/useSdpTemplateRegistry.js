/**
 * hooks/useSdpTemplateRegistry.js
 *
 * B13 - Fase 4A - Etapa 2: hook de estado do Document Studio sobre o
 * Template Registry PERSISTENTE real da SDP (`registry-persistencia`,
 * B13 fase 1) - nunca o Registry em memoria. Mesmo padrao arquitetural de
 * `useTemplates.js` (estado de UI sobre um service), mas consumindo
 * EXCLUSIVAMENTE a fachada publica `@/lib/sdp` + o wiring de persistencia
 * (`@/lib/documentos-sdp/registry-persistencia`) - nunca `lib/sdp/engine|
 * dds|platform` diretamente (CT-04) e nunca `@/lib/documentEngine` (este
 * hook e Document Studio, nao um consumidor migrado - nao substitui
 * nenhuma tela existente).
 *
 * Usa o cliente PocketBase REAL do app (`@/lib/pocketbaseClient`, o mesmo
 * de todas as outras telas) - por isso so funciona de fato quando o PO
 * tiver executado as migrations 128-132 no ambiente oficial (B13_CUTOVER.md
 * Bloqueio B); antes disso, `hidratar()` roda contra uma collection vazia
 * (0 templates) e a tela mostra esse estado claramente, sem falhar.
 *
 * EPIC-021 — Reset da Baseline, Estágio 1 do gate do Document Studio
 * (`EPIC-021_DOCUMENT_STUDIO_GATE_PLANO_TECNICO.md` §2): adicionadas as
 * operações de ciclo de vida de template (criar/atualizar/publicar/
 * arquivar/histórico) — todas delegam para `@/lib/document-studio`
 * (a "porta" do módulo B12, que por sua vez delega 1:1 para a Document API
 * via `@/lib/sdp`, CT-04), sempre passando `{ registry: registryRef.current }`
 * para operar sobre o MESMO registry persistente já hidratado por
 * `carregar()` — mesmo padrão já usado por `gerar()` acima. Cada operação de
 * escrita recarrega a lista (`carregar()`) ao final, para a UI refletir o
 * estado real do Registry persistente, nunca um estado otimista local.
 */
import { useState, useCallback, useRef, useMemo } from 'react';
import pb from '@/lib/pocketbaseClient';
import { SDP } from '@/lib/sdp';
import { criarRegistryPersistente } from '@/lib/documentos-sdp/registry-persistencia/index.js';
import {
  criarRascunhoNoStudio, salvarEdicaoDoStudio, abrirTemplateParaEdicao,
  publicarDoStudio, arquivarDoStudio, historicoDoStudio,
} from '@/lib/document-studio';

export function useSdpTemplateRegistry() {
  const registryRef = useRef(null);
  const [templates, setTemplates] = useState([]);
  // SDP CUTOVER FINAL · Etapa 2 (2026-07-22) — BUG FIX: `listar({})` (abaixo)
  // não filtra por `estado` — um template arquivado (ex.: duplicado legado
  // descontinuado, ver `manifesto.js`) continuava aparecendo em QUALQUER tela
  // que consumisse este hook, só trocando o selo. Achado real: dois
  // consumidores independentes exibiam o mesmo item arquivado, porque cada
  // um filtrava (ou não) por conta própria. Centralizado aqui — `templates`
  // continua sendo a lista COMPLETA (uso: "Modelos"/`DocumentStudioPage.jsx`,
  // que precisa poder auditar arquivados via toggle, exclusivo de quem
  // gerencia — ver `capacidadesModelos()` em `lib/roles.js`); `templatesAtivos`
  // é a mesma lista sem `arquivado`, para quem só quer ver o que está em uso
  // — inclusive a leitura de "Modelos" para financeiro/comercial/enfermagem.
  // `DocumentStudioPage.jsx` é o único consumidor deste hook.
  const templatesAtivos = useMemo(() => templates.filter((t) => t.estado !== 'arquivado'), [templates]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);
  const [hidratado, setHidratado] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      if (!registryRef.current) {
        registryRef.current = criarRegistryPersistente({ pb });
      }
      await registryRef.current.hidratar();
      setHidratado(true);
      const lista = registryRef.current.listar({});
      setTemplates(lista);
      return lista;
    } catch (e) {
      setErro(e);
      setTemplates([]);
      throw e;
    } finally {
      setCarregando(false);
    }
  }, []);

  const gerar = useCallback((templateId, contexto, opcoes = {}) => {
    if (!registryRef.current) throw new Error('Registry ainda não hidratado — chame carregar() primeiro.');
    const marca = opcoes.marca ?? SDP.neutralBrandedTestBrand();
    return SDP.generate(templateId, contexto, { registry: registryRef.current, marca, ...opcoes });
  }, []);

  const previsualizar = useCallback((arvoreResolvida, opcoes = {}) => {
    const marca = opcoes.marca ?? SDP.neutralBrandedTestBrand();
    return SDP.preview(arvoreResolvida, { marca, destino: 'html', ...opcoes });
  }, []);

  const imprimir = useCallback((arvoreResolvida, opcoes = {}) => {
    const marca = opcoes.marca ?? SDP.neutralBrandedTestBrand();
    return SDP.print(arvoreResolvida, { marca, ...opcoes });
  }, []);

  const exportar = useCallback((arvoreResolvida, formato, opcoes = {}) => {
    const marca = opcoes.marca ?? SDP.neutralBrandedTestBrand();
    return SDP.export(arvoreResolvida, formato, { marca, ...opcoes });
  }, []);

  function exigirRegistry() {
    if (!registryRef.current) throw new Error('Registry ainda não hidratado — chame carregar() primeiro.');
    return registryRef.current;
  }

  /**
   * Cria um template novo em `rascunho` (Estágio 1 do gate do Document
   * Studio) e recarrega a lista. `await` no retorno de `criarRascunhoNoStudio`
   * é necessário porque, contra o Registry PERSISTENTE (`registry-persistencia`),
   * `registrar()` é assíncrono (persiste no PocketBase antes de resolver) —
   * ao contrário do Registry em memória, que é síncrono; `await` funciona
   * corretamente para os dois casos.
   */
  const criarTemplate = useCallback(async (definicao, opcoes = {}) => {
    const registry = exigirRegistry();
    const registro = await criarRascunhoNoStudio(definicao, { registry, ...opcoes });
    await carregar();
    return registro;
  }, [carregar]);

  /** Abre um template para edição — árvore + projeção de edição (ADR-004), via Registry persistente. */
  const abrirParaEdicao = useCallback((id, opcoes = {}) => {
    const registry = exigirRegistry();
    return abrirTemplateParaEdicao(id, { registry, ...opcoes });
  }, []);

  /** Salva uma edição (projeção → árvore validada → Registry persistente) e recarrega a lista. */
  const salvarEdicao = useCallback(async (id, projecao, opcoes = {}) => {
    const registry = exigirRegistry();
    const registro = await salvarEdicaoDoStudio(id, projecao, { registry, ...opcoes });
    await carregar();
    return registro;
  }, [carregar]);

  /** Publica um template (`rascunho` → `publicado`) e recarrega a lista. */
  const publicarTemplate = useCallback(async (id, opcoes = {}) => {
    const registry = exigirRegistry();
    const registro = await publicarDoStudio(id, { registry, ...opcoes });
    await carregar();
    return registro;
  }, [carregar]);

  /** Arquiva um template (`publicado`/`rascunho` → `arquivado`) e recarrega a lista. */
  const arquivarTemplate = useCallback(async (id, opcoes = {}) => {
    const registry = exigirRegistry();
    const registro = await arquivarDoStudio(id, { registry, ...opcoes });
    await carregar();
    return registro;
  }, [carregar]);

  /** Histórico de versões de um template (somente leitura — não recarrega a lista). */
  const historicoTemplate = useCallback((id, opcoes = {}) => {
    const registry = exigirRegistry();
    return historicoDoStudio(id, { registry, ...opcoes });
  }, []);

  return {
    templates, templatesAtivos, carregando, erro, hidratado,
    carregar, gerar, previsualizar, imprimir, exportar,
    criarTemplate, abrirParaEdicao, salvarEdicao, publicarTemplate, arquivarTemplate, historicoTemplate,
    _registry: registryRef.current,
  };
}
