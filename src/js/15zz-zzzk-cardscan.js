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
function cdsFind(text,F){const st=cdsStreams(text,F),en=rcvFix(text||'');let iban='',card='';
  /* شبا: اول بعد از IR، بعد هر ۲۴ رقمی که رقم کنترلی‌اش درست است */
  const ir=en.replace(/[ \-–_.]/g,'').match(/I\s*R\s*(\d{24})/gi)||[];for(const m of ir){const d=m.replace(/\D/g,'').slice(-24);if(ibanOk('IR'+d)){iban=d;break}}
  if(!iban)for(const s of st){for(let i=0;i+24<=s.length;i++){const w=s.slice(i,i+24);if(w[2]==='0'&&ibanOk('IR'+w)){iban=w;break}}if(iban)break}
  /* کارت: ۱۶ رقم، لون درست، پیش‌شماره بانک ایرانی؛ تکه‌ای از همان شبا نباشد */
  const cOk=w=>luhn(w)&&!!bankOfCard(w)&&!(iban&&iban.includes(w));
  for(const s of st){for(let i=0;i+16<=s.length;i++){const w=s.slice(i,i+16);if(/^[56]/.test(w)&&cOk(w)){card=w;break}}if(card)break}
  /* v114.2 (صاحب اپ: «با عکس کارت همه موارد، اسم و شبا و شماره کارت، سر جایش بنشیند»): رقم‌های برجسته کارت گاهی حرف خوانده می‌شوند
     (O→0، I/l→1، S→5، B→8، Z→2)؛ چهار گروه چهارتایی یک خط اصلاح و با لون سنجیده می‌شود؛ یک خط که فقط ۱۶ رقم دارد با لون کافی است (پیش‌شماره ناشناس هم) */
  if(!card){const M={O:0,o:0,Q:0,D:0,I:1,l:1,'|':1,S:5,s:5,B:8,Z:2,z:2};
    for(const l of en.split(/\n/)){const g=l.match(/[\dOoQDIl|SsBZz]{4}[ \-–_.]{0,3}[\dOoQDIl|SsBZz]{4}[ \-–_.]{0,3}[\dOoQDIl|SsBZz]{4}[ \-–_.]{0,3}[\dOoQDIl|SsBZz]{4}/);if(!g)continue;
      const w=g[0].replace(/[ \-–_.]/g,'').replace(/[OoQDIl|SsBZz]/g,c=>M[c]);if(/^[56]\d{15}$/.test(w)&&luhn(w)&&!(iban&&iban.includes(w))){card=w;break}}}
  if(!card)for(const s of st){if(s.length===16&&/^[56]/.test(s)&&luhn(s)&&!(iban&&iban.includes(s))){card=s;break}}
  /* نام صاحب حساب */
  let holder='';for(const l of String(text||'').split(/\n/)){const m=l.match(CDSKW);if(!m)continue;let v=l.slice(m.index+m[0].length).replace(/[^؀-ۿ‌\s]/g,' ').replace(/\s+/g,' ').trim();
    v=v.replace(/^(?:آقای|خانم|جناب|سرکار)\s+/,'').replace(/\s*(?:بانک|شماره|شبا|کارت|حساب).*$/,'').trim();if(v.length>=3&&v.split(' ').length<=5){holder=v;break}}
  /* v114.2: روی خود کارت اسم بی «به نام» نوشته می‌شود: خطی که فقط ۲ تا ۴ کلمه فارسی دارد و هیچ کلمه بانکی/کارتی در آن نیست؛ نزدیک‌ترین به خط شماره کارت */
  if(!holder&&(card||iban)){const L=String(text||'').split(/\n/),ci=L.findIndex(l=>{const d=rcvFix(l).replace(/\D/g,'');return card&&d.includes(card.slice(0,8))});let bd=1e9;
    L.forEach((l,i)=>{const v=l.replace(/[^؀-ۿ‌\s]/g,' ').replace(/\s+/g,' ').trim(),W=v.split(' ').filter(Boolean);
      if(W.length<2||W.length>4||W.some(w=>w.replace(/‌/g,'').length<2)||v.length<5||v.length>32||CDSNO.test(v)||l.replace(/\s/g,'').length>v.replace(/\s/g,'').length+3)return;
      const d=ci>=0?Math.abs(i-ci):i;if(d<bd){bd=d;holder=v.replace(/^(?:آقای|خانم|جناب|سرکار)\s+/,'')}})}
  return {iban,card,holder}}
const CDSNO=/بانک|کارت|شبا|حساب|شماره|ملی|ملت|صادرات|تجارت|سپه|مسکن|کشاورزی|رفاه|پاسارگاد|سامان|پارسیان|اقتصاد|نوین|آینده|شهر|سینا|مهر|ایران|رسالت|انصار|توسعه|تعاون|کارآفرین|گردشگری|خاورمیانه|پست|قرض|الحسنه|اعتبار|انقضا|تاریخ|رمز|عضو|شتاب|شبکه|بلو|ویپاد|مرکزی|معتبر|اینترنتی|هدیه|خرید|بن|مشتری|انتقال|واریز|مبلغ|ریال|تومان/;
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
  const ord=rcvAxis(im)?[270,90,0]:[0,90,270],t0=performance.now();let best={iban:'',card:'',holder:''};const sc=x=>(x.iban?2:0)+(x.card?1:0)+(x.holder?.5:0);
  for(let n=0;n<ord.length;n++){if(n&&performance.now()-t0>18000)break;cdsPaint('در حال خواندن عکس'+(n?' · چرخاندن':'')+'…');const d=ord[n],src=d?rcvRot(im,d):im;
    const [R,q]=await Promise.all([rcpRead(src,W,{maxTries:1,budgetMs:9000}).catch(()=>null),E?E.recognize(src).catch(()=>null):null]);
    const te=(q&&q.data&&q.data.text)||'',tf=(R&&R.text)||'',tx=te+'\n'+tf,fF=cdsFind(tf,R&&R.fd),fE=cdsFind(te,null);
    /* هر خواننده جدا سنجیده می‌شود (متن‌ها با هم قاطی نمی‌شوند تا از کنار هم افتادن رقم‌ها کارت ساختگی درنیاید)؛ فارسی اول، بعد انگلیسی */
    const f={iban:fF.iban||fE.iban,card:fF.card||fE.card,holder:fF.holder};
    if(!best.holder&&f.holder&&(f.iban||f.card))best.holder=f.holder;if(sc(f)>sc(best))best={...f,holder:f.holder||best.holder};
    if(best.iban)break;
    /* شماره کارت پیدا شد و نشانه‌ای از شبا (IR، «شبا»، رشته بلند رقم) در عکس نیست → چرخاندن لازم نیست */
    if(best.card&&!/IR|شبا|ﺷﺒﺎ/i.test(tx)&&!/\d{20,}/.test(tx.replace(/[\s\-]/g,'')))break}
  return best}
function cdsPaint(s,k){const e=$('cdsS');if(!e)return;e.className='cdss'+(k?' '+k:'');e.innerHTML=s?(k?'':'<i class="rcvsp"></i>')+'<span>'+s+'</span>':'';e.hidden=!s}
document.addEventListener('change',async e=>{const I=e.target;if(!I||!I.matches||!I.matches('input[data-cds]'))return;const f=I.files&&I.files[0];I.value='';if(!f||!WD)return;
  if(CDS){toast('عکس قبلی هنوز در حال خواندن است');return}CDS=1;let url;try{url=await shrink(f)}catch(_){CDS=null;toast('عکس باز نشد',true);return}
  cdsPaint('در حال خواندن عکس…');let r;try{r=await cdsRun(url)}catch(_){r=null}CDS=null;if(!WD)return;wdRead();
  if(!r||(!r.iban&&!r.card)){cdsPaint('شبا یا کارتی در عکس پیدا نشد؛ عکس واضح‌تر بگیرید یا دستی بزنید','bad');return}
  const got=[];if(r.iban&&r.iban!==WD.iban){WD.iban=r.iban;got.push('شبا')}if(r.card&&r.card!==WD.card){WD.card=r.card;got.push('کارت')}if(r.holder){WD.holder=r.holder;got.push('نام صاحب حساب')}
  WD.cds={iban:!!r.iban,card:!!r.card,holder:!!r.holder};wdShow();
  const miss=!r.iban?' · شبا پیدا نشد، دستی بزنید':'';cdsPaint((got.length?got.join('، ')+' از عکس پر شد':'همان اطلاعات قبلی بود')+' · با عکس مقایسه کنید'+miss,r.iban?'ok':'w');
  try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}});
/* دکمه‌های عکس کنار عنوان «حساب بانکی مشتری» */
const cdsBtns=()=>`<div class="cdsr"><span class="cdst">${ic('cam')}<span><b>پر کردن با عکس</b><small>عکس کارت، شبا یا پیام مشتری</small></span></span>${phPair(null,{attr:'data-cds="1"',cls:'sm',multi:false})}</div>`;
