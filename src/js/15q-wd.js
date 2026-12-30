/* ============ v61.80 (خواسته صاحب اپ): مانده‌ای که به مشتری بدهکاریم → مستقیم به لیست واریزی برای تخصیص ============
   در پنجره تسویه (وقتی بدهکاریم) کاشی «واریز به حساب مشتری»: مبلغ (پیش‌فرض = مانده آزاد)، مشخصات بانکی مشتری (شبا، کارت،
   صاحب حساب — اگر یک بار ثبت شده خودکار پر است و هر بار در مشخصات مشتری c.bk ذخیره می‌شود) و تاریخ واریز.
   با «ارسال برای واریز» سند ثبت می‌شود و یک واریزی (مثل پنجره خرید: شماره فاکتور = شماره سند، وزن، هر گرم تمام‌شده، اقلام)
   به لیست واریزی همان تاریخ می‌رود؛ پیوندش e.wd={cu,no,amt}.
   تا تأیید بانک: مانده حساب دست نمی‌خورد ولی همه‌جا «رفته برای واریز» دیده می‌شود (صفحه مشتری، سند، تسویه) و مانده آزاد برای
   تقسیم دوباره همان مقدار کمتر است. وقتی هر بخش واریزی در پیگیری تأیید شد (st:'ok')، wdSync خودکار در همان سند یک ردیف
   «پرداخت حواله از «بانک»» (pay m:'wd'، کلید wk) می‌گذارد تا مانده صفر شود؛ تأیید برداشته شود، ردیف هم برداشته می‌شود.
   ردیف m:'wd' در حساب بانکی ما (srcMoves) شمرده نمی‌شود چون خود واریزی در دفتر بانک هست. */
const wdRoots=()=>entries.filter(e=>e&&e.wd&&!e.del);
/* وضعیت یک واریزی: بخش‌های تأییدشده (هر بخش «پرداخت از چند منبع» جدا) و تسویه‌های تأییدشده از مشتری دیگر */
/* v71.5 رفع باگ (خواسته صاحب اپ: «واریزی کامل تسویه شده ولی سند فروشنده هنوز «رفته برای واریز» است»):
   تسویه از مشتری در سند فروشنده حساب می‌شود اگر تأیید شده باشد (هر چیزی جز st:'wait' — تسویه‌های قدیمی st ندارند و در صفحه واریزی
   «تأیید شد» دیده می‌شدند ولی اینجا شمرده نمی‌شدند)، یا اگر هنوز در انتظار است ولی سند دریافتش در حساب پرداخت‌کننده ثبت شده
   (پول از حساب او کم شده؛ پس حساب فروشنده هم باید همان لحظه تسویه شود — دوطرفه). فقط آن ردیف «در انتظار تأیید» برچسب می‌خورد (w). */
// v137.3 خواسته صاحب اپ، سند پنهان یا هنوز دریافت‌نشده با سند حذف‌شده فرق دارد.
// فقط ردیفی که در همان سند مقصد، برای همان واریزی و همان مبلغ موجود است در جمع می‌ماند.
// با دسترسی ناقص هیچ تسویه‌ای ایجاد، حذف یا بازنویسی نمی‌شود.
function wdSettleState(e,z,i){
  if(!z||!+z.amount)return null;
  const k='wds'+e.id+'.'+(z.id||i);
  if(z.st!=='wait')return {k,booked:true};
  // v137.9 خواسته صاحب اپ، رزرو دستی با برچسب انتظار روی همان سند مقصد نمایش داده می‌شود.
  if(!z.byInv)return {k,booked:z.manual===true&&!z.cuId};
  const source=custs.find(c=>String(c.id)===String(z.byInv.cu));
  if(source&&source.sys!=='gacHidden'){
    const booked=(source.txs||[]).some(t=>String(t.id)===String(z.byInv.tx)&&!t.del);
    return {k,booked}
  }
  const target=e.wd&&custs.find(c=>!c.del&&!c.sys&&String(c.id)===String(e.wd.cu));
  const docs=(target?.txs||[]).filter(t=>t.type==='inv'&&!t.del&&!t.draft&&String(t.no)===String(e.wd.no));
  const booked=docs.length===1&&(docs[0].pays||[]).some(p=>p.m==='wd'&&!p.del&&p.wk===k&&
    String(p.entId)===String(e.id)&&pAmt(p)===-Number(z.amount));
  return {k,booked,hidden:true}
}
// v133.8 خواسته صاحب اپ، اصل ثبت تسویه یا ارسال به بانک، جدا از زمان تغییر رسید.
function wdState(e,F,BI,held){const ok=[],bi=BI||entBI;if(!F){try{F=famOf(e)}catch(_){F=[e]}}if(!F.length)F=[e];
  F.forEach(p=>{const b=bi(p);if(b&&b.it.st==='ok')ok.push({k:'wd'+p.id,a:+b.it.amount||+p.amount||0,src:b.it.src||'',tn:b.it.tn||'',at:b.it.at||'',pat:b.it.sAt,pby:b.it.sBy})});
  (e.settles||[]).forEach((z,i)=>{
    const state=wdSettleState(e,z,i);
    if(!state)return;
    if(state.hidden)held?.add(state.k);
    if(state.booked)ok.push({k:state.k,a:+z.amount,nm:z.name||'',tn:z.tn||'',at:z.okAt||z.at||'',pat:z.at,pby:z.by,w:z.st==='wait'?1:0})});
  const done=ok.reduce((s,o)=>s+o.a,0),amt=wdFamAmt(e);return {ok,done,amt,pend:Math.max(0,Math.round(amt-done))}}
/* v102.5 رفع باگ از ریشه (صاحب اپ: «واریزی واریز شده ولی در سند هنوز «در لیست واریز · تخصیص نخورده» می‌خورد؛ چک کن چرا»):
   مبلغی که واریزی به مشتری می‌پردازد = جمع واقعی خانواده واریزی (خود واریزی + بخش‌های زنده‌اش، مبلغ کامل با تسویه‌های مشتری)، نه نسخه ذخیره‌شده e.wd.amt.
   علت: ویرایش مبلغ واریزی‌ای که با «واریز به مشتری» از یک سند معمولی ساخته شده بود (و ادغام واریزی‌ها) e.amount را عوض می‌کرد ولی depDocFix
   برای سندهای غیرخودکار زود برمی‌گشت و wd.amt قدیمی می‌ماند (مثلاً ۹۲ میلیون در برابر واریزی ۴۶ میلیونی ارسال‌شده) → wdParts فرق را یک ردیف
   «در لیست واریز · تخصیص نخورده» می‌ساخت که هیچ واریزی پشتش نبود. حالا آن مانده درست «نرفته به لیست» است و depDocFix هم wd.amt را همراه می‌کند */
// v138.0 خواسته صاحب اپ، ماندهٔ همهٔ بخش‌ها در حساب و فقط سهم هر ردیف در صف
function wdFamAmt(e){const matched=wdCoverageOf(e);if(matched)return matched.familyLeft;let L=null;try{L=famIdx().get(e.id)}catch(_){}if(!L||!L.length)return Math.max(0,Math.round(+e.amount||0));
  return Math.max(0,Math.round(L.reduce((s,r)=>s+(r.del?0:(r.total!=null?+r.total:+r.amount)||0),0)))}
/* v67.5 (خواسته صاحب اپ): مانده در انتظار یک واریزی به تفکیک — هر تسویه از مشتری (با سند دریافت خودش) و هر بخش بانکی جدا،
   تا در سند فروشنده هر بخش ردیف خودش را داشته باشد (نه یک ردیف کلی). جمع بخش‌ها = S.pend (اختلاف احتمالی در ردیف بانک). */
/* v78.5 (خواسته صاحب اپ): هر بخش بانکی که هنوز نه بانکی گرفته نه ارسال شده fr:1 دارد = «در لیست واریز · تخصیص نخورده» (بنفش کم‌رنگ، جزو مانده آزاد)؛
   بقیه (بانک خورده، ارسال‌شده، تسویه از مشتری در انتظار) = تخصیص‌شده، زرد «در انتظار تأیید» تا تأیید واریزی */
/* مبلغ بانکی خالص یک واریزی از رکورد ذخیره‌شده (نه ردیف validated که خالص است) */
// v136.7 خواسته صاحب اپ، هنگام برگشت از حساب، همان ردیف اصلی را یک بار با شناسه پیدا کن.
function depNet(p,byId){const e=(p&&(byId?byId.get(p.id):entries.find(z=>z.id===p.id)))||p;if(!e)return 0;const covered=wdCoverageOf(e);if(covered)return covered.net;return Math.max(0,Math.round((+e.amount||0)-(e.settles||[]).reduce((s,z)=>s+(+z.amount||0),0)))}
function wdParts(e,S,A,index){S=S||wdState(e);if(!S.pend)return [];A=A||allocMap();let F;try{F=famOf(e)}catch(_){F=[e]}if(!F.length)F=[e];const P=[];
  // v137.3 خواسته صاحب اپ، تسویهٔ موجود در جمع، دوباره در انتظار یا آزاد دیده نشود.
  const counted=new Set(S.ok.map(o=>o.k));
  (e.settles||[]).forEach((z,i)=>{if(!+z?.amount||counted.has('wds'+e.id+'.'+(z.id||i)))return;const c=z.byInv&&custs.find(q=>String(q.id)===String(z.byInv.cu)),t=c&&(c.txs||[]).find(q=>String(q.id)===String(z.byInv.tx)&&!q.del);
    P.push({k:'s'+(z.id||i),t:'s',a:+z.amount,nm:z.name||'مشتری',doc:t?invTitle(t):'',cu:t?c.id:null,tx:t?t.id:null,tn:z.tn||''})});
  /* v84.8 رفع باگ از ریشه (خواسته صاحب اپ: «واریزی برای سپه ارسال شده ولی در حساب مشتری «تخصیص نخورده» است»):
     famOf ردیف‌های validated() را می‌دهد که amount آن‌ها خالص است (کل − تسویه از مشتری). اینجا تسویه دوباره کم می‌شد → بخش بانکیِ
     ارسال‌شده صفر و همه مانده «در لیست واریزی · هنوز تخصیص نخورده» (بنفش) دیده می‌شد. حالا مبلغ بانکی همیشه از خود واریزی ذخیره‌شده (entries)
     حساب می‌شود: مبلغ کل − جمع تسویه‌ها (depNet)، هر نوع ردیفی که برسد */
  F.forEach(p=>{const b=index?index.bi(p):entBI(p);if(b&&b.it.st==='ok')return;const a=depNet(p,index?.entries);if(!a)return;const al=A&&A.get(p.id);
    P.push({k:'b'+p.id,t:'b',a,ent:p.id,fr:!b&&!(al&&al.src)?1:0,src:(b&&b.it.src)||(al&&al.src)||'',st:b?(b.it.st==='fail'?'ناموفق در بانک':'ارسال‌شده به بانک · منتظر تأیید'):al&&al.src?'تخصیص خورده · هنوز ارسال نشده':'در لیست واریزی · هنوز تخصیص نخورده'})});
  const sum=P.reduce((s,o)=>s+o.a,0),d=S.pend-sum;
  if(d){const b=P.find(o=>o.t==='b');if(b&&b.a+d>0)b.a+=d;else if(d>0)P.push({k:'r',t:'b',a:d,ent:e.id,fr:1,src:'',st:'در لیست واریزی · هنوز تخصیص نخورده'})}
  return P.filter(o=>o.a>0)}
/* ردیف تأییدشده «تسویه از مشتری» در سند فروشنده: عنوان سند دریافت پرداخت‌کننده (wk = wds<واریزی>.<تسویه>) */
function wdSetDoc(p){const m=/^wds(.+)\.([^.]+)$/.exec(String(p.wk||''));if(!m)return '';const e=entries.find(x=>String(x.id)===m[1]),z=e&&(e.settles||[]).find(q=>String(q.id)===m[2]);if(!z||!z.byInv)return '';
  const c=custs.find(q=>String(q.id)===String(z.byInv.cu)),t=c&&(c.txs||[]).find(q=>String(q.id)===String(z.byInv.tx)&&!q.del);return t?invTitle(t):''}
/* v126.2 (خواسته صاحب اپ: «عکس رسیدهایی که اضافه می‌شود در خود سند باید نشان داده شود»): ردیف‌های واریزی سند — «حواله از «بانک»»
   (m:'wd'، تأییدشده) و «رفته برای واریز» — عکس رسیدشان را از همان‌جایی می‌گیرند که رسید ثبت شده: بخش بانکی = رسیدهای ردیف لیست پیگیری
   (همه لیست‌هایی که آن بخش در آن‌هاست)، تسویه از مشتری = رسید خود تسویه + رسید ردیف «حواله به واریزی» در سند پرداخت‌کننده.
   فقط نمایش است، چیزی ذخیره نمی‌شود؛ زدن روی عکس = همان نمایشگر عکس‌های ردیف (rowPhS) */
let WDIM=null,WDIMB=null,WDIMV=-1;
function wdItIx(){const v=DVN.m_batches||0;if(WDIM&&WDIMB===batches&&WDIMV===v)return WDIM;const M=new Map();
  batches.forEach(b=>(b.items||[]).forEach(it=>{if(!it)return;const k=String(it.id);(M.get(k)||M.set(k,[]).get(k)).push({b,it})}));WDIM=M;WDIMB=batches;WDIMV=v;return M}
function wdBkPh(id){const L=wdItIx().get(String(id));if(!L)return [];const K=[];L.forEach(({b,it})=>K.push(...itImgs(b,it)));return [...new Set(K.filter(Boolean))]}
function wdStPh(z){if(!z)return [];const K=stImgs(z);if(z.byInv){const c=custs.find(q=>String(q.id)===String(z.byInv.cu)),t=c&&(c.txs||[]).find(x=>String(x.id)===String(z.byInv.tx)&&!x.del);
  if(t)(t.pays||[]).forEach(p=>{if(p&&p.m==='dep'&&z.id!=null&&String(p.stlId)===String(z.id))K.push(...xrPh(p))})}return [...new Set(K.filter(Boolean))]}
// v137.2 خواسته صاحب اپ، شماره ردیف فقط برای تسویه قدیمی بدون شناسه است. عکس ثبت‌شده در سند هنگام نبودن رسید مبنا محفوظ است.
function wdStOf(eid,sk){const e=entries.find(x=>String(x.id)===String(eid)),S=(e&&e.settles)||[];return S.find(q=>q&&q.id!=null&&String(q.id)===String(sk))||(S[+sk]?.id==null?S[+sk]:null)||null}
function wdPh(p){if(!p||p.m!=='wd')return [];const k=String(p.wk||'');let m=/^wds(.+)\.([^.]+)$/.exec(k);if(m){const keys=wdStPh(wdStOf(m[1],m[2]));return keys.length?keys:xrPh(p)}
  m=/^wd(.+)$/.exec(k);return m?wdBkPh(m[1]):[]}
/* عکس‌های یک ردیف پرداخت سند (ردیف واریز = رسیدهای واریزی) */
const pyPhs=p=>p&&p.m==='wd'?wdPh(p):xrPh(p);
/* مانده در انتظار واریز همه مشتری‌ها یک‌جا (فهرست مشتری‌ها و فیلتر): خانواده‌ها و ردیف‌های ارسال‌شده یک بار ساخته می‌شوند */
let wdAL=new Map(),wdFR=new Map();/* v78.5: تخصیص‌شده / تخصیص‌نخورده هر مشتری (همراه wdMap ساخته می‌شود) */
// v136.7 خواسته صاحب اپ، جستجوهای تکراری موقع برگشت به مشتریان. مثل find اولین ردیف ملاک است.
// این فهرست‌ها فقط برای همین فراخوانی‌اند تا تغییرهای همکاران بلافاصله دیده شوند.
const wdListBack=()=>navBack&&cur==='custs';
function wdBankLookup(){
  const m=new Map();
  for(const b of batches)b.items.forEach((it,i)=>{if(!m.has(it.id))m.set(it.id,{b,i,it})});
  return x=>m.get(x.id)||null
}
function wdMap(){const M=new Map(),R=wdRoots();wdAL=new Map();wdFR=new Map();if(!R.length)return M;const AM=allocMap();const V=validated(),FM=new Map();
  V.forEach(r=>{const k=famRoot(r);(FM.get(k)||FM.set(k,[]).get(k)).push(r)});
  const bi=wdBankLookup(),index=wdListBack()?{bi,entries:new Map()}:null;
  if(index)for(const e of entries)if(!index.entries.has(e.id))index.entries.set(e.id,e);
  R.forEach(e=>{const F=(FM.get(famRoot(e))||[e]).slice().sort((a,b)=>(a.id===e.id?-1:b.id===e.id?1:a.id-b.id)),S=wdState(e,F,bi);if(S.pend>0){const k=String(e.wd.cu);M.set(k,(M.get(k)||0)+S.pend);let fr=0;wdParts(e,S,AM,index).forEach(o=>{if(o.fr)fr+=o.a});fr=Math.min(fr,S.pend);if(fr)wdFR.set(k,(wdFR.get(k)||0)+fr);if(S.pend-fr>0)wdAL.set(k,(wdAL.get(k)||0)+S.pend-fr)}});return M}
/* v78.5: یک مشتری (یا یک سند): {fr: در لیست واریز بدون تخصیص, al: تخصیص‌شده در انتظار تأیید} */
function wdSpl(c,no){const o={fr:0,al:0};if(!c)return o;const A=allocMap();wdPendL(c,no).forEach(({e,S})=>{let fr=0;wdParts(e,S,A).forEach(q=>{if(q.fr)fr+=q.a});fr=Math.min(fr,S.pend);o.fr+=fr;o.al+=S.pend-fr});return o}
/* واریزی‌های در انتظار یک مشتری (یا یک سند) */
function wdPendL(c,no){if(!c)return [];return wdRoots().filter(e=>String(e.wd.cu)===String(c.id)&&(no==null||String(e.wd.no)===String(no))).map(e=>({e,S:wdState(e)})).filter(o=>o.S.pend>0)}
const wdPend=(c,no)=>wdPendL(c,no).reduce((s,o)=>s+o.S.pend,0);
/* v98.9 (خواسته صاحب اپ: «مانده‌ای که تخصیص خورده و باید واریز شود، زمان واریزش در فاکتور قید شود»): واریزی‌های در راه مشتری به تفکیک تاریخ واریز،
   برای چاپ زیر «حساب مشتری». فقط واریزی‌های همین سند یا سندهای پیش از آن شمرده می‌شود (مانده نهایی برگه همان‌ها را در خود دارد).
   هر بخش بانکی با تاریخ واریز خودش (بخش‌های یک واریزی می‌توانند تاریخ جدا داشته باشند)؛ تسویه از مشتری در انتظار با تاریخ خود واریزی. خروجی: [{d,a,n}] از نزدیک‌ترین تاریخ */
function wdSched(c,t){if(!c||!t)return [];const K=x=>String(x.date||'')+'|'+String(x.at0||x.at||''),k=K(t),M=new Map(),A=allocMap();
  wdPendL(c).forEach(({e,S})=>{const d=(c.txs||[]).find(q=>!q.del&&q.type==='inv'&&String(q.no)===String(e.wd.no));if(d&&String(d.id)!==String(t.id)&&String(d.no)!==String(t.no)&&K(d)>k)return;
    wdParts(e,S,A).forEach(p=>{const x=(p.t==='b'&&p.ent!=null&&entries.find(z=>z.id===p.ent))||e,dt=PD(x)||PD(e)||'';/* v109.0: صاحب حساب مقصد (اسم صاحب حساب، وگرنه اسم مشتری روی واریزی); v109.1: هر حساب در هر روز جدا (مبلغ هر حساب دیده شود) */const hn=holdOf(x)||holdOf(e)||clean(x.name||e.name||''),mk=dt+'|'+e.id;/* v109.9: نام بانک مقصد (از شبا، وگرنه بانک ثبت‌شده واریزی) */const bk=String(ibanBank(x.iban||e.iban||'')||x.bank||e.bank||'').replace(/^بانک\s*/,'').trim();/* v125.5: شبای مقصد هم (صاحب اپ: «شماره شبا هم در این قسمت باشد») */const ib=String(x.iban||e.iban||'');const o=M.get(mk)||M.set(mk,{d:dt,a:0,n:0,h:hn?[hn]:[],b:bk,i:ib}).get(mk);if(!o.b&&bk)o.b=bk;if(!o.i&&ib)o.i=ib;o.a+=p.a;o.n++})});
  return [...M.values()].filter(o=>o.a>0).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:b.a-a.a)}
/* همگام‌سازی: ردیف‌های پرداخت سند با بخش‌های تأییدشده واریزی‌ها (دو طرفه؛ تکراری‌ها یکی می‌شوند) */
let wdBusy=false;
/* v102.5: داده‌هایی که پیش از این رفع خراب شده‌اند (wd.amt بزرگ‌تر یا کوچک‌تر از واریزی واقعی) — فقط برای واریزی‌های «واریز به مشتری» از سند معمولی؛
   سند خودکار «خرید دستی» دست نمی‌خورد (ترمیم آن با depDocHeal است) */
function wdAmtHeal(R){
  const byCu=R.length&&wdListBack()?new Map():null;
  if(byCu)for(const c of custs){const k=String(c.id);if(!c.del&&!byCu.has(k))byCu.set(k,c)}
  let ch=0;for(const e of R){const D=typeof depDoc==='function'?depDoc(e,byCu):null;if(D&&D.t.auto==='dep'||wdCoverageOf(e))continue;const a=wdFamAmt(e);if(a>0&&Math.round(+e.wd.amt||0)!==a){e.wd.amt=a;ch=1}}if(ch){const f=()=>saveE();typeof audBg==='function'?audBg(f):f()}}
function wdSync(){if(wdBusy)return;const R=wdRoots();try{wdAmtHeal(R)}catch(_){}let any=R.length;if(!any){for(const c of custs){if(c.sys||c.del)continue;for(const t of c.txs||[])if(!t.del&&t.type==='inv'&&(t.pays||[]).some(p=>p.m==='wd')){any=1;break}if(any)break}}if(!any)return;
  wdBusy=true;try{const W=new Map(),live=new Set(entries.filter(e=>!e.del).map(e=>String(e.id)));
    const bi=R.length&&wdListBack()?wdBankLookup():null;
    // v137.3 خواسته صاحب اپ، مشاهده از گوشی محدود نباید ردیف پنهان را از سند بردارد.
    const held=new Set();
    R.forEach(e=>{const k=e.wd.cu+'|'+e.wd.no;W.set(k,(W.get(k)||[]).concat(wdState(e,null,bi,held).ok.map(o=>({...o,ent:e.id}))))});
    let ch=false;const now=new Date().toISOString();
    for(const c of custs){if(c.sys||c.del)continue;for(const t of c.txs||[]){if(t.del||t.type!=='inv')continue;const L=W.get(c.id+'|'+t.no)||[],has=(t.pays||[]).some(p=>p.m==='wd');if(!L.length&&!has)continue;
      const want=new Map(L.map(o=>[o.k,o])),seen=new Set(),P=[];let tc=false;
      for(const p of t.pays||[]){if(p.m!=='wd'||held.has(p.wk)){P.push(p);continue}
        /* ردیف تکراری، یا ردیفی که واریزی‌اش هنوز هست ولی دیگر تأیید ندارد → برداشته می‌شود؛ واریزی پاک‌شده → ردیف می‌ماند */
        if(seen.has(p.wk)){tc=true;continue}const o=want.get(p.wk);if(!o&&live.has(String(p.entId))){tc=true;continue}seen.add(p.wk);
        if(o&&(Math.abs(pAmt(p))!==o.a||(p.src||'')!==(o.src||'')||(p.tn||'')!==(o.tn||'')||!!p.w!==!!o.w)){p.amount=-o.a;p.src=o.src||'';p.tn=o.tn||'';if(o.w)p.w=1;else delete p.w;tc=true}P.push(p)}
      L.forEach(o=>{if(held.has(o.k)||seen.has(o.k))return;seen.add(o.k);P.push({m:'wd',dir:'out',amount:-o.a,wk:o.k,entId:o.ent,src:o.src||'',nm:o.nm||'',tn:o.tn||'',q:'',at:o.at||now,pat:o.pat,pby:o.pby,...(o.w?{w:1}:{})});tc=true});
      // v137.3 خواسته صاحب اپ، بازسازی ردیف‌های سند در زمان نمایش، فعالیت تازهٔ کاربر نیست.
      if(tc){t.pays=P;c.lastAt=now;ch=true}}}
    if(ch){audBg(()=>saveCu());if(sv&&sv.edit){const c=svCu(),t=c&&(c.txs||[]).find(x=>!x.del&&x.type==='inv'&&String(x.no)===String(sv.edit.no));if(t){const keep=sv.pays.filter(p=>p.m!=='wd');sv.pays=keep.concat((t.pays||[]).filter(p=>p.m==='wd').map(p=>({...p})));svKeep()}}}}
  finally{wdBusy=false}}
/* ردیف «رفته برای واریز» (در انتظار تأیید) در فهرست ردیف‌های سند — در جمع حساب نمی‌آید */
// v133.8 خواسته صاحب اپ، ابزار و ثبت زیر ردیف‌های در انتظار.
// v137.6 خواسته صاحب اپ، تا ثبت نهایی، اثر حوالهٔ پیش‌نویس روی مبلغ بانکی به صراحت نمایش داده شود.
function wdManualPreview(c){
  const link=sv?.edit?.manualEntry;
  // v137.7 خواسته صاحب اپ، ورود از خود سند هم باید همان ماندهٔ خالص را پیش از ثبت نشان دهد.
  if(!sv?.edit||!c||svCu()!==c||!sv.pays?.some(p=>p.m==='nm'&&pAmt(p)<0))return '';
  const old=c.txs?.find(t=>!t.del&&t.id===sv.edit.tx),match=wdManualCandidate(c,old);
  if(!match||link&&match.entry!==link.id||wdManualNet(match)>=(link?.amount??wdPend(c,old.no))||wdSaveConflict(c))return '';
  // v137.9 خواسته صاحب اپ، فهرست به جای مبلغ قبلی در سند در حال ویرایش
  const e=entries.find(x=>x.id===match.entry),r=trDraftAmounts(sv).get(match.entry);
  return r&&e?trLiveHTML(e,r.amount,wdManualNet(match)+r.amount,r.name,true,false,r.approved):''
}
// v138.2 خواسته صاحب اپ، پیش از ذخیره فقط اثر پرداخت نقدیِ همین ویرایش را نشان بده.
// v138.4 خواسته صاحب اپ، تسویه قطعی با کارت ما روی دستگاه طرف مقابل نیز پرداخت همین سند است.
const wdDirectPay=p=>p?.m==='cash'||payOnCustomerPos(p)&&p.bk&&p.cuId!=null&&p.cuId!=='';
function wdCashPreview(c){
  if(!c||!sv?.edit||svCu()!==c||sv.gconv||!sv.pays?.length||!sv.pays.every(wdDirectPay))return null;
  const docs=(c.txs||[]).filter(t=>!t.del&&t.type==='inv'&&String(t.no)===String(sv.edit.no));
  const old=docs[0];
  if(docs.length!==1||old.draft||old.id!==sv.edit.tx||sv.edit.source&&sv.edit.source!==svEditSource(old))return null;
  const {total,rest}=svTot();
  if(total>=0||rest!==0)return null;
  const e=wdManualRoot(c,old);
  if(!e||!wdState(e).pend||!wdCashSettled(e,{...old,total,pays:sv.pays}))return null;
  const key=String(e.id);
  if(allocMap().has(key)||entries.some(r=>!r.del&&r.splitOf!=null&&String(r.splitOf)===key))return null;
  return e
}
function wdRowsHTML(c,no,txId){if(no==null||!c)return [];const A=allocMap(),view=txId!=null,R=[];
  // v138.2 خواسته صاحب اپ، بلافاصله با تکمیل پرداخت فقط ردیف واریزی آزاد کنار برود. ماندهٔ اصلی سند بدون تغییر است.
  if(!view&&wdCashPreview(c))return [];
  const rv=wdReviewIndex(),plan=!view&&wdDraftAllocation(c,no,A,rv);
  wdPendL(c,no).forEach(({e,S})=>{const D=dates(PD(e)),dl=esc(payLab(PD(e))||D.fa),depL=rowTool('depGo','open','مشاهدهٔ واریزی',`data-e="${esc(e.id)}"`);
    wdParts(e,S,A).forEach(o=>{const v=`<span class="d6e wdv"><small>${o.t==='s'?'در انتظار تأیید':'رفته برای واریز'}</small><span class="fz"><b${fitS(fmt(o.a))}>${fmt(o.a)}</b></span><i>تومان</i></span>`;
      if(o.t==='s'){const sub=[o.doc?'تسویه با '+esc(o.doc)+' در حساب «'+esc(o.nm)+'»':'تسویه از مشتری · بدون سند دریافت','وضعیت: پرداخت مستقیم به فروشنده · منتظر تأیید',o.tn?'پیگیری '+esc(toFa(o.tn)):'','تاریخ واریز: '+esc(D.fa)].filter(Boolean).join(' · ');
        const z=wdStOf(e.id,String(o.k).slice(1));
        R.push(d6Row({ico:'swap',row:{pat:z?.at,pby:z?.by},phs:wdStPh(z),tag:'<em class="d6k k-wd">در انتظار تأیید</em>',b:esc(o.nm),sub,v,ex:view&&o.tx!=null?rowTool('cuInv','inv',o.doc||'سند مشتری',`data-cu="${esc(o.cu)}" data-tx="${esc(o.tx)}"`):depL,key:'w'+e.id+o.k}));return}
      const sub=['وضعیت: '+String(o.st||'').replace(/ · /g,'، '),'تاریخ واریز: '+esc(D.fa),o.src?'منبع: '+esc(o.src):'',e.iban?'بانک: '+esc((ibanBank(e.iban)||'')+' '+String(e.iban).slice(-4)):'شبا ندارد',e.holder?'صاحب حساب: '+esc(e.holder):''].filter(Boolean).join(' · ');
      const src=entries.find(x=>x.id===o.ent)||e;
      if(rv.has(String(src.id))){
        R.push(d6Row({row:{pat:src.createdAt,pby:src.createdBy},ico:'alert',tag:'<em class="d6k k-wf">نیازمند بررسی</em>',b:'واریزی قبلی · '+dl,sub:'ارسال متوقف است. رسید و مانده را بررسی کنید.',v:v.replace('رفته برای واریز','مبلغ در لیست'),ex:depL,key:'w'+e.id+o.k}));return
      }
      const status=view&&wdBankRow(c,txId,e,src,o);
      R.push(wdSw(e,d6Row({status,row:{pat:src.createdAt,pby:src.createdBy},ico:o.fr?'cal':'clock',phs:o.k!=='r'&&o.ent!=null?wdBkPh(o.ent):[],tag:status?'':o.fr?'<em class="d6k k-wf">در لیست واریز</em>':'<em class="d6k k-wd">در انتظار تأیید</em>',b:'واریز به «'+esc(holdOf(e)||clean(e.name||'')||'مشتری')+'» · '+dl+(o.src?' · '+esc(o.src):''),sub,v:o.fr?v.replace('d6e wdv','d6e wdv wf').replace('رفته برای واریز','تخصیص نخورده · آزاد'):v.replace('رفته برای واریز','تخصیص‌شده'),ex:depL+wdActs(e,o),key:'w'+e.id+o.k})))})});return plan?wdDraftRows(plan,R):R}
/* v106.2: ردیف واریزی سند کشیده می‌شود — «حذف» (مبلغ به روز دیگر همان سند) و «مبلغ و روز» */
const wdSw=(e,h)=>swW(h,{r:remCan()?[['wdAmt','مبلغ و روز','cal','#3b6fd6']]:[],l:[['wdDel','حذف','trash','#d23c48']],data:{e:e.id}});
/* v98.6 (خواسته صاحب اپ: «مانده مستقیم ادیت و تخصیص داده شود»): زیر ردیف واریزی سند دو دکمه — «مبلغ واریزی» (wdAmt) و «انتخاب بانک» (همان پنجره پرداخت، pxUni) */
function wdActs(e,o){if(!o||o.t!=='b')return '';const p=entries.find(z=>z.id===o.ent),un=p&&p.sentBid==null,B=[];
  if(remCan())B.push(rowTool('wdAmt','edit','مبلغ و روز',`data-e="${esc(e.id)}"`));
  if(un&&can('split'))B.push(rowTool('entMove','bank',o.src?'تغییر بانک':'انتخاب بانک',`data-id="${esc(p.id)}"`));
  return B.join('')}
/* ---- v87.7 «مسیر پرداخت» (خواسته صاحب اپ: «مدل خوانا و منطقی که بچه‌ها گیج نشوند؛ هم در حساب و سند، هم در لیست مشتری»)
   یک زبان و یک رنگ در همه جا. بدهی ما به مشتری سه مرحله دارد (واریزشده از مانده کم شده و دیگر اینجا نیست):
   ۱ نرفته به لیست (قرمز) → ۲ در لیست، تخصیص نخورده (بنفش) → ۳ تخصیص‌شده، منتظر واریز (زرد).
   ppParts = عددها؛ ppBar = نوار سه‌رنگ؛ ppLine = یک خط (فوری‌ترین مرحله) برای فهرست؛ ppCard = کارت کامل برای حساب و سند */
const PPS=[['free','f','نرفته به لیست','هنوز واریزی برایش ثبت نشده'],['wf','l','در لیست · تخصیص نخورده','واریزی ثبت شده، بانک انتخاب نشده'],['wa','a','تخصیص‌شده · منتظر واریز','بانک انتخاب شده، منتظر واریز و تأیید']];
function ppParts(R,wp,wa){wp=Math.max(0,Math.round(+wp||0));wa=Math.min(wp,Math.max(0,Math.round(+wa||0)));const tot=Math.max(Math.round(+R||0),wp);return {tot,free:tot-wp,wf:wp-wa,wa}}
function ppBar(p,big){return `<span class="ppb${big?' big':''}" aria-hidden="true">${PPS.map(([k,c])=>p[k]>0?`<i class="p${c}" style="flex-grow:${Math.max(p[k]/p.tot,.06).toFixed(3)}"></i>`:'').join('')}</span>`}
/* v88.0 (خواسته صاحب اپ: «فشرده‌تر با همه داده‌ها»): در فهرست فقط یک خط — هر مرحله یک کلمه + عدد به میلیون؛ نوار = لبه پایین کاشی (بدون ارتفاع) */
const PPL={f:'نرفته',l:'در لیست',a:'تخصیص‌شده'},PPF={l:'در لیست · منتظر تخصیص',a:'تخصیص‌شده · منتظر واریز'},ppM=n=>{n=Math.round(+n||0);return n>=1e6?fmt(Math.round(n/1e5)/10).replace('.','٫')+'م':fmt(n)};
/* v88.1 (خواسته صاحب اپ: «هنوز کمی گیج‌کننده»): همه مانده در یک مرحله = یک جمله کامل بدون عدد؛ چند مرحله = «عدد + کلمه» در قرص‌های سفید */
/* v91.7 (گزارش صاحب اپ: «بخشی از کلمه تخصیص در کادر نیست»): برچسب‌ها هیچ‌وقت بریده نمی‌شوند — پهنای نوشته (به em، از جدول اندازه‌گیری‌شده قلم) در --n می‌نشیند و
   قلم با پهنای کاشی (cqi) جمع می‌شود؛ اگر دو برچسب بلند باشند (nl) در کاشی باریک کلمه کوتاه («لیست»، «تخصیص») و در کاشی خیلی باریک فقط نقطه رنگی + عدد می‌ماند */
const PPSH={f:'نرفته',l:'لیست',a:'تخصیص'},PPE={f:[2.02,2.02],l:[3.5,2.46],a:[5.34,3.43],F:{l:10.45,a:10.57}},ppEm=t=>{let w=0;for(const ch of String(t))w+=/[۰-۹]/.test(ch)?0.56:ch===','?0.26:ch==='٫'?0.45:0.62;return w};
function ppLine(p){const S=PPS.filter(([k])=>p[k]>0),one=S.length===1&&PPF[S[0][1]],f2=v=>(v*1.05).toFixed(2),K=S.length,nn=S.reduce((a,[k])=>a+ppEm(ppM(p[k])),0),fd=K*20+(K-1)*3+2;
  if(one)return `<span class="ppl" style="--n:${f2(PPE.F[S[0][1]])};--fx:22px"><span class="${S[0][1]}"><i></i>${one}</span></span>`;
  if(K>2)return `<span class="ppl n3" style="--n:${f2(nn)};--fx:${K*16+(K-1)*3+2}px">${S.map(([k,c])=>`<span class="${c} n"><i></i>${ppM(p[k])}</span>`).join('')}</span>`;
  const n=nn+S.reduce((a,[k,c])=>a+.27+PPE[c][0],0),ns=nn+S.reduce((a,[k,c])=>a+.27+PPE[c][1],0);
  return `<span class="ppl${n>11.4?' nl':''}" style="--n:${f2(n)};--ns:${f2(ns)};--nn:${f2(nn)};--fx:${K*12+(K-1)*3+2}px;--fd:${fd}px">${S.map(([k,c])=>`<span class="${c}"><i class="d2"></i>${ppM(p[k])} <span class="lg">${PPL[c]}</span><span class="sh">${PPSH[c]}</span></span>`).join('')}</span>`}
const PPC={f:'نرفته به لیست',l:'در لیست',a:'تخصیص‌شده'};/* v87.8 (خواسته صاحب اپ: «فضای زیادی نگیرد»): کارت فشرده — یک خط عنوان، نوار، سه خانه کنار هم */
function ppCard(p,title,extra,cls){return `<div class="ppc${cls?' '+cls:''}"><div class="pph"><b>${title}</b><small>از ${fmt(p.tot)}</small></div>${ppBar(p,1)}<div class="pps">${PPS.map(([k,c])=>`<span class="ppr ${c}${p[k]>0?'':' z'}"><small><i></i>${PPC[c]}</small><b>${p[k]>0?fmt(p[k]):'—'}</b></span>`).join('')}</div>${extra||''}</div>`}
function wdSumHTML(c,no,tot){const E=wdRoots().filter(e=>String(e.wd.cu)===String(c.id)&&(no==null||String(e.wd.no)===String(no)));const s=wdSpl(c,no),sent=s.fr+s.al;if(!sent&&(!E.length||E.every(e=>wdCoverageOf(e)?.left===0)))return '';
  return ppCard(ppParts(tot,sent,s.al),no==null?'مسیر پرداخت مانده حساب':'مسیر پرداخت این سند')}
/* v88.5 قفل‌های ایمنی (بازبینی مسیرها):
   docDelLock = سندی که واریزی در لیست واریز دارد حذف نمی‌شود (قبلاً سند می‌رفت، واریزی در لیست می‌ماند و پول بدون طلب از بانک پرداخت می‌شد)،
   و سندی که با «حواله از واریزی» (m:'dep') یک واریزیِ تأییدشده بانک را پرداخت کرده هم؛ stlBkLock = واریز بانکی این واریزی تأیید شده، پس تسویه‌های مشتری‌اش
   دیگر عوض نمی‌شود (قبلاً مبلغ «واریز شد» بی‌صدا کم و زیاد می‌شد) */
const stlBkLock=e=>{const bi=e&&entBI(e);return !!(bi&&bi.it&&bi.it.st==='ok')};
const STLLK='واریز بانکی این واریزی تأیید شده؛ برای تغییر تسویه، اول تأیید بانک را در لیست واریز بردارید';
/* v88.8 (خواسته صاحب اپ: «با حذف سند، واریزی‌اش هم از لیست واریز حذف شود»): docWdL = واریزی‌های همین سند (با بخش‌های چندمنبعی)؛
   اگر هیچ‌کدام به بانک ارسال نشده و تسویه مشتری ندارد، با حذف سند به سطل بازیابی می‌روند (و با «بازگردانی» برمی‌گردند)؛
   اگر ارسال شده یا تسویه دارد، حذف سند بسته می‌ماند (پول در راه است) */
function docWdL(c,t){if(!c||!t||t.type!=='inv'||t.lk||t.pd||t.bl||t.bd)return [];const W=wdRoots().filter(e=>String(e.wd.cu)===String(c.id)&&String(e.wd.no)===String(t.no)),S=new Map();
  W.forEach(e=>{let F;try{F=famOf(e)}catch(_){F=[e]}[e,...F].forEach(x=>{const z=entries.find(q=>q.id===x.id);if(z)S.set(z.id,z)})});return [...S.values()]}
function docDelLock(c,t){if(!c||!t||t.del||t.type!=='inv'||t.lk||t.pd||t.bl||t.bd)return '';const W=docWdL(c,t);
  if(W.some(e=>entBI(e)||e.sentBid))return 'واریزی این سند به بانک ارسال شده؛ اول ارسال را در لیست واریز برگردانید، بعد سند را حذف کنید';
  if(W.some(e=>(e.settles||[]).length))return 'واریزی این سند تسویه از مشتری دارد؛ اول آن تسویه را بردارید، بعد سند را حذف کنید';
  /* v90.9: سندی که واریزیِ ارسال‌شده به بانک را پرداخت کرده حذف می‌شود — مبلغش «مانده» همان واریزی می‌شود (stlSync)، واریز بانکی دست نمی‌خورد؛ فقط مجوز ساخت مانده لازم است */
  for(const p of t.pays||[]){if(p.m!=='dep')continue;const e=entries.find(z=>String(z.id)===String(p.entId));if(e&&depBkFix(e)&&!remCan())return REMNO}return ''}
/* صفحه مشتری: زیر کارت مانده حساب — کارت مسیر پرداخت + واریزی‌های در راه (هر کدام = باز کردن واریزی) */
// v130.5 خواسته صاحب اپ: جمع در فهرست، سند و شناسه هر واریزی مستقل می‌ماند.
function wdDisplayGroups(rows,byEntry=false,am=AM||allocMap()){
  const groups=[],index=new Map();
  for(const r of rows){
    const cu=r.wd?.cu,day=PD(r),iban=toEn(String(r.iban||'')).replace(/\s/g,'').toUpperCase();
    if(!cu||!Number.isSafeInteger(r.amount)||!r.wd.no||!day||!ibanOk(iban)||r.level===2||r.del||r.sentBid||r.splitOf!=null||r.pcs||r.full||r.settled||r.settles?.length||!(r.amount>0)){
      groups.push([r]);continue
    }
    const a=am.get(r.id);
    if(a?.sent){groups.push([r]);continue}
    const k=JSON.stringify([String(cu),iban,day,byEntry?r.entryDate:'',a?.src||'',a?.rnd||0]);
    if(!index.has(k)){const g=[];index.set(k,g);groups.push(g)}
    index.get(k).push(r)
  }
  return groups.flatMap(g=>g.length>1&&new Set(g.map(r=>String(r.wd.no))).size!==g.length?g.map(r=>[r]):[g])
}
function wdGroupRow(group,draw,account=false,am=AM||allocMap()){
  const r=group[0];if(group.length===1)return draw(r);
  const a=am.get(r.id),value=sum(group),holder=holdOf(r);
  const title=account?holder||'واریز به حساب مشتری':fullName(r);
  const meta=[!account&&holder,ibanBank(r.iban)||r.bankShow||r.bank,'…'+toFa(r.iban.slice(-4)),payLab(PD(r))].filter(Boolean).join(' · ');
  return `<details class="wdgroup"><summary><i>${ic('bank')}</i><span><b>${esc(title)}</b><small>${esc(meta)}</small></span><strong>${fmt(value)} <small>تومان</small></strong>
    <em>${ic('inv')}${fmt(group.length)} فاکتور · ${a?.src?'تخصیص به '+esc(a.src):'تخصیص نخورده'}</em><u>جزئیات ${ic('chev')}</u></summary>
    <div class="wditems">${group.map(x=>account?draw(x):`<div class="wdpart"><div class="wdno">${ic('inv')} فاکتور ${esc(toFa(x.wd.no))}</div>${draw(x)}</div>`).join('')}</div></details>`
}
function wdCuHTML(c){const L=wdPendL(c);if(!L.length)return '';const A=allocMap(),b=cuBal(c);let fr=0,al=0;L.forEach(o=>{let f=0;wdParts(o.e,o.S,A).forEach(q=>{if(q.fr)f+=q.a});o.fr=Math.min(f,o.S.pend);o.al=o.S.pend-o.fr;fr+=o.fr;al+=o.al});
  const V=vMap(),parts=L.map(o=>({...V.get(o.e.id),...o.e,amount:o.S.pend,part:o}));
  const draw=({part:{e,S,fr,al}})=>`<button type="button" class="ppd ${al&&!fr?'a':'l'}" data-act="depGo" data-e="${e.id}"><i></i><b>${fmt(S.pend)}</b><small>سند ${toFa(e.wd.no)} · ${esc(payLab(PD(e))||dates(PD(e)).fa)}</small><em>${al&&fr?'بخشی تخصیص‌شده':al?'تخصیص‌شده':'تخصیص نخورده'}</em>${ic('back').replace('class="i"','class="i flip"')}</button>`;
  const rows=wdDisplayGroups(parts,false,A).map(group=>wdGroupRow(group,draw,true,A)).join('');
  // v138.0 خواسته صاحب اپ، در بررسی حساب مبلغ باز هر سند را نمایش بده.
  if(fr+al>Math.max(0,b.R))return '<div class="rvList">'+L.map(o=>wdReviewRow({...o.e,amount:o.S.pend},{t:{no:o.e.wd.no},net:b.R})).join('')+'</div>';
  return ppCard(ppParts(b.R,fr+al,al),'مسیر پرداخت بدهی',rows)}
/* پنجره تسویه: سطر «رفته برای واریز» زیر عدد مانده */
/* v87.6 (خواسته صاحب اپ): در زمان ارسال به لیست — مانده کل · رفته به لیست · نرفته به لیست */
/* v98.6 (خواسته صاحب اپ: «مانده این فاکتور را برای تخصیص پیشنهاد بده نه کلش، وقتی مانده قبلی تخصیص داده شده بود»):
   مانده آزاد = مانده‌ای که در پنجره تسویه دیده می‌شود − واریزی‌هایی که برای همان مانده رفته‌اند. «کل حساب» (f) همه واریزی‌های مشتری را کم می‌کند
   (قبلاً فقط واریزی همین سند، و در سند تازه هیچ‌کدام → کل مانده دوباره پیشنهاد می‌شد)؛ «این سند» (d) فقط واریزی همین سند؛ «مانده قبلی» (p) بقیه */
const wdPendTg=c=>{if(!c)return 0;const t=typeof ckTg==='function'?ckTg():'f',own=sv&&sv.edit?wdPend(c,sv.edit.no):0;return t==='d'?own:t==='p'?Math.max(0,wdPend(c)-own):wdPend(c)};
// v138.2 خواسته صاحب اپ، در تسویهٔ نقدی فقط واریزی همین سند از پیش‌نمایش کم شود.
function wdCkHTML(cash){
  const c=svCu();if(!c)return '';
  if(cash){
    const target=ckTg(),s=wdSpl(c),other=s.al+s.fr-Number(cash.amount);
    return target!=='d'&&other>0?ppCard(ppParts(ckLeft(),other,s.al),'مسیر پرداخت مانده حساب'):'';
  }
  const preview=wdManualPreview(c);if(preview)return preview;const t=typeof ckTg==='function'?ckTg():'f';if(t==='d'){if(!sv.edit)return '';return wdPend(c,sv.edit.no)?wdSumHTML(c,sv.edit.no,ckLeft()):''}return wdPend(c)?wdSumHTML(c,null,ckLeft()):''}
// v137.1 خواسته صاحب اپ، هیچ مانده‌ای دوبار وارد صف نشود.
const wdFree=()=>{
  const c=svCu();if(!c)return 0;
  const byTarget=-ckRest()-wdPendTg(c), byAccount=svRBal()-wdPend(c);
  return Math.max(0,Math.min(byTarget,byAccount))
};
/* ---- v98.6 واریزی سند همراه سند (خواسته صاحب اپ: «وقتی مبلغ فاکتور ویرایش می‌شود مانده تخصیص‌داده‌شده چیدمان درست داشته باشد که دوباره حذف و تخصیص دوباره نشود؛
   وقتی پرداختی انجام شد و از مانده تخصیص‌داده‌شده کم شد، مانده اصلاح شود؛ مانده مستقیم ادیت و تخصیص داده شود»).
   قاعده: جمع واریزی‌های در راه یک مشتری (wdPend) هرگز از بدهی ما به او (cuBal.R) بیشتر نمی‌شود.
   wdAdj(e,d): مبلغ در راه یک واریزی (ریشه e) را d تومان کم/زیاد می‌کند — فقط بخش‌های ارسال‌نشده؛ کم کردن اول از بخش‌های بی‌بانک (مانده‌ها)،
   بعد بخش‌های بانک‌دار، ریشه آخر؛ بخش صفرشده برداشته می‌شود و اگر کل واریزی صفر شد به سطل بازیافت می‌رود. زیاد کردن روی ریشه (اگر ارسال نشده)
   وگرنه یک «مانده» آزاد (depRemAdd). wd.amt همراهش عوض می‌شود. wdFit بعد از هر ثبت سند (svCommit) این قاعده را برقرار می‌کند؛
   اگر واریزی‌های این سند پیش از ویرایش کل بدهی را پوشانده بودند و بدهی بیشتر شد، واریزی همین سند همان‌قدر بزرگ می‌شود. */
const wdFam=e=>entries.filter(z=>!z.del&&(z.id===e.id||z.splitOf===e.id));
function wdPartRm(id){allParts().forEach(p=>{if(!p.sent&&(p.ids||[]).includes(id)){p.ids=p.ids.filter(z=>z!==id);if(!p.ids.length)delPart(p)}})}
function wdAdj(e,d){d=Math.round(+d||0);if(!e||!e.wd||!d)return 0;const now=ns();
  if(d>0){if(e.sentBid==null){e.amount=(+e.amount||0)+d;e.updatedAt=now;e.updatedBy=who()}else depRemAdd(e,d);e.wd.amt=Math.round((+e.wd.amt||+e.amount||0)+d);memoClear();alloc=null;return d}
  let need=-d,got=0;const F=wdFam(e).filter(z=>z.sentBid==null),al=id=>pkSrcOf(id)?1:0,dead=[];
  const ord=F.filter(z=>z.id!==e.id).sort((a,b)=>al(a.id)-al(b.id)||b.id-a.id);if(F.includes(e))ord.push(e);
  for(const p of ord){if(need<=0)break;const net=depNet(p),root=p.id===e.id;let k=Math.min(net,need);
    /* ریشه بی‌تسویه‌ای که بخش زنده دیگری دارد صفر نمی‌شود (ردیف صفر در لیست)؛ با تسویه مشتری صفرِ خالص یعنی «تسویه کامل» و درست است */
    if(root&&k>=net&&!(e.settles||[]).length&&wdFam(e).some(z=>z.id!==e.id&&!dead.includes(z.id)))k=0;
    if(!(k>0))continue;p.amount=(+p.amount||0)-k;p.updatedAt=now;p.updatedBy=who();need-=k;got+=k;if(!root&&!(depNet(p)>0))dead.push(p.id)}
  dead.forEach(wdPartRm);if(dead.length)entries=entries.filter(z=>!dead.includes(z.id));
  e.wd.amt=Math.max(0,Math.round((+e.wd.amt||0)-got));memoClear();alloc=null;
  if(e.sentBid==null&&!(depNet(e)>0)&&!(e.settles||[]).length&&!wdFam(e).some(z=>z.id!==e.id)){wdPartRm(e.id);trashIds([e.id],'مبلغ سند کم شد')}
  return got}
const wdOwe=c=>{memoClear();return Math.max(0,Math.round(cuBal(c).R||0))};
/* v110.1 (صاحب اپ: «مبلغ واریزی ۳۸۵ بوده، نرم‌افزار خودش کرده ۷۷۰؛ واریزی‌های امروز ۹ میلیارد بوده، شده ۱۸»). ریشه (بازسازی‌شده در scratch dbl/d4):
   خرید دستی ۳۸۵ (سند خودکار + واریزی) و بعد همان خرید دوباره به‌صورت ردیف در همان سند → بدهی سند ۷۷۰ می‌شد و این تابع (v98.6) چون واریزی پیش‌تر
   کل بدهی را پوشانده بود، بی‌صدا واریزی را هم ۷۷۰ می‌کرد (وزن و هر گرم تمام‌شده همان ۱۵٫۲ و ۲۵٫۳ م ماند) → بانک ۷۷۰ می‌پرداخت.
   حالا: (۱) بزرگ شدن واریزی هرگز خودکار نیست — فقط پرسیده می‌شود (wdGrowAsk)، و فقط وقتی کاربر خودش همین سند را ویرایش کرده (نه سندهای خودکار docMake
   یا کارهای پس‌زمینه)، به اندازه افزایش بدهی خود همین سند (o.dR) و نه بیشتر از بدهی خود سند (o.own)؛ (۲) کوچک شدن (بدهی کمتر از واریزی) مثل قبل خودکار است
   چون جلوی پرداخت اضافه را می‌گیرد؛ (۳) ردیف تکراری پیش از ثبت هشدار می‌گیرد (xrDupOf در 15zz-warn) */
function wdFit(c,no,R0,D0,o){o=o||{};if(!c||c.grp==='بانک')return '';const L=wdPendL(c);if(!L.length)return '';const R1=wdOwe(c),D=L.reduce((s,o)=>s+o.S.pend,0);let msg='';
  // v138.2 خواسته صاحب اپ، ردیف آزادِ تسویه‌شده قبلاً از جمع کنار رفته؛ با کاهش ماندهٔ حساب، ردیف محافظت‌شده را پاک نکن.
  if(D>R1&&no!=null&&o.own===0&&L.some(q=>String(q.e.wd.no)===String(no))&&
    c.txs?.some(t=>!t.del&&t.type==='inv'&&String(t.no)===String(no)&&t.pays?.some(p=>wdDirectPay(p)&&+p.amount<0)&&txD(t).r===0))
    return 'واریزی این سند نیاز به بررسی دارد. مبلغ فهرست تغییر نکرد';
  // مغایرت از قبل موجود را با کم کردن یا حذف واریزی دیگری اصلاح نکن.
  if(D>R1&&D0>Math.max(0,R0))return 'مغایرت قبلی حساب و لیست واریز باقی است. مبلغ واریزی تغییر نکرد';
  if(D>R1+1){if(!remCan())return 'واریزی‌های در راه این حساب '+fmt(D-R1)+' تومان از مانده بیشتر است؛ حساب شما اجازه تغییر واریزی ندارد';
    let need=D-R1;const O=L.slice().sort((a,b)=>(String(b.e.wd.no)===String(no))-(String(a.e.wd.no)===String(no))||b.e.id-a.e.id);
    // v138.9 خواسته صاحب اپ، ماندهٔ پس از حواله از اصل خرید محاسبه می‌شود.
    // کم کردن از اصل واریزی، تطبیق حواله را می‌شکند. تا رفع مغایرت، wdReviewIndex ارسال را متوقف می‌کند.
    for(const o of O){
      if(need<=0)break;
      if(wdCoverageOf(o.e)?.covered>0){msg='مبلغ واریزی دارای حواله تغییر نکرد. ارسال تا بررسی مانده متوقف شد';break}
      need-=wdAdj(entries.find(z=>z.id===o.e.id),-Math.min(need,o.S.pend))}
    if(!msg)msg=need>0?'واریزی در راه '+fmt(need)+' تومان از مانده بیشتر است (بخش ارسال‌شده عوض نمی‌شود)':'واریزی در لیست '+fmt(D-R1)+' تومان کم شد · '+fmt(R1)+' تومان مانده'}
  else if(no!=null&&!o.auto&&o.dR>0&&D0>0&&D0>=Math.max(0,R0)-1&&R1>Math.max(0,R0)&&remCan()){const own=L.filter(q=>String(q.e.wd.no)===String(no)),op=own.reduce((s,q)=>s+q.S.pend,0),add=Math.min(R1-D,o.dR,Math.max(0,(o.own||0)-op));
    if(own.length&&add>0){const eid=own[own.length-1].e.id;setTimeout(()=>wdGrowAsk(c.id,no,eid,add),window.__wauto?700:350)}}
  if(msg){saveE();saveD();memoClear();alloc=null;logA('split','هماهنگی واریزی با مانده سند',cuName(c)+' | سند '+toFa(no)+' | '+msg)}return msg}
/* پرسش: بدهی همین سند بیشتر شد، به واریزی در راهش اضافه شود؟ پیش‌فرض «نه» (مانده «نرفته به لیست» قرمز دیده می‌شود و هر وقت خواستید با «واریز به مشتری» یا «مبلغ و روز» می‌رود) */
function wdGrowAsk(cu,no,eid,add){const c=custs.find(z=>String(z.id)===String(cu)),e=entries.find(z=>z.id===eid&&!z.del);if(!c||!e||!e.wd)return;const S=wdState(e);
  askWarn({kind:'info',ico:'info',t:'بدهی سند '+esc(toFa(no))+' '+fmt(add)+' تومان بیشتر شد',h:'واریزی این سند الان <b>'+fmt(S.pend)+'</b> تومان است. این '+fmt(add)+' تومان هم به همان واریزی اضافه شود (مبلغی که بانک می‌پردازد بیشتر می‌شود)؟<small>اگر ردیفی را دو بار زده‌اید (مثلاً همان خرید دستی)، «نه» را بزنید و ردیف تکراری را از سند پاک کنید.</small>',
    ok:'نه، اضافه نشود',goT:'بله، '+fmt(add)+' به واریزی',go:()=>{const x=entries.find(z=>z.id===eid&&!z.del);if(!x)return;const got=wdAdj(x,add);saveE();saveD();memoClear();alloc=null;
      logA('split','هماهنگی واریزی با مانده سند',cuName(c)+' | سند '+toFa(no)+' | واریزی '+fmt(got)+' تومان بیشتر شد (با تأیید)',{ids:[x.id]});render();toast('واریزی '+fmt(got)+' تومان بیشتر شد')}})}

/* ---------- فرم واریز ---------- */
let WD=null;
// v132.3 خواسته صاحب اپ، مشخصات یک شبا با هم انتخاب می‌شوند؛ مبلغ و روز واریز ثابت می‌مانند.
function wdRecipient(c,o){
  const holder=o?ibHold(o,c):clean(c.name||''),h=hnz(holder),own=h===hnz(cuName(c));
  const hnid=dg(o?.ni||(own?c.nid:'')||'');
  return {iban:o?.d||'',holder,card:dg(o?.cd||'').slice(0,16),hnid,hnA:hnid?1:0,hnF:h,from:o?o.past?'p':o.pf?'c':'e':''}
}
function wdBank(c){
  if(c.grp==='بانک')return c.bk?.iban?{d:ibD(c.bk.iban),h:c.bk.holder,cd:c.bk.card,ni:c.bk.nid,pf:1}:null;
  const L=cibAllowed(c)?cuIbL(c).filter(cibValid):[];
  const saved=L.find(o=>o.d===ibD(c.bk?.iban));
  return saved?{...saved,pf:1}:L[0]
}
// v133.2 خواسته صاحب اپ، ورودی مستقل شبا و تسویه
function wdOpen(iban,ibanFrom){const c=svCu();if(!c)return;const free=wdFree();if(!free){toast('برای این حساب ماندهٔ آزاد قابل واریز وجود ندارد',true);return}
  const o=iban===undefined?wdBank(c):iban?cibHistory(c).find(z=>z.d===iban&&cibValid(z)):null;
  if(iban&&!o)return toast('شبای انتخاب‌شده دیگر در حساب مشتری نیست',true);
  WD={cu:c.id,amount:free,max:free,...wdRecipient(c,o),pay:payDef(),tg:CK&&CK.tg,unit:CK?.unit,ibanFrom,top:$('sheet').scrollTop};
  wdShow()}
function wdRead(){if(!WD)return;const g=id=>{const e=$(id);return e?e.value:undefined};if($('wdA'))WD.amount=num(g('wdA'));if($('wdI'))WD.iban=dg(g('wdI')).slice(0,24);if($('wdK'))WD.card=dg(g('wdK')).slice(0,16);if($('wdH'))WD.holder=clean(g('wdH')||'');if($('wdM'))WD.hnid=toEn(g('wdM')).replace(/\D/g,'')}
function wdShow(){const c=svCu();if(!c||!WD)return;if(WD.hnA&&hnz(WD.holder||'')!==WD.hnF){WD.hnid='';WD.hnA=0}/* v125.6: کد ملی خودکار مال صاحب حساب قبلی بود */const no=sv.edit?sv.edit.no:invNext(),T=wdDocInfo(c);
  sheet(`<div class="wdw"><div class="sh-h"><div><b>واریز به مشتری</b><small class="shsub">${esc(cuName(c))} · مانده به لیست واریزی می‌رود</small></div><button class="x" data-act="wdBack" aria-label="بازگشت">×</button></div>
  ${WD.notice?`<div class="wdMismatch" role="alert"><strong>${ic('alert')} واریزی ارسال نشد</strong><small>${esc(WD.notice)}</small></div>`: ''}
  <div class="px8a wdam2"><small>مبلغ واریز</small><label class="px8i"><input id="wdA" class="ltr" inputmode="numeric" value="${WD.amount?Number(WD.amount).toLocaleString('en-US'):''}" autocomplete="off" aria-label="مبلغ واریز"><i>تومان</i></label><div class="px8l">مانده آزاد <b class="n">${fmt(WD.max)}</b> تومان</div></div>${sv.edit&&wdPend(c,sv.edit.no)?wdSumHTML(c,sv.edit.no,WD.max+wdPend(c,sv.edit.no)):''}
  <div class="f6 bzf6 wdf6">${(()=>{const sec=(ico,t,x)=>`<div class="c9h"><span class="c9hi">${ic(ico)}</span><b>${t}</b>${x||''}</div>`;/* v76.2 (خواسته صاحب اپ): مثل فرم خرید دستی — بخش‌های عنوان‌دار با ردیف‌های یک‌خطی در کارت */
    return sec('bank','حساب بانکی مشتری',(WD.from==='c'?'<i>از مشخصات مشتری</i>':WD.from==='e'?'<i>از واریزی قبلی</i>':WD.from==='p'?'<i>مشخصات قبلی</i>':''))+wdIbHistory(c)+(typeof cdsBtns==='function'?(cdsWarm(),cdsBtns()):'')+'<div class="cdss" id="cdsS" hidden></div>'
    +`<div class="f6g"><div class="f6r wdibr"><label for="wdI">شبا</label><div class="f6i ibin"><input id="wdI" inputmode="numeric" value="${esc(ibanGroups(WD.iban))}" placeholder="۲۴ رقم" autocomplete="off" enterkeyhint="next"><span class="ibir">IR</span></div><span class="wdLogo" id="wdIb"></span><small class="eh" id="wdIv"></small></div>
    ${f6Row('wdK','کارت',grp4(WD.card),{ltr:1,im:'numeric',ph:'۱۶ رقم · اختیاری',hint:1})}${f6Row('wdH','صاحب حساب',WD.holder,{ph:'نام صاحب حساب',hint:1})}${f6Row('wdM','کد ملی صاحب حساب',WD.hnid||'',{ltr:1,im:'numeric',ph:'۱۰ رقم · اختیاری',hint:1,last:1})}</div>`
    +sec('cal','تاریخ واریز')+`<div class="f6g"><button class="bzdate wdd" data-act="wdCal">${ic('cal')}<span><b>${esc(payLab(WD.pay))}</b><small>${esc(dates(WD.pay).wd+' '+dates(WD.pay).fa)}</small></span>${ic('chev')}</button></div>`})()}</div>
  <div class="bzrev wdrev"><div><small>شماره فاکتور</small><b>${toFa(no)}</b></div>${T.w?`<div><small>وزن طلا</small><b>${wFmt(T.w)} <i>گرم</i></b></div>`:''}${T.ppg?`<div><small>هر گرم تمام‌شده</small><b>${fmt(T.ppg)} <i>تومان</i></b></div>`:''}${T.items.filter(x=>x.k!=='طلا').map(x=>`<div><small>${esc(x.k+(x.t?' '+x.t:''))}</small><b>${x.q?esc(toFa(x.q))+' · ':''}${fmt(x.amt)}</b></div>`).join('')}</div>
  <button class="xgo wdgo" data-act="wdSave">${ic('check')} ارسال</button>
  <button class="lnk ckback" data-act="wdBack">بازگشت به ${WD.ibanFrom?'حساب‌های بانکی':'تسویه'}</button></div>`);wdBind()}
// v133.1 خواسته صاحب اپ، ملاک مبلغ همین واریز و کد ملی صاحب حساب مقصد است.
const wdNeedId=amount=>Math.round(+amount)>1000000000;
function wdCheckNid(amount,submit=false){
  const M=$('wdM'),hint=$('wdMv'),need=wdNeedId(amount);
  const v=M?dg(M.value):WD?.hnid||'',ok=nidOk(v),bad=!ok&&(need||!!v);
  if(!M||!hint)return !bad;
  const row=M.closest('.f6r'),show=bad&&(submit||v.length>=10||M.getAttribute('aria-invalid')==='true');
  M.required=need;M.placeholder=need?'۱۰ رقم':'۱۰ رقم · اختیاری';
  M.setAttribute('aria-describedby','wdMv');M.setAttribute('aria-invalid',String(show));
  row.classList.toggle('wdNidReq',need);row.classList.toggle('wdNidBad',show);
  hint.setAttribute('aria-live','polite');hint.className='eh'+(show?' bad':ok?' ok':'');
  hint.textContent=ok?'کد ملی معتبر است':show?(v?(v.length===10?'کد ملی صاحب حساب معتبر نیست':'کد ملی باید ۱۰ رقم باشد'):'برای واریز بالای ۱ میلیارد تومان کد ملی را وارد کنید'):v?toFa(v.length)+' از ۱۰ رقم':need?'برای واریز بالای ۱ میلیارد تومان الزامی است':'';
  if(submit&&bad){M.focus({preventScroll:true});row.scrollIntoView({block:'center',behavior:'auto'})}
  return !bad
}
function wdBind(){const A=$('wdA'),I=$('wdI'),K=$('wdK'),h=(id,t,c)=>{const o=$(id);if(o){o.textContent=t;o.className='eh'+(c?' '+c:'')}};
  if(A){selOnFocus(A);A.oninput=()=>{const v=num(A.value);A.value=v?v.toLocaleString('en-US'):'';wdCheckNid(v)}}
  if(I){I.oninput=()=>{const v=dg(I.value).slice(0,24);I.value=ibanGroups(v);const bb=$('wdIb'),b5=v.length>=5?BANKS[v.slice(2,5)]||'':'';if(bb)bb.innerHTML=b5?bankBadge(b5,'lg')+'<span>'+esc(b5)+'</span>':'';
    if(!v){h('wdIv','بدون شبا هم می‌رود، اما در لیست واریزی خطادار علامت می‌خورد');return}if(v.length<24){h('wdIv',toFa(v.length)+' از ۲۴ رقم');return}if(!ibanOk('IR'+v)){h('wdIv','شماره شبا اشتباه است','bad');return}h('wdIv','شماره شبا معتبر است · در مشخصات مشتری ذخیره می‌شود','ok')};I.oninput()}
  if(K){K.oninput=()=>{const v=dg(K.value).slice(0,16);K.value=grp4(v);h('wdKv',!v?'':v.length<16?toFa(v.length)+' از ۱۶ رقم':luhn(v)?'معتبر':'رقم کنترلی نمی‌خواند',v.length===16?(luhn(v)?'ok':'bad'):'')};if(K.value)K.oninput()}
  {const M=$('wdM'),H=$('wdH');if(M){M.oninput=()=>{M.value=dg(M.value);WD.hnid=M.value;WD.hnA=0;wdCheckNid(num(A.value))};wdCheckNid(WD.amount)}
    /* اسم صاحب حساب عوض شد و کد ملی خودکار پر شده بود = کد ملی آدم دیگری؛ پاک می‌شود */
    if(H&&M)H.addEventListener('input',()=>{if(WD&&WD.hnA&&hnz(clean(H.value||''))!==WD.hnF){WD.hnA=0;WD.hnid='';M.value='';wdCheckNid(num(A.value))}})}
  ['wdA','wdI','wdK','wdH','wdM'].forEach((id,i,L)=>{const el=$(id);if(el)el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const n=$(L[i+1]);if(n)n.focus();else el.blur()}})})}
/* اقلام واریزی مثل پنجره خرید: طلا (وزن، هر گرم)، سکه و ارز؛ وزن کل و هر گرم تمام‌شده */
function wdDocInfo(c){const X=(sv&&sv.xr)||[],rate=sv?sv.rate:0,items=[];let gw=0,ga=0;
  X.forEach(x=>{if(x.t!=='buy')return;const C=xrCalc(x,rate);if(!C.amount)return;if(x.a==='gold'){if(!x.pul){gw+=C.n;ga+=C.amount}items.push({k:'طلا',t:x.cat&&x.cat!=='متفرقه'?x.cat:'',q:x.pul?'':String(C.n),r:C.pg,amt:C.amount})}else{const A=XA[x.a]||{t:x.a,k:'c'};items.push({k:A.k==='f'?(A.s==='دلار'?'دلار':A.s==='یورو'?'یورو':'سایر'):'سکه',t:A.k==='f'?'':A.s||A.t,n:A.k==='f'&&A.s!=='دلار'&&A.s!=='یورو'?A.t:undefined,q:String(C.n),r:C.pg,amt:C.amount})}});
  gw=Math.round(gw*1000)/1000;return {items,w:gw,ppg:gw?Math.round(ga/gw):0}}
// v133.2 خواسته صاحب اپ، بازگشت از تقویم مبلغ و مشخصات واردشده را نگه می‌دارد.
ACT.wdBack=()=>{
  if(!WD||!$('wdA'))return;
  if($('wdPast')&&!$('wdPast').hidden){ACT.wdHis();return}
  // v140.2 خواسته صاحب اپ، بازگشت از واریز به همان نوع مانده.
  const {tg,unit,top,ibanFrom}=WD;WD=null;
  if(ibanFrom&&cuTop()?.draft===sv){closeSheet();leaveTo();return}
  ckOpen(tg,unit);$('sheet').scrollTop=top||0
};
ACT.wdCal=()=>{
  if(!WD)return;wdRead();
  const draft=WD,top=$('sheet').scrollTop,open=$('wdPast')&&!$('wdPast').hidden,q=$('wdQ')?.value;
  const resume=iso=>{
    if(WD!==draft||cur!=='sell')return;
    if(iso)WD.pay=iso;
    wdShow();
    if(open&&$('wdQ')){ACT.wdHis();$('wdQ').value=q||'';$('wdQ').oninput()}
    $('sheet').scrollTop=top
  };
  openCal(WD.pay||payDef(),resume,{title:'تاریخ واریز',sub:'واریز مانده به حساب مشتری',onBack:resume})
};
/* v113.6 (صاحب اپ: «بعد از تخصیص واریزی به روز خاص باید خود سند را بیاورد که بتوانم پرینت بگیرم، نه پنجره ثبت را»):
   وقتی بعد از «واریز به حساب مشتری» از همان جعبه حساب (این سند / کل حساب / مانده قبلی) دیگر پولی نمانده و طلا/سکه/ارزی هم باز نیست،
   سند ثبت می‌شود و صفحه خود سند (با دکمه چاپ) باز می‌شود؛ اگر چیزی مانده، مثل قبل پنجره تسویه برمی‌گردد */
function wdAllGone(tg){try{const C0=CK;CK={...(C0||{}),tg};let fr,L;try{fr=wdFree();L=svBalL()}finally{CK=C0}if(fr>1)return false;const j=tg==='p'?1:tg==='d'||!svCu()?2:3;
  return !(L||[]).some(z=>z[0]!=='r'&&Math.abs(+z[j]||0)>1e-6)}catch(e){return false}}
function svGoDoc(){const c=svCu(),no=sv&&sv.edit&&sv.edit.no;if(!c||no==null){svFinish();return}svAuto('leave');
  const t=(c.txs||[]).filter(x=>!x.del&&x.type==='inv'&&String(x.no)===String(no)).pop();custId=c.id;PARENT.cust=c.grp==='بانک'?'banks':'custs';navBack=true;go('cust');
  if(!t)return;invOpen(c.id,t.id);setTimeout(()=>toast(invTitle(t)+' ثبت شد · واریزی رفت به لیست','','چاپ فاکتور',()=>{if(cur==='inv'&&ACT.invPrint)ACT.invPrint()}),200)}
function wdAmountCurrent(request){
  const before=CK;
  let free;
  try{CK={...(before||{}),tg:WD.tg};free=Math.round(wdFree())}finally{CK=before}
  if(!Number.isSafeInteger(free)||free<=0){toast('واریزی ارسال نشد. ماندهٔ آزاد وجود ندارد',true);return false}
  if(free!==WD.max){
    WD.amount=Math.min(request,free);WD.max=free;
    WD.notice='مانده تغییر کرد. مبلغ قبلی '+fmt(request)+' تومان بود. مبلغ را دوباره بررسی کنید و ارسال را بزنید.';
    wdShow();return false
  }
  return request<=free
}
// v138.5 خواسته صاحب اپ، یک مسیر مشترک ساخت واریزی پس از کنترل مانده و تأیید قیمت
function wdAppend(c,X,WD){
  const no=sv.edit.no,T=wdDocInfo(c),now=new Date().toISOString(),iban=WD.iban?'IR'+WD.iban:'',cn=clean(stripName(c.name||cuName(c)).replace(/[(（][^)）]*[)）]/g,' ')),holder=clean(WD.holder||''),name=cn||holder;/* v87.0 (خواسته صاحب اپ: «نام مشتری و صاحب حساب جدا و درست»): نام واریزی = مشتری، صاحب حساب جدا در holder (متن بانک با accName همان صاحب حساب را می‌نویسد) *//* v81.2 (خواسته صاحب اپ: «نام واریزی باید درست شود»): نام واریزی = صاحب حساب بانکی (کسی که پول به حسابش می‌رود)، وگرنه نام مشتری بدون توضیح داخل پرانتز؛ پیوند به مشتری در wd.cu می‌ماند */
  /* مشخصات بانکی مشتری: خودکار ذخیره می‌شود (دفعه بعد پر است) */
  const hni=WD.hnid&&nidOk(WD.hnid)?WD.hnid:'',hOwn=!holder||hnz(holder)===hnz(cn);
// v131.4 خواسته صاحب اپ، اطلاعات واریزی جای مشخصات ثبت‌شدهٔ بانک مغازه ننشیند
  // v132.3 خواسته صاحب اپ، نگهداری سابقه فقط هنگام ثبت نهایی واریز
  if(c.grp!=='بانک'&&(iban||WD.card)){cibRemember(c,iban);c.bk={iban,card:WD.card||'',holder:holder||cn,at:now};if(hni)c.bk.nid=hni;c.updatedAt=now;saveCu()}
  /* v125.6: صاحب حساب خود مشتری است و حساب کد ملی ندارد = همین کد ملی در حساب مشتری هم می‌نشیند (روی کد ملی قبلی نمی‌نویسد) */
  if(hni&&hOwn&&!toEn(c.nid||'')&&!cuIdentityHit(c.id,'nid',hni)){c.nid=hni;c.updatedAt=now;saveCu()}
  if(dateVal!==todayISO()){dateVal=todayISO();}
  // v133.8 خواسته صاحب اپ، ساعت ایجاد واریزی در خود ردیف می‌ماند.
  const ne={id:nid++,createdAt:now,name,title:c.title||'',phone:toEn(c.phone||''),nid:toEn(c.nid||''),...(hni?{hnid:hni}:{}),code:String(no),weight:T.w?String(T.w):'',amount:X,ppg:T.ppg,items:T.items.map(x=>({...x})),iban,card:WD.card||'',bank:'',holder:holder&&hnz(holder)!==hnz(cn)?holder:'',payDate:WD.pay||payDef(),kind:'buy',settles:[],wd:{cu:c.id,no,amt:X},entryDate:todayISO(),createdBy:who(),updatedBy:who(),updatedAt:now};
  entries.push(ne);saveE();alloc=null;logA('add','ثبت واریزی (مانده سند)',name+' | سند '+toFa(no)+' | '+fmt(X)+' تومان | واریز '+dates(ne.payDate).fa,{ids:[ne.id],after:pick(ne)});
  return ne
}
ACT.wdSave=()=>{wdRead();const c=svCu();if(!c||!WD)return;if(WD.cu!=null&&String(WD.cu)!==String(c.id))return toast('مشتری تغییر کرده است، فرم واریز را دوباره باز کنید',true);let X=Math.round(+WD.amount||0);if(typeof ckFreeze==='function')ckFreeze();
  if(!X){toast('مبلغ واریز را بنویسید',true);$('wdA').focus();return}if(X>WD.max){toast('مبلغ از مانده آزاد ('+fmt(WD.max)+') بیشتر است',true);$('wdA').focus();return}
  if(WD.iban&&(WD.iban.length!==24||!ibanOk('IR'+WD.iban))){toast('شماره شبا درست نیست',true);$('wdI').focus();return}
  if(!wdCheckNid(X,true)||!wdAmountCurrent(X))return;
  const issues=docReviewIssues(),old=docReviewOld();
  if(issues.length||old||sv.reviewHold){
    const err=svErr(true);
    if(err)return toast(err,true);
    if((quoteOnly(issues)||!issues.length&&quoteOnly(old?.issues))&&(!old||quoteOnly(old.issues))&&(isAdmin()||quoteStaff()))
      return quoteDialog({draft:sv,transfer:WD});
    return toast('ابتدا سند را در بخش اصلاح بررسی کنید',true)
  }
  // اول سند ثبت شود تا شماره‌اش قطعی باشد. در واریز ماندهٔ قبلی، سند خالی مجاز است (v81.6).
  if(!sv.edit||svSig()!==sv.sig0){if(!svRows()&&!sv.edit){const R=svCommit();sv.edit=svEditRef(R.t);sv.sig0=svSig();svKeep();TITLES.sell='ویرایش سند '+toFa(R.t.no)}else{const er=svErr();if(er){toast('اول سند را کامل کنید: '+er,true);return}svAuto('bg')}}
  if(!sv.edit){toast('سند ثبت نشد؛ دوباره امتحان کنید',true);return}
  if(!wdAmountCurrent(X))return;
  const ne=wdAppend(c,X,WD),iban=ne.iban;
  const source=cuTop();
  if(WD.ibanFrom&&source?.draft===sv){svtKeepOld(source.old);delete source.old;delete source.draft;delete source.iban}
  const {tg,unit}=WD;WD=null;/* v81.7: اول خود دکمه «✓ ارسال شد» می‌شود، بعد پنجره تسویه (WD=null جلوی ثبت دوباره را می‌گیرد) */{const B=document.querySelector('#sheet .sh-h .xtop');if(B&&typeof btnOk==='function')btnOk(B,'ارسال شد')}setTimeout(()=>{render();if(wdAllGone(tg))svGoDoc();else ckOpen(tg,unit)},RM()?0:650);toast(fmt(X)+' تومان رفت به لیست واریزی '+(payLab(ne.payDate)||dates(ne.payDate).fa)+(iban?'':' (بدون شبا؛ خطادار)'),!iban,'دیدن واریزی',()=>ACT.depGo({e:ne.id}))};
ACT.svWdRow=()=>toast('این ردیف از تأیید واریزی در بانک ساخته شده؛ برای تغییر، خود واریزی را عوض کنید')

/* ---- v98.6 پنجره «مبلغ واریزی» (wdAmt): مبلغ در راه یک واریزی سند را مستقیم عوض می‌کند (wdAdj) — سقف = بدهی ما − واریزی‌های دیگر، کف = بخش ارسال‌شده و تسویه‌های در انتظار */
let WA=null;
function waInfo(){const e=WA&&entries.find(z=>z.id===WA.e);if(!e||!e.wd)return null;const c=custs.find(z=>String(z.id)===String(e.wd.cu));if(!c)return null;const S=wdState(e),cur=S.pend,P=wdParts(e,S);
  const lock=P.reduce((a,q)=>a+(q.t==='s'||(q.ent!=null&&(entries.find(z=>z.id===q.ent)||{}).sentBid!=null)?q.a:0),0),owe=wdOwe(c),oth=Math.max(0,wdPend(c)-cur),max=Math.max(cur,owe-oth);return {e,c,cur,lock,owe,oth,max}}
function waRes(){const I=waInfo();if(!I)return '';const X=WA.v===''?null:+WA.v;
  if(X==null)return `<div class="bf3d n"><span class="bf3di">${ic('edit')}</span><span class="tx"><b>مبلغ را بزنید</b><small>بدهی ما ${fmt(I.owe)}${I.oth?' · واریزی‌های دیگر '+fmt(I.oth):''}</small></span></div>`;
  if(X>I.max)return `<div class="bf3d r"><span class="bf3di">${ic('x')}</span><span class="tx"><b>بیشتر از مانده آزاد</b><small>حداکثر ${fmt(I.max)} تومان</small></span></div>`;
  if(X<I.lock)return `<div class="bf3d r"><span class="bf3di">${ic('x')}</span><span class="tx"><b>کمتر از بخش ارسال‌شده</b><small>حداقل ${fmt(I.lock)} تومان (ارسال‌شده یا تسویه در انتظار)</small></span></div>`;
  const d=X-I.cur;if(!d)return `<div class="bf3d ok"><span class="bf3di">${ic('check')}</span><span class="tx"><b>بدون تغییر</b><small>${fmt(I.cur)} تومان در لیست</small></span></div>`;
  return `<div class="bf3d ${d>0?'g':'r'}"><span class="bf3di">${ic(d>0?'dIn':'dOut')}</span><span class="tx"><b>${d>0?'به واریزی اضافه می‌شود':(X?'از واریزی کم می‌شود':'واریزی برداشته می‌شود')}</b><small>${X&&I.owe-I.oth-X>0?'از بدهی '+fmt(I.owe-I.oth-X)+' تومان آزاد می‌ماند':'کل بدهی در لیست واریز'}</small></span><em data-v="${Math.abs(d)}">${d>0?'+':'−'}${fmt(Math.abs(d))}</em></div>`}
function waHTML(){const I=waInfo();if(!I)return '';const v=WA.v===''?'':Number(WA.v).toLocaleString('en-US');
  return `<div class="sh-h"><div><b>مبلغ واریزی</b><small class="shsub">${esc(cuName(I.c))} · سند ${toFa(I.e.wd.no)} · الان ${fmt(I.cur)} تومان</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="bf3 bf4"><div class="ckcl">چقدر از بدهی به لیست واریز برود؟</div>
  <div class="ckbg"><label class="ckbig"><input id="waA" class="ltr" inputmode="numeric" value="${v}" placeholder="${fmt(I.cur)}" autocomplete="off" enterkeyhint="done" aria-label="مبلغ واریزی"><i>تومان</i></label>
  <div class="ckq"><button type="button" data-act="waQ" data-v="${I.max}">کل مانده آزاد · ${fmt(I.max)}</button>${I.lock?`<button type="button" data-act="waQ" data-v="${I.lock}">فقط ارسال‌شده · ${fmt(I.lock)}</button>`:''}</div></div>
  <div id="waL">${waRes()}</div>
  <button type="button" class="xgo" data-act="waSave">${ic('check')} ثبت</button></div>`}
function waBind(f){const A=$('waA');if(!A)return;selOnFocus(A);A.oninput=()=>{const n=num(A.value);A.value=n?n.toLocaleString('en-US'):/\d/.test(toEn(A.value))?'0':'';WA.v=A.value===''?'':n;const L=$('waL');if(L)L.innerHTML=waRes()};A.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();A.blur()}};if(f)sheetFocus(A)}
/* v106.2: «مبلغ و روز واریز» = پنجره زمان‌بندی همه واریزی‌های همین سند (wsOpen، 15zz-zwsched) */
ACT.wdAmt=d=>{if(!remCan()){toast(REMNO,true);return}const e=entries.find(z=>String(z.id)===String(d.e));if(!e||!e.wd)return;wsOpen(e.wd.cu,e.wd.no)};
ACT.waQ=d=>{if(!WA)return;WA.v=+d.v;$('sheet').innerHTML=waHTML();waBind()};
ACT.waSave=()=>{const I=waInfo();if(!I)return;const X=WA.v===''?I.cur:Math.round(+WA.v);if(X>I.max){toast('حداکثر '+fmt(I.max)+' تومان',true);return}if(X<I.lock){toast('حداقل '+fmt(I.lock)+' تومان (بخش ارسال‌شده)',true);return}
  const d=X-I.cur;if(!d){WA=null;closeSheet();return}const got=wdAdj(I.e,d);saveE();saveD();logA('split','ویرایش مبلغ واریزی سند',fullName(I.e)+' | سند '+toFa(I.e.wd.no)+' | '+fmt(I.cur)+' ← '+fmt(I.cur+(d>0?got:-got))+' تومان',{ids:[I.e.id]});
  WA=null;closeSheet();const v=$('view'),y=v?v.scrollTop:0;render();if(v)v.scrollTop=y;toast(d>0?'واریزی '+fmt(got)+' تومان بیشتر شد':got>=-d?'واریزی '+fmt(got)+' تومان کم شد':'فقط '+fmt(got)+' تومان کم شد (بخش ارسال‌شده عوض نمی‌شود)')};

// محاسبهٔ وضعیت از سند و وضعیت زندهٔ واریزها، بدون ذخیره یا پاک کردن مبلغ.
function wdReviewIndex(){
  const rev=new Map(), people=new Map(custs.filter(c=>!c.del).map(c=>[String(c.id),c]));
  const totals=new Map(), docs=new Map(), open=[], bi=wdBankLookup(),fm=famIdx();
  for(const e of wdRoots()){
    if(e.splitOf!=null)continue;
    const s=wdState(e,fm.get(e.id)||[e],bi);if(!s.pend)continue;
    const cu=String(e.wd.cu),key=cu+'/'+e.wd.no;
    totals.set(cu,(totals.get(cu)||0)+s.pend);docs.set(key,(docs.get(key)||0)+s.pend);
    open.push({e,s,cu,key})
  }
  const isolated=new Map(), checks=[];
  for(const {e,s,cu,key} of open){
    const c=people.get(cu), matches=c?.txs?.filter(t=>t&&!t.del&&!t.draft&&t.type==='inv'&&String(t.no)===String(e.wd.no));
    if(matches?.length!==1){
      const reason={missing:true,root:e,t:{no:e.wd.no,pays:[]},amount:s.pend,net:null};
      for(const row of fm.get(e.id)||[e])rev.set(String(row.id),reason);
      isolated.set(cu,(isolated.get(cu)||0)+s.pend);continue
    }
    const t=matches[0];
    const balance=Math.round(cuBal(c).R),gross=Math.round(txD({...t,pays:[]}).r),net=Math.round(txD(t).r);
    const manual=(t.pays||[]).filter(p=>p.m==='nm'&&pAmt(p)<0).reduce((a,p)=>a-Math.round(pAmt(p)),0);
    // v138.9 خواسته صاحب اپ، در سابقهٔ ناسازگار، مبلغ کم‌شده را دوباره به عنوان سهم بانک پیشنهاد نکن.
    const broken=manual>0&&String(t.wdMatch?.entry)===String(e.id)&&+t.wdMatch.left===net&&
      net>0&&s.amt<net&&!wdCoverageOf(e)&&!e.settles?.length&&e.sentBid==null&&
      (fm.get(e.id)||[]).length===1;
    const over=broken||gross>0&&docs.get(key)>Math.max(0,net);
    if(over)isolated.set(cu,(isolated.get(cu)||0)+s.pend);
    checks.push({cu,e,s,c,t,balance,gross,net,manual,over});
  }
  for(const {cu,e,s,c,t,balance,gross,net,manual,over} of checks){
    if(!over&&totals.get(cu)-(isolated.get(cu)||0)<=Math.max(0,balance))continue;
    const review={c,t,balance,gross,net,manual,amount:s.pend,done:s.done,root:e};
    for(const z of fm.get(e.id)||[e])if(!z.full&&bi(z)?.it?.st!=='ok')rev.set(String(z.id),review);
    rev.set(String(e.id),review)
  }
  return rev
}
function wdReviewOf(x){return x&&wdReviewIndex().get(String(x.id))}
function wdBlock(ids){
  if(!ids.length)return false;
  // v137.9 خواسته صاحب اپ، رزرو پیش‌نویس به بانک ارسال نشود.
  const reserved=trDraftList();
  if(ids.some(id=>reserved.has(id)||reserved.has(+id))){
    toast('برای این واریزی حوالهٔ باز دارید. ابتدا آن را ثبت یا لغو کنید',true);return true
  }
  validated();
  // v138.2 خواسته صاحب اپ، درخواست قدیمی هم پس از تسویهٔ نقدی قابل ارسال نیست.
  if(ids.some(id=>_wdCovered.get(String(id))?.cashClosed)){
    toast('این سند نقدی تسویه شده است',true);return true
  }
  if(ids.some(id=>_wdCovered.get(String(id))?.net===0)){
    toast('این واریزی قبلاً با حواله تسویه شده است',true);return true
  }
  const idx=wdReviewIndex(),row=ids.map(id=>idx.get(String(id))).find(Boolean);
  if(!row)return false;
  toast('ارسال متوقف شد. مانده و واریزی سند '+toFa(row.t.no)+' را بررسی کنید',true);
  return true
}
function wdSaveConflict(c){
  if(!c||!sv||!sv.pays||!sv.pays.some(p=>p.m==='nm'&&pAmt(p)<0))return '';
  const old=sv.edit&&(c.txs||[]).find(t=>!t.del&&String(t.id)===String(sv.edit.tx));
  const cash=ps=>ps.filter(p=>p.m==='nm'&&pAmt(p)<0).reduce((s,p)=>s-pAmt(p),0);
  const added=cash(sv.pays)-cash(old?.pays||[]);
  if(added<=0)return '';
  // v137.6 خواسته صاحب اپ، در مسیر دستی واریزی، تغییر وضعیت یا مبلغ باید ثبت را متوقف کند.
  const link=sv.edit?.manualEntry,match=wdManualCandidate(c,old);
  // در خطای اختلاف، فقط علت احراز شده را بگو. هیچ مانده یا رسیدی با حدس آزاد نشود.
  if(link&&!match&&old?.pays?.some(p=>trManual(p)&&pAmt(p)<0)&&can('edit')&&can('debt')&&cuSeen(c)){
    if(old.pays.some(p=>trManual(p)&&pAmt(p)<0&&!trApproved(p)))return 'تأیید حوالهٔ قبلی با نام یا مبلغ آن مطابقت ندارد. حوالهٔ جدید ثبت نشد.';
    if(old.wdMatch&&String(old.wdMatch.entry)!==String(link.id))return 'پیوند واریزی قبلی این سند با ردیف فعلی تطبیق پیدا نکرد. حوالهٔ جدید ثبت نشد.';
  }
  if(link&&(!can('edit')||!can('debt')||!cuSeen(c)||!match||match.entry!==link.id||link.amount-added!==wdManualNet(match)||wdReviewOf({id:link.id})))
    return 'وضعیت یا مبلغ واریزی تغییر کرده است. حواله ثبت نشد. واریزی را دوباره بررسی کنید.';
  if(match)return '';
  const pending=wdPend(c);if(!pending)return '';
  const after=Math.round(svRBal()),before=Math.round(cuBal(c).R),doc=old?wdPend(c,old.no):0;
  if(pending<=Math.max(0,after)&&(!doc||doc<=Math.max(0,Math.round(txD(old).r)+after-before)))return '';
  return 'این حواله با واریزی قبلی هم‌پوشانی دارد. ابتدا مانده و ردیف قبلی را در لیست واریز بررسی کنید. سند تغییر نکرد.'
}
function wdReviewCard(v){
  if(v.missing)return '<section class="rvPay"><strong>'+ic('alert')+' توقف ارسال</strong><p>سند خرید به صورت یکتا پیدا نشد. ابتدا حساب و شمارهٔ سند را بررسی کنید.</p><div class="rvStop">قابل تخصیص به بانک<b>۰ تومان</b></div></section>';
  const line=(k,n)=>`<div><span>${k}</span><b>${fmt(Math.abs(n))} <small>تومان</small></b></div>`;
  return `<section class="rvPay"><strong>${ic('alert')} توقف ارسال · مغایرت در پرداخت</strong>${v.gross>0?line('خرید سند',v.gross):''}${v.manual?line('حوالهٔ دستی',v.manual):''}${line('ماندهٔ سند'+(v.net?' · '+ourLab(v.net):''),v.net)}<div class="rvStop">قابل تخصیص به بانک<b>۰ <small>تومان</small></b></div><p>برای جلوگیری از پرداخت تکراری، ارسال این ردیف متوقف است. مبلغ و رسید را با گردش بانک تطبیق دهید.</p></section>`
}
function wdReviewRow(x,v){
  return `<button type="button" class="rvItem" data-act="depGo" data-e="${esc(x.id)}"><span><strong>${esc(fullName(x))}</strong><small>سند ${toFa(v.t.no)} · ${v.missing?'پیوند سند نیاز به بررسی دارد':v.net?'مانده و فهرست هم‌خوان نیستند':'ماندهٔ سند صفر است'}</small></span><span><b>${fmt(x.amount)} <i>تومان</i></b><small>توقف ارسال ${ic('back')}</small></span></button>`
}

// v138.2 خواسته صاحب اپ، خرید و فروش با علامت خود در جمع سند آمده‌اند. فقط پرداخت نقدی قطعی را با ماندهٔ همان سند بسنج.
function wdCashSettled(e,t){
  const amount=+e.amount,principal=-t.total;
  if(e.id==null||e.sentBid!=null||e.cuId!=null&&String(e.cuId)!==String(e.wd.cu)||
    e.settles!=null&&(!Array.isArray(e.settles)||e.settles.length)||t.wdMatch||t.auto||
    !Number.isSafeInteger(amount)||amount<=0||e.wd.amt!=null&&+e.wd.amt!==amount||
    !Number.isSafeInteger(principal)||principal<amount)return false;
  if(!t.pays.every(p=>wdDirectPay(p)&&!p.del&&!p.w&&(!p.wt||p.okAt)&&
    Number.isSafeInteger(+p.amount)&&+p.amount<0))return false;
  return txD(t).r===0
}

// v137.1 خواسته صاحب اپ، پرداخت ثبت‌شده فقط یک بار در مانده اثر می‌گذارد.
// v138.0 خواسته صاحب اپ، فقط یک واریزی اصلی با پیوند قطعی به همان مشتری و همان سند قابل تطبیق است.
function wdCoverage(){
  const customers=new Map(),groups=new Map(),pieces=new Map(),sent=new Map(),out=new Map();
  for(const c of custs)if(c&&!c.del&&(!c.sys||c.sys==='gacHidden'&&c.gacWd?.length))customers.set(String(c.id),c);
  for(const e of entries){
    if(!e||e.del)continue;
    if(e.splitOf!=null){
      const k=String(e.splitOf);
      if(!pieces.has(k))pieces.set(k,[]);
      pieces.get(k).push(e);continue
    }
    if(e.wd&&e.wd.no!=null&&e.wd.cu!=null){
      const k=JSON.stringify([String(e.wd.cu),String(e.wd.no)]);
      groups.set(k,groups.has(k)?null:e)
    }
  }
  if(!groups.size)return out;
  // v138.0 خواسته صاحب اپ، تخصیص موقت فقط شناسه‌های ردیف را دارد. سند پرداخت‌شده را از روی مبلغ واقعی بانک می‌سنجیم.
  for(const b of batches)for(const it of b.items||[]){
    const id=String(it.id);
    sent.set(id,sent.has(id)?null:it)
  }
  // v138.2 خواسته صاحب اپ، حتی پیش از ارسال هم ردیف تخصیص‌یافته به بانک را حفظ کن. allocMap به validated وابسته است.
  const assigned=new Set();
  for(const list of Object.values(drafts||{}))for(const part of list||[])for(const id of part.ids||[])assigned.add(String(id));
  const docs=new Map();
  for(const e of groups.values()){
    if(!e||e.closed)continue;
    const c=customers.get(String(e.wd.cu));if(!c)continue;
    if(!docs.has(c)){
      const byNumber=new Map();
      for(const doc of c.txs||[])if(doc&&!doc.del&&doc.type==='inv'){
        const number=String(doc.no);byNumber.set(number,byNumber.has(number)?null:doc)
      }
      docs.set(c,byNumber)
    }
    const t=docs.get(c).get(String(e.wd.no));
    if(!t||t.auto==='dep'||t.lk||t.pd||t.bd||t.bl||t.draft||t.review||t.gc||!Array.isArray(t.pays))continue;
    const key=String(e.id),children=pieces.get(key)||[];
    // v138.2 خواسته صاحب اپ، واریزی آزادِ تسویه‌شده از صف قدیم و جدید کنار می‌رود. اصل سابقه برای بازبینی می‌ماند.
    if(!children.length&&!sent.has(key)&&!assigned.has(key)&&wdCashSettled(e,t)){
      out.set(key,{e,t,c,left:0,net:0,covered:0,familyLeft:0,cashClosed:true});continue
    }
    if(!t.pays.some(p=>p?.m==='nm'&&+p.amount<0&&!p.del))continue;
    const invalid=r=>sent.get(String(r.id))===null||r.sentBid!=null&&!sent.has(String(r.id));
    if(invalid(e)||children.some(p=>invalid(p)||pieces.has(String(p.id))))continue;
    const parts=children.map(row=>({row,item:sent.get(String(row.id))}));
    // v139.3 خواسته صاحب اپ، فقط محاسبهٔ مانده از تطبیق سرور برای طرف پنهان استفاده کند.
    const checked=wdMixed(e,t,id=>customers.get(String(id)),sent.get(key),false,parts,true);
    if(!checked)continue;
    const {left,net}=checked,covered=+e.amount-left;
    out.set(key,{e,t,c,left,net,covered,familyLeft:left+children.reduce((sum,r)=>sum+Number(r.amount),0)})
  }
  return out
}
function wdCoverageOf(e){
  if(!e||!e.wd)return null;
  validated();return _wdCovered.get(String(e.id))
}
// v137.7 خواسته صاحب اپ، فقط پرداخت‌های سیستمی قطعی با دو طرف قابل مشاهده در ماندهٔ دستی مجازند.
function wdConfirmedMixed(e,t,byId){
  if(!e.settles?.length||e.settles.some(z=>z?.st!=='ok')||t.pays?.some(p=>p?.m==='wd'&&p.w))return null;
  return wdMixed(e,t,id=>{
    const c=byId?byId.get(String(id)):custs.find(x=>String(x.id)===String(id));
    return c&&cuSeen(c)?c:null
  },null,true)
}
function wdManualNet(match){
  const e=entries.find(x=>x.id===match.entry);
  return match.left-(e?.settles||[]).reduce((s,z)=>s+Number(z.amount),0)
}
// v137.9 خواسته صاحب اپ، حوالهٔ رزروشده فقط با تطابق دو سند و وضعیت انتظار در هر دو طرف پذیرفته شود.
function wdLinkedMixed(e,t){
  if(!e.settles.some(z=>z?.st==='wait'))return wdConfirmedMixed(e,t);
  if(e.settles.some(z=>!z?.byInv||!t.pays.some(p=>p.m==='wd'&&p.wk==='wds'+e.id+'.'+z.id&&!!p.w===(z.st==='wait'))))return null;
  return wdMixed(e,t,id=>custs.find(c=>String(c.id)===String(id)&&cuSeen(c)),null,true)
}
// v137.6 خواسته صاحب اپ، ورود دستی از واریزی و ثبت سند باید یک پیوند آزاد و یکتا را بررسی کنند.
function wdManualRoot(c,old){
  if(!c||!old||old.auto==='dep'||old.gc||old.review||old.lk||old.bd||old.bl||old.pd)return null;
  const roots=wdRoots().filter(e=>e.splitOf==null&&String(e.wd.cu)===String(c.id)&&String(e.wd.no)===String(old.no));
  if(roots.length!==1)return null;
  const e=roots[0];
  if(e.closed||e.sentBid!=null||wdFam(e).length!==1||entBI(e)||allocMap().has(e.id))return null;
  if(e.settles?.length){
    const checked=wdLinkedMixed(e,old);
    if(!checked||!checked.net||checked.net!==txD(old).r||wdReviewOf(e))return null
  }else if(old.pays?.some(p=>p?.m==='wd'))return null;
  return e
}
// نمونهٔ ۱۳۹٫۴ خواسته صاحب اپ، مبنا فقط یک واریزی آزاد است که مبلغ خودش ماندهٔ پس از حواله‌های قطعی همین سند است.
function wdNetEntry(c,t,e,amount){
  if(!c||!t||!e||!can('edit')||!can('debt')||!cuSeen(c)||t.draft||t.legacy||t.del||
    !Number.isSafeInteger(amount)||amount<=0||+e.amount!==amount||!Array.isArray(e.settles??[])||e.settles?.length||
    (e.cuId!=null&&String(e.cuId)!==String(c.id))||!Array.isArray(t.pays)||
    c.txs.filter(x=>!x.del&&x.type==='inv'&&String(x.no)===String(t.no)).length!==1||
    (e.wd?.amt!=null&&+e.wd.amt!==amount)||txD(t).r!==amount||wdManualRoot(c,t)!==e)return false;
  const prior=t.pays.filter(p=>trManual(p)&&pAmt(p)<0);
  if(!prior.length||!prior.every(trApproved)||t.pays.some(p=>!p||p.del||p.m==='wd'||p.wt&&!p.okAt||!Number.isSafeInteger(+p.amount))||
    t.pays.reduce((n,p)=>n+pAmt(p),-t.total)!==amount||wdReviewOf(e)||wdCoverageOf(e))return false;
  const m=t.wdMatch;
  if(m){
    if(!(typeof m.left==='number'||typeof m.left==='string'&&/^\d+$/.test(m.left))||!Number.isSafeInteger(+m.left)||+m.left<0||+m.left> -t.total)return false;
    // جایگزینی واریزی باید از روی سابقهٔ همان مشتری و همان سند اثبات شود. شناسهٔ نامعلوم یا زنده کافی نیست.
    if(String(m.entry)!==String(e.id)){
      const old=trash.filter(x=>String(x.id)===String(m.entry));
      const prev=old[0];
      if(old.length!==1||!prev.deletedAt||prev.cuId!=null&&String(prev.cuId)!==String(c.id)||prev.closed||prev.splitOf!=null||prev.sentBid!=null||prev.settles?.length||
        String(prev.wd?.cu)!==String(c.id)||String(prev.wd?.no)!==String(t.no)||
        entries.some(x=>String(x.id)===String(m.entry)||String(x.splitOf)===String(m.entry))||
        batches.some(b=>b.items?.some(i=>String(i.id)===String(m.entry))))return false
    }
  }
  const ids=new Set([String(e.id),String(m?.entry??e.id)]);
  return !Object.values(drafts||{}).some(rows=>rows?.some(r=>r.ids?.some(id=>ids.has(String(id)))))&&
    !batches.some(b=>b.items?.some(i=>ids.has(String(i.id))))&&
    !entries.some(x=>!x.del&&x.splitOf!=null&&ids.has(String(x.splitOf)))
}
// فقط افزودن یک حوالهٔ تازه؛ ردیف‌های پرداخت قبلی، مبلغ سند و ماندهٔ قابل تخصیص نباید تغییر دیگری داشته باشند.
function wdNetAddition(c,old,e,amount){
  if(!sv.edit||sv.edit.manualEntry||sv.edit.tx!==old.id||sv.edit.source!==svEditSource(old)||sv.pays.length!==old.pays?.length+1||
    !wdNetEntry(c,old,e,amount))return null;
  const rows=sv.pays.slice();
  for(const p of old.pays){
    const same=rows.findIndex(q=>q.m===p.m&&pAmt(q)===pAmt(p)&&q.cuName===p.cuName&&q.okAt===p.okAt&&
      q.cuId===p.cuId&&q.entId===p.entId&&q.okAmount===p.okAmount&&q.okName===p.okName&&q.tn===p.tn&&
      JSON.stringify(xrPh(q))===JSON.stringify(xrPh(p)));
    if(same<0)return null;
    rows.splice(same,1)
  }
  const p=rows[0],left=amount+pAmt(p);
  if(!trManual(p)||!clean(p.cuName||'')||pAmt(p)>=0||p.okAt&&!trApproved(p)||
    left<0||-svTot().rest!==left||svRBal()<left+wdPend(c)-wdPend(c,old.no))return null;
  return {entry:e.id,left,netRow:p}
}
// همان ساختار تسویهٔ دستیِ جزئیات واریزی؛ تا ثبت نهایی هیچ رزروی در دفتر نوشته نمی‌شود.
function wdNetPost(t,match,now){
  const e=entries.find(x=>x.id===match.entry),p=match.netRow,i=orderedDocPays(sv.pays).indexOf(p);
  if(!e||!t.pays[i]||pAmt(t.pays[i])!==pAmt(p))throw Error('ردیف حواله تغییر کرده است');
  const ok=trApproved(p),imgs=xrPh(p);
  const z={id:nid++,manual:true,name:p.cuName,amount:-pAmt(p),tn:p.tn||'',note:p.note||p.q||'',
    at:p.pat||now,by:p.pby||who(),date:todayISO(),st:ok?'ok':'wait',
    ...(ok?{okAt:p.okAt,okBy:p.okBy}:{}),...(imgs.length?{img:imgs[0],imgs}:{})};
  t.pays[i]={m:'wd',dir:'out',amount:pAmt(p),wk:'wds'+e.id+'.'+z.id,entId:e.id,src:'',nm:z.name,tn:z.tn,q:'',
    at:z.okAt||z.at,pat:z.at,pby:z.by,...(ok?{}:{w:1})};
  e.settles=[z];e.updatedAt=now;e.updatedBy=who();memoClear();alloc=null;saveE()
}
function wdManualCandidate(c,old){
  if(!sv||!sv.pays||sv.gconv)return null;
  const e=wdManualRoot(c,old);if(!e)return null;
  const amount=+e.amount,principal=-svTot().total;
  if(principal<=0||principal!==-old.total||!Number.isSafeInteger(amount)||amount<=0)return null;
  let pre=principal,covered=0;
  for(const p of sv.pays){
    if(!p||p.del||p.wt&&!p.okAt||!Number.isSafeInteger(+p.amount))return null;
    if(p.m==='wd'){if(!e.settles?.length)return null;continue}
    if(p.m==='nm'&&pAmt(p)<0)covered-=pAmt(p);else pre+=pAmt(p)
  }
  const left=amount-covered;
  if(pre>amount&&covered>0)return wdNetAddition(c,old,e,amount);
  if(pre!==amount||covered<=0||left<0)return null;
  // v137.7 در سند، ماندهٔ قبل از تسویهٔ سیستمی نگهداری می‌شود و در فرم فقط ماندهٔ خالص می‌آید.
  const match={entry:e.id,left};
  const net=e.settles?.length?wdLinkedMixed(e,{...old,pays:sv.pays,wdMatch:match})?.net:left;
  if(net==null||svRBal()<net+wdPend(c)-wdPend(c,old.no))return null;
  return match
}
// v137.6 خواسته صاحب اپ، فقط تسویه‌های کامل قبلی، بدون برگرداندن حواله به صف بانک.
function wdClosedList(day){
  validated();
  // v138.2 خواسته صاحب اپ، تسویهٔ نقدی در سابقهٔ حوالهٔ دستی نمایش داده نشود.
  return [..._wdCovered.values()].filter(x=>!x.cashClosed&&x.left===0&&(!day||PD(x.e)===day)&&cuSeen(x.c))
}

// نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، تخصیص در سند باز همان لحظه دیده شود. هیچ رکورد بانکی را پیش از ثبت عوض نکن.
function wdDraftAllocation(c,no,A,rv){
  if(!sv?.edit||!c||svCu()!==c||String(sv.edit.no)!==String(no)||sv.gconv||!cuSeen(c))return null;
  const docs=(c.txs||[]).filter(t=>t.type==='inv'&&!t.del&&String(t.no)===String(no)),old=docs[0];
  if(docs.length!==1||old.id!==sv.edit.tx||old.draft||old.review||old.lk||old.bd||old.bl||old.pd||old.auto==='dep'||old.gc||svConflict(c))return null;
  const transfer=ps=>(ps||[]).reduce((sum,p)=>!p.del&&pAmt(p)<0&&(trManual(p)||p.m==='cust'&&rsBk(p,c))?sum-pAmt(p):sum,0);
  const added=transfer(sv.pays)-transfer(old.pays);
  if(!Number.isSafeInteger(added)||!added)return null;
  const roots=wdRoots().filter(e=>e.splitOf==null&&String(e.wd.cu)===String(c.id)&&String(e.wd.no)===String(no));
  if(!roots.length)return null;
  const link=sv.edit.manualEntry;
  if(link&&(roots.length!==1||link.id!==roots[0].id))return null;
  const assigned=new Set();
  for(const rows of Object.values(drafts||{}))for(const r of rows||[])for(const id of r?.ids||[])assigned.add(String(id));
  let before=0;
  for(const e of roots){
    if(e.closed||e.sentBid!=null||entBI(e)||A.has(e.id)||assigned.has(String(e.id))||wdFam(e).length!==1||rv.has(String(e.id)))return null;
    const state=wdState(e),free=wdParts(e,state,A).filter(o=>o.t==='b'&&o.fr);
    if(free.length>1||(!free.length&&state.pend))return null;
    before+=free[0]?.a||0
  }
  if(link&&link.amount!==before)return null;
  const match=roots.length===1&&wdManualCandidate(c,old);
  const left=match?wdManualNet(match):before-added;
  if(!Number.isSafeInteger(left)||left<0||left!==before-added)return null;
  if(!match){
    const {total,rest}=svTot();
    if(total!==old.total||total>=0||txD(old).r!==before||-rest!==left||roots.some(e=>e.settles?.length))return null
  }
  return {roots,before,added,left,conflict:!!wdSaveConflict(c)}
}
function wdDraftRows(plan,prior){
  const {roots,before,added,left,conflict}=plan;
  const e=roots[0],many=roots.length>1;
  const date=many?'':esc(payLab(PD(e))||dates(PD(e)).fa);
  const label=many?'ماندهٔ '+fmt(roots.length)+' موعد واریز':'واریز به «'+esc(holdOf(e)||clean(e.name||'')||'مشتری')+'» · '+date;
  const v=`<span class="d6e wdv wf"><small>${left&&!conflict?'تخصیص نخورده · آزاد':'مانده برای تخصیص'}</small><span class="fz"><b${fitS(fmt(left))}>${fmt(left)}</b></span><i>تومان</i></span>`;
  const sub='قبل از تغییر: '+fmt(before)+' تومان · '+(added>0?'حواله: ':'کاهش حواله: ')+fmt(Math.abs(added))+' تومان'+(date?' · تاریخ واریز: '+esc(dates(PD(e)).fa):'');
  const row=d6Row({ico:'cal',tag:'<em class="d6k k-wf">پیش‌نویس واریز</em>',b:label,sub,v,key:'wdPreview'+e.id});
  const note=conflict?'<div class="wdDraftMismatch">پیش از ثبت، مبلغ موعدهای قبلی را بررسی کنید.</div>':'';
  const details=prior.length?`<details class="wdPrior"><summary>واریزی‌های ثبت‌شده پیش از تغییر ${ic('chev')}</summary>${prior.join('')}</details>`:'';
  return [`<div class="wdProjection" data-left="${left}">${row}${note}${details}</div>`]
}

// نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، فقط ردیف ارسال‌شده و باز همین سند قابل تأیید است.
// v138.8 خواسته صاحب اپ، رسید ردیف تأییدشده باید به همان واریز و همان مبلغ تعلق داشته باشد.
function wdReceiptItem(id,amount,c){
  if(!c||!can('track')||!cuSeen(c))return null;
  const e=entries.find(x=>!x.del&&String(x.id)===String(id)),q=e&&entBI(e);
  return q&&q.it.st==='ok'&&+q.it.amount===-Number(amount)?q:null
}
function wdBankRow(c,tx,root,e,o){
  if(!can('track')||!cuSeen(c)||o.fr||o.t!=='b'||o.ent!==e.id||!e.sentBid||e.del)return null;
  const q=entBI(e);
  if(!q||q.b.closed||q.b.id!==e.sentBid||q.it.st!=='pending'||+q.it.amount!==o.a)return null;
  const attr=`data-id="${esc(e.id)}" data-bank="${esc(q.b.id)}" data-root="${esc(root.id)}" data-tx="${esc(tx)}" data-cu="${esc(c.id)}" data-amount="${o.a}"`;
  return {badge:trReceiptBadge(true,'',true),action:trReceiptTick('wdConfirmBank',attr,'تأیید واریز بانک'),info:'',photo:''}
}
ACT.wdConfirmBank=d=>{
  const current=()=>{
    if(cur!=='inv'||!can('track'))return null;
    const {c,t}=invGet()||{};
    if(!c||!t||String(c.id)!==d.cu||String(t.id)!==d.tx||!cuSeen(c))return null;
    const match=wdPendL(c,t.no).find(x=>String(x.e.id)===d.root);
    if(!match||wdReviewIndex().has(d.root)||wdReviewIndex().has(d.id))return null;
    const o=wdParts(match.e,match.S,allocMap()).find(p=>p.t==='b'&&!p.fr&&String(p.ent)===d.id);
    const e=o&&entries.find(x=>x.id===o.ent&&!x.del);
    if(!e||String(e.sentBid)!==d.bank||o.a!==+d.amount||!wdBankRow(c,t.id,match.e,e,o))return null;
    return {e,q:entBI(e),name:fullName(e)||cuName(c)}
  };
  const changed=()=>toast('واریزی تغییر کرده است. سند را دوباره بررسی کنید',true);
  const x=current();if(!x)return changed();
  askWarn({kind:'info',t:'تأیید واریز بانک',sub:esc(x.name),ok:'بازگشت',goMain:true,goT:'تأیید نهایی واریز',
    h:`<div class="trBalance">مبلغ واریز <b>${fmt(+d.amount)} تومان</b></div><small>${esc(x.q.it.src||'')} · ${fmt(itImgs(x.q.b,x.q.it).length)} رسید</small>`,
    go:()=>{
      const y=current();
      if(!y||x.q.it!==y.q.it||x.e!==y.e||x.name!==y.name)return changed();
      // v138.8 خواسته صاحب اپ، انیمیشن تیک به دوربین فقط روی ردیفی که تأیید شد
      const previousY=$('view')?.scrollTop;
      ACT.entTkQ({id:y.e.id,st:'ok'});
      if(y.q.it.st==='ok')trRevealReceipt({bankEntry:y.e.id,cu:d.cu},previousY)
    }})
};
