// Genera chart.html y la salida de IDA 50 sobre el escenario LONG para comprobar el dibujo con Playwright.
declare const process: any; declare function require(n: string): any;
import { chartHtml } from '../src/chartHtml';
import { IdaEngine } from '../src/ida/engine';
import { buildView } from '../src/ida/view';
import { longScenario } from './scenario';
const fs = require('fs'); const out = process.argv[2];
const mode = process.argv[3] || 'closed';
const tail: any = mode === 'pending' ? [] : [[114.4, 115.5, 0.2, 0.1], [115.5, 116.9, 0.3, 0.1]];
const bars = longScenario(tail); const e = new IdaEngine({ rsiMode: 'OFF', tfImpulse: 3600, tfStruct: 3600, tfContext: 3600, showStructure: true }, 3600, 2).feed(bars);
const v = buildView(e);
fs.writeFileSync(out + '/chart.html', chartHtml);
fs.writeFileSync(out + '/ida.json', JSON.stringify({ bars: bars.map(b => ({ time: b[0], open: b[1], high: b[2], low: b[3], close: b[4], volume: 100 })), view: v }));
console.log(v.panel.status, v.panel.rows.map(r => r.k + ': ' + r.v).join(' | '));
