/**
 * aquecerManifesto.js — pré-carrega os 55 templates do manifesto.
 * ============================================================================
 * Fase 4 da reestruturação (11/09/2026). Uso EXCLUSIVO de teste.
 *
 * POR QUE ISTO EXISTE
 * -------------------
 * `publicarTemplates()` percorre o manifesto chamando `importarTemplate()` e
 * `importarCatalogo()` de cada entrada — 110 imports dinâmicos. Na PRIMEIRA vez,
 * o custo inclui transformar e carregar os módulos; nas seguintes, o cache do
 * runtime devolve na hora.
 *
 * Quando esse custo é pago DENTRO de um `it()`, quem paga a conta é o primeiro
 * caso do arquivo — e, na suíte cheia, com vários workers disputando CPU, ele
 * estoura o `testTimeout` de 5000 ms. O sintoma é cruel de diagnosticar: os
 * mesmos arquivos passam folgados quando rodados sozinhos, e o conjunto que
 * falha muda a cada execução, porque depende de qual worker pegou qual arquivo.
 *
 * A resposta NÃO é subir o timeout: isso apagaria o sinal de lentidão real em
 * todos os outros arquivos. A resposta é tirar o custo do orçamento do caso —
 * pagá-lo uma vez, num `beforeAll` com orçamento próprio, que é o padrão que o
 * repositório já usa em `workflowExecutor.eventosVida.test.js`.
 *
 *   import { aquecerManifesto } from '<...>/publisher/aquecerManifesto.js';
 *   beforeAll(aquecerManifesto, 60000);
 *
 * Depois disso, o que o caso mede é o que ele afirma medir: construção de
 * árvore, validação e persistência — não a latência de carregar 110 módulos.
 */
import { MANIFESTO_TEMPLATES } from './manifesto.js';

/** Carrega template e catálogo de todas as entradas do manifesto, uma vez. */
export async function aquecerManifesto() {
  await Promise.all(
    MANIFESTO_TEMPLATES.flatMap((item) => [item.importarTemplate(), item.importarCatalogo()]),
  );
}
