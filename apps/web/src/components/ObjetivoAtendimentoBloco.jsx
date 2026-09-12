/**
 * components/ObjetivoAtendimentoBloco.jsx
 * SDP-PO-006 Checkpoint 2 (§6.1/§6.3/§6.4) — bloco funcional completo do
 * Objetivo do Atendimento dentro do formulário do Lead: combo pesquisável +
 * fluxo "Outro objetivo" (complemento estruturado, prévia, validação
 * comercial) + prévia do texto final para os modelos publicados.
 *
 * Composição deliberada: este componente NÃO decide sozinho o estado
 * "validado" — ele só grava localmente `..._validado_por`/`..._validado_em`
 * no rascunho do Lead quando um usuário autorizado clica em "Validar". A
 * garantia definitiva (invalidação ao mudar paciente/objetivo/complemento,
 * bloqueio de estado contraditório "validado com complemento vazio") já é
 * fail-closed no hook `objetivo-atendimento-integridade.pb.js` a cada
 * escrita real no servidor — este bloco reforça a mesma regra na UI (botão
 * "Validar" desabilitado sem complemento preenchido) só para dar feedback
 * imediato, nunca como fonte de verdade.
 *
 * Fora de escopo aqui (Checkpoint 2): esta prévia NUNCA é o texto
 * efetivamente emitido/congelado — isso é responsabilidade da emissão
 * (Checkpoint 4), fora deste checkpoint.
 */
import { useMemo } from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Textarea } from '@/design-system';
import { ObjetivoAtendimentoCombo } from '@/components/ObjetivoAtendimentoCombo';
import { montarPreviaObjetivo } from '@/lib/objetivoAtendimentoEngine/interpolacao';

const PERFIS_AUTORIZADOS_VALIDACAO = ['comercial', 'admin'];

/**
 * @param {object} props
 * @param {string} props.pacienteNome
 * @param {string} props.objetivoAtendimentoId
 * @param {object|null} props.modeloSelecionado - registro completo do modelo com `id === objetivoAtendimentoId`, ou null
 * @param {object|null} props.modeloSelecionadoForaDaLista - mesmo registro quando ele não está entre os elegíveis (repassado ao combo)
 * @param {string} props.complemento
 * @param {string} props.validadoPor
 * @param {string|null} props.validadoEm
 * @param {Array<object>} props.modelos - catálogo elegível (publicado/ativo)
 * @param {boolean} props.loadingModelos
 * @param {string|null} props.erroModelos
 * @param {(modelo: object|null) => void} props.onSelecionarModelo
 * @param {(texto: string) => void} props.onChangeComplemento
 * @param {(dados: { validadoPor: string, validadoEm: string }) => void} props.onValidar
 */
export function ObjetivoAtendimentoBloco({
  pacienteNome,
  objetivoAtendimentoId,
  modeloSelecionado,
  modeloSelecionadoForaDaLista = null,
  complemento,
  validadoPor,
  validadoEm,
  modelos,
  loadingModelos,
  erroModelos,
  onSelecionarModelo,
  onChangeComplemento,
  onValidar,
}) {
  const { currentUser, role } = useAuth();
  const podeValidar = PERFIS_AUTORIZADOS_VALIDACAO.includes(role);

  const isOutroObjetivo = modeloSelecionado?.tipo_conteudo === 'complemento_estruturado';

  const previa = useMemo(
    () => montarPreviaObjetivo({ modelo: modeloSelecionado, pacienteNome, complemento }),
    [modeloSelecionado, pacienteNome, complemento]
  );

  const jaValidado = Boolean(validadoPor && validadoEm);
  const podeMarcarValidado = isOutroObjetivo && previa.status === 'ok' && podeValidar;

  return (
    <div className="space-y-3">
      <ObjetivoAtendimentoCombo
        modelos={modelos}
        value={objetivoAtendimentoId}
        onChange={onSelecionarModelo}
        loading={loadingModelos}
        erro={erroModelos}
        modeloSelecionadoForaDaLista={modeloSelecionadoForaDaLista}
      />

      {isOutroObjetivo && (
        <div className="space-y-2 rounded-md border border-dashed border-muted-foreground/30 p-3">
          <label className="text-xs font-medium text-muted-foreground" htmlFor="objetivo-complemento">
            Complemento do objetivo <span className="text-destructive">*</span>
          </label>
          <Textarea
            id="objetivo-complemento"
            value={complemento || ''}
            onChange={(e) => onChangeComplemento?.(e.target.value)}
            className="min-h-[70px]"
            placeholder="Descreva o objetivo específico deste atendimento — visível ao cliente…"
          />

          {jaValidado ? (
            <p className="flex items-center gap-1.5 text-xs text-emerald-600">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              Validado por {validadoPor} em {formatarDataHora(validadoEm)}.
            </p>
          ) : (
            <p className="flex items-center gap-1.5 text-xs text-amber-600">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              Pendente de validação comercial.
            </p>
          )}

          <button
            type="button"
            disabled={!podeMarcarValidado}
            onClick={() => {
              if (!podeMarcarValidado) return;
              onValidar?.({
                validadoPor: currentUser?.name || currentUser?.email || currentUser?.id || 'desconhecido',
                validadoEm: new Date().toISOString(),
              });
            }}
            className="rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
            title={
              !podeValidar
                ? 'Apenas os perfis Comercial ou Administrador podem validar este texto.'
                : previa.status !== 'ok'
                  ? previa.motivo
                  : undefined
            }
          >
            Validar texto do objetivo
          </button>
          {!podeValidar && (
            <p className="text-xs text-muted-foreground">
              Apenas os perfis Comercial ou Administrador podem validar este texto.
            </p>
          )}
        </div>
      )}

      <div className="rounded-md bg-muted/50 p-3 text-sm">
        <p className="mb-1 text-xs font-medium text-muted-foreground">Prévia do objetivo do atendimento</p>
        {previa.status === 'ok' ? (
          <p>{previa.texto}</p>
        ) : (
          <p className="text-muted-foreground italic">{previa.motivo}</p>
        )}
      </div>
    </div>
  );
}

function formatarDataHora(valor) {
  if (!valor) return '';
  try {
    return new Date(valor).toLocaleString('pt-BR');
  } catch {
    return String(valor);
  }
}

export default ObjetivoAtendimentoBloco;
