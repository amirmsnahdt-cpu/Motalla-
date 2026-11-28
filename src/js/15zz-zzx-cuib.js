/* ============ v109.6 حساب‌های بانکی مشتری‌هایی که به آنها بدهکاریم ============
   خواسته صاحب اپ (عکس فهرست مشتری‌ها): «برای مشتری‌هایی که بهشون بدهکاریم حساب‌های بانکی مشتری‌ها را می‌خواهم؛ هم در این قسمت هم در قسمت تخصیص از مشتری به مشتری».
   cuIbL(c) = شباهای همین حساب: پروفایل (c.bk) + همه واریزی‌هایی که به این حساب بسته‌اند (mgCu = cuId یا wd.cu)، هر شبا یک‌بار، تازه‌ترین اول
   (یک بار برای همه حساب‌ها ساخته می‌شود و تا عوض شدن داده‌ها می‌ماند). نمایش: ردیف فهرست مشتری‌ها وقتی بدهکاریم (cuIbRow → پنجره cuIbs با کپی شبا)،
   فهرست «حواله به مشتری» دستگاه تسویه و سرتیتر شخص انتخاب‌شده (cuIbTx)، فهرست انتخاب «حواله به مشتری» پنجره ردیف سند (oweSub). */
let CIBC=null;
const ibD=i=>String(i||'').replace(/^IR/i,'').replace(/\D/g,'').slice(-24);
function cuIbMap(){const sig=[DVN.m_entries||0,DVN.m_custs||0,entries.length,custs.length].join('|');if(CIBC&&CIBC.s===sig)return CIBC.m;const M=new Map();
  const add=(cu,iban,holder,card,at,nm)=>{const d=ibD(iban);if(d.length<20)return;const k=String(cu);let L=M.get(k);if(!L)M.set(k,L=new Map());const o=L.get(d);
    if(o){o.n++;if(at&&at>o.at){o.at=at;if(holder)o.h=holder;if(card)o.cd=card}else if(!o.h&&holder)o.h=holder}else L.set(d,{d,h:holder||'',cd:card||'',at:at||'',n:1,nm:nm||''})};
  for(const c of custs)if(!c.del&&!c.sys&&c.bk&&c.bk.iban)add(c.id,c.bk.iban,clean(c.bk.holder||''),c.bk.card||'','9',cuName(c));
  for(const e of entries){if(e.del||!e.iban)continue;const cu=mgCu(e);if(cu==null||cu==='')continue;add(cu,e.iban,clean(e.holder||''),e.card||'',e.payDate||e.entryDate||String(e.createdAt||'').slice(0,10),clean(e.name||''))}
  const R=new Map();M.forEach((L,k)=>R.set(k,[...L.values()].sort((a,b)=>String(b.at).localeCompare(String(a.at))||b.n-a.n)));CIBC={s:sig,m:R};return R}
const cuIbL=c=>c?(cuIbMap().get(String(c.id))||[]):[];
const ibHold=(o,c)=>o.h||o.nm||(c?cuName(c):'');
const ibBk=o=>ibanBank('IR'+o.d)||'';
/* شبای کوتاه: «…۱۲۳۴» (چهار رقم آخر) */
const ibTail=o=>'…'+toFa(o.d.slice(-4));
function cuIbTx(c,sh){const L=cuIbL(c);if(!L.length)return '';const o=L[0];return [ibBk(o),ibTail(o),ibHold(o,c)].filter(Boolean).join(' · ')+(L.length>1&&!sh?' · +'+toFa(L.length-1)+' حساب':'')}
/* ردیف فهرست مشتری‌ها (فقط وقتی بدهکاریم): یک خط فشرده؛ زدنش پنجره همه حساب‌ها را باز می‌کند (رویداد خودش، نه باز کردن حساب) */
function cuIbRow(c,b){if(!b||!(+b.R>0)||c.grp==='بانک')return '';const L=cuIbL(c);if(!L.length)return '';const o=L[0];
  return `<span class="c6ib" role="button" tabindex="0" data-act="cuIbs" data-id="${c.id}" aria-label="حساب‌های بانکی ${esc(cuName(c))}">${bankBadge(ibBk(o))||`<i class="c6ibx">${ic('bank')}</i>`}<bdi dir="ltr">${ibTail(o)}</bdi><em>${esc(ibHold(o,c))}</em>${L.length>1?`<u>+${toFa(L.length-1)}</u>`:''}</span>`}
function cuIbsHTML(c){const L=cuIbL(c),R=cuBal(c).R;
  return `<div class="sh-h"><div><b>حساب‌های بانکی</b><small class="shsub">${esc(cuName(c))}${R>0?' · بدهکاریم '+fmt(R)+' تومان':''}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="cibw">${L.length?L.map((o,i)=>{const bk=ibBk(o),h=ibHold(o,c),ib='IR'+o.d;return `<div class="cib${i?'':' f'}"><div class="cibh">${bankBadge(bk)||`<i class="c6ibx">${ic('bank')}</i>`}<span><b>${esc(h||'صاحب حساب نامشخص')}</b><small>${bk?'بانک '+esc(bk):'بانک نامشخص'}${o.at&&o.at!=='9'?' · آخرین واریز '+esc(dates(o.at).fa):''}${o.n>1?' · '+toFa(o.n)+' بار':''}</small></span>${i?'':'<em>تازه‌ترین</em>'}</div>
    <button type="button" class="cibv cp" data-cp="${esc(ib)}" aria-label="کپی شبا"><bdi dir="ltr">${esc(ibanSp(ib))}</bdi><span class="kcp">${ic('copy')}</span></button>
    ${o.cd?`<button type="button" class="cibv cp" data-cp="${esc(o.cd)}" aria-label="کپی کارت"><bdi dir="ltr">${esc(toFa(String(o.cd).replace(/(\d{4})(?=\d)/g,'$1 ')))}</bdi><span class="kcp">${ic('copy')}</span></button>`:''}
    <button type="button" class="cibc cp" data-cp="${esc((h?h+'\n':'')+ib)}">${ic('copy')} کپی شبا و نام برای فرستادن</button></div>`}).join(''):`<div class="cibn">برای این حساب هنوز شبایی ثبت نشده است.</div>`}</div>`}
ACT.cuIbs=d=>{const c=custs.find(x=>String(x.id)===String(d.id));if(!c)return;sheet(cuIbsHTML(c))};
