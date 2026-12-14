// Indicadores integrados. Cada uno devuelve {plots, hlines, markers}. Los parámetros P llegan desde la app.
export const BUILTINS_JS = String.raw`
const IND = {};
const L = (data, color, width, o) => Object.assign({ type: 'line', data: data, color: color, width: width || 1.5 }, o || {});
const NL = (data, color, width, o) => L(data, color, width, Object.assign({ last: false }, o || {}));
const ov = (k, f) => { IND[k] = { pane: false, run: f }; };
const os = (k, f) => { IND[k] = { pane: true, run: f }; };
const hlc = () => map((h, l, c) => (h + l + c) / 3, S.high, S.low, S.close);

ov('vol', P => ({ plots: [{ type: 'hist', scaleId: 'vol', data: S.volume, colors: bars.map(b => b.close >= b.open ? 'rgba(34,171,148,.45)' : 'rgba(242,54,69,.45)'), priceFormat: { type: 'volume' }, last: false }] }));
const MA = { sma: sma, ema: ema, wma: wma, hma: hma, dema: dema, tema: tema, vwma: vwma };
Object.keys(MA).forEach(k => ov(k, P => ({ plots: [L(MA[k](S.close, P.n), P.color, 1.5)] })));
ov('bb', P => { const m = sma(S.close, P.n), sd = stdev(S.close, P.n, m);
  return { plots: [L(m, P.color, 1.2), NL(map((a, d) => a + P.m * d, m, sd), '#f23645', 1), NL(map((a, d) => a - P.m * d, m, sd), '#22ab94', 1)] }; });
ov('vwap', P => ({ plots: [L(vwap(), P.color, 2)] }));
ov('st', P => { const a = rma(trArr(), P.n); let dir = 1, up = 0, dn = 0; const v = [], cols = [];
  bars.forEach((b, i) => { if (a[i] == null) { v.push(null); cols.push(null); return; } const hl = (b.high + b.low) / 2; let u = hl - P.m * a[i], d = hl + P.m * a[i];
    if (i > 0 && bars[i - 1].close > up) u = Math.max(u, up); if (i > 0 && bars[i - 1].close < dn) d = Math.min(d, dn);
    if (dir === 1 && b.close < u) dir = -1; else if (dir === -1 && b.close > d) dir = 1; up = u; dn = d; v.push(dir === 1 ? u : d); cols.push(dir === 1 ? UP : DOWN); });
  return { plots: [L(v, UP, 2, { colors: cols })] }; });
ov('ichi', P => { const mid = n => { const h = highest(S.high, n), l = lowest(S.low, n); return map((a, b) => (a + b) / 2, h, l); };
  const t = mid(P.t), k = mid(P.k), b = mid(P.b); const sa = shift(map((x, y) => (x + y) / 2, t, k), P.k), sb = shift(b, P.k);
  return { plots: [L(t, '#2962ff', 1), L(k, '#b71c1c', 1), NL(sa, '#22ab94', 1), NL(sb, '#f23645', 1), NL(shift(S.close, -0), 'rgba(0,0,0,0)', 1, { hidden: true })].slice(0, 4) }; });
ov('don', P => { const h = highest(S.high, P.n), l = lowest(S.low, P.n); return { plots: [L(h, '#2962ff', 1, { last: false }), NL(l, '#2962ff', 1), NL(map((a, b) => (a + b) / 2, h, l), '#ff9800', 1, { style: 2 })] }; });
ov('kc', P => { const m = ema(S.close, P.n), a = atr(P.an); return { plots: [L(m, P.color, 1), NL(map((x, y) => x + P.m * y, m, a), '#2962ff', 1), NL(map((x, y) => x - P.m * y, m, a), '#2962ff', 1)] }; });
ov('env', P => { const m = sma(S.close, P.n); return { plots: [L(m, P.color, 1), NL(m.map(v => v == null ? null : v * (1 + P.pct / 100)), '#2962ff', 1), NL(m.map(v => v == null ? null : v * (1 - P.pct / 100)), '#2962ff', 1)] }; });
ov('psar', P => { const o = [null]; if (bars.length < 2) return { plots: [L(bars.map(() => null), P.color)] };
  let up = bars[1].close >= bars[0].close, af = P.step, ep = up ? bars[0].high : bars[0].low, sar = up ? bars[0].low : bars[0].high;
  for (let i = 1; i < bars.length; i++) { const b = bars[i]; sar = sar + af * (ep - sar);
    if (up) { sar = Math.min(sar, bars[i - 1].low, i > 1 ? bars[i - 2].low : bars[i - 1].low); if (b.low < sar) { up = false; sar = ep; ep = b.low; af = P.step; } else if (b.high > ep) { ep = b.high; af = Math.min(af + P.step, P.max); } }
    else { sar = Math.max(sar, bars[i - 1].high, i > 1 ? bars[i - 2].high : bars[i - 1].high); if (b.high > sar) { up = true; sar = ep; ep = b.high; af = P.step; } else if (b.low < ep) { ep = b.low; af = Math.min(af + P.step, P.max); } }
    o.push(sar); }
  return { plots: [{ type: 'dots', data: o, color: P.color, last: false }] }; });
ov('linreg', P => { const r = linreg(S.close, Math.min(P.n, bars.length)); return { plots: [L(r.mid, P.color, 1.5), NL(r.up, '#2962ff', 1), NL(r.dn, '#2962ff', 1)] }; });
ov('pivots', P => { const days = {}; bars.forEach(b => { const d = Math.floor(b.time / 86400); const o = days[d] || (days[d] = { h: -Infinity, l: Infinity, c: 0 }); o.h = Math.max(o.h, b.high); o.l = Math.min(o.l, b.low); o.c = b.close; });
  const ks = Object.keys(days).map(Number).sort((a, b) => a - b); const prev = {}; ks.forEach((d, i) => { prev[d] = i ? days[ks[i - 1]] : null; });
  const mk = f => bars.map(b => { const p = prev[Math.floor(b.time / 86400)]; return p ? f((p.h + p.l + p.c) / 3, p) : null; });
  const st = { lineType: 1, last: false, width: 1 };
  return { plots: [L(mk(P => P), '#ffffff', 1, st), L(mk((p, d) => 2 * p - d.l), '#f23645', 1, st), L(mk((p, d) => p + d.h - d.l), '#f23645', 1, st), L(mk((p, d) => 2 * p - d.h), '#22ab94', 1, st), L(mk((p, d) => p - (d.h - d.l)), '#22ab94', 1, st)] }; });
ov('alli', P => ({ plots: [NL(shift(rma(S.hl2, 13), 8), '#2962ff', 1.5), NL(shift(rma(S.hl2, 8), 5), '#f23645', 1.5), NL(shift(rma(S.hl2, 5), 3), '#22ab94', 1.5)] }));
ov('fractals', P => { const p = pivots(2, 2); const m = [];
  bars.forEach((b, i) => { if (p.ph[i] != null) m.push({ i: i, pos: 'aboveBar', shape: 'arrowDown', color: '#f23645' }); if (p.pl[i] != null) m.push({ i: i, pos: 'belowBar', shape: 'arrowUp', color: '#22ab94' }); });
  return { plots: [], markers: m }; });
ov('swings', P => { const p = pivots(P.n, P.n); const m = [];
  bars.forEach((b, i) => { if (p.ph[i] != null) m.push({ i: i, pos: 'aboveBar', shape: 'square', color: '#ff9800', text: 'H' }); if (p.pl[i] != null) m.push({ i: i, pos: 'belowBar', shape: 'square', color: '#2962ff', text: 'L' }); });
  return { plots: [], markers: m }; });
ov('bos', P => { const p = pivots(P.n, P.n); const m = []; let hi = null, lo = null, hiI = -1, loI = -1;
  bars.forEach((b, i) => { const j = i - P.n; if (j >= 0) { if (p.ph[j] != null) { hi = p.ph[j]; hiI = j; } if (p.pl[j] != null) { lo = p.pl[j]; loI = j; } }
    if (hi != null && b.close > hi && hiI >= 0) { m.push({ i: i, pos: 'belowBar', shape: 'arrowUp', color: '#22ab94', text: 'BOS' }); hi = null; }
    if (lo != null && b.close < lo && loI >= 0) { m.push({ i: i, pos: 'aboveBar', shape: 'arrowDown', color: '#f23645', text: 'BOS' }); lo = null; } });
  return { plots: [], markers: m }; });
ov('fvg', P => { const m = []; for (let i = 2; i < bars.length; i++) { const a = bars[i - 2], c = bars[i];
  if (c.low > a.high && (c.low - a.high) / c.close * 100 >= P.min) m.push({ i: i - 1, pos: 'belowBar', shape: 'circle', color: '#22ab94', text: 'FVG' });
  if (c.high < a.low && (a.low - c.high) / c.close * 100 >= P.min) m.push({ i: i - 1, pos: 'aboveBar', shape: 'circle', color: '#f23645', text: 'FVG' }); }
  return { plots: [], markers: m }; });
ov('pd', P => { const h = highest(S.high, P.n), l = lowest(S.low, P.n); const eq = map((a, b) => (a + b) / 2, h, l);
  return { plots: [NL(h, '#f23645', 1, { style: 2 }), L(eq, '#ff9800', 1), NL(l, '#22ab94', 1, { style: 2 })] }; });

// ---------- osciladores ----------
os('rsi', P => ({ plots: [L(rsi(S.close, P.n), P.color)], hlines: [70, 30] }));
os('macd', P => { const f = ema(S.close, P.f), s = ema(S.close, P.s), m = map((a, b) => a - b, f, s), sg = ema(m, P.sg); const h = map((a, b) => a - b, m, sg);
  return { plots: [{ type: 'hist', data: h, colors: h.map(v => v == null ? null : v >= 0 ? 'rgba(34,171,148,.7)' : 'rgba(242,54,69,.7)'), last: false }, L(m, '#2962ff'), L(sg, '#ff6d00')] }; });
os('stoch', P => { const hh = highest(S.high, P.k), ll = lowest(S.low, P.k); const r = bars.map((b, i) => hh[i] == null ? null : hh[i] === ll[i] ? 50 : 100 * (b.close - ll[i]) / (hh[i] - ll[i])); const K = sma(r, P.sm);
  return { plots: [L(K, '#2962ff'), L(sma(K, P.d), '#ff6d00')], hlines: [80, 20] }; });
os('stochrsi', P => { const r = rsi(S.close, P.n), s = stoch(r, P.n), K = sma(s, P.k); return { plots: [L(K, '#2962ff'), L(sma(K, P.d), '#ff6d00')], hlines: [80, 20] }; });
os('kdj', P => { const hh = highest(S.high, P.n), ll = lowest(S.low, P.n); const rsv = bars.map((b, i) => hh[i] == null ? null : hh[i] === ll[i] ? 50 : 100 * (b.close - ll[i]) / (hh[i] - ll[i]));
  const K = ema(rsv.map(v => v), 5), D = ema(K, 5); return { plots: [L(K, '#2962ff'), L(D, '#ff6d00'), L(map((k, d) => 3 * k - 2 * d, K, D), '#e040fb')], hlines: [80, 20] }; });
os('atr', P => ({ plots: [L(atr(P.n), P.color)] }));
os('obv', P => { let o = 0; return { plots: [L(bars.map((b, i) => { if (i) o += b.close > bars[i - 1].close ? b.volume : b.close < bars[i - 1].close ? -b.volume : 0; return o; }), P.color, 1.5, { priceFormat: { type: 'volume' } })] }; });
os('pvt', P => { let o = 0; return { plots: [L(bars.map((b, i) => { if (i && bars[i - 1].close) o += (b.volume || 0) * (b.close - bars[i - 1].close) / bars[i - 1].close; return o; }), P.color, 1.5, { priceFormat: { type: 'volume' } })] }; });
os('adx', P => { const c = adx(P.n); return { plots: [L(c.adx, '#f23645'), NL(c.pi, '#22ab94', 1), NL(c.mi, '#ff9800', 1)], hlines: [25] }; });
os('cci', P => { const tp = hlc(), m = sma(tp, P.n); const o = tp.map((v, i) => { if (m[i] == null) return null; let d = 0; for (let j = i - P.n + 1; j <= i; j++) d += Math.abs(tp[j] - m[i]); d /= P.n; return d === 0 ? 0 : (v - m[i]) / (0.015 * d); }); return { plots: [L(o, P.color)], hlines: [100, -100] }; });
os('wr', P => { const h = highest(S.high, P.n), l = lowest(S.low, P.n); return { plots: [L(S.close.map((c, i) => h[i] == null ? null : h[i] === l[i] ? -50 : -100 * (h[i] - c) / (h[i] - l[i])), P.color)], hlines: [-20, -80] }; });
os('mfi', P => { const tp = hlc(); const o = bars.map((_, i) => { if (i < P.n) return null; let p = 0, q = 0; for (let j = i - P.n + 1; j <= i; j++) { const f = tp[j] * (bars[j].volume || 0); if (tp[j] > tp[j - 1]) p += f; else if (tp[j] < tp[j - 1]) q += f; } return q === 0 ? 100 : 100 - 100 / (1 + p / q); }); return { plots: [L(o, P.color)], hlines: [80, 20] }; });
os('roc', P => ({ plots: [L(roc(S.close, P.n), P.color)], hlines: [0] }));
os('mom', P => ({ plots: [L(change(S.close, P.n), P.color)], hlines: [0] }));
os('trix', P => { const t = ema(ema(ema(S.close, P.n), P.n), P.n); return { plots: [L(t.map((v, i) => i && v != null && t[i - 1] ? (v / t[i - 1] - 1) * 100 : null), P.color)], hlines: [0] }; });
os('ao', P => { const a = map((x, y) => x - y, sma(S.hl2, 5), sma(S.hl2, 34)); return { plots: [{ type: 'hist', data: a, colors: a.map((v, i) => v == null ? null : i && a[i - 1] != null && v >= a[i - 1] ? 'rgba(34,171,148,.8)' : 'rgba(242,54,69,.8)'), last: false }], hlines: [0] }; });
os('aroon', P => { const n = P.n; const f = (isHigh) => bars.map((_, i) => { if (i < n) return null; let bi = i - n, bv = isHigh ? bars[bi].high : bars[bi].low; for (let j = i - n; j <= i; j++) { const v = isHigh ? bars[j].high : bars[j].low; if (isHigh ? v >= bv : v <= bv) { bv = v; bi = j; } } return 100 * (n - (i - bi)) / n; });
  return { plots: [L(f(true), '#22ab94'), L(f(false), '#f23645')], hlines: [50] }; });
const mfm = () => bars.map(b => b.high === b.low ? 0 : ((b.close - b.low) - (b.high - b.close)) / (b.high - b.low) * (b.volume || 0));
os('cmf', P => ({ plots: [L(map((a, b) => b ? a / b : 0, sum(mfm(), P.n), sum(S.volume, P.n)), P.color)], hlines: [0] }));
os('adl', P => ({ plots: [L(cum(mfm()), P.color, 1.5, { priceFormat: { type: 'volume' } })] }));
os('force', P => ({ plots: [L(ema(map((d, v) => d * v, change(S.close, 1), S.volume), P.n), P.color)], hlines: [0] }));
os('uo', P => { const pc = ref(S.close, 1); const bp = map((c, l, p) => c - Math.min(l, p), S.close, S.low, pc), trr = map((h, l, p) => Math.max(h, p) - Math.min(l, p), S.high, S.low, pc);
  const av = n => map((a, b) => b ? a / b : 0, sum(bp, n), sum(trr, n)); return { plots: [L(map((a, b, c) => 100 * (4 * a + 2 * b + c) / 7, av(7), av(14), av(28)), P.color)], hlines: [70, 30] }; });
os('vortex', P => { const vmp = bars.map((b, i) => i ? Math.abs(b.high - bars[i - 1].low) : null), vmm = bars.map((b, i) => i ? Math.abs(b.low - bars[i - 1].high) : null), t = sum(trArr().map((v, i) => i ? v : null), P.n);
  return { plots: [L(map((a, b) => a / b, sum(vmp, P.n), t), '#22ab94'), L(map((a, b) => a / b, sum(vmm, P.n), t), '#f23645')], hlines: [1] }; });
os('chop', P => { const s = sum(trArr(), P.n), h = highest(S.high, P.n), l = lowest(S.low, P.n); return { plots: [L(map((a, hh, ll) => hh === ll ? null : 100 * Math.log10(a / (hh - ll)) / Math.log10(P.n), s, h, l), P.color)], hlines: [61.8, 38.2] }; });
os('dpo', P => { const m = sma(S.close, P.n), k = Math.floor(P.n / 2) + 1; return { plots: [L(S.close.map((c, i) => m[i] == null || i - k < 0 ? null : S.close[i - k] - m[i], 0), P.color)], hlines: [0] }; });
os('bbp', P => { const m = sma(S.close, P.n), sd = stdev(S.close, P.n, m); return { plots: [L(map((c, a, d) => d === 0 ? 0.5 : (c - (a - P.m * d)) / (2 * P.m * d), S.close, m, sd), P.color)], hlines: [1, 0] }; });
os('bbw', P => { const m = sma(S.close, P.n), sd = stdev(S.close, P.n, m); return { plots: [L(map((a, d) => 2 * P.m * d / a * 100, m, sd), P.color)] }; });
os('stdev', P => ({ plots: [L(stdev(S.close, P.n), P.color)] }));
os('zscore', P => { const m = sma(S.close, P.n), sd = stdev(S.close, P.n, m); return { plots: [L(map((c, a, d) => d === 0 ? 0 : (c - a) / d, S.close, m, sd), P.color)], hlines: [2, 0, -2] }; });
os('rvol', P => { const m = sma(S.volume, P.n); return { plots: [{ type: 'hist', data: S.volume.map((v, i) => m[i] ? v / m[i] : null), colors: bars.map((b, i) => m[i] && b.volume / m[i] >= 2 ? 'rgba(255,152,0,.9)' : 'rgba(120,123,134,.6)'), last: false }], hlines: [1, 2] }; });
os('ppo', P => { const f = ema(S.close, P.f), s = ema(S.close, P.s), p = map((a, b) => (a - b) / b * 100, f, s); return { plots: [L(p, '#2962ff'), L(ema(p, P.sg), '#ff6d00')], hlines: [0] }; });
os('sqz', P => { const m = sma(S.close, P.n), sd = stdev(S.close, P.n, m), a = atr(P.n), k = ema(S.close, P.n);
  const on = bars.map((_, i) => m[i] != null && a[i] != null && sd[i] != null ? (m[i] - 2 * sd[i] > k[i] - 1.5 * a[i] && m[i] + 2 * sd[i] < k[i] + 1.5 * a[i]) : null);
  const hh = highest(S.high, P.n), ll = lowest(S.low, P.n), mid = map((x, y, z) => ((x + y) / 2 + z) / 2, hh, ll, m); const val = map((c, md) => c - md, S.close, mid); const lr = val.map((_, i) => { if (i < P.n || val[i] == null) return null; let sx = 0, sy = 0, sxy = 0, sxx = 0, ok = true;
    for (let j = 0; j < P.n; j++) { const y = val[i - P.n + 1 + j]; if (y == null) { ok = false; break; } sx += j; sy += y; sxy += j * y; sxx += j * j; } if (!ok) return null; const b = (P.n * sxy - sx * sy) / (P.n * sxx - sx * sx), a0 = (sy - b * sx) / P.n; return a0 + b * (P.n - 1); });
  return { plots: [{ type: 'hist', data: lr, colors: lr.map((v, i) => v == null ? null : v >= 0 ? (i && lr[i - 1] != null && v >= lr[i - 1] ? '#22ab94' : '#0d6e5f') : (i && lr[i - 1] != null && v <= lr[i - 1] ? '#f23645' : '#8b1a22')), last: false },
    { type: 'dots', data: on.map(v => v == null ? null : 0), color: '#787b86', last: false, colors: on.map(v => v ? '#f23645' : '#22ab94') }], hlines: [0] }; });
`;
