import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';

// Converte string "1.000,50" ou "1000.50" ou "1000,50" para número
export const parseBRL = (value) => {
  if (value === '' || value === null || value === undefined) return '';
  const str = String(value)
    .replace(/\./g, '')   // remove pontos de milhar
    .replace(',', '.');   // troca vírgula decimal por ponto
  const num = parseFloat(str);
  return isNaN(num) ? '' : num;
};

// Formata número para "1.000,50"
export const formatBRL = (value) => {
  const num = parseFloat(String(value).replace(',', '.'));
  if (isNaN(num)) return '';
  return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const CurrencyInput = ({
  value,
  onChange,
  name,
  placeholder = '0,00',
  className = '',
  disabled = false,
  id,
}) => {
  // display é sempre string livre — o que o usuário está digitando
  const [display, setDisplay] = useState('');
  const [focused, setFocused] = useState(false);

  // Sincroniza valor externo apenas quando não está em foco
  useEffect(() => {
    if (!focused) {
      if (value === '' || value === null || value === undefined) {
        setDisplay('');
      } else {
        setDisplay(formatBRL(value));
      }
    }
  }, [value, focused]);

  const handleFocus = (e) => {
    setFocused(true);
    // Ao focar: mostra o número limpo para edição (ex: "140,00" → "140,00")
    // Não muda nada, deixa o usuário selecionar e digitar
    e.target.select();
  };

  const handleChange = (e) => {
    // Aceita apenas dígitos, vírgula e ponto
    const raw = e.target.value.replace(/[^\d,\.]/g, '');
    setDisplay(raw);
    // Notifica com o valor numérico bruto (ou string vazia)
    const num = parseBRL(raw);
    onChange({ target: { name, value: num } });
  };

  const handleBlur = () => {
    setFocused(false);
    const num = parseBRL(display);
    if (num !== '' && !isNaN(num)) {
      const formatted = formatBRL(num);
      setDisplay(formatted);
      onChange({ target: { name, value: num } });
    } else {
      setDisplay('');
      onChange({ target: { name, value: '' } });
    }
  };

  return (
    <Input
      id={id}
      type="text"
      inputMode="decimal"
      name={name}
      value={display}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      className={className}
      disabled={disabled}
    />
  );
};

export default CurrencyInput;
