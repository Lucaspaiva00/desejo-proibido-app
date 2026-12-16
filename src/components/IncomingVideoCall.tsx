import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Modal, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { getRealtimeSocket } from '../services/liveSocket';
import { videoApi } from '../services/video';
import { obterToken } from '../storage/auth';
export function IncomingVideoCall() {
  const path = usePathname();
  const [incoming, setIncoming] = useState<any>(null);
  useEffect(() => {
    setIncoming(null);
    if (['/', '/cadastro', '/recuperar-senha', '/videochamada'].includes(path)) return;
    let alive = true, socket: any, checking = false;
    const show = (call: any) => {
      if (!alive || AppState.currentState !== 'active' || !call?.sessaoId) return;
      setIncoming((old: any) => { if (old?.sessaoId !== call.sessaoId) Vibration.vibrate(300); return call; });
    };
    const ended = (call: any) => setIncoming((old: any) => old?.sessaoId === call?.sessaoId ? null : old);
    async function poll() {
      if (checking || AppState.currentState !== 'active') return;
      checking = true;
      try { if (!await obterToken()) return; const calls = await videoApi.incoming(); if (alive) { if (calls[0]) show(calls[0]); else setIncoming(null); } }
      catch {} finally { checking = false; }
    }
    getRealtimeSocket().then((value) => {
      if (!alive) return; socket = value; socket.on('call:incoming', show); socket.on('call:ended', ended); socket.on('call:declined', ended);
    }).catch(() => {});
    void poll(); const timer = setInterval(poll, 5000);
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') void poll(); });
    return () => { alive = false; clearInterval(timer); sub.remove(); socket?.off('call:incoming', show); socket?.off('call:ended', ended); socket?.off('call:declined', ended); };
  }, [path]);
  return <Modal visible={!!incoming} transparent animationType="fade" onRequestClose={() => { if (incoming) void videoApi.reject(incoming.sessaoId).catch(() => {}); setIncoming(null); }}>
    <View style={styles.backdrop}><View style={styles.card}>
      <Text style={styles.title}>Chamada privada recebida</Text><Text style={styles.name}>{incoming?.de?.nome || 'Usuário'}</Text>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" style={[styles.button, styles.reject]} onPress={() => { void videoApi.reject(incoming.sessaoId).catch(() => {}); setIncoming(null); }}><Text style={styles.label}>Recusar</Text></Pressable>
        <Pressable accessibilityRole="button" style={[styles.button, styles.accept]} onPress={() => {
          const call = incoming; setIncoming(null);
          router.push({ pathname: '/videochamada', params: { conversaId: call.conversaId || '', sessaoId: call.sessaoId } });
        }}><Text style={styles.label}>Atender</Text></Pressable>
      </View>
    </View></View>
  </Modal>;
}
const styles = StyleSheet.create({ backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#000B' }, card: { width: '100%', maxWidth: 380, padding: 24, borderRadius: 24, backgroundColor: '#12100D', borderWidth: 1, borderColor: '#E8BE5A', gap: 18 }, title: { color: '#E8BE5A', fontWeight: '700', fontSize: 21 }, name: { color: '#FFF', fontSize: 18 }, actions: { flexDirection: 'row', gap: 12 }, button: { flex: 1, borderRadius: 24, padding: 14, alignItems: 'center' }, accept: { backgroundColor: '#267044' }, reject: { backgroundColor: '#AD1027' }, label: { color: '#FFF', fontWeight: '700' } });
