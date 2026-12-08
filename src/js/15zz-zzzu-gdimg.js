/* ============ v120.6 عکس کالا ============
   صاحب اپ: «در هنگام کالای ساخته و کالای جدید می‌خواهم عکس کالا هم بتوانم اضافه کنم».
   یک عکس برای هر کالا: cfg.gimg[نام کالا] = کلید عکس (مثل عکس پروفایل مشتری: کوچک‌شده با shrink، در IndexedDB گوشی + سرور /api/img، هم‌گام با همه گوشی‌ها).
   جای گذاشتن: پنجره «کالای تازه» (GN.img، با «ساختن کالا» ذخیره می‌شود) و پنجره «فی، عکس و موجودی» هر کالا (GI.img، با «ذخیره»).
   جای دیدن: کنار نام کالا در فهرست کارهای سند (wrapG در dkList) و صفحه «موجودی کالاها» (stkRow)؛ زدن روی عکس در دو پنجره = عکس بزرگ (gimView).
   تصویر کوچک ۱۶۰ پیکسلی یک بار ساخته و در حافظه نگه داشته می‌شود (GIMC) تا فهرست‌ها سبک بمانند. */
const GIMC=new Map(),GIML=new Set();
const gimOf=k=>{try{const g=cfgRec().gimg;return (g&&k&&g[k])||''}catch(_){return ''}};
function gimThumb(src){return new Promise(res=>{const im=new Image();im.onload=()=>{try{const m=160,s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.8))}catch(_){res(src)}};im.onerror=()=>res('');im.src=src})}
/* بارگیری تنبل: بعد از ساخته شدن HTML، همه <img data-gk> با همین کلید پر می‌شوند */
/* v124.7: صف کوچک (دو عکس هم‌زمان) — صورت‌حساب‌های پرعکس همه عکس‌ها را یک‌جا باز نکنند */
const GIMQ=[];let gimRun=0;function gimNext(){while(gimRun<2&&GIMQ.length){const f=GIMQ.shift();gimRun++;f().finally(()=>{gimRun--;gimNext()})}}
function gimLoad(key){if(!key||GIMC.has(key)||GIML.has(key))return;GIML.add(key);GIMQ.push(async()=>{let t='';try{const v=await imgGet(key);if(v)t=await gimThumb(v)}catch(_){}GIML.delete(key);GIMC.set(key,t);
  document.querySelectorAll('img.gdim').forEach(im=>{if(im.dataset.gk!==key)return;if(t)im.src=t;else{const p=im.parentElement;if(p){p.classList.remove('gdph');im.replaceWith(document.createRange().createContextualFragment(ic(p.dataset.gi||'ring')))}}})});setTimeout(gimNext,0)}
const gimImg=key=>{const t=GIMC.get(key);if(t==null)gimLoad(key);return `<img class="gdim" data-gk="${esc(key)}"${t?` src="${t}"`:''} alt="" draggable="false">`};
/* ردیف فهرست سند: نماد ردیف همان عکس کالا می‌شود */
const gimRow=(h,k)=>{const key=gimOf(k);if(!key)return h;return h.replace(/<span class="av">[\s\S]*?<\/span>/,`<span class="av gdph" data-gi="ring">${gimImg(key)}</span>`)};
/* بخش عکس در پنجره‌ها: w = n (کالای تازه) | i (فی، عکس و موجودی) */
const gimCur=w=>w==='n'?(GN&&GN.img)||'':(GI&&GI.img)||'';
function gimPick(w){const key=gimCur(w);
  return `<div class="gimw${key?' on':''}" id="gim${w}">${key?`<button type="button" class="gimp" data-act="gimView" data-w="${w}" aria-label="دیدن عکس کالا">${gimImg(key)}</button>`:`<label class="gimp" aria-label="عکس کالا از گالری"><span class="gime">${ic('cam')}<small>عکس</small></span><input type="file" accept="image/*" data-gdph="${w}" hidden></label>`}
  <div class="gimt"><b>عکس کالا <i>اختیاری</i></b><small>${key?'کنار نام کالا در فهرست سند و موجودی دیده می‌شود':'دوربین یا گالری · کنار نام کالا در فهرست سند دیده می‌شود'}</small>
    <span class="gima">${phPair(null,{cls:'sm',attr:'data-gdph="'+w+'"',multi:false})}${key?`<button type="button" class="gimx" data-act="gimDel" data-w="${w}" aria-label="حذف عکس کالا">${ic('trash')}</button>`:''}</span></div></div>`}
function gimRe(w){const o=$('gim'+w);if(!o)return;o.outerHTML=gimPick(w);const n=$('gim'+w);if(n&&!RM()&&n.animate){const p=n.querySelector('.gimp');if(p)p.animate([{transform:'scale(.86)',opacity:.4},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.2,1.2,.4,1)'})}}
document.addEventListener('change',async ev=>{const t=ev.target;if(!t||!t.dataset||t.dataset.gdph==null)return;const w=t.dataset.gdph,f=t.files&&t.files[0];t.value='';if(!f)return;
  try{const d=await shrink(f),k=newImgKey('gd');if(!(await imgPut(k,d))){toast('حافظه پر است؛ عکس ذخیره نشد',true);return}GIMC.set(k,await gimThumb(d));
    if(w==='n'){if(!GN)return;GN.img=k}else{if(!GI)return;GI.img=k}gimRe(w);toast(w==='n'?'عکس کالا گذاشته شد · «ساختن کالا» را بزنید':'عکس کالا گذاشته شد · «ذخیره» را بزنید')}catch(e){toast('این عکس خوانده نشد',true)}});
ACT.gimDel=d=>{if(d.w==='n'){if(GN)GN.img=''}else if(GI)GI.img='';gimRe(d.w)};
/* عکس بزرگ: لایه ساده روی همه چیز؛ هر جا زده شود بسته می‌شود */
ACT.gimView=async d=>{const key=gimCur(d.w);if(!key)return;const o=document.createElement('div');o.className='gimv';o.setAttribute('role','dialog');o.innerHTML=`<img alt=""><button type="button" class="gimvx" aria-label="بستن">${ic('x')}</button>`;
  o.addEventListener('click',e=>{e.stopPropagation();o.remove()});document.body.appendChild(o);const v=await imgGet(key);const im=o.querySelector('img');if(v&&im)im.src=v;else{o.remove();toast('عکس پیدا نشد',true)}};
/* v124.7 (صاحب اپ: «عکس‌ها را بتوانم ببینم؛ کلاً هر قسمت»): هر عکس کوچک کالا یا تکه (img.gdim — صفحه موجودی، فهرست کارهای سند، جدول تکه‌ها،
   جستجو با عکس) با لمس بزرگ باز می‌شود؛ همان نمایشگر عکس سند (zvOpen، بزرگ‌نمایی با دو انگشت، ورق زدن بین عکس‌های همان مورد)، نه کار ردیف. */
document.addEventListener('click',e=>{const im=e.target&&e.target.closest&&e.target.closest('img.gdim,.skph,.phst,.txph');if(!im||im.closest('.gimp,.zv,#zv'))return;
  const w=im.closest('[data-gks]')||im,g=im.matches('img.gdim')?im:im.querySelector('img.gdim,img[data-ik]');const K=String((w.dataset&&w.dataset.gks)||'').split(',').filter(Boolean);
  const k0=g&&(g.dataset.gk||g.dataset.ik);const keys=K.length?K:k0?[k0]:[];if(!keys.length||(g&&g.matches('img.gdim')&&!g.getAttribute('src')&&!K.length))return;
  e.preventDefault();e.stopPropagation();const row=im.closest('[data-k],.sk2r,.dkrw');const n=(w.dataset&&w.dataset.gn)||(row&&row.querySelector('b')&&row.querySelector('b').textContent)||'عکس';
  try{GAL={k:'view',keys,name:n};zvOpen(0)}catch(err){}},true);
/* نام کالا عوض شود: عکس، فی و «تعدادی» با نام تازه می‌روند (قبلاً فی و تعدادی جا می‌ماندند) */
{const _ren=ACT.gdRenOk;ACT.gdRenOk=d=>{const k=d.k,I=$('gdN'),n=clean((I&&I.value)||''),r=cfgRec(1),ok=n&&n!==k&&!goodsList().some(x=>nzName(x)===nzName(n));
  if(ok)['gimg','gfee','gcnt'].forEach(f=>{if(r[f]&&r[f][k]!=null){r[f]={...r[f],[n]:r[f][k]};delete r[f][k]}});_ren(d)}}
