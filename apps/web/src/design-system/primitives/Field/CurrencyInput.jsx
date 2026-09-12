/**
 * CurrencyInput — preset de Campo para valor monetário (BRL) · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Família 2 (Campos) · Fase Data Entry Avançado (construção) ·
 * Cap. 4 · ADR-DS-009.
 *
 * PRIMEIRA máscara do Cap. 4 a sair de "prevista" para "implementada"
 * (`MASCARAS_PREVISTAS` já listava `currency` desde a Fase 2 — só faltava
 * construir).
 *
 * POR QUE NÃO É `criarPreset('CurrencyInput', { mask: 'currency' })`, como os
 * demais presets (`NumberInput`, `EmailInput` etc.): o tubo genérico de
 * `Input.aoMudar` chama `aplicarMascara(mask, valor)` A CADA TECLA — correto
 * para máscaras de agrupamento fixo (CEP, telefone, CPF/CNPJ), errado para
 * dinheiro. Reformatar "1.234,56" a cada tecla digitada atropela o cursor e
 * briga com quem está digitando. O legado
 * (`components/ui/currency-input.jsx`) já resolvia isso com um padrão
 * bruto-enquanto-edita / formatado-ao-sair (estado interno `display`,
 * sincronizado com o valor externo só fora do foco) — esta família preserva
 * essa UX já validada em produção, em vez de forçá-la no tubo genérico.
 * Decisão registrada em ADR-DS-009.
 *
 * O QUE É REAPROVEITADO do tubo genérico: TODA a casca visual do `Input`
 * (moldura, borda, halo de foco, estados) — nenhuma superfície própria,
 * zero tokens novos. A máscara `'currency'` É registrada em `masks.js`, para
 * que `aplicarMascara('currency', valor)` funcione para qualquer outro
 * consumidor (ex.: formatação estática) — só não é o canal usado por ESTE
 * componente para o próprio ciclo de digitação, pelo motivo acima.
 *
 * REGRA DURA: valor de domínio é NÚMERO (ou `''`), nunca a string formatada
 * — dinheiro em cálculo financeiro (`pricingEngine`, `escalaShared`) não
 * pode ser texto. `onChange({ target: { name, value } })` — mesmo formato
 * de evento sintético que o legado já usa, para que os 26 call sites reais
 * migrem trocando só o import (nenhuma reescrita de `handleChange`).
 */
import { forwardRef, useEffect, useId, useState } from 'react';
import { Input } from './Input.jsx';
import { registrarMascara, temMascara } from './masks.js';

/** "1.000,50" / "1000.50" / "1000,50" → 1000.5 (ou `''` se não for número). */
function paraNumero(valor) {
  if (valor === '' || valor === null || valor === undefined) return '';
  const limpo = String(valor).replace(/\./g, '').replace(',', '.');
  const num = parseFloat(limpo);
  return Number.isNaN(num) ? '' : num;
}

/** 1000.5 → "1.000,50" (pt-BR, sempre 2 casas). */
function paraTexto(valor) {
  const num = parseFloat(String(valor).replace(',', '.'));
  if (Number.isNaN(num)) return '';
  return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Registrado uma vez, no primeiro import — disponível para qualquer consumo
// futuro de `aplicarMascara('currency', ...)` fora deste componente (ex.:
// formatação estática de um valor já numérico).
if (!temMascara('currency')) {
  registrarMascara('currency', {
    format: paraTexto,
    unformat: paraNumero,
    isValid: (v) => v === '' || !Number.isNaN(paraNumero(v)),
    align: 'right',
  });
}

/**
 * @type {React.ForwardRefExoticComponent<import('./Field.types').CurrencyInputProps>}
 */
const CurrencyInput = forwardRef(function CurrencyInput(
  { value, onChange, name, placeholder = '0,00', disabled, id, ...rest },
  ref,
) {
  const gerado = useId();
  const idFinal = id ?? gerado;

  // `display` é sempre string livre — o que a pessoa está digitando. Só
  // sincroniza com o `value` externo quando o campo NÃO está focado (mesma
  // regra do legado): evita que o valor formatado "pule" embaixo do dedo de
  // quem digita.
  const [display, setDisplay] = useState(() =>
    value === '' || value === null || value === undefined ? '' : paraTexto(value),
  );
  const [focado, setFocado] = useState(false);

  useEffect(() => {
    if (!focado) {
      setDisplay(value === '' || value === null || value === undefined ? '' : paraTexto(value));
    }
  }, [value, focado]);

  const aoFocar = (evento) => {
    setFocado(true);
    evento.target.select();
  };

  const aoMudar = (evento) => {
    // Aceita só dígitos, vírgula e ponto — o resto nunca chega ao estado.
    const bruto = evento.target.value.replace(/[^\d,.]/g, '');
    setDisplay(bruto);
    onChange?.({ target: { name, value: paraNumero(bruto) } });
  };

  const aoSair = () => {
    setFocado(false);
    const num = paraNumero(display);
    if (num !== '' && !Number.isNaN(num)) {
      setDisplay(paraTexto(num));
      onChange?.({ target: { name, value: num } });
    } else {
      setDisplay('');
      onChange?.({ target: { name, value: '' } });
    }
  };

  return (
    <Input
      {...rest}
      ref={ref}
      id={idFinal}
      type="text"
      inputMode="decimal"
      align="right"
      numeric
      name={name}
      value={display}
      onChange={aoMudar}
      onFocus={aoFocar}
      onBlur={aoSair}
      placeholder={placeholder}
      disabled={disabled}
    />
  );
});

export { CurrencyInput };
