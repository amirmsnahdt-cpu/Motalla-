// v135.3 خواسته صاحب اپ، سند موقت یک سند عادی در گردش است با علت و تأیید مدیر.
// اجازه فقط در همان فراخوانی هم‌زمان مصرف می‌شود و در پیش‌نویس نمی‌ماند.
let docRowPass=null,docFinalPass=null;
function docStageIssue(sig,w,again){
  const guard=docFormGuard(),a=sv.qa;
  askWarn({t:w.t,h:w.h+'<small>افزودن به ردیف‌ها هنوز روی حساب اثر ندارد. '+(quoteCode(w.code)&&(isAdmin()||can('quoteSelf'))?'در پایان سند قیمت را تأیید کنید.':'هنگام پایان سند تأیید مدیر لازم است.')+'</small>',ok:'اصلاح می‌کنم',goT:quoteCode(w.code)?'افزودن به سند':'افزودن موقت',go:()=>{
    if(!guard()||!quoteStageAllowed(w.code))return;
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
  // v138.5 خواسته صاحب اپ، درخواست همکار فقط به مرحلهٔ تسویه می‌رسد.
  if(quoteStaff()&&quoteOnly(issues)&&!old&&(checkout||can('quoteSelf')&&docFinalPass?.doc===sv&&docFinalPass.price?.user===ME.id&&docFinalPass.key===docReviewKey(issues)))return '';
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
  if(quoteOnly(issues)&&(!old||quoteOnly(old.issues))&&(isAdmin()||quoteStaff())){
    quoteDialog({draft:sv,temporary:isAdmin()});return true
  }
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
  return `<div class="drPending">${ic('clock')}${(isAdmin()||can('quoteSelf'))&&quoteOnly(docReviewIssues())?'قیمت خرید را در پایان سند تأیید کنید':'در انتظار تأیید مدیر در پایان سند'}</div>`
}
function docReviewList(){
  const list=[];
  if(!isAdmin())return list;
  for(const c of CU())if(cuSeen(c))for(const t of c.txs||[])if(t.type==='inv'&&!t.del&&t.review?.issues?.length)list.push({c,t});
  for(const c of CU())if(cuSeen(c))for(const r of c.quoteRequests||[])if(!r.decision)list.push({c,r});
  const time=o=>o.r?.at||o.t?.review?.at||'';
  return list.sort((a,b)=>String(time(b)).localeCompare(String(time(a))))
}
ACT.drList=()=>{
  if(!isAdmin())return;
  const L=docReviewList();
  sheet(`<div class="sh-h"><b>سندهای نیازمند اصلاح · ${fmt(L.length)}</b><button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>
    <div class="drList">${L.map(quoteListItem).join('')||`<div>${ic('check')} سند موقتی برای اصلاح ندارید</div>`}</div>`)
};
// فهرست اصلاح و خود پنجره جداگانه اسکرول می‌شوند.
function drPosition(){
  const s=$('sheet');
  return {top:s.scrollTop,list:s.querySelector('.drList')?.scrollTop||0}
}
function drRestore(pos){
  if(!isAdmin())return closeSheet();
  ACT.drList();
  const s=$('sheet');
  s.scrollTop=pos?.top||0;s.querySelector('.drList').scrollTop=pos?.list||0
}
ACT.drOpen=d=>{
  const r=docReviewList().find(({c,t})=>String(c.id)===d.cu&&t&&String(t.id)===d.tx);
  if(!r)return toast('سند تغییر کرده است. فهرست را دوباره باز کنید',true);
  // نمونهٔ ۱۴۰٫۵، خواستهٔ صاحب اپ، بازگشت از سند ثبت‌شده به فهرست اصلاح.
  const pos=drPosition();
  invOpen(r.c.id,r.t.id);PARENT.inv='settings';invV.reviewPos=pos
};

// v138.5 خواسته صاحب اپ، تأیید همکار مجاز صرفاً برای ثبت خودش است. فقط توقفِ خرید طلای بالای خام.
const quoteCode=k=>['buy','manual','market','madeBuy'].includes(k);
const quoteOnly=L=>Array.isArray(L)&&L.length>0&&L.every(o=>o.kind==='xr'&&quoteCode(o.code));
const quoteStaff=()=>!isAdmin()&&can('debt')&&can(sv?.edit?'docEd':'doc');
const quoteRequester=()=>quoteStaff()&&!can('quoteSelf');
const quoteStageAllowed=k=>tempAllowed()||quoteCode(k)&&quoteStaff();
const quoteCopy=o=>JSON.parse(JSON.stringify(o));
const quoteChanged=()=>toast('سند، دسترسی یا مانده تغییر کرده است. دوباره بررسی کنید',true);
function quoteProof(t){
  const a=t.quoteApproval;
  return a?`<div class="qProof">${ic('check')}قیمت خرید تأیید شد · ${esc(a.by)}</div>`:''
}
function quoteListItem({c,t,r}){
  const a=r||t.review,price=quoteOnly(a.issues),tag=r?'درخواست '+r.by:'سند '+fmt(t.no)+' · '+payLab(t.date);
  const attr=`data-cu="${esc(c.id)}" ${r?'data-req="'+esc(r.id)+'"':'data-tx="'+esc(t.id)+'"'}`;
  return `<div class="qCard"><button data-act="${r?'qRead':'drOpen'}" ${attr}>${ic(r?'clock':'alert')}<span><b>${esc(cuName(c))}</b><small>${esc(tag)}</small><small>${esc(a.issues[0].text)}</small><small class="qReadLink">${ic('inv')}مشاهده سند</small></span>${ic('chev')}</button>
    ${price?`<div class="qActions"><button data-act="qCheck" ${attr}>${ic('check')}بررسی و تأیید قیمت</button>${r?`<button data-act="qRefuse" ${attr}>${ic('x')}رد</button>`:''}</div>`:''}</div>`
}
function quoteCustomerStatus(c){
  return (c.quoteRequests||[]).filter(r=>!r.decision||r.decision==='rejected'&&!isAdmin()&&String(r.user)===String(ME.id))
    .filter(r=>isAdmin()||String(r.user)===String(ME.id)).map(r=>`<div class="drPending">${ic(r.decision?'alert':'clock')}${r.decision?'درخواست قیمت رد شد':'قیمت در انتظار تأیید مدیر'} · ${fmt(Math.abs(r.total))} تومان</div>`).join('')
}
function quoteFind(d){
  if(!isAdmin())return;
  return docReviewList().find(o=>String(o.c.id)===String(d.cu)&&(d.req?o.r&&String(o.r.id)===String(d.req):o.t&&String(o.t.id)===String(d.tx)))
}
// نمونهٔ ۱۴۰٫۵، خواستهٔ صاحب اپ، مشاهدهٔ اصل درخواست پیش از تصمیم و مستقل از اعتبارسنجی تأیید.
ACT.qRead=d=>{
  const found=quoteFind(d);
  if(!found?.r?.doc)return quoteChanged();
  const {c,r}=found,prev=sv,before=CK,pos=drPosition();
  let t;
  try{
    sv=quoteDraft(r.doc);CK={tg:r.transfer?.tg||'d'};
    if(svCu()!==c)return quoteChanged();
    t=svDraftTx().t
  }finally{sv=prev;CK=before}
  t.id='request-'+r.id;t.by=r.by;t.at=r.at;
  if(!r.doc.edit)t.no='';
  const buys=t.xr.filter(x=>x.t==='buy'&&!x.pv&&!x.ga&&x.amount>0);
  const title=t.no?'پیش‌نمایش اصلاح سند '+fmt(t.no):'پیش‌نمایش سند';
  sheet(`<div class="sh-h"><b>${title}</b><button class="shbk" data-act="qReadBack" aria-label="بازگشت به سندهای نیازمند اصلاح">${ic('back')}</button></div>
    <div id="quoteRead"><div class="qrInfo"><b>${esc(cuName(c))}</b><small>${payLab(t.date)} · درخواست ${esc(r.by)}</small>
    <strong>در انتظار تأیید · ${t.no?'اصلاحات ثبت نشده':'هنوز ثبت نشده'}</strong>
    ${t.rate?`<span>نرخ خام سند <b>${fmt(t.rate)} تومان</b></span>`:''}
    ${buys.length>1?`<span>جمع خرید <b>${fmt(buys.reduce((s,x)=>s+x.amount,0))} تومان</b></span>`:''}
    ${r.transfer?.amount?`<span>واریز درخواستی <b>${fmt(r.transfer.amount)} تومان</b></span>`:''}
    </div>${ivDet(c,t,true)}</div>`);
  const preview=$('quoteRead'),rows=preview.querySelectorAll('.d6r');
  preview.reviewPos=pos;
  if(rows.length===1){rows[0].classList.add('op');rows[0].querySelector('.drOpen').setAttribute('aria-expanded','true')}
  $('sheet').scrollTop=0;phPaint($('sheet'))
};
ACT.qReadBack=()=>drRestore($('quoteRead')?.reviewPos);
ACT.qCheck=d=>{
  const o=quoteFind(d);if(!o||!quoteOnly((o.r||o.t.review).issues))return quoteChanged();
  quoteDialog({ref:d})
};
ACT.qRefuse=d=>{
  const o=quoteFind(d);if(!o?.r)return quoteChanged();
  const key=sj(o.r);
  askWarn({t:'رد درخواست خرید',sub:cuName(o.c),h:'این درخواست روی حساب، موجودی و لیست واریز اثری ندارد.',ok:'بازگشت',goT:'رد درخواست',go:()=>{
    const now=quoteFind(d);if(!now?.r||sj(now.r)!==key)return quoteChanged();
    Object.assign(now.r,{decision:'rejected',decidedBy:who(),decidedAt:ns()});saveCu();
    logA('edit','رد درخواست خرید بالاتر از خام',cuName(now.c),{cu:now.c.id});ACT.drList()
  }})
};
// فقط اطلاعات ثبت سند نگه داشته می‌شود. هیچ مجوز یا وضعیت فرم از گوشی کارمند منتقل نمی‌شود.
function quoteDraft(doc){
  const d={v:2,rowLog:1,live:0,q:'',qa:qaBlank(),reviewHold:1};
  for(const k of ['tk','cuId','date','rate','mz','tax','disc','items','xr','pays','dk','edit','amnI','fvI','gconv','gcOld','cashPlan','pickPlan','printNo','printRef'])
    if(doc[k]!=null)d[k]=quoteCopy(doc[k]);
  return d
}
function quoteTransfer(w){
  if(!w)return null;
  const a={};for(const k of ['cu','amount','holder','hnid','iban','card','pay','tg'])if(w[k]!=null)a[k]=w[k];
  return a
}
function quoteSubmit(c,issues,transfer){
  if(!quoteRequester()||!quoteOnly(issues)||docReviewOld())return quoteChanged();
  const d=quoteDraft(sv);
  if(!d.tk||c.quoteRequests?.some(r=>!r.decision&&(r.doc.tk===d.tk||d.edit&&String(r.doc.edit?.tx)===String(d.edit.tx))))return toast('این سند قبلاً برای تأیید فرستاده شده است',true);
  const r={id:svtKey(),user:ME.id,by:who(),at:ns(),doc:d,total:svTot().rest,issues,transfer:quoteTransfer(transfer)};
  (c.quoteRequests??=[]).push(r);saveCu();logA('add','درخواست خرید بالاتر از خام',cuName(c),{cu:c.id});
  sv=null;draftLS.set('m_svd',null);WD=null;closeSheet();custId=c.id;go('cust');toast('در انتظار تأیید مدیر · هنوز در حساب ثبت نشده است')
}
// در بازبینی مدیر پیش‌نویس شخصی و هدف تسویه را حتی هنگام خطا برگردان.
function quoteScope(opt,fn){
  const prev=sv,before=CK;
  try{
    const found=opt.ref?quoteFind(opt.ref):null;
    if(opt.ref&&!found||opt.draft&&(cur!=='sell'||sv!==opt.draft||stKind()))return quoteChanged();
    const {c,t,r}=found||{c:svCu()};
    if(!c||!cuSeen(c))return quoteChanged();
    if(t)sv=invSv(c,t);
    if(r)sv=quoteDraft(r.doc);
    if(svCu()!==c)return quoteChanged();
    if(opt.transfer&&WD!==opt.transfer)return quoteChanged();
    const requested=opt.transfer||r?.transfer;
    CK={tg:requested?.tg||'d'};
    const issues=docReviewIssues(),old=docReviewOld(),request=quoteRequester();
    if(!isAdmin()&&(!quoteStaff()||old||opt.ref)||old&&!quoteOnly(old.issues)||issues.length&&!quoteOnly(issues)||
       !issues.length&&!old&&!r||request&&old)return quoteChanged();
    const err=svErr(true);
    if(err)return toast(err,true);
    const total=svTot().rest,free=Math.round(wdFree()),a=issues.length?issues:(r||old).issues;
    if(r&&r.total!==total||t&&t.total!==svTot().total)return toast('جمع سند تغییر کرده است. ابتدا سند را بررسی کنید',true);
    const cash=requested?quoteTransfer(requested):{cu:c.id,amount:free,tg:'d',...wdRecipient(c,wdBank(c)),pay:payDef()};
    const amt=+cash.amount,ready=Number.isSafeInteger(amt)&&amt>0&&amt<=free&&String(c.id)===String(cash.cu)&&
      !!cash.iban&&ibanOk('IR'+cash.iban)&&(!wdNeedId(amt)&&!cash.hnid||nidOk(cash.hnid))&&!!cash.pay&&cash.pay>=todayISO();
    const key=sj([docReviewKey(issues),old,r,free,total,cash,ready,request]);
    return fn({c,t,r,issues,old,request,requested,total,a,cash,ready,key,free})
  }finally{if(opt.ref)sv=prev;CK=before}
}
function quoteFigures(issues){
  return issues.map(o=>{
    const v=buyQuoteError(sv.xr[o.i]);
    if(!v)return docIssueList([o]);
    return `<div class="quoteCompare"><span>${esc(v.label)}<b>${fmt(v.price)}</b></span><span>خام ${v.live?'بازار':'سند'}<b>${fmt(v.limit)}</b></span></div>
      <div class="qDelta">${esc(o.title)} · ${fmt(v.price-v.limit)} تومان بالاتر</div>`
  }).join('')
}
function quoteDialog(opt){
  quoteScope(opt,({c,t,r,request,requested,total,a,cash,ready,key,free})=>{
    const temp=!!opt.temporary&&!request,choose=!request&&ready&&can('add'),auto=!!requested;
    if(opt.transfer&&(!ready||!can('add')))return toast('شبا، مبلغ، تاریخ و دسترسی واریز را بررسی کنید',true);
    const button=()=>request?'ارسال درخواست':send?.checked?'تأیید و واریزی':final&&!final.checked?'ثبت موقت':'تأیید و ثبت';
    const panel=askWarn({kind:'info',t:request?'درخواست تأیید مدیر':'تأیید خرید بالاتر از خام',sub:cuName(c)+(t?' · سند '+fmt(t.no):r?' · '+r.by:''),
      ok:'بازگشت',goT:'تأیید و ثبت',goMain:true,
      h:`<div class="qBody">${quoteFigures(a)}<div class="qSum">ماندهٔ سند <b>${fmt(Math.abs(total))} تومان</b></div>
      ${temp?'<label class="drAck"><input type="checkbox" id="qFinal">ثبت قطعی با همین قیمت</label>':''}
      ${choose?`<label class="drAck"><input type="checkbox" id="qSend" ${auto?'checked':''}>افزودن ${fmt(cash.amount)} تومان به لیست واریز</label>`:''}
      ${choose||requested?`<small class="qDest">${esc(cash.holder||cuName(c))} · ${esc(payLab(cash.pay))} <bdi dir="ltr">${esc('IR'+cash.iban)}</bdi></small>`:''}
      ${!ready&&!request&&free>0?'<small>برای واریز، مبلغ و اطلاعات بانکی را در تسویه بررسی کنید.</small>':''}
      <small id="qExplain"></small></div>
      <label class="drAck"><input type="checkbox" id="drAccept">${request?'قیمت و مبلغ درخواست را بررسی کردم':'قیمت و اثر سند بر حساب را تأیید می‌کنم'}</label>`,
      go:()=>{
        if(!ack.checked||!panel._choice||panel._choice!==choice())return;
        quoteScope(opt,fresh=>{
          if(fresh.key!==key)return quoteChanged();
          if(fresh.request)return quoteSubmit(fresh.c,fresh.issues,fresh.requested);
          if(!isAdmin()&&(!quoteStaff()||!can('quoteSelf')||opt.ref))return quoteChanged();
          if(final&&!final.checked){
            if(!tempAllowed()||send?.checked)return quoteChanged();
            docFinalPass={doc:sv,key:docReviewKey(fresh.issues),issues:fresh.issues};
            try{svFinish()}finally{docFinalPass=null}
            return
          }
          quoteApprove(fresh,!!send?.checked,opt)
        })
      }});
    const ack=panel.querySelector('#drAccept'),submit=panel.querySelector('.wrngo'),final=panel.querySelector('#qFinal'),send=panel.querySelector('#qSend');
    const choice=()=>String(!!send?.checked)+'/'+String(!!final?.checked);
    const change=()=>{
      ack.checked=false;submit.disabled=true;submit.textContent=button();
      panel.querySelector('#qExplain').textContent=request?'تا تأیید مدیر، حساب، موجودی و واریزی تغییر نمی‌کنند.':final&&!final.checked?'ثبت موقت روی حساب و موجودی اثر دارد و در فهرست اصلاح می‌ماند.':send?.checked?'فقط به لیست واریز اضافه می‌شود. ارسال به بانک جداست.':t?'اثر مالی این سند قبلاً ثبت شده و تکرار نمی‌شود.':'خرید با همین قیمت ثبت می‌شود. واریزی ساخته نمی‌شود.'
    };
    if(final)final.onchange=()=>{if(!final.checked&&send)send.checked=false;change()};
    if(send)send.onchange=()=>{if(send.checked&&final)final.checked=true;change()};
    ack.onchange=()=>{submit.disabled=!ack.checked;panel._choice=ack.checked?choice():null};
    change()
  })
}
function quoteApprove({c,t,r,issues,a,cash,ready},send,opt){
  if(send&&(!ready||!can('add')))return quoteChanged();
  const stamp={at:ns(),user:ME.id,by:who(),issues:a,...(r?{request:r.id,requester:r.user,requesterName:r.by}:{})};
  if(t){
    // این سند از قبل در حساب و موجودی لحاظ شده است. فقط تصمیم مدیر ثبت می‌شود.
    delete t.review;t.quoteApproval=stamp
  }else{
    docFinalPass={doc:sv,key:docReviewKey(issues),issues,price:stamp};
    try{t=svCommit().t}finally{docFinalPass=null}
  }
  if(r)Object.assign(r,{decision:'approved',decidedBy:who(),decidedAt:stamp.at,tx:t.id});
  saveCu();memoClear();
  if(send){
    sv.edit=svEditRef(t);
    const free=Math.round(wdFree());
    if(free>=cash.amount)wdAppend(c,cash.amount,cash);
    else{send=false;toast('خرید ثبت شد. مانده تغییر کرد، واریزی را بررسی کنید',true)}
  }
  logA('edit','تأیید قیمت خرید · سند '+fmt(t.no),cuName(c),{cu:c.id,tx:t.id});
  if(!opt.ref){sv=null;draftLS.set('m_svd',null);WD=null}
  closeSheet();invOpen(c.id,t.id,true);
  if(opt.ref)PARENT.inv='settings';
  toast(send?'خرید تأیید شد و به لیست واریز رفت':'خرید با همین قیمت تأیید شد')
}
