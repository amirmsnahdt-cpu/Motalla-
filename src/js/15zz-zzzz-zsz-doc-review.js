// v135.3 خواسته صاحب اپ، سند موقت یک سند عادی در گردش است با علت و تأیید مدیر.
// اجازه فقط در همان فراخوانی هم‌زمان مصرف می‌شود و در پیش‌نویس نمی‌ماند.
let docRowPass=null,docFinalPass=null;
function docStageIssue(sig,w,again){
  const guard=docFormGuard(),a=sv.qa;
  askWarn({t:w.t,h:w.h+'<small>افزودن به ردیف‌ها هنوز روی حساب اثر ندارد. هنگام پایان سند تأیید مدیر لازم است.</small>',ok:'اصلاح می‌کنم',goT:'افزودن موقت',go:()=>{
    if(!guard()||!tempAllowed())return;
    docRowPass={a,sig,code:w.code};
    try{again()}finally{docRowPass=null}
  }})
}
function docReviewOld(){
  return sv?.edit&&svCu()?.txs?.find(t=>String(t.id)===String(sv.edit.tx)&&!t.del)?.review
}
function docReviewIssues(){
  const result=[];
  const collect=(kind,i,title,checks)=>{
    for(const [code,w] of checks){
      if(!code||!ruleHard(code))continue;
      result.push({code,kind,i,title,text:w.detail||w.t})
    }
  };
  for(const [i,it] of sv.items.entries())collect('it',i,it.k,itemIssues(it));
  for(const [i,x] of sv.xr.entries())collect('xr',i,xrLab(x),xrIssues({...x,i},true));
  for(const w of [svHasG()&&hdrWarn(),dateWarn()])if(w?.hard)result.push({code:w.code,kind:'doc',title:'سند',text:w.t});
  return result
}
function docReviewKey(issues){
  return JSON.stringify([ME?.id,cuName(svCu()),sv.tk,sv.edit,svSig(),sv.amnI,sv.fvI,sv.gconv,sv.reviewHold,ruleConfig(),issues])
}
function docReviewBlock(checkout=false){
  const old=docReviewOld(),issues=docReviewIssues();
  if(!old&&!sv.reviewHold&&!issues.length)return '';
  const eligible=isAdmin()&&(!issues.length||tempAllowed());
  if(eligible&&(checkout||docFinalPass?.doc===sv&&docFinalPass.key===docReviewKey(issues)))return '';
  const first=issues[0];
  return first?first.title+' · '+first.text+(eligible?' برای ثبت موقت، از پایان سند اقدام کنید.':''):'تأیید مدیر در پایان سند لازم است'
}
function docIssueList(issues){
  if(!Array.isArray(issues))return '';
  return issues.map(o=>`<div class="drIssue">${ic('alert')}<span><b>${esc(o.title)}${o.i!=null?' · ردیف '+fmt(o.i+1):''}</b><small>${esc(o.text)}</small></span></div>`).join('')
}
function docApproveFinal(){
  const old=docReviewOld(),issues=docReviewIssues(),flag=issues.length>0;
  if(!old&&!sv.reviewHold&&!flag)return false;
  const error=svErr(true);
  if(error){toast(error,true);return true}
  if(!isAdmin()||flag&&!tempAllowed()){toast('ثبت موقت در دسترس نیست',true);return true}
  const doc=sv,key=docReviewKey(issues),c=svCu(),total=svTot().rest;
  const prompt=flag?'ثبت موقت سند':old?'تأیید اصلاح سند':'تأیید نهایی سند';
  const info=flag?'سند در حساب و موجودی اعمال می‌شود و تا اصلاح علامت می‌خورد.':old?'طبق تنظیمات فعلی خطای مسدودکننده‌ای باقی نمانده است. با تأیید، سند قبلی جایگزین و علامت اصلاح برداشته می‌شود.':'خطا برطرف شد. سند به‌صورت عادی ثبت می‌شود.';
  const P=askWarn({kind:flag?'':'info',t:prompt,ok:'بازگشت',goT:flag?'ثبت موقت':'تأیید و ثبت',
    h:`<div class="drWho">${ic('user')}<b>${esc(cuName(c))}</b></div><div>ماندهٔ این سند · ${fmt(Math.abs(total))} تومان ${total?ourLab(-total):''}</div>
    <div class="drIssues">${flag?docIssueList(issues):old?'علت ثبت موقت قبلی'+docIssueList(old.issues):''}</div>${info}
    <label class="drAck"><input type="checkbox" id="drAccept">اثر سند بر حساب و موجودی را تأیید می‌کنم</label>`,
    go:()=>{
      if(!ack.checked||sv!==doc||!svCu()||cur!=='sell'||!isAdmin()||flag&&!tempAllowed()||key!==docReviewKey(docReviewIssues())||stKind()){
        toast('اطلاعات سند تغییر کرده است. دوباره بررسی کنید',true);return
      }
      docFinalPass={doc,key,issues};
      try{svFinish()}finally{docFinalPass=null}
    }});
  const ack=P.querySelector('#drAccept'),submit=P.querySelector('.wrngo');
  submit.disabled=true;ack.onchange=()=>{submit.disabled=!ack.checked};
  return true
}
function docReviewNotice(r){
  if(!r)return '';
  return `<details class="drFlag"><summary>${ic('alert')}<b>ثبت موقت · نیازمند اصلاح</b>${ic('chev')}</summary><small>با تأیید ${esc(r.by)} · در حساب و موجودی اعمال شده است</small>${docIssueList(r.issues)}</details>`
}
function docReviewPending(){
  if(!sv.reviewHold)return '';
  return `<div class="drPending">${ic('clock')}در انتظار تأیید مدیر در پایان سند</div>`
}
function docReviewList(){
  const list=[];
  if(!isAdmin())return list;
  for(const c of CU())if(cuSeen(c))for(const t of c.txs||[])if(t.type==='inv'&&!t.del&&t.review?.issues?.length)list.push({c,t});
  return list.sort((a,b)=>String(b.t.review.at).localeCompare(String(a.t.review.at)))
}
ACT.drList=()=>{
  if(!isAdmin())return;
  const L=docReviewList();
  sheet(`<div class="sh-h"><b>سندهای نیازمند اصلاح · ${fmt(L.length)}</b><button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>
    <div class="drList">${L.map(({c,t})=>`<button data-act="drOpen" data-cu="${esc(c.id)}" data-tx="${esc(t.id)}">${ic('alert')}<span><b>${esc(cuName(c))}</b><small>سند ${fmt(t.no)} · ${esc(payLab(t.date))}</small><small>${esc(t.review.issues[0].text)}</small></span>${ic('chev')}</button>`).join('')||`<div>${ic('check')} سند موقتی برای اصلاح ندارید</div>`}</div>`)
};
ACT.drOpen=d=>{
  const r=docReviewList().find(({c,t})=>String(c.id)===d.cu&&String(t.id)===d.tx);
  if(!r)return toast('سند تغییر کرده است. فهرست را دوباره باز کنید',true);
  invOpen(r.c.id,r.t.id);PARENT.inv='settings'
};
