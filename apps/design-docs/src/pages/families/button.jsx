import { Button, IconButton } from '@ds';
import {
  AcaoDestrutiva,
  AcaoSemRotulo,
  ModalAlocacao,
  PendenciaDoPainel,
  ToolbarPacientes,
} from '@/examples/button.jsx';
import { Mono } from '@/components/Doc.jsx';

const VARIANTES = ['primary', 'secondary', 'outline', 'ghost', 'danger', 'success'];

export const buttonSpec = {
  titulo: 'Botões',
  objetivo:
    'Executar uma ação. Se não executa nada, não é botão — é link ou chip.',
  familia: 'Button',
  prefixosDeToken: ['--ds-button-'],

  introducao: (
    <>
      <p>
        O botão é o componente mais repetido do produto e, por isso, o que mais custa quando erra. A
        regra central da família não é estética: <strong>uma única ação primária por área de
        conteúdo</strong>, sempre no canto superior direito, com as secundárias à esquerda dela.
      </p>
      <p>
        Em fluxos repetidos centenas de vezes por semana, eliminar a pergunta “qual é a ação certa?”
        vale mais que qualquer refinamento visual.
      </p>
    </>
  ),

  quandoUsar: [
    'A interação executa uma ação: salvar, alocar, gerar, suspender.',
    'A ação acontece na tela atual ou abre um fluxo — não é apenas navegação.',
    'O rótulo cabe em um verbo no infinitivo com uma a três palavras.',
  ],

  quandoNaoUsar: [
    'Para navegar entre telas — isso é link (<a>), que o navegador sabe abrir em nova aba.',
    'Para representar estado de entidade — isso é Badge.',
    'Para representar filtro aplicado e removível — isso é Chip.',
    'Como ação flutuante sobre o conteúdo: o sistema não tem FAB. No mobile, a ação principal vira barra inferior.',
  ],

  anatomia: {
    descricao: (
      <p>
        Altura fixa, raio do botão, e o gap entre ícone e rótulo vindo da régua de espaço. O gap de 8
        é normalização autorizada e registrada: a especificação visual usa 6, que não existe na régua
        de sete degraus.
      </p>
    ),
    diagrama: `[ padding-x · ícone 16 · gap 8 · rótulo · padding-x ]
  altura: --ds-size-control (32) · raio: --ds-button-radius (4)`,
    palco: (
      <>
        <Button variant="primary">Novo paciente</Button>
        <Button variant="primary" iconStart={<span aria-hidden="true">+</span>}>
          Novo paciente
        </Button>
      </>
    ),
  },

  variantes: {
    descricao: (
      <p>
        Seis variantes. <Mono>success</Mono> existe para confirmação de fluxo concluído e{' '}
        <strong>não</strong> é sinônimo de <Mono>primary</Mono> — na dúvida, use primary.
      </p>
    ),
    palco: VARIANTES.map((variant) => (
      <Button key={variant} variant={variant}>
        {variant}
      </Button>
    )),
  },

  estados: {
    descricao: (
      <p>
        Hover escurece em 120ms; pressed em 80ms, sem escala. Disabled perde sombra e borda — não é
        só opacidade. Loading preserva a largura medida antes da troca, para que “Salvar” → “Salvando”
        não mova o layout ao redor.
      </p>
    ),
    palco: (
      <>
        <Button variant="primary">default</Button>
        <Button variant="primary" disabled>
          disabled
        </Button>
        <Button variant="primary" loading loadingLabel="Salvando">
          Salvar
        </Button>
        <Button variant="primary" disabled disabledReason="Selecione o plantão primeiro">
          com motivo
        </Button>
      </>
    ),
  },

  exemplos: [
    {
      titulo: '1 · Toolbar de Pacientes',
      descricao: 'Uma primária, uma secundária, ambas compactas. A primária fecha a linha à direita.',
      render: <ToolbarPacientes />,
    },
    {
      titulo: '2 · Modal de alocação',
      descricao:
        'Clique em “Alocar” para ver o estado de carregamento: o rótulo vira gerúndio e a largura não muda.',
      render: <ModalAlocacao />,
    },
    {
      titulo: '3 · Linha de pendência do painel',
      descricao: 'O painel resolve no lugar: a ação vive na mesma linha do dado.',
      render: <PendenciaDoPainel />,
    },
    {
      titulo: 'Ação destrutiva',
      descricao: 'Nunca adjacente à primária, e sempre com confirmação que enumera a consequência.',
      render: <AcaoDestrutiva />,
    },
    {
      titulo: 'Ação sem rótulo',
      descricao: 'IconButton é Button com size="icon" — e aqui aria-label deixa de ser opcional.',
      render: <AcaoSemRotulo />,
    },
  ],

  boasPraticas: [
    'Uma ação primária por tela.',
    'Verbo no infinitivo: “Alocar”, “Gerar documento”.',
    'Destrutiva com confirmação que enumera o efeito.',
    'Loading com largura estável e rótulo em gerúndio.',
    'aria-label sempre que o botão for só ícone.',
  ],

  antiPatterns: [
    'Duas primárias lado a lado.',
    '“Salvar” e “Excluir” adjacentes.',
    'Botão só com ícone para ação destrutiva.',
    'Caixa alta no rótulo.',
    'fullWidth em desktop.',
  ],

  acessibilidade: [
    'Sempre <button> nativo com type explícito — nunca <div onClick>.',
    'size="icon" exige aria-label; sem ele o axe acusa e o componente avisa em desenvolvimento.',
    'loading usa aria-busy e aria-disabled, mantendo o foco no elemento em vez de tirá-lo do fluxo de tabulação.',
    'disabledReason vira texto real associado por aria-describedby: leitor de tela não vê tooltip.',
    'Foco por teclado desenha anel de 2px com offset; clique de mouse não.',
    'Alvo mínimo de 28×28 no desktop e 44×44 no toque.',
  ],

  codigo: `import { Button, IconButton } from '@/design-system';

// Ação primária de uma tela
<Button variant="primary" onClick={alocar}>Alocar</Button>

// Com progresso — a largura não muda durante o carregamento
<Button variant="primary" loading={salvando} loadingLabel="Salvando">
  Salvar
</Button>

// Desabilitado que explica por quê
<Button disabled disabledReason="Selecione o plantão primeiro">Alocar</Button>

// Só ícone — aria-label é obrigatório
<IconButton aria-label="Adicionar paciente" variant="primary">
  <IconePlus />
</IconButton>`,

  composicao: {
    descricao: (
      <p>
        <Mono>IconButton</Mono> não é componente separado: é <Mono>Button</Mono> com{' '}
        <Mono>size=&quot;icon&quot;</Mono>, exportado como alias que torna <Mono>aria-label</Mono>{' '}
        obrigatório. Os ícones entram por <Mono>iconStart</Mono> e <Mono>iconEnd</Mono>, e são
        escondidos de leitor de tela — quem informa é o rótulo.
      </p>
    ),
    palco: (
      <>
        <Button iconStart={<span aria-hidden="true">↓</span>}>Exportar</Button>
        <Button iconEnd={<span aria-hidden="true">→</span>}>Continuar</Button>
        <IconButton aria-label="Mais ações">···</IconButton>
      </>
    ),
  },

  temaGlobal: (
    <p>
      O botão consome <strong>exclusivamente</strong> a camada 3 (<Mono>--ds-button-*</Mono>). Isso é
      o que permite ao administrador repintar o botão sem repintar link, foco, filete da interseção e
      gráfico — que continuam na cor da marca. Os mesmos campos do Theme Global que já pintavam o
      botão legado passam a pintar este, pela ponte declarada em <Mono>bridge.js</Mono>.
    </p>
  ),
};

export default buttonSpec;
