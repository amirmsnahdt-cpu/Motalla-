/* ============ v120.5 ماشین‌حساب سکه پارسیان ============
   صاحب اپ: «برای سکه پارسیان قسمتی شبیه ماشین‌حساب که بتوانم جمع‌ها را بزنم و وزن مستقیم همراه با تعداد پارسیان در سیستم وارد شود؛ اختیاری، هر وقت خواستم».
   در پله‌های «تعداد» و «وزن کل» ردیف پارسیان (فروش = ردیف کالا با pz، خرید/تعویض = ردیف طلا با pz) یک دکمه «ماشین‌حساب پارسیان» است (pzcBtnH).
   پنجره: صفحه‌کلید خود برنامه (مثل دستگاه تسویه؛ لمس = همان لحظه، data-pz)، وزن هر سکه + «+»؛ چند سکه هم‌وزن = «تعداد × وزن» (عدد ممیزدار = وزن،
   عدد بی‌ممیز = تعداد؛ هر دو بی‌ممیز = اولی تعداد)؛ «تکرار» = همان سکه قبلی دوباره. ردیف‌ها روی خود ردیف سند می‌مانند (o.pzT، با پیش‌نویس سند)
   و «ثبت در ردیف» تعداد و وزن کل را با همان تنظیم‌کننده‌های پله‌ها می‌نشاند (مبلغ دستی پاک می‌شود مثل وزن دستی) و پنل به پله بعد از وزن می‌رود. */
Object.assign(IC,{calc:'<rect x="5" y="3" width="14" height="18" rx="2.6"/><path d="M8.5 7.2h7M8.6 11h.01M12 11h.01M15.4 11h.01M8.6 14.5h.01M12 14.5h.01M8.6 18h.01M12 18h.01M15.4 14.5v3.6"/>'});
let PZ=null;
/* v127.0 (صاحب اپ: «ماشین‌حساب برای قسمت وزن که بتوانم جمع بزنم، کارهایی که اتیکت دارد روی گوشی»): همین ماشین‌حساب در پله وزن هر ردیف طلا
   (کالای فروش، آبشده، خرید/فروش و دریافت/پرداخت طلا) — «قطعه» به جای «سکه»؛ «ثبت در ردیف» فقط وزن را می‌گذارد (و تعداد، اگر کالا تعدادی است) */
const pzcO=()=>{if(typeof sv==='undefined'||!sv||!sv.qa)return null;const K=stKind(),o=K==='py'&&adjPair(sv.qa.p)?sv.qa.p:K==='xr'?sv.qa.x:K==='it'||K==='ab'?sv.qa:null;if(!o)return null;return tkPz(o)||K!=='xr'||(o.a==='gold'&&!o.pul&&o.cat!=='مانده قبلی')?o:null};
const pzcC=o=>!!o&&tkPz(o),pzcU=o=>pzcC(o)?'سکه':'قطعه';
const pzcN=L=>L.reduce((s,z)=>s+(+z.n||0),0),pzcW=L=>Math.round(L.reduce((s,z)=>s+(+z.n||0)*(+z.w||0),0)*1000)/1000;
const pzcEnF=v=>toFa(String(v||''));
/* v127.2 (صاحب اپ: «ماشین‌حساب باید یک آیکون کوچک باشد که فضای زیادی نگیرد»): آیکون طلایی کوچک داخل نوار ورودی، کنار عدد؛ نشان = تعداد قطعه‌های جمع‌شده */
const pzcBtnH=()=>{const o=pzcO();if(!o)return '';const L=o.pzT||[],c=pzcC(o),t=c?'ماشین‌حساب پارسیان':'ماشین‌حساب وزن',n=L.length?pzcN(L):0;return `<button type="button" class="stcalc" data-act="pzcOpen" aria-label="${t}${n?'، '+toFa(String(n))+' '+pzcU(o)+'، '+wFmt(pzcW(L))+' گرم':''}" title="${t}">${ic('calc')}${n?`<em>${toFa(String(n))}</em>`:''}</button>`};
/* ورودی فعلی: a [× b] → {n,w} */
function pzcEnt(){const Z=PZ;if(!Z||!Z.a)return null;const A=Z.a,B=Z.b;if(!Z.op){const w=+A;return w>0?{n:1,w}:null}if(!B)return null;
  const da=A.includes('.'),db=B.includes('.');if(da&&db)return {err:'یکی از دو عدد تعداد است (بی‌ممیز)؛ مثلاً ۵ × ۰٫۲'};const n=da?+B:+A,w=da?+A:+B;
  if(!(n>=1)||Math.round(n)!==n)return {err:'تعداد باید عدد کامل باشد'};if(!(w>0))return null;const c=pzcC(pzcO());if(w>(c?100:5000))return {err:c?'وزن یک سکه بیشتر از ۱۰۰ گرم نمی‌شود':'وزن یک قطعه بیشتر از ۵ کیلو نمی‌شود'};return {n,w}}
const pzcEntT=e=>e.n>1?toFa(String(e.n))+' × '+wFmt(e.w):wFmt(e.w);
function pzcPush(){const o=pzcO();if(!o)return false;const e=pzcEnt();if(!e){toast('وزن '+pzcU(o)+' را بزنید',true);return false}if(e.err){toast(e.err,true);return false}
  o.pzT=[...(o.pzT||[]),{n:e.n,w:e.w}];PZ.a='';PZ.b='';PZ.op='';svKeep();return true}
function pzcKeys(){const U=pzcU(pzcO()),k=(v,t,c)=>`<button type="button" class="ckk ptm-k${c?' '+c:''}" data-pz="${v}">${t}</button>`;
  return `<div class="ptm-keys lt pzck">${k('1','۱')}${k('2','۲')}${k('3','۳')}${k('x','×','pzx')}${k('4','۴')}${k('5','۵')}${k('6','۶')}${k('bs','<i>‹</i><span>پاک</span>','ky')}${k('7','۷')}${k('8','۸')}${k('9','۹')}${k('+','<i>+</i><span>'+U+' بعدی</span>','kg')}${k('.','.','z3 dot')}${k('0','۰')}${k('r','<span>تکرار</span><small>همان '+U+'</small>','pzr')}</div>`}
function pzcDisp(){const o=pzcO(),L=(o&&o.pzT)||[],e=pzcEnt(),Z=PZ||{},N=pzcN(L)+(e&&!e.err?e.n:0),W=Math.round((pzcW(L)+(e&&!e.err?e.n*e.w:0))*1000)/1000;
  const U=pzcU(o),ent=Z.a?`<span class="pzv">${pzcEnF(Z.a)}${Z.op?` <i>×</i> ${pzcEnF(Z.b)}`:''}</span><i class="pzcur"></i>${e&&!e.err&&e.n>1?`<small>= ${wFmt(e.n*e.w)} گرم</small>`:''}`:`<span class="pzph">${L.length?'وزن '+U+' بعدی…':'وزن هر '+U+' را بزنید…'}</span><i class="pzcur"></i>`;
  const rw=o&&(+o.w||+o.cnt)&&!L.length?`<div class="pzcw">الان در ردیف: ${+o.cnt?toFa(String(+o.cnt))+' '+U+'، ':''}${+o.w?wFmt(+o.w)+' گرم':''}</div>`:'';
  return `<div class="pzcs"><div class="pzct"><small>وزن کل</small><b>${wFmt(W)}<i>گرم</i></b></div><div class="pzcn"><small>تعداد</small><b>${toFa(String(N))}<i>${U}</i></b></div></div><div class="pzce">${ent}</div>${rw}`}
function pzcTape(){const o=pzcO(),L=(o&&o.pzT)||[];if(!L.length)return '<span class="pzce0">'+pzcU(o)+'‌ها این‌جا ردیف می‌شوند · زدن روی هر کدام = برداشتن</span>';
  return `${L.map((z,i)=>`<button type="button" class="pzcc" data-act="pzcDel" data-i="${i}"><b>${pzcEntT(z)}</b><span class="pzcx">${ic('x')}</span></button>`).join('')}<button type="button" class="pzcc clr" data-act="pzcClr">پاک کردن همه</button>`}
function pzcHTML(){const o=pzcO(),c=pzcC(o),U=pzcU(o);return `<div class="pzc"><div class="sh-h"><div><b>${c?'ماشین‌حساب پارسیان':'ماشین‌حساب وزن'}</b><small class="shsub">وزن هر ${U}${c?'':' از روی اتیکت'}، بعد «${U} بعدی» · هم‌وزن‌ها: تعداد × وزن</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="pzcd" id="pzcD">${pzcDisp()}</div><div class="pzcl" id="pzcT">${pzcTape()}</div>${pzcKeys()}<button class="xgo" data-act="pzcOk">${ic('check')} ثبت در ردیف</button></div>`}
function pzcPaint(tape){const D=$('pzcD');if(D)D.innerHTML=pzcDisp();if(tape){const T=$('pzcT');if(T){T.innerHTML=pzcTape();const c=T.querySelectorAll('.pzcc:not(.clr)');const l=c[c.length-1];if(l&&l.scrollIntoView)l.scrollIntoView({block:'nearest',inline:'nearest'})}}}
function pzcK(k){if(!PZ||!pzcO())return;const Z=PZ,f=Z.op?'b':'a';
  if(/^\d$/.test(k)){let v=Z[f];if(v.replace('.','').length>=7)return;Z[f]=v==='0'?k:v+k}
  else if(k==='.'){if(Z[f].includes('.'))return;Z[f]=(Z[f]||'0')+'.'}
  else if(k==='bs'){if(Z[f])Z[f]=Z[f].slice(0,-1);else if(Z.op)Z.op=''}
  else if(k==='x'){if(!Z.a){toast('اول تعداد یا وزن را بزنید',true);return}if(!Z.op)Z.op='x'}
  else if(k==='+'){if(!pzcPush())return;pzcPaint(1);pzcBump();return}
  else if(k==='r'){const o=pzcO(),L=o.pzT||[],l=L[L.length-1];if(!l){toast('اول وزن یک '+pzcU(o)+' را بزنید',true);return}o.pzT=[...L,{n:l.n,w:l.w}];svKeep();pzcPaint(1);pzcBump();return}
  pzcPaint();try{navigator.vibrate&&navigator.vibrate(6)}catch(_){}}
function pzcBump(){try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}const b=document.querySelector('#pzcD .pzct b');if(b&&!RM()&&b.animate)b.animate([{transform:'scale(1.08)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.3,1.4,.5,1)'})}
ACT.pzcOpen=()=>{try{stRead();stTkC()}catch(_){}if(!pzcO())return;PZ={a:'',b:'',op:''};const ae=document.activeElement;if(ae&&ae.blur)ae.blur();sheet(pzcHTML());pzcPaint(1)};
ACT.pzcDel=d=>{const o=pzcO();if(!o)return;const L=(o.pzT||[]).slice();L.splice(+d.i,1);o.pzT=L;svKeep();pzcPaint(1)};
ACT.pzcClr=()=>{const o=pzcO();if(!o)return;o.pzT=[];PZ={a:'',b:'',op:''};svKeep();pzcPaint(1)};
ACT.pzcOk=()=>{const o=pzcO();if(!o)return;const c=pzcC(o),U=pzcU(o);if(PZ&&PZ.a&&!pzcPush())return;const L=o.pzT||[];if(!L.length){toast('وزن '+U+'‌ها را بزنید و «+»',true);return}
  const N=pzcN(L),W=pzcW(L),S=stSteps(),ic0=S.findIndex(s=>s.k==='cnt'),iw=S.findIndex(s=>s.k===(adjPair(o)?'g':'w'));if(ic0>=0&&(c||gdCnt(o.cat||o.k)))S[ic0].set(String(N));if(iw>=0)S[iw].set(String(W));
  const a=sv.qa;a.st=Math.min(S.length-1,Math.max(ic0,iw)+1);a.stMax=Math.max(a.stMax||0,a.st);PZ=null;svKeep();closeSheet();setTimeout(()=>{if(cur==='sell'&&$('qa'))stRe()},60);
  toast(toFa(String(N))+' '+U+'، وزن کل '+wFmt(W)+' گرم در ردیف نشست')};
/* لمس = همان لحظه (مثل کلیدهای تسویه)؛ کلیک بعدی بلعیده می‌شود؛ صفحه‌کلید سخت‌افزاری هم */
let PZPD=0;
document.addEventListener('pointerdown',e=>{if(e.button>0)return;const b=e.target&&e.target.closest&&e.target.closest('.pzck [data-pz]');if(!b)return;e.preventDefault();PZPD=Date.now();b.classList.add('pr');pzcK(b.dataset.pz)},true);
['pointerup','pointercancel','pointerleave'].forEach(n=>document.addEventListener(n,e=>{const b=e.target&&e.target.closest&&e.target.closest('.pzck [data-pz]');if(b)setTimeout(()=>b.classList.remove('pr'),60)},true));
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('.pzck [data-pz]');if(!b)return;e.preventDefault();e.stopPropagation();if(Date.now()-PZPD>700)pzcK(b.dataset.pz)},true);
document.addEventListener('keydown',e=>{if(!PZ||!$('pzcD')||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&/^(INPUT|TEXTAREA)$/.test(t.tagName))return;const d=toEn(e.key);
  const k=/^\d$/.test(d)?d:d==='.'||e.key==='٫'?'.':e.key==='Backspace'?'bs':e.key==='*'||e.key==='x'||e.key==='×'?'x':e.key==='+'?'+':e.key==='Enter'?'ok':'';if(!k)return;e.preventDefault();if(k==='ok')ACT.pzcOk();else pzcK(k)});
