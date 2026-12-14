/* v129.1 خواسته صاحب اپ: فاکتورهای روز به تفکیک فرد و مرور چندثانیه‌ای از خود رخداد، بدون ضبط گوشی یا ذخیره عکس در تاریخچه. */ const hsKinds=[['all','همه','list'],['bill','فاکتورها','inv'],['photo','عکس‌ها','cam'],['buy','خرید','skBar'],['sell','فروش','tag'],['doc','سند جدید','edit']];
function hsPics(t){
  if(!t)return [];
  return [...new Set([t,...(t.items||[]),...(t.xr||[]),...(t.pays||[])].flatMap(x=>xrPh(x)).concat(amnPhK(t),fvPhK(t)).filter(Boolean))]
}
function hsPicDiff(a,b){
  const A=new Set(hsPics(a)),B=new Set(hsPics(b));
  const add=[...B].filter(k=>!A.has(k)).length,del=[...A].filter(k=>!B.has(k)).length;
  return {add,del}
}
function hsBill(t,old){
  const xr=t.xr||[],buy=t.dk==='buy'||xr.some(x=>x.t==='buy'),sell=t.dk==='sell'||!!t.items?.length||xr.some(x=>x.t==='sell');
  return {buy,sell,no:t.no,edit:!!old,...hsPicDiff(old,t)}
}
function hsFlags(x,m){
  const b=x.bill,created=b?!b.edit:m.ev==='n'&&!/بازگردانی|ویرایش|حذف/.test(x.summary||'');
  const doc=created&&!m.au&&(!!b||m.k==='doc'||m.L.some(z=>z[1]==='doc'&&z[0]==='n'&&z[4]!=='ردیف'));
  const label=[x.summary,...m.L.filter(z=>z[1]==='doc').map(z=>z[4])].join(' ');
  const buy=doc&&(b?b.buy:/(?:سند|فاکتور) خرید/.test(label)),sell=doc&&(b?b.sell:/(?:سند|فاکتور) فروش/.test(label));
  const photo=!!(b?.add||b?.del||m.L.some(z=>/عکس|تصویر|رسید/.test(z[4])&&/عکس|تصویر/.test(z.slice(4,7).join(' ')))||/^(افزودن|ثبت|حذف|تغییر|بارگذاری) (عکس|تصویر)/.test(x.summary||''));
  const bill=!!(buy||sell||doc&&/فاکتور/.test(label));
  return {all:true,bill,buy,sell,doc:doc&&!bill,photo}
}
function hsChooser(all){
  const C={},U=new Map();
  for(const x of hsFilt(all,false,true,true)){
    const tags=hsMeta(x).tags,u=x.user||'—';
    if(tags[HS.kind])U.set(u,(U.get(u)||0)+1);
    if(!HS.us.length||HS.us.includes(u))for(const [k] of hsKinds)if(tags[k])C[k]=(C[k]||0)+1
  }
  for(const u of HS.us)if(!U.has(u))U.set(u,0);
  const people=[...U].sort((a,b)=>Number(HS.us.includes(b[0]))-Number(HS.us.includes(a[0]))||b[1]-a[1]);
  return `<div class="hfmenu"><div class="hfhead"><b>فعالیت‌ها</b><button data-act="hsRange">${ic('cal')}${esc(hsPer())}${ic('chev')}</button></div>
    <div class="hfgrid">${hsKinds.map(([k,t,i])=>`<button data-act="hsKind" data-v="${k}" aria-pressed="${HS.kind===k}"><span>${ic(i)}${fmt(C[k]||0)}</span>${t}</button>`).join('')}</div>
    ${people.length&&HS.kind!=='all'?`<div class="rqpeople"><b>به تفکیک پرسنل</b><small>برای دیدن جزئیات، نام را بزنید</small></div>`:''}
    <div ${people.length?'':'hidden'} class="hfusers${HS.kind==='all'?'':' rqnames'}"  aria-label="پرسنل"><button data-act="hsWho" aria-pressed="${!HS.us.length}">${ic('user')}همه افراد</button>${people.map(([u,n])=>`<button data-act="hsWho" data-v="${esc(u)}" aria-pressed="${HS.us.includes(u)}">${esc(u)} <b>${fmt(n)}</b></button>`).join('')}</div></div>`
}
ACT.hsKind=d=>{HS.kind=d.v;HS.lim=40;render()};
ACT.hsWho=d=>{HS.us=d.v&&!(HS.us.length===1&&HS.us[0]===d.v)?[d.v]:[];HS.lim=40;render()};
const hsTitle=(x,m)=>hsWhat(x,m,HSEV[m.ev][0])||'فعالیت';
function hsFocus(x,m){
  const z=m.L.find(v=>/عکس|رسید/.test(v[4])&&HS.kind==='photo')||m.L.find(v=>v[4]==='ردیف')||m.L[0];
  return z?[z[4],z[6]||z[5]].filter(Boolean).join(' · '):m.D.map(p=>p.join(' ')).join(' · ')
}
/* v129.5 خواسته صاحب اپ: ضبط اختیاری تب همین سند، یا پیوست ضبط گوشی. هیچ فایلی در همگام‌سازی عمومی قرار نمی‌گیرد. */ const dcClips=new WeakMap(),dcMark=globalThis.crypto?.randomUUID?.();
let dcLive=null;
const dcSupported=!!(dcMark&&window.MediaRecorder&&navigator.mediaDevices?.getDisplayMedia&&navigator.mediaDevices?.setCaptureHandleConfig);
IC.dcVideo='<rect x="3" y="6" width="12" height="12" rx="3"/><path d="M15 10l6-3v10l-6-3"/>';
function dcBar(){
  const clip=dcClips.get(sv),live=dcLive&&dcLive.doc===sv;
  return `<button type="button" class="dcbar${live?' live':''}" data-act="${live?'dcStop':'dcOpen'}">${ic('dcVideo')}${live?'در حال ضبط · توقف':clip?'فیلم پیوست شد · بازبینی':'فیلم فعالیت سند'}${ic(live?'x':'chev')}</button>`
}
function dcPaint(){const el=$('dcBox');if(el&&sv)el.innerHTML=dcBar()}
function dcPreview(blob){
  const v=$('dcPlayer');if(!v)return;
  const url=URL.createObjectURL(blob);v.src=url;
  const end=()=>{if(v.isConnected&&!$('ov')?.classList.contains('hide'))return;v.pause();v.removeAttribute('src');URL.revokeObjectURL(url);observer.disconnect()};
  const observer=new MutationObserver(end);observer.observe($('ov'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  v.onerror=()=>{if(v.isConnected)toast('پخش این قالب روی گوشی ممکن نیست',true)}
}
ACT.dcOpen=()=>{
  const doc=sv,clip=dcClips.get(doc);if(!doc||!ME)return;
  sheet(`<div class="sh-h"><b>فیلم فعالیت سند</b><button class="x" data-act="close">×</button></div><div class="dcbody"><p>با ثبت دستی یا خودکار سند، فیلم برای شما و مدیر کل در تاریخچه تا ۷ روز قابل پخش است. فقط صفحهٔ همین سند را بدون اطلاعات شخصی اضافه ضبط کنید.</p>
    ${clip?'<video id="dcPlayer" controls playsinline></video><button data-act="dcRemove">حذف پیوست</button>':`${dcSupported?`<button data-act="dcStart">${ic('dcVideo')} ضبط همین تب · حداکثر ۱۲ ثانیه، بدون صدا</button>`:''}
    <p>روی گوشی از «ضبط صفحه» استفاده کنید. فیلم کوتاه را پیش از ثبت، اینجا انتخاب کنید. صدای فایل انتخابی هم ارسال می‌شود.</p>
    <label>${ic('plus')} انتخاب فیلم گوشی · تا ۸ مگابایت<input id="dcFile" type="file" accept="video/mp4,video/webm,video/quicktime" hidden></label>`}</div>`);
  if(clip){dcPreview(clip.blob);return}
  $('dcFile').onchange=e=>{
    const f=e.target.files[0];if(!f||sv!==doc)return;
    if(!['video/mp4','video/webm','video/quicktime'].includes(f.type)||f.size>8388608||!f.size)return toast('فیلم MP4، MOV یا WebM تا ۸ مگابایت انتخاب کنید',true);
    dcClips.set(doc,{blob:f,uid:ME.id,source:'file'});dcPaint();ACT.dcOpen()
  }
};
ACT.dcRemove=()=>{dcClips.delete(sv);closeSheet();dcPaint()};
function dcFinish(a,discard=false){
  if(!a)return;
  if(discard)a.discard=true;
  clearInterval(a.timer);if(a.rec.state!=='inactive')a.rec.stop();
  a.track.stop()
}
ACT.dcStop=()=>dcFinish(dcLive);
document.addEventListener('visibilitychange',()=>{if(document.hidden)dcFinish(dcLive)});
window.addEventListener('pagehide',()=>dcFinish(dcLive,true));
ACT.dcStart=async()=>{
  if(dcLive||!sv||!dcSupported||cur!=='sell')return;
  const doc=sv,uid=ME.id,md=navigator.mediaDevices;let stream;
  try{
    md.setCaptureHandleConfig({handle:dcMark,permittedOrigins:[location.origin]});
    stream=await md.getDisplayMedia({video:{displaySurface:'browser',frameRate:12},audio:false,preferCurrentTab:true,selfBrowserSurface:'include',surfaceSwitching:'exclude'});
    const track=stream.getVideoTracks()[0];
    if(track.getCaptureHandle?.()?.handle!==dcMark||sv!==doc||cur!=='sell'||ME?.id!==uid||dcLive)throw Error();
    const rec=new MediaRecorder(stream,{videoBitsPerSecond:900000}),parts=[],a={doc,track,rec,uid,start:Date.now()};
    a.done=new Promise(resolve=>{
      rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
      rec.onerror=()=>dcFinish(a,true);
      rec.onstop=()=>{
        clearInterval(a.timer);track.stop();if(dcLive===a)dcLive=null;
        const blob=new Blob(parts,{type:rec.mimeType.split(';')[0]});
        const ok=!a.discard&&uid===ME?.id&&blob.size>0&&blob.size<=8388608;
        const clip=ok?{blob,uid,source:'tab'}:null;
        if(ok&&!a.committed)dcClips.set(doc,clip);
        if(!ok&&!a.discard)toast('ضبط فیلم کامل نشد',true);
        resolve(clip);dcPaint()
      }
    });
    track.onended=()=>dcFinish(a);track.oncapturehandlechange=()=>dcFinish(a,true);
    closeSheet();rec.start();dcLive=a;dcPaint();
    a.timer=setInterval(()=>{if(sv!==doc||cur!=='sell'||ME?.id!==uid||document.hidden||Date.now()-a.start>=12000)dcFinish(a)},150)
  }catch(e){stream?.getTracks().forEach(t=>t.stop());toast('ضبط شروع نشد. فقط تب همین سند را انتخاب کنید.',true)}
};
function dcCommit(doc){
  const a=dcLive?.doc===doc?dcLive:null,clip=dcClips.get(doc);
  if(!ME||(!clip&&!a)||(a||clip).uid!==ME.id||!TOKEN)return;
  const key=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),token=TOKEN;
  dcClips.delete(doc);
  if(a){a.committed=true;dcFinish(a)}
  Promise.resolve(a?a.done:clip).then(async v=>{
    if(!v||TOKEN!==token)throw Error();
    const r=await fetch(API_BASE+'/api/doc-film/'+key,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':v.blob.type},body:v.blob});
    if(!r.ok)throw Error()
  }).catch(()=>toast('فیلم ارسال نشد؛ وضعیت ثبت سند را جداگانه بررسی کنید',true));
  return {key,uid:ME.id,source:a?'tab':clip.source}
}
ACT.hsPlay=async d=>{
  const x=hsRange().find(v=>String(v.id)===String(d.ev)),f=x?.bill?.film;
  if(!f||!can('hist')||!/^([a-f0-9]{32})$/.test(f.key))return;
  sheet(`<div class="sh-h"><div><b>فیلم سند ${esc(toFa(x.bill.no))}</b><small class="shsub">${esc(x.user)} · ${hm(x.ts)} · ${f.source==='tab'?'ضبط تب':'پیوست کاربر'}</small></div><button class="x" data-act="close">×</button></div><div class="dcbody"><p id="dcMsg">در حال دریافت فیلم…</p><video controls playsinline id="dcPlayer"></video></div>`);
  const msg=$('dcMsg');
  try{
    const r=await fetch(API_BASE+'/api/doc-film/'+f.key,{headers:{Authorization:'Bearer '+TOKEN},cache:'no-store'});
    if(!r.ok)throw Error();
    const blob=await r.blob();if(msg!==$('dcMsg'))return;msg.remove();dcPreview(blob)
  }catch(e){msg.textContent='فیلم در دسترس نیست یا زمان نگهداری آن تمام شده است.'}
};
function hsPhotoLog(out,a,b,k,nm,ref,l){
  const {add,del}=hsPicDiff(a,b);if(!add&&!del)return;
  hsP(out,a?'e':'n',k,nm,ref,k==='doc'?'عکس سند':'عکس رسید','',[add?fmt(add)+' عکس اضافه شد':'',del?fmt(del)+' عکس حذف شد':''].filter(Boolean).join(' · '),l)
}
