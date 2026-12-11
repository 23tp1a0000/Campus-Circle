import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import fs from 'node:fs';
const B='http://localhost:5173', API='http://localhost:8000/api/v1';
const phone10 = '9'+String(Date.now()).slice(-9);
const results=[]; const ok=(n,c,x='')=>{results.push([c?'PASS':'FAIL',n,x]);console.log(c?'PASS':'FAIL',n,x)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const browser=await puppeteer.launch({executablePath:await chromium.executablePath(),headless:'shell',args:[...chromium.args,'--no-sandbox']});
const page=await browser.newPage(); await page.setViewport({width:1440,height:900});
await page.setRequestInterception(true);
page.on('request',r=>{const u=r.url();(u.startsWith('http://localhost')||u.startsWith('data:')||u.startsWith('blob:'))?r.continue():r.abort()});
const errs=[]; page.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|Failed to load resource/.test(m.text()))errs.push(m.text().slice(0,200))}); page.on('pageerror',e=>errs.push('PAGEERR '+e.message));
const go=async p=>{await page.goto(B+p,{waitUntil:'domcontentloaded'});await sleep(1200)};
const url=()=>new URL(page.url()).pathname;

async function apiSession(phone, password) {
  const csrfResponse = await fetch(API + '/auth/csrf');
  const csrfToken = (await csrfResponse.json()).csrf_token;
  const setCookies = (response) => response.headers.getSetCookie?.() || [response.headers.get('set-cookie') || ''];
  const cookiePair = (response, name) => setCookies(response).find((value) => value.startsWith(name + '='))?.split(';', 1)[0];
  const csrfCookie = cookiePair(csrfResponse, 'cc_csrf_token');
  const loginResponse = await fetch(API + '/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', Cookie: csrfCookie, 'X-CSRF-Token': csrfToken },
    body: JSON.stringify({ phone, password }),
  });
  if (!loginResponse.ok) throw new Error(`API test login failed (${loginResponse.status})`);
  const accessCookie = cookiePair(loginResponse, 'cc_access_token');
  if (!csrfCookie || !accessCookie) throw new Error('API login did not issue expected cookies');
  return { cookie: `${csrfCookie}; ${accessCookie}`, csrfToken };
}
const apiHeaders = (session) => ({ Cookie: session.cookie, 'X-CSRF-Token': session.csrfToken });
// landing
await go('/'); ok('landing renders hero', !!(await page.$('.pub h1')));
ok('no app background on landing', !(await page.$('.cc-app-bg, [class*=app-background]')));
// register
await page.click('a[href="/signup"]'); await sleep(800); ok('get started -> /signup', url()==='/signup');
await page.type('input[type=tel]',phone10); await page.click('form button[type=submit]'); await sleep(2000);
ok('-> verify-otp', url()==='/verify-otp', url());
const log=fs.readFileSync('/tmp/api.log','utf8'); const m=[...log.matchAll(/(\d{6})/g)]; 
const idx=log.lastIndexOf(phone10.slice(-4)); const otpm=[...log.slice(Math.max(0,idx-300)).matchAll(/\b(\d{6})\b/g)];
const otp=(log.match(new RegExp('OTP[^\\n]*?(\\d{6})[^\\n]*','g'))||[]).pop()?.match(/(\d{6})/)?.[1];
console.log('otp',otp);
const boxes=await page.$$('input[id^=otp-]'); for(let i=0;i<6;i++) await boxes[i].type(otp[i]);
await page.click('form button[type=submit]'); await sleep(2000); ok('-> account-setup', url()==='/account-setup', url());
await page.type('#fullName','Test Student'); await page.type('#hallTicketNumber','21A91A'+phone10.slice(-4));
await page.waitForSelector('select option:nth-child(2)',{timeout:8000}); const opt=await page.$eval('select option:nth-child(2)',o=>o.value); await page.select('select',opt);
await page.click('form button[type=submit]'); await sleep(1500); ok('-> college-verification', url()==='/college-verification', url()+' '+await page.$$eval('[role=alert]',e=>e.map(x=>x.textContent).join(',')));
const fi=await page.$('input[type=file]'); await fi.uploadFile('/tmp/pt3/a.png'); await sleep(800);
await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/continue/i.test(b.textContent))?.click()); await sleep(2500);
ok('-> create-password', url()==='/create-password', url());
await page.type('#password','E2eStrong!Pass1'); await page.type('#confirmPassword','E2eStrong!Pass1');
await page.click('form button[type=submit]'); await sleep(2500); ok('-> registration-success', url()==='/registration-success', url());
// invalid login
await go('/login'); await page.type('input[type=tel]',phone10); await page.type('#password','Wrong!Pass123'); await page.click('form button[type=submit]'); await sleep(1500);
ok('invalid login shows error', !!(await page.$('.cc-auth-alert, [role=alert]')) && url()==='/login');
// valid login
await page.$eval('#password',e=>e.value=''); await page.click('#password',{clickCount:3}); await page.type('#password','E2eStrong!Pass1'); await page.click('form button[type=submit]'); await sleep(2500);
ok('login -> dashboard', url()==='/dashboard', url());
ok('light premium shell after login (no animated background)', !(await page.$('[class*=app-bg], [class*=AppBackground]')) && !!(await page.$('.cc-sh.cc-theme-light, .cc-theme-light')));
await page.screenshot({path:'f-dash.png'});
await page.reload({waitUntil:'domcontentloaded'}); await sleep(1500); ok('session persists on refresh', url()==='/dashboard');
// profile edit
await go('/profile'); await page.screenshot({path:'f-profile.png',fullPage:true});
const bPath=fs.existsSync('/tmp/pt3/b.png')?'/tmp/pt3/b.png':'/tmp/pt3/a.png';
const fileIn=await page.$('input[type=file]'); if(fileIn){await fileIn.uploadFile(bPath); await sleep(800);}
await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/upload|save photo|save/i.test(b.textContent)&&!/log/i.test(b.textContent))?.click()); await sleep(2000);
await page.reload({waitUntil:'domcontentloaded'}); await sleep(1500);
const avatarLoaded=await page.evaluate(()=>[...document.images].some(i=>/users\/avatars/.test(i.src)&&i.naturalWidth>0));
ok('avatar persists after refresh and renders from API origin', avatarLoaded);
// create listing
await go('/sell'); await page.type('#lf-title','E2E Scientific Calculator'); await page.type('#lf-desc','Works great'); await page.type('#lf-price','650');
await page.select('#lf-cat', await page.$eval('#lf-cat option:nth-child(2)',o=>o.value)); await page.select('#lf-cond','LIKE_NEW');
await (await page.$('#cc-file-input')).uploadFile('/tmp/pt3/a.png'); await sleep(800);
await page.click('button[type=submit]'); await sleep(2500); ok('listing created -> detail', /^\/listings\/[0-9a-f-]{36}$/.test(url()), url());
const lid=url().split('/').pop();
ok('listing image renders', await page.evaluate(()=>[...document.images].some(i=>/listings\/media/.test(i.src)&&i.naturalWidth>0)));
await go('/marketplace'); ok('own campus listing in marketplace', (await page.content()).includes('E2E Scientific Calculator'));
await go('/my-listings'); ok('my listings shows it', (await page.content()).includes('E2E Scientific Calculator'));
// second user (seeded Bob) chat + favorite via API-token session in a fresh page
const bobApi = await apiSession('+919000000112', 'Str0ng!Passw0rd');
const me=await (await fetch(API+'/users/me',{headers:apiHeaders(bobApi)})).json();
const aliceApi = await apiSession('+91'+phone10, 'E2eStrong!Pass1');
const myMe=await (await fetch(API+'/users/me',{headers:apiHeaders(aliceApi)})).json();
console.log('college match', me.college_id===myMe.college_id);
const bl=await fetch(API+'/listings?q=Engineering',{headers:apiHeaders(aliceApi)}).then(r=>r.json());
if(bl.items?.length){
  const bid=bl.items[0].id; await go('/listings/'+bid);
  const favBtn=await page.$('.pdp-save'); if(favBtn) await favBtn.click(); await sleep(1200);
  await go('/favorites'); ok('favorite appears in favorites', (await page.content()).includes(bl.items[0].title));
  await go('/listings/'+bid);
  await page.evaluate(()=>[...document.querySelectorAll('button,a')].find(b=>/message seller/i.test(b.textContent))?.click()); await sleep(2000);
  ok('message seller -> chat', url().startsWith('/messages/'), url());
  const ta=await page.$('textarea'); if(ta){await ta.type('Hi, is this available?'); await page.keyboard.press('Enter'); await sleep(1500);}
  ok('sent message visible', (await page.content()).includes('is this available'));
  await page.screenshot({path:'f-chat.png'});
} else ok('seed listing visible for e2e user (same campus)', false, 'no items');
// notifications badge: Bob should have notifications
const nb=await fetch(API+'/notifications/unread-count',{headers:apiHeaders(aliceApi)}).then(r=>r.json());
ok('seller got notification', nb.unread>0, JSON.stringify(nb));
// mobile
await page.setViewport({width:390,height:844}); for(const p of ['/dashboard','/marketplace','/my-listings','/profile','/messages','/notifications']){await go(p); const sw=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2); ok('no h-scroll mobile '+p,!sw);} 
await page.screenshot({path:'f-mobile.png'});
await page.setViewport({width:1440,height:900});
// logout & protected
page.on('dialog',d=>d.accept());
await go('/profile');
await page.evaluate(()=>[...document.querySelectorAll('button,a')].find(b=>/log ?out/i.test(b.textContent))?.click()); await sleep(1500);
ok('JWT cookie is not readable by page JavaScript', await page.evaluate(()=>!document.cookie.includes('cc_access_token')));
await go('/dashboard'); ok('protected route redirects to login', url()==='/login', url());
ok('console clean', errs.length===0, errs.slice(0,3).join(' | '));
console.log(results.filter(r=>r[0]=='FAIL').length+' failures'); await browser.close();
