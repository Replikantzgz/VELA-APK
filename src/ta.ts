// Utilidades de análisis técnico para el screener (cálculo en la app)
export const ema = (v: number[], n: number) => { const k = 2 / (n + 1); const o: number[] = []; let e = v[0]; v.forEach((x, i) => { e = i === 0 ? x : x * k + e * (1 - k); o.push(e); }); return o; };
export function rsi(c: number[], n = 14) {
  if (c.length <= n) return NaN; let g = 0, l = 0;
  for (let i = 1; i <= n; i++) { const d = c[i] - c[i - 1]; if (d > 0) g += d; else l -= d; } g /= n; l /= n;
  for (let i = n + 1; i < c.length; i++) { const d = c[i] - c[i - 1]; g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; }
  return l === 0 ? 100 : 100 - 100 / (1 + g / l);
}
export function atrPct(h: number[], l: number[], c: number[], n = 14) {
  let a = 0; const trs = c.map((_, i) => (i === 0 ? h[i] - l[i] : Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1]))));
  trs.slice(0, n).forEach(x => (a += x)); a /= n; for (let i = n; i < trs.length; i++) a = (a * (n - 1) + trs[i]) / n; return (a / c[c.length - 1]) * 100;
}
