const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const ctx={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/services/credit-transfer.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,ctx);
const {validCreditAmount,transferContacts}=ctx.exports;
test('envio exige inteiro positivo disponível e rejeita expoentes, decimais e excesso',()=>{
 for(const v of ['0','-1','1.5','1e2',' 5','9007199254740992','101'])assert.equal(validCreditAmount(v,100),false,v);
 assert.equal(validCreditAmount('100',100),true);assert.equal(validCreditAmount('1',0),false);
});
test('contatos de conversas, matches e curtidos são deduplicados pelo destinatário',()=>{
 const rows=[{outroUsuarioId:'b',outro:{perfil:{nome:'Bia'}}},{outro:{id:'a',perfil:{nome:'Ana'}}},{outro:{id:'b',perfil:{nome:'Bia'}}},{id:'conversa-sem-outro'}];
 const contacts=transferContacts(rows);assert.equal(contacts.length,2);assert.equal(contacts[0].id,'a');assert.equal(contacts[1].id,'b');
});
