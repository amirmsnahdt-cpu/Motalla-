/* ============ v109.4 بررسی رسید روی ردیف‌های خود سند (کارتخوان، حواله، حواله مشتری) ============
   خواسته صاحب اپ: «این قسمت عکس رسید بانکی که از کارتخوان و حواله‌ها می‌خواهم تأیید بدهد، باید در خود فاکتور قسمت عکس‌ها اضافه شود».
   وقتی روی ردیف کارتخوان/حواله (پنجره ردیف سند یا دستگاه تسویه) عکس رسید زده می‌شود، همان موتور بررسی رسید واریزی (15zz-zzv: rcvOne، rcvNums)
   روی همین گوشی می‌خواند و مبلغ ردیف را روی رسید جستجو می‌کند (ریال = تومان×۱۰ یا تومان):
   ok = مبلغ روی رسید هست → سبز «رسید درست است»؛ fill = مبلغ ردیف خالی/پیشنهادی بود → مبلغ رسید برای تأیید پیشنهاد می‌شود؛ bad = عدد دیگری روی رسید است → قرمز با «مبلغ رسید را بگذار»؛
   unk = ناخوانا → زرد، تأیید با کاربر. نتیجه روی ردیف می‌ماند: p.rv={t:'ok'|'man',a,k,at,by} (k = کلید همان عکس) و روی عکس تیک سبز می‌خورد. شماره پیگیری خوانده‌شده
   (اطمینان ≥ ۰٫۸) در ردیف بی‌پیگیری نوشته می‌شود. چیزی بی‌صدا عوض نمی‌شود جز پیگیری خالی پس از تطبیق. */
const prvFor=x=>!!x&&(['pos','hav','cust','dep','nm'].includes(x.m)||(x.m==='bkx'&&x.k==='bpos'));
RCVP.fill=3;
let PRVB=0;
const prvIsCK=x=>typeof CK!=='undefined'&&!!CK&&x===CK;
const prvLab=x=>{try{return phName(x)}catch(_){return x.m==='pos'?'کارتخوان':'حواله'}};
function prvRe(x){if(prvIsCK(x)){if(CK===x&&$('sheet').querySelector('.ckw'))ckRe()}else{if(typeof svKeep==='function')svKeep();if(cur==='sell'&&typeof qaRe==='function')qaRe()}}
function prvRead(x){try{if(prvIsCK(x))ckRead();else if(typeof qaRead==='function')qaRead()}catch(_){}}
function prvMark(x,k,t,a){x.rv={t,a:+a||0,k,at:new Date().toISOString(),by:who()}}
function prvPut(x,a){prvRead(x);x.amount=a;if(prvIsCK(x))CK.pre=0}
function prvRun(x,u,k){if(!prvFor(x)||!u)return;if(PRVB){if(PRVB!==k)toastBg('رسید جدید بررسی نشد. مبلغ را با عکس تطبیق دهید');return}PRVB=k;prvGo(x,u,k).catch(()=>{toastBg('بررسی رسید انجام نشد؛ مبلغ را خودتان با عکس مقایسه کنید')}).finally(()=>{PRVB=0})}
async function prvGo(x,u,k){if(!prvIsCK(x)&&phT()!==x||!xrPh(x).includes(k))return;
  prvRead(x);const identity=()=>JSON.stringify([x.m,x.cuId,x.chId,x.srcId,x.entId,x.dir,x.tn,xrPh(x)]),initial=identity();const A0=+x.amount||0,pre=prvIsCK(x)&&!!CK.pre,A=pre?0:A0;
  // v140.1 خواسته صاحب اپ، رد اعلان کارتخوان و حواله بدون توقف تطبیق مبلغ.
  const notice=rcvPill();
  const ev=(text,P,F)=>{const N=rcvNums(text),XA=rcvAmts(text),am=rcvAmHas(XA,P),pa=+(P&&P.amount)||0,pu=(P&&P.conf&&P.conf.unit)||0,pc=Math.min((P&&P.conf&&P.conf.amount)||0,pu>=.8?1:.7),has=v=>am(v)===2,/* ocr2: واحد معلوم (ریال/تومان)؛ عدد بی‌واحد = پرسیدن */tn=P&&P.tn&&((P.conf&&P.conf.tn)||0)>=.8?String(P.tn):'';
    if(A&&has(A))return {t:'ok',a:A,c:1,tn};if(!A&&pre&&has(A0))return {t:'ok',a:A0,c:1,tn,pf:1};if(A&&(rcvAlt(F,A)||rcvPre(N,A,XA.gu)||am(A)===1))return {t:'unk',a:0,c:0,tn,alt:1};let R=pc>=.6?pa:0,c=pc;if(!R){const o=prvAmtLine(text)||(typeof ocrPick==='function'?ocrPick(text):0);if(o>=1000){R=o;c=.5}}/* v111.8: «یکی نیست» فقط با خواندن مطمئن و عددی که شبیه مبلغ ردیف نیست */if(R&&A&&(rcvNear(R,A)||c<.85))return {t:'unk',a:0,c:0,tn,alt:1};if(R)return {t:A?'bad':'fill',a:R,c,tn};return {t:'unk',a:0,c:0,tn}};
  let r;
  try{
    notice.show('بررسی رسید…',u);
    r=await rcvOne(u,ev,n=>notice.show(n?'بررسی رسید · چرخاندن عکس…':'بررسی رسید…',u))
  }finally{notice.end()}
  /* ردیف دیگر باز است (کاربر رفت سراغ کار دیگری) → فقط پیام */
  const live=prvIsCK(x)?CK===x:(typeof phT==='function'&&phT()===x);if(!live){toastBg(r.t==='ok'?'رسید درست بود':'رسید بررسی شد؛ ردیف را باز کنید و مبلغ را نگاه کنید');return}
  const current=()=>{if(!prvIsCK(x)&&phT()!==x||!xrPh(x).includes(k))return false;
    prvRead(x);return identity()===initial&&(+x.amount||0)===A0&&!!(prvIsCK(x)&&CK.pre)===pre};
  const apply=(a,t)=>{
    if(!current())return toast('ردیف یا عکس رسید تغییر کرده است. مبلغ را دوباره بررسی کنید',true);
    if(!Number.isSafeInteger(a)||a<=0)return toast('مبلغ رسید معتبر نیست',true);
    if(a!==A0||pre)prvPut(x,a);
    if(r.tn&&!clean(x.tn||'')&&x.m!=='pos'&&x.m!=='bkx')x.tn=rcvEn(r.tn).replace(/\D/g,'').slice(0,24);
    prvMark(x,k,t,a);prvRe(x)
  };
  if(!current())return toastBg('ردیف تغییر کرد. مبلغ رسید را دوباره بررسی کنید');
  const img=rcvImH(u),nm=esc(prvLab(x)),row=(l,v,s,c)=>`<span>${l}</span><b${c?` class="${c}"`:''}>${v}</b>${s?`<small>${s}</small>`:''}`;
  if(r.t==='ok'){apply(r.a,'ok');return toast('مبلغ رسید با ردیف مطابقت دارد · '+fmt(r.a)+' تومان')}
  if(r.t==='fill'){
    prvRe(x);return askWarn({kind:'info',ico:'info',t:'مبلغ رسید این است؟',sub:nm,h:`<div class="rcvc">${img}<div class="rcvg">${row('خوانده‌شده',fmt(r.a)+' تومان',rcvR(r.a))}</div></div>`,ok:'نه، دستی می‌زنم',goT:'بله · همین مبلغ',goMain:1,go:()=>apply(r.a,'man')})}
  if(r.t==='bad'){prvRe(x);return askWarn({kind:'err',ico:'alert',t:'مبلغ رسید با ردیف یکی نیست',sub:nm,h:`<div class="rcvc">${img}<div class="rcvg">${row('روی رسید',fmt(r.a)+' تومان',rcvR(r.a),'rd')}${row('مبلغ ردیف',fmt(A)+' تومان',rcvR(A))}</div></div>`,ok:'مبلغ خودم درست است',goT:'مبلغ رسید گذاشته شود',goMain:1,go:()=>apply(r.a,'man')})}
  prvRe(x);
  if(!A0)return askWarn({kind:'warn',ico:'info',t:'مبلغ رسید خوانا نبود',sub:nm+' · مبلغ را خودتان بزنید',h:`<div class="rcvc">${img}<div class="rcvg">${row('مبلغ ردیف','—','')}</div></div>`,ok:'باشه'});
  return askWarn({kind:'warn',ico:'info',t:'مبلغ رسید خوانا نبود',sub:'عکس را نگاه کنید؛ اگر این مبلغ روی رسید هست تأیید کنید',h:`<div class="rcvc">${img}<div class="rcvg">${row('مبلغ ردیف',fmt(A0)+' تومان',rcvR(A0))}</div></div>`,ok:'فعلاً نه',goT:'روی رسید همین است · تأیید',goMain:1,go:()=>apply(A0,'man')})}
/* تیک روی عکس تأییدشده؛ عکس حذف‌شده یا مبلغ عوض‌شده = تأیید از بین می‌رود */
/* خط «مبلغ» با رقم‌های گروه‌بندی‌شده با فاصله («۳ ۹۸۰ ۰۰۰ ۰۰۰»، گاهی وارونه خوانده می‌شود): گروه درست = اولی ۱ تا ۳ رقم و بقیه سه‌رقمی */
function prvAmtLine(t){let best=0;String(t||'').split(/\n/).forEach(l=>{if(!/مبلغ|amount/i.test(l))return;const s=rcvFix(l),tom=/تومان/.test(l);(s.match(/\d+(?:[ ,٬،.]+\d+)+|\d{5,}/g)||[]).forEach(m=>{const g=m.split(/[ ,٬،.]+/);for(const G of [g,g.slice().reverse()]){if(G.length>1&&!(G[0].length<=3&&G.slice(1).every(x=>x.length===3)))continue;const v=+G.join('');if(!(v>=1e4))continue;const a=tom?v:Math.round(v/10);if(a>best)best=a;break}})});return best}
const prvOk=x=>{const v=x&&x.rv;if(!v||!v.k)return '';if(!xrPh(x).includes(v.k)||Math.abs(+x.amount||0)!==Math.abs(+v.a||0))return '';return v.t};
const prvCls=(x,k)=>{const t=prvOk(x);return t&&x.rv.k===k?' rvok':''};
const prvKeep=(o,p)=>{const t=prvOk(p);if(t)o.rv={...p.rv,a:Math.abs(+p.amount||0)}};
