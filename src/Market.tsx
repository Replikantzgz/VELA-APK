import { Linking } from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { C, Icon, st } from './ui';
import { Sym, fmtPrice, mk, Quote } from './data';
import { atrPct, ema, rsi } from './ta';

type T24 = { s: string; price: number; chg: number; vol: number };
const BAD = /(UP|DOWN|BULL|BEAR)USDT$/;
const heat = (c: number) => { const a = Math.min(Math.abs(c) / 8, 1); return c >= 0 ? `rgba(34,171,148,${0.25 + a * 0.7})` : `rgba(242,54,69,${0.25 + a * 0.7})`; };

async function top24(): Promise<T24[]> {
  const j = await (await fetch('https://api.binance.com/api/v3/ticker/24hr')).json();
  return j.filter((x: any) => x.symbol.endsWith('USDT') && !BAD.test(x.symbol) && +x.quoteVolume > 0)
    .map((x: any) => ({ s: x.symbol, price: +x.lastPrice, chg: +x.priceChangePercent, vol: +x.quoteVolume })).sort((a: T24, b: T24) => b.vol - a.vol);
}
export const symOf = (s: string) => mk('binance', s, 'Binance spot', 'cripto');

export function MarketScreen({ watchlist, tdKey, onOpen }: { watchlist: Sym[]; tdKey: string; onOpen: (s: Sym) => void }) {
  const [view, setView] = useState<'map' | 'scan' | 'rs' | 'news'>('map');
  return (
    <View style={st.flex}>
      <View style={st.screenHead}><Text style={st.screenTitle}>Mercado</Text>
        {(['map', 'scan', 'rs', 'news'] as const).map(v => <Pressable key={v} onPress={() => setView(v)} style={[st.chip, view === v && st.chipOn]}><Text style={[st.chipTxt, view === v && { color: '#fff' }]}>{v === 'map' ? 'Mapa' : v === 'scan' ? 'Screener' : v === 'rs' ? 'Fuerza rel.' : 'Noticias'}</Text></Pressable>)}
      </View>
      {view === 'map' ? <HeatMap onOpen={onOpen} /> : view === 'rs' ? <RelStrength onOpen={onOpen} /> : view === 'news' ? <News /> : <Screener watchlist={watchlist} tdKey={tdKey} onOpen={onOpen} />}
    </View>
  );
}

function HeatMap({ onOpen }: { onOpen: (s: Sym) => void }) {
  const [data, setData] = useState<T24[]>([]);
  const [fng, setFng] = useState<{ v: number; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [sort, setSort] = useState<'vol' | 'up' | 'down'>('vol');
  const load = useCallback(async () => {
    setBusy(true);
    try { setData(await top24()); } catch {}
    try { const j = await (await fetch('https://api.alternative.me/fng/?limit=1')).json(); setFng({ v: +j.data[0].value, t: j.data[0].value_classification }); } catch {}
    setBusy(false);
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);
  const top = data.slice(0, 60);
  const list = sort === 'vol' ? top : [...top].sort((a, b) => (sort === 'up' ? b.chg - a.chg : a.chg - b.chg));
  const avg = top.length ? top.reduce((a, x) => a + x.chg, 0) / top.length : 0;
  const es: Record<string, string> = { 'Extreme Fear': 'Miedo extremo', Fear: 'Miedo', Neutral: 'Neutral', Greed: 'Codicia', 'Extreme Greed': 'Codicia extrema' };
  return (
    <ScrollView refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={C.accent} />}>
      <View style={st.cards}>
        <View style={st.card}><Text style={st.small}>Miedo y codicia</Text><Text style={[st.cardVal, { color: fng ? (fng.v >= 55 ? C.up : fng.v <= 45 ? C.down : C.text) : C.text }]}>{fng ? `${fng.v} · ${es[fng.t] || fng.t}` : '…'}</Text></View>
        <View style={st.card}><Text style={st.small}>Media top 60 (24h)</Text><Text style={[st.cardVal, { color: avg >= 0 ? C.up : C.down }]}>{avg >= 0 ? '+' : ''}{avg.toFixed(2)}%</Text></View>
      </View>
      <View style={{ flexDirection: 'row', paddingHorizontal: 12, marginBottom: 6 }}>
        {([['vol', 'Por volumen'], ['up', 'Suben'], ['down', 'Bajan']] as const).map(([k, n]) => <Pressable key={k} onPress={() => setSort(k)} style={[st.chip, sort === k && st.chipOn]}><Text style={[st.chipTxt, sort === k && { color: '#fff' }]}>{n}</Text></Pressable>)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 8 }}>
        {list.map((x, i) => {
          const big = sort === 'vol' && i < 6, w = big ? '32%' : '15.6%';
          return (
            <Pressable key={x.s} onPress={() => onOpen(symOf(x.s))} style={{ width: w as any, margin: '0.5%', height: big ? 70 : 54, backgroundColor: heat(x.chg), borderRadius: 6, padding: 4, justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: big ? 14 : 11 }} numberOfLines={1}>{x.s.replace('USDT', '')}</Text>
              <Text style={{ color: '#fff', fontSize: big ? 12 : 10 }}>{x.chg >= 0 ? '+' : ''}{x.chg.toFixed(2)}%</Text>
            </Pressable>
          );
        })}
      </View>
      {!top.length && <ActivityIndicator color={C.accent} style={{ margin: 30 }} />}
    </ScrollView>
  );
}

type Row = { sym: Sym; price?: number; chg?: number; rsi?: number; trend?: 'alcista' | 'bajista'; cross?: 'alcista' | 'bajista' | null; vr?: number; atr?: number; err?: boolean };
const TFS = [['15m', '15m', '15min'], ['1h', '1H', '1h'], ['4h', '4H', '4h'], ['1d', '1D', '1day']] as const;
const FILTERS: [string, string, (r: Row) => boolean][] = [
  ['all', 'Todos', () => true],
  ['os', 'RSI < 30', r => (r.rsi ?? 50) < 30],
  ['ob', 'RSI > 70', r => (r.rsi ?? 50) > 70],
  ['up', 'Cruce EMA alcista', r => r.cross === 'alcista'],
  ['dn', 'Cruce EMA bajista', r => r.cross === 'bajista'],
  ['vol', 'Volumen x2', r => (r.vr ?? 0) >= 2],
];

async function analyse(s: Sym, tf: number, tdKey: string): Promise<Row> {
  let o: number[] = [], h: number[] = [], l: number[] = [], c: number[] = [], v: number[] = [];
  if (s.provider === 'binance') {
    const j = await (await fetch(`https://api.binance.com/api/v3/klines?symbol=${s.symbol}&interval=${TFS[tf][0]}&limit=250`)).json();
    if (!Array.isArray(j)) throw new Error('x'); j.forEach((k: any[]) => { o.push(+k[1]); h.push(+k[2]); l.push(+k[3]); c.push(+k[4]); v.push(+k[5]); });
  } else {
    const j = await (await fetch(`https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(s.symbol)}&interval=${TFS[tf][2]}&outputsize=250&apikey=${tdKey}`)).json();
    if (!j.values) throw new Error('x'); j.values.slice().reverse().forEach((k: any) => { o.push(+k.open); h.push(+k.high); l.push(+k.low); c.push(+k.close); v.push(+(k.volume || 0)); });
  }
  const e1 = ema(c, 20), e2 = ema(c, 50), n = c.length - 1;
  const avgV = v.slice(-21, -1).reduce((a, b) => a + b, 0) / 20;
  const prevUp = e1[n - 1] > e2[n - 1], nowUp = e1[n] > e2[n];
  return { sym: s, price: c[n], chg: (c[n] / c[Math.max(0, n - 24)] - 1) * 100, rsi: rsi(c), trend: nowUp ? 'alcista' : 'bajista', cross: nowUp !== prevUp ? (nowUp ? 'alcista' : 'bajista') : null, vr: avgV ? v[n] / avgV : 0, atr: atrPct(h, l, c) };
}

function Screener({ watchlist, tdKey, onOpen }: { watchlist: Sym[]; tdKey: string; onOpen: (s: Sym) => void }) {
  const [uni, setUni] = useState<'watch' | 'top'>('top');
  const [tf, setTf] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState('');
  const [filt, setFilt] = useState('all');
  const [sortK, setSortK] = useState<'rsi' | 'chg' | 'vr'>('rsi');
  const run = useRef(0);
  const scan = useCallback(async () => {
    const my = ++run.current; setBusy(true); setRows([]);
    let list: Sym[] = watchlist;
    if (uni === 'top') { try { list = (await top24()).slice(0, 40).map(x => symOf(x.s)); } catch { list = watchlist.filter(w => w.provider === 'binance'); } }
    const bn = list.filter(s => s.provider === 'binance'), td = list.filter(s => s.provider === 'td' && tdKey);
    let done = 0; const total = bn.length + td.length; const push = (r: Row) => { if (run.current === my) { setRows(p => [...p, r]); setProg(`${++done}/${total}`); } };
    const pool = async (items: Sym[], conc: number) => { let i = 0; await Promise.all(Array.from({ length: conc }, async () => { while (i < items.length && run.current === my) { const s = items[i++]; try { push(await analyse(s, tf, tdKey)); } catch { push({ sym: s, err: true }); } } })); };
    await pool(bn, 6);
    for (const s of td) { if (run.current !== my) break; try { push(await analyse(s, tf, tdKey)); } catch { push({ sym: s, err: true }); } await new Promise(r => setTimeout(r, 8000)); } // plan gratis: 8 peticiones/min
    if (run.current === my) setBusy(false);
  }, [uni, tf, watchlist, tdKey]);
  useEffect(() => { scan(); return () => { run.current++; }; }, [uni, tf]); // eslint-disable-line
  const f = FILTERS.find(x => x[0] === filt)![2];
  const data = rows.filter(r => !r.err && f(r)).sort((a, b) => sortK === 'rsi' ? (a.rsi ?? 0) - (b.rsi ?? 0) : sortK === 'chg' ? (b.chg ?? 0) - (a.chg ?? 0) : (b.vr ?? 0) - (a.vr ?? 0));
  return (
    <View style={st.flex}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 8, alignItems: 'center' }}>
        {([['top', 'Top 40 cripto'], ['watch', 'Mi lista']] as const).map(([k, n]) => <Pressable key={k} onPress={() => setUni(k)} style={[st.chip, uni === k && st.chipOn]}><Text style={[st.chipTxt, uni === k && { color: '#fff' }]}>{n}</Text></Pressable>)}
        <View style={{ width: 10 }} />
        {TFS.map((t, i) => <Pressable key={t[0]} onPress={() => setTf(i)} style={[st.chip, tf === i && st.chipOn]}><Text style={[st.chipTxt, tf === i && { color: '#fff' }]}>{t[1]}</Text></Pressable>)}
        <Pressable onPress={scan} style={st.chip}><Icon name="refresh" size={16} color={C.muted} /></Pressable>
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 6 }}>
        {FILTERS.map(([k, n]) => <Pressable key={k} onPress={() => setFilt(k)} style={[st.chip, { borderWidth: 1, borderColor: C.border }, filt === k && st.chipOn]}><Text style={[st.chipTxt, filt === k && { color: '#fff' }, { fontSize: 12 }]}>{n}</Text></Pressable>)}
      </ScrollView>
      <View style={st.colHead}>
        <Text style={[st.small, { flex: 1 }]}>Símbolo {busy ? `· ${prog}` : ''}</Text>
        {([['rsi', 'RSI'], ['chg', '24 velas'], ['vr', 'Vol']] as const).map(([k, n]) => <Pressable key={k} onPress={() => setSortK(k)} style={{ width: 58 }}><Text style={[st.small, { textAlign: 'right', color: sortK === k ? C.accent : C.muted }]}>{n}</Text></Pressable>)}
      </View>
      <FlatList data={data} keyExtractor={r => r.sym.id} ListEmptyComponent={busy ? <ActivityIndicator color={C.accent} style={{ margin: 30 }} /> : <Text style={[st.small, { padding: 16 }]}>Nada con ese filtro.{uni === 'watch' && !tdKey ? ' (Los símbolos que no son cripto necesitan la key de Twelve Data)' : ''}</Text>}
        renderItem={({ item: r }) => (
          <Pressable style={st.row} onPress={() => onOpen(r.sym)}>
            <View style={{ flex: 1 }}>
              <Text style={st.rowTxt}>{r.sym.symbol}</Text>
              <Text style={st.small}>{fmtPrice(r.price)} · tendencia {r.trend}{r.cross ? ` · cruce ${r.cross}` : ''} · ATR {r.atr?.toFixed(2)}%</Text>
            </View>
            <Text style={[st.rowTxt, { width: 58, textAlign: 'right', color: (r.rsi ?? 50) < 30 ? C.up : (r.rsi ?? 50) > 70 ? C.down : C.text }]}>{r.rsi?.toFixed(0)}</Text>
            <Text style={[st.rowTxt, { width: 58, textAlign: 'right', color: (r.chg ?? 0) >= 0 ? C.up : C.down }]}>{(r.chg ?? 0) >= 0 ? '+' : ''}{r.chg?.toFixed(1)}%</Text>
            <Text style={[st.rowTxt, { width: 58, textAlign: 'right', color: (r.vr ?? 0) >= 2 ? C.accent : C.muted }]}>x{r.vr?.toFixed(1)}</Text>
          </Pressable>
        )} />
    </View>
  );
}


// ---- fuerza relativa frente a BTC (24h) ----
function RelStrength({ onOpen }: { onOpen: (s: Sym) => void }) {
  const [data, setData] = useState<T24[]>([]);
  const [bench, setBench] = useState('BTCUSDT');
  useEffect(() => { top24().then(setData).catch(() => {}); }, []);
  const b = data.find(x => x.s === bench)?.chg ?? 0;
  const rows = data.slice(0, 60).filter(x => x.s !== bench).map(x => ({ ...x, rs: x.chg - b })).sort((a, c) => c.rs - a.rs);
  return (
    <ScrollView>
      <View style={{ flexDirection: 'row', paddingHorizontal: 12, marginVertical: 8 }}>
        {['BTCUSDT', 'ETHUSDT'].map(k => <Pressable key={k} onPress={() => setBench(k)} style={[st.chip, bench === k && st.chipOn]}><Text style={[st.chipTxt, bench === k && { color: '#fff' }]}>vs {k.replace('USDT', '')}</Text></Pressable>)}
      </View>
      <Text style={[st.small, { paddingHorizontal: 14, marginBottom: 6 }]}>Rendimiento 24h menos el de {bench.replace('USDT', '')} ({b >= 0 ? '+' : ''}{b.toFixed(2)}%). Arriba, los más fuertes.</Text>
      {rows.map(x => (
        <Pressable key={x.s} style={st.row} onPress={() => onOpen(symOf(x.s))}>
          <Text style={[st.rowTxt, { flex: 1 }]}>{x.s.replace('USDT', '')}</Text>
          <Text style={[st.small, { marginRight: 14 }]}>{x.chg >= 0 ? '+' : ''}{x.chg.toFixed(2)}%</Text>
          <Text style={{ color: x.rs >= 0 ? C.up : C.down, fontWeight: '700', width: 70, textAlign: 'right' }}>{x.rs >= 0 ? '+' : ''}{x.rs.toFixed(2)}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

// ---- noticias cripto (CryptoCompare, sin clave) ----
function News() {
  const [items, setItems] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setBusy(true);
    try { const j = await (await fetch('https://min-api.cryptocompare.com/data/v2/news/?lang=EN')).json(); setItems((j.Data || []).slice(0, 40)); } catch {}
    setBusy(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <ScrollView refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={C.accent} />}>
      {!items.length && !busy && <Text style={[st.small, { padding: 20 }]}>No se pudieron cargar las noticias.</Text>}
      {items.map(n => (
        <Pressable key={n.id} style={[st.row, { flexDirection: 'column', alignItems: 'flex-start' }]} onPress={() => Linking.openURL(n.url)}>
          <Text style={st.rowTxt}>{n.title}</Text>
          <Text style={st.small}>{n.source_info?.name || n.source} · {new Date(n.published_on * 1000).toLocaleString()}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
