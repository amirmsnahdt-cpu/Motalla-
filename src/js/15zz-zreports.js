/* ---- v102.3 گزارش‌ها ----
   صاحب اپ (عکس منوی «گزارش» کیمیا): «این قسمت گزارش‌ها را برای برنامه می‌خواهم، در نوار ابزار اصلی، انتهای سمت چپ؛ قشنگ طراحی و درست شود».
   زبانه «گزارش» آخرِ نوار پایین (سمت چپ). صفحه reports = هاب کاشی‌ها در چهار گروه؛ هر گزارش = صفحه rpt (همه از داده‌های موجود، چیزی ذخیره نمی‌شود):
   بازه زمانی RPT.p (امروز/دیروز/هفته/ماه/ماه قبل/امسال/همه/دلخواه با تقویم)، کارت جمع‌ها، ردیف‌ها (زدن = باز شدن حساب یا سند).
   علامت‌ها مثل همه‌جای برنامه: txD/cuBal مثبت = بدهکاریم (آبی)، منفی = طلبکاریم (قرمز). */
IC.rep='<path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/>';
/* v127.4: هر گزارش آیکون خودش را دارد (شبکه آیکون کوچک صفحه گزارش‌ها) */
Object.assign(IC,{gauge:'<path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l3.6-4.6"/><path d="M4 20h16"/>',book:'<path d="M5 5a2 2 0 0 1 2-2h11v15H7a2 2 0 0 0-2 2z"/><path d="M5 20a2 2 0 0 0 2 1h11v-3"/><path d="M9 7.5h5"/>',pie:'<path d="M12 3v9h9"/><path d="M20.4 15.5A9 9 0 1 1 8.5 3.7"/>',box:'<path d="M3.5 7.8 12 3.5l8.5 4.3v8.4L12 20.5l-8.5-4.3z"/><path d="M3.5 7.8 12 12l8.5-4.2M12 12v8.5"/>',wave:'<path d="M2.5 12c1.6-4.6 3.2-4.6 4.8 0s3.2 4.6 4.8 0 3.2-4.6 4.8 0 3.2 4.6 4.6 0"/>',scale:'<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-2.6 6.2h5.2zM19 7l-2.6 6.2h5.2z"/>',trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',hourg:'<path d="M6 3h12M6 21h12"/><path d="M7.5 3c0 5 4.5 6 4.5 9s-4.5 4-4.5 9M16.5 3c0 5-4.5 6-4.5 9s4.5 4 4.5 9"/>'});
FULLP.add('rpt');SLIDEP.add('rpt');PARENT.rpt='reports';TAB.reports='reports';TAB.rpt='reports';TITLES.reports='گزارش‌ها';TITLES.rpt='گزارش';
let RPT={k:'',f:'',t:'',d:null,s:'all',o:'a',q:'',i:0};
const rpIso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const rpJ=(y,m,d)=>{const[a,b,c]=j2g(y,m,d);return a+'-'+p2(b)+'-'+p2(c)};
const rpAdd=(iso,n)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return rpIso(d)};
/* v102.6 (صاحب اپ: «کادر سرچ، فیلتر و تقویم همان‌طور که در برنامه درست شده»): بازه = همان بازه‌های آماده گردش حساب (stmQk) و همان پنجره «بازه تاریخ»؛
   پیش‌فرض «این ماه» */
/* v122.0 بازه‌های کیمیا هم (فقط امروز، از دیروز، از یک هفته پیش، از یک ماه پیش، از ۶ ماه پیش، از اول این برج، از ابتدای دوره) — کنار بازه‌های تقویمی خودمان */
function rpQkL(){const Q=stmQk(),t=todayISO(),g=k=>Q.find(o=>o[0]===k),K=[['f1','از دیروز تا امروز',isoAdd(t,-1),t],['f7','از یک هفته پیش',isoAdd(t,-7),t],['f30','از یک ماه پیش',chkMo(t,-1),t],['f6m','از ۶ ماه پیش',chkMo(t,-6),t]];
  return [g('td'),g('yd'),K[0],g('wk'),K[1],g('m'),K[2],g('pm'),g('m3'),K[3],g('y'),g('py'),g('all')].filter(Boolean)}
const rpInit=()=>{if(RPT.i)return;const m=stmQk().find(o=>o[0]==='m');RPT.f=m[2];RPT.t=m[3];RPT.i=1};
function rpRange(){rpInit();return [RPT.f||'',RPT.t||'9999-12-31']}
const rpPerTx=()=>{rpInit();if(!RPT.f&&!RPT.t)return 'همه تاریخ‌ها';const q=rpQkL().find(o=>o[2]===RPT.f&&o[3]===RPT.t&&o[0]!=='all');return q?q[1]:stmPer({f:RPT.f,t:RPT.t})};
/* همه سندهای زنده حساب‌ها در بازه (حساب‌های بانکی فقط وقتی bk) */
function rpDocs(bk){const[f,t]=rpRange(),L=[];for(const c of CU()){if(!bk&&c.grp==='بانک')continue;if(!cuSeen(c))continue;for(const x of (c.txs||[])){if(!x||x.del||x.draft||!x.date)continue;if(x.date<f||x.date>t)continue;L.push({c,t:x})}}return L}
/* ---- بازبینی گزارش‌ها بازبینی درستی گزارش‌ها (صاحب اپ: «گزارش‌گیری بدون هیچ عیب و نقصی؛ فیلترها درست عمل کند») ----
   rpPrim: سند اصلی = نه طرف دومِ خودکار (lk حواله/کارتخوان در حساب مقابل، pd «کارتخوان روز» بانک، bl «لیست واریز» بانک، bd آینه سند بانکی قدیم).
     دفتر روزنامه، «N سند» پنجره بازه و داشبورد همین را می‌شمارند تا هر سند یک بار بیاید و شمارش‌ها با هم بخواند.
   rpPv: ردیف «مانده قبلی» (پرداخت prev یا ردیف طلا/سکه با همین دسته) = مانده‌ای که از قبل آورده شده؛ دریافت، پرداخت یا گردش کالا نیست.
   rpDocSum: جمع‌های یک سند برای دفتر روزنامه و کارکرد اشخاص — فروش، خرید، دریافت، پرداخت (تومان)، دریافت/تحویل طلا (گرم، همان وزن سند xrWt) و مانده قبلی جدا.
     سندهای قدیمی غیر از inv (دریافت وجه تسویه واریزی pin، پرداخت pout، خرید/فروش و دریافت/تحویل طلای قدیم) هم با همان معنا شمرده می‌شوند. */
const rpPrim=t=>!!t&&!(t.lk||t.bd||t.pd||t.bl);
const rpPv=o=>!!o&&(o.m==='prev'||o.cat==='مانده قبلی'||!!o.hv||!!o.ga);
function rpDocSum(t){const o={s:0,b:0,i:0,o:0,gi:0,go:0,pi:0,po:0};
  if(t.type!=='inv'){const a=+t.amount||0,w=+t.weight||0;if(t.type==='sell')o.s=a;else if(t.type==='buy')o.b=a;else if(t.type==='pin')o.i=a;else if(t.type==='pout')o.o=a;else if(t.type==='gin')o.gi=w;else if(t.type==='gout')o.go=w;return o}
  (t.items||[]).forEach(it=>{o.s+=+it.tot||0});
  (t.xr||[]).forEach(x=>{if(!x)return;if(x.t==='sell')o.s+=+x.amount||0;else if(x.t==='buy')o.b+=+x.amount||0;else if(x.a==='gold'&&!rpPv(x)){if(x.t==='in')o.gi+=xrWt(x);else if(x.t==='out')o.go+=xrWt(x)}});
  (t.pays||[]).forEach(p=>{if(!p)return;const a=pAmt(p);if(rpPv(p)){if(a>0)o.pi+=a;else o.po-=a}else if(a>0)o.i+=a;else o.o-=a});
  return o}
/* مانده سکه و ارز یک حساب، هر کدام با نام و سمت خودش (has = فقط جنس‌های انتخاب‌شده در «ارز ردیف») */
const rpXv=(X,has)=>{X=X||{};return [...Object.keys(XA),...Object.keys(X).filter(k=>!XA[k])].filter(k=>(!has||has(k))&&Math.abs(+X[k]||0)>=0.01).map(k=>rpVal(+X[k],esc((XA[k]||{}).t||k),qFmt)).join('')};
/* فهرست بلند کوتاه می‌شود؛ بی‌صدا نه: همین‌جا و در PDF/Excel گفته می‌شود */
const rpTrunc=(n,m,w,how)=>n>m?`<div class="rpnote rptr">${ic('info')} فقط ${fmt(m)} ${w} از ${fmt(n)} ${w} در فهرست آمده (جمع‌های بالا برای همه است)؛ ${how}</div>`:'';
const rpSide=v=>v>0?'b':v<0?'r':'z',rpSideT=v=>v>0?'بدهکاریم':v<0?'طلبکاریم':'تسویه';
const rpDays=iso=>Math.max(0,Math.round((new Date(todayISO()+'T12:00:00')-new Date(iso+'T12:00:00'))/864e5));
const rpN=v=>toFa(String(v));
/* ---------- تعریف گزارش‌ها: [کلید، عنوان، توضیح، آیکون، رنگ، گروه، بازه دارد؟] ---------- */
const RPL=[
  ['waitin','واریزی‌های در انتظار','رسید مشتری، تأیید حواله و وضعیت تخصیص','clock','a','a',0],
  ['pickup','تحویل آبشده','ماندهٔ طلای مشتری و نوبت تحویل','coin','b','a',0],
  ['dues','طلب از مشتریان','ماندهٔ بدهکاران به ترتیب سررسید','bell','r','a',0],
  ['sum','خلاصه وضعیت','موجودی، طلب و بدهی به طلا و تومان؛ کل وضعیت و مانده سود','gauge','g','a',0],
  ['cuDup','حساب‌های تکراری','کد ملی، شماره تماس، شماره مشتری و کد قلک','users','r','a',0],
  ['bal','مانده حساب و مدت','مانده هر حساب و از چند روز پیش باز است','users','v','a',0],
  ['amn','امانت مشتریان','کالای فروخته‌شده‌ای که تا تسویه نزد مغازه امانت مانده','amn','a','a',0],
  ['moin','دفتر معین','گردش یک یا چند حساب در یک بازه','book','b','a',1],
  ['ppl','کارکرد اشخاص','فروش و خرید خالص، دریافت و پرداخت هر حساب','user','v','a',1],
  ['cap','سهم شرکا','درصد هر شریک از خلاصه وضعیت به طلا و تومان','pie','v','a',0],
  ['exp','هزینه‌ها','حساب‌های هزینه و کسر و اضافه‌های برچسب‌دار','tag','r','a',1],
  ['stk','موجودی اجناس','موجودی هر کالا و مدت خواب آن','box','a','g',0],
  ['abs','موجودی آبشده و متفرقه','تکه‌های آبشده موجود و طلای متفرقه','bar','a','g',0],
  ['gds','کارکرد اجناس','فروش خالص، خرید خالص و گردش هر کالا','ring','a','g',1],
  ['cond','دفتر شرطی','آبشده شرطی باز و جواب‌دار','hold','a','g',0],
  ['fwd','دفتر فردایی','فروش و خرید پولی (طلا تحویل نشده)','hourg','a','g',1],
  ['mov','گردش موجودی','ورود و خروج صندوق یا هر کالا با مانده بعد از هر ردیف','swap','a','g',1],
  ['gfx','تأثیر نوسان طلا','اثر بالا و پایین رفتن قیمت بر دارایی طلا','wave','a','g',0],
  ['tr','تراز خرید و فروش','خرید، فروش و تراز طلا، سکه‌ها و ارزها','scale','g','s',1],
  ['prof','سود فروش','اجرت و سود کالاهای فروخته‌شده','dSell','g','s',1],
  ['pnl','سود خرید و فروش','خرید و فروش طلا، سکه و ارز هر روز به قیمت روز','trend','g','s',1],
  ['pl','سود و زیان','سود دوره به طلا و تومان، بخش به بخش','rep','g','s',1],
  ['day','دفتر روزانه','همه سندهای ثبت‌شده در بازه','cal','b','s',1],
  ['chq','دفتر چک','چک‌های دریافتی، پرداختی و بانکی','cheq','b','s',1],
  ['cal','مناسبت‌های تقویم','تعطیل‌های رسمی و مناسبت‌ها؛ روزهای مهم فروش طلا','bell','r','x',0],
  ['hist','تاریخچه کارها','همه کارهای کاربران','clock','b','x',0]];
/* v127.4 نام کوتاه زیر آیکون و رنگ کاشی (نام کامل در عنوان صفحه گزارش) */
const RPS={bal:'مانده و مدت',amn:'امانت‌ها',ppl:'کارکرد اشخاص',abs:'آبشده و متفرقه',gds:'کارکرد اجناس',gfx:'نوسان طلا',tr:'تراز خرید و فروش',pnl:'سود خرید و فروش',cal:'مناسبت‌ها',hist:'تاریخچه کارها'},RPTN={g:'e',v:'v',a:'a',b:'b',r:'p'};
const RPG=[['a','حساب‌ها'],['g','طلا و کالا'],['s','فروش و دفترها'],['x','سیستم']];
const rpDef=k=>RPL.find(z=>z[0]===k);
/* v129.4 خواسته صاحب اپ: دسترسی مستقیم به گزارش روزانه با تفکیک فرد */ function rpDaily(){
  return `<section class="rqday"><div><b>فعالیت پرسنل</b><small>${ic('cal')} امروز · ${esc(dates(todayISO()).fa)}</small></div><div class="rqtiles">${[['bill','inv','فاکتورهای روز'],['buy','skBar','خرید هر نفر'],['sell','tag','فروش هر نفر'],['doc','edit','سندهای جدید'],['photo','cam','عکس‌ها'],['all','clock','همه فعالیت‌ها']].map(([k,i,l])=>`<button data-act="rpDaily" data-k="${k}"><span>${ic(i)}</span>${l}</button>`).join('')}</div></section>`
}
ACT.rpDaily=d=>{
  if(!rpOk('hist')||!hsKinds.some(x=>x[0]===d.k))return;
  const day=todayISO();
  Object.assign(HS,{kind:d.k,init:1,f:day,t:day,d:null,ev:'all',ks:[],us:[],q:'',lim:40});
  histTab='ev';go('audit')
};
function vReports(){if(PARENT.cust==='reports')PARENT.cust='custs';const ic2=k=>IC[k]?ic(k):ic('list');let dash='';const dOk=typeof secOk!=='function'||secOk('x:dash'),RV=RPL.filter(z=>typeof rpOk!=='function'||rpOk(z[0]));try{if(dOk)dash=(!rdReady()&&!document.querySelector('#view .rdw'))?rdLzHTML():rdHTML()}catch(e){console.error(e)}
  /* v124.0: داشبورد و هر گزارش با دسترسی خودش */if(!dash&&!RV.length)return `<div class="rpw"><div class="cgn">${ic('padlock')}<b>گزارشی برای حساب شما باز نیست</b><small>مدیر از «کاربران و دسترسی‌ها» گزارش‌هایی را که می‌بینید روشن می‌کند.</small></div></div>`;
  return `<div class="rpw rdw${RD.re?' noan':''}">${RV.some(z=>z[0]==='hist')?rpDaily():''}${RV.length?'<div class="rdall">گزارش‌ها به تفکیک موضوع</div>':''}${RPG.filter(([g])=>RV.some(z=>z[5]===g)).map(([g,gt])=>`<details class="rqgroup"><summary>${ic2(({a:'user',g:'skBar',s:'inv',x:'gear'})[g])}<b>${gt}</b><small>${fmt(RV.filter(z=>z[5]===g).length)} گزارش</small>${ic('chev')}</summary><div class="eqcard rpq">${EQG(RV.filter(z=>z[5]===g).map(z=>EQT('rpGo',z[3],RPS[z[0]]||z[1],RPTN[z[4]]||'b',` data-k="${z[0]}" title="${esc(z[1]+' · '+z[2])}" aria-label="${esc(z[1])}"`)))}</div></details>`).join('')}${typeof smHubHTML==='function'&&RV.some(z=>z[0]==='sum')?smHubHTML():''}${dash}</div>`}
ACT.rpGo=d=>{const k=d.k;if(k!=='stkp'&&typeof rpOk==='function'&&!rpOk(k)){toast('دسترسی این گزارش برای حساب شما فعال نیست',true);return}if(k==='stkp'){STK.f='all';STK.q='';meRet='reports';closeSheet();go('stock');return}
  // v131.9 خواسته صاحب اپ، برگشت از فهرست مانده‌ها به مبدا ورود
  const follow=k==='dues'||k==='pickup';
  PARENT.rpt=TAB.rpt=follow&&cur==='home'?'home':'reports';
  if(follow){
    followDay='';RPT.q='';
    followGroup=k==='pickup'?'customer':'all';
    if(k==='dues'){dueGroupKey='';dueByGroup=false;dueFilter=dueAsset='all'}else pickupView='all'
  }
  if(k==='hist'){histTab='ev';go('audit');return}
  if(RPT.k!==k){RPT.dupKind='all';RPT.s='all';RPT.o='a';RPT.q=''}RPT.k=k;const D=rpDef(k);TITLES.rpt=k==='waitin'?'انتظار واریز':D?D[1]:'گزارش';go('rpt')};
/* پنجره بازه تاریخ — همان شکل و رفتار «بازه تاریخ» گردش حساب (stmRangeHTML): خلاصه بالا، بازه‌های آماده با تعداد، بازه دلخواه با تقویم */
const rpCnt=(f,t)=>{const s0=[RPT.f,RPT.t];RPT.f=f;RPT.t=t;let n=0;try{n=rpDocs(1).filter(z=>rpPrim(z.t)).length}catch(_){}RPT.f=s0[0];RPT.t=s0[1];return n};
function rpRangeHTML(){const D=RPT.d||{f:RPT.f,t:RPT.t},Q=rpQkL(),on=Q.find(o=>o[2]===D.f&&o[3]===D.t),n=D.f&&D.t?Math.round((new Date(D.t+'T12:00:00')-new Date(D.f+'T12:00:00'))/864e5)+1:0,Df=rpDef(RPT.k)||[];
  const side=(w,l)=>{const v=D[w];return `<button type="button" class="srd${v?' on':''}" data-act="rpCal" data-w="${w}"><small>${l}</small><b>${v?esc(dates(v).fa):w==='f'?'اول':'امروز'}</b><em>${v?esc(dates(v).wd):'بدون محدودیت'}</em>${v?`<i data-act="rpDClr" data-w="${w}" role="button" aria-label="برداشتن">×</i>`:''}</button>`};
  return `<div class="sh-h"><div><b>بازه تاریخ</b><small class="shsub">${esc(Df[1]||'گزارش')}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="srw sr2"><div class="srn"><span class="srni">${ic('cal')}</span><span><b>${D.f||D.t?(D.f?esc(dates(D.f).fa):'اول')+' تا '+(D.t?esc(dates(D.t).fa):'امروز'):'همه تاریخ‌ها'}</b><small>${n?fmt(n)+' روز · ':''}${fmt(rpCnt(D.f,D.t))} سند</small></span></div>
  <div class="f6h">بازه‌های آماده</div><div class="cufg2">${Q.slice().sort((a,b)=>(a[0]==='all')-(b[0]==='all')?(a[0]==='all'?-1:1):0).map(([k,l,f,t])=>`<button type="button" class="cufr${on&&on[0]===k?' on':''}" data-act="rpQk" data-k="${k}"><span class="cufi">${ic(k==='all'?'list':'cal')}</span><span class="tx"><b>${l}</b>${f?`<small>${f===t?esc(dates(f).fa):esc(dates(f).fa)+' تا '+esc(dates(t).fa)}</small>`:''}</span><em>${fmt(rpCnt(f,t))} سند</em><span class="cufc">${ic('check')}</span></button>`).join('')}</div><div class="f6h">بازه دلخواه</div><div class="srs">${side('f','از')}<span class="sra">${ic('back')}</span>${side('t','تا')}</div>
  <button type="button" class="btn gold srgo" data-act="rpApply">${ic('check')} نمایش این بازه</button></div>`}
ACT.rpRange=()=>{rpInit();RPT.d={f:RPT.f,t:RPT.t};sheet(rpRangeHTML())};
ACT.rpQk=d=>{const o=rpQkL().find(x=>x[0]===d.k);if(!o)return;RPT.f=o[2];RPT.t=o[3];RPT.d={f:RPT.f,t:RPT.t};render();if($('sheet')&&!$('ov').classList.contains('hide')){sheetKeep(rpRangeHTML());const S=$('sheet'),on=S&&S.querySelector('.cufr.on');if(on&&!RM()&&on.animate)on.animate([{transform:'scale(.97)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.3,1.4,.5,1)'})}};
ACT.rpDClr=d=>{if(!RPT.d)return;RPT.d[d.w]='';sheetKeep(rpRangeHTML())};
ACT.rpCal=d=>{const w=d.w,D=RPT.d||(RPT.d={f:RPT.f,t:RPT.t});openCal(D[w]||(w==='f'&&D.t?D.t:todayISO()),iso=>{D[w]=iso;if(D.f&&D.t&&D.f>D.t){if(w==='f')D.t=iso;else D.f=iso}sheet(rpRangeHTML())},{title:w==='f'?'از تاریخ':'تا تاریخ',sub:'بازه گزارش',q:[[0,'امروز'],[-1,'دیروز'],[-7,'یک هفته پیش']]})};
ACT.rpApply=()=>{const D=RPT.d;if(D){RPT.f=D.f||'';RPT.t=D.t||''}RPT.d=null;closeSheet();render()};
ACT.rpAll=()=>{RPT.f='';RPT.t='';RPT.q='';RPT.s='all';render()};
/* فیلتر — همان پنجره فیلتر حساب‌ها (ردیف‌های cufr با تعداد و تیک) */
const RPFL={bal:[['s','نمایش',[['all','همه حساب‌های باز','list'],['r','طلبکاریم','debt'],['b','بدهکاریم','debt']]],['o','مرتب‌سازی',[['a','بیشترین مبلغ','sort'],['d','قدیمی‌ترین مانده','clock']]]]};
function rpFiltHTML(){const F=RPFL[RPT.k]||[],C=rpFCnt();return `<div class="sh-h"><div><b>فیلتر</b><small class="shsub">${esc((rpDef(RPT.k)||[])[1]||'')}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div><div class="srw">${F.map(([f,t,L])=>`<div class="f6h">${t}</div><div class="cufg2">${L.map(([v,l,i])=>`<button type="button" class="cufr${RPT[f]===v?' on':''}" data-act="rpFS" data-f="${f}" data-v="${v}"><span class="cufi">${ic(i)}</span><span class="tx"><b>${l}</b></span>${f==='s'?`<em>${fmt(C[v]||0)}</em>`:''}<span class="cufc">${ic('check')}</span></button>`).join('')}</div>`).join('')}</div>`}
const rpFCnt=()=>{const o={all:0,r:0,b:0};if(RPT.k!=='bal')return o;for(const c of CU()){if(c.grp==='بانک'||!cuSeen(c))continue;const b=cuBal(c);if(Math.abs(b.R)<1&&Math.abs(b.G)<0.0005)continue;o.all++;if(b.R<0)o.r++;else if(b.R>0)o.b++}return o};
ACT.rpFilt=()=>sheet(rpFiltHTML());
ACT.rpFS=d=>{RPT[d.f]=d.v;render();if($('sheet')&&!$('ov').classList.contains('hide'))sheetKeep(rpFiltHTML())};
const rpFN=()=>(RPT.s!=='all'?1:0);
/* نوار جستجو: همان کادر جستجوی گردش حساب (fsearch + دکمه‌های فیلتر و بازه داخلش)؛ جستجو ردیف‌ها را همان‌جا فیلتر می‌کند (کیبورد بسته نمی‌شود) */
function rpBar(per,extra=''){const D=rpDef(RPT.k)||[],fl=!!RPFL[RPT.k],rn=per&&(RPT.f||RPT.t);
  return `<div class="stmbar rpsb"><div class="fsearch stms2">${ic('search')}<input id="rpQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="جستجو در ${esc(D[1]||'گزارش')}…" value="${esc(RPT.q)}">${RPT.q?`<button type="button" class="x" data-act="rpQClr" aria-label="پاک کردن جستجو">×</button>`:''}${extra}${fl?`<button type="button" class="cufbtn${rpFN()?' on':''}" data-act="rpFilt" aria-label="فیلتر">${ic('filter')}<span>فیلتر</span>${rpFN()?`<em>${toFa(rpFN())}</em>`:''}</button>`:''}${per?`<button type="button" class="cufbtn${rn?' on':''}" data-act="rpRange" aria-label="بازه تاریخ">${ic('cal')}<span>${esc(rn?rpPerTx():'بازه')}</span></button>`:''}</div></div>`
   +(per&&rn||rpFN()?`<div class="stmsum"><span>${per?esc(rpPerTx()):''}${rpFN()?(per?' · ':'')+'فیلتر: '+esc((((RPFL[RPT.k]||[])[0]||[])[2]||[]).find(x=>x[0]===RPT.s)?.[1]||''):''}</span><button type="button" class="lnk" data-act="rpAll">نمایش همه</button></div>`:'')}
ACT.rpQClr=()=>{RPT.q='';render()};
function rpQApply(){if(RPT.k==='dues')return dueSearchRefresh();if(RPT.k==='cuDup')return cuDupRefresh();const v=$('view'),nz=s=>toFa(s||'').replace(/ي/g,'ی').replace(/ك/g,'ک'),q=nz(clean(RPT.q||'')),L=v?[...v.querySelectorAll('.rpls>*')]:[];let shown=0,tot=0,sec=0,all=false;
  /* بازبینی گزارش‌ها: سرِ روز (fday/rpdh) و سرِ حساب دفتر معین (rpmh) ردیف نیستند. سرِ روز وقتی می‌ماند که ردیفی زیرش مانده باشد؛
     سرِ حساب وقتی که خودش با جستجو بخواند (آن‌وقت همه ردیف‌های همان حساب می‌ماند) یا ردیفی زیرش مانده باشد — قبلاً سرِ حساب مثل ردیف پنهان می‌شد و ردیف‌های چند حساب قاطی می‌ماند */
  const isH=el=>el.classList.contains('fday')||el.classList.contains('rpdh'),isS=el=>el.classList.contains('rpmh'),Q=srQ(q),hit=el=>!q||nz(el.textContent).includes(q)||srHit(el.textContent,Q);
  L.forEach(el=>{if(isS(el)){all=!!q&&hit(el);return}if(isH(el))return;tot++;const ok=all||hit(el);el.hidden=!ok;if(ok)shown++});
  L.forEach(el=>{if(!isH(el))return;let n=el.nextElementSibling,any=false;while(n&&!isH(n)&&!isS(n)){if(!n.hidden){any=true;break}n=n.nextElementSibling}el.hidden=!!q&&!any});
  L.forEach(el=>{if(!isS(el))return;let n=el.nextElementSibling,any=hit(el);while(!any&&n&&!isS(n)){if(!isH(n)&&!n.hidden)any=true;n=n.nextElementSibling}el.hidden=!!q&&!any;if(any)sec++});
  /* جمع‌های بالای گزارش برای همه ردیف‌هاست؛ وقتی جستجو ردیف‌ها را کم کرده همین‌جا گفته می‌شود (و در PDF/Excel: rpExData.qn) */
  // v131.1 هنگام جستجو جمع روز کامل با نتیجهٔ جستجو اشتباه نشود.
  if(v)v.querySelectorAll('.followHead').forEach(h=>h.classList.toggle('searching',!!q));
  const bar=v&&v.querySelector('.rpsb');let qs=v&&v.querySelector('.rpqs');
  if(q&&tot&&bar){if(!qs){bar.insertAdjacentHTML('afterend','<div class="stmsum rpqs"><span></span><button type="button" class="lnk" data-act="rpQClr">پاک کردن جستجو</button></div>');qs=v.querySelector('.rpqs')}qs.firstChild.textContent=fmt(shown)+' ردیف از '+fmt(tot)+' با این جستجو · جمع‌های بالا برای همه ردیف‌هاست'}else if(qs)qs.remove();
  let m=v&&v.querySelector('.rpnq');if(q&&!shown&&!sec){if(!m&&v){const w=v.querySelector('.rpls');if(w)w.insertAdjacentHTML('afterend','<div class="stmno rpnq">'+ic('search')+'<b>ردیفی پیدا نشد</b><small>جستجو را عوض کنید</small></div>')}}else if(m)m.remove()}
/* دومین تابع صفحه، متن نوار پایین (#act) را برمی‌گرداند — اینجا خالی؛ وصل کردن جستجو بعد از رسم */
function aRpt(){setTimeout(rpBindQ,0);return ''}
function rpBindQ(){const I=$('rpQ');if(!I)return;I.oninput=()=>{clearTimeout(I._t);I._t=setTimeout(()=>{RPT.q=I.value;rpQApply();const x=I.parentNode.querySelector('.x');if(RPT.q&&!x)I.insertAdjacentHTML('afterend','<button type="button" class="x" data-act="rpQClr" aria-label="پاک کردن جستجو">×</button>');else if(!RPT.q&&x)x.remove()},120)};I.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();I.blur()}};if(RPT.q)rpQApply()}
ACT.rpS=d=>{RPT[d.f]=d.v;render()};
/* برگشت از حساب یا سندی که از گزارش باز شده = همان گزارش (PARENT.cust موقت؛ با رسیدن دوباره به گزارش پس گرفته می‌شود) */
ACT.rpCu=d=>{const c=custs.find(x=>String(x.id)===String(d.id));if(!c)return;ACT.cuOpen({id:c.id});if(cur==='cust')PARENT.cust='rpt'};
ACT.rpTx=d=>{const p0=PARENT.inv;invOpen(d.cu,+d.tx||d.tx);if(cur==='inv')IVR.push({pg:'rpt',cu:custId,p:p0})};
/* ---------- اجزای صفحه ---------- */
const rpPerH=()=>rpBar(1);
const rpSegH=(f,L)=>`<div class="rpseg">${L.map(([v,t])=>`<button class="${RPT[f]===v?'on':''}" data-act="rpS" data-f="${f}" data-v="${v}">${t}</button>`).join('')}</div>`;
const rpSum=L=>`<div class="rpsm c${Math.min(L.length,3)}">${L.map(([l,v,c,s])=>`<div class="${c||''}"><small>${l}</small><b>${v}</b>${s?`<em>${s}</em>`:''}</div>`).join('')}</div>`;
const rpVal=(v,u,f)=>`<em class="${rpSide(v)}"><b>${f?f(Math.abs(v)):fmt(Math.abs(v))}</b>${u?` <u>${u}</u>`:''}<small>${rpSideT(v)}</small></em>`;
const rpRow=(o)=>`<button class="rprw${o.cls?' '+o.cls:''}"${o.at||''}><span class="rpa">${o.av||''}</span><span class="rpt"><b>${o.t}</b>${o.s?`<small>${o.s}</small>`:''}</span><span class="rpv">${o.v||''}</span></button>`;
/* ردیف سند = همان ردیف گردش حساب (txRow) با نام مشتری بالای عنوان؛ زدن = باز شدن همان سند (rpTx)، بدون کشیدن حذف */
function rpTxRow(c,t,nn){let h='';try{h=txRow(c,t)}catch(_){return ''}const a=h.indexOf('<button class="txr'),b=h.lastIndexOf('</button>');if(a<0||b<a)return '';h=h.slice(a,b+9);
  return `<div class="fcard rpfc">${h.replace(/data-act="txOpen" data-id="[^"]*"/,`data-act="rpTx" data-cu="${c.id}" data-tx="${t.id}"`).replace('<span class="tx"><b>',nn?'<span class="tx"><b>':`<span class="tx"><em class="rpcn">${esc(cuName(c))}</em><b>`)}</div>`}
const rpCuRow=(c,b,i,note)=>{try{return cuRowH(c,b,i,null,{sw:false,act:'rpCu',note})}catch(_){return ''}};
const rpAv=c=>`<i class="rpav">${esc((cuName(c)||'؟').trim().slice(0,1))}</i>`;
const rpEmpty=t=>`<div class="rpem">${ic('info')}<b>${t||'در این بازه چیزی نیست'}</b></div>`;
const rpHead=(sub,sm)=>{const D=rpDef(RPT.k)||[];return `<div class="rphd t-${D[4]||'b'}${sm?' hx':''}"><i>${IC[D[3]]?ic(D[3]):ic('list')}</i><span><b>${D[1]||''}</b><small>${sub||D[2]||''}</small></span>${sm||''}</div>`};
/* ---------- گزارش‌ها ---------- */
const RPF={
prof(){const M=new Map();let AJ=0,PR=0,TX=0,N=0,DS=0;
  /* v107.6 (صاحب اپ: «تخفیف باید در سود نهایی تأثیر بگذارد و سود واقعی را بزند»): تخفیف هر سند از سود کالاهای همان سند کم می‌شود (به نسبت سود هر کالا) */
  for(const {t} of rpDocs(0)){if(t.type!=='inv'||!(t.items||[]).length)continue;const rate=+t.rate||(+t.mz?(+t.mz)/MZK:0),dsc=docDisc(t),L=[];
    (t.items||[]).forEach(it=>{const k=it.ab?'آبشده':(it.k||'کالا'),C=itCalc(it,rate,t.tax);L.push([k,it,C]);AJ+=C.aj;PR+=C.pr;TX+=C.tax;N++});
    const P=L.reduce((s,z)=>s+Math.max(0,z[2].pr),0),Q=L.reduce((s,z)=>s+z[2].aj+z[2].pr,0);DS+=dsc;
    L.forEach(([k,it,C])=>{const o=M.get(k)||{k,w:0,aj:0,pr:0,n:0},sh=dsc?(P>0?Math.max(0,C.pr)/P:Q>0?(C.aj+C.pr)/Q:1/L.length)*dsc:0;o.w+=+it.w||0;o.aj+=C.aj;o.pr+=C.pr-sh;o.n++;M.set(k,o)})}
  PR-=DS;
  const A=[...M.values()].sort((x,y)=>(y.aj+y.pr)-(x.aj+x.pr));
  return rpPerH()+rpSum([['اجرت',fmt(AJ),'g','تومان'],['سود واقعی',fmt(PR),PR<0?'r':'g',DS?'پس از '+fmt(DS)+' تخفیف':'تومان'],['جمع',fmt(AJ+PR),'g',rpN(N)+' قلم']])
   +`<div class="rpnote">${ic('info')} فقط اجرت و سود کالاهایی که در سند فروخته شده، پس از کم کردن تخفیف همان سند؛ سود خرید و فروش طلای متفرقه و پولی در این عدد نیست${TX?' · مالیات '+fmt(TX)+' تومان جدا':''}</div>`
   +(A.length?`<div class="rpls">${A.map(o=>rpRow({av:`<i class="rpav g">${ic('ring')}</i>`,t:esc(o.k),s:`${rpN(o.n)} قلم · ${wFmt(o.w)} گرم · اجرت ${fmt(o.aj)}`,v:`<em class="g"><b>${fmt(Math.round(o.aj+o.pr))}</b><small>اجرت + سود</small></em>`})).join('')}</div>`:rpEmpty('در این بازه کالایی فروخته نشده'))}};
/* v122.0: fwd، chq، cap و گزارش‌های تازه mov و pnl در 15zz-zzzz-zrp.js؛ v122.1: day، ppl، gds، exp و cond در 15zz-zzzz-zrq.js */
function vRpt(){if(PARENT.cust==='rpt')PARENT.cust='custs';if(typeof rpOk==='function'&&!rpOk(RPT.k))return rpEmpty('دسترسی این گزارش برای حساب شما فعال نیست');const D=rpDef(RPT.k);if(!D||!RPF[RPT.k])return rpEmpty('گزارش پیدا نشد');let b='';try{b=RPF[RPT.k]()}catch(e){console.error(e);b=rpEmpty('این گزارش ساخته نشد')}/* v112.0 طراحی (صاحب اپ: «طبق حافظه طراحی بهتر و درست‌تر»): خلاصه گزارش (rpSum) داخل همان کارت سرِ گزارش می‌رود —
     یک کارت تیره با عنوان و عددهای اصلی، بعد جستجو و فیلتر، بعد فهرست. PDF/Excel در سرتیتر صفحه (hdGo) */
  let sm='';try{const T=document.createElement('template');T.innerHTML=b;const e=[...T.content.children].find(x=>x.classList&&x.classList.contains('rpsm'));if(e){sm=e.outerHTML;e.remove();b=T.innerHTML}}catch(e){}
  if(['dues','pickup','waitin'].includes(RPT.k))return `<div class="rpw rpp duepage">${sm}${b}</div>`;
  return `<div class="rpw rpp">${rpHead(D[6]?'':D[2],sm)}${b}</div>`}
/* ---- v102.7 تنظیم‌های «به انتخاب خودم» مثل کیمیا (صاحب اپ، عکس‌های مانده حساب و مدت / دفتر معین / موجودی اجناس / موجودی آبشده و متفرقه) ----
   هر گزارش: چند حالت آماده بالای صفحه (rpPre، همان دکمه‌های بخش‌بندی‌شده برنامه) + «به انتخاب خودم» = پنجره تنظیم (همان ردیف‌های cufr با تیک)
   + «تا تاریخ» (مانده در یک روز) یا «بازه». هیچ چیز ذخیره نمی‌شود؛ تنظیم‌ها تا بستن برنامه می‌مانند (RPC). */
/* v122.0 (صاحب اپ، عکس‌های «به انتخاب خودم» کیمیا): پیش‌فرض‌های هر گزارش در یک جا (RPC0)؛ «برگشت به حالت پیش‌فرض» هم همین را می‌گیرد */
const RPC0=()=>({bal:{pr:'all',at:'',side:'bal',tab:'g',grp:[],ids:[],kd:[],sum:0,tol:0,age:'o',gage:0,bd:30},moin:{ids:[],asc:0,sum:0,nog:0,kd:[],avg:0,pct:0,cp:0},
  stk:{pr:'all',at:'',tab:'g',grp:[],gk:[],z:0,fee:'',tol:0},abs:{pr:'all',at:'',kd:['a','s','m']},
  chq:{pr:'all',ty:[],st:[]},ppl:{pr:'all',dir:'o',ty:['s','rt'],gt:'k',gk:[],gg:[],ay:[],tab:'p',ids:[],grp:[]},gds:{pr:'all',dir:'o',ty:['s','rt'],gt:'k',gk:[],gg:[],ay:[],tab:'p',ids:[],grp:[]},
  day:{pr:'all',sum:0,asc:0,pct:0,cp:0,ty:[],sp:[],gt:'k',gk:[],gg:[],us:[],tab:'p',ids:[],grp:[]},exp:{pr:'all',tg:[],ha:[],us:[],tab:'p',ids:[],grp:[]},cond:{v:'o',d:[],tab:'p',ids:[],grp:[]},cal:{pr:'m',k:'a'},gfx:{pr:'all',tol:0,st:1,side:'all',kd:['g'],tab:'p',ids:[],grp:[]},fwd:{pr:'all',tab:'g',grp:[],ids:[],fr:[],to:[]},mov:{k:'cash',asc:1},pnl:{k:'g',it:1,P:0},cap:{b:'p'},amn:{v:'o'}});
const RPC=RPC0();
const rpC=()=>RPC[RPT.k]||{};
const rpPre=L=>`<div class="seg rpseg2">${L.map(([v,t])=>`<button class="${rpC().pr===v?'on':''}" data-act="rpPr" data-v="${v}">${t}</button>`).join('')}</div>`;
ACT.rpPr=d=>{const C=rpC();if(d.v==='c'){C.pr='c';render();setTimeout(()=>ACT.rpCus(),40);return}C.pr=d.v;render()};
/* صفحه خالی مثل کیمیا: «هیچ نتیجه‌ای پیدا نکردم» با راهنما */
const rpNone=(tips)=>`<div class="rpno"><span class="rpnoi">${ic('search')}</span><b>هیچ نتیجه‌ای پیدا نکردم</b><ul>${(tips||['تاریخ یا بازه بالا را بررسی کنید','شاید تنظیم‌هایی که در «به انتخاب خودم» داده‌اید نتیجه‌ای ندارد']).map(t=>`<li>${t}</li>`).join('')}</ul><button type="button" class="lnk" data-act="rpReset">برگشت به حالت پیش‌فرض</button></div>`;
ACT.rpReset=()=>{const k=RPT.k,D=RPC0()[k];if(D){if(k==='moin')D.ids=RPC.moin.ids;RPC[k]=D}RPT.q='';render()};
/* ---------- پنجره «به انتخاب خودم» ---------- */
const rpCk=(on,act,data,lab,sub,n,ico)=>`<button type="button" class="cufr${on?' on':''}" data-act="${act}" ${data}><span class="cufi">${ico||ic('check')}</span><span class="tx"><b>${lab}</b>${sub?`<small>${sub}</small>`:''}</span>${n!=null?`<em>${typeof n==='number'?fmt(n):n}</em>`:''}<span class="cufc">${ic('check')}</span></button>`;
const rpSw=(on,f,lab,sub)=>rpCk(on,'rpTg',`data-f="${f}"`,lab,sub,null,ic(on?'check':'x'));
const RPSIDE=[['all','همه','هر حسابی، با مانده یا بی‌مانده'],['bal','همه مانده‌دارها',''],['d','بدهکار','هر نوع مانده · طلبکاریم'],['dg','بدهکار طلا','طلبکاریم طلا'],['dr','بدهکار مبلغ','طلبکاریم تومان'],['c','بستانکار','هر نوع مانده · بدهکاریم'],['cg','بستانکار طلا','بدهکاریم طلا'],['cr','بستانکار مبلغ','بدهکاریم تومان']];
const rpKinds=()=>{xaSync();return [['r','مبلغ (تومان)'],['g','طلا (گرم)'],...Object.keys(XA).map(k=>[k,XA[k].t||k])]};
function rpCusHTML(){const k=RPT.k,C=rpC(),D=rpDef(k)||[],sec=(t,h)=>`<div class="f6h">${t}</div><div class="cufg2">${h}</div>`;let b='';
  if(k==='bal'){const G=groupsList(),cnt=rpBalCnt();
    b=sec('بدهکار / بستانکار',RPSIDE.map(([v,l,s])=>rpCk(C.side===v,'rpSet',`data-f="side" data-v="${v}"`,l,s,cnt[v]||0)).join(''))
     +sec('نمایش',rpSw(C.sum,'sum','خلاصه','ردیف یک‌خطی به‌جای کارت حساب')+rpSw(C.tol,'tol','با تلورانس','مانده‌های خیلی کم (زیر ۱۰۰ هزار تومان و ۰٫۰۱ گرم) حساب نشود')+rpSw(C.age==='r','ager','محاسبه مدت رأس','میانگین وزنی روزهای مانده باز، نه قدیمی‌ترین سند')+rpSw(C.gage,'gage','محاسبه مدت تسویه طلا','مدت باز بودن مانده طلا هم نوشته شود'))
     +sec('ارز ردیف'+(C.kd.length?' · '+toFa(C.kd.length)+' انتخاب':' · همه'),rpKinds().map(([v,l])=>rpCk(C.kd.includes(v),'rpMul',`data-f="kd" data-v="${esc(v)}"`,esc(l),'',null,ic(v==='r'?'debt':'coin'))).join(''))
     /* v122.0 مثل کیمیا: زبانه «گروه / شخص» — یا گروه‌ها یا حساب‌های تکی */
     +rpTabH(C.tab,[['g','گروه',C.grp.length],['p','شخص',C.ids.length]])
     +(C.tab==='p'?rpPickH(C,'حساب‌ها',c=>c.grp!=='بانک'):sec('گروه حساب‌ها'+(C.grp.length?' · '+toFa(C.grp.length)+' انتخاب':' · همه'),G.map(g=>rpCk(C.grp.includes(g),'rpMul',`data-f="grp" data-v="${esc(g)}"`,esc(g),'',null,ic('users'))).join('')))}
  if(k==='moin'){b=sec('نمایش',rpSw(C.sum,'sum','خلاصه','فقط مانده ابتدا و انتهای بازه، بدون ردیف سندها')+rpSw(C.asc,'asc','به ترتیب تاریخ','از قدیم به جدید (پیش‌فرض: جدید بالا)')+rpSw(C.avg,'avg','میانگین وزن سپرده','میانگین مانده طلای حساب در بازه (روز به روز)')+rpSw(C.nog,'nog','ته‌حساب طلا را نمی‌خواهم','ستون و مانده طلا نیاید')+rpSw(C.pct,'pct','چاپ درصدها در ردیف جدا','زیر هر سند: وزن، اجرت و سود هر کالا')+rpSw(C.cp,'cp','در حواله، اسم شخص مقابل را بیاور','زیر هر سند: حواله از/به چه کسی'))
     +sec('ارز ردیف'+(C.kd.length?' · '+toFa(C.kd.length)+' انتخاب':' · همه'),rpKinds().map(([v,l])=>rpCk(C.kd.includes(v),'rpMul',`data-f="kd" data-v="${esc(v)}"`,esc(l),'',null,ic(v==='r'?'debt':'coin'))).join(''))
     +rpPickH(C,'حساب‌ها')}
  if(k==='stk'){const G=[['g','طلای خام'],['m','طلای ساخته'],['o','غیر طلا'],['c','سکه'],['f','ارز']];
    /* v122.0 مثل کیمیا: «موجودی، کسری» — نمایش فی دریافتی (میانگین / آخرین مقدار) و تلورانس؛ زبانه «گروه جنس / جنس» */
    b=`<div class="f6h">موجودی، کسری</div><div class="rpfl">نمایش فی دریافتی</div>`+rpTabH(C.fee,[['','نمی‌خواهم'],['a','میانگین'],['l','آخرین مقدار']],'fee')+`<div class="cufg2">${rpSw(C.tol,'tol','تلورانس موجودی، کسری','زیر ۰٫۰۱ گرم یا یک عدد = صفر')+rpSw(C.z,'z','کالاهای با موجودی صفر هم بیاید','')}</div>`
     +rpTabH(C.tab,[['g','گروه جنس',C.grp.length],['k','جنس',C.gk.length]])
     +(C.tab==='k'?sec('جنس'+(C.gk.length?' · '+toFa(C.gk.length)+' انتخاب':' · همه'),stkAll().map(o=>rpCk(C.gk.includes(o.k),'rpMul',`data-f="gk" data-v="${esc(o.k)}"`,esc(o.t),esc(({g:'طلای خام',m:'طلای ساخته',o:'غیر طلا',c:'سکه',f:'ارز'})[o.g]||''),null,ic(o.g==='c'||o.g==='f'?'coin':'ring'))).join(''))
       :sec('گروه جنس'+(C.grp.length?' · '+toFa(C.grp.length)+' انتخاب':' · همه'),G.map(([v,l])=>rpCk(C.grp.includes(v),'rpMul',`data-f="grp" data-v="${v}"`,l,'',null,ic(v==='c'||v==='f'?'coin':'ring'))).join('')))}
  if(k==='sum')b=smCusH(sec);
  if(!b&&typeof rp2Cus==='function')b=rp2Cus(k,sec,C)||'';
  if(!b&&typeof rp3Cus==='function')b=rp3Cus(k,sec,C)||'';
  if(k==='abs'){b=sec('چه چیزی بیاید',[['a','آبشده','تکه‌های آبشده موجود'],['s','آبشده شرطی','عیارش هنوز ثبت نشده'],['m','متفرقه','طلای دست‌دوم']].map(([v,l,s])=>rpCk(C.kd.includes(v),'rpMul',`data-f="kd" data-v="${v}"`,l,s,null,ic('coin'))).join(''))}
  return `<div class="sh-h"><div><b>به انتخاب خودم</b><small class="shsub">${esc(D[1]||'')}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div><div class="srw">${b}<button type="button" class="btn gold srgo" data-act="rpCusOk">${ic('check')} تأیید</button></div>`}
ACT.rpCus=()=>{if(!RPC[RPT.k])return ACT.rpFilt&&ACT.rpFilt();sheet(rpCusHTML());rpMqBind()};
/* v122.0 زبانه‌های پنجره (گروه/شخص، گروه جنس/جنس، فی دریافتی) — همان دکمه بخش‌بندی‌شده برنامه */
const rpTabH=(v,L,f)=>`<div class="seg rpseg3">${L.map(([k,t,n])=>`<button type="button" class="${v===k?'on':''}" data-act="rpSet" data-f="${f||'tab'}" data-v="${k}">${t}${n?`<i>${toFa(n)}</i>`:''}</button>`).join('')}</div>`;
/* فهرست حساب‌ها با جستجو (دفتر معین، مانده حساب، دفتر فردایی) — همیشه آخرین بخش پنجره */
let RPMF=null;
const rpPickL=C=>{const Q=srQ((RPT.mq||'').trim()),q0=toEn((RPT.mq||'').trim());return CU().filter(c=>cuSeen(c)&&(!RPMF||RPMF(c))&&(!Q||srHit(cuName(c),Q)||String(c.cno||'')===q0)).sort((a,b)=>(C.ids.includes(b.id)-C.ids.includes(a.id))||((+a.cno||0)-(+b.cno||0))).slice(0,80)};
const rpPickR=(C,L)=>L.map(c=>rpCk(C.ids.includes(c.id),'rpMul',`data-f="ids" data-v="${c.id}"`,`${c.cno?`<i class="rpno2">${toFa(c.cno)}</i>`:''}${esc(cuName(c))}`,esc(c.grp||''),null,ic('user'))).join('')||'<div class="rpem"><b>حسابی پیدا نشد</b></div>';
function rpPickH(C,t,f){RPMF=f||null;return `<div class="f6h">${t}${C.ids.length?' · '+toFa(C.ids.length)+' انتخاب':''}</div><div class="fsearch rpmq">${ic('search')}<input id="rpMq" type="search" placeholder="نام یا شماره حساب…" value="${esc(RPT.mq||'')}" autocomplete="off"></div><div class="cufg2" id="rpMl">${rpPickR(C,rpPickL(C))}</div>`}
const rpCusRe=()=>{if($('sheet')&&!$('ov').classList.contains('hide')){sheetKeep(rpCusHTML());rpMqBind()}};
function rpMqBind(){const I=$('rpMq');if(!I)return;I.oninput=()=>{clearTimeout(I._t);I._t=setTimeout(()=>{RPT.mq=I.value;const C=rpC(),M=$('rpMl');if(M)M.innerHTML=rpPickR(C,rpPickL(C))},140)}}
ACT.rpSet=d=>{rpC()[d.f]=d.v;if(RPC[RPT.k].pr)RPC[RPT.k].pr='c';rpCusRe()};
ACT.rpTg=d=>{const C=rpC();if(d.f==='ager')C.age=C.age==='r'?'o':'r';else C[d.f]=C[d.f]?0:1;if(C.pr)C.pr='c';rpCusRe()};
ACT.rpMul=d=>{const C=rpC(),A=C[d.f]||(C[d.f]=[]),v=d.f==='ids'?(isNaN(+d.v)?d.v:+d.v):d.v,i=A.findIndex(x=>String(x)===String(v));if(i<0)A.push(v);else A.splice(i,1);if(C.pr)C.pr='c';if(d.f==='ids'){const S=$('sheet'),b=S&&S.querySelector(`.cufr[data-f="ids"][data-v="${d.v}"]`);if(b){b.classList.toggle('on',i<0);const h=[...S.querySelectorAll('.f6h')].pop();if(h)h.textContent='حساب‌ها'+(A.length?' · '+toFa(A.length)+' انتخاب':'')}return}rpCusRe()};
ACT.rpCusOk=()=>{closeSheet();render()};
/* «تا تاریخ» برای مانده‌ها (مانده در پایان یک روز) */
ACT.rpAt=()=>{const C=rpC();openCal(C.at||todayISO(),iso=>{C.at=iso>=todayISO()?'':iso;render()},{title:'مانده تا تاریخ',sub:'مانده حساب‌ها در پایان این روز',q:[[0,'امروز'],[-1,'دیروز'],[-30,'یک ماه پیش']]})};
/* ---------- محاسبه مانده تا یک تاریخ و مدت باز بودن ---------- */
function rpBalAt(c,at){let R=0,G=0;const X={};for(const t of (c.txs||[])){if(!t||t.del||t.draft)continue;if(at&&t.date&&t.date>at)continue;const d=txD(t);R+=d.r||0;G+=d.g||0;for(const k in (d.x||{}))X[k]=(X[k]||0)+(+d.x[k]||0)}return {R:Math.round(R),G:Math.round(G*1000)/1000,X}}
/* مانده باز هر جنس به روش «اول بیاید، اول تسویه شود» (مثل cuOpenMap) → قدیمی‌ترین تاریخ باز و میانگین وزنی روزها (مدت رأس) */
function rpOpenQ(c,k,at){const T=(c.txs||[]).filter(t=>t&&!t.del&&!t.draft&&t.date&&(!at||t.date<=at)).sort((a,b)=>String(a.date+(a.at0||a.at||'')).localeCompare(String(b.date+(b.at0||b.at||''))));const Q=[],e=k==='g'?0.0005:1;
  for(const t of T){const d=txD(t),v=k==='r'?d.r:k==='g'?d.g:(+(d.x||{})[k]||0);if(!v||Math.abs(v)<e)continue;const s=v>0?1:-1;let a=Math.abs(v);while(a>=e&&Q.length&&Q[0].s!==s){const u=Math.min(a,Q[0].a);Q[0].a-=u;a-=u;if(Q[0].a<e)Q.shift()}if(a>=e)Q.push({s,a,d:t.date})}
  return Q}
function rpAge(c,k,at){const Q=rpOpenQ(c,k,at);
  if(!Q.length)return null;const ref=at||todayISO(),days=iso=>Math.max(0,Math.round((new Date(ref+'T12:00:00')-new Date(iso+'T12:00:00'))/864e5)),tot=Q.reduce((x,q)=>x+q.a,0);return {od:Q[0].d,d:days(Q[0].d),r:Math.round(Q.reduce((x,q)=>x+q.a*days(q.d),0)/tot)}}function rpBalOk(side,b,kd,tol){const has=k=>!kd.length||kd.includes(k),eR=tol?100000:1,eG=tol?0.01:0.0005,xs=Object.keys(b.X||{}).filter(k=>has(k)&&Math.abs(b.X[k])>=(tol?1:0.01));
  const r=has('r')&&Math.abs(b.R)>=eR?b.R:0,g=has('g')&&Math.abs(b.G)>=eG?b.G:0,neg=r<0||g<0||xs.some(k=>b.X[k]<0),pos=r>0||g>0||xs.some(k=>b.X[k]>0);
  return side==='all'?true:side==='bal'?(neg||pos):side==='d'?neg:side==='c'?pos:side==='dg'?g<0:side==='cg'?g>0:side==='dr'?r<0:side==='cr'?r>0:true}
function rpBalCnt(){const C=RPC.bal,o={},ids=C.tab==='p'&&C.ids.length?new Set(C.ids.map(String)):null;const L=CU().filter(c=>c.grp!=='بانک'&&cuSeen(c)&&(ids?ids.has(String(c.id)):(!C.grp.length||C.grp.includes(c.grp||''))));const B=L.map(c=>rpBalAt(c,C.at));RPSIDE.forEach(([v])=>{o[v]=B.filter(b=>rpBalOk(v,b,C.kd,C.tol)).length});return o}

/* نوار بالای گزارش‌های تنظیم‌دار: جستجو + «به انتخاب خودم» (+ «تا تاریخ» یا «بازه») — همان کادر جستجوی برنامه */
/* v122.0: دکمه «انتخاب» روشن = تنظیمی غیر از پیش‌فرض داده شده (گزارش‌های بدون حالت آماده) */
const rpCusN=k=>{const C=RPC[k],D=RPC0()[k];if(!C||!D)return 0;let n=0;for(const f in D){if(f==='pr'||f==='at'||f==='k'||f==='v'||(k==='moin'&&f==='ids'))continue;if(JSON.stringify(C[f])!==JSON.stringify(D[f]))n++}return n};
function rpBar2(o){const D=rpDef(RPT.k)||[],C=rpC(),cu=C.pr==='c'||(RPT.k==='moin'&&C.ids.length)||(!C.pr&&rpCusN(RPT.k)>0);
  return `<div class="stmbar rpsb"><div class="fsearch stms2">${ic('search')}<input id="rpQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="جستجو در ${esc(D[1]||'گزارش')}…" value="${esc(RPT.q)}">${RPT.q?`<button type="button" class="x" data-act="rpQClr" aria-label="پاک کردن جستجو">×</button>`:''}${o.nf?'':`<button type="button" class="cufbtn${cu?' on':''}" data-act="rpCus" aria-label="به انتخاب خودم">${ic('filter')}<span>${o.cl||'انتخاب'}</span>${RPT.k==='moin'&&C.ids.length?`<em>${toFa(C.ids.length)}</em>`:''}</button>`}${o.at?`<button type="button" class="cufbtn${C.at?' on':''}" data-act="rpAt" aria-label="تا تاریخ">${ic('cal')}<span>${C.at?esc(dates(C.at).fa.replace(/ [۰-۹]{4}$/,'')):'امروز'}</span></button>`:''}${o.per?`<button type="button" class="cufbtn${RPT.f||RPT.t?' on':''}" data-act="rpRange" aria-label="بازه تاریخ">${ic('cal')}<span>${esc(RPT.f||RPT.t?rpPerTx():'بازه')}</span></button>`:''}</div></div>`}
RPF.bal=function(){xaSync();const C=RPC.bal,at=C.at,pr=C.pr,side=pr==='bad'?'dr':pr==='all'?'bal':C.side,kd=pr==='c'?C.kd:[],tol=pr==='c'?C.tol:0,has=k=>!kd.length||kd.includes(k);
  /* بازبینی گزارش‌ها: (۱) مانده سکه و ارز هم در ردیف می‌آید (حسابی که فقط دلار یا سکه مانده داشت «تسویه» دیده می‌شد)؛ (۲) «ارز ردیف» همان چیزی است که نشان داده، مرتب و جمع زده می‌شود (فقط طلا → تومان نمی‌آید)؛
     (۳) «بدحساب‌ها» فقط حساب‌های معامله: هزینه، سرمایه، ذوب و حساب داخلی بدحساب نیستند (همان تعریف داشبورد، RDX)؛ (۴) «خلاصه» = ردیف یک‌خطی بدون مدت (این کلید کاری نمی‌کرد)؛ (۵) فهرست بیش از ۴۰۰ حساب با پیام کوتاه می‌شود */
  const ids=pr==='c'&&C.tab==='p'&&C.ids.length?new Set(C.ids.map(String)):null;
  let A=[];for(const c of CU()){if(c.grp==='بانک'||!cuSeen(c))continue;if(ids){if(!ids.has(String(c.id)))continue}else if(pr==='c'&&C.grp.length&&!C.grp.includes(c.grp||''))continue;if(pr==='bad'&&RDX.has(c.grp||''))continue;const b=rpBalAt(c,at);if(!rpBalOk(side,b,kd,tol))continue;
    const ag=has('r')&&Math.abs(b.R)>=1?rpAge(c,'r',at):null,gg=(pr==='c'&&C.gage&&has('g')&&Math.abs(b.G)>=0.0005)?rpAge(c,'g',at):null,d=ag?(pr==='c'&&C.age==='r'?ag.r:ag.d):0;
    if(pr==='bad'&&!(b.R<0&&d>=C.bd))continue;A.push({c,b,R:has('r')?b.R:0,G:has('g')?b.G:0,ag,gg,d})}
  const tr=A.filter(a=>a.R<0),tb=A.filter(a=>a.R>0),sR=tr.reduce((s,a)=>s+a.R,0),sB=tb.reduce((s,a)=>s+a.R,0),sG=A.reduce((s,a)=>s+a.G,0);
  A.sort(pr==='bad'?(x,y)=>y.d-x.d:(x,y)=>Math.abs(y.R)-Math.abs(x.R)||Math.abs(y.G)-Math.abs(x.G));
  const note=a=>[a.ag?(pr==='c'&&C.age==='r'?'مدت رأس '+rpN(a.ag.r)+' روز':'باز از '+dates(a.ag.od).fa+' · '+rpN(a.ag.d)+' روز'):'',a.gg?'طلا '+rpN(pr==='c'&&C.age==='r'?a.gg.r:a.gg.d)+' روز':''].filter(Boolean).join(' · ');
  const sum=pr==='c'&&C.sum;
  const rows=A.slice(0,400).map((a,i)=>rpRow({av:rpAv(a.c),t:esc(cuName(a.c)),s:sum?'':esc(note(a)),v:((Math.abs(a.R)>=1?rpVal(a.R,'تومان'):'')+(Math.abs(a.G)>=0.0005?rpVal(a.G,'گرم',wFmt):'')+rpXv(a.b.X,has))||'<em class="z"><small>تسویه</small></em>',at:` data-act="rpCu" data-id="${a.c.id}"`})).join('');
  const xs=kd.filter(k=>k!=='r'&&k!=='g').map(k=>{const s=A.reduce((x,a)=>x+(+(a.b.X||{})[k]||0),0);return Math.abs(s)>=0.01?[esc((XA[k]||{}).t||k)+' · خالص',qFmt(Math.abs(s)),rpSide(s),rpSideT(s)]:null}).filter(Boolean);
  const cells=[...(has('r')?[['طلبکاریم · '+rpN(tr.length)+' حساب',fmt(Math.abs(sR)),'r','تومان'],['بدهکاریم · '+rpN(tb.length)+' حساب',fmt(sB),'b','تومان']]:[]),...(has('g')&&Math.abs(sG)>=0.0005?[['طلا · خالص',wFmt(Math.abs(sG))+' گرم',rpSide(sG),rpSideT(sG)]]:[]),...xs];
  return rpBar2({at:1,cl:'انتخاب خودم'})+rpPre([['all','هر چی هست'],['bad','بدحساب‌ها'],['c','به انتخاب خودم']])
   +(pr==='bad'?`<div class="rpnote">${ic('info')} حساب‌هایی که بیش از ${rpN(C.bd)} روز است تومان به ما بدهکارند، از قدیمی‌ترین</div>`:'')
   +(at?`<div class="rpnote">${ic('cal')} مانده‌ها در پایان ${esc(dates(at).fa)}</div>`:'')
   +(A.length?(cells.length?rpSum(cells):'')+`<div class="rpls">${rows}</div>`+rpTrunc(A.length,400,'حساب','بزرگ‌ترین مانده‌ها آمده؛ با «به انتخاب خودم» فهرست را کوچک‌تر کنید'):rpNone())};
RPF.moin=function(){const C=RPC.moin,[f,t]=rpRange(),L=C.ids.map(id=>custs.find(c=>String(c.id)===String(id)&&!c.del)).filter(Boolean);
  const top=rpBar2({per:1,cl:'حساب‌ها'});if(!L.length)return top+`<div class="rpno"><span class="rpnoi">${ic('user')}</span><b>حسابی انتخاب نشده</b><ul><li>از «حساب‌ها» یک یا چند حساب را انتخاب کنید</li><li>بازه تاریخ را از «بازه» عوض کنید</li></ul><button type="button" class="btn gold" data-act="rpCus">${ic('users')} انتخاب حساب</button></div>`;
  const ff=RPT.f||'',tt=RPT.t||'9999-12-31';let h='';
  for(const c of L){const T=(c.txs||[]).filter(x=>x&&!x.del&&!x.draft&&x.date),pre=T.filter(x=>ff&&x.date<ff),inn=T.filter(x=>x.date>=ff&&x.date<=tt),bal=Ls=>{let R=0,G=0;const X={};Ls.forEach(x=>{const d=txD(x);R+=d.r||0;G+=d.g||0;for(const k in (d.x||{}))X[k]=(X[k]||0)+(+d.x[k]||0)});return {R:Math.round(R),G:Math.round(G*1000)/1000,X}},o=bal(pre),e=bal(pre.concat(inn));
    /* v122.0 «ارز ردیف» (کیمیا): فقط جنس‌های انتخاب‌شده در مانده‌ها */
    const has=k=>!C.kd.length||C.kd.includes(k),V=(b)=>((has('r')?(Math.abs(b.R)>=1?rpVal(b.R,'تومان'):'<em class="z"><small>تومان تسویه</small></em>'):'')+(!C.nog&&has('g')&&Math.abs(b.G)>=0.0005?rpVal(b.G,'گرم',wFmt):'')+rpXv(b.X,has))||'<em class="z"><small>تسویه</small></em>';/* بازبینی گزارش‌ها: مانده سکه و ارز هم */
    const av=C.avg&&!C.nog&&has('g')?rpAvgG(T,ff,tt):null;
    h+=`<div class="rpmh">${rpRow({cls:'rpmhc',av:rpAv(c),t:esc(cuName(c))+(c.cno?' <i class="rpno2">'+toFa(c.cno)+'</i>':''),s:rpN(inn.length)+' سند در بازه',v:V(e),at:` data-act="rpCu" data-id="${c.id}"`})}<div class="rpmb${av?' m3':''}"><span><small>مانده ابتدای بازه</small>${V(o)}</span><span><small>مانده پایان بازه</small>${V(e)}</span>${av?`<span><small>میانگین وزن سپرده · ${rpN(av.n)} روز</small>${Math.abs(av.v)>=0.0005?rpVal(av.v,'گرم',wFmt):'<em class="z"><small>صفر</small></em>'}</span>`:''}</div></div>`;
    if(!C.sum){const S=inn.slice().sort((a,b)=>String(a.date+(a.at0||a.at||'')).localeCompare(String(b.date+(b.at0||b.at||''))));if(!C.asc)S.reverse();let last='';S.forEach(x=>{if(x.date!==last){last=x.date;h+=`<div class="fday">${esc(dates(x.date).fa)}</div>`}let r=rpTxRow(c,x,1);const ex=(C.pct?rpPctL(x):'')+(C.cp?rpCpL(c,x):'');if(ex&&r.endsWith('</div>'))r=r.slice(0,-6)+ex+'</div>';h+=r})}}
  return top+`<div class="rpls">${h}</div>`};
/* v122.0 «میانگین وزن سپرده» (کیمیا): میانگین مانده طلای حساب در بازه، روز به روز (مانده پایان هر روز) — شروع: اول بازه یا اولین سند، پایان: آخر بازه یا امروز */
function rpAvgG(T,ff,tt){const D=T.filter(x=>x.date).sort((a,b)=>String(a.date).localeCompare(String(b.date)));if(!D.length)return null;const s0=ff||D[0].date,e0=tt&&tt<todayISO()?tt:todayISO();if(e0<s0)return null;
  const dd=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);let cur=0,prev=s0,tot=0;
  for(const x of D){const g=txD(x).g||0;if(x.date<s0){cur+=g;continue}if(x.date>e0)break;tot+=cur*dd(prev,x.date);cur+=g;prev=x.date}
  tot+=cur*(dd(prev,e0)+1);const n=dd(s0,e0)+1;return {v:Math.round(tot/n*1000)/1000,n}}
/* «چاپ درصدها در ردیف جدا»: زیر هر سند، هر کالا با وزن، عیار، اجرت (٪ و تومانی) و سود */
function rpPctL(t){if(!t||t.type!=='inv')return '';const L=[],P=v=>toFa(String(Math.round(v*100)/100))+'٪';
  // v132.2 خواسته صاحب اپ، نمایش نرخ و جمع سود تعدادی
  (t.items||[]).forEach(it=>{if(!it)return;const J=ajPT(it),a=[J.P?'اجرت '+P(J.P):'',J.T?'اجرت '+ajExpr(it,J.T):'',+it.cnt?ajCostText(it.tot,it.w,it.cnt):'',+it.pp?'سود '+P(+it.pp):'',+it.ppT?'سود '+ppExpr(it):''].filter(Boolean);
    L.push([it.ab?'آبشده':(it.k||'کالا'),wFmt(+it.w||0)+' گرم',+it.ay&&+it.ay!==750?'عیار '+toFa(it.ay):'',...a].filter(Boolean).join(' · '))});
  (t.xr||[]).forEach(x=>{if(!x||x.a!=='gold'||!(+x.ajP||+x.ajT||+x.pp||+x.cnt&&xrAjOn(x)))return;const cost=xrCost(x,x,t.rate);L.push([xrLab(x),wFmt(xrWt(x))+' گرم',+x.ajP?'اجرت '+P(+x.ajP):'',+x.ajT?'اجرت '+ajExpr(x,x.ajT):'',cost?'وزن تمام‌شده '+wFmt(cost.g)+' گرم':'',cost?.sum?ajCostText(cost.sum,xrWt(x),x.cnt):'',+x.pp?'سود '+P(+x.pp):''].filter(Boolean).join(' · '))});
  return L.map(l=>`<div class="rpmp">${ic('ring')}<span>${esc(l)}</span></div>`).join('')}
/* «در حواله، اسم شخص مقابل را بیاور»: حواله‌ها، کارتخوان/حواله بانکی، واریزی و طرف دوم حواله با نام طرف */
function rpCpL(c,t){if(!t||t.type!=='inv')return '';const nm=id=>{const x=custs.find(z=>String(z.id)===String(id));return x?cuName(x):''},L=[];
  (t.pays||[]).forEach(p=>{if(!p)return;let o='';if(p.m==='cust'||((p.m==='hav'||p.m==='pos')&&p.bk))o=p.cuName||nm(p.cuId);else if(p.m==='lnk')o=t.lk?nm(t.lk.cu):'';else if(p.m==='dep')o=p.entName||(()=>{const e=entries.find(z=>String(z.id)===String(p.entId));return e?(e.holder||e.name||''):''})();if(!o)return;
    const a=pAmt(p),k=p.m==='lnk'?(p.lm==='pos'?'کارتخوان':'حواله'):p.m==='pos'?'کارتخوان':p.m==='dep'?'حواله به واریزی':'حواله';L.push(`${a>0?'دریافت':'پرداخت'} · ${k} · طرف مقابل «${esc(o)}» · ${fmt(Math.abs(a))} تومان`)});
  return L.map(l=>`<div class="rpmp cp">${ic('swap')}<span>${l}</span></div>`).join('')}
/* موجودی اجناس: هر کالا با موجودی و آخرین حرکت (مدت خواب) */
// v137.0 خواسته صاحب اپ، تاریخ آخرین حرکت از همان دو سمت گردش فیزیکی
function rpLastMove(cut){
  const M=new Map();
  gdStockAll('',(k,w,n,at,dt)=>{
    const d=dt||stockDay(at);
    if((w||n)&&d&&(!cut||d<=cut)&&(!M.has(k)||M.get(k)<d))M.set(k,d)
  });
  return M
}
function skHistoryNotice(cut,keys){
  if(!cut)return '';
  const missing=[];stockBasesAt(gdC(),cut,missing);
  const names=missing.filter(k=>!keys||keys.includes(k)).map(k=>XA[k]?.t||k);
  return names.length?`سابقهٔ اصلاح ${names.join('، ')} کامل نیست. ماندهٔ این تاریخ و جمع‌های وابسته برآوردی است.`:''
}
function skHistoryWarning(cut,keys){
  const t=skHistoryNotice(cut,keys);
  return t?`<div class="rpnote skUncertain">${ic('alert')} ${esc(t)}</div>`:''
}
/* v122.0 «نمایش فی دریافتی» (کیمیا: میانگین / آخرین مقدار): از ردیف‌های خرید/دریافت هر کالا تا آن روز —
   کالای فی‌دار (فی خرید fb: تا ۱۰۰ = درصد، بیشتر = تومان هر گرم)؛ بقیه قیمت خرید هر گرم (وزن خام) یا هر عدد (سکه، ارز، غیر طلا) = مبلغ ÷ مقدار */
function rpFeeIn(cut){const M=new Map(),put=(k,o)=>{if(!k)return;let z=M.get(k);if(!z)M.set(k,z={f:[],p:[]});(o.f?z.f:z.p).push(o)};
  for(const c of custs){if(!c||c.del||c.sys)continue;for(const t of c.txs||[]){if(!t||t.del||t.type!=='inv'||(cut&&(!t.date||t.date>cut)))continue;const at=String(t.date||'')+'|'+String(t.at0||t.at||'');
    (t.xr||[]).forEach(x=>{if(!x||x.pul||rpPv(x)||!(x.t==='buy'||x.t==='in'))return;let k,q;if(x.a==='gold'){k=x.pz?'سکه پارسیان':!x.cat||x.cat==='تعویض'||x.cat==='مرجوعی'?'متفرقه':x.cat==='آبشده'&&x.sh===1?STK_SH:x.cat;q=xrWt(x)}else{k=x.a;q=parseFloat(x.q)||0}
      if(!(q>0))return;const isW=x.a==='gold';/* v131.2 ارزش موجودی طلا از جمله پارسیان بر حسب گرم است. *//* v130.8 خواسته صاحب اپ: فی ثابت قدیمی جای مبلغ واقعی خرید خام را نگیرد */if(+x.fb>0&&x.a==='gold'&&!x.pz&&!gdNoFee(k))put(k,{f:1,v:+x.fb,q,at});else if(x.t==='buy'&&+x.amount>0)put(k,{v:+x.amount/q,a:+x.amount,q,at,w:isW});
      else if(isW&&+x.cnt>0){const cost=xrCost(x,x,t.rate);if(cost?.sum)put(k,{v:cost.sum/q,a:cost.sum,q,at,w:true})}})}}
  const R=new Map();M.forEach((z,k)=>{const L=z.f.length?z.f:z.p;if(!L.length)return;const last=L.reduce((a,b)=>b.at>a.at?b:a),f=!!z.f.length,tq=L.reduce((s,o)=>s+o.q,0);
    R.set(k,{f,w:!f&&!!L[0].w,a:f?L.reduce((s,o)=>s+o.v*o.q,0)/tq:L.reduce((s,o)=>s+o.a,0)/tq,l:last.v,n:L.length})});return R}
const rpFeeTx=(o,v)=>o.f?(v<=100?toFa(String(Math.round(v*100)/100))+'٪':fmt(Math.round(v))+' تومان هر گرم'):(o.w?'هر گرم ':'هر عدد ')+fmt(Math.round(v));
RPF.stk=function(){const C=RPC.stk,pr=C.pr,cu=pr==='c',at=C.at||'',LM=rpLastMove(at),GN={g:'طلای خام',m:'طلای ساخته',o:'غیر طلا',c:'سکه',f:'ارز'},ref=at||todayISO(),dd=iso=>Math.max(0,Math.round((new Date(ref+'T12:00:00')-new Date(iso+'T12:00:00'))/864e5));
  const tol=cu&&C.tol,fm=cu?C.fee:'',FI=fm?rpFeeIn(at):null;
  let A=stkAll(at).map(o=>{const k=o.k,lm=LM.get(k)||'',u=o.isX?((XA[k]||{}).u||'عدد'):'گرم';let v=+o.v||0;if(tol&&Math.abs(v)<(u==='گرم'?0.01:1))v=0;return {k,l:o.t,g:o.g,v,u,n:o.isX?0:o.n,lm,d:lm?dd(lm):null,fi:FI?FI.get(k):null}});
  if(cu&&C.tab==='k'){if(C.gk.length)A=A.filter(a=>C.gk.includes(a.k))}else if(cu&&C.grp.length)A=A.filter(a=>C.grp.includes(a.g));if(!(cu&&C.z))A=A.filter(a=>a.n||Math.abs(a.v)>(a.u==='گرم'?0.0004:0));
  if(pr==='slp'){A=A.filter(a=>a.v>0).sort((x,y)=>(y.d==null?1e9:y.d)-(x.d==null?1e9:x.d))}
  const fv=a=>{if(!a.fi||a.fi.f)return null;const p=fm==='l'?a.fi.l:a.fi.a;return a.v>0?Math.round(a.v*p):0},TV=A.reduce((s,a)=>s+(fv(a)||0),0);
  const tg=A.filter(a=>a.u==='گرم'&&(a.g==='g'||a.g==='m')).reduce((s,a)=>s+a.v,0),neg=A.filter(a=>a.v<0||a.n<0).length;
  return rpBar2({cl:'انتخاب خودم',at:1})+rpPre([['all','هر چی هست'],['slp','مدت خواب اجناس'],['c','به انتخاب خودم']])+`<div class="rpnote">${ic(at?'cal':'info')} ${at?'موجودی در پایان '+esc(dates(at).fa):'موجودی امروز'} · برای اصلاح موجودی روی ردیف بزنید</div>`+skHistoryWarning(at)
   +(A.length?rpSum([['طلای مغازه',wFmt(tg)+' گرم','a'],['قلم',rpN(A.length),''],...(neg?[['منفی (کسری)',rpN(neg)+' قلم','r']]:[]),...(fm&&TV?[['ارزش به فی دریافتی',fmt(TV),'g',fm==='l'?'آخرین مقدار':'میانگین']]:[])])
     +`<div class="rpls">${A.map(a=>{const fx=fm?(a.fi?'فی دریافتی '+(fm==='l'?'(آخرین) ':'(میانگین) ')+rpFeeTx(a.fi,fm==='l'?a.fi.l:a.fi.a)+(fv(a)?' · ارزش '+fmt(fv(a)):''):'فی دریافتی ندارد'):'';
       return rpRow({av:`<i class="rpav g">${ic(a.u==='گرم'?'ring':'coin')}</i>`,t:esc(a.l),s:esc(GN[a.g]||'')+(a.n?' · '+qFmt(Math.abs(a.n))+(a.n<0?' عدد کسری':' عدد'):'')+(a.lm?' · آخرین حرکت '+dates(a.lm).fa+(pr==='slp'?' · <b class="'+(a.d>60?'old':'')+'">'+rpN(a.d)+' روز خواب</b>':''):' · بدون حرکت')+(fx?'<br>'+fx:''),v:`<em class="${a.v<0?'r':'a'}"><b>${a.v<0?'−':''}${a.u==='گرم'?wFmt(Math.abs(a.v)):qFmt(Math.abs(a.v))}</b><small>${esc(a.u)}${a.v<0||a.n<0?' · کسری':''}</small></em>`,at:' data-act="rpGo" data-k="stkp"'})}).join('')}</div>`:rpNone(['کالایی با این تنظیم موجودی ندارد','از «به انتخاب خودم» «کالاهای با موجودی صفر هم بیاید» را روشن کنید']))};
/* موجودی آبشده و متفرقه: هر تکه آبشده موجود (abBase) + آبشده شرطی + متفرقه */
RPF.abs=function(){const C=RPC.abs,at=C.at||'',kd=C.pr==='c'?C.kd:['a','s','m'],P=abBase('',at).filter(p=>p.av>0.0004),M=gdStockAll(at),ab=(M.get('آبشده')||{}).w||0,sh=(M.get(STK_SH)||{}).w||0,mt=(M.get('متفرقه')||{}).w||0;
  const pa=kd.includes('a')?P.filter(p=>!p.sh):[],ps=kd.includes('s')?P.filter(p=>p.sh):[],aw=P.filter(p=>!p.sh).reduce((s,p)=>s+p.av,0),sw=P.filter(p=>p.sh).reduce((s,p)=>s+p.av,0),sg=v=>(v<0?'−':'')+wFmt(Math.abs(v))+' گرم',df=(a,b)=>Math.abs(a-b)>0.0004,dA=kd.includes('a')&&df(aw,ab),dS=kd.includes('s')&&df(sw,sh);
  let h='';const pr=p=>rpRow({av:`<i class="rpav g">${ic('coin')}</i>`,t:(p.base?'موجودی قبلی':esc(p.cu||''))+(p.ang?' · انگ '+esc(toFa(p.ang)):''),s:[p.estimated?'مانده تخمینی':'',p.sh?'عیار ثبت نشده':'عیار '+toFa(p.ay),p.lab?'آزمایشگاه '+esc(p.lab):'',p.date?dates(p.date).fa:'',p.no?'سند '+toFa(p.no):'',p.ds?esc(p.ds):''].filter(Boolean).join(' · '),v:`<em class="a"><b>${wFmt(p.av)}</b><small>گرم${p.av<p.w-0.0004?' از '+wFmt(p.w):''}</small></em>`,at:p.cid?` data-act="rpTx" data-cu="${p.cid}" data-tx="${p.tx}"`:''});
  if(pa.length)h+=`<div class="rpgh2">آبشده · ${rpN(pa.length)} تکه</div><div class="rpls">${pa.map(pr).join('')}</div>`;
  if(ps.length)h+=`<div class="rpgh2">آبشده شرطی · ${rpN(ps.length)} تکه</div><div class="rpls">${ps.map(pr).join('')}</div>`;
  if(kd.includes('m')&&Math.abs(mt)>0.0004)h+=`<div class="rpgh2">متفرقه</div><div class="rpls">${rpRow({av:`<i class="rpav g">${ic('ring')}</i>`,t:'طلای متفرقه',s:'جمع موجودی (تکه به تکه ثبت نمی‌شود)',v:`<em class="${mt<0?'r':'a'}"><b>${mt<0?'−':''}${wFmt(Math.abs(mt))}</b><small>گرم</small></em>`,at:' data-act="rpGo" data-k="stkp"'})}</div>`;
  return rpBar2({cl:'انتخاب خودم',at:1})+rpPre([['all','هر چی هست'],['c','به انتخاب خودم']])+(at?`<div class="rpnote">${ic('cal')} موجودی در پایان ${esc(dates(at).fa)}</div>`:'')+skHistoryWarning(at,['آبشده',STK_SH,'متفرقه'])+rpSum([['آبشده',sg(ab),ab<0?'r':'a'],['شرطی',sg(sh),sh<0?'r':'a'],['متفرقه',sg(mt),mt<0?'r':'a']])
   /* بازبینی گزارش‌ها: سه عدد بالا همان موجودی صفحه «موجودی کالاها» است (قبلاً «آبشده» جمع تکه‌ها بود و با آن صفحه نمی‌خواند)؛ اگر جمع تکه‌های فهرست فرق دارد همین‌جا گفته می‌شود */
   +(dA||dS?`<div class="rpnote">${ic('info')} عددهای بالا موجودی صفحه «موجودی کالاها» است. جمع تکه‌های این فهرست:${dA?' آبشده '+wFmt(aw)+' گرم':''}${dA&&dS?' ·':''}${dS?' شرطی '+wFmt(sw)+' گرم':''} — خروج بدون تکه مشخص، اضافه‌برداشت یا اصلاح دستی را در گردش موجودی بررسی کنید</div>`:'')
   +(h||rpNone(['آبشده یا متفرقه‌ای در مغازه ثبت نشده','شاید تنظیم‌هایی که در «به انتخاب خودم» داده‌اید نتیجه‌ای ندارد']))};

/* ---- v111.6 خروجی همه گزارش‌ها (صاحب اپ: «گزارش‌ها را هم بهتر کن») ----
   هر گزارش همان چیزی را که روی صفحه است (با همان فیلتر، بازه و جستجو) به PDF/چاپ و Excel می‌دهد:
   rpExData() از خود صفحه می‌خواند — جمع‌ها (.rpsm)، سرتیترهای گروه/روز (.rpgh2/.fday) و ردیف‌ها (.rprw: نام · جزئیات · مقدار؛ ردیف سند .txr).
   PDF = قالب گزارش‌های برنامه (pdfDoc/pdfTop، جدول با سرتیتر تکرارشونده)؛ Excel = یک برگ راست‌به‌چپ، عدد اول هر مقدار عدد واقعی. */
const rpTxt=e=>e?clean(e.innerText||e.textContent||'').replace(/\s*\n\s*/g,' · '):'';
const rpNumOf=t=>{const m=toEn(String(t||'')).replace(/−/g,'-').match(/-?\d[\d,]*(\.\d+)?/);/* بازبینی گزارش‌ها: منفیِ نوشته‌شده با «−» (موجودی منفی) در Excel مثبت می‌شد */if(!m)return null;const v=+m[0].replace(/,/g,'');return isFinite(v)?v:null};
function rpExData(){const v=$('view'),W=v&&v.querySelector('.rpp');if(!W)return null;const D=rpDef(RPT.k)||[];
  const S=[...W.querySelectorAll('.rpsm>div')].map(d=>[rpTxt(d.querySelector('small')),rpTxt(d.querySelector('b')),rpTxt(d.querySelector('em'))]);
  /* بازبینی گزارش‌ها: (۱) ردیفی که جستجو پنهانش کرده — خودش یا قابِ دورش hidden است (ردیف سند داخل fcard) — در خروجی نمی‌آید؛ (۲) هر مقدارِ ردیف جدا (e: تومان، طلا، سکه…) تا در Excel هر کدام عدد خودش باشد؛
     (۳) دفتر معین: سرِ حساب + مانده ابتدا و پایان بازه (قبلاً نمی‌آمد) و عنوان ردیف سند تکرار نمی‌شود؛ (۴) پیام کوتاه‌شدن فهرست (rptr)؛ qn = [ردیف‌های مانده با جستجو، همه ردیف‌ها] */
  const R=[],vals=e=>e?[...e.querySelectorAll('em')].map(rpTxt).filter(Boolean):[];let all=0,shown=0;
  W.querySelectorAll('.rpgh2,.fday,.rprw,.txr,.rpmb>span,.rptr,.rpmp,.skUncertain').forEach(e=>{if(e.closest('.rpex'))return;const row=e.matches('.rprw:not(.rpmhc),.txr');if(row)all++;if(e.closest('[hidden]')||getComputedStyle(e).display==='none')return;if(row)shown++;
    if(e.matches('.rpgh2,.fday,.rptr,.skUncertain')){R.push({h:rpTxt(e)});return}
    if(e.matches('.rpmp')){R.push({t:'↳ '+rpTxt(e),s:'',v:''});return}
    if(e.matches('.rpmhc')){R.push({h:[rpTxt(e.querySelector('.rpt>b')),rpTxt(e.querySelector('.rpt>small'))].filter(Boolean).join(' · ')});return}
    if(e.matches('.rpmb>span')){const E=vals(e);R.push({t:rpTxt(e.querySelector(':scope>small')),s:'',v:E.join(' · '),e:E});return}
    if(e.matches('.rprw')){const E=vals(e.querySelector('.rpv'));R.push({t:rpTxt(e.querySelector('.rpt>b')),s:rpTxt(e.querySelector('.rpt>small')),v:E.join(' · ')||rpTxt(e.querySelector('.rpv')),e:E});return}
    const tx=e.querySelector('.tx'),am=e.querySelector('.am,.txa,.txv,.v'),cn=tx&&tx.querySelector('em.rpcn'),ti=rpTxt(tx&&tx.querySelector('b')),sm=tx&&tx.querySelector('small')?rpTxt(tx.querySelector('small')):'';R.push({t:cn?rpTxt(cn):ti,s:cn?ti+(sm?' · '+sm:''):sm,v:rpTxt(am)})});
  const period=tab=>followDay?followTitle(RPT.k)+' · '+dates(followDay).fa:dueKinds.find(v=>v[0]===tab)[1];
  const per=RPT.k==='waitin'?waitLabels[waitView]:RPT.k==='pickup'?period(pickupView)+' · '+followLabels[followGroup]:RPT.k==='dues'?period(dueFilter)+' · '+dueGroupLabel()+(dueAsset==='all'?'':' · '+dueAssets[dueAsset]):(RPT.f||RPT.t)?rpPerTx():'',C=rpC(),at=C&&C.at?'مانده در پایان '+dates(C.at).fa:'',q=clean(RPT.q||'');
  return {t:D[1]||'گزارش',d:D[2]||'',per,at,q,qn:q&&all?[shown,all]:null,S,R:R.filter(r=>r.h||r.t||r.v)}}
const rpFile=X=>('گزارش '+X.t+' '+dates().fa).replace(/[\\/:*?"<>|]/g,'-');
function rpPdfHTML(X){const n=X.R.filter(r=>!r.h).length;
  const html=`<section class="pg">${pdfTop('گزارش',dates())}<h1>${esc(X.t)}</h1><div class="sub">${X.d?'<span class="rg">'+esc(X.d)+'</span>':''}${X.per?'<span class="rg">'+esc(X.per)+'</span>':''}${X.at?'<span class="rg">'+esc(X.at)+'</span>':''}${X.q?'<span class="rg">جستجو: '+esc(X.q)+(X.qn?' · '+fmt(X.qn[0])+' ردیف از '+fmt(X.qn[1])+'؛ جمع‌ها برای همه ردیف‌هاست':'')+'</span>':''}<span class="rg">${fmt(n)} ردیف</span></div>
  ${X.S.length?`<div class="kcs">${X.S.map(([l,v,u])=>`<div class="kc"><div class="kh">${esc(l)}</div><div class="kv"><bdi>${esc(v)}</bdi>${u?`<u>${esc(u)}</u>`:''}</div></div>`).join('')}</div>`:''}
  <table class="rpt2"><thead><tr><th>#</th><th class="ds">شرح</th><th class="dt">جزئیات</th><th>مقدار</th></tr></thead><tbody>${(()=>{let i=0;return X.R.map(r=>r.h?`<tr class="gh"><td colspan="4">${esc(r.h)}</td></tr>`:`<tr><td class="n">${fmt(++i)}</td><td class="ds"><b>${esc(r.t)}</b></td><td class="dt">${esc(r.s)}</td><td class="am">${esc(r.v)}</td></tr>`).join('')})()}</tbody></table>${pdfFoot()}</section>`;
  const css=`.kcs{display:grid;grid-template-columns:repeat(${Math.min(4,Math.max(1,X.S.length))},1fr);gap:1.6mm;margin:2mm 0 0}.kc{min-width:0;border:.15mm solid #a89a7c;border-top:.45mm solid #a87b1f;padding:1.2mm 2.6mm 1.4mm}.kh{font-size:6.6pt;font-weight:700;color:#5f4712}
  .kv{display:flex;align-items:baseline;gap:1.2mm;flex-wrap:wrap}.kv bdi{font-size:11.5pt;font-weight:800;line-height:1.35}.kv u{font-size:6.6pt;color:#544c42;font-weight:500;text-decoration:none}
  table.rpt2{width:100%;border-collapse:collapse;margin-top:3mm}.rpt2 th{text-align:center;padding:1.2mm 1mm}.rpt2 th.ds,.rpt2 th.dt{text-align:right}.rpt2 td{font-size:7.6pt;padding:1.2mm 1mm;vertical-align:top;border-bottom:.15mm solid #a89a7c}
  .rpt2 td.n{color:#544c42;text-align:center;width:7mm}.rpt2 td.ds b{font-weight:700}.rpt2 td.dt{color:#38322b;font-size:6.8pt}.rpt2 td.am{text-align:left;white-space:nowrap;font-weight:700;font-size:7.8pt}
  .rpt2 tr.gh td{background:#f4ecd8;font-weight:800;color:#5a3f08;border-bottom:.3mm solid #a87b1f}.rpt2 thead{display:table-header-group}.rpt2 tr{break-inside:avoid}`;
  return pdfDoc(rpFile(X),html).replace(/@page\{size:A5 landscape;[^}]*\}/,'@page{size:A4;margin:10mm 10mm}').replace('</head>','<style>'+css+'</style></head>')}
ACT.rpPdf=()=>{/* v121.8: خلاصه وضعیت ستون‌های خودش را دارد (کیمیا) */if(RPT.k==='sum'){openPrint(()=>smPdfHTML());return}const X=rpExData();if(!X||!X.R.length){toast('ردیفی برای چاپ نیست',true);return}openPrint(()=>rpPdfHTML(X))};
ACT.rpXls=()=>{if(RPT.k==='sum'){smXls();return}const X=rpExData();if(!X||!X.R.length){toast('ردیفی برای Excel نیست',true);return}if(typeof XLSX==='undefined'){toast('برای Excel اینترنت لازم است',true);return}
  const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};const mx=Math.max(1,...X.R.map(r=>(r.e||[]).length));/* بازبینی گزارش‌ها: هر مقدار ردیف (تومان، طلا، سکه…) ستون عدد خودش را دارد */
  const A=[['گزارش '+X.t+' — مطلا'],['تاریخ گزارش',dates().fa],X.per?['بازه',X.per]:null,X.at?['مانده',X.at]:null,X.q?['جستجو',X.q+(X.qn?' — '+X.qn[0]+' ردیف از '+X.qn[1]+'؛ جمع‌ها برای همه ردیف‌هاست':'')]:null,[],...X.S.map(([l,v,u])=>[l,rpNumOf(v)!=null&&!/[\/:]/.test(v)?rpNumOf(v):v,u||'']),[],['ردیف','شرح','جزئیات',...Array.from({length:mx},(_,j)=>j?['مقدار '+toFa(j+1),'واحد '+toFa(j+1)]:['مقدار','واحد / توضیح']).flat()]];
  let i=0;X.R.forEach(r=>{if(r.h){A.push(['',r.h]);return}A.push([++i,r.t,r.s,...(r.e&&r.e.length?r.e:[r.v]).flatMap(tx=>{const nv=rpNumOf(tx);return nv!=null?[nv,clean(toEn(tx).replace(/[-−]?\d[\d,]*(\.\d+)?/,''))]:[tx,'']})])});
  const ws=XLSX.utils.aoa_to_sheet(A.filter(x=>x!==null));ws['!cols']=[{wch:7},{wch:34},{wch:44},...Array.from({length:mx},()=>[{wch:18},{wch:22}]).flat()];for(const k in ws){const cl=ws[k];if(k[0]!=='!'&&cl&&typeof cl.v==='number'&&Math.abs(cl.v)>=1000)cl.z=Number.isInteger(cl.v)?'#,##0':'#,##0.###'}XLSX.utils.book_append_sheet(wb,ws,'گزارش');save(rpFile(X)+'.xlsx',XLSX.write(wb,{bookType:'xlsx',type:'array'}),'فایل Excel «'+X.t+'» آماده شد')};

/* v129.7 خواسته صاحب اپ: سررسید طلب بر پایهٔ ماندهٔ تأییدشدهٔ کارت مشتری */ const dueKinds=[['all','همه'],['late','معوق'],['today','امروز'],['next','آینده'],['none','بی‌تاریخ']];
// v131.1 خواسته صاحب اپ: فقط فهرست پیگیری مشتری‌ها، بدون تغییر سند یا ماندهٔ همکار.
const followCustomer=c=>clean(c.grp||'')!=='همکار';
// v131.9 خواسته صاحب اپ، یک تفکیک برای جمع، فهرست، تقویم و خروجی. حساب‌های بدون گروه مثل قبل مشتری‌اند.
let followDay='',followGroup='all';
const followLabels={all:'همه',customer:'مشتری',peer:'همکار'};
const followBadge=c=>`<em class="followTag">${followCustomer(c)?'مشتری':'همکار'}</em>`;
const followScope=()=>`<div class="seg rpseg2 rpkx">${Object.entries(followLabels).map(([k,t])=>`<button type="button" class="${followGroup===k?'on':''}" data-act="dueGroup" data-k="${k}" aria-pressed="${followGroup===k}">${ic(k==='all'?'list':k==='peer'?'users':'user')}${t}</button>`).join('')}</div>`;
const followIn=(c,g)=>g==='all'||(g==='customer'?followCustomer(c):!followCustomer(c));
const followRows=k=>k==='pickup'?pickupList(followGroup):dueReportBase().filter(a=>!dueGroupKey||gacK(a.c)===dueGroupKey);

const followTitle=k=>k==='pickup'?'تاریخ تحویل':'تاریخ تسویه';
const followMatch=(a,tab)=>followDay?a.day===followDay:tab==='all'||a.kind===tab;
function followCalendar(){
  const title=followTitle(RPT.k);
  return rpBar(false,`<button type="button" class="cufbtn${followDay?' on':''}" data-act="followCal" aria-label="${title}">${ic('cal')}<span>${title}</span></button>`)
}
function followControls(all,tab,act){
  return followCalendar()+followDates(all,tab,act)
}
function followDates(all,tab,act){
  const title=followTitle(RPT.k);
  return (followDay?`<div class="followSelected"><button data-act="followCal">${ic('cal')}${title} · ${esc(dates(followDay).fa)}</button><button data-act="followReset">${ic('x')}همه تاریخ‌ها</button></div>`:followTabs(dueKinds,all,tab,act))
}
ACT.followCal=()=>{
  const k=RPT.k;if(!['pickup','dues'].includes(k)||!rpOk(k))return;
  const rows=followRows(k);
  const marks=new Set(rows.map(a=>a.day).filter(Boolean));
  openCal(followDay||todayISO(),day=>{
    if(RPT.k!==k||!rpOk(k))return;
    if(k==='pickup')pickupView='all';else dueFilter='all';
    followDay=day;render()
  },{title:followTitle(k),marks,sub:'روزهای دارای '+(k==='pickup'?'تحویل':'طلب')+' با نقطه مشخص شده‌اند'})
};
ACT.followReset=()=>{followDay='';render()};
// تاریخ واقعی هر حساب ملاک است. گروه بی‌تاریخ بعد از همهٔ روزها می‌آید.
function followByDay(rows,row,empty){
  if(!rows.length)return rpEmpty(followDay?'برای این تاریخ موردی ثبت نشده':empty);
  const groups=new Map();
  for(const a of rows){
    if(!groups.has(a.day))groups.set(a.day,[]);
    groups.get(a.day).push(a)
  }
  return '<div class="rpls">'+[...groups].map(([day,L])=>{
    const gold=L.reduce((s,a)=>s+Math.round(1000*(a.weight??(a.keys.includes('g')?-a.parts.g:0))),0);
    const cash=L.reduce((s,a)=>s+(a.keys?.includes('r')?-a.parts.r:0),0);
    const sum=[gold?wFmt(gold/1000)+' گرم':'',cash?fmt(cash)+' تومان':''].filter(Boolean).join(' · ');
    const title=day?dates(day).fa:'بدون تاریخ';
    return `<div class="fday followHead ${L[0].kind}"><b>${ic(day?'cal':'clock')}${esc(title)} <small>${fmt(L.length)} حساب</small></b><strong>${sum}</strong></div>`+L.map(row).join('')
  }).join('')+'</div>'
}
// v131.7 خواسته صاحب اپ، فقط در گزارش طلب مشتریان، کل طلب با همکاران و امکان تفکیک گروه
let dueFilter='all',dueAsset='all';
const dueAssets={all:'همه',g:'طلا',r:'تومان'};
function dueInfo(c,b,probe=false,asset='all'){
  if(!c||c.sys||c.del||RDX.has(c.grp)||!cuSeen(c))return null;
  b=b||cuBal(c);
  const W=cuWait(c),parts={r:b.R-W.v,g:b.G,...b.X},keys=Object.keys(parts).filter(k=>parts[k]<0&&(asset==='all'||k===asset));
  if(!keys.length)return null;
  let day='';
  const stamp=c.collectBy;
  if(probe||stamp?.day&&/^\d{4}-\d{2}-\d{2}$/.test(stamp.day)){
    /* وعدهٔ یک دورهٔ بسته نباید برای بدهی تازه دوباره فعال شود. */ const open={},orig={},pending=new Map();
    for(const z of W.L)pending.set(z.t,(pending.get(z.t)||0)+z.a);
    const list=(c.txs||[]).filter(t=>!t.del).sort((a,b)=>String(a.at0||a.at||a.date||'').localeCompare(String(b.at0||b.at||b.date||'')));
    for(const t of list){
      const d=txD(t),v={r:d.r-(pending.get(t)||0),g:d.g,...d.x};
      for(const k of keys){
        const prev=open[k]||0;
        open[k]=Math.round((prev+(v[k]||0))*1000)/1000;
        if(prev>=0&&open[k]<0)orig[k]=String(t.at0||t.at||t.id)
      }
    }
    if(probe)return orig;
    const active=keys.some(k=>orig[k]&&orig[k]===stamp.orig?.[k]);
    if(active)day=stamp.day;

  }
  const now=todayISO(),kind=!day?'none':day<now?'late':day===now?'today':'next';
  return {c,parts,keys,day,kind,wait:!!W.v}
}
const dueDateText=a=>a.day?(a.kind==='late'?'معوق · ':a.kind==='today'?'امروز · ':'')+dates(a.day).fa:'بدون تاریخ تسویه';
const dueList=(asset='all',includeColleagues=false)=>CU().filter(c=>includeColleagues||followCustomer(c)).map(c=>dueInfo(c,null,false,asset)).filter(Boolean).sort((a,b)=>(a.day||'9999').localeCompare(b.day||'9999')||a.parts.r-b.parts.r);
function dueCard(c,b){
  const a=dueInfo(c,b);if(!a||!can('debt')||(!can('cuEd')&&!a.day))return '';
  return `<div class="duecard ${a.kind}"><button data-act="dueEdit" data-id="${esc(c.id)}">${dateMark(false)}<span><b>${a.day?'تاریخ تسویه طلب':'تعیین تاریخ تسویه'}</b><small>${a.day?esc(dueDateText(a)):'یادآوری برای ماندهٔ این حساب'}</small></span>${ic('chev')}</button>${a.day?`<button data-act="dueIcs" data-id="${esc(c.id)}">${ic('bell')} تقویم گوشی</button>`:''}</div>`
}
function dueFind(id){return can('debt')&&dueInfo(CU().find(c=>String(c.id)===String(id)))}
ACT.dueEdit=d=>{
  const a=dueFind(d.id);if(!a)return;
  if(!can('cuEd'))return ACT.dueIcs(d);
  const choose=()=>openCal(a.day||todayISO(),day=>set(day));
  const set=day=>{
    const fresh=dueFind(d.id);if(!fresh||!can('cuEd')||fresh.day!==a.day)return toast('حساب تغییر کرده؛ دوباره بررسی کنید',true);
    if(day&&day<todayISO())return toast('امروز یا تاریخ آینده را انتخاب کنید',true);
    const c=fresh.c;
    const linked=c.collectBy?.tx!=null&&c.txs.find(t=>!t.del&&t.id===c.collectBy.tx);
    if(linked){if(day)linked.collectDay=day;else delete linked.collectDay}
    c.collectBy=day?{day,orig:dueInfo(c,null,true),...(linked?{tx:linked.id}:{})}:null;
    saveCu();logA('cust',day?'تعیین تاریخ تسویه':'حذف تاریخ تسویه',cuName(c)+(day?' · '+dates(day).fa:''),{cu:c.id});
    render();toast(day?'یادآوری تسویه ثبت شد':'یادآوری حذف شد');dueTick()
  };
  if(!a.day)return choose();
  sheet(`<div class="sh-h"><b>تسویه · ${esc(cuName(a.c))}</b><button class="x" data-act="close">×</button></div><div class="dcbody"><button id="dueMove">${ic('cal')} تغییر تاریخ · ${esc(dates(a.day).fa)}</button><button id="dueDelete">${ic('x')} حذف یادآوری</button></div>`);
  $('dueMove').onclick=choose;$('dueDelete').onclick=()=>{closeSheet();set('')}
};
ACT.dueIcs=d=>{
  const a=dueFind(d.id);if(!a?.day)return;
  const day=a.day.replace(/-/g,''),id=String(a.c.id).replace(/[^a-z0-9_-]/gi,''),ts=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
  const body=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Motalla//Collection//FA','BEGIN:VEVENT','UID:collect-'+id+'@talayemotalla.ir','DTSTAMP:'+ts,'DTSTART;TZID=Asia/Tehran:'+day+'T090000','DTEND;TZID=Asia/Tehran:'+day+'T091500','SUMMARY:پیگیری تسویه حساب '+String(a.c.cno||'').replace(/\D/g,''),'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:پیگیری تسویه','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
  dlFile(new File([body],'settlement-'+day+'.ics',{type:'text/calendar'}));toast('رویداد ساعت ۹ را در تقویم ذخیره کنید. تغییرات بعدی را در تقویم هم اعمال کنید.')
};
// v140.2 خواسته صاحب اپ، گروه واقعی و کد قلک فقط برای گزارش طلب، جدا از منطق تحویل.
let dueGroupKey='',dueByGroup=false;
const dueGroupName=g=>g==='-'?'بدون گروه':g||'همه گروه‌ها';
const dueGroupLabel=()=>dueGroupKey?dueGroupName(dueGroupKey):dueByGroup?'به تفکیک گروه':'همه گروه‌ها';
function dueReportBase(){
  const q=srQ(RPT.q);
  return dueList(dueAsset,true).filter(a=>{
    if(!q)return true;
    const c=a.c;
    return srHitS(srN([cuName(c),c.cno,dueGroupName(gacK(c)),cuJarCode(c),dueDateText(a),a.wait?'حواله در انتظار تأیید':'',...a.keys.map(k=>[Math.abs(a.parts[k]),k==='r'?'تومان':k==='g'?'گرم':XA[k]?.t].join(' '))].join(' ')),q,true)
  })
}
function dueScopeButtons(){
  return `<div class="dueScope"><button data-act="dueChooseGroup" class="${dueGroupKey?'on':''}" aria-label="انتخاب گروه حساب">${ic('users')}<b>${esc(dueGroupName(dueGroupKey))}</b>${ic('chev')}</button>
    <button data-act="dueOrder" aria-pressed="${dueByGroup}" class="${dueByGroup?'on':''}">${ic('list')}تفکیک گروهی</button></div>`
}
ACT.dueChooseGroup=()=>{
  if(cur!=='rpt'||RPT.k!=='dues'||!rpOk('dues'))return;
  RPT.q=$('rpQ')?.value||'';
  const counts=new Map(),rows=dueReportBase().filter(a=>followMatch(a,dueFilter));
  for(const {c} of rows){const g=gacK(c);counts.set(g,(counts.get(g)||0)+1)}
  const keys=['',...groupsList().filter(g=>counts.has(g)),...(counts.has('-')?['-']:[])];
  if(dueGroupKey&&!keys.includes(dueGroupKey))keys.push(dueGroupKey);
  sheet(`<div class="sh-h"><div><b>گروه حساب</b><small class="shsub">تعداد حساب‌ها با فیلترهای فعلی</small></div>
    <button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>
    <div class="cufs">${keys.map(k=>`<button class="cufr${k===dueGroupKey?' on':''}" data-act="duePickGroup" data-g="${esc(k)}" aria-pressed="${k===dueGroupKey}">
    <span class="cufi">${ic(k==='قلک'?'qlk':k==='مشتری'?'user':'users')}</span><span class="tx"><b>${esc(dueGroupName(k))}</b></span>
    <em>${fmt(k?counts.get(k)||0:rows.length)}</em><span class="cufc">${ic('check')}</span></button>`).join('')}</div>`)
};
ACT.duePickGroup=d=>{if(cur!=='rpt'||RPT.k!=='dues'||!rpOk('dues'))return;dueGroupKey=d.g||'';closeSheet();render()};
ACT.dueOrder=()=>{RPT.q=$('rpQ')?.value||'';dueByGroup=!dueByGroup;render()};
function dueBlocks(rows,row,empty){
  if(!dueByGroup||!rows.length)return followByDay(rows,row,empty);
  const groups=new Map();
  for(const a of rows){const g=gacK(a.c);if(!groups.has(g))groups.set(g,[]);groups.get(g).push(a)}
  return [...groups].sort(([a],[b])=>dueGroupName(a).localeCompare(dueGroupName(b),'fa')).map(([g,list])=>{
    const sum=k=>list.reduce((v,a)=>v+(a.keys.includes(k)?-a.parts[k]:0),0),r=sum('r'),w=sum('g');
    return `<div class="rpgh2 dueGH"><b>${ic(g==='قلک'?'qlk':'users')}${esc(dueGroupName(g))} · ${fmt(list.length)} حساب</b><span>${[w?wFmt(w)+' گرم':'',r?fmt(r)+' تومان':''].filter(Boolean).join(' · ')}</span></div>`+followByDay(list,row,empty)
  }).join('')
}
function dueSearchRefresh(){
  const top=$('dueTotals'),body=$('dueBody');
  if(!top||!body||cur!=='rpt'||!rpOk('dues'))return;
  const content=dueReportContent();
  top.innerHTML=content.summary;body.innerHTML=content.list
}

function dueReportContent(){
  xaSync();
  const all=followRows('dues'),A=all.filter(a=>followMatch(a,dueFilter));
  const sum=(k,L=A)=>L.reduce((s,a)=>s+Math.max(0,-a.parts[k]),0);
  const dated=A.filter(a=>a.day&&a.parts.g<0);
  const rows=dueBlocks(A,a=>rpRow({av:a.keys.includes('g')?'<i class="rpav">'+ic('coin')+'</i>':rpAv(a.c),t:esc(cuName(a.c)),s:`<em class="followTag">${a.c.grp?cuGroupTag(a.c):'بدون گروه'}</em> <span class="duewhen">${ic('cal')} ${esc(dueDateText(a))}</span>${a.c.cno?' · کد '+toFa(a.c.cno):''}${a.wait?' · حواله در انتظار تأیید':''}`,v:a.keys.slice().sort((x,y)=>(y==='g')-(x==='g')).map(k=>`<span class="dueamt ${k==='g'?'metal':''}">${rpVal(a.parts[k],esc(k==='r'?'تومان':k==='g'?'گرم':XA[k]?.t||k),k==='r'?fmt:k==='g'?wFmt:qFmt)}</span>`).join(''),cls:'due-'+a.kind+(a.keys.includes('g')?' hasgold':''),at:` data-act="rpCu" data-id="${esc(a.c.id)}"`}), 'در این گروه طلبی ندارید');
  const summary=dueAsset!=='all'?followTotals([dueAsset==='r'?['cash','طلب تومانی',fmt(sum('r')),'تومان']:['coin','طلب طلا',wFmt(sum('g')),'گرم'],['user','حساب بدهکار',fmt(A.length),'حساب']]):`<div class="rpsm duebox">
    <div><small>${ic('coin')} طلب طلا</small><b>${wFmt(sum('g'))}</b> <em>گرم</em></div>
    <div><small>${ic('cash')} طلب تومانی</small><b>${fmt(sum('r'))}</b> <em>تومان</em></div>
    <div><small>${ic('cal')} طلای تاریخ‌دار</small><b>${wFmt(sum('g',dated))}</b> <em>گرم</em></div>
    <div><small>حساب بدهکار</small><b>${fmt(A.length)}</b></div></div>`;
  return {summary,list:followDates(all,dueFilter,'dueTab')+rows}
}
RPF.dues=function(){
  const {summary,list}=dueReportContent();
  return `<div id="dueTotals">${summary}</div>`+dueScopeButtons()+`<div class="dueassets">${Object.entries(dueAssets).map(([k,t])=>`<button data-act="dueAsset" data-k="${k}" aria-pressed="${dueAsset===k}">${ic(k==='g'?'coin':k==='r'?'cash':'list')}${t}</button>`).join('')}</div>`+followCalendar()+`<div id="dueBody">${list}</div>`
};
ACT.dueGroup=d=>{if(!Object.hasOwn(followLabels,d.k))return;followGroup=d.k;render()};
ACT.dueAsset=d=>{if(Object.hasOwn(dueAssets,d.k)){dueAsset=d.k;render()}};
ACT.dueTab=d=>{dueFilter=d.k;render()};
ACT.dueOpen=()=>{if(can('debt')&&rpOk('dues')){dueFilter=dueAsset='all';ACT.rpGo({k:'dues'})}};
// v130.6 خواسته صاحب اپ: نماد دست و شمش، تقویم تسویه و فهرست سررسیدهای فعال
function dateMark(gold){
  return `<svg class="dateMark" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${gold?
    '<path fill="currentColor" fill-opacity=".2" d="M8 12l2-7h9l3 7z"/><path d="M14 5l2 7M2 16h5v9H2zM7 17l4-2 6 1a2 2 0 0 1 0 4h-5m7-1 5-3c2-1 3 2 1 3l-8 6-10-2"/>':
    '<rect x="3" y="5" width="21" height="19" rx="4"/><path d="M8 3v5m11-5v5M3 11h21"/><path stroke-width="2.4" d="m9 17 3 3 6-6"/>'}</svg>`
}
function homeDeadlines(){
  const rows=[],today=todayISO();
  if(!can('debt'))return rows;
  const money=rpOk('dues'),gold=rpOk('pickup');
  for(const c of CU()){
    if(!followCustomer(c))continue;
    if(money&&c.collectBy?.day<=today){
      const a=dueInfo(c);
      if(a?.day)rows.push({...a,value:a.keys.map(k=>(k==='r'?fmt:k==='g'?wFmt:qFmt)(-a.parts[k])+' '+(k==='r'?'تومان':k==='g'?'گرم':XA[k]?.t||k)).join(' · ')})
    }
    if(gold&&c.goldPickup?.day<=today){
      const a=pickupInfo(c);
      if(a?.day)rows.push({...a,gold:true,value:wFmt(a.weight)+' گرم'})
    }
  }
  return rows.sort((a,b)=>a.day.localeCompare(b.day))
}
// v130.7 خواسته صاحب اپ: فهرست مستقل تحویل در خانه، با همان مانده‌ها و دسترسی گزارش
const pickupList=(group='customer')=>CU().filter(c=>followIn(c,group)).map(pickupInfo).filter(a=>a&&!a.dismissed).sort((a,b)=>(a.day||'9999').localeCompare(b.day||'9999'));
function dueHome(){
  const rows=homeDeadlines(),alerts=dueAlerts(rows);
  if(!rpOk('pickup'))return alerts;
  const gold=rows.filter(a=>a.gold),late=gold.filter(a=>a.kind==='late').length;
  return `<div class="homeDates">${alerts}<details class="deadline homePickup"><summary><i class="deadlineGold">${dateMark(true)}</i><b>تحویل آبشده</b><span>امروز ${fmt(gold.length-late)}</span>${late?'<em>معوق '+fmt(late)+'</em>':''}${ic('chev')}</summary><div></div></details></div>`
}
// محاسبه و ساخت فهرست کامل فقط هنگام باز شدن، برای سبک ماندن صفحه خانه
document.addEventListener('toggle',e=>{
  const box=e.target;
  if(!box.matches?.('.homePickup')||!box.open)return;
  if(!rpOk('pickup'))return box.remove();
  const all=pickupList();
  box.querySelector('div').innerHTML=`<button data-act="homePickupReport">${ic('list')} گزارش کامل تحویل · ${fmt(all.length)} حساب ${ic('back')}</button>`+
    (all.map(a=>`<button data-act="homePickupGo" data-id="${esc(a.c.id)}"><span>${esc(cuName(a.c))}<small>${followBadge(a.c)} ${wFmt(a.weight)} گرم${a.t?.no?' · سند '+esc(toFa(a.t.no)):''}</small></span><b class="${a.kind}">${a.kind==='today'?'امروز':a.day?(a.kind==='late'?'معوق · ':'')+esc(dates(a.day).fa):'بدون تاریخ'}</b>${ic('back')}</button>`).join('')||'<p>تحویل آبشده‌ای در انتظار نیست.</p>')
},true);
ACT.homePickupReport=()=>{if(!rpOk('pickup'))return;pickupView='all';RPT.q='';ACT.rpGo({k:'pickup'})};
ACT.homePickupGo=d=>{
  if(!rpOk('pickup'))return;
  const a=pickupInfo(CU().find(c=>String(c.id)===String(d.id)));
  if(!a)return render();
  if(a.t){invOpen(a.c.id,a.t.id);PARENT.inv='home'}
  // v136.2 خواسته صاحب اپ، برگشت از حساب مشتری به فهرست مشتریان است.
  else{ACT.cuOpen({id:a.c.id});if(cur==='cust')PARENT.cust='custs'}
};
function dueAlerts(rows){
  if(!rows.length)return can('debt')&&rpOk('dues')?`<div class="duecard"><button data-act="dueOpen">${dateMark(false)}<b>پیگیری طلب مشتریان</b>${ic('chev')}</button></div>`:'';
  const late=rows.filter(a=>a.kind==='late').length;
  return `<details class="deadline"><summary><i>${ic('bell')}</i><b>سررسیدها</b><span>امروز ${fmt(rows.length-late)}</span>${late?'<em>معوق '+fmt(late)+'</em>':''}${ic('chev')}</summary>
    <div>${can('debt')&&rpOk('dues')?`<button data-act="dueOpen">${dateMark(false)}<span>پیگیری طلب مشتریان</span>${ic('back')}</button>`:''}${rows.map(a=>`<button data-act="deadlineGo" data-id="${esc(a.c.id)}" data-kind="${a.gold?'gold':'due'}"><i class="${a.gold?'deadlineGold':''}">${dateMark(a.gold)}</i><span>${esc(cuName(a.c))}<small>${followBadge(a.c)} ${a.gold?'تحویل آبشده':'تسویه طلب'} · ${esc(a.value)}</small></span><b class="${a.kind}">${a.kind==='late'?esc(dates(a.day).fa):'امروز'}</b>${ic('back')}</button>`).join('')}</div></details>`
}
ACT.deadlineGo=d=>{
  const a=homeDeadlines().find(x=>String(x.c.id)===d.id&&!!x.gold===(d.kind==='gold'));
  if(!a)return render();
  if(a.gold){invOpen(a.c.id,a.t.id);PARENT.inv='home'}
  // v136.2 خواسته صاحب اپ، حساب بازشده از سررسیدها هم به مشتریان برگردد.
  else{ACT.cuOpen({id:a.c.id});if(cur==='cust')PARENT.cust='custs'}
};
function dueTick(){
  if(!ME||!TOKEN||!can('debt')||!rpOk('dues'))return;
  const day=todayISO(),key='m_collect_'+ME.id,seen=ls.get(key,{}),ids=CU().filter(c=>followCustomer(c)&&c.collectBy?.day<=day&&dueInfo(c)?.day).map(c=>String(c.id)+'/'+c.collectBy.day);
  const fresh=ids.filter(id=>seen.day!==day||!seen.ids?.includes(id));if(!fresh.length)return;
  const msg=fmt(ids.length)+' حساب با سررسید امروز یا معوق';
  if(document.hidden){
    if(!tlNtOk()||!navigator.serviceWorker?.controller)return;
    navigator.serviceWorker.ready.then(r=>r.showNotification(msg,{tag:'collect-'+day})).catch(()=>{})
  }else toast(msg,'','دیدن طلب‌ها',ACT.dueOpen);
  ls.set(key,{day,ids})
}
setTimeout(dueTick,4500);setInterval(dueTick,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(dueTick,1000)});

// 129.9 پیگیری واریزها و تحویل آبشده
let waitView='all',pickupView='all';
const waitLabels={all:'همه',receipt:'بدون رسید',verify:'با رسید',free:'تخصیص',sent:'واریز'};
const waitStatus={receipt:'منتظر رسید مشتری',verify:'رسید پیوست شده · منتظر تأیید',free:'در لیست · منتظر تخصیص',sent:'تخصیص‌شده · منتظر واریز'};
function followTabs(kinds,all,value,act){
  return '<div class="duetabs">'+kinds.map(([k,t])=>`<button data-act="${act}" data-k="${k}" aria-pressed="${value===k}">${t}<b>${fmt(k==='all'?all.length:all.filter(a=>a.kind===k).length)}</b></button>`).join('')+'</div>'
}
function followTotals(rows){
  return '<div class="rpsm duebox">'+rows.map(([icon,label,value,unit])=>`<div><small>${ic(icon)}${label}</small><b>${value}</b> <em>${unit||''}</em></div>`).join('')+'</div>'
}
function waitReportList(){
  const customers=new Map(CU().filter(c=>cuSeen(c)&&!RDX.has(c.grp)).map(c=>[String(c.id),c])),rows=[];
  const add=(id,amount,kind,ref='')=>{const c=customers.get(String(id));if(c&&amount>0)rows.push({c,amount,kind,ref})};
  for(const e of entries)if(!e.del)for(const z of e.settles||[]){
    if(z&&!z.del&&z.st==='wait'&&!z.byInv)add(z.cuId,+z.amount,stImgs(z).length?'verify':'receipt',z.date?dates(z.date).fa:'')
  }
  // فقط سمت دریافت را بشمار تا سند آینهٔ حواله دوباره جمع نشود.
  for(const [id,w] of cuWaitM())for(const {p,t,a} of w.L){
    if(a<=0)continue;
    const z=p.m==='dep'&&entries.find(e=>String(e.id)===String(p.entId))?.settles?.find(s=>String(s.id)===String(p.stlId));
    const source=t.lk&&customers.get(String(t.lk.cu))?.txs?.find(x=>!x.del&&String(x.id)===String(t.lk.tx));
    const original=source&&cwOriginal(source,t,id);
    add(id,a,xrPh(p).length||original&&xrPh(original).length||z&&stImgs(z).length?'verify':'receipt',t.no?'سند '+toFa(t.no):'')
  }
  wdMap();
  for(const [id,a] of wdFR)add(id,a,'free');
  for(const [id,a] of wdAL)add(id,a,'sent');
  return rows.sort((a,b)=>Object.keys(waitLabels).indexOf(a.kind)-Object.keys(waitLabels).indexOf(b.kind)||b.amount-a.amount)
}
RPF.waitin=()=>{
  const all=waitReportList(),A=all.filter(a=>waitView==='all'||a.kind===waitView),sum=k=>fmt(A.reduce((s,a)=>s+(a.kind===k?a.amount:0),0));
  const rows=A.map(({c,kind,amount,ref})=>rpRow({av:rpAv(c),t:esc(cuName(c)),s:`<span class="waitstate ${kind}">${waitStatus[kind]}</span> ${esc(ref)} · کد ${esc(toFa(c.cno||'—'))}`,v:`<em><b>${fmt(amount)}</b> <u>تومان</u></em>`,at:` data-act="rpCu" data-id="${esc(c.id)}"`})).join('');
  return followTotals([['cam','منتظر رسید',sum('receipt'),'تومان'],['check','منتظر تأیید',sum('verify'),'تومان'],['clock','منتظر تخصیص',sum('free'),'تومان'],['bank','منتظر واریز',sum('sent'),'تومان']])+rpBar(false)+followTabs(Object.entries(waitLabels),all,waitView,'waitFilter')+(rows?'<div class="rpls">'+rows+'</div>':rpEmpty('واریزی در این وضعیت ندارید'))
};
ACT.waitFilter=d=>{waitView=d.k;render()};
ACT.pickupFilter=d=>{pickupView=d.k;render()};
const pickupText=p=>dates(p.day).fa;
function pickupMatches(c,t){
  const p=c.goldPickup;
  if(!p||!t)return false;
  const seen=new Set();
  while(t&&!seen.has(t.id)){
    if(String(t.id)===String(p.tx))return true;
    seen.add(t.id);if(t.edOf==null)break;
    t=(c.txs||[]).find(z=>String(z.id)===String(t.edOf))
  }
  return false
}
// فقط سندهای دوره‌ای که هنوز ماندهٔ طلایی دارد. نوبت قدیمی پس از تسویه زنده نمی‌شود.
function pickupInfo(c){
  if(!c||c.del||c.sys||RDX.has(c.grp)||!cuSeen(c))return null;
  const weight=cuBal(c).G;if(weight<=0)return null;
  let mg=0,docs=[];
  for(const t of (c.txs||[]).filter(t=>!t.del).sort((a,b)=>String(a.at0||a.at||a.date).localeCompare(String(b.at0||b.at||b.date)))){
    mg+=Math.round((txD(t).g||0)*1000);
    if(mg<=0)docs=[];else if(t.type==='inv'&&!t.lk&&!t.bd&&!t.bl&&!t.pd)docs.push(t)
  }
  const scheduled=c.goldPickup&&docs.find(t=>pickupMatches(c,t)),p=scheduled?c.goldPickup:null,day=p?.day||'',today=todayISO();
  const kind=!day?'none':day<today?'late':day===today?'today':'next';
  // v134.8 خواسته صاحب اپ، کنار گذاشتن از فهرست فقط برای همین ماندهٔ تحویل است.
  const skip=c.goldPickup?.skip,last=docs[docs.length-1];
  const dismissed=!!(skip&&last&&String(skip.tx)===String(last.id)&&skip.weight===weight);
  return {c,weight,docs,t:scheduled||last,p,day,kind,dismissed}
}
// v130.2 خواسته صاحب اپ: نوبت در تسویه به پیش‌نویس همان مشتری متصل و همراه سند قطعی شود.
const pickupDesc=t=>t?.delivery?'تحویل آبشده · '+pickupText(t.delivery):'';
const pickupWeight=()=>svBalL().find(z=>z[0]==='g')?.[3]||0;
const pickupAllowed=c=>c&&!c.del&&!c.sys&&!RDX.has(c.grp)&&cuSeen(c)&&can('debt')&&can('cuEd');
const pickupFuture=day=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&day>=todayISO()&&isoAdd(day,0)===day;
function pickupError(c){
  const f=sv.pickPlan;if(!f)return '';
  if(!pickupAllowed(c)||f.cu!==c.id||f.prior!==JSON.stringify(c.goldPickup)||pickupWeight()!==f.weight)return 'حساب یا مانده تغییر کرده؛ نوبت تحویل را بازبینی یا حذف کنید';
  return pickupFuture(f.day)?'':'امروز یا تاریخ آینده را انتخاب کنید'
}
// v130.3 خواسته صاحب اپ: موعد طلب پولی و تحویل طلا از مانده نهایی، مستقل از تاریخ خود سند
const cashDesc=t=>t?.collectDay?'موعد دریافت طلب · '+dates(t.collectDay).fa:'';
const balanceDesc=t=>[cashDesc(t),pickupDesc(t)].filter(Boolean).join(' · ');
const cashRest=()=>svBalL()[0][3];
function cashError(c){
  const f=sv.cashPlan;if(!f)return '';
  if(!pickupAllowed(c)||c.id!==f.cu||f.prior!==JSON.stringify(c.collectBy)||cashRest()!==f.rest)return 'مانده یا حساب تغییر کرده؛ تاریخ دریافت طلب را بازبینی کنید';
  return f.day<todayISO()?'تاریخ دریافت طلب گذشته است':''
}
function balanceTile(gold,title,value,label,selected){
  return `<button type="button" class="baldate ${gold?'gold':'money'}" data-act="${gold?'ckDelivery':'ckCollect'}">
    <i>${dateMark(gold)}</i><span><b>${title}</b><small>${esc(value)}</small></span>
    <strong>${ic(selected?'edit':'cal')}${esc(label)}</strong></button>`
}
// v140.2 خواسته صاحب اپ، موعد پرداخت و تحویل فقط برای ماندهٔ انتخاب‌شده.
function checkoutDates(c,r,g,unit){
  let h='';
  if((!unit||unit==='r')&&(sv.cashPlan||r<0&&pickupAllowed(c))){
    const day=sv.cashPlan?.day,prev=!day&&dueInfo(c)?.day;
    h=balanceTile(false,'تسویه طلب',r<0?fmt(-r)+' تومان':'مانده تغییر کرد',day?dates(day).fa:prev?'حساب · '+dates(prev).fa:'تعیین تاریخ',!!day)
  }
  if(!unit||unit==='g')h+=checkoutPickup(c,g);
  return h?`<div class="baldates">${h}</div>`:''
}
ACT.ckCollect=()=>{
  const c=svCu(),rest=cashRest(),tg=ckTg(),unit=CK?.unit,draft=sv;
  if(!pickupAllowed(c)||rest>=0){delete sv.cashPlan;svKeep();ckRe();return toast('مانده یا دسترسی تغییر کرده؛ تاریخ پیش‌نویس برداشته شد',true)}
  const prior=JSON.stringify(c.collectBy),current=sv.cashPlan?.cu===c.id?sv.cashPlan.day:'',prev=dueInfo(c)?.day;
  const choose=day=>{
    if(sv!==draft||!pickupAllowed(svCu())||svCu().id!==c.id||JSON.stringify(svCu().collectBy)!==prior||cashRest()!==rest)return toast('حساب تغییر کرده؛ تاریخ را دوباره انتخاب کنید',true);
    if(day&&day<todayISO()){toast('امروز یا تاریخ آینده را انتخاب کنید',true);return show()}
    if(day)sv.cashPlan={day,rest,prior,cu:c.id};else delete sv.cashPlan;
    svKeep();ckOpen(tg,unit)
  };
  const show=()=>openCal(current||prev||todayISO(),choose,{title:'تاریخ دریافت طلب',sub:fmt(-rest)+' تومان'+(prev?' · موعد حساب '+dates(prev).fa:''),top:current?`<button class="cq" data-act="calPick" data-iso="">${ic('pickDateOff')} لغو تغییر تاریخ</button>`:''});
  show()
};
function checkoutPickup(c,w){
  if(!sv.pickPlan&&(!(w>0)||!pickupAllowed(c)))return '';
  const p=sv.pickPlan||pickupInfo(c)?.p;
  return balanceTile(true,'تحویل آبشده',w>0?wFmt(w)+' گرم':'مانده تغییر کرد',p?(sv.pickPlan?'':'حساب · ')+pickupText(p):'تعیین تاریخ',!!sv.pickPlan)
}
ACT.ckDelivery=()=>{
  const c=svCu(),weight=pickupWeight(),tg=ckTg();
  if(!pickupAllowed(c)||weight<=0){delete sv.pickPlan;svKeep();ckRe();return toast('نوبت پیش‌نویس برداشته شد؛ مانده یا دسترسی را بررسی کنید',true)}
  const a=pickupInfo(c),p=sv.pickPlan?.cu===c.id?sv.pickPlan:a?.p;
  pickupDraft={draft:sv,tg,unit:CK?.unit,cu:c.id,weight,prior:JSON.stringify(c.goldPickup),day:p?.day||todayISO(),previous:a?.p&&a.t.id!==sv.edit?.tx?a.t.no:null,has:!!sv.pickPlan,linked:a?.t?.id,stored:!!a?.p,dismissed:a?.dismissed};
  pickupForm()
};
ACT.pickupBack=()=>{const f=pickupDraft;pickupDraft=null;if(f?.draft===sv&&sv)ckOpen(f.tg,f.unit);else closeSheet()};
// v130.3 خواسته صاحب اپ: نماد اختصاصی پول و شمش در سند و انتخاب نوبت
function promiseRow(t,gold,value,p,edit,other){
  const tag=edit?'button':'div',action=gold?'pickupEdit':'invoiceDue',title=gold?'تحویل آبشده':'تسویه طلب';
  return `<${tag} class="promrow ${gold?'gold pickcard':'money'}"${edit?` data-act="${action}" data-tx="${esc(t.id)}"`:''}>
    <i>${dateMark(gold)}</i><span><b>${title}${value?' · '+value:''}</b>
    <small>${ic('cal')}${p?esc(dates(p.day).fa):gold?'تاریخ تحویل':'تاریخ دریافت'}${other?' · سند '+esc(toFa(other)):''}</small></span>
    ${edit?`<strong>${ic(p?'edit':'plus')}${p?'ویرایش':'تعیین'}</strong>`:''}</${tag}>`
}
function invoiceDueInfo(c,t){
  if(!pickupAllowed(c)||t.legacy||t.lk||t.bd||t.bl||t.pd)return null;
  const a=dueInfo(c);if(!a||!(a.parts.r<0))return null;
  const start=dueInfo(c,null,true)?.r;
  if(!start||String(t.at0||t.at||t.id)<start)return null;
  return {amount:-a.parts.r,day:a.day,prior:JSON.stringify(c.collectBy)}
}
function promiseRows(c,t){
  const a=invoiceDueInfo(c,t),day=t.collectDay||a?.day;
  const cash=a||day?promiseRow(t,false,a?fmt(a.amount)+' تومان':'',day?{day}:null,!!a):'';
  const gold=pickupCard(c,t);
  return cash||gold?`<div class="promrows">${cash}${gold}</div>`:''
}
function pickupCard(c,t){
  const history=t.delivery?promiseRow(t,true,'',t.delivery,false):'';
  if(!pickupAllowed(c))return history;
  const a=pickupInfo(c);if(!a||!a.docs.includes(t)||history&&a.t!==t)return history;
  return promiseRow(t,true,wFmt(a.weight)+' گرم',a.p,true,a.p&&a.t!==t?a.t.no:null)
}
let pickupDraft=null;
ACT.invoiceDue=d=>{
  const X=invGet();if(!X||String(X.t.id)!==String(d.tx))return;
  const a=invoiceDueInfo(X.c,X.t);if(!a)return;
  pickupDraft={money:true,cu:X.c.id,tx:X.t.id,amount:a.amount,prior:a.prior,day:X.t.collectDay||a.day||todayISO(),has:!!X.t.collectDay};
  pickupForm()
};
ACT.pickupEdit=d=>{
  const X=invGet();if(!X||String(X.t.id)!==String(d.tx)||!pickupAllowed(X.c))return;
  const a=pickupInfo(X.c);if(!a?.docs.includes(X.t)||X.t.delivery&&a.t!==X.t)return;
  pickupDraft={cu:X.c.id,tx:X.t.id,weight:a.weight,prior:JSON.stringify(X.c.goldPickup),day:a.day||todayISO(),previous:a.p&&a.t!==X.t?a.t.no:null,has:!!a.p,dismissed:a.dismissed};
  pickupForm()
};
// v134.8 خواسته صاحب اپ، ویرایش یا حذف مستقیم نوبت از فهرست و تسویه بدون حذف سند مالی
ACT.pickupListEdit=d=>{
  const c=CU().find(z=>String(z.id)===String(d.id)),a=pickupInfo(c);
  if(!rpOk('pickup')||!pickupAllowed(c)||!a?.t||String(d.tx)!==String(a.t.id))return toast('فهرست تغییر کرده، دوباره بررسی کنید',true);
  pickupDraft={list:true,cu:c.id,tx:a.t.id,weight:a.weight,prior:JSON.stringify(c.goldPickup),day:a.day||todayISO(),has:!!a.p};
  pickupForm()
};
// v134.9 خواسته صاحب اپ، تاریخ، عضویت در فهرست و خود پیش‌نویس سه کار جدا دارند.
Object.assign(IC,{
  pickDateOff:'<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7.5 3v4m9-4v4M3 10h18m-11 3.5 4 4m0-4-4 4"/>',
  pickListOff:'<path d="M8 5h12M8 11h7M8 17h3M3.5 5h.3m-.3 6h.3m-.3 6h.3"/><circle cx="18" cy="17" r="4.25"/><path d="M16.4 17h3.2"/>'
});
function pickupTools(f){
  const buttons=[];
  if(f.has||f.draft&&f.stored){
    const pending=f.draft&&f.has;
    buttons.push(EQT('pickupRemove','pickDateOff',pending?'حذف تاریخ موقت':'حذف تاریخ','r',
      pending?' aria-label="حذف تاریخ موقت پیش‌نویس"':' aria-label="حذف تاریخ از حساب"'))
  }
  if(!f.money&&(f.list||f.draft&&f.linked!=null&&!f.has||f.dismissed)){
    buttons.push(f.dismissed?EQT('pickupDismiss','undo','بازگردانی به فهرست','b',' aria-label="بازگردانی به فهرست تحویل"'):
      EQT('pickupDismiss','pickListOff','حذف از فهرست','r',' aria-label="حذف از فهرست تحویل"'))
  }
  if(f.draft&&sv===f.draft&&svRows()){
    // v138.0 خواسته صاحب اپ، حذف پیش‌نویس از پنجرهٔ موعد با آیکون خود تسویه
    buttons.push(docDiscardIcon(true))
  }
  return EQG(buttons,'pickOps')
}
function pickupForm(){
  const f=pickupDraft,g=!f.money,title=g?'تحویل آبشده':'تسویه طلب';
  sheet(`<div class="sh-h promhead ${g?'gold':'money'}"><i>${dateMark(g)}</i><div><b>${title}</b><small class="shsub">${g?wFmt(f.weight)+' گرم':fmt(f.amount)+' تومان'}</small></div><button class="x" aria-label="بستن" data-act="pickupBack">${ic('x')}</button></div>
  <div class="promform">
    <button data-act="pickupDay"><i>${ic('cal')}</i>تاریخ ${g?'تحویل':'دریافت'}<b>${esc(dates(f.day).fa)}</b>${ic('chev')}</button>
    ${g?`<div class="pickupHint">${dateMark(true)}<span><b>پیام روی فاکتور</b>${esc(pickupNote(invCfg("ab")))}</span></div>`:''}
    <small>${ic('info')}${f.previous?'نوبت سند '+esc(toFa(f.previous))+' به این فاکتور منتقل می‌شود.':'موعد در شرح سند و فاکتور درج می‌شود.'}</small>
    <button class="xgo" data-act="pickupSave">${ic('check')} ${f.draft?'اعمال':'ذخیره'}</button>
  </div>${pickupTools(f)}`)
}
ACT.pickupDay=()=>{const f=pickupDraft;openCal(f.day,day=>{f.day=day;pickupForm()},{title:f.money?'تاریخ دریافت طلب':'تاریخ تحویل آبشده'})};
function pickupCurrent(f){
  const c=CU().find(z=>z.id===f.cu),a=pickupInfo(c);
  if(!pickupAllowed(c)||!a?.t||f.prior!==JSON.stringify(c.goldPickup))return null;
  if(f.list&&(!rpOk('pickup')||a.t.id!==f.tx||a.weight!==f.weight))return null;
  if(f.draft&&(sv!==f.draft||svCu()!==c||a.t.id!==f.linked||pickupWeight()!==f.weight))return null;
  if(!f.list&&!f.draft&&(invGet()?.c!==c||invGet()?.t?.id!==f.tx||a.weight!==f.weight))return null;
  return a
}
function pickupClearStored(f,hide){
  const a=pickupCurrent(f);
  if(!a||!hide&&!f.dismissed&&!a.p)return toast('سند یا مانده تغییر کرده؛ دوباره بررسی کنید',true);
  const c=a.c,last=a.docs.at(-1);
  if(a.p)delete a.t.delivery;
  c.goldPickup=hide?{skip:{tx:last.id,weight:a.weight}}:null;
  if(f.draft?.pickPlan&&f.draft.pickPlan.prior===f.prior){
    f.draft.pickPlan.prior=JSON.stringify(c.goldPickup);svKeep()
  }
  const label=hide?'حذف از فهرست تحویل':f.dismissed?'بازگرداندن به فهرست تحویل':'حذف نوبت تحویل';
  saveCu();logA('cust',label,cuName(c),{cu:c.id,tx:a.t.id});
  pickupDraft=null;
  if(f.draft)ckOpen(f.tg,f.unit);else{closeSheet();render()}
  toast(label+' انجام شد')
}
ACT.pickupDismiss=()=>{
  const f=pickupDraft;
  if(!f||f.money||!pickupCurrent(f))return toast('مانده تغییر کرده؛ نوبت را دوباره باز کنید',true);
  if(f.dismissed)return pickupClearStored(f,false);
  sheet(`<div class="sh-h"><b>نوبت و ردیف از فهرست تحویل برداشته شود؟</b></div>
    <p>اصل فاکتور و ماندهٔ طلا حفظ می‌شوند.</p>
    <div class="row pickBtns"><button class="btn sec" data-act="pickupCancel">${ic('x')}انصراف</button>
    <button class="btn red" data-act="pickupDismissOk">${ic('pickListOff')}حذف از فهرست</button></div>`)
};
ACT.pickupCancel=()=>{if(pickupDraft)pickupForm()};
ACT.pickupDismissOk=()=>{
  const f=pickupDraft;
  if(f&&!f.money&&!f.dismissed&&$('sheet').querySelector('[data-act="pickupDismissOk"]'))pickupClearStored(f,true)
};
function pickupSet(remove){
  const f=pickupDraft;
  if(f?.money){
    const X=invGet(),a=X&&invoiceDueInfo(X.c,X.t);
    if(!a||f.cu!==X.c.id||f.tx!==X.t.id||f.prior!==a.prior||f.amount!==a.amount)return toast('سند یا مانده تغییر کرده؛ دوباره بررسی کنید',true);
    if(!remove&&f.day<todayISO())return toast('امروز یا تاریخ آینده را انتخاب کنید',true);
    if(remove){delete X.t.collectDay;if(X.c.collectBy?.tx===X.t.id)X.c.collectBy=null}
    else{
      X.t.collectDay=f.day;
      X.c.collectBy={day:f.day,orig:{r:dueInfo(X.c,null,true).r},tx:X.t.id}
    }
    saveCu();logA('cust',remove?'حذف تاریخ دریافت':'ثبت تاریخ دریافت',cuName(X.c)+(remove?'':' · '+dates(f.day).fa),{cu:f.cu,tx:f.tx});
    pickupDraft=null;closeSheet();render();dueTick();toast(remove?'موعد حذف شد':'موعد ثبت شد');return
  }
  if(f?.draft){
    if(remove&&f.has&&sv===f.draft){delete sv.pickPlan;svKeep();ACT.pickupBack();return}
    if(remove&&!f.has&&f.stored)return pickupClearStored(f,false);
    const c=sv&&svCu();
    if(f.draft!==sv||!pickupAllowed(c)||f.cu!==c.id||f.weight!==pickupWeight()||f.prior!==JSON.stringify(c.goldPickup))return toast('حساب تغییر کرده؛ نوبت را دوباره باز کنید',true);
    if(remove)delete sv.pickPlan;
    else{
      if(!pickupFuture(f.day))return toast('امروز یا تاریخ آینده را انتخاب کنید',true);
      sv.pickPlan={cu:f.cu,prior:f.prior,weight:f.weight,day:f.day}
    }
    svKeep();ACT.pickupBack();return
  }
  const list=f?.list&&pickupCurrent(f);
  const X=f?.list?list:invGet(),a=X&&pickupInfo(X.c);
  if(!a||!f||!can('debt')||!can('cuEd')||X.c.id!==f.cu||X.t.id!==f.tx||!a.docs.includes(X.t)||a.weight!==f.weight||JSON.stringify(X.c.goldPickup)!==f.prior)return toast('سند یا مانده تغییر کرده است. نوبت را دوباره باز کنید',true);
  if(!remove&&!pickupFuture(f.day))return toast('امروز یا تاریخ آینده را انتخاب کنید',true);
  if(remove)delete a.t.delivery;
  else{if(a.p&&a.t!==X.t)delete a.t.delivery;X.t.delivery={day:f.day}}
  X.c.goldPickup=remove?null:{day:f.day,tx:f.tx};
  saveCu();logA('cust',remove?'حذف نوبت تحویل آبشده':'ثبت نوبت تحویل آبشده',cuName(X.c)+(remove?'':' · '+pickupText(X.c.goldPickup)),{cu:f.cu,tx:f.tx});
  pickupDraft=null;closeSheet();render();toast(remove?'نوبت حذف شد':'نوبت تحویل ثبت شد')
}
ACT.pickupSave=()=>pickupSet(false);
ACT.pickupRemove=()=>pickupSet(true);
RPF.pickup=()=>{
  const all=followRows('pickup'),A=all.filter(a=>followMatch(a,pickupView));
  const rows=followByDay(A,({c,t,weight,kind,p})=>'<div class="pickLine">'+rpRow({av:rpAv(c),t:esc(cuName(c)),s:`${followBadge(c)} <span class="duewhen">${ic('cal')}${p?esc(pickupText(p)):'بدون نوبت'}</span> ${t?'سند '+esc(toFa(t.no)):'حساب مشتری'}`,cls:'due-'+kind,v:rpVal(weight,'گرم',wFmt),at:t?` data-act="pickupOpen" data-id="${esc(c.id)}"`:` data-act="rpCu" data-id="${esc(c.id)}"`})+(t&&pickupAllowed(c)?`<button class="pickManage" data-act="pickupListEdit" data-id="${esc(c.id)}" data-tx="${esc(t.id)}" aria-label="مدیریت تحویل ${esc(cuName(c))}">${ic('cal')}<small>${p?'ویرایش':'تاریخ'}</small></button>`:'')+'</div>','تحویلی در این گروه ندارید');
  return followTotals([['coin','ماندهٔ طلا',wFmt(A.reduce((s,a)=>s+a.weight,0)),'گرم'],['cal','دارای نوبت',fmt(A.filter(a=>a.p).length),'حساب']])+followScope()+followControls(all,pickupView,'pickupFilter')+rows
};
ACT.pickupOpen=d=>{if(!rpOk('pickup'))return;const a=pickupInfo(CU().find(c=>String(c.id)===String(d.id)));if(a?.t){invOpen(a.c.id,a.t.id);PARENT.inv='rpt'}};

// v140.2 خواسته صاحب اپ، هر علت جداگانه و فقط با اعضای قابل مشاهدهٔ همان گروه تکراری.
function cuDupGroups(){
  const grouped=[],accounts=CU().filter(cuSeen);
  for(const k of Object.keys(cuIdFields)){
    const map=new Map();
    for(const c of accounts){
      const value=cuStoredId(c,k);
      if(!value)continue;
      if(!map.has(value))map.set(value,[]);
      map.get(value).push(c)
    }
    if(k==='cno')for(const c of accounts){
      const before=cuIdKey(k,c.prevDupNo);
      if(before&&map.has(before)&&cuStoredId(c,k)!==before)map.get(before).push(c)
    }
    for(const [value,owners] of map)if(owners.length>1){
      grouped.push({k,value,owners,search:cuDupSearch([value,cuIdFields[k],...owners.flatMap(c=>[c.name,c.cno,c.grp,c.nid,c.phone,cuJarCode(c)])].join(' '))})
    }
  }
  return grouped.sort((a,b)=>b.owners.length-a.owners.length)
}
const cuDupSearch=s=>nzName(toEn(s||'')).replace(/[\s\-‌‎‏()]+/g,'');
function cuDupResults(groups,kind,q){
  const query=cuDupSearch(q);
  const items=groups.filter(g=>(kind==='all'||kind===g.k)&&(!query||g.search.includes(query)));
  if(!items.length)return rpEmpty(groups.length?'موردی با این فیلتر پیدا نشد':'شناسهٔ تکراری در حساب‌های قابل مشاهده پیدا نشد');
  return items.map(({k,value,owners})=>`<section class="cuDupGroup">
    <div class="rpgh2" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:var(--red)">
      ${ic('alert')}<b>${cuIdFields[k]} تکراری</b> <bdi dir="ltr">${esc(toFa(k==='phone'?cuMobileText(value):value))}</bdi>
      <small style="margin-inline-start:auto">${fmt(owners.length)} حساب</small>
    </div><div class="rpls">${owners.map(c=>rpRow({
      av:rpAv(c),t:esc(cuName(c)),s:[k==='cno'&&cuStoredId(c,k)!==value?'اصلاح خودکار به '+esc(toFa(c.cno)):c.cno?'شماره '+esc(toFa(c.cno)):'',c.grp?cuGroupTag(c):'بدون گروه'].filter(Boolean).join(' · '),
      at:` data-act="cuDupOpen" data-id="${esc(String(c.id))}"`,v:ic('chev')
    })).join('')}</div></section>`).join('')
}
function cuDupRefresh(){
  const el=$('cuDupResults');
  if(!el||cur!=='rpt'||RPT.k!=='cuDup')return;
  if(!rpOk('cuDup')){el.innerHTML='';return}
  el.innerHTML=cuDupResults(cuDupGroups(),RPT.dupKind||'all',RPT.q)
}
ACT.cuDupKind=d=>{
  if(!rpOk('cuDup')||cur!=='rpt'||RPT.k!=='cuDup')return;
  RPT.dupKind=d.k;RPT.q=$('rpQ')?.value||'';
  document.querySelectorAll('[data-act=cuDupKind]').forEach(b=>{b.classList.toggle('on',b.dataset.k===d.k);b.setAttribute('aria-pressed',String(b.dataset.k===d.k))});
  cuDupRefresh()
};
ACT.cuDupOpen=d=>{
  if(!rpOk('cuDup')||cur!=='rpt'||RPT.k!=='cuDup')return;
  const c=CU().find(c=>String(c.id)===String(d.id)&&cuSeen(c));
  if(!c)return;
  RPT.q=$('rpQ')?.value||'';
  ACT.rpCu({id:c.id})
};
RPF.cuDup=function(){
  if(!rpOk('cuDup'))return rpEmpty('دسترسی ندارید');
  const groups=cuDupGroups(),n=new Set(groups.flatMap(g=>g.owners.map(c=>String(c.id)))).size;
  const kind=RPT.dupKind||'all';
  const kinds={all:'همه',nid:'کد ملی',phone:'تلفن',cno:'شماره مشتری',qlkCode:'کد قلک'};
  return rpSum([['شناسهٔ تکراری',fmt(groups.length)],['حساب درگیر',fmt(n)]])+rpBar(false)+
    `<div class="seg rpseg2" style="display:flex;flex-wrap:wrap;height:auto;gap:4px">${Object.entries(kinds).map(([k,label])=>`<button type="button" style="flex:1 0 auto;min-height:38px;padding-inline:8px" class="${kind===k?'on':''}" data-act="cuDupKind" data-k="${k}" aria-pressed="${kind===k}">${label}</button>`).join('')}</div>
    <div id="cuDupResults">${cuDupResults(groups,kind,RPT.q)}</div>`
};
