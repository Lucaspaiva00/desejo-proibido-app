const {test}=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const React=require('react'),Renderer=require('react-test-renderer');global.IS_REACT_ACT_ENVIRONMENT=true;
function transpile(file){return ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;}
test('destino digitado é resolvido ao salvar; GPS e mapa alternam sem desmontar',async()=>{
 const preferences={exports:{}};vm.runInNewContext(transpile('src/services/searchPreferences.ts'),preferences);
 const native=Object.fromEntries(['ActivityIndicator','ImageBackground','Modal','Pressable','ScrollView','Text','TextInput','View'].map(k=>[k,k]));native.StyleSheet={create:x=>x,absoluteFill:{}};native.Platform={OS:'android'};native.Alert={alert(){}};
 let params={preferencias:'1'},lookupResult=[{destino:'Zurique, Suíça',latitude:47.37,longitude:8.54}];
 const saves=[],queries=[];
 const api={get:async(path,options)=>{
   if(path==='/busca/destinos'){queries.push(options.params.q);return {data:{data:lookupResult}};}
   if(path==='/usuarios/me')return {data:{id:'me'}};
   if(path==='/perfil/me')return {data:{genero:'MASCULINO'}};
   return {data:{}};
 },put:async(path,data)=>{saves.push(data);return {data};}};
 const ctx={exports:{},setTimeout,clearTimeout,console,require:name=>{
   if(name==='react-native')return native;
   if(name==='expo-router')return {router:{setParams:p=>Object.assign(params,p)},useLocalSearchParams:()=>params,useNavigation:()=>({})};
   if(name==='expo-symbols')return {SymbolView:'SymbolView'};
   if(name==='expo-status-bar')return {StatusBar:'StatusBar'};
   if(name==='@react-native-async-storage/async-storage')return {getItem:async()=>null,setItem:async()=>{},removeItem:async()=>{}};
   if(name.endsWith('/currentLocation'))return {currentLocation:async()=>({coords:{latitude:-12.9,longitude:-38.5}})};
   if(name.endsWith('/DestinationMap'))return {default:'DestinationMap',__esModule:true};
   if(name.endsWith('/searchPreferences'))return preferences.exports;
   if(name.endsWith('/dp-bottom-nav'))return {DPBottomNav:'DPBottomNav'};
   if(name.endsWith('/dp-luxury'))return {AppHeader:'AppHeader',LockHeart:'LockHeart',LuxuryScreen:'LuxuryScreen'};
   if(name.endsWith('/dp-theme'))return {DP:{colors:{gold:'gold'}}};
   if(name.endsWith('/api'))return {api};
   if(name.endsWith('/feed'))return {buscarFeed:async()=>[]};
   if(name.endsWith('/auth'))return {obterToken:async()=>'test'};
   if(name.endsWith('/liveSocket'))return {};
   return require(name);
 }};vm.runInNewContext(transpile('src/app/feed.tsx'),ctx);let view;
 await Renderer.act(async()=>{view=Renderer.create(React.createElement(ctx.exports.default));});
 const press=async text=>{const node=view.root.findAllByType('Pressable').find(n=>n.findAllByType('Text').some(t=>t.children.includes(text)));assert.ok(node,text);await Renderer.act(async()=>node.props.onPress());};
 const input=()=>view.root.findAllByType('TextInput').find(n=>n.props.accessibilityLabel==='Cidade e país do destino');
 const map=()=>view.root.findByType('DestinationMap');
 const initialMap=map();
 await press('Escolher no mapa');await press('Minha localização');
 assert.equal(map().props.latitude,-12.9);assert.equal(map(),initialMap);
 const selected = label=>view.root.findAllByType('Pressable').find(n=>n.findAllByType('Text').some(t=>t.children.includes(label))).props.accessibilityState.selected;
 assert.equal(selected('Minha localização'),true);
 await press('Escolher no mapa');assert.equal(selected('Ocultar mapa'),true);
 assert.equal(selected('Minha localização'),false);
 await press('Ocultar mapa');await press('Escolher no mapa');assert.equal(map(),initialMap);
 await Renderer.act(async()=>input().props.onChangeText('Zurique'));
 await press('Salvar filtros');assert.equal(queries.at(-1),'Zurique');assert.equal(saves[0].latitude,47.37);assert.equal(saves[0].destino,'Zurique, Suíça');
 // Reopen through the public screen action, then reject an ambiguous destination.
 await press('Ajustar filtros');
 lookupResult=[{destino:'São Paulo, Brasil',latitude:-23.5,longitude:-46.6},{destino:'Sao Paulo, outro lugar',latitude:1,longitude:2}];
 await Renderer.act(async()=>input().props.onChangeText('Sao Paulo'));await press('Salvar filtros');
 assert.equal(saves.length,1);assert.ok(view.root.findAllByType('Text').some(n=>n.children.some(c=>typeof c==='string'&&c.includes('Escolha o destino correto'))));
 await Renderer.act(async()=>view.unmount());
});
