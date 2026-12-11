import { useEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { mapDocument, mapState } from './mapDocument';
export type MapProps = { latitude?: number; longitude?: number; raioKm?: number; focusKey?: number; onSelect: (latitude: number, longitude: number) => void };
export default function DestinationMap({ latitude, longitude, raioKm, onSelect, focusKey = 0 }: MapProps) {
  const ref = useRef<WebView>(null);
  const state = useRef({ ...mapState(latitude, longitude, raioKm), focusKey });
  state.current = { ...mapState(latitude, longitude, raioKm), focusKey };
  // Keep the document stable: changing a radius must not reload/reset zoom.
  const source = useMemo(() => ({ html: mapDocument(latitude, longitude, raioKm, latitude != null) }), []);
  const sync = () => ref.current?.postMessage(JSON.stringify(state.current));
  useEffect(() => { sync(); }, [latitude, longitude, raioKm, focusKey]);
  return <View style={{ height: 320, width: '100%', overflow: 'hidden', borderRadius: 16 }}>
    <WebView ref={ref} style={{ flex: 1 }} originWhitelist={['about:*']} source={source}
      scrollEnabled={false} nestedScrollEnabled onMessage={event => {
        try { const p = JSON.parse(event.nativeEvent.data);
          if (p.type === 'map-ready') { sync(); return; }
          if (p.type === 'destination' && Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180) onSelect(p.latitude, p.longitude);
        } catch {}
      }} />
  </View>;
}
