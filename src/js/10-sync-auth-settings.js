/* ================= v28: سرور، ورود، کاربران و همگام‌سازی زنده ================= */
const SERVER_URL='https://talayemotalla.ir';
const API_BASE=location.protocol==='file:'?(window.__API||SERVER_URL):(location.hostname==='raw.githack.com'?SERVER_URL:'');
let TOKEN=(()=>{try{return LS.getItem('m_token')||''}catch(e){return ''}})(),ME=ls.get('m_me',null);
const isAdmin=()=>!!ME&&ME.role==='admin';
/* ---------- دسترسی‌ها (هم‌نام با سرور) ---------- */
/* v115.0 (صاحب اپ: «هر چیزی که هست، اجازه‌اش از قسمت کاربران صادر یا لغو شود»): دسترسی‌ها در شش گروه؛ عنصر چهارم = گروه (PGRP).
   کلیدهای تازه (doc docEd docDel cuEd stock goods rep hist inv) برای کاربرانی که پیش از این نسخه ذخیره شده‌اند (بدون نشان 'v2')
   از دسترسی‌های قدیمی‌شان ساخته می‌شوند (permX؛ همان کاری که تا امروز می‌توانستند): debt ← سند و حساب، del ← حذف سند، src ← موجودی و کالا،
   گزارش و تاریخچه برای همه، تنظیمات فاکتور فقط مدیر. سرور همین قاعده را دارد (userPerms) */
const PERMS=[['add','ثبت واریزی جدید','خرید دستی و چسباندن لیست','w'],['edit','ویرایش واریزی','تغییر نام، مبلغ، شبا و روز واریز','w'],['split','تخصیص و ارسال','تخصیص به بانک‌ها و فرستادن لیست','w'],['track','پیگیری و رسید','تأیید/ناموفق، رسید و واریز دوباره','w'],['close','بایگانی','بستن و بازگشایی لیست روز','w'],['unsend','برگرداندن ارسال','برگرداندن لیست ارسال‌شده به تخصیص','w'],
  /* v123.8 نوار پایین: هر زبانه یک کلید (خانه همیشه هست) */
  ['debt','مشتریان','زبانه مشتریان: حساب‌ها، مانده‌ها و سندها','n'],['bank','بانک','زبانه بانک: حساب‌های بانکی و مانده‌ها','n'],['hist','تاریخچه','زبانه تاریخچه همه کارها','n'],['rep','گزارش','زبانه گزارش و داشبورد','n'],
  // v138.5 خواسته صاحب اپ، تأیید قیمت توسط خود همکار فقط برای افراد انتخاب‌شده
  // v138.8 خواسته صاحب اپ، مجوز دیدن فاکتورهای دیگران در گزارش، پیش‌فرض خاموش
  // نمونهٔ ۱۴۰٫۱، خواسته صاحب اپ، مجوز مثبت و خاموش برای همکاران
  ['zeroCash','حواله پولی با مانده صفر','فقط در ردیف دریافت و پرداخت سند','n','debt'],
  // v140.2 خواسته صاحب اپ، مستقل از مجوز حساب صفر و بدون تغییر سقف تسویه.
  ['growCash','افزایش طلب یا بدهی پولی با حواله','سقف تسویه تغییر نمی‌کند','n','debt'],
  ['zeroGold','حواله طلا با مانده صفر','برای حسابی که ماندهٔ طلای آن صفر است','n','debt'],
  ['growGold','افزایش طلب یا بدهی طلا با حواله','سقف تسویه تغییر نمی‌کند','n','debt'],
  ['tradeAll','خرید و فروش دیگران','گزینهٔ «همه» در گزارش خرید و فروش، فقط برای حساب‌های مجاز','n','debt'],
  ['quoteSelf','تأیید خرید بالاتر از خام','روشن، تأیید خرید خودش · خاموش، درخواست از مدیر','n','debt'],
  ['doc','ثبت سند تازه','فروش، خرید، دریافت، پرداخت و تسویه','n','debt'],['docEd','ویرایش سند ثبت‌شده','باز کردن و عوض کردن سندهای قبلی','n','debt'],['docDel','حذف سند','حذف سند از حساب مشتری','n','debt'],['cuEd','ساختن و ویرایش حساب','حساب تازه، مشخصات، گروه و شبا','n','debt'],
  ['src','کار با بانک‌ها','حساب بانکی تازه، سند بانکی، اصلاح موجودی و منبع‌ها','n','bank'],
  ['stock','اصلاح موجودی کالا','موجودی طلا، کالا، سکه و ارز','g'],['goods','تعریف کالا و اتیکت','کالای تازه، فی خرید و فروش، بارکد','g'],['sh','آبشده شرطی','ثبت عیار آبشده‌های شرطی','g'],
  ['export','خروجی','متن، PDF و اکسل','r'],
  ['del','حذف','حذف واریزی، حساب، پاک کردن لیست و سطل','s'],['undo','لغو و بازگردانی','لغو از تاریخچه و بازگردانی از سطل','s'],
  /* v123.2: بخش‌های تنظیمات (سرور همین کلیدها را بررسی می‌کند؛ کاربران و بازگردانی پشتیبان فقط مدیر) */
  // v133.4 خواسته صاحب اپ، دو مجوز مدیریتی از درخواست ثبت ورود شخصی قابل تشخیص باشند.
  ['inv','تنظیمات فاکتور و چاپ','قالب فاکتور، صورت‌حساب و جای چاپ','t'],['phq','عکس اجباری سند','کدام بخش سند، برای کدام کاربر عکس لازم دارد','t'],['chat','پیام‌رسان','گفتگو، گروه و کانال همکاران','t'],['att','مدیریت حضور و غیاب همه','گزارش همکاران، موقعیت مغازه و ثبت دستی','t'],['hrs','مدیریت ساعت کاری برنامه','تنظیم ساعت قفل و انتخاب همکاران','t'],['chg','تغییرات شبا و مبلغ','چه کسی، کی، از چه به چه','t'],['bkp','پشتیبان‌ها','ساختن و دانلود نسخه پشتیبان (بازگردانی فقط مدیر کل)','t'],['ip','آی‌پی سرور و لینک نصب','آی‌پی خروجی سرور، لینک نصب برای همکاران','t']];
const PGRP=[['n','نوار پایین و بخش‌های داخلش','home'],['w','واریزی و لیست واریز','clock'],['g','طلا و کالا','coin'],['r','خروجی و چاپ','down'],['s','حذف و بازگردانی','trash'],['t','تنظیمات و همکاران','gear']];
const DEF_STAFF=['add','edit','split','track','close','debt','doc','docEd','cuEd','rep','hist','export','sh','chat','v2','v3','v4'];
/* v123.2: بدون نشان v3 = ذخیره‌شده پیش از دسترسی‌های تنظیمات → آبشده شرطی از «حساب مشتریان» (قاعده قبلی) و پیام‌رسان برای همه؛ سرور همین قاعده را دارد */
function permX(a){a=Array.isArray(a)?a.slice():['add','edit','split','track','close','debt','export'];const S=new Set(a);
  if(!S.has('v2')){if(S.has('debt'))['doc','docEd','cuEd'].forEach(k=>S.add(k));if(S.has('del'))S.add('docDel');if(S.has('src'))['stock','goods'].forEach(k=>S.add(k));S.add('rep');S.add('hist');S.add('v2')}
  if(!S.has('v3')){if(S.has('debt'))S.add('sh');S.add('chat');S.add('v3')}
  /* v123.8: زبانه بانک تا امروز فقط با «بانک‌ها و منابع» (src) دیده می‌شد → همان */if(!S.has('v4')){if(S.has('src'))S.add('bank');S.add('v4')}return [...S]}
/* v124.0 (صاحب اپ: «بخش‌های داخل نوار ابزار پایین هم می‌خواهم دسترسی بدهم»): بخش‌های داخل هر زبانه = کلید «پنهان» x:…
   (نبودن کلید = می‌بیند؛ کاربرهای قبلی و کارمند تازه همه را می‌بینند تا مدیر خاموش کند؛ سرور فقط نگه می‌دارد). [کلید، عنوان، توضیح، زبانه] */
const PXK=()=>[['x:dep','واریزی‌ها و لیست‌های روز','جمع و ردیف واریزی‌های خانه، صفحه لیست‌ها و جستجوی واریزی','home'],
  // v131.1 خواسته صاحب اپ: مستقل از گزارش‌های عمومی
  ['x:payBank','انتخاب بانک در تسویه','انتخاب حساب‌های بسته برای کارتخوان و حواله، بدون مانده و گردش','debt'],
  // v136.3 خواسته صاحب اپ، تیک مستقل نمایش مشخصات در حوالهٔ بانکی هر همکار
  ['x:bankInfo','مشخصات بانکی در حواله','مشاهده و کپی نام صاحب حساب، کارت، شبا و شماره حساب بانک انتخاب‌شده','debt'],
  ['x:myTrade','خرید و فروش من','گزارش روزانهٔ خود کاربر و ورود به این بخش','debt'],
  ['x:cuSum','جمع طلب و بدهی حساب‌ها','کارت جمع بالای فهرست و جمع‌های پنجره فیلتر','debt'],
  ['x:bkSum','جمع موجودی بانک‌ها','کارت جمع بالای زبانه بانک و جمع‌های فیلتر','bank'],
  ['x:hAll','کار همه همکاران','خاموش = فقط کارهای خود همین کاربر دیده می‌شود','hist'],
  ['x:dash','داشبورد ترازوی مغازه','ترازو، بانک و صندوق، طلب‌های چند روزه و نمودار فروش','rep'],
  ...(typeof RPL!=='undefined'?RPL.filter(r=>r[0]!=='hist').map(r=>['x:r.'+r[0],r[1],r[2],'rep','r']):[])];
const secOk=k=>isAdmin()||!(ME&&permX(ME.perms).includes(k));
const rpOk=k=>k==='cuDup'?can('rep')&&cuPhoneRead()&&secOk('x:r.cuDup'):['dues','waitin','pickup'].includes(k)?can('debt')&&can('rep')&&secOk('x:r.bal')&&secOk('x:r.'+k):k==='hist'?can('hist'):(can('rep')&&secOk('x:r.'+k));
const myPerms=()=>!ME?[]:ME.role==='admin'?PERMS.map(p=>p[0]):permX(ME.perms);
const can=p=>isAdmin()||myPerms().includes(p);
/* هر کار ← دسترسی لازم (کارهای مدیر: 'admin') */
const PERM_OF={bkCuAdd:'cuEd',cuAddTop:'cuEd',aaOpen:'split',aaMv:'split',aaTo:'split',aaSave:'split',bdRs:'src',bdCuP:'src',bdCuNew:'cuEd',bdD:'src',bdGo:'src',bdNext:'src',bdUp:'src',bdCancel:'src',bdFin:'src',bdRowEd:'src',bdRowDel:'src',bdAccM:'src',bdAccP:'src',bdCal:'src',bxIO:'src',bxDoc:'debt',bxConv:'debt',bxConvS:'debt',bxConvGo:'debt',svBk:'debt',entCommit:'track',mvNew:'src',entMove:'split',partMoveAll:'split',mvGo:'split',entTkQ:'track',trkArch:'close',partOkAll:'track',trkGo:'track',cuNew:'cuEd',cuSave:'cuEd',cuEdit:'cuEd',cuDel:'del',cuQ:'cuEd',posDep:'src',pdSave:'src',chMvNew:'src',chMvSave:'src',chAdd:'src',txDel:'docDel',acNew:'src',acOpen:'src',acSave:'src',acBal:'src',acDel:'src',acEdit:'src',posNight:'src',posSave:'src',acLedNew:'src',pkDate:'split',stlAmt:'edit',stlAmtEd:'edit',stlAmtSave:'edit',bdNew:'src',bdSave:'src',acLedSave:'src',acLedDel:'src',acSetBal:'src',buyNew:'add',bzNext:'add',bzStlNew:'add',bzStlOpen:'add',bzStlDel:'add',bzStlSave:'add',bzNewIban:'add',entryMenu:'add',xGo:'export',xOpen:'export',entOk:'track',entUnok:'track',entEditOn:'edit',entSave:'edit',entEditGo:'edit',entDel:'del',entTk:'track',entTkF:'track',entPay:'edit',stlNew:'edit',stlSave:'edit',stlDel:'edit',stlOk:'edit',stlUnok:'edit',stlDelI:'edit',cuStl:'edit',saveEntry:()=>editId?'edit':'add',bulkAdd:'add',newList:'add',tab:d=>d&&d.n==='entry'&&!editId?'add':null,edit:'edit',
  del:'del',delEdit:'del',clearDay:'del',tkDel:'del',purgeOne:'del',emptyTrash:'del',credDel:'del',payDel:'del',
  hubSend:'split',hubSendAll:'split',hubOkAll:'track',hubArch:'close',hubReopen:'close',paySplit:'split',paySplitSave:'split',paySplitUndo:'split',
  allocNew:'split',aSave:'split',partEdit:'split',partDel:'split',partDelId:'split',trackNow:'split',partsSend:'split',
  itSave:'track',itFail:'track',itLess:'split',itLessSave:'split',tkSet:'track',tkAll:'track',tkRequeue:'track',closeBatch:'close',reopenDay:'close',undoCommit:'unsend',partUnsend:'unsend',
  credNew:'debt',credSave:'debt',credEdit:'debt',payNew:'debt',paySave:'debt',payEdit:'debt',payOk:'debt',wzSave:'debt',toDebt:'debt',
  srcMgr:'src',srcSet:'src',saveSrc:'src',addSrc:'src',delSrc:'src',delSrcGo:'src',undoEv:'undo',restoreOne:'undo',restoreAll:'undo',
  expAll:'export',expOpen:'export',expPdf:'export',expText:'export',expXls:'export',dayExp:'export',dayPdf:'export',ldExp:'export',ldSrc:'export',ldSrcGo:'export',ldText:'export',ldPdf:'export',ldXls:'export',dayText:'export',dayXls:'export',dayExcelPh:'export',dayExcelSave:'export',partsExp:'export',partExp:'export',lexp:'export',tkReport:'export',credPdf:'export',credStmt:'export',stmtPdf:'export',stmtXls:'export',
  /* v115.0 */lkDel:'docDel',cwDel:'docDel',ghvDel:'docDel',svNew:'doc',docDk:'doc',cuDk:'doc',svtNew:'doc',scDoc:'doc',scPay:'doc',bcPvAdd:'doc',cibPay:'doc',svSave:()=>typeof sv!=='undefined'&&sv&&sv.edit?'docEd':'doc',invEdit:'docEd',/* v131.9 خواسته صاحب اپ */pyNext:'docEd',pyNextGo:'docEd',/* نمونهٔ ۱۴۰٫۵، تسویهٔ طرف حواله به مجوز سند تازه نیاز دارد */invBal:d=>invTransferBalance(d)?'doc':'docEd',invDel:'docDel',cuNewQ:'cuEd',
  stkFix:'stock',skSave:'stock',gdInfoSave:'goods',gdnSave:'goods',bcNew:'goods',bcEdit:'goods',bcFSave:'goods',bcDel:'goods',rpGo:'rep',tab:d=>d&&d.n==='reports'?'rep':d&&d.n==='audit'?'hist':d&&(d.n==='custs'||d.n==='debt')?'debt':d&&d.n==='banks'?'bank':null,invSet:'inv',invSetDoc:'inv',ivSave:'inv',
  // v133.6 خواسته صاحب اپ، مجوز دانلود بدون عکس همان مجوز پشتیبان است.
  // v133.7 خواسته صاحب اپ، تنظیم پوشه و ارسال ابری فقط توسط مدیر.
  // v134.6 خواسته صاحب اپ، هر دو ذخیرهٔ ابری فقط در حساب مدیر
  bkDest:'admin',bkDir:'admin',bkCloud:'admin',bkCloudFull:'admin',bkDb:'admin',
  bkData:'bkp',bkShare:'bkp',chgOpen:'chg',chgSeen:'chg',chgRe:'chg',chgMore:'chg',chgF:'chg',bkUpPick:'admin',bkUpGo:'admin',bkDl:'bkp',bkFull:'bkp',bkLoad:'bkp',bkRestore:'admin',
  /* v123.2 */shOpen:'sh',shSet:'sh',phqU:'phq',phqGrp:'phq',phqUAll:'phq',phqURes:'phq',whSet:'hrs',whSave:'hrs',whTmp:'hrs',whEx:'hrs',whD:'hrs',whPk:'hrs',whOp:'hrs',whSd:'hrs',whDA:'hrs',whTo:'hrs',whU:'hrs',whUA:'hrs',whAdd:'hrs',whDel:'hrs',
  atdPage:'att',atpPr:'att',atpR:'att',atpHere:'att',atpU:'att',atpMk:'att',atpMan:'att',atpDel:'att',egIp:'ip',egIpRe:'ip',shareInstall:'ip',chtGo0:'chat',chtNew:'chat',
  go:d=>{const n=d&&d.n;return n==='chats'||n==='chat'?'chat':n==='chg'?'chg':n==='backups'?'bkp':n==='phreq'?'phq':n==='att'?'att':n==='users'?'admin':n==='invset'?'inv':null},userNew:'admin',userEdit:'admin',userCreate:'admin',userSave:'admin',userDel:'admin',backup:'bkp'};
for(const action of ['pvAdj','pvaN','pvaSg','pvaReset','prnPick','prnBack','prnFind','prnSel','prnIpGo','prnDel',
  // v135.7 خواسته صاحب اپ، نمونهٔ خرید و فروش و تنظیماتِ مستقل داخل دسترسی فاکتور
  'ivAbSample','ivCalP','ivCal','ivCal0','ivTab','ivSec','ivOx','ivT','ivV','ivN','ivTtl','ivZoom','ivPrice','ivEntryReset','ivReset','ivCopy','ivCol','ivSgn'])PERM_OF[action]='inv';
const permFor=(k,d)=>{const v=PERM_OF[k];return typeof v==='function'?v(d):v||null};
const canAct=(k,d)=>{const p=permFor(k,d);return !p||(p==='admin'?isAdmin():can(p))};
const permLab=p=>p==='admin'?'مدیریت':(PERMS.find(x=>x[0]===p)||[,''])[1];
const permNo=(k,d)=>{const p=permFor(k,d);toast('دسترسی «'+permLab(p)+'» برای حساب شما فعال نیست؛ از مدیر بخواهید',true)};
/* دکمه‌هایی که بدون دسترسی پنهان می‌شوند (ردیف‌ها پنهان نمی‌شوند؛ فقط کار مسدود می‌شود) */
const HIDE_OF={inv:['invSet','invSetDoc','pvAdj','#pva','prnPick'],rep:['#dock .tb[data-n="reports"]'],hist:['#dock .tb[data-n="audit"]'],bank:['#dock .tb[data-n="banks"]'],doc:['.edoc','docDk','svtNew'],del:['delEdit','clearDay','tkDel','purgeOne','emptyTrash','credDel','payDel','.opt[data-act="del"]','.eact [data-act="del"]','.swb[data-act="del"]'],src:['srcMgr','srcSet','.srcc .ed'],undo:['undoEv','restoreOne','restoreAll'],unsend:['undoCommit','partUnsend'],close:['closeBatch','reopenDay'],export:['expAll','dayExp','partsExp','partExp','lexp','tkReport','credPdf','credStmt'],split:['allocNew','partsSend','trackNow'],debt:['credNew','payNew','#dock .tb[data-n="custs"]']};
function applyPerms(){document.body.classList.toggle('staff',!!ME&&!isAdmin());let css='';
  for(const p in HIDE_OF)if(ME&&!can(p))css+=HIDE_OF[p].map(x=>/^[.#\[]/.test(x)?x:`[data-act="${x}"]`).join(',')+'{display:none!important}';
  let st=document.getElementById('permcss');if(!st){st=document.createElement('style');st.id='permcss';document.head.appendChild(st)}st.textContent=css}

/* JSON پایدار (ترتیب کلیدها مهم نیست) برای مقایسه */
function sj(v){if(v===undefined||v===null||typeof v!=='object')return v===undefined?'null':JSON.stringify(v);if(Array.isArray(v))return '['+v.map(x=>x===undefined?'null':sj(x)).join(',')+']';return '{'+Object.keys(v).sort().filter(k=>v[k]!==undefined&&typeof v[k]!=='function').map(k=>JSON.stringify(k)+':'+sj(v[k])).join(',')+'}'}
const isPO=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
/* به‌روزرسانی شیء موجود بدون عوض کردن مرجع (تا کارهای در حال انجام از دست نروند) */
function patchIn(t,s){if(!isPO(t)||!isPO(s))return s;for(const k of Object.keys(t))if(!(k in s))delete t[k];
  for(const k of Object.keys(s)){const a=t[k],b=s[k];
    if(isPO(a)&&isPO(b))patchIn(a,b);
    else if(Array.isArray(a)&&Array.isArray(b)&&b.every(x=>isPO(x)&&x.id!=null)){const m=new Map(a.filter(isPO).map(x=>[String(x.id),x]));t[k]=b.map(x=>{const o=m.get(String(x.id));return o?patchIn(o,x):x})}
    else t[k]=b}
  return t}
const SYNC={
  entries:{get:()=>entries,set:v=>{entries=v},key:'m_entries',cmp:(a,b)=>a.id-b.id},
  sources:{get:()=>sources,set:v=>{sources=v},key:'m_sources',cmp:(a,b)=>a.id-b.id},
  batches:{get:()=>batches,set:v=>{batches=v},key:'m_batches',cmp:(a,b)=>b.id-a.id},
  creds:{get:()=>creds,set:v=>{creds=v},key:'m_creds',cmp:(a,b)=>a.id-b.id},
  custs:{get:()=>custs,set:v=>{custs=v;/* v73.1: شماره مشتری برای حساب‌های تازه همکاران */if(typeof cuNoFix==='function'&&cuNoFix())setTimeout(()=>audBg(saveCu),0)},key:'m_custs',cmp:(a,b)=>a.id-b.id},
  trash:{get:()=>trash,set:v=>{trash=v},key:'m_trash',cmp:(a,b)=>String(b.deletedAt||'').localeCompare(String(a.deletedAt||''))},
  /* v79.3: تاریخچه به ترتیب زمان واقعی فعالیت (ts)، نه شناسه — فعالیت‌های گوشی آفلاین بعد از اتصال سر جای زمانی خودشان می‌نشینند */audit:{get:()=>audit,set:v=>{audit=v.slice(0,400)},key:'m_audit',cmp:(a,b)=>String(b.ts||'').localeCompare(String(a.ts||''))||b.id-a.id,noDel:true},
  drafts:{get:()=>Object.keys(drafts).filter(k=>Array.isArray(drafts[k])&&drafts[k].length).map(k=>({id:k,parts:drafts[k]})),
    set:v=>{const o={};v.forEach(r=>{if(r&&r.id)o[r.id]=r.parts||[]});drafts=o},key:'m_drafts',cache:()=>drafts}
};
const SYNCKEY=new Map(Object.entries(SYNC).map(([c,S])=>[S.key,c]));
/* v108.2 (صاحب اپ: «در اندروید واریزی‌هایی هست که در آیفون نیست، با اینکه به‌روز شده؛ از ریشه درست شود»):
   ریشه: از v104 داده بزرگ آیفون از IndexedDB «بعد از» بالا آمدن برنامه خوانده می‌شد، ولی زمان‌سنج همگام‌سازی (هر ۴ ثانیه، online، visibilitychange)
   می‌توانست زودتر اجرا شود؛ تغییرهای تازه سرور روی فهرست خالی می‌نشست، «تا کجا گرفته‌ام» جلو می‌رفت و بعد داده کهنه روی آن خوانده می‌شد → آن تغییرها برای همیشه گم.
   (۱) SY.boot: پیش از خواندن داده (bootGo) نه همگام‌سازی می‌شود نه علامت‌گذاری تغییر؛
   (۲) VV = نسخه سروری هر رکورد (ver) روی گوشی؛ هر پاسخ سرور اثر انگشت ck (تعداد + جمع ver هر مجموعه) دارد؛ اگر با داده گوشی نخواند و چیزی در صف نیست،
       یک همگام‌سازی کامل خودکار انجام می‌شود (هر ۱۰ دقیقه حداکثر یک بار) — هر علت دیگری هم که داده را جا بیندازد، خودش درست می‌شود؛
   (۳) داده‌ای که از سرور می‌رسد شماره نسخه DVN را هم بالا می‌برد تا حافظه‌های میانی کهنه نمانند */
let VV=(()=>{const v=ls.get('m_vv',null);return v&&typeof v==='object'&&!Array.isArray(v)?v:{}})();
// v132.4 خواسته صاحب اپ، تغییر مجوز همکار حتی بدون تغییر سند همگام شود
const SY={boot:0,peerScope:ls.get('m_peerScope',''),base:{},pend:ls.get('m_pend',{}),since:+ls.get('m_since',0)||0,busy:false,again:false,t:null,state:'off',last:0,app:null,updNote:false,needRender:false,err:''};
/* v118.1 (صاحب اپ: «نرم‌افزار موقع کار خیلی روان باشد»): هر ذخیره (ls.set) قبلاً همه رکوردهای آن مجموعه را دو بار با sj (متن مرتب) می‌ساخت —
   یک بار برای صف ارسال (markDirty) و یک بار برای تاریخچه (audNote)؛ با ۹۰۰ حساب در گوشی کند هر ذخیره سند حدود ۱٫۵ ثانیه. حالا یک بار متن عادی
   (JSON.stringify، ۶ برابر سریع‌تر) برای هر رکورد ساخته می‌شود (rjAll) و فقط رکوردهایی که متنشان عوض شده با پایه مقایسه کامل می‌شوند (baseEq، MDJ).
   پایه آغازین هم متن عادی است؛ اولین بار که رکوردی عوض شود پایه‌اش یک بار به شکل sj درمی‌آید. */
const MDJ={};/* متن عادی هر رکورد در آخرین markDirty، برای هر مجموعه */
function rjAll(c){const M=new Map();for(const r of SYNC[c].get()||[])if(r&&r.id!=null)M.set(String(r.id),JSON.stringify(r));return M}
function baseEq(B,id,r,j){const b=B.get(id);if(b===undefined)return false;if(b===j)return true;const s=sj(r);if(b===s)return true;let bs;try{bs=sj(JSON.parse(b))}catch(e){return false}if(bs!==b)B.set(id,bs);return bs===s}
function syncInit(){SY.base={};for(const c in MDJ)delete MDJ[c];for(const c in SYNC){const B=SY.base[c]=new Map();for(const r of SYNC[c].get()){if(!r||r.id==null)continue;const id=String(r.id),pk=c+'|'+id;
    if(pk in SY.pend){if(SY.pend[pk]!==null)B.set(id,SY.pend[pk])}else B.set(id,JSON.stringify(r))}
  for(const pk in SY.pend){const [pc,id]=[pk.slice(0,pk.indexOf('|')),pk.slice(pk.indexOf('|')+1)];if(pc===c&&!B.has(id)&&SY.pend[pk]!==null&&!SYNC[c].get().some(r=>r&&String(r.id)===id))B.set(id,SY.pend[pk])}}}
function markDirty(c,J){const S=SYNC[c],B=SY.base[c]||(SY.base[c]=new Map()),seen=new Set(),L=MDJ[c]||(MDJ[c]=new Map());J=J||rjAll(c);
  for(const r of S.get()){if(!r||r.id==null)continue;const id=String(r.id),pk=c+'|'+id,j=J.get(id);seen.add(id);
    /* متن رکورد از بار قبل عوض نشده → وضعیت صفش هم همان است */if(j!==undefined&&L.get(id)===j)continue;L.set(id,j);
    if(!baseEq(B,id,r,j)){if(!(pk in SY.pend))SY.pend[pk]=B.has(id)?B.get(id):null}else delete SY.pend[pk]}
  for(const id of [...L.keys()])if(!seen.has(id))L.delete(id);
  if(!S.noDel)for(const [id,bj] of B){if(!seen.has(id)){const pk=c+'|'+id;if(!(pk in SY.pend))SY.pend[pk]=bj}}
  bookSet('m_pend',SY.pend)}
function SYNCKEY_ARR(c){try{return SYNC[c].get()}catch(e){return null}}
// v137.1 خواسته صاحب اپ، سند و اطلاعات حساب فقط وارد صف ذخیرهٔ رمزدار شوند.
ls.ledger=(k,v)=>{
  const c=SYNCKEY.get(k);
  if(!DRAFT_KEYS.has(k))memoClear();
  DVN[k]=(DVN[k]||0)+1;
  let J;
  if(c&&Array.isArray(v)&&v===SYNCKEY_ARR(c)){
    J=new Map();
    const L=Array.from(v,r=>{
      const j=JSON.stringify(r)??'null';
      if(r&&r.id!=null)J.set(String(r.id),j);
      return j
    });
    kvPut(k,'['+L.join(',')+']')
  }else{
    kvPut(k,JSON.stringify(v));
    if(!c)return;
    J=rjAll(c)
  }
  if(typeof audNote==='function'){
    const a=AUDC;
    if(window.__audbg)AUDC=null;
    try{audNote(c,J)}catch(e){}finally{AUDC=a}
  }
  if(TOKEN&&SY.boot){markDirty(c,J);syncSoon()}
}
function syncSoon(ms){clearTimeout(SY.t);SY.t=setTimeout(syncNow,ms==null?300:ms)}
const pendN=()=>Object.keys(SY.pend).length;
function setSync(s,err){SY.state=s;if(err!==undefined)SY.err=err;const L=syncLabel();document.querySelectorAll('.sdot').forEach(d=>{d.className='sdot '+s;d.title=L});document.querySelectorAll('.slbl').forEach(e=>{e.textContent=L});try{offPaint()}catch(e){}}
function syncLabel(){const n=pendN();return SY.state==='off'?(n?'بدون اینترنت — '+toFa(n)+' تغییر در صف ارسال':'اتصال به سرور برقرار نیست'):n?'در حال ارسال '+toFa(n)+' تغییر…':'همگام با سرور'+(SY.last?' — '+hm(new Date(SY.last).toISOString()):'')}
async function api(path,body,method){let r;
  try{r=await fetch(API_BASE+path,{method:method||(body!==undefined?'POST':'GET'),headers:{'Content-Type':'application/json',...(TOKEN?{Authorization:'Bearer '+TOKEN}:{})},body:body!==undefined?JSON.stringify(body):undefined,cache:'no-store'})}
  catch(e){throw Object.assign(new Error('اتصال به سرور برقرار نشد؛ اینترنت را بررسی کنید'),{net:true})}
  const av=r.headers.get('X-App-Version');if(av)noteApp(av);
  let j=null;try{j=await r.json()}catch(e){}
  if(r.status===401&&TOKEN&&!/\/api\/(login|setup|bio\/login)$/.test(path)){forceLogout('نشست شما تمام شده یا رمز تغییر کرده؛ دوباره وارد شوید');throw Object.assign(new Error('auth'),{status:401})}
  /* v122.3: بیرون از ساعت کاری (server/staff.js) → صفحه قفل */if(r.status===423&&j&&j.off&&TOKEN&&typeof whLock==='function')whLock(j.off,j.error);
  if(!r.ok)throw Object.assign(new Error((j&&j.error)||('خطای سرور ('+r.status+')')),{status:r.status});return j}
function noteApp(v){if(!SY.app){SY.app=v;return}if(v!==SY.app&&!SY.updNote){SY.updNote=true;toast('نسخه جدید برنامه آماده است','','به‌روزرسانی',()=>location.reload())}}
function findIdx(arr){const m=new Map();arr.forEach((r,i)=>{if(r&&r.id!=null)m.set(String(r.id),i)});return m}
async function syncNow(){if(!TOKEN||!SY.boot)return;if(typeof whHeld==='function'&&whHeld())return;if(SY.busy){SY.again=true;return}SY.busy=true;clearTimeout(SY.t);
  try{
    if(!SY.scanned){
      for(const c in SYNC)markDirty(c);
      // v138.1 خواسته صاحب اپ، بازیابی ماندهٔ قدیمی از مسیر عادی همگام‌سازی، بدون حذف تغییرهای ثبت‌نشدهٔ گوشی.
      if(!PVW&&SY.since>0&&!ls.get('m_wd1381',0)&&wdNeedsRefresh()){SY.since=0;SY.wdRefresh=true}
      SY.scanned=true
    }
    const sent={},changes=[];
    for(const pk in SY.pend){const i=pk.indexOf('|'),c=pk.slice(0,i),id=pk.slice(i+1);if(!SYNC[c])continue;if(c==='audit'&&window.__audh){const h=window.__audh.get(id);if(h&&h>Date.now())continue}const r=SYNC[c].get().find(x=>x&&String(x.id)===id);
      if(!r&&SYNC[c].noDel){delete SY.pend[pk];continue}
      const j=r?sj(r):null;sent[pk]=j;changes.push({coll:c,id,base:SY.pend[pk]===null?null:JSON.parse(SY.pend[pk]),data:r?JSON.parse(j):null})}
    if(changes.length)setSync('busy');
    const fetchBanks=SY.bankRefresh===1;if(fetchBanks)SY.bankRefresh=2;
    let res=await api('/api/sync',{since:fetchBanks?0:SY.since,peerScope:SY.peerScope,bankTargets:true,changes,...(isAdmin()&&!API_BASE?{pushVisible:document.visibilityState==='visible'}:{})});try{if(res&&res.me)meUpdate(res.me)}catch(e){}try{if(res&&+res.v>APP_V){if(location.hostname==='raw.githack.com')checkUpdate(false);else updFound(+res.v)}}catch(e){}
    const rejected=[...(res.rejected||[])];
    applyRemote(res,sent);try{chgNote(res.chg)}catch(e){}try{if(typeof chtCv==='function')chtCv(res.cv)}catch(e){}try{if(typeof atrCv==='function')atrCv(res.ar)}catch(e){}try{if(typeof staffTick==='function')staffTick()}catch(e){}
    while(res.more){res=await api('/api/sync',{since:SY.since,peerScope:SY.peerScope,bankTargets:true,changes:[]});rejected.push(...(res.rejected||[]));applyRemote(res,{})}
    ckCheck(res.ck);
    // نمونهٔ چکاپ ۱۳۸٫۶، پیام اتصال جای رد شدن تغییر کاربر را نگیرد
    if(rejected.length){offSeen=0;offMax=0}
    if(rejected.length)toastBg((rejected.length>1?fmt(rejected.length)+' تغییر ذخیره نشد · ':'')+[...new Set(rejected.map(x=>x.why||'این تغییر مجاز نبود'))].slice(0,3).join(' · '));
    // v138.1 خواسته صاحب اپ، در صورت قطع اینترنت دریافت کامل باید دوباره انجام شود.
    if(SY.wdRefresh){SY.wdRefresh=false;rawSet('m_wd1381',1)}
    if(SY.rsy){SY.rsy=0;rawSet('m_rsy1',1)}/* v104.0: همگام‌سازی کامل یک‌باره انجام شد */
    SY.last=Date.now();rawSet('m_srv',1);setSync(pendN()?'busy':'ok','');flushImgs();try{if(typeof imgHeal==='function')imgHeal(res.iw)}catch(e){}
  }catch(e){if(e.status!==401&&e.status!==423)setSync(e.net?'off':'err',e.message)}
  finally{SY.busy=false;if(SY.bankRefresh===2){SY.bankRefresh=0;ckRefreshBanks()}if(SY.again){SY.again=false;syncSoon(50)}}}
/* نقش یا دسترسی‌های این کاربر روی سرور عوض شد → فوراً در برنامه اعمال کن */
function meUpdate(u){if(!ME||!u||u.id!==ME.id)return;const k=x=>JSON.stringify([x.role,(x.perms||[]).slice().sort()]);if(k(ME)===k(u)){if(ME.name!==u.name||(ME.av||'')!==(u.av||'')){ME={...ME,...u};rawSet('m_me',ME);user=ME.name;try{remoteRefresh(null,true)}catch(e){}}return}
  const was=ME.role,hadTradeAll=myTradeAll(),hadAtt=can('att'),hadPrintSettings=can('inv');ME={...ME,...u};rawSet('m_me',ME);user=ME.name;applyPerms();try{remoteRefresh(null,true)}catch(e){}
  // v138.8 خواسته صاحب اپ، با تغییر مجوز، فهرست قبلی و پاسخ معوق کنار بروند.
  if(!myTradeAllowed()||hadTradeAll!==myTradeAll()){
    const S=myTradeState;
    myTradeState=null;
    if($('sheet')?.querySelector('.myTrade')&&!$('ov').classList.contains('hide')){
      if(S&&myTradeAllowed()&&cur==='custs')myTradeShow(S.day);
      else closeSheet()
    }
  }
  if(hadPrintSettings!==can('inv')){
    if(!can('inv')){
      pvaOff();$('pva')?.remove();PVA.pl='';IS=null;
      if(cur==='invset'){closePrint();closeSheet();go('home',true)}
      else if(window.__pv&&isIOS()&&!$('pv').classList.contains('hide'))pdfPrep(window.__pv);
    }
    pvaBtn(window.__pv)
  }
  /* v129.3 خواسته صاحب اپ: اعمال تغییر حضور در نشست باز */ if(hadAtt&&!can('att')){ATP.rows=null;ATP.users=[];ATR.L=null;ATR.D=[];ATR.n=0;if($('atrS')||$('atdS')||cur==='att')closeSheet();if(cur==='att')render()}
  // v133.4 خواسته صاحب اپ، برای بستن درخواست قبلی منتظر پاسخ شبکه نمان.
  if(!secOk('x:attAsk'))atdPromptStop();
  atdPull();
  toast(was!==u.role?'نقش حساب شما به «'+(ROLE[u.role]||u.role)+'» تغییر کرد ✓':'دسترسی‌های حساب شما به‌روز شد ✓')}
// v137.7 خواسته صاحب اپ، دریافت صرفاً خواندنی طرف حواله نباید عملیات خودکار ثبت سند یا شماره‌گذاری اجرا کند.
function applyRemote(res,sent,checkOnly=false){
  if(!checkOnly)SY.uniqueOwner=res.uniqueTradeName&&res.me?.id!=null?String(res.me.id):null;
  /* v128.6 خواسته صاحب اپ: عبور از کدهای رزرو شده */printHigh=Math.max(printHigh,+res.printMax||0);const touched=new Set(),byColl={},NEWAUD=[];
  for(const ch of res.changes||[]){if(!SYNC[ch.coll])continue;(byColl[ch.coll]=byColl[ch.coll]||[]).push(ch)}
  /* v108.2: نسخه سروری هر رکورد */{let vc=0;for(const c in byColl){if(c==='audit')continue;if(res.full){VV[c]={};vc=1}const M=VV[c]||(VV[c]={});for(const ch of byColl[c]){const id=String(ch.id);if(ch.deleted)delete M[id];else if(ch.ver!=null)M[id]=+ch.ver;vc=1}}
    if(res.full)for(const c in SYNC)if(c!=='audit'&&!byColl[c]){VV[c]={};vc=1}if(vc){VVN++;bookSet('m_vv',VV)}}
  for(const c in SYNC){const S=SYNC[c],B=SY.base[c]||(SY.base[c]=new Map()),list=byColl[c]||[];
    if(!res.full&&!list.length)continue;
    let arr=S.get().slice(),idx=findIdx(arr);
    // v132.4 خواسته صاحب اپ، نسخهٔ محلی پس از لغو دسترسی جای دادهٔ محدودشده نماند
    const keepLocal=(pk,id,ch)=>{if(c==='custs'&&ch?.data?.sys==='gacHidden')return false;const r=idx.has(id)?arr[idx.get(id)]:null,cj=r?sj(r):null;return (pk in sent)?cj!==sent[pk]:(pk in SY.pend)};
    if(res.full){delete MDJ[c];const srv=new Map(list.map(ch=>[String(ch.id),ch])),out=[];B.clear();
      for(const [id,ch] of srv){const pk=c+'|'+id;if(keepLocal(pk,id,ch)){const r=idx.has(id)?arr[idx.get(id)]:null;if(r)out.push(r);if(pk in sent){if(sent[pk]!==null)B.set(id,sent[pk]);SY.pend[pk]=sent[pk]}else if(SY.pend[pk]!==null)B.set(id,SY.pend[pk]);continue}
        const loc=idx.has(id)?arr[idx.get(id)]:null;out.push(loc?patchIn(loc,ch.data):ch.data);B.set(id,JSON.stringify(ch.data));delete SY.pend[pk]}
      for(const r of arr){if(!r||r.id==null)continue;const id=String(r.id),pk=c+'|'+id;if(srv.has(id))continue;if(keepLocal(pk,id)&&r)out.push(r);else delete SY.pend[pk]}
      arr=out;touched.add(c)}
    else for(const ch of list){const id=String(ch.id),pk=c+'|'+id;
      if(keepLocal(pk,id,ch)){if(pk in sent){if(sent[pk]===null)B.delete(id);else B.set(id,sent[pk]);SY.pend[pk]=sent[pk]}continue}
      /* v118.1 (روانی): پژواک تغییر خود همین گوشی — سرور دقیقاً همان را که فرستادیم نگه داشت → فقط پایه و صف؛ بدون بازنویسی کل مجموعه و بدون بازسازی صفحه */
      if(pk in sent){if(ch.deleted&&sent[pk]===null&&!idx.has(id)){B.delete(id);delete SY.pend[pk];continue}
        if(!ch.deleted&&sent[pk]!==null&&idx.has(id)&&sj(ch.data)===sent[pk]){B.set(id,sent[pk]);delete SY.pend[pk];continue}}
      if(ch.deleted){if(idx.has(id)){arr.splice(idx.get(id),1);idx=findIdx(arr)}B.delete(id)}
      else{const isNew=!idx.has(id),mine=pk in sent;if(idx.has(id))patchIn(arr[idx.get(id)],ch.data);else{arr.push(ch.data);idx.set(id,arr.length-1)}B.set(id,JSON.stringify(ch.data));
        if(isNew&&!mine&&c==='audit')NEWAUD.push(ch.data);/* v76.5: اعلان فعالیت تازه همکاران */
        if(!mine&&FRESH_C.includes(c)){FLASH.add(id);SY.newN=(SY.newN||0)+1;if(isNew)SY.addN=(SY.addN||0)+1}}
      delete SY.pend[pk];touched.add(c)}
    if(touched.has(c)){if(S.cmp)arr.sort(S.cmp);if(checkOnly&&c==='custs')custs=arr;else S.set(arr);bookSet(S.key,S.cache?S.cache():S.get());DVN[S.key]=(DVN[S.key]||0)+1}}
  for(const pk in sent){if(!(pk in SY.pend))continue;const i=pk.indexOf('|'),c=pk.slice(0,i),id=pk.slice(i+1),r=SYNC[c].get().find(x=>x&&String(x.id)===id),cj=r?sj(r):null;
    if(cj===sent[pk]){delete SY.pend[pk];const B=SY.base[c];if(cj===null)B.delete(id);else B.set(id,cj)}}
  // v138.5 خواسته صاحب اپ، وضعیت انتظار و ماندهٔ حساب پس از تأیید یا لغو در دستگاه دیگر،
  // حتی در همگام‌سازی بدون رسم صفحه، باید از آخرین واریزی و سند خوانده شوند.
  if(touched.has('entries')||touched.has('custs'))memoClear();
  if(typeof res.peerScope==='string'&&res.peerScope!==SY.peerScope){
    SY.peerScope=res.peerScope;rawSet('m_peerScope',SY.peerScope);GACM=null;
    const c=cur==='cust'?custId:cur==='inv'?invV?.cu:cur==='sell'?sv?.cuId:null;
    if(c!=null&&!cuSeen(custs.find(x=>String(x.id)===String(c)))){
      if(cur==='sell'){sv=null;draftLS.set('m_svd',null)}
      closeSheet();go('custs',true);toast('دسترسی این حساب بسته شد',true)
    }else if(cur==='custs'){
      // v140.4 خواسته صاحب اپ، هنگام تغییر دامنهٔ حساب‌ها، داده‌های قبلی را کنار بگذار و گزارش مجاز را دوباره بگیر.
      if(tradeVisible()&&myTradeActive(myTradeState))tradeRefreshScope();
      else if(res.peerScope)closeSheet()
    }
  }
  SY.since=res.ver;bookSet('m_pend',SY.pend);rawSet('m_since',SY.since);
  /* v118.1: آخرین متن رکوردها برای تاریخچه فقط برای همان رکوردهای رسیده تازه می‌شود (نه کل مجموعه) */
  if(touched.size){alloc=null;try{if(typeof audPrimeIds==='function')for(const c of touched){if(c==='audit')continue;if(res.full)audPrime([c]);else audPrimeIds(c,(byColl[c]||[]).map(ch=>String(ch.id)))}}catch(e){}if(!checkOnly)remoteRefresh(touched)}
  if(NEWAUD.length&&!res.full&&SY.scanned&&typeof tlNotify==='function')try{tlNotify(NEWAUD)}catch(e){}
  if(SY.scanned&&!SY.manual){const k=(SY.newN||0)-(SY.annN||0);if(k>0&&res.changes&&res.changes.length&&!res.full){SY.annN=SY.newN;if(!SY.quiet)toast(toFa(k)+' مورد تازه دریافت شد')}else SY.annN=SY.newN}}
/* v108.4 (صاحب اپ: «تاریخچه در آیفون الکی به‌روز می‌شود و لگ دارد» — ۴۰۰ ردیف «پرداخت خودکار از واریزی» در یک دقیقه):
   نوشتن‌های خودکار (پرداخت سند از واریزی‌های تأییدشده wdSync، سند روز کارتخوان، لیست واریز بانک، حساب‌های پرداخت‌کننده…) روی هر رسم صفحه اجرا می‌شوند.
   گوشی‌ای که داده‌اش ناقص بود چیز دیگری حساب می‌کرد، سندها را «اصلاح» می‌کرد، گوشی دیگر برمی‌گرداند و این رفت‌وبرگشت بی‌پایان بود.
   حالا این نوشتن‌ها فقط وقتی انجام می‌شود که در همین اجرا داده گوشی با اثر انگشت سرور خوانده باشد (SY.ckOk=1) — یا اصلاً سروری در کار نباشد */
const autoOk=()=>!TOKEN||(SY.boot&&SY.ckOk===1);
/* v108.2: وارسی داده گوشی با اثر انگشت سرور؛ ناهمخوانی = یک همگام‌سازی کامل (داده‌های در صف ارسال حفظ می‌شوند) */
function ckOkSet(v){const was=SY.ckOk;SY.ckOk=v;if(v===1&&was!==1)setTimeout(()=>{try{remoteRefresh()}catch(e){}},0)}
/* v122.7: اثر انگشت محلی هر مجموعه بعد از هر همگام‌سازی (هر چند ثانیه) کل رکوردها را می‌شمرد؛ حالا تا داده آن مجموعه (DVN)، نسخه‌های سرور (VVN/VV) و آرایه‌اش عوض نشده همان نتیجه */
let VVN=0;const CKL=new Map();
function ckLocal(c){const A=SYNC[c].get(),k=(DVN[SYNC[c].key]||0)+'|'+VVN+'|'+(A?A.length:0),o=CKL.get(c);if(o&&o.k===k&&o.vv===VV&&o.a===A)return o.r;
  const M=VV[c]||{};let n=0,x=0;for(const r of A||[]){if(!r||r.id==null)continue;n++;x+=+M[String(r.id)]||0}const r={n,x};CKL.set(c,{k,vv:VV,a:A,r});return r}
function ckCheck(ck){if(!ck||typeof ck!=='object'){/* سرور قدیمی بی اثر انگشت */ckOkSet(1);return}if(pendN()||SY.again)return;const bad=[];
  for(const c in SYNC){if(c==='audit')continue;const s=ck[c]||{n:0,x:0},l=ckLocal(c);if(l.n!==(+s.n||0)||l.x!==(+s.x||0))bad.push(c+' '+l.n+'/'+(+s.n||0))}
  SY.ckBad=bad;if(!bad.length){ckOkSet(1);return}ckOkSet(0);const now=Date.now();if(now-(SY.ckAt||0)<10*60e3)return;SY.ckAt=now;
  try{console.warn('sync check: phone data differs from server → full sync',bad)}catch(e){}SY.since=0;SY.quiet=1;syncSoon(30);setTimeout(()=>{SY.quiet=0},8000)}
// v137.4 خواسته صاحب اپ، تغییر تاریخچه فقط شمارنده را تازه کند. همگام‌سازی و کنترل دسترسی مستقل از رسم ادامه دارند.
const rrEditing=()=>document.activeElement?.matches('input,textarea,select')||document.activeElement?.isContentEditable;
const canRender=(allowQuery=false)=>!document.hidden&&!['entry','bulk','cwiz','pwiz','buy','bdoc','invset','chat'].includes(cur)&&!(cur==='ent'&&entEdit)&&$('ov').classList.contains('hide')&&$('pv').classList.contains('hide')&&(!rrEditing()||allowQuery&&cur==='custs'&&document.activeElement?.id==='cuq')&&!document.querySelector('.swr.on');
function remoteRefresh(touched,full=false){
  if(touched?.size===1&&touched.has('audit')&&['custs','sell'].includes(cur)){dockPaint();dockInd();return}
  window.__audbg=(window.__audbg||0)+1;try{if(autoOk())entItSyncAll()}catch(e){}finally{window.__audbg--}
  ckRefreshBanks();
  SY.needRender=true;
  if(full||!['custs','sell'].includes(cur)){rrPaint.full=true;rrPaint();return}
  if(!rrPaint.t)rrPaint.t=setTimeout(rrPaint,90)
}
// v137.4 خواسته صاحب اپ، هر دسته تغییر یک بار و پس از پایان لمس، تایپ یا پنجرهٔ باز نمایش داده شود.
let rrTouch=false;
function rrPaint(){
  clearTimeout(rrPaint.t);rrPaint.t=0;
  if(!SY.needRender)return;
  // نمونهٔ ۱۳۹٫۱، خواسته صاحب اپ، همگام‌سازی نباید نتیجهٔ قبلی جستجوی مشتری را تا بستن صفحه‌کلید نگه دارد.
  const searching=cur==='custs'&&document.activeElement?.id==='cuq'&&can('debt');
  if(!canRender(searching)||rrTouch){dockPaint();dockInd();return}
  const q=performance.now()-(window.__scrT||0);
  if(q<700){rrPaint.t=setTimeout(rrPaint,760-q);return}
  // فقط فهرست را تازه کن تا نشانگر، صفحه‌کلید و فرم باز جابه‌جا نشوند. رسم کامل بعد از خروج از کادر می‌ماند.
  if(searching){cuRemotePaint();dockPaint();dockInd();return}
  render(false,!rrPaint.full);flashNew()
}
function rrResume(){if(SY.needRender&&!rrPaint.t)rrPaint.t=setTimeout(rrPaint,250)}
document.addEventListener('focusout',rrResume);
document.addEventListener('touchstart',()=>{rrTouch=true},{passive:true,capture:true});
for(const event of ['touchend','touchcancel'])document.addEventListener(event,e=>{rrTouch=!!e.touches.length;if(!rrTouch)rrResume()},{passive:true,capture:true});
document.addEventListener('click',rrResume,true);
const rrObserve=new MutationObserver(rrResume);
for(const id of ['ov','pv'])if($(id))rrObserve.observe($(id),{attributes:true,attributeFilter:['class']});
setInterval(()=>{if(TOKEN&&document.visibilityState==='visible')syncNow()},4000);
setInterval(()=>{if(TOKEN&&document.visibilityState!=='visible')syncNow()},60000);
// v137.4 خواسته صاحب اپ، بازگشت از پس‌زمینه داده را تازه می‌کند. بارگیری نسخهٔ تازه با دکمهٔ به‌روزرسانی است.
document.addEventListener('visibilitychange',()=>{rrTouch=false;if(document.visibilityState==='visible'){if(TOKEN)syncNow();rrResume()}});
window.addEventListener('online',()=>syncSoon(100));
/* ---------- عکس رسیدها روی سرور ---------- */
/* v124.8: imgL = فقط حافظه خود گوشی (برای عکس کوچک)؛ IMGF = یک دانلود برای هر کلید حتی اگر چند جا هم‌زمان بخواهند */
let imgL=null;const IMGF=new Map();
{const _put=imgPut,_get=imgGet,_del=imgDel;imgL={get:_get,put:_put,del:_del};
  /* v126.0 (صاحب اپ: «عکسی که آپلود شده پیدا نمی‌شود»): ریشه — کلید عکس فقط بعد از «شکست» ارسال در صف m_imgq می‌رفت؛ اگر برنامه وسط
     ارسال بسته یا در پس‌زمینه کشته می‌شد (عکس بزرگ است و چند ثانیه طول می‌کشد، سند کوچک زود می‌رسد) آن catch هرگز اجرا نمی‌شد و عکس
     برای همیشه فقط روی همان گوشی می‌ماند. حالا کلید پیش از ارسال در صف نوشته می‌شود و فقط بعد از جواب درست سرور برداشته می‌شود (imgUp) */
  // v134.8 خواسته صاحب اپ، عکس ذخیره‌نشده وارد صف بارگذاری نشود.
  imgPut=async(k,v)=>{const ok=await _put(k,v);if(!ok)return false;if(/\.t$/.test(k)){if(TOKEN)api('/api/img/'+encodeURIComponent(k),{data:v},'PUT').catch(()=>{})}else{imgQAdd(k);if(TOKEN)imgUp(k,v)}
    /* v124.8: هر عکس تازه همان لحظه نسخه کوچک هم می‌گیرد (گوشی‌های دیگر فقط همان را برای فهرست‌ها دانلود می‌کنند) */if(!/\.t$/.test(k)&&typeof v==='string'&&v.startsWith('data:image/')&&typeof thFromFull==='function')setTimeout(()=>{thFromFull(k,v,1)},60);return ok};
  imgGet=k=>{if(IMGF.has(k))return IMGF.get(k);const p=(async()=>{let v=await _get(k);if(!v&&TOKEN){try{const j=await api('/api/img/'+encodeURIComponent(k));if(j&&j.data){v=j.data;_put(k,v)}}catch(e){/* v126.0: عکسی که روی سرور نیست از گوشی‌ای که دارد خواسته می‌شود (15zz-zzzz-zsd) */if(e&&e.status===404&&typeof imgWant==='function')imgWant(k)}}return v})().finally(()=>IMGF.delete(k));IMGF.set(k,p);return p};
  imgDel=async k=>{await _del(k);if(!/\.t$/.test(k)){try{await _del(k+'.t')}catch(e){}if(typeof THM!=='undefined')THM.delete(k)}if(TOKEN)api('/api/img/'+encodeURIComponent(k),undefined,'DELETE').catch(e=>{if(e&&e.status===403)toastBg(e.message)})}}
/* v126.0: صف عکس‌های ارسال‌نشده — هر کلید فقط وقتی برداشته می‌شود که سرور گرفته باشد (یا عکس دیگر روی گوشی نباشد).
   قبلاً flushImgs در پایان کل صف را با «باقی‌مانده‌های خودش» بازنویسی می‌کرد و کلیدی که وسط کار به صف آمده بود پاک می‌شد */
const IMGUP=new Set();let IMGFL=0;
const imgQ=()=>{const q=ls.get('m_imgq',[]);return Array.isArray(q)?q:[]};
function imgQAdd(k){const q=imgQ();if(!q.includes(k)){q.push(k);rawSet('m_imgq',q)}}
function imgQDel(k){const q=imgQ(),i=q.indexOf(k);if(i>=0){q.splice(i,1);rawSet('m_imgq',q)}}
async function imgUp(k,v){if(IMGUP.has(k))return 0;IMGUP.add(k);try{await api('/api/img/'+encodeURIComponent(k),{data:v},'PUT');imgQDel(k);if(typeof IMGOK!=='undefined')IMGOK.add(k);return 1}
  catch(e){if(e&&e.status===403){imgQDel(k);toastBg(e.message);return 0}if(e&&e.status===400){imgQDel(k);return 0}return e&&e.net?-1:0}finally{IMGUP.delete(k)}}
async function flushImgs(){if(IMGFL||!TOKEN)return;const q=imgQ();if(!q.length)return;IMGFL=1;
  try{for(const k of q){if(IMGUP.has(k))continue;let v=null;try{v=await imgL.get(k)}catch(e){}if(!v){imgQDel(k);continue}if((await imgUp(k,v))<0)break}}finally{IMGFL=0}}
/* ---------- صفحه ورود و راه‌اندازی ---------- */
function showAuth(msg){const a=$('auth');a.classList.remove('hide');a.innerHTML=`<div class="authc"><div class="amk amlg" role="img" aria-label="طلای مطلا"></div><b class="atl">بده بستون</b><small class="ast">طلای مطلا</small><div class="aspin">در حال اتصال…</div></div>`;
  api('/api/status').then(s=>authForm(s.setup?'setup':'login',msg)).catch(e=>{a.innerHTML=`<div class="authc"><div class="amk amlg" role="img" aria-label="طلای مطلا"></div><b class="atl">بده بستون</b><div class="msg bad" style="margin-top:14px">${esc(e.message)}</div><button class="btn gold" data-act="authRetry" style="width:100%">تلاش دوباره</button></div>`})}
/* اثر انگشت فقط در اولین باز شدن برنامه خودکار پرسیده می‌شود؛ درست بعد از «خروج» نه (دکمه‌اش هست) */
let authBioAuto=!TOKEN;
function authForm(mode,msg){const a=$('auth'),su=mode==='setup',bm=su?null:bioLoginMeta(),auto=!!(bm&&authBioAuto&&!msg);authBioAuto=false;
  a.innerHTML=`<form class="authc" id="authf" autocomplete="on" action="#"><div class="amk amlg" role="img" aria-label="طلای مطلا"></div><b class="atl">بده بستون</b><small class="ast">${su?'راه‌اندازی اولیه — ساخت حساب مدیر':'ورود به بده بستون'}</small>
  ${msg?`<div class="msg warn">${esc(msg)}</div>`:''}
  ${bm?`<button type="button" class="btn bkgo abio" id="abio" data-act="authBio">${lkI('fp')}<span>ورود با اثر انگشت<small>${esc(bm.n||bm.u)}</small></span></button><div class="aor"><span>یا با نام کاربری و رمز</span></div>`:''}
  ${su?`<div class="f"><label>نام شما</label><input id="an" autocomplete="name" placeholder="نام و نام خانوادگی"></div>`:''}
  <div class="f"><label for="au">نام کاربری</label><div class="afw">${ic('user')}<input id="au" class="ltr"${bm?` value="${esc(bm.u)}"`:''} autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="latin" placeholder="username"></div></div>
  <div class="f"><label for="ap">رمز عبور</label><div class="pw afw">${ic('padlock')}<input id="ap" class="ltr" type="password" autocomplete="${su?'new-password':'current-password'}" placeholder="••••••"><button type="button" class="pwt" data-act="pwToggle" data-t="ap" aria-label="نمایش رمز">${ic('eye')}</button></div></div>
  ${su?`<div class="f"><label>تکرار رمز عبور</label><input id="ap2" class="ltr" type="password" autocomplete="new-password"></div>`:''}
  <div id="aerr"></div><button class="btn agob${bm?' sec':''}" id="abtn" type="submit"><span class="agt">${su?'ساخت حساب مدیر و ورود':'ورود'}</span><i class="agsp" aria-hidden="true"></i><svg class="agok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
  ${su?'':'<div class="ahint">نام کاربری و رمز را از مدیر مغازه بگیرید.</div>'}</form>`;
  const f=a.querySelector('#authf');f.addEventListener('submit',e=>{e.preventDefault();ACT[su?'authSetup':'authLogin']()});if(auto){setTimeout(()=>{if($('abio'))ACT.authBio()},350);return}if(!bm)setTimeout(()=>{const i=$(su?'an':'au');if(i)i.focus()},80)}
/* v81.5 (خواسته صاحب اپ: «پنل ورود با انیمیشن درست و دکمه ورود قشنگ»): خطا = لرزش کارت؛ در حال ورود = چرخنده داخل دکمه؛ ورود موفق = تیک و محو شدن صفحه ورود */
function authErr(m){const e=$('aerr');if(e)e.innerHTML=`<div class="msg bad">${esc(m)}</div>`;const b=$('abtn');if(b){b.disabled=false;b.classList.remove('wait')}const f=$('authf');if(f&&!RM()&&f.animate)f.animate([{transform:'translateX(0)'},{transform:'translateX(-10px)'},{transform:'translateX(9px)'},{transform:'translateX(-6px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],{duration:420,easing:'ease-out'});const p=$('aotp')||$('ap');if(p){p.select&&p.select()}}
function authBusy(){const b=$('abtn');if(b){b.disabled=true;b.classList.add('wait')}const e=$('aerr');if(e)e.innerHTML=''}
// v133.7 خواسته صاحب اپ، مسیر شخصی بین دو ورود روی یک دستگاه نماند.
function loggedIn(r){BK=null;bkErr='';TOKEN=r.token;try{LS.setItem('m_token',TOKEN)}catch(e){}ME=r.user;rawSet('m_me',ME);user=ME.name;applyPerms();{const A=$('auth'),b=$('abtn');if(b&&!RM()&&A&&!A.classList.contains('hide')){b.classList.remove('wait');b.classList.add('ok');A.classList.add('aout');setTimeout(()=>{A.classList.add('hide');A.classList.remove('aout');A.innerHTML=''},560)}else{A.classList.add('hide');A.innerHTML=''}}try{lockTouch(true);setTimeout(lockOffer,2500)}catch(e){}
  const hasLocal=entries.length||batches.length||creds.length||Object.values(drafts).some(v=>v&&v.length);
  if(hasLocal&&!ls.get('m_srv',0)&&isAdmin()){render(true);sheet(`<div class="sh-h"><b>انتقال اطلاعات این گوشی به سرور</b></div><div class="muted" style="font-size:13.5px;line-height:1.9;margin:-4px 2px 12px">این گوشی ${fmt(entries.length)} واریزی، ${fmt(batches.length)} لیست پیگیری و ${fmt(creds.length)} حساب بدهی دارد که قبل از اتصال به سرور ثبت شده‌اند. منتقل شوند تا همه همکاران ببینند؟</div><div class="row"><button class="btn sec" data-act="migNo">نه، فقط اطلاعات سرور</button><button class="btn gold" data-act="migYes">انتقال به سرور</button></div>`);return}
  startFresh(false);setTimeout(()=>{try{heldOffer()}catch(e){}},1800)}
function startFresh(upload){SY.pend={};SY.since=0;if(upload){for(const c in SYNC)for(const r of SYNC[c].get())if(r&&r.id!=null)SY.pend[c+'|'+r.id]=null}bookSet('m_pend',SY.pend);syncInit();if(upload)for(const k in SY.pend){const c=k.slice(0,k.indexOf('|'));SY.base[c].delete(k.slice(k.indexOf('|')+1))}
  render(true);toast(upload?'در حال انتقال اطلاعات به سرور…':'خوش آمدید '+ME.name);syncNow().then(()=>{if(upload&&!pendN())toast('اطلاعات این گوشی به سرور منتقل شد ✓')})}
function clearLocal(){KV.hold={};VV={};entries=[];sources=[];batches=[];creds=[];trash=[];audit=[];drafts={};for(const c in SYNC){const S=SYNC[c];bookSet(S.key,S.cache?S.cache():S.get())}SY.pend={};SY.since=0;SY.base={};bookSet('m_pend',{});bookSet('m_vv',{});['m_pend','m_since','m_srv','m_imgq','m_vv'].forEach(k=>{try{LS.removeItem(k)}catch(e){}})}
// v133.9 خواسته صاحب اپ، لغو اعلان هنگام خروج از حساب
function forceLogout(msg){pnLogout();/* v79.2: تغییرهای ارسال‌نشده پیش از پاک شدن نگه داشته می‌شوند (15zj) */try{heldSave()}catch(e){}TOKEN='';ME=null;try{LS.removeItem('m_token');LS.removeItem('m_me')}catch(e){}clearLocal();closeSheet();cur='home';render();showAuth(msg)}
/* ---------- حساب کاربری ---------- */
/* v128.2 خواسته صاحب اپ: مدیر قابل تنظیم و مدیر کل با دسترسی کامل */ const ROLE={staff:'پرسنل',manager:'مدیر',admin:'مدیر کل'};
const roleHint=r=>r==='admin'?'دسترسی کامل، شامل مدیریت کاربران و بازگردانی پشتیبان':r==='manager'?'مجوزهای مدیر را از فهرست زیر انتخاب کنید':'فقط کارهایی که پایین روشن کنید';
function pwSheet(){sheet(`<div class="sh-h"><b>تغییر رمز عبور</b><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <form id="pwf" autocomplete="on" action="#" onsubmit="event.preventDefault();ACT.pwSave()"><input class="lkpu" type="text" name="username" autocomplete="username" value="${esc(ME?ME.username:'')}" tabindex="-1" aria-hidden="true">
  <div class="f"><label>رمز فعلی</label><input id="po" class="ltr" type="password" autocomplete="current-password"></div>
  <div class="f"><label>رمز جدید <i>(حداقل ۸ کاراکتر)</i></label><input id="pn1" class="ltr" type="password" autocomplete="new-password"></div>
  <div class="f"><label>تکرار رمز جدید</label><input id="pn2" class="ltr" type="password" autocomplete="new-password"></div>
  <div class="row"><button class="btn gold" type="submit">ذخیره رمز جدید</button></div></form>`);sheetFocus($('po'))}
/* ---------- مدیریت کاربران ---------- */
let USERS=null,usersErr='',managerRole=false;
function vUsers(){if(!isAdmin())return '<div class="card empty"><b>فقط مدیر دسترسی دارد</b></div>';
  if(usersErr)return `<div class="msg bad">${esc(usersErr)}</div><div class="row"><button class="btn sec" data-act="usersLoad">تلاش دوباره</button></div>`;
  if(!USERS)return '<div class="card empty"><b>در حال دریافت فهرست کاربران…</b></div>';
  const act=USERS.filter(u=>u.active).length;
  return `<div class="ingot"><div class="lb">کاربران سامانه</div><div class="v">${fmt(USERS.length)}<small>نفر</small></div><div class="row3"><div><small>فعال</small><b>${fmt(act)}</b></div><div><small>مدیر</small><b>${fmt(USERS.filter(u=>u.role==='admin'||u.role==='manager').length)}</b></div><div><small>غیرفعال</small><b>${fmt(USERS.length-act)}</b></div></div></div>
  <div class="sec-h"><b>همکاران</b><small class="muted">برای ویرایش بزنید</small></div>
  ${USERS.map(u=>`<button class="lrow${u.active?'':' off'}" data-act="userEdit" data-id="${u.id}"><span class="ic gd">${esc(userInit(u.name))}</span><span class="tx"><b>${esc(u.name)}${u.id===ME.id?' <small class="muted">(شما)</small>':''}</b><small><bdi dir="ltr">@${esc(u.username)}</bdi> · ${u.last_login?'آخرین ورود '+relDay(isoOfTs(u.last_login)):'هنوز وارد نشده'}</small><span class="tags"><span class="pill ${u.role==='admin'?'gd':'g'}">${ROLE[u.role]}</span>${u.role==='admin'?'':`<span class="pill g">${fmt(usPC(permX(u.perms||DEF_STAFF)))} از ${fmt(PERMS.length)} دسترسی</span>`}${u.otp?'<span class="pill g">ورود با کد پیامکی</span>':''}${u.active?'':'<span class="pill rd">غیرفعال</span>'}</span></span>${fwd()}</button>`).join('')}`}
const aUsers=()=>'';/* v80.9: «همکار تازه» در سرتیتر (hdGo) */
function bindUsers(){if(!USERS&&!usersErr)loadUsers()}
async function loadUsers(){usersErr='';try{const j=await api('/api/users');USERS=j.users;managerRole=!!j.managerRole}catch(e){if(e.status!==401)usersErr=e.message}if(cur==='users')render()}
/* v122.5: رمز ساختگی خواناتر «k7mp-2xqa» (۸ حرف و عدد بی‌حروف هم‌شکل، خط تیره وسط) */
// v137.1 خواسته صاحب اپ، انتخاب یکنواخت حروف رمز پیشنهادی با حفظ قالب قبلی
function genPass(){
  const alphabet='abcdefghjkmnpqrstuvwxyz23456789', bytes=new Uint8Array(16);
  let text='';
  while(text.length<8){
    crypto.getRandomValues(bytes);
    for(const byte of bytes){
      const index=byte & 31;
      if(index<alphabet.length)text+=alphabet[index];
      if(text.length===8)break
    }
  }
  return text.slice(0,4)+'-'+text.slice(4)
}
/* v115.0 (صاحب اپ: «قسمت کاربران درست شود؛ هر اجازه از این‌جا صادر یا لغو شود؛ نام کاربری، رمز و ویرایش یک‌جا؛ فضا و ظاهر درست»):
   پنجره کاربر = کارت «ورود به برنامه» (نام، نام کاربری، رمز با ساخت تصادفی، فعال بودن)، نقش، و دسترسی‌ها گروه‌به‌گروه (PGRP) با شمارنده و «همه» در هر گروه */
const usPC=a=>a.filter(k=>PERMS.some(p=>p[0]===k)).length;
const permList=(role,perms)=>{const adm=role==='admin',P=new Set(adm?PERMS.map(x=>x[0]):permX(perms));
  return `<div id="uperms" class="us2pl${adm?' adm':''}"><div class="us2ph"><b>دسترسی‌ها</b><span id="uPc">${adm?'همه':''}</span>${adm?'':`<button type="button" class="us2a" data-act="uAll" data-v="1">همه</button><button type="button" class="us2a" data-act="uAll" data-v="0">هیچ</button>`}</div>
  ${adm?'<div class="us2note">برای تعیین مجوزهای جداگانه، نقش «مدیر» را انتخاب کنید.</div>':'<div class="us2note">هر بخش برنامه و تنظیمات یک کلید دارد؛ کاربران و بازگردانی پشتیبان فقط با مدیر کل است.</div>'}
  ${PGRP.map(([g,t,i])=>{const L=PERMS.filter(x=>x[3]===g),X=g==='n'?PXK():[],n=L.filter(x=>P.has(x[0])).length+X.filter(x=>!P.has(x[0])).length,N=L.length+X.length;return `<div class="us2g" data-g="${g}"><div class="us2gh"><span class="us2gi">${ic(i)}</span><b>${t}</b><em data-gc="${g}">${toFa(String(n))}/${toFa(String(N))}</em>${adm?'':`<button type="button" class="us2a" data-act="uGrp" data-g="${g}">${n===N?'خاموش':'همه'}</button>`}</div>
    ${g==='n'?usDockH(P,adm)+usTreeH(P,adm):L.map(([k,tt,d])=>usSw(k,tt,d,g,P.has(k),adm)+(k==='att'&&!adm?usSw('x:attAsk','درخواست ثبت ورود این همکار','نمایش پیام ورود و دکمهٔ حضور روی قفل','personal',!P.has('x:attAsk'),false,1):'')).join('')}</div>`}).join('')}</div>`};
/* v124.0: یک کلید؛ x = کلید «پنهان» (روشن = کلید نیست) */
const usSw=(k,tt,d,g,on,adm,x,cls)=>`<label class="us2p${cls?' '+cls:''}"><span class="tx"><b>${tt}</b>${d?`<small>${d}</small>`:''}</span><input type="checkbox" ${x?'data-x':'data-p'}="${k}" data-g="${g}"${on?' checked':''}${adm?' disabled':''}><span class="us2tg"></span></label>`;
/* درخت نوار پایین: هر زبانه (خانه همیشه هست) و زیرش بخش‌های داخلش؛ گزارش‌ها تکمه‌ای، گروه‌به‌گروه */
function usTreeH(P,adm){const X=PXK();return USDK.map(([n,i,t,k])=>{const on=adm||!k||P.has(k),ch=PERMS.filter(x=>x[4]===n||(k&&x[4]===k)),xs=X.filter(x=>x[3]===(k||n)&&!x[4]),rp=X.filter(x=>x[3]===(k||n)&&x[4]==='r');
    const head=k?usSw(k,t,(PERMS.find(x=>x[0]===k)||[])[2],'n',P.has(k),adm,0,'usxh'):`<div class="us2p usxh usxf"><span class="tx"><b>${t}</b><small>همیشه هست</small></span><em>همیشه</em></div>`;
    const kids=xs.map(([x,tt,d])=>usSw(x,tt,d,'n',!P.has(x),adm,1)).join('')+ch.map(([c,tt,d])=>usSw(c,tt,d,'n',P.has(c),adm)).join('')
      +(rp.length?`<div class="usxr"><small>گزارش‌هایی که می‌بیند</small>${(typeof RPG!=='undefined'?RPG:[]).map(([g,gt])=>{const L=rp.filter(x=>{const r=RPL.find(z=>'x:r.'+z[0]===x[0]);return r&&r[5]===g});return L.length?`<div class="usxg"><b>${gt}</b><div>${L.map(([x,tt])=>`<label class="usxc"><input type="checkbox" data-x="${x}" data-g="n"${P.has(x)?'':' checked'}${adm?' disabled':''}><span>${esc(tt)}</span></label>`).join('')}</div></div>`:''}).join('')}</div>`:'');
    const kg=n==='custs'&&typeof usGacH==='function'?usGacH(uTmp.id,adm)+usAddH(P,adm):'';
    return `<div class="usxt${on?'':' off'}" data-t="${n}"><span class="usxi">${ic(i)}</span><div class="usxb">${head}${kids||kg?`<div class="usxk">${kids}${kg}</div>`:''}</div></div>`}).join('')}
const readPerms=()=>[...document.querySelectorAll('#uperms input[data-p]')].filter(i=>i.checked).map(i=>i.dataset.p).concat([...document.querySelectorAll('#uperms input[data-x]')].filter(i=>!i.checked).map(i=>i.dataset.x),'v2','v3','v4');
const roleSeg=r=>`<div class="seg us2seg" id="urole">${Object.entries(ROLE).map(([k,t])=>`<button type="button" class="${r===k?'on':''}" data-act="uRole" data-r="${k}">${t}</button>`).join('')}</div><div class="us2rh" id="uroleh">${roleHint(r)}</div>`;
/* v123.8 (صاحب اپ: «دسترسی‌های بخش‌های مختلف نویگیشن را می‌خواهم تنظیم و چک کنم»): پیش‌نمایش نوار پایین همین کاربر؛ با هر تیک همان لحظه عوض می‌شود */
const USDK=[['home','home','خانه',''],['custs','users','مشتریان','debt'],['banks','bank','بانک','bank'],['audit','clock','تاریخچه','hist'],['reports','rep','گزارش','rep']];
const usDockH=(P,adm)=>{const on=USDK.filter(t=>adm||!t[3]||P.has(t[3]));return `<div class="usdk"><small>نوار پایین این کاربر</small><div class="usdkb" id="usDk">${on.map(t=>`<span class="usdkt${t[0]==='home'?' on':''}">${ic(t[1])}<em>${t[2]}</em></span>`).join('')}</div></div>`};
function usDkPaint(){const e=$('usDk'),R=$('uperms');if(!e||!R)return;const P=new Set([...R.querySelectorAll('input[data-p]')].filter(i=>i.checked).map(i=>i.dataset.p));e.outerHTML=usDockH(P,R.classList.contains('adm')).replace(/^<div class="usdk"><small>[^<]*<\/small>/,'').replace(/<\/div>$/,'')}
function usPaint(){const R=$('uperms');if(!R)return;usDkPaint();{const ce=R.querySelector('input[data-p="cuEd"]');R.querySelectorAll('.usadd').forEach(b=>b.classList.toggle('off',!!ce&&!ce.checked&&!R.classList.contains('adm')))}R.querySelectorAll('.usxt').forEach(T=>{const h=T.querySelector('.usxh input');T.classList.toggle('off',!!h&&!h.checked&&!R.classList.contains('adm'))});const I=[...R.querySelectorAll('input[data-p],input[data-x]')],on=I.filter(i=>i.checked).length;const c=$('uPc');if(c&&!R.classList.contains('adm'))c.textContent=toFa(String(on))+' از '+toFa(String(I.length));
  R.querySelectorAll('.us2g').forEach(G=>{const g=G.dataset.g,L=I.filter(i=>i.dataset.g===g),n=L.filter(i=>i.checked).length,e=G.querySelector('[data-gc]'),b=G.querySelector('[data-act="uGrp"]');if(e)e.textContent=toFa(String(n))+'/'+toFa(String(L.length));if(b)b.textContent=n===L.length?'خاموش':'همه';G.classList.toggle('on',n>0)})}
function usBind(){const R=$('sheet');if(!R)return;/* v125.8 */if(!OTPS)otpLoad().then(()=>{const h=$('uotph');if(h&&OTPS&&!OTPS.err&&!OTPS.on)h.textContent='سرویس پیامک هنوز روی سرور تنظیم نشده؛ تا آن موقع کد ورود در «تنظیمات › ورود با کد پیامکی» دیده می‌شود.'});R.addEventListener('change',e=>{if(e.target&&e.target.matches&&e.target.matches('#uperms input[data-p],#uperms input[data-x]'))usPaint()});usPaint();
  const pw=$('upw');if(pw)pw.addEventListener('input',usPwPaint);usPwPaint();
  const un=$('uun');if(un)un.addEventListener('input',()=>{const v=toEn(un.value).replace(/^@+/,'').replace(/\s+/g,'');if(v!==un.value)un.value=v;usUnPaint()});usUnPaint()}
/* v122.5 (صاحب اپ: «رمز و نام کاربری را نمی‌توانم دوباره کپی کنم؛ قسمت رمز دادن شکیل‌تر و درست»):
   کارت نام کاربری با دکمه کپی و راهنمای حروف مجاز؛ کارت رمز جدا: رمز درشت با چشم (نمایش/پنهان)، نوار قدرت رمز، «رمز تازه» و «کپی رمز».
   رمز ذخیره‌شده روی سرور قفل‌شده (hash) است و دیگر دیده نمی‌شود؛ برای دادن دوباره به همکار، رمز تازه ساخته و ذخیره می‌شود و کارت «اطلاعات ورود» (کپی/ارسال) می‌آید */
IC.eyx='<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 4"/><path d="M6.6 6.6C4 8.4 2.5 12 2.5 12s3.5 7 9.5 7a9.6 9.6 0 0 0 5.3-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>';
const pwSc=p=>{p=String(p||'');if(!p)return -1;if(p.length<8)return 0;return (p.length>=12?2:1)+(/[a-z]/i.test(p)&&/\d/.test(p)?1:0)+(/[^a-z0-9]/i.test(p)||(/[A-Z]/.test(p)&&/[a-z]/.test(p))?1:0)};
const PWL=[['کوتاه است · حداقل ۸ کاراکتر','r'],['ضعیف','a'],['خوب','b'],['قوی','g'],['خیلی قوی','g']];
function usPwPaint(){const i=$('upw'),m=$('uPwM'),l=$('uPwS');if(!i)return;const sc=pwSc(i.value),L=sc<0?null:PWL[Math.min(4,sc)];
  if(m){m.className='us2mt'+(L?' '+L[1]:'');m.querySelectorAll('i').forEach((b,k)=>b.classList.toggle('on',sc>=0&&k<=Math.max(0,sc-1)))}
  if(l){l.textContent=L?L[0]:'';l.className='us2st'+(L?' '+L[1]:'')}}
function usUnPaint(){const i=$('uun'),h=$('uunh');if(!i||!h)return;const v=i.value,ok=!v||/^[a-zA-Z0-9._-]{3,32}$/.test(v);h.classList.toggle('bad',!ok);h.textContent=ok?'فقط حروف انگلیسی و عدد؛ ۳ تا ۳۲ حرف':(/[^a-zA-Z0-9._-]/.test(v)?'حرف فارسی، فاصله یا نشانه دیگر مجاز نیست؛ فقط حروف انگلیسی و عدد':'نام کاربری باید ۳ تا ۳۲ حرف باشد')}
const usEye=sh=>{const i=$('upw'),b=document.querySelector('#sheet .us2eye');if(!i)return;i.classList.toggle('msk',!sh);if(b)b.innerHTML=ic(sh?'eyx':'eye')};
/* v128.2 خواسته صاحب اپ: هر دو لینک نصب در متن مشترک ارسال و کپی */ const credTxt=(n,u,p)=>'مطلا | ورود به بده بستون\n'+n+'\nنام کاربری: '+u+(p?'\nرمز عبور: '+p:'')+'\n\nنصب اندروید\n'+APK_URL+'\n\nنصب آیفون و ورود از مرورگر\n'+WEB_URL+'\nدر Safari از منوی اشتراک‌گذاری، Add to Home Screen را بزنید.';
const usHead=(t,sub,n)=>`<div class="sh-h"><div class="us2hd"><span class="us2av">${esc(userInit(n||t||'؟'))}</span><span class="tx"><b>${esc(t)}</b>${sub?`<small class="ltrv">${sub}</small>`:''}</span></div><button class="x" data-act="close" aria-label="بستن">×</button></div>`;
const usLog=(u,ed)=>`<div class="us2c"><div class="us2t">${ic('user')}<b>نام و نام کاربری</b></div>
  <label class="us2f"><span>نام کامل</span><input id="unm" value="${esc(u.name||'')}" placeholder="نام و نام خانوادگی" autocomplete="off"></label>
  <div class="us2f"><span>نام کاربری</span><div class="us2un"><input id="uun" class="ltr" value="${esc(u.username||'')}" placeholder="maryam" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"><i>@</i><button type="button" class="us2cp" data-act="uCp" data-k="u" aria-label="کپی نام کاربری">${ic('copy')}</button></div></div>
  <small class="us2uh" id="uunh"></small>
  ${ed&&u.id!==ME.id?`<label class="us2p us2ac"><span class="tx"><b>حساب فعال باشد</b><small>خاموش = همان لحظه از برنامه بیرون می‌رود</small></span><input type="checkbox" id="uact"${u.active?' checked':''}><span class="us2tg"></span></label>`:''}</div>
  <div class="us2c us2k"><div class="us2t">${ic('key')}<b>رمز عبور</b><em class="us2st" id="uPwS"></em></div>
  ${ed?`<div class="us2pn">${ic('info')}<span>رمز فعلی دیده نمی‌شود؛ برنامه رمزها را قفل‌شده نگه می‌دارد. اگر همکار رمزش را ندارد «رمز تازه» بزنید و ذخیره کنید — کارت اطلاعات ورود برای کپی و ارسال باز می‌شود.</span></div>`:''}
  <div class="us2pv"><input id="upw" class="ltr${ed?' msk':''}" value="${esc(u.pw||'')}" placeholder="${ed?'خالی = رمز عوض نمی‌شود':'حداقل ۸ کاراکتر'}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><button type="button" class="us2eye" data-act="uEye" aria-label="نمایش یا پنهان کردن رمز">${ic(ed?'eye':'eyx')}</button></div>
  <div class="us2mt" id="uPwM"><i></i><i></i><i></i><i></i></div>
  <div class="us2pb"><button type="button" class="us2b" data-act="uGen">${ic('refresh')}<span>${ed?'رمز تازه':'رمز دیگر'}</span></button><button type="button" class="us2b" data-act="uCp" data-k="p">${ic('copy')}<span>کپی رمز</span></button></div></div>${usOtpH(u,ed)}`;
let uTmp={};
function userNew(){uTmp={role:'staff'};
  sheet(`<div class="us2">${usHead('همکار تازه','حساب ورود و دسترسی‌ها','+')}${usLog({pw:genPass()},0)}
  <div class="us2c"><div class="us2t">${ic('users')}<b>نقش</b></div>${roleSeg('staff')}</div>${permList('staff',DEF_STAFF)}
  <button class="xgo" data-act="userCreate">${ic('check')} ساختن حساب</button></div>`);usBind();sheetFocus($('unm'))}
function userEdit(id){const u=(USERS||[]).find(x=>x.id==id);if(!u)return;uTmp={id:u.id,role:u.role,active:u.active,un:u.username};
  sheet(`<div class="us2">${usHead(u.name,'<bdi dir="ltr">@'+esc(u.username)+'</bdi> · '+(u.last_login?'آخرین ورود '+esc(relDay(isoOfTs(u.last_login))):'هنوز وارد نشده'),u.name)}${usLog(u,1)}
  <div class="us2c"><div class="us2t">${ic('users')}<b>نقش</b></div>${roleSeg(u.role)}</div>${permList(u.role,u.perms||DEF_STAFF)}
  ${u.id===ME.id?'':`<button type="button" class="us2del" data-act="userDel">${ic('trash')} حذف این همکار</button>`}
  <button class="xgo" data-act="userSave">${ic('check')} ذخیره</button></div>`);usBind()}
function credCard(u,p,ed){const D=`data-u="${esc(u.username)}" data-p="${esc(p)}" data-n="${esc(u.name)}"`;
  sheet(`<div class="us2 us2cr"><div class="sh-h"><div><b>${ed?'رمز تازه ذخیره شد':'حساب ساخته شد'}</b><small class="shsub">ارسال مشخصات با لینک نصب اندروید و آیفون</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="us2cd"><div class="us2cdh"><span class="us2av">${esc(userInit(u.name))}</span><span class="tx"><b>${esc(u.name)}</b><small>ورود به بده بستون مطلا</small></span><span class="us2ok">${ic('check')}</span></div>
    ${[['نام کاربری',u.username],['رمز عبور',p],['نصب اندروید',APK_URL],['نصب آیفون',WEB_URL]].map(([l,v],i)=>`<div class="us2cr-r kc${i===1?' pw':''}" data-cp="${esc(v)}"><small>${esc(l)}</small><b><bdi dir="ltr">${esc(v)}</bdi></b><span class="kcp">${ic('copy')}</span></div>`).join('')}</div>
  <div class="us2pn">${ic('info')}<span>این رمز فقط همین حالا دیده می‌شود. اگر گم شد، در پنجره همین همکار «رمز تازه» بزنید. بعد از ورود، خودش هم می‌تواند رمزش را عوض کند.</span></div>
  <div class="us2pb"><button type="button" class="us2b s" data-act="credShare" ${D}>${ic('send')}<span>ارسال برای همکار</span></button></div>
  <button class="xgo" data-act="credCopyU" ${D}>${ic('copy')} کپی همه</button></div>`)}

/* ---------- اپ اندروید: ذخیره فایل، چاپ و اشتراک از طریق پل بومی ---------- */
if(window.AndroidBridge){
  const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return btoa(s)};
  save=async(name,data,ok)=>{const ext=name.split('.').pop(),type=MIME[ext]||'application/octet-stream';const u8=typeof data==='string'?new TextEncoder().encode(data):data instanceof Uint8Array?data:new Uint8Array(data);
    // v133.6 خواسته صاحب اپ، در صورت شکست ذخیره در اندروید زمان پشتیبان ثبت نشود.
    if(!window.AndroidBridge.saveFile(name,b64(u8),type))return false;
    toast(ok||'ذخیره شد')};
  /* چاپ در اپ اندروید: منابع بیرونی حذف می‌شوند تا صفحه چاپ بدون معطلی آماده شود */
  printReport=function(){if(!window.AndroidBridge.version){askConfirm('برای چاپ و ذخیره PDF، نسخه جدید اپ اندروید لازم است. الان دانلود شود؟ (اطلاعات روی سرور است و چیزی پاک نمی‌شود)','دانلود نسخه جدید',()=>ACT.getApk());return}
    // v137.1 خواسته صاحب اپ، عنوان و محتوای چاپ از همان سند خوانده شود
    const doc=printDocument(window.__pv||withCtx(reportHTML));
    const title=doc.title||'Motalla';
    let html='<!doctype html>'+doc.documentElement.outerHTML;
    /* v99.5 (صاحب اپ: «در اپ اندروید اصلاً تنظیم نمی‌شود»): این راه وقتی می‌آید که PDF هنوز آماده نیست؛ برگه آماده هم باید جای چاپ اندروید را بگیرد */
    if(/<section class="sht"/.test(html)){const X=prShtCSS(html,'a');if(X)html=html.replace('</head>',X+'</head>')}
    /* v116.2 تعداد نسخه */if(PVCP>1&&window.__pv&&/<section class="sht"/.test(html)){try{const d=new DOMParser().parseFromString(html,'text/html'),K=[...d.body.querySelectorAll(':scope > section.sht')];for(let i=1;i<Math.min(PVCPM,PVCP);i++)K.forEach(k=>d.body.appendChild(k.cloneNode(true)));html='<!doctype html>'+d.documentElement.outerHTML}catch(_){}}
    toast('در حال آماده‌سازی چاپ…');try{window.AndroidBridge.printHtml(html,title)}catch(e){toast('چاپ در این گوشی ممکن نشد',true)}};
}
/* ---------- خانه: فهرست عمودی وضعیت واریزی‌ها ---------- */
let homeSt=ls.get('m_homest','pend');
/* ---------- نشان وضعیت مینیمال ---------- */
const stMark=st=>`<span class="stm ${st}" role="img" aria-label="${ST[st]?ST[st][0]:''}">${st==='ok'?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':st==='fail'?'<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 2"/></svg>'}</span>`;
/* v128.5 خواسته صاحب اپ: اندازه پیش‌نمایش فقط با pvZoomBind تنظیم می‌شود تا فونت آیفون جداگانه بزرگ نشود */
/* ---------- تنظیمات و حالت روز/شب ---------- */
Object.assign(IC,{sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M21.5 20a6.5 6.5 0 00-4-6"/>',bank:'<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',down:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',share:'<path d="M12 15V4M8 8l4-4 4 4M5 13v6a1 1 0 001 1h12a1 1 0 001-1v-6"/>',out:'<path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'});
let themePref=ls.get('m_theme','auto');if(!['auto','light','dark'].includes(themePref))themePref='auto';
const IOS_SA=navigator.standalone===true;
const sysDark=matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){const r=document.documentElement;if(themePref==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',themePref);
  const dark=themePref==='dark'||(themePref==='auto'&&sysDark.matches),bg=dark?'#0a1222':'#f5f6f8';
  const old=[...document.querySelectorAll('meta[name="theme-color"]')];if(!(old.length===1&&old[0].content===bg&&!old[0].media)){old.forEach(m=>m.remove());const n=document.createElement('meta');n.name='theme-color';n.content=bg;document.head.appendChild(n)}
  try{if(location.protocol==='https:')document.cookie='m_theme='+themePref+';path=/;max-age=31536000;samesite=lax;secure'}catch(e){}
  try{if(window.AndroidBridge&&AndroidBridge.setTheme)AndroidBridge.setTheme(window.AndroidBridge.setStatusBar?(dark?'#121c32':'#ffffff'):bg,dark)}catch(e){}
  try{paintBars()}catch(e){}}
/* حالت خودکار در آیفون: وقتی حالت گوشی عوض شد، صفحه در اولین فرصت امن تازه می‌شود تا نوار بالا هم عوض شود */
let themeReload=false;const safeIdle=()=>$('ov').classList.contains('hide')&&!(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))&&cur!=='entry'&&cur!=='cwiz'&&cur!=='pwiz';
function onSysTheme(){if(themePref==='auto')applyTheme()}
document.addEventListener('visibilitychange',()=>{if(themeReload&&document.visibilityState==='visible'&&safeIdle())location.reload()});
applyTheme();try{sysDark.addEventListener('change',onSysTheme)}catch(e){try{sysDark.addListener(onSysTheme)}catch(_){}}
const THEMES=[['light','روز','همیشه روشن','l'],['dark','شب','همیشه تیره','d'],['auto','خودکار','مثل گوشی','a']];
const APK_URL='https://talayemotalla.ir/app.apk',WEB_URL='https://talayemotalla.ir';
IC.shield='<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>';
/* v123.2 (صاحب اپ: «تنظیمات مرتب‌تر؛ برای قسمت‌های مختلف دسترسی کاربران را داشته باشم»): گروه‌ها به ترتیب کار —
   طلا و کالا، سند و فاکتور، همکاران، بانک و داده‌ها، حساب من، ظاهر، برنامه. هر ردیف فقط با دسترسی خودش دیده می‌شود (PERMS گروه t)؛
   کارمند به‌جای فهرست بلند برچسب‌ها یک ردیف «دسترسی‌های من» دارد (ACT.myPerms) */
function vSettings(){const sgi=(act,icn,cls,t,sub,extra,attrs)=>`<button class="sgi${cls.indexOf('rd')>=0?' rd':''}" data-act="${act}"${attrs||''}><span class="si ${cls.replace('rd','')}">${ic(icn)}</span><span class="tx"><b>${t}</b>${sub?`<small>${sub}</small>`:''}</span>${extra==null?`<span class="cv">${ic('back')}</span>`:extra}</button>`;
  const pv=k=>k==='a'?'<div class="pv a"><span></span></div>':`<div class="pv ${k}"><i class="b"></i><i></i><i class="g"></i></div>`;
  /* v127.4 قانون صاحب اپ: هر گروه تنظیمات = شبکه آیکون کوچک با نام کوتاه (EQT/EQG در 01-core)، وضعیت = یک خط ریز یا عدد روی آیکون */
  const grp=(t,T,cls)=>{const g=EQG(T);return g?`<div class="sgh">${t}</div><div class="sgr sgq${cls?' '+cls:''}">${g}</div>`:''},F=n=>toFa(String(n));
  let h='<div class="stg">';
  if(ME)h+=`<button type="button" class="prof profb" data-act="meEdit" aria-label="ویرایش پروفایل"><div class="av${ME.av?' cav':''}">${meAvIn()}</div><div class="tx"><b>${esc(ME.name)}</b><div class="ln"><span class="pill ${isAdmin()?'gd':'g'}">${ROLE[ME.role]||ME.role}</span><bdi dir="ltr">@${esc(ME.username)}</bdi></div><div class="ln"><span class="sdot ${SY.state}"></span><span class="slbl">${esc(syncLabel())}</span></div></div><span class="profe">${ic('edit')}</span></button>`;
  if(ME){
    /* v61.62 آبشده شرطی؛ v92.5 موجودی کالاها */const n=can('sh')?shN():0;
    h+=grp('طلا و کالا',[EQT('go','box','موجودی کالا','g',' data-n="stock"'),can('sh')&&EQT('shOpen','coin','آبشده شرطی','g','',n?'منتظر عیار':'',n?F(n):'')]);
    /* v91.5 فاکتور و چاپ؛ v120.4 عکس اجباری ردیف‌های سند (15zz-zzzr) */
    let ph=null;if(can('phq')){const n2=BPHK.filter(r=>bphAll(r[0])).length;ph=EQT('go','cam','عکس اجباری','b',' data-n="phreq"',F(n2)+' از '+F(BPHK.length))}
    // v135.3 خواسته صاحب اپ، تنظیم خطاها و دسترسی مستقیم به سندهای موقت
    const reviews=isAdmin()?docReviewList().length:0;
    // v135.6 خواسته صاحب اپ، ردیف‌های سند فقط داخل تنظیم فاکتور
    h+=grp('سند و فاکتور',[can('inv')&&EQT('invSet','print','تنظیم فاکتور','b'),ph,
      isAdmin()&&EQT('docRules','alert','خطاهای سند','r'),isAdmin()&&EQT('drList','clock','نیازمند اصلاح','a','','',reviews?F(reviews):'')]);
    /* v122.3 پیام‌رسان، حضور و غیاب، ساعت کاری (15zz-zzzz-zrw/zrx) */
    const un=can('chat')&&typeof chtUnread==='function'?chtUnread():0,ao=ATD.cfg&&ATD.cfg.on,W=WH.h&&WH.h.on?(WH.h.w||[WH.h]):null;
    const oN=USERS?(USERS||[]).filter(u=>u.active&&u.otp).length:-1;
    h+=grp('همکاران',[can('chat')&&EQT('go','chat','پیام‌رسان','e',' data-n="chats"','',un?F(un):''),
      (ao||can('att'))&&EQT('atdOpen','pinL','حضور و غیاب','e','',ao?(atdIn()?['حاضر '+atdHM(ATD.last.at),'k']:''):'خاموش'),
      can('hrs')&&EQT('whSet','moon','ساعت کاری','e','',W?(W.length>1?F(W.length)+' بازه':whT(W[0].f)+' تا '+whT(W[0].t)):'خاموش'),
      isAdmin()&&EQT('go','users','کاربران','e',' data-n="users"'),
      isAdmin()&&EQT('otpOpen','phone','کد پیامکی','e','',oN<0?'':oN?F(oN)+' همکار':'خاموش')]);
    const bo=bkDlAgo()===null||bkDlAgo()>=7;
    h+=grp('بانک و داده‌ها',[can('bank')&&EQT('tab','bank','حساب بانکی','v',' data-n="banks"'),
      can('chg')&&EQT('go','clock','تغییرات شبا','v',' data-n="chg"','',CHG?F(CHG):''),
      can('bkp')&&EQT('go','down','پشتیبان','v',' data-n="backups"',bo?['قدیمی','w']:''),
      can('ip')&&EQT('egIp','globe','آی‌پی سرور','v')]);
    const pn=PERMS.filter(x=>can(x[0])).length;
    h+=grp('حساب من',[isAdmin()&&EQT('pnOpen','bell','اعلان‌ها','v'),!isAdmin()&&EQT('myPerms','shield','دسترسی‌های من','m','',F(pn)+' از '+F(PERMS.length)),EQT('pwSheet','key','تغییر رمز','m'),EQT('lockSheet','padlock','قفل برنامه','m','',lockCfg()?['روشن','k']:'خاموش'),EQT('logout','out','خروج','r')])}
  h+=`<div class="sgh">ظاهر</div><div class="sgr"><div class="thm">${THEMES.map(([k,t,sub,c])=>`<button class="${themePref===k?'on':''}" data-act="setTheme" data-t="${k}" aria-pressed="${themePref===k}">${pv(c)}<span>${t}</span><small>${sub}</small></button>`).join('')}</div>${IOS_SA?`<div class="thn">آیفون رنگ نوار ساعت و باتری را فقط موقع باز شدن برنامه می‌خواند؛ بعد از عوض کردن حالت، برنامه را یک بار کامل ببندید و دوباره باز کنید.</div>`:''}</div>`;
  const isAnd=/MotallaAndroid/.test(navigator.userAgent),oldApk=isAnd&&apkStale();
  if(apkMove&&apkOldKey())h+=`<div class="sgr" style="margin-top:12px;border-color:var(--gold)">${sgi('apkMove','down','g','نصب دوباره اپ اندروید لازم است','یک بار، برای امنیت · اطلاعات پاک نمی‌شود')}</div>`;
  else if(oldApk)h+=`<div class="sgr" style="margin-top:12px;border-color:var(--gold)">${sgi('getApk','down','g','نسخه تازه اپ اندروید آماده است','مکان‌یاب حضور و غیاب، چاپ و امکانات تازه · روی همین برنامه نصب می‌شود و اطلاعات پاک نمی‌شود')}</div>`;
  h+=grp('برنامه و نصب',[EQT('checkUpd','refresh','به‌روزرسانی','t','','نسخه '+toFa(APP_V)),!isAnd&&/Android/i.test(navigator.userAgent)&&EQT('getApk','down','اپ اندروید','t'),
    ME&&can('ip')&&EQT('shareInstall','share','نصب آیفون','t',' data-os="ios"'),ME&&can('ip')&&EQT('shareInstall','share','نصب اندروید','t',' data-os="and"')]);
  return h+`<div class="ver">مطلا · بده بستون · نسخه ${toFa(APP_V)}</div></div>`}
/* ---------- کشیدن برای تازه‌سازی، نوار بارگذاری و برجسته کردن اطلاعات تازه ---------- */
const FRESH_C=['entries','batches','creds','sources','custs'];let FLASH=new Set();
function flashNew(){if(!FLASH.size)return;const ids=FLASH;FLASH=new Set();
  requestAnimationFrame(()=>{const seen=new Set();document.querySelectorAll('#view [data-id],#view [data-b]').forEach(el=>{const k=String(el.dataset.id||el.dataset.b);if(!ids.has(k))return;
    const row=el.closest('.swr,.hsr,.drow,.slip,.lrow,.tg2,.card')||el;if(seen.has(row))return;seen.add(row);row.classList.remove('flash');void row.offsetWidth;row.classList.add('flash');setTimeout(()=>row.classList.remove('flash'),1800)})})}

/* همگام‌سازی کامل و صبر تا پایانش؛ تعداد موارد تازه را برمی‌گرداند */
async function refreshAll(){if(!TOKEN)return {ok:false,n:0,off:true};const n0=SY.newN||0,a0=SY.addN||0;
  for(let i=0;i<60&&SY.busy;i++)await new Promise(r=>setTimeout(r,100));
  await syncNow();for(let i=0;i<60&&SY.busy;i++)await new Promise(r=>setTimeout(r,100));
  try{checkUpdate(true)}catch(e){}
  return {ok:SY.state==='ok'||SY.state==='busy',off:SY.state==='off',err:SY.state==='err'?SY.err:'',n:(SY.newN||0)-n0,add:(SY.addN||0)-a0}}
function refreshMsg(r){if(r.off){toastBg('اتصال به اینترنت یا سرور برقرار نیست؛ اطلاعات همین گوشی نمایش داده می‌شود');return}
  if(r.err){toastBg(r.err);return}
  toast(r.n?('به‌روز شد ✓ · '+toFa(r.n)+' مورد تازه'+(r.add?' ('+toFa(r.add)+' جدید)':'')):'همه اطلاعات به‌روز است ✓')}
// v137.4 خواسته صاحب اپ، درخواست پس‌زمینه بدون نوار بارگیری تکراری روی صفحه.
let quietT=0;function quietRefresh(){if(!TOKEN||Date.now()-quietT<2500)return;quietT=Date.now();syncNow()}
// v137.4 خواسته صاحب اپ، نشانگر روی صفحه است تا تازه‌سازی جای فهرست را جابه‌جا نکند و فرم تازه را از نو نسازد.
(()=>{const V=()=>$('view'),P=$('ptr'),TH=70,MAX=120;let st=null,d=0,busy=false;
  const okStart=()=>!slideDown()&&!busy&&!rrEditing()&&!qaPinned()&&!(cur==='ent'&&entEdit)&&cur!=='chat'&&$('ov').classList.contains('hide')&&$('pv').classList.contains('hide')&&$('auth').classList.contains('hide')&&!document.querySelector('.swr.on');
  const show=(y,spin)=>{P.style.opacity=spin?1:Math.min(1,y/TH);P.style.transform=`translate(-50%,${spin?0:Math.min(y,MAX)*0.55-40}px) rotate(${y*3}deg)`;P.classList.toggle('spin',spin);P.classList.toggle('ready',y>=TH&&!spin)};
  document.addEventListener('touchstart',e=>{
    const v=V();if(e.touches.length!==1||!v||!v.contains(e.target)||v.scrollTop>0||!okStart()||inScr(e.target,v)||e.target.closest('input,textarea,select,[contenteditable=true]'))return;
    const t=e.touches[0];if(t.clientX>innerWidth-26)return;st={x:t.clientX,y:t.clientY,page:cur,root:v.firstElementChild};d=0
  },{passive:true});
  tmAdd(e=>{if(!st)return;if(e.touches.length!==1){st=null;show(0,false);return}
    const t=e.touches[0],dx=t.clientX-st.x,dy=t.clientY-st.y;
    if(!st.vertical){
      if(Math.abs(dx)<6&&Math.abs(dy)<6)return;
      if(dy<=Math.abs(dx)*1.2||V().scrollTop>0){st=null;return}
      st.vertical=true;P.style.top=(($('bar')?.getBoundingClientRect().bottom||60)+6)+'px';P.style.transition='none'
    }
    e.preventDefault();d=Math.max(0,Math.min(MAX,dy*0.5));show(d,false);
    if(d>=TH&&!st.hp){st.hp=1;try{navigator.vibrate?.(12)}catch(_){}}
  });
  const end=async e=>{
    if(!st||e.touches.length)return;
    const a=st;st=null;if(!a.vertical)return;
    P.style.transition='transform .25s,opacity .2s';
    const same=()=>cur===a.page&&V().firstElementChild===a.root;
    if(e.type==='touchcancel'||d<TH||!same()||!okStart()){show(0,false);return}
    busy=true;show(56,true);let r;
    try{r=await refreshAll();if(same()&&cur==='backups'&&can('bkp'))await loadBk()}catch(_){r={off:true}}
    finally{busy=false;show(0,false)}
    if(cur===a.page&&!rrEditing())refreshMsg(r)
  };
  document.addEventListener('touchend',end,{passive:true});document.addEventListener('touchcancel',end,{passive:true});})();
/* v108.4: ردیف‌های تکراری «پرداخت خودکار از واریزی» که رفت‌وبرگشت قبلی ساخته و هنوز به سرور نرفته‌اند پاک می‌شوند (هرگز به سرور نرسیده‌اند) */
function audSpamPurge(){const K='پرداخت خودکار از واریزی',D=audit.filter(a=>a&&a.summary===K&&('audit|'+a.id) in SY.pend);if(D.length<5)return;const KP=new Map();for(const a of D){const k=String(a.note||'').split('|').slice(0,2).join('|'),o=KP.get(k);if(!o||String(a.ts||'')>String(o.ts||''))KP.set(k,a)}const S=new Set(D.filter(a=>!new Set(KP.values()).has(a)).map(a=>String(a.id)));if(!S.size)return;
  audit=audit.filter(a=>!(a&&S.has(String(a.id))));for(const id of S)delete SY.pend['audit|'+id];bookSet('m_audit',audit);bookSet('m_pend',SY.pend);try{console.warn('removed '+S.size+' queued duplicate history rows')}catch(e){}}
