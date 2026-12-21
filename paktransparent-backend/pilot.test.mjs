import test from 'node:test';
import assert from 'node:assert/strict';
import {pilot,otp} from './pilot.mjs';
import {assess,priority,sequence} from './domain.mjs';

test('HTTP permissions, privacy, support, escalation and verification',async t=>{
  let now=1700000000000;
  const p=pilot(':memory:',()=>now,{fixtures:true});
  await new Promise(resolve=>p.server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{p.server.close();p.db.close();});
  const base='http://127.0.0.1:'+p.server.address().port;
  for(const path of ['/','/desk.js','/desk.css']) assert.equal((await fetch(base+path)).status,200);
  async function post(path,token='',body={},expected=200){
    const r=await fetch(base+'/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});
    const data=await r.json();
    assert.equal(r.status,expected,path+' '+data.error);
    return data;
  }
  const password='test passphrase', secret='ab'.repeat(20);
  const login=async name=>(await post('login','',{name,password,code:otp(secret,Math.floor(now/30000))})).token;
  await post('register','',{name:'alex',password,scope:'North works'},400);
  await post('register','',{name:'alex',password});
  await p.register('sam',password);
  await p.register('north',password,'North works',secret);
  await p.register('south',password,'South works',secret);
  await p.register('review',password,'Works review',secret);
  await post('login','',{name:'north',password},401);
  const a=await login('alex'), b=await login('sam'), n=await login('north'), s=await login('south'), r=await login('review');
  await post('login','',{name:'north',password,code:otp(secret,Math.floor(now/30000))},401);
  const input={area:'Demo North',service:'Local road',description:'Private text',level:'Critical',private:false};
  await post('cases',a,{...input,area:'Unknown'},400);
  const {id}=await post('cases',a,input);
  assert.equal((await post('cases',a,input)).id,id);
  await post('cases',a,{...input,private:true,description:'Restricted text'});
  const list=async token=>(await post('desk',token)).cases;
  assert.equal((await list(b)).length,1);
  assert.equal((await list(b))[0].description,null);
  assert.equal((await list(b))[0].priority,'Critical');
  assert.equal((await list(s)).length,0);
  assert.equal((await list(r)).length,0);
  const vote={id,level:'High'};
  await post('vote',b,vote,403);
  p.verify('sam');
  await post('vote',b,vote);
  await post('vote',b,vote,409);
  now+=14400001;
  p.sweep(); p.sweep();
  await post('desk',a,{},401);
  const citizen=await login('alex'), officer=await login('north');
  assert.equal((await list(await login('review')))[0].history.length,3);
  const act=(token,version,action,status=200,note='Detailed response')=>post('action',token,{id,version,action,note},status);
  await act(await login('south'),0,sequence[1],404);
  await act(officer,0,'Closed',403);
  for(let i=0;i<3;i++) await act(officer,i,sequence[i+1]);
  await act(officer,0,sequence[1],409);
  await act(officer,3,sequence[4],400);
  await act(officer,3,sequence[4],200,'REF-123 inspection');
  await act(officer,4,'Resolved',403);
  await act(citizen,4,'Resolved');
  await act(citizen,5,'Closed');
  await act(citizen,6,'Reopen');
  assert.equal((await list(citizen)).find(c=>c.id===id).status,'Investigating');
  await post('logout',citizen);
  await post('desk',citizen,{},401);
});
test('weighted measurements and advance adjustment',()=>{
  const p={original:100,approved:100,revised:100,released:80,spent:70,committed:15,advance:0,
    items:[{name:'Base',unit:'m',weight:50,target:10,verified:9,record:'a'},
      {name:'Surface',unit:'m',weight:50,target:20,verified:0,record:'b'}]};
  assert.equal(assess(p).physical,45);
  assert.equal(assess(p).remaining,10);
  assert.equal(assess(p).alerts.length,1);
  assert.equal(assess({...p,committed:75}).alerts.length,2);
  assert.deepEqual(assess({...p,advance:20}).alerts,[]);
  const app=pilot(':memory:',Date.now,{fixtures:true});
  const snapshot={...p,id:'example',owner:'North works',year:'Test year',
    source:'Synthetic test fixture',fund:'Test fund',title:'Fixture'};
  app.publish(snapshot);
  const saved=JSON.parse(app.db.prepare('SELECT data FROM schemes').get().data);
  assert.equal(saved.origin,'Manual · unverified');
  assert.equal(saved.physical,45);
  assert.throws(()=>app.publish(snapshot),/Duplicate/);
  assert.throws(()=>app.publish({...snapshot,id:'other',owner:'Unknown'}));
  app.db.close();
  assert.throws(()=>assess({...p,spent:-1}));
  assert.throws(()=>assess({...p,items:p.items.slice(1)}));
  assert.equal(priority({level:0,created:0},[],14*86400000).priority,'High');
});
test('TOTP matches RFC 6238 truncated to six digits',()=>{
  assert.equal(otp(Buffer.from('12345678901234567890').toString('hex'),1),'287082');
});

test('rejects oversized requests and throttles repeated authentication attempts',async t=>{
  const p=pilot(':memory:');
  await new Promise(resolve=>p.server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{p.server.close();p.db.close();});
  const url='http://127.0.0.1:'+p.server.address().port+'/login';
  const send=body=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body});
  assert.equal((await send('a'.repeat(9000))).status,413);
  for(let i=0;i<19;i++) assert.equal((await send('{')).status,400);
  assert.equal((await send('{}')).status,429);
});
