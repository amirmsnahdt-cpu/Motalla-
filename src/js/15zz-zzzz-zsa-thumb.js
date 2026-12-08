/* ============ v124.8 نسخه کوچک هر عکس (صاحب اپ: «لودینگ عکس‌ها خیلی زمان می‌برد») ============
   هر عکس (کلید k) یک نسخه کوچک دارد با کلید «k.t» (۴۰۰ پیکسل، JPEG ۷۲٪، حدود ۲۰ تا ۴۰ کیلوبایت) کنار خودش در حافظه گوشی و روی سرور.
   فهرست‌ها، کاشی‌ها و جدول‌ها فقط همین را می‌خواهند (imgThumb)؛ عکس کامل فقط وقتی باز می‌شود (zvOpen، که تا رسیدن عکس کامل همین را نشان می‌دهد).
   ترتیب پیدا کردن: حافظه همین برنامه (THM) ← نسخه کوچک روی گوشی ← ساختن از عکس کامل روی گوشی ← نسخه کوچک سرور ← دانلود عکس کامل و ساختن.
   هر گوشی که برای عکسی قدیمی نسخه کوچک می‌سازد آن را به سرور هم می‌دهد تا بقیه گوشی‌ها فقط همان را دانلود کنند.
   عکس تازه همان لحظه نسخه کوچک می‌گیرد (imgPut در 10). */
const THM=new Map(),THF=new Map(),THMISS=new Set();
function thMake(src){return new Promise(res=>{const im=new Image();im.onload=()=>{try{const m=400,s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.72))}catch(e){res(null)}};im.onerror=()=>res(null);im.src=src})}
function thKeep(k,t){THM.set(k,t);if(THM.size>300)THM.delete(THM.keys().next().value)}
async function thFromFull(k,v,up){const t=await thMake(v);if(!t)return null;thKeep(k,t);if(!PVW&&imgL){try{await imgL.put(k+'.t',t)}catch(e){}}
  if(up&&TOKEN)api('/api/img/'+encodeURIComponent(k+'.t'),{data:t},'PUT').catch(()=>{});return t}
function imgThumb(k){if(!k)return Promise.resolve(null);if(THM.has(k))return Promise.resolve(THM.get(k));if(THF.has(k))return THF.get(k);
  const p=(async()=>{let t=null;const L=imgL;
    if(L&&!PVW){try{t=await L.get(k+'.t')}catch(e){}if(t){thKeep(k,t);return t}
      let f=null;try{f=await L.get(k)}catch(e){}if(f)return thFromFull(k,f,1)}
    if(TOKEN&&!THMISS.has(k)){try{const j=await api('/api/img/'+encodeURIComponent(k+'.t'));if(j&&j.data){t=j.data;thKeep(k,t);if(L&&!PVW)L.put(k+'.t',t).catch(()=>{});return t}}catch(e){if(e&&e.status===404)THMISS.add(k)}}
    const f=await imgGet(k);if(!f)return null;return thFromFull(k,f,1)})().catch(()=>null).finally(()=>THF.delete(k));
  THF.set(k,p);return p}
