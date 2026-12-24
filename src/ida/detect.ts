import { aggregate } from '../aux';
import { Bar, Pivot, Structure, atrSeries, bear, bull, pivots, scanStructure } from './core';
import { IdaConfig } from './config';

// ---------- Impulso dominante ----------
export type Impulse = {
  dir: 1 | -1; startIdx: number; startT: number; confirmIdx: number; confirmT: number;
  originHigh: number; originLow: number; high: number; low: number; magnitude: number; magnitudeATR: number; levelBroken: number;
  valid: boolean; invalidatedIdx?: number;
};

// Origen = última vela contraria antes del desplazamiento que rompe un máximo/mínimo estructural (por cierre).
export function findImpulses(b: Bar[], st: Structure, atr: number[], cfg: IdaConfig): Impulse[] {
  const out: Impulse[] = [];
  for (const ev of st.events) {
    const k = ev.i, a = atr[k]; if (!(a > 0)) continue;
    const up = ev.dir === 1;
    // inicio del tramo: extremo opuesto entre el nivel roto y la vela de ruptura
    let s = ev.pivIdx; for (let j = ev.pivIdx; j <= k; j++) if (up ? b[j][3] < b[s][3] : b[j][2] > b[s][2]) s = j;
    // vela de desplazamiento: primera vela a favor con cuerpo ≥ 0.6 ATR tras el extremo
    let d = s + 1; for (let j = s + 1; j <= k; j++) { if ((up ? bull(b[j]) : bear(b[j])) && Math.abs(b[j][4] - b[j][1]) >= 0.6 * a) { d = j; break; } }
    // última vela contraria antes del desplazamiento
    let o = -1; for (let j = d - 1; j >= Math.max(0, s - 1); j--) if (up ? bear(b[j]) : bull(b[j])) { o = j; break; }
    if (o < 0) o = s;
    let hi = -Infinity, lo = Infinity; for (let j = o; j <= k; j++) { hi = Math.max(hi, b[j][2]); lo = Math.min(lo, b[j][3]); }
    const mag = up ? hi - b[o][3] : b[o][2] - lo;
    if (mag / a < cfg.minImpulseATR) continue;
    const imp: Impulse = { dir: ev.dir, startIdx: o, startT: b[o][0], confirmIdx: k, confirmT: b[k][0], originHigh: b[o][2], originLow: b[o][3], high: hi, low: lo, magnitude: mag, magnitudeATR: mag / a, levelBroken: ev.level, valid: true };
    for (let j = k + 1; j < b.length; j++) { if (up ? b[j][4] < imp.originLow : b[j][4] > imp.originHigh) { imp.valid = false; imp.invalidatedIdx = j; break; } }
    out.push(imp);
  }
  return out;
}

// ---------- Acumulaciones ----------
export type Win = { start: number; end: number; high: number; low: number };
export function validWindow(b: Bar[], s: number, e: number, a: number, cfg: IdaConfig): Win | null {
  const len = e - s + 1; if (len < cfg.minAccBars || len > cfg.maxAccBars || !(a > 0)) return null;
  let hi = -Infinity, lo = Infinity, sumAbs = 0;
  for (let j = s; j <= e; j++) { hi = Math.max(hi, b[j][2]); lo = Math.min(lo, b[j][3]); if (j > s) sumAbs += Math.abs(b[j][4] - b[j - 1][4]); }
  if (hi - lo > cfg.maxRangeATR * a) return null;
  const eff = sumAbs === 0 ? 0 : Math.abs(b[e][4] - b[s][4]) / sumAbs;
  if (eff > cfg.maxEfficiency) return null;
  const tol = cfg.boundaryTolATR * a; let tt = 0, lastT = -9, tb = 0, lastB = -9;
  for (let j = s; j <= e; j++) {
    if (b[j][2] >= hi - tol && j - lastT >= 2) { tt++; lastT = j; }
    if (b[j][3] <= lo + tol && j - lastB >= 2) { tb++; lastB = j; }
  }
  if (tt < cfg.minTouches || tb < cfg.minTouches) return null;
  return { start: s, end: e, high: hi, low: lo };
}
// Ventana válida más larga que termina en e (prioriza la de mayor duración).
export function findWindow(b: Bar[], e: number, a: number, cfg: IdaConfig, minStart: number): Win | null {
  for (let len = Math.min(cfg.maxAccBars, e - minStart + 1); len >= cfg.minAccBars; len--) { const w = validWindow(b, e - len + 1, e, a, cfg); if (w) return w; }
  return null;
}

// ---------- Contexto de temporalidades superiores (causal) ----------
export type Htf = { target: number; bars: Bar[]; atr: number[]; piv: Pivot[]; st: Structure; impulses: Impulse[]; trend: number; dominant: Impulse | null; lastInvalidated: boolean };
export function closedAgg(bars: Bar[], tf: number, target: number, tClose: number): Bar[] {
  let n = bars.length; while (n > 0 && bars[n - 1][0] + tf > tClose) n--;
  const src = bars.slice(0, n);
  if (target <= tf) return src;
  const ag = aggregate(src, target, tf);
  return ag.filter((a, i) => !a.live && !(i === 0 && a.partial)).map(a => [a.start, a.o, a.h, a.l, a.c, a.v]);
}
export function buildHtf(bars: Bar[], tf: number, target: number, tClose: number, cfg: IdaConfig): Htf {
  const hb = closedAgg(bars, tf, target, tClose);
  const atr = atrSeries(hb, cfg.atrPeriod), piv = pivots(hb, cfg.pivotLeft, cfg.pivotRight), st = scanStructure(hb, piv);
  const impulses = findImpulses(hb, st, atr, cfg), last = impulses[impulses.length - 1] || null;
  const validLast = [...impulses].reverse().find(x => x.valid) || null;
  return { target, bars: hb, atr, piv, st, impulses, trend: hb.length ? st.trend[hb.length - 1] : 0, dominant: validLast, lastInvalidated: !!last && !last.valid };
}
