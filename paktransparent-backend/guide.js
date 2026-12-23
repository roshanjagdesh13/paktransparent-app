const guide=el('guide');
const guidePages=[
  ['Pakistan Transparent','پاکستان ٹرانسپیرنٹ','Every Rupee. Every Project. Every Citizen.','ہر روپیہ۔ ہر منصوبہ۔ ہر شہری۔','account_balance'],
  ['Know Where Your Money Goes','آپ کا پیسہ کہاں خرچ ہوتا ہے؟','Explore how public funds are allocated across departments, districts, and local development projects in clear, everyday terms.','محکموں، اضلاع اور مقامی ترقیاتی منصوبوں کے بجٹ کی تفصیل دیکھیں۔','monitoring'],
  ['Track Every Project','ہر منصوبے کی پیش رفت','Follow physical completion, budget utilization, contractor records, and milestone timelines from approval to delivery.','کام کی تکمیل، بجٹ کے استعمال، معاہدوں اور سرکاری دستاویزات پر نظر رکھیں۔','apartment'],
  ['Your Voice Matters','آپ کی آواز اہم ہے','Report construction delays, incomplete work, or budget discrepancies directly and track every official response step by step.','تاخیر، نامکمل تعمیر اور بجٹ میں فرق کی اطلاع دیں اور جواب دیکھیں۔','verified_user']
];
function guidePage(i){
  const [title,ur,copy,urdu,icon]=guidePages[i];
  guide.replaceChildren();
  guide.classList.toggle('splash',!i);
  guide.dataset.page=i;
  const top=node(guide,'div','guide-top');
  const back=node(top,'button','',i?'←':'×');
  back.setAttribute('aria-label',i?translated('Back','واپس'):translated('Close','بند کریں'));
  back.onclick=()=>i?guidePage(i-1):guide.close();
  if(i===1)back.hidden=true;
  if(i!==2)add(top,'span',i===3?translated('Step 3 of 3','مرحلہ ۳ از ۳'):translated('Peshawar Pilot','پشاور پائلٹ'));
  if(i===1||i===2) node(top,'button','',translated('Skip','چھوڑیں')).onclick=()=>guide.close();
  const body=node(guide,'div','guide-body');
  const fallback=node(body,'span','symbol',icon);
  const image=add(body,'img','');
  image.alt='';
  image.hidden=true;
  image.onload=()=>{image.hidden=false;fallback.hidden=true};
  image.onerror=()=>image.remove();
  // Missing optional local artwork returns 204. Keep the existing icon
  // visible instead of attempting to decode an empty image response.
  const source='/guide/0'+(i+1)+'.png';
  fetch(source).then(response=>{
    if(image.isConnected&&response.status===200) image.src=source;
    else image.remove();
  }).catch(()=>image.remove());
  const info=i?node(body,'div','guide-info'):null;
  if(i===1&&published){
    const row=published.finance.federal.rows[0];
    add(info,'small',translated('Federal PSDP allocation','وفاقی ترقیاتی بجٹ'));
    add(info,'strong',compact(row.allocated));
    if(row.allocated)node(info,'span','badge badge-green',(100*row.spent/row.allocated).toFixed(1)+'% '+translated('spent','خرچ'));
  }else if(i===2&&published){
    add(info,'strong',translated('Federal PSDP expenditure','وفاقی ترقیاتی اخراجات'));
    const row=published.finance.federal.rows[0];
    const meter=add(info,'progress','');
    meter.max=row.allocated;
    meter.value=row.spent;
    meter.setAttribute('aria-label',translated('Expenditure','اخراجات'));
    add(info,'small',published.finance.federal.period);
  }else if(i===3){
    node(info,'span','symbol','verified_user');
    add(info,'strong',translated('Tracked Resolution Timeline','شکایت کی پیش رفت'));
    add(info,'small',translated('Submit evidence with optional privacy protection.','رازداری کے ساتھ ثبوت جمع کریں۔'));
  }
  add(body,'h1',translated(title,ur));
  add(body,'p',translated(copy,urdu));
  const footer=add(guide,'footer','');
  if(i){
    const dots=node(footer,'div','dots');
    for(let j=1;j<=3;j++) node(dots,'i',i===j?'selected':'');
  }else add(footer,'p',translated('Independent civic demonstration. Use fictional reports only.','مقامی آزمائش۔ صرف فرضی معلومات درج کریں۔'));
  const next=node(footer,'button','btn btn-primary',i===3?translated('Get Started','شروع کریں'):i?translated('Next →','اگلا'):translated('Continue to Onboarding →','جاری رکھیں'));
  next.onclick=()=>{
    if(i<3) return guidePage(i+1);
    guide.close();
    navigate(data?'dashboard':'access');
  };
  if(!guide.open) guide.showModal();
  guide.scrollTop=0;
  back.focus();
}
el('openGuide').onclick=()=>guidePage(0);
if(location.hash==='#welcome') guidePage(0);
