export const ENGINE_JS = String.raw`
const LW = LightweightCharts;
const TZ = -new Date().getTimezoneOffset() * 60;
const UP = '#22ab94', DOWN = '#f23645';
const el = document.getElementById('chart'), cv = document.getElementById('draw'), ctx = cv.getContext('2d'), legend = document.getElementById('legend');
let type = 'candles', main = null, mainMarkers = null, insts = [], indDefs = [], scripts = {};
let planRange = null;
let drawings = [], tool = null, magnet = false, pending = null, selected = -1, awaitText = null;
let alerts = [], alertLines = [], label = '', tf = '', decimals = 2, ivSecs = 0, loadingMore = false, noMore = false, showCount = true;
let full = null, rpTimer = null, rpSpeed = 1, cmpSeries = null, cmpLabel = '';

function post(m) { window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m)); }

const chart = LW.createChart(el, {
  autoSize: true,
  layout: { attributionLogo: false, background: { type: 'solid', color: '#0f1117' }, textColor: '#9598a1', fontSize: 11,
    panes: { separatorColor: '#2a2e39', separatorHoverColor: '#363a45', enableResize: true } },
  grid: { vertLines: { color: '#191d28' }, horzLines: { color: '#191d28' } },
  crosshair: { mode: LW.CrosshairMode.Normal },
  rightPriceScale: { borderColor: '#2a2e39' },
  timeScale: { borderColor: '#2a2e39', timeVisible: true, secondsVisible: false, rightOffset: 10 },
});

// ---------- serie principal ----------
function heikin() { const o = []; bars.forEach((b, i) => { const c = (b.open + b.high + b.low + b.close) / 4; const op = i ? (o[i - 1].open + o[i - 1].close) / 2 : (b.open + b.close) / 2;
  o.push({ time: b.time, open: op, close: c, high: Math.max(b.high, op, c), low: Math.min(b.low, op, c) }); }); return o; }
function mainData() {
  if (type === 'line' || type === 'area' || type === 'baseline' || type === 'step') return bars.map(b => ({ time: b.time, value: b.close }));
  if (type === 'heikin') return heikin();
  return bars.map(b => ({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }));
}
function calcDecimals() { const p = bars.length ? bars[bars.length - 1].close : 1; decimals = p >= 50 ? 2 : p >= 2 ? 3 : p >= 0.1 ? 5 : p >= 0.001 ? 6 : 8; }
function buildMain() {
  if (main) chart.removeSeries(main);
  calcDecimals();
  const pf = { priceFormat: { type: 'price', precision: decimals, minMove: Math.pow(10, -decimals) },
    autoscaleInfoProvider: orig => { const r = orig(); if (r && planRange) { r.priceRange.minValue = Math.min(r.priceRange.minValue, planRange[0]); r.priceRange.maxValue = Math.max(r.priceRange.maxValue, planRange[1]); } return r; } };
  const c = { upColor: UP, downColor: DOWN, wickUpColor: UP, wickDownColor: DOWN, borderVisible: false };
  if (type === 'candles' || type === 'heikin') main = chart.addSeries(LW.CandlestickSeries, Object.assign(c, pf));
  else if (type === 'hollow') main = chart.addSeries(LW.CandlestickSeries, Object.assign(c, pf, { upColor: 'rgba(0,0,0,0)', borderVisible: true, borderUpColor: UP, borderDownColor: DOWN }));
  else if (type === 'bars') main = chart.addSeries(LW.BarSeries, Object.assign({ upColor: UP, downColor: DOWN, thinBars: false }, pf));
  else if (type === 'line') main = chart.addSeries(LW.LineSeries, Object.assign({ color: '#2962ff', lineWidth: 2 }, pf));
  else if (type === 'step') main = chart.addSeries(LW.LineSeries, Object.assign({ color: '#2962ff', lineWidth: 2, lineType: 1 }, pf));
  else if (type === 'area') main = chart.addSeries(LW.AreaSeries, Object.assign({ lineColor: '#2962ff', topColor: 'rgba(41,98,255,.4)', bottomColor: 'rgba(41,98,255,0)', lineWidth: 2 }, pf));
  else if (type === 'baseline') main = chart.addSeries(LW.BaselineSeries, Object.assign({ baseValue: { type: 'price', price: bars.length ? bars[0].close : 0 },
    topLineColor: UP, topFillColor1: 'rgba(34,171,148,.28)', topFillColor2: 'rgba(34,171,148,.05)', bottomLineColor: DOWN, bottomFillColor1: 'rgba(242,54,69,.05)', bottomFillColor2: 'rgba(242,54,69,.28)' }, pf));
  main.setData(mainData());
  mainMarkers = LW.createSeriesMarkers(main, []);
  drawAlerts(); refreshMarkers();
}

// ---------- scripts del usuario ----------
function runScript(code, params) {
  const plots = [], hlines = [], markers = [], strat = { entries: [], exits: [], risk: {} }, inputs = [];
  const palette = ['#2962ff', '#ff9800', '#e040fb', '#22ab94', '#f23645', '#00bcd4'];
  const api = { open: S.open, high: S.high, low: S.low, close: S.close, volume: S.volume, time: S.time, hl2: S.hl2, hlc3: S.hlc3, ohlc4: S.ohlc4, bars: bars,
    sma: sma, ema: ema, rma: rma, wma: wma, hma: hma, dema: dema, tema: tema, vwma: vwma, stdev: stdev, highest: highest, lowest: lowest, sum: sum, cum: cum, change: change, roc: roc,
    atr: atr, tr: trArr, rsi: rsi, vwap: vwap, stoch: stoch, crossover: crossover, crossunder: crossunder, shift: shift, ref: ref, map: map, series: series, nz: nz, adx: adx, linreg: linreg, pivots: pivots,
    input: (name, def) => { inputs.push({ name: name, def: def }); const v = params && params[name]; return v == null || v === '' || isNaN(+v) ? def : +v; },
    plot: (data, o) => { o = o || {}; plots.push({ type: o.style || 'line', data: data, color: o.color || palette[plots.length % palette.length], width: o.width || 1.5, last: o.last, colors: o.colors, lineType: o.lineType }); },
    hline: v => { hlines.push(v); },
    marker: (cond, o) => { o = o || {}; cond.forEach((c, i) => { if (c) markers.push({ i: i, pos: o.pos || 'belowBar', shape: o.shape || 'arrowUp', color: o.color || '#22ab94', text: o.text }); }); },
    entry: (cond, dir) => { strat.entries.push({ cond: cond, dir: dir || 'long' }); }, exit: cond => { strat.exits.push(cond); }, risk: o => { Object.assign(strat.risk, o || {}); },
    Math: Math };
  const names = Object.keys(api);
  const fn = new Function(...names, code);
  fn.apply(null, names.map(k => api[k]));
  const out = { plots: plots, hlines: hlines, markers: markers, inputs: inputs };
  if (strat.entries.length || strat.exits.length) out.strategy = strat;
  return out;
}

function backtest(st) {
  const n = bars.length, fee = (st.risk.fee || 0) / 100, sl = st.risk.sl, tp = st.risk.tp, trades = [];
  const longC = [], shortC = []; st.entries.forEach(e => (e.dir === 'short' ? shortC : longC).push(e.cond));
  const any = (arr, i) => arr.some(a => a[i]); let pos = null;
  const close = (i, price, reason) => { const g = pos.dir === 'long' ? price / pos.entry - 1 : pos.entry / price - 1; trades.push({ dir: pos.dir, i0: pos.i, i1: i, e: pos.entry, x: price, pnl: (g - 2 * fee) * 100, reason: reason }); pos = null; };
  for (let i = 1; i < n; i++) { let hitNow = false;
    if (pos) { const b = bars[i]; let hit = null;
      if (pos.dir === 'long') { if (sl && b.low <= pos.entry * (1 - sl / 100)) hit = pos.entry * (1 - sl / 100); else if (tp && b.high >= pos.entry * (1 + tp / 100)) hit = pos.entry * (1 + tp / 100); }
      else { if (sl && b.high >= pos.entry * (1 + sl / 100)) hit = pos.entry * (1 + sl / 100); else if (tp && b.low <= pos.entry * (1 - tp / 100)) hit = pos.entry * (1 - tp / 100); }
      if (hit != null) { close(i, hit, 'SL/TP'); hitNow = true; }
      else if (st.exits.some(a => a[i - 1])) close(i, b.open, 'salida');
      else if (pos.dir === 'long' && any(shortC, i - 1)) close(i, b.open, 'inversión');
      else if (pos.dir === 'short' && any(longC, i - 1)) close(i, b.open, 'inversión'); }
    if (!pos && !hitNow) { if (any(longC, i - 1)) pos = { dir: 'long', entry: bars[i].open, i: i }; else if (any(shortC, i - 1)) pos = { dir: 'short', entry: bars[i].open, i: i }; } }
  if (pos) close(n - 1, bars[n - 1].close, 'abierta');
  let eq = 1, peak = 1, dd = 0, gw = 0, gl = 0, wins = 0; trades.forEach(t => { eq *= 1 + t.pnl / 100; peak = Math.max(peak, eq); dd = Math.max(dd, (peak - eq) / peak * 100); if (t.pnl > 0) { wins++; gw += t.pnl; } else gl += -t.pnl; });
  const stats = { n: trades.length, wins: wins, wr: trades.length ? wins / trades.length * 100 : 0, net: (eq - 1) * 100, pf: gl ? gw / gl : (gw ? 999 : 0), dd: dd, avg: trades.length ? trades.reduce((a, t) => a + t.pnl, 0) / trades.length : 0, bh: n > 1 ? (bars[n - 1].close / bars[0].close - 1) * 100 : 0 };
  return { trades: trades, stats: stats };
}

// ---------- instancias de indicadores ----------
const isCustom = inst => inst.key.indexOf('custom:') === 0;
function instRun(inst) {
  if (isCustom(inst)) { const sc = scripts[inst.key.slice(7)]; if (!sc) return { plots: [] }; return runScript(sc.code, inst.params); }
  const d = IND[inst.key]; return d ? d.run(inst.params || {}) : { plots: [] };
}
function instPane(inst) { if (isCustom(inst)) { const sc = scripts[inst.key.slice(7)]; return !!(sc && sc.pane); } const d = IND[inst.key]; return !!(d && d.pane); }
function makeSeries(pl, pane) {
  const common = { priceLineVisible: false, lastValueVisible: pl.last !== false, crosshairMarkerVisible: false };
  if (pl.priceFormat) common.priceFormat = pl.priceFormat;
  if (pl.type === 'hist') { const o = { priceLineVisible: false, lastValueVisible: false }; if (pl.priceFormat) o.priceFormat = pl.priceFormat; if (pl.scaleId) o.priceScaleId = pl.scaleId; if (pl.color) o.color = pl.color;
    const s = chart.addSeries(LW.HistogramSeries, o, pane); if (pl.scaleId === 'vol') chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } }); return s; }
  if (pl.type === 'dots') return chart.addSeries(LW.LineSeries, Object.assign({ color: pl.color || '#e040fb', lineVisible: false, pointMarkersVisible: true, pointMarkersRadius: 2 }, common, { lastValueVisible: false }), pane);
  if (pl.type === 'area') return chart.addSeries(LW.AreaSeries, Object.assign({ lineColor: pl.color, topColor: pl.color + '55', bottomColor: pl.color + '00', lineWidth: pl.width || 1.5 }, common), pane);
  return chart.addSeries(LW.LineSeries, Object.assign({ color: pl.color, lineWidth: pl.width || 1.5, lineStyle: pl.style || 0, lineType: pl.lineType || 0 }, common), pane);
}
function plotData(pl) { const d = pl.data || [], out = [];
  for (let i = 0; i < bars.length; i++) { const v = d[i], t = bars[i].time; if (!isN(v)) { out.push({ time: t }); continue; } const p = { time: t, value: v }; const c = pl.colors && pl.colors[i]; if (c) p.color = c; out.push(p); }
  return out; }
function mountInst(inst, res, pane) {
  inst.res = res; inst.series = []; inst.hl = [];
  (res.plots || []).forEach(pl => { const s = makeSeries(pl, pane); s.setData(plotData(pl)); inst.series.push(s); });
  if (res.hlines && inst.series[0]) res.hlines.forEach(v => { inst.hl.push(inst.series[0].createPriceLine({ price: v, color: '#787b86', lineStyle: 2, lineWidth: 1, axisLabelVisible: false })); });
  if (res.strategy) inst.bt = backtest(res.strategy);
}
function buildIndicators() {
  insts.forEach(i => (i.series || []).forEach(s => { try { chart.removeSeries(s); } catch (e) {} })); insts = [];
  while (chart.panes().length > 1) { try { chart.removePane(chart.panes().length - 1); } catch (e) { break; } }
  syncS(); let pane = 1;
  indDefs.forEach(d => { const inst = Object.assign({}, d); let res;
    try { res = instRun(inst); } catch (e) { post({ type: 'indError', id: d.id, message: String(e && e.message || e) }); res = { plots: [] }; }
    const p = instPane(inst) && res.plots.length ? pane++ : 0; mountInst(inst, res, p); insts.push(inst); });
  chart.panes().forEach((p, i) => { if (i > 0) p.setHeight(110); });
  refreshMarkers(); postBacktest();
}
function updateInsts() {
  insts.forEach(inst => { let r; try { r = instRun(inst); } catch (e) { return; } inst.res = r; if (r.strategy) inst.bt = backtest(r.strategy);
    const i = bars.length - 1; (r.plots || []).forEach((pl, k) => { const s = inst.series[k]; if (!s) return; const v = pl.data[i]; const p = { time: bars[i].time };
      if (isN(v)) { p.value = v; const c = pl.colors && pl.colors[i]; if (c) p.color = c; } s.update(p); }); });
  refreshMarkers();
}
function refreshInsts() {
  syncS(); insts.forEach(inst => { let r; try { r = instRun(inst); } catch (e) { return; } inst.res = r; if (r.strategy) inst.bt = backtest(r.strategy);
    (r.plots || []).forEach((pl, k) => { const s = inst.series[k]; if (s) s.setData(plotData(pl)); }); });
  refreshMarkers();
}
function refreshMarkers() {
  if (!mainMarkers) return; const list = [];
  insts.forEach(inst => { const r = inst.res || {};
    (r.markers || []).forEach(m => { if (bars[m.i]) list.push({ time: bars[m.i].time, position: m.pos, shape: m.shape, color: m.color, text: m.text || '' }); });
    if (inst.bt) inst.bt.trades.forEach(t => { const lg = t.dir === 'long';
      if (bars[t.i0]) list.push({ time: bars[t.i0].time, position: lg ? 'belowBar' : 'aboveBar', shape: lg ? 'arrowUp' : 'arrowDown', color: lg ? UP : DOWN, text: lg ? 'L' : 'S' });
      if (bars[t.i1] && t.reason !== 'abierta') list.push({ time: bars[t.i1].time, position: lg ? 'aboveBar' : 'belowBar', shape: 'circle', color: '#f7c548', text: (t.pnl >= 0 ? '+' : '') + t.pnl.toFixed(1) + '%' }); }); });
  list.sort((a, b) => a.time - b.time); try { mainMarkers.setMarkers(list.slice(-500)); } catch (e) {}
}
function postBacktest() {
  const list = insts.filter(i => i.bt).map(i => ({ id: i.id, name: i.label || i.key, stats: i.bt.stats, trades: i.bt.trades.slice(-30).map(t => ({ dir: t.dir, e: t.e, x: t.x, pnl: t.pnl, reason: t.reason, t0: bars[t.i0] ? bars[t.i0].time - TZ : 0, t1: bars[t.i1] ? bars[t.i1].time - TZ : 0 })) }));
  post({ type: 'backtest', list: list });
}
function checkSignals() {
  const n = bars.length; if (n < 3) return;
  insts.forEach(inst => { const st = inst.res && inst.res.strategy; if (!st) return; const i = n - 2, key = bars[i].time; if (inst.sigBar === key) return; inst.sigBar = key;
    st.entries.forEach(e => { if (e.cond[i]) post({ type: 'signal', name: inst.label || inst.key, kind: e.dir, price: bars[n - 1].open, sym: label }); });
    st.exits.forEach(c => { if (c[i]) post({ type: 'signal', name: inst.label || inst.key, kind: 'exit', price: bars[n - 1].open, sym: label }); }); });
}
function testScript(m) {
  try { syncS(); const r = runScript(m.code, m.params || {}); let bt = null; if (r.strategy) bt = backtest(r.strategy);
    post({ type: 'scriptTest', ok: true, inputs: r.inputs, plots: r.plots.length, markers: r.markers.length, stats: bt && bt.stats });
  } catch (e) { post({ type: 'scriptTest', ok: false, error: String(e && e.message || e) }); }
}

// ---------- alertas, leyenda ----------
function drawAlerts() {
  alertLines.forEach(l => { try { main.removePriceLine(l); } catch (e) {} }); alertLines = [];
  if (!main) return;
  alerts.forEach(a => alertLines.push(main.createPriceLine({ price: a.price, color: '#ff9800', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'Alerta' })));
}
const f = v => v == null ? '—' : Number(v).toFixed(decimals);
function fmtVol(v) { return v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(2) + 'K' : v.toFixed(2); }
function idxOf(t) { let lo = 0, hi = bars.length - 1; if (hi < 0) return -1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (bars[m].time <= t) lo = m; else hi = m - 1; } return bars[lo].time === t ? lo : -1; }
function showLegend(idx) {
  if (idx == null || idx < 0 || !bars[idx]) idx = bars.length - 1; const b = bars[idx];
  if (!b) { legend.innerHTML = '<b>' + label + '</b> · ' + tf; return; }
  const prev = bars[idx - 1]; const ch = prev ? b.close - prev.close : 0; const pc = prev ? ch / prev.close * 100 : 0; const col = ch >= 0 ? UP : DOWN;
  let h = '<b>' + label + '</b> · ' + tf + (cmpLabel ? ' <i style="color:#e040fb">vs ' + cmpLabel + '</i>' : '') + (full ? ' <i style="color:#ff9800">REPLAY</i>' : '') + '<br><span>O</span><i style="color:' + col + '">' + f(b.open) + '</i> <span>H</span><i style="color:' + col + '">' + f(b.high) +
    '</i> <span>L</span><i style="color:' + col + '">' + f(b.low) + '</i> <span>C</span><i style="color:' + col + '">' + f(b.close) + '</i> <i style="color:' + col + '">' + (ch >= 0 ? '+' : '') + f(ch) + ' (' + pc.toFixed(2) + '%)</i>' + (b.volume ? ' <span>Vol</span><i>' + fmtVol(b.volume) + '</i>' : '');
  const parts = insts.slice(0, 8).map(inst => { const r = inst.res; if (!r || !r.plots || !r.plots.length) return null; const pl = r.plots.find(p => p.type !== 'hist') || r.plots[0]; const v = pl.data[idx];
    return '<i style="color:' + (pl.color || '#d1d4dc') + '">' + (inst.label || inst.key) + ' ' + (isN(v) ? (inst.series && instPane(inst) ? Number(v).toFixed(2) : f(v)) : '—') + '</i>'; }).filter(Boolean);
  if (parts.length) h += '<br>' + parts.join(' ');
  legend.innerHTML = h;
}
chart.subscribeCrosshairMove(p => { if (!p || !p.time) return showLegend(); showLegend(idxOf(p.time)); });

// ---------- dibujos ----------
function step() { const n = bars.length; return n > 1 ? bars[n - 1].time - bars[n - 2].time : 60; }
function t2l(t) { const n = bars.length; if (!n) return null; const s = step();
  if (t >= bars[n - 1].time) return n - 1 + (t - bars[n - 1].time) / s; if (t <= bars[0].time) return (t - bars[0].time) / s;
  let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (bars[m].time <= t) lo = m; else hi = m; }
  return lo + (t - bars[lo].time) / (bars[hi].time - bars[lo].time); }
function l2t(l) { const n = bars.length, s = step(); if (l >= n - 1) return bars[n - 1].time + (l - (n - 1)) * s; if (l <= 0) return bars[0].time + l * s;
  const i = Math.floor(l); return bars[i].time + (l - i) * (bars[i + 1].time - bars[i].time); }
function toXY(p) { const l = t2l(p.t); const x = l == null ? null : chart.timeScale().logicalToCoordinate(l); const y = main.priceToCoordinate(p.p); return { x, y }; }
function fromXY(x, y) { const l = chart.timeScale().coordinateToLogical(x); let p = main.coordinateToPrice(y); let t = l2t(l);
  if (magnet) { const i = Math.max(0, Math.min(bars.length - 1, Math.round(l))); const b = bars[i];
    if (b) { t = b.time; p = [b.open, b.high, b.low, b.close].reduce((a, c) => Math.abs(c - p) < Math.abs(a - p) ? c : a); } }
  return { t, p }; }
const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618];
const FIBC = ['#787b86', '#f23645', '#ff9800', '#4caf50', '#089981', '#00bcd4', '#787b86', '#2962ff'];
function paneW() { return el.clientWidth - chart.priceScale('right').width(); }
function paneH() { return chart.panes()[0].getHeight(); }
function render() {
  const dpr = window.devicePixelRatio || 1; const W = el.clientWidth, H = el.clientHeight;
  if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  if (!main || !bars.length) return requestAnimationFrame(render);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, paneW(), paneH()); ctx.clip();
  const all = pending ? drawings.concat([pending]) : drawings;
  all.forEach((d, i) => { try { drawOne(d, i === selected); } catch (e) {} });
  ctx.restore(); requestAnimationFrame(render);
}
function drawOne(d, sel) {
  const W = paneW(); ctx.lineWidth = sel ? 2.5 : 1.5; ctx.strokeStyle = d.color || '#2962ff'; ctx.fillStyle = ctx.strokeStyle; ctx.font = '11px -apple-system,Roboto,sans-serif';
  const a = toXY(d.a), b = d.b ? toXY(d.b) : null;
  if (a.y == null) return;
  const seg = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  if (d.k === 'hline') { seg(0, a.y, W, a.y); ctx.fillText((d.label ? d.label + ' ' : '') + f(d.a.p), 4, a.y - 4); }
  else if (d.k === 'vline') { seg(a.x, 0, a.x, paneH()); }
  else if (d.k === 'hray') { seg(a.x, a.y, W, a.y); ctx.fillText(f(d.a.p), a.x + 4, a.y - 4); }
  else if (d.k === 'text') { ctx.font = '13px -apple-system,Roboto,sans-serif'; const tw = ctx.measureText(d.text).width + 12; ctx.fillStyle = 'rgba(15,17,23,.85)'; ctx.fillRect(a.x, a.y - 18, tw, 22); ctx.strokeRect(a.x, a.y - 18, tw, 22); ctx.fillStyle = d.color || '#fff'; ctx.fillText(d.text, a.x + 6, a.y - 2); }
  else if (d.k === 'plan') drawPlan(d, a, W);
  else if (d.k === 'tag') { ctx.font = 'bold 10px -apple-system,Roboto,sans-serif'; ctx.fillStyle = d.color || '#facc15'; ctx.fillText(d.text, a.x - 6, a.y + (d.below ? 12 : -5)); }
  else if (d.k === 'seg' && b) { ctx.lineWidth = 1.3; if (d.dash) ctx.setLineDash([6, 4]); seg(a.x, a.y, b.x, b.y); ctx.setLineDash([]); if (d.label) { ctx.font = 'bold 10px -apple-system,Roboto,sans-serif'; ctx.fillStyle = d.color; ctx.fillText(d.label, Math.max(4, Math.min(a.x, b.x) + 4), a.y - 3); } }
  else if (!b || b.y == null) return;
  else if (d.k === 'trend') seg(a.x, a.y, b.x, b.y);
  else if (d.k === 'arrow') { seg(a.x, a.y, b.x, b.y); const ang = Math.atan2(b.y - a.y, b.x - a.x); ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - 12 * Math.cos(ang - .4), b.y - 12 * Math.sin(ang - .4)); ctx.lineTo(b.x - 12 * Math.cos(ang + .4), b.y - 12 * Math.sin(ang + .4)); ctx.closePath(); ctx.fill(); }
  else if (d.k === 'ray' || d.k === 'ext') { const dx = b.x - a.x, dy = b.y - a.y; const k = 1e4; seg(d.k === 'ext' ? a.x - dx * k : a.x, d.k === 'ext' ? a.y - dy * k : a.y, a.x + dx * k, a.y + dy * k); if (d.label) ctx.fillText(d.label, Math.min(b.x + 4, W - 90), b.y - 6); }
  else if (d.k === 'rect') { ctx.globalAlpha = d.alpha || .15; ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); ctx.globalAlpha = 1; ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y); if (d.label) { ctx.fillStyle = d.color || '#9c27b0'; ctx.font = 'bold 11px -apple-system,Roboto,sans-serif'; ctx.fillText(d.label, Math.max(4, Math.min(a.x, b.x) + 4), Math.min(a.y, b.y) + 13); } }
  else if (d.k === 'fib') { const x1 = Math.min(a.x, b.x);
    if (d.lv) { const pp = lv => d.b.p + (d.a.p - d.b.p) * lv; const g1 = main.priceToCoordinate(pp(0.618)), g2 = main.priceToCoordinate(pp(0.65));
      if (g1 != null && g2 != null) { ctx.fillStyle = 'rgba(255,193,7,.22)'; ctx.fillRect(x1, Math.min(g1, g2), W - x1, Math.abs(g2 - g1)); } }
    (d.lv || FIB).forEach((lv, i) => { const p = d.b.p + (d.a.p - d.b.p) * lv; const y = main.priceToCoordinate(p); if (y == null) return; const col = d.lv ? (FIBC[FIB.indexOf(lv)] || '#787b86') : FIBC[i]; ctx.strokeStyle = ctx.fillStyle = col;
      ctx.lineWidth = d.lv && (lv === 0.382 || lv === 0.5 || lv === 0.618) ? 2 : 1.2; seg(x1, y, W, y); ctx.fillText(lv + (lv === 0.618 && d.lv ? ' (zona dorada) ' : ' ') + '(' + f(p) + ')', x1 + 3, y - 3); });
    ctx.strokeStyle = '#787b86'; ctx.setLineDash([4, 4]); seg(a.x, a.y, b.x, b.y); ctx.setLineDash([]); }
  else if (d.k === 'measure') { const up = d.b.p >= d.a.p; const c = up ? '41,98,255' : '242,54,69'; ctx.fillStyle = 'rgba(' + c + ',.2)'; ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    ctx.strokeStyle = 'rgb(' + c + ')'; seg((a.x + b.x) / 2, a.y, (a.x + b.x) / 2, b.y); seg(a.x, (a.y + b.y) / 2, b.x, (a.y + b.y) / 2);
    const diff = d.b.p - d.a.p, pc = diff / d.a.p * 100, nb = Math.round(t2l(d.b.t) - t2l(d.a.t));
    const txt = f(diff) + ' (' + pc.toFixed(2) + '%) · ' + nb + ' velas'; const tw = ctx.measureText(txt).width + 12; const bx = (a.x + b.x) / 2 - tw / 2, by = Math.max(a.y, b.y) + 6;
    ctx.fillStyle = 'rgb(' + c + ')'; ctx.fillRect(bx, by, tw, 18); ctx.fillStyle = '#fff'; ctx.fillText(txt, bx + 6, by + 13); }
  else if (d.k === 'long' || d.k === 'short') {
    const r = d.r || 1; const stopP = d.a.p - (d.b.p - d.a.p) / r; const ys = main.priceToCoordinate(stopP); const x2 = Math.max(b.x, a.x + 40);
    ctx.fillStyle = 'rgba(34,171,148,.22)'; ctx.fillRect(a.x, Math.min(a.y, b.y), x2 - a.x, Math.abs(b.y - a.y));
    ctx.fillStyle = 'rgba(242,54,69,.22)'; ctx.fillRect(a.x, Math.min(a.y, ys), x2 - a.x, Math.abs(ys - a.y));
    ctx.strokeStyle = '#787b86'; seg(a.x, a.y, x2, a.y);
    ctx.fillStyle = '#e0e3eb'; const tp = Math.abs((d.b.p - d.a.p) / d.a.p * 100), sl = Math.abs((stopP - d.a.p) / d.a.p * 100);
    ctx.fillText('TP ' + f(d.b.p) + ' (' + tp.toFixed(2) + '%)', a.x + 4, b.y + (b.y < a.y ? 13 : -4));
    ctx.fillText('SL ' + f(stopP) + ' (' + sl.toFixed(2) + '%)', a.x + 4, ys + (ys > a.y ? -4 : 13));
    ctx.fillText((d.k === 'long' ? 'Largo' : 'Corto') + ' R:R ' + r.toFixed(2), a.x + 4, a.y - 4); }
  if (sel) { [a, b].forEach(p => { if (p && p.x != null) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fill(); } }); }
}
function drawPlan(d, a, W) {
  const tps = d.tps || []; if (!tps.length || a.x == null) return;
  const long = tps[0] > d.a.p; const x1 = a.x; let x2 = chart.timeScale().logicalToCoordinate((t2l(d.a.t) || 0) + (d.len || 44)); if (x2 == null || x2 > W - 2) x2 = W - 2; if (x2 < x1 + 60) x2 = Math.min(W - 2, x1 + 60);
  const Y = p => main.priceToCoordinate(p); const ye = Y(d.a.p), ys = Y(d.stop); if (ye == null || ys == null) return;
  const box = (ya, yb, col) => { ctx.fillStyle = col; ctx.fillRect(x1, Math.min(ya, yb), x2 - x1, Math.abs(yb - ya)); };
  ctx.save(); if (d.pending) ctx.globalAlpha = .62;
  box(ye, ys, 'rgba(239,68,68,.22)');
  const GR = ['rgba(134,239,172,.20)', 'rgba(34,197,94,.23)', 'rgba(21,128,61,.28)']; let prev = ye; let top = Math.min(ye, ys);
  tps.forEach((tp, i) => { const y = Y(tp); if (y == null) return; box(prev, y, GR[i] || GR[2]); prev = y; top = Math.min(top, y); });
  const risk = Math.abs(d.a.p - d.stop) || 1;
  ctx.restore(); ctx.font = 'bold 10px -apple-system,Roboto,sans-serif';
  const pill = (txt, x, y, col) => { const w = ctx.measureText(txt).width + 8; const px = Math.min(x, x2 - w - 2); ctx.fillStyle = 'rgba(15,17,23,.82)'; ctx.fillRect(px, y - 11, w, 14); ctx.fillStyle = col; ctx.fillText(txt, px + 4, y); };
  const line = (p, col, txt, below) => { const y = Y(p); if (y == null) return; ctx.strokeStyle = col; ctx.lineWidth = 1.5; if (d.pending) ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.setLineDash([]); pill(txt, x1 + 2, below ? y + 13 : y - 2, col); };
  const pc = p => ((p - d.a.p) / d.a.p * 100);
  line(d.a.p, '#3b82f6', 'Entrada ' + f(d.a.p), !long);
  line(d.stop, '#ef4444', 'SL ' + f(d.stop) + ' (' + pc(d.stop).toFixed(1) + '%)', long);
  const TC = ['#86efac', '#22c55e', '#15803d'];
  tps.forEach((tp, i) => line(tp, TC[i] || TC[2], 'TP' + (i + 1) + ' ' + f(tp) + ' · ' + (pc(tp) >= 0 ? '+' : '') + pc(tp).toFixed(1) + '% · ' + (Math.abs(tp - d.a.p) / risk).toFixed(1) + 'R' + ((d.hit || [])[i] ? ' ✓' : ''), !long));
  if (d.tag) { ctx.font = 'bold 11px -apple-system,Roboto,sans-serif'; const tw = ctx.measureText(d.tag).width + 12; const ty = top > 44 ? top - 40 : top + 16; ctx.fillStyle = d.pending ? '#ff9800' : long ? '#22ab94' : '#f23645'; ctx.fillRect(x1, ty, Math.min(tw, W - x1 - 2), 20); ctx.fillStyle = '#fff'; ctx.fillText(d.tag, x1 + 6, ty + 14); }
  ctx.lineWidth = 1.5; ctx.font = '11px -apple-system,Roboto,sans-serif';
}
const ONE = { hline: 1, vline: 1, hray: 1, text: 1 };
function distSeg(px, py, x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1; const l = dx * dx + dy * dy; let t = l ? ((px - x1) * dx + (py - y1) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - x1 - t * dx, py - y1 - t * dy); }
function hit(x, y) {
  for (let i = drawings.length - 1; i >= 0; i--) { const d = drawings[i]; const a = toXY(d.a), b = d.b ? toXY(d.b) : null; let dd = 1e9;
    if (d.k === 'hline') dd = Math.abs(y - a.y); else if (d.k === 'vline') dd = Math.abs(x - a.x); else if (d.k === 'hray') dd = x >= a.x - 10 ? Math.abs(y - a.y) : 1e9;
    else if (d.k === 'text') dd = (x >= a.x - 6 && x <= a.x + 150 && y >= a.y - 24 && y <= a.y + 6) ? 0 : 1e9;
    else if (b) { const inBox = x >= Math.min(a.x, b.x) - 8 && x <= Math.max(a.x, b.x, a.x + 40) + 8 && y >= Math.min(a.y, b.y) - 8 && y <= Math.max(a.y, b.y) + 8;
      if (d.k === 'trend' || d.k === 'ray' || d.k === 'ext' || d.k === 'arrow') dd = distSeg(x, y, a.x, a.y, b.x, b.y); else dd = inBox ? 0 : 1e9; }
    if (dd < 14) return i; }
  return -1;
}
function saveDrawings() { post({ type: 'drawings', drawings: drawings.filter(d => !d.ida) }); }
chart.subscribeClick(p => { if (tool || !p.point) return; selected = hit(p.point.x, p.point.y); post({ type: 'selected', index: selected }); });
let down = null;
cv.addEventListener('pointerdown', e => { if (!tool) return; e.preventDefault(); const pt = fromXY(e.offsetX, e.offsetY);
  if (ONE[tool]) { pending = { k: tool, a: pt, color: tool === 'hline' ? '#ff9800' : '#2962ff' }; down = { x: e.offsetX, y: e.offsetY }; return; }
  if (pending && pending.wait) { pending.b = pt; pending.wait = false; down = { x: e.offsetX, y: e.offsetY, second: true }; return; }
  pending = { k: tool, a: pt, b: pt, color: tool === 'rect' ? '#9c27b0' : '#2962ff' }; down = { x: e.offsetX, y: e.offsetY }; });
cv.addEventListener('pointermove', e => { if (!tool || !pending || !down) return; const pt = fromXY(e.offsetX, e.offsetY); if (ONE[tool]) pending.a = pt; else pending.b = pt; });
cv.addEventListener('pointerup', e => { if (!tool || !pending || !down) return; const moved = Math.hypot(e.offsetX - down.x, e.offsetY - down.y) > 10;
  if (!ONE[tool] && !moved && !down.second) { pending.wait = true; down = null; return; }
  delete pending.wait;
  if (tool === 'text') { awaitText = pending; pending = null; down = null; setTool(null); post({ type: 'tool', tool: null }); post({ type: 'askText' }); return; }
  drawings.push(pending); pending = null; down = null; selected = drawings.length - 1;
  saveDrawings(); post({ type: 'selected', index: selected }); setTool(null); post({ type: 'tool', tool: null }); });
function setTool(t) { tool = t; pending = null; cv.style.pointerEvents = t ? 'auto' : 'none'; }

// ---------- opciones, historial, cuenta atrás ----------
function applyOpts(o) {
  if (o.scale != null) chart.priceScale('right').applyOptions({ mode: o.scale === 'log' ? 1 : o.scale === 'pct' ? 2 : 0 });
  if (o.grid != null) chart.applyOptions({ grid: { vertLines: { color: o.grid ? '#191d28' : 'rgba(0,0,0,0)' }, horzLines: { color: o.grid ? '#191d28' : 'rgba(0,0,0,0)' } } });
  if (o.countdown != null) { showCount = !!o.countdown; if (!showCount) document.getElementById('cd').style.display = 'none'; }
}
chart.timeScale().subscribeVisibleLogicalRangeChange(r => { if (!r || !bars.length || loadingMore || noMore || full || r.from > 15) return; loadingMore = true; post({ type: 'needMore', before: bars[0].time - TZ }); });
setInterval(() => { const cd = document.getElementById('cd'); if (!showCount || !ivSecs || !bars.length || ivSecs > 86400 || full) { cd.style.display = 'none'; return; }
  const left = bars[bars.length - 1].time + ivSecs - (Date.now() / 1000 + TZ); if (left < 0 || left > ivSecs) { cd.style.display = 'none'; return; }
  const h = Math.floor(left / 3600), m = Math.floor(left % 3600 / 60), s = Math.floor(left % 60); const p = n => String(n).padStart(2, '0');
  cd.textContent = (h ? p(h) + ':' : '') + p(m) + ':' + p(s); cd.style.display = 'block'; }, 1000);

// ---------- replay ----------
function rpPost() { post({ type: 'replay', on: !!full, idx: full ? bars.length - 1 : 0, total: full ? full.length : 0, playing: !!rpTimer }); }
function rpStart(back) { if (full || bars.length < 60) return; full = bars.slice(); const idx = Math.max(30, full.length - (back || 100)); bars = full.slice(0, idx + 1); syncS(); main.setData(mainData()); refreshInsts(); chart.timeScale().scrollToRealTime(); showLegend(); rpPost(); }
function rpPlay(on, speed) { clearInterval(rpTimer); rpTimer = null; if (speed) rpSpeed = speed; if (on && full) rpTimer = setInterval(() => rpStep(1), 1000 / rpSpeed); rpPost(); }
function rpStep(d) { if (!full) return; const cur = bars.length - 1, ni = Math.max(20, Math.min(full.length - 1, cur + d));
  if (ni === cur) { if (d > 0) rpPlay(false); return; }
  if (d === 1 && ni === cur + 1) { bars.push(full[ni]); syncS(); const md = mainData(); main.update(md[md.length - 1]); updateInsts(); }
  else { bars = full.slice(0, ni + 1); syncS(); main.setData(mainData()); refreshInsts(); }
  showLegend(); rpPost(); }
function rpStop() { if (!full) return; clearInterval(rpTimer); rpTimer = null; bars = full; full = null; syncS(); main.setData(mainData()); refreshInsts(); chart.timeScale().scrollToRealTime(); showLegend(); rpPost(); }

// ---------- comparar, snapshot, niveles IA ----------
function setCompare(m) { if (cmpSeries) { try { chart.removeSeries(cmpSeries); } catch (e) {} cmpSeries = null; } cmpLabel = '';
  if (m.bars && m.bars.length && bars.length) { const cb = m.bars.map(b => ({ time: b.time + TZ, close: b.close })); const map2 = {}; cb.forEach(c => { map2[c.time] = c.close; });
    const first = bars.find(b => map2[b.time] != null); if (first) { const c0 = map2[first.time], base = first.close;
      cmpSeries = chart.addSeries(LW.LineSeries, { color: '#e040fb', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: true, crosshairMarkerVisible: false }, 0);
      cmpSeries.setData(cb.filter(c => c.time >= first.time).map(c => ({ time: c.time, value: c.close / c0 * base }))); cmpLabel = m.label || ''; } }
  showLegend(); }
function snapshot(m) { const n = bars.length, k = Math.min(m.count || 150, n);
  const sl = bars.slice(n - k).map(b => [b.time - TZ, +b.open.toPrecision(7), +b.high.toPrecision(7), +b.low.toPrecision(7), +b.close.toPrecision(7), Math.round(b.volume || 0)]);
  const ind = insts.map(i => { const r = i.res; if (!r || !r.plots || !r.plots.length) return null; const vals = r.plots.filter(p => p.type !== 'hist' || r.plots.length === 1).map(p => { const v = p.data[n - 1]; return isN(v) ? +(+v).toPrecision(6) : null; }); return { name: i.label || i.key, values: vals }; }).filter(Boolean);
  let image = null;
  if (m.image) { try { const c = chart.takeScreenshot(true); const out = document.createElement('canvas'); const sc = Math.min(1, 900 / c.width); out.width = c.width * sc; out.height = c.height * sc; const x = out.getContext('2d'); x.fillStyle = '#0f1117'; x.fillRect(0, 0, out.width, out.height); x.drawImage(c, 0, 0, out.width, out.height); x.drawImage(cv, 0, 0, out.width, out.height); image = out.toDataURL('image/jpeg', 0.72); } catch (e) {} }
  post({ type: 'snapshot', reqId: m.reqId, bars: sl, ind: ind, image: image, label: label, tf: tf, decimals: decimals }); }

// ---------- comandos ----------
window.cmd = m => {
  try {
    if (m.type === 'init') { rpStop(); clearInterval(rpTimer); ivSecs = m.ivSecs || 0; loadingMore = false; noMore = false; applyOpts(m.opts || {}); label = m.label; tf = m.tf; type = m.chartType; indDefs = m.inds || []; scripts = m.scripts || {};
      drawings = m.drawings || []; alerts = m.alerts || []; magnet = !!m.magnet; selected = -1; setCompare({});
      bars = m.bars.map(b => Object.assign({}, b, { time: b.time + TZ })); syncS(); buildMain(); buildIndicators();
      chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, bars.length - 120), to: bars.length + 8 });
      showLegend(); document.getElementById('load').style.display = 'none'; rpPost(); }
    else if (m.type === 'loading') { document.getElementById('load').style.display = 'flex'; document.getElementById('load').textContent = m.text || 'Cargando…'; }
    else if (m.type === 'tick') { if (full || !bars.length) return; const b = Object.assign({}, m.bar, { time: m.bar.time + TZ });
      const last = bars[bars.length - 1]; if (b.time < last.time) return; const isNew = b.time > last.time; if (!isNew) bars[bars.length - 1] = b; else bars.push(b);
      syncS(); const md = mainData(); main.update(md[md.length - 1]); updateInsts(); showLegend(); if (isNew) { post({ type: 'newBar' }); checkSignals(); } }
    else if (m.type === 'setInds') { indDefs = m.inds || []; scripts = m.scripts || {}; if (bars.length) { buildIndicators(); showLegend(); } }
    else if (m.type === 'chartType') { type = m.chartType; buildMain(); }
    else if (m.type === 'opts') applyOpts(m.opts);
    else if (m.type === 'prepend') { if (full) return; if (!m.bars.length) { noMore = true; loadingMore = false; return; }
      const old = chart.timeScale().getVisibleLogicalRange(); const add = m.bars.map(b => Object.assign({}, b, { time: b.time + TZ })).filter(b => b.time < bars[0].time);
      if (!add.length) { noMore = true; loadingMore = false; return; } bars = add.concat(bars); syncS(); main.setData(mainData()); buildIndicators();
      if (old) chart.timeScale().setVisibleLogicalRange({ from: old.from + add.length, to: old.to + add.length }); loadingMore = false; }
    else if (m.type === 'tool') setTool(m.tool);
    else if (m.type === 'magnet') magnet = m.on;
    else if (m.type === 'alerts') { alerts = m.alerts; drawAlerts(); }
    else if (m.type === 'deleteSelected') { if (selected >= 0) { drawings.splice(selected, 1); selected = -1; saveDrawings(); post({ type: 'selected', index: -1 }); } }
    else if (m.type === 'undo') { drawings.pop(); selected = -1; saveDrawings(); post({ type: 'selected', index: -1 }); }
    else if (m.type === 'clearDrawings') { drawings = []; selected = -1; saveDrawings(); post({ type: 'selected', index: -1 }); }
    else if (m.type === 'rr') { const d = drawings[selected]; if (d && (d.k === 'long' || d.k === 'short')) { d.r = m.r; saveDrawings(); } }
    else if (m.type === 'color') { const d = drawings[selected]; if (d) { d.color = m.color; saveDrawings(); } }
    else if (m.type === 'addText') { if (awaitText && m.text) { awaitText.text = m.text; drawings.push(awaitText); selected = drawings.length - 1; saveDrawings(); post({ type: 'selected', index: selected }); } awaitText = null; }
    else if (m.type === 'addLevels') { drawings = drawings.filter(d => !d.ai); const t = bars[bars.length - 1].time; (m.levels || []).forEach(l => drawings.push({ k: 'hline', a: { t: t, p: l.p }, color: l.color || '#ff9800', label: l.label || '', ai: true })); saveDrawings(); }
    else if (m.type === 'drawAI') { drawings = drawings.filter(d => !d.ai); const n = bars.length; if (n < 2) return; const base = n - (m.win || n); const T = i => l2t(base + Math.round(i));
      (m.levels || []).forEach(l => drawings.push({ k: 'hline', a: { t: bars[n - 1].time, p: l.p }, color: l.color || '#ff9800', label: l.label || '', ai: true }));
      (m.zones || []).forEach(z => drawings.push({ k: 'rect', a: { t: T(z.i), p: z.hi }, b: { t: l2t(n - 1 + 30), p: z.lo }, color: z.color || '#9c27b0', alpha: .18, label: z.label || '', ai: true }));
      (m.marks || []).forEach(k => { if (k.p2 != null) drawings.push({ k: 'rect', a: { t: T(k.i || 0), p: Math.max(k.p, k.p2) }, b: { t: l2t(n - 1 + 30), p: Math.min(k.p, k.p2) }, color: k.color, alpha: .2, label: k.label, ai: true }); else drawings.push({ k: 'hline', a: { t: bars[n - 1].time, p: k.p }, color: k.color, label: k.label, ai: true }); });
      (m.trend || []).forEach(t => drawings.push({ k: 'ray', a: { t: T(t.a.i), p: t.a.p }, b: { t: T(t.b.i), p: t.b.p }, color: t.color || '#ffeb3b', label: t.label || '', ai: true }));
      if (m.fib) drawings.push({ k: 'fib', a: { t: T(m.fib.a.i), p: m.fib.a.p }, b: { t: T(m.fib.b.i), p: m.fib.b.p }, lv: [0, 0.382, 0.5, 0.618, 0.786, 1], color: '#ffc107', ai: true });
      if (m.plan) drawings.push({ k: 'plan', a: { t: bars[n - 1].time, p: m.plan.entry }, stop: m.plan.stop, tps: m.plan.tps, tag: m.plan.tag || '', pending: !!m.plan.pending, len: 44, color: '#22ab94', ai: true });
      planRange = null; if (m.plan) { const ps = [m.plan.entry, m.plan.stop].concat(m.plan.tps); const pad = (Math.max.apply(null, ps) - Math.min.apply(null, ps)) * 0.08; planRange = [Math.min.apply(null, ps) - pad, Math.max.apply(null, ps) + pad]; chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - 70), to: n + 50 }); chart.priceScale('right').applyOptions({ autoScale: true }); }
      saveDrawings(); }
    else if (m.type === 'drawIDA') { drawings = drawings.filter(d => !d.ida); const n = bars.length; if (n < 2) return;
      (m.items || []).forEach(it => { const d = Object.assign({ ida: true }, it); d.a = { t: d.a.t + TZ, p: d.a.p }; if (d.b) d.b = { t: d.ext != null ? l2t(n - 1 + d.ext) : d.b.t + TZ, p: d.b.p }; if (d.k === 'plan') d.color = '#22ab94'; drawings.push(d); });
      planRange = null; const fr = m.focus; if (fr) { const pad = (fr[1] - fr[0]) * 0.08; planRange = [fr[0] - pad, fr[1] + pad]; chart.priceScale('right').applyOptions({ autoScale: true }); if (m.fit) chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - 90), to: n + 40 }); }
      selected = -1; }
    else if (m.type === 'clearIDA') { planRange = null; drawings = drawings.filter(d => !d.ida); selected = -1; }
    else if (m.type === 'clearAI') { planRange = null; drawings = drawings.filter(d => !d.ai); selected = -1; saveDrawings(); }
    else if (m.type === 'fit') { chart.timeScale().fitContent(); }
    else if (m.type === 'goLive') { chart.timeScale().scrollToRealTime(); }
    else if (m.type === 'replayStart') rpStart(m.back);
    else if (m.type === 'replayStep') rpStep(m.d);
    else if (m.type === 'replayPlay') rpPlay(m.on, m.speed);
    else if (m.type === 'replayStop') rpStop();
    else if (m.type === 'compare') setCompare(m);
    else if (m.type === 'testScript') testScript(m);
    else if (m.type === 'snapshot') snapshot(m);
  } catch (e) { post({ type: 'error', message: String(e && e.message || e) }); }
};
requestAnimationFrame(render);
post({ type: 'ready' });
`;
