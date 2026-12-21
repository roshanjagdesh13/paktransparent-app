import {createCipheriv,createHash,createHmac,randomBytes,randomUUID} from 'node:crypto';
import {check,field} from './domain.mjs';

// Opaque quarantine only. No original file is ever served by a web route.
export function quarantine(db,keyHex,clock){
  const key=/^[0-9a-f]{64}$/i.test(keyHex??'')?Buffer.from(keyHex,'hex'):null;
  db.exec(`CREATE TABLE IF NOT EXISTS evidence(
    ref TEXT PRIMARY KEY,caseId REFERENCES cases(id),author REFERENCES users(name),
    scheme TEXT,kind TEXT,received INTEGER,fingerprint TEXT,nonce BLOB,tag BLOB,payload BLOB,
    seal TEXT, UNIQUE(caseId,fingerprint)
  );
  CREATE INDEX IF NOT EXISTS evidence_case ON evidence(caseId);`);
  const latest=()=>db.prepare("SELECT seal FROM evidence ORDER BY rowid DESC LIMIT 1").get()?.seal??'';
  function seal(row,previous){
    const {ref,caseId,author,scheme,kind,received,fingerprint,nonce,tag,payload}=row;
    return createHmac('sha256',key).update('evidence-v1').update(JSON.stringify(
      [previous,ref,caseId,author,scheme,kind,received,fingerprint])).update(nonce).update(tag).update(payload).digest('hex');
  }
  function inspect(){
    check(key,'Evidence key missing',503);
    let previous='';
    for(const row of db.prepare('SELECT * FROM evidence ORDER BY rowid').iterate()){
      check(seal(row,previous)===row.seal,'Evidence integrity check failed',409);
      previous=row.seal;
    }
    return previous;
  }
  function accept(c,u,b){
    check(key,'No quarantine key configured',503);
    const encoded=field(b.content,16,16*1024*1024);
    const bytes=Buffer.from(encoded,'base64');
    check(bytes.toString('base64')===encoded,'Invalid file encoding');
    const jpeg=bytes.subarray(0,3).toString('hex')==='ffd8ff' && bytes.subarray(-2).toString('hex')==='ffd9';
    const mp4=bytes.toString('ascii',4,8)==='ftyp' && ['isom','mp41','mp42','avc1'].includes(bytes.toString('ascii',8,12));
    check(jpeg||mp4,'Use JPEG or MP4');
    check(bytes.length<=(jpeg?4:12)*1024*1024,'File exceeds size limit',413);
    const received=clock();
    check(Number.isSafeInteger(b.captured) && b.captured>=946684800000 && b.captured<=received+300000,'Invalid capture time');
    const gps=b.gps??null;
    if(gps!==null) check(Array.isArray(gps) && gps.length===2 && gps.every(Number.isFinite) &&
      Math.abs(gps[0])<=90 && Math.abs(gps[1])<=180,'Invalid coordinates');
    check(db.prepare('SELECT count(*) n FROM evidence WHERE caseId=? AND author=?').get(c.id,u.name).n<10,'Contribution limit',429);
    const scheme=db.prepare('SELECT scheme FROM links WHERE id=?').get(c.id)?.scheme??null;
    const ref=randomUUID(),nonce=randomBytes(12);
    const cipher=createCipheriv('aes-256-gcm',key,nonce);
    cipher.setAAD(Buffer.from(ref));
    const payload=Buffer.concat([cipher.update(JSON.stringify({captured:b.captured,gps,content:encoded})),cipher.final()]);
    const row={ref,caseId:c.id,author:u.name,scheme,kind:jpeg?'JPEG':'MP4',received,
      fingerprint:createHash('sha256').update(bytes).digest('hex'),nonce,tag:cipher.getAuthTag(),payload};
    const first=db.prepare('SELECT * FROM evidence ORDER BY rowid LIMIT 1').get();
    if(first) check(seal(first,'')===first.seal,'Wrong evidence key or damaged store',503);
    const signature=seal(row,latest());
    const inserted=db.prepare('INSERT OR IGNORE INTO evidence VALUES(?,?,?,?,?,?,?,?,?,?,?)')
      .run(ref,c.id,u.name,scheme,row.kind,received,row.fingerprint,nonce,row.tag,payload,signature);
    check(inserted.changes,'File already attached',409);
    return {ref,status:'Quarantined'};
  }
  function list(c,u){
    return db.prepare(`SELECT ref,kind,received,scheme FROM evidence WHERE caseId=? AND
      (author=? OR ?=1) ORDER BY rowid`).all(c.id,u.name,+(u.scope===c.owner));
  }
  return {enabled:!!key,accept,list,inspect};
}
