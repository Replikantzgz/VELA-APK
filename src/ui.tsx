import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import type { Sym } from './data';

export { Icon };
export const C = { bg: '#0f1117', panel: '#161a23', panel2: '#1e222d', border: '#2a2e39', text: '#d1d4dc', muted: '#787b86', accent: '#ff7a1a', up: '#22ab94', down: '#f23645' };

export function usePersist<T>(key: string, init: T): [T, (v: T | ((p: T) => T)) => void, boolean] {
  const [v, setV] = useState<T>(init);
  const [loaded, setLoaded] = useState(false);
  const latest = useRef<T>(init); const timer = useRef<any>(null);
  useEffect(() => {
    let dead = false;
    AsyncStorage.getItem(key).then(s => {
      if (dead) return;
      if (s != null) { try { const p = JSON.parse(s); latest.current = p; setV(p); } catch { /* dato corrupto: se usa el valor por defecto */ } }
      setLoaded(true);
    }).catch(() => { if (!dead) setLoaded(true); });
    return () => { dead = true; };
  }, [key]);
  // escritura agrupada: evita escribir en disco en cada cambio rápido (p. ej. ticks o arrastres)
  const flush = useCallback(() => { timer.current = null; AsyncStorage.setItem(key, JSON.stringify(latest.current)).catch(() => {}); }, [key]);
  useEffect(() => () => { if (timer.current) { clearTimeout(timer.current); flush(); } }, [flush]);
  const set = useCallback((n: T | ((p: T) => T)) => {
    const nv = typeof n === 'function' ? (n as any)(latest.current) : n;
    latest.current = nv; setV(nv);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 250);
  }, [flush]);
  return [v, set, loaded];
}
export const uid = () => Math.random().toString(36).slice(2, 10);
export const pct = (c?: number) => (c == null || isNaN(c) ? '' : `${c >= 0 ? '+' : ''}${c.toFixed(2)}%`);
export const tint = (c?: number) => (c == null ? C.muted : c >= 0 ? C.up : C.down);


export const HBtn = ({ icon, onPress, color = C.text }: { icon: any; onPress: () => void; color?: string }) => (
  <Pressable onPress={onPress} style={st.hbtn} hitSlop={6}><Icon name={icon} size={22} color={color} /></Pressable>
);


export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.backdrop} onPress={onClose} />
      <View style={st.sheet}>
        <View style={st.sheetHead}><Text style={st.sheetTitle}>{title}</Text><HBtn icon="close" onPress={onClose} /></View>
        <ScrollView>{children}</ScrollView>
      </View>
    </Modal>
  );
}


export function SymRow({ s, right, onPress, onLongPress }: { s: Sym; right?: React.ReactNode; onPress: () => void; onLongPress?: () => void }) {
  return (
    <Pressable style={st.row} onPress={onPress} onLongPress={onLongPress}>
      <View style={[st.badge, { backgroundColor: s.provider === 'binance' ? '#3a2a0d' : '#14273f' }]}><Text style={st.badgeTxt}>{s.symbol.replace('/', '').slice(0, 2)}</Text></View>
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={st.rowTxt} numberOfLines={1}>{s.symbol}</Text>
        <Text style={st.small} numberOfLines={1}>{s.name} · {s.kind}</Text>
      </View>
      {right}
    </Pressable>
  );
}


export const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  hidden: { display: 'none' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, height: 50, borderBottomWidth: 1, borderColor: C.border },
  symBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.panel2, borderRadius: 8, paddingHorizontal: 10, height: 36, marginRight: 10, maxWidth: 150 },
  symTxt: { color: C.text, fontWeight: '700', fontSize: 15, marginRight: 2 },
  price: { color: C.text, fontSize: 15, fontWeight: '600' },
  small: { color: C.muted, fontSize: 12 },
  hbtn: { padding: 7 },
  ivRow: { flexGrow: 0, height: 40, borderBottomWidth: 1, borderColor: C.border },
  chip: { paddingHorizontal: 10, height: 28, borderRadius: 6, justifyContent: 'center', alignItems: 'center', marginHorizontal: 2, flexDirection: 'row' },
  chipOn: { backgroundColor: C.accent },
  chipTxt: { color: C.text, fontSize: 13, fontWeight: '600' },
  toolbar: { width: 44, flexGrow: 0, borderRightWidth: 1, borderColor: C.border, backgroundColor: C.bg },
  tool: { height: 40, alignItems: 'center', justifyContent: 'center', marginHorizontal: 3, borderRadius: 6 },
  toolOn: { backgroundColor: '#2a1f14' },
  sep: { height: 1, backgroundColor: C.border, marginVertical: 4, marginHorizontal: 8 },
  hint: { position: 'absolute', bottom: 10, alignSelf: 'center', backgroundColor: '#000c', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  hintTxt: { color: '#fff', fontSize: 12 },
  selBar: { position: 'absolute', top: 40, right: 70, flexDirection: 'row', backgroundColor: C.panel2, borderRadius: 8, borderWidth: 1, borderColor: C.border },
  selBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 7 },
  selTxt: { color: C.text, fontSize: 12 },
  err: { backgroundColor: '#3b1519', padding: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, marginLeft: 8, marginRight: 3 },
  swatch: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: '#fff6' },
  toast: { position: 'absolute', top: 8, left: 10, right: 60, borderRadius: 8, padding: 10, zIndex: 20 },
  toastTxt: { color: '#fff', fontSize: 12, fontWeight: '600' },
  rpBar: { position: 'absolute', bottom: 34, left: 8, right: 70, flexDirection: 'row', alignItems: 'center', backgroundColor: '#161a23ee', borderRadius: 10, borderWidth: 1, borderColor: '#2a2e39', paddingHorizontal: 4 },
  updBar: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#1d6ef0', paddingHorizontal: 12, paddingVertical: 8 },
  updTxt: { flex: 1, color: '#fff', fontSize: 13, fontWeight: '600' },
  errTxt: { color: '#ffb4b4', fontSize: 12 },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderColor: C.border, backgroundColor: C.bg, height: 56 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabTxt: { color: C.muted, fontSize: 10, marginTop: 2 },
  backdrop: { flex: 1, backgroundColor: '#0008' },
  sheet: { maxHeight: '75%', backgroundColor: C.panel, borderTopLeftRadius: 14, borderTopRightRadius: 14, paddingBottom: 24 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 16, paddingRight: 6, paddingVertical: 6, borderBottomWidth: 1, borderColor: C.border },
  sheetTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  group: { color: C.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.border },
  rowTxt: { color: C.text, fontSize: 14, fontWeight: '500' },
  badge: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  badgeTxt: { color: C.text, fontSize: 11, fontWeight: '700' },
  searchHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 52, borderBottomWidth: 1, borderColor: C.border },
  searchInput: { flex: 1, color: C.text, fontSize: 16, marginHorizontal: 8 },
  screenHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 52, borderBottomWidth: 1, borderColor: C.border },
  screenTitle: { color: C.text, fontSize: 18, fontWeight: '700', flex: 1 },
  colHead: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 6, paddingRight: 16 },
  pill: { width: 72, marginLeft: 6, borderRadius: 5, paddingVertical: 4, alignItems: 'center' },
  pillTxt: { color: '#fff', fontSize: 12, fontWeight: '700' },
  cards: { flexDirection: 'row', gap: 8, padding: 12 },
  card: { flex: 1, backgroundColor: C.panel, borderRadius: 10, padding: 10 },
  cardVal: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  box: { backgroundColor: C.panel, margin: 12, marginTop: 4, borderRadius: 10, padding: 14, gap: 6 },
  input: { backgroundColor: C.bg, color: C.text, borderRadius: 8, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, height: 44, fontSize: 16, marginVertical: 6 },
  bigBtn: { flex: 1, height: 44, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  bigTxt: { color: '#fff', fontWeight: '700', fontSize: 15 },
  center: { flex: 1, backgroundColor: '#0009', justifyContent: 'center', padding: 24 },
  dialog: { backgroundColor: C.panel, borderRadius: 14, padding: 18, gap: 4 },
});

