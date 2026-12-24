const {JSDOM}=require('jsdom');
const fs=require('fs'), assert=require('node:assert/strict'),path=require('path');
const root=process.argv[2]||__dirname,read=f=>fs.readFileSync(path.join(root,f),'utf8');
for(const variant of ['index.html','public/site/index.html']){
 const dom=new JSDOM(read(variant),{url:variant==='index.html'?'https://example.github.io/TECNOSAUDE2/':'https://preview.vercel.app/',runScripts:'outside-only'});
 const w=dom.window,d=w.document,$=q=>d.querySelector(q);
 const ids=[...d.querySelectorAll('[id]')].map(x=>x.id);assert.equal(new Set(ids).size,ids.length);
 for(const a of d.querySelectorAll('a[href^="#"]'))assert.ok(d.getElementById(a.getAttribute('href').slice(1)));
 for(const a of d.querySelectorAll('script[src],link[href]')){let s=a.getAttribute('src')||a.getAttribute('href');assert.ok(fs.existsSync(path.join(root,s.startsWith('/')?'public'+s:s)),s);}
 w.eval(read('public/site/config.js'));let outbound=null;w.open=(url,target)=>{outbound={url,target};};w.eval(read('public/site/script.js'));
 assert.deepEqual([...d.querySelectorAll('.plan-price')].map(x=>x.textContent.replace(/\s/g,'')),['R$95/mês','R$95/mês','R$180/mês']);
 assert.equal($('[data-portal]').href,variant==='index.html'?'https://tecno-saude.vercel.app/ritmo':'https://preview.vercel.app/ritmo');
 $('.menu').click();assert.equal($('.menu').getAttribute('aria-expanded'),'true');$('#navigation a').click();assert.equal($('.menu').getAttribute('aria-expanded'),'false');
 $('#next').click();assert.equal($('#form-error').hidden,false);
 for(const [i,id] of ['treino','dieta','completo'].entries()){
   $('[data-plan="'+id+'"]').click();assert.equal($('[data-step="2"]').hidden,false);
   $('#name').value='';$('#next').click();assert.equal($('#form-error').hidden,false);
   $('#name').value='Cliente Teste';$('#interest').selectedIndex=1;$('#next').click();assert.equal($('[data-step="3"]').hidden,false);
   assert.ok($('#summary').textContent.includes(['Treino','Dieta','Treino + Dieta'][i]));
   $('#next').click();assert.equal($('#form-error').hidden,false);
   $('#back').click();assert.equal($('#name').value,'Cliente Teste');$('#next').click();$('#agreed').checked=true;$('#next').click();
   assert.ok(outbound);const u=new URL(outbound.url);assert.equal(u.host,'wa.me');assert.equal(u.pathname,'/5511966205035');assert.ok(u.searchParams.get('text').includes('Cliente Teste'));assert.ok(u.searchParams.get('text').includes(['95','95','180'][i]));assert.equal(outbound.target,'_self');
   assert.equal(w.localStorage.length,0);assert.equal(w.sessionStorage.length,0);outbound=null;
 }
 w.location.hash='#privacidade';w.dispatchEvent(new w.HashChangeEvent('hashchange'));assert.equal($('#privacidade').open,true);
 console.log('PASS',variant,'3 planos, validação, retorno, consentimento, mensagem WhatsApp, links, navegação e armazenamento vazio');
 dom.window.close();
}
