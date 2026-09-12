// ipadScope.js — Missao 018 (IPAD Foundation).
//
// Escopo de permissao do IPAD, expresso via `agent-os-core/permissionModel`
// — mesmo padrao de `iopsScope.js`/`iescScope.js`/`iconScope.js`: espelho
// deliberado das API Rules reais do banco, como segunda camada de
// enforcement no lado do codigo (a fonte de verdade continua sendo o
// banco).
//
// LEAST PRIVILEGE (enunciado, secoes 4/12): somente LEITURA, somente nas
// collections do dominio Pacientes confirmadas por leitura direta das
// migrations (DISCOVERY da Missao 018):
//   - `pacientes`           (migration 001, expandida nas migrations
//                            004/005/011/014/017/175 — cadastro completo,
//                            incluindo campos financeiros/clinicos)
//   - `documento_vinculos`  (migration 060/166 — vinculo generico de
//                            documento a QUALQUER entidade; IPAD so LE
//                            vinculos onde `entidade_colecao = "pacientes"`,
//                            nunca grava, nunca le vinculos de outra
//                            entidade por conta propria — a filtragem por
//                            entidade e feita pelo proprio Service
//                            reutilizado, `documentoVinculosService.js`)
//
// DELIBERADAMENTE AUSENTES (nao no escopo do IPAD):
//   - `contratos`/`contrato_aditivos`/`reajustes_contratos`/etc. — dominio
//     do ICON (`iconScope.js`); IPAD nunca le contrato diretamente. Quando
//     o fluxo multiagente (Missao 018, `isaPatientScaleFlow.js`) precisa
//     de dado de escala/cobertura, ele invoca IESC/IOPS via
//     `executarAcaoDeAgente` (identidade PROPRIA de cada agente) — nunca
//     lendo a collection de outro dominio com a identidade do IPAD.
//   - `atendimentos`/`cuidadoras`/`profissional_clientes` — domínio
//     IOPS/IESC (`iopsScope.js`/`iescScope.js`); `consultarStatusPaciente`
//     usa exclusivamente `pacientes.status`, ja suficiente para a
//     pergunta "qual o status deste paciente" sem precisar de uma segunda
//     collection.
import { definirEscopo } from 'agent-os-core';

export const IPAD_ESCOPO = definirEscopo({
  pacientes: ['read'],
  documento_vinculos: ['read'],
});
