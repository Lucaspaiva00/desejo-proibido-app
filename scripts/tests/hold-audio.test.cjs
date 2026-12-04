const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../../src/services/hold-audio.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const context = { exports: {} }; vm.runInNewContext(source, context);
const { createHoldAudio, formatRecordingTime } = context.exports;
const deferred = () => { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; };
function fixture(overrides = {}) {
  const calls = { record: 0, stop: 0, sent: [], discarded: [], modes: [], errors: [], phases: [] };
  const deps = {
    permission: async () => true, mode: async (value) => { calls.modes.push(value); },
    prepare: async () => {}, record: () => { calls.record++; }, stop: async () => { calls.stop++; },
    duration: () => 2300, uri: () => 'file:///recording.m4a', active: () => true,
    discard: (uri) => calls.discarded.push(uri), send: async (...args) => { calls.sent.push(args); },
    state: (phase) => calls.phases.push(phase), error: (error) => calls.errors.push(error), ...overrides,
  };
  return { control: createHoldAudio(deps), calls };
}
test('segurar grava; soltar envia uma vez com duração e conversa originais', async () => {
  const { control, calls } = fixture();
  await control.press('chat');
  assert.equal(control.phase, 'recording');
  assert.equal(calls.sent.length, 0);
  await Promise.all([control.release(), control.release()]);
  assert.deepEqual(calls.sent, [['chat', 'file:///recording.m4a', 2]]);
  assert.equal(calls.stop, 1);
  assert.equal(control.phase, 'idle');
  assert.equal(calls.modes.at(-1), false);
});
test('arrastar para cancelar descarta o arquivo sem upload nem envio', async () => {
  const { control, calls } = fixture(); await control.press('chat');
  await control.cancel(); await control.release();
  assert.equal(calls.sent.length, 0); assert.equal(calls.discarded.length, 1);
  assert.equal(calls.stop, 1); assert.equal(control.phase, 'idle');
});
test('soltar antes de conceder permissão não deixa gravação começar depois', async () => {
  const permission = deferred(); const { control, calls } = fixture({ permission: () => permission.promise });
  const starting = control.press('chat'); await control.release(); permission.resolve(true); await starting;
  assert.equal(calls.record, 0); assert.equal(calls.sent.length, 0); assert.equal(control.phase, 'idle');
});
test('cancelar durante preparação fecha o gravador e descarta sem enviar', async () => {
  const prepare = deferred(); const { control, calls } = fixture({ prepare: () => prepare.promise });
  const starting = control.press('chat');
  await new Promise(setImmediate); await control.cancel(); prepare.resolve(); await starting;
  assert.equal(calls.record, 0); assert.equal(calls.stop, 1);
  assert.equal(calls.discarded.length, 1); assert.equal(calls.sent.length, 0);
});
test('sair da conversa ou colocar app em segundo plano impede envio', async () => {
  let active = true; const { control, calls } = fixture({ active: () => active });
  await control.press('chat'); active = false; await control.release();
  assert.equal(calls.sent.length, 0); assert.equal(calls.discarded.length, 1);
});
test('permissão negada não grava e permite tentar de novo', async () => {
  const { control, calls } = fixture({ permission: async () => false }); await control.press('chat');
  assert.equal(calls.record, 0); assert.equal(calls.errors.length, 1); assert.equal(control.phase, 'idle');
});
test('áudio curto é descartado; falha no envio restaura o microfone', async () => {
  const short = fixture({ duration: () => 200 }); await short.control.press('chat'); await short.control.release();
  assert.equal(short.calls.sent.length, 0); assert.equal(short.calls.discarded.length, 1); assert.equal(short.calls.errors.length, 1);
  const failed = fixture({ send: async () => { throw new Error('Falha de rede'); } });
  await failed.control.press('chat'); await failed.control.release();
  assert.equal(failed.calls.errors[0].message, 'Falha de rede');
  assert.equal(failed.calls.modes.at(-1), false); assert.equal(failed.control.phase, 'idle');
});
test('toques repetidos não criam dois gravadores; cronômetro formata minutos', async () => {
  const { control, calls } = fixture(); await control.press('chat'); await control.press('chat'); await control.cancel();
  assert.equal(calls.record, 1);
  assert.equal(formatRecordingTime(0), '0:00'); assert.equal(formatRecordingTime(65000), '1:05');
});
