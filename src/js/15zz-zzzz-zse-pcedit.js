/* ============ v126.1 (خواسته صاحب اپ: «از همین قسمت مبلغی که تخصیص داده شده را بشود ادیت کرد، نه اینکه حذفش کرد و دوباره تخصیص داد») ============
   روی صفحه واریزی، هر ردیف بانکیِ «پرداخت این واریزی» (تخصیص‌خورده، ارسال‌شده، حتی تأییدشده/پیگیری‌دار) با کشیدن به راست «ویرایش مبلغ» دارد؛
   در پنجره رسید/پیگیری همان ردیف هم «ویرایش مبلغ این بانک» هست (جای «بانک مبلغ کمتری واریز کرد؟»).
   قاعده‌ها (جمع واریزی، تسویه‌های مشتری، سند فروشنده و بانک‌های دیگر هرگز عوض نمی‌شوند):
   • کم کردن → مبلغ کم‌شده «مانده» بدون بانک می‌شود (اگر واریزی اصلی خودش بانک ندارد، به همان اضافه می‌شود؛ وگرنه بخش مانده depRemAdd)؛
   • زیاد کردن → فقط از مانده‌های بدون بانکِ همین واریزی برداشته می‌شود (اول بخش‌های مانده، بعد مانده خود واریزی اصلی)؛ از بانک دیگری چیزی برداشته نمی‌شود؛
     اگر همه مانده خود واریزی اصلی (بدون تسویه مشتری) برداشته شود، به‌جای صفر ماندنش، خود واریزی اصلی جای این بخش را می‌گیرد (pceSwap)؛
   • ردیف ارسال‌شده: مبلغ ردیف لیست پیگیری هم با آن عوض می‌شود (سرور برای این کار مجوز «ویرایش واریزی» می‌خواهد)؛ لیست بایگانی‌شده عوض نمی‌شود. */
let PCE=null;
PERM_OF.pceOpen=d=>d&&d.b?'edit':'split';
const pceNet=z=>Math.max(0,(+z.amount||0)-stlSum(z));
function pceInfo(id){const x=validated().find(r=>String(r.id)===String(id));if(!x||x.full)return null;const e=entries.find(z=>z.id===x.id);if(!e)return null;
  const rid=famRoot(x),root=entries.find(z=>z.id===rid)||e,q=e.sentBid!=null?entBI(e):null,sid=q?'':pkSrcOf(e.id);if(!q&&!sid)return null;
  const so=q?sources.find(z=>z.name===q.it.src)||null:sources.find(z=>String(z.id)===String(sid))||null,nm=q?q.it.src||'بانک':srcName(sid)||'بانک';
  const cur=q&&q.it.amount!=null?+q.it.amount||0:+x.amount||0,A=depAllocSet();
  const P=entries.filter(z=>!z.del&&(z.id===rid||z.splitOf===rid)&&z.id!==e.id&&z.sentBid==null&&!A.has(String(z.id))&&!pkSrcOf(z.id)),pool=P.reduce((a,z)=>a+pceNet(z),0);
  return {x,e,rid,root,q,sid,so,nm,cur,P,pool,lk:!!q&&ssLock(q.it),cl:!!q&&q.b.closed}}
/* چرا نمی‌شود؟ (یا '' = می‌شود) */
function pceWhy(I){if(!I)return 'این ردیف بانک ندارد یا واریزی کامل با مشتری تسویه شده';if(I.cl)return 'لیست پیگیری این واریزی بایگانی شده؛ اول «بازگشایی لیست» را بزنید';
  if(I.q?!(isAdmin()||can('edit')):!can('split'))return I.q?'عوض کردن مبلغ واریزِ ارسال‌شده مجوز «ویرایش واریزی» می‌خواهد':'دسترسی «تقسیم» برای حساب شما فعال نیست';return ''}
const pceOk=id=>!pceWhy(pceInfo(id));
/* خود واریزی اصلی (بدون بانک، بدون تسویه) جای بخش e را می‌گیرد: همان بانک، همان ردیف پیگیری، همان تخصیص؛ بخش e حذف می‌شود */
function pceSwap(I,a,now){const {e,root,q}=I;root.amount=a;root.updatedAt=now;root.updatedBy=who();if(e.payDate&&e.payDate!==root.payDate)root.payDate=e.payDate;if(e.unlk)root.unlk=(root.unlk||[]).concat(e.unlk);
  if(q){root.sentBid=e.sentBid;q.it.id=root.id;q.it.amount=a;if(q.it.total!=null)q.it.total=a;q.it.at=now}
  allParts().forEach(p=>{const L=p.ids||[],i=L.indexOf(e.id);if(i<0)return;if(L.includes(root.id))L.splice(i,1);else L[i]=root.id});
  entries=entries.filter(z=>z.id!==e.id);return root.id}
/* مبلغ بخش id را a تومان می‌کند؛ نتیجه {id(ردیفی که بعد از کار نشان داده شود), d, rem} یا {err} */
function pceApply(id,a){const I=pceInfo(id),w=pceWhy(I);if(w)return {err:w};a=Math.round(+a||0);if(!(a>0))return {err:'مبلغ را وارد کنید؛ برای برداشتن کل بانک «حذف تخصیص» را بزنید'};
  const {e,q,root,rid}=I,d=a-I.cur;if(!d)return {same:1};if(d>I.pool)return {err:I.pool?'بیشتر از '+fmt(I.cur+I.pool)+' تومان نمی‌شود؛ مانده بدون بانک این واریزی همین '+fmt(I.pool)+' تومان است':'این واریزی مانده بدون بانک ندارد؛ زیاد کردن این بانک یعنی کم کردن بانک دیگری — اول مبلغ آن بانک را کم کنید'};
  const now=new Date().toISOString(),W=who(),put=v=>{e.amount=(+e.amount||0)+v;e.updatedAt=now;e.updatedBy=W;if(q){q.it.amount=(+q.it.amount||0)+v;if(q.it.total!=null)q.it.total=(+q.it.total||0)+v;q.it.at=now}};
  let show=e.id,rem=0;
  if(d<0){const r=-d;put(-r);rem=r;const rp=I.P.find(z=>z.id===rid);
    if(rp){root.amount=(+root.amount||0)+r;root.updatedAt=now;root.updatedBy=W}else depRemAdd(root,r)}
  else{let need=d;const dead=new Set();
    for(const p of I.P.filter(z=>z.id!==rid).sort((u,v)=>v.id-u.id)){if(need<=0)break;const k=Math.min(pceNet(p),need);if(!(k>0))continue;p.amount=(+p.amount||0)-k;p.updatedAt=now;p.updatedBy=W;need-=k;if(!((+p.amount||0)>0))dead.add(p.id)}
    if(need>0){const rp=I.P.find(z=>z.id===rid);if(!rp)return {err:'این واریزی همین الان عوض شد؛ دوباره امتحان کنید'};
      if(need>=pceNet(root)&&!stlSum(root)&&!stlSum(e)){if(dead.size)entries=entries.filter(z=>!dead.has(z.id));show=pceSwap(I,a,now);dead.clear();need=0}
      else{root.amount=(+root.amount||0)-need;root.updatedAt=now;root.updatedBy=W;need=0;put(d)}}
    else put(d);
    if(dead.size)entries=entries.filter(z=>!dead.has(z.id))}
  memoClear();alloc=null;famTidy(rid);saveE();if(q)saveB();saveD();memoClear();alloc=null;
  logA('split','ویرایش مبلغ یک بانک',fullName(root)+' | «'+I.nm+'» '+fmt(I.cur)+' ← '+fmt(a)+' تومان'+(d<0?' | مانده بدون بانک +'+fmt(-d):' | از مانده بدون بانک '+fmt(d))+(I.q?' | ردیف پیگیری هم عوض شد':''),{ids:[rid]});
  return {id:show,d,rem}}
/* ---------- پنجره ---------- */
function pceRes(v){const I=PCE&&pceInfo(PCE.id);if(!I)return '';const d=v-I.cur,mx=I.cur+I.pool;
  const card=(c,i,t,s,am)=>`<div class="bf3d ${c}"><span class="bf3di">${ic(i)}</span><span class="tx"><b>${t}</b>${s?`<small>${s}</small>`:''}</span>${am?`<em>${am}</em>`:''}</div>`;
  if(!v)return card('n','info','مبلغ تازه این بانک را بزنید','برای برداشتن کل بانک، «حذف تخصیص» را بزنید','');
  if(!d)return card('n','check','بدون تغییر',I.pool?'تا '+fmt(mx)+' تومان می‌شود زیادش کرد (از مانده بدون بانک)':'برای زیاد کردن، این واریزی مانده بدون بانک ندارد','');
  if(d<0)return card('r','arD','این مقدار «مانده» بدون بانک می‌شود','بعداً از همین صفحه یا لیست واریز، بانکش را انتخاب کنید','−'+fmt(-d));
  if(d>I.pool)return card('r','info','بیشتر از مانده بدون بانک',I.pool?'حداکثر '+fmt(mx)+' تومان؛ از بانک‌های دیگر چیزی برداشته نمی‌شود':'این واریزی مانده بدون بانک ندارد؛ اول مبلغ بانک دیگری را کم کنید','');
  const av=!I.q&&I.so?srcAv(I.so,new Set(famOf(I.x).map(r=>String(r.id)))):null;
  return card('b','arU','از مانده بدون بانک برداشته می‌شود',(I.pool-d?'مانده بعد از آن '+fmt(I.pool-d)+' تومان':'مانده این واریزی تمام می‌شود')+(av!=null?'، قابل تخصیص «'+esc(I.nm)+'» '+(av-v<0?'<i class="pcen">':'')+fmt(av-v)+(av-v<0?'</i>':'')+' بعد از این':''),'+'+fmt(d))}
function pceHTML(){const I=pceInfo(PCE.id);if(!I)return '';const bk=I.so&&acBank(I.so),it=I.q&&I.q.it,st=it?(it.st==='ok'?'واریز شد':it.st==='fail'?'ناموفق':'ارسال شده، در انتظار تأیید'):'تخصیص خورده، هنوز ارسال نشده',v=PCE.v;
  const chip=(t,a)=>`<button type="button" class="pcec${a===v?' on':''}" data-act="pceQ" data-v="${a}">${t}</button>`;
  const lkw=I.lk?[it.st==='ok'?'تأیید بانک':'',it.tn?'شماره پیگیری':'',(it.imgs||[]).length||it.img?'رسید':''].filter(Boolean).join('، '):'';
  return `<div class="sh-h"><div><b>ویرایش مبلغ این بانک</b><small class="shsub">${esc(fullName(I.x))}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="pce">
   <div class="pceb">${bk?bankBadge(bk):`<span class="pcei">${ic('bank')}</span>`}<span class="tx"><b>${esc(I.nm)}</b><small>${st}${it&&it.tn?'، پیگیری '+esc(toFa(it.tn)):''}</small></span><span class="pcev"><small>الان</small><b>${fmt(I.cur)}</b></span></div>
   <div class="px8a pcea"><small>مبلغ تازه «${esc(I.nm)}»</small><label class="px8i"><input id="pceA" class="ltr" inputmode="numeric" value="${v?Number(v).toLocaleString('en-US'):''}" autocomplete="off" aria-label="مبلغ تازه این بانک"><i>تومان</i></label>
    <div class="pcecs" id="pceC">${chip('همان قبلی · '+fmt(I.cur),I.cur)}${I.pool?chip('با همه مانده · '+fmt(I.cur+I.pool),I.cur+I.pool):''}</div></div>
   <div id="pceR">${pceRes(v)}</div>
   ${I.pool?`<div class="pcem">${ic('info')}<span>مانده بدون بانک این واریزی: <b>${fmt(I.pool)}</b> تومان</span></div>`:''}
   ${lkw?`<div class="pcew">${ic('info')}<span>این ردیف ${esc(lkw)} دارد؛ با ثبت، مبلغ همین ردیف در لیست پیگیری هم عوض می‌شود و تأیید و رسیدش سر جایش می‌ماند. فقط وقتی بانک واقعاً همین مبلغ را واریز کرده، ثبت کنید.</span></div>`:I.q?`<div class="pcem">${ic('info')}<span>مبلغ همین ردیف در لیست پیگیری هم عوض می‌شود.</span></div>`:''}
  </div>
  <button class="xgo" data-act="pceSave">${ic('check')} ثبت</button>`}
function pcePaint(){const A=$('pceA');if(!A||!PCE)return;const v=num(A.value);PCE.v=v;const R=$('pceR');if(R)R.innerHTML=pceRes(v);document.querySelectorAll('#pceC .pcec').forEach(b=>b.classList.toggle('on',+b.dataset.v===v))}
function pceBind(){const A=$('pceA');if(!A)return;A.oninput=()=>{const v=num(A.value);A.value=v?v.toLocaleString('en-US'):'';pcePaint()};A.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ACT.pceSave()}};selOnFocus(A);sheetFocus(A)}
ACT.pceOpen=d=>{const id=d.id!=null&&d.id!==''?d.id:(()=>{const b=batches.find(z=>z.id==batchId),x=b&&b.items[itemIdx];return x?x.id:null})();const I=pceInfo(id),w=pceWhy(I);if(w){toast(w,true);return}
  PCE={id:I.e.id,v:I.cur};sheet(pceHTML());pceBind()};
ACT.pceQ=d=>{const A=$('pceA');if(!A)return;const v=+d.v||0;A.value=v?v.toLocaleString('en-US'):'';pcePaint()};
ACT.pceSave=()=>{if(!PCE)return;const A=$('pceA'),v=A?num(A.value):PCE.v,r=pceApply(PCE.id,v);if(r.err){toast(r.err,true);return}if(r.same){closeSheet();return}
  PCE=null;closeSheet();pyFlash=r.id;setTimeout(()=>{pyFlash=null},1600);numMorph('#view #py7',()=>{const vw=$('view'),y=vw?vw.scrollTop:0;render();if(vw)vw.scrollTop=y});
  toast(r.d<0?'مبلغ بانک کم شد · '+fmt(-r.d)+' تومان «مانده» بدون بانک شد':'مبلغ بانک '+fmt(r.d)+' تومان بیشتر شد · از مانده بدون بانک')};
