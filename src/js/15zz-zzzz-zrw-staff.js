/* ---- v122.3 ساعت کاری برنامه + حضور و غیاب (سرور: server/staff.js) ----
   صاحب اپ: «از ساعتی که انتخاب می‌کنم (مثلاً ۱۰ شب تا ۹ صبح فردا) کاربرها را قفل کند و اجازه ورود ندهد؛ این تنظیمات را در اپ می‌خواهم»؛
   «ساعت ورود و خروج بچه‌ها: با رسیدن به لوکیشن مغازه بتوانند تیک حضورشان را بزنند و سیستم تاریخ و ساعت ورود و خروج را ثبت کند».
   ساعت کاری: تصمیم با سرور است (ساعت سرور، نه گوشی)؛ پاسخ 423 (api در 10) → صفحه قفل whLock؛ گوشی هم لحظه بسته شدن را از
   تنظیم ذخیره‌شده می‌داند (whPlan) تا بی‌اینترنت هم قفل شود. مدیر هیچ‌وقت قفل نمی‌شود؛ «همیشه آزاد» و «باز تا صبح» برای هر کاربر.
   حضور و غیاب: موقعیت از مکان‌یاب گوشی، فاصله تا مغازه و ساعت ثبت را سرور حساب می‌کند. */
Object.assign(IC,{pinL:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  send:'<path d="M4.5 11.8 19.5 4.6c.6-.3 1.2.3.9.9l-7.2 15c-.3.6-1.1.5-1.3-.1l-1.6-5.6-5.6-1.6c-.6-.2-.7-1-.1-1.3z"/><path d="m10.3 13.7 4-4"/>',
  mega:'<path d="M4 10.2v3.6c0 .6.4 1 1 1h2.2l6.8 4V5.2l-6.8 4H5c-.6 0-1 .4-1 1z"/><path d="M17.2 9a4.2 4.2 0 0 1 0 6"/><path d="M19.6 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  reply:'<path d="M10 7 5 12l5 5"/><path d="M5 12h9a5 5 0 0 1 5 5v1"/>',clip2:'<path d="M20.5 11.5 12 20a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2L9.4 17.4a1.8 1.8 0 0 1-2.6-2.6L14.5 7"/>',
  door:'<path d="M14 4h4.5c.8 0 1.5.7 1.5 1.5v13c0 .8-.7 1.5-1.5 1.5H14"/><path d="M10 16l4-4-4-4"/><path d="M14 12H4"/>',
  dbl:'<path d="m2.5 12.5 3.5 3.5 7-8"/><path d="m11 15.5 1 1 8-9"/>'});
const WHTZ=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tehran',hour:'2-digit',minute:'2-digit',weekday:'short',hour12:false}),WHWD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function whTeh(ms){const o={};for(const x of WHTZ.formatToParts(new Date(ms)))o[x.type]=x.value;return {m:(+o.hour%24)*60+(+o.minute),wd:WHWD.indexOf(o.weekday)}}
const whM=s=>{const m=/^(\d{1,2}):(\d{2})$/.exec(String(s||''));return m?+m[1]*60+ +m[2]:null},whT=s=>toFa(String(s||'').padStart(5,'0'));
/* همان قاعده سرور (closedAt): بسته از f تا t؛ اگر f بعد از t است یعنی از شب تا صبح روز بعد؛ d = شب‌هایی که بسته شدن از آن شروع می‌شود */
/* v123.3: چند بازه بسته (h.mine = بازه‌هایی که سرور برای همین کاربر فرستاده؛ داده قدیمی = یک بازه f/t/d). اگر چند بازه با هم بسته‌اند، دیرترین باز شدن */
function whShut(h,ms){if(!h||!h.on)return null;const W=h.mine||h.w||[{f:h.f,t:h.t,d:h.d}],T=whTeh(ms);let best=null;
  for(const w of W){const f=whM(w.f),t=whM(w.t);if(f==null||t==null||f===t)continue;const D=w.d||[0,1,2,3,4,5,6],on=x=>D.includes(((x%7)+7)%7);
    if(!(f>t?((T.m>=f&&on(T.wd))||(T.m<t&&on(T.wd-1))):(T.m>=f&&T.m<t&&on(T.wd))))continue;const left=((t-T.m+1440)%1440)||1440,u=ms-(ms%60000)+left*60000;
    if(!best||u>best.x)best={x:u,o:{from:w.f,to:w.t,until:new Date(u).toISOString()}}}
  return best?best.o:null}
const WH={off:null,h:null,ex:true,dt:0,tm:0,ck:0,set:null};
try{const c=JSON.parse(LS.getItem('m_wh')||'null');if(c){WH.h=c.h;WH.ex=!!c.ex;WH.dt=+c.dt||0}}catch(e){}
const whNow=()=>Date.now()+WH.dt;
// v133.4 خواسته صاحب اپ، پاسخ دیررس بررسی قفل نباید روی نشست یا تنظیم تازه‌تر بنشیند.
let whRequest=0,whApplied=0;
async function whPull(){if(!TOKEN)return null;const token=TOKEN,req=++whRequest;
  try{const j=await api('/api/hours');if(token!==TOKEN)return null;if(req<whApplied)return {...j,off:WH.off};whApplied=req;WH.dt=Date.parse(j.t)-Date.now();WH.h=j.h;WH.ex=!!j.ex;try{LS.setItem('m_wh',JSON.stringify({h:j.h,ex:j.ex,dt:WH.dt}))}catch(e){}
  if(j.off)whLock(j.off);else if(WH.off)whOpen();whPlan();return j}catch(e){return null}}
/* لحظه بسته شدن بعدی را از تنظیم ذخیره‌شده پیدا کن و همان موقع (حتی بی‌اینترنت) قفل کن */
function whPlan(){clearTimeout(WH.tm);if(WH.off||!WH.h||!WH.h.on||WH.ex)return;let ms=whNow();ms=ms-(ms%60000)+60000;
  for(let i=0;i<2*1440;i+=1){const x=ms+i*60000;if(whShut(WH.h,x)){WH.tm=setTimeout(async()=>{const j=await whPull();if(!j){const o=whShut(WH.h,whNow());if(o)whLock(o)}},Math.max(1000,x-whNow()+1500));return}}}
/* پاسخ 423 سرور (api در 10) یا زمان‌بندی خود گوشی */
// v133.4 خواسته صاحب اپ، دکمهٔ ثبت روی قفل فقط با تنظیم فعال همان همکار. ثبت دستی داخل برنامه محفوظ است.
const whAttBtn=()=>`<button type="button" class="whl-a" data-act="atdOpen">${ic('pinL')}<span>حضور و غیاب</span></button>`;
function whAttRefresh(){
  const row=$('whl')?.querySelector('.whl-b');if(!row)return;
  const btn=row.querySelector('.whl-a');
  if(!WH.off?.attAsk)btn?.remove();
  else if(!btn)row.insertAdjacentHTML('afterbegin',whAttBtn())
}
function whLock(off,msg){if(!TOKEN)return;/* زمان و دکمهٔ حضور را بدون بستن پنجرهٔ ثبت دستی تازه کن */if(WH.off&&$('whl')){WH.off=off;whAttRefresh();whTick();return}WH.off=off;ATD.need=false;try{closeSheet()}catch(e){}let L=$('whl');if(!L){L=document.createElement('div');L.id='whl';L.className='whl';L.setAttribute('role','dialog');L.setAttribute('aria-modal','true');document.body.appendChild(L)}
  try{atgClose()}catch(e){}L.innerHTML=whLockHTML();document.documentElement.classList.add('whlon');whTick();clearInterval(WH.ck);WH.ck=setInterval(()=>{
    // در ساعت بسته همگام‌سازی عادی متوقف است. فقط وضعیت مجاز قفل را تازه کن.
    whTick();if(!document.hidden&&whHeld())whPull()
  },20000)}
function whOpen(){WH.off=null;clearInterval(WH.ck);setTimeout(()=>atdPull(),600);const L=$('whl');document.documentElement.classList.remove('whlon');if(L){if(!RM()&&L.animate)L.animate([{opacity:1},{opacity:0,transform:'scale(1.03)'}],{duration:320,easing:'ease-in'}).onfinish=()=>L.remove();else L.remove()}try{syncSoon(100)}catch(e){}}
const whHeld=()=>!!WH.off&&whNow()<Date.parse(WH.off.until)-3000;
function whLeft(){const o=WH.off;if(!o)return '';const s=Math.max(0,Math.round((Date.parse(o.until)-whNow())/60000)),h=Math.floor(s/60),m=s%60;return h?toFa(String(h))+' ساعت'+(m?' و '+toFa(String(m))+' دقیقه':''):toFa(String(Math.max(1,m)))+' دقیقه'}
// v133.4 خواسته صاحب اپ، پاسخ ناموفق قفل قبلی نباید قفل جدید را باز کند.
function whTick(){const off=WH.off;if(!off)return;if(whNow()>=Date.parse(off.until)){whPull().then(j=>{if(!j&&WH.off===off)whOpen()});return}const e=$('whlC');if(e)e.textContent=whLeft()+' دیگر'}
function whLockHTML(){const o=WH.off||{},n=typeof pendN==='function'?pendN():0,dU=new Date(Date.parse(o.until||0)),tm=whM(o.to),am=tm!=null&&tm<12*60,tomorrow=dates(dU.getFullYear()+'-'+p2(dU.getMonth()+1)+'-'+p2(dU.getDate())).fa!==dates(todayISO()).fa;
  return `<div class="whl-sky" aria-hidden="true">${[...Array(18)].map((_,i)=>`<i style="--x:${(i*53)%100}%;--y:${(i*37)%62}%;--d:${(i%6)*.45}s"></i>`).join('')}</div>
  <div class="whl-c"><div class="whl-moon">${ic('moon')}</div><b class="whl-t">ساعت کاری برنامه تمام شد</b>
   <p class="whl-p">برنامه از ساعت <b>${whT(o.from)}</b> تا <b>${whT(o.to)}</b>${am?' صبح':''} بسته است</p>
   <div class="whl-k"><small>باز می‌شود</small><b id="whlC">${whLeft()} دیگر</b><em>ساعت ${whT(o.to)}${tomorrow?' · فردا':''}</em></div>
   ${n?`<div class="whl-n">${ic('info')}<span>${toFa(String(n))} تغییرِ ثبت‌شده روی همین گوشی می‌ماند و بعد از باز شدن فرستاده می‌شود</span></div>`:''}
   <div class="whl-b">${o.attAsk?whAttBtn():''}<button type="button" class="whl-r" data-act="whRe">${ic('refresh')}<span>دوباره بررسی</span></button></div>
   <div class="whl-u">${ME?esc(ME.name):''} · اگر باید کار کنید از مدیر بخواهید برایتان باز کند</div></div>`}
ACT.whRe=async()=>{const j=await whPull();if(j&&!j.off)toast('برنامه باز است ✓');else if(!j)toast('اتصال به سرور برقرار نشد',true);else whTick()};

/* ---------- تنظیم مدیر: ساعت کاری ---------- */
/* v123.3 (صاحب اپ: «۱۳:۳۰ قفل شود تا ۱۶؛ برای قفل کاربران مختلف قسمتی که کاربران را انتخاب کنم»): چند «بازه بسته»؛
   هر بازه: بسته شدن، باز شدن، روزها و «چه کسانی قفل شوند» (تراشه هر همکار: کارمندها پیش‌فرض داخل‌اند → no، مدیرها پیش‌فرض بیرون → ad).
   «باز کردن موقت» یک همکار تا باز شدن همان بازه. ذخیره: POST /api/hours {on,w}. */
const WHD=[[6,'ش'],[0,'ی'],[1,'د'],[2,'س'],[3,'چ'],[4,'پ'],[5,'ج']];
const whWn=w=>{const f=whM(w.f),t=whM(w.t);return f>t?'شبانه':f>=11*60&&t<=18*60?'ظهر':f<12*60?'صبح':'عصر'};
const whIn=(w,u)=>u.role==='admin'?w.ad.includes(u.id):!w.no.includes(u.id);
const whEm=(w,key)=>{const v=whM(w[key]);return key==='t'&&whM(w.f)>whM(w.t)?'صبح روز بعد':v<12*60?'صبح':v<17*60?'بعدازظهر':'شب'};
/* v124.6 (صاحب اپ، ویدیو اندروید: «لگ دارد و روان نیست؛ طراحی ساعت کاری شلوغ است، مینیمال و درست»): پنجره از نو طراحی شد —
   یک کلید «قفل ساعت کاری» با یک خط وضعیت، فهرست بازه‌ها مثل آلارم گوشی (ساعت بزرگ «۲۲:۰۰ تا ۰۹:۰۰» + یک خط «شبانه · هر روز · همه همکاران»)،
   زدن روی یک بازه همان ردیف را باز می‌کند (دو دکمه بسته شدن/باز شدن، یک چرخ ساعت، روزها، تراشه‌های همکاران، «حذف این بازه»)؛
   «باز کردن موقت» جمع‌شده است. هیچ لمسی کل پنجره را از نو نمی‌سازد: روزها/همکاران فقط کلاس و متن همان ردیف را عوض می‌کنند، باز و بسته
   کردن بازه فقط فهرست را؛ چرخ بدون چرخش سه‌بعدی (فقط محو شدن لبه‌ها با mask) و بدون کار در هر فریم جز پیدا کردن ردیف وسط.
   پنجره از آخرین داده ذخیره‌شده همان لحظه باز می‌شود (m_whs) و جواب سرور بعداً جایگزین می‌شود اگر هنوز چیزی عوض نشده. */
const WHR=40,WHC={h:[24,7],m:[60,5]};
const whUs=()=>{const S=WH.set;return S.users.filter(u=>!ME||u.id!==ME.id).sort((a,b)=>(a.role==='admin')-(b.role==='admin'))};
const WHDN={6:'شنبه',0:'یکشنبه',1:'دوشنبه',2:'سه‌شنبه',3:'چهارشنبه',4:'پنجشنبه',5:'جمعه'};
function whDayTx(D){const s=new Set(D),L=WHD.filter(([v])=>s.has(v)).map(x=>x[0]);if(s.size===7)return 'هر روز';if(s.size===6)return 'به‌جز '+WHDN[WHD.find(([v])=>!s.has(v))[0]];if(s.size===5&&!s.has(5)&&!s.has(4))return 'شنبه تا چهارشنبه';if(s.size===5&&!s.has(5)&&!s.has(6))return 'یکشنبه تا پنجشنبه';
  if(s.size<=2)return L.map(v=>WHDN[v]).join(' و ');return L.map(v=>WHD.find(x=>x[0]===v)[1]).join(' ')}
/* v126.3 (عکس صاحب اپ: هر دو بازه «هیچ‌کس قفل نمی‌شود»): همکارِ «مدیر» پیش‌فرض آزاد است و «همه همکاران» فقط کارمندها را قفل می‌کرد؛
   اگر همکاران مدیر باشند هیچ راه یک‌لمسی نبود. حالا «همه همکاران» (برای مدیر) مدیرهای دیگر را هم قفل می‌کند، متن دقیق است
   («همه به‌جز مدیرها») و بازه‌ای که کسی را قفل نمی‌کند هشدار نارنجی دارد. */
const whLk=()=>whUs().filter(u=>u.role!=='admin'||isAdmin());
function whWhoTx(w){const U=whUs(),L=U.filter(u=>whIn(w,u)),st=U.filter(u=>u.role!=='admin'),ad=U.filter(u=>u.role==='admin');if(!U.length)return 'همکاری نیست';if(!L.length)return 'هیچ‌کس قفل نمی‌شود';
  if(L.length===U.length)return 'همه همکاران';if(st.length&&ad.length&&L.length===st.length&&L.every(u=>u.role!=='admin'))return 'همه به‌جز مدیرها';if(L.length<=2)return L.map(u=>String(u.name||'').split(/\s+/)[0]).join(' و ');return toFa(String(L.length))+' همکار'}
const whNob=w=>whUs().length&&!whUs().some(u=>whIn(w,u));
function whNobH(w){if(!whNob(w))return '';const U=whUs(),allA=U.every(u=>u.role==='admin');return `<div class="whe-nb">${ic('info')}<span>${allA?'همکاران شما «مدیر» هستند و مدیر پیش‌فرض قفل نمی‌شود؛ «همه همکاران» یا نام هر کدام را بزنید':'این بازه کسی را قفل نمی‌کند؛ «همه همکاران» یا نام همکاران را بزنید'}</span></div>`}
const whSumTx=w=>whWn(w)+' · '+whDayTx(w.d)+' · '+whWhoTx(w);
function whStTx(){const h=WH.set.h;if(!h.on)return 'خاموش · همه همکاران همیشه وارد می‌شوند';if(whUs().length&&h.w.every(whNob))return 'روشن، ولی هیچ همکاری قفل نمی‌شود';const s=whShut({on:1,w:h.w},whNow());return s?'الان بسته است تا ساعت '+whT(s.to):'روشن · الان باز است'}
function whvH(H,M){const col=u=>{const [n,c]=WHC[u],sel=u==='h'?H:M;let o='';for(let r=0;r<c;r++)for(let i=0;i<n;i++)o+=`<i${i===sel&&r===(c>>1)?' class="on"':''}>${toFa(p2(i))}</i>`;return `<div class="whv-c" data-u="${u}">${o}</div>`};
  return `<div class="whv"><span class="whv-b"></span>${col('h')}<span class="whv-s">:</span>${col('m')}</div>`}
function whRowH(w,k){const S=WH.set,op=S.op===k,U=whUs(),n=whLk().filter(u=>whIn(w,u)).length,stN=whLk().length,sd=S.side||'f',v=whM(w[sd]);
  const sb=key=>`<button type="button" class="whe-s${sd===key?' on':''}" data-act="whSd" data-k="${k}" data-v="${key}"><small>${key==='f'?'بسته شدن':'باز شدن'}</small><b>${whT(w[key])}</b><em>${whEm(w,key)}</em></button>`;
  const ed=op?`<div class="whe"><div class="whe-sg">${sb('f')}${sb('t')}</div>${whvH(v/60|0,v%60)}
    <div class="whe-l"><span>روزها</span><button type="button" class="whe-a" data-act="whDA" data-k="${k}">هر روز</button></div>
    <div class="whe-d">${WHD.map(([d,l])=>`<button type="button" class="${w.d.includes(d)?'on':''}" data-act="whD" data-k="${k}" data-v="${d}">${l}</button>`).join('')}</div>
    <div class="whe-l"><span>قفل برای</span>${U.length?`<button type="button" class="whe-a" data-act="whUA" data-k="${k}" data-v="${n<stN?1:0}">${n<stN?'همه همکاران':'هیچ‌کس'}</button>`:''}</div>
    <div class="whe-nbw">${whNobH(w)}</div><div class="whe-u">${U.length?U.map(u=>{const on=whIn(w,u),lk=u.role==='admin'&&!isAdmin();return `<button type="button" class="${on?'on':''}" data-act="whU" data-k="${k}" data-id="${u.id}"${lk?' disabled':''}><i>${esc(userInit(u.name))}</i><span>${esc(u.name)}</span>${u.role==='admin'?'<em>مدیر</em>':''}</button>`}).join(''):`<button type="button" class="whe-nu" data-act="go" data-n="users">${ic('plus')}<span>افزودن همکار</span></button>`}</div>
    ${S.h.w.length>1?`<button type="button" class="whe-x" data-act="whDel" data-k="${k}">${ic('trash')}<span>حذف این بازه</span></button>`:''}</div>`:'';
  return `<div class="whr${op?' op':''}${whNob(w)?' nob':''}" data-k="${k}"><button type="button" class="whr-h" data-act="whOp" data-k="${k}"><span class="whr-t"><b>${whT(w.f)}</b><i>تا</i><b>${whT(w.t)}</b></span><small>${esc(whSumTx(w))}</small><span class="whr-c">${ic('back')}</span></button>${ed}</div>`}
function whListH(){const h=WH.set.h;return h.w.map(whRowH).join('')+(h.w.length<6?`<button type="button" class="whr-add" data-act="whAdd">${ic('plus')}<span>افزودن بازه</span></button>`:'')}
function whTmpH(){const S=WH.set,h=S.h,U=h.on?whUs().filter(u=>h.w.some(w=>whIn(w,u))):[];if(!U.length)return '';const nOn=U.filter(u=>+(h.tmp[u.id]||0)>whNow()).length;
  return `<button type="button" class="whx-tb${S.to?' op':''}" data-act="whTo"><span class="tx"><b>باز کردن موقت</b><small>${nOn?toFa(String(nOn))+' نفر الان باز است':'یک همکار تا پایان همان بازه وارد شود'}</small></span><span class="whr-c">${ic('back')}</span></button>
  ${S.to?`<div class="whx-tl">${U.map(u=>{const tp=+(h.tmp[u.id]||0)>whNow();return `<div class="whx-tr"><i>${esc(userInit(u.name))}</i><span class="tx"><b>${esc(u.name)}</b><small>${tp?'باز تا '+hm(new Date(+h.tmp[u.id]).toISOString()):'طبق بازه‌ها'}</small></span><button type="button" class="${tp?'on':''}" data-act="whTmp" data-id="${u.id}">${tp?'لغو':'باز کن'}</button></div>`}).join('')}</div>`:''}`}
function whSetHTML(){const h=WH.set.h;return `<div class="sh-h"><div><b>ساعت کاری</b><small class="shsub">کی برنامه برای همکاران بسته شود</small></div></div>
  <div class="whx${h.on?'':' off'}" id="whX"><label class="whx-m"><span class="tx"><b>قفل ساعت کاری</b><small id="whSt">${esc(whStTx())}</small></span><span class="sw"><input type="checkbox" ${h.on?'checked':''} data-whon><span class="tr"></span></span></label>
   <div class="whx-h">بازه‌های بسته</div><div class="whx-l" id="whL">${whListH()}</div><div id="whT">${whTmpH()}</div>
   <p class="whx-n">خود شما همیشه وارد می‌شوید · ساعت از سرور خوانده می‌شود</p>
   <button type="button" class="xgo" data-act="whSave">${ic('check')}<span>ذخیره</span></button></div>`}
function whLRe(){const L=$('whL');if(!L)return;L.innerHTML=whListH();whvInit()}
function whTRe(){const T=$('whT');if(T)T.innerHTML=whTmpH()}
function whRowTx(k){const S=WH.set,w=S.h.w[k],r=document.querySelector(`#whL .whr[data-k="${k}"]`);if(!w||!r)return;const b=r.querySelectorAll('.whr-t b');if(b[0])b[0].textContent=whT(w.f);if(b[1])b[1].textContent=whT(w.t);
  const sm=r.querySelector('.whr-h small');if(sm)sm.textContent=whSumTx(w);r.classList.toggle('nob',!!whNob(w));const nb=r.querySelector('.whe-nbw');if(nb)nb.innerHTML=whNobH(w);r.querySelectorAll('.whe-s').forEach(x=>{const key=x.dataset.v,bb=x.querySelector('b'),em=x.querySelector('em');if(bb)bb.textContent=whT(w[key]);if(em)em.textContent=whEm(w,key)});
  const st=$('whSt');if(st)st.textContent=whStTx()}
function whDirty(){WH.set.dirty=1}
/* چرخ: مقدار ردیف وسط هر ستون؛ عوض شدنش همان لحظه در بازه نوشته می‌شود */
function whvVal(){const S=WH.set,R=document.querySelector('#whL .whr.op');if(!R)return;const k=+R.dataset.k,w=S.h.w[k],key=S.side||'f';if(!w)return;
  const g=u=>{const el=R.querySelector(`.whv-c[data-u="${u}"]`),n=WHC[u][0];return el?((Math.round(el.scrollTop/WHR)%n)+n)%n:0};const v=p2(g('h'))+':'+p2(g('m'));if(w[key]===v)return;w[key]=v;whDirty();
  try{navigator.vibrate&&navigator.vibrate(4)}catch(_){}whRowTx(k)}
function whvPos(){const S=WH.set,R=document.querySelector('#whL .whr.op');if(!R)return;const w=S.h.w[+R.dataset.k],v=whM(w[S.side||'f']);
  R.querySelectorAll('.whv-c').forEach(el=>{const u=el.dataset.u,[n,c]=WHC[u],sel=u==='h'?v/60|0:v%60,i=(c>>1)*n+sel;el._sk=1;el.scrollTop=i*WHR;el._last=i;[...el.children].forEach((x,j)=>x.classList.toggle('on',j===i));requestAnimationFrame(()=>{el._sk=0})})}
function whvInit(){const R=document.querySelector('#whL .whr.op');if(!R)return;whvPos();
  R.querySelectorAll('.whv-c').forEach(el=>{if(el._i)return;el._i=1;const u=el.dataset.u,[n,c]=WHC[u];let raf=0,tm=0;
    const mark=i=>{if(i===el._last)return;const it=el.children;if(it[el._last])it[el._last].classList.remove('on');if(it[i])it[i].classList.add('on');el._last=i};
    const fin=()=>{if(el._dn)return;const i=Math.round(el.scrollTop/WHR),r=Math.floor(i/n),mid=c>>1;if(r!==mid){el._sk=1;el.scrollTop+=(mid-r)*n*WHR;requestAnimationFrame(()=>{el._sk=0})}mark(Math.round(el.scrollTop/WHR));whvVal()},arm=()=>{clearTimeout(tm);tm=setTimeout(fin,140)};
    el.addEventListener('scroll',()=>{if(el._sk)return;if(!raf)raf=requestAnimationFrame(()=>{raf=0;mark(Math.round(el.scrollTop/WHR));whvVal()});arm()},{passive:true});
    const dn=()=>{el._dn=1},up=()=>{el._dn=0;arm()};el.addEventListener('touchstart',dn,{passive:true});el.addEventListener('touchend',up,{passive:true});el.addEventListener('touchcancel',up,{passive:true});
    el.addEventListener('mousedown',dn,{passive:true});const mu=()=>{if(!el.isConnected){removeEventListener('mouseup',mu);return}if(el._dn)up()};addEventListener('mouseup',mu,{passive:true});
    el.addEventListener('click',e=>{const x=e.target.closest('i');if(!x)return;const j=[...el.children].indexOf(x);if(j>=0)el.scrollTo({top:j*WHR,behavior:'smooth'})})})}
function whOpenSet(j){const W=(j.h.w||[{f:j.h.f,t:j.h.t,d:j.h.d,no:j.h.ex||[],ad:j.h.adm||[]}]).map(w=>({f:w.f,t:w.t,d:(w.d||[]).slice(),no:(w.no||[]).slice(),ad:(w.ad||[]).slice()}));
  WH.set={h:{on:!!j.h.on,w:W,tmp:{...(j.h.tmp||{})}},users:j.users||[],op:-1,side:'f',to:0,dirty:0}}
ACT.whSet=async()=>{if(!can('hrs'))return;let c=null;try{c=JSON.parse(LS.getItem('m_whs')||'null')}catch(e){}
  if(c&&c.h&&c.users){whOpenSet(c);sheet(whSetHTML())}else sheet(`<div class="sh-h"><div><b>ساعت کاری</b></div></div><div class="empty"><span class="spin"></span></div>`);
  const j=await whPull();if(!j||!j.users){if(!c){toast('اتصال به سرور برقرار نشد',true);closeSheet()}return}
  try{LS.setItem('m_whs',JSON.stringify({h:j.h,users:j.users}))}catch(e){}
  const S=WH.set,open=$('whX');if(open&&S&&S.dirty)return;const op=S?S.op:-1,to=S?S.to:0;whOpenSet(j);WH.set.op=op<WH.set.h.w.length?op:-1;WH.set.to=to;
  if(open){open.classList.toggle('off',!WH.set.h.on);const i=open.querySelector('input[data-whon]');if(i)i.checked=WH.set.h.on;const st=$('whSt');if(st)st.textContent=whStTx();whLRe();whTRe()}else if($('sheet')&&document.querySelector('#sheet .spin'))sheet(whSetHTML())};
document.addEventListener('change',e=>{const t=e.target;if(t&&t.matches&&t.matches('input[data-whon]')&&WH.set){WH.set.h.on=t.checked;whDirty();const X=$('whX');if(X)X.classList.toggle('off',!t.checked);const st=$('whSt');if(st)st.textContent=whStTx();whTRe()}});
ACT.whOp=d=>{const S=WH.set,k=+d.k;S.op=S.op===k?-1:k;S.side='f';whLRe();const r=S.op>=0&&document.querySelector('#whL .whr.op');if(r)setTimeout(()=>{try{r.scrollIntoView({behavior:'smooth',block:'nearest'})}catch(e){}},30)};
ACT.whSd=d=>{const S=WH.set;S.side=d.v;const r=document.querySelector(`#whL .whr[data-k="${d.k}"]`);if(r)r.querySelectorAll('.whe-s').forEach(x=>x.classList.toggle('on',x.dataset.v===d.v));whvPos()};
ACT.whD=d=>{const k=+d.k,D=WH.set.h.w[k].d,v=+d.v,i=D.indexOf(v);if(i>=0){if(D.length===1){toast('دست‌کم یک روز را انتخاب کنید',true);return}D.splice(i,1)}else D.push(v);whDirty();
  const b=document.querySelector(`#whL .whr[data-k="${k}"] .whe-d button[data-v="${v}"]`);if(b)b.classList.toggle('on',i<0);whRowTx(k)};
ACT.whDA=d=>{const k=+d.k,w=WH.set.h.w[k];w.d=[0,1,2,3,4,5,6];whDirty();document.querySelectorAll(`#whL .whr[data-k="${k}"] .whe-d button`).forEach(b=>b.classList.add('on'));whRowTx(k)};
function whUPaint(k){const S=WH.set,w=S.h.w[k],r=document.querySelector(`#whL .whr[data-k="${k}"]`);if(!r)return;const U=whUs();
  r.querySelectorAll('.whe-u button[data-id]').forEach(b=>{const u=U.find(x=>x.id===+b.dataset.id);if(u)b.classList.toggle('on',whIn(w,u))});
  const n=whLk().filter(u=>whIn(w,u)).length,stN=whLk().length,a=r.querySelector('.whe-a[data-act="whUA"]');if(a){a.dataset.v=n<stN?1:0;a.textContent=n<stN?'همه همکاران':'هیچ‌کس'}whRowTx(k);whTRe()}
ACT.whU=d=>{const k=+d.k,w=WH.set.h.w[k],id=+d.id,u=WH.set.users.find(x=>x.id===id);if(!u)return;if(u.role==='admin'){if(!isAdmin())return;w.ad=w.ad.includes(id)?w.ad.filter(x=>x!==id):[...w.ad,id]}else w.no=w.no.includes(id)?w.no.filter(x=>x!==id):[...w.no,id];whDirty();whUPaint(k)};
ACT.whUA=d=>{const k=+d.k,w=WH.set.h.w[k];w.no=+d.v?[]:WH.set.users.filter(u=>u.role!=='admin').map(u=>u.id);if(isAdmin())w.ad=+d.v?whUs().filter(u=>u.role==='admin').map(u=>u.id):[];whDirty();whUPaint(k)};
ACT.whAdd=()=>{const S=WH.set,H=S.h;if(H.w.length>=6)return;const has=H.w.some(w=>w.f==='13:30'),w0=H.w[0]||{no:[],ad:[]};H.w.push({f:has?'12:00':'13:30',t:has?'13:00':'16:00',d:[0,1,2,3,4,5,6],no:w0.no.slice(),ad:w0.ad.slice()});S.op=H.w.length-1;S.side='f';whDirty();whLRe();whTRe();
  setTimeout(()=>{const e=document.querySelector('#whL .whr.op');if(e)try{e.scrollIntoView({behavior:'smooth',block:'nearest'})}catch(_){}},40)};
ACT.whDel=d=>{const S=WH.set,H=S.h;if(H.w.length<2)return;H.w.splice(+d.k,1);S.op=-1;whDirty();whLRe();whTRe();const st=$('whSt');if(st)st.textContent=whStTx()};
ACT.whTo=()=>{WH.set.to=!WH.set.to;whTRe()};
ACT.whTmp=async d=>{const id=+d.id,S=WH.set,on=+(S.h.tmp[id]||0)>whNow();try{const j=await api('/api/hours',{tmp:on?{uid:id,off:1}:{uid:id}});S.h.tmp={...(j.h.tmp||{})};whTRe();toast(on?'باز بودن لغو شد':'تا '+hm(new Date(+S.h.tmp[id]||Date.now()).toISOString())+' باز شد ✓')}catch(e){toast(e.message,true)}};
ACT.whSave=async()=>{const h=WH.set.h;for(const w of h.w)if(whM(w.f)===whM(w.t)){toast('در یکی از بازه‌ها ساعت بسته شدن و باز شدن یکی است',true);return}
  try{const j=await api('/api/hours',{on:h.on,w:h.w.map(w=>({f:w.f,t:w.t,d:w.d,no:w.no,ad:w.ad}))});WH.h=j.h;try{LS.setItem('m_wh',JSON.stringify({h:j.h,ex:WH.ex,dt:WH.dt}));LS.setItem('m_whs',JSON.stringify({h:j.h,users:WH.set.users}))}catch(e){}
    logA('edit','ساعت کاری برنامه',h.on?h.w.map(w=>'از '+whT(w.f)+' تا '+whT(w.t)).join('، '):'خاموش');closeSheet();toast(h.on?'ساعت کاری ذخیره شد ✓':'قفل ساعت کاری خاموش شد');whPull()}catch(e){toast(e.message,true)}};

/* ================= حضور و غیاب ================= */
// v137.1 خواسته صاحب اپ، آخرین نقطهٔ حضور فقط در حافظهٔ همین صفحه بماند.
try{LS.removeItem('m_atdp')}catch(e){}
const ATD={cfg:null,today:[],last:null,pos:null,err:'',wid:null,busy:0,day:'',t:0,need:false,skip:false};
const atdGeoOk=()=>!!navigator.geolocation&&!(/MotallaAndroid/.test(navigator.userAgent)&&!(window.AndroidBridge&&AndroidBridge.geoOk));
// v133.4 خواسته صاحب اپ، در صورت لغو درخواست، پنجره و مکان‌یاب خودکار در همان نشست بسته شوند.
let atdRequest=0,atdApplied=0;
function atdPromptStop(){
  ATD.need=false;ATD.skip=false;
  if($('atg'))atgClose()
}
async function atdPull(){if(!TOKEN)return null;const token=TOKEN,req=++atdRequest;
  try{const j=await api('/api/att');if(token!==TOKEN)return null;if(req<atdApplied)return j;atdApplied=req;ATD.cfg=j.cfg;ATD.today=j.today||[];ATD.last=j.last;ATD.day=j.day;ATD.t=Date.parse(j.t)-Date.now();ATD.need=!!j.need&&!WH.off&&j.cfg?.ask!==false&&secOk('x:attAsk');if(!ATD.need)ATD.skip=false;ATD.req=j.req||null;if(j.arv!=null)ATD.arv=j.arv;try{atrSeen()}catch(e){}try{atgCheck()}catch(e){}try{LS.setItem('m_atd',JSON.stringify({cfg:j.cfg,last:j.last,me:ME&&ME.id}))}catch(e){}try{homeAtdPaint()}catch(e){}try{atdPre()}catch(e){}return j}catch(e){return null}}
try{const c=JSON.parse(LS.getItem('m_atd')||'null');if(c){ATD.cfg=c.cfg;if(ME&&c.me===ME.id)ATD.last=c.last||null}}catch(e){}
const atdIn=()=>!!(ATD.last&&ATD.last.kind==='in'&&Date.now()-Date.parse(ATD.last.at)<20*3600e3);
function atdDist(){const c=ATD.cfg,p=ATD.pos;if(!c||c.lat==null||!p)return null;const R=Math.PI/180,x=Math.sin((p.lat-c.lat)*R/2)**2+Math.cos(c.lat*R)*Math.cos(p.lat*R)*Math.sin((p.lng-c.lng)*R/2)**2;return 6371000*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))}
const atdOkD=()=>{const d=atdPosOk()?atdDist():null;return d!=null&&d-Math.min(ATD.pos.acc||0,40)<=ATD.cfg.r&&(ATD.pos.acc||0)<=150};
/* v123.6 (صاحب اپ، عکس «در حال پیدا کردن موقعیت… کمی طول کشید»: «با دسترسی گرفتن سریع انجام بده»): فقط GPS دقیق خواسته می‌شد که داخل مغازه
   دیر یا هرگز می‌رسید. حالا: (۱) اپ اندروید تازه: AndroidBridge.geoFix = آخرین موقعیت تازه گوشی همان لحظه + موقعیت شبکه (وای‌فای/دکل) + GPS؛
   (۲) بقیه: موقعیت کم‌دقت (شبکه، تا ۱ دقیقه کهنه) و GPS هم‌زمان؛ (۳) موقعیتی که همین ۱ دقیقه پیش پیدا شده در همین صفحه همان لحظه نشان داده می‌شود؛
   (۴) هر بار ورود به برنامه/برگشت به آن، اگر اجازه از قبل داده شده، موقعیت در پس‌زمینه آماده می‌شود (atdPre)؛ (۵) دکمه پیش از پیدا شدن موقعیت هم
   زده می‌شود و به محض رسیدن موقعیتِ داخل محدوده خودش ثبت می‌کند (ATD.want). بهترین موقعیت نگه داشته می‌شود (atdFix) و موقعیت کهنه‌تر از
   ۹۰ ثانیه دیگر حساب نیست (atdPosOk). */
const ATDMAX=90e3,atdNat=()=>!!(window.AndroidBridge&&typeof AndroidBridge.geoFix==='function');
const atdPosOk=()=>!!(ATD.pos&&Date.now()-ATD.pos.at<ATDMAX);
function atdFix(p){if(!p||!isFinite(p.lat)||!isFinite(p.lng))return;const n=Date.now();p.at=Math.min(n,+p.at||n);p.acc=+p.acc||999;if(n-p.at>ATDMAX)return;
  const c=atdPosOk()?ATD.pos:null;if(c&&p.at<c.at-1000)return;if(c&&!(p.acc<=c.acc*1.15||p.acc<=25||p.at-c.at>15000))return;
  ATD.pos={lat:p.lat,lng:p.lng,acc:p.acc,at:p.at};ATD.err='';atdPaint();atdAuto()}
/* v124.5 (صاحب اپ: «تأیید GPS از همین‌جا بخورد و بعد از تأیید تا زمان بعدی GPS خاموش شود و دوباره پیام بیاید»):
   اپ اندروید تازه: locOn = مکان‌یاب روشن است؟، locAsk = پنجره گوگل «مکان‌یاب روشن شود؟» داخل خود برنامه (وگرنه صفحه تنظیمات)، نتیجه __geoOn.
   بعد از ثبت ورود/خروج برنامه همه گوش دادن‌های موقعیت را می‌بندد (atdWatch(false)) و موقعیت ذخیره‌شده را پاک می‌کند؛ برای ثبت بعدی دوباره می‌پرسد.
   خود کلید مکان‌یاب گوشی را برنامه نمی‌تواند خاموش کند (اندروید و آیفون اجازه نمی‌دهند)؛ اگر برنامه روشنش کرده بود، یک دکمه صفحه تنظیمات را باز می‌کند. */
const atdLocAsk=()=>!!(window.AndroidBridge&&typeof AndroidBridge.locAsk==='function');
/* v124.6 (صاحب اپ: «قسمت جی‌پی‌اس نیست که فعال بشه، نمی‌توانم از اپ فعال کنم»): اپ اندروید قبلی پنجره «مکان‌یاب روشن شود؟» را ندارد؛
   زیر کارت موقعیت یک ردیف روشن «برای روشن کردن مکان‌یاب از داخل برنامه، نسخه تازه اپ را نصب کنید» با دکمه نصب. */
const atdOldApk=()=>/MotallaAndroid/.test(navigator.userAgent)&&!atdLocAsk();
const atdUpH=()=>`<button type="button" class="atd-up" data-act="getApk"><span class="i0">${ic('down')}</span><span class="tx"><b>نسخه تازه اپ را نصب کنید</b><small>تا مکان‌یاب با یک لمس از داخل برنامه روشن شود · اطلاعات پاک نمی‌شود</small></span>${ic('back')}</button>`;
function atdLocOn(){try{return !(window.AndroidBridge&&typeof AndroidBridge.locOn==='function')||!!AndroidBridge.locOn()}catch(e){return true}}
window.__geoOn=ok=>{if(ok){if(ATD.wasOff)ATD.gpsOn=1;ATD.err='';if($('atdS'))atdWatch(true);else atdPaint()}else{ATD.err='off';atdPaint();if($('atdS'))toast('مکان‌یاب روشن نشد؛ برای ثبت حضور لازم است',true)}};
ACT.atdLocOn=()=>{ATD.asked=1;if(atdLocAsk()){try{AndroidBridge.locAsk()}catch(e){}}else if(atdOldApk())ACT.getApk()};
ACT.atdLocOff=()=>{try{AndroidBridge.locPage()}catch(e){}};
/* v128.1 خواسته صاحب اپ: رد مجوز فقط تلاش جاری را متوقف کند، حتی در ورود اجباری */ let atdAttempt=0;
function atdDenied(){
  atdWatch(false);clearTimeout(ATD.wantT);ATD.pos=null;ATD.err='deny';ATD.done=0;
  try{LS.removeItem('m_atdp')}catch(e){}
  atdPaint()
}
function atdHelp(){
  if(atdNat())return 'تنظیمات گوشی ← برنامه‌ها ← مطلا ← مجوزها ← مکان. «هنگام استفاده» و موقعیت دقیق را فعال کنید.';
  if(isIOS())return 'در تنظیمات آیفون ← حریم خصوصی و امنیت ← خدمات مکان، دسترسی مرورگر یا برنامه را فعال کنید. در Safari هم از منوی صفحه ← تنظیمات وب‌سایت ← مکان، «اجازه» را انتخاب کنید.';
  return 'از منوی کنار نشانی سایت ← مجوزها ← مکان، «اجازه» را انتخاب کنید. دسترسی مکان مرورگر در تنظیمات دستگاه هم باید فعال باشد.'
}
const atdRetryH=()=>`<button type="button" class="atd-ln atd-on" data-act="atdRetry">${ic('refresh')} تلاش دوباره برای موقعیت</button>`;
ACT.atdRetry=()=>{
  if(!$('atdS')||!atdGeoOn()||ATD.busy)return;
  ATD.asked=0;atdWatch(true);atdPaint()
};
// نمونهٔ چکاپ ۱۳۸٫۶، بازخوانی فقط با انتخاب کاربر در صفحهٔ قفل ورود
ACT.atdFresh=()=>{if($('atg')&&ATD.err==='deny'&&!ATD.busy&&!pendN())location.reload();else toast('ابتدا همگام‌سازی را کامل کنید',true)};
async function atdResume(){
  if(document.hidden||!$('atdS')||!['deny','off','slow'].includes(ATD.err))return;
  const id=atdAttempt;
  try{
    const granted=atdNat()?AndroidBridge.geoHas():(await navigator.permissions.query({name:'geolocation'})).state==='granted';
    if(granted&&id===atdAttempt&&atdLocOn()&&!document.hidden)ACT.atdRetry()
  }catch(e){
    if(!atdNat()&&id===atdAttempt&&!document.hidden&&$('atdS')&&!navigator.permissions?.query&&Date.now()-(ATD.resumeTry||0)>5000){
      ATD.resumeTry=Date.now();ACT.atdRetry()
    }
  }
}
document.addEventListener('visibilitychange',atdResume);
window.addEventListener('focus',atdResume);
window.addEventListener('pageshow',atdResume);
window.__geo=j=>{if(!j)return;if(j.err==='deny'){atdDenied();return}if(j.err){if(!atdPosOk()||j.err==='deny')ATD.err=j.err;atdPaint();return}atdFix({lat:+j.lat,lng:+j.lng,acc:+j.acc,at:+j.t})};
function atdWebGet(hi,ms,age,ok,er){try{navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy,at:p.timestamp}),er||(()=>{}),{enableHighAccuracy:hi,maximumAge:age,timeout:ms})}catch(e){if(er)er(e)}}
function atdWatch(on){const id=++atdAttempt;if(ATD.wid!=null){try{navigator.geolocation.clearWatch(ATD.wid)}catch(e){}ATD.wid=null}clearTimeout(ATD.slowT);if(atdNat()&&ATD.natOn){try{AndroidBridge.geoStop()}catch(e){}ATD.natOn=0}
  if(!on){ATD.want='';return}if(!atdGeoOk())return;ATD.done=0;
  /* v124.5: مکان‌یاب خاموش = همان لحظه پنجره «روشن شود؟» داخل برنامه (اپ اندروید تازه)، نه انتظار ۹ ثانیه‌ای */
  if(!atdLocOn()){ATD.err='off';ATD.wasOff=1;atdPaint();if(!ATD.asked&&atdLocAsk()){ATD.asked=1;try{AndroidBridge.locAsk()}catch(e){}}return}

  ATD.err='';ATD.slowT=setTimeout(()=>{if(!atdPosOk()&&!ATD.err){ATD.err='slow';atdPaint();if(!ATD.asked&&atdLocAsk()&&$('atdS')){ATD.asked=1;try{AndroidBridge.locAsk()}catch(e){}}}},7000);
  if(atdNat()){try{AndroidBridge.geoFix(60000,true);ATD.natOn=1;return}catch(e){}}
  const fix=p=>{if(id===atdAttempt)atdFix(p)};
  const fail=e=>{
    if(id!==atdAttempt)return;
    if(e&&e.code===1){atdDenied();return}
    if(!atdPosOk())ATD.err=e&&e.code===3?'slow':e?.code===2?'noFix':'off';
    atdPaint()
  };
  atdWebGet(false,10000,60000,fix,e=>{if(e&&e.code===1)fail(e)});
  if(id!==atdAttempt)return;
  try{ATD.wid=navigator.geolocation.watchPosition(p=>fix({lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy,at:p.timestamp}),fail,{enableHighAccuracy:true,maximumAge:10000,timeout:25000})}catch(e){fail(e)}}
function atdPre(){const c=ATD.cfg;if(!c||!c.on||c.lat==null||!atdGeoOk()||document.hidden||ATD.wid!=null||ATD.natOn||atdIn()||!ATD.need||(ATD.done&&Date.now()-ATD.done<600e3)||!atdLocOn())return;if(Date.now()-(ATD.preAt||0)<180e3||atdPosOk())return;ATD.preAt=Date.now();const id=atdAttempt;
  if(atdNat()){try{if(AndroidBridge.geoHas&&AndroidBridge.geoHas())AndroidBridge.geoFix(12000,false)}catch(e){}return}
  try{navigator.permissions&&navigator.permissions.query({name:'geolocation'}).then(q=>{if(id===atdAttempt&&q&&q.state==='granted')atdWebGet(false,12000,60000,p=>{if(id===atdAttempt)atdFix(p)})}).catch(()=>{})}catch(e){}}
function atdAuto(){const k=ATD.want;if(!k||ATD.busy||!atdPosOk())return;if(atdOkD()){ATD.want='';ACT.atdGo({k});return}
  if((ATD.pos.acc||999)<=40){ATD.want='';clearTimeout(ATD.wantT);atdPaint();toast('بیرون از محدوده '+((ATD.cfg&&ATD.cfg.nm)||'مغازه')+' هستید',true)}}
const atdHM=s=>s?hm(s):'—';
function atdDur(a,b){const m=Math.max(0,Math.round((b-a)/60000)),h=Math.floor(m/60),r=m%60;return h?toFa(String(h))+' ساعت'+(r?' و '+toFa(String(r))+' دقیقه':''):toFa(String(r))+' دقیقه'}
/* v124.6 (صاحب اپ: «کند است»؛ عکس پنجره خالی): پنجره همان لحظه از آخرین داده ذخیره‌شده ساخته می‌شود و موقعیت‌یابی هم‌زمان شروع می‌شود؛
   جواب سرور بعداً فقط محتوای پنجره را تازه می‌کند (قبلاً تا جواب سرور فقط چرخنده نشان داده می‌شد). */
const atdGeoOn=()=>!!(ATD.cfg&&ATD.cfg.on&&ATD.cfg.lat!=null);
ACT.atdOpen=async()=>{if($('atg'))return;ATD.asked=0;const c0=!!ATD.cfg;/* همان صفحه «ثبت ورود» اول برنامه لازم است؟ مستقیم همان (پنجره و بعد پرش به آن نه) */if(c0&&atgOk()){atgShow();atdPull();return}
  if(c0){if(ATD.day&&ATD.day!==todayISO())ATD.today=[];sheet(atdHTML());atdWatch(atdGeoOn());atdTicker()}
  else sheet(`<div class="sh-h"><div><b>حضور و غیاب</b></div></div><div class="empty"><span class="spin"></span></div>`);
  const g0=atdGeoOn(),j=await atdPull();if(!j){if(!c0){toast('اتصال به سرور برقرار نشد',true);closeSheet()}return}
  const S=$('atdS');if(S){S.innerHTML=atdBodyH();if(atdGeoOn()!==g0)atdWatch(atdGeoOn())}
  else if(document.querySelector('#sheet .spin')&&!$('atg')){sheet(atdHTML());atdWatch(atdGeoOn());atdTicker()}};
// v133.4 خواسته صاحب اپ، تغییر تنظیم را هنگام باز بودن درخواست هم دریافت کن.
function atdTicker(){clearInterval(ATD.tk);ATD.tk=setInterval(()=>{if(!$('atdS')){clearInterval(ATD.tk);atdWatch(false);return}atdPaint();if($('atg')||ATD.req?.st==='w')atdPull()},15000)}
function atdStatH(){const c=ATD.cfg||{};if(!c.on)return `<div class="atd-st off"><b>حضور و غیاب خاموش است</b><small>${can('att')?'از «تنظیم موقعیت و گزارش» روشنش کنید':'مدیر هنوز روشنش نکرده'}</small></div>`;
  if(c.lat==null)return `<div class="atd-st off"><b>موقعیت ${esc(c.nm||'مغازه')} تنظیم نشده</b><small>${can('att')?'داخل مغازه «همین‌جا = مغازه» را بزنید':'از مدیر بخواهید'}</small></div>`;
  const I=atdIn(),L=ATD.last,au=!I&&L&&L.by==='ساعت کاری'&&L.day===todayISO(),ot=!I&&!au&&L&&L.kind==='out'&&(L.day===todayISO()||Date.now()-Date.parse(L.at)<12*3600e3);
  /* v126.3: بعد از «ثبت خروج» نوشته می‌شد «هنوز ورود نزده‌اید» (کنار «مکان‌یاب کنار گذاشته شد») — حالا «خروج ساعت … ثبت شد» */
  return `<div class="atd-st ${I?'in':'out'}"><span class="atd-dot"></span><b>${I?'حاضر از ساعت '+atdHM(L.at):au?'دوباره ورود بزنید':ot?'خروج ساعت '+atdHM(L.at)+' ثبت شد':'هنوز ورود نزده‌اید'}</b><small>${I?atdDur(Date.parse(L.at),Date.now())+' در '+esc(c.nm||'مغازه'):au?'ساعت '+atdHM(L.at)+' با بسته شدن برنامه خودکار خروج خورد':ot?(L.man?'ثبت دستی · ':'')+'برای ورود دوباره «ثبت ورود» را بزنید':dates(todayISO()).wd+'، '+dates(todayISO()).fa}</small></div>`}
function atdLocH(){const c=ATD.cfg||{};if(!c.on||c.lat==null)return '';if(!atdGeoOk())return `<div class="atd-loc bad"><div class="atd-rad"><i></i>${ic('pinL')}</div><div class="tx"><b>${/MotallaAndroid/.test(navigator.userAgent)?'برای حضور و غیاب نسخه تازه اپ اندروید لازم است':'این مرورگر مکان‌یاب ندارد'}</b>${/MotallaAndroid/.test(navigator.userAgent)?`<button type="button" class="atd-ln" data-act="getApk">دریافت نسخه تازه</button>`:''}</div></div>`;
  if(ATD.err==='off'&&!atdPosOk()){const nw=atdLocAsk(),old=!nw&&/MotallaAndroid/.test(navigator.userAgent);return `<div class="atd-loc bad off"><div class="atd-rad"><i></i>${ic('pinL')}</div><div class="tx"><b>مکان‌یاب گوشی خاموش است</b><small>${nw?'یک لمس روشنش کنید؛ بعد از ثبت، برنامه دیگر از آن استفاده نمی‌کند':isIOS()?'تنظیمات آیفون › حریم خصوصی › خدمات مکان را روشن کنید و برگردید':'از بالای صفحه گوشی «موقعیت مکانی / GPS» را روشن کنید و برگردید'}</small>${nw?`<button type="button" class="atd-ln atd-on" data-act="atdLocOn">${ic('pinL')} روشن کردن مکان‌یاب</button>`:atdRetryH()}</div></div>${old?atdUpH():''}`}
  if(ATD.done&&Date.now()-ATD.done<15*60e3&&!atdPosOk()&&ATD.wid==null&&!ATD.natOn&&!ATD.want)return `<div class="atd-loc idle"><div class="atd-rad">${ic('check')}</div><div class="tx"><b>مکان‌یاب کنار گذاشته شد</b><small>برنامه تا ثبت بعدی از موقعیت شما استفاده نمی‌کند؛ ثبت بعدی دوباره می‌پرسد</small>${ATD.gpsOn&&window.AndroidBridge&&typeof AndroidBridge.locPage==='function'?`<button type="button" class="atd-ln" data-act="atdLocOff">خاموش کردن مکان‌یاب گوشی</button>`:''}</div></div>`;
  if(ATD.err==='noFix'&&!atdPosOk())return `<div class="atd-loc bad"><div class="atd-rad">${ic('pinL')}</div><div class="tx"><b>موقعیت فعلاً پیدا نشد</b><small>پیام مکان‌یاب به معنی رد مجوز نیست. در فضای بازتر دوباره امتحان کنید.</small>${atdRetryH()}</div></div>`;
  if(ATD.err==='deny'&&$('atg')&&isIOS())return `<div class="atd-loc bad"><div class="atd-rad">${ic('pinL')}</div><div class="tx"><b>آیفون موقعیت را در اختیار مطلا نگذاشت</b><small>دسترسی مکان و موقعیت دقیق را برای مطلا فعال کنید. اگر همین حالا اجازه دادید و خطا ماند، صفحه را از نو باز کنید. ورود خودکار ثبت نمی‌شود.</small>${atdRetryH()}<button class="atd-ln atd-on" type="button" data-act="atdFresh">بازکردن دوبارهٔ صفحه</button></div></div>`;
  if(ATD.err==='deny')return `<div class="atd-loc bad"><div class="atd-rad"><i></i>${ic('pinL')}</div><div class="tx"><b>اجازه مکان‌یاب داده نشده</b><small>${atdHelp()}</small>${atdRetryH()}</div></div>`;
  if(!atdPosOk()){const sl=ATD.err==='slow',nw=atdLocAsk(),old=atdOldApk();
    return `<div class="atd-loc wait${sl?' sl':''}"><div class="atd-rad run"><i></i><i></i>${ic('pinL')}</div><div class="tx"><b>${sl?'موقعیت هنوز پیدا نشده':'در حال پیدا کردن موقعیت…'}</b><small>${ATD.err==='off'?'مکان‌یاب گوشی خاموش است؛ روشنش کنید':sl?(nw?'مکان‌یاب و «دقت مکان» گوشی را روشن کنید':old?'مکان‌یاب گوشی را از بالای صفحه روشن کنید':isIOS()?'خدمات مکان آیفون روشن است؟':'مکان‌یاب (موقعیت مکانی) گوشی روشن است؟'):ATD.want?'به محض پیدا شدن، خودش ثبت می‌شود':'چند ثانیه…'}</small>${sl&&nw?`<button type="button" class="atd-ln atd-on" data-act="atdLocOn">${ic('pinL')} روشن کردن مکان‌یاب دقیق</button>`:sl?atdRetryH():''}</div></div>${old?atdUpH():''}`}
  const d=Math.round(atdDist()),ok=atdOkD(),a=Math.round(ATD.pos.acc||0);if(!ok&&atdOldApk())return atdFarH(d,ok,a,c)+atdUpH();return atdFarH(d,ok,a,c)}
function atdFarH(d,ok,a,c){
  if(!ok&&a>150)return `<div class="atd-loc far"><div class="atd-rad">${ic('pinL')}</div><div class="tx"><b>دقت مکان کافی نیست</b><small>خطای تخمینی ${fmt(a)} متر است. موقعیت دقیق را روشن کنید و دوباره امتحان کنید.</small>${atdRetryH()}</div></div>`;
  return `<div class="atd-loc ${ok?'ok':'far'}"><div class="atd-rad run"><i></i><i></i>${ic(ok?'check':'pinL')}</div><div class="tx"><b>${ok?'داخل محدوده '+esc(c.nm||'مغازه'):toFa(fmt(d))+' متر تا '+esc(c.nm||'مغازه')}</b><small>${ok?'فاصله '+toFa(String(d))+' متر':'ثبت فقط داخل '+esc(c.nm||'مغازه')+' (تا '+toFa(String(c.r))+' متر)'}${a?' · دقت '+toFa(String(a))+' متر':''}</small></div></div>`}
function atdBtnH(){const c=ATD.cfg||{};if(!c.on||c.lat==null)return '';const I=atdIn(),P=atdPosOk(),ok=P&&atdOkD(),w=!!ATD.want&&!P,bad=ATD.err==='deny'||!atdGeoOk();
  return `<button type="button" class="atd-go ${I?'out':'in'}${ok||(!P&&!bad)?'':' dis'}${w||ATD.busy?' wt':''}" data-act="atdGo" data-k="${I?'out':'in'}"${ATD.busy?' disabled':''}>${ATD.busy||w?'<i class="atd-sp"></i>':ic(I?'door':'check')}<span>${ATD.busy?'در حال ثبت…':I?'ثبت خروج':'ثبت ورود'}</span>${ok||ATD.busy?'':`<small>${P?'اول به '+esc(c.nm||'مغازه')+' بروید':w?'منتظر موقعیت؛ خودش ثبت می‌شود':bad?'اجازه مکان‌یاب لازم است':'بزنید؛ با پیدا شدن موقعیت ثبت می‌شود'}</small>`}</button>`}
function atdLogH(){const L=ATD.today||[];if(!L.length)return '';let h='',open=null,tot=0;for(const r of L){if(r.kind==='in')open=Date.parse(r.at);else if(open!=null){tot+=Date.parse(r.at)-open;open=null}
    h+=`<div class="atd-r ${r.kind}"><i>${ic(r.kind==='in'?'check':'door')}</i><b>${r.kind==='in'?'ورود':'خروج'}</b><span>${atdHM(r.at)}</span><small>${r.by==='ساعت کاری'?'خودکار · شروع ساعت بسته':r.man?(/^با اجازه/.test(r.note||'')?'با اجازه مدیر':'ثبت دستی مدیر'):r.dist!=null?toFa(String(r.dist))+' متر':''}</small></div>`}
  if(open!=null)tot+=Date.now()-open;return `<div class="atd-lg"><div class="atd-lh"><b>امروز</b><small>${tot?'جمع '+atdDur(0,tot):''}</small></div>${h}</div>`}
function atdHTML(){return `<div class="sh-h"><div><b>حضور و غیاب</b><small class="shsub">${esc(dates(todayISO()).wd)}، ${esc(dates(todayISO()).fa)}</small></div></div><div class="atd" id="atdS">${atdBodyH()}</div>`}
function atdBodyH(){return `${atdStatH()}<div id="atdL">${atdLocH()}</div><div id="atdB">${atdBtnH()}</div><div id="atdR">${atdReqH()}</div>${atdLogH()}
  ${can('att')?`<button type="button" class="atd-adm" data-act="atdPage">${ic('gear')}<span>تنظیم موقعیت مغازه و گزارش حضور</span>${ic('back')}</button>`:''}
  <div class="atd-n">${ic('info')}<span>ساعت ورود و خروج را سرور ثبت می‌کند (نه ساعت گوشی) و فقط داخل محدوده ${esc((ATD.cfg&&ATD.cfg.nm)||'مغازه')} ممکن است.</span></div>`}
function atdPaint(){const L=$('atdL'),B=$('atdB');if(L)L.innerHTML=atdLocH();if(B)B.innerHTML=atdBtnH();const S=document.querySelector('#atdS .atd-st');if(S)S.outerHTML=atdStatH();atdReqPaint()}
ACT.atdGo=async d=>{if(ATD.busy)return;if(!atdPosOk()){if(!atdGeoOk()){toast('اول اجازه موقعیت مکانی را بدهید',true);return}
    if(!atdLocOn()&&atdLocAsk()){ATD.want=d.k;ATD.err='off';ATD.wasOff=1;ATD.asked=1;atdPaint();try{AndroidBridge.locAsk()}catch(e){}return}
    ATD.want=d.k;clearTimeout(ATD.wantT);ATD.wantT=setTimeout(()=>{if(ATD.want){ATD.want='';atdPaint();toast('موقعیت پیدا نشد؛ مکان‌یاب گوشی روشن است؟',true)}},45000);if(ATD.err||ATD.wid==null&&!ATD.natOn)atdWatch(true);atdPaint();return}
  if(!atdOkD()){toast('بیرون از محدوده '+((ATD.cfg&&ATD.cfg.nm)||'مغازه')+' هستید',true);return}ATD.want='';clearTimeout(ATD.wantT);
  ATD.busy=1;atdPaint();try{const j=await api('/api/att',{kind:d.k,lat:ATD.pos.lat,lng:ATD.pos.lng,acc:ATD.pos.acc});ATD.last=j.rec;
    /* v124.5: ثبت شد → همه موقعیت‌گیری‌ها بسته و موقعیت ذخیره‌شده پاک؛ ثبت بعدی دوباره می‌پرسد */atdWatch(false);ATD.pos=null;ATD.done=Date.now();ATD.asked=0;try{LS.removeItem('m_atdp')}catch(e){}const G=$('atg');await atdPull();if(G){atgClose(1)}else{const S=$('atdS');if(S){S.innerHTML=atdBodyH()}}
    try{if(navigator.vibrate)navigator.vibrate(20)}catch(e){}const off=ATD.gpsOn&&window.AndroidBridge&&typeof AndroidBridge.locPage==='function';toast((d.k==='in'?'ورود':'خروج')+' ساعت '+atdHM(j.rec.at)+' ثبت شد ✓ · مکان‌یاب کنار گذاشته شد','',off?'خاموش کردن مکان‌یاب':'',off?ACT.atdLocOff:null);try{homeAtdPaint()}catch(e){}}
  catch(e){toast(e.message,true)}finally{ATD.busy=0;atdPaint()}};
/* کارت کوچک صفحه اصلی: «ثبت ورود» یا «حاضر از ۰۹:۰۵» */
function homeAtdH(){const c=ATD.cfg;if(!c||!c.on||c.lat==null)return '';const I=atdIn(),w=ATD.req&&ATD.req.st==='w';return `<button type="button" class="bhatd ${I?'in':'out'}${w?' wt':''}" data-act="atdOpen" id="bhatd">${ic(I?'check':w?'clock':'pinL')}<span>${I?'حاضر از '+atdHM(ATD.last.at):w?'منتظر اجازه مدیر':'ثبت ورود به مغازه'}</span></button>${atrHomeH()}`}
function homeAtdPaint(){const e=$('bhatd');if(e){const r=$('bhatr');if(r)r.remove();e.outerHTML=homeAtdH()}else if(cur==='home'&&homeAtdH()&&canRender())render()}
/* ---------- v126.3 حضور بیرون از مغازه = درخواست اجازه از مدیر (صاحب اپ: «حضور فقط در همین لوکیشن بخورد؛ اگر در لوکیشن نیست حضور نخورد تا من اجازه‌اش را صادر کنم») ----------
   ثبت عادی بیرون از محدوده همچنان رد می‌شود (سرور). همکار زیر دکمه ثبت، «درخواست اجازه از مدیر» می‌زند (علت اختیاری؛ موقعیت و فاصله‌اش همراهش می‌رود)
   و تا جواب مدیر کارت «منتظر اجازه مدیر» می‌بیند (صفحه ثبت ورود اول برنامه هم باز می‌ماند). مدیر (دسترسی «حضور و غیاب همه») با هر همگام‌سازی
   خبردار می‌شود (res.ar → atrCv)، روی صفحه اصلی تراشه «N درخواست حضور» و بالای صفحه حضور و غیاب کارت درخواست‌ها را می‌بیند؛ «اجازه و ثبت» = ثبت
   با ساعت همان درخواست و نام مدیر، «رد» = ثبت نمی‌شود. */
const ATR={n:0,v:-1,L:null,D:[],nt:new Set(),busy:0};
const atrK=()=>ATD.last&&atdIn()?'out':'in';
const atrDist=d=>d==null?'موقعیت خوانده نشد':d>=1000?toFa((d/1000).toFixed(1)).replace('.','٫')+' کیلومتر':toFa(String(d))+' متر';
function atrSeen(){const r=ATD.req;if(!r||r.st==='w'||r.st==='x')return;let s=0;try{s=+LS.getItem('m_atrs')||0}catch(e){}if(s>=r.n)return;try{LS.setItem('m_atrs',String(r.n))}catch(e){}
  if(r.st==='ok'){toast((r.kind==='in'?'ورود':'خروج')+' شما با اجازه '+(r.by||'مدیر')+' ثبت شد ✓');try{navigator.vibrate&&navigator.vibrate(20)}catch(e){}}else if(r.st==='no')toast((r.by||'مدیر')+' درخواست ثبت '+(r.kind==='in'?'ورود':'خروج')+' را رد کرد',true)}
/* آیا دکمه درخواست نشان داده شود؟ بیرون از محدوده، یا مکان‌یاب کار نمی‌کند/اجازه ندارد/موقعیت پیدا نمی‌شود */
function atrCan(){const c=ATD.cfg||{};if(!c.on||c.lat==null||ATD.busy)return false;const P=atdPosOk();return (P&&!atdOkD())||!atdGeoOk()||ATD.err==='deny'||ATD.err==='off'||ATD.err==='slow'}
function atdReqH(){const c=ATD.cfg||{};if(!c.on||c.lat==null)return '';const r=ATD.req,k=atrK(),kn=k==='in'?'ورود':'خروج',nm=esc(c.nm||'مغازه');
  if(r&&r.st==='w')return `<div class="atr-w"><span class="atr-i">${ic('clock')}</span><span class="tx"><b>درخواست ثبت ${r.kind==='in'?'ورود':'خروج'} فرستاده شد</b><small>ساعت ${atdHM(r.at)}، منتظر اجازه مدیر · ${esc(atrDist(r.dist))}${r.dist!=null?' تا '+nm:''}</small></span><button type="button" class="atr-x" data-act="atrX" data-n="${r.n}">لغو</button></div>`;
  const no=r&&r.st==='no'&&r.kind===k&&!(ATD.last&&Date.parse(ATD.last.at)>Date.parse(r.at))?`<div class="atr-no">${ic('x')}<span>${esc(r.by||'مدیر')} درخواست ساعت ${atdHM(r.at)} را رد کرد</span></div>`:'';
  if(ATD.rq)return no+`<div class="atr-f"><b>درخواست ثبت ${kn} از بیرون ${nm}</b><small>${atdPosOk()?esc(atrDist(Math.round(atdDist())))+' تا '+nm+'، همراه درخواست برای مدیر می‌رود':'موقعیت شما خوانده نشده؛ مدیر بدون موقعیت تصمیم می‌گیرد'}</small>
    <textarea id="atrN" rows="2" maxlength="120" placeholder="علت (اختیاری)، مثلاً: برای کار مغازه بیرون هستم"></textarea>
    <div class="atr-fb"><button type="button" class="atr-c" data-act="atrC">انصراف</button><button type="button" class="atr-s" data-act="atrGo" data-k="${k}">${ic('check')}<span>فرستادن برای مدیر</span></button></div></div>`;
  if(!atrCan())return no;
  return no+`<button type="button" class="atr-b" data-act="atrAsk">${ic('user')}<span class="tx"><b>بیرون از ${nm} هستید؟</b><small>درخواست اجازه ثبت ${kn} از مدیر</small></span>${ic('back')}</button>`}
function atdReqPaint(){const R=$('atdR');if(!R)return;if(R.contains(document.activeElement)&&document.activeElement.id==='atrN')return;const h=atdReqH();if(R._h===h)return;R._h=h;R.innerHTML=h}
ACT.atrAsk=()=>{ATD.rq=1;const R=$('atdR');if(R){R._h='';atdReqPaint()}setTimeout(()=>{const t=$('atrN');if(t)try{t.focus({preventScroll:false})}catch(e){}},60)};
ACT.atrC=()=>{ATD.rq=0;const R=$('atdR');if(R){R._h='';atdReqPaint()}};
ACT.atrGo=async d=>{if(ATR.busy)return;ATR.busy=1;const P=atdPosOk()?ATD.pos:null,note=(($('atrN')||{}).value||'').trim();
  try{const j=await api('/api/att/req',{kind:d.k==='out'?'out':'in',note,...(P?{lat:P.lat,lng:P.lng,acc:P.acc}:{})});ATD.req=j.req;ATD.rq=0;if(j.arv!=null)ATD.arv=j.arv;
    logA('add','درخواست اجازه حضور',(d.k==='out'?'خروج':'ورود')+' از بیرون '+((ATD.cfg&&ATD.cfg.nm)||'مغازه')+(note?' · '+note:''));toast('درخواست برای مدیر فرستاده شد؛ با اجازه‌اش ثبت می‌شود');
    const R=$('atdR');if(R){R._h='';atdReqPaint()}try{homeAtdPaint()}catch(e){}}
  catch(e){toast(e.message,true)}finally{ATR.busy=0}};
ACT.atrX=async d=>{try{const j=await api('/api/att/req/cancel',{n:+d.n});ATD.req=j.req;const R=$('atdR');if(R){R._h='';atdReqPaint()}try{homeAtdPaint()}catch(e){}toast('درخواست لغو شد')}catch(e){toast(e.message,true)}};
/* همگام‌سازی: نسخه درخواست‌ها عوض شده → همکار منتظر جواب را تازه می‌کند؛ مدیر فهرست را می‌گیرد و درخواست تازه را خبر می‌دهد */
function atrCv(ar){if(!ar||!ME||!TOKEN)return;const ch=ar.v!==ATR.v;ATR.v=ar.v;if(ch&&ATD.req&&ATD.req.st==='w')atdPull();
  if(ar.n==null||!can('att'))return;const n0=ATR.n;ATR.n=ar.n;if(n0!==ATR.n)try{homeAtdPaint()}catch(e){}if(ch&&(ATR.n||$('atrS')||cur==='att'))atrLoad()}
async function atrLoad(){if(!can('att'))return;try{const j=await api('/api/att/reqs');ATR.L=j.reqs||[];ATR.D=j.done||[];ATR.n=ATR.L.length;if(j.cfg&&!ATD.cfg)ATD.cfg=j.cfg}catch(e){return}
  const nw=ATR.L.filter(r=>!ATR.nt.has(r.n));ATR.L.forEach(r=>ATR.nt.add(r.n));
  if(nw.length&&!$('atrS')){const r=nw[nw.length-1];toast((nw.length>1?toFa(String(nw.length))+' درخواست حضور؛ ':'')+r.name+': ثبت '+(r.kind==='in'?'ورود':'خروج')+' از بیرون مغازه ('+atrDist(r.dist)+')','','دیدن',ACT.atrOpen);try{navigator.vibrate&&navigator.vibrate([12,60,12])}catch(e){}}
  atrPaint();try{homeAtdPaint()}catch(e){}if(cur==='att'){const c=document.querySelector('.atp>.atrp,.atp>.atrp0');const h=atrPageH();if(c&&c.outerHTML!==h)c.outerHTML=h;else if(!c&&h&&canRender())render()}}
function atrHomeH(){return can('att')&&ATR.n>0?`<button type="button" class="bhatd wt atrh" data-act="atrOpen" id="bhatr">${ic('user')}<span>${toFa(String(ATR.n))} درخواست حضور</span></button>`:''}
function atrPageH(){if(!ATR.L)return '';if(!ATR.L.length)return '<i class="atrp0"></i>';return `<button type="button" class="atrp" data-act="atrOpen"><span class="atr-i">${ic('user')}</span><span class="tx"><b>${toFa(String(ATR.L.length))} درخواست حضور از بیرون ${esc((ATD.cfg&&ATD.cfg.nm)||'مغازه')}</b><small>${esc(ATR.L.slice(0,3).map(r=>String(r.name||'').split(/\s+/)[0]).join('، '))} · منتظر اجازه شما</small></span>${ic('back')}</button>`}
function atrAgo(s){const m=Math.max(0,Math.round((Date.now()+(ATD.t||0)-Date.parse(s))/60000));return m<1?'همین الان':m<60?toFa(String(m))+' دقیقه پیش':atdDur(0,m*60000)+' پیش'}
function atrRowH(r){const nm=esc((ATD.cfg&&ATD.cfg.nm)||'مغازه'),map=r.lat!=null?`<a class="atr-m" href="https://maps.google.com/?q=${(+r.lat).toFixed(6)},${(+r.lng).toFixed(6)}" target="_blank" rel="noopener">${ic('pinL')}<span>روی نقشه</span></a>`:'';
  return `<div class="atrq" data-n="${r.n}"><div class="atrq-h"><span class="whs-av">${esc(userInit(r.name))}</span><span class="tx"><b>${esc(r.name)}</b><small>ساعت ${atdHM(r.at)}، ${esc(atrAgo(r.at))}</small></span><em class="${r.kind}">ثبت ${r.kind==='in'?'ورود':'خروج'}</em></div>
   <div class="atrq-d"><span>${ic('pinL')}${esc(atrDist(r.dist))}${r.dist!=null?' تا '+nm:''}${r.acc!=null?'، دقت '+toFa(String(r.acc))+' متر':''}</span>${map}</div>${r.note?`<div class="atrq-n">«${esc(r.note)}»</div>`:''}
   <div class="atrq-b"><button type="button" class="atrq-no" data-act="atrNo" data-n="${r.n}">${ic('x')}<span>رد</span></button><button type="button" class="atrq-ok" data-act="atrOk" data-n="${r.n}">${ic('check')}<span>اجازه و ثبت ساعت ${atdHM(r.at)}</span></button></div></div>`}
function atrDoneH(){const D=(ATR.D||[]).filter(r=>r.st!=='x'||r.by);if(!D.length)return '';return `<div class="atr-dh">امروز</div>${D.slice(0,12).map(r=>`<div class="atr-dr ${r.st}"><b>${esc(r.name)}</b><span>${r.kind==='in'?'ورود':'خروج'} ${atdHM(r.at)}</span><small>${r.st==='ok'?'ثبت شد · '+esc(r.by):r.st==='no'?'رد شد · '+esc(r.by):'لغو شد'}</small></div>`).join('')}`}
function atrBodyH(){const L=ATR.L;if(!L)return '<div class="empty"><span class="spin"></span></div>';return (L.length?L.map(atrRowH).join(''):`<div class="atr-e">${ic('check')}<b>درخواستی منتظر نیست</b><small>هر وقت همکاری بیرون از ${esc((ATD.cfg&&ATD.cfg.nm)||'مغازه')} ورود یا خروج بخواهد، این‌جا می‌آید</small></div>`)+atrDoneH()}
function atrHTML(){return `<div class="sh-h"><div><b>درخواست‌های حضور</b><small class="shsub">ثبت ورود و خروج از بیرون محدوده</small></div></div><div class="atr" id="atrS">${atrBodyH()}</div>`}
function atrPaint(){const S=$('atrS');if(!S)return;const h=atrBodyH();if(S._h!==h){S._h=h;S.innerHTML=h}}
PERM_OF.atrOpen='att';PERM_OF.atrOk='att';PERM_OF.atrNo='att';
ACT.atrOpen=()=>{if(!can('att'))return;sheet(atrHTML());atrLoad()};
ACT.atrOk=async(d,e)=>{const b=e&&e.target&&e.target.closest('button');if(b)b.disabled=true;try{const j=await api('/api/att/req/ok',{n:+d.n});const r=j.req;logA('add','حضور و غیاب با اجازه',r.name+' · '+(r.kind==='in'?'ورود':'خروج')+' ساعت '+atdHM(j.rec&&j.rec.at||r.at));toast((r.kind==='in'?'ورود ':'خروج ')+r.name+' ثبت شد ✓');ATP.rows=null}catch(er){toast(er.message,true)}await atrLoad();if(cur==='att')atpLoad()};
ACT.atrNo=d=>{const r=(ATR.L||[]).find(x=>x.n===+d.n);askConfirm('درخواست '+(r?r.name:'')+' رد شود؟ ورود یا خروجی ثبت نمی‌شود.','رد',async()=>{try{await api('/api/att/req/no',{n:+d.n});closeSheet();toast('رد شد');}catch(er){toast(er.message,true)}setTimeout(ACT.atrOpen,380)})};

/* ---------- v123.3 اول برنامه: ثبت ورود (صاحب اپ: «ساعت ۹ که بچه‌ها می‌رسند و اپ را باز می‌کنند، اولین چیز ثبت حضور خودشان باشد؛
   بعد از قفل ظهر هم دوباره بخواهد») ----------
   سرور می‌گوید need (از آخرین باز شدن هیچ ثبتی نیست و الان داخل نیست؛ مدیر فقط اگر داخل بازه‌ای است). صفحه تمام‌قد #atg با همان
   بخش‌های پنجره حضور (atdStatH/atdLocH/atdBtnH، شناسه‌های atdS/atdL/atdB)؛ «بعداً» تا باز شدن بعدی، مگر cfg.must (فقط وقتی مکان‌یاب دارد) */
// v133.4 خواسته صاحب اپ، مجوز درخواست را قبل از نمایش نیز بررسی کن.
function atgOk(){const c=ATD.cfg;return !!(ME&&TOKEN&&ATD.need&&!ATD.skip&&c?.on&&c.ask!==false&&c.lat!=null&&secOk('x:attAsk')&&!WH.off&&!$('whl'))}
function atgCheck(){if(atgOk())atgShow();else if($('atg')&&!ATD.need)atgClose(1)}
const atgHi=()=>{const h=new Date(Date.now()+(ATD.t||0)).getHours();return h<12?'صبح بخیر':h<16?'ظهر بخیر':h<19?'عصر بخیر':'شب بخیر'};
function atgHTML(){const c=ATD.cfg||{},must=c.must&&atdGeoOk(),fn=String((ME&&ME.name)||'').split(/\s+/)[0]||'';
  return `<div class="atg-c"><div class="atg-hi"><small>${esc(dates(todayISO()).wd)}، ${esc(dates(todayISO()).fa)}</small><b>${atgHi()}${fn?'، '+esc(fn):''}</b><span>اول ورود خودتان را به ${esc(c.nm||'مغازه')} ثبت کنید</span></div>
   <div class="atd atg-b" id="atdS">${atdStatH()}<div id="atdL">${atdLocH()}</div><div id="atdB">${atdBtnH()}</div><div id="atdR">${atdReqH()}</div></div>
   <div class="atg-f">${must?`<p>تا ورود ثبت نشود، برنامه باز نمی‌شود. بیرون از ${esc(c.nm||'مغازه')} هستید یا مکان‌یاب کار نمی‌کند؟ «درخواست اجازه از مدیر» را بزنید.</p><button type="button" class="atg-l" data-act="atgRe">${ic('refresh')}<span>دوباره بررسی</span></button>`:`<button type="button" class="atg-l" data-act="atgLater"><span>بعداً</span></button>`}</div></div>`}
function atgShow(){let G=$('atg');if(G)return;try{closeSheet()}catch(e){}G=document.createElement('div');G.id='atg';G.className='atg';G.setAttribute('role','dialog');G.setAttribute('aria-modal','true');G.innerHTML=atgHTML();document.body.appendChild(G);
  document.documentElement.classList.add('atgon');ATD.asked=0;atdWatch(true);atdTicker()}
function atgClose(ok){const G=$('atg');if(!G)return;document.documentElement.classList.remove('atgon');atdWatch(false);clearInterval(ATD.tk);
  if(ok&&!RM()&&G.animate){G.classList.add('ok');G.animate([{opacity:1},{opacity:0,transform:'scale(1.04)'}],{duration:380,delay:250,easing:'ease-in',fill:'forwards'}).onfinish=()=>G.remove()}else G.remove()}
ACT.atgLater=()=>{ATD.skip=true;atgClose()};
// v133.4 خواسته صاحب اپ، پیش از درخواست مجدد موقعیت، فعال بودن درخواست ورود را بررسی کن.
ACT.atgRe=async()=>{const j=await atdPull();if(!j)toast('اتصال به سرور برقرار نشد',true);else if(!ATD.need)toast(atdIn()?'ورود شما ثبت شده است ✓':'درخواست ثبت ورود غیرفعال است');else if(!atdPosOk())ACT.atdRetry()};
/* ---------- صفحه مدیر: تنظیم موقعیت و گزارش حضور ---------- */
FULLP.add('att');SLIDEP.add('att');TITLES.att='حضور و غیاب';PARENT.att='home';
const ATP={rows:null,users:[],pr:'td',sel:null,ld:0,geo:0};
function atpRange(){const t=todayISO();if(ATP.pr==='yd'){const y=isoAdd(t,-1);return [y,y]}if(ATP.pr==='wk'){let d=t;for(let i=0;i<7&&new Date(d+'T12:00:00').getDay()!==6;i++)d=isoAdd(d,-1);return [d,t]}if(ATP.pr==='m'){const j=g2j(t);return [j2g(j[0],j[1],1),t]}return [t,t]}
async function atpLoad(){const [f,t]=atpRange();ATP.ld=1;try{const [j]=await Promise.all([api('/api/att/list?from='+f+'&to='+t),atdPull()]);ATP.rows=j.rows;ATP.users=j.users}catch(e){toast(e.message,true);ATP.rows=ATP.rows||[]}ATP.ld=0;if(cur==='att')render()}
ACT.atdPage=()=>{const me=typeof CD!=='undefined'&&CD.open&&CD.k==='me'&&!CD.sub;closeSheet();ATP.rows=null;if(me){if(!MESUB.has(cur))meRet=cur;meSubGo('att')}else go('att')};
function atpDays(){const M=new Map();for(const r of ATP.rows||[]){const k=r.day+'|'+r.uid;(M.get(k)||M.set(k,{day:r.day,uid:r.uid,name:r.name,L:[]}).get(k)).L.push(r)}
  return [...M.values()].map(o=>{let tot=0,open=null,first=null,last=null;for(const r of o.L){const t=Date.parse(r.at);if(r.kind==='in'){open=t;if(first==null)first=r}else{last=r;if(open!=null){tot+=t-open;open=null}}}
    return {...o,first,last,tot,open:open!=null?open:null}}).sort((a,b)=>b.day.localeCompare(a.day)||a.name.localeCompare(b.name))}
function vAtt(){if(!can('att'))return '<div class="card empty"><b>دسترسی «حضور و غیاب همه» برای حساب شما فعال نیست</b></div>';if(!ATP.rows&&!ATP.ld)atpLoad();const c=ATD.cfg||{};
  const cfg=`<div class="atp-c${c.on?' on':''}"><div class="atp-ch"><span class="atp-ic">${ic('pinL')}</span><div class="tx"><b>${c.on?'حضور و غیاب روشن است':'حضور و غیاب خاموش است'}</b><small>${c.lat!=null?'موقعیت '+esc(c.nm||'مغازه')+' تعیین شده · شعاع '+toFa(String(c.r||80))+' متر':'موقعیت مغازه هنوز تعیین نشده'}</small></div><label class="sw"><input type="checkbox" data-atpon ${c.on?'checked':''}><span class="tr"></span></label></div>
    ${ATP.geoErr?`<div class="atd-loc bad" role="status"><div class="tx"><b>${ATP.geoErr==='deny'?'اجازه مکان‌یاب داده نشده':'موقعیت دریافت نشد'}</b><small>${ATP.geoErr==='deny'?atdHelp():'مکان‌یاب گوشی را روشن کنید و دوباره تلاش کنید.'}</small></div></div>`:''}
    <button type="button" class="atp-here" data-act="atpHere"${ATP.geo?' disabled':''}>${ic('pinL')}<span>${ATP.geo?'در حال خواندن موقعیت…':ATP.geoErr?'تلاش دوباره برای موقعیت مغازه':c.lat!=null?'جابه‌جا کردن: همین‌جا که هستم = مغازه':'همین‌جا که هستم = مغازه'}</span></button>
    <div class="atp-rl">شعاع محدوده</div><div class="atp-r">${[30,50,80,120,200,400].map(r=>`<button type="button" class="${(c.r||80)===r?'on':''}" data-act="atpR" data-v="${r}">${toFa(String(r))} متر</button>`).join('')}</div>
    <label class="atp-sw"><span class="tx"><b>اول برنامه، ثبت ورود را بخواهد</b><small>صبح و بعد از هر قفل ساعت کاری (مثلاً ساعت ۱۶)، اولین صفحه برای همکاران ثبت ورود است</small></span><input type="checkbox" data-atpk="ask"${c.ask!==false?' checked':''}><span class="us2tg"></span></label>
    <label class="atp-sw"><span class="tx"><b>تا ورود ثبت نشده، برنامه باز نشود</b><small>دکمه «بعداً» نمی‌آید؛ اگر مکان‌یاب کسی کار نکند، از همین صفحه برایش دستی ثبت کنید</small></span><input type="checkbox" data-atpk="must"${c.must?' checked':''}${c.ask===false?' disabled':''}><span class="us2tg"></span></label></div>`;
  const D=ATP.rows?atpDays():[],seg=`<div class="seg rpseg2 atp-seg">${[['td','امروز'],['yd','دیروز'],['wk','این هفته'],['m','این ماه']].map(([v,l])=>`<button class="${ATP.pr===v?'on':''}" data-act="atpPr" data-v="${v}">${l}</button>`).join('')}</div>`;
  let body='';if(!ATP.rows)body='<div class="empty"><span class="spin"></span></div>';else if(!D.length)body=`<div class="atp-e">${ic('pinL')}<b>در این بازه کسی ورود نزده</b></div>`;
  else{let lastDay='';for(const o of D){if(o.day!==lastDay){lastDay=o.day;const n=D.filter(x=>x.day===o.day).length;body+=`<div class="atp-dh"><b>${esc(dates(o.day).wd)}، ${esc(dates(o.day).fa)}</b><small>${toFa(String(n))} نفر</small></div>`}
    const u=ATP.users.find(x=>x.id===o.uid)||{name:o.name};body+=`<button type="button" class="atp-u${o.open!=null&&o.day!==todayISO()?' warn':''}" data-act="atpU" data-day="${o.day}" data-uid="${o.uid}"><span class="whs-av">${u.av?`<img data-ik="${esc(u.av)}" alt="">`:''}${esc(userInit(u.name||o.name))}</span><span class="tx"><b>${esc(u.name||o.name)}</b><small>ورود ${atdHM(o.first&&o.first.at)}${o.last?' · خروج '+atdHM(o.last.at):o.open!=null?(o.day===todayISO()?' · هنوز داخل':' · خروج نزده'):''}${o.L.some(r=>r.man)?' · دستی':''}</small></span><em>${o.tot||o.open!=null?atdDur(0,o.tot+(o.open!=null&&o.day===todayISO()?Date.now()-o.open:0)):'—'}</em></button>`}}
  const sumU=ATP.rows&&ATP.pr!=='td'&&ATP.pr!=='yd'?(()=>{const M=new Map();for(const o of D){const s=M.get(o.uid)||{uid:o.uid,name:o.name,d:0,t:0};s.d+=1;s.t+=o.tot;M.set(o.uid,s)}return [...M.values()].sort((a,b)=>b.t-a.t).map(s=>`<div class="atp-s"><b>${esc(s.name)}</b><small>${toFa(String(s.d))} روز</small><em>${atdDur(0,s.t)}</em></div>`).join('')})():'';
  return `<div class="atp">${atrPageH()}${cfg}<div class="atp-h"><b>گزارش حضور</b><button type="button" class="atp-me" data-act="atdOpen">${ic('check')}<span>ثبت حضور خودم</span></button></div>${seg}${sumU?`<div class="atp-sm">${sumU}</div>`:''}<div class="atp-l">${body}</div></div>`}
const aAtt=()=>'';
document.addEventListener('change',async e=>{const t=e.target;if(!t||!t.matches||!t.matches('input[data-atpk]'))return;const k=t.dataset.atpk,v=t.checked;try{const j=await api('/api/att/cfg',{[k]:v});ATD.cfg=j.cfg;logA('edit','حضور و غیاب',(k==='ask'?'اول برنامه ثبت ورود: ':'ورود اجباری: ')+(v?'روشن':'خاموش'));toast('ذخیره شد ✓')}catch(er){t.checked=!v;toast(er.message,true)}if(cur==='att')render()});
document.addEventListener('change',async e=>{const t=e.target;if(!t||!t.matches||!t.matches('input[data-atpon]'))return;const on=t.checked;try{const j=await api('/api/att/cfg',{on});ATD.cfg=j.cfg;toast(on?'حضور و غیاب روشن شد ✓':'حضور و غیاب خاموش شد')}catch(er){t.checked=!on;toast(er.message,true)}if(cur==='att')render()});
ACT.atpPr=d=>{ATP.pr=d.v;ATP.rows=null;render()};
ACT.atpR=async d=>{try{const j=await api('/api/att/cfg',{r:+d.v});ATD.cfg=j.cfg;render()}catch(e){toast(e.message,true)}};
/* v128.1 خواسته صاحب اپ: بازیابی دکمه تنظیم اولیه حتی اگر مرورگر پاسخی ندهد */ ACT.atpHere=()=>{if(ATP.geo)return;if(!navigator.geolocation||!atdGeoOk()){toast('این گوشی یا مرورگر مکان‌یاب ندارد',true);return}ATP.geoErr='';ATP.geo=1;render();
  let active=true;
  const fail=e=>{if(!active)return;active=false;clearTimeout(timer);ATP.geo=0;ATP.geoErr=e&&e.code===1?'deny':'fail';if(cur==='att')render()};
  const timer=setTimeout(fail,25000);
  try{navigator.geolocation.getCurrentPosition(p=>{if(!active)return;active=false;clearTimeout(timer);ATP.geo=0;if(cur!=='att')return;const a=Math.round(p.coords.accuracy||0);render();
    askConfirm({html:`<b>موقعیت فعلی شما موقعیت مغازه شود؟</b><br><small>دقت ${toFa(String(a))} متر${a>60?' — کم است؛ بهتر است کمی صبر کنید یا کنار پنجره بروید':''}</small>`},'بله، همین‌جا',async()=>{try{const j=await api('/api/att/cfg',{lat:p.coords.latitude,lng:p.coords.longitude,on:true});ATD.cfg=j.cfg;logA('edit','موقعیت مغازه برای حضور و غیاب','شعاع '+j.cfg.r+' متر');closeSheet();toast('موقعیت مغازه ثبت شد ✓');render()}catch(e){toast(e.message,true)}})},
    fail,{enableHighAccuracy:true,timeout:20000,maximumAge:0})}catch(e){fail(e)}};
ACT.atpU=d=>{const L=(ATP.rows||[]).filter(r=>r.day===d.day&&r.uid===+d.uid),u=ATP.users.find(x=>x.id===+d.uid)||{name:(L[0]||{}).name||''};ATP.sel={day:d.day,uid:+d.uid};
  sheet(`<div class="sh-h"><div><b>${esc(u.name)}</b><small class="shsub">${esc(dates(d.day).wd)}، ${esc(dates(d.day).fa)}</small></div></div><div class="atd">
   <div class="atd-lg">${L.map(r=>`<div class="atd-r ${r.kind}"><i>${ic(r.kind==='in'?'check':'door')}</i><b>${r.kind==='in'?'ورود':'خروج'}</b><span>${atdHM(r.at)}</span><small>${r.by==='ساعت کاری'?'خودکار · شروع ساعت بسته':r.man?'دستی · '+esc(r.by||'')+(r.note?' · '+esc(r.note):''):r.dist!=null?toFa(String(r.dist))+' متر'+(r.acc!=null?' · دقت '+toFa(String(r.acc)):''):''}</small><button type="button" class="atd-x" data-act="atpDel" data-n="${r.n}" aria-label="حذف">${ic('trash')}</button></div>`).join('')}</div>
   <div class="atd-mh">ثبت دستی (مثلاً خروج فراموش‌شده)</div><div class="atd-m"><span class="atd-mk"><button type="button" class="on" data-act="atpMk" data-v="in">ورود</button><button type="button" data-act="atpMk" data-v="out">خروج</button></span><input type="time" id="atpT" value="${p2(new Date().getHours())}:${p2(new Date().getMinutes())}"><input id="atpN" placeholder="توضیح (اختیاری)" maxlength="80"></div>
   <button type="button" class="xgo" data-act="atpMan">${ic('check')}<span>ثبت دستی</span></button></div>`)};
ACT.atpMk=(d,e)=>{const b=e&&e.target&&e.target.closest('button');if(!b)return;b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))};
ACT.atpMan=async()=>{const S=ATP.sel;if(!S)return;const k=(document.querySelector('.atd-mk .on')||{}).dataset,t=($('atpT')||{}).value||'',m=/^(\d{1,2}):(\d{2})$/.exec(t);if(!m){toast('ساعت را بزنید',true);return}
  const at=new Date(S.day+'T'+p2(+m[1])+':'+m[2]+':00');try{await api('/api/att/man',{uid:S.uid,kind:k&&k.v==='out'?'out':'in',at:at.toISOString(),day:S.day,note:($('atpN')||{}).value||''});closeSheet();toast('ثبت شد ✓');ATP.rows=null;render()}catch(e){toast(e.message,true)}};
ACT.atpDel=d=>askConfirm('این ثبت حذف شود؟','حذف',async()=>{try{await api('/api/att/del',{n:+d.n});closeSheet();ATP.rows=null;render();toast('حذف شد')}catch(e){toast(e.message,true)}});
/* راه‌اندازی: ساعت کاری و حضور بعد از ورود، با هر همگام‌سازی اگر ۱۰ دقیقه گذشته، و هر بار که برنامه دوباره جلوی چشم می‌آید */
function staffTick(f){if(!TOKEN||!ME)return;const n=Date.now();if(!f&&n-(WH.pt||0)<10*60e3)return;WH.pt=n;whPull();atdPull()}
setTimeout(()=>staffTick(1),2500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&TOKEN&&ME&&(WH.off||Date.now()-(WH.pt||0)>60e3))staffTick(1)});
/* v123.2: کارمند فهرست کارهایی را که برایش روشن است گروه‌به‌گروه می‌بیند */
ACT.myPerms=()=>{if(!ME)return;const row=(on,tt,d,cl)=>`<div class="mypr${on?' on':''}${cl?' '+cl:''}"><span class="tx"><b>${tt}</b>${d?`<small>${d}</small>`:''}</span><span class="mypk">${on?ic('check'):'—'}</span></div>`,X=PXK();
  /* v124.0: نوار پایین = درخت زبانه‌ها و بخش‌های داخل هر کدام */
  const tree=()=>USDK.map(([n,i,t,k])=>{const on=!k||can(k),ch=PERMS.filter(x=>k&&x[4]===k),xs=X.filter(x=>x[3]===(k||n)&&!x[4]),rp=X.filter(x=>x[3]===(k||n)&&x[4]==='r');
    return `<div class="myt${on?'':' off'}">${row(on,`${ic(i)} ${t}`,k?'':'همیشه هست','myth')}${on?xs.map(([x,tt,d])=>row(secOk(x),tt,d,'sub')).join('')+ch.map(([c,tt,d])=>row(can(c),tt,d,'sub')).join('')+(n==='custs'&&can('cuEd')?`<div class="mypr sub myrp"><span class="tx"><b>حساب تازه‌ای که می‌سازید</b><small>${CUTY.map(z=>z[0]).filter(g=>cuAddOk(g)).join('، ')||'هیچ نوعی'}</small></span></div>`:'')+(rp.length?`<div class="mypr sub myrp"><span class="tx"><b>گزارش‌ها</b><small>${rp.filter(x=>secOk(x[0])).map(x=>esc(x[1])).join('، ')||'هیچ گزارشی'}</small></span></div>`:''):''}</div>`}).join('');
  sheet(`<div class="sh-h"><div><b>دسترسی‌های من</b><small class="shsub">برای تغییر، از مدیر بخواهید</small></div></div><div class="myp">${PGRP.map(([g,t,i])=>{const L=PERMS.filter(x=>x[3]===g&&!x[4]),n=L.filter(x=>can(x[0])).length;return `<div class="mypg"><div class="mypgh"><span class="us2gi">${ic(i)}</span><b>${t}</b>${g==='n'?'':`<em>${toFa(String(n))}/${toFa(String(L.length))}</em>`}</div>${g==='n'?tree():L.map(([k,tt,d])=>row(can(k),tt,d)).join('')}</div>`}).join('')}</div>`)};
