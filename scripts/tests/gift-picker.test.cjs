const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const React = require('react'), Renderer = require('react-test-renderer');
global.IS_REACT_ACT_ENVIRONMENT = true;
const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../../src/components/GiftPicker.tsx'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const context = { exports: {}, require(name) {
  if (name === 'react-native') return { ActivityIndicator: 'ActivityIndicator', Image: 'Image', Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text', View: 'View', StyleSheet: { create: (styles) => styles }, useWindowDimensions: () => ({ width: 393, height: 852 }) };
  if (name === 'expo-symbols') return { SymbolView: 'SymbolView' };
  return require(name);
} }; vm.runInNewContext(source, context);
const { GiftPicker } = context.exports;
const gifts = [{ id: 'glass', nome: 'Taças', imagemUrl: 'https://example.invalid/glass.png', custoCreditos: 25 }, { id: 'rose', nome: 'Rosas', custoCreditos: 10 }];
function button(root, label) { return root.findAllByType('Pressable').find((node) => node.props.accessibilityLabel === label); }
const text = (root) => root.findAllByType('Text').map((node) => node.children.filter((v) => typeof v === 'string').join('')).join(' ');
async function render(props = {}) {
  const defaults = { gifts, balance: 50, enabled: true, busy: false, loading: false, onClose() {}, onRetry() {}, onSend: async () => {} };
  let view; await Renderer.act(async () => { view = Renderer.create(React.createElement(GiftPicker, { ...defaults, ...props })); });
  return { view, props: { ...defaults, ...props } };
}
test('selecionar destaca o presente sem enviar; somente o botão confirma uma vez', async (t) => {
  let resolve; const pending = new Promise((r) => { resolve = r; }); const sent = [];
  const { view } = await render({ onSend: async (id) => { sent.push(id); await pending; } });
  t.after(async () => { await Renderer.act(async () => view.unmount()); });
  assert.equal(button(view.root, 'Enviar presente selecionado').props.disabled, true);
  await Renderer.act(async () => button(view.root, 'Taças, 25 créditos').props.onPress());
  assert.equal(sent.length, 0); assert.equal(button(view.root, 'Taças, 25 créditos').props.accessibilityState.selected, true);
  let one, two;
  Renderer.act(() => { const send = button(view.root, 'Enviar presente selecionado'); one = send.props.onPress(); two = send.props.onPress(); });
  assert.deepEqual(sent, ['glass']);
  await Renderer.act(async () => { resolve(); await one; await two; });
});
test('saldo insuficiente impede o envio e saldo atualizado libera a confirmação', async (t) => {
  const sent = []; const { view, props } = await render({ balance: 5, onSend: async (id) => sent.push(id) });
  t.after(async () => { await Renderer.act(async () => view.unmount()); });
  await Renderer.act(async () => button(view.root, 'Rosas, 10 créditos').props.onPress());
  assert.equal(button(view.root, 'Enviar presente selecionado').props.disabled, true);
  assert.match(text(view.root), /Saldo insuficiente/);
  await Renderer.act(async () => button(view.root, 'Enviar presente selecionado').props.onPress()); assert.equal(sent.length, 0);
  await Renderer.act(async () => view.update(React.createElement(GiftPicker, { ...props, balance: 20 })));
  assert.equal(button(view.root, 'Enviar presente selecionado').props.disabled, false);
});
test('erro de envio fica no modal e permite nova tentativa', async (t) => {
  const { view } = await render({ onSend: async () => { throw Error('Falha de rede'); } });
  t.after(async () => { await Renderer.act(async () => view.unmount()); });
  await Renderer.act(async () => button(view.root, 'Rosas, 10 créditos').props.onPress());
  await Renderer.act(async () => button(view.root, 'Enviar presente selecionado').props.onPress());
  assert.match(text(view.root), /Falha de rede/); assert.equal(button(view.root, 'Enviar presente selecionado').props.disabled, false);
});
test('fechar usa X; durante envio a seleção e o fechamento ficam bloqueados', async (t) => {
  let closed = 0; const { view, props } = await render({ onClose: () => closed++ });
  t.after(async () => { await Renderer.act(async () => view.unmount()); });
  await Renderer.act(async () => button(view.root, 'Fechar presentes').props.onPress()); assert.equal(closed, 1);
  await Renderer.act(async () => view.update(React.createElement(GiftPicker, { ...props, busy: true })));
  assert.equal(button(view.root, 'Fechar presentes').props.disabled, true);
  assert.equal(button(view.root, 'Rosas, 10 créditos').props.disabled, true);
});
test('falha ao carregar oferece tentativa novamente sem habilitar envio', async (t) => {
  let retries = 0; const { view } = await render({ gifts: [], loadError: 'Falha ao carregar', onRetry: () => retries++ });
  t.after(async () => { await Renderer.act(async () => view.unmount()); });
  const retry = view.root.findAllByType('Pressable').find((node) => node.findAllByType('Text').some((text) => text.children.includes('Tentar novamente')));
  await Renderer.act(async () => retry.props.onPress()); assert.equal(retries, 1);
  assert.equal(button(view.root, 'Enviar presente selecionado').props.disabled, true);
});
