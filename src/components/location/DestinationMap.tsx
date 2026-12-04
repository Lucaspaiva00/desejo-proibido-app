import { WebView } from 'react-native-webview';
import { mapDocument } from './mapDocument';
export type MapProps = { latitude?: number; longitude?: number; raioKm?: number; onSelect: (latitude: number, longitude: number) => void };
export default function DestinationMap({ latitude, longitude, raioKm, onSelect }: MapProps) {
  return <WebView style={{ height: 260, flex: 0, borderRadius: 16 }} originWhitelist={['about:*']} source={{ html: mapDocument(latitude, longitude, raioKm, latitude != null) }}
    onMessage={event => { try { const p = JSON.parse(event.nativeEvent.data); if (p.type === 'destination' && Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180) onSelect(p.latitude, p.longitude); } catch {} }} />;
}
