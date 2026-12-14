import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, HBtn, Icon, st } from './ui';
import { Result, levelsOf } from './ai';

export type ChatItem = { role: 'user' | 'assistant'; text: string; result?: Result | null; time: number };

export function AIModal({ visible, onClose, symbol, items, busy, onAsk, onAnalyze, onLevels, onClearLevels, onSettings, configured, watching, watchInfo, onToggleWatch }: {
  watching: boolean; watchInfo: string; onToggleWatch: () => void;
  visible: boolean; onClose: () => void; symbol: string; items: ChatItem[]; busy: boolean; onAsk: (q: string) => void; onAnalyze: () => void;
  onLevels: (r: Result) => void; onClearLevels: () => void; onSettings: () => void; configured: boolean;
}) {
  const [q, setQ] = useState('');
  const sc = useRef<any>(null);
  useEffect(() => { setTimeout(() => sc.current?.scrollToEnd({ animated: true }), 100); }, [items.length, busy]);
  const biasColor = (b?: string) => (b === 'alcista' ? C.up : b === 'bajista' ? C.down : C.muted);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={st.root} edges={['top', 'bottom']}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={st.flex}>
          <View style={st.screenHead}>
            <Icon name="robot-outline" size={22} color={C.accent} /><Text style={[st.screenTitle, { marginLeft: 8 }]}>IA · {symbol}</Text>
            <HBtn icon="cog-outline" onPress={onSettings} /><HBtn icon="close" onPress={onClose} />
          </View>
          <ScrollView ref={sc} style={st.flex} contentContainerStyle={{ padding: 12, gap: 10 }} keyboardShouldPersistTaps="handled">
            {!configured && <Pressable onPress={onSettings} style={st.box}><Text style={st.rowTxt}>Configura tu IA</Text><Text style={st.small}>Pega tu API key (Claude, OpenAI, Gemini o compatible) en Ajustes → IA. La clave se guarda cifrada en tu móvil y solo se envía al proveedor que elijas.</Text></Pressable>}
            {items.length === 0 && configured && <Text style={st.small}>Pulsa «Analizar gráfico» para que la IA lea las velas, los indicadores y una imagen del gráfico actual. Después puedes hacerle preguntas.</Text>}
            {items.map((m, i) => m.role === 'user' ? (
              <View key={i} style={{ alignSelf: 'flex-end', backgroundColor: C.panel2, borderRadius: 10, padding: 10, maxWidth: '85%' }}><Text style={{ color: C.text, fontSize: 14 }}>{m.text}</Text></View>
            ) : (
              <View key={i} style={{ backgroundColor: C.panel, borderRadius: 10, padding: 12 }}>
                {m.result?.bias && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <View style={{ backgroundColor: biasColor(m.result.bias), borderRadius: 5, paddingHorizontal: 8, paddingVertical: 3 }}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{m.result.bias.toUpperCase()}</Text></View>
                    {m.result.confidence != null && <Text style={[st.small, { marginLeft: 8 }]}>confianza {m.result.confidence}%</Text>}
                  </View>
                )}
                <Text style={{ color: C.text, fontSize: 14, lineHeight: 20 }} selectable>{m.text}</Text>
                {m.result && levelsOf(m.result).length > 0 && (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <Pressable onPress={() => onLevels(m.result!)} style={[st.chip, { backgroundColor: C.accent }]}><Icon name="chart-line" size={16} color="#fff" /><Text style={[st.chipTxt, { color: '#fff', marginLeft: 4 }]}>Dibujar niveles</Text></Pressable>
                    <Pressable onPress={onClearLevels} style={[st.chip, { backgroundColor: C.panel2 }]}><Text style={st.chipTxt}>Quitar</Text></Pressable>
                  </View>
                )}
                <Text style={[st.small, { marginTop: 8, fontSize: 10 }]}>{new Date(m.time).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} · Orientativo, no es asesoramiento financiero.</Text>
              </View>
            ))}
            {busy && <View style={{ flexDirection: 'row', alignItems: 'center' }}><ActivityIndicator color={C.accent} /><Text style={[st.small, { marginLeft: 8 }]}>Analizando el gráfico…</Text></View>}
          </ScrollView>
          <View style={{ padding: 8, borderTopWidth: 1, borderColor: C.border }}>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <Pressable disabled={busy || !configured} onPress={onAnalyze} style={[st.chip, { backgroundColor: C.accent, opacity: busy || !configured ? 0.5 : 1, paddingHorizontal: 14 }]}><Icon name="creation" size={16} color="#fff" /><Text style={[st.chipTxt, { color: '#fff', marginLeft: 4 }]}>Analizar gráfico</Text></Pressable>
              {['¿Dónde pondrías el stop?', '¿Qué haría falta para ser alcista?'].map(x => <Pressable key={x} disabled={busy || !configured} onPress={() => onAsk(x)} style={[st.chip, { backgroundColor: C.panel2 }]}><Text style={[st.chipTxt, { fontSize: 11 }]} numberOfLines={1}>{x}</Text></Pressable>)}
            </View>
            <Pressable disabled={!configured} onPress={onToggleWatch} style={[st.chip, { backgroundColor: watching ? C.down : C.panel2, alignSelf: 'flex-start', marginBottom: 8, opacity: configured ? 1 : 0.5 }]}><Icon name={watching ? 'eye-off-outline' : 'eye-outline'} size={16} color={watching ? '#fff' : C.text} /><Text style={[st.chipTxt, { marginLeft: 4 }, watching && { color: '#fff' }]}>{watching ? 'Dejar de vigilar' : 'Vigilar este activo (cada 15 min)'}</Text></Pressable>
            {watching && <Text style={[st.small, { marginBottom: 8 }]}>{watchInfo}. Avisa y dibuja solo si ve una operación clara. Mantén la app abierta.</Text>}
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TextInput value={q} onChangeText={setQ} placeholder="Pregunta sobre este gráfico…" placeholderTextColor={C.muted} style={[st.input, { flex: 1, marginVertical: 0 }]} onSubmitEditing={() => { if (q.trim()) { onAsk(q.trim()); setQ(''); } }} />
              <HBtn icon="send" color={C.accent} onPress={() => { if (q.trim() && !busy && configured) { onAsk(q.trim()); setQ(''); } }} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
