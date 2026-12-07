import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CallVideo } from '../components/CallVideo';
import { createCallMedia } from '../services/call-media';

import { videoApi, getCallSocket } from '../services/video';
import { CallPhase, createVideoCall } from '../services/video-call';
import { formatRecordingTime } from '../services/hold-audio';

export default function Videochamada() {
  const params = useLocalSearchParams<{ conversaId?: string; sessaoId?: string }>();
  const conversationId = String(params.conversaId || '');
  const incomingId = String(params.sessaoId || '');
  const [phase, setPhase] = useState<CallPhase | 'idle'>('idle');
  const [message, setMessage] = useState('');
  const [local, setLocal] = useState<any>(null), [remote, setRemote] = useState<any>(null);
  const [muted, setMuted] = useState(false), [camera, setCamera] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const mounted = useRef(true);
  const call = useRef<ReturnType<typeof createVideoCall> | null>(null);
  function start() {
    if (call.current) return;
    const instance = createVideoCall({ api: videoApi, socket: getCallSocket, media: createCallMedia(),
      state: (next, text) => { if (mounted.current && call.current === instance) { setPhase(next); setMessage(text || ''); } },
      local: (stream) => { if (mounted.current && call.current === instance) setLocal(stream); }, remote: (stream) => { if (mounted.current && call.current === instance) setRemote(stream); },
    });
    call.current = instance;
    void instance.start(conversationId, incomingId);
  }
  useEffect(() => {
    mounted.current = true;
    if (incomingId) start();
    const sub = AppState.addEventListener('change', (state) => { if (state === 'background') void call.current?.end('Chamada encerrada ao sair do aplicativo.'); });
    const hidden = () => { if (document.hidden) void call.current?.end('Chamada encerrada ao sair da tela.'); };
    if (Platform.OS === 'web') document.addEventListener('visibilitychange', hidden);
    return () => { mounted.current = false; sub.remove(); if (Platform.OS === 'web') document.removeEventListener('visibilitychange', hidden); const previous = call.current; call.current = null; void previous?.end(); };
  }, []);
  useFocusEffect(useCallback(() => () => { void call.current?.end(); }, []));
  useEffect(() => {
    if (phase !== 'connected') return;
    const start = Date.now(); const timer = setInterval(() => setSeconds(Date.now() - start), 1000);
    return () => clearInterval(timer);
  }, [phase]);
  const ended = phase === 'ended' || phase === 'error';
  function back() { void call.current?.end(); router.replace(conversationId ? `/chat?conversaId=${conversationId}` : '/conversas'); }
  return <View style={styles.screen}>
    <StatusBar style="light" />
    {!ended && remote ? <View style={StyleSheet.absoluteFill}><CallVideo stream={remote} /></View> : <View style={styles.center}>
      {!['idle', 'ended', 'error'].includes(phase) ? <ActivityIndicator color="#E8BE5A" size="large" /> : null}
      <Text style={styles.title}>Chamada privada</Text>
      <Text style={styles.text}>{message || ({ idle: 'Vídeo entre você e a outra pessoa. Ative câmera e microfone para iniciar.', preparing: 'Preparando câmera e microfone…', ringing: 'Chamando… aguardando a outra pessoa.', connecting: 'Conectando áudio e vídeo…', connected: 'Conectado' } as any)[phase]}</Text>
      {phase === 'idle' ? <><Text style={styles.text}>10 créditos/minuto, cobrados de quem liga após conectar.</Text><Pressable accessibilityRole="button" style={styles.accept} onPress={start}><Text style={styles.label}>Iniciar chamada privada</Text></Pressable></> : null}
    </View>}
    {!ended && local ? <View style={styles.preview}><CallVideo stream={local} mirror /></View> : null}
    {phase === 'connected' ? <View style={styles.timer}><Text style={styles.label}>{formatRecordingTime(seconds)}</Text></View> : null}
    <View style={styles.controls}>
      {!ended && phase !== 'idle' ? <>
        <Pressable accessibilityRole="button" style={styles.control} onPress={() => { call.current?.mute(!muted); setMuted(!muted); }}><Text style={styles.label}>{muted ? 'Ativar mic.' : 'Silenciar'}</Text></Pressable>
        <Pressable accessibilityRole="button" style={styles.control} onPress={() => { call.current?.camera(!camera); setCamera(!camera); }}><Text style={styles.label}>{camera ? 'Ocultar vídeo' : 'Ativar vídeo'}</Text></Pressable>
      </> : null}
      <Pressable accessibilityRole="button" style={styles.end} onPress={back}><Text style={styles.label}>{ended || phase === 'idle' ? 'Voltar' : 'Encerrar'}</Text></Pressable>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#080808' }, center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28, gap: 16 },
  title: { color: '#FFF', fontSize: 28, fontWeight: '700' }, text: { color: '#C8C1B7', textAlign: 'center', fontSize: 15, lineHeight: 22 },
  preview: { position: 'absolute', top: 24, right: 16, width: 100, height: 150, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#E8BE5A' },
  timer: { position: 'absolute', top: 24, left: 16, backgroundColor: '#0009', padding: 10, borderRadius: 16 },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: 8, padding: 16, paddingBottom: 32, backgroundColor: '#080808' },
  control: { backgroundColor: '#292929', borderRadius: 24, padding: 12 }, end: { backgroundColor: '#B30924', borderRadius: 24, padding: 12 },
  accept: { backgroundColor: '#297444', borderRadius: 24, padding: 16 }, label: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});
