// Datos auxiliares calculados en código (deterministas) para el modo estrategia.
// Las velas llegan como [tiempoUTC, open, high, low, close, volumen].
type Bar = number[];

const iso = (t: number) => new Date(t * 1000).toISOString().slice(5, 16).replace('T', ' ');
const DAY = 86400;

function atrAbs(b: Bar[], n = 14) {
  let a = 0; const tr = b.map((x, i) => (i === 0 ? x[2] - x[3] : Math.max(x[2] - x[3], Math.abs(x[2] - b[i - 1][4]), Math.abs(x[3] - b[i - 1][4]))));
  if (tr.length <= n) return tr.reduce((s, v) => s + v, 0) / Math.max(1, tr.length);
  for (let i = 0; i < n; i++) a += tr[i]; a /= n; for (let i = n; i < tr.length; i++) a = (a * (n - 1) + tr[i]) / n; return a;
}
const hh = (b: Bar[], to: number, n: number) => { let m = -Infinity; for (let i = Math.max(0, to - n + 1); i <= to; i++) m = Math.max(m, b[i][2]); return m; };
const ll = (b: Bar[], to: number, n: number) => { let m = Infinity; for (let i = Math.max(0, to - n + 1); i <= to; i++) m = Math.min(m, b[i][3]); return m; };

// ---------- agregación a velas superiores ----------
function bucketStart(t: number, target: number) {
  if (target === 604800) return Math.floor((t + 3 * DAY) / 604800) * 604800 - 3 * DAY; // semanas que empiezan en lunes UTC
  if (target === 2592000) { const d = new Date(t * 1000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000; } // mes natural
  return Math.floor(t / target) * target;
}
function bucketEnd(start: number, target: number) {
  if (target === 2592000) { const d = new Date(start * 1000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / 1000; }
  return start + target;
}
export type Agg = { start: number; o: number; h: number; l: number; c: number; v: number; partial: boolean; live: boolean };
export function aggregate(b: Bar[], target: number, tf: number): Agg[] {
  const out: Agg[] = []; let cur: Agg | null = null;
  for (const x of b) {
    const s = bucketStart(x[0], target);
    if (!cur || cur.start !== s) { cur = { start: s, o: x[1], h: x[2], l: x[3], c: x[4], v: x[5], partial: x[0] > s + tf, live: false }; out.push(cur); }
    else { cur.h = Math.max(cur.h, x[2]); cur.l = Math.min(cur.l, x[3]); cur.c = x[4]; cur.v += x[5]; }
  }
  if (out.length) { const last = out[out.length - 1]; last.live = b[b.length - 1][0] + tf < bucketEnd(last.start, target); }
  return out;
}

export function auxBlock(all: Bar[], win: number, decimals: number): string {
  const n = all.length; if (n < 30) return '';
  const f = (v: number) => Number(v).toFixed(decimals);
  const diffs = all.slice(-21).map((x, i, a) => (i ? x[0] - a[i - 1][0] : 0)).slice(1).sort((a, b) => a - b);
  const tf = diffs[Math.floor(diffs.length / 2)] || 3600;
  const base = n - win; const ix = (k: number) => (k >= base ? `#${k - base}` : `(${iso(all[k][0])})`);
  const atr = atrAbs(all, 14);
  const L: string[] = [];
  L.push(`ATR(14) = ${f(atr)} · velas cargadas: ${n} (${iso(all[0][0])} → ${iso(all[n - 1][0])} UTC) · temporalidad ≈ ${tf >= 86400 ? tf / 86400 + 'D' : tf >= 3600 ? tf / 3600 + 'H' : tf / 60 + 'm'}`);

  // ---- Ichimoku (9, 26, 52) ----
  if (n >= 80) {
    const ten = (k: number) => (hh(all, k, 9) + ll(all, k, 9)) / 2, kij = (k: number) => (hh(all, k, 26) + ll(all, k, 26)) / 2;
    const cloud = (k: number) => { const j = k - 26; if (j < 51) return null; const a = (ten(j) + kij(j)) / 2, b = (hh(all, j, 52) + ll(all, j, 52)) / 2; return { a, b, top: Math.max(a, b), bot: Math.min(a, b) }; };
    const c = cloud(n - 1), px = all[n - 1][4];
    if (c) {
      const pos = px > c.top ? 'SOBRE la nube' : px < c.bot ? 'BAJO la nube' : 'DENTRO de la nube';
      L.push(`ICHIMOKU: Tenkan=${f(ten(n - 1))} · Kijun=${f(kij(n - 1))} · Senkou A=${f(c.a)} · Senkou B=${f(c.b)} (nube ${f(c.bot)}–${f(c.top)}) · precio ${f(px)} ${pos}`);
      let cross = '';
      for (let k = n - 1; k > Math.max(80, n - 80); k--) {
        const s1 = Math.sign(ten(k) - kij(k)), s0 = Math.sign(ten(k - 1) - kij(k - 1));
        if (s1 !== 0 && s0 !== 0 && s1 !== s0) {
          const cl = cloud(k); const px2 = all[k][4];
          const side = cl ? (px2 > cl.top ? 'sobre la nube' : px2 < cl.bot ? 'bajo la nube' : 'dentro de la nube') : 'n/d';
          cross = `último cruce Tenkan/Kijun: ${s1 > 0 ? 'AL ALZA' : 'A LA BAJA'} en la vela ${ix(k)} (hace ${n - 1 - k} velas), cierre ${f(px2)} ${side}`; break;
        }
      }
      L.push(`ICHIMOKU cruce: ${cross || 'sin cruce Tenkan/Kijun en las últimas ~80 velas'}`);
    }
  }

  // ---- Sesiones UTC (solo temporalidades intradía ≤ 2H) ----
  if (tf <= 7200) {
    const dayStart = (t: number) => Math.floor(t / DAY) * DAY;
    const last = all[n - 1][0], today = dayStart(last);
    const asia = (d0: number) => { let h = -Infinity, lo = Infinity, kh = -1, kl = -1; for (let k = 0; k < n; k++) { const t = all[k][0]; if (t >= d0 && t < d0 + 7 * 3600) { if (all[k][2] > h) { h = all[k][2]; kh = k; } if (all[k][3] < lo) { lo = all[k][3]; kl = k; } } } return h > -Infinity ? { h, lo, kh, kl } : null; };
    const hour = new Date(last * 1000).getUTCHours();
    const kz = hour >= 7 && hour < 10 ? 'Londres (07-10 UTC)' : hour >= 12 && hour < 15 ? 'Nueva York (12-15 UTC)' : 'fuera de killzone';
    L.push(`SESIÓN ahora: ${iso(last)} UTC · ${kz} · rango asiático = 00:00-07:00 UTC`);
    for (const [name, d0] of [['hoy', today], ['ayer', today - DAY]] as [string, number][]) {
      const a = asia(d0); if (!a) continue;
      let sw = '';
      if (name === 'hoy' ? hour >= 7 : true) {
        let upK = -1, dnK = -1;
        for (let k = 0; k < n; k++) { const t = all[k][0]; if (t >= d0 + 7 * 3600 && t < d0 + DAY) { if (upK < 0 && all[k][2] > a.h) upK = k; if (dnK < 0 && all[k][3] < a.lo) dnK = k; } }
        const closeBack = (k: number, up: boolean) => { for (let j = k; j < Math.min(n, k + 8); j++) if (up ? all[j][4] < a.h : all[j][4] > a.lo) return j; return -1; };
        const parts: string[] = [];
        if (upK >= 0) { const j = closeBack(upK, true); parts.push(`barrió Asian High en ${ix(upK)}${j >= 0 ? `, cierre de vuelta dentro del rango en ${ix(j)}` : ', sin cierre de vuelta aún'}`); }
        if (dnK >= 0) { const j = closeBack(dnK, false); parts.push(`barrió Asian Low en ${ix(dnK)}${j >= 0 ? `, cierre de vuelta dentro del rango en ${ix(j)}` : ', sin cierre de vuelta aún'}`); }
        sw = parts.length ? ' · ' + parts.join(' · ') : ' · sin barrido tras las 07:00';
      }
      L.push(`Rango asiático ${name}: Asian High=${f(a.h)} ${ix(a.kh)} · Asian Low=${f(a.lo)} ${ix(a.kl)}${sw}`);
    }
  }

  // ---- Perfil de volumen del día anterior (POC / VAH / VAL) ----
  if (tf <= 14400) {
    const last = all[n - 1][0], today = Math.floor(last / DAY) * DAY;
    for (const [name, d0] of [['ayer', today - DAY]] as [string, number][]) {
      const day = all.filter(x => x[0] >= d0 && x[0] < d0 + DAY);
      if (day.length >= Math.max(4, (DAY / tf) * 0.5)) {
        const hi = Math.max(...day.map(x => x[2])), lo = Math.min(...day.map(x => x[3])); const bins = 60, step = (hi - lo) / bins || 1e-9; const vol = new Array(bins).fill(0);
        for (const x of day) { const a = Math.max(0, Math.floor((x[3] - lo) / step)), b = Math.min(bins - 1, Math.floor((x[2] - lo) / step)); const w = x[5] / (b - a + 1); for (let i = a; i <= b; i++) vol[i] += w; }
        let poc = 0; vol.forEach((v, i) => { if (v > vol[poc]) poc = i; });
        const total = vol.reduce((s, v) => s + v, 0); let acc = vol[poc], u = poc, d = poc;
        while (acc < total * 0.7 && (u < bins - 1 || d > 0)) { const up = u < bins - 1 ? vol[u + 1] : -1, dn = d > 0 ? vol[d - 1] : -1; if (up >= dn) { u++; acc += vol[u]; } else { d--; acc += vol[d]; } }
        L.push(`PERFIL DE VOLUMEN ${name} (día UTC completo, ${day.length} velas): POC=${f(lo + (poc + 0.5) * step)} · VAH=${f(lo + (u + 1) * step)} · VAL=${f(lo + d * step)} · máx día=${f(hi)} · mín día=${f(lo)} · cierre=${f(day[day.length - 1][4])}`);
      } else L.push('PERFIL DE VOLUMEN ayer: datos insuficientes del día anterior (carga más historial o usa una temporalidad mayor).');
    }
  }

  // ---- Velas de temporalidades superiores ----
  const HT: [string, number, number][] = [['4H', 14400, 8], ['1D', 86400, 10], ['1W', 604800, 6], ['1M', 2592000, 4]];
  for (const [name, target, cnt] of HT) {
    if (tf >= target) continue;
    const ag = aggregate(all, target, tf); if (ag.length < 2) continue;
    const rows = ag.slice(-cnt).map(a => `${a.start ? iso(a.start) : ''} O${f(a.o)} H${f(a.h)} L${f(a.l)} C${f(a.c)}${a.live ? ' (en curso)' : ''}${a.partial ? ' (parcial)' : ''}`);
    L.push(`VELAS ${name} (UTC, de antigua a reciente): ${rows.join(' | ')}`);
  }

  // ---- Máximos y mínimos de referencia (mes, semana y día; actual y anterior) ----
  const refs: string[] = [];
  for (const [name, target] of [['MENSUAL', 2592000], ['SEMANAL', 604800], ['DIARIO', 86400]] as [string, number][]) {
    if (tf >= target) continue;
    const ag = aggregate(all, target, tf); if (!ag.length) continue;
    const cu = ag[ag.length - 1], pv = ag.length > 1 ? ag[ag.length - 2] : null;
    refs.push(`${name}: actual Máx=${f(cu.h)} Mín=${f(cu.l)}${cu.partial ? ' (parcial: el historial cargado no cubre todo el periodo)' : ''}${cu.live ? ' (en curso)' : ''}${pv ? ` · anterior Máx=${f(pv.h)} Mín=${f(pv.l)}${pv.partial ? ' (parcial)' : ''}` : ''}`);
  }
  if (refs.length) L.push('MÁXIMOS/MÍNIMOS DE REFERENCIA: ' + refs.join(' | '));

  // ---- CRT sobre velas de 4H ----
  if (tf < 14400) {
    const ag = aggregate(all, 14400, tf).filter(a => !a.partial || true); const closed = ag.filter(a => !a.live);
    const report = (c1: Agg, c2: Agg, tag: string) => {
      const swH = c2.h > c1.h, swL = c2.l < c1.l; let r = `${tag}: vela1 ${iso(c1.start)} CRT High=${f(c1.h)} CRT Low=${f(c1.l)} · vela2 ${iso(c2.start)} H=${f(c2.h)} L=${f(c2.l)} C=${f(c2.c)} → `;
      if (swH && c2.c < c1.h && c2.c > c1.l) r += 'BARRIDO del CRT High con cierre dentro del rango (sesgo CORTO, objetivo CRT Low)';
      else if (swL && c2.c > c1.l && c2.c < c1.h) r += 'BARRIDO del CRT Low con cierre dentro del rango (sesgo LARGO, objetivo CRT High)';
      else if (swH || swL) r += 'barrió pero NO cerró dentro del rango (sin señal CRT)'; else r += 'no barrió ningún lado';
      return r;
    };
    if (closed.length >= 2) L.push('CRT ' + report(closed[closed.length - 2], closed[closed.length - 1], 'últimas 2 velas 4H cerradas'));
    const live = ag[ag.length - 1]; if (live && live.live && closed.length) L.push('CRT ' + report(closed[closed.length - 1], live, 'vela 4H en curso vs la última cerrada'));
  }

  // ---- FVG (hueco de 3 velas) en la ventana ----
  const fv: string[] = [];
  for (let k = Math.max(base + 2, 2); k < n; k++) {
    const a = all[k - 2], m = all[k - 1], c = all[k];
    const bull = c[3] > a[2], bear = c[2] < a[3]; if (!bull && !bear) continue;
    const lo = bull ? a[2] : c[2], hi = bull ? c[3] : a[3]; if (hi - lo < atr * 0.1) continue;
    let st = 'sin tocar'; for (let j = k + 1; j < n; j++) { if (bull ? all[j][3] <= lo : all[j][2] >= hi) { st = 'rellenado'; break; } if (bull ? all[j][3] < hi : all[j][2] > lo) st = 'tocado'; }
    const body = Math.abs(m[4] - m[1]) / atr; fv.push(`${bull ? 'alcista' : 'bajista'} ${ix(k - 1)} rango ${f(lo)}–${f(hi)} punto medio ${f((lo + hi) / 2)} · vela central ${body.toFixed(1)} ATR · ${st}`);
  }
  L.push('FVG recientes (más recientes al final): ' + (fv.slice(-6).join(' || ') || 'ninguno relevante'));

  // ---- Velas de desplazamiento (cuerpo ≥ 0.8 ATR) ----
  const dsp: string[] = [];
  for (let k = Math.max(base, 1); k < n; k++) { const b = Math.abs(all[k][4] - all[k][1]) / atr; if (b >= 0.8) dsp.push(`${ix(k)} ${all[k][4] >= all[k][1] ? '↑' : '↓'} ${b.toFixed(1)} ATR`); }
  L.push('Velas de desplazamiento (cuerpo ≥0.8 ATR): ' + (dsp.slice(-8).join(' · ') || 'ninguna'));

  // ---- ZigZag con cuerpos de vela (umbral 1.5 ATR) ----
  const thr = atr * 1.5; const zz: { k: number; p: number; t: 'H' | 'L' }[] = [];
  let dir = 0, extK = 0, extP = Math.max(all[0][1], all[0][4]);
  for (let k = 1; k < n; k++) {
    const top = Math.max(all[k][1], all[k][4]), bot = Math.min(all[k][1], all[k][4]);
    if (dir >= 0) { if (top >= extP) { extP = top; extK = k; dir = 1; } else if (extP - bot >= thr) { zz.push({ k: extK, p: extP, t: 'H' }); dir = -1; extP = bot; extK = k; } }
    else if (dir < 0) { if (bot <= extP) { extP = bot; extK = k; } else if (top - extP >= thr) { zz.push({ k: extK, p: extP, t: 'L' }); dir = 1; extP = top; extK = k; } }
  }
  zz.push({ k: extK, p: extP, t: dir >= 0 ? 'H' : 'L' });
  L.push('ZIGZAG (cuerpos de vela, giro ≥1.5 ATR; el último es provisional): ' + zz.slice(-12).map(z => `${z.t}${ix(z.k)}=${f(z.p)}`).join(' → '));

  // ---- Máximos y mínimos iguales (EQH / EQL) ----
  const tol = atr * 0.2, eh: string[] = [], el: string[] = [];
  const ph: number[] = [], pl: number[] = [];
  for (let k = Math.max(base, 2); k < n - 2; k++) {
    if (all[k][2] > all[k - 1][2] && all[k][2] > all[k - 2][2] && all[k][2] >= all[k + 1][2] && all[k][2] >= all[k + 2][2]) ph.push(k);
    if (all[k][3] < all[k - 1][3] && all[k][3] < all[k - 2][3] && all[k][3] <= all[k + 1][3] && all[k][3] <= all[k + 2][3]) pl.push(k);
  }
  for (let i = 0; i < ph.length; i++) for (let j = i + 1; j < ph.length; j++) if (Math.abs(all[ph[i]][2] - all[ph[j]][2]) <= tol && ph[j] - ph[i] >= 3) eh.push(`EQH ${ix(ph[i])}&${ix(ph[j])} ≈${f(Math.max(all[ph[i]][2], all[ph[j]][2]))}`);
  for (let i = 0; i < pl.length; i++) for (let j = i + 1; j < pl.length; j++) if (Math.abs(all[pl[i]][3] - all[pl[j]][3]) <= tol && pl[j] - pl[i] >= 3) el.push(`EQL ${ix(pl[i])}&${ix(pl[j])} ≈${f(Math.min(all[pl[i]][3], all[pl[j]][3]))}`);
  L.push('Liquidez (máximos/mínimos iguales, tolerancia 0.2 ATR): ' + ([...eh.slice(-3), ...el.slice(-3)].join(' · ') || 'ninguna clara'));

  return 'DATOS CALCULADOS POR LA APP (exactos; úsalos en lugar de estimarlos a ojo):\n' + L.join('\n');
}
