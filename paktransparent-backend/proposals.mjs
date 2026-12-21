import {check,field} from './domain.mjs';

function date(value){
  check(typeof value==='string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value,'Invalid date');
  return value;
}

export function proposals(db,clock){
  db.exec(`
    CREATE TABLE IF NOT EXISTS proposals(
      id INTEGER PRIMARY KEY, owner TEXT NOT NULL, author TEXT NOT NULL REFERENCES users(name),
      payload TEXT NOT NULL, submitted INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'Pending',
      reviewer TEXT REFERENCES users(name), reviewed INTEGER, note TEXT);
    CREATE INDEX IF NOT EXISTS proposal_owner ON proposals(owner,submitted);
  `);
  const ownerOf=u=>u.scope?.replace(/^Audit · /,'');
  const authorized=u=>!!u.scope && db.prepare('SELECT 1 FROM routes WHERE owner=?').get(ownerOf(u));
  function list(u){
    if(!authorized(u)) return [];
    return db.prepare('SELECT id,payload,submitted,state,reviewed,note FROM proposals WHERE owner=? ORDER BY id DESC')
      .all(ownerOf(u)).map(({payload,...row})=>({...row,...JSON.parse(payload)}));
  }
  function submit(u,b,routes){
    check(authorized(u) && u.scope===ownerOf(u),'Department access required',403);
    const route=routes.find(r=>r.owner===u.scope && !r.triage && r.area===b.area && r.service===b.service);
    check(route,'Outside department mandate',403);
    const item={title:field(b.title,3,120),description:field(b.description,10,1000),
      area:route.area,service:route.service,budget:b.budget,fund:field(b.fund,3,120),
      start:date(b.start),deadline:date(b.deadline),contractor:field(b.contractor,2,120),
      reference:field(b.reference,3,200)};
    check(Number.isSafeInteger(item.budget)&&item.budget>0,'Enter a positive whole amount');
    check(item.deadline>=item.start,'Completion date precedes start date');
    const payload=JSON.stringify(item);
    const result=db.prepare(`INSERT INTO proposals(owner,author,payload,submitted)
      SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM proposals WHERE owner=? AND payload=? AND state='Pending')`)
      .run(u.scope,u.name,payload,clock(),u.scope,payload);
    check(result.changes,'Already pending',409);
    return {id:result.lastInsertRowid};
  }
  function decide(u,b){
    check(authorized(u) && u.scope.startsWith('Audit · '),'Audit access required',403);
    check(Number.isSafeInteger(b.id)&&['Returned','Approved'].includes(b.decision));
    const result=db.prepare(`UPDATE proposals SET state=?,reviewer=?,reviewed=?,note=?
      WHERE id=? AND state='Pending' AND owner=? AND author<>?`)
      .run(b.decision,u.name,clock(),field(b.note,8,500),b.id,ownerOf(u),u.name);
    check(result.changes,'No pending proposal in this scope',409);
    return {decision:b.decision};
  }
  return {list,submit,decide};
}
