import { Field, Select } from '@ds';
import {
  EscolhaAgrupada,
  EscolhaSimples,
  EstadosDeFormulario,
  ListaCarregando,
  ListaVazia,
} from '@/examples/select.jsx';
import { Mono } from '@/components/Doc.jsx';

const ESTADOS = ['default', 'error', 'readonly', 'disabled', 'loading'];

const CUIDADORAS = [
  { value: 'ana', label: 'Ana Souza' },
  { value: 'bruno', label: 'Bruno Lima' },
];

const comOpcoes = (props) => (
  <Select placeholder="Selecione" {...props}>
    {CUIDADORAS.map((c) => (
      <Select.Option key={c.value} value={c.value}>{c.label}</Select.Option>
    ))}
  </Select>
);

export const selectSpec = {
  titulo: 'Select',
  objetivo:
    'Escolher um valor de uma lista conhecida — com a mesma casca, os mesmos estados e o mesmo foco de qualquer outro campo.',
  familia: 'Select',
  prefixosDeToken: ['--ds-select-'],

  introducao: (
    <>
      <p>
        <strong>Um select é um campo.</strong> A moldura, os estados, o halo de foco e o hover não
        são recriados aqui: vêm da família Campos, dos mesmos tokens <Mono>--ds-field-*</Mono>. É o
        que garante que mudar a borda de foco do campo mude a do select junto — para sempre.
      </p>
      <p>
        Só o <strong>painel</strong> é novo. E ele não inventou camada: a Fundação já reservava{' '}
        <Mono>--ds-shadow-overlay</Mono> e <Mono>--ds-z-dropdown</Mono> desde a Fase 0.
      </p>
      <p>
        O foco <strong>nunca sai do gatilho</strong>. A opção ativa é anunciada por{' '}
        <Mono>aria-activedescendant</Mono> — o padrão APG para listbox de seleção única. É por isso
        que <Mono>Tab</Mono> nunca fica preso: não há armadilha de foco para prender.
      </p>
    </>
  ),

  quandoUsar: [
    'Escolher UM valor de uma lista conhecida e curta.',
    'Quando as opções cabem na tela sem busca — até algumas dezenas.',
    'Quando o rótulo de cada opção é curto e legível linha a linha.',
  ],

  quandoNaoUsar: [
    'Para buscar dentro de uma lista longa — isso é Autocomplete, família e fase próprias.',
    'Para escolher vários valores — Multi Select não existe nesta versão.',
    'Para duas ou três opções mutuamente exclusivas e sempre visíveis: isso é grupo de rádio.',
    'Para uma ação — select escolhe um valor, não dispara nada.',
  ],

  anatomia: {
    descricao: (
      <p>
        Gatilho com a altura de controle do sistema (32, ou 28 em <Mono>size=&quot;sm&quot;</Mono>),
        valor à esquerda e seta à direita. O painel encosta na borda inferior — sem margem, porque
        componente da biblioteca não define espaçamento externo — e para de crescer em oito opções.
      </p>
    ),
    diagrama: `┌──────────────────────────────┐
│ Ana Souza                  ▾ │  gatilho 32 · casca do CAMPO
└──────────────────────────────┘
┌──────────────────────────────┐
│ Ativas                       │  rótulo de grupo · sans 12/500
│  Ana Souza              ✓    │  opção 32 · marca de selecionada
│  Bruno Lima                  │
│  12h · noturno               │  description — linha de apoio
└──────────────────────────────┘  painel · borda 1px · sombra overlay
                                  máx. 8 opções, depois rola`,
    palco: comOpcoes({ value: 'ana', onChange: () => {} }),
  },

  variantes: {
    descricao: (
      <p>
        As mesmas quatro variantes do campo — <Mono>default</Mono>, <Mono>filled</Mono>,{' '}
        <Mono>outline</Mono> e <Mono>ghost</Mono>. Não há variante exclusiva do select, e é
        deliberado: uma variante própria seria o primeiro passo para as duas famílias divergirem.
      </p>
    ),
    palco: ['default', 'filled', 'outline', 'ghost'].map((variant) => (
      <div key={variant} className="w-48">
        {comOpcoes({ variant, value: 'ana', onChange: () => {} })}
      </div>
    )),
  },

  estados: {
    descricao: (
      <>
        <p>
          Os mesmos estados do campo, resolvidos pela mesma função. <Mono>readonly</Mono> continua
          focável e legível — o que ele não faz é abrir a lista.
        </p>
        <p>
          <Mono>loading</Mono> é a única divergência deliberada em relação ao <Mono>Input</Mono>:
          ele <strong>não bloqueia a abertura</strong>. Num campo de texto, carregando quer dizer{' '}
          <em>não digite</em>; num select, quer dizer <em>as opções estão vindo</em> — e abrir para
          ler o progresso informa em vez de atrapalhar.
        </p>
      </>
    ),
    palco: ESTADOS.map((state) => (
      <div key={state} className="w-48">
        {comOpcoes({
          state,
          value: 'ana',
          onChange: () => {},
          disabledReason: 'Escolha o contrato primeiro.',
          loadingLabel: 'Carregando',
        })}
      </div>
    )),
  },

  exemplos: [
    {
      titulo: '1 · Escolha simples',
      descricao:
        'Dentro de um Field: rótulo, obrigatoriedade e ajuda vêm dele; o select só escolhe. Abra e navegue pelas setas — o foco não sai do gatilho.',
      render: <EscolhaSimples />,
    },
    {
      titulo: '2 · Agrupado',
      descricao:
        'O olho vê dois grupos; o teclado atravessa uma lista só. A opção bloqueada explica o motivo a quem usa leitor de tela.',
      render: <EscolhaAgrupada />,
    },
    {
      titulo: '3 · Lista carregando',
      descricao: 'O painel abre e diz o que está acontecendo. As opções antigas somem: escolher um valor prestes a mudar é armadilha.',
      render: <ListaCarregando />,
    },
    {
      titulo: '4 · Lista vazia',
      descricao: 'Painel nunca fica mudo. O texto nomeia a ausência com a causa, não com "sem dados".',
      render: <ListaVazia />,
    },
    {
      titulo: '5 · Erro, bloqueio e somente leitura',
      descricao: 'Os três estados que mais aparecem em formulário. O motivo do bloqueio é texto associado, nunca `title`.',
      render: <EstadosDeFormulario />,
    },
  ],

  boasPraticas: [
    'Sempre dentro de um Field — o rótulo é dele.',
    'Placeholder é exemplo do que escolher ("Selecione a cuidadora"), nunca o rótulo.',
    'Descrição na opção quando o rótulo sozinho não decide ("12h · noturno").',
    'emptyState que nomeia a causa: "Nenhuma cuidadora ativa neste contrato".',
    'disabledReason em toda opção bloqueada — quem não vê a cor precisa do motivo.',
  ],

  antiPatterns: [
    'Select com dezenas de opções sem agrupamento — agrupe ou espere o Autocomplete.',
    'Placeholder no lugar do rótulo.',
    'Painel vazio sem texto: o usuário não sabe se carregou ou se não há nada.',
    'helpText junto com o hint do Field — duas ajudas para o mesmo controle é ruído.',
    'Opção bloqueada sem motivo: o cinza não explica nada.',
  ],

  acessibilidade: [
    'O gatilho é role="combobox" com aria-haspopup="listbox", aria-expanded e aria-controls.',
    'O foco NUNCA sai do gatilho: a opção ativa é anunciada por aria-activedescendant (padrão APG).',
    'Tab fecha o painel e deixa o foco seguir — nunca prende. Não há armadilha de foco porque não há camada modal.',
    'Teclado completo: setas, Home, End, Enter, Espaço, Esc e type-ahead por primeira letra, aberto ou fechado.',
    'A opção escolhida é marcada por aria-selected — cor é reforço, nunca o canal.',
    'O painel é composto de elementos sem semântica implícita: `ul`/`li` conflitavam com role="group", e o axe acusou.',
    'Verificado com jest-axe fechado, aberto e agrupado.',
  ],

  codigo: `import { Field, Select } from '@/design-system';

// O rótulo é do Field; o select só escolhe
<Field label="Cuidadora" required hint="Só aparecem as ativas.">
  <Select value={valor} onChange={setValor} placeholder="Selecione a cuidadora">
    <Select.Option value="ana" description="12h · diurno">Ana Souza</Select.Option>
    <Select.Option value="bruno" disabled disabledReason="Em férias até 12/08">
      Bruno Lima
    </Select.Option>
  </Select>
</Field>

// Agrupado — o teclado continua navegando uma lista só
<Select value={valor} onChange={setValor}>
  <Select.Group label="Disponíveis">
    <Select.Option value="ana">Ana Souza</Select.Option>
  </Select.Group>
</Select>

// Lista vindo do servidor
<Select
  loading={carregando}
  loadingLabel="Carregando cuidadoras"
  loadingState="Buscando cuidadoras…"
  emptyState="Nenhuma cuidadora ativa neste contrato"
/>`,

  composicao: {
    descricao: (
      <>
        <p>
          <Mono>Select.Option</Mono> e <Mono>Select.Group</Mono> <strong>não se renderizam</strong>.
          São descrição: o <Mono>Select</Mono> lê a árvore, monta o modelo e desenha o painel. É o
          que permite ao teclado navegar uma lista achatada enquanto o olho vê grupos, sem que quem
          escreve mantenha duas estruturas em sincronia.
        </p>
        <p>
          A infraestrutura de abertura é um hook interno de pouco mais de cem linhas. Ele{' '}
          <strong>não</strong> usa portal, <strong>não</strong> prende o foco e{' '}
          <strong>não</strong> posiciona no viewport — tudo isso é a família Overlay, que ainda não
          existe. Um listbox ancorado no próprio campo não é uma camada; é um filho posicionado.
        </p>
      </>
    ),
    palco: (
      <div className="w-64">
        <Field label="Cuidadora">
          <Select value="ana" onChange={() => {}}>
            <Select.Group label="Disponíveis">
              <Select.Option value="ana" description="12h · diurno">Ana Souza</Select.Option>
            </Select.Group>
          </Select>
        </Field>
      </div>
    ),
  },

  temaGlobal: (
    <>
      <p>
        O controle <strong>não tem token próprio</strong> — ele lê <Mono>--ds-field-*</Mono>. Quem
        repinta o campo pelo Theme Global já repinta o select junto, sem campo novo no editor. Foi a
        razão de não criar <Mono>--ds-select-bg</Mono> e afins: dois lugares para a mesma cor
        divergem na primeira edição.
      </p>
      <p>
        Os {`18`} tokens novos são todos do painel. A opção selecionada é da escala da marca: no
        modo white-label ela acompanha o tenant, verificado em navegador.
      </p>
    </>
  ),
};

export default selectSpec;
