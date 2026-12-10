import { useEffect, useMemo, useRef } from 'react';
import type { MapProps } from './DestinationMap';
import { mapDocument, mapState } from './mapDocument';
export default function DestinationMap({ latitude, longitude, raioKm, onSelect, focusKey = 0 }: MapProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const state = useRef({ ...mapState(latitude, longitude, raioKm), focusKey });
  state.current = { ...mapState(latitude, longitude, raioKm), focusKey };
  const html = useMemo(() => mapDocument(latitude, longitude, raioKm, latitude != null), []);
  const sync = () => ref.current?.contentWindow?.postMessage(JSON.stringify(state.current), '*');
  useEffect(() => { sync(); }, [latitude, longitude, raioKm, focusKey]);
  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.source !== ref.current?.contentWindow) return;
      try { const p = JSON.parse(event.data);
        if (p.type === 'map-ready') { sync(); return; }
        if (p.type === 'destination' && Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180) onSelect(p.latitude, p.longitude);
      } catch {}
    };
    window.addEventListener('message', listener); return () => window.removeEventListener('message', listener);
  }, [onSelect]);
  return <iframe ref={ref} title="Escolher destino no mapa" srcDoc={html} onLoad={sync} sandbox="allow-scripts" style={{ display: 'block', width: '100%', height: 320, border: 0, borderRadius: 16, touchAction: 'none' }} />;
}
