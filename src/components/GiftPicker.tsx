import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
type Gift = { id: string | number; nome?: string; imagemUrl?: string | null; custoCreditos: number };
type Props = { gifts: Gift[]; balance: number; enabled: boolean; busy: boolean; loading: boolean; loadError?: string; onClose: () => void; onRetry: () => void; onSend: (id: string) => Promise<void> };
const GOLD = '#E8BE5A';
export function GiftPicker({ gifts, balance, enabled, busy, loading, loadError, onClose, onRetry, onSend }: Props) {
  const { width, height } = useWindowDimensions();
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const gift = gifts.find((item) => String(item.id) === selected);
  const cost = Number(gift?.custoCreditos);
  const affordable = !!gift && Number.isFinite(cost) && cost >= 0 && cost <= balance;
  async function send() {
    if (!enabled || !gift || !affordable || busy || submitting.current) return;
    submitting.current = true; setError('');
    try { await onSend(String(gift.id)); }
    catch (error: any) { setError(error?.response?.data?.erro || error?.message || 'Não foi possível enviar. Tente novamente.'); }
    finally { submitting.current = false; }
  }
  return <View accessibilityViewIsModal style={[styles.card, { width: Math.min(width - 24, 520), maxHeight: height * 0.88 }]}>
    <View style={styles.header}>
      <SymbolView name={{ ios: 'gift.fill', android: 'redeem', web: 'redeem' } as any} size={34} tintColor={GOLD} style={{ width: 36, height: 36 }} />
      <View style={{ flex: 1 }}><Text style={styles.title}>Enviar presente</Text><Text style={styles.subtitle}>Surpreenda quem você gosta!</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Fechar presentes" disabled={busy} onPress={onClose} style={styles.close}>
        <Text style={styles.closeText}>×</Text>
      </Pressable>
    </View>
    <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={styles.grid} showsVerticalScrollIndicator keyboardShouldPersistTaps="handled">
      {loading ? <View style={styles.message}><ActivityIndicator color={GOLD} /><Text style={styles.subtitle}>Carregando presentes…</Text></View> : loadError ? <View style={styles.message}><Text style={styles.error}>{loadError}</Text><Pressable onPress={onRetry} accessibilityRole="button"><Text style={styles.retry}>Tentar novamente</Text></Pressable></View> : !gifts.length ? <Text style={styles.subtitle}>Nenhum presente disponível no momento.</Text> : gifts.map((item) => {
        const active = String(item.id) === selected;
        return <Pressable key={String(item.id)} accessibilityRole="button" accessibilityState={{ selected: active, disabled: busy }} accessibilityLabel={`${item.nome || 'Presente'}, ${item.custoCreditos} créditos`} disabled={busy}
          onPress={() => { setSelected(String(item.id)); setError(''); }}
          style={[styles.tile, { width: width < 340 ? '47.5%' : '31%' }, active && styles.selected]}>
          <View style={styles.imageWrap}>{item.imagemUrl ? <Image source={{ uri: item.imagemUrl }} resizeMode="contain" style={styles.image} /> : <SymbolView name={{ ios: 'gift.fill', android: 'redeem', web: 'redeem' } as any} size={42} tintColor={GOLD} style={{ width: 44, height: 44 }} />}</View>
          <View style={styles.price}><SymbolView name={{ ios: 'diamond.fill', android: 'diamond', web: 'diamond' } as any} size={15} tintColor={GOLD} style={{ width: 16, height: 16 }} /><Text style={styles.cost}>{Number(item.custoCreditos).toLocaleString('pt-BR')}</Text></View>
          {active ? <Text style={styles.check}>✓</Text> : null}
        </Pressable>;
      })}
    </ScrollView>
    <View style={styles.footer}>
      <View style={styles.balance}><Text style={styles.balanceLabel}>Seu saldo:</Text><Text style={styles.balanceValue}>{Number(balance).toLocaleString('pt-BR')} créditos</Text></View>
      <Text accessibilityLiveRegion="polite" style={[styles.hint, (error || (gift && !affordable)) && styles.error]}>{error || (!enabled ? 'Libere seu acesso ao chat para presentear.' : gift && !affordable ? 'Saldo insuficiente para este presente.' : gift ? `Presente selecionado · ${cost.toLocaleString('pt-BR')} créditos` : 'Selecione um presente para continuar.')}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Enviar presente selecionado" disabled={!enabled || !affordable || busy || loading} onPress={send} style={[styles.send, (!enabled || !affordable || busy || loading) && styles.disabled]}>
        {busy ? <ActivityIndicator color="#FFF" /> : <SymbolView name={{ ios: 'gift.fill', android: 'redeem', web: 'redeem' } as any} size={23} tintColor="#FFF" style={{ width: 24, height: 24 }} />}
        <Text style={styles.sendLabel}>{busy ? 'Enviando…' : 'Enviar presente'}</Text>
      </Pressable>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: '#100D09', borderWidth: 1, borderColor: GOLD, borderRadius: 26, overflow: 'hidden', padding: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 18 }, title: { color: '#FFF8EA', fontSize: 21, fontWeight: '800' }, subtitle: { color: '#BDB5A8', fontSize: 12, lineHeight: 18 },
  close: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' }, closeText: { color: GOLD, fontSize: 36, lineHeight: 40, fontWeight: '300' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, padding: 2, paddingBottom: 6 },
  tile: { borderRadius: 18, borderWidth: 2, borderColor: '#463C29', backgroundColor: '#080706', overflow: 'hidden', padding: 5 },
  selected: { borderColor: '#FFD975', backgroundColor: '#2C210B', boxShadow: '0px 0px 10px rgba(255,204,83,0.25)' },
  imageWrap: { width: '100%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' }, image: { width: '100%', height: '100%' },
  price: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 5, borderRadius: 12, backgroundColor: '#0009' }, cost: { color: '#F4CE6B', fontSize: 17, fontWeight: '800' },
  check: { position: 'absolute', top: 4, right: 7, color: '#FFDC7D', fontSize: 17, fontWeight: '800' },
  footer: { paddingTop: 14, gap: 10 }, balance: { borderWidth: 1, borderColor: '#554426', borderRadius: 18, backgroundColor: '#211A10', padding: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5 },
  balanceLabel: { color: '#C6BFB1', fontSize: 14 }, balanceValue: { color: GOLD, fontSize: 16, fontWeight: '800' }, hint: { color: '#BDB5A8', fontSize: 12, textAlign: 'center' }, error: { color: '#FFB5B5' },
  send: { backgroundColor: '#BC0925', borderWidth: 1, borderColor: '#F25366', borderRadius: 26, minHeight: 52, padding: 12, flexDirection: 'row', gap: 10, justifyContent: 'center', alignItems: 'center' }, sendLabel: { color: '#FFF', fontWeight: '800', fontSize: 17 }, disabled: { opacity: 0.45 },
  message: { width: '100%', paddingVertical: 24, alignItems: 'center', gap: 12 }, retry: { color: GOLD, padding: 10, fontWeight: '700' },
});
