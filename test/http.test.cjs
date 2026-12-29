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

test('only educational root is indexable and sitemap is canonical', async () => {
  const home = await fetch(url);
  assert.equal(home.headers.get('x-robots-tag'), null);
  const html = await home.text();
  assert.match(html, /Express Form Coursework/);
  assert.ok(html.includes('<meta name="google-site-verification" content="SkQyAnEL6P8kU1DHpB4HxP-iAQvbvjJ3ussZPil-4OI" />'));
  assert.ok(html.includes('<link rel="canonical" href="https://formflow-plus.onrender.com/">'));
  assert.ok(html.includes('href="https://surya-sujit-portfolio.vercel.app/">Sanapala Surya Sujit</a>'));
  const robots = await fetch(url+'/robots.txt');
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get('content-type'), /text\/plain/);
  assert.ok((await robots.text()).includes('Sitemap: https://formflow-plus.onrender.com/sitemap.xml'));
  const sitemap = await fetch(url+'/sitemap.xml');
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get('content-type'), /application\/xml/);
  const xml = await sitemap.text();
  assert.ok(xml.includes('<loc>https://formflow-plus.onrender.com/</loc>'));
  assert.equal((xml.match(/<loc>/g)||[]).length, 1);
  const variant = await fetch(url+'/?test=1');
  assert.match(variant.headers.get('x-robots-tag'), /noindex/);
  assert.doesNotMatch(await variant.text(), /google-site-verification/);
  for (const data of [{name:'Fictional Example'}, {name:''}]) {
    const response = await post('/greet',data);
    assert.match(response.headers.get('x-robots-tag'), /noindex/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.doesNotMatch(await response.text(), /google-site-verification/);
  }
});

test('contact and submission responses are excluded from indexing', async () => {
  assert.match((await fetch(url+'/contact')).headers.get('x-robots-tag'), /noindex/);
  for (const data of [{name:'Fictional Example', email:'test@example.com', message:'Fictional test message'}, {}]) {
    const response = await post('/contact',data);
    assert.match(response.headers.get('x-robots-tag'), /noindex/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
});
