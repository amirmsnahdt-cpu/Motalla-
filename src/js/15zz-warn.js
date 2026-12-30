/* ===== v90.9 (خواسته صاحب اپ: «ارور باید مثل پنجره نوع حساب تازه باشد»؛ «جلوی خطاهای انسانی گرفته شود») =====
   یک پنجره شناور وسط صفحه با همان شکل «نوع حساب تازه» (کارت گرد، نشان رنگی، عنوان پررنگ، زمینه تار):
   • askWarn({t,h,ok,go,goT,kind,focus}) — خطا یا هشدار مهم که باید دیده و جواب داده شود: «اصلاح می‌کنم» (بستن، برگشت به فیلد focus) و در صورت go،
     «با همین ثبت شود» (کاربر آگاهانه ادامه می‌دهد). kind: 'err' قرمز (پیش‌فرض) · 'warn' زرد.
   • errCard(m) — همه پیام‌های خطای برنامه (toast با bad) دیگر نوار کوچک بالای صفحه نیستند؛ همین کارت با دکمه «متوجه شدم» (خودش هم بعد از چند ثانیه می‌رود).
     کارهای پس‌زمینه (همگام‌سازی، render خودکار: window.__audbg) همان نوار قبلی می‌مانند تا وسط کار پنجره نپرد. */
let WRN=null,WRNT=0;
function warnClose(now){clearTimeout(WRNT);const P=$('wrnp'),B=$('wrnbd');if(!P&&!B)return;P?.cuDetach?.();const rm=()=>{if(P)P.remove();if(B)B.remove()};
  if(now||RM()||!P||!P.animate){rm();return}P.id='';if(B)B.id='';P.animate([{opacity:1,transform:'translate(-50%,0) scale(1)'},{opacity:0,transform:'translate(-50%,-8px) scale(.96)'}],{duration:160,easing:'ease-in',fill:'forwards'});if(B)B.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'});setTimeout(rm,170)}
function askWarn(o){o=o||{};warnClose(1);WRN={go:o.go||null,focus:o.focus||''};const k=o.kind==='warn'?'wrw':o.kind==='ok'?'wrk':o.kind==='info'?'wri':'wre';/* نام کلاس کوتاه مثل er/wr با کلاس‌های قدیمی برنامه قاطی می‌شود */
  const bd=document.createElement('div');bd.className='cntbd wrnbd';bd.id='wrnbd';bd.onclick=()=>ACT.warnX();document.body.appendChild(bd);
  const P=document.createElement('div');P.className='cntp wrnp '+k+(o.mini?' wmini':'');P.id='wrnp';P.setAttribute('role','alertdialog');P.setAttribute('aria-labelledby','wrntitle');P.setAttribute('aria-live','assertive');
  P.innerHTML=`<div class="cnth"><span class="cnthi">${ic(o.ico||(k==='wre'||k==='wrw'?'alert':'info'))}</span><span class="tx"><b id="wrntitle">${o.t||'توجه'}</b>${o.sub?`<small>${o.sub}</small>`:''}</span><button type="button" class="cntx" data-act="warnX" aria-label="بستن">${ic('x')}</button></div>
  ${o.h?`<div class="wrnb">${o.h}</div>`:''}<div class="wrnf"><button type="button" class="wrnok" data-act="warnX">${o.ok||'متوجه شدم'}</button>${o.go?`<button type="button" class="wrngo${o.goMain?' pri':''}" data-act="warnGo">${o.goT||'با همین ثبت شود'}</button>`:''}</div>`;
  document.body.appendChild(P);if(document.activeElement&&document.activeElement.blur&&!o.keepKb)document.activeElement.blur();
  if(!RM()&&P.animate){P.animate([{opacity:0,transform:'translate(-50%,-12px) scale(.93)'},{opacity:1,transform:'translate(-50%,0) scale(1)'}],{duration:360,easing:'cubic-bezier(.2,1.3,.4,1)'});bd.animate([{opacity:0},{opacity:1}],{duration:220,fill:'both'});
    const I=P.querySelector('.cnthi');if(I)I.animate([{transform:'scale(.5) rotate(-12deg)'},{transform:'scale(1.12)'},{transform:'none'}],{duration:480,easing:'cubic-bezier(.2,1.2,.4,1)'})}
  try{if(navigator.vibrate&&k==='wre'&&ruleConfig().buzz!==false)navigator.vibrate(18)}catch(_){}
  if(o.auto)WRNT=setTimeout(()=>{if($('wrnp')===P)ACT.warnX()},o.auto);return P}
function errCard(m){if($('wrntitle')?.textContent===m)return;askWarn({t:esc(m),mini:1,ok:'متوجه شدم',auto:Math.min(9000,Math.max(4200,String(m).length*85)),keepKb:1})}
ACT.warnX=()=>{const f=WRN&&WRN.focus;WRN=null;warnClose();if(f){const e=typeof f==='string'?$(f):f;if(e&&e.focus)setTimeout(()=>{try{e.focus()}catch(_){}} ,200)}};
ACT.warnGo=()=>{const g=WRN&&WRN.go;WRN=null;warnClose(1);if(g)g()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('wrnp'))ACT.warnX()});

/* ---------- خطاهای خرید و فروش، پیش از نشستن ردیف در سند (خواسته صاحب اپ) ----------
   «اگر سود لحاظ نشده، یا ادیت مبلغ درست نشده و با ضرر فروخته می‌شود ارور بده؛ اگر خیلی بالا می‌خری ارور بده.»
   هر تابع یا null برمی‌گرداند (ایرادی نیست) یا {t,h,kind}؛ پنجره «اصلاح می‌کنم / با همین ثبت شود» دارد — کاربر آگاهانه می‌تواند ادامه دهد (موارد خاص هست)،
   ولی بی‌خبر رد نمی‌شود. همان ردیف که یک بار تأیید شد دوباره پرسیده نمی‌شود (WOK = امضای ردیف).
   مرجع نرخ = «هر گرم ۱۸» بالای سند (rate)؛ برای خود نرخ سند، قیمت لحظه‌ای بازار (GL.g18) اگر تازه باشد. */
let WOK='',warnOwner=null;
const wT=v=>fmt(Math.round(v))+' تومان',wPct=v=>toFa(String(Math.round(Math.abs(v)*10)/10))+'٪';
// v135.3 خواسته صاحب اپ، اولویت خطاهای مسدودکننده و بررسی مستقل تنظیمات هر هشدار
function itWarn(it){return docIssuePick(itemIssues(it))}
function* itemIssues(it){
  yield* rowSane({gold:1,ay:it.ay,w:it.w,ajP:it.ajP,pp:it.pp});
  const rate=+sv.rate||0;if(!rate||!(+it.w>0))return null;const c=itCalc(it,sv.rate,sv.tax),net=c.tot-(c.tax||0),base=c.gold+c.aj,nm='«'+esc(it.k||'کالا')+'»';
  if(net<c.gold)yield ['loss',{t:'این ردیف با ضرر فروخته می‌شود',h:'مبلغ '+nm+' <b>'+wT(net)+'</b> است ولی فقط طلای آن (<b>'+wFmt(it.w)+'</b> گرم) <b>'+wT(c.gold)+'</b> می‌ارزد.<br><b class="rd">'+wT(c.gold-net)+' ضرر</b> — مبلغ یا نرخ را دوباره ببینید.'}];
  if(c.pr<0)yield ['profit',{t:'سود این ردیف منفی است',h:'طلا <b>'+wT(c.gold)+'</b> + اجرت <b>'+wT(c.aj)+'</b> = <b>'+wT(base)+'</b>؛ ولی مبلغ ردیف <b>'+wT(net)+'</b> زده شده.<br><b class="rd">'+wT(-c.pr)+' کمتر از تمام‌شده</b>.'}];
  const f=gdFee(it.k);
  /* v111.1 (صاحب اپ: «اگر اجرتی پایین‌تر از فی خرید فروخته شود و اجرتش ثبت شود خطا داده شود»): خودِ اجرت (درصد + تومانی) با فی خرید کالا مقایسه می‌شود، نه اجرت و سود با هم */
  if(f&&+f.b>0&&!it.ab&&c.gold>0){const fb=+f.b;if(fb<=100){const ap=c.aj/c.gold*100;if(ap+0.005<fb)yield ['wage',{t:'اجرت زیر فی خرید است',h:'فی خرید '+nm+' <b>'+feeTx(fb)+'</b> است، ولی اجرت این ردیف <b>'+wPct(ap)+'</b>'+(c.aj?' ('+wT(c.aj)+')':'')+' زده شده.<br><b class="rd">اجرت فروش کمتر از اجرتی است که موقع خرید داده‌اید.</b>'+(+(gdFee(it.k)||{}).s>0?'<small>فی فروش این کالا '+feeTx(+gdFee(it.k).s)+' است.</small>':'')}]}
    else{const ag=c.aj/(+it.w);if(ag+0.5<fb)yield ['wage',{t:'اجرت زیر فی خرید است',h:'فی خرید '+nm+' هر گرم <b>'+fmt(Math.round(fb))+'</b> تومان است، ولی اجرت این ردیف هر گرم <b>'+fmt(Math.round(ag))+'</b> تومان شده.<br><b class="rd">اجرت فروش کمتر از اجرتی است که موقع خرید داده‌اید.</b>'+(+(gdFee(it.k)||{}).s>0?'<small>فی فروش این کالا '+feeTx(+gdFee(it.k).s)+' است.</small>':'')}]}}
  if(f&&+f.b>0){if(+f.b<=100){const mk=c.gold?(c.aj+c.pr)/c.gold*100:0;if(mk+0.005<+f.b)yield ['floor',{t:'زیر فی خرید می‌فروشید',h:'فی خرید '+nm+' <b>'+feeTx(f.b)+'</b> است، ولی اجرت و سود این ردیف روی هم <b>'+wPct(mk)+'</b> شده.<br><b class="rd">با این مبلغ ضرر می‌کنید.</b>'}]}
    else{const pg=net/(+it.w);if(pg<+f.b)yield ['floor',{t:'زیر فی خرید می‌فروشید',h:'فی خرید '+nm+' هر گرم <b>'+fmt(Math.round(+f.b))+'</b> است، ولی این ردیف هر گرم <b>'+fmt(Math.round(pg))+'</b> درمی‌آید.<br><b class="rd">با این مبلغ ضرر می‌کنید.</b>'}]}}
  if(+it.mz){const rr=(+it.mz)/MZK,d=(rr-rate)/rate*100;if(Math.abs(d)>ruleLimit('itemRate'))yield ['itemRate',{kind:'warn',t:'نرخ این ردیف با نرخ سند فرق زیادی دارد',h:'هر گرم در سند <b>'+fmt(rate)+'</b> است ولی برای این ردیف <b>'+fmt(Math.round(rr))+'</b> زده شده (<b>'+wPct(d)+'</b> '+(d<0?'کمتر':'بیشتر')+').<small>اگر رقمی جا افتاده اصلاح کنید.</small>'}]}
  if(!it.ab&&!(+it.pp>0)&&c.pr===0)yield ['zero',{kind:'warn',t:'سود لحاظ نشده',h:'برای '+nm+' سود صفر است؛ فقط طلا'+(c.aj?' و اجرت':'')+' حساب شده (<b>'+wT(net)+'</b>).'}];
  return null}
/* v110.1: همین ردیف (همان نوع، جنس، وزن/تعداد و مبلغ) قبلاً در این سند هست — مثلاً خرید دستی که سندش خودکار ساخته شده و دوباره در سند زده می‌شود */
function xrDupOf(x){if(!sv||!x)return null;let C;try{C=xrCalc(x,sv.rate)}catch(_){return null}const n=+C.n||0,a=Math.round(+C.amount||0);if(!(n>0))return null;
  for(let i=0;i<(sv.xr||[]).length;i++){if(x.i!=null&&i===+x.i)continue;const r=sv.xr[i];if(!r||r.t!==x.t||r.a!==x.a||x.hv&&String(r.cuId)!==String(x.cuId)||x.ga&&r.why!==x.why)continue;/* v119.1: فقط همان کالا تکراری است — آبشده شرطی ≠ متفرقه، عیار یا شرح دیگر = ردیف دیگر */if((r.cat||'')!==(x.cat||'')||!!r.sh!==!!x.sh||!!r.pul!==!!x.pul||!!r.pz!==!!x.pz||!!r.sw!==!!x.sw||(x.a==='gold'&&+r.ay!==+x.ay)||clean(r.ds||'')!==clean(x.ds||''))continue;let R;try{R=xrCalc(r,sv.rate)}catch(_){continue}
    const rn=+R.n||0,ra=Math.round(+R.amount||0);if(Math.abs(rn-n)<1e-6&&(!a||!ra||Math.abs(ra-a)<=Math.max(1000,a*.002)))return {r,i,n,a:ra||a}}return null}
// v135.2 خواسته صاحب اپ، سقف خرید با واحد یکسان و کنترل دوباره پیش از ذخیره
function docMarketRate(doc){
  return (!doc.edit||doc===sv&&docReviewOld()?.issues?.some(o=>o.code==='market'||o.code==='header'))&&doc.date===todayISO()&&glOk()&&GL.at&&!GL.stale&&!glQuiet()&&glMin()<=ruleMinutes()&&+GL.g18>0?+GL.g18:0
}
function buyQuoteError(x,doc=sv){
  if(x?.a!=='gold'||x.t!=='buy'||x.cat==='مرجوعی'||x.dpr&&!x.mz&&!x.pgM||!(+doc.rate>0))return null;
  const rate=+doc.rate,ay=+(x.ay??750);
  if(!ayValid(ay))return null;
  const a=ay>=730&&ay<750&&x.cat!=='آبشده'&&!x.sh?750:ay;
  const market=docMarketRate(doc),C=xrCalc(x,rate);
  // عیارِ وزنی بر حسب گرم ۷۵۰ است. گرد کردن وزن تبدیل‌شده نباید خودش باعث خطا شود.
  const basis=x.ayw?1:a/750,ayFactor=x.ayw?1:ay/750;
  const quoted=x.pgM?+x.pg:(+x.mz?mzX(x)/MZK:rate)*ayFactor;
  // مظنه‌ای که دستی ثبت شده با تغییر مبلغ از کنترل خارج نشود.
  const checkQuote=!C.fx||+x.mz>0||x.pgM,mz=!x.pgM&&stMzK(x)==='mz';
  const unitFactor=x.pgM?1:(mz?MZK:1)*stBuyF(x)/ayFactor;
  const rawMz=+doc.mz&&rOfMz(doc.mz)===rate?+doc.mz:mzOf(rate);
  const ceiling=mz?Math.round(rawMz*basis*stBuyF(x)/ayFactor):Math.round(rate*basis*unitFactor);
  const above=ruleMode('buy')!=='off'&&checkQuote&&(+x.mz||x.pgM)&&Math.round(quoted*unitFactor)>ceiling*(1+ruleLimit('buy')/100);
  const aboveMarket=v=>ruleMode('market')!=='off'&&market>0&&market<rate&&v>market*basis*(1+ruleLimit('market')/100);
  // v135.3 خواسته صاحب اپ، «هشدار» مظنه نباید «توقف» فی نهایی یا نرخ بازار را پنهان کند.
  const raw=!x.cat||x.pz||['آبشده','متفرقه','تعویض','سکه پارسیان','پولی','قلک'].includes(x.cat);
  const fee=C.fx?C.amount/(x.ayw?costWeight750(C.n,ay):C.n):0;
  const feeRule=raw?'manual':'madeBuy',checks=[];
  if(above)checks.push(['buy',false]);
  if(checkQuote&&aboveMarket(quoted))checks.push(['market',false]);
  if(Number.isFinite(fee)&&fee>0){
    if(ruleMode(feeRule)!=='off'&&fee>rate*basis*(1+ruleLimit(feeRule)/100))checks.push([feeRule,true]);
    if(raw&&aboveMarket(fee))checks.push(['market',true])
  }
  if(!checks.length)return null;
  const [code,manual]=checks.find(([k])=>ruleHard(k))||checks[0];
  const againstLive=code==='market',perGram=manual?fee:quoted;
  const factor=manual?1:unitFactor;
  const limit=againstLive?Math.round(market*basis*factor):manual?Math.round(rate*basis):ceiling,price=Math.round(perGram*factor);
  const label=manual?'فی نهایی هر گرم':mz?'مظنهٔ خرید':'نرخ خرید هر گرم';
  return {field:manual?'amT':'mz',label,price,limit,live:againstLive,code,
    title:label+' بالاتر از خام است',
    text:'حد خام '+(againstLive?'بازار':'سند')+' '+fmt(limit)+' تومان است. '+(manual?'مبلغ یا وزن':x.pgM?'فی خرید':'نرخ خرید')+' را اصلاح کنید.'}
}
function docQuoteError(doc){
  for(const [i,x] of (doc.xr||[]).entries()){
    const b=buyQuoteError(x,doc);
    if(b&&ruleHard(b.code))return 'خرید '+(x.pz?'سکه پارسیان':x.cat||'طلا')+'، ردیف '+fmt(i+1)+' · '+b.title+' ('+fmt(b.price)+' تومان). '+b.text
  }
  return ''
}
// خطا را فقط پس از ناموفق بودن تأیید نشان بده، تا فرم خالی از ابتدا قرمز نباشد.
const stepErrors=new WeakMap();
function stepInvalid(S,i){
  const a=sv.qa,s=S[i];stepErrors.set(a,s.k);a.st=i;stRe();
  toast(s.msg||s.lab+' را وارد کنید',true)
}
function quotePaint(S){
  const box=$('quoteAlert'),input=$('stI');if(!box||!input)return;
  const a=sv.qa,field=stepErrors.get(a),miss=field&&S.find(s=>s.k===field);
  if(field&&(!miss||stOk(miss)))stepErrors.delete(a);
  const b=stepErrors.has(a)?{field,title:miss.msg||miss.lab+' را وارد کنید',text:''}:ruleConfig().inline===false?null:buyQuoteError(a.x);
  const active=b&&S[a.st]?.k===b.field;
  document.querySelectorAll('#qa .stp').forEach((el,k)=>el.classList.toggle('quoteBad',!!b&&S[k]?.k===b.field));
  input.closest('.st3')?.classList.toggle('quoteBad',!!active);
  if(active){input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby','quoteAlert')}
  else{input.removeAttribute('aria-invalid');input.removeAttribute('aria-describedby')}
  const msg=b?`${ic('alert')}<span><b>${esc(b.title)}</b><small>${esc(b.text)}</small></span>`:'';
  if(box._message!==msg){box._message=msg;box.innerHTML=msg}
}
function xrWarn(x){return docIssuePick(xrIssues(x))}
function* xrIssues(x,final=false){const b=buyQuoteError(x);
  if(b)yield [b.code,{t:b.title,h:`<div class="quoteCompare"><span>${b.label}<b>${fmt(b.price)}</b></span><span>خام ${b.live?'بازار':'سند'}<b>${fmt(b.limit)}</b></span></div>${b.text}`,detail:b.label+' '+fmt(b.price)+' · '+b.text}];
  if(!final||ruleHard('duplicate')){const D=xrDupOf(x);if(D){const g=x.a==='gold',q=g?wFmt(D.n)+' گرم':toFa(String(D.n))+' '+esc((XA[x.a]||{}).u||'');yield ['duplicate',{kind:'warn',t:'این ردیف تکراری است',h:'همین '+esc(xrLab(D.r))+' با <b>'+q+'</b>'+(D.a?' و <b>'+fmt(D.a)+'</b> تومان':'')+' قبلاً در این سند هست'+(D.r.dpr?' (از خرید دستی / واریزی)':'')+'.<small>اگر دوباره ثبت شود بدهی این سند '+(D.a?fmt(D.a)+' تومان ':'')+'بیشتر می‌شود.</small>'}]}}
  if(x.a==='gold'){yield* rowSane({gold:1,ay:x.ay,w:x.w,...(xrAjOn(x)?{ajP:x.ajP,pp:x.pp}:{})})}const m=x.t==='sell'||x.t==='buy';if(!m)return null;const C=xrCalc(x,sv.rate),rate=+sv.rate||0;if(!(C.n>0)||!(C.amount>0))return null;
  /* v101.1 (خواسته صاحب اپ: «سکه پارسیان را زیر قیمت خام خریدم ولی خطای خیلی بالا می‌خرید داد»): قیمت تمام‌شده = مبلغ ÷ وزن واقعی (نه وزن گردشده ۷۵۰)،
     در برابر «قیمت خام» همان طلا = نرخ روز × عیار/۷۵۰. در خرید، عیار ۷۳۰ تا ۷۴۹ (۷۳۵ پارسیان و متفرقه، ۷۴۰ تعویض) کسر قراردادی خرید است نه عیار واقعی،
     پس قیمت خام با ۷۵۰ سنجیده می‌شود: خرید فقط وقتی خطاست که هر گرمش از نرخ روز ۱۸ بالاتر باشد. قبلاً مبلغ بر وزن×۷۳۵ تقسیم می‌شد و هر خریدی کمی بالاتر از ۷۳۵ خطا می‌گرفت */
  /* v123.0 (صاحب اپ، عکس خرید آبشده ۱۵٫۵۹ گرم عیار ۷۴۸ با هر گرم ۲۶,۲۰۰,۰۰۰: «ارور خرید بالاتر از طلای خام را باید داشته باشم»):
     (۱) عیار آبشده عیار واقعی آزمایشگاه است، نه کسر قراردادی خرید — قیمت خامش نرخ × عیار/۷۵۰ است (قبلاً ۷۴۸ مثل ۷۳۵ متفرقه کسر حساب می‌شد و خطا هیچ‌وقت نمی‌آمد)؛
     (۲) در خرید، اگر قیمت لحظه‌ای بازار تازه است (۲۰ دقیقه) و از نرخ سند کمتر است، قیمت خام با بازار سنجیده می‌شود (نرخ ردیف یا سندِ بالاتر از بازار = خرید بالاتر از خام) */
  if(x.a==='gold'){if(!rate)return null;const ay=+x.ay||750,ab=x.cat==='آبشده'||!!x.sh,rAy=x.t==='buy'&&!ab&&ay>=730&&ay<750?750:ay,pgN=(C.amount-(+C.prT||0))/C.n,ref=rate*rAy/750,d=(pgN-ref)/ref*100,nm=x.cat&&x.cat!=='متفرقه'?'«'+esc(x.cat)+'»':'طلا',
      aT=rAy===750?'':' (عیار '+toFa(String(rAy))+')';
    if(x.t==='sell'&&d< -ruleLimit('below')){
      // v139.4 خواسته صاحب اپ، مبنای مقایسه در ویرایش پولی نرخ سند است، نه نرخ روز.
      const saved=pulEditRow(x);
      yield ['below',{t:saved?'فروش پایین‌تر از نرخ سند':'زیر نرخ روز می‌فروشید',h:'قیمت خام هر گرم این طلا'+aT+(saved?' با نرخ سند <b>':' با نرخ روز <b>')+fmt(Math.round(ref))+'</b> است، ولی این فروش ('+nm+') هر گرم <b class="rd">'+fmt(Math.round(pgN))+'</b> درمی‌آید — <b>'+wPct(d)+'</b> کمتر.<small>'+(saved?'نرخ ردیف را پیش از ثبت بررسی کنید.':'با این مبلغ ضرر می‌کنید.')+'</small>'}];
    }
    if(Math.abs(d)>ruleLimit('rawRate'))yield ['rawRate',{kind:'warn',t:'نرخ این ردیف با نرخ سند فرق زیادی دارد',h:'قیمت خام هر گرم'+aT+' <b>'+fmt(Math.round(ref))+'</b>، این ردیف <b>'+fmt(Math.round(pgN))+'</b> (<b>'+wPct(d)+'</b> '+(d<0?'کمتر':'بیشتر')+').'}];
    return null}
  /* سکه و ارز: با فی خرید/فروش همان جنس، وگرنه با آخرین نرخ ثبت‌شده */
  const u=esc((XA[x.a]||{}).u||'واحد'),nm='«'+esc((XA[x.a]||{t:x.a}).t)+'»',pg=C.pg,f=gdFee(x.a);
  if(x.t==='sell'&&f&&+f.b>100&&pg<+f.b)yield ['floor',{t:'زیر فی خرید می‌فروشید',h:'فی خرید '+nm+' هر '+u+' <b>'+fmt(Math.round(+f.b))+'</b> است، ولی این فروش هر '+u+' <b class="rd">'+fmt(pg)+'</b> زده شده.'}];
  if(x.t==='buy'&&f&&+f.s>100&&pg>+f.s)yield ['cost',{t:'خیلی بالا می‌خرید',h:'فی فروش '+nm+' هر '+u+' <b>'+fmt(Math.round(+f.s))+'</b> است، ولی این خرید هر '+u+' <b class="rd">'+fmt(pg)+'</b> زده شده — بالاتر از قیمتی که می‌فروشیم.'}];
  /* v126.5: وقتی نرخ زنده (تابان گوهر) هست، مقایسه با همان؛ وگرنه با آخرین نرخ همین گوشی */
  const mk=typeof xrMk==='function'?xrMk(x.a,x.t):0,sN=GL&&GL.src==='tgn'?'تابان گوهر':'بازار';if(mk>0&&pg>0){const d=(pg-mk)/mk*100;if(Math.abs(d)>ruleLimit('liveFx'))yield ['liveFx',{kind:'warn',t:'نرخ با نرخ '+sN+' فرق دارد',h:'نرخ '+sN+' برای '+nm+' هر '+u+' <b>'+fmt(mk)+'</b> است؛ این ردیف <b class="rd">'+fmt(pg)+'</b> زده شده (<b>'+wPct(d)+'</b> '+(d<0?'کمتر':'بیشتر')+').<small>اگر رقمی جا افتاده یا نرخ قدیمی مانده اصلاح کنید.</small>'}];return null}
  const last=+ls.get('m_px_'+x.a,0)||0;if(last>0&&pg>0){const d=(pg-last)/last*100;if(Math.abs(d)>ruleLimit('lastFx'))yield ['lastFx',{kind:'warn',t:'نرخ با دفعه قبل فرق زیادی دارد',h:'آخرین نرخ '+nm+' هر '+u+' <b>'+fmt(last)+'</b> بود؛ الان <b>'+fmt(pg)+'</b> زده شده (<b>'+wPct(d)+'</b> '+(d<0?'کمتر':'بیشتر')+').<small>اگر رقمی جا افتاده اصلاح کنید.</small>'}]}
  return null}
/* نرخ بالای سند در برابر بازار (فقط وقتی قیمت لحظه‌ای تازه است) */
function hdrWarn(){const r=+sv.rate||0;if(!r||!docMarketRate(sv))return null;const d=(r-GL.g18)/GL.g18*100;
  return Math.abs(d)>ruleLimit('header')&&ruleMode('header')!=='off'?{code:'header',hard:ruleHard('header'),kind:'warn',t:'نرخ سند با بازار فرق زیادی دارد',h:'هر گرم ۱۸ در این سند <b>'+fmt(r)+'</b> است؛ قیمت لحظه‌ای بازار <b>'+fmt(GL.g18)+'</b> (<b>'+wPct(d)+'</b> '+(d<0?'کمتر':'بیشتر')+').<small>اگر مظنه را اشتباه زده‌اید همین‌جا اصلاح کنید؛ همه ردیف‌های طلا با این نرخ حساب می‌شوند.</small>'}:null}
/* اگر ایرادی هست پنجره را نشان می‌دهد و true برمی‌گرداند (ثبت متوقف)؛ «با همین ثبت شود» همان کار را دوباره صدا می‌زند */
function warnGate(sig,w,again,focus){if(!w)return false;
  const owner=cur==='sell'?sv?.qa:null;
  // v135.3 خواسته صاحب اپ، عبور موقت فقط برای افزودن به فرم، بدون ثبت در حساب
  // v138.5 خواسته صاحب اپ، دسترسی فقط به مرحلهٔ درخواست قیمت خرید
  if(w.hard&&w.code&&owner&&quoteStageAllowed(w.code)&&!window.__wauto){
    if(docRowPass?.a===owner&&docRowPass.sig===sig&&docRowPass.code===w.code)return false;
    docStageIssue(sig,w,again);return true
  }
  if(!w.hard&&(window.__wauto||owner===warnOwner&&WOK===sig))return false;
  const current=cur==='sell'?docFormGuard():null;askWarn({ok:'اصلاح می‌کنم',goT:'با همین ثبت شود',...w,go:w.hard?null:()=>{if(current&&!current())return;WOK=sig;warnOwner=owner;again()},focus});return true}
/* عددهای پرت یک ردیف (خطای تایپ): عیار، وزن، درصدها */
function* rowSane(o){const ay=+o.ay||0,w=parseFloat(o.w)||0;
  if(o.gold&&ay&&!ayValid(ay))yield ['',{hard:1,t:'عیار درست نیست',h:'عیار باید عدد صحیح بین ۳۰۰ و ۱۰۰۰ باشد (مثلاً ۷۵۰ یا ۷۳۵)؛ الان <b class="rd">'+toFa(String(ay))+'</b> زده شده.'}];
  if(o.gold&&w>ruleLimit('weight'))yield ['weight',{kind:'warn',t:'وزن این ردیف خیلی زیاد است',h:'<b>'+wFmt(w)+'</b> گرم (حدود <b>'+toFa(String(Math.round(w/100)/10))+'</b> کیلو) زده شده.<small>اگر ممیز جا افتاده اصلاح کنید.</small>'}];
  for(const [k,l] of [['ajP','اجرت'],['pp','سود']])if(+o[k]>ruleLimit(k))yield [k,{kind:'warn',t:l+' خیلی زیاد است',h:l+' این ردیف <b class="rd">'+wPct(+o[k])+'</b> زده شده.<small>اگر ممیز جا افتاده اصلاح کنید (مثلاً ۷٫۵).</small>'}];
  return null}
/* تاریخ سند تازه: آینده یا چند روز پیش */
function dateWarn(){if(!sv||!sv.date||sv.edit&&!docReviewOld()?.issues?.some(o=>o.code==='future'||o.code==='past'))return null;const t=todayISO();if(sv.date===t)return null;const dd=Math.round((Date.parse(sv.date)-Date.parse(t))/864e5),fa=dates(sv.date).fa;
  if(dd>ruleLimit('future')&&ruleMode('future')!=='off')return {code:'future',hard:ruleHard('future'),kind:'warn',t:'تاریخ سند در آینده است',h:'تاریخ این سند <b>'+esc(fa)+'</b> است ('+toFa(String(dd))+' روز بعد از امروز).',goT:'با همین تاریخ ثبت شود'};
  if(dd< -ruleLimit('past')&&ruleMode('past')!=='off')return {code:'past',hard:ruleHard('past'),kind:'warn',t:'تاریخ سند برای چند روز پیش است',h:'تاریخ این سند <b>'+esc(fa)+'</b> است ('+toFa(String(-dd))+' روز پیش).',goT:'با همین تاریخ ثبت شود'};return null}
