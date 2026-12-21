import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pilot} from './pilot.mjs';

test('password change invalidates all sessions and survives restart',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'pt-account-'));
  const file=join(dir,'test.sqlite');
  let app;
  async function start(){
    app=pilot(file);
    await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  }
  async function stop(){
    await new Promise(resolve=>app.server.close(resolve));
    app.db.close();
  }
  await start();
  t.after(async()=>{await stop();await rm(dir,{recursive:true,force:true})});
  async function post(path,body,token='',status=200){
    const response=await fetch('http://127.0.0.1:'+app.server.address().port+'/'+path,{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
      body:JSON.stringify(body)
    });
    const result=await response.json();
    assert.equal(response.status,status,path+' '+result.error);
    return result;
  }
  const name='sample',current='old fictional pass',next='new fictional pass';
  await post('register',{name,password:current});
  const a=await post('login',{name,password:current});
  const b=await post('login',{name,password:current});
  const desk=await post('desk',{},a.token);
  const department=desk.routes[0].owner;
  await post('request-access',{department},a.token);
  const pending=await post('desk',{},a.token);
  assert.equal(pending.scope,null);
  assert.equal(pending.request.department,department);
  const old=app.issueRecovery(name);
  await post('password',{current:'incorrect password',next},a.token,403);
  await post('password',{current,next},a.token);
  await post('reset-password',{name,code:old,password:current},'',403);
  await post('desk',{},a.token,401);
  await post('desk',{},b.token,401);
  await stop();
  await start();
  await post('login',{name,password:current},'',401);
  const active=await post('login',{name,password:next});
  const code=app.issueRecovery(name);
  const reset={name,code,password:'fresh fictional pass'};
  await post('reset-password',reset);
  await post('reset-password',reset,'',403);
  await post('desk',{},active.token,401);
  assert.ok((await post('login',reset)).token);
});
