import {DatabaseSync} from 'node:sqlite';
import {createServer} from 'node:http';
import {randomBytes, randomUUID, createHash, createHmac, argon2, timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {readFileSync,existsSync} from 'node:fs';
import {check, field, priority, sequence, levels, assess} from './domain.mjs';
import {region, mandates, finance, procurement} from './peshawar.mjs';
import {quarantine} from './evidence.mjs';
import {monitor,projectFields} from './monitor.mjs';
import {proposals} from './proposals.mjs';

const digest = v => createHash('sha256').update(v).digest('hex');
const derive = (password,salt) => promisify(argon2)('argon2id',{
  message:password,nonce:salt,memory:65536,passes:3,parallelism:1,tagLength:32
});
export function otp(hex, step) {
  const b = Buffer.alloc(8);
  b.writeBigUInt64BE(BigInt(step));
  const hash = createHmac('sha1', Buffer.from(hex,'hex')).update(b).digest();
  return String((hash.readUInt32BE(hash[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
}

export function pilot(file='pilot.sqlite', clock=Date.now, {fixtures=false,evidenceKey=process.env.PT_EVIDENCE_KEY}={}) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS routes(area TEXT,service TEXT,owner TEXT,reviewer TEXT,hours INTEGER,
      PRIMARY KEY(area,service));
    ${fixtures ? `INSERT OR IGNORE INTO routes VALUES
      ('Demo North','Local road','North works','Works review',72),
      ('Demo South','Local road','South works','Works review',72),
      ('Demo North','Water supply','Water desk','Utility review',24),
      ('Demo South','Water supply','Water desk','Utility review',24);` : ''}
    CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,salt BLOB,hash BLOB,scope TEXT,secret TEXT,
      verified INTEGER DEFAULT 0,lastStep INTEGER DEFAULT -1);
    CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY,name REFERENCES users(name),expires INTEGER);
    CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY,author REFERENCES users(name),area TEXT,service TEXT,
      owner TEXT,reviewer TEXT,description TEXT,private INTEGER,level INTEGER,created INTEGER,due INTEGER,
      status TEXT,escalated INTEGER DEFAULT 0,version INTEGER DEFAULT 0);
    CREATE INDEX IF NOT EXISTS deadlines ON cases(escalated,due);
    CREATE TABLE IF NOT EXISTS votes(id REFERENCES cases(id),name REFERENCES users(name),level INTEGER,
      PRIMARY KEY(id,name));
    CREATE TABLE IF NOT EXISTS events(id REFERENCES cases(id),actor TEXT,action TEXT,note TEXT,at INTEGER);
    CREATE INDEX IF NOT EXISTS history ON events(id);
    CREATE TABLE IF NOT EXISTS schemes(id TEXT PRIMARY KEY,owner TEXT,data TEXT,updated INTEGER);
    CREATE TABLE IF NOT EXISTS community(id REFERENCES cases(id),name REFERENCES users(name),
      following INTEGER DEFAULT 0, affected INTEGER DEFAULT 0, seen INTEGER DEFAULT 0, PRIMARY KEY(id,name));
    CREATE TABLE IF NOT EXISTS links(id PRIMARY KEY REFERENCES cases(id),scheme REFERENCES schemes(id),basis TEXT);
    CREATE TABLE IF NOT EXISTS tasks(id PRIMARY KEY REFERENCES cases(id),assignee REFERENCES users(name),assigned INTEGER);
    CREATE TABLE IF NOT EXISTS safety(id PRIMARY KEY REFERENCES cases(id),hazard TEXT);
    CREATE TABLE IF NOT EXISTS reactions(id REFERENCES cases(id),name REFERENCES users(name),at INTEGER,
      PRIMARY KEY(id,name));
    CREATE TABLE IF NOT EXISTS updates(id REFERENCES cases(id),at INTEGER,kind TEXT);
    CREATE INDEX IF NOT EXISTS feed ON updates(id);
    CREATE TABLE IF NOT EXISTS recovery(name TEXT PRIMARY KEY REFERENCES users(name), digest TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS access_requests(name TEXT PRIMARY KEY REFERENCES users(name), department TEXT NOT NULL, submitted INTEGER NOT NULL);
  `);
  const one=(sql,...args)=>db.prepare(sql).get(...args);
  const all=(sql,...args)=>db.prepare(sql).all(...args);
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  const vault=quarantine(db,evidenceKey,clock);
  const projects=monitor(db,clock);
  const drafts=proposals(db,clock);
  for(const r of mandates) run('INSERT OR IGNORE INTO routes VALUES(?,?,?,?,?)',r.area,r.service,r.owner,r.reviewer,r.hours);
  function transaction(fn){
    db.exec('BEGIN IMMEDIATE');
    try { const result=fn(); db.exec('COMMIT'); return result; }
    catch(e){db.exec('ROLLBACK');throw e;}
  }
  function event(id,actor,action,note=''){
    run('INSERT INTO events VALUES(?,?,?,?,?)',id,actor,action,note,clock());
    run('INSERT INTO updates VALUES(?,?,?)',id,clock(),action);
  }
  function sweep(){
    transaction(()=>{
      run('DELETE FROM sessions WHERE expires<=?',clock());
      run('DELETE FROM recovery WHERE expires<=?',clock());
      for(const c of all("SELECT * FROM cases WHERE escalated=0 AND due<=? AND status NOT IN ('Awaiting verification','Resolved','Closed')",clock())){
        run('UPDATE cases SET escalated=1 WHERE id=?',c.id);
        event(c.id,'system','Escalated to '+c.reviewer);
      }
    });
  }
  async function register(name,password,scope=null,secret=null){
    check(/^[a-z0-9_-]{3,40}$/.test(name));
    password=field(password,12,128);
    if(scope){
      const allowed=scope.startsWith('Contract · ')
        ? one("SELECT 1 FROM schemes WHERE 'Contract · '||id=? AND json_extract(data,'$.contract') IS NOT NULL",scope)
        : one('SELECT 1 FROM routes WHERE owner=? OR reviewer=? OR owner=?',scope,scope,
          scope.replace(/^(Inspection|Finance|Audit) · /,''));
      check(allowed && /^[a-f0-9]{40}$/.test(secret));
    }
    const salt=randomBytes(16), hash=await derive(password,salt);
    check(run('INSERT OR IGNORE INTO users(name,salt,hash,scope,secret) VALUES(?,?,?,?,?)',
      name,salt,hash,scope,secret).changes,'Name unavailable',409);
  }
  function verify(name){
    check(run('UPDATE users SET verified=1 WHERE name=? AND scope IS NULL',name).changes);
  }
  // Operator-only CLI. Never expose token issuance on the network.
  function issueRecovery(name){
    check(one('SELECT 1 FROM users WHERE name=? AND scope IS NULL',name),'Citizen account required');
    const code=randomBytes(24).toString('base64url');
    run('INSERT OR REPLACE INTO recovery VALUES(?,?,?)',name,digest(code),clock()+600000);
    return code;
  }
  async function api(path,b,key){
    if(path==='/reset-password'){
      const name=field(b.name,3,40),proof=digest(field(b.code,32,32)),password=field(b.password,12,128);
      check(one('SELECT 1 FROM recovery WHERE name=? AND digest=? AND expires>?',name,proof,clock()),'Invalid or expired recovery code',403);
      const salt=randomBytes(16),hash=await derive(password,salt);
      return transaction(()=>{
        check(run('DELETE FROM recovery WHERE name=? AND digest=? AND expires>?',name,proof,clock()).changes,'Invalid or expired recovery code',403);
        check(run('UPDATE users SET salt=?,hash=? WHERE name=? AND scope IS NULL',salt,hash,name).changes,'Citizen account required',403);
        run('DELETE FROM sessions WHERE name=?',name);
        return {changed:true};
      });
    }
    if(path==='/register'){
      check(Object.keys(b).every(k=>['name','password'].includes(k)));
      await register(field(b.name),b.password);
      return {registered:true};
    }
    if(path==='/login'){
      const u=one('SELECT * FROM users WHERE name=?',field(b.name));
      const hash=await derive(field(b.password,12,128),u?.salt??randomBytes(16));
      check(u && timingSafeEqual(hash,u.hash) && one('SELECT 1 FROM users WHERE name=? AND hash=?',u.name,u.hash),'Sign-in failed',401);
      if(u.scope){
        const step=Math.floor(clock()/30000);
        check(b.code===otp(u.secret,step) && run('UPDATE users SET lastStep=? WHERE name=? AND lastStep<?',step,u.name,step).changes,'Sign-in failed',401);
      }
      const token=randomBytes(32).toString('hex');
      run('INSERT INTO sessions VALUES(?,?,?)',digest(token),u.name,clock()+3600000);
      return {token};
    }
    const u=one('SELECT users.* FROM sessions JOIN users USING(name) WHERE key=? AND expires>?',key,clock());
    check(u,'Sign in again',401);
    if(path==='/logout'){run('DELETE FROM sessions WHERE key=?',key);return {};}
    if(path==='/password'){
      const current=field(b.current,12,128), next=field(b.next,12,128);
      check(current!==next,'Choose a different password');
      check(timingSafeEqual(await derive(current,u.salt),u.hash),'Current password incorrect',403);
      const salt=randomBytes(16),hash=await derive(next,salt);
      return transaction(()=>{
        check(one('SELECT 1 FROM sessions WHERE key=? AND expires>?',key,clock()),'Sign in again',401);
        check(run('UPDATE users SET salt=?,hash=? WHERE name=? AND hash=?',salt,hash,u.name,u.hash).changes,'Sign in again',401);
        run('DELETE FROM sessions WHERE name=?',u.name);
        run('DELETE FROM recovery WHERE name=?',u.name);
        return {changed:true};
      });
    }
    const routes=all('SELECT * FROM routes ORDER BY area,service')
      .filter(r=>fixtures || !r.area.startsWith('Demo '))
      .map(r=>({...mandates.find(m=>m.area===r.area && m.service===r.service),...r}));
    const level=levels.indexOf(b.level);
    const citizen=!u.scope;
    if(path==='/request-access'){
      check(citizen,'Citizen account required',403);
      const department=field(b.department);
      check(routes.some(r=>r.owner===department),'Unknown department');
      run('INSERT OR REPLACE INTO access_requests VALUES(?,?,?)',u.name,department,clock());
      return {requested:true};
    }
    if(path==='/proposal') return drafts.submit(u,b,routes);
    if(path==='/proposal-review') return drafts.decide(u,b);
    const hazards=['None reported','Open excavation','Unsafe road surface','Contaminated water','Other immediate danger'];
    const publicReplies=['Site inspection requested','Work crew dispatched','Repair scheduled','Further assessment needed','Work delayed pending materials'];
    if(path==='/desk'){
      const rows=all(`SELECT * FROM cases WHERE (author=? OR (private=0 AND ?=1)
        OR owner=? OR (escalated=1 AND reviewer=?)) ORDER BY created DESC,rowid DESC`,u.name,+citizen,u.scope,u.scope);
      const cases=rows.map(c=>{
        const mine=c.author===u.name;
        const votes=all('SELECT level,name FROM votes WHERE id=?',c.id);
        const {author,description,private:hidden,level:severity,...safe}=c;
        const index=sequence.indexOf(c.status);
        const actions=[];
        const task=one('SELECT * FROM tasks WHERE id=?',c.id);
        const responsible=c.owner===u.scope && (!task || task.assignee===u.name);
        const hazard=one('SELECT hazard FROM safety WHERE id=?',c.id)?.hazard;
        const route=routes.find(x=>x.area===c.area && x.service===c.service);
        const triage=route?.triage && c.owner===route.owner;
        if(responsible && index<4 && !triage) actions.push(sequence[index+1]);
        const participation=one('SELECT * FROM community WHERE id=? AND name=?',c.id,u.name);
        const affected=one('SELECT count(*) AS n FROM community WHERE id=? AND affected=1',c.id).n;
        const timeline=all('SELECT rowid AS seq,kind,at FROM updates WHERE id=? ORDER BY rowid',c.id);
        const latest=timeline.at(-1);
        const link=one('SELECT scheme,basis FROM links WHERE id=?',c.id);
        if(mine && index===4) actions.push('Resolved');
        if(mine && index===5) actions.push('Closed');
        if(mine && index>=4) actions.push('Reopen');
        return {...safe,mine,actions,private:!!hidden,description:mine||u.scope?description:null,
          hazard,canClaim:!!(responsible && !task && index<4 && !triage),
          canRelease:!!(task && index<4 && (task.assignee===u.name || (c.escalated && c.reviewer===u.scope))),
          assignedToMe:task?.assignee===u.name,
          recentSupport:one('SELECT count(*) n FROM reactions WHERE id=? AND at>=?',c.id,clock()-7*86400000).n,
          canReply:!!(responsible && index<4 && !triage && !hidden),
          timeline,updated:latest?.at??c.created,following:!!participation?.following,
          unread:!!participation?.following && latest?.seq>participation.seen,
          affected,alsoAffected:!!participation?.affected,canConfirm:!!(citizen && u.verified && !mine && !hidden && index<4),
          route,link:link?{scheme:link.scheme,...(u.scope||mine?{basis:link.basis}:{})}:null,canRoute:!!(triage && c.owner===u.scope),
          receipts:vault.list(c,u),canUpload:vault.enabled && index<4 && (mine || c.owner===u.scope || (citizen && !!u.verified && !hidden)),
          canLink:responsible && !triage && !link,
          history:mine||u.scope?all('SELECT action,note,at FROM events WHERE id=? ORDER BY rowid',c.id):[],
          votes:votes.length,canVote:!!(citizen && u.verified && !mine && !hidden && index<4 && !votes.some(v=>v.name===u.name)),
          ...priority(c,votes,index>=4?latest?.at??clock():clock(),affected,hazard)};
      });
      return {scope:u.scope,verified:!!u.verified,routes,levels,hazards,publicReplies,cases,region,finance,procurement,
        proposals:drafts.list(u),
        request:citizen?one('SELECT department,submitted FROM access_requests WHERE name=?',u.name):null,
        schemes:all('SELECT * FROM schemes').map(s=>projects.read(s,u))};
    }
    if(['/inspect','/finance','/review','/progress'].includes(path)){
      const scheme=one('SELECT * FROM schemes WHERE id=?',field(b.id));
      check(scheme,'Unknown project',404);
      return transaction(()=>{
        if(path==='/finance'){
          projects.accounts.submit(scheme,u,b);
          return {};
        }
        if(path==='/progress') projects.report(scheme,u,b);
        else if(path==='/inspect') projects.record(scheme,u,b);
        else {
          projects.accounts.decide(scheme,u,b);
          if(b.decision!=='Accepted') return {};
        }
        for(const x of all('SELECT id FROM links WHERE scheme=?',scheme.id))
          event(x.id,u.name,path==='/progress'?'Progress report submitted':path==='/inspect'?'Inspection recorded':'Financial statement updated');
        return {};
      });
    }
    if(path==='/cases'){
      check(citizen && level>=0 && typeof b.private==='boolean');
      check(b.hazard===undefined || hazards.includes(b.hazard));
      const hazard=b.hazard && b.hazard!==hazards[0]?b.hazard:null;
      const r=routes.find(x=>x.area===b.area && x.service===b.service);
      check(r,'No matching mandate');
      const description=field(b.description,10,1500);
      const duplicate=one("SELECT id FROM cases WHERE author=? AND area=? AND service=? AND lower(description)=lower(?) AND status!='Closed'",u.name,r.area,r.service,description);
      if(duplicate) return {...duplicate,duplicate:true};
      const id='PT-'+randomUUID(), now=clock();
      return transaction(()=>{
        run(`INSERT INTO cases(id,author,area,service,owner,reviewer,description,private,level,created,due,status)
          VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,id,u.name,r.area,r.service,r.owner,r.reviewer,description,+b.private,level,now,
          now+3600000*(level===3||hazard?Math.min(4,r.hours):r.hours),sequence[0]);
        if(hazard) run('INSERT INTO safety VALUES(?,?)',id,hazard);
        event(id,u.name,'Submitted');
        event(id,'system','Assigned to '+r.owner);
        run('INSERT INTO community(id,name,following,seen) VALUES(?,?,1,(SELECT max(rowid) FROM updates WHERE id=?))',id,u.name,id);
        return {id};
      });
    }
    const c=one('SELECT * FROM cases WHERE id=?',field(b.id));
    check(c && (c.author===u.name || (citizen && !c.private) || c.owner===u.scope ||
      (c.escalated && c.reviewer===u.scope)),'Unavailable',404);
    const index=sequence.indexOf(c.status);
    if(path==='/evidence'){
      check(index<4 && (c.author===u.name || c.owner===u.scope || (citizen && u.verified && !c.private)),'Upload unavailable',403);
      return transaction(()=>vault.accept(c,u,b));
    }
    if(path==='/follow'){
      check(citizen && typeof b.enabled==='boolean');
      run(`INSERT INTO community(id,name,following,seen) VALUES(?,?,?,coalesce((SELECT max(rowid) FROM updates WHERE id=?),0))
        ON CONFLICT(id,name) DO UPDATE SET following=excluded.following,seen=excluded.seen`,c.id,u.name,+b.enabled,c.id);
      return {};
    }
    if(path==='/affected'){
      check(citizen && u.verified && !c.private && c.author!==u.name && index<4,'Unavailable',403);
      check(typeof b.enabled==='boolean');
      run(`INSERT INTO community(id,name,affected) VALUES(?,?,?)
        ON CONFLICT(id,name) DO UPDATE SET affected=excluded.affected`,c.id,u.name,+b.enabled);
      return {};
    }
    const current=routes.find(r=>r.area===c.area && r.service===c.service);
    const task=one('SELECT * FROM tasks WHERE id=?',c.id);
    if(path==='/task'){
      check(index<4 && !current?.triage,'Inactive task',403);
      return transaction(()=>{
        if(b.claim===true){
          check(c.owner===u.scope,'Outside mandate',403);
          check(run('INSERT OR IGNORE INTO tasks VALUES(?,?,?)',c.id,u.name,clock()).changes,'Task already claimed',409);
          event(c.id,u.name,'Officer assigned');
        }else{
          check(b.claim===false && task && (task.assignee===u.name || (c.escalated && c.reviewer===u.scope)),'Release unavailable',403);
          run('DELETE FROM tasks WHERE id=?',c.id);
          event(c.id,u.name,'Returned to department queue',field(b.note,5));
        }
        return {};
      });
    }
    if(c.owner===u.scope && task) check(task.assignee===u.name,'Assigned to another officer',403);
    if(path==='/response'){
      check(!c.private && index<4 && !current?.triage && u.scope===c.owner,'Public response unavailable',403);
      check(publicReplies.includes(b.reply));
      return transaction(()=>{
        event(c.id,u.name,b.reply);
        return {};
      });
    }
    if(path==='/route'){
      check(current?.triage && c.owner===u.scope && index===0,'Routing unavailable',403);
      const target=routes.find(r=>r.area===b.area && r.service===c.service && !r.triage && r.source);
      check(target,'No supported service area');
      return transaction(()=>{
        run('UPDATE cases SET area=?,owner=?,reviewer=?,escalated=0,version=version+1 WHERE id=?',
          target.area,target.owner,target.reviewer,c.id);
        event(c.id,u.name,'Assigned to '+target.owner,field(b.note,10));
        return {};
      });
    }
    if(path==='/link'){
      check(c.owner===u.scope && !current?.triage,'Link unavailable',403);
      const scheme=one('SELECT * FROM schemes WHERE id=? AND owner=?',field(b.scheme),u.scope);
      check(scheme && JSON.parse(scheme.data).area===c.area && JSON.parse(scheme.data).service===c.service,'Scheme outside mandate');
      return transaction(()=>{
        check(run('INSERT OR IGNORE INTO links VALUES(?,?,?)',c.id,scheme.id,field(b.basis,10)).changes,'Already linked',409);
        event(c.id,u.name,'Project linked');
        return {};
      });
    }
    if(path==='/vote'){
      check(citizen && u.verified && !c.private && c.author!==u.name && index<4 && level>=0,'Support unavailable',403);
      return transaction(()=>{
        check(run('INSERT OR IGNORE INTO votes VALUES(?,?,?)',c.id,u.name,level).changes,'Already supported',409);
        run('INSERT INTO reactions VALUES(?,?,?)',c.id,u.name,clock());
        return {};
      });
    }
    check(path==='/action','Unknown route',404);
    check(c.version===b.version,'Refresh the case',409);
    const reopen=b.action==='Reopen';
    const allowed=index<4 ? u.scope===c.owner && b.action===sequence[index+1] :
      c.author===u.name && (reopen || (index<6 && b.action===sequence[index+1]));
    check(allowed && !current?.triage,'Action unavailable',403);
    const note=field(b.note,5,1000);
    if(index===3) check(/^REF-[A-Za-z0-9-]{3,60} .+/.test(note),'Enter REF-123 followed by inspection details');
    const route=routes.find(r=>r.area===c.area && r.service===c.service)
      ??one('SELECT * FROM routes WHERE area=? AND service=?',c.area,c.service);
    if(reopen) check(route && route.owner===c.owner,'Mandate requires review',409);
    return transaction(()=>{
      const urgent=c.level===3 || one('SELECT 1 FROM safety WHERE id=?',c.id);
      if(reopen) run('DELETE FROM tasks WHERE id=?',c.id);
      run('UPDATE cases SET status=?,version=version+1,due=?,escalated=? WHERE id=?',
        reopen?sequence[2]:b.action,reopen?clock()+3600000*(urgent?Math.min(4,route.hours):route.hours):c.due,reopen?0:c.escalated,c.id);
      event(c.id,u.name,b.action,note);
      return {};
    });
  }
  const limits=new Map();
  const assets=new Map([
    ['/','desk.html'],['/desk.js','desk.js'],['/navigation.js','navigation.js'],
    ['/styles.css','public/styles.css'],['/desk.css','desk.css'],['/stitch.css','stitch.css'],
    ['/portfolio.js','portfolio.js'],
    ['/guide.js','guide.js'],
    ...['inter.woff2','notonastaliqurdu.woff2','manrope.woff2','commissioner.woff2','symbols.ttf']
      .map(font=>['/fonts/'+font,'fonts/'+font])
  ]);
  const cache=new Map();
  for(const id of ['01','02','03','04']){
    const file='../paktransparent_flutter/assets/images/stitch-'+id+'.png';
    if(existsSync(new URL(file,import.meta.url))) assets.set('/guide/'+id+'.png',file);
  }
  const server=createServer(async(req,res)=>{
    const send=(status,data)=>{
      res.writeHead(status,{'Content-Type':'application/json'});
      res.end(JSON.stringify(data));
    };
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try{
      if(req.method==='GET' && req.url==='/public/finance'){
        return send(200,{finance,procurement});
      }
      if(req.method==='GET' && req.url==='/public/region')return send(200,region);
      if(req.method==='GET' && req.url==='/health'){
        return send(200,{ready:!!one('SELECT 1 FROM routes LIMIT 1')});
      }
      if(req.method==='GET' && /^\/guide\/0[1-4]\.png$/.test(req.url) && !assets.has(req.url)){
        res.writeHead(204);return res.end();
      }
      if(req.method==='GET' && assets.has(req.url)){
        const file=assets.get(req.url);
        const type=file.split('.').pop();
        const font=type==='woff2'||type==='ttf';
        res.setHeader('Content-Type',type==='png'?'image/png':font?'font/'+type:'text/'+({html:'html',css:'css',js:'javascript'})[type]+'; charset=utf-8');
        if(font) res.setHeader('Cache-Control','private, max-age=604800');
        if(!cache.has(file)) cache.set(file,readFileSync(new URL(file,import.meta.url)));
        return res.end(cache.get(file));
      }
      check(req.method==='POST' && /^application\/json(?:;|$)/i.test(req.headers['content-type']||''),'JSON POST required',415);
      const auth=['/login','/register','/password','/reset-password'].includes(req.url);
      const bucket=req.socket.remoteAddress+auth;
      let limit=limits.get(bucket);
      if(!limit || clock()>=limit.until) limits.set(bucket,limit={until:clock()+60000,n:0});
      check(++limit.n<=(auth?20:180),'Try again in one minute',429);
      let raw='';
      req.setEncoding('utf8');
      const key=digest(req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]||'');
      const upload=req.url==='/evidence';
      if(upload) check(one('SELECT 1 FROM sessions WHERE key=? AND expires>?',key,clock()),'Sign in again',401);
      const max=8192+(upload?16*1024*1024:0);
      check(!(Number(req.headers['content-length'])>max),'Too large',413);
      for await(const chunk of req){raw+=chunk;check(raw.length<=max,'Too large',413);}
      let b;
      try{b=JSON.parse(raw);}catch{check(false);}
      check(b && typeof b==='object' && !Array.isArray(b));
      send(200,await api(req.url,b,key));
    }catch(e){send(e.status||500,{error:e.status?e.message:'Request failed'});}
  });
  function publish(p){
    const id=field(p.id), owner=field(p.owner);
    check(one('SELECT 1 FROM routes WHERE owner=?',owner));
    const data={...assess(p),title:field(p.title),year:field(p.year),source:field(p.source),fund:field(p.fund),origin:'Manual · unverified'};
    Object.assign(data,projectFields(p));
    if(p.area || p.service){
      check(mandates.some(m=>!m.triage && m.owner===owner && m.area===p.area && m.service===p.service),'Invalid mandate');
      data.area=p.area;
      data.service=p.service;
    }
    check(run('INSERT OR IGNORE INTO schemes VALUES(?,?,?,?)',id,owner,JSON.stringify(data),clock()).changes,'Duplicate scheme');
  }
  return {server,db,sweep,register,verify,publish,vault,issueRecovery};
}

if(import.meta.main){
  const app=pilot();
  const [cmd,name,scope]=process.argv.slice(2);
  if(cmd==='officer'){
    check(scope && process.env.PT_SECRET);
    await app.register(field(name),process.env.PT_PASSWORD,scope,process.env.PT_SECRET);
  }else if(cmd==='verify') app.verify(field(name));
  else if(cmd==='recover') console.log(app.issueRecovery(field(name)));
  else if(cmd==='requests') console.table(app.db.prepare('SELECT * FROM access_requests ORDER BY submitted').all());
  else if(cmd==='publish') app.publish(JSON.parse(readFileSync(name,'utf8')));
  else if(cmd==='check-evidence') console.log('Chain head',app.vault.inspect());
  else{
    check(!cmd);
    if(app.vault.enabled) app.vault.inspect();
    app.sweep();
    setInterval(app.sweep,60000).unref();
    app.server.listen(3100,'127.0.0.1',()=>console.log('Local pilot http://127.0.0.1:3100'));
  }
}
