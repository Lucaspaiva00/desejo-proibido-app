const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../../src/services/searchPreferences.ts'), 'utf8');
const exportsObj = {};
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:exportsObj});
const { recentDestinations, selectDestination } = exportsObj;
test('selecionar destino substitui cidade/estado e preserva idade e gênero',()=>{
  const selected=selectDestination({cidade:'Pedreira',estado:'SP',local:'cidade',idadeMin:30,genero:'FEMININO',raioKm:100},{destino:'Paris',latitude:48.9,longitude:2.3});
  assert.equal(selected.cidade,'');assert.equal(selected.estado,'');assert.equal(selected.local,'qualquer');assert.equal(selected.raioKm,100);assert.equal(selected.genero,'FEMININO');assert.equal(selected.idadeMin,30);
});
test('destinos recentes: reordena sem duplicar, mantém último raio e limita a cinco',()=>{
  let recent=[];for(let i=0;i<8;i++)recent=recentDestinations(recent,{destino:'Cidade '+i,latitude:i,longitude:i,raioKm:50});
  assert.equal(recent.length,5);assert.equal(recent[0].latitude,7);
  recent=recentDestinations(recent,{destino:'Cidade 5',latitude:5,longitude:5,raioKm:100});
  assert.equal(recent.length,5);assert.equal(recent[0].raioKm,100);assert.equal(recent.filter(p=>p.latitude===5).length,1);
});
