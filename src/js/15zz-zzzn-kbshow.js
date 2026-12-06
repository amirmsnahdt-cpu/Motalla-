/* ============ v117.6 (خواسته صاحب اپ، عکس اندروید: «وقتی پنجره مشخصات مشتری باز میشه باید جامپ بزنه و هر ردیف رو سریع نشون بده،
   نه اینکه شماره زیر کیبرد باشه») ============
   هر فیلدی که داخل یک پنجره (#sheet) فوکوس می‌گیرد — با باز شدن پنجره (sheetFocus با preventScroll)، با زدن «بعدی» کیبورد یا لمس —
   بعد از بالا آمدن کیبورد خودش بالای کیبورد دیده می‌شود: نزدیک‌ترین قاب اسکرول‌دار همان‌قدر جابه‌جا می‌شود که ردیف کامل
   (برچسب + خانه) و کمی از ردیف بعدی دیده شود. وقتی کیبورد فقط روی صفحه می‌نشیند (صفحه کوچک نمی‌شود)، ته پنجره به اندازه کیبورد جا
   می‌گیرد (--kbh) تا فیلدهای آخر هم بتوانند بالا بیایند. صفحه‌کلیدهای خود برنامه (inputmode=none) دست نمی‌خورند. */
const kbVisB=()=>{if(window.__kbB)return window.__kbB;const v=window.visualViewport;return v?v.offsetTop+v.height:innerHeight};
function kbScroller(el){let p=el.parentElement;while(p&&p!==document.body){const s=getComputedStyle(p);if(/(auto|scroll)/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+2)return p;if(p.id==='ov')break;p=p.parentElement}return null}
function kbTyping(el){return !!el&&!el.readOnly&&!el.disabled&&el.inputMode!=='none'&&((el.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|file|range|color)$/i.test(el.type||''))||el.tagName==='TEXTAREA')}
/* v120.3 (صاحب اپ، عکس تنظیمات فاکتور: «وقتی روی یه کادری زده میشه باید اون کادر دیده بشه نه اینکه بره زیر؛ در همه قسمت‌ها، با بعدی هم»):
   همین کار حالا در هر صفحه (#view)، کشوی تنظیمات و هر قاب اسکرول‌دار دیگر هم انجام می‌شود، نه فقط در پنجره‌ها. بالای جای دید = زیر هر
   چیز چسبان/ثابتی که روی قاب افتاده (پیش‌نمایش و زبانه‌های تنظیمات فاکتور، سرتیترهای چسبان) — با elementFromPoint پیدا می‌شود.
   ردیف سند (#qa) قفل خودش را دارد (qaPin) و دستگاه‌های تسویه صفحه‌کلید خودشان؛ به آن‌ها دست نمی‌زند. */
function kbOk(el){if(!el||!el.closest)return false;if(el.closest('#sheet'))return true;if(el.closest('#qa,.ptm,#ov,.mgxc'))return false;if(typeof qaPinned==='function'&&qaPinned())return false;return !!el.closest('#view,.cdw,#app')}
function kbStk(e){for(let p=e;p&&p!==document.body&&p!==document.documentElement;p=p.parentElement){const ps=getComputedStyle(p).position;if(ps==='sticky'||ps==='fixed')return true}return false}
function kbTop(S,sr,x){const lim=Math.min(sr.bottom,kbVisB())-60;let y=Math.max(sr.top,0)+1;for(let i=0;i<80&&y<lim;i++){const e=document.elementFromPoint(x,y);if(!e||e===S||!kbStk(e)||(S.contains(e)&&!kbStk2(e,S)))break;y+=6}return y}
function kbStk2(e,S){for(let p=e;p&&p!==S;p=p.parentElement){const ps=getComputedStyle(p).position;if(ps==='sticky'||ps==='fixed')return true}return false}
function kbReveal(el,smooth){if(!el||!el.isConnected||document.activeElement!==el||!kbOk(el))return;
  const h=Math.max(0,Math.round(innerHeight-kbVisB()));document.documentElement.style.setProperty('--kbh',h+'px');
  const S=kbScroller(el);if(!S)return;const box=el.closest('.f6r,.ef,.f6g>div,.kv,.fsearch,.ckf,.bf3e,.ckbig,.ivr,label')||el,r=box.getBoundingClientRect(),sr=S.getBoundingClientRect();
  const hd=S.querySelector(':scope>.sh-h'),hb=hd&&/sticky|fixed/.test(getComputedStyle(hd).position)?hd.getBoundingClientRect().bottom:sr.top;
  const x=Math.max(sr.left+6,Math.min(sr.right-6,(r.left+r.right)/2));
  let top=Math.max(sr.top,hb,kbTop(S,sr,x))+8;const bot=Math.min(sr.bottom,kbVisB())-14;if(bot-top<Math.min(60,r.height+8))top=Math.max(sr.top,hb)+8;/* چسبان آن‌قدر بزرگ است که جا نمی‌ماند: همان بالای قاب */if(bot-top<40)return;
  let d=0;if(r.bottom>bot)d=r.bottom-bot+Math.min(48,Math.max(0,(bot-top-r.height)/3));else if(r.top<top)d=r.top-top;
  if(r.height>bot-top&&el.getBoundingClientRect)d=el.getBoundingClientRect().top-top-4;/* ردیف بلندتر از جای دید: خود خانه بالای جای دید */
  if(Math.abs(d)<2)return;S.scrollBy({top:d,behavior:smooth&&!RM()?'smooth':'auto'})}
(()=>{let T=[];const run=el=>{T.forEach(clearTimeout);T=[60,280,560,900].map((ms,i)=>setTimeout(()=>kbReveal(el,i<2),ms))};
  document.addEventListener('focusin',e=>{const el=e.target;if(kbTyping(el)&&kbOk(el))run(el)});
  const rs=()=>{const el=document.activeElement;if(kbTyping(el)&&kbOk(el))run(el);else document.documentElement.style.setProperty('--kbh','0px')};
  if(window.visualViewport)visualViewport.addEventListener('resize',rs);addEventListener('resize',rs)})();
