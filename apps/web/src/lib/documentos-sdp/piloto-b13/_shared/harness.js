/**
 * B13 · Piloto de conversao - harness compartilhado dos 6 templates piloto
 * (1 por categoria). Vive fora de lib/sdp/ (SC-ARQ-02 - CT-04) - importa
 * exclusivamente a fachada publica @/lib/sdp.
 */
import { SDP, criarTemplateRegistry, criarBuilder, catalogoPlaceholders } from '@/lib/sdp';

export function novoRegistryDeTeste() {
  return criarTemplateRegistry();
}

export function executarGoldenFlow({ registry, codigo, nome, categoria, arvore, contexto, marca, catalogoNegocio = [] }) {
  const catalogo = catalogoPlaceholders(catalogoNegocio);
  const registrado = SDP.registerTemplate({ codigo, nome, categoria, arvore, autor: 'piloto-b13' }, { registry, catalogo });
  const publicado = SDP.publishTemplate(registrado.id, { registry });

  const gerado = SDP.generate(publicado.id, contexto, { registry, marca });
  const { html, avisos: avisosHtml } = SDP.preview(gerado.arvore, { marca, destino: 'html' });
  const impresso = SDP.print(gerado.arvore, { marca });
  const exportado = SDP.export(gerado.arvore, 'html', { marca });

  return { registrado, publicado, gerado, html, avisosHtml, impresso, exportado };
}

export function saidaSemResiduoDeHtmlLegado(html) {
  const problemas = [];
  if (/\{\{\s*[A-Z]/.test(html)) problemas.push('placeholder em MAIUSCULAS nao resolvido encontrado na saida (sintaxe legada residual)');
  return problemas;
}

export function extrairEsqueletoArvore(arvore) {
  const titulos = [];
  const rotulosField = [];
  (function visitar(nos) {
    for (const no of nos ?? []) {
      if (no.tipo === 'Section' && no.props?.titulo) titulos.push(no.props.titulo);
      if (no.tipo === 'Field' && no.props?.rotulo) rotulosField.push(no.props.rotulo);
      if (Array.isArray(no.filhos)) visitar(no.filhos);
    }
  })(arvore.filhos);
  return { titulos, rotulosField };
}

export function extrairEsqueletoLegado(html) {
  const titulos = [...html.matchAll(/doc-section__band-title">([^<]+)</g)].map((m) => m[1].trim());
  const th = [...html.matchAll(/<th[^>]*>([^<]+)</g)].map((m) => m[1].trim());
  return { titulos, th };
}

export { criarBuilder };
