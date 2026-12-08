const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const ctx={exports:{},URL,Error};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/services/checkout.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,ctx);
const {checkoutUrl,checkoutErrorMessage}=ctx.exports;
test('checkout exige link HTTPS válido antes de abrir navegador',()=>{
 assert.equal(checkoutUrl({initPoint:'https://www.mercadopago.com.br/checkout'}),'https://www.mercadopago.com.br/checkout');
 for(const data of [{},{initPoint:'javascript:alert(1)'},{initPoint:'http://example.com'}])assert.throws(()=>checkoutUrl(data));
});
test('falhas de configuração, sessão e rede explicam como continuar sem expor credenciais',()=>{
 assert.match(checkoutErrorMessage({response:{status:503,data:{error:'secret-token'}}}),/configuração/);
 assert.doesNotMatch(checkoutErrorMessage({response:{status:503,data:{error:'secret-token'}}}),/secret-token/);
 assert.match(checkoutErrorMessage({response:{status:401}}),/sessão expirou/);
 assert.match(checkoutErrorMessage({code:'ERR_NETWORK'}),/conexão/);
});
