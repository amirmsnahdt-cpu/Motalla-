/* ---- v107.9 سندهای هم‌زمان (چند مشتری با هم) ----
   صاحب اپ: «وقتی شلوغ می‌شود، وقتی پنجره مشتری باز است و کارش تمام نشده، بتوانم برای مشتری بعدی سند جدید باز کنم
   و هم‌زمان چند صفحه داشته باشم و تسویه‌ها و فروش و خریدشان انجام شود».
   - سند جاری همان sv است (پیش‌نویسش m_svd)؛ سندهای باز دیگر در m_svp روی همین گوشی می‌مانند (هر کدام با کلید tk).
   - بالای صفحه سند نوار سندهای باز (svtHTML): زدن یکی = سند جاری کنار می‌رود و آن یکی باز می‌شود (هیچ‌کدام ثبت نمی‌شود)؛
     «مشتری بعدی» = سند تازه کنار بقیه؛ × روی سند کنار گذاشته = ثبت و بستن آن سند.
   - «پایان و ثبت سند» سند جاری را ثبت می‌کند و اگر سند باز دیگری هست همان باز می‌شود (svFinish).
   - تا وقتی سند باز دیگری هست، بیرون رفتن از صفحه سند، سند جاری را هم باز نگه می‌دارد (svLeave) و دکمه شناور
     «N سند باز» در همه صفحه‌ها برمی‌گرداند (svtFloat). بی سند باز دیگر، رفتار قبلی (ثبت خودکار هنگام خروج) همان است.
   - شماره سند فقط هنگام ثبت گرفته می‌شود، پس سندهای باز شماره هم را نمی‌گیرند. */
const SVT_MAX=8;
const svtL=()=>{const L=draftLS.get('m_svp',[]);return Array.isArray(L)?L.filter(o=>o&&o.tk&&(o.v===1||o.v===2)):[]};
const svtSet=L=>draftLS.set('m_svp',L);
const svtRows=o=>o?(o.items||[]).length+(o.xr||[]).length+(o.pays||[]).length:0;
const svtCuOf=o=>o&&o.cuId?custs.find(c=>!c.del&&String(c.id)===String(o.cuId))||null:null;
const svtNm=o=>{const c=svtCuOf(o);return c?clean(String(c.name||'').replace(/\s*\([^)]*\)\s*/g,' '))||'حساب شماره '+toFa(c.cno||''):'مشتری انتخاب نشده'};
const svtKey=()=>'t'+Date.now().toString(36)+localKeySuffix();
// v134.9 خواسته صاحب اپ، ثبت و حذف فقط نسخه‌های محلی همان سند را می‌بندند.
// در نسخه‌های قدیمی شناسهٔ پیش‌نویس روی فاکتور نبود. مبلغ و نام مشتری برای تشخیص کافی نیست.
function svDraftLinked(o,t){
  if(!o||!t||t.type!=='inv'||t.draft)return false;
  if(o.edit)return !!(t.del&&!t.edBy&&String(o.edit.tx)===String(t.id));
  if(o.tk&&t.draftKey)return o.tk===t.draftKey;
  if(o.printRef&&t.printRef)return o.printRef===t.printRef;
  if(!o.date||o.date!==t.date||!svtRows(o)||+o.rate!==+t.rate||!!o.tax!==!!t.tax||(+o.disc||0)!==(+t.disc||0))return false;
  for(const key of ['items','xr','pays']){
    const rows=o[key]||[],recorded=t[key]||[];
    if(!Array.isArray(rows)||!Array.isArray(recorded)||rows.length!==recorded.length)return false;
    const saved=key==='pays'?orderedDocPays(rows):rows;
    if(!saved.every((r,i)=>{
      const b=recorded[i];
      if(!r?.pat||!r.pby||r.pat!==b?.pat||r.pby!==b.pby)return false;
      const fields=['k','a','cat','t','pul','m','w','cnt','q','ay','ds','am','amT','pp','ppT','cuId','srcId','entId','img','imgs'];
      if(key==='pays')fields.push('amount');
      return fields.every(k=>JSON.stringify(r[k])===JSON.stringify(b[k]))
    }))return false
  }
  return true
}
function svDropCopies(matches,keepEditor=false){
  if(!keepEditor&&sv&&matches(sv))sv=null;
  const active=draftLS.get('m_svd',null);
  if(active&&matches(active))draftLS.set('m_svd',null);
  const parked=svtL(),left=parked.filter(o=>!matches(o));
  if(left.length!==parked.length)svtSet(left);
  for(const frame of cuTrail)if(frame.old&&matches(frame.old))frame.old=null
}
function svDiscardLocal(o){
  const copy=JSON.stringify(o);
  svDropCopies(d=>d===o||String(d.cuId)===String(o.cuId)&&(o.tk?d.tk===o.tk:JSON.stringify(d)===copy))
}
function svReconcile(){
  svDropCopies(o=>{
    const c=svtCuOf(o);
    return c&&cuSeen(c)&&(c.txs||[]).some(t=>svDraftLinked(o,t))
  })
}
/* سند جاری کنار گذاشته می‌شود (ثبت نمی‌شود). سند خالی (بی مشتری و بی ردیف) نگه داشته نمی‌شود */
function svtPark(){if(!sv)return false;try{if(cur==='sell'&&$('qa')&&typeof qaRead==='function')qaRead()}catch(e){}
  if(!sv.cuId&&!svtRows(sv))return false;if(!sv.tk)sv.tk=svtKey();sv.pk=Date.now();const k=sv.tk,L=svtL().filter(o=>o.tk!==k);L.push(sv);svtSet(L);return true}
/* پیش‌نویس قدیمی مشتری دیگر (m_svd) که قبلاً با سند تازه پاک می‌شد، حالا سند باز می‌ماند */
function svtKeepOld(o){if(!o||!svtRows(o))return;if(!o.tk)o.tk=svtKey();o.pk=Date.now();const L=svtL().filter(x=>x.tk!==o.tk);L.push(o);svtSet(L)}
function svtTake(f){const L=svtL(),i=L.findIndex(f);if(i<0)return null;const o=L.splice(i,1)[0];svtSet(L);return o}
function svtReset(){try{svQO=0;svCuLim=40;svAdd=-1;dkOpen=false}catch(e){}try{if(typeof qaPinned==='function'&&qaPinned())qaUnpin()}catch(e){}}
const svtCount=()=>{const d=sv||draftLS.get('m_svd',null);return svtL().length+(d&&(svtRows(d)||(cur==='sell'&&d.cuId))?1:0)};
/* مانده سند کنار گذاشته (برای نوار) */
function svtRest(o){const keep=sv;try{sv=JSON.parse(JSON.stringify(o));svFix();return svTot().rest||0}catch(e){return 0}finally{sv=keep}}
/* ---- نوار سندهای باز بالای صفحه سند ---- */
function svtHTML(){if(!sv)return '';const L=svtL().slice().sort((a,b)=>(a.pk||0)-(b.pk||0)),c0=svCu();
  const chip=(o,on)=>{const c=svtCuOf(o),n=svtRows(o),r=on?0:svtRest(o),nm=svtNm(o);
    const sub=on?(o.edit?'ویرایش سند '+toFa(o.edit.no):n?toFa(n)+' ردیف · در حال کار':'در حال کار'):(n?toFa(n)+' ردیف'+(r?' · '+(r>0?'طلبکاریم ':'بدهکاریم ')+fmtShort(Math.abs(r)):''):'بی ردیف');
    const av=c?`<span class="svta" style="--h:${cuHue(c)}">${esc(userInit(c.name))}</span>`:`<span class="svta q">${ic('user')}</span>`;
    return on?`<div class="svtc on" aria-current="true">${av}<span class="svtt"><b>${esc(nm)}</b><small>${esc(sub)}</small></span></div>`
      :`<div class="svtc" data-fk="svt:${esc(o.tk)}"><button type="button" class="svtg" data-act="svtGo" data-k="${esc(o.tk)}">${av}<span class="svtt"><b>${esc(nm)}</b><small>${esc(sub)}</small></span></button><button type="button" class="svtx" data-act="svtX" data-k="${esc(o.tk)}" aria-label="ثبت و بستن این سند">${ic('x')}</button></div>`};
  const cur0={...sv,cuId:c0?c0.id:sv.cuId};
  /* v127.2 (صاحب اپ: «آیکون کوچک، فضای زیاد نگیرد»): «مشتری بعدی» یک آیکون کوچک در سرتیتر صفحه است (01-core)؛ این نوار فقط وقتی چند سند باز است، با چیپ‌های کوچک */
  const nx=`<button type="button" class="svtn sm" data-act="svtNew" aria-label="سند هم‌زمان برای مشتری بعدی">${ic('plus')}<span>مشتری بعدی</span></button>`;/* فقط گوشی‌های خیلی باریک (آیکون سرتیتر آنجا پنهان است) */
  if(!L.length)return `<div class="svtb one">${nx}</div>`;
  return `<div class="svtb many" role="tablist" aria-label="سندهای باز">${nx}${chip(cur0,1)}${L.map(o=>chip(o,0)).join('')}</div>`}
ACT.svtNew=()=>{if(!can('debt')){toast('دسترسی این بخش برای حساب شما فعال نیست',true);return}
  if(svtL().length>=SVT_MAX-1){toast('حداکثر '+toFa(SVT_MAX)+' سند باز؛ اول یکی را تمام کنید',true);return}
  if(sv&&!sv.cuId&&!svtRows(sv)){toast('اول مشتری همین سند را انتخاب کنید');const q=$('svQ');if(q)q.focus();return}
  closeSheet();svtPark();const dk=sv&&sv.dk;sv=svBlank('');sv.dk=dk||'';sv.fixCu=false;sv.tk=svtKey();svFix();svKeep();svtReset();svQO=1;render();
  try{$('view').scrollTop=0}catch(e){}setTimeout(()=>{const q=$('svQ');if(q&&cur==='sell')q.focus()},140)};
function svtSwitch(k){const o=svtL().find(x=>x.tk===k);if(!o)return false;closeSheet();svtPark();svtTake(x=>x.tk===k);sv=o;svFix();svKeep();svtReset();render();try{$('view').scrollTop=0}catch(e){}
  setTimeout(()=>{const b=document.querySelector('.svtc.on');if(b){b.scrollIntoView({block:'nearest',inline:'center'});b.classList.add('pop')}},40);return true}
ACT.svtGo=d=>{svtSwitch(d.k)};
/* یک سند باز را از هر صفحه‌ای باز می‌کند */
ACT.svtOpenK=d=>{if(!can('debt')){toast('دسترسی این بخش برای حساب شما فعال نیست',true);return}if(cur==='sell'){svtSwitch(d.k);return}
  const o=svtTake(x=>x.tk===d.k);if(!o)return;if(sv&&(sv.cuId||svtRows(sv)))svtPark();sv=o;svFix();svKeep();svtReset();PARENT.sell=['cust','custs','banks','home','bank'].includes(cur)?cur:'custs';go('sell')};
/* دکمه شناور: آخرین سند باز */
ACT.svtOpen=()=>{if(!can('debt')){toast('دسترسی این بخش برای حساب شما فعال نیست',true);return}
  if(!sv){const d=draftLS.get('m_svd',null);if(d&&(d.v===1||d.v===2)&&(svtRows(d)||d.cuId))sv=d;else{const L=svtL().sort((a,b)=>(a.pk||0)-(b.pk||0)),o=L.pop();if(!o)return;svtTake(x=>x.tk===o.tk);sv=o}}
  svFix();svKeep();svtReset();PARENT.sell=['cust','custs','banks','home','bank'].includes(cur)?cur:'custs';go('sell')};
/* ثبت یک سند کنار گذاشته بی آنکه باز شود */
// v135.1 خواسته صاحب اپ، ردیف باز از زبانهٔ دیگر با اطلاعات فرم روی صفحه ثبت نشود.
function svtCommit(o){const keep=sv;try{sv=JSON.parse(JSON.stringify(o));svFix();
  if(stKind()){toast('ردیف باز سند «'+svtNm(o)+'» را کامل کنید یا ببندید',true);return 0}
  if(!svRows())return 1;if(sv.edit&&sv.sig0&&svSig()===sv.sig0)return 1;
  const er=svErr();if(er){toast('سند «'+svtNm(o)+'» ثبت نشد: '+er+' · بازش کنید و کامل کنید',true);return 0}const R=svCommit();toast(invTitle(R.t)+' «'+svtNm(o)+'» ثبت شد','', 'دیدن سند',()=>invOpen(R.c.id,R.t.id));return 2}
  catch(e){toast('ثبت این سند نشد؛ بازش کنید و دوباره امتحان کنید',true);return 0}finally{sv=keep}}
ACT.svtX=d=>{const o=svtL().find(x=>x.tk===d.k);if(!o)return;const n=svtRows(o),done=()=>{svtTake(x=>x.tk===d.k);render()};
  if(!n){askConfirm('سند خالی «'+svtNm(o)+'» بسته شود؟','بستن',done);return}
  askConfirm('سند «'+svtNm(o)+'» با '+toFa(n)+' ردیف ثبت و بسته شود؟ (مثل «پایان و ثبت سند»، بدون تسویه)','ثبت و بستن',()=>{if(svtCommit(o))done()})};
/* خروج از صفحه سند (go در 01-core): با سند باز دیگر، سند جاری هم باز می‌ماند؛ وگرنه ثبت خودکار قبلی */
function svLeave(){if(!sv)return;if(sv.edit&&sv.sig0===svSig()&&!sv.qa?.k&&!sv.qa?.p&&!sv.qa?.x&&!sv.qa?.pv){sv=null;draftLS.set('m_svd',null);return}if(svtL().length){const p=svtPark();sv=null;draftLS.set('m_svd',null);if(p)toast(toFa(svtL().length)+' سند باز ماند · از دکمه «سند باز» برگردید');return}svAuto('leave')}
/* «پایان و ثبت سند» (15i): ثبت سند جاری؛ اگر سند باز دیگری هست همان باز می‌شود */
/* v112.2 (صاحب اپ: «ثبت سند باید وارد پنجره حساب مشتری شود که بتوانیم چاپ بگیریم، نه جای دیگر یا فهرست مشتری‌ها»): بعد از «پایان و ثبت سند»
   صفحه حساب همان مشتری باز می‌شود (سند تازه بالای گردش) و پیام «… ثبت شد» دکمه «چاپ فاکتور» دارد. ویرایش سندی که از صفحه خود سند باز شده بود به همان سند برمی‌گردد */
function svGoCu(cid){const c=cid!=null&&custs.find(x=>String(x.id)===String(cid)&&!x.del);if(!c||PARENT.sell==='inv'){
    if(docFinalPass?.doc===sv&&!svAuto('leave'))return;
    back();return
  }
  // v137.9 خواسته صاحب اپ، بعد از ثبت خرید آیکون چاپ روی خود سند در دسترس بماند.
  // ذخیرهٔ خودکارِ پیش از بازگشت از دوربین نباید خرید دوم بسازد.
  const L=svAuto.last,prior=sv?.edit&&sv.sig0===svSig()&&!svConflict(c)&&
    c.txs?.find(t=>String(t.id)===String(sv.edit.tx)&&!t.del);
  svAuto('leave');if(sv)return;
  const R=svAuto.last,posted=R!==L&&R?.c===c?R.t:prior;
  if(posted?.dk==='buy'&&!posted.review&&cuSeen(c)){
    PARENT.cust=c.grp==='بانک'?'banks':'custs';navBack=true;invOpen(c.id,posted.id,true);return
  }
  custId=c.id;PARENT.cust=c.grp==='بانک'?'banks':'custs';navBack=true;go('cust');try{$('view').scrollTop=0}catch(e){}
  if(R&&R!==L&&String(R.c.id)===String(c.id))setTimeout(()=>toast(invTitle(R.t)+(R.t.review?' موقت ثبت شد':' ثبت شد'),'','چاپ فاکتور',()=>{invOpen(R.c.id,R.t.id);setTimeout(()=>{if(cur==='inv'&&ACT.invPrint)ACT.invPrint()},420)}),120)}
// v134.8 خواسته صاحب اپ، با ثبت ناموفق همان سند برای اصلاح باقی بماند.
function svFinish(){if(!sv||cur!=='sell')return;
  // v135.3 خواسته صاحب اپ، تنها پایان صریح تسویه می‌تواند تأیید مالی بگیرد
  if(!docFinalPass&&docApproveFinal())return;
  // v137.9 خواسته صاحب اپ، خرید تازه چاپ شود و بقیهٔ سندهای باز در زبانه‌ها بمانند.
  if(!svtL().length||sv.dk==='buy'&&PARENT.sell!=='inv'){svGoCu(sv&&sv.cuId);return}svAuto('leave');if(sv){render();return}
  const L=svtL().sort((a,b)=>(a.pk||0)-(b.pk||0)),o=L.pop();if(!o){back();return}svtTake(x=>x.tk===o.tk);sv=o;svFix();svKeep();svtReset();render();try{$('view').scrollTop=0}catch(e){}
  setTimeout(()=>{const b=document.querySelector('.svtc.on');if(b)b.classList.add('pop');toast('سند «'+svtNm(o)+'» باز شد')},700)}
/* سندهای باز همان مشتری در صفحه حساب (svDraftHTML در 15d) */
function svtCuHTML(c){return svtL().filter(o=>String(o.cuId||'')===String(c.id)).map(o=>{const n=svtRows(o),r=svtRest(o);
  return `<div class="c6dr"><button class="c6drb" data-act="svtOpenK" data-k="${esc(o.tk)}"><span class="c6ni">${ic('edit')}</span><span><b>${o.edit?'ویرایش ناتمام سند '+toFa(o.edit.no):'سند باز (ثبت‌نشده)'}</b><small>${toFa(n)} ردیف${o.date?'، '+esc(dates(o.date).fa):''}${r?'، '+ourLab(-r)+' '+fmt(Math.abs(r)):''} · برای ادامه بزنید</small></span>${ic('back').replace('class="i"','class="i flip"')}</button><button class="c6drx" data-act="svDraftDel" data-cu="${esc(c.id)}" data-k="${esc(o.tk)}" aria-label="دور انداختن پیش‌نویس">${ic('trash')}</button></div>`}).join('')}
/* دکمه شناور «N سند باز» در صفحه‌های دیگر (render در 01-core) */
/* v114.0 (عکس صاحب اپ: دکمه «۲ سند باز · مشتری انتخاب نشده» روی نوار مانده صفحه سند افتاده بود): جای دکمه قبلاً وقتی اندازه گرفته می‌شد که
   نوار پایین هنوز با انیمیشن از پایین بالا می‌آمد (getBoundingClientRect با transform → نوار «زیر صفحه» دیده می‌شد → دکمه ته صفحه). حالا بالای #bottom
   با offsetTop بچه‌ها (بی‌اثر transform) حساب می‌شود، بعد از جا افتادن صفحه و تغییر اندازه دوباره، و ته صفحه به اندازه دکمه جا باز می‌شود که ردیف آخر زیرش نماند.
   زیرنویس دکمه نام همه سندهای باز است؛ سند بی‌مشتری «بدون مشتری» */
const svtNm2=o=>svtCuOf(o)?svtNm(o):'بدون مشتری';
function svtPos(){const b=document.getElementById('svtf'),V=$('view');if(V)V.style.removeProperty('padding-bottom');if(!b||b.classList.contains('hide'))return;
  let y=window.innerHeight;const B=$('bottom');if(B&&getComputedStyle(B).display!=='none'){const r=B.getBoundingClientRect();
    for(const e of B.children){if(e.offsetHeight>4&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden')y=Math.min(y,r.top+e.offsetTop)}}
  const bt=Math.max(14,window.innerHeight-y+10);b.style.bottom=bt+'px';
  if(V){const vr=V.getBoundingClientRect(),need=Math.max(0,vr.bottom-(window.innerHeight-bt-b.offsetHeight-12)),pb=parseFloat(getComputedStyle(V).paddingBottom)||0;
    if(need>pb)V.style.setProperty('padding-bottom',Math.ceil(need)+'px','important')}}
function svtFloat(){let b=document.getElementById('svtf');const n=cur==='sell'||!TOKEN?0:svtCount();
  if(!n){if(b)b.classList.add('hide');const V=$('view');if(V)V.style.removeProperty('padding-bottom');return}
  if(!b){b=document.createElement('button');b.id='svtf';b.type='button';b.setAttribute('data-act','svtOpen');document.body.appendChild(b);window.addEventListener('resize',()=>svtPos())}
  const L=svtL().sort((a,c)=>(c.pk||0)-(a.pk||0)),d=sv||draftLS.get('m_svd',null),A=(d&&(svtRows(d)||d.cuId)?[d]:[]).concat(L),nm=[...new Set(A.map(svtNm2))];
  b.innerHTML=`<span class="svtfi">${ic('edit')}</span><span><b>${toFa(n)} سند باز</b><small>${esc(nm.join('، '))}</small></span>`;b.classList.remove('hide');
  requestAnimationFrame(()=>requestAnimationFrame(svtPos));clearTimeout(svtFloat.t);svtFloat.t=setTimeout(svtPos,450)}
