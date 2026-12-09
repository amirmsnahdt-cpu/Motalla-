/* ============ v126.0 عکس‌هایی که به سرور نرسیده‌اند (صاحب اپ: «علت پیدا نشدن عکسی که آپلود شده رو بررسی کن و درستش کن») ============
   ریشه (در 10، imgPut): کلید عکس تازه فقط بعد از «شکست» ارسال در صف می‌رفت؛ اگر برنامه وسط ارسال عکس بسته یا در پس‌زمینه کشته می‌شد،
   سند (کوچک، در m_pend) بعداً می‌رسید ولی عکس هرگز دوباره فرستاده نمی‌شد و فقط روی همان گوشی می‌ماند → روی گوشی‌های دیگر «عکس پیدا نشد».
   اینجا دو راه نجات برای عکس‌هایی که از قبل جا مانده‌اند:
   ۱) خودبررسی: هر گوشی (یک بار بعد از باز شدن، بعد هر ۶ ساعت) کلید عکس‌های سندها، رسیدها و تسویه‌های ۴۵ روز اخیر را که روی خودش دارد
      از سرور می‌پرسد (/api/imgs/have) و هر کدام که سرور ندارد می‌فرستد.
   ۲) درخواست: گوشی‌ای که عکسی را پیدا نمی‌کند کلیدش را به سرور می‌گوید (/api/imgs/want)؛ سرور با هر همگام‌سازی فهرست را به همه می‌دهد (iw)
      و گوشی‌ای که آن عکس را دارد همان لحظه می‌فرستد. */
const IMGOK=new Set(),IMGH={t:0,run:0,no:new Set(),wq:new Set(),ws:new Set(),wt:0,n:0};
const IMGKR=/^[A-Za-z0-9:_\-.]{1,120}$/;
const imgTm=v=>{const t=Date.parse(v||'');return isNaN(t)?0:t};
function imgRefs(days){const cut=Date.now()-(days||45)*864e5,S=new Set(),add=k=>{if(typeof k==='string'&&IMGKR.test(k)&&!/\.t$/.test(k))S.add(k)},ph=o=>{if(o)xrPh(o).forEach(add)};
  for(const c of custs||[]){if(!c||c.del)continue;if(c.sys==='cfg'){const g=c.gimg||{};for(const k in g)add(g[k]);continue}if(c.sys)continue;add(c.av);(c.idImgs||[]).forEach(add);
    for(const t of c.txs||[]){if(!t||Math.max(imgTm(t.at),imgTm(t.at0))<cut)continue;for(const it of t.items||[])ph(it);for(const x of t.xr||[])ph(x);for(const p of t.pays||[])ph(p);(t.amnI||[]).forEach(add);(t.fvI||[]).forEach(add)}}
  for(const e of entries||[])for(const z of (e&&e.settles)||[])if(!z.date||imgTm(z.date)>=cut)stImgs(z).forEach(add);
  for(const b of batches||[]){if(!b||imgTm(b.date)&&imgTm(b.date)<cut)continue;for(const it of b.items||[])itImgs(b,it).forEach(add)}
  return S}
/* کلید همه عکس‌های همین گوشی (IndexedDB؛ پیش‌نمایش githack ندارد) */
async function imgLKeys(){if(PVW)return null;try{const db=await idb();return await new Promise(res=>{const r=db.transaction('img').objectStore('img').getAllKeys();r.onsuccess=()=>res(new Set((r.result||[]).map(String)));r.onerror=()=>res(null)})}catch(e){return null}}
async function imgSend(k){if(IMGOK.has(k)||IMGUP.has(k))return 0;let v=null;try{v=await imgL.get(k)}catch(e){}if(!v){IMGH.no.add(k);return 0}imgQAdd(k);const r=await imgUp(k,v);if(r>0)IMGH.n++;return r}
function imgHealN(n0){const d=IMGH.n-n0;if(d>0)toast(toFa(d)+' عکس که به سرور نرسیده بود فرستاده شد')}
async function imgHeal(iw){if(!TOKEN)return;const n0=IMGH.n;
  /* ۲) عکس‌هایی که گوشی‌های دیگر پیدا نکرده‌اند */
  if(Array.isArray(iw))for(const k of iw.slice(0,80))if(typeof k==='string'&&IMGKR.test(k)&&!IMGH.no.has(k)){const r=await imgSend(k);if(r<0)break}
  /* ۱) خودبررسی؛ فقط وقتی اطلاعات این گوشی با سرور یکی است (autoOk) */
  if(IMGH.run||PVW||Date.now()<IMGH.t||typeof autoOk==='function'&&!autoOk()){imgHealN(n0);return}IMGH.run=1;IMGH.t=Date.now()+6*36e5;
  try{const L=await imgLKeys();if(!L)return;const R=[...imgRefs()].filter(k=>L.has(k)&&!IMGOK.has(k));
    for(let i=0;i<R.length;i+=300){const P=R.slice(i,i+300),j=await api('/api/imgs/have',{keys:P}),M=new Set((j&&j.miss)||[]);
      for(const k of P)if(!M.has(k))IMGOK.add(k);for(const k of M)if((await imgSend(k))<0)return}}
  catch(e){if(e&&e.status===404)IMGH.t=Date.now()+18*36e5/* سرور هنوز نسخه قبلی است */}
  finally{IMGH.run=0;imgHealN(n0)}}
/* گوشی بیننده: عکسی که سرور ندارد → یک درخواست جمعی (هر کلید یک بار در هر باز شدن برنامه) */
function imgWant(k){if(!TOKEN||!k||IMGH.ws.has(k)||!IMGKR.test(k)||/\.t$/.test(k))return;IMGH.ws.add(k);IMGH.wq.add(k);clearTimeout(IMGH.wt);
  IMGH.wt=setTimeout(()=>{const K=[...IMGH.wq].slice(0,50);IMGH.wq.clear();if(K.length)api('/api/imgs/want',{keys:K}).catch(()=>{})},900)}
/* پیام «عکس پیدا نشد» با دلیل واقعی: روی کدام گوشی مانده */
function imgMissTx(k){let by='',mine=false;
  try{for(const c of custs||[]){if(!c||c.sys)continue;for(const t of c.txs||[]){if(!t)continue;let hit=null;for(const o of [...(t.items||[]),...(t.xr||[]),...(t.pays||[])])if(o&&xrPh(o).includes(k)){hit=o;break}
      if(hit){by=hit.pby||t.by||'';break}}if(by)break}}catch(e){}
  if(by&&ME&&by===ME.name)mine=true;
  if(mine)return 'این عکس روی همین گوشی گرفته شده ولی نه اینجا هست نه روی سرور؛ احتمالاً حافظه برنامه روی این گوشی پاک شده است.';
  return 'این عکس هنوز به سرور نرسیده و روی گوشی'+(by?' «'+by+'» (ثبت‌کننده سند)':'ی که عکس را گرفته')+' مانده است. کافی است برنامه روی همان گوشی باز شود تا خودکار فرستاده شود.'}
