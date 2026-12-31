/* ---------- صفحه جزئیات واریزی (مثل صفحه تراکنش بلو) ---------- */
let entId=null,entEdit=false,eD=null;
// v137.9 خواسته صاحب اپ، پشتیبانی از واریزی کاملاً دستی بدون افزودن آن به مبلغ بانک.
const entRow=()=>entId==null?null:validated().find(y=>String(y.id)===String(entId))||trClosed(entId);
function vEnt(){const x=entRow();if(!x){setTimeout(()=>{if(cur==='ent')go('home',true)},0);return ''}if(entEdit)return vEntEdit(x);
  /* v77.9 (باگ گزارش‌شده): واریزی چندبانکی — مانده و وضعیت از همه بخش‌ها (نه فقط بخش اصلی) */
  const FM=(()=>{const F=famRoot(x)===x.id?famOf(x):[];if(F.length<2)return null;const bank=F.reduce((a,z)=>a+(+z.amount||0),0),okB=F.filter(z=>{const q=entSt(z);return q&&q[1]==='ok'}).reduce((a,z)=>a+(+z.amount||0),0);/* v112.3 (صاحب اپ: «مبلغی که تخصیص داده شده باید از مانده‌ها کم شود»): بخش‌هایی که بانک گرفته‌اند یا ارسال شده‌اند و هنوز تأیید نشده‌اند «در راه بانک» (way) هستند؛ مانده = فقط بخش‌های بی‌بانک (free، ناموفق هم) */
    const A=allocMap(),free=F.filter(z=>{if(entSt(z)&&entSt(z)[1]==='ok')return false;const s=famSrc(z,A);return !s||s.st==='fail'}).reduce((a,z)=>a+(+z.amount||0),0);
    return {F,bank,okB,rem:bank-okB,free,way:Math.max(0,bank-okB-free),set:+x.settled||0,tot:bank+(+x.settled||0)}})();
  // v137.6 خواسته صاحب اپ، در تسویهٔ ترکیبی مبلغ اصلی خرید و سهم هر دو پرداخت دیده شود.
  const review=wdReviewOf(x),manual=wdCoverageOf(x)?.covered||0,summary=depPaySummary(x),purchase=entPurchase(x);
  // v140.2 خواسته صاحب اپ، سهم حواله‌ها فقط یک بار در کل خرید، بدون تغییرِ مانده بانکی یا مبلغ ذخیره‌شده.
  const gross=x.settled&&summary.DP&&famRoot(x)===x.id?summary.T2:x.total+manual;
  const st=rowSt(FM?{...x,_fam:FM.F}:x),t=entSt(FM?{...x,_fam:FM.F}:x),si=x.sentBid?srcInfo(x.id):null,D=dates(x.entryDate),al0=allocMap().get(x.id);
  const kv=(l,shown,cp,act)=>`<div class="kv${cp?' kc':''}${act?' ka':''}${/ibv/.test(shown)?' col':''}"${cp?` data-cp="${esc(String(cp))}"`:''}${act?` data-act="${act}" data-id="${x.id}"`:''}><small>${l}</small><b>${shown}</b>${cp?`<span class="kcp">${ic('copy')}</span>`:act?ic('edit'):'<span class="kvx"></span>'}</div>`;
  const ibd=x.iban?x.iban.slice(2):'';
  /* v60.3: ردیف‌ها در سه بخش جدا (حساب بانکی، مبلغ، سایر)؛ آیکن کپی برداشته شد: زدن روی هر ردیف کپی می‌کند و اعلان می‌دهد */
  const rows=[x.iban?kv('شماره شبا',`<span class="ltr ibv">IR ${ibanGroups(ibd)}</span>`,ibd):kv('شماره شبا','—'),
    x.card?kv('شماره کارت',`<span class="ltr">${grp4(x.card)}</span>`,x.card):'',
    x.acct?kv('شماره حساب',`<span class="ltr">${esc(x.acct)}</span>`,x.acct):'',
    x.holder?kv('صاحب حساب',esc(x.holder)):'',
    (v=>v&&(x.holder||v!==toEn(x.nid||''))?kv('کد ملی صاحب حساب',`<span class="ltr">${esc(v)}</span>`,v):'')(hnidOf(x))/* v125.6 */,
    kv('بانک',bankBadge(x.bankShow)+esc(x.bankShow||'نامشخص'))].join(''),
    rows2=[review?kv('مبلغ در لیست قبلی',fmt(review.amount)+' <i>تومان</i>'):x.settled?kv('کل خرید',`<s class="was">${fmt(gross)}</s> <i>تومان</i>`,gross):FM?kv('مبلغ واریزی',fmt(FM.bank)+' <i>تومان</i>',FM.bank)+kv('بخش‌ها',toFa(FM.F.length)+' بخش · '+(FM.free?'بدون بانک '+fmt(FM.free):'همه تخصیص خورده')):kv('مبلغ',fmt(x.amount)+' <i>تومان</i>',x.amount),
    manual?kv('حوالهٔ دستی',`<span class="kg">− ${fmt(manual)}</span> <i>تومان</i>`):'',
    x.settled?kv('از مشتری',`<span class="kg">− ${fmt(x.settled)}</span> <i>تومان</i>`):'',
    (x.settled||st==='ok')?(z=>kv(z?'مانده':'مانده بانکی',`<span class="rmd${z?' z':''}"><span class="ermv" data-k="r" data-v="${x.settled?gross:x.amount}" data-to="${z?0:x.amount}">${fmt(z?0:x.amount)}</span>${z?ic('check'):''}</span> <i>تومان</i>`))(x.full||st==='ok'):'',
    x.code?kv('فاکتور',`<span class="ltr">${esc(toEn(x.code))}</span>`,toEn(x.code)):'',
    (e=>e&&e.sno?kv('شماره سیستمی',`<span class="ltr">${toFa(e.sno)}</span>`,String(e.sno)):'')(entries.find(z=>z.id===x.id)),
    purchase?(purchase.weight?kv('وزن',wFmt(purchase.weight)+' <i>گرم</i>'):''):x.weight?kv('وزن',esc(toFa(x.weight))+' <i>گرم</i>'):'',
    purchase?(purchase.avg?kv(purchase.label,fmt(purchase.avg)+' <i>تومان</i>'):''):x.weight&&ppgOf(x.total||x.amount,x.weight)?kv('هر گرم تمام‌شده',fmt(x.ppg||ppgOf(x.total||x.amount,x.weight))+' <i>تومان</i>'):'',
    ].join(''),rows3=[x.phone?kv('شماره تماس',telP(x.phone),x.phone):'',
    x.nid?kv('کد ملی',`<span class="ltr">${esc(x.nid)}</span>`,x.nid):'',
    kv('تاریخ واریز',x.payDate?esc(payLab(x.payDate))+(['امروز','دیروز','فردا','پس‌فردا'].includes(payLab(x.payDate))?'، '+esc(dates(x.payDate).fa):''):'تعیین نشده',null,can('edit')?'entPay':null),
    kv('لیست',esc(D.fa)),
    si?kv('منبع',esc(si.src)+(si.tn?'، پیگیری '+esc(si.tn):'')):(al0&&al0.src?kv('منبع',esc(al0.src)+' <i>(آماده ارسال)</i>'):''),
    (r=>r?kv(x.splitOf!=null?'جدا شده':'زمان ثبت',esc(r.replace(/^جدا شده /,''))):'')(entRegTx(x))/* v120.0 */,
    x.createdBy?kv('ثبت‌کننده',esc(x.createdBy)):''].join('');
  return `<div class="ehead"><div class="eav ${st}">${esc(userInit(fullName(x)||'؟'))}</div>${honTag(x.name)}${(h=>h?`<div class="eppl"><div class="epp"><small>مشتری</small><b>${esc(fullName(x)||'—')}</b></div><div class="epp h"><small>${ic('bank')}صاحب حساب</small><b>${esc(h)}</b></div></div>`:`<b class="enm">${esc(fullName(x)||'—')}</b><small class="enms">مشتری و صاحب حساب</small>`)(holdOf(x))}${x.iban?`<span class="eib kc" data-cp="${ibd}">IR ${ibanGroups(ibd)}</span>`:''}${(()=>{/* v61.4: تسویه‌شده (بانک تأیید شد یا کامل با مشتری) → کادر سبز، مبلغ تا صفر می‌شمارد و مبلغ اصلی خط‌خورده کنارش */
    if(review)return wdReviewCard(review);
    // v138.4 خواسته صاحب اپ، جمع پرداخت به مشتری در خلاصهٔ واریز هم فقط شامل ردیف‌های پرداخت باشد.
    if(FM&&!x.full){const done=FM.rem<=0,w=(entries.find(z=>z.id===x.id)||x).settles||[],nw=w.filter(z=>z.st==='wait').length;
      if(done)return `<div class="erem ok"><small>تسویه شد ✓</small><b><span class="ermv" data-k="h" data-v="${FM.tot}" data-to="0">${fmt(0)}</span><i>تومان</i></b><em class="erok"><s>${fmt(FM.tot)}</s> تومان تسویه شده${FM.set?'، '+fmt(FM.set)+' از مشتری':''} · ${toFa(FM.F.length)} بانک</em></div>`;
      const fr=FM.free>0,v=fr?FM.free:FM.way;
      const DP=summary.DP,dp=DP?DP.paid:0;return `<div class="eamw"><span>کل خرید</span><s>${fmt(DP?DP.G:FM.tot)}</s><small>تومان</small></div><div class="erem${fr?'':' wy'}"><small>${fr?'مانده بدون بانک (تخصیص نخورده)':'همه تخصیص خورده · منتظر تأیید بانک'}</small><b><span class="ermv" data-k="h" data-v="${FM.tot}" data-to="${v}">${fmt(v)}</span><i>تومان</i></b><em>${[dp?fmt(dp)+' تومان پرداخت در سند':'',FM.set?fmt(FM.set)+' تومان از مشتری'+(nw?' ('+toFa(nw)+' در انتظار)':''):'',fr&&FM.way?fmt(FM.way)+' تومان در راه بانک (تأیید نشده)':'',FM.okB?fmt(FM.okB)+' تومان واریز تأییدشده':''].filter(Boolean).join('، ')||toFa(FM.F.length)+' بخش بانکی'}</em></div>`}
    const done=x.full||st==='ok',tot=x.settled||manual?gross:x.amount,pd=x.payDate?'واریز '+esc(payLab(x.payDate))+(['امروز','دیروز','فردا','پس‌فردا'].includes(payLab(x.payDate))?'، '+esc(dates(x.payDate).fa):''):'تاریخ واریز تعیین نشده';
    if(done&&trPending(x))return `<div class="erem wy"><small>در انتظار تأیید حواله</small><b>۰ <i>تومان</i></b><em>مانده برای واریز بانکی</em></div>`;
    if(done)return `<div class="erem ok"><small>${x.full?'تسویه کامل با مشتری ✓':'تسویه شد ✓'}</small><b><span class="ermv" data-k="h" data-v="${tot}" data-to="0">${fmt(0)}</span><i>تومان</i></b><em class="erok"><s>${fmt(tot)}</s> تومان تسویه شده${x.settled&&!x.full?'، '+fmt(x.settled)+' از مشتری':''}</em></div>`;
    const s1=famSrc(x,allocMap()),wy=s1&&s1.st!=='fail'?(s1.sent?'ارسال شده به «'+esc(s1.name)+'» · منتظر تأیید بانک':'تخصیص خورده به «'+esc(s1.name)+'» · منتظر واریز'):'';/* v112.3 */
    if(x.settled)return `<div class="eamw"><span>کل خرید</span><s>${fmt(gross)}</s><small>تومان</small></div><div class="erem${wy?' wy':''}"><small>${wy||'مانده برای واریز بانکی'}</small><b><span class="ermv" data-k="h" data-v="${gross}" data-to="${x.amount}">${fmt(x.amount)}</span><i>تومان</i></b><em>${manual?'حوالهٔ دستی '+fmt(manual)+' تومان<br>':''}${fmt(x.settled)} تومان از مشتری${(e=>{const w=(e.settles||[]).filter(z=>z.st==='wait').length;return w?'، '+toFa(w)+' مورد در انتظار تأیید':''})(entries.find(z=>z.id===x.id)||x)}</em></div>`;
    {const DP=summary.DP;if(DP)return `<div class="eamw"><span>کل خرید</span><s>${fmt(DP.G)}</s><small>تومان</small></div><div class="erem${wy?' wy':''}"><small>${wy||'مبلغ واریز بانکی'}</small><b><span>${fmt(x.amount)}</span><i>تومان</i></b><em>${fmt(DP.paid)} تومان پرداخت در سند · ${pd}</em></div>`}
    return `<div class="erem${wy?' wy':''}"><small>${wy||'مبلغ واریز بانکی'}</small><b><span>${fmt(x.amount)}</span><i>تومان</i></b><em>${pd}</em></div>`})()}<span class="est ${st}">${review?'توقف ارسال':st==='bad'?'خطادار':t?t[0]:'ثبت شده'}</span></div>
  ${st==='bad'&&x.issues&&x.issues.length?`<div class="msg bad">${esc(x.issues.join('، '))}</div>`:''}${buyLinkNotice(x)}${entDocLink(x)}${mgPeerHTML(x)}
  <div class="kvh">حساب بانکی</div><div class="kvs">${rows}</div><div class="kvh">مبلغ</div><div class="kvs">${rows2}</div><div class="kvh">سایر</div><div class="kvs">${rows3}</div>${chgEntH(x)/* v120.8 سابقه تغییر شبا و مبلغ (مدیر) */}${mgBuysHTML(x)||(purchase?entPurchaseHTML(purchase):entItems(x))}${review?'':depAccH(x)}${entPay(x,summary)||entTrack(x)}
  <div class="esec enote"><b>یادداشت</b><textarea id="enote" rows="2" placeholder="یادداشت برای این واریزی…"${can('edit')?'':' disabled'}>${esc(eD&&eD.note!=null?eD.note:(x.note||''))}</textarea></div>`}
/* ---- اقلام خرید در جزئیات ---- */
// نمونهٔ ۱۴۰٫۵، خواستهٔ صاحب اپ، مشخصات، عیار و فی از همان ردیف سند؛ مبلغ پرداخت و مانده جدا می‌مانند.
function entPurchase(x){
  const e=entries.find(z=>!z.del&&String(z.id)===String(famRoot(x)))||x;
  const D=depDoc(e);
  if(!D||!cuSeen(D.c)||e.buys?.length>1)return null;
  const X=D.t.xr||[],linked=depLine(e,D)?new Set(depRowsIx(e,D)):null;
  const rows=X.filter((v,i)=>(!linked||linked.has(i))&&v.t==='buy'&&!v.pv&&!v.ga&&+v.amount>0)
    .map(v=>{
      const C=savedXrCalc(v),gold=v.a==='gold';
      const price=gold?docGoldRate(v,C,D.t.rate):buyUnitPrice(v,C);
      return {v,C,gold,price,sub:xrDet(v,C,D.t.rate)}
    });
  const G=rows.filter(z=>z.gold&&!z.v.pul);
  const sum=(L,f)=>L.reduce((s,z)=>s+(+f(z)||0),0);
  const weight=Math.round(sum(G,z=>z.C.n)*1000)/1000,total=sum(rows,z=>z.C.amount);
  // میانگین فقط بین ردیف‌های طلا با مبنای یکسان. فی تکی عین فی سند است.
  const first=G[0]?.price,same=first&&G.every(z=>z.price?.mode===first.mode);
  const avg=!same?0:G.length===1?first.final:Math.round(sum(G,z=>z.C.amount)/sum(G,z=>z.price.basis));
  const label=!same?'':G.length===1?first.label:'میانگین هر '+first.unit;
  return {rows,weight,total,avg,label,origin:rowDocOrigin(D.c,D.t),id:e.id}
}
function entPurchaseHTML({rows,weight,total,avg,label,origin,id}){
  if(!rows.length)return '';
  const prev=document.querySelector('#view .docBuy');
  const opened=prev?.dataset.entry===String(id)?prev.querySelectorAll('details'):null;
  return `<div class="esec eit docBuy" data-entry="${esc(id)}"><b>اقلام خرید</b><small class="emeta">${fmt(rows.length)} قلم · جمع ${fmt(total)} تومان</small>
    <div class="eitl">${rows.map(({v,C,gold,price,sub},i)=>{
      const a=XA[v.a],unit=gold?'گرم':a?.u||'واحد';
      const q=+C.n?(gold?wFmt(C.n):qFmt(C.n))+' '+esc(unit):'';
      const kind=gold?0:a?.k==='f'?2:1;
      const name=xrLab(v).replace(/^خرید /,'');
      const photos=xrPh(v);
      const fee=gold&&price&&!xrSwap740(v)?'تمام‌شده هر '+price.unit:price?.label;
      return `<details${opened?.[i]?.open?' open':''}><summary class="eitr k${kind}">
        <span class="ei">${gold?'◆':v.a==='USD'?'$':v.a==='EUR'?'€':'●'}</span>
        <span class="tx"><b>${esc(name)}</b><small>${q}${gold&&+C.n?' · عیار '+fmt(+v.ay||750):''}</small></span>
        <b class="am">${fmt(C.amount)} <i>تومان</i></b>
        <span class="docFee">${price?`${esc(fee)} <b>${fmt(price.final)} تومان</b>`:'مشخصات سند'}${ic('chev')}</span>
      </summary><div class="d8s">${d6Spec(sub)}
        ${photos.length?`<button class="docPhotos" data-act="rowPhS" data-ks="${esc(photos.join(','))}" data-n="${esc(name)}">${ic('cam')} عکس ردیف · ${fmt(photos.length)}</button>`:''}
        ${rowCredit(v,origin)}
      </div></details>`
    }).join('')}</div>
    <div class="eits">${weight?`<span>وزن طلا <b>${wFmt(weight)} گرم</b></span>`:''}${avg?`<span>${esc(label)} <b>${fmt(avg)} تومان</b></span>`:''}<span class="t">جمع کل <b>${fmt(total)} تومان</b></span></div></div>`
}
function entItems(x){const I=(x.items||[]).filter(z=>z.amt);if(!I.length||(I.length===1&&I[0].k==='طلا'&&!I[0].t&&!I[0].r))return '';const tot=I.reduce((s,z)=>s+(+z.amt||0),0),gw=I.filter(z=>z.k==='طلا').reduce((s,z)=>s+(parseFloat(z.q)||0),0),ga=I.filter(z=>z.k==='طلا').reduce((s,z)=>s+(+z.amt||0),0),pg=ppgOf(ga,gw);
  const icn={'طلا':'◆','سکه':'●','دلار':'$','یورو':'€'};
  return `<div class="esec eit"><b>اقلام خرید</b><small class="emeta">${fmt(I.length)} قلم · جمع ${fmt(tot)} تومان</small><div class="eitl">${I.map(z=>{const K=BZK[z.k]||{},q=parseFloat(z.q)||0;return `<div class="eitr k${['طلا','سکه','دلار','یورو'].indexOf(z.k)}"><span class="ei">${icn[z.k]||'•'}</span><span class="tx"><b>${esc(z.k)}${z.t?` <em>${esc(z.t)}</em>`:''}${z.k==='سایر'&&z.n?' · '+esc(z.n):''}</b><small>${q?esc(toFa(z.q))+' '+(K.u||'')+(z.k==='طلا'?'':''):''}${q&&z.r?' × ':''}${z.r?(z.k==='سکه'?'نرخ لحظه ':'نرخ ')+fmt(z.r):''}${!q&&!z.r?'—':''}</small></span><b class="am">${fmt(z.amt)} <i>تومان</i></b></div>`}).join('')}</div>
  <div class="eits">${gw?`<span>وزن طلا <b>${esc(toFa(Math.round(gw*1000)/1000))} گرم</b></span>`:''}${pg?`<span>هر گرم تمام‌شده <b>${fmt(pg)}</b></span>`:''}<span class="t">جمع کل <b>${fmt(tot)} تومان</b></span></div></div>`}
let stl=null,cuStlQ='';
function cuStlHTML(){const c=curCu(),q=toEn(cuStlQ.trim()),L=validated().filter(r=>!r.full&&r.amount>0&&(!q||fullName(r).includes(cuStlQ.trim())||toEn(r.code||'').includes(q)||String(r.amount).includes(q.replace(/\D/g,'')||'#'))).sort((a,b)=>String(b.entryDate+b.id).localeCompare(String(a.entryDate+a.id))).slice(0,40);
  return `<div class="sh-h"><div><b>تسویه کدام واریزی؟</b><small class="shsub">پرداخت «${esc(cuName(c||{}))}» به حساب فروشنده</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="fsearch sm">${ic('search')}<input id="csq" value="${esc(cuStlQ)}" placeholder="نام فروشنده، فاکتور یا مبلغ…" autocomplete="off"></div>
  <div class="sgr smg" id="csl">${L.length?L.map(r=>`<button class="acrow" data-act="cuStlPick" data-id="${r.id}">${bankBadge(r.bankShow,'lg')||`<span class="bkb lg" style="--bc:#64748b">${esc(userInit(fullName(r)))}</span>`}<span class="tx"><b>${esc(fullName(r))}</b><small>واریز ${esc(payLab(PD(r)))}${r.code?' · فاکتور '+esc(toEn(r.code)):''}${r.settled?'، '+fmt(r.settled)+' تسویه شده':''}</small></span><span class="brv"><b>${fmt(r.amount)} <i>تومان</i></b></span></button>`).join(''):'<div class="spempty" style="padding:18px"><b>واریزی پیدا نشد</b></div>'}</div>`}
/* ---- رسیدهای واریز: ذخیره و اشتراک تکی یا گروهی ---- */
const d2b=d=>{const i=d.indexOf(','),h=d.slice(0,i),m=(h.match(/:(.*?);/)||[])[1]||'image/jpeg',bin=atob(d.slice(i+1)),u=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);return new Blob([u],{type:m})};
const rcName=r=>('رسید '+(r.holder||r.name||'')+(r.payer?' از '+r.payer:'')+' '+(r.amount?Number(r.amount):'')+(r.tn?' '+r.tn:'')).trim().replace(/[\\/:*?"<>|]+/g,'').replace(/\s+/g,'-')+'.jpg';
function rcStamp(d,r){return new Promise(res=>{const im=new Image();im.onload=()=>{const W=im.width,H=im.height,band=Math.max(110,Math.round(W*0.13)),c=document.createElement('canvas');c.width=W;c.height=H+band;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H+band);g.drawImage(im,0,0);g.fillStyle='#1d3b72';g.fillRect(0,H,W,4);
  const fs=Math.round(band*0.27);g.direction='rtl';g.textAlign='right';g.fillStyle='#13284f';g.font=`800 ${fs}px Vazirmatn, Tahoma, sans-serif`;g.fillText((r.holder||r.name||'')+(r.payer?' ← از '+r.payer:''),W-24,H+band*0.42);
  g.font=`600 ${Math.round(fs*0.78)}px Vazirmatn, Tahoma, sans-serif`;g.fillStyle='#55607a';g.fillText([fmt(r.amount)+' تومان',r.tn?'پیگیری '+r.tn:'',r.date?dates(r.date).fa:'',r.src||''].filter(Boolean).join('  ·  '),W-24,H+band*0.8);
  g.textAlign='left';g.direction='ltr';g.fillStyle='#b8862b';g.font=`800 ${Math.round(fs*0.8)}px Vazirmatn, Tahoma, sans-serif`;g.fillText('مطلا',24,H+band*0.62);
  c.toBlob(bl=>res(bl||d2b(d)),'image/jpeg',.92)};im.onerror=()=>res(d2b(d));im.src=d})}
async function rcFiles(L){const out=[];for(const r of L){const d=await imgGet(r.key);if(d){const bl=await rcStamp(d,r);out.push(new File([bl],rcName(r),{type:'image/jpeg'}))}}return out}
/* v61.50: اپ اندروید (WebView) نه اشتراک فایل وب را دارد نه دانلود blob؛ از پل بومی: shareFiles و saveImage (APK جدید)، در APK قدیمی saveFile در Download */
const rcB64=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=no;r.readAsDataURL(f)});
const rcAnd=()=>!!window.AndroidBridge;let RCOLD=null;
async function rcShare(files,title){if(!files.length){toast('رسیدی پیدا نشد',true);return}
  if(rcAnd()){const B=window.AndroidBridge;if(B.shareFiles){try{const L=[];for(const f of files)L.push({d:await rcB64(f)});B.shareFiles(JSON.stringify(L),title||'رسید واریز')}catch(e){toast('اشتراک ممکن نشد',true)}return}
    /* v61.51: اپ نصب‌شده قدیمی است (پنجره اشتراک را ندارد) → به‌جای ذخیره بی‌صدا، روشن بگو و نسخه تازه را پیشنهاد بده */
    RCOLD=files;if(typeof ZV!=="undefined"&&ZV)zvClose();sheet(`<div class="sh-h"><div><b>اشتراک نیاز به نسخه تازه اپ دارد</b><small class="shsub">اپ اندروید نصب‌شده روی این گوشی قدیمی است و پنجره برنامه‌ها (تلگرام، واتساپ، …) را باز نمی‌کند.</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div><div class="muted" style="font-size:12.5px;margin:-2px 2px 12px">نسخه تازه را نصب کنید؛ اطلاعات روی سرور است و چیزی پاک نمی‌شود.</div><div class="row"><button class="btn sec" data-act="rcOldSave">${ic('down')} فعلاً ذخیره</button><button class="btn gold" data-act="rcOldApk">${ic('down')} دانلود نسخه تازه</button></div>`);return}
  try{if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files,title:title||'رسید واریز'});return}}catch(e){if(e&&e.name==='AbortError')return}
  rcDown(files)}
async function rcDown(files){if(!files.length){toast('رسیدی پیدا نشد',true);return}
  if(rcAnd()){const B=window.AndroidBridge;let n=0,j=0;for(const f of files){j++;const nm=files.length>1?f.name.replace(/(\.jpe?g)?$/i,'-'+j+'$1'):f.name;try{const d=await rcB64(f);if(B.saveImage?B.saveImage(nm,d):B.saveFile(nm,d,'image/jpeg'))n++}catch(e){}}
    if(n)toast((n>1?fmt(n)+' رسید':'رسید')+(B.saveImage?' در گالری (پوشه Motalla) ذخیره شد':' ذخیره شد'));else toast('ذخیره عکس انجام نشد',true);return}
  files.forEach((f,i)=>setTimeout(()=>{try{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),8000)}catch(e){}},i*350));toast(files.length>1?fmt(files.length)+' رسید ذخیره شد':'رسید ذخیره شد')}
/* لیست رسیدهای یک مجموعه واریزی (رسید بانکی + رسید تسویه از مشتری) */
function rcOf(items){const L=[];items.forEach(x=>{const e=entries.find(q=>q.id===x.id)||{},hd=e.holder||x.name;const b=x.bid!=null&&batches.find(z=>z.id===x.bid);if(b)itImgs(b,x).forEach(k=>L.push({key:k,name:x.name,holder:hd,amount:x.amount,tn:x.tn||'',src:x.src||'',kind:'bank',bid:x.bid,iid:x.id,date:e.payDate||e.entryDate}));(e.settles||x.settles||[]).forEach(z=>{stImgs(z).forEach(k=>L.push({key:k,name:x.name+' (از '+z.name+')',holder:hd,payer:z.name,amount:z.amount,tn:z.tn||'',kind:'cust',date:z.date}))})});return L}
let RC=[],RCT='';
// v137.2 خواسته صاحب اپ، رسید متصل به سند فقط از همان سند قابل تغییر است.
async function openRcpts(L,title){RC=L;RC.one=0;RCT=title||'رسیدهای واریز';
  sheet(`<div class="sh-h"><div><b>${esc(RCT)}</b><small class="shsub">${L.length?fmt(L.length)+' رسید · هر کدام جدا ذخیره یا ارسال می‌شود':'برای این لیست هنوز رسیدی ضمیمه نشده'}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  ${L.length?`<div class="rcall"><button class="xgo" data-act="rcShareAll">${ic('open')} اشتراک همه رسیدها</button><button class="rcsv" data-act="rcSaveAll">${ic('down')} ذخیره همه</button></div>
  <div class="sgr smg rcl">${L.map((r,i)=>`<div class="rcr"><button class="rcm" data-act="rcView" data-i="${i}" aria-label="دیدن رسید ${esc(r.name)}"><span class="rct" id="rct${i}"></span><span class="tx"><b>${esc(r.name)}</b><small>${r.kind==='cust'?'تسویه مشتری · ':r.src?esc(r.src)+' · ':''}${fmt(r.amount)} تومان${r.tn?' · پیگیری '+esc(r.tn):''}</small></span></button>${r.docOnly?'':`<label class="rcb" aria-label="تغییر رسید">${ic('edit')}<input type="file" accept="image/*" data-rce="${i}" hidden></label>`}<button class="rcb" data-act="rcSave1" data-i="${i}" aria-label="ذخیره">${ic('down')}</button><button class="rcb p" data-act="rcShare1" data-i="${i}" aria-label="اشتراک">${ic('open')}</button></div>`).join('')}</div>`:`<div class="spempty" style="padding:22px 8px"><b>رسیدی نیست</b><span>رسید را از جزئیات هر واریزی، بخش «پیگیری و رسید» ضمیمه کنید.</span></div>`}`);
  L.forEach(async(r,i)=>{const d=await imgGet(r.key),el=$('rct'+i);if(el&&d)el.style.backgroundImage=`url(${d})`;else if(el)el.classList.add('miss')})}
document.addEventListener('change',async ev=>{const t=ev.target;if(!t||!t.dataset)return;const f=t.files&&t.files[0];if(!f)return;
  if(t.dataset.batt!=null){const[bid,id]=t.dataset.batt.split(':'),b=batches.find(z=>String(z.id)===bid),it=b&&b.items.find(z=>String(z.id)===id);if(!it)return;try{const d=await shrink(f);if(await imgPut(b.id+':'+it.id,d)){it.img=true;it.at=new Date().toISOString();saveB();const v=$('view'),y=v.scrollTop;render();v.scrollTop=y;toast('رسید ضمیمه شد')}else toast('حافظه پر است؛ عکس ذخیره نشد',true)}catch(z){toast('این عکس خوانده نشد',true)}}
  if(t.dataset.rce!=null){const r=RC[+t.dataset.rce];if(!r||r.docOnly)return;try{const d=await shrink(f);if(!(await imgPut(r.key,d))){toast('حافظه پر است',true);return}if(r.bid!=null){const b=batches.find(z=>z.id===r.bid),it=b&&b.items.find(z=>z.id===r.iid);if(it){it.img=true;it.at=new Date().toISOString();saveB()}}toast('رسید عوض شد ✓');const one=RC.one;if(one)ACT.rcView({i:t.dataset.rce});else openRcpts(RC,RCT);if(cur==='ent'||cur==='lday'){const v=$('view'),y=v.scrollTop;render();v.scrollTop=y}}catch(z){toast('این عکس خوانده نشد',true)}}});
function entBI(x){for(const b of batches){const i=b.items.findIndex(z=>z.id===x.id);if(i>=0)return{b,i,it:b.items[i]}}return null}
function entTrack(x){const q=entBI(x);if(!q)return `<div class="esec"><b>پیگیری و رسید</b><div class="muted" style="font-size:12.5px">بعد از تقسیم و ارسال این واریزی، تأیید واریز، شماره پیگیری و عکس رسید از همین‌جا ثبت می‌شود.</div></div>`;
  /* v61.17: همه بخش‌های این واریزی (پرداخت از چند بانک) همین‌جا؛ «ویرایش منابع» مبلغ و بانک هر بخش را عوض می‌کند */
  const ed=!q.b.closed&&can('track'),F=famOf(x).map(r=>({r,q:entBI(r)})).filter(o=>o.q),multi=F.length>1,rc=rcOfEnt(x);
  const rowOf=(r,Q,k)=>{const {b,i,it}=Q,ed1=!b.closed&&can('track'),st=it.st||'pending',cls=st==='ok'?'k':st==='fail'?'f':'w',lab=st==='ok'?'واریز شد':st==='fail'?'ناموفق':'در انتظار تأیید',so=sources.find(z=>z.name===it.src),bk=so?acBank(so):'';
    return swW(`<div class="stlrw bkrw ${cls}${multi&&r.id===x.id?' me':''}"><button class="stlr" data-act="itOpen" data-b="${b.id}" data-i="${i}"><span class="bri">${bk?bankBadge(bk):st==='ok'?ic('check'):st==='fail'?'<b>✕</b>':ic('clock')}</span><b class="bkn">${esc(it.src||'—')}</b><em class="bks">${lab}</em><span class="bkm">${[multi?'بخش '+toFa(k+1):'واریز بانکی',it.tn?'پیگیری '+esc(it.tn):'',it.time?'ساعت '+esc(toFa(it.time)):''].filter(Boolean).join(' · ')}</span><b class="bkv">${fmt(it.amount!=null?+it.amount:r.amount)}<i>تومان</i></b></button>${(n=>n||can('track')?`<button class="stlc${n?' on':''}" data-act="galIt" data-id="${r.id}" aria-label="رسیدهای واریز">${ic(n?'cam':'plus')}${n>1?`<em>${toFa(n)}</em>`:''}</button>`:'')(itImgs(b,it).length)}</div>`,{r:ed1?(st==='ok'?[['entTkQ','لغو تأیید','undo','#6b7385']]:[['entTkQ','تأیید','check','#178049']]):[],l:ed1&&st!=='fail'?[['entTkF','ناموفق','x','#d23c48']]:[],data:{id:r.id,st:'ok'}})};
  const tot=F.reduce((a,o)=>a+(+o.q.it.amount||0),0);
  return `<div class="esec stl"><div class="stlh"><div><b>واریز بانکی${multi?' از '+toFa(F.length)+' بانک':''}</b><small>${multi?'جمع '+fmt(tot)+' تومان · ':''}${ed?'کشیدن به چپ: تأیید · به راست: ناموفق':'لیست این واریزی بسته شده · رسید را هنوز می‌توانید اضافه کنید'}</small></div>${rc.length?`<button class="stladd sh" data-act="rcEntAll" data-id="${x.id}">${ic('open')} ارسال رسیدها <i>${toFa(rc.length)}</i></button>`:''}</div><div class="stll2">${F.map((o,k)=>rowOf(o.r,o.q,k)).join('')}</div>${ssCan(x)?`<button class="sssbtn" data-act="sentSplit" data-id="${x.id}">${ic('split')}<span>${multi?'ویرایش منابع و مبلغ‌ها':'بخشی از مبلغ از بانک دیگر'}</span></button>`:''}${x.id===famRoot(x)&&unsendCan(x)?`<button class="sssbtn un" data-act="entUnsend" data-id="${x.id}">${ic('undo')}<span>برگرداندن به تخصیص</span></button>`:''}</div>`}
/* همه رسیدهای یک واریزی: بانکی + تسویه‌های مشتری */
/* v98.9 رفع باگ (خواسته صاحب اپ: «عکس واریزی‌های یک واریزیِ چندبانکی ارسال نمی‌شود»): فقط رسید خود همین ردیف برداشته می‌شد؛ واریزی‌ای که بین چند بانک تقسیم شده
   رسید هر بخش را روی ردیف همان بخش دارد. حالا رسید همه بخش‌های خانواده (famOf) و تسویه‌های مشتریِ همه‌شان می‌آید */
function rcOfEnt(x){const L=[];let F;try{F=famOf(x)}catch(_){F=[x]}if(!F.length)F=[x];
  F.forEach(r=>{const q=entBI(r);if(q)itImgs(q.b,q.it).forEach(k=>L.push({key:k,name:fullName(x),holder:x.holder||fullName(x),amount:q.it.amount!=null?q.it.amount:r.amount,tn:q.it.tn||'',src:q.it.src||'',date:PD(r),kind:'bank',bid:q.b.id,iid:q.it.id}))});
  F.forEach(r=>{const e=entries.find(z=>z.id===r.id)||r;(e.settles||[]).forEach(z=>{stImgs(z).forEach(k=>L.push({key:k,name:fullName(x)+' (از '+z.name+')',holder:x.holder||fullName(x),payer:z.name,amount:z.amount,tn:z.tn||'',date:z.date,kind:'cust',sid:z.id}))});});return L}
const eDirty=()=>{if(!eD)return false;const x=entRow();if(!x)return false;const q=entBI(x);return (eD.note!=null&&eD.note.trim()!==(x.note||''))||(q&&((eD.st!=null&&eD.st!==q.it.st)||(eD.tn!=null&&eD.tn!==(q.it.tn||''))||!!eD.imgD))};
/* دکمه‌های سرتیتر با تغییر یادداشت/پیگیری عوض می‌شوند (کپی·ویرایش ↔ انصراف·ثبت) با انیمیشن */
const eUpd=()=>{const o=document.querySelector('#bar .hpbs');if(!o)return;const t=document.createElement('div');t.innerHTML=entHdBtns();const n=t.firstElementChild;if(n&&n.dataset.k!==o.dataset.k){n.classList.add('sw');o.replaceWith(n)}};
const entRemLast=new Map();
function bindEnt(){/* v60.3: باز شدن صفحه: مانده از «کل خرید» تا مانده واقعی می‌شمارد (یک بار، نه با هر تازه‌سازی) */
  /* v61.48: هم بالای صفحه و هم ردیف «مانده» در مشخصات می‌شمارند؛ بار اول از کل خرید، بعد از هر تسویه از مانده قبلی تا مانده تازه */
  {const id=entRow()&&entRow().id;document.querySelectorAll('.ermv').forEach((m,i)=>{const k=id+'|'+(m.dataset.k||i),to=+m.dataset.to,p=entRemLast.get(k),from=render._same?(p!=null?p:to):+m.dataset.v;entRemLast.set(k,to);if(from===to){m.dataset.v=to;m.textContent=fmt(to);return}m.dataset.v=from;m.textContent=fmt(from);const mm=m.closest('.rmd');if(mm)mm.classList.add('run');setTimeout(()=>{if(m.isConnected){tween(m,to);if(mm)setTimeout(()=>mm.classList.remove('run'),460)}},render._same?60:260+i*140)})}
{const V=$('view');if(V&&!V._satt){V._satt=1;V.addEventListener('change',async ev=>{const i=ev.target&&ev.target.dataset&&ev.target.dataset.satt;if(i==null||cur!=='ent')return;const f=ev.target.files&&ev.target.files[0],e=stlE(),z=e&&(e.settles||[])[+i];if(!f||!z)return;try{const d=await shrink(f),k='stl:'+z.id;if(await imgPut(k,d)){z.img=k;stlDone(e,'رسید «'+z.name+'» ضمیمه شد')}else toast('حافظه پر است؛ عکس ذخیره نشد',true)}catch(q){toast('این عکس خوانده نشد',true)}})}}const x=entRow();if(!x)return;if(entEdit){bindEntEdit();return}const n=$('enote');if(n)n.oninput=()=>{eD=eD||{};eD.note=n.value;eUpd()};
  const q=entBI(x);if(!q)return;const t=$('etn');if(t)t.oninput=()=>{eD=eD||{};eD.tn=toEn(t.value).replace(/\D/g,'');eUpd()};
  const f=$('eimg');if(f)f.onchange=async()=>{const fl=f.files&&f.files[0];if(!fl)return;try{const d=await shrink(fl);eD=eD||{};eD.imgD=d;const v=$('view'),y=v.scrollTop;render();v.scrollTop=y}catch(z){toast('این عکس خوانده نشد',true)}}}
async function entCommit(){const x=entRow();if(!x||!eD)return;const e=entries.find(y=>y.id===x.id),q=entBI(x),now=new Date().toISOString();
  if(eD.imgD&&q){if(!(await imgPut(ikey(q.b,q.it),eD.imgD))){toast('حافظه پر است؛ عکس ذخیره نشد',true);return}q.it.img=true}
  if(q){if(eD.st!=null){q.it.st=eD.st;q.it.at=now}if(eD.tn!=null)q.it.tn=eD.tn;saveB()}
  if(e&&eD.note!=null&&eD.note.trim()!==(e.note||'')){e.note=eD.note.trim();e.updatedBy=who();e.updatedAt=now;saveE()}
  eD=null;const v=$('view'),y=v.scrollTop;render();v.scrollTop=y;toast('تغییرات ثبت شد')}
/* v70.1 (خواسته صاحب اپ): دکمه‌های جزئیات (کپی، ویرایش، ذخیره، انصراف) از پایین به سرتیتر بالا سمت چپ رفتند؛ پایین خالی است */
const aEnt=()=>'';
function entHdBtns(){const x=entRow();if(!x)return '';const b=(act,ico,t,cls,id)=>`<button type="button" class="hpb ${cls||''}" data-act="${act}"${id!=null?` data-id="${id}"`:''} aria-label="${t}">${ic(ico)}<span>${t}</span></button>`;
  const k=entEdit?'e':eDirty()?'d':'v',h=k==='e'?b('entEditOff','x','انصراف','g')+b('entSave','check','ذخیره','ok'):k==='d'?b('entDraftOff','x','انصراف','g')+b('entCommit','check','ثبت','ok'):(can('del')?b('entDel','trash','حذف واریزی','g r',x.id):'')+b('cpEnt','copy','کپی','g',x.id)+b('entEditOn','edit','ویرایش','p');
  return `<span class="hbtns hpbs" data-k="${k}">${h}</span>`}
let eeTitle='';
function vEntEdit(x){const e=entries.find(y=>y.id===x.id)||x;eeTitle=e.title||'';
  const row=(id,l,v,o={})=>`<label class="er${o.ib?' col ib':''}${o.big?' big':''}" for="${id}"><span class="erl">${l}${o.suf?` <i class="eu">(${o.suf})</i>`:''}</span><span class="erv">${id==='eeI'?'<span id="eeIb"></span>':''}${o.pre?`<em>${o.pre}</em>`:''}<input id="${id}"${o.ltr?' class="ltr"':''}${o.im?` inputmode="${o.im}"`:''} value="${esc(v||'')}" placeholder="${o.ph||''}" autocomplete="off" enterkeyhint="next"></span></label>${o.hint?`<small class="eh erh" id="${id}v"></small>`:''}`;
  return `<div class="eform2">
  <div class="ehero"><div class="eav">${esc(userInit(fullName(e)||'؟'))}</div><div>${honTag(e.name)}<b>${esc(fullName(e)||'—')}</b><small>ثبت ${esc(dates(e.entryDate).fa)}${e.createdBy?'، '+esc(e.createdBy):''}</small></div></div>
  <div class="egh">اطلاعات مشتری</div><div class="eg">
    ${row('eeN','نام',e.name,{ph:'نام و نام خانوادگی'})}
    ${row('eeP','شماره تماس',e.phone,{ltr:1,im:'tel',ph:'09xxxxxxxxx',hint:1})}
    ${row('eeM','کد ملی',e.nid,{ltr:1,im:'numeric',ph:'۱۰ رقم',hint:1})}
    ${row('eeC','فاکتور',toEn(e.code||''),{ltr:1,im:'numeric',ph:'شماره فاکتور'})}</div>
  <div class="egh">وزن و مبلغ</div><div class="eg">
    ${row('eeW','وزن',e.weight,{ltr:1,im:'decimal',ph:'—',suf:'گرم',hint:1})}
    ${row('eeA','مبلغ',e.amount?Number(e.amount).toLocaleString('en-US'):'',{ltr:1,im:'numeric',suf:'تومان',big:1})}</div>
  <div class="egh">حساب مقصد</div><div class="eg">
    ${row('eeI','شماره شبا',ibanGroups((e.iban||'').replace(/^IR/,'')),{ltr:1,im:'numeric',pre:'IR',ph:'۲۴ رقم',hint:1,col:1,ib:1})}
    ${row('eeK','کارت',grp4(e.card||''),{ltr:1,im:'numeric',ph:'اختیاری',hint:1})}
    ${row('eeH','صاحب حساب',e.holder||'',{ph:'اگر با مشتری فرق دارد'})}
    ${row('eeHM','کد ملی صاحب حساب',hnidOf(e),{ltr:1,im:'numeric',ph:'۱۰ رقم · اختیاری',hint:1})}
    <button class="er ebtn" data-act="eePay"><span class="erl">تاریخ واریز</span><span class="erv"><b id="eePayL">${esc(payLab(fPay))}، ${esc(dates(fPay).fa)}</b>${ic('cal')}</span></button></div>
  </div>`}
const eeTitles=()=>['خانم','آقا',''].map(t=>`<button class="tch${eeTitle===t?' on':''}" data-act="eeT" data-t="${t}">${t||'بدون عنوان'}</button>`).join('');
function eeIbanChk(){const el=$('eeI'),o=$('eeIv');if(!el||!o)return;const v=dg(el.value).slice(0,24);{const bb=$('eeIb'),b5=v.length>=5?BANKS[v.slice(2,5)]||'':'';if(bb)bb.innerHTML=b5?bankBadge(b5,'lg'):''}if(!v){o.textContent='';o.className='eh erh';return}
  if(v.length<24){o.className='eh erh';o.textContent=toFa(v.length)+' از ۲۴ رقم';return}if(!ibanOk('IR'+v)){o.className='eh erh bad';o.textContent='شماره شبا اشتباه است';return}const b=ibanBank('IR'+v);o.className='eh erh ok';o.textContent='شبا معتبر است'+(b?' · بانک '+b:'')}
function bindEntEdit(){const A=$('eeA'),I=$('eeI'),K=$('eeK'),C=$('eeC');if(!A)return;
  // v138.3 خواسته صاحب اپ، مبلغِ پیش از تغییر هم‌زمان یا تقسیم روی بخش فعلی ذخیره نشود.
  A._purchase=buyEditStamp(entRow());
  A.oninput=()=>{const v=num(A.value);A.value=v?v.toLocaleString('en-US'):''};C.oninput=()=>{C.value=toEn(C.value).replace(/[^0-9A-Za-z\-\/]/g,'')};
  I.oninput=()=>{const v=dg(I.value).slice(0,24);I.value=ibanGroups(v);eeIbanChk()};
  K.oninput=()=>{const v=dg(K.value).slice(0,16);K.value=grp4(v);const o=$('eeKv');o.className='eh erh'+(v.length===16?(luhn(v)?' ok':' bad'):'');o.textContent=!v?'':v.length<16?toFa(v.length)+' از ۱۶ رقم':luhn(v)?'کارت معتبر است':'رقم کنترلی کارت نمی‌خواند'};
  const P=$('eeP'),M=$('eeM'),W=$('eeW'),hn=(id,t,c)=>{const o=$(id+'v');if(o){o.textContent=t;o.className='eh erh'+(c?' '+c:'')}};
  P.oninput=()=>{const v=toEn(P.value).replace(/\D/g,'').slice(0,11);P.value=v;const m=phoneMsg(v);hn('eeP',m[0],m[1])};P.oninput();
  {const HM=$('eeHM');if(HM){HM.oninput=()=>{const v=toEn(HM.value).replace(/\D/g,'').slice(0,10);HM.value=v;hn('eeHM',!v?'':v.length<10?toFa(v.length)+' از ۱۰ رقم':nidOk(v)?'کد ملی معتبر است':'کد ملی معتبر نیست',v.length===10?(nidOk(v)?'ok':'bad'):'')};if(HM.value)HM.oninput()}}
  M.oninput=()=>{const v=toEn(M.value).replace(/\D/g,'').slice(0,10);M.value=v;hn('eeM',v.length===10?(nidOk(v)?'کد ملی معتبر است':'کد ملی معتبر نیست'):'',v.length===10?(nidOk(v)?'ok':'bad'):'')};
  const pgH=()=>{const pg=ppgOf(num($('eeA').value),W.value);hn('eeW',pg?'هر گرم تمام‌شده: '+fmt(pg)+' تومان':'',pg?'ok':'')};
  W.oninput=()=>{W.value=toEn(W.value).replace(/[٫،,\/]/g,'.').replace(/[^0-9.]/g,'').replace(/(\..*)\./g,'$1');pgH()};A.addEventListener('input',pgH);pgH();
  const F=['eeN','eeP','eeM','eeC','eeW','eeA','eeI','eeK','eeH','eeHM'];F.forEach((id,i)=>{const el=$(id);if(el)el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(i<F.length-1)$(F[i+1]).focus();else{el.blur()}}})});
  eeIbanChk();if(K.value)K.oninput();if(M.value)M.oninput()}
function entSave(){const x=entRow(),i=x?entries.findIndex(y=>y.id===x.id):-1;if(i<0)return;const e0=entries[i];
  const name=stripName($('eeN').value),amount=num($('eeA').value),code=toEn($('eeC').value).trim(),dI=dg($('eeI').value).slice(0,24),card=dg($('eeK').value).slice(0,16),phone=toEn($('eeP').value).replace(/\D/g,''),nidv=toEn($('eeM').value).replace(/\D/g,''),weight=toEn($('eeW').value).trim(),holder=clean($('eeH').value||'');
  if(phone&&!phoneOk(phone)){toast('شماره تماس درست نیست',true);$('eeP').focus();return}if(nidv&&!nidOk(nidv)){toast('کد ملی معتبر نیست',true);$('eeM').focus();return}
  const hnv=$('eeHM')?toEn($('eeHM').value).replace(/\D/g,''):hnidOf(e0);if(hnv&&!nidOk(hnv)){toast(hnv.length<10?'کد ملی صاحب حساب ۱۰ رقم است':'کد ملی صاحب حساب معتبر نیست',true);$('eeHM').focus();return}
  if(!name){toast('نام را وارد کنید',true);$('eeN').focus();return}if(!amount){toast('مبلغ را وارد کنید',true);$('eeA').focus();return}
  if((e0.settles||[]).reduce((a,z)=>a+(+z.amount||0),0)>amount){toast('مبلغ از جمع واریز مستقیم مشتری کمتر است',true);return}
  // v138.3 خواسته صاحب اپ، عوض کردن نام روی واریزی، تغییر شخص سند نیست.
  if($('eeA')._purchase!==buyEditStamp(e0))return askWarn({kind:'warn',t:'واریزی تغییر کرد',h:'مبلغ یا پیوند خرید تغییر کرده است. ویرایش را ببندید و واریزی را دوباره باز کنید.'});
  const owner=e0.kind==='buy'&&depDoc(e0)?.c;
  if(owner?.name&&buyNameKey(name)!==buyNameKey(e0.name)&&buyNameKey(name)!==buyNameKey(owner.name))
    return askWarn({kind:'warn',t:'نام مشتری با سند یکسان نیست',h:'برای پرداخت به شخص دیگر، نام او را در «صاحب حساب» بنویسید. نام مشتری باید با سند خرید مطابقت داشته باشد.'});
  const iban=dI?'IR'+dI:'',before=pick(e0);entries[i]={...e0,name,amount,code,iban,card,phone,nid:nidv,weight,ppg:ppgOf(amount,weight),holder:holder&&holder!==name?holder:'',hnid:hnv,title:'',payDate:fPay||e0.payDate||e0.entryDate,bank:iban===e0.iban?e0.bank:'',updatedBy:who(),updatedAt:new Date().toISOString()};
  logA('edit','ویرایش واریزی',name+' | '+fmt(amount)+' تومان',{ids:[e0.id],before,after:pick(entries[i])});saveE();entItSync(entries[i],true)/* v72.0: ردیف بانکِ ارسال‌شده هم همراه ویرایش */;if(!owner||buyNameKey(name)===buyNameKey(owner.name))cuBkFollow(e0,entries[i])/* v121.2 پروفایل حساب همراه شبای تازه */;depDocFix(entries[i],amount-(+e0.amount||0));/* v103.4: حساب بی‌نامی که از واریزی ساخته شده (چسباندن لیست بدون نام) با اصلاح نام واریزی نام می‌گیرد */{const D=depDoc(entries[i]);if(D&&!clean(D.c.name||'')&&name){D.c.name=name;D.c.lastAt=new Date().toISOString();saveCu()}}alloc=null;entEdit=false;eD=null;back();
  const bad=iban&&!ibanOk(iban);toast(bad?'ذخیره شد، اما شماره شبا اشتباه است':'تغییرات ذخیره شد ✓',bad)}
