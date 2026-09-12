import React from 'react';
import { Input } from '@/design-system';
import { Button } from '@/design-system';

/**
 * EditorListaObjetos.jsx — FASE 1 (origem Profissional, SDP-PO-013,
 * 2026-08-31): componente reutilizável para editar um campo que é uma
 * LISTA de objetos estruturados (uma Table/ListBlock real na árvore
 * publicada — ex.: `avaliacaoProfissional.criterios`, colunas
 * `criterio`/`nota`/`observacoes`), em vez de transformar o array numa
 * única `<Textarea>` com JSON solto (proibido pelo comando do PO da Fase
 * 1: "Não transformar arrays em textarea").
 *
 * Não existia nenhum componente genérico equivalente no Design System nem
 * em nenhuma tela existente do Wizard antes desta entrega (levantamento
 * feito antes de implementar — `Field`/`Input`/`Textarea`/`Select` são
 * todos escalares; o único padrão de "lista" já usado, `array-json` do
 * Form Renderer genérico de `FormularioContextoAutomatico.jsx`, é
 * exatamente o textarea-JSON que este comando pediu para evitar). Criado
 * aqui como o mínimo necessário para o único campo real desta Fase que
 * precisa dele (`criterios`) — pensado para ser reaproveitado sem alteração
 * pelas próximas Fases (Paciente/Financeiro têm vários campos Table
 * semelhantes: `sinaisVitaisMedias`, `intercorrencias`, `medicamentos` etc.).
 *
 * Sem lógica de negócio: controlado (`valor`/`onChange`), linhas
 * adicionadas/removidas localmente, cada célula um `<Input>` simples
 * conforme o `tipo` da coluna (`texto` ou `numero`).
 *
 * @param {Object} props
 * @param {string} props.label
 * @param {{chave:string,label:string,tipo?:'texto'|'numero'}[]} props.colunas
 * @param {Array<Object>} props.valor
 * @param {(novoValor: Array<Object>) => void} props.onChange
 * @param {string} [props.hint]
 */
export default function EditorListaObjetos({ label, colunas, valor, onChange, hint }) {
  const linhas = Array.isArray(valor) ? valor : [];

  const linhaVazia = () => Object.fromEntries(colunas.map((c) => [c.chave, '']));

  const adicionarLinha = () => onChange([...linhas, linhaVazia()]);

  const removerLinha = (indice) => onChange(linhas.filter((_, i) => i !== indice));

  const atualizarCelula = (indice, chave, valorCelula) => {
    onChange(linhas.map((linha, i) => (i === indice ? { ...linha, [chave]: valorCelula } : linha)));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{label}</span>
        <Button type="button" variant="outline" size="compact" onClick={adicionarLinha}>
          Adicionar linha
        </Button>
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}

      {linhas.length === 0 && (
        <p className="text-xs text-muted-foreground">Nenhuma linha adicionada ainda.</p>
      )}

      {linhas.length > 0 && (
        <div className="space-y-2">
          {linhas.map((linha, indice) => (
            // eslint-disable-next-line react/no-array-index-key -- lista sem id próprio; reordenação não é suportada, só add/remove no fim/meio, chave por índice é segura aqui.
            <div key={indice} className="flex items-end gap-2 rounded-lg border p-2">
              {colunas.map((coluna) => (
                <div key={coluna.chave} className="flex-1 space-y-1">
                  <label className="text-xs text-muted-foreground" htmlFor={`${coluna.chave}-${indice}`}>
                    {coluna.label}
                  </label>
                  <Input
                    id={`${coluna.chave}-${indice}`}
                    type={coluna.tipo === 'numero' ? 'number' : 'text'}
                    value={linha[coluna.chave] ?? ''}
                    onChange={(e) => atualizarCelula(indice, coluna.chave, e.target.value)}
                  />
                </div>
              ))}
              <Button
                type="button"
                variant="ghost"
                size="compact"
                onClick={() => removerLinha(indice)}
                aria-label={`Remover linha ${indice + 1}`}
              >
                Remover
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
