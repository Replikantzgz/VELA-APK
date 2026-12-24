// Escenarios construidos a mano (deterministas) para probar rupturas, retesteos, reversión, stops y objetivos.
import { Bar } from './gen';
const T0 = 1735689600, TF = 3600;
type S = [number, number, number?, number?]; // open, close, mecha alta extra, mecha baja extra
export function build(spec: S[]): Bar[] { return spec.map((s, i) => [T0 + i * TF, s[0], Math.max(s[0], s[1]) + (s[2] ?? 0.1), Math.min(s[0], s[1]) - (s[3] ?? 0.1), s[1], 100]); }

// Escenario LONG de continuación: oscilación -> impulso alcista (BOS) -> acumulación -> ruptura -> retesteo del 50 % -> envolvente alcista
export function longScenario(tail: S[] = []): Bar[] {
  const s: S[] = [];
  const osc = [100, 101, 100, 99, 100, 101, 100, 99, 100, 99.2];
  osc.forEach((c, i) => s.push([i ? osc[i - 1] : 100, c, 0.4, 0.4]));
  // impulso: 10 velas alcistas de cuerpo 1.2
  let p = 99.2; for (let k = 0; k < 10; k++) { s.push([p, p + 1.2, 0.1, 0.1]); p += 1.2; }
  // acumulación 16 velas entre ~111.4 y ~113.4, con contactos repetidos en ambos extremos
  const top = 113.3, bot = 111.5, pat = [0.2, 0.9, 0.3, 0.8, 0.4, 0.7, 0.5, 0.6];
  for (let k = 0; k < 16; k++) { const hi = k % 4 === 2, lo = k % 4 === 0; const o = 112.4 + (k % 2 ? 0.3 : -0.3); const c = 112.4 + (k % 2 ? -0.2 : 0.2); s.push([o, c, hi ? top - Math.max(o, c) : 0.2, lo ? Math.min(o, c) - bot : 0.2]); void pat; }
  // ruptura (cierre > máximo + 0.1 ATR), extensión y vela bajista previa al contacto
  s.push([113.0, 114.6, 0.1, 0.1]);   // ruptura
  s.push([114.6, 116.0, 0.4, 0.1]);   // extremo 116.4
  s.push([116.0, 114.0, 0.1, 0.1]);   // retroceso bajista
  s.push([114.0, 112.7, 0.1, 0.1]);   // retroceso: toca el 50 % (≈112.4)
  s.push([112.6, 114.3, 0.1, 0.2]);   // envolvente alcista (low 112.4)
  return build(s.concat(tail));
}
