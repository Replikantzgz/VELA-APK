import React, { useEffect, useMemo, useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, HBtn, Icon, Sheet, st, uid } from './ui';
import { COLORS, GROUPS, INDS, IndInst, metaOf, newInst, titleOf } from './indicators';
import { SCRIPT_HELP, Script, TEMPLATES } from './scripts';

type Stats = { n: number; wr: number; net: number; pf: number; dd: number; avg: number; bh: number };

export function IndicatorsSheet({ visible, onClose, inds, setInds, scripts, onEdit, onNewScript, onEditScript, onImport }: {
  visible: boolean; onClose: () => void; inds: IndInst[]; setInds: (v: IndInst[]) => void; scripts: Script[]; onEdit: (i: IndInst) => void; onNewScript: () => void; onEditScript: (s: Script) => void; onImport: (s: Script) => void;
}) {
  const [tab, setTab] = useState<'active' | 'add' | 'mine'>('active');
  const [q, setQ] = useState('');
  const list = useMemo(() => INDS.filter(i => !q.trim() || (i.name + i.short + i.key + i.group).toLowerCase().includes(q.trim().toLowerCase())), [q]);
  const add = (key: string) => { const inst = key.startsWith('custom:') ? { id: uid(), key, params: {} } : newInst(key); setInds([...inds, inst]); };
  return (
    <Sheet visible={visible} title="Indicadores" onClose={onClose}>
      <View style={{ flexDirection: 'row', padding: 8 }}>
        {([['active', `Activos (${inds.length})`], ['add', `Añadir (${INDS.length})`], ['mine', `Mis scripts (${scripts.length})`]] as const).map(([k, n]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[st.chip, tab === k && st.chipOn]}><Text style={[st.chipTxt, tab === k && { color: '#fff' }]}>{n}</Text></Pressable>
        ))}
      </View>
      {tab === 'active' && (
        <View>
          {inds.length === 0 && <Text style={[st.small, { padding: 16 }]}>No hay indicadores. Ve a «Añadir».</Text>}
          {inds.map(i => (
            <View key={i.id} style={st.row}>
              <View style={[st.swatch, { backgroundColor: i.params.color || C.muted, marginRight: 10 }]} />
              <Text style={[st.rowTxt, { flex: 1 }]} numberOfLines={1}>{titleOf(i, scripts)}</Text>
              <HBtn icon="cog-outline" onPress={() => (i.key.startsWith('custom:') ? onEditScript(scripts.find(s => s.id === i.key.slice(7))!) : onEdit(i))} />
              <HBtn icon="delete-outline" color={C.down} onPress={() => setInds(inds.filter(x => x.id !== i.id))} />
            </View>
          ))}
          {inds.length > 0 && <Pressable style={[st.row, { justifyContent: 'center' }]} onPress={() => Alert.alert('Quitar todos', '¿Quitar todos los indicadores?', [{ text: 'Cancelar' }, { text: 'Quitar', style: 'destructive', onPress: () => setInds([]) }])}><Text style={{ color: C.down }}>Quitar todos</Text></Pressable>}
        </View>
      )}
      {tab === 'add' && (
        <View>
          <TextInput value={q} onChangeText={setQ} placeholder="Buscar indicador…" placeholderTextColor={C.muted} style={[st.input, { marginHorizontal: 12 }]} />
          {GROUPS.map(g => {
            const items = list.filter(i => i.group === g); if (!items.length) return null;
            return (
              <View key={g}>
                <Text style={st.group}>{g}</Text>
                {items.map(i => (
                  <Pressable key={i.key} style={st.row} onPress={() => { add(i.key); setTab('active'); }}>
                    <Text style={[st.rowTxt, { flex: 1 }]}>{i.name}</Text><Text style={st.small}>{i.short}</Text><Icon name="plus-circle-outline" size={22} color={C.accent} style={{ marginLeft: 10 }} />
                  </Pressable>
                ))}
              </View>
            );
          })}
        </View>
      )}
      {tab === 'mine' && (
        <View>
          <Pressable style={[st.row, { justifyContent: 'center' }]} onPress={async () => {
            try { const t = await Clipboard.getStringAsync(); const o = JSON.parse(t); if (o && o.vela === 1 && o.code) { onImport({ id: Math.random().toString(36).slice(2), name: o.name || 'Importado', code: o.code, pane: !!o.pane, params: {} }); } else throw 0; }
            catch { Alert.alert('Importar', 'Copia primero un script de Vela (botón compartir) y vuelve a pulsar.'); }
          }}><Icon name="content-paste" size={20} color={C.muted} /><Text style={{ color: C.muted, marginLeft: 8 }}>Importar script del portapapeles</Text></Pressable>
          <Pressable style={[st.row, { justifyContent: 'center' }]} onPress={onNewScript}><Icon name="code-braces" size={20} color={C.accent} /><Text style={{ color: C.accent, marginLeft: 8, fontWeight: '700' }}>Crear indicador / estrategia</Text></Pressable>
          {scripts.map(s => (
            <View key={s.id} style={st.row}>
              <Icon name="code-braces" size={20} color={C.muted} /><Text style={[st.rowTxt, { flex: 1, marginLeft: 10 }]} numberOfLines={1}>{s.name}</Text>
              <HBtn icon="share-variant-outline" onPress={() => Share.share({ message: JSON.stringify({ vela: 1, name: s.name, code: s.code, pane: s.pane }) })} />
              <HBtn icon="pencil-outline" onPress={() => onEditScript(s)} />
              <HBtn icon="plus-circle-outline" color={C.accent} onPress={() => { add('custom:' + s.id); setTab('active'); }} />
            </View>
          ))}
        </View>
      )}
    </Sheet>
  );
}

export function ParamsModal({ inst, onClose, onSave }: { inst: IndInst | null; onClose: () => void; onSave: (i: IndInst) => void }) {
  const [p, setP] = useState<Record<string, any>>({});
  useEffect(() => { if (inst) setP({ ...inst.params }); }, [inst]);
  if (!inst) return null;
  const m = metaOf(inst.key)!;
  return (
    <Sheet visible title={m.name} onClose={onClose}>
      <View style={{ padding: 14, gap: 10 }}>
        {m.params.map(s => (
          <View key={s.k} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[st.rowTxt, { flex: 1 }]}>{s.label}</Text>
            <TextInput value={String(p[s.k] ?? s.def)} onChangeText={t => setP({ ...p, [s.k]: t.replace(',', '.') })} keyboardType="decimal-pad" style={[st.input, { width: 90, marginVertical: 0, textAlign: 'right' }]} />
          </View>
        ))}
        {m.color !== undefined && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[st.rowTxt, { flex: 1 }]}>Color</Text>
            {COLORS.map(c => <Pressable key={c} onPress={() => setP({ ...p, color: c })} style={[st.swatch, { backgroundColor: c, marginLeft: 6, width: 24, height: 24, borderRadius: 12, borderWidth: p.color === c ? 3 : 1 }]} />)}
          </View>
        )}
        <Pressable style={[st.bigBtn, { backgroundColor: C.accent, flex: 0 }]} onPress={() => {
          const out: Record<string, any> = { ...p }; m.params.forEach(s => { const v = parseFloat(out[s.k]); out[s.k] = isNaN(v) || v <= 0 ? s.def : v; });
          onSave({ ...inst, params: out });
        }}><Text style={st.bigTxt}>Aplicar</Text></Pressable>
      </View>
    </Sheet>
  );
}

export function ScriptEditor({ visible, script, onClose, onSave, onTest, testResult, onAI, aiBusy }: {
  visible: boolean; script: Script | null; onClose: () => void; onSave: (s: Script) => void;
  onTest: (code: string, params: Record<string, any>) => void; testResult: any; onAI: (prompt: string) => Promise<string | null>; aiBusy: boolean;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [pane, setPane] = useState(false);
  const [params, setParams] = useState<Record<string, any>>({});
  const [help, setHelp] = useState(false);
  const [ask, setAsk] = useState('');
  const [tpl, setTpl] = useState(false);
  useEffect(() => { if (visible && script) { setName(script.name); setCode(script.code); setPane(script.pane); setParams(script.params || {}); setHelp(false); setAsk(''); setTpl(false); } }, [visible, script]);
  if (!script) return null;
  const inputs: { name: string; def: number }[] = testResult?.ok ? testResult.inputs : [];
  const s = testResult?.stats;
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={st.root} edges={['top', 'bottom']}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.flex}>
          <View style={st.screenHead}>
            <TextInput value={name} onChangeText={setName} placeholder="Nombre del indicador" placeholderTextColor={C.muted} style={[st.screenTitle, { padding: 0 }]} />
            <HBtn icon="help-circle-outline" onPress={() => setHelp(!help)} />
            <HBtn icon="close" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={st.flex}>
            {help && <Text style={[st.small, { padding: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', color: C.text }]}>{SCRIPT_HELP}</Text>}
            <View style={{ flexDirection: 'row', padding: 8, alignItems: 'center' }}>
              <Pressable onPress={() => setPane(false)} style={[st.chip, !pane && st.chipOn]}><Text style={[st.chipTxt, !pane && { color: '#fff' }]}>Sobre el precio</Text></Pressable>
              <Pressable onPress={() => setPane(true)} style={[st.chip, pane && st.chipOn]}><Text style={[st.chipTxt, pane && { color: '#fff' }]}>Panel propio</Text></Pressable>
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => setTpl(!tpl)} style={st.chip}><Icon name="lightbulb-outline" size={16} color={C.accent} /><Text style={[st.chipTxt, { color: C.accent, marginLeft: 4 }]}>Plantillas</Text></Pressable>
            </View>
            {tpl && TEMPLATES.map(t => (
              <Pressable key={t.name} style={st.row} onPress={() => { setCode(t.code); setPane(t.pane); if (!name || name === 'Mi indicador') setName(t.name.replace(/ \(.*\)/, '')); setTpl(false); }}><Text style={st.rowTxt}>{t.name}</Text></Pressable>
            ))}
            <TextInput value={code} onChangeText={setCode} multiline autoCapitalize="none" autoCorrect={false} spellCheck={false} textAlignVertical="top"
              style={{ minHeight: 230, margin: 10, padding: 10, backgroundColor: '#0b0d12', color: '#d1d4dc', borderRadius: 8, borderWidth: 1, borderColor: C.border, fontSize: 13, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }} />
            {inputs.length > 0 && (
              <View style={{ paddingHorizontal: 12 }}>
                <Text style={st.group}>Parámetros</Text>
                {inputs.map(i => (
                  <View key={i.name} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                    <Text style={[st.rowTxt, { flex: 1 }]}>{i.name}</Text>
                    <TextInput value={String(params[i.name] ?? i.def)} onChangeText={t => setParams({ ...params, [i.name]: t.replace(',', '.') })} keyboardType="decimal-pad" style={[st.input, { width: 90, marginVertical: 0, textAlign: 'right' }]} />
                  </View>
                ))}
              </View>
            )}
            {testResult && (
              <View style={[st.box, { margin: 10 }]}>
                {testResult.ok ? <Text style={{ color: C.up }}>✓ Funciona · {testResult.plots} línea(s), {testResult.markers} marcador(es){s ? ' · estrategia' : ''}</Text> : <Text style={{ color: C.down }}>✗ {testResult.error}</Text>}
                {s && <Text style={st.small}>{s.n} operaciones · aciertos {s.wr.toFixed(0)}% · neto {s.net.toFixed(1)}% · factor de beneficio {s.pf.toFixed(2)} · caída máx. {s.dd.toFixed(1)}% · comprar y mantener {s.bh.toFixed(1)}%</Text>}
              </View>
            )}
            <View style={st.box}>
              <Text style={st.rowTxt}>Pedir a la IA</Text>
              <TextInput value={ask} onChangeText={setAsk} placeholder="Ej: cruce de EMA 9/21 con filtro de volumen y stop 2%" placeholderTextColor={C.muted} style={[st.input, { height: 60 }]} multiline />
              <Pressable disabled={aiBusy || !ask.trim()} style={[st.bigBtn, { backgroundColor: C.panel2, flex: 0, opacity: aiBusy || !ask.trim() ? 0.5 : 1 }]} onPress={async () => { const c = await onAI(ask.trim() + (code.trim() ? '\n\nCódigo actual (modifícalo si aplica):\n' + code : '')); if (c) setCode(c); }}>
                <Text style={st.bigTxt}>{aiBusy ? 'Generando…' : 'Generar código'}</Text>
              </Pressable>
            </View>
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: 10, padding: 10, borderTopWidth: 1, borderColor: C.border }}>
            <Pressable style={[st.bigBtn, { backgroundColor: C.panel2 }]} onPress={() => onTest(code, params)}><Text style={st.bigTxt}>Probar</Text></Pressable>
            <Pressable style={[st.bigBtn, { backgroundColor: C.accent }]} onPress={() => onSave({ ...script, name: name.trim() || 'Mi indicador', code, pane, params })}><Text style={st.bigTxt}>Guardar</Text></Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

export function BacktestModal({ visible, onClose, list }: { visible: boolean; onClose: () => void; list: { id: string; name: string; stats: Stats; trades: any[] }[] }) {
  return (
    <Sheet visible={visible} title="Resultados de estrategia" onClose={onClose}>
      {list.length === 0 && <Text style={[st.small, { padding: 16 }]}>Ningún script activo tiene estrategia. Usa entry(…) y exit(…) en un script. El resultado es sobre las velas cargadas, entrando en la apertura siguiente a la señal.</Text>}
      {list.map(b => (
        <View key={b.id} style={{ paddingBottom: 10 }}>
          <Text style={st.group}>{b.name}</Text>
          <View style={st.cards}>
            <View style={st.card}><Text style={st.small}>Neto</Text><Text style={[st.cardVal, { color: b.stats.net >= 0 ? C.up : C.down }]}>{b.stats.net.toFixed(1)}%</Text></View>
            <View style={st.card}><Text style={st.small}>Aciertos</Text><Text style={st.cardVal}>{b.stats.wr.toFixed(0)}%</Text></View>
            <View style={st.card}><Text style={st.small}>Operaciones</Text><Text style={st.cardVal}>{b.stats.n}</Text></View>
          </View>
          <View style={st.cards}>
            <View style={st.card}><Text style={st.small}>Factor beneficio</Text><Text style={st.cardVal}>{b.stats.pf.toFixed(2)}</Text></View>
            <View style={st.card}><Text style={st.small}>Caída máx.</Text><Text style={[st.cardVal, { color: C.down }]}>{b.stats.dd.toFixed(1)}%</Text></View>
            <View style={st.card}><Text style={st.small}>Mantener</Text><Text style={[st.cardVal, { color: b.stats.bh >= 0 ? C.up : C.down }]}>{b.stats.bh.toFixed(1)}%</Text></View>
          </View>
          {b.trades.slice().reverse().map((t, i) => (
            <View key={i} style={[st.row, { paddingVertical: 7 }]}>
              <Text style={[st.small, { width: 52, color: t.dir === 'long' ? C.up : C.down }]}>{t.dir === 'long' ? 'Largo' : 'Corto'}</Text>
              <Text style={[st.small, { flex: 1 }]}>{t.e.toPrecision(6)} → {t.x.toPrecision(6)} · {t.reason}</Text>
              <Text style={[st.rowTxt, { color: t.pnl >= 0 ? C.up : C.down }]}>{t.pnl >= 0 ? '+' : ''}{t.pnl.toFixed(2)}%</Text>
            </View>
          ))}
        </View>
      ))}
    </Sheet>
  );
}
