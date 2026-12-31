/* ===== سند (فاکتور فروش، خرید، دریافت و پرداخت)، کارتخوان‌ها، انتقال مانده بین مشتری‌ها (الگو: نرم‌افزار کیمیا) =====
   همه داده‌ها داخل همان مجموعه custs ذخیره و همگام می‌شوند:
   - سند = تراکنش type:'inv' در حساب مشتری: items (کالای فروشی با اجرت و سود)، xr (طلا/سکه/ارز: فروش، خرید، دریافت، تحویل؛ pul = پولی)،
     pays (دریافت و پرداخت پول)، total (خالص ریالی کالاها)، ge (اثر طلایی، گرم ۱۸)، xe (اثر سکه و ارز)، gc = تبدیل مانده به طلایی
   - انتقال مانده / تبدیل طلایی‌ریالی = تراکنش type:'xf' / 'cv' با r و g علامت‌دار (مثبت = بدهی ما)
   - کارتخوان = رکورد {sys:'ch', kind:'pos'}؛ مانده = کارت‌های کشیده‌شده − واریز به حساب بانکی (sources)
   - حواله به حساب ما = pays با srcId (حساب‌های بخش بانک) — حساب‌های قدیمی {sys:'ch',kind:'bank'} هم کار می‌کنند
   - گروه‌ها و فهرست کالاها = رکورد {sys:'cfg'} */
Object.assign(IC,{gal:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',tag:'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',inv:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',card:'<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>',swap:'<path d="M7 7h12l-3-3M17 17H5l3 3"/>',coin:'<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',cash:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.01M18 15v.01"/>',print:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',ring:'<circle cx="12" cy="14" r="6"/><path d="M9 4h6l-1.5 3.6h-3z"/>',bar:'<path d="M4 17l3-9h10l3 9z"/><path d="M8 13h8"/>',usd:'<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6.5v11"/>'});
let cuRet='';
const ns=()=>new Date().toISOString();
/* ---------- تنظیمات مشترک: گروه‌ها و کالاها ---------- */
function cfgRec(make){let r=custs.find(c=>c.sys==='cfg'&&!c.del);if(!r&&make){r={id:nid++,sys:'cfg',name:'',groups:[],goods:[],txs:[],createdAt:ns()};custs.push(r)}return r}
const GOODS0=['انگشتر','النگو','دستبند','گردنبند','زنجیر','گوشواره','سرویس','نیم‌ست','پلاک','آویز','سکه','شمش','آبشده'];
/* v61.60: کالای پیش‌فرض حذف‌شده در r.ghide پنهان می‌ماند */
const goodsList=()=>{const r=cfgRec(),H=(r&&r.ghide)||[];return [...new Set([...((r&&r.goods)||[]),...GOODS0])].filter(k=>!H.includes(k))};
/* v80.1 (خواسته صاحب اپ، مثل کیمیا): نوع‌های ثابت حساب — همیشه هستند و اول می‌آیند؛ گروه‌های قدیمی حساب‌ها بعد از آن‌ها می‌مانند */
// v133.1 خواسته صاحب اپ، قلک از انواع ثابت حساب است و به سندهای قدیمی دست نمی‌زند
IC.qlk='<circle cx="12" cy="5" r="3"/><path d="M4 10h16M6 10l-2.4 5.2A4.5 4.5 0 0 0 7.7 21.5h8.6a4.5 4.5 0 0 0 4.1-6.3L18 10M9 14h6"/>';
// v133.3 خواسته صاحب اپ، جای ثابت قلک بلافاصله بعد از همکار
const CUTY=[['مشتری','user'],['همکار','users'],['قلک','qlk'],['بانک','bank'],['هزینه','tag'],['سرمایه','coin'],['ذوب','ring'],['حساب داخلی','swap']];
// v133.1 خواسته صاحب اپ، گروه بسته در فیلتر فقط با حساب قابل مشاهده
const groupsList=a=>{const r=cfgRec(),H=a?null:gacMe();return [...new Set([...CUTY.map(x=>x[0]),...((r&&r.groups)||[]),...CU().map(c=>c.grp).filter(Boolean)])].filter(g=>!H||!H.has(g)||CU().some(c=>gacK(c)===g&&cuSeen(c)))};
function addGroup(g){g=clean(g||'');if(!g)return;const r=cfgRec(1);r.groups=r.groups||[];if(!r.groups.includes(g)){r.groups.push(g);saveCu()}}
function addGoods(k){k=clean(k||'');if(!k)return;const r0=cfgRec();if(r0&&(r0.ghide||[]).includes(k)){r0.ghide=r0.ghide.filter(x=>x!==k);saveCu()}if(GOODS0.includes(k))return;const r=cfgRec(1);r.goods=r.goods||[];if(!r.goods.includes(k)){r.goods.unshift(k);saveCu()}}
/* ---------- کارتخوان‌ها (و حساب‌های بانکی قدیمی خودمان) ---------- */
const CH=k=>custs.filter(c=>c.sys==='ch'&&!c.del&&(!k||c.kind===k));
const CHK={pos:'کارتخوان',bank:'حساب بانکی'};
function chMoves(ch){const L=[];for(const c of custs){if(c.del||c.sys)continue;for(const t of c.txs||[]){if(t.del||t.type!=='inv')continue;(t.pays||[]).forEach(p=>{if(String(p.chId)===String(ch.id))L.push({d:t.date,at:t.at,a:+p.amount||0,t:'سند '+toFa(t.no)+' · '+cuName(c),sub:(p.m==='pos'?'کارتخوان':+p.amount<0?'پرداخت حواله':'دریافت حواله')+(p.tn?' · پیگیری '+p.tn:''),cu:c.id,tx:t.id})})}}
  for(const t of ch.txs||[]){if(t.del)continue;const so=t.srcId!=null&&sources.find(s=>String(s.id)===String(t.srcId)),o=!so&&custs.find(z=>String(z.id)===String(t.peer));
    L.push({d:t.date,at:t.at,a:t.type==='tin'?+t.amount:-t.amount,t:so?'واریز به حساب «'+so.name+'»':t.type==='tin'?'حواله از «'+((o&&o.name)||'حساب')+'»':'حواله به «'+((o&&o.name)||'حساب')+'»',sub:[t.tn?'پیگیری '+t.tn:'',t.note].filter(Boolean).join(' · '),own:t.id})}
  return L.sort((a,b)=>String(b.d+b.at).localeCompare(String(a.d+a.at)))}
const chBal=ch=>chMoves(ch).reduce((s,m)=>s+m.a,0);
function chNew(name,kind){name=clean(name||'');if(!name)return null;const r={id:nid++,sys:'ch',kind,name,txs:[],createdAt:ns(),by:who()};custs.push(r);saveCu();logA('cust','تعریف '+CHK[kind],name);return r}
/* حواله‌های سندها به حساب‌های بخش بانک (از آخرین تطبیق موجودی آن حساب) */
function srcMoves(s){const L=[];for(const c of custs){if(c.del||c.sys)continue;for(const t of c.txs||[]){if(t.del||t.type!=='inv'||(s.balAt&&String(t.at||'')<s.balAt))continue;(t.pays||[]).forEach(p=>{const ca=s.cash&&p.m==='cash'&&p.srcId==null;if(ca||p.srcId!=null&&p.bdl==null&&String(p.srcId)===String(s.id))L.push({at:t.at,date:t.date,a:+p.amount||0,pos:p.m==='pos',t:(p.m==='pos'?'کارتخوان · ':ca?(+p.amount<0?'نقد به ':'نقد از '):(+p.amount<0?'حواله به ':'حواله از '))+cuName(c),sub:'سند '+toFa(t.no)+(p.tn?' · پیگیری '+p.tn:'')})})}}return L.concat(pyMoves(s))}
const srcInvSum=s=>srcMoves(s).reduce((a,m)=>a+m.a,0);
function srcQuick(name){name=clean(name||'');if(!name)return null;const ex=sources.find(s=>s.name===name);if(ex)return ex;if(!can('src')){toast('تعریف حساب بانکی برای حساب شما فعال نیست',true);return null}
  const s={id:nid++,name,bank:'',limit:0,count:0,iban:'',card:''};if(ownSet())s.own=1;sources.push(s);saveS();logA('src','حساب بانکی جدید',name);return s}
/* ---------- ردیف‌های مرتبط (برای حذف/بازگردانی هم‌زمان) ---------- */
function txLinked(c,t){const R=[],find=(cu,tx)=>{const C=custs.find(z=>String(z.id)===String(cu)),T=C&&(C.txs||[]).find(z=>String(z.id)===String(tx));if(T)R.push({c:C,t:T})};
  if(t.type==='inv')(t.pays||[]).forEach(p=>{if((p.m==='cust'||p.bk)&&p.xfId)find(p.cuId,p.xfId)});
  /* v127.1 حواله طلا: سند طرف مقابل */if(t.type==='inv')(t.xr||[]).forEach(x=>{if(x&&x.hv&&!x.hm&&x.xfId)find(x.cuId,x.xfId)});
  if((t.type==='xf'||t.type==='cv')&&t.peer)find(t.peer.cu,t.peer.tx);
  if(t.type==='xf'&&t.inv)find(t.inv.cu,t.inv.tx);
  if(t.type==='inv'&&t.lk)find(t.lk.cu,t.lk.tx);
  return R.filter(x=>x.t!==t)}
/* v81.0 (خواسته صاحب اپ، مثل کیمیا): «شماره سند مشتری» — هر حساب سندهای خودش را ۱، ۲، ۳… می‌شمارد، کنار شماره کل سند (t.no).
   سند تازه t.cn = بزرگ‌ترین شماره همان حساب + ۱ (svCommit)؛ ویرایش همان شماره نسخه قبلی را می‌گیرد (زنجیره edOf)؛ سندهای قبلی که t.cn ندارند
   به ترتیب زمان ثبت (at0/at) شماره می‌گیرند — بدون تغییر داده، روی همه گوشی‌ها یکسان. سند حذف‌شده شماره‌اش را نگه می‌دارد (عوض شدن شماره‌های بعدی ممنوع) */
const CNC=new Map();
function cnNums(c){const k=(c.txs||[]).length+'|'+(c.lastAt||'')+'|'+(c.updatedAt||''),o=CNC.get(c);if(o&&o.k===k)return o.M;
  const T=(c.txs||[]).filter(t=>t.type==='inv'),byId=new Map(T.map(t=>[String(t.id),t])),root=t=>{let x=t,i=0;while(x.edOf!=null&&byId.has(String(x.edOf))&&i++<60)x=byId.get(String(x.edOf));return x};
  const R=[...new Set(T.map(root))],rn=new Map();R.filter(t=>t.cn==null).sort((a,b)=>String(a.at0||a.at||'').localeCompare(String(b.at0||b.at||''))||String(a.id).localeCompare(String(b.id))).forEach((t,i)=>rn.set(t,i+1));R.forEach(t=>{if(t.cn!=null)rn.set(t,+t.cn)});
  const M=new Map();T.forEach(t=>M.set(String(t.id),t.cn!=null?+t.cn:rn.get(root(t))));CNC.set(c,{k,M});return M}
const cnOf=(c,t)=>c&&t?cnNums(c).get(String(t.id))||null:null;
const cnNext=c=>{let m=0;for(const v of cnNums(c).values())if(v>m)m=v;return m+1};
const cnOfT=t=>{for(const c of custs){if(c.sys)continue;if((c.txs||[]).includes(t))return cnOf(c,t)}return null};
const cnTag=n=>n?`<span class="cntg">سند ${toFa(n)} مشتری</span>`:'';
const invTitle=t=>t.legacy?(t.dk==='out'?'سند پرداخت وجه':'سند دریافت وجه'):(t.dk==='buy'?'سند خرید ':t.dk==='in'&&t.auto==='stl'?'سند دریافت ':(t.items||[]).length?'فاکتور فروش ':'سند ')+toFa(t.no);
/* v95.7 (خواسته صاحب اپ: «سندها حتی وقتی تسویه می‌شوند هم مانده خودشان را نشان می‌دهند و باعث اشتباه می‌شود»): ردیف‌های باز حساب.
   هر نوع مانده (تومان، طلا، هر سکه/ارز) جدا و به ترتیب گردش حساب (تاریخ سند، بعد زمان ثبت): هر اثرِ تازه اول قدیمی‌ترین اثرِ بازِ طرف مقابل را می‌بندد.
   خروجی برای هر سند و هر نوع: {v: اثر خود سند، rem: آنچه هنوز باز مانده}. جمع rem ردیف‌های باز = مانده همان حساب. فقط نمایش است؛ داده‌ای عوض نمی‌شود.
   برای حساب‌های نوع «بانک» به کار نمی‌رود (آنجا هر ردیف گردش بانک است، نه بدهی باز) */
const OPE=k=>k==='r'?1:.0005;
function cuOpenMap(c){const st=c.id+'|'+(c.txs||[]).length+'|'+(c.updatedAt||'');if(window.__opc&&window.__opc.st===st)return window.__opc.m;
  const K=x=>String(x.date||'')+'|'+String(x.at0||x.at||''),WT=new Set(cuWait(c).L.map(o=>o.t))/* v104.1: سند در انتظار تأیید تا تأیید سندی را صاف نمی‌کند */,L=(c.txs||[]).filter(x=>x&&!x.del&&!WT.has(x)).sort((a,b)=>K(a)<K(b)?-1:K(a)>K(b)?1:0),m=new Map(),Q={};
  for(const t of L){const d=txD(t),E={r:d.r,g:d.g,...(d.x||{})},o={};
    for(const k in E){const v=+E[k]||0,e=OPE(k);if(Math.abs(v)<e)continue;const s=v>0?1:-1,q=Q[k]=Q[k]||[];let a=Math.abs(v);
      while(a>=e&&q.length&&q[0].s!==s){const h=q[0].o[k],u=Math.min(a,h.rem);h.rem-=u;a-=u;if(h.rem<e){h.rem=0;q.shift()}}
      o[k]={v,rem:a<e?0:a};if(o[k].rem)q.push({s,o})}
    m.set(String(t.id),o)}
  window.__opc={st,m};return m}
const opNoteH=c=>{if(!c||c.grp==='بانک')return '';let n=0;cuOpenMap(c).forEach(o=>{const K=Object.keys(o);if(K.length&&K.every(k=>!o[k].rem))n++});return n?`<div class="opnote">${ic('check')}<span>${toFa(n)} سند با سندهای بعدی صاف شده و «تسویه شد» خورده است؛ جمع ردیف‌های رنگی همان مانده حساب است.</span></div>`:''};
/* v103.0 (خواسته صاحب اپ: «کسی که سند را زده در سند مشتری نشان بدهد»): ثبت‌کننده اول سند و آخرین ویرایش‌کننده؛
   سندهای قدیمی که by0 ندارند از زنجیره ویرایش (edOf، نسخه‌های حذف‌شده می‌مانند) پیدا می‌شوند */
function txBy(c,t){if(!t)return {a:'',e:''};let r=t,n=0;if(!t.by0&&t.edOf!=null&&c){const T=c.txs||[];while(r.edOf!=null&&n++<40){const p=T.find(z=>String(z.id)===String(r.edOf));if(!p)break;r=p}}
  const a=t.by0||r.by||t.by||'',e=t.by&&t.by!==a?t.by:'';return {a,e}}
/* v103.9 (خواسته صاحب اپ: «ساعت ثبت سند هم حتماً در سند باشد»): زمان ثبت اول (at0، بعد از ویرایش هم می‌ماند) و زمان آخرین ویرایش */
/* v119.0 (صاحب اپ: «حواله‌ای که یک روز بعد می‌خورد حتماً تاریخ و ساعت قید شود؛ کارتخوان، حواله، مشتری به مشتری»):
   هر ردیف دریافت/پرداخت لحظه‌ای که ثبت می‌شود زمان (pat) و ثبت‌کننده (pby) خودش را می‌گیرد؛ در ویرایش سند همان می‌ماند.
   ردیف‌های قدیمی که زمان نداشتند (_ld هنگام باز شدن سند) بی‌زمان می‌مانند تا زمان غلط (لحظه ویرایش) نگیرند. */
// v133.8 خواسته صاحب اپ، مشخصات اولیهٔ ردیف‌های تازه با هر بار باز شدن سند عوض نمی‌شود.
const pyStamp=o=>{if(o&&!o.pat&&!o.pby&&!o._ld&&o.m!=='wd'){o.pat=new Date().toISOString();o.pby=who()}return o};
const pyAtD=p=>{const D=dates(isoOfTs(p.pat));return toFa(D.jd)+' '+JM[D.jm-1]+' '+toFa(D.jy)};
const txAt=t=>{const a=t&&(t.at0||t.at)||'',e=t&&t.at0&&t.at&&t.at!==t.at0?t.at:'';return {a,e}};
const txHm=ts=>{const d=new Date(ts);return isNaN(d)?'':hm(d)};
const txDay=ts=>{const d=new Date(ts);return isNaN(d)?'':d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const txByH=(c,t)=>{const B=txBy(c,t),A=txAt(t),h=A.a?txHm(A.a):'';return B.a||h?`<i class="txby${B.e?' ed':''}">${ic('user')}<span>${esc(B.a||'')}${B.a&&h?' · ':''}${h?`<b class="ltr">${h}</b>`:''}</span></i>`:''};/* ویرایش‌کننده در صفحه خود سند (ivMeta) *//* v103.1 (خواسته صاحب اپ): نام ثبت‌کننده کم‌رنگ و ریز، زیر خلاصه سند؛ خودِ خلاصه (نوع کالا و مضمون) رنگی */
/* v124.7 (صاحب اپ: «عکس‌ها را در هر قسمت بتوانم ببینم»): سندی که عکس دارد (کالای خرید/فروش، رسید پرداخت) در صورت‌حساب به‌جای نماد،
   عکس کوچک خودش را نشان می‌دهد با تعداد؛ لمس عکس = همه عکس‌های همان سند بزرگ (بدون باز کردن سند)، لمس بقیه ردیف = خود سند */
const txPhK=t=>{const K=[];for(const it of t.items||[])K.push(...xrPh(it));for(const x of t.xr||[])K.push(...xrPh(x));for(const p of t.pays||[])if(p)K.push(...pyPhs(p));return [...new Set(K.filter(Boolean))]};
const txIcoH=(t,ico,n)=>{const K=t.type==='inv'&&typeof gimImg==='function'?txPhK(t):[];return K.length?`<span class="bri t-${t.type} txph gdph" data-gi="${ico}" data-gks="${esc(K.join(','))}" data-gn="${esc(String(n||'').replace(/<[^>]*>/g,''))}">${gimImg(K[0])}${K.length>1?`<em>${toFa(K.length)}</em>`:''}</span>`:`<span class="bri t-${t.type}">${ic(ico)}</span>`};
function txRow2(c,t){
  const wp=t.type==='inv'&&!t.lk&&t.no!=null?wdPend(c,t.no):0;
  const d=txD(t),OP=!wp&&c&&c.grp!=='بانک'&&!cuWait(c).L.some(o=>o.t===t)/* v104.1: سند در انتظار تأیید «تسویه شد» نمی‌خورد */?cuOpenMap(c).get(String(t.id)):null;let opN=0,opC=0;
  const v=(x,k)=>{const o=OP&&OP[k];opN++;
    if(o&&!o.rem){opC++;return `<b class="z opz"><span>${balV(k,x)} <i>${balU(k)}</i></span><small class="opok">${ic('check')}تسویه شد</small></b>`}
    if(o&&Math.abs(Math.abs(x)-o.rem)>=OPE(k)){const r=x>0?o.rem:-o.rem;return `<b class="${x>0?'b':'r'}"><span>${balV(k,r)} <i>${balU(k)}</i></span><small>${ourLab(x)} · باز از ${balV(k,x)}</small></b>`}
    return `<b class="${x>0?'b':'r'}"><span>${balV(k,x)} <i>${balU(k)}</i></span><small>${ourLab(x)}</small></b>`};
  let T,sub,ico,T0='',NO='';if(t.type==='inv'){const paid=(t.pays||[]).reduce((s,p)=>s+pAmt(p),0);T=invTitle(t)+(cnOf(c,t)?' · سند '+toFa(cnOf(c,t))+' مشتری':'');ico='inv';const dnP=!(t.posm||t.fix||t.pd||t.bl||t.lk||t.mig);if(dnP){const R=dnRow(c,t);T0=R.T;NO=R.NO}/* v121.7 */sub=[(t.items||[]).map(i=>i.k+dsP(i)).join('، '),...(t.xr||[]).map(x=>xrLab(x)+dsP(x)),(t.items||[]).length?wFmt((t.items||[]).reduce((s,i)=>s+(+i.w||0),0))+' گرم':'',paid?(paid>0?'دریافت ':'پرداخت ')+fmt(Math.abs(paid)):''].filter(Boolean).join(' · ');
    /* v83.7: سند طرف مقابل، لیست واریز و سندهای منتقل‌شده بانک: عنوان = خود ردیف، زیرش شماره سند (v83.9 رفع باگ: داخل همان شاخه inv، نه بعد از آن) */
    if(t.posm){const w=((t.pays||[])[0]||{}).why;sub=T;T='کارتخوان'+(w?' · '+w:'');ico='card'}else if(t.fix){const p0=(t.pays||[]).find(p=>p.k==='adj');sub=T;T='اصلاح حساب'+(p0?' · '+(pAmt(p0)<0?'کسر':'اضافه'):'');ico='tag'}/* v86.2 سند اصلاح موجودی *//* v85.9 سند کارتخوان دستی از صفحه بانک */
    if(t.pd){sub=T;T='کارتخوان روز · '+toFa((t.pays||[]).length)+' کارتخوان';ico='card'}else if(t.bl){const p0=(t.pays||[])[0]||{};sub=T;T='لیست واریز «'+(p0.src||'')+'» · '+toFa(p0.nm?(t.pays||[]).length:(p0.n||0))+' واریزی';ico='list'}else if((t.lk||t.bl||t.mig)&&(t.pays||[])[0]){const p0=t.pays[0];sub=T;T=pyLab(p0);ico=p0.m==='dls'?'list':'swap'}else if(t.lk&&(t.xr||[])[0]&&t.xr[0].hm){/* v127.1 حواله طلا */sub=T;T=xrLab(t.xr[0]);ico='swap'}}
  else if(t.type==='xf'){T=t.inv?'پرداخت فاکتور مشتری دیگر':'انتقال مانده';ico='swap';sub=t.note||''}else{T='تبدیل '+(t.dir==='g2r'?'طلایی به ریالی':'ریالی به طلایی');ico='coin';sub=t.note||''}
/* v61.80: مانده رفته برای واریز */  const vals=(d.r?v(d.r,'r'):'')+(d.g?v(d.g,'g'):'')+Object.keys(d.x||{}).filter(k=>+d.x[k]).map(k=>v(+d.x[k],k)).join('')||(wp?`<b class="wdOpenTx"><span>${fmt(wp)} <i>تومان</i></span><small>${wdPend(c)>Math.max(0,cuBal(c).R)?'نیازمند بررسی':'در انتظار واریز'}</small></b>`:'<b>تسویه</b>');
  return swW(`<button class="txr${c?' '+(opN&&opC===opN?'tz opcl':(bkRowCls(t,d,c.grp==='بانک')||'tz')):''}" data-act="txOpen" data-id="${t.id}">${txIcoH(t,ico,NO?T0:T)}<span class="tx"><b${NO?' class="dcbt"':''}>${NO?`<span class="dctt">${esc(T0)}</span>${NO}`:esc(T)}</b>${t.review?`<span class="drMark">${ic('alert')}نیازمند اصلاح</span>`:''}<small>${sub?`<span class="txsu">${esc(sub)}</span>`:''}</small>${t.type==='inv'&&!(t.pd||t.bl||t.lk)?txByH(c,t):''}${c&&t.type==='inv'&&cuWait(c).L.some(o=>o.t===t)?'<i class="txwt">در انتظار تأیید</i>':''}${wp?(()=>{const q=wdSpl(c,t.no);/* v78.5: تخصیص‌شده زرد، در لیست بدون تخصیص بنفش *//* v89.3 (خواسته صاحب اپ: «ردیف سند این‌قدر بلند نباشد»): یک خط — قرص‌های کوتاه مثل کاشی لیست مشتری */return `<span class="txwl">${q.fr?`<em class="txwd wf">${ppM(q.fr)} در لیست</em>`:''}${q.al?`<em class="txwd">${ppM(q.al)} تخصیص‌شده</em>`:''}</span>`})():''}</span><span class="txv txv2">${vals}</span></button>`,{r:[['txOpen','جزئیات','eye','#3b6fd6']],l:!buyLocked(t)&&(can('del')||isAdmin())?[['txDel','حذف','trash','#d23c48']]:[],data:{id:t.id}})}
function xfShow(c,t){const d=txD(t),kv=(l,v)=>v?`<div class="kv"><small>${l}</small><b>${v}</b><span class="kvx"></span></div>`:'';const L=txLinked(c,t);
  sheet(`<div class="sh-h"><div><b>${t.type==='cv'?'تبدیل طلایی / ریالی':'انتقال مانده'}</b><small class="shsub">${esc(cuName(c))}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="kvs" style="border:0;padding:0">${kv('اثر ریالی',d.r?fmt(Math.abs(d.r))+' تومان ('+(d.r>0?'بدهی ما':'طلب ما')+')':'')}${kv('اثر طلایی',d.g?wFmt(Math.abs(d.g))+' گرم ('+(d.g>0?'بدهی طلایی ما':'طلب طلایی ما')+')':'')}${kv('نرخ',t.rate?fmt(t.rate)+' تومان هر گرم':'')}${kv('طرف دیگر',L.map(x=>esc(cuName(x.c))).join('، '))}${kv('شرح',esc(t.note||''))}${kv('تاریخ',esc(dates(t.date).wd+' '+dates(t.date).fa))}${kv('ثبت‌کننده',esc(t.by||''))}</div>
  ${L.filter(x=>x.t.type==='inv').map(x=>`<button class="xgo xfinv" data-act="xfInv" data-cu="${x.c.id}" data-tx="${x.t.id}">${ic('open')} دیدن ${esc(invTitle(x.t))} «${esc(cuName(x.c))}»</button>`).join('')}${L.filter(x=>x.t.type!=='inv').map(x=>`<button class="xgo xfinv" data-act="cuOpen" data-id="${x.c.id}">${ic('user')} حساب «${esc(cuName(x.c))}»</button>`).join('')}
  ${!buyLocked(t)&&(can('del')||isAdmin())?`<button class="edel" data-act="txDel" data-id="${t.id}">${ic('trash')} حذف${L.length?' (ردیف طرف مقابل هم حذف می‌شود)':''}</button>`:''}`)}

/* ================= سند ================= */
let sv=null,svAdd=-1;
/* مظنه (هر مثقال ۷۰۵) = نرخ هر گرم ۱۸ عیار × ۴٫۳۳۱۸ */
const MZK=4.3318,mzOf=r=>Math.round((+r||0)*MZK),rOfMz=m=>Math.round((+m||0)/MZK);
/* v106.2: مظنه دقیق ردیف — mzE (عدد تایپ‌شده بدون گرد کردن) تا وقتی با mz ذخیره‌شده یکی است */
const mzX=o=>{const m=+o.mz||0,e=+o.mzE||0;return m&&e&&Math.abs(e-m)<=8?e:m};
const PM={lnk:{t:'حواله دوطرفه',i:'swap'},dls:{t:'لیست واریز',i:'list'},bkx:{t:'سند بانکی',i:'bank'},adj:{t:'اضافه و کسر',i:'tag'},off:{t:'تخفیف',i:'tag'},prev:{t:'مانده قبلی',i:'clock'},dep:{t:'حواله به فروشنده واریزی',i:'swap'},cash:{t:'نقد',i:'cash'},pos:{t:'کارتخوان',i:'card'},hav:{t:'حواله',i:'bank'},cust:{t:'حساب مشتری',i:'swap'},nm:{t:'حواله دستی',i:'swap'},gold:{t:'طلای مشتری',i:'coin'},disc:{t:'تخفیف',i:'tag'},wd:{t:'واریز بانکی',i:'bank'}};
/* v71.0 (خواسته صاحب اپ): یک شمارنده برای همه — فاکتور فروش، سند خرید، شماره سیستمی خرید دستی (sno) و سند واریز/برداشت دستی بانک؛
   شماره بعدی = بزرگ‌ترین شماره صادرشده در هر کدام + ۱ (شماره‌های قبلی دست نمی‌خورند) */
/* v128.6 خواسته صاحب اپ: چاپ و ثبت از یک شماره استفاده کنند؛ با قطع ارتباط شماره حدسی چاپ نشود. */ let printHigh=0;
function svNumber(){return sv.edit?((svCu()?.txs||[]).find(x=>!x.del&&String(x.id)===String(sv.edit.tx))?.no||sv.edit.no):sv.printNo||invNext()}
// v130.4 خواسته صاحب اپ: فقط تأیید شماره را با همان شناسه تکرار کنیم، نه ارسال به چاپگر را
async function printConfirmRequest(body){
  try{return await api('/api/invoice-number',body)}
  catch(e){
    if(!(e.status>=500&&e.status<600))throw e;
    await new Promise(resolve=>setTimeout(resolve,450));
    try{return await api('/api/invoice-number',body)}
    catch(err){
      if(err.status>=500)throw Error('سرور شماره سند را تأیید نکرد. چاپ انجام نشد؛ کمی بعد دوباره امتحان کنید');
      throw err
    }
  }
}
async function confirmPrinted(c,t){
  if(!TOKEN||t.printRef||t.legacy||t.lk||t.bd||!t.no)return t;
  const id=t.id,cu=c.id;
  for(let i=0;i<3;i++){
    await refreshAll();
    const C=custs.find(x=>String(x.id)===String(cu)),T=C?.txs?.find(x=>String(x.id)===String(id)&&!x.del);
    if(!T)throw Error('سند تغییر کرده؛ دوباره آن را باز کنید');
    if(T.printRef)return T;
    if(noDupFix()){saveCu();continue}
    const r=await printConfirmRequest({cu,tx:id,no:T.no});
    if(r.reserved){printHigh=Math.max(printHigh,r.max);if(noDupFix(T)){saveCu();continue}}
    if(!r.ref||T.no!=r.no)break;
    T.printRef=r.ref;
    return T
  }
  throw Error('شماره تأیید نشد؛ پس از همگام‌سازی دوباره چاپ کنید')
}
async function prepareDraftNumber(){
  const s=sv,c=svCu();
  if(!TOKEN)return true;
  if(s.edit){
    const t=(c.txs||[]).find(x=>!x.del&&String(x.id)===String(s.edit.tx));
    if(!t)throw Error('سند تغییر کرده؛ دوباره آن را باز کنید');
    const saved=await confirmPrinted(c,t);
    if(s!==sv||!s.edit||String(s.edit.tx)!==String(saved.id))return false;
    s.edit.no=saved.no;s.printRef=saved.printRef
  }else if(!s.printNo){
    if(!s.printRef){s.printRef=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');svKeep()}
    const r=await printConfirmRequest({ref:s.printRef,max:docNoMax()});
    if(s!==sv||s.edit||s.cuId!=c.id)return false;
    if(!Number.isSafeInteger(r.no))throw Error('شماره فاکتور تأیید نشد');
    s.printNo=r.no;printHigh=Math.max(printHigh,r.no)
  }
  svKeep();const el=document.querySelector('.d6no b');if(el)el.innerHTML='<i class="dckl">کد</i>'+esc(toFa(svNumber()));
  return true
}
// v132.4 خواسته صاحب اپ، شماره سند حساب‌های بسته تکرار نشود
function docNoMax(){let m=Math.max(1000,printHigh);const up=v=>{v=+v||0;if(v>m)m=v};for(const c of custs){if(c.sys==='gacHidden')up(c.gacHigh);for(const t of c.txs||[])if(t.type==='inv')up(t.no)}
  for(const z of sources)for(const x of z.led||[])up(x.no);for(const e of entries){up(e.sno);for(const b of e.buys||[])up(b.sno)}for(const e of trash||[])up(e.sno);return m}
function invNext(){return docNoMax()+1}
const invNoUsed=n=>custs.some(c=>(c.txs||[]).some(t=>t.type==='inv'&&!t.del&&String(t.no)===String(n)));
// v133.8 خواسته صاحب اپ، ثبت اولیه برای تمام راه‌های افزودن ردیف، شامل بارکد و اسکن.
// v134.8 خواسته صاحب اپ، هر پیش‌نویس از نخستین ذخیره یک کلید مستقل دارد.
const svKeep=()=>{if(!sv)return;if(!sv.tk)sv.tk=svtKey();stampDocRows(sv);if(sv.qa&&!sv.qa.choice)sv.qa.choice=docChoice(sv.qa);hfObserve(sv);draftLS.set('m_svd',sv)};
function svBlank(cu){const r=+ls.get('m_rate',0)||0;return{v:2,rowLog:1,cuId:cu||'',date:todayISO(),rate:r,mz:+ls.get('m_mz',0)||mzOf(r),items:[],xr:[],tax:!!ls.get('m_tax',false),disc:0,pays:[],gconv:false,q:'',live:1}}
const svFix=()=>{rowDraftRestore(sv);if(sv.gconv&&!sv.gcOld)sv.gconv=false;/* v88.7: سند قدیمی که مانده‌اش «به طلا» ثبت شده (t.gc) در ویرایش همان‌طور می‌ماند (gcOld) — قبلاً با اولین ویرایش تبدیل بی‌صدا حذف می‌شد و مانده مبلغ و طلا می‌پرید *//* v60.9: «مانده ریالی طلایی ثبت شود» فعلاً برداشته شده */if(!sv.xr)sv.xr=[];if(!sv.items)sv.items=[];if(!sv.pays)sv.pays=[];if(sv.mz==null)sv.mz=mzOf(sv.rate);if(!sv.qa)sv.qa=qaBlank();
  // پیش‌نویس بازِ نسخهٔ قبل هم ممکن است اجرت کل داشته باشد.
  // نمونهٔ ۱۴۰٫۱، بازیابی فرم بازِ اضافهٔ طلا قبل از به‌روزرسانی، فقط برای ردیف تازه
  const draft=sv.qa,x0=draft.x;
  if(x0?.ga&&x0.t==='in'&&x0.a==='gold'&&!x0.hv&&!x0.pul&&x0.cat==='اضافه طلا'&&x0.i==null&&
      !draft.editRow&&!draft.p&&!draft.k&&!draft.pv&&!dkBk()&&
      draft.choice===docChoice({p:{m:'adj',dir:'in'}})){
    draft.p={m:'adj',dir:'in',fl:1,amount:'',g:x0.w||'',why:x0.why,imgs:x0.imgs,img:x0.img,pzT:x0.pzT};
    draft.x=null;draft.st=draft.stMax=x0.why?2:0
  }
  const feeForm=sv.qa.x||sv.qa;
  if(feeForm.ajEach==null&&(sv.qa.k||sv.qa.x&&xrAjOn(feeForm))){
    if(+feeForm.cnt>0&&+feeForm.ajT>0)Object.assign(feeForm,ajEditFields(feeForm));
    else feeForm.ajEach=ajByCount(feeForm)
  }
  /* v61.46: مبلغ دستی قدیمی (با مالیات داخلش) یک بار به «پیش از مالیات» برگردانده می‌شود؛ جمع همان می‌ماند */
  sv.items.forEach(it=>{if(+it.amT>0&&!it.amN&&!it.amF){const c=itCalc(it,sv.rate,sv.tax);if(c.fx){
    // v131.0 مبلغ قدیمی در صورت ناممکن بودن تبدیل دقیق با مالیات، به همان شکل حفظ شود.
    const pre=c.gold+c.aj+c.pr;
    if(itCalc({...it,amT:pre,amN:1},sv.rate,sv.tax).tot===c.tot){it.amT=pre;it.amN=1}
    else it.amF=1
  }}});};
ACT.svNew=d=>{if(d?.cu&&!cuSeen(custs.find(c=>String(c.id)===String(d.cu))))return toast('این حساب برای شما باز نیست',true);if(!can('debt')){toast('دسترسی این بخش برای حساب شما فعال نیست',true);return}closeSheet();svQO=0;svCuLim=40;/* v70.6: ورود به سند تازه = فهرست مشتری بسته */const cu=d&&d.cu?d.cu:'',old=draftLS.get('m_svd',null);
  /* v107.9: سند باز همین مشتری (سندهای هم‌زمان) همان باز می‌شود */if(cu&&!(d&&d.fresh)&&typeof svtL==='function'&&!d.pre){const P=svtL().find(o=>String(o.cuId||'')===String(cu)&&!o.edit);if(P){ACT.svtOpenK({k:P.tk});return}}
  if(!(d&&d.fresh)&&old&&(old.v===1||old.v===2)&&((old.items||[]).length||(old.pays||[]).length||(old.xr||[]).length)&&(!cu||String(old.cuId||'')===String(cu)||!old.cuId)){sv=old;if(cu)sv.cuId=cu;toast('پیش‌نویس سند قبلی باز شد','', 'سند تازه',()=>{const dk=sv.dk,fc=sv.fixCu;sv=svBlank(cu);sv.dk=dk;sv.fixCu=fc;svFix();svKeep();render()})}else{/* v107.9: پیش‌نویس مشتری دیگر دور ریخته نمی‌شود؛ سند باز می‌ماند */if(!(d&&d.fresh)&&old&&(old.v===1||old.v===2)&&typeof svtKeepOld==='function')svtKeepOld(old);sv=svBlank(cu)}
  /* v60.5: نوع سند: فروش یا خرید (فقط عنوان و پیشنهادهای جستجو را عوض می‌کند؛ ساختار سند همان است) */
  sv.dk=d&&d.dk==='buy'?'buy':'';sv.fixCu=!!cu;
  svFix();const k=d&&d.pre;if(k==='in'||k==='out')sv.qa={...qaBlank(),p:pyNew('cash',{dir:k})};else if((k==='hin'||k==='hout')&&d.src!=null)sv.qa={...qaBlank(),p:pyNew('hav',{dir:k==='hout'?'out':'in',srcId:+d.src||d.src})};else if(k==='gin'||k==='gout')sv.qa={...qaBlank(),x:xrNew(k==='gin'?'in':'out','gold')};
  PARENT.sell=cur==='cust'?'cust':cur==='bank'?'bank':'custs';svKeep();go('sell')};
/* v61.6: سندی که ثبت نشده (خروج ناگهانی از صفحه سند) زیر «سند جدید» در صفحه همان مشتری دیده می‌شود */
function svDraft(c){const o=draftLS.get('m_svd',null);if(!o||!(o.v===1||o.v===2)||String(o.cuId||'')!==String(c.id))return null;const n=(o.items||[]).length+(o.xr||[]).length+(o.pays||[]).length;return n?{o,n}:null}
function svDraftHTML(c){const D=svDraft(c),P=typeof svtCuHTML==='function'?svtCuHTML(c):'';if(!D)return P;const keep=sv;let T;try{sv=D.o;svFix();T=svTot()}catch(_){T=null}finally{sv=keep}
  const r=T?T.rest:0;return P+`<div class="c6dr"><button class="c6drb" data-act="svNew" data-cu="${c.id}"><span class="c6ni">${ic('edit')}</span><span><b>${D.o.edit?'ویرایش ناتمام سند '+toFa(D.o.edit.no):'سند ثبت‌نشده'}</b><small>${toFa(D.n)} ردیف${D.o.date?'، '+esc(dates(D.o.date).fa):''}${r?'، '+ourLab(-r)+' '+fmt(Math.abs(r)):''} · برای ادامه بزنید</small></span>${ic('back').replace('class="i"','class="i flip"')}</button><button class="c6drx" data-act="svDraftDel" data-cu="${esc(c.id)}" aria-label="دور انداختن">${ic('trash')}</button></div>`}
// v134.8 خواسته صاحب اپ، سطل زباله فقط همین پیش‌نویس را کنار می‌گذارد و هیچ سندی ثبت نمی‌کند.
ACT.svDraftDel=d=>{
  const parked=!!d?.k,read=()=>parked?svtL().find(x=>x.tk===d.k):draftLS.get('m_svd',null),o=read();
  if(!o||d?.cu!=null&&String(o.cuId)!==String(d.cu))return;
  const snapshot=JSON.stringify(o);
  askConfirm('پیش‌نویس «'+svtNm(o)+'» دور انداخته شود؟ سندهای ثبت‌شده و ماندهٔ حساب حفظ می‌شوند.',ic('trash')+' حذف پیش‌نویس',()=>{
    if(JSON.stringify(read())!==snapshot)return toast('پیش‌نویس تغییر کرد. دوباره بررسی کنید',true);
    svDiscardLocal(o);
    render();toast('پیش‌نویس دور انداخته شد','','برگرداندن',()=>{
      if(!parked&&!sv&&!draftLS.get('m_svd',null))draftLS.set('m_svd',o);
      else if(!o.tk||!svtL().some(x=>x.tk===o.tk))svtKeepOld(o);
      render()
    })
  })
};
/* اجرت: درصدی و تومانی با هم (ردیف‌های قدیمی فقط یکی از این دو را دارند) */
const ajPT=it=>({P:it.ajP!=null?+it.ajP||0:(it.ajU==='p'?+it.aj||0:0),T:it.ajT!=null?+it.ajT||0:(it.ajU==='t'?+it.aj||0:0)});
/* v131.2 خواسته صاحب اپ: در فرم، مبلغ هر عدد وارد می‌شود. در ردیف نهایی
   ajT همیشه جمع است و ajUnit نرخ هر عدد را برای ویرایش و گزارش نگه می‌دارد.
   در سندهای قبلی فقط جمع را داریم و بدون انتخاب کاربر دوباره ضرب نمی‌شود. */
const ajPz=o=>!!o.pz||['پارسیان','سکه پارسیان'].includes(o.k||o.cat);
const ajByCount=o=>o.ajEach??!ajPz(o);
const ajCounted=o=>ajPz(o)||+o.cnt>0||gdCnt(o.k||o.cat);
function ajFields(o){
  const u=Math.round(+o.ajT||0);
  return ajByCount(o)&&+o.cnt>0&&(u||ajPz(o))?{ajT:u*(+o.cnt),ajUnit:u}:{ajT:u}
}
function ajEditFields(o,T=+o.ajT||0){
  if(o.ajUnit!=null)return {ajEach:true,ajT:o.ajUnit||''};
  const legacy=+o.cnt>0&&T>0;
  return {ajT:T||'',ajEach:!legacy&&!ajPz(o),...(legacy?{ajLegacy:true}:{})}
}
const ajBadCount=o=>o.cnt!=null&&o.cnt!==''&&(!Number.isSafeInteger(+o.cnt)||+o.cnt<0);
// v132.2 خواسته صاحب اپ، سود ثابت فقط با انتخاب کاربر تعدادی است. ppT جمع سند و ppUnit نرخ هر عدد است.
function ppFields(o){
  const u=Math.round(+o.ppT||0);
  return o.ppEach&&+o.cnt>0?{ppT:u*(+o.cnt),ppUnit:u}:{ppT:u}
}
const ppEditFields=it=>({ppEach:it.ppUnit!=null,ppT:(it.ppUnit??it.ppT)||''});
const ppExpr=it=>(it.ppUnit>0&&+it.cnt>0?qFmt(it.cnt)+' × '+fmt(it.ppUnit)+' = ':'')+fmt(Math.round(+it.ppT||0))+' تومان';
function ajInputError(o){
  if(o.ppEach){
    if(!(o.cnt>0))return 'برای ضرب سود در تعداد، تعداد را وارد کنید';
    if(!Number.isSafeInteger(+(o.ppT||0))||+o.ppT<0||!Number.isSafeInteger(ppFields(o).ppT))return 'سود هر عدد و جمع سود را بررسی کنید'
  }
  if(ajBadCount(o)||o.cnt!==''&&o.cnt!=null&&+o.cnt===0&&!ajPz(o))return 'تعداد باید عدد صحیح و مثبت باشد';
  if(ajByCount(o)&&ajCounted(o)&&(+o.ajT||ajPz(o))&&!(+o.cnt>0))return 'برای ضرب اجرت در تعداد، تعداد را وارد کنید';
  if(!Number.isSafeInteger(+(o.ajT||0))||+o.ajT<0||!Number.isSafeInteger(ajFields(o).ajT))return 'اجرت هر عدد و جمع اجرت را بررسی کنید';
  return ''
}
function ajExpr(o,total){
  const u=o.ajEach?o.ajT:o.ajUnit;
  return (u>0&&+o.cnt>0?qFmt(o.cnt)+' × '+fmt(u)+' = ':'')+fmt(total)+' تومان'
}
// معادل تومانی فقط برای نمایش با نرخ همان سند است و به مانده اضافه نمی‌شود.
function xrCost(x,C,rate){
  if(!xrAjOn(x)||!(+x.cnt>0||+x.ajP||+x.ajT||+x.pp||+rate>0))return null;
  const w=xrWt(x),g=+(x.q750??C.q??Math.abs(C.e)),sum=Math.round(g*rate)+(+C.amount||0);
  if(!(w>0&&g>0))return null;
  return +rate>0&&Number.isSafeInteger(sum)?{g,sum}:{g}
}
// v134.8 خواسته صاحب اپ، وزن مبنای فی با همان گرد کردن وزن ۷۵۰ سند
const costWeight750=(w,ay)=>Math.round(+w*(+ay||750)/750*1000)/1000;
// فی در فرم و ردیف سند از مبلغ همان ردیف است. نرخ چاپی قلک و تنظیمات برگه مستقل‌اند.
function docGoldRate(x,C,rate){
  const rates=xrGramRates(x,C,rate);
  if(rates||x.a!=='gold'||x.t!=='sell'||x.pv||x.ga||!(C.amount>0))return rates;
  const basis=costWeight750(C.n??x.w,x.ay);
  return basis>0?{basis,final:Math.round(C.amount/basis)}:null
}
function ajCostText(sum,w,cnt){
  if(!(sum>0&&w>0))return '';
  return ['فی تمام‌شده هر گرم: '+fmt(Math.round(sum/w))+' تومان',+cnt>0?'تمام‌شده هر عدد: '+fmt(Math.round(sum/cnt))+' تومان':''].filter(Boolean).join(' · ')
}
/* v98.9 (خواسته صاحب اپ: «برای سکه پارسیان و کالاهایی مثل دستبند بندی و چرم سود تومانی هم باشد»): سود کالا = درصد (pp) + مبلغ ثابت تومانی (ppT)، مثل اجرت که هر دو را دارد */
const prLab=it=>[+it.pp?toFa(String(Math.round((+it.pp)*100)/100))+'٪':'',+it.ppT?ppExpr(it):''].filter(Boolean).join(' + ')||'۰٪';
const ajLab=it=>{const J=ajPT(it);return [J.P?toFa(J.P)+'٪':'',J.T?fmt(J.T)+' تومان':''].filter(Boolean).join(' + ')||'۰'};
function itCalc(it,rate,tax){if(+it.mz)rate=mzX(it)/MZK;/* v61.7: مظنه همان ردیف */const w=+it.w||0,ay=+it.ay||750,gold=Math.round(w*(+rate||0)*ay/750),J=ajPT(it),aj=Math.round(gold*J.P/100)+Math.round(J.T),pr0=Math.round((gold+aj)*(+it.pp||0)/100)+Math.round(+it.ppT||0),tx0=tax&&!it.ab?Math.round((aj+pr0)*0.10):0;
  /* v61.27: مبلغ دستی کالا (it.amT): جمع همان می‌ماند و فرقش در «سود» می‌نشیند (با مالیات ۱۰٪ روی اجرت+سود، اگر سند مالیات دارد) */
  /* v61.46: مبلغ دستی تازه (it.amN) = مبلغ پیش از مالیات؛ تیک مالیات ۱۰٪ اجرت+سود را رویش اضافه می‌کند (قبلاً مالیات از سود کم می‌شد و جمع تکان نمی‌خورد) */
  if(+it.amT>0&&w>0&&it.amN){const T=Math.round(+it.amT),pr=T-gold-aj,x=tax&&!it.ab?Math.max(0,Math.round((aj+pr)*0.10)):0;return{gold,aj,pr,tax:x,tot:T+x,fx:1}}
  if(+it.amT>0&&w>0){const T=Math.round(+it.amT),t=tax&&!it.ab,pr=(t&&T>gold?Math.round((T-gold)/1.1):T-gold)-aj,x=T-gold-aj-pr;return{gold,aj,pr,tax:x,tot:T,fx:1}}
  return{gold,aj,pr:pr0,tax:tx0,tot:gold+aj+pr0+tx0}}
/* ردیف طلا، سکه یا ارز: t فروش|خرید|دریافت|تحویل · pul = پولی (جنس جابه‌جا نمی‌شود، به حساب مشتری می‌رود) */
const XT={sell:'فروش',buy:'خرید',in:'دریافت',out:'تحویل'};
/* v61.12: عیار پیش‌فرض همه ۷۵۰؛ فقط خرید ۷۳۵ و تعویض ۷۴۰ */
/* v129.0 خواسته صاحب اپ: عیار اعشاری نه گرد شود نه با حذف ممیز ثبت شود. */ const ayValid=v=>Number.isInteger(+v)&&+v>=300&&+v<=1000;
const ayMsg='عیار را بدون ممیز، بین ۳۰۰ و ۱۰۰۰ وارد کنید';
// v136.0 خواسته صاحب اپ، فقط کالای واقعی در خرید و فروش. سکه‌های بانکی تعداد دارند
// و سکهٔ وزنیِ تعریف‌شده در مغازه، علاوه بر تعداد، وزن کل و عیار خود ردیف را دارد.
const goodsTrade=o=>!!o&&!o.pul&&!o.pv&&!o.ga&&(o.a?o.t==='buy'||o.t==='sell':!!o.k);
const weighedCoin=a=>XA[a]?.k==='c'&&!!XA[a].x;
const goldCoinRow=o=>ajPz(o)||/^سکه(?: |$)/.test(o.k||o.cat||'');
const countedGold=o=>goldCoinRow(o)||gdCnt(o.k||o.cat);
const tradeQuantity=v=>Number.isSafeInteger(+v)&&+v>0;
const tradeWeight=v=>Number.isFinite(+v)&&+v>0;
function tradeMeasureError(o){
  if(!goodsTrade(o))return null;
  const countMsg='تعداد را به صورت عدد صحیح و بیشتر از صفر وارد کنید';
  if(o.a&&o.a!=='gold'){
    if(XA[o.a]?.k==='f')return tradeWeight(o.q)?null:{field:'q',msg:'مقدار ارز را بیشتر از صفر وارد کنید'};
    if(!tradeQuantity(o.q))return {field:'q',msg:countMsg};
    if(!weighedCoin(o.a))return null;
    if(!tradeWeight(o.coinW))return {field:'w',msg:'وزن کل سکه‌ها را به گرم وارد کنید'};
    if(!ayValid(o.coinAy))return {field:'ay',msg:ayMsg};
    if(!costWeight750(o.coinW,o.coinAy))return {field:'w',msg:'وزن معادل ۷۵۰ کمتر از یک سوت است'};
    return null
  }
  if(!o.ab&&countedGold(o)&&!tradeQuantity(o.cnt))return {field:'cnt',msg:countMsg};
  if(!tradeWeight(o.w))return {field:'w',msg:'وزن را به گرم و بیشتر از صفر وارد کنید'};
  if(ayValid(o.ay??750)&&!costWeight750(o.w,o.ay))return {field:'w',msg:'وزن معادل ۷۵۰ کمتر از یک سوت است'};
  return null
}
// v138.4 خواسته صاحب اپ، تعویض متفرقه و پارسیان هر دو با ۷۴۰ شروع می‌شوند. عیار ثبت‌شدهٔ ردیف مقدم است.
const xrSwapItem=(cat,sw)=>cat==='تعویض'||(sw&&['متفرقه','پارسیان','سکه پارسیان'].includes(cat));
const xrSwap740=x=>x.a==='gold'&&x.t==='buy'&&!x.pul&&!x.ayw&&+x.ay===740&&xrSwapItem(x.cat,x.sw);
const xrAy=(t,pul,cat,sw)=>pul||cat==='آبشده'?750:xrSwapItem(cat,t==='buy'&&sw)?740:cat==='مرجوعی'?750:t==='buy'?735:t==='out'&&cat==='متفرقه'&&!xrMelt()?740:750;
/* v115.5 (صاحب اپ: «در حساب ذوب وزنی که کامل خارج شده باید باشد؛ ۱٫۵۶۰ خارج شده و بعد آبشده شرطی وارد مغازه می‌شود»): خروج متفرقه به حساب نوع «ذوب» با عیار ۷۵۰ = همان وزن کامل در حساب ذوب؛ عیار واقعی با برگشت «آبشده شرطی» معلوم می‌شود */
const xrMelt=()=>{try{const c=typeof sv!=='undefined'&&sv&&svCu();return !!(c&&c.grp==='ذوب')}catch(_){return false}};
function xrNew(t,a,o){const g=a==='gold',x={t,a,pul:false,w:'',q:'',ay:g?xrAy(t,o?.pul,o?.cat,o?.sw):0,pg:0,pgM:false,cat:g?(t==='in'||t==='out'?'آبشده':'متفرقه'):'',...(o||{})};if(xrAjOn(x))x.ajEach=ajByCount(x);if(!g&&!x.pg){x.pg=xrPg0(a,t);if(x.pg)x.pgA=1}return x}
/* خرید متفرقه = نرخ روز با عیار ۷۳۵، فروش متفرقه = عیار ۷۴۰؛ نرخ هر گرم با تغییر مظنه خودکار عوض می‌شود مگر دستی زده شده باشد */
const fcs=id=>{const e=$(id);if(e)e.focus()};
function xrCalc(x,rate){const g=x.a==='gold',money=x.t==='sell'||x.t==='buy';
  /* v114.2 (صاحب اپ: «در خرید طلا عیار با یک تیک روی قیمت یا روی وزن اثر بگذارد؛ پیش‌فرض روی قیمت»): x.ayw = «عیار روی وزن» —
     هر گرم همان نرخ ۱۸ (عیار در آن ضرب نمی‌شود)، وزن ۷۵۰ = وزن × عیار ÷ ۷۵۰ و مبلغ = وزن ۷۵۰ × هر گرم. بی تیک (پیش‌فرض) همان قبلی: عیار هر گرم را عوض می‌کند و وزن همان است */
  const AYW=g&&x.t==='buy'&&!x.pul&&!x.pgM&&!!x.ayw,AY=(+x.ay||750)/750;
  const pg=g&&!x.pgM?Math.round((g&&+x.mz?mzX(x)/MZK:(+rate||0))*(AYW?1:AY)):+x.pg||0;
  /* v127.5 خواسته صاحب اپ: مبلغ ثابت فروش پولی و قلک بر نرخ با سود تقسیم می‌شود */ const PP=g&&x.pul&&x.t==='sell'?Math.max(0,+x.pp||0):0,unit=pg*(1+PP/100);
  const n=g&&money&&+x.am&&pg?Math.round(+x.am/unit/(AYW?AY:1)*1000)/1000:g?(parseFloat(x.w)||0):(parseFloat(x.q)||0),q0=g?Math.round(n*(+x.ay||750)/750*1000)/1000:n;
  /* v91.7 (خواسته صاحب اپ: «دریافت و پرداخت طلا هم اجرت و سود و درصد داشته باشد؛ فقط مظنه در کار نیست»): دریافت/تحویل طلا (نه پولی، نه مانده قبلی) —
     اجرت ٪ و سود ٪ بدون مظنه به «طلا» حساب می‌شود (اجرت روی وزن ۷۵۰، سود روی وزن + اجرت؛ مثل فروش) و اجرت تومانی به حساب تومانی می‌رود */
  const J=xrAjOn(x),ajg=J?Math.round(q0*(+x.ajP||0)/100*1000)/1000:0,prg=J?Math.round((q0+ajg)*(+x.pp||0)/100*1000)/1000:0,q=J?Math.round((q0+ajg+prg)*1000)/1000:q0,ajT=J?Math.max(0,x.ajEach?ajFields(x).ajT:Math.round(+x.ajT||0)):0;
  /* v61.25: مبلغ دستی (x.amT) برای همه ردیف‌های پولی (خرید، تعویض، فروش متفرقه، سکه و ارز): مبلغ همان می‌ماند و نرخ نهایی هر گرم/عدد = مبلغ ÷ وزن (وزن تبدیل نمی‌شود) */
  /* v115.4 (صاحب اپ: «مرجوعی همان ردیف فروش را برعکس کند، با درصد و اجرت و مبلغی که دریافت شد»): مرجوعیِ وصل به کالای فروخته‌شده (x.rfP = مبلغ فروش ÷ وزن فروش)
     مبلغش را از همان فروش می‌گیرد، نه نرخ امروز؛ وزن کمتر = همان نسبت */
  const rp=money&&!(g&&+x.am)&&!(+x.amT>0)&&+x.rfP>0&&n>0;
  /* v119.3 (صاحب اپ، عکس «فروش › پولی»: «سود در ردیف پولی در نظر گرفته شود، اختیاری»): فروش پولی طلا سود ٪ اختیاری دارد — روی مبلغ طلا (وزن × هر گرم) اضافه می‌شود؛ مبلغ دستی (amT) یا «از مبلغ» (am) همان می‌ماند */

  const fx=money&&!(g&&+x.am)&&+x.amT>0&&n>0,amount=money?(fx?Math.round(+x.amT):rp?Math.round(n*(+x.rfP)):g&&+x.am?Math.round(+x.am):Math.round((AYW?q0:n)*(fx?0:pg)*(1+PP/100))):(n>0?ajT:0),pgF=fx?Math.round(amount/(AYW&&q0?q0:n)):rp?Math.round(+x.rfP):pg;
  const e=x.t==='in'?q:x.t==='out'?-q:x.pul?(x.t==='sell'?q:-q):0;return{n,pg:pgF,q,amount,e,...(PP&&!fx?{prT:+x.am?Math.round(amount*PP/(100+PP)):amount-Math.round(n*pg)}:{}),...(fx?{fx:1}:{}),...(J&&(ajg||prg||amount)?{q0,ajg,prg}:{})}}
// v135.6 خواسته صاحب اپ، مبنا و جای نمایش فی مستقل برای هر کالا، بدون تغییر مبلغ، موجودی یا مانده
const BUY_GRAM_LABEL='فی خرید هر گرم';
const buyPriceKey=x=>x.a==='gold'?'g:'+(x.pz||x.cat==='پارسیان'?'سکه پارسیان':x.cat||'متفرقه'):'a:'+x.a;
// v136.0 خواسته صاحب اپ، مبنای پیش‌فرض تمام خریدهای وزنی، وزن معادل ۷۵۰ است.
const buyPriceDefault=k=>k.startsWith('g:')||weighedCoin(k.slice(2))?'750':'unit';
function cleanBuyPricing(o){
  if(!o||typeof o!=='object'||Array.isArray(o))return null;
  const rules={};
  for(const [k,v] of Object.entries(o)){
    if(!/^[ga]:.{1,120}$/.test(k)||!v||typeof v!=='object')continue;
    const gold=k.startsWith('g:'),coin=XA[k.slice(2)]?.k==='c';
    const mode=['750','scale'].includes(v.mode)&&(gold||coin)?v.mode:buyPriceDefault(k);
    const view=['col','note','off'].includes(v.view)?v.view:'col';
    const weight=!gold&&coin&&!weighedCoin(k.slice(2))&&mode!=='unit'&&Number.isFinite(+v.weight)&&+v.weight>0?Math.round(+v.weight*1000)/1000:0;
    rules[k]={mode,view,weight};
    // v136.0 خواسته صاحب اپ، فقط عیاری که در تنظیمات سکهٔ تعدادی وارد شده روی برگه جایگزین مقدار نامعلوم می‌شود.
    if(!gold&&coin&&!weighedCoin(k.slice(2))&&ayValid(v.assay))rules[k].assay=+v.assay
  }
  return Object.keys(rules).length?rules:null
}
function buyPriceRule(S,k){
  return S.buyPricing?.[k]||{mode:buyPriceDefault(k),view:'col',weight:0}
}
function buyUnitPrice(x,C,S){
  if(x.t!=='buy'||x.pv||x.ga)return null;
  const gold=x.a==='gold',k=buyPriceKey(x),qty=+(C.n??(gold?x.w:x.q)),amount=+C.amount;
  if(!(qty>0&&amount>0))return null;
  const cfg=S||invCfg(x.cat==='آبشده'?'ab':'buy');
  const rule=buyPriceRule(cfg,k),byWeight=!gold&&(weighedCoin(x.a)||x.coinW!=null);
  // سند قدیمی سکه بدون وزن کل و عیار، فی گرمیِ ساختگی نگیرد.
  // v138.4 خواسته صاحب اپ، فی تعویض در سند با وزن ترازو است. چاپ و پیش‌نمایش تنظیمات، مبنای صریح خود را دارند.
  const swap=!S&&xrSwap740(x);
  const mode=swap?'scale':byWeight&&x.coinW==null&&!rule.weight?'unit':rule.mode;
  // سکه‌ای که تنها تعداد دارد، فقط با وزن هر عددِ ثبت‌شده در تنظیمات به گرم تبدیل می‌شود.
  // در سند ذخیره شده q تعداد است. فقط خروجی تازهٔ xrCalc وزن معادل را در q دارد.
  const converted=C!==x&&C.q!=null?+C.q:x.q750!=null?+x.q750:costWeight750(qty,x.ay);
  let basis=qty;
  if(gold&&mode==='750')basis=converted;
  if(!gold&&mode!=='unit'){
    if(byWeight&&x.coinW!=null){
      if(mode==='750'&&!ayValid(x.coinAy))return null;
      basis=mode==='750'?costWeight750(x.coinW,x.coinAy):+x.coinW
    }else basis=Math.round(qty*rule.weight*1000)/1000
  }
  if(!(basis>0&&Number.isFinite(basis)))return null;
  const unit=mode==='unit'?XA[x.a]?.u||'عدد':mode==='750'?'گرم ۷۵۰':'گرم';
  const label=swap?'فی تعویض گرم ۷۴۰':mode==='scale'?BUY_GRAM_LABEL:mode==='750'?'فی خرید گرم ۷۵۰':'فی خرید هر '+unit;
  // مبلغ ردیف تا تومان گرد می‌شود. در وزن‌های کوچک همان نرخِ پیش از گرد کردن را نشان بده.
  const final=swap&&+C.pg>0&&Math.round(qty*C.pg)===amount?+C.pg:Math.round(amount/basis);
  return {basis,unit,label,mode,view:rule.view,final}
}
/* v129.3 خواسته صاحب اپ: فی خام، با سود و نهایی قلک و خرید؛ مبلغ دستی جای نرخ خام نمی‌نشیند. */ function xrGramRates(x,C,rate,S){
  if(x.a!=='gold'||!(x.t==='buy'||x.t==='sell'&&x.pul&&x.cat==='قلک')||x.pv||x.ga)return null;
  const w=+(C.n??x.w),amount=+C.amount,manual=!(+x.am)&&(+x.amT>0||+x.rfP>0);
  if(!(w>0&&amount>0))return null;
  const base=+x.mz?mzX(x)/MZK:+rate,raw=Math.round(x.pgM?(+x.rawPg||(!manual||x.amount==null?+x.pg:0)):base||(!manual&&(+x.ay||750)===750?+C.pg:0))||0;
  const pp=x.pul&&x.t==='sell'?Math.max(0,+x.pp||0):0,withProfit=Math.round(raw*(1+pp/100));
  if(x.t==='buy'){
    const price=buyUnitPrice(x,C,S);
    return price?{raw,pp,withProfit,manual,...price}:null
  }
  const basis=costWeight750(w,x.ay);if(!basis)return null;
  const final=!manual&&+C.pg>0?Math.round(C.pg*(1+pp/100)):Math.round(amount/basis);
  return {raw,pp,withProfit,final,manual,basis}
}
/* اجرت و سودِ بدون مظنه فقط برای دریافت/تحویل واقعی طلا */
const xrAjOn=x=>x.a==='gold'&&(x.t==='in'||x.t==='out')&&!x.pul&&!x.hv&&!x.ga&&x.cat!=='مانده قبلی';
/* مبلغ تومانی یک ردیف طلا/سکه در حساب مشتری: فروش و اجرتِ تحویل = طلبکار می‌شویم (منفی)، خرید و اجرتِ دریافت = بدهکار می‌شویم */
const xrR=(x,am)=>x.t==='sell'||x.t==='out'?-(+am||0):(+am||0);
const xrAjTx=(x,C)=>{if(!C||C.q0==null)return '';return [+x.ajP?'اجرت '+toFa(String(+x.ajP))+'٪'+(C.ajg?' ('+wFmt(C.ajg)+' گرم)':''):'',+x.pp?'سود '+toFa(String(+x.pp))+'٪'+(C.prg?' ('+wFmt(C.prg)+' گرم)':''):'',C.amount?'اجرت '+ajExpr(x,C.amount):''].filter(Boolean).join(' · ')};
/* v94.0 (خواسته صاحب اپ: «در سند شرح کالا هم باشد؛ مثلاً ربع سکه (قنات‌آبادی)، متفرقه دستبند کارتیر»): هر ردیف کالا/طلا/سکه/ارز یک شرح اختیاری ds دارد
   (ردیف‌های قدیمی کالا n متنی داشتند). dsOf = متن خام، dsH = کنار نام در ردیف‌های برنامه، dsP = «نام (شرح)» برای متن ساده */
const dsOf=o=>o?clean(o.ds||(typeof o.n==='string'?o.n:'')||''):'';
const dsH=o=>{const d=dsOf(o);return d?` <i class="rwds">(${esc(d)})</i>`:''};
const dsP=o=>{const d=dsOf(o);return d?' ('+d+')':''};
/* v94.5: ردیف خریدی که در «تعویض» زده شده (sw) به‌جای «خرید …» می‌گوید «تعویض …» */
function xrLab(x){const l=xrLab0(x);return x&&x.sw&&x.t==='buy'?l.replace(/^خرید (پولی )?(طلا · )?/,'تعویض '):l}
function xrLab0(x){const g=x.a==='gold',A=g?'طلا':(XA[x.a]||{t:x.a}).t;if(g&&x.ga)return x.cat+(x.why?' · '+x.why:'');if(g&&x.hv)return (x.t==='in'?'حواله طلا به ':'حواله طلا از ')+'«'+(x.cuName||'')+'»';if(!g&&XA[x.a]&&XA[x.a].k==='o')return (XT[x.t]||'')+' '+(x.nt||A);if(g&&x.sh===1&&x.cat==='آبشده')return (x.t==='buy'?'خرید':x.t==='sell'?'فروش':x.t==='in'?'دریافت':'تحویل')+' آبشده شرطی';if(g&&x.pz)return (x.t==='buy'?'خرید':x.t==='sell'?'فروش':x.t==='in'?'دریافت':'تحویل')+' سکه پارسیان';
  if(x.cat==='مانده قبلی')return 'مانده قبلی '+(g?'طلا':A)+' · '+(x.t==='out'?'طلبکاریم':'بدهکاریم');if(g&&x.cat==='تعویض')return 'تعویض متفرقه';if(g&&x.cat==='مرجوعی')return 'مرجوعی';if(g&&(x.t==='in'||x.t==='out')&&x.cat&&x.cat!=='متفرقه')return (x.t==='in'?'دریافت ':'تحویل ')+x.cat;if(g&&(x.t==='in'||x.t==='out')&&x.cat==='متفرقه')return (x.t==='in'?'دریافت':'تحویل')+' طلای متفرقه';
  if(g){if(x.cat==='قلک'&&x.pul)return (x.t==='buy'?'خرید':'فروش')+' قلک';if(x.t==='buy')return x.pul?'خرید پولی طلا':'خرید '+(x.cat&&x.cat!=='متفرقه'?'طلا · '+x.cat:'متفرقه');if(x.t==='sell')return x.pul?'فروش پولی طلا':'فروش '+(x.cat&&x.cat!=='متفرقه'?'طلا · '+x.cat:'متفرقه');return (x.t==='in'?'دریافت طلا':'تحویل طلا')}
  return XT[x.t]+(x.pul?' پولی ':' ')+A}
function xrSub(x,C){const g=x.a==='gold',m=x.t==='sell'||x.t==='buy';C=C||xrCalc(x,sv?sv.rate:0);
  return g?[x.pz&&+x.cnt?qFmt(x.cnt)+' عدد':'',(x.pz&&+x.cnt?'وزن کل ':'')+wFmt(C.n)+' گرم',shAyL(x)||(x.ay!=750?'عیار: '+toFa(x.ay):''),shEff(x),/* v61.60: خرید آبشده = وزن ۷۵۰ و هر گرم ۱۸ (عیار روی وزن نه قیمت) */g&&x.cat==='آبشده'&&!x.pul&&m&&C.q?'وزن ۷۵۰: '+wFmt(C.q)+' گرم':'',m?(g&&x.cat==='آبشده'&&!x.pul&&!C.fx?'هر گرم ۱۸: '+fmt(Math.round(C.pg*750/(+x.ay||750)))+' تومان':(x.t==='buy'&&!x.pul?'هر گرم خرید: ':'هر گرم: ')+fmt(C.pg)+' تومان'+(C.fx?' · مبلغ دستی':'')):'',xrAjTx(x,C),C.e&&Math.abs(C.e)!==C.n?(C.q0!=null?'در حساب طلا ':'معادل ')+wFmt(Math.abs(C.e))+' گرم ۱۸':''].filter(Boolean).join(' · ')
    :[qFmt(C.n)+' '+((XA[x.a]||{}).u||''),m?'هر '+((XA[x.a]||{}).u||'واحد')+': '+fmt(C.pg)+' تومان'+(C.fx?' · مبلغ دستی':''):''].filter(Boolean).join(' · ')}
function svTot(){let gold=0,aj=0,pr=0,tax=0,w=0;for(const it of sv.items){const c=itCalc(it,sv.rate,sv.tax);gold+=c.gold;aj+=c.aj;pr+=c.pr;tax+=c.tax;w+=+it.w||0}
  let xs=0,xb=0,ge=0;const xe={};for(const x of sv.xr||[]){const c=xrCalc(x,sv.rate);if(x.t==='sell'||x.t==='out')xs+=c.amount;else xb+=c.amount;if(c.e){if(x.a==='gold')ge+=c.e;else xe[x.a]=Math.round(((xe[x.a]||0)+c.e)*100)/100}}
  const sub=gold+aj+pr+tax,gross=sub+xs,disc=Math.min(+sv.disc||0,Math.max(0,gross)),total=gross-disc-xb,paid=svPaid();
  return{gold,aj,pr,tax,w:Math.round(w*1000)/1000,sub,xs,xb,disc,total,paid,rest:total-paid,ge:Math.round(ge*1000)/1000,xe}}
// v132.4 خواسته صاحب اپ، اجرای همان اجازه روی خود سند
const svCu=()=>sv&&sv.cuId?custs.find(c=>!c.del&&(!c.sys||c.sys==='py')&&String(c.id)===String(sv.cuId)&&cuSeen(c))||null:null;
const svHasG=()=>sv.items.length||(sv.xr||[]).some(x=>x.a==='gold'&&(x.t==='sell'||x.t==='buy')&&!x.pgM);
function vSell(){xaSync();if(!sv){sv=draftLS.get('m_svd',null)||svBlank('')}svFix();hfObserve(sv);glSync();svUsed=goodsUsed();const D=dates(sv.date);
  return `<div class="d6">${typeof svtHTML==='function'?svtHTML():''}
  <div class="d6hd"><button class="d6no" data-act="svCal"><small>${sv.items.length?'فاکتور':'سند'}</small><b><i class="dckl">کد</i>${esc(toFa(svNumber()))}</b>${svCnHTML()}<span>${ic('cal')}${esc(payLab(sv.date)||D.fa)}</span></button><button type="button" class="d6tx${sv.tax?' on':''}" id="svTx" data-act="svTax" aria-pressed="${!!sv.tax}"><i>${ic('check')}</i><span>مالیات</span><small>۱۰٪</small></button>
    ${rateHTML()}</div>
  ${docReviewNotice(docReviewOld())}<div id="svCu">${svCuHTML()}</div>
  <div class="d6q" id="qa">${qaHTML()}</div>
  <div id="dcBox">${dcBar()}</div>
  <div id="drPending">${docReviewPending()}</div>
  <div id="svRows"${render._same?'':' class="first"'}>${svRowsHTML()}</div>
</div>`}
/* v60.5: نرخ طلا: فقط یکی (مظنه یا هر گرم ۱۸) وارد می‌شود و دیگری خودکار حساب می‌شود (×/÷ ۴٫۳۳۱۸) */
/* v61.5: نرخ طلا یک فیلد کوچک بدون کلید: برنامه خودش تشخیص می‌دهد عدد «مظنه» است یا «هر گرم ۱۸» (نسبت ۴٫۳۳۱۸)،
   با مقایسه با نرخ قبلی (یا اگر نرخی نبود، بالای ۶۰ میلیون = مظنه) و دیگری را کوچک زیرش می‌نویسد */
/* v113.0 (صاحب اپ: «هنگام سند زدن پیش‌فرض قیمت هر گرم باشد نه مظنه؛ فاکتور نهایی با مظنه»): هر سند با «هر گرم ۱۸» باز می‌شود؛
   اگر عدد مظنه زده شود همان سند مظنه را نشان می‌دهد (sv.rk)؛ دیگر از سند قبلی به خاطر سپرده نمی‌شود */
const rtK=()=>sv&&sv.rk?sv.rk:'g';
/* v88.7: وقتی نرخ قبلی نیست (اولین سند روی این گوشی)، قیمت لحظه‌ای بازار مرجع تشخیص است؛ مرز ثابت ۶۰ میلیون فقط وقتی هیچ‌کدام نباشد */
/* v89.2: بی‌اینترنت و بی‌نرخ قبلی روی همین گوشی → نرخ تازه‌ترین سند ثبت‌شده (از همگام‌سازی) مرجع است */
const rtDocRef=()=>{let at='',r=0;for(const c of custs){if(c.del)continue;for(const t of c.txs||[]){if(t.del||t.type!=='inv'||!(+t.rate>0))continue;const k=String(t.at||'');if(k>at){at=k;r=+t.rate}}}return r};
const rtRef0=()=>{try{if(GL&&+GL.g18)return +GL.g18}catch(_){}try{return rtDocRef()}catch(_){return 0}};
const rtDetect=(v,ref)=>{if(!v)return rtK();ref=+ref||rtRef0();return ref?(Math.abs(v-ref*MZK)<Math.abs(v-ref)?'mz':'g'):(v>=6e7?'mz':'g')};
function rateHTML(){const k=rtK(),v=k==='mz'?sv.mz:sv.rate;
  return `<label class="d6rate2${sv.rate?'':' need'}" id="svRate"><small id="svRl">${sv.rate?(k==='mz'?'مظنه':'هر گرم ۱۸'):'مظنه یا هر گرم'}</small><input id="svM" class="ltr" inputmode="numeric" value="${v?Number(v).toLocaleString('en-US'):''}" placeholder="" autocomplete="off" enterkeyhint="next"><span class="d6rx" id="svRx">${rateX()}</span>${glRateHTML()}</label>`}
const rateX=()=>sv.rate?(rtK()==='mz'?'هر گرم <b>'+fmt(sv.rate)+'</b>':'مظنه <b>'+fmt(sv.mz)+'</b>'):'دیگری خودکار';
ACT.svTax=()=>{sv.tax=!sv.tax;ls.set('m_tax',sv.tax);svKeep();const b=$('svTx');if(b){b.classList.toggle('on',sv.tax);b.setAttribute('aria-pressed',sv.tax);if(!RM()&&b.animate)b.animate([{transform:'scale(1)'},{transform:'scale(.9)'},{transform:'scale(1.06)'},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.3,1.4,.5,1)'})}svRe();const t=svTot();toast(sv.tax?'مالیات ۱۰٪ روی اجرت و سود'+(t.tax?' · '+fmt(t.tax)+' تومان':''):'مالیات برداشته شد')};
const aSell=()=>`<div id="svFt" class="svgo">${svFtIn()}</div>`;
/* ----- مشتری ----- */
function svCuHTML(){const c=svCu();/* v80.2 (خواسته صاحب اپ): بعد از انتخاب مشتری کارت نام بالای جستجو برداشته شد (نام در سرتیتر هست)؛ «تغییر مشتری» در منوی سرتیتر (svCuMenu). مانده قبلی جمع‌وجور می‌ماند */if(c)return `<div id="svCuB">${svCuBHTML()}</div>`;
  return `<div class="d6pick cbx"><div class="fsearch">${ic('search')}<input id="svQ" type="search" value="${esc(sv.q||'')}" placeholder="مشتری: نام، شماره، کد ملی یا گروه…" autocomplete="off" enterkeyhint="search"></div><div id="svCr">${svCrHTML()}</div></div>`}
/* v61.93 (خواسته صاحب اپ): تا سند ردیفی ندارد، «مانده حساب» داخل کارت مشتری است (نه نوار پایین)؛ با اولین ردیف، نوار پایین برمی‌گردد.
   هر قاب = تسویه همان مانده (مثل نوار پایین) */
function svCuBHTML(){return ''}/* v69.0 (خواسته صاحب اپ): مانده قبلی فقط در کارت پایین سند (قاب‌های نوع‌دار) */
function svCuBSync(){const B=$('svCuB'),h=svCuBHTML();if(B&&B.innerHTML!==h){B.innerHTML=h;const w=B.parentNode;if(w)w.classList.toggle('wb',!!h)}const a=$('act'),g=$('svFt');if(a&&g&&cur==='sell')a.classList.toggle('sv0',!g.innerHTML.trim())}
function svCrHTML(){const q0=clean(sv.q||''),q=nzName(toEn(q0)),A=CU().filter(cuSeen);
  /* v61.93: زدن اول روی جستجو = فهرست آخرین مشتری‌ها با مانده (بدون کیبورد)؛ زدن دوم = تایپ */
  if(!q){if(!svQO)return '';/* v74.1 (خواسته صاحب اپ): همه حساب‌ها (نه فقط ۸ تای آخر)، با شماره مشتری. v75.3: مثل فهرست حساب مشتریان — مانده‌دارها (و در انتظار) بالا، تسویه‌شده‌ها پایین؛ داخل هر دسته تازه‌کارشده‌ها اول */const PW=pendMap();cuWPRe();const zOf=c=>cuZero(cuBal(c))&&!PW.get(String(c.id))&&!(cuWP.get(String(c.id))||0)?1:0;/* v91.3 (خواسته صاحب اپ): حساب‌های بانک در فهرست مشتری‌های سند نمی‌آیند — از زبانه «بانک» باز می‌شوند (با جستجوی نامشان، آخر فهرست) */const R=A.filter(c=>c.grp!=='بانک'&&c.grp!=='قلک').map(c=>[c,zOf(c)]).sort((a,b)=>(a[1]-b[1])||String(b[0].lastAt||b[0].createdAt||'').localeCompare(String(a[0].lastAt||a[0].createdAt||''))).map(x=>x[0]);
    return `<div class="bzsug cbl" role="listbox"><div class="cblh">همه حساب‌ها · ${fmt(R.length)}<small>برای جستجو دوباره بزنید</small></div>${svCuRows(R.slice(0,svCuLim),PW)}${R.length>svCuLim?`<button type="button" class="cumore" data-act="svCuMore">${ic('chev')}<span>${fmt(R.length-svCuLim)} حساب دیگر</span></button>`:''}${cbRow('svCuNew',{},ic('plus'),'افتتاح حساب تازه','اول مشخصات، بعد روی همین سند می‌نشیند','','nw')}</div>`}
  // v133.3 خواسته صاحب اپ، جست‌وجوی حساب برای سند هم کد قلک را بدون مانده می‌آورد.
  cuWPRe();const nq=toEn(q0).replace(/\D/g,''),dOk=pDig(q0),L=A.filter(c=>cuHit(c,q,dOk)||(nq&&String(c.cno)===nq)).sort((a,b)=>(cuJarExact(b,q)-cuJarExact(a,q))||((nq&&String(b.cno)===nq)-(nq&&String(a.cno)===nq))||((a.grp==='بانک')-(b.grp==='بانک'))||(nzName(b.name).startsWith(q)-nzName(a.name).startsWith(q))||String(b.lastAt||'').localeCompare(String(a.lastAt||'')));const LN=L.length;L.length=Math.min(LN,liteCap(LN,60,8));
  const add=!/^\d+$/.test(toEn(q0))&&!A.some(c=>nzName(c.name)===nzName(q0));
  /* v118.7: حساب‌های شبیه (غلط تایپی) زیر نتیجه‌ها */const SM=L.length<6?cuSim(A.filter(c=>c.grp!=='بانک'),q0,8,new Set(L.map(c=>String(c.id)))):[];
  return `<div class="bzsug cbl" role="listbox">${svBkRows(q0)}${svCuRows(L,pendMap())}${SM.length?cuSimH(SM,q0,'cblh')+svCuRows(SM,pendMap()):''}
    ${!cuAddC()?'':cbRow('svCuNew',{},ic('plus'),add?'حساب تازه: «'+esc(q0)+'»':q0&&A.some(c=>nzName(c.name)===nzName(q0))?'حساب جدا برای «'+esc(q0)+'» دیگر (هم‌نام)':'افتتاح حساب تازه',(L.length?'':'مشتری‌ای پیدا نشد · ')+'اول مشخصات، بعد روی همین سند می‌نشیند','','nw')}</div>`}
/* v90.9 (خواسته صاحب اپ: «لیست‌هایی که سرچ مشتری هست باید مثل لیست مشتری‌ها درست باشد که بشود قشنگ جستجو کرد و مانده‌ها را دید»):
   ردیف حساب در جستجوی مشتری سند = همان ردیف صفحه «حساب مشتریان» (cuRowH: شماره در قاب توسی، نام کامل، تلفن و گروه در سطر دوم، قاب‌های مانده).
   فهرست «همه حساب‌ها» ۴۰ تا ۴۰ تا می‌آید (svCuLim)؛ جستجو همیشه همه حساب‌ها را می‌گردد. */
let svCuLim=40;
const svCuRows=(L,PW)=>L.length?`<div class="cuLs svcl"><div class="c6l c6lb cuL">${L.map((c,ri)=>cuRowH(c,cuBal(c),ri,PW,{act:'svCu',sw:false,identity:c.grp==='قلک'})).join('')}</div></div>`:'';
ACT.svCuMore=()=>{liteDone();svCuLim+=120;const r=$('svCr');if(r){const y=r.scrollTop;r.innerHTML=svCrHTML();if(typeof phPaint==='function')phPaint(r);r.scrollTop=y}};
let svQO=0;const cuAvI=c=>c&&c.av?`<img data-ik="${esc(c.av)}" alt="">`:esc(userInit(c?c.name:''));
/* v70.2 (خواسته صاحب اپ): سند تازه اول مشتری می‌خواهد؛ با انتخاب مشتری از فهرست، پنجره «مشخصات مشتری» باز می‌شود
   (بستن = ذخیره خودکار) و بعد فهرست «تشخیص» برای ردیف اول باز می‌شود. حساب تازه: فرم مشخصات قبلاً پر شده، مستقیم «تشخیص». */
function svPick(id,o){if(id&&!cuSeen(custs.find(c=>String(c.id)===String(id))))return toast('این حساب برای شما باز نیست',true);o=o||{};svQO=0;sv.cuId=id;sv.q='';svKeep();if(cur!=='sell')go('sell');else{$('svCu').innerHTML=svCuHTML();svCnPaint();svRe()}
  const dk=()=>{if(cur!=='sell'||!sv||!svCu()||svRows())return;const q=$('qa');if(q&&typeof qaRe==='function'&&!document.querySelector('.dkbox'))qaRe();setTimeout(()=>{if(typeof dkShow==='function')dkShow()},60)};
  if(o.form&&can('debt')){setTimeout(()=>{if(cur!=='sell')return;sheetAfter=dk;ACT.cuEdit({id})},140)}else if(o.dk)setTimeout(dk,160);const e=document.querySelector('.d6cu');if(e)e.classList.add('pop');setTimeout(()=>{const f=sv&&!sv.rate&&svHasG()?$('svM'):null;if(f&&cur==='sell'&&$('ov').classList.contains('hide'))f.focus()},60)}
ACT.svCu=d=>svPick(d.id,{form:1});
ACT.svCuMenu=(d,e)=>{const c=svCu();if(!c)return;const b=e&&e.target.closest('[data-act]');popMenu(b,[['cuEdit',ic('edit'),'ویرایش مشخصات مشتری',{id:c.id}],...(sv.fixCu?[]:[['svCuX',ic('users'),'تغییر مشتری سند',{}]])])};
ACT.svCuX=()=>{sv.cuId='';sv.pays=sv.pays.filter(p=>p.m!=='cust');svKeep();svQO=1;render();/* سرتیتر هم بی‌مشتری شود */setTimeout(()=>{const q=$('svQ');if(q)q.focus()},120)};
ACT.svCuNew=()=>{cuRet='sell';cuTypeOpen({name:clean(sv.q||'')},sv.q?'cuP':'cuN')};/* v75.4: اول نوع حساب */
ACT.svCal=()=>openCal(sv.date,iso=>{sv.date=iso;svKeep();closeSheet();render()});
/* ----- ردیف تازه: یک جستجو برای همه چیز (مثل «شرح» در کیمیا) ----- */
let svUsed={};
const cbRow=(act,data,av,b,sub,v,cls)=>`<button type="button" class="bzsr${cls?' '+cls:''}" data-act="${act}"${Object.entries(data).map(([k,x])=>` data-${k}="${esc(x)}"`).join('')}><span class="av">${av}</span><span class="tx"><b>${b}</b><small>${sub}</small></span>${v?`<span class="cbv">${v}</span>`:''}</button>`;
function goodsUsed(){const u={};for(const c of custs)if(!c.del)for(const t of c.txs||[])if(t.type==='inv'&&!t.del)for(const i of t.items||[])u[i.k]=(u[i.k]||0)+1;return u}
// v130.9 خواسته صاحب اپ: پیش از انتخاب کالا اجرت از ردیف قبل یا حافظه گوشی به فرم تازه منتقل نشود.
function qaBlank(){return{k:'',q:'',w:'',ay:750,ajP:'',ajT:'',pp:PROFIT_DEF(),p:null,x:null,i:null}}
const pAmt=p=>+p.amount||0,svPaid=skip=>sv.pays.reduce((s,p,i)=>i===skip?s:s+pAmt(p),0);
// v133.5 خواسته صاحب اپ، تخفیف دریافتی بعد از همهٔ روش‌های تسویه؛ شمارهٔ اصلی برای ویرایش، رسید و حذف حفظ می‌شود.
const pyIsDiscount=p=>p.m==='off'||(p.m==='adj'&&p.why==='تخفیف');
function eachDocPay(pays,add,otherRows){
  const discounts=[];
  (pays||[]).forEach((p,i)=>{
    if(pAmt(p)>0&&pyIsDiscount(p))discounts.push(i);
    else add(p,i)
  });
  if(otherRows)otherRows();
  discounts.forEach(i=>add(pays[i],i))
}
function orderedDocPays(pays){
  const rows=[];
  eachDocPay(pays,p=>rows.push(p));
  return rows
}
const srcName=id=>{const s=sources.find(z=>String(z.id)===String(id));return s?s.name:''};
// v138.4 خواسته صاحب اپ، کشیدن کارت ما روی پایانهٔ مشتری برداشت از حساب ماست. فقط دریافت‌های مغازه وارد سند کارتخوان روز می‌شوند.
const POS_PAY='کارتخوان مشتری';
const payOnCustomerPos=p=>p?.m==='hav'&&p.why===POS_PAY&&(p.dir==='out'||+p.amount<0);
function pyLab(p,long){const ch=p.chId&&custs.find(z=>String(z.id)===String(p.chId)),acc=p.bk?(p.cuName||((CU().find(z=>String(z.id)===String(p.cuId))||{}).name)||''):p.srcId!=null?srcName(p.srcId):ch?ch.name:'',out=pAmt(p)<0,nm=p.cuName||((p.cuId&&custs.find(z=>String(z.id)===String(p.cuId)))||{}).name||'';
  switch(p.m){case 'chk':return chkLab(p,long);case 'cash':return out?'پرداخت نقد':'دریافت نقد';case 'pos':return 'کارتخوان'+(acc?' · '+acc:'');case 'hav':return (payOnCustomerPos(p)?POS_PAY:out?'پرداخت حواله':'دریافت حواله')+(acc?' · '+acc:'');
    case 'gold':return 'طلای مشتری · '+wFmt(p.w)+' گرم'+(long?' عیار '+toFa(p.ay||750):'');case 'dep':return long?'حواله به «'+depName(p)+'»':'حواله · '+depName(p);case 'cust':return (out?'حواله از ':'حواله به ')+(long?'حساب «'+nm+'»':nm);/* v75.1: در ردیف کوتاه — جهت را برچسب دریافت/پرداخت و رنگ می‌گوید، نام کامل دیده شود */case 'nm':return (out?'حواله از «':'حواله به «')+(p.cuName||'')+'» · دستی';case 'off':return out?'پرداخت تخفیف':'دریافت تخفیف';case 'adj':return (out?'کسر':'اضافه')+(p.why?' · '+p.why:'');case 'bkx':return bkxLab(p)+(p.why?' · '+p.why:'');case 'blg':return p.lab||'سند بانکی قبلی';case 'lnk':return lnkLab(p)+(p.why?' · '+p.why:'');case 'dls':return p.nm?'واریز به «'+p.nm+'»':'لیست واریز «'+(p.src||'')+'» · '+toFa(p.n||0)+' واریزی';case 'prev':return 'مانده قبلی تومان · '+(out?'طلبکاریم':'بدهکاریم');case 'wd':return p.nm?'تسویه از «'+p.nm+'» · '+(wdSetDoc(p)||'روی واریزی')+(p.w?' · در انتظار تأیید':''):(out?'پرداخت حواله از «':'دریافت حواله از «')+(p.src||'بانک')+'»';default:return (PM[p.m]||{}).t||''}}
const numV=(v,dec)=>v===''||v==null||(!dec&&!+v)?'':dec?esc(v):Number(v).toLocaleString('en-US');
const cell=(id,lab,val,o={})=>`<label class="d6c${o.cls?' '+o.cls:''}"><small>${lab}</small><input id="${id}" class="ltr" inputmode="${o.im||'decimal'}" value="${val}" placeholder="${o.ph||''}" autocomplete="off" enterkeyhint="done"${o.ro?' readonly':''}></label>`;
function qaHTML(){const a=sv.qa;/* v70.2: تا مشتری انتخاب نشده، «تشخیص» بسته است (سند بدون مشتری ثبت نمی‌شود) */if(!svCu()&&!svRows()&&!a.pv&&!a.p&&!a.x&&!a.k)return `<div class="dkwait">${ic('user')}<span><b>اول مشتری سند را انتخاب کنید</b><small>بعد از انتخاب، فهرست «تشخیص» برای ردیف اول باز می‌شود</small></span></div>`;if(a.pv)return stHTML();if(a.p&&a.p.m!=='disc'&&a.p.m!=='gold'||a.x||a.k)return stHTML();/* v61.6: همه ردیف‌ها پله‌به‌پله */if(a.p)return pyHTML();if(a.x)return xrHTML();
  if(!a.k)return dkHTML();
  const ed=a.i!=null;
  if(a.ab)return `<div class="d6qh"><b><span class="d6ti gd">${ic('coin')}</span>${ed?'آبشده':'فروش › آبشده'}</b><button class="lnk" data-act="${ed?'qaX':'qaK'}" data-k="">${ed?'بستن':'تغییر'}</button></div>
  <div class="d6g">${cell('qW','وزن آبشده (گرم)',numV(a.w,1),{ph:'0.000',cls:'w'})}${cell('qY','عیار',esc(a.ay||750),{im:'numeric'})}<div class="d6c ro"><small>وزن ۷۵۰</small><b id="qW7">—</b></div>${cell('qS','سود ٪',numV(a.pp,1),{ph:'۰٫۵ تا ۱'})}<label class="d6c"><small>کد آزمایشگاه</small><input id="qL" class="ltr" value="${esc(a.lab||'')}" autocomplete="off" enterkeyhint="next"></label><label class="d6c"><small>شماره انگ</small><input id="qN" class="ltr" inputmode="numeric" value="${esc(a.ang||'')}" autocomplete="off" enterkeyhint="done"></label></div>
  <div class="d6br" id="qB"></div>
  <div class="d6qf">${ed?`<button class="qago red" data-act="qaDel" aria-label="حذف">${ic('trash')}</button>`:''}<button class="qago" data-act="qaAdd">${ic(ed?'check':'plus')} ${ed?'ذخیره':'افزودن'}</button></div>`;
  return `<div class="d6qh"><b><span class="d6ti gd">${ic('ring')}</span>${esc(a.k)}</b><button class="lnk" data-act="${ed?'qaX':'qaK'}" data-k="">${ed?'بستن':'تغییر'}</button></div>
  <div class="d6g">${cell('qW','وزن (گرم)',numV(a.w,1),{ph:'0.000',cls:'w'})}${cell('qY','عیار',esc(a.ay||750),{im:'numeric'})}${cell('qJ','اجرت ٪',numV(a.ajP,1),{ph:'۰'})}${cell('qJT','اجرت تومانی',numV(a.ajT),{im:'numeric',ph:'۰'})}${cell('qS','سود ٪',numV(a.pp,1),{ph:'۰'})}<div class="d6c ro"><small>هر گرم این عیار</small><b id="qPg">—</b></div></div>
  <div class="d6br" id="qB"></div>
  <div class="d6qf">${ed?`<button class="qago red" data-act="qaDel" aria-label="حذف">${ic('trash')}</button>`:''}<button class="qago" data-act="qaAdd">${ic(ed?'check':'plus')} ${ed?'ذخیره':'افزودن'}</button></div>`}
function qaRead(){const a=sv.qa,g=id=>{const e=$(id);return e?e.value:undefined};if($('stI')&&typeof stRead==='function')stRead();if($('qW'))a.w=decIn(g('qW'));if($('qY'))a.ay=+decIn(g('qY'))||'';if($('qJ'))a.ajP=decIn(g('qJ'));if($('qJT'))a.ajT=num(g('qJT'));if($('qS'))a.pp=decIn(g('qS'));if($('qL'))a.lab=clean(g('qL'));if($('qN'))a.ang=clean(g('qN'));if($('qK'))a.q=g('qK');if(a.p)pyRead();if(a.x)xrRead()}

// v131.0 خواسته صاحب اپ: هیچ سابقه یا تنظیم کالایی مجوز پرکردن ردیف تازه نیست.
function qaNewCharges(a){
  Object.assign(a,{ajP:'',ajT:'',pp:PROFIT_DEF(),ppT:'',amT:''});
  for(const key of ['ppEach','ppUnit','ajEach','ajLegacy','ajG','amB','amN0','lf','fb','fs','mzE'])delete a[key]
}
// v132.6 خواسته صاحب اپ، انتقال تابع همان ردیف است و مبلغ مستقل می‌ماند
const qaIt=a=>({...(a.stockLot?{stockLot:a.stockLot}:{}),...scrapFields(a),...(+a.mz?{mz:+a.mz}:{}),...(+a.mz&&+a.mzE&&Math.abs(a.mzE-a.mz)<=8?{mzE:+a.mzE}:{}),k:a.k,w:parseFloat(a.w)||0,ay:+a.ay||750,ajP:a.ab?0:parseFloat(a.ajP)||0,...(a.ab?{ajT:0}:ajFields(a)),pp:parseFloat(a.pp)||0,...(!a.ab&&(+a.ppT>0||a.ppEach)?ppFields(a):{}),...(a.pz?{pz:1,cnt:+a.cnt||0}:(+a.cnt>0?{cnt:+a.cnt}:{})),...(Array.isArray(a.imgs)&&a.imgs.length?{imgs:a.imgs.slice(),img:a.imgs[0]}:{}),...(+a.amT>0?{amT:Math.round(+a.amT),...(a.amN0?{amF:1}:{amN:1})}:{}),...(clean(a.ds||'')?{ds:clean(a.ds)}:{}),...(a.ab?{ab:1,...invLabContact(a),lab:a.lab||'',ang:a.ang||'',...(a.sh?{sh:a.sh,...(a.sht?{sht:a.sht}:{})}:{}),...(a.pc?{pc:a.pc}:{})}:{}),...(a.bc?{bc:a.bc}:{}),...(a.amn?{amn:{...a.amn}}:{})});
function qaCalc(){const B=$('qB');if(!B)return;qaRead();const a=sv.qa;if(a.p){pyHint();return}if(a.x){xrHint();return}const it=qaIt(a),c=itCalc(it,sv.rate,sv.tax),pg=$('qPg'),w7=$('qW7');if(w7)w7.textContent=it.w?wFmt(Math.round(it.w*it.ay/750*1000)/1000)+' گرم':'—';if(pg)pg.textContent=sv.rate?fmt(Math.round(sv.rate*it.ay/750)):'—';
  B.innerHTML=!sv.rate?'<small>مظنه یا نرخ گرم را بالای سند بزنید</small>':!it.w?'<small>وزن را بزنید</small>':`<button type="button" class="d6bt" data-act="qaBrk"><span>مبلغ این کالا</span><b>${fmt(c.tot)}</b><i>جزئیات ${ic('back').replace('class="i"','class="i flip"')}</i></button>`}
/* v60.8: جزئیات طلا/اجرت/سود پنهان؛ با زدن (یا نگه داشتن) روی مبلغ، در یک حباب کوچک مثل پیام نشان داده می‌شود */
const brkRows=(L,t)=>`<div class="bubt">${t}</div>${L.filter(Boolean).map(([l,v,c])=>`<div class="bubr${c?' '+c:''}"><span>${l}</span><b>${v}</b></div>`).join('')}`;
function bubble(el,html){bubClose();if(!el)return;const b=document.createElement('div');b.className='bub';b.setAttribute('role','dialog');b.innerHTML=html;document.body.appendChild(b);
  const r=el.getBoundingClientRect(),W=Math.min(300,innerWidth-24);b.style.width=W+'px';const x=Math.max(12,Math.min(innerWidth-W-12,r.left+r.width/2-W/2));b.style.left=x+'px';
  const h=b.offsetHeight,up=r.top-h-12>60;b.style.top=(up?r.top-h-10:r.bottom+10)+'px';b.classList.add(up?'up':'dn');b.style.setProperty('--ax',(r.left+r.width/2-x)+'px');
  try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}setTimeout(()=>{document.addEventListener('pointerdown',bubOut,true);addEventListener('scroll',bubClose,true)},0)}
function bubOut(e){if(!e.target.closest('.bub'))bubClose()}
function bubClose(){document.removeEventListener('pointerdown',bubOut,true);removeEventListener('scroll',bubClose,true);document.querySelectorAll('.bub').forEach(b=>{b.classList.add('out');setTimeout(()=>b.remove(),180)})}
ACT.qaBrk=(d,el)=>{qaRead();const it=qaIt(sv.qa),c=itCalc(it,sv.rate,sv.tax);bubble(document.querySelector('.d6bt'),brkRows([['طلا · '+wFmt(it.w)+' گرم',fmt(c.gold)],['اجرت',fmt(c.aj)],['سود',fmt(c.pr)],c.tax?['مالیات',fmt(c.tax)]:null,['مبلغ',fmt(c.tot),'t']],esc(it.k)))};
/* v61.18–v61.45 نوار مانده‌ها و پنل بازشونده برداشته شد (v61.46: کارت تسویه، svFtIn) */
const bpRise=(root,sel)=>{if(RM()||!root)return;root.querySelectorAll(sel).forEach((el,i)=>el.animate&&el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:300,delay:40+i*35,easing:'cubic-bezier(.2,.9,.25,1)',fill:'backwards'}))};
/* در سند: رنگ و نوشته از دید مغازه — طلبکاریم (مشتری به ما بدهکار) قرمز، بدهکاریم (ما به مشتری) آبی */
const ourLab=v=>!v?'تسویه':v<0?'طلبکاریم':'بدهکاریم';
/* عیار و عددها: با زدن روی کادر، کل عدد انتخاب می‌شود و با تایپ جایگزین */
const selOnFocus=el=>{if(el&&!el.readOnly)el.addEventListener('focus',()=>setTimeout(()=>{try{el.select()}catch(e){}},0))};
function qaBind(){const K=$('qK'),a=sv.qa,keep=()=>{qaRead();svKeep()};try{qfTop()}catch(e){}
  if($('qa')&&$('qa').querySelector('.stw')){stBind();return}
  if(a.p){pyBind();return}if(a.x){xrBind();return}
  /* v61.2: فهرست تشخیص/نوع با لمس فیلد باز و با ترک آن (اگر خالی است) بسته می‌شود */
  if(K&&!a.k){const B=K.closest('.dkbox');if(B){if(a.d==='in'||a.d==='out')pxManualTouch(B,'[data-act=dkF][data-id="h:g"]'+(dkBk()?'':',[data-act=dkF][data-id="m:cust"]'+(a.d==='in'?',[data-act=dkF][data-id="j:adj"]':'')));K.onfocus=()=>{dkOpen=true;B.classList.add('open')};K.onblur=null}}
  /* v61.59: فهرست باز → زدن = کیبورد؛ فهرست بسته → زدن = باز شدن فهرست (kb2 در 15j) */
  if(K){const B=K.closest('.dkbox');kb2(K,()=>!!(B&&B.classList.contains('open')),()=>dkShow())}
  /* v90.9 (گزارش صاحب اپ با ویدیو: «لگ هنگام وارد کردن کالای جدید»): با هر حرف کل فهرست دوباره ساخته می‌شد و ردیف‌ها (از جمله «کالای تازه …») هر بار انیمیشن ورود را
     از اول می‌رفتند (محو و ظاهر شدن پشت هم) و سند هم با هر حرف در حافظه گوشی نوشته می‌شد. حالا فهرست همان لحظه و بدون انیمیشن عوض می‌شود (کلاس noan) و ذخیره پیش‌نویس با مکث */
  if(K){const current=docFormGuard();K.oninput=()=>{a.q=K.value;const r=$('qKs');docSearchPaint(K,r,()=>{if(!current())return;const y=(r.firstElementChild||{}).scrollTop||0;r.innerHTML=dkList();const l=r.firstElementChild;if(l){l.classList.add('noan');l.scrollTop=y}});clearTimeout(K._t);K._t=setTimeout(svKeep,350)};
    K.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();a.q=K.value;const r=$('qKs');if(r){K._docPaint=null;r.inert=false;r.innerHTML=dkList()}const f=document.querySelector('#qKs [data-act]');if(f)ACT[f.dataset.act]({...f.dataset})}};
    const KS=$('qKs');if(KS)KS.onpointerdown=e=>{if(e.target.closest('button'))e.preventDefault()}}
  const ent=e=>{if(e.key==='Enter'){e.preventDefault();ACT.qaAdd()}};
  ['qL','qN'].forEach(id=>{const el=$(id);if(el){el.oninput=keep;el.onkeydown=ent}});[['qW','d'],['qY','d'],['qJ','d'],['qJT','n'],['qS','d']].forEach(([id,k])=>{const el=$(id);if(!el)return;selOnFocus(el);el.onkeydown=ent;el.oninput=()=>{if(k==='d')el.value=decIn(el.value);else if(k==='i')el.value=toEn(el.value).replace(/\D/g,'').slice(0,3);else{const v=num(el.value);el.value=v?v.toLocaleString('en-US'):''}keep();qaCalc()}});
  qaCalc()}
/* v61.61: جهت حرکت پنجره ورود ردیف — 'bw' برگشت (از راست می‌آید)، بقیه جلو (از چپ) */
let qaDir='';
/* v61.95 (خواسته صاحب اپ): در ورود سند کیبورد پایین نمی‌رود — اگر پیش از تازه‌سازی پنجره ردیف فیلدی فعال بود (کیبورد باز)،
   همان لحظه (هم‌زمان با لمس؛ آیفون فوکوسِ دیرتر را نادیده می‌گیرد) فیلد مناسب پنجره تازه فوکوس می‌گیرد: پله ← فیلد پله، تشخیص ← جستجوی تشخیص با فهرست باز */
const qaKbOn=()=>{const q=$('qa'),a=document.activeElement;return !!(q&&a&&q.contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&a.type!=='file'&&!a.readOnly)};
function qaKbKeep(){const q=$('qa');if(!q)return;const I=$('stI');if(I&&!I.readOnly){try{I.focus({preventScroll:true})}catch(_){I.focus()}return}
  const K=$('qK');if(K){dkShow();K.readOnly=false;try{K.focus({preventScroll:true})}catch(_){K.focus()}return}
  const F=[...q.querySelectorAll('input:not([type=file]):not(.stkb),textarea')].find(x=>!x.readOnly&&!x.disabled&&x.offsetParent);if(F)try{F.focus({preventScroll:true})}catch(_){F.focus()}}
const qaRe=f=>{const q=$('qa');if(!q)return;const dir=qaDir,kb=qaKbOn();qaDir='';q.innerHTML=qaHTML();qaBind();/* v61.57: جستجوی تشخیص/کالا خودکار فوکوس نمی‌گیرد (کیبورد فقط با زدن دوم) — مگر کیبورد از قبل باز بوده (v61.95) */const e=f&&f!=='qK'&&$(f);if(e)e.focus({preventScroll:false});else if(kb)qaKbKeep();q.classList.remove('swap','bw');/* v128.0 خواسته صاحب اپ: باز شدن ابری انیمیشن جدا و بدون چیدمان تکراری دارد */if(!q.classList.contains('dkEntering')){void q.offsetWidth;q.classList.add('swap');if(dir==='bw')q.classList.add('bw')}if(typeof qaPin==='function')qaPin()};
/* v92.9: بعد از افزودن، پنجره بسته می‌شود (کیبورد هم) و صفحه تا ردیف تازه می‌رود — دیگر فهرست تشخیص خودش دوباره باز نمی‌شود */const qaDone=()=>{
  // v135.3 خواسته صاحب اپ، افزودن موقت هرگز در پس‌زمینه ثبت نشود
  if(docRowPass?.a===sv.qa)sv.reviewHold=1;
  // v61.2: بعد از افزودن، فهرست تشخیص بسته می‌ماند تا ردیف‌ها دیده شوند
  const K=new Set([...document.querySelectorAll('#svRows [data-fk]')].map(e=>e.dataset.fk));{const q=$('qa'),ae=document.activeElement;if(q&&ae&&q.contains(ae)&&ae.blur)ae.blur()}dkOpen=false;sv.qa=qaBlank();svKeep();qaRe();svRe();if(typeof qaAfter==='function')qaAfter(K)};
// v135.1 خواسته صاحب اپ، فرم هر کالا یا عملیات با مشخصات جدا باز شود.
ACT.qaK=d=>{qaRead();const a=sv.qa={...qaBlank(),d:'sell'};a.k=d.k?clean(d.k):'';a.i=null;if(a.ab||a.k)Object.assign(a,{ab:0,lab:'',ang:'',mz:'',mzk:'',ay:750,pz:0,cnt:'',imgs:[],img:'',bc:''});qaNewCharges(a);a.ajEach=ajByCount(a);
  /* v134.1 خواسته صاحب اپ، انتخاب از انبار فهرست تعاریف کالا را تغییر نمی‌دهد. */if(a.k&&!d.fromStock)addGoods(a.k);a.q='';svKeep();qaRe(a.k?'qW':'qK')};
ACT.qaAdd=()=>{qaRead();const a=sv.qa;if(!docRowOK('it',a)||!stMeasureOK())return;if(!a.k){toast('کالا را انتخاب کنید',true);dkShow();return}if(a.ay!=null&&!ayValid(a.ay)){toast(ayMsg,true);return}const feeErr=!a.ab&&ajInputError(a);if(feeErr)return toast(feeErr,true);const lotError=saleLotError(a);if(lotError)return toast(lotError,true);const it0=qaIt(a);if(a.ab&&a.pc){const limit=stPcN(a);if(limit.need()){toast(limit.msg,true);return}}if(!it0.w){toast('وزن را بزنید',true);fcs('qW');return}
  /* v90.9: ضرر، سود صفر، زیر فی خرید، نرخ پرت — پنجره خطا پیش از نشستن ردیف (15zz-warn) */
  if(warnGate('it|'+JSON.stringify(it0),itWarn(it0),()=>ACT.qaAdd()))return;
  /* v112.6: ردیف تازه فروش کالا بی‌عکس ثبت نمی‌شود (15zz-zzzh) */
  /* v120.4: بخش‌ها و کاربرها از تنظیم «عکس اجباری سند» (15zz-zzzh) */if(bphGate(a,'it'))return;labLearn(a);
  const old=a.i!=null?sv.items[a.i]:null,it={...it0,cat:it0.ab?'آبشده':old&&old.cat?old.cat:GK.includes(a.k)?a.k:'نو',n:old?old.n||'':''};
  // v133.8 خواسته صاحب اپ، ویرایش فقط مقادیر کالا را تغییر می‌دهد.
  if(a.i!=null){Object.assign(it,rowOrigin(old));sv.items[a.i]=it;svAdd=a.i}else{sv.items.push(it);svAdd=sv.items.length-1;svUsed[it.k]=(svUsed[it.k]||0)+1}const ay=it.ay;qaDone();sv.qa.ay=ay};
ACT.qaDel=()=>docRowRemove('it',sv.qa);
ACT.svItEdit=d=>{const it=sv.items[+d.i];if(!it)return;qaRead();const J=ajPT(it);sv.qa={...qaBlank(),...(it.scrap?{scrap:{...it.scrap}}:{}),stockLot:it.stockLot,mz:it.mz||'',mzE:it.mzE||'',k:it.k,w:String(it.w),ay:it.ay||750,ajP:J.P||'',...ajEditFields(it,J.T),pp:it.pp,...ppEditFields(it),amT:it.amT||'',amN0:it.amF||(+it.amT&&!it.amN)?1:0,pz:it.pz?1:0,cnt:it.cnt||'',imgs:xrPh(it),ds:dsOf(it),bc:it.bc||'',i:+d.i,...(it.amn?{amn:{...it.amn}}:{}),...(it.ab?{ab:1,...invLabContact(it),lab:it.lab||'',ang:it.ang||'',sh:it.sh||0,sht:it.sht,pc:it.pc||''}:{})};docRowPin('it',sv.qa.i);svKeep();qaRe('qW');const q=$('qa');if(q)q.scrollIntoView({behavior:'smooth',block:'center'})};
/* ----- ردیف طلا / سکه / ارز ----- */
// v139.4 خواسته صاحب اپ، ردیف تازهٔ پولی در ویرایش سند با نرخ تازهٔ هر گرم باز شود.
// نرخ سرسند، ردیف قبلی و انتخاب دستی در این ویرایش دست‌نخورده می‌مانند.
const pulEditRow=x=>!!(sv?.edit&&x?.a==='gold'&&x.pul&&!x.cat&&(x.t==='sell'||x.t==='buy'));
const pulFreshGram=()=>glOk()&&!GL.err&&Number.isFinite(Date.parse(GL.at))&&!glOld()&&Number.isSafeInteger(+GL.g18)&&+GL.g18>0?+GL.g18:0;
function pulStartRate(x){
  if(!pulEditRow(x)||sv.rk||x.i!=null||x.pgM||+x.mz||+x.amT)return;
  const g=pulFreshGram();
  if(g&&g!==+sv.rate){x.mz=mzOf(g);x.mzE=g*MZK}
}
const xrStart=x=>{qaRead();pulStartRate(x);if(xrAjOn(x))x.ajEach=ajByCount(x);/* v106.2: «پرداخت/دریافت طلا» از تسویه = فهرست همان کار؛ ردیف طلایی که از آن فهرست انتخاب شود وزنش = مانده طلا (فقط یک بار) */const gw=sv.qa.gw;if(gw&&x.i==null){sv.qa.gw=null;if(x&&x.a==='gold'&&!x.pul&&x.t===gw.d&&!x.sh&&!(+x.w)&&gw.w>0)x.w=String(gw.w)}sv.qa={...qaBlank(),d:x.i!=null?dkOfX(x):x.fd||dkOfX(x),x};docRowPin('xr',x.i);svKeep();qaRe()};
function xrHTML(){const x=sv.qa.x,g=x.a==='gold',m=x.t==='sell'||x.t==='buy',ed=x.i!=null,C=xrCalc(x,sv.rate),fl=x.fl||'';
  /* v61: پنجره از «تشخیص» باز شده → فقط همان نوع جنس، بدون انتخاب دوباره فروش/خرید/دریافت/تحویل */
  const KL=fl==='coin'?COINS():fl==='fx'?FXS():fl==='gold'||fl==='one'?[]:['gold',...Object.keys(XA).filter(k=>XA[k].k!=='o')];
  const ttl=fl?esc((x.fd==='swap'?'تعویض':x.fd==='ret'?'مرجوعی':dkT(x.fd||({sell:'sell',buy:'buy',in:'in',out:'out'})[x.t]))+(x.fd==='swap'||x.fd==='ret'?' · طلای مشتری':' › '+(g?(x.pul?(x.cat==='قلک'?'قلک':'پولی'):x.cat||'طلا'):(XA[x.a]||{}).t||''))):esc(xrLab(x));
  const kinds=KL.map(k=>`<button class="${x.a===k?'on':''}" data-act="xrA" data-a="${k}">${k==='gold'?'طلا':esc(XA[k].s)}</button>`).join('');
  return `<div class="d6qh"><b><span class="d6ti x-${esc(x.t)}">${ic(g?'coin':(XA[x.a]||{}).k==='f'?'usd':'coin')}</span>${ttl}</b><button class="lnk" data-act="qaX">${ed?'بستن':'انصراف'}</button></div>
  ${KL.length>1?`<div class="d6kd">${kinds}</div>`:''}
  ${fl?'':`<div class="seg2 d6seg">${Object.entries(XT).map(([k,t])=>`<button class="${x.t===k?'on':''}" data-act="xrT" data-t="${k}">${t}</button>`).join('')}</div>`}
  ${m&&(!fl||x.pul)?`<label class="d6sw"><input type="checkbox" id="xrP"${x.pul?' checked':''}><span class="tgx"></span><span><b>پولی</b><small>${x.pul?(x.t==='sell'?'جنس تحویل نمی‌شود؛ مشتری مبلغ را بدهکار و جنس را طلبکار می‌شود':'جنس تحویل گرفته نمی‌شود؛ مشتری مبلغ را طلبکار و جنس را بدهکار می‌شود'):'جنس همین الان جابه‌جا می‌شود'}</small></span></label>`:''}
  <div class="d6g">${g?cell('xrW','وزن (گرم)',numV(x.w,1),{ph:'0.000',cls:'w'})+cell('xrY','عیار',esc(x.ay||750),{im:'numeric'}):cell('xrQ','تعداد / مقدار ('+esc(XA[x.a]?.u||'عدد')+')',numV(x.q,1),{ph:'۰',cls:'w'})}
    ${m?cell('xrG',g?'هر گرم'+(x.pgM?' (دستی)':''):'نرخ هر '+esc(XA[x.a]?.u||'عدد'),C.pg?Number(C.pg).toLocaleString('en-US'):'',{im:'numeric',ph:'تومان'})+`<div class="d6c ro"><small>مبلغ</small><b id="xrA">${C.amount?fmt(C.amount):'—'}</b></div>`:''}</div>
  ${g&&m&&x.pgM?`<button class="lnk d6rs" data-act="xrPgR">برگشت به نرخ مظنه</button>`:''}
  ${g&&(x.cat==='آبشده'||x.lab||x.ang)?`<div class="d6g"><label class="d6c"><small>کد آزمایشگاه</small><input id="xrL" class="ltr" value="${esc(x.lab||'')}" autocomplete="off"></label><label class="d6c"><small>شماره انگ</small><input id="xrN" class="ltr" inputmode="numeric" value="${esc(x.ang||'')}" autocomplete="off"></label></div>`:''}
  ${!g&&XA[x.a]&&XA[x.a].k==='c'?`<div class="xrph${x.img?' on':''}"><span class="xrpi" id="xrFi">${x.img?'':ic('cam')}</span><span><b>${x.img?'عکس سکه ✓':'عکس سکه'}</b><small>${x.img?'برای عوض کردن، دوربین یا گالری':'اختیاری · دوربین یا گالری'}</small></span>${phPair(null,{cls:'sm',attr:'data-xrf="1"',multi:false})}</div>`:''}
  ${g&&!x.pul&&!fl?`<div class="d6cat"><small>${x.t==='buy'||x.t==='in'?'اضافه شود به موجودی':'کم شود از موجودی'}</small><div class="gks">${GK.map(k=>`<button class="tch${(x.cat||'متفرقه')===k?' on':''}" data-act="xrCat" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div></div>`:''}
  <div class="d6br" id="qB"></div>
  <div class="d6qf">${ed&&!buyRowLocked("xr",sv.qa.x?.i)?`<button class="qago red" data-act="xrDel" aria-label="حذف">${ic('trash')}</button>`:''}<button class="qago" data-act="xrSave">${ic('check')} ${ed?'ذخیره':'افزودن'}</button></div>`}
function xrRead(){const x=sv.qa.x,g=id=>{const e=$(id);return e?e.value:undefined};if(!x)return;if($('xrW'))x.w=decIn(g('xrW'));if($('xrQ'))x.q=decIn(g('xrQ'));if($('xrY'))x.ay=+decIn(g('xrY'))||'';if($('xrP'))x.pul=$('xrP').checked;if($('xrL'))x.lab=clean(g('xrL'));if($('xrN'))x.ang=clean(g('xrN'));
  if($('xrG')){const v=num(g('xrG'));if(x.a==='gold'){const auto=Math.round((+sv.rate||0)*(+x.ay||750)/750);if(v&&v!==auto&&document.activeElement===$('xrG')){x.pgM=true;x.pg=v}else if(x.pgM)x.pg=v}else x.pg=v}}
function xrHint(){const B=$('qB'),x=sv.qa.x;if(!B||!x)return;const C=xrCalc(x,sv.rate),A=$('xrA');if(A)A.textContent=C.amount?fmt(C.amount):'—';const G=$('xrG');if(G&&document.activeElement!==G&&x.a==='gold'&&!x.pgM)G.value=C.pg?C.pg.toLocaleString('en-US'):'';
  const u=x.a==='gold'?'گرم':(XA[x.a]||{}).u,qv=x.a==='gold'?wFmt(Math.abs(C.e)):qFmt(Math.abs(C.e)),R=xrR(x,C.amount),P=[];
  if(R)P.push(`مشتری <b>${fmt(Math.abs(R))}</b> تومان ${R<0?'بدهکار':'طلبکار'}`);if(C.e)P.push(`<b>${qv}</b> ${u}${x.a==='gold'&&x.ay!=750?' (۱۸ عیار)':''} ${C.e<0?'بدهکار':'طلبکار'}`);
  B.innerHTML=!C.n?'<small>'+(x.a==='gold'?'وزن را بزنید':'تعداد را بزنید')+'</small>':P.length?'<span class="t">'+P.join(' · ')+'</span>':'<small>فقط موجودی مغازه عوض می‌شود</small>'}
function xrBind(){const x=sv.qa.x,keep=()=>{xrRead();svKeep();xrHint()},ent=e=>{if(e.key==='Enter'){e.preventDefault();ACT.xrSave()}};
  [['xrW','d'],['xrQ','d'],['xrY','d'],['xrG','n']].forEach(([id,k])=>{const el=$(id);if(!el)return;selOnFocus(el);el.onkeydown=ent;el.oninput=()=>{if(k==='d')el.value=decIn(el.value);else if(k==='i')el.value=toEn(el.value).replace(/\D/g,'').slice(0,3);else{const v=num(el.value);el.value=v?v.toLocaleString('en-US'):''}keep()}});
  const P=$('xrP');if(P)P.onchange=()=>{const was=!P.checked;if(x.a==='gold'&&+x.ay===xrAy(x.t,was)){x.ay=xrAy(x.t,P.checked);const Y=$('xrY');if(Y)Y.value=x.ay}xrRead();sv.qa.choice=docChoice(sv.qa);svKeep();qaRe()};xrHint();
  ['xrL','xrN'].forEach(id=>{const el=$(id);if(el){el.oninput=keep;el.onkeydown=ent}});xrImgPaint();
  setTimeout(()=>{if(!$('ov').classList.contains('hide'))return;const f=$('xrW')||$('xrQ');if(f&&!f.value&&document.activeElement!==f)f.focus({preventScroll:true})},40)}
// v131.0 خواسته صاحب اپ: تغییر کالا یا نوع معامله نباید فی و اجرت پنهان باقی بگذارد.
function xrClearCharges(x){for(const k of ['fb','fs','ajP','ajT','ajUnit','ajLegacy','ajEach','pp','amT','am'])delete x[k]}
ACT.xrT=d=>{xrRead();const x=sv.qa.x;if(x.t===d.t)return;xrClearCharges(x);const g=x.a==='gold',np=(d.t==='sell'||d.t==='buy')&&x.pul;if(g&&+x.ay===xrAy(x.t,x.pul,x.cat))x.ay=xrAy(d.t,np,x.cat);x.t=d.t;x.pul=np;if(xrAjOn(x))x.ajEach=ajByCount(x);sv.qa.d=dkOfX(sv.qa.x);sv.qa.choice=docChoice(sv.qa);svKeep();qaRe()};
ACT.xrA=d=>{xrRead();const x=sv.qa.x;if(x.a===d.a)return;const n=xrNew(x.t,d.a,{pul:x.pul,i:x.i,fl:x.fl,fd:x.fd});if(d.a==='gold'&&(x.t==='sell'||x.t==='buy')&&!sv.rate){toast('اول مظنه یا نرخ گرم را بالای سند بزنید',true)}sv.qa.x=n;sv.qa.choice=docChoice(sv.qa);svKeep();qaRe()};
ACT.xrCat=d=>{xrRead();const x=sv.qa.x;if(x.cat===d.k)return;delete x.scrap;xrClearCharges(x);if(+x.ay===xrAy(x.t,x.pul,x.cat))x.ay=xrAy(x.t,x.pul,d.k);x.cat=d.k;x.cnt='';x.pz=0;if(xrAjOn(x))x.ajEach=ajByCount(x);sv.qa.choice=docChoice(sv.qa);svKeep();qaRe()};
ACT.xrPgR=()=>{xrRead();const x=sv.qa.x;x.pgM=false;x.pg=0;svKeep();qaRe()};
ACT.xrSave=()=>{xrRead();const x=sv.qa.x;if(!x||!docRowOK('xr',x)||!stMeasureOK())return;const lotError=saleLotError(sv.qa);if(lotError)return toast(lotError,true);const C=xrCalc(x,sv.rate),g=x.a==='gold',m=x.t==='sell'||x.t==='buy';
  // v140.2 خواسته صاحب اپ، نرخ و وزن قابل ویرایش‌اند. پیش از ثبت، طلای قابل خرید دوباره بررسی شود.
  if(x._jarBuy||x._jarSell){const err=ckJarWeightError(x,C);if(err)return toast(err,true)}
  if(x.scrap&&x.pc){const limit=stPcN(x);if(limit.need?.())return toast(limit.msg,true)}
  const feeErr=xrAjOn(x)?ajInputError(x):g&&ajBadCount(x)?'تعداد باید عدد صحیح و مثبت باشد':'';if(feeErr)return toast(feeErr,true);
  /* v128.7 خواسته صاحب اپ: اصلاح طلا فقط روی مانده، با وزن مثبت و بدون اجرت */ if(x.ga&&!clean(x.why||'')){toast('علت کسر یا اضافه را انتخاب کنید',true);return}
  if((x.hv||x.ga)&&(!(C.q>0)||!Number.isFinite(C.q)||!(+x.ay>0&&+x.ay<=1000))){toast('وزن و عیار معتبر وارد کنید',true);return}
  if(x.hv&&String(x.cuId)===String(sv.cuId)){toast('طرف حواله باید حساب دیگری باشد',true);return}
  if(x.hv&&!x.hm&&x.cuId!=null&&x.cuId!==''&&!ckEligiblePeer(ghvCu(x)))return toast('طرف حواله طلا در دسترس نیست',true);
  if(x.hv&&!x.hm&&x.cuId!=null&&x.cuId!==''){const error=peerGoldError(x);if(error)return toast(error,true)}
  if(x.hv&&(x.cuId==null||x.cuId==='')){toast(x.t==='in'?'حواله طلا به چه کسی؟ حساب را انتخاب کنید':'حواله طلا از چه کسی؟ حساب را انتخاب کنید',true);return}
  if(!C.n){toast(g?'وزن را بزنید':'تعداد را بزنید',true);const f=$('xrW')||$('xrQ');if(f)f.focus();return}if(g&&!ayValid(x.ay)){toast(ayMsg,true);fcs('xrY');return}
  if(m&&!C.pg){toast(g?'مظنه یا نرخ گرم را بالای سند بزنید':'نرخ هر واحد را بزنید',true);const f=g&&!x.pgM?$('svM'):$('xrG');if(f)f.focus();return}
  /* v90.9: «خیلی بالا می‌خرید» / «زیر نرخ روز می‌فروشید» / نرخ پرت — پنجره خطا (15zz-warn) */
  const priceError=buyQuoteError(x);
  if(priceError&&!window.__wauto&&$('stI')){
    const field=stSteps().findIndex(s=>s.k===priceError.field);if(field>=0){sv.qa.st=field;stRe()}
  }
  if(warnGate('xr|'+JSON.stringify([sv.tk,sv.rate,sv.xr.length,x.i,x.t,x.a,x.pul,x.w,x.q,x.ay,x.pg,x.mz,x.am,x.amT,x.cat,x.ajP,x.ajT,x.cnt,x.ajEach,x.pp]),xrWarn(x),()=>ACT.xrSave()))return;
  /* v112.5 (صاحب اپ: «خرید از مشتری بدون عکس ثبت نشود»): ردیف تازه خرید طلا/سکه بی‌عکس ثبت نمی‌شود (15zz-zzzh) */
  if(bphGate(x,'xr'))return;labLearn(x);
  if(!g&&m&&!docRowPass)ls.set('m_px_'+x.a,x.pg);const o={t:x.t,a:x.a,pul:!!x.pul,w:g?C.n:0,q:g?0:C.n,ay:g?+x.ay:0,pg:x.pgM||!g?+x.pg:0,pgM:!!(g&&x.pgM),cat:g?x.cat||(x.pul?'':'متفرقه'):x.pv?x.cat:''};if(x.nt)o.nt=x.nt;if(x.dpr&&x.t==='buy')o.dpr=x.dpr;if(x.lab)o.lab=x.lab;if(x.sw&&x.t==='buy')o.sw=1;if(g&&x.ayw&&x.t==='buy'&&!x.pul&&!x.pgM)o.ayw=1;if(clean(x.ds||''))o.ds=clean(x.ds);if(x.ang)o.ang=x.ang;if(x.sh)o.sh=x.sh;if(x.sht)o.sht=x.sht;if(x.pv)o.pv=x.pv;if(x.pz){o.pz=1;o.cnt=+x.cnt||0}if(x.img)o.img=x.img;if(Array.isArray(x.imgs)&&x.imgs.length){o.imgs=x.imgs.slice();o.img=x.imgs[0]}if(g&&m&&+x.am)o.am=Math.round(+x.am);if(m&&!(g&&+x.am)&&+x.amT)o.amT=Math.round(+x.amT);if(g&&m&&+x.mz){o.mz=+x.mz;if(+x.mzE&&Math.abs(x.mzE-x.mz)<=8)o.mzE=+x.mzE};
  // v131.0 فی واردشده با تأیید ردیف در تنظیمات عمومی کالا نوشته نمی‌شود.
  if(x.ga){o.ga=1;o.why=clean(x.why);if(!bdReasons().includes(o.why)){const c=cfgRec(1);c.adj=[...(c.adj||[]),o.why];saveCu()}}
  if(o.pul&&o.t==='sell'&&g&&+x.pp>0)o.pp=+x.pp;if(xrAjOn(o)){if(+x.ajP>0)o.ajP=+x.ajP;if(+x.pp>0)o.pp=+x.pp;if(+x.ajT>0||ajPz(x)&&x.ajEach)Object.assign(o,ajFields(x))}
  if(g&&!x.pz&&+x.cnt>0)o.cnt=+x.cnt;
  // v136.0 خواسته صاحب اپ، موجودی سکه در حساب تعدادی می‌ماند. وزن کل و عیار فقط برای فی چاپ است.
  if(goodsTrade(x)&&weighedCoin(x.a)){o.coinW=+x.coinW;o.coinAy=+x.coinAy}
  // v130.8 خواسته صاحب اپ: فی قدیمی روی پیش‌نویس طلای خام به سند تازه منتقل نشود.
  if(g&&!gdNoFee(o.cat)){
    if(+x.fb>0)o.fb=+x.fb;if(+x.fs>0)o.fs=+x.fs
  }
  /* v96.1: آبشده ورودی = یک تکه با شناسه ثابت (pid)؛ آبشده خروجی می‌تواند به یک تکه وصل باشد (pc) — 15zz */if(abIn(o))o.pid=x.pid||'P'+(nid++);if(abOutX(o)&&x.pc)o.pc=x.pc;/* v96.4: مرجوعی وصل به کالای فروخته‌شده */if(o.cat==='مرجوعی'&&x.rf){o.rf=x.rf;if(+x.rfP>0){o.rfP=+x.rfP;if(x.rfI)o.rfI=x.rfI}}if(x.bc)o.bc=x.bc;/* v127.1 حواله طلا */if(g&&x.hv&&(x.t==='in'||x.t==='out')){o.hv=1;o.cuId=x.cuId;o.cuName=x.cuName||'';o.cat='حواله';o.pul=false}/* v126.7 امانت نزد مغازه (15zz-zzzz-zsg) */if(x.amn&&o.t==='sell'&&!o.pul)o.amn={...x.amn};
  if(x.stockLot&&x.t==='sell')o.stockLot=x.stockLot;
  Object.assign(o,scrapFields(x));
  // v140.2 خواسته صاحب اپ، کنترل وزن پولی کردن قلک در ویرایش پیش‌نویس.
  if(x._jarBuy)o._jarBuy=1;
  if(x._jarSell)o._jarSell=1;
  // v133.8 خواسته صاحب اپ، تاریخ و نام ثبت‌کنندهٔ طلا و ارز نیز ثابت است.
  if(x.i!=null){Object.assign(o,rowOrigin(sv.xr[x.i]));sv.xr[x.i]=o}else sv.xr.push(o);qaDone()};
ACT.xrDel=()=>docRowRemove('xr',sv.qa.x);
ACT.svXrEdit=d=>{const o=sv.xr[+d.i];if(!o)return;qaRead();xrStart({...o,...(xrAjOn(o)?{...ajEditFields(o),ajUnit:undefined}:{}),w:o.w?String(o.w):'',q:o.q?String(o.q):'',i:+d.i});const q=$('qa');if(q)q.scrollIntoView({behavior:'smooth',block:'center'})};
/* ----- ردیف پول: دریافت یا پرداخت · نقد، کارتخوان، حواله (حساب‌های ما) یا حساب مشتری دیگر ----- */
function pyLeft(p){const T=svTot(),r=T.total-svPaid(p.i),c=svCu();if(!r&&c&&!sv.items.length&&!(sv.xr||[]).length){const b=svCuBal(c).R-svPaid(p.i);return p.dir==='out'?Math.max(0,b):Math.max(0,-b)}return p.dir==='out'?Math.max(0,-r):Math.max(0,r)}
function pyNew(m,o){const p={m,dir:'in',amount:0,q:'',tn:'',...(o||{})};if(m==='pos'&&p.dir==='out'){p.m=m='hav';p.why=POS_PAY}pyAcc(p);
  if(m==='disc')p.amount=+sv.disc||0;else if(m==='off')p.amount=offLeft(p);else if(m==='prev'||m==='adj'||m==='bkx')p.amount='';else{p.amount=pyLeft(p);if(m==='cust')pyCuCap(p)}return p}
/* v61.29: تخفیف = یک ردیف دریافت/پرداخت (m:'off') که فقط مانده مبلغ را صفر می‌کند (هیچ حساب بانک، کارتخوان یا نقدی را جابه‌جا نمی‌کند).
   طلبکاریم (مشتری بدهکار) → «دریافت تخفیف»؛ بدهکاریم → «پرداخت تخفیف». مانده همان خانه «مبلغ» پایین سند است (حساب مشتری یا این سند). */
const svRBal=skip=>{const L=svBalL(),r=L.find(z=>z[0]==='r');if(!r)return 0;const v=svCu()?r[3]:r[2];return v-(skip!=null&&sv.pays[skip]?pAmt(sv.pays[skip]):0)};
/* v61.36: پیش‌فرض تخفیف = ۶ رقم آخر مانده (اگر مانده کمتر از یک میلیون است، کل آن)؛ پنجره تخفیف کادر مبلغ قابل ویرایش دارد */
const off6=b=>{b=Math.abs(Math.round(b||0));return b%1000000||Math.min(b,1000000)};
const offLeft=p=>{const b=svRBal(p.i),v=p.dir==='out'?Math.max(0,b):Math.max(0,-b);return v?off6(v):0};
/* a = مبلغ تخفیف (مثبت)؛ جهتش از علامت مانده: طلبکاریم → دریافت، بدهکاریم → پرداخت */
/* v104.1 (خواسته صاحب اپ: «مانده را به پایین رند کردم سند تخفیف بخورد، به بالا رند کردم سند اضافه تخفیف بخورد، اتوماتیک با اصلاح مانده نهایی»):
   پنجره تخفیف = «گرد کردن مانده». ورودی = مانده نهایی دلخواه T (هم‌سمت مانده فعلی، صفر هم می‌شود)؛ فرق آن با مانده فعلی A یک ردیف
   m:'adj' با why:'تخفیف' است: کمتر شدن مانده = به نفع طرفِ بدهکار، بیشتر شدن = برعکس. علامت ردیف = sg×(A−T) که sg از سمت مانده می‌آید
   (طلبکاریم → +، بدهکاریم → −)؛ برچسب ردیف (اضافه/کسر · تخفیف) خودش از علامت ساخته می‌شود. همه ردیف‌های تخفیف این سند یک ردیف‌اند */
function svOffApply(T){const v=offBal(),A=Math.abs(v);if(!v){toast('مانده مبلغ صفر است');return}T=Math.round(+T);if(!(T>=0)){toast('مانده نهایی را بزنید',true);return}
  const d=A-T;if(!d){closeSheet();toast('مانده همان است؛ چیزی ثبت نشد');return}
  const doc=sv,sg=v<0?1:-1,i=sv.pays.findIndex(p=>p.m==='adj'&&p.why==='تخفیف'),old=i>=0?{...sv.pays[i]}:null,na=(old?pAmt(old):0)+sg*d;
  if(i>=0){if(na)sv.pays[i].amount=na;else sv.pays.splice(i,1)}else sv.pays.push({m:'adj',why:'تخفیف',amount:na});svKeep();closeSheet();svRe();
  toast((sg*d>0?'اضافه · تخفیف ':'کسر · تخفیف ')+fmt(Math.abs(d))+(T?' · مانده '+fmt(T):' · مانده صفر شد'),'','بازگردانی',()=>{if(sv!==doc||cur!=='sell')return;const j=sv.pays.findIndex(p=>p.m==='adj'&&p.why==='تخفیف');if((j<0?0:pAmt(sv.pays[j]))!==na)return;if(old){if(j>=0)sv.pays[j]=old;else sv.pays.push(old)}else if(j>=0)sv.pays.splice(j,1);svKeep();svRe()})}
let OFF=null;
/* مانده هدف تخفیف: از پنجره تسویه = مانده همین سند؛ از خانه مبلغ پایین سند = مانده حساب (منفی = طلبکاریم) */
const offBal=()=>OFF&&OFF.doc?-ckRest():svRBal();
function offRes(T){const v=offBal(),A=Math.abs(v);if(!(T>=0)||isNaN(T))return `<div class="ofr n"><b>مانده نهایی را بزنید</b></div>`;const d=A-T;
  if(!d)return `<div class="ofr n"><span>${ic('check')}</span><div><b>همان مانده فعلی</b><small>چیزی ثبت نمی‌شود</small></div></div>`;
  return `<div class="ofr ${d>0?'dn':'up'}"><span>${ic(d>0?'arD':'arU')}</span><div><b>${d>0?'گرد به پایین · تخفیف':'گرد به بالا · اضافه'}</b><small>${fmt(A)} ← ${fmt(T)}${T?' · '+ourLab(v):' · تسویه'}</small></div><em><bdi dir="ltr">${d>0?'−':'+'}${fmt(Math.abs(d))}</bdi></em></div>`}
IC.arD='<path d="M12 5v14M6 13l6 6 6-6"/>';IC.arU='<path d="M12 19V5M6 11l6-6 6 6"/>';
/* v105.4 دو کادر به هم وصل: «مانده نهایی» و «مبلغ تخفیف/اضافه»؛ هر کدام زده شود، دیگری و جهت خودکار حساب می‌شود */
function offDf(T){const A=Math.abs(offBal());return T>=0&&!isNaN(T)?A-T:NaN}
function offHTML(){const v=offBal(),A=Math.abs(v),T=OFF.t,cl=v<0?'d':'c',d=offDf(T);if(!OFF.dir)OFF.dir=d<0?'up':'dn';
  return `<div class="sh-h"><div><b>گرد کردن مانده</b><small class="shsub">${OFF.doc?'مانده این سند':'مانده حساب'} ${fmt(A)} تومان · ${ourLab(v)}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="ofpr ${cl}"><label class="offf of1 ${cl}"><small>مانده نهایی</small><input id="offA" class="ltr" inputmode="numeric" autocomplete="off" enterkeyhint="done" value="${T>=0?T.toLocaleString('en-US'):''}"></label>
  <div class="oflk" aria-hidden="true">${ic('split')}</div>
  <label class="offf of2 ${OFF.dir}"><span class="ofsg2"><button type="button" class="${OFF.dir==='dn'?'on':''}" data-act="offDir" data-v="dn">تخفیف</button><button type="button" class="${OFF.dir==='up'?'on':''}" data-act="offDir" data-v="up">اضافه</button></span><input id="offD" class="ltr" inputmode="numeric" autocomplete="off" enterkeyhint="done" value="${isNaN(d)?'':Math.abs(d).toLocaleString('en-US')}"></label></div>
  <div id="offR">${offRes(T)}</div>
  <button class="xgo offgo ${cl}" data-act="offOk">${ic('check')} ثبت</button>`}
function svOffOpen(doc){OFF={doc:!!doc};const v=offBal();if(!v){toast(doc?'مانده این سند صفر است':'مانده مبلغ صفر است');OFF=null;return}const A=Math.abs(v);OFF.t=A-off6(A);sheet(offHTML());offBind()}
function ofrPaint(){const R=$('offR');if(R)R.innerHTML=offRes(OFF.t);const w=document.querySelector('#sheet .offf.of2');if(w){w.classList.toggle('dn',OFF.dir==='dn');w.classList.toggle('up',OFF.dir==='up');w.querySelectorAll('[data-act="offDir"]').forEach(b=>b.classList.toggle('on',b.dataset.v===OFF.dir))}}
function offFromD(){const D=$('offD'),I=$('offA');if(!D||!I)return;const raw=String(D.value||'').trim(),n=num(D.value),A=Math.abs(offBal());D.value=raw?n.toLocaleString('en-US'):'';
  if(!raw){OFF.t=A;I.value=A.toLocaleString('en-US')}else{const T=OFF.dir==='up'?A+n:A-n;OFF.t=T>=0?T:NaN;I.value=T>=0?T.toLocaleString('en-US'):''}ofrPaint()}
function offBind(){const I=$('offA'),D=$('offD');if(!I||!D)return;selOnFocus(I);selOnFocus(D);
  I.oninput=()=>{const raw=String(I.value||'').trim(),n=num(I.value);I.value=raw?n.toLocaleString('en-US'):'';OFF.t=raw?n:NaN;const d=offDf(OFF.t);if(!isNaN(d)){if(d)OFF.dir=d<0?'up':'dn';D.value=Math.abs(d).toLocaleString('en-US')}else D.value='';ofrPaint()};
  D.oninput=offFromD;
  const ent=e=>{if(e.key==='Enter'){e.preventDefault();ACT.offOk()}};I.onkeydown=ent;D.onkeydown=ent}
ACT.offDir=d=>{OFF.dir=d.v==='up'?'up':'dn';offFromD()};
ACT.offOk=()=>{const I=$('offA');if(I){const raw=String(I.value||'').trim();OFF.t=raw?num(I.value):NaN}svOffApply(OFF.t)};
/* حساب پیش‌فرض: آخرین کارتخوان یا حساب استفاده‌شده */
/* v83.1 (خواسته صاحب اپ: «تعریف کارتخوان پیچیده می‌کند»، مثل کیمیا): کارتخوان سند = خود حساب بانک (srcId)، همان لحظه در گردش آن حساب؛
   ردیف‌های قدیمی با chId (کارتخوان تعریف‌شده) همان‌طور می‌مانند */
/* v83.2: حساب‌های بانکی = حساب‌های نوع «بانک»؛ مانده بانک = −R (پولی که در بانک داریم) */
const bkCus=()=>CU().filter(c=>c.grp==='بانک');
const bkCuBal=c=>-Math.round(cuBal(c).R||0);
// v140.4 خواسته صاحب اپ، انتخاب و ویرایش رسید سند با همان حساب‌های مجاز تسویه.
const docBankById=id=>ckBkL().find(c=>String(c.id)===String(id));
function bkCuOpts(q){
  const nq=nzName(toEn(clean(q||'')));
  return ckBkL().filter(c=>!nq||nzName(toEn(cuName(c))).includes(nq)).map(c=>{
    const row={v:c.id,t:cuName(c),sub:'حساب بانک',ico:'bank'};
    if(c.settleOnly)return row;
    const b=bkCuBal(c);
    return {...row,amt:(b<0?'−':'')+fmt(Math.abs(b)),lab:'مانده',cls:'bkm'}
  })
}
function bkCuNew(n){n=clean(n||'');if(!n)return null;const ex=bkCus().find(c=>cuName(c)===n);if(ex)return ex.id;if(!cuAddOk('بانک')){toast(cuAddNo('بانک'),true);return null}const c=cuMakeBy({name:n},'سند');c.grp='بانک';{const b=bkNameBank(n);if(b)c.bank=b}saveCu();toast('حساب بانک «'+n+'» ساخته شد');return c.id}
// v135.1 خواسته صاحب اپ، در صورت تعدد حساب‌ها، فرم کارتخوان و حواله منتظر انتخاب کاربر بماند.
function pyAcc(p){
  if(!['pos','hav'].includes(p.m)||p.cuId||p.srcId!=null&&p.srcId!==''||p.chId)return;
  const L=ckBkL();
  if(L.length===1){const z=L[0];p.cuId=z.id;p.cuName=cuName(z);p.bk=1}
  if(!L.length&&p.m==='hav'){
    const own=ownL();
    if(own.length===1)p.srcId=own[0].id;
    else if(!own.length){const B=CH('bank');if(B.length===1)p.chId=B[0].id}
  }
}
function pyCuCap(p){const c=CU().find(z=>String(z.id)===String(p.cuId));if(!c)return;p.cuName=cuName(c);if(p.dir==='in'){/* v71.2: فقط طلب آزاد (بدون بخشی که پشتش واریزی است) */const cr=cuFree(c,p.i);if(cr)p.amount=Math.min(pyLeft(p)||cr,cr)}}
/* v66.0: حساب (یا کارتخوان) خودکار انتخاب‌شده → از همان اول پله «مبلغ»؛ حساب در نوار پله‌ها با یک لمس عوض می‌شود */
const pyStart=p=>{qaRead();const d=p.m==='bkx'&&BKX[p.k]?.[1]?p.k:p.i!=null||stKind()?p.dir:sv.qa.d||p.dir;sv.qa={...qaBlank(),p,d,sq:''};docRowPin('py',p.i);const pre=(p.m==='hav'&&p.srcId!=null&&p.srcId!=='')||(p.m==='pos'&&(!!p.chId||p.srcId!=null&&p.srcId!==''))||((p.m==='pos'||p.m==='hav')&&p.bk&&!!p.cuId);sv.qa.st=pre?1:0;sv.qa.stMax=sv.qa.st;svKeep();qaRe()};
ACT.qaX=()=>{sv.qa=qaBlank();svKeep();qaRe('qK')};
function pyHTML(){const p=sv.qa.p,ed=p.i!=null;let b='';
  if(p.m==='disc')return `<div class="d6qh"><b><span class="d6ti pm-disc">${ic('tag')}</span>تخفیف</b><button class="lnk" data-act="qaX">${ed||sv.disc?'بستن':'انصراف'}</button></div>
  <div class="d6g g1">${cell('pyA','مبلغ تخفیف (تومان)',numV(p.amount),{im:'numeric',cls:'w'})}</div><div class="d6br" id="qB"></div><div class="d6qf"><button class="qago" data-act="pySave">${ic('check')} ثبت تخفیف</button></div>`;
  if(p.m==='gold')return `<div class="d6qh"><b>طلای مشتری</b><button class="lnk" data-act="qaX">بستن</button></div><div class="d6br"><small>این ردیف قدیمی است؛ آن را حذف کنید و با «خرید طلا» دوباره بزنید.</small></div><div class="d6qf"><button class="qago red" data-act="pyDel" aria-label="حذف">${ic('trash')}</button></div>`;
  const out=p.dir==='out';
  if(!p.fl)b+=`<div class="seg2 d6seg"><button class="${!out?'on':''}" data-act="pyD" data-d="in">دریافت از مشتری</button><button class="${out?'on':''}" data-act="pyD" data-d="out"${p.m==='pos'?' disabled':''}>پرداخت به مشتری</button></div>
  <div class="d6pm">${['cash','pos','hav','cust'].map(m=>`<button class="${p.m===m?'on':''}" data-act="pyM" data-m="${m}"${m==='pos'&&out?' disabled':''}>${ic(PM[m].i)}<span>${PM[m].t}</span></button>`).join('')}</div>`;
  if(p.m==='hav'||p.m==='pos'){const B=p.m==='pos'?[]:CH('bank');b+=`<div class="d6l"><small>${p.m==='pos'?'کارتخوان کدام حساب':out?'از کدام حساب ما':'به کدام حساب ما'}</small><div class="chps">${ownL(p.srcId).map(s=>{const bk=acBank(s);return `<button class="chp${p.srcId!=null&&String(p.srcId)===String(s.id)?' on':''}" data-act="pySrc" data-id="${s.id}">${bk?bankBadge(bk):ic('bank')}<span><b>${esc(s.name)}</b><small>${esc(bkSub(s))}</small></span></button>`}).join('')}${B.map(c=>`<button class="chp${p.srcId==null&&String(p.chId)===String(c.id)?' on':''}" data-act="pyCh" data-id="${c.id}">${ic('bank')}<span><b>${esc(c.name)}</b><small>مانده ${fmt(chBal(c))}</small></span></button>`).join('')}</div>
    ${can('src')?`<div class="fsearch sm chadd">${ic('plus')}<input id="pyCn" placeholder="نام حساب تازه ما" autocomplete="off" enterkeyhint="done"><button class="lnk" data-act="pyChAdd">افزودن</button></div>`:''}</div>`}
  if(p.m==='cust'){const C=CU().find(c=>String(c.id)===String(p.cuId));b+=`<div class="d6l"><small>${out?'به حساب کدام مشتری':'از طلب کدام مشتری'}</small>${C?`<div class="d6cu sm">${cuAvH(C)}<span class="tx"><b>${esc(cuName(C))}</b><small>${cuLab(cuBal(C).R)} ${cuBal(C).R?fmt(Math.abs(cuBal(C).R))+' تومان':''}</small></span><button class="lnk" data-act="pyCu" data-id="">تغییر</button></div>`
      :`<div class="cbx"><div class="fsearch sm">${ic('search')}<input id="pyQ" value="${esc(p.q||'')}" placeholder="نام مشتری…" autocomplete="off"></div><div id="pyCr">${pyCrHTML()}</div></div>`}</div>`}
  b+=`<div class="d6g ${p.m==='hav'?'':'g1'}">${cell('pyA','مبلغ (تومان)',numV(p.amount),{im:'numeric',cls:'w'})}${p.m==='hav'?cell('pyT','پیگیری (اختیاری)',esc(p.tn||''),{im:'numeric'}):''}</div>`;
  return `<div class="d6qh"><b><span class="d6ti ${out?'pm-out':'pm-in'}">${ic(out?'share':'down')}</span>${p.fl?(out?'پرداخت':'دریافت')+' › '+esc(dkST(out?'out':'in',p.m)||PM[p.m].t):out?'پرداخت وجه':'دریافت وجه'}</b><button class="lnk" data-act="qaX">${ed?'بستن':'انصراف'}</button></div>${b}
  <div class="d6br" id="qB"></div>
  <div class="d6qf">${ed?`<button class="qago red" data-act="pyDel" aria-label="حذف">${ic('trash')}</button>`:''}<button class="qago" data-act="pySave">${ic('check')} ${ed?'ذخیره':'افزودن'}</button></div>`}
function pyCrHTML(){const p=sv.qa.p,q=nzName(toEn(clean(p.q||'')));let L=CU().filter(c=>String(c.id)!==String(sv.cuId)).map(c=>[c,cuBal(c)]);if(q)L=L.filter(([c])=>nzName([c.name,c.phone,c.grp].join(' ')).includes(q));else L=L.filter(([,b])=>p.dir==='out'?true:b.R>0).sort((a,b)=>String(b[0].lastAt||'').localeCompare(String(a[0].lastAt||'')));
  L=L.slice(0,q?6:3);if(!L.length)return q?'<div class="eh">مشتری‌ای پیدا نشد</div>':'';
  return `<div class="bzsug cbl" role="listbox">${L.map(([c,b])=>cbRow('pyCu',{id:c.id},esc(userInit(c.name)),esc(cuName(c)),c.phone?'<span class="ltr">'+esc(toFa(c.phone))+'</span>':'مشتری',`<span class="c6v">${bpill('r',b.R)||'<span class="bp z"><small>تسویه</small></span>'}</span>`)).join('')}</div>`}
function pyRead(){const p=sv.qa.p,g=id=>{const e=$(id);return e?e.value:undefined};if(!p)return;if($('pyA'))p.amount=num(g('pyA'));if($('pyT'))p.tn=toEn(g('pyT')||'').trim();if($('pyQ'))p.q=g('pyQ')}
function pyHint(){const B=$('qB'),p=sv.qa.p;if(!B||!p)return;if(p.m==='disc'){B.innerHTML='<small>از جمع سند کم می‌شود</small>';return}if(p.m==='gold')return;const r=svTot().total-svPaid(p.i),l=pyLeft(p);
  const c=svCu(),cb=c?svCuBal(c).R-svPaid(p.i):0,docOnly=!r&&c&&!sv.items.length&&!(sv.xr||[]).length;
  B.innerHTML=docOnly?(cb?`<small>مانده مشتری: ${cuLab(cb)}</small> <b>${fmt(Math.abs(cb))}</b>`:'<small>حساب ریالی مشتری تسویه است</small>'):!r?'<small>بدون این ردیف، سند تسویه است</small>':`<small>${r>0?'مشتری در این سند بدهکار':'مشتری در این سند طلبکار'}</small> <b>${fmt(Math.abs(r))}</b>`;if(l&&l!==+p.amount)B.innerHTML+=' <button class="lnk" data-act="pyAll">همه</button>'}
function pyBind(){const p=sv.qa.p,A=$('pyA'),Q=$('pyQ'),CN=$('pyCn'),T=$('pyT'),keep=()=>{pyRead();svKeep();pyHint()},ent=e=>{if(e.key==='Enter'){e.preventDefault();ACT.pySave()}};
  if(A){selOnFocus(A);A.oninput=()=>{const v=num(A.value);A.value=v?v.toLocaleString('en-US'):'';keep()};A.onkeydown=ent}if(T){T.oninput=keep;T.onkeydown=ent}
  if(Q){Q.oninput=()=>{p.q=Q.value;$('pyCr').innerHTML=pyCrHTML()};const R=$('pyCr');if(R)R.onpointerdown=e=>{if(e.target.closest('button'))e.preventDefault()}}
  if(CN)CN.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ACT.pyChAdd()}};
  pyHint();setTimeout(()=>{if(!$('ov').classList.contains('hide')||p.m==='gold')return;const f=Q&&!p.cuId?Q:A;if(f&&document.activeElement!==f)f.focus({preventScroll:true})},40)}
ACT.pyD=d=>{pyRead();const p=sv.qa.p;if(p.dir===d.d||(p.m==='pos'&&d.d==='out'))return;p.dir=d.d;p.amount=pyLeft(p);if(p.m==='cust')pyCuCap(p);sv.qa.d=p.dir;sv.qa.choice=docChoice(sv.qa);svKeep();qaRe()};
ACT.pyM=d=>{pyRead();const p=sv.qa.p;if(p.m===d.m)return;if(d.m==='cust'&&!svCu()){toast('اول مشتری سند را انتخاب کنید',true);return}p.m=d.m;if(d.m==='pos')p.dir='in';if(d.m!=='cust'){delete p.cuId;delete p.cuName}if(d.m!=='hav')delete p.srcId;if(d.m!=='pos'&&d.m!=='hav')p.chId='';else if(d.m==='pos'||d.m==='hav'){const c=p.chId&&CH().find(z=>String(z.id)===String(p.chId));if(c&&(c.kind==='pos')!==(d.m==='pos'))p.chId=''}pyAcc(p);if(!p.amount)p.amount=pyLeft(p);sv.qa.d=p.dir;sv.qa.choice=docChoice(sv.qa);svKeep();qaRe(d.m==='cust'?'pyQ':'')};
ACT.pyCh=d=>{pyRead();const p=sv.qa.p;p.chId=d.id;delete p.srcId;svKeep();qaRe()};
ACT.pySrc=d=>{pyRead();const p=sv.qa.p;p.srcId=+d.id||d.id;p.chId='';svKeep();qaRe()};
ACT.pyCu=d=>{pyRead();const p=sv.qa.p;if(d.id){if(!svCu()){toast('اول مشتری سند را انتخاب کنید',true);return}p.m='cust';p.cuId=d.id;p.chId='';delete p.srcId;p.amount=pyLeft(p);pyCuCap(p)}else{p.cuId='';p.q=''}sv.qa.choice=docChoice(sv.qa);svKeep();qaRe(d.id?'':'pyQ')};
ACT.pyAll=()=>{pyRead();const p=sv.qa.p;p.amount=pyLeft(p);svKeep();qaRe()};
ACT.pyChAdd=()=>{pyRead();const p=sv.qa.p,n=$('pyCn'),name=clean((n&&n.value)||'');if(!name){toast(p.m==='pos'?'نام کارتخوان را بنویسید':'نام حساب را بنویسید',true);if(n)n.focus();return}
const s=srcQuick(name);if(s){p.srcId=s.id;p.chId='';svKeep();qaRe();toast('حساب «'+name+'» اضافه شد')}};
ACT.pySave=()=>{pyRead();const p=sv.qa.p;if(!p||!docRowOK('py',p))return;const amt=+p.amount||0;
  if(p.m==='disc'){if(BPHDRY)return;sv.disc=amt;if(amt)toast('تخفیف '+fmt(amt)+' تومان ثبت شد');qaDone();return}
  if((p.m==='hav'||p.m==='pos')&&p.bk){
    const target=docBankById(p.cuId);
    if(!target||p.cuName&&p.cuName!==target.name)return toast('حساب بانک را دوباره انتخاب کنید',true)
  }
  if(p.m==='pos'&&!p.bk&&!p.chId&&(p.srcId==null||p.srcId==='')){toast('حساب کارتخوان را انتخاب کنید',true);return}if(p.m==='hav'&&!p.bk&&(p.srcId==null||p.srcId==='')&&!p.chId){toast('حساب را انتخاب یا اضافه کنید',true);return}
  if(p.m==='cust'&&String(p.cuId)===String(sv.cuId)){toast('طرف حواله باید حساب دیگری باشد',true);return}if(p.m==='cust'&&!p.cuId){toast('حساب مشتری را انتخاب کنید',true);return}if((p.m==='adj'||p.m==='bkx'&&(BKX[p.k]||[])[2])&&!clean(p.why||'')){toast('علت را انتخاب کنید یا بنویسید',true);return}if(p.m==='nm'&&!clean(p.cuName||'')){toast('نام طرف حواله را بنویسید',true);return}
  // نمونهٔ ۱۴۰٫۱، خواسته صاحب اپ، اعتبارسنجی هر دو مقدار قبل از افزودن به سند
  const pair=adjPair(p),weight=pair?Number(p.g||0):0;
  if(pair){
    if(!Number.isSafeInteger(Number(p.amount||0))||amt<0)return toast('مبلغ تومان معتبر نیست',true);
    if(!Number.isFinite(weight)||weight<0||Math.round(weight*1000)/1000!==weight)return toast('وزن طلا را تا سه رقم اعشار وارد کنید',true);
    if(!amt&&!weight)return toast('مبلغ یا وزن طلا را وارد کنید',true)
  }
  if(!weight&&!(amt>0)){toast('مبلغ را وارد کنید',true);const a=$('pyA');if(a)a.focus();return}
  if(p.m==='chk'){const e=chkErr(p);if(e){toast(e,true);return}}
  /* v120.4: همه بررسی‌ها پیش از دروازه عکس (اجرای آزمایشی پیش از باز شدن دوربین هیچ چیز را عوض نمی‌کند) */if((p.m==='pos'||p.m==='hav')&&p.bk&&p.cuId&&String(p.cuId)===String(sv.cuId)){toast('حساب دیگری انتخاب کنید',true);return}if(p.m==='dep'&&!p.entId){toast('واریزی این حواله پیدا نشد؛ ردیف را حذف و دوباره اضافه کنید',true);return}
  // v139.9 خواسته صاحب اپ، قبل از ثبت ردیف دوباره سقف همان حساب یا واریزی کنترل شود.
  if(!dkBk()&&!p.bk&&(p.m==='cust'||p.m==='dep')){
    const cap=docCashCap(p);
    const zero=!cap&&p.m==='cust'&&peerCashExtra(CU().find(c=>String(c.id)===String(p.cuId)),p.dir);
    if(!zero&&(!cap||amt>cap))return toast(cap?'حداکثر مبلغ آزاد '+fmt(cap)+' تومان است':'این حساب یا واریزی دیگر مبلغ آزاد ندارد',true)
  }
  if(bphGate(p,'py'))return;
  const sg=p.dir==='out'&&p.m!=='pos'?-1:1,o={m:p.m,amount:sg*amt};if(payOnCustomerPos(p))o.why=POS_PAY;if(p.ds)o.ds=p.ds;if(p.pv&&p.m==='prev')o.pv=p.pv;if(p.m==='chk')chkPut(o,p,amt);
  if((p.m==='pos'||p.m==='hav')&&p.bk&&p.cuId){Object.assign(o,{cuId:p.cuId,cuName:p.cuName||docBankById(p.cuId).name,bk:1});if(p.m==='hav')o.tn=p.tn||'';ls.set('m_bk_cu',p.cuId)}
  else if(p.m==='pos'){if(p.srcId!=null&&p.srcId!==''){o.srcId=p.srcId;ls.set('m_src_pos',p.srcId)}else o.chId=p.chId}
  else if(p.m==='hav'){if(p.srcId!=null&&p.srcId!==''){o.srcId=p.srcId;ls.set('m_src_hav',p.srcId)}else o.chId=p.chId;o.tn=p.tn||''}
  const pk=xrPh(p);if(pk.length&&!PHNO.includes(p.m)){o.imgs=pk;o.img=pk[0]}if(typeof prvKeep==='function')prvKeep(o,p);
  if(p.m==='cust')Object.assign(o,{cuId:p.cuId,cuName:p.cuName||''});if(p.m==='bkx'){o.k=p.k;if(clean(p.why||''))o.why=clean(p.why);if((BKX[p.k]||[])[2]&&!bdReasons().includes(o.why)){const c=cfgRec(1);c.adj=[...(c.adj||[]),o.why];saveCu()}}if(p.m==='adj'){o.why=clean(p.why);if(!bdReasons().includes(o.why)){const c=cfgRec(1);c.adj=[...(c.adj||[]),o.why];saveCu()}}if(p.m==='nm')o.cuName=clean(p.cuName||'');
  /* v61.75: ویرایش ردیف «حواله به فروشنده واریزی» پیوند واریزی را نگه می‌دارد (قبلاً entId پاک می‌شد → سند ثبت نمی‌شد و موقت می‌ماند) */if(p.m==='dep'){if(!p.entId){toast('واریزی این حواله پیدا نشد؛ ردیف را حذف و دوباره اضافه کنید',true);return}Object.assign(o,{entId:p.entId,entName:p.entName||depName(p),...(p.stlId?{stlId:p.stlId}:{})})}
  if(weight){
    // طلا و تومان مستقل، بدون تبدیل، با همان قالب ردیف‌های قبلی و یک بار نگهداری پیوست
    const gold=xrNew('in','gold',{ga:1,cat:'اضافه طلا',ay:750,w:weight,q:0,why:o.why});
    if(!amt){if(pk.length){gold.imgs=pk;gold.img=pk[0]}if(o.ds)gold.ds=o.ds;if(typeof prvKeep==='function')prvKeep(gold,p)}
    sv.xr.push(gold);
    if(!amt){qaDone();return}
  }
  if(p.i!=null){const q=sv.pays[p.i]||{};
    // v137.9 خواسته صاحب اپ، ویرایش فقط عکس، تأیید همان مبلغ و طرف را حفظ می‌کند.
    if(q.m===o.m&&pAmt(q)===pAmt(o)&&q.cuName===o.cuName&&q.entId===o.entId&&
        // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، ویرایش عکس تأیید همان طرف و مبلغ را حفظ می‌کند.
        (['nm','dep'].includes(o.m)||o.m==='cust'&&String(q.cuId)===String(o.cuId))){
      if(trApproved(q))trStamp(o,q.okAt,q.okBy);
      else if(q.wt&&o.m==='cust')o.wt=1;
      if(q.confirmDraft)o.confirmDraft=true
    }
    if(o.m==='nm'&&q.m==='nm'){o.tn=q.tn;o.note=q.note}
    ['pat','pby','_ld','allocBase','allocFrom'].forEach(k=>{if(q[k]!=null&&o[k]==null)o[k]=q[k]});sv.pays[p.i]=o}else sv.pays.push(pyStamp(o));qaDone()};
ACT.pyDel=()=>docRowRemove('py',sv.qa.p);
ACT.svPayEdit=d=>{const o=sv.pays[+d.i];if(!o)return;qaRead();if(o.m==='adj')sv.qa.d=pAmt(o)<0?'out':'in';if(o.m==='bkx')sv.qa.d=(BKX[o.k]||[])[1]?o.k:pAmt(o)<0?'out':'in';const p={...o,i:+d.i,dir:o.m==='chk'?(chkOut(o)?'out':'in'):pAmt(o)<0?'out':'in',amount:o.m==='chk'?chkV(o):Math.abs(pAmt(o)),q:''};pyStart(p);const q=$('qa');if(q)q.scrollIntoView({behavior:'smooth',block:'center'})};
ACT.svDisc=()=>{qaRead();pyStart(pyNew('disc'));const q=$('qa');if(q)q.scrollIntoView({behavior:'smooth',block:'center'})};
ACT.svRowDel=d=>{
  const k=d.k,i=+d.i;
  if(k==='pv'){pvDel(d.i);return}
  if(k==='dc'){const old=sv.disc;sv.disc=0;svKeep();svRe();docRowUndo(sv,k,i,old);return}
  const L=docRows(k);
  if(d.i==null||d.i===''||!Number.isInteger(i)||i<0||!L?.[i])return;
  if(k==='py'&&L[i].m==='wd'){ACT.svWdRow();svRe();return}
  const a=sv.qa,form=k==='it'?a:k==='xr'?a.x:a.p;
  if(form?.i===i){docRowRemove(k,form);return}
  // v136.4 خواسته صاحب اپ، کشیدن ردیف معاملهٔ ثبت‌شده هم نیاز به تأیید دارد.
  docRemoveChecked(k,i,()=>{
    const [row]=docRows(k).splice(i,1);
    svKeep();svRe();docRowUndo(sv,k,i,row)
  })
};
/* ----- ردیف‌های سند: مثل جدول کیمیا، هر ردیف با اثرش بر حساب مشتری (بدهکار / طلبکار) ----- */
/* v61.6: برچسب تشخیص روی هر ردیف سند */
const dkOfX=x=>x.cat==='تعویض'||(x.sw&&x.t==='buy')?'swap':x.cat==='مرجوعی'?'ret':x.t;
/* v83.3: نوع ردیف پرداخت (در حساب، پاس شدن، اضافه/کسر…)؛ bk = حساب نوع بانک (واریز/برداشت به‌جای دریافت/پرداخت) */
const pyTagK=p=>p.m==='bkx'&&(BKX[p.k]||[])[1]?p.k:p.m==='chk'?(chkOut(p)?'out':'in'):pAmt(p)<0?'out':'in';
const dkTag=(id,bk)=>{const D=(bk?DKBK.find(z=>z[0]===id):null)||DKA().find(z=>z[0]===id)||DK.find(z=>z[0]===id)||DKBK.find(z=>z[0]===id);return D?`<em class="d6k k-${esc(D[0])}">${esc(D[1])}</em>`:''};
/* v61.47: ردیف سند فشرده و منظم (خواسته صاحب اپ): آیکون نوع کار، نام با برچسب، مشخصات به شکل تکه‌های کوچک مرتب (نه یک جمله بلند)،
   مبلغ پررنگ با رنگ اثرش — قرمز طلبکاریم، آبی بدهکاریم — و یک نوار باریک هم‌رنگ کنار ردیف */
/* v61.56 (خواسته صاحب اپ): مشخصات ردیف سند منظم — هر مشخصه یک خانه: برچسب کوچک بالا (وزن، عیار، هر گرم خرید، اجرت، سود…)
   و مقدار پررنگ زیرش، در ستون‌های هم‌عرض؛ «مبلغ دستی» یک نشان طلایی */
// v133.8 خواسته صاحب اپ، برای هر جزء شرح سند یک نشانهٔ مرتبط.
const d6Cell=x=>{if(/مبلغ دستی/.test(x))return `<span class="d8c own">${ic('edit')}<b>مبلغ دستی</b></span>`;let l='',v=x,m;
  if((m=x.match(/^([^:]+):\s*(.+)$/))){l=m[1]==='۷۵۰'?'وزن ۷۵۰':m[1];v=m[2]}
  else if((m=x.match(/^(.*?)\s*([0-9۰-۹].*)$/))){l=m[1];v=m[2];if(!l)l=/عدد$/.test(v)?'تعداد':/گرم/.test(v)?'وزن':'مقدار'}
  else if((m=x.match(/^(آزمایشگاه|انگ|پیگیری)\s+(.+)$/))){l=m[1];v=m[2]}
  else return `<span class="d8c nt">${rowSpecIcon(x)}<b>${x}</b></span>`;
  // v138.4 خواسته صاحب اپ، رنگ فی تعویض مانند فی نهایی خرید باقی بماند.
  return `<span class="d8c${l.includes('تمام‌شده')||l.startsWith('فی خرید ')||l.startsWith('فی تعویض ')?' gramFinal':''}${String(v).replace(/<[^>]*>/g,'').length>10?' w2':''}">${l?`<small>${rowSpecIcon(l)}${l}</small>`:''}<b>${v}</b></span>`};
const d6Spec=sub=>String(sub||'').split(' · ').map(x=>x.trim()).filter(Boolean).map(d6Cell).join('');
/* اثر ردیف در یک قاب: برچسب طلبکاریم/بدهکاریم، عدد (در قاب جا می‌شود) و واحد */
const d6Eff=(v,k)=>{if(!v)return '';k=k||'r';const n=balV(k,v);return `<span class="d6e ${v<0?'d':'c'}"><small>${docRowSide(v)}</small><span class="fz"><b${fitS(n)}>${n}</b></span><i>${esc(k==='r'?'تومان':balU(k))}</i></span>`};
const d6Dir=v=>{const m=String(v||'').match(/d6e (d|c)\b/);return m?'r'+m[1]:'rz'};/* v61.59: رنگ کنار ردیف از اثر اول (مبلغ) */
const DKI={sell:'dSell',buy:'dBuy',swap:'dSwap',in:'dIn',out:'dOut',ret:'dRet'};
const d6Ico=(k,ico)=>DKI[k]||ico;
/* v61.61 (خواسته صاحب اپ): ردیف سند جمع‌وجور — بالا آیکون، نوع و نام و مبلغ‌ها؛ یک بار زدن = جزئیات زیرش با حرکت باز/بسته می‌شود،
   دو بار زدن = ویرایش (در جزئیات هم دکمه «ویرایش» هست). ردیف بی‌جزئیات با یک زدن ویرایش می‌شود. حالت باز با کلید ردیف (o.key) در D6OP می‌ماند */
// v133.8 خواسته صاحب اپ، سربرگ بازشونده، نوار وضعیت، ابزارها و ثبت‌کنندهٔ خود ردیف.
function d6Row(o){
  // v138.8 خواسته صاحب اپ، سند طرف مقابل همان عکس حوالهٔ اصلی را نشان بدهد.
  const P=o.status?.linkedPhotos?.length?o.status.linkedPhotos:o.phs||(o.ph?[o.ph]:[]),tile=P.length?`<button type="button" class="d6ti ph" data-act="rowPhS" data-ks="${esc(P.join(','))}" data-n="${esc(String(o.b).replace(/<[^>]*>/g,''))}" aria-label="دیدن عکس"><img data-ik="${esc(P[0])}" alt="">${P.length>1?`<em>${toFa(P.length)}</em>`:''}</button>`:`<span class="d6ti">${ic(IC[o.ico]?o.ico:'inv')}</span>`;
  const nm=o.tag?String(o.b).replace(/^(فروش|خرید|دریافت|پرداخت)\s+/,''):o.b;
  const key=o.key||'',op=key&&D6OP.has(key);
  // v138.5 خواسته صاحب اپ، ابزارهای مستقل بیرون دکمهٔ باز کردن ردیف، بدون دست زدن به پیش‌نویس.
  const tr=o.status?.badge?o.status:null;
  const tag=tr?`<span class="trTags">${o.tag||''}${tr.badge}</span>`:o.tag||'';
  // v138.7 خواسته صاحب اپ، تیک حوالهٔ سند در جای رسید بماند و فضای مبلغ را نگیرد.
  // v138.8 خواسته صاحب اپ، جای تیک در همهٔ ردیف‌های سند سمت راست است، حتی بدون عکس یا مجوز افزودن آن.
  const atReceipt=!!tr?.action;
  const leading=atReceipt?tr.action:P.length?tile:tr?.photo||'';
  const label=tr&&o.row?.m==='wd'&&o.row.w?nm.replace(/ · در انتظار تأیید$/,''):nm;
  const title=`<span class="d6t">${tag}<b>${label}</b></span>${o.v?`<span class="d6v">${o.v}</span>`:''}<i class="d8ch" aria-hidden="true">${ic('back')}</i>`;
  // v138.8 خواسته صاحب اپ، تیک دسترسی به رسید قبلی را در جزئیات پنهان نکند.
  const extra=(o.ex||'')+(atReceipt&&P.length&&!tr.photo?tile:'')+((P.length||atReceipt)&&tr?.photo?tr.photo:'')+(o.act?rowTool(o.act,'edit','ویرایش ردیف',`data-i="${esc(o.i)}"`,'edit'):'');
  return `<div class="d6r d8 d8z ${d6Dir(o.v)}${op?' op':''}${o.nw?' new':''}"${o.n!=null?` style="--i:${o.n}"`:''}>
    <div class="d6rb">
      <div class="d8h${tr?' trLine':''}${tr&&leading?' trLead':''}">${leading}<button type="button" class="drOpen" data-act="d6Tap" data-a="${o.act||''}" data-i="${esc(o.i)}" data-key="${esc(key)}" aria-expanded="${!!op}">${leading?'':tile}${title}</button></div>
      ${tr?'':o.status||''}
      <div class="d8x"><div class="d8xi">
        ${tr?.info||''}
        ${o.sub?`<div class="d8s">${d6Spec(o.sub)}</div>`:''}
        ${extra?`<div class="drTools" role="group" aria-label="ابزار ردیف">${extra}</div>`:''}
        ${rowCredit(o.row,o.doc)}
      </div></div>
    </div></div>`}

/* v61.65 (خواسته صاحب اپ): هر مقدار در جزئیات با واحدش (گرم، تومان، عدد، دلار…)؛ عیار آبشده شرطی «۷۵۰ شرطی» و بعد از ثبت عیار
   «۷۴۸ (شرطی ۷۵۰)» با اثر تبدیل عیار بر همین ردیف (shAy) */
const shAyL=o=>o.sh===1?'عیار: '+toFa(750)+' شرطی':o.sh===2?'عیار: '+toFa(o.ay||750)+'، از ۷۵۰ شرطی':'';
const shEff=o=>{if(o.sh!==2||!o.shd)return '';const d=o.shd,w=v=>v<0?' کمتر':' بیشتر';return [d.r?'اثر عیار بر مبلغ: '+fmt(Math.abs(d.r))+' تومان'+w(d.r):'',d.g?'اثر عیار بر طلا: '+wFmt(Math.abs(d.g))+' گرم'+w(d.g):''].filter(Boolean).join(' · ')};
// v135.2 خواسته صاحب اپ، با تغییر نرخ در بالای سند، خطا کنار همان ردیف دیده شود
function quoteRowAlert(x,i){
  const b=buyQuoteError(x);
  if(!b||ruleConfig().inline===false)return '';
  return `<button type="button" class="quoteRowAlert" data-act="svXrEdit" data-i="${i}">${ic('alert')}<span>${b.title} · سقف ${fmt(b.limit)} تومان</span>${ic('edit')}</button>`
}
function svRowsHTML(){const R=[],eff=d6Eff;
  /* v61.6: بدون ضربدر؛ کشیدن به چپ = حذف، به راست = ویرایش */
  // v133.8 خواسته صاحب اپ، منبع مشخصات هر ردیف خود آن است. در اسناد قدیمی فقط اطلاعات سند را با عنوان صریح می‌آوریم.
  const cu=svCu(),doc=rowDraftDoc(cu);
  const row=(k,i,act,ico,tag,b,sub,v,phs,ex,src)=>swW(d6Row({act,i,ico,phs,tag,b,sub,v,ex,doc,
    row:src||(k==='it'?sv.items[i]:k==='xr'?sv.xr[i]:k==='py'?sv.pays[i]:null),
    status:k==='py'?pyOkP(sv.pays[i],'s'+i,cu):k==='xr'?quoteRowAlert(sv.xr[i],i):'',key:'s'+k+i,nw:k==='it'&&i===svAdd}),{r:[[act,'ویرایش','edit','#3b6fd6']],l:buyRowLocked(k,i)?[]:[['svRowDel','حذف','trash','#d23c48']],data:{k,i}});
  const PG=pvGroups(sv.pays,sv.xr||[]);
  sv.items.forEach((it,i)=>{const c=itCalc(it,sv.rate,sv.tax);R.push(row('it',i,'svItEdit',d6Ico('sell'),amnTagW(dkTag('sell'),it),esc(it.k)+(it.sh===1?' شرطی':'')+dsH(it),itDet(it,sv.rate,sv.tax),sv.rate?eff(-c.tot):'<small class="d6nr">نرخ را بزنید</small>',xrPh(it),amnBarH(it,'it',i,'s')))});
  (sv.xr||[]).forEach((x,i)=>{if(PG.sx.has(i))return;const C=xrCalc(x,sv.rate),R0=xrR(x,C.amount),k=dkOfX(x);R.push(row('xr',i,'svXrEdit',d6Ico(k,'coin'),amnTagW(dkTag(k),x),esc(xrLab(x))+dsH(x)+n7H(x,C),xrDet(x,C,sv.rate),eff(R0)+eff(C.e,x.a==='gold'?'g':x.a),xrPh(x),amnBarH(x,'xr',i,'s')))});
  // v133.5 خواسته صاحب اپ، تخفیف قدیمی سند هم پس از ردیف‌های تسویه می‌آید.
  eachDocPay(sv.pays,(p,i)=>{if(PG.sp.has(i))return;const out=pAmt(p)<0,M=payOnCustomerPos(p)?PM.pos:PM[p.m]||PM.cash;R.push(row('py',i,p.m==='wd'?'svWdRow':'svPayEdit',M.i,dkTag(pyTagK(p)),esc(pyLab(p)),pyDet(p,sv.edit&&sv.edit.tx),p.m==='chk'&&!pAmt(p)?chkAmH(p):eff(pAmt(p)),pyPhs(p),p.m==='dep'?depActs(p,'s'+i):pyActs(p,svCu(),sv.edit&&sv.edit.tx,sv.edit?sv.edit.no:'')))},()=>{
    wdRowsHTML(svCu(),sv.edit?sv.edit.no:null).forEach(h=>R.push(h));
    PG.L.forEach(G=>R.push(row('pv',G.id,'svPvEdit','clock',dkTag(G.dir),'مانده قبلی',pvSub(G,sv.pays,sv.xr||[]),pvEffs(G,sv.pays,sv.xr||[],x=>xrCalc(x,sv.rate).e),pvPh(G,sv.pays,sv.xr||[]),'',rowPrev(G,sv))));
  });
  if(+sv.disc)R.push(row('dc',0,'svDisc','tag','','تخفیف','از جمع سند کم می‌شود',eff(+sv.disc)));
  if(!R.length)return '';
  const nI=sv.items.length;
  return `<div class="d6sh"><b>${ic('inv')} ردیف‌های سند</b><small>${nI?toFa(nI)+' قلم کالا، ':''}${toFa(R.length)} ردیف</small></div>${dtbH(n7Sv(),fvSvH())}<div class="d6rows d7">${R.join('')}</div>`}
/* v61.11: کارت «جمع سند» برداشته شد؛ جزئیات (پنجره کوچک)، شمارنده و تپش همه در خانه «این سند» نوار مانده پایین است */
/* نوار مانده‌ها پایین صفحه (ثابت هنگام پیمایش): قبلی · این سند · نهایی برای ریالی، طلایی، سکه و ارز */
/* v61.13: نوار پایین جمع‌وجور: یک خط مانده نهایی هر جنس (بدون بریده شدن عدد) + دکمه ثبت با جمع سند.
   جزئیات (بهای طلا، اجرت، سود، مالیات، تخفیف، پرداخت‌ها و جدول قبلی · این سند · نهایی) در پنجره‌ای که با زدن نوار بالا می‌آید */
/* v61.43: مانده حساب بدون همین سند — وقتی سند ثبت خودکار شده (پس‌زمینه) یا برای ویرایش باز است، نسخه ثبت‌شده‌اش قبلاً
   در حساب هست؛ اگر کنار گذاشته نشود مانده سند دو بار شمرده می‌شود (مانده قبلی غلط) */
function svCuBal(c){if(!c)return {R:0,G:0,X:{}};if(!sv||!sv.edit)return cuBal(c);const sk=new Set([String(sv.edit.tx)]),t0=(c.txs||[]).find(x=>String(x.id)===String(sv.edit.tx));
  if(t0)try{txLinked(c,t0).forEach(z=>{if(z.c===c)sk.add(String(z.t.id))})}catch(_){}return cuBal(c,sk)}
function svBalL(){const c=svCu(),T=svTot(),b=c?svCuBal(c):{R:0,G:0,X:{}},gc=sv.gconv&&T.rest>0&&sv.rate;
  const dr=-T.rest+(gc?T.rest:0),dg=Math.round((T.ge-(gc?T.rest/sv.rate:0))*1000)/1000;
  const keys=[...new Set([...Object.keys(b.X||{}),...Object.keys(T.xe||{})])];
  const rd=(k,v)=>k==='r'?Math.round(v):k==='g'?Math.round(v*1000)/1000:Math.round(v*100)/100;
  return [['r',b.R,dr],['g',b.G,dg],...keys.map(k=>[k,(b.X||{})[k]||0,(T.xe||{})[k]||0])].filter(([k,p,d],i)=>i===0||d||(c&&p))/* v69.0: مانده قبلی ارز/سکه مشتری هم (نه فقط طلا) */.map(([k,p,d])=>[k,rd(k,p),rd(k,d),rd(k,p+d)])}
/* v61.46: پایین سند = یک کارت که خودش دکمه تسویه است (خواسته صاحب اپ): مانده قبلی، این سند (جمع یا مانده سند)، و مانده نهایی پررنگ؛
   رنگ کل کارت از مانده نهایی (قرمز طلبکاریم / آبی بدهکاریم / سبز تسویه)؛ زدن = تسویه، نگه داشتن = جزئیات فاکتور.
   طلا و سکه/ارز (اگر هست) یک خط کوچک زیرش: قبلی · سند · نهایی */
const ftCls=v=>v<0?'d':v>0?'c':'z';
function svFtIn(){if(!sv)return '';const c=svCu(),ready=!!(sv.rate||!svHasG()),has=svRows();if(!has&&!c)return '';/* v69.0 (خواسته صاحب اپ): سند تازه با مشتری = همین کارت پایین با مانده قبلی (نه ردیف بالا) */if(!has&&c&&cuZero(svCuBal(c)))return '';
  if(!ready)return `<div class="iv8b iv9b"><button type="button" class="f3c f3w" data-act="svSave"><small>مانده سند</small><span class="ftw">اول مظنه را وارد کنید</span></button></div>`;
  /* v61.57: همان جدول مانده‌های سند ثبت‌شده (balGrid)؛ زدن هر قاب = تسویه همان مانده، نگه داشتن = جزئیات فاکتور */
  const L=svBalL(),get=k=>L.find(z=>z[0]===k)||[k,0,0,0],R=[get('r')];if(c||L.some(z=>z[0]==='g'&&(z[1]||z[2]||z[3])))R.push(get('g'));L.forEach(z=>{if(z[0]!=='r'&&z[0]!=='g'&&(z[1]||z[2]||z[3]))R.push(z)});
  const cols=!c?[{lab:sv.pays.length?'مانده سند':'جمع سند',ix:2,w:'d',m:1}]:[{lab:'قبلی',ix:1,w:'p'},{lab:sv.pays.length?'مانده سند':'این سند',ix:2,w:'d'},{lab:'نهایی',ix:3,w:'f',m:1}];
  return balGrid(R.map(z=>[z[0],...cols.map(cl=>z[cl.ix])]),cols,{act:'svBal'})}/* v75.7 (خواسته صاحب اپ): سند تازه هم فلش پیش‌نمایش دارد — قبلی، این سند، نهایی */
function tween(el,to){if(!el)return;const from=+el.dataset.v||0;el.dataset.v=to;if(from===to||matchMedia('(prefers-reduced-motion: reduce)').matches||cupOff()){el.textContent=fmt(to);return}const t0=performance.now(),D=420,O={};cancelAnimationFrame(el._r);
  const st=n=>{const k=cupEnd(O,n)?1:Math.min(1,(n-t0)/D),e=1-Math.pow(1-k,3);el.textContent=fmt(Math.round(from+(to-from)*e));if(k<1)el._r=requestAnimationFrame(st)};el._r=requestAnimationFrame(st)}
function svRe(){numMorph('#svRows .d6e b,#svFt .iv8c .fz>b,#stPv .stam .fz>b',()=>svRe0())}
function svRe0(){const set=(id,h)=>{const e=$(id);if(e)e.innerHTML=h};set('drPending',docReviewPending());set('svRows',svRowsHTML());
  document.querySelectorAll('.d6rt').forEach(l=>l.classList.toggle('need',!sv.rate));const g=$('svFt');if(g)g.innerHTML=svFtIn();svCuBSync();qaCalc();
  svBindRest();svAdd=-1}
/* v61.34: نگه داشتن دکمه «تسویه» = جزئیات کامل سند (خواسته صاحب اپ): بهای طلا، اجرت، سود، مالیات، فروش و خرید، تخفیف،
   دریافت‌ها و پرداخت‌ها، مانده این سند، و برای هر جنس قبلی / این سند / نهایی. زدن کوتاه همان تسویه است. */
/* v61.40: جزئیات فاکتور (نه مانده‌ها — مانده در نوار پایین سند است): ریز هر ردیف (بهای کالا، اجرت، سود، مالیات، مبلغ کل)،
   جمع‌های فاکتور، و دریافت/پرداخت‌های همین سند */
const rdN=v=>`<span class="rdn" data-n="${Math.round(Math.abs(v))}">${fmt(Math.abs(v))}</span>`;
/* v61.46: جزئیات فاکتور فشرده و مرتب (خواسته صاحب اپ: «خیلی بزرگ و نامنظم»): یک صورت‌حساب با ستون عدد هم‌تراز —
   هر ردیف: نام و مشخصات در یک خط کوچک، مبلغ کل؛ زیرش ریز بها/اجرت/سود/مالیات کوچک و کم‌رنگ. جمع‌ها بدون تکرار ریز:
   جمع فروش، خرید از مشتری، تخفیف، جمع فاکتور؛ بعد دریافت/پرداخت و مانده سند. */
// v133.8 خواسته صاحب اپ، برگهٔ جزئیات فاکتور با نگه داشتن مانده هم همان مشخصات را دارد.
const dtL=(l,v,cl,icon)=>`<div class="dtl${cl?' '+cl:''}"><span>${icon?ic(icon):rowSpecIcon(l)}${l}</span><b>${v}</b></div>`;
function svRowDet(doc){const R=[];
  sv.items.forEach(it=>{const c=itCalc(it,sv.rate,sv.tax),J=ajPT(it);
    const sub=[dtL('بها',fmt(c.gold)),it.ab?'':dtL('اجرت'+(J.P||J.T?' '+[J.P?toFa(J.P)+'٪':'',J.T?fmt(J.T)+' ت':''].filter(Boolean).join(' + '):''),fmt(c.aj)),dtL('سود '+prLab(it).replace(' تومان',' ت'),fmt(c.pr)),c.tax?dtL('مالیات ۱۰٪',fmt(c.tax)):''].join('');
    R.push(`<div class="dtr"><div class="dth"><span class="dtn"><b>${ic('dSell')}${esc(it.k)}${dsH(it)}</b><small>${it.pz&&+it.cnt?qFmt(it.cnt)+' عدد · ':''}${wFmt(it.w)} گرم · ${esc(toFa(it.ay||750))}${+it.mz?' · مظنه '+fmt(it.mz):''}${c.fx?' · دستی':''}</small></span><b class="dtv d">${rdN(c.tot)}</b></div><div class="dts">${sub}</div>${rowCredit(it,doc)}</div>`)});
  (sv.xr||[]).forEach(x=>{const C=xrCalc(x,sv.rate),g=x.a==='gold',m=x.t==='sell'||x.t==='buy',u=g?'گرم':(XA[x.a]||{}).u||'';if(!m&&!C.n)return;const buy=x.t==='buy'||x.t==='in';
    const rate=buyUnitPrice(x,C);
    const unit=rate?((!g||x.pul?rate.view!=='off':buyRowPrefs(x).final)?rate.label+' '+fmt(rate.final):''):m?(g?'هر گرم ':'هر '+esc(u||'واحد')+' ')+fmt(C.pg):'';
    R.push(`<div class="dtr"><div class="dth"><span class="dtn"><b>${ic(d6Ico(dkOfX(x),'coin'))}${esc(xrLab(x))}${dsH(x)}</b><small>${x.pz&&+x.cnt?qFmt(x.cnt)+' عدد · ':''}${g?wFmt(C.n)+' گرم · '+toFa(x.ay||750):qFmt(C.n)+' '+esc(u)}${unit?' · '+unit:''}${C.fx?' · دستی':''}${!m&&C.q0!=null?' · '+xrAjTx(x,C):''}</small></span>${m||C.amount?`<b class="dtv ${buy?'c':'d'}">${buy?'<bdi dir="ltr">− '+rdN(C.amount)+'</bdi>':rdN(C.amount)}</b>`:`<b class="dtv z">${x.t==='in'?'دریافت':'تحویل'}</b>`}</div>${rowCredit(x,doc)}</div>`)});
  return R.length?`<div class="dtg"><div class="dtt">ردیف‌ها <i>${toFa(R.length)}</i><span>تومان</span></div><div class="dtc">${R.join('')}</div></div>`:''}
function svDetHTML(o){o=o||{};const c=svCu(),T=svTot(),ng=v=>'<bdi dir="ltr">− '+fmt(v)+'</bdi>',dc=T.total>0?'d':T.total<0?'c':'z',R=T.rest,rc=R>0?'d':R<0?'c':'z';
  const sale=T.sub+T.xs,tot=[sale&&(T.xb||T.disc)?dtL('جمع فروش',fmt(sale)):'',T.tax?dtL('مالیات <i>داخل فروش</i>',fmt(T.tax),'mu'):'',T.xb?dtL('خرید از مشتری',ng(T.xb)):'',T.disc?dtL('تخفیف',ng(T.disc)):''].join('');
  // v133.5 خواسته صاحب اپ، ترتیب یکسان در جزئیات تسویه.
  // v133.8 خواسته صاحب اپ، جزئیات پرداخت در برگهٔ فاکتور.
  const doc=rowDraftDoc(c);
  const pays=orderedDocPays(sv.pays).map(p=>{const o=pAmt(p)<0;return dtL(esc(pyLab(p))+`<i>${o?'پرداخت':'دریافت'}</i>`,fmt(Math.abs(pAmt(p))),'',(PM[p.m]||PM.cash).i)+rowCredit(p,doc)}).join('');
  return `<div class="sh-h"><div><b>جزئیات فاکتور${sv.edit?' '+toFa(sv.edit.no):''}</b><small class="shsub">${esc(c?cuName(c):'بدون مشتری')}${sv.rate?' · مظنه '+fmt(sv.mz||Math.round(sv.rate*MZK)):''}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="svdet dt">${svRowDet(doc)}
  <div class="dtg"><div class="dtc">${tot}<div class="dtl sum ${dc}"><span>${T.total<0?'خالص خرید':'جمع فاکتور'}<em>${T.total?ourLab(-T.total):'تسویه'}</em></span><b>${rdN(T.total)}</b></div>
  ${pays?pays+`<div class="dtl sum ${rc}"><span>مانده سند<em>${ourLab(-R)}</em></span><b>${rdN(R)}</b></div>`:''}</div></div></div>
  <div class="drTools drSummary">${o.inv?(can('debt')?rowTool('invEdit','edit','ویرایش سند','','primary'):''):rowTool('svDetGo','check','تسویه','','primary')}</div>`}
/* شمارش عددها از صفر (یک بار، با باز شدن پنجره) */
function rdCount(root){if(!root)return;root.querySelectorAll('.rdn[data-n]').forEach((el,i)=>{const to=+el.dataset.n;if(RM()||!to||cupOff()){el.textContent=fmt(to);return}el.textContent=fmt(0);const t0=performance.now()+120+i*60,D=520,O={};
  const st=n=>{const k=cupEnd(O,n)?1:Math.max(0,Math.min(1,(n-t0)/D)),e=1-Math.pow(1-k,3);el.textContent=fmt(Math.round(to*e));if(k<1)requestAnimationFrame(st)};requestAnimationFrame(st)})}
ACT.svDetGo=()=>{const current=docFormGuard();closeSheet();setTimeout(()=>{if(current())ACT.svSave()},60)};
/* v61.43: انگشت بعد از باز شدن جزئیات هنوز روی صفحه است؛ آیفون آن را «نگه داشتن روی متن» می‌گیرد و متن انتخاب می‌شود.
   تا انگشت برداشته نشده هیچ انتخابی شروع نمی‌شود و هر انتخابی پاک می‌شود؛ متن پنجره جزئیات هم اصلاً انتخاب‌شدنی نیست */
let lpHold=0;document.addEventListener('selectstart',e=>{if(lpHold)e.preventDefault()},true);
['pointerup','pointercancel','touchend','touchcancel'].forEach(ev=>document.addEventListener(ev,()=>{if(lpHold){lpHold=0;try{getSelection().removeAllRanges()}catch(_){}}},true));
(()=>{let tm=0,x0=0,y0=0,btn=null;const cancel=()=>{clearTimeout(tm);tm=0};
  document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('#act .svgo,#act .iv8b');if(!b||!(cur==='sell'&&sv||cur==='inv'&&invGet()))return;b._lp=0;btn=b;x0=e.clientX;y0=e.clientY;cancel();
    tm=setTimeout(()=>{tm=0;b._lp=1;lpHold=1;try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}sheet(cur==='inv'?invDetHTML():svDetHTML());const P=document.querySelector('.svdet');if(P){bpRise(P,'.dtg');rdCount(P);phPaint(P)}},460)},true);
  document.addEventListener('pointermove',e=>{if(tm&&(Math.abs(e.clientX-x0)>10||Math.abs(e.clientY-y0)>10))cancel()},true);
  ['pointerup','pointercancel','scroll'].forEach(ev=>document.addEventListener(ev,cancel,true));
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#act .svgo,#act .iv8b');if(b&&b._lp){b._lp=0;e.stopPropagation();e.preventDefault()}},true);
  document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('#act .svgo,#act .iv8b'))e.preventDefault()},true)})();
/* v61.35: عکس سکه — چند عکس برای هر ردیف سکه (x.imgs، اولی هم در x.img برای داده‌های قبلی)؛ دوربین همان لحظه یا گالری،
   در اندروید و آیفون. عکس‌ها مثل رسیدها در IndexedDB و روی سرور (imgPut). */
const xrPh=x=>Array.isArray(x.imgs)?x.imgs.slice():x.img?[x.img]:[];
/* v61.47 (خواسته صاحب اپ): عکس برای همه کالاهای خرید و فروش (نه فقط سکه) — جمع‌وجور: یک خط با عکس‌های کوچک و یک «+»؛
   «+» مثل رسید واریزی‌ها پنجره عکس را باز می‌کند (گالری، دوربین، بزرگ‌نمایی، چرخش، برش، حذف — همان openGal با GAL.k='row')؛
   عکس اول روی آیکون ردیف سند می‌نشیند و زدن روی آن عکس را بزرگ نشان می‌دهد (ردیف سند و صفحه نمایش سند) */
/* v61.72 (خواسته صاحب اپ): رسید برای ردیف‌های دریافت/پرداخت هم (ردیف در حال ویرایش a.p، یا فرم پنجره تسویه CK با GAL.ck) */
/* v61.82 (خواسته صاحب اپ: «همه سندها عکس داشته باشد»): عکس برای همه ردیف‌ها — تخفیف و مانده قبلی هم */
const PHNO=[],phRc=x=>!!x&&(x===(sv&&sv.qa&&sv.qa.p)||(typeof CK!=='undefined'&&x===CK));
const phT=()=>{if(typeof GAL!=='undefined'&&GAL&&GAL.ck&&document.querySelector('#sheet .galg,#sheet .ckw,#zv:not(.hide)'))return typeof CK!=='undefined'&&CK&&CK.m?CK:null;const a=sv&&sv.qa;if(!a)return null;if(a.p)return PHNO.includes(a.p.m)?null:a.p;if(a.x)return a.x;if(a.pv)return a.pv;return a.k?a:null};
const phName=x=>x===(sv&&sv.qa&&sv.qa.pv)?'مانده قبلی':x===(typeof CK!=='undefined'&&CK)?(((ckOut()?CKO:CKT).find(z=>z[0]===x.m)||[])[1]||'رسید'):x===(sv&&sv.qa&&sv.qa.p)?pyLab({...x,amount:(x.dir==='out'&&x.m!=='pos'?-1:1)*(+x.amount||0)}):x===(sv&&sv.qa)?(x.ab?'آبشده':x.k||'کالا'):xrLab(x);
const phAmt=x=>{try{if(x===(sv&&sv.qa&&sv.qa.pv))return +x.r||0;return phRc(x)?(+x.amount||0):x===(sv&&sv.qa)?itCalc(qaIt(x),sv.rate,sv.tax).tot||0:xrCalc(x,sv.rate).amount||0}catch(_){return 0}};
/* v124.8 (صاحب اپ: «لودینگ عکس‌ها خیلی زمان می‌برد»): عکس‌های کوچک صفحه = نسخه کوچک هر عکس (imgThumb، ۴۰۰ پیکسل) و چهار تا هم‌زمان؛
   قبلاً برای هر کاشی کوچک کل عکس (حدود ۳۰۰ کیلوبایت) از سرور، آن هم یکی‌یکی پشت سر هم، دانلود می‌شد. کارت ملی (cuidp) همان عکس کامل. */
async function phPaint(root){const L=[...(root||document).querySelectorAll('img[data-ik]:not([src])')].filter(im=>!im._ph);L.forEach(im=>{im._ph=1});let i=0;
  const W=async()=>{while(i<L.length){const im=L[i++];if(!im.isConnected)continue;const full=!!im.closest('.cuidp');let v=null;try{v=full?await imgGet(im.dataset.ik):await imgThumb(im.dataset.ik)}catch(e){}
    if(v&&im.isConnected)im.src=v;else if(im.isConnected){im._ph=0;const p=im.closest('.ph,.stpht,.cuidp');if(p)p.classList.add('miss')}}};await Promise.all([W(),W(),W(),W()])}
function stPhHTML(x0){const x=x0||phT();if(!x)return '';const K=xrPh(x),rc=phRc(x);
  return `<div class="stph2"><span class="stphl2"><small>${ic('cam')}${K.length?toFa(K.length)+' عکس':rc?'عکس رسید':x===(sv&&sv.qa&&sv.qa.pv)?'عکس':'عکس کالا'}</small>${K.map((k,i)=>`<button type="button" class="stpht${typeof prvCls==='function'?prvCls(x,k):''}" data-act="${x===(typeof CK!=='undefined'&&CK)?'ckPhV':'rowPhV'}" data-i="${i}" aria-label="دیدن عکس"><img data-ik="${esc(k)}" alt=""></button>`).join('')}</span>${phPair(x===(typeof CK!=='undefined'&&CK)?{k:'row',ck:1}:{k:'row'},{cls:'sm'})}</div>`}
ACT.rowGal=()=>{if(!phT())return;qaRead();openGal({k:'row'})};
ACT.rowPhV=d=>{if(!phT())return;GAL={k:'row'};zvOpen(+d.i||0)};
/* عکس ردیف ثبت‌شده: فقط دیدن (data-ks = کلیدها با «,») */
ACT.rowPhS=d=>{const K=String(d.ks||'').split(',').filter(Boolean);if(!K.length)return;GAL={k:'view',keys:K,name:d.n||'عکس کالا'};zvOpen(0)};
function svBindRest(){phPaint($('svRows'));const G=$('svGc');if(G)G.onchange=()=>{sv.gconv=G.checked;svKeep();svRe()};const T=$('svT');if(T)T.onchange=()=>{sv.tax=T.checked;ls.set('m_tax',sv.tax);svKeep();svRe()}}
/* v70.6 (خواسته صاحب اپ): با ورود به سند تازه فهرست «آخرین حساب‌ها» خودش باز نمی‌شود (v70.2 باز می‌کرد)؛ زدن روی جستجو بازش می‌کند.
   ساخته شدن دوباره صفحه (همگام‌سازی و…) فهرستی را که کاربر باز کرده نمی‌بندد */
function svBindCu(){const Q=$('svQ');if(!Q)return;if(svCu()||svRows()||clean(Q.value))svQO=0;const cr=()=>{srchSwap('svCr',svCrHTML());phPaint($('svCr'))};if(svQO){const r=$('svCr');if(r){r.innerHTML=svCrHTML();phPaint(r)}}
  kb2(Q,()=>svQO||!!clean(Q.value),()=>{svQO=1;cr();const w=Q.closest('.d6pick');try{(w||Q).scrollIntoView({block:'start',behavior:RM()?'auto':'smooth'})}catch(_){}});
  const out=e=>{if(!Q.isConnected){document.removeEventListener('pointerdown',out,true);return}if(!svQO||clean(Q.value)||document.activeElement===Q)return;const w=Q.closest('.d6pick');if(w&&w.contains(e.target))return;svQO=0;Q.readOnly=true;cr()};document.addEventListener('pointerdown',out,true);Q.oninput=()=>{sv.q=Q.value;/* v99.1: ساخت سبک هنگام تایپ */liteType(Q,()=>{const r=$('svCr');if(!r)return;const y=LITE.on?0:r.scrollTop;r.innerHTML=svCrHTML();if(typeof phPaint==='function')phPaint(r);r.scrollTop=y},16)};Q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(Q._t);sv.q=Q.value;const r=$('svCr');if(r)r.innerHTML=svCrHTML();const f=document.querySelector('#svCr [data-act=svCu]');if(f)svPick(f.dataset.id);else if(clean(Q.value))ACT.svCuNew()}};const C=$('svCr');if(C)C.onpointerdown=e=>{if(document.activeElement===Q&&e.target.closest('button'))e.preventDefault()}}
// v137.4 خواسته صاحب اپ، هنگام همگام‌سازی مانده و شماره سند تازه شوند و کادر ثبت ردیف، مقدار و صفحه‌کلید همان‌جا بمانند.
function svRemotePaint(){
  if(!sv||!$('qa')||!$('svFt'))return false;
  const c=svCu();if(sv.cuId&&!c)return false;
  xaSync();svUsed=goodsUsed();
  const put=(el,html,outer=false)=>{
    if(!el)return false;
    const box=document.createElement('template');box.innerHTML=html;
    const b=box.content;
    if(outer){if(el.isEqualNode(b.firstElementChild))return false;el.replaceWith(b)}
    else{
      if(el.childNodes.length===b.childNodes.length&&[...el.childNodes].every((n,i)=>n.isEqualNode(b.childNodes[i])))return false;
      el.replaceChildren(b)
    }
    return true
  };
  if(c)put($('bar').querySelector('.cuh9'),cuHead(c,dnSvT()),true);
  else if($('svCr')&&put($('svCr'),svCrHTML()))phPaint($('svCr'));
  put($('view').querySelector('.d6no>b'),'<i class="dckl">کد</i>'+esc(toFa(svNumber())));
  put($('svCn'),svCnHTML(),true);
  // v137.4 خواسته صاحب اپ، عدد موجودی فهرست باز هم تازه شود، بدون بستن جستجو یا برگشت به اول کالاها.
  const list=$('qKs');
  if(list&&docShowsStock(sv.qa.d)){
    const y=list.firstElementChild?.scrollTop||0;
    if(put(list,dkList())&&list.firstElementChild){list.firstElementChild.classList.add('noan');list.firstElementChild.scrollTop=y}
  }
  put($('drPending'),docReviewPending());
  if(put($('svRows'),svRowsHTML()))svBindRest();
  put($('svFt'),svFtIn());svCuBSync();
  return true
}
function bindSell(){if(!sv)return;svBindCu();svCuBSync();phPaint($('svCu'));svBindRest();qaBind();if(typeof qaPin==='function')qaPin();const M=$('svM');TITLES.sell=sv.edit?'ویرایش سند '+toFa(sv.edit.no):'سند جدید';
  const setRate=(r,m)=>{sv.rate=r;sv.mz=m;if(r)ls.set('m_rate',r);if(m)ls.set('m_mz',m);const x=$('svRx'),w=$('svRate');if(x)x.innerHTML=rateX();if(w)w.classList.toggle('need',!r);svKeep();glPaint();clearTimeout(bindSell._t);bindSell._t=setTimeout(()=>{if(cur!=='sell')return;svRe();if(sv.qa.x){xrHint();if($('stI'))stPaint()}},140)};
  const ref=+sv.rate||+ls.get('m_rate',0)||0;
  if(M){selOnFocus(M);M.oninput=()=>{const v=num(M.value);if(!GLset&&sv.live){sv.live=0;glPaint()}M.value=v?v.toLocaleString('en-US'):'';const k=rtDetect(v,ref);sv.rk=k;const l=$('svRl');if(l)l.textContent=v?(k==='mz'?'مظنه':'هر گرم ۱۸'):'مظنه یا هر گرم';if(k==='mz')setRate(rOfMz(v),v);else setRate(v,mzOf(v))}}
  [M].forEach(el=>{if(el)el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const f=!svCu()?$('svQ'):$('qW')||$('xrW')||$('pyA');if(f)f.focus()}}});
  // v137.4 خواسته صاحب اپ، تمرکز اولیه پس از باز شدن پرداخت یا انتخاب کادر دیگر جابه‌جا نشود.
  const doc=sv,form=$('qa'),bound=performance.now();
  setTimeout(()=>{if(cur!=='sell'||!sv||sv!==doc||$('qa')!==form||qaPinned()||rrEditing()||window.__scrT>bound||!$('ov').classList.contains('hide'))return;const q=sv.qa||{},f=!svCu()?$('svQ'):q.p||q.x||q.pv?null:!sv.rate?M:null;if(f)f.focus()},380)}
/* ----- ثبت سند ----- */
/* v61.32: سند خودکار ثبت می‌شود (خواسته صاحب اپ): دکمه پایین «تسویه» است و پنجره تسویه را باز می‌کند؛
   هر دریافت (کارتخوان، حواله…) که در تسویه اضافه شود به همان سند برمی‌گردد. با بیرون رفتن از صفحه سند
   (دکمه برگشت، کشیدن، برگشت مرورگر) یا رفتن برنامه به پس‌زمینه، سند ثبت می‌شود؛ باز کردن دوباره فقط برای ویرایش است. */
const svSig=()=>sv?JSON.stringify([sv.cuId,sv.date,+sv.rate||0,+sv.mz||0,sv.items,sv.xr,sv.pays,!!sv.tax,+sv.disc||0,sv.dk||'',...(sv.pickPlan?[sv.pickPlan]:[]),...(sv.cashPlan?[sv.cashPlan]:[])]):'';
const svRows=()=>!!(sv&&(sv.items.length||sv.pays.length||(sv.xr||[]).length));
/* ردیف نیمه‌کاره‌ای که کامل است اول به سند اضافه می‌شود */
// v134.8 خواسته صاحب اپ، پیش از تمام شدن عکس از ثبت ناقص یا ثبت پس‌زمینه جلوگیری شود.
// v135.1 خواسته صاحب اپ، فقط فرم فعال اجازهٔ افزودن دارد. پیش‌نویس مبهم بدون تغییر می‌ماند.
function svFlush(){
  if(sv&&rowPhotoBusy===sv){toast('صبر کنید عکس ذخیره شود');return false}
  const a=sv.qa;if(!a)return true;
  if(a.choice&&a.choice!==docChoice(a)){toast('نوع ردیف تغییر کرده است. ردیف را دوباره انتخاب کنید',true);return false}
  if([a.k,a.x,a.p,a.pv].filter(Boolean).length>1){toast('فرم ردیف مبهم است. آن را ببندید و ردیف را دوباره انتخاب کنید',true);return false}
  if($('stI')){stRead();stTkC()}
  // v136.0 خواسته صاحب اپ، ردیف باز با وزن یا تعداد ناقص از ثبت کل سند جا نماند.
  if((a.x||a.k)&&!stMeasureOK())return false;
  const editing=a.editRow||a.i!=null||a.x?.i!=null||a.p?.i!=null||a.pv?.gid;
  if(a.pv&&(editing||pvHas(a.pv)))ACT.pvSave();
  else if(a.p&&(editing||+a.p.amount||adjPair(a.p)&&(a.p.g||a.p.why)))ACT.pySave();
  else if(a.x&&(editing||parseFloat(a.x.w)||parseFloat(a.x.q)||+a.x.am))ACT.xrSave();
  else if(a.k&&(editing||parseFloat(a.w)))ACT.qaAdd();
  else return !editing;
  return sv.qa!==a
}
/* خطای ثبت (خالی = قابل ثبت) */
function invLabContact(row){
  if(!row.lab||!(row.ab||row.a==='gold'&&row.cat==='آبشده'))return {};
  const name=nzName(row.lab),old=row.assayContact;
  const phone=old?.name===name?old.phone:asyIx().Z.get(name)?.T?.[0]?.t;
  return phone?{assayContact:{name,phone}}:{}
}
// v135.1 خواسته صاحب اپ، کنترل مشترک پیش از ثبت عادی، ثبت مستقیم و تبدیل واریزی به سند
function docIdentityError(doc){
  for(const [i,it] of (doc.items||[]).entries())if(!clean(it?.k||''))return 'نام کالای ردیف '+fmt(i+1)+' مشخص نیست';
  for(const [i,x] of (doc.xr||[]).entries())if(!clean(x?.a||'')||!Object.hasOwn(XT,x.t))return 'نوع معامله یا کالای ردیف '+fmt(i+1)+' مشخص نیست';
  // v136.0 خواسته صاحب اپ، پیش‌نویس و ثبت مستقیم هم به همان مقدار واقعی نیاز دارند.
  for(const rows of [doc.items,doc.xr])for(const [i,row] of (rows||[]).entries()){
    const b=tradeMeasureError(row);if(b)return 'ردیف '+fmt(i+1)+' · '+b.msg
  }
  // v135.2 خواسته صاحب اپ، مقصد نامشخص یا روش پرداخت ناشناخته نباید مثل نقد نمایش داده و ثبت شود
  for(const [i,p] of (doc.pays||[]).entries()){
    const n=fmt(i+1);
    if(!p||!Object.hasOwn(PM,p.m)&&p.m!=='blg')return 'نوع دریافت یا پرداخت ردیف '+n+' را بررسی کنید';
    if((p.bk||p.m==='cust')&&(!p.cuId||String(p.cuId)===String(doc.cuId)))return 'حساب مقابل ردیف '+n+' را دوباره انتخاب کنید';
    if(p.m==='dep'&&!p.entId)return 'واریزی مرتبط با ردیف '+n+' مشخص نیست. دوباره انتخاب کنید';
  }
  return ''
}
function svMoneyError(checkout=false){
  const reviewErr=wdSaveConflict(svCu());if(reviewErr)return reviewErr;
  // v135.2 خواسته صاحب اپ، با تغییر نرخ سند هم کنترل خرید تکرار شود
  const identity=docIdentityError(sv);if(identity)return identity;
  // v132.7 خواسته صاحب اپ، کنترل ماندهٔ تخصیص در ذخیره دستی، خودکار و چاپ
  const partError=pyAllocationError(svCu(),sv.pays,sv.edit?.tx);if(partError)return partError;
  if(sv.edit&&!svCu()?.txs?.some(t=>!t.del&&t.type==='inv'&&String(t.id)===String(sv.edit.tx)))return 'این سند حذف یا ویرایش شده است. آخرین نسخه را از حساب مشتری باز کنید';
  if(svHasG()&&(!Number.isSafeInteger(+sv.rate)||+sv.rate<=0))return 'قیمت هر گرم باید عدد صحیح و بیشتر از صفر باشد';
  for(const [i,p] of sv.pays.entries()){
    // v135.1 خواسته صاحب اپ، مبلغ واقعی چک امانی از اثر صفر آن بر مانده جداست.
    if(p.m==='chk'&&chkAm0(p)){
      if(+p.amount!==0||!Number.isSafeInteger(+p.cv)||+p.cv<=0)return 'مبلغ چک امانی ردیف '+fmt(i+1)+' معتبر نیست';
      continue
    }
    if(!Number.isSafeInteger(+p.amount)||+p.amount===0)return 'مبلغ ردیف دریافت یا پرداخت '+fmt(i+1)+' را به تومان و بیشتر از صفر وارد کنید';
  }
  // v131.0 جلوگیری از محاسبه با مقدار خراب یا جمع ناامن ردیف‌ها
  const invalidFee=row=>ajBadCount(row)||
    (row.ppUnit!=null&&(!(row.cnt>0)||!Number.isSafeInteger(+row.ppUnit)||row.ppUnit<0||+row.ppT!==row.ppUnit*row.cnt))||
    (row.ajUnit!=null&&(!(row.cnt>0)||!Number.isSafeInteger(+row.ajUnit)||row.ajUnit<0||+row.ajT!==row.ajUnit*row.cnt))||
    ['ajP','ajT','fb','fs','ppT','amT'].some(k=>row[k]!=null&&(!Number.isFinite(+row[k])||+row[k]<0||+row[k]>Number.MAX_SAFE_INTEGER))||
    (row.pp!=null&&!Number.isFinite(+row.pp));
  for(const [i,it] of sv.items.entries()){
    if(invalidFee(it))return 'اجرت، سود یا مبلغ کالای '+fmt(i+1)+' معتبر نیست';
    const C=itCalc(it,sv.rate,sv.tax);
    if(![C.gold,C.aj,C.pr,C.tax,C.tot].every(Number.isSafeInteger)||C.tot<=0||C.tax<0)return 'مبلغ یا مالیات کالای '+fmt(i+1)+' را بررسی کنید';
    if(!Number.isFinite(+it.w)||+it.w<=0||!ayValid(+(it.ay??750)))return 'وزن یا عیار کالای '+fmt(i+1)+' معتبر نیست';
  }
  for(const [i,x] of (sv.xr||[]).entries()){
    if(invalidFee(x)||+x.pp<0)return 'فی، اجرت، سود یا مبلغ ردیف '+fmt(i+1)+' معتبر نیست';
    const C=xrCalc(x,sv.rate);
    if(!Number.isFinite(C.n)||C.n<=0||!Number.isFinite(C.q)||C.q<=0||!Number.isSafeInteger(C.amount)||x.a==='gold'&&!ayValid(+(x.ay??750)))return 'وزن، تعداد یا عیار ردیف '+fmt(i+1)+' را بررسی کنید';
    if(['buy','sell'].includes(x.t)&&(!Number.isSafeInteger(C.amount)||C.amount<=0))return 'قیمت یا مبلغ خرید و فروش ردیف '+fmt(i+1)+' معتبر نیست';
  }
  const T=svTot();
  if(![T.total,T.paid,T.rest,T.sub,T.xs,T.xb].every(Number.isSafeInteger))return 'مبلغ سند خارج از محدودهٔ محاسبه است. مبلغ و تعداد ردیف‌ها را بررسی کنید';
  if(!Number.isSafeInteger(+(sv.disc??0))||+sv.disc<0||+(sv.disc??0)!==T.disc)return 'تخفیف باید بین صفر و مبلغ فروش باشد';
  // v135.3 خواسته صاحب اپ، کنترل‌های اصلی بدون استثنا قبل از مجوز مدیر اجرا می‌شوند
  return docReviewBlock(checkout)
}
// v130.2 خواسته صاحب اپ: کنترل نوبت پیش از هر نوع ثبت
// v134.8 خواسته صاحب اپ، ویرایش منقضی یا نسخهٔ تکراری هرگز تبدیل به سند تازه نشود.
// v135.1 خواسته صاحب اپ، تغییر هم‌زمان ردیف‌های همین شناسه در فاصلهٔ باز کردن تا ثبت
function svEditSource(t){return sj([t.items,t.xr,t.pays,t.rate,t.mz,t.tax,t.disc,t.gc,...(t.review?[t.review]:[])])}
function svEditRef(t){return {tx:t.id,no:t.no,source:svEditSource(t)}}
function svConflict(c){
  if(!c||!sv)return '';
  const live=sv.edit&&(c.txs||[]).find(t=>String(t.id)===String(sv.edit.tx)&&!t.del);
  if(sv.edit&&(!live||sv.edit.source&&sv.edit.source!==svEditSource(live)))
    return 'این سند حذف یا ویرایش شده است. آخرین نسخه را از حساب باز کنید';
  if(buyLocked(live)&&purchaseLost(live,sv))return purchaseMsg;
  if(!sv.edit&&sv.tk&&(c.txs||[]).some(t=>svDraftLinked(sv,t)))
    return 'این پیش‌نویس قبلاً ثبت شده است. سند را از گردش حساب باز کنید';
  return ''
}
// v137.1 خواسته صاحب اپ، حوالهٔ قبلی بدون تغییر قابل ویرایش بماند.
function ckPeerReview(c){
  const old=sv.edit&&(c.txs||[]).find(t=>String(t.id)===String(sv.edit.tx)&&!t.del);
  return peerReviewRows(old)
}
function svErr(checkout=false){const c=svCu();if(svConflict(c))return svConflict(c);if(sv.cashPlan&&cashError(c))return cashError(c);if(sv.pickPlan&&pickupError(c))return pickupError(c);if(!c)return 'مشتری سند انتخاب نشده';if(!svRows())return 'سند ردیفی ندارد';if(svHasG()&&!sv.rate)return 'مظنه یا نرخ گرم زده نشده';
  const me=svMoneyError(checkout);if(me)return me;const abErr=abDocError();if(abErr)return abErr;
  const stockErr=saleDocumentError();if(stockErr)return stockErr;
  // v140.2 خواسته صاحب اپ، تغییر نرخ یا حذف ردیف تأمین طلا پس از افزودن خرید قلک.
  if(sv.xr?.some(x=>x._jarBuy||x._jarSell)){
    const remaining=ckJarGold();
    if(sv.xr.some(x=>(x._jarBuy||x._jarSell)&&((x._jarBuy?remaining:-remaining)<0||!(xrCalc(x,sv.rate).q>0))))
      return 'وزن ردیف قلک با ماندهٔ طلا سازگار نیست. وزن را بررسی کنید'
  }
  if(sv.pays.some(p=>p.m==='cust'&&String(p.cuId)===String(c.id)))return 'طرف حواله باید حساب دیگری باشد';
  for(const p of sv.pays)if(p.m==='cust'||p.bk){
    const bank=p.bk&&['pos','hav'].includes(p.m);
    const target=(bank?ckBkL():CU()).find(z=>String(z.id)===String(p.cuId));
    if(!target)return 'حساب «'+(p.cuName||'')+'» پیدا نشد';
    if(bank&&p.cuName&&p.cuName!==target.name)return 'نام حساب بانک تغییر کرده است. دوباره انتخاب کنید'
  }
  /* v127.1 */for(const x of sv.xr||[])if(x.hv&&!x.hm){if(String(x.cuId)===String(sv.cuId))return 'طرف «حواله طلا» همان مشتری سند است؛ حساب دیگری انتخاب کنید';if(!CU().some(z=>String(z.id)===String(x.cuId)))return 'حساب «'+(x.cuName||'')+'» (حواله طلا) پیدا نشد'}
  const peerErr=ckPeerReview(c);if(peerErr)return peerErr;
  const ix=sv.pays.some(p=>p.m==='dep')?oweIx():null;
  for(const p of sv.pays)if(p.m==='dep'){const x=validated().find(z=>String(z.id)===String(p.entId));const mine=sv.edit&&(x&&x.settles||[]).some(z=>z.byInv&&String(z.byInv.tx)===String(sv.edit.tx));if(x&&mine&&depAvail(x)<ckUsedDep(p.entId))return 'حواله به واریزی «'+(p.entName||'')+'» بیشتر از مانده آن است (حداکثر '+fmt(depAvail(x))+' تومان)';if(!x||x.del||(!mine&&!ckAvailableDeposit(x,ix))||depAvail(x)<ckUsedDep(p.entId))return 'واریزی «'+(p.entName||'')+'» دیگر قابل تسویه نیست؛ ردیفش را حذف کنید'}
  /* v90.9: کم یا حذف شدن تسویه واریزی‌ای که واریز بانکی‌اش ثبت شده «مانده» می‌سازد — مجوزش بررسی می‌شود */
  if(sv.edit){const c0=svCu(),t0=c0&&(c0.txs||[]).find(z=>String(z.id)===String(sv.edit.tx));for(const p of (t0&&t0.pays)||[]){if(p.m!=='dep')continue;const e=entries.find(z=>String(z.id)===String(p.entId));if(!e||!depBkFix(e)||remCan())continue;const z=(e.settles||[]).find(q=>q.id===p.stlId);if(z&&ckUsedDep(p.entId)<(+z.amount||0))return REMNO}}
  return ''}
/* ثبت واقعی سند (تازه یا جایگزین نسخه قبلی در ویرایش) — برمی‌گرداند {c,t} */
function svCommit(){const c=svCu();if(!c)throw Error('حساب سند در دسترس نیست. مشتری را دوباره بررسی کنید');const conflict=svConflict(c)||wdSaveConflict(c)||(window.__docMk?docIdentityError(sv)||docQuoteError(sv):svMoneyError());if(conflict)throw new Error(conflict);let depOld=null,depOff=null;/* v98.6: بدهی و واریزی‌های در راه پیش از ثبت (wdFit بعد از ثبت، 15q) */const R0=c?wdOwe(c):0,D0=c?wdPend(c):0;
  // v136.4 خواسته صاحب اپ، تا تکمیل ساخت نسخهٔ بعدی اصل سند و طرف مقابل را دست نزن.
  const OLD=sv.edit?(c.txs||[]).find(x=>String(x.id)===String(sv.edit.tx)&&!x.del):null;
  const linked=OLD?txLinked(c,OLD):[];
  if(OLD)depOld=depKeep(OLD);
  // v133.8 خواسته صاحب اپ، مسیر ثبت مستقیم و سندهای خودکار که پیش‌نویس ندارند.
  stampDocRows(sv);
  const T=svTot(),now=ns(),no=sv.edit?(OLD?.no||sv.edit.no):sv.printNo|| (sv.no0&&!invNoUsed(sv.no0)?sv.no0:invNext()),items=sv.items.map(it=>{const c2=itCalc(it,sv.rate,sv.tax),J=ajPT(it);return{...it,...invLabContact(it),ajP:J.P,ajT:J.T,gold:c2.gold,ajv:c2.aj,prv:c2.pr,taxv:c2.tax,tot:c2.tot}});
  const xr=sv.xr.map(x=>{const C=xrCalc(x,sv.rate);return{...x,...invLabContact(x),...((x.pgM||x.a!=='gold')&&C.fx?{rawPg:+x.pg}:{}),pg:C.pg,n:C.n,q750:x.a==='gold'?C.q:undefined,amount:C.amount,e:C.e,q0:C.q0,ajg:C.ajg,prg:C.prg}});
  // v140.2 خواسته صاحب اپ، نشان خرید از تسویه فقط برای کنترل پیش‌نویس است، در سند ذخیره نشود.
  for(const row of [...items,...xr]){delete row._ld;delete row._jarBuy;delete row._jarSell}
  // v133.5 خواسته صاحب اپ، ترتیب نهایی در نسخهٔ سند، بدون جابه‌جایی ردیف‌های فرم باز.
  const t={id:nid++,type:'inv',dk:sv.dk||undefined,no,date:sv.date,rate:sv.rate,mz:sv.mz||0,items,xr,tax:!!sv.tax,disc:T.disc,sub:T.sub,total:T.total,pays:orderedDocPays(sv.pays).map(p=>{const q=pyStamp({...p});delete q.xfId;delete q._ld;return q}),at:now,by:who()};
  // v131.1 خواسته صاحب اپ: ویرایش یا تغییر نام، مالک فروش را عوض نمی‌کند.
  // v135.3 خواسته صاحب اپ، علامت روی خود نسخهٔ ثبت‌شده است و سند جداگانه نمی‌سازد
  // v138.5 خواسته صاحب اپ، ثبت تصمیم قیمت همراه همان نسخهٔ خرید
  if(docFinalPass?.doc===sv&&docFinalPass.price)t.quoteApproval=docFinalPass.price;
  else if(docFinalPass?.doc===sv&&docFinalPass.issues.length)t.review={at:now,by:who(),user:ME.id,issues:docFinalPass.issues};
  if(OLD?.draftKey||sv.tk)t.draftKey=OLD?.draftKey||sv.tk;
  if(!OLD)t.authorId=t.quoteApproval?.requester||ME.id;else if(OLD.authorId!=null)t.authorId=OLD.authorId;
  if(!OLD&&t.quoteApproval?.requester)t.by=t.quoteApproval.requesterName;
  if(OLD?.printRef)t.printRef=OLD.printRef;else if(sv.printNo&&sv.printRef)t.printRef=sv.printRef;if(OLD){t.edOf=OLD.id;t.at0=OLD.at0||OLD.at;/* v103.4: سند زاده‌شده از واریزی پیوندش را با ویرایش از دست نمی‌دهد */if(OLD.dep!=null)t.dep=OLD.dep;else if(OLD.auto==='dep'&&OLD.entId!=null)t.dep=OLD.entId;if(OLD.by0||OLD.by)t.by0=OLD.by0||OLD.by;/* v103.0: ثبت‌کننده اول سند می‌ماند */t.cn=cnOf(c,OLD)||undefined}else t.cn=cnNext(c)
  const match=wdManualCandidate(c,OLD);
  // نمونهٔ ۱۳۹٫۴ خواسته صاحب اپ، تسویهٔ ماندهٔ خالص قبلاً از اصل خرید کم شده است.
  if(match&&!match.netRow)t.wdMatch=match;
  else if(!match&&OLD?.wdMatch&&t.pays.some(p=>p.m==='nm'&&pAmt(p)<0))t.wdMatch=OLD.wdMatch;
  if(T.ge)t.ge=T.ge;if(Object.keys(T.xe).length)t.xe=T.xe;/* v126.8 عکس‌های امانت (15zz-zzzz-zsg) */if(amnPhK(sv).length)t.amnI=amnPhK(sv);/* v127.0 عکس فاکتور طرف حساب */if(fvPhK(sv).length)t.fvI=fvPhK(sv);
  if(sv.gconv&&T.rest>0&&sv.rate)t.gc={r:T.rest,g:Math.round(T.rest/sv.rate*1000)/1000};
  if(sv.pickPlan){
    const {day}=sv.pickPlan; // v130.6 خواسته صاحب اپ: تحویل فقط با تاریخ
    t.delivery={day};c.goldPickup={day,tx:t.id};delete sv.pickPlan
  }else if(OLD?.delivery){
    t.delivery={...OLD.delivery};
    if(pickupAllowed(c)&&pickupMatches(c,OLD))c.goldPickup={...c.goldPickup,tx:t.id}
  }
  cwMark(c,t,OLD);/* v104.1: حواله مشتری به مشتری = در انتظار تأیید */
  for(const p of t.pays){
    // v135.4 خواسته صاحب اپ، حساب محدود فقط مقصد است. سرور طرف مقابل واقعی را ثبت می‌کند.
    delete p.settleOnly;
    if(p.bk&&['pos','hav'].includes(p.m)&&ckBkL().some(z=>z.settleOnly&&String(z.id)===String(p.cuId))){
      p.settleOnly=1;if(p.m==='hav')p.xfId=nid++;continue
    }
    if(p.m!=='cust'&&!p.bk||p.m==='pos')continue;/* v83.7: طرف مقابل = سند واقعی (15zt lnkMirror) */const x=lnkMirror(c,t,p,no,now);if(x)p.xfId=x.id}
  ghvCommit(c,t,no,now);/* v127.1 حواله طلا: سند طرف مقابل (15zz-zzzz-zsi) */
  // v130.3 خواسته صاحب اپ: موعد روی سند و یادآور همان دوره طلب، بدون تغییر ارقام
  if(match?.netRow)wdNetPost(t,match,now);
  (c.txs=c.txs||[]).push(t);
  // v136.4 خواسته صاحب اپ، پیش از کنار رفتن نسخهٔ قبلی، جایگزین با همان شماره در حساب است.
  if(OLD){
    const retired={del:true,delAt:now,delBy:t.by};
    Object.assign(OLD,retired,{edBy:1});
    for(const x of linked)Object.assign(x.t,retired);
    depOff=invDepOff(OLD,1)
  }
  if(sv.cashPlan){
    t.collectDay=sv.cashPlan.day;delete sv.cashPlan;
    memoClear();const orig=dueInfo(c,null,true);
    if(orig?.r)c.collectBy={day:t.collectDay,orig:{r:orig.r},tx:t.id}
  }else if(OLD?.collectDay){
    t.collectDay=OLD.collectDay;
    if(c.collectBy?.tx===OLD.id&&pickupAllowed(c))c.collectBy={...c.collectBy,tx:t.id}
  }
  // v132.7 خواسته صاحب اپ، شناسه و مبلغ اولیهٔ تخصیص همراه سند ذخیره شود.
  c.lastAt=now;posDaySyncAll(1);if(t.pays.some(p=>p.srcId!=null))saveS();ckDepApply(c,t,now,depOld,depOff);saveCu();
  // v134.9 خواسته صاحب اپ، حذف نسخهٔ محلی بعد از ثبت، حتی اگر پنجره پیش از برگشت بسته شود.
  if(sv.tk)svDropCopies(o=>o.tk===sv.tk&&String(o.cuId)===String(c.id),true);
  logA('cust',(t.review?'ثبت موقت · ':OLD?.review?'رفع خطا · ':OLD?'ویرایش ':'')+invTitle(t),cuName(c)+(items.length?' | '+items.map(i=>i.k+' '+wFmt(i.w)+' گرم').join('، '):'')+(xr.length?' | '+xr.map(xrLab).join('، '):'')+' | جمع '+fmt(T.total)+' تومان'+(T.paid?' | دریافت/پرداخت '+fmt(T.paid):''),{cu:c.id,tx:t.id,bill:{...hsBill(t,OLD),film:dcCommit(sv),trace:hfObserve(sv,null,true)}});
  if(!(typeof rsWill==='function'&&rsWill(c,t))){const dR=Math.round((txD(t).r||0)-(OLD?txD(OLD).r||0:0)),wm=wdFit(c,no,R0,D0,{dR,own:Math.round(txD(t).r||0),auto:!!window.__docMk||!!window.__audbg});if(wm){if(window.__audbg)toastBg(wm);else setTimeout(()=>toast(wm),900)}}

  rsAfter(c,t);/* v110.6: حواله رسیددار = تسویه واریزی (15zz-zzzd) */
  return {c,t}}
/* v61.96 (خواسته صاحب اپ): فاکتور / PDF از داخل خود سند (پیش از ثبت) — همان برگه فاکتور با ردیف‌های فعلی، بدون ثبت و بدون تغییر حساب‌ها */
function svDraftTx(){const c=svCu(),T=svTot(),items=sv.items.map(it=>{const c2=itCalc(it,sv.rate,sv.tax),J=ajPT(it);return{...it,...invLabContact(it),ajP:J.P,ajT:J.T,gold:c2.gold,ajv:c2.aj,prv:c2.pr,taxv:c2.tax,tot:c2.tot}}),xr=(sv.xr||[]).map(x=>{const C=xrCalc(x,sv.rate);return{...x,...invLabContact(x),...((x.pgM||x.a!=='gold')&&C.fx?{rawPg:+x.pg}:{}),pg:C.pg,n:C.n,q750:x.a==='gold'?C.q:undefined,amount:C.amount,e:C.e,q0:C.q0,ajg:C.ajg,prg:C.prg}});
  const O=sv.edit&&c?(c.txs||[]).find(x=>String(x.id)===String(sv.edit.tx)):null;
  // v140.2 خواسته صاحب اپ، نشان خرید از تسویه فقط برای کنترل پیش‌نویس است، در سند ذخیره نشود.
  for(const row of [...items,...xr]){delete row._ld;delete row._jarBuy;delete row._jarSell}
  // v133.5 خواسته صاحب اپ، ترتیب نهایی در نسخهٔ سند، بدون جابه‌جایی ردیف‌های فرم باز.
  const t={id:'draft',type:'inv',dk:sv.dk||undefined,no:svNumber(),date:sv.date,rate:sv.rate,mz:sv.mz||0,items,xr,tax:!!sv.tax,disc:T.disc,sub:T.sub,total:T.total,pays:orderedDocPays(sv.pays).map(p=>{const q={...p};delete q._ld;return q}),at:ns(),by:who(),draft:1};if(O){t.at0=O.at0||O.at;t.edOf=O.id}if(amnPhK(sv).length)t.amnI=amnPhK(sv);/* v127.0 عکس فاکتور طرف حساب */if(fvPhK(sv).length)t.fvI=fvPhK(sv);
  if(T.ge)t.ge=T.ge;if(Object.keys(T.xe).length)t.xe=T.xe;if(sv.gconv&&T.rest>0&&sv.rate)t.gc={r:T.rest,g:Math.round(T.rest/sv.rate*1000)/1000};
  if(sv.cashPlan&&!cashError(c))t.collectDay=sv.cashPlan.day;
  else if(O?.collectDay)t.collectDay=O.collectDay;
  if(sv.pickPlan&&!pickupError(c))t.delivery={day:sv.pickPlan.day};
  else if(O?.delivery)t.delivery={...O.delivery};
  if(O){const c2={...c,txs:(c.txs||[]).filter(x=>x!==O)};return {c:c2,t}}return {c,t}}
ACT.svPrint=async()=>{if(!sv)return;const e=!svCu()?'اول مشتری سند را انتخاب کنید':!svRows()?'سند هنوز ردیفی ندارد':svHasG()&&!sv.rate?'اول مظنه یا نرخ گرم را بزنید':'';if(e){toast(e,true);return}if(sv.qa&&(sv.qa.k||sv.qa.x||sv.qa.p||sv.qa.pv)&&$('stI'))stRead();
  // v135.1 خواسته صاحب اپ، پیش‌نمایش، نسخهٔ قبلی ردیف در حال ویرایش را فاکتور نکند.
  if(sv.qa?.editRow||sv.qa?.i!=null||sv.qa?.x?.i!=null||sv.qa?.p?.i!=null||sv.qa?.pv?.gid)return toast('پیش از چاپ، ویرایش ردیف را ذخیره کنید یا ببندید',true);
  const error=svConflict(svCu())||svMoneyError();if(error)return toast(error,true);
  const sig=svSig();
  try{if(!await prepareDraftNumber())return;const s=sv,X=svDraftTx();await invImgLoad(X.t);
    if(s!==sv)return;
    if(sig!==svSig()||!svCu()||svConflict(svCu())||svMoneyError())return toast('سند هنگام آماده‌سازی چاپ تغییر کرد. ردیف‌ها را بررسی کنید و دوباره چاپ بگیرید',true);
    openPrint(()=>invDoc(X.c,X.t))}
  catch(err){toast(err.message,true)}};
/* دکمه پایین سند: «تسویه» */
ACT.svSave=d=>{const c=svCu();if(!c){toast('مشتری سند را انتخاب کنید',true);const q=$('svQ');if(q){q.focus();q.scrollIntoView({behavior:'smooth',block:'center'})}return}
  if(!svFlush())return;const abErr=svMoneyError(true)||abDocError();if(abErr){toast(abErr,true);return}if(svConflict(c))return toast(svConflict(c),true);if(!svRows()&&!svRBal()&&!(d&&d.w==='f'&&svBalL().some(z=>z[3]))){toast('حساب این مشتری تسویه است؛ کالا، طلا یا سکه اضافه کنید',true);dkShow();return}
  if(svHasG()&&!sv.rate){toast('مظنه یا نرخ گرم را بزنید',true);$('svM').focus();return}
  const header=svHasG()&&hdrWarn();
  // v90.9: نرخ سند پرت از بازار
  if(header&&!header.hard&&warnGate('hdr|'+sv.rate,header,()=>ACT.svSave(d),'svM'))return;
  if(svRows()&&sv.dOk!==sv.date&&dateWarn()&&!dateWarn().hard){const w=dateWarn();askWarn({ok:'اصلاح می‌کنم',...w,go:()=>{sv.dOk=sv.date;svKeep();ACT.svSave(d)}});return}
  ckOpen(d?.w,d?.k)};
// v140.2 خواسته صاحب اپ، در سند تازه و ثبت‌شده هم ستون و هم جنس مانده را به تسویه بده.
ACT.svBal=d=>ACT.svSave(d);
/* خروج از صفحه سند → ثبت خودکار. نتیجه: true = ثبت شد */
let svAutoBusy=false;
function svAuto(why){if(!sv||svAutoBusy||rowPhotoBusy===sv)return false;svAutoBusy=true;try{
  window.__wauto=1;try{if(!svFlush()){svKeep();return false}}catch(e){svKeep();toast('ردیف ناتمام است؛ پیش‌نویس نگه داشته شد',true);return false}finally{window.__wauto=0} // v90.9: ثبت خودکار هنگام خروج، پنجره خطای ردیف نمی‌پرسد
  if(!svRows()){const c0=svCu(),t0=sv.edit&&c0&&(c0.txs||[]).find(x=>String(x.id)===String(sv.edit.tx)),emp=t0&&!(t0.items||[]).length&&!(t0.xr||[]).length&&!(t0.pays||[]).length;if(!sv.edit||emp){sv=null;draftLS.set('m_svd',null)}else{toast('همه ردیف‌ها برداشته شده؛ سند قبلی دست نخورد. برای حذف، از صفحه سند «حذف» را بزنید',true);sv=null;draftLS.set('m_svd',null)}return false}
  if(sv.edit&&sv.sig0&&svSig()===sv.sig0&&docFinalPass?.doc!==sv){if(why!=='bg'){sv=null;draftLS.set('m_svd',null)}return false}
  const er=svErr();if(er){svKeep();if(why!=='bg')toast('سند ثبت نشد: '+er+' · پیش‌نویس در صفحه مشتری ماند',true);return false}
  const fromInv=PARENT.sell==='inv',{c,t}=svCommit();
  if(why==='bg'){if(fromInv&&invV)invV.tx=t.id;sv.edit=svEditRef(t);sv.sig0=svSig();
    // نسخهٔ ذخیره‌شده فقط در ویرایشگر باز می‌ماند و پس از بارگذاری دوباره پیش‌نویس نیست.
    draftLS.set('m_svd',null);TITLES.sell='ویرایش سند '+toFa(t.no);return true}
  if(fromInv&&invV)invV.tx=t.id;sv=null;draftLS.set('m_svd',null);svAuto.last={c,t};toast(invTitle(t)+(t.review?' موقت ثبت شد':' ثبت شد'),'', 'دیدن سند',()=>invOpen(c.id,t.id));return true}
  finally{svAutoBusy=false}}
/* v61.83: باز شدن گالری/دوربین (input file) روی آیفون و اندروید صفحه را «پنهان» می‌کند؛ قبلاً همین ثبت خودکار ردیفِ در حال ورود را می‌بست
   (svFlush → pvSave/qaAdd → sv.qa خالی) و عکس انتخاب‌شده دیگر صاحبی نداشت و ثبت نمی‌شد. حالا تا انتخاب‌گر عکس باز است ثبت خودکار نمی‌شود. */
let PICKING=0;
document.addEventListener('click',e=>{const t=e.target;if(t&&t.tagName==='INPUT'&&t.type==='file')PICKING=Date.now()},true);
document.addEventListener('change',e=>{const t=e.target;if(t&&t.type==='file')PICKING=0},true);
document.addEventListener('cancel',e=>{const t=e.target;if(t&&t.type==='file')PICKING=0},true);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(PICKING){const p=PICKING;setTimeout(()=>{if(PICKING===p)PICKING=0},4000)}return}
  if(rowPhotoBusy||PCF||PICKING&&Date.now()-PICKING<10*60e3)return;
  if(cur==='sell'&&sv&&svRows()&&!svErr()&&(!sv.edit||svSig()!==sv.sig0))svAuto('bg')});
/* ================= نمایش سند ================= */
let invV=null;
function invOpen(cu,tx,fresh){if(cur==='ent')DST.push({k:'ent',id:entId,p:PARENT.ent});
  /* v91.1: ارجاع به سند حساب دیگر → جای فعلی برای برگشت نگه داشته می‌شود (IVR در 01-core) */
  if(cur==='inv'&&invV&&(String(invV.cu)!==String(cu)||String(invV.tx)!==String(tx)))IVR.push({pg:'inv',inv:{...invV},cu:custId,p:PARENT.inv});else if(cur==='cust'&&String(custId)!==String(cu))IVR.push({pg:'cust',cu:custId,p:PARENT.inv});
  // v133.2 خواسته صاحب اپ، آخرین سند یا نتیجهٔ جستجو مستقیماً به همان فهرست برمی‌گردد.
  invV={cu,tx,fresh:!!fresh};custId=cu;if(cur!=='inv')PARENT.inv=['custs','banks','bank','ent','stock'].includes(cur)?cur:'cust';closeSheet();go('inv')}
/* v66.0 (خواسته صاحب اپ: «سند رو به من نشون بده نه جزئیات»): تراکنش‌های قدیمی «دریافت/پرداخت وجه» (مثل تسویه واریزی پیش از v65)
   هم در همان صفحه سند باز می‌شوند؛ فقط نمای سند است (داده دست نمی‌خورد، ویرایش ندارد، حذف همان تراکنش را حذف می‌کند) */
const TXDOC=['pin','pout'];
const txDocV=t=>{const o=t.type==='pout',a=(+t.amount||0)*(o?-1:1),n=String(t.note||''),nm=(n.match(/«(.+?)»/)||[])[1]||'',tn=(n.match(/پیگیری\s*(\S+)/)||[])[1]||'',p=t.entId?{m:'dep',amount:a,entId:t.entId,entName:nm}:{m:'cash',amount:a};if(tn)p.tn=tn;if(t.img)p.img=t.img;
  return {id:t.id,type:'inv',legacy:t.type,no:'',dk:o?'out':'in',date:t.date,at:t.at,by:t.by,note:n,items:[],xr:[],pays:[p],total:0,ge:0}};
const invGet=()=>{if(!invV)return null;const c=custs.find(z=>String(z.id)===String(invV.cu)&&cuSeen(z)),t=c&&(c.txs||[]).find(z=>String(z.id)===String(invV.tx));if(!t||t.del)return null;if(t.type==='inv')return {c,t,raw:t};return TXDOC.includes(t.type)?{c,t:txDocV(t),raw:t}:null};
const xrRowsOf=t=>(t.xr||[]).map(x=>({lab:xrLab(x),sub:xrSub(x,{n:x.n!=null?x.n:(x.a==='gold'?x.w:x.q),pg:x.pg,amount:x.amount,e:x.e}),amt:x.t==='sell'?x.amount:x.t==='buy'?-x.amount:0}));
function invEffTxt(t){const d=txD(t),P=[];if(d.r)P.push((d.r<0?'بدهکار ':'طلبکار ')+fmt(Math.abs(d.r))+' تومان');if(d.g)P.push((d.g<0?'بدهکار ':'طلبکار ')+wFmt(Math.abs(d.g))+' گرم طلا');for(const k in d.x||{})if(+d.x[k])P.push((d.x[k]<0?'بدهکار ':'طلبکار ')+qFmt(Math.abs(d.x[k]))+' '+(XA[k]||{u:k}).u+(XA[k]&&XA[k].k==='c'?' '+XA[k].s:''));return P}
function vInv(){const X=invGet();if(!X){setTimeout(()=>{if(cur==='inv')go('custs',true)},0);return ''}const {c,t}=X,b=cuBal(c),D=dates(t.date),fresh=invV.fresh;invV.fresh=false;
  const row=(l,v,k)=>`<div${k?' class="'+k+'"':''}><span>${l}</span><b>${v}</b></div>`,S=k=>(t.items||[]).reduce((s,i)=>s+(+i[k]||0),0),XR=xrRowsOf(t),E=invEffTxt(t),hasI=(t.items||[]).length;
  /* v61.47 (خواسته صاحب اپ): «نمایش فاکتور» و «چاپ» یکی شد (فقط دکمه پایین «فاکتور · چاپ / PDF»)؛ حساب مشتری بالای صفحه با مانده‌ها؛
     دکمه‌ها ساده‌تر: ویرایش و سند بعدی کنار هم */
  return `${fresh?`<div class="bzok ivok">${ic('check')}<span>${esc(invTitle(t))} ثبت شد و به حساب «${esc(cuName(c))}» رفت</span></div>`:''}
  ${docReviewNotice(t.review)}${quoteProof(t)}${ivMeta(t)}${promiseRows(c,t)}${ivDet(c,t)}`}
// v61.63 (خواسته صاحب اپ): کارت «مانده حساب» بالای سند ثبت‌شده برداشته شد — مانده‌ها فقط پایین صفحه
/* v61.54 (خواسته صاحب اپ): بالای صفحه سند، کارت حساب مشتری مثل ردیف فهرست حساب‌ها (نام، گروه، تلفن، کاشی مبلغ و طلا با برچسب)،
   در یک کادر با همان ورود پله‌ای و شمارش عدد (فقط بار اول هر سند)؛ زدن = حساب مشتری */
let ivCntId=null;
const bindInv=()=>{const k=String(invV&&invV.tx);if(ivCntId===k)return;ivCntId=k;requestAnimationFrame(()=>cuCount('.cub9.anim .cbn'))};
/* v61.52 (خواسته صاحب اپ): ویرایش، سند بعدی و حذف از پایین صفحه برداشته شد و در منوی کوچک بالا سمت چپ (⋯) آمد */
ACT.invMenu=()=>{const X=invGet();if(!X)return;const it=[can('debt')&&!X.t.legacy?['invEdit',ic('edit'),'ویرایش سند']:null,can('debt')&&!isPy(X.c)?['svNew',ic('plus'),'سند بعدی برای «'+cuName(X.c)+'»',{cu:X.c.id}]:null,['invPrint',ic('print'),'فاکتور · چاپ / PDF'],can('inv')?['invSetDoc',ic('gear'),'تنظیمات چاپ فاکتور']:null,isPy(X.c)?null:['cuOpen',ic('users'),'حساب مشتری',{id:X.c.id}],!buyLocked(X.t)&&(can('del')||isAdmin())?['invDel',ic('trash'),'حذف این سند',null,1]:null].filter(Boolean);
  popMenu(document.querySelector('#bar .hmo'),it)};
/* منوی کوچک زیر یک دکمه سرتیتر (مثل منوی iOS): زدن بیرون یا Esc = بسته؛ هر گزینه همان data-act همیشگی را اجرا می‌کند */
function popMenu(btn,items){let m=$('pmenu');if(m){m.remove();return}if(!btn)return;m=document.createElement('div');m.id='pmenu';m.className='pmenu';m.setAttribute('role','menu');
  // v137.1 عنوان هر گزینه فقط متن است. شکلک‌ها از فهرست داخلی برنامه می‌آیند.
  const icons=new Map(Object.keys(IC).map(k=>[ic(k),k]));
  for(const [a,ico,l,d,red] of items){
    const option=document.createElement('button'),label=document.createElement('span');
    option.type='button';option.className='pmi'+(red?' red':'');option.setAttribute('role','menuitem');
    option.dataset.act=a;
    for(const [k,v] of Object.entries(d||{}))option.setAttribute('data-'+k,String(v));
    label.textContent=l??'';option.appendChild(label);
    if(icons.has(ico))option.insertAdjacentHTML('beforeend',ic(icons.get(ico)));
    m.appendChild(option)
  }
  document.body.appendChild(m);const r=btn.getBoundingClientRect();m.style.top=Math.round(r.bottom+6)+'px';m.style.left=Math.max(8,Math.round(r.left))+'px';btn.setAttribute('aria-expanded','true');
  const out=e=>{if(m.contains(e.target)||btn.contains(e.target))return;close();/* v72.6: زدن بیرون منو فقط منو را می‌بندد؛ همان زدن، ردیف یا دکمه زیرش را باز نمی‌کند */const eat=ev=>{ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation()},off=()=>window.removeEventListener('click',eat,true);window.addEventListener('click',eat,true);document.addEventListener('pointerup',()=>setTimeout(off,350),{once:true,capture:true});setTimeout(off,1500)},key=e=>{if(e.key==='Escape')close()},close=()=>{if(m._c)return;m._c=1;m.classList.add('out');btn.setAttribute('aria-expanded','false');document.removeEventListener('pointerdown',out,true);document.removeEventListener('keydown',key,true);setTimeout(()=>m.remove(),RM()?0:160)};
  setTimeout(()=>{document.addEventListener('pointerdown',out,true);document.addEventListener('keydown',key,true)},0);m.addEventListener('click',e=>{if(e.target.closest('.pmi'))setTimeout(close,0)});const f=m.querySelector('.pmi');if(f)f.focus({preventScroll:true})}
/* v61.57 (خواسته صاحب اپ): تاریخ و مظنه سند بالای صفحه، زیر سرتیتر (پیش از کارت مانده حساب) */
/* v104.5 (خواسته صاحب اپ: «این قسمت خیلی درهم است و فضا می‌گیرد»): مشخصات سند = یک کارت جمع‌وجور — بالا سه خانه کنار هم
   (تاریخ · سند مشتری · مظنه)، پایین یک خط ریز «ثبت نام · ساعت» و «ویرایش نام · ساعت» (روز فقط وقتی با تاریخ سند فرق دارد) */
function ivMeta(t){const D=dates(t.date),n=t.draft?null:cnOfT(t),C=[[ic('cal'),'تاریخ'+(D.wd?' · '+esc(D.wd):''),esc(D.fa),'']];if(n)C.push([ic('user'),'سند',toFa(n),'']);if(!t.draft&&t.no!=null)C.push([ic('inv'),'کد سند',toFa(t.no),'']);/* v121.7 */if(t.rate)C.push([ic('tag'),t.mz?'مظنه':'هر گرم',fmt(t.mz||t.rate),t.tax?'با مالیات':'']);else if(t.tax)C.push([ic('tag'),'مالیات','دارد','']);
  let F='';if(!t.draft){const B=txBy(custs.find(z=>(z.txs||[]).includes(t)),t),A=txAt(t),ha=A.a?txHm(A.a):'',he=A.e?txHm(A.e):'',da=A.a&&txDay(A.a)!==String(t.date||'').slice(0,10)?dates(txDay(A.a)).fa:'',de=A.e&&txDay(A.e)!==String(t.date||'').slice(0,10)?dates(txDay(A.e)).fa:'';
    const tm=(h,d)=>h?`<i class="ltr">${h}</i>${d?`<i>${esc(d)}</i>`:''}`:'';
    if(B.a||ha)F+=`<span class="iv9a">${ic('edit')}<small>ثبت</small>${B.a?`<b>${esc(B.a)}</b>`:''}${tm(ha,da)}</span>`;
    if(B.e||he)F+=`<span class="iv9a">${ic('refresh')}<small>ویرایش</small>${B.e?`<b>${esc(B.e)}</b>`:''}${tm(he,de)}</span>`}
  return `<div class="iv9m"><div class="iv9g">${C.map(([i,l,v,x])=>`<span class="iv9c"><small>${i}${l}</small><b>${v}</b>${x?`<em>${x}</em>`:''}</span>`).join('')}</div>${F?`<div class="iv9f">${F}</div>`:''}</div>`}
/* v61.6: باز کردن سند = جزئیات سند و ردیف‌ها (مثل صفحه سند)؛ فاکتور کاغذی فقط با «نمایش فاکتور» */
// نمونهٔ ۱۴۰٫۵، خواستهٔ صاحب اپ، سند و اقلام واریزی با همان مقادیر ذخیره‌شدهٔ ردیف.
function savedXrCalc(x){return {n:x.n!=null?x.n:(x.a==='gold'?x.w:x.q),pg:x.pg,amount:+x.amount||0,e:+x.e||0,...(x.q0!=null?{q0:+x.q0,ajg:+x.ajg||0,prg:+x.prg||0}:{})}}
// پیش‌نمایش درخواست همکار فقط ردیف‌ها و عکس‌ها را باز می‌کند.
function ivDet(c,t,readOnly=false){const D=dates(t.date),eff=d6Eff,R=[];
  // v133.8 خواسته صاحب اپ، نمای ثبت‌شده و تاریخچه از همان اطلاعات ردیف استفاده می‌کنند.
  const doc=rowDocOrigin(c,t);
  let n=0;const row=(ico,tag,b,sub,v,phs,ex,ao,status)=>d6Row({ico,phs,row:ao,doc,status,tag:amnTagW(dkTag(tag,c&&c.grp==='بانک'),ao),b,sub,v,ex,key:'v'+t.id+'.'+n,n:n++}),PG=pvGroups(t.pays||[],t.xr||[]);
  (t.items||[]).forEach((it,ii)=>R.push(row(d6Ico('sell'),'sell',esc(it.k)+(it.sh===1?' شرطی':'')+dsH(it),itDet(it,t.rate,t.tax,1),eff(-(+it.tot||0)),xrPh(it),readOnly||t.del||!c?'':amnBarH(it,'it',ii,'v',c.id,t.id,t),it)));
  (t.xr||[]).forEach((x,xi)=>{if(PG.sx.has(xi))return;const C=savedXrCalc(x),R0=xrR(x,C.amount),k=dkOfX(x);R.push(row(d6Ico(k,'coin'),k,esc(xrLab(x))+dsH(x)+n7H(x,C),xrDet(x,C,t.rate),eff(R0)+eff(C.e,x.a==='gold'?'g':x.a),xrPh(x),readOnly||t.del||!c?'':amnBarH(x,'xr',xi,'v',c.id,t.id,t)+ghvBarH(x,c,t),x))});
/* v103.4: کارت «مبلغ خرید با مبلغ واریزی یکی نیست» بالای ردیف‌ها */const GP=readOnly||t.del?'':entries.filter(e=>!e.del&&e.splitOf==null&&e.wd&&String(e.wd.cu)===String(c.id)&&String(e.wd.no)===String(t.no)).map(depGapHTML).join('');
  // v133.5 خواسته صاحب اپ، تخفیف قدیمی سند هم پس از ردیف‌های تسویه می‌آید.
  eachDocPay(t.pays,(p,pi)=>{if(PG.sp.has(pi))return;const out=pAmt(p)<0,M=payOnCustomerPos(p)?PM.pos:PM[p.m]||PM.cash;R.push(row(M.i,pyTagK(p),esc(pyLab(p)),pyDet(p,t.id),p.m==='chk'&&!pAmt(p)?chkAmH(p):eff(pAmt(p)),pyPhs(p),readOnly?'':p.m==='dep'?depActs(p,'v'+t.id+'.'+pi,c):pyActs(p,c,t.id,t.no),p,readOnly?null:pyOkP(p,'v'+t.id+'.'+pi,c)));
    if(!readOnly&&c&&!t.del&&p.m==='dep'&&p.allocBase&&cuSeen(c))R[R.length-1]+=pyReceipts(c,pyChildren(c,p.entId,p.stlId))
  },()=>{
    if(!readOnly)wdRowsHTML(c,t.no,t.id).forEach(h=>R.push(h));
    PG.L.forEach(G=>R.push(row('clock',G.dir,'مانده قبلی',pvSub(G,t.pays||[],t.xr||[]),pvEffs(G,t.pays||[],t.xr||[],x=>+x.e||0),pvPh(G,t.pays||[],t.xr||[]),'',rowPrev(G,t))));
  });
  if(+t.disc)R.push(row('tag','','تخفیف','از جمع سند کم شد',eff(+t.disc)));
  const E=txD(t),ef=[E.r?eff(E.r):'',E.g?eff(E.g,'g'):'',...Object.keys(E.x||{}).filter(k=>+E.x[k]).map(k=>eff(E.x[k],k))].filter(Boolean);
  return `<div class="ivd6${ivCntId!==String(t.id)?' anim':''}">${GP}
  ${R.length?`<div class="d6sh"><b>${ic('inv')} ردیف‌های سند</b><small>${toFa(R.length)} ردیف</small></div>${readOnly?'':dtbH(n7Iv(t),fvIvH(c,t))}<div class="d6rows d7">${R.join('')}</div>`:''}
  </div>`}
/* v61.53 (خواسته صاحب اپ): مانده‌های سند پایین صفحه (جای دکمه چاپ)؛ هر جنس یک قاب: نام و واحد کامل کنار هم،
   قبلی · این سند · نهایی در سه ستون، نهایی پررنگ با زمینه رنگی. مبلغ و طلا همیشه، سکه/ارز اگر هست */
/* v61.57 (خواسته صاحب اپ): «مانده‌ها یک شکل در همه قسمت‌ها» — یک جدول مشترک برای پایین صفحه سند و سند ثبت‌شده:
   هر جنس یک ردیف (نام و واحد)، هر مانده (قبلی، سند، نهایی) در قاب خودش، نهایی پررنگ با زمینه رنگی؛ عدد در قاب جا می‌شود.
   rows = [[جنس, مقدار ستون ۱, ستون ۲, …]]، cols = [{lab, w (هدف تسویه با زدن), m (ستون اصلی)}]. نگه داشتن = جزئیات فاکتور */
/* v61.60 (خواسته صاحب اپ): ارز (دلار…) درست زیر مبلغ؛ بعد طلا و سکه‌ها */
/* v61.61 (خواسته صاحب اپ): مانده‌های اصلی مبلغ و طلا بالا؛ دلار و سکه پایین‌تر و جمع‌شده (دکمه گوشه جدول) */
const balRk=k=>k==='r'?0:k==='g'?1:(XA[k]||{}).k==='f'?2:3;
/* نام و واحد هر جنس در مانده‌ها: مبلغ · تومان، طلا · گرم، ارز · دلار، سکه امامی · عدد (نه «دلار دلار») */
const balKL=(k,two)=>{const X=XA[k]||{},n=k==='r'?'مبلغ':k==='g'?'طلا':X.k==='f'?'ارز':esc(X.t||k),u=k==='r'?'تومان':k==='g'?'گرم':X.k==='f'?esc(X.t||k):esc(X.u||'عدد');return two?`<b>${n}</b><small>${u}</small>`:`${n} <i>${u}</i>`};
function balGrid(rows,cols,o){o=o||{};rows=rows.map((r,i)=>[r,i]).sort((a,b)=>balRk(a[0][0])-balRk(b[0][0])||a[1]-b[1]).map(z=>z[0]);let n=0;const N=cols.length;
  const cell=(k,v,c)=>{const x=v?balV(k,v):'۰',T=o.act&&c.w?'button':'span';return `<${T} class="iv8c ${q8S(v)}${c.m?' m':''}" style="--i:${n++}"${T==='button'?` type="button" data-act="${o.act}" data-w="${c.w}" data-k="${k}" aria-label="${esc(c.lab)}: ${esc(x)} ${esc(balU(k))}"`:''}><span class="fz"><b${fitS(x)}>${x}</b></span><small>${v?ourLab(v):'تسویه'}</small></${T}>`};
  const rw=([k,...V])=>`<div class="iv8r k${q8C(k)}"><span class="iv8k">${balKL(k,1)}</span>${cols.map((c,j)=>cell(k,V[j]||0,c)).join('')}</div>`,
    M=rows,full=`<div class="iv8h">${cols.map(c=>`<span>${esc(c.lab)}</span>`).join('')}</div>${M.map(rw).join('')}`;
  if(N<2&&!o.mini)return `<div class="iv8b iv9b n${N}${o.an?' anim':''}" role="group" aria-label="مانده‌ها">${full}</div>`;
  /* v61.65 (خواسته صاحب اپ): اول فقط مانده‌های نهایی (مبلغ، طلا، دلار…) جمع‌وجور؛ دکمه فلش بالای کارت (یا زدن روی مانده‌ها) =
     جدول کامل قبلی · این سند · نهایی با حرکت بالا می‌آید؛ دوباره زدن = جمع می‌شود. حالت باز/بسته در BGO می‌ماند */
  /* v61.66 (خواسته صاحب اپ): ترتیب از چپ: مبلغ، طلا (کنار مبلغ)، بعد ارز و سکه به سمت راست؛ همه قاب‌ها هم‌اندازه و عددها با یک اندازه
     (اندازه بلندترین عدد)؛ برچسب «ارز · دلار»، «سکه امامی · عدد» */
  const mi=Math.max(0,cols.findIndex(c=>c.m)),MV=M.map(([k,...V])=>[k,V[mi]||0]).reverse(),fw=Math.min(...MV.map(([k,v])=>fitW(v?balV(k,v):'۰'))),
    fc=cols[mi],mini=MV.map(([k,v])=>{const x=v?balV(k,v):'۰',T=o.act&&fc.w?'button':'span';/* v61.67: زدن هر قاب نهایی = تسویه همان (مثل قبل)؛ فلش = جدول کامل */
      return `<span class="bgmk"><small>${balKL(k)}</small><${T} class="bgmc ${q8S(v)}"${T==='button'?` type="button" data-act="${o.act}" data-w="${fc.w}" data-k="${k}" aria-label="تسویه ${esc(String(balKL(k)).replace(/<[^>]*>/g,''))}: ${esc(x)}"`:''}><span class="fz"><b style="--fw:${fw}">${x}</b></span><em>${v?ourLab(v):'تسویه'}</em></${T}></span>`}).join('');/* v69.0: نوع (مبلغ تومان، طلا گرم، ارز دلار) بیرون قاب رنگی، بالای آن */
  return `<div class="iv8b iv9b bgc n${N}${o.an?' anim':''}${BGO?' op':''}" role="group" aria-label="مانده‌ها"><button type="button" class="bgup" data-act="bgO" aria-expanded="${BGO?'true':'false'}" aria-label="${BGO?'بستن جزئیات مانده‌ها':'مانده‌های قبلی، این سند و نهایی'}">${ic('chev')}</button>
  <div class="bgx"><div class="bgxi">${full}</div></div><div class="bgmw"><div class="bgm"><span class="bgml">${mini}</span></div></div></div>`}/* v68.9 (خواسته صاحب اپ): نوشته «مانده نهایی · زدن = تسویه» و راهنمای پایین برداشته شد؛ کارت کوتاه‌تر */
let BGO=false;
ACT.bgO=()=>{BGO=!BGO;document.querySelectorAll('.iv9b.bgc').forEach(B=>{B.classList.toggle('op',BGO);const u=B.querySelector('.bgup');if(u){u.setAttribute('aria-expanded',BGO?'true':'false');u.setAttribute('aria-label',BGO?'بستن جزئیات مانده‌ها':'مانده‌های قبلی، این سند و نهایی')}
  if(BGO&&!RM())B.querySelectorAll('.bgx .iv8c,.bgx .iv8k,.bgx .iv8h span').forEach((c,i)=>c.animate&&c.animate([{opacity:0,transform:'translateY(10px) scale(.96)'},{opacity:1,transform:'none'}],{duration:360,delay:40+i*22,easing:'cubic-bezier(.2,.9,.25,1)',fill:'backwards'}))})};
function ivBalP(c,t){const P=cuBalBefore(c,t),d=txD(t),K=q8Keys(P,d);
  const rows=K.map(k=>{const a=q8V(P,k),b=q8V(d,k);return [k,a,b,k==='g'?Math.round((a+b)*1000)/1000:k==='r'?a+b:Math.round((a+b)*100)/100]});
  /* سندهای بعد از این سند (به تاریخ) هم هست → مانده امروز حساب زیر جدول، تا با صفحه مشتری اشتباه نشود */
  const B=cuBal(c),fin=rows.reduce((o,[k,,,f])=>(o[k]=f,o),{}),diff=Math.round(B.R-(fin.r||0))||Math.round((B.G-(fin.g||0))*1000);
  const now=diff?`<button type="button" class="ivnow" data-act="cuOpen" data-id="${c.id}">${ic('clock')}<span><small>سندهای بعدی هم ثبت شده · مانده امروز حساب</small><b>${[B.R?fmt(Math.abs(B.R))+' تومان '+ourLab(B.R):'',B.G?wFmt(Math.abs(B.G))+' گرم '+ourLab(B.G):''].filter(Boolean).join(' · ')||'تسویه'}</b></span>${ic('back').replace('class="i"','class="i flip"')}</button>`:'';
  return now+balGrid(rows,[{lab:'قبلی',w:'p'},{lab:'این سند',w:'d'},{lab:'نهایی',w:'f',m:1}],{an:ivCntId!==String(t.id),act:can('debt')?'invBal':'',hint:can('debt')?'زدن = تسویه · نگه داشتن = جزئیات فاکتور':''})}
/* v61.67 (خواسته صاحب اپ): در سند ثبت‌شده هم زدن روی مانده = تسویه — سند برای ویرایش باز و پنجره تسویه همان مانده باز می‌شود */
/* v102.1: پنجره تسویه بلافاصله بعد از رسم صفحه ویرایش باز می‌شود (۴۲۰ میلی‌ثانیه انتظار ثابت برداشته شد) */
// نمونهٔ ۱۴۰٫۵، خواستهٔ صاحب اپ، دریافت و پرداخت امروز از ماندهٔ حساب طرف حواله با سند جدید همان حساب.
function invTransferBalance(d,X=invGet()){
  const t=X?.t;
  return !!(d?.k==='r'&&t?.lk&&!t.bd&&!t.bl&&!t.pd&&!X.c.sys&&X.c.grp!=='بانک'&&
    t.pays?.some(p=>p.m==='lnk'&&p.lm==='cust'))
}
ACT.invBal=d=>{
  const X=invGet();if(!X)return;
  if(invTransferBalance(d,X)){
    const c=X.c;
    if(!can('debt')||!can('doc')||c.del||!cuSeen(c))return toast('دسترسی ثبت سند برای این حساب فعال نیست',true);
    if(!cuBal(c).R)return toast('ماندهٔ تومانی امروز این حساب تسویه است');
    svtKeepOld(draftLS.get('m_svd',null));
    ACT.svNew({cu:c.id,fresh:1});
    if(cur!=='sell'||!sv||sv.edit||svCu()!==c)return;
    PARENT.sell='inv';
    const current=docFormGuard();
    requestAnimationFrame(()=>{if(current()&&svCu()===c)ACT.svBal({k:'r',w:'f'})});
    return
  }
  ACT.invEdit();requestAnimationFrame(()=>{if(cur==='sell'&&sv&&sv.edit)ACT.svBal(d)})
};
/* سند ثبت‌شده به شکل «سند در حال ویرایش» (برای ویرایش و برای پنجره جزئیات فاکتور) */
// v133.8 خواسته صاحب اپ، ردیف قدیمی فاقد زمان را در ویرایش به کاربر فعلی نسبت نده.
function invSv(c,t){const items=(t.items||[]).map(it=>{const o={...it,...rowOrigin(it)};['gold','ajv','prv','taxv','tot'].forEach(k=>delete o[k]);return o}),xr=(t.xr||[]).map((x,xi)=>{const o={...x,...rowOrigin(x)};['n','q750','amount','e','q0','ajg','prg','xfId'].forEach(k=>delete o[k]);if(o.a==='gold'&&!o.pgM)o.pg=0;if((o.pgM||o.a!=='gold')&&o.rawPg!=null)o.pg=+o.rawPg;delete o.rawPg;/* v96.1: تکه آبشده قدیمی (بدون pid) شناسه‌اش را با ویرایش سند نگه می‌دارد */if(abIn(o)&&!o.pid)o.pid=abKey(x,t,xi);return o}),pays=(t.pays||[]).map(p=>{const o={...p};delete o.xfId;if(!o.pat)o._ld=1;return o});
  const keep=sv;sv={v:2,rowLog:1,cuId:c.id,date:t.date,rate:+t.rate||0,mz:+t.mz||mzOf(t.rate),items,xr,pays,tax:!!t.tax,disc:+t.disc||0,gconv:!!t.gc,gcOld:!!t.gc,q:'',dk:t.dk||'',fixCu:true,edit:svEditRef(t),...(amnPhK(t).length?{amnI:amnPhK(t)}:{}),...(fvPhK(t).length?{fvI:fvPhK(t)}:{})};svFix();const r=sv;sv=keep;return r}
/* v61.56 (خواسته صاحب اپ): در صفحه سند ثبت‌شده هم نگه داشتن روی مانده‌های پایین = جزئیات فاکتور (همان پنجره صفحه سند) */
function invDetHTML(){const X=invGet();if(!X)return '';const keep=sv;try{sv=invSv(X.c,X.t);return svDetHTML({inv:1})}finally{sv=keep}}
ACT.invEdit=()=>{const X=invGet();if(!X)return;if(X.t.bd){bdGoTx(X.t,'ویرایش');return}if(X.t.lk||X.t.bl||X.t.pd){lkGoTx(X.t,'ویرایش');return}if(X.t.legacy){toast('این سند قدیمی است و ویرایش ندارد؛ در صورت نیاز حذف و دوباره ثبت کنید',true);return}if(!can('debt')){toast('دسترسی این بخش برای حساب شما فعال نیست',true);return}const {c,t}=X;
  /* v107.9: ویرایش ناتمام همین سند که کنار گذاشته شده بود، همان باز می‌شود */const P=typeof svtTake==='function'?svtTake(o=>o.edit&&String(o.edit.tx)===String(t.id)):null;if(P){sv=P;svFix()}else{sv=invSv(c,t);sv.sig0=svSig()}svKeep();TITLES.sell='ویرایش سند '+toFa(t.no);PARENT.sell='inv';go('sell')};
const aInv=()=>{const X=invGet();return X?ivBalP(X.c,X.t):''};
ACT.invDel=()=>{const X=invGet();if(!X)return;if(buyLocked(X.t))return toast(purchaseMsg,true);if(X.t.bd){bdGoTx(X.t,'حذف');return}if(X.t.lk&&!X.t.bl&&!X.t.pd&&lkDelBoth(X.t,X.c))return;if(X.t.lk||X.t.bl||X.t.pd){lkGoTx(X.t,'حذف');return}{const g=docDelLock(X.c,X.t);if(g){toast(g,true);return}}askConfirm(invTitle(X.t)+' حذف شود؟ اثرش از حساب مشتری'+(txLinked(X.c,X.t).length?' و مشتری پرداخت‌کننده':'')+' برداشته می‌شود.'+(docWdL(X.c,X.t).length?' '+toFa(docWdL(X.c,X.t).length)+' واریزی این سند هم از لیست واریز حذف می‌شود.':''),'حذف',()=>{custId=X.c.id;cur='cust';ACT.txDel({id:X.t.id});go('cust',true)})};
/* v61.33: برگه سند (چاپ / PDF) — خواسته صاحب اپ: هر ردیف فقط مشخصات (کالا، وزن، عیار، مظنه، اجرت ٪، سود ٪) و مبلغ نهایی؛
   بعد جمع کالاها، ردیف‌های دریافت و پرداخت که اعمال می‌شوند و جمعشان، و در آخر مانده قبلی، این سند و نهایی (تومان، طلا، سکه).
   برچسب‌ها از دید مشتری: «بدهکار» = مشتری باید بپردازد، «طلبکار» = ما باید بپردازیم. */
/* v61.80 (خواسته صاحب اپ: «مانده‌ها در دو قسمت اختلاف دارد»): مانده قبلی هر سند به ترتیب تاریخ سند (و در یک روز، زمان ثبت) —
   همان ترتیب گردش حساب و صورتحساب. قبلاً به ترتیب زمان ثبت بود: سندی با تاریخ عقب‌تر که بعداً ثبت شده بود در مانده سندهای بعدش نمی‌آمد. */
function cuBalBefore(c,t){const K=x=>String(x.date||'')+'|'+String(x.at0||x.at||''),k=K(t);let R=0,G=0;const X={};
  for(const x of c.txs||[]){if(x.del||x===t||String(x.id)===String(t.id)||String(x.id)===String(t.edOf))continue;if(K(x)>=k)continue;const d=txD(x);R+=d.r;G+=d.g;if(d.x)for(const q in d.x)X[q]=(X[q]||0)+(+d.x[q]||0)}
  return {R:Math.round(R),G:Math.round(G*1000)/1000,X}}
/* v90.8: چاپ فاکتور (invDoc) و تنظیماتش به 15zx-inv-doc.js رفت */

/* ================= انتقال مانده بین مشتری‌ها ================= */
let xs=null;
function xsHTML(){const c=curCu(),b=cuBal(c),bal=xs.u==='g'?b.G:b.R,G=xs.u==='g',to=xs.to&&CU().find(z=>String(z.id)===String(xs.to)),v=+xs.amt||0,s=xs.s;
  const fmtU=x=>G?wFmt(Math.abs(x))+' گرم':fmt(Math.abs(x))+' تومان',tb=to?cuBal(to):null,tv=tb?(G?tb.G:tb.R):0;
  return `<div class="sh-h"><div><b>انتقال مانده</b><small class="shsub">از حساب «${esc(cuName(c))}» به مشتری دیگر</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div><div class="bzw" style="animation:none">
  <div class="seg2">${[['r','تومان'],['g','طلا']].map(([k,t])=>`<button class="${xs.u===k?'on':''}" data-act="xsU" data-u="${k}">${t}</button>`).join('')}</div>
  <div class="ef"><label>چه چیزی منتقل شود</label><div class="gks">${[[1,'طلب مشتری (بدهی ما)'],[-1,'بدهی مشتری به ما']].map(([k,t])=>`<button class="tch${s===k?' on':''}" data-act="xsS" data-s="${k}">${t}</button>`).join('')}</div><small class="eh">مانده فعلی: ${balLab(bal)} ${bal?fmtU(bal):''}</small></div>
  ${to?`<div class="svcu sm"><span class="bri">${esc(userInit(to.name))}</span><span class="tx"><b>${esc(cuName(to))}</b><small>${balLab(tv)} ${tv?fmtU(tv):''}</small></span><button class="lnk" data-act="xsTo" data-id="">تغییر</button></div>`:`<div class="ef"><label>به حساب</label><div class="fsearch sm">${ic('search')}<input id="xsQ" value="${esc(xs.q||'')}" placeholder="جستجوی مشتری مقصد…" autocomplete="off"></div><div id="xsR">${xsResHTML()}</div></div>`}
  <div class="ef"><label for="xsA">${G?'وزن (گرم)':'مبلغ (تومان)'}</label><input id="xsA" class="ltr acbig" inputmode="${G?'decimal':'numeric'}" value="${v?(G?xs.amt:Number(v).toLocaleString('en-US')):''}" autocomplete="off"></div>
  <div class="ef"><label for="xsN">شرح <i>(اختیاری)</i></label><input id="xsN" value="${esc(xs.note||'')}" autocomplete="off"></div>
  <div class="txeff" id="xsE"></div></div><button class="xgo" data-act="xsSave">${ic('swap')} انتقال</button>`}
function xsResHTML(){const c=curCu(),q=nzName(toEn(clean(xs.q||'')));let L=CU().filter(z=>z!==c);if(q)L=L.filter(z=>nzName([z.name,z.phone,z.grp].join(' ')).includes(q));L=L.sort((a,b)=>String(b.lastAt||'').localeCompare(String(a.lastAt||''))).slice(0,6);
  return L.length?`<div class="fcard blist">${L.map(z=>{const b=cuBal(z);return `<button class="curow" data-act="xsTo" data-id="${z.id}"><span class="bri">${esc(userInit(z.name))}</span><span class="tx"><b>${esc(cuName(z))}</b><small>${z.grp?esc(z.grp):'مشتری'}</small></span><span class="cuv">${balTag(b.R)}${balTag(b.G,1)}</span></button>`}).join('')}</div>`:`<div class="eh">مشتری‌ای پیدا نشد</div>`}
function xsRead(){const A=$('xsA'),N=$('xsN'),Q=$('xsQ');if(A)xs.amt=xs.u==='g'?decIn(A.value):num(A.value);if(N)xs.note=clean(N.value||'');if(Q)xs.q=Q.value}
function xsBind(){const A=$('xsA'),Q=$('xsQ'),E=$('xsE'),upd=()=>{xsRead();const c=curCu(),to=xs.to&&CU().find(z=>String(z.id)===String(xs.to)),v=+xs.amt||0,G=xs.u==='g',k=G?'G':'R',f=x=>G?wFmt(Math.abs(x))+' گرم':fmt(Math.abs(x))+' تومان';if(!v||!to){E.innerHTML='';return}
    const a=cuBal(c)[k]-xs.s*v,b=cuBal(to)[k]+xs.s*v;E.innerHTML=`<span>بعد از انتقال</span><b class="${a>0?'r':a<0?'b':''}">«${esc(cuName(c))}»: ${f(a)} · ${balLab(a)}</b><b class="${b>0?'r':b<0?'b':''}">«${esc(cuName(to))}»: ${f(b)} · ${balLab(b)}</b>`};
  if(A)A.oninput=()=>{if(xs.u==='g')A.value=decIn(A.value);else{const v=num(A.value);A.value=v?v.toLocaleString('en-US'):''}upd()};if(Q)Q.oninput=()=>{xs.q=Q.value;$('xsR').innerHTML=xsResHTML()};upd();setTimeout(()=>{const f=Q||A;if(f&&!f.value)f.focus()},300)}
const xsRe=()=>{sheet(xsHTML());xsBind()};
ACT.xfNew=()=>{if(!can('debt'))return;const c=curCu();if(!c)return;const b=cuBal(c),u=!b.R&&b.G?'g':'r',bal=u==='g'?b.G:b.R;xs={u,s:bal<0?-1:1,amt:bal?(u==='g'?String(Math.abs(bal)):Math.abs(bal)):0,q:'',to:''};xsRe()};
ACT.xsU=d=>{xsRead();const b=cuBal(curCu()),bal=d.u==='g'?b.G:b.R;xs.u=d.u;xs.s=bal<0?-1:1;xs.amt=bal?(d.u==='g'?String(Math.abs(bal)):Math.abs(bal)):0;xsRe()};
ACT.xsS=d=>{xsRead();xs.s=+d.s;xsRe()};
ACT.xsTo=d=>{xsRead();xs.to=d.id;if(!d.id)xs.q='';xsRe()};
ACT.xsSave=()=>{xsRead();const c=curCu(),to=xs.to&&CU().find(z=>String(z.id)===String(xs.to)),G=xs.u==='g',v=G?Math.round((parseFloat(xs.amt)||0)*1000)/1000:+xs.amt||0;if(!to){toast('مشتری مقصد را انتخاب کنید',true);return}if(!v){toast(G?'وزن را وارد کنید':'مبلغ را وارد کنید',true);$('xsA').focus();return}
  {const bal=cuBal(c)[G?'G':'R'],have=Math.sign(bal)===xs.s?Math.abs(bal):0;if(v>have+1e-9&&!xs.ok){xs.ok=1;toast((xs.s>0?'طلب':'بدهی')+' این مشتری '+(have?'فقط '+(G?wFmt(have)+' گرم':fmt(have)+' تومان')+' است':'صفر است')+'؛ برای انتقال بیشتر دوباره بزنید',true);setTimeout(()=>{if(xs)xs.ok=0},4000);return}}
  const now=ns(),f=G?wFmt(v)+' گرم':fmt(v)+' تومان',what=xs.s>0?'طلب':'بدهی',A={id:nid++,type:'xf',r:G?0:-xs.s*v,g:G?-xs.s*v:0,note:'انتقال '+what+' '+f+' به «'+cuName(to)+'»'+(xs.note?' · '+xs.note:''),date:todayISO(),at:now,by:who()},B={id:nid++,type:'xf',r:G?0:xs.s*v,g:G?xs.s*v:0,note:'انتقال '+what+' '+f+' از «'+cuName(c)+'»'+(xs.note?' · '+xs.note:''),date:todayISO(),at:now,by:who()};
  A.peer={cu:to.id,tx:B.id};B.peer={cu:c.id,tx:A.id};(c.txs=c.txs||[]).push(A);(to.txs=to.txs||[]).push(B);c.lastAt=to.lastAt=now;saveCu();logA('cust','انتقال مانده',cuName(c)+' ← '+cuName(to)+' | '+what+' '+f);xs=null;closeSheet();const vw=$('view'),y=vw.scrollTop;render();vw.scrollTop=y;toast(what+' '+f+' به «'+cuName(to)+'» منتقل شد')};

/* ================= تبدیل مانده طلایی ↔ ریالی (پولی کردن / طلایی کردن) ================= */
let cv=null;
function cvHTML(){const c=curCu(),b=cuBal(c),g2r=cv.dir==='g2r',bal=g2r?b.G:b.R;
  return `<div class="sh-h"><div><b>تبدیل مانده</b><small class="shsub">${esc(cuName(c))}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div><div class="bzw" style="animation:none">
  <div class="seg2">${[['g2r','طلایی به ریالی'],['r2g','ریالی به طلایی']].map(([k,t])=>`<button class="${cv.dir===k?'on':''}" data-act="cvD" data-d="${k}">${t}</button>`).join('')}</div>
  <div class="cvbal"><div><small>مانده تومانی</small>${balTag(b.R)}<em>${balLab(b.R)}</em></div><div><small>مانده طلایی</small>${balTag(b.G,1)}<em>${balLab(b.G)}</em></div></div>
  <div class="ef2"><div class="ef"><label for="cvA">${g2r?'وزن (گرم)':'مبلغ (تومان)'}</label><input id="cvA" class="ltr" inputmode="${g2r?'decimal':'numeric'}" value="${cv.amt?(g2r?cv.amt:Number(cv.amt).toLocaleString('en-US')):''}" autocomplete="off"></div><div class="ef"><label for="cvR">نرخ هر گرم</label><input id="cvR" class="ltr" inputmode="numeric" value="${cv.rate?Number(cv.rate).toLocaleString('en-US'):''}" autocomplete="off"></div></div>
  <small class="eh">${bal?'جهت: '+balLab(bal)+' — همین مانده تبدیل می‌شود':'این مانده صفر است؛ تبدیل اثر علامت‌دار ندارد'}</small><div class="txeff" id="cvE"></div></div><button class="xgo" data-act="cvSave">${ic('coin')} تبدیل</button>`}
function cvRead(){const A=$('cvA'),R=$('cvR');if(A)cv.amt=cv.dir==='g2r'?decIn(A.value):num(A.value);if(R)cv.rate=num(R.value)}
function cvCalc(){const c=curCu(),b=cuBal(c),g2r=cv.dir==='g2r',s=(g2r?b.G:b.R)<0?-1:1,a=g2r?parseFloat(cv.amt)||0:+cv.amt||0,r=+cv.rate||0;if(!a||!r)return null;
  return g2r?{g:-s*Math.round(a*1000)/1000,r:s*Math.round(a*r)}:{r:-s*a,g:s*Math.round(a/r*1000)/1000}}
function cvBind(){const A=$('cvA'),R=$('cvR'),E=$('cvE'),upd=()=>{cvRead();const x=cvCalc(),b=cuBal(curCu());if(!x){E.innerHTML='';return}const nr=b.R+x.r,ng=Math.round((b.G+x.g)*1000)/1000;E.innerHTML=`<span>بعد از تبدیل</span><b class="${nr>0?'r':nr<0?'b':''}">${fmt(Math.abs(nr))} تومان · ${balLab(nr)}</b><b class="${ng>0?'r':ng<0?'b':''}">${wFmt(Math.abs(ng))} گرم · ${balLab(ng)}</b>`};
  A.oninput=()=>{if(cv.dir==='g2r')A.value=decIn(A.value);else{const v=num(A.value);A.value=v?v.toLocaleString('en-US'):''}upd()};R.oninput=()=>{const v=num(R.value);R.value=v?v.toLocaleString('en-US'):'';upd()};upd()}
const cvRe=()=>{sheet(cvHTML());cvBind()};
ACT.cvNew=()=>{if(!can('debt'))return;const c=curCu();if(!c)return;const b=cuBal(c),dir=b.G?'g2r':'r2g';cv={dir,amt:dir==='g2r'?String(Math.abs(b.G)):Math.abs(b.R),rate:+ls.get('m_rate',0)||0};cvRe()};
ACT.cvD=d=>{cvRead();const b=cuBal(curCu());cv.dir=d.d;cv.amt=d.d==='g2r'?(b.G?String(Math.abs(b.G)):''):Math.abs(b.R);cvRe()};
ACT.cvSave=()=>{cvRead();const x=cvCalc(),c=curCu();if(!x){toast('مقدار و نرخ را وارد کنید',true);return}if(cv.rate)ls.set('m_rate',cv.rate);const now=ns();
  (c.txs=c.txs||[]).push({id:nid++,type:'cv',dir:cv.dir,r:x.r,g:x.g,rate:cv.rate,note:(cv.dir==='g2r'?wFmt(Math.abs(x.g))+' گرم به '+fmt(Math.abs(x.r))+' تومان':fmt(Math.abs(x.r))+' تومان به '+wFmt(Math.abs(x.g))+' گرم')+' · نرخ '+fmt(cv.rate),date:todayISO(),at:now,by:who()});c.lastAt=now;saveCu();logA('cust','تبدیل مانده',cuName(c)+' | '+(cv.dir==='g2r'?'طلایی به ریالی':'ریالی به طلایی'));cv=null;closeSheet();const vw=$('view'),y=vw.scrollTop;render();vw.scrollTop=y;toast('مانده تبدیل شد')};

/* ================= کارتخوان‌ها: مانده کارت‌های کشیده‌شده، واریز به حساب بانکی (بخش بانک) ================= */
const bkRe=()=>{if(cur==='banks'||cur==='custs'){const v=$('view'),y=v.scrollTop;render();v.scrollTop=y}};
/* v66.3 (خواسته صاحب اپ: «کارتخوان هم با برنامه سینک باشد، مخصوصاً قسمت آبی»): کارتخوان‌ها با همان اجزای صفحه بانک —
   ردیف‌های c6r با مبلغ واریزنشده، کادر آبی bxBlue، گردش با کارت‌های fcard/txr به تفکیک روز */
function chAllHTML(){const P=CH('pos'),B=CH('bank'),tot=P.reduce((a,c)=>a+Math.max(0,chBal(c)),0),row=c=>{const v=chBal(c),z=chSrc(c);return `<button class="c6r bxrow" data-act="chOpen" data-id="${c.id}"><span class="c6a bxcard">${ic(c.kind==='pos'?'card':'bank')}</span><span class="tx"><b>${esc(c.name)}</b><small>${c.kind==='pos'?(z?'به «'+esc(z.name)+'» می‌نشیند':'به حسابی وصل نیست'):CHK[c.kind]}</small></span><span class="bxv"><small>${c.kind==='pos'?'واریزنشده':'مانده'}</small><b class="${v?'':'z'}">${v?`${fmt(v)}<i>تومان</i>`:'همه نشسته'}</b></span>${ic('back').replace('class="i"','class="i flip bxch"')}</button>`};
  return `<div class="sh-h"><div><b>کارتخوان‌ها</b><small class="shsub">کارت‌های کشیده‌شده در سندها اینجا جمع می‌شوند تا به حساب بنشینند</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  ${P.length?bxBlue({t:'کارتخوان در راه',v:tot,sub:toFa(P.length)+' کارتخوان · فردا به حساب‌ها می‌نشیند'}):''}
  ${P.length?`<div class="c6l bxlist">${P.map(row).join('')}</div>`:'<div class="stmno">'+ic('card')+'<b>هنوز کارتخوانی تعریف نشده</b></div>'}
  ${B.length?`<div class="spsec"><b>حساب‌های قدیمی</b><small>حساب‌های بانکی تازه در بخش بانک تعریف می‌شوند</small></div><div class="c6l bxlist">${B.map(row).join('')}</div>`:''}
  ${can('src')?`<div class="fsearch sm chadd" style="margin-top:14px">${ic('plus')}<input id="chN" placeholder="نام کارتخوان تازه" autocomplete="off" enterkeyhint="done"><button class="lnk" data-act="chAdd" data-k="pos">افزودن</button></div>`:''}`}
ACT.chOpenAll=()=>{sheet(chAllHTML());const n=$('chN');if(n)n.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ACT.chAdd({k:'pos'})}}};
ACT.chAdd=d=>{const n=$('chN'),name=clean((n&&n.value)||'');if(!name){toast('نام را بنویسید',true);if(n)n.focus();return}if(CH().some(c=>c.name===name)){toast('این نام قبلاً تعریف شده',true);return}chNew(name,d.k||'pos');ACT.chOpenAll();toast(CHK[d.k||'pos']+' «'+name+'» اضافه شد');bkRe()};
let chId=null,chMv=null;
ACT.chOpen=d=>{chId=d.id;const c=custs.find(z=>String(z.id)===String(d.id));if(!c)return;const M=chMoves(c),bal=M.reduce((s2,m)=>s2+m.a,0),pos=c.kind==='pos',z=pos&&chSrc(c);
  let g=null;const rows=M.map(m=>{let h='';if(m.d!==g){g=m.d;const r=relDay(m.d);h=`<div class="fday">${['امروز','دیروز','فردا'].includes(r)?r+'، ':''}${esc(dates(m.d).fa)}</div>`}const act=m.cu?` data-act="cuInv" data-cu="${m.cu}" data-tx="${m.tx}"`:'';
    return h+`<div class="fcard">${swW(`<${act?'button':'div'} class="txr bxtx"${act}><span class="bri ${m.a>0?'t-inv':'t-pout'}">${ic(m.a>0?'card':'bank')}</span><span class="tx"><b>${esc(m.t)}</b><small>${esc([m.sub,bxTime(m.at)].filter(Boolean).join(' · '))}</small></span><span class="txv txv2"><b class="${m.a>0?'b':'r'}"><span><bdi dir="ltr">${m.a>0?'+':'−'}${fmt(Math.abs(m.a))}</bdi> <i>تومان</i></span><small>${m.a>0?'کشیده شد':'نشست در حساب'}</small></b></span></${act?'button':'div'}>`,{r:[],l:[],data:{}})}</div>`}).join('');
  sheet(`<div class="sh-h"><div class="acsh"><span class="c6a bxcard">${ic(pos?'card':'bank')}</span><div><b>${esc(c.name)}</b><small class="shsub">${CHK[c.kind]}${z?' · به «'+esc(z.name)+'» می‌نشیند':''}</small></div></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  ${bxBlue({t:pos?'کارت کشیده و هنوز به حساب نرفته':'مانده',v:bal,sub:toFa(M.length)+' گردش',btn:bal>0&&can('src')?`<button class="bxfix" data-act="${pos?'posDep':'chMvNew'}">${ic(pos?'down':'swap')} ${pos?'واریز به حساب بانکی':'انتقال مانده با یک حواله'}</button>`:''})}
  ${M.length?`<div class="spsec stmh"><div><b>گردش</b><small>زدن هر ردیف = همان سند</small></div></div>${rows}`:'<div class="stmno">'+ic('card')+'<b>هنوز گردشی ندارد</b></div>'}
  ${!M.length&&(can('del')||isAdmin())?`<button class="edel" data-act="chDel">${ic('trash')} حذف این ${CHK[c.kind]}</button>`:''}`);phPaint($('sheet'));requestAnimationFrame(()=>cuCount('#sheet .bxblue .cbn'))};
ACT.chDel=()=>{const c=custs.find(z=>String(z.id)===String(chId));if(!c)return;c.del=true;c.delAt=ns();saveCu();logA('cust','حذف '+CHK[c.kind],c.name);ACT.chOpenAll();bkRe()};
/* واریز مانده کارتخوان به یکی از حساب‌های بخش بانک: از کارتخوان کم و به دفتر آن حساب (کارتخوان) اضافه می‌شود */
let posD=null;
function pdHTML(){const c=custs.find(z=>String(z.id)===String(chId)),bal=chBal(c),a=+posD.a||0,to=sources.find(z=>String(z.id)===String(posD.to));
  return `<div class="sh-h"><div><b>واریز «${esc(c.name)}» به حساب</b><small class="shsub">مانده واریزنشده ${fmt(bal)} تومان</small></div><button class="x" data-act="chOpen" data-id="${c.id}" aria-label="بازگشت">×</button></div>
  <div class="spsec"><b>به کدام حساب</b></div>${sources.length?`<div class="chps">${ownL(posD.to).map(s=>{const bk=acBank(s);return `<button class="chp${String(posD.to)===String(s.id)?' on':''}" data-act="pdTo" data-id="${s.id}">${bk?bankBadge(bk):ic('bank')}<span><b>${esc(s.name)}</b><small>${esc(bkSub(s))}</small></span></button>`}).join('')}</div>`:'<div class="eh">در بخش بانک حسابی تعریف نشده</div>'}
  <div class="px8a" style="margin-top:12px"><small>مبلغ واریز</small><label class="px8i"><input id="pdA" class="ltr" inputmode="numeric" autocomplete="off" enterkeyhint="done" aria-label="مبلغ" value="${a?a.toLocaleString('en-US'):''}"><i>تومان</i></label>
    <div class="px7qa px8q"><button type="button" class="${a===bal?'on':''}" data-act="pdAll" data-v="${bal}">کل مانده · ${fmt(bal)}</button></div><div class="px8l" id="pdL"></div></div>
  <button class="xgo" data-act="pdSave">${ic('check')} ثبت واریز${to?' به «'+esc(to.name)+'»':''}</button>`}
const pdLive=()=>{const L=$('pdL'),c=custs.find(z=>String(z.id)===String(chId)),bal=chBal(c),a=+posD.a||0,to=sources.find(z=>String(z.id)===String(posD.to)),f=to?acFin(to):null;if(!L)return;
  L.className='px8l'+(a>bal?' bad':a?' ok':'');L.innerHTML=!a?'':a>bal?'بیشتر از مانده کارتخوان ('+fmt(bal)+')':`<span>مانده کارتخوان بعد از این <b>${fmt(bal-a)}</b></span>${to&&f!=null?`<span>«${esc(to.name)}» <b>${fmt(f)}</b></span>`:''}`;document.querySelectorAll('#sheet .px8q button').forEach(b=>b.classList.toggle('on',+b.dataset.v===a))};
const pdRe=()=>{sheet(pdHTML());const A=$('pdA');if(A){selOnFocus(A);A.oninput=()=>{const v=num(A.value);A.value=v?v.toLocaleString('en-US'):'';posD.a=v;pdLive()};A.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();A.blur()}}}pdLive()};
ACT.pdAll=d=>{posD.a=+d.v;const A=$('pdA');if(A)A.value=posD.a.toLocaleString('en-US');pdLive()};
ACT.posDep=d=>{if(d&&d.id)chId=d.id;const c=custs.find(z=>String(z.id)===String(chId));if(!c)return;const last=ls.get('m_posdep_'+c.id,'');posD={a:Math.max(0,chBal(c)),to:(chSrc(c)||ownL().find(s=>String(s.id)===String(last))||ownL().find(s=>s.bal!=null)||ownL()[0]||{}).id};pdRe()};
ACT.pdTo=d=>{const A=$('pdA');if(A)posD.a=num(A.value);posD.to=d.id;pdRe()};
ACT.pdSave=()=>{const A=$('pdA');if(A)posD.a=num(A.value);const c=custs.find(z=>String(z.id)===String(chId)),s=sources.find(z=>String(z.id)===String(posD.to));if(!c)return;if(!s){toast('حساب مقصد را انتخاب کنید',true);return}if(!(posD.a>0)){toast('مبلغ را وارد کنید',true);return}
  const now=ns(),T={id:nid++,type:'tout',amount:posD.a,srcId:s.id,date:todayISO(),at:now,by:who()},L={id:nid++,type:'pos',amount:posD.a,note:'کارتخوان «'+c.name+'»',chId:c.id,chTx:T.id,date:todayISO(),at:now,by:who()};T.ledId=L.id;
  (c.txs=c.txs||[]).push(T);(s.led=s.led||[]).push(L);s.updatedAt=now;saveCu();saveS();ls.set('m_posdep_'+c.id,s.id);logA('src','واریز کارتخوان به حساب',c.name+' ← '+s.name+' | '+fmt(posD.a)+' تومان');posD=null;closeSheet();bkRe();toast(fmt(T.amount)+' تومان به «'+s.name+'» واریز شد')};
function chMvHTML(){const c=custs.find(z=>String(z.id)===String(chId)),bal=chBal(c),L=CH().filter(z=>z!==c);
  return `<div class="sh-h"><div><b>انتقال با یک حواله</b><small class="shsub">از «${esc(c.name)}» · مانده ${fmt(bal)} تومان</small></div><button class="x" data-act="chOpen" data-id="${c.id}" aria-label="بازگشت">×</button></div><div class="bzw" style="animation:none">
  <div class="ef"><label>به حساب</label><div class="chps">${L.map(z=>`<button class="chp${String(chMv.to)===String(z.id)?' on':''}" data-act="chMvTo" data-id="${z.id}">${ic(z.kind==='pos'?'card':'bank')}<span><b>${esc(z.name)}</b><small>${CHK[z.kind]}</small></span></button>`).join('')}</div></div>
  <div class="ef"><label for="mvA">مبلغ <i>(تومان)</i></label><input id="mvA" class="ltr acbig" inputmode="numeric" value="${chMv.a?Number(chMv.a).toLocaleString('en-US'):''}" autocomplete="off"><small class="eh">کل مانده: ${fmt(bal)} تومان</small></div>
  <div class="ef"><label for="mvT">شماره پیگیری حواله <i>(اختیاری)</i></label><input id="mvT" class="ltr" inputmode="numeric" value="${esc(chMv.tn||'')}" autocomplete="off"></div></div>
  <button class="xgo" data-act="chMvSave">${ic('check')} ثبت حواله</button>`}
function chMvRead(){const A=$('mvA'),T=$('mvT');if(A)chMv.a=num(A.value);if(T)chMv.tn=toEn(T.value||'').trim()}
const chMvRe=()=>{sheet(chMvHTML());const A=$('mvA');if(A)A.oninput=()=>{const v=num(A.value);A.value=v?v.toLocaleString('en-US'):''}};
ACT.chMvNew=()=>{const c=custs.find(z=>String(z.id)===String(chId));if(!c)return;const B=CH('bank').filter(z=>z!==c);chMv={a:chBal(c),to:(B[0]||{}).id||'',tn:''};chMvRe()};
ACT.chMvTo=d=>{chMvRead();chMv.to=d.id;chMvRe()};
ACT.chMvSave=()=>{chMvRead();const c=custs.find(z=>String(z.id)===String(chId)),to=custs.find(z=>String(z.id)===String(chMv.to)&&z.sys==='ch'&&!z.del);if(!to){toast('حساب مقصد را انتخاب کنید',true);return}if(!(chMv.a>0)){toast('مبلغ را وارد کنید',true);return}
  const now=ns(),A={id:nid++,type:'tout',amount:chMv.a,peer:to.id,tn:chMv.tn,date:todayISO(),at:now,by:who()},B={id:nid++,type:'tin',amount:chMv.a,peer:c.id,tn:chMv.tn,date:todayISO(),at:now,by:who()};
  (c.txs=c.txs||[]).push(A);(to.txs=to.txs||[]).push(B);saveCu();logA('cust','حواله از '+c.name+' به '+to.name,fmt(chMv.a)+' تومان'+(chMv.tn?' | پیگیری '+chMv.tn:''));chMv=null;ACT.chOpen({id:c.id});toast(fmt(A.amount)+' تومان به «'+to.name+'» منتقل شد');bkRe()};
