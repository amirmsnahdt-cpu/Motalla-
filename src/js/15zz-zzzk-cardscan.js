/* ---- v113.3 خواندن شبا، کارت و نام صاحب حساب از عکس (پنجره «واریز به مشتری») ----
   صاحب اپ: «برای واریزی به حساب، با یک عکس اطلاعات کارت وارد شود». عکس کارت بانکی، عکس صفحه پیام مشتری یا هر کاغذی که شبا/کارت دارد.
   همه چیز روی گوشی (همان tesseract برنامه + رقم‌خوان فارسی 15zz-zzy). حدس نمی‌زند: شبا فقط با رقم کنترلی درست (ibanOk) و کارت فقط با
   الگوریتم لون (luhn) و پیش‌شماره بانک شناخته‌شده پذیرفته می‌شود؛ نام فقط از خطی که «به نام / صاحب حساب / دارنده» دارد */
const CDSKW=/(?:نام\s*صاحب\s*حساب|صاحب\s*حساب|نام\s*دارنده(?:\s*(?:حساب|کارت))?|دارنده(?:\s*(?:حساب|کارت))?|به\s*نام|بنام|نام\s*و\s*نام\s*خانوادگی)\s*[:：\-]?\s*/;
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
  /* نام صاحب حساب */
  let holder='';for(const l of String(text||'').split(/\n/)){const m=l.match(CDSKW);if(!m)continue;let v=l.slice(m.index+m[0].length).replace(/[^؀-ۿ‌\s]/g,' ').replace(/\s+/g,' ').trim();
    v=v.replace(/^(?:آقای|خانم|جناب|سرکار)\s+/,'').replace(/\s*(?:بانک|شماره|شبا|کارت|حساب).*$/,'').trim();if(v.length>=3&&v.split(' ').length<=5){holder=v;break}}
  return {iban,card,holder}}
let CDS=null,CDSE=null;
/* خواندن دوم فقط انگلیسی: عدد لاتین داخل خط فارسی را tesseract فارسی تکه‌تکه و برعکس می‌نویسد؛ این یکی رقم‌ها را به همان ترتیب می‌خواند */
async function cdsEng(){if(CDSE)return CDSE;await ocrLib();CDSE=window.Tesseract.createWorker(['eng'],1,{workerPath:ocrUrl('worker.min.js'),corePath:ocrUrl('tesseract-core-lstm.wasm.js'),langPath:new URL('ocr',location.href).href,workerBlobURL:false,gzip:true});
  try{return await CDSE}catch(e){CDSE=null;throw e}}
async function cdsRun(url){const W=await ocrWorker();let im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=url});im=rcvSm(im);
  const ord=rcvAxis(im)?[270,90,0]:[0,90,270],t0=performance.now();let best={iban:'',card:'',holder:''};const sc=x=>(x.iban?2:0)+(x.card?1:0)+(x.holder?.5:0);
  for(let n=0;n<ord.length;n++){if(n&&performance.now()-t0>26000)break;cdsPaint('در حال خواندن عکس'+(n?' · چرخاندن':'')+'…');const d=ord[n];let R;
    try{R=await rcpRead(d?rcvRot(im,d):(im instanceof HTMLCanvasElement?im:url),W,{maxTries:n?1:2,budgetMs:n?10000:16000,stop:t=>{const f=cdsFind(t,null);return f.iban&&f.card}})}catch(e){continue}
    let f=cdsFind(R.text||'',R.fd);
    if(!f.iban||!f.card){try{const E=await cdsEng(),q=await E.recognize(d?rcvRot(im,d):(im instanceof HTMLCanvasElement?im:url));const g=cdsFind(((q&&q.data&&q.data.text)||'')+'\n'+(R.text||''),R.fd);f={iban:f.iban||g.iban,card:f.card||g.card,holder:f.holder}}catch(e){}}if(!best.holder&&f.holder&&(f.iban||f.card))best.holder=f.holder;if(sc(f)>sc(best))best={...f,holder:f.holder||best.holder};if(best.iban&&best.card)break;if(best.iban&&n)break}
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
