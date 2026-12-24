// Pruebas unitarias e integración de IDA 50. Ejecutar: tests/run.sh tests/ida.test.ts
import { Bar, atrSeries, engulfing, pinbar, pivots, rsiSeries, scanStructure } from '../src/ida/core';
import { closedAgg, validWindow } from '../src/ida/detect';
import { IdaEngine } from '../src/ida/engine';
import { runBacktest } from '../src/ida/backtest';
import { mergeIda } from '../src/ida/config';
import { buildView } from '../src/ida/view';
import { synth } from './gen';
import { build, longScenario } from './scenario';

declare const process: any;
let pass = 0, fail = 0;
const ok = (c: any, m: string) => { if (c) pass++; else { fail++; console.log('✗ ' + m); } };
const eq = (a: any, b: any, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const near = (a: number, b: number, m: string, tol = 1e-6) => ok(Math.abs(a - b) <= tol, `${m}: ${a} ≉ ${b}`);
const CFG: any = { rsiMode: 'OFF', tfImpulse: 3600, tfStruct: 3600, tfContext: 3600 };
const run = (bars: Bar[], cfg: any = CFG) => new IdaEngine(cfg, 3600, 2).feed(bars);
const mirror = (b: Bar[]): Bar[] => b.map(x => [x[0], 200 - x[1], 200 - x[3], 200 - x[2], 200 - x[4], x[5]]);
const tail = (extra: number[][]) => longScenario(extra.map(e => [e[0], e[1], e[2], e[3]] as any));

// ---- indicadores ----
{ // RSI de Wilder frente a implementación de referencia
  const cl = [44.34, 44.09, 44.15, 43.61, 44.33, 44.83, 45.1, 45.42, 45.84, 46.08, 45.89, 46.03, 45.61, 46.28, 46.28, 46.0, 46.03, 46.41, 46.22, 45.64];
  const b = cl.map((c, i) => [i, c, c, c, c, 1]); const r = rsiSeries(b, 14);
  const ref = (n: number) => { let g = 0, l = 0; for (let i = 1; i <= 14; i++) { const d = cl[i] - cl[i - 1]; if (d > 0) g += d; else l -= d; } g /= 14; l /= 14; for (let i = 15; i <= n; i++) { const d = cl[i] - cl[i - 1]; g = (g * 13 + Math.max(d, 0)) / 14; l = (l * 13 + Math.max(-d, 0)) / 14; } return 100 - 100 / (1 + g / l); };
  near(r[14], ref(14), 'RSI(14) = Wilder de referencia (primera)'); near(r[19], ref(19), 'RSI(14) = Wilder de referencia (suavizado)'); ok(r[14] > 70 && r[14] < 71, 'RSI(14) ≈ 70.5 (ejemplo clásico)'); ok(Number.isNaN(r[13]), 'RSI NaN antes del periodo');
  eq(rsiSeries([1, 2, 3, 4, 5, 6].map(c => [0, c, c, c, c, 1]), 3)[5], 100, 'RSI 100 con solo subidas');
  eq(rsiSeries([5, 5, 5, 5, 5].map(c => [0, c, c, c, c, 1]), 3)[4], 50, 'RSI 50 sin cambios (denominador cero)');
}
{ // ATR Wilder
  const b = Array.from({ length: 30 }, (_, i) => [i, 10, 11, 9, 10, 1]); near(atrSeries(b, 14)[29], 2, 'ATR constante');
}
{ // pivotes: confirmación solo tras R velas
  const hs = [1, 2, 3, 4, 9, 4, 3, 2, 1, 2, 3]; const b = hs.map((h, i) => [i, h - 0.5, h, h - 1, h - 0.5, 1]);
  const p = pivots(b, 3, 3).filter(x => x.type === 'H'); eq(p.map(x => [x.idx, x.conf]), [[4, 7]], 'pivote alto en 4, confirmado en 7');
}
{ // patrones
  const bearBar = [0, 10, 10.2, 8.8, 9, 1], bullEng = [1, 8.9, 10.6, 8.8, 10.5, 1];
  ok(engulfing([bearBar, bullEng], 1, 1), 'envolvente alcista'); ok(!engulfing([bearBar, bullEng], 1, -1), 'no es envolvente bajista');
  ok(engulfing([[0, 9, 10.2, 8.8, 10, 1], [1, 10.1, 10.2, 8.4, 8.5, 1]], 1, -1), 'envolvente bajista');
  ok(pinbar([[0, 9.8, 10.1, 7, 10, 1]], 0, 1) === true, 'pin bar alcista'); ok(pinbar([[0, 10, 10, 10, 10, 1]], 0, 1) === false, 'vela sin rango no rompe');
}
{ // eficiencia direccional y contactos
  const cfg = mergeIda({}); const flat = Array.from({ length: 12 }, (_, i) => [i, 100, 100.5 + (i % 4 === 2 ? 0.3 : 0), 99.5 - (i % 4 === 0 ? 0.3 : 0), i % 2 ? 100.2 : 99.8, 1]);
  ok(!!validWindow(flat, 0, 11, 1, cfg), 'ventana lateral válida'); ok(!validWindow(flat, 0, 5, 1, cfg), 'menos de 8 velas: no válida');
  const trend = Array.from({ length: 12 }, (_, i) => [i, 100 + i * 0.1, 100.3 + i * 0.1, 99.9 + i * 0.1, 100.2 + i * 0.1, 1]); ok(!validWindow(trend, 0, 11, 1, cfg), 'tendencia (eficiencia alta): no es acumulación');
  const wide = Array.from({ length: 12 }, (_, i) => [i, 100, 104, 96, i % 2 ? 103 : 97, 1]); ok(!validWindow(wide, 0, 11, 1, cfg), 'rango > 3 ATR: no válida');
}
{ // estructura: BOS / CHoCH solo con cierre
  const p = [10, 12, 9, 11, 8, 10, 14]; const b: Bar[] = []; for (let i = 0; i < 70; i++) { const base = 100 + Math.sin(i / 2.5) * 3 + i * 0.05; b.push([i, base, base + 0.6, base - 0.6, base + 0.1, 1]); void p; }
  const st = scanStructure(b, pivots(b, 3, 3)); ok(st.labels.length >= 2, 'etiquetas HH/HL/LH/LL generadas');
  const wick = b.slice(); const last = wick.length; wick.push([last, 100, 130, 99, 100, 1]); const st2 = scanStructure(wick, pivots(wick, 3, 3));
  ok(st2.events.filter(e => e.i === last).length === 0, 'una mecha sin cierre no confirma ruptura');
}

// ---- compra de continuación ----
{
  const e = run(tail([[114.4, 115.5, 0.2, 0.1], [115.5, 116.9, 0.3, 0.1]])), s = e.setups[0];
  ok(e.setups.length === 1 && s.mode === 'CONTINUATION' && s.dir === 1, 'LONG de continuación creado');
  eq(s.zoneState, 'CONFIRMED_ENTRY', 'estado de zona');
  ok(s.state === 'CLOSED', 'cerrada en el último TP'); eq(s.tps!.length, 1, 'solo TP1: no se inventan TP2/TP3');
  near(s.entry!, e.bars[s.signalIdx! + 1][1], 'entrada = apertura de la vela siguiente'); ok(s.signalPrice !== s.entry, 'precio de señal distinto del de entrada');
  ok(s.sl! < s.entry! && s.entry! < s.tps![0], 'SL < Entrada < TP1'); near(s.tps![0], 116.4, 'TP1 = máximo antes del retesteo', 0.011);
  const z = e.zones[0]; near(s.sl!, Math.floor((z.low - 0.2 * e.atr[s.signalIdx!]) * 100) / 100, 'SL estructural redondeado hacia fuera', 0.0101);
  ok(s.breakIdx > z.endIdx, 'la vela de ruptura queda fuera de la zona'); ok(s.contactIdx! > s.breakIdx, 'retesteo posterior a la ruptura');
  ok(s.hits.length === 1 && s.hits[0].n === 1, 'TP1 registrado'); ok(s.rr![0] > 0, 'ratio calculado');
  const types = e.events.map(x => x.type); ['ZONE_NEW', 'ZONE_BREAK', 'TOUCH', 'REVERSAL', 'SIGNAL_LONG', 'TP_HIT'].forEach(t => ok(types.includes(t), 'evento ' + t));
  eq(new Set(e.events.map(x => x.id)).size, e.events.length, 'sin alertas duplicadas');
}
// ---- venta (espejo) ----
{
  const e = run(mirror(tail([[114.4, 115.5, 0.2, 0.1], [115.5, 116.9, 0.3, 0.1]]))), s = e.setups[0];
  ok(!!s && s.dir === -1 && s.state === 'CLOSED', 'SHORT espejo cerrado'); ok(s.sl! > s.entry! && s.entry! > s.tps![0], 'SL > Entrada > TP1'); ok(s.hits.length === 1, 'TP1 SHORT');
}
// ---- stop loss ----
{
  const e = run(tail([[114.4, 113.0, 0.1, 0.1], [113.0, 110.5, 0.1, 0.1]])), s = e.setups[0];
  eq(s.state, 'STOPPED', 'stop alcanzado'); near(s.resultR!, -1, 'resultado -1R', 0.02); ok(e.events.some(x => x.type === 'SL_HIT'), 'evento SL');
}
{ // hueco: la apertura salta el stop -> salida a la apertura (peor que -1R)
  const e = run(tail([[114.4, 114.0, 0.1, 0.1], [109.0, 109.5, 0.1, 0.1]])), s = e.setups[0];
  eq(s.state, 'STOPPED', 'stop por hueco'); near(s.exitPrice!, 109.0, 'salida a la apertura del hueco'); ok(s.resultR! < -1, 'pérdida mayor a 1R por hueco');
}
{ // ambigüedad: misma vela toca stop y objetivo -> stop primero y se registra
  const e = run(tail([[114.4, 114.0, 2.5, 3.5]])), s = e.setups[0];
  eq(s.state, 'STOPPED', 'escenario conservador: stop primero'); ok(s.ambiguous === true && e.ambiguous.length === 1, 'caso ambiguo registrado'); eq(s.hits.length, 0, 'sin TP en caso ambiguo');
}
// ---- ruptura falsa / invalidación ----
{
  const sc = longScenario(); const alt = sc.slice(0, sc.length - 2); // ruptura, extremo y luego cierre bajo la zona
  const more = build([[114.0, 110.8, 0.1, 0.1]] as any).map((x, i) => [sc[sc.length - 3][0] + 3600 * (i + 1), x[1], x[2], x[3], x[4], 100]);
  const e = run(alt.concat(more as any)), s = e.setups[0];
  eq(s.state, 'CANCELLED', 'invalidada antes de la entrada'); eq(s.zoneState, 'INVALIDATED', 'zona invalidada'); ok(e.events.some(x => x.type === 'INVALIDATED'), 'evento de invalidación');
}
// ---- ausencia de objetivo válido ----
{
  const sc = longScenario(); const last = sc[sc.length - 1].slice(); last[4] = 117.5; last[2] = 117.6; // la vela de confirmación ya cierra por encima de TP1
  const e = run(sc.slice(0, -1).concat([last])), s = e.setups[0];
  eq(s.state, 'CANCELLED', 'sin TP1 válido no se activa'); ok(/TP1/.test(s.reason || ''), 'motivo: TP1');
}
{ // la apertura ya supera el objetivo -> cancelar la entrada
  const e = run(tail([[116.6, 117.0, 0.1, 0.1]])), s = e.setups[0]; eq(s.state, 'CANCELLED', 'apertura sobre TP1: entrada cancelada'); ok(s.entry == null, 'sin precio de entrada');
}
// ---- ratio mínimo opcional ----
{ const e = run(tail([[114.4, 115.5, 0.2, 0.1]]), { ...CFG, minRR: 3 }), s = e.setups[0]; eq(s.state, 'CANCELLED', 'filtro de ratio mínimo desactiva la operación'); }
// ---- modalidades ----
{ const e = run(longScenario(), { ...CFG, modeContinuation: false }); eq(e.setups.length, 0, 'continuación desactivada: sin setup'); }
// ---- zonas solapadas y estados ----
{
  for (const seed of [1, 2, 3, 4]) {
    const e = run(synth(1500, seed), { tfImpulse: 3600 }); const z = e.zones.filter(x => x.type === 'ACCUMULATION');
    let overlap = 0; for (let i = 1; i < z.length; i++) if (z[i].startIdx <= (z[i - 1].breakIdx ?? z[i - 1].endIdx)) overlap++;
    eq(overlap, 0, `sin zonas solapadas (seed ${seed})`);
    for (const s of e.setups) { if (s.entry != null) { const L = s.dir === 1; ok(L ? s.sl! < s.entry! && s.entry < s.tps![0] : s.sl! > s.entry! && s.entry > s.tps![0], 'orden SL/Entrada/TP'); for (let k = 1; k < s.tps!.length; k++) ok(L ? s.tps![k] > s.tps![k - 1] : s.tps![k] < s.tps![k - 1], 'TP ordenados'); } }
  }
}
// ---- sin repainting: añadir velas futuras no cambia lo ya ocurrido ----
{
  for (const seed of [1, 2, 3]) {
    const all = synth(1200, seed), cut = 800, A = run(all.slice(0, cut), { tfImpulse: 3600 }), B = run(all, { tfImpulse: 3600 });
    const fin = (e: IdaEngine, lim: number) => e.setups.filter(s => s.exitIdx != null && s.exitIdx < lim - 1 && ['STOPPED', 'CLOSED', 'CANCELLED', 'EXPIRED'].includes(s.state)).map(s => JSON.stringify([s.id, s.state, s.entry, s.sl, s.tps, s.exitIdx, s.resultR]));
    const fa = fin(A, cut), fb = new Set(fin(B, cut)); ok(fa.length > 0, `hay setups terminados que comparar (seed ${seed})`); ok(fa.every(x => fb.has(x)), `histórico estable al añadir velas (seed ${seed})`);
    const zA = A.zones.filter(z => z.frozen).map(z => [z.id, z.low, z.high, z.breakIdx]), zB = B.zones.filter(z => z.frozen && z.breakIdx! < cut - 1).map(z => [z.id, z.low, z.high, z.breakIdx]);
    eq(zB, zA.filter(z => (z as any)[3] < cut - 1), `zonas congeladas no cambian (seed ${seed})`);
    // incremental == lote
    const inc = new IdaEngine({ tfImpulse: 3600 }, 3600, 2); for (let k = 300; k <= all.length; k += 137) inc.feed(all.slice(0, k)); inc.feed(all);
    eq(JSON.stringify(inc.setups), JSON.stringify(B.setups), `incremental igual a lote (seed ${seed})`); eq(inc.events.length, B.events.length, 'mismos eventos');
  }
}
// ---- sincronización de temporalidades: no se usa la vela superior abierta ----
{
  const bars = synth(400, 9); const i = 203, tClose = bars[i][0] + 3600, h4 = closedAgg(bars, 3600, 14400, tClose);
  ok(h4.length > 0 && h4[h4.length - 1][0] + 14400 <= tClose, 'H4 solo con velas cerradas'); const d1 = closedAgg(bars, 3600, 86400, tClose); ok(d1.length === 0 || d1[d1.length - 1][0] + 86400 <= tClose, 'D1 solo con velas cerradas');
}
// ---- backtest, vista y panel ----
{
  const r = runBacktest(synth(2000, 11), { tfImpulse: 3600 }, 3600, 2, 0.7); ok(r.all.trades >= 0 && r.long.trades + r.short.trades === r.all.trades, 'backtest: LONG + SHORT = total'); ok(r.continuation.trades + r.reversal.trades === r.all.trades, 'backtest: modalidades separadas');
  ok(!!r.calibration && !!r.validation && r.calibration.trades + r.validation.trades === r.all.trades, 'calibración + validación = total');
  const c1 = runBacktest(longScenario([[114.4, 114.0, 0.1, 0.1], [113.0, 110.5, 0.1, 0.1]]), CFG, 3600, 2), c0 = runBacktest(longScenario([[114.4, 114.0, 0.1, 0.1], [113.0, 110.5, 0.1, 0.1]]), { ...CFG, costs: { spreadPct: 0.001, slippagePct: 0, commissionPct: 0.0005 } }, 3600, 2);
  ok(c0.all.netR < c1.all.netR, 'las comisiones/spread reducen el resultado'); eq(c1.all.trades, 1, 'una operación'); near(c1.all.winRate, 0, 'sin aciertos');
  const e = run(tail([[114.4, 115.5, 0.2, 0.1]])), v = buildView(e); ok(v.items.some(x => x.k === 'plan') && v.items.some(x => x.k === 'rect'), 'vista: operación y zonas dibujadas'); ok(v.panel.rows.length >= 10, 'panel con diagnóstico');
  ok(!/probabilidad de éxito/i.test(JSON.stringify(v.panel)) || /no es una probabilidad/.test(JSON.stringify(v.panel)), 'las confluencias no se presentan como probabilidad');
}
console.log(`\n${pass} correctas, ${fail} fallidas`); process.exit(fail ? 1 : 0);
