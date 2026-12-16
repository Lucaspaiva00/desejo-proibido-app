const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../../src/services/privateCall.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const ctx = { exports: {} }; vm.runInNewContext(source, ctx);
const { chatMessageText, isPrivateCallMessage } = ctx.exports;
test('registros antigos e novos de vídeo exibem chamada privada sem migrar histórico', () => {
  for (const message of [
    { tipo: 'SISTEMA', texto: '📹 Iniciou uma ligação de vídeo' },
    { tipo: 'SISTEMA', texto: 'Chamada privada iniciada', metaJson: { evento: 'CHAMADA_PRIVADA_INICIADA' } },
  ]) { assert.equal(isPrivateCallMessage(message), true); assert.equal(chatMessageText(message), 'Chamada privada iniciada'); }
});
test('texto do usuário, tradução e outros avisos não são renomeados', () => {
  assert.equal(chatMessageText({ tipo: 'TEXTO', texto: '📹 Iniciou uma ligação de vídeo' }), '📹 Iniciou uma ligação de vídeo');
  assert.equal(chatMessageText({ tipo: 'TEXTO', texto: 'Live', textoExibido: 'Live traduzida' }), 'Live traduzida');
  assert.equal(chatMessageText({ tipo: 'SISTEMA', texto: 'Chat liberado com créditos.' }), 'Chat liberado com créditos.');
});
test('aviso apagado permanece apagado mesmo com metadados da chamada', () => {
  const message = { tipo: 'SISTEMA', foiApagada: true, texto: 'Mensagem apagada', metaJson: { evento: 'CHAMADA_PRIVADA_INICIADA' } };
  assert.equal(isPrivateCallMessage(message), false); assert.equal(chatMessageText(message), 'Mensagem apagada');
});
