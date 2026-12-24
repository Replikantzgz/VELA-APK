declare const process: any; declare function require(n: string): any;
import { IdaEngine } from '../src/ida/engine';
const fs = require('fs'); const bars = JSON.parse(fs.readFileSync(process.argv[2])); const tf = +process.argv[3];
const e = new IdaEngine(null, tf, 2).feed(bars);
for (const s of e.setups.filter(x => x.entry != null).slice(0, 14)) console.log(s.entryIdx, s.exitIdx, s.state, s.dir, s.mode, s.tps?.length);
