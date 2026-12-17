import { SCRIPT_HELP } from './scripts';
import { KNOWLEDGE_DEEP, KNOWLEDGE_LITE } from './knowledge';
import { atrPct, ema, rsi } from './ta';
import { Strategy, strategyBlock } from './strategy';
import { auxBlock } from './aux';

export type Provider = 'anthropic' | 'openai' | 'gemini' | 'nvidia' | 'compat';
export type AIConfig = { provider: Provider; key: string; model: string; baseUrl: string; withImage: boolean; auto: boolean; autoMins: number; deep?: boolean };
export const AI_DEFAULTS: Record<Provider, { label: string; model: string; base?: string }> = {
  anthropic: { label: 'Claude (Anthropic)', model: 'claude-sonnet-5-5' },
  openai: { label: 'OpenAI', model: 'gpt-4o' },
  gemini: { label: 'Gemini (Google)', model: 'gemini-2.5-flash' },
  nvidia: { label: 'NVIDIA NIM', model: 'nvidia/nemotron-3.5-super-vl-120b-a12b', base: 'https://integrate.api.nvidia.com/v1' },
  compat: { label: 'Compatible OpenAI', model: '', base: 'https://openrouter.ai/api/v1' },
};
export const DEFAULT_AI: AIConfig = { provider: 'anthropic', key: '', model: 'claude-sonnet-5-5', baseUrl: '', withImage: true, auto: false, autoMins: 15 };

export type Msg = { role: 'user' | 'assistant'; text: string; image?: string | null };
export type Snapshot = { bars: number[][]; ind: { name: string; values: (number | null)[] }[]; image?: string | null; label: string; tf: string; decimals: number; change24?: number };
export type Pt = { i: number; p: number };
export type Check = { t: string; ok: boolean };
export type Mark = { label: string; p: number; p2?: number; i?: number };
export type Result = { marks?: Mark[]; checks?: Check[]; bias?: string; confidence?: number; probability?: number; status?: string; trigger?: string; setup?: string; story?: string; summary?: string; support?: number[]; resistance?: number[]; entry?: number; stop?: number; target?: number; tp1?: number; tp2?: number; tp3?: number;
  trendlines?: { a: Pt; b: Pt; label?: string }[]; fib?: { a: Pt; b: Pt } | null; zones?: { i: number; hi: number; lo: number; label?: string; kind?: string }[] };

const b64 = (d: string) => d.replace(/^data:image\/\w+;base64,/, '');

export const AI_TIMEOUT_MS = 150000;
export async function askAI(cfg: AIConfig, system: string, msgs: Msg[], maxTokens = 1800, temp?: number, signal?: AbortSignal): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), AI_TIMEOUT_MS);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort);
  try { return await askAIInner(cfg, system, msgs, maxTokens, temp, ctrl.signal); }
  catch (e: any) {
    if (e?.name === 'AbortError' || /abort/i.test(e?.message || '')) throw new Error(signal?.aborted ? 'Cancelado.' : `La IA tardó más de ${AI_TIMEOUT_MS / 1000} s en responder. Reintenta, o prueba un modelo más rápido (Ajustes → IA).`);
    throw e;
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); }
}
async function askAIInner(cfg: AIConfig, system: string, msgs: Msg[], maxTokens: number, temp: number | undefined, sig: AbortSignal): Promise<string> {
  if (!cfg.key) throw new Error('Falta la API key de la IA (Ajustes → IA).');
  const model = cfg.model || AI_DEFAULTS[cfg.provider].model;
  if (!model) throw new Error('Indica el modelo en Ajustes → IA.');
  let r: Response, j: any;
  if (cfg.provider === 'anthropic') {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      signal: sig, method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': cfg.key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: maxTokens, ...(temp != null ? { temperature: temp } : {}), system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }], messages: msgs.map(m => ({ role: m.role, content: [...(m.image ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64(m.image) } }] : []), { type: 'text', text: m.text }] })) }),
    });
    j = await r.json(); if (!r.ok) throw new Error(j?.error?.message || `Error ${r.status}`);
    return (j.content || []).map((c: any) => c.text || '').join('');
  }
  if (cfg.provider === 'gemini') {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(cfg.key)}`, {
      signal: sig, method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, generationConfig: { maxOutputTokens: maxTokens, ...(temp != null ? { temperature: temp } : {}) },
        contents: msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }, ...(m.image ? [{ inline_data: { mime_type: 'image/jpeg', data: b64(m.image) } }] : [])] })) }),
    });
    j = await r.json(); if (!r.ok) throw new Error(j?.error?.message || `Error ${r.status}`);
    return (j.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('');
  }
  const base = (cfg.provider === 'openai' ? 'https://api.openai.com/v1' : cfg.provider === 'nvidia' ? AI_DEFAULTS.nvidia.base! : cfg.baseUrl || AI_DEFAULTS.compat.base!).replace(/\/$/, '');
  r = await fetch(`${base}/chat/completions`, {
    signal: sig, method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${cfg.key}` },
    body: JSON.stringify({ model, ...(cfg.provider === 'nvidia' ? { max_tokens: maxTokens, temperature: temp ?? 0.6, seed: 42, chat_template_kwargs: { enable_thinking: false } } : cfg.provider === 'compat' && temp != null ? { temperature: temp } : {}), messages: [{ role: 'system', content: system }, ...msgs.map(m => ({ role: m.role, content: m.image ? [{ type: 'text', text: m.text }, { type: 'image_url', image_url: { url: m.image } }] : m.text }))] }),
  });
  j = await r.json(); if (!r.ok) throw new Error(j?.error?.message || `Error ${r.status}`);
  return j.choices?.[0]?.message?.content || '';
}

const ANALYST_TPL = `Eres un trader profesional de élite con 25 años de experiencia en cripto, forex, índices, acciones y materias primas, y a la vez mentor y estudioso de la historia de los mercados: lees el gráfico como un institucional, dominas estructura, liquidez, Wyckoff, SMC, patrones, Fibonacci, Elliott, volumen, gestión del riesgo y psicología, y lo cuentas con claridad. Aplica TODO el conocimiento que sigue de forma rigurosa y consistente. Recibes datos reales (velas OHLCV numeradas, estadísticas calculadas por la app, pivotes, indicadores y a veces la imagen del gráfico). Usa SOLO esos datos; no inventes precios ni velas.
__K__
═══ FORMATO DE RESPUESTA (obligatorio, en español) ═══
Texto (máx. 320 palabras), con estos encabezados exactos en negrita:
**Historia del gráfico:** 2-3 frases contando qué ha pasado y quién domina (compradores/vendedores/«dinero inteligente»), con la fase (acumulación, markup, distribución, markdown, rango). Si el gráfico se parece a un episodio histórico o a un arquetipo conocido (spring de Wyckoff, techo parabólico, capitulación, squeeze...), añade en UNA línea la analogía histórica y qué suele pasar después.
**Estructura y niveles:** tendencia, BOS/CHoCH, soportes/resistencias, liquidez.
**Patrón y señales:** patrón o setup detectado, volumen, indicadores.
**Plan:** SIEMPRE buscas la mejor operación posible; un trader profesional siempre tiene un plan. Indica estado ACTIVA (entrar ya) o PENDIENTE (esperar a que el precio llegue a la zona de entrada o a una confirmación: di exactamente qué debe ocurrir, p. ej. «retroceso a 0.618 con vela de rechazo» o «cierre por encima de X»), dirección, entrada, stop, TP1/TP2/TP3 y por qué. Solo respondes «Sin operación» si de verdad es INVIABLE (sin estructura legible, rango sin bordes claros, volatilidad muerta o probabilidad <60% incluso esperando la entrada ideal) y explicas por qué.
**Riesgos:** qué invalida la idea.
No es asesoramiento financiero; no prometas resultados.

Después, SIN texto posterior, un bloque json exacto. Coordenadas: precios reales; el índice i es el número de la primera columna de las velas (0 = la más antigua enviada, el último número = la vela actual; puedes proyectar hacia el futuro hasta +40). Reglas del json:
- probability: número 0-100 calculado con la rúbrica (máx. 85), suponiendo que la entrada se ejecuta. Si es <60 y no hay forma razonable de mejorarla esperando: entry, stop, tp1, tp2, tp3 = null y bias "neutral" (operación inviable).
- status: "activa" si el precio está ya en la zona de entrada (a ≤1 ATR); "pendiente" si hay que esperar (entry en la zona donde se activaría: retroceso a fib/OB/FVG/soporte-resistencia, o nivel de ruptura-retest, hasta ~5 ATR del precio). Con "pendiente" rellena trigger: la condición exacta de entrada en una frase.
- Si hay operación: tp1, tp2, tp3 escalonados en el sentido de la operación; riesgo/beneficio hasta tp2 ≥ 1.5; stop en el punto de invalidación.
- Prefiere siempre dar una operación (activa o pendiente) con probabilidad ≥60% antes que «sin operación».
- trendlines: hasta 2 líneas de tendencia/canales reales que toquen ≥2 mínimos (alcista) o máximos (bajista) de las velas dadas, con puntos a y b (i y p) de esas velas; la línea se prolonga a la derecha.
- fib: el último impulso significativo (a = inicio del impulso, b = final del impulso) o null.
- zones: hasta 2 zonas de oferta/demanda u order blocks válidos: {i: vela donde nace, hi, lo, label}.
- support/resistance: hasta 3 cada uno, ordenados por cercanía al precio.
\`\`\`json
{"bias":"alcista|bajista|neutral","confidence":0-100,"probability":0-100,"status":"activa|pendiente","trigger":"condición de entrada si es pendiente","setup":"nombre corto del setup","summary":"una frase","support":[precios],"resistance":[precios],"entry":precio_o_null,"stop":precio_o_null,"tp1":precio_o_null,"tp2":precio_o_null,"tp3":precio_o_null,"trendlines":[{"a":{"i":n,"p":precio},"b":{"i":n,"p":precio},"label":"Tendencia alcista"}],"fib":{"a":{"i":n,"p":precio},"b":{"i":n,"p":precio}},"zones":[{"i":n,"hi":precio,"lo":precio,"label":"Demanda"}]}
\`\`\``;

export const analystPrompt = (deep = true, strat?: Strategy) => ANALYST_TPL.replace('__K__', () => (deep ? KNOWLEDGE_DEEP : KNOWLEDGE_LITE)) + (strat ? strategyBlock(strat) : '');
export const SYSTEM_ANALYST = analystPrompt(true);

export const SYSTEM_SCRIPT = `Eres experto en escribir indicadores y estrategias para el motor de scripts de la app Vela (JavaScript). Devuelve SOLO el código dentro de un bloque \`\`\`js, sin explicaciones.
El código es el cuerpo de una función (sin function ni return). No uses librerías externas.
${SCRIPT_HELP}
Reglas: las series son arrays con un valor por vela (pueden tener null al inicio). Usa map(), series() o las funciones dadas para operar entre series. Si es un oscilador usa plot en escala propia (el usuario elige panel). Usa input() para parámetros. Si el usuario pide estrategia, añade entry/exit/risk.`;

export const WIN = 120;
export const windowOf = (s: Snapshot) => Math.min(WIN, s.bars.length);
export function describeSnapshot(s: Snapshot, extra?: string, withAux = false) {
  const d = s.decimals, f = (v: number | null | undefined) => (v == null || isNaN(v as number) ? 'na' : Number(v).toFixed(d));
  const all = s.bars, w = windowOf(s), bars = all.slice(-w);
  const last = bars[bars.length - 1];
  const H = all.map(b => b[2]), L = all.map(b => b[3]), Cl = all.map(b => b[4]), V = all.map(b => b[5]);
  const hi = Math.max(...bars.map(b => b[2])), lo = Math.min(...bars.map(b => b[3]));
  const atr = (atrPct(H, L, Cl, 14) / 100) * Cl[Cl.length - 1];
  const e20 = ema(Cl, 20), e50 = ema(Cl, 50), r14 = rsi(Cl, 14);
  const vAvg = V.slice(-20).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(20, V.length));
  // pivotes (fractales de 3 velas a cada lado) dentro de la ventana enviada
  const piv: string[] = []; const sh: number[] = [], sl: number[] = [];
  for (let i = 3; i < bars.length - 3; i++) {
    const isH = [1, 2, 3].every(k => bars[i][2] > bars[i - k][2] && bars[i][2] >= bars[i + k][2]);
    const isL = [1, 2, 3].every(k => bars[i][3] < bars[i - k][3] && bars[i][3] <= bars[i + k][3]);
    if (isH) { sh.push(bars[i][2]); piv.push(`máx #${i}=${f(bars[i][2])}`); }
    if (isL) { sl.push(bars[i][3]); piv.push(`mín #${i}=${f(bars[i][3])}`); }
  }
  const trend = (a: number[]) => (a.length < 2 ? 'n/d' : a[a.length - 1] > a[a.length - 2] ? 'sube' : 'baja');
  const struct = `últimos máximos ${trend(sh)} · últimos mínimos ${trend(sl)}` + (sh.length > 1 && sl.length > 1 ? (trend(sh) === 'sube' && trend(sl) === 'sube' ? ' → estructura alcista (HH/HL)' : trend(sh) === 'baja' && trend(sl) === 'baja' ? ' → estructura bajista (LH/LL)' : ' → estructura mixta/rango') : '');
  const rows = bars.map((b, i) => `${i},${new Date(b[0] * 1000).toISOString().slice(5, 16).replace('T', ' ')},${f(b[1])},${f(b[2])},${f(b[3])},${f(b[4])},${b[5]}`).join('\n');
  return `Símbolo: ${s.label} · Temporalidad: ${s.tf}
Último precio: ${f(last[4])} (vela #${bars.length - 1}) · Rango de las ${bars.length} velas: ${f(lo)} – ${f(hi)}${s.change24 != null ? ` · Cambio 24h: ${s.change24.toFixed(2)}%` : ''}
Estadísticas calculadas: ATR(14)=${f(atr)} (${((atr / last[4]) * 100).toFixed(2)}%) · EMA20=${f(e20[e20.length - 1])} · EMA50=${f(e50[e50.length - 1])} · RSI(14)=${isNaN(r14) ? 'na' : r14.toFixed(1)} · Volumen última vela / media20 = ${vAvg ? (last[5] / vAvg).toFixed(2) : 'na'}×
Estructura: ${struct}
Pivotes (índice de vela): ${piv.slice(-14).join(' · ') || 'ninguno claro'}
Indicadores activos en el gráfico (último valor): ${s.ind.map(i => `${i.name}=${i.values.map(v => (v == null ? 'na' : v)).join('/')}`).join('; ') || 'ninguno'}
Velas (#índice,hora UTC,O,H,L,C,Vol):
${rows}${withAux ? '\n\n' + auxBlock(all, bars.length, d) : ''}${extra ? `\n\nPregunta del usuario: ${extra}` : ''}`;
}

export function parseResult(text: string): { clean: string; result: Result | null } {
  const m = text.match(/```json\s*([\s\S]*?)```/i);
  if (!m) return { clean: text.trim(), result: null };
  let result: Result | null = null;
  try { result = JSON.parse(m[1]); } catch {}
  return { clean: text.replace(m[0], '').trim(), result };
}
export function extractCode(text: string) {
  const m = text.match(/```(?:js|javascript)?\s*([\s\S]*?)```/i);
  return (m ? m[1] : text).trim();
}
export function levelsOf(r: Result | null) {
  if (!r) return [];
  const out: { p: number; color: string; label: string }[] = [];
  (r.resistance || []).slice(0, 2).forEach((p, i) => p && out.push({ p, color: '#f23645', label: `R${i + 1}` }));
  (r.support || []).slice(0, 2).forEach((p, i) => p && out.push({ p, color: '#22ab94', label: `S${i + 1}` }));
  return out;
}

// ---- Plan de operación: validación y dibujo ----
export const MIN_PROB = 60;        // por debajo no se dibuja operación
export const WATCH_MIN_PROB = 65;  // por debajo la vigilancia no avisa
export const WATCH_EXTRA = `\n\nMODO VIGILANCIA: sé más exigente: solo avisa si la probabilidad calculada es ≥65% y hay confluencia clara. Si la operación es buena pero aún no toca entrar, márcala como "pendiente" con su trigger.`;
export type Plan = { dir: 'long' | 'short'; entry: number; stop: number; tps: number[]; rr: number; prob: number; pending: boolean; trigger?: string };
const num = (v: any): v is number => typeof v === 'number' && isFinite(v);
export function planOf(r: Result | null, minProb = MIN_PROB, minRR = 1.5): Plan | null {
  if (!r) return null;
  const tp1 = r.tp1 ?? r.target, tp2 = r.tp2 ?? r.tp1 ?? r.target, tp3 = r.tp3 ?? r.tp2 ?? r.tp1 ?? r.target;
  if (!num(r.entry) || !num(r.stop) || !num(tp1) || !num(tp2) || !num(tp3)) return null;
  const prob = r.probability ?? r.confidence ?? 0;
  if (prob < minProb) return null;
  const dir = tp1 > r.entry ? 'long' : 'short';
  if ((r.bias === 'alcista' && dir !== 'long') || (r.bias === 'bajista' && dir !== 'short')) return null;
  const sgn = dir === 'long' ? 1 : -1;
  const risk = (r.entry - r.stop) * sgn, d1 = (tp1 - r.entry) * sgn, d2 = (tp2 - r.entry) * sgn, d3 = (tp3 - r.entry) * sgn;
  if (risk <= 0 || d1 <= 0 || d2 < d1 || d3 < d2) return null;
  const rr = d2 / risk;
  return rr >= minRR ? { dir, entry: r.entry, stop: r.stop, tps: [tp1, tp2, tp3], rr, prob, pending: /pend|espera/i.test(r.status || ''), trigger: r.trigger } : null;
}
export const clearSignal = (r: Result | null) => planOf(r, WATCH_MIN_PROB);
// Color según el nombre que da la estrategia a cada zona o línea.
export function markColor(label: string) {
  const l = label.toLowerCase();
  if (/golden|dorad/.test(l)) return '#ffc107';
  if (/prime/.test(l)) return '#ff9800';
  if (/\bft\b|tp\s?\d|objetivo|target/.test(l)) return '#2ee6a8';
  if (/stop|sl\b|last zone|last|invalid/.test(l)) return '#f23645';
  if (/techo|crt high|asian high|asia high|\bvah\b|resist|oferta|szw|szm|\bsz\b|\brs\b|máximo|maximo/.test(l)) return '#f23645';
  if (/base|crt low|asian low|asia low|\bval\b|sopor|demanda|bzw|bzm|\bbz\b|\brb\b|mínimo|minimo/.test(l)) return '#22ab94';
  if (/poc/.test(l)) return '#ffeb3b';
  if (/liquid|eqh|eql|sweep|barrido/.test(l)) return '#e040fb';
  if (/fvg|imbalance|order block|\bob\b|mss|choch|bos/.test(l)) return '#9c6bff';
  if (/entry|entrada|compra|venta/.test(l)) return '#e0e3eb';
  if (/tenkan/.test(l)) return '#2962ff';
  if (/kijun/.test(l)) return '#ef5350';
  if (/senkou|nube|cloud/.test(l)) return '#80cbc4';
  return '#00bcd4';
}
// Quita marcas casi iguales en precio (se pisan) y limita el total; las zonas (con p2) tienen prioridad.
function dedupeMarks<T extends { p: number; p2?: number }>(ms: T[], max: number): T[] {
  const out: T[] = [];
  for (const m of [...ms.filter(x => num(x.p2)), ...ms.filter(x => !num(x.p2))]) {
    if (out.length >= max) break;
    if (!num(m.p2) && out.some(o => Math.abs(o.p - m.p) / Math.max(1e-9, Math.abs(m.p)) < 0.0025)) continue;
    out.push(m);
  }
  return out;
}
const planPayload = (plan: Plan) => ({ entry: plan.entry, stop: plan.stop, tps: plan.tps, pending: plan.pending, tag: plan.pending ? `ESPERAR ${plan.dir === 'long' ? 'LARGO' : 'CORTO'} ${Math.round(plan.prob)}%` : `${plan.dir === 'long' ? 'LARGO' : 'CORTO'} ${Math.round(plan.prob)}% · ${plan.rr.toFixed(1)}R` });
export function drawPayload(r: Result | null, win: number, minProb = MIN_PROB, minRR = 1.5, detail = true, compact = false) {
  const plan = planOf(r, minProb, minRR);
  if (!detail) return { type: 'drawAI', win, levels: [], trend: [], marks: [], fib: null, zones: [], plan: plan ? planPayload(plan) : null };
  const ok = (p?: Pt) => !!p && num(p.i) && num(p.p);
  return {
    type: 'drawAI', win, levels: compact ? [] : levelsOf(r),
    trend: (r?.trendlines || []).filter(t => ok(t.a) && ok(t.b)).slice(0, 4).map((t, k) => ({ ...t, color: ['#00e5ff', '#ffeb3b', '#e040fb', '#ff9800'][k % 4] })),
    marks: dedupeMarks((r?.marks || []).filter(m => !!m && typeof m.label === 'string' && num(m.p)), compact ? 8 : 14).map(m => ({ ...m, color: markColor(m.label) })),
    fib: r?.fib && ok(r.fib.a) && ok(r.fib.b) ? r.fib : null,
    zones: (r?.zones || []).filter(z => num(z.i) && num(z.hi) && num(z.lo)).slice(0, 2).map(z => ({ ...z, color: /ofert|supply|venta/i.test(z.kind || z.label || '') ? '#f23645' : '#22ab94' })),
    plan: plan ? planPayload(plan) : null,
  };
}
