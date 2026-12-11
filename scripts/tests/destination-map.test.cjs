const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../../src/components/location/mapDocument.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const mod = { exports: {} }; vm.runInNewContext(code, mod);
const { mapDocument, mapState } = mod.exports;
function fixture() {
  const calls = { views: 0, pans: [], removed: 0, circles: [], posts: [], resize: 0 };
  const handlers = {}, messages = {}, status = { textContent: '' };
  const map = { setView() { calls.views++; return this; }, panTo: point => calls.pans.push(point), invalidateSize: () => calls.resize++, removeLayer: () => calls.removed++, on: (type, fn) => { handlers[type] = fn; } };
  const tiles = { addTo() { return this; }, on(type, fn) { handlers[type] = fn; } };
  const L = { map: () => map, tileLayer: () => tiles, circleMarker: () => ({ addTo: () => ({}) }), circle: (point, options) => { calls.circles.push(options.radius); return { addTo: () => ({}) }; } };
  const parent = { postMessage: data => calls.posts.push(JSON.parse(data)) };
  const window = { L, parent, addEventListener: (type, fn) => { messages[type] = fn; } };
  const document = { getElementById: () => status, addEventListener() {} };
  const html = mapDocument(1, 2, 50, true);
  const script = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
  vm.runInNewContext(script, { window, document, L, setTimeout: fn => fn() });
  return { calls, handlers, status, update: p => messages.message({ source: parent, data: JSON.stringify(p) }) };
}
test('trocar raio ou selecionar no mapa não recria a câmera nem reinicia zoom', () => {
  const f = fixture(); f.update(mapState(1, 2, 100));
  assert.equal(f.calls.views, 1); assert.equal(f.calls.circles.at(-1), 100000); assert.equal(f.calls.pans.length, 0);
  f.handlers.click({ latlng: { lat: 3, lng: 4 } }); f.update(mapState(3, 4, 100));
  assert.equal(f.calls.views, 1); assert.equal(f.calls.pans.length, 0); assert.equal(f.calls.posts.at(-1).type, 'destination');
});
test('seleção externa move o centro sem alterar zoom; entrada inválida é ignorada', () => {
  const f = fixture(); f.update(mapState(5, 6, 10)); assert.equal(f.calls.pans.length, 1);
  f.update({ type: 'update-destination', selected: true, latitude: 999, longitude: 6, raioKm: 10 });
  assert.equal(f.calls.pans.length, 1); assert.equal(f.calls.views, 1);
});
test('falha dos tiles é explícita e coordenadas ausentes não inventam destino', () => {
  const f = fixture(); f.handlers.tileerror(); assert.match(f.status.textContent, /Não foi possível carregar/);
  assert.equal(mapState().selected, false); assert.equal(mapState(0, 0).selected, true);
});
test('WebView mantém documento e sincroniza seleção mais recente quando mapa fica pronto', async (t) => {
  const React = require('react'), Renderer = require('react-test-renderer');
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const posts = [];
  const WebView = React.forwardRef((props, ref) => {
    React.useImperativeHandle(ref, () => ({ postMessage: data => posts.push(JSON.parse(data)) }), []);
    return React.createElement('WebView', props);
  });
  const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../../src/components/location/DestinationMap.tsx'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const ctx = { exports: {}, require: name => name === 'react-native' ? { View: 'View' } : name === 'react-native-webview' ? { WebView } : name === './mapDocument' ? mod.exports : require(name) };
  vm.runInNewContext(source, ctx);
  const Component = ctx.exports.default; let view; let chosen;
  const onSelect = (...point) => { chosen = point; };
  await Renderer.act(async () => { view = Renderer.create(React.createElement(Component, { latitude: 1, longitude: 2, raioKm: 50, onSelect })); });
  t.after(async () => { await Renderer.act(async () => view.unmount()); });
  const initialSource = view.root.findByType('WebView').props.source;
  await Renderer.act(async () => view.update(React.createElement(Component, { latitude: 3, longitude: 4, raioKm: 100, onSelect })));
  const webview = view.root.findByType('WebView'); assert.equal(webview.props.source, initialSource);
  webview.props.onMessage({ nativeEvent: { data: JSON.stringify({ type: 'map-ready' }) } });
  assert.equal(posts.at(-1).latitude, 3); assert.equal(posts.at(-1).raioKm, 100);
  webview.props.onMessage({ nativeEvent: { data: JSON.stringify({ type: 'destination', latitude: 5, longitude: 6 }) } });
  assert.deepEqual(chosen, [5, 6]);
});

test('foco explícito recentraliza mesmo quando coordenadas não mudam', () => {
  const f = fixture();
  f.update({ ...mapState(1, 2, 50), focusKey: 1 });
  assert.equal(f.calls.pans.length, 1);
  f.update({ ...mapState(1, 2, 50), focusKey: 1 });
  assert.equal(f.calls.pans.length, 1);
  f.update({ ...mapState(1, 2, 50), focusKey: 2 });
  assert.equal(f.calls.pans.length, 2);
  assert.equal(f.calls.views, 1);
});
