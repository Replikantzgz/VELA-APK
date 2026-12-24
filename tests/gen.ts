// Generador de velas sintéticas deterministas para pruebas (no son datos de mercado).
export type Bar = number[];
export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
// regímenes: tendencia con retrocesos + consolidaciones, para producir impulsos, acumulaciones, rupturas y retesteos
export function synth(n: number, seed: number, tf = 3600, t0 = 1735689600): Bar[] {
  const r = rng(seed), out: Bar[] = []; let p = 100, t = t0, mode = 'trend', left = 0, drift = 0.12, vol = 0.5;
  for (let i = 0; i < n; i++) {
    if (left <= 0) { const m = r(); mode = m < 0.45 ? 'range' : m < 0.75 ? 'up' : 'down'; left = mode === 'range' ? 14 + Math.floor(r() * 22) : 12 + Math.floor(r() * 30); drift = mode === 'up' ? 0.22 : mode === 'down' ? -0.22 : 0; vol = mode === 'range' ? 0.32 : 0.5; }
    left--;
    const o = p, mean = mode === 'range' ? (100 + 0) : undefined;
    let c = o + drift + (r() - 0.5) * 2 * vol; if (mode === 'range') c += (Math.sin(i / 3) * 0.25);
    const hi = Math.max(o, c) + r() * vol * 0.8, lo = Math.min(o, c) - r() * vol * 0.8;
    out.push([t, o, hi, lo, c, 100 + r() * 50]); p = c; t += tf; void mean;
  }
  return out;
}
