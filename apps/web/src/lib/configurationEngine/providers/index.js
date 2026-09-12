/**
 * configurationEngine/providers/index.js
 *
 * Barrel export dos providers do Configuration Engine.
 *
 * Consumers externos (ex.: configurationEngine.js) devem importar
 * exclusivamente o CacheManager — nunca os providers individuais.
 *
 * Os providers individuais são exportados apenas para testes unitários
 * e para diagnóstico.
 */

export { CacheManager }         from './CacheManager.js';
export { MemoryCacheProvider }  from './MemoryCacheProvider.js';
export { LocalCacheProvider }   from './LocalCacheProvider.js';
