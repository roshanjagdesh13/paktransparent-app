const el=id=>document.getElementById(id);
const date=t=>new Date(t).toLocaleString();
let token='', data;
function add(parent,tag,text){
  const child=document.createElement(tag);
  if(tag==='button') child.className='btn btn-primary';
  if(tag==='article') child.className='card';
  if(['input','select','textarea'].includes(tag)) child.className='form-control';
  child.textContent=text;
  parent.append(child);
  return child;
}
function message(text){
  el('notice').textContent=text;
  if(text) el('notice').scrollIntoView({block:'nearest'});
}
function reset(){
  data=null;
  token='';
  el('exit').hidden=true;
  el('enter').hidden=false;
  el('scope').textContent='Guest';
  el('accountAlias').textContent=el('accountRole').textContent='';
  afterLogin='dashboard';
  el('report').reset();
  el('receipt').hidden=true;
  el('receiptId').textContent='';
  clearReview();
  el('changePassword').reset();
  el('requested').textContent='';
  el('department').replaceChildren();
  el('search').value='';
  el('cases').replaceChildren();
  el('schemes').replaceChildren();
  el('budget').replaceChildren();
  el('map').replaceChildren();
  el('mapResults').replaceChildren();
  el('projectMap').replaceChildren();
  el('queue').replaceChildren();
  el('proposalDesk').replaceChildren();
  el('metrics').replaceChildren();
  el('oversight').hidden=true;
  el('govOfficialDept').textContent='';
  el('portfolioTitle').textContent='';
  el('otherAreas').replaceChildren();
  el('filter').selectedIndex=0;
  el('audit').replaceChildren();
  el('auditSearch').value='';
  el('updateFeed').replaceChildren();
  el('updates').classList.remove('has-unread');
  el('stats').textContent='';
  resetProjectFilters();
  el('filters').querySelectorAll('select').forEach(select=>select.replaceChildren());
  showPublic();
  navigate('dashboard');
}
async function post(path,body={}){
  const session=token;
  const response=await fetch('/'+path,{method:'POST',headers:{
    'Content-Type':'application/json',Authorization:'Bearer '+token
  },body:JSON.stringify(body)}).catch(error=>{el('offline').hidden=false;throw error});
  el('offline').hidden=true;
  const result=await response.json();
  if(session!==token) throw Error('Session changed. Please refresh.');
  if(response.status===401 && session) reset();
  if(!response.ok) throw Error(result.error);
  return result;
}
function bind(element,event,fn){
  element.addEventListener(event,async e=>{
    e.preventDefault();
    message('');
    try{await fn(e);}catch(error){message(error.message);}
  });
}
function options(select,values){
  select.replaceChildren(...values.map(v=>new Option(v,v)));
}
function attachment(card,c){
  const details=add(card,'details','');
  add(details,'summary','Contribute site evidence');
  add(details,'p','Test media only. Originals stay in encrypted quarantine and do not establish completed work.');
  const form=add(details,'form','');
  const file=add(add(form,'label','JPEG up to 4 MiB or MP4 up to 12 MiB'),'input','');
  file.type='file';
  file.accept='image/jpeg,video/mp4';
  file.required=true;
  const when=add(add(form,'label','Capture time · local'),'input','');
  when.type='datetime-local';
  when.required=true;
  const point=add(add(form,'label','Optional latitude, longitude'),'input','');
  const upload=add(form,'button','Submit to quarantine');
  const progress=add(form,'progress','');
  progress.hidden=true;
  progress.setAttribute('aria-label','Uploading evidence');
  bind(form,'submit',async()=>{
    if(upload.disabled)return;
    const selected=file.files[0];
    if(selected.size>12*1024*1024) throw Error('File exceeds 12 MiB');
    if(selected.type==='image/jpeg'&&selected.size>4*1024*1024)throw Error('JPEG exceeds 4 MiB');
    progress.hidden=false;
    upload.disabled=true;
    try{
    const content=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(',')[1]);
      reader.onerror=()=>reject(Error('Could not read file'));
      reader.readAsDataURL(selected);
    });
    const parts=point.value.trim().split(',');
    if(point.value.trim() && (parts.length!==2 || parts.some(v=>!v.trim()))) throw Error('Enter both coordinates');
    await post('evidence',{id:c.id,content,captured:new Date(when.value).getTime(),
      gps:point.value.trim()?parts.map(Number):null});
    await refresh();
    }finally{progress.hidden=true;upload.disabled=false}
  });
}
function command(card,label,path,body){
  const button=add(card,'button',label);
  button.className='btn btn-outline';
  bind(button,'click',async()=>{await post(path,body);await refresh();});
}
function source(card,url,text){
  const a=add(card,'a',text);
  a.href=url;
  a.target='_blank';
  a.rel='noopener noreferrer';
}
function assign(card,c){
  const candidates=c.canRoute?data.routes.filter(r=>r.service===c.service && r.source && !r.triage).map(r=>r.area):
    data.schemes.filter(s=>s.owner===c.owner && s.data.area===c.area && s.data.service===c.service).map(s=>s.id);
  if(!candidates.length) return;
  const form=add(card,'form','');
  const choice=add(add(form,'label',c.canRoute?'Confirmed service area':'Matching scheme ID'),'select','');
  options(choice,candidates);
  const basis=add(add(form,'label','Reference confirming match · no personal details'),'input','');
  basis.required=true;
  basis.minLength=10;
  add(form,'button',c.canRoute?'Confirm jurisdiction':'Link project');
  bind(form,'submit',async()=>{
    await post(c.canRoute?'route':'link',{id:c.id,area:choice.value,scheme:choice.value,note:basis.value,basis:basis.value});
    await refresh();
  });
}
const money=v=>'PKR '+v.toLocaleString('en-PK');
function workReport(card,s){
  for(const r of s.reports) add(card,'div',date(r.at)+' · '+r.source+' reported '+r.percent+'% · '+r.document);
  const p=s.data;
  const review=add(card,'details','');
  add(review,'summary','How recorded work compares with expenditure');
  add(review,'p','Spend less recorded advances / approved cost · '+p.comparison.adjustedSpendPct.toFixed(1)+'% · '+p.comparison.financialDocument);
  add(review,'p','Recorded work · '+p.physical.toFixed(1)+'% · '+(p.comparison.reference||'Initial manual quantities'));
  add(review,'p','Adjusted spending minus recorded work · '+p.comparison.adjustedGap.toFixed(1)+' percentage points. Review advances, payment dates and procurement before drawing conclusions.');
  for(const item of p.outstanding) add(review,'div',item.name+' · '+Number(item.remaining.toFixed(3))+' '+item.unit+' remaining · '+item.points.toFixed(1)+' points');
  if(!s.reportAs) return;
  const form=add(card,'form','');
  add(form,'h3','Submit '+s.reportAs+' progress');
  const value=add(add(form,'label','Cumulative percentage · unverified'),'input','');
  value.type='number';value.required=true;value.min=0;value.max=100;value.step='any';
  const document=add(add(form,'label','Public report reference'),'input','');
  document.required=true;document.minLength=5;
  add(form,'button','Record reported progress');
  bind(form,'submit',async()=>{
    await post('progress',{id:s.id,percent:value.valueAsNumber,document:document.value,
      seq:s.reports.filter(r=>r.source===s.reportAs).length});
    await refresh();
  });
}
function statement(card,s){
  const {accepted,canReview,canSubmit,pending,seq}=s.ledger;
  const fields=['revised','released','committed','spent','advance'];
  for(const record of [...accepted,...(pending?[pending]:[])]){
    const panel=add(card,'details','');
    panel.open=!record.decision;
    add(panel,'summary',(record.decision||'Pending review')+' · '+record.document+' · '+date(record.at));
    for(const k of fields) add(panel,'div',k+' · '+money(record.balances[k]));
  }
  if(!canSubmit && !canReview) return;
  const form=add(card,'form','');
  add(form,'h3',canSubmit?'Submit cumulative balances':'Review statement for display');
  if(canSubmit){
    for(const k of fields){
      const input=add(add(form,'label',k+' · total PKR'),'input','');
      input.name=k;input.required=true;input.type='number';input.min=0;
    }
    const document=add(add(form,'label','Public statement reference'),'input','');
    document.name='document';document.required=true;document.minLength=5;
  }else{
    const decision=add(add(form,'label','Decision · local review only'),'select','');
    decision.name='decision';options(decision,['Returned','Accepted']);
    const note=add(add(form,'label','Reason for decision'),'input','');
    note.name='note';note.required=true;note.minLength=8;
  }
  add(form,'button',canSubmit?'Submit for review':'Save decision');
  bind(form,'submit',async()=>{
    const body=Object.fromEntries(new FormData(form));
    if(canSubmit) for(const k of fields) body[k]=Number(body[k]);
    await post(canSubmit?'finance':'review',{...body,id:s.id,seq});
    await refresh();
  });
}
function budget(records=data,root=el('budget')){
  root.replaceChildren();
  const {finance:f,procurement:p}=records;
  const federal=f.federal;
  add(root,'h3','Federal development programme · '+f.year);
  add(root,'p',federal.period+' · '+federal.origin+'. Selected agencies only. Authorization does not confirm a cash release. Keep federal and KP totals separate.');
  const choose=add(add(root,'label','Explore a federal organization'),'select','');
  options(choose,federal.rows.map(r=>r.title));
  const summary=add(root,'article','');
  function showAgency(){
    summary.replaceChildren();
    const r=federal.rows[choose.selectedIndex];
    add(summary,'h3',[r.parent,r.title].filter(Boolean).join(' → '));
    for(const key of ['allocated','authorized','spent']){
      const line=add(summary,'label',key+' · '+(r[key]===null?'Unavailable':money(r[key])));
      if(r[key]!=null){
        const bar=add(line,'progress','');
        bar.max=r.allocated;
        bar.value=r[key];
      }
    }
    add(summary,'p','Releases and commitments unavailable in this statement.');
  }
  choose.onchange=showAgency;
  showAgency();
  source(root,federal.source,'Read federal expenditure summary ↗');
  const projectsLink=add(root,'button','Peshawar · selected federal projects →');
  projectsLink.dataset.go='projects';
  const recordsRoot=el('records');
  recordsRoot.replaceChildren();
  for(const project of federal.projects){
    const item=add(recordsRoot,'article','');
    item.id=project.id;
    add(item,'small',project.id+' · '+project.origin);
    add(item,'h3',project.title);
    add(item,'p','Federal PSDP → '+project.owner+' → '+project.district);
    add(item,'p',project.approval+' · Total cost '+money(project.cost));
    add(item,'strong',f.year+' allocation · '+money(project.allocated));
    add(item,'p','Estimated expenditure to 30 June 2026 · '+money(project.priorEstimate));
    add(item,'p','Current releases, commitments, expenditure and physical completion unavailable.');
    source(item,project.source,'Open scheme row ↗');
  }
  add(root,'h3','Khyber Pakhtunkhwa');
  add(root,'p',f.year+' · '+f.origin+' · Budget figures, not payments. Expand a row to inspect its components.');
  function flow(parent,row){
    const children=f.rows.filter(x=>x.parent===row.id);
    const panel=add(parent,children.length?'details':'article','');
    add(panel,children.length?'summary':'strong',row.title+' · '+money(row.amount));
    if(row.parent){
      const total=f.rows.find(x=>x.id===row.parent).amount;
      const bar=add(add(panel,'label',(100*row.amount/total).toFixed(2)+'% of parent'),'progress','');
      bar.max=total;
      bar.value=row.amount;
    }
    if(row.id==='kp') panel.open=true;
    if(row.id==='special') add(panel,'p','Selected sector only. Other sectors are omitted.');
    children.forEach(child=>flow(panel,child));
  }
  flow(root,f.rows[0]);
  source(root,f.source,'Open provincial budget abstract ↗');
  const card=add(recordsRoot,'article','');
  card.id=p.id;
  add(card,'small','PESHAWAR · PROCUREMENT');
  add(card,'h3',p.title);
  add(card,'p',p.owner+' · '+p.origin+' · Bid deadline '+p.bidDeadline);
  add(card,'strong','Engineer’s estimate · '+money(p.estimate));
  add(card,'p','Funding link, allocation, approval, award, releases, commitments, expenditure and completion unknown. Excluded from budget totals.');
  source(card,p.source,'Read invitation for bids ↗');
}
function mapView(){
  const root=el('map'),others=el('otherAreas');
  root.replaceChildren();
  others.replaceChildren();
  const anchors=data.region.anchors;
  const names=new Set(anchors.map(a=>a[0]));
  const offMap=[...new Set(data.routes.map(r=>r.area))].filter(area=>!names.has(area));
  for(const [name,lat,lon] of [...anchors,...offMap.map(x=>[x])]){
    const count=data.cases.filter(c=>!c.private && c.area===name).length;
    const button=add(lat?root:others,'button',name+' · '+count);
    if(lat){
      button.style.left=((lon-71.425)/0.29*100)+'%';
      button.style.top=((34.15-lat)/0.23*100)+'%';
    }
    button.onclick=()=>{
      el('area').value=name;
      el('filter').selectedIndex=0;
      el('search').value='';
      navigate('community',true);
      el('area').scrollIntoView({block:'center'});
    };
  }
}
function portfolio(){
  const {scope,cases,schemes}=data;
  el('oversight').hidden=!scope;
  if(!scope) return;
  el('govOfficialDept').textContent=scope;
  const cards=el('metrics'), queue=el('queue');
  cards.replaceChildren();
  queue.replaceChildren();
  const metric=(title,value)=>{
    const item=add(cards,'article','');
    add(item,'strong',value);
    add(item,'div',title);
  };
  const role=['Inspection','Finance','Audit','Contract'].find(k=>scope.startsWith(k+' · '));
  el('portfolioTitle').textContent=role?role+' workload':'Department workload';
  const owner=role?scope.slice(role.length+3):scope;
  const owned=schemes.filter(s=>role==='Contract'?s.reportAs==='contractor':s.owner===owner);
  if(!role){
    const pending=cases.filter(c=>!['Awaiting verification','Resolved','Closed'].includes(c.status));
    const closed=cases.filter(c=>['Resolved','Closed'].includes(c.status));
    const responses=cases.map(c=>{
      const at=c.timeline.find(h=>h.kind==='Acknowledged')?.at;
      return at==null?null:(at-c.created)/3600000;
    }).filter(h=>h!==null);
    metric('Active',pending.length);
    metric('Overdue',pending.filter(c=>c.due<=Date.now()).length);
    metric('Critical',pending.filter(c=>c.priority==='Critical').length);
    metric('Resolved share',cases.length?Math.round(100*closed.length/cases.length)+'%':'—');
    metric('First response',responses.length?(responses.reduce((a,b)=>a+b,0)/responses.length).toFixed(1)+' h':'—');
    add(queue,'p','Current visible cases only. Resolved share includes closed cases. Mean time to first acknowledgment uses '+responses.length+' recorded responses. Reopened cases count as active.');
    for(const c of pending.sort((a,b)=>a.due-b.due).slice(0,5)){
      const link=add(queue,'a',c.priority+' · '+c.area+' / '+c.service+' · '+date(c.due));
      link.href='#'+c.id;
      link.onclick=()=>{
        el('filter').selectedIndex=el('area').selectedIndex=0;
        el('search').value='';
        render();
      };
    }
  }
  if(role || owned.length){
    metric('Local schemes',owned.length);
    metric('Review signals',owned.reduce((n,s)=>n+s.data.alerts.length,0));
    if(role==='Finance' || role==='Audit') metric('Awaiting review',owned.filter(s=>s.ledger.pending).length);
    if(role==='Inspection') metric('Without inspection',owned.filter(s=>!s.history.length).length);
    for(const s of owned){
      const link=add(queue,'a',s.data.title+' · '+(s.ledger.canReview?'Review balances':s.canInspect?'Record measurements':s.ledger.canSubmit?'Submit statement':'Open monitoring record'));
      link.href='#scheme-'+encodeURIComponent(s.id);
      for(const alert of s.data.alerts) add(queue,'div',alert);
    }
  }
}
function render(){
  const root=el('cases');
  root.replaceChildren();
  const view=el('filter').value;
  const rows=data.cases.filter(c=>!el('area').selectedIndex || c.area===el('area').value);
  rows.sort((a,b)=>view==='Most supported'?b.votes-a.votes:b.updated-a.updated);
  if(view==='Trending this week') rows.sort((a,b)=>b.recentSupport-a.recentSupport);
  for(const c of rows){
    if(view==='Trending this week' && !c.recentSupport) continue;
    if(view==='My reports' && !c.mine) continue;
    if(view==='Critical' && c.priority!=='Critical') continue;
    if(view==='Recently resolved' && !['Resolved','Closed'].includes(c.status)) continue;
    if(view==='Following' && !c.following || view==='Unread' && !c.unread) continue;
    if(view==='My tasks' && !c.assignedToMe && !c.canRoute && !c.canRelease && !(c.mine&&c.actions.length)) continue;
    if(![c.id,c.area,c.service,c.status,c.priority,c.owner].join(' ').toLowerCase().includes(el('search').value.trim().toLowerCase())) continue;
    const card=add(root,'article','');
    card.id=c.id;
    const header=node(card,'header','report-heading');
    const title=add(header,'div','');
    add(title,'h4',c.service+' / '+c.area);
    node(title,'small','report-reference','Report #'+c.id+(c.private?' · Restricted':'')+(c.mine?' · Yours':''));
    const tags=node(header,'div','report-tags');
    const urgent=['Critical','High'].includes(c.priority);
    const statusColor=['Resolved','Closed'].includes(c.status)?'green':
      c.status==='Rejected'?'red':c.status==='Assigned'?'yellow':'blue';
    node(tags,'span','badge badge-'+(urgent?'red':'yellow'),c.priority+' severity');
    node(tags,'span','badge badge-'+statusColor,c.status);
    add(card,'p',c.owner+' · Due '+date(c.due)+(c.escalated?' · Escalated to '+c.reviewer:''));
    add(card,'p',c.reason+' · '+c.votes+' supporting · '+c.affected+' also affected');
    if(c.route?.triage) add(card,'p','Ownership pending. Confirm the asset or service boundary before assigning work.');
    if(c.route?.checkCoverage) add(card,'p','Confirm WSSP coverage before field work.');
    if(c.route?.source) source(card,c.route.source,'Routing source ↗');
    if(c.route?.related) add(card,'a','Related tender · funding unconfirmed').href='#'+c.route.related;
    if(c.route?.project) add(card,'a','View related scheme · repair funding unconfirmed').href='#'+c.route.project;
    if(c.link) add(card,'a','Linked project · '+(c.link.basis||c.link.scheme)).href='#scheme-'+encodeURIComponent(c.link.scheme);
    for(const receipt of c.receipts) add(card,'p',receipt.kind+' · Quarantined · '+date(receipt.received)+' · '+receipt.ref);
    if(c.canUpload) attachment(card,c);
    if(c.canRoute || c.canLink) assign(card,c);
    if(view==='Trending this week') add(card,'p',c.recentSupport+' verified votes in the past seven days');
    if(c.canClaim) command(card,'Assign to me','task',{id:c.id,claim:true});
    if(c.canRelease){
      const form=add(card,'form','');
      const note=add(add(form,'label','Reason to return to queue'),'input','');
      note.required=true; note.minLength=5;
      add(form,'button','Release assignment');
      bind(form,'submit',async()=>{
        await post('task',{id:c.id,claim:false,note:note.value});
        await refresh();
      });
    }
    if(c.canReply){
      const form=add(card,'form','');
      const reply=add(add(form,'label','Public response · visible to other citizens'),'select','');
      options(reply,data.publicReplies);
      add(form,'button','Publish local update');
      bind(form,'submit',async()=>{
        await post('response',{id:c.id,reply:reply.value});
        await refresh();
      });
    }
    if(!data.scope){
      if(c.unread) command(card,'Mark update read','follow',{id:c.id,enabled:true});
      command(card,c.following?'Unfollow':'Follow','follow',{id:c.id,enabled:!c.following});
      if(c.canConfirm) command(card,c.alsoAffected?'Withdraw affected status':'I am affected','affected',{id:c.id,enabled:!c.alsoAffected});
    }
    if(!c.history.length) for(const h of c.timeline) add(card,'div',date(h.at)+' · '+h.kind);
    if(c.description) add(card,'p',c.description);
    if(c.history.length){
      const list=add(card,'ol','');
      for(const h of c.history) add(list,'li',date(h.at)+' · '+h.action+' '+h.note);
    }
    if(!c.canVote && !c.actions.length) continue;
    const form=add(card,'form','');
    const select=add(add(form,'label',c.canVote?'Severity':'Next action'),'select','');
    options(select,c.canVote?data.levels:c.actions);
    let note;
    if(!c.canVote){
      note=add(add(form,'label',c.status==='In progress'?'Inspection reference and details (REF-123 …)':'Response or reason'),'textarea','');
      note.required=true;
      note.minLength=5;
      note.maxLength=1000;
    }
    add(form,'button',c.canVote?'Support issue':'Record decision');
    bind(form,'submit',async()=>{
      await post(c.canVote?'vote':'action',{id:c.id,version:c.version,level:select.value,action:select.value,note:note?.value});
      await refresh();
    });
  }
  if(!root.children.length) add(root,'p','No matching reports.');
}
async function refresh(){
  const first=!data;
  data=await post('desk');
  el('exit').hidden=false;
  el('enter').hidden=true;
  el('scope').textContent=data.scope||(data.verified?'Verified citizen':'Citizen');
  el('accountRole').textContent=el('scope').textContent;
  el('requestAccess').hidden=!!data.scope;
  if(!data.scope){
    options(el('department'),[...new Set(data.routes.map(r=>r.owner))].sort());
    el('requested').textContent=data.request?translated('Requested · ','درخواست · ')+data.request.department:'';
    if(data.request) el('department').value=data.request.department;
  }
  el('accountReports').hidden=!!data.scope;
  el('intake').hidden=!!data.scope||!!pendingReport;
  if(first){
    options(el('area'),['All locations',...new Set(data.routes.map(r=>r.area))]);
    options(el('report').elements.route,data.routes.map(r=>r.area+' / '+r.service));
    options(el('report').elements.level,data.levels);
    options(el('report').elements.hazard,data.hazards);
  }
  const rows=data.cases;
  el('stats').textContent=rows.length+' visible · '+rows.filter(c=>c.actions.length||c.canRoute).length+' awaiting your action · '+rows.filter(c=>c.escalated).length+' escalated · '+rows.filter(c=>c.unread).length+' unread';
  render();
  mapView();
  portfolio();
  renderPortfolio();
  renderUpdates();
  drawDashboard(data);
  const root=el('schemes');
  root.replaceChildren();
  if(!data.schemes.length) add(root,'p','No local measurement records supplied. Official programme allocations appear above.');
  for(const s of data.schemes){
    const p=s.data, card=add(root,'article','');
    card.id='scheme-'+s.id;
    add(card,'small',p.origin+' · '+date(s.ledger.accepted.at(-1)?.reviewed??s.updated));
    add(card,'h3',p.title+' / '+s.id);
    add(card,'p',[p.year,p.fund,s.owner,p.source].join(' · '));
    for(const k of ['original','revised','approved','released','committed','spent','advance','remaining'])
      add(card,'div',k+' · PKR '+p[k].toLocaleString('en-PK'));
    for(const key of ['contractorName','contract','boq','specification','deadline']) if(p[key]) add(card,'p',key+' · '+p[key]);
    for(const [label,value] of Object.entries(p.progress)){
      if(value===null){add(card,'div',label+' · unavailable');continue;}
      const bar=add(add(card,'label',label+' '+value.toFixed(1)+'%'),'progress','');
      bar.max=100;
      bar.value=value;
    }
    for(const i of p.items) add(card,'div',i.name+' · '+i.verified+' / '+i.target+' '+i.unit+' · '+i.weight+'% weight · '+i.record);
    for(const alert of p.alerts) add(card,'p','Review only · '+alert);
    workReport(card,s);
    statement(card,s);
    for(const h of s.history) add(card,'div',date(h.at)+' · Inspection '+h.revision+' · '+h.physical.toFixed(1)+'%');
    if(s.canInspect){
      const form=add(card,'form','');
      add(form,'h3','Record cumulative inspection quantities');
      const inputs=p.items.map(i=>{
        const box=add(add(form,'label',i.name+' ('+i.unit+')'),'input','');
        box.type='number'; box.min=0; box.max=i.target; box.step='any'; box.required=true;
        return box;
      });
      const reference=add(add(form,'label','Public measurement book reference'),'input','');
      reference.required=true;
      add(form,'button','Save inspection');
      bind(form,'submit',async()=>{
        await post('inspect',{id:s.id,revision:s.history.length,reference:reference.value,quantities:inputs.map(i=>i.valueAsNumber)});
        await refresh();
      });
    }
  }
}
bind(el('requestAccess'),'submit',async()=>{
  await post('request-access',{department:el('department').value});
  await refresh();
});
bind(el('recover'),'submit',()=>navigate('reset'));
bind(el('resetPassword'),'submit',async e=>{
  const {password,confirm}=Object.fromEntries(new FormData(e.target));
  if(password!==confirm) return message(translated('Passwords do not match','پاس ورڈ مختلف ہیں'));
  await post('reset-password',{...Object.fromEntries(new FormData(el('recover'))),password});
  navigate('access');
  message(translated('Password updated. Sign in again.','پاس ورڈ تبدیل ہوگیا۔ دوبارہ داخل ہوں۔'));
});
function loginMode(official=false,verify=false){
  el('citizenMode').setAttribute('aria-pressed',String(!official));
  el('officialMode').setAttribute('aria-pressed',String(official));
  el('restrictedAccess').hidden=!official;
  el('registerMode').hidden=official;
  el('credentials').hidden=verify;
  el('challenge').hidden=!verify;
  const code=el('login').elements.code;
  code.disabled=!verify;
  code.value='';
  const primary=el('signIn');
  primary.dataset.en=verify?'Verify':'Sign in';
  primary.dataset.ur=verify?'تصدیق':'داخل ہوں';
  primary.textContent=translated(primary.dataset.en,primary.dataset.ur);
  if(verify)code.focus();
}
el('officialMode').onclick=()=>loginMode(true);
el('citizenMode').onclick=()=>loginMode(false);
el('editLogin').onclick=()=>loginMode(true);
el('registerMode').onclick=()=>navigate('register');
el('cancelRegister').onclick=()=>navigate('access');
bind(el('register'),'submit',async e=>{
  const {name,password,confirm}=Object.fromEntries(new FormData(e.target));
  if(password!==confirm)return message(translated('Passwords do not match','پاس ورڈ مختلف ہیں'));
  await post('register',{name,password});
  e.target.reset();
  await startSession(name,password);
});
bind(el('login'),'submit',async e=>{
  const {name,password,code}=Object.fromEntries(new FormData(e.target));
  if(!el('restrictedAccess').hidden && el('challenge').hidden)return loginMode(true,true);
  await startSession(name,password,code);
});
async function startSession(name,password,code){
  token=(await post('login',{name,password,code})).token;
  el('login').reset();
  await refresh();
  el('accountAlias').textContent=name;
  navigate(data.scope?'government':afterLogin);
}
let pendingReport;
function clearReview(){
  pendingReport=null;
  el('reviewReport').hidden=true;
  el('reportSummary').replaceChildren();
  el('intake').hidden=!!data?.scope;
}
el('editReport').onclick=()=>{
  clearReview();
  el('report').elements.description.focus();
};
bind(el('report'),'submit',e=>{
  const f=e.target.elements;
  const {area,service}=data.routes[f.route.selectedIndex];
  pendingReport={area,service,description:f.description.value,level:f.level.value,hazard:f.hazard.value,private:f.private.checked};
  const summary=el('reportSummary');
  summary.replaceChildren();
  for(const [label,value] of [
    [translated('Location and service','مقام اور خدمت'),area+' · '+service],
    [translated('Severity','شدت'),pendingReport.level],
    [translated('Immediate risk','فوری خطرہ'),pendingReport.hazard],
    [translated('Privacy','رازداری'),pendingReport.private?translated('Restricted','محدود'):translated('Shared metadata · private notes','عوامی معلومات · نجی تفصیل')],
    [translated('Summary','خلاصہ'),pendingReport.description]
  ]){
    add(summary,'dt',label);
    add(summary,'dd',value);
  }
  el('intake').hidden=true;
  el('reviewReport').hidden=false;
  el('editReport').focus();
});
bind(el('reviewReport'),'submit',async e=>{
  if(!pendingReport) return;
  const buttons=e.target.querySelectorAll('button');
  if(buttons[0].disabled) return;
  buttons.forEach(b=>b.disabled=true);
  let r;
  try{r=await post('cases',pendingReport)}
  finally{buttons.forEach(b=>b.disabled=false)}
  clearReview();
  el('report').reset();
  el('search').value='';
  el('intake').open=false;
  el('filter').selectedIndex=el('area').selectedIndex=0;
  await refresh();
  navigate('my-reports');
  el('receipt').hidden=false;
  el('receiptTitle').textContent=r.duplicate?translated('Existing report','موجودہ شکایت'):translated('Report Submitted','شکایت جمع ہوگئی');
  el('receiptId').textContent=r.id;
});
el('trackReceipt').onclick=()=>{
  const id=el('receiptId').textContent;
  navigate('my-reports');
  el('search').value=id;
  render();
  el('cases').scrollIntoView({block:'start'});
};
bind(el('exit'),'click',async()=>{try{await post('logout');}finally{reset();}});
bind(el('refresh'),'click',refresh);
bind(el('refreshAudit'),'click',refresh);
bind(el('refreshUpdates'),'click',refresh);
bind(el('changePassword'),'submit',async e=>{
  await post('password',Object.fromEntries(new FormData(e.target)));
  reset();
  navigate('access');
  message(translated('Password updated. Sign in again.','پاس ورڈ تبدیل ہوگیا۔ دوبارہ داخل ہوں۔'));
});
el('search').oninput=render;
el('area').onchange=render;
el('filter').onchange=()=>{
  const view=el('filter').value;
  const mine=view==='My reports' && !data.scope;
  if(mine!==(currentPage==='my-reports')){
    return navigate(mine?'my-reports':'community',true);
  }
  render();
};
