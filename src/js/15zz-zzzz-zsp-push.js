// v133.9 خواسته صاحب اپ، تنظیم اعلان بیرون برنامه برای تک‌تک دستگاه‌های مدیر کل
const pnGroups={doc:['inv','سندها'],account:['user','حساب‌ها'],dep:['swap','واریزی و تسویه'],bank:['bank','بانک و لیست‌ها'],
  stock:['box','کالا و موجودی'],photo:['cam','عکس و رسید'],att:['clock','حضور و غیاب'],chat:['chat','پیام‌های من'],
  user:['shield','کاربران و دسترسی'],other:['list','سایر تغییرات']};
const pnOps={add:['plus','ثبت'],edit:['edit','ویرایش'],del:['trash','حذف']};
let pnState;
// v135.7 خواسته صاحب اپ، اندروید از همان پنل اعلان و همان انتخاب‌های مدیر استفاده می‌کند.
const pnNative=()=>!API_BASE&&typeof window.AndroidBridge?.alertsSet==='function';
function pnAllowAndroid(){
  if(AndroidBridge.alertsAllowed())return true;
  return new Promise(resolve=>{
    const finish=()=>{
      clearTimeout(timer);
      if(window.__pnAllowed===finish)delete window.__pnAllowed;
      resolve(AndroidBridge.alertsAllowed())
    };
    const timer=setTimeout(finish,45000);
    window.__pnAllowed=finish;
    AndroidBridge.alertsAsk()
  })
}
ACT.pnOS=()=>{if(pnNative())AndroidBridge.alertsSettings()};
function pnHelp(){
  if(pnNative())return '';
  if(window.AndroidBridge||/MotallaAndroid/.test(navigator.userAgent))return 'برای تنظیم اعلان از داخل مطلا، ابتدا نسخهٔ جدید برنامه را نصب کن.';
  if(API_BASE||!isSecureContext)return 'اعلان را در نسخهٔ اصلی روی talayemotalla.ir فعال کن.';
  if((/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)&&
    !navigator.standalone&&!matchMedia('(display-mode: standalone)').matches)
    return 'در Safari روی اشتراک‌گذاری و سپس «افزودن به صفحهٔ اصلی» بزن. مطلا را از آیکون آن باز کن و اینجا اعلان را روشن کن. به iOS 16.4 یا جدیدتر نیاز است.';
  if(!navigator.serviceWorker||!window.PushManager||!window.Notification)return 'مرورگر از اعلان خارج برنامه پشتیبانی نمی‌کند. از Chrome در اندروید یا نسخهٔ نصب‌شده روی آیفون استفاده کن.';
  return '';
}
function pnLogout(){
  pnState=null;
  if(pnNative()){AndroidBridge.alertsSet('');return}
  if(!isAdmin()||API_BASE||!navigator.serviceWorker)return;
  navigator.serviceWorker.getRegistration().then(r=>r?.pushManager?.getSubscription()).then(s=>s?.unsubscribe()).catch(()=>{});
}
function pnAway(){
  if(!TOKEN||!isAdmin()||API_BASE||!(pnNative()?AndroidBridge.alertsEnabled():window.PushManager&&window.Notification?.permission==='granted'))return;
  fetch('/api/push',{method:'POST',keepalive:true,headers:{Authorization:'Bearer '+TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify({action:'away'})}).catch(()=>{});
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pnAway()});
window.addEventListener('pagehide',pnAway);

function pnPanel(s){
  const head=`<div class="sh-h"><b>اعلان‌های گوشی</b><button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>`;
  if(s.help||!s.ready)return head+`<div class="pnset"><div class="pnmsg" role="status">${ic('bell')}<span>${esc(s.help||s.error||'در حال بررسی این دستگاه…')}</span></div>
    ${s.help&&window.AndroidBridge&&!s.native?`<button class="pnretry" data-act="getApk">${ic('down')} دریافت نسخهٔ جدید مطلا</button>`:s.busy?'':`<button class="pnretry" data-act="pnOpen">${ic('refresh')} بررسی دوباره</button>`}</div>`;
  const p=s.prefs, denied=s.native?s.denied:Notification.permission==='denied', blocked=!s.native&&denied&&!s.saved;
  const disabled=s.busy?' disabled':'', on=s.on, all=p.groups.length===Object.keys(pnGroups).length;
  const tiles=(opts,set)=>Object.entries(opts).map(([k,[i,t]])=>`<button data-act="pnPick" data-set="${set}" data-k="${k}" aria-pressed="${p[set].includes(k)}"${disabled}>
    ${ic(i)}<span>${t}</span>${set==='groups'?`<i>${ic('check')}</i>`:''}</button>`).join('');
  const sw=(action,k,icon,title,sub,yes)=>`<button class="pnrow" data-act="${action}" data-k="${k}" role="switch" aria-checked="${yes}"${disabled}${blocked&&action==='pnPower'?' disabled':''}>
    <span class="pnico">${ic(icon)}</span><span>${title}${sub?`<small>${sub}</small>`:''}</span><i></i></button>`;
  const hint=s.native?(denied?'مجوز اعلان مطلا در گوشی خاموش است.':s.saved&&!on?'برای فعال‌سازی روی این گوشی، دوباره روشن کن.':''):denied?'مجوز اعلان را در تنظیمات دستگاه یا مرورگر برای مطلا روشن کن.':s.saved&&!on?'اشتراک مرورگر غیرفعال است. دوباره روشن کن.':'';
  return head+`<div class="pnset" aria-busy="${!!s.busy}">
    <div class="pntop">${sw('pnPower','','bell','اعلان روی این دستگاه',on?s.native?'روشن · بررسی دوره‌ای در پس‌زمینه':'روشن · وقتی از مطلا خارج می‌شوی':'خاموش · برای دریافت، روشن کن',on)}
      ${on?`<button class="pntest" data-act="pnTest"${disabled}>${ic('send')} ارسال آزمایشی</button>`:''}
      ${s.saved&&!on?`<button class="pntest" data-act="pnStop"${disabled}>${ic('trash')} لغو اشتراک قبلی</button>`:''}
    </div>
    <div role="status" class="pnnotice${s.error||hint?' warn':''}">${esc(s.error||(s.busy==='ذخیره…'?'':s.busy)||s.note||hint||'')}</div>
    ${s.native?`<div class="pnmsg">${ic('clock')}<span>اندروید تقریباً هر ۱۵ دقیقه فعالیت‌ها را بررسی می‌کند. در حالت ذخیرهٔ باتری ممکن است بیشتر طول بکشد.</span></div>`:''}
    ${s.native&&denied?`<button class="pnretry" data-act="pnOS">${ic('bell')} مجوز اعلان مطلا</button>`:''}
    ${denied?`<button class="pnretry" data-act="pnOpen"${disabled}>${ic('refresh')} بررسی مجوز</button>`:''}
    <div class="pntitle">نوع تغییر</div><div class="pnops">${tiles(pnOps,'ops')}</div>
    <div class="pntitle">بخش‌ها<button data-act="pnPick" data-k="all" aria-pressed="${all}"${all?' disabled':disabled}>${ic(all?'check':'plus')} همهٔ بخش‌ها</button></div>
    <div class="pngroups">${tiles(pnGroups,'groups')}</div>
    <div class="pnextra">${sw('pnPick','own','user','تغییرات خودم','',p.own)}
      ${sw('pnPick','by','eye','نمایش نام ثبت‌کننده','روی صفحهٔ قفل هم دیده می‌شود',p.by)}</div>
  </div>`;
}
function pnDraw(s){
  if(pnState!==s||!document.querySelector('#sheet .pnset'))return;
  const focus=document.activeElement;
  if(focus?.closest('.pnset'))s.focus=focus.dataset;
  sheetKeep(pnPanel(s));
  if(!s.busy&&s.focus){
    const {act,k}=s.focus;
    Array.from(document.querySelectorAll('#sheet .pnset button')).find(e=>e.dataset.act===act&&e.dataset.k===k)?.focus({preventScroll:true});
    s.focus=null;
  }
}
async function pnRun(s,label,fn){
  if(!s||s.busy||!isAdmin())return;
  s.busy=label;s.note=s.error='';pnDraw(s);
  try{await fn()}
  catch(e){
    if(e.status===410||e.status===409){s.on=s.saved=false}
    s.error=e.name==='NotAllowedError'?'دستگاه اجازهٔ اعلان نداد. مجوز اعلان را بررسی کن.':
      e instanceof DOMException?'فعال‌سازی انجام نشد. اینترنت و مجوز اعلان را بررسی کن.':e.message;
  }finally{s.busy='';pnDraw(s)}
}
ACT.pnOpen=async()=>{
  if(!isAdmin())return;
  const s=pnState={native:pnNative(),help:pnHelp(),prefs:{groups:Object.keys(pnGroups),ops:Object.keys(pnOps),own:true,by:false}};
  sheet(pnPanel(s));
  if(s.help)return;
  await pnRun(s,'در حال بررسی…',async()=>{
    if(s.native){
      const r=await api('/api/push');
      if(r.prefs)s.prefs=r.prefs;
      s.saved=!!(r.native&&r.prefs);
      s.denied=s.saved&&!AndroidBridge.alertsAllowed();
      s.on=s.saved&&!s.denied&&AndroidBridge.alertsEnabled();
      s.ready=true;return
    }
    const [r,reg]=await Promise.all([api('/api/push'),navigator.serviceWorker.getRegistration()]);
    if(!reg?.active||!reg.pushManager)throw Error('سرویس اعلان هنوز آماده نیست. چند لحظه بعد دوباره امتحان کن.');
    const sub=await reg.pushManager.getSubscription();
    s.reg=reg;s.key=Uint8Array.from(atob(r.publicKey.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
    if(r.prefs)s.prefs=r.prefs;
    s.saved=!!r.prefs;
    s.on=!!(s.saved&&sub&&sub.toJSON().keys?.p256dh===r.device&&Notification.permission==='granted');
    s.ready=true;
  });
};
ACT.pnPick=({set,k})=>{
  const s=pnState;
  if(!s?.ready)return;
  const p={...s.prefs};
  if(k==='all'){p.groups=Object.keys(pnGroups)}
  else if(k==='own'||k==='by')p[k]=!p[k];
  else if(set==='ops'||set==='groups'){
    p[set]=p[set].includes(k)?p[set].filter(x=>x!==k):[...p[set],k];
    if(!p[set].length){s.error=set==='groups'?'یک بخش باید انتخاب بماند.':'یک نوع تغییر باید انتخاب بماند.';pnDraw(s);return}
  }
  return pnRun(s,'ذخیره…',async()=>{
    s.prefs=s.on?(await api('/api/push',{action:'save',prefs:p})).prefs:p;
  });
};
ACT.pnStop=()=>{
  const s=pnState;
  return pnRun(s,'خاموش کردن…',async()=>{
    await api('/api/push',{action:'off'});
    s.saved=s.on=false;
    if(s.native){AndroidBridge.alertsSet('');return}
    try{const sub=await s.reg.pushManager.getSubscription();await sub?.unsubscribe()}catch{}
  });
};
ACT.pnPower=()=>{
  const s=pnState;
  if(s?.on)return ACT.pnStop();
  return pnRun(s,'در حال فعال‌سازی…',async()=>{
    if(s.native){
      s.denied=!await pnAllowAndroid();
      if(s.denied)throw Error('برای فعال‌سازی، مجوز اعلان مطلا را روشن کن.');
      if(s!==pnState||!isAdmin())return;
      const r=await api('/api/push',{action:'native',prefs:s.prefs});
      if(!isAdmin()||!TOKEN)return;
      s.prefs=r.prefs;s.saved=true;
      if(!AndroidBridge.alertsSet(r.deviceKey)){
        await api('/api/push',{action:'off'});s.saved=false;
        throw Error('بررسی اعلان در پس‌زمینه فعال نشد. دوباره امتحان کن.')
      }
      s.on=true;return
    }
    if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')throw Error('برای فعال‌سازی، دسترسی اعلان را به مطلا بده.');
    let sub=await s.reg.pushManager.getSubscription();
    const key=sub?.options?.applicationServerKey;
    if(key&&String(new Uint8Array(key))!==String(s.key)){await sub.unsubscribe();sub=null}
    if(!sub)sub=await s.reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:s.key});
    if(s!==pnState||!isAdmin())return;
    const r=await api('/api/push',{action:'on',prefs:s.prefs,sub:sub.toJSON()});
    s.prefs=r.prefs;s.saved=s.on=true;
  });
};
ACT.pnTest=()=>{
  const s=pnState;
  return pnRun(s,'در حال ارسال…',async()=>{
    const r=await api('/api/push',{action:'test'});
    if(s.native&&(!r.native||!AndroidBridge.alertsTest())){
      s.denied=!AndroidBridge.alertsAllowed();s.on=false;
      throw Error('اعلان نمایش داده نشد. مجوز را بررسی کن و دوباره روشن کن.')
    }
    s.note='ارسال شد. اعلان‌های گوشی را بررسی کن.';
  });
};
