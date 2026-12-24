declare const process: any; declare function require(n: string): any;
import * as E from '../src/chart/engine';
const src = (E as any).ENGINE_JS || (E as any).default || Object.values(E).find(v => typeof v === 'string');
try { new Function(String(src)); console.log('motor OK'); } catch (e: any) { console.log('ERROR', e.message); process.exit(1); }
