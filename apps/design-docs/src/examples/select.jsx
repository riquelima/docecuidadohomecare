/**
 * examples/select.jsx — Exemplos reais da família Select
 * ============================================================================
 * Os quatro lugares onde o select aparece no ERP: escolha simples, escolha
 * agrupada, lista que ainda está vindo e lista que veio vazia.
 */
import { useState } from 'react';
import { Field, Select } from '@ds';

const CUIDADORAS = [
  { value: 'ana', label: 'Ana Souza', descricao: '12h · diurno' },
  { value: 'bruno', label: 'Bruno Lima', descricao: '12h · noturno' },
  { value: 'carla', label: 'Carla Dias', descricao: '6h · diurno' },
];

/** 1 · Escolha simples dentro de um Field — a forma recomendada. */
export function EscolhaSimples() {
  const [valor, setValor] = useState('');

  return (
    <div className="w-full max-w-xs">
      <Field label="Cuidadora" required hint="Só aparecem as cuidadoras ativas.">
        <Select value={valor} onChange={setValor} placeholder="Selecione a cuidadora">
          {CUIDADORAS.map((c) => (
            <Select.Option key={c.value} value={c.value} description={c.descricao}>
              {c.label}
            </Select.Option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

/** 2 · Agrupado — o olho vê grupos, o teclado atravessa uma lista só. */
export function EscolhaAgrupada() {
  const [valor, setValor] = useState('bruno');

  return (
    <div className="w-full max-w-xs">
      <Field label="Cuidadora">
        <Select value={valor} onChange={setValor}>
          <Select.Group label="Disponíveis">
            <Select.Option value="ana" description="12h · diurno">Ana Souza</Select.Option>
            <Select.Option value="bruno" description="12h · noturno">Bruno Lima</Select.Option>
          </Select.Group>
          <Select.Group label="Em férias">
            <Select.Option value="carla" disabled disabledReason="Retorna em 12/08">
              Carla Dias
            </Select.Option>
          </Select.Group>
        </Select>
      </Field>
    </div>
  );
}

/** 3 · Lista vindo do servidor — o painel abre e diz o que está acontecendo. */
export function ListaCarregando() {
  return (
    <div className="w-full max-w-xs">
      <Field label="Cuidadora">
        <Select
          loading
          loadingLabel="Carregando cuidadoras"
          loadingState="Buscando cuidadoras…"
          placeholder="Selecione a cuidadora"
        />
      </Field>
    </div>
  );
}

/** 4 · Lista veio vazia — o painel nomeia a ausência e não fica mudo. */
export function ListaVazia() {
  return (
    <div className="w-full max-w-xs">
      <Field label="Cuidadora">
        <Select
          placeholder="Selecione a cuidadora"
          emptyState="Nenhuma cuidadora ativa neste contrato"
        />
      </Field>
    </div>
  );
}

/** 5 · Erro e bloqueio — os dois estados que mais aparecem em formulário. */
export function EstadosDeFormulario() {
  return (
    <div className="grid w-full max-w-xs gap-3">
      <Field label="Cuidadora" error="Escolha uma cuidadora para continuar.">
        <Select placeholder="Selecione a cuidadora">
          {CUIDADORAS.map((c) => (
            <Select.Option key={c.value} value={c.value}>{c.label}</Select.Option>
          ))}
        </Select>
      </Field>

      <Field label="Cuidadora" disabled>
        <Select
          placeholder="Selecione a cuidadora"
          disabledReason="Escolha o contrato antes de definir a cuidadora."
        />
      </Field>

      <Field label="Cuidadora">
        <Select readOnly value="ana">
          <Select.Option value="ana">Ana Souza</Select.Option>
        </Select>
      </Field>
    </div>
  );
}
