
import React from 'react';
import { Textarea } from '@/components/ui/textarea';
import { FORMATTERS } from '@/components/ui/formatted-input';

/**
 * Textarea com formatação automática conforme o tipo — MESMO contrato e
 * MESMO mapa de formatadores de `FormattedInput` (formatted-input.jsx),
 * só trocando o elemento nativo (`<Textarea>` em vez de `<Input>`). Criado
 * para o Item 2 (Homologação Jornada Comercial, 2026-07-21— capitalização
 * de frases): a maioria dos campos de texto livre do Comercial (Objetivo do
 * Atendimento, Observações, Visita/Avaliação Técnica) é `<Textarea>`, não
 * `<Input>` — sem este componente, o `formatType="frase"` teria que ser
 * reimplementado a cada tela (o próprio Item 2 proíbe isso: "não utilizar
 * hacks por campo; criar ou reutilizar comportamento compartilhado").
 *
 * Uso: <FormattedTextarea formatType="frase" value={x} onChange={handleChange} />
 * O onChange recebido sempre tem o valor já formatado em e.target.value,
 * então pode ser usado como substituto direto de <Textarea> nos handlers já
 * existentes (mesmo contrato do FormattedInput).
 */
const FormattedTextarea = ({ formatType, onChange, name, ...props }) => {
  const formatter = FORMATTERS[formatType];

  const handleChange = (e) => {
    const rawValue = e.target.value;
    const formatted = formatter ? formatter(rawValue) : rawValue;
    onChange({ ...e, target: { ...e.target, name, value: formatted } });
  };

  return <Textarea name={name} onChange={handleChange} {...props} />;
};

export default FormattedTextarea;
