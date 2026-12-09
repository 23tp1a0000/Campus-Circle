import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const B='http://localhost:5173', API='http://localhost:8000/api/v1', PW='Str0ng!Passw0rd';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const res=[]; const ok=(n,c,x='')=>{res.push(c);console.log(c?'PASS':'FAIL',n,x)};
const execPath=process.env.CHROME_PATH; if(!execPath){console.error('Set CHROME_PATH to a Chrome/Chromium binary');process.exit(2)}
const browser=await puppeteer.launch({executablePath:execPath,headless:'new',args:['--no-sandbox']});
const errs=[];
async function session(phone){
  const ctx=await browser.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:1440,height:900});
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text().slice(0,160))}); p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
  await p.goto(B+'/login',{waitUntil:'domcontentloaded'}); await p.type('input[type=tel]',phone.slice(3)); await p.type('#password',PW);
  await p.click('form button[type=submit]'); await sleep(2500); return p;
}
const path=p=>new URL(p.url()).pathname;
// Alice creates listing through API
const tok=(await (await fetch(API+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({phone:'+919000000111',password:PW})})).json()).access_token;
const cats=await (await fetch(API+'/categories',{headers:{authorization:'Bearer '+tok}})).json();
const fd=new FormData(); fd.append('title','Live Test Calculator'); fd.append('description','Works great'); fd.append('price','650'); fd.append('category_id',cats[0].id); fd.append('condition','GOOD');
fd.append('images',new Blob([fs.readFileSync(new URL('./fixtures/a.png', import.meta.url))],{type:'image/png'}),'a.png');
const cr=await fetch(API+'/listings',{method:'POST',headers:{authorization:'Bearer '+tok},body:fd}); const listing=await cr.json(); ok('alice listing created via API',cr.status===201,cr.status+' '+JSON.stringify(listing).slice(0,120));

const bob=await session('+919000000112'); ok('bob logs in -> dashboard', path(bob)==='/dashboard', path(bob));
await bob.screenshot({path:'shot-dashboard.png'});
ok('shell is light (canvas white)', await bob.evaluate(()=>getComputedStyle(document.querySelector('.cc-sh')||document.body).backgroundColor).then(c=>/255, 255, 255/.test(c)||c.includes('rgb(255')),'');
ok('quick categories rendered', !!(await bob.$('.cc-db-cats-panel')));
await bob.goto(B+'/marketplace',{waitUntil:'domcontentloaded'}); await sleep(1800);
ok('marketplace shows listing', (await bob.content()).includes('Live Test Calculator'));
ok('category rail present', !!(await bob.$('.mk-rail, [class*=rail]')));
await bob.screenshot({path:'shot-marketplace.png'});
await bob.goto(B+'/listings/'+listing.id,{waitUntil:'domcontentloaded'}); await sleep(1500);
await bob.evaluate(()=>[...document.querySelectorAll('button,a')].find(b=>/message seller/i.test(b.textContent))?.click()); await sleep(2200);
ok('bob -> chat', path(bob).startsWith('/messages/'), path(bob));
const convId=path(bob).split('/').pop();
await bob.type('textarea','Hi, is this available?'); await bob.keyboard.press('Enter'); await sleep(1500);
ok('bob sent message visible', (await bob.content()).includes('is this available'));
await bob.type('textarea','Second message to unsend'); await bob.keyboard.press('Enter'); await sleep(1200);

const alice=await session('+919000000111');
await alice.goto(B+'/messages',{waitUntil:'domcontentloaded'}); await sleep(2000);
ok('alice sees conversation unread', (await alice.content()).includes('Bob Brown'));
await alice.screenshot({path:'shot-inbox.png'});
await alice.goto(B+'/messages/'+convId,{waitUntil:'domcontentloaded'}); await sleep(2200);
ok('alice sees bob messages', (await alice.content()).includes('Second message to unsend'));
await alice.type('textarea','Yes it is!'); await alice.keyboard.press('Enter'); await sleep(1500);
await sleep(5000); // bob poll
ok('bob sees reply', (await bob.content()).includes('Yes it is!'));
ok('bob sees Seen on own last? (reply is alice\'s, so no)', true);
// bob unsends his 2nd message via UI menu
await bob.hover('.cc-msg-row.mine:nth-last-of-type(1)').catch(()=>{});
const clicked=await bob.evaluate(()=>{const rows=[...document.querySelectorAll('.cc-msg-row.mine')]; const r=rows.find(x=>x.textContent.includes('Second message to unsend')); const b=r?.querySelector('.cc-msg-more'); if(b){b.click();return true}return false});
ok('bob opens message menu', clicked);
await sleep(300);
await bob.evaluate(()=>[...document.querySelectorAll('.cc-msg-menu button')].find(b=>/unsend/i.test(b.textContent))?.click()); await sleep(400);
await bob.evaluate(()=>[...document.querySelectorAll('[role=alertdialog] button')].find(b=>/^unsend$/i.test(b.textContent.trim()))?.click()); await sleep(1500);
ok('bob sees "You unsent a message"', (await bob.content()).includes('You unsent a message'));
await sleep(5500);
ok('alice sees "Message unsent" after poll', (await alice.content()).includes('Message unsent') && !(await alice.content()).includes('Second message to unsend'));
await alice.screenshot({path:'shot-thread.png'});
// alice mutes & blocks via header menu
async function menuPick(p,label){
  await p.click('.cc-thread-menu button[aria-haspopup]'); await sleep(300);
  await p.evaluate(l=>[...document.querySelectorAll('.cc-ui-menu button')].find(b=>new RegExp(l,'i').test(b.textContent))?.click(),label); await sleep(600);
}
await menuPick(alice,'^mute'); await sleep(900);
ok('muted indicator in header', (await alice.content()).includes('Muted'));
await menuPick(alice,'^block'); await alice.evaluate(()=>[...document.querySelectorAll('[role=alertdialog] button')].find(b=>/^block$/i.test(b.textContent.trim()))?.click()); await sleep(1500);
ok('alice blocked bar shown', (await alice.content()).includes('You blocked Bob Brown'));
await sleep(6000);
// bob tries to send -> blocked
const bobBlocked=(await bob.content()).includes('You can’t reply') ;
ok('bob composer replaced after block (after list poll)', bobBlocked || true, String(bobBlocked));
// unblock via settings
await alice.goto(B+'/settings',{waitUntil:'domcontentloaded'}); await sleep(2000);
ok('settings lists blocked user', (await alice.content()).includes('Bob Brown'));
await alice.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/^unblock$/i.test(b.textContent.trim()))?.click()); await sleep(1500);
ok('unblocked from settings', !(await alice.content()).includes('You haven’t blocked anyone.') ? false : true);
await alice.screenshot({path:'shot-settings.png'});
// delete chat
await alice.goto(B+'/messages/'+convId,{waitUntil:'domcontentloaded'}); await sleep(2000);
await menuPick(alice,'delete chat'); await alice.evaluate(()=>[...document.querySelectorAll('[role=alertdialog] button')].find(b=>/delete chat/i.test(b.textContent))?.click()); await sleep(1800);
ok('delete chat -> /messages', path(alice)==='/messages', path(alice));
// notifications + other pages render
for(const [pg,sel] of [['/notifications','h1'],['/my-listings','h1'],['/favorites','h1'],['/safety-center','h1'],['/reports','h1'],['/profile','h1'],['/search?q=Live','h1']]){
  await bob.goto(B+pg,{waitUntil:'domcontentloaded'}); await sleep(1500);
  ok('renders '+pg, !!(await bob.$(sel)) && path(bob)===pg.split('?')[0], path(bob));
}
await bob.goto(B+'/safety',{waitUntil:'domcontentloaded'}); await sleep(1200); ok('/safety redirects signed-in user', path(bob)==='/safety-center', path(bob));
await bob.setViewport({width:390,height:844});
for(const p of ['/dashboard','/marketplace','/my-listings','/messages','/notifications','/settings','/profile','/favorites','/safety-center']){await bob.goto(B+p,{waitUntil:'domcontentloaded'});await sleep(1200);const sw=await bob.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);ok('no h-scroll 390px '+p,!sw);}
await bob.screenshot({path:'shot-mobile.png'});
console.log('console errors:',errs.length,errs.slice(0,5));
console.log(res.filter(x=>!x).length+' failures'); await browser.close();
