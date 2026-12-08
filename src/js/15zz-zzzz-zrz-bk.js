/* ============ v124.5 پشتیبان کامل روی سرور + جای دیسک ============
   صاحب اپ: «پشتیبان‌گیری هنوز انجام نمی‌شود» (دکمه روی «در حال آماده‌سازی…» می‌ماند) و «برای این‌که فضای دیسک سرور زود پر نشود راه‌حل بده».
   (۱) «دانلود کامل» = سرور فایل را روی دیسک خودش می‌سازد (پیشرفت همین‌جا، با بستن برنامه هم ادامه دارد)، بعد یک لینک موقت
       با حجم معلوم می‌دهد که Safari / مرورگر گوشی مستقیم دانلود و ذخیره می‌کند (ادامه‌دار، بدون نگه داشتن ۳۰۰ مگ در حافظه برنامه).
   (۲) «کوچک کردن عکس‌های قبلی»: گوشی مدیر عکس‌ها را یکی‌یکی با همان کیفیت خوانا (بزرگ‌ترین ضلع ۱۶۰۰، JPEG ۷۲٪) دوباره فشرده می‌کند. */
let BKP=0,BKW=0;
async function bkMake(){if(!can('bkp'))return;const F=BK&&BK.full;if(F&&F.state==='ready'&&!bkMake.ok){return askConfirm('فایل کامل ساعت '+hm(F.end||F.at)+' آماده است. فایل تازه ساخته شود؟ (فایل قبلی پاک می‌شود)','فایل تازه بساز',()=>{bkMake.ok=1;bkMake().finally(()=>{bkMake.ok=0})})}try{const r=await api('/api/backup/make',{});if(!BK)BK={backups:[]};BK.full=r.full;bkPaint(1);bkPoll()}catch(e){/* سرور هنوز نسخه قبلی است (پیش‌نمایش پیش از استقرار): همان روش قبلی */if(e&&e.status===404)return bkFetch('/api/backup/full','motalla-full-'+todayISO()+'.json.gz');toast(e.message,true)}}
function bkPoll(){clearTimeout(BKP);const F=BK&&BK.full;if(!F||cur!=='backups')return;
  const build=F.state==='build',wait=F.state==='ready'&&!F.dl&&Date.now()<BKW;if(!build&&!wait)return;
  BKP=setTimeout(async()=>{if(cur!=='backups')return;try{const r=await api('/api/backup/make'),o=BK.full,n=r.full;BK.full=n;
    if(n&&n.dl)BK.lastDl=n.dl;if(!n||!o||n.state!==o.state||!!n.dl!==!!o.dl)bkPaint(1);else bkPaint()}catch(e){}bkPoll()},build?1500:4000)}
const bkfPct=F=>F&&F.total?Math.min(99,Math.floor(F.done/F.total*100)):0;
const bkfTx=F=>F.total?toFa(fmt(F.done))+' از '+toFa(fmt(F.total))+' عکس · '+toFa(bkfPct(F))+'٪':'اطلاعات و عکس‌ها…';
/* سرتیتر: در حال ساختن = دکمه کم‌رنگ با درصد؛ وگرنه «دانلود کامل» */
function bkHdH(){const F=BK&&BK.full;if(F&&F.state==='build')return `<button type="button" class="ib0 hal hgo bkp busy" disabled aria-busy="true" style="--p:${bkfPct(F)/100}"><i class="bkfill"></i><span class="bkl"><i class="bkspin"></i><span id="bkfH">در حال ساختن… ${toFa(bkfPct(F))}٪</span></span></button>`;
  return bkBtn('bkFull','','ib0 hal hgo','down','دانلود کامل')}
function bkPaint(full){if(cur!=='backups')return;if(full){const v=$('view'),y=v.scrollTop;render();v.scrollTop=y;return}
  const F=BK&&BK.full;if(!F)return;const p=$('bkfP'),t=$('bkfT'),h=$('bkfH');if(p)p.style.width=bkfPct(F)+'%';if(t)t.textContent=bkfTx(F);if(h)h.textContent='در حال ساختن… '+toFa(bkfPct(F))+'٪';
  const b=h&&h.closest('.bkp');if(b)b.style.setProperty('--p',bkfPct(F)/100)}
function bkfHelp(){if(window.AndroidBridge)return 'فایل با مرورگر گوشی دانلود می‌شود و در پوشه <b>Download</b> می‌ماند؛ پیشرفتش در نوار اعلان‌های بالای گوشی دیده می‌شود.';
  if(isIOS())return 'آیفون می‌پرسد «دانلود شود؟»؛ <b>Download</b> را بزنید. فایل در برنامه <b>Files › Downloads</b> ذخیره می‌شود (پیشرفتش را از فلش آبی Safari ببینید). بعد آن را به تلگرام بفرستید. اگر پرسشی نیامد، «کپی لینک» را بزنید و لینک را در Safari باز کنید.';
  return 'فایل در پوشه دانلود همین دستگاه ذخیره می‌شود.'}
function bkFullH(){const F=BK&&BK.full;if(!F)return '';
  if(F.state==='build')return `<div class="bk9f b"><div class="bk9h"><i class="bkspin"></i><b>در حال ساختن فایل کامل روی سرور</b></div>
    <div class="bk9bar"><i id="bkfP" style="width:${bkfPct(F)}%"></i></div><div class="bk9s" id="bkfT">${bkfTx(F)}</div>
    <div class="bk9n">می‌توانید از این صفحه یا برنامه بیرون بروید؛ ساختن روی سرور ادامه دارد و وقتی آماده شد همین‌جا «دانلود فایل» می‌آید.</div>
    <div class="bk9a"><button type="button" class="btn sec sm" data-act="bkDrop">لغو</button></div></div>`;
  if(F.state==='err')return `<div class="bk9f e"><div class="bk9h">${ic('alert')}<b>${esc(F.err||'ساخت فایل انجام نشد')}</b></div><div class="bk9a"><button type="button" class="btn sm" data-act="bkFull">${ic('undo')} دوباره بسازید</button></div></div>`;
  const u=API_BASE+F.url;
  return `<div class="bk9f r"><div class="bk9h">${ic('check')}<b>فایل کامل آماده است</b></div>
    <div class="bk9s"><bdi dir="ltr">${esc(F.name)}</bdi> · ${fsz(F.size)} · ساخته‌شده ساعت <bdi>${hm(F.end||F.at)}</bdi></div>
    <a class="btn bkgo bk9dl" href="${esc(u)}" download="${esc(F.name)}" data-bkdl="1">${ic('down')} دانلود فایل</a>
    ${F.dl?`<div class="bk9ok">${ic('check')} فایل کامل تا آخر به گوشی رسید · ساعت <bdi>${hm(F.dl)}</bdi></div>`:''}
    <div class="bk9n">${bkfHelp()}</div>
    <div class="bk9a"><button type="button" class="btn sec sm kc" data-cp="${esc(u)}"><span>${ic('copy')} کپی لینک</span><span class="kcp"></span></button><button type="button" class="btn sec sm bk9x" data-act="bkDrop">${ic('trash')} پاک کردن از سرور</button></div>
    <div class="bk9e">لینک تا ساعت <bdi>${hm(F.exp)}</bdi> کار می‌کند؛ بعد فایل خودش از سرور پاک می‌شود تا جای دیسک نگیرد.</div></div>`}
ACT.bkDrop=()=>{const F=BK&&BK.full;const go=async()=>{try{await api('/api/backup/drop',{});BK.full=null;bkPaint(1);loadBk()}catch(e){toast(e.message,true)}};
  if(F&&F.state==='build')return go();askConfirm('فایل کامل از سرور پاک شود؟ اگر هنوز دانلودش نکرده‌اید، دوباره باید ساخته شود.','پاک کن',go)};
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-bkdl]');if(!a)return;BKW=Date.now()+20*60e3;bkPoll()},true);

/* ---------- جای دیسک: کوچک کردن عکس‌های قبلی (فقط مدیر، روی همین گوشی) ---------- */
const CMPK='m_cmp',CMPMIN=140000,CMPM=1600,CMPQ=.72;
let CMP=null;
/* v124.8: دور قبلی (بدون ساختن نسخه کوچک) حساب نیست؛ v:2 = این دور نسخه کوچک هم می‌سازد */
function cmpSt(){if(!CMP){let o={};try{o=JSON.parse(LS.getItem(CMPK)||'{}')||{}}catch(e){}if((+o.v||0)<2)o={saved:+o.saved||0};CMP={after:o.after||'',done:+o.done||0,saved:+o.saved||0,fin:+o.fin||0,run:0,left:null,wl:null}}return CMP}
function cmpSave(){const C=cmpSt();try{LS.setItem(CMPK,JSON.stringify({v:2,after:C.after,done:C.done,saved:C.saved,fin:C.fin}))}catch(e){}}
function cmpOne(src){return new Promise(res=>{const im=new Image();im.onload=()=>{try{const s=Math.min(1,CMPM/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);const d=c.toDataURL('image/jpeg',CMPQ);c.width=c.height=1;res(d)}catch(e){res(null)}};im.onerror=()=>res(null);im.src=src})}
async function cmpRun(){const C=cmpSt();if(C.run)return;C.run=1;C.fin=0;C.err='';cmpSave();bkPaint(1);
  try{C.wl=navigator.wakeLock?await navigator.wakeLock.request('screen'):null}catch(e){C.wl=null}
  try{for(;;){if(!C.run||cur!=='backups')break;
      const r=await api('/api/imgs/scan?n=24&after='+encodeURIComponent(C.after));C.left=r.left;if(!r.rows.length){C.fin=1;break}
      /* v124.8: هر عکسی که نسخه کوچک روی سرور ندارد (x.t) همین‌جا نسخه کوچک هم می‌گیرد تا گوشی‌های دیگر فهرست‌ها را سریع ببینند */
      let i=0;const W=async()=>{while(C.run&&i<r.rows.length){const x=r.rows[i++];if(/\.t$/.test(x.k)){C.done++;continue}if(x.n>CMPMIN||!x.t){try{const o=await api('/api/img/'+encodeURIComponent(x.k));
            if(o&&typeof o.data==='string'&&o.data.startsWith('data:image/')&&!x.t){try{if(await thFromFull(x.k,o.data,0)){await api('/api/img/'+encodeURIComponent(x.k+'.t'),{data:THM.get(x.k)},'PUT');C.th=(C.th||0)+1}}catch(e){}}
            if(x.n>CMPMIN&&o&&typeof o.data==='string'&&o.data.startsWith('data:image/jpeg')){const d=await cmpOne(o.data);if(d&&d.length<x.n*.85){const w=await api('/api/imgs/compact',{k:x.k,data:d,at:x.at});if(w&&w.ok)C.saved+=w.saved}}}catch(e){}}
          C.done++;cmpPaint()}};
      await Promise.all([W(),W(),W()]);if(!C.run)break;C.after=r.rows[r.rows.length-1].k;cmpSave()}}
  catch(e){C.err=e&&e.status===404?'این ابزار بعد از به‌روز شدن سرور (استقرار روی لیارا) کار می‌کند':e.message||'خطا'}
  try{C.wl&&C.wl.release()}catch(e){}C.wl=null;const was=C.run;C.run=0;cmpSave();
  if(C.fin){toast('کوچک کردن عکس‌ها تمام شد ✓ '+fsz(C.saved)+' جا آزاد شد');loadBk()}else if(C.err&&was)toast('کوچک کردن عکس‌ها نیمه‌کاره ماند: '+C.err,true);bkPaint(1)}
function cmpPaint(){const C=cmpSt(),T=BK&&BK.imgCount||0,p=T?Math.min(100,Math.round(C.done/T*100)):0,b=$('cmpP'),t=$('cmpT');if(b)b.style.width=p+'%';if(t)t.textContent=toFa(fmt(Math.min(C.done,T||C.done)))+' از '+toFa(fmt(T))+' عکس · '+fsz(C.saved)+' کم شد'}
ACT.cmpGo=()=>{const C=cmpSt();if(C.run)return;if(C.fin){C.after='';C.done=0;C.fin=0}cmpRun()};
ACT.cmpStop=()=>{const C=cmpSt();C.run=0;bkPaint(1)};
function bkDiskH(){if(!isAdmin()||!BK||!BK.imgCount)return '';const C=cmpSt(),T=BK.imgCount,est=Math.round(BK.imgBytes*.33),p=T?Math.min(100,Math.round(C.done/T*100)):0,started=C.done>0&&!C.fin;
  const row=C.run?`<div class="bk9bar"><i id="cmpP" style="width:${p}%"></i></div><div class="bk9s" id="cmpT">${toFa(fmt(Math.min(C.done,T)))} از ${toFa(fmt(T))} عکس · ${fsz(C.saved)} کم شد</div>
      <div class="bk9n">تا تمام شدن روی همین صفحه بمانید و صفحه گوشی روشن باشد. اگر بیرون رفتید، دفعه بعد از همان‌جا ادامه می‌دهد.</div><div class="bk9a"><button type="button" class="btn sec sm" data-act="cmpStop">توقف</button></div>`
    :C.fin?`<div class="bk9ok">${ic('check')} همه عکس‌ها بررسی شد · ${fsz(C.saved)} جا آزاد شد</div><div class="bk9a"><button type="button" class="btn sec sm" data-act="cmpGo">دوباره بررسی کن</button></div>`
    :`<div class="bk9s">${started?toFa(fmt(C.done))+' از '+toFa(fmt(T))+' عکس انجام شده · '+fsz(C.saved)+' کم شد':'حدود '+fsz(est)+' جا آزاد می‌شود · چند دقیقه طول می‌کشد'}</div>${C.err?`<div class="bk9s r">${esc(C.err)}</div>`:''}
      <div class="bk9a"><button type="button" class="btn bkgo sm" data-act="cmpGo">${started?'ادامه کوچک کردن':'شروع کوچک کردن'}</button></div>`;
  const old=BK.oldImgBytes||0;
  return `<div class="bk9d"><div class="bk9h">${ic('gal')}<b>کوچک کردن عکس‌های قبلی</b></div>
    <div class="bk9n">عکس‌ها با همان کیفیت خوانا (رسید و کالا) دوباره فشرده می‌شوند؛ عکسی که کوچک‌تر نشود دست نمی‌خورد. جای آزادشده برای عکس‌های تازه دوباره استفاده می‌شود، پس دیسک تا مدت‌ها پر نمی‌شود. هم‌زمان برای هر عکس قدیمی «نسخه کوچک» ساخته می‌شود تا عکس‌ها در فهرست‌ها و سندها روی همه گوشی‌ها سریع باز شوند.</div>${row}
    <div class="bk9l"><span>${ic('check')} عکس‌های تازه از این نسخه خودشان حدود یک‌سوم کوچک‌تر ذخیره می‌شوند.</span>${old?`<span>${ic('clock')} نسخه‌های قبلی عکس‌های عوض‌شده (${fsz(old)}) بعد از ۹۰ روز خودشان پاک می‌شوند.</span>`:''}<span>${ic('info')} اگر باز هم جا کم آمد: در پنل لیارا، دیسک «data» را بزرگ‌تر کنید.</span></div></div>`}
