import test from 'node:test';
import assert from 'node:assert/strict';
import {pilot,otp} from './pilot.mjs';
import {procurement,finance} from './peshawar.mjs';

test('KP budget reconciles without treating tender as spending',()=>{
  const rows=finance.rows;
  assert.equal(rows.filter(x=>x.parent==='kp').reduce((a,x)=>a+x.amount,0),rows[0].amount);
  assert.equal(procurement.spent,null);
  assert.equal(procurement.estimate,19790000);
  const fed=finance.federal.rows;
  for(const key of ['allocated','authorized','spent']){
    assert.equal(fed.filter(r=>r.parent==='Federal PSDP').reduce((sum,r)=>sum+(r[key]??0),0),fed[0][key]);
  }
  assert.equal(fed[3].spent,null);
  const bypass=finance.federal.projects[0];
  assert.equal(bypass.allocated,1000000000);
  assert.equal(bypass.spent,null);
});

test('Peshawar intake → routing → community → linked inspection → review',async t=>{
  const now=1800000000000;
  const p=pilot(':memory:',()=>now,{evidenceKey:'ae'.repeat(32)});
  await new Promise(resolve=>p.server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{p.server.close();p.db.close();});
  async function post(token,path,data={},status=200){
    const r=await fetch('http://127.0.0.1:'+p.server.address().port+'/'+path,{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)});
    const result=await r.json();
    assert.equal(r.status,status,path+' '+result.error);
    return result;
  }
  const {area,owner,service}=procurement;
  const accounts=[];
  for(const [name,scope] of [['reporter'],['neighbor'],['checker','Peshawar · jurisdiction check'],
    ['works',owner],['engineer','Inspection · '+owner],['utility','Water & Sanitation Services Peshawar'],
    ['finance','Finance · '+owner],['audit','Audit · '+owner],['colleague',owner]]){
    const password='Long test phrase',secret='12'.repeat(20);
    await p.register(name,password,scope,secret);
    accounts.push((await post('','login',{name,password,code:otp(secret,now/30000)})).token);
  }
  const [author,neighbor,checker,works,engineer,utility,financeUser,audit,colleague]=accounts;
  const desk=token=>post(token,'desk');
  const proposal={title:'Sample road',description:'Resurface test road',area,service,
    budget:3500,fund:'District',start:'2027-01-01',deadline:'2027-05-01',
    contractor:'Example firm',reference:'PC-1 sample'};
  await post(author,'proposal',proposal,403);
  await post(utility,'proposal',proposal,403);
  await post(works,'proposal',{...proposal,budget:-1},400);
  await post(works,'proposal',{...proposal,deadline:'2026-01-01'},400);
  const request=await post(works,'proposal',proposal);
  await post(works,'proposal',proposal,409);
  assert.deepEqual((await desk(author)).proposals,[]);
  assert.deepEqual((await desk(utility)).proposals,[]);
  assert.equal((await desk(audit)).proposals[0].budget,3500);
  const approval={id:request.id,decision:'Approved',note:'Reviewed in test'};
  await post(works,'proposal-review',approval,403);
  await post(audit,'proposal-review',approval);
  await post(audit,'proposal-review',approval,409);
  assert.equal((await desk(works)).proposals[0].state,'Approved');
  assert.equal((await desk(author)).schemes.length,0);
  assert.ok((await desk(author)).routes.every(r=>!r.area.startsWith('Demo')));
  assert.equal((await desk(author)).routes.find(r=>r.project)?.owner,'National Highway Authority');
  const input={area:'Peshtakhara',service,private:false,level:'Low',hazard:'Open excavation',description:'Test issue near roundabout'};
  const {id}=await post(author,'cases',input);
  assert.equal((await desk(author)).cases[0].priority,'Critical');
  assert.equal((await desk(author)).cases[0].due,now+14400000);
  await post(author,'cases',{...input,private:true,area:'Peshawar urban service area',service:'Sewerage'});
  assert.equal((await desk(utility)).cases.length,1);
  const open=await (await fetch('http://127.0.0.1:'+p.server.address().port+'/public/finance')).json();
  assert.deepEqual(Object.keys(open).sort(),['finance','procurement']);
  assert.equal(open.finance.federal.projects[0].allocated,1000000000);
  assert.equal(JSON.stringify(open).includes(id),false);
  assert.equal((await desk(neighbor)).cases.length,1);
  await post(neighbor,'follow',{id,enabled:true});
  await post(neighbor,'affected',{id,enabled:true},403);
  p.verify('neighbor');
  for(let i=0;i<2;i++) await post(neighbor,'affected',{id,enabled:true});
  await post(neighbor,'vote',{id,level:'High'});
  await post(checker,'action',{id,version:0,action:'Acknowledged',note:'test note'},403);
  await post(checker,'route',{id,area:'Peshawar urban service area',note:'test reference'},400);
  await post(checker,'route',{id,area,note:'Confirmed test site'});
  assert.equal((await desk(checker)).cases.length,0);
  const c=(await desk(neighbor)).cases[0];
  assert.equal(c.affected,1);
  assert.equal(c.recentSupport,1);
  assert.equal(c.owner,owner);
  assert.equal(c.route.related,procurement.id);
  assert.equal(c.unread,true);
  assert.equal(JSON.stringify(c).includes('Confirmed test site'),false);
  await post(neighbor,'follow',{id,enabled:true});
  assert.equal((await desk(neighbor)).cases[0].unread,false);
  await post(works,'task',{id,claim:true});
  await post(colleague,'task',{id,claim:true},409);
  await post(colleague,'action',{id,version:1,action:'Acknowledged',note:'testing'},403);
  await post(works,'response',{id,reply:'Arbitrary content'},400);
  await post(works,'response',{id,reply:'Site inspection requested'});
  assert.equal((await desk(neighbor)).cases[0].timeline.at(-1).kind,'Site inspection requested');
  await post(works,'task',{id,claim:false,note:'End of shift'});
  assert.equal((await desk(colleague)).cases[0].canClaim,true);
  await post(neighbor,'follow',{id,enabled:true});
  p.publish({id:'TEST',title:'Synthetic',area,owner,service,year:'Test',fund:'Test',source:'Test only',
    original:100,approved:100,revised:125,released:90,spent:75,advance:0,committed:5,
    specification:'Test specification',boq:'Test BOQ',contract:'TEST-CONTRACT',planned:90,deadline:'2020-01-01',contractor:95,
    items:[{name:'Test surface',unit:'m',target:100,verified:0,record:'Test',weight:100}]});
  await post(works,'link',{id,scheme:'TEST',basis:'Restricted details'});
  assert.equal((await desk(neighbor)).cases[0].link.basis,undefined);
  const media={id,captured:now,gps:[34,71.5],content:Buffer.from('ffd8ff00112233445566778899ffd9','hex').toString('base64')};
  await post(utility,'evidence',media,404);
  await post(neighbor,'evidence',{...media,gps:[99,50]},400);
  await post(neighbor,'evidence',{...media,captured:now+400000},400);
  await post(neighbor,'evidence',{...media,content:'a'.repeat(24)},400);
  await post(neighbor,'evidence',media);
  await post(neighbor,'evidence',media,409);
  assert.equal((await desk(works)).cases[0].receipts[0].scheme,'TEST');
  assert.equal((await desk(author)).cases.find(x=>x.id===id).receipts.length,0);
  assert.equal(p.vault.inspect().length,64);
  p.db.exec("UPDATE evidence SET kind='tampered'");
  assert.throws(()=>p.vault.inspect(),/integrity/);
  const report={id:'TEST',revision:0,quantities:[45],reference:'TEST-123'};
  await post(works,'inspect',report,403);
  await post(engineer,'inspect',{...report,quantities:[110]},400);
  await post(engineer,'inspect',report);
  await post(engineer,'inspect',report,409);
  const s=(await desk(author)).schemes[0];
  assert.equal(s.data.progress.recorded,45);
  assert.equal(s.data.progress.certified,null);
  assert.equal(s.data.progress.ai,null);
  assert.equal(s.data.alerts.length,5);
  assert.equal(s.history.length,1);
  const credentials={name:'builder',password:'test contracting'};
  const secret='ab'.repeat(20);
  await p.register(credentials.name,credentials.password,'Contract · TEST',secret);
  const builder=(await post('','login',{...credentials,code:otp(secret,now/30000)})).token;
  assert.equal((await desk(builder)).cases.length,0);
  const claim={id:'TEST',seq:0,percent:75,document:'Record 01',source:'government'};
  await post(engineer,'progress',claim,403);
  await post(builder,'progress',claim);
  await post(builder,'progress',claim,409);
  await post(works,'progress',{...claim,percent:50});
  const updated=(await desk(author)).schemes[0].data;
  assert.equal(updated.progress.contractor,75);
  assert.equal(updated.progress.government,50);
  assert.equal(updated.physical,45);
  assert.equal(updated.outstanding[0].remaining,55);
  assert.equal(updated.comparison.adjustedGap,30);
  assert.equal((await desk(neighbor)).cases[0].unread,true);
  const statement={id:'TEST',seq:0,document:'Test ledger page 1',revised:120,released:99,committed:10,spent:80,advance:5};
  await post(works,'finance',statement,403);
  await post(financeUser,'finance',statement);
  assert.equal((await desk(author)).schemes[0].ledger.pending,null);
  assert.equal((await desk(author)).schemes[0].data.spent,75);
  const decision={id:'TEST',seq:1,decision:'Accepted',note:'Test reconciliation'};
  await post(financeUser,'review',decision,403);
  await post(audit,'review',decision);
  await post(financeUser,'finance',{...statement,seq:1},409);
  const accepted=(await desk(author)).schemes[0];
  assert.equal(accepted.data.spent,80);
  assert.equal(accepted.data.remaining,19);
  assert.equal(accepted.ledger.accepted.length,1);
  await post(financeUser,'finance',{...statement,seq:1,document:'Test ledger page 2'});
  await post(audit,'review',{...decision,seq:2,decision:'Returned'});
  assert.equal((await desk(author)).schemes[0].data.spent,80);
  const actions=['Acknowledged','Investigating','In progress','Awaiting verification'];
  for(const [i,action] of actions.entries()){
    await post(works,'action',{id,action,version:i+1,note:i===3?'REF-456 synthetic site review':'Test response'});
  }
  await post(neighbor,'action',{id,version:5,action:'Resolved',note:'Not the author'},403);
  await post(author,'action',{id,version:5,action:'Resolved',note:'Reporter accepts work'});
  await post(author,'action',{id,version:6,action:'Closed',note:'Review finished'});
  await post(author,'action',{id,version:7,action:'Reopen',note:'Issue returned'});
  const reopened=(await desk(works)).cases[0];
  assert.equal(reopened.status,'Investigating');
  assert.equal(reopened.link.scheme,'TEST');
  assert.equal(reopened.due,now+14400000);
  assert.equal(reopened.canClaim,true);
});
