/* ============ v117.6 (خواسته صاحب اپ، عکس اندروید: «وقتی پنجره مشخصات مشتری باز میشه باید جامپ بزنه و هر ردیف رو سریع نشون بده،
   نه اینکه شماره زیر کیبرد باشه») ============
   هر فیلدی که داخل یک پنجره (#sheet) فوکوس می‌گیرد — با باز شدن پنجره (sheetFocus با preventScroll)، با زدن «بعدی» کیبورد یا لمس —
   بعد از بالا آمدن کیبورد خودش بالای کیبورد دیده می‌شود: نزدیک‌ترین قاب اسکرول‌دار همان‌قدر جابه‌جا می‌شود که ردیف کامل
   (برچسب + خانه) و کمی از ردیف بعدی دیده شود. وقتی کیبورد فقط روی صفحه می‌نشیند (صفحه کوچک نمی‌شود)، ته پنجره به اندازه کیبورد جا
   می‌گیرد (--kbh) تا فیلدهای آخر هم بتوانند بالا بیایند. صفحه‌کلیدهای خود برنامه (inputmode=none) دست نمی‌خورند. */
const kbVisB=()=>{if(window.__kbB)return window.__kbB;const v=window.visualViewport;return v?v.offsetTop+v.height:innerHeight};
function kbScroller(el){let p=el.parentElement;while(p&&p!==document.body){const s=getComputedStyle(p);if(/(auto|scroll)/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+2)return p;if(p.id==='ov')break;p=p.parentElement}return null}
function kbTyping(el){return !!el&&!el.readOnly&&!el.disabled&&el.inputMode!=='none'&&((el.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|file|range|color)$/i.test(el.type||''))||el.tagName==='TEXTAREA')}
function kbReveal(el,smooth){if(!el||!el.isConnected||document.activeElement!==el||!el.closest('#sheet'))return;
  const h=Math.max(0,Math.round(innerHeight-kbVisB()));document.documentElement.style.setProperty('--kbh',h+'px');
  const S=kbScroller(el);if(!S)return;const box=el.closest('.f6r,.ef,.f6g>div,.kv,.fsearch,.ckf,.bf3e,.ckbig,label')||el,r=box.getBoundingClientRect(),sr=S.getBoundingClientRect();
  const hd=S.querySelector(':scope>.sh-h'),hb=hd&&/sticky|fixed/.test(getComputedStyle(hd).position)?hd.getBoundingClientRect().bottom:sr.top;
  const top=Math.max(sr.top,hb)+8,bot=Math.min(sr.bottom,kbVisB())-14;if(bot-top<40)return;
  let d=0;if(r.bottom>bot)d=r.bottom-bot+Math.min(48,Math.max(0,(bot-top-r.height)/3));else if(r.top<top)d=r.top-top;
  if(Math.abs(d)<2)return;S.scrollBy({top:d,behavior:smooth&&!RM()?'smooth':'auto'})}
(()=>{let T=[];const run=el=>{T.forEach(clearTimeout);T=[60,280,560,900].map((ms,i)=>setTimeout(()=>kbReveal(el,i<2),ms))};
  document.addEventListener('focusin',e=>{const el=e.target;if(kbTyping(el)&&el.closest&&el.closest('#sheet'))run(el)});
  const rs=()=>{const el=document.activeElement;if(kbTyping(el)&&el.closest('#sheet'))run(el);else document.documentElement.style.setProperty('--kbh','0px')};
  if(window.visualViewport)visualViewport.addEventListener('resize',rs);addEventListener('resize',rs)})();
