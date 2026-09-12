/**
 * B13 - Fase 3 (Batch 4 - Declaracao) - Memorando (categoria `declaracao`,
 * CONVERSAO ASSISTIDA conforme G-10.2 par.6.1). Arvore construida via
 * `DocumentBuilder`. Conteudo fielmente re-autorado a partir do template
 * legado real (`legado.js`, banco vivo id `z3vy3j1vvmt8k4o`), documento em
 * prosa corrida. O bloco de assinatura do legado e 100% em branco
 * ("___________________________" - Remetente/Cargo, sem SignatureBlock
 * institucional fixo) - re-autorado como Field/FieldGroup de negocio
 * (remetenteNome/remetenteCargo), nao como SignatureBlock, para preservar
 * fidelidade ao dado real (remetente varia por memorando, nao e uma
 * assinatura formal fixa da empresa).
 */
import { criarBuilder } from '@/lib/sdp';

export const CODIGO = 'memorando';
export const NOME = 'Memorando';
export const CATEGORIA = 'declaracao';

export function construirArvore() {
  const builder = criarBuilder({ template: CODIGO, categoria: CATEGORIA });
  builder.Header({ variante: 'padrao' });

  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Memorando N.º', valor: '{{memorando.numero}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'De', valor: '{{memorando.de}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Para', valor: '{{memorando.para}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Data', valor: '{{memorando.dataEmissao}}', tipoDado: 'data' } },
      { tipo: 'Field', props: { rotulo: 'Assunto', valor: '{{memorando.assunto}}', obrigatorio: true } },
    ],
  });

  builder.anexar({ tipo: 'Paragraph', props: { conteudo: '{{memorando.conteudo}}' } });

  builder.anexar({
    tipo: 'FieldGroup',
    props: { colunas: 1 },
    filhos: [
      { tipo: 'Field', props: { rotulo: 'Remetente', valor: '{{memorando.remetenteNome}}', obrigatorio: true } },
      { tipo: 'Field', props: { rotulo: 'Cargo / Setor', valor: '{{memorando.remetenteCargo}}' } },
    ],
  });

  builder.Section('Histórico de Revisões', { nivel: 1, numerada: true });
  builder.RevisionHistory();

  builder.Footer({ mostrarPaginacao: true, mostrarDadosLegais: true });
  return builder.build();
}
