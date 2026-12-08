/* ---- v125.1 فهرست آزمایشگاه‌های ری‌گیری ایران در پله «آزمایشگاه» ----
   صاحب اپ (عکس پله «آزمایشگاه» فروش آبشده): «لیست آزمایشگاه‌های ایران را از سایت‌ها بگیر و این‌جا لیست کن که با جست‌وجو بیاورد».
   نام‌ها از فهرست‌های عمومی «آزمایشگاه‌های ری‌گیری کشور» (گلدیکا، میلی، طلاین، کیمیا، سامانه ریگیری یکپارچه، رازی‌گلد، زرخانه، طلاپین…)
   جمع شده‌اند؛ فقط نام و شهر (بی شماره تلفن). فهرست رسمی واحدی وجود ندارد و بعضی نام‌ها ممکن است قدیمی باشند؛ نام تازه با «+ افزودن» یا
   هنگام ثبت ردیف به cfg.asy (همگام بین گوشی‌ها) می‌رود. فهرست پارسیان (LAB0/cfg.labs در 15zz-zzzl) جداست.
   ردیف‌ها: هر خط = استان|شهر|نام‌ها با «،» — نامی که شهر را ندارد به همان شکلی است که در فهرست‌ها آمده. */
const ASYD=`مازندران|ساری|زرسنج ساری،زرسنجش ساری،محک ساری،ساری ری،امین شمال
مازندران||طبرستان ری،نگین شمال
مازندران|بابل|مازند ری بابل،زرسنجش بابل
مازندران|بابلسر|زرآزما بابلسر
مازندران|آمل|تندیس آمل
مازندران|بهشهر|امیدسنج بهشهر
گلستان|گرگان|اسدی گرگان،سنجش گرگان،زرکوب گرگان
گلستان|گنبد|سحرخیز گنبد،اتحادیه گنبد
گلستان|آق‌قلا|سعید آق‌قلا
گیلان|رشت|گیلان ری،گیلدا رشت
گیلان|لاهیجان|گیلان زر لاهیجان
گیلان|آستارا|معیار آستارا
تهران|تهران|طلای تهران،پارس تهران،پارس ری تهران،اتحادیه تهران،تهران زر،تهران سنج،حجت تهران،هزار تهران،مرکزی تهران،مرتضی تهران،مقیاس تهران،محک تهران،لعل تهران،پایتخت،نیکان تهران،اعتماد تهران،تتیس ری
البرز|کرج|اتحادیه کرج و هشتگرد،مه‌طلا کرج،مددی کرج،ری‌گیری البرز
قم|قم|ایران قم،پویازر قم،زیبا زر قم،عیارسنج قم،زرسنج قم،کیمیا زر قم،مصلایی قم،ملت قم
اصفهان|اصفهان|اعتماد اصفهان،الماس اصفهان،پاسارگاد اصفهان،پرشین اصفهان،پیروز اصفهان،کبیر اصفهان،کیمیا اصفهان،یکتا اصفهان،زرین اصفهان،محک اصفهان،ماهان اصفهان،سنجش اصفهان،شیران ری اصفهان،تکنوفن اصفهان،گلد آزما اصفهان،زمرد اصفهان،آنالیز اصفهان،اتحاد اصفهان،آسیا اصفهان،ایران ری اصفهان،تکنوتست اصفهان،پیمان اصفهان
اصفهان|کاشان|زمرد کاشان،کاشان ری
یزد|یزد|اعتماد یزد،بعثت یزد،گنجینه یزد،گلبهار یزد،کیمیا یزد،سریع‌سنج یزد،یزد محک،ایران یزد،مهیار ری یزد،ثامن یزد،زرسنج یزد
خراسان رضوی|مشهد|آنالیز مشهد،پارسیان مشهد،جباری مشهد،کانیار مشهد،ایران مشهد،مجاهدی مشهد،سنجش مشهد،لیدوما مشهد،محک مشهد،زرسنج مشهد،زرین مشهد،فرد ری مشهد،جهان ری مشهد،غفاری مشهد،بهروزی مشهد،عیار مشهد،سعید مشهد،سجاد مشهد،ارگ مشهد،زرنگار مشهد،خواجوی مشهد
خراسان رضوی|نیشابور|زریاب نیشابور،گلدسنج نیشابور،محک نیشابور
خراسان رضوی|سبزوار|مجاهدی سبزوار
خراسان شمالی|بجنورد|زرافشان بجنورد،آدلیا بجنورد،پایش بجنورد،منصوری بجنورد،داریک بجنورد،سپهر بجنورد
خراسان جنوبی|بیرجند|غفاری بیرجند،جباری بیرجند،حسنی بیرجند
آذربایجان شرقی|تبریز|پیمان تبریز،تکنوتست تبریز،دقیق تبریز،ری تبریز،قمری تبریز،کیانی تبریز،ایران تبریز،برزگر تبریز،زرین تبریز،سنجش تبریز،صائب تبریز،صالحی تبریز،محک تبریز،آنالیز تبریز،برلیان تبریز،ارس تبریز،آذری تبریز،ساسان تبریز
آذربایجان غربی|ارومیه|یوسفی ارومیه
فارس|شیراز|دقیق ری شیراز،زرگر شیراز،فرداد شیراز،فارس آنالیز
خوزستان|اهواز|آذرگلد اهواز
کرمان|کرمان|سامان زر کرمان،عظیمی کرمان
هرمزگان|بندرعباس|آزما ذوب بندرعباس
بوشهر|بوشهر|مجید بوشهر
سیستان و بلوچستان|زاهدان|عیار زاهدان
سیستان و بلوچستان|چابهار|مکران محک چابهار
همدان|همدان|سینا ری همدان،اردلان همدان
کرمانشاه|کرمانشاه|سام کرمانشاه،زرین کرمانشاه،مسکن کرمانشاه،سیدی کرمانشاه،آسوده کرمانشاه
مرکزی|اراک|ظفری اراک،قریشی اراک،فرهادی اراک
قزوین|قزوین|پیرایه زیست قزوین،شوشتری قزوین،رئیسی قزوین
زنجان|قیدار|آریا قیدار
||زردیس،نوین،لوکس،ایران زمین،طلاپارس`;
/* [نام، شهر، استان] — یک بار ساخته می‌شود */
let ASY0=null;
function asyAll(){if(ASY0)return ASY0;const L=[],seen=new Set();for(const ln of ASYD.split('\n')){const [p,c,ns]=ln.split('|');for(const n0 of (ns||'').split('،')){const n=clean(n0);if(!n||seen.has(nzName(n)))continue;seen.add(nzName(n));L.push({n,c:c||'',p:p||''})}}return ASY0=L}
/* نام‌هایی که در سندهای همین مغازه برای آبشده به کار رفته (با دفعات) + نام‌های تازه cfg.asy */
let ASYC=null;
function asyUsed(){const r=cfgRec()||{},sig=custs.length+'|'+((typeof DVN!=='undefined'&&DVN.m_custs)||0)+'|'+((r.asy||[]).length);if(ASYC&&ASYC.sig===sig&&ASYC.ref===custs)return ASYC.M;
  const M=new Map(),add=(n,k)=>{n=clean(n||'');if(!n||n.length>30)return;const z=nzName(n),o=M.get(z)||{n,k:0,t:''};o.k+=k?1:0;M.set(z,o)};
  (r.asy||[]).forEach(n=>add(n,0));
  try{for(const c of CU())for(const t of (c.txs||[])){if(t.del||t.type!=='inv')continue;for(const it of t.items||[])if(it&&it.ab&&it.lab)add(it.lab,1);for(const x of t.xr||[])if(x&&x.cat==='آبشده'&&x.lab)add(x.lab,1)}}catch(e){}
  ASYC={sig,ref:custs,M};return M}
/* شهر/استان مغازه: از نشانی مغازه (تنظیمات فاکتور)، وگرنه استانِ پرکاربردترین آزمایشگاه همین مغازه */
function asyHome(){const A=asyAll(),ad=nzName(((cfgRec()||{}).shop||{}).ad||'');if(ad){const h=A.find(o=>o.c&&ad.includes(nzName(o.c)));if(h)return h.p}
  let best=null;asyUsed().forEach(o=>{if(!best||o.k>best.k)best=o});if(best){const z=nzName(best.n),h=A.find(o=>nzName(o.n)===z);if(h)return h.p}return ''}
function asyAdd(n){n=clean(n||'');if(!n||n.length>30)return false;const z=nzName(n);if(asyAll().some(o=>nzName(o.n)===z)||asyUsed().has(z))return false;const r=cfgRec(1);r.asy=[...(r.asy||[]),n];ASYC=null;saveCu();return true}
/* فهرست زیر پله: بی‌جست‌وجو = «در سندهای همین مغازه» ← «نزدیک شما» ← همه به تفکیک استان؛ با جست‌وجو = یک فهرست مرتب */
function asyH(v){const q=clean(v||''),Q=q?srQ(q):null,A=asyAll(),U=asyUsed(),cur=nzName(q),home=asyHome(),tx=o=>o.n+' '+o.c+' '+o.p;
  const row=(o,k)=>{const on=nzName(o.n)===cur,sub=[o.c&&!nzName(o.n).includes(nzName(o.c))?o.c:'',o.p&&o.p!==o.c?o.p:''].filter(Boolean).join(' · ');
    return `<button type="button" class="asyr${on?' on':''}" data-act="asyPick" data-v="${esc(o.n)}"><span class="asyi">${on?ic('check'):ic('search')}</span><b>${srHl(o.n,Q)}</b>${sub?`<small>${esc(sub)}</small>`:''}${k?`<em>${toFa(k)} بار</em>`:''}</button>`};
  const hd=t=>`<div class="asyh">${esc(t)}</div>`;let h='';const used=[...U.values()].filter(o=>o.k>0||!A.some(a=>nzName(a.n)===nzName(o.n))).sort((a,b)=>b.k-a.k);
  if(Q){const R=[];used.forEach(o=>{const a=A.find(x=>nzName(x.n)===nzName(o.n))||{n:o.n,c:'',p:''};if(srHit(tx(a),Q))R.push({o:a,k:o.k,r:srRank(a.n,Q)-.5})});
    A.forEach(o=>{if(R.some(x=>nzName(x.o.n)===nzName(o.n)))return;if(srHit(tx(o),Q))R.push({o,k:0,r:srRank(o.n,Q)+(o.p===home?-.25:0)})});
    R.sort((a,b)=>a.r-b.r||b.k-a.k);h=R.slice(0,80).map(x=>row(x.o,x.k)).join('');
    const ex=[...A,...used].some(o=>nzName(o.n)===cur);if(!ex)h+=`<button type="button" class="asyr nw" data-act="asyAdd" data-v="${esc(q)}"><span class="asyi">${ic('plus')}</span><b>افزودن «${esc(q)}»</b><small>به فهرست آزمایشگاه‌ها</small></button>`;
    if(!R.length&&ex)h=`<div class="asye">آزمایشگاهی با این نام نیست</div>`+h}
  else{const S=new Set();if(used.length){h+=hd('در سندهای همین مغازه');used.slice(0,10).forEach(o=>{const a=A.find(x=>nzName(x.n)===nzName(o.n))||{n:o.n,c:'',p:''};S.add(nzName(a.n));h+=row(a,o.k)})}
    if(home){const H=A.filter(o=>o.p===home&&!S.has(nzName(o.n)));if(H.length){h+=hd('نزدیک شما · '+home);H.forEach(o=>{S.add(nzName(o.n));h+=row(o,0)})}}
    let p0=null;A.filter(o=>!S.has(nzName(o.n))).sort((a,b)=>(a.p||'ي').localeCompare(b.p||'ي','fa')).forEach(o=>{const p=o.p||'سایر';if(p!==p0){h+=hd(p);p0=p}h+=row(o,0)})}
  return `<div class="asyl">${h}</div>`}
function asyPaint(v){const G=$('stAs');if(!G)return;G.innerHTML=asyH(v);const L=G.querySelector('.asyl');if(L)L.scrollTop=0}
ACT.asyPick=d=>{if(typeof labSet==='function')labSet(d.v,1)};
ACT.asyAdd=d=>{const n=clean(d.v||'');if(!n)return;if(asyAdd(n))toast('«'+n+'» به فهرست آزمایشگاه‌ها اضافه شد');if(typeof labSet==='function')labSet(n,1)};
