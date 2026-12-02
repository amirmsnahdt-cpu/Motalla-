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
function cdsFind(T){/* T = [{t:text, F:fd?, fa:1 Persian reader}] */
  const L=[];T.forEach((x,ti)=>String(x.t||'').split(/\n/).forEach((l,li)=>{if(l.trim())L.push({...cxLine(l),raw:l,ti,li,fa:x.fa})}));
  /* کارت */
  const CC=new Map();const addC=(w,sc)=>{if(!/^[56]\d{15}$/.test(w)||!luhn(w))return;CC.set(w,(CC.get(w)||0)+sc)};
  L.forEach(x=>{for(const [s,rv] of [[x.all,0],[x.allR,1]]){for(let i=0;i+16<=s.length;i++){const w=s.slice(i,i+16),bk=!!bankOfCard(w);if(rv&&!bk)continue;if(!bk&&!(s.length===16&&x.nat.length===4&&x.nat.every(g=>g.length===4)))continue;addC(w,(bk?3:0)+(rv?0:1)+(s.length===16?1:0))}}});
  let card='',cs=0;CC.forEach((v,w)=>{if(v>cs){cs=v;card=w}});
  const K=card?cxBkCode(bankOfCard(card)):'';
  /* شبا: IR یا ۲۴ رقم یک خط */
  const IC=new Map();const addI=(w,sc)=>{if(!/^\d{24}$/.test(w)||!ibanOk('IR'+w)||!BANKS[w.slice(2,5)])return;IC.set(w,(IC.get(w)||0)+sc+(K&&w.slice(2,5)===K?2:0))};
  let ibx=0;L.forEach(x=>{const tt=x.t.replace(/[ .,،\-–_]/g,''),m=tt.match(/[I1l|][RK](\d{24})/i);if(m)addI(m[1],4);if(/[I1l|][RK]\d{14,}/i.test(tt)||x.all.length>=20&&!(card&&x.all.includes(card.slice(0,8))))ibx=1;
    for(const s of [x.all,x.allR])for(let i=0;i+24<=s.length;i++)addI(s.slice(i,i+24),s.length<=26?2:1)});
  /* فارسی: گروه‌های رقم‌خوان فارسی یک خط (پیام مشتری با رقم فارسی) */
  T.forEach(x=>{if(!x.F)return;cdsStreams('',x.F).forEach(s=>{if(s.length<=26)for(let i=0;i+24<=s.length;i++)addI(s.slice(i,i+24),1);for(let i=0;i+16<=s.length;i++){const w=s.slice(i,i+16);if(bankOfCard(w)&&!card&&luhn(w))card=w}})});
  let iban='',is=0;IC.forEach((v,w)=>{if(v>is){is=v;iban=w}});if(card&&iban.includes(card))card='';
  const ibc=0;
  /* نام صاحب حساب */
  let holder='',hs=-1;const ci=card?L.findIndex(x=>x.all.includes(card.slice(0,8))):-1;
  L.forEach((x,i)=>{if(!x.fa)return;const kw=x.raw.match(CDSKW),src=kw?x.raw.slice(kw.index+kw[0].length):x.raw;
    (src.match(/[آ-یءؤئأإۀةكيژچگپ]+(?:[\s‌]+[آ-یءؤئأإۀةكيژچگپ]+){0,5}/g)||[]).forEach(v=>{v=cxName(v);const W=v.split(/\s+/).filter(Boolean);
      if(W.length<(kw?1:2)||W.length>5||W.some(w=>w.length<2)||v.replace(/[\s‌]/g,'').length<(kw?3:6)||CDSNO.test(v))return;
      const near=ci>=0&&L[ci].ti===x.ti?Math.max(0,4-Math.abs(x.li-L[ci].li)):0,sc=(kw?20:0)+near+(W.length>=3?2:W.length===2?1:0)+v.length/40;if(sc>hs){hs=sc;holder=v}})});
  return {iban,card,holder,ibc,ibx:!iban&&ibx?1:0}}
let CDS=null,CDSE=null;
/* خواندن دوم فقط انگلیسی: عدد لاتین داخل خط فارسی را tesseract فارسی تکه‌تکه و برعکس می‌نویسد؛ این یکی رقم‌ها را به همان ترتیب می‌خواند */
async function cdsEng(){if(CDSE)return CDSE;await ocrLib();CDSE=window.Tesseract.createWorker(['eng'],1,{workerPath:ocrUrl('worker.min.js'),corePath:ocrUrl('tesseract-core-lstm.wasm.js'),langPath:new URL('ocr',location.href).href,workerBlobURL:false,gzip:true});
  try{return await CDSE}catch(e){CDSE=null;throw e}}
/* v113.6 (صاحب اپ: «اطلاعات از روی عکس کارت خیلی زمانش زیاد است»): هر جهت عکس یک بار، و دو خواننده هم‌زمان (نه پشت سر هم):
   فارسی+انگلیسی با یک تلاش (نه دو) و فقط‌انگلیسی؛ عکس تا ۱۶۰۰ پیکسل؛ چرخاندن فقط وقتی در جهت اول چیزی پیدا نشد؛
   کارتِ تنها (بدون نشانه شبا) با پیدا شدن شماره کارت تمام می‌شود. خواننده‌ها با باز شدن پنجره «واریز به مشتری» از قبل گرم می‌شوند (cdsWarm) */
const cdsSm=im=>{const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,k=Math.min(1,1600/Math.max(W,H));if(k>=1)return im;const c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c};
function cdsWarm(){if(cdsWarm.on)return;cdsWarm.on=1;setTimeout(()=>{try{ocrWorker().catch(()=>{});cdsEng().catch(()=>{})}catch(_){}},400)}
async function cdsRun(url){const [W,E]=await Promise.all([ocrWorker(),cdsEng().catch(()=>null)]);let im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=url});im=cdsSm(im);
  const ord=rcvAxis(im)?[270,90,0]:[0,90,270],t0=performance.now();let best={iban:'',card:'',holder:'',ibc:0,ibx:0};const sc=x=>(x.iban?(x.ibc?1.5:2):0)+(x.card?1:0)+(x.holder?.5:0);
  /* خواننده انگلیسی: یک بار معمولی، یک بار «پراکنده» (PSM 11) که رقم‌های روی زمینه شلوغ کارت را بهتر جدا می‌کند — هم‌زمان با خواننده فارسی */
  const eng=async src=>{if(!E)return [];const o=[];try{o.push((await E.recognize(src)).data.text||'')}catch(_){}
    try{await E.setParameters({tessedit_pageseg_mode:'11'});o.push((await E.recognize(src)).data.text||'')}catch(_){}finally{try{await E.setParameters({tessedit_pageseg_mode:'3'})}catch(_){}}return o};
  for(let n=0;n<ord.length;n++){if(n&&performance.now()-t0>12000)break;cdsPaint(n?'چرخاندن عکس و خواندن دوباره…':'در حال اسکن کارت…');const d=ord[n],src=d?rcvRot(im,d):im;
    const [R,te]=await Promise.all([rcpRead(src,W,{maxTries:1,budgetMs:9000}).catch(()=>null),eng(src)]);
    const tf=(R&&R.text)||'',f=cdsFind([{t:tf,F:R&&R.fd,fa:1},...te.map(t=>({t}))]);
    if(sc(f)>sc(best))best={...f,holder:f.holder||best.holder,ibx:f.ibx||best.ibx};else{if(!best.holder&&f.holder)best.holder=f.holder;if(f.ibx)best.ibx=1}
    if(best.iban&&!best.ibc)break;
    const tx=tf+'\n'+te.join('\n');
    if(best.card&&!/IR|شبا|ﺷﺒﺎ/i.test(tx)&&!/\d{20,}/.test(tx.replace(/[\s\-]/g,'')))break;
    if(best.card||best.iban)break/* کارت پیدا شد: جهت درست است؛ چرخاندن چیزی اضافه نمی‌کند */}
  return best}
/* v116.0 «مثل اسکنر»: عکس کوچک کارت با خط اسکن که بالا و پایین می‌رود؛ بعد از خواندن همان عکس با تیک/علامت */
let CDSU='';
function cdsPaint(s,k){const e=$('cdsS');if(!e)return;e.className='cdss'+(k?' '+k:'')+(CDSU?' hasv':'');
  const th=CDSU?`<span class="cdsv${k?'':' run'}"><img src="${CDSU}" alt=""><i></i></span>`:(k?'':'<i class="rcvsp"></i>');e.innerHTML=s?th+'<span>'+s+'</span>':'';e.hidden=!s}
document.addEventListener('change',async e=>{const I=e.target;if(!I||!I.matches||!I.matches('input[data-cds]'))return;const f=I.files&&I.files[0];I.value='';if(!f||!WD)return;
  if(CDS){toast('عکس قبلی هنوز در حال خواندن است');return}CDS=1;let url;try{url=await shrink(f)}catch(_){CDS=null;toast('عکس باز نشد',true);return}
  CDSU=url;cdsPaint('در حال اسکن کارت…');let r;try{r=await cdsRun(url)}catch(_){r=null}CDS=null;if(!WD)return;wdRead();
  if(!r||(!r.iban&&!r.card)){cdsPaint('شبا یا کارتی در عکس پیدا نشد؛ کارت را صاف، نزدیک و بدون نور براق بگیرید یا دستی بزنید','bad');return}
  const got=[],bk=r.card?bankOfCard(r.card):'';if(r.iban&&r.iban!==WD.iban){WD.iban=r.iban;got.push('شبا')}if(r.card&&r.card!==WD.card){WD.card=r.card;got.push('کارت'+(bk?' '+bk:''))}if(r.holder){WD.holder=r.holder;got.push('نام صاحب حساب')}
  WD.cds={iban:!!r.iban,card:!!r.card,holder:!!r.holder};wdShow();
  const jn=a=>a.length>1?a.slice(0,-1).join('، ')+' و '+a[a.length-1]:a[0]||'',miss=r.iban?'':' · شبا را از روی عکس مطمئن نخواندم (شبای اشتباه نمی‌گذارم)؛ دستی بزنید یا از پشت کارت/پیام شبا عکس بدهید';
  cdsPaint((got.length?jn(got)+' از عکس پر شد':'همان اطلاعات قبلی بود')+' · با کارت مقایسه کنید'+miss,r.iban?'ok':'w');
  try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}});
/* دکمه‌های عکس کنار عنوان «حساب بانکی مشتری» */
const cdsBtns=()=>`<div class="cdsr"><span class="cdst">${ic('cam')}<span><b>پر کردن با عکس</b><small>عکس کارت، شبا یا پیام مشتری</small></span></span>${phPair(null,{attr:'data-cds="1"',cls:'sm',multi:false})}</div>`;
