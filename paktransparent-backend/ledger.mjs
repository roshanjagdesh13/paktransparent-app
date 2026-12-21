import {field,check} from './domain.mjs';

const keys=['revised','released','committed','spent','advance'];
export function ledger(db,clock){
  db.exec(`CREATE TABLE IF NOT EXISTS returns_log(
    scheme REFERENCES schemes(id),seq INTEGER,author REFERENCES users(name),at INTEGER,
    document TEXT,balances TEXT,decision TEXT,reviewer REFERENCES users(name),reviewed INTEGER,
    note TEXT,PRIMARY KEY(scheme,seq),UNIQUE(scheme,document)
  )`);
  function view(row,user){
    const submit=user.scope==='Finance · '+row.owner;
    const review=user.scope==='Audit · '+row.owner;
    const rows=db.prepare('SELECT seq,at,document,balances,decision,reviewed FROM returns_log WHERE scheme=? ORDER BY seq')
      .all(row.id).map(x=>({...x,balances:JSON.parse(x.balances)}));
    const accepted=rows.filter(x=>x.decision==='Accepted');
    const pending=rows.at(-1)?.decision==null?rows.at(-1):null;
    return {accepted,pending:(submit||review)?pending:null,canSubmit:submit&&!pending,
      canReview:review&&!!pending,seq:submit||review?rows.length:null};
  }
  function submit(row,user,b){
    const state=view(row,user);
    check(state.canSubmit,'Finance submission unavailable',403);
    check(state.seq===b.seq,'Refresh the ledger',409);
    const values={};
    for(const k of keys){
      check(Number.isSafeInteger(b[k]) && b[k]>=0,'Invalid '+k);
      values[k]=b[k];
    }
    check(values.advance<=values.spent,'Advance must be part of expenditure');
    const result=db.prepare('INSERT OR IGNORE INTO returns_log(scheme,seq,author,at,document,balances) VALUES(?,?,?,?,?,?)')
      .run(row.id,b.seq+1,user.name,clock(),field(b.document,5,180),JSON.stringify(values));
    check(result.changes,'Document already submitted',409);
  }
  function decide(row,user,b){
    check(view(row,user).canReview,'Audit review unavailable',403);
    check(['Accepted','Returned'].includes(b.decision) && Number.isSafeInteger(b.seq));
    check(db.prepare(`UPDATE returns_log SET decision=?,reviewer=?,reviewed=?,note=?
      WHERE scheme=? AND seq=? AND author<>? AND decision IS NULL`).run(
      b.decision,user.name,clock(),field(b.note,8),row.id,b.seq,user.name).changes,'Refresh the ledger',409);
  }
  return {view,submit,decide};
}
