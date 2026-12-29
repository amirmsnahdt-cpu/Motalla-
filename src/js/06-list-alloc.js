/* ---------- جزئیات یک لیست (بر اساس تاریخ واریز) ---------- */
let ldKey=todayISO(),ldX=null,ldOpen=new Set(),ldQ='';
function ldData(key){AM=AM||allocMap();const rv=wdReviewIndex(),rows=validated().filter(r=>PD(r)===key&&!rv.has(String(r.id))),BI=new Map();batches.forEach(b=>b.items.forEach(x=>{if(!BI.has(x.id))BI.set(x.id,{...x,bid:b.id})}));
  const G=[],FS=[];rows.forEach(r=>{if(r.full){FS.push(r);return}const bi=BI.get(r.id),al=AM.get(r.id);const x=bi?{...bi,name:bi.name||r.name}:{id:r.id,name:r.name,code:r.code||'',amount:r.amount,total:r.total,settled:r.settled,settles:r.settles,iban:r.iban,bank:r.bankShow||'',st:'none'};const k=(bi&&bi.src)||(al&&al.src)||'تخصیص نیافته';let g=G.find(z=>z.name===k);if(!g)G.push(g={name:k,rows:[]});g.rows.push(x)});
  const it=G.flatMap(g=>g.rows),c=bStat({items:it}),eds=[...new Set(rows.map(r=>r.entryDate))].sort();return{rows,G,FS,it,c,eds}}
const ldSt=x=>x.st==='ok'?['تسویه شده','g']:x.st==='fail'?['ناموفق','r']:x.st==='pending'?['در انتظار','w']:['ارسال نشده','n'];
/* ---------- لیست واحد هر تاریخ واریز: تخصیص، ارسال، پیگیری و رسید در یک صفحه ---------- */
/* واریزی‌های این لیست به گروه‌ها: خطادار، تخصیص‌نیافته، هر منبع (آماده ارسال یا ارسال‌شده با وضعیت)، تسویه با مشتری */
function hubData(k,live){AM=allocMap();const M=vMap(),rv=wdReviewIndex(),day=validated().filter(r=>PD(r)===k);
  const review=day.filter(r=>rv.has(String(r.id))&&!r.sentBid&&!r.full),rows=day.filter(r=>!review.includes(r)).map(r=>live?trProject(r,live):r),P=parts(k),BI=new Map(),PID=new Map();
  batches.forEach(b=>b.items.forEach((x,i)=>{if(!BI.has(x.id))BI.set(x.id,{b,i,x})}));
  P.forEach(p=>(p.ids||[]).forEach(id=>{if(!PID.has(id))PID.set(id,p)}));
  const G=new Map(),un=[],bad=[],FS=[],dr=new Set();
  const gOf=name=>{let g=G.get(name);if(!g)G.set(name,g={name,so:sources.find(z=>z.name===name),rows:[],dr:[],pids:new Set(),c:{ok:0,fail:0,pending:0,none:0},sum:0,closed:true});return g};
  rows.forEach(r=>{if(r.full){FS.push(r);return}const bi=r.sentBid?BI.get(r.id):null;
    if(bi){const g=gOf(bi.x.src||'بدون منبع'),st=bi.x.st||'pending';g.rows.push({r,st,bi});g.c[st]++;g.sum+=r.amount;if(!bi.b.closed)g.closed=false;if(bi.x.pid!=null)g.pids.add(bi.x.pid);return}
    const p=PID.get(r.id);if(p&&!p.sent){const g=gOf(p.src.name);g.rows.push({r,st:'none',p});g.c.none++;g.sum+=r.amount;g.closed=false;g.pids.add(p.id);if(!g.dr.includes(p))g.dr.push(p);dr.add(p);return}
    (r.level===2?bad:un).push(r)});
  const GL=[...G.values()],it=GL.flatMap(g=>g.rows),cnt=k2=>it.filter(z=>z.st===k2).length;
  const fsT=FS.reduce((a,r)=>a+(r.total||0),0),tot=sum(rows.filter(r=>!r.full))+fsT,okS=it.filter(z=>z.st==='ok').reduce((a,z)=>a+z.r.amount,0)+fsT;
  const sent=it.filter(z=>z.bi),closed=sent.length>0&&sent.every(z=>z.bi.b.closed)&&!un.length&&!dr.size&&!bad.length;
  return{k,rows,review,rv,G:GL,un,bad,FS,dr:[...dr],tot,okS,ok:cnt('ok')+FS.length,pend:cnt('pending'),fail:cnt('fail'),none:cnt('none'),sent:sent.length,closed,eds:[...new Set(rows.map(r=>r.entryDate))].sort()}}
const hubOpen=new Map();
/* منبع‌ها بسته باز می‌شوند (حتی اگر هنوز تسویه نشده باشند)؛ با زدن روی منبع باز و بسته می‌شود */
const hubIsOpen=g=>hubOpen.has(g.name)?hubOpen.get(g.name):false;
/* v86.4 (خواسته صاحب اپ: «دکمه‌ها بالا باشد ولی جای‌گذاری منظم‌تر»): یک گروه مرتب در سرتیتر — خروجی (آیکون)، خودکار (آیکون بنفش)،
   «+ تخصیص» (قرص آبی)؛ هم‌قد و هم‌تراز. «ارسال» (hdGo) جدا کنارش می‌آید */
function ldHdr(){const d=hubData(ldKey);if(!d.rows.length)return '';const al=d.un.length&&can('split');
  return `<span class="ldhb">${can('export')?`<button class="ldb0" data-act="ldExp" aria-label="خروجی" title="خروجی">${ic('open')}</button>`:''}${al?`<button class="ldb0 v" data-act="aaOpen" aria-label="تخصیص خودکار" title="تخصیص خودکار">${ic('split')}</button><button class="ldb1" data-act="allocNew" aria-label="تخصیص به منبع">${ic('plus')}<span>تخصیص</span></button>`:''}</span>`}
// v138.4 خواسته صاحب اپ، نام و لوگوی مشترک برای تشخیص حساب کافی نیست.
// پیوند قطعی منبع یا شبای معتبر و یکتای خود حساب مغازه ملاک است، بدون تغییر پیوند و سابقه.
function hubBankLinks(groups,banks){
  const joined=new Map(),owners=bkCus(),available=sources.filter(s=>!s.cash&&!s.del);
  const same=(a,b)=>a!=null&&b!=null&&String(a)===String(b);
  const iban=s=>{const n='IR'+ibD(s?.iban);return ibanOk(n)?n:''};
  const sourceIds=new Map(allParts().map(p=>[String(p.id),p.src?.id]));
  for(const g of groups){
    const so=g.so;
    if(!so||so.id==null||!available.includes(so)||sources.filter(s=>s.name===g.name).length!==1)continue;
    if(g.rows.some(o=>{
      const id=o.p?.src?.id??sourceIds.get(String(o.bi?.x.pid));
      return id!=null&&!same(id,so.id)
    }))continue;
    const direct=owners.filter(c=>same(c.srcId,so.id));
    const key=iban(so),matches=c=>[c,c.bk].some(z=>iban(z)===key);
    const candidates=direct.length?direct:key&&available.filter(s=>iban(s)===key).length===1?owners.filter(matches):[];
    if(candidates.length!==1)continue;
    const c=candidates[0],b=banks.get(String(c.id));
    if(!b||b.group||c.srcNo||c.srcId!=null&&c.srcId!==''&&!same(c.srcId,so.id)||
       key&&[c,c.bk].some(z=>iban(z)&&iban(z)!==key))continue;
    b.group=g;
    b.sum=b.rows.reduce((s,o)=>s+Number(o.z.amount),0);
    b.wait=b.rows.filter(o=>o.z.st==='wait').length;
    joined.set(g,b)
  }
  return joined
}
// نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، گزارش و لیست از یک محاسبه استفاده می‌کنند.
function hubDailyTotals(ldKey){const live=trDraftList();let d=hubData(ldKey,live);
  // v137.6 خواسته صاحب اپ، سند یک بار در خلاصهٔ نمایشی و هر حواله یک ردیف در مشتری به مشتری.
  const closedHere=wdClosedList(ldKey);
  // v137.9 خواسته صاحب اپ، دستیِ جزئی و کامل کنار سیستمی، بدون دوباره‌شماری مبلغ رزروشده
  const manualHere=closedHere.concat(d.rows.map(r=>trManualDoc(r)).filter(x=>x&&cuSeen(x.c)));
  const partial=d.rows.filter(r=>!r.full).reduce((n,r)=>n+r.settled,0);
  const added=partial+manualHere.reduce((n,x)=>n+x.covered,0);
  const held=manualHere.reduce((n,x)=>n+x.t.pays.reduce((s,p)=>trManual(p)&&pAmt(p)<0&&!trApproved(p)?s-pAmt(p):s,0),0)+
    d.rows.reduce((n,r)=>n+r.stlW.reduce((s,z)=>s+Number(z.amount),0),0);
  const pending=closedHere.filter(o=>trPending(o.e)).length+d.rows.filter(r=>(r.full||stOf(r.id)==='ok')&&trPending(r)).length;
  d={...d,ok:d.ok+closedHere.length-pending,pend:d.pend+pending,tot:d.tot+added,okS:d.okS+added-held};
  return {d,closedHere,manualHere,live}
}
// v139.9 خواسته صاحب اپ، مشخصات نمایشی حواله در جست‌وجو، فهرست‌ها و روز واریز یکسان باشد.
// فقط ارجاع‌های مجاز در همین جست‌وجو نگهداری می‌شوند تا تغییر دسترسی یا نام کهنه نماند.
function depSearchIndex(){
  const parties=new Map(),origins=new Map(),docs=new Map();
  for(const c of CU())if(cuSeen(c))parties.set(String(c.id),c);
  for(const e of entries)if(!e.del&&e.wd)origins.set(String(e.id),e.wd);
  function invoice(c,id){
    if(!c||id==null)return null;
    if(!docs.has(c))docs.set(c,new Map((c.txs||[]).filter(t=>!t.del&&!t.draft).map(t=>[String(t.id),t])));
    return docs.get(c).get(String(id))
  }
  return {parties,origins,invoice}
}
function depSearchFields(r,ix){
  const wd=r.wd||ix.origins.get(String(r.splitOf)),owner=ix.parties.get(String(wd?.cu));
  return [fullName(r),r.name,r.holder,r.code,r.sno,r.phone,r.nid,r.card,r.acct,r.iban,r.bank,r.bankShow,r.note,
    r.amount,r.total,r.createdBy,r.updatedBy,owner&&cuName(owner),owner?.cno,owner?.phone,owner&&wd.no]
}
function depTextHit(fields,Q){
  if(!Q)return true;
  const text=srN(fields.filter(Boolean).join(' | ')).replace(/(\d)[.\-/](?=\d)/g,'$1');
  return srHitS(text,Q,true)
}
function depTextQuery(q){
  return srQ(toEn(String(q||'')).replace(/(\d)[.\-/](?=\d)/g,'$1'))
}
function ldPayments(rows,manualHere,Q,ix){
  const CS=[];
  for(const r of rows)for(const [i,z] of (r.settles||[]).entries())if(+z.amount>0&&!z.del)CS.push({r,z,i});
  for(const {e,c,t} of manualHere)for(const p of t.pays){
    if(p.m!=='nm'||p.del||pAmt(p)>=0||p.wt&&!p.okAt)continue;
    CS.push({r:e,z:{name:p.cuName||'طرف حواله',amount:-pAmt(p),inv:t.no,tn:p.tn,st:trApproved(p)?'ok':'wait'},manual:{c,t,p}})
  }
  if(!CS.length)return CS;
  ix=ix||depSearchIndex();
  for(const item of CS){
    const {r,z,manual}=item,wd=r.wd||ix.origins.get(String(r.splitOf));
    const a=ix.parties.get(String(z.byInv?.cu??z.cuId)),b=manual?.c||ix.parties.get(String(wd?.cu));
    const from=z.name||(a&&cuName(a))||'مشتری',to=manual?cuName(b):fullName(r)||(b&&cuName(b))||'گیرنده';
    const owner=b&&cuName(b),doc=manual?.t||ix.invoice(a,z.byInv?.tx);
    item.from=from;item.to=to;item.doc=doc;
    item.owner=owner&&srN(owner)!==srN(to)?owner:'';
    if(Q)item.found=depTextHit([...depSearchFields(r,ix),from,to,a&&cuName(a),a?.cno,a?.phone,
      z.inv,z.tn,z.amount,z.note,z.phone,z.by,z.okBy,doc?.no,doc?.note,doc?.by,manual?.p.ds,manual?.p.note,
      manual||z.manual?'ثبت دستی حواله':'',stlBkC(z)?'بانک':'مشتری به مشتری',
      z.st==='wait'?'منتظر در انتظار تأیید':'تأیید شد',r.full?'تسویه کامل واریزی':''],Q)
  }
  return CS
}
// تاریخچهٔ نمایش مستقل از صف پرداخت است. برای مبلغ پوشش‌داده‌شده، واریزی یا تخصیص تازه نساز.
function depSearchHistory(query,archive){
  const date=qDate(query),Q=date?null:depTextQuery(query);
  if(!archive&&fS)return null;
  if(!Q&&!date&&(archive||!fT&&!fP&&!fD&&fF==='all'))return null;
  const ix=depSearchIndex(),base=validated(),manual=wdClosedList(),seen=new Set(manual.map(o=>String(o.e.id)));
  // مسیر سندهای دستیِ جزئی یا قدیمی نیز همان بررسی سند واریزی روز را دارد.
  const possible=new Map();
  for(const c of ix.parties.values())for(const t of c.txs||[]){
    if(t.type!=='inv'||t.del||t.draft||t.review||!t.pays?.some(p=>trManual(p)&&pAmt(p)<0))continue;
    if(!possible.has(c))possible.set(c,new Set());
    possible.get(c).add(String(t.no))
  }
  for(const r of base){
    if(!r.wd||r.splitOf!=null||seen.has(String(r.id)))continue;
    const c=ix.parties.get(String(r.wd.cu));
    if(!possible.get(c)?.has(String(r.wd.no)))continue;
    const m=trManualDoc(r);if(m&&m.c===c){manual.push(m);seen.add(String(r.id))}
  }
  const eligible=r=>!r.del&&(archive||(!fD||r.entryDate===fD)&&(!fP||PD(r)===fP)&&(!fT||fTK(r)===fT))&&
    (!date||r.entryDate===date||PD(r)===date);
  const hits=ldPayments(base.filter(r=>r.settles?.length&&eligible(r)),manual.filter(m=>eligible(m.e)),Q,ix)
    .filter(o=>(!Q||o.found)&&(archive||fF==='all'||fF===(o.z.st==='wait'?'pend':'ok')));
  const day=o=>archive?PD(o.r):fTK(o.r);
  hits.sort((a,b)=>String(day(b)).localeCompare(String(day(a)))||b.r.id-a.r.id);
  const ids=new Set(hits.filter(o=>!o.manual&&o.r.full).map(o=>String(o.r.id)));
  const limit=liteCap(hits.length,archive?arcN:fN,12);
  let html='',last;
  for(const o of hits.slice(0,limit)){
    const k=day(o);
    if(k!==last){
      if(html)html+='</div></div>';
      html+=`<div class="fday sticky pd hit"><span>${esc(dates(k).fa)}</span><small>حواله‌ها</small></div><div class="ldg"><div class="ldcul">`;
      last=k
    }
    // نمونهٔ ۱۴۰٫۱، خواسته صاحب اپ، نتیجهٔ جستجو ابتدا جزئیات همان واریزی را باز کند
    html+=ldPaymentRow(o,!archive)
  }
  if(html)html+='</div></div>';
  if(hits.length>limit)html+=`<button class="btn sec" data-act="${archive?'arcMore':'findMore'}">نمایش بیشتر · ${fmt(hits.length-limit)} حواله</button>`;
  return {ix,Q,html,ids}
}

function ldPaymentRow({r,z,manual,from,to,owner,doc},searchResult=false){
      const w=z.st==='wait',bank=stlBkC(z),avatar=bank&&bkAvH(bank)||esc(userInit(from));
      if(bank&&!manual){
        const x={...r,bankShow:r.bankShow||ibanBank(r.iban)||r.bank||'',rem:false};
        return `<div class="blist ldBankPart">${homeRow(x,{t:doc,settlement:z,recipient:to})}</div>`
      }
      const title=`<span class="ldParty"><bdi><i>از</i> ${esc(from)}</bdi><bdi><i>به</i> ${esc(to)}</bdi>${owner?`<bdi><i>خرید</i> ${esc(owner)}</bdi>`:''}</span>`;

      if(z.local)return `<div class="fcard trRow"><div class="txr bxtx ldcu way"><span class="tx"><b>${title}</b><small>پیش‌نویس · در انتظار ثبت سند</small></span><b class="w">${fmt(z.amount)} تومان</b></div></div>`;
      const sub=manual
        ?`<em>ثبت دستی</em> سند ${esc(toFa(manual.t.no))}${xrPh(manual.p).length?ic('gal'):''}`
        :esc([(doc?invTitle(doc)+(bank&&doc.date?' · '+bkListDate(doc):''):'')||(z.manual?'ثبت دستی':z.cuId?'حساب مشتری':'بدون حساب'),r.full?'تسویه کامل واریزی':'بخشی از واریزی',z.tn?'پیگیری '+toFa(z.tn):''].filter(Boolean).join(' · '));
      const account=manual?`<button type="button" class="ldAccount" data-act="cuOpen" data-id="${esc(manual.c.id)}" aria-label="حساب مشتری ${esc(to)}">${ic('user')}</button>`:'';
      const attrs=manual?trAttr(manual.c,manual.t,manual.p):trLink(r,z);
      const photo=!bank&&(manual?can('debt'):can('edit')&&z.id!=null)?trPhotoButton(attrs,manual?xrPh(manual.p):stImgs(z),from):'';
      // v138.8 خواسته صاحب اپ، تیک ابتدای ردیف سمت راست باشد و نام دو طرف خوانا بماند.
      const check=!bank&&(manual?can('debt')&&cuSeen(manual.c):z.id!=null)?trOkButton(attrs,w):'';
      return `<div class="fcard trRow${manual?' ldManual':''}${check?' trAwait':''}">${check}${account}<button type="button" class="txr bxtx ldcu${w?' way':''}" ${manual?`aria-label="${searchResult?'جزئیات واریزی سند':'سند و رسید'} ${esc(toFa(manual.t.no))} از ${esc(from)} به ${esc(to)}، ثبت دستی ${fmt(z.amount)} تومان" `:''}data-act="${manual&&!searchResult?'depDocGo':'openEnt'}" data-id="${esc(r.id)}">
        ${manual?'':`<span class="bri bxbi ${w?'t-pend':'t-pin'}">${avatar}</span>`}
        <span class="tx"><b class="ldPair">${title}</b><small>${sub}</small></span>
        <span class="txv txv2"><b class="${w?'w':'b'}"><span><bdi dir="ltr">${fmt(+z.amount||0)}</bdi> <i>تومان</i></span><small>${bank?(w?'در انتظار تأیید':'تأیید شد'):trReceiptBadge(w,z.okBy)}</small></b></span></button>${photo}</div>`
    }
function vLday(){
  ldX=null;
  const {d,closedHere,manualHere,live}=hubDailyTotals(ldKey);
  if(!d.rows.length&&!d.review.length&&!closedHere.length)return `<div class="spempty"><div class="spill">${ic('list')}</div><b>این لیست خالی است</b><span>برای ${esc(pdHead(ldKey))} واریزی‌ای ثبت نشده.</span></div>`;
  // v137.9 خواسته صاحب اپ، پیش‌نویس‌های باز همین دستگاه با ماندهٔ جدید لیست
  const local=validated().filter(r=>PD(r)===ldKey&&!d.rv.has(String(r.id))).map(r=>{
    const p=live.get(r.id);
    // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، تأیید پیش‌نویس از ثبت سند جداست.
    return p?trLiveHTML(r,p.amount,r.amount,p.name,p.manual,false,p.approved):''
  }).join('');
  const all=d.rows.length+closedHere.length,pc=d.tot?d.okS/d.tot*100:0,done=all>0&&!d.review.length&&d.ok===all;
  let h=`<div class="ldtop"><span class="ldic">${ic('cal')}</span><div><b>${esc(pdHead(ldKey))}</b><small>${d.eds.length&&!(d.eds.length===1&&d.eds[0]===ldKey)?'ثبت '+d.eds.map(e=>esc(relDay(e))).join('، ')+' · ':''}${fmt(all)} واریزی${d.closed?' · بایگانی شده':''}</small></div></div>
  <div class="ldhero${done?' ok':''}"><small>${done?'لیست کامل تسویه شد ✓':'تسویه شده تا الان'}</small><b>${fmt(d.okS)}<i>تومان</i></b><em>از کل ${fmt(d.tot)} تومان</em><span class="ldbar"><i style="width:${pc}%"></i></span>
  <div class="ldst">${[['hold','تخصیص‌نیافته',d.un.length+d.bad.length],['send','آماده ارسال',d.none],['clock','در انتظار',d.pend],['check','تسویه شده',d.ok]].map(([k,t,v])=>`<div><i class="ldsi">${ic(k)}</i><small>${t}</small><b>${fmt(v)}</b></div>`).join('')}</div></div>
  ${dueShortcut(ldKey,all)}${local}<div class="fsearch ldq">${ic('search')}<input id="ldq" type="search" value="${esc(ldQ)}" placeholder="نام دو طرف، سند، مبلغ، پیگیری" autocomplete="off" enterkeyhint="search">${ldQ?'<button class="x" data-act="ldQClr" aria-label="پاک کردن">×</button>':''}</div>`;
  // v139.9 خواسته صاحب اپ، جست‌وجوی ردیف بانکی و تخصیص‌نیافته با همان مشخصات واریزی.
  const lq=ldQ.trim(),Q=depTextQuery(lq),ix=Q?depSearchIndex():null;
  const hit=(r,z)=>!Q||depTextHit([...depSearchFields(r,ix),z?.bi?.x.src,z?.bi?.x.tn,z?.bi?.x.note,
    proofs.get(r.id)?.t?.no,AM?.get(r.id)?.src,AM?.get(r.id)?.tn],Q);
  let hits=0;
  // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ. فقط سند واقعی همین پرداخت در فهرست نشان داده شود.
  const proofs=new Map(),lookup=d.sent?bkListProof():null;
  for(const g of d.G)for(const o of g.rows)if(o.bi){
    const row=lookup(o.bi.b,o.bi.x);
    if(row)proofs.set(o.r.id,row)
  }
  const rowsHTML=L=>{ROWDATE=false;ROWSRC=false;ROWTRK=true;ROWMOVE=can('split');try{return wdDisplayGroups(L).map(g=>wdGroupRow(g,r=>homeRow(r,proofs.get(r.id)))).join('')}finally{ROWSRC=true;ROWTRK=false;ROWMOVE=false}};
  const checking=d.review.filter(r=>hit(r));hits+=checking.length;
  if(checking.length)h+=`<section class="rvList"><div class="rvTit">${ic('alert')} نیازمند بررسی · ${fmt(checking.length)} ردیف</div>
    <p>این مبلغ در جمع واریزی‌های قابل ارسال حساب نشده است.</p>${checking.map(x=>wdReviewRow(x,d.rv.get(String(x.id)))).join('')}</section>`;
  const B=d.bad.filter(r=>hit(r));hits+=B.length;
  if(B.length)h+=`<div class="spsec bad"><div><b>${fmt(B.length)} واریزی خطادار</b><small>تا اصلاح نشوند تخصیص داده نمی‌شوند؛ برای اصلاح بزنید</small></div></div><div class="blist fcard">${rowsHTML(B)}</div>`;
  const U=d.un.filter(r=>hit(r));hits+=U.length;
  if(U.length)h+=`<div class="spsec hubs"><div><b>تخصیص‌نیافته</b><small>${fmt(wdDisplayGroups(U).length)} ردیف · ${fmt(sum(U))} تومان · کشیدن به چپ: انتقال به یک منبع</small></div></div><div class="blist fcard">${rowsHTML(U)}</div>`;
  /* v71.5 (خواسته صاحب اپ: «یک لیست از واریزی‌های مشتری به مشتری مثل بانک — همه پرداختی‌ها از مشتری»):
     گروه «مشتری به مشتری» = هر تسویه از مشتری روی هر واریزی این لیست (کامل یا بخشی)، یک ردیف برای هر پرداخت:
     پرداخت‌کننده → فروشنده، مبلغ، سند دریافت و وضعیت (سبز تأییدشده، زرد در انتظار)؛ زدن ردیف = جزئیات واریزی. جمع مثل منبع‌های بانکی. */
  const CS=ldPayments(d.rows,manualHere,Q,ix),CF=CS.filter(item=>!Q||item.found);
  hits+=CF.length;
  const row=ldPaymentRow;
  // v138.4 خواسته صاحب اپ، دو مسیر پرداخت یک حساب فقط در نمایش یک گروه‌اند.
  // ارسال، تأیید گروهی، خروجی و مبلغ قابل پرداخت همچنان فقط با ردیف‌های تخصیص کار می‌کنند.
  const banks=new Map(),peers=[],matched=new Set(CF);
  for(const item of CS){
    const c=stlBkC(item.z);
    if(!c){peers.push(item);continue}
    const id=String(c.id);
    if(!banks.has(id))banks.set(id,{c,rows:[]});
    banks.get(id).rows.push(item)
  }
  const combined=banks.size?hubBankLinks(d.G,banks):new Map();
  if(d.G.length||banks.size)h+=`<div class="spsec"><div><b>منبع‌ها</b><small>برای باز و بسته شدن بزنید · «⋯» خروجی ${combined.size?'ردیف‌های لیست':'همان منبع'}</small></div></div>`;
  // v138.4 خواسته صاحب اپ، وضعیت همهٔ ردیف‌های نمایشی در ترتیب منبع‌ها لحاظ شود.
  const gDone=g=>g.c.ok===g.rows.length&&!combined.get(g)?.wait,RO={fail:0,pending:1,none:2,ok:3};
  d.G.slice().sort((a,b)=>gDone(a)-gDone(b)).forEach(g=>{
    const docs=combined.get(g),found=docs?docs.rows.filter(o=>matched.has(o)):[];
    const R=g.rows.filter(z=>hit(z.r,z)).sort((a,b)=>(RO[a.st]??2)-(RO[b.st]??2));
    if(lq&&!R.length&&!found.length)return;
    hits+=R.length;
    const n=g.rows.length+(docs?.rows.length||0),c={...g.c,ok:g.c.ok+(docs?docs.rows.length-docs.wait:0),pending:g.c.pending+(docs?.wait||0)};
    const op=hubIsOpen(g)||!!lq,pc2=n?c.ok/n*100:0,pf=n?c.fail/n*100:0,bk=g.so?acBank(g.so):'';
    const extra=found.length?`<div class="ldcul">${found.slice().sort((a,b)=>(b.z.st==='wait')-(a.z.st==='wait')).map(row).join('')}</div>`:'';
    const tag=c.none===n?'<span class="d">آماده ارسال</span>':c.ok===n?'<span class="k">تسویه کامل ✓</span>':[c.ok?`<span class="k">${fmt(c.ok)} تسویه</span>`:'',c.pending?`<span class="w">${fmt(c.pending)} در انتظار</span>`:'',c.fail?`<span class="f">${fmt(c.fail)} ناموفق</span>`:'',c.none?`<span class="d">${fmt(c.none)} ارسال نشده</span>`:''].filter(Boolean).join(' · ');
    const pid=[...g.pids][0];
    h+=`<div class="ldg hubg${op?' open':''} ${c.ok===n?'gok':c.none===n?'gdr':'gpe'}" data-fk="g:${esc(g.name)}"><div class="ldh"><button class="ldm" data-act="hubTog" data-k="${esc(g.name)}" aria-expanded="${op}">${bk?bankBadge(bk,'lg'):`<span class="bkb lg" style="--bc:#64748b">${esc(userInit(g.name))}</span>`}<span class="tx"><b>${esc(g.name)}</b><small>${fmt(n)} ${docs?'پرداخت':'واریزی'} · ${tag}</small>${c.none<n?`<span class="pb2"><i class="ok" style="width:${pc2}%"></i><i class="no" style="width:${pf}%"></i></span>`:''}</span><span class="v"><b>${fmt(g.sum+(docs?.sum||0))}</b><small>تومان</small></span>${chevI()}</button>${pid!=null&&findPart(pid)?`<button class="hmore2" data-act="ldSrc" data-k="${esc(g.name)}" aria-label="خروجی ${esc(g.name)}" aria-haspopup="menu">⋯</button>`:''}</div>
    <div class="ldb"><div class="ldbi">${g.dr.length&&can('split')?`<div class="hsendr"><span>${fmt(c.none)} واریزی هنوز برای این منبع ارسال نشده</span><button class="hsend" data-act="hubSend" data-k="${esc(g.name)}">${ic('copy')} کپی و ارسال</button></div>`:''}${R.length?`<div class="blist">${rowsHTML(R.map(z=>z.r))}</div>`:''}${g.c.pending&&can('track')?`<button class="okall" data-act="hubOkAll" data-k="${esc(g.name)}">${ic('check')} همه ${fmt(g.c.pending)} واریز در انتظار، موفق</button>`:''}${extra}</div></div></div>`});
  const grpS=(CS,CF,K,T,bk)=>{if(!CF.length)return;const op=hubOpen.get(K)||!!lq,nW=CS.filter(o=>o.z.st==='wait').length,nO=CS.length-nW,sm=CS.reduce((a,o)=>a+(+o.z.amount||0),0),pcO=CS.length?nO/CS.length*100:0;
    const nM=CS.filter(o=>o.manual||o.z.manual).length;
    const tag=[nW?(nO?'<span class="k">'+fmt(nO)+' تأیید</span>':''):'<span class="k">همه تأیید ✓</span>',
      nW?'<span class="w">'+fmt(nW)+' در انتظار</span>':'',nM?fmt(nM)+' دستی':''].filter(Boolean).join(' · ');
    h+=`<div class="ldg hubg ${nW?'gpe':'gok'}${op?' open':''}" data-fk="g:${K}"><div class="ldh"><button class="ldm" data-act="hubTog" data-k="${K}" aria-expanded="${op}">${bk?(bkAvH(bk)||`<span class="bkb lg" style="--bc:#2563eb">${ic('bank')}</span>`):'<span class="bkb lg" style="--bc:#15803d">م</span>'}<span class="tx"><b>${T}</b><small>${fmt(CS.length)} پرداخت${bk?' با سند بانک':''} · ${tag}</small><span class="pb2"><i class="ok" style="width:${pcO}%"></i></span></span><span class="v"><b>${fmt(sm)}</b><small>تومان</small></span>${chevI()}</button></div><div class="ldb"><div class="ldbi"><div class="ldcul">${CF.slice().sort((a,b)=>(b.z.st==='wait')-(a.z.st==='wait')).map(row).join('')}</div></div></div></div>`};
  for(const [id,b] of banks)if(!b.group)
    grpS(b.rows,b.rows.filter(o=>matched.has(o)),'__bk'+id,esc(cuName(b.c)),b.c);
  grpS(peers,peers.filter(o=>matched.has(o)),'__cu','مشتری به مشتری',0);
  if(lq&&!hits)h+='<div class="spempty" style="padding:20px 8px"><b>در این لیست پیدا نشد</b></div>';
  if(d.closed&&can('close'))h+=`<div class="row"><button class="link" data-act="hubReopen">بازگشایی لیست برای تغییر وضعیت‌ها</button></div>`;
  return h}
function bindLday(){const q=$('ldq');if(!q)return;q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(q._t);ldQ=q.value;q.blur();const v=$('view'),y=v.scrollTop;render();v.scrollTop=y}};q.oninput=()=>{clearTimeout(q._t);q._t=setTimeout(()=>{ldQ=q.value;if(!ldSwapKeep(q))return;const x=q.parentNode.querySelector('.x');if(ldQ&&!x)q.insertAdjacentHTML('afterend','<button class="x" data-act="ldQClr" aria-label="پاک کردن">×</button>');else if(!ldQ&&x)x.remove()},220)}}
/* v68.6: هنگام تایپ فقط بقیه صفحه عوض می‌شود و کادر جستجو دست نمی‌خورد (ساختن دوباره کادر، کیبورد عددی آیفون را به حروف برمی‌گرداند) */
function ldSwapKeep(inp){const V=$('view'),box=inp&&inp.closest('#view>*');if(!V||!box){render();return false}const y=V.scrollTop,T=document.createElement('div');T.innerHTML=vLday();
  const nb=T.querySelector('#'+inp.id);const nbox=nb&&nb.closest('div.fsearch');if(!nbox||nbox.parentNode!==T){render();return false}
  const K=[...T.children],i=K.indexOf(nbox),O=[...V.children],j=O.indexOf(box);O.forEach((e,k)=>{if(k!==j)e.remove()});K.slice(0,i).forEach(e=>V.insertBefore(e,box));K.slice(i+1).forEach(e=>V.appendChild(e));V.scrollTop=y;return true}
const aLday=()=>'';/* v80.9: «کپی و ارسال» / «بایگانی لیست» در سرتیتر، بالا سمت چپ (hdGo در 15zn) */
const ST_ORD={ok:0,fail:1,pending:2,none:3};
/* انتخاب خروجی: واریزی‌های تیک‌خورده (پیش‌فرض: همه واریزی‌های تخصیص‌داده‌شده به منبع) */
const ldXDef=d=>new Set(d.G.filter(g=>g.name!=='تخصیص نیافته').flatMap(g=>g.rows.map(r=>r.id)));
function ldPick(){const d=ldData(ldKey),X=ldX||ldXDef(d);return{reg:d.eds.map(e=>dates(e).fa).join('، '),G:d.G.map(g=>({...g,rows:g.rows.filter(r=>X.has(r.id)).sort((a,b)=>(ST_ORD[a.st]??9)-(ST_ORD[b.st]??9))})).filter(g=>g.rows.length),FS:d.FS.filter(r=>X.has(r.id)),T:'لیست واریز '+payLab(ldKey)}}
/* ---------- صفحه لیست‌ها: هر تاریخ واریز یک لیست، جدیدترین بالا ---------- */
function vSplit1(){return vArch()}
const aSplit1=()=>'';
function bindSplit1(){const q=$('arq');if(!q)return;q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(q._t);arcQ=q.value;arcD='';q.blur();render()}};q.oninput=()=>{const x=q.parentNode.querySelector('.x');if(x)x.classList.toggle('hide',!q.value);/* v99.1: ساخت سبک هنگام تایپ (liteType در 01) */liteType(q,()=>{const lite=LITE.on,was=arcQ;if(lite){arcQ=q.value;arcN=120;if(arcQ===was)return;if(arcD){arcD='';const c=q.parentNode.querySelector('.fcal');if(c)c.classList.remove('on')}}const r=$('arcRes');if(!r)return;const v=$('view'),y=lite?null:v.scrollTop;r.innerHTML=arcBody();if(typeof phPaint==='function')phPaint(r);if(y!=null)v.scrollTop=y},200)}}
/* ---------- پنجره تخصیص ---------- */
function allocNew(){aSt=null;bkAllocSync();const D=DSRC(),s0=D.slice().sort((a,b)=>(acFree(b)??-1e18)-(acFree(a)??-1e18))[0]||{};/* v86.3: پیش‌فرض = منبعی که بیشترین موجودی آزاد را دارد */aSt={srcId:s0.id,method:'amount',amtAuto:1,amount:aFill(s0),min:0,max:0,cap:0,bank:s0.bank||'',sameFirst:true,count:0,sel:new Set(),part:{},pe:null,q:''};allocSheet();recalc()}
const aPool=()=>remainList().filter(r=>r.level<2);
/* v86.5 (خواسته صاحب اپ: «در روش مبلغ کل مانده را در نظر بگیرد و هم‌بانک‌ها اولویت؛ اگر هم‌بانک نبود از بقیه به اندازه تعداد اعلام‌شده»):
   مبلغ پیش‌فرض = کل موجودی آزاد منبع (حداکثر کل مانده لیست)؛ با عوض شدن منبع هم (تا وقتی کاربر خودش مبلغ نزده، amtAuto) */
function aFill(s){const P=aPool(),tot=sum(P),f=s&&s.id!=null?acFree(s,aSt&&aSt.editPid):null;return Math.max(0,f==null?tot:Math.min(tot,f))}
/* v98.0 (خواسته صاحب اپ: «بخشی از واریزی زلیکانی را به ملی، بخشی به ملت و بخشی به مهر بدهم؛ الان کل واریزی به یک بانک می‌رود»):
   در تخصیص می‌شود فقط بخشی از یک واریزی را به این منبع داد. aSt.part[id] = مبلغی که از آن واریزی به این منبع می‌رود (کمتر از مبلغ خودش).
   هنگام ثبت (aPartSplit) همان واریزی با همان مبلغ در این منبع می‌ماند و بقیه‌اش یک «بخش» تازه (splitOf، مثل «پرداخت از چند منبع») می‌شود که
   تخصیص‌نخورده در همین لیست می‌ماند تا به بانک بعدی داده شود. جمع خانواده عوض نمی‌شود؛ سند خرید مشتری (wd.amt) هم دست نمی‌خورد. */
const aPartOf=x=>{const v=aSt&&aSt.part?+aSt.part[x.id]||0:0;return v>0&&v<x.amount?v:0};
const aAmt=x=>aPartOf(x)||x.amount;
const aSum=L=>L.reduce((a,x)=>a+aAmt(x),0);
function aPartSplit(x,a){const e=entries.find(z=>z.id===x.id);if(!e||e.sentBid)return false;const rest=x.amount-a;if(!(a>0)||!(rest>0))return false;
  const rid=famRoot(x),root=entries.find(z=>z.id===rid)||e,now=new Date().toISOString();
  e.amount=(+e.amount||0)-rest;e.updatedAt=now;e.updatedBy=who();
  entries.push({id:nid++,splitOf:root.id,name:root.name,title:root.title||'',code:root.code||'',iban:root.iban||'',card:root.card||'',bank:root.bank||'',holder:root.holder||'',phone:root.phone||'',nid:root.nid||'',entryDate:root.entryDate,payDate:e.payDate||root.payDate||root.entryDate,amount:rest,settles:[],note:'',...(e.rem?{rem:1}:{}),createdBy:who(),updatedBy:who(),updatedAt:now});return true}
/* پیشنهاد رسیدن دقیق به هدف: کم بود → بخشی از یک واریزی انتخاب‌نشده؛ زیاد بود → بزرگ‌ترین انتخاب‌شده کوچک می‌شود */
function aGapOffer(P,sel,tgt){if(!(tgt>0)||aSt.method!=='amount')return null;const s=aSum(sel);
  if(s<tgt){const gap=tgt-s,sb=canon((sources.find(x=>x.id==aSt.srcId)||{}).bank||''),C=P.filter(x=>!aSt.sel.has(x.id)&&x.amount>gap).sort((a,b)=>((sb&&bankKey(b)===sb)-(sb&&bankKey(a)===sb))||b.amount-a.amount)[0];return C?{id:C.id,v:gap,x:C,add:1}:null}
  if(s>tgt){const over=s-tgt,C=sel.filter(x=>aAmt(x)>over).sort((a,b)=>aAmt(b)-aAmt(a))[0];return C?{id:C.id,v:aAmt(C)-over,x:C}:null}return null}
/* هم‌بانک‌ها اول، بعد بقیه؛ با تعداد N: اول تا N هم‌بانک، باقی تعداد و مبلغ از بقیه */
function amtPick(P,s,amt,N){const bk=canon((s&&s.bank)||''),SB=bk&&aSt.sameFirst?P.filter(x=>bankKey(x)===bk):[],sbI=new Set(SB.map(x=>x.id)),OT=P.filter(x=>!sbI.has(x.id));
  if(N>0){const a=SB.length?bestN(SB,amt,Math.min(N,SB.length)):[],r=N-a.length,rest=amt-sum(a);return a.concat(r>0&&rest>0?bestN(OT,rest,r):[])}
  const a=SB.length?best(SB,amt,0):[],rest=amt-sum(a);return a.concat(rest>0?best(OT,rest,0):[])}
function recalc(){const P=aPool(),s=sources.find(x=>x.id==aSt.srcId)||{},m=aSt.method;let pick=[];if(m!=='manual'){aSt.part={};aSt.pe=null}
  const N=aSt.count||0;if(N>0&&m!=='manual'){
    if(m==='amount')pick=aSt.amount>0?amtPick(P,s,aSt.amount,N):[];
    else if(m==='range'){const L=P.filter(x=>(!aSt.min||x.amount>=aSt.min)&&(!aSt.max||x.amount<=aSt.max));pick=(aSt.min||aSt.max)?bestN(L,aSt.cap,N):[]}
    else if(m==='bank'){const bk=canon(aSt.bank),L=bk?P.filter(x=>bankKey(x)===bk):[];pick=bestN(L,aSt.cap,N)}
    aSt.sel=new Set(pick.map(x=>x.id));renderPrev();return}
  if(m==='manual'){renderPrev();return}
  if(m==='amount'){if(aSt.amount>0)pick=amtPick(P,s,aSt.amount,0)}
  else if(m==='range'){const L=P.filter(x=>(!aSt.min||x.amount>=aSt.min)&&(!aSt.max||x.amount<=aSt.max));pick=(aSt.min||aSt.max)?(aSt.cap?best(L,aSt.cap,0):L):[]}
  else if(m==='bank'){const bk=canon(aSt.bank),L=bk?P.filter(x=>bankKey(x)===bk):[];pick=aSt.cap?best(L,aSt.cap,0):L}
  aSt.sel=new Set(pick.map(x=>x.id));renderPrev()}
const numIn=(id,v,ph)=>`<input id="${id}" class="ltr num" inputmode="numeric" placeholder="${ph}" value="${v?Number(v).toLocaleString('en-US'):''}">`;
const shortAmt=n=>{n=+n||0;const f=(v,u)=>toFa(String(+v.toFixed(v<10?2:1))).replace('.','٫')+' '+u;return (n>=1e9?f(n/1e9,'میلیارد'):n>=1e6?f(n/1e6,'میلیون'):n>=1e3?f(n/1e3,'هزار'):toFa(String(n)))+' تومان'};
const MNAME={amount:'مبلغ',range:'بازه',bank:'هم‌بانک',manual:'دستی'};
const MDESC={amount:'مبلغ را بزنید؛ اول هم‌بانک‌ها، بعد نزدیک‌ترین ترکیب از بقیه خودکار انتخاب می‌شود.',range:'واریزی‌هایی که مبلغشان در این بازه است انتخاب می‌شوند.',bank:'واریزی‌هایی که مقصدشان همین بانک است انتخاب می‌شوند (انتقال داخلی).',manual:'واریزی‌هایی را که باید از این منبع پرداخت شوند، پایین تیک بزنید.'};
const MIC={amount:'<svg class="i" viewBox="0 0 24 24"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>',range:'<svg class="i" viewBox="0 0 24 24"><path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg>',bank:'<svg class="i" viewBox="0 0 24 24"><path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>',manual:'<svg class="i" viewBox="0 0 24 24"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>'};
function paramHTML(){const m=aSt.method;
  if(m==='amount'){const s=sources.find(x=>x.id==aSt.srcId)||{},f=acFree(s,aSt.editPid);return `<div class="amw"><small>مبلغی که «${esc(s.name||'منبع')}» بپردازد</small><div class="bigin am2"><input id="pa" class="ltr num" inputmode="numeric" placeholder="0" value="${aSt.amount?Number(aSt.amount).toLocaleString('en-US'):''}"><span>تومان</span></div><div class="pwords" id="pwords">${aSt.amount?shortAmt(aSt.amount):''}</div>
    <div class="qchips">${f>0?'<button data-act="aQuick" data-v="bal" class="on1">کل موجودی منبع</button>':''}<button data-act="aQuick" data-v="all">کل مانده لیست</button><button data-act="aQuick" data-v="half">نصف مانده</button><button data-act="aQuick" data-v="500000000">۵۰۰ میلیون</button><button data-act="aQuick" data-v="1000000000">۱ میلیارد</button></div></div>
    ${cntHTML()}${s.bank?`<label class="sw sbf"><input type="checkbox" id="psf"${aSt.sameFirst?' checked':''}><span class="tr"></span><span class="sbt"><b>اول واریزی‌های هم‌بانک</b><small>مقصد ${esc(s.bank)} · انتقال داخلی، بی‌کارمزد</small></span>${bkLogo(s.bank)?`<span class="sbl">${bankBadge(s.bank,'lg')}</span>`:''}</label>`:''}`}
  if(m==='range')return `<div class="f2"><div class="f"><label>حداقل مبلغ</label>${numIn('pmin',aSt.min,'بدون حد')}</div><div class="f"><label>حداکثر مبلغ</label>${numIn('pmax',aSt.max,'بدون حد')}</div></div><div class="f" style="margin:0"><label>سقف مجموع <i class="opt">اختیاری</i></label>${numIn('pcap',aSt.cap,'بدون سقف')}</div>${cntHTML()}`;
  if(m==='bank')return `<div class="f"><label>بانک مقصد واریزی‌ها</label><select id="pbk"><option value="">انتخاب بانک</option>${BANKOPTS.map(b=>`<option${canon(b)===canon(aSt.bank)?' selected':''}>${b}</option>`).join('')}</select></div><div class="f" style="margin:0"><label>سقف مجموع <i class="opt">اختیاری</i></label>${numIn('pcap',aSt.cap,'بدون سقف')}</div>${cntHTML()}`;
  return ''}
/* v86.3 (خواسته صاحب اپ: «طراحی درست و شیک تخصیص؛ موجودی بانک‌ها یکپارچه»): هر منبع = کارت کوچک به رنگ بانکش با موجودی آزاد
   (از حساب بانک وصل‌شده، srcBk/acFree)؛ منبع انتخاب‌شده = کارت بانکی بزرگ: قابل تخصیص · این تخصیص · بعد از تخصیص */
const aSrcClr=s=>{const c=srcBk(s);if(c)return bkClr(c);const b=acBank(s),k=b&&Object.keys(BKC).find(n=>canon(n)===canon(b));return k?BKC[k]:'#64748b'};
const aSrcLogo=s=>{const c=srcBk(s);if(c&&bkAvH(c))return bkAvH(c);return acBank(s)&&bkLogo(acBank(s))?`<span class="c6a cul bxlogo bkav">${bankBadge(acBank(s),'lg')}</span>`:`<span class="asi">${esc(userInit(s.name))}</span>`};
function aSrcCard(s){const on=aSt.srcId==s.id,f=acFree(s,aSt.editPid);
  return `<button type="button" class="asc${on?' on':''}" data-act="aSrc" data-id="${s.id}" style="--bk:${aSrcClr(s)}"><span class="asl">${aSrcLogo(s)}</span>${on?`<span class="asck">${ic('check')}</span>`:''}<b>${esc(s.name)}</b><em class="${f!=null&&f<=0?'neg':''}">${f==null?'به بانک وصل نیست':shortAmt(Math.max(0,f)).replace(/\s*تومان$/,'')}</em></button>`}
function aSrcBig(so,f,s){const c=srcBk(so),mv=v=>`${v<0?'−':''}${fmt(Math.abs(v))}`;
  /* v86.9 (خواسته صاحب اپ: «کادر بانک خیلی بزرگ است»): کارت فشرده — سرتیتر یک خط، یک ردیف سه‌تایی */
  return `<div class="bkc abk abk2${f!=null&&s>f?' over':''}" style="--bk:${aSrcClr(so)}">${c?bkWmH(c):''}
  <span class="bkch"><span class="bkcl">${aSrcLogo(so)}</span><span class="bkcn"><b>${esc(so.name)}</b><small>${c?(()=>{const r=acRes(so,aSt.editPid);return 'موجودی بانک «'+esc(cuName(c))+'» '+fmt(bkCuBal(c))+(r?' · رزرو تخصیص‌های ارسال‌نشده '+fmt(r):'')})():'به حساب بانکی وصل نیست'}</small></span>${c?(f>0&&aSt.method==='amount'?`<button type="button" class="abkq" data-act="aQuick" data-v="bal">تا سقف</button>`:''):`<button type="button" class="abkq" data-act="aSrcLink" data-id="${so.id}">${ic('bank')} وصل به بانک</button>`}</span>
  ${f==null?'':`<span class="abkr3"><span><small>قابل تخصیص</small><b>${mv(f)}</b></span><span><small>این تخصیص</small><b>${s?'−'+fmt(s):'۰'}</b></span><span class="${f-s<0?'neg':''}"><small>بعد از تخصیص</small><b data-v="${Math.abs(f-s)}">${mv(f-s)}</b></span></span>`}</div>`}
function allocSheet(){const S=DSRC(),P=aPool();
  sheet(`<div class="ash"><div class="sh-h"><div><b>${aSt.editPid?'ویرایش تخصیص':'تخصیص جدید'}</b><small class="shsub">${esc(payLab(ldKey)||pdHead(ldKey))} · مانده ${fmt(sum(P))} · ${fmt(P.length)} واریزی</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="astep"><span class="n">۱</span><b>منبع پرداخت</b><button class="link" data-act="srcMgr">ویرایش منابع</button></div>
  <div class="srcs asrcs">${S.filter(x=>srcBk(x)).map(s=>aSrcCard(s)).join('')}${S.some(x=>!srcBk(x))?`<span class="asdv"><i>بدون بانک</i></span>`:''}${S.filter(x=>!srcBk(x)).map(s=>aSrcCard(s)).join('')}<button class="srcc add asc0" data-act="aNewSrc"><span class="av">${ic('plus')}</span><b>منبع جدید</b><small>افزودن</small></button></div>
  <div id="abal"></div>
  <div class="astep"><span class="n">۲</span><b>روش انتخاب</b></div>
  <div class="mseg">${Object.keys(MNAME).filter(k=>k!=='bank'||aSt.method==='bank')/* v86.6 (خواسته صاحب اپ): «هم‌بانک» جدا لازم نیست — کلید «اول واریزی‌های هم‌بانک» در روش مبلغ */.map(k=>`<button class="${aSt.method===k?'on':''}" data-act="aMeth" data-m="${k}">${MIC[k]}<span>${MNAME[k]}</span></button>`).join('')}</div>
  <div class="pcard"><div class="mdesc">${MDESC[aSt.method]}</div><div id="aparam">${paramHTML()}</div><div id="ameter"></div></div>
  <div class="astep"><span class="n">۳</span><b>واریزی‌ها</b><span id="asum" class="muted"></span></div>
  <div class="sbox asq">${ic('search')}<input id="aq" type="search" placeholder="جست‌وجو در مانده لیست…" value="${esc(aSt.q)}" autocomplete="off"></div>
  <div id="aprev"></div>
  <div class="asave"><div class="atot"><small>جمع انتخاب</small><b id="atot">۰</b><small id="arem"></small></div><button class="btn gold xgo" data-act="aSave" id="asv">${aSt.editPid?'ذخیره تغییرات':'ثبت تخصیص'}</button></div></div>`);
  {const on=document.querySelector('#sheet .asc.on');if(on)requestAnimationFrame(()=>{try{on.scrollIntoView({inline:'center',block:'nearest'})}catch(_){}})}
  const sh=$('sheet');sh.oninput=e=>{const t=e.target;if(t.classList.contains('num')){const n=num(t.value);t.value=n?n.toLocaleString('en-US'):''}
    if(t.id==='aq'){aSt.q=t.value;renderPrev(true);return}
    if(t.id==='apxA'){aSt.pv=num(t.value);aPxPaint();return}
    if(t.id==='pa'){const w=$('pwords');if(w)w.textContent=num(t.value)?shortAmt(num(t.value)):''}
    if(t.id==='pcnt'){const v=num(t.value);setCnt(v);t.value=v?toFa(v):'';clearTimeout(sh._t);sh._t=setTimeout(()=>{paramRefresh();recalc()},250);return}
    const map={pa:'amount',pmin:'min',pmax:'max',pcap:'cap'};if(t.id==='pa')aSt.amtAuto=0;if(map[t.id]){aSt[map[t.id]]=num(t.value);clearTimeout(sh._t);sh._t=setTimeout(recalc,200)}};
  sh.onchange=e=>{const t=e.target;if(t.id==='pbk'){aSt.bank=t.value;recalc()}if(t.id==='psf'){aSt.sameFirst=t.checked;recalc()}if(t.dataset.sel){const id=+t.dataset.sel;if(t.checked)aSt.sel.add(id);else{aSt.sel.delete(id);delete aSt.part[id];if(aSt.pe===id)aSt.pe=null}renderPrev()}}}
function aQuick(v){aSt.amtAuto=v==='bal'?1:0;const P=aPool(),tot=sum(P),so=sources.find(x=>x.id==aSt.srcId),fr=so?acFree(so,aSt.editPid)||0:0;aSt.amount=v==='bal'?Math.min(tot,Math.max(0,fr)):v==='all'?tot:v==='half'?Math.round(tot/2):+v;const i=$('pa');if(i)i.value=aSt.amount.toLocaleString('en-US');const w=$('pwords');if(w)w.textContent=shortAmt(aSt.amount);recalc()}
/* ویرایشگر «بخشی از این واریزی» زیر همان ردیف */
function aPxHTML(x){const so=sources.find(z=>z.id==aSt.srcId)||{},P=aPool(),sel=P.filter(z=>aSt.sel.has(z.id)),tgt=aSt.method==='amount'?aSt.amount:0,oth=aSum(sel.filter(z=>z.id!==x.id)),gap=tgt>oth?tgt-oth:0,fr=so.id!=null?acFree(so,aSt.editPid):null,room=fr!=null?fr-oth:0,v=aSt.pv||0,
  ch=(val,t)=>val>0&&val<x.amount?`<button type="button" data-act="aPxQ" data-v="${val}">${t}</button>`:'';
  return `<div class="apx" id="apx"><div class="apxh"><span><b>چه مبلغی از این واریزی؟</b><small>از «${esc(so.name||'منبع')}» · کل ${fmt(x.amount)}</small></span><button type="button" class="itx" data-act="aPxX" aria-label="بستن">×</button></div>
  <div class="bigin am2 apxi"><input id="apxA" class="ltr num" inputmode="numeric" placeholder="${Number(x.amount).toLocaleString('en-US')}" value="${v?Number(v).toLocaleString('en-US'):''}" autocomplete="off" enterkeyhint="done"><span>تومان</span></div>
  <div class="qchips">${ch(gap,'تا هدف · '+shortAmt(gap).replace(/\s*تومان$/,''))}${gap!==room?ch(room,'تا سقف منبع · '+shortAmt(room).replace(/\s*تومان$/,'')):''}${ch(1e9,'۱ میلیارد')}${ch(5e8,'۵۰۰ میلیون')}${ch(Math.round(x.amount/2),'نصف')}<button type="button" data-act="aPxQ" data-v="${x.amount}">کل واریزی</button></div>
  <div class="apxr" id="apxR"></div><button type="button" class="apxok" data-act="aPxOk">${ic('check')} تأیید مبلغ</button></div>`}
function aPxPaint(){const el=$('apxR'),x=aPool().find(z=>z.id===aSt.pe);if(!el||!x)return;const v=aSt.pv||0,r=x.amount-v;
  el.className='apxr'+(v>x.amount?' bad':v>0&&r>0?' ok':'');
  el.innerHTML=!(v>0)?'مبلغ را بزنید؛ بقیه در لیست می‌ماند تا از بانک دیگری پرداخت شود':v>x.amount?'از مبلغ این واریزی بیشتر است':r>0?`بقیه <b>${fmt(r)}</b> تومان در لیست می‌ماند برای بانک بعدی`:'کل واریزی از همین منبع پرداخت می‌شود'}
function renderPrev(fx){const P=aPool(),q=aSt.q.trim(),sel=P.filter(x=>aSt.sel.has(x.id)),un=P.filter(x=>!aSt.sel.has(x.id)).filter(x=>!q||match(x,q)),sb=canon((sources.find(x=>x.id==aSt.srcId)||{}).bank||'');
  if(aSt.pe!=null&&!aSt.sel.has(aSt.pe))aSt.pe=null;
  const row=x=>{const on=aSt.sel.has(x.id),pt=on?aPartOf(x):0;return `<label class="arow${on?' on':''}${pt?' pt':''}"><input type="checkbox" data-sel="${x.id}"${on?' checked':''}><span class="tx"><span class="nmh"><b>${esc(x.name)}</b>${holdLine(x)}</span><small>${sb&&bankKey(x)===sb?'<span class="sbk">هم‌بانک</span>':''}${esc(x.bankShow||'—')}${x.code?'، فاکتور '+esc(toEn(x.code)):''}</small></span>${on?`<button type="button" class="am ampx" data-act="aPx" data-id="${x.id}" aria-label="پرداخت بخشی از این واریزی"><b>${fmt(aAmt(x))}</b><small>${pt?'از '+fmt(x.amount):ic('edit')+' بخشی از مبلغ'}</small></button>`:`<span class="am">${fmt(x.amount)}</span>`}</label>${aSt.pe===x.id?aPxHTML(x):''}`};
  let h=sel.length?`<div class="albl2"><span>${fmt(sel.length)} انتخاب‌شده</span><button class="link" data-act="aNone">برداشتن همه</button></div><div class="agrp on">${sel.map(row).join('')}</div>`:`<div class="aempty">${aSt.method==='manual'?'از لیست پایین، واریزی‌ها را تیک بزنید.':'با پر کردن بخش ۲، واریزی‌ها خودشان انتخاب می‌شوند.'}</div>`;
  if(un.length)h+=`<div class="albl2" style="margin-top:12px"><span>بقیه مانده <small class="muted">(${fmt(un.length)} واریزی، ${fmt(sum(un))})</small></span><button class="link" data-act="aAll">${q?'انتخاب همه نتایج':'انتخاب همه'}</button></div><div class="agrp">${un.map(row).join('')}</div>`;
  h+=`<div class="apxtip">${ic('split')}<span>برای پرداخت یک واریزی از چند بانک: تیکش بزنید، روی مبلغش بزنید و سهم این بانک را بنویسید؛ بقیه برای بانک بعدی در لیست می‌ماند.</span></div>`;
  const el=$('aprev');if(el){if(fx)srchSwap(el,h);else el.innerHTML=h;aPxPaint()}const s=aSum(sel),a=$('asum');if(a)a.textContent=sel.length?fmt(sel.length)+' واریزی، '+fmt(s):'';
  const tgt=aSt.method==='amount'?aSt.amount:0,base=tgt||sum(P),pc=base?Math.min(100,s/base*100):0,m=$('ameter'),G=aGapOffer(P,sel,tgt);
  if(m)m.innerHTML=(sel.length||tgt)?`<div class="meter"><div class="mt"><span>${tgt?'از هدف '+fmt(tgt):'از کل مانده '+fmt(sum(P))}</span><b>${toFa(String(Math.round(pc)))}٪</b></div><div class="bar"><i style="width:${pc}%"></i></div>${tgt?`<div class="mn">${s===tgt?'<span class="okc">✓ دقیقاً برابر هدف</span>':s<tgt?'کمتر از هدف: <b>'+fmt(tgt-s)+'</b>':'بیشتر از هدف: <b>'+fmt(s-tgt)+'</b>'}</div>`:''}${G?`<button type="button" class="agap" data-act="aGap" data-id="${G.id}" data-v="${G.v}">${ic('split')}<span><b>${G.add?'تکمیل هدف با بخشی از یک واریزی':'فقط به اندازه هدف برداشته شود'}</b><small>${fmt(G.v)} از «${esc(G.x.name)}» (${fmt(G.x.amount)}) · بقیه‌اش برای بانک دیگر می‌ماند</small></span></button>`:''}${aSt.count&&aSt.method!=='manual'?`<div class="mn">تعداد: <b>${fmt(sel.length)}</b> از ${fmt(aSt.count)} ${sel.length===aSt.count?'<span class="okc">✓</span>':sel.length<aSt.count?'— ترکیبی با این تعداد زیر هدف پیدا نشد':''}</div>`:''}</div>`:'';
  const tt=$('atot');if(tt)tt.textContent=fmt(s);{const ab=$('abal'),so=sources.find(x=>x.id==aSt.srcId),f=so?acFree(so,aSt.editPid):null;if(ab)ab.innerHTML=so?aSrcBig(so,f,s):''}
  const b=$('asv');if(b){b.disabled=!sel.length;b.textContent=sel.length?(aSt.editPid?'ذخیره — ':'ثبت ')+fmt(sel.length)+' واریزی':'ثبت تخصیص'}const rm=$('arem');if(rm){const r=sum(P)-s;rm.innerHTML=r?'مانده بعد: '+fmt(r):'<span style="color:var(--ok)">بدون مانده ✓</span>'}}
function allocSave(){if(wdBlock([...aSt.sel]))return;const s=sources.find(x=>x.id==aSt.srcId);if(!s){toast('منبع را انتخاب کنید',true);return}const SEL=aPool().filter(x=>aSt.sel.has(x.id)),ids=SEL.map(x=>x.id);if(!ids.length)return;
  /* v98.0: واریزی‌هایی که فقط بخشی‌شان به این منبع می‌رود همین‌جا دو بخش می‌شوند (بقیه تخصیص‌نخورده می‌ماند) */
  const PT=SEL.map(x=>[x,aPartOf(x)]).filter(z=>z[1]>0),nsp=PT.filter(z=>aPartSplit(z[0],z[1])).length,spTx=nsp?' | '+PT.map(z=>z[0].name+' '+fmt(z[1])+' از '+fmt(z[0].amount)).join('، '):'';if(nsp){saveE();alloc=null;if(typeof memoClear==='function')memoClear()}
  if(aSt.editPid){const p=parts().find(z=>z.id===aSt.editPid);if(p){Object.assign(p,{src:{id:s.id,name:s.name,bank:s.bank||''},method:aSt.method,param:{amount:aSt.amount,min:aSt.min,max:aSt.max,cap:aSt.cap,bank:aSt.bank,count:aSt.count||0},ids,at:new Date().toISOString()});saveD();logA('alloc','ویرایش تخصیص '+s.name,methLabel(p)+' | '+fmt(ids.length)+' واریزی | '+fmt(sum(partRows(p)))+' تومان'+spTx);aSt=null;closeSheet();render();toast('تخصیص «'+s.name+'» ویرایش شد');return}}
  const p={id:nid++,src:{id:s.id,name:s.name,bank:s.bank||''},method:aSt.method,param:{amount:aSt.amount,min:aSt.min,max:aSt.max,cap:aSt.cap,bank:aSt.bank,count:aSt.count||0},ids,sent:false,pay:ldKey,at:new Date().toISOString()};
  addPart(p);saveD();const rows=partRows(p);logA('alloc','تخصیص به '+s.name,methLabel(p)+' | '+fmt(rows.length)+' واریزی | '+fmt(sum(rows))+' تومان | '+pdHead(ldKey)+spTx);
  aSt=null;closeSheet();render();const r=remainList().filter(x=>x.level<2);toast('تخصیص به '+s.name+' ثبت شد — مانده: '+(r.length?fmt(sum(r))+' تومان':'هیچ ✓'))}
/* ---------- دیدن یک تخصیص ---------- */
const curPart=()=>parts().find(p=>p.id===partId);
const partPay=(p,M)=>{if(p.pay)return p.pay;M=M||new Map(validated().map(r=>[r.id,r]));const S=new Set((p.ids||[]).map(id=>M.get(id)).filter(Boolean).map(PD));return S.size===1?[...S][0]:''};
const partSibs=p=>{const M=new Map(validated().map(r=>[r.id,r])),pp=partPay(p,M);return parts().filter(z=>String(z.src.id!=null?z.src.id:z.src.name)===String(p.src.id!=null?p.src.id:p.src.name)&&partPay(z,M)===pp)};
let partAll=true,partOrd={k:'',ids:[]};
const partSel=()=>{const p=curPart();if(!p)return[];const SB=partSibs(p);return partAll&&SB.length>1?SB:[p]};
const partSelAlloc=()=>{const P=partSel(),p=curPart();return P.length>1?{res:[{src:{...p.src,limit:0},items:P.flatMap(partRows)}],left:[],excl:[],D:dates(ldKey)}:partsAlloc(P)};
const partsAlloc=P=>({res:P.map(p=>({src:{...p.src,limit:0},items:partRows(p)})),left:[],excl:[],D:dates(ldKey)});
/* ---------- ارسال تخصیص‌ها به پیگیری ---------- */
function commitParts(ids,quiet){const P=parts().filter(p=>ids.includes(p.id)&&!p.sent);if(!P.length||wdBlock(P.flatMap(p=>p.ids)))return null;
  /* ارسال: پیگیری هم مثل تخصیص به تاریخ واریز بسته است؛ هر واریزی تاریخ واریز خودش را با خود می‌برد */
  let b=batches.find(x=>x.date===ldKey&&!x.closed);if(!b){b={id:nid++,date:ldKey,pay:ldKey,createdAt:new Date().toISOString(),by:who(),items:[]};batches.unshift(b)}
  // v133.8 خواسته صاحب اپ، ارسال‌کنندهٔ خود ردیف در لیست بانکی.
  let n=0,s=0;P.forEach(p=>{partRows(p).forEach(r=>{if(b.items.some(x=>x.id===r.id))return;b.items.push({sAt:new Date().toISOString(),sBy:who(),pay:PD(r),id:r.id,name:r.name,title:r.title||'',code:r.code||'',amount:r.amount,total:r.total,settled:r.settled,settles:r.settles,iban:r.iban,bank:r.bankShow||'',src:p.src.name,pid:p.id,st:'pending'});n++;s+=r.amount;const e=entries.find(z=>z.id===r.id);if(e)e.sentBid=b.id});p.sent=true;p.bid=b.id});
  saveE();saveB();saveD();logA('batch','ارسال به پیگیری',P.map(p=>p.src.name).join('، ')+' | '+fmt(n)+' واریزی | '+fmt(s)+' تومان | '+pdHead(ldKey));
  if(!quiet)toast(fmt(n)+' واریزی به پیگیری رفت','','برگرداندن',()=>uncommitParts(P.map(p=>p.id)));dockPaint();if(['split1','part','lday'].includes(cur)){const v=$('view'),y=v.scrollTop;render();v.scrollTop=y}return b}
function uncommitParts(ids){let n=0;parts().filter(p=>ids.includes(p.id)&&p.sent).forEach(p=>{const b=batches.find(x=>x.id===p.bid);if(b){const keep=[];b.items.forEach(x=>{if(x.pid===p.id&&x.st==='pending'&&!x.tn&&!x.img){const e=entries.find(z=>z.id===x.id);if(e)delete e.sentBid;n++}else keep.push(x)});b.items=keep;if(!b.items.length)batches=batches.filter(z=>z!==b)}if(!b||!b.items.some(x=>x.pid===p.id)){p.sent=false;delete p.bid}});
  saveE();saveB();saveD();toast(n?fmt(n)+' واریزی به تخصیص برگشت':'موارد تیک‌خورده برنمی‌گردند',!n);render()}
function srcSettings(id){const s=id==='new'?{}:sources.find(x=>x.id==id);if(!s)return;
  acTmp={bank:id==='new'?'':acBank(s),ret:sv=>{if(aSt){if(sv){aSt.srcId=sv.id;if(aSt.method==='bank')aSt.bank=sv.bank||aSt.bank}allocSheet();recalc()}else if(srcRet==='mgr')srcMgr();else render()}};
  sheet(acFormHTML(s));acBindForm();if(id==='new')setTimeout(()=>{const n=$('acN');if(n)n.focus()},300)}

/* ============ تسویه بدهی: دفترچه حساب‌های طلبکار ============ */
let custs=ls.get('m_custs',[]);let creds=ls.get('m_creds',[]),credId=null,dTab='open',dQ='',dTmp=null;
const saveC=()=>ls.ledger('m_creds',creds);
const cPaid=c=>(c.pays||[]).filter(p=>p.st!=='wait').reduce((s,p)=>s+(+p.amount||0),0);
const cWait=c=>(c.pays||[]).filter(p=>p.st==='wait').reduce((s,p)=>s+(+p.amount||0),0);
const cRem=c=>Math.max(0,(+c.debt||0)-cPaid(c));
const cDone=c=>cRem(c)<=0;
const curC=()=>creds.find(c=>c.id===credId);
const ttlName=x=>(x.name||'');
/* اتصال به واریزی لیست روزانه: واریزهای انجام‌شده از مانده همان واریزی کم می‌شود */
function syncLink(c){if(!c.linkId)return;const e=entries.find(z=>z.id===c.linkId);if(!e||e.sentBid)return;
  const keep=(e.settles||[]).filter(s=>s.cred!==c.id);
  const add=(c.pays||[]).filter(p=>p.st!=='wait').map(p=>({id:p.id,title:p.title||'',name:p.name,phone:p.phone||'',inv:p.inv,amount:+p.amount,cred:c.id}));
  e.settles=keep.concat(add);e.updatedAt=new Date().toISOString();saveE();alloc=null}
