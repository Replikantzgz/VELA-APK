export type ParamSpec = { k: string; label: string; def: number };
export type IndMeta = { key: string; name: string; short: string; group: string; color?: string; params: ParamSpec[]; desc?: string };
export type IndInst = { id: string; key: string; params: Record<string, any> };

const n = (def = 14, label = 'Periodo'): ParamSpec => ({ k: 'n', label, def });
const M = (key: string, name: string, short: string, group: string, params: ParamSpec[] = [], color?: string, desc?: string): IndMeta => ({ key, name, short, group, params, color, desc });

export const INDS: IndMeta[] = [
  // Medias móviles
  M('sma', 'Media móvil simple', 'SMA', 'Medias móviles', [n(20)], '#f7c548'),
  M('ema', 'Media móvil exponencial', 'EMA', 'Medias móviles', [n(21)], '#ff9800'),
  M('wma', 'Media móvil ponderada', 'WMA', 'Medias móviles', [n(20)], '#8bc34a'),
  M('hma', 'Media de Hull', 'HMA', 'Medias móviles', [n(21)], '#00bcd4'),
  M('dema', 'Media exponencial doble', 'DEMA', 'Medias móviles', [n(21)], '#e040fb'),
  M('tema', 'Media exponencial triple', 'TEMA', 'Medias móviles', [n(21)], '#ff5252'),
  M('vwma', 'Media ponderada por volumen', 'VWMA', 'Medias móviles', [n(20)], '#2962ff'),
  M('alli', 'Alligator de Williams', 'Alligator', 'Medias móviles'),
  // Canales y volatilidad (sobre el precio)
  M('bb', 'Bandas de Bollinger', 'BB', 'Bandas y canales', [n(20), { k: 'm', label: 'Desviaciones', def: 2 }], '#2962ff'),
  M('kc', 'Canal de Keltner', 'KC', 'Bandas y canales', [n(20), { k: 'an', label: 'Periodo ATR', def: 10 }, { k: 'm', label: 'Multiplicador', def: 1.5 }], '#ff9800'),
  M('don', 'Canal de Donchian', 'Donchian', 'Bandas y canales', [n(20)]),
  M('env', 'Envolvente de media móvil', 'Env', 'Bandas y canales', [n(20), { k: 'pct', label: '% desviación', def: 2.5 }], '#ff9800'),
  M('linreg', 'Canal de regresión lineal', 'LinReg', 'Bandas y canales', [n(100)], '#ff9800'),
  M('pd', 'Premium y descuento (rango)', 'P/D', 'Bandas y canales', [n(50)]),
  // Tendencia
  M('vwap', 'VWAP (diario)', 'VWAP', 'Tendencia', [], '#ab47bc'),
  M('st', 'Supertrend', 'ST', 'Tendencia', [n(10), { k: 'm', label: 'Multiplicador', def: 3 }]),
  M('ichi', 'Ichimoku', 'Ichimoku', 'Tendencia', [{ k: 't', label: 'Tenkan', def: 9 }, { k: 'k', label: 'Kijun', def: 26 }, { k: 'b', label: 'Senkou B', def: 52 }]),
  M('psar', 'SAR parabólico', 'SAR', 'Tendencia', [{ k: 'step', label: 'Paso', def: 0.02 }, { k: 'max', label: 'Máximo', def: 0.2 }], '#e040fb'),
  M('pivots', 'Puntos pivote (diarios)', 'Pivotes', 'Tendencia'),
  // Estructura / SMC
  M('fractals', 'Fractales de Williams', 'Fractales', 'Estructura'),
  M('swings', 'Máximos y mínimos (swings)', 'Swings', 'Estructura', [n(5, 'Barras a cada lado')]),
  M('bos', 'Ruptura de estructura (BOS)', 'BOS', 'Estructura', [n(5, 'Barras a cada lado')]),
  M('fvg', 'Fair Value Gap', 'FVG', 'Estructura', [{ k: 'min', label: 'Tamaño mín. %', def: 0.1 }]),
  // Osciladores
  M('rsi', 'RSI', 'RSI', 'Osciladores', [n(14)], '#7e57c2'),
  M('macd', 'MACD', 'MACD', 'Osciladores', [{ k: 'f', label: 'Rápida', def: 12 }, { k: 's', label: 'Lenta', def: 26 }, { k: 'sg', label: 'Señal', def: 9 }]),
  M('stoch', 'Estocástico', 'Stoch', 'Osciladores', [{ k: 'k', label: '%K', def: 14 }, { k: 'sm', label: 'Suavizado', def: 3 }, { k: 'd', label: '%D', def: 3 }]),
  M('stochrsi', 'Estocástico RSI', 'StochRSI', 'Osciladores', [n(14), { k: 'k', label: '%K', def: 3 }, { k: 'd', label: '%D', def: 3 }]),
  M('kdj', 'KDJ', 'KDJ', 'Osciladores', [n(9)]),
  M('cci', 'CCI', 'CCI', 'Osciladores', [n(20)], '#2962ff'),
  M('wr', 'Williams %R', '%R', 'Osciladores', [n(14)], '#7e57c2'),
  M('mfi', 'Money Flow Index', 'MFI', 'Osciladores', [n(14)], '#00bcd4'),
  M('roc', 'Tasa de cambio (ROC)', 'ROC', 'Osciladores', [n(12)], '#2962ff'),
  M('mom', 'Momento', 'Mom', 'Osciladores', [n(10)], '#2962ff'),
  M('trix', 'TRIX', 'TRIX', 'Osciladores', [n(15)], '#ff9800'),
  M('ao', 'Awesome Oscillator', 'AO', 'Osciladores'),
  M('aroon', 'Aroon', 'Aroon', 'Osciladores', [n(25)]),
  M('uo', 'Oscilador último', 'UO', 'Osciladores', [], '#ff9800'),
  M('ppo', 'Oscilador de precio (PPO)', 'PPO', 'Osciladores', [{ k: 'f', label: 'Rápida', def: 12 }, { k: 's', label: 'Lenta', def: 26 }, { k: 'sg', label: 'Señal', def: 9 }]),
  M('dpo', 'DPO', 'DPO', 'Osciladores', [n(20)], '#8bc34a'),
  M('sqz', 'Squeeze Momentum', 'Squeeze', 'Osciladores', [n(20)]),
  // Fuerza de tendencia y volatilidad (panel)
  M('adx', 'ADX / DMI', 'ADX', 'Fuerza y volatilidad', [n(14)]),
  M('vortex', 'Vortex', 'Vortex', 'Fuerza y volatilidad', [n(14)]),
  M('chop', 'Choppiness Index', 'CHOP', 'Fuerza y volatilidad', [n(14)], '#ff9800'),
  M('atr', 'ATR', 'ATR', 'Fuerza y volatilidad', [n(14)], '#f23645'),
  M('stdev', 'Desviación típica', 'StDev', 'Fuerza y volatilidad', [n(20)], '#f23645'),
  M('bbp', 'Bollinger %B', '%B', 'Fuerza y volatilidad', [n(20), { k: 'm', label: 'Desviaciones', def: 2 }], '#2962ff'),
  M('bbw', 'Ancho de Bollinger', 'BBW', 'Fuerza y volatilidad', [n(20), { k: 'm', label: 'Desviaciones', def: 2 }], '#2962ff'),
  M('zscore', 'Z-Score', 'Z', 'Fuerza y volatilidad', [n(20)], '#7e57c2'),
  // Volumen
  M('vol', 'Volumen', 'Vol', 'Volumen'),
  M('rvol', 'Volumen relativo', 'RVol', 'Volumen', [n(20)]),
  M('obv', 'On Balance Volume', 'OBV', 'Volumen', [], '#2962ff'),
  M('pvt', 'Price Volume Trend', 'PVT', 'Volumen', [], '#00bcd4'),
  M('adl', 'Acumulación/Distribución', 'A/D', 'Volumen', [], '#ff9800'),
  M('cmf', 'Chaikin Money Flow', 'CMF', 'Volumen', [n(20)], '#22ab94'),
  M('force', 'Índice de fuerza', 'Force', 'Volumen', [n(13)], '#2962ff'),
];

export const COLORS = ['#2962ff', '#22ab94', '#f23645', '#ff9800', '#e040fb', '#00bcd4', '#f7c548', '#ffffff'];
export const GROUPS = Array.from(new Set(INDS.map(i => i.group)));
export const metaOf = (key: string) => INDS.find(i => i.key === key);
export const defaultParams = (m: IndMeta) => { const p: Record<string, any> = {}; m.params.forEach(s => (p[s.k] = s.def)); if (m.color) p.color = m.color; return p; };
export const uid = () => Math.random().toString(36).slice(2, 9);
export const newInst = (key: string): IndInst => ({ id: uid(), key, params: defaultParams(metaOf(key)!) });
export const titleOf = (inst: IndInst, scripts: { id: string; name: string }[]) => {
  if (inst.key.startsWith('custom:')) return scripts.find(s => s.id === inst.key.slice(7))?.name || 'Script';
  const m = metaOf(inst.key); if (!m) return inst.key;
  const ps = m.params.map(p => inst.params[p.k] ?? p.def).join(', ');
  return ps ? `${m.short} (${ps})` : m.short;
};
export const DEFAULT_INDS: IndInst[] = [newInst('vol'), { id: uid(), key: 'ema', params: { n: 21, color: '#ff9800' } }, { id: uid(), key: 'ema', params: { n: 50, color: '#8bc34a' } }];
