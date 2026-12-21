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
  await post('password',{current:'incorrect password',next},a.token,403);
  await post('password',{current,next},a.token);
  await post('desk',{},a.token,401);
  await post('desk',{},b.token,401);
  await stop();
  await start();
  await post('login',{name,password:current},'',401);
  assert.ok((await post('login',{name,password:next})).token);
});
