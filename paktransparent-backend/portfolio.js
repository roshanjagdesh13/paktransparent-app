// Department proposals are private until separately published as measured schemes.
function renderPortfolio(){
  const root=el('proposalDesk');
  root.replaceChildren();
  if(!data?.scope) return;
  const routes=data.routes.filter(r=>!r.triage&&r.owner===data.scope);
  const rows=data.proposals;
  const audit=data.scope.startsWith('Audit · ');
  if(!routes.length&&!audit&&!rows.length) return;
  const en=translated;
  const head=node(root,'div','section-header');
  add(head,'h2',audit?en('Budget Approvals','بجٹ کی منظوری'):en('Project Management','منصوبوں کا انتظام'));
  if(routes.length) add(head,'button',en('+ Create','نیا منصوبہ')).onclick=()=>proposalForm(root,routes);
  if(!rows.length) add(root,'p',en('No proposals yet.','ابھی کوئی تجویز نہیں۔'));
  const search=add(root,'input','');
  search.type='search';
  search.placeholder=en('Search projects or contractors','منصوبے یا ٹھیکیدار تلاش کریں');
  search.setAttribute('aria-label',search.placeholder);
  search.hidden=!rows.length;
  const list=add(root,'div','');
  function draw(){
    list.replaceChildren();
    const results=rows.filter(r=>[r.title,r.contractor,r.area,r.state].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()));
    for(const r of results){
      const card=add(list,'article','');
      node(card,'span','badge badge-'+(r.state==='Approved'?'green':r.state==='Pending'?'yellow':'red'),r.state);
      add(card,'small',' #'+r.id+' · '+r.service);
      add(card,'h3',r.title);
      add(card,'p',r.area+' · '+r.fund);
      add(card,'strong',money(r.budget));
      const detail=add(card,'details','');
      add(detail,'summary',en('Project Administration','منصوبے کی تفصیل'));
      for(const value of [r.description,r.start+' – '+r.deadline,r.contractor,r.reference,date(r.submitted),r.note]) if(value) add(detail,'p',value);
      if(audit&&r.state==='Pending'){
        const form=add(card,'form','');
        const choice=add(add(form,'label',en('Decision','فیصلہ')),'select','');
        options(choice,['Returned','Approved']);
        const note=add(add(form,'label',en('Reason for decision','فیصلے کی وجہ')),'textarea','');
        note.required=true;note.minLength=8;note.maxLength=500;
        add(form,'button',en('Review proposal','فیصلہ محفوظ کریں'));
        bind(form,'submit',async()=>{
          await post('proposal-review',{id:r.id,decision:choice.value,note:note.value});
          await refresh();
        });
      }
    }
    if(rows.length&&!results.length) add(list,'p',en('No projects match filters.','کوئی منصوبہ نہیں ملا۔'));
  }
  search.oninput=draw;
  draw();
  if(!rows.length) return;
  const directory=add(root,'details','');
  add(directory,'summary',en('Contractor Directory','ٹھیکیداروں کی فہرست'));
  for(const name of new Set(rows.map(r=>r.contractor))){
    const profile=add(directory,'details','');
    add(profile,'summary',name);
    add(profile,'small',en('Proposals only · Registration unverified','صرف تجاویز · غیر تصدیق شدہ'));
    for(const r of rows.filter(r=>r.contractor===name)) add(profile,'p',r.title+' · '+r.state+' · '+money(r.budget));
  }
}

function proposalForm(root,routes){
  const en=translated;
  const headings=[en('Create New Project','نیا منصوبہ'),en('Budget & Funding','بجٹ اور فنڈز'),
    en('Schedule & Assignment','مدت اور ذمہ داری'),en('Evidence & Proposals','شواہد اور تجاویز'),en('Confirm Project Proposal','تجویز کی تصدیق')];
  root.replaceChildren();
  const form=node(root,'form','card proposal-form');
  const heading=node(form,'header','step-heading');
  const goBack=node(heading,'button','step-back');
  goBack.type='button';
  const names=add(heading,'div','');
  const subtitle=add(names,'small','');
  const title=add(names,'h2','');
  const meter=add(form,'progress','');
  meter.max=5;
  const groups=headings.map(()=>add(form,'fieldset',''));
  function input(i,name,label,type='text',min=3,max=120){
    const box=add(add(groups[i],'label',label),type==='textarea'?'textarea':type==='select'?'select':'input','');
    box.name=name;box.required=true;
    if(box.tagName==='INPUT') box.type=type;
    if(type==='text'||type==='textarea'){box.minLength=min;box.maxLength=max}
    return box;
  }
  input(0,'title',en('Project name','منصوبے کا نام'));
  input(0,'description',en('Description','تفصیل'),'textarea',10,1000);
  const assignment=node(groups[0],'div','assignment');
  for(const [label,value] of [[en('Department','محکمہ'),data.scope],[en('District','ضلع'),'Peshawar']]){
    const field=add(add(assignment,'label',label),'input','');
    field.readOnly=true;field.value=value;field.title=value;
  }
  const route=input(0,'route',en('Location and service','مقام اور خدمت'),'select');
  options(route,routes.map(r=>r.area+' · '+r.service));
  const amount=input(1,'budget',en('Proposed budget (PKR)','مجوزہ بجٹ'),'number');
  amount.min=1;amount.max=Number.MAX_SAFE_INTEGER;
  input(1,'fund',en('Funding source','فنڈز کا ذریعہ'));
  const start=input(2,'start',en('Start date','تاریخ آغاز'),'date');
  const end=input(2,'deadline',en('Target completion','تاریخ تکمیل'),'date');
  start.onchange=()=>end.min=start.value;
  input(2,'contractor',en('Proposed contractor','مجوزہ ٹھیکیدار'),'text',2);
  input(3,'reference',en('Supporting document reference','دستاویز کا حوالہ'),'text',3,200);
  add(groups[3],'p',en('Reference only. Keep private files off this pilot.','صرف حوالہ درج کریں۔'));
  const controls=node(form,'div','proposal-actions');
  const back=node(controls,'button','btn btn-outline');
  back.type='button';
  const next=add(controls,'button','');
  let index=0;
  function show(){
    groups.forEach((group,i)=>group.hidden=i!==index);
    const phases=['Basic Information','Financial Information','Timeline & Contractor','Supporting Documents','Review & Submit'];
    subtitle.textContent=en('Step '+(index+1)+' of 5 • '+phases[index],'مرحلہ '+(index+1)+' / 5');
    goBack.textContent=index?'←':'×';
    goBack.setAttribute('aria-label',index?en('Previous step','واپس'):en('Close','بند کریں'));
    title.textContent=headings[index];meter.value=index+1;
    back.textContent=index?en('Back','واپس'):en('Cancel','منسوخ');
    next.textContent=index===4?en('Submit proposal','تجویز جمع کریں'):en('Continue','جاری رکھیں');
    if(index===4){
      groups[4].replaceChildren();
      for(const box of form.querySelectorAll('input,textarea,select')){
        add(groups[4],'small',box.parentNode.firstChild.textContent);
        add(groups[4],'p',box===amount?money(Number(box.value)):box.value);
      }
      add(groups[4],'strong',en('Local review only. No spending is authorized.','صرف مقامی جائزہ۔'));
    }
    form.scrollTop=0;
    window.scrollTo(0,0);
  }
  back.onclick=()=>{if(index){index--;show()}else renderPortfolio()};
  goBack.onclick=()=>back.click();
  form.noValidate=true;
  bind(form,'submit',async()=>{
    for(const box of groups[index].elements) if(!box.reportValidity()) return;
    if(index<4){index++;show();return}
    const {area,service}=routes[route.selectedIndex];
    next.disabled=back.disabled=goBack.disabled=true;
    try{
      await post('proposal',{...Object.fromEntries(new FormData(form)),area,service,budget:Number(amount.value)});
      renderPortfolio();
      await refresh();
    }finally{next.disabled=back.disabled=goBack.disabled=false}
  });
  show();
}
