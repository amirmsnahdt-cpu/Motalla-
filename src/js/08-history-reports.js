/* ---------- تاریخچه: ردیف ساده، با زدن جزئیات باز می‌شود، کشیدن برای برگرداندن/نمایش ---------- */
const EVI={add:'plus',bulk:'paste',edit:'edit',del:'trash',clear:'trash',purge:'trash',split:'split',restore:'restore',undo:'undo',batch:'track',requeue:'refresh',uncommit:'undo',close:'check',alloc:'split',debt:'debt',merge:'split'};
let histOpen=new Set();
function evActs(x){const inTrash=(x.ids||[]).filter(id=>trash.some(z=>z.id===id)).length,live=(x.ids||[]).filter(id=>entries.some(z=>z.id===id)).length,R=[],L=[];
  if(!x.undone){
    if(x.type==='add'&&live){R.push(['undoEv','لغو ثبت','undo','#b8862b']);L.push(['showEnt','نمایش','eye','#3b6fd6'])}
    if(x.type==='bulk'&&live)R.push(['undoEv','لغو گروهی'+(live>1?' ('+fmt(live)+')':''),'undo','#b8862b']);
    if(x.type==='edit'&&live)R.push(['undoEv','برگرداندن','undo','#b8862b']);
    if(x.type==='merge'&&live)R.push(['undoEv',x.mg&&x.mg.abs!=null?'جدا کردن دوباره':'لغو این خرید','undo','#b8862b']);
    if((x.type==='del'||x.type==='clear')&&inTrash)R.push(['undoEv','بازگردانی'+(inTrash>1?' ('+fmt(inTrash)+')':''),'restore','#178049'])}
  if(x.type==='split'&&x.snap)L.push(['reopen','مشاهده','eye','#3b6fd6']);
  return {R,L}}
function evHTML(x){
  if(!x.ts)return `<div class="hrow"><div class="hh"><span class="hi" style="--c:var(--mut)">${ic('clock')}</span><span class="tx"><b>${esc(x.action||'')}</b><small>${esc(x.user||'')}${x.detail?' · '+esc(x.detail):''}</small></span><span class="hm"><small>${esc(x.time||'')}</small></span></div></div>`;
  const[t,c]=EVT[x.type]||['فعالیت','var(--pri)'],op=histOpen.has(String(x.id)),A=evActs(x),acts=[...A.R,...A.L].filter(a=>canAct(a[0]));
  const D=isoOfTs(x.ts),meta=[['زمان',relDay(D)+'، '+dates(D).fa+' · ساعت '+hm(x.ts)],['انجام‌دهنده',x.user||'—'],['نوع',t+(x.undone?' — لغو شد':'')]];
  const inner=`<div class="hrow${op?' open':''}${x.undone?' undone':''}"><button class="hh" data-act="evTog" data-ev="${x.id}" aria-expanded="${op}"><span class="hi" style="--c:${c}">${ic(EVI[x.type]||'clock')}</span><span class="tx"><b>${esc(x.summary||t)}</b><small>${esc(x.user||'')}${x.detail?' · '+esc(x.detail):''}</small></span><span class="hm"><small>${hm(x.ts)}</small>${x.undone?'<span class="pill g">لغو شد</span>':''}</span>${chevI()}</button>
    <div class="hb">${x.detail?`<div class="hd">${esc(x.detail)}</div>`:''}${x.type==='edit'?diffHTML(x.before,x.after):''}<div class="hmeta">${meta.map(([k,v])=>`<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>${acts.length?`<div class="hact">${acts.map(a=>`<button class="sm ${a[0]==='undoEv'?'gold':'sec'}" data-act="${a[0]}" data-ev="${x.id}">${ic(a[2])} ${a[1]}</button>`).join('')}</div>`:''}</div></div>`;
  return (A.R.length||A.L.length)?swW(inner,{r:A.R,l:A.L,data:{ev:x.id}}):inner}
function vAudit(){
  let h=`<div class="seg"><button data-act="htab" data-t="ev" class="${histTab==='ev'?'on':''}">فعالیت‌ها</button><button data-act="htab" data-t="tr" class="${histTab==='tr'?'on':''}">سطل بازیابی ${trash.length?fmt(trash.length):''}</button></div>`;
  if(histTab==='tr')return h+trashHTML();
  /* v117.4: تاریخچه کارها به سبک کیمیا (15zz-zzzm): بازه، جستجو، رویداد، شماره، قبلی ← جدید */
  return h+hsPage()}
let tlLim=200;/* ACT.tlMore در 15zg-timeline (ACT اینجا هنوز ساخته نشده) */
function trashHTML(){if(!trash.length)return `<div class="card empty">${ic('trash')}<b>سطل بازیابی خالی است</b>واریزی‌هایی که حذف می‌کنید تا ۶۰ روز اینجا می‌مانند و قابل بازگردانی‌اند.</div>`;
  let h=`<div class="hsum"><span>${fmt(trash.length)} واریزی حذف‌شده</span><span><b>${fmt(sum(trash))}</b> تومان</span></div><div class="row" style="margin:0 0 10px"><button class="sm gold" data-act="restoreAll">${ic('restore')} بازگردانی همه</button>${can('del')?`<button class="sm red" data-act="emptyTrash">خالی کردن سطل</button>`:''}</div>`;
  h+=ls.get('m_hswiped',false)?'':`<div class="hhint swtip">برای جزئیات بزنید · به چپ بکشید: بازگردانی · به راست: حذف دائمی</div>`;
  h+='<div class="hgrp">';
  trash.forEach(x=>{const op=histOpen.has('t'+x.id),ago=x.deletedAt?relDay(isoOfTs(x.deletedAt))+' · '+hm(x.deletedAt):'';
    const meta=[['حذف',ago||'—'],['حذف‌کننده',x.deletedBy||'—'],['دلیل',x.reason||'—'],['لیست',dates(x.entryDate).fa],['بانک',ibanBank(x.iban)||x.bank||'نامشخص'],['فاکتور',x.code?toEn(x.code):'—']];
    const inner=`<div class="hrow${op?' open':''}"><button class="hh" data-act="evTog" data-ev="t${x.id}" aria-expanded="${op}"><span class="hi" style="--c:var(--red)">${ic('trash')}</span><span class="tx"><b>${esc(x.name||'—')}</b><small>${fmt(x.amount)} تومان · ${esc(dates(x.entryDate).fa)}</small></span><span class="hm"><small>${esc(x.deletedAt?hm(x.deletedAt):'')}</small></span>${chevI()}</button>
      <div class="hb"><div class="hmeta">${meta.map(([k,v])=>`<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>${x.iban?`<div class="hd ltrv">${esc(x.iban)}</div>`:''}<div class="hact"><button class="sm gold" data-act="restoreOne" data-id="${x.id}">${ic('restore')} بازگردانی</button>${can('del')?`<button class="sm red" data-act="purgeOne" data-id="${x.id}">حذف دائمی</button>`:''}</div></div></div>`;
    h+=swW(inner,{r:[['restoreOne','بازگردانی','restore','#178049']],l:[['purgeOne','حذف دائمی','trash','#d23c48']],data:{id:x.id}})});
  return h+'</div><div class="muted" style="font-size:12px;text-align:center;margin-top:10px">موارد سطل بعد از ۶۰ روز خودکار پاک می‌شوند.</div>'}
function undoEv(id){const x=audit.find(a=>a.id==id);if(!x||x.undone)return;
  if(x.type==='add'||x.type==='bulk'){const m=trashIds(x.ids||[],x.type==='add'?'لغو ثبت':'لغو ورود گروهی');if(!m.length){toast('این واریزی‌ها دیگر در لیست نیستند',true);return}x.undone=true;logA('undo','لغو '+(x.type==='add'?'ثبت':'ورود گروهی'),x.detail);toast(fmt(m.length)+' واریزی به سطل بازیابی رفت')}
  else if(x.type==='edit'){const e=entries.find(z=>z.id===(x.ids||[])[0]);if(!e){toast('این واریزی دیگر در لیست نیست',true);return}Object.keys(FN).forEach(k=>{if(x.before&&k in x.before)e[k]=x.before[k]});e.updatedBy=who();e.updatedAt=new Date().toISOString();saveE();entItSync(e,true)/* v72.0 */;alloc=null;x.undone=true;logA('undo','برگرداندن ویرایش',x.before?x.before.name:'');toast('به مقدار قبل برگشت')}
  else if(x.type==='merge'){if(!mgUndo(x))return;x.undone=true;logA('undo',x.mg&&x.mg.abs!=null?'جدا کردن واریزی‌های یکی‌شده':'لغو خرید اضافه‌شده به واریزی',x.detail);toast('برگشت به قبل از یکی کردن')}
  else if(x.type==='del'||x.type==='clear'){const b=restoreIds(x.ids||[]);if(!b.length){toast('در سطل بازیابی پیدا نشد',true);return}x.undone=true;logA('restore','بازگردانی',fmt(b.length)+' واریزی | '+b.map(z=>z.name).slice(0,3).join('، '),{ids:b.map(z=>z.id)});toast(fmt(b.length)+' واریزی بازگردانده شد')}
  saveAud();render()}
function reopen(id){const x=audit.find(a=>a.id==id);if(!x||!x.snap)return;const s=x.snap;dateVal=s.date;
  alloc={res:s.res,left:s.left||[],excl:(s.excl||[]).map(r=>({...r,issues:r.issues||[]})),D:dates(s.date),fromHist:x.ts};go('split3')}
/* ============ خروجی‌ها ============ */
const rdate=(r,D)=>r&&r.entryDate?dates(r.entryDate):D;
const pdate=(r,D)=>r&&(r.payDate||r.entryDate)?dates(r.payDate||r.entryDate):D;
const groups=sc=>{const R=sc==='all'?alloc.res.filter(r=>r.items.length):[alloc.res[+sc]];return R.map(r=>({name:r.src.name,limit:+r.src.limit||0,rows:r.items}))};
function xlsx(sc){const D=alloc.D,G=groups(sc),wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};const used={};
  const nm=n=>{let b=n.replace(/[\\\/?*\[\]:]/g,'').slice(0,28)||'sheet',k=b,i=1;while(used[k])k=b+(++i);used[k]=1;return k};
  if(sc==='all'){const a=[['منبع','تعداد','جمع مبلغ (تومان)','موجودی تعیین‌شده','تاریخ واریز','تاریخ واریز (میلادی)','تاریخ ثبت']];G.forEach(g=>a.push([g.name,g.rows.length,sum(g.rows),g.limit,pdate(g.rows[0],D).fa,pdate(g.rows[0],D).iso,rdate(g.rows[0],D).fa]));
    a.push(['مجموع',G.reduce((s,g)=>s+g.rows.length,0),G.reduce((s,g)=>s+sum(g.rows),0),'','','','']);const w=XLSX.utils.aoa_to_sheet(a);w['!cols']=[{wch:18},{wch:8},{wch:20},{wch:20},{wch:16},{wch:18}];
    for(let r=2;r<=a.length;r++)['C','D'].forEach(c=>{if(w[c+r]&&typeof w[c+r].v==='number')w[c+r].z='#,##0'});XLSX.utils.book_append_sheet(wb,w,nm('خلاصه'))}
  G.forEach(g=>{const a=[['ردیف','نام و نام خانوادگی','شماره فاکتور','مبلغ (تومان)','بانک مقصد','شماره حساب','شماره کارت','شماره شبا','منبع واریزی','تاریخ واریز','تاریخ واریز (میلادی)','تاریخ ثبت','ثبت‌کننده']];
    g.rows.forEach((r,i)=>a.push([i+1,r.name,r.code,r.amount,r.bankShow,r.acct,r.card,r.iban,g.name,pdate(r,D).fa,pdate(r,D).iso,rdate(r,D).fa,r.createdBy||'']));a.push(['','جمع','',sum(g.rows),'','','','','','','','','']);
    const w=XLSX.utils.aoa_to_sheet(a);w['!cols']=[{wch:6},{wch:22},{wch:12},{wch:16},{wch:14},{wch:18},{wch:20},{wch:30},{wch:16},{wch:16},{wch:14},{wch:14}];
    for(let r=2;r<=a.length;r++)if(w['D'+r])w['D'+r].z='#,##0';XLSX.utils.book_append_sheet(wb,w,nm(g.name))});
  return XLSX.write(wb,{bookType:'xlsx',type:'array'})}
let dp={t:'j',y:1405,m:1,d:1};
const wcfg=()=>dp.t==='j'?{lo:1390,hi:1460,M:JM}:{lo:2010,hi:2080,M:GM};
const wlab=n=>dp.t==='j'?toFa(n):String(n);
function jDays(y,m){if(m<7)return 31;if(m<12)return 30;const[gy,gm,gd]=j2g(y,12,30),b=g2j(gy+'-'+p2(gm)+'-'+p2(gd));return b[0]===y&&b[1]===12&&b[2]===30?30:29}
const dim=()=>dp.t==='j'?jDays(dp.y,dp.m):new Date(dp.y,dp.m,0).getDate();
const dayItems=()=>Array.from({length:dim()},(_,i)=>wlab(i+1));
function setDp(iso,t){dp.t=t;const[y,m,d]=t==='j'?g2j(iso):iso.split('-').map(Number);dp.y=y;dp.m=m;dp.d=d}
function curISO(){const d=Math.min(dp.d,dim());if(dp.t==='j'){const[gy,gm,gd]=j2g(dp.y,dp.m,d);return gy+'-'+p2(gm)+'-'+p2(gd)}return dp.y+'-'+p2(dp.m)+'-'+p2(d)}
/* v109.3 (خواسته صاحب اپ: «قسمت تاریخ شبیه فرمت‌های قدیمی است»): پنجره تاریخ = کارت آبی تاریخ انتخاب‌شده (روز هفته، چند روز پیش/بعد، میلادی و واریزی‌های همان روز)،
   دکمه‌های سریع (امروز/دیروز… یا امروز/فردا…)، چرخ‌های تمیز و «تأیید» در سربرگ؛ کارت‌ها و دکمه‌های سریع با چرخاندن چرخ‌ها همان لحظه به‌روز می‌شوند */
let DPW=null;
function dpRel(iso){const t=todayISO(),n=Math.round((new Date(iso+'T12:00:00')-new Date(t+'T12:00:00'))/864e5);return !n?'امروز':n===-1?'دیروز':n===1?'فردا':n===2?'پس‌فردا':n===-2?'پریروز':n<0?toFa(-n)+' روز پیش':toFa(n)+' روز بعد'}
function updDp(){tmpISO=curISO();const D=dates(tmpISO),e=$('dprev');if(!e)return;const w=DPW&&DPW.get(tmpISO);
  e.innerHTML=`<div class="dpk"><span class="dpi">${ic('cal')}</span><span class="dpt"><small>${D.wd} · ${dpRel(tmpISO)}</small><b>${D.fa}</b><em>${D.en}</em></span></div>${DPW?`<div class="dpm${w?'':' z'}">${w?`<span>${toFa(w.n)} واریزی</span><b>${fmt(w.s)} <small>تومان</small></b>${w.bad?`<i>${toFa(w.bad)} خطادار</i>`:''}`:'<span>در این روز واریزی ثبت نشده</span>'}</div>`:''}`;
  document.querySelectorAll('#sheet .dpq button').forEach(b=>b.classList.toggle('on',isoAdd(todayISO(),+b.dataset.o)===tmpISO));
  document.querySelectorAll('#sheet .dpl').forEach(b=>b.classList.toggle('on',b.dataset.iso===tmpISO))}
function fillWheel(w,items,sel){const el=$('w'+w);el.dataset.n=items.length;el.innerHTML=items.map((t,i)=>`<div class="wi${i===sel?' on':''}" data-act="wpick" data-w="${w}" data-i="${i}">${t}</div>`).join('');el.scrollTop=sel*44}
function buildWheels(){const c=wcfg();dp.y=Math.max(c.lo,Math.min(c.hi,dp.y));dp.d=Math.min(dp.d,dim());
  const yrs=[];for(let y=c.lo;y<=c.hi;y++)yrs.push(wlab(y));
  $('wheels').className='wheels '+(dp.t==='j'?'rtl':'ltr');
  fillWheel('d',dayItems(),dp.d-1);fillWheel('m',c.M,dp.m-1);fillWheel('y',yrs,dp.y-c.lo);updDp()}
function onWheel(w){const el=$('w'+w),n=+el.dataset.n,c=wcfg();let i=Math.max(0,Math.min(n-1,Math.round(el.scrollTop/44)));const v=w==='y'?c.lo+i:i+1;
  if(dp[w]===v)return;dp[w]=v;el.querySelectorAll('.wi').forEach((x,k)=>x.classList.toggle('on',k===i));
  if(w!=='d'){const dn=dim(),de=$('wd');if(+de.dataset.n!==dn){if(dp.d>dn)dp.d=dn;fillWheel('d',dayItems(),dp.d-1)}}updDp()}
/* ============ PDF مدرن و مینیمال ============ */
const PDF_FONT='<style>@font-face{font-family:Vazirmatn;font-weight:400;font-display:swap;src:url(fonts/Vazirmatn-Regular.woff2) format(\'woff2\')}@font-face{font-family:Vazirmatn;font-weight:500;font-display:swap;src:url(fonts/Vazirmatn-Medium.woff2) format(\'woff2\')}@font-face{font-family:Vazirmatn;font-weight:600;font-display:swap;src:url(fonts/Vazirmatn-SemiBold.woff2) format(\'woff2\')}@font-face{font-family:Vazirmatn;font-weight:700;font-display:swap;src:url(fonts/Vazirmatn-Bold.woff2) format(\'woff2\')}@font-face{font-family:Vazirmatn;font-weight:800;font-display:swap;src:url(fonts/Vazirmatn-ExtraBold.woff2) format(\'woff2\')}@font-face{font-family:Vazirmatn;font-weight:900;font-display:swap;src:url(fonts/Vazirmatn-Black.woff2) format(\'woff2\')}</style>';
/* ============ v90.8 قالب گزارش‌های PDF (لیست واریز، گزارش واریزی، صورتحساب مشتری، گردش بانک، رسیدها) ============
   خواسته صاحب اپ: «قسمت PDF هم درست شود». تا v90.7 این قالب سه لایه روی‌هم بود (سرمه‌ای v61 ← «قالب ثابت» v89.7 ← «کرم و طلایی» v89.9) که همدیگر را نیمه‌کاره
   باطل می‌کردند: سربرگ نصف صفحه را می‌گرفت و در PDF گوشی فقط دو ردیف در صفحه اول جا می‌شد. حالا یک لایه است، با همان هویت فاکتور (15zx):
   مرکب قهوه‌ای‌سیاه، یک طلایی، خط‌های نازک؛ سربرگ کوتاه = عنوان نستعلیق (pdfCalT) · لوگو · تاریخ/شماره؛ زیرش نوار مشخصات بین دو خط طلایی؛
   خانه‌های خلاصه .kp؛ هر بخش یک نوار عنوان h2 (مثل نوار گروه‌های فاکتور) و جدول با سرستون طلایی و ردیف‌های خط‌نازک؛ ردیف جمع کرم.
   این برگه‌ها بلندی ثابت ندارند (برخلاف فاکتور): کاغذ سفید با حاشیه است و pdfMake خودش جای برش صفحه را زیر ردیف‌ها پیدا می‌کند — پس اینجا هم چیزی
   position:absolute نیست، اندازه‌ها mm/pt است و رنگ زمینه فقط روی نوارها می‌آید. */
function pdfCSS(){return `@page{size:A5 landscape;margin:8mm 9mm}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}*{box-sizing:border-box}
body{-webkit-text-size-adjust:100%;text-size-adjust:100%;font-family:'Vazirmatn',Tahoma,sans-serif;direction:rtl;color:#211d18;font-size:8.6pt;line-height:1.55;margin:0;background:#fff;font-feature-settings:"tnum";-webkit-print-color-adjust:exact;print-color-adjust:exact}
u,em,i,s{text-decoration:none;font-style:normal}
.pg{page-break-after:always;break-after:page;max-width:192mm;margin:0 auto}.pg:last-child{page-break-after:auto;break-after:auto}
thead{display:table-header-group}tfoot{display:table-row-group}h1,h2,.top,.sub,.inf{break-after:avoid;page-break-after:avoid}.kp,.sign,.foot,.inf{break-inside:avoid;page-break-inside:avoid}
.top{display:flex;align-items:center;height:14mm}.top>div{flex:1 1 0;min-width:0}.top .ttl{display:flex;align-items:center}.top .cal{display:block;flex:none;fill:#211d18;overflow:visible}
.top .tp{font-size:15pt;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.top .tx{font-size:9.6pt;font-weight:700;color:#5f4712;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-inline-start:2.6mm;padding-top:2mm}
.top .lg{flex:0 0 30mm;height:12.6mm;background:url(logo-stamp.png) center/contain no-repeat}
.top .mt{display:flex;flex-direction:column;align-items:flex-end}.top .mr{width:44mm;height:5.6mm;display:flex;align-items:baseline;border-bottom:.15mm solid #6f6453;padding:0 .8mm}.top .mr+.mr{margin-top:.4mm}.top .mr small{flex:none;font-size:6.4pt;font-weight:500;color:#5f4712}.top .mr b{flex:1;text-align:center;font-size:9pt;font-weight:700;white-space:nowrap;line-height:5.2mm}
h1{font-size:11pt;font-weight:800;margin:1.6mm 0 0;line-height:1.4}
.sub{display:flex;flex-wrap:wrap;align-items:baseline;gap:.6mm 3mm;margin-top:1.4mm;padding:1.2mm 1mm 1.3mm;border-top:.2mm solid #a87b1f;border-bottom:.2mm solid #a87b1f;font-size:7.6pt;color:#38322b}
.sub .pdl{font-size:6.6pt;font-weight:500;color:#5f4712}.sub .pdv{font-size:9.6pt;font-weight:700;color:#211d18}.sub .pde{direction:ltr;unicode-bidi:isolate;font-size:7.2pt;color:#544c42}.sub .rg{font-size:7.2pt;color:#38322b}.sub .pde+.rg{margin-inline-start:auto}
.bar{display:none}
.inf{display:flex;margin-top:1.4mm;border-top:.2mm solid #a87b1f;border-bottom:.2mm solid #a87b1f}.inf>div{flex:1;min-width:0;padding:1.1mm 2.2mm 1.3mm}.inf>div.w{flex:1.7}.inf>div+div{border-inline-start:.15mm solid #a89a7c}
.inf small{display:block;font-size:6.4pt;font-weight:500;color:#5f4712}.inf b{display:block;font-size:9.6pt;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.inf span{display:block;font-size:7pt;color:#544c42}.inf a{color:inherit;text-decoration:none}
.kp{display:flex;margin-top:2mm;border:.2mm solid #2f2a24}.kp div{flex:1;min-width:0;padding:1.1mm 2.6mm 1.3mm}.kp div+div{border-inline-start:.15mm solid #a89a7c}
.kp small{display:block;font-size:6.4pt;font-weight:700;color:#5f4712}.kp b{font-size:12pt;font-weight:800;line-height:1.35;white-space:nowrap}.kp b em{font-size:6.6pt;font-weight:500;color:#544c42;margin-inline-start:1.2mm}
.kp .ok b{color:#1d6b4a}.kp .rd b{color:#9b1c31}.kp div.g{flex:1.6;background:#f4ecd8}
h2{margin:3mm 0 0;padding:0 2mm;min-height:5.4mm;display:flex;align-items:center;gap:1.8mm;background:#f4ecd8;border-top:.2mm solid #2f2a24;font-size:8pt;font-weight:700;line-height:1.4}
h2:before{content:"◆";flex:none;font-size:5.4pt;color:#a87b1f}h2 small{margin-inline-start:auto;font-size:7pt;font-weight:500;color:#38322b;white-space:nowrap}
table{width:100%;border-collapse:collapse}
th{font-size:6.6pt;font-weight:700;color:#5f4712;text-align:right;padding:1.2mm 1.6mm;border-bottom:.45mm solid #a87b1f;white-space:nowrap}
td{padding:1.4mm 1.6mm;border-bottom:.15mm solid #a89a7c;vertical-align:middle}tr{page-break-inside:avoid;break-inside:avoid}
td.n{width:7mm;color:#544c42;font-size:7.2pt}.nm{display:block;font-weight:700;font-size:9pt}.s{display:block;font-size:7pt;color:#544c42;margin-top:.2mm}
.ib{display:block;direction:ltr;text-align:right;font-size:7.8pt;letter-spacing:.2px;white-space:nowrap;color:#3d362e}td.ib{display:table-cell}
td.am,th.am{text-align:left;white-space:nowrap}td.am{font-weight:700;font-size:9.4pt}
tr.tot td{background:#f4ecd8;border-top:.3mm solid #a87b1f;border-bottom:.2mm solid #2f2a24;font-weight:700}
.st{display:inline-block;font-size:6.8pt;font-weight:700;padding:.1mm 2.4mm;border-radius:99px;white-space:nowrap;border:.15mm solid #cfc6b6;vertical-align:middle}.st+br{display:none}
.st.ok{color:#1d6b4a;border-color:#9cc7b3;background:#eef7f2}.st.fail{color:#9b1c31;border-color:#dba5ae;background:#fbeef0}.st.pending{color:#8a6410;border-color:#dcc48a;background:#fbf4e1}.st.none{color:#38322b;background:#f5f2ec}
.sty{display:inline-block;margin-inline-start:1.4mm;font-size:6.6pt;font-weight:700;color:#1f3f8f;vertical-align:middle}.tn{direction:ltr;unicode-bidi:isolate;display:inline-block;font-size:7.4pt;font-weight:500;color:#3d362e}
.sign{display:flex;gap:16mm;margin-top:9mm}.sign div{flex:1;border-top:.15mm solid #544c42;padding-top:1mm;font-size:6.6pt;color:#544c42;text-align:center}
.foot{margin-top:3mm;display:flex;justify-content:center;gap:3mm;font-size:6.2pt;color:#544c42}.foot b{font-weight:700;color:#5f4712}
.rc{display:grid;grid-template-columns:1fr 1fr 1fr;gap:3mm;margin-top:3mm}.rc figure{margin:0;border:.15mm solid #a89a7c;padding:1.6mm;page-break-inside:avoid;break-inside:avoid}
.rc img{width:100%;height:52mm;object-fit:contain;background:#faf7f0;display:block}.rc figcaption{font-size:7.4pt;margin-top:1mm;line-height:1.5}.rc figcaption b{display:block}
tbody.en{page-break-inside:avoid;break-inside:avoid}tr.hs td{border-bottom:0;padding-bottom:.6mm}tr.stlr td{padding:0 1.6mm 2mm}
.stb{border:.15mm solid #a89a7c;background:#fdfbf6;padding:.8mm 2.6mm .6mm}.stbh{display:flex;justify-content:space-between;align-items:baseline;padding:0 0 .6mm;border-bottom:.15mm solid #e9e0cd}
.stbh span{font-size:6.8pt;font-weight:700;color:#5f4712}.stbh small{font-size:6.6pt;color:#544c42}.stbh b{font-size:10pt;font-weight:800;white-space:nowrap}.stbh b em{font-size:6.6pt;color:#544c42;font-weight:500;margin-inline-start:1mm}
.aml{display:block;font-size:6.4pt;font-weight:700;color:#5f4712;text-align:left}.ams{display:block;font-size:6.8pt;font-weight:700;color:#1f3f8f;text-align:left;margin-top:.2mm}
.stbr{display:flex;align-items:center;gap:2mm;padding:.6mm 0;font-size:7.6pt}.stbr+.stbr{border-top:.15mm dotted #d9cfba}
.stbr i{width:3.6mm;height:3.6mm;border-radius:50%;background:#ece4d2;color:#3d362e;font-size:6pt;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex:none}
.stk{font-weight:700;white-space:nowrap}.std{flex:1;color:#38322b;font-size:7pt}.stbr b{font-weight:700;white-space:nowrap}
.stw{display:inline-block;font-size:6.4pt;font-weight:700;color:#8a6410;border:.15mm solid #dcc48a;background:#fbf4e1;border-radius:99px;padding:0 1.6mm}
.stbr.bk .stk,.stbr.bk b{color:#1f3f8f}.stbr.bk i{background:#1f3f8f;color:#fff}
.pb{position:fixed;top:10px;left:10px;padding:9px 16px;background:#5f4712;color:#fff;border:0;border-radius:10px;font:inherit;font-weight:700;cursor:pointer}@media print{.pb{display:none}}`}
/* عنوان گزارش: کلمه‌های اولِ عنوان که در INVCAL هستند (تا سه کلمه) نستعلیق می‌شوند و بقیه (نام روز، «تسویه بدهی»…) با قلم ساده کنارش می‌آید */
const PDFAL={'صورتحساب':['صورت','حساب'],'صورت‌حساب':['صورت','حساب']};
function pdfCalT(kind){const W=String(kind).split(' ').filter(Boolean).flatMap(w=>PDFAL[w]||[w]),C=[];while(W.length&&C.length<3&&INVCAL[W[0]])C.push(W.shift());
  const gp=C[0]==='صورت'?110:230,h=C.length?Math.min(12.5,+(12.5*58/invCalW(C,12.5,gp)).toFixed(2)):0;
  return (C.length?invCal(C,h,gp):'')+(W.length?`<b class="${C.length?'tx':'tp'}">${esc(W.join(' '))}</b>`:'')}
function pdfTop(kind,D,no){return `<div class="top"><div class="ttl">${pdfCalT(kind)}</div><span class="lg" role="img" aria-label="طلای مطلا"></span><div class="mt"><div class="mr"><small>تاریخ</small><b>${D.fa}</b></div>${no!=null&&no!==''?`<div class="mr"><small>شماره</small><b>${toFa(no)}</b></div>`:''}</div></div>`}
const pdfInf=C=>`<div class="inf">${C.filter(Boolean).map(([l,v,x,w])=>`<div${w?' class="w"':''}><small>${l}</small><b>${v}</b>${x?`<span>${x}</span>`:''}</div>`).join('')}</div>`;
const pdfFoot=()=>`<div class="foot"><b>طلای مطلا</b><span>تهیه‌شده ${dates().fa}، ساعت ${toFa(new Date().toTimeString().slice(0,5))}${user?' — '+esc(user):''}</span></div>`;
const pdfDoc=(title,body)=>`<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>${PDF_FONT}<style>${pdfCSS()}</style></head><body><button class="pb" onclick="window.print()">چاپ / ذخیره PDF</button>${body}</body></html>`;
const pdfSub=(D,reg)=>`<div class="sub"><span class="pdl">تاریخ واریز</span><span class="pdv">${D.fa}</span><span class="pde">${D.en}</span>${reg?`<span class="rg">ثبت: ${esc(reg)}</span>`:''}</div>`;
/* v59.8: نام فایل خروجی (PDF و Excel) = تاریخ واریز، مثل «مطلا ( تاریخ ۲۹/۰۷/۱۴۰۵ )».
   «/» در نام فایل مجاز نیست (اندروید و آیفون آن را حذف یا عوض می‌کنند)، پس «∕» (هم‌شکل) گذاشته می‌شود؛
   تاریخ داخل جداساز چپ‌به‌راست است تا ترتیب روز/ماه/سال همان‌طور که تایپ می‌کنید دیده شود. */
function fileBase(iso,extra){const D=dates(iso);return 'مطلا ( تاریخ \u2066'+toFa(p2(D.jd))+'∕'+toFa(p2(D.jm))+'∕'+toFa(D.jy)+'\u2069 )'+(extra?' '+String(extra).replace(/[\\/:*?"<>|]/g,'-'):'')}
/* v60.1: مبلغ کل خرید روبه‌روی نام (فقط وقتی بخشی از آن غیر از همین واریز بانکی پرداخت شده) */
/* v60.2: ستون مبلغ برای واریزی ترکیبی = کل خرید (تومان)؛ سهم بانکی این منبع زیرش و در فهرست پایین ردیف */
const amCell=x=>x.settled&&(x.settles||[]).length&&+x.total?`<td class="am">${fmt(x.total)}</td>`:`<td class="am">${fmt(x.amount)}</td>`;
/* v59.8: جزئیات تسویه زیر ردیف واریزی: مبلغ کل بالا، بعد هر واریزی انجام‌شده (نوع/پرداخت‌کننده، مشخصات، مبلغ) و در آخر سهم واریز بانکی */
function stlBox(x,cols,src){const S=x.settles||[];if(!S.length)return '';const bank=x.full?0:(+x.amount||0);
  const det=z=>[z.inv?'فاکتور فروش '+toEn(String(z.inv)):'',z.phone?'تلفن <span class="tn">'+esc(toEn(String(z.phone)))+'</span>':'',z.tn?'پیگیری <span class="tn">'+esc(toEn(String(z.tn)))+'</span>':'',/^\d{4}-\d\d-\d\d/.test(z.date||'')?dates(z.date.slice(0,10)).fa:''].filter(Boolean).map(v=>v.startsWith('فاکتور')?esc(v):v).join(' · ');
  return `<tr class="stlr"><td></td><td colspan="${cols-1}"><div class="stb${S.length+(bank?1:0)>=3?' many':''}"><div class="stbh"><span>واریزی‌ها و منابع</span><small>${fmt(S.length+(bank?1:0))} واریزی</small></div>
    ${S.map((z,i)=>`<div class="stbr"><i>${fmt(i+1)}</i><span class="stk">${esc(z.name||'مشتری')}</span><span class="std">${det(z)||'&nbsp;'}${z.st==='wait'?' <span class="stw">در انتظار تأیید</span>':''}</span><b>${fmt(+z.amount||0)}</b></div>`).join('')}
    ${bank?`<div class="stbr bk"><i>${fmt(S.length+1)}</i><span class="stk">واریز بانکی${src?' · '+esc(src):''}</span><span class="std">${[x.bank||x.bankShow?esc(x.bank||x.bankShow):'',x.iban?'<span class="tn">'+esc(ibanPdf(x.iban))+'</span>':'',x.tn?'پیگیری <span class="tn">'+esc(x.tn)+'</span>':''].filter(Boolean).join(' · ')||'همین لیست'}</span><b>${fmt(bank)}</b></div>`:''}</div></td></tr>`}
/* گزارش تخصیص / لیست (جایگزین نسخه قدیمی) */
function reportHTML(sc){const D=DP(),RG=alloc.reg||'',G=groups(sc).filter(g=>g.rows.length),tc=G.reduce((s,g)=>s+g.rows.length,0),ta=G.reduce((s,g)=>s+sum(g.rows),0);let h='';
  if(G.length>1)h+=`<section class="pg">${pdfTop('گزارش واریزی',D)}<h1>گزارش کلی واریزی</h1>${pdfSub(D,RG)}<div class="bar"></div>
    <div class="kp"><div><small>تعداد واریزی</small><b>${fmt(tc)}</b></div><div class="g"><small>مجموع</small><b>${fmt(ta)}<em>تومان</em></b></div><div><small>منبع</small><b>${fmt(G.length)}</b></div></div>
    <table><thead><tr><th>#</th><th>منبع واریزی</th><th>تعداد</th><th class="am">مجموع (تومان)</th></tr></thead><tbody>${G.map((g,i)=>`<tr><td class="n">${fmt(i+1)}</td><td><span class="nm">${esc(g.name)}</span></td><td>${fmt(g.rows.length)}</td><td class="am">${fmt(sum(g.rows))}</td></tr>`).join('')}
    <tr class="tot"><td></td><td>جمع کل</td><td>${fmt(tc)}</td><td class="am">${fmt(ta)}</td></tr></tbody></table>
    <div class="sign"><div>تهیه‌کننده</div><div>تأیید مدیر</div></div>${pdfFoot()}</section>`;
  G.forEach(g=>{const s=sum(g.rows);h+=`<section class="pg">${pdfTop('گزارش واریزی',D)}<h1>${esc(g.name)}</h1>${pdfSub(D,RG)}<div class="bar"></div>
    <div class="kp"><div><small>تعداد واریزی</small><b>${fmt(g.rows.length)}</b></div><div class="g"><small>مجموع</small><b>${fmt(s)}<em>تومان</em></b></div></div>
    <table><thead><tr><th>#</th><th>نام و فاکتور</th><th>بانک</th><th>شماره شبا</th><th class="am">مبلغ (تومان)</th></tr></thead>
    ${g.rows.map((r,i)=>`<tbody class="en"><tr${r.settled&&(r.settles||[]).length?' class="hs"':''}><td class="n">${fmt(i+1)}</td><td><span class="nm">${esc(fullName(r))}</span>${r.code?`<span class="s">فاکتور ${esc(toEn(r.code))}</span>`:''}${r.settled&&!(r.settles||[]).length?`<span class="s">از ${fmt(r.total)}، ${fmt(r.settled)} مستقیم توسط مشتری</span>`:''}</td><td>${esc(r.bankShow||'—')}</td><td class="ib">${esc(ibanPdf(r.iban))}</td>${amCell(r)}</tr>${r.settled?stlBox(r,5,g.name):''}</tbody>`).join('')}
    <tbody><tr class="tot"><td></td><td colspan="3">جمع ${g.rows.some(r=>r.settled)?'واریز بانکی ':''}${esc(g.name)} — ${fmt(g.rows.length)} واریزی</td><td class="am">${fmt(s)}</td></tr></tbody></table>${pdfFoot()}</section>`});
  return pdfDoc(fileBase(alloc.Dp?alloc.Dp.iso:D.iso,G.length===1&&sc!=='all'?G[0].name:''),h)}
/* لیست روزانه با وضعیت، شماره پیگیری و رسیدها */
// v135.2 خواسته صاحب اپ، در حالت بدون عکس هیچ رسیدی بارگیری نمی‌شود
async function dayReport(iso,G0,FS0,T0,R0,refs,pv){
  const G=G0||dayGroups(iso),D=dates(iso),it=G.flatMap(g=>g.rows),c=bStat({items:it}),FS=FS0||fullSettled(iso);
  refs=refs||dayReceipts(G,FS);
  const ri=INVNOPH?[]:await dayImages(refs,pv);
  if(pv&&!pv.active())return '';
  const TT=T0||'لیست روزانه واریز';let h=`<section class="pg">${pdfTop(TT,D)}${pdfSub(D,R0||'')}<div class="bar"></div>
  <div class="kp"><div><small>کل واریزی‌ها</small><b>${fmt(c.all)}</b></div><div class="ok"><small>انجام شد</small><b>${fmt(c.ok)}</b></div><div class="rd"><small>انجام نشد</small><b>${fmt(c.fail)}</b></div><div class="g"><small>واریز شده</small><b>${fmt(c.okSum)}<em>تومان</em></b></div></div>`;
  G.forEach(g=>{const s=sum(g.rows),gc=bStat({items:g.rows});h+=`<h2>${esc(g.name)}<small>${fmt(g.rows.length)} واریزی — ${fmt(s)} تومان${gc.fail?' — '+fmt(gc.fail)+' ناموفق':''}</small></h2>
    <table><thead><tr><th>#</th><th>نام و فاکتور</th><th>شبا و بانک</th><th>وضعیت و پیگیری</th><th class="am">مبلغ (تومان)</th></tr></thead>
    ${g.rows.map((x,i)=>`<tbody class="en"><tr${x.settled?' class="hs"':''}><td class="n">${fmt(i+1)}</td><td><span class="nm">${esc(fullName(x))}</span>${x.code?`<span class="s">فاکتور ${esc(toEn(x.code))}</span>`:''}</td><td><span class="ib">${esc(ibanPdf(x.iban))}</span><span class="s">${esc(x.bank||'—')}</span></td><td><span class="st ${x.st}">${ST[x.st][0]}</span><br><span class="sty">${setType(x)}</span>${x.tn?`<span class="s">پیگیری <span class="tn">${esc(x.tn)}</span></span>`:''}${x.time||x.note?`<span class="s">${x.time?'ساعت '+toFa(x.time):''}${x.time&&x.note?' — ':''}${esc(x.note||'')}</span>`:''}</td>${amCell(x)}</tr>${x.settled?stlBox(x,5,g.name):''}</tbody>`).join('')}
    <tbody><tr class="tot"><td></td><td colspan="3">جمع ${g.rows.some(r=>r.settled)?'واریز بانکی ':''}${esc(g.name)}</td><td class="am">${fmt(s)}</td></tr></tbody></table>`});
  if(FS.length)h+=`<h2>تسویه کامل از طریق مشتری<small>${fmt(FS.length)} مورد — ${fmt(FS.reduce((s,r)=>s+r.total,0))} تومان</small></h2><table><thead><tr><th>#</th><th>نام و فاکتور</th><th>نوع تسویه</th><th class="am">مبلغ کل (تومان)</th></tr></thead>${FS.map((r,i)=>`<tbody class="en"><tr class="hs"><td class="n">${fmt(i+1)}</td><td><span class="nm">${esc(fullName(r))}</span>${r.code?`<span class="s">فاکتور ${esc(toEn(r.code))}</span>`:''}</td><td><span class="sty">${esc(setType(r))}</span></td><td class="am">${fmt(r.total)}</td></tr>${stlBox(r,4)}</tbody>`).join('')}</table>`;
  h+=`<div class="sign"><div>تهیه‌کننده</div><div>تأیید مدیر</div></div>${pdfFoot()}</section>`;
  h+=`<!--phn:${refs.length}-->`;
  if(ri.length)h+=`<section class="pg">${pdfTop('رسیدهای واریز',D)}${pdfSub(D)}<div class="bar"></div><div class="rc">${ri.map(({ref:x,v})=>`<figure><img src="${v}" alt=""><figcaption><b>${esc(x.name)}</b>${fmt(x.amount)} تومان${x.tn?'<br>پیگیری <span class="tn">'+esc(x.tn)+'</span>':''}</figcaption></figure>`).join('')}</div>${pdfFoot()}</section>`;
  return pdfDoc(fileBase(iso),h)}
/* چاپ داخل همین صفحه (بدون دانلود) */
/* v61.33: آیفون/آیپد — چاپ داخل صفحه برنامه (پشت پنجره پیش‌نمایش) در Safari گاهی هیچ کاری نمی‌کند یا برگه سفید می‌دهد؛
   برگه در یک صفحه جدا باز می‌شود و همان‌جا پنجره چاپ می‌آید (از آن‌جا «Save to Files» یا اشتراک PDF). دکمه چاپ هم بالای آن صفحه هست. */
// v137.1 خواسته صاحب اپ، ساخت سند چاپ بدون قرار دادن آدرس صفحه در رشتهٔ HTML
function printDocument(html){
  const doc=new DOMParser().parseFromString(html,'text/html');
  doc.querySelectorAll('script,iframe,object,embed,base,meta[http-equiv],link,button.pb').forEach(el=>el.remove());
  for(const el of doc.querySelectorAll('*')){
    for(const a of [...el.attributes]){
      if(/^on|^(?:srcdoc|formaction|action|href|xlink:href)$/i.test(a.name))el.removeAttribute(a.name)
    }
  }
  return doc
}
function printWin(html){let w=null;try{w=window.open('','_blank')}catch(e){}if(!w)return false;
  const bar='<div class="pb0" style="position:sticky;top:0;z-index:9;display:flex;gap:8px;justify-content:center;padding:10px;background:#f4f5f8;border-bottom:1px solid #e3e6ec;font-family:Vazirmatn,Tahoma,sans-serif"><button id="iosPrint" disabled style="font:inherit;font-weight:800;font-size:15px;padding:10px 22px;border:0;border-radius:12px;background:#2152d9;color:#fff">آماده‌سازی…</button><button id="iosClose" style="font:inherit;font-size:15px;padding:10px 16px;border:0;border-radius:12px;background:#e6ebf5;color:#2152d9">بستن</button></div><style>@media print{.pb0{display:none!important}}</style>';
  /* v61.71 (خواسته صاحب اپ): پنجره چاپ آیفون — برگه روی صفحه گوشی کامل و کوچک‌شده دیده می‌شود (فقط روی صفحه؛ چاپ اندازه واقعی)،
     و چاپ خودکار بعد از بار شدن فونت‌ها و عکس‌ها (نه با تأخیر ثابت) تا PDF ناقص یا با فونت پیش‌فرض نشود */
  const pw=/@page\{size:A5;/.test(html)?'132mm':/@page\{size:A4;/.test(html)?'190mm':'194mm';
  /* v78.8 امنیت (CSP): اسکریپت‌های درون صفحه چاپ برداشته شد؛ همان کارها (کوچک‌نمایی برگه روی صفحه و چاپ خودکار بعد از بار شدن فونت‌ها)
     از خود برنامه روی پنجره چاپ انجام می‌شود */
  try{
    const doc=printDocument(html),base=doc.createElement('base'),style=doc.createElement('style');
    base.href=new URL('.',location.href).href;
    style.id='pvz';doc.head.prepend(base);doc.head.append(style);
    doc.body.insertAdjacentHTML('afterbegin',bar);
    const d=w.document;
    d.replaceChild(d.importNode(doc.documentElement,true),d.documentElement);
    d.getElementById('iosClose').addEventListener('click',()=>w.close())
  }catch(e){try{w.close()}catch(_){}return false}
  const z=()=>{try{const d=w.document,g=d.querySelector('.pg'),W=g?g.scrollWidth:794,k=Math.min(1,(w.innerWidth-16)/(W+8)),st=d.getElementById('pvz');if(st)st.textContent='@media screen{body{margin:0!important;padding:0 8px 24px!important;overflow-x:hidden}.pg,section.pg{width:'+pw+'!important;max-width:none!important;zoom:'+k+';margin:10px auto 0!important}}'}catch(e){}};
  z();try{w.addEventListener('resize',z)}catch(e){}
  let started=false;
  const ready=async()=>{if(started)return;started=true;
    const d=w.document,btn=d.getElementById('iosPrint');
    try{await prStable(d)}catch(e){if(btn){btn.textContent='تلاش دوباره';btn.disabled=false;btn.onclick=()=>{started=false;ready()}}return}
    if(w.closed)return;
    if(btn){btn.textContent='چاپ / ذخیره PDF';btn.disabled=false;btn.onclick=()=>w.print()}
    w.print()
  };
  if(w.document.readyState==='complete')ready();else w.addEventListener('load',ready,{once:true});
  return true}
function printFrame(html,done){const o=$('prf');if(o)o.remove();const f=document.createElement('iframe');f.id='prf';f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;left:-10000px;top:0;width:800px;height:600px;border:0;opacity:0;pointer-events:none';
  f.onload=()=>{const d=f.contentDocument,w=f.contentWindow;let ran=false;const go=()=>{if(ran)return;ran=true;try{if(done)w.addEventListener('afterprint',done);w.focus();w.print()}catch(e){toast('چاپ در این برنامه ممکن نیست؛ از «اشتراک» استفاده کنید',true)}};
    /* فونت‌ها و لوگوی زمینه (که در d.images نیست) باید پیش از باز شدن پنجره چاپ رسیده باشند */
    const lg=new Promise(r=>{const im=new Image();im.onload=im.onerror=r;im.src='logo-stamp.png'});
    try{Promise.all([d.fonts&&d.fonts.ready,lg,...[...d.images].filter(i=>!i.complete).map(i=>new Promise(r=>{i.onload=i.onerror=r}))]).then(()=>setTimeout(go,120),go)}catch(e){go()}setTimeout(go,3000)};
  document.body.appendChild(f);f.srcdoc=html}
function printReport(){const html=window.__pv||withCtx(reportHTML),doc=new DOMParser().parseFromString(html,'text/html');doc.querySelectorAll('.pb').forEach(b=>b.remove());
  /* v116.2 تعداد نسخه پیش‌نمایش: برگه‌های آماده (section.sht) پشت سر هم تکرار می‌شوند */
  if(PVCP>1&&window.__pv&&/<section class="sht"/.test(html)){const K=[...doc.body.querySelectorAll(':scope > section.sht')];for(let i=1;i<Math.min(PVCPM,PVCP);i++)K.forEach(k=>doc.body.appendChild(k.cloneNode(true)))}
  if(isIOS()){
    const style=doc.createElement('style');style.textContent='html{-webkit-text-size-adjust:100%}';doc.head.appendChild(style);
    const css=doc.querySelector('section.sht')?prShtCSS(html,'i'):'';
    if(css)doc.head.insertAdjacentHTML('beforeend',css);
    const paper=pageSpec(html);
    // v134.8 خواسته صاحب اپ، مسیر جایگزین چاپ آیفون هم A5 افقی است.
    if(doc.querySelector('section.sht')&&paper.mmW===210&&[140,148].includes(paper.mmH))
      style.textContent+='@page{size:A5 landscape;margin:'+(paper.mmH===140?'4mm 0':'0')+'}';
    if(printWin('<!doctype html>'+doc.documentElement.outerHTML))return
  }
  /* v90.6: «برگه‌های آماده» (هر صفحه یک section.sht هم‌اندازه کاغذ، مثل فاکتور) در یک iframe جدا چاپ می‌شوند، نه داخل #printArea:
     آنجا سبک‌های خود برنامه روی نام کلاس‌های کوتاه برگه می‌نشست و چیدمان را به هم می‌ریخت. عنوان صفحه (نام فایل PDF) مثل پایین موقتاً عوض می‌شود. */
  if(/<section class="sht"/.test(html)){const t0=window.__docT||(window.__docT=document.title),tt=(doc.title||'').trim();if(tt)document.title=tt;setTimeout(()=>{document.title=t0},60000);/* v99.3 «تنظیم جای چاپ» برای کامپیوتر/مرورگر: فقط روی برگه‌ای که به چاپگر می‌رود */
    let ph='<!doctype html>'+doc.documentElement.outerHTML;const CW=prPlat()==='w'?prShtCSS(html,'w'):'';if(CW)ph=ph.replace('</head>',CW+'</head>');
    printFrame(ph,()=>{document.title=t0});return}
  let css=[...doc.querySelectorAll('style')].map(s=>s.textContent).join('\n');const pg=(css.match(/@page\{[^}]*\}/)||[''])[0];css=css.replace(pg,'').replace(/(^|\})\s*body\{/g,'$1 #printArea{');
  $('printArea').innerHTML='<style>'+pg+'@media print{'+css+'}</style>'+doc.body.innerHTML;
  /* نام فایل PDF ذخیره‌شده = عنوان صفحه هنگام چاپ؛ پس عنوان گزارش (مثلاً «مطلا ( تاریخ … )») موقتاً عنوان برنامه می‌شود */
  const t0=window.__docT||(window.__docT=document.title),tt=(doc.title||'').trim();if(tt)document.title=tt;let back=false;const restore=()=>{if(back)return;back=true;document.title=t0;removeEventListener('afterprint',restore)};addEventListener('afterprint',restore);
  setTimeout(()=>{try{window.print()}catch(e){toast('چاپ در این برنامه ممکن نیست؛ از «متن» استفاده کنید',true)}setTimeout(restore,60000)},80)}

/* ============ برگه‌ها ============ */
let tmpISO=null,confirmCb=null,dpMode='';
/* پنجره پایین مثل iOS: بالا آمدن فنری، صفحه پشت عقب می‌رود؛ بستن با یک نسخه تصویری که پایین می‌لغزد
   (خود پنجره همان لحظه بسته و خالی می‌شود تا کدهایی که بلافاصله پنجره بعدی را باز می‌کنند درست کار کنند) */
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function sheet(h){window.__navT=performance.now();/* v75.6 (خواسته صاحب اپ): پنجره (مثلاً تأیید حذف حساب) زیر کیبورد نماند — کادر نوشتن بیرون پنجره اول کیبورد را می‌بندد */{const a=document.activeElement;if(a&&a.matches&&a.matches('input,textarea,select,[contenteditable]')&&!a.closest('#sheet'))a.blur()}const o=$('ov'),s=$('sheet'),open=!o.classList.contains('hide');s.innerHTML=h;
  if(open){if(!RM()){s.classList.remove('swap');void s.offsetWidth;s.classList.add('swap')}}
  else{shOpenT=Date.now();s.classList.remove('swap','drag','snap');s.style.transform='';s.scrollTop=0;o.classList.remove('hide');document.documentElement.classList.add('shopen')}}
/* v70.2: کاری که بعد از بسته شدن پنجره فعلی باید انجام شود (یک بار)؛ مثلاً بعد از «مشخصات مشتری» در سند، باز شدن «تشخیص» */
let sheetAfter=null;
function closeSheet(){window.__navT=performance.now();const o=$('ov'),s=$('sheet');try{if(history.state&&history.state.ck&&!o.classList.contains('hide')&&s.querySelector('.ckw,.galg')){window.__ckPopIgn=1;history.back()}}catch(_){}if(sheetAfter){const f=sheetAfter;sheetAfter=null;setTimeout(()=>{try{f()}catch(_){}},260)}if(o.classList.contains('hide')){s.innerHTML='';return}
  if(!RM()&&s.innerHTML){try{const g=o.cloneNode(true);g.removeAttribute('id');g.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
    const A=s.querySelectorAll('input,textarea,select'),B=g.querySelectorAll('input,textarea,select');A.forEach((e,i)=>{const x=B[i];if(!x)return;if(e.type==='checkbox'||e.type==='radio')x.checked=e.checked;else x.value=e.value});
    const gs=g.querySelector('.sheet'),m=/translateY\(([-\d.]+)px\)/.exec(s.style.transform||'');gs.style.transform='';gs.classList.remove('drag','snap','swap');if(m)gs.style.setProperty('--dy',m[1]+'px');
    /* v91.1 (خواسته صاحب اپ: «انیمیشن ذخیره شد روی خود دکمه اجرا و بعد پنجره بسته شود»): اگر پنجره با زدن دکمه اصلی‌اش بسته می‌شود (TOPCX در 15zn)،
       همان دکمه در نسخه تصویری پنجره سبز و «✓ … شد» می‌شود، پنجره لحظه‌ای می‌ماند و بعد پایین می‌رود — دیگر قرص سبز جدا وسط صفحه نمی‌ماند */
    let hold=0;try{const cx=typeof TOPCX!=='undefined'?TOPCX:null;if(cx&&cx.b&&!cx.bad&&s.contains(cx.b)){const Q='.sh-h .xtop,.ckok,.xgo,.shsv',i=[...s.querySelectorAll(Q)].indexOf(cx.b),gb=i>=0?[...g.querySelectorAll(Q)][i]:null;
      if(gb){gb.classList.add('cpdone');gb.disabled=true;gb.innerHTML=ic('check')+'<span>'+esc(okWord(cx.t))+'</span>';g.classList.add('okhold');cx.done=1;hold=460;
        /* شکل پنجره با قاعده‌های «#sheet …» ساخته می‌شود؛ برای همین مکث کوتاه، نسخه تصویری هم همان شناسه را می‌گیرد (بعد از پنجره واقعی در صفحه است، پس $('sheet') و جستجوها اول واقعی را می‌یابند) و همه data-* آن پاک می‌شود */
        gs.id='sheet';g.querySelectorAll('*').forEach(e=>{for(const a of [...e.attributes])if(a.name.slice(0,5)==='data-')e.removeAttribute(a.name)});try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}}}}catch(_){}
    g.classList.add('ghost','out');g.setAttribute('aria-hidden','true');document.body.appendChild(g);gs.scrollTop=s.scrollTop;setTimeout(()=>g.remove(),360+hold)}catch(e){}}
  // نمونهٔ ۱۴۰٫۵، خواسته صاحب اپ، بستن معاملات نباید فهرست قبلی و شنوندهٔ اسکرول را نگه دارد.
  if(tradeRowsOff||myTradeState&&(s.querySelector('.myTrade')||tradeCalendar())){tradeUnbindRows();myTradeState=null}
  o.classList.add('hide');s.innerHTML='';s.style.transform='';s.classList.remove('drag','snap','swap');document.documentElement.classList.remove('shopen')}
/* بستن پنجره با کشیدن به پایین (از سربرگ، یا هر جا وقتی محتوا بالای خودش است) */
(()=>{let g=null;
  document.addEventListener('touchstart',e=>{const s=$('sheet');if(e.touches.length!==1||!s||$('ov').classList.contains('hide')||!s.contains(e.target))return;
    const head=e.target.closest('.sh-h')||e.touches[0].clientY-s.getBoundingClientRect().top<34;/* v66.5 (خواسته صاحب اپ: «اسکرول‌ها درست کار نمی‌کند»): هر فهرست داخل پنجره که خودش اسکرول می‌خورد و بالای خودش نیست،
       انگشت را برای خودش نگه می‌دارد (قبلاً فقط چند فهرست نام‌برده مستثنا بودند و بقیه با کشیدن به پایین پنجره را می‌بستند) */
    // v140.4 خواسته صاحب اپ، کشیدن فهرست معاملات برای اسکرول، پنجره را نبندد.
    // نمونهٔ ۱۴۰٫۵، خواسته صاحب اپ، وسط اسکرول معاملات کشیدن سربرگ ثابت هم پنجره را نبندد.
    if(s.querySelector('.myTrade')&&(s.scrollTop>0||e.target.closest('.myTrade')))return;
    const sc=!head&&inScr(e.target,s);if(!head&&(s.scrollTop>0||(sc&&sc.scrollTop>0)||e.target.closest('input,textarea,select,.chps,.d6kd,.acpick,.wheels,.swr')))return;
    g={y:e.touches[0].clientY,x:e.touches[0].clientX,t:performance.now(),lk:null,d:0,head:!!head}},{passive:true});
  tmAdd(e=>{if(!g)return;const s=$('sheet'),t=e.touches[0],dy=t.clientY-g.y,dx=t.clientX-g.x;
    if(!g.lk){if(Math.abs(dy)<6&&Math.abs(dx)<6)return;g.lk=dy>0&&dy>Math.abs(dx)*1.1&&(g.head||s.scrollTop<=0)?'v':'x';if(g.lk==='v'){s.classList.add('drag');s.classList.remove('snap')}}
    if(g.lk!=='v')return;e.preventDefault();g.d=Math.max(0,dy);const v=g.d<0?g.d*.3:g.d;s.style.transform=`translateY(${v}px)`;g.v=(g.d)/(performance.now()-g.t)});
  const end=e=>{if(!g)return;const z=g;g=null;const s=$('sheet');if(z.lk!=='v')return;s.classList.remove('drag');
    if(s.querySelector('.myTrade')){
      if(e.type==='touchcancel')z.d=0;
      // با رها کردن دست، حرکت ورود از پایین دوباره شروع نشود.
      s.getAnimations?.().find(a=>a.animationName==='shUp')?.finish()
    }
    if(z.d>Math.min(140,s.offsetHeight*.35)||(z.v>.6&&z.d>40)){if(typeof ACT!=='undefined'&&ACT.close)ACT.close();else closeSheet()}
    else{s.classList.add('snap');s.style.transform='';setTimeout(()=>s.classList.remove('snap'),430)}};
  document.addEventListener('touchend',end,{passive:true});document.addEventListener('touchcancel',end,{passive:true})})();
function openDate(mode){dpMode=typeof mode==='string'?mode:'';const nw=dpMode==='new',ep=dpMode==='epay',py=dpMode==='pay'||ep;setDp(nw?todayISO():ep?((entRow()||{}).payDate||todayISO()):py?(fPay||payDef()):dateVal,'j');const dw=nw||py?[]:datesWith().slice(0,12);
  const Q=py?[[0,'امروز'],[1,'فردا'],[2,'پس‌فردا']]:[[0,'امروز'],[-1,'دیروز'],[-2,'پریروز']];DPW=nw||py?null:new Map(datesWith().map(x=>[x.iso,x]));
  sheet(`<div class="sh-h"><div><b>${py?'تاریخ واریز':nw?'لیست جدید':'تاریخ گزارش'}</b><small class="shsub">${py?'این واریزی برای چه روزی است؟ (لیست همچنان تاریخ امروز را می‌خورد)':nw?'همه واریزی‌های این لیست با همین تاریخ ثبت می‌شوند':'در ثبت، لیست‌ها و تقسیم همین تاریخ به کار می‌رود'}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="dpw"><div class="dpc" id="dprev"></div>
  <div class="dpq">${Q.map(([o,l])=>`<button data-act="dpQ" data-o="${o}">${l}</button>`).join('')}</div>
  <div class="dpb"><div class="seg dpseg"><button class="on" data-act="dtab" data-t="j">شمسی</button><button data-act="dtab" data-t="g">میلادی</button></div>
  <div class="wheels rtl" id="wheels"><div class="wheel" id="wd"></div><div class="wheel" id="wm"></div><div class="wheel" id="wy"></div></div></div>
  <div><button class="xgo" data-act="dok">${nw?'شروع لیست':py?'همین روز':'تأیید'}</button></div>
  ${dw.length?`<div class="dph"><b>روزهایی که واریزی دارند</b><small>زدن = همان روز</small></div><div class="dpls">${dw.map(x=>{const D=dates(x.iso);return `<button class="dpl${x.iso===dateVal?' on':''}${x.bad?' err':''}" data-act="pickDate" data-iso="${x.iso}"><span class="dd"><small>${esc(D.wd)}</small><b>${toFa(D.jd)}</b><small>${JM[D.jm-1]}</small></span><span class="tx"><small>${dpRel(x.iso)} · ${toFa(x.n)} واریزی</small><b>${fmt(x.s)}</b>${x.bad?`<i>${toFa(x.bad)} خطادار</i>`:''}</span></button>`}).join('')}</div>`:''}</div>`);
  ['d','m','y'].forEach(w=>$('w'+w).addEventListener('scroll',()=>onWheel(w),{passive:true}));buildWheels();updDp()}
/* v78.8 امنیت: متن پیام همیشه escape می‌شود (نام مشتری‌ها در پیام‌ها خام وارد صفحه می‌شد = راه XSS)؛ پیامی که عمداً HTML دارد {html} می‌فرستد و خودش escape می‌کند */
function askConfirm(msg,yes,cb){confirmCb=cb;const m=msg&&typeof msg==='object'&&msg.html!=null?msg.html:esc(String(msg==null?'':msg)).replace(/\n/g,'<br>');sheet(`<div class="sh-h"><b>${m}</b></div><div class="row"><button class="btn sec" data-act="close">انصراف</button><button class="btn red" data-act="yes">${yes}</button></div>`)}
/* ============ رویدادها ============ */
function delEntry(id){const x=entries.find(y=>y.id==id);if(!x)return;/* v106.2: واریزی سندی که روز دیگری هم دارد → مبلغش به همان روز می‌رود */if(typeof wdMergeDel==='function'&&wdMergeDel(x))return;trashIds([x.id],'حذف دستی');logA('del','حذف واریزی',x.name+' | '+fmt(x.amount)+' تومان | '+dates(x.entryDate).fa,{ids:[x.id],before:pick(x)});
  const evId=audit[0].id;render();toast('«'+x.name+'» به سطل بازیابی رفت','', 'بازگردانی',()=>undoEv(evId))}
// v138.2 خواسته صاحب اپ، تعداد واریزی‌های تاریخ انتخابی هم با لیست هماهنگ باشد.
{const _u=updDp;updDp=function(){_u();if(dpMode==='new'&&$('dprev')){const n=dayEntries(tmpISO).length;$('dprev').insertAdjacentHTML('beforeend',`<div class="dpn">${n?'این تاریخ '+fmt(n)+' واریزی دارد؛ ادامه همان لیست':'لیست خالی؛ از ردیف ۱ شروع می‌شود'}</div>`)}}}
function startList(iso){dateVal=iso;alloc=null;editId=null;go('entry');const n=dayEntries().length;toast(n?'ادامه لیست '+dates(iso).fa+' ('+fmt(n)+' واریزی)':'لیست '+dates(iso).fa+' شروع شد')}
