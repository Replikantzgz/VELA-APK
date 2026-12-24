import { IdaPanel } from './ida/view';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, HBtn, Icon, st, uid } from './ui';
import { Plan, Result } from './ai';
import { STRATEGY_TEMPLATES, Strategy } from './strategy';

export type StratRes = { result: Result | null; plan: Plan | null; text: string; time: number; symId?: string; iv?: string; error?: string; win?: number; ida?: IdaPanel };

// ---------------- Creador de estrategias ----------------
export function StrategyModal({ visible, onClose, strategies, activeId, isOn, onSave, onDelete, onActivate, onToCode, codeBusy }: {
  visible: boolean; onClose: () => void; strategies: Strategy[]; activeId: string; isOn: boolean;
  onSave: (s: Strategy) => void; onDelete: (id: string) => void; onActivate: (s: Strategy) => void; onToCode: (s: Strategy) => void; codeBusy: boolean;
}) {
  const [edit, setEdit] = useState<Strategy | null>(null);
  useEffect(() => { if (!visible) setEdit(null); }, [visible]);
  const valid = !!edit && edit.name.trim().length > 0 && edit.rules.trim().length >= 15;
  const save = () => { if (!edit || !valid) return null; const s = { ...edit, name: edit.name.trim(), rules: edit.rules.trim() }; onSave(s); return s; };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => (edit ? setEdit(null) : onClose())}>
      <SafeAreaView style={st.root} edges={['top', 'bottom']}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.flex}>
          <View style={st.screenHead}>
            <Icon name="strategy" size={22} color={C.accent} />
            <Text style={[st.screenTitle, { marginLeft: 8 }]}>{edit ? (strategies.some(s => s.id === edit.id) ? 'Editar estrategia' : 'Nueva estrategia') : 'Estrategias'}</Text>
            {edit ? <HBtn icon="arrow-left" onPress={() => setEdit(null)} /> : <HBtn icon="plus" color={C.accent} onPress={() => setEdit({ id: uid(), name: '', rules: '' })} />}
            <HBtn icon="close" onPress={onClose} />
          </View>

          {edit ? (
            <ScrollView style={st.flex} contentContainerStyle={{ padding: 12 }} keyboardShouldPersistTaps="handled">
              <Text style={st.small}>Nombre</Text>
              <TextInput value={edit.name} onChangeText={t => setEdit({ ...edit, name: t })} placeholder="Ej.: Ruptura con retest" placeholderTextColor={C.muted} style={st.input} />
              <Text style={[st.small, { marginTop: 6 }]}>Reglas de la estrategia (escribe o pega)</Text>
              <TextInput value={edit.rules} onChangeText={t => setEdit({ ...edit, rules: t })} multiline textAlignVertical="top" autoCorrect={false}
                placeholder={'Describe con tus palabras:\n• Cuándo entrar (condiciones)\n• Dónde poner el stop\n• Objetivos (TP1, TP2, TP3)\n• Cuándo NO operar\n\nPuedes pegar la estrategia tal cual de un libro, un vídeo o un foro.'}
                placeholderTextColor={C.muted} style={[st.input, { height: undefined, minHeight: 300, paddingTop: 10, fontSize: 14, lineHeight: 20 }]} />
              <Text style={st.small}>La IA la ejecutará con rigor sobre el gráfico: comprobará cada condición, dibujará la operación (entrada, stop y TP1/TP2/TP3) y te dirá qué se cumple y qué falta. Cuanto más concretas sean las reglas, más consistente será.</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <Pressable disabled={!valid} style={[st.bigBtn, { backgroundColor: C.panel2, opacity: valid ? 1 : 0.4 }]} onPress={() => { if (save()) setEdit(null); }}><Text style={st.bigTxt}>Guardar</Text></Pressable>
                <Pressable disabled={!valid} style={[st.bigBtn, { backgroundColor: C.accent, opacity: valid ? 1 : 0.4 }]} onPress={() => { const s = save(); if (s) { setEdit(null); onActivate(s); } }}><Text style={st.bigTxt}>Guardar y activar</Text></Pressable>
              </View>
              <Pressable disabled={!valid || codeBusy} style={[st.bigBtn, { backgroundColor: C.panel2, marginTop: 10, flex: 0, opacity: valid && !codeBusy ? 1 : 0.4, flexDirection: 'row' }]} onPress={() => { const s = save(); if (s) onToCode(s); }}>
                {codeBusy ? <ActivityIndicator color="#fff" /> : <Icon name="code-tags" size={18} color="#fff" />}
                <Text style={[st.bigTxt, { marginLeft: 8, fontSize: 14 }]}>{codeBusy ? 'Generando código…' : 'Convertir también en script (señales + backtest)'}</Text>
              </Pressable>
              <Text style={[st.small, { marginTop: 6 }]}>«Convertir en script» crea un indicador de código con señales de entrada/salida y backtest que verás en Indicadores. Es una aproximación matemática de tus reglas.</Text>
            </ScrollView>
          ) : (
            <ScrollView style={st.flex} contentContainerStyle={{ padding: 12, gap: 10 }}>
              {strategies.length === 0 && <Text style={st.small}>Aún no tienes estrategias. Pulsa «+» para escribir una, o empieza con una plantilla de abajo.</Text>}
              {strategies.map(s => {
                const active = isOn && s.id === activeId;
                return (
                  <View key={s.id} style={{ backgroundColor: C.panel, borderRadius: 10, padding: 12, borderWidth: active ? 1.5 : 0, borderColor: C.accent }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ color: C.text, fontSize: 15, fontWeight: '700', flex: 1 }} numberOfLines={1}>{s.name}</Text>
                      {active && <View style={{ backgroundColor: C.accent, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>ACTIVA</Text></View>}
                    </View>
                    <Text style={[st.small, { marginTop: 4 }]} numberOfLines={3}>{s.rules}</Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, alignItems: 'center' }}>
                      <Pressable onPress={() => onActivate(s)} style={[st.chip, { backgroundColor: active ? C.panel2 : C.accent, paddingHorizontal: 12 }]}><Icon name="lightning-bolt" size={16} color="#fff" /><Text style={[st.chipTxt, { color: '#fff', marginLeft: 4 }]}>{active ? 'Re-analizar' : 'Activar en el gráfico'}</Text></Pressable>
                      <Pressable onPress={() => setEdit(s)} style={[st.chip, { backgroundColor: C.panel2 }]}><Icon name="pencil" size={16} color={C.text} /></Pressable>
                      <Pressable onPress={() => Alert.alert('Borrar estrategia', `¿Eliminar «${s.name}»?`, [{ text: 'Cancelar' }, { text: 'Borrar', style: 'destructive', onPress: () => onDelete(s.id) }])} style={[st.chip, { backgroundColor: C.panel2 }]}><Icon name="delete-outline" size={16} color={C.down} /></Pressable>
                    </View>
                  </View>
                );
              })}
              <Text style={[st.rowTxt, { marginTop: 10 }]}>Plantillas listas</Text>
              <Text style={st.small}>Toca una para copiarla a tus estrategias y editarla.</Text>
              {STRATEGY_TEMPLATES.map(t => (
                <Pressable key={t.name} onPress={() => setEdit({ id: uid(), name: t.name, rules: t.rules })} style={{ backgroundColor: C.panel, borderRadius: 10, padding: 12 }}>
                  <Text style={{ color: C.text, fontSize: 14, fontWeight: '700' }}>{t.name}</Text>
                  <Text style={[st.small, { marginTop: 2 }]} numberOfLines={2}>{t.rules.split('\n').slice(1, 3).join(' ')}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

// ---------------- Botón sobre el gráfico (apagado) ----------------
export function StrategyPill({ name, onOn, onOpen }: { name: string; onOn: () => void; onOpen: () => void }) {
  return (
    <View style={{ position: 'absolute', left: 8, bottom: 34, flexDirection: 'row', zIndex: 15 }}>
      <Pressable onPress={onOn} onLongPress={onOpen} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(22,26,35,.94)', borderRadius: 18, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, height: 36 }}>
        <Icon name="power" size={16} color={C.muted} />
        <Text style={{ color: C.text, fontSize: 12, fontWeight: '700', marginLeft: 6, maxWidth: 170 }} numberOfLines={1}>Estrategia{name ? ': ' + name : ''}</Text>
        <View style={{ backgroundColor: C.panel2, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1, marginLeft: 8 }}><Text style={{ color: C.muted, fontSize: 10, fontWeight: '800' }}>OFF</Text></View>
      </Pressable>
      <Pressable onPress={onOpen} style={{ marginLeft: 6, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(22,26,35,.94)', borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' }}><Icon name="pencil" size={16} color={C.text} /></Pressable>
    </View>
  );
}

// ---------------- Panel sobre el gráfico (encendido) ----------------
export function StrategyPanel({ name, busy, res, fmt, onRefresh, onCancel, onEdit, onOff, detail, onDetail }: {
  name: string; busy: boolean; res: StratRes | null; fmt: (n: number) => string; onRefresh: () => void; onCancel: () => void; onEdit: () => void; onOff: () => void; detail: boolean; onDetail: () => void;
}) {
  const [open, setOpen] = useState(false);
  const r = res?.result, plan = res?.plan;
  const pending = !!plan?.pending;
  const ida = res?.ida;
  const IC: Record<string, string> = { ok: C.up, wait: '#ff9800', bad: C.down, none: C.muted };
  const status = ida && !res?.error ? (busy ? 'ACTUALIZANDO…' : ida.status) : busy ? 'ANALIZANDO… (toca ✕ para cancelar)' : res?.error ? 'ERROR' : !res ? 'SIN ANÁLISIS · pulsa ↻' : plan ? (pending ? 'PENDIENTE' : plan.dir === 'long' ? 'COMPRA ACTIVA' : 'VENTA ACTIVA') : 'SIN SEÑAL';
  const color = res?.error ? C.down : ida ? IC[ida.color] : plan ? (pending ? '#ff9800' : plan.dir === 'long' ? C.up : C.down) : C.muted;
  const hhmm = res ? new Date(res.time).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '';
  const Lvl = ({ k, v, c }: { k: string; v: number; c: string }) => (
    <View style={{ backgroundColor: C.panel2, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3, marginRight: 5, marginBottom: 5, borderLeftWidth: 3, borderLeftColor: c }}>
      <Text style={{ color: C.muted, fontSize: 9, fontWeight: '700' }}>{k}</Text><Text style={{ color: C.text, fontSize: 12, fontWeight: '700' }}>{fmt(v)}</Text>
    </View>
  );
  return (
    <View style={{ position: 'absolute', left: 6, right: 6, bottom: 30, zIndex: 15, backgroundColor: 'rgba(22,26,35,.96)', borderRadius: 12, borderWidth: 1, borderColor: color, maxHeight: '58%' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 10, paddingRight: 2, height: 42 }}>
        <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color, marginRight: 8 }} />
        <View style={{ flex: 1 }}>
          <Text style={{ color, fontSize: 12, fontWeight: '800' }} numberOfLines={1}>{status}{ida ? (ida.dir ? ` · ${ida.dir}` : '') : plan ? ` · ${Math.round(plan.prob)}%` : ''}</Text>
          <Text style={{ color: res?.error ? C.down : C.muted, fontSize: 10 }} numberOfLines={res?.error ? 2 : 1}>{res?.error ? res.error : `${name}${hhmm ? ` · ${hhmm}` : ''}`}</Text>
        </View>
        {busy ? <HBtn icon="close-circle-outline" color={C.accent} onPress={onCancel} /> : <HBtn icon="refresh" onPress={onRefresh} />}
        {!ida && <HBtn icon={detail ? 'eye' : 'eye-off-outline'} onPress={onDetail} />}
        <HBtn icon={ida ? 'cog' : 'pencil'} onPress={onEdit} />
        <HBtn icon={open ? 'chevron-down' : 'chevron-up'} onPress={() => setOpen(!open)} />
        <HBtn icon="power" color={C.down} onPress={onOff} />
      </View>
      {open && (
        <ScrollView style={{ paddingHorizontal: 10 }} contentContainerStyle={{ paddingBottom: 10 }} nestedScrollEnabled>
          {res?.error && <Text style={{ color: C.down, fontSize: 12 }}>{res.error}</Text>}
          {!res && busy && <Text style={st.small}>{name.startsWith('IDA') ? 'Calculando…' : 'La IA está aplicando tu estrategia al gráfico…'}</Text>}
          {ida && (
            <>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {ida.entry != null && <Lvl k={ida.dir || 'ENTRADA'} v={ida.entry} c="#3b82f6" />}
                {ida.sl != null && <Lvl k="STOP" v={ida.sl} c={C.down} />}
                {(ida.tps || []).map((t, i) => <Lvl key={i} k={`TP${i + 1}${t.hit ? ' ✓' : ''} · ${t.rr.toFixed(1)}R`} v={t.p} c={['#86efac', '#22c55e', '#15803d'][i] || '#15803d'} />)}
              </View>
              {!!ida.reason && <Text style={{ color: '#ff9800', fontSize: 12, marginBottom: 6 }}>⏳ {ida.reason}</Text>}
              <Text style={{ color: C.muted, fontSize: 10, fontWeight: '800', marginBottom: 3 }}>DIAGNÓSTICO · {ida.mode.toUpperCase()}</Text>
              {ida.rows.map((r, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 3 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: IC[r.s], marginRight: 7 }} />
                  <Text style={{ color: C.muted, fontSize: 11, width: 118 }} numberOfLines={1}>{r.k}</Text>
                  <Text style={{ color: C.text, fontSize: 11, flex: 1 }}>{r.v}</Text>
                </View>
              ))}
            </>
          )}
          {plan && (
            <>
              {pending && !!r?.trigger && <Text style={{ color: '#ff9800', fontSize: 12, marginBottom: 6 }}>⏳ Entrada cuando: {r.trigger}</Text>}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                <Lvl k={plan.dir === 'long' ? 'COMPRA' : 'VENTA'} v={plan.entry} c="#e0e3eb" />
                <Lvl k="STOP" v={plan.stop} c={C.down} />
                <Lvl k="TP1" v={plan.tps[0]} c="#8ff0d8" />
                <Lvl k="TP2" v={plan.tps[1]} c="#4fd1b4" />
                <Lvl k="TP3" v={plan.tps[2]} c="#2ee6a8" />
              </View>
            </>
          )}
          {!!r?.checks?.length && (
            <View style={{ marginTop: 2 }}>
              <Text style={{ color: C.muted, fontSize: 10, fontWeight: '800', marginBottom: 3 }}>CONDICIONES DE TU ESTRATEGIA</Text>
              {r.checks.slice(0, 8).map((c, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 2 }}>
                  <Icon name={c.ok ? 'check-circle' : 'close-circle'} size={15} color={c.ok ? C.up : C.down} />
                  <Text style={{ color: C.text, fontSize: 12, marginLeft: 6, flex: 1 }}>{c.t}</Text>
                </View>
              ))}
            </View>
          )}
          {!!r?.summary && <Text style={{ color: C.text, fontSize: 12, marginTop: 6, lineHeight: 17 }}>{r.summary}</Text>}
          {!ida && !plan && !!res && !res.error && <Text style={[st.small, { marginTop: 4 }]}>Ahora mismo la estrategia no da operación. Se re-analiza sola con cada nueva vela.</Text>}
        </ScrollView>
      )}
    </View>
  );
}
