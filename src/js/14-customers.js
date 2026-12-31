/* ===== حساب مشتریان (خرید و فروش طلا، ته حساب ریالی، طلایی، سکه و ارز) ===== */
const saveCu=()=>{cuNoFix();ls.ledger('m_custs',custs)};
/* v73.1 (خواسته صاحب اپ): «شماره مشتری» ثابت برای هر حساب (c.cno). قدیمی‌ها به ترتیب افتتاح (createdAt، بعد id) ۱، ۲، ۳…؛
   تازه‌ها = بزرگ‌ترین شماره + ۱. حذف‌شده‌ها شماره‌شان را نگه می‌دارند (شماره دوباره داده نمی‌شود).
   قاعده یکسان در همه گوشی‌ها: اگر دو گوشی هم‌زمان یک شماره دادند، حسابی که دیرتر باز شده شماره بعدی را می‌گیرد — نتیجه همه‌جا یکی است. */
// v132.4 خواسته صاحب اپ، جای شمارهٔ حساب بسته محفوظ بماند
const cuNumbered=c=>c&&(!c.sys||c.sys==='gacHidden');
function cuNoFix(){const L=custs.filter(c=>c&&!c.sys).sort((a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||''))||(+a.id||0)-(+b.id||0));
  const reserved=custs.filter(c=>c?.sys==='gacHidden'&&+c.cno>0).map(c=>+c.cno);
  // v140.2 خواسته صاحب اپ، مشخص شدن شمارهٔ تکراری قبلی در گزارش، بدون تغییر ترتیب شماره‌دهی.
  const active=new Set(),read=c=>+toEn(String(c.cno??''));
  let mx=Math.max(0,...reserved);for(const c of L){const n=read(c);if(Number.isInteger(n)&&n>0&&n>mx)mx=n}const seen=new Set(reserved);let ch=0;
  for(const c of L){
    const n=read(c);
    if(Number.isInteger(n)&&n>0){
      if(!seen.has(n)){seen.add(n);if(!c.del)active.add(n);continue}
      if(!c.del&&active.has(n))c.prevDupNo=n
    }
    c.cno=++mx;seen.add(mx);ch=1
  }
  return ch
}
/* حسابی (غیر از همین فرم) که این شماره را دارد؛ حذف‌شده‌ها هم شماره‌شان را نگه می‌دارند */
const cuNoNext=()=>custs.reduce((m,c)=>cuNumbered(c)&&+c.cno>m?+c.cno:m,0)+1;
const cuNoH=c=>c&&c.cno?`<span class="cuno" title="شماره مشتری">${toFa(c.cno)}</span>`:'';
// v133.3 خواسته صاحب اپ، کد دستی قلک رشته است تا صفرهای اولش بماند و در شماره‌گذاری دخالت نکند.
const cuJarCode=c=>c?.grp==='قلک'?toEn(clean(String(c.qlkCode??''))):'';
const cuGroupTag=c=>{const code=cuJarCode(c);return esc(c.grp)+(code?' · <bdi dir="auto">'+esc(toFa(code))+'</bdi>':'')};
const cuJarExact=(c,q)=>!!q&&c.grp==='قلک'&&nzName(cuJarCode(c))===q;
let custId=null,cuQ='';
/* فقط مشتری‌ها (رکوردهای سیستمی مثل کارتخوان‌ها و تنظیمات فروش sys دارند و مشتری نیستند) */
const CU=()=>custs.filter(c=>!c.del&&!c.sys);
const GK=['متفرقه','آبشده','سکه','نو','شمش','کارکرده'];
/* نوع‌های قدیمی تراکنش (فقط برای نمایش ردیف‌های ثبت‌شده؛ ثبت تازه همه از «سند» است) */
const TXT={buy:{t:'خرید طلا',d:'از مشتری خریدیم',i:'plus',g:1,r:1},sell:{t:'فروش طلا',d:'به مشتری فروختیم',i:'debt',g:1,r:1},pin:{t:'دریافت وجه',d:'مشتری به ما پول داد',i:'down',r:1},pout:{t:'پرداخت وجه',d:'ما به مشتری پول دادیم',i:'share',r:1},gin:{t:'دریافت طلا',d:'طلای امانی از مشتری',i:'down',g:1,w:1},gout:{t:'تحویل طلا',d:'طلا به مشتری دادیم',i:'share',g:1,w:1}};
/* v83.8 (خواسته صاحب اپ: «یک گرم در PDF درست نوشته شود؛ ۱.۰۰۰ مثل هزار گرم خوانده می‌شود»): وزن در PDF بدون صفرهای اضافه و با ممیز فارسی «٫» */
const wPdf=v=>{v=Math.round(Math.abs(+v||0)*1000)/1000;return toFa(v.toLocaleString('en-US',{maximumFractionDigits:3})).replace(/\./g,'٫')};
const wFmt=w=>{w=Math.round((+w||0)*1000)/1000;return toFa(w.toLocaleString('en-US',{maximumFractionDigits:3}))};
/* سکه و ارز: ته حساب هر کدام جدا از ریالی و طلایی (به تعداد یا مقدار) */
const XA={'امامی':{t:'سکه امامی',s:'امامی',u:'عدد',k:'c'},'بهار':{t:'سکه بهار آزادی',s:'بهار',u:'عدد',k:'c'},'نیم':{t:'نیم سکه',s:'نیم',u:'عدد',k:'c'},'ربع':{t:'ربع سکه',s:'ربع',u:'عدد',k:'c'},'گرمی':{t:'سکه گرمی',s:'گرمی',u:'عدد',k:'c'},'USD':{t:'دلار',s:'دلار',u:'دلار',k:'f'},'EUR':{t:'یورو',s:'یورو',u:'یورو',k:'f'},'AED':{t:'درهم',s:'درهم',u:'درهم',k:'f'}};
const qFmt=v=>{v=Math.round((+v||0)*100)/100;return toFa(v.toLocaleString('en-US',{maximumFractionDigits:2}))};
/* مثبت = ما بدهکاریم (مشتری طلبکار) · منفی = ما طلبکاریم (مشتری بدهکار) */
/* اثر هر تراکنش بر ته حساب: r ریالی، g طلایی (گرم ۱۸ عیار)، x سکه و ارز {نوع: مقدار} */
function txD(t){const a=+t.amount||0,w=+t.weight||0;switch(t.type){case 'buy':case 'pin':return{r:a,g:0};case 'sell':case 'pout':return{r:-a,g:0};case 'gin':return{r:0,g:w};case 'gout':return{r:0,g:-w};
  case 'inv':{const paid=(t.pays||[]).reduce((s,p)=>s+(+p.amount||0),0),gc=t.gc||{};return{r:-(+t.total||0)+paid+(+gc.r||0),g:-(+gc.g||0)+(+t.ge||0),x:t.xe||null}}
  case 'xf':case 'cv':return{r:+t.r||0,g:+t.g||0};default:return{r:0,g:0}}}
/* v61.43: skip = شناسه‌هایی که حساب نشوند (سندی که الان در حال ویرایش است و ردیف‌های مرتبطش، تا «مانده قبلی» خودش را دوباره نشمارد) */
function cuBal(c,skip){let R=0,G=0;const X={};for(const t of (c.txs||[])){if(t.del||(skip&&skip.has(String(t.id))))continue;const d=txD(t);R+=d.r;G+=d.g;if(d.x)for(const k in d.x)X[k]=(X[k]||0)+(+d.x[k]||0)}
  for(const k in X){X[k]=Math.round(X[k]*100)/100;if(!X[k])delete X[k]}
  return{R:Math.round(R),G:Math.round(G*1000)/1000,X}}
const balTag=(v,gold)=>{if(!v)return `<span class="bz0">تسویه</span>`;const owe=v>0;return `<span class="${owe?'bzr':'bzb'}">${gold?wFmt(Math.abs(v))+' <i>گرم</i>':fmt(Math.abs(v))+' <i>تومان</i>'}</span>`};
const balLab=v=>!v?'تسویه':v>0?'ما بدهکاریم':'ما طلبکاریم';
/* زبان مشتری (مثل کیمیا): بدهکار به ما / طلبکار از ما */
const cuLab=(v,short)=>!v?'تسویه':v<0?(short?'بدهکار':'بدهکار به ما'):(short?'طلبکار':'طلبکار از ما');
const balV=(k,v)=>k==='r'?fmt(Math.abs(v)):k==='g'?wFmt(Math.abs(v)):qFmt(Math.abs(v));
const balU=k=>k==='r'?'تومان':k==='g'?'گرم':(XA[k]||{u:''}).u;
/* قرص مانده در فهرست: مبلغ و وزن کنار هم */
const bpill=(k,v)=>v?`<span class="bp ${k==='r'?'r':k==='g'?'g':'x'} ${v<0?'d':'c'}"><b>${balV(k,v)}<i>${esc(balU(k))}</i></b><small>${ourLab(v)}</small></span>`:'';/* v61.6: از دید مغازه: طلبکاریم قرمز، بدهکاریم آبی · v61.23: واحد کامل */
/* v61.23: مانده‌ها در فهرست مشتری: ردیف جدا زیر نام، دو ستون هم‌اندازه — طلا (گرم) راست، مبلغ (تومان) چپ؛ سکه و ارز بعد از آنها */
let cuAnim=0,cuCntId=null;
/* v118.2 (خواسته صاحب اپ: «لگ‌ها برطرف شود»): حرکت ورود کاشی‌ها و شمارش عددها فقط بار اول دیدن هر فهرست در همین باز بودن برنامه؛
   نه در هر عوض کردن زبانه و نه وقتی داده همکار می‌رسد و همان صفحه دوباره ساخته می‌شود */
const CUSEEN=new Set(),cuAnimOk=()=>{if(render._same||CUSEEN.has(cur))return 0;CUSEEN.add(cur);return 1};/* کاشی‌های صفحه مشتری فقط بار اول ورود حرکت می‌کنند، نه در هر تازه‌سازی */
const bindCust=()=>{stmBind();if(cuCntId===custId)return;cuCntId=custId;requestAnimationFrame(()=>cuCount('.cub9.anim .cbn'))};
/* v61.60: ارز (xf) زیر مبلغ، سکه (xc) زیر طلا — CSS .c6vb با grid-auto-flow dense */
let cbAct=0,cbLst=0;/* v68.2: cbLst = فهرست حساب‌ها؛ کاشی «در انتظار واریز» زرد و کوچک، زدن = برگشتن با انیمیشن و نشان دادن مبلغ در انتظار *//* v67.7: در صفحه حساب مشتری هر کاشی مانده دکمه «تسویه با سند جدید» است */
/* v87.6: عدد کوتاه (۲۶ میلیون) برای خط «مسیر پرداخت» در فهرست */
const fmtShort=n=>{n=Math.round(+n||0);const f=(v,u)=>toFa(String(+v.toFixed(v<10?2:1))).replace('.','٫')+' '+u;return n>=1e9?f(n/1e9,'میلیارد'):n>=1e6?f(n/1e6,'میلیون'):fmt(n)};
const cbCell=(k,v,i,pw,wp,wa)=>{const act=cbAct&&v&&!wp,pp=k==='r'&&wp&&cbLst?ppParts(v,wp,wa):null;/* v87.7: «مسیر پرداخت» — کاشی دیگر برنمی‌گردد و رنگش عوض نمی‌شود؛ در فهرست یک نوار سه‌رنگ + یک خط زیر عدد */
  return `<${act?`button type="button" data-act="cuStl" data-k="${k}" data-v="${v}" aria-label="تسویه ${q8K(k)}"`:'span'} class="cbk${act?' stlk':''} k${k==='r'?'r':k==='g'?'g':'x x'+((XA[k]||{}).k==='f'?'f':'c')} ${v<0?'d':v>0?'c':'z'}${pw?' pw':''}${pp?' pp':''}" style="--i:${i}"><span class="cbh"><small>${balKL(k)}</small>${v?`<em>${ourLab(v)}</em>`:''}</span><b${fitS(v?balV(k,v):'۰')}><span class="cbn" data-k="${k}" data-v="${Math.abs(v)}">${v?balV(k,v):'۰'}</span></b>${pp?ppBar(pp)+ppLine(pp):''}${act?'</button>':'</span>'}`};/* v68.4: در صفحه حساب مشتری هم کاشی در انتظار واریز = برگشتن (نه تسویه؛ مبلغ رفته برای واریز) */
/* v61.88: pw = جمع تسویه‌های در انتظار تأیید این مشتری → قاب مبلغ زرد (تخصیص داده شده، هنوز کسر نشده) */
/* v78.5: wa = بخش تخصیص‌شده از wp (زرد)؛ بقیه wp در لیست واریز بدون تخصیص (بنفش کم‌رنگ) */
function balPills(b,pw,wp,wa){const X=Object.keys(b.X||{}).filter(k=>b.X[k]);if(!b.R&&!b.G&&!X.length&&!pw&&!wp)return `<span class="cbz"><span class="cbzi">${ic('check')}</span><span class="cbzt"><b>حساب تسویه است</b><small>مبلغ و طلا صفر</small></span><em>تسویه</em></span>`;
  const L=[['g',b.G],['r',b.R],...X.map(k=>[k,b.X[k]])];let i=0;return L.map(([k,v])=>cbCell(k,v,i++,k==='r'&&pw,k==='r'&&wp,k==='r'&&wa)).join('')}
/* v61.56 (خواسته صاحب اپ): کارت مشتری (آواتار، عنوان، نام، گروه، تلفن) در سرتیتر همه صفحه‌های مشتری، زیر عنوان صفحه
   (جای نام کوچک قبلی). حساب مشتری: زدن = ویرایش مشخصات (مداد)؛ صفحه سند ثبت‌شده: زدن = حساب مشتری؛ صفحه سند: فقط نمایش */
// v68.2 (خواسته صاحب اپ): کارت مشتری سرتیتر کوچک و دوخطی در همه صفحه‌ها — تلفن برداشته شد (در مشخصات مشتری با دکمه تماس هست)، گروه کنار عنوان
function cuHead(c,ttl){
  // v133.3 خواسته صاحب اپ، سطر اول حساب قلک برای کد دستی و سطر دوم برای شماره خودکار و نام است.
  const jar=cur==='cust'?cuJarCode(c):'';
  if(jar)ttl='حساب قلک';
  const bq=c&&c.grp==='بانک';if(bq&&(!ttl||ttl==='حساب مشتری'))ttl='حساب بانکی';/* v103.6: حساب بانکی = بدون «جناب آقای» حدسی و بدون برچسب گروه (همان عنوان می‌گوید) */const a=isPy(c)?'':cur==='sell'?'svCuMenu':cur==='cust'?'cuEdit':cur==='inv'?'cuOpen':'',hm=String(cuName(c)).match(/^\s*(سرکار خانم|جناب آقای|خانم|آقای)\s+/),hn=bq||jar?'':hm?({'خانم':'سرکار خانم','آقای':'جناب آقای'}[hm[1]]||hm[1]):honor(c.name),nm0=hm?cuName(c).slice(hm[0].length):cuName(c),T=a?'button':'div',gp=c.grp&&!bq?`<em class="cuh9g2">${jar?'کد <bdi dir="auto">'+esc(toFa(jar))+'</bdi>':esc(c.grp)}</em>`:'',m='';
  return `<${T} class="cuh9"${a?` data-act="${a}" data-id="${c.id}" aria-label="${a==='cuEdit'?'ویرایش مشخصات ':'حساب '}${esc(cuName(c))}"`:''}>${cur==='cust'?cuAvH(c):''}<span class="cuh9t">${ttl||hn||gp?`<span class="cuh9k">${ttl?`<span class="cuh9kt">${esc(ttl)}</span>`:''}${hn?`${ttl?' ':''}<small class="hon">${esc(hn)}</small>`:''}${gp}</span>`:''}<span class="cuh9n">${isPy(c)||(bq&&cur==='cust')?'':cuNoH(c)}<b>${esc(nm0)}</b></span>${m?`<span class="cuh9m">${m}</span>`:''}</span>${a==='cuEdit'?`<span class="c6ed">${ic('edit')}</span>`:a?`<span class="cuh9g">${ic('back').replace('class="i"','class="i flip"')}</span>`:''}</${T}>`}
/* کارت «مانده حساب»: کاشی‌های مبلغ و طلا (و سکه/ارز) با برچسب طلبکاریم/بدهکاریم؛ عدد در قاب خودش جا می‌شود.
   همان کارت در حساب مشتری و صفحه سند ثبت‌شده؛ کاشی‌ها پله‌ای بالا می‌آیند و عدد یک بار از صفر می‌شمارد */
function cuBalCard(b,an,act,c){if(c&&c.grp==='بانک'&&!act&&cur==='cust')return bkCardH(c,'lg');return cuBalCard0(b,an,act,c)}
// نمایش مستقل مبلغ در صف و ماندهٔ ثبت‌شده، بدون دستکاری محاسبات سند
// v137.7 خواسته صاحب اپ، بازبینی فقط در هشدار صفحهٔ حساب
function wdAlertH(r,wp,wa,small,account){
  const conflict=wp>Math.max(0,r);
  const state=wa===wp?'منتظر تأیید':wa>0?'بخشی تخصیص‌شده':'در لیست';
  if(small)return `<span class="wdFlag"><b>${fmt(wp)}</b><small>${ic('alert')} بررسی واریز</small></span>`;
  if(!conflict)return `<span class="wdStatus">${ic('clock')} در انتظار واریز <b>${fmt(wp)} تومان</b></span>`;
  return `<span class="wdMismatch"><strong>${ic('alert')} مغایرت مانده و واریزی</strong><span>ماندهٔ ثبت‌شده <b>${fmt(Math.abs(r))} تومان${r?' · '+ourLab(r):''}</b></span><span>${state}<b>${fmt(wp)} تومان</b></span><small>پیش از پرداخت، سند و وضعیت واریز را بررسی کنید.</small>${account?wdCheckButton(account):''}</span>`
}
// v138.7 خواسته صاحب اپ، حوالهٔ دوطرفهٔ ثبت‌شده در حساب گیرنده دوباره به ماندهٔ «نرفته» اضافه نشود.
// وضعیت انتظار و محاسبات حساب پرداخت‌کننده مستقل می‌مانند.
function cuBookedIn(W){
  return W.L.reduce((sum,{k,t,p,a})=>k===1&&a<0&&!p.del&&!t.draft&&!p.bk&&
    (p.m==='lnk'&&t.lk?.tx!=null||p.m==='cust'&&p.xfId!=null)?sum-a:sum,0)
}
function cuDisplayWait(c){const W=cuWait(c);return W.v+cuBookedIn(W)}
function cuBalCard0(b,an,act,c){const raw=b.R,W=cuWait(c),booked=cuBookedIn(W),wait=W.v+booked;
  const R2x=W.v||booked?(+b.R||0)+cuPendSum(c):null;
  if(wait)b={...b,R:Math.round((+b.R||0)-wait)};
  const T=act?'button':'div',P=c?cuPend(c):[],pw=P.reduce((s,o)=>s+(+o.z.amount||0),0)+(booked?W.L.reduce((s,o)=>s+Math.abs(o.a),0):Math.abs(W.v)),wp=c?wdPend(c):0,wa=wp?wdSpl(c).al:0;cbAct=!act&&c&&cur==='cust'&&!isPy(c)&&can('debt')?1:0;const conflict=wp>0&&wp>Math.max(0,raw);
  const pl=balPills(conflict?{...b,R:0}:b,pw,wp,wa);cbAct=0;return `<${T} class="c6l c6lb cub9${an?' anim':''}${pw?' pend':''}"${act?` data-act="${act.a}" data-id="${act.id}" aria-label="حساب مشتری"`:''}><span class="cub9h"><b>مانده حساب</b>${act?`<small>حساب مشتری ${ic('back').replace('class="i"','class="i flip"')}</small>`:''}</span>${wp?wdAlertH(raw,wp,wa,false,act?null:c):''}<span class="c6v c6vb">${pl}</span></${T}>${pw?cuPendHTML(b,P,pw,W,R2x,booked):''}`}
/* v61.53 (خواسته صاحب اپ): «قاب مانده» — هر جنس (مبلغ، طلا، سکه/ارز) در یک قاب جدا: بالا نام جنس و برچسب طلبکاریم/بدهکاریم،
   زیرش عدد پررنگ با واحد کامل (تومان، گرم، عدد). مبلغ و طلا همیشه کنار هم؛ سکه و ارز فقط اگر مانده دارند.
   q8F = قاب کوچک (فهرست حساب‌ها و گردش حساب؛ run = مانده بعد از ردیف)، q8R = قاب بزرگ صفحه حساب مشتری */
const q8K=k=>k==='r'?'مبلغ':k==='g'?'طلا':esc((XA[k]||{t:k}).t),q8S=v=>v<0?'d':v>0?'c':'z',q8C=k=>k==='r'?'r':k==='g'?'g':'x';
const q8Keys=(...O)=>['r','g',...new Set(O.flatMap(o=>Object.keys((o&&(o.X||o.x))||{}).filter(k=>+(o.X||o.x)[k])))];
const q8V=(o,k)=>!o?0:k==='r'?+(o.R??o.r)||0:k==='g'?+(o.G??o.g)||0:+((o.X||o.x||{})[k])||0;
function q8F(k,v,o={}){const r=o.run;return `<span class="q8f k${q8C(k)} ${q8S(v)}"${o.i!=null?` style="--i:${o.i}"`:''}><span class="q8l"><small>${q8K(k)}</small>${o.eff&&!v?'':`<em>${ourLab(v)}</em>`}</span><b><span class="cbn" data-k="${k}" data-v="${Math.abs(v)}">${v?balV(k,v):'۰'}</span><i>${esc(balU(k))}</i></b>${r!==undefined?`<span class="q8rn ${q8S(r)}"><small>مانده</small><span>${r?balV(k,r):'۰'}</span><em>${ourLab(r)}</em></span>`:''}</span>`}
function q8R(k,v,i){return `<div class="q8r k${q8C(k)} ${q8S(v)}" style="--i:${i}"><span class="q8rl"><b>${q8K(k)}</b><em>${ourLab(v)}</em></span><span class="q8rv"><b class="cbn" data-k="${k}" data-v="${Math.abs(v)}">${v?balV(k,v):'۰'}</b><i>${esc(balU(k))}</i></span></div>`}
/* شمارش عددها از صفر هنگام باز شدن صفحه (یک بار) */
/* v122.7: بدون اندازه‌گیری جای هر کارت (getBoundingClientRect همه صفحه را پیش از وقت می‌چید)؛ فقط ۱۶ عدد اول که همان کارت‌های بالای صفحه‌اند */
function cuCount(sel){if(matchMedia('(prefers-reduced-motion: reduce)').matches||cupOff())return;const E=[...document.querySelectorAll(sel||'#cures .c6l.anim .cbn')].filter(e=>+e.dataset.v).slice(0,16);if(!E.length)return;
  const t0=performance.now(),D=650,f=(k,v)=>k==='r'?fmt(Math.round(v)):k==='g'?wFmt(v):qFmt(Math.round(v*100)/100);
  const O={},st=n=>{const q=cupEnd(O,n)?1:Math.min(1,(n-t0)/D),e=1-Math.pow(1-q,3);for(const el of E)el.textContent=f(el.dataset.k,+el.dataset.v*e);if(q<1)requestAnimationFrame(st)};requestAnimationFrame(st)}
const curCu=()=>custs.find(c=>String(c.id)===String(custId))||null;
/* ---- فهرست حساب‌ها: فقط جستجو و فهرست؛ مشتری تازه از همین جستجو ---- */
// v137.4 خواسته صاحب اپ، ردیف‌های بدون تغییر و جای مشتری در حال مشاهده هنگام تازه‌سازی حفظ شوند.
function cuRemotePaint(){
  const view=$('view'),r=$('cures'),search=$('cuq');
  if(!r||!search||!view.querySelector('.cusr')||search.value!==cuQ)return false;
  const box=document.createElement('div');box.innerHTML=vCusts();
  const next=box.querySelector('#cures');
  if(!next)return false;
  const rows=x=>[...x.querySelectorAll(':scope>.cuL>.swr[data-fk]')];
  const old=rows(r),top=view.querySelector('.cusr').getBoundingClientRect().bottom,y=view.scrollTop;
  const anchor=y>0&&old.find(el=>el.getBoundingClientRect().bottom>top);
  const offset=anchor&&anchor.getBoundingClientRect().top;
  for(const key of ['#cug','#cuf','.shbn','.cusr> :not(.cusrow)']){
    const a=view.querySelector(key),b=box.querySelector(key);
    if(a&&b){if(!a.isEqualNode(b)){if(key==='#cug')a.replaceChildren(...b.childNodes);else a.replaceWith(b)}}
    else if(a)a.remove();
    else if(b){if(key==='.shbn')view.querySelector('.cugw').before(b);else view.querySelector('.cusr').append(b)}
  }
  // فهرست اصلی در همان والد بماند تا مرورگر هنگام برداشتن موقت آن اسکرول را صفر نکند.
  const children=[...next.children],current=[...r.children];
  const canPatch=current.length===children.length&&children.every((el,i)=>el.matches('.cuL')===current[i].matches('.cuL'));
  if(!canPatch)r.replaceChildren(...next.childNodes);
  else children.forEach((b,i)=>{
    const a=current[i];
    if(a.isEqualNode(b))return;
    if(!a.matches('.cuL')||![...a.children,...b.children].every(el=>el.dataset.fk)){
      a.replaceWith(b);return
    }
    const byId=new Map([...a.children].map(el=>[el.dataset.fk,el]));
    if(byId.size!==a.childElementCount){a.replaceWith(b);return}
    a.className=b.className;
    let pos=0;
    for(const row of [...b.children]){
      const prev=byId.get(row.dataset.fk);byId.delete(row.dataset.fk);
      // رنگ کوتاه دریافت داده دلیل تعویض کارت نیست.
      if(prev?.classList.contains('flash'))row.classList.add('flash');
      const keep=prev?.isEqualNode(row)?prev:row;
      if(keep===row)row.classList.remove('flash');
      if(prev&&prev!==keep)prev.replaceWith(row);
      if(a.children[pos]!==keep)a.insertBefore(keep,a.children[pos]||null);
      pos++
    }
    for(const el of byId.values())el.remove()
  });
  if(anchor){
    const el=rows(r).find(el=>el.dataset.fk===anchor.dataset.fk);
    if(el)view.scrollTop+=el.getBoundingClientRect().top-offset
  }
  phPaint(r);cuMoreObs();return true
}
function vCusts(){
  // v131.7 کلیدهای حذف‌شدهٔ نسخه‌های قبلی نباید به شکل فیلتر نامرئی بمانند.
  if(!CUFB.some(([k])=>k===cuF.b))cuF.b='';
  if(cuF.g&&(!groupsList().includes(cuF.g)&&cuF.g!=='-'||cuF.g==='-'&&gacMe().has('-')&&!CU().some(c=>!c.grp&&cuSeen(c))))cuF.g='';
  if(cuNoFix())setTimeout(()=>audBg(()=>ls.ledger('m_custs',custs)),0);const L=CU();
  if(!L.length&&!cuQ)return `<div class="c6s">${cuSearchHTML(0)}</div><div class="spempty"><div class="spill">${ic('users')}</div><b>هنوز حسابی باز نشده</b><span>نام مشتری را در جستجو بنویسید؛ اگر حسابی نداشته باشد، اول مشخصاتش را می‌گیریم و بعد وارد حساب و سند او می‌شوید.</span></div>`;
  const data=cuFilterData(false);
  cuAnim=cuAnimOk();cuCntId=null;return `<div class="c6s cusr"><div class="cusrow">${cuSearchHTML(L.length)}</div>${myTradeActions()}</div>${shBanner()}<div class="cugw"><nav id="cug" class="cugr" aria-label="گروه‌ها">${cuRailHTML(data.inB,data.jars)}</nav><div class="cugm"><div id="cuf">${cuFiltHTML()}</div><div id="cures">${cuListHTML(data)}</div></div></div>`}
/* v72.2 (خواسته صاحب اپ، مثل نرم‌افزار کیمیا): ستون گروه‌ها کنار فهرست (گوشی: نوار افقی بالای فهرست)؛ زدن = فیلتر گروه (همان cuF.g) */
function cuRailHTML(A,jars){const G=groupsList();if(!G.length)return '';const n=g=>A.filter(c=>cuGOk(g,c,jars)).length,nn=n('-');
  const it=(g,lab)=>`<button class="cugi${(cuF.g||'')===g?' on':''}" data-act="cuGR" data-g="${esc(g)}"><span>${lab}</span><em>${fmt(n(g))}</em></button>`;
  return it('','همه')+G.map(g=>it(g,esc(g))).join('')+(nn?it('-','بدون گروه'):'')}
ACT.cuGR=d=>{cuF.g=d.g||'';cuFRe();const o=document.querySelector('#cug .cugi.on');if(o&&o.scrollIntoView)o.scrollIntoView({block:'nearest',inline:'nearest',behavior:RM()?'auto':'smooth'})};
/* v72.2: «آخرین سند» داخل جستجو: آخرین سند ثبت‌شده حساب‌ها (بزرگ‌ترین شماره) با یک زدن باز می‌شود */
function cuLastDoc(){let R=null;for(const c of CU())if(cuSeen(c)&&(c.grp==='قلک')===(cuF.g==='قلک'))for(const t of c.txs||[])if(t.type==='inv'&&!t.del){const k=[+t.no||0,String(t.createdAt||t.at||'')];if(!R||k[0]>R[2][0]||k[0]===R[2][0]&&k[1]>R[2][1])R=[c,t,k]}return R}
ACT.cuLast=()=>{const L=cuLastDoc();if(!L){toast('هنوز سندی ثبت نشده');return}invOpen(L[0].id,L[1].id)};
const cuLastBtn=()=>{const L=cuLastDoc();return L?`<button class="culast" data-act="cuLast" aria-label="آخرین سند">${ic('inv')}<span><small>آخرین سند</small>${L[1].no!=null?`<b>${toFa(L[1].no)}</b>`:''}</span></button>`:''};
/* v72.4/v72.8: گروه‌ها روی گوشی از دکمه ≡ داخل جستجو، در کشوی کناری (15ze-cu-drawer) */
const cuGLab=()=>cuF.g==='-'?'بدون گروه':cuF.g||'';
/* v72.9: دکمه ≡ بیرون جستجو، در سرتیتر روبه‌روی «حساب مشتریان»؛ گروه فعال = نقطه آبی روی دکمه */
const cuGBtn=()=>CU().length?`<button class="ib0 cugh${cuF.g?' on':''}" id="cuGb" data-act="cuGMenu" aria-label="${cuF.g?'گروه '+esc(cuGLab()):'حساب‌ها و گروه‌ها'}">${ic('hamb')}</button>`:'';
/* رنگ دایره هر حساب (بی‌عکس) از روی شناسه‌اش؛ همیشه ثابت */
/* v73.2 (خواسته صاحب اپ: رنگ‌ها «یه جوری» بود): فقط ۸ رنگ آرام و هماهنگ، پس‌زمینه کم‌رنگ + حرف پررنگ همان رنگ (بدون گرادیان) */
const CU_HUES=[214,232,262,190,168,28,338,200];
const cuHue=c=>{let h=0;for(const ch of String(c&&c.id||''))h=(h*31+ch.charCodeAt(0))>>>0;return CU_HUES[h%CU_HUES.length]};
const cuSearchHTML=n=>`<div class="fsearch c6q0${cuAddOn(cuQ)?' hadd':''}">${ic('search')}<input id="cuq" type="search" placeholder="${n?'نام، بانک، شبا، فاکتور، مبلغ…':'نام مشتری…'}" value="${esc(cuQ)}" autocomplete="off" enterkeyhint="search">${cuAddBtn(0)}<button class="x${cuQ?'':' hide'}" data-act="cuQClr" aria-label="پاک کردن">×</button>${n?`<button class="fcal${cuDt?' on':''}" data-act="cuCal" aria-label="جستجوی تاریخ">${ic('cal')}</button>`+cuFBtn():''}</div>`;
/* v61.96 (خواسته صاحب اپ): فیلترها به‌جای دو ردیف چیپ، یک دکمه «فیلتر» داخل جستجو + پنجره مرتب (مثل iOS)؛ زیر جستجو فقط برچسب فیلتر فعال */
Object.assign(IC,{filter:'<path d="M4 6h16M7 12h10M10 18h4"/>'});
// v131.7 خواسته صاحب اپ، گروه هم فیلتر فعال است و باید بتوان آن را جداگانه پاک کرد.
const cuFN=()=>Number(!!cuF.b)+Number(!!cuF.g);
const cuFBtn=()=>`<button class="cufbtn${cuFN()?' on':''}" id="cuFb" data-act="cuFOpen" aria-label="فیلتر حساب‌ها">${ic('filter')}<span>فیلتر</span>${cuFN()?`<em>${toFa(cuFN())}</em>`:''}</button>`;
/* v61.93 (خواسته صاحب اپ): فیلتر حساب‌ها — مانده‌دار، بدهکار/طلبکار تومانی و طلایی، تسویه؛ و گروه. با جستجو با هم کار می‌کنند.
   انتخاب در همین گوشی می‌ماند (m_cuf). جمع مانده‌های فیلتر بالای فهرست با شمارش. */
let cuF=(()=>{const v=ls.get('m_cuf',null);return v&&typeof v==='object'?{b:v.b||'',g:v.g||''}:{b:'',g:''}})();
const CUFB=[['','همه'],['bal','مانده‌دار'],['rd','بدهکار تومانی','d'],['rc','طلبکار تومانی','c'],['gd','بدهکار طلایی','d'],['gc','طلبکار طلایی','c'],['wp','در انتظار واریز','w'],['z','تسویه']];
/* v67.5: مانده در انتظار واریز (واریزی‌هایی که هنوز تأیید نشده‌اند) برای فهرست و فیلتر؛ یک بار در هر ساخت فهرست */
/* v78.7 بهینه‌سازی: فهرست حساب‌ها اول ۶۰ ردیف؛ بقیه با رسیدن به پایین (یا زدن دکمه) — ساختن و چیدن صدها ردیف یک‌جا کند بود */
/* v118.1 (روانی): اول ۳۰ کارت حساب، با رسیدن به ته فهرست ۶۰ تای دیگر خودش (cuMoreObs) — ۶۰ کارت یک‌جا در گوشی کند ~۲۵۰ میلی‌ثانیه چیدمان */
let cuLim=30;ACT.cuMore=()=>{if(!liteDone())cuLim+=60;/* v137.4 خواسته صاحب اپ، نگهداری ردیف‌های قبلی هنگام رسیدن به انتهای فهرست */if(cur==='custs'&&cuRemotePaint())return;const r=$('cures');if(r){r.innerHTML=cuListHTML();if(typeof phPaint==='function')phPaint(r)}cuMoreObs()};
/* v118.6 رفع نشتی حافظه: ناظرِ «بیشتر» تا وقتی قطع نشود دکمه و همراهش کل صفحه قبلی را در حافظه نگه می‌دارد (هر بار رفتن به مشتریان ~۱۳۰۰ جزء، تاریخچه ~۲۳۰۰ جزء می‌ماند و برنامه رفته‌رفته سنگین می‌شد) → یک ناظر مشترک که با هر رسم صفحه قطع می‌شود (moreObsOff در render) */
let MOREIO=null;function moreObsOff(){if(MOREIO){try{MOREIO.disconnect()}catch(e){}MOREIO=null}}
function moreObs(b,ok,run){moreObsOff();if(!b||typeof IntersectionObserver==='undefined')return;const io=MOREIO=new IntersectionObserver(E=>{if(E.some(e=>e.isIntersecting)){if(MOREIO===io)moreObsOff();else io.disconnect();setTimeout(()=>{if(b.isConnected&&ok())run()},30)}},{root:$('view')||null,rootMargin:'0px 0px 600px 0px'});io.observe(b)}
function cuMoreObs(){const b=document.querySelector('#cures [data-act="cuMore"]');moreObs(b,()=>cur==='custs'||cur==='banks',()=>ACT.cuMore())}
// v137.4 خواسته صاحب اپ، درخواست بارگذاری تکراری یا معوق هنگام اسکرول اجرا نشود.
document.addEventListener('scroll',()=>{if(cur!=='custs'||typeof IntersectionObserver!=='undefined')return;const m=document.querySelector('#cures .cumore');if(m&&!m._b&&m.getBoundingClientRect().top<innerHeight+500){m._b=1;requestAnimationFrame(()=>{if(m.isConnected&&cur==='custs')ACT.cuMore()})}},true);
let cuWP=new Map(),cuWA=new Map(),cuWF=new Map();const cuWPRe=()=>{cuWP=wdMap();cuWA=wdAL;cuWF=wdFR;return cuWP};
// v131.7 خواسته صاحب اپ، «تسویه» دقیقاً مثل نشان روی کارت. مبلغ واریز فقط از نقشهٔ اصلی ۱۳۱٫۴.
function cuFOk(k,b,c,PW){
  const id=String(c.id);
  switch(k){
    case 'rd':return b.R<0;
    case 'rc':return b.R>0;
    case 'gd':return b.G<0;
    case 'gc':return b.G>0;
    case 'wp':return !!cuWP.get(id);
    case 'bal':case 'z':{
      const settled=cuZero(b)&&!PW.get(id)&&!cuWP.get(id);
      return k==='z'?settled:!settled
    }
    default:return true
  }
}
/* v111.9 (صاحب اپ: «فیلترها همه حساب‌های مخصوص را درست انتخاب نمی‌کند» — بدهکار تومانی ۱۸ ولی فهرست ۳): حساب‌های نوع بانک از v84.3 در فهرست مشتری‌ها پنهان‌اند
   ولی شمارش‌های پنجره فیلتر، ستون گروه‌ها و کشو آن‌ها را هم می‌شمرد. حالا همین قاعده یک‌جا: بانک فقط وقتی گروه «بانک» انتخاب شده */
// v133.3 خواسته صاحب اپ، فقط قلک‌های پیدا شده به «همه» راه دارند. فیلترهای مالی مستقل می‌مانند.
const cuGOk=(g,c,jars)=>cuSeen(c)&&(g?g===gacK(c):c.grp!=='بانک'&&(c.grp!=='قلک'||!cuF.b&&!!jars?.has(c.id)));
/* v126.4 (صاحب اپ، عکس «نوع حساب تازه» و کشوی گروه‌ها: «دسترسی‌های این قسمت برای پرسنل خودم؛ خودم بدهم کی به کی دسترسی داشته باشد»):
   cfg.gac = {گروه: [شناسه کاربرهایی که این گروه را نمی‌بینند]}؛ «-» = بدون گروه. مدیر همه را می‌بیند. حساب گروه پنهان از فهرست‌ها، جستجوها،
   انتخاب مشتری سند، فهرست حواله، پنجره پرداخت، گزارش‌ها و پنجره «نوع حساب تازه» حذف می‌شود و صفحه‌اش باز نمی‌شود.
   v133.1 خواسته صاحب اپ، از سرور فقط جای شمارهٔ حساب بسته می‌آید، مگر برای حساب‌های منتخب همان گروه. */
function gacR(){const r=cfgRec();return r&&r.gac&&typeof r.gac==='object'?r.gac:{}}
const gacK=c=>(c&&c.grp)||'-';
let GACM=null;
function gacMe(){const u=ME&&ME.id,v=DVN.m_custs||0;if(GACM&&GACM.u===u&&GACM.role===ME?.role&&GACM.v===v&&GACM.n===custs.length)return GACM.s;const s=new Set();
  if(ME&&ME.role!=='admin'){const R=gacR();for(const g in R)if(Array.isArray(R[g])&&R[g].map(Number).includes(+u))s.add(g)}GACM={u,v,n:custs.length,s,role:ME?.role,one:s.size?cfgRec()?.gacOne?.[u]:null};return s}
// v133.1 خواسته صاحب اپ، مجوز منتخب به همان گروه محدود است. تیک قدیمی فقط برای همکار بود.
const gacGrantGroup=v=>v===true?'همکار':typeof v==='string'?v:null;
function cuSeen(c){
  if(!c)return true;
  if(c.sys==='gacHidden')return false;
  const g=gacK(c);
  return !gacMe().has(g)||gacGrantGroup(GACM.one?.[c.id])===g
}
/* v126.6 (صاحب اپ، عکس زبانه بانک: «دسترسی‌های اضافه کردن حساب‌های مختلف در نرم‌افزار هم می‌خواهم»): اجازه ساختن حساب تازه برای هر نوع حساب، هر کاربر جدا.
   کلید «پنهان» x:add.<کد> در دسترسی‌های کاربر = این نوع را نمی‌سازد (نبودن کلید = می‌سازد؛ مدیر همیشه؛ پایه «ساختن/ویرایش حساب» cuEd).
   سرور هم رعایت می‌کند (حساب تازه، یا عوض کردن نوع حساب به نوع بسته) به‌جز «مشتری»: حسابی که ثبت واریزی خودش می‌سازد هم «مشتری» است و آن را «ثبت واریزی» تعیین می‌کند.
   بدون گروه = «مشتری»؛ گروه‌های قدیمی دیگر کلید ندارند. */
const CUAK={'مشتری':'cus','همکار':'col','بانک':'bank','هزینه':'exp','سرمایه':'cap','ذوب':'melt','حساب داخلی':'int','قلک':'qlk'};
const cuAddK=g=>{const k=CUAK[clean(g||'')||'مشتری'];return k?'x:add.'+k:''};
const cuAddOk=g=>{if(isAdmin())return true;if(!can('cuEd'))return false;const k=cuAddK(g);return !k||secOk(k)};
/* نوع‌های غیربانکی که این کاربر می‌سازد (فرم مشتری تازه با اولی باز می‌شود اگر «مشتری» بسته است) */
const cuAddGs=()=>CUTY.map(z=>z[0]).filter(g=>g!=='بانک'&&!gacMe().has(g)&&cuAddOk(g));
const cuAddC=()=>cuAddGs().length>0;
const cuAddNo=g=>'ساختن حساب تازه از نوع «'+(clean(g||'')||'مشتری')+'» برای شما باز نیست؛ از مدیر بخواهید';
function cuFiltHTML(){
  if(!cuFN())return '';
  const B=CUFB.find(x=>x[0]===cuF.b);
  return `<div class="cufa">${B&&cuF.b?`<button class="cufp ${B[2]||''}" data-act="cuFB" data-k="${cuF.b}">${B[2]?'<i class="fdot"></i>':''}${B[1]}<span class="cufx">×</span></button>`:''}${cuF.g?`<button class="cufp" data-act="cuGR" data-g="">${esc(cuGLab())}<span class="cufx">×</span></button>`:''}${cuFN()>1?`<button class="cufclr" data-act="cuFClr">پاک کردن همه</button>`:''}</div>`
}
// v131.7 خواسته صاحب اپ، فقط برای فیلتر و جمع فهرست. cuRowH ماندهٔ اصلی را می‌گیرد و خودش cuWait را اعمال می‌کند.
// تخصیص ثبت‌شدهٔ فروشنده (wd) در cuWait نیست؛ آن را به مانده یا نقشهٔ واریز برنمی‌گردانیم.
function cuFilterData(bm=cuBkM(),complete=false){
  const A=(bm?bkCus():CU()).filter(cuSeen);
  // v133.3 خواسته صاحب اپ، کد دقیق مثل ۱۲-۰۴ ممکن است شبیه تاریخ باشد.
  const q0=clean(cuQ||''),key=nzName(toEn(q0)),day=cuQDate(q0);
  const qd=day&&!bm&&!cuDt&&(!cuF.g||cuF.g==='قلک')&&A.some(c=>cuJarExact(c,key))?'':day;
  const dq=cuDt||qd,q=qd?'':key,dOk=qd?(()=>false):pDig(q0);
  cuWPRe();
  const PW=pendMap(),WM=complete||!!sxGet().warm||!q||!!dq;
  if(!WM)sxWarm(cuWarmRe);
  const hits=WM?cuTxHits(dq,q,dOk):[],txIds=new Set(hits.map(([c])=>c.id));
  const nq=toEn(q0).replace(/[\s#]/g,''),no=/^\d{1,7}$/.test(nq)?String(+nq):'';
  const amount=toEn(q0).replace(/[\s,،٬]/g,'').replace('٫','.');
  const numeric=/^\d+(?:\.\d+)?$/.test(amount)&&+amount>0;
  const rows=[],inB=[],B=[],ids=new Set(),jars=new Set();
  for(const c of A){
    // v138.7 خواسته صاحب اپ، جست‌وجو، فیلتر و جمع فهرست از ماندهٔ روی کارت استفاده کنند.
    const raw=cuBal(c),wait=bm?0:cuDisplayWait(c),b=wait?{...raw,R:Math.round(raw.R-wait)}:raw;
    // v133.3 خواسته صاحب اپ، مانده، شماره سند و گردش قلک نباید سبب نمایش آن در جستجوی عمومی شوند.
    const numberHit=!dq&&no&&String(c.cno)===no;
    const jarQuery=!bm&&c.grp==='قلک'&&q&&!dq;
    const jarHit=jarQuery&&(numberHit||cuHit(c,q,dOk));
    if(jarHit)jars.add(c.id);
    const pass=bm||cuFOk(cuF.b,b,c,PW),allowed=pass&&(bm||cuGOk(cuF.g,c));
    if(allowed)ids.add(c.id);
    const direct=numberHit||!bm&&numeric&&(Math.abs(b.R)===+amount||Math.abs(b.G)===+amount);
    if(!txIds.has(c.id)||bm&&!dq){
      if(dq){if(!direct||!(c.txs||[]).some(t=>!t.del&&!t.draft&&t.date===dq))continue}
      else if(q&&!direct&&!(jarQuery?jarHit:cuHit(c,q,dOk)))continue
    }
    const row=[c,b,raw];
    rows.push(row);
    if(pass)inB.push(c);
    if(allowed||!cuF.g&&!cuF.b&&jarHit)B.push(row)
  }
  return {A,B,PW,rows,inB,ids,jars,TX:hits.filter(([c])=>ids.has(c.id)),q0,q,qd,dq,dOk,WM,no}
}
function cuFSheetHTML(data=cuFilterData(false)){
  const {rows,B,PW,inB}=data,G=groupsList(),inG=rows.filter(([c])=>cuGOk(cuF.g,c));
  const sumOf=(k,L)=>{if(k==='wp')return fmt(L.reduce((a,[c])=>a+(cuWP.get(String(c.id))||0),0))+' تومان';if(k==='rd')return fmt(L.reduce((a,[,b])=>a+(b.R<0?-b.R:0),0))+' تومان';if(k==='rc')return fmt(L.reduce((a,[,b])=>a+(b.R>0?b.R:0),0))+' تومان';if(k==='gd')return wFmt(L.reduce((a,[,b])=>a+(b.G<0?-b.G:0),0))+' گرم';if(k==='gc')return wFmt(L.reduce((a,[,b])=>a+(b.G>0?b.G:0),0))+' گرم';return ''};
  const row=(act,data,on,lab,sub,n,cl,ico)=>`<button class="cufr${on?' on':''}${cl?' '+cl:''}" data-act="${act}" ${data}><span class="cufi">${ico||(cl?'<i class="fdot"></i>':ic('check'))}</span><span class="tx"><b>${lab}</b>${sub?`<small>${sub}</small>`:''}</span><em>${fmt(n)}</em><span class="cufc">${ic('check')}</span></button>`;
  const BR=CUFB.map(([k,t,cl])=>{const L=inG.filter(([c,b])=>cuFOk(k,b,c,PW));return row('cuFS',`data-b="${k}"`,cuF.b===k,t,k&&k!=='bal'&&k!=='z'&&L.length&&cuSumOk()?'جمع '+sumOf(k,L):k==='bal'?'ماندهٔ باز یا پرداخت در انتظار':k==='z'?'بدون مانده و پرداخت در انتظار':'',L.length+(!k&&!cuF.g?data.jars.size:0),cl,k===''?ic('list'):k==='bal'?ic('debt'):k==='z'?ic('check'):'')}).join('');
  const gc=g=>inB.filter(c=>cuGOk(g,c,data.jars)).length;
  const GR=[row('cuFS',`data-g=""`,!cuF.g,'همه گروه‌ها','',gc(''),'',ic('users')),...G.map(g=>row('cuFS',`data-g="${esc(g)}"`,cuF.g===g,esc(g),'',gc(g),'',ic(g==='قلک'?'qlk':'users'))),...(gc('-')||cuF.g==='-'?[row('cuFS',`data-g="-"`,cuF.g==='-','بدون گروه','',gc('-'),'',ic('user'))]:[])].join('');
  const n=B.length;
  return `<div class="sh-h"><div><b>فیلتر حساب‌ها</b><small class="shsub">مانده و گروه با هم و با جستجو کار می‌کنند</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="cufs">${cuPhoneRead()?`<button class="phLaunch" data-act="cuPhoneBook">${ic('tel')} بررسی شماره‌ها <span>${fmt(cuPhoneGroups().filter(([,cs])=>cs.length>1).length)} تکراری</span>${ic('chev')}</button>`:''}<div class="f6h">مانده</div><div class="cufg2">${BR}</div>${G.length?`<div class="f6h">گروه</div><div class="cufg2">${GR}</div>`:''}</div>
  <div class="cufbar">${cuFN()?`<button class="btn sec" data-act="cuFClr">پاک کردن</button>`:''}<button class="xgo" data-act="close">${ic('check')} نمایش ${fmt(n)} حساب</button></div>`}
ACT.cuFOpen=()=>{sheet(cuFSheetHTML())};
ACT.cuFS=d=>{if(d.b!=null)cuF.b=d.b;if(d.g!=null)cuF.g=d.g;const data=cuFRe();const S=$('sheet');if(S&&S.querySelector('.cufs')){sheetKeep(cuFSheetHTML(data));const o=S.querySelector(`.cufr.on[data-${d.b!=null?'b':'g'}]`);if(o&&!RM()&&o.animate)o.animate([{transform:'scale(.97)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.3,1.4,.5,1)'})}};
/* جمع مانده‌های حساب‌های فیلترشده: تومان و طلا، جدا طلب ما (قرمز) و بدهی ما (آبی) */
/* v124.0: جمع‌ها با دسترسی «جمع طلب و بدهی» (مشتریان) / «جمع موجودی بانک‌ها» (بانک) */
const cuSumOk=()=>typeof secOk!=='function'||secOk(cuBkM()?'x:bkSum':'x:cuSum');
function cuSumHTML(B){if(!cuF.b&&!cuF.g&&!cuBkM()||!cuSumOk())return '';let rd=0,rc=0,gd=0,gc=0;for(const [,b] of B){if(b.R<0)rd+=-b.R;else rc+=b.R;if(b.G<0)gd+=-b.G;else gc+=b.G}
  const showR=cuF.b!=='gd'&&cuF.b!=='gc',showG=cuF.b!=='rd'&&cuF.b!=='rc',cell=(l,k,v,cl)=>v?`<span class="cusc ${cl}"><small>${l}</small><b${fitS(balV(k,v)+' '+balU(k))}><span class="cbn" data-k="${k}" data-v="${v}">${balV(k,v)}</span><i>${balU(k)}</i></b></span>`:'';
  const wpT=cuF.b==='wp'?B.reduce((a,[c])=>a+(cuWP.get(String(c.id))||0),0):0,C=[wpT?cell('در انتظار واریز','r',wpT,'w'):'',showR?cell('طلبکاریم','r',rd,'d'):'',showR?cell('بدهکاریم','r',rc,'c'):'',showG?cell('طلبکاریم','g',Math.round(gd*1000)/1000,'d'):'',showG?cell('بدهکاریم','g',Math.round(gc*1000)/1000,'c'):''].filter(Boolean);
  return `<div class="cusum"><div class="cush"><b>${fmt(B.length)} حساب</b><small>${cuBkM()?'حساب‌های بانکی · طلبکاریم = پول ما در بانک':esc([cuF.g?(cuF.g==='-'?'بدون گروه':'گروه '+cuF.g):'',cuF.b?(CUFB.find(x=>x[0]===cuF.b)||[])[1]||'':''].filter(Boolean).join(' · '))}</small></div>${C.length?`<div class="cusg">${C.join('')}</div>`:''}</div>`}
function cuSyncRail(data){
  const rail=$('cug');if(rail)rail.innerHTML=cuRailHTML(data.inB,data.jars)
}
function cuFRe(){
  // v133.2 خواسته صاحب اپ، عوض شدن گروه با فیلتر مستقل، مسیر قبلی کشو را تمام می‌کند.
  if(cuGroupPath.length&&cuGroupPath[cuGroupPath.length-1].to!==cuF.g)cuGroupPath.length=0;
  cuLim=30;cuN=60;ls.set('m_cuf',cuF);
  const data=cuFilterData(),f=$('cuf'),gb=$('cuGb'),fb=$('cuFb'),r=$('cures');
  // v133.1 خواسته صاحب اپ، «آخرین سند» قلک هم با ورود یا خروج از همین گروه عوض شود.
  const head=document.querySelector('#view .c6s.cusr');
  if(head){
    const target=head.querySelector('.myTradeActions')||head;
    target.querySelector('.culast')?.remove();
    target.insertAdjacentHTML('beforeend',cuLastBtn())
  }
  if(f)f.innerHTML=cuFiltHTML();
  cuSyncRail(data);
  if(gb)gb.outerHTML=cuGBtn();
  if(fb)fb.outerHTML=cuFBtn();
  cuAnim=1;
  if(r){srchSwap(r,cuListHTML(data));$('view').scrollTop=0;cuMoreObs()}
  requestAnimationFrame(()=>cuCount('#cures .cusum .cbn'));
  document.querySelectorAll('#cuf .cufp').forEach(o=>{if(!RM()&&o.animate)o.animate([{transform:'scale(.9)',opacity:.4},{transform:'none',opacity:1}],{duration:300,easing:'cubic-bezier(.3,1.4,.5,1)'})});
  return data
}
ACT.cuFB=d=>{cuF.b=cuF.b===d.k?'':d.k;cuFRe()};
const cuBkM=()=>cur==='banks';
function cuOrdered({B,dq,q,no,PW},bm){
  // v131.7 خواسته صاحب اپ، نتیجهٔ شمارهٔ دقیق بالای سندها می‌ماند و در جمع فیلتر هم حساب می‌شود.
  // v133.3 خواسته صاحب اپ، کد دقیق حتی اگر شبیه شمارهٔ مشتری دیگری باشد بالای نتایج می‌ماند.
  const manual=!dq&&q&&B.find(([c])=>cuJarExact(c,q));
  const exact=manual||(!dq&&no&&B.find(([c])=>String(c.cno)===no));
  const list=exact?B.filter(row=>row!==exact):B;
  // v138.5 خواسته صاحب اپ، در گروه قلک همیشه، در همه حساب‌ها فقط در جست‌وجو
  const hideJar=!bm&&cuF.g!=='قلک'&&(!q||!!dq);
  const identity=c=>hideJar&&c.grp==='قلک';
  const zOf=([c,b])=>!identity(c)&&cuFOk('z',b,c,PW)?1:0;
  list.sort((a,b)=>(cuJarExact(b[0],q)-cuJarExact(a[0],q))||(zOf(a)-zOf(b))||(q?(nzName(b[0].name).startsWith(q)-nzName(a[0].name).startsWith(q)):0)||String(b[0].lastAt||b[0].createdAt||'').localeCompare(String(a[0].lastAt||a[0].createdAt||'')));
  return {list,exact,identity,manual}
}
function cuListHTML(data=cuFilterData()){
  const bm=cuBkM(),{A,B,PW,ids,TX,q0,q,qd,dq,dOk,WM,no}=data;
  const {list,exact,identity,manual}=cuOrdered(data,bm);
  const SM=q&&!dq&&!exact&&B.length<6?cuSim(A.filter(c=>ids.has(c.id)),q0,8,new Set(B.map(([c])=>String(c.id)))):[];
  const rowH=(c,b,i)=>cuRowH(c,b,i,PW,{identity:identity(c)});
  /* v98.6 (خواسته صاحب اپ: «دو مشتری هم‌نام پیش می‌آید؛ بشود حساب جدا باز کرد با شماره جدا، فقط هشدار بدهد»): حساب هم‌نام دیگر جلوی «حساب تازه» را نمی‌گیرد؛ هشدار در cuSave */
  const same=A.some(c=>nzName(c.name)===nzName(q0)),canAdd=q0&&!dq&&can('debt')&&!/^\d+$/.test(toEn(q0))&&!groupsList().some(g=>nzName(g)===q)&&(bm?cuAddOk('بانک'):cuAddC());
  /* v122.9: دکمه «حساب تازه» کنار جستجو (cuAddBtn)؛ ردیف پایین فقط وقتی هیچ حسابی پیدا نشد */
  const add=(B.length||SM.length||!bm&&cuFN())?'':canAdd&&bm?`<button class="c6add" data-act="bkCuAdd">${ic('plus')}<span><b>حساب بانک تازه «${esc(q0)}»</b><small>نوع بانک · بعد ورود به حساب</small></span></button>`:canAdd?`<button class="c6add" data-act="cuNewQ">${ic('plus')}<span><b>${same?'حساب جدا برای «'+esc(q0)+'» دیگر (هم‌نام)':'حساب تازه برای «'+esc(q0)+'»'}</b><small>${same?'شماره مشتری جدا می‌گیرد · اگر همان شخص است همان حساب بالا را باز کنید':(B.length?'اگر هیچ‌کدام از این‌ها نیست':'این نام حسابی ندارد')+' · اول مشخصات، بعد ورود به حساب'}</small></span></button>`:'';
  /* افراد واریزی‌ها و خریدها که هنوز حساب ندارند (از حافظه برنامه): با زدن، حساب با همان مشخصات باز می‌شود */
  const P=q&&!dq&&!bm&&!cuFN()&&WM?memPeople(q,dOk,LITE.on?5:12):[];P.length=Math.min(P.length,liteCap(P.length,12,4));
  CUP=P;
  const mem=P.length?`<div class="c6gh">از واریزی‌ها و خریدها · بدون حساب</div><div class="c6l c6mem">${P.map((p,i)=>`<button class="c6r" data-act="cuNewP" data-i="${i}"><span class="tx"><b>${esc(p.name)}</b><small>${[p.phone?'<bdi dir="ltr">'+esc(toFa(p.phone))+'</bdi>':'',p.nid?'کد ملی <bdi dir="ltr">'+esc(toFa(p.nid))+'</bdi>':'',p.n?fmt(p.n)+' واریزی':'',p.last?esc(dates(p.last).fa):''].filter(Boolean).join('، ')}</small></span><span class="c6go">${ic('plus')} حساب</span></button>`).join('')}</div>`:'';
  /* v61.33: شماره سند (فاکتور فروش، خرید و…) هم جستجو می‌شود؛ زدن = باز شدن همان سند */
  const IV=dq?[]:cuInvHits(q0,ids);IV.length=Math.min(IV.length,liteCap(IV.length,6,3));const ivh=IV.length?`<div class="c6gh">سندها</div><div class="c6l c6iv">${IV.map(([c,t])=>{const d=txD(t);return `<button class="c6r" data-act="cuInv" data-cu="${c.id}" data-tx="${t.id}"><span class="c6a iv">${ic('inv')}</span><span class="tx"><b>${esc(invTitle(t))}</b><small>${esc(cuName(c))} · ${esc(dates(t.date).fa)}</small></span><span class="c6ivv${d.r<0?' d':d.r>0?' c':''}"><b>${fmt(Math.abs(+t.total||0))}</b><small>تومان</small></span></button>`}).join('')}</div>`:'';
  const IVS=new Set(IV.map(([,t])=>String(t.id))),txh=cuTxHTML(TX.filter(([,t])=>!IVS.has(String(t.id)))),dch=cuDtChip(qd);
  const nhh=exact?`<div class="c6gh">${manual?'کد قلک <bdi dir="auto">'+esc(toFa(cuJarCode(exact[0])))+'</bdi>':'شماره مشتری '+toFa(exact[0].cno)}</div><div class="c6l c6lb cuL cunoh">${rowH(exact[0],exact[2],0)}</div>`:'';
  const smh=SM.length?cuSimH(SM,q0)+`<div class="c6l c6lb cuL">${SM.map((c,ri)=>cuRowH(c,cuBal(c),ri,PW)).join('')}</div>`:'';

  if(!B.length)return dch+((dq?txh:smh+ivh+txh+mem+add)||`<div class="bempty">${ic(dq?'cal':'search')}<b>${dq?'در این روز سندی ثبت نشده':cuF.b||cuF.g?'حسابی با این فیلتر نیست':'حسابی پیدا نشد'}</b>${!dq&&(cuF.b||cuF.g)?'<button class="fchip on" data-act="cuFClr">برداشتن فیلتر</button>':''}</div>`);
  const G=q&&groupsList().find(g=>nzName(g)===q),an=cuAnim?' anim':'';cuAnim=0;const LIM=liteCap(list.length,cuLim,10);
  return `${dch}${nhh}${ivh}${dq?txh:''}${cuSumHTML(B)}${dq?`<div class="c6gh">حساب‌های این روز · ${fmt(B.length)} حساب</div>`:''}${G?`<div class="c6gh">گروه «${esc(G)}» · ${fmt(B.length)} حساب</div>`:''}<div class="c6l c6lb cuL${an}">${list.slice(0,LIM).map(([c,,raw],ri)=>rowH(c,raw,ri)).join('')}</div>${list.length>LIM?`<button class="cumore" data-act="cuMore">${ic('chev')}<span>${fmt(list.length-LIM)} حساب دیگر</span></button>`:''}${smh}${dq?'':txh}${mem}${add}`}
/* v69.8: ردیف یک حساب در فهرست حساب مشتریان — یک جا تعریف شده تا پنل «پرداخت از کجا؟» دقیقاً همین ردیف را نشان دهد.
   o.act/o.k = کار زدن ردیف (پیش‌فرض باز کردن حساب)، o.sw=false یعنی بدون کشیدن */
// v137.6 خواسته صاحب اپ، ردیف بدون مانده فقط مشخصات را نشان می‌دهد.
// v81.0 (خواسته صاحب اپ): حذف حساب فقط از داخل خود حساب (مشخصات مشتری)
// v139.9 خواسته صاحب اپ، کارت حوالهٔ پولی سند با همان مانده و وضعیت فهرست مشتریان.
function cuRowH(c,b,ri,PW,o){o=o||{};const identity=!!o.identity,rawR=b.R;
  // v138.7 خواسته صاحب اپ، فقط در فهرست حساب‌ها، بدون تغییر انتخاب پرداخت‌کننده.
  if(!identity){const w=o.act&&!o.asAccount?cuWait(c).v:cuDisplayWait(c);if(w)b={...b,R:Math.round((+b.R||0)-w)}}/* v104.1: حواله‌های در انتظار تأیید (زرد، pendMap) */const pw=PW&&PW.get(String(c.id)),wp=cuWP.get(String(c.id))||0,z=identity||cuZero(b)&&!pw&&!wp,nT=identity?0:(b.G?1:0)+(b.R||pw||wp?1:0)+Object.keys(b.X||{}).filter(k=>b.X[k]).length;cbLst=1;const mismatch=wp>0&&wp>Math.max(0,rawR);
  // v138.7 خواسته صاحب اپ، رنگ معمول بدهکاریم در فهرست برای حواله‌ای که قبلاً از مانده کم شده است.
  // برچسب لیست، هشدار سایر پرداخت‌های معلق و وضعیت تأیید داخل حساب حفظ می‌شوند.
  const postedOnly=(!o.act||o.asAccount)&&b.R>0&&pw>0&&cuWait(c).v===-pw&&cuBookedIn(cuWait(c))===pw;
  const bp=z?'':mismatch?balPills({...b,R:0},0,wp,0)+wdAlertH(rawR,wp,0,true):balPills(b,postedOnly?0:pw,wp,cuWA.get(String(c.id))||0);cbLst=0;
  if(c.grp==='بانک'&&cuBkM())return swW(bkCardH(c,'sm',` data-act="${o.act||'cuOpen'}"${o.k?` data-k="${o.k}"`:''}${o.at||''} data-id="${c.id}"`),o.sw===false?{r:[],l:[],data:{id:c.id}}:{r:[['cuEdit','ویرایش','edit','#3b6fd6']],l:[],data:{id:c.id}})/* v86.0: زبانه بانک = کارت بانکی */;
  const bkL=c.grp==='بانک'&&bkLogo(bkOfCu(c));return swW(`<button class="c6r${z?' zr':''}${nT<=1?' one':''}${o.cls?' '+o.cls:''}${bkL?' bkrw':''}" data-act="${o.act||'cuOpen'}"${o.k?` data-k="${o.k}"`:''}${o.at||''} data-id="${c.id}">${bkL?bkWmH(c)+bkAvH(c):`<span class="c6a cul${c.av?' cav':''}" style="--h:${cuHue(c)}">${c.av?`<img data-ik="${esc(c.av)}" alt="">`:''}${esc(userInit(c.name))}</span>`}<span class="tx">${cuNoH(c)}<b>${esc(cuName(c))}</b><small>${[c.phone?'<bdi dir="ltr">'+esc(toFa(c.phone))+'</bdi>':'',c.grp?'<em>'+cuGroupTag(c)+'</em>':'',o.note?'<i class="c6nt">'+esc(o.note)+'</i>':'',identity?'':amnRowPH(c)].filter(Boolean).join(' · ')}${!identity&&typeof cuIbRow==='function'?cuIbRow(c,b):''}</small></span>${identity?'':z?cuZTag(ri):`<span class="c6v c6vb${Object.keys(b.X||{}).some(k=>b.X[k])?' nx':''}" style="--r:${Math.min(ri,8)};--n:${nT}">${bp}</span>`}</button>`,o.sw===false?{r:[],l:[],data:{id:c.id}}:{r:[['cuEdit','ویرایش','edit','#3b6fd6']],l:[],data:{id:c.id}})}
/* v61.93 (خواسته صاحب اپ): حساب تسویه‌شده در فهرست‌ها کوچک و کم‌رنگ (یک برچسب کنار نام، نه کارت سبز بزرگ) */
const cuZero=b=>!(b.R||b.G||Object.keys(b.X||{}).length);
const cuZTag=ri=>`<span class="c6z"${ri!=null?` style="--r:${Math.min(ri,8)}"`:''}>${ic('check')}تسویه</span>`;
ACT.cuFClr=()=>{cuF={b:'',g:''};const data=cuFRe();const S=$('sheet');if(S&&S.querySelector('.cufs'))sheetKeep(cuFSheetHTML(data))};
const cuName=c=>(c.name||'');
function cuInvHits(q0,ids){const d=toEn(q0||'').replace(/[\s,،]/g,'');if(!/^\d{1,6}$/.test(d))return [];const R=[];
  for(const c of CU())if(ids.has(c.id))for(const t of c.txs||[])if(t.type==='inv'&&!t.draft&&!t.del&&t.no!=null&&String(t.no).startsWith(d))R.push([c,t]);
  return R.sort((a,b)=>(String(b[1].no)===d)-(String(a[1].no)===d)||(+b[1].no||0)-(+a[1].no||0)).slice(0,6)}
ACT.cuInv=d=>invOpen(d.cu,+d.tx||d.tx);
function cuWarmRe(){const q=$('cuq'),r=$('cures');if(!q||!r||!clean(cuQ||'')||(cur!=='custs'&&cur!=='banks'))return;const lite=document.activeElement===q;if(lite){q.dispatchEvent(new Event('input'));return}const v=$('view'),y=v.scrollTop,data=cuFilterData();cuSyncRail(data);r.innerHTML=cuListHTML(data);cuMoreObs();if(typeof phPaint==='function')phPaint(r);v.scrollTop=y}
const aCusts=()=>'';/* افتتاح حساب از همان جستجو (نام را بنویسید → «حساب تازه») */
function bindCusts(){const q=$('cuq');if(!q)return;cuMoreObs();if(document.querySelector('#cures .c6l.anim'))requestAnimationFrame(()=>{cuCount();cuCount('#cures .cusum .cbn')});q.oninput=()=>{cuQ=q.value;const x=q.parentNode.querySelector('.x');if(x)x.classList.toggle('hide',!cuQ);q.parentNode.classList.toggle('hadd',cuAddOn(cuQ));
    /* v99.1: فهرست سبک بعد از مکث کوتاه (بدون انیمیشن جابه‌جایی)، فهرست کامل بعد از مکث بلندتر یا کشیدن فهرست (liteType در 01) */
    liteType(q,()=>{const r=$('cures');if(r){const v=$('view'),y=LITE.on?null:v.scrollTop,data=cuFilterData();cuSyncRail(data);r.innerHTML=cuListHTML(data);if(typeof phPaint==='function')phPaint(r);if(y!=null)v.scrollTop=y;cuMoreObs()}else if(cuQ){const v=$('view');v.innerHTML=vCusts();bindCusts();const n=$('cuq');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}}})};
  q.onkeydown=e=>{if(e.key!=='Enter')return;e.preventDefault();
    // نمونهٔ ۱۳۹٫۱، خواسته صاحب اپ، جستجوی سریع پیش از رسم نتیجه نباید حساب قبلی را باز کند.
    const customerSearch=cur==='custs';
    if(customerSearch){if(e.isComposing)return;cuQ=q.value}
    const data=cuFilterData(),{ids,dq,B,q:key}=data,matches=!dq&&key?B.filter(([c])=>cuJarExact(c,key)):[];
    if(matches.length){if(matches.length===1)ACT.cuOpen({id:matches[0][0].id});else q.blur();return}
    const iv=dq?[]:cuInvHits(q.value,ids);if(iv.length&&String(iv[0][1].no)===toEn(q.value).replace(/\D/g,'')){ACT.cuInv({cu:iv[0][0].id,tx:iv[0][1].id});return}
    let latest=$('cures');
    if(customerSearch){
      latest=document.createElement('div');
      latest.innerHTML=cuListHTML(data)
    }
    const f=latest?.querySelector('[data-act=cuOpen]'),ft=latest?.querySelector('[data-act=cuTxGo]');if(f)ACT.cuOpen({id:f.dataset.id});else if(ft)ACT.cuTxGo({cu:ft.dataset.cu,tx:ft.dataset.tx});else if((cuBkM()||!cuFN())&&clean(q.value)&&!dq)ACT.cuNewQ()}}
ACT.cuQClr=()=>{cuQ='';const q=$('cuq');if(q){q.value='';const x=q.parentNode.querySelector('.x');if(x)x.classList.add('hide');q.parentNode.classList.remove('hadd')}const r=$('cures');if(r){const data=cuFilterData();cuSyncRail(data);srchSwap(r,cuListHTML(data));cuMoreObs()}else{const v=$('view');v.innerHTML=vCusts();bindCusts()}};
/* ---- صفحه یک مشتری ---- */
Object.assign(IC,{hold:'<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="8" stroke-dasharray="2.5 3"/>',more:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',tel:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>'});
/* v61.54 (خواسته صاحب اپ، انتخاب از بین مدل‌ها): صفحه حساب مشتری = مدل v61.47 (کارت پروفایل، کاشی‌های مانده)، گردش حساب مدل v61.46؛
   «سند جدید» فقط دکمه + در سرتیتر */
function vCust(){xaSync();const c=curCu();if(c&&!cuSeen(c))return `<div class="card empty gacno">${ic('user')}<b>این حساب برای شما باز نیست</b><small>مدیر دسترسی گروه «${esc(c.grp||'بدون گروه')}» را برای شما بسته است</small></div>`;if(c){lnkUpgrade(c);if(c.grp==='بانک'){bkLogoFix();const al=bkAutoLink(c);bkDepSync(c);if(al+lnkOrph()+posDaySync(c))audBg(()=>saveCu())}}if(!c){setTimeout(()=>{if(cur==='cust')go('custs',true)},0);return ''}const b=cuBal(c),T=(c.txs||[]).filter(t=>!t.del).slice().sort((x,y)=>String(y.date+y.at).localeCompare(String(x.date+x.at)));
  /* v60.5: کارت مشخصات مشتری برجسته؛ زدن روی کارت = ویرایش مشخصات */
  let h=`${cuBalCard(b,cuCntId!==custId,null,c)}${dueCard(c,b)}${c.grp==='بانک'?bkFixBtn(c):bxConvHTML(c)}${wdCuHTML(c)}${amnCuH(c)/* v126.7 */}${cuIbBtn(c)/* v120.8 */}${cuQkH(c)/* v127.4 */}
  ${can('debt')?`${quoteCustomerStatus(c)}${svDraftHTML(c)}
  `:''}
  ${shBanner(c.id)}
  <div class="spsec stmh"><div><b>گردش حساب</b><small>${T.length?fmt(T.length)+' ردیف · جستجو، بازه تاریخ و صورتحساب PDF / Excel':'هنوز سندی ثبت نشده'}</small></div></div>${T.length?`<div id="stmBar">${stmBarHTML(c)}</div>`+opNoteH(c):''}`;
  /* v61.47 (خواسته صاحب اپ): گردش حساب — هر ردیف کارت گرد با اثرش به تفکیک (تومان، طلا، سکه) و زیرش مانده حساب بعد از همان ردیف؛
     رنگ‌ها: قرمز طلبکاریم، آبی بدهکاریم؛ کارت‌ها پله‌ای بالا می‌آیند */
  /* v61.55 (خواسته صاحب اپ): گردش حساب = مدل v61.46 — هر ردیف یک کارت ساده (نوع، شرح، اثر)، بدون کادر «مانده بعد از این ردیف» */
  /* v61.80: فهرست با جستجو و بازه (stmListHTML در 15p) */
  if(T.length)h+=`<div id="cuTx">${stmListHTML(c)}</div>`;
  return h}
ACT.cuQ=d=>{const c=curCu();if(!c)return;if(d.k==='xf'){ACT.xfNew();return}if(d.k==='cv'){ACT.cvNew();return}ACT.svNew({cu:c.id,pre:d.k})};
function txEff(t){const a=+t.amount||0,w=+t.weight||0;return t.type==='buy'?{r:a}:t.type==='sell'?{r:-a}:t.type==='pin'?{r:a}:t.type==='pout'?{r:-a}:t.type==='gin'?{g:w}:{g:-w}}
function txRow(c,t){if(t.type==='inv'||t.type==='xf'||t.type==='cv')return txRow2(c,t);const T=TXT[t.type]||{t:t.type},e=txEff(t),sub=[t.kind,t.weight?wFmt(t.weight)+' گرم':'',t.ppg?'هر گرم '+fmt(t.ppg):'',t.note].filter(Boolean).join('، ');
  const val=e.r!=null?`<b class="${e.r>0?'b':'r'}">${e.r>0?'+':'−'} ${fmt(Math.abs(e.r))} <i>تومان</i></b>`:`<b class="${e.g>0?'b':'r'}">${e.g>0?'+':'−'} ${wFmt(Math.abs(e.g))} <i>گرم</i></b>`;
  return swW(`<button class="txr" data-act="txOpen" data-id="${t.id}"><span class="bri t-${t.type}">${ic(T.i||'plus')}</span><span class="tx"><b>${T.t}</b><small>${esc(sub||T.d||'')}</small></span><span class="txv">${val}<small>${e.r!=null?(e.r>0?'بدهی ما':'طلب ما'):(e.g>0?'بدهی طلایی ما':'طلب طلایی ما')}</small></span></button>`,{r:[['txOpen','جزئیات','eye','#3b6fd6']],l:!buyLocked(t)&&(can('del')||isAdmin())?[['txDel','حذف','trash','#d23c48']]:[],data:{id:t.id}})}
const aCust=()=>'';
/* ---- افتتاح / ویرایش حساب: هر فیلد از اطلاعات قبلی مشتری‌ها پیشنهاد می‌دهد ---- */
let cuT='',cuEd=null;
// v130.3 خواسته صاحب اپ: تاریخ تولد شمسی اختیاری؛ اعتبار روز اسفند بر اساس سال
// v130.8 خواسته صاحب اپ: چرخ‌های تولد شمسی روی فرم موجود، بدون تغییر داده تا تأیید
function cuBirthPicker(field){
  if($('birthWheel'))return;
  const now=g2j(todayISO()),iso=cuBirthISO(field.value);
  const values=iso?g2j(iso):[now[0]-30,1,1];
  const box=document.createElement('dialog');
  box.id='birthWheel';box.dir='rtl';box.setAttribute('aria-labelledby','birthTitle');
  // v131.3 خواسته صاحب اپ، تأیید مثل ثبت سند و تمرکز اولیه روی عنوان تقویم
  box.innerHTML=`<header>
      <b id="birthTitle" tabindex="-1" autofocus><span>${ic('birthday')}</span>تولد شمسی</b>
      <button type="button" aria-label="انصراف" class="birthX">${ic('x')}</button>
      <button type="button" class="birthOK sthok" aria-label="تأیید تاریخ تولد" title="تأیید تاریخ تولد">${DOC_TICK}</button>
    </header>
    <div class="birthCols">${['سال','ماه','روز'].map(l=>`<div><small>${l}</small><div class="birthRoll" tabindex="0" role="spinbutton" aria-label="${l}"></div></div>`).join('')}</div>
    <footer><span class="birthDate">${ic('cal')}<output aria-label="تاریخ انتخاب‌شده"></output></span><button type="button" class="birthClear" aria-label="پاک کردن تاریخ تولد">${ic('trash')} پاک کردن</button></footer>`;
  const wheels=[...box.querySelectorAll('.birthRoll')],step=44;
  const label=(i,v)=>i===1?JM[v-1]:toFa(v);
  const low=[1200,1,1],max=i=>i===0?now[0]:i===1?(values[0]===now[0]?now[1]:12):values[0]===now[0]&&values[1]===now[1]?now[2]:jDays(values[0],values[1]);
  function paint(){
    wheels.forEach((w,i)=>{
      const hi=max(i);
      values[i]=Math.min(hi,values[i]);
      if(w.childElementCount!==hi-low[i]+1){
        w.innerHTML=Array.from({length:hi-low[i]+1},(_,n)=>'<div>'+label(i,n+low[i])+'</div>').join('');
        w.scrollTop=(values[i]-low[i])*step
      }
      w.setAttribute('aria-valuemin',low[i]);w.setAttribute('aria-valuemax',hi);
      w.setAttribute('aria-valuenow',values[i]);w.setAttribute('aria-valuetext',label(i,values[i]));
      w.querySelector('.chosen')?.classList.remove('chosen');w.children[values[i]-low[i]].classList.add('chosen')
    });
    box.querySelector('output').textContent=toFa(values[2])+' '+JM[values[1]-1]+' '+toFa(values[0])
  }
  function read(i){
    const v=Math.max(low[i],Math.min(max(i),low[i]+Math.round(wheels[i].scrollTop/step)));
    if(v!==values[i]){values[i]=v;paint()}
  }
  document.body.append(box);box.showModal();paint();
  wheels.forEach((w,i)=>{
    w.onscroll=()=>read(i);
    w.onclick=e=>{if(e.target.parentNode===w){w.scrollTop=step*Array.prototype.indexOf.call(w.children,e.target);read(i)}};
    w.onkeydown=e=>{
      const delta={ArrowUp:-1,ArrowDown:1,PageUp:-10,PageDown:10}[e.key];
      if(delta){e.preventDefault();w.scrollTop+=step*delta;read(i)}
    }
  });
  box.onkeydown=e=>{if(e.key==='Escape')e.stopPropagation()};
  box.onclose=()=>box.remove();
  box.onclick=e=>{if(e.target===box&&e.clientY<box.getBoundingClientRect().top)box.close()};
  box.querySelector('.birthX').onclick=()=>box.close();
  function finish(v){field.value=v;field.dispatchEvent(new Event('input',{bubbles:true}));box.close()}
  box.querySelector('.birthClear').onclick=()=>finish('');
  box.querySelector('.birthOK').onclick=()=>{
    wheels.forEach((w,i)=>read(i));
    const v=values.map((n,i)=>i?p2(n):n).join('/');
    if(cuBirthISO(v))finish(toFa(v))
  }
}
function cuBirthISO(raw){
  const v=toEn(raw).trim();if(!v)return '';
  const m=/^(\d{4})(?:[./-](\d{1,2})[./-](\d{1,2})|(\d{2})(\d{2}))$/.exec(v);
  if(!m)return null;
  const y=+m[1],mo=+(m[2]||m[4]),d=+(m[3]||m[5]);
  if(y<1200||mo<1||mo>12||d<1||d>jDays(y,mo))return null;
  const [a,b,c]=j2g(y,mo,d),iso=a+'-'+p2(b)+'-'+p2(c);
  return iso<=todayISO()?iso:null
}
// v131.4 خواسته صاحب اپ، شماره حساب فقط برای گروه بانک، جدا از شماره کارت
function cuFormHTML(c){const isNew=!c.id;CUF={av:c.av||'',ids:Array.isArray(c.idImgs)?c.idImgs.slice(0,2):[]};cuT=c.title||'';cuEd=c.id||null;let g=c.grp!=null?c.grp:'';if(isNew&&!cuAddOk(g)){const G=cuAddGs();if(G.length)g=G[0]}
  const fr=(id,lab,val,o={})=>`<div class="f6r${o.ac?' ac':''}${o.cls?' '+o.cls:''}"><label for="${id}">${lab}</label><div class="f6i">${o.pre?`<span class="f6pre">${o.pre}</span>`:''}<input id="${id}"${o.ltr?' class="ltr"':''}${o.im?` inputmode="${o.im}"`:''} value="${esc(val||'')}" placeholder="${o.ph||''}" autocomplete="off" enterkeyhint="${o.last?'done':'next'}">${o.bk?`<span class="f6bk" id="${id}b"></span>`:''}${o.call?`<a class="f6call${val?'':' hide'}" id="${id}c" href="${val?telHref(val):'#'}" aria-label="تماس">${ic('tel')}<span>تماس</span></a>`:o.ac?`<span class="f6ic">${ic('search')}</span>`:''}</div>${o.ac?`<div class="f6sug hide" id="${id}s" role="listbox"></div>`:''}${o.hint?`<small class="eh" id="${id}v"></small>${id==='cuP'?'<div class="f6sug" id="cuPhoneOwners" hidden></div>':''}`:''}</div>`;
  /* v61.97 (خواسته صاحب اپ): فرم مشتری از نو — سرتیتر با عکس و نام زنده، ردیف‌های یک‌خطی (برچسب و مقدار کنار هم)،
     گروه با چیپ (یک لمس) و «گروه تازه»، کارت ملی جمع‌وجور، دکمه ذخیره همیشه پیدا */
  const sec=(ico,t,o)=>`<div class="c9h"><span class="c9hi">${ic(ico)}</span><b>${t}</b>${o?'<i>اختیاری</i>':''}</div>`;
  return `<div class="sh-h"><div><b>${isNew?'حساب تازه':'مشخصات مشتری'}</b><small class="shsub">${isNew?'از مشتری‌های قبلی پیشنهاد می‌آید':'با بستن پنجره، تغییرها خودکار ذخیره می‌شود'}</small></div>${isNew?`<button class="shsv" data-act="cuSave" data-id="new" aria-label="ثبت و ورود به حساب">${ic('check')}<span>ثبت</span></button>`:`<button class="shsv" data-act="cuSave" data-id="${c.id}" aria-label="ذخیره و بستن">${ic('check')}<span>ذخیره</span></button>`}</div>
  <div class="f6 cuf2">
  <div class="c9hero">${cuPhHTML(c)}<div class="c9ht"><b id="cuHn">${esc(clean(c.name||'')||'مشتری تازه')}</b><span id="cuHm">${cuHmTxt(g,c.phone)}</span></div></div>
  ${sec('user','مشتری')}
  <div class="f6g">${fr('cuNo','شماره مشتری',c.cno?toFa(c.cno):'',{ltr:1,im:'numeric',ph:'خودکار',hint:1,cls:'cunof'})}
  ${/* v137.6 خواسته صاحب اپ، صفحه‌کلید عددی و حفظ صفر ابتدای کد قلک */fr('cuQlk',ic('qlk')+' کد قلک',toFa(c.qlkCode||''),{im:'numeric',ltr:1,ph:'دستی · اختیاری',hint:1,cls:g==='قلک'?'':'hide'})}
  ${fr('cuN','نام',c.name,{ac:1,ph:'نام و نام خانوادگی'})}
  ${fr('cuP','تلفن',c.phone,{ac:1,ltr:1,im:'tel',ph:'09xx-xxx-xxxx',hint:1,call:!isNew})}
  ${fr('cuM','کد ملی',c.nid,{ac:1,ltr:1,im:'numeric',ph:'۱۰ رقم',hint:1})}
  ${fr('cuBirth',ic('birthday')+' تولد شمسی',c.birthDate?toFa(g2j(c.birthDate).map((v,i)=>i?p2(v):v).join('/')):'',{ltr:1,im:'none',ph:'انتخاب تاریخ تولد'})}</div>
  ${sec('users','گروه')}
  <div class="f6g c9gf">${fr('cuG','گروه',g,{ac:1,ph:'بدون گروه · بزنید'})}</div>
  ${sec('eye','عکس کارت ملی',1)}
  <div class="cuid" id="cuIdBox">${cuIdHTML()}</div>
  ${sec('bank','حساب بانکی',1)}
  <div class="f6g">${fr('cuBI','شبا',c.bk&&c.bk.iban?ibanGroups(dg(c.bk.iban)):'',{ltr:1,im:'numeric',ph:'۲۴ رقم',hint:1,pre:'IR',bk:1,cls:'f6ib'})}
  ${fr('cuBK','کارت',c.bk&&c.bk.card?grp4(c.bk.card):'',{ltr:1,im:'numeric',ph:'۱۶ رقم',hint:1,bk:1,cls:'f6ib'})}
  ${fr('cuAcct',ic('bank')+' شماره حساب',c.bk?.acct||'',{ltr:1,im:'numeric',ph:'اختیاری',cls:'shopAcctField'})}
  ${fr('cuBH','صاحب حساب',c.bk?c.bk.holder:'',{ph:'اگر با نام مشتری فرق دارد'})}</div>
  ${sec('edit','یادداشت',1)}
  <div class="f6g">${fr('cuA','آدرس / توضیح',c.note,{ph:'آدرس، معرف، …',last:1})}</div>
  ${bkLinkRow(c)}
  ${!isNew&&can('del')?`<button class="edel" data-act="cuDel" data-id="${c.id}">${ic('trash')} حذف این حساب</button>`:''}
  </div>
`}/* v74.7 (خواسته صاحب اپ): دکمه ثبت حساب تازه بالا، مثل «ذخیره» مشخصات؛ پایین فرم دکمه ندارد */
/* v68.2 (خواسته صاحب اپ): ویرایش مشخصات مشتری دکمه ذخیره پایین ندارد؛ بستن پنجره (×/کشیدن/بیرون/Esc) تغییرها را خودکار ذخیره می‌کند.
   تغییر نکرده = فقط بسته می‌شود؛ ورودی نادرست = پیام و پنجره باز می‌ماند */
let CU0='';const cuSnap=()=>{const S=$('sheet');return S?[...S.querySelectorAll('.cuf2 input,.cuf2 textarea')].map(e=>e.value).join('\u0001')+'|'+JSON.stringify(CUF)+'|'+cuT:''};
function cuAutoClose(){const S=$('sheet');if(!cuEd||!S||!S.querySelector('.cuf2')||!$('cuN'))return false;if(cuSnap()===CU0)return false;
  ACT.cuSave({id:cuEd});if(!$('ov').classList.contains('hide')){S.classList.remove('drag');S.classList.add('snap');S.style.transform='';setTimeout(()=>S.classList.remove('snap'),430)}return true}
const cuHmTxt=(g,ph)=>[g?esc(g):'',ph&&/^09\d{9}$/.test(ph)?telP(ph,telFmt(ph)):''].filter(Boolean).join(' · ')||'گروه و تلفن اینجا دیده می‌شود';
function cuHero(){
  // v133.3 خواسته صاحب اپ، نمایش کد دستی در ساخت، ویرایش و تغییر نوع حساب
  cuJarHint();
  $('cuQlk')?.closest('.f6r').classList.toggle('hide',clean($('cuG').value)!=='قلک');
  const acct=$('cuAcct');if(acct)acct.closest('.f6r').hidden=clean($('cuG').value)!=='بانک';
  const n=$('cuHn'),m=$('cuHm'),N=$('cuN'),P=$('cuP'),G=$('cuG');if(n&&N)n.textContent=clean(N.value)||'مشتری تازه';if(m)m.innerHTML=cuHmTxt(G?clean(G.value):'',P?toEn(P.value).replace(/\D/g,''):'');const b=document.querySelector('#sheet .cuavi b');if(b&&N)b.textContent=userInit(clean(N.value)||'؟')}
/* فهرست پیشنهاد زیر یک فیلد (مثل جستجوی آیفون): با تایپ باز می‌شود و با انتخاب بسته */
/* v61.83: o.tap (خواسته صاحب اپ برای گروه مشتری): زدن اول = فقط فهرست (بدون کیبورد)، زدن دوم = کیبورد؛ زدن بیرون = بستن (kb2 در 15j) */
function acList(inp,box,rows,pick,o){if(!inp||!box)return;const tap=o&&o.tap;const hide=()=>{box.classList.add('hide');box.innerHTML='';if(tap){inp._lo=false;if(document.activeElement!==inp)inp.readOnly=true}};
  const show=()=>{if(document.activeElement!==inp&&!(tap&&inp._lo)){hide();return}const h=rows(inp.value);if(!h){hide();return}box.innerHTML=h;box.classList.remove('hide')};
  inp.addEventListener('input',()=>{clearTimeout(inp._at);inp._at=setTimeout(show,70)});inp.addEventListener('focus',()=>setTimeout(show,0));inp.addEventListener('blur',()=>setTimeout(hide,170));
  inp.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});box.onpointerdown=e=>{if(e.target.closest('button'))e.preventDefault()};
  box.onclick=e=>{const r=e.target.closest('button[data-i]');if(!r)return;hide();pick(r.dataset.i)};
  if(tap){inp._lo=false;inp.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==inp){inp._lo=false;inp.readOnly=true}},180));
    kb2(inp,()=>inp._lo,()=>{inp._lo=true;const h=rows('');if(!h)return;box.innerHTML=h;box.classList.remove('hide');try{box.scrollIntoView({block:'nearest',behavior:RM()?'auto':'smooth'})}catch(_){}});
    const out=e=>{if(!inp.isConnected){document.removeEventListener('pointerdown',out,true);return}if(!inp._lo||document.activeElement===inp)return;const t=e.target;if(t===inp||box.contains(t))return;hide()};
    document.addEventListener('pointerdown',out,true)}}
const sugRow=(i,av,b,sub,cls,v)=>`<button type="button" class="bzsr${cls?' '+cls:''}" data-i="${esc(i)}"><span class="av">${av}</span><span class="tx"><b>${b}</b><small>${sub}</small></span>${v?`<span class="cbv">${v}</span>`:''}</button>`;
function cuPeople(q,by){const nq=nzName(q),qd=toEn(q).replace(/\D/g,'');const P=bzPeople();
  if(by==='n'){if(!nq)return [];return P.filter(p=>p.k.includes(nq)).sort((a,b)=>(b.k.startsWith(nq)-a.k.startsWith(nq))||(b.n-a.n)||String(b.last).localeCompare(String(a.last))).slice(0,6)}
  if(qd.length<3)return [];
  if(by==='p'){
    const allowed=new Set(CU().filter(cuSeen).map(c=>String(c.id))),key=cuPhoneKey(qd);
    return P.filter(p=>(!p.cuId||allowed.has(String(p.cuId)))&&cuPhoneKey(p.phone).includes(key)).slice(0,6)
  }
  return P.filter(p=>p.nid.includes(qd)).slice(0,6)}
// v138.5 خواسته صاحب اپ، شماره و کد ملی بین حساب‌های فعال یکتا باشند. جفت‌های قدیمی ادغام نشوند.
function cuPhoneKey(v){
  return dg(v??'').replace(/^(?:(?:00)?98|0)?(9\d{9})$/,'0$1')
}
// v139.5 خواسته صاحب اپ، فقط نمایش موبایل در فرم حساب، کلید جستجو و مقدار ثبت همان رقم‌هاست.
function cuMobileText(v){
  if(!/^09\d{0,9}$/.test(v))return v;
  return [v.slice(0,4),v.slice(4,7),v.slice(7)].filter(Boolean).join('-')
}
// v140.5 خواسته صاحب اپ، در تلفن فرم حساب فقط یک شمارهٔ مستقل از متن مخاطب بگیر.
function cuMobileFromText(raw){
  const text=toEn(raw).replace(/[\u200c-\u200f\u202a-\u202e\u2066-\u2069]/g,'');
  const hits=new Set();
  for(const m of text.matchAll(/(?:^|[^\d+])((?:(?:\+|00)?98[ \t().-]*|0[ \t().-]*)?9(?:[ \t().-]*\d){9})(?!\d)/g)){
    const phone=cuPhoneKey(m[1]);
    if(phoneOk(phone))hits.add(phone)
  }
  return hits.size===1?[...hits][0]:''
}
function cuMobileInput(input,e){
  const raw=input.value,digitsIn=dg(raw).replace(/^(?:00)?980(?=9\d{9}$)/,'0');
  // هنگام تایپ ۹۸ و ۰۰۹۸، پیش‌شماره تا رسیدن رقم آخر جزئی از شمارهٔ داخلی نیست.
  let v=/^989\d{7}$/.test(digitsIn)?digitsIn:cuPhoneKey(digitsIn);
  const source=input.cuPaste??e?.data;
  input.cuPaste=null;
  input.cuPhoneError='';
  const partial=/^(?:00980?9\d{6,8}|9809\d{8})$/.test(v)&&(!source||source.length===1)&&e?.inputType!=='insertFromPaste';
  if(e&&v.length>11&&!partial){
    const text=source&&dg(source).length>=10?source:raw;
    v=cuMobileFromText(text);
    if(!v){
      // از یک عدد بلند، یازده رقم دلخواه را به‌عنوان تلفن ثبت نکن.
      input.cuPhoneError='فقط یک شمارهٔ موبایل وارد کنید';
      input.value=input.cuLastPhone||'';
      return cuPhoneKey(input.value)
    }
  }
  const text=cuMobileText(v);
  if(raw!==text){
    const digits=dg(raw.slice(0,input.selectionStart??raw.length)).length+v.length-dg(raw).length;
    input.value=text;
    const pos=Math.max(0,digits)+(digits>4&&text[4]==='-'?1:0)+(digits>7&&text[8]==='-'?1:0);
    input.setSelectionRange(pos,pos)
  }
  input.cuLastPhone=text;
  return v
}
// v140.2 خواسته صاحب اپ، یک کلید مشترک برای کنترل فرم و گزارش، مستقل از رقم فارسی و عربی.
const cuIdFields={nid:'کد ملی',phone:'شماره تماس',cno:'شماره مشتری',qlkCode:'کد قلک'};
function cuIdKey(k,v){
  if(k==='qlkCode')return nzName(toEn(v??'')).replace(/[\s‌‎‏]+/g,'');
  const d=dg(v??'');
  if(!d)return '';
  if(k==='phone')return cuPhoneKey(d);
  return k==='cno'?d.replace(/^0+/,''):d.padStart(10,'0')
}
function cuStoredId(c,k){
  if(!c||k==='qlkCode'&&c.grp!=='قلک')return '';
  return cuIdKey(k,c[k])
}
function cuIdentityHit(id,k,v,showOld=false){
  const key=cuIdKey(k,v);
  if(!key)return null;
  let hit=null;
  for(const c of custs){
    if(k==='cno'?!cuNumbered(c):c.del||c.sys)continue;
    if(cuStoredId(c,k)!==key)continue;
    if(String(c.id)===String(id)){
      // اصلاح تدریجی حساب‌های قدیمی مجاز است، مشروط به اینکه تکرار تازه‌ای نسازد.
      if(!showOld&&!c.del&&!c.sys)return null
    }else if(!hit)hit=c
  }
  return hit
}
function cuIdentityMsg(c,k){
  const owner=!c.del&&!c.sys&&cuSeen(c)?'حساب «'+cuName(c)+'»'+(c.cno?' · شماره '+toFa(c.cno):''):'حساب دیگری';
  return cuIdFields[k]+' تکراری است. قبلاً در '+owner+' ثبت شده است'
}
function cuJarHint(){
  const input=$('cuQlk'),hint=$('cuQlkv');
  if(!input||!hint)return;
  const hit=clean($('cuG').value)==='قلک'&&cuIdentityHit(cuEd,'qlkCode',input.value,true);
  hint.textContent=hit?cuIdentityMsg(hit,'qlkCode'):'';
  hint.className=hit?'eh bad':'eh'
}


function cuBind(){cuHero();phPaint($('sheet'));const N=$('cuN'),P=$('cuP'),M=$('cuM'),G=$('cuG'),h=(id,t,c)=>{const o=$(id);if(o){o.textContent=t;o.className='eh'+(c?' '+c:'')}};let L=[];
  /* v73.7 (خواسته صاحب اپ): شماره مشتری قابل تغییر؛ شماره تکراری همان لحظه گفته می‌شود */
  $('cuQlk').oninput=cuJarHint;
  const NO=$('cuNo');if(NO){NO.oninput=()=>{const v=toEn(NO.value).replace(/\D/g,'').slice(0,7);NO.value=toFa(v);const o=v&&cuIdentityHit(cuEd,'cno',+v,true);h('cuNov',!v?'خالی بگذارید تا هنگام ثبت شماره بگیرد':o?cuIdentityMsg(o,'cno'):'',o?'bad':'')};NO.oninput()}
  /* v64.2: دکمه «تماس» کنار تلفن در مشخصات حساب (از سرتیتر حساب برداشته شد)؛ با تغییر شماره همراهش عوض می‌شود */
  const PC=$('cuPc');
  // v140.5 خواسته صاحب اپ، پاک کردن ورودی ردشده در فیلد اختیاری تلفن.
  const clearPhoneError=()=>{if(P.cuPhoneError&&!P.value)P.oninput()};
  P.addEventListener('keydown',e=>{if(e.key==='Backspace'||e.key==='Delete')clearPhoneError()});
  // v139.5 خواسته صاحب اپ، حذف از کنار خط تیره هم همان رقم کناری را پاک کند.
  P.addEventListener('beforeinput',e=>{
    if(e.inputType?.startsWith('delete'))clearPhoneError();
    const i=P.selectionStart;
    if(i!==P.selectionEnd||!e.cancelable)return;
    const back=e.inputType==='deleteContentBackward'&&P.value[i-1]==='-';
    if(!back&&!(e.inputType==='deleteContentForward'&&P.value[i]==='-'))return;
    e.preventDefault();
    P.setRangeText('',back?i-2:i,back?i:i+2,'start');
    P.dispatchEvent(new Event('input',{bubbles:true}))
  });
  const birth=$('cuBirth');
  birth.readOnly=true;birth.setAttribute('aria-haspopup','dialog');
  birth.closest('.f6r').onclick=e=>{e.preventDefault();cuBirthPicker(birth)};
  birth.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();cuBirthPicker(birth)}});
  // v140.5 خواسته صاحب اپ، رشتهٔ اصلی را قبل از یک‌خطی شدن در ورودی تلفن بخوان.
  P.addEventListener('paste',e=>{
    P.cuPaste=e.clipboardData?.getData('text/plain');
    setTimeout(()=>{P.cuPaste=null},0)
  });
  P.oninput=e=>{const v=cuMobileInput(P,e);
    if(P.cuPhoneError){cuPhoneCheck('');h('cuPv',P.cuPhoneError,'bad');return}
    if(PC){PC.href=v?telHref(v):'#';PC.classList.toggle('hide',v.length<11)}
    if(cuPhoneCheck(v))return;const d=v.length===11&&cuIdentityHit(cuEd,'phone',v,true);
    h('cuPv',d?cuIdentityMsg(d,'phone'):v.length===11?phoneMsg(v)[0]:'',d||v.length===11&&!phoneOk(v)?'bad':v.length===11?'ok':'')};
  M.oninput=()=>{const v=dg(M.value);M.value=v;const d=v.length===10&&cuIdentityHit(cuEd,'nid',v,true);
    h('cuMv',d?cuIdentityMsg(d,'nid'):v.length===10?(nidOk(v)?'ساختار کد ملی معتبر است':'کد ملی معتبر نیست'):'',d||v.length===10&&!nidOk(v)?'bad':v.length===10?'ok':'')};
  if(P.value)P.oninput();if(M.value)M.oninput();
  /* v61.80: مشخصات بانکی مشتری (برای واریز مانده؛ از فرم واریز هم خودکار پر و ذخیره می‌شود) */
  const BI=$('cuBI'),BK=$('cuBK');if(BI){BI.oninput=()=>{const v=dg(BI.value).slice(0,24);BI.value=ibanGroups(v);const b5=v.length>=5?BANKS[v.slice(2,5)]||'':'',bb=$('cuBIb');if(bb&&bb.dataset.b!==b5){bb.dataset.b=b5;bb.innerHTML=b5?bankBadge(b5):'';if(b5&&!RM()&&bb.animate)bb.animate([{transform:'scale(.5)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.3,1.4,.5,1)'})}h('cuBIv',!v?'':v.length<24?toFa(v.length)+' از ۲۴ رقم'+(b5?' · '+b5:''):ibanOk('IR'+v)?'شبا معتبر است'+(b5?' · '+b5:''):'شماره شبا اشتباه است',v.length===24?(ibanOk('IR'+v)?'ok':'bad'):'')};if(BI.value)BI.oninput()}
  if(BK){BK.oninput=()=>{const v=dg(BK.value).slice(0,16);BK.value=grp4(v);const kb=$('cuBKb'),kn=v.length>=6?bankOfCard(v):'';if(kb&&kb.dataset.b!==kn){kb.dataset.b=kn;kb.innerHTML=kn?bankBadge(kn):''}h('cuBKv',!v?'':v.length<16?toFa(v.length)+' از ۱۶ رقم':luhn(v)?'معتبر':'رقم کنترلی نمی‌خواند',v.length===16?(luhn(v)?'ok':'bad'):'')};if(BK.value)BK.oninput()}
  const pRows=by=>q=>{if(by==='p'&&$('cuPhoneOwners')&&!$('cuPhoneOwners').hidden){L=[];return ''}L=cuPeople(q,by);if(!L.length)return '';return L.map((p,i)=>{const own=p.cuId&&String(p.cuId)===String(cuEd),acc=p.cuId&&!own;return sugRow(i,esc(userInit(p.name)),esc(p.name),[acc?'<b class="c6own">حساب دارد · باز کردن</b>':'',p.phone?'<bdi dir="ltr">'+esc(telFmt(p.phone))+'</bdi>':'',p.nid&&by==='m'?'کد ملی <bdi dir="ltr">'+esc(toFa(p.nid))+'</bdi>':'',!p.cuId&&p.n?toFa(p.n)+' واریزی':''].filter(Boolean).join(' · ')||'مشتری',acc?'acc':'')}).join('')};
  const pickP=i=>{const p=L[+i];if(!p)return;if(p.cuId&&String(p.cuId)!==String(cuEd)&&!cuEd){const c=CU().find(z=>String(z.id)===String(p.cuId));if(c){closeSheet();if(cuRet==='sell'){cuRet='';svPick(c.id,{dk:1})}else{custId=c.id;go('cust')}toast('حساب «'+cuName(c)+'» باز شد');return}}
    N.value=p.name;if(p.phone&&!P.value){P.value=p.phone;P.oninput()}if(p.nid&&!M.value){M.value=p.nid;M.oninput()}const BI=$('cuBI'),BK=$('cuBK'),BH=$('cuBH');if(BI&&p.iban&&!BI.value){BI.value=ibanGroups(dg(p.iban));BI.oninput&&BI.oninput();if(BK&&p.card&&!BK.value){BK.value=grp4(p.card);BK.oninput&&BK.oninput()}if(BH&&p.holder&&nzName(p.holder)!==nzName(p.name)&&!BH.value)BH.value=p.holder}const nx=[P,M].find(el=>!el.value);if(nx)nx.focus();else N.blur()};
  acList(N,$('cuNs'),pRows('n'),pickP);acList(P,$('cuPs'),pRows('p'),pickP);acList(M,$('cuMs'),pRows('m'),pickP);
  /* v61.98 (خواسته صاحب اپ): گروه دوباره جستجویی (مثل قبل) ولی با طراحی تازه — زدن اول = فهرست گروه‌ها (بدون کیبورد)،
     زدن دوم = کیبورد با انتخاب کل نام (تایپ = گروه تازه)؛ «بدون گروه» و «گروه تازه «…»» در همان فهرست */
  let GL=[];G.addEventListener('focus',()=>{G._v0=G.value;if(G.value)setTimeout(()=>{if(document.activeElement===G&&!G.readOnly)try{G.setSelectionRange(0,G.value.length)}catch(_){}},40)});
  acList(G,$('cuGs'),q=>{const nq=q===G._v0||q===''?'':nzName(q),A=groupsList().filter(g=>!gacMe().has(g));GL=A.filter(x=>!nq||nzName(x).includes(nq)).slice(0,nq?8:40);const ex=A.some(x=>nzName(x)===nq);const cnt=x=>CU().filter(c=>c.grp===x).length;
    const R=GL.map((x,i)=>sugRow(i,ic(x==='قلک'?'qlk':'users'),esc(x),fmt(cnt(x))+' مشتری','gr'+(x===G.value?' on':''),x===G.value?ic('check'):''));
    if(!nq&&G.value){GL.push('');R.unshift(sugRow(GL.length-1,ic('x'),'بدون گروه','گروه این مشتری برداشته شود','gr0'))}
    if(nq&&!ex){GL.push(clean(q));R.push(sugRow(GL.length-1,ic('plus'),'گروه تازه «'+esc(clean(q))+'»','بعداً با جستجوی همین نام پیدا می‌شود','nw'))}
    return (nq||!A.length)&&!R.length?'':`<div class="c9gl">${R.join('')}</div>`},i=>{G.value=GL[+i]||'';G.blur();cuHero();const r=G.closest('.f6r');if(r&&!RM()&&r.animate)r.animate([{backgroundColor:'color-mix(in srgb,#2152d9 12%,transparent)'},{backgroundColor:'transparent'}],{duration:600,easing:'ease-out'})},{tap:1});
  G.addEventListener('input',cuHero);[N,P].forEach(el=>el.addEventListener('input',cuHero));
  ['cuNo','cuQlk','cuN','cuP','cuM','cuBirth','cuG','cuBI','cuBK','cuAcct','cuBH','cuA'].forEach((id,i,A)=>{const el=$(id);el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const nx=A.slice(i+1).map(x=>$(x)).find(x=>x&&x.offsetParent);if(nx)nx.focus();else el.blur()}})});CU0=cuSnap()}
ACT.cuEdit=d=>{const c=custs.find(x=>String(x.id)===String(d.id));if(!c)return;sheet(cuFormHTML(c));cuBind()};
// v140.4 خواسته صاحب اپ، در خطای حساب تا بسته شدن هشدار، صفحه‌کلید دوباره باز نشود.
function cuFieldError(message,id){
  const field=$(id);
  if(document.activeElement?.closest('.cuf2'))document.activeElement.blur();
  toast(message,true);
  const card=$('wrnp'),v=window.visualViewport;
  if(!card||!WRN)return;
  WRN.focus=field;
  if(!v||card.cuDetach)return;
  // روی آیفون بخش قابل دیدن صفحه ممکن است هنگام جمع شدن صفحه‌کلید جابه‌جا شود.
  const layout=()=>{
    if(!card.isConnected)return;
    const min=v.offsetTop+14;
    card.style.maxHeight='min(72vh,'+Math.max(1,v.height-28)+'px)';
    const max=v.offsetTop+v.height-card.offsetHeight-14;
    card.style.top='clamp('+min+'px,max(72px,calc(env(safe-area-inset-top,0px) + 16vh)),'+max+'px)'
  };
  layout();
  for(const event of ['scroll','resize'])v.addEventListener(event,layout);
  card.cuDetach=()=>{for(const event of ['scroll','resize'])v.removeEventListener(event,layout)}
}
ACT.cuSave=d=>{const birthDate=cuBirthISO($('cuBirth').value);
  if(birthDate===null){return cuFieldError('تاریخ تولد شمسی معتبر و تا امروز وارد کنید، مثل ۱۳۷۵/۰۶/۱۵','cuBirth')}
  const name=clean($('cuN').value),phone=cuPhoneKey($('cuP').value),nidv=toEn($('cuM').value).replace(/\D/g,''),note=clean($('cuA').value||''),grp=clean($('cuG').value||'');
  if(!name){return cuFieldError('نام مشتری را وارد کنید','cuN')}
  // v140.5 خواسته صاحب اپ، پس از رد ورودی مبهم، تلفن خالی یا قبلی ناخواسته ثبت نشود.
  if($('cuP').cuPhoneError)return cuFieldError($('cuP').cuPhoneError,'cuP');
  const noV=+toEn(($('cuNo')||{}).value||'').replace(/\D/g,'')||0;if(phone&&!phoneOk(phone)){return cuFieldError('شماره تماس درست نیست','cuP')}if(nidv&&!nidOk(nidv)){return cuFieldError('کد ملی معتبر نیست','cuM')}
  const bI=dg(($('cuBI')||{}).value||'').slice(0,24),bK=dg(($('cuBK')||{}).value||'').slice(0,16),bH=clean(($('cuBH')||{}).value||'');if(bI&&(bI.length!==24||!ibanOk('IR'+bI))){return cuFieldError('شماره شبا درست نیست','cuBI')}
  // v140.2 خواسته صاحب اپ، تمام خطاها را پیش از ذخیره و حتی برای ورودیِ پیشنهادشده نشان بده.
  const conflicts=[];
  for(const [k,v,input] of [['nid',nidv,'cuM'],['phone',phone,'cuP'],['cno',noV||'','cuNo'],['qlkCode',grp==='قلک'?$('cuQlk').value:'','cuQlk']]){
    const dup=cuIdentityHit(d.id,k,v);
    if(dup){
      const msg=cuIdentityMsg(dup,k);
      if(k!=='phone'||!cuPhoneCheck(v)){$(input+'v').textContent=msg;$(input+'v').className='eh bad'}
      conflicts.push({msg,input})
    }
  }
  if(conflicts.length){
    const {msg,input}=conflicts[0];
    return cuFieldError(conflicts.length===1?msg:fmt(conflicts.length)+' مشخصهٔ تکراری است. موارد قرمز را اصلاح کنید',input)
  }
  if(d.id==='new'){
    const hit=CU().find(x=>cuSeen(x)&&nzName(x.name)===nzName(name));
    if(hit&&warnGate('cu|'+[name,phone,nidv].join('|'),{kind:'warn',t:'این حساب قبلاً باز نشده؟',h:'حساب «<b>'+esc(cuName(hit))+'</b>» با همین نام وجود دارد. اگر شخص دیگری است حساب جدا باز کنید.'},()=>ACT.cuSave(d)))return
  }
  // v133.1 خواسته صاحب اپ، مجوز تکی اجازهٔ انتقال یا ساخت در گروه بسته نمی‌دهد.
  if(gacMe().has(grp||'-')&&!CU().some(c=>String(c.id)===String(d.id)&&gacK(c)===(grp||'-')&&cuSeen(c)))return toast('ساخت حساب در این گروه برای شما بسته است',true);
  {const o=d.id==='new'?null:custs.find(x=>String(x.id)===String(d.id));if((!o||cuAddK(o.grp)!==cuAddK(grp))&&!cuAddOk(grp)){return cuFieldError(o?'عوض کردن نوع حساب به «'+(grp||'مشتری')+'» برای شما باز نیست':cuAddNo(grp),'cuG')}}
  const isShop=grp==='بانک',acct=isShop?shopAccountInput($('cuAcct')):'';
  if(acct===null)return;
  if(grp)addGroup(grp);const now=new Date().toISOString();let c;
  const bk=bI||bK||isShop&&(acct||bH)?{iban:bI?'IR'+bI:'',card:bK,holder:bH||(isShop?'':name),...(acct?{acct}:{}),at:now}:null;
  // v133.3 خواسته صاحب اپ، تغییر و پاک کردن این کد فقط از مشخصات قلک انجام می‌شود.
  const ph={birthDate,av:CUF.av||'',idImgs:CUF.ids.filter(Boolean)};
  if(grp==='قلک')ph.qlkCode=toEn(clean($('cuQlk').value));
  if(d.id==='new'){c={id:nid++,title:cuT,name,phone,nid:nidv,note,grp,...ph,...(bk?{bk}:{}),txs:[],createdAt:now,lastAt:now,by:who()};/* v128.4 خواسته صاحب اپ: شماره خودکار هنگام ثبت، نه هنگام باز کردن فرم */c.cno=noV||cuNoNext();if(noV)c.manualCno=true;custs.push(c);logA('cust','افتتاح حساب مشتری',cuName(c))}
  else{c=custs.find(x=>String(x.id)===String(d.id));if(!c)return;Object.assign(c,{title:cuT,name,phone,nid:nidv,note,grp,...ph,updatedAt:now,updatedBy:who()});if(bk)c.bk=bk;else delete c.bk;if(noV&&noV!==+c.cno){logA('cust','تغییر شماره مشتری',cuName(c)+' | '+toFa(c.cno||'—')+' ← '+toFa(noV));c.cno=noV;delete c.prevDupNo}logA('cust','ویرایش مشخصات مشتری',cuName(c))}
  // v133.2 خواسته صاحب اپ، ثبت موفق، فرم را از مسیر برگشت کنار می‌گذارد و به همان جستجو یا کشو برمی‌گردد.
  const drawer=$('sheet').querySelector('.cuf2')?.cuOrigin?.drawer;
  saveCu();closeSheet();if(d.id==='new'&&cuRet==='peer'){cuRet='';stPeerNew(c);toast('حساب «'+cuName(c)+'» باز شد');return}if(d.id==='new'&&cuRet==='sell'){cuRet='';svPick(c.id,{dk:1});toast('حساب «'+cuName(c)+'» باز شد و روی سند نشست');return}if(d.id==='new'){custId=c.id;PARENT.cust=cur==='banks'?'banks':'custs';go('cust');if(drawer!=null&&cuTop()?.from==='custs')cuTop().drawer=drawer;toast('حساب «'+cuName(c)+'» باز شد')}else{const v=$('view'),y=v.scrollTop;render();v.scrollTop=y;toast('مشخصات ذخیره شد')}};
ACT.cuDel=d=>{const c=custs.find(x=>String(x.id)===String(d.id));if(!c)return;if((c.txs||[]).some(buyLocked))return toast(purchaseMsg,true);{const n=wdRoots().filter(e=>String(e.wd.cu)===String(c.id)).length;if(n){toast('این حساب '+toFa(n)+' واریزی در لیست واریز دارد؛ اول واریزی‌ها را حذف کنید',true);return}}if(!remCan()&&(c.txs||[]).some(t=>!t.del&&t.type==='inv'&&(t.pays||[]).some(p=>p.m==='dep'&&depBkFix(entries.find(z=>String(z.id)===String(p.entId)))))){toast(REMNO,true);return}const b=cuBal(c);askConfirm('حساب «'+cuName(c)+'» حذف شود؟'+(b.R||b.G||Object.keys(b.X).length?' (ته حساب صفر نیست)':''),'حذف',()=>{c.del=true;c.delAt=new Date().toISOString();/* v84.9: واریزی‌هایی که سندهای این حساب پرداخت کرده بودند (m:'dep') آزاد می‌شوند؛ آینه‌ها و کارتخوان روز در بانک‌ها حذف می‌شوند */const DU=(c.txs||[]).filter(t=>!t.del).map(t=>invDepOff(t));posDaySyncAll(1);saveCu();logA('cust','حذف حساب مشتری',cuName(c));if(cur==='cust')go('custs');else render();closeSheet();toast('حساب حذف شد','', 'بازگردانی',()=>{c.del=false;DU.forEach(f=>{try{f()}catch(_){}});posDaySyncAll(1);saveCu();render()})})};
ACT.cuWpFlip=(d,e)=>{const el=e&&e.target.closest('.cbk');if(!el||el._fl)return;const sw=()=>el.classList.toggle('fl');if(RM()||!el.animate){sw();return}el._fl=1;
  el.animate([{transform:'perspective(600px) rotateX(0)'},{transform:'perspective(600px) rotateX(90deg)'}],{duration:150,easing:'cubic-bezier(.5,0,1,.6)'}).onfinish=()=>{sw();el.animate([{transform:'perspective(600px) rotateX(-90deg)'},{transform:'perspective(600px) rotateX(0)'}],{duration:240,easing:'cubic-bezier(.2,.9,.3,1.15)'}).onfinish=()=>{el._fl=0}}};
ACT.cuOpen=d=>{const c=custs.find(x=>String(x.id)===String(d.id));if(c&&!cuSeen(c)){toast('این حساب برای شما باز نیست',true);return}/* v91.9: ترمیم سند خریدی که با جدا شدن «مانده» کوچک شده بود */if(c&&typeof depDocHeal==='function')try{entries.filter(e=>!e.del&&e.wd&&e.splitOf==null&&String(e.wd.cu)===String(c.id)).forEach(e=>depDocHeal(e))}catch(_){}if(cur==='banks'||cur==='custs')PARENT.cust=cur;if(isPy(c)){toast('«'+cuName(c)+'» پرداخت‌کننده تسویه است، حساب مشتری ندارد'+(c.src!=null?'؛ مانده‌اش در صفحه بانک است':''));return}custId=d.id;go('cust')};
let CUP=[];
ACT.cuNewP=d=>{const p=CUP[+d.i];if(!p||!can('debt'))return;if(!cuAddC()){toast(cuAddNo('مشتری'),true);return}cuRet='';sheet(cuFormHTML({name:p.name,phone:p.phone,nid:p.nid}));cuBind()};
/* v122.9 (صاحب اپ، عکس تبلت: «اضافه کردن حساب بالا کنار کادر جستجو خیلی بهتره»): ساختن حساب از کنار جستجو — نام نوشته‌شده همان نام حساب تازه است */
/* v126.3 (صاحب اپ: «دکمه اضافه کردن مشتری وقتی مشتری جدید می‌زنم با انیمیشن داخل کادر سرچ ظاهر شود، نه این‌که همیشه آن‌جا باشد»):
   دکمه داخل خود کادر جستجو است و فقط وقتی نامی تایپ شده (حرف دارد، تاریخ نیست) با فنر بیرون می‌آید (کلاس hadd روی .fsearch، بی ساخت دوباره کادر) */
const cuAddOn=q=>{const t=clean(q||'');return !!t&&/[^\d\s۰-۹٠-٩,،.\-\/+:]/.test(t)&&!cuQDate(t)};
function cuAddBtn(bm){if(!canAct(bm?'bkCuAdd':'cuNewQ'))return '';if(bm?!cuAddOk('بانک'):!cuAddC())return '';return `<button type="button" class="cuadd" data-act="cuAddTop" aria-label="${bm?'ساخت حساب بانک تازه با این نام':'ساخت حساب تازه با این نام'}">${ic('plus')}<span>${bm?'بانک تازه':'حساب تازه'}</span></button>`}
ACT.cuAddTop=()=>{if(cuBkM()){if(!clean(cuQ||'')){const i=$('cuq');if(i)i.focus();toast('نام حساب بانک تازه را در جستجو بنویسید، بعد «بانک تازه» را بزنید');return}ACT.bkCuAdd();return}ACT.cuNewQ()};
ACT.bkCuAdd=()=>{if(!can('debt'))return;const id=bkCuNew(cuQ);if(id==null)return;cuQ='';ACT.cuOpen({id})};
ACT.cuNewQ=d=>{cuRet='';const q=clean(cuQ||'');cuTypeOpen({name:q},q?'cuP':'cuN',d?.drawer)};
/* v75.4 (خواسته صاحب اپ): حساب تازه اول «نوع حساب» (گروه) را می‌پرسد؛ با زدن یکی، پنجره «مشخصات مشتری» با همان گروه باز می‌شود. بی‌گروه‌ها مستقیم فرم */
let CUNT=null;
/* v75.5 (خواسته صاحب اپ: «پاپ‌آپ از همان جستجو باز شود، تازه و قشنگ‌تر»): کارت شناور «نوع حساب» از زیر کادر جستجو با فنر باز می‌شود؛
   گروه‌ها چیپ‌های بزرگ دوستونی (با تعداد) که یکی‌یکی می‌آیند؛ زدن بیرون = بستن. اگر جستجویی در صفحه نبود، پنجره پایین. */
// v133.2 خواسته صاحب اپ، مسیر انتخاب نوع حساب از جستجو، کشو یا سند حفظ شود
function cuTypeOpen(o,fid,drawer){if(!CUTY.some(([g])=>!gacMe().has(g)&&cuAddOk(g))){toast('ساختن حساب تازه برای شما باز نیست؛ از مدیر بخواهید',true);return}const G=groupsList();if(!G.length){sheet(cuFormHTML(o));cuBind();sheetFocus($(fid||'cuN'));return}CUNT={o,fid,drawer};cuTypeClose(1);
  const A=CU(),n=g=>A.filter(c=>cuGOk(g,c)).length,anc=(cur==='sell'?$('svQ'):$('cuq'));const box=anc&&anc.closest('.fsearch');
  const chip=(g,lab,ico,sub,cl)=>`<button type="button" class="cntc${cl?' '+cl:''}" data-act="cuNT" data-g="${esc(g)}"><span class="cnti">${ic(ico)}</span><span class="tx"><b>${lab}</b><small>${sub}</small></span></button>`;
  const h=`<div class="cnth"><span class="cnthi">${ic('plus')}</span><span class="tx"><b>نوع حساب تازه</b><small>${o.name?'«'+esc(o.name)+'»':'گروه را انتخاب کنید'}</small></span><button type="button" class="cntx" data-act="cuTypeX" aria-label="بستن">${ic('x')}</button></div>
  <div class="cntg">${CUTY.filter(([g])=>!gacMe().has(g)&&cuAddOk(g)).map(([g,i])=>chip(g,esc(g),i,n(g)?fmt(n(g))+' حساب':'هنوز حسابی نیست')).join('')}</div>`;
  if(!box){sheet(`<div class="cntsh">${h}</div>`);return}
  const bd=document.createElement('div');bd.className='cntbd';bd.id='cntbd';bd.onclick=()=>ACT.cuTypeX();document.body.appendChild(bd);
  const P=document.createElement('div');P.className='cntp';P.id='cntp';P.setAttribute('role','dialog');P.innerHTML=h;document.body.appendChild(P);
  CUNT.box=box;box.classList.add('cntON');if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  /* v90.9 (گزارش صاحب اپ، اندروید: «نوع حساب تازه» از پایین بریده می‌شد): قد پنجره قبلاً همان لحظه باز شدن (وقتی کیبورد هنوز باز بود و صفحه کوتاه) ثابت می‌شد.
     حالا جا و قد با هر تغییر اندازه صفحه (بسته شدن کیبورد، چرخش) دوباره حساب می‌شود و اگر زیر کادر جستجو جا نباشد پنجره بالاتر می‌آید تا همه گزینه‌ها دیده شوند */
  cntPos();window.addEventListener('resize',cntPos);if(window.visualViewport)visualViewport.addEventListener('resize',cntPos);[120,350,700].forEach(t=>setTimeout(cntPos,t));
  if(!RM()&&P.animate){P.animate([{opacity:0,transform:'translateY(-10px) scale(.94)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.2,1.3,.4,1)'});bd.animate([{opacity:0},{opacity:1}],{duration:250,fill:'both'});
    P.querySelectorAll('.cntc').forEach((c,i)=>c.animate([{opacity:0,transform:'translateY(8px) scale(.94)'},{opacity:1,transform:'none'}],{duration:340,delay:70+i*45,easing:'cubic-bezier(.2,1.2,.4,1)',fill:'backwards'}))}}
function cntPos(){const P=$('cntp'),box=CUNT&&CUNT.box;if(!P||!box||!box.isConnected)return;const vv=window.visualViewport,vh=Math.min(innerHeight,vv&&vv.height?vv.height:innerHeight),r=box.getBoundingClientRect(),W=Math.min(r.width,520);
  P.style.width=W+'px';P.style.left=Math.round(r.left+(r.width-W)/2)+'px';P.style.maxHeight='none';const h=P.scrollHeight,room=vh-14;let top=Math.round(r.bottom+8);if(top+h>room)top=Math.max(12,Math.round(room-h));
  P.style.top=top+'px';P.style.maxHeight=Math.max(160,room-top)+'px'}
function cuTypeClose(now){const P=$('cntp'),B=$('cntbd');window.removeEventListener('resize',cntPos);if(window.visualViewport)visualViewport.removeEventListener('resize',cntPos);document.querySelectorAll('.fsearch.cntON').forEach(x=>x.classList.remove('cntON'));const rm=()=>{if(P)P.remove();if(B)B.remove()};
  if(now||RM()||!P||!P.animate){rm();return}P.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-8px) scale(.96)'}],{duration:170,easing:'ease-in',fill:'forwards'});if(B)B.animate([{opacity:1},{opacity:0}],{duration:170,fill:'forwards'});setTimeout(rm,175)}
ACT.cuTypeX=()=>{
  const z=CUNT;CUNT=null;cuTypeClose(z?.drawer!=null);
  if($('sheet').querySelector('.cntsh'))closeSheet();
  cuDrawerRestore(z?.drawer)
};
ACT.cuNT=d=>{
  const z=CUNT;if(!z)return;CUNT=null;cuTypeClose(1);
  sheet(cuFormHTML({...z.o,grp:d.g||''}));
  $('sheet').querySelector('.cuf2').cuOrigin=z;
  $('sheet').querySelector('.sh-h').insertAdjacentHTML('afterbegin','<button type="button" class="shbk" data-act="close" aria-label="بازگشت به نوع حساب">'+ic('back')+'</button>');
  cuBind();sheetFocus($(z.fid||'cuN'))
};
/* موجودی مغازه به تفکیک نوع طلا: خرید و دریافت اضافه می‌کند، فروش و تحویل کم می‌کند (پولی‌ها موجودی را تغییر نمی‌دهند) */
function goldStock(){const m={};GK.forEach(k=>m[k]=0);for(const c of custs){if(c.del||c.sys)continue;for(const t of (c.txs||[])){if(t.del)continue;
    if(t.type==='inv'){for(const it of t.items||[]){const k=it.cat||'نو';m[k]=(m[k]||0)-(+it.w||0)}for(const p of t.pays||[])if(p.m==='gold'){const k=p.cat||'کارکرده';m[k]=(m[k]||0)+(+p.w||0)}
      for(const x of t.xr||[]){if(x.a!=='gold'||x.pul)continue;const k=x.cat||'متفرقه',s=x.t==='buy'||x.t==='in'?1:-1;m[k]=(m[k]||0)+s*(+x.w||0)}continue}
    if(!t.kind)continue;const w=+t.weight||0;if(t.type==='buy')m[t.kind]=(m[t.kind]||0)+w;else if(t.type==='sell')m[t.kind]=(m[t.kind]||0)-w}}
  Object.keys(m).forEach(k=>m[k]=Math.round(m[k]*1000)/1000);return m}
/* موجودی سکه و ارز مغازه (از سندها) */
function assetStock(){const m={};for(const c of custs){if(c.del||c.sys)continue;for(const t of c.txs||[]){if(t.del||t.type!=='inv')continue;for(const x of t.xr||[]){if(x.a==='gold'||x.pul)continue;m[x.a]=(m[x.a]||0)+(x.t==='buy'||x.t==='in'?1:-1)*(+x.q||0)}}}
  Object.keys(m).forEach(k=>{m[k]=Math.round(m[k]*100)/100;if(!m[k])delete m[k]});return m}
/* v61.12: سود پیش‌فرض ثابت: آبشده ۰٫۵٪، بقیه ۷٪ (در هر ردیف قابل تغییر؛ تغییر یک ردیف پیش‌فرض بقیه را عوض نمی‌کند) */
const PROFIT_DEF=()=>7,PROFIT_AB=0.5;
/* v69.2 (خواسته صاحب اپ): «.۷» یعنی ۰٫۷ — صفر پیش از ممیز خودکار */
const decIn=v=>toEn(String(v||'')).replace(/[٫،,\/]/g,'.').replace(/[^0-9.]/g,'').replace(/(\..*)\./g,'$1').replace(/^\./,'0.');
ACT.txOpen=d=>{const c=curCu(),t=c&&(c.txs||[]).find(x=>String(x.id)===String(d.id));if(!t)return;if(t.type==='inv'||TXDOC.includes(t.type)){invOpen(c.id,t.id);return}if(t.type==='xf'||t.type==='cv'){xfShow(c,t);return}const T=TXT[t.type]||{t:t.type},e=txEff(t);
  const kv=(l,v)=>v?`<div class="kv"><small>${l}</small><b>${v}</b><span class="kvx"></span></div>`:'';
  sheet(`<div class="sh-h"><div><b>${T.t}</b><small class="shsub">${esc(cuName(c))}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="kvs" style="border:0;padding:0">${kv('اثر بر حساب',e.r!=null?`<span class="${e.r>0?'b':'r'}c">${e.r>0?'+':'−'} ${fmt(Math.abs(e.r))} تومان (${e.r>0?'بدهی ما':'طلب ما'})</span>`:`<span class="${e.g>0?'b':'r'}c">${e.g>0?'+':'−'} ${wFmt(Math.abs(e.g))} گرم (${e.g>0?'بدهی طلایی ما':'طلب طلایی ما'})</span>`)}${kv('نوع طلا',esc(t.kind||''))}${kv('وزن',t.weight?wFmt(t.weight)+' گرم':'')}${kv('عیار',esc(t.ayar||''))}${kv('نرخ هر گرم',t.ppg?fmt(t.ppg)+' تومان':'')}${t.type==='sell'&&t.goldVal?kv('بهای طلا',fmt(t.goldVal)+' تومان')+kv('اجرت',fmt(t.aj||0)+' تومان'+(t.ajU==='p'?' ('+toFa(t.ajIn)+'٪)':''))+kv('سود',fmt(t.profit||0)+' تومان ('+toFa(t.pp)+'٪)')+(t.tax?kv('مالیات',fmt(t.tax)+' تومان'):''):''}${kv('مبلغ',t.amount?fmt(t.amount)+' تومان':'')}${kv('تاریخ',esc(dates(t.date).wd+' '+dates(t.date).fa))}${kv('توضیح',esc(t.note||''))}${kv('ثبت‌کننده',esc(t.by||''))}</div>
  ${!buyLocked(t)&&(can('del')||isAdmin())?`<button class="edel" data-act="txDel" data-id="${t.id}">${ic('trash')} حذف این تراکنش</button>`:''}`)};
ACT.txDel=d=>{const c=curCu(),t=c&&(c.txs||[]).find(x=>String(x.id)===String(d.id));if(!t)return;if(buyLocked(t))return toast(purchaseMsg,true);if(t.bd&&!t.del){bdGoTx(t,'حذف');return}if(t.lk&&!t.bl&&!t.pd&&!t.del&&lkDelBoth(t,c))return;if((t.lk||t.bl||t.pd)&&!t.del){lkGoTx(t,'حذف');return}{const g=docDelLock(c,t);if(g){toast(g,true);return}}const WDI=docWdL(c,t).map(e=>e.id);closeSheet();if(WDI.length)trashIds(WDI,'حذف سند '+toFa(t.no));t.del=true;t.delAt=new Date().toISOString();t.delBy=who();const L=txLinked(c,t);L.forEach(x=>{x.t.del=true;x.t.delAt=t.delAt;x.t.delBy=who()});const DU=invDepOff(t);posDaySyncAll(1);saveCu();/* v110.1: بدهی کمتر شد → واریزی در راه بیشتر از بدهی نمی‌ماند (فقط کم شدن؛ بانک اضافه نمی‌پردازد) */{let wm='';try{wm=wdFit(c,null,0,0,{auto:1})}catch(_){}if(wm)setTimeout(()=>toast(wm),1200)}logA('cust','حذف تراکنش',cuName(c)+' | '+(t.type==='inv'?'سند '+toFa(t.no):(TXT[t.type]||{}).t||t.type));const v=$('view'),y=v.scrollTop;render();v.scrollTop=y;
  toast('حذف شد'+(L.length?' (همراه '+toFa(L.length)+' ردیف مرتبط در حساب‌های دیگر)':'')+(WDI.length?' · '+toFa(WDI.length)+' واریزی از لیست واریز حذف شد':''),'', 'بازگردانی',()=>{t.del=false;L.forEach(x=>x.t.del=false);DU();if(WDI.length)restoreIds(WDI);posDaySyncAll(1);saveCu();const v2=$('view'),y2=v2.scrollTop;render();v2.scrollTop=y2})};

/* v124.0: هر گزینه «ورود حساب» با دسترسی خودش (قبلاً همه پشت «ثبت واریزی جدید» بود) */
const ENTP={doc:()=>can('doc'),bc:()=>can('goods')||can('doc'),sc:()=>can('doc'),buy:()=>can('add'),bulk:()=>can('add'),stk:()=>true};
const entOk=()=>Object.keys(ENTP).some(k=>k!=='stk'&&ENTP[k]());
/* v127.2 (صاحب اپ: «این‌ها باید آیکون کوچک باشد، نه این‌قدر بزرگ؛ از سایت‌ها و جاهای دیگر ایده بگیر»):
   «ورود حساب» = شبکه کارهای سریع مثل اپ‌های بانکی (آیکون گرد کوچک + نام کوتاه زیرش)، بدون توضیح بلند:
   ردیف «سند تازه» = چهار کار سند (یک لمس، سند تازه با همان کار باز)، ردیف «ابزارها» = اتیکت، با عکس، خرید دستی، چسباندن، موجودی */
/* کاشی آیکون = EQT در 01-core */
ACT.entryMenu=()=>{if(!entOk()){toast('برای حساب شما ثبتی باز نیست؛ از مدیر بخواهید',true);return}
  const J=ENTP.doc()?['sell','buy','out','in'].map(k=>DK.find(z=>z[0]===k)).map(([k,t,i])=>EQT('docDk',i,t,dkRed(k)?'r':'b',` data-d="${k}"`)):[];
  const T=[ENTP.bc()?EQT('bcGo','bcd','اتیکت','g'):'',ENTP.sc()?EQT('scOpen','cam','با عکس','a'):'',ENTP.buy()?EQT('buyNew','plus','خرید دستی','b'):'',ENTP.bulk()?EQT('go','paste','چسباندن','e',' data-n="bulk"'):'',ENTP.stk()?EQT('stkGo','list','موجودی','v'):''].filter(Boolean);
  const S=(h,L)=>L.length?`<div class="eqs"><span class="eqh">${h}</span><div class="eqg" style="--n:${Math.min(5,Math.max(4,L.length))}">${L.join('')}</div></div>`:'';
  sheet(`<div class="sh-h"><div><b>ورود حساب</b><small class="shsub">یک کار را بزنید</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div><div class="eqw">${S('سند تازه',J)}${S('ابزارها',T)}</div>`)};
/* v127.4 قانون صاحب اپ (کارها = آیکون کوچک): صفحه حساب مشتری یک ردیف آیکون دارد — فروش، خرید، دریافت، پرداخت (هزینه/ذوب: ورود، خروج)
   یک لمس = سند تازه همین مشتری با همان کار باز؛ «تماس» وقتی شماره دارد. حساب بانکی ردیف خودش را دارد (اصلاح موجودی، کارتخوان) */
function cuQkH(c){if(!c||c.sys||c.grp==='بانک'||!can('doc'))return '';const io=IOG.includes(c.grp),J=io?[['in','ورود','dIn'],['out','خروج','dOut']]:['sell','buy','in','out'].map(k=>{const z=DK.find(y=>y[0]===k);return z?[k,z[1],z[2]]:null}).filter(Boolean);
  const T=J.map(([k,t,i])=>EQT('cuDk',i,t,dkRed(k)?'r':'b',` data-d="${k}" data-cu="${c.id}"`));if(c.phone)T.push(EQT('cuCall','tel','تماس','e',` data-p="${esc(String(c.phone))}"`));
  return `<div class="cuqk">${EQG(T,'cuq')}</div>`}
ACT.cuDk=d=>{const k=d.d||'',c=custs.find(z=>String(z.id)===String(d.cu));if(!c)return;ACT.svNew({cu:c.id,...(k==='buy'?{dk:'buy'}:{})});if(!k)return;setTimeout(()=>{if(cur==='sell'&&sv&&!sv.qa.d&&typeof ACT.dkD==='function')ACT.dkD({d:k})},120)};
ACT.cuCall=d=>{const n=toEn(String(d.p||'')).replace(/[^\d+]/g,'');if(n)location.href='tel:'+n};
ACT.docDk=d=>{closeSheet();const k=d.d||'';ACT.svNew({fresh:1,...(k==='buy'?{dk:'buy'}:{})});if(!k)return;setTimeout(()=>{if(cur==='sell'&&sv&&!sv.qa.d&&typeof ACT.dkD==='function')ACT.dkD({d:k})},120)};
let bz={step:1,d:{},msg:''};
const ppgOf=(amt,w)=>{w=parseFloat(toEn(String(w||'')))||0;return w>0&&amt>0?Math.round(amt/w):0};
const nidOk=c=>{if(!/^\d{10}$/.test(c)||/^(\d)\1{9}$/.test(c))return false;let s=0;for(let i=0;i<9;i++)s+=+c[i]*(10-i);const r=s%11;return r<2?+c[9]===r:+c[9]===11-r};
const phoneOk=v=>/^09\d{9}$/.test(v)&&!!phoneOp(v);
/* اپراتور از روی پیش‌شماره (بدون اینترنت) */
function phoneOp(v){v=String(v||'');if(!/^09\d{9}$/.test(v))return '';const p=v.slice(0,4),p5=v.slice(0,5);
  if(/^09(1\d|90|91|92|93|94|95|96)$/.test(p))return 'همراه اول';if(/^09(01|02|03|04|05|30|33|35|36|37|38|39|41)$/.test(p))return 'ایرانسل';if(/^09(20|21|22|23)$/.test(p))return 'رایتل';if(p==='0998'||p==='0999')return p5==='09999'||p5==='09998'?'شاتل موبایل':'اپراتور مجازی';if(p==='0934')return 'تالیا / همراه اول';return ''}
const phoneMsg=v=>{v=toEn(v||'').replace(/\D/g,'');if(!v||v.length<11)return ['',''];if(!/^09/.test(v))return ['شماره تماس باید با ۰۹ شروع شود','bad'];const o=phoneOp(v);return o?['شماره معتبر است · '+o,'ok']:['پیش‌شماره این شماره برای هیچ اپراتوری نیست','bad']};
const BZK={'طلا':{u:'گرم',q:'وزن',dec:1,t:['آبشده','نو','مستعمل','ساخته'],tl:'نوع طلا'},'سکه':{u:'عدد',q:'تعداد',t:['تمام امامی','تمام بهار','نیم','ربع','گرمی'],tl:'نوع سکه',rl:'نرخ لحظه هر عدد'},'دلار':{u:'دلار',q:'مقدار'},'یورو':{u:'یورو',q:'مقدار'},'سایر':{u:'',q:''}};
function bzItems(){const d=bz.d;if(!d.items||!d.items.length)d.items=[{k:'طلا',q:d.weight||'',r:0,amt:num(d.amount||0)}];if(d.items.every(x=>+x.amt))d.items.push(bz1Blank())}
/* v70.9 (خواسته صاحب اپ): بعد از «ثبت قلم» یک قلم تازه و خالی (همان نوع قلم قبلی) باز است؛ دکمه «افزودن قلم دیگر» پایین برداشته شد */
const bz1Blank=()=>{const L=(bz.d.items||[]).filter(x=>+x.amt),p=L[L.length-1];return {k:p?p.k:'طلا',t:p&&p.t||'',q:'',r:0,amt:0}};
/* v64.2 (خواسته صاحب اپ): انتخاب نوع قلم (طلا و نوعش، سکه و نوعش، دلار، یورو، سایر) در یک پنل با جستجو؛
   در کارت قلم فقط یک دکمه با انتخاب فعلی می‌ماند */
const BZI={'طلا':'ring','سکه':'coin','دلار':'usd','یورو':'cash','سایر':'tag'};
const bzKLab=x=>x.k+(x.t?' · '+x.t:x.k==='سایر'&&x.n?' · '+x.n:'');
const bzGoldAmt=()=>(bz.d.items||[]).filter(x=>x.k==='طلا').reduce((s,x)=>s+(+x.amt||0),0)||(!(bz.d.items||[]).length?num(bz.d.amount||0):0);
/* ============ v69.12 (خواسته صاحب اپ): «خرید دستی» مرحله ۲ مثل سند — یک کادر، «بعدی» به خانه بعد می‌رود، نرخ را اعلام می‌کند ============
   هر قلم: طلا = وزن ← نرخ (مظنه یا هر گرم ۱۸، خودکار تشخیص؛ نرخ بازار با یک لمس) ← مبلغ (خودکار وزن × نرخ، قابل تغییر)؛
   سکه/ارز = تعداد ← نرخ هر عدد ← مبلغ؛ سایر = شرح ← مبلغ. قلم‌های تمام‌شده یک ردیف بالای کادر (زدن = ویرایش). */
const bz1F=x=>{const K=BZK[x.k]||BZK['سایر'];if(x.k==='سایر')return [{f:'n',lab:'شرح',t:'text'},{f:'amt',lab:'مبلغ',u:'تومان',t:'num'}];
  return [{f:'q',lab:K.q,u:K.u,t:'dec'},{f:'r',lab:x.k==='طلا'?'نرخ':(K.rl||'نرخ هر '+(K.u||'واحد')),u:'تومان',t:'rate'},{f:'amt',lab:'مبلغ',u:'تومان',t:'num'}]};
const bz1Ref=()=>glOk()?+GL.g18:(+ls.get('m_rate',0)||0);
const bz1Fmt=(x,F)=>{const v=x[F.f];if(F.t==='text')return esc(v||'');if(F.t==='dec')return +v?toFa(String(v))+' '+(F.u||''):'';if(F.t==='rate'&&x.k==='طلا'&&+x.r)return x.rk==='mz'?'مظنه '+fmt(x.rv||mzOf(x.r)):fmt(x.r);return +v?fmt(+v):''};
function bz1Cur(){const d=bz.d,L=d.items;if(bz.ii==null||bz.ii>=L.length)bz.ii=Math.max(0,L.findIndex(x=>!+x.amt));if(bz.ii<0)bz.ii=0;const x=L[bz.ii],F=bz1F(x);if(bz.fs==null||bz.fs>=F.length)bz.fs=0;return {x,F,f:F[bz.fs]}}
function bz1HTML(){const d=bz.d,{x,F,f}=bz1Cur(),last=bz.fs===F.length-1,v=x[f.f];
  const done=d.items.map((y,i)=>i===bz.ii||!+y.amt?'':`<button type="button" class="bz1d" data-act="bz1Ed" data-i="${i}"><span class="bzpki">${ic(BZI[y.k]||'tag')}</span><span class="tx"><b>${esc(bzKLab(y))}</b><small>${[+y.q?toFa(String(y.q))+' '+((BZK[y.k]||{}).u||''):'',+y.r?'هر گرم '.replace('گرم',(BZK[y.k]||{}).u||'گرم')+fmt(y.r):''].filter(Boolean).join(' · ')}</small>${(V=>V?`<em class="bz1dv ${V.c}">${V.t}</em>`:'')(bz1Vd(y))}</span><b class="am">${fmt(y.amt)}<i>تومان</i></b>${d.items.length>1?`<span class="bz1x" data-act="bzItDel" data-i="${i}" role="button" aria-label="حذف">×</span>`:''}</button>`).join('');
  const strip=F.map((g,k)=>`<button type="button" class="stp${k===bz.fs?' on':''}${bz1Fmt(x,g)&&k!==bz.fs?' dn':''}" data-act="bz1Go" data-k="${k}"><small>${g.lab}${g.u&&g.t!=='rate'?' <i>('+g.u+')</i>':''}</small><b>${bz1Fmt(x,g)||(k===bz.fs?'…':'—')}</b></button>`).join('');
  const val=esc(bz1Val(x,f)),ph=bz1Ph(x,f);
  return `<div class="bz1">${done}<div class="bz1c stw"><div class="bzit-h"><button type="button" class="bzpk" data-act="bzPick" data-i="${bz.ii}" aria-label="انتخاب نوع قلم"><span class="bzpki">${ic(BZI[x.k]||'tag')}</span><span class="bzpkt"><small>${d.items.length>1?'قلم '+toFa(bz.ii+1):'نوع قلم'}</small><b>${esc(bzKLab(x))}</b></span><span class="bzpkc">تغییر ${ic('chev')}</span></button></div>
    <div class="stps">${strip}</div>
    <div class="fsearch sm st3"><input id="bz1I" class="stin${f.t==='text'?'':' ltr'}"${f.t==='text'?'':' inputmode="decimal"'} value="${val}" placeholder="${ph}" autocomplete="off" enterkeyhint="${last?'done':'next'}"><button type="button" class="stnx${last?' go':''}" data-act="bz1Next">${bz1Btn(last)}</button></div>
    <div class="bz1lv" id="bz1Lv">${bz1Live()}</div></div></div>`}
const bz1Val=(x,f)=>{const v=x[f.f];return f.t==='text'||f.t==='dec'?String(v||''):f.t==='rate'?(x.k==='طلا'&&+x.rv?Number(x.rv).toLocaleString('en-US'):+v?Number(v).toLocaleString('en-US'):''):(+v?Number(v).toLocaleString('en-US'):'')};
const bz1Ph=(x,f)=>f.t==='rate'&&x.k==='طلا'?'مظنه یا هر گرم ۱۸ (تومان)':f.lab+(f.u?' ('+f.u+')':'');
const bz1Btn=last=>last?ic('check')+'<span>ثبت قلم</span>':'<span>بعدی</span>'+ic('back').replace('class="i"','class="i flip"');
/* v70.3 (خواسته صاحب اپ): نرخ خرید هر گرم در برابر قیمت روز بازار (GL، هر گرم ۱۸ خام):
   بالاتر از قیمت خام = قرمز «بالا می‌خرید»؛ بین نرخ خرید بازار (۷۳۵) و قیمت خام = سبز «قیمت خرید درست است»؛
   خیلی پایین‌تر از نرخ خرید (بیش از ۲٪) = زرد تا وزن و مبلغ دوباره دیده شود. نرخ = مبلغ ÷ وزن (همان چیزی که واقعاً پرداخت می‌شود). */
const bz1Pg=x=>{const q=parseFloat(x&&x.q)||0;return x&&x.k==='طلا'&&q&&+x.amt?Math.round(+x.amt/q):0};
function bz1Vd(x){const pg=bz1Pg(x);if(!pg||!glOk())return null;const M=+GL.g18,B=glAy(735),d=(pg-M)/M*100,lo=(B-pg)/B*100;
  if(pg>M)return {c:'hi',t:'بالا می‌خرید',s:(Math.abs(d)<0.05?'کمی':toFa(Math.abs(d).toFixed(1))+'٪')+' بالاتر از خام '+fmt(M)};
  if(lo<=2)return {c:'ok',t:'قیمت خرید درست است',s:'خرید بازار '+fmt(B)+' · خام '+fmt(M)};
  return {c:'lo',t:'خیلی پایین‌تر از نرخ خرید',s:toFa(lo.toFixed(1))+'٪ زیر خرید بازار '+fmt(B)+' · وزن و مبلغ را چک کنید'}}
function bz1Live(){const {x,f}=bz1Cur(),out=[];
  if(f.t==='rate'&&x.k==='طلا'){const r=bz1Ref();if(glOk())out.push(`<div class="bz1mk"><small>نرخ بازار${glOld()?' · '+esc(glTime()):''}</small><button type="button" data-act="bz1Mk" data-v="${+GL.g18}">هر گرم ۱۸ · <b>${fmt(+GL.g18)}</b></button><button type="button" data-act="bz1Mk" data-v="${+GL.mz}">مظنه · <b>${fmt(+GL.mz)}</b></button></div>`);
    if(+x.r)out.push(`<div class="bz1rt">${x.rk==='mz'?'مظنه '+fmt(x.rv)+' = هر گرم ۱۸ <b>'+fmt(x.r)+'</b>':'هر گرم ۱۸ '+fmt(x.r)+' = مظنه <b>'+fmt(mzOf(x.r))+'</b>'}${r&&Math.abs(x.r-r)/r>0.15?' <em>با نرخ بازار خیلی فرق دارد</em>':''}</div>`)}
  const q=parseFloat(x.q)||0,a=+x.amt||Math.round(q*(+x.r||0)),V=bz1Vd(x),pg=bz1Pg(x);
  if(a)out.push(`<div class="stam c bz1am${V?' v'+V.c:''}"><small>مبلغ این قلم${x.amM?'':' · خودکار'}</small><div class="fz"><b>${fmt(a)}</b><i>تومان</i></div>${q&&+x.r&&x.k==='طلا'?`<em>${toFa(String(q))} گرم × ${fmt(pg||x.r)}${x.rD?' <i>(نرخ از مبلغ)</i>':''}</em>`:''}${V?`<div class="bz1vd"><b>${V.c==='ok'?ic('check'):`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${V.c==='hi'?'M12 19V5M6 11l6-6 6 6':'M12 5v14M6 13l6 6 6-6'}"/></svg>`}<span>${V.t}</span></b><small>${V.s}</small></div>`:''}</div>`);
  const tot=num(bz.d.amount||0);if(tot&&bz.d.items.filter(z=>+z.amt).length>1)out.push(`<div class="bztot"><span>جمع کل</span><b>${fmt(tot)} <i>تومان</i></b></div>`);
  return out.join('')}
/* v70.3 (خواسته صاحب اپ): هر کدام آخر زده شود همان معتبر است — مبلغ دستی = نرخ هر گرم/هر واحد خودکار از مبلغ ÷ وزن (x.rD)؛
   نرخ دستی = مبلغ دوباره از وزن × نرخ. فقط تغییر واقعی حساب می‌شود (رفتن از روی خانه با «بعدی» چیزی را عوض نمی‌کند). */
const bz1Der=x=>{const q=parseFloat(x.q)||0;if(x.k!=='سایر'&&x.amM&&q&&+x.amt){x.r=Math.round(x.amt/q);x.rk='g';x.rv=x.r;x.rD=1}};
function bz1Read(){const I=$('bz1I');if(!I||!bz.d.items)return;const {x,f}=bz1Cur(),t=I.value;
  if(f.t==='text')x.n=t;else if(f.t==='dec'){const v=decIn(t);if(v!==String(x.q||'')){x.q=v;if(x.amM)bz1Der(x);else x.amt=Math.round((parseFloat(v)||0)*(+x.r||0))}}
  else if(f.t==='rate'){const v=num(t),was=x.k==='طلا'?(+x.rv||+x.r||0):(+x.r||0);if(v!==was){if(x.k==='طلا'){const k=v?rtDetect(v,bz1Ref()):'g';x.rk=k;x.rv=v;x.r=k==='mz'?rOfMz(v):v}else x.r=v;x.rD=0;x.amM=false;x.amt=Math.round((parseFloat(x.q)||0)*(+x.r||0))}}
  else{const v=num(t);if(v!==(+x.amt||0)){x.amt=v;if(!v){x.amM=false;if(x.rD){x.r=0;x.rv=0;x.rk='';x.rD=0}}else{const au=x.rD?0:Math.round((parseFloat(x.q)||0)*(+x.r||0));x.amM=v!==au;if(x.amM)bz1Der(x)}}}}
/* جمع‌ها همان فیلدهای قبلی (d.amount، d.weight) تا مرحله ۳ و ثبت دست نخورند */
function bz1Sum(){const d=bz.d,I=d.items||[];d.amount=String(I.reduce((a,x)=>a+(+x.amt||0),0)||'');const w=I.filter(x=>x.k==='طلا').reduce((a,x)=>a+(parseFloat(x.q)||0),0);d.weight=w?String(Math.round(w*1000)/1000):''}
function bz1Paint(){const L=$('bz1Lv');if(L){const o=L._v||'';L.innerHTML=bz1Live();const V=L.querySelector('.bz1vd'),n=V?(V.parentNode.className.match(/\bv(hi|ok|lo)\b/)||[])[1]||'':'';L._v=n;
    /* رنگ اعلام نرخ که عوض شد (یا تازه آمد) یک بار بالا می‌آید؛ با هر رقم تکرار نمی‌شود */
    if(V&&n!==o&&!RM()&&V.animate)V.animate([{opacity:0,transform:'translateY(6px) scale(.98)'},{opacity:1,transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'})}const {x,F}=bz1Cur();document.querySelectorAll('.bz1c .stp').forEach((el,k)=>{const b=el.querySelector('b'),v=bz1Fmt(x,F[k]);if(b)b.innerHTML=v||(k===bz.fs?'…':'—');el.classList.toggle('dn',!!v&&k!==bz.fs);el.classList.toggle('on',k===bz.fs)});
  const T=$('bzStl');if(T){const h=bzStlHTML();if(T._h!==h){T.innerHTML=h;T._h=h}}}
/* v70.3 (خواسته صاحب اپ: «با بعدی می‌پرد»): رفتن بین خانه‌های همان قلم، کادر را از نو نمی‌سازد؛ همان input می‌ماند
   (فوکوس و کیبورد آیفون/اندروید بسته و باز نمی‌شود و صفحه اسکرول نمی‌خورد)، فقط مقدار، راهنما و دکمه عوض می‌شود */
function bz1Step(){const {x,F,f}=bz1Cur(),I=$('bz1I'),B=document.querySelector('.bz1c .stnx'),S=document.querySelectorAll('.bz1c .stp');
  if(!I||!B||S.length!==F.length){bz1Re(true);return}
  const last=bz.fs===F.length-1,tx=f.t==='text',was=I.getAttribute('inputmode')!=='decimal';
  I.value=bz1Val(x,f);I.placeholder=bz1Ph(x,f);I.setAttribute('enterkeyhint',last?'done':'next');I.classList.toggle('ltr',!tx);if(tx)I.removeAttribute('inputmode');else I.setAttribute('inputmode','decimal');
  B.className='stnx'+(last?' go':'');B.innerHTML=bz1Btn(last);bz1Paint();bz1Bind(false);
  const on=document.activeElement===I;if(on&&was!==tx){I.blur();try{I.focus({preventScroll:true})}catch(_){}}else if(!on)try{I.focus({preventScroll:true})}catch(_){}
  try{I.setSelectionRange(0,I.value.length)}catch(_){}
  if(!RM()&&I.animate)I.animate([{opacity:.35,transform:'translateX(-8px)'},{opacity:1,transform:'none'}],{duration:200,easing:'cubic-bezier(.2,.8,.2,1)'})}
function bz1Re(focus){const B=$('bzIt');if(!B)return;B.innerHTML=bz1HTML();bz1Bind(focus)}
function bz1Bind(focus){const I=$('bz1I');if(!I)return;const {f}=bz1Cur();
  I.oninput=()=>{if(f.t==='dec')I.value=decIn(I.value);else if(f.t!=='text'){const v=num(I.value);I.value=v?v.toLocaleString('en-US'):''}bz1Read();bz1Sum();bz1Paint()};
  I.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ACT.bz1Next()}};I.onfocus=()=>setTimeout(()=>{try{I.setSelectionRange(0,I.value.length)}catch(_){}},0);
  document.querySelectorAll('.bz1c .stnx,.bz1c .stp,.bz1mk button').forEach(b=>{b.onpointerdown=e=>{if(document.activeElement===I)e.preventDefault()}});
  if(focus!==false&&cur==='buy')setTimeout(()=>{if(I.isConnected&&$('ov').classList.contains('hide'))try{I.focus({preventScroll:true})}catch(_){}},focus?0:380)}
ACT.bz1Go=d=>{bz1Read();bz1Sum();bz.fs=+d.k;bz1Step()};
ACT.bz1Mk=d=>{const I=$('bz1I');if(!I)return;I.value=(+d.v).toLocaleString('en-US');bz1Read();bz1Sum();bz1Paint();try{I.focus({preventScroll:true})}catch(_){}};
ACT.bz1Ed=d=>{bz1Read();bz1Sum();bz.ii=+d.i;bz.fs=0;bz1Re(true)};
ACT.bz1Next=()=>{bz1Read();bz1Sum();const {x,F,f}=bz1Cur();
  if(f.t!=='text'&&f.f!=='r'&&!(+x[f.f]||parseFloat(x[f.f]))){toast(f.lab+' را بزنید',true);return}if(f.t==='text'&&!clean(x.n||'')){toast('شرح را بنویسید',true);return}
  if(bz.fs<F.length-1){bz.fs++;bz1Step();return}
  if(!(+x.amt)){toast('مبلغ را بزنید',true);return}
  /* قلم ثبت شد: ردیف خلاصه بالای کادر می‌شود و کادر برای قلم بعدی خالی باز می‌شود (اگر قلم ناتمامی هست، همان) */
  const i0=bz.ii;let nx=bz.d.items.findIndex((y,i)=>i!==i0&&!+y.amt);if(nx<0){bz.d.items.push(bz1Blank());nx=bz.d.items.length-1}
  bz.ii=nx;bz.fs=0;bz1Sum();bz1Re(true);
  const r=document.querySelector(`.bz1d[data-i="${i0}"]`),c=document.querySelector('.bz1c');
  if(!RM()){if(r&&r.animate)r.animate([{opacity:0,transform:'translateY(14px) scale(.97)'},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)'});if(c&&c.animate)c.animate([{opacity:.4,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})}
  toast('قلم ثبت شد ✓ · قلم بعدی را بزنید یا «ادامه»')};
ACT.bzItDel=d=>{bz1Read();const i=+d.i;bz.d.items.splice(i,1);if(i<(bz.ii||0))bz.ii--;else if(i===bz.ii)bz.ii=null;if(!bz.d.items.some(x=>!+x.amt))bz.d.items.push(bz1Blank());if(bz.ii!=null)bz.ii=Math.min(bz.ii,bz.d.items.length-1);bz.fs=0;bz1Sum();bz1Re(false)};
const bzPkOpts=()=>Object.keys(BZK).flatMap(k=>BZK[k].t?BZK[k].t.map(t=>({k,t})):[{k,t:''}]);
function bzPkList(i,q0){const x=bz.d.items[i]||{},q=nzName(toEn(q0||'')),O=bzPkOpts().filter(o=>!q||nzName(o.k+' '+o.t).includes(q));let h='',g='';
  O.forEach(o=>{if(o.k!==g){g=o.k;h+=`<div class="bzpkg">${esc(o.k)}${BZK[o.k].tl?' <i>· '+esc(BZK[o.k].tl)+'</i>':''}</div>`}const on=x.k===o.k&&(x.t||'')===o.t;
    h+=`<button type="button" class="bzsr bzpko${on?' on':''}" data-act="bzPkSel" data-i="${i}" data-k="${esc(o.k)}" data-t="${esc(o.t)}"><span class="av">${ic(BZI[o.k]||'tag')}</span><span class="tx"><b>${esc(o.t||o.k)}</b><small>${o.t?esc(o.k):o.k==='سایر'?'با شرح دلخواه':'به '+esc(BZK[o.k].u)}</small></span>${on?`<span class="cbv">${ic('check')}</span>`:''}</button>`});
  if(q&&!O.some(o=>nzName(o.t||o.k)===q))h+=`<button type="button" class="bzsr bzpko nw" data-act="bzPkSel" data-i="${i}" data-k="سایر" data-t="" data-n="${esc(clean(q0))}"><span class="av">${ic('plus')}</span><span class="tx"><b>«${esc(clean(q0))}»</b><small>به‌عنوان سایر، با همین شرح</small></span></button>`;
  return h||'<div class="eh">موردی پیدا نشد</div>'}
ACT.bzPick=d=>{bz1Read();bz1Sum();const i=+d.i;sheet(`<div class="sh-h"><div><b>نوع قلم</b><small class="shsub">طلا، سکه، ارز یا سایر — جستجو کنید یا انتخاب کنید</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="fsearch bzpkq">${ic('search')}<input id="bzPkQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="جستجو: آبشده، ربع، دلار…"></div><div class="bzpkl" id="bzPkL">${bzPkList(i,'')}</div>`);
  const Q=$('bzPkQ'),Lh=$('bzPkL');if(Q){Q.oninput=()=>{Lh.innerHTML=bzPkList(i,Q.value)};Q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const b=Lh.querySelector('.bzpko');if(b)b.click()}}}};
ACT.bzPkSel=d=>{const x=bz.d.items[+d.i];if(!x)return;if(x.k!==d.k){x.q='';x.r=0;x.rk='';x.rv=0;if(!x.amM)x.amt=0}x.k=d.k;x.t=d.t||'';if(d.k==='سایر'){if(d.n)x.n=d.n}else delete x.n;bz.ii=+d.i;bz.fs=0;closeSheet();bz1Sum();bz1Re(true)};
ACT.buyNew=()=>{closeSheet();bz={step:1,d:{pay:payDef()},msg:''};go('buy')};
function bzRead(){if(cur!=='buy')return;const g=id=>{const el=$(id);return el?el.value:undefined},d=bz.d;
  if(bz.step===1){d.name=g('bzN');d.phone=g('bzP');d.nid=g('bzM');d.code=g('bzC');bzClearPick(d,d.name)}
  if(bz.step===2){bz1Read();bz1Sum()}
  if(bz.step===3){d.iban=g('bzI');d.card=g('bzK');d.holder=g('bzH')}
  Object.keys(d).forEach(k=>{if(d[k]===undefined)delete d[k]})}
/* v63.7 (خواسته صاحب اپ): نام صاحب حساب — با لمس کادر کل نام انتخاب می‌شود (تایپ = جایگزینی) و دکمه «تایید» داخل کادر:
   اگر صاحب حساب همان نام پیشنهادی است، با یک لمس تایید و کیبورد بسته می‌شود */
ACT.hOk=d=>{const el=$(d.f);if(!el)return;el.value=clean(el.value);if(d.f==='bzH'&&typeof bz!=='undefined'&&bz&&bz.d)bz.d.holder=el.value;el.blur();const h=$(d.f+'v');if(h){h.textContent=el.value?'صاحب حساب تایید شد ✓':'';h.className='eh'+(el.value?' ok':'')}const w=el.closest('.eok');if(w){w.classList.remove('okd');void w.offsetWidth;w.classList.add('okd')}};
document.addEventListener('focusin',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.selall!=='1'||!t.value)return;const s=()=>{try{t.setSelectionRange(0,t.value.length)}catch(_){t.select()}};setTimeout(s,0);setTimeout(s,120)});
/* v64.2 (خواسته صاحب اپ): با ویرایش نامِ تاییدشده، پیام «تایید شد» هم پاک می‌شود تا دوباره تایید شود */
document.addEventListener('input',e=>{const t=e.target,w=t&&t.closest&&t.closest('.eok');if(!w)return;w.classList.remove('okd');const h=t.id&&$(t.id+'v');if(h&&/\bok\b/.test(h.className)&&!t.dataset.go){h.textContent='';h.className='eh'}});
const bzF=(id,label,val,o={})=>`<div class="ef"><label for="${id}">${label}${o.opt?' <i>(اختیاری)</i>':''}</label>${o.pre?`<div class="eib2"><span>${o.pre}</span>`:''}${o.ok||o.go?'<div class="eok">':''}<input id="${id}"${o.ltr?' class="ltr"':''} ${o.im?`inputmode="${o.im}"`:''} value="${esc(val||'')}" placeholder="${o.ph||''}" autocomplete="off" enterkeyhint="${o.last?'done':'next'}"${o.sug?` aria-autocomplete="list" aria-controls="${id}s"`:''}${o.ok?' data-selall="1"':''}>${o.ok?`<button type="button" class="eokb" data-act="hOk" data-f="${id}" aria-label="تایید همین نام">${ic('check')}<span>تایید</span></button></div>`:o.go?`<button type="button" class="eokb" data-act="bzNext" aria-label="تایید و رفتن به مرحله بعد">${ic('check')}<span>تایید</span></button></div>`:''}${o.pre?'</div>':''}${o.sug?`<div class="bzsug hide" id="${id}s" role="listbox"></div>`:''}<small class="eh" id="${id}v"></small></div>`;
function vBuy(){const d=bz.d,st=bz.step,T=['اطلاعات مشتری','وزن و مبلغ','حساب و تاریخ واریز'];
  /* v69.12 (خواسته صاحب اپ): دکمه تأیید هر مرحله بالا سمت چپ (کنار عنوان مرحله)، نه پایین صفحه */
  /* v73.4 (خواسته صاحب اپ: «بالاتر و جمع‌وجورتر»): شماره مرحله و نوار مراحل در یک خط کوتاه */
  let h=`<div class="bzst9"><b>مرحله ${toFa(st)} از ۳</b><div class="bzp">${[1,2,3].map(i=>`<i class="${i<st?'done':i===st?'on':''}"></i>`).join('')}</div></div>`;/* v71.9 (خواسته صاحب اپ): دکمه «ادامه» بالا برداشته شد؛ تأیید فقط پایین هر مرحله */
  if(bz.msg)h+=`<div class="bzok">${ic('check')}<span>${bz.msg}</span></div>`;const h0=h.length;
  /* v69.11 (خواسته صاحب اپ): اطلاعات مشتری مثل پنجره «مشخصات مشتری» — سرتیتر با نام زنده، ردیف‌های یک‌خطی (برچسب کنار مقدار) در یک کارت؛
     فاکتور اختیاری، کنارش «شماره سیستمی» که خودکار داده می‌شود */
  if(st===1){const sec=(ico,t,o)=>`<div class="c9h"><span class="c9hi">${ic(ico)}</span><b>${t}</b>${o?'<i>اختیاری</i>':''}</div>`,n=clean(d.name||'');
    const H=bzHS(n,toEn(d.phone||''));h+=`<div class="f6 bzf6"><div class="c9hero bzhero${H.c?' '+H.c:''}" id="bzHero"><span class="bzav">${esc(userInit(n||'؟'))}</span><div class="c9ht"><b id="bzHn">${esc(n||'مشتری')}</b><span id="bzHm">${H.m}</span></div><span class="bzbdg" id="bzHb">${H.b}</span></div>
    <div class="f6g bzg1">${f6Row('bzN','نام',d.name,{ac:1,ph:'نام و نام خانوادگی'}/* v71.9: تیک داخل کادر نام برداشته شد */)}${f6Row('bzP','تلفن',d.phone,{ac:1,ltr:1,im:'tel',ph:'09xxxxxxxxx',hint:1})}${f6Row('bzM','کد ملی',d.nid,{ac:1,ltr:1,im:'numeric',ph:'۱۰ رقم · اختیاری',hint:1})}</div>
    ${sec('inv','فاکتور')}<div class="f6g">${f6Row('bzC','فاکتور دستی',d.code,{ltr:1,im:'numeric',ph:'اختیاری',hint:1,last:1})}<div class="f6r bzsno"><label>شماره سیستمی</label><div class="f6i"><b class="ltr">${toFa(snoNext())}</b><em>خودکار</em></div></div></div></div>`}
  if(st===2){bzItems();h+=`<div id="bzIt">${bz1HTML()}</div><div id="bzS"></div><div id="bzStl">${bzStlHTML()}</div>`}/* v61.74 (خواسته صاحب اپ): تسویه از مشتری در صفحه «وزن و مبلغ»، آخر صفحه */
  if(st===3){h+=`<div class="ef"><label for="bzI">شماره شبا</label><div class="ibin"><input id="bzI" inputmode="numeric" value="${esc(d.iban||'')}" placeholder="شماره شبا (۲۴ رقم)" autocomplete="off" enterkeyhint="next"><span class="ibir">IR</span><span class="ibbk" id="bzIb"></span></div><small class="eh" id="bzIv"></small>${d.prevIban?`<button class="bzni" data-act="bzNewIban">${ic('edit')} شبای جدید وارد می‌کنم</button>`:''}</div>`+bzF('bzK','شماره کارت',d.card,{ltr:1,im:'numeric',ph:'۱۶ رقم',opt:1})+bzF('bzH','نام صاحب حساب',d.holder!=null?d.holder:clean(d.name||''),{last:1,ok:1})
    +`<div class="ef"><label>تاریخ واریز</label><button class="bzdate" data-act="bzCal">${ic('cal')}<span><b>${esc(payLab(d.pay))}</b><small>${esc(dates(d.pay).wd+' '+dates(d.pay).fa)}</small></span>${ic('chev')}</button></div>`
    +`<div class="bzrev"><div><small>مشتری</small><b>${esc(clean(d.name||'')||'—')}</b></div><div><small>مبلغ</small><b>${fmt(num(d.amount||0))} <i>تومان</i></b></div>${bzStlSum()?`<div><small>تسویه از مشتری</small><b>${fmt(bzStlSum())} <i>تومان</i></b></div><div><small>مانده واریز بانکی</small><b>${fmt(Math.max(0,num(d.amount||0)-bzStlSum()))} <i>تومان</i></b></div>`:''}${d.weight?`<div><small>وزن طلا</small><b>${esc(toFa(d.weight))} <i>گرم</i></b></div>`:''}${(d.items||[]).filter(x=>x.k!=='طلا'&&x.amt).map(x=>`<div><small>${esc(x.k+(x.t?' '+x.t:''))}</small><b>${x.q?esc(toFa(x.q))+' '+((BZK[x.k]||{}).u||'')+' · ':''}${fmt(x.amt)}</b></div>`).join('')}${ppgOf(bzGoldAmt(),d.weight)?`<div><small>هر گرم تمام‌شده</small><b>${fmt(ppgOf(bzGoldAmt(),d.weight))} <i>تومان</i></b></div>`:''}${d.code?`<div><small>فاکتور</small><b>${esc(toEn(d.code))}</b></div>`:''}</div>`}
  /* v69.12 (خواسته صاحب اپ: «هر سه قسمت در یک صفحه، با تیک بعدی با انیمیشن باز شود»): سه بخش زیر هم؛ بخش فعلی باز،
     بخش‌های تمام‌شده یک کارت خلاصه (زدن = برگشت به همان بخش)، بخش‌های بعدی کم‌رنگ. باز شدن بخش تازه با انیمیشن. */
  const body=h.slice(h0),S2=bzSum2();const sm=[clean(d.name||'')?esc(clean(d.name))+(d.phone?' · <bdi dir="ltr">'+esc(toFa(toEn(d.phone)))+'</bdi>':''):'',S2,d.iban?'شبا '+esc(toFa(dg(d.iban).slice(-4)))+'… · '+esc(payLab(d.pay)):esc(payLab(d.pay))];
  const secs=T.map((t,i)=>{const n=i+1;if(n===st)return `<section class="bzsec on${bz.anim?' ani':''}" data-s="${n}"><div class="bzsh"><span class="bzsn">${toFa(n)}</span><b>${t}</b></div>${body}</section>`;
    return `<button type="button" class="bzsec ${n<st?'dn':'fu'}" data-s="${n}" ${n<st?'data-act="bzGo" data-s="'+n+'"':'disabled'}><span class="bzsn">${n<st?ic('check'):toFa(n)}</span><span class="tx"><b>${t}</b><small>${n<st?(sm[i]||'—'):'بعد از «ادامه»'}</small></span>${n<st?'<span class="bzse">ویرایش</span>':''}</button>`}).join('');
  bz.anim=0;return `<div class="bzw bzw9">${h.slice(0,h0)}${secs}</div>`}
ACT.bzGo=d=>{bzRead();const n=+d.s;if(!(n>=1&&n<bz.step))return;bz.step=n;bz.anim=1;render();$('view').scrollTop=0};
const bzSum2=()=>{const I=(bz.d.items||[]).filter(x=>+x.amt);if(!I.length)return '';const w=I.filter(x=>x.k==='طلا').reduce((a,x)=>a+(parseFloat(x.q)||0),0);return (I.length>1?toFa(I.length)+' قلم · ':'')+(w?toFa(String(Math.round(w*1000)/1000))+' گرم · ':'')+fmt(I.reduce((a,x)=>a+(+x.amt||0),0))+' تومان'};
/* v69.11: ردیف یک‌خطی فرم (همان سبک «مشخصات مشتری»)؛ o.ok = دکمه کوچک «تایید» داخل ردیف نام */
const f6Row=(id,lab,val,o={})=>`<div class="f6r${o.ac?' ac':''}"><label for="${id}">${lab}</label><div class="f6i"><input id="${id}"${o.ltr?' class="ltr"':''}${o.im?` inputmode="${o.im}"`:''} value="${esc(val||'')}" placeholder="${o.ph||''}" autocomplete="off" enterkeyhint="${o.last?'done':'next'}"${o.ac?` aria-autocomplete="list" aria-controls="${id}s"`:''}>${o.ok?`<button type="button" class="f6ok" data-act="bzNext" aria-label="تایید و مرحله بعد">${ic('check')}</button>`:o.ac?`<span class="f6ic">${ic('search')}</span>`:''}</div>${o.ac?`<div class="f6sug bzsug hide" id="${id}s" role="listbox"></div>`:''}${o.hint?`<small class="eh" id="${id}v"></small>`:''}</div>`;
/* v69.11 (خواسته صاحب اپ): شماره سیستمی هر واریزی خرید — یکی بیشتر از بزرگ‌ترین شماره ثبت‌شده (سطل بازیافت هم حساب است تا تکرار نشود) */
/* v71.0: شماره سیستمی خرید در ادامه همان شماره فاکتورها و سندها (docNoMax در 15d-sales)، نه شمارنده جدا */
const snoNext=()=>invNext();
const aBuy=()=>'';/* v69.12: دکمه پایین برداشته شد؛ تأیید بالا سمت چپ است */
function bindBuy(){const st=bz.step,hint=(id,t,c)=>{const o=$(id+'v');if(o){o.textContent=t;o.className='eh'+(c?' '+c:'')}};
  const ids={1:['bzN','bzP','bzM','bzC'],2:[],3:['bzI','bzK','bzH']}[st];
  ids.forEach((id,i)=>{const el=$(id);if(!el)return;el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(i<ids.length-1)$(ids[i+1]).focus();else ACT.bzNext()}})});
  if(st===1){const P=$('bzP'),M=$('bzM'),C=$('bzC'),N=$('bzN');
    const hero=()=>{const n=clean(N.value),v=toEn(P.value).replace(/\D/g,''),a=document.querySelector('.bzhero .bzav'),hn=$('bzHn'),hm=$('bzHm'),hb=$('bzHb'),HE=$('bzHero'),H=bzHS(n,v);if(hn)hn.textContent=n||'مشتری';if(a)a.textContent=userInit(n||'؟');if(hm)hm.innerHTML=H.m;if(hb)hb.innerHTML=H.b;
      if(HE){const was=HE.classList.contains('nw')?'nw':HE.classList.contains('old')?'old':'';HE.classList.toggle('nw',H.c==='nw');HE.classList.toggle('old',H.c==='old');
        /* تازه اضافه/انتخاب شد: کارت می‌پرد، تیک دایره و برچسب پاپ می‌خورند */if(H.c&&H.c!==was&&!RM()&&HE.animate){HE.animate([{transform:'scale(.97)'},{transform:'scale(1.015)'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.3,1.4,.5,1)'});if(hb&&hb.animate)hb.animate([{transform:'scale(.4)',opacity:0},{transform:'scale(1.12)',opacity:1},{transform:'none'}],{duration:440,easing:'cubic-bezier(.3,1.4,.5,1)'})}}};
    // v138.3 خواسته صاحب اپ، تغییر نام در لحظه اطلاعات پیشنهادی قبلی را کنار می‌گذارد.
    N.addEventListener('input',()=>{bzClearPick(bz.d,N.value);hero()});P.addEventListener('input',hero);bz.hero=hero;
    P.oninput=()=>{const v=toEn(P.value).replace(/\D/g,'').slice(0,11);P.value=v;hint('bzP',!v?'':v.length<11?toFa(v.length)+' از ۱۱ رقم':phoneMsg(v)[0],v.length===11?(phoneOk(v)?'ok':'bad'):'')};
    M.oninput=()=>{const v=toEn(M.value).replace(/\D/g,'').slice(0,10);M.value=v;hint('bzM',!v?'':v.length<10?toFa(v.length)+' از ۱۰ رقم':nidOk(v)?'کد ملی معتبر است':'کد ملی معتبر نیست',v.length===10?(nidOk(v)?'ok':'bad'):'')};
    C.oninput=()=>{C.value=toEn(C.value).replace(/[^0-9A-Za-z\-\/]/g,'');const c=C.value.trim(),dup=c&&entries.some(e=>e.entryDate===todayISO()&&toEn(e.code||'')===c);hint('bzC',dup?'این شماره فاکتور امروز قبلاً ثبت شده':'',dup?'bad':'')};
    [P,M,C].forEach(el=>{if(el.value)el.oninput()});bzSugBind()}
  if(st===2)bz1Bind();
  if(st===3){const I=$('bzI'),K=$('bzK');
    I.oninput=()=>{const v=dg(I.value).slice(0,24);I.value=ibanGroups(v);const bb=$('bzIb'),b5=v.length>=5?BANKS[v.slice(2,5)]||'':'';if(bb)bb.innerHTML=b5?bankBadge(b5,'lg')+'<span>'+esc(b5)+'</span>':'';if(!v){hint('bzI','اگر شبا را ندارید خالی بگذارید؛ واریزی خطادار علامت می‌خورد');return}if(v.length<24){hint('bzI',toFa(v.length)+' از ۲۴ رقم');return}if(!ibanOk('IR'+v)){hint('bzI','شماره شبا اشتباه است','bad');return}const pv=dg(bz.d.prevIban||'');if(pv&&pv===v){hint('bzI','همان شبای ثبت قبلی این مشتری است · اگر عوض شده، شبای جدید را بنویسید','ok');return}if(pv){hint('bzI','شبای جدید — با شبای ثبت قبلی این مشتری فرق دارد','warn');return}hint('bzI','شماره شبا معتبر است','ok')};
    K.oninput=()=>{const v=dg(K.value).slice(0,16);K.value=grp4(v);hint('bzK',!v?'':v.length<16?toFa(v.length)+' از ۱۶ رقم':luhn(v)?'معتبر':'رقم کنترلی نمی‌خواند',v.length===16?(luhn(v)?'ok':'bad'):'')};
    I.oninput();if(K.value)K.oninput()}
  const first=ids.map(id=>$(id)).find(el=>el&&!el.value);if(first)setTimeout(()=>{if(cur==='buy'&&$('ov').classList.contains('hide')&&document.body.contains(first))first.focus()},380)}
/* v64.2 (خواسته صاحب اپ): در مرحله ۱ وقتی کیبورد باز است دکمه پایین روی پیشنهادها نمی‌افتد؛ «تایید» داخل کادر نام کار آن را می‌کند */
document.addEventListener('focusin',e=>{const t=e.target;document.body.classList.toggle('bzkb',!!(t&&t.matches&&t.matches('#view input')&&cur==='buy'&&typeof bz!=='undefined'&&bz&&bz.step===1))});
document.addEventListener('focusout',()=>setTimeout(()=>{const a=document.activeElement;if(!(a&&a.matches&&a.matches('#view input')))document.body.classList.remove('bzkb')},60));
// v138.3 خواسته صاحب اپ، اجازهٔ خرید مشابه فقط برای همان فرم و همان ردیف معتبر است.
ACT.bzNext=()=>bzSubmit();
async function bzSubmit(approval){bzRead();const form=bz,d=bz.d;
  if(bz.step===1){if(!clean(d.name||'')){toast('نام مشتری را وارد کنید',true);$('bzN').focus();return}const ph=toEn(d.phone||'');if(ph&&!phoneOk(ph)){toast('شماره تماس درست نیست',true);$('bzP').focus();return}const n=toEn(d.nid||'');if(n&&!nidOk(n)){toast('کد ملی معتبر نیست',true);$('bzM').focus();return}const owner=buyOwner(d,buyIsNew(d));if(owner.error)return buyOwnerNotice(owner.error);
    bz.step=2;bz.msg='';bz.anim=1;render();return}
  if(bz.step===2){bz1Read();bz1Sum();{const u=(d.items||[]).findIndex(x=>!+x.amt&&(parseFloat(x.q)||+x.r||clean(x.n||'')));if(u>=0){toast('یک قلم نیمه‌کاره است؛ مبلغش را بزنید و «ثبت قلم» کنید',true);bz.ii=u;bz.fs=Math.max(0,bz1F(d.items[u]).length-1);bz1Re(true);return}}if(!num(d.amount||0)){toast('مبلغ را وارد کنید',true);const a=$('bz1I');if(a)a.focus();return}if(bzStlSum()>num(d.amount)){toast('جمع تسویه از مشتری از مبلغ بیشتر است؛ تسویه یا مبلغ را درست کنید',true);return}
    /* v90.9: مبلغ با وزن نمی‌خواند (صفر اضافه/کم) — هر گرم تمام‌شده در برابر نرخ روز */
    {const w=parseFloat(toEn(d.weight||''))||0,ga=typeof bzGoldAmt==='function'?bzGoldAmt():num(d.amount),ref=typeof rtRef0==='function'?+rtRef0()||0:0;if(w>0&&ga>0&&ref>0){const pg=ga/w,dv=(pg-ref)/ref*100;
      if(Math.abs(dv)>25&&warnGate('bz|'+w+'|'+ga,{t:'مبلغ با وزن نمی‌خواند',h:'<b>'+wFmt(w)+'</b> گرم با مبلغ <b>'+fmt(ga)+'</b> یعنی هر گرم <b class="rd">'+fmt(Math.round(pg))+'</b>؛ نرخ روز حدود <b>'+fmt(Math.round(ref))+'</b> است ('+wPct(dv)+' '+(dv<0?'کمتر':'بیشتر')+').<small>شاید یک صفر کم یا زیاد زده شده.</small>'},()=>ACT.bzNext()))return}}
    bz.step=3;bz.msg='';bz.anim=1;render();return}
  const dI=dg(d.iban||'').slice(0,24);
  const card=dg(d.card||'').slice(0,16),now=new Date().toISOString(),iban=dI?'IR'+dI:'',name=stripName(d.name),holder=clean(d.holder||'');
  if(dateVal!==todayISO()){dateVal=todayISO();}
  if(bzStlSum()>num(d.amount)){toast('جمع تسویه‌ها از مبلغ این واریزی بیشتر است',true);return}
  if(form.saving)return;
  // v138.3 خواسته صاحب اپ، ثبت و تجمیع هر دو از یک حساب معتبر استفاده می‌کنند.
  const differentPerson=buyIsNew(d),owner=buyOwner(d,differentPerson);
  if(owner.error)return buyOwnerNotice(owner.error);
  const ownerId=owner.customer?.id;
  const ownerStamp=()=>sj([d.name,d.phone,d.nid,d.code,d.cuId,form.nwN]);
  const originalOwner=ownerStamp();
  const input={name,cuId:ownerId,code:d.code,phone:d.phone,amount:num(d.amount),iban,card,entryDate:todayISO(),payDate:d.pay||payDef()};
  const check=()=>{
    if(differentPerson)return true;
    const dup=buyRepeatPlan([input]).duplicates[0];
    if(!dup)return true;
    const hit=dup.hit,stamp=JSON.stringify([input,hit.id,hit.updatedAt,hit.amount]);
    if(approval===stamp)return true;
    askWarn({kind:'warn',t:'خرید مشابه پیدا شد',
      h:'برای «'+esc(name)+'» مبلغ <b>'+fmt(input.amount)+' تومان</b> با همین مشخصات ثبت شده است.<small>اگر این خرید جداگانه است، آن را تأیید کنید. تخصیص قبلی تغییر نمی‌کند.</small>',
      ok:'بازگشت',goT:'خرید جداگانه است',go:()=>{if(cur==='buy'&&bz===form&&form.step===3)bzSubmit(stamp)}});
    return false
  };
  if(!check())return;
  form.saving=true;let S=[];
  try{S=await bzStlMake()}finally{form.saving=false}
  if(cur!=='buy'||bz!==form||form.step!==3)return;
  bzRead();
  if(dg(d.iban||'').slice(0,24)!==dI||dg(d.card||'').slice(0,16)!==card||clean(d.holder||'')!==holder||
     input.amount!==num(d.amount)||input.payDate!==(d.pay||payDef())||input.entryDate!==todayISO())
    return toast('مشخصات واریزی تغییر کرد. دوباره بررسی کنید',true);
  const latest=buyOwner(d,differentPerson);
  if(latest.error||ownerStamp()!==originalOwner||latest.customer?.id!==ownerId)
    return buyOwnerNotice(latest.error||'اطلاعات مشتری تغییر کرد. پیش از ثبت، دوباره مشتری را بررسی کنید.');
  if(!check())return;
  // v65.0: تسویه‌ها = سند دریافت هر پرداخت‌کننده (depLink بعد از ثبت)
  const ne={id:nid++,sno:snoNext(),name,title:'',phone:toEn(d.phone||''),nid:toEn(d.nid||''),code:toEn(d.code||'').trim(),weight:toEn(d.weight||''),amount:num(d.amount),ppg:ppgOf(bzGoldAmt(),d.weight),items:(d.items||[]).filter(x=>x.amt).map(x=>({...x})),iban,card,bank:'',holder:holder&&holder!==name?holder:'',payDate:d.pay||payDef(),kind:'buy',settles:[],entryDate:todayISO(),createdBy:who(),updatedBy:who(),updatedAt:now};
  /* v69.3: همان مشتری در همین لیست واریزی دارد (هنوز به بانک نرفته) → خرید به همان واریزی اضافه می‌شود، نه واریزی دوم */
  // v138.3 خواسته صاحب اپ، حتی پیش از تخصیص، «خرید جداگانه» سند و مبلغ مستقل دارد.
  const mt=!approval&&ownerId!=null&&mgBuy(ne,ownerId,S.map(z=>({...z,st:'wait'})));if(mt){const r=mt.amount-mgStl(mt).reduce((a,z)=>a+(+z.amount||0),0),bd=r>0&&(!mt.iban||!ibanOk(mt.iban));
    bz={step:1,d:{pay:payDef()},msg:`خرید «${esc(name)}» به واریزی قبلی‌اش اضافه شد — ${fmt(ne.amount)} تومان؛ جمع واریزی ${fmt(mt.amount)} تومان، واریز ${esc(payLab(mt.payDate))}${bd?' <em>(شبا ندارد یا اشتباه است؛ خطادار)</em>':''}`};
    render();$('view').scrollTop=0;bzFocusN();toast('به واریزی قبلی «'+name+'» اضافه شد ✓',bd,'دیدن واریزی',()=>ACT.depGo({e:mt.id}));return}
  entries.push(ne);saveE();alloc=null;depLink(ne,{cuId:ownerId,nwCu:differentPerson,settles:S.map(z=>({...z,st:'wait'}))});logA('add','ثبت واریزی (خرید)',name+' | '+fmt(ne.amount)+' تومان | واریز '+dates(ne.payDate).fa+(S.length?' | تسویه از مشتری '+fmt(bzStlSum(S))+' تومان':''),{ids:[ne.id],after:pick(ne)});
  const rest=ne.amount-bzStlSum(S),bad=rest>0&&(!iban||!ibanOk(iban)),why=!iban?'شبا ندارد':'شبا اشتباه است';bz={step:1,d:{pay:payDef()},msg:`«${esc(name)}» ثبت شد — ${fmt(ne.amount)} تومان، واریز ${esc(payLab(ne.payDate))}${bad?' <em>('+why+'؛ در لیست خطادار علامت خورد)</em>':''}`};
  render();$('view').scrollTop=0;bzFocusN();toast(bad?'ثبت شد، اما '+why+' (خطادار)':'ثبت شد ✓ — ثبت بعدی',bad)}
/* v74.8 (خواسته صاحب اپ): بعد از ثبت خرید دستی، مکان‌نما همان لحظه روی نام مشتری ثبت بعدی می‌نشیند */
function bzFocusN(){const f=()=>{const n=$('bzN');if(!n||cur!=='buy')return false;try{n.focus({preventScroll:true})}catch(e){n.focus()}if(!RM()&&n.closest&&n.closest('.f6r')&&n.closest('.f6r').animate)n.closest('.f6r').animate([{backgroundColor:'color-mix(in srgb,#2152d9 14%,transparent)'},{backgroundColor:'transparent'}],{duration:800,easing:'ease-out'});return true};if(!f()||document.activeElement!==$('bzN'))setTimeout(f,60)}
ACT.bzCal=()=>{bzRead();openCal(bz.d.pay||todayISO(),iso=>{bz.d.pay=iso;render()})};

/* ---------- خرید طلا: پیشنهاد مشتری زیر فیلد نام (از حساب‌های مشتری و نام‌های ثبت‌شده قبلی) ---------- */
const nzName=s=>clean(String(s||'')).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').toLowerCase();
/* v60.6: جستجوی مشترک افراد (صفحه مشتریان، تسویه از مشتری، …): همه مشخصات حساب + افراد واریزی/خرید بدون حساب */
const pDig=q0=>{const qd=toEn(q0||'').replace(/\D/g,''),f=v=>qd.length>=3&&toEn(String(v||'')).replace(/\D/g,'').includes(qd);f.qd=qd;/* رقم‌های جستجو، برای نمایه‌های ازپیش‌ساخته */return f};
// v133.3 خواسته صاحب اپ، بعد از تغییر گروه، کد محفوظ قلک وارد جستجوی گروه دیگری نمی‌شود.
const cuHay=c=>Object.keys(c).filter(k=>(k!=='qlkCode'||c.grp==='قلک')&&typeof c[k]==='string'&&!/^(id|sys|createdAt|lastAt|updatedAt|by|createdBy|updatedBy)$/.test(k)).map(k=>c[k]).join(' ');
/* ---------- v99.1 نمایه جستجو (گزارش صاحب اپ با ویدیو: «کیبورد اندروید با لگ فراوان کار می‌کند») ----------
   ریشه: با هر مکث در تایپ، فهرست از صفر ساخته می‌شد — متن همه سندهای همه حساب‌ها دوباره قدم‌به‌قدم خوانده می‌شد (cuTxHay) و فهرست «افراد واریزی‌ها»
   (bzPeople، با مرتب‌سازی همه واریزی‌ها) هم هر بار از نو؛ روی گوشی میان‌رده با چند هزار سند = بیش از یک ثانیه قفل شدن صفحه برای هر مکث.
   حالا متن جستجوی هر حساب و هر سند و فهرست افراد یک بار ساخته و نگه داشته می‌شود (WeakMap روی خود رکوردها) و فقط وقتی داده واقعاً عوض شود
   (شماره نسخه DVN از ls.set، یا عوض شدن خود آرایه/تعدادش) کنار گذاشته می‌شود؛ sxWarm آن را در وقت بیکاری صفحه از پیش می‌سازد تا اولین حرف هم مکث نداشته باشد. */
let SXC=null,SXW=0;
function sxGet(){const X=SXC;if(X&&X.c===custs&&X.cn===custs.length&&X.cv===(DVN.m_custs||0)&&X.e===entries&&X.en===entries.length&&X.ev===(DVN.m_entries||0))return X;
  return SXC={c:custs,cn:custs.length,cv:DVN.m_custs||0,e:entries,en:entries.length,ev:DVN.m_entries||0,cu:new WeakMap(),pp:null,nm:null,warm:0}}
/* v109.8 (خواسته صاحب اپ: «بانک‌ها را بتوانم سرچ کنم»): متن جستجوی حساب = خود حساب + بانک، صاحب حساب و رقم‌های شبای همه حساب‌های بانکی‌اش (cuIbL)؛ رقم‌های شبا جدا (ib) و از ۴ رقم به بالا */
// v132.3 خواسته صاحب اپ، پیدا کردن مشتری با شبایی که قبلاً فقط در مشخصات بود
// v134.8 خواسته صاحب اپ، اطلاعات بانکی تک‌تک بخش‌ها فقط برای جستجو است.
// بخش بدون شناسهٔ حساب از ریشه ارث می‌برد. حساب صریحِ بخش اولویت دارد.
function cuEntryBanks(id){
  const x=sxGet();
  if(!x.banks){
    const map=x.banks=new Map(),byId=new Map(entries.filter(e=>!e.del).map(e=>[String(e.id),e]));
    for(const e of byId.values()){
      let z=e,cu=mgCu(z);
      const seen=new Set();
      while((cu==null||cu==='')&&z?.splitOf!=null&&!seen.has(z)){
        seen.add(z);z=byId.get(String(z.splitOf));cu=mgCu(z)
      }
      if(cu==null||cu==='')continue;
      const d=ibD(e.iban),cd=ibD(e.card),k=String(cu);
      const bank=ibanBank('IR'+d),card=cd.length===16?bankOfCard(cd):'';
      if(!bank&&!card&&!d&&!cd&&!e.bank)continue;
      if(!map.has(k))map.set(k,new Set());
      map.get(k).add([bank,card,e.bank,e.holder,d,cd].filter(Boolean).join(' '))
    }
  }
  return x.banks.get(String(id))||[]
}
function cuIbHay(c){
  if(typeof cuIbL!=='function'||c.grp==='بانک'||!cuSeen(c))return {t:'',d:''};
  const L=c.ibPast?.length?cibHistory(c):cuIbL(c);
  const items=L.map(o=>[ibBk(o),o.h,o.nm,o.d,ibD(o.cd)].filter(Boolean).join(' '));
  for(const z of cuEntryBanks(c.id))items.push(z);
  const t=items.join(' ');
  return {t:items.map(v=>'بانک '+toEn(v).replace(/[0-9]{4,}/g,'')).join(' '),d:toEn(t).replace(/[^0-9]+/g,' ')}
}
const cuHayC=c=>{const X=sxGet();let h=X.cu.get(c);if(!h){const s=cuHay(c),I=cuIbHay(c);h={s:nzName(s+' '+I.t),d:toEn(s).replace(/\D/g,''),ib:I.d};X.cu.set(c,h)}return h};
/* v118.7: نوشتار یکسان، هم‌صداها، ترتیب کلمه‌ها و فاصله هم (smHit، 15zz-zzzo) */const cuHit=(c,q,dOk)=>{if(!cuSeen(c))return false;const h=cuHayC(c),qd=dOk?dOk.qd:null;return h.s.includes(q)||smHit(c,q)||(qd!=null?(qd.length>=3&&h.d.includes(qd))||(qd.length>=4&&!!h.ib&&h.ib.includes(qd)):!!dOk&&(dOk(cuHay(c))||(!!h.ib&&dOk(h.ib))))};
/* ساختن نمایه در تکه‌های چند میلی‌ثانیه‌ای، بیرون از کار کاربر */
/* sxWarm(cb): cb یک بار، وقتی نمایه آماده شد (اگر همین حالا آماده است، هیچ) — جستجویی که وسط ساخت نمایه شروع شده بعدش کامل می‌شود */
let SXCB=[];
function sxWarm(cb){const X=sxGet();if(X.warm)return;if(cb&&!SXCB.includes(cb))SXCB.push(cb);if(SXW)return;SXW=1;const L=custs.filter(c=>!c.del&&!c.sys);let ci=0,ti=0;/* v102.1 (صاحب اپ: «برنامه کند است و لگ دارد»، ویدیو): ساخت نمایه کنار انیمیشن‌های صفحه/پنجره اجرا نمی‌شود (۹۰۰ میلی‌ثانیه بعد از هر رسم صفحه، باز/بسته شدن پنجره)
       و هر تکه فقط تا وقتی مرورگر بیکار است کار می‌کند (deadline) — قبلاً روی گوشی کند در وسط حرکت صفحه‌ها ۶۰۰ میلی‌ثانیه کار می‌کرد */
    /* v122.7: وقتی کاربر اسکرول می‌کند یا انگشتش روی صفحه است هم صبر می‌کند (روی تبلت کند وسط اسکرول کار می‌کرد و صفحه می‌لرزید) */
    const idle=f=>{const go=dl=>{const n=performance.now();if(n-(window.__navT||0)<900||n-(window.__scrT||0)<600){setTimeout(()=>idle(f),450);return}f(dl)};window.requestIdleCallback?requestIdleCallback(go,{timeout:2500}):setTimeout(go,60)};
  const step=dl=>{if(sxGet()!==X){SXW=0;return}const t0=performance.now(),BU=Math.max(3,Math.min(8,dl&&dl.timeRemaining?dl.timeRemaining()-1:6));
    while(ci<L.length){const c=L[ci],T=c.txs||[];if(!ti)cuHayC(c);while(ti<T.length&&performance.now()-t0<BU){const t=T[ti++];if(!t.del&&!t.draft&&t.date&&typeof cuTxHayC==='function')cuTxHayC(t)}if(ti<T.length)break;ci++;ti=0;if(performance.now()-t0>=BU)break}
    if(ci<L.length){idle(step);return}idle(()=>{SXW=0;if(sxGet()!==X){/* داده وسط کار عوض شد: از نو */sxWarm();return}try{bzPeople()}catch(_){}X.warm=1;const C=SXCB;SXCB=[];C.forEach(f=>{try{f()}catch(_){}})})};idle(step)}
/* v122.7: زمان آخرین اسکرول/لمس — کارهای پس‌زمینه (ساخت نمایه جستجو) تا ۶۰۰ میلی‌ثانیه بعدش صبر می‌کنند */
{const mk=()=>{window.__scrT=performance.now()};for(const ev of ['scroll','touchstart','touchmove','wheel'])document.addEventListener(ev,mk,{capture:true,passive:true})}
function memPeople(q,dOk,n){const X=sxGet(),qd=dOk?dOk.qd:null;if(!X.nm)X.nm=new Set(CU().map(c=>nzName(c.name)));
  return bzPeople().filter(p=>{if(p.cuId||X.nm.has(p.k))return false;if(p.hk===undefined){p.hk=nzName(p.holder||'');p.dg=toEn([p.phone,p.nid,p.iban,p.card].join(' ')).replace(/\D/g,'')}return p.k.includes(q)||p.hk.includes(q)||(qd!=null?qd.length>=3&&p.dg.includes(qd):!!dOk&&dOk([p.phone,p.nid,p.iban,p.card].join(' ')))}).sort((a,b)=>(b.k.startsWith(q)-a.k.startsWith(q))||String(b.last).localeCompare(String(a.last))).slice(0,n)}
/* v73.4: حالت کارت مشتری خرید دستی — nw = «مشتری جدید» زده شد (سبز، تیک)، old = از مشتری‌های قبلی انتخاب شد (آبی)؛ با عوض شدن نام برمی‌گردد */
function bzHS(n,v){const ph=/^09\d{9}$/.test(v||'')?telP(v):'';
  if(n&&bz.nwN&&n===bz.nwN)return {c:'nw',m:ph||'اضافه شد · تلفن را بنویسید',b:`${ic('check')}مشتری جدید`};
  if(n&&bz.oldN&&n===bz.oldN)return {c:'old',m:ph||'از ثبت‌های قبلی',b:`${ic('check')}مشتری قبلی`};
  return {c:'',m:ph||'نام را بنویسید؛ مشتری‌های قبلی پیشنهاد می‌شوند',b:''}}
/* v99.1: فهرست افراد یک بار ساخته می‌شود و تا عوض شدن داده می‌ماند (هر بار یک رونوشت از همان فهرست برمی‌گردد؛ خود افراد را کسی عوض نمی‌کند) */
function bzPeople(){const X=sxGet();if(!X.pp)X.pp=bzPeople0();return X.pp.slice()}
function bzPeople0(){const M=new Map(),add=(name,o)=>{const k=nzName(name);if(!k)return;const p=M.get(k)||{name:clean(name),k,n:0,last:'',phone:'',nid:'',cuId:'',iban:'',card:'',holder:''};
    if(o.phone&&!p.phone)p.phone=o.phone;if(o.iban&&!p.iban){p.iban=o.iban;p.card=o.card||'';p.holder=o.holder||''}if(o.nid&&!p.nid)p.nid=o.nid;if(o.cuId&&!p.cuId)p.cuId=o.cuId;if(o.n)p.n+=o.n;if(o.last&&o.last>p.last)p.last=o.last;M.set(k,p)};
  /* v61.93: تلفن و کد ملی از خود حساب مشتری اول (کد ملی حساب قبلاً جا می‌ماند)؛ بعد واریزی‌ها؛ شبای حساب اگر واریزی شبا نداشت */
  CU().forEach(c=>add(cuName(c),{phone:toEn(c.phone||''),nid:toEn(c.nid||''),cuId:c.id,last:String(c.lastAt||'').slice(0,10)}));
  entries.slice().sort((a,b)=>String(b.entryDate||'').localeCompare(String(a.entryDate||''))).forEach(e=>add(e.name,{phone:toEn(e.phone||''),nid:toEn(e.nid||''),iban:e.iban||'',card:e.card||'',holder:clean(e.holder||'')||clean(e.name||''),n:1,last:e.entryDate||''}));
  CU().forEach(c=>{if(c.bk&&c.bk.iban)add(cuName(c),{iban:c.bk.iban,card:c.bk.card||'',holder:c.bk.holder||''})});
  return [...M.values()]}
function bzSugHTML(q){const nq=nzName(q),qd=toEn(q).replace(/\D/g,'');if(!nq)return '';
  const L=bzBuyChoices().filter(p=>p.k.includes(nq)||(qd.length>=3&&(p.phone.includes(qd)||p.nid.includes(qd))))
    .sort((a,b)=>(b.k.startsWith(nq)-a.k.startsWith(nq))||(b.n-a.n)||String(b.last).localeCompare(String(a.last))).slice(0,30);
  const exact=L.some(p=>p.k===nq);
  return L.map((p,i)=>`<button type="button" class="bzsr" role="option" data-i="${i}" data-k="${esc(p.k)}" data-owner="${esc(p.cuId)}"><span class="av">${esc(userInit(p.name))}</span><span class="tx"><b>${esc(p.name)}</b><small>${[p.cuId?'حساب مشتری'+(p.number?' '+esc(toFa(p.number)):''):'',p.n?toFa(p.n)+' بار ثبت شده':'',p.phone?'<span class="ltr">'+esc(toFa(p.phone))+'</span>':'',p.nid?'کد ملی <span class="ltr">'+esc(toFa(p.nid))+'</span>':''].filter(Boolean).join(' · ')||'مشتری'}</small></span></button>`).join('')
    +`<button type="button" class="bzsr nw" data-k=""><span class="av">${ic('plus')}</span><span class="tx"><b>${exact?'مشتری هم‌نام دیگر':'مشتری جدید'}: «${esc(clean(q))}»</b><small>${exact?'شخص دیگری با همین نام':'با همین نام ثبت می‌شود'}</small></span></button>`}
/* v61.93 (خواسته صاحب اپ): پیشنهاد مشتری از هر سه فیلد نام، تلفن و کد ملی؛ انتخاب = پر شدن خودکار همه (تلفن، کد ملی، حساب بانکی قبلی) */
function bzSugBind(){[['bzN','n'],['bzP','p'],['bzM','m']].forEach(([id,by])=>{const N=$(id),B=$(id+'s');if(!N||!B)return;
  const hide=()=>{B.classList.add('hide');B.innerHTML='';N.setAttribute('aria-expanded','false')};
  const show=()=>{const h=by==='n'?bzSugHTML(N.value):bzSugD(N.value,by);if(!h||document.activeElement!==N){hide();return}B.innerHTML=h;B.classList.remove('hide');N.setAttribute('aria-expanded','true')};
  N.addEventListener('input',()=>{clearTimeout(N._t);N._t=setTimeout(show,90)});N.addEventListener('focus',show);
  /* v70.7 (خواسته صاحب اپ): بستن کیبورد (✓ آیفون) فهرست پیشنهاد را نمی‌بندد؛ فقط زدن جای دیگر صفحه، رفتن به خانه دیگر، انتخاب یا Enter */
  const W=N.closest('.f6r')||N.parentNode;
  const away=e=>{if(!N.isConnected){document.removeEventListener('pointerdown',away,true);document.removeEventListener('focusin',fin,true);return}if(B.classList.contains('hide'))return;if(W&&W.contains(e.target))return;hide()};
  const fin=e=>{if(!N.isConnected){document.removeEventListener('focusin',fin,true);return}if(e.target!==N&&!(W&&W.contains(e.target)))hide()};
  document.addEventListener('pointerdown',away,true);document.addEventListener('focusin',fin,true);
  N.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key==='Escape')hide()});
  B.onpointerdown=e=>{if(e.target.closest('.bzsr'))e.preventDefault()};
  B.onclick=e=>{const r=e.target.closest('.bzsr');if(!r)return;const p=r.dataset.k?bzBuyChoices().find(z=>z.k===r.dataset.k&&z.cuId===r.dataset.owner):null;hide();
    if(r.dataset.k&&!p)return toast('فهرست تغییر کرده است. مشتری را دوباره انتخاب کنید',true);
    bzClearPick(bz.d,'');
    bz.nwN=p?'':clean($('bzN').value);bz.oldN=p?p.name:'';
    if(p){const NN=$('bzN'),P=$('bzP'),M=$('bzM');NN.value=p.name;if(P&&p.phone){P.value=p.phone;P.oninput&&P.oninput()}if(M&&p.nid){M.value=p.nid;M.oninput&&M.oninput()}
      /* اطلاعات حساب از آخرین ثبت همین مشتری؛ کالا خالی می‌ماند. شبا در مرحله ۳ قابل تغییر است */
      Object.assign(bz.d,{cuId:p.cuId||'',pk:p.k,filled:{phone:phD(p.phone),nid:phD(p.nid)},prevIban:p.iban,iban:p.iban,card:p.card,holder:p.holder});if(!p.iban){delete bz.d.iban;delete bz.d.holder;delete bz.d.prevIban}
      [NN,P,M].forEach(el=>{if(el&&el.value&&!RM()&&el.animate)el.animate([{backgroundColor:'color-mix(in srgb,#2152d9 14%,transparent)'},{backgroundColor:'transparent'}],{duration:700,easing:'ease-out'})});
      if(bz.hero)bz.hero();toast(p.iban?'اطلاعات «'+p.name+'» از ثبت قبلی پر شد':'«'+p.name+'» انتخاب شد')}
    else{['cuId','pk','prevIban','iban','card','holder'].forEach(k=>delete bz.d[k]);if(bz.hero)bz.hero();toast('مشتری جدید «'+bz.nwN+'» اضافه شد')}
    const nx=[$('bzP'),$('bzM'),$('bzC')].find(el=>el&&!el.value)||$('bzC');if(nx)nx.focus()}})}
/* پیشنهاد از روی شماره تماس یا کد ملی (از ۳ رقم) */
function bzSugD(v,by){const qd=toEn(v||'').replace(/\D/g,'');if(qd.length<3)return '';const L=bzBuyChoices().filter(p=>(by==='p'?p.phone:p.nid).includes(qd)).sort((a,b)=>(b.n-a.n)||String(b.last).localeCompare(String(a.last))).slice(0,30);
  return L.map(p=>`<button type="button" class="bzsr" role="option" data-k="${esc(p.k)}" data-owner="${esc(p.cuId)}"><span class="av">${esc(userInit(p.name))}</span><span class="tx"><b>${esc(p.name)}</b><small>${[p.cuId?'حساب مشتری'+(p.number?' '+esc(toFa(p.number)):''):'',p.phone?'<span class="ltr">'+esc(toFa(p.phone))+'</span>':'',p.nid?'کد ملی <span class="ltr">'+esc(toFa(p.nid))+'</span>':''].filter(Boolean).join(' · ')}</small></span></button>`).join('')}
/* ---------- خرید طلا: تسویه از مشتری همان موقع ثبت (همان پنجره صفحه جزئیات؛ با ثبت واریزی ذخیره می‌شود) ---------- */
const bzStlSum=S=>(S||bz.d.settles||[]).reduce((a,z)=>a+(+z.amount||0),0);
function bzStlHTML(){const S=bz.d.settles||[],tot=num(bz.d.amount||0),rest=Math.max(0,tot-bzStlSum());
  return `<div class="ef bzstl"><label>تسویه از مشتری <i>(اختیاری)</i></label>${S.length?`<div class="stll2">${S.map((z,i)=>`<div class="stlrw w"><button class="stlr" data-act="bzStlOpen" data-i="${i}"><span class="bri">${ic('user')}</span><span class="tx"><b>${esc(z.name)}</b><small>${['در انتظار تأیید',z.inv?'فاکتور '+esc(z.inv):'',z.tn?'پیگیری '+esc(z.tn):'',z.imgD?'رسید دارد':''].filter(Boolean).join(' · ')}</small></span><span class="brv"><b>${fmt(z.amount)} <i>تومان</i></b></span></button><button class="stlc" data-act="bzStlDel" data-i="${i}" aria-label="حذف این تسویه">${ic('x')}</button></div>`).join('')}</div>`:''}
  ${!tot&&!S.length?'<div class="eh">بعد از نوشتن مبلغ، اگر مشتری دیگری مستقیم پرداخت کرده اینجا ثبت کنید</div>':rest>0?`<button class="addit" data-act="bzStlNew">${ic('plus')} ${S.length?'تسویه دیگر':'ثبت تسویه از مشتری'} <small>(مشتری دیگری مستقیم به این شخص پرداخت کرده)</small></button>`:`<div class="eh ok">کل مبلغ با تسویه از مشتری پرداخت می‌شود</div>`}</div>`}
const bzStlRe=()=>{const v=$('view'),y=v.scrollTop;render();v.scrollTop=y};
ACT.bzStlNew=()=>{bzRead();pxOpen(true)};
ACT.bzStlOpen=d=>{bzRead();const z=(bz.d.settles||[])[+d.i];if(!z)return;stl={...z,bz:1,i:+d.i,q:z.cuId?'':z.name,newName:!z.cuId&&!!z.name};sheet(stlHTML());stlBind()};
ACT.bzStlDel=d=>{bzRead();(bz.d.settles||[]).splice(+d.i,1);bzStlRe()};
ACT.bzStlSave=()=>{stlRead();const name=clean(stl.name||stl.q||'');if(!name){toast('پرداخت‌کننده را انتخاب یا نامش را بنویسید',true);return}const a=+stl.amount||0;if(!a){toast('مبلغ را وارد کنید',true);return}
  const S=bz.d.settles=(bz.d.settles||[]).slice(),others=S.filter((z,i)=>i!==stl.i).reduce((s,z)=>s+(+z.amount||0),0);if(others+a>num(bz.d.amount||0)){toast('جمع تسویه‌ها از مبلغ این واریزی بیشتر می‌شود',true);return}
  const z={name,phone:stl.phone||'',inv:stl.inv||'',amount:a,tn:stl.tn||'',note:stl.note||'',cuId:stl.cuId||'',imgD:stl.imgD||''};
  if(stl.i!=null)S[stl.i]=z;else S.push(z);stl=null;closeSheet();bzStlRe();toast('تسویه اضافه شد · با ثبت واریزی ذخیره می‌شود')};
/* هنگام ثبت واریزی: تسویه‌ها با وضعیت «در انتظار تأیید» ساخته می‌شوند، مثل ثبت از صفحه جزئیات */
async function bzStlMake(){const now=new Date().toISOString(),R=[];for(const s of (bz.d.settles||[])){const z={st:'wait',id:nid++,name:s.name,phone:s.phone,inv:s.inv,amount:s.amount,tn:s.tn,note:s.note,cuId:s.cuId,date:todayISO(),at:now,by:who()};
    if(s.imgD){const k=newImgKey('stl:'+z.id);if(await imgPut(k,s.imgD)){z.imgs=[k];z.img=k}else toast('حافظه پر است؛ عکس رسید ذخیره نشد',true)}R.push(z)}return R}
/* v74.2: «شبای جدید وارد می‌کنم» کار نمی‌کرد — render() اول همان کادرها را دوباره می‌خواند (v71.8) و شبای قبلی برمی‌گشت؛ حالا خود کادرها خالی می‌شوند */
ACT.bzNewIban=()=>{const I=$('bzI'),K=$('bzK');bz.d.iban='';bz.d.card='';if(K){K.value='';K.oninput&&K.oninput()}if(I){I.value='';I.oninput&&I.oninput();I.focus();if(!RM()&&I.animate)I.animate([{boxShadow:'0 0 0 4px color-mix(in srgb,#2152d9 35%,transparent)'},{boxShadow:'0 0 0 0 transparent'}],{duration:700,easing:'ease-out'})}toast('شبای جدید را بنویسید')};

/* ============ v61.69 (خواسته صاحب اپ): عکس پروفایل مشتری و عکس کارت ملی ============
   در فرم مشخصات: دایره عکس بالای فرم (زدن = انتخاب یا گرفتن عکس، آیفون خودش «Take Photo» دارد؛ اندروید دکمه دوربین جدا)،
   و بخش «عکس کارت ملی» با دو خانه روی/پشت کارت. عکس‌ها مثل رسیدها کوچک و در IndexedDB + سرور (/api/img) ذخیره می‌شوند؛
   کلیدشان روی حساب مشتری (c.av، c.idImgs) با ذخیره فرم می‌نشیند. آواتار عکس‌دار همه‌جا (فهرست، سرتیتر، سند) نشان داده می‌شود. */
let CUF={av:'',ids:[]};
const cuAvH=c=>c&&c.grp==='بانک'?(bkLogo(bkOfCu(c))?bkAvH(c):`<span class="c6a cul bkav0">${ic('bank')}</span>`):`<span class="c6a cul${c&&c.av?' cav':''}" style="--h:${cuHue(c)}">${c&&c.av?`<img data-ik="${esc(c.av)}" alt="">`:''}${esc(userInit(c?String(c.name||'').replace(/^\s*(سرکار خانم|جناب آقای|خانم|آقای)\s+/,''):''))}</span>`;
function cuPhHTML(c){const n=clean(c.name||'');return `<div class="cufp"><label class="cuav${CUF.av?' on':''}" aria-label="عکس پروفایل"><span class="cuavi">${CUF.av?`<img data-ik="${esc(CUF.av)}" alt="">`:`<b>${esc(userInit(n||'؟'))}</b>`}</span><span class="cuavb">${ic('cam')}</span><input type="file" accept="image/*" data-cuph="av" class="fcov" aria-label="عکس پروفایل"></label>${CUF.av?`<button type="button" class="cuavx" data-act="cuPhDel" data-k="av" aria-label="حذف عکس پروفایل">${ic('trash')}</button>`:''}
  <div class="cufpt"><b>عکس پروفایل</b><small>${CUF.av?'عوض کردن عکس':'دوربین یا گالری'}</small><span class="cufpa">${picCam()?`<label class="cufb">${ic('cam')}<span>دوربین</span><input type="file" accept="image/*" capture="user" data-cuph="av" class="fcov" aria-label="دوربین"></label>`:''}<label class="cufb">${ic('gal')}<span>گالری</span><input type="file" accept="image/*" data-cuph="av" class="fcov" aria-label="گالری"></label>${CUF.av?`<button type="button" class="cufb rd" data-act="cuPhDel" data-k="av">${ic('trash')}<span>حذف</span></button>`:''}</span></div></div>`}
function cuIdHTML(){return ['روی کارت','پشت کارت'].map((t,i)=>{const k=CUF.ids[i];return `<div class="cuids${k?' on':''}"><label class="cuidp" aria-label="${t}">${k?`<img data-ik="${esc(k)}" alt="">`:`<span class="cuide">${ic('plus')}<b>${t}</b><small>گالری یا دوربین</small></span>`}<input type="file" accept="image/*" data-cuph="id${i}" class="fcov" aria-label="${t}"></label>
  <span class="cuidf"><small>${k?t:""}</small>${picCam()?`<label class="cufb">${ic('cam')}<input type="file" accept="image/*" capture="environment" data-cuph="id${i}" class="fcov" aria-label="دوربین ${t}"></label>`:''}${k?`<button type="button" class="cufb rd" data-act="cuPhDel" data-k="id${i}" aria-label="حذف ${t}">${ic('trash')}</button>`:''}</span></div>`}).join('')}
function cuPhRe(which){const W=$('sheet');if(!W)return;if(which==='av'){const o=W.querySelector('.cufp');if(o){o.outerHTML=cuPhHTML({name:($('cuN')&&$('cuN').value)||''})}}else{const B=$('cuIdBox');if(B)B.innerHTML=cuIdHTML()}
  phPaint(W);const el=which==='av'?W.querySelector('.cuav'):W.querySelector('#cuIdBox');if(el&&!RM()&&el.animate)el.animate([{transform:'scale(.92)',opacity:.4},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.9,.25,1)'})}
document.addEventListener('change',async ev=>{const t=ev.target;if(!t||!t.dataset||t.dataset.cuph==null)return;const w=t.dataset.cuph,f=t.files&&t.files[0];t.value='';if(!f)return;
  try{const d=await shrink(f),k=newImgKey(w==='av'?'cuav':'cuid');if(!(await imgPut(k,d))){toast('حافظه پر است؛ عکس ذخیره نشد',true);return}
    if(w==='av')CUF.av=k;else CUF.ids[+w.slice(2)]=k;cuPhRe(w==='av'?'av':'id');toast(w==='av'?'عکس پروفایل گذاشته شد · ذخیره را بزنید':'عکس کارت ملی اضافه شد · ذخیره را بزنید')}catch(e){toast('این عکس خوانده نشد',true)}});
/* v61.98 (خواسته صاحب اپ): عکس کارت ملی و پروفایل با «اولین» لمس باز شود — روی آیفون لمس اول گاهی فقط کیبورد را می‌بست یا گم می‌شد.
   خود لمس (touchend، که اجازه باز کردن انتخاب عکس را دارد) فیلد فایل را باز می‌کند و کلیک مصنوعی بعدی گرفته می‌شود تا دو بار باز نشود */
/* v62.3: علت واقعی «دو بار زدن» (ویدئوی صاحب اپ): وقتی کیبورد باز است، لمس اول کیبورد را می‌بندد و آیفون با جابه‌جا شدن صفحه
   منوی «Photo Library / Take Photo» را همان لحظه می‌بندد. حالا با شروع لمس کیبورد بسته می‌شود و منو بعد از آرام شدن صفحه باز می‌شود؛
   اگر کیبورد بسته بود، همان لحظه باز می‌شود. */
(()=>{let st=null;const SEL='.cuidp,.cuav,.cufb',txt=a=>a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&a.type!=='file';
  document.addEventListener('touchstart',e=>{const l=e.target.closest&&e.target.closest(SEL);if(!(l&&l.querySelector('input[data-cuph]')&&e.touches.length===1)){st=null;return}
    const a=document.activeElement,kb=txt(a);st={l,x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now(),kb};if(kb)a.blur()},{passive:true,capture:true});
  document.addEventListener('touchmove',e=>{if(st&&(Math.abs(e.touches[0].clientX-st.x)>10||Math.abs(e.touches[0].clientY-st.y)>10))st=null},{passive:true,capture:true});
  document.addEventListener('touchend',e=>{const o=st;st=null;if(!o||Date.now()-o.t>1200)return;const i=o.l.querySelector('input[data-cuph]');if(!i)return;e.preventDefault();
    if(!o.kb){try{i.click()}catch(_){}return}
    const V=window.visualViewport;let h=V?V.height:innerHeight,n=0;const tick=()=>{const h2=V?V.height:innerHeight;n++;if((Math.abs(h2-h)<1&&n>3)||n>22){try{i.click()}catch(_){}return}h=h2;setTimeout(tick,30)};setTimeout(tick,60)},{passive:false,capture:true})})();
ACT.cuPhDel=d=>{if(d.k==='av'){CUF.av='';cuPhRe('av');toast('عکس پروفایل برداشته شد · ذخیره را بزنید')}else{CUF.ids[+String(d.k).slice(2)]='';cuPhRe('id')}};

// نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ. همهٔ حساب‌های قابل مشاهده، بدون ادغام نام‌های مشابه.
function cuPhoneGroups(){
  const groups=new Map();
  for(const c of CU()){
    if(!cuSeen(c))continue;
    const phone=cuPhoneKey(c.phone);
    if(!phone)continue;
    if(!groups.has(phone))groups.set(phone,[]);
    groups.get(phone).push(c)
  }
  return [...groups].sort(([a,x],[b,y])=>y.length-x.length||a.localeCompare(b))
}
function cuPhoneLine(c,phone,book){
  const me=!book&&String(c.id)===String(cuEd),canOpen=book||!cuEd;
  const tag=canOpen?'button':'div';
  const attr=canOpen?` type="button" data-act="${book?'cuBookGo':'cuPhoneGo'}" data-id="${esc(c.id)}" data-phone="${esc(phone)}"`:'';
  // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، همان کارت آواتار و فلش ورود در سمت چپ.
  if(!book)return `<${tag} class="bzsr${me?'':' acc'}"${attr}><span class="av">${esc(userInit(cuName(c)))}</span><span class="tx"><b>${esc(cuName(c))}</b><small>${me?'همین حساب':canOpen?'<b class="c6own">حساب دارد · باز کردن</b>':esc(c.grp||'مشتری')} · <bdi dir="ltr">${esc(telFmt(phone))}</bdi></small></span>${canOpen?ic('chev'):''}</${tag}>`;
  const desc=[c.grp||'بدون گروه',c.cno?'حساب '+toFa(c.cno):'',c.qlkCode?'کد قلک '+toFa(c.qlkCode):''].filter(Boolean).join(' · ');
  return `<${tag} class="phOwn"${attr}><span><strong>${esc(cuName(c))}</strong><small>${esc(desc)}</small></span>${me?'<em>همین حساب</em>':''}${book?'':`<bdi dir="ltr">${esc(toFa(phone))}</bdi>`}${canOpen?ic('chev'):''}</${tag}>`
}
function cuPhoneCheck(v){
  const el=$('cuPhoneOwners'),hint=$('cuPv');
  if(!el||!hint)return false;
  el.hidden=true;el.innerHTML='';
  if(v.length!==11)return false;
  const owners=CU().filter(c=>cuSeen(c)&&cuPhoneKey(c.phone)===v);
  if(!owners.some(c=>String(c.id)!==String(cuEd)))return false;
  const suggestions=$('cuPs');
  if(suggestions){suggestions.classList.add('hide');suggestions.innerHTML=''}
  const mine=owners.some(c=>String(c.id)===String(cuEd));
  hint.className='eh '+(mine?'phLegacy':'bad');
  hint.textContent=mine?'شمارهٔ مشترک قدیمی در '+fmt(owners.length)+' حساب':'این شماره در '+fmt(owners.length)+' حساب ثبت شده است';
  el.innerHTML=owners.map(c=>cuPhoneLine(c,v,false)).join('')+(mine?'<p>قبل از تغییر شماره، صاحب آن را بررسی کنید.</p>':'');
  el.hidden=false;
  return true
}
function cuPhoneFind(d){
  return CU().find(c=>cuSeen(c)&&String(c.id)===String(d.id)&&cuPhoneKey(c.phone)===d.phone)
}
ACT.cuPhoneGo=d=>{
  const c=cuPhoneFind(d);
  if(!c||cuEd||!$('cuP')||cuPhoneKey($('cuP').value)!==d.phone)return;
  closeSheet();
  if(cuRet==='sell'){cuRet='';svPick(c.id,{dk:1})}else ACT.cuOpen({id:c.id})
};
const cuPhoneRead=()=>can('debt')&&can('cuEd');
function cuPhoneBookOpen(state={}){
  if(!cuPhoneRead()||cur!=='custs')return;
  sheet(`<div class="sh-h"><div><b>شماره‌های حساب‌ها</b><small class="shsub">مشتری، قلک و سایر حساب‌های مجاز</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="phBook"><div class="phTabs"><button data-act="cuBookTab" data-all="0">تکراری‌ها</button><button data-act="cuBookTab" data-all="1">همهٔ شماره‌ها</button></div>
  <div class="fsearch">${ic('search')}<input type="search" id="phQuery" value="${esc(state.q||'')}" autocomplete="off" placeholder="شماره، نام، کد حساب یا قلک" aria-label="جست‌وجوی شماره و حساب"></div>
  <div id="phResult"></div></div>`);
  const input=$('phQuery');
  input.oninput=()=>cuPhoneRows(input._state.all,30);
  cuPhoneRows(!!state.all,state.limit||30);
  $('sheet').scrollTop=state.top||0
}
function cuPhoneRows(all,limit){
  const input=$('phQuery');
  if(!input||!cuPhoneRead())return;
  const q=input.value,Q=srQ(q),k=cuPhoneKey(q);
  input._state={q,all,limit};
  for(const el of $('sheet').querySelectorAll('[data-act=cuBookTab]'))el.setAttribute('aria-pressed',String(+el.dataset.all===Number(all)));
  const list=cuPhoneGroups().filter(([phone,owners])=>(all||owners.length>1)&&(!Q||
    (k&&!/[^\d\s()+-]/.test(toEn(q))&&phone.includes(k))||
    owners.some(c=>srHitS(srN([phone,cuName(c),c.cno,c.qlkCode].filter(Boolean).join(' ')),Q,true))));
  const sum=list.reduce((a,[,cs])=>a+cs.length,0);
  $('phResult').innerHTML=`<p aria-live="polite">${list.length?fmt(list.length)+(all?' شماره':' شمارهٔ مشترک')+' در '+fmt(sum)+' حساب':q?'نتیجه‌ای پیدا نشد':all?'شماره‌ای ثبت نشده است':'شمارهٔ تکراری پیدا نشد'}</p>`+
    list.slice(0,limit).map(([v,cs])=>`<section class="phGroup"><header><bdi dir="ltr">${esc(toFa(v))}</bdi><span>${fmt(cs.length)} حساب</span></header>${cs.map(c=>cuPhoneLine(c,v,true)).join('')}</section>`).join('')+
    (list.length>limit?'<button class="btn sec" data-act="cuBookMore">نمایش بیشتر</button>':'')
}
ACT.cuPhoneBook=()=>cuPhoneBookOpen();
ACT.cuBookTab=d=>cuPhoneRows(d.all==='1',30);
ACT.cuBookMore=()=>{const s=$('phQuery')?._state;if(s)cuPhoneRows(s.all,s.limit+30)};
ACT.cuBookGo=d=>{
  const c=cuPhoneFind(d),input=$('phQuery');
  if(!cuPhoneRead()||!input||!c||cur!=='custs')return;
  const state={...input._state,top:$('sheet').scrollTop};
  closeSheet();ACT.cuOpen({id:c.id});
  if(cur==='cust'&&cuTop()?.from==='custs')cuTop().phoneBook=state
};

// v140.2 خواسته صاحب اپ، خروجی از تمام نتیجه‌های مجاز فهرست، مستقل از تعداد کارت‌های بارگذاری‌شده.
function cuExportAllowed(){return cuPhoneRead()&&can('export')}
function cuExportRows(){
  if(cur!=='custs'||!cuExportAllowed())return null;
  const data=cuFilterData(false,true),{list,exact,identity}=cuOrdered(data,false);
  const scope=[cuGLab(),cuF.b&&CUFB.find(x=>x[0]===cuF.b)?.[1],data.dq&&dates(data.dq).fa,
    data.q&&data.q0].filter(Boolean).join(' · ')||'همهٔ مشتریان';
  const refs=[],rows=(exact?[exact,...list]:list).map(([c,b])=>{
    const code=String(c.cno??''),group=c.grp||'بدون گروه',name=cuName(c),bk=c.bk||{};
    const birth=c.birthDate?g2j(c.birthDate).map((v,i)=>i?p2(v):v).join('/'):'';
    const extra=Object.entries(b.X).map(([k,v])=>[XA[k]?.t||k,wFmt(Math.abs(v)),ourLab(v)].join(' ')).join('، ');
    const row={c,code,name,group,birth,bk,bal:identity(c)?null:b,extra:identity(c)?'':extra,photos:[]};
    [c.av,...(c.idImgs||[])].forEach((key,i)=>{
      if(key)refs.push({key,name,code,group,kind:i?'مدرک هویتی '+fmt(i):'عکس مشتری',row})
    });
    return row
  });
  return {iso:todayISO(),scope,rows,refs}
}
function cuExportXlsx({iso,rows},pics=[]){
  return dayXlsx(iso,[],[],pics,add=>add('مشخصات مشتریان',
    ['شماره مشتری','نام مشتری','گروه','عنوان','تلفن','کد ملی','تولد شمسی','کد قلک','بانک','شبا','شماره کارت','شماره حساب','صاحب حساب','آدرس / توضیح','مانده تومان','وضعیت تومان','مانده طلا (گرم)','وضعیت طلا','سکه و ارز'],
    [16,30,18,17,19,18,16,15,20,36,26,26,30,48,23,17,20,17,41],
    rows.map(({c,code,name,group,birth,bk,bal:b,extra})=>[code,name,group,c.title||'',String(c.phone||''),String(c.nid||''),birth,
      String(c.qlkCode||''),BANKS[dg(bk.iban||'').slice(2,5)]||'',bk.iban||'',String(bk.card||''),String(bk.acct||''),bk.holder||'',c.note||'',
      b?Math.abs(b.R):'',b?ourLab(b.R):'',b?Math.abs(b.G):'',b?ourLab(b.G):'',extra]),
    null,{money:14,ltr:[0,4,5,6,7,9,10,11]}))
}
// v140.2 خواسته صاحب اپ، جدول مشتریان با سرستون تکرارشونده و جزئیات وابسته به همان ردیف.
function cuExportPdf({iso,scope,rows},pics=[]){
  const media=new Map();
  for(const {ref,v} of pics){
    if(!media.has(ref.row))media.set(ref.row,[]);
    media.get(ref.row).push(`<figure><img src="${esc(v)}"><figcaption>${esc(ref.kind)}</figcaption></figure>`)
  }
  const txt=v=>esc(String(v??''));
  const line=(k,v,ltr=false)=>v?`<span><small>${k}</small> <bdi dir="${ltr?'ltr':'auto'}">${txt(v)}</bdi></span>`:'';
  // v140.4 خواسته صاحب اپ، ستون مستقل برای هر ارز و سکهٔ دارای مانده در همین خروجی.
  const keys=new Set();
  let count=0;
  for(const {bal} of rows){
    if(!bal)continue;
    count++;
    for(const [k,v] of Object.entries(bal.X||{}))if(v)keys.add(k)
  }
  const rank=k=>XA[k]?.k==='f'?0:XA[k]?.k==='c'?1:2;
  const assets=[...keys].sort((a,b)=>rank(a)-rank(b)||Object.keys(XA).indexOf(a)-Object.keys(XA).indexOf(b));
  const columns=assets.map(k=>({title:XA[k]?.t||k,unit:XA[k]?.k==='f'?k:XA[k]?.u||'',value:b=>b.X?.[k]||0,scale:100,format:qFmt}));
  columns.push({title:'طلا',unit:'گرم',value:b=>b.G,scale:1000,format:wFmt},
    {title:'مبلغ',unit:'تومان',value:b=>b.R,scale:1,format:fmt});
  const amount=(v,col)=>v==null?'<small>—</small>':v?
    `<span class="balance ${v<0?'minus':'plus'}"><bdi dir="ltr">${col.format(Math.abs(v))}</bdi><small>${ourLab(v)}</small></span>`:
    '<span class="settled">تسویه</span>';
  // جمع در واحد صحیح هر ستون، بدون تبدیل ارز یا جمع کردن انواع سکه با هم.
  const sums=columns.map(col=>{
    let due=0,owe=0;
    for(const {bal} of rows)if(bal){
      const units=Math.round(col.value(bal)*col.scale);
      if(units<0)due-=units;else owe+=units
    }
    return {due:due/col.scale,owe:owe/col.scale,net:(owe-due)/col.scale}
  });
  const n=assets.length,wide=n>1,span=4+columns.length;
  const widths=!n?[6,24,13,18,16,23]:n===1?[5,19,10,16,14,13,23]:
    [4,16,9,12,...assets.map(k=>XA[k]?.k==='f'?11:8),11,17];
  const totalWidth=widths.reduce((a,b)=>a+b,0);
  // v140.4 خواسته صاحب اپ، جمع‌های انتهای جدول دقیقاً در سلول‌های همان ستون‌ها بمانند.
  const totalRow=(key,label,cls)=>`<tr class="${cls}"><td class="label" colspan="4">${label}</td>${columns.map((col,i)=>{
    const v=sums[i][key];
    return `<td class="num">${key==='net'?amount(v,col):`<bdi dir="ltr">${col.format(v)}</bdi>`}</td>`
  }).join('')}</tr>`;
  const totals=count?`<tbody class="totals">
    <tr class="summary"><td colspan="4">جمع کل <small>${count===rows.length?fmt(count)+' حساب':'ماندهٔ '+fmt(count)+' از '+fmt(rows.length)+' حساب'}</small></td>
      ${columns.map(col=>`<td>${txt(col.title)}</td>`).join('')}</tr>
    ${totalRow('due','طلب ما','minus')}${totalRow('owe','بدهی ما','plus')}${totalRow('net','ماندهٔ خالص','net')}
  </tbody>`:'';
  const entries=rows.map((row,i)=>{
    const {c,code,name,group,birth,bk,bal:b}=row;
    const iban=dg(bk.iban||''),card=dg(bk.card||'');
    const notes=String(c.note||'').match(/[\s\S]{1,480}/gu)||[];
    const bank=[line('بانک',BANKS[iban.slice(2,5)]),line('صاحب حساب',bk.holder),line('شبا',iban.length===24?'IR '+ibanGroups(iban):bk.iban,true),
      line('کارت',card.length===16?grp4(card):bk.card,true),line('شماره حساب',bk.acct,true)].join('');
    const details=[line('تولد',toFa(birth||''),true),line('نشانی و توضیحات',notes.shift())].join('');
    const photos=(media.get(row)||[]).join('');
    const more=!!(bank||details||photos);
    return `<tbody class="bl${i%2?' tint':''}" data-c="${txt(code)}"><tr>
      <td class="idx"${more?' rowspan="2"':''}>${fmt(i+1)}</td>
      <td class="name"><b>${txt([c.title,name].filter(Boolean).join(' '))}</b><small>شماره ${txt(toFa(code))}</small></td>
      <td>${txt(group)}${c.qlkCode?`<small>کد قلک <bdi dir="ltr">${txt(toFa(c.qlkCode))}</bdi></small>`:''}</td>
      <td class="id"><bdi dir="ltr">${txt(c.phone||'—')}</bdi><small><bdi dir="ltr">${txt(c.nid||'—')}</bdi></small></td>
      ${columns.map(col=>`<td class="num">${amount(b?col.value(b):null,col)}</td>`).join('')}</tr>
      ${more?`<tr><td class="detail" colspan="${span-1}">${bank?`<div>${bank}</div>`:''}${details?`<div>${details}</div>`:''}${photos}</td></tr>`:''}</tbody>`+
      notes.map(note=>`<tbody class="bl"><tr><td class="idx">${fmt(i+1)}</td><td colspan="${span-1}" class="detail">${line('ادامهٔ توضیحات '+txt(name),note)}</td></tr></tbody>`).join('')
  }).join('');
  return `<!doctype html><html dir="rtl" lang="fa"><head><meta charset="utf-8"><title>فهرست حساب مشتریان · ${dates(iso).fa}</title>${PDF_FONT}
  <style>@page{size:${wide?'297mm 210mm':'210mm 297mm'};margin:9mm}*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  body{margin:0;direction:rtl;font:13px/1.6 Vazirmatn,sans-serif;color:#142744}
  table{width:100%;border-spacing:0;border-collapse:separate;table-layout:fixed;direction:rtl}
  thead{display:table-header-group}thead,tbody,tr{break-inside:avoid;page-break-inside:avoid}
  th,td{padding:8px 6px;text-align:center;vertical-align:middle;border-left:1px solid #d5deeb;border-bottom:1px solid #c7d3e2;overflow-wrap:anywhere}
  tr:first-child td:first-child,thead tr:last-child th:first-child{border-right:1px solid #d5deeb}
  .mast{padding:0;border:0;border-bottom:3px solid #ca9f52;background:#142b4c;color:white;border-radius:12px 12px 0 0;text-align:right}
  header{display:flex;align-items:center;padding:15px 16px;gap:12px;line-height:1.55}
  header i{background:#ecc778;color:#13294a;font-size:26px;line-height:44px;width:44px;text-align:center;flex:none;border-radius:50%;font-style:normal}
  header strong{display:block;font-size:20px;font-weight:900}header div{flex:1}
  header em{font-size:12px;color:#dbe7fd;font-style:normal;font-weight:500}header aside{font-size:15px;text-align:left;flex:none}
  header aside em{display:block}th{background:#e8eff8;font-weight:800;font-size:12px;line-height:1.55}
  th small{display:block;color:#465c79;font-weight:500;font-size:10.5px}
  .tint td{background:#f6f9fd}td{font-weight:600}td small{display:block;color:#536783;font-weight:500;font-size:11px}
  .name{text-align:right;padding-inline:10px}.name b{font-size:14px}.idx{color:#667993;font-size:12px}
  .id,.num{font-variant-numeric:tabular-nums}.num{font-weight:800;font-size:13px}.num small{font-size:11px;font-weight:700}
  .minus{color:#a7293d}.plus{color:#184eb1}
  .settled{color:#177650;display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600}
  .settled:before{content:"";width:9px;height:5px;border:solid currentColor;border-width:0 0 1.8px 1.8px;transform:translateY(-1px) rotate(-45deg)}
  td.num{padding:4px 5px}
  .balance{display:block;font-size:14px;font-weight:900;line-height:1.55;border-radius:7px;padding:3px 1px}
  .balance.minus{background:#ffedef}.balance.plus{background:#e8f0ff}
  .balance small{color:inherit;font-weight:600}
  tbody:has(+.totals),tbody:has(+.totals)>tr:last-child{break-after:avoid;page-break-after:avoid}
  .totals td{padding:6px 4px;font-weight:800}
  .totals .summary td{background:#142b4c;border-top:3px solid #ca9f52;color:white;padding-block:8px}
  .summary small{display:inline;color:#dbe7fd;margin-inline-start:6px}
  .summary td:first-child{text-align:right;padding-inline-start:15px}
  .totals .label{text-align:left;padding-inline-end:15px;border-right:1px solid #d5deeb}
  .totals .net td{background:#e8eff8;color:#142744}
  .net .balance{background:transparent;padding:0}
  .dense :is(td.num,th,.summary td){padding-inline:2px}
  .dense .balance,.dense .num{font-size:12px}
  .dense .settled,.dense .balance small{font-size:10px;gap:3px}
  .detail{text-align:right;font-size:11.5px;padding:5px 10px 7px;line-height:1.85}
  .detail span{display:inline-block;margin-inline-end:15px;max-width:100%;white-space:pre-wrap}
  .detail span small{display:inline;color:#516785;margin-left:4px}
  figure{display:inline-block;margin:4px 0 0 12px;text-align:center;vertical-align:top}
  img{width:90px;height:66px;object-fit:contain;display:block}figcaption{font-size:10px;color:#465c79}
  </style></head><body data-directory="table"><table class="${n>4?'dense':''}"><colgroup>${widths.map(width=>`<col style="width:${100*width/totalWidth}%">`).join('')}</colgroup>
  <thead><tr><th class="mast" colspan="${span}"><header><i>م</i><div><strong>فهرست حساب مشتریان</strong><em>مطلا · ${txt(scope)}</em></div><aside>${fmt(rows.length)} حساب<em>${dates(iso).fa}</em></aside></header></th></tr>
  <tr><th>ردیف</th><th>نام مشتری<small>شماره مشتری</small></th><th>گروه</th><th>شماره تماس<small>کد ملی</small></th>${columns.map(col=>`<th>مانده ${txt(col.title)}<small>${txt(col.unit)}</small></th>`).join('')}</tr></thead>
  ${entries}${totals}</table></body></html>`
}

ACT.cuExport=()=>{
  const data=cuExportRows();if(!data)return;
  const {scope,rows,refs}=data;
  sheet(`<div class="sh-h"><div><b>خروجی حساب مشتریان</b><small class="shsub">${fmt(rows.length)} مشتری · ${esc(scope)}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
    <div id="cuExport">${rows.length?`${refs.length?`<div id="dayExcel"><button type="button" class="xlsPh" role="switch" aria-checked="false" data-act="cuExportPh">${ic('cam')}<span><b>عکس مشتری و مدارک هویتی</b><small>${fmt(refs.length)} تصویر · اطلاعات محرمانه</small></span><i>${ic('check')}</i></button></div>`:''}
    <button class="opt big" data-act="cuExportSave" data-k="xlsx">${ic('list')}<span><b>ذخیرهٔ Excel</b><small>مشخصات، گروه، اطلاعات بانکی و مانده‌ها</small></span></button>
    <button class="opt big" data-act="cuExportSave" data-k="pdf">${ic('paste')}<span><b>پیش‌نمایش PDF</b><small>بررسی، چاپ و ذخیرهٔ همین فهرست</small></span></button>`:'مشتری‌ای با این فیلتر پیدا نشد.'}
    <div role="status" aria-live="polite"></div></div>`)
};
ACT.cuExportPh=()=>{
  const btn=$('cuExport')?.querySelector('.xlsPh');
  if(btn)btn.setAttribute('aria-checked',String(btn.getAttribute('aria-checked')!=='true'))
};
ACT.cuExportSave=async d=>{
  const root=$('cuExport'),active=()=>root&&root===$('cuExport')&&!$('ov').classList.contains('hide')&&cur==='custs'&&cuExportAllowed();
  if(!active()||root.busy)return;
  const data=cuExportRows();if(!data?.rows.length)return;
  const status=root.querySelector('[role=status]'),buttons=root.querySelectorAll('button'),photos=root.querySelector('[aria-checked=true]');
  const busy=v=>{root.busy=v;buttons.forEach(b=>b.disabled=v)};
  busy(true);status.textContent='آماده‌سازی خروجی…';
  try{
    const pics=photos?await dayImages(data.refs,{active,progress:(_,msg)=>{status.textContent='دریافت تصاویر · '+msg}}):[];
    if(!active()||!data.rows.every(({c})=>cuSeen(c)))return;
    if(d.k==='pdf'){
      closeSheet();openPrint(()=>cuExportPdf(data,pics))
    }else{
      const ok=await save('Motalla-customers-'+data.iso+'.xlsx',cuExportXlsx(data,pics),'فایل Excel آماده شد');
      if(active()&&ok!==false)closeSheet()
    }
  }catch(e){if(active())status.textContent=e.reportMsg||'ساخت فایل انجام نشد. دوباره تلاش کنید.'}
  finally{busy(false)}
};
