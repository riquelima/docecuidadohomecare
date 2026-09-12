/**
 * SDP CUTOVER FINAL · Etapa 3.1 (2026-07-22) — Form Renderer genérico do
 * Document Studio. Gera um formulário a partir do CATALOGO de placeholders
 * do template selecionado (ou, na ausência de CATALOGO local, da lista
 * achatada de `placeholders` já persistida no Registry) — elimina a
 * necessidade de digitar o "Contexto (JSON)" inteiro à mão para o caso
 * comum (campos escalares: texto, data, moeda). Campos array continuam
 * como JSON, mas isolados por prop (não o documento inteiro).
 *
 * Escopo desta ferramenta (decisão do usuário): serve o Document Studio,
 * homologação e geração manual — NÃO substitui as interfaces especializadas
 * de negócio (CRM/Contratos/PAD/Financeiro), que continuam montando o
 * contexto automaticamente via mappers (`context-builder/mappers/*`) e
 * chamando `gerarDocumentoViaSdp()` diretamente, sem esta tela.
 *
 * Toda a lógica de agrupamento/tipo de widget/parsing vive em
 * `lib/documentos-sdp/publisher/form-renderer-utils.js` (funções puras,
 * testadas sem DOM) — este arquivo só faz a renderização e o estado local.
 */
import React, { useEffect, useMemo, useState } from 'react';
// Wave 2 — Field, Input e Textarea do Design System. O par
// `<Label htmlFor>` + `<Input id>` some: o vínculo rótulo↔campo passa a ser
// garantido pelo componente, e não por um `id` repetido à mão.
import { Field, Input, Textarea, Alert, AlertDescription } from '@/design-system';
import { AlertTriangle } from 'lucide-react';
import { obterCatalogoPorCodigo } from '@/lib/documentos-sdp/publisher/catalogo-por-codigo.js';
import { agruparCatalogoPorNamespace, tipoWidget, chaveCampo, construirContextoDeValoresForm, rotuloDoCampo } from '@/lib/documentos-sdp/publisher/form-renderer-utils.js';

/** Achata um contexto aninhado (`{ns: {campo: valor}}`) de volta para `{'ns.campo': valor}` — usado para inicializar o formulário a partir de um `value` controlado (ex.: ao trocar de template ou restaurar um rascunho). */
function achatarContexto(contexto) {
  const plano = {};
  for (const [ns, campos] of Object.entries(contexto ?? {})) {
    if (!campos || typeof campos !== 'object') continue;
    for (const [campo, valor] of Object.entries(campos)) {
      plano[chaveCampo(ns, campo)] = Array.isArray(valor) || (valor && typeof valor === 'object')
        ? { __widget: 'array-json', texto: JSON.stringify(valor, null, 2) }
        : (valor ?? '');
    }
  }
  return plano;
}

/** Deriva um CATALOGO mínimo (todos os campos como texto/escalar) a partir da lista achatada `placeholders` do Registry — usado só quando não há CATALOGO local (`obterCatalogoPorCodigo` retornou `null`). */
function catalogoMinimoDePlaceholders(placeholders) {
  return (placeholders ?? [])
    .filter((p) => p.namespace !== 'empresa') // empresa vem sempre da marca (SC-FUND-02) — nunca input do usuário
    .map((p) => ({ namespace: p.namespace, campo: p.campo, tipo: 'texto', cardinalidade: 'escalar' }));
}

export default function FormularioContextoAutomatico({ codigo, placeholdersRegistry, value, onChange }) {
  const [catalogo, setCatalogo] = useState(null);
  const [origemCatalogo, setOrigemCatalogo] = useState(null); // 'local' | 'registry' | null (carregando)
  const [valoresPorChave, setValoresPorChave] = useState({});

  useEffect(() => {
    let cancelado = false;
    setCatalogo(null);
    setOrigemCatalogo(null);
    obterCatalogoPorCodigo(codigo).then((cat) => {
      if (cancelado) return;
      if (cat && cat.length > 0) {
        setCatalogo(cat);
        setOrigemCatalogo('local');
      } else {
        setCatalogo(catalogoMinimoDePlaceholders(placeholdersRegistry));
        setOrigemCatalogo('registry');
      }
    });
    setValoresPorChave(achatarContexto(value));
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codigo]);

  const grupos = useMemo(() => agruparCatalogoPorNamespace(catalogo ?? []), [catalogo]);

  function atualizarCampo(chave, novoValor) {
    const proximos = { ...valoresPorChave, [chave]: novoValor };
    setValoresPorChave(proximos);
    const { contexto, erros } = construirContextoDeValoresForm(proximos);
    onChange(contexto, erros);
  }

  if (catalogo === null) {
    return <div className="text-xs text-muted-foreground p-2">Carregando campos do template…</div>;
  }

  const namespaces = Object.keys(grupos);
  if (namespaces.length === 0) {
    return <div className="text-xs text-muted-foreground p-2">Este template não referencia nenhum placeholder de negócio (só dados institucionais/marca).</div>;
  }

  return (
    <div className="space-y-4">
      {origemCatalogo === 'registry' && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            Catálogo detalhado (tipo/data/moeda) indisponível para este código — campos exibidos como texto simples.
          </AlertDescription>
        </Alert>
      )}
      {namespaces.map((ns) => (
        <div key={ns} className="space-y-2">
          {/* O namespace é identificador de template: humanizado para separar
              as palavras, e em caixa natural pelo mesmo motivo do rótulo do
              campo — `PACIENTE` não é o padrão da plataforma. */}
          <div className="text-xs font-semibold text-muted-foreground">{rotuloDoCampo(ns)}</div>
          <div className="grid grid-cols-1 gap-2">
            {grupos[ns].map((entrada) => {
              const chave = chaveCampo(ns, entrada.campo);
              const widget = tipoWidget(entrada);
              const valorAtual = valoresPorChave[chave] ?? (widget === 'array-json' ? { __widget: 'array-json', texto: '' } : '');
              return (
                <Field key={chave} label={rotuloDoCampo(entrada.campo)}>
                  {widget === 'array-json' ? (
                    <Textarea
                      className="font-mono text-xs"
                      rows={3}
                      placeholder='[{"...": "..."}] (JSON)'
                      value={valorAtual.texto ?? ''}
                      onChange={(e) => atualizarCampo(chave, { __widget: 'array-json', texto: e.target.value })}
                    />
                  ) : widget === 'texto-longo' ? (
                    <Textarea rows={2} value={valorAtual} onChange={(e) => atualizarCampo(chave, e.target.value)} />
                  ) : widget === 'data' ? (
                    <Input type="date" value={valorAtual} onChange={(e) => atualizarCampo(chave, e.target.value)} />
                  ) : widget === 'moeda' ? (
                    <Input type="number" step="0.01" value={valorAtual} onChange={(e) => atualizarCampo(chave, e.target.value)} />
                  ) : (
                    <Input type="text" value={valorAtual} onChange={(e) => atualizarCampo(chave, e.target.value)} />
                  )}
                </Field>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
