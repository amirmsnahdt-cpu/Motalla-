/* به‌روزرسانی خودکار: آخرین نسخه را مستقیم از GitHub می‌گیرد (بدون تأخیر کش githack) */
/* v78.9 امنیت: raw.githack.com دامنه‌ای مشترک بین همه صفحه‌های گیت‌هاب است؛ هر صفحه دیگری روی آن می‌تواند localStorage و
   IndexedDB را بخواند و عوض کند. در پیش‌نمایش همه‌چیز (ورود، داده، نسخه بعدی) فقط در حافظه همین زبانه (sessionStorage) می‌ماند.
   داده‌ای که از قبل در localStorage پیش‌نمایش مانده (از جمله تغییرهای همگام‌نشده) یک بار به این زبانه منتقل و بعد از آنجا پاک می‌شود. */
const PVW=location.hostname==='raw.githack.com';
const LS=(()=>{let L=null;try{L=window.localStorage}catch(e){}if(!PVW)return L;let S=null;try{S=window.sessionStorage;S.setItem('m_pvt','1');S.removeItem('m_pvt')}catch(e){S=null}if(!S)return L;
  try{if(L){const ks=[];for(let i=0;i<L.length;i++){const k=L.key(i);if(k&&k.startsWith('m_')&&k!=='m_theme')ks.push(k)}
    for(const k of ks){const v=L.getItem(k);if(/^m_app_next/.test(k)){L.removeItem(k);continue}let ok=false;try{if(S.getItem(k)===null)S.setItem(k,v);ok=true}catch(e){}if(ok)L.removeItem(k)}}}catch(e){}
  try{if(window.caches)caches.delete('motalla-upd')}catch(e){}return S})();

/* ---------- به‌روزرسانی: پیام داخل برنامه، با زدن به‌روز می‌شود ---------- */
let UPD=null,updT=0,UPDX=0,UPDXT=0;
/* v96.6 (خواسته صاحب اپ: «پیام به‌روزرسانی درست شود و مثل نوتیفیکیشن رد شود»): پیام دیگر روی نوار پایین (مانده سند) نمی‌نشیند؛ یک اعلان بالای صفحه است
   (#updn روی body). با × یا کشیدن به بالا/کنار رد می‌شود؛ تا ۳۰ دقیقه (یا نسخه تازه‌تر) دوباره نمی‌آید و از «تنظیمات › بررسی به‌روزرسانی» همیشه می‌شود به‌روز کرد. */
function updBar(){let el=document.getElementById('updn');const hid=UPD&&UPDX>=UPD.v&&Date.now()-UPDXT<30*60e3;if(!UPD||hid){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='updn';el.setAttribute('role','button');el.tabIndex=0;el.setAttribute('data-act','applyUpd');document.body.appendChild(el);updSwipe(el);/* v118.6: پیام «نسخه تازه» بعد از ۱۰ ثانیه خودش کنار می‌رود (نیم ساعت بعد دوباره یادآوری می‌شود) */clearTimeout(updBar.t);updBar.t=setTimeout(()=>{if(document.getElementById('updn'))updHide()},10000)}
  el.innerHTML=`<span class="ui">${ic('refresh')}</span><span class="tx"><b>نسخه جدید آماده است</b><small>نسخه ${toFa(UPD.v)} · برای رد کردن بکشید</small></span><span class="go">به‌روزرسانی</span><span class="ux" data-act="updX" role="button" aria-label="رد کردن پیام">×</span>`}
function updHide(tf){const el=document.getElementById('updn');UPDX=UPD?UPD.v:0;UPDXT=Date.now();if(!el)return;el.style.transition='transform .24s ease-in,opacity .24s';el.style.transform=tf||'translateY(-140%)';el.style.opacity='0';setTimeout(()=>el.remove(),250)}
function updSwipe(el){let x0=0,y0=0,dx=0,dy=0,on=false,ax='';
  el.addEventListener('touchstart',e=>{const t=e.touches[0];x0=t.clientX;y0=t.clientY;dx=dy=0;ax='';on=true;el.style.transition='none';el.style.animation='none'},{passive:true});
  el.addEventListener('touchmove',e=>{if(!on)return;const t=e.touches[0];dx=t.clientX-x0;dy=t.clientY-y0;if(!ax&&(Math.abs(dx)>8||Math.abs(dy)>8))ax=Math.abs(dx)>Math.abs(dy)?'x':'y';if(!ax)return;el._sw=Date.now();
    if(ax==='x'){el.style.transform='translateX('+dx+'px)';el.style.opacity=String(Math.max(.25,1-Math.abs(dx)/260))}else{const y=Math.min(dy,14);el.style.transform='translateY('+y+'px)';el.style.opacity=String(Math.max(.25,1+Math.min(0,y)/120))}},{passive:true});
  const end=()=>{if(!on)return;on=false;if(ax==='x'&&Math.abs(dx)>80){updHide('translateX('+(dx>0?120:-120)+'%)');return}if(ax==='y'&&dy<-28){updHide();return}el.style.transition='transform .28s cubic-bezier(.2,.9,.3,1.2),opacity .2s';el.style.transform='';el.style.opacity=''};
  el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);
  el.addEventListener('click',e=>{if(Date.now()-(el._sw||0)<400){e.stopPropagation();e.preventDefault()}},true)}
function updFound(v){if(!(v>APP_V)||(UPD&&UPD.v>=v))return;UPD={v};try{updBar()}catch(e){setTimeout(updBar,500)}}
function stashUpdate(h,nv){
  /* v78.9: فقط در حافظه همین زبانه (sessionStorage)؛ صفحه‌های دیگر githack نمی‌توانند نسخه بعدی را عوض کنند */
  try{LS.removeItem('m_app_next');LS.setItem('m_app_next',h);LS.setItem('m_app_next_v',String(nv));return Promise.resolve(true)}
  catch(e){try{LS.removeItem('m_app_next');LS.removeItem('m_app_next_v')}catch(_){}return Promise.resolve(false)}}
function checkUpdate(force){if(!force&&Date.now()-updT<60e3)return;updT=Date.now();if(UPD)try{updBar()}catch(e){}
  if(location.hostname==='raw.githack.com'){
    fetch('https://api.github.com/repos/'+REPO+'/commits/main',{cache:'no-store',headers:{Accept:'application/vnd.github+json'}}).then(r=>r.ok?r.json():null).then(j=>{const sha=j&&j.sha;if(!sha||!/^[0-9a-f]{40}$/.test(sha))return null;
      return fetch('https://raw.githack.com/'+REPO+'/'+sha+'/index.html',{cache:'no-store'}).then(r=>r.ok?r.text():null).then(h=>h&&h.replace(/(src|href)="(app\.js|styles\.css|apple-touch-icon\.png|icon-192\.png|logo-stamp\.png)/g,'$1="https://raw.githack.com/'+REPO+'/'+sha+'/$2'))}).then(h=>{if(!h||h.indexOf('</html>')<0)return;const m=h.match(/const APP_V=(\d+(?:\.\d+)?)/),nv=m?+m[1]:0;
      if(nv>APP_V)return stashUpdate(h,nv).then(()=>updFound(nv))}).catch(()=>{})}
  else if(location.protocol==='https:'){fetch('/api/status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&+j.v>APP_V)updFound(+j.v)}).catch(()=>{})}}
function applyUpd(){try{toast('در حال به‌روزرسانی…')}catch(e){}const r=()=>location.reload();
  if(location.hostname==='raw.githack.com'){setTimeout(r,150);return}
  try{navigator.serviceWorker.getRegistration().then(g=>g&&g.update()).catch(()=>{}).finally(()=>setTimeout(r,300))}catch(e){setTimeout(r,300)}}
setTimeout(()=>checkUpdate(true),1500);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpdate(false)});
setInterval(()=>{if(document.visibilityState==='visible')checkUpdate(false)},60e3);
window.addEventListener('pageshow',()=>checkUpdate(false));window.addEventListener('focus',()=>checkUpdate(false));window.addEventListener('online',()=>checkUpdate(true));
/* بعد از به‌روز شدن، یک پیام کوتاه نشان بده تا کاربر بداند نسخه جدید آمده */
setTimeout(()=>{try{const last=+LS.getItem('m_seen_v')||0;if(last&&APP_V>last)toast('برنامه به نسخه '+toFa(APP_V)+' به‌روز شد ✓');LS.setItem('m_seen_v',String(APP_V))}catch(e){}},1200);
(()=>{const V=()=>document.getElementById('view');const ws=window.scrollTo.bind(window);
  Object.defineProperty(window,'scrollY',{configurable:true,get:()=>{const v=V();return v?v.scrollTop:0}});
  window.scrollTo=function(a,b){const v=V();if(!v)return ws(a,b);if(typeof a==='object')v.scrollTo(a);else v.scrollTop=b||0}})();
const FA='۰۱۲۳۴۵۶۷۸۹';
const toEn=s=>String(s).replace(/[۰-۹]/g,d=>FA.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
/* v120.9 (صاحب اپ: «شماره تماس در فاکتور با این فرمت: 0911-911-5670»): شماره تلفن روی چاپ = رقم انگلیسی با خط تیره.
   موبایل 4-3-4، تلفن ثابت با پیش‌شماره 3-4-4، تلفن هشت‌رقمی 4-4؛ +98/0098/98 به 0 برمی‌گردد؛ شماره ناشناخته همان‌طور که نوشته شده (با رقم انگلیسی).
   telH = HTML: هر شماره در یک bdi چپ‌به‌راست (وگرنه در متن فارسی تکه‌ها جابه‌جا خوانده می‌شوند)، چند شماره با «،» */
function telFmt(s){const s0=toEn(String(s||'')).trim();let d=s0.replace(/[^\d+]/g,'');
  if(/^(\+98|0098)9\d{9}$/.test(d))d='0'+d.slice(-10);else if(/^989\d{9}$/.test(d))d='0'+d.slice(2);else if(/^9\d{9}$/.test(d))d='0'+d;
  if(/^09\d{9}$/.test(d))return d.slice(0,4)+'-'+d.slice(4,7)+'-'+d.slice(7);
  if(/^0[1-8]\d{9}$/.test(d))return d.slice(0,3)+'-'+d.slice(3,7)+'-'+d.slice(7);
  if(/^\d{8}$/.test(d))return d.slice(0,4)+'-'+d.slice(4);
  return s0}
const telOk=t=>/^\d{3,4}-\d{3,4}(-\d{4})?$/.test(t);
const telL=s=>String(s||'').split(/\s*(?:[,،/|;]|\sو\s|\s-\s)\s*/).flatMap(p=>{const t=telFmt(p);if(telOk(t)||!/\s/.test(p.trim()))return [t];const w=p.trim().split(/\s+/).map(telFmt);return w.every(telOk)?w:[t]}).filter(Boolean);
const telH=s=>telL(s).map(t=>'<bdi dir="ltr">'+esc(t)+'</bdi>').join('، ');
const toFa=s=>String(s).replace(/\d/g,d=>FA[d]);
const fmt=n=>toFa(Number(n||0).toLocaleString('en-US'));
/* v61.56 (خواسته صاحب اپ): عدد مبلغ هر چه بزرگ‌تر شود در قاب خودش جا می‌شود و بیرون نمی‌زند.
   fitW = چند درصد عرض قاب برای هر «em» قلم؛ از تعداد رقم و جداکننده‌ها حساب می‌شود (رقم ۱، ویرگول و نقطه کمتر).
   CSS: font-size:min(بیشینه, calc(var(--fw)*1cqi)) داخل عنصری با container-type:inline-size */
const fitW=s=>{const t=String(s==null?'':s).replace(/<[^>]*>/g,'');let u=0;for(const ch of t)u+=/[0-9۰-۹]/.test(ch)?1:/[,٬.٫:\s]/.test(ch)?.4:.8;return Math.round(100/(Math.max(5,u)*.7)*10)/10},fitS=s=>` style="--fw:${fitW(s)}"`;
const num=s=>parseInt(toEn(s).replace(/\D/g,''),10)||0;
// v137.1 پسوند مستقل شناسهٔ هر عکس و زبانه، با الفبای سازگار با شناسه‌های قبلی
const localKeySuffix=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clean=s=>s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200e\u200f]/gu,'').replace(/\s+/g,' ').trim();
const $=id=>document.getElementById(id);
const p2=n=>String(n).padStart(2,'0');
const BANKS={'010':'مرکزی','011':'صنعت و معدن','012':'ملت','013':'رفاه','014':'مسکن','015':'سپه','016':'کشاورزی','017':'ملی','018':'تجارت','019':'صادرات','020':'توسعه صادرات','021':'پست بانک','022':'توسعه تعاون','051':'موسسه توسعه','053':'کارآفرین','054':'پارسیان','055':'اقتصاد نوین','056':'سامان','057':'پاسارگاد','058':'سرمایه','059':'سینا','060':'مهر ایران','061':'شهر','062':'آینده','063':'انصار','064':'گردشگری','065':'حکمت','066':'دی','069':'ایران زمین','070':'رسالت','073':'مهر'};
const ALIAS={'بلو':'سامان','مهرایران':'مهر','پستبانک':'پست'};
const canon=s=>{s=String(s||'').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/بانک|\s|\u200c/g,'');return ALIAS[s]||s};
const BANKOPTS=[...new Set(Object.values(BANKS).concat(['بلو']))];
const ibanFmt=i=>/^IR\d{24}$/.test(i);
/* v116.1: رقم کنترلی شبای واقعی همیشه ۰۲ تا ۹۸ است (۹۸ − باقی‌مانده)؛ ۰۰، ۰۱ و ۹۹ هیچ‌وقت ساخته نمی‌شوند — شبای «IR01…» که از عکس خوانده شد با همین رد می‌شود */
let ibanOk=i=>{if(!ibanFmt(i))return false;const cd=+i.slice(2,4);if(cd<2||cd>98)return false;const s=i.slice(4)+'1827'+i.slice(2,4);let r=0;for(const c of s)r=(r*10+ +c)%97;return r===1};
const ibanBank=i=>ibanFmt(i)?BANKS[i.slice(4,7)]||'':'';
const BKC={'بلو':'#1f6fff','ملی':'#1d4f91','ملت':'#c8102e','صادرات':'#1f3a8a','تجارت':'#1660b8','سپه':'#e0a400','کشاورزی':'#1f8a3c','مسکن':'#e3731b','رفاه':'#1b7fa6','پاسارگاد':'#c9a000','سامان':'#1a5fb4','پارسیان':'#9b1b30','اقتصاد نوین':'#6b2c91','سینا':'#0e7c86','شهر':'#d0312d','آینده':'#ef7d00','رسالت':'#2e9e4f','مهر ایران':'#0f8f6f','دی':'#1d6fb8','پست بانک':'#2f7d32','کارآفرین':'#00788a','سرمایه':'#b8860b','ایران زمین':'#7a4b9d','گردشگری':'#0f6e8c','صنعت و معدن':'#355c7d','توسعه صادرات':'#2b5d8a','توسعه تعاون':'#3b8f5a','حکمت':'#5a6b7d','انصار':'#2c7a3f','مرکزی':'#33415c','مهر':'#0f8f6f','موسسه توسعه':'#5a6b7d'};
const BKL={'بلو':'Blu','ملی':'Melli','ملت':'Mellat','صادرات':'Saderat','تجارت':'Tejarat','سپه':'Sepah','کشاورزی':'Keshavarzi','مسکن':'Maskan','رفاه':'Refah','پاسارگاد':'Pasargad','سامان':'Saman','پارسیان':'Parsian','اقتصاد نوین':'Eghtesad_Novin','سینا':'Sina','شهر':'Shahr','آینده':'Ayandeh','رسالت':'Resalat','مهر ایران':'Mehr_Iran','مهر':'Mehr_Iran','دی':'Dey','پست بانک':'Postbank','کارآفرین':'Karafarin','سرمایه':'Sarmayeh','ایران زمین':'Iran_Zamin','گردشگری':'Gardeshgari','صنعت و معدن':'Sanat_Madan','توسعه صادرات':'Tosee_Saderat','توسعه تعاون':'Tosee_Taavon','حکمت':'Hekmat','انصار':'Ansar','مرکزی':'Bank_Markazi','موسسه توسعه':'Tosee','ملل':'Melall','کوثر':'Kosar','نور':'Noor','خاورمیانه':'Khavar_Mianeh','قوامین':'Ghavamin','کاسپین':'Caspian'};
function bankBadge(b,cls){b=String(b||'').replace(/^بانک\s*/,'').trim();if(!b)return '';const KK=Object.keys(BKC).concat(Object.keys(BKL)),k=KK.find(n=>n===b)||KK.find(n=>canon(n)===canon(b))||b/* v86.8: اول نام دقیق (بلو و سامان canon یکسان دارند) */,c=BKC[k]||'#64748b',t=k==='مهر ایران'?'مه':k==='ملی'?'ملی':k==='ملت'?'ملت':[...k][0],f=BKL[k];
  // v135.1 خواسته صاحب اپ، نام کامل پست‌بانک در نشان حساب.
  const title=esc(k==='پست بانک'?k:'بانک '+k);
  return f?`<img class="bkb bki${cls?' '+cls:''}" src="banks/${f}.svg" alt="${esc(k)}" title="${title}" loading="lazy" decoding="async" data-fb="${esc(t)}" data-fc="${esc(c)}" data-fx="${esc(cls||'')}">`:`<span class="bkb${cls?' '+cls:''}" style="--bc:${c}" title="${title}">${esc(t)}</span>`}
{const _ok=ibanOk,M=new Map();ibanOk=i=>{if(M.has(i))return M.get(i);const v=_ok(i);if(M.size>5000)M.clear();M.set(i,v);return v}}
/* شماره حساب از شبا: هر بانک قالب خودش را دارد؛ فقط قالب‌های مطمئن، وگرنه خالی (عدد غلط بدتر از نبودن است).
   شبا = IR + ۲ رقم کنترل + ۳ رقم کد بانک + ۱۹ رقم. ملت: ۰۰ + نوع + ۰۰۰۰۰۰ + ۱۰ رقم حساب (مثل 0120 0200 0000 2847 0858 60 ← 2847085860). */
const ACCT_RULE={'012':c=>/^00\d0{6}\d{10}$/.test(c)?c.slice(-10):''};
const acctOf=i=>{if(!ibanFmt(i))return '';const f=ACCT_RULE[i.slice(4,7)];return f?f(i.slice(7)):''};
const bankKey=e=>canon(ibanFmt(e.iban)?ibanBank(e.iban):e.bank);
const luhn=c=>{let s=0;for(let i=0;i<c.length;i++){let d=+c[c.length-1-i];if(i%2){d*=2;if(d>9)d-=9}s+=d}return s%10===0};
const dg=v=>toEn(v).toUpperCase().replace(/^\s*IR/,'').replace(/\D/g,'');
const grp4=d=>d.replace(/(\d{4})(?=\d)/g,'$1 ');
const ibanGroups=d=>{d=String(d||'').replace(/\D/g,'').slice(0,24);if(d.length<=2)return d;return d.slice(0,2)+' '+(d.slice(2).match(/.{1,4}/g)||[]).join(' ')};
const spans=a=>a.map(x=>`<span>${x}</span>`).join('');
const cpIb=d=>d?`<span class="cp ib" data-cp="${d}" title="لمس برای کپی">${spans(ibanGroups(d).split(' '))}</span>`:'—';
const cpCard=d=>d?`<span class="cp" data-cp="${d}" title="لمس برای کپی">${spans(d.match(/\d{1,4}/g)||[])}</span>`:'—';
const cpPlain=d=>d?`<span class="cp" data-cp="${d}" title="لمس برای کپی">${d}</span>`:'—';
const IC={x:'<path d="M6 6l12 12M18 6L6 18"/>',bank:'<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/>',back:'<path d="M9 5l7 7-7 7"/>',plus:'<path d="M12 5v14M5 12h14"/>',list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',split:'<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',chev:'<path d="M6 9l6 6 6-6"/>',check:'<path d="M5 13l4 4L19 7"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',trash:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',sort:'<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>',undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>',restore:'<path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8"/><path d="M3 3v5h5"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',paste:'<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1"/>',refresh:'<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>',open:'<path d="M14 4h6v6M20 4l-9 9M19 14v6H4V5h6"/>',debt:'<path d="M4 7h11a3 3 0 010 6H8"/><path d="M8 10l-3 3 3 3"/><path d="M20 17H9"/><path d="M17 14l3 3-3 3"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',track:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 12l2 2 4-4"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/>'};
// v131.3 خواسته صاحب اپ، تیک مشترک تأیید سند و انتخابگرها با کلاس sthok
const DOC_TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ck" d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
IC.birthday='<path d="M4 20v-8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8M2 20h20M4 14q2 3 4 0 2 3 4 0 2 3 4 0 2 3 4 0M8 10V7m4 3V6m4 4V7M8 4v-.5M12 3v-.5M16 4v-.5"/>';
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
/* v127.4 قانون صاحب اپ (حافظه طراحی): هر بخش یا کار برنامه = آیکون گرد کوچک + یک نام کوتاه زیرش (مثل اپ‌های بانکی)،
   بی توضیح بلند و بی کارت بزرگ. EQT = یک کاشی، EQG = شبکه کاشی‌ها (au = تعداد ستون خودکار به اندازه جا).
   s = یک خط ریز وضعیت زیر نام (مثلاً «خاموش»، «۱۲ از ۲۹»)، b = عدد کوچک روی آیکون، cls = رنگ (r قرمز، b آبی، g طلایی، a کهربایی، e سبز، v بنفش، t فیروزه‌ای، m خاکستری) */
const EQT=(act,ico,t,cls,x,s,b)=>`<button type="button" class="eqt ${cls||''}" data-act="${act}"${x||''}><i>${ic(IC[ico]?ico:'list')}${b?`<em class="eqb">${b}</em>`:''}</i><span>${t}</span>${s?(Array.isArray(s)?`<small class="${s[1]}">${s[0]}</small>`:`<small>${s}</small>`):''}</button>`;
const EQG=(T,cls)=>{T=(T||[]).filter(Boolean);return T.length?`<div class="eqg ${cls==null?'au':cls}">${T.join('')}</div>`:''};
/* v62.6: تماس مستقیم با لمس شماره (tel:) — آیفون و برنامه اندروید شماره‌گیر گوشی را باز می‌کنند */
/* v63.4 (خواسته صاحب اپ): شماره کپی‌شده از مخاطبین گوشی با +98 / 0098 / 98 می‌آید → به 0 تبدیل شود.
   فقط شماره کامل تبدیل می‌شود (۱۰ رقم بعد از 98)، تا تایپ عادی به‌هم نخورد؛ ۹۱۲… بدون صفر هم صفر می‌گیرد */
function phFix(v){const s=toEn(String(v==null?'':v)),d=s.replace(/\D/g,'');let m;
  if(/^\s*\+\s*98/.test(s.replace(/[^\d+\s]/g,'')))return '0'+d.replace(/^98/,'').replace(/^0+/,'');
  if((m=d.match(/^(?:00)?980?(9\d{9})$/)))return '0'+m[1];if(/^9\d{9}$/.test(d)&&!/^\D*0/.test(s))return '0'+d;return null}
const phShow=v=>{const f=phFix(v);return f==null?String(v==null?'':v):f};
/* همه کادرهای شماره تماس (inputmode=tel): پیش از پردازش خودِ کادر، +98 به 0 تبدیل می‌شود (فاز capture زودتر از oninput اجرا می‌شود) */
// v140.5 خواسته صاحب اپ، تلفن فرم حساب فقط یک بار در cuMobileInput قالب می‌گیرد.
document.addEventListener('input',e=>{const t=e.target;if(!t||t.id==='cuP'||t.tagName!=='INPUT'||(t.inputMode!=='tel'&&t.type!=='tel'))return;const f=phFix(t.value);if(f!=null&&f!==t.value){t.value=f;try{t.setSelectionRange(f.length,f.length)}catch(_){}}},true);
const telHref=p=>'tel:'+toEn(phShow(p)).replace(/[^\d+]/g,'');
const telA=(p,inner)=>`<a class="tel" href="${telHref(p)}" dir="ltr" aria-label="تماس با ${esc(String(p))}">${inner}</a>`;
/* کادر سبز تماس: شماره + آیکن تماس سمت چپ؛ با لمس، شماره‌گیر باز می‌شود */
const telP=(p,shown)=>`<a class="tel telp" href="${telHref(p)}" aria-label="تماس با ${esc(String(p))}"><span dir="ltr">${esc(shown==null?phShow(p):shown)}</span>${ic('tel')}</a>`;
const norm=s=>toEn(String(s==null?'':s)).toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک');
/* هایلایت متن با حفظ امنیت HTML */
function hl(text,q){const t=String(text==null?'':text);if(!q)return esc(t);const tn=norm(t),qn=norm(q);if(!qn)return esc(t);let out='',i=0,k;
  while((k=tn.indexOf(qn,i))>-1){out+=esc(t.slice(i,k))+'<mark>'+esc(t.slice(k,k+qn.length))+'</mark>';i=k+qn.length}return out+esc(t.slice(i))}
let toastAct=null;
function toast(m,bad,actLabel,actFn){const t=$('toast');toastAct=actFn||null;m=String(m||'').replace(/\s*✓\s*/g,' ').replace(/\s+—\s*$/,'').trim();
  const kind=bad?'bad':/(شد|ذخیره|ثبت|کپی|به‌روز|اضافه|آماده|تأیید)/.test(m)?'ok':'info',I={ok:'<path d="M5 13l4 4L19 7"/>',bad:'<path d="M12 7v6M12 17h.01"/>',info:'<path d="M12 11v6M12 7h.01"/>'}[kind];
  t.innerHTML=`<span class="ti"><svg viewBox="0 0 24 24" aria-hidden="true">${I}</svg></span><span class="tm">${esc(m)}</span>${actLabel?`<button data-act="toastAct">${esc(actLabel)}</button>`:''}`;
  /* v90.9 (خواسته صاحب اپ): پیام خطا = پنجره وسط صفحه به شکل «نوع حساب تازه» (errCard در 15zz-warn)؛ متن در #toast هم می‌ماند (بدون نمایش).
     خطای کارهای پس‌زمینه (همگام‌سازی و…) و خطای دکمه‌دار همان نوار قبلی است */
  if(bad&&!actLabel&&!window.__audbg&&typeof errCard==='function'){t.className='bad';clearTimeout(toast.t);errCard(m);return}
  t.style.display='';t.className='';void t.offsetWidth;t.className='show '+kind;clearTimeout(toast.t);toast.t=setTimeout(toastHide,actLabel?5200:bad?3400:2100)}
function toastHide(){const t=$('toast');if(!t)return;t.classList.remove('show');toastAct=null}
/* v90.9: خطای کارهای پس‌زمینه (همگام‌سازی، بارگذاری عکس، خواندن رسید) همان نوار کوچک می‌ماند — پنجره خطا فقط جواب کار خود کاربر است */
function toastBg(m){window.__audbg=(window.__audbg||0)+1;try{toast(m,true)}finally{window.__audbg--}}
// v138.9 خواسته صاحب اپ، کشیدن از روی متن یا دکمهٔ اعلان در هر چهار جهت.
// اعلان‌ها لمس را به زیرشان عبور می‌دهند. فقط حرکتی که از مستطیل خود اعلان شروع شود گرفته می‌شود.
(()=>{
  const t=$('toast');if(!t)return;
  t.addEventListener('click',e=>{if(!e.target.closest('button'))toastHide()});
  function locate(p){
    // v140.1 خواسته صاحب اپ، کشیدن متن یا عکس فقط اعلان همین بررسی را می‌بندد.
    const receipt=p.target?.closest?.('#rcvp');
    for(const node of receipt?[receipt]:[t.classList.contains('show')&&t,$('ntp')]){
      if(!node)continue;
      const r=node.getBoundingClientRect();
      if(p.clientX>=r.left&&p.clientX<=r.right&&p.clientY>=r.top&&p.clientY<=r.bottom)
        return {node,first:node.firstChild,x:p.clientX,y:p.clientY}
    }
  }
  function drag(g,p){
    if(!g||g.done||Math.max(Math.abs(p.clientX-g.x),Math.abs(p.clientY-g.y))<14)return;
    g.done=true;
    if(g.node.isConnected&&(g.node.id==='rcvp'||g.node.firstChild===g.first)){
      if(g.node.id==='rcvp')g.node.dismiss();else if(g.node===t)toastHide();else ntHide(g.node,1)
    }
  }
  let finger,mouse;
  function move(e){
    if(!finger||e.touches.length!==1)return;
    drag(finger,e.touches[0]);
    if(finger.done&&e.cancelable)e.preventDefault();
    e.stopPropagation()
  }
  function end(e){
    if(!finger)return;
    if(e.type==='touchend'&&e.changedTouches.length)drag(finger,e.changedTouches[0]);
    if(finger.done&&e.cancelable)e.preventDefault();
    finger=null;document.removeEventListener('touchmove',move,true)
  }
  document.addEventListener('touchstart',e=>{
    if(finger)end(e);
    mouse=null;
    if(e.touches.length!==1)return;
    finger=locate(e.touches[0]);if(!finger)return;
    e.stopPropagation();
    document.addEventListener('touchmove',move,{capture:true,passive:false})
  },{capture:true,passive:true});
  document.addEventListener('touchend',end,{capture:true,passive:false});
  document.addEventListener('touchcancel',end,true);
  document.addEventListener('mousedown',e=>{mouse=e.button===0?locate(e):null;if(mouse&&!e.target.closest?.('input,textarea,select'))e.preventDefault()},true);
  document.addEventListener('mousemove',e=>{if(mouse&&e.buttons===1)drag(mouse,e)},true);
  document.addEventListener('mouseup',e=>{if(mouse)drag(mouse,e)},true);
  document.addEventListener('click',e=>{
    if(mouse?.done&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
    mouse=null
  },true)
})();
document.addEventListener('click',async e=>{if(e.target.closest&&e.target.closest('a.tel,a.kcall,.telp'))return;const c=e.target.closest&&e.target.closest('.cp,.kc');if(!c)return;const t=/^[\s+\d\u06F0-\u06F9()-]{12,20}$/.test(c.dataset.cp||'')&&phFix(c.dataset.cp)?phFix(c.dataset.cp):c.dataset.cp;/* v60.7: ردیف کپی‌شده: آیکن کپی همان‌جا به «✓ کپی شد» تبدیل می‌شود و بعد برمی‌گردد */c.classList.remove('cpok');void c.offsetWidth;c.classList.add('cpok');const k=c.querySelector('.kcp');if(k){if(!k._ic)k._ic=k.innerHTML;k.innerHTML=ic('check')+'<em>کپی شد</em>';clearTimeout(k._t);k._t=setTimeout(()=>{k.innerHTML=k._ic;c.classList.remove('cpok')},1500)}else setTimeout(()=>c.classList.remove('cpok'),900);try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}try{await navigator.clipboard.writeText(t);toast('کپی شد ✓ '+t)}catch(x){const r=document.createRange();r.selectNodeContents(c);const sl=window.getSelection();sl.removeAllRanges();sl.addRange(r);toast('انتخاب شد؛ دستی کپی کنید')}});
/* ============ ذخیره‌سازی ============ */
let storeOK=true;
let _vc=null,_vcE=null,_vcN=-1,_vcV=-1,_stm=null,_stmB=null,_stmN=-1,_stmV=-1;const memoClear=()=>{_vc=null;_stm=null;window.__gsc=null/* v90.9: موجودی کالاها (15zz) */;window.__opc=null/* v95.7: ردیف‌های باز حساب (15d) */;window.__abp=null/* v96.1: آبشده‌های موجود (15zz) */;window.__cwm=null/* v104.1: حواله‌های در انتظار تأیید (15s) */};
/* ---------- v99.1 «حالت سبک هنگام تایپ» (گزارش صاحب اپ با ویدیو: کیبورد اندروید با لگ کار می‌کند) ----------
   کشیدن هر ردیف فهرست روی صفحه گوشی میان‌رده چند میلی‌ثانیه وقت می‌برد و با کیبورد باز فقط چند ردیف اول دیده می‌شود. پس:
   • داخل خود رویداد تایپ هیچ کار سنگینی نیست؛ فهرست بعد از مکث کوتاه ساخته می‌شود (liteType)؛
   • آن ساخت «سبک» است (LITE.on): هر فهرست با liteCap فقط چند ردیف اولش را می‌سازد (شمارش‌ها و دکمه «N مورد دیگر» همان واقعی است)؛
   • اگر چیزی کوتاه شده بود (LITE.cut)، بعد از مکث بلندتر یا با کشیدن فهرست، همان run بدون سبک دوباره اجرا می‌شود (فهرست کامل). */
const LITE={on:0,cut:0,fill:null,t:0,at:0};
function liteCap(len,full,lite){if(!LITE.on)return full;const c=Math.min(full,lite);if(c<full&&len>c)LITE.cut=1;return c}
function liteType(inp,run,delay){clearTimeout(inp._t);clearTimeout(LITE.t);LITE.fill=null;
  inp._t=setTimeout(()=>{LITE.on=1;LITE.cut=0;try{run()}finally{LITE.on=0}LITE.at=performance.now();
    if(LITE.cut){const fill=()=>{clearTimeout(LITE.t);if(LITE.fill!==fill)return;LITE.fill=null;if(inp.isConnected)run()};LITE.fill=fill;LITE.t=setTimeout(fill,1200)}},delay==null?110:delay)}
/* کاری که خودش فهرست کامل را می‌سازد (دکمه «بیشتر»، Enter): ساخت کامل معوق لغو می‌شود؛ true = فهرست فعلی سبک بود */
const liteDone=()=>{clearTimeout(LITE.t);const f=!!LITE.fill;LITE.fill=null;return f};
document.addEventListener('scroll',()=>{if(LITE.fill&&performance.now()-LITE.at>350)LITE.fill()},{capture:true,passive:true});
/* v99.1: شماره نسخه داده هر کلید (با هر ذخیره یکی بالا می‌رود) — نمایه‌های جستجو (sxGet در 14) با آن می‌فهمند داده عوض شده یا نه */
const DVN={};
/* v122.7: شمارش عددها (count-up) روی دستگاه کند هر قاب کل فهرست را دوباره می‌چید (تبلت/گوشی ضعیف: قاب‌های ۱۰۰ms و پرش). اگر دو قاب شمارش کند بود (>48ms، قاب اول و دوم حساب نمی‌شود)، این دستگاه کند است و از آن به بعد عددها یک‌باره سر جایشان می‌نشینند */
let CUPS=0;try{const t=+(LS&&LS.getItem('m_cup'))||0;if(t&&Date.now()-t<12096e5){CUPS=2;document.documentElement.classList.add('lowfx')}}catch(e){}/* یادِ «دستگاه کند» دو هفته روی همین گوشی می‌ماند */
const cupOff=()=>CUPS>=2;function cupEnd(o,n){if(CUPS>=2)return true;const d=o.l?n-o.l:0;o.l=n;o.k=(o.k||0)+1;if(o.k>2&&d>48&&++CUPS>=2){document.documentElement.classList.add('lowfx');try{LS&&LS.setItem('m_cup',String(Date.now()))}catch(e){}}return CUPS>=2}
// v137.1 خواسته صاحب اپ، اطلاعات بانکی، سند و صف ارسال هرگز در تنظیمات متنی گوشی نوشته نشوند.
const BOOK_KEYS=new Set(['m_entries','m_sources','m_batches','m_creds','m_custs','m_trash','m_audit','m_drafts','m_vv','m_pend','m_svd','m_svp','m_held']);
const DRAFT_KEYS=new Set(['m_svd','m_svp','m_held']);
const KV={q:Promise.resolve(),n:0,hold:{},db:null,bad:new Set(),drafts:new Map(),pending:new Map(),key:null};
let KVF=[];
const stoMark=(k,ok)=>{if(ok)KV.bad.delete(k);else KV.bad.add(k);storeOK=!KV.bad.size};
const kvOk=()=>!PVW&&typeof indexedDB!=='undefined'&&!!globalThis.crypto?.subtle;
const ls={
  get(k,d){
    try{
      const v=LS.getItem(k);
      return v?JSON.parse(v):d
    }catch(e){storeOK=false;return d}
  },
  set(k,v){
    if(BOOK_KEYS.has(k))return ls.ledger(k,v);
    if(k!=='m_gl')memoClear();
    DVN[k]=(DVN[k]||0)+1;
    rawSet(k,v)
  }
};
function kvDb(){return KV.db||(KV.db=new Promise((res,rej)=>{try{const r=indexedDB.open('motalla_kv',1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('kv')}catch(e){}};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}).catch(e=>{KV.db=null;throw e}))}
// کلید غیرقابل‌استخراج مرورگر. دو زبانه حق بازنویسی کلید همدیگر را ندارند.
const KV_KEY='motalla:book-key:1';
function kvRead(db,k){
  return new Promise((ok,fail)=>{
    const r=db.transaction('kv').objectStore('kv').get(k);
    r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)
  })
}
async function kvKey(db,create){
  if(KV.key)return KV.key;
  const old=await kvRead(db,KV_KEY);
  if(old)return KV.key=old;
  if(!create)throw Error('کلید داده‌های محلی پیدا نشد');
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  try{
    await new Promise((ok,fail)=>{
      const tx=db.transaction('kv','readwrite');
      tx.oncomplete=ok;tx.onabort=()=>fail(tx.error);
      tx.objectStore('kv').add(key,KV_KEY)
    });
    return KV.key=key
  }catch(e){
    const other=await kvRead(db,KV_KEY);
    if(!other)throw e;
    return KV.key=other
  }
}
function kvParams(k,iv){return {name:'AES-GCM',iv,additionalData:new TextEncoder().encode('motalla:1:'+k)}}
async function kvCommit(rows){
  const db=await kvDb(),key=await kvKey(db,true),sealed=[];
  for(const [k,s] of rows){
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const data=await crypto.subtle.encrypt(kvParams(k,iv),key,new TextEncoder().encode(s));
    sealed.push([k,{v:1,iv,data}])
  }
  // رکوردها و صف ارسال همان نوبت با هم ثبت می‌شوند. نسخهٔ قبلی تا پایان تراکنش محفوظ است.
  await new Promise((ok,fail)=>{
    const t=db.transaction('kv','readwrite'),st=t.objectStore('kv');
    t.oncomplete=ok;t.onabort=()=>fail(t.error);
    try{for(const [k,v] of sealed)st.put(v,k)}catch(e){t.abort();fail(e)}
  });
  for(const [k] of rows){
    if(!KVF.includes(k))KVF.push(k);
    try{LS.removeItem(k);stoMark(k,true)}catch(e){stoMark(k,false)}
  }
}
// v137.1 خواسته صاحب اپ، خواندن هم‌زمان پیش‌نویس از حافظهٔ خودش و مستقل از دفتر و تنظیمات
// v137.1 فقط داده‌های فرم در حافظهٔ پیش‌نویس بمانند. ویرایش یک زبانه نباید نسخهٔ ذخیره‌شده را تغییر دهد.
function draftCopy(v){
  if(v===null||typeof v!=='object')return v;
  if(Array.isArray(v))return v.map(draftCopy);
  if(v instanceof Date)return v.toJSON();
  return Object.fromEntries(Object.entries(v).filter(([,n])=>n!==undefined&&typeof n!=='function').map(([k,n])=>[k,draftCopy(n)]))
}
const draftLS={
  get(k,d){
    if(!DRAFT_KEYS.has(k))throw Error('پیش‌نویس نامعتبر است');
    return KV.drafts.has(k)?draftCopy(KV.drafts.get(k)):d
  },
  set(k,v){
    if(!DRAFT_KEYS.has(k))throw Error('پیش‌نویس نامعتبر است');
    const s=JSON.stringify(v);
    delete KV.hold[k];
    DVN[k]=(DVN[k]||0)+1;
    KV.drafts.set(k,draftCopy(v));
    return kvPut(k,s)
  }
};
function kvPut(k,s){
  if(!BOOK_KEYS.has(k)||typeof s!=='string')throw Error('کلید ذخیره نامعتبر است');
  if(!kvOk()){stoMark(k,false);return false}
  const queued=KV.pending.size;
  KV.pending.set(k,s);
  if(queued)return true;
  KV.n++;
  KV.q=KV.q.then(async()=>{
    const rows=KV.pending;KV.pending=new Map();
    try{await kvCommit(rows)}
    catch(e){
      for(const key of rows.keys())stoMark(key,false);
      delete KV.hold.m_since;
      try{LS.setItem('m_since','0')}catch(_){}
      try{toast('ذخیره روی گوشی ناموفق بود. پیش از خروج، همگام‌سازی را بررسی کنید.',true)}catch(_){}
    }finally{
      KV.n--;
      if(!KV.n&&KV.hold.m_since!=null){const v=KV.hold.m_since;delete KV.hold.m_since;stoSet('m_since',v)}
    }
  });
  return true
}
function stoSet(k,s){
  if(BOOK_KEYS.has(k))throw Error('اطلاعات دفتر باید در حافظهٔ رمزدار ثبت شود');
  if(k==='m_since'){
    if(KV.n){KV.hold.m_since=s;return true}
    if([...KV.bad].some(x=>BOOK_KEYS.has(x)))s='0'
  }
  try{LS.setItem(k,s);stoMark(k,true);return true}catch(e){stoMark(k,false);return false}
}
async function kvLoad(){
  const db=await kvDb(),out={},migrate=new Map();
  const records=await Promise.all([...BOOK_KEYS].map(async k=>[k,await kvRead(db,k)]));
  const index=ls.get('m_kvf',[]);
  for(const [k,record] of records){
    const local=LS.getItem(k);
    let s;
    if(record!=null&&typeof record!=='string'){
      if(record.v!==1)throw Error('نسخهٔ ناشناختهٔ دادهٔ محلی');
      const buf=await crypto.subtle.decrypt(kvParams(k,record.iv),await kvKey(db,false),record.data);
      s=new TextDecoder().decode(buf)
    }else{
      s=(Array.isArray(index)&&index.includes(k)?record:null)??local??record;
      if(s==null)continue;
      migrate.set(k,s)
    }
    out[k]=JSON.parse(s);KVF.push(k);
    if(DRAFT_KEYS.has(k))KV.drafts.set(k,draftCopy(out[k]))
  }
  if(migrate.size)await kvCommit(migrate);
  // اگر پس از تراکنش موفق قبلی برنامه بسته شد، نسخهٔ متنی باقی‌مانده را پاک کن.
  for(const k of KVF)if(LS.getItem(k)!==null)LS.removeItem(k);
  LS.removeItem('m_kvf');
  return out
}
function rawSet(k,v){const s=JSON.stringify(v);if(s!==undefined)stoSet(k,s)}
const bookSet=(k,v)=>kvPut(k,JSON.stringify(v));
const isoAdd=(iso,n)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const todayISO=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const JM=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const GM=['January','February','March','April','May','June','July','August','September','October','November','December'];
function j2g(jy,jm,jd){jy+=1595;let days=-355668+(365*jy)+(~~(jy/33))*8+~~(((jy%33)+3)/4)+jd+((jm<7)?(jm-1)*31:((jm-7)*30)+186);let gy=400*~~(days/146097);days%=146097;
  if(days>36524){gy+=100*~~(--days/36524);days%=36524;if(days>=365)days++}gy+=4*~~(days/1461);days%=1461;if(days>365){gy+=~~((days-1)/365);days=(days-1)%365}
  let gd=days+1;const sal=[0,31,((gy%4==0&&gy%100!=0)||gy%400==0)?29:28,31,30,31,30,31,31,30,31,30,31];let gm=0;for(gm=0;gm<13&&gd>sal[gm];gm++)gd-=sal[gm];return[gy,gm,gd]}
const G2J_C=new Map();
function g2j(iso){const c=G2J_C.get(iso);if(c)return c.slice();const r=g2j0(iso);if(G2J_C.size>3000)G2J_C.clear();G2J_C.set(iso,r.slice());return r}
/* v122.7: سازنده‌های Intl یک بار ساخته می‌شوند (ساختن هر بار، روی تبلت کند لیست‌ها و صورت‌حساب را چند صد میلی‌ثانیه کند می‌کرد) */
let G2JF=null,DFEN=null,DFWD=null;
function g2j0(iso){let r;try{const o={};(G2JF||(G2JF=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{year:'numeric',month:'numeric',day:'numeric'}))).formatToParts(new Date(iso+'T12:00:00')).forEach(x=>o[x.type]=+x.value);r=[o.year||o.relatedYear,o.month,o.day]}catch(e){}
  if(r&&r.every(n=>n>0)&&r[0]>1200&&r[0]<1700)return r;
  const[gy,gm,gd]=iso.split('-').map(Number),gdm=[0,31,59,90,120,151,181,212,243,273,304,334],g2=gm>2?gy+1:gy;let days=355666+365*gy+~~((g2+3)/4)-~~((g2+99)/100)+~~((g2+399)/400)+gd+gdm[gm-1],jy=-1595+33*~~(days/12053);days%=12053;jy+=4*~~(days/1461);days%=1461;if(days>365){jy+=~~((days-1)/365);days=(days-1)%365}
  return days<186?[jy,1+~~(days/31),1+days%31]:[jy,7+~~((days-186)/30),1+(days-186)%30]}
/* v58.9: هر تاریخ یک بار محاسبه می‌شود (ساختن Intl.DateTimeFormat در هر بار صدا زدن، رسم لیست‌ها را کند می‌کرد) */
/* v58.9: گوش دادن «مسدودکننده» به حرکت انگشت (برای کشیدن پنجره، کشیدن برای تازه‌سازی، بستن صفحه با کشیدن به پایین، برگشت از لبه)
   فقط وقتی لازم است وصل می‌ماند: بالای صفحه یا وقتی پنجره باز است. وقتی صفحه پایین‌تر اسکرول شده، آیفون بی‌معطلی اسکرول می‌کند
   (قبلاً هر حرکت انگشت در هر جای برنامه منتظر جاوااسکریپت می‌ماند → اسکرول گیر می‌کرد و یک‌باره می‌پرید). */
const TMV=[];let tmOn=false;
function tmMove(e){for(const f of TMV)f(e)}
function tmAdd(fn){TMV.push(fn);tmSync()}
function tmSync(){const v=document.getElementById('view'),ov=document.getElementById('ov'),n=!v||v.scrollTop<=1||!!(ov&&!ov.classList.contains('hide'))||!!(v&&v.querySelector('.dkl'));
  if(n===tmOn)return;tmOn=n;if(n)document.addEventListener('touchmove',tmMove,{passive:false});else document.removeEventListener('touchmove',tmMove,{passive:false})}
const DATES_C=new Map();
function dates(v){if(v){let c=DATES_C.get(v);if(!c){c=dates0(v);if(DATES_C.size>3000)DATES_C.clear();DATES_C.set(v,c)}return {...c}}return dates0(v)}
function dates0(v){const d=v?new Date(v+'T12:00:00'):new Date(),iso=d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),[jy,jm,jd]=g2j(iso);return{fa:toFa(jd)+' '+JM[jm-1]+' '+toFa(jy),en:(DFEN||(DFEN=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric'}))).format(d),iso,jd,jm,jy,wd:(DFWD||(DFWD=new Intl.DateTimeFormat('fa-IR',{weekday:'long'}))).format(d)}}
function relDay(iso){const t=todayISO();if(iso===t)return 'امروز';const y=new Date(t+'T12:00:00');y.setDate(y.getDate()-1);const yi=y.getFullYear()+'-'+p2(y.getMonth()+1)+'-'+p2(y.getDate());if(iso===yi)return 'دیروز';const f=new Date(t+'T12:00:00');f.setDate(f.getDate()+1);if(iso===f.getFullYear()+'-'+p2(f.getMonth()+1)+'-'+p2(f.getDate()))return 'فردا';return dates(iso).wd}
let dateVal=todayISO();
const stripName=s=>{let c=clean(String(s||''));const tg=c.match(/^[A-Za-z][A-Za-z0-9 ._'’()\-]{0,40}?\s*[:：]\s*(.+)$/);if(tg&&/[\u0600-\u06FF]/.test(tg[1]))c=tg[1].trim();const t=c.replace(/^[\s\-–—:•▪*.)(]*(?:واریزی|واریز)(?:\s+(?:بانکی|بانک))?\s*[:：\-–—]?\s+/,'').trim();return t||c};
let entries=ls.get('m_entries',[]).map(e=>({...e,entryDate:e.entryDate||dateVal,name:stripName(e.name)}));
let sources=ls.get('m_sources',[{id:1,name:'بانک سینا',bank:'سینا',limit:0,count:0},{id:2,name:'بانک ملی',bank:'ملی',limit:0,count:0},{id:3,name:'سینا فلاح',bank:'',limit:0,count:0},{id:4,name:'بلو بانک',bank:'بلو',limit:0,count:0}]);
let trash=ls.get('m_trash',[]);
let audit=ls.get('m_audit',[]),user=ls.get('m_user',''),nid=Date.now()*1000+Math.floor(Math.random()*1000),editId=null,alloc=null;
/* v79.3 رفع باگ (خواسته صاحب اپ: «ترتیب تاریخچه بعد از وصل شدن»): nid فقط از لحظه باز شدن برنامه شمرده می‌شد؛ گوشی‌ای که ساعت‌ها باز
   (یا آفلاین) مانده بود شناسه‌های «قدیمی» می‌ساخت و ردیف‌هایش جای اشتباه می‌نشستند. شمارنده همیشه با ساعت جلو می‌رود (یکتا و صعودی می‌ماند) */
const nidSync=()=>{const t=Date.now()*1000+Math.floor(Math.random()*1000);if(t>nid)nid=t};setInterval(nidSync,1000);document.addEventListener('visibilitychange',nidSync);
let listMode='all',listQ='',listSort=ls.get('m_sort','seq'),listFilter='all',openGroups=new Set(),lastList=[],histTab='ev',histFilter='all';
const saveE=()=>ls.ledger('m_entries',entries),saveS=()=>ls.ledger('m_sources',sources),saveAud=()=>ls.ledger('m_audit',audit),saveT=()=>ls.ledger('m_trash',trash);
/* پاکسازی خودکار سطل بازیابی بعد از ۶۰ روز */
(()=>{const lim=Date.now()-60*864e5,n=trash.length;trash=trash.filter(x=>!x.deletedAt||new Date(x.deletedAt).getTime()>lim);if(trash.length!==n)saveT()})();
const who=()=>user||'کاربر نامشخص';
const pick=e=>({id:e.id,name:e.name,code:e.code,amount:e.amount,iban:e.iban,card:e.card||'',bank:e.bank||'',entryDate:e.entryDate,payDate:e.payDate||''});
function logA(type,summary,detail,extra){const A=window.__audx,id=nid++;/* v117.4: ردیف کار کاربر تا پایان همان کار (15zl audEnd) نگه داشته می‌شود تا «قبلی ← جدید» با خودش برود */if(A){A.logged=1;(A.rows||(A.rows=[])).push(id);(window.__audh||(window.__audh=new Map())).set(String(id),Date.now()+9000)}audit.unshift({id,type,user:who(),ts:new Date().toISOString(),summary,detail:detail||'',...(extra||{})});audit=audit.slice(0,400);saveAud()}
function trashIds(ids,reason){const S=new Set(ids.map(String));
  if(!isAdmin()&&CU().some(c=>(c.txs||[]).some(t=>t.auto&&S.has(String(t.entId))&&buyLocked(t)))){toast(purchaseMsg,true);return []}
  const now=new Date().toISOString(),moved=[];entries=entries.filter(e=>{if(S.has(String(e.id))){moved.push({...e,deletedAt:now,deletedBy:who(),reason});return false}return true});trash=moved.concat(trash).slice(0,500);saveE();saveT();alloc=null;if(moved.length)depDocTrash(moved);return moved}
function restoreIds(ids){const S=new Set(ids.map(String)),back=[];trash=trash.filter(t=>{if(S.has(String(t.id))&&!entries.some(e=>e.id===t.id)){const{deletedAt,deletedBy,reason,...e}=t;back.push(e);return false}return !S.has(String(t.id))});entries=entries.concat(back);saveE();saveT();alloc=null;if(back.length)depDocBack(back);return back}
/* ============ اعتبارسنجی و پارس ============ */
// v138.2 خواسته صاحب اپ، سابقهٔ تسویهٔ نقدی در شمارش یا پاک‌کردن لیست روز وارد نشود.
const dayEntries=(day=dateVal)=>entries.filter(e=>e.entryDate===day&&!wdCoverageOf(e)?.cashClosed);
/* v99.1 (لگ تایپ روی اندروید): بازبینی همه واریزی‌ها (validated0) قبلاً در هر «نوبت کار» از نو انجام می‌شد — یعنی با هر حرف در هر جستجو و با هر رسم صفحه.
   حالا نتیجه تا وقتی واریزی‌ها واقعاً عوض نشده‌اند می‌ماند: هر ذخیره (ls.set) هم memoClear می‌زند و هم شماره نسخه DVN را بالا می‌برد؛ آمدن داده از سرور خود آرایه را عوض می‌کند.
   قاعده (مثل قبل): هر کدی که واریزی‌ای را درجا عوض می‌کند و پیش از ذخیره دوباره validated() می‌خواهد، باید memoClear() بزند. */
let _wdCovered=new Map(),_wdCustomers,_wdCheck;
function validated(){
  const stamp=[DVN.m_custs||0,DVN.m_batches||0,DVN.m_drafts||0].join('/');
  if(_vc&&_wdCustomers===custs&&_wdCheck===stamp&&_vcE===entries&&_vcN===entries.length&&_vcV===(DVN.m_entries||0))return _vc;const L=validated0();_wdCustomers=custs;_wdCheck=stamp;_vc=L;_vcE=entries;_vcN=entries.length;_vcV=DVN.m_entries||0;return L}
function validated0(){
  _wdCovered=wdCoverage();
  const L=entries.filter(e=>_wdCovered.get(String(e.id))?.left!==0).map(e=>{
    const cover=_wdCovered.get(String(e.id));if(cover)e={...e,amount:cover.left};
    const SC=(e.settles||[]),st=SC.reduce((s,x)=>s+(+x.amount||0),0),t=+e.amount||0;return{...e,issues:[],level:0,total:t,settles:SC,stlW:(e.settles||[]).filter(x=>x.st==='wait'),settled:st,amount:Math.max(0,t-st),full:st>0&&st>=t}}),codes={},keys={},seqs={};
  for(const r of L){const bad=t=>{r.issues.push(t);r.level=2},warn=t=>{r.issues.push(t);r.level=Math.max(r.level,1)};
    r.seq=seqs[r.entryDate]=(seqs[r.entryDate]||0)+1;
    if(!r.name)bad('نام ندارد');if(!(r.total>0))bad('مبلغ نامعتبر');if(r.settled>r.total)bad('مبلغ تسویه با مشتری از مبلغ کل بیشتر است');
    if(!r.iban)bad('شماره شبا ندارد');else if(!ibanFmt(r.iban))bad('شماره شبا اشتباه است (باید ۲۴ رقم باشد)');else if(!ibanOk(r.iban))bad('شماره شبا اشتباه است (رقم کنترلی نمی‌خواند)');
    /* بخش‌های «پرداخت از چند منبع» (splitOf) همان فاکتور و شبای واریزی اصلی را دارند و تکراری حساب نمی‌شوند */
    if(!r.code)warn('شماره فاکتور ندارد');else if(!r.splitOf)(codes[r.entryDate+'|'+r.code]=codes[r.entryDate+'|'+r.code]||[]).push(r);
    if(r.card){if(r.card.length!==16)warn('شماره کارت باید ۱۶ رقم باشد');else if(!luhn(r.card))warn('شماره کارت نامعتبر (رقم کنترلی)')}
    if(!r.bank&&!ibanBank(r.iban)&&ibanFmt(r.iban))warn('بانک مقصد از روی شبا تشخیص داده نشد');
    else if(r.bank&&ibanFmt(r.iban)&&ibanBank(r.iban)&&canon(r.bank)!==canon(ibanBank(r.iban)))warn('بانک واردشده ('+r.bank+') با بانک شبا ('+ibanBank(r.iban)+') نمی‌خواند');
    const k=r.entryDate+'|'+r.iban+'|'+r.amount;if(!r.splitOf)(keys[k]=keys[k]||[]).push(r)}
  /* v87.5 (خواسته صاحب اپ: «سند را به دو حساب واریز دادم، خطادار شد»): چند واریزی از یک سند (wd با همان مشتری و شماره سند) فاکتور مشترک دارند و تکراری نیستند */
  for(const c in codes){const G=codes[c];if(G.length<2)continue;const w0=G[0].wd;if(w0&&G.every(r=>r.wd&&String(r.wd.cu)===String(w0.cu)&&String(r.wd.no)===String(w0.no)))continue;G.forEach(r=>{r.issues.push('شماره فاکتور تکراری');r.level=2})}
  /* v88.6 (خواسته صاحب اپ): دو واریزی از «یک سند» با همان شبا و همان مبلغ = خطا (واریز دوباره)؛ بقیه هم‌شبا/هم‌مبلغ‌ها همان هشدار قبلی */
  for(const k in keys){const G=keys[k];if(G.length<2)continue;const D={};G.forEach(r=>{if(r.wd){const d=r.wd.cu+'|'+r.wd.no;(D[d]=D[d]||[]).push(r)}});
    G.forEach(r=>{const S=r.wd?D[r.wd.cu+'|'+r.wd.no]:[],same=S.filter(z=>(z.payDate||'')===(r.payDate||'')).length>1;/* v106.2: یک سند که مبلغش برای چند روز مختلف تقسیم شده (زمان‌بندی واریز) تکراری نیست */if(!same&&S.length>1&&S.length===G.length)return;if(same){r.issues.push('واریزی تکراری از یک سند (شبا و مبلغ یکسان)');r.level=2}else{r.issues.push('شبا و مبلغ تکراری');r.level=Math.max(r.level,1)}})}
  const PC={};L.forEach(r=>{if(r.splitOf!=null)PC[r.splitOf]=(PC[r.splitOf]||1)+1});
  L.forEach(r=>{r.bankShow=ibanBank(r.iban)||r.bank;r.acct=acctOf(r.iban);r.card=r.card||'';const pk=r.splitOf!=null?r.splitOf:r.id;if(PC[pk])r.pcs=PC[pk]});return L}
const dayList=()=>validated().filter(r=>r.entryDate===dateVal);
const sum=a=>a.reduce((s,r)=>s+(r.amount||0),0);
/* تاریخ‌هایی که لیست دارند (جدیدترین اول) */
function datesWith(){const V=validated(),m={};V.forEach(r=>{const o=m[r.entryDate]=m[r.entryDate]||{iso:r.entryDate,n:0,s:0,bad:0};o.n++;o.s+=r.amount||0;if(r.level===2)o.bad++});return Object.values(m).sort((a,b)=>a.iso<b.iso?1:-1)}
// نمونهٔ چکاپ ۱۳۸٫۶، مبلغ تومانی با جداکنندهٔ معتبر و بدون حذف اعشار
function pastedToman(v){
  const n=toEn(v).trim().replace(/\s*(?:تومان|ت|t)$/i,'').trim().replace(/٫/g,'.');
  const g=n.replace(/[,٬،\s]/g,',');
  let i=g;
  if(/^\d{1,3}(?:\.\d{3})+$/.test(g))i=g.replace(/\./g,'');
  else if(/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.0{1,2})?$/.test(g))i=g.replace(/\.0{1,2}$/,'').replace(/,/g,'');
  else return null;
  const amount=Number(i);
  return Number.isSafeInteger(amount)&&amount>0?amount:null
}
function parse(text){
  const lines=toEn(text).split(/\r?\n/).map(clean).filter(Boolean),recs=[];let cur=null;
  /* v69.11 (خواسته صاحب اپ): شماره موبایل (09…، +98…، با فاصله یا خط تیره، تنها یا کنار نام) خودکار خوانده و به همان واریزی داده می‌شود؛
     قبلاً شماره تنها در یک خط مبلغ حساب می‌شد. شماره‌ای که پیش از نام آمده، به واریزی بعدی می‌رسد. */
  let ph0='';const PH=/(?:^|[^\d])((?:\+?98|0)[\s-]*9(?:[\s-]*\d){9})(?!\d)/;
  const phN=v=>{const d=v.replace(/\D/g,'');return '0'+d.slice(d.length-10)};
  const phPut=v=>{if(cur&&!cur.iban&&!cur.phone)cur.phone=v;else ph0=v};
  for(let ln of lines){{const m=ln.match(PH);if(m&&!/^(IR)?\d{20,28}$/i.test(ln.replace(/\s/g,''))){const v=phN(m[1]);ln=clean(ln.replace(m[1],' ').replace(/(تلفن|موبایل|همراه|شماره\s*تماس|شماره|تماس|tel|mob)\s*[:：]?/ig,' ').replace(/[()\[\]،,:-]+\s*$/,''));
      if(!ln){phPut(v);continue}
      const nm=ln.match(/^(.*[^\d\s])\s+(\d{3,6})$/)||(/[^\d\s]/.test(ln)&&!/^(IR)?\d/i.test(ln)?[0,ln,'']:null);
      if(nm&&!(cur&&!cur.iban&&!cur.amount&&!cur.code&&cur.name===stripName(nm[1]))){cur={name:stripName(nm[1]),code:nm[2]||'',amount:0,bank:'',iban:'',phone:v};recs.push(cur);ph0='';continue}
      phPut(v)}}
    const ns=ln.replace(/\s/g,'').toUpperCase();
    if(/^(IR)?\d{20,28}$/.test(ns)){const ib=ns.startsWith('IR')?ns:'IR'+ns;if(cur&&!cur.iban)cur.iban=ib;else{cur={name:'',code:'',amount:0,bank:'',iban:ib};if(ph0){cur.phone=ph0;ph0=''}recs.push(cur)}continue}
    if(/^\d{1,2}\s*(mehr|m|مهر)?$/i.test(ln)||/^\d{1,2}\s*(mehr|مهر)\b/i.test(ln))continue;
    if(cur&&!cur.iban&&/^[+\-]?\d/.test(ln)&&ln.replace(/\D/g,'').length>=3){
      const amount=pastedToman(ln);
      if(!amount||cur.amount)cur.moneyIssue='مبلغ را به تومان و بدون بخش کسری بنویسید';
      else cur.amount=amount;
      continue
    }
    const m=ln.match(/^(.*[^\d\s])\s+(\d{3,6})$/);
    if(m){cur={name:stripName(m[1]),code:m[2],amount:0,bank:'',iban:''};if(ph0){cur.phone=ph0;ph0=''}recs.push(cur);continue}
    if(cur&&!cur.iban)cur.bank=ln}
  return recs}
/* ============ تاریخ سراسری (هماهنگ در همه بخش‌ها) ============ */
function setDate(iso,quiet){if(!iso)return;const keep={};['fn','fc','fa','fi','fk','bulk'].forEach(i=>{const el=$(i);if(el)keep[i]=el.value});
  const changed=iso!==dateVal;dateVal=iso;if(changed)alloc=null;
  /* v78.8: صفحه‌های قدیمی حذف‌شده (اگر گوشی هنوز روی یکی از آن‌ها بود) → خانه */if(['split3','srcview','part','track','batch','day','debt','cred','cwiz','pwiz','list','entry'].includes(cur)||!TITLES[cur])cur=['split3','srcview','part','track','batch','day','list'].includes(cur)?'split1':'home';
  render();
  Object.keys(keep).forEach(i=>{const el=$(i);if(el&&keep[i]!=='')el.value=keep[i]});if($('fk'))$('fk').oninput();if($('fi')&&$('fi').value)ibanLive();
  const c=document.querySelector('.dchip');if(c){c.classList.remove('flash');void c.offsetWidth;c.classList.add('flash')}
  if(!quiet){const n=dayEntries().length;toast(dates(iso).fa+' — '+(n?fmt(n)+' واریزی':'لیست خالی'))}}

/* عنوان و نحوه تسویه */
const FEM=new Set('مریم فاطمه زهرا سمیه زینب معصومه طاهره شکوفه مهدیه نرگس فریبا افسانه مینا مبینا یگانه شیما زهره سکینه الهام مهسا سارا نازنین نگار لیلا نسرین پروین فرزانه فرشته اعظم اکرم منیژه شهلا ژاله رویا هانیه حدیثه ریحانه کوثر عاطفه سمانه صدیقه طیبه ناهید مهناز مهری پریسا پگاه آزاده آتنا آیدا ستاره سحر هما هدی نیلوفر الناز ساناز شبنم شیرین فرناز بهاره بهناز ترانه تینا سپیده صبا غزاله کبری گلناز لادن محبوبه مرضیه منصوره نجمه نفیسه وحیده یاسمن راضیه رقیه زری سهیلا سوسن فهیمه کیانا مائده ملیکه نوشین هستی خدیجه آمنه اشرف بتول ثریا جمیله حمیده حوریه خاطره دنیا ربابه رحیمه رضوان زیبا سمیرا شهناز صغری عفت فائزه فریده لیلی محدثه ملیحه منیره نادیا نرجس هاجر یاسمین پرستو گلاره آذر مژگان مهتاب ماهرخ شکیبا کیمیا تهمینه عطیه شقایق سیده بانو خانم ملیکا آوا النا رها هلیا ثمین نیوشا مهشید فرحناز شیدا مهرنوش پوران فروغ مرجان'.split(' '));
const MAL=new Set('علی محمد حسن حسین رضا مهدی امیر احمد جواد سعید مجید حمید محمود قاسم یوسف سهیل بشیر علیرضا امیرحسین امیرعلی محمدرضا محمدحسین سینا داوود داود کریم ناصر مسعود مصطفی مرتضی ابراهیم اسماعیل عباس جعفر صادق کاظم هادی محسن بهروز بهزاد فرهاد فرزاد کامران کیوان پیمان پویا آرش بابک نیما سامان میلاد وحید حامد عرفان امید سجاد مهران رامین شهرام اکبر اصغر غلامرضا منصور نادر هوشنگ پرویز یعقوب موسی عیسی ایمان یاسر فرشید کورش حسام مهرداد بهنام روح‌الله ابوالفضل میثم مهیار آرمین آریا دانیال شهاب شایان طاها عماد فرید کمال مجتبی نوید هومن یزدان سیاوش رسول جلال جمال اسد منوچهر سید آقا حاج حاجی مصطفی مهدیار ماهان سپهر بردیا امین رحیم رحمان صمد عبدالله'.split(' '));
function gender(n){const t=String(n||'').trim().split(/\s+/);if(!t[0])return '';let f=t[0];if(f==='سیده')return 'f';if(f==='سید'||f==='حاج'||f==='حاجی')return 'm';if(FEM.has(f))return 'f';if(MAL.has(f))return 'm';const f2=f.replace(/‌/g,'');if(FEM.has(f2))return 'f';if(MAL.has(f2)||/^(محمد|علی|امیر|ابو|عبد|غلام)/.test(f2))return 'm';return ''}
const honor=n=>{const g=gender(n);return g==='m'?'جناب آقای':g==='f'?'سرکار خانم':''};
const honTag=n=>{const h=honor(n);return h?`<small class="hon">${h}</small>`:''};
const fullName=r=>(r.name||'');
const setLine=x=>x.name+(x.phone?' ('+x.phone+')':'')+(x.inv?' — فاکتور فروش '+x.inv:'')+' — '+Number(x.amount||0).toLocaleString('en-US')+' تومان';
/* ============ مسیریابی (نوار پایین) ============ */
let cur='home',editBack=null,noAnim=false,turnDir=0,tabQ=0;
const TAB={bank:'banks',bdoc:'banks',custs:'custs',cust:'custs',sell:'custs',inv:'custs',banks:'banks',buy:'home',ent:'home',find:'home',home:'home',bulk:'home',split1:'home',audit:'audit',users:'settings',settings:'settings',backups:'settings',invset:'settings',stock:'settings',phreq:'settings',chg:'settings'};
const PARENT={bank:'banks',bdoc:'bank',lday:'split1',cust:'custs',sell:'custs',inv:'cust',bulk:'home',buy:'home',ent:'home',find:'home',split1:'home',users:'home',backups:'home',invset:'home',stock:'home',phreq:'home',chg:'home'};
const TITLES={bank:'حساب بانک',bdoc:'سند بانکی',sell:'سند تازه',inv:'سند',lday:'لیست واریز',split1:'لیست‌های واریز',custs:'حساب مشتریان',cust:'حساب مشتری',banks:'موجودی حساب‌ها',buy:'خرید',ent:'جزئیات واریزی',find:'جستجو',backups:'پشتیبان‌ها',settings:'تنظیمات',users:'مدیریت کاربران',invset:'تنظیمات فاکتور',stock:'موجودی کالاها',phreq:'عکس اجباری سند',chg:'تغییرات شبا و مبلغ',home:'مطلا',bulk:'چسباندن لیست',audit:'تاریخچه'};
/* v74.6 (خواسته صاحب اپ: «بک می‌زنم بیرون نمی‌رود، فقط بین دو پنجره می‌رود»): جزئیات واریزی ⇄ سند وقتی از داخل هم باز شوند
   یک پشته کوچک (DST) می‌سازند؛ برگشت همان قاب قبلی را با پدر خودش برمی‌گرداند، پس زنجیره ent→inv→ent→… به جای حلقه، مرحله‌به‌مرحله بیرون می‌آید */
let DST=[];
/* v91.1 (خواسته صاحب اپ: «ارجاع‌ها در نهایت به همان حساب اول برگردد، نه حساب مشتری»): وقتی از یک سند یا حساب با لینک ارجاع («سند N»، «سند اصلی»، طرف حواله)
   به سند حساب دیگری می‌رویم، جای قبلی در IVR می‌ماند (invOpen)؛ برگشت (دکمه، کشیدن) همان را برمی‌گرداند (leaveTo) — مثلاً بانک ← کارتخوان روز ← سند مشتری ← برگشت = کارتخوان روز ← حساب بانک.
   رفتن به هر صفحه دیگر (خانه، لیست‌ها، حساب مشتری…) پشته را خالی می‌کند */
let IVR=[];
function navStk(n){if(n!=='inv'&&n!=='ent'&&n!=='sell')IVR=[];if(n!=='ent'&&n!=='inv'){DST=[];return}if(!((cur==='ent'&&n==='inv')||(cur==='inv'&&n==='ent')))return;const f=DST[DST.length-1];if(!f||f.k!==n)return;DST.pop();
  if(n==='ent'){entId=f.id;entEdit=false;eD=null;PARENT.ent=f.p}else{invV=f.inv;custId=f.cu;PARENT.inv=f.p}}
/* v118.6 (صاحب اپ، ویدئو: بعد از برگشتن از هر گزارش باید دوباره تا پایین صفحه گزارش‌ها می‌رفت): هر صفحه جای اسکرولش را وقتی از آن «جلو» می‌رویم نگه می‌دارد
   و با برگشت (دکمه برگشت، کشیدن، برگشت گوشی) همان‌جا باز می‌شود — فهرست مشتری‌ها، تاریخچه، گزارش‌ها، حساب مشتری، لیست واریز… رفتن تازه به یک صفحه همیشه از بالاست */
/* کنار عدد اسکرول، «کدام ردیف بالای صفحه بود و چند پیکسل پایین‌تر از لبه» هم نگه داشته می‌شود: ردیف‌های بیرون از دید قد تقریبی دارند (content-visibility) و عدد اسکرول به‌تنهایی چند ردیف جابه‌جا می‌افتاد */
const SCRM={},SCRSEL='.swr,.rprw,.rpti,.eqt,.txr,[data-fk]';
/* جای یک جزء نسبت به بالای محتوای صفحه، بدون اثر انیمیشن ورود (offsetTop جابه‌جایی transform را نمی‌بیند) */
function scrPos(el){let y=0;for(let e=el;e;e=e.offsetParent)y+=e.offsetTop;return y}
function scrAnchor(V){try{const t=V.getBoundingClientRect().top,L=V.querySelectorAll(SCRSEL);for(let i=0;i<L.length;i++){const r=L[i].getBoundingClientRect();if(r.height&&r.bottom>t+4)return{i,n:L.length,o:scrPos(L[i])-scrPos(V)-V.scrollTop}}}catch(e){}return null}
function scrKeep(n){if(n===cur)return;try{if(navBack)delete SCRM[cur];else{const V=$('view'),y=V.scrollTop;SCRM[cur]={y,a:y>0?scrAnchor(V):null};delete SCRM[n]}}catch(e){}}
/* برگشت: اول همان عدد اسکرول، بعد همان ردیف سر همان‌جا؛ دو بار دیگر هم (بعد از دو فریم و ۳۲۰ میلی‌ثانیه) چون ردیف‌های نزدیک دید تازه قد واقعی‌شان را می‌گیرند. با اولین لمس یا رفتن به صفحه دیگر رها می‌شود */
let scrTok=0;
function scrBack(V){const m=navBack?SCRM[cur]:null;delete SCRM[cur];const tok=++scrTok;if(!m||!(m.y>0))return;V.scrollTop=m.y;const a=m.a,pg=cur;if(!a)return;
  const fix=()=>{if(tok!==scrTok||cur!==pg)return;try{const L=V.querySelectorAll(SCRSEL),el=L[a.i];if(!el||L.length!==a.n)return;const y=scrPos(el)-scrPos(V)-a.o;if(Math.abs(y-V.scrollTop)>1)V.scrollTop=y}catch(e){}};
  fix();requestAnimationFrame(()=>requestAnimationFrame(fix));setTimeout(fix,320);
  const off=()=>{if(tok===scrTok)scrTok++;V.removeEventListener('touchstart',off);V.removeEventListener('wheel',off)};V.addEventListener('touchstart',off,{passive:true,once:true});V.addEventListener('wheel',off,{passive:true,once:true})}
// v133.2 خواسته صاحب اپ، وضعیت فهرست را پیش از پاک شدن جستجو بگیر و قبل از رسم بازگردان.
function go(n,noPush){/* v78.8: نام صفحه حذف‌شده (تاریخچه مرورگر، لینک قدیمی) → جای تازه‌اش */if(!TITLES[n])n=['split3','srcview','part','track','batch','day','list'].includes(n)?'split1':['debt','cred','cwiz','pwiz'].includes(n)?'custs':n==='entry'?'buy':'home';/* v124.9: جلسه صفحه‌های تنظیمات (15ze) */if(typeof mssNav==='function')mssNav(n);navStk(n);/* v62.9: جستجوی «لیست‌های واریز» بعد از خروج از لیست‌ها پاک می‌شود؛ برگشت از صفحه‌های زیرمجموعه (جزئیات واریزی، لیست روز…) جستجو را نگه می‌دارد */if(n==='split1'&&cur!=='split1'){let p=cur,i=0;while(p&&p!=='split1'&&i++<12)p=PARENT[p];if(p!=='split1'){arcQ='';arcD='';arcN=120}}if(n==='lday'){/* v138.5 خواسته صاحب اپ، فهرست روز به مبدا واقعی برگردد. */if(['banks','home','split1'].includes(cur))PARENT.lday=cur;else if(cur==='find'||cur==='track')PARENT.lday='split1'}/* v62.3: لیست واریز از بانک‌ها → برگشت به بانک‌ها */if(cur==='sell'&&n!=='sell'&&typeof svAuto==='function'&&!cuCancelTemp(n)){/* v107.9: با سند باز دیگر، سند جاری هم باز می‌ماند (15zz-zzt) */if(typeof svLeave==='function')svLeave();else svAuto('leave')}const accountReturn=cuTravel(n);if(n==='custs'&&cur!=='custs'&&!['cust','inv','sell'].includes(cur)){cuDt='';cuN=60;cuLim=30;cuQ=''}srchLeave(cur,n);
  if(accountReturn?.list)cuListRestore(accountReturn.list);
  if(accountReturn?.stm!==undefined)STM.q=accountReturn.stm;
  if(n==='find'&&cur!=='find'&&!(cur==='ent'&&PARENT.ent==='find')){fQ='';fF='all';fS='';fR=0;fD='';fP='';fT='';fN=120;findY=0}if(cur==='find'&&n==='ent'){try{findY=$('view').scrollTop}catch(e){}}if((n==='home'||n==='buy'||(n==='entry'||n==='bulk')&&!editId)&&dateVal!==todayISO()){dateVal=todayISO();alloc=null}if(n!==cur&&TOKEN&&['home','list','split1','track','debt','audit','day','batch'].includes(n))setTimeout(quietRefresh,30);if(!$('ov').classList.contains('hide')){aSt=null;closeSheet()}if(cur==='entry'&&n!=='entry'&&n!=='bulk')editId=null;turnDir=tabTurnDir(cur,n);scrKeep(n);cur=n;if(!noPush)cuHistoryPush(accountReturn);const kY=navBack&&SCRM[n]&&SCRM[n].y>0;render(true);if(!kY)window.scrollTo(0,0);cuReopen(accountReturn)}
const FULLP=new Set(['bank','bdoc','sell','inv','lday','cust','bulk','buy','ent','split1','users','backups','invset','stock','phreq','chg']),SLIDEP=new Set(['bank','bdoc','sell','inv','lday','cust','bulk','buy','ent','split1','users','backups','invset','stock','phreq','chg']);
/* v61.38: صفحه حساب مشتری با پایین کشیدن بسته نمی‌شود؛ تازه‌سازی (لود) می‌شود و با دکمه یا کشیدن از لبه برمی‌گردد */
const PTRP=SLIDEP,slideDown=()=>SLIDEP.has(cur)&&!PTRP.has(cur);
/* v79.7 (خواسته صاحب اپ: «پنجره‌های تنظیمات با سیستم جدید»): کاربران و پشتیبان‌ها از کشوی تنظیمات باز می‌شوند؛ مثل بقیه صفحه‌ها از کنار می‌لغزند
   و برگشت همان صفحه قبلی را با کشوی باز تنظیمات برمی‌گرداند (نه صفحه قدیمی «تنظیمات») */
let meRet=null;
/* یک راه خروج برای دکمه برگشت و هر دو کشیدن (کنار/پایین) */
function leaveTo(o){/* v90.8: تنظیمات فاکتور ذخیره‌نشده — با دکمه برگشت یا هر دو کشیدن، اول پرسیده می‌شود (صفحه نیمه‌کشیده سر جایش برمی‌گردد) */if(cur==='invset'&&typeof ivDirty==='function'&&ivDirty()&&!leaveTo._ok){['view','bar','act'].forEach(i=>{const el=$(i);if(el){el.style.transition='';el.style.transform='';el.style.opacity=''}});askConfirm('تنظیمات فاکتور ذخیره نشده؛ بدون ذخیره خارج شوید؟','خروج',()=>{IS=null;leaveTo._ok=1;leaveTo();leaveTo._ok=0});return}if(typeof CD!=='undefined'&&CD.sub&&MSS.length){mssBack(o);return}/* v124.9: برگشت قدم‌به‌قدم در صفحه‌هایی که از تنظیمات باز شده */if(typeof CD!=='undefined'&&CD.sub&&cur===CD.sub){meSubClose(o);return}if(cur==='users'||cur==='backups'||((cur==='stock'||cur==='phreq'||cur==='chg'||cur==='chats'||cur==='att')&&meRet)||(cur==='invset'&&PARENT.invset==='home')){const r=meRet&&meRet!==cur?meRet:'home';meRet=null;pageLeave(r,o);setTimeout(()=>{if(cur===r&&r!=='reports'&&r!=='rpt'&&typeof cdOpen==='function')cdOpen(0,'me')},460);return}if(cur==='inv'&&IVR.length){const f=IVR.pop(),K=IVR.slice();custId=f.cu;PARENT.inv=f.p;if(f.pg==='inv')invV=f.inv;pageLeave(f.pg,o);IVR=f.pg==='inv'?K:[];return}
  // v137.6 خواسته صاحب اپ، برگشت از سند یا حساب بازشده از لیست واریز به همان روز.
  const entry=cuTop();
  pageLeave(entry?.day&&entry.child===cur&&entry.user===ME?.id?'lday':PARENT[cur]||'home',o)}
function back(){if(cuLayerBack()||cuGroupBack())return;if(cur==='bdoc'&&typeof bdDirty==='function'&&bdDirty()&&!back._ok){askConfirm('سند بانکی ثبت نشده؛ بدون ثبت خارج شوید؟','خروج',()=>{BD=null;back._ok=1;back();back._ok=0});return}if(cur==='ent'&&!entEdit&&eDirty()&&!back._ok){askConfirm('تغییرات ثبت نشده؛ بدون ثبت خارج شوید؟','خروج',()=>{eD=null;back._ok=1;back();back._ok=0});return}if(cur==='buy'&&bz.step>1){bzRead();bz.step--;bz.msg='';render();return}if(cur==='ent'&&entEdit){entEdit=false;render();return}if(FULLP.has(cur)||(typeof CD!=='undefined'&&CD.sub)){leaveTo();return}navBack=true;go(PARENT[cur]||'home')}
/* v69.1 (خواسته صاحب اپ): بیرون آمدن از صفحه = پاک شدن جستجوی همان صفحه (حساب‌ها حتی با رفتن به حساب یک مشتری؛ گردش حساب مشتری
   مگر به سند/فاکتور همان مشتری؛ لیست روز مگر به جزئیات واریزی). هم با دکمه‌ها و هم با برگشت گوشی */
function srchLeave(a,b){if(a===b)return;/* v124.9: رفتن به جلو در جلسه تنظیمات = برمی‌گردیم، جست‌وجو بماند */if(typeof CD!=='undefined'&&CD.sub&&!navBack)return;try{if(a==='custs')cuQ='';/* v70.2: جستجوی واریزی‌ها هم با بیرون آمدن (حتی رفتن به یک واریزی) پاک می‌شود */if(a==='find'){fQ='';fT='';fD=''}if(a==='banks'){bkQ='';cuQ='';cuDt=''}/* v106.0 (مالک: «وقتی چیزی سرچ می‌شود در همه جا باید بعد از بیرون آمدن پاک شود»): زبانه بانک با همان cuQ مشتری‌ها جستجو می‌کند، موجودی کالا، گزارش، گردش بانک قدیمی، لیست‌های واریز و جستجوی مشتری در سند هم */if(a==='split1'&&!['lday','ent'].includes(b)){arcQ='';arcD='';fQ='';fT='';fD=''}if(a==='stock'&&typeof STK!=='undefined')STK.q='';if(a==='rpt'&&typeof RPT!=='undefined'&&!['cust','inv'].includes(b)){RPT.q='';RPT.mq=''}if(a==='reports'&&b!=='rpt'&&typeof RPT!=='undefined'){RPT.q='';RPT.mq=''}if(a==='bank'&&typeof BKS!=='undefined'&&!['inv','ent','bdoc'].includes(b))BKS.q='';if(a==='sell'&&typeof sv!=='undefined'&&sv)sv.q='';if(a==='lday'&&b!=='ent')ldQ='';if(a==='cust'&&!['inv','sell'].includes(b))STM.q=''}catch(e){}}
window.addEventListener('popstate',e=>{if(window.__ckPopIgn){window.__ckPopIgn=0;return}if(cuBrowserBack(e))return;if(typeof CD!=='undefined'&&CD.sub&&(cur===CD.sub||MSS.length)&&$('ov').classList.contains('hide')){leaveTo({pop:1});return}if(typeof CD!=='undefined'&&CD.open&&!CD.sub&&$('ov').classList.contains('hide')){cdClose();try{history.pushState({...(history.state||{}),n:cur},'')}catch(_){}return}if(typeof ckBackStep==='function'&&ckBackStep()){if(typeof CK!=='undefined'&&CK&&!$('ov').classList.contains('hide'))try{history.pushState({...(history.state||{}),n:cur,ck:1},'')}catch(_){}return}srchLeave(cur,(e.state&&e.state.n)||'home');if(cur==='sell'&&((e.state&&e.state.n)||'home')!=='sell'&&typeof svAuto==='function')svAuto('leave');navBack=true;scrKeep((e.state&&e.state.n)||'home');cur=(e.state&&e.state.n)||'home';if(cur!=='entry')editId=null;render(true)});
const dchip=()=>{const D=dates(dateVal);return `<button class="dchip" data-act="date" aria-label="تاریخ گزارش: ${D.fa}">${ic('cal')}<span class="t"><b>${D.fa}</b><small>${esc(relDay(dateVal))}</small></span></button>`};
const NAVP={custs:'debt',banks:'bank',audit:'hist',reports:'rep',rpt:'rep'};
function dockHTML(){const t=TAB[cur],bad=dayList().filter(r=>r.level===2).length,tb=(k,i,l,b)=>`<button class="tb${t===k?' on':''}" data-act="tab" data-n="${k}" aria-label="${l}" title="${l}">${ic(i)}<span class="lb">${l}</span>${b?`<span class="bd">${toFa(b)}</span>`:''}</button>`;
  return tb('home','home','خانه',bad)+tb('custs','users','مشتریان')+tb('banks','bank','بانک')+tb('audit','clock','تاریخچه',typeof tlTodo==='function'?tlTodo():0)+tb('reports','rep','گزارش')}/* v102.3: زبانه گزارش انتهای سمت چپ نوار *//* v90.9 (خواسته صاحب اپ): مشتریان جای بانک، بانک جای مشتریان *//* v73.5: تنظیمات در کشوی حساب کاربری (آواتار بالا) */
/* v61.47: صفحه‌های مشتری (سند، نمایش سند، حساب مشتری) زیر عنوان نام مشتری را نشان می‌دهند نه کاربر */
const hdCu=()=>cur==='sell'?(sv&&svCu()):cur==='inv'?(invGet()||{}).c:cur==='cust'?curCu():null;
function render(anim,remote=false){
  // v137.4 خواسته صاحب اپ، با رسم عادی، درخواست معوق صفحهٔ قبلی دیگر اجرا نشود.
  clearTimeout(rrPaint.t);rrPaint.t=0;SY.needRender=false;rrPaint.full=false;
  if(!remote)window.__navT=performance.now();
  // v134.9 خواسته صاحب اپ، تطبیق پیش‌نویس گوشی با اسناد همگام‌شده پیش از نمایش کارت و شمارندهٔ باز.
  if(ME&&TOKEN&&(cur!=='sell'||!sv))svReconcile();
/* v123.8: صفحه زبانه‌ای که دسترسی‌اش خاموش است (مثلاً گوشی روی همان زبانه مانده بود) → خانه */try{const tp=NAVP[cur];if(tp&&ME&&typeof can==='function'&&!can(tp)){cur='home'}/* v124.0: واریزی‌ها و لیست‌ها بسته */if((cur==='split1'||cur==='lday'||cur==='find')&&ME&&typeof secOk==='function'&&!secOk('x:dep'))cur='home'}catch(_){}/* v118.6: ناظر «ردیف‌های بعدی» صفحه قبلی قطع می‌شود (نشتی حافظه) */if(typeof moreObsOff==='function')moreObsOff();/* v79.8: کارهای خودکار هنگام رسم صفحه به کاربر نسبت داده نمی‌شوند (15zl) */window.__audbg=(window.__audbg||0)+1;try{/* v71.8 رفع باگ (خواسته صاحب اپ: «تأیید و ادامه خرید دستی کار نمی‌کند، مشتری جدید اضافه نمی‌شود»): هر رسم دوباره صفحه
   (مثلاً همگام‌سازی با گوشی همکارها بعد از بستن کیبورد) فرم خرید دستی را از bz.d می‌ساخت که هنوز نوشته‌های کادرها را نداشت → نام پاک می‌شد.
   اول نوشته‌های فعلی خوانده می‌شوند */if(cur==='buy'&&typeof bzRead==='function')try{const o=document.querySelector('#view .bzsec.on');/* فقط وقتی همان مرحله روی صفحه است (نه بعد از رفتن به مرحله بعد یا آمدن از صفحه دیگر) */if(o&&+o.dataset.s===bz.step)bzRead()}catch(e){}/* v61.80: پرداخت خودکار سندها از واریزی‌های تأییدشده (15q) *//* v108.4: نوشتن‌های خودکار فقط وقتی داده این گوشی با سرور وارسی شده (autoOk در 10) */if(typeof autoOk!=='function'||autoOk()){try{if(typeof pyMig==='function')pyMig()}catch(e){}try{if(typeof wdSync==='function')wdSync()}catch(e){}try{if(typeof BKDIRTY!=='undefined'&&BKDIRTY&&typeof bkDepSyncAll==='function'){BKDIRTY=0;bkDepSyncAll()}}catch(e){}try{if(typeof posAuto==='function')posAuto()}catch(e){}}
  // v137.4 خواسته صاحب اپ، پس از کنترل دسترسی و محاسبات سند فقط بخش‌های تغییر کرده تازه شوند.
  if(remote&&render._v===cur&&((cur==='sell'&&can('debt')&&svRemotePaint())||(cur==='custs'&&cuRemotePaint()))){
    dockPaint();dockInd();return
  }
  /* v95.9: قفل پنجره ردیف سند بیرون از صفحه سند نمی‌ماند */try{if(cur!=='sell'&&typeof qaPinned==='function'&&qaPinned())qaUnpin()}catch(e){}const V=$('view'),B=$('bar'),A=$('act'),turn=anim&&turnDir&&!tabQ?pageTurn(turnDir):null;turnDir=0;let fin=false;/* v118.6 (روانی): جای اسکرول و جای ردیف‌ها همین‌جا خوانده می‌شود، پیش از هر نوشتن روی صفحه — قبلاً بعد از عوض شدن کلاس‌های #app خوانده می‌شد و مرورگر مجبور بود صفحه قبلی را (که همان لحظه دور ریخته می‌شود) یک بار کامل از نو حساب کند: بیش از نیمی از وقت هر جابه‌جایی صفحه */const sameV=render._v===cur,same=!anim&&sameV,sy=V.scrollTop,fs=same&&cur!=='audit'&&cur!=='rpt'&&cur!=='reports'?flipSnap(V):null;{const ap=$('app');if(anim&&!turn&&!navBack&&FULLP.has(cur)&&render._v!==cur&&(!ap.classList.contains('full')||SLIDEP.has(cur)))fullEnterGhost()}
  const hasBack=!!PARENT[cur]||(cur==='entry'&&editId);
  B.innerHTML=`<div class="ttl">${hasBack?`<button class="ib0" data-act="${cur==='entry'&&editId?'cancelEdit':'back'}" aria-label="بازگشت">${ic('back')}</button>`:`<button class="mark mav" data-act="acct" aria-label="حساب کاربری">${ME?meAvIn():ic('user')}</button>`}<div class="tt2"><b>${cur==='entry'&&editId?'ویرایش واریزی':cur==='sell'?dnSvT():cur==='buy'?'خرید دستی':cur==='inv'&&invGet()?dnInvT(invGet().c,invGet().t):cur==='ent'?(entEdit?'ویرایش واریزی':'جزئیات واریزی'):cur==='srcview'&&srcRows()?esc(srcRows().name):cur==='part'&&curPart()?esc(curPart().src.name):cur==='cred'&&curC()?esc(curC().name):cur==='cwiz'&&wz?(wz.id?'ویرایش حساب':'حساب جدید'):cur==='pwiz'&&wz?(wz.id?'ویرایش واریز':'واریز جدید'):TITLES[cur]}</b>${hdCu()?'':`<button class="uline" data-act="user" aria-label="نام کاربر">${ic('user')}<span>${ME?esc(ME.name):'ورود'}</span><span class="sdot ${SY.state}" title="${esc(syncLabel())}"></span></button>`}${cur==='home'?`<span class="bcmp"><b>${fmt(sum(homeP?validated().filter(x=>PD(x)===homeP):dayList()))}</b><small>تومان — واریز ${esc(homeP?payLab(homeP):relDay(dateVal))}</small></span>`:''}</div></div>${cur==='home'?`${typeof chtHomeBtn==='function'?chtHomeBtn():''}<button class="ib0 hsr0" data-act="hsearch" aria-label="جستجو">${ic('search')}</button>`:(cur==='entry'&&!editId)?`<span class="regd">${ic('cal')}<span>لیست امروز<small>${esc(dates(todayISO()).fa)}</small></span></span>`:cur==='ent'?entHdBtns():cur==='part'&&curPart()?`<span class="hbtns"><button class="ib0" data-act="partExp" aria-label="خروجی">${ic('open')}</button></span>`:cur==='split1'?`<span class="hbtns"><button class="ib0" data-act="srcMgr" aria-label="مدیریت منابع">${ic('gear')}</button></span>`:cur==='lday'?`<span class="hbtns">${ldHdr()}</span>`:cur==='custs'&&typeof cuGBtn==='function'&&cuGBtn()?`<span class="hbtns">${cuGBtn()}</span>`:cur==='banks'?'':cur==='bank'&&curBk()?`<span class="hbtns"><button class="ib0 hmo" data-act="bkMenu" aria-label="کارهای حساب" aria-haspopup="menu">${ic('more')}</button>${can('src')?`<button class="ib0 hpl" data-act="bdNew" data-id="${esc(String(curBk().id))}" aria-label="سند بانکی تازه">${ic('plus')}</button>`:''}</span>`:cur==='cust'&&curCu()?`<span class="hbtns">${can('debt')?`<button class="ib0 hpl" data-act="svNew" data-cu="${esc(String(custId))}" aria-label="سند جدید">${ic('plus')}</button>`:''}</span>`:cur==='inv'&&invGet()?`<span class="hbtns"><button class="ib0 hpr" data-act="invPrint" aria-label="چاپ فاکتور / PDF" title="چاپ فاکتور / PDF">${ic('print')}</button><button class="ib0 hmo" data-act="invMenu" aria-label="گزینه‌های سند" aria-haspopup="menu">${ic('more')}</button></span>`:cur==='sell'&&typeof sv!=='undefined'&&sv?`<span class="hbtns">${can('doc')?`<button class="ib0 hsvt" data-act="svtNew" aria-label="مشتری بعدی · سند هم‌زمان" title="مشتری بعدی">${ic('users')}</button>`:''}<button class="ib0 hpr" data-act="svPrint" aria-label="فاکتور / PDF همین سند" title="فاکتور / PDF">${ic('print')}</button></span>`:cur==='ent'||cur==='find'||cur==='buy'||cur==='sell'||cur==='inv'||cur==='bulk'||cur==='banks'||cur==='custs'||cur==='banks'||cur==='bank'||cur==='cust'||cur==='audit'||cur==='settings'||cur==='users'||cur==='backups'||cur==='invset'||cur==='bdoc'||cur==='rpt'||cur==='reports'||cur==='stock'||cur==='phreq'||cur==='chg'||cur==='chats'||cur==='chat'||cur==='att'?'':dchip()}`;
  /* v61.57 (خواسته صاحب اپ): در صفحه‌های مشتری عنوان صفحه داخل کارت مشتری می‌رود و کارت جای عنوان را در ردیف سرتیتر می‌گیرد */
  {const hc=hdCu(),hb=cur==='bank'&&curBk(),hd=cur==='bdoc'&&BD&&bdS();B.classList.toggle('cuhd',!!(hc||hb||hd));if(hc){const T=B.querySelector('.tt2>b'),L=B.querySelector('.ttl');if(L)L.insertAdjacentHTML('beforeend',cuHead(hc,T?T.textContent:''))}else if(hb){const L=B.querySelector('.ttl');if(L)L.insertAdjacentHTML('beforeend',bkHead(hb))}else if(hd){const L=B.querySelector('.ttl');if(L)L.insertAdjacentHTML('beforeend',bdHead(hd))}}
  /* v80.9: دکمه اصلی صفحه بالا سمت چپ (15zn) */if(typeof hdGoPut==='function')hdGoPut();/* v122.3: قاب برنامه در گفتگوی پیام‌رسان روی آیفون هم‌اندازه بخش دیدنی بالای صفحه‌کلید؛ بیرون از گفتگو برمی‌گردد */if(typeof chtVV==='function')chtVV();/* v107.9: دکمه شناور «N سند باز» */try{if(typeof svtFloat==='function')svtFloat()}catch(e){}
  /* v99.1: نمایه جستجو در وقت بیکاری ساخته می‌شود، پیش از اولین حرف (14) */if(typeof sxWarm==='function'&&(cur==='custs'||cur==='banks'||cur==='sell'||cur==='find'||cur==='home'))sxWarm();
  const R={att:[vAtt,aAtt],chats:[vChats,aChats],chat:[vChat,aChat],bank:[vBank,aBank],bdoc:[vBdoc,aBdoc],sell:[vSell,aSell],inv:[vInv,aInv],custs:[vCusts,aCusts],cust:[vCust,aCust],banks:[vBanks,aBanks],buy:[vBuy,aBuy],ent:[vEnt,aEnt],find:[vFind,null],home:[vHome,null],bulk:[vBulk,aBulk],split1:[vSplit1,aSplit1],lday:[vLday,aLday],audit:[vAudit,aAudit],users:[vUsers,aUsers],settings:[vSettings,null],backups:[vBackups,null],invset:[vInvSet,aInvSet],stock:[vStock,aStock],phreq:[vPhreq,aPhreq],chg:[vChg,aChg],bcl:[vBcl,aBcl],reports:[vReports,aReports],rpt:[vRpt,aRpt]}[cur];
  $('app').classList.toggle('home',cur==='home');$('act').classList.remove('hid','sv0');$('app').classList.toggle('ent',cur==='ent');$('app').classList.toggle('banks',cur==='banks');$('app').classList.toggle('custs',cur==='custs');$('app').classList.toggle('editing',cur==='ent'&&entEdit);{const ap=$('app'),was=ap.classList.contains('full'),fu=FULLP.has(cur);ap.classList.toggle('full',fu);ap.classList.toggle('split',cur==='split1');if(fu&&anim&&!turn&&!navBack&&render._v!==cur&&(!was||SLIDEP.has(cur))){fin=true;ap.classList.add('fullin');clearTimeout(render._fi);render._fi=setTimeout(()=>ap.classList.remove('fullin'),620)}if(!fu)ap.classList.remove('fullin')}B.classList.remove('cmp');
  /* همان صفحه دوباره ساخته می‌شود (نه رفتن به صفحه دیگر): ردیف‌ها از جای قبلی به جای تازه بلغزند */
  /* تاریخچه و گزارش‌ها با هر فیلتر/بازه فهرست دیگری می‌سازند — لغزاندن ردیف‌ها آن‌جا فقط مکث می‌ساخت (fs بالا) */render._v=cur;render._same=sameV;
  /* v78.7 بهینه‌سازی: اول همه نوشتن‌ها (صفحه، نوار پایین، داک) بعد یک بار خواندن اندازه‌ها — قبلاً بین نوشتن‌ها دو بار کل صفحه چیده می‌شد */V.innerHTML=R[0]();A.innerHTML=R[1]?R[1]():'';dockPaint();if(same&&V.scrollTop!==sy)V.scrollTop=sy;/* برگشت به صفحه قبلی = همان‌جای اسکرول (SCRM) */if(!sameV)scrBack(V);dockInd();if(cur==='home')homeLayout();paintBars();if(fs)flipPlay(V,fs);tmSync();if(typeof phPaint==='function')phPaint(document);if(window.edgeZ)edgeZ();
  if(turn){V.classList.remove('in','bk');turn()}else if(anim&&!noAnim&&!sameV&&!fin){V.classList.remove('in','bk');void V.offsetWidth;V.classList.add('in');if(navBack)V.classList.add('bk')}else V.classList.remove('in','bk');navBack=false;noAnim=false;
  ({bank:bindBank,bdoc:bdBind,banks:bindCusts,sell:bindSell,custs:bindCusts,cust:bindCust,inv:bindInv,buy:bindBuy,ent:bindEnt,find:bindFind,backups:()=>{if(!BK&&!bkErr)loadBk()},bulk:bindBulk,split1:bindSplit1,lday:bindLday,users:bindUsers,invset:bindInvSet,stock:bindStock,phreq:bindPhreq,chg:bindChg,bcl:bindBcl,chats:chtsBind,chat:chtBind})[cur]?.()}finally{window.__audbg--}}
/* ============ نوار تاریخ‌ها (هوشمند) ============ */
function dstrip(){const L=datesWith(),t=todayISO();if(!L.some(x=>x.iso===t))L.unshift({iso:t,n:0,s:0,bad:0});if(!L.some(x=>x.iso===dateVal))L.push({iso:dateVal,n:0,s:0,bad:0});
  L.sort((a,b)=>a.iso<b.iso?1:-1);return `<div class="dstrip">${L.slice(0,20).map(x=>{const D=dates(x.iso),r=relDay(x.iso);return `<button class="dpill${x.iso===dateVal?' on':''}${x.bad?' err':''}" data-act="pickDate" data-iso="${x.iso}"><b>${['امروز','دیروز','فردا'].includes(r)?r:toFa(D.jd)+' '+JM[D.jm-1]}</b><small>${x.n?fmt(x.n)+' واریزی':'خالی'}</small></button>`}).join('')}</div>`}
/* ============ خانه ============ */
function userInit(u){return u?[...u.trim()][0]:'؟'}
/* ============ خانه (سبک بلوبانک) ============ */
let homeF='all',homeOpen=new Set(),homeP='',homePick=false;
const isOkE=x=>{const t=entSt(x);return !!t&&t[1]==='ok'};
function rowSt(x){const t=entSt(x);return x.level===2?'bad':t?(t[1]==='ok'?'ok':(t[1]==='fail'||t[1]==='rd')?'fail':'pend'):'new'}
function payLab(iso){if(!iso)return '';const r=relDay(iso),t=todayISO();if(['امروز','دیروز','فردا'].includes(r))return r;if(iso===isoAdd(t,2))return 'پس‌فردا';const D=dates(iso);return toFa(D.jd)+' '+JM[D.jm-1]}
let ROWRND=null,AM=null,ROWDATE=false,ROWSRC=true,ROWTRK=false,ROWMOVE=false,ROWTAP='openEnt';
function allocMap(){const m=new Map(),VM=new Map(validated().map(r=>[r.id,r]));Object.values(drafts||{}).forEach(L=>{const G={};(L||[]).forEach(p=>{const k=String(p.src&&p.src.id!=null?p.src.id:(p.src||{}).name)+'|'+partPay(p,VM);(G[k]=G[k]||[]).push(p)});Object.values(G).forEach(A=>A.forEach((p,i)=>(p.ids||[]).forEach(id=>m.set(id,{src:(p.src&&p.src.name)||'',sent:!!p.sent,rnd:i+1,rn:A.length}))))});batches.forEach(b=>b.items.forEach(x=>{const o=m.get(x.id)||{};m.set(x.id,{...o,src:x.src||o.src||'',sent:true,tn:x.tn||''})}));m.forEach(v=>{v.key=v.src+(v.rn>1?' · مرحله '+toFa(v.rnd):'')});return m}
/* v63.7 (خواسته صاحب اپ): در همه فهرست‌ها اگر صاحب حساب با مشتری فرق دارد، یک سطر جدا زیر نام «صاحب حساب: …» نشان داده شود؛
   نبودن این سطر یعنی مشتری و صاحب حساب یکی است. ردیف‌های لیست بانک (item) صاحب حساب را از خود واریزی می‌گیرند */
const hnz=s=>clean(String(s||'')).replace(/^(آقای|آقا|خانم|سرکار خانم|جناب آقای)\s+/,'').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\s]+/g,' ').trim().toLowerCase();
function holdOf(x){if(!x)return '';let h=x.holder;if(!h&&x.id!=null){const e=entries.find(q=>q.id===x.id);h=e&&e.holder}h=clean(h||'');return h&&hnz(h)!==hnz(x.name)?h:''}
const holdLine=x=>{const h=holdOf(x);return h?`<small class="bhold" aria-label="صاحب حساب ${esc(h)}">${ic('bank')}<b>${esc(h)}</b></small>`:''};
/* v63.9 (خواسته صاحب اپ): در متن‌های کپی (تکی و لیست) نام صاحب حساب اول می‌آید و نام مشتری دیگر کپی نمی‌شود؛ اگر صاحب حساب ثبت نشده، همان نام مشتری */
/* v125.6 (صاحب اپ: «کد ملی صاحب حساب هم می‌خواهم»): کد ملی خود صاحب حساب بانکی (e.hnid)؛ بخش‌های جداشده از ریشه می‌خوانند */
function hnidOf(x){if(!x)return '';let v=x.hnid;if(!v&&x.id!=null){const e=entries.find(q=>q.id===x.id);v=e&&e.hnid;if(!v){const r=x.splitOf!=null?x.splitOf:e&&e.splitOf;if(r!=null){const R=entries.find(q=>q.id===r);v=R&&R.hnid}}}return toEn(String(v||'')).replace(/\D/g,'').slice(0,10)}
function accName(r){if(!r)return '';let h=r.holder;if(!h&&r.id!=null){const e=entries.find(q=>q.id===r.id);h=e&&e.holder}return clean(h||'')||fullName(r)}
/* v90.9 (خواسته صاحب اپ: «اسم صاحب حساب اصلاً دیده نمی‌شود»): در ردیف واریزی، خط دوم وقتی صاحب حساب فرق دارد = کادر طلایی با لوگوی بانک + نام صاحب حساب
   که اولویت کامل دارد (تا تمام عرض ستون نام را می‌گیرد)؛ نام بانک و «واریز… · فاکتور…» فقط اگر جا بماند بعدش می‌آید (جا نشد، کامل پنهان می‌شود). سطر اضافه نمی‌شود. */
/* v120.0: در ردیف‌های لیست واریز (ROWTRK) به‌جای «واریز دیروز» (همه ردیف‌های یک لیست یک روز دارند) زمان ثبت واریزی entRegH (15zz-zzzq) */
// نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ. وضعیت واریز و شماره سند بانک روی همان ردیف.
function homeRow(x,bankProof){
  // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ. تسویه از سند بانک همان ردیف گیرنده با رسید همان بخش است.
  const part=bankProof?.settlement;
  const st=part?(part.st==='wait'?'pend':'ok'):rowSt(x),t=part?[st==='ok'?'تسویه شده':'در انتظار تأیید']:entSt(x),al=(AM||(AM=allocMap())).get(x.id);
  const ico=st==='ok'?ic('check'):st==='fail'?'<b>✕</b>':st==='bad'?'<b>!</b>':st==='pend'?ic('clock'):`<b>${esc(userInit(fullName(x)||'؟'))}</b>`;
  /* v91.9: «مانده» همان واریزی است، نه واریزی تازه — برچسب خودش را دارد */
  const remL=!!x.rem&&x.splitOf!=null&&!x.sentBid&&st!=='bad',lab=st==='bad'?'خطادار':remL?'مانده واریزی':t?t[0]:'ثبت شده';
  const rn=ROWRND&&ROWRND.get(x.id);
  const hasRc=part||ROWTRK&&(x.sentBid&&!!entBI(x)||x.full&&(x.settles||[]).length);
  const receipt=(n,act,attrs)=>`<button type="button" class="stlc brc${n?' on':''}" data-act="${act}" ${attrs} aria-label="${n?'رسیدهای واریز':'افزودن رسید'}">${ic(n?'cam':'plus')}${n>1?`<em>${toFa(n)}</em>`:''}</button>`;
  const inner=`<div class="brw ${st}${hasRc?' hasrc':''}${rn?' rn'+((rn-1)%2):''}">${rn?`<span class="rntag">مرحله ${toFa(rn)}</span>`:''}<button class="brh" data-act="openEnt" data-id="${x.id}"><span class="bri">${ico}</span><span class="tx"><b>${esc(part?bankProof.recipient:fullName(x)||'—')}</b>${(h=>h?`${(()=>{const pill=`<span class="bhold bhk" aria-label="صاحب حساب ${esc(h)}">${bankBadge(x.bankShow)||ic('bank')}<b>${esc(h)}</b></span>`,rg=ROWTRK?entRegH(x):'';return `<small class="bkl hh">${rg?`<span class="rgw">${pill}${rg}</span>`:pill}`})()}<span class="bkt">${esc(x.bankShow||'بانک نامشخص')}${x.pcs?'، '+toFa(x.pcs)+' بخشی':''}${x.payDate&&!ROWTRK&&!part?' · واریز '+esc(payLab(x.payDate)):''}${x.code?' · فاکتور '+esc(toEn(x.code)):''}</span></small>`:`<small class="bkl">${bankBadge(x.bankShow)}${ROWTRK?entRegH(x):''}<span>${esc(x.bankShow||'بانک نامشخص')}${x.pcs?'، '+toFa(x.pcs)+' بخشی':''}${x.payDate&&!ROWTRK&&!part?' · واریز '+esc(payLab(x.payDate)):''}${x.code?' · فاکتور '+esc(toEn(x.code)):''}</span></small>`)(holdOf(x))}${ROWDATE||(ROWSRC&&al&&al.src)?`<span class="rchips">${ROWDATE?`<span class="rdate">${ic('cal')}واریز ${esc(payLab(x.payDate||x.entryDate))}${['امروز','دیروز','فردا','پس‌فردا'].includes(payLab(x.payDate||x.entryDate))?'، '+esc(toFa(dates(x.payDate||x.entryDate).jd)+' '+JM[dates(x.payDate||x.entryDate).jm-1]):''}</span>`:''}${ROWSRC&&al&&al.src?`<span class="rsw"><span class="rsrc">${ic('split')}<em>${esc(al.src)}</em></span>${al.rn>1?`<span class="rrd r${Math.min(al.rnd,3)}">مرحله ${toFa(al.rnd)}</span>`:''}</span>`:''}</span>`:''}</span><span class="brv"><b>${fmt(part?part.amount:x.full?x.total:x.amount)} <i>تومان</i></b><small${remL?' class="remlb"':''}>${lab}</small>${bankProof?.t?`<small class="ldDocStub">سند ${esc(toFa(bankProof.t.no))} · ${esc(bkListDate(bankProof.t))}</small>`:''}</span></button>${part?(()=>{
    const n=new Set([...stImgs(part),...depInvoiceKeys(x,part,bankProof.t)]).size;
    return part.id!=null&&(n||can('edit'))?receipt(n,'trPhoto',trLink(x,part)):''
  })():ROWTRK&&x.sentBid?(()=>{const q=entBI(x);if(!q)return '';const n=itImgs(q.b,q.it).length;return n||can('track')?receipt(n,'galIt',`data-id="${esc(x.id)}"`):''})():ROWTRK&&x.full&&(x.settles||[]).length?(()=>{/* v61.1: تسویه با مشتری: رسید تسویه هم از همین لیست */const e=entries.find(z=>z.id===x.id)||x,n=(e.settles||[]).reduce((s,z)=>s+stImgs(z).length,0);return n||can('edit')?`<button class="stlc brc${n?' on':''}" data-act="galFs" data-id="${x.id}" aria-label="${n?'رسیدهای تسویه':'افزودن رسید تسویه'}">${ic(n?'cam':'plus')}${n>1?`<em>${toFa(n)}</em>`:''}</button>`:''})():''}</div>`;
  if(part)return inner;
  const bi=x.sentBid?stOf(x.id):null,R0=[['cpEnt','کپی','copy','#b8862b']];
  if(bi==='pending'||bi==='fail')R0.unshift(['entOk','تأیید','check','#178049']);else if(bi==='ok')R0.unshift(['entUnok','لغو تأیید','undo','#6b7385']);
  /* ویرایش و انتقال به منبع در همه بخش‌ها (خانه، جستجو، لیست، منبع) */
  if(!x.full&&can('split')&&!(x.level===2&&!x.sentBid))R0.splice(1,0,['entMove',x.sentBid||(AM&&AM.get(x.id))?'انتقال':'منبع','split','#6b5bd6']);
  if(can('edit'))R0.push(['entEditGo','ویرایش','edit','#3b6fd6']);
  const L0=[['del','حذف','trash','#d23c48']];if(bi==='pending'||bi==='ok')L0.unshift(['entTkF','ناموفق','x','#d23c48']);
  return swW(inner,{r:R0,l:L0,data:{id:x.id}})}

/* v78.8 امنیت (CSP): جایگزین onerror درون‌خطی آرم بانک — اگر عکس آرم نیامد، همان برچسب رنگی حروف بانک */
document.addEventListener('error',e=>{const im=e.target;if(!im||im.tagName!=='IMG'||!im.classList.contains('bki')||im.dataset.fb==null)return;const sp=document.createElement('span');sp.className='bkb'+(im.dataset.fx?' '+im.dataset.fx:'');sp.style.setProperty('--bc',im.dataset.fc||'');sp.textContent=im.dataset.fb;im.replaceWith(sp)},true);
