export type CallPhase = 'preparing' | 'ringing' | 'connecting' | 'connected' | 'ended' | 'error';
type Dependencies = {
  api: { start: (id: string) => Promise<any>; accept: (id: string) => Promise<any>; end: (id: string) => Promise<any>; status: (id: string) => Promise<any>; ice: () => Promise<any> };
  socket: () => Promise<any>;
  media: { capture: () => Promise<any>; peer: (ice: any[]) => any; description: (sdp: any) => any; candidate: (candidate: any) => any; remote: (event: any) => any };
  state: (phase: CallPhase, message?: string) => void;
  local: (stream: any) => void;
  remote: (stream: any) => void;
};
export function createVideoCall(deps: Dependencies) {
  let socket: any, peer: any, stream: any, sessionId = '', roomId = '', caller = false;
  let ended = false, starting = false, offered = false, remoteSet = false, connected = false;
  let iceQueue: any[] = [];
  let flushingIce = false, receiverReady = false;
  let disconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let statusTimer: ReturnType<typeof setInterval> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  const handlers = new Map<string, (...args: any[]) => void>();
  function listen(event: string, fn: (...args: any[]) => void) { handlers.set(event, fn); socket.on(event, fn); }
  function matches(payload: any) { return !ended && sessionId && payload?.sessaoId === sessionId; }
  function emit(event: string, payload: any = {}) {
    return new Promise<any>((resolve, reject) => {
      socket.timeout(8000).emit(event, { ...payload, sessaoId: sessionId, roomId }, (error: any, result: any) => {
        if (error || !result?.ok) reject(new Error(result?.error || 'Falha na conexão da chamada.'));
        else resolve(result);
      });
    });
  }
  function cleanup() {
    if (statusTimer) clearInterval(statusTimer);
    if (deadline) clearTimeout(deadline);
    if (disconnectTimer) clearTimeout(disconnectTimer);
    for (const [event, handler] of handlers) socket?.off(event, handler);
    handlers.clear();
    peer?.close(); peer = null;
    stream?.getTracks().forEach((track: any) => track.stop()); stream = null;
    iceQueue = [];
  }
  async function end(message = 'Chamada encerrada.', notify = true) {
    if (ended) return;
    ended = true; cleanup(); deps.state('ended', message);
    if (notify && sessionId) await deps.api.end(sessionId).catch(() => {});
  }
  async function fail(error: any) {
    if (ended) return;
    const message = error?.response?.data?.erro || error?.message || 'Não foi possível conectar câmera e microfone.';
    await end(message); deps.state('error', message);
  }
  async function flushIce() {
    if (!remoteSet || flushingIce || ended) return;
    flushingIce = true;
    try {
      while (iceQueue.length && !ended) await peer.addIceCandidate(deps.media.candidate(iceQueue.shift()));
    } finally { flushingIce = false; }
  }
  async function offer() {
    if (!caller || !receiverReady || offered || ended || !peer || !sessionId || !roomId) return;
    offered = true;
    try {
      deps.state('connecting');
      const sdp = await peer.createOffer(); if (ended) return;
      await peer.setLocalDescription(sdp); if (ended) return;
      await emit('call:offer', { sdp });
    } catch (error) { await fail(error); }
  }
  async function join() { await emit('joinRoom'); }
  async function start(conversationId: string, incomingId = '') {
    if (starting || ended) return;
    starting = true; caller = !incomingId; sessionId = incomingId;
    deps.state('preparing');
    try {
      const captured = await deps.media.capture();
      if (ended) { captured.getTracks().forEach((track: any) => track.stop()); return; }
      stream = captured; deps.local(stream);
      const [config, connectedSocket] = await Promise.all([deps.api.ice(), deps.socket()]);
      if (ended) return;
      socket = connectedSocket;
      peer = deps.media.peer(config.iceServers || []);
      stream.getTracks().forEach((track: any) => peer.addTrack(track, stream));
      peer.addEventListener('track', (event: any) => { if (!ended) deps.remote(deps.media.remote(event)); });
      peer.addEventListener('icecandidate', (event: any) => {
        if (!ended && event.candidate && sessionId) emit('call:ice', { candidate: event.candidate }).catch(() => {});
      });
      const connectionChanged = () => {
        if (ended || !peer) return;
        const status = peer.connectionState;
        const iceStatus = peer.iceConnectionState;
        if (status === 'failed' || iceStatus === 'failed') {
          void fail(new Error('Não foi possível conectar o vídeo. Confira sua rede e tente novamente.'));
          return;
        }
        if (status === 'connected' || ['connected', 'completed'].includes(iceStatus)) {
          if (disconnectTimer) clearTimeout(disconnectTimer);
          disconnectTimer = undefined;
          if (connected) return;
          connected = true; if (deadline) clearTimeout(deadline);
          emit('call:connected').then(() => { if (!ended) deps.state('connected'); }).catch(fail);
        } else if ((status === 'disconnected' || iceStatus === 'disconnected') && !disconnectTimer) {
          disconnectTimer = setTimeout(() => { void end('A conexão da chamada foi interrompida.'); }, 10000);
        }
      };
      peer.addEventListener('connectionstatechange', connectionChanged);
      peer.addEventListener('iceconnectionstatechange', connectionChanged);
      listen('disconnect', () => { void end('Conexão interrompida. Tente ligar novamente.'); });
      listen('call:ready', (p) => { if (matches(p)) { receiverReady = true; void offer(); } });
      listen('call:accepted', (p) => { if (matches(p)) { deps.state('connecting'); void join().catch(fail); } });
      listen('call:declined', (p) => { if (matches(p)) void end('Chamada recusada.', false); });
      listen('call:ended', (p) => { if (matches(p)) void end(p.motivo === 'SALDO_INSUFICIENTE' ? 'Chamada encerrada por saldo insuficiente.' : 'Chamada encerrada.', false); });
      listen('call:offer', async (p) => {
        if (!matches(p) || caller || remoteSet) return;
        try {
          await peer.setRemoteDescription(deps.media.description(p.sdp)); remoteSet = true;
          await flushIce(); const sdp = await peer.createAnswer(); await peer.setLocalDescription(sdp);
          await emit('call:answer', { sdp });
        } catch (error) { await fail(error); }
      });
      listen('call:answer', async (p) => {
        if (!matches(p) || !caller || remoteSet) return;
        try { await peer.setRemoteDescription(deps.media.description(p.sdp)); remoteSet = true; await flushIce(); }
        catch (error) { await fail(error); }
      });
      listen('call:ice', async (p) => {
        if (!matches(p) || !p.candidate) return;
        try { iceQueue.push(p.candidate); await flushIce(); } catch (error) { await fail(error); }
      });
      const session = caller ? await deps.api.start(conversationId) : await deps.api.accept(incomingId);
      sessionId = session.sessaoId; roomId = session.roomId;
      if (ended) { await deps.api.end(sessionId).catch(() => {}); return; }
      deps.state(caller ? 'ringing' : 'connecting');
      await join();
      if (receiverReady) await offer();
      deadline = setTimeout(() => { if (!connected) void end('A chamada não conectou. Tente novamente.'); }, 50000);
      let checking = false;
      statusTimer = setInterval(async () => {
        if (checking || ended) return; checking = true;
        try {
          const s = await deps.api.status(sessionId);
          if (!['TOCANDO', 'ATIVA'].includes(s.status)) await end(s.status === 'RECUSADA' ? 'Chamada recusada.' : 'Chamada encerrada.', false);
          else if (s.status === 'ATIVA' && !connected && !offered) await join();
        } catch (error) { await fail(error); }
        finally { checking = false; }
      }, 2500);
    } catch (error) { await fail(error); }
  }
  return { start, end, mute: (muted: boolean) => stream?.getAudioTracks().forEach((track: any) => { track.enabled = !muted; }), camera: (enabled: boolean) => stream?.getVideoTracks().forEach((track: any) => { track.enabled = enabled; }) };
}
