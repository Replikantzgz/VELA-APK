import { SCRIPT_HELP } from './scripts';

export type Provider = 'anthropic' | 'openai' | 'gemini' | 'nvidia' | 'compat';
export type AIConfig = { provider: Provider; key: string; model: string; baseUrl: string; withImage: boolean; auto: boolean; autoMins: number };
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
export type Result = { bias?: string; confidence?: number; summary?: string; support?: number[]; resistance?: number[]; entry?: number; stop?: number; target?: number };

const b64 = (d: string) => d.replace(/^data:image\/\w+;base64,/, '');

export async function askAI(cfg: AIConfig, system: string, msgs: Msg[], maxTokens = 1800): Promise<string> {
  if (!cfg.key) throw new Error('Falta la API key de la IA (Ajustes → IA).');
  const model = cfg.model || AI_DEFAULTS[cfg.provider].model;
  if (!model) throw new Error('Indica el modelo en Ajustes → IA.');
  let r: Response, j: any;
  if (cfg.provider === 'anthropic') {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': cfg.key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: msgs.map(m => ({ role: m.role, content: [...(m.image ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64(m.image) } }] : []), { type: 'text', text: m.text }] })) }),
    });
    j = await r.json(); if (!r.ok) throw new Error(j?.error?.message || `Error ${r.status}`);
    return (j.content || []).map((c: any) => c.text || '').join('');
  }
  if (cfg.provider === 'gemini') {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(cfg.key)}`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, generationConfig: { maxOutputTokens: maxTokens },
        contents: msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }, ...(m.image ? [{ inline_data: { mime_type: 'image/jpeg', data: b64(m.image) } }] : [])] })) }),
    });
    j = await r.json(); if (!r.ok) throw new Error(j?.error?.message || `Error ${r.status}`);
    return (j.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('');
  }
  const base = (cfg.provider === 'openai' ? 'https://api.openai.com/v1' : cfg.provider === 'nvidia' ? AI_DEFAULTS.nvidia.base! : cfg.baseUrl || AI_DEFAULTS.compat.base!).replace(/\/$/, '');
  r = await fetch(`${base}/chat/completions`, {
    method: 'POST', headers: { 'content-type': 'application/json', Authorization: `Bearer ${cfg.key}` },
    body: JSON.stringify({ model, ...(cfg.provider === 'nvidia' ? { max_tokens: maxTokens, temperature: 0.6, chat_template_kwargs: { enable_thinking: false } } : {}), messages: [{ role: 'system', content: system }, ...msgs.map(m => ({ role: m.role, content: m.image ? [{ type: 'text', text: m.text }, { type: 'image_url', image_url: { url: m.image } }] : m.text }))] }),
  });
  j = await r.json(); if (!r.ok) throw new Error(j?.error?.message || `Error ${r.status}`);
  return j.choices?.[0]?.message?.content || '';
}

export const SYSTEM_ANALYST = `Eres un analista técnico de mercados con mucha experiencia. Recibes datos reales de un gráfico (velas OHLCV recientes, valores de indicadores y a veces una imagen del gráfico).
Responde SIEMPRE en español, claro y conciso (máx. 220 palabras): 1) sesgo y estructura de tendencia, 2) niveles clave (soportes/resistencias), 3) lectura de los indicadores, 4) escenario alcista y bajista con invalidación, 5) riesgos.
No inventes datos que no aparezcan. No prometas resultados; esto no es asesoramiento financiero.
Termina SIEMPRE con un bloque json exacto, sin texto después:
\`\`\`json
{"bias":"alcista|bajista|neutral","confidence":0-100,"summary":"una frase","support":[precios],"resistance":[precios],"entry":precio_o_null,"stop":precio_o_null,"target":precio_o_null}
\`\`\``;

export const SYSTEM_SCRIPT = `Eres experto en escribir indicadores y estrategias para el motor de scripts de la app Vela (JavaScript). Devuelve SOLO el código dentro de un bloque \`\`\`js, sin explicaciones.
El código es el cuerpo de una función (sin function ni return). No uses librerías externas.
${SCRIPT_HELP}
Reglas: las series son arrays con un valor por vela (pueden tener null al inicio). Usa map(), series() o las funciones dadas para operar entre series. Si es un oscilador usa plot en escala propia (el usuario elige panel). Usa input() para parámetros. Si el usuario pide estrategia, añade entry/exit/risk.`;

export function describeSnapshot(s: Snapshot, extra?: string) {
  const d = s.decimals, f = (v: number) => (v == null ? 'na' : Number(v).toFixed(d));
  const last = s.bars[s.bars.length - 1];
  const hi = Math.max(...s.bars.map(b => b[2])), lo = Math.min(...s.bars.map(b => b[3]));
  const rows = s.bars.slice(-60).map(b => `${new Date(b[0] * 1000).toISOString().slice(5, 16).replace('T', ' ')},${f(b[1])},${f(b[2])},${f(b[3])},${f(b[4])},${b[5]}`).join('\n');
  return `Símbolo: ${s.label} · Temporalidad: ${s.tf}
Último precio: ${f(last[4])} · Rango de las ${s.bars.length} últimas velas: ${f(lo)} – ${f(hi)}${s.change24 != null ? ` · Cambio 24h: ${s.change24.toFixed(2)}%` : ''}
Indicadores activos (último valor): ${s.ind.map(i => `${i.name}=${i.values.map(v => (v == null ? 'na' : v)).join('/')}`).join('; ') || 'ninguno'}
Últimas 60 velas (hora UTC,O,H,L,C,Vol):
${rows}${extra ? `\n\nPregunta del usuario: ${extra}` : ''}`;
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
  (r.resistance || []).slice(0, 3).forEach((p, i) => p && out.push({ p, color: '#f23645', label: `R${i + 1} IA` }));
  (r.support || []).slice(0, 3).forEach((p, i) => p && out.push({ p, color: '#22ab94', label: `S${i + 1} IA` }));
  if (r.entry) out.push({ p: r.entry, color: '#2962ff', label: 'Entrada IA' });
  if (r.stop) out.push({ p: r.stop, color: '#ff9800', label: 'Stop IA' });
  if (r.target) out.push({ p: r.target, color: '#e040fb', label: 'Objetivo IA' });
  return out;
}

// ---- Vigilancia: solo avisar cuando la operación es clara ----
export const WATCH_EXTRA = `\n\nMODO VIGILANCIA: sé muy exigente. Solo rellena entry, stop y target si hay una operación CLARA y con buena relación riesgo/beneficio (≥1.5) alineada con la tendencia; en cualquier otro caso pon bias "neutral" y entry, stop y target a null. confidence debe reflejar la calidad real del setup.`;
export const WATCH_MIN_CONF = 70;
export type Signal = { dir: 'long' | 'short'; entry: number; stop: number; target: number; rr: number };
export function clearSignal(r: Result | null): Signal | null {
  if (!r || !r.entry || !r.stop || !r.target) return null;
  const dir = r.bias === 'alcista' ? 'long' : r.bias === 'bajista' ? 'short' : null;
  if (!dir || (r.confidence ?? 0) < WATCH_MIN_CONF) return null;
  const risk = dir === 'long' ? r.entry - r.stop : r.stop - r.entry;
  const reward = dir === 'long' ? r.target - r.entry : r.entry - r.target;
  if (risk <= 0 || reward <= 0) return null;
  const rr = reward / risk;
  return rr >= 1.5 ? { dir, entry: r.entry, stop: r.stop, target: r.target, rr } : null;
}
