import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { C, Sheet } from './ui';
import { ALERT_TYPES, DEFAULT_IDA, IdaConfig, mergeIda } from './ida/config';

const TFS: [string, number][] = [['1H', 3600], ['4H', 14400], ['1D', 86400], ['1W', 604800]];
const Chips = <T,>({ opts, value, onChange }: { opts: [string, T][]; value: T; onChange: (v: T) => void }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
    {opts.map(([l, v]) => (
      <Pressable key={l} onPress={() => onChange(v)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, marginRight: 6, marginBottom: 6, backgroundColor: v === value ? C.accent : C.panel2 }}>
        <Text style={{ color: v === value ? '#000' : C.text, fontSize: 12, fontWeight: '700' }}>{l}</Text>
      </Pressable>
    ))}
  </View>
);
const Sec = ({ t }: { t: string }) => <Text style={{ color: C.accent, fontSize: 11, fontWeight: '800', marginTop: 14, marginBottom: 6 }}>{t.toUpperCase()}</Text>;
const Num = ({ label, value, onChange, pct }: { label: string; value: number; onChange: (v: number) => void; pct?: boolean }) => {
  const [txt, setTxt] = useState(String(pct ? +(value * 100).toFixed(4) : value));
  useEffect(() => { setTxt(String(pct ? +(value * 100).toFixed(4) : value)); }, [value, pct]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
      <Text style={{ color: C.text, fontSize: 12, flex: 1 }}>{label}</Text>
      <TextInput value={txt} onChangeText={t => { setTxt(t); const n = parseFloat(t.replace(',', '.')); if (isFinite(n)) onChange(pct ? n / 100 : n); }} keyboardType="decimal-pad"
        style={{ width: 84, color: C.text, backgroundColor: C.panel2, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, textAlign: 'right', fontSize: 13 }} />
    </View>
  );
};
const Tog = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
    <Text style={{ color: C.text, fontSize: 12, flex: 1 }}>{label}</Text>
    <Switch value={value} onValueChange={onChange} trackColor={{ true: C.accent, false: C.border }} />
  </View>
);

export function IdaSettings({ visible, cfg, onClose, onSave, onBacktest }: {
  visible: boolean; cfg: Partial<IdaConfig>; onClose: () => void; onSave: (c: IdaConfig) => void; onBacktest: (c: IdaConfig, mode: 'one' | 'compare' | 'assets') => Promise<string>;
}) {
  const [c, setC] = useState<IdaConfig>(mergeIda(cfg));
  const [out, setOut] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (visible) { setC(mergeIda(cfg)); setOut(''); } }, [visible]); // eslint-disable-line
  const set = <K extends keyof IdaConfig>(k: K, v: IdaConfig[K]) => setC(p => ({ ...p, [k]: v }));
  const run = async (mode: 'one' | 'compare' | 'assets') => { setBusy(true); setOut(''); try { setOut(await onBacktest(c, mode)); } catch (e: any) { setOut('Error: ' + e.message); } setBusy(false); };
  const btn = (t: string, f: () => void, bg = C.panel2, col = C.text) => (
    <Pressable onPress={f} style={{ backgroundColor: bg, borderRadius: 10, paddingVertical: 11, alignItems: 'center', marginTop: 8 }}><Text style={{ color: col, fontWeight: '800', fontSize: 13 }}>{t}</Text></Pressable>
  );
  return (
    <Sheet visible={visible} title="IDA 50 · Ajustes" onClose={onClose}>
      <ScrollView style={{ maxHeight: 560 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: C.muted, fontSize: 11, lineHeight: 16 }}>Todos los valores son hipótesis iniciales para validar estadísticamente. La temporalidad de entrada es la del gráfico.</Text>
        <Sec t="Temporalidades" />
        <Text style={{ color: C.muted, fontSize: 11, marginBottom: 4 }}>Contexto general (W1 por defecto)</Text><Chips opts={TFS} value={c.tfContext} onChange={v => set('tfContext', v)} />
        <Text style={{ color: C.muted, fontSize: 11, marginBottom: 4 }}>Estructura principal (D1 por defecto)</Text><Chips opts={TFS} value={c.tfStruct} onChange={v => set('tfStruct', v)} />
        <Text style={{ color: C.muted, fontSize: 11, marginBottom: 4 }}>Impulso dominante (H4 por defecto)</Text><Chips opts={TFS} value={c.tfImpulse} onChange={v => set('tfImpulse', v)} />
        <Tog label="Refinamiento M15 (aún no se usa)" value={c.useM15} onChange={v => set('useM15', v)} />
        <Sec t="Estructura" />
        <Num label="Pivote: velas a la izquierda" value={c.pivotLeft} onChange={v => set('pivotLeft', Math.max(1, Math.round(v)))} />
        <Num label="Pivote: velas a la derecha" value={c.pivotRight} onChange={v => set('pivotRight', Math.max(1, Math.round(v)))} />
        <Num label="Periodo ATR" value={c.atrPeriod} onChange={v => set('atrPeriod', Math.max(2, Math.round(v)))} />
        <Num label="Impulso mínimo (ATR)" value={c.minImpulseATR} onChange={v => set('minImpulseATR', v)} />
        <Sec t="Acumulación" />
        <Num label="Velas mínimas" value={c.minAccBars} onChange={v => set('minAccBars', Math.max(3, Math.round(v)))} />
        <Num label="Velas máximas" value={c.maxAccBars} onChange={v => set('maxAccBars', Math.max(c.minAccBars, Math.round(v)))} />
        <Num label="Amplitud máxima (ATR)" value={c.maxRangeATR} onChange={v => set('maxRangeATR', v)} />
        <Num label="Eficiencia direccional máx." value={c.maxEfficiency} onChange={v => set('maxEfficiency', v)} />
        <Num label="Tolerancia de contacto (ATR)" value={c.boundaryTolATR} onChange={v => set('boundaryTolATR', v)} />
        <Num label="Contactos mínimos por extremo" value={c.minTouches} onChange={v => set('minTouches', Math.max(1, Math.round(v)))} />
        <Sec t="Ruptura y retesteo" />
        <Num label="Margen de ruptura (ATR)" value={c.breakoutBufferATR} onChange={v => set('breakoutBufferATR', v)} />
        <Num label="Tolerancia del 50 % (ATR)" value={c.retestToleranceATR} onChange={v => set('retestToleranceATR', v)} />
        <Num label="Caducidad (velas)" value={c.expireBars} onChange={v => set('expireBars', Math.max(5, Math.round(v)))} />
        <Num label="Velas para confirmar reversión" value={c.confirmBars} onChange={v => set('confirmBars', Math.max(0, Math.round(v)))} />
        <Sec t="Confirmación de reversión" />
        <Tog label="Envolvente" value={c.patterns.engulfing} onChange={v => set('patterns', { ...c.patterns, engulfing: v })} />
        <Tog label="Pin bar" value={c.patterns.pinbar} onChange={v => set('patterns', { ...c.patterns, pinbar: v })} />
        <Tog label="Ruptura de microestructura" value={c.patterns.micro} onChange={v => set('patterns', { ...c.patterns, micro: v })} />
        <Tog label="CHoCH confirmado" value={c.patterns.choch} onChange={v => set('patterns', { ...c.patterns, choch: v })} />
        <Sec t="RSI (Wilder)" />
        <Chips opts={[['OFF', 'OFF'], ['RECOVERY', 'RECOVERY'], ['CROSS_50', 'CROSS_50'], ['DIVERGENCE', 'DIVERGENCE']] as any} value={c.rsiMode} onChange={v => set('rsiMode', v as any)} />
        <Num label="Periodo RSI" value={c.rsiPeriod} onChange={v => set('rsiPeriod', Math.max(2, Math.round(v)))} />
        <Sec t="Stop loss y objetivos" />
        <Chips opts={[['Estructural', 'STRUCTURAL'], ['Ajustado', 'TIGHT']] as any} value={c.stopMode} onChange={v => set('stopMode', v as any)} />
        <Num label="Margen del stop (ATR)" value={c.stopBufferATR} onChange={v => set('stopBufferATR', v)} />
        <Num label="Ratio mínimo (0 = desactivado)" value={c.minRR} onChange={v => set('minRR', Math.max(0, v))} />
        <Num label="Máximo de objetivos" value={c.maxTargets} onChange={v => set('maxTargets', Math.min(3, Math.max(1, Math.round(v))))} />
        <Num label="Duplicados de objetivo (ATR)" value={c.targetDedupeATR} onChange={v => set('targetDedupeATR', v)} />
        <Sec t="Modalidades y gestión" />
        <Tog label="Continuación" value={c.modeContinuation} onChange={v => set('modeContinuation', v)} />
        <Tog label="Cambio de estructura" value={c.modeReversal} onChange={v => set('modeReversal', v)} />
        <Tog label="Break-even tras TP1" value={c.breakEven} onChange={v => set('breakEven', v)} />
        <Tog label="Cierres parciales (1/n por TP)" value={c.partialClose} onChange={v => set('partialClose', v)} />
        <Sec t="Visualización" />
        <Num label="Proyección a la derecha (velas)" value={c.projectionBars} onChange={v => set('projectionBars', Math.max(0, Math.round(v)))} />
        <Tog label="Mostrar estructura (HH/HL/LH/LL, BOS/CHoCH)" value={c.showStructure} onChange={v => set('showStructure', v)} />
        <Tog label="Mostrar zonas históricas" value={c.showHistoricZones} onChange={v => set('showHistoricZones', v)} />
        <Tog label="Mostrar operaciones históricas" value={c.showHistoricTrades} onChange={v => set('showHistoricTrades', v)} />
        <Sec t="Alertas" />
        {ALERT_TYPES.map(([k, l]) => <Tog key={k} label={l} value={c.alerts[k] !== false} onChange={v => set('alerts', { ...c.alerts, [k]: v })} />)}
        <Sec t="Costes del backtest (% del precio)" />
        <Num label="Spread" value={c.costs.spreadPct} pct onChange={v => set('costs', { ...c.costs, spreadPct: v })} />
        <Num label="Deslizamiento" value={c.costs.slippagePct} pct onChange={v => set('costs', { ...c.costs, slippagePct: v })} />
        <Num label="Comisión por lado" value={c.costs.commissionPct} pct onChange={v => set('costs', { ...c.costs, commissionPct: v })} />
        <Sec t="Backtest (datos reales cargados)" />
        {btn('Backtest del gráfico actual', () => run('one'))}
        {btn('Comparar variantes (RSI, stop, tolerancia, ratio, parciales)', () => run('compare'))}
        {btn('Backtest de todos los activos de la lista', () => run('assets'))}
        {busy && <ActivityIndicator color={C.accent} style={{ marginTop: 10 }} />}
        {!!out && <Text selectable style={{ color: C.text, fontSize: 11, lineHeight: 16, marginTop: 10 }}>{out}</Text>}
        {btn('Restaurar valores predeterminados', () => setC(DEFAULT_IDA))}
        {btn('Guardar y aplicar', () => onSave(c), C.accent, '#000')}
        <View style={{ height: 30 }} />
      </ScrollView>
    </Sheet>
  );
}
