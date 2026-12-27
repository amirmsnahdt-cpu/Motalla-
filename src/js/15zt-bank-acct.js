/* ============ v83.7 (خواسته صاحب اپ: «این قسمت‌ها باید در بانک سند بخورد نه این‌جوری نشان دهد؛ همه باید سند بخورد؛ واریزی‌ها و لیست‌ها همه باید لیست شود») ============
   ۱) طرف مقابل حواله/کارتخوان/انتقال (m:'cust' و ردیف‌های بانکی bk) دیگر ردیف «انتقال» (xf) نیست: یک «سند» واقعی (inv) در حساب طرف مقابل
      با همان شماره (t.lk = {cu,tx} سند اصلی؛ ردیف پرداخت m:'lnk' با lm = روش اصلی). باز کردنش = صفحه سند؛ ویرایش/حذفش = سند اصلی (lkGoTx).
   ۲) حساب نوع «بانک» به یکی از بانک‌های قبلی (منبع واریزی‌ها) وصل می‌شود (c.srcId، از زمان وصل c.srcAt): هر لیست واریزی که از آن بانک
      ارسال می‌شود خودکار یک سند «لیست واریز» در همین حساب می‌خورد (t.bl = شناسه بچ، pays m:'dls')؛ برگشت/ناموفق/ویرایش منابع = سند هم‌گام می‌شود (bkDepSync). */
function lnkMirror(c,t,p,no,now){const Y=custs.find(z=>String(z.id)===String(p.cuId));if(!Y||Y.sys==='gacHidden')return null;
  const x={id:nid++,type:'inv',dk:p.amount>0?'out':'in',no,date:t.date||sv.date,rate:0,mz:0,items:[],xr:[],tax:false,disc:0,sub:0,total:0,
    pays:[{m:'lnk',lm:p.m,amount:-(+p.amount||0),cuId:c.id,cuName:cuName(c),...(p.why?{why:p.why}:{}),...(p.tn?{tn:p.tn}:{}),...(p.wt?{wt:1}:{}),...(p.okAt?{okAt:p.okAt,okBy:p.okBy}:{}),...(p.pat?{pat:p.pat,pby:p.pby}:{})}],
    note:'',lk:{cu:c.id,tx:t.id},at:now,by:who(),cn:cnNext(Y)};
  (Y.txs=Y.txs||[]).push(x);Y.lastAt=now;return x}
const lnkLab=p=>{const out=pAmt(p)<0,bk=p.lm==='pos'?'کارتخوان':p.lm==='hav'?(out?'حواله به بانک':'حواله از بانک'):p.lm==='cust'?(out?'حواله از':'حواله به'):(out?'حواله به':'حواله از');return bk+' «'+(p.cuName||'')+'»'};
/* سند طرف مقابل → سند اصلی (ویرایش و حذف فقط از همان‌جا، تا دو طرف همیشه یکی باشند) */
function lkGoTx(t,why){if(t.pd){toast('«کارتخوان روز» خودکار از کارتخوان سندهای همان روز ساخته می‌شود؛ '+why+' از خود سند مشتری (روی هر ردیف بزنید)',true);return}
  if(t.bl){toast('این سند از «لیست واریز» آمده؛ '+why+' از خود لیست واریز',true);ldKey=t.date;go('lday');return}
  const C=custs.find(z=>String(z.id)===String(t.lk.cu)),T=C&&(C.txs||[]).find(z=>String(z.id)===String(t.lk.tx)&&!z.del);
  toast('این سند طرف مقابل «'+(C?cuName(C):'')+'» است؛ '+why+' از سند اصلی',true);if(T)invOpen(C.id,T.id)}
/* ----- حساب بانک ↔ بانک واریزی‌ها ----- */
const bkSrcOf=c=>c&&c.srcId!=null&&c.srcId!==''?sources.find(s=>String(s.id)===String(c.srcId))||null:null;
/* v85.1 (خواسته صاحب اپ: «اعلان بالای حساب بانک را نمی‌خواهم»): کارت پیوند لیست‌های واریز از صفحه حساب برداشته شد.
   پیوند خودکار با هم‌نامی (bkAutoLink، فقط وقتی دقیقاً یک بانک قدیمی هم‌نام است) و تغییر دستی در فرم ویرایش حساب (bkLinkRow) */
function bkLinkHTML(){return ''}
/* v87.0 (خواسته صاحب اپ: «موجودی بانک در تخصیص با قسمت بانک یکی نیست»): هم‌نامی با نام ساده — بی «بانک»، پرانتز، فاصله و نیم‌فاصله
   («بانک سپه ( داداشی )» = «سپه داداشی»)؛ قبلاً فقط نام عیناً یکسان وصل می‌شد و منبع موجودی قدیمی خودش را نشان می‌داد */
const bkSimNm=n=>canon(nzName(toEn(String(n||''))).replace(/(^|\s)بانک(?=\s|$)/g,' ').replace(/[()（）«»\-_،,.\u200c]/g,' ').replace(/\s+/g,''));
function bkAutoLink(c){if(!c||c.grp!=='بانک'||c.srcId!=null||c.srcNo)return 0;const M=ownL().filter(z=>bkSimNm(z.name)===bkSimNm(c.name)&&!bkCus().some(o=>o!==c&&String(o.srcId)===String(z.id)));if(M.length!==1)return 0;c.srcId=M[0].id;c.srcAt=c.srcAt||'';return 1}
/* ---------- v93.8: یک فهرست بانک برای همه جا ----------
   هر حساب نوع «بانک» یک منبع واریز دارد (bkSrcAll: منبع وصل‌شده، هم‌نام، یا منبع تازه به نام همان حساب) تا در تخصیص، تخصیص خودکار، ویرایش منابع و انتقال هم همان بانک‌ها با همان مانده بیایند.
   فقط با کار کاربر صدا زده می‌شود (باز کردن پنجره تخصیص و…، bkAllocSync)، نه در رندر. منبعی که خودکار ساخته شده auto:1 دارد؛ تا وقتی استفاده نشده (srcUsed) می‌شود جایش را به یک منبع قدیمی داد.
   منبع‌های قدیمیِ بدون حساب بانکی خودکار وصل نمی‌شوند (تاریخچه لیست‌هایشان در بانک سند می‌خورد و مانده را عوض می‌کند): کارت راهنما در زبانه بانک → bkUni، کاربر خودش انتخاب می‌کند */
const srcUsed=s=>batches.some(b=>(b.items||[]).some(x=>x.src===s.name))||Object.values(drafts||{}).some(L=>(L||[]).some(p=>p&&p.src&&String(p.src.id)===String(s.id)));
function bkSrcMake(c){const n0=cuName(c),nm=sources.some(z=>z.name===n0)?n0+' · '+toFa(c.cno||c.id):n0,so={id:nid++,name:nm,bank:bkOfCu(c)||'',limit:0,count:0,iban:c.iban||'',card:c.card||'',auto:1};if(ownSet())so.own=1;sources.push(so);return so}
function bkSrcFor(c){const so=c.srcId!=null?sources.find(z=>String(z.id)===String(c.srcId)&&!z.cash):null;if(so)return so;
  return ownL().find(z=>bkSimNm(z.name)===bkSimNm(c.name)&&!bkCus().some(o=>o!==c&&String(o.srcId)===String(z.id)))||null}
function bkSrcAll(){if(!can('src'))return 0;let n=0,ch=0;for(const c of bkCus()){if(c.srcNo||bkSrcOf(c))continue;let so=bkSrcFor(c);if(!so){so=bkSrcMake(c);n++}c.srcId=so.id;c.srcAt=c.srcAt||'';ch++}
  if(ch)audBg(()=>{if(n)saveS();saveCu()});return ch}
/* حساب‌هایی که یک منبع قدیمی می‌تواند به آن‌ها وصل شود: بدون منبع، یا با منبع خودکاری که هنوز استفاده نشده */
const srcLinkCands=()=>bkCus().filter(c=>{const s=bkSrcOf(c);return !s||(s.auto&&!srcUsed(s))});
function srcLinkDo(so,c){if(!c){const id=bkCuNew(so.name);c=custs.find(z=>String(z.id)===String(id))}if(!c)return null;
  const old=bkSrcOf(c);if(old&&old!==so&&old.auto&&!srcUsed(old)){sources=sources.filter(z=>z!==old);saveS()}
  c.srcId=so.id;c.srcAt=c.srcAt||'';delete c.srcNo;if(!c.bank&&so.bank)c.bank=so.bank;c.updatedAt=new Date().toISOString();bkDepSync(c,1);saveCu();logA('cust','اتصال منبع به حساب بانک',so.name+' ← '+cuName(c));return c}
const bkUniL=()=>DSRC().filter(s=>!srcBk(s));
const bkUniCard=()=>{if(!can('src')||cuQ)return '';const n=bkUniL().length;return n?`<button type="button" class="bkuni" data-act="bkUni"><span class="bkunii">${ic('bank')}</span><span class="tx"><b>${toFa(n)} منبع واریز هنوز حساب بانکی ندارد</b><small>بزنید و بگویید هر کدام کدام بانک است تا مانده‌اش در بانک‌ها بیاید</small></span>${ic('back').replace('class="i"','class="i flip"')}</button>`:''};
function bkUniHTML(){const L=bkUniL();return `<div class="sh-h"><div><b>منبع‌های بدون حساب بانکی</b><small class="shsub">هر منبع را به حساب بانکی خودش وصل کنید؛ لیست‌های واریز ارسال‌شده‌اش در همان بانک سند می‌خورد</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  ${L.length?`<div class="mvl bkunl">${L.map(s=>{const bk=acBank(s);let n=0,t=0;batches.forEach(b=>(b.items||[]).forEach(x=>{if(x.src===s.name&&x.st!=='fail'){n++;t+=+x.amount||0}}));
    return `<div class="mvs"><button type="button" class="acrow" data-act="bkUniM" data-id="${s.id}">${bk?bankBadge(bk,'lg'):`<span class="bkb lg" style="--bc:#64748b">${esc(userInit(s.name))}</span>`}<span class="tx"><b>${esc(s.name)}</b><small>${n?toFa(n)+' واریزی ارسال‌شده · '+fmt(t)+' تومان':'هنوز واریزی ارسال‌شده ندارد'}</small></span><em class="bkunb">وصل کردن</em></button></div>`}).join('')}</div>
  <div class="bkunh">${ic('info')}<span>اگر مانده آن بانک را قبلاً دستی درست کرده‌اید، بعد از وصل کردن یک بار «اصلاح موجودی» بزنید.</span></div>`:`<div class="xnone">همه منبع‌ها حساب بانکی دارند ✓</div>`}`}
ACT.bkUni=()=>{if(!can('src'))return;sheet(bkUniHTML())};
ACT.bkUniM=(d,e)=>{const so=sources.find(x=>String(x.id)===String(d.id));if(!so)return;const T=e&&e.target&&e.target.closest('button');
  popMenu(T,[...(cuAddOk('بانک')?[['bkUniGo',ic('plus'),'حساب بانکی تازه «'+so.name+'»',{id:so.id,cu:''}]]:[]),...srcLinkCands().map(c=>['bkUniGo',ic('bank'),cuName(c)+' · '+bfxMv(bkCuBal(c)),{id:so.id,cu:c.id}]),...(srcUsed(so)?[]:[['bkUniDel',ic('trash'),'حذف این منبع · استفاده نشده',{id:so.id}]])])};
ACT.bkUniDel=d=>{const so=sources.find(x=>String(x.id)===String(d.id));if(!so||!can('src')||srcUsed(so)||srcBk(so))return;askConfirm('منبع «'+so.name+'» حذف شود؟ هیچ واریزی‌ای با آن ثبت نشده است.','حذف',()=>{sources=sources.filter(z=>z!==so);saveS();logA('src','حذف منبع بدون استفاده',so.name);render();if(bkUniL().length)sheet(bkUniHTML());else closeSheet();toast('منبع حذف شد')})};
ACT.bkUniGo=d=>{const so=sources.find(x=>String(x.id)===String(d.id));if(!so||!can('src'))return;const c=srcLinkDo(so,d.cu?custs.find(z=>String(z.id)===String(d.cu)):null);if(!c)return;
  render();if(bkUniL().length)sheetKeep(bkUniHTML());else closeSheet();toast('«'+so.name+'» به «'+cuName(c)+'» وصل شد')};
function bkLinkRow(c){if(!c||!c.id||c.grp!=='بانک'||!can('src'))return '';const s=bkSrcOf(c);return `<button type="button" class="bklr" data-act="bkLinkM" data-cu="${c.id}"><span class="bkdi">${ic('list')}</span><span class="tx"><b>لیست‌های واریز</b><small>${s?'از «'+esc(s.name)+'» اینجا سند می‌خورد':'به هیچ بانکی وصل نیست'}</small></span><em>${s?'تغییر':'انتخاب'}</em></button>`}
ACT.bkLinkM=(d,e)=>{const c=custs.find(z=>String(z.id)===String(d.cu));if(!c)return;const T=e&&e.target&&e.target.closest('button');
  popMenu(T,[...ownL().map(s=>['bkLinkS',ic(bkSrcOf(c)&&String(c.srcId)===String(s.id)?'check':'bank'),s.name,{cu:c.id,s:s.id}]),bkSrcOf(c)?['bkLinkS',ic('x'),'قطع اتصال',{cu:c.id,s:''}]:null].filter(Boolean))};
ACT.bkLinkS=d=>{const c=custs.find(z=>String(z.id)===String(d.cu));if(!c)return;const now=new Date().toISOString();
  if(d.s===''||d.s==null){delete c.srcId;delete c.srcAt;c.srcNo=1}else{delete c.srcNo;const s=sources.find(z=>String(z.id)===String(d.s));if(!s)return;
    const other=bkCus().find(z=>z!==c&&String(z.srcId)===String(s.id));if(other){toast('«'+s.name+'» به حساب «'+cuName(other)+'» وصل است',true);return}
    if(String(c.srcId)!==String(s.id)){c.srcId=s.id;c.srcAt=now}}
  c.updatedAt=now;bkDepSync(c,1);saveCu();logA('cust','اتصال حساب بانک به لیست‌های واریز',cuName(c)+' ← '+((bkSrcOf(c)||{}).name||'قطع'));render();const lr=document.querySelector('#sheet .bklr');if(lr)lr.outerHTML=bkLinkRow(c);toast(bkSrcOf(c)?'وصل شد':'اتصال قطع شد')};
/* لیست‌های ارسال‌شده از بانک وصل‌شده → سند «لیست واریز» در حساب بانک (یکی برای هر بچ) */
/* v84.3 (خواسته صاحب اپ: «بانک خودش ریلود می‌شود و مانده درست نمی‌دهد»): مقایسه پایدار (ترتیب کلیدها مهم نیست) — قبلاً بعد از برگشت داده از سرور
   ترتیب کلیدها فرق می‌کرد، هر بار «تغییر» دیده می‌شد، ذخیره و دوباره رسم می‌شد (چرخه). و اگر دو گوشی هم‌زمان سند روز/لیست را ساخته باشند، فقط یکی می‌ماند (bkDup) */
const stj=v=>Array.isArray(v)?'['+v.map(stj).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+stj(v[k])).join(',')+'}':JSON.stringify(v===undefined?null:v);
function bkDup(c,f,now){const seen=new Map();let ch=0;for(const t of (c.txs||[]).slice().sort((a,b)=>String(a.id).localeCompare(String(b.id),'en',{numeric:true}))){if(t.del||!t[f])continue;const k=String(t[f]);if(seen.has(k)){t.del=true;t.delAt=now;t.delBy='خودکار';ch=1}else seen.set(k,t)}return ch}
function bkDepSync(c,noSave){const s=bkSrcOf(c),now=new Date().toISOString();let ch=0;const want=new Map();
  /* v84.1 (خواسته صاحب اپ: «لیست واریزی‌ها با عکس‌هایشان»): هر واریزی لیست یک ردیف سند با رسیدهایش؛ همه لیست‌های ارسال‌شده همان بانک (نه فقط از زمان اتصال) */
  if(s){for(const b of batches)for(const x of b.items||[]){if(x.src!==s.name||x.st==='fail')continue;const at=x.sAt||b.createdAt||'';
      const k=String(b.id),o=want.get(k)||{R:[],date:b.pay||b.date||String(at).slice(0,10),at};const K=itImgs(b,x);
      // v133.8 خواسته صاحب اپ، فقط ردیف‌های دارای ثبت مستقل. لیست‌های قدیمی دوباره نوشته نمی‌شوند.
      o.R.push({m:'dls',...(x.sBy?{pat:x.sAt,pby:x.sBy}:{}),amount:Math.round(+x.amount||0),nm:x.name||'',eid:x.id,src:s.name,...(x.tn?{tn:x.tn}:{}),...(K.length?{imgs:K,img:K[0]}:{})});want.set(k,o)}}
  bkDup(c,'bl',now)&&(ch=1);
  for(const t of c.txs||[]){if(t.del||!t.bl)continue;const w=want.get(String(t.bl));
    if(!w||!w.R.length){t.del=true;t.delAt=now;t.delBy='خودکار';ch=1;continue}
    if(stj(t.pays)!==stj(w.R)){t.pays=w.R;t.edAt=now;ch=1}want.delete(String(t.bl))}
  for(const [k,w] of want){if(!w.R.length)continue;(c.txs=c.txs||[]).push({id:nid++,type:'inv',dk:'in',no:invNext(),date:w.date,rate:0,mz:0,items:[],xr:[],tax:false,disc:0,sub:0,total:0,
    pays:w.R,note:'',bl:k,at:w.at||now,by:'خودکار',cn:cnNext(c)});ch=1}
  if(ch){c.lastAt=now;if(!noSave)audBg(()=>saveCu())}return ch}
/* v118.2 (روانی زبانه بانک): وقتی از آخرین بار هیچ داده‌ای عوض نشده (DVN همه مجموعه‌ها، تعداد، امروز)، دوباره کل حساب‌ها مرور نمی‌شود —
   قبلاً هر بار باز شدن زبانه بانک ~۳۵ میلی‌ثانیه (گوشی کند) فقط برای فهمیدن اینکه چیزی عوض نشده */
const bkDsSig=()=>[todayISO(),custs.length,entries.length,batches.length,...['m_custs','m_entries','m_batches','m_sources','m_drafts','m_trash'].map(k=>DVN[k]||0)].join('|');
function bkDepSyncAll(){if(bkDsSig()===bkDepSyncAll.s)return 0;let ch=lnkOrph();for(const c of bkCus()){if(bkSrcOf(c)||(c.txs||[]).some(t=>t.bl&&!t.del))ch+=bkDepSync(c,1);ch+=posDaySync(c)}if(ch)audBg(()=>saveCu());else bkDepSyncAll.s=bkDsSig();return ch}
/* ردیف‌های «انتقال» قدیمی که طرف مقابل یک سند بودند (xf با inv) در جا به سند طرف مقابل تبدیل می‌شوند (همان شناسه و همان اثر) */
function lnkUpgrade(c){let ch=0;for(const t of c.txs||[]){if(t.del||t.type!=='xf'||!t.inv||t.peer)continue;const C=custs.find(z=>String(z.id)===String(t.inv.cu)),T=C&&(C.txs||[]).find(z=>String(z.id)===String(t.inv.tx));
    const p=T&&(T.pays||[]).find(q=>String(q.xfId)===String(t.id));if(!p)continue;const r=+t.r||0;
    Object.assign(t,{type:'inv',dk:r<0?'in':'out',no:T.no,rate:0,mz:0,items:[],xr:[],tax:false,disc:0,sub:0,total:0,pays:[{m:'lnk',lm:p.m,amount:r,cuId:C.id,cuName:cuName(C),...(p.why?{why:p.why}:{})}],lk:{cu:C.id,tx:T.id},note:'',cn:cnNext(c)});
    delete t.inv;delete t.r;delete t.g;ch=1}
  if(ch)audBg(()=>saveCu());return ch}
/* v84.1 (خواسته صاحب اپ: «قسمت قبلی حساب بانکی‌ها را نمی‌خواهم») — انتقال یک‌باره بانک‌های قبلی (v83.9) برداشته شد؛ سندهای mig که احیاناً ساخته شده‌اند می‌مانند (برچسب m:'blg' در pyLab) */
/* ===== v84.0 (خواسته صاحب اپ: «کارتخوان: در طول روز یک سند کارتخوان برای بانک ثبت شود و همه کارتخوان‌های آن روز در همان سند بخورد») =====
   کارتخوانِ سندهای مشتری (pay m:'pos' با bk و cuId = حساب بانک) دیگر هر کدام سند جدا در بانک نمی‌سازد؛ برای هر حساب بانک و هر روز یک سند
   «کارتخوان روز» (t.pd = تاریخ) با یک ردیف برای هر کارتخوان کشیده‌شده (m:'lnk' lm:'pos'، lcu/ltx = سند اصلی). با هر ثبت/ویرایش/حذف سند
   دوباره از روی سندها ساخته می‌شود (posDaySync)؛ شماره و شناسه سند روز ثابت می‌ماند. سندهای جدای قبلی کارتخوان در همین سند جمع می‌شوند. */
function posDaySync(c){const now=new Date().toISOString();let ch=0;const D=new Map();
  for(const C of CU()){if(C===c)continue;for(const T of C.txs||[]){if(T.del||T.type!=='inv')continue;for(const p of T.pays||[]){if(p.m!=='pos'||!p.bk||String(p.cuId)!==String(c.id))continue;
      if(p.xfId!=null){const o=(c.txs||[]).find(z=>String(z.id)===String(p.xfId));if(o&&!o.del){o.del=true;o.delAt=now;o.delBy='خودکار'}delete p.xfId;ch=1}
      /* v119.0: کارتخوانی که روزهای بعد به سندی اضافه شده، در «کارتخوان روز» همان روزی می‌خورد که کشیده شده */const pd=p.pat?isoOfTs(p.pat):'',k=pd&&pd>isoOfTs(T.at0||T.at||now)&&pd>(T.date||'')?pd:T.date||String(T.at||now).slice(0,10);if(!D.has(k))D.set(k,[]);D.get(k).push({m:'lnk',lm:'pos',amount:-(+p.amount||0),cuId:C.id,cuName:cuName(C),lcu:C.id,ltx:T.id,no:T.no,...(p.pat?{pat:p.pat,pby:p.pby}:{}),...(p.imgs&&p.imgs.length?{imgs:p.imgs.slice(),img:p.imgs[0]}:{})})}}}
  // v135.4 خواسته صاحب اپ، نبودِ دسترسی به مشتری به معنی حذف پرداخت او نیست.
  const hidden=new Set(custs.filter(z=>z.sys==='gacHidden').map(z=>String(z.id)));
  bkDup(c,'pd',now)&&(ch=1);
  if(hidden.size)for(const t of c.txs||[])if(t.pd&&!t.del){
    const keep=(t.pays||[]).filter(p=>hidden.has(String(p.lcu)));
    if(keep.length)D.set(t.pd,(D.get(t.pd)||[]).concat(keep))
  }
  for(const t of c.txs||[]){if(t.del||!t.pd)continue;const R=D.get(t.pd);if(!R||!R.length){t.del=true;t.delAt=now;t.delBy='خودکار';ch=1;continue}
    if(stj(t.pays)!==stj(R)){t.pays=R;t.edAt=now;ch=1}D.delete(t.pd)}
  for(const [k,R] of D){/* v88.5: سند روزی که خودکار حذف شده بود (حذف و بازگردانی سند/حساب) با همان شماره برمی‌گردد */const od=(c.txs||[]).filter(z=>z.del&&z.pd===k&&z.delBy==='خودکار').pop();if(od){od.del=false;delete od.delAt;delete od.delBy;od.pays=R;od.edAt=now;ch=1;continue}
    (c.txs=c.txs||[]).push({id:nid++,type:'inv',dk:'in',no:invNext(),date:k,rate:0,mz:0,items:[],xr:[],tax:false,disc:0,sub:0,total:0,pays:R,note:'',pd:k,at:k+'T23:00:00.000Z',by:'خودکار',cn:cnNext(c)});ch=1}
  if(ch){c.lastAt=now}return ch}
function posDaySyncAll(noSave){let ch=lnkOrph();for(const c of bkCus())ch+=posDaySync(c);if(ch&&!noSave)audBg(()=>saveCu());return ch}
/* v122.7: بعد از هر داده تازه از سرور (حتی فقط یک ردیف تاریخچه همکار) این مرتب‌سازی کل حساب‌ها دوباره اجرا می‌شد؛ حالا فقط وقتی حساب‌ها/واریزی‌ها/لیست‌ها از آخرین اجرای بی‌تغییر عوض شده باشد */
function posDaySyncQ(){const s=bkDsSig();if(s===posDaySyncQ.s)return 0;const ch=posDaySyncAll();posDaySyncQ.s=ch?null:bkDsSig();return ch}
/* ===== v84.2 (خواسته صاحب اپ: «لوگوی هر بانک خودکار در پروفایل حساب ذخیره شود و پس‌زمینه کم‌رنگ لوگوی بانک») =====
   بانک حساب نوع «بانک» از نام، شبا یا کارت تشخیص داده می‌شود و یک بار در c.bank ذخیره می‌شود؛ آواتار = لوگوی بانک، و پشت کارت لوگوی کم‌رنگ */
// v135.1 خواسته صاحب اپ، «بانک» جزو نام پست‌بانک است. نام‌ها هنوز با کلمهٔ کامل سنجیده می‌شوند.
const bkNameBank=n=>{const W=nzName(toEn(n||'')).replace(/(^|\s)مهر(?=\s|$)/g,'$1مهر ایران').replace(/[()«»\-_,،.]/g,' ').replace(/(^|\s)پست\s*بانک(?=\s|$)/g,'$1پست بانک').split(/\s+/).filter(Boolean);return BK_PICK.slice().sort((a,b)=>b.split(' ').length-a.split(' ').length||b.length-a.length).find(b=>{const B=nzName(b).split(/\s+/);for(let i=0;i+B.length<=W.length;i++)if(B.every((x,j)=>W[i+j]===x))return true;return false})||''};
const bkOfCu=c=>c?(bkNameBank(c.name||'')||c.bank||ibanBank(c.iban||'')||bankOfCard(c.card)||''):'';
function bkLogoFix(){let ch=0;for(const c of bkCus()){const b=bkNameBank(c.name||'')||ibanBank(c.iban||'')||bankOfCard(c.card)||'';if(b&&c.bank!==b){c.bank=b;c.updatedAt=new Date().toISOString();ch=1}}if(ch)audBg(()=>saveCu());return ch}
const bkLogo=b=>!!(b&&(BKL[b]||BKL[Object.keys(BKL).find(n=>canon(n)===canon(b))]));
const bkAvH=c=>{const b=bkOfCu(c);return bkLogo(b)?`<span class="c6a cul bxlogo bkav">${bankBadge(b,'lg')}</span>`:''};
const bkWmH=c=>{const b=c&&c.grp==='بانک'&&bkOfCu(c);return b&&bkLogo(b)?`<span class="bkwm" aria-hidden="true">${bankBadge(b,'wm')}</span>`:''};

/* v84.9 (خواسته صاحب اپ: «مشتری تستی را حذف کردم، حواله‌ها و کارتخوان‌هایش در بانک‌ها مانده‌اند»): سند آینه (t.lk یا xf با peer/inv)
   که حساب یا سند اصلی‌اش حذف شده، خودکار حذف (نرم) می‌شود با نشان delSrc؛ اگر حساب/سند اصلی برگردد (بازگردانی)، آینه هم برمی‌گردد.
   کارتخوان‌ها در سند «کارتخوان روز» هم با posDaySync (فقط CU() زنده) خودشان کم/زیاد می‌شوند. */
/* v88.9 (بازبینی دو گوشی): دو نفر هم‌زمان یک سند را ویرایش می‌کنند → هر گوشی نسخه قبلی را کنار می‌گذارد و نسخه خودش را می‌سازد؛ بعد از همگام‌سازی
   هر دو نسخه زنده می‌ماند و فروش دو بار حساب می‌شود. edDupFix: سندهای زنده‌ای که ریشه زنجیره ویرایششان (edOf) یکی است = یک سند؛ تازه‌ترین (at، بعد شناسه)
   می‌ماند و بقیه با آینه‌ها و تسویه واریزی‌شان خودکار کنار می‌روند (dupOf). روی همه گوشی‌ها همان نتیجه. */
function edDupFix(){const now=new Date().toISOString();let ch=0;
  for(const c of custs){if(c.sys||c.del||!(c.txs||[]).some(t=>t.edOf!=null&&!t.del))continue;const I=new Map((c.txs||[]).map(t=>[String(t.id),t]));
    const root=t=>{let g=0;while(t.edOf!=null&&I.has(String(t.edOf))&&g++<200)t=I.get(String(t.edOf));return String(t.id)};const G=new Map();
    for(const t of c.txs||[]){if(t.del||t.type!=='inv'||t.lk||t.pd||t.bl||t.bd)continue;const k=root(t);(G.get(k)||G.set(k,[]).get(k)).push(t)}
    for(const L of G.values()){if(L.length<2)continue;L.sort((a,b)=>String(b.at||'').localeCompare(String(a.at||''))||String(b.id).localeCompare(String(a.id),'en',{numeric:true}));
      L.slice(1).forEach(t=>{t.del=true;t.delAt=now;t.delBy='خودکار';t.dupOf=L[0].id;try{txLinked(c,t).forEach(x=>{if(!x.t.del){x.t.del=true;x.t.delAt=now;x.t.delBy='خودکار'}})}catch(_){}try{invDepOff(t)}catch(_){}ch++})}}
  return ch}
/* v89.0 (خواسته صاحب اپ: «شماره تکراری خودکار عوض شود»): دو گوشی در چند ثانیه (یا بی‌اینترنت) سند تازه می‌زنند و هر دو یک شماره می‌گیرند.
   noDupFix: بین سندهای زنده (نه آینه‌ها که عمداً شماره سند اصلی را دارند)، هر شماره فقط برای یک سند می‌ماند — قدیمی‌ترین (at0/at، بعد شناسه؛ سند خودکار واریزی مقدم)؛
   بقیه به ترتیب شماره تازه (بزرگ‌ترین + ۱) می‌گیرند، با آینه‌ها، واریزی‌های همان سند (wd.no، کد فاکتور، ردیف لیست) و تسویه‌هایی که از آن سند ساخته شده. t.no0 = شماره قبلی. */
/* v128.6 خواسته صاحب اپ: اولویت با سند چاپ‌شده حتی اگر دیرتر ثبت شده باشد */ function noDupFix(reserved){const G=new Map();let ch=0,eCh=0,bCh=0;
  for(const c of custs){if(c.sys||c.del)continue;for(const t of c.txs||[]){if(t.del||t.type!=='inv'||t.lk||t.bd||t.no==null)continue;const k=String(t.no);(G.get(k)||G.set(k,[]).get(k)).push({c,t})}}
  const taken=z=>reserved&&z.length===1&&z[0].t===reserved&&!reserved.printRef;
  const key=o=>String(o.t.at0||o.t.at||''),L=[...G.values()].filter(z=>z.length>1||taken(z)).sort((a,b)=>(+a[0].t.no||0)-(+b[0].t.no||0));if(!L.length)return 0;
  let nx=docNoMax();
  for(const Z of L){Z.sort((a,b)=>Number(!!b.t.printRef)-Number(!!a.t.printRef)||(b.t.auto?1:0)-(a.t.auto?1:0)||key(a).localeCompare(key(b))||String(a.t.id).localeCompare(String(b.t.id),'en',{numeric:true}));
    Z.slice(taken(Z)?0:1).forEach(({c,t})=>{if(t.auto||t.printRef)return;const old=t.no,nw=++nx;t.no0=old;t.no=nw;ch++;
      for(const y of custs)for(const m of y.txs||[])if(m.lk&&String(m.lk.tx)===String(t.id)&&String(m.lk.cu)===String(c.id))m.no=nw;
      if(!Z.some(o=>o.t!==t&&o.c===c)){const ids=new Set();for(const e of entries){if(e.wd&&String(e.wd.cu)===String(c.id)&&String(e.wd.no)===String(old)){e.wd.no=nw;if(String(e.code)===String(old))e.code=String(nw);ids.add(e.id);eCh++}}
        if(ids.size){for(const e of entries)if(e.splitOf!=null&&ids.has(e.splitOf)){if(String(e.code)===String(old))e.code=String(nw);ids.add(e.id)}for(const b of batches)for(const x of b.items||[])if(ids.has(x.id)&&String(x.code)===String(old)){x.code=String(nw);bCh++}}}
      for(const e of entries)for(const z of e.settles||[])if(z.byInv&&String(z.byInv.tx)===String(t.id)&&String(z.byInv.cu)===String(c.id)&&String(z.inv)===String(old)){z.inv=String(nw);if(z.note)z.note=String(z.note).replace(toFa(old),toFa(nw));eCh++}})}
  if(eCh)audBg(()=>saveE());if(bCh)audBg(()=>ls.ledger('m_batches',batches));return ch}
function lnkOrph(){const now=new Date().toISOString(),CI=new Map(custs.map(c=>[String(c.id),c]));let ch=0;try{ch+=edDupFix()}catch(_){}try{ch+=noDupFix()}catch(_){}
  const live=(cu,tx)=>{const C=CI.get(String(cu));if(!C||C.del)return false;const T=(C.txs||[]).find(z=>String(z.id)===String(tx));return !!(T&&!T.del)};
  for(const c of custs){if(c.sys)continue;for(const t of c.txs||[]){const src=t.type==='inv'&&t.lk?t.lk:t.type==='xf'&&t.inv?t.inv:null;if(!src||CI.get(String(src.cu))?.sys==='gacHidden')continue;const ok=live(src.cu,src.tx);
    if(!t.del&&!ok){t.del=true;t.delAt=now;t.delBy='خودکار';t.delSrc=1;ch++}
    else if(t.del&&t.delSrc&&ok){t.del=false;delete t.delSrc;delete t.delAt;delete t.delBy;ch++}}}
  return ch}
/* v117.0 (صاحب اپ، سند طرف مقابل با پیام «ویرایش از سند اصلی»: «می‌خواهم از هر دو طرف بشود حذف کرد تخصیص را»):
   حذف سند طرف مقابل (t.lk) = همان حواله از سند اصلی برداشته می‌شود (ویرایش عادی سند اصلی بدون آن ردیف، پس این طرف هم با آن می‌رود).
   اگر سند اصلی جز همین حواله ردیفی نداشت، کل سند اصلی (و همه طرف‌های مقابلش) حذف می‌شود. «بازگردانی» هم دارد. */
function lkDelBoth(t,mc){if(!t||!t.lk||t.bl||t.pd||t.del)return false;if((t.xr||[]).some(x=>x&&x.hm))return ghvDelBoth(t,mc);/* v127.1 حواله طلا */
  const C=custs.find(z=>String(z.id)===String(t.lk.cu)),T=C&&(C.txs||[]).find(z=>String(z.id)===String(t.lk.tx)&&!z.del);
  const one=()=>{t.del=true;t.delAt=new Date().toISOString();t.delBy=who();saveCu();logA('cust','حذف حواله',(mc?cuName(mc):'')+' | سند '+toFa(t.no||''));const v=$('view'),y=v.scrollTop;render();if(v)v.scrollTop=y;toast('حذف شد')};
  if(!C||!T){askConfirm('سند اصلی این حواله پیدا نشد؛ همین طرف حذف شود؟','حذف',one);return true}
  const mine=p=>(p.m==='cust'||p.bk)&&String(p.xfId)===String(t.id),P=(T.pays||[]).filter(mine);
  const P2=P.length?P:(T.pays||[]).filter(p=>(p.m==='cust'||p.bk)&&mc&&String(p.cuId)===String(mc.id)&&Math.abs(pAmt(p))===Math.abs(pAmt((t.pays||[])[0]||{})));
  if(!P2.length){askConfirm('ردیف این حواله در سند اصلی «'+cuName(C)+'» پیدا نشد؛ همین طرف حذف شود؟','حذف',one);return true}
  const a=P2.reduce((s,p)=>s+Math.abs(pAmt(p)),0),rest=(T.items||[]).length+(T.xr||[]).length+(T.pays||[]).length-P2.length;
  askConfirm('حذف حواله دوطرفه '+fmt(a)+' تومان\nاز هر دو حساب برداشته می‌شود:\n• «'+cuName(C)+'» (سند '+toFa(T.no)+')\n• «'+(mc?cuName(mc):'طرف مقابل')+'»\n'+(rest?'بقیه ردیف‌های سند '+toFa(T.no)+' سر جایش می‌ماند.':'سند '+toFa(T.no)+' ردیف دیگری ندارد و کامل حذف می‌شود.')+'\nمانده هر دو حساب به قبل از این حواله برمی‌گردد.','حذف از هر دو طرف',()=>{
    if(!rest){const at=new Date().toISOString(),L=txLinked(C,T);T.del=true;T.delAt=at;T.delBy=who();L.forEach(x=>{x.t.del=true;x.t.delAt=at;x.t.delBy=who()});const DU=invDepOff(T);posDaySyncAll(1);saveCu();
      logA('cust','حذف حواله از هر دو طرف',cuName(C)+' ← → '+(mc?cuName(mc):'')+' | '+fmt(a)+' تومان | سند '+toFa(T.no),{cu:C.id});const v=$('view'),y=v.scrollTop;render();if(v)v.scrollTop=y;
      toast('حواله از هر دو طرف حذف شد','', 'بازگردانی',()=>{T.del=false;L.forEach(x=>x.t.del=false);DU();posDaySyncAll(1);saveCu();render()});return}
    let R=null;try{R=docMake(C,s=>{Object.assign(s,invSv(C,T));s.edit={tx:T.id,no:T.no};const IX=new Set(P2.map(p=>(T.pays||[]).indexOf(p)));/* invSv همان ترتیب ردیف‌ها را نگه می‌دارد (xfId را برمی‌دارد) */s.pays=(s.pays||[]).filter((q,i)=>!IX.has(i))})}catch(e){console.error(e)}
    if(!R||!R.t){toast('سند «'+cuName(C)+'» ذخیره نشد؛ حواله را از خود آن سند حذف کنید',true);invOpen(C.id,T.id);return}
    if(!t.del){t.del=true;t.delAt=new Date().toISOString();t.delBy=who();saveCu()}
    logA('cust','حذف حواله از هر دو طرف',cuName(C)+' ← → '+(mc?cuName(mc):'')+' | '+fmt(a)+' تومان | سند '+toFa(T.no),{cu:C.id,tx:R.t.id});
    if(cur==='inv')back();else{const v=$('view'),y=v.scrollTop;render();if(v)v.scrollTop=y}toast('حواله از هر دو طرف حذف شد · سند «'+cuName(C)+'» به‌روز شد')});
  return true}
ACT.lkDel=d=>{const c=custs.find(z=>String(z.id)===String(d.cu)),t=c&&(c.txs||[]).find(z=>String(z.id)===String(d.tx));if(!t||!lkDelBoth(t,c))toast('این سند پیدا نشد',true)};
/* v117.2 (صاحب اپ: «حواله دوطرفه هم از این سند حذف شود و آن طرف هم، و هم از آن طرف»): روی ردیف حواله در سند اصلی هم دکمه قرمز
   «حذف حواله از هر دو طرف» → سند طرف مقابل (xfId) پیدا و همان lkDelBoth اجرا می‌شود (یک تأیید با نام هر دو حساب) */
ACT.cwDel=d=>{const c=custs.find(z=>String(z.id)===String(d.cu)),T=c&&(c.txs||[]).find(z=>String(z.id)===String(d.tx)&&!z.del),p=T&&(T.pays||[]).find(q=>String(q.xfId)===String(d.x));
  if(!p){toast('این حواله پیدا نشد',true);return}const Y=custs.find(z=>String(z.id)===String(p.cuId)),m=Y&&(Y.txs||[]).find(z=>String(z.id)===String(p.xfId));
  if(m&&!m.del&&lkDelBoth(m,Y))return;toast('سند طرف مقابل پیدا نشد؛ سند را ویرایش کنید و ردیف حواله را بردارید',true)};

// نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ. وضعیت پرداخت از ثبت در گردش بانک جداست.
// شماره فقط از سند فعال با شناسهٔ همان لیست و همان بخش و مبلغ می‌آید.
function bkListProof(){
  if(!can('bank')||!can('debt'))return ()=>null;
  const docs=new Map(),parts=new Map(),byName=new Map(),byId=new Map(),bySrc=new Map();
  const add=(m,k,v)=>{k=String(k);m.set(k,m.has(k)?null:v)};
  for(const s of sources)if(!s.cash&&!s.del){add(byName,s.name,s);add(byId,s.id,s)}
  for(const p of allParts())if(p.id!=null&&p.src?.id!=null)add(parts,p.id,p);
  for(const c of bkCus()){
    if(!cuSeen(c))continue;
    if(c.srcId!=null&&c.srcId!=='')add(bySrc,c.srcId,c);
    for(const t of c.txs||[]){
      if(t.del||t.draft||!t.bl||t.type!=='inv'||!t.no)continue;
      for(const p of t.pays||[])if(!p.del&&p.m==='dls'&&p.eid!=null)add(docs,t.bl+'/'+p.eid,{c,t,p})
    }
  }
  return (b,x)=>{
    if(!b||!x||x.st==='fail')return null;
    // هم‌نامی منبع‌ها مانع نمایش سندی که با شناسهٔ تخصیص و ردیف آن ثابت شده نیست.
    const pid=String(x.pid),p=parts.get(pid),selected=p&&byId.get(String(p.src.id));
    const exact=selected&&selected.name===x.src&&String(p.bid)===String(b.id)&&
      p.sent&&(p.ids||[]).some(id=>String(id)===String(x.id));
    const so=exact?selected:byName.get(x.src),c=so&&bySrc.get(String(so.id)),doc=docs.get(b.id+'/'+x.id);
    const samePart=!parts.has(pid)||!!exact;
    if(so&&c&&samePart&&doc?.c===c&&doc.p.src===x.src&&+doc.p.amount===+x.amount)return doc;
    return null
  }
}
function bkListDate(t){
  if(!t?.date)return '';
  const d=dates(t.date);return toFa(d.jd)+' '+JM[d.jm-1]
}
ACT.bkListDoc=d=>{
  const e=entries.find(x=>!x.del&&String(x.id)===String(d.id)),q=e&&bkItem(e);
  const doc=q&&bkListProof()(q.b,q.it);
  if(!doc?.t||!cuSeen(doc.c)||String(doc.t.id)!==String(d.tx))return toast('سند تغییر کرده یا در دسترس نیست',true);
  invOpen(doc.c.id,doc.t.id)
};
