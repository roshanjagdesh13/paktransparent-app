import {check,field,assess} from './domain.mjs';
import {ledger} from './ledger.mjs';

export function projectFields(p){
  const extra={};
  for(const k of ['planned','contractor','government']){
    if(p[k]!=null){
      check(Number.isFinite(p[k]) && p[k]>=0 && p[k]<=100,'Invalid '+k);
      extra[k]=p[k];
    }
  }
  for(const k of ['specification','contract','boq','contractorName']){
    if(p[k]!=null) extra[k]=field(p[k]);
  }
  if(p.deadline!=null){
    check(/^\d{4}-\d{2}-\d{2}$/.test(p.deadline) && Number.isFinite(Date.parse(p.deadline)) &&
      new Date(p.deadline).toISOString().slice(0,10)===p.deadline,'Invalid completion date');
    extra.deadline=p.deadline;
  }
  return extra;
}

export function monitor(db,clock){
  const accounts=ledger(db,clock);
  db.exec(`CREATE TABLE IF NOT EXISTS inspections(
    scheme REFERENCES schemes(id),revision INTEGER,author REFERENCES users(name),at INTEGER,
    reference TEXT,measurements TEXT,PRIMARY KEY(scheme,revision),UNIQUE(scheme,reference)
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS progress_reports(
    scheme REFERENCES schemes(id),source TEXT,seq INTEGER,author REFERENCES users(name),
    at INTEGER,percent REAL,document TEXT,PRIMARY KEY(scheme,source,seq),UNIQUE(scheme,source,document)
  )`);
  function reportingRole(row,u,p){
    if(u.scope===row.owner) return 'government';
    if(p.contract && u.scope==='Contract · '+row.id) return 'contractor';
    return null;
  }
  function read(row,u){
    const ledgerView=accounts.view(row,u);
    const initial=JSON.parse(row.data);
    const p={...initial,...ledgerView.accepted.at(-1)?.balances};
    const reports=db.prepare('SELECT source,seq,at,percent,document FROM progress_reports WHERE scheme=? ORDER BY rowid')
      .all(row.id);
    for(const r of reports) p[r.source]=r.percent;
    const reportAs=reportingRole(row,u,p);
    const history=db.prepare('SELECT revision,at,measurements FROM inspections WHERE scheme=? ORDER BY revision')
      .all(row.id).map(h=>({...h,...JSON.parse(h.measurements),measurements:undefined}));
    const latest=history.at(-1);
    const result=assess({...p,items:latest?.items??p.items});
    const {alerts,physical}=result;
    if(p.deadline && clock()>Date.parse(p.deadline+'T23:59:59.999+05:00') && physical<100)
      alerts.push('Deadline passed · inspect outstanding items and approved extensions');
    if(p.original && p.revised>1.2*p.original) alerts.push('Revision above 20% · check variation approvals');
    if(p.planned-physical>15) alerts.push('Behind plan by over 15 points · request recovery schedule');
    for(const k of ['contractor','government']){
      if(Math.abs(p[k]-physical)>15) alerts.push(k+' report differs by over 15 points · reconcile measurement records');
    }
    const progress={planned:p.planned??null,contractor:p.contractor??null,government:p.government??null,
      ai:null,certified:null,recorded:physical,financial:result.financial};
    const previous=ledgerView.accepted.at(-2)?.balances??initial;
    if(p.spent<previous.spent || p.released<previous.released)
      alerts.push('Cumulative amount decreased · reconcile corrections or reversals');
    const outstanding=result.items.filter(i=>i.verified<i.target).map(i=>({
      name:i.name,unit:i.unit,remaining:i.target-i.verified,
      points:i.weight*(1-i.verified/i.target)
    })).sort((a,b)=>b.points-a.points);
    const comparison={
      adjustedSpendPct:100*(p.spent-p.advance)/p.approved,
      adjustedGap:100*(p.spent-p.advance)/p.approved-physical,
      reference:latest?.items[0].record??null,
      financialDocument:ledgerView.accepted.at(-1)?.document??p.source
    };
    return {...row,data:{...p,...result,progress,outstanding,comparison},reports,reportAs,history,ledger:ledgerView,
      canInspect:!!p.boq && !!p.specification && u.scope==='Inspection · '+row.owner};
  }
  function report(row,u,b){
    const source=reportingRole(row,u,JSON.parse(row.data));
    check(source,'Progress reporting unavailable',403);
    check(Number.isFinite(b.percent) && b.percent>=0 && b.percent<=100);
    const {n}=db.prepare('SELECT count(*) n FROM progress_reports WHERE scheme=? AND source=?').get(row.id,source);
    check(n===b.seq,'Refresh the reports',409);
    check(db.prepare('INSERT OR IGNORE INTO progress_reports VALUES(?,?,?,?,?,?,?)').run(
      row.id,source,n+1,u.name,clock(),b.percent,field(b.document,5,180)).changes,'Duplicate progress reference',409);
  }
  function record(row,u,b){
    const s=read(row,u);
    check(s.canInspect,'Inspection unavailable',403);
    check(b.revision===s.history.length,'Refresh project',409);
    check(Array.isArray(b.quantities) && b.quantities.length===s.data.items.length);
    const reference=field(b.reference,5,120);
    const items=s.data.items.map((i,j)=>({...i,verified:b.quantities[j],record:reference}));
    const {physical}=assess({...s.data,items});
    check(db.prepare('INSERT OR IGNORE INTO inspections VALUES(?,?,?,?,?,?)').run(row.id,b.revision+1,u.name,
      clock(),reference,JSON.stringify({physical,items})).changes,'Duplicate inspection reference',409);
  }
  return {read,record,report,accounts};
}
