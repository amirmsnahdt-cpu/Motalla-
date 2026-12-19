/* ---- v112.5 عکس اجباری خرید از مشتری ----
   صاحب اپ: «برای خرید از مشتری حتماً خطا اعمال شود و عکس حتماً گرفته شود؛ بدون عکس ثبت نشود؛ دکمه تأیید در لحظه آخر به دوربین تبدیل شود و عکس گرفته شود و خرید ثبت شود».
   در پله آخر دکمه سبز «افزودن» = «عکس و ثبت»: دوربین گوشی باز می‌شود (همان ورودی data-galadd)، پس از تأیید عکس ردیف خودش ثبت می‌شود (bphDone).
   ویرایش ردیف‌های قدیمی بی‌عکس آزاد است (x.i != null و ردیف قبلی عکس نداشت). v112.6: فروش هم. */
/* v120.4 (صاحب اپ: «خرید سکه، فروش سکه، خرید متفرقه و طلا از مشتری، پارسیان و فروش‌های این قسمت با عکس تأیید شود؛ پرداخت و دریافت طلا هم با عکس؛
   تنظیمات که هر قسمت را با تیک روشن و خاموش کنم و برای هر کاربر جدا؛ همه قسمت‌های سند»):
   هر ردیف سند یک «بخش» دارد (bphKey): فروش/خرید هر جنس، تعویض، مرجوعی، دریافت/تحویل طلا، سکه و ارز، دریافت/پرداخت وجه و سندهای حساب بانکی.
   روشن بودن هر بخش (bphOn) = تنظیم جدای همان کاربر (cfg.bph.u[نام کاربری]) یا تنظیم همه (cfg.bph.d) یا پیش‌فرض BPHK — صفحه تنظیم در 15zz-zzzr.
   پیش از باز شدن دوربین، همان ثبت یک بار «آزمایشی» اجرا می‌شود (BPHDRY): اگر چیزی کم است یا هشداری هست همان پیام می‌آید و دوربین باز نمی‌شود؛
   دروازه عکس (bphGate) درست پیش از نشستن ردیف است، بعد از همه بررسی‌ها. ردیف‌های رسید بانکی (کارتخوان، حواله) بعد از عکس خودشان ثبت نمی‌شوند
   تا بررسی رسید (15zz-zzw) تمام شود؛ بقیه بعد از تأیید عکس همان لحظه ثبت می‌شوند. همین قاعده در دستگاه‌های پنجره تسویه (کلید سبز = «عکس و ثبت»). */
const BPHG=[['s','فروش به مشتری','dSell'],['b','خرید از مشتری','dBuy'],['i','دریافت از مشتری','dIn'],['o','تحویل و پرداخت به مشتری','dOut'],['m','دریافت و پرداخت وجه','cash']];
const BPHK=[['sGd','کالای ساخته','دستبند، انگشتر، گردنبند و کالاهای مغازه','s',1],['sAb','آبشده','آبشده و آبشده شرطی','s',1],['sG','طلای متفرقه','طلا با وزن و عیار','s',1],['sPz','سکه پارسیان','','s',1],['sC','سکه','امامی، بهار، نیم، ربع، گرمی','s',1],['sF','ارز','دلار، یورو، درهم','s',0],['sP','پولی و قلک','جنس تحویل نمی‌شود، فقط مبلغ','s',0],
  ['bG','طلای متفرقه و کالا','طلای کهنه و کالاهای مغازه','b',1],['bAb','آبشده','آبشده و آبشده شرطی','b',1],['bPz','سکه پارسیان','','b',1],['bC','سکه','امامی، بهار، نیم، ربع، گرمی','b',1],['bF','ارز','دلار، یورو، درهم','b',0],['bP','پولی و قلک','جنس تحویل گرفته نمی‌شود، فقط مبلغ','b',0],['bSw','تعویض','هر جنسی که مشتری در تعویض می‌دهد','b',1],['bRt','مرجوعی','کالایی که مشتری برمی‌گرداند','b',1],
  ['iG','طلا','آبشده، متفرقه، کالا، سکه پارسیان','i',1],['iC','سکه','امامی، بهار، نیم، ربع، گرمی','i',1],['iF','ارز','دلار، یورو، درهم','i',0],
  ['oG','طلا','آبشده، متفرقه، کالا، سکه پارسیان','o',1],['oC','سکه','امامی، بهار، نیم، ربع، گرمی','o',1],['oF','ارز','دلار، یورو، درهم','o',0],
  ['mCi','دریافت نقدی','','m',0],['mCo','پرداخت نقدی','','m',0],['mP','کارتخوان','عکس رسید کارتخوان','m',0],['mHi','حواله بانکی از مشتری','رسید حواله‌ای که مشتری زده','m',0],['mHo','حواله بانکی به مشتری','رسید حواله‌ای که ما زده‌ایم','m',0],['mU','حواله مشتری به مشتری','به حساب یا واریزی مشتری دیگر','m',0],['mQ','چک','عکس چک دریافتی و پرداختی','m',0],['mB','سندهای حساب‌های بانکی','واریز، برداشت، چک و کارتخوان در حساب بانک','m',0]];
const bphCfg=()=>{const c=cfgRec(),b=c&&c.bph;return b&&typeof b==='object'?b:{}};
const bphDef=k=>{const z=BPHK.find(r=>r[0]===k);return z?z[4]:0};
/* تنظیم همه (بدون کاربر) و تنظیم یک کاربر (جدا یا همان همه) */
const bphAll=k=>{const d=bphCfg().d||{};return Object.prototype.hasOwnProperty.call(d,k)?+d[k]:bphDef(k)};
const bphUsr=(k,u)=>{const U=(bphCfg().u||{})[u];return U&&Object.prototype.hasOwnProperty.call(U,k)?+U[k]:bphAll(k)};
const bphOn=k=>!!k&&!!bphUsr(k,(typeof ME!=='undefined'&&ME&&ME.username)||'');
const bphA=a=>a==='gold'?'G':(XA[a]||{}).k==='f'?'F':'C';
const bphKO=o=>o.t!=null?'xr':o.m!=null&&('dir' in o||'amount' in o)?'py':'it';
/* بخشِ هر ردیف: K = it (کالا/آبشده)، xr (طلا/سکه/ارز)، py (وجه) */
function bphKey(o,K){if(!o)return '';if(o.ga||o.hv||o.hm)return '';K=K||bphKO(o);
  if(typeof dkBk==='function'&&dkBk())return K==='py'&&!['adj','off','disc','prev','wd','lnk'].includes(o.m)?'mB':'';
  if(K==='py'){const m=o.m,out=o.dir?o.dir==='out':pAmt(o)<0;return m==='cash'?(out?'mCo':'mCi'):m==='pos'?'mP':m==='hav'?(out?'mHo':'mHi'):m==='cust'||m==='dep'||m==='nm'?'mU':m==='chk'?'mQ':m==='bkx'?'mB':''}
  if(K==='xr'){if(o.pv||o.cat==='مانده قبلی')return '';const A=bphA(o.a);if(o.t==='in'||o.t==='out')return (o.t==='in'?'i':'o')+A;if(o.t!=='sell'&&o.t!=='buy')return '';const p=o.t==='sell'?'s':'b';
    if(p==='b'&&(o.sw||o.cat==='تعویض'))return 'bSw';if(p==='b'&&o.cat==='مرجوعی')return 'bRt';if(o.pul)return p+'P';if(A!=='G')return p+A;return o.cat==='آبشده'?p+'Ab':o.pz?p+'Pz':p+'G'}
  /* فروش متفرقه و سکه پارسیان در سند ردیف کالا هستند (qaK) */return o.ab||o.k==='آبشده'?'sAb':o.pz||o.k==='سکه پارسیان'?'sPz':o.k==='متفرقه'?'sG':'sGd'}
/* ردیف تازه، یا ردیفی که پیش‌تر عکس داشت و عکسش برداشته شد */
const bphNeed=(o,K)=>{if(!o)return false;K=K||bphKO(o);if(!bphOn(bphKey(o,K))||xrPh(o).length)return false;if(o.i==null)return true;const L=K==='xr'?sv.xr:K==='py'?sv.pays:sv.items,old=L&&L[o.i];return !!(old&&xrPh(old).length)};
/* رسید بانکی: بعد از عکس اول بررسی رسید، بعد کاربر خودش ثبت می‌کند */
const bphFin=(o,K)=>!((K||bphKO(o))==='py'&&typeof prvFor==='function'&&prvFor(o));
const bphW=k=>{k=String(k||'');const g=k[0],A=k.slice(1),z=BPHK.find(r=>r[0]===k)||['',''],nm=A==='C'?'سکه':A==='F'?'ارز':'طلا',nm2=A==='G'?'طلای':nm;
  if(g==='s')return {ph:'عکس کالای فروخته‌شده',ok:'تأیید و ثبت فروش',w:'فروش '+(z[1]||'')};if(k==='bSw')return {ph:'عکس طلای تعویضی مشتری',ok:'تأیید و ثبت تعویض',w:'تعویض'};if(k==='bRt')return {ph:'عکس کالای مرجوعی',ok:'تأیید و ثبت مرجوعی',w:'مرجوعی'};
  if(g==='b')return {ph:'عکس جنس خریداری‌شده',ok:'تأیید و ثبت خرید',w:'خرید '+(z[1]||'')};if(g==='i')return {ph:'عکس '+nm2+' دریافتی',ok:'تأیید و ثبت دریافت',w:'دریافت '+nm};if(g==='o')return {ph:'عکس '+nm2+' تحویلی',ok:'تأیید و ثبت تحویل',w:'تحویل '+nm};
  if(k==='mQ')return {ph:'عکس چک',ok:'تأیید و ثبت چک',w:'چک'};if(g==='m')return {ph:'عکس رسید',ok:'تأیید و ثبت',w:z[1]||'این ردیف'};return {ph:'عکس',ok:'تأیید و ثبت',w:'این ردیف'}};
/* ردیفی که الان در پنل باز است */
const bphCur=()=>{const a=sv&&sv.qa;if(!a)return null;const K=stKind();return K==='xr'?a.x:K==='it'||K==='ab'?a:K==='py'?a.p:null};
function bphBtn(ed,o,K){K=K||bphKO(o);const fin=bphFin(o,K);/* v127.0: کالای تازه با عکس (15zz-zzzz-zsh) → همان عکس برای تأیید */if(fin&&typeof gnphFor==='function'){const gp=gnphFor(o);if(gp)return gnphBtn(ed,gp)}const ref=fin?{k:'row',fin:bphKey(o,K)}:{k:'row',rc:1},t=fin?'عکس و '+(ed?'ذخیره':'ثبت'):'عکس رسید';
  return `<label class="stnx go stcam" data-gref="${esc(JSON.stringify(ref))}" aria-label="${t}">${ic('cam')}<span>${t}</span><input type="file" accept="image/*" capture="environment" data-galadd="1" hidden></label>`}
/* بی‌عکس: اگر دکمه «عکس و ثبت» روی صفحه است همان دوربین باز می‌شود (همان لمس کاربر)، وگرنه پیام */
function bphOpen(L,fs){const I=L&&L.querySelector('input[type=file]');if(!I)return false;/* شنونده data-gref (15b) با همین کلیک GAL را از نو می‌سازد؛ fs باید در خود برچسب باشد */try{const r=JSON.parse(L.dataset.gref);if(fs)r.fs=1;L.dataset.gref=JSON.stringify(r);GAL=r}catch(_){}try{I.click()}catch(_){}return true}
function bphMsg(o,K){const w=bphW(bphKey(o,K));if(bphOpen(document.querySelector('#qa label.stcam')))toast('برای ثبت «'+w.w+'» عکس لازم است');else toast('«'+w.w+'» بدون عکس ثبت نمی‌شود؛ ردیف را تا پله آخر بروید و «عکس و ثبت» را بزنید',true)}
let BPHDRY=0;
/* دروازه پیش از نشستن ردیف؛ در اجرای آزمایشی فقط «به این‌جا رسید» را علامت می‌زند و هیچ‌وقت ثبت نمی‌کند */
const bphGate=(o,K)=>{if(BPHDRY){BPHDRY=2;return true}if(!bphNeed(o,K))return false;bphMsg(o,K);return true};
/* پنجره تسویه (دستگاه‌ها): بخش همان روش */
const bphCkKey=()=>{if(typeof CK==='undefined'||!CK||!CK.m)return '';const m=CK.m;if(typeof dkBk==='function'&&dkBk())return ['cash','pos','hav','dep','cust'].includes(m)?'mB':'';
  if(/^xq:/.test(m)){const k=m.slice(3);return (ckXv(k)>0?'i':'o')+bphA(k)}if(m==='cash')return ckCashOut()?'mCo':'mCi';if(m==='pos')return 'mP';if(m==='hav')return ckOut()?'mHo':'mHi';if(m==='dep'||m==='cust')return 'mU';if(m==='gx')return 'bSw';if(m==='rg')return ckOut()?'sP':'bP';return ''};
const bphCkNeed=()=>{const k=bphCkKey();return !!k&&bphOn(k)&&!xrPh(CK).length};
const bphCkFin=()=>!['pos','hav','dep','cust'].includes(CK&&CK.m);
function bphCkKeyH(){const fin=bphCkFin(),ref=fin?{k:'row',ck:1,fin:bphCkKey()}:{k:'row',ck:1,rc:1},t=fin?'عکس و ثبت':'عکس رسید';
  return `<label class="ckk ptm-k kg ckcam" data-gref="${esc(JSON.stringify(ref))}" aria-label="${t}"><i>${ic('cam')}</i><span>${t}</span><input type="file" accept="image/*" capture="environment" data-galadd="1" hidden></label>`}
function bphCkMsg(){const w=bphW(bphCkKey());if(bphOpen(document.querySelector('#sheet label.ckcam'),typeof ckFin!=='undefined'&&ckFin))toast('برای ثبت «'+w.w+'» عکس لازم است');else toast('«'+w.w+'» بدون عکس ثبت نمی‌شود؛ با دکمه «دوربین» روی کاغذ دستگاه عکس بگیرید',true)}
const bphCkGate=()=>{if(BPHDRY){BPHDRY=2;return true}if(!bphCkNeed())return false;bphCkMsg();return true};
/* پیش از باز شدن دوربین: اگر پله‌ای ناقص است یا ثبت خطا/هشدار دارد، دوربین باز نمی‌شود و همان پیام دیده می‌شود */
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('label.stcam,label.ckcam');if(!b)return;const stop=()=>{e.preventDefault();e.stopPropagation();GAL=null;PICKING=0};
  // v134.8 خواسته صاحب اپ، بررسی یک‌باره پیش از باز شدن دوربین، حتی با کلیک روی متن برچسب
  if(rowPhotoBusy){e.preventDefault();e.stopImmediatePropagation();toast('ذخیرهٔ عکس هنوز تمام نشده است');return}
  if(e.target.tagName!=='INPUT')return;
  const dry=f=>{BPHDRY=1;let ok=0;try{f()}catch(err){toast('اطلاعات ردیف را بررسی کنید و دوباره بزنید',true)}finally{ok=BPHDRY===2;BPHDRY=0}return ok};
  if(b.classList.contains('ckcam')){if(typeof CK==='undefined'||!CK||!CK.m){stop();return}try{ckRead()}catch(_){}if(!dry(()=>ACT.ckAdd()))stop();return}
  if(cur!=='sell'||!sv||!sv.qa||!bphCur())return;
  try{stRead()}catch(_){}const S=stSteps(),miss=S.findIndex(s=>!stOk(s));
  if(miss>=0){stop();sv.qa.st=miss;stRe();toast(S[miss].msg||S[miss].lab+' را بزنید',true);return}
  if(!dry(()=>stFinish()))stop()},true);
/* v113.6 (صاحب اپ: «با دقت عکس گرفته نمی‌شود، باید چند بار بزنم تا دوربین باز شود»): کروم/وب‌ویو برچسبِ دکمه عکس را وقتی متنِ فیلدِ پله
   انتخاب‌شده است (فیلد با فوکوس همه متنش را انتخاب می‌کند) به ورودی فایل نمی‌رساند و دوربین باز نمی‌شد. برای همه دکمه‌های عکس (برچسبی که ورودی فایل دارد)
   خودمان همان لحظه ورودی را باز می‌کنیم؛ اگر شنونده‌ای پیش‌تر جلویش را گرفته (پله ناقص) کاری نمی‌کنیم */
document.addEventListener('click',e=>{if(e.defaultPrevented)return;const t=e.target,L=t&&t.closest&&t.closest('label');if(!L||t.tagName==='INPUT')return;
  const I=L.querySelector('input[type=file]');if(!I||I.disabled)return;e.preventDefault();
  try{const s=window.getSelection&&window.getSelection();if(s&&s.removeAllRanges)s.removeAllRanges()}catch(_){}I.click()},true);
/* بعد از تأیید عکس: ردیف همان لحظه ثبت می‌شود (پنل سند یا دستگاه تسویه؛ fs = از «پایان و ثبت سند» آمده) */
function bphDone(){const G=GAL;if(G&&G.ck){if(typeof CK==='undefined'||!CK||!CK.m||!xrPh(CK).length||!$('sheet').querySelector('.ckw'))return;GAL=null;if(G.fs)ACT.ckSave();else ACT.ckAdd();return}
  const o=cur==='sell'&&sv&&sv.qa?bphCur():null;if(!o||!xrPh(o).length)return;GAL=null;stFinish()}
