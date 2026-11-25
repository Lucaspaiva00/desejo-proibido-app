const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function uploadService(platform, fail = false) {
  class NativeFile { constructor(uri) { this.uri = uri; } async bytes() { return new Uint8Array([1, 2]); } }
  class Multipart { constructor() { this.parts = []; } append(name, value, filename) { this.parts.push({ name, value, filename }); } }
  const fetch = async (url, options) => {
    if (!options) return { blob: async () => new Blob(['audio'], { type: 'audio/webm' }) };
    const part = options.body.parts.find((p) => p.name === 'file');
    if (platform !== 'web') assert.ok(typeof part.value.bytes === 'function');
    else assert.ok(part.value instanceof Blob);
    return { ok: !fail, status: fail ? 400 : 200, json: async () => fail ? { error: { message: 'Upload rejeitado' } } : { public_id: 'chat/audio', format: 'm4a', secure_url: 'https://example.com/photo.jpg' } };
  };
  const source = ts.transpileModule(fs.readFileSync(require('node:path').join(__dirname, '../../src/services/upload.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const context = { exports: {}, Blob, FormData: Multipart, fetch, console: { log() {} }, require(name) {
    if (name === 'react-native') return { Platform: { OS: platform } };
    if (name === 'expo-file-system') return { File: NativeFile };
    if (name === 'expo/fetch') return { fetch };
    throw Error(name);
  } };
  vm.runInNewContext(source, context);
  return context.exports;
}
for (const platform of ['android', 'ios', 'web']) {
  test(`upload de áudio e foto em ${platform}`, async () => {
    const service = uploadService(platform);
    assert.equal(await service.uploadAudioCloudinary('file:///audio.m4a'), 'chat/audio.m4a');
    assert.equal((await service.uploadFotoCloudinary('file:///photo.jpg')).secure_url, 'https://example.com/photo.jpg');
  });
}
test('rejeição de upload não é tratada como envio concluído', async () => {
  const service = uploadService('android', true);
  await assert.rejects(service.uploadAudioCloudinary('file:///audio.m4a'), /Upload rejeitado/);
  await assert.rejects(service.uploadFotoCloudinary('file:///photo.jpg'), /Upload rejeitado/);
});
