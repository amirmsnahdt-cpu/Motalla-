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
  // v135.4 خواسته صاحب اپ، کارت، نام پرسنل و فهرست همگی یک منبع دارند
  for(const deals of [false,true]){
    const source=deals?hsViewRows(all,'bill'):all;
    for(const x of hsFilt(source,false,true,true)){
      const tags=hsMeta(x).tags,u=x.user||'—';
      if(hsDealKind(HS.kind)===deals&&tags[HS.kind])U.set(u,(U.get(u)||0)+1);
      if(!HS.us.length||HS.us.includes(u))for(const [k] of hsKinds)if(hsDealKind(k)===deals&&tags[k])C[k]=(C[k]||0)+1
    }
  }
  for(const u of HS.us)if(!U.has(u))U.set(u,0);
  const people=[...U].sort((a,b)=>Number(HS.us.includes(b[0]))-Number(HS.us.includes(a[0]))||b[1]-a[1]);
  return `<div class="hfmenu"><div class="hfhead"><b>فعالیت‌ها</b><button data-act="hsRange">${ic('cal')}${esc(hsPer())}${ic('chev')}</button></div>
    <div class="hfgrid">${hsKinds.map(([k,t,i])=>`<button data-act="hsKind" data-v="${k}" aria-pressed="${HS.kind===k}"><span>${ic(i)}${fmt(C[k]||0)}</span>${t}</button>`).join('')}</div>
    ${people.length&&HS.kind!=='all'?`<div class="rqpeople"><b>به تفکیک پرسنل</b><small>برای دیدن جزئیات، نام را بزنید</small></div>`:''}
    <div ${people.length?'':'hidden'} class="hfusers${HS.kind==='all'?'':' rqnames'}"  aria-label="پرسنل"><button data-act="hsWho" aria-pressed="${!HS.us.length}">${ic('user')}همه افراد</button>${people.map(([u,n])=>`<button data-act="hsWho" data-v="${esc(u)}" aria-pressed="${HS.us.includes(u)}">${esc(u)} <b>${fmt(n)}</b></button>`).join('')}</div></div>`
}
// v136.3 خواسته صاحب اپ، فقط در خرید امکان انتخاب تاریخ واریز وجود دارد.
ACT.hsKind=d=>{
  // v136.5 خواسته صاحب اپ، انتخاب دوبارهٔ زبانه بدون بازسازی، حفظ روز واریز تا تغییر بازهٔ خرید
  const inside=HS.kind==='buy'||HS.kind==='buyPay';
  if(inside&&HS.kind===d.v)return;
  if(d.v==='buyPay'){
    if(!hsPayCan())return;
    if(HS.payRange!==hsKey())HS.payDay=HS.f&&HS.f===HS.t?HS.f:todayISO();
    HS.payRange=hsKey()
  }
  if(!inside&&d.v==='buy')delete HS.payRange;
  HS.kind=d.v;HS.lim=40;render()
};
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
  const x=hsViewRows(hsRange()).find(v=>String(v.id)===String(d.ev)),f=x?.bill?.film;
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

/* v129.6 خواسته صاحب اپ: بازپخش تغییرات سند در همان نشست؛ فقط عملیات و مقادیر ردیف، بدون دادهٔ فرم‌ها و تصویر صفحه */ const hfDrafts=new WeakMap();
function hfObserve(s,mode,commit){
  try{
    if(!s||!ME||(!commit&&cur!=='sell'))return;
    const snap={cu:s.cuId,tax:!!s.tax,photos:hsPics(s).length};
    for(const k of ['items','xr','pays'])snap[k]=(s[k]||[]).map(r=>{
      const op=k==='items'?'sell':k==='xr'?dkOfX(r):pAmt(r)<0?'out':'in';
      const name=k==='items'?r.k:k==='xr'?r.cat||XA[r.a]?.t:PM[r.m]?.t||r.m;
      return JSON.stringify([op,String(name||'').slice(0,32),+r.w||0,+r.ay||0,Math.abs(+r.amT||+r.am||+r.amount||0),+r.pp||0,!!r.okAt])
    });
    let tr=hfDrafts.get(s);
    if(!tr||tr.uid!==ME.id){tr={uid:ME.id,last:snap,steps:[]};hfDrafts.set(s,tr)}
    const prev=tr.last,add=(op,lab,sub='')=>{
      tr.steps.push([op,lab,sub,Date.now()]);
      if(tr.steps.length>32){tr.steps.shift();tr.cut=true}
    };
    if(mode&&DK.some(d=>d[0]===mode))add(mode,'انتخاب عملیات');
    if(prev.cu!==snap.cu)add('user',snap.cu?'انتخاب مشتری':'برداشتن مشتری');
    if(prev.tax!==snap.tax)add('inv',snap.tax?'فعال کردن مالیات':'خاموش کردن مالیات');
    for(const k of ['items','xr','pays']){
      const a=prev[k],b=snap[k];let i=0,m=a.length,n=b.length;
      while(i<m&&i<n&&a[i]===b[i])i++;
      while(m>i&&n>i&&a[m-1]===b[n-1]){m--;n--}
      for(;i<Math.max(m,n);i++){
        const [op,name,w,ay,amt,pp,ok]=JSON.parse(i<n?b[i]:a[i]);
        const label=i>=n?'حذف ردیف':i>=m?'افزودن ردیف':ok&&!JSON.parse(a[i])[6]?'تأیید واریز':'ویرایش ردیف';
        add(op,label+' '+fmt(i+1),[name,w?wFmt(w)+' گرم':'',ay?'عیار '+fmt(ay):'',amt?fmt(amt)+' تومان':'',pp?'سود '+toFa(pp)+'٪':''].filter(Boolean).join(' · '))
      }
    }
    const dp=snap.photos-prev.photos;
    if(dp)add('cam',dp>0?'افزودن عکس':'حذف عکس',fmt(Math.abs(dp))+' عکس');
    tr.last=snap;
    if(commit){
      hfDrafts.delete(s);
      if(tr.steps.length)return {steps:tr.steps,cut:!!tr.cut}
    }
  }catch(e){if(s)hfDrafts.delete(s)}
}
function hfFrames(x){
  const r=x.bill?.trace,m=hsMeta(x),live=Array.isArray(r?.steps)&&r.steps.length>0;
  const rows=live?r.steps.slice(-32).filter(Array.isArray):m.L.slice(0,32).map(z=>['inv',z[4],[z[5],z[6]].filter(Boolean).join(' ← ')]);
  if(live)rows.push(['check',x.bill.edit?'ذخیرهٔ تغییرات':'ثبت سند','سند '+toFa(x.bill.no),Date.parse(x.ts)]);
  return {rows,live,cut:live?r.cut:m.L.length>32}
}
ACT.hfSim=d=>{
  if(!can('hist'))return;
  const x=hsViewRows(hsRange()).find(z=>String(z.id)===String(d.ev));if(!x)return;
  const {rows,live,cut}=hfFrames(x);if(!rows.length)return;
  const title=live?'شبیه‌سازی سند':'مرور تغییرات';
  sheet(`<div class="sh-h"><div><b>${title}</b><small class="shsub">${live?'گام‌های این نشست · پخش فشرده':'فقط تغییرات ثبت‌شده · ترتیب اجرا مشخص نیست'}${cut?' · فهرست کوتاه شده':''}</small></div><button class="x" data-act="close">×</button></div>
  <div id="hfplayer"><div class="hfscreen"><header>${ic('inv')}<b>${esc(hsTitle(x,hsMeta(x)))}</b>${esc(x.user)}</header>
  <div class="simOps">${DK.map(([k,t,i])=>`<span data-op="${k}"><i>${ic(i)}</i>${t}</span>`).join('')}</div>
  <div id="simRows"></div></div>
  <div class="hfcontrols"><button data-act="hfToggle"></button><input id="simSeek" type="range" dir="ltr" min="0" max="${rows.length-1}" value="0" aria-label="مرحله"><b id="simCount"></b></div>
  <button class="hffull" data-act="tlOpen" data-ev="${esc(x.id)}">${ic('list')} جزئیات فعالیت ${ic('chev')}</button></div>`);
  const root=$('hfplayer'),bar=$('simSeek'),btn=root.querySelector('button');
  let pos=0,playing=!RM()&&rows.length>1,timer;
  function paint(){
    clearTimeout(timer);
    if(!root.isConnected||$('ov').classList.contains('hide'))return;
    const op=rows[pos][0];
    root.querySelectorAll('[data-op]').forEach(el=>el.classList.toggle('on',el.dataset.op===op));
    $('simRows').innerHTML=rows.slice(Math.max(0,pos-2),pos+1).reverse().map(([k,l,v,at],idx)=>{
      const item=DK.find(o=>o[0]===k),i=item?.[2]||(['cam','check','user'].includes(k)?k:'inv');
      const facts=live&&item&&v&&!idx?String(v).split(' · '):[];
      const fields=facts.length?`<div class="simFields">${facts.map(t=>`<strong>${esc(t)}</strong>`).join('')}</div>`:'';
      return `<div>${ic(i)}<span><b>${esc([item?.[1],l].filter(Boolean).join(' · '))}</b>${fields||`<small>${esc(String(v||''))}</small>`}</span><time>${Number.isFinite(at)?hm(at):''}</time></div>`
    }).join('');
    bar.value=pos;$('simCount').textContent=fmt(pos+1)+' از '+fmt(rows.length);
    if(pos===rows.length-1)playing=false;
    btn.textContent=playing?'مکث':pos===rows.length-1?'تکرار':'پخش';
    if(playing)timer=setTimeout(()=>{pos++;paint()},Math.max(700,Math.min(1800,8000/rows.length)))
  }
  bar.oninput=()=>{playing=false;pos=+bar.value;paint()};
  root.toggle=()=>{if(pos===rows.length-1)pos=0;playing=!playing;paint()};paint()
};
ACT.hfToggle=()=>$('hfplayer')?.toggle();
