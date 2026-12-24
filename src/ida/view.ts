// Capa de presentación: convierte el estado del motor en dibujos del gráfico y datos del panel. La lógica de mercado vive en engine.ts.
import { IdaEngine, Setup, Zone } from './engine';
import { Htf } from './detect';

export type Row = { k: string; v: string; s: 'ok' | 'wait' | 'bad' | 'none' };
export type IdaPanel = {
  status: string; color: 'ok' | 'wait' | 'bad' | 'none'; dir: 'LONG' | 'SHORT' | null; mode: string; rows: Row[]; reason: string;
  entry?: number; sl?: number; tps?: { p: number; rr: number; hit: boolean }[]; confl: [number, number]; setupId?: string; busy?: boolean;
};
export type IdaOutput = { items: any[]; panel: IdaPanel; focusRange: [number, number] | null; events: { id: string; type: string; text: string; time: number }[]; lastClosedT: number };

const ST: Record<string, [string, IdaPanel['color']]> = {
  WAITING_RETEST: ['ESPERANDO RETESTEO', 'wait'], WAITING_REVERSAL: ['ESPERANDO REVERSIÓN', 'wait'], WAITING_RSI: ['ESPERANDO RSI', 'wait'], SIGNAL_CONFIRMED: ['SEÑAL CONFIRMADA', 'ok'],
  ACTIVE: ['OPERACIÓN ACTIVA', 'ok'], TP1_HIT: ['TP1 ALCANZADO', 'ok'], TP2_HIT: ['TP2 ALCANZADO', 'ok'], TP3_HIT: ['TP3 ALCANZADO', 'ok'], CLOSED: ['CERRADA', 'ok'],
  STOPPED: ['STOP ALCANZADO', 'bad'], CANCELLED: ['CANCELADA', 'bad'], EXPIRED: ['CADUCADA', 'none'], WATCHING: ['VIGILANDO', 'none'],
};
const trendTxt = (h: Htf, need = 12): Row['v'] => (h.bars.length < need ? 'sin datos suficientes' : h.trend === 1 ? 'alcista (HH/HL)' : h.trend === -1 ? 'bajista (LH/LL)' : 'lateral / indeterminada');
const trendSt = (h: Htf, need = 12): Row['s'] => (h.bars.length < need ? 'none' : h.trend === 0 ? 'wait' : 'ok');
const ZS: Record<string, string> = { FORMING: 'formándose', CONFIRMED: 'confirmada', BROKEN_UP: 'rota al alza', BROKEN_DOWN: 'rota a la baja', WAITING_RETEST: 'esperando retesteo', RETESTED: 'retesteada', WAITING_CONFIRMATION: 'esperando confirmación', CONFIRMED_ENTRY: 'entrada confirmada', INVALIDATED: 'invalidada', EXPIRED: 'caducada' };
const tfName = (s: number) => (s >= 604800 ? 'W1' : s >= 86400 ? 'D1' : s >= 14400 ? 'H4' : s >= 3600 ? (s / 3600 === 1 ? 'H1' : s / 3600 + 'H') : s >= 60 ? s / 60 + 'm' : s + 's');

export function buildView(e: IdaEngine): IdaOutput {
  const c = e.cfg, b = e.bars, n = b.length, f = (v: number) => Number(v).toFixed(e.decimals), tfn = tfName(e.tf);
  const items: any[] = []; const ext = c.projectionBars;
  const empty = (msg: string): IdaOutput => ({ items: [], focusRange: null, events: [], lastClosedT: n ? b[n - 1][0] : 0, panel: { status: 'SIN DATOS', color: 'none', dir: null, mode: '—', rows: [], reason: msg, confl: [0, 7] } });
  if (n < 40) return empty('Faltan velas: se necesitan al menos 40 velas cerradas.');
  const cx = e.ctx(n - 1);
  const rect = (a: number, hi: number, bT: number | null, lo: number, col: string, alpha: number, label: string, solid = false) => items.push({ k: 'rect', a: { t: a, p: hi }, b: { t: bT ?? 0, p: lo }, ext: bT == null ? ext : undefined, color: col, alpha, label, solid });
  const seg = (a: number, bT: number | null, p: number, col: string, label: string, dash = false) => items.push({ k: 'seg', a: { t: a, p }, b: { t: bT ?? 0, p }, ext: bT == null ? ext : undefined, color: col, label, dash });

  // impulso dominante (H4): zona azul transparente con el origen
  const dom = cx.h4.dominant;
  if (dom) rect(dom.startT, dom.originHigh, null, dom.originLow, '#3b82f6', 0.2, `Impulso dominante ${tfName(cx.h4.target)} ${dom.dir === 1 ? '↑' : '↓'}`);
  // acumulaciones
  const accs = e.zones.filter(z => z.type === 'ACCUMULATION');
  const liveIds = new Set(e.setups.filter(s => !['STOPPED', 'CLOSED', 'CANCELLED', 'EXPIRED'].includes(s.state)).map(s => s.zoneId));
  if (e.forming) liveIds.add(e.forming.id);
  const shown = c.showHistoricZones ? accs.slice(-4) : accs.filter(z => liveIds.has(z.id));
  for (const z of shown) {
    const end = z.breakIdx != null ? b[z.breakIdx][0] : null; const dead = z.state === 'EXPIRED' || z.state === 'INVALIDATED'; const lab = liveIds.has(z.id);
    rect(z.startT, z.high, end, z.low, '#9ca3af', dead ? 0.1 : 0.22, lab ? `Acumulación ${tfn}` : '');
    seg(z.startT, end, z.mid, '#f97316', lab ? `50 % ${tfn} ${f(z.mid)}` : '', true);
    seg(z.startT, end, z.high, '#9ca3af', '', false); seg(z.startT, end, z.low, '#9ca3af', '', false);
  }
  // cuadrículas de retroceso estructural y niveles rotos
  const sets = e.setups, live = sets.filter(s => !['STOPPED', 'CLOSED', 'CANCELLED', 'EXPIRED'].includes(s.state));
  for (const s of live) {
    if (s.mode === 'REVERSAL' && s.legLow != null) { rect(b[Math.max(0, s.breakIdx - 20)][0], s.dir === 1 ? s.extreme : s.legHigh!, null, s.dir === 1 ? s.legLow : s.extreme, '#64748b', 0.12, `Retroceso estructural ${tfn}`); seg(b[Math.max(0, s.breakIdx - 20)][0], null, s.level, '#f97316', `50 % retroceso ${f(s.level)}`, true); }
  }
  if (c.showStructure) {
    for (const l of e.st.labels.slice(-14)) items.push({ k: 'tag', a: { t: b[l.idx][0], p: l.p }, text: l.t, color: l.t === 'HH' || l.t === 'HL' ? '#22c55e' : '#ef4444', below: l.t === 'HL' || l.t === 'LL' });
    for (const ev of e.st.events.slice(-6)) items.push({ k: 'tag', a: { t: b[ev.i][0], p: ev.level }, text: ev.type + (ev.dir === 1 ? '↑' : '↓'), color: '#facc15', below: ev.dir === -1 });
  }

  // operaciones
  const plans: { s: Setup; pending: boolean }[] = [];
  const traded = sets.filter(s => s.entry != null), pend = sets.filter(s => s.state === 'SIGNAL_CONFIRMED');
  const histN = c.showHistoricTrades ? 2 : 0;
  for (const s of traded.filter(x => !e.isOpen(x)).slice(-histN)) plans.push({ s, pending: false });
  for (const s of traded.filter(x => e.isOpen(x))) plans.push({ s, pending: false });
  for (const s of pend) plans.push({ s, pending: true });
  for (const { s, pending } of plans) {
    const open = e.isOpen(s) || pending, entryT = pending ? b[n - 1][0] : s.entryT!;
    const entry = pending ? s.signalPrice! : s.entry!, end = s.exitIdx != null && !open ? s.exitIdx : n - 1 + (open ? ext : 0);
    const startIdx = pending ? n - 1 : s.entryIdx!, len = Math.max(2, end - startIdx);
    const risk = Math.abs(entry - s.sl!), long = s.dir === 1;
    const tag = pending ? `SEÑAL ${long ? 'LONG' : 'SHORT'}` : s.state === 'STOPPED' ? `${long ? 'LONG' : 'SHORT'} · STOP` : s.state === 'CLOSED' ? `${long ? 'LONG' : 'SHORT'} · CERRADA ${(s.resultR ?? 0).toFixed(1)}R` : `${long ? 'LONG' : 'SHORT'} · ${s.mode === 'CONTINUATION' ? 'continuación' : 'cambio de estructura'}`;
    items.push({ k: 'plan', a: { t: entryT, p: entry }, stop: s.slInit!, tps: s.tps!, rrs: s.tps!.map(t => Math.abs(t - entry) / (risk || 1)), hit: s.tps!.map((_, i) => s.hits.some(h => h.n === i + 1)), tag, pending, len, ended: !open, long });
  }

  // panel de diagnóstico
  const last = sets[sets.length - 1] || null;
  const focus = live[live.length - 1] || traded.filter(x => e.isOpen(x)).slice(-1)[0] || last;
  const fz: Zone | null = focus ? e.zones.find(z => z.id === focus.zoneId) || null : e.forming || accs[accs.length - 1] || null;
  const rows: Row[] = [];
  rows.push({ k: 'Tendencia ' + tfName(e.cfg.tfContext), v: trendTxt(cx.w1, 8), s: trendSt(cx.w1, 8) });
  rows.push({ k: 'Tendencia ' + tfName(e.cfg.tfStruct), v: trendTxt(cx.d1, 10), s: trendSt(cx.d1, 10) });
  rows.push({ k: 'Impulso ' + tfName(e.cfg.tfImpulse), v: dom ? `${dom.dir === 1 ? 'alcista' : 'bajista'} · ${dom.magnitudeATR.toFixed(1)} ATR · vigente` : cx.h4.lastInvalidated ? 'invalidado (posible reversión)' : 'sin impulso relevante', s: dom ? 'ok' : cx.h4.lastInvalidated ? 'bad' : 'none' });
  rows.push({ k: 'Acumulación ' + tfn, v: fz ? `${ZS[fz.state] || fz.state} · ${fz.endIdx - fz.startIdx + 1} velas` : 'ninguna detectada', s: fz ? (fz.state === 'EXPIRED' || fz.state === 'INVALIDATED' ? 'bad' : 'ok') : 'none' });
  rows.push({ k: 'Máx / Mín zona', v: fz ? `${f(fz.high)} / ${f(fz.low)}` : '—', s: fz ? 'ok' : 'none' });
  rows.push({ k: 'Precio del 50 %', v: focus ? f(focus.level) : fz ? f(fz.mid) : '—', s: fz ? 'ok' : 'none' });
  const brk = focus ? (focus.dir === 1 ? 'ruptura alcista' : 'ruptura bajista') : fz && fz.frozen ? 'rota sin contexto válido' : 'sin ruptura';
  rows.push({ k: 'Ruptura', v: brk, s: focus ? 'ok' : fz && fz.frozen ? 'bad' : 'wait' });
  rows.push({ k: 'Retesteo ' + tfn, v: focus ? (focus.contactIdx != null ? 'tocado' : 'pendiente') : '—', s: focus ? (focus.contactIdx != null ? 'ok' : 'wait') : 'none' });
  rows.push({ k: 'Patrón de reversión', v: focus?.patterns?.length ? focus.patterns.join(', ') : focus?.contactIdx != null ? 'pendiente' : '—', s: focus?.patterns?.length ? 'ok' : focus?.contactIdx != null ? 'wait' : 'none' });
  const rv = focus?.rsiVal ?? e.rsi[n - 1];
  rows.push({ k: `RSI (${c.rsiMode})`, v: c.rsiMode === 'OFF' ? 'desactivado' : `${Number.isFinite(rv) ? rv.toFixed(1) : '—'} · ${focus?.rsiOk ? 'confirma' : focus?.contactIdx != null ? 'sin confirmar' : '—'}`, s: c.rsiMode === 'OFF' ? 'none' : focus?.rsiOk ? 'ok' : focus?.contactIdx != null ? 'wait' : 'none' });
  const hasTp = !!focus?.tps?.length;
  const confl: [number, number] = [[!!fz, !!focus, !!focus, focus?.contactIdx != null, !!focus?.patterns?.length, c.rsiMode === 'OFF' ? !!focus?.patterns?.length : !!focus?.rsiOk, hasTp].filter(Boolean).length, 7];
  rows.push({ k: 'Confluencias', v: `${confl[0]} de ${confl[1]} condiciones (no es una probabilidad)`, s: confl[0] >= 6 ? 'ok' : confl[0] >= 1 ? 'wait' : 'none' });

  let status = 'VIGILANDO', color: IdaPanel['color'] = 'none', reason = '';
  if (focus) { [status, color] = ST[focus.state] || ST.WATCHING; if (focus.state === 'CANCELLED' || focus.state === 'EXPIRED') reason = focus.reason || ''; }
  if (!focus) { status = fz ? 'ACUMULACIÓN DETECTADA' : 'VIGILANDO'; color = fz ? 'wait' : 'none'; }
  if (!reason) {
    if (!focus) reason = fz ? 'Falta la ruptura de la acumulación a favor/contra del impulso dominante.' : n < 80 ? 'Poco histórico cargado.' : 'No hay una acumulación válida (8–40 velas, ≤3 ATR, baja eficiencia, 2 contactos por extremo).';
    else if (focus.state === 'WAITING_RETEST') reason = `Falta el retesteo del 50 % (${f(focus.level)}).`;
    else if (focus.state === 'WAITING_REVERSAL') reason = `Hubo contacto con el 50 %; falta un patrón de reversión (máx. ${c.confirmBars} velas).`;
    else if (focus.state === 'WAITING_RSI') reason = 'Hay patrón de reversión, falta la confirmación del RSI.';
    else if (focus.state === 'SIGNAL_CONFIRMED') reason = 'La entrada simulada será la apertura de la próxima vela.';
    else reason = '';
  }
  const px = focus?.entry ?? focus?.signalPrice;
  const panel: IdaPanel = {
    status, color, dir: focus ? (focus.dir === 1 ? 'LONG' : 'SHORT') : null, mode: focus ? (focus.mode === 'CONTINUATION' ? 'Continuación' : 'Cambio de estructura') : '—', rows, reason,
    entry: px, sl: focus?.slInit, tps: focus?.tps?.map((p, i) => ({ p, rr: px != null && focus.slInit != null ? Math.abs(p - px) / Math.abs(px - focus.slInit) : 0, hit: focus.hits.some(h => h.n === i + 1) })), confl, setupId: focus?.id,
  };
  const pr: number[] = []; for (const p of plans) if (p.pending || e.isOpen(p.s)) pr.push(p.s.slInit!, p.s.entry ?? p.s.signalPrice!, ...p.s.tps!);
  return { items, panel, focusRange: pr.length ? [Math.min(...pr), Math.max(...pr)] : null, events: e.events.map(x => ({ id: x.id, type: x.type, text: x.text, time: x.time })), lastClosedT: b[n - 1][0] };
}
