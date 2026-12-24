// Cálculos puros (sin interfaz): ATR, RSI de Wilder, pivotes y estructura de mercado. Todo es causal (sin datos futuros).
export type Bar = number[]; // [tiempoUTC, open, high, low, close, volumen]

export function atrSeries(b: Bar[], n: number): number[] {
  const out = new Array(b.length).fill(NaN); let a = 0;
  for (let i = 0; i < b.length; i++) {
    const tr = i === 0 ? b[i][2] - b[i][3] : Math.max(b[i][2] - b[i][3], Math.abs(b[i][2] - b[i - 1][4]), Math.abs(b[i][3] - b[i - 1][4]));
    if (i < n) { a += tr; if (i === n - 1) { a /= n; out[i] = a; } } else { a = (a * (n - 1) + tr) / n; out[i] = a; }
  }
  return out;
}

export function rsiSeries(b: Bar[], n: number): number[] {
  const out = new Array(b.length).fill(NaN); if (b.length <= n) return out;
  let g = 0, l = 0;
  for (let i = 1; i <= n; i++) { const d = b[i][4] - b[i - 1][4]; if (d > 0) g += d; else l -= d; }
  g /= n; l /= n;
  const val = () => (g === 0 && l === 0 ? 50 : l === 0 ? 100 : 100 - 100 / (1 + g / l));
  out[n] = val();
  for (let i = n + 1; i < b.length; i++) { const d = b[i][4] - b[i - 1][4]; g = (g * (n - 1) + (d > 0 ? d : 0)) / n; l = (l * (n - 1) + (d < 0 ? -d : 0)) / n; out[i] = val(); }
  return out;
}

export type Pivot = { idx: number; p: number; type: 'H' | 'L'; conf: number };
// Swing high: máximo estrictamente superior a los L anteriores y R posteriores. Confirmado al cerrar la vela idx+R.
export function pivots(b: Bar[], L: number, R: number): Pivot[] {
  const out: Pivot[] = [];
  for (let k = L; k < b.length - R; k++) {
    let h = true, l = true;
    for (let j = 1; j <= L && (h || l); j++) { if (!(b[k][2] > b[k - j][2])) h = false; if (!(b[k][3] < b[k - j][3])) l = false; }
    for (let j = 1; j <= R && (h || l); j++) { if (!(b[k][2] > b[k + j][2])) h = false; if (!(b[k][3] < b[k + j][3])) l = false; }
    if (h) out.push({ idx: k, p: b[k][2], type: 'H', conf: k + R });
    if (l) out.push({ idx: k, p: b[k][3], type: 'L', conf: k + R });
  }
  return out.sort((x, y) => x.conf - y.conf || x.idx - y.idx);
}

export type Label = { idx: number; p: number; t: 'HH' | 'HL' | 'LH' | 'LL'; conf: number };
export type StructEvent = { i: number; type: 'BOS' | 'CHoCH'; dir: 1 | -1; level: number; pivIdx: number };
export type Structure = { labels: Label[]; events: StructEvent[]; trend: Int8Array; dir: Int8Array };

// Estructura: HH/HL/LH/LL, tendencia por secuencia de pivotes y BOS/CHoCH confirmados por CIERRE de vela.
export function scanStructure(b: Bar[], piv: Pivot[]): Structure {
  const n = b.length, labels: Label[] = [], events: StructEvent[] = [], trend = new Int8Array(n), dir = new Int8Array(n);
  let pi = 0, lastH: (Pivot & { broken?: boolean }) | null = null, lastL: (Pivot & { broken?: boolean }) | null = null, cH = '', cL = '', cur = 0, brk = 0;
  for (let i = 0; i < n; i++) {
    while (pi < piv.length && piv[pi].conf <= i) {
      const p: any = { ...piv[pi++] };
      if (p.type === 'H') { const t = lastH ? (p.p > lastH.p ? 'HH' : 'LH') : ''; if (t) labels.push({ idx: p.idx, p: p.p, t: t as any, conf: p.conf }); cH = t; lastH = p; }
      else { const t = lastL ? (p.p > lastL.p ? 'HL' : 'LL') : ''; if (t) labels.push({ idx: p.idx, p: p.p, t: t as any, conf: p.conf }); cL = t; lastL = p; }
      cur = cH === 'HH' && cL === 'HL' ? 1 : cH === 'LH' && cL === 'LL' ? -1 : 0;
    }
    const c = b[i][4];
    if (lastH && !lastH.broken && c > lastH.p) { lastH.broken = true; const nd = 1; const ev: StructEvent = { i, type: (brk === -1 || (brk === 0 && cur === -1)) ? 'CHoCH' : 'BOS', dir: nd, level: lastH.p, pivIdx: lastH.idx }; events.push(ev); brk = nd; }
    if (lastL && !lastL.broken && c < lastL.p) { lastL.broken = true; const nd = -1; const ev: StructEvent = { i, type: (brk === 1 || (brk === 0 && cur === 1)) ? 'CHoCH' : 'BOS', dir: nd, level: lastL.p, pivIdx: lastL.idx }; events.push(ev); brk = nd; }
    trend[i] = cur; dir[i] = brk;
  }
  return { labels, events, trend, dir };
}

export const bull = (x: Bar) => x[4] > x[1];
export const bear = (x: Bar) => x[4] < x[1];
export function engulfing(b: Bar[], i: number, d: 1 | -1) {
  if (i < 1) return false; const p = b[i - 1], c = b[i];
  return d === 1 ? bear(p) && bull(c) && c[1] <= p[4] && c[4] >= p[1] : bull(p) && bear(c) && c[1] >= p[4] && c[4] <= p[1];
}
export function pinbar(b: Bar[], i: number, d: 1 | -1) {
  const x = b[i], rg = x[2] - x[3]; if (!(rg > 0)) return false;
  const body = Math.abs(x[4] - x[1]), up = x[2] - Math.max(x[1], x[4]), lo = Math.min(x[1], x[4]) - x[3];
  return d === 1 ? lo >= 2 * body && x[4] >= x[3] + (2 / 3) * rg && up <= body : up >= 2 * body && x[4] <= x[3] + rg / 3 && lo <= body;
}
