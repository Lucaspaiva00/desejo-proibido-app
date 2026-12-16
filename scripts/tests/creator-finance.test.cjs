const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const React = require('react'), Renderer = require('react-test-renderer');
global.IS_REACT_ACT_ENVIRONMENT = true;
const source=ts.transpileModule(fs.readFileSync(path.join(__dirname,'../../src/app/criadora.tsx'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
function screenFixture(statusError){
 let finance={carteira:{disponivel:60,bloqueado:0,disponivelCentavos:120,bloqueadoCentavos:0},ganhos:{valorCentavosEstimado:180,chat:{valorCentavos:120},lives:{valorCentavos:60}},configuracao:{creditoValorCentavos:2},resumo7Dias:[{dia:'qui',valorCentavos:180}]};
 const callbacks=new Map(); const routes=[];
 const status={creatorStatus:'APROVADA',podeTransmitir:true,carteira:{disponivel:60,bloqueado:0}};
 const context={exports:{},setInterval,clearInterval,require(name){
  if(name==='expo-router')return{router:{push:p=>routes.push(p)},useFocusEffect:callback=>React.useEffect(callback,[callback])};
  if(name==='expo-symbols')return{SymbolView:'SymbolView'};
  if(name==='expo-status-bar')return{StatusBar:'StatusBar'};
  if(name==='react-native')return{ActivityIndicator:'ActivityIndicator',Pressable:'Pressable',ScrollView:'ScrollView',Text:'Text',TextInput:'TextInput',View:'View',StyleSheet:{create:x=>x},Alert:{alert(){}},AppState:{currentState:'active',addEventListener:()=>({remove(){}})}};
  if(name.includes('dp-bottom-nav'))return{DPBottomNav:'DPBottomNav'};
  if(name.includes('dp-luxury'))return{AppHeader:'AppHeader',GoldButton:'GoldButton',LuxuryScreen:'LuxuryScreen',DP_SERIF:'Georgia'};
  if(name.includes('dp-theme'))return{DP:{colors:{gold:'#fff',primary:'#f00'}}};
  if(name.includes('services/criadora'))return{statusCriadora:async()=>{if(statusError)throw statusError;return status;},financeiroCriadora:async()=>finance};
  if(name.includes('services/http'))return{apiErrorMessage:e=>String(e)};
  if(name.includes('liveSocket'))return{getRealtimeSocket:async()=>({on:(event,cb)=>callbacks.set(event,cb),off:event=>callbacks.delete(event)})};
  return require(name);
 }};
 vm.runInNewContext(source,context);
 return{Screen:context.exports.default,setFinance:value=>finance=value,callbacks,routes};
}
const texts=root=>root.findAllByType('Text').map(node=>node.children.filter(c=>typeof c==='string').join('')).join(' ');
test('Área da Criadora mostra chat, lives e cotação sem descontar 40% novamente',async t=>{
 const f=screenFixture();let view;await Renderer.act(async()=>{view=Renderer.create(React.createElement(f.Screen));await new Promise(setImmediate)});
 t.after(async()=>Renderer.act(async()=>view.unmount()));
 const content=texts(view.root).replace(/\s/g,'');assert.ok(content.includes('Presentesnochat'));assert.ok(content.includes('Ganhosemlives'));assert.ok(content.includes('R$1,20'));assert.ok(content.includes('R$0,60'));assert.ok(content.includes('R$1,80'));assert.ok(content.includes('60%'));assert.ok(!content.includes('Vendadeconteúdo'));
});
test('evento de carteira atualiza saldo zerado sem recuperar valor antigo do status',async t=>{
 const f=screenFixture();let view;await Renderer.act(async()=>{view=Renderer.create(React.createElement(f.Screen));await new Promise(setImmediate)});
 t.after(async()=>Renderer.act(async()=>view.unmount()));
 f.setFinance({carteira:{disponivel:0,bloqueado:60,disponivelCentavos:0,bloqueadoCentavos:120},ganhos:{valorCentavosEstimado:120,chat:{valorCentavos:120},lives:{valorCentavos:0}},configuracao:{creditoValorCentavos:2},resumo7Dias:[]});
 await Renderer.act(async()=>{f.callbacks.get('wallet:update')();await new Promise(setImmediate)});
 const label=view.root.findAllByType('Text').find(node=>node.children.includes('Saldo disponível'));
 const card=label.parent.parent;assert.ok(texts(card).replace(/\s/g,'').includes('R$0,00'));
});

test('perfil não elegível mostra restrição de acesso, sem sugerir erro ou repetir tentativa',async t=>{
 const f=screenFixture({response:{status:403,data:{code:'PERFIL_NAO_ELEGIVEL_PARA_CRIADORA'}}});let view;
 await Renderer.act(async()=>{view=Renderer.create(React.createElement(f.Screen));await new Promise(setImmediate)});
 t.after(async()=>Renderer.act(async()=>view.unmount()));
 assert.match(texts(view.root),/Área exclusiva para criadoras/);
 const button=view.root.findByType('GoldButton');assert.equal(button.props.title,'Ver lives');button.props.onPress();assert.deepEqual(f.routes,['/lives']);
});
test('falha de servidor continua oferecendo nova tentativa',async t=>{
 const f=screenFixture({response:{status:500,data:{erro:'Falha temporária'}}});let view;
 await Renderer.act(async()=>{view=Renderer.create(React.createElement(f.Screen));await new Promise(setImmediate)});
 t.after(async()=>Renderer.act(async()=>view.unmount()));
 assert.match(texts(view.root),/Área da Criadora indisponível/);assert.equal(view.root.findByType('GoldButton').props.title,'Tentar novamente');
});
