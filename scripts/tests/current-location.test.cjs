const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../../src/services/currentLocation.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
function fixture(overrides = {}) {
  const calls = { fresh: 0, cached: 0 }; let timeout;
  const position = { coords: { latitude: 0, longitude: 0 }, timestamp: Date.now() };
  const location = { Accuracy: { Balanced: 3 }, requestForegroundPermissionsAsync: async () => ({ granted: true }),
    getLastKnownPositionAsync: async (options) => { calls.cached++; assert.equal(options.maxAge, 120000); return position; },
    getCurrentPositionAsync: async () => { calls.fresh++; return position; }, ...overrides };
  const context = { exports: {}, require: () => location, setTimeout: (fn) => { timeout = fn; return 1; }, clearTimeout() {} };
  vm.runInNewContext(source, context);
  return { run: context.exports.currentLocation, calls, position, expire: () => timeout() };
}
test('posição recente é imediata e não dispara nova leitura de GPS', async () => {
  const f = fixture(); assert.equal(await f.run(), f.position); assert.equal(f.calls.fresh, 0);
});
test('sem cache ou sem suporte ao cache usa leitura atual', async () => {
  for (const getLastKnownPositionAsync of [async () => null, async () => { throw Error('unsupported'); }]) {
    const f = fixture({ getLastKnownPositionAsync }); assert.equal(await f.run(), f.position); assert.equal(f.calls.fresh, 1);
  }
});
test('permissão negada não consulta cache nem GPS', async () => {
  const f = fixture({ requestForegroundPermissionsAsync: async () => ({ granted: false }) });
  await assert.rejects(f.run(), /Permita/); assert.equal(f.calls.cached, 0); assert.equal(f.calls.fresh, 0);
});
test('GPS sem resposta tem prazo; resposta tardia não substitui o resultado', async () => {
  let resolve; const f = fixture({ getLastKnownPositionAsync: async () => null, getCurrentPositionAsync: () => new Promise(r => { resolve = r; }) });
  const pending = f.run(); await new Promise(setImmediate); f.expire();
  await assert.rejects(pending, /demorou/); resolve(f.position); await new Promise(setImmediate);
});
