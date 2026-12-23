// Proveedores de datos: Binance (cripto, gratis, tiempo real) y Twelve Data (acciones, forex, oro; requiere API key gratuita)
export type Provider = 'binance' | 'td';
export type Sym = { id: string; provider: Provider; symbol: string; name: string; kind: string };
export type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number };
export type Quote = { price: number; change: number };

export const INTERVALS = [
  { key: '1m', label: '1m', bn: '1m', td: '1min' },
  { key: '3m', label: '3m', bn: '3m', td: null },
  { key: '5m', label: '5m', bn: '5m', td: '5min' },
  { key: '15m', label: '15m', bn: '15m', td: '15min' },
  { key: '30m', label: '30m', bn: '30m', td: '30min' },
  { key: '1h', label: '1H', bn: '1h', td: '1h' },
  { key: '2h', label: '2H', bn: '2h', td: '2h' },
  { key: '4h', label: '4H', bn: '4h', td: '4h' },
  { key: '1d', label: '1D', bn: '1d', td: '1day' },
  { key: '1w', label: '1S', bn: '1w', td: '1week' },
  { key: '1M', label: '1M', bn: '1M', td: '1month' },
] as const;
export type IntervalKey = (typeof INTERVALS)[number]['key'];
const SECS: Record<string, number> = { '1m': 60, '3m': 180, '5m': 300, '15m': 900, '30m': 1800, '1h': 3600, '2h': 7200, '4h': 14400, '1d': 86400, '1w': 604800, '1M': 2592000 };
export const intervalSecs = (k: IntervalKey) => SECS[k];

export const mk = (provider: Provider, symbol: string, name: string, kind: string): Sym => ({ id: `${provider}:${symbol}`, provider, symbol, name, kind });

export const PRESETS: Record<string, Sym[]> = {
  Cripto: [
    mk('binance', 'BTCUSDT', 'Bitcoin / Tether', 'cripto'), mk('binance', 'ETHUSDT', 'Ethereum / Tether', 'cripto'),
    mk('binance', 'SOLUSDT', 'Solana / Tether', 'cripto'), mk('binance', 'XRPUSDT', 'XRP / Tether', 'cripto'),
    mk('binance', 'BNBUSDT', 'BNB / Tether', 'cripto'), mk('binance', 'DOGEUSDT', 'Dogecoin / Tether', 'cripto'),
    mk('binance', 'ADAUSDT', 'Cardano / Tether', 'cripto'), mk('binance', 'BTCEUR', 'Bitcoin / Euro', 'cripto'),
  ],
  Forex: [
    mk('td', 'EUR/USD', 'Euro / Dólar', 'forex'), mk('td', 'GBP/USD', 'Libra / Dólar', 'forex'), mk('td', 'USD/JPY', 'Dólar / Yen', 'forex'),
    mk('td', 'EUR/CHF', 'Euro / Franco suizo', 'forex'), mk('td', 'AUD/USD', 'Dólar aus. / Dólar', 'forex'), mk('td', 'EUR/GBP', 'Euro / Libra', 'forex'),
  ],
  'Materias primas': [
    mk('td', 'XAU/USD', 'Oro', 'commodity'), mk('td', 'XAG/USD', 'Plata', 'commodity'), mk('td', 'WTI/USD', 'Petróleo WTI', 'commodity'), mk('td', 'BRENT/USD', 'Petróleo Brent', 'commodity'),
  ],
  Acciones: [
    mk('td', 'AAPL', 'Apple', 'acción'), mk('td', 'TSLA', 'Tesla', 'acción'), mk('td', 'NVDA', 'NVIDIA', 'acción'), mk('td', 'MSFT', 'Microsoft', 'acción'),
    mk('td', 'AMZN', 'Amazon', 'acción'), mk('td', 'META', 'Meta', 'acción'), mk('td', 'GOOGL', 'Alphabet', 'acción'),
  ],
  'Índices (ETF)': [
    mk('td', 'SPY', 'S&P 500 ETF', 'índice'), mk('td', 'QQQ', 'Nasdaq 100 ETF', 'índice'), mk('td', 'DIA', 'Dow Jones ETF', 'índice'), mk('td', 'IWM', 'Russell 2000 ETF', 'índice'),
  ],
};

export const DEFAULT_WATCHLIST: Sym[] = [
  PRESETS.Cripto[0], PRESETS.Cripto[1], PRESETS.Cripto[2], PRESETS['Materias primas'][0], PRESETS.Forex[0], PRESETS.Acciones[0], PRESETS.Acciones[2], PRESETS['Índices (ETF)'][0],
];

const BN = 'https://api.binance.com/api/v3';
const BN_WS = 'wss://stream.binance.com:9443';
const TD = 'https://api.twelvedata.com';

const tdTime = (s: string) => Date.parse(s.length <= 10 ? s + 'T00:00:00Z' : s.replace(' ', 'T') + 'Z') / 1000;

async function getJson(url: string) {
  const r = await fetch(url);
  const j = await r.json();
  if (j && (j.status === 'error' || j.code >= 400)) throw new Error(j.message || 'Error de datos');
  return j;
}

export async function fetchBars(s: Sym, iv: IntervalKey, tdKey: string, limit = 1000, before?: number): Promise<Bar[]> {
  const I = INTERVALS.find(i => i.key === iv)!;
  if (s.provider === 'binance') {
    const j = await getJson(`${BN}/klines?symbol=${s.symbol}&interval=${I.bn}&limit=${limit}${before ? `&endTime=${before * 1000 - 1}` : ''}`);
    return j.map((k: any[]) => ({ time: k[0] / 1000, open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }));
  }
  if (!tdKey) throw new Error('Añade tu API key gratuita de Twelve Data en Ajustes para ver acciones, forex y oro.');
  if (!I.td) throw new Error('Temporalidad no disponible para este mercado.');
  const j = await getJson(`${TD}/time_series?symbol=${encodeURIComponent(s.symbol)}&interval=${I.td}&outputsize=${Math.min(limit, 5000)}&timezone=UTC${before ? `&end_date=${encodeURIComponent(new Date((before - 1) * 1000).toISOString().slice(0, 19).replace('T', ' '))}` : ''}&apikey=${tdKey}`);
  return (j.values || []).map((v: any) => ({ time: tdTime(v.datetime), open: +v.open, high: +v.high, low: +v.low, close: +v.close, volume: +(v.volume || 0) })).reverse();
}

// Suscripción en vivo a la vela actual. Devuelve función para cancelar.
export function subscribeBars(s: Sym, iv: IntervalKey, tdKey: string, onBar: (b: Bar) => void): () => void {
  const I = INTERVALS.find(i => i.key === iv)!;
  if (s.provider === 'binance') {
    let ws: WebSocket | null = null, closed = false, retry: any;
    const open = () => {
      ws = new WebSocket(`${BN_WS}/ws/${s.symbol.toLowerCase()}@kline_${I.bn}`);
      ws.onmessage = e => { try { const k = JSON.parse(e.data as string).k; onBar({ time: k.t / 1000, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v }); } catch { /* mensaje inválido: se ignora */ } };
      ws.onclose = () => { if (!closed) retry = setTimeout(open, 3000); };
    };
    open();
    return () => { closed = true; clearTimeout(retry); ws?.close(); };
  }
  if (!tdKey || !I.td) return () => {};
  return tdLive(s, iv, tdKey, onBar);
}

// Acciones/forex/oro: WebSocket de Twelve Data (precio a precio). Si el plan no lo permite
// para este símbolo, no llega ningún tick y se usa consulta periódica como respaldo.
function tdLive(s: Sym, iv: IntervalKey, tdKey: string, onBar: (b: Bar) => void): () => void {
  const I = INTERVALS.find(i => i.key === iv)!;
  const secs = SECS[iv];
  let cur: Bar | null = null, closed = false, ws: WebSocket | null = null, hb: any, retry: any, pollT: any, gotTick = false, lastTick = 0;
  const bucket = (ts: number) => (secs <= 86400 ? Math.floor(ts / secs) * secs : cur ? cur.time : ts);
  const feed = (price: number, ts: number, vol = 0) => {
    if (!cur) return;
    const t = bucket(ts);
    if (secs <= 86400 && t > cur.time) cur = { time: t, open: price, high: price, low: price, close: price, volume: 0 };
    else cur = { ...cur, high: Math.max(cur.high, price), low: Math.min(cur.low, price), close: price };
    onBar(cur);
  };
  const poll = async () => {
    try {
      const j = await getJson(`${TD}/time_series?symbol=${encodeURIComponent(s.symbol)}&interval=${I.td}&outputsize=2&timezone=UTC&apikey=${tdKey}`);
      (j.values || []).slice().reverse().forEach((v: any) => { cur = { time: tdTime(v.datetime), open: +v.open, high: +v.high, low: +v.low, close: +v.close, volume: +(v.volume || 0) }; onBar(cur); });
    } catch {}
  };
  const open = () => {
    ws = new WebSocket(`wss://ws.twelvedata.com/v1/quotes/price?apikey=${tdKey}`);
    ws.onopen = () => {
      ws!.send(JSON.stringify({ action: 'subscribe', params: { symbols: s.symbol } }));
      hb = setInterval(() => ws?.readyState === 1 && ws.send(JSON.stringify({ action: 'heartbeat' })), 10000);
    };
    ws.onmessage = e => {
      try {
        const d = JSON.parse(e.data as string);
        if (d.event !== 'price') return;
        const price = d.price != null ? +d.price : d.bid != null && d.ask != null ? (+d.bid + +d.ask) / 2 : NaN;
        if (isNaN(price)) return;
        gotTick = true; lastTick = Date.now();
        feed(price, d.timestamp || Date.now() / 1000);
      } catch {}
    };
    ws.onclose = () => { clearInterval(hb); if (!closed) retry = setTimeout(open, 4000); };
  };
  // vela de partida para poder agregar ticks
  poll().then(() => { if (!closed) open(); });
  // respaldo: si no hay ticks en 30 s, consulta cada 20 s
  pollT = setInterval(() => { if (!gotTick || Date.now() - lastTick > 30000) poll(); }, 20000);
  return () => { closed = true; clearInterval(hb); clearTimeout(retry); clearInterval(pollT); ws?.close(); };
}

// Cotizaciones de la watchlist
export function subscribeQuotes(list: Sym[], tdKey: string, onQuote: (id: string, q: Quote) => void): () => void {
  const bn = list.filter(s => s.provider === 'binance');
  const td = list.filter(s => s.provider === 'td');
  let ws: WebSocket | null = null, closed = false, retry: any, timer: any;
  if (bn.length) {
    const open = () => {
      ws = new WebSocket(`${BN_WS}/stream?streams=${bn.map(s => s.symbol.toLowerCase() + '@miniTicker').join('/')}`);
      ws.onmessage = e => { try { const d = JSON.parse(e.data as string).data; const c = +d.c, o = +d.o; onQuote(`binance:${d.s}`, { price: c, change: ((c - o) / o) * 100 }); } catch { /* ignorar */ } };
      ws.onclose = () => { if (!closed) retry = setTimeout(open, 3000); };
    };
    open();
  }
  if (td.length && tdKey) {
    const poll = async () => {
      try {
        const j = await getJson(`${TD}/quote?symbol=${td.map(s => encodeURIComponent(s.symbol)).join(',')}&apikey=${tdKey}`);
        const map = td.length === 1 ? { [td[0].symbol]: j } : j;
        Object.entries<any>(map).forEach(([sym, q]) => { if (q && q.close) onQuote(`td:${sym}`, { price: +q.close, change: +q.percent_change }); });
      } catch {}
    };
    poll();
    timer = setInterval(poll, Math.max(60000, td.length * 9000));
  }
  return () => { closed = true; clearTimeout(retry); clearInterval(timer); ws?.close(); };
}

// Buscador de símbolos
let bnCache: string[] | null = null;
export async function searchSymbols(q: string, tdKey: string): Promise<Sym[]> {
  q = q.trim().toUpperCase();
  if (!q) return [];
  const out: Sym[] = [];
  try {
    if (!bnCache) bnCache = (await getJson(`${BN}/ticker/price`)).map((x: any) => x.symbol as string);
    bnCache!.filter(s => s.startsWith(q.replace('/', '')) && /(USDT|USDC|EUR|BTC)$/.test(s)).slice(0, 15)
      .forEach(s => out.push(mk('binance', s, 'Binance spot', 'cripto')));
  } catch {}
  try {
    const j = await getJson(`${TD}/symbol_search?symbol=${encodeURIComponent(q)}&outputsize=20${tdKey ? `&apikey=${tdKey}` : ''}`);
    (j.data || []).forEach((d: any) => {
      const kind = /Physical Currency|Digital Currency/.test(d.instrument_type) ? 'forex' : /ETF/.test(d.instrument_type) ? 'ETF' : /Index/.test(d.instrument_type) ? 'índice' : 'acción';
      if (kind === 'forex' && /USDT$/.test(d.symbol)) return;
      out.push(mk('td', d.symbol, `${d.instrument_name} · ${d.exchange}`, kind));
    });
  } catch {}
  const seen = new Set<string>();
  return out.filter(s => (seen.has(s.id) ? false : (seen.add(s.id), true)));
}

export function fmtPrice(p?: number) {
  if (p == null || isNaN(p)) return '—';
  const d = p >= 50 ? 2 : p >= 2 ? 3 : p >= 0.1 ? 5 : p >= 0.001 ? 6 : 8;
  return p.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
}
