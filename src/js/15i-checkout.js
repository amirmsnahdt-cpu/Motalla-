/* ============ v60.9: تسویه سند فروش — بعد از «ثبت سند» پنجره تسویه باز می‌شود (مثل کیمیا: تسویه هر فاکتور در همان فاکتور) ============
   راه‌ها: حواله از مشتری (به حساب مشتری‌ای که به او بدهکاریم، یا به فروشنده یک واریزیِ ارسال‌نشده)، کارتخوان، حواله به بانک ما، نقد، تعویض طلا.
   ساختار داده عوض نمی‌شود: همه در sv.pays (cash|pos|hav|cust) و تعویض طلا یک ردیف «خرید طلا» در sv.xr با cat:'تعویض'.
   تنها روش تازه: m:'dep' = خریدار مستقیم به فروشنده یک واریزی پرداخت می‌کند → در همان واریزی یک «تسویه از مشتری» با byInv ثبت می‌شود
   (بدون ثبت جداگانه در حساب خریدار؛ اثرش همین ردیف سند است). حذف سند، آن تسویه را هم برمی‌دارد. */
let CK=null;
/* v61.44: تسویه حساب بدون کالا — وقتی سند کالا/طلا/سکه ندارد، پنجره تسویه روی «مانده حساب» مشتری کار می‌کند
   (مانده قبلی + دریافت/پرداخت‌های همین سند)؛ با کالا، روی مانده همین سند. مثبت = طلبکاریم */
const ckAcct=()=>!!(sv&&svCu()&&!sv.items.length&&!(sv.xr||[]).length);
/* v61.47: هدف تسویه از خانه‌ای که زده شد: p = مانده قبلی، d = همین سند، f = مانده نهایی (پیش‌فرض: با کالا سند، بی‌کالا نهایی).
   مانده قبلی تا وقتی سند هنوز تسویه نشده دست‌نخورده است؛ اگر دریافت/پرداخت از سند گذشت، اضافه‌اش از قبلی کم می‌شود */
const ckTg=()=>{const t=CK&&CK.tg;if(!svCu())return 'd';if(ckAcct()&&!(CK?.unit&&t==='d'))return t==='p'?'p':'f';return t==='p'||t==='f'?t:'d'};
function ckPrev(){const r=svBalL().find(z=>z[0]==='r')||['r',0,0,0];if(CK?.unit&&!r[1])return 0;const Y=sv.pays.reduce((s,p)=>s+pAmt(p),0),G=r[2]-Y;return G&&r[2]&&Math.sign(G)===Math.sign(r[2])?-r[1]:-r[3]}
// v132.7 خواسته صاحب اپ، دستگاه در مسیر حساب دیگر فقط ماندهٔ تخصیص را پیشنهاد می‌دهد.
const ckRest=()=>{if(CK?.next)return CK.next.amount;const t=ckTg();return t==='p'?ckPrev():t==='f'?-svRBal():svTot().rest};
const ckOut=()=>ckRest()<0;
/* v118.4 (خواسته صاحب اپ: «در نقدی تیکی که از همین قسمت دریافت یا پرداخت زد»): جهت نقدی را کاربر می‌تواند برعکس کند (CK.cd = 'i' دریافت / 'o' پرداخت)؛
   بدون انتخاب همان جهت مانده سند (ckOut). جهت هر دستگاه = ckDevOut؛ رنگ کادر دستگاه = ckTone (آبی دریافت، قرمز پرداخت، سبز وقتی همین مبلغ سند را تسویه می‌کند) */
const ckCashOut=()=>CK&&CK.m==='cash'&&CK.cd?CK.cd==='o':ckOut();
const ckDevOut=()=>{const m=CK&&CK.m||'';return m==='cash'?ckCashOut():/^xq:/.test(m)?!(ckXv(m.slice(3))>0):m==='pos'?!!CK.posOut:ckOut()};
function ckTone(){const m=CK&&CK.m||'',a=+CK.amount||0;if(/^xq:/.test(m)){const v=ckXv(m.slice(3));return Math.abs(Math.abs(v)-a)<1e-6?'z':v>0?'b':'r'}
  const o=ckDevOut(),R=ckRest(),af=o?R+a:R-a;return Math.abs(af)<1?'z':o?'r':'b'}
// v135.0 خواسته صاحب اپ، اندازه مبلغ حواله با تعداد ارقام هماهنگ شود
function ckTransferSize(){
  const A=$('ckA');if(A&&A.closest('#posD')&&CK&&(CK.m==='cust'||CK.m==='dep')){
    const v=A.value;A.style.setProperty('--ckUnits',Math.max(6.11,(v.replace(/,/g,'').length*.61+(v.match(/,/g)||[]).length*.31)).toFixed(2))
  }
}
function ckToneP(){ckTransferSize();
  // v137.9 خواسته صاحب اپ، تغییر مبلغ نباید تأیید قبلی را به حوالهٔ جدید منتقل کند.
  if(CK?.okr&&!ckReceiptOK())ACT.ckOkr();else trCheckoutLive();
  const total=$('ckPosTotal');
  if(total&&CK?.m==='pos'){
    const {label,amount}=ckPosBalance();
    if(total.firstElementChild.textContent!==label)total.firstElementChild.textContent=label;
    total.querySelector('b').textContent=amount
  }
  const D=$('posD');if(!D||!CK||D.classList.contains('wz'))return;D.classList.toggle('dvz',ckTone()==='z');D.classList.toggle('dvo',ckDevOut())}
const ckCdH=()=>{const o=ckCashOut();return `<span class="ptdir" role="group" aria-label="جهت نقدی"><button type="button" class="${o?'':'on'}" data-act="ckCd" data-v="i" aria-pressed="${!o}">دریافت</button><button type="button" class="o${o?' on':''}" data-act="ckCd" data-v="o" aria-pressed="${o}">پرداخت</button></span>`};
/* v91.7 (خواسته صاحب اپ: «کارتخوان و بقیه روش‌های تسویه با آیکون‌های انیمیشنی که با دیدنش آدم بفهمد برای چه کاری است»):
   هر روش یک نقاشی کوچک متحرک دارد (SVG درون‌خطی، حرکت با CSS): کارت که در کارتخوان می‌رود، سکه که به بانک می‌رود یا از آن بیرون می‌آید،
   سکه بین دو نفر، اسکناس، شمش‌هایی که جابه‌جا می‌شوند، برچسب تخفیف، تومان که طلا می‌شود. o = جهت پرداخت (برعکس) */
/* v102.1 (صاحب اپ: «دکمه‌ها، انیمیشن‌ها و لوگوهای روی دکمه‌ها مینیمال‌تر و جالب‌تر»): آیکون خطی ساده (۲۴×۲۴، یک رنگ، خط ۱٫۸) در مربع رنگی کم‌رنگ؛
   فقط یک بار هنگام باز شدن کشیده می‌شود (pathLength=1، CSS ckDraw) و بعد ثابت است — ckAni با ۱۳ انیمیشن همیشگی روی گوشی کند لگ می‌ساخت */
const CKIC={pos:['g','<rect x="5" y="2.5" width="14" height="19" rx="3"/><rect x="8" y="5.5" width="8" height="5" rx="1.2"/><path d="M9 14.5h.01M12 14.5h.01M15 14.5h.01M9 18h.01M12 18h.01M15 18h.01"/>'],
  hav:['b','<path d="M3 9.5 12 4l9 5.5"/><path d="M5.5 11v6.5M10 11v6.5M14 11v6.5M18.5 11v6.5"/><path d="M3 20.5h18"/>'],
  dep:['v','<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 19c.6-3 2.6-5 5-5s4.4 2 5 5"/><path d="M14.2 18.6c.4-2.2 1.5-3.7 2.8-3.7s2.4 1.5 2.8 3.7"/>'],
  cash:['e','<rect x="2.5" y="6" width="19" height="12" rx="2.6"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.6h.01M18 14.4h.01"/>'],
  gx:['a','<path d="M4 8.5h13.5l-3.2-3.2"/><path d="M20 15.5H6.5l3.2 3.2"/>'],
  off:['r','<path d="M20.4 13.6 13.6 20.4a1.8 1.8 0 0 1-2.6 0L3.5 12.9V3.5h9.4l7.5 7.5a1.8 1.8 0 0 1 0 2.6z"/><circle cx="8" cy="8" r="1.5"/>'],
  qlk:['a',IC.qlk],
  // v140.2 خواسته صاحب اپ، پولی کردن قلک در کنار پولی کردن طلا.
  qgp:['a','<circle cx="9" cy="4.5" r="2.4"/><path d="M2.8 9h12.4M4.6 9l-2 4.2A3.8 3.8 0 0 0 6 18.6h1.7M13.5 9l.9 1.8"/><rect x="10.5" y="13" width="11" height="7.5" rx="1.7"/><circle cx="16" cy="16.75" r="1.55"/>'],
  rg:['a','<path d="M5.5 20h13l-2.4-6H7.9z"/><path d="M12 3v7.5M9 7.5l3 3 3-3"/>'],
  gp:['a','<path d="M3.5 11.5h9l-2-5h-5z"/><rect x="10.5" y="13.5" width="10.5" height="7" rx="1.8"/><circle cx="15.75" cy="17" r="1.4"/>'],
  wd:['v','<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'],
  coin:['a','<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.4"/>']};
function ckIco(k,out){const kk=k==='cust'?'dep':/^x[pq]?:/.test(k)?'coin':k;let D=CKIC[kk];
  if(k==='gd')D=['a','<path d="M5.5 20.5h13l-2.4-6H7.9z"/>'+(out?'<path d="M12 11V3.5M9 6.5l3-3 3 3"/>':'<path d="M12 3.5V11M9 8l3 3 3-3"/>')];
  if(!D)return '';const sv=D[1].replace(/<(path|rect|circle)\b/g,'<$1 pathLength="1"');
  return `<svg class="cki" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${sv}</svg>`}
const ckIcT=k=>{const kk=k==='cust'?'dep':/^x[pq]?:/.test(k)?'coin':k==='gd'?'rg':k;return (CKIC[kk]||['b'])[0]};
function ckAni(k,o){const G='#d9a21b',G2='#f6d77a',B='#2f6bff',N='#22a45d',S=h=>`<svg class="cka${o?' o':''}" viewBox="0 0 48 48" aria-hidden="true">${h}</svg>`,
  ing=(x,y,sc)=>`<g transform="translate(${x} ${y}) scale(${sc||1})"><path d="M5 0h12l5 10H0z" fill="${G}"/><path d="M5 0h12l1.6 3.2H3.4z" fill="${G2}"/></g>`,
  note=(x,y,sc)=>`<g transform="translate(${x} ${y}) scale(${sc||1})"><rect width="22" height="13" rx="2.2" fill="${N}"/><circle cx="11" cy="6.5" r="3.2" fill="#d7f5e3"/><rect x="2.2" y="2.2" width="3" height="1.6" rx=".8" fill="#d7f5e3"/><rect x="16.8" y="9.2" width="3" height="1.6" rx=".8" fill="#d7f5e3"/></g>`,
  coin=(x,y,r,c)=>`<g class="${c||''}"><circle cx="${x}" cy="${y}" r="${r}" fill="${G}"/><circle cx="${x}" cy="${y}" r="${(r*.6).toFixed(1)}" fill="none" stroke="${G2}" stroke-width="1.3"/></g>`,
  arr=(d,c)=>`<path class="${c||''}" d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  if(k==='pos')return S(`<g class="a-card"><rect x="14" y="1" width="16" height="13" rx="2.4" fill="${B}"/><rect x="14" y="4" width="16" height="2.6" fill="#16337a"/><rect x="16.5" y="9" width="5" height="2" rx="1" fill="#cfe0ff"/></g>
    <rect x="9" y="11" width="26" height="35" rx="5.5" fill="#3b4868"/><rect x="9" y="11" width="26" height="5" rx="2.5" fill="#161d30"/><rect x="12.5" y="18.5" width="19" height="9.5" rx="2" fill="#bdf3cd"/><rect class="a-scr" x="15" y="22" width="9" height="2.4" rx="1.2" fill="#1f7a45"/>
    ${[0,1,2].map(r=>[0,1,2].map(c=>`<rect x="${13.5+c*6.4}" y="${31+r*4.6}" width="4.4" height="3" rx="1.2" fill="${r===2?['#e5484d','#f0b429','#2fb866'][c]:'#8794b4'}"/>`).join('')).join('')}`);
  if(k==='hav')return S(`<path d="M5 20L24 8l19 12z" fill="${B}"/><rect x="7" y="21" width="34" height="3.2" rx="1" fill="#9db9ff"/>${[11,22,33].map(x=>`<rect x="${x}" y="25.5" width="4.4" height="12" rx="1.2" fill="${B}"/>`).join('')}<rect x="5" y="38.5" width="38" height="4.5" rx="1.6" fill="#1d47b8"/>${coin(24,3,4.6,'a-coinB')}`);
  if(k==='dep'||k==='cust')return S(`<circle cx="10" cy="15" r="5.2" fill="#7c8cf8"/><path d="M1.5 35a8.5 8.5 0 0 1 17 0v2.5h-17z" fill="#7c8cf8"/><circle cx="38" cy="15" r="5.2" fill="${B}"/><path d="M29.500 35a8.5 8.500 0 0 1 17 0v2.500h-17z" fill="${B}"/>
    <path d="M17 27h14" stroke="currentColor" stroke-width="2" stroke-dasharray="1.500 3.500" stroke-linecap="round" opacity=".55"/>${coin(24,27,4.4,'a-coinP')}`);
  if(k==='cash')return S(`<g class="a-n2">${note(9,13,1.25).replace(N,'#178a4c')}</g><g class="a-n1">${note(7,19,1.36)}</g>${coin(39,37,4.6,'a-hop')}`);
  if(k==='gx')return S(`${ing(4,7,1)}${ing(22,31,1)}<g class="a-spin">${arr('M36 10a13 13 0 0 1 3 12m0 0l-4.200-2.600m4.200 2.600l2.400-4.400')}${arr('M12 38a13 13 0 0 1-3-12m0 0l4.200 2.600m-4.200-2.600l-2.400 4.400')}</g>`);
  if(k==='off')return S(`<g class="a-swing"><path d="M9 6h13.500a3 3 0 0 1 2.100.900l17 17a3 3 0 0 1 0 4.200L30.100 39.600a3 3 0 0 1-4.200 0l-17-17A3 3 0 0 1 8 20.500V7a1 1 0 0 1 1-1z" fill="#f0527a"/><circle cx="15.500" cy="13.500" r="2.800" fill="#fff"/><circle cx="22.500" cy="22.500" r="2.300" fill="none" stroke="#fff" stroke-width="1.900"/><circle cx="30.500" cy="30.500" r="2.300" fill="none" stroke="#fff" stroke-width="1.900"/><path d="M31.500 21.500l-10 10" stroke="#fff" stroke-width="1.900" stroke-linecap="round"/></g>`);
  if(k==='rg')return S(`${note(1,6,.95)}${arr('M24 21v7m0 0l-3.600-3.600m3.600 3.600l3.600-3.600','a-flow')}${ing(12,31,1.1)}<path class="a-tw" d="M40 24l1.300 3.200 3.200 1.300-3.200 1.300L40 33l-1.300-3.200-3.200-1.300 3.200-1.300z" fill="${G2}"/>`);
  if(k==='gp'||k==='cv')return S(`${ing(2,6,1.1)}${arr('M24 20v7m0 0l-3.600-3.600m3.600 3.600l3.600-3.600','a-flow')}${note(13,31,1.15)}`);
  if(k==='wd')return S(`<rect x="7" y="5" width="22" height="30" rx="3.600" fill="#f2b84b"/>${[11,16.500,22].map(y=>`<rect x="11" y="${y}" width="14" height="2.400" rx="1.200" fill="#fff" opacity=".9"/>`).join('')}<path d="M21 43L33 37l12 6z" fill="${B}"/><rect x="24" y="43" width="18" height="2.600" rx="1" fill="#1d47b8"/><g class="a-send">${arr('M36 30V18m0 0l-4.400 4.400M36 18l4.400 4.400')}</g>`);
  if(k==='gd'||k==='dl')return S(`${ing(8,26,1.45)}<g class="a-drop">${arr(o?'M24 20V7m0 0l-4.600 4.600M24 7l4.600 4.600':'M24 6v13m0 0l-4.600-4.600M24 19l4.600-4.600')}</g>`);
  if(k.slice(0,2)==='x:')return S(`${coin(24,31,10)}<g class="a-drop">${arr(o?'M24 17V5m0 0l-4.600 4.600M24 5l4.600 4.600':'M24 4v12m0 0l-4.600-4.600M24 16l4.600-4.600')}</g>`);
  if(k.slice(0,3)==='xp:')return S(`${coin(13,13,8.500)}${arr('M26 20v7m0 0l-3.600-3.600m3.600 3.600l3.600-3.600','a-flow')}${note(15,31,1.150)}`);
  return ''}
// v138.4 خواسته صاحب اپ، جهت کارتخوان هنگام انتخاب مشخص است و هنگام ثبت دوباره کنترل می‌شود.
function ckPosBalance(){
  const due=ckLeft()-(+CK.amount||0);
  return {label:due<0?'بیشتر از مانده':due?'ماندهٔ پرداخت':'تسویه',amount:fmt(Math.abs(due))}
}
function ckPosSummary(){
  const {label,amount}=ckPosBalance();
  return `<div class="ptm-rm ckPosTotal" id="ckPosTotal" aria-live="polite"><small>${label}</small><span><b>${amount}</b> <small>تومان</small></span></div>`
}
// v140.2 خواسته صاحب اپ، تبدیل مانده به ردیف قلک کنار تبدیل به طلا در همین سند.
const CKO=[['wd','واریز به حساب مشتری','clock'],['hav','حواله از بانک','bank'],['pos',POS_PAY,'card'],['cust','حواله از مشتری','swap'],['cash','پرداخت نقدی','cash'],['off','کسر · تخفیف','tag'],['rg','تبدیل به طلا','coin'],['qlk','تبدیل به قلک','qlk']];
const CKT=[['pos','کارتخوان','card'],['hav','حواله به بانک','bank'],['dep','حواله به مشتری','swap'],['cash','دریافت نقدی','cash'],['gx','تعویض طلا','coin'],['off','اضافه · تخفیف','tag'],['rg','تبدیل به طلا','coin'],['qlk','تبدیل به قلک','qlk']];
/* v71.0 (خواسته صاحب اپ): مانده مستقیم پولی/طلایی می‌شود — «تبدیل به طلا» مانده تومانی را با یک ردیف پولی طلا (گرم ۷۵۰) جابه‌جا می‌کند
   (طلبکاریم → خرید پولی: تومان صفر، مشتری طلا بدهکار؛ بدهکاریم → فروش پولی)؛ «پولی کردن طلا» مانده طلای همان خانه را
   مستقیم به تومان می‌برد (همان فرم «تبدیل به مبلغ» تسویه طلا). ساختار داده همان sv.xr با pul است */
const ckGold=()=>{const g=svBalL().find(z=>z[0]==='g');if(!g)return 0;const ix={p:1,d:2,f:3}[ckTg()]||2;return Math.round(-(g[ix]||0)*1000)/1000};
/* مانده هر سکه/ارز در خانه انتخاب‌شده (مثبت = مشتری به ما بدهکار است، مثل ckGold) و کاشی‌هایش */
const ckXv=k=>{const z=svBalL().find(o=>o[0]===k);if(!z)return 0;const ix={p:1,d:2,f:3}[ckTg()]||2;return Math.round(-(z[ix]||0)*100)/100};
const ckXT=()=>svBalL().filter(z=>z[0]!=='r'&&z[0]!=='g').map(z=>z[0]).filter(k=>ckXv(k)).flatMap(k=>{const v=ckXv(k),A=XA[k]||{t:k,u:'عدد'},n=qFmt(Math.abs(v))+' '+(A.u||'عدد');return [['x:'+k,(v>0?'دریافت ':'تحویل ')+A.t+' · '+n,v>0?'dIn':'dOut'],['xp:'+k,'پولی کردن '+A.t+' · '+n,'swap']]});
const ckRgW=()=>{const a=+CK.amount||0,pg=+CK.pg||0;return a&&pg?Math.round(a/pg*1000)/1000:0};
const ckRgX=()=>{const w=ckRgW();return !(+CK.pg)?'نرخ هر گرم ۱۸ را بزنید':w?'معادل: <b>'+wFmt(w)+'</b> گرم ۷۵۰ · '+(ckOut()?'مشتری طلا طلبکار می‌شود':'مشتری طلا بدهکار می‌شود'):'مبلغ را بزنید'};
const ckUsedDep=id=>sv.pays.filter(p=>p.m==='dep'&&String(p.entId)===String(id)).reduce((s,p)=>s+pAmt(p),0);
/* v114.4 (صاحب اپ: خرید ۱,۲۶۵,۱۸۰,۰۰۰ ولی واریزی ۱,۲۶۴,۶۶۰,۶۰۰ رفت؛ ۵۱۹,۴۰۰ «نرفته» ماند): سند تازه «لحظه‌ای» بود و نرخ بازار بین باز شدن
   «واریز به مشتری» (مبلغ همان لحظه) و «ارسال» (ثبت سند) عوض شد. با باز شدن تسویه، نرخ سند ثابت می‌شود (قیمت با مشتری بسته شده است) */
function ckFreeze(){if(sv&&sv.live&&!sv.edit){sv.live=0;try{svKeep();glPaint()}catch(_){}}}
// v140.2 خواسته صاحب اپ، انتخاب جنس فقط در این پنجره و مسیرهای بازگشت آن نگهداری می‌شود.
function ckOpen(tg,unit=''){if(GAL&&GAL.ck)GAL=null;ckFreeze();CK={m:'',tg:tg||'',unit};sheet(ckHTML());ckBind();ckHistOn()}
/* v91.5 (خواسته صاحب اپ: «خروج و برگشت درست عمل کند»): دکمه برگشت گوشی / کشیدن از لبه / «برگشت» مرورگر وقتی پنجره تسویه باز است:
   در یک روش ← به نمای کلی تسویه؛ در نمای کلی ← پنجره بسته می‌شود؛ هیچ‌وقت از صفحه سند بیرون نمی‌رود. یک خانه تاریخچه برای پنجره (ck:1) */
function ckHistOn(){try{if(!(history.state&&history.state.ck))history.pushState({...(history.state||{}),n:cur,ck:1},'')}catch(_){}}
function ckBackStep(){const S=$('sheet');if(!CK||!S||$('ov').classList.contains('hide')||!S.querySelector('.ckw,.galg'))return false;if(GAL&&GAL.ck&&S.querySelector('.galg')){ACT.ckPhBack();return true}if(CK.m==='pos'&&CK.pb){ACT.ckPosBk();return true}if(typeof ckIbfOn==='function'&&ckIbfOn()){ACT.ckIbF();return true}if(CKWZM[CK.m]&&(CK.st|0)>0){CK.st=(CK.st|0)-1;CK.pre=1;cWzPaint(0,-1);return true}if(CK.m){ACT.ckM({m:''});return true}ACT.close();return true}
ACT.ckTg=d=>{ckRead();CK={m:'',tg:d.w||'',unit:CK?.unit};ckRe()};
ACT.ckUnit=d=>{
  if(!CK||CK.m||!sv||!svBalL().some(z=>z[0]===d.k))return;
  CK={m:'',tg:ckTg(),unit:d.k};ckRe()
};
function ckRe(f){if(!CK||!$('sheet').querySelector('.ckw'))return;$('sheet').innerHTML=ckHTML();ckBind(f)}
// v133.5 خواسته صاحب اپ، در تسویه هم کارت‌خوان، حواله، نقد و تعویض پیش از تخفیف می‌آیند.
function ckRows(){const R=[];
  eachDocPay(sv.pays,(p,i)=>R.push({k:'py',i,ico:(PM[p.m]||PM.cash).i,lab:pyLab(p),sub:p.m==='wd'?'تأیید بانک'+(p.tn?' · پیگیری '+esc(p.tn):''):p.tn?'پیگیری '+esc(p.tn):p.m==='dep'?'در همان واریزی، تسویه از مشتری ثبت می‌شود':'',amt:pAmt(p),lock:p.m==='wd'}),()=>{
    (sv.xr||[]).forEach((x,i)=>{if(x.cat==='تعویض'){const C=xrCalc(x,sv.rate);R.push({k:'xr',i,ico:'coin',lab:'تعویض طلا',sub:wFmt(C.n)+' گرم · عیار '+toFa(x.ay||750),amt:C.amount})}})
  });return R}
/* v61.72 (خواسته صاحب اپ): اگر طرف حواله در فهرست نیست، نامش دستی و موقت ثبت می‌شود (m:'nm' — فقط نام، به حساب کسی نمی‌رود) */
const ckNmRow=q0=>CK.next?'':`<button type="button" class="ptm-br add" data-act="ckNm"><span class="ckbi">${ic('plus')}</span><span class="tx"><b>${q0?'ثبت دستی «'+esc(q0)+'»':'حوالهٔ دستی'}</b><small>${q0?'ثبت با نام و رسید در سند مشتری':'نام طرف حواله را در جستجو بنویسید'}</small></span></button>`;
// v137.6 خواسته صاحب اپ، حوالهٔ دستی در سند و در صفحهٔ واریزی از یک فرم مبلغ و رسید استفاده می‌کند.
function ckManual(name){
  if(!CK||CK.next||!['cust','dep'].includes(CK.m))return;
  const n=clean(name||'');
  if(!n){toast('نام طرف حواله را در جستجو بنویسید',true);$('ckQ')?.focus();return}
  CK.okr=false;CK.q=n;CK.sel={k:'nm',n};ckRe('ckA')
}
ACT.ckNm=()=>{ckRead();ckManual(CK.q)};
/* v100.4 (خواسته صاحب اپ: «لیست مشتری‌ها و حواله به بانک مثل کارتخوان؛ اسم و مبلغ کامل دیده شود»): ردیف‌ها همان ردیف فهرست بانک‌های دستگاه کارتخوان (ptm-br):
   نام کامل (در صورت نیاز دو خط، بدون … )، زیرش مبلغ کامل؛ داخل صفحه همان دستگاه (ckDev) */
// v137.1 خواسته صاحب اپ، محاسبهٔ مانده در لحظهٔ انتخاب
function ckEligiblePeer(c){
  return !!c&&!c.del&&!c.sys&&cuSeen(c)&&c.grp!=='بانک'&&String(c.id)!==String(sv?.cuId)
}
// v139.9 خواسته صاحب اپ، فقط هنگام ویرایش ردیف پولی خود ردیف از جمع کنار برود.
function ckOpenClaim(c,skip){
  if(!ckEligiblePeer(c))return 0;
  let amount=cuBal(c).R+cuOwnLk(c);
  for(const [i,p] of (sv.pays||[]).entries())if(i!==skip&&p.m==='cust'&&String(p.cuId)===String(c.id))amount-=pAmt(p);
  return Math.max(0,-Math.round(amount))
}
function ckAvailableDeposit(x,I){
  if(!x||x.del||x.splitOf!=null||!I.ok(x))return false;
  if(x.wd?.cu!=null){
    const c=custs.find(z=>String(z.id)===String(x.wd.cu));
    if(c&&(!ckEligiblePeer(c)||cuDepPend(c,I)>Math.max(0,cuBal(c).R)))return false
  }
  return true
}
function ckPeerTag(c){return c.cno?'کد '+toFa(c.cno):''}
function ckList(){const q0=clean(CK.q||''),q=nzName(toEn(q0)),dOk=pDig(q0),outgoing=ckOut();
  const data=docSearchIndex(CK,'list:'+outgoing,()=>{
    if(outgoing)return {claims:CU().filter(ckEligiblePeer).map(c=>({c,r:-ckOpenClaim(c)})).filter(o=>o.r<0).sort((a,b)=>a.r-b.r)};
    const ix=oweIx();
    return {accounts:oweAccts('',undefined,ix),free:oweDeps('',undefined,ix)}
  }),QM=ckQM(q0,data);
  /* v114.4 (صاحب اپ: «در حواله از مشتری مبلغ بدهی مشتری نوشته شود و مشتری‌هایی که به ما بدهکارند لیست شوند که واریزی از آن‌ها انجام شود»):
     اول حساب‌هایی که به ما بدهکارند (بیشترین بدهی بالا) با مبلغ «طلبکاریم»؛ زیر نام تلفن و گروه
     v121.0 (صاحب اپ: «بانک‌ها مشخص باشد؛ فیلترهای جستجو روی همه چیز؛ شبا و کارت و مشخصات حساب را داشته باشم»):
     جستجو = نام (هوشمند، cuHit) یا هر چیز دیگر حساب: تلفن، گروه، شماره مشتری، بانک، شبا، کارت، صاحب حساب، مبلغ (ckQM)؛ هر ردیف خط بانک و دکمه «شبا» دارد (ckPr2) */
  if(outgoing){const NC=CK.lim||40,D=data.claims.filter(o=>!q||cuHit(o.c,q,dOk)||ckCuQ(o.c,QM,Math.abs(o.r)));
    /* v114.8 (صاحب اپ: «اونایی که بدهکاریم لیست طلبکارا بیاد»): فقط بدهکاران به ما؛ حساب‌های دیگر نه */const D1=D.slice(0,NC),more=D.length-D1.length,sub=c=>[c.grp&&c.grp!=='مشتری'?esc(c.grp):'',ckPeerTag(c),c.phone?telH(c.phone):''].filter(Boolean).join('، ');
    const row=o=>ckPr2({k:'cu',id:o.c.id,n:cuName(o.c),lab:'طلبکاریم',v:Math.abs(o.r),ec:'kr',s:sub(o.c),A:ckIbA(o.c)});
    return (D1.length?`<div class="ptm-bt">به ما بدهکارند · از حساب آن‌ها <em class="ddbs">${fmt(D.reduce((s,o)=>s-o.r,0))}</em></div>`+D1.map(row).join(''):`<div class="ptm-bt">${q?'بدهکاری با این جستجو پیدا نشد':'هیچ حسابی به ما بدهکار نیست'}</div>`)
      +(more>0?`<button type="button" class="ptm-br add" data-act="ckMore"><span class="ckbi">${ic('chev')}</span><span class="tx"><b>نمایش بیشتر</b><small>${toFa(String(more))} حساب دیگر · یا جستجو کنید</small></span></button>`:'')+ckNmRow(q0)}
  /* v114.7 (صاحب اپ: «حواله به مشتری: همه مشتری‌هایی که بدهکاریم به تفکیک روز — امروزها با هم، فرداها با هم، پس‌فرداها و بقیه؛ هر کدام با مبلغ و روز»):
     هر واریزیِ ارسال‌نشده (حساب‌دار یا بی‌حساب) یک ردیف در گروه روز لیستش؛ طلب آزادِ هر حساب (هنوز در لیست واریز نیست) گروه جدا؛ هر گروه با تعداد و جمع
     v121.0: جستجو روی خود هر ردیف هم هست: «سامان» فقط واریزی‌های بانک سامان را نشان می‌دهد، چهار رقم شبا/کارت، مبلغ، «فردا»…؛ اگر هیچ ردیفِ یک حساب جور نبود ولی نام/تلفن حساب جور بود، همه ردیف‌هایش */
  // v131.9 خواسته صاحب اپ، حساب اول در انتخاب مقصد مانده تکرار نشود.
  const source=CK.next&&entries.find(e=>String(e.id)===String(CK.next.e));
  const other=([x])=>!source||pyNextOther(x,source);
  const C0=data.accounts,D0=data.free.filter(other),t0=todayISO(),t1=isoAdd(t0,1),t2=isoAdd(t0,2),IT=[];
  const gk=d=>d==='f'?'f':!d||d<=t0?'0':d===t1?'1':d===t2?'2':'3',GT={0:'امروز',1:'فردا',2:'پس‌فردا',3:'روزهای بعد',f:'طلب آزاد · بیرون از لیست'};
  const ph=c=>c&&c.phone?telH(c.phone):'';
  const dA=x=>x.iban?[{d:ibD(x.iban),cd:x.card||'',h:holdOf(x)||clean(x.name||''),n:0}]:[];
  /* v124.2 (صاحب اپ: «سرچش باید همه چی سرچ کنه از بانک و حساب و غیره»): متن = بانک، صاحب حساب، نام واریزی، نام و گروه حساب، روز؛ رقم = شبا، کارت، فاکتور، شماره سند، مبلغ، تلفن واریزی و حساب، شماره مشتری */
  const dHay=(x,v,c)=>[ddBk(x),'بانک '+ddBk(x),holdOf(x),clean(x.holder||''),fullName(x),x.bank||'',c?cuName(c):'',c&&c.grp||'',ckDayW(GT[gk(ddK(x))]),ddLab(ddK(x))||'',x.settled?'تسویه':''].join(' ');
  const dDig=(x,v,c)=>[ibD(x.iban),x.card,x.code,x.wd&&x.wd.no,v,x.phone,c&&c.phone,c&&c.cno].map(z=>toEn(String(z||'')).replace(/\D/g,'')).join('|');
  C0.forEach(o=>{const c=o.c,cH=!!q&&(cuHit(c,q,dOk)||ckCuQ(c,QM,0,1)),its=[];
    o.D.filter(other).forEach(([x,l])=>its.push({d:ddK(x),k:'dep',id:x.id,n:cuName(c),v:l,s:[ckPeerTag(c),x.settled?'بخشی تسویه شده':'',ph(c)].filter(Boolean).join('، '),A:dA(x),m:!QM||QM(dHay(x,l,c),dDig(x,l,c))}));
    if(o.f>0){const aH=z=>[ibBk(z),'بانک '+ibBk(z),z.h].join(' '),aD=z=>z.d+'|'+toEn(String(z.cd||'')).replace(/\D/g,''),A=QM?[...ckIbA(c)].sort((x,y)=>QM(aH(y),aD(y))-QM(aH(x),aD(x))):ckIbA(c);/* حسابی که با جستجو جور است اول */its.push({d:'f',k:'cu',id:c.id,n:cuName(c),v:o.f,s:[c.grp?esc(c.grp):'',ckPeerTag(c),ph(c),o.D.length?'واریزی '+ddTx(o.D):''].filter(Boolean).join('، '),A,
      m:!QM||QM(['طلب آزاد بیرون از لیست',cuName(c),c.grp||'',...A.map(aH)].join(' '),[...A.map(aD),o.f,toEn(String(c.phone||'')).replace(/\D/g,''),c.cno].join('|'))})}
    const M=its.filter(z=>z.m);(M.length?M:cH?its:[]).forEach(z=>IT.push(z))});
  D0.forEach(([x,r])=>{if(QM&&!QM(dHay(x,r)+' '+(x.phone||''),dDig(x,r))&&!nzName(fullName(x)+' '+(x.holder||'')).includes(q))return;IT.push({d:ddK(x),k:'dep',id:x.id,n:fullName(x),v:r,s:'بدون حساب',A:dA(x)})});
  if(!IT.length)return `<div class="ptm-bt">${q?'با این جستجو چیزی پیدا نشد':'به هیچ مشتری‌ای بدهکار نیستیم و واریزیِ ارسال‌نشده‌ای نیست'}</div>${ckNmRow(q0)}`;
  const G={};IT.forEach(z=>{const k=gk(z.d);(G[k]=G[k]||[]).push(z)});
  const NC=CK.lim||40;let shown=0,more=0;
  const out=['0','1','2','3','f'].filter(k=>G[k]).map(k=>{const L=G[k].sort((a,b)=>k==='3'&&a.d!==b.d?(a.d<b.d?-1:1):b.v-a.v),sum=L.reduce((s2,z)=>s2+z.v,0),room=Math.max(q?20:8,NC-shown),V=L.slice(0,room);shown+=V.length;more+=L.length-V.length;
    return `<div class="ptm-bt ddh"><span>${GT[k]} <small>${toFa(String(L.length))} مورد</small></span><em class="ddbs">${fmt(sum)}</em></div>`+V.map(z=>ckPr2({...z,lab:(k==='3'||k==='0'&&z.d&&z.d<t0?esc(ddLab(z.d))+' · ':'')+'بدهکاریم'})).join('')}).join('');
  return out+(more>0?`<button type="button" class="ptm-br add" data-act="ckMore"><span class="ckbi">${ic('chev')}</span><span class="tx"><b>نمایش بیشتر</b><small>${toFa(String(more))} مورد دیگر · یا جستجو کنید</small></span></button>`:'')+ckNmRow(q0)}
/* v61.30: کارتخوان و حساب ما مثل بقیه فهرست‌ها: جستجو بالا، فهرست زیرش */
/* v86.8 (خواسته صاحب اپ: «در حواله و کارتخوان لیست همه بانک‌ها با موجودی طلبکاریم؛ اسکرول درست؛ افزودن حساب بانکی از همین‌جا
   که در زبانه بانک هم ذخیره شود»): همه حساب‌های نوع بانک (بیشترین موجودی بالا)، لوگو + برچسب رنگی طلبکاریم/بدهکاریم،
   فهرست خودش اسکرول می‌خورد (dkl → اشاره‌های پنجره کنار می‌روند)، ردیف «+ حساب بانکی تازه» همیشه بالا: با نام جستجو مستقیم،
   وگرنه کادر نام باز می‌شود (CK.nb) و bkCuNew یک حساب نوع «بانک» واقعی می‌سازد */
// v131.4 خواسته صاحب اپ، آیکون مشخصات در کنار انتخاب بانک و روی دستگاه
function ckPick(){const m=CK.m,q=nzName(toEn(clean(CK.sq||''))),pos=m==='pos';
  const L=ckBkL().map(c=>({c,b:c.settleOnly?0:bkCuBal(c)})).filter(o=>!q||nzName(toEn(cuName(o.c))).includes(q)).sort((a,b)=>b.b-a.b);
  const q0=clean(CK.sq||''),ex=q&&L.some(o=>nzName(toEn(cuName(o.c)))===q);
  const row=({c,b})=>shopBankLine(c,`<button type="button" class="ckbr${String(CK.srcId)===String(c.id)?' on':''}" data-act="ckSrc" data-id="${esc(c.id)}" style="--bk:${bkClr(c)}">${bkAvH(c)||`<span class="ckbi">${ic(pos?'card':'bank')}</span>`}<span class="tx"><b>${esc(cuName(c))}</b><small>${c.settleOnly?'فقط برای تسویه':bkOfCu(c)?'بانک '+esc(bkOfCu(c)):'حساب بانک'}</small></span>${c.settleOnly?'':`<span class="ckbv ${b>0?'r':b<0?'b':'z'}"><b>${fmt(Math.abs(b))}</b><em>${b>0?'طلبکاریم':b<0?'بدهکاریم':'تسویه'}</em></span>`}${String(CK.srcId)===String(c.id)?`<span class="ckbk">${ic('check')}</span>`:''}</button>`);
  const add=CK.nb&&!q0?`<div class="ckbn"><span class="ckbi">${ic('plus')}</span><input id="ckNB" value="${esc(CK.nbn||'')}" placeholder="نام حساب، مثلاً ملت داداشی" autocomplete="off" enterkeyhint="done"><button type="button" data-act="ckNBSave">ساخت</button></div>`
    :ex||!cuAddOk('بانک')?'':`<button type="button" class="ckbr ckba" data-act="${q0?'ckPkAdd':'ckNB'}"><span class="ckbi">${ic('plus')}</span><span class="tx"><b>${q0?'افزودن «'+esc(q0)+'»':'حساب بانکی تازه'}</b><small>در زبانه بانک هم ساخته می‌شود</small></span></button>`;
  return `<div class="ckbl dkl">${add}${ckBkG(L).map(g=>`<div class="ckgg">${ckBkGH(g)}${g.L.map(row).join('')}</div>`).join('')||ckBankEmpty(q0)}</div>`}
ACT.ckNB=()=>{ckRead();CK.nb=1;ckRe('ckNB')};
ACT.ckNBSave=()=>{const I=$('ckNB'),n=clean((I&&I.value)||'');if(!n){toast('نام حساب بانکی را بنویسید',true);if(I)I.focus();return}ckRead();const id=bkCuNew(n);if(id==null)return;CK.srcId=id;CK.pk=1;CK.pl=0;CK.pb=0;CK.nb=0;CK.nbn='';ls.set('m_bk_cu',id);ckRe('ckA')};
ACT.ckPkAdd=()=>{ckRead();if($('ckBQ'))CK.sq=$('ckBQ').value;const n=clean(CK.sq||''),pos=CK.m==='pos';if(!n){toast('نام '+(pos?'کارتخوان':'حساب')+' را در جستجو بنویسید',true);const I=$('ckS');if(I)I.focus();return}
  {const id=bkCuNew(n);if(id==null)return;CK.srcId=id;CK.pk=1;ls.set('m_bk_cu',id)}CK.sq='';CK.pb=0;CK.pl=0;CK.noan=1;ckRe('ckA');CK.noan=0;toast('«'+n+'» اضافه شد')};
/* v61.72: عکس رسید در فرم تسویه (همان پنجره عکس ردیف‌ها، GAL.ck)؛ بستن پنجره عکس = برگشت به همین فرم */
ACT.ckGal=()=>{ckRead();openGal({k:'row',ck:1})};
ACT.ckPhV=d=>{ckRead();GAL={k:'row',ck:1};zvOpen(+d.i||0)};
ACT.ckPhBack=()=>{GAL=null;sheet(ckHTML());ckBind();phPaint($('sheet'))};
/* v101.2 (خواسته صاحب اپ: «بعد از زدن عکس رسید پنجره جدا باز نشود؛ خود همان قسمت دوربین را بیاورد یا گالری را باز کند، در هر ۴ قسمت»):
   روی کاغذ رسید دستگاه دو دکمه کوچک «دوربین» و «گالری» که مستقیم ورودی فایل گوشی را باز می‌کنند (همان پیش‌نمایش و تأیید picOk و همان ذخیره galCtx)؛
   عکس‌های اضافه‌شده همان‌جا کوچک دیده می‌شوند و زدنشان بزرگ‌نمایی است. دوربین فقط وقتی هست که گوشی دارد (اپ اندروید قدیمی: فقط گالری).
   GAL پیش از باز شدن انتخاب فایل در کلیک خود برچسب (ckBind) تنظیم می‌شود؛ data-act ندارد چون کلیک عمومی preventDefault می‌کند */
function ckPhIn(){const K=xrPh(CK),cam=picCam()||!/MotallaAndroid/.test(navigator.userAgent);
  return `<div class="ckph">${K.map((k,i)=>`<button type="button" class="stpht${typeof prvCls==='function'?prvCls(CK,k):''}" data-act="ckPhV" data-i="${i}" aria-label="دیدن عکس"><img data-ik="${esc(k)}" alt=""></button>`).join('')}${cam?`<label class="ckphb" aria-label="گرفتن عکس رسید">${ic('cam')}<span>دوربین</span><input type="file" accept="image/*" capture="environment" data-galadd="1" hidden></label>`:''}<label class="ckphb" aria-label="عکس از گالری">${ic('gal')}<span>گالری</span>${galGalIn()}</label></div>`}
const ckTnP=()=>{const v=$('ckTv'),b=v&&v.closest('.ptm-tn'),D=$('posD');if(v){v.textContent=CK.tn||'اختیاری · بزنید';v.classList.toggle('ph',!CK.tn)}if(b)b.classList.toggle('on',!!CK.kt);if(D)D.classList.toggle('ktn',!!CK.kt)};
ACT.ckTnF=()=>{if(!CK)return;CK.kt=CK.kt?0:1;CK.pre=0;ckTnP();try{navigator.vibrate&&navigator.vibrate(6)}catch(_){}};
ACT.ckAmF=()=>{if(CK&&CK.kt){CK.kt=0;ckTnP()}};
function ckPhPut(n0,x){const K=xrPh(CK||{});if(!K.length)return;const p=x||(sv.pays.length>n0?sv.pays[sv.pays.length-1]:null);if(p){p.imgs=K;p.img=K[0];if(typeof prvKeep==='function')prvKeep(p,CK)}}
/* v91.2 (خواسته صاحب اپ: «حواله‌ها و کارتخوان خیلی راحت‌تر و درست‌تر؛ وقتی کیبورد باز می‌شود هیچ چیز دیده نمی‌شود») — پنجره تسویه دو حالت دارد:
   ۱) نمای کلی (روش انتخاب نشده): مانده‌ها، ردیف‌های ثبت‌شده، کاشی روش‌ها، «پایان و ثبت سند» — مثل قبل.
   ۲) حالت «یک کار» (CK.m): فقط همان روش — سرتیتر = نام روش با برگشت و «افزودن»، یک خط مانده، بانک‌ها به شکل چیپ افقی (لوگو + مانده؛ انتخاب بدون ساختن دوباره صفحه،
      پس کیبورد نمی‌پرد)، مبلغ بزرگ با «کل مانده»، بعد پیگیری و عکس. همه در بالای صفحه می‌ماند و بالای کیبورد دیده می‌شود. «همه بانک‌ها / تازه» فهرست کامل با جستجو را باز می‌کند (CK.pl). */
// v135.4 خواسته صاحب اپ، انتخاب مقصد تسویه مستقل از دسترسی به گردش حساب
const ckCanTarget=()=>can('debt')&&(can('doc')||can('docEd'))&&secOk('x:payBank');
function ckBkL(){
  const list=bkCus().filter(cuSeen);
  // رکورد محدود هرگز وارد فهرست حساب‌های واقعی و محاسبات مانده نمی‌شود.
  if(ckCanTarget())for(const c of custs)if(c.sys==='gacHidden'&&c.payBank&&!c.del)
    list.push({id:c.id,name:c.payBank,grp:'بانک',sys:'gacHidden',settleOnly:1});
  return list.filter(c=>String(c.id)!==String(sv?.cuId))
}
function ckBankEmpty(q){
  if(q)return '<div class="ckb0">حسابی با این نام پیدا نشد</div>';
  const denied=!ckCanTarget()&&gacMe().has('بانک');
  const msg=denied?'برای انتخاب بانک از مدیر دسترسی تسویه بگیرید':SY.bankRefresh?'در حال دریافت حساب‌های بانک…':'حساب قابل انتخابی دریافت نشد';
  return `<div class="ckb0" role="status">${ic('bank')} ${msg}</div>${!denied&&!SY.bankRefresh?`<button type="button" class="ckbr" data-act="ckBankRetry">${ic('refresh')}دریافت دوبارهٔ حساب‌ها</button>`:''}`
}
function ckRefreshBanks(){
  docBankRefresh();
  if(!CK||!['pos','hav'].includes(CK.m)||!$('sheet')?.querySelector('.ckw'))return;
  const list=ckBkL(),selected=list.find(c=>String(c.id)===String(CK.srcId));
  // v136.3 خواسته صاحب اپ، مجوز مشخصات حواله هنگام همگام‌سازی هم بررسی شود.
  if(CK.m==='hav')shopBankRefresh(selected);
  if(CK.srcId!==''&&CK.srcId!=null&&(!selected||CK.bankName&&selected.name!==CK.bankName)){
    ckRead();CK.srcId='';CK.pk=0;CK.pb=0;CK.pl=1;CK.bankName='';ckRe();
    toast('حساب بانک تغییر کرده است. دوباره انتخاب کنید',true);return
  }
  // با باز بودن پنجره فقط خود فهرست به‌روز شود تا جستجو، مبلغ و عکس از دست نروند.
  const el=$('ckPl')||$('posLr');
  if(el&&!$('ckNB')){
    const html=$('ckPl')?ckPick():ckPosRows();
    if(el._bankHTML!==html){const top=el.scrollTop;el.innerHTML=html;el.scrollTop=top;phPaint(el);el._bankHTML=html}
  }
}
ACT.ckBankRetry=()=>{
  if(!TOKEN||!SY.boot){toast('برای دریافت حساب‌ها اتصال به سرور را بررسی کنید',true);return}
  if(SY.bankRefresh||typeof whHeld==='function'&&whHeld())return;
  SY.bankRefresh=1;ckRefreshBanks();syncNow()
};
/* v91.3 (خواسته صاحب اپ: «کارتخوان مثل دستگاه پوز؛ حواله به مشتری و انتخاب بانک بهتر؛ انتخاب سخت است»):
   مبلغ همه روش‌ها با صفحه‌کلید خود برنامه (ckPad) زده می‌شود، نه کیبورد گوشی — پس هیچ‌وقت چیزی زیر کیبورد پنهان نمی‌شود.
   کارتخوان = یک دستگاه پوز: بدنه تیره، سرتیتر با لوگو و نام بانکِ همان کارتخوان، صفحه سبز «مبلغ تراکنش»، دکمه‌های عددی و سه دکمه رنگی پوز
   (قرمز انصراف، زرد پاک، سبز تأیید = افزودن). بانک‌ها همان ردیف چیپ بالا؛ زدن هر بانک سرتیتر دستگاه را همان لحظه عوض می‌کند. */
const ckAmtV=()=>CK.amount?Number(CK.amount).toLocaleString('en-US'):'';
const ckAIn=cls=>`<input id="ckA" class="ltr ${cls||''}" readonly inputmode="none" tabindex="-1" value="${ckAmtV()}" placeholder="0" autocomplete="off" aria-label="مبلغ">`;
/* v91.8 (خواسته صاحب اپ: «نقدی و حواله هم مثل کارتخوان ثابت، کامپکت و درست؛ کادر مبلغ متوازن»): یک صفحه‌کلید برای همه (همان چیدمان پوز: سه ستون عدد + ستون رنگی
   انصراف/پاک/تأیید) و یک کادر مبلغ وسط‌چین (برچسب بالا، عدد وسط، «کل مانده/نصف» زیرش؛ واحد کنار عدد نیست تا عدد از وسط بیرون نرود) */
function ckKeys(cls,dot){const k=(v,t,c)=>`<button type="button" class="ckk ptm-k${c?' '+c:''}" ${v==='ok'||v==='x'?'data-act="ckK" ':'data-ck="1" '}data-k="${v}">${t}</button>`;
  return `<div class="ptm-keys${cls?' '+cls:''}">${['1','2','3'].map(d=>k(d,toFa(d))).join('')}${k('x','<i>✕</i><span>انصراف</span>','kr')}${['4','5','6'].map(d=>k(d,toFa(d))).join('')}${k('c','<i>‹</i><span>پاک</span>','ky')}${['7','8','9'].map(d=>k(d,toFa(d))).join('')}${/* v120.4: عکس اجباری = کلید سبز «عکس و ثبت» (15zz-zzzh) */bphCkNeed()?bphCkKeyH():k('ok','<i>○</i><span>'+(CK.next?'ثبت سند':CK.m==='cust'||CK.m==='dep'?'افزودن':'تأیید')+'</span>','kg')}${dot?k('.','.','z3 dot'):k('000','۰۰۰','z3')}${k('0','۰')}${k('bs',ic('back').replace('class="i"','class="i bsk"'),'bs')}</div>`}
/* v91.5 (خواسته صاحب اپ: «با انیمیشن نشان بده داری آن عملیات را انجام می‌دهی»): نوار مسیر پول بالای فرم — از چه کسی/کجا به کجا، با نقطه‌های روان روی خط */
/* v91.8: جهت درست — مبدأ سمت راست، مقصد سمت چپ، نقطه‌ها از راست به چپ (دریافت: مشتری ← بانک/صندوق؛ پرداخت: بانک/صندوق ← مشتری) */
/* v100.4: سرتیتر همه دستگاه‌ها (کارتخوان، حواله بانک، نقدی، حواله به مشتری) */
const ckSelNm=()=>{const s0=CK.sel;if(!s0)return '';return s0.k==='nm'?s0.n:s0.k==='cu'?cuName(CU().find(q=>String(q.id)===String(s0.id))||{}):fullName(validated().find(q=>String(q.id)===String(s0.id))||{})};
const ckPosHead=()=>{const m=CK.m,out=ckOut(),sig='<span class="ptm-sig"><i></i><i></i><i></i><i></i></span>';
  if(/^xq:/.test(m)){const k=m.slice(3),A=XA[k]||{t:k,u:'عدد'},v=ckXv(k);return `<span class="ckbi g">${ic(/USD|EUR|AED/.test(k)?'usd':'coin')}</span><span class="tx"><b>${esc(A.t)}</b><small>مانده ${qFmt(Math.abs(v))} ${esc(A.u||'عدد')} · ${v>0?'طلبکاریم':'بدهکاریم'}</small></span>`}
  if(m==='cash'){const co=ckCashOut();return `<span class="ckbi g">${ic('cash')}</span><span class="tx"><b>صندوق مغازه</b><small>${co?'پرداخت نقدی به مشتری':'دریافت نقدی از مشتری'}</small></span>${ckCdH()}`}
  if(m==='dep'||m==='cust'){const s0=CK.sel;if(!s0&&CK.next)return `<span class="ckbi">${ic('swap')}</span><span class="tx"><b>انتخاب حساب دیگر</b><small>مانده تخصیص ${fmt(CK.next.amount)} تومان</small></span>`;
    if(!s0)return `<span class="ckbi">${ic('user')}</span><span class="tx"><b>${out?'به حساب چه کسی؟':'به حساب چه کسی پرداخت کرده؟'}</b><small>شخص را از فهرست انتخاب کنید</small></span>`;
    const n=ckSelNm(),cap=ckSelCap(),sub=s0.k==='nm'?'حوالهٔ دستی · بدون حساب جداگانه':out?(()=>{const c=s0.k==='cu'&&CU().find(z=>String(z.id)===String(s0.id)),r=-ckOpenClaim(c);return r<0?'به ما بدهکار است '+fmt(-r):r>0?'بدهکاریم '+fmt(r)+' · به حسابش می‌رود':'مبلغ به حساب این مشتری می‌رود'})():s0.k==='dep'?'واریزی ارسال‌نشده · مانده '+fmt(cap):'بدهکاریم '+fmt(cap);
    const ibt=s0.k==='cu'&&typeof cuIbTx==='function'?cuIbTx(CU().find(q=>String(q.id)===String(s0.id)),1):s0.k==='dep'?(e=>e&&e.iban?[ibanBank(e.iban)||'','…'+toFa(String(e.iban).slice(-4)),holdOf(e)||clean(e.name||'')].filter(Boolean).join(' · '):'')(entries.find(q=>'d'+q.id===String(s0.id)||String(q.id)===String(s0.id))):'';
    /* v121.0: بانک و شبا در نوار جدا زیر سرتیتر (ckSelIbH)؛ این‌جا فقط وقتی آن نوار نیست */const hasIb=typeof ckSelIbH==='function'&&!!ckSelIbH();
    return `<span class="ckbi pa">${esc(userInit(n||'؟'))}</span><span class="tx"><b>${esc(n)}</b><small>${sub}</small>${ibt&&!hasIb?`<small class="s3">${ic('bank')}${esc(ibt)}</small>`:''}</span><span class="ptm-chg">تغییر شخص${ic('back').replace('class="i"','class="i ptmcv"')}</span>`}
  const z=ckBkL().find(o=>String(o.id)===String(CK.srcId));
  if(!z&&CK.next&&m==='hav')return `<span class="ckbi">${ic('bank')}</span><span class="tx"><b>انتخاب بانک مغازه</b><small>مانده تخصیص ${fmt(CK.next.amount)} تومان</small></span><span class="ptm-chg">${CK.pb?'بستن':'انتخاب'}${ic('back')}</span>`;
  return `${z?(bkAvH(z)||`<span class="ckbi">${ic('bank')}</span>`):`<span class="ckbi">${ic('card')}</span>`}<span class="tx"><b>${z?esc(cuName(z)):'کارتخوان'}</b><small>${m==='pos'?(CK.posOut?'برداشت از این حساب':'پایانه فروش'):out?'حواله از این حساب':'حواله به این حساب'}</small></span><span class="ptm-chg">${CK.pb?'بستن':'تغییر بانک'}${ic('back').replace('class="i"','class="i ptmcv"')}</span>${m==='pos'?sig:''}`};
/* v98.9 (خواسته صاحب اپ: «پنجره کارتخوان‌ها در خود بانک باشد؛ با زدنش لیست بانک‌ها را بیاورد»): ردیف چیپ بانک‌ها بالای دستگاه برداشته شد؛ سرتیتر خود دستگاه (نام و نشان بانک) دکمه است
   (ACT.ckPosBk، CK.pb) و فهرست بانک‌ها روی صفحه همان دستگاه باز می‌شود (جای صفحه نمایش و دکمه‌ها): هر بانک با نشان و مانده، انتخاب‌شده بالا؛ آخرش «جستجو / حساب بانکی تازه» */
/* v101.2 (خواسته صاحب اپ: «بانک‌ها کنار هم باشند؛ مثلاً چهار ملت زیر هم که بهتر دیده شود»): حساب‌ها بر اساس بانک دسته می‌شوند
   (سر هر دسته نشان و نام بانک + تعداد)؛ دسته‌ها به ترتیب جمع موجودی، داخل هر دسته بیشترین موجودی بالا. حساب انتخاب‌شده جای خودش در دسته‌اش می‌ماند */
function ckBkG(L){const G=new Map();for(const o of L){const b=bkOfCu(o.c)||'',k=b||'~';if(!G.has(k))G.set(k,{b,L:[],t:0});const g=G.get(k);g.L.push(o);g.t+=Math.max(0,o.b)}
  return [...G.values()].map(g=>(g.L.sort((x,y)=>y.b-x.b),g)).sort((x,y)=>(!x.b)-(!y.b)||y.t-x.t||y.L.length-x.L.length)}
const ckBkGH=g=>`<div class="ckgh">${g.b&&bkLogo(g.b)?`<span class="ckgl">${bankBadge(g.b,'lg')}</span>`:`<span class="ckgl">${ic('bank')}</span>`}<b>${g.b?'بانک '+esc(g.b):'حساب‌های دیگر'}</b>${g.L.length>1?`<em>${toFa(g.L.length)} حساب</em>`:''}</div>`;
/* v101.5 (صاحب اپ: «افزودن کارتخوان و بانک که پنجره جدید می‌شود درست شود؛ در همان کارتخوان انجام شود»): جستجو و «حساب بانکی تازه» روی صفحه خود دستگاه —
   بالای فهرست کادر جستجو (#ckBQ، بدون کیبورد تا زده نشود)، فهرست دسته‌شده زیرش (#posLr) با هر حرف تازه می‌شود؛ نامی که نیست = ردیف «افزودن «نام»» */
function ckPosRows(){const q0=clean(CK.sq||''),q=nzName(toEn(q0)),hit=c=>!q||nzName(toEn(cuName(c))).includes(q)||nzName(toEn(bkOfCu(c)||'')).includes(q);
  const L=ckBkL().filter(hit).map(c=>({c,b:c.settleOnly?0:bkCuBal(c)})),ex=q&&L.some(o=>nzName(toEn(cuName(o.c)))===q);
  const row=({c,b})=>shopBankLine(c,`<button type="button" class="ptm-br${String(CK.srcId)===String(c.id)?' on':''}" data-act="ckSrc" data-id="${esc(c.id)}">${bkAvH(c)||`<span class="ckbi">${ic('bank')}</span>`}<span class="tx"><b>${esc(cuName(c))}</b><small>${c.settleOnly?'فقط برای تسویه':b>0?'موجودی':b<0?'بدهکار':'بدون موجودی'}${b?` <em>${b<0?'−':''}${fmt(Math.abs(b))}</em>`:''}</small></span>${String(CK.srcId)===String(c.id)?`<i class="ptm-bk">${ic('check')}</i>`:''}</button>`);
  const add=q0&&!ex&&cuAddOk('بانک')?`<button type="button" class="ptm-br add" data-act="ckPkAdd"><span class="ckbi">${ic('plus')}</span><span class="tx"><b>افزودن «${esc(q0)}»</b><small>حساب بانکی تازه · در زبانه بانک هم ساخته می‌شود</small></span></button>`:'';
  return add+(ckBkG(L).map(g=>`<div class="ckgg">${ckBkGH(g)}${g.L.map(row).join('')}</div>`).join('')||ckBankEmpty(q0))+(q0||!cuAddOk('بانک')?'':`<button type="button" class="ptm-br add" data-act="ckBNew"><span class="ckbi">${ic('plus')}</span><span class="tx"><b>حساب بانکی تازه</b><small>نامش را بالا در جستجو بنویسید</small></span></button>`)}
function ckPosList(){return `<div class="ptm-bl" id="posL"><div class="ptm-bt">${CK.posOut?'پرداخت از کدام حساب؟':CK.m==='pos'?'کارتخوانِ کدام بانک؟':ckOut()?'حواله از کدام حساب بانک؟':'حواله به کدام حساب بانک؟'}</div><div class="ptm-sq">${ic('search')}<input id="ckBQ" value="${esc(CK.sq||'')}" placeholder="جستجو یا نام حساب تازه…" autocomplete="off" enterkeyhint="done"></div><div id="posLr" class="ckpr">${ckPosRows()}</div></div>`}
ACT.ckBNew=()=>{const I=$('ckBQ');if(I){I.focus();toast('نام حساب بانکی تازه را در جستجو بنویسید')}};
ACT.ckMore=()=>{if(!CK)return;CK.lim=(CK.lim||40)+80;const L=$('ckL');if(L)L.innerHTML=ckList()};
ACT.ckPosBk=()=>{if(!CK||(CK.m!=='pos'&&CK.m!=='hav'))return;ckRead();CK.pb=CK.pb?0:1;CK.sq='';CK.noan=1;ckRe();CK.noan=0};
/* v91.7 (خواسته صاحب اپ: «انگار یک کارتخوان واقعی؛ دکمه‌ها و طولش بهتر، دکمه‌ها این‌قدر نزدیک هم نباشند»): دستگاه پوز از نو (کلاس‌های ptm-*، بدون ارث از قالب قبلی):
   سرِ چاپگر با رسید کاغذی که از شکاف بیرون آمده (عکس رسید روی همان کاغذ)، بدنه با نام و نشان بانک، صفحه نمایش شیشه‌ای، صفحه‌کلید واقعی پوز
   (سه ستون عدد با فاصله + ستون رنگی انصراف/پاک/تأیید؛ تأیید دو ردیف)، پایین دستگاه شکاف کارت با کارت همان بانک. دستگاه همه قد پنجره را پر می‌کند و ردیف‌های دکمه با قد صفحه کش می‌آیند */
/* v100.4 (خواسته صاحب اپ: «حواله به بانک، حواله به مشتری و نقدی هم مثل کارتخوان؛ عکس رسید مثل کارتخوان»): یک دستگاه برای همه —
   کارتخوان تیره، بقیه روشن (lt). کاغذ رسید با عکس (و برای حواله بانک «پیگیری») از شکاف بالا بیرون آمده؛ سرتیتر = بانک / صندوق / شخص و دکمه «تغییر»
   که فهرست را روی صفحه همان دستگاه باز می‌کند (بانک‌ها: ckPosList؛ اشخاص: جستجو + ckList). */
function ckDev(lf){const m=CK.m,pos=m==='pos',bk=pos||m==='hav',pp=m==='dep'||m==='cust',out=ckOut(),z=bk?ckBkL().find(o=>String(o.id)===String(CK.srcId)):null,K=xrPh(CK),lst=bk?!!CK.pb:pp&&!CK.sel;
  const cop=(m==='cash'&&ckCashOut()!==out)||(pos&&out),sc=pp&&CK.sel?ckSelCap():0,cap=cop?0:sc&&sc<lf?sc:lf,act=bk?' data-act="ckPosBk" aria-label="تغییر بانک"':pp&&CK.sel?' data-act="ckPick" data-k="" aria-label="تغییر شخص"':'';
  const hd=act?`<button type="button" class="ptm-hd" id="posH"${act}>${ckPosHead()}</button>`:`<div class="ptm-hd" id="posH">${ckPosHead()}</div>`;
  /* v101.2 (خواسته صاحب اپ: «شماره پیگیری زده نمی‌شود؛ شماره‌ها از همان صفحه زده شود»): پیگیری کیبورد گوشی را باز نمی‌کند —
     زدنش صفحه‌کلید خود دستگاه را به پیگیری می‌دهد (CK.kt) و زدن صفحه مبلغ آن را برمی‌گرداند */
  const tn=m==='hav'?`<button type="button" class="ptm-tn${CK.kt?' on':''}" data-act="ckTnF" aria-label="شماره پیگیری"><small>پیگیری</small><span id="ckTv" class="ltr${CK.tn?'':' ph'}">${CK.tn?esc(CK.tn):'اختیاری · بزنید'}</span></button>`:'';
  /* v104.4 (خواسته صاحب اپ: «کارتخوان، حواله و نقدی لگ دارد و وقتی واردش می‌شوم می‌پرد»): فهرست فقط وقتی ساخته می‌شود که نشان داده می‌شود
     (نقدی دیگر فهرست اشخاص را نمی‌سازد)؛ فهرست اشخاص اول خالی می‌آید و یک لحظه بعد پر می‌شود (ckBind → ckLz) تا خود دستگاه فوری باز شود */
  const list=!lst?'':bk?ckPosList():`<div class="ptm-sq">${ic('search')}<input id="ckQ" value="${esc(CK.q||'')}" placeholder="نام، بانک، شبا، کارت، مبلغ یا روز…" autocomplete="off" enterkeyhint="search"></div><div class="ptm-bl" id="ckL">${CK.lzN?ckList():'<div class="ptm-lz"><i></i><i></i><i></i></div>'}</div>`;
  const ent=CK.lastM!==m;CK.lastM=m;const ibf=pp&&!!CK.sel&&typeof ckIbfOn==='function'&&ckIbfOn();
  const xq=/^xq:/.test(m),XU=xq?((XA[m.slice(3)]||{}).u||'عدد'):'';const st=xq?(ckXv(m.slice(3))>0?'دریافت از مشتری':'تحویل به مشتری'):pos?(CK.posOut?'پرداخت به مشتری':'خرید'):m==='hav'?(out?'حواله از بانک':'حواله به بانک'):m==='cash'?(ckCashOut()?'پرداخت نقدی':'دریافت نقدی'):(out?'حواله به حساب':'حواله از مشتری');
  return `<div class="ptm${pos&&out?' ckPosReceipt':''}${ent?' ent':''}${pos?'':' lt'}${CK.kt&&tn?' ktn':''}${lst?' pbl':''}${CK.noan?' noan':''}${tn?' wtn':''}${pp?' transfer':''}${pp&&!CK.sel?' nopap':''}${ckOkrH()?' wok':''}${ibf?' ibf':''}${ckDevOut()?' dvo':''}${ckTone()==='z'?' dvz':''}" id="posD" data-manual="${pp&&CK.sel?.k==='nm'?1:0}" style="--bk:${z?bkClr(z):pos?'#334155':'var(--blu)'}">
  ${pp&&!CK.sel?'':`<div class="ptm-pap${K.length?' has':''}">${tn}${ckPhIn()}${ckOkrH()}</div>`}
  <div class="ptm-top"><span class="ptm-slot"></span><span class="ptm-led"></span></div>
  <div class="ptm-body">${pp&&CK.sel?.k==='nm'?`<div class="nvcustomer">${ic('user')} <span>ثبت در حساب <b>${esc(cuName(svCu()))}</b></span><i>${K.length?fmt(K.length)+' عکس':'پیوست رسید'}</i></div>`:''}${bk&&z?shopBankLine(z,hd,true):hd}${pp&&CK.sel&&!ibf?ckSelIbH():''}
    ${ibf?ckIbFull():lst?list:`<div class="ptm-lcd" id="posS" data-act="ckAmF"><div class="ptm-st"><span>${st}</span><span class="dt">${esc(dates(sv.date||todayISO()).fa)}</span><span class="sz">${ic('check')}${xq?'مانده صفر می‌شود':'تسویه می‌شود'}</span></div><div class="ptm-v"><small>${xq?'تعداد · '+esc(XU):(pos?'مبلغ تراکنش':'مبلغ')+' · تومان'}</small>${ckAIn('posin')}</div>${pos&&out?ckPosSummary():''}${cap?`<button type="button" class="ptm-rm" data-act="ckAmt" data-v="${cap}"><small>${xq?'کل مانده':sc&&sc<lf?(s0k()==='dep'?'مانده واریزی':'بدهی ما به او'):'مانده سند'}</small><b>${fmt(cap)}</b><em>بزنید</em></button>`:''}<div class="ptm-msg" id="posM"></div></div>
    ${pp&&CK.sel?'<div class="trLiveBox" id="trCheckout"></div>':''}${ckKeys(pos?'':'lt')}`}
    ${pos?'<div class="ptm-bot"><span class="ptm-brand">MOTALLA<b>POS</b></span><span class="ptm-cs"></span></div>':''}
  </div>
  ${pos?`<div class="ptm-card" aria-hidden="true"><span>${z?(bkAvH(z)||''):''}</span><i></i></div>`:''}</div>`}
const s0k=()=>CK.sel?CK.sel.k:'';
/* ---- v98.9 «تعویض طلا» در پنجره تسویه (خواسته صاحب اپ: «نرخ و قیمت کل را نشان بدهد که بشود ادیت کرد؛ پنجره درهم‌برهم است») ----
   چهار خانه مرتب: وزن و عیار کنار هم، «هر گرم (خرید)» که از نرخ سند و عیار پر می‌شود و قابل تغییر است (CK.gr → ردیف با mz خودش)،
   و کادر بزرگ «قیمت کل» که با وزن × نرخ پر می‌شود و اگر دستی زده شود همان می‌ماند (CK.gv → amT؛ نرخ = مبلغ ÷ وزن).
   تغییر وزن/عیار/نرخ مبلغ دستی را برمی‌دارد (مثل پله‌های ردیف). زیرش یک کارت نتیجه: مانده بعد از تعویض. */
function ckGxX(){const x=xrNew('buy','gold',{cat:'تعویض'});x.w=CK.w||'';x.ay=+CK.ay||x.ay;if(+CK.gr>0){x.mz=Math.round((+CK.gr)*750/(+x.ay||750)*MZK);x.mzk='g'}if(+CK.gv>0)x.amT=Math.round(+CK.gv);return x}
const ckGxC=()=>xrCalc(ckGxX(),sv.rate);
function ckGxRes(){const C=ckGxC(),r=ckRest(),has=C.n>0&&C.amount>0;if(!sv.rate&&!(+CK.gr>0))return `<div class="bf3d n"><span class="bf3di">${ic('edit')}</span><span class="tx"><b>نرخ هر گرم را بزنید</b><small>مظنه یا نرخ گرم بالای سند هنوز خالی است</small></span></div>`;
  if(!has)return `<div class="bf3d n"><span class="bf3di">${ic('edit')}</span><span class="tx"><b>وزن طلای مشتری را بزنید</b><small>قیمت کل خودش حساب می‌شود</small></span></div>`;
  const af=r-C.amount,q=Math.round(C.n*(+ckGxX().ay||750)/750*1000)/1000;
  return `<div class="bf3d b"><span class="bf3di">${ic('swap')}</span><span class="tx"><b>${af>0?'مانده بعد از تعویض · طلبکاریم':af<0?'مانده بعد از تعویض · بدهکاریم':'با این تعویض تسویه می‌شود'}</b><small>${wFmt(q)} گرم ۷۵۰${C.fx?' · قیمت دستی':''}</small></span><em class="${af>0?'gxr':af<0?'gxb':'gxz'}">${fmt(Math.abs(af))}</em></div>`}
function ckGxForm(){const x=ckGxX(),C=ckGxC(),nv=v=>v?Number(v).toLocaleString('en-US'):'';
  return `<div class="gxw"><div class="gxg"><label class="gxf"><small>وزن طلای مشتری</small><span><input id="ckW" class="ltr" inputmode="decimal" value="${esc(CK.w||'')}" placeholder="0.000" autocomplete="off" enterkeyhint="next"><i>گرم</i></span></label>
  <label class="gxf"><small>عیار</small><span><input id="ckY" class="ltr" inputmode="numeric" value="${esc(String(CK.ay||x.ay))}" autocomplete="off" enterkeyhint="next"></span></label>
  <label class="gxf wide"><small>هر گرم <i>(خرید از مشتری)</i></small><span><input id="ckR" class="ltr" inputmode="numeric" data-z3 value="${nv(C.pg)}" placeholder="0" autocomplete="off" enterkeyhint="next"><i>تومان</i></span></label></div>
  <div class="ckcl">قیمت کل طلای مشتری</div>
  <div class="ckbg"><label class="ckbig"><input id="ckV" class="ltr" inputmode="numeric" data-z3 value="${nv(C.amount)}" placeholder="0" autocomplete="off" enterkeyhint="done" aria-label="قیمت کل"><i>تومان</i></label></div>
  <div id="ckX">${ckGxRes()}</div>
  <label class="ckf ckds"><small>شرح کالا <i>اختیاری</i></small><input id="ckDs" value="${esc(CK.ds||'')}" placeholder="مثلاً دستبند کارتیر" autocomplete="off" enterkeyhint="done"></label></div>`}
function ckForm(){const m=CK.m;if(!m)return '';const lf=ckLeft();
  const amt=`<label class="ckf"><small>مبلغ (تومان)</small><input id="ckA" class="ltr" inputmode="numeric" value="${ckAmtV()}" autocomplete="off" enterkeyhint="done"></label>`;
  const tn=`<label class="ckf ckf1"><small>پیگیری <i>(اختیاری)</i></small><input id="ckT" class="ltr" inputmode="numeric" value="${esc(CK.tn||'')}" autocomplete="off"></label>`;let b='';
  if(m==='cash')b=ckDev(lf);
  if(m==='rg')b=`<div class="ckg">${amt}<label class="ckf"><small>هر گرم ۱۸ (تومان)</small><input id="ckP" class="ltr" inputmode="numeric" value="${CK.pg?Number(CK.pg).toLocaleString('en-US'):''}" autocomplete="off"></label></div><div class="ckx" id="ckX">${ckRgX()}</div>`;
  if(m==='pos'||m==='hav'){const L=ckBkL(),has=L.length>0,bank=L.find(z=>String(z.id)===String(CK.srcId));
    if(!has||!CK.next&&!bank){CK.pk=0;CK.srcId='';CK.pl=1}
    if(bank&&!CK.next&&!CK.pl){CK.pk=1;CK.bankName=bank.name}
    if(CK.pl||!has)b=`<div class="fsearch sm">${ic('search')}<input id="ckS" type="search" value="${esc(CK.sq||'')}" placeholder="${m==='pos'&&!CK.posOut?'حساب کارتخوان (بانک)…':'جستجوی حساب بانک…'}" autocomplete="off" enterkeyhint="search"></div><div id="ckPl">${ckPick()}</div>`;
    else b=ckDev(lf)}
  if(m==='dep'||(m==='cust'&&ckOut()))b=ckDev(lf);
  if(CKWZM[m])b=ckWiz();
  if(/^xq:/.test(m))b=ckDev(Math.abs(ckXv(m.slice(3))));
  const ok=ckFormOk(),inl=!!CKWZM[m]||/^xq:/.test(m)||m==='pos'||m==='hav'||m==='cash'||((m==='dep'||m==='cust')&&CK.sel);
  return `<div class="ckfm ckf2">${b}${ok&&!inl&&!CK.pl?stPhHTML(CK):''}</div>`}
/* سقف حواله به همان شخص (بدهی ما به او / مانده واریزی) */
function ckSelCap(){
  const item=CK.sel;if(!item)return 0;
  if(item.k==='cu'){
    const c=CU().find(z=>String(z.id)===String(item.id));
    if(!ckEligiblePeer(c))return 0;
    return ckOut()?ckOpenClaim(c):cuFree(c,undefined,oweIx())
  }
  if(item.k==='dep'&&!ckOut()){
    const x=validated().find(z=>String(z.id)===String(item.id));
    if(ckAvailableDeposit(x,oweIx()))return depLeft(x)
  }
  return 0
}
ACT.ckK=d=>{if(CK&&CKWZM[CK.m]){if(CK.kbT&&Date.now()<CK.kbT)return;ckWzK(d.k);return}const A=$('ckA');if(!A)return;const k=d.k;/* v100.9: تا نیم ثانیه بعد از انتخاب شخص/بانک، زدن‌های اضافه (که قبلاً روی دکمه‌های تازه پیدا شده می‌افتاد و رقم اضافه می‌کرد) نادیده */if(CK.kbT&&Date.now()<CK.kbT)return;if(k==='ok'){if(bphCkNeed()){ACT.ckAdd();return}if(CK.m==='pos'&&!CK.posOut&&$('posD')&&+CK.amount>0&&+CK.amount<=ckLeft()&&!RM()){ckPosGo();return}ACT.ckAdd();return}if(k==='x'){ACT.ckM({m:''});return}
  if(CK.kt&&$('ckTv')){let t=String(CK.tn||'');if(k==='c')t='';else if(k==='bs')t=t.slice(0,-1);else if(t.length<30)t=(t+k).slice(0,30);CK.tn=t;ckTnP();try{navigator.vibrate&&navigator.vibrate(6)}catch(_){}return}
  let v=String(CK.amount||'').replace(/\D/g,'');/* v100.9: اولین رقم بعد از باز شدن یا انتخاب، جای مبلغ پیشنهادی می‌نشیند (مثل ماشین‌حساب) */if(CK.pre&&k!=='ok'&&k!=='x'){if(/^\d/.test(k))v='';CK.pre=0}if(k==='c')v='';else if(k==='bs')v=v.slice(0,-1);else if(v.length<13)v=(v+k).replace(/^0+/,'').slice(0,13);
  CK.amount=+v||0;A.value=ckAmtV();ckToneP();try{navigator.vibrate&&navigator.vibrate(6)}catch(_){}
  const h=A.closest('.ptm-lcd,.ckscr');if(h&&!RM()&&h.animate&&(k==='c'||k==='000'))h.animate([{transform:'scale(1.02)'},{transform:'none'}],{duration:200,easing:'cubic-bezier(.2,.9,.25,1)'})};
/* v103.9 (خواسته صاحب اپ: «این قسمت لگ می‌خورد و می‌پرد»): رقم‌های صفحه‌کلید کارتخوان/حواله/نقدی با همان لمس انگشت (pointerdown) عمل می‌کنند،
   نه با click — در آیفون دو ضربه تند روی یک دکمه (مثل «۰ ۰») ژست دوبار‌زدن حساب می‌شد: ضربه دوم دیر یا گم می‌شد و صفحه می‌پرید.
   این دکمه‌ها data-act ندارند (data-ck)، پس مسیر کلیک عمومی، ثبت تاریخچه و انیمیشن فشردن برای هر رقم اجرا نمی‌شود؛ «تأیید» و «انصراف» همان کلیک عادی‌اند
   (تا ضربه روی صفحه بعدی نیفتد). کلیک بدون لمس قبلی (صفحه‌خوان، ماوس) هم کار می‌کند */
let CKPD=0;
document.addEventListener('pointerdown',e=>{if(e.button>0)return;const b=e.target&&e.target.closest&&e.target.closest('.ptm-keys [data-ck]');if(!b||!CK)return;e.preventDefault();CKPD=Date.now();b.classList.add('pr');ACT.ckK({k:b.dataset.k})},true);
['pointerup','pointercancel','pointerleave'].forEach(n=>document.addEventListener(n,e=>{const b=e.target&&e.target.closest&&e.target.closest('.ptm-keys [data-ck]');if(b)setTimeout(()=>b.classList.remove('pr'),60)},true));
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('.ptm-keys [data-ck]');if(!b)return;e.preventDefault();e.stopPropagation();if(Date.now()-CKPD>700&&CK)ACT.ckK({k:b.dataset.k})},true);
document.addEventListener('dblclick',e=>{if(e.target&&e.target.closest&&e.target.closest('.ptm-keys'))e.preventDefault()},true);
function ckPosGo(){const D=$('posD'),M=$('posM');if(!D||D.classList.contains('run'))return;D.classList.add('run');if(M)M.innerHTML='<span class="ptm-dots"><i></i><i></i><i></i></span>در حال ارتباط با بانک';
  setTimeout(()=>{if(!D.isConnected)return;D.classList.add('ok');if(M)M.innerHTML=`${ic('check')} تراکنش موفق · ${fmt(+CK.amount)}`;try{navigator.vibrate&&navigator.vibrate([12,40,18])}catch(_){}},700);
  // v135.1 خواسته صاحب اپ، تأیید با تأخیر متعلق به همان تسویه باشد.
  const current=docFormGuard(),ck=CK;setTimeout(()=>{if(current()&&CK===ck&&D.isConnected)ACT.ckAdd()},1550)}
/* ---- v101.3 (خواسته صاحب اپ: «تعویض طلا، تبدیل به طلا، پرداخت طلا و پولی کردن، و تحویل/دریافت طلا و دلار و سکه مثل همان کارتخوان؛
   پنجره به پنجره در صفحه نمایش گزینه‌ها را بخواهد») ----
   یک دستگاه مرحله‌ای (همان بدنه روشن ckDev): بالای صفحه نمایش نوار مرحله‌ها (هر مرحله با مقدارش؛ زدن = برگشت به همان مرحله)، وسط فقط
   همان یک خانه با عدد بزرگ، زیرش یک خط نتیجه زنده؛ صفحه‌کلید دستگاه عدد را می‌زند (در وزن «٫» به جای «۰۰۰»)، «تأیید» = مرحله بعد و در آخر افزودن.
   مرحله «نوع طلا» به جای صفحه‌کلید فهرست انتخاب است. خانه خالی = مقدار پیشنهادی (خاکستری) و اولین رقم جای آن را می‌گیرد.
   حالت‌ها: gx تعویض طلا، rg تبدیل مانده تومانی به طلا، gdl دریافت/تحویل طلا، gcv پولی کردن طلا. ذخیره با همان کدهای قبلی (ckGxX، rg، gkAddCore) */
const CKWZM={gx:1,rg:1,gdl:1,gcv:1};
const cWzGin=()=>ckGold()>0;/* مشتری طلا بدهکار است = دریافت طلا */
function cWzSteps(){const m=CK.m;
  if(m==='gx'){const C=ckGxC();return [{k:'w',l:'وزن طلای مشتری',s:'وزن',u:'گرم',t:'dec',need:'وزن طلای مشتری را بزنید'},{k:'ay',l:'عیار',s:'عیار',t:'int',d:()=>ckGxX().ay},{k:'gr',l:'هر گرم · خرید از مشتری',s:'هر گرم',u:'تومان',t:'num',d:()=>C.pg||'',v:()=>+CK.gv>0?C.pg:''},{k:'gv',l:'قیمت کل طلای مشتری',s:'قیمت کل',u:'تومان',t:'num',d:()=>C.amount||''}]}
  /* v101.6 (صاحب اپ: «در تبدیل به طلا وزن هم بدانم چقدر می‌شود و بشود ادیت کرد»): مرحله سوم «وزن ۷۵۰» = مبلغ ÷ نرخ؛ اگر دستی زده شود مبلغ = وزن × نرخ */
  if(m==='rg')return [{k:'amount',l:'مبلغی که طلا می‌شود',s:'مبلغ',u:'تومان',t:'num',d:()=>ckLeft()},{k:'pg',l:'هر گرم ۱۸',s:'نرخ',u:'تومان',t:'num',d:()=>sv.rate||''},{k:'rw',l:'وزن طلا · گرم ۷۵۰',s:'وزن',u:'گرم',t:'dec',d:()=>{const a=+cWzVal({k:'amount',d:()=>ckLeft()})||0,pg=+cWzVal({k:'pg',d:()=>sv.rate})||0;return a&&pg?String(Math.round(a/pg*1000)/1000):''}}];
  if(m==='gdl')return [{k:'cat',l:'نوع طلا',s:'نوع',t:'pick'},{k:'wt',l:cWzGin()?'وزن طلای دریافتی':'وزن طلای تحویلی',s:'وزن',u:'گرم',t:'dec',d:()=>Math.abs(ckGold())||'',need:'وزن را بزنید'},{k:'ay',l:'عیار',s:'عیار',t:'int',d:()=>xrAy(cWzGin()?'in':'out',false,CK.cat||gkCat0())}];
  if(m==='gcv')return [{k:'wt',l:'وزن طلا · گرم ۷۵۰',s:'وزن',u:'گرم',t:'dec',d:()=>Math.abs(ckGold())||'',need:'وزن را بزنید'},{k:'pg',l:'هر گرم ۱۸',s:'نرخ',u:'تومان',t:'num',d:()=>sv.rate||''}];
  return []}
const cWzRaw=z=>{const v=CK[z.k];return v===''||v==null?'':String(v)};
const cWzVal=z=>{const r=cWzRaw(z);if(r!=='')return r;const v=z.v&&z.v();if(v!==''&&v!=null)return String(v);const d=z.d?z.d():'';return d===''||d==null?'':String(d)};
const cWzFmt=(z,v)=>v===''?'':z.t==='num'?Number(v).toLocaleString('en-US'):z.t==='dec'?v:z.t==='pick'?v:toEn(String(v));
function cWzRes(){const m=CK.m,side=v=>v>0?'طلبکاریم':v<0?'بدهکاریم':'تسویه';
  if(m==='gx'){const C=ckGxC(),r=ckRest();if(!(C.n>0))return 'وزن را بزنید؛ قیمت کل خودش حساب می‌شود';const af=r-C.amount,q=Math.round(C.n*(+ckGxX().ay||750)/750*1000)/1000;return `معادل ۷۵۰ <b>${wFmt(q)}</b> گرم · مانده بعد <b class="${af>0?'r':af<0?'b':'z'}">${fmt(Math.abs(af))}</b> ${side(af)}`}
  if(m==='rg'){const pg=+cWzVal({k:'pg',d:()=>sv.rate})||0,rw=+CK.rw||0,a=rw&&pg?Math.round(rw*pg):+cWzVal({k:'amount',d:()=>ckLeft()})||0;if(!(a>0&&pg>0))return 'مبلغ و نرخ را بزنید';return `${rw?'مبلغ <b>'+fmt(a)+'</b> تومان':'معادل <b>'+wFmt(Math.round(a/pg*1000)/1000)+'</b> گرم ۷۵۰'} · ${ckOut()?'مشتری طلا طلبکار می‌شود':'مشتری طلا بدهکار می‌شود'}`}
  const g=ckGold(),w=parseFloat(cWzVal(cWzSteps().find(z=>z.k==='wt')))||0;
  if(m==='gdl'){const ay=+cWzVal(cWzSteps()[2])||750,e=Math.round(w*ay/750*1000)/1000,af=Math.round((Math.abs(g)-e)*1000)/1000;if(!w)return 'وزن را بزنید';return `معادل ۷۵۰ <b>${wFmt(e)}</b> گرم · مانده طلا ${af>0.0005?`<b>${wFmt(af)}</b> گرم ${g>0?'طلبکاریم':'بدهکاریم'}`:af<-0.0005?`<b>${wFmt(-af)}</b> گرم ${g>0?'بدهکاریم':'طلبکاریم'}`:'<b class="z">تسویه</b>'}`}
  if(m==='gcv'){const pg=+cWzVal({k:'pg',d:()=>sv.rate})||0;if(!(w&&pg))return 'وزن و نرخ را بزنید';return `مبلغ <b>${fmt(Math.round(w*pg))}</b> تومان · ${g>0?'طلبکار':'بدهکار'} تومانی می‌شویم`}
  return ''}
const CKWZT={gx:['تعویض طلا','gx'],rg:['تبدیل به طلا','rg'],gdl:['',''],gcv:['پولی کردن طلا','gp']};
const cWzTitle=()=>CK.m==='gdl'?(cWzGin()?'دریافت طلا':'تحویل طلا'):(CKWZT[CK.m]||[''])[0];
function cWzHead(){const m=CK.m,g=ckGold(),r=ckRest(),gold=m==='gdl'||m==='gcv';const sub=gold?`مانده طلا ${wFmt(Math.abs(g))} گرم · ${g>0?'طلبکاریم':g<0?'بدهکاریم':'تسویه'}`:`مانده ${fmt(Math.abs(r))} تومان · ${r>0?'طلبکاریم':r<0?'بدهکاریم':'تسویه'}`;
  const A=ckAni(m==='gdl'?'gd':(CKWZT[m]||[])[1]||'gx',m==='gdl'&&!cWzGin());return `<span class="ckbi g wzi">${A||ic('coin')}</span><span class="tx"><b>${cWzTitle()}</b><small>${sub}</small></span>`}
function cWzLcd(){const S=cWzSteps(),i=Math.min(CK.st|0,S.length-1),z=S[i];
  /* v101.8 (صاحب اپ، روی ردیف مرحله‌ها خط کشید: «این پنجره کلاً باید برود به پنجره بعدی»): ردیف دکمه‌های مرحله حذف شد؛ هر مرحله یک صفحه کامل است، فقط نقطه‌های پیشرفت + «مرحله n از m» (نقطه‌های قبلی = برگشت به آن مرحله) */
  const chips=`<div class="wzst"><span class="wzdt">${S.map((q,j)=>j<i?`<i class="dn" data-act="ckWzGo" data-i="${j}"></i>`:`<i class="${j===i?'on':''}"></i>`).join('')}</span><small>مرحله ${toFa(i+1)} از ${toFa(S.length)}</small></div>`;
  /* v101.7 (صاحب اپ: «آبشده و متفرقه هم لیست باشند ولی رنگشان فرق کند؛ کل کادر با انیمیشن برود بعدی»): همه نوع‌ها یک فهرست؛ آبشده و متفرقه ردیف طلایی بالای فهرست، کالاهای مغازه زیرش؛ محتوای نمایشگر یک «صفحه» است (.wzpg) که در cWzPaint کامل جابه‌جا می‌شود */
  if(z.t==='pick'){const L=gkCats(),c=CK.cat||gkCat0(),ay=k=>toFa(String(xrAy(cWzGin()?'in':'out',false,k))),T=L.filter(k=>k==='آبشده'||k==='متفرقه'),G=L.filter(k=>!T.includes(k)),
    row=(k,g)=>`<button type="button" class="wzr1${g?' gd':''}${k===c?' on':''}" data-act="ckWzPk" data-k="${esc(k)}"><b>${esc(k)}</b><small>عیار ${ay(k)}</small>${k===c?`<i>${ic('check')}</i>`:''}</button>`;
    return `<div class="wzpg">${chips}<div class="wzp">${T.map(k=>row(k,1)).join('')}${G.length?`<div class="wzgh">کالاهای مغازه</div>${G.map(k=>row(k,0)).join('')}`:''}</div></div>`}
  const raw=cWzRaw(z),v=cWzVal(z);return `<div class="wzpg">${chips}<div class="ptm-v wzv"><small>${esc(z.l)}${z.u?' · '+z.u:''}</small><b class="${raw===''&&!(z.v&&z.v())?'df':''}">${v?esc(cWzFmt(z,v)):'0'}</b></div><div class="wzr">${cWzRes()}</div></div>`}
function ckWiz(){const m=CK.m,S=cWzSteps(),i=Math.min(CK.st|0,S.length-1),z=S[i],pk=z.t==='pick',pap=m==='gx'||m==='gdl';
  return `<div class="ptm lt wz${pk?' wpk':''}${CK.noan?' noan':''}${pap&&!pk?'':' nopap'}" id="posD" style="--bk:#b27c0e">
  ${pap&&!pk?`<div class="ptm-pap has wzpp"><label class="ptm-ds"><small>شرح</small><input id="ckDs" value="${esc(CK.ds||'')}" placeholder="اختیاری، مثلاً دستبند کارتیر" autocomplete="off" enterkeyhint="done"></label>${ckPhIn()}</div>`:''}
  <div class="ptm-top"><span class="ptm-slot"></span><span class="ptm-led"></span></div>
  <div class="ptm-body"><div class="ptm-hd" id="posH">${cWzHead()}</div>
    <div class="ptm-lcd wzl${pk?' wzk':''}" id="posS">${cWzLcd()}</div>
    ${pk?'':ckKeys('lt',z.t==='dec')}</div></div>`}
function cWzPaint(full,dir){const S=cWzSteps(),z=S[Math.min(CK.st|0,S.length-1)],L=$('posS'),dot=!!document.querySelector('#posD .ptm-k.dot');
  /* v101.8: کل کادر نمایشگر (با قابش) مثل ورق کنار می‌رود و کادر مرحله بعد از طرف دیگر می‌آید (جلو = کادر تازه از چپ، راست‌به‌چپ) */
  const oc=dir&&!RM()&&L&&L.animate?L.cloneNode(true):null,ob=oc&&[L.offsetTop,L.offsetLeft,L.offsetWidth,L.offsetHeight];
  if(full||!L||(z.t==='pick')!==L.classList.contains('wzk')||(z.t==='dec')!==dot){ckRead();CK.noan=1;ckRe();CK.noan=0}else{L.innerHTML=cWzLcd();const H=$('posH');if(H)H.innerHTML=cWzHead()}
  if(oc)cWzSlide(oc,ob,dir)}
function cWzSlide(oc,ob,dir){const nw=$('posS'),B=nw&&nw.parentNode;if(!B||!nw.animate)return;
  oc.removeAttribute('id');oc.classList.add('wzold');oc.setAttribute('aria-hidden','true');oc.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));oc.querySelectorAll('[data-act]').forEach(e=>e.removeAttribute('data-act'));
  Object.assign(oc.style,{top:ob[0]+'px',left:ob[1]+'px',width:ob[2]+'px',height:ob[3]+'px'});B.classList.add('wzan');B.appendChild(oc);
  const out=dir>0?'translateX(112%)':'translateX(-112%)',inn=dir>0?'translateX(-112%)':'translateX(112%)',E={duration:320,easing:'cubic-bezier(.22,.9,.24,1)'};
  oc.animate([{transform:'none',opacity:1},{transform:out,opacity:.3}],E).onfinish=()=>{oc.remove();if(!B.querySelector('.wzold'))B.classList.remove('wzan')};
  nw.animate([{transform:inn,opacity:.3},{transform:'none',opacity:1}],E)}
function ckWzK(k){const S=cWzSteps(),i=Math.min(CK.st|0,S.length-1),z=S[i];if(!z)return;
  if(k==='x'){ACT.ckM({m:''});return}
  if(k==='ok'){if(z.need&&!(parseFloat(cWzVal(z))>0)){toast(z.need,true);return}if(i<S.length-1){CK.st=i+1;CK.pre=1;cWzPaint(0,1)}else ACT.ckAdd();return}
  if(z.t==='pick')return;let v=cWzRaw(z);if(v===''&&z.v&&z.v())v='';
  if(CK.pre){if(/^[\d.]/.test(k))v='';else if(v==='')v=String(cWzVal(z));CK.pre=0}
  if(k==='c')v='';else if(k==='bs')v=v.slice(0,-1);else if(k==='.'){if(z.t==='dec'&&!v.includes('.'))v=(v||'0')+'.'}
  else{v=v+k;if(z.t!=='dec')v=v.replace(/^0+(?=\d)/,'');if(z.t==='dec'){const[a,b]=v.split('.');v=a.slice(0,5)+(b!=null?'.'+b.slice(0,3):'')}else v=v.slice(0,z.t==='int'?4:13)}
  CK[z.k]=v;if(CK.m==='gx'&&z.k!=='gv')CK.gv='';if(CK.m==='rg'&&z.k!=='rw')CK.rw='';
  try{navigator.vibrate&&navigator.vibrate(6)}catch(_){}cWzPaint()}
ACT.ckWzGo=d=>{if(!CK||!CKWZM[CK.m])return;const o=CK.st|0;CK.st=+d.i||0;CK.pre=1;cWzPaint(0,CK.st>o?1:CK.st<o?-1:0)};
ACT.ckWzPk=d=>{if(!CK)return;const a0=xrAy(cWzGin()?'in':'out',false,CK.cat||gkCat0());if(CK.ay===''||CK.ay==null||+CK.ay===a0)CK.ay='';CK.cat=d.k;CK.st=1;CK.pre=1;try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}cWzPaint(1,1)};
/* v101.9 (صاحب اپ: «مثلاً صفحه که می‌خواهی عوض کنی»): صفحه نمایشگر را با انگشت ورق بزن — کشیدن به راست = مرحله بعد (مثل «تأیید»، با همان کنترل مقدار؛ در مرحله آخر چیزی ثبت نمی‌شود)، کشیدن به چپ = مرحله قبل؛ کادر همراه انگشت می‌آید */
const WZSW={on:0};
(function(){if(window.__wzsw)return;window.__wzsw=1;let x0=0,y0=0,L=null,dx=0,mv=0;
  const st=(t,x,y)=>{const el=t&&t.closest&&t.closest('#posS.wzl');if(!el||!CK||!CKWZM[CK.m])return;L=el;x0=x;y0=y;dx=0;mv=0};
  const mvF=(x,y,e)=>{if(!L)return;const ax=x-x0,ay=y-y0;if(!mv){if(Math.abs(ax)<10&&Math.abs(ay)<10)return;if(Math.abs(ay)>Math.abs(ax)){L=null;return}mv=1}if(e&&e.cancelable)e.preventDefault();dx=ax;L.style.transform=`translateX(${dx*.45}px)`;L.style.transition='none'};
  /* گوشی: رویدادهای لمسی (کشیدن افقی مال ماست، عمودی = اسکرول فهرست)؛ موس: pointer */
  document.addEventListener('touchstart',e=>{const t=e.touches[0];st(e.target,t.clientX,t.clientY)},{capture:true,passive:true});
  document.addEventListener('touchmove',e=>{const t=e.touches[0];mvF(t.clientX,t.clientY,e)},{capture:true,passive:false});
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')st(e.target,e.clientX,e.clientY)},true);
  document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')mvF(e.clientX,e.clientY,e)},true);
  document.addEventListener('dragstart',e=>{if(e.target.closest&&e.target.closest('#posS.wzl'))e.preventDefault()},true);
  const end=()=>{if(!L)return;const el=L;L=null;if(!mv)return;WZSW.on=Date.now();const S=cWzSteps(),i=Math.min(CK.st|0,S.length-1);
    const back=()=>{el.style.transition='transform .22s cubic-bezier(.2,.9,.25,1)';el.style.transform='';setTimeout(()=>{el.style.transition=''},240)};
    if(dx>55&&i<S.length-1){el.style.transform='';el.style.transition='';if(S[i].t==='pick')ACT.ckWzPk({k:CK.cat||gkCat0()});else ckWzK('ok')}
    else if(dx<-55&&i>0){el.style.transform='';el.style.transition='';CK.st=i-1;CK.pre=1;cWzPaint(0,-1)}
    else back()};
  document.addEventListener('touchend',end,true);document.addEventListener('touchcancel',end,true);
  document.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')end()},true);
  document.addEventListener('click',e=>{if(Date.now()-WZSW.on<350&&e.target.closest&&e.target.closest('#posS')){e.stopPropagation();e.preventDefault()}},true)})();
const ckFormOk=()=>{const m=CK.m;return !((m==='dep'||m==='cust'&&ckOut())&&!CK.sel||(m==='hav'||m==='pos')&&(CK.pl||!ckBkL().length))};
ACT.ckAll=()=>{ckRead();CK.pl=1;CK.sq='';ckRe('ckS')};
ACT.ckAmt=d=>{const A=$('ckA');if(!A)return;if(CK&&CK.kt){CK.kt=0;ckTnP()}A.value=(+d.v).toLocaleString('en-US');CK.amount=+d.v;ckToneP();if(A.oninput&&!A.readOnly)A.oninput();const h=A.closest('.ckbig,.ptm-lcd,.ckscr');if(h&&!RM()&&h.animate)h.animate([{transform:'scale(1.03)'},{transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.9,.25,1)'})};
// v130.2 خواسته صاحب اپ: نوبت بر اساس مانده نهایی طلا مستقل از انتخاب تسویه تومانی
// v138.2 خواسته صاحب اپ، پس از تسویهٔ نقدیِ سند، ماندهٔ قبلی حساب را در انتظار بانک نشان نده.
// v140.2 خواسته صاحب اپ، ابتدا گزینه‌های مجاز را مرتب کن تا با حذف هر گزینه، بعدی جای آن بنشیند.
function ckMethodOrder(methods){
  const left=new Map(methods.map(m=>[m[0],m])),ordered=[];
  // v140.3 خواسته صاحب اپ، واریز به حساب مشتری هر جا مجاز است، اولین دکمهٔ بالا سمت راست باشد.
  for(const key of ['wd','pos','hav','ghv','dep','cust','off','cash','gx','gd','rg','qlk','gp','qgp']){
    if(left.has(key)){ordered.push(left.get(key));left.delete(key)}
  }
  // گزینه‌های هر ارز و سکه از قبل پشت سر هم هستند. امانت همیشه آخر است.
  for(const [key,item] of left)if(key!=='amn')ordered.push(item);
  if(left.has('amn'))ordered.push(left.get('amn'));
  return ordered
}
function ckHTML(){if(CK&&CK.m==='amn')return amnCkPage();/* v126.9 صفحه امانت (15zz-zzzz-zsg) */const T=svTot(),c=svCu(),r=ckRest(),cash=wdCashPreview(c),wp=!cash&&c&&sv.edit&&typeof wdPend==='function'?wdPend(c,sv.edit.no):0,R=ckRows(),A=ckAcct(),tg=ckTg(),gw=ckGold(),TL={p:'مانده قبلی',d:A?'این سند':'مانده این سند',f:'مانده نهایی'}[tg];
  /* ریز مانده‌ها (قبلی · سند · نهایی، مبلغ و طلا)؛ خانه انتخاب‌شده پررنگ و با زدن هر خانه هدف تسویه عوض می‌شود */
  const L=svBalL(),gr=L.find(z=>z[0]==='g'),rr=L.find(z=>z[0]==='r')||['r',0,0,0];
  if(CK.m&&CK.m!=='bfix'){const xk=/^xq:/.test(CK.m)?CK.m.slice(3):'',Tm=xk?['',(ckXv(xk)>0?'دریافت ':'تحویل ')+((XA[xk]||{}).t||xk),'']:CKWZM[CK.m]?['',cWzTitle(),'']:(CK.m==='cash'?(ckCashOut()?CKO:CKT):ckOut()?CKO:CKT).find(z=>z[0]===CK.m)||['','',''],ok=ckFormOk(),pz=!!xk||!!CKWZM[CK.m]||!CK.pl&&(((CK.m==='pos'||CK.m==='hav')&&ckBkL().length>0)||CK.m==='cash'||CK.m==='dep'||(CK.m==='cust'&&ckOut()));
    /* v91.5: کارتخوان = صفحه ثابت (بدون اسکرول، دستگاه همه جا را می‌گیرد) و مانده داخل صفحه نمایش خود دستگاه است */
    const pm=false,fx=pz;
    return `<div class="ckw ckfo m-${CK.m}${CK.pl?' pl':''}${pz?' cpos':''}${pm?' cpay':''}${fx?' fix':''}"><div class="sh-h"><button type="button" class="shbk" data-act="ckM" data-m="" aria-label="برگشت به تسویه">${ic('back')}</button><div><b>${/* v137.6 خواسته صاحب اپ، روش دستی در عنوان پنجرهٔ حواله */CK.sel?.k==='nm'?'حوالهٔ دستی':Tm[1]}</b><small class="shsub">${esc(c?cuName(c):'')}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
    ${pz||pm?'':`<div class="ckrm ${r>0?'d':r<0?'c':'z'}"><small>${TL} · ${r>0?'طلبکاریم':r<0?'بدهکاریم':'تسویه'}</small><b><span id="ckRn" data-v="${Math.abs(r)}">${fmt(Math.abs(r))}</span><i>تومان</i></b></div>`}
    ${ckForm()}${ok?`<button class="xgo" data-act="ckAdd">${/* v120.4 */bphCkNeed()?ic('cam')+(bphCkFin()?' عکس و ثبت':' عکس رسید'):ic('check')+(CK.next?' ثبت سند':' افزودن')}</button>`:''}</div>`}
  /* v101.2 (خواسته صاحب اپ: «مانده‌ها بهتر مشخص باشد؛ این قسمت یک پلتفرم ثابت باشد؛ لیست حواله‌ها و دریافتی‌ها این‌جا نخورد، اگر واریزی و کارتخوانی خورد
     خیلی کامپکت باشد و مانده را نشان بدهد؛ دکمه‌ها سه‌بعدی‌تر با انیمیشن زدن»): نمای کلی تسویه = صفحه ثابت (بدون اسکرول کل پنجره) —
     ۱) کارت رنگی مانده (قرمز طلبکاریم / آبی بدهکاریم / سبز تسویه / کهربایی رفته برای واریز) با عدد بزرگ و سه دکمه قبلی · این سند · نهایی داخل خود کارت،
        طلا و سکه‌های باقی‌مانده چیپ زیر عدد؛ ۲) ردیف‌های اضافه‌شده فقط یک نوار افقی از چیپ‌های کوچک (نوع، مبلغ، ×)؛ ۳) روش‌های تسویه در همان دو ستون ثابت، در یک فهرست برای همهٔ روش‌ها */
  // v137.6 خواسته صاحب اپ، در تسویهٔ حساب با ماندهٔ طلا و پول صفر، وزن همراه با جهت حساب دیده شود.
  // v139.9 خواسته صاحب اپ، اگر تومان صفر است دارایی باقی‌مانده را تسویه اعلام نکن.
  const idx={p:1,d:2,f:3}[tg],other=L.filter(z=>!['r','g'].includes(z[0])&&z[idx]);
  // v140.2 خواسته صاحب اپ، ماندهٔ صفر را با ماندهٔ دارایی دیگری جایگزین نکن.
  const key=CK.unit,showMoney=!key||key==='r',showGold=!key||key==='g';
  const main=key?(L.find(z=>z[0]===key)||[key,0,0,0]):r?rr:gw?gr:other[0]||rr;
  const unit=main[0],primary=unit==='r'?r:-main[idx];
  const label=unit==='g'?'طلا':XA[unit]?.t||unit,format=unit==='g'?wFmt:unit==='r'?fmt:qFmt;
  const asset=unit!=='r';
  const k3=primary>0?'d':primary<0?'c':'z',wq=unit==='r'&&wp&&r&&wp>=Math.abs(r)-1,sgn=v=>v<0?'r':v>0?'b':'z';
  const seg=c?`<div class="ckos">${[['p','قبلی',1],['d','این سند',2],['f','نهایی',3]].map(([w,l,ix])=>{const v=main[ix]||0;return `<button type="button" class="${tg===w?'on':''}" data-act="ckTg" data-w="${w}"><small>${l}</small><b class="${sgn(v)}">${v?format(Math.abs(v)):'۰'}</b></button>`}).join('')}</div>`:'';
  const chips=L.filter(z=>z!==main&&z[idx]).map(z=>{
    const k=z[0],v=k==='r'?r:-z[idx],kind=k==='g'?'g':'asset';
    if(!v)return '';
    const icon=k==='r'?'cash':/USD|EUR|AED/.test(k)?'usd':'coin';
    const text=k==='r'?fmt(Math.abs(v))+' تومان':k==='g'?'طلا '+wFmt(Math.abs(v))+' گرم':esc(XA[k]?.t||k)+' '+qFmt(Math.abs(v));
    return `<button type="button" class="ckoc ${kind}" data-act="ckUnit" data-k="${esc(k)}"><i>${ic(icon)}</i>${text} · ${v>0?'طلبکاریم':'بدهکاریم'}</button>`
  }).join('');
  const amountTag=key||CK.m?'div':'button';
  const card=`<div class="ckob ${wq?'w':k3}"><div class="ckobt"><span>${asset?TL+' '+esc(label)+' · '+(primary?ourLab(-primary):'تسویه'):r?(wq?'رفت برای واریز · منتظر تأیید بانک':TL+' · '+(r>0?'طلبکاریم':'بدهکاریم')):TL+' · تسویه است'}</span><em>${asset?(unit==='g'?'عیار ۷۵۰':esc(label)):(tg==='d'&&!A?'جمع سند':'این سند')+' '+fmt(Math.abs(T.total))}</em></div>
    <${amountTag} class="ckobv"${amountTag==='button'?` type="button" data-act="ckUnit" data-k="${esc(unit)}"`:''}>${asset?`<b>${format(Math.abs(primary))}</b><i>${unit==='g'?'گرم':esc(XA[unit]?.u||'عدد')}</i>`:r?`<b><span id="ckRn" data-v="${Math.abs(r)}">${fmt(Math.abs(r))}</span></b><i>تومان</i>`:`<i>${ic('check')}</i><b class="ok">تسویه شد</b>`}</${amountTag}>${chips?`<div class="ckobc">${chips}</div>`:''}${seg}</div>`;
  const pz=R.length?`<div class="ckoz" aria-label="دریافت و پرداخت‌های این سند">${R.map(z=>`<div class="ckoi"><span class="ckoii">${ic(z.ico)}</span><span class="tx"><small>${esc(z.lab)}</small><b>${fmt(Math.abs(z.amt))}</b></span>${z.lock?`<span class="ckoil">${ic('check')}</span>`:`<button type="button" class="ckoix" data-act="ckDel" data-k="${z.k}" data-i="${z.i}" aria-label="حذف ${esc(z.lab)}">${ic('x')}</button>`}</div>`).join('')}</div>`:'';
  // جهت حوالهٔ طلا از وزن انتخابی است، حتی وقتی جهت تومان برعکس باشد.
  // v140.2 خواسته صاحب اپ، خرید قلک فقط از طلای موجود مشتری پس از احتساب سند جاری.
  const money=!showMoney?[]:r<0?CKO.slice():r>0?CKT.filter(([k])=>k!=='qlk'||ckJarGold(gr)>0):[];
  if(showGold&&(gw||(!key&&r))&&c&&!dkBk()&&!CK.next){
    const k=money.findIndex(v=>v[0]==='cust'||v[0]==='dep');
    money.splice(k+1,0,['ghv',(gw||r)>0?'حواله طلایی به مشتری':'حواله طلایی از مشتری','coin'])
  }
  // v140.2 خواسته صاحب اپ، مبلغ این ردیف از وزن باقی‌ماندهٔ طلا محاسبه می‌شود.
  const jarWeight=showGold?ckJarCashWeight(gw,gr):0;
  const extra=key?ckXT().filter(([m])=>m==='x:'+key||m==='xp:'+key):ckXT();
  const methods=[...money,...(showGold&&gw?[['gd',(gw>0?'دریافت طلا · ':'پرداخت طلا · ')+wFmt(Math.abs(gw))+' گرم',gw>0?'dIn':'dOut'],['gp','پولی کردن طلا · '+wFmt(Math.abs(gw))+' گرم','swap']]:[]),
    ...(jarWeight?[['qgp','پولی کردن قلک · '+wFmt(jarWeight)+' گرم','qlk']]:[]),...extra,...(!key||showMoney&&r?amnCkT(r):[])];
  // v139.6 خواسته صاحب اپ، همهٔ روش‌های تسویه در یک فهرست دو ستونی. پنج ردیف فقط مبنای حداقل ارتفاع است.
  // v140.2 خواسته صاحب اپ، ردیف‌های پیوسته، امانتِ تکی هم اندازهٔ بقیه در ستون راست بماند.
  const ordered=ckMethodOrder(methods),rows=Math.ceil(ordered.length/2);
  const single=key&&ordered.length%2&&ordered.at(-1)[0]!=='amn'?ordered.length-1:-1;
  const tl=!methods.length?'':`<div class="ckt cko3${(key?primary:r)<0?' out':''}${rows>5?' ckLong':''}" style="--ckRows:${Math.min(rows,5)}">${ordered.map(([k,t,i],index)=>{const A2=ckIco(k==='ghv'?'dep':k,k.slice(0,2)==='x:'||k==='gd'?i==='dOut':r<0);return `<button class="ckti mi t-${ckIcT(k==='ghv'?'dep':k)} q-${k.replace(/:.*/,'')}" ${index===single?'style="grid-column:1 / -1"':''} data-act="ckM" data-m="${k}"><i>${A2||ic(i)}</i><span>${(m=>m?`${m[1]}<small class="ckts">${m[2]}</small>`:t)(/^(.+?) · (.*[\d۰-۹].*)$/.exec(t))}</span></button>`}).join('')}</div>`;
  const bf=CK.m==='bfix';
  return `<div class="ckw${bf?'':' cko fix'}"><div class="sh-h"><div><b>${tg==='d'&&!A?'تسویه سند':tg==='p'?'تسویه مانده قبلی':'تسویه حساب'}</b><small class="shsub">${esc(c?cuName(c):'')}${showMoney&&r<0?' · مانده را به مشتری می‌پردازیم':''}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  ${bf?'':'<div class="ckSummary">'}${card}${bf?'':'<div class="ckInfo">'}${bf?'':checkoutDates(c,rr[3],gr?.[3],key)}${showMoney?wdCkHTML(cash)+pz:''}${showMoney&&!CK.m&&c&&c.grp==='بانک'?bfxTile():''}${bf?bfxForm():'</div></div>'+tl}
  ${/* v138.0 خواسته صاحب اپ، همان دکمهٔ آیکونی برای پیش‌نویس و ویرایش با حفظ مرحلهٔ تأیید. */svRows()&&!bf?docDiscardIcon():''}
  <button class="xgo cksave" data-act="ckSave">${ic('check')} پایان و ثبت سند${showMoney&&r>0?`<small>مانده ${fmt(r)} به حساب مشتری</small>`:''}</button></div>`}
function ckRead(){const g=id=>{const e=$(id);return e?e.value:undefined};if($('ckA'))CK.amount=num(g('ckA'));if($('ckT'))CK.tn=toEn(g('ckT')||'').trim();if($('ckW'))CK.w=decIn(g('ckW'));if($('ckY'))CK.ay=+decIn(g('ckY'))||'';if($('ckQ'))CK.q=g('ckQ');if($('ckS'))CK.sq=g('ckS');if($('ckP'))CK.pg=num(g('ckP'));if($('ckNB'))CK.nbn=g('ckNB');if($('ckDs'))CK.ds=clean(g('ckDs'))}
/* صفحه‌کلید فیزیکی (کامپیوتر) برای صفحه‌کلید مبلغ */
document.addEventListener('keydown',e=>{if(!CK||!CK.m)return;const A=$('ckA');if(!A||!A.readOnly||!A.isConnected||$('ov').classList.contains('hide'))return;const t=e.target;if(t&&t.tagName==='INPUT'&&t!==A)return;const d=toEn(e.key);
  if(/^\d$/.test(d)){e.preventDefault();ACT.ckK({k:d})}else if(e.key==='Backspace'){e.preventDefault();ACT.ckK({k:'bs'})}else if(e.key==='Enter'){e.preventDefault();ACT.ckK({k:'ok'})}});
function ckLz(){const L=$('ckL');if(!L||!L.querySelector('.ptm-lz'))return;requestAnimationFrame(()=>setTimeout(()=>{const L2=$('ckL');if(!L2||!L2.querySelector('.ptm-lz')||!CK)return;CK.lzN=1;L2.innerHTML=ckList();CK.lzN=0},0))}
function ckBind(f){ckTransferSize();trCheckoutLive();phPaint($('sheet'));ckLz();{const BQ=$('ckBQ');if(BQ){BQ.oninput=()=>{CK.sq=BQ.value;const L=$('posLr');if(L){L.innerHTML=ckPosRows();L._bankHTML='';phPaint(L)}};BQ.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const f=document.querySelector('#posLr .ptm-br');if(f)f.click()}}}}$('sheet').querySelectorAll('.ckphb').forEach(l=>{l.onclick=()=>{ckRead();GAL={k:'row',ck:1}}});const A0=$('ckA');if(A0&&A0.readOnly){A0.onfocus=()=>A0.blur()}const A=A0&&A0.readOnly?null:A0,Q=$('ckQ'),W=$('ckW'),Y=$('ckY');const PS=$('ckS');if(PS)PS.oninput=()=>{CK.sq=PS.value;const P=$('ckPl');if(P){P.innerHTML=ckPick();P._bankHTML=''}};
  if(A){selOnFocus(A);A.oninput=()=>{const v=num(A.value);A.value=v?v.toLocaleString('en-US'):''};A.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ACT.ckAdd()}}}
  // v137.7 خواسته صاحب اپ، لمس ثبت دستی در پنل سند هم مثل جزئیات واریزی عمل کند.
  if(Q&&$('ckL'))pxManualTouch($('ckL'));
  if(Q){const owner=CK;Q.oninput=()=>{if(CK!==owner)return;CK.q=Q.value;const list=$('ckL');docSearchPaint(Q,list,()=>{
    if(CK!==owner)return;
    list.innerHTML=ckList();list.firstElementChild?.classList.add('noan')
  })};const L=$('ckL');if(L)L.onpointerdown=e=>{if(e.target.closest('.stsr'))e.preventDefault()}}
  const GR=$('ckR'),GV=$('ckV'),nv=v=>v?Number(v).toLocaleString('en-US'):'',gx=who=>{const C=ckGxC(),el=$('ckX');if(GR&&who!=='r')GR.value=nv(C.pg);if(GV&&who!=='v')GV.value=nv(C.amount);if(el)el.innerHTML=ckGxRes()};
  if(W&&GV){W.oninput=()=>{ckRead();CK.gv='';gx('w')};Y.oninput=()=>{ckRead();CK.gv='';gx('y')};
    selOnFocus(GR);selOnFocus(GV);GR.oninput=()=>{const v=num(GR.value);GR.value=nv(v);CK.gr=v||'';CK.gv='';gx('r')};GV.oninput=()=>{const v=num(GV.value),w=parseFloat(decIn(W.value))||0;GV.value=nv(v);CK.gv=v||'';/* قیمت کل تایپ شد: نرخ هر گرم همان قیمت ÷ وزن می‌شود (در ردیف هم همین نرخ می‌ماند؛ خود مبلغ دقیق در amT) */if(v&&w>0)CK.gr=Math.round(v/w);gx('v')};
    [W,Y,GR].forEach((e,i,A)=>{e.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();(A[i+1]||GV).focus()}}});GV.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();GV.blur()}}}
  const P=$('ckP'),rg=()=>{ckRead();const el=$('ckX');if(el)el.innerHTML=ckRgX()};if(P){selOnFocus(P);P.oninput=()=>{const v=num(P.value);P.value=v?v.toLocaleString('en-US'):'';rg()}}if(A&&CK.m==='rg'){const o=A.oninput;A.oninput=()=>{o();rg()}}
  bfxBind();const NB=$('ckNB');if(NB)NB.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ACT.ckNBSave()}};const el=f&&$(f);if(el&&!el.readOnly)sheetFocus(el)}
const ckLeft=()=>Math.abs(ckRest());
ACT.ckM=d=>{ckRead();const m=d.m||'';
  if(m==='ghv'){
    const g=ckGold(),side=g||ckRest(),c=svCu();if(!side||!c||dkBk()||CK.next)return;
    const dir=side>0?'in':'out',current=docFormGuard();
    closeSheet();CK=null;
    setTimeout(()=>{
      if(!current()||svCu()!==c)return;
      sv.qa.d=dir;
      xrStart(xrNew(dir,'gold',{cat:'حواله',hv:1,ay:750,fl:'gold',fd:dir,w:g?String(Math.abs(g)):''}))
    },90);return
  }
  /* v126.9 امانت نزد مغازه */if(m==='amn'){CK.m='amn';ckRe();return}/* v102.0: کارهای طلا به بخش سند می‌روند (ckDocGo) */if(CKDOC[m]){ckDocGo(m,CK&&CK.tg);return}/* v61.80: واریز مانده به حساب مشتری از لیست واریزی (15q) */if(m==='wd'){wdOpen();return}/* v61.39: تخفیف از پنجره تسویه — روی مانده همین سند */if(m==='off'){svOffOpen(true);return}
  /* v85.3 (خواسته صاحب اپ: «پرداخت هر نوع مانده‌ای — سکه، دلار و بقیه»): gd = دریافت/پرداخت طلا (فرم تسویه طلا)؛
     x:<جنس> = ردیف تحویل/دریافت همان تعداد (مانده آن جنس صفر)؛ xp:<جنس> = پولی کردن (ردیف پولی در سند با نرخ، مرحله‌ای) */
  if(m==='gd'||m==='gdl'||m==='gp'||m==='gcv'){const mm=m==='gd'||m==='gdl'?'gdl':'gcv';if(mm==='gcv'&&!sv.rate){toast('اول مظنه یا نرخ گرم را بالای سند بزنید',true);return}const tg=CK&&CK.tg;CK={m:mm,tg,unit:CK?.unit,st:0,pre:1,cat:gkCat0(),wt:'',ay:'',pg:'',ds:''};ckRe();return}
  if(/^xp?:/.test(m)){const[kk,k]=m.split(':'),v=ckXv(k);if(!v)return;const q=String(Math.abs(v));
    /* v100.7 (صاحب اپ: «ارز را که می‌خواهم تحویل بدهم قسمت تحویل را نمی‌آورد؛ برای همه باید باشد»): کاشی و زدن مانده آن جنس در نوار پایین سند
       فرم خودش را باز می‌کند (همان دستگاه روشن): تعداد با صفحه‌کلید، پیش‌فرض کل مانده، بعد «تأیید» */
    if(kk==='x'){const tg=CK&&CK.tg;CK={m:'xq:'+k,tg,unit:CK?.unit,amount:Math.abs(v),q:'',pre:1};ckRe('ckA');return}
    const current=docFormGuard();closeSheet();setTimeout(()=>current()&&xrStart(xrNew(v>0?'sell':'buy',k,{pul:true,q,fl:'one',fd:v>0?'sell':'buy'})),80);return}
  if(m==='rg'&&!sv.rate){toast('اول مظنه یا نرخ گرم را بالای سند بزنید',true);return}
  // v138.4 خواسته صاحب اپ، هنگام بدهکاری مبلغ پیش‌فرض برابر ماندهٔ پرداخت به مشتری است.
  const tg=CK&&CK.tg;CK={m,tg,unit:CK?.unit,posOut:m==='pos'&&!d.next&&ckOut(),amount:m==='gx'||m==='bfix'?0:ckLeft(),q:'',pg:m==='rg'?sv.rate:'',pre:1,st:0};if(m==='gx'){CK.w='';CK.ay='';CK.gr='';CK.gv=''}if(m==='rg'){CK.amount='';CK.pg='';CK.rw=''}if(m==='pos'||m==='hav'){const L=ckBkL(),last=ls.get('m_bk_cu',''),s0=L.find(c=>String(c.id)===String(last));CK.srcId=(s0||(!last&&L[0])||{}).id;if(!L.length&&SY.boot&&TOKEN)setTimeout(()=>{if(CK?.m===m&&$('ckPl')&&!ckBkL().length)ACT.ckBankRetry()},0);if(CK.srcId==null){CK.srcId='';CK.pl=1}if(m==='hav'&&s0)CK.pk=1}
  if(d.next&&typeof d.next==='object'){
    CK.next=d.next;CK.amount=d.next.amount;
    if(m==='hav'){CK.pl=0;CK.pk=0;CK.pb=1;CK.srcId=''}
  }
  /* v100.8: فهرست اشخاص بدون پریدن کیبورد باز می‌شود (جستجو فقط با زدن خودش) */
  ckRe(m==='dep'||m==='cust'?'':m==='gx'?'ckW':m==='bfix'?'bfT':m?'ckA':'')};
ACT.ckCh=d=>{ckRead();CK.chId=d.id;ckRe()};
ACT.ckSrc=d=>{if(!CK||!['pos','hav'].includes(CK.m))return;
  const bank=ckBkL().find(c=>String(c.id)===String(d.id));
  if(!bank){ckRefreshBanks();return toast('حساب دیگر در دسترس نیست',true)}
  ckRead();CK.srcId=bank.id;CK.bankName=bank.name;CK.pk=1;CK.sq='';if(CK.pb)CK.kbT=Date.now()+550;const cs=$('ckCs');if(cs&&!CK.pl&&!CK.pb){/* v113.8: از فهرست روی دستگاه (CK.pb) انتخاب شد → فهرست بسته شود (قبلاً همین‌جا برمی‌گشت و فهرست باز می‌ماند) */cs.querySelectorAll('.ckc').forEach(b=>b.classList.toggle('on',b.dataset.id===String(d.id)));const pc=document.querySelector('#posD .ptm-card');if(pc){const z0=ckBkL().find(o=>String(o.id)===String(d.id));pc.querySelector('span').innerHTML=z0?(bkAvH(z0)||''):'';pc.classList.remove('in');void pc.offsetWidth;pc.classList.add('in')}const ph=$('posH');if(ph){ph.innerHTML=ckPosHead();const dv=ph.closest('.ptm'),z=ckBkL().find(o=>String(o.id)===String(d.id));if(dv&&z)dv.style.setProperty('--bk',bkClr(z));if(dv&&!RM()&&dv.animate)dv.animate([{transform:'translateY(4px)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.2,1.3,.4,1)'})}try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}return}CK.pl=0;if(CK.pb){CK.pb=0;CK.noan=1;ckRe('ckA');CK.noan=0;const pc=document.querySelector('#posD .ptm-card');if(pc){pc.classList.remove('in');void pc.offsetWidth;pc.classList.add('in')}try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}return}ckRe('ckA')};
ACT.ckSrcX=()=>{ckRead();CK.pl=1;ckRe('ckS')};
/* v118.4: کلید «دریافت / پرداخت» روی سرِ دستگاه نقدی. جهت برعکسِ مانده سند = مبلغ پیشنهادی پاک می‌شود (تا کل مانده بی‌دقت برعکس ثبت نشود)؛
   برگشت به جهت خود مانده = دوباره کل مانده پیشنهاد می‌شود */
ACT.ckCd=d=>{if(!CK||CK.m!=='cash')return;ckRead();const v=d.v==='o'?'o':'i';if(CK.cd===v||(!CK.cd&&(v==='o')===ckOut()))return;CK.cd=v;
  if(ckCashOut()!==ckOut()){if(CK.pre||+CK.amount===ckLeft())CK.amount=0}else if(CK.pre||!(+CK.amount>0))CK.amount=ckLeft();CK.pre=1;
  CK.noan=1;ckRe('ckA');CK.noan=0;try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}
  const D=$('posD');if(D&&!RM()&&D.animate)D.animate([{transform:'translateY(3px)'},{transform:'none'}],{duration:240,easing:'cubic-bezier(.2,1.3,.4,1)'})};
ACT.ckPick=d=>{ckRead();CK.okr=false;if(!d.k){CK.sel=null;ckRe('');return}CK.sel={k:d.k,id:d.id};CK.kbT=Date.now()+550;CK.pre=1;
  const av=ckSelCap();
  if(av<=0){CK.sel=null;ckRe('');return toast('مانده یا دسترسی حساب تغییر کرد. دوباره انتخاب کنید',true)}
  CK.amount=Math.min(ckLeft()||av,av);ckRe('ckA')};
ACT.ckAdd=()=>{ckRead();CKMSG=null;if(CK.m==='rg'){if(CK.amount===''||CK.amount==null)CK.amount=ckLeft();if(!(+CK.pg>0))CK.pg=sv.rate||'';if(+CK.rw>0&&+CK.pg>0)CK.amount=Math.round(+CK.rw*+CK.pg)}const m=CK.m,a0=+CK.amount||0,out=ckOut(),a=a0,n0=sv.pays.length;
  if((m==='pos'||m==='hav')&&(CK.pl||CK.pb||!CK.pk||!ckBkL().some(c=>String(c.id)===String(CK.srcId)&&(!CK.bankName||CK.bankName===c.name)))){
    ckRefreshBanks();return toast('حساب بانک را انتخاب کنید',true)
  }
  if((m==='dep'||m==='cust')&&CK.sel&&CK.sel.k!=='nm'){
    const cap=ckSelCap();
    if(!cap){CK.sel=null;ckRe('');return toast('این ردیف دیگر در دسترس نیست. دوباره انتخاب کنید',true)}
    if(!Number.isSafeInteger(a)||a<1||a>cap)return toast('مبلغ مجاز این ردیف حداکثر '+fmt(cap)+' تومان است',true)
  }
  if(m==='pos'&&(!Number.isSafeInteger(a)||a<=0))return toast('مبلغ کارتخوان را بررسی کنید',true);
  if(m==='pos'&&!!CK.posOut!==out)return toast('جهت مانده تغییر کرده است. تسویه را دوباره باز کنید',true);
  if(CK.next){const err=pyNextCheck(a);if(err)return toast(err,true)}
  /* v118.4: نقدی با جهتی که کاربر انتخاب کرده؛ سقف «بیشتر از مانده سند» فقط وقتی پرداخت در جهت خود مانده است */
  if(m==='cash'){const co=ckCashOut();if(!(a>0)){toast('مبلغ را وارد کنید',true);return}if(co&&out&&a>ckLeft()){toast('بیشتر از مانده سند است',true);return}if(bphCkGate())return;sv.pays.push({m:'cash',amount:co?-a:a});ckPhPut(n0);CK={m:''};ckBackToDoc();return}
  if(m==='gdl'||m==='gcv'){if(bphCkGate())return;const S=cWzSteps(),V=k=>cWzVal(S.find(z=>z.k===k)||{k});GTK={w:ckTg(),m:m==='gcv'?'cv':'dl',wt:V('wt'),ay:m==='gdl'?+V('ay')||750:750,pg:m==='gcv'?+V('pg')||0:'',cat:CK.cat||gkCat0(),ds:clean(CK.ds||''),pc:''};
    if(!gkAddCore()){GTK=null;return}const x=sv.xr[sv.xr.length-1];GTK=null;ckPhPut(n0,x);CK={m:''};ckBackToDoc();return}
  if(/^xq:/.test(m)){const k=m.slice(3),v=ckXv(k),A=XA[k]||{t:k,u:'عدد'};if(!(a>0)){toast('تعداد را بزنید',true);return}if(a>Math.abs(v)+1e-9){toast('بیشتر از مانده '+A.t+' است ('+qFmt(Math.abs(v))+')',true);return}if(bphCkGate())return;
    const x=xrNew(v>0?'in':'out',k);x.q=String(a);sv.xr.push(x);ckPhPut(n0,x);svKeep();svRe();const tg=CK.tg;CK={m:'',tg,unit:CK.unit};ckRe();toast((v>0?'دریافت ':'تحویل ')+A.t+' · '+qFmt(a)+' '+(A.u||'عدد')+' به سند اضافه شد');return}
  if(m==='rg'){if(!(a>0)){toast('مبلغ را وارد کنید',true);const A=$('ckA');if(A)A.focus();return}if(a>ckLeft()){toast('بیشتر از مانده است',true);return}if(!(+CK.pg>0)){toast('نرخ هر گرم را بزنید',true);return}if(bphCkGate())return;
    const x=xrNew(out?'sell':'buy','gold',{pul:true,ay:750,cat:''});x.am=Math.round(a);x.w=String(ckRgW());if(+CK.pg!==+sv.rate){x.pg=+CK.pg;x.pgM=true}sv.xr.push(x);ckPhPut(n0,x);CK={m:''};ckBackToDoc();return}
  // v138.4 خواسته صاحب اپ، پرداخت پایانهٔ طرف مقابل همان سند برداشت بانکی با روش مشخص و کنترل رسید است.
  if(out&&m!=='gx'){if(!(a>0)){toast('مبلغ را وارد کنید',true);return}if(a>ckLeft()){toast('بیشتر از مانده سند است',true);return}
    if(m==='cash')sv.pays.push({m:'cash',amount:-a});
    if(m==='hav'||CK.posOut){/* v80.7 رفع باگ: وقتی فهرست حساب‌ها باز بود و حسابی زده نشده بود، «پایان و ثبت» حواله را بی‌صدا روی اولین حساب می‌نشاند */if(!CK.pk||CK.srcId===''||CK.srcId==null||!ckBkL().some(z=>String(z.id)===String(CK.srcId))){toast('اول حساب ما را از فهرست انتخاب کنید',true);const S=$('ckS');if(S)S.focus();return}if(bphCkGate())return;sv.pays.push({m:'hav',amount:-a,...(CK.posOut?{why:POS_PAY}:{}),cuId:CK.srcId,cuName:cuName(ckBkL().find(z=>String(z.id)===String(CK.srcId))),bk:1,tn:CK.tn||''});ls.set('m_bk_cu',CK.srcId)}
    if(m==='dep'||m==='cust'){const s=CK.sel;if(s&&s.k==='nm'){if(bphCkGate())return;sv.pays.push({m:'nm',amount:-a,cuName:s.n})}else{const c=s&&CU().find(z=>String(z.id)===String(s.id));if(!c){toast('مشتری را انتخاب کنید',true);return}if(bphCkGate())return;sv.pays.push({m:'cust',amount:-a,cuId:c.id,cuName:cuName(c)});CKMSG={py:c.id,rc:sv.cuId,a}}}
    // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، تأیید حوالهٔ پرداخت هم پیش از بستن دستگاه به ردیف تازه منتقل شود.
    if(BPHDRY)return;ckPhPut(n0);ckOkrPut(n0);CK={m:''};ckBackToDoc();return}
  if(m==='gx'){if(CK.ay&&!ayValid(CK.ay)){toast(ayMsg,true);return}const w=parseFloat(CK.w)||0;if(!sv.rate&&!(+CK.gr>0)){toast('نرخ هر گرم را بزنید',true);const e=$('ckR');if(e)e.focus();return}if(!(w>0)){toast('وزن طلا را بزنید',true);const e=$('ckW');if(e)e.focus();return}const x=ckGxX();x.w=String(CK.w);if(!(xrCalc(x,sv.rate).amount>0)){toast('قیمت کل را بزنید',true);return}if(clean(CK.ds||''))x.ds=clean(CK.ds);if(bphCkGate())return;sv.xr.push(x);ckPhPut(n0,x);CK={m:''};ckBackToDoc();return}
  else{if(!(a>0)){toast('مبلغ را وارد کنید',true);const A=$('ckA');if(A)A.focus();return}
    if(m==='cash')sv.pays.push({m:'cash',amount:a});
    if(m==='pos'){if(CK.srcId===''||CK.srcId==null||!ckBkL().some(z=>String(z.id)===String(CK.srcId))){toast('حساب کارتخوان را انتخاب کنید',true);return}if(bphCkGate())return;sv.pays.push({m:'pos',amount:a,cuId:CK.srcId,cuName:cuName(ckBkL().find(z=>String(z.id)===String(CK.srcId))),bk:1});ls.set('m_bk_cu',CK.srcId)}
    if(m==='hav'){/* v80.7 رفع باگ: وقتی فهرست حساب‌ها باز بود و حسابی زده نشده بود، «پایان و ثبت» حواله را بی‌صدا روی اولین حساب می‌نشاند */if(!CK.pk||CK.srcId===''||CK.srcId==null||!ckBkL().some(z=>String(z.id)===String(CK.srcId))){toast('اول حساب ما را از فهرست انتخاب کنید',true);const S=$('ckS');if(S)S.focus();return}if(bphCkGate())return;sv.pays.push({m:'hav',amount:a,cuId:CK.srcId,cuName:cuName(ckBkL().find(z=>String(z.id)===String(CK.srcId))),bk:1,tn:CK.tn||''});ls.set('m_bk_cu',CK.srcId)}
    if(m==='dep'){const s=CK.sel;if(!s){toast('یکی از فهرست را انتخاب کنید',true);return}
      if(s.k==='nm'){if(bphCkGate())return;sv.pays.push({m:'nm',amount:a,cuName:s.n})}else if(s.k==='cu'){const c=CU().find(z=>String(z.id)===String(s.id));if(!c)return;const S=oweSplit(c,a);if(S.rest>0){toast('بیشتر از بدهی ما به «'+cuName(c)+'» است ('+fmt(a-S.rest)+')'+(cuDepPend(c)?'؛ بخشی از طلبش واریزی ارسال‌شده به بانک است':''),true);return}if(bphCkGate())return;S.R.forEach(p=>sv.pays.push(p));{const q=S.R.find(p=>p.m==='cust'),q2=S.R.find(p=>p.m==='dep');if(q)CKMSG={py:sv.cuId,rc:c.id,a:Math.abs(pAmt(q))};else if(q2)CKMSG={py:sv.cuId,e:q2.entId,a:Math.abs(pAmt(q2))}}if(S.R.length>1||S.R[0].m==='dep')toast('حواله '+(S.R.some(p=>p.m==='cust')?'اول از طلب آزاد، بقیه ':'')+'روی واریزی «'+cuName(c)+'» نشست تا دوباره از بانک پرداخت نشود')}
      else{const x=validated().find(z=>String(z.id)===String(s.id));if(!x)return;const av=depAvail(x)-ckUsedDep(x.id);if(a>av){toast('بیشتر از مانده واریزی «'+fullName(x)+'» است ('+fmt(av)+')',true);return}if(bphCkGate())return;sv.pays.push({m:'dep',amount:a,entId:x.id,entName:fullName(x)});CKMSG={py:sv.cuId,e:x.id,a}}}}
  if(BPHDRY)return;ckPhPut(n0);ckOkrPut(n0);if(CK.next)return pyNextSave();
  CK={m:''};ckBackToDoc()};
/* v61.32: بعد از افزودن هر دریافت/پرداخت در تسویه، پنجره بسته می‌شود و سند با ردیف تازه و مانده تازه دیده می‌شود */
function ckBackToDoc(){if(ckFin){ckFin=0;svKeep();ckCompleteDoc();return}svKeep();closeSheet();svAdd=-1;svRe();setTimeout(()=>{const r=document.querySelector('#svRows .d6r:last-child');if(r&&r.scrollIntoView)r.scrollIntoView({behavior:RM()?'auto':'smooth',block:'center'});if(r&&!RM()&&r.animate)r.animate([{background:'color-mix(in srgb,var(--blu) 14%,transparent)'},{background:'transparent'}],{duration:900,easing:'ease-out'})},120);
  const r=ckRest(),mt=r?('ردیف به سند اضافه شد · مانده '+fmt(Math.abs(r))):(ckAcct()?'حساب تسویه شد ✓':'سند تسویه شد ✓'),M=CKMSG;CKMSG=null;
  /* v116.9: حواله مشتری به مشتری → همان‌جا «پیام به پرداخت‌کننده» (شبا و مبلغ حساب گیرنده) */
  const Y=M&&custs.find(z=>String(z.id)===String(M.py));if(Y)toast(mt,false,'پیام به «'+cuName(Y).replace(/\s*\(.*?\)\s*/g,' ').trim()+'»',()=>M.e!=null?ACT.dpMsg({e:M.e,a:M.a,cu:M.py,no:sv&&sv.edit?sv.edit.no:''}):ACT.cwMsg({py:M.py,rc:M.rc,a:M.a,no:sv&&sv.edit?sv.edit.no:''}));else toast(mt)}
let CKMSG=null;
ACT.ckDel=d=>{
  const L=docRows(d.k),i=+d.i;
  if(!['xr','py'].includes(d.k)||!Number.isInteger(i)||d.i===''||d.i==null||!L?.[i])return;
  if(d.k==='py'&&L[i].m==='wd'){ACT.svWdRow();return}
  L.splice(i,1);svKeep();svRe();ckRe()
};
/* «پایان» = ثبت و خروج از سند (همان ثبت خودکار خروج) */
/* v80.4 رفع باگ: اگر فرم یک روش (حواله، نقد، کارتخوان…) باز و مبلغ پر بود و «پایان و ثبت» زده می‌شد، آن ردیف بی‌صدا دور ریخته
   می‌شد. حالا اول همان ردیف (با همان بررسی‌ها) اضافه می‌شود و بعد سند ثبت؛ اگر چیزی کم باشد پیام می‌دهد و پنجره می‌ماند */
// v134.8 خواسته صاحب اپ، پایان تسویه به خروج واقعی از لایهٔ مرورگر وابسته است.
// v134.9 خواسته صاحب اپ، حذف قطعی پیش‌نویس از خود پنجرهٔ تاریخ تحویل با تأیید جدا
// v138.0 خواسته صاحب اپ، یک آیکون با عنوان دسترس‌پذیر متناسب با سند
function docDiscardIcon(pickup=false){
  const label=sv.edit?'لغو ویرایش این سند':'دور انداختن پیش‌نویس';
  return `<button type="button" class="ckDiscard docTrash" data-act="ckDiscard"${pickup?' data-pickup="1"':''} aria-label="${label}" title="${label}">${ic('trash')}</button>`
}
ACT.ckDiscard=d=>{
  const doc=sv;if(!doc||ckClosing||rowPhotoBusy)return;
  const tg=ckTg(),fromDate=d?.pickup?pickupDraft:null;
  if(d?.pickup&&fromDate?.draft!==doc)return;
  sheet(`<div class="ckw"><div class="sh-h"><b>${doc.edit?'تغییرات ذخیره‌نشده کنار گذاشته شود؟':'این پیش‌نویس دور انداخته شود؟'}</b></div>
    <p>سندهای قبلی، ماندهٔ حساب و موعد ثبت‌شده حفظ می‌شوند.</p>
    <div class="row pickBtns"><button class="btn sec" data-act="ckDiscardBack">${ic('x')}انصراف</button><button class="btn red" data-act="ckDiscardOk">${doc.edit?ic('undo')+'لغو ویرایش':ic('trash')+'حذف پیش‌نویس'}</button></div></div>`);
  $('sheet').discard={doc,tg,unit:CK?.unit,fromDate}
};
ACT.ckDiscardBack=()=>{
  const f=$('sheet').discard;if(!f||f.doc!==sv)return;
  delete $('sheet').discard;
  if(f.fromDate&&pickupDraft===f.fromDate)pickupForm();else ckOpen(f.tg,f.unit)
};
ACT.ckDiscardOk=()=>{
  const f=$('sheet').discard;
  if(!f||f.doc!==sv||!sv||!$('sheet').querySelector('[data-act="ckDiscardOk"]'))return;
  if(f.fromDate===pickupDraft)pickupDraft=null;
  delete $('sheet').discard;
  ckCompleteDoc(true)
};
let ckClosing=null;
function ckCompleteDoc(discard=false){
  const doc=sv;
  if(!doc||ckClosing)return;
  ckClosing=doc;
  closeSheet();
  const finish=()=>{
    clearTimeout(timer);window.removeEventListener('popstate',finish);
    ckClosing=null;
    if(cur!=='sell'||sv!==doc)return;
    if(!discard)return svFinish();
    // v134.9 خواسته صاحب اپ، بستن بدون اجرای ثبت خودکار
    svDiscardLocal(doc);back()
  };
  const timer=setTimeout(finish,window.__ckPopIgn?1200:0);
  if(window.__ckPopIgn)window.addEventListener('popstate',finish)
}
let ckFin=0;
ACT.ckSave=()=>{if(!sv||ckClosing)return;if(rowPhotoBusy===sv)return toast('صبر کنید عکس ذخیره شود');if(svConflict(svCu()))return toast(svConflict(svCu()),true);ckRead();if(sv?.cashPlan&&cashError(svCu()))return toast(cashError(svCu()),true);if(sv?.pickPlan&&pickupError(svCu()))return toast(pickupError(svCu()),true);if(CK&&CK.m==='bfix'){bfxRead();if(CK.bt!==''&&CK.bt!=null){ckFin=1;try{bfxApply()}finally{ckFin=0}return}}if(CK&&CK.m&&(+CK.amount>0||+CK.w>0)){ckFin=1;try{ACT.ckAdd()}finally{ckFin=0}return}ckCompleteDoc()};
/* ثبت تسویه‌های «حواله به فروشنده واریزی» روی همان واریزی‌ها (بعد از ساخته شدن سند) */
/* v61.75 (خواسته صاحب اپ): حواله دوطرفه — تسویه روی واریزی به حساب همین مشتری پیوند دارد (cuId، مثل ثبت دستی با انتخاب مشتری؛
   اثرش فقط در سند است، byInv)، عکس‌های ردیف سند همان عکس‌های تسویه‌اند، و با ویرایش سند وضعیت/عکس/پیگیری تسویه قبلی می‌ماند (old) */
/* v90.9: stlSync هر واریزی یک بار، بعد از همه ردیف‌ها (also = واریزی‌هایی که نسخه قبلی سند تسویه‌شان را برداشته — invDepOff با lazy) تا در ویرایش سند
   «مانده» بی‌جهت ساخته و برداشته نشود */
function ckDepApply(c,t,now,old,also){let n=0;const T=new Set(also||[]);for(const p of t.pays||[]){if(p.m!=='dep')continue;const e=entries.find(z=>String(z.id)===String(p.entId));if(!e)continue;
  // v132.2 خواسته صاحب اپ، سابقهٔ مبلغ و عکس‌ها متعلق به همان تسویه‌اند، حتی با جابه‌جایی ردیف‌ها
  const prior=old?.[String(p.entId)]||[];
  const idx=prior.findIndex(z=>p.stlId!=null?String(z.id)===String(p.stlId)
    :!t.pays.some(a=>String(a.stlId)===String(z.id)));
  const o=idx<0?null:prior.splice(idx,1)[0];
  const K=[...new Set([...xrPh(p),...(o?stImgs(o):[])])];if(K.length){p.imgs=K;p.img=K[0]}
  /* v121.1: ردیفی که در سند تأیید شده (p.okAt) تسویه تازه‌اش «تأیید شده» است؛ تسویه موجود وضع خودش را نگه می‌دارد (لغو تأیید در صفحه واریزی برنمی‌گردد) */
  // v137.9 خواسته صاحب اپ، با تغییر مبلغ، تأیید قدیمی روی مبلغ تازه ننشیند.
  const sameAmount=o&&+o.amount===pAmt(p),approved=p.confirmDraft&&p.okAt||!o&&p.okAt;
  const status=approved?'ok':sameAmount?o.st:'wait';
  const stamp=approved?p:sameAmount&&status!=='wait'?o:null;
  delete p.confirmDraft;trStamp(p,stamp?.okAt,stamp?.okBy);
  const z={id:o?o.id:nid++,st:status,name:cuName(c),phone:c.phone||'',inv:String(t.no),amount:pAmt(p),tn:(o&&o.tn)||p.tn||'',note:'سند فروش '+toFa(t.no),cuId:c.id,byInv:{cu:c.id,tx:t.id},date:t.date,at:now,by:who(),...(K.length?{imgs:K,img:K[0]}:{}),...(p.okAt?{okAt:p.okAt,okBy:p.okBy}:{})};
  // v132.7 مبلغ اولین تخصیص در ویرایش‌های بعدی و جابه‌جایی ردیف حفظ می‌شود.
  if(o&&!p.allocFrom&&(o.allocBase||+o.amount!==+z.amount))p.allocBase=z.allocBase=+(o.allocBase||o.amount);
  if(o&&+o.amount!==+z.amount){z.edAt=now;z.edBy=who()}
  else if(o?.edAt){z.edAt=o.edAt;z.edBy=o.edBy}
  e.settles=(e.settles||[]).concat([z]);e.updatedAt=now;e.updatedBy=who();p.stlId=z.id;T.add(e);n++}T.forEach(e=>stlSync(e));if(n||T.size)saveE();return n}
/* حذف سند → تسویه‌های ساخته‌شده روی واریزی‌ها هم برداشته می‌شوند؛ تابع برگشتی برای «بازگردانی» */
/* تسویه‌های فعلی واریزی‌ها برای همین سند (پیش از ویرایش) */
function depKeep(t){const M={};(t.pays||[]).forEach(p=>{if(p.m!=='dep')return;const e=entries.find(z=>String(z.id)===String(p.entId));const z=e&&(e.settles||[]).find(s=>s.id===p.stlId);if(z)(M[String(p.entId)]=M[String(p.entId)]||[]).push({...z})});return M}
function invDepOff(t,lazy){const R=[];if(t.type!=='inv')return ()=>{};(t.pays||[]).forEach(p=>{if(p.m!=='dep')return;const e=entries.find(z=>String(z.id)===String(p.entId));if(!e)return;const i=(e.settles||[]).findIndex(z=>z.id===p.stlId);if(i<0)return;const z=e.settles[i];e.settles=e.settles.filter((_,k)=>k!==i);R.push([e,z])});
  if(lazy)return [...new Set(R.map(x=>x[0]))];/* ویرایش سند: stlSync را ckDepApply بعد از نشستن تسویه‌های تازه می‌زند */
  new Set(R.map(x=>x[0])).forEach(e=>stlSync(e));if(R.length)saveE();return ()=>{R.forEach(([e,z])=>{e.settles=(e.settles||[]).concat([z])});new Set(R.map(x=>x[0])).forEach(e=>stlSync(e));if(R.length)saveE()}}

/* ============ v61.59 (خواسته صاحب اپ): تسویه طلا — زدن روی مانده طلا (قبلی / سند / نهایی) ============
   مانده طلا (گرم ۷۵۰) با همان رنگ‌ها؛ دو راه: «دریافت/پرداخت طلا» (ردیف دریافت/پرداخت آبشده، وزن و عیار) و
   «تبدیل به مبلغ» (ردیف پولی: فروش پولی اگر طلبکاریم، خرید پولی اگر بدهکاریم — طلا صفر و مبلغ به مانده تومانی می‌رود).
   ساختار داده همان sv.xr است؛ بعد از افزودن پنجره بسته می‌شود و ردیف تازه در سند دیده می‌شود */
let GTK=null;
const gkRest=()=>{const g=svBalL().find(z=>z[0]==='g')||['g',0,0,0],ix=GTK.w==='p'?1:GTK.w==='f'?3:2;return Math.round(-(g[ix]||0)*1000)/1000};
/* v101.5 (صاحب اپ: «تحویل طلا از قسمت خود طلا درست نشده»): زدن طلای نوار پایین سند و کاشی طلای حساب مشتری هم همان دستگاه مرحله‌ای تسویه (gdl) را باز می‌کند؛
   برگشت از آن = نمای کلی تسویه با «پولی کردن طلا». پنجره قدیمی gkHTML دیگر باز نمی‌شود (کدش برای gkAddCore مانده) */
function gkOpen(w){if(cur==='sell'&&sv){ckDocGo('gdl',svCu()?(w||'f'):'d');return}ckOpen(svCu()?(w||'f'):'d');ACT.ckM({m:'gdl'})}
/* v102.0 (صاحب اپ، با عکس تسویه حساب: «تعویض طلا، تبدیل طلا، پرداخت طلا، دریافت طلا — هر کدام برود به بخش همان کار در سند و آن‌جا مشخصات بگیرد»):
   کاشی‌های طلای تسویه دیگر دستگاه مرحله‌ای (ckWiz) را باز نمی‌کنند؛ پنجره تسویه بسته می‌شود و در خود سند همان کار باز می‌شود:
   تعویض طلا → فهرست «تعویض» (متفرقه، آبشده، سکه، کالا…)؛ پرداخت/دریافت طلا → فهرست «پرداخت»/«دریافت» (جهت از مانده طلا)؛
   تبدیل به طلا و پولی کردن طلا → ردیف «پولی» فروش/خرید با مرحله‌های خودش (جهت همان قبلی، وزن پیش‌فرض = مانده طلا) */
// v140.2 خواسته صاحب اپ، فقط فرم تبدیل به قلک در تسویه، بدون افزودن فیلد به سند.
const ckJarEditors=new WeakSet();
// v140.2 خواسته صاحب اپ، ماندهٔ نهایی طلا مستقل از انتخاب قبلی، سند یا نهایی در بخش تومان.
function ckJarGold(g=svBalL().find(z=>z[0]==='g')){
  return g?.[3]||0
}
// v140.2 خواسته صاحب اپ، تنها بخش تسویه‌نشدهٔ ماندهٔ انتخاب‌شده قابل تبدیل است.
function ckJarCashWeight(gw,g){
  if(!gw)return 0;
  const final=ckJarGold(g);
  return gw*final<0?Math.min(Math.abs(gw),Math.abs(final)):0
}
function ckJarWeightError(x,C){
  const old=x.i==null?null:sv.xr[x.i];
  const balance=Math.round((ckJarGold()-(old?xrCalc(old,sv.rate).e:0))*1000)/1000;
  const available=x._jarSell?-balance:balance;
  if(!(available>0))return x._jarSell?'بدهی طلای مشتری تسویه شده است':'برای خرید قلک، مشتری باید ماندهٔ طلا داشته باشد';
  if(!(C.q>0)||C.q>available)return 'وزن '+(x._jarSell?'فروش':'خرید')+' قلک باید مثبت و حداکثر '+wFmt(available)+' گرم باشد';
  return ''
}
const CKDOC={gx:1,rg:1,qlk:1,gd:1,gdl:1,gp:1,qgp:1,gcv:1};
function ckDocGo(m,tg){if(!sv)return;const g=svBalL().find(z=>z[0]==='g')||['g',0,0,0],gr=Math.round(-(g[{p:1,d:2,f:3}[tg]||3]||0)*1000)/1000;
  /* v102.4 (صاحب اپ: «قسمت‌هایی که به سند ارجاع داده می‌شود، آن‌چه هست به‌صورت پیش‌فرض اول نشان داده شود و بعد ادیت شود»):
     ردیف سند از اول با مقدارهای پیش‌فرض باز می‌شود — نوع، وزن = مانده طلا، عیار، مبلغ = مانده تومان — و فقط ویرایش می‌شود (برگشت ردیف = فهرست همان کار) */
  // v140.2 خواسته صاحب اپ، پولی کردن قلک از وزن حتی با ماندهٔ تومان صفر.
  const jarCash=m==='qgp',jar=m==='qlk'||jarCash,convert=m==='rg'||m==='qlk';
  if(m==='qlk'&&(!CK||!ckLeft()))return;
  const jarG=jarCash&&CK?ckGold():0,jarWeight=jarCash?ckJarCashWeight(jarG,g):0;
  if(jarCash&&!jarWeight)return toast('ماندهٔ طلا برای پولی کردن قلک وجود ندارد',true);
  const jarBuy=jar&&(jarCash?jarG<0:!ckOut());
  if(jarBuy&&!(ckJarGold(g)>0))return toast('مشتری برای خرید قلک ماندهٔ طلا ندارد',true);
  const need=m==='gx'||convert||jarCash||m==='gp'||m==='gcv';if(need&&!sv.rate){toast('اول مظنه یا نرخ گرم را بالای سند بزنید',true);return}
  let f;
  /* v119.7 (صاحب اپ، عکس «تعویض › متفرقه»: «تعویض سکه پارسیان هم می‌خواهم؛ نوع کالا را در تعویض انتخاب کنم»): تعویض طلا فهرست «تعویض» سند را باز می‌کند (متفرقه، آبشده، سکه پارسیان، کالاها…) نه ردیف مستقیم متفرقه */
  if(m==='gx')f=()=>{ACT.dkD({d:'swap'});dkShow()};
  else if(m==='gd'||m==='gdl'){/* v106.2 (صاحب اپ: «باید برود به پرداخت و بعد انتخاب شود، مثل سند زدن»): فهرست «پرداخت/دریافت» سند از بخش طلا باز می‌شود؛ آبشده، متفرقه یا کالا را خودش انتخاب می‌کند و وزن = مانده طلا پیش‌فرض می‌شود */
    const D=gr>0?'in':'out',w=Math.abs(gr);f=()=>{ACT.dkD({d:D});sv.qa.gw=w>0?{d:D,w}:null;dkShow();setTimeout(()=>{const h=document.querySelector('.dkbox.open .dksh.kg'),L=h&&(h.closest('.dkl')||h.parentElement);if(h&&L&&L.scrollHeight>L.clientHeight)L.scrollTop+=h.getBoundingClientRect().top-L.getBoundingClientRect().top},60)}}
  else{const D=convert?(CK&&ckOut()?'sell':'buy'):((jarCash?jarG:gr)>0?'sell':'buy'),
      w=convert?'':String(jarCash?jarWeight:Math.abs(gr)||''),am=convert?Math.round(ckLeft()):0;
    f=()=>{sv.qa.d=D;sv.qa.s='';sv.qa.q='';const x=xrNew(D,'gold',{pul:true,ay:750,fl:'gold',fd:D,cat:jar?'قلک':'',...(jar?{pp:D==='sell'?PROFIT_AB:''}:{})});if(w&&+w>0)x.w=w;if(am>0)x.am=am;if(jar)ckJarEditors.add(x);
      if(jarCash){
        if(jarBuy)x._jarBuy=1;else x._jarSell=1;
        const err=ckJarWeightError(x,xrCalc(x,sv.rate));if(err)return toast(err,true)
      }else if(jarBuy){
        // v140.2 خواسته صاحب اپ، اگر طلا کمتر بود فقط مبلغ متناظر با طلای قابل خرید پیشنهاد شود.
        const available=ckJarGold(),calc=xrCalc(x,sv.rate);
        if(!(available>0))return toast('مشتری برای خرید قلک ماندهٔ طلا ندارد',true);
        if(calc.q>available){
          x.am=Math.min(am,Math.round(available*calc.pg));
          toast('فقط '+wFmt(available)+' گرم طلا در حساب مشتری است. باقی طلب به تومان می‌ماند')
        }
        x._jarBuy=1
      }
      xrStart(x)}}
  const open=$('sheet')&&CK;if(open)closeSheet();CK=null;const current=docFormGuard();setTimeout(()=>{if(current())f()},open?90:0)}
function gkRe(){if(!GTK||!$('sheet').querySelector('.gkw'))return;$('sheet').innerHTML=gkHTML();gkBind()}
function gkHTML(){const c=svCu(),r=gkRest(),L=svBalL(),g=L.find(z=>z[0]==='g')||['g',0,0,0],TL={p:'مانده طلای قبلی',d:'طلای این سند',f:'مانده طلای نهایی'}[GTK.w];
  const mini=c?`<div class="ckbl">${[['p','قبلی',1],['d','سند',2],['f','نهایی',3]].map(([w,l,ix])=>`<button type="button" class="ckbc${GTK.w===w?' on':''}" data-act="gkTg" data-w="${w}"><small>${l}</small><span class="${ftCls(g[ix])}"><b>${g[ix]?balV('g',g[ix]):'۰'}</b><i>گرم</i></span></button>`).join('')}</div>`:'';
  const O=r>0?[['dl','دریافت طلا','dIn'],['cv','تبدیل به مبلغ','swap']]:[['dl','پرداخت طلا','dOut'],['cv','تبدیل به مبلغ','swap']];
  return `<div class="ckw gkw"><div class="sh-h"><div><b>تسویه طلا</b><small class="shsub">${esc(c?cuName(c):'')}${r<0?' · طلا را به مشتری می‌دهیم':''}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  ${mini}<div class="ckh ${r>0?'d':r<0?'c':'z'}"><small>${r?TL+' · '+(r>0?'طلبکاریم':'بدهکاریم'):TL+' تسویه است ✓'}</small><b>${wFmt(Math.abs(r))}<i>گرم ۷۵۰</i></b>${sv.rate&&r?`<em>به نرخ امروز حدود ${fmt(Math.round(Math.abs(r)*sv.rate))} تومان</em>`:''}</div>
  ${GTK.m?gkForm(r):!r?'':`<div class="ckt gkt">${O.map(([k,t,i])=>{const A=ckAni(k,i==='dOut');return `<button class="ckti q-${k}${A?' an':''}" data-act="gkM" data-m="${k}"><i>${A||ic(i)}</i><span>${t}</span></button>`}).join('')}</div>`}</div>`}
/* v92.2 (خواسته صاحب اپ: «مستقیم آبشده می‌زند ولی ممکن است متفرقه گرفته باشیم»): نوع طلای دریافت/پرداخت — آبشده، متفرقه و کالاهای مغازه؛ آخرین انتخاب به یاد می‌ماند */
function gkCats(){const F=['آبشده','متفرقه'],G=goodsList().filter(k=>!F.includes(k)&&k!=='سکه'&&k!=='سکه پارسیان'&&!['سکه','ارز'].includes(gCat(k))).sort((x,y)=>(svUsed[y]||0)-(svUsed[x]||0));return [...F,...G]}
const gkCat0=()=>{const k=ls.get('m_gk_cat','آبشده');return gkCats().includes(k)?k:'آبشده'};
function gkCatH(){const L=gkCats(),c=GTK.cat||'آبشده';return `<div class="gkty"><small>نوع طلا</small><div class="gktys">${L.map(k=>`<button type="button" class="gktc${k===c?' on':''}" data-act="gkCat" data-k="${esc(k)}">${ic('check')}<span>${esc(k)}</span></button>`).join('')}</div></div>`}
function gkForm(r){const cv=GTK.m==='cv',ay=+GTK.ay||750,w=parseFloat(GTK.wt)||0,e=Math.round(w*ay/750*1000)/1000;
  const body=cv?`<div class="ckg"><label class="ckf"><small>وزن (گرم ۷۵۰)</small><input id="gkW" class="ltr" inputmode="decimal" value="${esc(GTK.wt||'')}" autocomplete="off"></label><label class="ckf"><small>هر گرم ۱۸ (تومان)</small><input id="gkP" class="ltr" inputmode="numeric" value="${GTK.pg?Number(GTK.pg).toLocaleString('en-US'):''}" autocomplete="off"></label></div>
    <div class="ckx" id="gkX">${w&&+GTK.pg?'مبلغ: <b>'+fmt(Math.round(w*GTK.pg))+'</b> تومان '+(r>0?'طلبکار می‌شویم':'بدهکار می‌شویم'):'وزن و نرخ را بزنید'}</div>`
   :`${gkCatH()}${gkPcH()}<div class="ckg"><label class="ckf"><small>وزن (گرم)</small><input id="gkW" class="ltr" inputmode="decimal" value="${esc(GTK.wt||'')}" autocomplete="off"></label><label class="ckf"><small>عیار</small><input id="gkY" class="ltr" inputmode="numeric" value="${esc(String(ay))}" autocomplete="off"></label></div><label class="ckf ckds"><small>شرح کالا <i>اختیاری</i></small><input id="gkD" value="${esc(GTK.ds||'')}" placeholder="مثلاً دستبند کارتیر" autocomplete="off" enterkeyhint="done"></label>
    <div class="ckx" id="gkX">${w?'معادل ۷۵۰: <b>'+wFmt(e)+'</b> گرم':'وزن را بزنید'}</div>`;
  const T=cv?['تبدیل به مبلغ','swap']:r>0?['دریافت طلا','dIn']:['پرداخت طلا','dOut'];
  return `<div class="ckfm"><div class="ckfh"><b>${ic(T[1])} ${T[0]}</b><span class="ckfa"><button class="lnk" data-act="gkM" data-m="">انصراف</button><button type="button" class="ckok" data-act="gkAdd">${ic('check')} افزودن</button></span></div>${body}</div>`}
function gkRead(){const g=id=>{const e=$(id);return e?e.value:undefined};if($('gkW'))GTK.wt=decIn(g('gkW'));if($('gkY'))GTK.ay=+decIn(g('gkY'))||'';if($('gkP'))GTK.pg=num(g('gkP'));if($('gkD'))GTK.ds=clean(g('gkD'))}
function gkBind(){const W=$('gkW'),Y=$('gkY'),P=$('gkP'),up=()=>{gkRead();const el=$('gkX');if(!el)return;const r=gkRest(),w=parseFloat(GTK.wt)||0;
    if(GTK.m==='cv')el.innerHTML=w&&+GTK.pg?'مبلغ: <b>'+fmt(Math.round(w*GTK.pg))+'</b> تومان '+(r>0?'طلبکار می‌شویم':'بدهکار می‌شویم'):'وزن و نرخ را بزنید';
    else el.innerHTML=w?'معادل ۷۵۰: <b>'+wFmt(Math.round(w*(+GTK.ay||750)/750*1000)/1000)+'</b> گرم':'وزن را بزنید'};
  if(W){selOnFocus(W);W.oninput=()=>{W.value=decIn(W.value);up()}}if(Y)Y.oninput=()=>{Y.value=decIn(Y.value);up()};
  if(P){selOnFocus(P);P.oninput=()=>{const v=num(P.value);P.value=v?v.toLocaleString('en-US'):'';up()}}
  if(W)sheetFocus(W)}
ACT.gkTg=d=>{gkRead();GTK={w:d.w,m:''};gkRe()};
ACT.gkM=d=>{gkRead();const m=d.m||'';if(m==='cv'&&!sv.rate){toast('اول مظنه یا نرخ گرم را بالای سند بزنید',true);return}GTK={w:GTK.w,m,wt:String(Math.abs(gkRest())||''),ay:750,pg:sv.rate||'',cat:gkCat0()};if(m==='dl')GTK.ay=gkAy0(GTK.cat);gkRe()};
/* عیار پیش‌فرض نوع طلا در تسویه: تحویل متفرقه ۷۴۰، بقیه ۷۵۰؛ اگر کاربر عیار را دست نزده باشد با عوض کردن نوع عوض می‌شود */
const gkAy0=cat=>xrAy(gkRest()>0?'in':'out',false,cat);
ACT.gkCat=d=>{if(!GTK)return;gkRead();if(+GTK.ay===gkAy0(GTK.cat)){GTK.ay=gkAy0(d.k);const Y=$('gkY');if(Y){Y.value=GTK.ay;if(Y.oninput)Y.oninput()}}GTK.cat=d.k;document.querySelectorAll('#sheet .gktc:not(.abpb)').forEach(b=>b.classList.toggle('on',b.dataset.k===d.k));/* v96.1: برچسب‌های «آبشده‌های موجود» فقط برای نوع آبشده */if(GTK.pc||$('gkPcs')||gkPcH()){if(d.k!=='آبشده')GTK.pc='';gkRe()}};
function gkAddCore(){const r=gkRest(),w=parseFloat(GTK.wt)||0;if(!(w>0)){toast('وزن را بزنید',true);const W=$('gkW');if(W)W.focus();return false}
  if(GTK.m==='cv'){if(!(+GTK.pg>0)){toast('نرخ هر گرم را بزنید',true);return false}const x=xrNew(r>0?'sell':'buy','gold',{pul:true,ay:750,cat:''});x.w=String(GTK.wt);if(+GTK.pg!==+sv.rate){x.pg=+GTK.pg;x.pgM=true}sv.xr.push(x)}
  else{const ay=+GTK.ay||750;if(!ayValid(ay)){toast(ayMsg,true);return false}const cat=GTK.cat;
    // v135.1 خواسته صاحب اپ، اگر نوع انتخابی دیگر در فهرست نیست اجازهٔ تغییر خودکار به آبشده نداریم.
    if(!cat||!gkCats().includes(cat)){toast('نوع طلا تغییر کرده است. دوباره انتخاب کنید',true);return false}
    const x=xrNew(r>0?'in':'out','gold',{cat,ay});x.w=String(GTK.wt);if(clean(GTK.ds||''))x.ds=clean(GTK.ds);/* v96.1: تکه آبشده (15zz) */if(abIn(x))x.pid='P'+(nid++);if(abOutX(x)&&GTK.pc){/* v128.9 خواسته صاحب اپ: خروج با تکه نامعتبر بی‌صدا بدون تکه نشود */const p=abList({}).find(z=>z.key===GTK.pc);if(!p){toast('این تکه دیگر موجود نیست؛ دوباره انتخاب کنید',true);GTK.pc='';gkRe();return false}if(w>p.av+0.0004){toast('وزن از موجودی این آبشده بیشتر است · موجود '+wFmt(p.av)+' گرم',true);return false}x.pc=p.key;if(p.lab)x.lab=p.lab;if(p.ang)x.ang=p.ang}sv.xr.push(x);ls.set('m_gk_cat',cat)}return true}
ACT.gkAdd=()=>{gkRead();if(!gkAddCore())return;
  GTK=null;svKeep();closeSheet();svAdd=-1;svRe();setTimeout(()=>{const R=document.querySelectorAll('#svRows .d6r'),el=R[R.length-1];if(el&&el.scrollIntoView)el.scrollIntoView({behavior:RM()?'auto':'smooth',block:'center'})},120);
  const g=(svBalL().find(z=>z[0]==='g')||[])[3]||0;toast(g?'ردیف به سند اضافه شد · مانده طلا '+wFmt(Math.abs(g))+' گرم':'طلا تسویه شد ✓')};

/* v113.8 (صاحب اپ: «سرچ می‌کنم و روی کارتخوان یا حساب خاصی می‌زنم، انتخاب نمی‌کند که بیاید بیرون برای مبلغ»):
   وقتی جستجوی فهرست روی دستگاه فوکوس دارد، سربرگ و کاغذ دستگاه پنهان‌اند؛ با زدن ردیف، فیلد فوکوس را از دست می‌داد، آن‌ها برمی‌گشتند و
   ردیف‌ها زیر انگشت جابه‌جا می‌شدند (ردیف دیگری انتخاب می‌شد یا هیچ). پس زدن روی ردیف فوکوس را نمی‌گیرد؛ انتخاب، فهرست و کیبورد را می‌بندد */
document.addEventListener('pointerdown',e=>{const r=e.target&&e.target.closest&&e.target.closest('.ptm-bl .ptm-br, .ptm-bl .ckgg button, .ptm-bl .ptm-ibt, .ptm-bl .ptm-ibd button');if(!r)return;
  const a=document.activeElement;if(a&&a.matches&&a.matches('.ptm-sq input'))e.preventDefault()},true);
