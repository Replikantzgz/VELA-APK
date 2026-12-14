// Librería de cálculo que corre dentro del WebView (y que usan los scripts del usuario)
export const LIB_JS = String.raw`
let bars = [];
const S = { open: [], high: [], low: [], close: [], volume: [], time: [], hl2: [], hlc3: [], ohlc4: [] };
function syncS() {
  S.open = bars.map(b => b.open); S.high = bars.map(b => b.high); S.low = bars.map(b => b.low); S.close = bars.map(b => b.close);
  S.volume = bars.map(b => b.volume || 0); S.time = bars.map(b => b.time);
  S.hl2 = bars.map(b => (b.high + b.low) / 2); S.hlc3 = bars.map(b => (b.high + b.low + b.close) / 3); S.ohlc4 = bars.map(b => (b.open + b.high + b.low + b.close) / 4);
}
const isN = v => v != null && !isNaN(v);
const nz = (v, d) => isN(v) ? v : (d == null ? 0 : d);
function series(fn) { const o = []; for (let i = 0; i < bars.length; i++) { let v = null; try { v = fn(i); } catch (e) { v = null; } o.push(isN(v) ? v : null); } return o; }
function map(fn) { const a = Array.prototype.slice.call(arguments, 1); const n = bars.length; const o = [];
  for (let i = 0; i < n; i++) { const xs = a.map(x => Array.isArray(x) ? x[i] : x); o.push(xs.some(v => !isN(v)) ? null : fn.apply(null, xs)); } return o; }
const ref = (a, k) => a.map((_, i) => i - k >= 0 ? a[i - k] : null);
function sma(src, n) { const o = []; let s = 0, c = 0; for (let i = 0; i < src.length; i++) { const v = src[i]; if (isN(v)) { s += v; c++; } if (i >= n) { const u = src[i - n]; if (isN(u)) { s -= u; c--; } } o.push(c === n ? s / n : null); } return o; }
function ema(src, n) { const o = [], k = 2 / (n + 1); let e = null, s = 0, c = 0; for (let i = 0; i < src.length; i++) { const v = src[i]; if (!isN(v)) { o.push(null); continue; }
  if (e == null) { s += v; c++; if (c === n) { e = s / n; o.push(e); } else o.push(null); } else { e = v * k + e * (1 - k); o.push(e); } } return o; }
function rma(src, n) { const o = src.map(() => null); const f = src.findIndex(isN); if (f < 0) return o; let s = 0;
  for (let i = f; i < src.length; i++) { const k = i - f; if (k < n) { s += src[i]; if (k === n - 1) o[i] = s / n; } else o[i] = (o[i - 1] * (n - 1) + src[i]) / n; } return o; }
function wma(src, n) { const o = [], d = n * (n + 1) / 2; for (let i = 0; i < src.length; i++) { if (i < n - 1) { o.push(null); continue; } let s = 0, ok = true;
  for (let j = 0; j < n; j++) { const v = src[i - n + 1 + j]; if (!isN(v)) { ok = false; break; } s += v * (j + 1); } o.push(ok ? s / d : null); } return o; }
function hma(src, n) { const h = Math.max(1, Math.floor(n / 2)), r = Math.max(1, Math.round(Math.sqrt(n))); const a = wma(src, h), b = wma(src, n); return wma(map((x, y) => 2 * x - y, a, b), r); }
function dema(src, n) { const e = ema(src, n); return map((a, b) => 2 * a - b, e, ema(e, n)); }
function tema(src, n) { const e1 = ema(src, n), e2 = ema(e1, n), e3 = ema(e2, n); return map((a, b, c) => 3 * a - 3 * b + c, e1, e2, e3); }
function vwma(src, n) { const pv = map((p, v) => p * v, src, S.volume); return map((a, b) => b ? a / b : null, sma(pv, n), sma(S.volume, n)); }
function stdev(src, n, m) { m = m || sma(src, n); return src.map((_, i) => { if (!isN(m[i]) || i < n - 1) return null; let s = 0; for (let j = i - n + 1; j <= i; j++) { if (!isN(src[j])) return null; s += (src[j] - m[i]) ** 2; } return Math.sqrt(s / n); }); }
function highest(src, n) { return src.map((_, i) => { if (i < n - 1) return null; let h = -Infinity; for (let j = i - n + 1; j <= i; j++) { if (!isN(src[j])) return null; h = Math.max(h, src[j]); } return h; }); }
function lowest(src, n) { return src.map((_, i) => { if (i < n - 1) return null; let l = Infinity; for (let j = i - n + 1; j <= i; j++) { if (!isN(src[j])) return null; l = Math.min(l, src[j]); } return l; }); }
function sum(src, n) { const m = sma(src, n); return m.map(v => v == null ? null : v * n); }
function cum(src) { let s = 0; return src.map(v => { s += nz(v); return s; }); }
function change(src, k) { k = k || 1; return src.map((v, i) => i >= k && isN(v) && isN(src[i - k]) ? v - src[i - k] : null); }
function roc(src, k) { return src.map((v, i) => i >= k && isN(v) && src[i - k] ? (v / src[i - k] - 1) * 100 : null); }
function trArr() { return bars.map((b, i) => i === 0 ? b.high - b.low : Math.max(b.high - b.low, Math.abs(b.high - bars[i - 1].close), Math.abs(b.low - bars[i - 1].close))); }
function atr(n) { return rma(trArr(), n); }
function rsi(src, n) { const g = [], l = []; for (let i = 0; i < src.length; i++) { if (i === 0 || !isN(src[i]) || !isN(src[i - 1])) { g.push(null); l.push(null); continue; }
  const d = src[i] - src[i - 1]; g.push(d > 0 ? d : 0); l.push(d < 0 ? -d : 0); }
  const ag = rma(g, n), al = rma(l, n); return ag.map((v, i) => v == null ? null : al[i] === 0 ? 100 : 100 - 100 / (1 + v / al[i])); }
function vwap() { let pv = 0, v = 0, day = null; return bars.map(b => { const d = Math.floor(b.time / 86400); if (d !== day) { day = d; pv = 0; v = 0; }
  const tp = (b.high + b.low + b.close) / 3; pv += tp * (b.volume || 0); v += b.volume || 0; return v ? pv / v : tp; }); }
function stoch(src, n) { const h = highest(src, n), l = lowest(src, n); return src.map((v, i) => h[i] == null ? null : h[i] === l[i] ? 50 : 100 * (v - l[i]) / (h[i] - l[i])); }
function crossover(a, b) { const A = Array.isArray(a) ? a : bars.map(() => a), B = Array.isArray(b) ? b : bars.map(() => b);
  return bars.map((_, i) => i > 0 && isN(A[i]) && isN(B[i]) && isN(A[i - 1]) && isN(B[i - 1]) && A[i] > B[i] && A[i - 1] <= B[i - 1]); }
function crossunder(a, b) { const A = Array.isArray(a) ? a : bars.map(() => a), B = Array.isArray(b) ? b : bars.map(() => b);
  return bars.map((_, i) => i > 0 && isN(A[i]) && isN(B[i]) && isN(A[i - 1]) && isN(B[i - 1]) && A[i] < B[i] && A[i - 1] >= B[i - 1]); }
function shift(src, k) { return src.map((_, i) => i - k >= 0 ? src[i - k] : null); }
function adx(n) { const pdm = [0], ndm = [0], t = trArr();
  for (let i = 1; i < bars.length; i++) { const up = bars[i].high - bars[i - 1].high, dn = bars[i - 1].low - bars[i].low; pdm.push(up > dn && up > 0 ? up : 0); ndm.push(dn > up && dn > 0 ? dn : 0); }
  const a = rma(t.map((v, i) => i ? v : null), n), p = rma(pdm.map((v, i) => i ? v : null), n), m = rma(ndm.map((v, i) => i ? v : null), n);
  const pi = a.map((v, i) => v ? 100 * p[i] / v : null), mi = a.map((v, i) => v ? 100 * m[i] / v : null);
  const dx = pi.map((v, i) => v == null ? null : (v + mi[i] === 0 ? 0 : 100 * Math.abs(v - mi[i]) / (v + mi[i])));
  return { pi: pi, mi: mi, adx: rma(dx, n) }; }
function linreg(src, n) { const len = src.length; const o = src.map(() => null); if (len < n) return { mid: o, up: o, dn: o, slope: 0 };
  let sx = 0, sy = 0, sxy = 0, sxx = 0; for (let j = 0; j < n; j++) { const y = src[len - n + j]; sx += j; sy += y; sxy += j * y; sxx += j * j; }
  const b = (n * sxy - sx * sy) / (n * sxx - sx * sx), a = (sy - b * sx) / n; let r = 0; for (let j = 0; j < n; j++) { const e = src[len - n + j] - (a + b * j); r += e * e; } const sd = Math.sqrt(r / n);
  const mid = o.slice(), up = o.slice(), dn = o.slice(); for (let j = 0; j < n; j++) { mid[len - n + j] = a + b * j; up[len - n + j] = a + b * j + 2 * sd; dn[len - n + j] = a + b * j - 2 * sd; }
  return { mid: mid, up: up, dn: dn, slope: b }; }
function pivots(lenL, lenR) { // swings: devuelve arrays de altos/bajos pivote (valor en la barra del pivote)
  const ph = bars.map(() => null), pl = bars.map(() => null);
  for (let i = lenL; i < bars.length - lenR; i++) { let h = true, l = true;
    for (let j = 1; j <= lenL; j++) { if (bars[i - j].high >= bars[i].high) h = false; if (bars[i - j].low <= bars[i].low) l = false; }
    for (let j = 1; j <= lenR; j++) { if (bars[i + j].high > bars[i].high) h = false; if (bars[i + j].low < bars[i].low) l = false; }
    if (h) ph[i] = bars[i].high; if (l) pl[i] = bars[i].low; } return { ph: ph, pl: pl }; }
`;
