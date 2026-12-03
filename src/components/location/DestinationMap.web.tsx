import { useEffect, useMemo, useRef } from 'react';
import type { MapProps } from './DestinationMap';
import { mapDocument } from './mapDocument';
export default function DestinationMap({ latitude, longitude, raioKm, onSelect }: MapProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const html = useMemo(() => mapDocument(latitude, longitude, raioKm, latitude != null), [latitude, longitude, raioKm]);
  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.source !== ref.current?.contentWindow) return;
      try { const p = JSON.parse(event.data); if (p.type === 'destination' && Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180) onSelect(p.latitude, p.longitude); } catch {}
    };
    window.addEventListener('message', listener); return () => window.removeEventListener('message', listener);
  }, [onSelect]);
  return <iframe ref={ref} title="Escolher destino no mapa" srcDoc={html} sandbox="allow-scripts" style={{ width: '100%', height: 260, border: 0, borderRadius: 16 }} />;
}
