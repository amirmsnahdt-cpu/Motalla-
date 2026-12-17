/* ===== v72.8 (خواسته صاحب اپ، مثل منوی کناری اپ Claude): کشوی «حساب‌ها» در صفحه حساب مشتریان =====
   - با دکمه ≡ داخل جستجو، یا کشیدن از لبه راست صفحه (فقط گوشی) باز می‌شود؛ صفحه با انگشت کنار می‌رود و کشو از زیرش پیدا می‌شود.
   - بستن: زدن روی صفحه کنار رفته، کشیدن به راست (روی صفحه یا خود کشو)، Esc. سرعت کشیدن هم حساب می‌شود.
   - داخل کشو: همه حساب‌ها، گروه‌ها و «بدون گروه» با تعداد (زدن = فیلتر همان cuF.g)، «اخیر» = حساب‌هایی که تازه کار شده‌اند،
     پایین: کاربر و دکمه «حساب تازه». پیشرفت باز شدن یک عدد است (CD.p از ۰ تا ۱) که همه حرکت‌ها از آن ساخته می‌شوند. */
Object.assign(IC,{hamb:'<path d="M4 7h16M4 12h11M4 17h16"/>'});
const CD={p:0,open:false,W:300,drag:0,k:'cu',ok:''};
/* v73.5: دو کشو با یک موتور — 'cu' حساب‌ها (صفحه مشتریان)، 'me' حساب کاربری + همه تنظیمات (دکمه آواتار بالا، یا کشیدن از لبه در صفحه‌های اصلی) */
const cdKind=()=>cur==='custs'?'cu':!PARENT[cur]&&!(cur==='entry'&&editId)&&ME?'me':'';
const cdEl=()=>$('cdw');
function cdInit(){if(cdEl())return;const w=document.createElement('aside');w.id='cdw';w.className='cdw';w.setAttribute('aria-label','حساب‌ها');w.setAttribute('aria-hidden','true');document.body.appendChild(w);
  const sc=document.createElement('div');sc.id='cdsc';sc.className='cdsc';const app=$('app');if(app)app.appendChild(sc);
  const z=document.createElement('div');z.id='cdez';z.className='cdez';z.setAttribute('aria-hidden','true');document.body.appendChild(z);cdGest(w,sc,z)}
/* v101.2 (خواسته صاحب اپ: «تنظیمات با همین انیمیشن کل صفحه باز شود و با دکمه بک یا کشیدن برگردد»): کشوی «حساب کاربری» تمام‌عرض است
   (همان حرکت، صفحه کامل کنار می‌رود)؛ کشیدن به هر دو طرف روی خودش و دکمه برگشت گوشی/مرورگر آن را می‌بندد */
/* v122.4: پهنای ستون برنامه از خود #app (تبلت لمسی = تمام صفحه، کامپیوتر = ۵۶۰) */
const appW=()=>{const a=document.getElementById('app');return Math.min(innerWidth,(a&&a.offsetWidth)||560)};
const cdW=()=>CD.k==='me'?appW():Math.min(Math.round(innerWidth*.84),340);
/* v73.0 روانی مثل Claude: فقط transform و opacity سه عنصر (صفحه، کشو، پرده) و مستقیم روی همان عنصرها —
   نه متغیر روی html (که هر فریم کل صفحه را دوباره حساب می‌کرد)، نه گوشه/سایه متحرک. هنگام کشیدن هر فریم یک بار (rAF)؛
   رها کردن = ادامه با سرعت انگشت (مدت حرکت از فاصله باقی‌مانده و سرعت). */
const cdN=()=>[$('app'),cdEl(),$('cdsc')];
const CDE='cubic-bezier(.22,.95,.3,1)';
function cdPaint(p,dur){const [a,w,s]=cdN();if(!a||!w||!s)return;const W=CD.W,t=dur?`transform ${dur}ms ${CDE}`:'none';
  a.style.transition=t;a.style.transform=`translate3d(${(-p*W).toFixed(1)}px,0,0)`;
  w.style.transition=dur?`transform ${dur}ms ${CDE},opacity ${dur}ms ease-out`:'none';w.style.transform=`translate3d(${((1-p)*W*.28).toFixed(1)}px,0,0)`;w.style.opacity=(.3+.7*p).toFixed(3);
  s.style.transition=dur?`opacity ${dur}ms ease-out`:'none';s.style.opacity=p.toFixed(3);
  /* v124.6 (صاحب اپ، ویدیو اندروید: باز و بسته شدن پنجره روی تنظیمات لگ دارد): وقتی تنظیمات تمام‌عرض کامل باز است، صفحه زیرش (#app) دیده
     نمی‌شود؛ پنهانش می‌کنیم تا گوشی آن را نقاشی نکند — باز شدن پنجره (html.shopen سایه و گوشه #app را عوض می‌کرد) دیگر کل صفحه زیر را
     دوباره نقاشی نمی‌کند. با هر کشیدن/بستن (p<1) یا صفحه زیرمجموعه تنظیمات (CD.sub) همان لحظه دیده می‌شود. */
  clearTimeout(CD.vT);if(p>=1&&CD.k==='me'&&!CD.sub&&W>=innerWidth-2)CD.vT=setTimeout(()=>{if(CD.open&&CD.p!==0&&CD.k==='me'&&!CD.sub&&!CD.drag)a.style.visibility='hidden'},(dur||0)+60);else a.style.visibility=''}
/* محتوای تنظیمات فقط اگر واقعاً عوض شده از نو ساخته شود (و بعد از بسته شدن پنجره، بعد از انیمیشن بستن) */
function cdMeRe(ms){clearTimeout(CD.reT);const run=()=>{if(!(CD.open&&CD.k==='me'))return;const w=cdEl();if(!w)return;const h=cdHTML();if(h===CD.mh0)return;const S=w.querySelector('.cdsc2'),y=S?S.scrollTop:0;w.innerHTML=h;CD.mh0=h;const S2=w.querySelector('.cdsc2');if(S2)S2.scrollTop=y};if(ms)CD.reT=setTimeout(()=>{if(!$('ov')||$('ov').classList.contains('hide'))run()},ms);else run()}
let cdRaf=0;
/* p = پیشرفت (۰ بسته، ۱ باز)؛ anim = حرکت تا p (v = سرعت انگشت به پیکسل بر میلی‌ثانیه) */
function cdSet(p,anim,v){p=Math.max(0,Math.min(1,p));const d=Math.abs(p-CD.p);CD.p=p;
  if(!anim){if(!cdRaf)cdRaf=requestAnimationFrame(()=>{cdRaf=0;cdPaint(CD.p,0)});return}
  if(cdRaf){cancelAnimationFrame(cdRaf);cdRaf=0}
  const sp=Math.abs(v||0),dur=RM()?0:Math.round(Math.max(170,Math.min(440,sp>.3?d*CD.W/sp*1.6:120+320*d)));cdPaint(p,dur);return dur}
function cdOpen(v,k){cdInit();const w=cdEl(),h=document.documentElement;if(!w)return;if(!h.classList.contains('cdon')){const k2=k||cdKind();if(!k2||(k2==='cu'&&cur!=='custs'))return;if(CD.ok!==k2+cur){CD.k=k2;w.innerHTML=cdHTML()}CD.k=k2;CD.at=cur}CD.ok='';CD.W=cdW();w.style.width=CD.W+'px';w.dataset.k=CD.k;CD.open=true;
  if(!h.classList.contains('cdon')){cdPaint(0,0);h.classList.add('cdon');w.getBoundingClientRect()}w.setAttribute('aria-hidden','false');clearTimeout(CD.t);cdSet(1,true,v);
  const a=$(CD.k==='me'?'meB':'cuGb');if(a)a.setAttribute('aria-expanded','true')}
function cdClose(fast,v){const h=document.documentElement;if(!h.classList.contains('cdon'))return;CD.open=false;const dur=fast?0:cdSet(0,true,v);const w=cdEl();if(w)w.setAttribute('aria-hidden','true');const a=$('cuGb');if(a)a.setAttribute('aria-expanded','false');
  clearTimeout(CD.t);const done=()=>{if(CD.open)return;h.classList.remove('cdon');CD.p=0;const [ap]=cdN();if(ap){ap.style.transition='';ap.style.transform='';ap.style.visibility=''}cdPre()};if(fast){cdPaint(0,0);done()}else CD.t=setTimeout(done,(dur||0)+30)}
ACT.cuGMenu=()=>{if(document.documentElement.classList.contains('cdon')&&CD.open)cdClose();else cdOpen(0,'cu')};
ACT.cdClose=()=>cdClose();
function cdHTML(){if(CD.k==='me'){const h=meHTML();CD.mh0=h;return h}return cuDrHTML()}
/* کشوی «حساب کاربری»: پروفایل، همگام‌سازی و همه تنظیمات (همان vSettings) */
function meHTML(){return `<div class="cdh cdhp"><button class="cdsb cdbk" data-act="cdClose" aria-label="برگشت">${ic('back')}</button><b>تنظیمات</b></div><div class="cdsc2 cdme2">${vSettings()}</div>`}
// v131.7 خواسته صاحب اپ، شمارندهٔ گروه‌ها همان محدودهٔ جستجو و فیلتر مانده را دارد.
// v133.3 خواسته صاحب اپ، شمارندهٔ جستجو شامل قلک‌های پیدا شده است.
function cuDrHTML(){const G=groupsList(),A=CU().filter(cuSeen),{inB,jars}=cuFilterData(false),n=g=>inB.filter(c=>cuGOk(g,c,jars)).length,on=g=>(cuF.g||'')===g;
  const it=(g,l,i)=>`<button class="cdi${on(g)?' on':''}" data-act="cdG" data-g="${esc(g)}"><span class="cdic">${ic(i)}</span><span class="cdl">${l}</span>${g?gacDrL(g):''}<em>${fmt(n(g))}</em></button>`;
  // v133.1 خواسته صاحب اپ، دسترسی قلک از گروه ثابت خودش، جدا از حساب‌های اخیر عمومی
  const rec=A.filter(c=>c.grp!=='قلک'||cuF.g==='قلک').sort((a,b)=>String(b.lastAt||b.createdAt||'').localeCompare(String(a.lastAt||a.createdAt||''))).slice(0,12);
  return `<div class="cdh"><b>حساب‌ها</b><span class="cdhb">${can('debt')?`<button class="cdsb cdad" data-act="cdNew" aria-label="حساب تازه" title="حساب تازه">${ic('plus')}</button>`:''}<button class="cdsb" data-act="cdFind" aria-label="جستجو">${ic('search')}</button>${isAdmin()?`<button class="cdsb cdga" data-act="gacOpen" aria-label="دسترسی همکاران" title="دسترسی همکاران">${ic('shield')}</button>`:''}</span></div>
  <div class="cdsc2"><nav class="cdn">${it('','همه حساب‌ها','users')}${G.map(g=>it(g,esc(g),g==='قلک'?'qlk':'users')).join('')}${n('-')&&G.length?it('-','بدون گروه','user'):''}</nav>
  ${rec.length?`<div class="cdsh">اخیر</div><div class="cdr">${rec.map(c=>`<button class="cdi cdrc" data-act="cdCu" data-id="${c.id}"><span class="c6a cul cdav${c.av?' cav':''}" style="--h:${cuHue(c)}">${c.av?`<img data-ik="${esc(c.av)}" alt="">`:''}${esc(userInit(c.name))}</span><span class="cdl">${esc(cuName(c))}</span>${c.cno?`<em>${toFa(c.cno)}</em>`:''}${c.grp?`<small>${esc(c.grp)}</small>`:''}</button>`).join('')}</div>`:''}</div>
  <div class="cdf">${ME?`<button class="cdu" data-act="cdMe" aria-label="حساب کاربری"><span class="cdua${ME.av?' cav':''}">${meAvIn()}</span><span class="tx"><b>${esc(ME.name||ME.username)}</b><small><span class="sdot ${SY.state}"></span>${esc(ROLE[ME.role]||ME.role||'')} · <bdi dir="ltr">@${esc(ME.username)}</bdi></small></span><span class="cdug">${ic('gear')}</span></button>`:''}</div>`}
/* v73.9: کارت کاربر پایین کشوی حساب‌ها = همان‌جا کشو به «حساب کاربری» (تنظیمات) عوض می‌شود */
ACT.cdMe=()=>{const w=cdEl();if(!w||!CD.open)return;CD.k='me';CD.W=cdW();w.dataset.k='me';w.style.width=CD.W+'px';w.innerHTML=cdHTML();cdPaint(1,RM()?0:300);if(!RM()&&w.animate)w.animate([{opacity:.4},{opacity:1}],{duration:260,easing:'ease-out'})};
// v133.2 خواسته صاحب اپ، برگشت از گروهی که داخل کشو انتخاب شد، به همان کشو
ACT.cdG=d=>{
  const to=d.g||'',top=cuDrawerTop();
  if(top!=null&&cuF.g!==to)cuGroupPath.push({user:ME?.id,to,top,y:$('view').scrollTop,list:cuListState()});
  cuF.g=to;cuFRe();const w=cdEl();if(w)w.querySelectorAll('.cdi[data-g]').forEach(b=>b.classList.toggle('on',(b.dataset.g||'')===cuF.g));setTimeout(()=>cdClose(),RM()?0:120)};
// v133.2 خواسته صاحب اپ، برگشت از ردیف اخیر یا افزودن حساب، خود کشو را سر همان ردیف باز می‌کند
ACT.cdCu=d=>{const top=cuDrawerTop();cdClose(1);ACT.cuOpen({id:d.id});
  if(cur==='cust'&&cuTop()?.from==='custs')cuTop().drawer=top
};
/* v75.0 (خواسته صاحب اپ): «+ حساب تازه» بالای کشوی حساب‌ها، کنار جستجو (نه کنار جستجوی صفحه) */
/* v81.9 رفع باگ (خواسته صاحب اپ: «از پنجره کناری مشتری اضافه کنم این‌جوری می‌شود»): پنجره «نوع حساب تازه» جایش را از نوار جستجو می‌گیرد؛
   وقتی همان لحظه باز می‌شد صفحه هنوز ۳۲۸ پیکسل کنار رفته بود و پنجره بیرون از صفحه (سمت چپ) می‌نشست و فقط پس‌زمینه تار دیده می‌شد.
   حالا اول کشو کامل بسته و صفحه سر جایش برمی‌گردد، بعد پنجره باز می‌شود */
ACT.cdNew=()=>{const drawer=cuDrawerTop();cdClose();const go2=()=>{if(cur!=='custs'||CD.open||!$('ov').classList.contains('hide'))return;const ap=$('app');if(ap&&ap.style.transform&&!/\(0px/.test(ap.style.transform)){setTimeout(go2,60);return}ACT.cuNewQ({drawer})};setTimeout(go2,RM()?0:340)};
ACT.cdFind=()=>{cdClose();setTimeout(()=>{const q=$('cuq');if(q)q.focus()},RM()?0:300)};
/* لبه کشیدن فقط در صفحه حساب‌ها و وقتی پنجره‌ای باز نیست */
/* v73.0: محتوای کشو بعد از هر ساخت صفحه حساب‌ها در وقت آزاد آماده می‌شود تا باز شدن همان فریم اول راه بیفتد */
const cdPre=()=>{CD.ok='';const run=()=>{const w=cdEl(),k=cdKind();if(!w||!k||document.documentElement.classList.contains('cdon'))return;CD.k=k;w.innerHTML=cdHTML();CD.ok=k+cur};(window.requestIdleCallback||(f=>setTimeout(f,200)))(run,{timeout:1200})};
window.cdZ=()=>{const k=cdKind(),h=document.documentElement,on=h.classList.contains('cdon'),sh=!$('ov').classList.contains('hide');
  /* باز است: رفتن به صفحه دیگر یا باز شدن پنجره = بسته شدن فوری؛ ساخت دوباره همان صفحه (مثلاً عوض کردن ظاهر) = تازه شدن محتوای کشو */
  /* v114.9 (صاحب اپ: «صفحه تنظیمات وقتی پنجره‌ای از آن باز می‌شود باید سر جایش بماند و بعد از بستن پنجره به همین تنظیمات برگردیم»):
     کشوی تمام‌عرض تنظیمات ('me') با باز شدن پنجره بسته نمی‌شود؛ پنجره روی آن می‌آید (z-index پنجره بالاتر است) و بستنش همین‌جا برمی‌گرداند.
     فقط رفتن به صفحه دیگر آن را می‌بندد (صفحه‌های کاربران/پشتیبان/موجودی/تنظیمات فاکتور با meRet به تنظیمات برمی‌گردند) */
  if(on&&CD.sub){}else if(on){if((sh&&CD.k!=='me')||cur!==CD.at)cdClose(1);else if(sh){}else if(CD.open&&CD.k==='me')cdMeRe(0)}
  if(k&&!h.classList.contains('cdon')){cdInit();cdPre()}const z=$('cdez');if(z)z.classList.toggle('on',!!k&&!sh);
  /* پنجره‌ای که از تنظیمات باز شده بود بسته شد: محتوای تنظیمات تازه شود (مثلاً وضعیت قفل) */
  if(h.classList.contains('cdon')&&CD.open&&CD.k==='me'&&cur===CD.at){if(sh)CD.shw=1;else if(CD.shw){CD.shw=0;cdMeRe(420)}}};
function cdGest(w,sc,z){let g=null;
  const st=(e,mode)=>{if(e.touches.length!==1)return;const t=e.touches[0];CD.W=cdW();g={mode,x:t.clientX,y:t.clientY,p0:CD.p,lk:null,vx:0,lx:t.clientX,lt:e.timeStamp||performance.now()}};
  const mv=e=>{if(!g)return;const t=e.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y;
    if(!g.lk){if(Math.abs(dx)<7&&Math.abs(dy)<7)return;g.lk=Math.abs(dx)>Math.abs(dy)?'h':'v';if(g.lk==='v'){if(g.mode==='edge')g=null;return}
      clearTimeout(CD.t);CD.drag=1;if(g.mode==='edge'){cdInit();const w2=cdEl(),k2=cdKind();if(!k2){g=null;return}if(CD.ok!==k2+cur){CD.k=k2;w2.innerHTML=cdHTML();CD.ok=k2+cur}CD.k=k2;CD.at=cur;CD.W=cdW();w2.style.width=CD.W+'px';w2.dataset.k=k2;cdPaint(0,0);document.documentElement.classList.add('cdon')}
      /* حرکت از جای فعلی شروع شود (اگر وسط انیمیشن گرفته شد) */g.x=t.clientX;g.lx=t.clientX}
    if(g.lk!=='h')return;if(e.cancelable)e.preventDefault();const now=e.timeStamp||performance.now(),dt=Math.max(1,now-g.lt),iv=(t.clientX-g.lx)/dt;g.vx=g.vx*.4+iv*.6;g.lx=t.clientX;g.lt=now;
    /* صفحه به چپ می‌رود (dx منفی) = باز شدن */
    cdSet(g.p0-(g.mode==='drawer'&&CD.k==='me'&&g.p0>.99?Math.abs(dx):dx)/CD.W,false)};
  const end=e=>{if(!g)return;const z0=g;g=null;CD.drag=0;if(z0.lk==='h'&&z0.mode==='edge')CD.ok='';if(z0.lk!=='h'){if(z0.mode==='edge'&&!z0.lk){/* ضربه کوتاه روی لبه: به عنصر زیرش برسد */if(e&&e.cancelable)e.preventDefault();z.style.pointerEvents='none';const el=document.elementFromPoint(z0.x,z0.y);z.style.pointerEvents='';if(el){const b=el.closest(PRESS_SEL)||el;b.click()}}return}
    const v=z0.vx;/* سرعت: منفی = به چپ = باز */if(z0.mode==='drawer'&&CD.k==='me'&&z0.p0>.99){if(Math.abs(v)>.3||CD.p<.6)cdClose(0,Math.abs(v));else cdOpen(0);return}const open=v<-.3?true:v>.3?false:CD.p>.5;if(open)cdOpen(v);else cdClose(0,v)};
  z.addEventListener('touchstart',e=>{if(!cdKind())return;st(e,'edge')},{passive:true});
  sc.addEventListener('touchstart',e=>st(e,'scrim'),{passive:true});
  w.addEventListener('touchstart',e=>st(e,'drawer'),{passive:true});
  for(const el of [z,sc,w]){el.addEventListener('touchmove',mv,{passive:false});el.addEventListener('touchend',end,{passive:el!==z});el.addEventListener('touchcancel',end,{passive:true})}
  sc.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();cdClose()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&CD.open&&!CD.sub)cdClose()});
  addEventListener('resize',()=>{if(CD.open&&!CD.sub){CD.W=cdW();cdPaint(1,0)}})}
/* v116.5 (صاحب اپ، فیلم: «در صفحه تنظیمات از همین‌جا تغییر کند و از پایین بالا بیاید، نپرد بیرون و دوباره بیاید»):
   صفحه‌هایی که از کشوی تنظیمات باز می‌شوند (کاربران، پشتیبان‌ها، موجودی کالاها، تنظیمات فاکتور) دیگر کشو را نمی‌بندند:
   خود #app (که زیر کشو کنار رفته بود) روی تنظیمات از پایین بالا می‌آید (CD.sub، html.cdsub)؛ برگشت (دکمه، هر دو کشیدن، دکمه برگشت گوشی/مرورگر)
   همان صفحه را پایین/کنار می‌برد و تنظیمات همان‌جا که بود زیرش است — صفحه خانه وسطش دیده نمی‌شود و کشو دوباره باز نمی‌شود. */
const MESUB=new Set(['users','backups','stock','invset','phreq','chg','chats','att'])/* v123.7: پیام‌رسان و گزارش حضور هم از پایین روی تنظیمات */,MSE='cubic-bezier(.32,.72,0,1)';
/* v124.1 قانون ثابت صاحب اپ: هر صفحه‌ای که از تنظیمات باز می‌شود از پایین روی تنظیمات بالا می‌آید، نه از بغل — صفحه تازه‌ای هم که بعداً به تنظیمات اضافه شود خودش همین‌طور است (زبانه‌های نوار پایین مستثنا) */
const MEDOCK=new Set(['home','custs','banks','audit','reports']);
function meSubGo(n){
  // v133.7 خواسته صاحب اپ، هنگام برگشت به پشتیبان، مسیر تغییرکرده روی گوشی دیگر و نتیجهٔ ذخیرهٔ شبانه تازه شود.
  if(n==='backups'&&can('bkp')&&(BK||bkErr)&&!bkDbBusy&&!bkBusy)loadBk();
  const h=document.documentElement,ap=$('app'),me=ap&&h.classList.contains('cdon')&&CD.open&&CD.k==='me'&&!CD.sub;
  if(me&&n&&!MEDOCK.has(n))MESUB.add(n);
  if(!(me&&MESUB.has(n))){go(n);return}
  CD.sub=n;mssReset();MSS.re=null;clearTimeout(CD.t);clearTimeout(CD.vT);h.classList.add('cdsub');ap.style.visibility='';ap.style.transition='none';ap.style.transform='none';
  noAnim=true;navBack=true;go(n);
  if(!RM()&&ap.animate){const H=ap.offsetHeight||innerHeight;ap.animate([{transform:`translateY(${H}px)`},{transform:'none'}],{duration:460,easing:MSE})}}
function meSubClose(o){o=o||{};const h=document.documentElement,ap=$('app'),r=meRet&&meRet!==cur?meRet:(CD.at||'home');meRet=null;
  ['view','bar','act'].forEach(id=>{const e=$(id);if(e){e.style.transition='';e.style.transform='';e.style.opacity=''}});const v=$('view');if(v)v.classList.remove('edge','edgeback');
  const re=MSS.re;MSS.re=null;mssReset();let done=0;const fin=a=>{if(done)return;done=1;CD.sub=0;noAnim=true;navBack=true;go(r,!!o.pop);h.classList.remove('cdsub');cdPaint(1,0);if(a)a.cancel();
    /* v124.9: پنجره‌ای که از آن به صفحه رفته بودیم (مثلاً «آبشده شرطی») دوباره روی تنظیمات باز شود */if(re&&ACT[re.a])setTimeout(()=>{if(CD.open&&CD.k==='me'&&!CD.sub&&cur===r&&$('ov').classList.contains('hide'))try{ACT[re.a](re.d)}catch(e){}},90)};
  if(!ap||RM()||!ap.animate){fin();return}
  const H=ap.offsetHeight||innerHeight,Wd=ap.offsetWidth||innerWidth,K=o.side?[{transform:`translateX(${-(o.dx||0)}px)`},{transform:`translateX(${-Wd}px)`}]:[{transform:`translateY(${o.dy||0}px)`},{transform:`translateY(${H}px)`}];
  const a=ap.animate(K,{duration:o.side?340:420,easing:MSE,fill:'forwards'});a.onfinish=()=>fin(a);setTimeout(()=>fin(a),(o.side?340:420)+300)}
/* v124.9 (صاحب اپ، دو فیلم: «یک بار وارد موجودی کالا می‌روم و سندی از یک کالا را می‌بینم، دوباره بخواهم بروم نمی‌رود؛ اکثر بخش‌های تنظیمات قفل شده»؛
   «از هر جای تنظیمات که به سند یا جزئیات واریزی یا سند مشتری می‌روم، با برگشت به همان صفحه تنظیماتی که باز کرده بودم برگردم»).
   علت: صفحه زیرمجموعه تنظیمات (CD.sub) فقط وقتی تمام می‌شد که از خود همان صفحه برگردیم؛ رفتن از آن به سند/واریزی/حساب و برگشت از آن‌جا
   (برگشت معمول سند = حساب مشتری یا خانه) CD.sub را روشن جا می‌گذاشت — از آن به بعد هر ردیف تنظیمات فقط زیر کشو صفحه عوض می‌کرد و چیزی دیده نمی‌شد.
   حالا «جلسه تنظیمات» یک پشته دارد (MSS): هر رفتن به جلو از صفحه‌ای که از تنظیمات باز شده، حالت همان صفحه (مشتری، سند، واریزی، پدرها) را نگه می‌دارد
   و برگشت (دکمه، هر دو کشیدن، دکمه برگشت گوشی/مرورگر) قدم‌به‌قدم همان صفحه‌ها را برمی‌گرداند تا خود صفحه تنظیمات؛ جست‌وجو و جای اسکرول هم می‌ماند.
   رفتن از یک پنجره روی تنظیمات (مثلاً «آبشده شرطی» → سند) هم همین جلسه را شروع می‌کند و با برگشت، تنظیمات با همان پنجره دوباره باز می‌شود.
   رفتن به یک زبانه نوار پایین، بسته شدن کشو یا هر حالت ناجور دیگر جلسه را تمیز تمام می‌کند (دیگر هیچ‌وقت گیر نمی‌کند). */
let MSS=[];MSS.at=null;MSS.re=null;
/* صفحه‌های فرم (سند در حال نوشتن، سند بانکی، خرید دستی…) جای برگشت نیستند: بعد از ثبت، برگشت به صفحه پیش از آن‌هاست */
const MSSNP=new Set(['sell','bdoc','buy','bulk','entry']);
function mssKey(n){try{return n+'|'+(n==='inv'&&invV?invV.cu+':'+invV.tx:n==='cust'?String(custId):n==='ent'?String(entId):n==='bank'?String(bkId):n==='lday'?ldKey:n==='chat'&&typeof CHT!=='undefined'?CHT.open:'')}catch(e){return n}}
function mssSnap(){return {pg:cur,k:mssKey(cur),cu:custId,iv:invV?{...invV,fresh:false}:invV,e:entId,b:bkId,l:ldKey,P:{...PARENT},I:IVR.slice(),D:DST.slice(),ch:typeof CHT!=='undefined'?CHT.open:0}}
function mssReset(){MSS.length=0;MSS.at=null}
/* پایان جلسه بدون برگشت به تنظیمات (رفتن به زبانه نوار پایین یا حالت ناجور): کشو بی‌انیمیشن بسته می‌شود */
function mssEnd(){CD.sub=0;mssReset();MSS.re=null;document.documentElement.classList.remove('cdsub');if(CD.open)cdClose(1);else{const ap=$('app');if(ap){ap.style.transition='';ap.style.transform='';ap.style.visibility=''}}}
/* آخرین ردیف کشوی تنظیمات که زده شد و پنجره‌ای که باز کرد (برای باز کردن دوباره همان پنجره بعد از برگشت) */
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-act]');if(b&&b.closest('.cdw')){const d={...b.dataset};CD.ra={a:d.act,d,t:Date.now()}}},true);
{const _sh=sheet;sheet=function(){const r=_sh.apply(this,arguments);try{if(CD.open&&CD.k==='me'&&!CD.sub&&CD.ra&&Date.now()-CD.ra.t<2500)CD.shA=CD.ra}catch(e){}return r}}
{const _cs=closeSheet;closeSheet=function(){try{if(CD.open&&CD.k==='me'&&!CD.sub&&!$('ov').classList.contains('hide'))CD.shC=Date.now()}catch(e){}return _cs.apply(this,arguments)}}
/* از go() پیش از عوض شدن صفحه صدا زده می‌شود */
function mssNav(n){const h=document.documentElement;
  if(!CD.sub){/* شروع جلسه از خود تنظیمات (ردیف یا پنجره‌ای روی آن) به صفحه‌ای که زبانه نیست */
    if(n===cur||MEDOCK.has(n)||!CD.open||CD.k!=='me'||!h.classList.contains('cdon')||cur!==CD.at)return;
    const fromSh=!$('ov').classList.contains('hide')||(CD.shC&&Date.now()-CD.shC<900);MSS.re=fromSh&&CD.shA?CD.shA:null;mssReset();
    CD.sub=n;clearTimeout(CD.t);clearTimeout(CD.vT);h.classList.add('cdsub');const ap=$('app');if(ap){ap.style.visibility='';ap.style.transition='none';ap.style.transform='none'}
    noAnim=true;navBack=true;
    queueMicrotask(()=>{if(!ap||RM()||!ap.animate||CD.sub!==n)return;const H=ap.offsetHeight||innerHeight;ap.animate([{transform:`translateY(${H}px)`},{transform:'none'}],{duration:460,easing:MSE})});return}
  if(MEDOCK.has(n)){mssEnd();return}
  if(navBack)return;const at=MSS.at;if(!at||at.pg!==cur||MSSNP.has(cur))return;
  if(n===cur&&mssKey(n)===at.k)return;MSS.push(at);MSS.at=null}
/* برگشت یک قدم در جلسه تنظیمات */
function mssBack(o){o=o||{};const f=MSS.pop();MSS.at=null;
  custId=f.cu;invV=f.iv;entId=f.e;entEdit=false;eD=null;bkId=f.b;ldKey=f.l;Object.assign(PARENT,f.P);IVR=f.I;DST=f.D;if(f.ch&&typeof CHT!=='undefined')CHT.open=f.ch;
  if(FULLP.has(cur))pageLeave(f.pg,o);else{navBack=true;go(f.pg,!!o.pop)}}
/* بعد از هر رسم صفحه: حالت صفحه فعلی برای برگشت؛ جلسه‌ای که دیگر به تنظیمات راه ندارد تمام می‌شود */
{const _r=render;render=function(){const r=_r.apply(this,arguments);try{if(CD.sub){if(!CD.open||(cur!==CD.sub&&!MSS.length))mssEnd();else MSS.at=mssSnap()}}catch(e){}return r}}
