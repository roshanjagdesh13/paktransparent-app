import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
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
  async function capture(screen){
    if(!process.env.PT_SCREENSHOTS)return;
    mkdirSync(process.env.PT_SCREENSHOTS,{recursive:true});
    await p.evaluate(()=>document.fonts.ready);
    await p.screenshot({path:join(process.env.PT_SCREENSHOTS,screen+'.png')});
  }
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+app.server.address().port);
  if(process.env.PT_SCREENSHOTS){
    await p.setViewportSize({width:390,height:884});
    await p.click('#openGuide');
    for(const screen of ['01','02','03','04']){
      await p.evaluate(()=>document.querySelector('#guide img')?.decode().catch(()=>{}));
      await capture(screen);
      await p.click('#guide footer button');
    }
    await capture('05');
    await p.click('#registerMode');
    await capture('06');
    await p.click('#cancelRegister');
    await p.click('[data-go="recover"]');
    await capture('09');
    await p.fill('#recover [name=name]','example');
    await p.fill('#recover [name=code]','0'.repeat(32));
    await p.click('#recover .btn-primary');
    await capture('10');
    await p.click('#resetPassword [data-go=recover]');
    await p.click('#recover [data-go="access"]');
  }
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
    if(process.env.PT_SCREENSHOTS)await p.setViewportSize({width:390,height:884});
    if(!await p.locator('#tab-access').isVisible()) await p.click('#enter');
    await p.fill('#login [name=name]',name);
    await p.fill('#login [name=password]',password);
    if(scope){
      await p.click('#officialMode');
      await click('Sign in');
      await capture('08');
      await p.fill('#login [name=code]',otp(secret,Math.floor(now/30000)));
    }
    await submit(scope?'Verify':'Sign in');
    if(name==='reporter'){
      await tab('report');
      await p.selectOption('#service',{label:'Peshtakhara / '+service});
      await p.fill('#report textarea','Test issue near roundabout');
      await p.uncheck('#report [type=checkbox]');
      await capture('17');
      await click('Review report');
      await p.waitForSelector('#reportSummary');
      await capture('18');
      await submit('Submit report');
      await p.waitForSelector('#cases .badge');
      await capture('19');
      if(process.env.PT_SCREENSHOTS){
        await p.locator('#cases .badge').first().evaluate(x=>x.scrollIntoView());
        await capture('20');
        await tab('profile');
        await p.locator('#accountLanguage').evaluate(x=>x.scrollIntoView());
        await capture('27');
        await p.locator('#requestAccess').evaluate(x=>x.scrollIntoView());
        await capture('07');
        await tab('dashboard');
        await p.click('#featuredProjectsGrid button');
        await capture('14');
        await p.keyboard.press('Escape');
        await tab('projects');
        await p.click('#showDocuments');
        await capture('16');
        await p.keyboard.press('Escape');
        await p.click('#showFilters');
        await capture('13');
        await p.fill('#projectFilters [name=min]','999999999999');
        await p.click('#projectFilters .btn-primary');
        await p.waitForSelector('#directory :text("No projects match")');
        await capture('43');
        await p.click('#showFilters');
        await p.fill('#projectFilters [name=min]','');
        await p.click('#projectFilters .btn-primary');
        await tab('scanner');
        await p.fill('#projectCode','unknown');
        await p.click('#lookup .btn-primary');
        await p.locator('#notice').evaluate(x=>x.scrollIntoView());
        await capture('44');
        await p.context().setOffline(true);
        await p.waitForSelector('#offline');
        await p.locator('#offline').evaluate(x=>x.scrollIntoView());
        assert.ok(await p.locator('#offline').evaluate(x=>getComputedStyle(x).color!==getComputedStyle(x).backgroundColor));
        await capture('42');
        await p.context().setOffline(false);
        await p.waitForSelector('#offline',{state:'hidden'});
        assert.equal(await p.inputValue('#projectCode'),'unknown');
      }
      await tab('dashboard');
      await p.click('[data-go=map]');
      await p.waitForSelector('#projectMap button');
      await capture('15');
      await tab('dashboard');
      await p.click('#updates');
      await p.waitForSelector('#updateFeed article');
      await capture('25');
      await p.click('#updateFeed button');
      await click('+ File New Complaint');
      await p.waitForSelector('#report');
      await tab('my-reports');
      await p.selectOption('#filter','Latest');
      await p.waitForSelector('#communityHeading');
    }
    for(const width of [320,360,390,768,1024,1440]){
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
          if(width===390&&process.env.PT_SCREENSHOTS){
            const ids=name==='reporter'?{dashboard:'11',projects:'12',comparison:'21',insights:'22',analytics:'23',scanner:'24',profile:'26'}:
              name==='works'?{government:'29',community:'35',profile:'41',audit:'37',analytics:'40'}:{};
            if(ids[id]&&lang==='en')await capture(ids[id]);
            if(name==='reporter'&&lang==='ur'&&id==='dashboard')await capture('28');
          }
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
      await p.setViewportSize({width:390,height:884});
      await p.locator('#cases .badge').first().evaluate(x=>x.scrollIntoView());
      await capture('36');
      await submit('Assign to me');
      await submit('Publish local update');
      await p.fill('#cases textarea','Test decision note');
      await submit('Record decision');
      await tab('audit');
      await submit('Refresh Audit Logs');
      await p.waitForSelector('.audit-action-tag');
      await tab('government');
      await p.setViewportSize({width:390,height:884});
      await click('+ Create');
      let stepNumber=0;
      for(const step of [{title:'Sample road',description:'Resurface test road'},
        {budget:'3500',fund:'District'},{start:'2027-01-01',deadline:'2027-05-01',contractor:'Example firm'},
        {reference:'PC-1 sample'}]){
        for(const [name,value] of Object.entries(step)) await p.fill('#proposalDesk [name='+name+']',value);
        await capture('31'+'abcd'[stepNumber++]);
        await click('Continue');
      }
      await capture('31e');
      await submit('Submit proposal');
      await p.waitForSelector('#proposalDesk article:has-text("Sample road")');
      if(process.env.PT_SCREENSHOTS){
        await p.locator('#proposalDesk').evaluate(x=>x.scrollIntoView());
        await capture('30');
        await p.click('#proposalDesk article summary');
        await capture('32');
        await p.click('#proposalDesk > details > summary');
        await capture('38');
        await p.click('#proposalDesk > details details summary');
        await capture('39');
      }
    }
    if(name==='audit'){
      await tab('government');
      await p.setViewportSize({width:390,height:884});
      await p.locator('#proposalDesk select').scrollIntoViewIfNeeded();
      await capture('34');
      await p.selectOption('#proposalDesk select','Approved');
      await p.fill('#proposalDesk textarea','Review complete');
      await submit('Review proposal');
      await p.waitForSelector('#proposalDesk .badge:has-text("Approved")');
    }
    await tab('projects');
    const inputs=p.locator('#schemes form input');
    if(['engineer','builder','works'].includes(name)){
      await inputs.first().fill('45');
      if(name==='works')await capture('33');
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
