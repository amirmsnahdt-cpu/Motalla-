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
/* v125.7 فهرست زنده از سایت (سرور /api/labs: کیمیا، رازی‌گلد، بازار طلا) — نام، تلفن، شهر؛ در گوشی نگه داشته می‌شود (m_asyl).
   وقتی فهرست سایت هست، فقط همان (به‌علاوه نام‌های سندهای همین مغازه) نشان داده می‌شود؛ فهرست داخلی بالا فقط وقتی سایت هنوز نیامده.
   استان: از پیش‌شماره تلفن ثابت (۰۴۱ = آذربایجان شرقی …)، شهر: از نام (آخرین یک/دو کلمه) با فهرست شهرها */
const ASYCT=`آذربایجان شرقی|تبریز،مراغه،مرند،میانه،اهر،بناب،سراب،عجب‌شیر،شبستر،آذرشهر،هشترود،ملکان،جلفا،کلیبر
آذربایجان غربی|ارومیه،خوی،مهاباد،میاندوآب،بوکان،سلماس،نقده،پیرانشهر،سردشت،ماکو،شاهین‌دژ،تکاب،اشنویه
اردبیل|اردبیل،مشگین‌شهر،پارس‌آباد،خلخال،گرمی،بیله‌سوار،نمین
اصفهان|اصفهان،کاشان،نجف‌آباد،خمینی‌شهر،شاهین‌شهر،فلاورجان،مبارکه،شهرضا،گلپایگان،خوانسار،نطنز،آران و بیدگل،لنجان،زرین‌شهر،برخوار،دولت‌آباد،سمیرم،فریدن،فریدونشهر،نائین،اردستان،خور،تیران
البرز|کرج،هشتگرد،نظرآباد،فردیس،ماهدشت،طالقان،اشتهارد
ایلام|ایلام،دهلران،مهران،ایوان،دره‌شهر،آبدانان
بوشهر|بوشهر،برازجان،گناوه،کنگان،جم،دیلم،خورموج،عسلویه
تهران|تهران،ری،شهر ری،اسلامشهر،ورامین،شهریار،رباط‌کریم،پاکدشت،قرچک،دماوند،فیروزکوه،قدس،ملارد،بهارستان،پردیس،لواسان،شمیرانات
چهارمحال و بختیاری|شهرکرد،بروجن،فارسان،لردگان،سامان،کیار
خراسان جنوبی|بیرجند،قائن،فردوس،طبس،نهبندان،سرایان
خراسان رضوی|مشهد،نیشابور،سبزوار،تربت حیدریه،تربت جام،قوچان،کاشمر،گناباد،چناران،تایباد،سرخس،فریمان،درگز،خواف،بردسکن،رشتخوار
خراسان شمالی|بجنورد،شیروان،اسفراین،جاجرم،فاروج،گرمه
خوزستان|اهواز،دزفول،آبادان،خرمشهر،ماهشهر،بندر ماهشهر،اندیمشک،شوشتر،بهبهان,ایذه،مسجدسلیمان،شوش،رامهرمز،باغملک،هویزه،سوسنگرد،امیدیه،رامشیر،هندیجان
زنجان|زنجان،ابهر،خرمدره،قیدار،خدابنده،ماهنشان،طارم
سمنان|سمنان،شاهرود،دامغان،گرمسار،مهدی‌شهر
سیستان و بلوچستان|زاهدان،زابل،چابهار،ایرانشهر،خاش،سراوان،نیکشهر،کنارک
فارس|شیراز،مرودشت،کازرون،جهرم،فسا,داراب،لار،آباده،فیروزآباد،نی‌ریز،استهبان،اقلید،سپیدان،لامرد،گراش،خرامه،کوار
قزوین|قزوین،تاکستان،آبیک،بوئین‌زهرا،الوند
قم|قم
کردستان|سنندج،سقز،مریوان،بانه،قروه،بیجار،کامیاران،دیواندره
کرمان|کرمان،رفسنجان،سیرجان،جیرفت،بم،زرند،کهنوج،شهربابک،بافت،راور،انار،کوهبنان
کرمانشاه|کرمانشاه،اسلام‌آباد غرب،هرسین،کنگاور،سنقر،صحنه،جوانرود،پاوه،سرپل ذهاب،قصر شیرین،گیلانغرب
کهگیلویه و بویراحمد|یاسوج،دهدشت،گچساران،دوگنبدان،لیکک
گلستان|گرگان،گنبد،گنبد کاووس،علی‌آباد،آق‌قلا،کردکوی،بندر ترکمن،آزادشهر،مینودشت،کلاله،رامیان،گالیکش
گیلان|رشت،انزلی،بندر انزلی،لاهیجان،لنگرود،آستارا،تالش،رودسر،صومعه‌سرا،فومن،آستانه اشرفیه،رودبار،ماسال،منجیل
لرستان|خرم‌آباد,بروجرد،دورود،الیگودرز،کوهدشت،ازنا،نورآباد،دلفان،الشتر،پلدختر
مازندران|ساری،بابل،آمل،قائمشهر،بهشهر،بابلسر،چالوس،نوشهر,تنکابن،رامسر،نکا،محمودآباد،فریدون کنار،نور،جویبار،نکاء،کلاردشت،عباس‌آباد
مرکزی|اراک،ساوه،خمین،محلات،دلیجان،تفرش،شازند،آشتیان
هرمزگان|بندرعباس،بندر عباس،میناب،قشم،کیش،بندر لنگه،جاسک،رودان،حاجی‌آباد،بستک
همدان|همدان،ملایر،نهاوند،تویسرکان،اسدآباد,کبودرآهنگ،بهار،رزن
یزد|یزد،اردکان،میبد،مهریز،تفت،بافق،ابرکوه`;
const ASYAC={'011':'مازندران','013':'گیلان','017':'گلستان','021':'تهران','023':'سمنان','024':'زنجان','025':'قم','026':'البرز','028':'قزوین','031':'اصفهان','034':'کرمان','035':'یزد','038':'چهارمحال و بختیاری','041':'آذربایجان شرقی','044':'آذربایجان غربی','045':'اردبیل','051':'خراسان رضوی','054':'سیستان و بلوچستان','056':'خراسان جنوبی','058':'خراسان شمالی','061':'خوزستان','066':'لرستان','071':'فارس','074':'کهگیلویه و بویراحمد','076':'هرمزگان','077':'بوشهر','081':'همدان','083':'کرمانشاه','084':'ایلام','086':'مرکزی','087':'کردستان'};
let ASYCM=null;
function asyCities(){if(ASYCM)return ASYCM;const M=new Map();for(const ln of ASYCT.split('\n')){const [p,cs]=ln.split('|');for(const c of (cs||'').split(/[،,]/)){const n=clean(c);if(n)M.set(nzName(n),{c:n,p})}}return ASYCM=M}
/* شهر از نام آزمایشگاه: دو کلمه آخر، بعد یک کلمه آخر */
function asyCityOf(n){const M=asyCities(),w=clean(String(n||'').replace(/\(.*?\)/g,' ')).split(/\s+/);for(const k of [2,1]){if(w.length<=k&&k===2)continue;const z=nzName(w.slice(-k).join(' '));if(M.has(z))return M.get(z)}return null}
function asyAcP(t){for(const o of t||[]){const d=toEn(String(o.v||'')).replace(/\D/g,'');if(/^0[1-8]\d/.test(d)&&ASYAC[d.slice(0,3)])return ASYAC[d.slice(0,3)]}return ''}
/* تلفن نمایش و شماره گرفتن: «۰۲۱-۵۵۱۵۶۰۲۶-۷» = شماره ۰۲۱۵۵۱۵۶۰۲۶ با داخلی */
function asyTel(v){const s=toEn(String(v||'')).trim(),d=s.replace(/[^\d+]/g,'');let m=d;if(/^0\d{11,12}$/.test(d)&&/-\d{1,2}$/.test(s))m=d.slice(0,11);return {d:m,t:telFmt(m)+(m!==d?'-'+d.slice(11):'')}}
let ASYL=null,ASYLB=0,ASYLT=0;
function asyLive(){if(ASYL)return ASYL;try{const j=JSON.parse(LS.getItem('m_asyl')||'null');if(j&&Array.isArray(j.L))ASYL=j}catch(e){}return ASYL}
function asyLoad(force){const L=asyLive(),now=Date.now();if(ASYLB||typeof TOKEN==='undefined'||!TOKEN)return;if(!force&&L&&L.L.length&&now-(L.got||0)<6*3600e3)return;if(!force&&now-ASYLT<5*60e3)return;
  ASYLB=1;ASYLT=now;asySt();
  api('/api/labs'+(force?'?f=1':'')).then(j=>{if(j&&Array.isArray(j.L)){const v={at:+j.at||0,got:Date.now(),src:j.src||[],L:j.L.filter(o=>o&&o.n).map(o=>({n:String(o.n).slice(0,48),t:(o.t||[]).slice(0,6).map(p=>({v:String(p.v||'').slice(0,24),l:p.l?String(p.l).slice(0,16):''})),c:o.c?String(o.c).slice(0,30):'',s:o.s||[]}))};
      if(v.L.length>=5){ASYL=v;try{LS.setItem('m_asyl',JSON.stringify(v))}catch(e){}ASY0=null}else if(force)toast('سایت‌ها فهرستی نفرستادند',true)}}).catch(e=>{if(force)toast(e.message||'فهرست از سایت نیامد',true)}).finally(()=>{ASYLB=0;const G=$('stAs');if(G){const I=$('stI');asyPaint(I?I.value:'',1)}})}
function asyAll(){if(ASY0)return ASY0;const Lv=asyLive();
  if(Lv&&Lv.L.length>=5){const B=new Map();for(const ln of ASYD.split('\n')){const [p,c,ns]=ln.split('|');for(const n0 of (ns||'').split('،')){const n=clean(n0);if(n&&c)B.set(nzName(n),{c,p})}}
    const L=[],seen=new Set();for(const o of Lv.L){const m=/^(.*?)\s*\((.*)\)\s*$/.exec(o.n),n=clean(m&&m[1]?m[1]:o.n),al=m?clean(m[2]):'';const z=nzName(n);if(!n||seen.has(z))continue;seen.add(z);
      const ct=o.c?asyCities().get(nzName(o.c)):null,b=B.get(z),cy=asyCityOf(n),p=(ct&&ct.p)||(cy&&cy.p)||(b&&b.p)||asyAcP(o.t)||(Object.values(ASYAC).includes(o.c)?o.c:'');
      L.push({n,al,c:(ct&&ct.c)||o.c&&!Object.values(ASYAC).includes(o.c)&&o.c||(cy&&cy.c)||(b&&b.c)||'',p,t:o.t||[],lv:1})}
    return ASY0=L}
  const L=[],seen=new Set();for(const ln of ASYD.split('\n')){const [p,c,ns]=ln.split('|');for(const n0 of (ns||'').split('،')){const n=clean(n0);if(!n||seen.has(nzName(n)))continue;seen.add(nzName(n));L.push({n,c:c||'',p:p||''})}}return ASY0=L}
/* نام‌هایی که در سندهای همین مغازه برای آبشده به کار رفته (با دفعات) + نام‌های تازه cfg.asy */
let ASYC=null;
function asyUsed(){const r=cfgRec()||{},sig=custs.length+'|'+((typeof DVN!=='undefined'&&DVN.m_custs)||0)+'|'+((r.asy||[]).length);if(ASYC&&ASYC.sig===sig&&ASYC.ref===custs)return ASYC.M;
  const M=new Map(),add=(n,k)=>{n=clean(n||'');if(!n||n.length>30)return;const z=nzName(n),o=M.get(z)||{n,k:0,t:''};o.k+=k?1:0;M.set(z,o)};
  (r.asy||[]).forEach(n=>add(n,0));
  try{for(const c of CU())for(const t of (c.txs||[])){if(t.del||t.type!=='inv')continue;for(const it of t.items||[])if(it&&it.ab&&it.lab)add(it.lab,1);for(const x of t.xr||[])if(x&&x.cat==='آبشده'&&x.lab)add(x.lab,1)}}catch(e){}
  ASYC={sig,ref:custs,M};return M}
/* شهر/استان مغازه: از نشانی مغازه (تنظیمات فاکتور)، وگرنه استانِ پرکاربردترین آزمایشگاه همین مغازه */
function asyHome(){const A=asyAll(),sh=(cfgRec()||{}).shop||{},w=clean(String(sh.ad||'').replace(/[،,.\-–/()]/g,' ')).split(/\s+/).filter(Boolean).map(nzName);
  if(w.length){const M=asyCities(),P=new Set(Object.values(ASYAC).map(nzName));for(let i=0;i<w.length;i++)for(const k of [2,1]){const z=w.slice(i,i+k).join(' ');if(k===2&&i+1>=w.length)continue;if(M.has(z))return M.get(z).p;const h=A.find(o=>o.c&&o.p&&nzName(o.c)===z);if(h)return h.p;if(P.has(z))return Object.values(ASYAC).find(p=>nzName(p)===z)}}
  const ac=asyAcP([{v:sh.tel||''}]);if(ac)return ac;
  let best=null;asyUsed().forEach(o=>{if(!best||o.k>best.k)best=o});if(best){const z=nzName(best.n),h=A.find(o=>nzName(o.n)===z);if(h)return h.p}return ''}
function asyAdd(n){n=clean(n||'');if(!n||n.length>30)return false;const z=nzName(n);if(asyAll().some(o=>nzName(o.n)===z)||asyUsed().has(z))return false;const r=cfgRec(1);r.asy=[...(r.asy||[]),n];ASYC=null;saveCu();return true}
/* فهرست زیر پله: بی‌جست‌وجو = «در سندهای همین مغازه» ← «نزدیک شما» ← همه به تفکیک استان؛ با جست‌وجو = یک فهرست مرتب */
function asyH(v){asyLoad();const q=clean(v||''),Q=q?srQ(q):null,A=asyAll(),U=asyUsed(),cur=nzName(q),home=asyHome(),tx=o=>o.n+' '+(o.al||'')+' '+o.c+' '+o.p+' '+(o.t||[]).map(p=>toEn(p.v).replace(/\D/g,'')).join(' ');
  const row=(o,k,np)=>{const on=nzName(o.n)===cur,sub=[o.c&&!nzName(o.n).includes(nzName(o.c))?o.c:'',!np&&o.p&&o.p!==o.c&&!nzName(o.n).includes(nzName(o.p))?o.p:''].filter(Boolean).join(' · '),T=(o.t||[]).map(p=>asyTel(p.v)).filter(x=>x.d.length>=4);
    const b=`<button type="button" class="asyr${on?' on':''}" data-act="asyPick" data-v="${esc(o.n)}"><span class="asyi">${on?ic('check'):ic('search')}</span><span class="asyn"><b>${srHl(o.n,Q)}</b>${sub||T.length?`<small>${sub?`<i>${esc(sub)}</i>`:''}${T.length?`${sub?'<span class="asyd">·</span>':''}<bdi dir="ltr">${esc(T[0].t)}${T.length>1?` +${toFa(T.length-1)}`:''}</bdi>`:''}</small>`:''}</span>${k?`<em>${toFa(k)} بار</em>`:''}</button>`;
    return T.length?`<div class="asyw">${b}<a class="asyt" href="tel:${esc(T[0].d)}" aria-label="تماس با ${esc(o.n)}">${ic('phone')}</a></div>`:b};
  const hd=t=>`<div class="asyh">${esc(t)}</div>`;let h='';const used=[...U.values()].filter(o=>o.k>0||!A.some(a=>nzName(a.n)===nzName(o.n))).sort((a,b)=>b.k-a.k);
  if(Q){const R=[];used.forEach(o=>{const a=A.find(x=>nzName(x.n)===nzName(o.n))||{n:o.n,c:'',p:''};if(srHit(tx(a),Q))R.push({o:a,k:o.k,r:srRank(a.n,Q)-.5})});
    A.forEach(o=>{if(R.some(x=>nzName(x.o.n)===nzName(o.n)))return;if(srHit(tx(o),Q))R.push({o,k:0,r:srRank(o.n,Q)+(o.p===home?-.25:0)})});
    R.sort((a,b)=>a.r-b.r||b.k-a.k);h=R.slice(0,80).map(x=>row(x.o,x.k)).join('');
    const ex=[...A,...used].some(o=>nzName(o.n)===cur);if(!ex)h+=`<button type="button" class="asyr nw" data-act="asyAdd" data-v="${esc(q)}"><span class="asyi">${ic('plus')}</span><b>افزودن «${esc(q)}»</b><small>به فهرست آزمایشگاه‌ها</small></button>`;
    if(!R.length&&ex)h=`<div class="asye">آزمایشگاهی با این نام نیست</div>`+h}
  else{const S=new Set();h+=asyStH();if(used.length){h+=hd('در سندهای همین مغازه');used.slice(0,10).forEach(o=>{const a=A.find(x=>nzName(x.n)===nzName(o.n))||{n:o.n,c:'',p:''};S.add(nzName(a.n));h+=row(a,o.k)})}
    if(home){const H=A.filter(o=>o.p===home&&!S.has(nzName(o.n)));if(H.length){h+=hd('نزدیک شما · '+home);H.forEach(o=>{S.add(nzName(o.n));h+=row(o,0,1)})}}
    let p0=null;A.filter(o=>!S.has(nzName(o.n))).sort((a,b)=>(a.p||'ي').localeCompare(b.p||'ي','fa')||a.n.localeCompare(b.n,'fa')).forEach(o=>{const p=o.p||'استان نامعلوم';if(p!==p0){h+=hd(p);p0=p}h+=row(o,0,1)})}
  return `<div class="asyl">${h}</div>`}
/* خط بالای فهرست: از کجا آمده و کی */
const ASYSN={kimia:'کیمیا',razi:'رازی‌گلد',bazar:'بازار طلا'};
function asyStH(){const L=asyLive(),n=asyAll().length;
  if(ASYLB&&!(L&&L.L.length))return `<div class="asys ld"><span class="asysp"></span><span>در حال گرفتن فهرست آزمایشگاه‌ها از سایت…</span></div>`;
  if(!(L&&L.L.length))return `<div class="asys"><span>فهرست داخلی برنامه · فهرست سایت هنوز نیامده</span><button type="button" data-act="asyRf">${ic('refresh')}<span>از سایت</span></button></div>`;
  const ok=(L.src||[]).filter(x=>x.ok).map(x=>ASYSN[x.k]||x.k),d=L.at?(D=>entDayL(D.getFullYear()+'-'+String(D.getMonth()+1).padStart(2,'0')+'-'+String(D.getDate()).padStart(2,'0')))(new Date(L.at)):'';
  return `<div class="asys"><span>${toFa(n)} آزمایشگاه از سایت${ok.length?' '+esc(ok.join('، ')):''}${d?' · '+esc(d):''}</span><button type="button" data-act="asyRf"${ASYLB?' disabled':''}>${ASYLB?'<span class="asysp"></span>':ic('refresh')}<span>تازه کن</span></button></div>`}
function asySt(){const G=$('stAs');if(!G)return;const s=G.querySelector('.asys');if(s)s.outerHTML=asyStH()}
function asyPaint(v,keep){const G=$('stAs');if(!G)return;const L0=G.querySelector('.asyl'),y=L0?L0.scrollTop:0;G.innerHTML=asyH(v);const L=G.querySelector('.asyl');if(L)L.scrollTop=keep?y:0}
ACT.asyPick=d=>{if(typeof labSet==='function')labSet(d.v,1)};
ACT.asyRf=()=>asyLoad(1);
ACT.asyAdd=d=>{const n=clean(d.v||'');if(!n)return;if(asyAdd(n))toast('«'+n+'» به فهرست آزمایشگاه‌ها اضافه شد');if(typeof labSet==='function')labSet(n,1)};
