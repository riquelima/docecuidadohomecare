import { Field, Input, Textarea } from '@ds';
import {
  BuscaDaToolbar,
  CadastroPaciente,
  CampoDependente,
  Observacoes,
  ValidacaoNoBlur,
  ValorDoContrato,
} from '@/examples/field.jsx';
import { Mono } from '@/components/Doc.jsx';

const VARIANTES = ['default', 'filled', 'outline', 'ghost'];

export const fieldSpec = {
  titulo: 'Campos',
  objetivo: 'Capturar dado com o menor esforço e a menor chance de erro possível.',
  familia: 'Field',
  prefixosDeToken: ['--ds-field-', '--ds-surface-'],

  introducao: (
    <>
      <p>
        Em cadastro de paciente com mais de vinte campos, rótulo persistente e erro específico cortam
        retrabalho de digitação — a maior fonte de irritação relatada em ERPs.
      </p>
      <p>
        A borda, o fundo e o halo de foco vivem no <strong>invólucro</strong>, não no{' '}
        <Mono>&lt;input&gt;</Mono>. É o que permite prefixo (“R$”), sufixo e spinner dentro da mesma
        moldura sem recorrer a padding arbitrário. O foco continua sendo do input real.
      </p>
    </>
  ),

  quandoUsar: [
    'O usuário precisa digitar, escolher ou colar um valor.',
    'O valor tem um rótulo estável que descreve o dado — não uma instrução.',
    'Existe uma regra de formato que pode ser validada no blur.',
  ],

  quandoNaoUsar: [
    'Para exibir dado que não se edita — isso é texto, ou readonly quando o valor precisa ser copiável.',
    'Para escolher entre poucas opções mutuamente exclusivas — isso é radio ou tabs, na família Navegação.',
    'Para busca global do sistema (⌘K) — isso é o command palette do AppShell, não um campo de tela.',
  ],

  anatomia: {
    descricao: (
      <>
        <p>
          Rótulo <strong>sempre visível</strong>. Placeholder nunca é rótulo: placeholder é exemplo
          real (“Ex.: Maria Aparecida Souza”), não instrução (“Digite o nome”).
        </p>
        <p>
          <strong>Caixa natural, não caixa alta.</strong> O rótulo era o micro-label do Cap. 14
          (10px, mono, caixa alta). A caixa alta apaga a informação que a capitalização carrega — foi
          assim que <code>dataEmissao</code> chegou à tela como <code>DATAEMISSAO</code> e
          sobreviveu, porque o erro produzia o mesmo pixel do acerto. O tamanho subiu para 12 junto:
          a exceção de 10px é concedida à forma que a compensa, e sem a forma o piso volta a valer.
        </p>
      </>
    ),
    diagrama: `Rótulo do campo                  12 / peso 500 · sans · caixa natural
[ prefixo · valor · sufixo ]     altura 32 · padding-x 12 · raio 4
texto de ajuda ou mensagem       12px`,
    palco: (
      <div className="w-full max-w-sm">
        <Field label="Valor mensal" hint="Sugerido pela tabela: R$ 8.400">
          <Input prefix="R$" numeric align="right" defaultValue="8.400,00" />
        </Field>
      </div>
    ),
  },

  variantes: {
    descricao: (
      <p>
        <Mono>default</Mono> é a aparência congelada do Cap. 4 — fundo branco, borda de controle. As
        outras três são <strong>Valores Institucionais Default</strong> (D31): não estavam na
        Fundação, foram compostas a partir de tokens existentes e são personalizáveis pelo Theme
        Global como qualquer token da camada 3.
      </p>
    ),
    palco: (
      <div className="grid w-full max-w-sm gap-3">
        {VARIANTES.map((variant) => (
          <Field key={variant} label={variant}>
            <Input variant={variant} placeholder="Ex.: Maria Aparecida Souza" />
          </Field>
        ))}
      </div>
    ),
  },

  estados: {
    descricao: (
      <p>
        Sete estados. <strong>Erro vence aviso e sucesso</strong> — um campo não está simultaneamente
        certo e errado. <Mono>hover</Mono> não é prop: é comportamento de CSS, e não se aplica a campo
        desabilitado ou somente leitura, porque reagir ao ponteiro sugeriria que aceita edição.{' '}
        <Mono>active</Mono> e <Mono>focus</Mono> são o mesmo estado em componente de entrada.
      </p>
    ),
    palco: (
      <div className="grid w-full max-w-sm gap-3">
        <Field label="vazio">
          <Input placeholder="Ex.: Maria Aparecida Souza" />
        </Field>
        <Field label="erro" error="CPF inválido — confira os dígitos">
          <Input defaultValue="123.456.789-00" />
        </Field>
        <Field label="sucesso" success="CPF validado">
          <Input defaultValue="045.812.336-71" />
        </Field>
        <Field label="aviso" warning="8% abaixo da tabela vigente">
          <Input defaultValue="7.700,00" />
        </Field>
        <Field label="somente leitura">
          <Input readOnly defaultValue="CT-0412" />
        </Field>
        <Field label="desabilitado">
          <Input disabled disabledReason="Selecione o plantão primeiro" />
        </Field>
        <Field label="carregando">
          <Input loading loadingLabel="Buscando disponibilidade" />
        </Field>
      </div>
    ),
  },

  exemplos: [
    {
      titulo: '1 · Cadastro de paciente',
      descricao: 'Rótulo persistente, exemplo real no placeholder, ajuda permanente onde a regra é sempre relevante.',
      render: <CadastroPaciente />,
    },
    {
      titulo: '2 · Valor do contrato',
      descricao: 'Moeda alinhada à direita em mono tabular, com o valor sugerido pela tabela como ajuda.',
      render: <ValorDoContrato />,
    },
    {
      titulo: '3 · Campo dependente',
      descricao: 'Preencha o plantão para liberar a cuidadora. Campo desabilitado sempre explica por quê.',
      render: <CampoDependente />,
    },
    {
      titulo: 'Validação de formato',
      descricao:
        'Digite alguns dígitos e saia do campo: a validação roda no blur, nunca a cada tecla. Corrigir limpa o erro.',
      render: <ValidacaoNoBlur />,
    },
    {
      titulo: 'Texto longo',
      descricao: 'Três linhas no mínimo, redimensionável só na vertical — largura é decisão de layout.',
      render: <Observacoes />,
    },
    {
      titulo: 'Busca da toolbar',
      descricao: 'Preset tipado: type="search" com a semântica correta.',
      render: <BuscaDaToolbar />,
    },
  ],

  boasPraticas: [
    'Rótulo sempre visível.',
    'Placeholder com exemplo real do valor esperado.',
    'Erro que ensina a corrigir: “CPF inválido — confira os dígitos”.',
    'Desabilitado que explica a razão.',
    'Moeda e número à direita, em mono tabular.',
    'Marcar o opcional quando a maioria é obrigatória — e vice-versa.',
  ],

  antiPatterns: [
    'Placeholder no lugar do rótulo.',
    '“Campo inválido” como mensagem de erro.',
    'Asterisco em todos os campos.',
    'Validar a cada tecla.',
    'Campo de moeda alinhado à esquerda.',
  ],

  acessibilidade: [
    '<label for> real, sempre presente no DOM.',
    'aria-invalid no erro, aria-required no obrigatório, aria-busy no carregamento.',
    'aria-describedby aponta para a ajuda E para a mensagem.',
    'Mensagem de erro em role="alert".',
    'readonly usa readOnly, não disabled: o valor continua focável e copiável.',
    'disabledReason vira texto sr-only — leitor de tela não vê tooltip.',
    'loadingLabel é anunciado em aria-live="polite".',
  ],

  codigo: `import { Field, Input, NumberInput } from '@/design-system';

// O Field distribui id, aria-describedby e estado para o controle
<Field label="Nome do paciente" required>
  <Input placeholder="Ex.: Maria Aparecida Souza" />
</Field>

// Validação de FORMATO no blur; a de negócio fica no submit
<Field label="CPF do responsável" error={erro}>
  <Input validate={validarCpf} onValidationChange={setErro} />
</Field>

// Valor monetário: prefixo, alinhamento à direita e mono tabular
<Field label="Valor mensal" hint="Sugerido pela tabela: R$ 8.400">
  <Input prefix="R$" numeric align="right" />
</Field>`,

  composicao: {
    descricao: (
      <>
        <p>
          Os tipos do domínio são <strong>composições</strong> de <Mono>Input</Mono>, não
          implementações separadas: <Mono>PasswordInput</Mono>, <Mono>SearchInput</Mono>,{' '}
          <Mono>NumberInput</Mono>, <Mono>EmailInput</Mono>, <Mono>UrlInput</Mono> e{' '}
          <Mono>TelInput</Mono> saem todos de <Mono>criarPreset()</Mono>.
        </p>
        <p>
          Quando as máscaras chegarem, <Mono>DateInput</Mono>, <Mono>CurrencyInput</Mono>,{' '}
          <Mono>CpfInput</Mono> e os demais nascem de uma linha cada. A arquitetura está pronta em{' '}
          <Mono>masks.js</Mono>; nenhuma máscara foi implementada.
        </p>
      </>
    ),
    palco: (
      <div className="grid w-full max-w-sm gap-3">
        <Field label="Observações">
          <Textarea defaultValue="Paciente acamado, mobilidade reduzida." />
        </Field>
      </div>
    ),
  },

  temaGlobal: (
    <p>
      Os campos consomem <Mono>--ds-field-*</Mono>. Desde a pendência P3, os sete campos de input do
      Theme Global (fundo, texto, placeholder, borda de foco, desabilitado e raio) alimentam a camada
      3 pela ponte — um único campo do editor pinta o campo legado e o do Design System. As variantes{' '}
      <Mono>filled</Mono>, <Mono>outline</Mono> e <Mono>ghost</Mono> não são alcançadas pela ponte:
      são exclusivas do DS e ficam nos seus Valores Institucionais Default.
    </p>
  ),
};

export default fieldSpec;
