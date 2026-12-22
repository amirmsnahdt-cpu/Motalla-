/* ============ v109.6 حساب‌های بانکی مشتری‌هایی که به آنها بدهکاریم ============
   خواسته صاحب اپ (عکس فهرست مشتری‌ها): «برای مشتری‌هایی که بهشون بدهکاریم حساب‌های بانکی مشتری‌ها را می‌خواهم؛ هم در این قسمت هم در قسمت تخصیص از مشتری به مشتری».
   cuIbL(c) = شباهای همین حساب: پروفایل (c.bk) + همه واریزی‌هایی که به این حساب بسته‌اند (mgCu = cuId یا wd.cu)، هر شبا یک‌بار، تازه‌ترین اول
   (یک بار برای همه حساب‌ها ساخته می‌شود و تا عوض شدن داده‌ها می‌ماند). نمایش: ردیف فهرست مشتری‌ها وقتی بدهکاریم (cuIbRow → پنجره cuIbs با کپی شبا)،
   فهرست «حواله به مشتری» دستگاه تسویه و سرتیتر شخص انتخاب‌شده (cuIbTx)، فهرست انتخاب «حواله به مشتری» پنجره ردیف سند (oweSub). */
let CIBC=null;
// v132.3 خواسته صاحب اپ، تشخیص ارقام فارسی شبا
const ibD=i=>dg(String(i||''));
function cuIbMap(){const sig=[DVN.m_entries||0,DVN.m_custs||0,entries.length,custs.length].join('|');if(CIBC&&CIBC.s===sig)return CIBC.m;const M=new Map();
  // v132.3 خواسته صاحب اپ، مشخصات صاحب حساب و کارت از آخرین استفادهٔ همان شبا
  const add=(cu,iban,holder,card,at,nm,pf,ni)=>{const d=ibD(iban);if(d.length<20)return;const k=String(cu);let L=M.get(k);if(!L)M.set(k,L=new Map());const o=L.get(d);ni=toEn(String(ni||'')).replace(/\D/g,'');ni=ni.length===10?ni:'';
    if(!o){L.set(d,{d,h:holder||'',cd:card||'',at:at||'',n:pf?0:1,nm:nm||'',pf:pf?1:0,ni});return}
    if(!pf)o.n++;
    const same=hnz(holder||nm||'')===hnz(o.h||o.nm||'');
    if(at&&at>=o.at){
      o.at=at;o.h=holder||'';o.nm=nm||'';o.ni=ni||(same?o.ni:'');o.cd=card||(same?o.cd:'')
    }else if(same){if(!o.ni)o.ni=ni;if(!o.cd)o.cd=card||''}
  };
  /* v125.6: ni = کد ملی صاحب حساب (واریزی: hnid، یا کد ملی خود واریزی وقتی صاحب حساب همان شخص است؛ پروفایل: c.bk.nid) */
  /* v121.2 (صاحب اپ: «شبای واریزی سحر رفیعی به سامان تغییر کرد ولی در لیست همان حساب قبلی بالا می‌آید»): ریشه = شبای پروفایل حساب (c.bk) که با اولین واریزی
     ذخیره شده بود همیشه اول می‌نشست (at:'9') و با ویرایش واریزی عوض نمی‌شد. حالا ترتیب = تازه‌ترین (پروفایل با زمان خودش c.bk.at، واریزی با روز پرداخت/ساخت)؛
     شبای پروفایلی که از یک واریزی آمده (همان چند دقیقه ساخته شده) ولی آن واریزی حالا شبای دیگری دارد و هیچ واریزی دیگری از آن استفاده نمی‌کند = کهنه، نشان داده نمی‌شود.
     ویرایش شبای واریزی هم از این به بعد پروفایل را با خودش عوض می‌کند (cuBkFollow در entSave). */
  const U=new Map(),T=new Map();
  for(const e of entries){if(e.del||!e.iban||e.splitOf!=null)continue;/* v111.5: بخش‌های یک واریزی یک بار شمرده می‌شوند */const cu=mgCu(e);if(cu==null||cu==='')continue;const k=String(cu),t=typeof entAt==='function'?entAt(e):null;
    add(cu,e.iban,clean(e.holder||''),e.card||'',e.payDate||e.entryDate||String(e.createdAt||'').slice(0,10),clean(e.name||''),0,e.hnid||(clean(e.holder||'')&&hnz(e.holder)!==hnz(e.name)?'':e.nid));if(!U.has(k))U.set(k,new Set());U.get(k).add(ibD(e.iban));if(t){if(!T.has(k))T.set(k,[]);T.get(k).push(+t)}}
  for(const c of custs){if(c.del||c.sys||!c.bk||!c.bk.iban)continue;const k=String(c.id),d=ibD(c.bk.iban),at=c.bk.at||'',ta=at?+new Date(at):NaN;
    if(!(U.get(k)||new Set()).has(d)&&!isNaN(ta)&&(T.get(k)||[]).some(x=>Math.abs(x-ta)<180000))continue;
    add(c.id,c.bk.iban,clean(c.bk.holder||''),c.bk.card||'',at?at.slice(0,10):'0',cuName(c),1,c.bk.nid||(!c.bk.holder||hnz(c.bk.holder)===hnz(c.name||'')||hnz(c.bk.holder)===hnz(cuName(c))?c.nid:''))}
  const R=new Map();M.forEach((L,k)=>R.set(k,[...L.values()].sort((a,b)=>String(b.at).localeCompare(String(a.at))||b.pf-a.pf||b.n-a.n)));CIBC={s:sig,m:R};return R}
/* ویرایش شبا/کارت/صاحب حساب یک واریزی: اگر شبای پروفایل حساب همان شبای قبلی این واریزی بود، پروفایل هم با آن عوض می‌شود (دفعه بعد «واریز به مشتری» همین را پر می‌کند) */
function cuBkFollow(e0,e1){if(!e0||!e1)return;const o=ibD(e0.iban),n=ibD(e1.iban);if(o===n&&String(e0.card||'')===String(e1.card||'')&&String(e0.holder||'')===String(e1.holder||''))return;
  const cu=mgCu(e1),c=cu!=null&&custs.find(z=>String(z.id)===String(cu)&&!z.del);if(!c||!c.bk||c.grp==='بانک')return;const p=ibD(c.bk.iban),ta=c.bk.at?+new Date(c.bk.at):NaN,te=typeof entAt==='function'&&entAt(e1)?+entAt(e1):NaN;
  /* پروفایل کهنه (از همین واریزی آمده بود، v121.2 بالا) هم همراه می‌شود */const stale=p&&p!==o&&!isNaN(ta)&&!isNaN(te)&&Math.abs(ta-te)<180000&&!entries.some(z=>!z.del&&z.id!==e1.id&&z.splitOf==null&&String(mgCu(z))===String(c.id)&&ibD(z.iban)===p);
  if(!(p&&p===o||stale||!p&&o===''&&String(c.bk.card||'')===String(e0.card||'')))return;
  const now=new Date().toISOString();c.bk={iban:n.length===24?'IR'+n:'',card:e1.card||'',holder:clean(e1.holder||'')||clean(e1.name||'')||c.bk.holder||'',at:now};c.updatedAt=now;saveCu()}
const cuIbL=c=>c?(cuIbMap().get(String(c.id))||[]):[];
const ibHold=(o,c)=>o.h||o.nm||(c?cuName(c):'');
const ibBk=o=>ibanBank('IR'+o.d)||'';
/* شبای کوتاه: «…۱۲۳۴» (چهار رقم آخر) */
const ibTail=o=>'…'+toFa(o.d.slice(-4));
function cuIbTx(c,sh){const L=cuIbL(c);if(!L.length)return '';const o=L[0];return [ibBk(o),ibTail(o),ibHold(o,c)].filter(Boolean).join(' · ')+(L.length>1&&!sh?' · +'+toFa(L.length-1)+' حساب':'')}
/* ردیف فهرست مشتری‌ها (فقط وقتی بدهکاریم): یک خط فشرده؛ زدنش پنجره همه حساب‌ها را باز می‌کند (رویداد خودش، نه باز کردن حساب) */
function cuIbRow(c,b){if(!b||!(+b.R>0)||c.grp==='بانک')return '';const L=cuIbL(c);if(!L.length)return '';const o=L[0];
  return `<span class="c6ib" role="button" tabindex="0" data-act="cuIbs" data-id="${c.id}" aria-label="حساب‌های بانکی ${esc(cuName(c))}">${bankBadge(ibBk(o))||`<i class="c6ibx">${ic('bank')}</i>`}<bdi dir="ltr">${ibTail(o)}</bdi>${L.length>1?`<u>+${toFa(L.length-1)}</u>`:''}</span>`}
/* v111.5 (صاحب اپ، عکس همین پنجره: «این قسمت به درد نمی‌خورد، باید درست شود»): پنجره «پرداخت به …»
   بالا: بدهکاریم · در راه بانک · نرفته به لیست (همان رنگ‌های مسیر پرداخت). هر حساب بانکی یک کارت: لوگو، صاحب حساب، بانک، چند واریزی تا حالا،
   شبا و کارت با کپی، «در راه به این حساب» = واریزی‌های ارسال‌نشده همین شبا با روز و وضعیت (زدن = صفحه واریزی)،
   و دکمه «واریز X به این حساب» (مانده نرفته به لیست) که سند تازه همین مشتری و پنجره «واریز به مشتری» را با همین شبا و صاحب حساب باز می‌کند. */
function cibPend(c){const A=allocMap();return wdPendL(c).map(o=>{let f=0;wdParts(o.e,o.S,A).forEach(q=>{if(q.fr)f+=q.a});const fr=Math.min(f,o.S.pend);return {e:o.e,p:o.S.pend,fr,al:o.S.pend-fr}})}
// v137.5 خواسته صاحب اپ، مشخصات کامل و کپی فقط در پنجرهٔ حساب انتخابی.
function cuIbsHTML(c,selected=''){const L=cibHistory(c),R=Math.max(0,Math.round(cuBal(c).R)),P=cibPend(c),pend=P.reduce((s2,o)=>s2+o.p,0),free=Math.max(0,R-pend),ed=canAct('cibPay');
  const dRow=o=>`<button type="button" class="cibd ${o.al&&!o.fr?'a':'l'}" data-act="depGo" data-e="${o.e.id}"><i></i><span class="tx"><b>${fmt(o.p)} تومان</b><small>${esc(payLab(PD(o.e))||dates(PD(o.e)).fa)} · سند ${toFa(String(o.e.wd.no))}</small></span><em>${o.al&&o.fr?'بخشی تخصیص‌شده':o.al?'تخصیص‌شده':'در لیست'}</em>${ic('back').replace('class="i"','class="i flip"')}</button>`;
  const pending=new Map(),used=new Set();
  for(const x of P){
    const d=ibD(x.e.iban);
    if(!pending.has(d))pending.set(d,[]);
    pending.get(d).push(x)
  }
  if(selected){
    const i=L.findIndex(o=>o.d===selected);
    if(i<0)return '';
    const o=L[i],bk=ibBk(o),h=ibHold(o,c),ib='IR'+o.d,D=pending.get(o.d)||[];
    return `<div class="sh-h cibHead"><button type="button" class="cibBack" data-act="cibReturn">${ic('back')}فهرست</button><b>جزئیات حساب</b><button class="x" data-act="close" aria-label="بستن">×</button></div>
    <div class="cibw2 cibDetails" data-owner="${esc(c.id)}">
    <div class="cib2"><div class="cibh">${bankBadge(bk)||`<i class="c6ibx">${ic('bank')}</i>`}<span><b>${esc(h||'صاحب حساب نامشخص')}</b><small>${bk?'بانک '+esc(bk):'بانک نامشخص'}${o.n?'، '+toFa(o.n)+' واریزی تا حالا':''}${o.at&&o.at.length===10?'، آخرین '+esc(payLab(o.at)||dates(o.at).fa):''}</small></span>${!cibValid(o)?'<em>شبای نامعتبر</em>':o.past?'<em>مشخصات قبلی</em>':i?'':'<em>تازه‌ترین</em>'}</div>
    <div class="cibr"><button type="button" class="cibv cp" data-cp="${esc(ib)}" aria-label="کپی شبا"><small>شبا</small><bdi dir="ltr">${esc(ibanSp(ib))}</bdi><span class="kcp">${ic('copy')}</span></button>
    ${o.cd?`<button type="button" class="cibv cp" data-cp="${esc(o.cd)}" aria-label="کپی کارت"><small>کارت</small><bdi dir="ltr">${esc(toFa(String(o.cd).replace(/(\d{4})(?=\d)/g,'$1 ')))}</bdi><span class="kcp">${ic('copy')}</span></button>`:''}${o.ni?`<button type="button" class="cibv cp" data-cp="${esc(o.ni)}" aria-label="کپی کد ملی صاحب حساب"><small>کد ملی</small><bdi dir="ltr">${esc(toFa(o.ni))}</bdi><span class="kcp">${ic('copy')}</span></button>`:''}</div>
    ${D.length?`<div class="cibp"><small>در راه به این حساب · ${fmt(D.reduce((s2,x)=>s2+x.p,0))} تومان</small>${D.map(dRow).join('')}</div>`:''}
    <div class="cibb">${free>0&&ed&&cibValid(o)?`<button type="button" class="cibgo" data-act="cibPay" data-id="${c.id}" data-i="${esc(o.d)}">${ic('bank')}<span>واریز ${fmt(free)} به این حساب</span></button>`:''}<button type="button" class="cibcp cp" data-cp="${esc((h?h+'\n':'')+(bk?'بانک '+bk+'\n':'')+ibanSp(ib)+(o.cd?'\nکارت '+o.cd:'')+(o.ni?'\nکد ملی صاحب حساب '+o.ni:''))}" aria-label="کپی همه">${ic('copy')}<span>کپی</span></button></div></div>
    </div>`
  }
  const cards=L.map((o,i)=>{
    const bk=ibBk(o),h=ibHold(o,c),D=pending.get(o.d)||[];
    D.forEach(x=>used.add(x.e.id));
    const total=D.reduce((sum,x)=>sum+x.p,0);
    const tag=!cibValid(o)?'شبای نامعتبر':o.past?'مشخصات قبلی':i?'':'تازه‌ترین';
    const date=o.at?.length===10?payLab(o.at)||dates(o.at).fa:'';
    return `<button type="button" data-cib-row data-act="cibDetails" data-ib="${esc(o.d)}" class="cibBrief">
      <span class="cibLogo" aria-hidden="true">${bankBadge(bk)||ic('bank')}</span>
      <span class="cibIdentity"><strong>${bk?'بانک '+esc(bk):'بانک نامشخص'} <bdi dir="ltr">${esc(ibTail(o))}</bdi></strong>
      <span><span>${esc(h||'صاحب حساب نامشخص')}</span>${tag?`<em class="${!cibValid(o)?'bad':o.past?'old':''}">${tag}</em>`:''}</span></span>
      ${total?`<span class="cibWay"><strong>${fmt(total)} <small>تومان</small></strong><small>در راه بانک</small></span>`:
        `<span class="cibRecent">${o.n?`<strong>${toFa(o.n)} واریزی</strong>`:''}${date?`<small>${esc(date)}</small>`:''}</span>`}
      ${ic('back').replace('class="i"','class="i flip"')}</button>`
  }).join('');
  const rest=P.filter(o=>!used.has(o.e.id));
  return `<div class="sh-h"><div><b>${R>0?'پرداخت به':'حساب‌های بانکی'} «${esc(cuName(c))}»</b><small class="shsub">حساب‌های بانکی${R>0?' و واریزی‌های در راه':''}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="cibw2" data-owner="${esc(c.id)}"><div class="cibs"><div class="t"><small>بدهکاریم</small><b>${fmt(R)}</b></div><div class="w"><small>در راه بانک</small><b>${pend?fmt(pend):'—'}</b></div><div class="${free?'f':'z'}"><small>نرفته به لیست</small><b>${free?fmt(free):'—'}</b></div></div>
  ${L.length?cibSearch('cibQ')+'<div id="cibNone" hidden>'+cibNone+'</div>':''}
  ${cards?`<div class="cibGroup"><div class="cibCaption">حساب‌ها <span id="cibCount" aria-live="polite">${toFa(L.length)}</span></div><div class="cibBriefList">${cards}</div></div>`:`<div class="cibn">${ic('bank')}<span>برای این مشتری هنوز شبایی ثبت نشده است.</span></div>`}
  ${rest.length?`<div class="cib2 o"><div class="cibp"><small>واریزی‌های در راه به حساب‌های دیگر</small>${rest.map(dRow).join('')}</div></div>`:''}
  ${free>0&&ed?`<button type="button" class="cibnew" data-act="cibPay" data-id="${c.id}" data-i="">${ic('plus')}<span>واریز به حساب تازه</span></button>`:''}${chgCuH(c)/* v120.8 شباهای قبلی و سابقه تغییر (مدیر) */}</div>`}
/* سند تازه همین مشتری + پنجره «واریز به مشتری» با همین شبا و صاحب حساب (همان مسیر v81.6: سند خالی لنگر واریزی می‌شود) */
// v132.3 خواسته صاحب اپ، انتخاب از تاریخچه با همان سازوکار فرم واریز
ACT.cibPay=d=>{const c=CU().find(x=>String(x.id)===String(d.id));if(!cibAllowed(c))return;
  if(d.i&&!cibHistory(c).some(o=>o.d===d.i&&cibValid(o)))return toast('شبای انتخاب‌شده معتبر نیست',true);
  // v133.2 خواسته صاحب اپ، سند واسط در برگشت از شبا نباید جای فهرست مقصد یا پیش‌نویس قبلی بماند.
  const source=cibPosition(),old=draftLS.get('m_svd',null);
  closeSheet();CK=null;ACT.svNew({cu:c.id,fresh:1});
  if(cur!=='sell'||!sv||String(sv.cuId)!==String(c.id))return;
  const draft=sv,frame=cuTop();
  if(frame?.child==='sell'&&source){frame.iban=source;frame.draft=draft;frame.old=old}
  setTimeout(()=>{if(cur==='sell'&&sv===draft&&$('ov').classList.contains('hide'))wdOpen(d.i,source)},450)
};
// v137.5 خواسته صاحب اپ، بازگشت از مشخصات، واریزی یا فرم واریز به همان جستجو و جای فهرست.
ACT.cibDetails=d=>{
  const pos=cibPosition();
  if(!pos||!d.ib||!$('cibQ'))return;
  const c=CU().find(x=>String(x.id)===pos.id);
  if(!cibAllowed(c))return closeSheet();
  const html=cuIbsHTML(c,d.ib);
  if(!html){cibRestore(pos);return toast('این حساب دیگر در فهرست نیست',true)}
  sheet(html);
  $('sheet').scrollTop=0;
  $('sheet').querySelector('.cibDetails')._cibSource={...pos,ib:d.ib};
  $('sheet').querySelector('.cibBack').focus({preventScroll:true})
};
ACT.cibReturn=()=>{
  const pos=$('sheet').querySelector('.cibDetails')?._cibSource;
  if(pos)cibRestore(pos);else closeSheet()
};
function cibPosition(){
  const panel=$('sheet').querySelector('.cibw2');
  if(panel?._cibSource)return panel._cibSource;
  return panel?{id:panel.dataset.owner,q:$('cibQ')?.value||'',top:$('sheet').scrollTop}:null
}
function cibRestore(pos){
  if(!cibAllowed(CU().find(x=>String(x.id)===String(pos.id))))return closeSheet();
  ACT.cuIbs({id:pos.id});
  const q=$('cibQ');if(q){q.value=pos.q;q.oninput()}
  $('sheet').scrollTop=pos.top;
  if(pos.ib)Array.from($('sheet').querySelectorAll('[data-cib-row]')).find(row=>!row.hidden&&row.dataset.ib===pos.ib)?.focus({preventScroll:true})
}
ACT.cuIbs=d=>{const c=CU().find(x=>String(x.id)===String(d.id));if(!cibAllowed(c))return;sheet(cuIbsHTML(c));cibBind(c)};
/* v132.3 خواسته صاحب اپ، سابقهٔ شبا در حساب و فرم واریز فقط با شناسهٔ همین مشتری.
   شبای اصلاح‌شده در گزارش تغییر مدیر می‌ماند. از روی اسم دو حساب را به هم وصل نکن. */
const cibAllowed=c=>!!(c&&!c.del&&!c.sys&&c.grp!=='بانک'&&cuSeen(c)&&can('debt'));
const cibValid=o=>!!o&&ibanOk('IR'+o.d);
function cibHistory(c){
  if(!cibAllowed(c))return [];
  const L=cuIbL(c).slice(),seen=new Set(L.map(o=>o.d));
  for(const z of c.ibPast||[]){
    const d=dg(z.iban||'');if(seen.has(d)||!ibanOk('IR'+d))continue;
    seen.add(d);L.push({d,h:z.holder||'',nm:cuName(c),at:(z.at||'').slice(0,10),n:0,past:1})
  }
  return L
}
// شبایی که تنها در مشخصات مشتری بود با واریز به حساب دیگر از دست نرود.
function cibRemember(c,iban){
  const b=c.bk,d=dg(b?.iban||'');
  if(!ibanOk('IR'+d)||d===dg(iban)||!cuIbL(c).some(o=>o.d===d&&o.pf&&!o.n))return;
  c.ibPast=[{iban:'IR'+d,holder:b.holder||cuName(c),at:b.at||''},...(c.ibPast||[]).filter(z=>z.iban!=='IR'+d)]
}
function cibMatch(c,q){
  const test=ckQM(toEn(q||'').replace(/\bir\s*(?=\d)/ig,'').replace(/(\d)[\s\-‐–]+(?=\d)/g,'$1'));
  return o=>!test||test([cuName(c),o.nm,ibHold(o,c),'بانک '+ibBk(o)].join(' '),o.d+'|'+dg(o.cd||''))
}
const cibSearch=id=>`<div class="fsearch cibSearch">${ic('search')}<input type="search" id="${id}" placeholder="نام، بانک، شبا یا کارت…" aria-label="جستجوی نام مشتری، صاحب حساب، بانک، شبا یا کارت" autocomplete="off" enterkeyhint="search"></div>`;
const cibNone='<div class="cibNone" role="status">حسابی با این مشخصات پیدا نشد</div>';
function cibBind(c){
  const input=$('cibQ');if(!input)return;
  const L=cibHistory(c),rows=$('sheet').querySelectorAll('[data-cib-row]');
  input.oninput=()=>{
    const match=cibMatch(c,input.value);let n=0;
    rows.forEach((row,i)=>{row.hidden=!L[i]||!match(L[i]);if(!row.hidden)n++});
    $('cibCount').textContent=toFa(n);
    $('cibNone').hidden=!!n
  }
}
function wdIbHistory(c){
  const L=cibHistory(c).filter(cibValid);if(!L.length)return '';
  return `<button type="button" class="wdHis" data-act="wdHis" aria-expanded="false" aria-controls="wdPast">${ic('clock')}<b>شباهای قبلی</b><em>${fmt(L.length)}</em>${ic('chev')}</button>
    <div id="wdPast" hidden>${cibSearch('wdQ')}<div id="wdHits"></div></div>`
}
function wdIbHits(c,q){
  const L=cibHistory(c).filter(cibValid).filter(cibMatch(c,q));
  return L.map(o=>{
    const bank=ibBk(o),date=o.at&&o.at.length===10?dates(o.at).fa:'',on=dg($('wdI')?.value||'')===o.d;
    return `<button type="button" class="wdHit${on?' on':''}" data-act="wdUseIb" data-id="${esc(c.id)}" data-ib="${o.d}" aria-pressed="${on}">
      ${bankBadge(bank)||`<i class="c6ibx">${ic('bank')}</i>`}<span><b>${esc(ibHold(o,c))}</b><small>${esc([bank?'بانک '+bank:'',o.past?'مشخصات قبلی':o.n?fmt(o.n)+' واریزی':'مشخصات مشتری',date].filter(Boolean).join(' · '))}</small><bdi dir="ltr">${ibanSp(o.d)}</bdi></span>${ic(on?'check':'chev')}</button>`
  }).join('')||cibNone
}
ACT.wdHis=()=>{
  const c=svCu(),p=$('wdPast'),q=$('wdQ'),hits=$('wdHits');if(!WD||!p||!q||!hits||!cibAllowed(c))return;
  p.hidden=!p.hidden;p.previousElementSibling.setAttribute('aria-expanded',String(!p.hidden));
  if(!p.hidden){q.oninput=()=>{hits.innerHTML=wdIbHits(c,q.value);hits.scrollTop=0};q.oninput()}
};
ACT.wdUseIb=d=>{
  const c=svCu();if(!WD||!$('wdI')||!cibAllowed(c)||String(c.id)!==String(d.id)||String(WD.cu)!==String(c.id))return;
  const o=cibHistory(c).find(z=>z.d===d.ib);
  if(!cibValid(o))return toast('این شبا دیگر در حساب مشتری نیست',true);
  wdRead();WD={...WD,...wdRecipient(c,o),cds:null};wdShow()
};
