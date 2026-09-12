/**
 * SDP Publishing (2026-07-17) · Template Registry Publisher — mecanismo
 * OFICIAL de publicação dos templates da SDP para o Template Registry.
 *
 * Não altera Semantic Tree / Smart Layout Engine / Component Library /
 * DocumentBuilder / Render Engine / DocHeader / DocFooter — é uma camada de
 * ORQUESTRAÇÃO fina sobre a fachada pública já existente (`@/lib/sdp`:
 * `SDP.registerTemplate`/`SDP.updateTemplate`/`SDP.publishTemplate`) e sobre
 * o wiring de persistência já homologado (`documentos-sdp/registry-persistencia`).
 * Todo o versionamento automático, snapshot de histórico (CT-09) e checagem
 * de integridade pós-escrita (CT-08) já vêm de fábrica do Template Registry
 * (B8) — nada disso é reimplementado aqui.
 *
 * FLUXO por item do manifesto (`./manifesto.js`):
 *  1. Importa o módulo `template.js` real e executa `construirArvore()` —
 *     a MESMA função usada em produção (Master Layout + Smart Layout Engine
 *     + Component Library v1.2 atuais, sem cópia).
 *  2. Localiza o registro existente no Registry por `codigo` (via
 *     `listar()` — o Registry indexa por `id` interno, não por `codigo`).
 *  3a. Se já existe: `SDP.updateTemplate(id, { arvore }, opts)` — o Registry
 *      compara com a árvore anterior, versiona (+1), snapshota a versão
 *      anterior no histórico (CT-09) e volta o estado para `rascunho`.
 *  3b. Se nunca existiu: `SDP.registerTemplate(definicao, opts)` — cria em
 *      `rascunho` v1.
 *  4. `SDP.publishTemplate(id, opts)` — promove `rascunho → publicado`
 *     (idempotente se já publicado).
 *  5. Relata, por item: código, id, versão/estado antes e depois, e se
 *     houve mudança real de conteúdo.
 *
 * Republicar um template já publicado (ex.: após editar `template.js`) é
 * rodar este mesmo mecanismo de novo — nenhuma migration manual por
 * alteração de layout (requisito 7 do brief SDP Publishing).
 */
import { SDP, catalogoPlaceholders } from '@/lib/sdp';
import { MANIFESTO_TEMPLATES } from './manifesto.js';

export { MANIFESTO_TEMPLATES };

/**
 * @param {object} opcoes
 * @param {object} opcoes.registry - instância do Registry a usar (produção:
 *   `criarRegistryPersistente({ pb })` já hidratado; testes: Registry em
 *   memória). Obrigatório — este módulo nunca assume a instância padrão da
 *   fachada, para nunca publicar "sem querer" contra o store errado.
 * @param {Array}  [opcoes.manifesto] - por padrão, `MANIFESTO_TEMPLATES`.
 * @param {string} [opcoes.autor] - autor registrado no histórico de versão.
 * @param {string} [opcoes.motivo] - motivo registrado no snapshot de versão.
 * @returns {Promise<Array>} um resultado por item do manifesto.
 */
export async function publicarTemplates({ registry, manifesto = MANIFESTO_TEMPLATES, autor, motivo, sobrescreverPublicados = false } = {}) {
  if (!registry) throw new Error('publicarTemplates exige { registry } — instância do Template Registry (persistente ou em memória)');

  const resultados = [];
  for (const item of manifesto) {
    const modTemplate = await item.importarTemplate();
    const { CODIGO, NOME, CATEGORIA, construirArvore } = modTemplate;
    if (CODIGO !== item.codigo) {
      throw new Error(`Publisher: manifesto declara codigo "${item.codigo}" mas o template exporta CODIGO "${CODIGO}" — corrija o manifesto ou o template antes de publicar`);
    }

    let catalogo;
    if (item.importarCatalogo) {
      const modCatalogo = await item.importarCatalogo();
      catalogo = catalogoPlaceholders(modCatalogo.CATALOGO);
    }

    const arvore = construirArvore();
    const validacao = SDP.validate(arvore);
    if (!validacao.valida) {
      throw new Error(`Publisher: SDP.validate falhou para "${CODIGO}": ${JSON.stringify(validacao.erros)}`);
    }

    const candidatos = registry.listar({ categoria: item.categoria ?? CATEGORIA }).filter((r) => r.codigo === CODIGO);
    if (candidatos.length > 1) {
      throw new Error(`Publisher: mais de um template no Registry com codigo "${CODIGO}" (${candidatos.map((c) => c.id).join(', ')}) — resolução manual necessária antes de publicar`);
    }

    let registro;
    let versaoAnterior = null;
    let estadoAnterior = null;
    let acao;
    if (candidatos.length === 1) {
      const resumo = candidatos[0];
      // SDP-PO-013 (guard anti-deriva, 13/08/2026): a árvore VIVA de um
      // template já PUBLICADO pode ter evoluído por migrations de dados
      // (caso real: `proposta-comercial` — 12 migrations, 185→195, moldaram
      // o modelo premium homologado direto na árvore publicada, e o
      // `template.js` do piloto-b13 NÃO acompanhou). Republicar por cima a
      // partir do manifesto REVERTERIA silenciosamente todas essas
      // correções. Por padrão, o Publisher agora PRESERVA templates
      // publicados; sobrescrever exige opt-in explícito
      // (`sobrescreverPublicados: true`) — nunca acontece "sem querer".
      if (resumo.estado === 'publicado' && !sobrescreverPublicados) {
        resultados.push({
          codigo: CODIGO,
          id: resumo.id,
          acao: 'preservado-publicado',
          versaoAnterior: resumo.versaoAtual,
          versaoNova: resumo.versaoAtual,
          estadoAnterior: resumo.estado,
          estadoNovo: resumo.estado,
          mudouConteudo: false,
          aviso: 'Template já publicado — árvore viva preservada (guard anti-deriva SDP-PO-013). Use { sobrescreverPublicados: true } para forçar.',
        });
        continue;
      }
      versaoAnterior = resumo.versaoAtual;
      estadoAnterior = resumo.estado;
      registro = await SDP.updateTemplate(
        resumo.id,
        { arvore, motivo: motivo ?? 'SDP Publishing — republicação via Publisher oficial (Smart Layout Engine v1.2)' },
        { registry, autor, catalogo },
      );
      registro = await SDP.publishTemplate(registro.id, { registry, autor });
      acao = 'republicado';
    } else {
      registro = await SDP.registerTemplate(
        { codigo: CODIGO, nome: NOME ?? CODIGO, categoria: item.categoria ?? CATEGORIA, arvore, autor },
        { registry, catalogo },
      );
      registro = await SDP.publishTemplate(registro.id, { registry, autor });
      acao = 'registrado-e-publicado';
    }

    resultados.push({
      codigo: CODIGO,
      id: registro.id,
      acao,
      versaoAnterior,
      versaoNova: registro.versaoAtual,
      estadoAnterior,
      estadoNovo: registro.estado,
      mudouConteudo: candidatos.length === 0 || versaoAnterior !== registro.versaoAtual,
      componentes: registro.componentes,
      placeholders: registro.placeholders,
    });
  }
  return resultados;
}
