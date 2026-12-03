import { RTCView } from 'react-native-webrtc';
export function CallVideo({ stream, mirror = false }: { stream: any; mirror?: boolean }) {
  return <RTCView streamURL={stream.toURL()} mirror={mirror} objectFit="cover" style={{ flex: 1 }} />;
}
