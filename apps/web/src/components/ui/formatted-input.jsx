
import React from 'react';
import { Input } from '@/components/ui/input';
import {
  formatNome, formatTelefone, formatEmail, formatCPF, formatCNPJ, formatCEP, formatEndereco, formatUF,
  capitalizarFrases,
} from '@/lib/inputFormatters';

// Exportado (não só usado aqui) — `FormattedTextarea` (formatted-textarea.jsx)
// reaproveita o MESMO mapa, para nunca duplicar a lista de formatType entre
// Input e Textarea (Item 2, Homologação Jornada Comercial, 2026-07-21).
export const FORMATTERS = {
  nome: formatNome,
  telefone: formatTelefone,
  email: formatEmail,
  cpf: formatCPF,
  cnpj: formatCNPJ,
  cep: formatCEP,
  endereco: formatEndereco,
  uf: formatUF,
  frase: capitalizarFrases,
};

/**
 * Input com formatação automática conforme o tipo.
 * Uso: <FormattedInput formatType="nome" name="nome" value={x} onChange={handleChange} />
 * O onChange recebido sempre tem o valor já formatado em e.target.value,
 * então pode ser usado como substituto direto de <Input> nos handlers existentes.
 */
const FormattedInput = ({ formatType, onChange, name, ...props }) => {
  const formatter = FORMATTERS[formatType];

  const handleChange = (e) => {
    const rawValue = e.target.value;
    const formatted = formatter ? formatter(rawValue) : rawValue;
    onChange({ ...e, target: { ...e.target, name, value: formatted } });
  };

  return <Input name={name} onChange={handleChange} {...props} />;
};

export default FormattedInput;
