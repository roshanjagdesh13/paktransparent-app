// Preserve the original tab shell while keeping authority and data on the pilot API.
let afterLogin='dashboard', published, currentPage='dashboard';
const translated=(en,ur)=>document.documentElement.lang==='ur'?ur:en;
const tabs=document.querySelectorAll('.nav-tab');
const navigation=document.querySelector('.nav-scroll-wrapper');
function revealTab(tab){
  // Keep the original horizontal strip in view without scrolling the page.
  const bounds=navigation.getBoundingClientRect();
  const item=tab.getBoundingClientRect();
  if(item.left<bounds.left) navigation.scrollLeft+=item.left-bounds.left;
  else if(item.right>bounds.right) navigation.scrollLeft+=item.right-bounds.right;
}
navigation.querySelector('.active')?.setAttribute('aria-current','page');
navigation.addEventListener('keydown',event=>{
  if(event.altKey||event.metaKey||event.ctrlKey||event.shiftKey) return;
  const visible=Array.from(tabs).filter(tab=>!tab.hidden)
    .sort((a,b)=>Number(getComputedStyle(a).order)-Number(getComputedStyle(b).order));
  const index=visible.indexOf(event.target);
  if(index<0) return;
  const step=document.documentElement.dir==='rtl'?-1:1;
  let next;
  switch(event.key){
    case 'Home': next=0; break;
    case 'End': next=visible.length-1; break;
    case 'ArrowRight': next=index+step; break;
    case 'ArrowLeft': next=index-step; break;
    default: return;
  }
  event.preventDefault();
  const tab=visible[(next+visible.length)%visible.length];
  tab.focus({preventScroll:true});
  revealTab(tab);
});
function node(root,tag,cls,text=''){
  const element=add(root,tag,text);
  element.className=cls;
  return element;
}
function navigate(page,keepFilters=false){
  if(['updates','profile','report','community','my-reports','government','audit'].includes(page)&&!data){
    afterLogin=page;
    page='access';
  }
  if(data?.scope && page==='report') page='community';
  if(!data?.scope && ['government','audit'].includes(page)) page='dashboard';
  if(page==='access' && data) page='dashboard';
  if(page!=='reset') el('resetPassword').reset();
  if(!['recover','reset'].includes(page)) el('recover').reset();
  if(currentPage==='report' && page!=='report') clearReview();
  if(currentPage==='access'&&page!=='access'){el('login').reset();loginMode()}
  if(page!=='register')el('register').reset();
  el('receipt').hidden=true;
  currentPage=page;
  if(page==='map') loadProjectMap();
  if(page==='projects' && !keepFilters) filterProjects();
  const id=page==='my-reports'?'community':page;
  document.querySelectorAll('.tab-panel').forEach(section=>section.classList.toggle('active',section.id==='tab-'+id));
  tabs.forEach(tab=>{
    const active=tab.dataset.tab===page;
    tab.classList.toggle('active',active);
    if(active){
      tab.setAttribute('aria-current','page');
      revealTab(tab);
    }else tab.removeAttribute('aria-current');
  });
  if(id==='community' && data){
    el('communityHeading').hidden=page==='my-reports';
    el('mineHeading').hidden=page!=='my-reports';
    if(!keepFilters){
      el('filter').value=page==='my-reports'?'My reports':'Latest';
      el('area').selectedIndex=0;
      el('search').value='';
    }
    render();
  }
  if(!keepFilters) window.scrollTo(0,0);
}
function projectRows(records){
  const f=records.finance;
  return [
    ...f.federal.projects.map(p=>({...p,target:p.id,tag:'PSDP '+f.year,label:'Annual allocation',amount:p.allocated})),
    {...records.procurement,target:records.procurement.id,tag:'Tender',label:'Engineer’s estimate',amount:records.procurement.estimate},
    ...(records.schemes||[]).map(s=>({...s.data,id:s.id,target:'scheme-'+s.id,owner:s.owner,tag:s.data.origin,label:'Approved',amount:s.data.approved}))
  ];
}
const modal=el('projectDetailModal');
modal.querySelector('.modal-close').onclick=()=>modal.close();
modal.onclick=e=>{
  const box=modal.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom) modal.close();
};
function jump(id){
  const dest=el(id);
  if(!dest) return;
  if(dest.closest('#records')){
    el('modalProjectCode').textContent=dest.querySelector('small').textContent;
    el('modalProjectTitle').textContent=dest.querySelector('h3').textContent;
    el('projectDetailModalBody').replaceChildren(...Array.from(dest.children).slice(2).map(x=>x.cloneNode(true)));
    modal.showModal();
    modal.scrollTop=0;
    return;
  }
  if(dest.closest('#tab-projects')){
    resetProjectFilters();
    filterProjects();
    navigate('projects');
  }else if(dest.closest('#tab-community')) navigate('community');
  else if(dest.closest('#tab-analytics')) navigate('analytics');
  const target=el(id);
  if(target){
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  }
}
function projectCard(root,p){
  const card=node(root,'div','project-card');
  const head=node(card,'div','project-card-header');
  const title=add(head,'div','');
  node(title,'h4','project-card-title',p.title);
  node(title,'div','project-card-code',[p.id,p.area||p.district||p.year].filter(Boolean).join(' • '));
  node(node(head,'div','project-card-badges'),'span','badge badge-green',p.tag);
  node(card,'p','project-card-desc',p.owner);
  const stats=node(card,'div','project-budget-stats');
  for(const [key,value] of [[p.label,p.amount],['Actual expenditure',p.spent]]){
    const row=node(stats,'div','budget-stat-row');
    node(row,'span','budget-stat-label',key);
    node(row,'span','budget-stat-val',value==null?translated('Unavailable','نامعلوم'):money(value));
  }
  const footer=node(card,'div','project-card-footer');
  node(footer,'button','btn btn-sm btn-outline',translated('View Details →','تفصیل دیکھیں')).onclick=()=>jump(p.target);
}
let filters={};
function resetProjectFilters(){
  filters={};
  el('projectQuery').value='';
  el('sortProjects').selectedIndex=0;
  el('projectFilters').reset();
}
el('showFilters').onclick=()=>{
  if(!published) return;
  const form=el('projectFilters');
  for(const key of ['owner','tag']){
    const select=form.elements[key];
    select.replaceChildren(new Option(translated('All','تمام'),''));
    for(const value of new Set(projectRows(published).map(p=>p[key]).filter(Boolean))) select.add(new Option(value,value));
  }
  for(const key of ['owner','tag','min','max']) form.elements[key].value=filters[key]||'';
  form.elements.max.setCustomValidity('');
  el('filters').showModal();
};
el('projectFilters').oninput=e=>e.currentTarget.elements.max.setCustomValidity('');
el('projectFilters').onreset=e=>e.currentTarget.elements.max.setCustomValidity('');
el('projectFilters').onsubmit=e=>{
  e.preventDefault();
  const values=Object.fromEntries(new FormData(e.target));
  if(values.max && +values.max<+values.min){
    e.target.elements.max.setCustomValidity('Maximum must be at least the minimum');
    e.target.reportValidity();
    return;
  }
  filters=values;
  el('filters').close();
  filterProjects();
};
el('closeFilters').onclick=()=>el('filters').close();
el('sortProjects').onchange=filterProjects;
el('showDocuments').onclick=()=>{
  if(!published)return;
  const root=el('sources');
  root.replaceChildren();
  const f=published.finance;
  for(const p of [f,f.federal,...f.federal.projects,published.procurement]){
    if(p.source) source(root,p.source,p.title||p.origin);
  }
  el('documents').showModal();
};
el('closeDocs').onclick=()=>el('documents').close();
function filterProjects(){
  if(!published) return;
  const query=el('projectQuery').value.toLowerCase().trim();
  const grid=el('directory');
  grid.replaceChildren();
  const rows=projectRows(published);
  const order=el('sortProjects').value;
  if(order==='title') rows.sort((a,b)=>a.title.localeCompare(b.title));
  if(order==='largest'||order==='smallest')rows.sort((a,b)=>(a.amount-b.amount)*(order==='largest'?-1:1));
  for(const p of rows){
    const match=(!filters.owner||filters.owner===p.owner)&&(!filters.tag||filters.tag===p.tag)&&
      (!filters.min||p.amount>=+filters.min)&&(!filters.max||p.amount<=+filters.max)&&[p.id,p.title,p.owner,p.district,p.area,p.tag].join(' ').toLowerCase().includes(query);
    if(match) projectCard(grid,p);
    if(el(p.target)) el(p.target).hidden=!match;
  }
  el('resultCount').textContent=translated('Peshawar','پشاور')+' · '+grid.children.length+' / '+rows.length;
  if(!grid.children.length){
    add(grid,'p',translated('No projects match filters.','کوئی منصوبہ نہیں ملا۔'));
    add(grid,'button',translated('Clear filters','فلٹر ہٹائیں')).onclick=()=>{resetProjectFilters();filterProjects()};
  }
}
function compare(){
  const root=el('comparison');
  root.replaceChildren();
  for(const id of ['left','right']){
    const record=published.finance.federal.rows.find(x=>x.title===el(id).value);
    if(!record) continue;
    const card=node(root,'article','card compare-col-card');
    add(card,'h3',record.title);
    add(card,'small',published.finance.federal.period+' · Federal PSDP');
    for(const key of ['allocated','authorized','spent']){
      const line=node(card,'div','budget-stat-row');
      add(line,'span',key);
      add(line,'strong',record[key]===null?'Unavailable':money(record[key]));
    }
    if(record.spent!=null){
      const line=add(card,'label',(100*record.spent/record.allocated).toFixed(2)+'% spent');
      const bar=add(line,'progress','');
      bar.max=record.allocated;
      bar.value=record.spent;
    }
    source(card,published.finance.federal.source,'Statement ↗');
  }
}
const compact=n=>'PKR '+(n/1e9).toLocaleString('en',{maximumFractionDigits:2})+'B';
function chart(id,period,rows,key,total){
  const root=el(id);
  root.replaceChildren();
  for(const row of rows){
    const item=node(root,'div','chart-bar-item');
    const label=node(item,'div','chart-bar-label');
    add(label,'span',row.title);
    const amount=row[key];
    if(amount==null){
      add(label,'span',translated('Unavailable','نامعلوم'));
      continue;
    }
    const percent=amount/total*100;
    add(label,'span',compact(amount)+' · '+percent.toFixed(1)+'%').dir='ltr';
    node(node(item,'div','chart-bar-track'),'div','chart-bar-track-fill').style.width=percent+'%';
  }
  add(root,'small',period+' · '+money(total));
}
let mapRegion;
async function loadProjectMap(){
  const root=el('projectMap'),list=el('mapResults');
  root.replaceChildren();
  list.replaceChildren();
  if(!published)return;
  try{
    if(!mapRegion){
      const response=await fetch('/public/region');
      if(!response.ok)throw Error();
      mapRegion=await response.json();
    }
    if(currentPage!=='map')return;
    const projects=projectRows(published);
    const areas=new Set(mapRegion.anchors.map(a=>a[0]));
    const view=(name)=>{
      list.replaceChildren();
      const rows=projects.filter(p=>name?p.area===name:!areas.has(p.area));
      add(list,'h3',name||translated('Without locality coordinates','مقام کی تفصیل موجود نہیں'));
      if(!rows.length)add(list,'p',translated('No matching projects.','کوئی منصوبہ نہیں ملا۔'));
      for(const p of rows){
        const open=node(list,'button','btn btn-outline',p.title);
        open.onclick=()=>jump(p.target);
      }
      if(name)add(list,'button',translated('Other locations','دیگر مقامات')).onclick=()=>view(null);
    };
    root.replaceChildren();
    for(const [name,lat,lon] of mapRegion.anchors){
      const marker=add(root,'button',name+' · '+projects.filter(p=>p.area===name).length);
      marker.style.left=((lon-71.425)/0.29*100)+'%';
      marker.style.top=((34.15-lat)/0.23*100)+'%';
      marker.onclick=()=>view(name);
    }
    view(null);
  }catch{
    add(root,'button',translated('Retry map','دوبارہ کوشش')).onclick=loadProjectMap;
  }
}
function drawDashboard(records){
  published=records;
  if(currentPage==='map') loadProjectMap();
  el('work').hidden=!records.schemes;
  const f=records.finance, total=f.federal.rows[0], projects=projectRows(records);
  const metrics=el('totals');
  metrics.replaceChildren();
  const panel=el('allocation');
  panel.replaceChildren();
  const pct=total.allocated ? 100*total.spent/total.allocated : null;
  const label=node(panel,'div','summary-label');
  add(label,'span',translated('Federal PSDP allocation','وفاقی ترقیاتی بجٹ')+' · '+f.year);
  if(pct!==null) add(label,'b',pct.toFixed(1)+'% '+translated('used','استعمال')).dir='ltr';
  node(panel,'strong','amount',compact(total.allocated)).dir='ltr';
  const bar=add(panel,'progress','');
  bar.max=100;
  if(pct!==null) bar.value=pct;
  bar.setAttribute('aria-label',translated('Budget used','بجٹ کا استعمال'));
  const balances=node(panel,'div','balances');
  for(const [title,amount] of [[translated('Total expenditure','کل اخراجات'),total.spent],[translated('Remaining allocation','باقی مختص رقم'),total.allocated-total.spent]]){
    const column=add(balances,'div','');
    add(column,'span',title);
    add(column,'strong',compact(amount)).dir='ltr';
  }
  add(panel,'small',f.federal.period);
  const values=[
    [translated('Public projects','عوامی منصوبے'),f.federal.projects.length],
    [translated('Tender estimates','تخمینے'),records.procurement?1:0],
    [translated('Local schemes','مقامی منصوبے'),records.schemes?.length??'—'],
    [translated('Visible reports','شکایات'),records.cases?.length??'—']
  ];
  for(const [title,value] of values){
    const item=node(metrics,'div','kpi-card');
    add(item,'strong',value);
    add(item,'span',title);
  }
  const grid=el('featuredProjectsGrid');
  grid.replaceChildren();
  projects.slice(0,3).forEach(p=>projectCard(grid,p));
  el('examples').replaceChildren();
  for(const p of f.federal.projects){
    node(el('examples'),'button','btn btn-outline btn-sm',p.id).type='button';
    el('examples').lastChild.onclick=()=>{el('projectCode').value=p.id;el('lookup').requestSubmit()};
  }
  budget(records);
  chart('provincialBars',f.year,f.rows.filter(r=>r.parent==='kp'),'amount',f.rows[0].amount);
  chart('sectorBars',f.federal.period,f.federal.rows.filter(r=>r.parent===total.title),'spent',total.spent);
  filterProjects();
  for(const id of ['left','right']){
    const previous=el(id).value;
    const agencies=f.federal.rows.filter(r=>['Federal ministries','Corporations'].includes(r.parent)).map(x=>x.title);
    options(el(id),agencies);
    el(id).value=previous||agencies[id==='left'?0:1];
  }
  compare();
  el('insights').replaceChildren();
  for(const scheme of records.schemes||[]){
    const box=node(el('insights'),'div','ai-card');
    add(box,'h3',scheme.data.title);
    add(box,'p','Recorded work '+scheme.data.physical.toFixed(1)+'% · spend '+scheme.data.financial.toFixed(1)+'%');
    for(const alert of scheme.data.alerts) add(box,'p',alert);
    node(box,'button','btn btn-outline','Inspect figures').onclick=()=>jump('scheme-'+scheme.id);
  }
  if(!el('insights').children.length) add(el('insights'),'p','No linked measurement and expenditure records are available for comparison.');
  el('audit').replaceChildren();
  for(const c of records.cases||[]){
    for(const h of c.history){
      const entry=node(el('audit'),'div','audit-entry');
      const meta=node(entry,'div','audit-meta-row');
      node(meta,'span','audit-action-tag',h.action);
      add(meta,'time',date(h.at)).dateTime=new Date(h.at).toISOString();
      add(entry,'bdi',c.id);
    }
  }
  if(!el('audit').children.length) add(el('audit'),'p','No visible case events.');
  filterAudit();
  for(const tab of tabs){
    if(tab.classList.contains('gov-only-tab')) tab.hidden=!records.scope;
    if(['report','my-reports'].includes(tab.dataset.tab)) tab.hidden=!!records.scope;
  }
}
async function showPublic(){
  if(published){
    const {finance,procurement}=published;
    drawDashboard({finance,procurement});
    return;
  }
  try{
    const r=await fetch('/public/finance');
    if(!r.ok) throw Error();
    const records=await r.json();
    el('offline').hidden=true;
    if(!data) drawDashboard(records);
  }catch{
    if(!data){
      el('offline').hidden=false;
      el('featuredProjectsGrid').replaceChildren();
      node(el('featuredProjectsGrid'),'button','btn btn-outline','Retry loading public records').onclick=showPublic;
    }
  }
}
document.addEventListener('click',e=>{
  const link=e.target.closest('[data-tab],[data-go],a[href^="#"]');
  if(!link) return;
  e.preventDefault();
  message('');
  if(link.classList.contains('search-link')){
    navigate('projects');
    el('projectQuery').focus();
    return;
  }
  if(link.hash) jump(decodeURIComponent(link.hash.slice(1)));
  else{
    if(link.dataset.go==='access') afterLogin='dashboard';
    navigate(link.dataset.tab||link.dataset.go);
  }
});
el('langToggleBtn').onclick=()=>{
  const urdu=document.documentElement.lang!=='ur';
  document.documentElement.lang=urdu?'ur':'en';
  document.documentElement.dir=urdu?'rtl':'ltr';
  el('langToggleBtn').textContent=urdu?'English':'اردو';
  document.querySelectorAll('[data-en][data-ur]').forEach(x=>x.textContent=urdu?x.dataset.ur:x.dataset.en);
  if(published) drawDashboard(published);
  const active=navigation.querySelector('.active');
  if(active) revealTab(active);
};
el('left').onchange=el('right').onchange=compare;
el('projectQuery').oninput=filterProjects;
// Optional on-device decoding. Only catalogue IDs are accepted, never URLs.
if(window.BarcodeDetector && window.createImageBitmap){
  BarcodeDetector.getSupportedFormats().then(formats=>{
    if(!formats.includes('qr_code')) return;
    el('chooseCode').hidden=false;
    el('manualHint').hidden=true;
  }).catch(()=>{ /* Manual entry remains available. */ });
}
el('chooseCode').onclick=()=>el('codePhoto').click();
el('codePhoto').onchange=async e=>{
  const file=e.target.files[0];
  e.target.value='';
  if(!file) return;
  if(file.size>10*1024*1024) return message('Choose a photo under 10 MB.');
  let image;
  try{
    image=await createImageBitmap(file);
    const codes=await new BarcodeDetector({formats:['qr_code']}).detect(image);
    if(currentPage!=='scanner') return;
    if(codes.length!==1) return message('Choose a photo with one clear QR code.');
    el('projectCode').value=codes[0].rawValue;
    el('lookup').requestSubmit();
  }catch{
    if(currentPage==='scanner') message('Could not read this photo. Enter the project ID.');
  }finally{image?.close()}
};
bind(el('lookup'),'submit',e=>{
  const id=e.target.elements.code.value.trim();
  const match=published&&projectRows(published).find(p=>p.id.toLowerCase()===id.toLowerCase());
  if(match) jump(match.target);
  else message('No matching project ID in this catalogue.');
});
const topbar=document.querySelector('.top-bar');
new ResizeObserver(()=>document.documentElement.style.setProperty('--bar-height',topbar.offsetHeight+'px')).observe(topbar);
showPublic();

function filterAudit(){
  const query=el('auditSearch').value.trim().toLowerCase();
  for(const row of el('audit').children) row.hidden=!row.textContent.toLowerCase().includes(query);
}
el('auditSearch').oninput=filterAudit;
function renderUpdates(){
  const root=el('updateFeed');
  root.replaceChildren();
  const feed=data.cases.filter(c=>c.following||c.mine||c.assignedToMe).sort((a,b)=>b.updated-a.updated);
  el('updates').classList.toggle('has-unread',feed.some(c=>c.unread));
  for(const c of feed){
    const item=node(root,'article','card');
    add(item,'small',date(c.updated)+' · '+c.id);
    add(item,'h3',c.service+' · '+c.area);
    add(item,'p',c.timeline.at(-1)?.kind||c.status);
    const button=add(item,'button',translated('View report','شکایت دیکھیں'));
    button.onclick=()=>{
      navigate(c.mine?'my-reports':'community');
      el('search').value=c.id;
      render();
      el('cases').scrollIntoView({block:'start'});
    };
    if(c.unread&&!data.scope)command(item,translated('Mark read','پڑھ لیا'),'follow',{id:c.id,enabled:true});
  }
  if(!feed.length)add(root,'p',translated('No updates yet. Follow a report for updates.','ابھی کوئی نئی اطلاع نہیں۔'));
}
el('updates').onclick=()=>navigate('updates');
window.addEventListener('offline',()=>el('offline').hidden=false);
window.addEventListener('online',async()=>{
  if(el('offline').hidden)return;
  try{
    // Leave draft forms untouched when connectivity returns.
    const response=await fetch('/health',{cache:'no-store'});
    if(response.ok&&(await response.json()).ready&&navigator.onLine){
      el('offline').hidden=true;
      if(!data&&!published)await showPublic();
    }
  }catch{
    // The network is back but the pilot server is still unavailable.
  }
});
bind(el('retryConnection'),'click',async()=>{
  if(data)return refresh();
  published=null;
  await showPublic();
});

el('accountLanguage').onclick=()=>el('langToggleBtn').click();
document.querySelector('.switch-language').onclick=()=>el('langToggleBtn').click();
el('reduceMotion').onchange=e=>document.documentElement.classList.toggle('reduce-motion',e.target.checked);
