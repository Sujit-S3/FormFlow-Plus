const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app');
let server, url;
before(async () => {
  server = await new Promise(resolve => {const s = app.listen(0, '127.0.0.1', () => resolve(s));});
  url = 'http://127.0.0.1:' + server.address().port;
});
after(() => new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve())));
const post = (path, data) => fetch(url + path, {method:'POST', body:new URLSearchParams(data)});
test('home, CSS, valid greeting', async () => {
  assert.equal((await fetch(url)).status, 200);
  assert.equal((await fetch(url+'/styles.css')).status, 200);
  const r = await post('/greet', {name:'Ada Example'});
  assert.equal(r.status, 200); assert.match(await r.text(), /Ada Example/);
});
test('missing, repeated, invalid, oversized or unparsed name is rejected', async () => {
  for (const data of [{},{name:'1234'},{name:'a'.repeat(51)},[['name','Ada'],['name','Bob']]]) {
    assert.equal((await post('/greet',data)).status,400);
  }
  assert.equal((await fetch(url+'/greet',{method:'POST',body:'name=Ada'})).status,400);
});
test('untrusted text rendered escaped', async () => {
  const r=await post('/greet',{name:'<script>alert(1)</script>'});
  assert.equal(r.status,200); assert.doesNotMatch(await r.text(), /<script>alert\(1\)<\/script>/);
});
test('contact rejects invalid or unparsed body, retains valid submission', async () => {
  assert.equal((await fetch(url+'/contact')).status,200);
  assert.equal((await post('/contact', {name:'Ada',email:'bad',message:'short'})).status,400);
  assert.equal((await fetch(url+'/contact',{method:'POST',body:'x'})).status,400);
  const r=await post('/contact',{name:'Ada Example',email:'ADA@EXAMPLE.COM',message:'Fictional test message'});
  assert.equal(r.status,200);
  const body=await r.text(); assert.match(body,/ada@example.com/); assert.match(body,/Fictional test message/);
});
