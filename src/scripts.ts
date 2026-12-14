export type Script = { id: string; name: string; code: string; pane: boolean; params: Record<string, any> };

export const SCRIPT_HELP = `Variables (series con un valor por vela): open, high, low, close, volume, time, hl2, hlc3, ohlc4
Funciones sobre series: sma(x,n) ema wma hma dema tema vwma rma stdev highest lowest sum cum change roc shift ref
Indicadores: rsi(x,n) atr(n) tr() vwap() stoch(x,n) adx(n) linreg(x,n) pivots(izq,der)
Utilidades: map((a,b)=>a-b, A, B)  series(i=>close[i]-open[i])  crossover(a,b)  crossunder(a,b)  nz(v)
Ajustes: input('Periodo', 14) crea un parámetro editable
Dibujo: plot(serie,{color,width,style:'line'|'hist'|'dots'|'area',colors})  hline(70)  marker(condicion,{pos:'belowBar',shape:'arrowUp',color,text})
Estrategia: entry(cond,'long'|'short')  exit(cond)  risk({sl:2,tp:4,fee:0.05})   (sl/tp/fee en %)`;

export const TEMPLATES: { name: string; pane: boolean; code: string }[] = [
  { name: 'Cruce de medias (estrategia)', pane: false, code: `const f = input('Rápida', 9);
const s = input('Lenta', 21);
const a = ema(close, f), b = ema(close, s);
plot(a, {color:'#2962ff'});
plot(b, {color:'#ff9800'});
entry(crossover(a, b), 'long');
exit(crossunder(a, b));
risk({sl:3, tp:6, fee:0.05});` },
  { name: 'RSI sobreventa (estrategia)', pane: true, code: `const n = input('Periodo', 14);
const r = rsi(close, n);
plot(r, {color:'#7e57c2'});
hline(70); hline(30);
entry(crossover(r, 30), 'long');
exit(crossover(r, 70));
risk({sl:2, tp:4, fee:0.05});` },
  { name: 'Ruptura de Donchian (largo y corto)', pane: false, code: `const n = input('Periodo', 20);
const hi = ref(highest(high, n), 1), lo = ref(lowest(low, n), 1);
plot(hi, {color:'#22ab94', last:false});
plot(lo, {color:'#f23645', last:false});
entry(map((c,h)=>c>h, close, hi), 'long');
entry(map((c,l)=>c<l, close, lo), 'short');
risk({sl:2.5, fee:0.05});` },
  { name: 'Bollinger + RSI (reversión)', pane: false, code: `const n = input('Periodo', 20), k = input('Desviaciones', 2);
const m = sma(close, n), d = stdev(close, n, m);
const up = map((a,b)=>a+k*b, m, d), dn = map((a,b)=>a-k*b, m, d);
const r = rsi(close, 14);
plot(up, {color:'#f23645', last:false}); plot(dn, {color:'#22ab94', last:false}); plot(m, {color:'#787b86'});
entry(map((c,l,x)=>c<l && x<30, close, dn, r), 'long');
exit(map((c,a)=>c>a, close, m));
risk({sl:2, fee:0.05});` },
  { name: 'Histograma de volumen relativo', pane: true, code: `const m = sma(volume, 20);
const rel = map((v,a)=>v/a, volume, m);
plot(rel, {style:'hist', colors: rel.map(v => v==null ? null : v>=2 ? '#ff9800' : '#787b86')});
hline(1); hline(2);` },
  { name: 'Velas de rango amplio (marcadores)', pane: false, code: `const a = atr(14);
const big = map((h,l,x)=>(h-l) > 2*x, high, low, a);
marker(big, {pos:'aboveBar', shape:'circle', color:'#ff9800', text:'ATR x2'});` },
  { name: 'Tendencia por EMA 200 + pullback', pane: false, code: `const e = ema(close, input('EMA tendencia', 200));
const r = rsi(close, 14);
plot(e, {color:'#e040fb', width:2});
entry(map((c,x,y)=>c>x && y<40, close, e, r), 'long');
exit(map((y)=>y>65, r));
risk({sl:3, fee:0.05});` },
  { name: 'En blanco', pane: false, code: `// Tu indicador. Mira la ayuda para ver las funciones disponibles.
plot(ema(close, 20), {color:'#2962ff'});` },
];
