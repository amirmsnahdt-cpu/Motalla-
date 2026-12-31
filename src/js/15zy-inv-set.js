/* ============ v90.8 صفحه «تنظیمات فاکتور» ============
   خواسته صاحب اپ: همه‌چیزِ فاکتور از داخل برنامه تنظیم شود و هر نوع فاکتور (فروش طلا، آبشده، خرید، رسید) تنظیم خودش را داشته باشد.
   صفحه کامل `invset` (مثل «کاربران» از کشوی تنظیمات می‌لغزد؛ از منوی یک سند هم باز می‌شود و آن‌وقت پیش‌نمایش همان سند است):
   بالای صفحه قالب‌ها و «پیش‌نمایش زنده» ثابت می‌مانند و پایینش بخش‌ها (کاغذ، سربرگ، مشتری، ستون‌ها، ردیف‌ها، مانده حساب، پانویس) عوض می‌شوند؛ هر تغییر همان لحظه
   در پیش‌نمایش دیده می‌شود. پیش‌نمایش همان invDoc واقعی است (در iframe کوچک‌شده؛ دو iframe که جایشان عوض می‌شود تا چشمک نزند).
   تا «ذخیره» زده نشود چیزی عوض نمی‌شود (IS.W نسخه کاری است)؛ ذخیره فقط فرق با پیش‌فرض را در cfg.inv می‌نویسد و با بقیه گوشی‌ها همگام می‌شود. فقط مدیر. */
let IS=null;
const IVSEC=[['entry','هنگام خرید'],['sellEntry','هنگام فروش'],['price','فی خرید و تعویض'],['cols','ستون‌ها'],
  ['head','سربرگ'],['cust','مشتری و نرخ'],['rows','چیدمان'],['acc','مانده حساب'],
  ['paper','کاغذ و PDF'],['printer','چاپگر'],['pre','کاغذ آماده'],['foot','پانویس']];
const IVTTL=['فاکتور فروش','فاکتور خرید','فاکتور آبشده','فاکتور طلا','پیش فاکتور','رسید دریافت','رسید پرداخت','صورت حساب'];
const ivSig=()=>JSON.stringify([IS.W,IS.shop]),ivDirty=()=>!!IS&&ivSig()!==IS.sig0;
function ivOpen(o){o=o||{};const W={};INVP.forEach(([k])=>{W[k]=invCfg(k)});W.stm=stmCfg();const s=(cfgRec()||{}).shop||{};
  IS={p:o.p||'sale',W,shop:{nm:s.nm||'',ad:s.ad||'',tel:s.tel||'',ig:s.ig||''},sec:'menu',from:o.from||'me',doc:o.doc||null,smp:{}};IS.sig0=ivSig()}
/* سندی که پیش‌نمایش می‌شود: همان سندی که صفحه از آن باز شده (فقط در قالب خودش)، وگرنه سند نمونه آن قالب */
function ivDoc(){if(IS.p==='stm')return IS.smp.stm||(IS.smp.stm=stmSample());const d=IS.doc;if(d&&d.p===IS.p){const c=custs.find(x=>String(x.id)===String(d.cu)),t=c&&(c.txs||[]).find(x=>String(x.id)===String(d.tx)&&!x.del);if(c&&t)return{c,t,real:1}}
  // v138.7 خواسته صاحب اپ، نمونه خرید و فروش پولی با تنظیمات همان برگه
  if(IS.p==='pul'&&IS.pulBuy)return IS.smp.pulBuy||(IS.smp.pulBuy=invSample('pul',false,true));
  return IS.smp[IS.p]||(IS.smp[IS.p]=invSample(IS.p,true))}
// v135.7 خواسته صاحب اپ، آیکون‌های خود برنامه و برچسب یکسان برای هر کنترل
const IVICO={
  paper:'inv',ink:'edit',bg:'eye',frame:'copy',copy:'copy',lp:'gal',cal:'edit',cn:'inv',wd:'cal',ph:'phone',cno:'user',nid:'card',mz:'drTrend',g18:'coin',
  w:'skScale',ay:'ring',w7:'skScale',lab:'skBox',ang:'bcd',rt:'tag',gv:'coin',aj:'calc',pp:'drPercent',ppT:'cash',tx:'list',
  pulRate:'tag',qlRate:'qlk',buyRate:'tag',swapRate:'swap',buyGramUnit:'skScale',buyAy:'ring',labPhone:'phone',rsd:'print',rowWords:'swap',rowSide:'inv',ppi:'drPercent',dpf:'tag',fs:'edit',cap:'list',sum:'calc',ex:'info',py:'cash',tn:'bcd',fill:'list',
  acc:'user',ap:'clock',ad:'inv',ag:'coin',ax:'cash',an:'list',lg:'info',wr:'swap',bph:'cam',wds:'clock',wdi:'bank',
  sgc:'edit',sgs:'edit',by:'user',th:'chat',shp:'pinL',cdv:'cal',cbl:'calc',csl:'list',cby:'users',cin:'arD',cout:'arU',
  gd:'coin',gdv:'coin',cx:'cash',s1:'skBox',s2:'bank',da:'cal',tot:'calc',fb:'calc',fbs:'info',fr:'list',grp:'users',cnt:'inv',lgd:'info',sg:'edit',
  rowCost750:'calc',rowWeight:'skScale',rowFinal:'tag',rowRaw:'drTrend',sellWeight:'skScale',sellRaw:'drTrend',sellFees:'calc',sellFinal:'tag'
};
const ivLabel=(t,k)=>ic(IC[IVICO[k]]?IVICO[k]:(IVTILE[IS.sec]?.[0]||'list'))+t;

const ivRow=(t,sub,ctl,cls)=>`<div class="ivr${cls?' '+cls:''}"><span class="tx"><b>${t.includes('<svg')?t:ivLabel(t)}</b>${sub?`<small>${sub}</small>`:''}</span>${ctl}</div>`;
const ivSw=(k,t,sub)=>{const on=!!IS.W[IS.p][k];return ivRow(ivLabel(t,k),sub,`<button type="button" class="ivsw${on?' on':''}" role="switch" aria-checked="${on}" aria-label="${esc(t)}" data-act="ivT" data-k="${k}"></button>`)};
const ivSeg=(k,O)=>`<div class="ivg" role="radiogroup"${k==='swapRate'?' aria-label="مبنای محاسبهٔ فی تعویض"':''}>${O.map(([v,l])=>`<button type="button" role="radio" aria-checked="${String(IS.W[IS.p][k])===String(v)}" class="${String(IS.W[IS.p][k])===String(v)?'on':''}" data-act="ivV" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
const ivPick=(k,t,sub,O)=>ivRow(ivLabel(t,k),sub,ivSeg(k,O),'col');
const AYN=[['a','خودکار'],['y','همیشه'],['n','هرگز']];
const IVCH={w:'وزن کالا، تعداد سکه و ارز',ay:'عیار طلا',w7:'با خاموش کردن، وزن معادل ۷۵۰ در ستون، شرح و جمع ردیف‌ها چاپ نمی‌شود.',lab:'نام آزمایشگاه (ری‌گیری)',ang:'شماره انگ',rt:'مظنه یا فی ردیف؛ خودکار = فقط وقتی با نرخ بالای برگه فرق دارد',gv:'مبلغ خود طلا، پیش از اجرت و سود',aj:'اجرت ساخت',pp:'فقط درصد ثبت‌شده در سند',ppT:'فقط مبلغ واردشده در سند، به تومان',tx:'مالیات ارزش افزوده'};
/* v99.2 → v99.3 «تنظیم جای چاپ روی کاغذ»: چهار حاشیه برگه چاپ‌شده را می‌نویسد، «وسط‌چین کن» اندازه و جابه‌جایی را حساب می‌کند (invCalFit در 15zx).
   v99.3: هر راه چاپ تنظیم خودش را دارد (IVPL: اپ اندروید / آیفون / کامپیوتر؛ کلیدهای psk؟/psx؟/psy؟) و فقط هنگام چاپ با همان دستگاه اعمال می‌شود (prCal)؛
   پیش‌نمایش و فایل PDF دست نمی‌خورد. v99.4: «عرض چاپ» و «ارتفاع چاپ» جدا (psw؟/psh؟ روی اندازه مشترک psk؟ می‌نشینند؛ نمایش = جمع). تا دستگاه انتخاب نشود خانه‌ها نمی‌آیند (صاحب اپ با آیفون تنظیم می‌کند ولی مغازه با اندروید چاپ می‌گیرد). */
const IVPL=[['a','اپ اندروید'],['d','چاپ مستقیم اپ'],['i','آیفون'],['w','کامپیوتر']],ivPlN=p=>(IVPL.find(x=>x[0]===p)||[,''])[1];
/* v100.1: در اپ اندروید همیشه «اپ اندروید» انتخاب است (قبلاً اگر راه آیفون عدد داشت همان انتخاب می‌شد و هر چه روی گوشی اندروید تنظیم می‌شد به آیفون می‌رفت) */
function ivCalPl(S){if(IS.calPl==null){const on=p=>PRK.some(k=>(+S[k+p]||prK0(k))!==prK0(k)),me=prPlat();IS.calPl=me!=='w'||on(me)?me:(IVPL.find(x=>on(x[0]))||[''])[0]}return IS.calPl}
function ivCalHTML(S){const P=ivCalPl(S),C=IS.cal||{},num=(id,t,v)=>`<label class="ivcalf"><small>${t}</small><span><input id="${id}" class="ltr" inputmode="decimal" autocomplete="off" placeholder="۰" value="${esc(v==null?'':String(v))}"><i>م‌م</i></span></label>`,
    K=P&&S['psk'+P],X=P&&S['psx'+P],Y=P&&S['psy'+P],EW=P&&(S['psw'+P]||0),EH=P&&(S['psh'+P]||0),RT=P&&(S['psr'+P]||0),on=P&&(K!==100||X||Y||EW||EH||RT),
    mm=v=>toFa(String(Math.abs(Math.round(v*10)/10))),st=(k,d,tx)=>`<div class="ivst"><button type="button" data-act="ivN" data-k="${k}" data-d="${-d}" aria-label="کمتر">−</button><b>${tx}</b><button type="button" data-act="ivN" data-k="${k}" data-d="${d}" aria-label="بیشتر">+</button></div>`,
    /* v99.7 (صاحب اپ: «می‌خواهم درصد را خودم بنویسم، مثلاً ۱۰۱٫۳») عرض و ارتفاع: عدد وسط دکمه‌ها خانهٔ نوشتنی است (data-k کلید، data-b پایه که از عدد نوشته‌شده کم می‌شود) */
    sti=(k,d,v,b)=>`<div class="ivst"><button type="button" data-act="ivN" data-k="${k}" data-d="${-d}" aria-label="کمتر">−</button><label class="ivsti"><input class="ltr" inputmode="decimal" autocomplete="off" data-k="${k}" data-b="${esc(b)}" value="${toFa(String(Math.round(v*10)/10))}"><small>٪</small></label><button type="button" data-act="ivN" data-k="${k}" data-d="${d}" aria-label="بیشتر">+</button></div>`,
    /* v100.0 (صاحب اپ: «جابه‌جایی افقی و عمودی هم باید بشود عدد داد»): خانهٔ نوشتنی برای اندازهٔ جابه‌جایی/چرخش + دکمهٔ جهت کنارش (ACT.ivSgn) */
    sts=(k,d,v,pos,neg,u,hi)=>{const sg=v<0?-1:v>0?1:((IS.sg||{})[k]||1);return `<div class="ivst ivsts"><button type="button" data-act="ivN" data-k="${k}" data-d="${-d}" aria-label="کمتر">−</button><label class="ivsti"><input class="ltr" inputmode="decimal" autocomplete="off" data-k="${k}" data-m="s" data-hi="${hi}" value="${toFa(String(Math.abs(Math.round(v*10)/10)))}"><small>${u}</small></label><button type="button" class="ivsgn" data-act="ivSgn" data-k="${k}" data-v="${sg}">${sg>0?pos:neg}</button><button type="button" data-act="ivN" data-k="${k}" data-d="${d}" aria-label="بیشتر">+</button></div>`},
    seg=`<div class="ivg ivcalp" role="radiogroup">${IVPL.map(([v,l])=>`<button type="button" role="radio" aria-checked="${P===v}" class="${P===v?'on':''}" data-act="ivCalP" data-v="${v}">${l}</button>`).join('')}</div>`,
    hd=`<div class="ivcalh"><b>تنظیم جای چاپ روی کاغذ</b><small>وقتی چاپ وسط کاغذ نمی‌افتد یا یک طرفش جای خالی زیاد دارد</small></div><div class="ivcalq"><b>فاکتورها با چه دستگاهی چاپ می‌شوند؟</b>${seg}</div>`;
  if(!P)return `<div class="ivcalw">${hd}<div class="ivnote">اول دستگاهی را که در مغازه با آن چاپ می‌گیرید انتخاب کنید. هر دستگاه تنظیم خودش را دارد و روی بقیه اثر نمی‌گذارد.</div></div>`;
  return `<div class="ivcalw">${hd}
  <div class="ivnote">سیستم چاپ برگه را کمی کوچک می‌کند و به یک گوشه می‌چسباند. یک فاکتور با ${esc(ivPlN(P))} چاپ کنید، برگه را رو به خودتان بگیرید و با خط‌کش فاصلهٔ <b>خط بیرونی قاب تا لبهٔ کاغذ</b> را از چهار طرف به میلی‌متر بنویسید.</div>
  ${on?`<div class="ivnote ivcalon">${ic('info')} برای ${esc(ivPlN(P))} الان تنظیم دارد. فقط عددهای برگه‌ای را بنویسید که <b>بعد از این تنظیم</b> چاپ شده؛ برای شروع از اول، پایین «برگرداندن به حالت اول» را بزنید.</div>`:''}
  <div class="ivcalg">${num('ivcT','بالا',C.t)}${num('ivcB','پایین',C.b)}${num('ivcR','راست',C.r)}${num('ivcL','چپ',C.l)}</div>
  <button type="button" class="ivcalgo" data-act="ivCal">${ic('check')}<span>وسط‌چین کن</span></button>
  ${IS.calMsg?`<div class="ivcalm${IS.calErr?' bad':''}">${IS.calMsg}</div>`:''}
  ${ivRow('جابه‌جایی افقی','جهت با دکمهٔ آبی',sts('psx'+P,.5,X,'راست','چپ','م‌م',25))}
  ${ivRow('جابه‌جایی عمودی','',sts('psy'+P,.5,Y,'پایین','بالا','م‌م',25))}
  ${ivRow('عرض چاپ','چپ و راست قاب تا لبهٔ کاغذ',sti('psw'+P,.5,K+EW,K))}
  ${ivRow('ارتفاع چاپ','بالا و پایین قاب تا لبهٔ کاغذ',sti('psh'+P,.5,K+EH,K))}
  ${ivRow('صاف کردن خط‌ها','وقتی قاب کج چاپ می‌شود',sts('psr'+P,.1,RT,'ساعت‌گرد','پادساعت‌گرد','درجه',3))}
  ${(()=>{const A4=S.paper==='a4',W=A4?297:210,H=S.paper==='a5'?148:S.paper==='b14'?140:210,c=prCalS(S,W,H,P);return c&&c.cl?`<div class="ivnote ivcalon">${ic('info')} با این عددها قاب از لبهٔ کاغذ بیرون می‌زد؛ موقع چاپ خودکار محدود می‌شود (جابه‌جایی افقی حداکثر ${toFa(String(c.bx))} و عمودی ${toFa(String(c.by))} میلی‌متر). اندازه یا جابه‌جایی را کمتر کنید.</div>`:''})()}
  ${Math.abs(EW-EH)>=3?`<div class="ivnote ivcalon">${ic('info')} عرض و ارتفاع ${toFa(String(Math.round(Math.abs(EW-EH)*10)/10))}٪ با هم فرق دارند؛ نوشته‌ها کمی کشیده چاپ می‌شوند.</div>`:''}
  ${S.paper==='b14'?`<div class="ivnote ivcalon">${ic('info')} کاغذ فاکتور الان «۲۱ × ۱۴ سانت» است. اگر کاغذ شما A5 است (۲۱ × ۱۴٫۸)، بالا «A5 افقی» را انتخاب کنید: خود برگه ۸ میلی‌متر بلندتر می‌شود و برای پر کردن بالا و پایین لازم نیست نوشته‌ها کشیده شوند.</div>`:''}
  ${on?`<button type="button" class="ivcal0" data-act="ivCal0">${ic('undo')}<span>برگرداندن جای چاپ ${esc(ivPlN(P))} به حالت اول</span></button>`:''}
  <div class="ivnote">پیش‌نمایش کوچک، جای چاپ با ${esc(ivPlN(P))} را نشان می‌دهد. حاشیهٔ واقعی به چاپگر بستگی دارد.${P==='i'?' در آیفون این تنظیم روی فایل PDF ارسالی هم اعمال می‌شود.':''}</div></div>`}
ACT.ivCalP=d=>{if(!IS||IS.p==='stm')return;IS.calPl=d.v;IS.cal={};IS.calMsg='';IS.calErr=0;ivRe({noPrev:1})};
ACT.ivCal=()=>{if(!IS||IS.p==='stm')return;const P=IS.calPl;if(!P)return;const g=id=>{const e=$(id),v=e?decIn(e.value):'';return v===''?NaN:parseFloat(v)},M={t:g('ivcT'),b:g('ivcB'),r:g('ivcR'),l:g('ivcL')},S=IS.W[IS.p],R=invCalFit(S,M,P);IS.cal=M;
  if(R.err){IS.calErr=1;IS.calMsg=esc(R.err);ivRe({noPrev:1});return}
  const EW=S['psw'+P]||0,EH=S['psh'+P]||0;S['psk'+P]=R.psk;S['psx'+P]=R.psx;S['psy'+P]=R.psy;IS.W[IS.p]=ivCl(S);IS.cal={};IS.calErr=0;const f=v=>toFa(String(Math.abs(v)));
  IS.calMsg=`${ic('check')} برای چاپ با <b>${esc(ivPlN(P))}</b> تنظیم شد · سیستم چاپ برگه را <b>${toFa(String(R.sc))}٪</b> چاپ می‌کند. از این به بعد چاپ ${R.psx?f(R.psx)+' میلی‌متر به '+(R.psx>0?'راست':'چپ'):''}${R.psx&&R.psy?' و ':''}${R.psy?f(R.psy)+' میلی‌متر به '+(R.psy>0?'پایین':'بالا'):''}${R.psx||R.psy?' می‌رود':'جابه‌جا نمی‌شود'}${EW||EH?'، عرض '+toFa(String(Math.round((R.psk+EW)*10)/10))+'٪ و ارتفاع '+toFa(String(Math.round((R.psk+EH)*10)/10))+'٪':R.psk!==100?'، اندازه '+toFa(String(R.psk))+'٪':''}. حاشیهٔ راست و چپ حدود <b>${f(R.mx)}</b> و بالا و پایین حدود <b>${f(R.my)}</b> میلی‌متر می‌شود. «ذخیره» را بزنید و یک برگه چاپ کنید؛ اگر هنوز کمی جابه‌جا بود دوباره اندازه بگیرید.`;ivRe({noPrev:1})};
ACT.ivCal0=()=>{if(!IS||IS.p==='stm')return;const P=IS.calPl;if(!P)return;const S=IS.W[IS.p];S['psk'+P]=100;S['psx'+P]=0;S['psy'+P]=0;S['psw'+P]=0;S['psh'+P]=0;S['psr'+P]=0;IS.W[IS.p]=ivCl(S);IS.cal={};IS.calMsg='';IS.calErr=0;ivRe({noPrev:1})};
// v135.7 خواسته صاحب اپ، تنظیمات ردیف در خود برنامه مستقل از ستون‌های نسخهٔ چاپی است
function ivRowDemo(X=ivPreviewDoc()){
  const x=X.row,rate=X.t.rate,S=IS.W[x.cat==='آبشده'?'ab':'buy'];
  const rates=xrGramRates(x,x,rate,S),prefs=buyRowPrefs(x,S);
  const w=+(x.n??x.w),ay=+x.ay||750,q=x.q750??costWeight750(w,ay);
  const cell=(label,value)=>`<span>${label} <b>${value}</b></span>`;
  return `<div class="ivMini"><strong>${ic('edit')} هنگام ثبت خرید</strong>
    ${cell('وزن',wFmt(w)+' گرم')}
    ${prefs.entry&&ay!==750&&q&&+x.w&&!+x.am?cell('ورود فی گرم ۷۵۰',fmt(Math.round(x.amount/q))):''}
    ${prefs.weight?cell('وزن ۷۵۰',wFmt(q)+' گرم'):''}
    ${prefs.raw&&rates?.raw?cell('فی خام',fmt(rates.raw)):''}
    ${prefs.raw&&!x.pgM&&(+x.mz||rate)?cell('مظنه',fmt(+x.mz||Math.round(rate*MZK))):''}
    ${prefs.final&&rates?cell(rates.label,fmt(rates.final)):''}</div>`
}

// v135.6 خواسته صاحب اپ، تنظیم مستقل فی هر کالا و مشاهدهٔ اثر آن پیش از ذخیره
function ivPriceKey(){
  if(IS.priceKey)return IS.priceKey;
  const X=ivDoc(),x=X.real&&X.t.xr?.find(r=>r.t==='buy'&&!r.pul&&!r.pv&&!r.ga&&!invSwapGold(r));
  return x?buyPriceKey(x):IS.p==='ab'?'g:آبشده':'g:متفرقه'
}
const ivPriceName=k=>k==='swap'?'تعویض':k.startsWith('a:')?XA[k.slice(2)]?.t||k.slice(2):k.slice(2);
// v137.4 خواسته صاحب اپ، انتخاب مستقل مبنای تعویض با پیش‌نمایش یک ردیف از همان سند یا نمونهٔ وزنی.
// v137.5 خواسته صاحب اپ، انتخاب خرید و تعویض در یک کارت با عنوان ثابت.
function ivPriceTabs(){
  return '<div class="ivRateTabs" role="group" aria-label="تنظیم فی">'+[['price','فی خرید'],['swapPrice','فی تعویض']].map(([key,title])=>
    `<button type="button" class="${IS.sec===key?'on':''}" aria-pressed="${IS.sec===key}" data-act="ivSec" data-s="${key}">${ic(IVTILE[key][0])}${title}</button>`).join('')+'</div>'
}
// v137.5 خواسته صاحب اپ، انتخاب نوع کالا در پنجرهٔ خود برنامه برای خرید و تعویض.
function ivKindIcon(key){
  const n=key.slice(2),group=ivKindGroup(key);
  return key==='swap'?'swap':key==='g:شمش'?'skBar':skSymbol({k:n,t:ivPriceName(key),g:group==='coin'?'c':XA[n]?.k==='f'?'f':group==='asset'?'o':'g'})
}
function ivKindSelect(k){
  return `<button type="button" class="ivKind" id="ivPriceKind" data-act="ivKindOpen" value="${esc(k)}" aria-haspopup="dialog">
    <i aria-hidden="true">${ic(ivKindIcon(k))}</i>
    <span><small>نوع کالا</small><bdi>${esc(ivPriceName(k))}</bdi></span>
    <strong>تغییر ${ic('chev')}</strong></button>`
}
function ivKindGroup(k){
  const n=k.slice(2);
  if(k==='swap'||['g:آبشده','g:متفرقه','g:شمش'].includes(k))return 'gold';
  if(k==='g:سکه پارسیان'||k==='g:سکه'||k.startsWith('a:')&&XA[n]?.k==='c')return 'coin';
  return k.startsWith('g:')?'goods':'asset'
}
function ivKindAllowed(){
  return cur==='invset'&&IS&&IS.p!=='stm'&&['price','swapPrice'].includes(IS.sec)&&can('inv')&&$('ivPriceKind')
}
ACT.ivKindOpen=()=>{
  const field=ivKindAllowed();if(!field)return;
  const k=field.value,S=IS.W[IS.p];
  const keys=new Set(['g:آبشده','g:متفرقه','swap','g:سکه پارسیان','g:سکه',...COINS().map(a=>'a:'+a),...goodsList().map(g=>'g:'+g),...Object.keys(XA).filter(a=>XA[a].k!=='c').map(a=>'a:'+a),...Object.keys(S.buyPricing||{}),k]);
  for(const x of ivDoc().t.xr||[])if(x.t==='buy'&&!x.pul&&!x.ga&&!x.pv&&!invSwapGold(x))keys.add(buyPriceKey(x));
  keys.delete('g:تعویض');
  const tabs=[['all','همه'],['gold','طلا'],['coin','سکه'],['goods','مصنوعات'],['asset','ارز و کالا']];
  const rows=Array.from(keys,key=>{
    const label=ivPriceName(key),g=ivKindGroup(key),on=key===k;
    return `<button type="button" class="ivKindItem" value="${esc(key)}" data-group="${g}" aria-pressed="${on}" data-act="ivKindChoose">
      <i>${ic(ivKindIcon(key))}</i><b>${esc(label)}</b>${on?`<span>${ic('check')}</span>`:''}</button>`
  }).join('');
  sheet(`<div class="ivKinds" role="dialog" aria-modal="true" aria-labelledby="ivKindTitle">
    <div class="sh-h"><b id="ivKindTitle" tabindex="-1">انتخاب نوع کالا <small id="ivKindCount" aria-live="polite">${toFa(keys.size)}</small></b>
      <button type="button" class="x" data-act="close" aria-label="بستن فهرست کالا">${ic('x')}</button></div>
    <div class="fsearch ivKindSearch">${ic('search')}<input id="ivKindQ" type="search" aria-label="جستجوی نوع کالا" placeholder="جستجوی نوع کالا…" autocomplete="off" enterkeyhint="search">
      <button type="button" id="ivKindClear" aria-label="پاک کردن جستجو" hidden>${ic('x')}</button></div>
    <div class="ivKindTabs" role="group" aria-label="گروه کالا">${tabs.map(([v,t])=>`<button type="button" value="${v}" aria-pressed="${v==='all'}">${t}</button>`).join('')}</div>
    <div class="ivKindList" id="ivKindList">${rows}<div class="ivKindEmpty" role="status" hidden>${ic('search')}کالایی پیدا نشد</div></div></div>`);
  const list=$('ivKindList'),input=$('ivKindQ'),clear=$('ivKindClear'),empty=list.querySelector('.ivKindEmpty');
  const buttons=$('sheet').querySelectorAll('.ivKindTabs button');
  const items=Array.from(list.querySelectorAll('.ivKindItem'),el=>({el,text:srN(ivPriceName(el.value)+(el.value.startsWith('a:')?' '+el.value.slice(2):'')).toLowerCase().replace(/ /g,'')}));
  let group='all';
  const filter=()=>{
    const terms=srN(input.value).toLowerCase().split(' ').filter(Boolean);
    let count=0;
    for(const {el,text} of items){
      el.hidden=(group!=='all'&&group!==el.dataset.group)||!terms.every(t=>text.includes(t));
      if(!el.hidden)count++
    }
    empty.hidden=count!==0;clear.hidden=!input.value;
    $('ivKindCount').textContent=toFa(count);list.scrollTop=0
  };
  buttons.forEach(b=>b.onclick=()=>{
    group=b.value;buttons.forEach(o=>o.setAttribute('aria-pressed',String(o===b)));filter()
  });
  input.oninput=filter;
  clear.onclick=()=>{input.value='';filter();input.focus()};
  input.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){
      e.preventDefault();
      const matches=list.querySelectorAll('.ivKindItem:not([hidden])');
      if(matches.length===1)matches[0].click();else input.blur()
    }
  };
  $('ivKindTitle').focus({preventScroll:true});
  const current=list.querySelector('[aria-pressed="true"]');
  if(current&&current.offsetTop+current.offsetHeight>list.clientHeight)list.scrollTop=current.offsetTop-(list.clientHeight-current.offsetHeight)/2
};
ACT.ivKindChoose=(d,e)=>{
  const el=e?.target?.closest('.ivKindItem');
  const field=ivKindAllowed(),list=$('ivKindList');
  if(!field||!list||!el||!list.contains(el)||el.hidden)return;
  const key=el.value;
  closeSheet();
  if(key!==field.value){
    if(key==='swap')ACT.ivSec({s:'swapPrice'});
    else{
      IS.priceKey=key;
      if(IS.sec==='swapPrice')ACT.ivSec({s:'price'});else ivRe()
    }
  }
  $('ivPriceKind')?.focus({preventScroll:true})
};
function ivSwapForm(){
  const mode=IS.W[IS.p].swapRate;
  // v137.5 خواسته صاحب اپ، انتخاب مستقیم مبنای قیمت تعویض مستقل از فی خرید.
  const hint=mode==='buy'?'مبنا و جای چاپ از تنظیم خرید همین کالا خوانده می‌شود.':mode==='off'?'فی تعویض در چاپ و PDF نمایش داده نمی‌شود.':'';
  return `<div class="ivk ivControls ivRates">${ivPriceTabs()}
    ${ivKindSelect('swap')}
    ${ivRow(ic('skScale')+'مبنای محاسبهٔ فی',hint,ivSeg('swapRate',[['scale','وزن ترازو'],['750','وزن ۷۵۰'],['buy','طبق خرید'],['off','پنهان']]),'col')}
    <div id="ivPriceResult" aria-live="polite"></div></div>
    <div class="ivHelp">${ic('info')}این تنظیم فقط چاپ و PDF تعویض طلا را تغییر می‌دهد. مبلغ و ماندهٔ سند ثابت می‌ماند.</div>`
}
function ivSwapDoc(){
  const X=ivDoc(),actual=X.t.xr?.find(invSwapGold);
  if(actual)return {...X,row:actual,prof:IS.p};
  const {c,t}=invSample('buy');
  const row={a:'gold',t:'buy',cat:'متفرقه',sw:1,w:5.58,n:5.58,ay:740,amount:137500000};
  row.q750=costWeight750(row.w,row.ay);
  Object.assign(t,{items:[],xr:[row],total:-row.amount,pays:[]});c.txs=[t];
  return {c,t,row,prof:IS.p}
}
function ivSwapDemo(X){
  const x=X.row,p=invSwapPrice(x,IS.W[IS.p]);
  if(!p)return `<div class="ivHelp">${ic('info')}برای این ردیف فی چاپ نمی‌شود.</div>`;
  const ay=ayValid(+x.ay)?' · عیار '+toFa(+x.ay):'';
  // v137.5 خواسته صاحب اپ، فقط عدد فی با مبنای قیمت عوض می‌شود.
  return `<div class="ivMath"><span>فی تمام‌شده هر گرم</span><b>${fmt(p.final)} <em>تومان</em></b><small>وزن ترازو ${wFmt(+(x.n??x.w))} گرم${ay}<br>${fmt(x.amount)} تومان تقسیم بر ${wFmt(p.basis)} ${esc(p.unit)}</small></div>`
}
function ivPriceForm(){
  const S=IS.W[IS.p],k=ivPriceKey(),p=buyPriceRule(S,k),gold=k.startsWith('g:'),coin=XA[k.slice(2)]?.k==='c';
  // v135.7 خواسته صاحب اپ، انتخاب کالا و مبنا کنار نتیجهٔ زندهٔ همان ردیف
  const choice=(f,name,values)=>`<div class="ivg ivChoice" role="radiogroup" aria-label="${name}">${values.map(([v,label])=>`<button type="button" class="${v===p[f]?'on':''}" role="radio" aria-checked="${v===p[f]}" data-act="ivPrice" data-k="${f}" data-v="${v}">${f==='mode'&&values.length===2&&v===p[f]?ic('check'):''}${label}</button>`).join('')}</div>`;
  // v136.0 خواسته صاحب اپ، وزن کل سکهٔ وزنی از سند می‌آید و تنظیم عیار، مخصوص شرح فاکتور خرید است.
  const weighted=gold||weighedCoin(k.slice(2));
  const modes=gold||coin?[['scale','وزن ترازو'],['750','وزن ۷۵۰']]:[];
  if(!weighted)modes.unshift(['unit',coin?'تعداد':'مقدار']);
  return `<div class="ivk ivControls ivRates">${ivPriceTabs()}
    ${ivKindSelect(k)}
    ${modes.length>1?ivRow(ic('skScale')+'مبنای محاسبهٔ فی','',choice('mode','مبنای محاسبه',modes),'col'):''}
    ${!weighted&&coin&&p.mode!=='unit'?ivRow(p.mode==='750'?'وزن معادل ۷۵۰ هر سکه':'وزن هر سکه به گرم','وزن یک عدد را وارد کنید تا در تعداد ضرب شود.',`<input id="ivPriceWeight" class="ivin ltr" aria-label="وزن هر سکه" inputmode="decimal" placeholder="0.000" value="${esc(p.weight||'')}">`,'col'):''}
    ${!weighted&&coin?ivRow('عیار چاپی این سکه','اختیاری، فقط برای خریدهای بدون عیار ثبت‌شده',`<input id="ivPriceAy" class="ivin ltr" aria-label="عیار چاپی سکه" inputmode="numeric" placeholder="۳۰۰ تا ۱۰۰۰" value="${esc(p.assay||'')}">`,'col'):''}
    <div id="ivPriceResult" aria-live="polite"></div>
    ${ivRow(ic('eye')+'جای فی در فاکتور','',choice('view','جای فی در فاکتور',[['col','ستون جدا'],['note','زیر نام کالا'],['off','پنهان']]),'col')}
    ${ivSw('buyGramUnit','«گرم» کنار فی','فقط کنار فی گرمی در ستون قیمت خرید')}
    ${ivPick('buyAy','عیار در شرح خرید','عیار ثبت‌شده کنار نام کالا می‌آید. ستون عیار در حالت «همیشه» اولویت دارد.',[['coins','سکه و غیر ۷۵۰'],['diff','غیر ۷۵۰'],['off','خاموش']])}
    ${ivSw('buyRate','چاپ فی خرید','برای همهٔ کالاها در چاپ و PDF به‌جز قلک')}
  </div>
  <div class="ivact">${Object.entries(S.buyPricing||{}).some(([key,r])=>buyPriceDefault(key)==='750'&&r.mode==='scale')?'<button type="button" data-act="ivPrice" data-k="all750">'+ic('skScale')+'<span>وزن ۷۵۰ برای همهٔ طلاهای وزنی</span></button>':''}<button type="button" data-act="ivPrice" data-k="reset">${ic('undo')}<span>پیش‌فرض همین کالا</span></button></div>`
}
function ivPriceChange(f,v){
  if(!IS||IS.sec!=='price'||IS.p==='stm'||!can('inv'))return;
  const S=IS.W[IS.p],key=ivPriceKey(),p=buyPriceRule(S,key),map={...S.buyPricing};
  if(f==='all750'){
    for(const [k,r] of Object.entries(map))if(buyPriceDefault(k)==='750')map[k]={...r,mode:'750'}
  }else if(f==='reset')delete map[key];
  else if(['view','mode','weight','assay'].includes(f))map[key]={...p,...(f==='mode'&&p.mode!==v?{weight:0}:{}),[f]:v};
  S.buyPricing=cleanBuyPricing(map);
  ivRe({keep:f==='weight'||f==='assay'})
}
ACT.ivPrice=d=>ivPriceChange(d.k,d.v);
function ivPriceDoc(key=ivPriceKey()){
  // v137.4 خواسته صاحب اپ، تعویض به‌جای ردیف خرید در نمونهٔ فی خرید انتخاب نشود.
  const X=ivDoc(),actual=X.t.xr?.find(x=>x.t==='buy'&&!x.pul&&!x.pv&&!x.ga&&!invSwapGold(x)&&buyPriceKey(x)===key);
  if(actual)return {...X,row:actual,prof:IS.p};
  const gold=key.startsWith('g:'),kind=key.slice(2),ab=key==='g:آبشده',prof=ab?'ab':'buy';
  const {c,t}=invSample('buy'),rate=t.rate;
  const x=gold?{a:'gold',t:'buy',cat:kind,w:ab?12.5:2.5,ay:ab?740:735,pz:kind==='سکه پارسیان'}:{a:kind,t:'buy',q:2,pg:10000000};
  if(weighedCoin(x.a))Object.assign(x,{coinW:.75,coinAy:900});
  if(gold&&countedGold(x))x.cnt=2;
  const C=xrCalc(x,rate),row={...x,...C,...(gold?{q750:C.q}:{})};
  Object.assign(t,{items:[],xr:[row],total:-C.amount,pays:[]});c.txs=[t];
  return {c,t,row,prof}
}
// v135.7 خواسته صاحب اپ، برگه و بزرگ‌نمایی از یک سند و تنظیماتِ هنوز ذخیره‌نشده ساخته می‌شوند
function ivPreviewDoc(){
  // v137.4 خواسته صاحب اپ، قیمت تعویض و پیش‌نمایش چاپ از یک مبنا خوانده شوند.
  if(IS.sec==='swapPrice')return ivSwapDoc();
  if(IS.sec==='price')return ivPriceDoc();
  const X=ivDoc();
  if(IS.sec==='sellEntry'){
    const prof=IS.p==='ab'?'ab':'sale',base=X.t.items?.length?X:(IS.smp[prof]||(IS.smp[prof]=invSample(prof,true)));
    const it=base.real?base.t.items[0]:{cnt:1,...base.t.items[0]};
    return {...base,prof,it}
  }
  if(IS.sec==='entry'){
    const rows=(X.t.xr||[]).filter(x=>x.t==='buy'&&x.a==='gold'&&!x.pul&&!x.ga&&!x.pv&&+x.amount>0&&+(x.n??x.w)>0);
    const row=rows.find(x=>buyPriceKey(x)===IS.priceKey)||rows[0];
    if(row)return {...X,row};
    return ivPriceDoc(IS.p==='ab'?'g:آبشده':'g:متفرقه')
  }
  if(IS.p==='ab'&&!X.real&&IS.abBuy)return ivPriceDoc('g:آبشده');
  return X
}
function ivPreviewHTML(X){
  const prof=X.prof||IS.p,S=IS.W[prof];
  return prof==='stm'?stmtPdfHTML(X.c,{},{S}):invDoc(X.c,X.t,{S,prof,shop:IS.shop,...ivSchedS(X)})
}
function ivPriceDemo(X){
  const x=X.row,S=IS.W[X.prof],price=buyUnitPrice(x,x,S);
  if(!price)return `<div class="ivHelp">${ic('alert')} برای محاسبه، وزن یا تعداد را بررسی کنید.</div>`;
  const basis=(price.mode==='unit'?qFmt(price.basis):wFmt(price.basis))+' '+esc(price.unit);
  const hidden=!S.buyRate?'چاپ فی خرید خاموش است':price.view==='off'?'فی این کالا چاپ نمی‌شود':'';
  return `<div class="ivMath"><span>${esc(price.label)}</span><b>${fmt(price.final)} <em>تومان</em></b>
    <small>${fmt(x.amount)} تومان تقسیم بر ${basis}</small></div>
    ${hidden?`<div class="ivHelp">${ic('info')}${hidden}</div>`:''}`
}

// v135.7 خواسته صاحب اپ، تنظیم مستقل فروش و خلاصهٔ همان ردیف پیش از ثبت
function ivSaleForm(){
  return `<div class="ivk ivControls">
    <div class="ivSubhead">${ic('dSell')} نمایش ردیف فروش <small>همهٔ همکاران</small></div>
    ${ivSw('sellWeight','وزن معادل ۷۵۰','وزن ترازو همیشه دیده می‌شود.')}
    ${ivSw('sellRaw','فی طلا و مظنه','نرخ طلای خام در خلاصه و جزئیات فروش')}
    ${ivSw('sellFees','ریز قیمت فروش','بهای طلا، اجرت، سود و مالیات')}
    ${ivSw('sellFinal','فی تمام‌شده','برای کالای تعدادی و قلک')}
    <div class="ivnote">این کلیدها فقط نمایش داخل برنامه را تغییر می‌دهند. مبلغ و محاسبات سند ثابت می‌ماند.</div>
  </div>
  <div class="ivact"><button type="button" data-act="ivEntryReset">${ic('undo')}<span>پیش‌فرض هنگام فروش</span></button></div>`
}
function ivSaleDemo(X){
  const x=X.it,S=IS.W[X.prof||IS.p],w=+x.w,q=costWeight750(w,x.ay),rate=+x.mz?Math.round(+x.mz/MZK):X.t.rate;
  const cell=(title,n)=>n?`<span>${title} <b>${fmt(n)}</b></span>`:'';
  return `<div class="ivMini"><strong>${ic('dSell')} هنگام فروش</strong>
    <span>${esc(x.k)} <b>${wFmt(w)} گرم</b></span>
    ${S.sellWeight?`<span>وزن ۷۵۰ <b>${wFmt(q)}</b></span>`:''}
    ${S.sellRaw?cell('فی طلا',rate):''}
    ${S.sellFees?cell('اجرت',x.ajv)+cell('سود',x.prv)+cell('مالیات',x.taxv):''}
    ${S.sellFinal&&+x.cnt?cell('هر عدد',Math.round(x.tot/x.cnt)):''}</div>`
}

function ivEntryRows(){
  const modes=[['a','مثل فاکتور'],['y','نمایش'],['n','پنهان']];
  return `<div class="ivk ivControls">
    <div class="ivSubhead">${ic('dIn')} نمایش ردیف خرید طلا <small>همهٔ همکاران</small></div>
    ${ivSw('rowCost750','ورود فی گرم ۷۵۰','برای عیار غیر ۷۵۰ یک فیلد اختیاری اضافه می‌شود.')}
    ${ivPick('rowWeight','وزن معادل ۷۵۰','',modes)}
    ${ivPick('rowFinal','فی خرید','',modes)}
    ${ivPick('rowRaw','فی خام و مظنه','',modes)}
    <button class="ivLink" type="button" data-act="ivSec" data-s="price">${ic('tag')}مبنا و نمایش فی خرید${ic('chev')}</button>
  </div>
    <div class="ivact"><button type="button" data-act="ivEntryReset">${ic('undo')}<span>پیش‌فرض هنگام خرید</span></button></div>`
}
ACT.ivEntryReset=()=>{
  if(!IS||!['entry','sellEntry'].includes(IS.sec)||!can('inv'))return;
  const keys=IS.sec==='entry'?['rowCost750','rowWeight','rowFinal','rowRaw']:['sellWeight','sellRaw','sellFees','sellFinal'];
  for(const key of keys)IS.W[IS.p][key]=INVD[key];
  ivRe()
};
function ivSecHTML(){
  if(IS.sec==='menu')return ivMenu();
  if(IS.sec==='sellEntry')return ivSaleForm();
  if(IS.sec==='swapPrice')return ivSwapForm();
  if(IS.sec==='price')return ivPriceForm();
  if(IS.sec==='entry')return ivEntryRows();
  if(IS.p==='stm')return stmSecHTML();
  const S=IS.W[IS.p],k=IS.sec,pn=INVP.find(x=>x[0]===IS.p)[1];let h='';
  // نمونهٔ ۱۴۰٫۵، خواستهٔ صاحب اپ، دید مشترک ردیف‌ها و تیک جدا برای برنامه و کاغذ.
  if(k==='sides')h=ivPick('rowWords','عنوان ردیف‌های سند','این انتخاب روی ماندهٔ پایین سند و مبلغ‌ها اثری ندارد.',[['c','بدهکار / بستانکار'],['w','طلبکاریم / بدهکاریم']])
    +ivSw('rowSide','نمایش در سند','کنار مبلغ، وزن و تعداد در سند جدید و ثبت‌شده')
    +ivSw('rsd','نمایش در چاپ و PDF','کنار مبلغ و وزن مؤثر در حساب طلا')
    +ivRow('فروش و پرداخت','',`<b>${invRowWord(-1,S.rowWords)}</b>`)
    +ivRow('خرید و دریافت','',`<b>${invRowWord(1,S.rowWords)}</b>`);
  else if(k==='paper')h=ivPick('paper','اندازه کاغذ','برای دسته‌فاکتور، ۲۱ × ۱۴ و برای چاپ مشتری و فروشگاه روی یک برگه، A4 دو نسخه را انتخاب کنید.',[['a5','A5 افقی'],['b14','۲۱ × ۱۴ سانت'],['a4','A4 افقی'],['a42','A4 · دو نسخه']])
    +(S.paper==='a42'?'':ivSw('copy','نسخه فروشگاه','یک برگه دوم با همان محتوا و برچسب «نسخه فروشگاه»'))
    +ivPick('ink','رنگ چاپ','سیاه‌وسفید برای چاپگر لیزری: طلایی‌ها خاکستری تیره و رنگ طلبکار/بدهکار مشکی می‌شود',[['c','رنگی'],['m','سیاه‌وسفید']])
    +(S.ink==='m'?'':ivPick('bg','رنگ کاغذ','',[['c','کرم'],['w','سفید']]))
    +ivPick('frame','قاب دور برگه','',[['g','جدول زرّین'],['l','خط ساده'],['n','بدون قاب']]);
  else if(k==='printer')return S.paper==='a42'?'<div class="ivk"><div class="ivnote">تنظیم جای چاپ برای کاغذ افقی است.</div><button class="ivLink" data-act="ivSec" data-s="paper">اندازهٔ کاغذ</button></div>':ivCalHTML(S);
  else if(k==='head')h=ivPick('lp','لوگو','',[['c','وسط'],['r','سمت راست'],['n','بدون لوگو']])
    +ivPick('cal','خط عنوان','',[[1,'خوشنویسی'],[0,'ساده']])
    +ivRow('متن عنوان','«خودکار» از روی خود سند: فاکتور فروش، فاکتور خرید، رسید دریافت…',`<div class="ivch"><button type="button" class="${S.ttl?'':'on'}" data-act="ivTtl" data-v="">خودکار</button>${(IS.p==='pul'?['فاکتور پولی',...IVTTL]:IVTTL).map(x=>`<button type="button" class="${S.ttl===x?'on':''}" data-act="ivTtl" data-v="${x}">${x}</button>`).join('')}</div><input class="ivin" id="ivTt" value="${esc(IVTTL.includes(S.ttl)?'':S.ttl)}" placeholder="یا متن دلخواه (با خط ساده نوشته می‌شود)" maxlength="28" autocomplete="off" enterkeyhint="done">`,'col')
    +ivSw('cn','شماره سند مشتری','زیر شماره، شماره سند همین مشتری هم نوشته شود')+ivSw('wd','روز هفته کنار تاریخ','');
  else if(k==='cust')h=ivSw('ph','تلفن مشتری','')+ivSw('cno','شماره مشتری','')+ivSw('nid','کد ملی مشتری','اگر در حساب مشتری ثبت شده باشد')+ivSw('mz','مظنه روز','')+ivSw('g18','قیمت هر گرم ۱۸ عیار','');
  /* v91.5 (خواسته صاحب اپ: «برای هر قسمت تیک باشد یا نباشد؛ فقط درصد هم باشد»): هر ستون یک کارت با کلید روشن/خاموش؛ روشن = «خودکار/همیشه» و
     برای اجرت و سود شکل نوشتن (فقط درصد، فقط مبلغ، درصد و مبلغ زیرش) همان‌جا زیر خودش */
  else if(k==='cols')h=`<div class="ivnote">ردیف، شرح و مبلغ همیشه هستند. «خودکار» یعنی ستون فقط وقتی می‌آید که در همان فاکتور چیزی برای نشان دادن دارد. اگر عرض جدول کم باشد، اطلاعات ستون روشن زیر نام کالا می‌آید.</div>`+INVCOL.map(([f,l])=>{
      // v138.9 خواسته صاحب اپ، فقط قالب پولی و هر دو نمونهٔ خرید و فروش.
      const pul=f==='qlRate'&&IS.p==='pul'?ivPick('pulRate','فی تمام‌شده هر گرم پولی','برای چاپ در خرید و فروش پولی «همیشه» را انتخاب کنید. حالت خودکار تنظیم قبلی را نگه می‌دارد.',AYN):'';
      /* v128.8 خواسته صاحب اپ: مستقل از ستون نرخ خام و مظنه */ if(f==='qlRate')return pul+ivSw(f,'فی تمام‌شده هر گرم قلک','نرخ با سود یا فی نهایی بر اساس مبلغ دستی.')+ivSw('buyRate','فی تمام‌شده هر گرم خرید','مبنا و محل نمایش هر کالا در «فی خرید» تنظیم می‌شود. قلک کلید جدا دارد.')+`<button class="ivLink" type="button" data-act="ivSec" data-s="swapPrice">${ic('swap')}فی تمام‌شدهٔ تعویض${ic('chev')}</button>`;
      const on=S['c'+f]!=='n',T=f==='rt'&&S.rt==='g'?'فی هر گرم':l;
      /* v127.7 خواسته صاحب اپ: تنظیم مستقل ستون‌های سود */ const fm=f==='aj'?[['p','مطابق ورود'],['o','فقط درصد'],['t','فقط مبلغ'],['b','درصد + مبلغ زیرش']]:f==='rt'?[['m','مظنه'],['g','فی هر گرم']]:null;
      return `<div class="ivcc${on?' on':''}"><div class="ivr"><span class="tx"><b>${ivLabel(T,f)}</b><small>${IVCH[f]||''}</small></span><button type="button" class="ivsw${on?' on':''}" role="switch" aria-checked="${on}" data-act="ivCol" data-f="${f}" aria-label="${esc(T)}"><i></i></button></div>${on?`<div class="ivcs">${ivSeg('c'+f,[['a','خودکار'],['y','همیشه']])}${fm?`<small class="ivcl">شکل نوشتن</small>${ivSeg(f,fm)}${(f==='aj')&&S[f]==='p'?'<small class="ivcl">درصد و تومان همان‌طور که وارد شده‌اند چاپ می‌شوند.</small>':''}`:''}</div>`:''}</div>`}).join('')
      +ivSw('labPhone','تلفن آزمایشگاه','در صورت فعال بودن ستون آزمایشگاه و وجود شماره تماس')
      +ivSw('rsd','بدهکار/بستانکار کنار هر ردیف','کنار مبلغ هر ردیف (فروش، خرید، دریافت، پرداخت، تخفیف) و کنار وزن ۷۵۰ ردیفی که به حساب طلا می‌نشیند نوشته می‌شود. برای همه فاکتورها')+ivSw('ppi','سقف ۷٪ در توضیح تخفیف','فقط برای درصدهای توضیح تخفیف است. ستون سود درصد واردشده را نشان می‌دهد.')+ivSw('dpf','سود نهایی کنار ردیف تخفیف','کنار ردیف «تخفیف» نوشته می‌شود «از سود ۷٪ کم شد · سود نهایی n٪»؛ ردیف کالا و مبلغ‌ها همان می‌ماند. برای همه فاکتورها');
  else if(k==='rows')h=ivRow('ارتفاع ردیف','ردیف‌های دوخطی (درصد و مبلغ) خودشان بلندتر می‌شوند',`<div class="ivst"><button type="button" data-act="ivN" data-k="rh" data-d="-0.2" aria-label="کمتر">−</button><b>${toFa(S.rh.toFixed(1))} <small>میلی‌متر</small></b><button type="button" data-act="ivN" data-k="rh" data-d="0.2" aria-label="بیشتر">+</button></div>`)
    +ivPick('fs','اندازه نوشته جدول','',[[-1,'ریز'],[0,'معمولی'],[1,'درشت'],[2,'خیلی درشت']])
    +ivPick('cap','نوار عنوان گروه‌ها','فروش به مشتری، خرید از مشتری، دریافت، پرداخت. خودکار = وقتی بیش از یک گروه هست',AYN)+ivSw('sum','جمع هر گروه','در یک کادر زیر آخرین ردیف همان گروه: جمع وزن طلا و جمع مبلغ (وقتی دو ردیف یا بیشتر دارد)')
    +ivSw('ex','جزئیات کنار نام کالا','توضیح ردیف، شرطی، آزمایشگاه و انگ و در صورت فعال بودن وزن معادل ۷۵۰')
    +ivPick('py','دریافت و پرداخت‌ها','',[[1,'هر کدام یک ردیف'],[0,'یک ردیف جمع']])+ivSw('tn','شماره پیگیری حواله','')
    +ivPick('fill','فضای خالی زیر ردیف‌ها','',[['b','ساده'],['l','ادامه خط ستون‌ها'],['r','ردیف‌های خالی']]);
  else if(k==='pre'){const on=INVOX.filter(([q])=>S[q]).length;h=`<div class="ivnote">اگر روی کاغذی چاپ می‌کنید که قاب و رنگ و نوشته‌های ثابتش از قبل چاپ شده، تیک بخش‌هایی را که روی کاغذ هست بردارید. آن بخش‌ها چاپ نمی‌شوند ولی جایشان خالی می‌ماند، پس عددها همان جای همیشگی می‌نشینند.</div>`
    +`<div class="ivox"><button type="button" class="${on===INVOX.length?'on':''}" data-act="ivOx" data-v="1">${ic('check')}<span>همه چاپ شود</span></button><button type="button" class="${on===0?'on':''}" data-act="ivOx" data-v="0">${ic('edit')}<span>فقط اطلاعات فاکتور</span></button></div>`
    +INVOX.map(([q,t,d])=>ivSw(q,t,d)).join('')}
  else if(k==='acc')h=ivSw('acc','جدول «حساب مشتری»','مانده قبلی، این فاکتور و مانده نهایی، پایین همان قاب')
    +(S.acc?ivSw('ap','سطر «مانده قبلی»','')+ivSw('ad','سطر «این فاکتور»','')+ivPick('ag','مانده طلا','',[['y','همیشه'],['a','فقط وقتی مانده دارد'],['n','هرگز']])+ivPick('ax','مانده سکه و ارز','هر سکه یا ارزی که مشتری مانده دارد یک ستون می‌گیرد',[['a','خودکار'],['n','هرگز']])
      +ivSw('an','توضیح کنار سطرها','پیش از این فاکتور · فروش − خرید − دریافت · …')+ivSw('lg','راهنمای زیر جدول','یک خط که معنی دو طرف حساب را می‌گوید')
      +ivPick('wr','واژه‌های دو طرف حساب','از دید مطلا یا از دید مشتری',[['w','طلبکاریم / بدهکاریم'],['c','بدهکار / بستانکار']]):'')
    // v130.6 خواسته صاحب اپ: پیام مشترک تحویل در تنظیمات مانده حساب
    +ivRow(dateMark(true)+' پیام تحویل آبشده','فقط برای فاکتور دارای تاریخ تحویل چاپ می‌شود. برای متن پیش‌فرض، کادر را خالی بگذارید.',`<textarea class="ivin" id="ivPickup" aria-label="پیام تحویل آبشده" rows="3" maxlength="90" placeholder="${esc(pickupNote({}))}">${esc(S.pickMsg)}</textarea><div class="ivwdp" id="ivPickupDemo">${esc(pickupNote(S))}</div>`,'col')
    +ivSw('bph','عکس کالاها در فاکتور','زیر جدول، کوچک: عکس کالاهای فروخته‌شده، خریداری‌شده و دریافتی (تا ۶ عکس)؛ برای همه فاکتورها')
    +ivSw('wds','واریزی‌های در راه مشتری','زیر جدول: مانده‌ای که در لیست واریز است با تاریخ واریزش، و اینکه پس از آن حساب تسویه است یا چقدر می‌ماند')
    +(S.wds?ivSw('wdi','شماره شبای حساب مقصد','کنار اسم صاحب حساب و بانک: «… بانک ملت به شبای IR…»؛ در پیش‌نمایش یک شبای نمونه دیده می‌شود'):'')
    +(S.wds?ivRow('شماره پیگیری واریزی‌ها','زیر واریزی‌ها چاپ می‌شود؛ خالی = این جمله چاپ نمی‌شود. برای همه فاکتورها یکی است',`<input class="ivin ltr" id="ivWt" inputmode="tel" value="${esc(S.wdt||'')}" placeholder="خالی = چاپ نمی‌شود" maxlength="40" autocomplete="off" enterkeyhint="done">`,'col')
      +(S.wdt?ivRow('ساعت تماس','بعد از شماره می‌آید؛ خالی = بدون ساعت',`<input class="ivin" id="ivWh" value="${esc(S.wdh||'')}" placeholder="مثلاً از ساعت ۱۲ ظهر به بعد" maxlength="40" autocomplete="off" enterkeyhint="done">`,'col')
      +ivRow('متن جمله پیگیری','ابتدای جمله، پیش از «با شماره …»؛ خالی = متن همیشگی',`<input class="ivin" id="ivWx" value="${esc(S.wdx||'')}" placeholder="${esc(WDTX)}" maxlength="90" autocomplete="off" enterkeyhint="done">`,'col')
      +`<div class="ivwdp" id="ivWp">${ivWdP(S)}</div>`:''):'');
  else h=ivSw('sgc','جای امضای مشتری','')+ivSw('sgs','جای مهر و امضای فروشنده','')+(S.sgs?ivSw('by','نام ثبت‌کننده کنار امضا','نام کاربری که سند را ثبت کرده'):'')+ivSw('th','«با سپاس از اعتماد شما»','')+ivSw('shp','مشخصات فروشگاه','نام، نشانی، تلفن و صفحه؛ اگر همه خالی باشد «طلا و جواهر مطلا»')
    +ivRow('یادداشت پایین فاکتور','مثلاً شرایط مرجوعی. فقط برای قالب «'+pn+'»',`<input class="ivin" id="ivNt" value="${esc(S.note)}" placeholder="خالی = چیزی چاپ نمی‌شود" maxlength="170" autocomplete="off" enterkeyhint="done">`,'col')
    +`</div><div class="ivh">مشخصات فروشگاه · برای همه قالب‌ها</div><div class="ivk">`
    +ivRow('نام فروشگاه','',`<input class="ivin" id="ivSn" value="${esc(IS.shop.nm)}" placeholder="مثلاً طلا و جواهر مطلا" maxlength="40" autocomplete="off" enterkeyhint="next">`,'col')
    +ivRow('نشانی','',`<input class="ivin" id="ivSa" value="${esc(IS.shop.ad)}" placeholder="نشانی کوتاه" maxlength="90" autocomplete="off" enterkeyhint="next">`,'col')
    +ivRow('تلفن','',`<input class="ivin ltr" id="ivSt" inputmode="tel" value="${esc(IS.shop.tel)}" placeholder="تلفن فروشگاه" maxlength="40" autocomplete="off" enterkeyhint="next">`,'col')
    +ivRow('اینستاگرام یا سایت','',`<input class="ivin ltr" id="ivSi" value="${esc(IS.shop.ig)}" placeholder="نشانی صفحه" maxlength="50" autocomplete="off" enterkeyhint="done">`,'col');
  const hint=k==='cols'?`<div class="ivsh own">${ic('edit')}<span>ستون‌ها فقط برای فاکتور «${pn}» است</span></div>`:`<div class="ivsh">${ic('check')}<span>این بخش برای همه فاکتورها یکی است${k==='head'?' (جز متن عنوان)':k==='foot'?' (جز یادداشت)':''}</span></div>`;
  return `${hint}<div class="ivk">${h}</div><div class="ivact">${k==='cols'?`<button type="button" data-act="ivCopy">${ic('copy')}<span>همین ستون‌ها برای همه فاکتورها</span></button>`:''}<button type="button" class="rd" data-act="ivReset">${ic('undo')}<span>برگشت به پیش‌فرض</span></button></div>`}
/* v92.8 (خواسته صاحب اپ: «برای PDF هم قسمتی که بشود ادیت کرد چه چیزهایی بیاید؛ در تنظیمات فاکتور»): زبانه پنجم «صورت‌حساب» — تنظیم‌های صورت‌حساب مشتری
   (IS.W.stm، کلیدهای STMD در 15p)، با بخش‌های خودش (STMSEC) و پیش‌نمایش زنده همان stmtPdfHTML روی یک حساب نمونه */
const IVTABS=()=>[...INVP,['stm','صورت‌حساب']];
const STMSEC=[['cols','ستون‌ها'],['rows','ردیف‌ها'],['fin','مانده نهایی'],['head','سربرگ'],['paper','کاغذ'],['foot','پانویس']];
// v138.7 خواسته صاحب اپ، گزینه‌های مربوط به چاپ پولی، بدون فرم‌های ورود کالای ساخته و تعویض
const IVSIDE=['sides','بدهکار و بستانکار'];
const ivSecs=()=>IS.p==='stm'?STMSEC:IS.p==='pul'?[...IVSEC.slice(3),IVSIDE]:[...IVSEC,IVSIDE,['swapPrice','فی تعویض']],ivCl=S=>IS.p==='stm'?stmClean(S):invClean(S),ivDf=()=>IS.p==='stm'?STMD:INVD;
// v135.7 خواسته صاحب اپ، کاشی‌های کوچک خود برنامه برای تمام بخش‌های فاکتور و صورت‌حساب
const IVTILE={
  entry:['dIn','b'],sellEntry:['dSell','r'],price:['tag','g'],swapPrice:['swap','g'],cols:['skBar','v'],
  sides:['swap','b'],head:['inv','b'],cust:['user','t'],rows:['list','v'],acc:['calc','e'],
  paper:['copy','b'],printer:['print','t'],pre:['edit','a'],foot:['clip2','m'],fin:['calc','e']
};
function ivMenu(){
  const groups=IS.p==='stm'?[['صورت‌حساب مشتری',STMSEC]]:IS.p==='pul'?[
    ['ردیف‌های فاکتور',[IVSEC[3],IVSEC[6],IVSIDE]],['اطلاعات فاکتور',[IVSEC[4],IVSEC[5],IVSEC[7]]],['چاپ و برگه',IVSEC.slice(8)]]:[
    ['ردیف‌های سند',[...IVSEC.slice(0,4),IVSIDE]],['اطلاعات فاکتور',IVSEC.slice(4,8)],['چاپ و برگه',IVSEC.slice(8)]];
  return groups.map(([title,items])=>`<h3 class="ivTitle">${title}</h3><div class="eqcard">${EQG(items.map(([key,label])=>{
    const [icon,color]=IVTILE[key];
    return EQT('ivSec',icon,label,color,` data-s="${key}"`)
  }))}</div>`).join('')
}
function ivSecBtns(){
  if(IS.sec==='menu')return '';
  const [k,l]=ivSecs().find(([k])=>k===(IS.sec==='swapPrice'?'price':IS.sec));
  return `<strong>${ic(IVTILE[k][0])}${l}</strong><button type="button" data-act="ivSec" data-s="menu">${ic('list')}همهٔ بخش‌ها</button>`
}
function stmSample(){const A=['sale','buy','rcp'].map(invSample),c=A[0].c,now=new Date(),iso=n=>{const d=new Date(now-n*864e5);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
  c.txs=[{...c.txs[0],date:iso(9)},...A.map((x,i)=>({...x.t,id:'smp'+i,no:1001+i,date:iso(6-i*3),at:new Date(now-(6-i*3)*864e5).toISOString()}))];c.grp='مشتری';return {c,t:c.txs[1]}}
function stmSecHTML(){const S=IS.W.stm,k=IS.sec,A3=[['a','خودکار'],['y','همیشه'],['n','هرگز']];let h='';
  if(k==='cols')h=`<div class="ivnote">حالت ساده: برای مبلغ فقط «این سند» و «مانده». اگر بخواهید، مبلغ هر سند می‌تواند در چهار ستون جدا (فروش، خرید، دریافت، پرداخت) هم بیاید.</div>`
    +ivSw('cdv','ستون «این سند»','خالص اثر هر سند روی حساب (طلبکار شدیم / بدهکار شدیم)')+ivSw('cbl','ستون «مانده»','مانده حساب بعد از همان سند')
    +ivSw('csl','ستون جدا برای «فروش»','جمع فروش هر سند')+ivSw('cby','ستون جدا برای «خرید»','خرید از مشتری')+ivSw('cin','ستون جدا برای «دریافت»','پولی که از مشتری گرفته‌ایم')+ivSw('cout','ستون جدا برای «پرداخت»','پولی که به مشتری داده‌ایم')
    +ivPick('gd','ستون‌های طلا','خودکار = فقط وقتی این حساب طلا دارد',A3)+(S.gd==='n'?'':ivSw('gdv','«این سند» برای طلا','کنار مانده طلا، مقدار همان سند هم بیاید'))+ivSw('cx','سکه و ارز','اگر حساب مانده سکه یا ارز دارد ستونش بیاید');
  else if(k==='rows')h=`<div class="ivnote">زیر عنوان هر سند، ریزش مرتب و زیر هم می‌آید: نوع (فروش، خرید، دریافت، پرداخت) · شرح · مبلغ.</div>`+ivSw('s1','ردیف‌های کالا','فروش، خرید و تحویل/دریافت طلا و سکه با وزن و تعداد')+ivSw('s2','ردیف‌های دریافت و پرداخت','کارتخوان، حواله، نقد…')+ivSw('da','مبلغ هر ردیف','ستون مبلغ کنار هر قلم')+ivSw('mz','مظنه سند','کنار عنوان سند')+(S.csl||S.cby||S.cin||S.cout?ivSw('tot','ردیف «جمع ستون‌ها»','جمع فروش، خرید، دریافت و پرداخت پایین جدول'):'');
  else if(k==='fin')h=ivSw('fb','کادر «مانده نهایی حساب» بالای برگه','عدد درشت و «طلبکاریم / بدهکاریم» برای هر جنس')+(S.fb?ivSw('fbs','جمله زیر عدد','«مشتری به مطلا بدهکار است»'):'')+ivSw('fr','ردیف «مانده نهایی حساب» آخر جدول','');
  else if(k==='head')h=ivSw('lg','لوگو','')+ivSw('ph','تلفن مشتری','')+ivSw('nid','کد ملی مشتری','اگر در حساب ثبت شده باشد')+ivSw('grp','گروه مشتری','')+ivSw('cnt','تعداد سند','');
  else if(k==='paper')h=ivPick('paper','کاغذ','خودکار = A4 عمودی؛ اگر ستون‌ها جا نشوند خودش افقی می‌شود',[['a','خودکار'],['p','A4 عمودی'],['l','A4 افقی']])+ivPick('fs','اندازه نوشته جدول','',[[-1,'ریز'],[0,'معمولی'],[1,'درشت'],[2,'خیلی درشت']]);
  else h=ivSw('lgd','راهنمای زیر جدول','یک خط که معنی «طلبکاریم» و «بدهکاریم» را می‌گوید')+ivSw('sg','جای امضای مشتری و مهر مطلا','')+ivRow('یادداشت پایین صورت‌حساب','',`<input class="ivin" id="ivSNt" value="${esc(S.note)}" placeholder="خالی = چیزی چاپ نمی‌شود" maxlength="170" autocomplete="off" enterkeyhint="done">`,'col');
  return `<div class="ivsh own">${ic('edit')}<span>این تنظیم‌ها فقط برای صورت‌حساب مشتری است</span></div><div class="ivk">${h}</div><div class="ivact"><button type="button" class="rd" data-act="ivReset">${ic('undo')}<span>برگشت به پیش‌فرض</span></button></div>`}
function vInvSet(){if(!can('inv'))return '<div class="card empty"><b>دسترسی تنظیمات فاکتور و چاپ فعال نیست</b></div>';if(!IS)ivOpen();
  return `<div class="ivs"><div class="ivtab" role="tablist" aria-label="قالب فاکتور">${IVTABS().map(([k,l])=>`<button type="button" role="tab" aria-selected="${IS.p===k}" class="${IS.p===k?'on':''}" data-act="ivTab" data-p="${k}">${l}</button>`).join('')}</div>
  <div class="ivtop">
    <div class="ivpv">
      <div class="ivpw" id="ivPw"><iframe id="ivF0" class="on" title="پیش‌نمایش فاکتور" tabindex="-1"></iframe><iframe id="ivF1" title="پیش‌نمایش فاکتور" tabindex="-1" aria-hidden="true"></iframe><button type="button" class="ivpz" data-act="ivZoom" aria-label="بزرگ‌نمایی پیش‌نمایش"></button></div>
      <div class="ivCaption"><small id="ivPi" role="status">در حال آماده‌سازی…</small><button type="button" class="hide" id="ivPage" data-act="ivPage" aria-label="برگهٔ بعدی"></button><button type="button" id="ivAbSample" class="hide" data-act="ivAbSample"></button><button type="button" data-act="ivZoom" aria-label="بزرگ‌نمایی">${ic('search')}<span>بزرگ‌نمایی</span></button></div>
      <div id="ivRowPreview" class="hide" aria-live="polite"></div>
    </div>
    <div class="ivNav" id="ivSc">${ivSecBtns()}</div>
  </div>
  <div class="ivc" id="ivC">${ivSecHTML()}</div></div>`}
const aInvSet=()=>'';
/* پیش‌نمایش: برگه واقعی در اندازه واقعی کاغذ، با transform کوچک می‌شود تا در پهنای صفحه (و حداکثر ۳۶٪ ارتفاع) جا شود */
/* v98.9: در پیش‌نمایش نمونه (نه سند واقعی) اگر به مشتری بدهکاریم، یک واریزی در راه برای فردا نشان داده می‌شود تا کلید «واریزی‌های در راه» دیده شود */
function ivSchedS(X){if(!X||X.real)return {};let r=0;try{r=Math.round(cuBalBefore(X.c,X.t).R+txD(X.t).r)}catch(_){}if(r<=0)return {};const d=new Date(Date.now()+864e5);return {sched:[{d:d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),a:r,n:1,h:[cuName(X.c)],b:'ملت',i:'IR000000000000000000000000'}]}}
function ivPrev(now){
  clearTimeout(ivPrev.t);
  const box=$('ivPw'),demo=$('ivRowPreview'),caption=$('ivPi');
  if(!box||!demo||!IS)return;
  const X=ivPreviewDoc(),entry=['entry','sellEntry'].includes(IS.sec),price=IS.sec==='price'||IS.sec==='swapPrice',st=IS.p==='stm';
  demo.classList.toggle('hide',!entry);
  demo.innerHTML=entry?(X.it?ivSaleDemo(X):ivRowDemo(X)):'';
  const result=$('ivPriceResult');
  if(price&&result)result.innerHTML=IS.sec==='swapPrice'?ivSwapDemo(X):ivPriceDemo(X);
  const sample=$('ivAbSample');
  // v138.7 خواسته صاحب اپ، نمونه هر جهت فقط در قالب خودش تغییر کند
  sample.classList.toggle('hide',!['ab','pul'].includes(IS.p)||!!X.real||entry||price);
  sample.textContent=(IS.p==='pul'?IS.pulBuy:IS.abBuy)?'نمونه فروش':'نمونه خرید';
  const seq=IS.previewSeq=(IS.previewSeq||0)+1;
  box.setAttribute('aria-busy','true');
  ivPrev.t=setTimeout(()=>{
    if(!box.isConnected||!IS||seq!==IS.previewSeq)return;
    let h;
    try{h=ivPreviewHTML(X)}catch(e){
      box.setAttribute('aria-busy','false');box.classList.add('ivFailed');
      caption.textContent='پیش‌نمایش ساخته نشد';return
    }
    // v137.5 خواسته صاحب اپ، در تنظیم فی جا برای دیدن مبلغ روی صفحهٔ کوتاه بماند.
    const Q=pageSpec(h),PX=96/25.4,W=Math.round(Q.mmW*PX),H=Math.round(Q.mmH*PX),n=(h.match(/<section class="sht"/g)||[]).length;
    const compact=price&&n<=1&&innerHeight<=740&&box.parentNode.clientWidth<=540;
    box.parentNode.classList.toggle('ivCompact',compact);
    const cw=box.parentNode.clientWidth-16;
    const available=compact?Math.max(108,cw-126):Math.max(200,cw);
    const previewHeight=compact?Math.min(140,innerHeight*.19):Math.max(120,innerHeight*(entry ? .225 : price ? .245 : .28));
    const sc=Math.min(available/W,previewHeight/H);
    box.style.width=Math.floor(W*sc)+'px';box.style.height=Math.floor(H*sc)+'px';
    // v135.7 خواسته صاحب اپ، انتخاب برگه فقط برای نمونهٔ کوچک است. خروجی همهٔ برگه‌ها را دارد.
    const page=Math.min(n||1,IS.previewPage||(IS.sec==='foot'||IS.sec==='acc'?n:1));
    const cal=IS.sec==='printer'&&IS.calPl&&prCalS(IS.W[IS.p],Q.mmW,Q.mmH,IS.calPl);
    const shift=cal?`transform-origin:center;transform:translate(${cal.x}mm,${cal.y}mm) scale(${cal.kx},${cal.ky}) rotate(${cal.r}deg)!important;`:'';
    const a=box.querySelector('iframe.on'),b=box.querySelector('iframe:not(.on)');if(!a||!b)return;b.style.width=W+'px';b.style.height=H+'px';b.style.transform=`scale(${sc})`;
    b.onload=()=>{
      if(!IS||seq!==IS.previewSeq||!box.isConnected||b.contentDocument?.querySelector('meta[name=ivSeq]')?.content!==String(seq))return;
      b.classList.add('on');a.classList.remove('on');b.removeAttribute('aria-hidden');a.setAttribute('aria-hidden','true');
      box.classList.remove('ivFailed');box.setAttribute('aria-busy','false');
      const pager=$('ivPage');
      pager.classList.toggle('hide',n<2);
      pager.dataset.next=String(page<n?page+1:1);
      pager.innerHTML=toFa(page)+' از '+toFa(n)+ic('chev');
      pager.parentNode.classList.toggle('ivPaged',n>1);
      const name=X.real?'سند '+toFa(X.t.no||''):st?'صورت‌حساب نمونه':'فاکتور نمونه';
      caption.textContent=name+(IS.p==='pul'&&!X.real?(IS.pulBuy?' · خرید':' · فروش'):X.row?' · '+(IS.sec==='swapPrice'?'تعویض':ivPriceName(buyPriceKey(X.row))):X.it?' · فروش':'')
    };
    h=h.replace('</head>',`<meta name="ivSeq" content="${seq}"></head>`);
    b.srcdoc=h.replace('</head>',st?`<style>html{background:#fff!important;overflow:hidden!important}html body{width:${W}px!important;margin:0!important;padding:${Q.mv}mm ${Q.mh}mm!important;background:#fff!important;overflow:hidden!important;box-sizing:border-box!important}.pb{display:none!important}</style></head>` :`<style>html,body{margin:0!important;overflow:hidden!important;background:transparent!important}html body .sht{margin:0!important;border-radius:0!important;box-shadow:none!important;${shift}}html body .sht:not(:nth-of-type(${page})){display:none!important}</style></head>`);
  },now?0:85)
}
ACT.ivPage=d=>{if(!IS)return;IS.previewPage=+d.next||1;ivPrev(1)};
ACT.ivAbSample=()=>{if(!IS)return;IS.previewPage=0;if(IS.p==='pul')IS.pulBuy=!IS.pulBuy;else IS.abBuy=!IS.abBuy;ivPrev(1)};
/* بازسازی بدون render: فقط دکمه‌های بالا، فرم بخش و پیش‌نمایش (iframeها می‌مانند) */
/* v92.2: هر چه مشترک است (همه چیز جز عنوان، یادداشت و ستون‌ها) از قالب باز روی بقیه قالب‌ها هم می‌نشیند — برگه همه فاکتورها یک اندازه و یک شکل می‌ماند */
function ivShSync(){if(!IS||IS.p==='stm')return;const S=IS.W[IS.p];INVP.forEach(([k])=>{if(k===IS.p)return;const T=IS.W[k];for(const q in INVD)if(!invOwn(q))T[q]=S[q]})}
function ivRe(o){o=o||{};ivShSync();document.querySelectorAll('#view .ivtab button').forEach(b=>{const on=b.dataset.p===IS.p;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});

  const C=$('ivC');if(C&&!o.keep){C.innerHTML=ivSecHTML();if(o.anim)C.classList.remove('in'),void C.offsetWidth,C.classList.add('in');ivBindIn()}hdGoSync();if(!o.noPrev||IS.sec==='printer')ivPrev()}
function ivBindIn(){
  const priceWeight=$('ivPriceWeight');
  const priceAy=$('ivPriceAy');
  if(priceAy)priceAy.oninput=()=>{
    const v=toEn(priceAy.value.trim()),invalid=v!==''&&(!/^\d+$/.test(v)||!ayValid(v));
    priceAy.setCustomValidity(invalid?ayMsg:'');
    priceAy.setAttribute('aria-invalid',String(invalid));
    if(!invalid)ivPriceChange('assay',+v)
  };
  if(priceWeight)priceWeight.oninput=()=>{
    priceWeight.value=decIn(priceWeight.value).replace(/(\.\d{3}).*/, '$1');
    ivPriceChange('weight',+priceWeight.value||0)
  };
  const S=IS.W[IS.p],B=(id,f)=>{const e=$(id);if(e)e.oninput=()=>{f(e.value);ivRe({keep:1})}};
  ['ivcT','ivcB','ivcR','ivcL'].forEach((id,i)=>{const e=$(id);if(e)e.oninput=()=>{IS.cal=IS.cal||{};IS.cal['tbrl'[i]]=e.value}});
  document.querySelectorAll('#view .ivsti input').forEach(e=>{e.onkeydown=ev=>{if(ev.key==='Enter')e.blur()};e.onfocus=()=>{try{e.select()}catch(x){}};e.onchange=()=>{const v=parseFloat(decIn(e.value));if(!IS)return;if(e.dataset.m==='s'){const k=e.dataset.k,hi=+e.dataset.hi||25,S=IS.W[IS.p];if(!isFinite(v)||v<0||v>hi){toast('عددی بین ۰ و '+toFa(String(hi))+' بنویسید',true);ivRe({noPrev:1});return}const sg=(+S[k]||0)<0?-1:(+S[k]||0)>0?1:((IS.sg||{})[k]||1);S[k]=Math.round(v*sg*10)/10;IS.W[IS.p]=ivCl(S);ivRe({noPrev:1});return}if(!isFinite(v)||v<80||v>125){toast('عددی بین ۸۰ و ۱۲۵ درصد بنویسید',true);ivRe({noPrev:1});return}const S=IS.W[IS.p],k=e.dataset.k;S[k]=Math.round((v-(+e.dataset.b||100))*10)/10;IS.W[IS.p]=ivCl(S);ivRe({noPrev:1})}});
  B('ivTt',v=>{S.ttl=clean(v).slice(0,28);document.querySelectorAll('#ivC .ivch button').forEach(b=>b.classList.toggle('on',(b.dataset.v||'')===S.ttl))});
  B('ivPickup',v=>{S.pickMsg=clean(v).slice(0,90);ivShSync();$('ivPickupDemo').textContent=pickupNote(S)});
  B('ivNt',v=>{S.note=clean(v).slice(0,170)});B('ivWt',v=>{const had=!!S.wdt;S.wdt=clean(v).slice(0,40);ivShSync();if(had!==!!S.wdt)setTimeout(()=>{ivRe({noPrev:1});const e=$('ivWt');if(e){e.focus();const n=e.value.length;try{e.setSelectionRange(n,n)}catch(_){}}},0);ivWdPaint(S)});B('ivWh',v=>{S.wdh=clean(v).slice(0,40);ivShSync();ivWdPaint(S)});B('ivWx',v=>{S.wdx=clean(v).slice(0,90);ivShSync();ivWdPaint(S)});B('ivSNt',v=>{IS.W.stm.note=clean(v).slice(0,170)});B('ivSn',v=>{IS.shop.nm=clean(v).slice(0,40)});B('ivSa',v=>{IS.shop.ad=clean(v).slice(0,90)});B('ivSt',v=>{IS.shop.tel=clean(v).slice(0,40)});B('ivSi',v=>{IS.shop.ig=clean(v).slice(0,50)})}
function bindInvSet(){if(!IS||!can('inv'))return;ivBindIn();ivPrev(1);
  // هنگام لمس منو، بسته شدن صفحه‌کلید نباید پیش از کلیک دکمه را جابه‌جا کند.
  const top=document.querySelector('#view .ivtop');
  if(top)top.onmousedown=e=>{if(e.target.closest('button')&&$('ivC')?.contains(document.activeElement))e.preventDefault()};
  if(!bindInvSet.rz){bindInvSet.rz=1;window.addEventListener('resize',()=>{if(cur==='invset')ivPrev()})}}
ACT.invSet=()=>{if(!can('inv')){toast('دسترسی «تنظیمات فاکتور و چاپ» برای حساب شما فعال نیست',true);return}if(cur!=='invset')meRet=cur;PARENT.invset='home';ivOpen({from:'me'});meSubGo('invset')};
ACT.invSetDoc=()=>{if(!can('inv')){toast('دسترسی «تنظیمات فاکتور و چاپ» برای حساب شما فعال نیست',true);return}const X=invGet();if(!X)return;const p=invProf(X.t);PARENT.invset='inv';ivOpen({from:'inv',p,doc:{cu:X.c.id,tx:X.t.id,p}});go('invset');/* v113.4 عکس کالاهای همین سند در پیش‌نمایش تنظیمات */invImgLoad(X.t).then(()=>{if(cur==='invset')ivPrev(1)})};
ACT.ivTab=d=>{
  if(!IS||IS.p===d.p)return;
  const sw=(IS.p==='stm')!==(d.p==='stm');
  IS.p=d.p;IS.priceKey=null;IS.previewPage=0;
  // v138.7 خواسته صاحب اپ، هنگام رفتن به پولی از تنظیمات مختص کالای ساخته به فهرست برگردد.
  if(sw||IS.p==='pul'&&!ivSecs().some(([k])=>k===IS.sec))IS.sec='menu';
  if(IS.p==='ab'&&['price','entry','sellEntry'].includes(IS.sec))IS.abBuy=IS.sec!=='sellEntry';
  $('ivSc').innerHTML=ivSecBtns();$('view').scrollTop=0;ivRe({anim:1})
};
ACT.ivSec=d=>{
  if(!IS||IS.sec===d.s||d.s!=='menu'&&!ivSecs().some(([k])=>k===d.s))return;
  IS.sec=d.s;IS.previewPage=0;
  if(IS.p==='ab'&&['price','entry','sellEntry'].includes(IS.sec))IS.abBuy=IS.sec!=='sellEntry';
  $('ivSc').innerHTML=ivSecBtns();$('view').scrollTop=0;ivRe({anim:1})
};
ACT.ivOx=d=>{if(!IS||IS.p==='stm')return;const S=IS.W[IS.p],v=d.v==='1'?1:0;INVOX.forEach(([q])=>{S[q]=v});ivRe()};
ACT.ivT=d=>{if(!IS)return;const S=IS.W[IS.p];S[d.k]=S[d.k]?0:1;if(IS.p==='stm')IS.W.stm=stmClean(S);ivRe()};
ACT.ivV=d=>{if(!IS)return;const S=IS.W[IS.p],n=typeof ivDf()[d.k]==='number';S[d.k]=n?+d.v:d.v;IS.W[IS.p]=ivCl(S);ivRe()};
ACT.ivN=d=>{if(!IS)return;const S=IS.W[IS.p];S[d.k]=Math.round(((+S[d.k]||0)+(+d.d||0))*10)/10;IS.W[IS.p]=ivCl(S);ivRe()};
ACT.ivTtl=d=>{if(!IS)return;IS.W[IS.p].ttl=d.v||'';ivRe()};
ACT.ivZoom=()=>{if(!IS)return;const X=ivPreviewDoc();openPrint(()=>ivPreviewHTML(X))};
ACT.ivReset=()=>{if(!IS)return;if(IS.p==='stm'){askConfirm('تنظیمات صورت‌حساب به پیش‌فرض برگردد؟','برگردان',()=>{IS.W.stm=stmClean(STMD);ivRe({anim:1});toast('به پیش‌فرض برگشت؛ برای ماندگار شدن «ذخیره» را بزنید')});return}const pn=INVP.find(x=>x[0]===IS.p)[1];askConfirm('همه تنظیمات به پیش‌فرض برگردد؟\nکاغذ، سربرگ، ردیف‌ها، مانده حساب و پانویس برای همه فاکتورها برمی‌گردد؛ ستون‌ها، عنوان و یادداشت فقط برای «'+pn+'».','برگردان',()=>{IS.W[IS.p]=invClean({...INVD,...(INVT[IS.p]||{})});ivRe({anim:1});toast('به پیش‌فرض برگشت؛ برای ماندگار شدن «ذخیره» را بزنید')})};
ACT.ivCopy=()=>{if(!IS)return;const pn=INVP.find(x=>x[0]===IS.p)[1];askConfirm('ستون‌های «'+pn+'» روی بقیهٔ فاکتورها هم گذاشته شود؟\nستون‌ها و شکل اجرت، سود و نرخ آن‌ها جایگزین می‌شود.','کپی کن',()=>{INVP.forEach(([k])=>{if(k!==IS.p)for(const q in INVD)if(invOwn(q)&&q!=='ttl'&&q!=='note'&&q!=='pulRate')IS.W[k][q]=IS.W[IS.p][q]});ivRe({keep:1,noPrev:1});toast('روی همه فاکتورها گذاشته شد؛ برای ماندگار شدن «ذخیره» را بزنید')})};
ACT.ivSave=()=>{if(!IS||!can('inv'))return;
  if($('ivPriceAy')&&!$('ivPriceAy').checkValidity()){toast(ayMsg,true);$('ivPriceAy').focus();return}
  if(!ivDirty()){toast('چیزی عوض نشده است');return}const invalid=Object.entries(IS.W.buy.buyPricing||{}).find(([k,r])=>k.startsWith('a:')&&!weighedCoin(k.slice(2))&&r.mode!=='unit'&&!r.weight);
  if(invalid){
    IS.priceKey=invalid[0];if(IS.p==='stm'||IS.p==='pul'){IS.p='buy';$('ivSc').innerHTML=ivSecBtns()}
    IS.sec='price';$('ivSc').innerHTML=ivSecBtns();ivRe();toast('وزن هر عدد '+ivPriceName(IS.priceKey)+' را وارد کنید',true);$('ivPriceWeight')?.focus();return
  }
  const r=cfgRec(1),inv={};
  ivShSync();INVP.forEach(([k])=>{const base=invClean({...INVD,...(INVT[k]||{})}),c2=invClean(IS.W[k]),o={};for(const q in c2)if(c2[q]!==base[q]||q==='cppT'&&c2.cpp==='n')o[q]=c2[q];inv[k]=o});
  /* بخش مشترک جدا هم نوشته می‌شود (all)؛ در هر قالب هم می‌ماند تا گوشی‌ای که هنوز نسخه قبلی برنامه را دارد همان را بخواند */
  {const c2=invClean(IS.W[IS.p==='stm'?'sale':IS.p]),all={};for(const q in c2)if(!invOwn(q)&&c2[q]!==INVD[q])all[q]=c2[q];inv.all=all}
  {const c2=stmClean(IS.W.stm),o={};for(const q in c2)if(c2[q]!==STMD[q])o[q]=c2[q];r.stm=o}
  // تغییر تنظیمات ردیف نباید تنظیم محلی چاپگر را پاک کند. prEff تغییر اندازهٔ مشترک را تشخیص می‌دهد.
  r.inv=inv;r.shop={nm:IS.shop.nm,ad:IS.shop.ad,tel:IS.shop.tel,ig:IS.shop.ig};saveCu();IS.sig0=ivSig();logA('cust','تنظیمات فاکتور','قالب‌های فاکتور و صورت‌حساب ذخیره شد');toast('تنظیمات فاکتور ذخیره شد');
  /* v91.5 (خواسته صاحب اپ: «ذخیره که خورد انیمیشن درست انجام شود، ذخیره شود و بیرون بیاید»): «✓ ذخیره شد» روی خود دکمه، بعد برگشت به تنظیمات */
  setTimeout(()=>{if(cur==='invset'&&!ivDirty())leaveTo()},850)};
ACT.ivCol=d=>{
  if(!IS)return;
  const S=IS.W[IS.p],k='c'+d.f;
  // نمونهٔ ۱۴۰٫۵، خواسته صاحب اپ، روشن کردن ستون مظنه در فروش همهٔ ردیف‌ها را نشان دهد. انتخاب خودکار همچنان در دسترس است.
  const enabled=IS.p==='sale'&&d.f==='rt'&&S.rt==='m'?'y':'a';
  S[k]=S[k]==='n'?enabled:'n';
  IS.W[IS.p]=invClean(S);ivRe()
};

/* v100.0 جهت جابه‌جایی/چرخش: عدد را قرینه می‌کند؛ وقتی عدد صفر است فقط جهت انتخاب‌شده برای عدد بعدی یادش می‌ماند */
ACT.ivSgn=d=>{if(!IS)return;const S=IS.W[IS.p],k=d.k,v=+S[k]||0;IS.sg=IS.sg||{};IS.sg[k]=-(+d.v||1);if(v){S[k]=-v;IS.W[IS.p]=ivCl(S)}ivRe({noPrev:1})};

/* v117.8: جمله پیگیری زیر واریزی‌ها همان‌طور که چاپ می‌شود (زیر خانه‌های «شماره / ساعت / متن») */
const ivWdP=S=>S.wdt?`<small>روی فاکتور:</small> ${esc(S.wdx||WDTX)} با شماره <b>${esc(toFa(S.wdt))}</b>${S.wdh?' '+esc(toFa(S.wdh)):''} تماس بگیرید`:'';
function ivWdPaint(S){const e=$('ivWp');if(e)e.innerHTML=ivWdP(S)}
