const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../../src/services/video-call.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const context = { exports: {}, setTimeout, clearTimeout, setInterval, clearInterval }; vm.runInNewContext(source, context);
const tick = () => new Promise(setImmediate);
const deferred = () => { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; };
function fixture(overrides = {}) {
  const calls = { phases: [], emitted: [], ended: [], starts: 0, accepts: 0, addedIce: [], stopped: 0, closed: 0, remotes: [] };
  const handlers = new Map(), peerEvents = new Map();
  const audio = { enabled: true, stop() { calls.stopped++; } }, video = { enabled: true, stop() { calls.stopped++; } };
  const stream = { getTracks: () => [audio, video], getAudioTracks: () => [audio], getVideoTracks: () => [video] };
  const peer = { connectionState: 'new', addTrack() {}, addEventListener: (event, fn) => peerEvents.set(event, fn),
    close: () => { calls.closed++; }, createOffer: async () => ({ type: 'offer', sdp: 'offer' }), createAnswer: async () => ({ type: 'answer', sdp: 'answer' }),
    setLocalDescription: async () => {}, setRemoteDescription: async () => {}, addIceCandidate: async (candidate) => { calls.addedIce.push(candidate); } };
  const socket = { on: (event, fn) => handlers.set(event, fn), off: (event, fn) => { if (handlers.get(event) === fn) handlers.delete(event); },
    timeout: () => ({ emit: (event, payload, ack) => { calls.emitted.push([event, payload]); ack(null, { ok: true }); } }) };
  const api = { start: async () => { calls.starts++; return { sessaoId: 'session', roomId: 'room' }; },
    accept: async () => { calls.accepts++; return { sessaoId: 'session', roomId: 'room' }; }, end: async (id) => { calls.ended.push(id); },
    status: async () => ({ status: 'ATIVA' }), ice: async () => ({ iceServers: [] }), ...overrides.api };
  const media = { capture: async () => stream, peer: () => peer, description: (sdp) => sdp, candidate: (ice) => ice, remote: (event) => event.streams[0], ...overrides.media };
  const control = context.exports.createVideoCall({ api, media, socket: async () => socket, state: (p) => calls.phases.push(p), local() {}, remote: (s) => calls.remotes.push(s) });
  return { control, calls, handlers, peer, peerEvents, audio, video, receive: async (event, payload = { sessaoId: 'session' }) => { await handlers.get(event)?.(payload); await tick(); } };
}
test('chamador negocia SDP, enfileira ICE e libera câmera/microfone ao encerrar', async (t) => {
  const f = fixture(); t.after(() => f.control.end()); await f.control.start('chat');
  assert.equal(f.calls.phases.at(-1), 'ringing'); assert.equal(f.calls.emitted.some(([e]) => e === 'call:offer'), false);
  await f.receive('call:accepted'); await f.receive('call:ready');
  assert.equal(f.calls.emitted.filter(([e]) => e === 'call:offer').length, 1);
  await f.receive('call:ready'); assert.equal(f.calls.emitted.filter(([e]) => e === 'call:offer').length, 1);
  await f.receive('call:ice', { sessaoId: 'session', candidate: { candidate: 'ice' } }); assert.equal(f.calls.addedIce.length, 0);
  await f.receive('call:answer', { sessaoId: 'session', sdp: { type: 'answer' } }); assert.equal(f.calls.addedIce.length, 1);
  f.peer.connectionState = 'connected'; f.peerEvents.get('connectionstatechange')(); await tick();
  assert.equal(f.calls.phases.at(-1), 'connected');
  f.control.mute(true); assert.equal(f.audio.enabled, false); f.control.camera(false); assert.equal(f.video.enabled, false);
  await f.control.end(); assert.equal(f.calls.stopped, 2); assert.equal(f.calls.closed, 1); assert.equal(f.handlers.size, 0);
});
test('destinatário aceita e responde somente à oferta da própria sessão', async (t) => {
  const f = fixture(); t.after(() => f.control.end()); await f.control.start('chat', 'session');
  assert.equal(f.calls.accepts, 1); assert.equal(f.calls.starts, 0);
  await f.receive('call:offer', { sessaoId: 'foreign', sdp: {} }); assert.equal(f.calls.emitted.some(([e]) => e === 'call:answer'), false);
  await f.receive('call:offer', { sessaoId: 'session', sdp: { type: 'offer' } });
  await f.receive('call:offer', { sessaoId: 'session', sdp: { type: 'offer' } });
  assert.equal(f.calls.emitted.filter(([e]) => e === 'call:answer').length, 1);
});
test('permissão negada não inicia uma chamada cobrável', async () => {
  const f = fixture({ media: { capture: async () => { throw Error('Permissão negada'); } } }); await f.control.start('chat');
  assert.equal(f.calls.starts, 0); assert.equal(f.calls.phases.at(-1), 'error');
});
test('encerrar durante abertura da câmera descarta captura tardia', async () => {
  const capture = deferred(); const track = { stopped: false, stop() { this.stopped = true; } };
  const f = fixture({ media: { capture: () => capture.promise } }); const pending = f.control.start('chat');
  await f.control.end(); capture.resolve({ getTracks: () => [track] }); await pending;
  assert.equal(track.stopped, true); assert.equal(f.calls.starts, 0);
});
test('encerrar durante início na API finaliza sessão criada depois da saída', async () => {
  const start = deferred(); const f = fixture({ api: { start: () => start.promise } }); const pending = f.control.start('chat');
  await tick(); await f.control.end(); start.resolve({ sessaoId: 'late', roomId: 'room' }); await pending;
  assert.deepEqual(f.calls.ended, ['late']); assert.equal(f.calls.stopped, 2);
});
test('recusa e desconexão encerram captura, ignorando eventos de outras chamadas', async (t) => {
  const f = fixture(); t.after(() => f.control.end()); await f.control.start('chat');
  await f.receive('call:ended', { sessaoId: 'foreign' }); assert.notEqual(f.calls.phases.at(-1), 'ended');
  await f.receive('call:declined'); assert.equal(f.calls.phases.at(-1), 'ended'); assert.equal(f.calls.ended.length, 0); assert.equal(f.calls.stopped, 2);
  const g = fixture(); await g.control.start('chat'); await g.receive('disconnect'); assert.equal(g.calls.phases.at(-1), 'ended'); assert.equal(g.calls.stopped, 2);
});
test('aceitar sem READY não envia oferta; sinal adiantado é preservado até a API responder', async (t) => {
  const start = deferred(); const f = fixture({ api: { start: () => start.promise } });
  t.after(() => f.control.end()); const pending = f.control.start('chat'); await tick();
  await f.receive('call:ready'); // Unknown session is ignored.
  start.resolve({ sessaoId: 'session', roomId: 'room' }); await pending;
  await f.receive('call:accepted');
  assert.equal(f.calls.emitted.filter(([e]) => e === 'call:offer').length, 0);
  await f.receive('call:ready');
  assert.equal(f.calls.emitted.filter(([e]) => e === 'call:offer').length, 1);
});
test('ICE nativo conectado confirma chamada uma vez mesmo antes de connectionState', async (t) => {
  const f = fixture(); t.after(() => f.control.end()); await f.control.start('chat');
  f.peer.iceConnectionState = 'completed'; f.peerEvents.get('iceconnectionstatechange')(); await tick();
  assert.equal(f.calls.phases.at(-1), 'connected');
  f.peer.connectionState = 'connected'; f.peerEvents.get('connectionstatechange')(); await tick();
  assert.equal(f.calls.emitted.filter(([e]) => e === 'call:connected').length, 1);
});
test('desconexão transitória de ICE recupera sem desligar ou cobrar conexão duas vezes', async (t) => {
  const f = fixture(); t.after(() => f.control.end()); await f.control.start('chat');
  f.peer.connectionState = 'connected'; f.peerEvents.get('connectionstatechange')(); await tick();
  f.peer.connectionState = 'disconnected'; f.peer.iceConnectionState = 'disconnected'; f.peerEvents.get('iceconnectionstatechange')();
  assert.equal(f.calls.closed, 0);
  f.peer.connectionState = 'connected'; f.peer.iceConnectionState = 'connected'; f.peerEvents.get('iceconnectionstatechange')(); await tick();
  assert.equal(f.calls.closed, 0); assert.equal(f.calls.emitted.filter(([e]) => e === 'call:connected').length, 1);
});
test('falha de ICE encerra mesmo com connectionState ainda conectado', async () => {
  const f = fixture(); await f.control.start('chat');
  f.peer.connectionState = 'connected'; f.peer.iceConnectionState = 'failed';
  f.peerEvents.get('iceconnectionstatechange')(); await tick();
  assert.equal(f.calls.phases.at(-1), 'error'); assert.equal(f.calls.closed, 1);
});
