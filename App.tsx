import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, FlatList, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { WebView as RNWebView } from 'react-native-webview';
const WebView: any = RNWebView; // tipos de la lib aún no compatibles con React 19.3
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { chartHtml } from './src/chartHtml';
import { C, HBtn, Icon, Sheet, SymRow, pct, st, tint, uid, usePersist } from './src/ui';
import { DEFAULT_WATCHLIST, INTERVALS, IntervalKey, PRESETS, Quote, Sym, fetchBars, fmtPrice, intervalSecs, searchSymbols, subscribeBars, subscribeQuotes } from './src/data';
import * as SecureStore from 'expo-secure-store';
import { AIModal, ChatItem } from './src/AIModal';
import { BacktestModal, IndicatorsSheet, ParamsModal, ScriptEditor } from './src/IndicatorUI';
import { MarketScreen } from './src/Market';
import { AIConfig, AI_DEFAULTS, DEFAULT_AI, Msg, Provider, SYSTEM_ANALYST, SYSTEM_SCRIPT, Snapshot, WATCH_EXTRA, analystPrompt, askAI, clearSignal, describeSnapshot, drawPayload, extractCode, parseResult, planOf, windowOf } from './src/ai';
import { ensureNotifications, notify } from './src/notify';
import { Strategy } from './src/strategy';
import { DEFAULT_STRATEGIES } from './src/strategyDefaults';
import { StrategyModal, StrategyPanel, StrategyPill, StratRes } from './src/StrategyUI';
import { DEFAULT_INDS, IndInst, titleOf } from './src/indicators';
import { Script, TEMPLATES } from './src/scripts';
import { IDA_STRATEGY } from './src/strategyDefaults';
import { IdaEngine } from './src/ida/engine';
import { IdaConfig, IDA_NAME } from './src/ida/config';
import { buildView } from './src/ida/view';
import { STANDARD_VARIANTS, fmtStat, runBacktest } from './src/ida/backtest';
import { IdaSettings } from './src/IdaSettings';
import { APP_VERSION, DEFAULT_UPDATE_SOURCE, UpdateInfo, checkForUpdate } from './src/update';


type AlertItem = { id: string; sym: Sym; price: number; cond: 'above' | 'below'; active: boolean; created: number };
type Position = { id: string; sym: Sym; side: 'long' | 'short'; qty: number; entry: number; time: number };
type Closed = Position & { exit: number; pnl: number; closed: number };
type Account = { cash: number; positions: Position[]; history: Closed[] };
const START_CASH = 100000;

const CHART_TYPES = [
  { key: 'candles', name: 'Velas', icon: 'chart-box-outline' },
  { key: 'hollow', name: 'Velas huecas', icon: 'chart-box-outline' },
  { key: 'heikin', name: 'Heikin Ashi', icon: 'chart-box-outline' },
  { key: 'bars', name: 'Barras', icon: 'chart-bar' },
  { key: 'line', name: 'Línea', icon: 'chart-line' },
  { key: 'step', name: 'Línea escalonada', icon: 'chart-line' },
  { key: 'area', name: 'Área', icon: 'chart-areaspline' },
  { key: 'baseline', name: 'Línea base', icon: 'chart-areaspline' },
];
const TOOLS: { key: string | null; icon: any; name: string }[] = [
  { key: null, icon: 'cursor-default-outline', name: 'Cursor' },
  { key: 'trend', icon: 'vector-line', name: 'Línea de tendencia' },
  { key: 'ray', icon: 'ray-start-arrow', name: 'Rayo' },
  { key: 'ext', icon: 'arrow-left-right', name: 'Línea extendida' },
  { key: 'hline', icon: 'minus', name: 'Línea horizontal' },
  { key: 'hray', icon: 'ray-start', name: 'Rayo horizontal' },
  { key: 'vline', icon: 'arrow-expand-vertical', name: 'Línea vertical' },
  { key: 'rect', icon: 'vector-rectangle', name: 'Rectángulo' },
  { key: 'arrow', icon: 'arrow-top-right', name: 'Flecha' },
  { key: 'text', icon: 'format-text', name: 'Texto' },
  { key: 'fib', icon: 'format-line-spacing', name: 'Retroceso de Fibonacci' },
  { key: 'measure', icon: 'ruler', name: 'Medir' },
  { key: 'long', icon: 'trending-up', name: 'Posición larga' },
  { key: 'short', icon: 'trending-down', name: 'Posición corta' },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const [tab, setTab] = useState<'chart' | 'watch' | 'market' | 'trade' | 'alerts' | 'settings'>('chart');
  const [watchlist, setWatchlist] = usePersist<Sym[]>('watchlist', DEFAULT_WATCHLIST);
  const [cur, setCur] = usePersist<Sym>('current', DEFAULT_WATCHLIST[0]);
  const [iv, setIv] = usePersist<IntervalKey>('interval', '1h');
  const [chartType, setChartType] = usePersist<string>('chartType', 'candles');
  const [inds, setInds] = usePersist<IndInst[]>('indicators2', DEFAULT_INDS);
  const [scripts, setScripts] = usePersist<Script[]>('scripts', []);
  const [tdKey, setTdKey, keyLoaded] = usePersist<string>('tdKey', '');
  const [alerts, setAlerts] = usePersist<AlertItem[]>('alerts', []);
  const [acct, setAcct] = usePersist<Account>('paper', { cash: START_CASH, positions: [], history: [] });
  const [magnet, setMagnet] = usePersist<boolean>('magnet', false);
  const [opts, setOpts] = usePersist<{ scale: 'normal' | 'log' | 'pct'; grid: boolean; countdown: boolean; autoUpdate: boolean }>('chartOpts', { scale: 'normal', grid: true, countdown: true, autoUpdate: true });
  const [updSrc, setUpdSrc, updLoaded] = usePersist<string>('updSource', DEFAULT_UPDATE_SOURCE);
  const [upd, setUpd] = useState<UpdateInfo | null>(null);
  const [live, setLive] = useState(false);
  const lastTickAt = useRef(0);
  const olderBusy = useRef(false);
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [last, setLast] = useState<number | undefined>();
  const [ready, setReady] = useState(false);
  const [tool, setTool] = useState<string | null>(null);
  const [sel, setSel] = useState(-1);
  const [selKind, setSelKind] = useState<string | null>(null);
  const [modal, setModal] = useState<null | 'search' | 'add' | 'ind' | 'type' | 'alert' | 'chartset' | 'more' | 'compare'>(null);
  const [ai, setAi] = usePersist<Omit<AIConfig, 'key'>>('aiCfg', { provider: DEFAULT_AI.provider, model: DEFAULT_AI.model, baseUrl: '', withImage: true, auto: false, autoMins: 15 });
  const [aiKey, setAiKeyState] = useState('');
  const [chat, setChat] = useState<ChatItem[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [genBusy, setGenBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; color: string } | null>(null);
  const [editParams, setEditParams] = useState<IndInst | null>(null);
  const [indOpen, setIndOpen] = useState(false);
  const [editScript, setEditScript] = useState<Script | null>(null);
  const [testRes, setTestRes] = useState<any>(null);
  const [bt, setBt] = useState<any[]>([]);
  const [btOpen, setBtOpen] = useState(false);
  const [rp, setRp] = useState({ on: false, idx: 0, total: 0, playing: false });
  const [rpSpeed, setRpSpeed] = useState(1);
  const [cmp, setCmp] = useState<Sym | null>(null);
  const [textAsk, setTextAsk] = useState(false);
  const [textVal, setTextVal] = useState('');
  const snapRes = useRef<Record<string, (s: any) => void>>({});
  const lastAuto = useRef(0);
  const [watch, setWatch] = usePersist<{ on: boolean; symId: string; iv: string }>('watch', { on: false, symId: '', iv: '' });
  const [watchAt, setWatchAt] = useState(0);
  const watchBusy = useRef(false);
  const lastSig = useRef<{ dir: string; entry: number; t: number } | null>(null);
  const runWatchRef = useRef<() => void>(() => {});
  const [strategies, setStrategies, stratLoaded] = usePersist<Strategy[]>('strategies', DEFAULT_STRATEGIES);
  const [stratOn, setStratOn] = usePersist<{ on: boolean; id: string }>('stratOn', { on: false, id: '' });
  const [stratOpen, setStratOpen] = useState(false);
  const [stratRes, setStratRes] = useState<StratRes | null>(null);
  const [stratCache, setStratCache, cacheLoaded] = usePersist<Record<string, StratRes>>('stratCache', {});
  const [stratDetail, setStratDetail] = usePersist<boolean>('stratDetail', false);
  const [idaCfg, setIdaCfg] = usePersist<Partial<IdaConfig>>('idaCfg', {});
  const [idaOpen, setIdaOpen] = useState(false);
  const idaEng = useRef<{ key: string; e: IdaEngine } | null>(null);
  const idaSeen = useRef<Set<string>>(new Set());
  const idaRef = useRef<() => void>(() => {});
  const isIda = strategies.find(x => x.id === stratOn.id)?.kind === 'ida';
  const stratKey = (id = stratOn.id) => `${cur.id}|${iv}|${id}`;
  const [stratBusyUi, setStratBusyUi] = useState(false);
  const [codeBusy, setCodeBusy] = useState(false);
  const [initTick, setInitTick] = useState(0);
  const stratBusy = useRef(false);
  const lastStrat = useRef(0);
  const stratAbort = useRef<AbortController | null>(null);
  const lastStratSig = useRef('');
  const runStrategyRef = useRef<() => void>(() => {});
  // Actualiza las estrategias precargadas de versiones anteriores si el usuario no las ha tocado.
  useEffect(() => {
    if (!stratLoaded) return;
    setStrategies(list => {
      let changed = false;
      const out = list.map(s => {
        const d = DEFAULT_STRATEGIES.find(x => x.id === s.id);
        if (!d) return s;
        const oldIchimoku = s.id === 'def-ichimoku' && s.rules.includes('TP3 = 5 veces');
        const oldHmg = s.id === 'def-hmg' && !s.rules.includes('Máx mensual');
        if (oldIchimoku || oldHmg) { changed = true; return d; }
        return s;
      });
      if (out.some(s => s.id === 'def-gann')) return out.filter(s => s.id !== 'def-gann');
      if (!out.some(s => s.id === 'def-ida50')) return [IDA_STRATEGY, ...out];
      return changed ? out : list;
    });
  }, [stratLoaded]); // eslint-disable-line
  const cmpRef = useRef<Sym | null>(null); cmpRef.current = cmp;
  const [err, setErr] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const web = useRef<any>(null);
  const curRef = useRef(cur); curRef.current = cur;
  const ivRef = useRef(iv); ivRef.current = iv;
  const tdKeyRef = useRef(tdKey); tdKeyRef.current = tdKey;
  const drawingsRef = useRef<any[]>([]);
  const lastPrices = useRef<Record<string, number>>({});
  const alertsRef = useRef(alerts); alertsRef.current = alerts;

  const indPayload = useCallback(() => ({
    inds: inds.map(i => ({ id: i.id, key: i.key, label: titleOf(i, scripts), params: i.key.startsWith('custom:') ? scripts.find(s => s.id === i.key.slice(7))?.params || i.params : i.params })),
    scripts: Object.fromEntries(scripts.map(s => [s.id, { code: s.code, pane: s.pane }])),
  }), [inds, scripts]);
  const indRef = useRef(indPayload); indRef.current = indPayload;
  const showToast = (text: string, color = C.accent) => { setToast({ text, color }); setTimeout(() => setToast(t => (t && t.text === text ? null : t)), 9000); };
  useEffect(() => { SecureStore.getItemAsync('aiKey').then(k => setAiKeyState(k || '')).catch(() => {}); }, []);
  const setAiKey = (k: string) => { setAiKeyState(k); (k ? SecureStore.setItemAsync('aiKey', k) : SecureStore.deleteItemAsync('aiKey')).catch(() => {}); };
  const send = useCallback((m: any) => web.current?.injectJavaScript(`window.cmd && window.cmd(${JSON.stringify(m)});true;`), []);

  // ---- alertas: comprobación de cruces ----
  const onPrice = useCallback((id: string, price: number) => {
    const prev = lastPrices.current[id];
    lastPrices.current[id] = price;
    if (prev == null) return;
    const hits = alertsRef.current.filter(a => a.active && a.sym.id === id && ((a.cond === 'above' && prev < a.price && price >= a.price) || (a.cond === 'below' && prev > a.price && price <= a.price)));
    if (!hits.length) return;
    setAlerts(list => list.map(a => (hits.find(h => h.id === a.id) ? { ...a, active: false } : a)));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    hits.forEach(h => Alert.alert('🔔 Alerta', `${h.sym.symbol} ${h.cond === 'above' ? 'ha cruzado al alza' : 'ha cruzado a la baja'} ${fmtPrice(h.price)}\nPrecio: ${fmtPrice(price)}`));
  }, [setAlerts]);

  // ---- gráfico: histórico + tiempo real ----
  useEffect(() => {
    if (!ready || !keyLoaded) return;
    let cancel = false, unsub = () => {};
    setErr(null); setLast(undefined); setSel(-1); setTool(null);
    send({ type: 'loading' });
    (async () => {
      try {
        const bars = await fetchBars(cur, iv, tdKey);
        if (cancel) return;
        if (!bars.length) throw new Error('Sin datos para este símbolo.');
        const dr = JSON.parse((await AsyncStorage.getItem('drw:' + cur.id)) || '[]');
        drawingsRef.current = dr;
        setLast(bars[bars.length - 1].close);
        send({ type: 'init', bars, label: cur.symbol, tf: INTERVALS.find(i => i.key === iv)!.label, chartType, ...indRef.current(), drawings: dr, magnet, ivSecs: intervalSecs(iv), opts,
          alerts: alertsRef.current.filter(a => a.active && a.sym.id === cur.id) });
        setInitTick(t => t + 1);
        if (cmpRef.current) fetchBars(cmpRef.current, iv, tdKey, 1000).then(b => { if (!cancel) send({ type: 'compare', bars: b, label: cmpRef.current?.symbol }); }).catch(() => {});
        // los ticks se agrupan (máx. ~6/s) para no saturar el WebView
        let pend: any = null, timer: any = null, lastUi = 0;
        const flush = () => { timer = null; if (pend && !cancel) { send({ type: 'tick', bar: pend }); const nowT = Date.now(); if (nowT - lastUi >= 500) { lastUi = nowT; setLast(pend.close); } onPrice(cur.id, pend.close); pend = null; } };
        const u = subscribeBars(cur, iv, tdKey, b => { if (cancel) return; lastTickAt.current = Date.now(); pend = b; if (!timer) timer = setTimeout(flush, 160); });
        unsub = () => { u(); clearTimeout(timer); };
        olderBusy.current = false;
      } catch (e: any) { if (!cancel) { setErr(e.message); send({ type: 'loading', text: e.message }); } }
    })();
    return () => { cancel = true; unsub(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, keyLoaded, cur.id, iv, tdKey, reload]);

  useEffect(() => { if (ready) send({ type: 'chartType', chartType }); }, [chartType]); // eslint-disable-line
  useEffect(() => { if (ready) send({ type: 'setInds', ...indPayload() }); }, [inds, scripts]); // eslint-disable-line
  useEffect(() => {
    if (!ready) return; let c = false;
    if (!cmp) send({ type: 'compare', bars: [] }); else fetchBars(cmp, iv, tdKey, 1000).then(b => { if (!c) send({ type: 'compare', bars: b, label: cmp.symbol }); }).catch(() => Alert.alert('Comparar', 'No se pudieron cargar los datos de ' + cmp.symbol));
    return () => { c = true; };
  }, [cmp]); // eslint-disable-line
  useEffect(() => { setChat([]); }, [cur.id]);
  useEffect(() => { if (ready) send({ type: 'magnet', on: magnet }); }, [magnet]); // eslint-disable-line
  useEffect(() => { if (ready) send({ type: 'opts', opts }); }, [opts]); // eslint-disable-line
  // indicador EN VIVO (último tick < 15 s) 
  useEffect(() => { const t = setInterval(() => setLive(Date.now() - lastTickAt.current < 15000), 2000); return () => clearInterval(t); }, []);
  // reconectar al volver a primer plano
  useEffect(() => { const sub = AppState.addEventListener('change', s => { if (s === 'active') setReload(r => r + 1); }); return () => sub.remove(); }, []);
  // comprobar actualizaciones al iniciar
  const doCheck = useCallback(async (manual = false) => {
    const r = await checkForUpdate(updSrc);
    if (r.info) setUpd(r.info);
    else if (manual) Alert.alert(r.error ? 'No se pudo comprobar' : 'Estás al día', r.error || `Versión ${APP_VERSION}`);
  }, [updSrc]);
  useEffect(() => { if (updLoaded && opts.autoUpdate) doCheck(false); }, [updLoaded, updSrc]); // eslint-disable-line
  useEffect(() => { if (ready) send({ type: 'alerts', alerts: alerts.filter(a => a.active && a.sym.id === cur.id) }); }, [alerts]); // eslint-disable-line
  useEffect(() => { if (ready) send({ type: 'tool', tool }); }, [tool]); // eslint-disable-line

  // ---- cotizaciones: watchlist + actual + posiciones + alertas ----
  const quoteSyms = useMemo(() => {
    const m = new Map<string, Sym>();
    [...watchlist, cur, ...acct.positions.map(p => p.sym), ...alerts.filter(a => a.active).map(a => a.sym)].forEach(s => m.set(s.id, s));
    return [...m.values()];
  }, [watchlist, cur, acct.positions, alerts]);
  const quoteKey = quoteSyms.map(s => s.id).sort().join(',');
  useEffect(() => {
    if (!keyLoaded) return;
    // las cotizaciones se agrupan y se pintan como mucho 1 vez por segundo (evita redibujar toda la app en cada tick)
    let pend: Record<string, Quote> = {}, qt: any = null;
    const flushQ = () => { qt = null; const b = pend; pend = {}; setQuotes(p => ({ ...p, ...b })); };
    const unsubQ = subscribeQuotes(quoteSyms, tdKey, (id, q) => {
      pend[id] = q; if (!qt) qt = setTimeout(flushQ, 1000);
      if (id !== curRef.current.id) onPrice(id, q.price);
    });
    return () => { unsubQ(); if (qt) clearTimeout(qt); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteKey, tdKey, keyLoaded]);

  const priceOf = (s: Sym) => (s.id === cur.id && last != null ? last : quotes[s.id]?.price);

  const loadOlder = async (before: number) => {
    if (olderBusy.current) return;
    olderBusy.current = true;
    try { const older = await fetchBars(curRef.current, ivRef.current, tdKeyRef.current, 1000, before); send({ type: 'prepend', bars: older }); }
    catch { send({ type: 'prepend', bars: [] }); olderBusy.current = false; return; }
    olderBusy.current = false;
  };
  const onMessage = (e: any) => {
    const m = JSON.parse(e.nativeEvent.data);
    if (m.type === 'ready') setReady(true);
    else if (m.type === 'drawings') { drawingsRef.current = m.drawings; AsyncStorage.setItem('drw:' + curRef.current.id, JSON.stringify(m.drawings)); }
    else if (m.type === 'selected') { setSel(m.index); setSelKind(m.index >= 0 ? drawingsRef.current[m.index]?.k : null); }
    else if (m.type === 'tool') setTool(m.tool);
    else if (m.type === 'needMore') loadOlder(m.before);
    else if (m.type === 'replay') setRp({ on: m.on, idx: m.idx, total: m.total, playing: m.playing });
    else if (m.type === 'backtest') setBt(m.list);
    else if (m.type === 'scriptTest') setTestRes(m);
    else if (m.type === 'askText') { setTextVal(''); setTextAsk(true); }
    else if (m.type === 'indError') showToast('Error en un indicador: ' + m.message, C.down);
    else if (m.type === 'snapshot') { const f = snapRes.current[m.reqId]; if (f) { delete snapRes.current[m.reqId]; f(m); } }
    else if (m.type === 'signal') { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); showToast(`${m.sym} · ${m.name}: ${m.kind === 'long' ? 'señal LARGA' : m.kind === 'short' ? 'señal CORTA' : 'señal de SALIDA'} @ ${fmtPrice(m.price)}`, m.kind === 'short' ? C.down : m.kind === 'long' ? C.up : C.accent); }
    else if (m.type === 'newBar') onNewBar();
    else if (m.type === 'error') console.warn('chart', m.message);
  };

  const getSnapshot = (image: boolean, count = 150) => new Promise<Snapshot>((res, rej) => {
    const id = uid(); snapRes.current[id] = res; send({ type: 'snapshot', reqId: id, count, image });
    setTimeout(() => { if (snapRes.current[id]) { delete snapRes.current[id]; rej(new Error('El gráfico no respondió.')); } }, 9000);
  });
  const cfg: AIConfig = { ...ai, key: aiKey };
  const runAI = async (question?: string, silent = false) => {
    if (aiBusy) return; setAiBusy(true);
    try {
      const withImg = cfg.withImage && !question;
      const snap = await getSnapshot(withImg); snap.change24 = quotes[cur.id]?.change;
      const hist: Msg[] = chat.slice(-4).map(m => ({ role: m.role, text: m.text }));
      const raw = await askAI(cfg, analystPrompt(ai.deep !== false), [...hist, { role: 'user', text: describeSnapshot(snap, question), image: withImg ? snap.image : null }], 3200, 0.2);
      const { clean, result } = parseResult(raw);
      if (!question && result) send(drawPayload(result, windowOf(snap)));
      setChat(c => [...c, { role: 'user', text: question || (silent ? 'Análisis automático al cerrar vela' : 'Analiza el gráfico'), time: Date.now() }, { role: 'assistant', text: clean, result, time: Date.now() }]);
      if (silent) { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); showToast(`IA ${cur.symbol}: ${result?.bias || 'análisis'}${result?.summary ? ' · ' + result.summary : ''}`, result?.bias === 'alcista' ? C.up : result?.bias === 'bajista' ? C.down : C.accent); }
    } catch (e: any) { if (!silent) Alert.alert('IA', e.message); else showToast('IA: ' + e.message, C.down); }
    setAiBusy(false);
  };
  const runWatch = async () => {
    if (!watch.on || !aiKey || watchBusy.current || aiBusy) return;
    if (curRef.current.id !== watch.symId || ivRef.current !== watch.iv) { showToast(`Vigilancia: abre el gráfico ${watch.symId.split(':')[1] || ''} ${watch.iv} para que lo revise`, C.muted); return; }
    watchBusy.current = true;
    try {
      const snap = await getSnapshot(cfg.withImage); snap.change24 = quotes[cur.id]?.change;
      const raw = await askAI(cfg, analystPrompt(ai.deep !== false) + WATCH_EXTRA, [{ role: 'user', text: describeSnapshot(snap), image: cfg.withImage ? snap.image : null }], 3200, 0.1);
      const { clean, result } = parseResult(raw);
      setWatchAt(Date.now());
      const sig = clearSignal(result);
      if (!sig || !result) return;
      const prev = lastSig.current;
      if (prev && prev.dir === sig.dir && Math.abs(prev.entry - sig.entry) / sig.entry < 0.003 && Date.now() - prev.t < 3 * 3600000) return;
      lastSig.current = { dir: sig.dir, entry: sig.entry, t: Date.now() };
      send(drawPayload(result, windowOf(snap), 65));
      setChat(c => [...c, { role: 'user', text: 'Vigilancia automática', time: Date.now() }, { role: 'assistant', text: clean, result, time: Date.now() }]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const f = (v: number) => fmtPrice(v);
      const title = `${cur.symbol} · ${sig.pending ? 'PENDIENTE ' : ''}${sig.dir === 'long' ? 'LARGA' : 'CORTA'} (${Math.round(sig.prob)}%)`;
      const body = `${sig.pending && sig.trigger ? sig.trigger + ' · ' : ''}Entrada ${f(sig.entry)} · Stop ${f(sig.stop)} · TP1 ${f(sig.tps[0])} · TP2 ${f(sig.tps[1])} · TP3 ${f(sig.tps[2])}`;
      showToast(`${title}: ${body}`, sig.dir === 'long' ? C.up : C.down);
      notify(title, body);
    } catch (e: any) { showToast('Vigilancia: ' + e.message, C.down); } finally { watchBusy.current = false; }
  };
  runWatchRef.current = runWatch;
  useEffect(() => {
    if (!watch.on || !aiKey) return;
    const id = setInterval(() => runWatchRef.current(), 15 * 60000);
    const sub = AppState.addEventListener('change', st => { if (st === 'active' && Date.now() - lastWatchAt.current > 15 * 60000) runWatchRef.current(); });
    return () => { clearInterval(id); sub.remove(); };
  }, [watch.on, aiKey]);
  const lastWatchAt = useRef(0); lastWatchAt.current = watchAt;
  const toggleAIWatch = async () => {
    if (watch.on) { setWatch({ ...watch, on: false }); showToast('Vigilancia desactivada', C.muted); return; }
    await ensureNotifications();
    lastSig.current = null; setWatch({ on: true, symId: cur.id, iv });
    showToast(`Vigilando ${cur.symbol} ${iv} cada 15 min`, C.accent);
    setTimeout(() => runWatchRef.current(), 600);
  };
  // ---- IDA 50: motor algorítmico local (sin IA); solo velas cerradas; incremental ----
  const closedBars = (bars: number[][]) => { const now = Date.now() / 1000, tfS = intervalSecs(ivRef.current); return bars.filter(b => b[0] + tfS <= now); };
  const runIda = async () => {
    if (!stratOn.on || !isIda || stratBusy.current) return;
    stratBusy.current = true; setStratBusyUi(true);
    const symId = cur.id, ivNow = iv;
    try {
      const snap = await getSnapshot(false, 6000);
      if (curRef.current.id !== symId || ivRef.current !== ivNow) return;
      const tfS = intervalSecs(ivNow), closed = closedBars(snap.bars);
      const key = `${symId}|${ivNow}|${snap.decimals}|${JSON.stringify(idaCfg)}`;
      const fresh = !idaEng.current || idaEng.current.key !== key;
      if (fresh) idaEng.current = { key, e: new IdaEngine(idaCfg, tfS, snap.decimals) };
      const view = buildView(idaEng.current!.e.feed(closed));
      setStratRes({ result: null, plan: null, text: '', time: Date.now(), symId, iv: ivNow, ida: view.panel });
      send({ type: 'drawIDA', items: view.items, focus: view.focusRange, fit: fresh });
      // alertas: solo eventos de las últimas 2 velas cerradas, sin duplicados (id = activo + temporalidad + zona + evento)
      for (const ev of view.events) {
        const id = `${symId}|${ivNow}|${ev.id}`; if (idaSeen.current.has(id)) continue; idaSeen.current.add(id);
        if (!fresh || ev.time >= view.lastClosedT - tfS) { if (ev.time >= view.lastClosedT - tfS) { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); notify(`${cur.symbol} · IDA 50`, ev.text); } }
      }
    } catch (e: any) { showToast('IDA 50: ' + String(e.message).slice(0, 140), C.down); setStratRes(r => ({ result: null, plan: null, text: '', time: Date.now(), error: e.message, ida: r?.ida })); }
    finally { stratBusy.current = false; setStratBusyUi(false); }
  };
  idaRef.current = runIda;
  const idaBacktest = async (c: IdaConfig, mode: 'one' | 'compare' | 'assets') => {
    const tfS = intervalSecs(iv), L: string[] = [];
    if (mode === 'assets') {
      let totN = 0, totR = 0;
      for (const s of watchlist.slice(0, 12)) {
        try {
          const bb = (await fetchBars(s, iv, tdKey, 1000)).map(x => [x.time, x.open, x.high, x.low, x.close, x.volume]);
          const r = runBacktest(closedBars(bb), c, tfS, 2, 0.7); totN += r.all.trades; totR += r.all.netR;
          L.push(`${s.symbol}: ${fmtStat(r.all)}`);
        } catch { L.push(`${s.symbol}: sin datos`); }
      }
      return `POR ACTIVO (${iv}, ~1000 velas cada uno)\n` + L.join('\n') + `\nTOTAL: ${totN} operaciones · ${totR.toFixed(1)}R`;
    }
    const snap = await getSnapshot(false, 20000), bars = closedBars(snap.bars), dec = snap.decimals;
    const head = `${cur.symbol} ${iv} · ${bars.length} velas cerradas`;
    if (mode === 'one') {
      const r = runBacktest(bars, c, tfS, dec, 0.7);
      return [head, `GENERAL: ${fmtStat(r.all)}`, `LONG: ${fmtStat(r.long)}`, `SHORT: ${fmtStat(r.short)}`, `CONTINUACIÓN: ${fmtStat(r.continuation)}`, `CAMBIO DE ESTRUCTURA: ${fmtStat(r.reversal)}`,
        `CALIBRACIÓN (70 % inicial): ${fmtStat(r.calibration!)}`, `VALIDACIÓN fuera de muestra (30 % final): ${fmtStat(r.validation!)}`, `Casos ambiguos (stop primero): ${r.ambiguous} · canceladas: ${r.cancelled} · abiertas: ${r.open}`].join('\n');
    }
    for (const v of STANDARD_VARIANTS(c)) { await new Promise(r => setTimeout(r, 30)); const r = runBacktest(bars, v.cfg, tfS, dec, 0); L.push(`${v.name}: ${fmtStat(r.all)}`); }
    return head + '\n' + L.join('\n');
  };
  const runStrategy = async () => {
    const s = strategies.find(x => x.id === stratOn.id);
    if (s?.kind === 'ida') return runIda();
    if (!stratOn.on || !s || stratBusy.current) return;
    if (!aiKey) { setStratRes({ result: null, plan: null, text: '', time: Date.now(), error: 'Falta la API key de la IA (Ajustes → IA).' }); return; }
    stratBusy.current = true; setStratBusyUi(true); lastStrat.current = Date.now();
    const ac = new AbortController(); stratAbort.current = ac;
    const symId = cur.id, ivNow = iv;
    try {
      const snap = await getSnapshot(cfg.withImage, 700); snap.change24 = quotes[cur.id]?.change;
      const sys = analystPrompt(ai.deep !== false, s), userTxt = describeSnapshot(snap, undefined, true);
      const call = (img: boolean) => askAI(cfg, sys, [{ role: 'user', text: userTxt, image: img && cfg.withImage ? snap.image : null }], 3600, 0.1, ac.signal);
      let raw: string;
      try { raw = await call(true); }
      catch (e1: any) {
        const m = String(e1?.message || '');
        if (/cancelad|tardó más/i.test(m)) throw e1;
        // reintento automático: sin imagen si el error apunta a la imagen/tamaño; igual si es un fallo puntual de red o de servidor
        const noImg = /image|imagen|vision|multimodal|modalit|content|too (long|large)|context|token|payload|400|413/i.test(m);
        const transient = /network|fetch|429|rate|limit|5\d\d|overload|unavailable|busy|timeout|gateway/i.test(m);
        if (!noImg && !transient) throw e1;
        await new Promise(r => setTimeout(r, 1500));
        if (ac.signal.aborted) throw new Error('Cancelado.');
        raw = await call(!noImg);
      }
      if (curRef.current.id !== symId || ivRef.current !== ivNow) return;
      const { clean, result } = parseResult(raw);
      const plan = planOf(result, 0, 1);
      setStratRes({ result, plan, text: clean, time: Date.now(), symId, iv: ivNow, win: windowOf(snap) });
      send(drawPayload(result, windowOf(snap), 0, 1, stratDetail, true));
      setStratCache(c => { const k = `${symId}|${ivNow}|${s.id}`; const n = { ...c, [k]: { result, plan, text: clean, time: Date.now(), symId, iv: ivNow, win: windowOf(snap) } }; const ks = Object.keys(n); if (ks.length > 30) delete n[ks[0]]; return n; });
      if (plan) {
        const sig = `${plan.dir}|${plan.pending}|${Math.round(plan.entry * 1000)}`;
        if (sig !== lastStratSig.current) {
          lastStratSig.current = sig; Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          const f = (v: number) => fmtPrice(v);
          notify(`${cur.symbol} · ${s.name}: ${plan.pending ? 'PENDIENTE ' : ''}${plan.dir === 'long' ? 'COMPRA' : 'VENTA'}`, `${plan.pending && plan.trigger ? plan.trigger + ' · ' : ''}Entrada ${f(plan.entry)} · Stop ${f(plan.stop)} · TP1 ${f(plan.tps[0])} · TP2 ${f(plan.tps[1])} · TP3 ${f(plan.tps[2])}`);
        }
      } else lastStratSig.current = '';
    } catch (e: any) { if (e.message === 'Cancelado.') { showToast('Análisis cancelado', C.muted); return; } showToast('Estrategia: ' + String(e.message).slice(0, 160), C.down); setStratRes(r => ({ result: r?.result ?? null, plan: r?.plan ?? null, text: r?.text ?? '', time: Date.now(), symId: r?.symId, iv: r?.iv, win: r?.win, error: e.message })); }
    finally { stratBusy.current = false; setStratBusyUi(false); }
  };
  runStrategyRef.current = runStrategy;
  // Al entrar o cambiar de activo/temporalidad NO se recalcula: se recupera el último análisis guardado.
  const drawStrat = (r: StratRes, detail: boolean) => {
    if (!r.result) return;
    const elapsed = Math.max(0, Math.floor((Date.now() - r.time) / 1000 / intervalSecs(iv)));
    send(drawPayload(r.result, (r.win || 120) + elapsed, 0, 1, detail, true));
  };
  useEffect(() => {
    if (!stratOn.on || !cacheLoaded) return;
    const hit = stratCache[stratKey()];
    const t = setTimeout(() => {
      if (isIda) { idaRef.current(); return; }
      if (hit) { setStratRes(hit); drawStrat(hit, stratDetail); } else { setStratRes(null); send({ type: 'clearAI' }); }
    }, 1200);
    return () => clearTimeout(t);
  }, [initTick, stratOn.on, stratOn.id, cacheLoaded, isIda]); // eslint-disable-line
  const toggleDetail = () => { const d = !stratDetail; setStratDetail(d); if (stratRes) drawStrat(stratRes, d); };
  const activateStrategy = (s: Strategy) => {
    const again = stratOn.on && stratOn.id === s.id;
    const prev = strategies.find(x => x.id === stratOn.id);
    if (stratOn.on && prev && prev.id !== s.id) send({ type: prev.kind === 'ida' ? 'clearIDA' : 'clearAI' }); // limpia solo los dibujos de la estrategia anterior
    if (s.kind === 'ida') { setStratRes(null); setStratOn({ on: true, id: s.id }); setStratOpen(false); setTab('chart'); setTimeout(() => idaRef.current(), 300); return; }
    setStratOn({ on: true, id: s.id }); setStratOpen(false); setTab('chart');
    if (!aiKey) Alert.alert('IA', 'Configura tu API key en Ajustes → IA para que la estrategia pueda analizar el gráfico.');
    if (!stratCache[stratKey(s.id)] || again) setTimeout(() => runStrategyRef.current(), 200);
  };
  const stratToggleOn = () => { const s = strategies.find(x => x.id === stratOn.id) || strategies[0]; if (!s) setStratOpen(true); else activateStrategy(s); };
  const stratOff = () => { setStratOn({ ...stratOn, on: false }); setStratRes(null); lastStratSig.current = ''; send({ type: isIda ? 'clearIDA' : 'clearAI' }); if (isIda) idaEng.current = null; showToast('Estrategia desactivada', C.muted); };
  const saveStrategy = (s: Strategy) => setStrategies(l => (l.some(x => x.id === s.id) ? l.map(x => (x.id === s.id ? s : x)) : [...l, s]));
  const deleteStrategy = (id: string) => { setStrategies(l => l.filter(x => x.id !== id)); if (stratOn.id === id) stratOff(); };
  const strategyToCode = async (s: Strategy) => {
    if (!aiKey) { Alert.alert('IA', 'Configura tu API key en Ajustes → IA.'); return; }
    setCodeBusy(true);
    try {
      const code = extractCode(await askAI(cfg, SYSTEM_SCRIPT, [{ role: 'user', text: `Convierte esta estrategia en un script con entry(), exit() y risk(). Si alguna regla es subjetiva (estructura, zonas), aproxímala con velas/indicadores y deja un comentario.\n\nEstrategia «${s.name}»:\n${s.rules}` }], 2500, 0.2));
      saveScript({ id: uid(), name: s.name, code, pane: false, params: {} });
      Alert.alert('Script creado', `«${s.name}» se añadió a tus indicadores: verás sus señales de entrada/salida en el gráfico y podrás lanzar el backtest.`);
    } catch (e: any) { Alert.alert('IA', e.message); } finally { setCodeBusy(false); }
  };
  const onNewBar = () => {
    if (stratOn.on && isIda) idaRef.current(); // IDA es local y gratuita: se actualiza con cada vela cerrada
    if (ai.auto && aiKey && Date.now() - lastAuto.current > ai.autoMins * 60000) { lastAuto.current = Date.now(); runAI(undefined, true); }
  };
  const genScript = async (prompt: string) => {
    setGenBusy(true);
    try { return extractCode(await askAI(cfg, SYSTEM_SCRIPT, [{ role: 'user', text: prompt }], 2500)); } catch (e: any) { Alert.alert('IA', e.message); return null; } finally { setGenBusy(false); }
  };
  const saveScript = (sc: Script) => {
    const exists = scripts.some(x => x.id === sc.id);
    setScripts(exists ? scripts.map(x => (x.id === sc.id ? sc : x)) : [...scripts, sc]);
    if (!exists) setInds([...inds, { id: uid(), key: 'custom:' + sc.id, params: sc.params }]);
    setEditScript(null);
  };
  const openSym = (s: Sym) => { setCur(s); setTab('chart'); setModal(null); };
  const toggleWatch = (s: Sym) => setWatchlist(w => (w.find(x => x.id === s.id) ? w.filter(x => x.id !== s.id) : [...w, s]));
  const q = quotes[cur.id];
  const tdOnly = cur.provider === 'td';

  return (
    <SafeAreaView style={st.root} edges={['top', 'bottom']}>
      {upd && (
        <Pressable style={st.updBar} onPress={() => Alert.alert(`Vela ${upd.version}`, (upd.notes || 'Nueva versión disponible.').slice(0, 600), [{ text: 'Luego', onPress: () => !upd.mandatory && setUpd(null) }, ...(upd.url ? [{ text: 'Actualizar', onPress: () => Linking.openURL(upd.url!) }] : [])])}>
          <Icon name="download-circle-outline" size={20} color="#fff" />
          <Text style={st.updTxt}>Nueva versión {upd.version} disponible · toca para ver</Text>
          {!upd.mandatory && <Pressable hitSlop={10} onPress={() => setUpd(null)}><Icon name="close" size={18} color="#fff" /></Pressable>}
        </Pressable>
      )}
      {/* ------- GRÁFICO ------- */}
      <View style={[st.flex, tab !== 'chart' && st.hidden]}>
        <View style={st.header}>
          <Pressable style={st.symBtn} onPress={() => setModal('search')}>
            <Text style={st.symTxt} numberOfLines={1}>{cur.symbol}</Text>
            <Icon name="chevron-down" size={18} color={C.muted} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={st.price}>{fmtPrice(last)}</Text>
              <View style={[st.dot, { backgroundColor: live ? C.up : C.muted }]} /><Text style={[st.small, { fontSize: 10 }]}>{live ? 'EN VIVO' : 'sin tick'}</Text>
            </View>
            <Text style={[st.small, { color: tint(q?.change) }]}>{pct(q?.change)}</Text>
          </View>
          <HBtn icon="bell-plus-outline" onPress={() => setModal('alert')} />
          <HBtn icon="function-variant" onPress={() => setIndOpen(true)} />
          <HBtn icon="robot-outline" color={C.accent} onPress={() => setAiOpen(true)} />
          <HBtn icon={watchlist.find(w => w.id === cur.id) ? 'star' : 'star-outline'} color={watchlist.find(w => w.id === cur.id) ? C.accent : C.text} onPress={() => toggleWatch(cur)} />
          <HBtn icon="dots-vertical" onPress={() => setModal('more')} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={st.ivRow} contentContainerStyle={{ paddingHorizontal: 6, alignItems: 'center' }}>
          {INTERVALS.map(i => {
            const dis = tdOnly && !i.td;
            return (
              <Pressable key={i.key} disabled={dis} onPress={() => setIv(i.key)} style={[st.chip, iv === i.key && st.chipOn]}>
                <Text style={[st.chipTxt, iv === i.key && { color: '#fff' }, dis && { opacity: 0.3 }]}>{i.label}</Text>
              </Pressable>
            );
          })}
          <Pressable onPress={() => send({ type: 'fit' })} style={st.chip}><Icon name="fit-to-screen-outline" size={16} color={C.muted} /></Pressable>
          <Pressable onPress={() => send({ type: 'goLive' })} style={st.chip}><Icon name="chevron-double-right" size={16} color={C.muted} /></Pressable>
          <Pressable onPress={() => setReload(r => r + 1)} style={st.chip}><Icon name="refresh" size={16} color={C.muted} /></Pressable>
        </ScrollView>
        <View style={[st.flex, { flexDirection: 'row' }]}>
          <ScrollView style={st.toolbar} contentContainerStyle={{ paddingVertical: 4 }} showsVerticalScrollIndicator={false}>
            {TOOLS.map(t => (
              <Pressable key={String(t.key)} onPress={() => setTool(tool === t.key ? null : t.key)} onLongPress={() => Alert.alert(t.name)} style={[st.tool, tool === t.key && st.toolOn]}>
                <Icon name={t.icon} size={20} color={tool === t.key ? C.accent : C.text} />
              </Pressable>
            ))}
            <View style={st.sep} />
            <Pressable onPress={() => setMagnet(!magnet)} style={[st.tool, magnet && st.toolOn]}><Icon name="magnet" size={20} color={magnet ? C.accent : C.text} /></Pressable>
            <Pressable onPress={() => send({ type: 'undo' })} style={st.tool}><Icon name="undo" size={20} color={C.text} /></Pressable>
            <Pressable onPress={() => Alert.alert('Borrar dibujos', `¿Eliminar todos los dibujos de ${cur.symbol}?`, [{ text: 'Cancelar' }, { text: 'Borrar', style: 'destructive', onPress: () => send({ type: 'clearDrawings' }) }])} style={st.tool}>
              <Icon name="delete-sweep-outline" size={20} color={C.text} />
            </Pressable>
          </ScrollView>
          <View style={st.flex}>
            <WebView ref={web} source={{ html: chartHtml }} originWhitelist={['*']} onMessage={onMessage} style={{ backgroundColor: C.bg }}
              javaScriptEnabled scrollEnabled={false} bounces={false} overScrollMode="never" setSupportMultipleWindows={false}
              onContentProcessDidTerminate={() => { setReady(false); web.current?.reload(); }} />
            {stratOn.on
              ? <StrategyPanel name={strategies.find(x => x.id === stratOn.id)?.name || 'Estrategia'} busy={stratBusyUi} res={stratRes} fmt={fmtPrice} detail={stratDetail} onDetail={toggleDetail} onRefresh={() => runStrategyRef.current()} onCancel={() => stratAbort.current?.abort()} onEdit={() => (isIda ? setIdaOpen(true) : setStratOpen(true))} onOff={stratOff} />
              : <StrategyPill name={strategies.find(x => x.id === stratOn.id)?.name || strategies[0]?.name || ''} onOn={stratToggleOn} onOpen={() => setStratOpen(true)} />}
            {toast && <Pressable style={[st.toast, { backgroundColor: toast.color }]} onPress={() => { setToast(null); setAiOpen(toast.text.startsWith('IA')); }}><Text style={st.toastTxt}>{toast.text}</Text></Pressable>}
            {rp.on && (
              <View style={st.rpBar}>
                <HBtn icon="step-backward" onPress={() => send({ type: 'replayStep', d: -1 })} />
                <HBtn icon={rp.playing ? 'pause' : 'play'} color={C.accent} onPress={() => send({ type: 'replayPlay', on: !rp.playing, speed: rpSpeed })} />
                <HBtn icon="step-forward" onPress={() => send({ type: 'replayStep', d: 1 })} />
                <Pressable onPress={() => { const n = rpSpeed === 1 ? 2 : rpSpeed === 2 ? 5 : rpSpeed === 5 ? 10 : 1; setRpSpeed(n); if (rp.playing) send({ type: 'replayPlay', on: true, speed: n }); }} style={st.chip}><Text style={st.chipTxt}>{rpSpeed}x</Text></Pressable>
                <Text style={[st.small, { flex: 1, textAlign: 'center' }]}>{rp.idx + 1}/{rp.total}</Text>
                <HBtn icon="stop" color={C.down} onPress={() => send({ type: 'replayStop' })} />
              </View>
            )}
            {tool && <View style={st.hint} pointerEvents="none"><Text style={st.hintTxt}>{TOOLS.find(t => t.key === tool)?.name}: {['hline', 'vline', 'hray', 'text'].includes(tool) ? 'toca el gráfico' : 'arrastra o toca 2 puntos'}</Text></View>}
            {sel >= 0 && !tool && (
              <View style={st.selBar}>
                {(selKind === 'long' || selKind === 'short') && [1, 1.5, 2, 3].map(r => (
                  <Pressable key={r} onPress={() => send({ type: 'rr', r })} style={st.selBtn}><Text style={st.selTxt}>1:{r}</Text></Pressable>
                ))}
                {['#2962ff', '#22ab94', '#f23645', '#ff9800', '#e040fb', '#ffffff'].map(c => (
                  <Pressable key={c} onPress={() => send({ type: 'color', color: c })} style={st.selBtn}><View style={[st.swatch, { backgroundColor: c }]} /></Pressable>
                ))}
                <Pressable onPress={() => send({ type: 'deleteSelected' })} style={st.selBtn}><Icon name="delete-outline" size={18} color={C.down} /><Text style={[st.selTxt, { color: C.down }]}> Eliminar</Text></Pressable>
              </View>
            )}
          </View>
        </View>
        {err && <Pressable onPress={() => (tdOnly && !tdKey ? setTab('settings') : setReload(r => r + 1))} style={st.err}><Text style={st.errTxt}>{err}</Text></Pressable>}
      </View>

      {tab === 'watch' && <WatchScreen list={watchlist} quotes={quotes} cur={cur} priceOf={priceOf} onOpen={openSym} onAdd={() => setModal('add')}
        onRemove={s => Alert.alert(s.symbol, 'Quitar de la lista', [{ text: 'Cancelar' }, { text: 'Quitar', style: 'destructive', onPress: () => toggleWatch(s) }])}
        onMove={(i, d) => setWatchlist(w => { const a = [...w]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; })} needKey={!tdKey} />}
      {tab === 'market' && <MarketScreen watchlist={watchlist} tdKey={tdKey} onOpen={openSym} />}
      {tab === 'trade' && <TradeScreen acct={acct} setAcct={setAcct} cur={cur} priceOf={priceOf} onOpen={openSym} />}
      {tab === 'alerts' && <AlertsScreen alerts={alerts} setAlerts={setAlerts} priceOf={priceOf} onNew={() => { setTab('chart'); setModal('alert'); }} />}
      {tab === 'settings' && <SettingsScreen ai={ai} setAi={setAi} aiKey={aiKey} setAiKey={setAiKey} tdKey={tdKey} setTdKey={setTdKey} updSrc={updSrc} setUpdSrc={setUpdSrc} auto={opts.autoUpdate} setAuto={v => setOpts({ ...opts, autoUpdate: v })} onCheck={() => doCheck(true)} onReset={() => setAcct({ cash: START_CASH, positions: [], history: [] })} />}

      <View style={st.tabs}>
        {([['chart', 'chart-timeline-variant', 'Gráfico'], ['watch', 'format-list-bulleted', 'Lista'], ['market', 'view-grid-outline', 'Mercado'], ['trade', 'briefcase-outline', 'Operar'], ['alerts', 'bell-outline', 'Alertas'], ['settings', 'cog-outline', 'Ajustes']] as const).map(([k, ic, n]) => (
          <Pressable key={k} style={st.tab} onPress={() => setTab(k)}>
            <Icon name={ic} size={22} color={tab === k ? C.accent : C.muted} />
            <Text style={[st.tabTxt, tab === k && { color: C.accent }]}>{n}</Text>
          </Pressable>
        ))}
      </View>

      <SearchModal visible={modal === 'search' || modal === 'add' || modal === 'compare'} mode={modal === 'add' ? 'add' : modal === 'compare' ? 'compare' : 'open'} tdKey={tdKey} watchlist={watchlist}
        onClose={() => setModal(null)} onPick={s => (modal === 'add' ? toggleWatch(s) : modal === 'compare' ? (setCmp(s), setModal(null)) : openSym(s))} onStar={toggleWatch} />
      <IndicatorsSheet visible={indOpen} onClose={() => setIndOpen(false)} inds={inds} setInds={setInds} scripts={scripts}
        onEdit={i => { setIndOpen(false); setTimeout(() => setEditParams(i), 250); }}
        onNewScript={() => { setIndOpen(false); setTestRes(null); setTimeout(() => setEditScript({ id: uid(), name: 'Mi indicador', code: TEMPLATES[1].code, pane: TEMPLATES[1].pane, params: {} }), 250); }}
        onEditScript={sc => { setIndOpen(false); setTestRes(null); setTimeout(() => setEditScript(sc), 250); }} onImport={saveScript} />
      <ParamsModal inst={editParams} onClose={() => setEditParams(null)} onSave={i => { setInds(inds.map(x => (x.id === i.id ? i : x))); setEditParams(null); }} />
      <ScriptEditor visible={!!editScript} script={editScript} onClose={() => setEditScript(null)} onSave={saveScript} testResult={testRes} aiBusy={genBusy} onAI={genScript}
        onTest={(code, params) => { setTestRes(null); send({ type: 'testScript', code, params }); }} />
      <BacktestModal visible={btOpen} onClose={() => setBtOpen(false)} list={bt} />
      <IdaSettings visible={idaOpen} cfg={idaCfg} onClose={() => setIdaOpen(false)} onSave={c => { setIdaCfg(c); setIdaOpen(false); showToast('IDA 50: ajustes guardados', C.accent); setTimeout(() => idaRef.current(), 200); }} onBacktest={idaBacktest} />
      <StrategyModal visible={stratOpen} onClose={() => setStratOpen(false)} strategies={strategies} activeId={stratOn.id} isOn={stratOn.on}
        onSave={saveStrategy} onDelete={deleteStrategy} onActivate={activateStrategy} onToCode={strategyToCode} codeBusy={codeBusy} />
      <AIModal visible={aiOpen} onClose={() => setAiOpen(false)} symbol={cur.symbol} items={chat} busy={aiBusy} configured={!!aiKey}
        watching={watch.on} watchInfo={watch.on ? `Vigilando ${watch.symId.split(':')[1] || ''} ${watch.iv}${watchAt ? ' · última revisión ' + new Date(watchAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : ''}` : ''} onToggleWatch={toggleAIWatch}
        onAsk={q => runAI(q)} onAnalyze={() => runAI()} onSettings={() => { setAiOpen(false); setTab('settings'); }}
        onLevels={() => { setAiOpen(false); setTab('chart'); }} onClearLevels={() => send({ type: 'clearAI' })} />
      <Sheet visible={modal === 'more'} title="Más opciones" onClose={() => setModal(null)}>
        {([
          ['chart-box-outline', 'Tipo de gráfico', () => setModal('type')],
          ['tune-variant', 'Ajustes del gráfico', () => setModal('chartset')],
          ['rewind', 'Replay (repetir el mercado)', () => { setModal(null); send({ type: 'replayStart', back: 100 }); }],
          ['compare', cmp ? `Comparar: ${cmp.symbol} (cambiar)` : 'Comparar con otro símbolo', () => setModal('compare')],
          ...(cmp ? [['close', 'Quitar comparación', () => { setCmp(null); setModal(null); }]] : []),
          ['flask-outline', `Resultados de estrategia${bt.length ? ` (${bt.length})` : ''}`, () => { setModal(null); setBtOpen(true); }],
        ] as [string, string, () => void][]).map(([ic, n, f]) => (
          <Pressable key={n} style={st.row} onPress={f}><Icon name={ic as any} size={22} color={C.muted} /><Text style={[st.rowTxt, { marginLeft: 14 }]}>{n}</Text></Pressable>
        ))}
      </Sheet>
      <Modal visible={textAsk} transparent animationType="fade" onRequestClose={() => { setTextAsk(false); send({ type: 'addText', text: '' }); }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.center}>
          <View style={st.dialog}>
            <Text style={st.sheetTitle}>Texto en el gráfico</Text>
            <TextInput value={textVal} onChangeText={setTextVal} autoFocus placeholder="Escribe una nota" placeholderTextColor={C.muted} style={st.input} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable style={[st.bigBtn, { backgroundColor: C.panel2 }]} onPress={() => { setTextAsk(false); send({ type: 'addText', text: '' }); }}><Text style={st.bigTxt}>Cancelar</Text></Pressable>
              <Pressable style={[st.bigBtn, { backgroundColor: C.accent }]} onPress={() => { setTextAsk(false); send({ type: 'addText', text: textVal.trim() }); }}><Text style={st.bigTxt}>Añadir</Text></Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <Sheet visible={modal === 'chartset'} title="Ajustes del gráfico" onClose={() => setModal(null)}>
        <Text style={st.group}>Escala de precio</Text>
        {([['normal', 'Normal'], ['log', 'Logarítmica'], ['pct', 'Porcentaje']] as const).map(([k, n]) => (
          <Pressable key={k} style={st.row} onPress={() => setOpts({ ...opts, scale: k })}><Text style={[st.rowTxt, { flex: 1 }]}>{n}</Text>{opts.scale === k && <Icon name="check" size={20} color={C.accent} />}</Pressable>
        ))}
        <Text style={st.group}>Visualización</Text>
        {([['grid', 'Cuadrícula'], ['countdown', 'Cuenta atrás de la vela']] as const).map(([k, n]) => (
          <Pressable key={k} style={st.row} onPress={() => setOpts({ ...opts, [k]: !opts[k] })}><Text style={[st.rowTxt, { flex: 1 }]}>{n}</Text><Icon name={opts[k] ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={opts[k] ? C.accent : C.muted} /></Pressable>
        ))}
      </Sheet>
      <Sheet visible={modal === 'type'} title="Tipo de gráfico" onClose={() => setModal(null)}>
        {CHART_TYPES.map(t => (
          <Pressable key={t.key} style={st.row} onPress={() => { setChartType(t.key); setModal(null); }}>
            <Icon name={t.icon as any} size={20} color={C.muted} />
            <Text style={[st.rowTxt, { flex: 1, marginLeft: 12 }]}>{t.name}</Text>
            {chartType === t.key && <Icon name="check" size={20} color={C.accent} />}
          </Pressable>
        ))}
      </Sheet>
      <AlertModal visible={modal === 'alert'} sym={cur} last={last} onClose={() => setModal(null)}
        onCreate={(price) => { setAlerts(a => [...a, { id: uid(), sym: cur, price, cond: last != null && price < last ? 'below' : 'above', active: true, created: Date.now() }]); setModal(null); }} />
    </SafeAreaView>
  );
}

function SearchModal({ visible, mode, tdKey, watchlist, onClose, onPick, onStar }: { visible: boolean; mode: 'open' | 'add' | 'compare'; tdKey: string; watchlist: Sym[]; onClose: () => void; onPick: (s: Sym) => void; onStar: (s: Sym) => void }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Sym[]>([]);
  const [cat, setCat] = useState('Cripto');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!q.trim()) { setRes([]); return; }
    setBusy(true);
    const t = setTimeout(() => searchSymbols(q, tdKey).then(setRes).finally(() => setBusy(false)), 350);
    return () => clearTimeout(t);
  }, [q, tdKey]);
  const data = q.trim() ? res : PRESETS[cat];
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={st.root} edges={['top', 'bottom']}>
        <View style={st.searchHead}>
          <Icon name="magnify" size={22} color={C.muted} />
          <TextInput autoFocus value={q} onChangeText={setQ} placeholder="Buscar símbolo (BTC, AAPL, EUR/USD…)" placeholderTextColor={C.muted} style={st.searchInput} autoCapitalize="characters" autoCorrect={false} />
          <HBtn icon="close" onPress={() => { setQ(''); onClose(); }} />
        </View>
        {!q.trim() && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 8 }}>
            {Object.keys(PRESETS).map(k => (
              <Pressable key={k} onPress={() => setCat(k)} style={[st.chip, cat === k && st.chipOn]}><Text style={[st.chipTxt, cat === k && { color: '#fff' }]}>{k}</Text></Pressable>
            ))}
          </ScrollView>
        )}
        {busy && <Text style={[st.small, { padding: 12 }]}>Buscando…</Text>}
        <FlatList data={data} keyExtractor={s => s.id} keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const inW = !!watchlist.find(w => w.id === item.id);
            return <SymRow s={item} onPress={() => { onPick(item); if (mode === 'open') setQ(''); }}
              right={<Pressable hitSlop={10} onPress={() => onStar(item)}><Icon name={inW ? 'star' : 'star-outline'} size={22} color={inW ? C.accent : C.muted} /></Pressable>} />;
          }} />
        {!tdKey && <Text style={[st.small, { padding: 12 }]}>Acciones, forex, oro e índices necesitan tu API key gratuita de Twelve Data (Ajustes).</Text>}
      </SafeAreaView>
    </Modal>
  );
}

function WatchScreen({ list, quotes, cur, priceOf, onOpen, onAdd, onRemove, onMove, needKey }: { list: Sym[]; quotes: Record<string, Quote>; cur: Sym; priceOf: (s: Sym) => number | undefined; onOpen: (s: Sym) => void; onAdd: () => void; onRemove: (s: Sym) => void; onMove: (i: number, d: number) => void; needKey: boolean }) {
  const [edit, setEdit] = useState(false);
  return (
    <View style={st.flex}>
      <View style={st.screenHead}>
        <Text style={st.screenTitle}>Lista de seguimiento</Text>
        <HBtn icon={edit ? 'check' : 'pencil-outline'} onPress={() => setEdit(!edit)} />
        <HBtn icon="plus" onPress={onAdd} />
      </View>
      <View style={st.colHead}><Text style={[st.small, { flex: 1 }]}>Símbolo</Text><Text style={[st.small, { width: 110, textAlign: 'right' }]}>Último</Text><Text style={[st.small, { width: 76, textAlign: 'right' }]}>Cambio %</Text></View>
      <FlatList data={list} keyExtractor={s => s.id} renderItem={({ item, index }) => {
        const qq = quotes[item.id];
        return <SymRow s={item} onPress={() => onOpen(item)} onLongPress={() => onRemove(item)} right={edit ? (
          <View style={{ flexDirection: 'row' }}>
            <HBtn icon="arrow-up" onPress={() => onMove(index, -1)} /><HBtn icon="arrow-down" onPress={() => onMove(index, 1)} /><HBtn icon="delete-outline" color={C.down} onPress={() => onRemove(item)} />
          </View>
        ) : (
          <>
            <Text style={[st.rowTxt, { width: 110, textAlign: 'right', color: item.id === cur.id ? C.accent : C.text }]}>{fmtPrice(priceOf(item))}</Text>
            <View style={[st.pill, { backgroundColor: qq ? tint(qq.change) : C.panel2 }]}><Text style={st.pillTxt}>{qq ? pct(qq.change) : (item.provider === 'td' && needKey ? 'key' : '…')}</Text></View>
          </>
        )} />;
      }} />
    </View>
  );
}

function TradeScreen({ acct, setAcct, cur, priceOf, onOpen }: { acct: Account; setAcct: (a: Account | ((p: Account) => Account)) => void; cur: Sym; priceOf: (s: Sym) => number | undefined; onOpen: (s: Sym) => void }) {
  const [amount, setAmount] = useState('1000');
  const price = priceOf(cur);
  const pnlOf = (p: Position) => { const px = priceOf(p.sym); return px == null ? 0 : (p.side === 'long' ? px - p.entry : p.entry - px) * p.qty; };
  const open = acct.positions.reduce((s, p) => s + p.qty * p.entry + pnlOf(p), 0);
  const equity = acct.cash + open;
  const realized = acct.history.reduce((s, h) => s + h.pnl, 0);
  const order = (side: 'long' | 'short') => {
    const amt = parseFloat(amount.replace(',', '.'));
    if (!price || !amt || amt <= 0) return Alert.alert('Orden', 'Sin precio o importe no válido.');
    if (amt > acct.cash) return Alert.alert('Orden', 'Saldo insuficiente.');
    const qty = amt / price;
    setAcct(a => ({ ...a, cash: a.cash - amt, positions: [...a.positions, { id: uid(), sym: cur, side, qty, entry: price, time: Date.now() }] }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };
  const close = (p: Position) => {
    const px = priceOf(p.sym); if (px == null) return Alert.alert('Sin precio en vivo para cerrar.');
    const pnl = pnlOf(p);
    setAcct(a => ({ cash: a.cash + p.qty * p.entry + pnl, positions: a.positions.filter(x => x.id !== p.id), history: [{ ...p, exit: px, pnl, closed: Date.now() }, ...a.history].slice(0, 200) }));
  };
  const money = (v: number) => v.toLocaleString('es-ES', { style: 'currency', currency: 'USD' });
  return (
    <ScrollView style={st.flex} keyboardShouldPersistTaps="handled">
      <View style={st.screenHead}><Text style={st.screenTitle}>Paper trading</Text></View>
      <View style={st.cards}>
        <Card label="Capital" value={money(equity)} />
        <Card label="Disponible" value={money(acct.cash)} />
        <Card label="P&L realizado" value={money(realized)} color={tint(realized)} />
      </View>
      <View style={st.box}>
        <Text style={st.rowTxt}>{cur.symbol} · {fmtPrice(price)}</Text>
        <Text style={st.small}>Importe (USD)</Text>
        <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" style={st.input} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable style={[st.bigBtn, { backgroundColor: C.up }]} onPress={() => order('long')}><Text style={st.bigTxt}>Comprar</Text></Pressable>
          <Pressable style={[st.bigBtn, { backgroundColor: C.down }]} onPress={() => order('short')}><Text style={st.bigTxt}>Vender</Text></Pressable>
        </View>
      </View>
      <Text style={st.group}>Posiciones abiertas</Text>
      {acct.positions.length === 0 && <Text style={[st.small, { paddingHorizontal: 16 }]}>Sin posiciones.</Text>}
      {acct.positions.map(p => { const pnl = pnlOf(p); return (
        <SymRow key={p.id} s={p.sym} onPress={() => onOpen(p.sym)} right={
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[st.small, { color: p.side === 'long' ? C.up : C.down }]}>{p.side === 'long' ? 'Largo' : 'Corto'} @ {fmtPrice(p.entry)}</Text>
            <Text style={[st.rowTxt, { color: tint(pnl) }]}>{money(pnl)}</Text>
            <Pressable onPress={() => close(p)}><Text style={{ color: C.accent, fontSize: 12 }}>Cerrar</Text></Pressable>
          </View>} />); })}
      <Text style={st.group}>Historial</Text>
      {acct.history.slice(0, 50).map(h => (
        <View key={h.id + h.closed} style={st.row}>
          <Text style={[st.rowTxt, { flex: 1 }]}>{h.sym.symbol} <Text style={st.small}>{h.side === 'long' ? 'Largo' : 'Corto'} {fmtPrice(h.entry)} → {fmtPrice(h.exit)}</Text></Text>
          <Text style={[st.rowTxt, { color: tint(h.pnl) }]}>{money(h.pnl)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
const Card = ({ label, value, color = C.text }: { label: string; value: string; color?: string }) => (
  <View style={st.card}><Text style={st.small}>{label}</Text><Text style={[st.cardVal, { color }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text></View>
);

function AlertsScreen({ alerts, setAlerts, priceOf, onNew }: { alerts: AlertItem[]; setAlerts: (a: AlertItem[] | ((p: AlertItem[]) => AlertItem[])) => void; priceOf: (s: Sym) => number | undefined; onNew: () => void }) {
  return (
    <View style={st.flex}>
      <View style={st.screenHead}><Text style={st.screenTitle}>Alertas</Text><HBtn icon="plus" onPress={onNew} /></View>
      {alerts.length === 0 && <Text style={[st.small, { padding: 16 }]}>Crea alertas de precio desde el gráfico (icono campana). Saltan con la app abierta.</Text>}
      <FlatList data={[...alerts].sort((a, b) => Number(b.active) - Number(a.active))} keyExtractor={a => a.id} renderItem={({ item: a }) => (
        <View style={st.row}>
          <Icon name={a.active ? 'bell-ring-outline' : 'bell-off-outline'} size={20} color={a.active ? C.accent : C.muted} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={st.rowTxt}>{a.sym.symbol} {a.cond === 'above' ? 'cruza al alza' : 'cruza a la baja'} {fmtPrice(a.price)}</Text>
            <Text style={st.small}>{a.active ? `Activa · precio actual ${fmtPrice(priceOf(a.sym))}` : 'Disparada'}</Text>
          </View>
          {!a.active && <HBtn icon="refresh" onPress={() => setAlerts(l => l.map(x => (x.id === a.id ? { ...x, active: true } : x)))} />}
          <HBtn icon="delete-outline" color={C.down} onPress={() => setAlerts(l => l.filter(x => x.id !== a.id))} />
        </View>
      )} />
    </View>
  );
}

function AlertModal({ visible, sym, last, onClose, onCreate }: { visible: boolean; sym: Sym; last?: number; onClose: () => void; onCreate: (p: number) => void }) {
  const [v, setV] = useState('');
  useEffect(() => { if (visible) setV(last != null ? String(last) : ''); }, [visible]); // eslint-disable-line
  const p = parseFloat(v.replace(',', '.'));
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.center}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={st.dialog}>
          <Text style={st.sheetTitle}>Alerta de precio · {sym.symbol}</Text>
          <Text style={st.small}>Precio actual {fmtPrice(last)}</Text>
          <TextInput value={v} onChangeText={setV} keyboardType="decimal-pad" style={st.input} autoFocus />
          {!!p && last != null && <Text style={st.small}>Se activará cuando el precio cruce {p > last ? 'al alza' : 'a la baja'} {fmtPrice(p)}</Text>}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            {[-2, -1, 1, 2].map(d => <Pressable key={d} style={st.chip} onPress={() => last && setV(String(+(last * (1 + d / 100)).toPrecision(8)))}><Text style={st.chipTxt}>{d > 0 ? '+' : ''}{d}%</Text></Pressable>)}
          </View>
          <Pressable style={[st.bigBtn, { backgroundColor: C.accent, marginTop: 14 }]} disabled={!p} onPress={() => onCreate(p)}><Text style={st.bigTxt}>Crear alerta</Text></Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function SettingsScreen({ ai, setAi, aiKey, setAiKey, tdKey, setTdKey, updSrc, setUpdSrc, auto, setAuto, onCheck, onReset }: { tdKey: string; setTdKey: (k: string) => void; ai: Omit<AIConfig, 'key'>; setAi: (a: Omit<AIConfig, 'key'>) => void; aiKey: string; setAiKey: (k: string) => void; updSrc: string; setUpdSrc: (s: string) => void; auto: boolean; setAuto: (v: boolean) => void; onCheck: () => void; onReset: () => void }) {
  const [k, setK] = useState(tdKey);
  const [u, setU] = useState(updSrc);
  useEffect(() => setK(tdKey), [tdKey]);
  useEffect(() => setU(updSrc), [updSrc]);
  return (
    <ScrollView style={st.flex} keyboardShouldPersistTaps="handled">
      <View style={st.screenHead}><Text style={st.screenTitle}>Ajustes</Text></View>
      <View style={st.box}>
        <Text style={st.rowTxt}>API key de Twelve Data</Text>
        <Text style={st.small}>Gratis (800 peticiones/día). Activa acciones, índices, forex, oro y petróleo. La cripto va en tiempo real sin key.</Text>
        <TextInput value={k} onChangeText={setK} placeholder="Pega tu API key" placeholderTextColor={C.muted} style={st.input} autoCapitalize="none" autoCorrect={false} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable style={[st.bigBtn, { backgroundColor: C.accent }]} onPress={() => { setTdKey(k.trim()); Alert.alert('Guardado'); }}><Text style={st.bigTxt}>Guardar</Text></Pressable>
          <Pressable style={[st.bigBtn, { backgroundColor: C.panel2 }]} onPress={() => Linking.openURL('https://twelvedata.com/pricing')}><Text style={st.bigTxt}>Conseguir key</Text></Pressable>
        </View>
      </View>
      <View style={st.box}>
        <Text style={st.rowTxt}>IA para analizar gráficos</Text>
        <Text style={st.small}>Usa tu propia clave. Se guarda cifrada en el móvil y solo se envía al proveedor elegido. Cada análisis consume tokens de tu cuenta.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {(Object.keys(AI_DEFAULTS) as Provider[]).map(p => (
            <Pressable key={p} onPress={() => setAi({ ...ai, provider: p, model: AI_DEFAULTS[p].model })} style={[st.chip, ai.provider === p && st.chipOn]}><Text style={[st.chipTxt, ai.provider === p && { color: '#fff' }]}>{AI_DEFAULTS[p].label}</Text></Pressable>
          ))}
        </ScrollView>
        <TextInput value={ai.model} onChangeText={t => setAi({ ...ai, model: t.trim() })} placeholder="Modelo (p. ej. claude-sonnet-5-5)" placeholderTextColor={C.muted} style={st.input} autoCapitalize="none" autoCorrect={false} />
        {ai.provider === 'compat' && <TextInput value={ai.baseUrl} onChangeText={t => setAi({ ...ai, baseUrl: t.trim() })} placeholder="URL base (https://…/v1)" placeholderTextColor={C.muted} style={st.input} autoCapitalize="none" autoCorrect={false} />}
        <TextInput value={aiKey} onChangeText={setAiKey} placeholder="API key" placeholderTextColor={C.muted} style={st.input} autoCapitalize="none" autoCorrect={false} secureTextEntry />
        <Pressable style={[st.row, { paddingHorizontal: 0 }]} onPress={() => setAi({ ...ai, withImage: !ai.withImage })}><Text style={[st.rowTxt, { flex: 1 }]}>Enviar imagen del gráfico (visión)</Text><Icon name={ai.withImage ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={ai.withImage ? C.accent : C.muted} /></Pressable>
        <Pressable style={[st.row, { paddingHorizontal: 0 }]} onPress={() => setAi({ ...ai, deep: ai.deep === false })}><Text style={[st.rowTxt, { flex: 1 }]}>Modo experto (conocimiento completo de trader)</Text><Icon name={ai.deep !== false ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={ai.deep !== false ? C.accent : C.muted} /></Pressable>
        {ai.deep !== false && <Text style={st.small}>Envía a la IA una enciclopedia de trading (~25.000 tokens por análisis). Máxima calidad y consistencia; si tu modelo tiene poco contexto (8k-32k) o quieres gastar menos, desactívalo.</Text>}
        <Pressable style={[st.row, { paddingHorizontal: 0 }]} onPress={() => setAi({ ...ai, auto: !ai.auto })}><Text style={[st.rowTxt, { flex: 1 }]}>Análisis automático al cerrar vela</Text><Icon name={ai.auto ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={ai.auto ? C.accent : C.muted} /></Pressable>
        {ai.auto && <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[st.small, { flex: 1 }]}>Como mucho una vez cada (minutos)</Text><TextInput value={String(ai.autoMins)} onChangeText={t => setAi({ ...ai, autoMins: Math.max(1, parseInt(t, 10) || 15) })} keyboardType="number-pad" style={[st.input, { width: 80, marginVertical: 0, textAlign: 'right' }]} /></View>}
      </View>
      <View style={st.box}>
        <Text style={st.rowTxt}>Actualizaciones · versión {APP_VERSION}</Text>
        <Text style={st.small}>Pon «usuario/repositorio» de GitHub (usa la última release) o la URL de un version.json.</Text>
        <TextInput value={u} onChangeText={setU} placeholder="usuario/repositorio o https://…/version.json" placeholderTextColor={C.muted} style={st.input} autoCapitalize="none" autoCorrect={false} />
        <Pressable style={[st.row, { paddingHorizontal: 0 }]} onPress={() => setAuto(!auto)}>
          <Text style={[st.rowTxt, { flex: 1 }]}>Comprobar al abrir la app</Text><Icon name={auto ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={auto ? C.accent : C.muted} />
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable style={[st.bigBtn, { backgroundColor: C.accent }]} onPress={() => { setUpdSrc(u.trim()); setTimeout(onCheck, 50); }}><Text style={st.bigTxt}>Guardar y comprobar</Text></Pressable>
        </View>
      </View>
      <View style={st.box}>
        <Text style={st.rowTxt}>Paper trading</Text>
        <Pressable style={[st.bigBtn, { backgroundColor: C.panel2, marginTop: 8 }]} onPress={() => Alert.alert('Reiniciar cuenta', 'Vuelve a 100.000 $ y borra posiciones e historial.', [{ text: 'Cancelar' }, { text: 'Reiniciar', style: 'destructive', onPress: onReset }])}>
          <Text style={st.bigTxt}>Reiniciar cuenta demo</Text>
        </Pressable>
      </View>
      <Text style={[st.small, { padding: 16 }]}>Vela 1.0 · Datos: Binance (cripto) y Twelve Data. Horario en tu zona local.</Text>
      <Pressable onPress={() => Linking.openURL('https://www.tradingview.com/')}><Text style={[st.small, { paddingHorizontal: 16, color: C.accent }]}>Gráficos: lightweight-charts™ de TradingView (Apache 2.0)</Text></Pressable>
    </ScrollView>
  );
}
