/* ===== v110.1 فهرست اصلاح «خرید دو بار ثبت‌شده» =====
   صاحب اپ: «مبلغ واریزی ۳۸۵ بوده، نرم‌افزار خودش کرده ۷۷۰؛ واریزی‌های امروز ۹ میلیارد بوده، شده ۱۸ — این باگ‌ها را نمی‌خواهم».
   ریشه (15q wdFit): همان خرید یک بار با «خرید دستی» (سند خودکار + واریزی) و یک بار دیگر به‌صورت ردیف در همان سند ثبت می‌شد و واریزی بی‌صدا هم‌اندازه بدهی
   تازه می‌شد. از این نسخه واریزی خودکار بزرگ نمی‌شود؛ این فایل واریزی‌هایی را که پیش از این نسخه این‌طور بزرگ شده‌اند پیدا می‌کند:
   سند واریزی (depDoc) که دو ردیف خرید یکسان دارد (همان جنس، وزن/تعداد و مبلغ). «حذف ردیف تکراری» سند را با همان سازوکار ویرایش سند (docMake)
   دوباره ثبت می‌کند؛ wdFit واریزیِ ارسال‌نشده را خودکار به اندازه درست برمی‌گرداند (کم شدن همیشه خودکار است). بخش ارسال‌شده عوض نمی‌شود و پیامش می‌آید؛
   واریزی تأییدشده (بانک پرداخت کرده) بعد از اصلاح سند، اضافه پرداخت را به‌صورت طلب ما از مشتری نشان می‌دهد. هیچ چیز بی تأیید کاربر عوض نمی‌شود. */
function dupRows(t){const X=(t&&t.xr)||[],first=new Map(),D=[];
  X.forEach((x,i)=>{if(!x||x.t!=='buy')return;const n=x.a==='gold'?+x.w||0:+x.q||0,a=Math.round(+x.amount||0);if(!(n>0)||!(a>0))return;const k=x.a+'|'+n+'|'+a;
    if(!first.has(k)){first.set(k,i);return}const j=first.get(k);/* ردیف نشان‌دار واریزی (dpr) می‌ماند، نسخه دیگر برداشته می‌شود */if(x.dpr&&!X[j].dpr){D.push(j);first.set(k,i)}else D.push(i)});return D}
function dupL(){const sig=(DVN.m_entries||0)+'|'+(DVN.m_custs||0)+'|'+entries.length+'|'+custs.length+'|'+todayISO();if(window.__dupc&&window.__dupc.s===sig)return window.__dupc.L;
  const from=isoAdd(todayISO(),-20),L=[],seen=new Set();
  for(const e of entries){if(!e||e.del||e.splitOf!=null||!e.wd||String(e.entryDate||'')<from)continue;let D=null;try{D=depDoc(e)}catch(_){D=null}if(!D)continue;const R=dupRows(D.t);let o=null;
    if(R.length)o={e,D,R,amt:R.reduce((s,i)=>s+Math.round(+((D.t.xr||[])[i]||{}).amount||0),0)};
    else{/* همان خرید به‌صورت سند جدای دیگری در همان حساب (همان ردیف‌های خرید، تا ۳ روز فاصله) */const T2=dupDocOf(D,t=>dupOkH(e,dupKey({D,dd:t})));if(T2)o={e,D,R:[],dd:T2,amt:dupBuySum(T2)}}
    if(!o)continue;o.k=dupKey(o);/* v110.3: هر جفت سند یک بار (دو واریزی همان جفت دو کارت نمی‌سازند)؛ «بررسی شد» = این مورد دیگر نمی‌آید */if(seen.has(o.k)||dupOkH(e,o.k))continue;seen.add(o.k);L.push(o)}
  window.__dupc={s:sig,L};return L}
/* کلید یک مورد: شماره سندها (با ویرایش سند شماره نمی‌ماند ولی شناسه عوض می‌شود) */
/* موردهای «بررسی شد» روی واریزی (فهرست کلیدها؛ داده‌های قبلی یک رشته) */
const dupOkL=e=>Array.isArray(e.dupOk)?e.dupOk:e.dupOk?[String(e.dupOk)]:[],dupOkH=(e,k)=>dupOkL(e).includes(k);
const dupKey=o=>o.dd?'d'+[String(o.D.t.no),String(o.dd.no)].sort().join('-'):'r'+o.D.t.no+':'+o.amt;
const dupSig=t=>(t.xr||[]).filter(x=>x&&x.t==='buy').map(x=>x.a+'|'+(x.a==='gold'?+x.w||0:+x.q||0)+'|'+Math.round(+x.amount||0)).sort().join(',');
const dupBuySum=t=>(t.xr||[]).filter(x=>x&&x.t==='buy').reduce((s,x)=>s+Math.round(+x.amount||0),0);
function dupDocOf(D,skip){const sg=dupSig(D.t);if(!sg)return null;const d0=String(D.t.date||'');
  return (D.c.txs||[]).find(t=>t&&!t.del&&t.type==='inv'&&t.id!==D.t.id&&!t.lk&&!t.pd&&!t.bl&&!t.bd&&dupSig(t)===sg&&!(skip&&skip(t))&&Math.abs((new Date(String(t.date||d0)+'T12:00:00')-new Date(d0+'T12:00:00'))/864e5)<=3)||null}
const dupSt=e=>{const F=entries.filter(z=>!z.del&&(z.id===e.id||z.splitOf===e.id)),fam=F.reduce((s,z)=>s+(+z.amount||0),0),sent=F.filter(z=>z.sentBid!=null),ok=sent.some(z=>{const q=entBI(z);return q&&q.it.st==='ok'});
  return {fam,sent:sent.length>0,ok}};
/* واریزی بعد از اصلاح: تأییدشده همان می‌ماند؛ وگرنه حداکثر بدهی خود سند بعد از برداشتن ردیف تکراری */
const dupAfter=o=>{const S=dupSt(o.e);if(S.ok)return S.fam;const own=Math.max(0,Math.round(txD(o.D.t).r||0)-o.amt);return Math.min(S.fam,own)};
function dupHomeCard(){if(!can('edit')&&!can('debt'))return '';const L=dupL();if(!L.length)return '';const s=L.reduce((a,o)=>a+o.amt,0);
  return `<button class="dupc" data-act="dupOpen"><span class="dupi">${ic('alert')}</span><span class="tx"><b>${toFa(L.length)} سند خرید، ردیف تکراری دارد</b><small>ردیف‌های تکراری ${fmt(s)} تومان · بررسی و اصلاح</small></span>${ic('back').replace('class="i"','class="i flip"')}</button>`}
function dupRowH(o){const {e,D,amt}=o,S=dupSt(e),x=(D.t.xr||[])[o.R[0]]||{},q=x.a==='gold'?wFmt(+x.w)+' گرم':toFa(String(x.q||''))+' '+esc((XA[x.a]||{}).u||'');
  const st=S.ok?'<em class="dupk r">بانک پرداخت کرده</em>':S.sent?'<em class="dupk y">در لیست بانک</em>':'<em class="dupk g">هنوز به بانک نرفته</em>';
  if(o.dd)return `<div class="dupr"><div class="duph"><b>${esc(fullName(e))}</b>${st}</div><small>احتمالاً همین خرید دو بار سند خورده (همان وزن و مبلغ): ${esc(invTitle(D.t))} و ${esc(invTitle(o.dd))} · هر کدام ${fmt(amt)} تومان</small>
  <small class="dupw">اگر واقعاً دو خرید جدا نیست، سند اضافه را باز کنید و «حذف» را بزنید؛ واریزیِ هنوز نرفته به بانک خودکار درست می‌شود.</small>
  <span class="dupb"><button class="dupg" data-act="dupDoc" data-id="${e.id}" data-dd="1">${ic('inv')}<span>دیدن سند ${esc(toFa(String(o.dd.no)))}</span></button><button class="dupo" data-act="dupOk" data-id="${e.id}">${ic('check')}<span>بررسی شد · درست است</span></button></span></div>`;
  return `<div class="dupr"><div class="duph"><b>${esc(fullName(e))}</b>${st}</div><small>${esc(invTitle(D.t))} · ردیف تکراری ${esc(xrLab(x))} ${q} · ${fmt(amt)} تومان</small>
  <div class="dupn"><span>واریزی الان <b>${fmt(S.fam)}</b></span><span>بعد از اصلاح <b>${fmt(dupAfter(o))}</b></span></div>
  ${S.ok&&S.fam>Math.max(0,Math.round(txD(D.t).r||0)+S.fam-amt)?`<small class="dupw">بانک ${fmt(S.fam)} پرداخت کرده؛ بعد از اصلاح سند، اضافه‌پرداخت به‌صورت طلب ما از این مشتری دیده می‌شود.</small>`:S.ok?'':S.sent?'<small class="dupw">بخشی که به بانک رفته عوض نمی‌شود؛ پیامش بعد از اصلاح می‌آید.</small>':''}
  <span class="dupb"><button class="dupg" data-act="dupFix" data-id="${e.id}">${ic('trash')}<span>حذف ردیف تکراری</span></button><button class="dups" data-act="dupDoc" data-id="${e.id}">${ic('inv')}<span>دیدن سند</span></button></span><button class="dupo w" data-act="dupOk" data-id="${e.id}">${ic('check')}<span>بررسی شد · دو خرید جدا و درست است</span></button></div>`}
function dupHTML(){const L=dupL();return `<div class="sh-h"><div><b>خرید دو بار ثبت‌شده</b><small class="shsub">همان خرید یک بار با خرید دستی و یک بار در سند</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="dupl">${L.length?L.map(dupRowH).join(''):'<div class="muted dupe">موردی نمانده ✓</div>'}</div>`}
/* کارت همان واریزی در صفحه جزئیات */
function dupEntHTML(e){if(!e||(!can('edit')&&!can('debt')))return '';const o=dupL().find(z=>z.e.id===e.id);if(!o)return '';if(o.dd)return `<div class="dgap dupx"><div class="dgh"><i>${ic('alert')}</i><span><b>احتمالاً این خرید دو بار سند خورده</b><small>${esc(invTitle(o.D.t))} و ${esc(invTitle(o.dd))} · هر کدام ${fmt(o.amt)} تومان</small></span></div><div class="dgb"><button class="dgp" data-act="dupDoc" data-id="${e.id}" data-dd="1">${ic('inv')}<span>دیدن سند اضافه</span></button><button class="dgs" data-act="dupOk" data-id="${e.id}">بررسی شد · درست است</button></div></div>`;
  return `<div class="dgap dupx"><div class="dgh"><i>${ic('alert')}</i><span><b>این خرید دو بار در سند آمده</b><small>${esc(invTitle(o.D.t))} · ردیف تکراری ${fmt(o.amt)} تومان${dupAfter(o)<dupSt(e).fam?' · واریزی '+fmt(dupSt(e).fam-dupAfter(o))+' تومان بیشتر از خرید است':''}</small></span></div>
  <div class="dgb"><button class="dgp" data-act="dupFix" data-id="${e.id}">${ic('trash')}<span>حذف ردیف تکراری</span></button><button class="dgs" data-act="dupOk" data-id="${e.id}">بررسی شد · درست است</button></div></div>`}
ACT.dupOpen=()=>{sheet(dupHTML())};
ACT.dupDoc=d=>{const o=dupL().find(z=>String(z.e.id)===String(d.id));if(o){closeSheet();invOpen(o.D.c.id,(d.dd&&o.dd?o.dd:o.D.t).id)}};
ACT.dupFix=d=>{const o=dupL().find(z=>String(z.e.id)===String(d.id));if(!o||o.dd)return;if(!can('debt')&&!can('edit')){toast('دسترسی اصلاح سند برای حساب شما فعال نیست',true);return}
  const {e,D,R,amt}=o,S0=dupSt(e),no=D.t.no,inSheet=!!document.querySelector('#sheet .dupl');
  askConfirm('ردیف تکراری ('+fmt(amt)+' تومان) از '+invTitle(D.t)+' حذف شود؟ واریزی «'+fullName(e)+'» به اندازه خرید واقعی برمی‌گردد.','حذف ردیف تکراری',()=>{
    const X=dupL().find(z=>z.e.id===e.id);if(!X){toast('این سند همین حالا عوض شد؛ دوباره نگاه کنید',true);return}
    let r=null;window.__audbg=(window.__audbg||0)+1;try{r=docMake(X.D.c,s=>{Object.assign(s,invSv(X.D.c,X.D.t));s.edit={tx:X.D.t.id,no:X.D.t.no};s.xr=(s.xr||[]).filter((_,i)=>!X.R.includes(i))})}catch(err){console.warn('dupFix',err)}finally{window.__audbg--}
    if(!r){toast('اصلاح انجام نشد',true);return}const cut=dupSentCut(e,X.D.c,no,r.t);const S1=dupSt(e);window.__dupc=null;
    logA('edit','حذف ردیف خرید تکراری',cuName(X.D.c)+' | سند '+toFa(no)+' | '+fmt(amt)+' تومان | واریزی '+fmt(S0.fam)+' ← '+fmt(S1.fam),{cu:X.D.c.id,tx:r.t.id,ids:[e.id]});
    if(inSheet){if(dupL().length)sheet(dupHTML());else closeSheet()}render();toast('سند '+toFa(no)+' اصلاح شد · واریزی '+fmt(S1.fam)+' تومان')})};

/* واریزی‌ای که به لیست بانک رفته ولی هنوز تأیید نشده: بخش اضافه از ردیف لیست هم کم می‌شود (مثل «بانک مبلغ کمتری واریز کرد؟» ولی بدون مانده،
   چون آن مبلغ اصلاً بدهی ما نیست). لیست بایگانی‌شده و ردیف تأییدشده دست نمی‌خورد */
function dupSentCut(e,c,no,t){try{memoClear();const own=Math.max(0,Math.round(txD(t).r||0)),pend=wdPend(c,no);let over=pend-own;if(!(over>0))return 0;const now=new Date().toISOString();let got=0;
  const F=entries.filter(z=>!z.del&&(z.id===e.id||z.splitOf===e.id)&&z.sentBid!=null).map(z=>({z,q:entBI(z)})).filter(o=>o.q&&o.q.it.st!=='ok'&&o.q.it.st!=='fail'&&!o.q.b.closed).sort((a,b)=>(+b.q.it.amount||0)-(+a.q.it.amount||0));
  for(const {z,q} of F){if(over<=0)break;const k=Math.min(over,+q.it.amount||0);if(!(k>0))continue;z.amount=Math.max(0,(+z.amount||0)-k);z.updatedAt=now;z.updatedBy=who();q.it.amount=(+q.it.amount||0)-k;if(q.it.total!=null)q.it.total=Math.max(0,(+q.it.total||0)-k);q.it.at=now;over-=k;got+=k}
  if(got){if(e.wd)e.wd.amt=Math.max(0,Math.round((+e.wd.amt||0)-got));saveE();saveB();memoClear();alloc=null;logA('split','کم شدن ردیف لیست بانک بعد از حذف خرید تکراری',fullName(e)+' | سند '+toFa(no)+' | '+fmt(got)+' تومان',{ids:[e.id]})}return got}catch(err){console.warn('dupSentCut',err);return 0}}

/* v110.3 (صاحب اپ: «این قسمت باید تأیید هم داشته باشد که بعد از چک کردن از اعلان برود»): «بررسی شد · درست است» = این مورد (همان جفت سند / همان ردیف)
   دیگر نه در کارت صفحه اصلی می‌آید نه در صفحه واریزی. روی خود واریزی ذخیره و همگام می‌شود (e.dupOk = کلید مورد)؛ اگر سند بعداً تکراری دیگری پیدا کند کلید فرق می‌کند و دوباره می‌آید */
ACT.dupOk=d=>{const o=dupL().find(z=>String(z.e.id)===String(d.id));if(!o)return;if(!can('debt')&&!can('edit')){toast('دسترسی این کار برای حساب شما فعال نیست',true);return}
  const now=new Date().toISOString(),E=[o.e];if(o.dd){const e2=entries.find(z=>!z.del&&z.splitOf==null&&z.wd&&String(z.wd.cu)===String(o.D.c.id)&&String(z.wd.no)===String(o.dd.no));if(e2)E.push(e2)}
  E.forEach(e=>{const L=dupOkL(e);if(!L.includes(o.k))e.dupOk=L.concat(o.k).slice(-20);e.updatedAt=now;e.updatedBy=who()});saveE();window.__dupc=null;
  logA('edit','بررسی خرید تکراری · درست است',cuName(o.D.c)+' | '+(o.dd?'سند '+toFa(o.D.t.no)+' و '+toFa(o.dd.no):'سند '+toFa(o.D.t.no))+' | '+fmt(o.amt)+' تومان',{ids:E.map(e=>e.id)});
  if(document.querySelector('#sheet .dupl')){if(dupL().length)sheet(dupHTML());else closeSheet()}render();toast('بررسی شد ✓ دیگر در اعلان نمی‌آید')};
