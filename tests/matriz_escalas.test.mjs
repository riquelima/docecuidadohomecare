import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB_SRC = path.join(RAIZ, 'apps/web/src');
const WEB_NODE_MODULES = path.join(RAIZ, 'apps/web/node_modules');

const stubUrl = 'data:text/javascript,' + encodeURIComponent(
  'const empty = async () => ({ items: [], totalPages: 1, totalItems: 0 }); ' +
  'const pb = { collection: () => ({ getList: empty, getFullList: async () => [], getOne: async () => null }) }; ' +
  'export default pb; export { pb };'
);

function resolveLocal(absPath) {
  if (fs.existsSync(absPath) && fs.statSync(absPath).isFile()) return absPath;
  if (fs.existsSync(absPath + '.js')) return absPath + '.js';
  if (fs.existsSync(path.join(absPath, 'index.js'))) return path.join(absPath, 'index.js');
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@/lib/pocketbaseClient' || specifier.endsWith('/pocketbaseClient')) {
      return { shortCircuit: true, url: stubUrl };
    }
    if (specifier.startsWith('@/')) {
      const target = resolveLocal(path.join(WEB_SRC, specifier.slice(2)));
      if (target) return { shortCircuit: true, url: pathToFileURL(target).href };
    }
    if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file://')) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const target = resolveLocal(path.resolve(parentDir, specifier));
      if (target) return { shortCircuit: true, url: pathToFileURL(target).href };
    }
    if (!specifier.startsWith('.') && !specifier.startsWith('/') && !specifier.startsWith('node:') && !specifier.startsWith('data:')) {
      const pkgPath = path.join(WEB_NODE_MODULES, specifier);
      if (fs.existsSync(pkgPath)) {
        const pkgJson = path.join(pkgPath, 'package.json');
        if (fs.existsSync(pkgJson)) {
          const pkg = JSON.parse(fs.readFileSync(pkgJson, 'utf8'));
          const entry = pkg.module || pkg.exports?.['.']?.import || pkg.exports?.['.']?.default || pkg.main || 'index.js';
          const resolvedEntry = typeof entry === 'string' ? path.join(pkgPath, entry) : path.join(pkgPath, 'index.js');
          if (fs.existsSync(resolvedEntry)) return { shortCircuit: true, url: pathToFileURL(resolvedEntry).href };
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const { gerarPayloadsAtendimento, validarEscalaPadrao } = await import(`${WEB_SRC}/lib/escalaEngine/index.js`);
const { resolverCustoPlantao, faturamentoDiarioPaciente } = await import(`${WEB_SRC}/lib/escalaShared.js`);
const { calcValorReceber, calcMargemBruta } = await import(`${WEB_SRC}/lib/financialEngine/calculator.js`);
const { verificarConflitoMapa } = await import(`${WEB_SRC}/lib/coverageEngine/index.js`);
const { apurarCompetencia } = await import(`${WEB_SRC}/lib/competenciaApuracao/index.js`);

const cuidadorasMap = {
  cA: { id: 'cA', nome: 'Ana', status: 'ativo', valor_plantao: 13 },
  cB: { id: 'cB', nome: 'Bia', status: 'ativo', valor_plantao: 13 },
  cDef: { id: 'cDef', nome: 'A DEFINIR', status: 'ativo', valor_plantao: 0 },
};

test('A055-A060: 12x36 gera exatamente dias alternados (16/15/14) sem dias consecutivos', () => {
  const configs = [
    ['12x36_diurno', '2026-01-01', '2026-01-31', 16],
    ['12x36_diurno', '2026-04-01', '2026-04-30', 15],
    ['12x36_noturno', '2026-02-01', '2026-02-28', 14],
  ];
  for (const [tipo, ini, fim, expected] of configs) {
    const pac = { id: 'p1', tipo_atendimento: tipo, tipo_cobranca: 'por_plantao', valor_plantao_diurno: 22, valor_plantao_noturno: 22 };
    const isD = tipo === '12x36_diurno';
    const mapa = { dom: 'cA', seg: 'cA', ter: 'cA', qua: 'cA', qui: 'cA', sex: 'cA', sab: 'cA' };
    const escala = {
      diurno_modo: isD ? 'fixo' : 'nenhum',
      diurno_mapa: isD ? mapa : {},
      noturno_modo: isD ? 'nenhum' : 'fixo',
      noturno_mapa: isD ? {} : mapa,
    };
    const r = gerarPayloadsAtendimento({
      paciente: pac, escala, startDate: ini, endDate: fim,
      cuidadorasMap, datasExistentes: new Set(), mapaAlocadas: new Map(),
      custoTurno: () => 13, faturamentoDiario: faturamentoDiarioPaciente,
      margemBruta: calcMargemBruta, verificarConflito: verificarConflitoMapa, vincIdDe: () => null,
    });
    assert.equal(r.payloads.length, expected);
    for (let i = 1; i < r.payloads.length; i++) {
      const diff = Math.round((new Date(r.payloads[i].data) - new Date(r.payloads[i - 1].data)) / 86400000);
      assert.ok(diff >= 2, `Dias consecutivos detectados em ${tipo}`);
    }
  }
});

test('A046-A054: plantões avulsos geram somente nas datas informadas', () => {
  const pac = { id: 'pAv', tipo_atendimento: 'avulsos', tipo_cobranca: 'por_plantao', valor_plantao_diurno: 22, valor_plantao_noturno: 22 };
  const escala = {
    diurno_modo: 'fixo', diurno_cuidadoras: ['cA'],
    noturno_modo: 'fixo', noturno_cuidadoras: ['cB'],
    datas_avulsas: ['2026-01-03', '2026-01-10', '2026-01-17', '2026-01-24'],
  };
  const r = gerarPayloadsAtendimento({
    paciente: pac, escala, startDate: '2026-01-01', endDate: '2026-01-31',
    cuidadorasMap, datasExistentes: new Set(), mapaAlocadas: new Map(),
    custoTurno: (id, t) => (t === 'noturno' ? 14 : 13), faturamentoDiario: faturamentoDiarioPaciente,
    margemBruta: calcMargemBruta, verificarConflito: verificarConflitoMapa, vincIdDe: () => null,
  });
  assert.equal(r.payloads.length, 4);
  assert.equal(r.payloads.reduce((s, p) => s + p.faturamento, 0), 176);
  assert.equal(r.payloads.reduce((s, p) => s + p.custo_total, 0), 108);
});

test('B002-B005: mesma cuidadora D+N cobra 2 turnos e apuração paga por turno (padrão 2 turnos / opt-in 1 turno) + alerta ESC027', () => {
  const pac = { id: 'p24', tipo_atendimento: '24_horas', tipo_cobranca: 'por_plantao', valor_plantao_diurno: 22, valor_plantao_noturno: 22 };
  const vinculos = [{ id: 'v1', profissional_id: 'cA', paciente_id: 'p24', ativo: true, valor_diurno: 13, valor_noturno: 14, valor_plantao: 13 }];
  const escala = { diurno_modo: '24x24', noturno_modo: '24x24', diurno_cuidadoras: ['cA'], noturno_cuidadoras: ['cA'] };

  const val = validarEscalaPadrao(escala, cuidadorasMap);
  assert.equal(val.valido, true);
  assert.ok(val.avisos.some(a => a.codigo === 'ESC027'));

  const r = gerarPayloadsAtendimento({
    paciente: pac, escala, startDate: '2026-01-01', endDate: '2026-01-31',
    cuidadorasMap, datasExistentes: new Set(), mapaAlocadas: new Map(),
    custoTurno: (id, t) => resolverCustoPlantao({ vinculo: vinculos[0], cuidadora: cuidadorasMap[id], turno: t }),
    faturamentoDiario: faturamentoDiarioPaciente, margemBruta: calcMargemBruta,
    verificarConflito: verificarConflitoMapa, vincIdDe: () => 'v1',
  });
  const atends = r.payloads.map((p, i) => ({ id: `a${i}`, ...p }));

  assert.equal(calcValorReceber(pac, atends, 31).valorReceber, 1364);
  const ctx = {
    pacientesPorId: new Map([['p24', pac]]),
    pacientesFatPorId: new Map([['p24', pac]]),
    cuidadorasPorId: new Map([['cA', cuidadorasMap.cA]]),
    vinculos,
  };
  const apPorTurno = apurarCompetencia({ id: 'cpP', tipo: 'pagamento', data_inicio: '2026-01-01', data_fim: '2026-01-31' }, atends, ctx);
  assert.equal(apPorTurno.pagamento.total, 837);
  const apUmTurno = apurarCompetencia({ id: 'cpS', tipo: 'pagamento', data_inicio: '2026-01-01', data_fim: '2026-01-31' }, atends, { ...ctx, regraPagamento24x24: 'um_turno' });
  assert.equal(apUmTurno.pagamento.total, 403);
});

test('C017/C024/C025/C027/D005-D007: vigência de reajuste, deduplicação, divergência e mensalidade exata', () => {
  // D005..D007: mensalidade 622 exata nos geradores (31, 30, 28 dias)
  for (const [ini, fim] of [['2026-01-01', '2026-01-31'], ['2026-04-01', '2026-04-30'], ['2026-02-01', '2026-02-28']]) {
    const pacM = { id: 'pM', tipo_atendimento: 'diurno_todos_dias', tipo_cobranca: 'mensal', valor_contrato_mensal: 622 };
    const mapa = { dom: 'cA', seg: 'cA', ter: 'cA', qua: 'cA', qui: 'cA', sex: 'cA', sab: 'cA' };
    const rM = gerarPayloadsAtendimento({
      paciente: pacM, escala: { diurno_modo: 'fixo', diurno_mapa: mapa, noturno_modo: 'nenhum' },
      startDate: ini, endDate: fim, cuidadorasMap, datasExistentes: new Set(), mapaAlocadas: new Map(),
      custoTurno: () => 13, faturamentoDiario: faturamentoDiarioPaciente, margemBruta: calcMargemBruta,
      verificarConflito: verificarConflitoMapa, vincIdDe: () => null,
    });
    const totalGerado = Math.round(rM.payloads.reduce((s, p) => s + p.faturamento, 0) * 100) / 100;
    assert.equal(totalGerado, 622);
  }

  // C024: linha duplicada no mesmo paciente+data é ignorada sem dobrar valor
  const pacP = { id: 'p24h', tipo_cobranca: 'por_plantao', valor_plantao_diurno: 22, valor_plantao_noturno: 22 };
  const atBase = Array.from({ length: 31 }, (_, i) => ({
    id: `at_${i + 1}`, paciente_id: 'p24h', data: `2026-01-${String(i + 1).padStart(2, '0')}T12:00:00.000Z`,
    cuidadora_diurno_id: 'cA', cuidadora_noturno_id: 'cB',
  }));
  const atComDup = [...atBase, { ...atBase[14], id: 'at_dup' }];
  assert.equal(calcValorReceber(pacP, atComDup, 31).valorReceber, 1364);

  // C017: reajuste +10% no dia 16 respeita histórico comercial por data
  const apReaj = apurarCompetencia(
    { id: 'c17', tipo: 'faturamento', data_inicio: '2026-01-01', data_fim: '2026-01-31' },
    atBase,
    {
      pacientesPorId: new Map([['p24h', pacP]]),
      pacientesFatPorId: new Map([['p24h', pacP]]),
      historicoComercialPorPaciente: new Map([['p24h', [
        { ...pacP, vigencia_inicio: '2026-01-01', vigencia_fim: '2026-01-15' },
        { ...pacP, vigencia_inicio: '2026-01-16', vigencia_fim: '2026-01-31', valor_plantao_diurno: 24.2, valor_plantao_noturno: 24.2 },
      ]]]),
    }
  );
  assert.equal(apReaj.faturamento.totalBruto, 1434.4);
});
