import { createElement, useEffect, useRef, useState } from 'react';
export function CallVideo({ stream, mirror = false }: { stream: any; mirror?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let active = true;
    video.srcObject = stream;
    video.play().catch(() => { if (active) setBlocked(true); });
    return () => { active = false; video.srcObject = null; };
  }, [stream]);
  return createElement('div', { style: { position: 'relative', width: '100%', height: '100%' } },
    createElement('video', { ref, autoPlay: true, playsInline: true, muted: mirror,
      style: { width: '100%', height: '100%', objectFit: 'cover', transform: mirror ? 'scaleX(-1)' : undefined } }),
    blocked ? createElement('button', { onClick: () => ref.current?.play().then(() => setBlocked(false)).catch(() => {}),
      style: { position: 'absolute', bottom: 24, left: 24, padding: 14, borderRadius: 20, background: '#E8BE5A', color: '#000', border: 0 } }, 'Toque para ativar som e vídeo') : null);
}
