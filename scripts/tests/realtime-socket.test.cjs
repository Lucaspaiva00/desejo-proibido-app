const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
test('socket é compartilhado por sessão e troca de conta desconecta identidade anterior', async () => {
  let token = 'account-a'; const sockets = [];
  const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../../src/services/liveSocket.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const context = { exports: {}, process: { env: {} }, require(name) {
    if (name === '../storage/auth') return { obterToken: async () => token };
    if (name === 'socket.io-client') return { io: (url, options) => { const socket = { token: options.auth.token, closed: false, disconnect() { this.closed = true; } }; sockets.push(socket); return socket; } };
    throw Error(name);
  } }; vm.runInNewContext(source, context);
  const service = context.exports;
  const [first, same] = await Promise.all([service.getRealtimeSocket(), service.getRealtimeSocket()]);
  assert.equal(first, same); assert.equal(sockets.length, 1);
  token = 'account-b';
  const [second, secondSame] = await Promise.all([service.getRealtimeSocket(), service.getRealtimeSocket()]);
  assert.equal(second, secondSame); assert.equal(sockets.length, 2); assert.equal(first.closed, true); assert.equal(second.token, 'account-b');
  token = null; await assert.rejects(service.getRealtimeSocket(), /Sessão expirada/); assert.equal(second.closed, true);
});
