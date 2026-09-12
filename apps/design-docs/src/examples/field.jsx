/**
 * examples/field.jsx — Exemplos reais da família Campos
 * ============================================================================
 * Cadastro de paciente, valor de contrato e campo dependente — os três
 * lugares onde o campo mais aparece no produto.
 */
import { useState } from 'react';
import { Field, Input, NumberInput, SearchInput, Textarea } from '@ds';

/** 1 · Cadastro de paciente — rótulo persistente, placeholder de exemplo. */
export function CadastroPaciente() {
  return (
    <div className="grid w-full max-w-md gap-4">
      <Field label="Nome do paciente" required>
        <Input placeholder="Ex.: Maria Aparecida Souza" />
      </Field>
      <Field label="Responsável" hint="Quem assina o contrato e recebe as comunicações">
        <Input placeholder="Ex.: Ana Lúcia Alves" />
      </Field>
    </div>
  );
}

/** 2 · Valor do contrato — moeda à direita, em mono tabular, com sugestão. */
export function ValorDoContrato() {
  return (
    <div className="grid w-full max-w-md gap-4">
      <Field label="Valor mensal" hint="Sugerido pela tabela: R$ 8.400">
        <Input prefix="R$" numeric align="right" defaultValue="8.400,00" />
      </Field>
      <Field label="Carga horária">
        <NumberInput suffix="h/semana" defaultValue="44" />
      </Field>
    </div>
  );
}

/** 3 · Campo dependente — desabilitado sempre explica por quê. */
export function CampoDependente() {
  const [plantao, setPlantao] = useState('');

  return (
    <div className="grid w-full max-w-md gap-4">
      <Field label="Plantão">
        <Input
          placeholder="Ex.: Noturno 19–07h"
          value={plantao}
          onChange={(evento) => setPlantao(evento.target.value)}
        />
      </Field>
      <Field label="Cuidadora">
        <Input
          disabled={!plantao}
          disabledReason="Selecione o plantão primeiro"
          placeholder={plantao ? 'Ex.: Joana Ribeiro' : 'Selecione o plantão primeiro'}
        />
      </Field>
    </div>
  );
}

/** Validação de formato no blur — nunca a cada tecla. */
export function ValidacaoNoBlur() {
  const [erro, setErro] = useState(null);

  return (
    <div className="w-full max-w-md">
      <Field label="CPF do responsável" error={erro ?? undefined}>
        <Input
          placeholder="Ex.: 045.812.336-71"
          validate={(valor) =>
            valor.replace(/\D/g, '').length === 11 ? null : 'CPF inválido — confira os dígitos'
          }
          onValidationChange={setErro}
        />
      </Field>
    </div>
  );
}

/** Observações — três linhas, redimensionável só na vertical. */
export function Observacoes() {
  return (
    <div className="w-full max-w-md">
      <Field
        label="Observações"
        hint="Informações que a cuidadora precisa saber antes do primeiro plantão"
      >
        <Textarea defaultValue="Paciente acamado, mobilidade reduzida. Prefere cuidadora com experiência em curativos." />
      </Field>
    </div>
  );
}

/** Busca da toolbar. */
export function BuscaDaToolbar() {
  return (
    <div className="w-full max-w-md">
      <Field label="Buscar">
        <SearchInput placeholder="Buscar paciente, contrato, documento" />
      </Field>
    </div>
  );
}
