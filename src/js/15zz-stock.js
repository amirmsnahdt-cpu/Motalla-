/* ===== v90.9 (خواسته صاحب اپ): موجودی و «فی» کالاها =====
   «در فهرست خرید/فروش موجودی و فی کارها نشان داده شود؛ برای هر کاری که وارد سیستم و دریافت می‌شود فی خرید و فی فروش در نظر گرفته شود
   (چقدر برای ما تمام شده و چقدر می‌خواهیم بفروشیم)؛ مانده کارها («این‌قدر از این کار داریم»)؛ برای کارهایی که تعداد دارند تعداد هم.»
   داده روی رکورد cfg (همگام بین گوشی‌ها):
     gfee[k]={b,s}   فی خرید / فی فروش — عدد تا ۱۰۰ = درصد، بیشتر = تومان (هر گرم یا هر عدد)؛ feeTx همین را نشان می‌دهد
     gcnt[k]=1       کالای تعدادی (پله «تعداد» در فروش و دریافت)
     gstk[k]={w,n,at} «موجودی فعلی» که دستی زده شده؛ سندهای بعد از آن لحظه رویش می‌نشینند (سندهای قبل‌تر دیگر حساب نمی‌شوند)
   موجودی از خود سندها (gdStockAll، یک بار ساخته و تا تغییر داده نگه داشته می‌شود — memoClear پاکش می‌کند):
     فروش کالا (items) کم می‌کند؛ ردیف طلا (xr، غیر پولی) با cat = نام کالا: خرید/دریافت/ورود اضافه، فروش/پرداخت/خروج کم
     («تعویض»، «مرجوعی» و بی‌دسته = متفرقه؛ پارسیان = سکه پارسیان)؛ سکه و ارز (xr غیر طلا، غیر پولی) به تعداد.
   کلید = نام کالا، یا کد سکه/ارز (XA). موجودی فقط وقتی نشان داده می‌شود که «موجودی فعلی» زده شده یا دست‌کم یک دریافت/خرید ثبت شده باشد
   (وگرنه همه کالاها منفی دیده می‌شدند). */
const GDSK={'g:ab':'آبشده','g:abs':'آبشده','g:misc':'متفرقه','g:pz':'سکه پارسیان'};
/* v95.1 (خواسته صاحب اپ: «موجودی آبشده شرطی وقتی عیارش ثبت شد از شرطی به موجودی آبشده برود»): آبشده‌ای که با عیار شرطی خریده/دریافت شده (sh:1) موجودی جدا دارد: STK_SH.
   با ثبت عیار (shFix → sh:2 و زمانش sht) همان وزن در همان لحظه از «آبشده شرطی» کم و به «آبشده» اضافه می‌شود. ردیف‌های قدیمیِ عیارخورده که sht ندارند مثل قبل از اول در آبشده‌اند.
   فروش/تحویل شرطی از همان موجودی «آبشده» کم می‌شود (طلا از انبار آبشده بیرون رفته) */
const STK_SH='آبشده شرطی';
const gdKeyOf=(id,d)=>{id=String(id||'');/* v115.7 (صاحب اپ: «آبشده شرطی نباید موجودی آبشده با عیار را بدهد»): در همه فهرست‌ها (فروش و تحویل هم) موجودی خود آبشده شرطی */if(id==='g:abs')return STK_SH;return GDSK[id]||(id.slice(0,2)==='a:'||id.slice(0,2)==='k:'?id.slice(2):'')};
const gdC=()=>cfgRec()||{};
/* v110.5 (صاحب اپ: «فی خرید در سند آبشده نباید قرار بگیرد») آبشده فی ندارد (قیمتش هر گرم روز است) *//* v130.8 خواسته صاحب اپ: متفرقه هم نرخ هر سند را دارد و فی ثابت کالا ندارد. */const GDNOFEE=['آبشده','آبشده شرطی','متفرقه'];
// v130.9 خواسته صاحب اپ: مسیرهای انتخاب کالا، جستجو و ویرایش یک قاعده داشته باشند.
const gdNoFee=k=>GDNOFEE.includes(nzName(k).trim())||nzName(k).replace(/\s/g,'')==='متفرقه';
const gdFee=k=>gdNoFee(k)?null:(gdC().gfee||{})[k]||null;
const gdCnt=k=>!!k&&(!!(gdC().gcnt||{})[k]||k==='سکه پارسیان');
const feeTx=v=>!(+v>0)?'':+v<=100?toFa(String(Math.round(+v*100)/100))+'٪':fmt(Math.round(+v));
const gdNamed=x=>!!(x&&x.a==='gold'&&!x.pul&&x.cat&&!gdNoFee(x.cat)&&goodsList().includes(x.cat));
/* بازبینی گزارش‌ها: وزن ردیف طلای سندِ ثبت‌شده = همان وزنی که سند با آن حساب شده (n)؛ w ورودی کاربر است و وقتی ردیف «فقط مبلغ» بوده و نرخ سند بعداً عوض شده کهنه می‌ماند (موجودی با سند نمی‌خواند).
   ردیف «مانده قبلی» (طلا، سکه یا ارز) بدهی/طلب از قبل است، نه کالایی که به مغازه آمده یا رفته → در موجودی و گردش هیچ کالایی شمرده نمی‌شود (قبلاً فقط برای طلا رعایت می‌شد) */
const xrWt=x=>x&&x.a==='gold'&&+x.w>0&&!+x.am?+x.w:x&&x.n!=null&&isFinite(+x.n)?+x.n:(parseFloat(x&&x.w)||0);
/* v121.8 cut = «تا تاریخ» (خلاصه وضعیت): موجودی در پایان آن روز — سندهای بعد از آن روز حساب نمی‌شود؛ اگر موجودی اولیه (gstk) بعد از آن روز ثبت شده، موجودی آن روز = همان موجودی اولیه − حرکت‌های بین آن روز و ثبت موجودی اولیه. بدون cut همان قبلی (و حافظه __gsc) */
/* v122.0 F = گردآورنده («گردش موجودی»): هر حرکت با همان کلید و همان قاعده به F(k,w,n,at,dt,cx) داده می‌شود (cx = سند و ردیف)، بی‌توجه به موجودی اولیه؛ چیزی جمع زده نمی‌شود */
/* v128.9 خواسته صاحب اپ: گردش بعد از اصلاح انبار برای فهرست تکه‌ها */ function gdStockAll(cut,F,afterBase=false){if(!cut&&!F&&window.__gsc)return window.__gsc;const M=new Map(),B=gdC().gstk||{},cT=cut?cut+'T23:59:59.999Z':'';let cx=null;
  const mv=(k,w,n,at,rc,dt)=>{if(!k)return;if(F&&!afterBase){F(k,+w||0,+n||0,String(at||''),dt||'',cx);return}const b=B[k];
    if(cut){const late=dt?dt>cut:String(at||'')>cT;if(b&&b.at&&String(b.at).slice(0,10)>cut){if(!late||String(at||'')>String(b.at))return;w=-w;n=-n;rc=0}else{if(late)return;if(b&&b.at&&String(at||'')<=String(b.at))return}}
    else if(b&&b.at&&String(at||'')<=String(b.at))return;if(F){F(k,+w||0,+n||0,String(at||''),dt||'',cx);return}let o=M.get(k);if(!o)M.set(k,o={w:0,n:0,rc:0});o.w+=w||0;o.n+=n||0;if(rc)o.rc++;if(at&&(!o.la||String(at)>o.la))o.la=String(at)};
  for(const c of custs){if(!c||c.del||c.sys)continue;for(const t of c.txs||[]){if(!t||t.del||t.type!=='inv')continue;const at=t.at0||t.at,dt=t.date||'';
    /* v115.7: آبشده شرطی که فروخته/تحویل شده از موجودی شرطی کم می‌شود (نه آبشده)؛ وقتی عیارش ثبت شد همان‌جا به آبشده منتقل می‌شود (مثل ورودی‌اش) */
    const shOut=(o,w)=>{if(!(o.sh===1||(o.sh===2&&o.sht)))return false;mv(STK_SH,-w,0,at,0,dt);if(o.sh===2){mv(STK_SH,w,0,o.sht,0);mv('آبشده',-w,0,o.sht,0)}return true};
    (t.items||[]).forEach((it,i)=>{cx={c,t,o:it,i:'i'+i};if(it.ab&&shOut(it,+it.w||0))return;mv(it.k,-(+it.w||0),-(+it.cnt||0),at,0,dt)});
    for(const [xi,x] of (t.xr||[]).entries()){if(!x||x.pul||x.ga||x.hv||x.cat==='مانده قبلی')continue;cx={c,t,o:x,i:'x'+xi};const s=x.t==='buy'||x.t==='in'?1:-1;
      if(x.a==='gold'){if(x.cat==='مانده قبلی')continue;
        if(x.cat==='آبشده'&&s<0&&!x.pz&&shOut(x,xrWt(x)))continue;
        if(x.cat==='آبشده'&&s>0&&!x.pz&&(x.sh===1||(x.sh===2&&x.sht))){const w=xrWt(x);mv(STK_SH,w,0,at,1,dt);if(x.sh===2){mv(STK_SH,-w,0,x.sht,0);mv('آبشده',w,0,x.sht,1)}continue}
        const k=x.pz?'سکه پارسیان':!x.cat||x.cat==='تعویض'||x.cat==='مرجوعی'?'متفرقه':x.cat;mv(k,s*xrWt(x),s*(+x.cnt||0),at,s>0,dt)}
      else mv(x.a,0,s*(parseFloat(x.q)||0),at,s>0,dt)}}}
  if(F)return null;
  for(const k in B){const b=B[k]||{},o=M.get(k)||{w:0,n:0,rc:0};o.w+=+b.w||0;o.n+=+b.n||0;o.base=1;M.set(k,o)}
  M.forEach(o=>{o.w=Math.round(o.w*1000)/1000;o.n=Math.round(o.n*1000)/1000});return cut?M:(window.__gsc=M)}
const gdSgn=(v,t)=>(v<0?'−':'')+t(Math.abs(v));
/* v111.3: موجودی با علامت: مثبت «+» سبز، منفی «−» قرمز */
const gdSg2=(v,t)=>(v<0?'−':v>0?'+':'')+t(Math.abs(v));
/* متن موجودی یک کالا ('' = چیزی برای نشان دادن نیست) */
/* v102.2 (صاحب اپ: «موجودی کالاها را برای ساخته و همه چیز در لیست حتماً می‌خواهم»): موجودی همیشه نشان داده می‌شود — بدون رسید و موجودی اولیه هم
   (صفر، یا منفی وقتی فقط فروش خورده)؛ غیر طلا (سایر) فقط تعداد */
function gdStkTx(k){if(!k)return '';const o=gdStockAll().get(k)||{w:0,n:0};if(XA[k])return gdSgn(o.n||0,qFmt)+' '+esc(XA[k].u||'عدد');if(gCat(k)==='سایر')return gdSgn(o.n||0,qFmt)+' عدد';return gdSgn(o.w||0,wFmt)+' گرم'+(gdCnt(k)||o.n?' · '+gdSgn(o.n||0,qFmt)+' عدد':'')}
/* بلوک کنار هر ردیف فهرست: موجودی (پررنگ) و زیرش فی خرید · فی فروش */
function gdEx(k){if(!k)return '';const st=gdStkTx(k),o=gdStockAll().get(k),f=gdFee(k),neg=!!st&&o&&(XA[k]||gCat(k)==='سایر'?o.n<0:o.w<0),z=!!st&&!(o&&(XA[k]||gCat(k)==='سایر'?o.n:o.w));
  const fe=f?[+f.b>0?'خرید '+feeTx(f.b):'',+f.s>0?'فروش '+feeTx(f.s):''].filter(Boolean).join(' · '):'';
  return st||fe?`<span class="dkst${neg?' ng':''}${z?' z':''}">${st?`<b>${st}</b>`:''}${fe?`<small>فی ${fe}</small>`:''}</span>`:''}
/* ردیف دریافت/خرید کالا: فی‌هایی که زده شد «فی فعلی» همان کالا می‌شود */
function gdFeeKeep(x){if(!gdNamed(x)||!(x.t==='buy'||x.t==='in'))return;const b=+x.fb||0,s=+x.fs||0;if(!b&&!s)return;const r=cfgRec(1),o=(r.gfee||{})[x.cat]||{},n={b:b||+o.b||0,s:s||+o.s||0};
  if(+o.b===n.b&&+o.s===n.s)return;r.gfee={...(r.gfee||{}),[x.cat]:n};window.__gsc=null}
/* پله‌های اختیاری «فی خرید / فی فروش» برای دریافت و خرید کالای نام‌دار */
/* v127.0 (مالک: «اجرتی که در دریافت از همکار می‌خوره خودکار روی فی خرید بنشیند؛ فی خرید را دوباره نزنم، فقط فی فروش»):
   فی خرید ردیف دریافت/پرداخت طلا = اجرت همان ردیف — درصد اجرت، یا اجرت تومانی ÷ وزن (تومان هر گرم). x.fb خالی = خودکار؛ عدد دیگری بزنند = دستی و دیگر دنبال اجرت نمی‌رود */
const fbAj=x=>{if(!x||!xrAjOn(x))return 0;if(+x.ajP>0)return Math.round(+x.ajP*100)/100;const w=+x.w||0,t=+x.ajT||0;if(!(t>0&&w>0))return 0;const g=Math.round(t/w);return g>100?g:0};
const fbAuto=x=>!(x.fb!=null&&x.fb!=='')&&fbAj(x)>0;
const gdFeeSteps=x=>gdNamed(x)&&(x.t==='buy'||x.t==='in')?[stS('fb','فی خرید','','dec',()=>x.fb!=null&&x.fb!==''?x.fb:(fbAj(x)||(gdFee(x.cat)||{}).b||''),v=>{const a=fbAj(x);x.fb=a>0&&+v===a?'':v},{opt:1,fm:v=>+v?feeTx(v)+(fbAuto(x)?' · از اجرت':''):null,ph:fbAj(x)?'فی خرید · خودکار همان اجرت؛ اگر فرق دارد بزنید':'فی خرید · تا ۱۰۰ = درصد، بیشتر = تومان'}),stS('fs','فی فروش','','dec',()=>x.fs!=null&&x.fs!==''?x.fs:((gdFee(x.cat)||{}).s||''),v=>x.fs=v,{opt:1,fm:v=>+v?feeTx(v):null,ph:'فی فروش · تا ۱۰۰ = درصد، بیشتر = تومان'})]:[];

/* ---------- پنجره «فی و موجودی» ---------- */
let GI=null;
const giNum=id=>{const e=$(id);return e?decIn(toEn(e.value).replace(/,/g,'')):''};
function gdInfoHTML(){const k=GI.k,isX=!!XA[k],o=gdStockAll().get(k),f=gdFee(k)||{},st=gdStkTx(k),cn=GI.cn;
  const fld=(id,lab,v,ph,u)=>`<label class="gif" for="${id}"><span>${lab}</span><span class="gifv"><input id="${id}" class="ltr" inputmode="decimal" autocomplete="off" value="${esc(v===0||v?String(v):'')}" placeholder="${ph}"><i id="${id}u">${u||''}</i></span></label>`;
  return `<div class="sh-h"><div><b>فی، عکس و موجودی</b><small class="shsub">«${esc(XA[k]?XA[k].t:k)}»</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  ${gimPick('i')}<div class="gih">${ic('coin')}<span class="tx"><small>موجودی از روی سندها</small><b class="${o&&(isX?o.n<0:o.w<0)?'ng':''}">${st||'هنوز دریافتی ثبت نشده'}</b></span></div>
${gdNoFee(k)?'':`  <div class="gil">فی (قیمت تمام‌شده و قیمت فروش)</div>
  <div class="gic">${fld('giB','فی خرید',+f.b||'','چقدر برای ما تمام شده',feeTx(f.b))}${fld('giS','فی فروش',+f.s||'','چقدر می‌خواهیم بفروشیم',feeTx(f.s))}</div>
  <small class="gin">عدد تا ۱۰۰ درصد حساب می‌شود (مثلاً ۷ = ۷٪)؛ بیشتر از آن تومان (هر ${isX?esc(XA[k].u||'عدد'):'گرم'}).</small>
`}  <div class="gil">موجودی فعلی <i>اگر با انبار نمی‌خواند</i></div>
  <div class="gic">${isX?'':fld('giW','وزن موجود','','مثلاً ۱۲۵.۴','گرم')}${isX||cn?fld('giN','تعداد موجود','','مثلاً ۱۲',isX?esc(XA[k].u||'عدد'):'عدد'):''}</div>
  <small class="gin">خالی بماند = همان موجودی سندها. اگر عدد بزنید، موجودی از همین لحظه با این عدد شروع می‌شود و سندهای بعدی رویش می‌نشیند.</small>
  ${isX||k==='سکه پارسیان'?'':`<label class="sw gisw"><input type="checkbox" id="giC"${cn?' checked':''} data-act="gdInfoCn"><span class="tr"></span><span class="sbt"><b>این کالا تعدادی است</b><small>در فروش و دریافت «تعداد» هم پرسیده می‌شود</small></span></label>`}
  <button class="xgo" data-act="gdInfoSave">${ic('check')} ذخیره</button>`}
function gdInfoBind(){['giB','giS'].forEach(id=>{const e=$(id),u=$(id+'u');if(e)e.oninput=()=>{e.value=decIn(toEn(e.value).replace(/,/g,''));if(u)u.textContent=feeTx(e.value)}});['giW','giN'].forEach(id=>{const e=$(id);if(e)e.oninput=()=>{e.value=decIn(toEn(e.value).replace(/,/g,''))}})}
ACT.gdInfo=d=>{const k=d.k;if(!k)return;if(!can('goods')&&!can('stock')){toast('دسترسی «تعریف کالا و اتیکت» برای حساب شما فعال نیست',true);return}GI={k,cn:gdCnt(k),img:gimOf(k)};sheet(gdInfoHTML());gdInfoBind()};
ACT.gdInfoCn=()=>{if(!GI)return;const keep={};['giB','giS','giW','giN'].forEach(id=>{const e=$(id);if(e)keep[id]=e.value});const c=$('giC');GI.cn=!!(c&&c.checked);$('sheet').innerHTML=gdInfoHTML();gdInfoBind();Object.keys(keep).forEach(id=>{const e=$(id);if(e){e.value=keep[id];if(e.oninput)e.oninput()}})};
ACT.gdInfoSave=()=>{if(!GI)return;const k=GI.k,isX=!!XA[k],r=cfgRec(1),b=+giNum('giB')||0,s=+giNum('giS')||0,w=giNum('giW'),n=giNum('giN');
  if(b>0&&s>0&&(b<=100)===(s<=100)&&s<b){askWarn({t:'فی فروش از فی خرید کمتر است',h:'فی خرید <b>'+feeTx(b)+'</b> و فی فروش <b>'+feeTx(s)+'</b> زده شده؛ با این فی، فروش این کالا ضرر است.',ok:'اصلاح می‌کنم'});return}
  if(!gdNoFee(k)){r.gfee={...(r.gfee||{})};if(b||s)r.gfee[k]={b,s};else delete r.gfee[k]}
  /* v120.6 عکس کالا */r.gimg={...(r.gimg||{})};if(GI.img)r.gimg[k]=GI.img;else delete r.gimg[k];
  if(!isX&&k!=='سکه پارسیان'){r.gcnt={...(r.gcnt||{})};if(GI.cn)r.gcnt[k]=1;else delete r.gcnt[k]}
  if(w!==''||n!==''){const o=gdStockAll().get(k)||{w:0,n:0};r.gstk={...(r.gstk||{}),[k]:{w:isX?0:(w!==''?+w||0:o.w),n:n!==''?+n||0:(isX||GI.cn?o.n:0),at:ns()}}}
  saveCu();window.__gsc=null;logA('cust','فی و موجودی کالا',k+(b?' | فی خرید '+feeTx(b):'')+(s?' | فی فروش '+feeTx(s):'')+(w!==''||n!==''?' | موجودی '+gdStkTx(k):''));GI=null;closeSheet();if(typeof gdRe==='function')gdRe();if(cur==='stock')render();toast('ذخیره شد')};

/* ===== v92.5 (خواسته صاحب اپ: «یک قسمتی برای موجودی کالاها و ادیت مانده‌هایشان می‌خواهیم؛ اصلاح موجودی باید انجام شود») =====
   صفحه «موجودی کالاها» (stock): همه طلاها، کالاهای مغازه، سکه‌ها و ارزها با موجودی‌شان (حتی منفی و صفر)، جستجو و فیلتر.
   زدن هر ردیف = پنجره «اصلاح موجودی»، هم‌شکل اصلاح موجودی بانک: موجودی در برنامه، موجودی واقعی، یک کارت اختلاف، «ثبت».
   ثبت = پایه تازه gstk[k] از همین لحظه (سندهای بعدی رویش می‌نشینند) + یک سطر در cfg.gstkL (۸۰ اصلاح آخر: چه کسی، کی، از چه به چه) + تاریخچه. */
let STK={q:'',f:'all'},SKX=null;
const stkCan=()=>can('stock');
const stkGoods=()=>goodsList().filter(k=>!['آبشده',STK_SH,'متفرقه','سکه','سکه پارسیان'].includes(k)&&!XA[k]&&!['سکه','ارز'].includes(gCat(k)));
/* همه ردیف‌ها: [کلید، نام، گروه g/c/f، تعدادی؟] */
/* v101.0 (صاحب اپ: «هر موجودی از کالا باید در لیست باشد و بشود اصلاح کرد؛ کالاهای ساخته و غیره، همه چیز»): گروه‌ها g طلای خام (آبشده، شرطی، متفرقه، پارسیان)،
   m طلای ساخته (کالاهای نوع ساخته)، o غیر طلا (نوع «سایر»: فقط تعداد)، c سکه، f ارز؛ هر کالایی که در سندی جابه‌جا شده هم می‌آید، حتی اگر در فهرست کالاهای مغازه نباشد */
function stkAll(cut){xaSync();const M=gdStockAll(cut),RAW=['آبشده',STK_SH,'متفرقه','سکه پارسیان'],seen=new Set(RAW),L=RAW.map(k=>[k,k,'g']),gd=[...stkGoods()];
  for(const k of M.keys())if(k&&!seen.has(k)&&!XA[k]&&!gd.includes(k)&&k!=='سکه'&&!['سکه','ارز'].includes(gCat(k)))gd.push(k);
  gd.forEach(k=>{if(seen.has(k))return;seen.add(k);L.push([k,k,gCat(k)==='سایر'?'o':'m'])});
  for(const k in XA)L.push([k,XA[k].t||k,XA[k].k==='f'?'f':'c']);
  return L.map(([k,t,g])=>{const o=M.get(k)||{w:0,n:0},isX=g==='c'||g==='f'||g==='o';return {k,t,g,isX,cn:isX||gdCnt(k),w:isX?0:o.w,n:o.n,v:isX?o.n:o.w,base:!!o.base,la:o.la||''}})}
const stkDay=at=>{const d=new Date(at);if(isNaN(d))return '';const [,jm,jd]=g2j(d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()));return toFa(jd)+' '+JM[jm-1]};
const stkLast=k=>((gdC().gstkL||[]).find(z=>z.k===k))||null;
const stkVal=r=>r.isX?gdSgn(r.n,qFmt)+' <i>'+esc((XA[r.k]||{}).u||'عدد')+'</i>':gdSgn(r.w,wFmt)+' <i>گرم</i>';
/* v129.2 خواسته صاحب اپ: نشانه‌های مجزا برای انواع موجودی. */ Object.assign(IC,{
 skBar:'<path d="M3 16l2-7 11-5 5 4v7l-11 5zM5 9l6 3 10-4m-10 4-1 8M9 8l4-2"/>',
 skGem:'<path d="M3 9l4-5h10l4 5-9 12zM3 9h18M9 9l3 12 3-12-3-5z"/>',
 skScrap:'<path d="M3 16l3-6 6 2 1 7-7 1zM10 8l2-5 6 1 1 5-4 2zM16 15l4-2 2 5-5 2z"/>',
 skAssay:'<path d="M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8m-5 3h.1m3 1h.1"/>',
 skPack:'<rect x="4" y="2.5" width="16" height="19" rx="3"/><circle cx="12" cy="10" r="4"/><path d="M9 17h6"/>',
 skBox:'<path d="M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 4l9 5v4"/>',
 skScale:'<path d="M3 7l9-2 9 2M12 3v17m-5 1h10M5 7l-3 8h6zm14 0-3 8h6z"/>',
 skCoin:'<circle cx="12" cy="12" r="9"/><path d="M12 6l1.8 3.8 4.2.6-3 3 .7 4.1-3.7-2-3.7 2 .7-4.1-3-3 4.2-.6z"/>',
 skNeck:'<path d="M3 3q0 11 9 12 9-1 9-12M12 15l3 3-3 4-3-4z"/>',
 skHoop:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><path d="M5 6l2 2m10 8 2 2"/>',
 skEar:'<circle cx="7" cy="5" r="2"/><circle cx="17" cy="5" r="2"/><path d="M7 8c-9 15 9 15 0 0zm10 0c-9 15 9 15 0 0z"/>'
});
const skSymbol=r=>r.k===STK_SH?'skAssay':r.k==='آبشده'?'skBar':r.k==='متفرقه'?'skScrap':r.k==='سکه پارسیان'?'skPack':r.g==='c'?'skCoin':r.g==='f'?'usd':r.g==='o'?'skBox':/انگشتر|حلقه/.test(r.t)?'ring':/النگو|دستبند/.test(r.t)?'skHoop':/گوشوار/.test(r.t)?'skEar':/زنجیر|گردن/.test(r.t)?'skNeck':'skGem';
const stkIc=r=>ic(skSymbol(r));
const skMatch=(r,f)=>f==='all'||(f==='neg'?r.v<0:f==='pos'?r.v>0:f==='zero'?!r.v:r.g===f);
/* v111.0 (صاحب اپ: «طراحی این قسمت بهتر و دلچسب‌تر، شبیه نرم‌افزارهای قوی»): ردیف تمیز — آیکون رنگی گروه، نام، یک خط اطلاعات مفید
   (آخرین اصلاح یا آخرین حرکت، تعداد)، عدد با ارقام هم‌عرض و واحد ریز؛ منفی = عدد قرمز + برچسب «منفی»، صفر = کم‌رنگ */
function stkRow(r,i){const L=stkLast(r.k),sub=[L&&(!r.la||L.at>=r.la)?'اصلاح '+stkDay(L.at)+(L.by?' · '+esc(L.by):''):r.la?'آخرین گردش '+stkDay(r.la):r.base?'موجودی دستی':'بدون گردش',!r.isX&&r.cn&&r.n?gdSgn(r.n,qFmt)+' عدد':'',r.k===STK_SH?'با ثبت عیار به آبشده می‌رود':''].filter(Boolean).join(' · ');
  return `<button type="button" class="sk2r${r.v<0?' ng':r.v>0?' ps':' zr'}" data-act="stkFix" data-mode="view" data-k="${esc(r.k)}" style="--i:${Math.min(i,14)}">${gimOf(r.k)?`<span class="sk2i g-${r.g} gdph" data-gi="ring">${gimImg(gimOf(r.k))}</span>`:`<span class="sk2i g-${r.g} ${skSymbol(r)}">${stkIc(r)}</span>`}<span class="tx"><b>${esc(r.t)}</b><small>${sub}</small></span><span class="sk2v">${r.v?`<b>${r.isX?gdSgn(r.n,qFmt):gdSgn(r.w,wFmt)}</b><i>${r.v<0?'<em>کسری</em>':''}${r.isX?esc((XA[r.k]||{}).u||'عدد'):'گرم'}</i>`:'<b>۰</b><i>ناموجود</i>'}</span>${ic('chev')}</button>`}
function stkListHTML(){const q=nzName(STK.q||''),f=STK.f,A=stkAll(),Q=srQ(STK.q||''),L=A.filter(r=>skMatch(r,f)&&(!Q||srHit(r.t+' '+r.k,Q)));
  /* v129.4 خواسته صاحب اپ: فیلتر فعال و تعداد نتایج */ const info=f==='all'&&!q?'':`<div class="sqfound"><b>${({neg:'کسری',pos:'موجود',zero:'ناموجود'})[f]||STKF.find(a=>a[0]===f)?.[1]||'کالاها'} · ${fmt(L.length)} قلم</b><button data-act="skReset">${ic('x')} نمایش همه</button></div>`;
  if(!L.length)return info+`<div class="sk2e"><span>${ic(q?'search':'check')}</span><b>${q?'چیزی با این نام پیدا نشد':f==='neg'?'موجودی منفی نداریم':'موردی نیست'}</b><small>${q?'نام کالا، سکه یا ارز را کوتاه‌تر بنویسید':'همه چیز مرتب است'}</small></div>`;
  let h=info,i=0;STK.z=STK.z||{};for(const [g,t] of STKG){const R0=L.filter(r=>r.g===g);if(!R0.length)continue;
    /* v111.0: موجودها اول (بیشترین بالا)، بعد منفی‌ها، بی‌موجودی‌ها آخر؛ بیش از سه قلم بی‌موجودی (بی‌جستجو) در یک ردیف جمع می‌شود */
    // v130.1 خواسته صاحب اپ: کالاهای صفرشده با سابقه از ردیف‌های بدون گردش جدا و همیشه نمایان بمانند.
    const past=R0.filter(r=>!r.v&&(r.base||r.la));
    const pos=R0.filter(r=>r.v>0).sort((a2,b2)=>b2.v-a2.v),ngs=R0.filter(r=>r.v<0).sort((a2,b2)=>a2.v-b2.v),zs=R0.filter(r=>!r.v&&!r.base&&!r.la),fold=!q&&f!=='zero'&&f!=='neg'&&zs.length>3&&!STK.z[g],R=[...pos,...ngs];const sw=g==='g'||g==='m'?Math.round(R.reduce((a,r)=>a+r.w,0)*1000)/1000:null;const ng=R0.filter(r=>r.v<0).length;h+=`<section class="sk2g"><div class="sk2gh"><b>${t}</b><span>${toFa(R0.length)} قلم${ng?` · <em>${toFa(ng)} منفی</em>`:''}</span>${sw!=null?`<strong class="${sw<0?'ng':sw>0?'ps':''}">${gdSgn(sw,wFmt)}<i>گرم</i></strong>`:''}</div><div class="sk2c">${R.map(r=>stkRow(r,i++)).join('')}${past.length?`<div class="sqoldhead">${ic('sort')} موجودی صفر · دارای سابقه (${fmt(past.length)})</div>${past.map(r=>stkRow(r,i++)).join('')}`:''}${past.length&&zs.length&&!fold?`<div class="sqoldhead">${ic('skBox')} بدون گردش (${fmt(zs.length)})</div>`:''}${fold?'':zs.map(r=>stkRow(r,i++)).join('')}${zs.length>3&&!q&&f!=='zero'&&f!=='neg'?`<button type="button" class="sk2z" data-act="stkZ" data-g="${g}"><span>${ic(fold?'plus':'x')}</span><b>${fold?toFa(zs.length)+' قلم ناموجود':'بستن قلم‌های بدون موجودی'}</b><small>${fold?esc(zs.slice(0,3).map(r=>r.t).join('، '))+'…':''}</small></button>`:''}</div></section>`}return h}
ACT.stkZ=d=>{STK.z=STK.z||{};STK.z[d.g]=!STK.z[d.g];const L=$('stkL');if(L){L.classList.add('noan');L.innerHTML=stkListHTML()}};
const STKG=[['g','طلای خام'],['m','طلای ساخته'],['o','غیر طلا'],['c','سکه'],['f','ارز']];
function stkHeroHTML(){const A=stkAll(),R3=v=>Math.round(v*1000)/1000,gw=R3(A.filter(r=>r.g==='g').reduce((s2,r)=>s2+r.w,0)),mw=R3(A.filter(r=>r.g==='m').reduce((s2,r)=>s2+r.w,0)),tw=R3(gw+mw),
    bc=typeof bclData==='function'?bclData().filter(x=>!x.s).length:0;
  const filter=(f,content)=>`<button type="button" class="${STK.f===f?'on':''}" data-act="stkF" data-tg="1" data-f="${f}" aria-pressed="${STK.f===f}">${content}</button>`;
  const part=(f,i,t,w)=>filter(f,`<span>${ic(i)}${t}</span><bdi dir="ltr">${gdSgn(w,wFmt)}</bdi> <small>گرم</small>`);
  return `<div class="sqhero"><div class="sqhead"><span>${ic('skScale')} جمع ثبت‌شدهٔ طلا</span><button data-act="bcGo">${ic('bcd')} اتیکت‌ها ${bc?fmt(bc):''}</button></div>
  <div class="sqtotal"><bdi dir="ltr">${gdSgn(tw,wFmt)}</bdi> گرم</div>
  <div class="sqsplit">${part('g','skBar','طلای خام',gw)}${part('m','skGem','طلای ساخته',mw)}</div></div>
  <div class="sqstats">${[['pos','check','موجود'],['neg','info','کسری'],['zero','skBox','ناموجود']].map(([f,i,t])=>filter(f,`<span>${ic(i)}${t}</span><b>${fmt(A.filter(r=>skMatch(r,f)).length)} <small>قلم</small></b>`)).join('')}</div>`}
const STKF=[['all','همه','list'],['g','خام','skBar'],['m','ساخته','skGem'],['c','سکه','skCoin'],['f','ارز','usd'],['o','سایر','skBox']];
function vStock(){const A=stkAll(),cn=f=>A.filter(r=>skMatch(r,f)).length;
  return `<div class="stkp sk2 sqpage">${stkHeroHTML()}
  <div class="fsearch stkq sk2q">${ic('search')}<input id="stkQ" type="search" value="${esc(STK.q||'')}" placeholder="جستجوی کالا، سکه یا ارز…" autocomplete="off" enterkeyhint="search" aria-label="جستجوی کالا"></div>
  <div class="stkf sk2f" style="--cols:${STKF.filter(([k])=>k==='all'||cn(k)).length}" role="tablist">${STKF.map(([k,t,i])=>{const n=cn(k);return k!=='all'&&k!=='neg'&&!n?'':`<button type="button" role="tab" aria-selected="${STK.f===k}" class="${STK.f===k?'on':''}${k==='neg'&&n?' ngf':''}" data-act="stkF" data-f="${k}">${ic(i)}${t}</button>`}).join('')}</div>
  <div id="stkL">${stkListHTML()}</div>
  <div class="stkn">${stkCan()?'روی هر ردیف بزنید: موجودی‌ها، گردش کالا و اصلاح موجودی.':'اصلاح موجودی فقط با مدیر است.'}</div></div>`}
const aStock=()=>'';
ACT.skReset=()=>{STK.q='';STK.f='all';STK.foc=0;render()};
function bindStock(){const q=$('stkQ');if(!q)return;q.oninput=()=>{STK.q=q.value;const L=$('stkL');if(L){L.classList.add('noan');L.innerHTML=stkListHTML()}};q.onfocus=()=>{STK.foc=1};q.onblur=()=>{STK.foc=0};
  if(STK.foc&&document.activeElement!==q){try{q.focus({preventScroll:true});q.setSelectionRange(q.value.length,q.value.length)}catch(e){}}}
function stkRe(){if(cur!=='stock')return;const v=$('view'),y=v.scrollTop;render();v.scrollTop=y}
ACT.stkF=d=>{STK.f=d.tg&&STK.f===d.f?'all':d.f||'all';if(d.tg){const L0=document.querySelector('.sqstats'),v=$('view');if(L0&&v)setTimeout(()=>{const y=L0.getBoundingClientRect().top-v.getBoundingClientRect().top+v.scrollTop-8;v.scrollTo({top:Math.max(0,y),behavior:RM()?'auto':'smooth'})},30)}document.querySelectorAll('#view .sqpage [data-tg]').forEach(b=>{b.classList.toggle('on',b.dataset.f===STK.f);b.setAttribute('aria-pressed',String(b.dataset.f===STK.f))});document.querySelectorAll('#view .stkf button').forEach(b=>{const on=b.dataset.f===STK.f;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});const L=$('stkL');if(L){L.classList.remove('noan');L.innerHTML=stkListHTML()}};
/* از «ورود حساب» خانه: برگشت به خانه (بدون باز شدن کشوی تنظیمات) */
ACT.stkGo=()=>{meRet=null;closeSheet();go('stock')};

/* ---------- پنجره «اصلاح موجودی کالا» ---------- */
const skNum=id=>{const e=$(id);if(!e)return '';const v=decIn(toEn(e.value).replace(/,/g,''));return v};
function skRow(){return stkAll().find(r=>r.k===SKX.k)}
function skCalc(){const r=skRow(),w=SKX.w,n=SKX.n,hw=!r.isX&&w!=='',hn=r.cn&&n!=='';return {r,hw,hn,ok:hw||hn,dw:hw?Math.round((+w-r.w)*1000)/1000:0,dn:hn?Math.round((+n-r.n)*1000)/1000:0}}
function skRes(){
  const z=skCalc(),r=z.r;
  if(!z.ok)return '<p class="sqhint">مقدار کل را وارد کنید. اختلاف خودکار محاسبه می‌شود.</p>';
  const row=(old,val,unit,fmt1)=>`<div class="sqpair">${[[old,'قبل از اصلاح'],[val,'بعد از ثبت']].map(([n,l])=>`<div><small>${l}</small><b><bdi dir="ltr">${gdSgn(n,fmt1)}</bdi> ${unit}</b></div>`).join('')}</div>`;
  return (z.hw?row(r.w,+SKX.w,'گرم',wFmt):'')+(z.hn?row(r.n,+SKX.n,r.isX?esc((XA[r.k]||{}).u||'عدد'):'عدد',qFmt):'')+skDiff(z)
}
function skDiff(z){const r=z.r,u=r.isX?esc((XA[r.k]||{}).u||'عدد'):'گرم';

  const d=r.isX?z.dn:z.hw?z.dw:z.dn,du=r.isX||!z.hw?(r.isX?u:'عدد'):'گرم',ex=!r.isX&&z.hw&&z.hn&&z.dn?' · تعداد '+(z.dn>0?'+':'−')+qFmt(Math.abs(z.dn)):'';
  if(!d&&!ex)return `<div class="bf3d ok"><span class="bf3di">${ic('check')}</span><span class="tx"><b>برنامه با انبار یکی است</b><small>اصلاحی لازم نیست</small></span></div>`;
  if(!d)return `<div class="bf3d ok"><span class="bf3di">${ic('check')}</span><span class="tx"><b>وزن یکی است</b><small>فقط تعداد اصلاح می‌شود${ex}</small></span></div>`;
  return `<div class="bf3d ${d>0?'g':'r'}"><span class="bf3di">${ic(d>0?'dIn':'dOut')}</span><span class="tx"><b>${d>0?'به موجودی اضافه می‌شود':'از موجودی کم می‌شود'}</b><small>اصلاح موجودی «${esc(r.t)}»${ex}</small></span><em>${d>0?'+':'−'}${(du==='گرم'?wFmt:qFmt)(Math.abs(d))} <small>${du}</small></em></div>`}
function stkFixHTML(){const r=skRow();if(!r)return '';const L=stkLast(r.k),u=r.isX?esc((XA[r.k]||{}).u||'عدد'):'گرم',can1=stkCan();
  const tab=SKX.tab||'view',edit=tab==='edit'&&can1;
  return `<div class="sh-h"><div><b>${esc(r.t)}</b><small class="shsub">${edit?'اصلاح موجودی':tab==='moves'?'ورود و خروج':'موجودی کالا'}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="bf3 bf4 skw sqdetail">
  <div class="sqnav">${[['view','skBox','موجودی'],['moves','sort','گردش'],...(can1?[['edit','edit','اصلاح']]:[])].map(([k,i,t])=>`<button data-act="skTab" data-tab="${k}" aria-pressed="${tab===k}">${ic(i)}${t}</button>`).join('')}</div>
  ${edit?`<div class="sqcurrent" id="skBefore" ${skCalc().ok?'hidden':''}>${stkIc(r)} موجودی برنامه <b><bdi dir="ltr">${gdSgn(r.v,r.isX?qFmt:wFmt)}</bdi> ${u}</b></div>
  ${r.isX?'':`<div class="ckcl">${ic('skScale')} وزن کل روی ترازو</div><div class="ckbg"><label class="ckbig"><input id="skW" class="ltr" inputmode="decimal" value="${esc(SKX.w)}" placeholder="وزن کل" autocomplete="off" enterkeyhint="done" aria-label="وزن واقعی موجود"><i>گرم</i></label></div>`}
  ${r.cn?`<div class="ckcl">${ic('skBox')} ${r.isX?'مقدار واقعی در انبار':'تعداد موجود <i>اختیاری</i>'}</div><div class="ckbg"><label class="ckbig${r.isX?'':' sm'}"><input id="skN" class="ltr" inputmode="decimal" value="${esc(SKX.n)}" placeholder="تعداد را وارد کنید" autocomplete="off" enterkeyhint="done" aria-label="تعداد موجود"><i>${r.isX?u:'عدد'}</i></label></div>`:''}
  <div class="ckq skq"><button type="button" data-act="skZero">${ic('x')} صفر کردن موجودی</button></div>
  <div id="skL" aria-live="polite">${skRes()}</div><p class="sqhint">فقط موجودی این کالا تغییر می‌کند. سندهای قبلی حفظ می‌شوند.</p>
  <button type="button" class="xgo" data-act="skSave">${ic('check')} ثبت</button>`:r.k==='آبشده'||r.k===STK_SH?abStkHTML(r.k,tab):gdPcsHTML(r.k,tab)}
  ${L?`<div class="skl">${ic('clock')}<span>آخرین اصلاح: ${stkDay(L.at)}${L.by?' · '+esc(L.by):''} · از ${r.isX?gdSgn(+L.n0||0,qFmt):gdSgn(+L.w0||0,wFmt)} به ${r.isX?gdSgn(+L.n||0,qFmt):gdSgn(+L.w||0,wFmt)} ${u}</span></div>`:''}
  ${can1&&!edit?`<button type="button" class="bf3c skfe" data-act="skFee">${ic('gear')} فی، عکس و تنظیم کالا</button>`:''}</div>`}
function skRead(){if($('skW'))SKX.w=skNum('skW');if($('skN'))SKX.n=skNum('skN')}
function skBind(f){['skW','skN'].forEach(id=>{const e=$(id);if(!e)return;selOnFocus(e);e.oninput=()=>{e.value=decIn(toEn(e.value).replace(/,/g,''));skRead();const L=$('skL');if(L)L.innerHTML=skRes();if($('skBefore'))$('skBefore').hidden=skCalc().ok};e.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();e.blur()}}});const el=f&&$(f);if(el)sheetFocus(el)}
ACT.stkFix=d=>{const k=d.k;if(!k)return;SKX={k,w:'',n:'',tab:d.mode==='view'||!stkCan()?'view':'edit'};const r=skRow();if(!r){SKX=null;return}sheet(stkFixHTML());skBind(SKX.tab==='edit'?(r.isX?'skN':'skW'):'')};
ACT.skTab=d=>{
  if(!SKX||d.tab===SKX.tab||!['view','moves','edit'].includes(d.tab)||d.tab==='edit'&&!stkCan())return;
  skRead();SKX.tab=d.tab;sheet(stkFixHTML());$('sheet').scrollTop=0;skBind()
};
ACT.skZero=()=>{if(!SKX)return;const r=skRow();if(!r.isX)SKX.w='0';if(r.cn)SKX.n='0';$('sheet').innerHTML=stkFixHTML();skBind()};
ACT.skFee=()=>{if(!SKX)return;const k=SKX.k;SKX=null;ACT.gdInfo({k})};
ACT.skSave=()=>{if(!SKX||SKX.tab!=='edit')return;if(!stkCan()){toast('اصلاح موجودی فقط با مدیر است',true);return}skRead();const z=skCalc(),r=z.r;
  if(!z.ok){toast('موجودی واقعی را بزنید',true);const e=$(r.isX?'skN':'skW');if(e)e.focus();return}
  if((z.hw&&+SKX.w<0)||(z.hn&&+SKX.n<0)){toast('موجودی نمی‌تواند منفی باشد',true);return}
  if(!z.dw&&!z.dn){toast('موجودی برنامه با انبار یکی است؛ اصلاحی لازم نیست');SKX=null;closeSheet();return}
  const c=cfgRec(1),now=ns(),nw=r.isX?0:(z.hw?+SKX.w||0:r.w),nn=z.hn?+SKX.n||0:(r.cn?r.n:0);
  c.gstk={...(c.gstk||{}),[r.k]:{w:nw,n:nn,at:now}};c.gstkL=[{k:r.k,at:now,by:who(),w0:r.w,n0:r.n,w:nw,n:nn},...(c.gstkL||[])].slice(0,80);
  saveCu();window.__gsc=null;window.__abp=null;const u=r.isX?((XA[r.k]||{}).u||'عدد'):'گرم',fx=v=>r.isX?gdSgn(v,qFmt):gdSgn(v,wFmt);
  logA('cust','اصلاح موجودی کالا',r.t+' | از '+fx(r.isX?r.n:r.w)+' به '+fx(r.isX?nn:nw)+' '+u+(!r.isX&&z.hn&&z.dn?' | تعداد '+qFmt(nn):''));
  SKX=null;closeSheet();stkRe();if(typeof gdRe==='function')gdRe();/* v125.0: پله «آبشده موجود» باز در سند هم تازه شود */if(cur==='sell'&&sv&&sv.qa&&(sv.qa.k||sv.qa.x)&&typeof stRe==='function')setTimeout(()=>{try{stRe()}catch(e){}},30);toast('موجودی «'+r.t+'» اصلاح شد · '+fx(r.isX?nn:nw)+' '+u)};

/* ---- v96.1 آبشده‌های موجود (خواسته صاحب اپ، مثل پنجره «تسویه با آبشده» کیمیا: «وقتی می‌خواهیم آبشده تحویل بدهیم فهرست آبشده‌های موجود خودمان را بدهد») ----
   هر ردیف خرید/دریافت آبشده = یک «تکه» با شناسه ثابت pid (ردیف‌های قدیمی: L<شناسه سند>:<ردیف>). ردیف فروش/تحویل آبشده می‌تواند با pc به یک تکه وصل شود.
   موجودی هر تکه = وزنش − خروجی‌های وصل‌شده؛ خروج نامشخص جداگانه در گردش می‌آید.
   اگر «موجودی فعلی» آبشده دستی اصلاح شده باشد: همان عدد یک تکه «موجودی قبلی» است و فقط سندهای بعد از آن شمرده می‌شود (مثل gdStockAll). */
const abIn=x=>!!x&&x.a==='gold'&&!x.pul&&x.cat==='آبشده'&&!x.pz&&(x.t==='buy'||x.t==='in');
const abOutX=x=>!!x&&x.a==='gold'&&!x.pul&&x.cat==='آبشده'&&(x.t==='sell'||x.t==='out');
const abKey=(x,t,i)=>x.pid||'L'+t.id+':'+i;
const abR3=v=>Math.round(v*1000)/1000;
/* v128.9 خواسته صاحب اپ: مبنای هر دو نوع آبشده همان گردش موجودی است. خروج نامعلوم
   از جمع انبار کم می‌شود ولی بدون مدرک به یک تکه مشخص نسبت داده نمی‌شود. */
/* v129.0 خواسته صاحب اپ: اول خروج قطعی، سپس برآورد خروج بی‌نشان فقط از ورودی‌های قبلی همان دسته. سند تغییر نمی‌کند. */ function abAllocate(P,moves){
  const byKey=new Map(),byAng=new Map(),free=[];
  const ang=p=>toEn(String(p.ang||'')).trim(),eligible=(p,m)=>p.sh===m.sh&&(!m.at||p.at<=m.at)&&(!m.date||p.date<=m.date);
  for(const p of P){
    byKey.set(p.key,byKey.has(p.key)?null:p);
    const k=ang(p);if(!k)continue;
    if(!byAng.has(k))byAng.set(k,[]);
    byAng.get(k).push(p)
  }
  for(const m of moves){
    if(m.delta>=0)continue;
    if(!m.pc&&!ang(m)){free.push(m);continue}
    const matches=m.pc?[byKey.get(m.pc)]:(byAng.get(ang(m))||[]).filter(p=>eligible(p,m)&&(!m.lab||nzName(p.lab||'')===nzName(m.lab)));
    const p=matches.length===1&&matches[0];
    if(!p||p.sh!==m.sh){m.unknown=true;continue}
    p.av=abR3(p.av+m.delta);m.link=p.key;
    if(p.av<0)m.over=true
  }
  for(const m of free){
    let left=-m.delta;
    for(const p of P){
      if(p.av<=0||!eligible(p,m)||(m.lab&&nzName(m.lab)!==nzName(p.lab||'')))continue;
      const used=Math.min(left,p.av);
      p.av=abR3(p.av-used);left=abR3(left-used);
      p.estimated=m.estimated=true;
      if(!left)break
    }
    if(left)m.unknown=true
  }
}
function abLedger(ex='',cut){
  ex=String(ex??'');
  const C=window.__abp;if(!cut&&C&&C.k===ex)return C;
  const P=[],moves=[],B=gdC().gstk||{},groups=[new Map(),new Map()];
  for(const [sh,key] of ['آبشده',STK_SH].entries()){
    const b=B[key];if(!b||!(+b.w>0))continue;
    const at=String(b.at||'');
    P.push({key:sh?'BS':'B',w:+b.w,av:+b.w,ay:sh?0:750,sh,base:1,at,date:at.slice(0,10)})
  }
  /* عیار خوردن دو حرکت مخالف در شرطی دارد. بعد از اعمال تاریخ اصلاح، خالص هر ردیف ملاک است. */ gdStockAll(cut,(k,w,n,at,dt,ctx)=>{
    if(!ctx||!w||k!=='آبشده'&&k!==STK_SH)return;
    const sh=+(k===STK_SH),M=groups[sh],{c,t,o,i}=ctx;
    if(ex&&String(t.id)===ex&&!abIn(o))return;
    const prev=M.get(o);
    if(prev){prev.delta=abR3(prev.delta+w);return}
    M.set(o,{delta:w,sh,at,date:dt||at.slice(0,10),tx:t.id,no:t.no,cid:c.id,cu:cuName(c),
      key:abIn(o)?String(abKey(o,t,i.slice(1))):'',pc:o.pc?String(o.pc):'',ay:sh?0:+o.ay||750,
      ang:o.ang||'',lab:o.lab||'',ds:o.ds||'',ph:xrPh(o)})
  },true);
  for(const M of groups)for(const m of M.values()){
    if(!m.delta)continue;
    moves.push(m);
    if(m.delta>0)P.push({...m,key:m.key||'A'+m.tx+':'+m.sh+':'+P.length,w:m.delta,av:m.delta})
  }
  moves.sort((a,b)=>a.at.localeCompare(b.at));
  P.sort((a,b)=>a.at.localeCompare(b.at));
  abAllocate(P,moves);
  const net=['آبشده',STK_SH].map((k,i)=>abR3(moves.reduce((s,m)=>m.sh===i?s+m.delta:s,+(B[k]?.w||0))));
  const result={k:ex,L:P,moves,net};
  if(!cut)window.__abp=result;
  return result
}
function abBase(ex,cut){return abLedger(ex,cut).L}
/* سند باز: فقط خروج‌های دیگر از موجودی قابل انتخاب کم می‌شوند. */
function abPending(){
  const a=sv.qa||{},rows=[];
  (sv.items||[]).forEach((it,i)=>{if(it.ab&&!(a.k&&!a.x&&a.i===i))rows.push(it)});
  (sv.xr||[]).forEach((x,i)=>{if(abOutX(x)&&a.x?.i!==i)rows.push({...x,w:xrCalc(x,sv.rate).n})});
  return rows
}
function abList(o){
  const hs=sv&&cur==='sell',B=abBase(hs&&sv.edit?sv.edit.tx:''),L=B.map(p=>({...p}));
  if(hs)abAllocate(L,abPending().map(x=>({pc:String(x.pc||''),ang:x.ang,lab:x.lab,sh:+(x.sh===1),date:sv.date,delta:-(+x.w||0)})));
  return L.filter(p=>p.av>0.0004&&(!o||!!p.sh===(o.sh===1)))
}
/* v128.9 خواسته صاحب اپ: ثبت خودکار و ذخیره سند هم سقف تکه انتخاب‌شده را بررسی کنند. */ function abDocError(){
  if((sv.items||[]).some(o=>o.ab&&!ayValid(o.ay??750))||(sv.xr||[]).some(o=>o.a==='gold'&&o.cat==='آبشده'&&!ayValid(o.ay??750)))return ayMsg;
  const usage=(t,draft)=>{
    const m=new Map(),add=(o,w)=>{if(o.pc){const k=String(o.pc);m.set(k,abR3((m.get(k)||0)+w))}};
    for(const it of t.items||[])if(it.ab)add(it,+it.w||0);
    for(const x of t.xr||[])if(abOutX(x)&&x.pc)add(x,draft?xrCalc(x,t.rate).n:xrWt(x));
    return m
  };
  const need=usage(sv,true);if(!need.size)return '';
  const old=sv.edit&&(svCu()?.txs||[]).find(t=>String(t.id)===String(sv.edit.tx)&&!t.del);
  const prev=old?usage(old,false):new Map(),P=abBase(old?.id||'');
  for(const o of [...(sv.items||[]).filter(it=>it.ab),...(sv.xr||[]).filter(abOutX)]){
    if(!o.pc)continue;
    const p=P.find(z=>z.key===String(o.pc));
    if(p&&!p.base&&(!!p.sh!==(o.sh===1)||(!p.sh&&+o.ay&&+o.ay!==p.ay)))return 'عیار یا وضعیت شرطی با تکه انتخاب‌شده یکسان نیست؛ تکه را دوباره انتخاب کنید'
  }
  for(const [k,w] of need){
    if(w<=(prev.get(k)||0))continue;
    const p=P.find(z=>z.key===k);
    if(!p||p.av<=0)return 'تکه آبشده انتخاب‌شده دیگر موجود نیست؛ دوباره انتخاب کنید';
    if(w>p.av+0.0004)return abNm(p)+' · موجودی این تکه '+wFmt(p.av)+' گرم است'
  }
  return ''
}
function abBalance(L,sh,total){
  const sum=abR3(L.reduce((s,p)=>s+p.av,0)),diff=abR3(sum-total);
  return `<div class="abph"><b>${sh?'آبشده شرطی':'آبشده'} · ${toFa(L.length)} تکه</b><small>خالص ${gdSgn(total,wFmt)} گرم</small></div>`+
    (L.some(p=>p.estimated)?'<div class="abdiff">ماندهٔ تخمینی بر اساس کسر از قدیمی‌ترین ورودی‌هاست. برای تطبیق دقیق، تکه را در سند خروج مشخص کنید.</div>':'')+
    (diff?`<div class="abdiff">جمع تکه‌ها ${wFmt(sum)} گرم · ${wFmt(Math.abs(diff))} گرم اختلاف با خالص انبار. خروج بدون تکه یا بیش از وزن تکه را در گردش بررسی کنید.</div>`:'')
}
function abPreview(L,o){
  const sh=o.sh===1,net=abLedger(sv.edit?.tx||'').net[+sh];
  const pending=abPending().filter(x=>(x.sh===1)===sh);
  return abBalance(L,sh,abR3(net-pending.reduce((s,x)=>s+(+x.w||0),0)))
}
const abDate=p=>p.date?payLab(p.date):'';
const abNm=p=>p.base?'موجودی قبلی':[p.ang?'انگ '+toFa(String(p.ang)):'',p.lab||'',p.ds||''].filter(Boolean).join(' · ')||'آبشده';
const abSub=p=>p.base?'از اصلاح موجودی · '+abDate(p):[p.cu?'از '+p.cu:'',abDate(p),p.no?'سند '+toFa(String(p.no)):''].filter(Boolean).join(' · ');
const abAyT=p=>p.sh?'شرطی':'عیار '+toFa(String(p.ay));
/* پله اول اختیاری ردیف فروش/تحویل آبشده: انتخاب از آبشده‌های موجود (وزن، عیار، انگ و آزمایشگاه همان تکه پر می‌شود) */
/* v125.0 (صاحب اپ، عکس «فروش › آبشده» بدون فهرست: «لیست آبشده‌ها این‌جا نیست؟»): پله «آبشده موجود» دیگر بی‌صدا حذف نمی‌شود.
   فهرست خالی = پله در نوار پله‌ها با «ندارد» می‌ماند (ردیف از پله وزن شروع می‌شود، skip0) و زدنش توضیح می‌دهد چرا خالی است:
   موجودی آبشده برنامه صفر/منفی (فروش و تحویل آبشده بیشتر از خرید و دریافت ثبت‌شده) یا همه تکه‌ها در ردیف‌های همین سند انتخاب شده‌اند؛ با «اصلاح موجودی آبشده» همین‌جا. */
function abNoneH(o){const G=gdStockAll(),w=(G.get('آبشده')||{}).w||0,ws=(G.get(STK_SH)||{}).w||0,inDoc=abBase(sv&&sv.edit?sv.edit.tx:'').some(p=>!!p.sh===(o.sh===1)&&p.av>0.0004);
  const t=inDoc?'همه آبشده‌های موجود در ردیف‌های همین سند انتخاب شده‌اند':'آبشده‌ای در موجودی برنامه نیست';
  const s=inDoc?'برای فروش بیشتر، وزن همین ردیف را بزنید یا موجودی را اصلاح کنید':(o.sh===1?ws:w)<=0.0004?'در برنامه فروش و تحویل آبشده بیشتر از خرید و دریافت آبشده ثبت شده است. خرید آبشده را با «خرید › آبشده» ثبت کنید یا موجودی واقعی را این‌جا اصلاح کنید':'تکه‌های خریداری‌شده پیدا نشد؛ موجودی را اصلاح کنید';
  return `<div class="abn0"><span class="abn0i">${ic('coin')}</span><b>${t}</b><small class="abn0m">موجودی آبشده در برنامه: <em${w<0?' class="ng"':''}>${gdSgn(w,wFmt)} گرم</em>${ws?` · آبشده شرطی: <em${ws<0?' class="ng"':''}>${gdSgn(ws,wFmt)} گرم</em>`:''}</small><small>${s}</small>
    <div class="abn0b">${stkCan()?`<button type="button" class="abn0f" data-act="stkFix" data-k="آبشده">${ic('edit')}اصلاح موجودی</button>`:''}<button type="button" class="abn0n" data-act="stPickV" data-v="-">ادامه بدون انتخاب</button></div></div>`}
function stPcS(o){const L=abList(o),E=!L.length&&!o.pc;
  return [stS('pc','آبشده موجود','','pick',()=>o.pc||'',v=>{if(v==='-'){o.pc='';return}const p=abList(o).find(z=>z.key===v);if(!p)return;o.pc=p.key;if(o.sh!==1&&p.ay)o.ay=p.ay;o.lab=p.lab||'';o.ang=p.ang||'';if(p.av>0){o.w=String(p.av);o.amT='';if('am' in o)o.am=''}},
    {opt:1,tbl:(L2,v)=>abPreview(L,o)+abTblH(L2.filter(x=>x.p).map(x=>x.p),{pick:1,cur:v,none:L2.some(x=>x.v==='-')}),
     opts:()=>[...L.map(p=>({v:p.key,p,t:abNm(p),sub:abSub(p),amt:wFmt(p.av)+' گرم',lab:esc(abAyT(p))+(p.av<p.w-0.0004?' · از '+wFmt(p.w):''),ico:'coin',cls:'ab abc'})),{v:'-',t:'بدون انتخاب',sub:'بدون انگ، کسر تخمینی از قدیمی‌ترین ورودی',ico:'plus'}],
     ...(E?{skip0:1,tbl:()=>abNoneH(o)}:{}),
     lab0:v=>{const p=v&&abBase(sv.edit?sv.edit.tx:'').find(z=>z.key===v);return p?abNm(p):E?'ندارد':''}})]}
/* وزن ردیف از موجودی تکه انتخاب‌شده بیشتر نشود */
function stPcN(o){if(!o.pc)return {};const p=abList(o).find(z=>z.key===String(o.pc));if(!p)return {need:()=>true,msg:'این تکه دیگر موجود نیست؛ دوباره انتخاب کنید'};return {need:()=>(o.a?xrCalc(o,sv.rate).n:parseFloat(o.w)||0)>p.av+0.0004,msg:'وزن از موجودی این آبشده بیشتر است · موجود '+wFmt(p.av)+' گرم'}}
/* تسویه طلا (تحویل آبشده): همان تکه‌ها به شکل برچسب بالای وزن */ function gkPcH(){if(!GTK||GTK.m!=='dl'||gkRest()>0||(GTK.cat||'آبشده')!=='آبشده')return '';const L=abList({});if(!L.length)return '';
  return `<div class="gkty abpc" id="gkPcs">${abPreview(L,{})}<div class="gktys">${L.map(p=>`<button type="button" class="gktc abpb${p.key===GTK.pc?' on':''}" data-act="gkPc" data-k="${esc(p.key)}">${ic('check')}<span><b>${wFmt(p.av)} گرم</b><small>${esc(abAyT(p))}${p.base?' · موجودی قبلی':p.ang?' · انگ '+toFa(String(p.ang)):p.cu?' · '+esc(p.cu):''}</small></span></button>`).join('')}</div></div>`}
ACT.gkPc=d=>{if(!GTK)return;gkRead();const p=abList({}).find(z=>z.key===d.k);if(!p)return;if(GTK.pc===p.key)GTK.pc='';else{GTK.pc=p.key;if(p.ay)GTK.ay=p.ay;/* وزن پیش‌فرض: به اندازه مانده طلای سند، نه بیشتر از موجودی تکه */const need=abR3(Math.abs(gkRest())*750/(+GTK.ay||750));GTK.wt=String(need>0?Math.min(p.av,need):p.av)}gkRe()};
/* صفحه موجودی › آبشده: فهرست تکه‌های موجود */ function abStkHTML(k='آبشده',tab='view'){
  const sh=k===STK_SH,{L,moves}=abLedger();
  return skPanel(k,tab,L.filter(p=>!!p.sh===sh&&p.av>0.0004),moves.filter(m=>!!m.sh===sh),true)
}
/* v121.5 (صاحب اپ با عکس کیمیا: «لیست‌هایی که از موجودی‌ها نشان داده می‌شود این شکلی باشد»): فهرست تکه‌های موجود = جدول ستونی مثل کیمیا.
   skTblH: سرستون ثابت (چسبان) + ردیف‌های هم‌قد دوخطی؛ ستون‌ها با --skc (grid). ردیف دکمه است وقتی a دارد. */
function skTblH(H,R,gt,cls){return `<div class="sktb${cls?' '+cls:''}"${gt?` style="--skc:${gt}"`:''}><div class="sktr skth">${H.map(h=>`<span>${h}</span>`).join('')}</div>${R.map(r=>`<${r.a?'button type="button" '+r.a:'div'} class="sktr${r.on?' on':''}${r.cls?' '+r.cls:''}">${r.c.map(c=>`<span>${c}</span>`).join('')}</${r.a?'button':'div'}>`).join('')}</div>`}
const skC2=(b,sm)=>`<b>${b}</b>${sm?`<small>${sm}</small>`:''}`;
/* آبشده: موجودی · عیار · آزمایشگاه (ری‌گیری) · شماره انگ (قبض) · دریافتی از (روز و سند زیرش). گوشی باریک (زیر ۴۴۰px جدول): ستون انگ کنار نمی‌رود،
   زیر نام آزمایشگاه می‌نشیند («انگ ۱۵۶۵۴۵») تا هیچ عددی بریده نشود؛ عریض = همان پنج ستون کیمیا (container query روی .sktb.ab5) */
function abTblH(L,o){o=o||{};const PH=L.some(p=>p.ph&&p.ph.length);const R=L.map(p=>{const an=p.ang?esc(toFa(String(p.ang))):'',ds=esc(p.ds||'');return {a:o.pick?`data-act="stPickV" data-v="${esc(p.key)}"`:o.open&&!p.base?`data-act="gdMvGo" data-cu="${esc(p.cid)}" data-tx="${esc(p.tx)}"`:'',on:o.pick&&p.key===o.cur,cls:p.sh?'sh':'',
    c:[...(PH?[skPhH(p.ph,p.cu)]:[]),skC2(wFmt(p.av),p.estimated?'تخمینی':p.av<p.w-0.0004?'از '+wFmt(p.w):'گرم'),skC2(p.sh?'شرطی':toFa(String(p.ay||'—')),!p.sh&&!ayValid(p.ay)?'بررسی عیار':''),
      `<b>${esc(p.lab||(p.base?'—':'بی‌آزمایشگاه'))}</b>${an||ds?`<small>${an?`<i class="skn">انگ ${an}${ds?' · ':''}</i>`:''}${ds}</small>`:''}`,skC2(an||'—'),
      skC2(esc(p.base?'موجودی قبلی':p.cu||'—'),esc(p.base?'اصلاح موجودی · '+abDate(p):[abDate(p),p.no?'سند '+toFa(String(p.no)):''].filter(Boolean).join(' · ')))]}});
  if(o.none)R.push({a:'data-act="stPickV" data-v="-"',cls:'sk0',c:[ic('plus'),'<b>بدون انتخاب</b><small>بدون انگ، کسر تخمینی از قدیمی‌ترین ورودی</small>']});
  return skTblH([...(PH?['عکس']:[]),'موجودی','عیار','آزمایشگاه<i class="skn"> · انگ</i>','شماره انگ','دریافتی از'],R,'','ab5'+(PH?' skph5':'')+(o.pick?' skpk':''))}
/* v124.7 (صاحب اپ: «در موجودی کالا عکس‌ها را بتوانم ببینم؛ کلاً هر قسمت»): تکه‌های موجود (آبشده و هر کالا) ستون «عکس» دارند — عکس ردیف خرید/دریافت
   همان تکه (عکس اجباری خرید از v112.5)؛ لمس = عکس بزرگ با بزرگ‌نمایی و ورق زدن بین عکس‌های همان تکه (gdim → همان نمایشگر عکس کالا). */
const skPhH=(K,n)=>K&&K.length?`<i class="skph gdph" data-gi="cam" data-gks="${esc(K.join(','))}" data-gn="${esc(n||'')}">${gimImg(K[0])}${K.length>1?`<em>${toFa(K.length)}</em>`:''}</i>`:`<i class="skph sk0p">${ic('cam')}</i>`;

/* ---- v96.4 مرجوعی از روی فروش‌های همین مشتری (خواسته صاحب اپ: «در مرجوعی طلاهایی که به مشتری فروخته شده با وزن لیست شود، انتخاب شود و بشود ویرایش کرد») ----
   فهرست = ردیف‌های کالای فروخته‌شده (items) و فروش طلا (xr sell، غیر پولی) در سندهای زنده همین حساب. کلید = «شماره سند:ردیف» (شماره سند با ویرایش عوض نمی‌شود).
   ردیف مرجوعی کلید را در rf نگه می‌دارد؛ مانده قابل برگشت هر کالا = وزن فروش − مرجوعی‌های ثبت‌شده (و ردیف‌های همین سندِ باز). انتخاب، وزن و عیار و شرح را پر می‌کند و همه قابل ویرایش است. */
function rfSold(c){if(!c)return [];const L=[],U=new Map(),ex=sv&&sv.edit?String(sv.edit.tx):'',a=sv&&sv.qa||{},add=(k,w)=>{if(k&&w>0)U.set(k,(U.get(k)||0)+w)};
  for(const t of c.txs||[]){if(!t||t.del||t.type!=='inv')continue;const b={no:t.no,date:t.date||'',at:String(t.at0||t.at||'')};
    /* v115.4: مبلغ فروش هر ردیف (با اجرت، سود و مالیات همان سند) و شرح اجرت/سود همراه می‌آید */
    (t.items||[]).forEach((it,i)=>{if(!(+it.w>0))return;let C=null;try{C=itCalc(it,t.rate,t.tax)}catch(_){}const J=ajPT(it),I=[J.P?'اجرت '+toFa(String(Math.round(J.P*100)/100))+'٪':'',J.T?'اجرت '+fmt(Math.round(J.T)):'',+it.pp||+it.ppT?'سود '+prLab(it):''].filter(Boolean).join('، ');
      L.push({...b,key:t.no+':i'+i,nm:it.k+dsP(it),w:+it.w,ay:+it.ay||750,tot:C&&C.tot||0,inf:I,...(it.bc?{bc:it.bc}:{})})});
    (t.xr||[]).forEach((x,i)=>{if(!x||x.a!=='gold'||x.pul)return;const w=parseFloat(x.w)||0;if(x.t==='sell'&&w>0){let am=0;try{am=xrCalc(x,t.rate).amount||0}catch(_){}L.push({...b,key:t.no+':x'+i,nm:(x.pz?'سکه پارسیان':x.cat||'طلا')+dsP(x),w,ay:+x.ay||750,tot:am,inf:''})}else if(x.cat==='مرجوعی'&&x.rf&&String(t.id)!==ex)add(x.rf,w)})}
  (sv&&sv.xr||[]).forEach((x,i)=>{if(x.cat==='مرجوعی'&&x.rf&&!(a.x&&a.x.i===i))add(x.rf,parseFloat(x.w)||0)});const me=a.x?a.x.rf:'';
  return L.map(p=>({...p,av:abR3(p.w-(U.get(p.key)||0))})).filter(p=>p.av>0.0004||p.key===me).sort((x,y)=>x.at<y.at?1:x.at>y.at?-1:0)}
/* v115.4 (صاحب اپ: «مرجوعی: لیست کالاهایی که به مشتری فروختیم به تفکیک تاریخ، با اسکرول؛ با زدن هر کالا همان ردیف سند برعکس مرجوع شود
   با درصد و اجرت و مبلغی که دریافت شد»): فهرست زیر سرتیتر روز (gh)، هر ردیف با مبلغ فروش؛ انتخاب = وزن مانده، عیار، شرح و قیمت هر گرمِ همان فروش
   (x.rfP، در xrCalc) — مبلغ مرجوعی = همان پولی که مشتری داده بود (وزن کمتر به همان نسبت). «بدون انتخاب» = مرجوعی آزاد با نرخ امروز */
function stRfS(x){const L=rfSold(svCu());if(!L.length&&!x.rf)return [];
  return [stS('rf','کالای فروخته‌شده','','pick',()=>x.rf||'',v=>{if(v==='-'){x.rf='';x.rfP='';x.rfI='';return}const p=rfSold(svCu()).find(z=>z.key===v);if(!p)return;x.rf=p.key;x.ay=p.ay;x.w=String(p.av);x.am='';x.amT='';x.ds=p.nm;
      x.rfP=p.tot>0&&p.w>0?Math.round(p.tot/p.w*1000)/1000:'';x.rfI=['سند '+toFa(String(p.no)),p.inf].filter(Boolean).join('، ');/* v108.0: برگشت قطعه بارکددار = قطعه دوباره موجود */x.bc=p.bc||''},
    {opt:1,opts:()=>[...L.map(p=>({v:p.key,gh:p.date?(()=>{const r=relDay(p.date),D=dates(p.date);return (['امروز','دیروز','پریروز'].includes(r)?r+' · ':'')+D.wd+' '+D.fa})():'بی‌تاریخ',t:p.nm+' · '+wFmt(p.av)+' گرم',sub:['سند '+toFa(String(p.no)),'عیار '+toFa(String(p.ay)),p.inf,p.av<p.w-0.0004?'از '+wFmt(p.w)+' گرم':''].filter(Boolean).join(' · '),amt:p.tot?fmt(Math.round(p.tot*p.av/p.w)):'',lab:p.tot?'تومان فروش':'',ico:'ring',cls:'ab'})),{v:'-',t:'بدون انتخاب',sub:'طلایی که در این فهرست نیست · با نرخ امروز',ico:'plus'}],
     lab0:v=>{const p=v&&L.find(z=>z.key===v);return p?p.nm:''}})]}
function stRfN(x){if(!x.rf)return {};const p=rfSold(svCu()).find(z=>z.key===x.rf);if(!p)return {};return {need:()=>(parseFloat(x.w)||0)>p.av+0.0004,msg:'وزن مرجوعی از وزن فروخته‌شده بیشتر است · '+wFmt(p.av)+' گرم'}}
/* v113.7 → v120.1: تکه‌های آبشده موجود دیگر در فهرست اول «فروش/پرداخت» نیست (صاحب اپ: «قسمت ابتدایی لیست را نمی‌خواهم؛ در مرحله بعد لیست را می‌خواهم»)؛
   با زدن «آبشده» پله اول همین فهرست است (stPcS) با وزن موجود و برچسب عیار */
