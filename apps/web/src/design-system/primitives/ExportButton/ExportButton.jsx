/**
 * ExportButton — Família ExportButton da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Especificação: "PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO
 * (EXPORT ACTIONS)" (2026-08-01, a pedido do usuário).
 *
 * OBJETIVO: dar a cada ação de exportação uma identidade visual reconhecível
 * pelo FORMATO (ícone + cor), sem cada tela reinventar seu próprio botão de
 * "Exportar" com `Download` genérico — que era o padrão real encontrado no
 * levantamento (Dashboard, EscalaPage, AdiantamentosPage, RelatorioPreview,
 * DocumentCenterToolbar, ConferenciaCompetenciaPage, CompetenciasPage: cada
 * um com seu próprio texto/ícone/handler, nenhum reaproveitando o outro).
 *
 * ANATOMIA: [Ícone 20px · gap 8 · rótulo 13/600 · padding-x 16], altura e
 * raio herdados do `Button` `variant="secondary" size="default"` (ver
 * decisão de reúso em `ExportButton.classes.js`) — nenhum chrome novo,
 * mesma anatomia de todo outro botão secundário do produto.
 *
 * NÃO gera o arquivo sozinho — é só a casca visual. Quem chama continua
 * dono do handler (`onClick`) que efetivamente gera o Excel/PDF/Word/CSV ou
 * chama `window.print()`; o componente só padroniza como a ação aparece.
 */
import { forwardRef } from 'react';
import { FileSpreadsheet, FileType2, FileText, Sheet, Printer } from 'lucide-react';
import { Button } from '../Button/Button.jsx';
import {
  cx,
  EXPORT_TYPES,
  TIPO_ROTULO,
  TIPO_COR_ICONE,
  ICONE_TAMANHO,
  ICONE_TAMANHO_COMPACT,
  ROTULO_RESPONSIVO,
  GRUPO_BASE,
} from './ExportButton.classes.js';

/** Ícone por tipo — só aqui (é JSX), nunca no `.classes.js`. */
const TIPO_ICONE = {
  excel: FileSpreadsheet,
  pdf: FileType2,
  word: FileText,
  csv: Sheet,
  print: Printer,
};

const avisar = (condicao, mensagem) => {
  if (condicao && import.meta.env?.DEV) {
    console.warn(`[design-system/ExportButton] ${mensagem}`);
  }
};

/**
 * @type {React.ForwardRefExoticComponent<import('./ExportButton.types').ExportButtonProps>}
 */
const ExportButton = forwardRef(function ExportButton(
  {
    type,
    label,
    shortcut,
    loading = false,
    loadingLabel,
    disabled = false,
    // `variant`/`size` — default `secondary`/`default` é o que a spec pede
    // e o que TODA tela nova deve usar. Existem toolbars mais densas e já
    // homologadas com o usuário ANTES desta padronização (ex.:
    // `DocumentCenterToolbar`, `variant="ghost" size="compact"`, 8 botões
    // numa única linha — trocar só os 3 de exportação para
    // `secondary`/`default` quebraria a uniformidade de altura da fileira
    // toda, uma regressão visual real). Repassar os dois — sempre um dos
    // valores já existentes em `Button` (nunca um novo) — deixa o
    // ExportButton caber nas duas densidades sem duplicar componente nem
    // inventar chrome novo.
    variant = 'secondary',
    size = 'default',
    className,
    onClick,
    ...rest
  },
  ref,
) {
  avisar(
    !EXPORT_TYPES.includes(type),
    `type="${type}" não é um formato reconhecido — use um de: ${EXPORT_TYPES.join(', ')}.`,
  );

  const Icone = TIPO_ICONE[type];
  const rotuloPadrao = TIPO_ROTULO[type] ?? type;
  const rotulo = label ?? rotuloPadrao;
  const tituloCompleto = shortcut ? `${rotulo} (${shortcut})` : rotulo;
  const loadingLabelResolvido = loadingLabel ?? `Gerando ${rotuloPadrao}…`;

  // O nome acessível (aria-label/title) precisa acompanhar o estado real do
  // botão: durante `loading`, quem usa leitor de tela precisa ouvir o
  // gerúndio ("Gerando Excel…"), não o nome estático do formato — senão o
  // `aria-label` fixo (que tem precedência sobre o texto visível no cálculo
  // do nome acessível) congelaria o anúncio em "Excel" mesmo com o botão
  // ocupado. Pego pelo teste `loadingLabel customizado sobrescreve o
  // default` (sanity check desta wave).
  const nomeAcessivel = loading ? loadingLabelResolvido : tituloCompleto;

  return (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      disabled={disabled}
      loading={loading}
      loadingLabel={loadingLabelResolvido}
      onClick={onClick}
      // O próprio Button já esconde `iconStart` quando `loading` é `true`
      // (troca por spinner internamente) — não precisamos duplicar essa
      // checagem aqui.
      iconStart={
        Icone && (
          <Icone
            className={cx(
              size === 'compact' || size === 'iconCompact' ? ICONE_TAMANHO_COMPACT : ICONE_TAMANHO,
              TIPO_COR_ICONE[type],
            )}
          />
        )
      }
      title={rest.title ?? nomeAcessivel}
      aria-label={rest['aria-label'] ?? nomeAcessivel}
      className={className}
      {...rest}
    >
      {/* Rótulo some abaixo do breakpoint `sm` — o ícone colorido já
          comunica o formato; `title`/`aria-label` seguram o nome acessível
          e o tooltip nativo independentemente do tamanho de tela. */}
      <span className={ROTULO_RESPONSIVO}>{rotulo}</span>
    </Button>
  );
});

ExportButton.displayName = 'ExportButton';

/**
 * ExportButtonGroup — apenas o espaçamento padrão entre botões de
 * exportação agrupados (spec: "todos deverão possuir exatamente a mesma
 * largura visual quando agrupados" — altura/raio já são idênticos por
 * herdarem do mesmo `Button size="default"`; aqui só o gap entre eles).
 * NÃO reordena os filhos — a ORDEM (Excel, PDF, Word, CSV, Imprimir, Mais
 * opções) é responsabilidade de quem monta a tela, e é conferida por teste
 * de conteúdo em cada página migrada (não por reordenação silenciosa em
 * runtime, que esconderia o erro em vez de sinalizá-lo).
 */
function ExportButtonGroup({ children, className }) {
  return <div className={cx(GRUPO_BASE, className)}>{children}</div>;
}

export { ExportButton, ExportButtonGroup, EXPORT_TYPES };
export default ExportButton;
