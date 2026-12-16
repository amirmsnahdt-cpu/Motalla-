/* ---- v113.3 خواندن شبا، کارت و نام صاحب حساب از عکس (پنجره «واریز به مشتری») ----
   صاحب اپ: «برای واریزی به حساب، با یک عکس اطلاعات کارت وارد شود». عکس کارت بانکی، عکس صفحه پیام مشتری یا هر کاغذی که شبا/کارت دارد.
   همه چیز روی گوشی (همان tesseract برنامه + رقم‌خوان فارسی 15zz-zzy). حدس نمی‌زند: شبا فقط با رقم کنترلی درست (ibanOk) و کارت فقط با
   الگوریتم لون (luhn) و پیش‌شماره بانک شناخته‌شده پذیرفته می‌شود؛ نام فقط از خطی که «به نام / صاحب حساب / دارنده» دارد */
const CDSKW=/(?:نام\s*صاحب\s*حساب|صاحب\s*حساب|نام\s*دارنده(?:\s*(?:حساب|کارت))?|دارنده(?:\s*(?:حساب|کارت))?|به\s*نام|بنام|نام\s*و\s*نام\s*خانوادگی|نام(?=\s*[:：]))\s*[:：\-]?\s*/;/* v113.6: «نام:» تنها هم (کلمه «به» گاهی خوانده نمی‌شود) */
/* رشته‌های رقمی هر خط: پشت‌سرهم، با گروه‌های برعکس (tesseract گروه‌های عدد لاتین را در خط فارسی برعکس می‌نویسد)، و رشته‌های رقم‌خوان فارسی */
function cdsStreams(text,F){const S=new Set(),en=rcvFix(text||'');en.split(/\n/).forEach(l=>{const d=l.replace(/\D/g,'');if(d.length>=16)S.add(d);
    const r=l.replace(/\d+(?:[ \-–_.]+\d+)+/g,m=>m.split(/[ \-–_.]+/).reverse().join('')).replace(/\D/g,'');if(r.length>=16)S.add(r)});
  const all=en.replace(/\D/g,'');if(all.length>=16)S.add(all);
  const N=((F&&F.nums)||[]).map(n=>({v:String(n.v||'').replace(/\D/g,''),y:((n.y0||0)+(n.y1||0))/2,h:Math.max(1,(n.y1||0)-(n.y0||0))})).filter(n=>n.v);N.forEach(n=>{if(n.v.length>=16)S.add(n.v)});
  /* رقم‌های فارسی با خط تیره/فاصله گروه‌گروه خوانده می‌شوند و در خط راست‌به‌چپ ترتیب گروه‌ها برعکس دیده می‌شود: گروه‌های یک خط، هر دو ترتیب */
  const used=new Set();N.forEach((a,i)=>{if(used.has(i))return;const L=[a];used.add(i);N.forEach((b,j)=>{if(!used.has(j)&&Math.abs(b.y-a.y)<a.h*.6){L.push(b);used.add(j)}});if(L.length<2)return;const d=L.map(x=>x.v).join('');if(d.length>=16){S.add(d);S.add(L.map(x=>x.v).reverse().join(''))}});
  return [...S]}
/* v116.0 (صاحب اپ با عکس کارت ملی: «مثل اسکنر همه را درست بخواند؛ اسم صاحب حساب را نمی‌آورد؛ شبا را اشتباه گذاشت»):
   ریشه‌ها: (۱) شبا از به‌هم‌چسباندن رقم‌های چند خط ساخته می‌شد و از هر ۹۷ پنجره یکی رقم کنترلی درست دارد → شبای ساختگی «معتبر»؛
   (۲) فیلتر کلمه‌های بانکی تکه کلمه را می‌گرفت («بن» در «تنکابنی»، «شهر» در «شهرام»، «مهر» در «مهرداد») → نام کنار گذاشته می‌شد.
   حالا: هر عدد فقط از رقم‌های یک خط؛ کارت با لون و پیش‌شماره بانک (گروه‌های برعکس فقط با پیش‌شماره شناخته‌شده)؛
   شبا فقط با IR یا ۲۴ رقم یک خط + رقم کنترلی + کد بانک (ساختن شبا از شماره حساب آزمایش شد و شبای اشتباهِ «معتبر» می‌ساخت — کنار گذاشته شد)؛
   نام = رشته‌ای ۲ تا ۵ کلمه فارسی در یک خط (آشغال‌های کنارش جدا می‌شود)، کلمه‌های بانکی کلمه‌به‌کلمه */
const CXL={O:'0',o:'0',Q:'0',D:'0',I:'1',l:'1','|':'1',S:'5',s:'5',B:'8',Z:'2',z:'2','¢':'0'};
/* یک خط → رشته رقم‌ها (طبیعی و گروه‌های برعکس)؛ حرف‌های شبیه رقم کنار رقم اصلاح می‌شوند */
function cxLine(l){const t=rcvFix(l).replace(/[OoQDIl|SsBZz¢]/g,(c,i,s)=>/\d/.test(s[i-1]||'')||/\d/.test(s[i+1]||'')?CXL[c]:c);
  const G=[];(t.match(/\d+(?:[ .,،\-–_]\d+)*/g)||[]).forEach(m=>G.push(m.split(/[ .,،\-–_]/)));
  const nat=G.map(g=>g.join('')),rev=G.map(g=>g.slice().reverse().join(''));return {t,nat,rev,all:nat.join(''),allR:rev.join('')}}
const cxBkCode=n=>{for(const k in BANKS)if(BANKS[k]===n)return k;return ''};
/* بزرگ‌ترین زیررشته مشترک (ترتیبی) و جای رقم‌های b که در a پیدا شد */
function cxLcs(a,b){const n=a.length,m=b.length,D=Array.from({length:n+1},()=>new Int16Array(m+1));for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)D[i][j]=a[i-1]===b[j-1]?D[i-1][j-1]+1:Math.max(D[i-1][j],D[i][j-1]);
  const hit=new Uint8Array(m);let i=n,j=m;while(i&&j){if(a[i-1]===b[j-1]){hit[j-1]=1;i--;j--}else if(D[i-1][j]>=D[i][j-1])i--;else j--}return {n:D[n][m],hit}}
const CDSNW=new Set('بانک کارت شبا حساب شماره ملی ملت صادرات تجارت سپه مسکن کشاورزی رفاه پاسارگاد سامان پارسیان اقتصاد نوین آینده شهر سینا مهر ایران رسالت انصار توسعه تعاون کارآفرین گردشگری خاورمیانه پست قرض الحسنه اعتبار انقضا تاریخ رمز عضو شتاب شبکه بلو ویپاد مرکزی معتبر اینترنتی هدیه خرید بن مشتری انتقال واریز مبلغ ریال تومان دبیت دی سرمایه صنعت معدن حکمت زمین کوثر ملل نور قوامین مرکزی بانکی'.split(' '));
const CDSNO={test:v=>String(v||'').split(/[\s‌]+/).some(w=>CDSNW.has(w))};
function cxName(v){return v.replace(/^آمیر/,'امیر').replace(/\s+/g,' ').replace(/^(?:آقای|خانم|جناب|سرکار)\s+/,'').trim()}
/* ocr2 (صاحب اپ: «با عکس کارت همه اطلاعات حساب بدون خطا»): اندازه‌گیری روی ۱۶۳ عکس کارت/پیام ساختگی نشان داد
   شماره‌ها هیچ‌وقت اشتباه نبود ولی نام ۴۱ بار اشتباه گذاشته می‌شد («آخرین بازدید به‌تازگی»، «سلام وقت بخیر»، تکه‌های درهم) و نیمی از فیلدها خالی می‌ماند.
   - نام فقط وقتی پذیرفته می‌شود که خطش کلمه «به نام / صاحب حساب / دارنده» دارد یا با یک نام کوچک شناخته‌شده شروع می‌شود (فهرست نام‌های برنامه + CXFN)،
     نام کوچکی که در فهرست نیست ولی فقط در نقطه‌ها با یک نام فهرست فرق دارد («پاسمن»/«یاسمن») = خالی می‌ماند (نه اصلاح می‌شود، نه گذاشته می‌شود).
   - شبای دوخطی پشت کارت: «IR…» ته یک خط و بقیه رقم‌ها در خط بعدی همان خواننده، فقط وقتی دقیقاً ۲۴ رقم شود و رقم کنترلی و کد بانک درست باشد.
   - کارت عمودی: ۲ تا ۴ خط پشت‌سرهم که فقط گروه ۴ رقمی دارند (۱۶ رقم)، با لون و پیش‌شماره بانک.
   - دو نامزد هم‌امتیاز (دو کارت/دو شبای معتبر متفاوت) = هیچ‌کدام (حدس نمی‌زند). cn/inn = چند خواننده همان عدد را خوانده‌اند. */
const CXFN=new Set('ابوالقاسم ابوطالب اردشیر اردلان ارسلان اسفندیار اشکان افشین البرز ایرج ایوب بهمن بیژن پدرام پژمان پوریا تورج جهانگیر حبیب حجت حشمت خسرو داریوش ذبیح رحمت رستم رشید روزبه زکریا سالار سبحان ستار سروش سلمان سلیمان سیامک سیروس شاهرخ شاهین شهروز شهریار صابر صالح صفر طاهر عادل عارف عزیز عطا فتح‌الله فرامرز فرخ فردین فرهنگ فریبرز فریدون فیروز قادر قدرت قربان کاوه کیان کیانوش کیومرث لطف‌الله مازیار مالک مختار مراد مهرزاد مهرشاد میکائیل نعمت نصرالله هاشم هدایت همایون یحیی یدالله یونس تقی باقر نقی محمدعلی آرزو آزیتا آسیه آناهیتا آنیتا اختر ارغوان افروز الهه انسیه بنفشه بهار پانته‌آ پروانه پری پریا پریناز تارا حانیه حنانه حلما حکیمه درسا دلارام رعنا روشنک ژیلا ساجده سایه سلما سودابه سوگند سیما شادی شراره شهره شهین شیوا صفورا طناز عارفه عسل غزل فخری فرانک فروزان فریماه قدسی کتایون گلی گیتی لاله لعیا ماندانا مهدیس مهرانه مهوش مونا میترا نازی ندا نسیم نگین نیره هدیه هنگامه ویدا یلدا'.split(' '));
const cxNz=w=>String(w||'').replace(/ي/g,'ی').replace(/ك/g,'ک');
const CXT=new Set(['سید','سیده','حاج','حاجی','آقا','بانو','خانم','میر']);
function cxFirst(w){w=cxNz(w);const has=x=>x.length>=2&&!CXT.has(x)&&(FEM.has(x)||MAL.has(x)||CXFN.has(x));if(has(w))return 1;const z=w.replace(/‌/g,'');if(has(z))return 1;
  const m=z.match(/^(سیده|سید|میر)(.+)$/);if(m&&has(m[2]))return 1;for(let i=2;i<=z.length-2;i++)if(has(z.slice(0,i))&&has(z.slice(i)))return 1;return 0}
const cxSq=v=>cxNz(v).replace(/[\s‌]/g,'');
/* اسکلت بی‌نقطه یک کلمه: حرف‌هایی که فقط در نقطه فرق دارند یکی حساب می‌شوند */
const CXSKM=(()=>{const M={};[['بپتثنیئ','B'],['جچحخ','J'],['دذ','D'],['رزژ','R'],['سش','S'],['صض','C'],['طظ','T'],['عغ','A'],['فق','F'],['کگ','K'],['اآأإ','ا']].forEach(([l,c])=>{for(const ch of l)M[ch]=c});return M})();
function cxSk(w){w=cxNz(w).replace(/‌/g,'');let o='';for(let i=0;i<w.length;i++){const ch=w[i],last=i===w.length-1;o+=last&&(ch==='ن'||ch==='ی'||ch==='ف'||ch==='ق')?ch:(CXSKM[ch]||ch)}return o}
let CXSI=null;
function cxTwin(w){if(!CXSI){CXSI=new Map();for(const S of [FEM,MAL,CXFN])S.forEach(n=>{if(CXT.has(n))return;const k=cxSk(n);if(!CXSI.has(k))CXSI.set(k,n)})}return !cxFirst(w)&&CXSI.has(cxSk(w))}
function cdsFind(T){/* T = [{t:text, F:fd?, fa:1 Persian reader, ys:[y of each line]?}] */
  const L=[];T.forEach((x,ti)=>{let li=0;String(x.t||'').split(/\n/).forEach((l,k)=>{if(l.trim())L.push({...cxLine(l),raw:l,ti,li:li++,fa:x.fa,y:x.ys?x.ys[k]:null})})});
  /* کارت: هر خواننده یک رأی */
  const CC=new Map();const addC=(w,sc,x,ys)=>{if(!/^[56]\d{15}$/.test(w)||!luhn(w))return;let o=CC.get(w);if(!o)CC.set(w,o={sc:0,r:new Set(),ys});o.sc+=sc;o.r.add(x.ti)};
  L.forEach(x=>{for(const [s,rv] of [[x.all,0],[x.allR,1]]){for(let i=0;i+16<=s.length;i++){const w=s.slice(i,i+16),bk=!!bankOfCard(w);if(rv&&!bk)continue;if(!bk&&!(s.length===16&&x.nat.length===4&&x.nat.every(g=>g.length===4)))continue;addC(w,(bk?3:0)+(rv?0:1)+(s.length===16?1:0),x,[x.y])}}});
  const o4=z=>!!z&&/^\D{0,2}\d{4}(?:[ \-–]\d{4})*\D{0,2}$/.test(z.t.trim());
  L.forEach((x,i)=>{if(!o4(x))return;const pv=L[i-1];if(pv&&pv.ti===x.ti&&pv.li===x.li-1&&o4(pv))return;let s='',ys=[],j=i;while(L[j]&&L[j].ti===x.ti&&L[j].li===x.li+(j-i)&&o4(L[j])&&s.length<16){s+=L[j].all;ys.push(L[j].y);j++}if(j-i>=2&&s.length===16&&bankOfCard(s))addC(s,4,x,ys)});
  let card='',cs=0,cn=0,cy=null,tie=0;CC.forEach((v,w)=>{if(v.sc>cs){cs=v.sc;card=w;cn=v.r.size;cy=v.ys;tie=0}else if(v.sc===cs)tie=1});if(tie){card='';cn=0;cy=null}
  const K=card?cxBkCode(bankOfCard(card)):'';
  /* شبا: IR یا ۲۴ رقم یک خط؛ یا «IR…» ته یک خط و بقیه رقم‌ها در خط بعدی */
  const IC=new Map();const addI=(w,sc,ti)=>{if(!/^\d{24}$/.test(w)||!ibanOk('IR'+w)||!BANKS[w.slice(2,5)])return;let o=IC.get(w);if(!o)IC.set(w,o={sc:0,r:new Set()});o.sc+=sc+(K&&w.slice(2,5)===K?2:0);o.r.add(ti)};
  let ibx=0;L.forEach((x,i)=>{const tt=x.t.replace(/[ .,،\-–_]/g,''),m=tt.match(/[I1l|][RK](\d{24})/i);if(m)addI(m[1],4,x.ti);if(/[I1l|][RK]\d{14,}/i.test(tt)||x.all.length>=20&&!(card&&x.all.includes(card.slice(0,8))))ibx=1;
    for(const s of [x.all,x.allR])for(let j=0;j+24<=s.length;j++)addI(s.slice(j,j+24),s.length<=26?2:1,x.ti);
    const h=tt.match(/[I1l|][RK](\d{6,22})$/i),y=L[i+1];if(h&&y&&y.ti===x.ti&&y.li===x.li+1){ibx=1;const need=24-h[1].length,yt=y.t.replace(/[\s.,،\-–_]/g,'');if(/^\d+$/.test(yt)&&yt.length===need){addI(h[1]+yt,3,x.ti);if(y.allR!==y.all&&y.allR.length===need)addI(h[1]+y.allR,2,x.ti)}}});
  /* فارسی: گروه‌های رقم‌خوان فارسی یک خط (پیام مشتری با رقم فارسی) */
  T.forEach((x,ti)=>{if(!x.F)return;cdsStreams('',x.F).forEach(s=>{if(s.length<=26)for(let i=0;i+24<=s.length;i++)addI(s.slice(i,i+24),1,ti);for(let i=0;i+16<=s.length;i++){const w=s.slice(i,i+16);if(bankOfCard(w)&&!card&&luhn(w)){card=w;cn=2;cy=null}}})});
  let iban='',is=0,inn=0,it=0;IC.forEach((v,w)=>{if(v.sc>is){is=v.sc;iban=w;inn=v.r.size;it=0}else if(v.sc===is)it=1});if(it){iban='';inn=0;ibx=1}if(card&&iban.includes(card)){card='';cn=0}
  /* نام صاحب حساب */
  const C=[],ci=card?L.findIndex(x=>x.fa&&(x.all.includes(card.slice(0,8))||x.allR.includes(card.slice(0,8)))):-1;
  L.forEach((x,i)=>{if(!x.fa)return;const raw=cxNz(x.raw),kw=raw.match(CDSKW),src=kw?raw.slice(kw.index+kw[0].length):raw;
    (src.match(/[آ-یءؤئأإۀةژچگپ]+(?:[\s‌]+[آ-یءؤئأإۀةژچگپ]+){0,5}/g)||[]).forEach((v,vi)=>{if(kw&&vi)return;let W=cxName(v).split(/\s+/).filter(Boolean);
      if(!kw){while(W.length>2&&!cxFirst(W[0])&&!CXT.has(W[0]))W.shift();if(W.length>2&&(W[0]==='نام'||W[0]==='بنام'))W.shift()}
      while(W.length>2&&(CDSNW.has(W[W.length-1])||W[W.length-1].replace(/‌/g,'').length<2))W.pop();if(W.length>4)W=W.slice(0,4);
      const fi=CXT.has(W[0])&&W.length>2?1:0;if(W.length<2||W.some(w=>w.replace(/‌/g,'').length<2)||CDSNO.test(W.join(' ')))return;const first=cxFirst(W[fi])||cxFirst(W[0]);if(!kw&&!first)return;if(!first&&cxTwin(W[fi]))return;
      const near=ci>=0?Math.max(0,4-Math.abs(i-ci)):0;C.push({v:W.join(' '),sc:(kw?20:0)+(first?6:0)+near+(W.length>=3?1:0),y:x.y})})});
  C.sort((a,b)=>b.sc-a.sc);let holder='',hy=null;if(C.length){const a=C[0],b=C.find(c=>cxSq(c.v)!==cxSq(a.v));if(!b||a.sc>=b.sc+2){holder=a.v;hy=a.y}}
  return {iban,card,holder,ibc:0,ibx:!iban&&ibx?1:0,cn,inn,cy,hy}}
let CDS=null,CDSE=null;
/* خواندن دوم فقط انگلیسی: عدد لاتین داخل خط فارسی را tesseract فارسی تکه‌تکه و برعکس می‌نویسد؛ این یکی رقم‌ها را به همان ترتیب می‌خواند */
async function cdsEng(){if(CDSE)return CDSE;await ocrLib();CDSE=window.Tesseract.createWorker(['eng'],1,{workerPath:ocrUrl('worker.min.js'),corePath:ocrUrl('tesseract-core-lstm.wasm.js'),langPath:new URL('ocr',location.href).href,workerBlobURL:false,gzip:true});
  try{return await CDSE}catch(e){CDSE=null;throw e}}
/* v113.6 (صاحب اپ: «اطلاعات از روی عکس کارت خیلی زمانش زیاد است»): هر جهت عکس یک بار، و دو خواننده هم‌زمان (نه پشت سر هم):
   فارسی+انگلیسی با یک تلاش (نه دو) و فقط‌انگلیسی؛ عکس تا ۱۶۰۰ پیکسل؛ چرخاندن فقط وقتی در جهت اول چیزی پیدا نشد؛
   کارتِ تنها (بدون نشانه شبا) با پیدا شدن شماره کارت تمام می‌شود. خواننده‌ها با باز شدن پنجره «واریز به مشتری» از قبل گرم می‌شوند (cdsWarm) */
const cdsSm=im=>{const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,k=Math.min(1,1600/Math.max(W,H));if(k>=1)return im;const c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c};
function cdsWarm(){if(cdsWarm.on)return;cdsWarm.on=1;setTimeout(()=>{try{ocrWorker().catch(()=>{});cdsEng().catch(()=>{})}catch(_){}},400)}
/* ocr2 خواندن از «صفحه بازچینی‌شده» (15zz-zzzp): خط‌های نوشته کارت جدا، صاف و سیاه‌روی‌سفید می‌شوند و هر دو خواننده همان صفحه کوچک را می‌خوانند
   (روی مجموعه آزمایشی: شماره کارت ۸۰ → بالای ۱۰۰ از ۱۴۰، میانه زمان ۵٫۳ ثانیه → حدود ۲). اگر چیزی پیدا نشد صفحه وارونه (عکس سر و ته)، و در آخر روش قبلی (کل عکس).
   تأیید با خواندن دوم: شماره کارتی که فقط یک خواننده داده، یک بار دیگر از همان خط با اندازه دیگر و فقط‌رقم خوانده می‌شود؛ یکی نبود = خالی می‌ماند.
   (خواندن دوم برای نام آزمایش شد و کنار رفت: خطای نقطه‌ای را دوباره همان‌طور می‌خواند و ۱۶ نام درست را هم رد می‌کرد.) */
async function cdsBoth(W,E,pg){const [A,B]=await Promise.all([ocrRec(W,pg,6,{lines:1}).catch(()=>null),E?ocrRec(E,pg,6,{lines:1}).catch(()=>null):null]);
  const mk=(R,fa)=>R&&R.lines?{t:R.lines.map(l=>l.t).join('\n'),ys:R.lines.map(l=>(l.y0+l.y1)/2),fa}:{t:'',ys:[],fa};const a=mk(A,1),b=mk(B,0);
  if(/[۰-۹٠-٩]{4}/.test(a.t)&&typeof fdScan==='function'){try{if(typeof FDT!=='undefined'&&!FDT&&document.fonts)await Promise.all(['400','700','900'].map(w=>document.fonts.load(w+' 40px Vazirmatn').catch(()=>0)));a.F=fdScan(pg,[])}catch(_){}}return [a,b]}
async function cdsSure(cv,P,fl,f,W,E){
  if(f.card&&f.cn<2){let ok=0;const pg=f.cy?oclAgain(cv,P,f.cy,44,fl):null;if(pg)for(const R of [E,W]){if(!R||ok)continue;try{const t=await ocrRec(R,pg,6,R===E?{par:{tessedit_char_whitelist:'0123456789 '}}:null);
        if(rcvFix(t).replace(/\D/g,'').includes(f.card)||cdsFind([{t}]).card===f.card)ok=1}catch(_){}}if(!ok){f.card='';f.cn=0;f.unsure=1}}
  return f}
async function cdsLegacy(im,W,E,t0){const ord=rcvAxis(im)?[270,90,0]:[0,90,270];let best={iban:'',card:'',holder:'',ibc:0,ibx:0};const sc=x=>(x.iban?2:0)+(x.card?1:0)+(x.holder?.5:0);
  const eng=async src=>{if(!E)return [];const o=[];for(const m of [3,11]){try{o.push(await ocrRec(E,src,m,null))}catch(_){}}return o};
  for(let n=0;n<ord.length;n++){if(performance.now()-t0>(n?11000:7000))break;cdsPaint('خواندن کل عکس…');const d=ord[n],src=d?rcvRot(im,d):im;
    const [R,te]=await Promise.all([rcpRead(src,W,{maxTries:1,budgetMs:8000}).catch(()=>null),eng(src)]);
    const tf=(R&&R.text)||'',f=cdsFind([{t:tf,F:R&&R.fd,fa:1},...te.map(t=>({t}))]);
    if(sc(f)>sc(best))best={...f,holder:f.holder||best.holder,ibx:f.ibx||best.ibx};else{if(!best.holder&&f.holder)best.holder=f.holder;if(f.ibx)best.ibx=1}
    if(best.card||best.iban)break}
  return best}
async function cdsRun(url){const [W,E]=await Promise.all([ocrWorker(),cdsEng().catch(()=>null)]);let im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=url});
  const t0=performance.now(),cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;cv.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0);im=cdsSm(im);
  let best={iban:'',card:'',holder:'',ibc:0,ibx:0},P=null,via='';const dbg=window.__cdsDbg?{steps:[]}:null;try{P=oclPage(cv,{})}catch(_){}
  if(P&&P.lines>=2)for(const fl of [0,1]){cdsPaint(fl?'خواندن دوباره (عکس وارونه)…':'در حال اسکن کارت…');const [a,b]=await cdsBoth(W,E,fl?oclFlip(P.page):P.page);let f=cdsFind([a,b]);
      if(dbg)dbg.steps.push({fl,ms:Math.round(performance.now()-t0),fa:a.t,en:b.t,f:{...f}});
      if(f.card)f=await cdsSure(cv,P,fl,f,W,E);if(f.ibx)best.ibx=1;
      if(f.card||f.iban){best={...f,ibx:f.ibx||best.ibx};via=fl?'flip':'page';break}
      /* همین جهت خوانا بود (کلمه‌های کارت دیده شد) → وارونه کردن چیزی اضافه نمی‌کند */
      if(/بانک|کارت|شبا|انقضا|حساب|cvv|bank|IR\d{6}/i.test(a.t+' '+b.t))break}
  if(!best.card&&!best.iban){const r=await cdsLegacy(im,W,E,t0);if(dbg)dbg.steps.push({legacy:1,ms:Math.round(performance.now()-t0),f:{...r}});if(r.card||r.iban){best={...r,ibx:r.ibx||best.ibx};via='old'}else if(r.ibx)best.ibx=1}
  best.via=via;if(dbg){dbg.page=P?{lines:P.lines,vert:P.vert,ms:P.ms}:null;best.dbg=dbg}return best}
/* v116.0 «مثل اسکنر»: عکس کوچک کارت با خط اسکن که بالا و پایین می‌رود؛ بعد از خواندن همان عکس با تیک/علامت */
let CDSU='';
function cdsPaint(s,k){const e=$('cdsS');if(!e)return;e.className='cdss'+(k?' '+k:'')+(CDSU?' hasv':'');
  const th=CDSU?`<span class="cdsv${k?'':' run'}"><img src="${CDSU}" alt=""><i></i></span>`:(k?'':'<i class="rcvsp"></i>');e.innerHTML=s?th+'<span>'+s+'</span>':'';e.hidden=!s}
document.addEventListener('change',async e=>{const I=e.target;if(!I||!I.matches||!I.matches('input[data-cds]'))return;const f=I.files&&I.files[0];I.value='';if(!f||!WD)return;
  if(CDS){toast('عکس قبلی هنوز در حال خواندن است');return}// v132.3 خواسته صاحب اپ، نتیجهٔ دیرهنگام اسکن جای شبای انتخاب‌شده از سابقه ننشیند
  const target=WD;CDS=1;let url;try{url=await shrink(f)}catch(_){CDS=null;toast('عکس باز نشد',true);return}
  if(WD!==target){CDS=null;return}CDSU=url;cdsPaint('در حال اسکن کارت…');let r;try{r=await cdsRun(url)}catch(_){r=null}CDS=null;if(WD!==target)return;wdRead();
  if(!r||(!r.iban&&!r.card)){cdsPaint('شبا یا کارتی در عکس پیدا نشد؛ کارت را صاف، نزدیک و بدون نور براق بگیرید یا دستی بزنید'+(WD.iban||WD.card?' · اطلاعات قبلی دست نخورد':''),'bad');return}
  /* ocr2 یک عکس = یک حساب: فیلدی که این عکس نخواند و از عکس قبلی مانده بود، اگر با کارت/شبای تازه نمی‌خواند (کارت یا شبای دیگری است، یا بانکش فرق دارد)
     پاک می‌شود؛ اگر دستی زده شده بود می‌ماند و هشدار داده می‌شود. جلوی کارت و بعد پشت همان کارت (شبا) همدیگر را کامل می‌کنند. */
  const prev={iban:WD.iban||'',card:WD.card||'',holder:WD.holder||''},by=WD.cds||{},got=[],gone=[],kept=[],bk=r.card?bankOfCard(r.card):'';
  const cb=v=>v?canon(v):'',bkI=v=>v&&v.length===24?cb(ibanBank('IR'+v)):'',bkC=v=>v?cb(bankOfCard(v)):'',nb=r.card?bkC(r.card):bkI(r.iban);
  const diff=!!((r.card&&prev.card&&r.card!==prev.card)||(r.iban&&prev.iban&&r.iban!==prev.iban));
  if(r.iban){if(r.iban!==prev.iban)got.push('شبا');WD.iban=r.iban}if(r.card){if(r.card!==prev.card)got.push('کارت'+(bk?' '+bk:''));WD.card=r.card}if(r.holder){if(r.holder!==prev.holder)got.push('نام صاحب حساب');WD.holder=r.holder}
  const pbI=bkI(String(prev.iban).replace(/\D/g,'')),pbC=bkC(prev.card),clash=diff||!!(nb&&((!r.iban&&pbI&&pbI!==nb)||(!r.card&&pbC&&pbC!==nb)));
  const stale=(k,lab,obk)=>{if(r[k]||!prev[k])return;if(!(diff||(nb&&obk&&obk!==nb)||(k==='holder'&&clash)))return;if(by[k]){WD[k]='';gone.push(lab)}else kept.push(lab)};
  stale('iban','شبای قبلی',pbI);stale('card','شماره کارت قبلی',pbC);stale('holder','نام قبلی','');
  WD.cds={iban:r.iban?true:!!(WD.iban&&by.iban),card:r.card?true:!!(WD.card&&by.card),holder:r.holder?true:!!(WD.holder&&by.holder)};wdShow();
  const jn=a=>a.length>1?a.slice(0,-1).join('، ')+' و '+a[a.length-1]:a[0]||'',miss=[];
  if(!r.iban)miss.push(WD.iban?'شبا در این عکس خوانده نشد (همان قبلی مانده)':'شبا را از روی عکس مطمئن نخواندم (شبای اشتباه نمی‌گذارم)؛ دستی بزنید یا از پشت کارت/پیام شبا عکس بدهید');
  if(!r.card&&!WD.card&&r.unsure)miss.push('شماره کارت مطمئن خوانده نشد');if(!r.holder&&!WD.holder)miss.push('نام صاحب حساب خوانده نشد');
  if(gone.length)miss.push(jn(gone)+' پاک شد (مال عکس قبلی بود)');if(kept.length)miss.push(jn(kept)+' که از قبل بود با این عکس نمی‌خواند؛ نگاه کنید');
  cdsPaint((got.length?jn(got)+' از عکس پر شد':'همان اطلاعات قبلی بود')+' · با کارت مقایسه کنید'+(miss.length?' · '+miss.join(' · '):''),r.iban&&!kept.length?'ok':'w');
  try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}});
/* دکمه‌های عکس کنار عنوان «حساب بانکی مشتری» */
const cdsBtns=()=>`<div class="cdsr"><span class="cdst">${ic('cam')}<span><b>پر کردن با عکس</b><small>عکس کارت، شبا یا پیام مشتری</small></span></span>${phPair(null,{attr:'data-cds="1"',cls:'sm',multi:false})}</div>`;
