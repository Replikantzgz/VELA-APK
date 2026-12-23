import React from 'react';
import { Pressable, Text, View } from 'react-native';

// Si algo falla al pintar la app, en vez de cerrarse muestra el motivo y deja reintentar.
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: '#0e1117', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: '#e0e3eb', fontSize: 18, fontWeight: '800', marginBottom: 8 }}>Algo ha fallado</Text>
        <Text style={{ color: '#8a91a0', fontSize: 13, textAlign: 'center', marginBottom: 18 }}>{String(this.state.err.message || this.state.err).slice(0, 300)}</Text>
        <Pressable onPress={() => this.setState({ err: null })} style={{ backgroundColor: '#ff9800', paddingHorizontal: 22, paddingVertical: 11, borderRadius: 10 }}>
          <Text style={{ color: '#000', fontWeight: '800' }}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }
}
