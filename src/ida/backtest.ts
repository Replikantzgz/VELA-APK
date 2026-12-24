// Backtesting determinista de IDA 50: reutiliza el mismo motor que el análisis en vivo (sin repainting ni datos futuros).
import { Bar } from './core';
import { IdaConfig, mergeIda } from './config';
import { IdaEngine, Setup } from './engine';

export type Stat = { trades: number; wins: number; winRate: number; tp1Rate: number; tp2Rate: number; tp3Rate: number; profitFactor: number; expectancyR: number; maxDrawdownR: number; maxLossStreak: number; netR: number; avgRR: number; avgBars: number };
export type BtResult = { all: Stat; long: Stat; short: Stat; continuation: Stat; reversal: Stat; calibration?: Stat; validation?: Stat; ambiguous: number; open: number; cancelled: number; label?: string };

const z = (): Stat => ({ trades: 0, wins: 0, winRate: 0, tp1Rate: 0, tp2Rate: 0, tp3Rate: 0, profitFactor: 0, expectancyR: 0, maxDrawdownR: 0, maxLossStreak: 0, netR: 0, avgRR: 0, avgBars: 0 });
export function statOf(list: Setup[]): Stat {
  const t = list.filter(s => (s.state === 'STOPPED' || s.state === 'CLOSED') && s.resultR != null).sort((a, b) => a.entryIdx! - b.entryIdx!);
  if (!t.length) return z();
  const rs = t.map(s => s.resultR!), win = rs.filter(r => r > 0), loss = rs.filter(r => r <= 0);
  const gw = win.reduce((a, b) => a + b, 0), gl = -loss.reduce((a, b) => a + b, 0);
  let eq = 0, peak = 0, dd = 0, streak = 0, ms = 0;
  for (const r of rs) { eq += r; peak = Math.max(peak, eq); dd = Math.max(dd, peak - eq); streak = r <= 0 ? streak + 1 : 0; ms = Math.max(ms, streak); }
  const hit = (n: number) => t.filter(s => s.hits.some(h => h.n >= n)).length / t.length;
  return {
    trades: t.length, wins: win.length, winRate: win.length / t.length, tp1Rate: hit(1), tp2Rate: hit(2), tp3Rate: hit(3), profitFactor: gl > 0 ? gw / gl : gw > 0 ? Infinity : 0,
    expectancyR: rs.reduce((a, b) => a + b, 0) / t.length, maxDrawdownR: dd, maxLossStreak: ms, netR: rs.reduce((a, b) => a + b, 0),
    avgRR: t.reduce((a, s) => a + (s.rr?.[s.rr.length - 1] ?? 0), 0) / t.length, avgBars: t.reduce((a, s) => a + ((s.exitIdx ?? s.entryIdx!) - s.entryIdx!), 0) / t.length,
  };
}

// bars: velas CERRADAS del activo en la temporalidad de entrada. calibFrac separa calibración / validación fuera de muestra por fecha de entrada.
export function runBacktest(bars: Bar[], cfg: Partial<IdaConfig> | null, tf: number, decimals = 2, calibFrac = 0): BtResult {
  const e = new IdaEngine(mergeIda(cfg), tf, decimals).feed(bars);
  const S = e.setups, all = statOf(S);
  const r: BtResult = {
    all, long: statOf(S.filter(s => s.dir === 1)), short: statOf(S.filter(s => s.dir === -1)), continuation: statOf(S.filter(s => s.mode === 'CONTINUATION')), reversal: statOf(S.filter(s => s.mode === 'REVERSAL')),
    ambiguous: e.ambiguous.length, open: S.filter(s => e.isOpen(s)).length, cancelled: S.filter(s => s.state === 'CANCELLED').length,
  };
  if (calibFrac > 0 && calibFrac < 1) { const cut = Math.floor(bars.length * calibFrac); r.calibration = statOf(S.filter(s => s.entryIdx != null && s.entryIdx < cut)); r.validation = statOf(S.filter(s => s.entryIdx != null && s.entryIdx >= cut)); }
  return r;
}

// Comparación de variantes de configuración sobre los mismos datos.
export function compareBacktests(bars: Bar[], tf: number, decimals: number, variants: { name: string; cfg: Partial<IdaConfig> }[], calibFrac = 0) {
  return variants.map(v => ({ name: v.name, ...runBacktest(bars, v.cfg, tf, decimals, calibFrac) }));
}
// Variantes estándar pedidas: RSI on/off, stop ajustado/estructural, tolerancias del 50 %, filtro de ratio mínimo, cierres parciales.
export const STANDARD_VARIANTS = (base: Partial<IdaConfig>): { name: string; cfg: Partial<IdaConfig> }[] => [
  { name: 'Base', cfg: base }, { name: 'RSI desactivado', cfg: { ...base, rsiMode: 'OFF' } }, { name: 'RSI cruce 50', cfg: { ...base, rsiMode: 'CROSS_50' } },
  { name: 'Stop ajustado (TIGHT)', cfg: { ...base, stopMode: 'TIGHT' } }, { name: 'Tolerancia 50 % 0.05 ATR', cfg: { ...base, retestToleranceATR: 0.05 } }, { name: 'Tolerancia 50 % 0.25 ATR', cfg: { ...base, retestToleranceATR: 0.25 } },
  { name: 'Ratio mínimo 1:3', cfg: { ...base, minRR: 3 } }, { name: 'Cierres parciales + BE', cfg: { ...base, partialClose: true, breakEven: true } },
];
export function fmtStat(s: Stat): string {
  if (!s.trades) return 'sin operaciones';
  return `${s.trades} op · aciertos ${(s.winRate * 100).toFixed(0)} % · TP1 ${(s.tp1Rate * 100).toFixed(0)} % / TP2 ${(s.tp2Rate * 100).toFixed(0)} % / TP3 ${(s.tp3Rate * 100).toFixed(0)} % · PF ${s.profitFactor === Infinity ? '∞' : s.profitFactor.toFixed(2)} · exp ${s.expectancyR.toFixed(2)}R · DD ${s.maxDrawdownR.toFixed(1)}R · racha pérd. ${s.maxLossStreak} · neto ${s.netR.toFixed(1)}R · RR medio ${s.avgRR.toFixed(2)} · duración ${s.avgBars.toFixed(0)} velas`;
}
