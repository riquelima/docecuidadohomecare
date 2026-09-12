/**
 * Motor de interpolação determinística do Objetivo do Atendimento.
 *
 * Escopo (Checkpoint 2 — SDP-PO-006 / SDP-PO-005 REV01 §5, §6, §10):
 * - Compõe o parágrafo final a partir de dados estruturados já existentes no
 *   Lead (nome do paciente, modelo de objetivo selecionado, complemento).
 * - Nunca gera texto comercial novo por inteligência artificial: apenas
 *   substitui marcadores (`{{paciente}}` / `{{pacientes}}`) dentro de textos
 *   já aprovados e versionados (modelos_objetivo_atendimento), ou concatena
 *   o nome ao complemento estruturado digitado pelo usuário em "Outro
 *   objetivo".
 * - Fail-closed: qualquer estado incompleto ou ambíguo retorna um bloqueio
 *   explícito (`status: 'bloqueado'`) com o motivo, em vez de produzir um
 *   parágrafo incompleto, um marcador cru, ou de adivinhar dados.
 * - NÃO integrado a PDF/template publicado/emissão neste checkpoint — serve
 *   exclusivamente a prévia do fluxo do Lead, permanecendo pronto para
 *   consumo posterior por quem fizer essa integração.
 *
 * Observação de escopo (decisão de arquitetura vigente desde o Checkpoint 1):
 * `leads.paciente_nome` é um único campo de texto — não existe (e este
 * checkpoint não cria) uma lista estruturada de pacientes no Lead. A
 * pluralidade descrita em SDP-PO-005 REV01 §5.2 ("Helena e Antônio
 * necessitam...") é detectada a partir do próprio texto desse campo (mais de
 * um nome separado por vírgula ou pela conjunção "e"), nunca inferida ou
 * inventada.
 *
 * Este módulo é intencionalmente puro (sem I/O, sem acesso a PocketBase) e
 * não decide elegibilidade do modelo (publicado/ativo) — essa checagem
 * pertence à camada de serviço/combo, que já restringe o que pode ser
 * selecionado. Aqui assume-se que `modelo` é o registro efetivamente
 * selecionado no Lead, elegível ou não.
 */

const MARCADOR_SINGULAR = '{{paciente}}';
const MARCADOR_PLURAL = '{{pacientes}}';
const REGEX_MARCADOR_RESIDUAL = /\{\{[^{}]*\}\}/;

/**
 * Divide o texto livre de `paciente_nome` em uma lista de nomes e produz a
 * forma comercial de listagem em português ("Helena e Antônio",
 * "Helena, Antônio e Maria"), sem presumir gênero, parentesco ou apelido.
 *
 * A separação reconhece vírgulas e a conjunção " e " isolada por espaços
 * (para não quebrar nomes que contenham "e" internamente, ex.: "Everton").
 *
 * @param {unknown} pacienteNomeBruto
 * @returns {{ nomes: string[], plural: boolean, textoFormatado: string|null, valido: boolean }}
 */
export function formatarListaNomes(pacienteNomeBruto) {
  if (typeof pacienteNomeBruto !== 'string') {
    return { nomes: [], plural: false, textoFormatado: null, valido: false };
  }

  const normalizado = pacienteNomeBruto.replace(/\s+e\s+/gi, ',');

  const nomes = normalizado
    .split(',')
    .map((parte) => parte.trim())
    .filter((parte) => parte.length > 0);

  if (nomes.length === 0) {
    return { nomes: [], plural: false, textoFormatado: null, valido: false };
  }

  let textoFormatado;
  if (nomes.length === 1) {
    textoFormatado = nomes[0];
  } else {
    const ultimo = nomes[nomes.length - 1];
    const anteriores = nomes.slice(0, -1);
    textoFormatado = `${anteriores.join(', ')} e ${ultimo}`;
  }

  return {
    nomes,
    plural: nomes.length > 1,
    textoFormatado,
    valido: true,
  };
}

function bloqueado(motivo) {
  return { status: 'bloqueado', texto: null, motivo, plural: null };
}

/**
 * Interpola um modelo `texto_publicado` com o(s) nome(s) do paciente do Lead,
 * escolhendo deterministicamente a variante singular ou plural conforme a
 * quantidade de nomes identificada em `paciente_nome`.
 *
 * @param {{ modelo: object|null|undefined, pacienteNome: unknown }} params
 * @returns {{ status: 'ok'|'bloqueado', texto: string|null, motivo: string|null, plural: boolean|null }}
 */
export function interpolarTextoPublicado({ modelo, pacienteNome }) {
  if (!modelo || modelo.tipo_conteudo !== 'texto_publicado') {
    return bloqueado('Modelo de objetivo inválido para composição de texto publicado.');
  }

  const { valido, plural, textoFormatado } = formatarListaNomes(pacienteNome);
  if (!valido) {
    return bloqueado('Cadastre ao menos um paciente no Lead.');
  }

  const textoBase = plural ? modelo.texto_plural : modelo.texto_singular;
  if (typeof textoBase !== 'string' || !textoBase.trim()) {
    return bloqueado(
      plural
        ? 'Este objetivo ainda não possui variante plural publicada para múltiplos pacientes.'
        : 'Este objetivo ainda não possui texto publicado.'
    );
  }

  const marcador = plural ? MARCADOR_PLURAL : MARCADOR_SINGULAR;
  if (!textoBase.includes(marcador)) {
    return bloqueado('Marcador de paciente ausente no texto do modelo.');
  }

  const textoFinal = textoBase.split(marcador).join(textoFormatado);

  if (REGEX_MARCADOR_RESIDUAL.test(textoFinal)) {
    return bloqueado('Marcador sem valor não pode ser exibido no documento.');
  }

  return { status: 'ok', texto: textoFinal, motivo: null, plural };
}

/**
 * Monta a prévia do complemento estruturado de "Outro objetivo": concatena o
 * nome (ou lista de nomes) do paciente ao texto digitado pelo comercial no
 * campo Complemento do objetivo. Não inventa nenhuma frase adicional — o
 * conteúdo comercial em si é sempre autoria humana, registrada no Lead.
 *
 * @param {{ modelo: object|null|undefined, pacienteNome: unknown, complemento: unknown }} params
 * @returns {{ status: 'ok'|'bloqueado', texto: string|null, motivo: string|null, plural: boolean|null }}
 */
export function montarPreviaComplemento({ modelo, pacienteNome, complemento }) {
  if (!modelo || modelo.tipo_conteudo !== 'complemento_estruturado') {
    return bloqueado('Modelo selecionado não é do tipo Outro objetivo (complemento estruturado).');
  }

  const { valido, plural, textoFormatado } = formatarListaNomes(pacienteNome);
  if (!valido) {
    return bloqueado('Cadastre ao menos um paciente no Lead.');
  }

  const complementoTratado = typeof complemento === 'string' ? complemento.trim() : '';
  if (!complementoTratado) {
    return bloqueado('Preencha o campo Complemento do objetivo.');
  }

  return {
    status: 'ok',
    texto: `${textoFormatado}: ${complementoTratado}`,
    motivo: null,
    plural,
  };
}

/**
 * Ponto único de entrada para a prévia do Objetivo do Atendimento no
 * fluxo do Lead: decide, a partir de `modelo.tipo_conteudo`, se deve compor
 * um texto publicado interpolado ou uma prévia de complemento estruturado.
 *
 * @param {{ modelo: object|null|undefined, pacienteNome: unknown, complemento?: unknown }} params
 * @returns {{ status: 'ok'|'bloqueado', texto: string|null, motivo: string|null, plural: boolean|null }}
 */
export function montarPreviaObjetivo({ modelo, pacienteNome, complemento }) {
  if (!modelo) {
    return bloqueado('Selecione o objetivo do atendimento.');
  }

  if (modelo.tipo_conteudo === 'complemento_estruturado') {
    return montarPreviaComplemento({ modelo, pacienteNome, complemento });
  }

  if (modelo.tipo_conteudo === 'texto_publicado') {
    return interpolarTextoPublicado({ modelo, pacienteNome });
  }

  return bloqueado('Tipo de conteúdo do modelo de objetivo não reconhecido.');
}
