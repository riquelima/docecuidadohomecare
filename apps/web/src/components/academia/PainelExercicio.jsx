/**
 * components/academia/PainelExercicio.jsx — exercício prático de uma aula.
 * ============================================================================
 * ACADEMIA-001.
 *
 * Mostra um nó `exercicio` do catálogo (`EXERCICIOS_POR_ID`): objetivo,
 * pré-requisitos, tarefas na ordem em que devem ser executadas e critérios
 * objetivos de aprovação.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. O CHECKLIST É DESABILITADO DE PROPÓSITO. Os critérios aparecem como
 *    `Checkbox disabled` com rótulo porque a forma de checklist é a que
 *    comunica "isto é o que vai ser verificado" — mas marcar caixinha aqui
 *    não aprovaria ninguém: o registro formal do exercício é PRESENCIAL, com
 *    avaliador humano (é o que sustenta a Certificação Operacional; ver
 *    `assessmentEngine.js`). Uma caixinha clicável que não grava nada seria
 *    pior que nenhuma — prometeria um registro que não existe.
 *
 * 2. TAREFAS EM `<ol>`, CRITÉRIOS EM `<ul>`. A ordem das tarefas é
 *    informação (executar a 3 antes da 1 muda o resultado); a dos critérios
 *    não é — todos precisam ser satisfeitos, em qualquer ordem.
 *
 * 3. O AVISO DE AMBIENTE É RODAPÉ FIXO, NÃO OPCIONAL. Todo exercício da
 *    Academia roda em homologação com dados fictícios (mandato do módulo:
 *    nunca produção, nunca dado real de paciente). O aviso é renderizado
 *    sempre, mesmo quando os `prerequisitos` do catálogo já mencionam o
 *    ambiente — repetir custa uma linha; um treinando lançando dado real em
 *    produção custa incidente de privacidade.
 *
 * ONDE RENDERIZAR: este painel É um `Card`. O DS proíbe card dentro de card
 * (Cap. 5) — renderize-o como irmão dos demais cards da aula, nunca dentro
 * de um.
 */
import { useId } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Badge, Card, Checkbox } from '@/design-system';
import { cn } from '@/lib/utils';

const AVISO_AMBIENTE =
  'Execute em homologação, com dados fictícios. Nunca em produção, nunca com dado real de paciente.';

/**
 * AUTODECLARAÇÃO DE PRÁTICA (ACAD-QA-004, 2026-08-28)
 * ---------------------------------------------------
 * 27 dos 32 cursos declaram exercício obrigatório, e o motor de certificação
 * exige registro de conclusão para emitir o certificado. Sem um jeito de
 * registrar essa conclusão, o certificado seria INALCANÇÁVEL — defeito
 * descoberto pelos testes do hook.
 *
 * A saída honesta não é remover o requisito nem fingir validação de instrutor
 * (papel que o produto não tem): é uma AUTODECLARAÇÃO explícita, nomeada como
 * tal na tela e carimbada como tal na evidência do certificado. O aluno afirma
 * que executou a prática em homologação; fica registrado quem afirmou e
 * quando. A validação por avaliador continua sendo a Certificação Operacional,
 * presencial — e o certificado da Academia nunca a substitui.
 *
 * O checklist de critérios permanece desabilitado de propósito: ele é o que o
 * instrutor confere, não um formulário de resposta.
 *
 * @param {object} props
 * @param {object} props.exercicio — nó do catálogo (`schema.exercicio`).
 * @param {boolean} [props.concluido] — autodeclaração já registrada.
 * @param {(concluido:boolean)=>void} [props.onDeclarar] — ausente = painel só leitura.
 * @param {boolean} [props.salvando] — gravação da autodeclaração em voo (ACAD-QA-017).
 * @param {string} [props.className]
 */
export function PainelExercicio({
  exercicio, concluido = false, onDeclarar, salvando = false, className,
}) {
  const idBase = useId();

  if (!exercicio) return null;

  const prerequisitos = exercicio.prerequisitos || [];
  const tarefas = exercicio.tarefas || [];
  const criterios = exercicio.criterios || [];

  return (
    <Card className={cn('flex flex-col', className)}>
      <Card.Header
        title={exercicio.titulo}
        description={exercicio.objetivo}
        action={<Badge tone="info">{exercicio.codigo}</Badge>}
      />

      <Card.Body className="space-y-5">
        {prerequisitos.length > 0 ? (
          <section>
            <h4 className="text-xs font-semibold uppercase tracking-wide texto-secundario-academia">
              Pré-requisitos
            </h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-foreground">
              {prerequisitos.map((item, i) => (
                <li key={`pre-${i}`}>{item}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <section>
          <h4 className="text-xs font-semibold uppercase tracking-wide texto-secundario-academia">
            Tarefas
          </h4>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-foreground marker:font-semibold marker:text-ds-card-title">
            {tarefas.map((tarefa, i) => (
              <li key={`tarefa-${i}`} className="pl-1">{tarefa}</li>
            ))}
          </ol>
        </section>

        <section>
          <h4 className="text-xs font-semibold uppercase tracking-wide texto-secundario-academia">
            Critérios de aprovação
          </h4>
          <p className="mt-1 text-xs texto-secundario-academia">
            Checklist de referência: é isto que o instrutor verifica. A marcação formal é
            presencial — nada aqui é gravado.
          </p>
          <ul className="mt-2 space-y-2">
            {criterios.map((criterio, i) => {
              const id = `${idBase}-criterio-${i}`;
              return (
                <li key={`criterio-${i}`} className="flex items-start gap-2">
                  <Checkbox id={id} checked={false} disabled className="mt-0.5 shrink-0" />
                  <label htmlFor={id} className="text-sm leading-relaxed text-foreground">
                    {criterio}
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      </Card.Body>

      {/* `justify-start`: o rodapé do DS alinha ações à direita, e isto é aviso, não ação. */}
      <Card.Footer className="flex-col items-start gap-3 justify-start">
        <p className="flex items-start gap-2 text-xs font-medium text-ds-badge-critical-fg">
          <ShieldAlert size={14} aria-hidden="true" className="mt-px shrink-0" />
          <span>{AVISO_AMBIENTE}</span>
        </p>

        {typeof onDeclarar === 'function' ? (
          <div className="flex items-start gap-2 border-t pt-3 w-full">
            {/* ACAD-QA-017 (2026-08-28): marcar e desmarcar em sequência rápida
                disparava duas gravações concorrentes do mesmo exercício, e
                valia a resposta que chegasse por último — não o último clique.
                Enquanto a gravação está em voo o checkbox não aceita novo
                clique; `aria-busy` diz o mesmo a quem usa leitor de tela. */}
            <Checkbox
              id={`${idBase}-autodeclaracao`}
              checked={concluido}
              disabled={salvando}
              aria-busy={salvando || undefined}
              onCheckedChange={(v) => onDeclarar(v === true)}
              className="mt-0.5 shrink-0"
            />
            <label
              htmlFor={`${idBase}-autodeclaracao`}
              className="text-sm leading-relaxed text-foreground"
            >
              <span className="font-medium">Declaro que executei esta prática em homologação.</span>
              <span className="block text-xs texto-secundario-academia">
                {salvando
                  ? 'Registrando sua declaração…'
                  : 'Autodeclaração registrada em seu nome, com data e hora. Não substitui a '
                    + 'Certificação Operacional, que é presencial e avaliada por instrutor.'}
              </span>
            </label>
          </div>
        ) : null}
      </Card.Footer>
    </Card>
  );
}

export default PainelExercicio;
