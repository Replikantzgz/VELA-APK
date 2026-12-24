// IDA 50 — Impulso dominante y acumulación. Configuración (todos los valores son hipótesis iniciales, ajustables).
export type StopMode = 'STRUCTURAL' | 'TIGHT';
export type RsiMode = 'OFF' | 'RECOVERY' | 'CROSS_50' | 'DIVERGENCE';
export const IDA_ID = 'dominant_impulse_accumulation_50';
export const IDA_NAME = 'IDA 50 — Impulso dominante y acumulación';

export const ALERT_TYPES: [string, string][] = [
  ['ZONE_NEW', 'Nueva acumulación detectada'], ['STRUCT_BREAK', 'Ruptura estructural (BOS/CHoCH)'], ['ZONE_BREAK', 'Ruptura de acumulación'],
  ['APPROACH', 'Aproximación al 50 %'], ['TOUCH', 'Contacto con el 50 %'], ['REVERSAL', 'Confirmación de reversión'],
  ['SIGNAL_LONG', 'Señal LONG'], ['SIGNAL_SHORT', 'Señal SHORT'], ['TP_HIT', 'TP alcanzado'], ['SL_HIT', 'Stop loss alcanzado'], ['INVALIDATED', 'Configuración invalidada'],
];

export interface IdaConfig {
  // temporalidades (segundos). La de entrada es la del gráfico.
  tfImpulse: number; tfStruct: number; tfContext: number; useM15: boolean;
  pivotLeft: number; pivotRight: number; atrPeriod: number; minImpulseATR: number;
  minAccBars: number; maxAccBars: number; maxRangeATR: number; maxEfficiency: number; boundaryTolATR: number; minTouches: number;
  breakoutBufferATR: number; retestToleranceATR: number; expireBars: number; confirmBars: number; minorPivot: number; approachATR: number;
  patterns: { engulfing: boolean; pinbar: boolean; micro: boolean; choch: boolean };
  rsiMode: RsiMode; rsiPeriod: number; rsiMid: number; rsiOverbought: number; rsiOversold: number;
  stopMode: StopMode; stopBufferATR: number; minRR: number; maxTargets: number; targetDedupeATR: number;
  modeContinuation: boolean; modeReversal: boolean; chochLookback: number;
  breakEven: boolean; partialClose: boolean;
  projectionBars: number; showStructure: boolean; showHistoricZones: boolean; showHistoricTrades: boolean; showPanel: boolean;
  alerts: Record<string, boolean>;
  costs: { spreadPct: number; slippagePct: number; commissionPct: number };
}

export const DEFAULT_IDA: IdaConfig = {
  tfImpulse: 14400, tfStruct: 86400, tfContext: 604800, useM15: false,
  pivotLeft: 3, pivotRight: 3, atrPeriod: 14, minImpulseATR: 1.5,
  minAccBars: 8, maxAccBars: 40, maxRangeATR: 3.0, maxEfficiency: 0.35, boundaryTolATR: 0.2, minTouches: 2,
  breakoutBufferATR: 0.1, retestToleranceATR: 0.1, expireBars: 100, confirmBars: 5, minorPivot: 2, approachATR: 0.5,
  patterns: { engulfing: true, pinbar: true, micro: true, choch: true },
  rsiMode: 'RECOVERY', rsiPeriod: 14, rsiMid: 50, rsiOverbought: 70, rsiOversold: 30,
  stopMode: 'STRUCTURAL', stopBufferATR: 0.2, minRR: 0, maxTargets: 3, targetDedupeATR: 0.15,
  modeContinuation: true, modeReversal: true, chochLookback: 30,
  breakEven: false, partialClose: false,
  projectionBars: 15, showStructure: false, showHistoricZones: true, showHistoricTrades: true, showPanel: true,
  alerts: Object.fromEntries(ALERT_TYPES.map(([k]) => [k, true])),
  costs: { spreadPct: 0, slippagePct: 0, commissionPct: 0 },
};

export const mergeIda = (c?: Partial<IdaConfig> | null): IdaConfig => {
  const d = DEFAULT_IDA, x: any = c || {};
  return { ...d, ...x, patterns: { ...d.patterns, ...(x.patterns || {}) }, alerts: { ...d.alerts, ...(x.alerts || {}) }, costs: { ...d.costs, ...(x.costs || {}) } };
};
