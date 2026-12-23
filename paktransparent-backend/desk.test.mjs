import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pilot,otp} from './pilot.mjs';
const {JSDOM,VirtualConsole}=createRequire(import.meta.url)('jsdom');

test('original dashboard, public records, citizen intake and session cleanup',async t=>{
  const now=Date.now();
  const app=pilot(':memory:',()=>now);
  await new Promise(done=>app.server.listen(0,'127.0.0.1',done));
  t.after(()=>{app.server.close();app.db.close()});
  const base='http://127.0.0.1:'+app.server.address().port;
  const errors=[];
  const dom=await JSDOM.fromURL(base,{
    resources:'usable',runScripts:'dangerously',
    virtualConsole:new VirtualConsole().on('jsdomError',e=>errors.push(e.message)),
    beforeParse(w){
      w.fetch=(path,opts)=>fetch(new URL(path,base),opts);
      w.HTMLElement.prototype.scrollIntoView=w.scrollTo=()=>{};
      w.ResizeObserver=class {observe(){}};
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
      w.HTMLDialogElement.prototype.close=function(){this.open=false};
    }
  });
  t.after(()=>dom.window.close());
  const doc=dom.window.document, q=s=>doc.querySelector(s);
  async function until(check){
    for(let i=0;i<150&&!check()&&!errors.length;i++) await new Promise(r=>setTimeout(r,20));
    assert.deepEqual(errors,[]);
    assert.ok(check(),q('#notice').textContent+' '+check);
  }
  await until(()=>q('#featuredProjectsGrid .project-card'));
  q('#openGuide').click();
  // Missing local illustrations must leave the icon visible and remove the
  // empty image without any decoding error.
  const artwork=await fetch(base+'/guide/01.png');
  if(artwork.status===204){
    await until(()=>!q('#guide img'));
    assert.equal(q('#guide .symbol').hidden,false);
  }
  for(const title of ['Pakistan Transparent','Know Where Your Money Goes','Track Every Project','Your Voice Matters']){
    assert.equal(q('#guide h1').textContent,title);
    q('#guide footer button').click();
  }
  assert.ok(q('#tab-access.active'));
  q('[data-tab="dashboard"]').click();
  const key=(target,key)=>target.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key,bubbles:true}));
  const home=q('[data-tab="dashboard"]');
  assert.equal(home.getAttribute('aria-current'),'page');
  key(home,'End');
  assert.equal(doc.activeElement.dataset.tab,'profile');
  key(doc.activeElement,'Home');
  assert.equal(doc.activeElement,home);
  q('#langToggleBtn').click();
  key(home,'ArrowLeft');
  assert.equal(doc.activeElement.dataset.tab,'projects');
  q('#langToggleBtn').click();
  assert.equal(doc.querySelectorAll('.kpi-card').length,4);
  assert.equal(doc.querySelectorAll('#provincialBars .chart-bar-track-fill').length,4);
  assert.match(q('#sectorBars').textContent,/Unavailable/);
  q('#featuredProjectsGrid button').click();
  assert.ok(q('#projectDetailModal').open);
  assert.ok(q('#projectDetailModalBody a'));
  q('.modal-close').click();
  assert.equal(q('#projectDetailModal').open,false);
  q('[data-tab="projects"]').click();
  q('#showFilters').click();
  q('#projectFilters [name=min]').value='999999999999';
  q('#projectFilters').requestSubmit();
  assert.match(q('#directory').textContent,/No projects match/);
  q('#directory button').click();
  assert.ok(q('#directory .project-card'));
  q('#showDocuments').click();
  assert.ok(q('#documents').open);
  assert.ok(q('#sources a').href.startsWith('https://'));
  q('#closeDocs').click();
  q('[data-tab="scanner"]').click();
  q('#examples button').click();
  assert.ok(q('#projectDetailModal').open);
  assert.ok(q('#modalProjectCode').textContent.includes(q('#projectCode').value));
  q('.modal-close').click();
  q('#projectCode').value='https://example.invalid/';
  q('#lookup').requestSubmit();
  assert.match(q('#notice').textContent,/No matching project/);
  for(const tab of ['projects','comparison','insights','analytics','scanner','dashboard']){
    q('[data-tab="'+tab+'"]').click();
    assert.equal(q('.tab-panel.active').id,'tab-'+tab);
  }
  q('#langToggleBtn').click();
  assert.equal(doc.documentElement.dir,'rtl');
  q('#langToggleBtn').click();
  q('[data-tab="report"]').click();
  q('#registerMode').click();
  q('#register input[name=name]').value='test_citizen';
  q('#register input[name=password]').value='temporary password';
  q('#register input[name=confirm]').value='temporary password';
  q('#register [value=register]').click();
  await until(()=>q('#tab-report.active'));
  q('[data-tab="profile"]').click();
  assert.equal(q('#accountAlias').textContent,'test_citizen');
  q('#reduceMotion').click();
  assert.ok(doc.documentElement.classList.contains('reduce-motion'));
  q('[data-tab="report"]').click();
  q('#report textarea').value='Example road damage for testing';
  q('#report').requestSubmit();
  assert.match(q('#reportSummary').textContent,/Example road damage/);
  q('#editReport').click();
  assert.equal(q('#report textarea').value,'Example road damage for testing');
  q('#report').requestSubmit();
  q('#reviewReport').requestSubmit();
  await until(()=>q('#cases').textContent.includes('Example road damage'));
  await until(()=>!q('#receipt').hidden);
  q('#trackReceipt').click();
  assert.equal(q('#search').value,q('#receiptId').textContent);
  q('[data-tab="dashboard"]').click();
  q('#updates').click();
  assert.ok(q('#tab-updates.active'));
  assert.ok(q('#updateFeed article'));
  q('#updateFeed button').click();
  assert.ok(q('#tab-community.active'));
  q('#exit').click();
  await until(()=>q('#tab-dashboard.active')&&q('#exit').hidden);
  assert.equal(q('#cases').textContent,'');
  assert.equal(q('#updateFeed').textContent,'');
  const secret='11'.repeat(20);
  const {owner}=app.db.prepare('SELECT owner FROM routes LIMIT 1').get();
  await app.register('officer','temporary password',owner,secret);
  q('#enter').click();
  q('#login input[name=name]').value='officer';
  q('#login input[name=password]').value='temporary password';
  q('#officialMode').click();
  q('#login').requestSubmit();
  assert.equal(q('#challenge').hidden,false);
  q('#login input[name=code]').value=otp(secret,Math.floor(now/30000));
  q('#login').requestSubmit();
  await until(()=>q('#tab-government.active'));
  assert.equal(q('#govNavTab').hidden,false);
  assert.equal(q('#govOfficialDept').textContent,owner);
  q('#auditNavTab').click();
  assert.ok(q('#tab-audit.active'));
  q('#exit').click();
  await until(()=>q('#govNavTab').hidden);
  assert.equal(q('#govOfficialDept').textContent,'');
  assert.deepEqual(errors,[]);
});
