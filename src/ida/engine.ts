// Motor determinista de IDA 50. Sin interfaz, sin red, sin datos futuros. Procesa velas CERRADAS de forma incremental.
import { Bar, Pivot, Structure, atrSeries, engulfing, pinbar, pivots, rsiSeries, scanStructure } from './core';
import { IdaConfig, mergeIda } from './config';
import { Htf, buildHtf, findWindow, validWindow } from './detect';

export type ZoneType = 'ACCUMULATION' | 'STRUCTURAL_PULLBACK' | 'DOMINANT_IMPULSE_ORIGIN' | 'BROKEN_STRUCTURAL_LEVEL';
export type ZoneState = 'FORMING' | 'CONFIRMED' | 'BROKEN_UP' | 'BROKEN_DOWN' | 'WAITING_RETEST' | 'RETESTED' | 'WAITING_CONFIRMATION' | 'CONFIRMED_ENTRY' | 'INVALIDATED' | 'EXPIRED';
export type TradeState = 'WATCHING' | 'WAITING_RETEST' | 'WAITING_REVERSAL' | 'WAITING_RSI' | 'SIGNAL_CONFIRMED' | 'ACTIVE' | 'TP1_HIT' | 'TP2_HIT' | 'TP3_HIT' | 'STOPPED' | 'CANCELLED' | 'EXPIRED' | 'CLOSED';
export type Zone = { id: string; type: ZoneType; tf: number; startIdx: number; endIdx: number; startT: number; endT: number; high: number; low: number; mid: number; state: ZoneState; breakIdx?: number; frozen?: boolean };
export type IdaEvent = { id: string; type: string; idx: number; time: number; text: string };
export type Setup = {
  id: string; zoneId: string; mode: 'CONTINUATION' | 'REVERSAL'; dir: 1 | -1; state: TradeState; zoneState: ZoneState;
  breakIdx: number; breakT: number; breakPrice: number; atrRef: number; extreme: number; extremeIdx: number;
  level: number; legLow?: number; legHigh?: number; pullbackMid?: number;
  contactIdx?: number; contactT?: number; patterns?: string[]; rsiOk?: boolean; rsiVal?: number;
  signalIdx?: number; signalT?: number; signalPrice?: number;
  entryIdx?: number; entryT?: number; entry?: number; sl?: number; slInit?: number; tps?: number[]; rr?: number[]; risk?: number;
  hits: { n: number; idx: number; t: number; price: number }[]; exitIdx?: number; exitT?: number; exitPrice?: number; exitReason?: string;
  resultR?: number; ambiguous?: boolean; reason?: string; slRefLow: number; slRefHigh: number; beMoved?: boolean; remaining?: number;
};
export type Ctx = { w1: Htf; d1: Htf; h4: Htf };

const rnd = (p: number, tick: number, dir: 'down' | 'up') => (dir === 'down' ? Math.floor(p / tick + 1e-9) * tick : Math.ceil(p / tick - 1e-9) * tick);
const fix = (v: number, dec: number) => Number(v.toFixed(dec));

export class IdaEngine {
  cfg: IdaConfig; tf: number; decimals: number; tick: number;
  bars: Bar[] = []; atr: number[] = []; rsi: number[] = []; piv: Pivot[] = []; pivMinor: Pivot[] = []; st!: Structure;
  zones: Zone[] = []; setups: Setup[] = []; events: IdaEvent[] = []; ambiguous: string[] = [];
  next = 0; forming: Zone | null = null; private ctxMemo = new Map<string, Htf>(); private evIds = new Set<string>(); private seenStruct = 0;

  constructor(cfg: Partial<IdaConfig> | null, tf: number, decimals = 2) { this.cfg = mergeIda(cfg); this.tf = tf; this.decimals = decimals; this.tick = Math.pow(10, -decimals); }
  reset() { this.bars = []; this.zones = []; this.setups = []; this.events = []; this.ambiguous = []; this.next = 0; this.forming = null; this.ctxMemo.clear(); this.evIds.clear(); this.seenStruct = 0; }

  // Recibe todas las velas cerradas (no la que está en formación). Solo procesa las nuevas; si el histórico cambia, recalcula desde cero.
  feed(closed: Bar[]) {
    const old = this.bars;
    if (old.length && (closed.length < old.length || closed[0][0] !== old[0][0] || closed[old.length - 1][0] !== old[old.length - 1][0])) this.reset();
    this.bars = closed;
    const c = this.cfg, b = this.bars;
    this.atr = atrSeries(b, c.atrPeriod); this.rsi = rsiSeries(b, c.rsiPeriod);
    this.piv = pivots(b, c.pivotLeft, c.pivotRight); this.pivMinor = pivots(b, c.minorPivot, c.minorPivot); this.st = scanStructure(b, this.piv);
    for (let i = this.next; i < b.length; i++) this.step(i);
    this.next = b.length;
    return this;
  }

  private ev(id: string, type: string, idx: number, text: string) {
    if (this.evIds.has(id)) return; this.evIds.add(id);
    if (this.cfg.alerts[type] === false) return;
    this.events.push({ id, type, idx, time: this.bars[idx][0], text });
  }

  ctx(i: number): Ctx {
    const tClose = this.bars[i][0] + this.tf, c = this.cfg;
    const get = (target: number) => {
      const k = `${target}:${Math.floor(tClose / Math.max(this.tf, Math.min(target, 86400)))}`;
      let h = this.ctxMemo.get(k); if (!h) { h = buildHtf(this.bars, this.tf, target, tClose, c); if (this.ctxMemo.size > 400) this.ctxMemo.clear(); this.ctxMemo.set(k, h); }
      return h;
    };
    return { w1: get(c.tfContext), d1: get(c.tfStruct), h4: get(c.tfImpulse) };
  }

  private step(i: number) {
    const c = this.cfg, b = this.bars, a = this.atr[i];
    // estructura: avisos de BOS/CHoCH nuevos
    while (this.seenStruct < this.st.events.length && this.st.events[this.seenStruct].i <= i) {
      const e = this.st.events[this.seenStruct++];
      if (e.i === i) this.ev(`${e.type}|${e.i}|${e.dir}`, 'STRUCT_BREAK', i, `${e.type} ${e.dir === 1 ? 'alcista' : 'bajista'} en ${fix(e.level, this.decimals)}`);
    }
    if (!(a > 0)) return;
    this.manageTrades(i);
    this.manageSetups(i);
    this.manageZones(i);
  }

  // ---- zonas / acumulaciones ----
  private manageZones(i: number) {
    const c = this.cfg, b = this.bars, a = this.atr[i], z = this.forming;
    if (z) {
      const buf = c.breakoutBufferATR * a, close = b[i][4];
      const up = close > z.high + buf, dn = close < z.low - buf;
      if (up || dn) { this.onBreak(z, i, up ? 1 : -1); this.forming = null; return; }
      const w = validWindow(b, z.startIdx, i, a, c);
      if (w) { z.endIdx = i; z.endT = b[i][0]; z.high = w.high; z.low = w.low; z.mid = (w.high + w.low) / 2; }
      else if (i - z.endIdx > c.expireBars) { z.state = 'EXPIRED'; this.forming = null; }
      return;
    }
    const last = this.zones.filter(x => x.type === 'ACCUMULATION').slice(-1)[0];
    const minStart = last ? (last.breakIdx ?? last.endIdx) + 1 : 0;
    const w = findWindow(b, i, a, c, minStart);
    if (w) {
      const nz: Zone = { id: `${this.tf}:${b[w.start][0]}`, type: 'ACCUMULATION', tf: this.tf, startIdx: w.start, endIdx: i, startT: b[w.start][0], endT: b[i][0], high: w.high, low: w.low, mid: (w.high + w.low) / 2, state: 'CONFIRMED' };
      this.zones.push(nz); this.forming = nz;
      this.ev(`ZONE_NEW|${nz.id}`, 'ZONE_NEW', i, `Nueva acumulación ${fix(nz.low, this.decimals)} – ${fix(nz.high, this.decimals)} (50 % = ${fix(nz.mid, this.decimals)})`);
    }
  }

  private onBreak(z: Zone, i: number, dir: 1 | -1) {
    const c = this.cfg, b = this.bars;
    z.frozen = true; z.breakIdx = i; z.state = dir === 1 ? 'BROKEN_UP' : 'BROKEN_DOWN';
    this.ev(`ZONE_BREAK|${z.id}|${b[i][0]}`, 'ZONE_BREAK', i, `Ruptura ${dir === 1 ? 'alcista' : 'bajista'} de la acumulación (${fix(z.low, this.decimals)} – ${fix(z.high, this.decimals)})`);
    const cx = this.ctx(i); const dom = cx.h4.dominant; const domDir = dom ? dom.dir : 0;
    const choch = this.st.events.some(e => e.type === 'CHoCH' && e.dir === dir && e.i <= i && e.i >= i - c.chochLookback);
    let mode: Setup['mode'] | null = null;
    if (c.modeContinuation && domDir === dir) mode = 'CONTINUATION';
    else if (c.modeReversal && domDir === -dir && choch) mode = 'REVERSAL';
    z.state = mode ? 'WAITING_RETEST' : z.state;
    if (!mode) return;
    const s: Setup = {
      id: `${z.id}|${b[i][0]}`, zoneId: z.id, mode, dir, state: 'WAITING_RETEST', zoneState: 'WAITING_RETEST', breakIdx: i, breakT: b[i][0], breakPrice: b[i][4], atrRef: this.atr[i],
      extreme: dir === 1 ? b[i][2] : b[i][3], extremeIdx: i, level: z.mid, hits: [], slRefLow: z.low, slRefHigh: z.high,
    };
    if (mode === 'REVERSAL') {
      // cuadrícula del retroceso estructural: último pivote opuesto confirmado (o el borde de la zona) hasta el extremo de la ruptura
      const pl = [...this.piv].reverse().find(p => p.conf <= i && p.type === (dir === 1 ? 'L' : 'H'));
      s.legLow = dir === 1 ? Math.min(z.low, pl ? pl.p : z.low) : z.low; s.legHigh = dir === 1 ? z.high : Math.max(z.high, pl ? pl.p : z.high);
    }
    this.setups.push(s);
  }

  // ---- seguimiento de ruptura -> retesteo -> confirmación ----
  private manageSetups(i: number) {
    const c = this.cfg, b = this.bars, a = this.atr[i];
    for (const s of this.setups) {
      if (i <= s.breakIdx) continue;
      const z = this.zones.find(x => x.id === s.zoneId)!;
      if (s.state === 'SIGNAL_CONFIRMED') { this.fill(s, i); continue; }
      if (s.state !== 'WAITING_RETEST' && s.state !== 'WAITING_REVERSAL' && s.state !== 'WAITING_RSI') continue;
      const refLow = s.mode === 'REVERSAL' ? Math.min(z.low, s.legLow ?? z.low) : z.low, refHigh = s.mode === 'REVERSAL' ? Math.max(z.high, s.legHigh ?? z.high) : z.high;
      // invalidación por cierre al otro lado de la zona antes de la entrada
      if (s.dir === 1 ? b[i][4] < refLow : b[i][4] > refHigh) { this.finish(s, z, 'CANCELLED', 'INVALIDATED', i, 'Cierre al otro lado de la zona antes de la entrada'); continue; }
      if (s.contactIdx == null) {
        if (i - s.breakIdx > c.expireBars) { this.finish(s, z, 'EXPIRED', 'EXPIRED', i, `Caducó: ${c.expireBars} velas sin retesteo`); continue; }
        const lvl = s.mode === 'REVERSAL' ? (s.dir === 1 ? (s.legLow! + s.extreme) / 2 : (s.legHigh! + s.extreme) / 2) : z.mid; s.level = lvl;
        const tol = c.retestToleranceATR * a;
        if (b[i][3] <= lvl + tol && b[i][2] >= lvl - tol) {
          s.contactIdx = i; s.contactT = b[i][0]; s.state = 'WAITING_REVERSAL'; s.zoneState = 'WAITING_CONFIRMATION'; z.state = 'WAITING_CONFIRMATION'; s.pullbackMid = lvl;
          this.ev(`TOUCH|${s.id}`, 'TOUCH', i, `Contacto con el 50 % (${fix(lvl, this.decimals)})`);
        } else {
          if (s.dir === 1 ? b[i][2] > s.extreme : b[i][3] < s.extreme) { s.extreme = s.dir === 1 ? b[i][2] : b[i][3]; s.extremeIdx = i; }
          if (Math.abs(b[i][4] - lvl) <= c.approachATR * a + (s.dir === 1 ? 0 : 0)) this.ev(`APPROACH|${s.id}`, 'APPROACH', i, `El precio se acerca al 50 % (${fix(lvl, this.decimals)})`);
        }
      }
      if (s.contactIdx != null) {
        if (i > s.contactIdx + c.confirmBars) { this.finish(s, z, 'EXPIRED', 'EXPIRED', i, `Sin confirmación en ${c.confirmBars} velas`); continue; }
        this.tryConfirm(s, z, i);
      }
    }
  }

  private minorLevel(s: Setup, j: number): number | null {
    // último máximo (LONG) / mínimo (SHORT) menor confirmado durante el retroceso
    const t = s.dir === 1 ? 'H' : 'L'; let best: Pivot | null = null;
    for (const p of this.pivMinor) { if (p.conf > j) break; if (p.type === t && p.idx > s.extremeIdx && p.idx <= j) best = p; }
    return best ? best.p : null;
  }

  private rsiCheck(s: Setup, j: number): boolean {
    const c = this.cfg, r = this.rsi, d = s.dir;
    if (c.rsiMode === 'OFF') return true;
    const r0 = r[j], r1 = r[j - 1], r2 = r[j - 2]; if (!(r0 >= 0) || !(r1 >= 0)) return false;
    if (c.rsiMode === 'RECOVERY') return d === 1 ? r0 > r1 && r1 > r2 && r0 < c.rsiOverbought : r0 < r1 && r1 < r2 && r0 > c.rsiOversold;
    if (c.rsiMode === 'CROSS_50') return d === 1 ? r1 <= c.rsiMid && r0 > c.rsiMid : r1 >= c.rsiMid && r0 < c.rsiMid;
    const t = d === 1 ? 'L' : 'H', ps = this.piv.filter(p => p.type === t && p.conf <= j && p.idx >= j - 80).slice(-2);
    if (ps.length < 2) return false;
    return d === 1 ? ps[1].p < ps[0].p && r[ps[1].idx] > r[ps[0].idx] : ps[1].p > ps[0].p && r[ps[1].idx] < r[ps[0].idx];
  }

  private tryConfirm(s: Setup, z: Zone, j: number) {
    const c = this.cfg, b = this.bars, d = s.dir, pats: string[] = [];
    if (c.patterns.engulfing && engulfing(b, j, d)) pats.push('Envolvente');
    if (c.patterns.pinbar && pinbar(b, j, d)) pats.push('Pin bar');
    if (c.patterns.micro) { const lv = this.minorLevel(s, j); if (lv != null && (d === 1 ? b[j][4] > lv : b[j][4] < lv)) pats.push('Ruptura de microestructura'); }
    if (c.patterns.choch && this.st.events.some(e => e.type === 'CHoCH' && e.dir === d && e.i > s.extremeIdx && e.i <= j)) pats.push('CHoCH');
    s.patterns = pats; s.rsiVal = this.rsi[j];
    const rsiOk = this.rsiCheck(s, j); s.rsiOk = rsiOk;
    if (pats.length) { this.ev(`REVERSAL|${s.id}|${j}`, 'REVERSAL', j, `Reversión ${d === 1 ? 'alcista' : 'bajista'}: ${pats.join(', ')}`); s.state = rsiOk ? s.state : 'WAITING_RSI'; }
    if (!pats.length || !rsiOk) return;
    // señal confirmada al cierre de la vela j
    const a = this.atr[j], tick = this.tick;
    let sl: number;
    if (c.stopMode === 'TIGHT') { let ex = d === 1 ? Infinity : -Infinity; for (let k = s.contactIdx!; k <= j; k++) ex = d === 1 ? Math.min(ex, b[k][3]) : Math.max(ex, b[k][2]); sl = d === 1 ? ex - c.stopBufferATR * a : ex + c.stopBufferATR * a; }
    else sl = d === 1 ? (s.mode === 'REVERSAL' ? Math.min(s.slRefLow, s.legLow ?? s.slRefLow) : s.slRefLow) - c.stopBufferATR * a : (s.mode === 'REVERSAL' ? Math.max(s.slRefHigh, s.legHigh ?? s.slRefHigh) : s.slRefHigh) + c.stopBufferATR * a;
    sl = rnd(sl, tick, d === 1 ? 'down' : 'up');
    const tp1 = s.extreme; // primer objetivo congelado: extremo antes del retesteo
    const px = b[j][4];
    if (!(d === 1 ? tp1 > px : tp1 < px)) { this.finish(s, z, 'CANCELLED', 'EXPIRED', j, 'Sin TP1 válido: el extremo de la ruptura ya está alcanzado'); return; }
    if (!(d === 1 ? sl < px : sl > px)) { this.finish(s, z, 'CANCELLED', 'EXPIRED', j, 'Riesgo nulo o negativo'); return; }
    s.signalIdx = j; s.signalT = b[j][0]; s.signalPrice = px; s.sl = sl; s.slInit = sl; s.state = 'SIGNAL_CONFIRMED'; s.zoneState = 'CONFIRMED_ENTRY'; z.state = 'CONFIRMED_ENTRY';
    s.tps = this.targets(s, j, tp1);
    this.ev(`SIGNAL|${s.id}`, d === 1 ? 'SIGNAL_LONG' : 'SIGNAL_SHORT', j, `Señal ${d === 1 ? 'LONG' : 'SHORT'} (${s.mode === 'CONTINUATION' ? 'continuación' : 'cambio de estructura'}) · SL ${fix(sl, this.decimals)} · TP1 ${fix(tp1, this.decimals)}`);
  }

  // ---- objetivos estructurales: TP1 = extremo previo al retesteo; TP2/TP3 = niveles confirmados conocidos en la señal ----
  private targets(s: Setup, j: number, tp1: number): number[] {
    const c = this.cfg, b = this.bars, d = s.dir, tol = c.targetDedupeATR * this.atr[j];
    const stillValid = (lvl: number, sinceT: number) => { for (let k = b.length - 1; k >= 0 && b[k][0] > sinceT; k--) { if (k > j) continue; if (d === 1 ? b[k][2] > lvl + 1e-9 : b[k][3] < lvl - 1e-9) return false; } return true; };
    const cx = this.ctx(j), near: [number, number][] = [], far: [number, number][] = [];
    const t = d === 1 ? 'H' : 'L';
    for (const p of this.piv) if (p.conf <= j && p.type === t) near.push([p.p, b[p.idx][0]]);
    for (const z of this.zones) if (z.id !== s.zoneId && z.frozen) near.push([d === 1 ? z.high : z.low, z.endT]);
    for (const h of [cx.h4, cx.d1, cx.w1]) { if (h.target <= this.tf) continue; for (const p of h.piv) if (p.type === t) far.push([p.p, h.bars[p.idx][0]]); for (const im of h.impulses) far.push([d === 1 ? im.high : im.low, im.confirmT]); }
    const ahead = (arr: [number, number][], from: number) => arr.filter(([p, ts]) => (d === 1 ? p > from + tol : p < from - tol) && stillValid(p, ts)).map(x => x[0]).sort((x, y) => (d === 1 ? x - y : y - x));
    const out = [tp1];
    const c2 = ahead(near.concat(far), tp1)[0]; if (c2 != null) out.push(c2);
    if (c2 != null) { const c3 = ahead(far, c2)[0]; if (c3 != null) out.push(c3); }
    return out.slice(0, Math.max(1, c.maxTargets)).map(v => fix(rnd(v, this.tick, d === 1 ? 'down' : 'up'), this.decimals));
  }

  // ---- entrada simulada: apertura de la vela siguiente a la señal ----
  private fill(s: Setup, i: number) {
    const c = this.cfg, b = this.bars, d = s.dir, z = this.zones.find(x => x.id === s.zoneId)!;
    if (i !== s.signalIdx! + 1) return;
    const cost = c.costs, open = b[i][1] * (1 + d * (cost.slippagePct + cost.spreadPct / 2));
    const entry = fix(open, this.decimals), tps = s.tps!, sl = s.sl!;
    if (d === 1 ? entry >= tps[0] : entry <= tps[0]) { this.finish(s, z, 'CANCELLED', 'EXPIRED', i, 'La apertura ya superó el primer objetivo'); return; }
    if (d === 1 ? entry <= sl : entry >= sl) { this.finish(s, z, 'CANCELLED', 'INVALIDATED', i, 'La apertura invalida la configuración (stop)'); return; }
    const risk = Math.abs(entry - sl), rr = tps.map(t => Math.abs(t - entry) / risk);
    if (c.minRR > 0 && Math.max(...rr) < c.minRR) { this.finish(s, z, 'CANCELLED', 'EXPIRED', i, `Ratio máximo ${Math.max(...rr).toFixed(2)} < mínimo ${c.minRR}`); return; }
    s.entryIdx = i; s.entryT = b[i][0]; s.entry = entry; s.risk = risk; s.rr = rr.map(x => fix(x, 2)); s.state = 'ACTIVE'; s.remaining = 1;
    this.manageTrade(s, i); // la vela de entrada también puede tocar stop/objetivo
  }

  private finish(s: Setup, z: Zone | undefined, st: TradeState, zs: ZoneState, i: number, reason: string) {
    s.state = st; s.zoneState = zs; s.reason = reason; s.exitIdx = i; s.exitT = this.bars[i][0];
    if (z && (zs === 'INVALIDATED' || zs === 'EXPIRED')) z.state = zs;
    if (st === 'CANCELLED' || st === 'EXPIRED' || zs === 'INVALIDATED') this.ev(`INVALID|${s.id}`, 'INVALIDATED', i, `${st === 'EXPIRED' ? 'Caducada' : 'Invalidada'}: ${reason}`);
  }

  // ---- gestión de la operación (stop primero si hay ambigüedad; huecos a precio de apertura) ----
  private manageTrades(i: number) { for (const s of this.setups) if (s.state === 'ACTIVE' || s.state === 'TP1_HIT' || s.state === 'TP2_HIT') if (s.entryIdx! < i) this.manageTrade(s, i); }
  private manageTrade(s: Setup, i: number) {
    const c = this.cfg, x = this.bars[i], d = s.dir, tps = s.tps!, entry = s.entry!, risk = s.risk!;
    const slHit = d === 1 ? x[3] <= s.sl! : x[2] >= s.sl!; const nextN = s.hits.length;
    const tpHit = nextN < tps.length && (d === 1 ? x[2] >= tps[nextN] : x[3] <= tps[nextN]);
    if (slHit) {
      if (tpHit) { s.ambiguous = true; this.ambiguous.push(`${s.id}@${x[0]}`); }
      const gap = d === 1 ? x[1] <= s.sl! : x[1] >= s.sl!; const px = gap && i > s.entryIdx! ? x[1] : s.sl!;
      s.exitPrice = px; s.exitIdx = i; s.exitT = x[0]; s.exitReason = s.beMoved && px === entry ? 'Break-even' : 'Stop'; s.state = 'STOPPED';
      const share = s.remaining ?? 1, r = (d * (px - entry)) / risk;
      s.resultR = (s.resultR || 0) + r * (c.partialClose ? share : 1) - this.costR(s);
      if (!c.partialClose) s.resultR = r - this.costR(s);
      this.ev(`SL|${s.id}`, 'SL_HIT', i, `Stop loss alcanzado en ${fix(px, this.decimals)}${s.hits.length ? ` (tras TP${s.hits.length})` : ''}`);
      return;
    }
    let n = nextN;
    while (n < tps.length && (d === 1 ? x[2] >= tps[n] : x[3] <= tps[n])) {
      s.hits.push({ n: n + 1, idx: i, t: x[0], price: tps[n] });
      this.ev(`TP${n + 1}|${s.id}`, 'TP_HIT', i, `TP${n + 1} alcanzado en ${fix(tps[n], this.decimals)}`);
      if (c.partialClose) { const part = 1 / tps.length; s.resultR = (s.resultR || 0) + (d * (tps[n] - entry)) / risk * part; s.remaining = Math.max(0, (s.remaining ?? 1) - part); }
      n++;
    }
    if (n > nextN) {
      s.state = (n >= tps.length ? 'TP3_HIT' : n === 1 ? 'TP1_HIT' : 'TP2_HIT') as TradeState;
      if (c.breakEven && n >= 1 && !s.beMoved) { s.sl = entry; s.beMoved = true; }
      if (n >= tps.length) {
        s.state = 'CLOSED'; s.exitIdx = i; s.exitT = x[0]; s.exitPrice = tps[tps.length - 1]; s.exitReason = `TP${tps.length}`;
        s.resultR = c.partialClose ? (s.resultR || 0) - this.costR(s) : (d * (tps[tps.length - 1] - entry)) / risk - this.costR(s);
      }
    }
  }
  private costR(s: Setup) { const k = this.cfg.costs; return ((k.spreadPct + 2 * k.slippagePct + 2 * k.commissionPct) * s.entry!) / s.risk!; }

  isOpen(s: Setup) { return s.state === 'ACTIVE' || s.state === 'TP1_HIT' || s.state === 'TP2_HIT'; }
}
