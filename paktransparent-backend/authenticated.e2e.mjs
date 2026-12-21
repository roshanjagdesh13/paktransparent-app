import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {pilot,otp} from './pilot.mjs';
import {procurement} from './peshawar.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const now=Date.now();
const app=pilot(':memory:',()=>now);
const {area,owner,service}=procurement;
const secret='12'.repeat(20), password='Long test phrase';
const browser=await chromium.launch({channel:'msedge'});
try {
  await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  app.publish({id:'TEST',title:'Synthetic',area,owner,service,year:'Test',fund:'Test',source:'Test only',
    original:100,approved:100,revised:125,released:90,spent:75,advance:0,committed:5,
    specification:'Test specification',boq:'Test BOQ',contract:'TEST-CONTRACT',planned:90,deadline:'2020-01-01',
    items:[{name:'Test surface',unit:'m',target:100,verified:0,record:'Test',weight:100}]});
  const p=await browser.newPage({reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+app.server.address().port);
  const click=text=>p.locator('main').getByRole('button',{name:text,exact:true}).click();
  const tab=id=>p.locator('[data-tab="'+id+'"]').click();
  async function submit(label){
    console.log(label);
    const [response]=await Promise.all([p.waitForResponse(r=>r.url().endsWith('/desk')),click(label)]);
    await response.finished();
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  }
  for(const [name,scope] of [['reporter'],['neighbor'],['checker','Peshawar · jurisdiction check'],
    ['works',owner],['engineer','Inspection · '+owner],['builder','Contract · TEST'],
    ['finance','Finance · '+owner],['audit','Audit · '+owner]]){
    await app.register(name,password,scope,secret);
    if(name==='neighbor') app.verify(name);
    await p.click('#enter');
    await p.fill('#login [name=name]',name);
    await p.fill('#login [name=password]',password);
    if(scope) await p.fill('#login [name=code]',otp(secret,Math.floor(now/30000)));
    await submit('Sign in');
    if(name==='reporter'){
      await tab('report');
      await p.selectOption('#service',{label:'Peshtakhara / '+service});
      await p.fill('#report textarea','Test issue near roundabout');
      await p.uncheck('#report [type=checkbox]');
      await submit('Submit report');
      await p.waitForSelector('#cases .badge');
      await click('+ File New Complaint');
      await p.waitForSelector('#report');
      await tab('my-reports');
      await p.selectOption('#filter','Latest');
      await p.waitForSelector('#communityHeading');
    }
    for(const width of [320,360,768,1024,1440]){
      await p.setViewportSize({width,height:820});
      for(const lang of ['en','ur']){
        await p.evaluate(()=>document.fonts.ready);
        for(const id of await p.locator('.nav-tab:not([hidden])').evaluateAll(xs=>xs.map(x=>x.dataset.tab))){
          await p.evaluate(id=>document.querySelector('[data-tab="'+id+'"]').click(),id);
          const issues=await p.evaluate(()=>{
            document.querySelectorAll('.active.tab-panel details').forEach(x=>x.open=true);
            return [...document.querySelectorAll('body *')].filter(x=>{
              const b=x.getBoundingClientRect();
              return x.clientWidth && (b.left < -1||b.right>innerWidth+1) && (!x.closest('nav')||x.matches('.nav-tab.active'));
            }).slice(0,4).map(x=>x.id||x.className||x.tagName);
          });
          if(issues.length) errors.push([name,width,lang,id,issues]);
        }
        await p.click('#langToggleBtn:visible, .switch-language:visible');
      }
    }
    console.log(name,errors.length,errors.at(-1));
    await tab('community');
    if(name==='neighbor'){
      await submit('Follow');
      await submit('I am affected');
      await submit('Support issue');
    }
    if(name==='checker'){
      await p.selectOption('#cases select',{label:area});
      await p.fill('#cases form input','Confirmed test site');
      await submit('Confirm jurisdiction');
    }
    if(name==='works'){
      await submit('Assign to me');
      await submit('Publish local update');
      await p.fill('#cases textarea','Test decision note');
      await submit('Record decision');
      await tab('audit');
      await submit('Refresh Audit Logs');
      await p.waitForSelector('.audit-action-tag');
    }
    await tab('projects');
    const inputs=p.locator('#schemes form input');
    if(['engineer','builder','works'].includes(name)){
      await inputs.first().fill('45');
      await inputs.last().fill('Measurement 123');
      await submit(name==='engineer'?'Save inspection':'Record reported progress');
    }
    if(name==='finance'){
      for(const [k,v] of Object.entries({revised:120,released:99,committed:10,spent:80,advance:5,document:'Test ledger page 1'}))
        await p.fill('#schemes [name='+k+']',String(v));
      await submit('Submit for review');
    }
    if(name==='audit'){
      await p.selectOption('#schemes select','Accepted');
      await inputs.first().fill('Test reconciliation');
      await submit('Save decision');
      await p.waitForSelector('#schemes summary:has-text("Accepted")');
    }
    await p.click('#exit');
    await p.waitForSelector('#enter');
    assert.equal(await p.locator('#cases').textContent(),'');
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  app.server.close();
  app.db.close();
}
