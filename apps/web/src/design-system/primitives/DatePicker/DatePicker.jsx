/**
 * DatePicker — Família 10 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Fase Data Entry Avançado (construção) · ADR-DS-008 (segunda
 * família pública sobre a infraestrutura de Overlay, depois de Dialog).
 *
 * OBJETIVO: escolher UMA data, sem depender do calendário nativo do
 * navegador (rolagem de ano pouco funcional para data antiga, ex.: data de
 * nascimento — o problema real que o legado já havia resolvido e que esta
 * família preserva).
 *
 * REGRAS DURAS
 *   • um datepicker é um CAMPO — o gatilho reaproveita a casca da família
 *     Campos (`INVOLUCRO_BASE`, `classesDoCampo`), exatamente como o Select
 *     já estabeleceu ("um select é um campo");
 *   • navegação de mês/ano usa o `Select` já existente da própria
 *     biblioteca — nenhum select nativo, nenhuma segunda implementação;
 *   • valor de domínio é string `'YYYY-MM-DD'` (ou `''`), a mesma
 *     representação usada em toda a base — a troca por este componente não
 *     muda o tipo que trafega pelo formulário;
 *   • `onChange(value: string)` — NÃO o formato de evento do input nativo.
 *     Decisão deliberada, não migração mecânica: este componente não
 *     envolve um `<input>` nativo (é um botão + painel, como o Select), e o
 *     Select já estabeleceu que controles NÃO-nativos da biblioteca expõem
 *     `onChange(valor)`, não `onChange(evento)` — a mesma régua aplicada
 *     aqui mantém as duas famílias consistentes entre si.
 *
 * O que este componente NÃO é: um calendário de intervalo (`range`) ou
 * múltiplas datas — nenhum uso real mede essa necessidade; ver Design Doc.
 */
import { forwardRef, useCallback, useId, useRef } from 'react';
import {
  ANCORA,
  CABECALHO,
  CABECALHO_NAV,
  DIA_SEMANA,
  GRADE,
  GRADE_LINHA,
  ICONE,
  NAV_BOTAO,
  PAINEL,
  RODAPE,
  VALOR,
  VALOR_VAZIO,
  classesDoDia,
  cx,
} from './DatePicker.classes.js';
import {
  INVOLUCRO_BASE,
  TAMANHOS_LINHA,
  classesDoCampo,
  HOVER_EDITAVEL,
} from '../Field/Field.classes.js';
import { resolverEstado } from '../Field/Input.jsx';
import { Button } from '../Button/Button.jsx';
import { Select } from '../Select/Select.jsx';
import { OverlayPortal } from '../../overlay/index.js';
import { paraData, useDatePickerPanel } from './useDatePickerPanel.js';

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const DIAS_SEMANA_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** Ícone decorativo — parte fixa da anatomia (Cap. "medir antes de construir": nenhum dos 60 usos reais troca o ícone). */
function IconeCalendario() {
  return (
    <svg className={ICONE} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <rect x="3" y="4" width="18" height="17" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3 9h18M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * @type {React.ForwardRefExoticComponent<import('./DatePicker.types').DatePickerProps>}
 */
const DatePicker = forwardRef(function DatePicker(
  { value, onChange, placeholder = 'dd/mm/aaaa', disabled, fromYear, toYear, id, name, className, ...rest },
  ref,
) {
  const gerado = useId();
  const idFinal = id ?? gerado;
  const idPainel = `${gerado}-painel`;

  const anoAtual = new Date().getFullYear();
  const anoMin = fromYear ?? anoAtual - 100;
  const anoMax = toYear ?? anoAtual + 5;
  const anos = [];
  for (let a = anoMax; a >= anoMin; a -= 1) anos.push(a);

  const painel = useDatePickerPanel({
    value,
    aoEscolher: (iso) => onChange?.(iso),
    bloqueado: Boolean(disabled),
    anoMin,
    anoMax,
  });

  const estado = resolverEstado({ disabled: Boolean(disabled) });
  const selecionada = paraData(value);
  const rotuloSelecionado = selecionada ? selecionada.toLocaleDateString('pt-BR') : null;

  /**
   * Roving tabindex de verdade: o foco do DOM acompanha `diaFocado`, não só
   * o atributo `tabIndex`. A ref-callback dispara exatamente quando o dia
   * que virou o alvo (`ehFocado`) é anexado ao DOM — ao abrir o painel (o
   * dia já nasce com o ref, mesmo que o portal precise de um passe extra de
   * render para existir) e a cada navegação por teclado (o dia anterior
   * perde a ref, o novo ganha). Sem isto, `←`/`→`/`PageUp`/`PageDown`
   * moveriam o índice lógico sem mover o foco real — o defeito clássico de
   * roving tabindex incompleto.
   */
  const diaFocadoRef = useRef(null);
  const registrarDiaFocado = useCallback((no) => {
    diaFocadoRef.current = no;
    no?.focus();
  }, []);

  return (
    <div className={ANCORA} ref={painel.ancoraRef}>
      <button
        {...rest}
        ref={(no) => {
          painel.gatilhoRef.current = no;
          if (typeof ref === 'function') ref(no);
          else if (ref) ref.current = no;
        }}
        id={idFinal}
        name={name}
        type="button"
        disabled={Boolean(disabled)}
        className={cx(
          INVOLUCRO_BASE,
          TAMANHOS_LINHA.md,
          classesDoCampo('outline', estado),
          !disabled && HOVER_EDITAVEL,
          className,
        )}
        aria-haspopup="dialog"
        aria-expanded={painel.aberto}
        aria-controls={painel.aberto ? idPainel : undefined}
        onClick={() => (painel.aberto ? painel.fechar() : painel.abrir())}
      >
        <IconeCalendario />
        <span className={cx(VALOR, !rotuloSelecionado && VALOR_VAZIO)}>
          {rotuloSelecionado ?? placeholder}
        </span>
      </button>

      {painel.aberto && (
        <OverlayPortal>
          <div
            id={idPainel}
            role="dialog"
            aria-label="Escolher data"
            ref={painel.painelRef}
            className={PAINEL}
            style={painel.estiloDoPainel}
            data-ds-lado={painel.ladoDoPainel}
          >
            <div className={CABECALHO}>
              <button
                type="button"
                aria-label="Mês anterior"
                disabled={painel.noAnoMin}
                onClick={() => painel.mudarMes(-1)}
                className={NAV_BOTAO}
              >
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
                  <path d="M10 3l-5 5 5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              <div className={CABECALHO_NAV}>
                <Select
                  aria-label="Mês"
                  size="sm"
                  value={String(painel.mesVisivel.getMonth())}
                  onChange={(v) => painel.irParaMes(Number(v))}
                >
                  {MESES.map((nome, indice) => (
                    <Select.Option key={nome} value={String(indice)}>{nome}</Select.Option>
                  ))}
                </Select>
                <Select
                  aria-label="Ano"
                  size="sm"
                  value={String(painel.mesVisivel.getFullYear())}
                  onChange={(v) => painel.irParaAno(Number(v))}
                >
                  {anos.map((ano) => (
                    <Select.Option key={ano} value={String(ano)}>{ano}</Select.Option>
                  ))}
                </Select>
              </div>

              <button
                type="button"
                aria-label="Próximo mês"
                disabled={painel.noAnoMax}
                onClick={() => painel.mudarMes(1)}
                className={NAV_BOTAO}
              >
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
                  <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            <div
              className={GRADE}
              role="group"
              aria-label={`${MESES[painel.mesVisivel.getMonth()]} de ${painel.mesVisivel.getFullYear()}`}
              onKeyDown={painel.aoTeclarNaGrade}
            >
              <div className={GRADE_LINHA}>
                {DIAS_SEMANA_CURTOS.map((rotulo) => (
                  <span key={rotulo} className={DIA_SEMANA} aria-hidden="true">{rotulo}</span>
                ))}
              </div>
              {Array.from({ length: 6 }, (_, semana) => (
                <div key={semana} className={GRADE_LINHA}>
                  {painel.dias.slice(semana * 7, semana * 7 + 7).map((dia) => {
                    const foraDoMes = dia.getMonth() !== painel.mesVisivel.getMonth();
                    const foraDoLimite = !painel.dentroDoLimite(dia);
                    const ehFocado = paraIsoIgual(dia, painel.diaFocado);
                    return (
                      <button
                        key={dia.toISOString()}
                        ref={ehFocado ? registrarDiaFocado : undefined}
                        type="button"
                        tabIndex={ehFocado ? 0 : -1}
                        disabled={foraDoLimite}
                        aria-current={painel.ehHoje(dia) ? 'date' : undefined}
                        aria-pressed={painel.ehSelecionado(dia)}
                        aria-label={dia.toLocaleDateString('pt-BR', {
                          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
                        })}
                        onClick={() => painel.escolher(dia)}
                        onFocus={() => painel.setDiaFocado(dia)}
                        className={classesDoDia({
                          selecionada: painel.ehSelecionado(dia),
                          hoje: painel.ehHoje(dia),
                          foraDoMes,
                          desabilitada: foraDoLimite,
                        })}
                      >
                        {dia.getDate()}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className={RODAPE}>
              <Button type="button" variant="ghost" size="compact" onClick={painel.limpar}>
                Limpar
              </Button>
              <Button type="button" variant="ghost" size="compact" onClick={painel.irParaHoje}>
                Hoje
              </Button>
            </div>
          </div>
        </OverlayPortal>
      )}
    </div>
  );
});

/** Mesmo dia — comparado por data local, não por instância. */
function paraIsoIgual(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export { DatePicker };
