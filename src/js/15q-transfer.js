// v137.9 خواسته صاحب اپ، وضعیت رسید از رزرو مبلغ جداست. تأیید و عکس به همان ردیف وصل می‌شوند.
function trManual(p){return p?.m==='nm'&&!p.del&&pAmt(p)!==0}
function trApproved(p){
  return !!p.okAt&&(p.okAmount==null||p.okAmount===pAmt(p)&&p.okName===p.cuName)
}
function trStamp(p,at,by){
  if(!at){delete p.okAt;delete p.okBy;delete p.okAmount;delete p.okName;return}
  p.okAt=at;p.okBy=by;
  if(trManual(p)){p.okAmount=pAmt(p);p.okName=p.cuName}
}
function trAttr(c,t,p){
  return ' data-cu="'+esc(c.id)+'" data-k="v'+esc(t.id)+'.'+t.pays.indexOf(p)+'" data-amount="'+pAmt(p)+'"'
}
function trLink(e,z){
  return ' data-e="'+esc(e.id)+'" data-sid="'+esc(z.id)+'" data-amount="'+Number(z.amount)+'"'
}
function trSettlement(p){
  if(p?.m!=='wd'||!p.wk)return null;
  const e=entries.find(x=>!x.del&&String(x.id)===String(p.entId));
  const z=e?.settles?.find(s=>!s.del&&'wds'+e.id+'.'+s.id===p.wk&&+s.amount===-pAmt(p));
  return z?{e,z}:null
}
// v138.8 خواسته صاحب اپ، عکس فقط روی ردیف مبدأ ذخیره می‌شود. در سند مقابل پیوند و هر دو مجوز را بررسی کن.
function trReceiptRef(d){
  const draft=d.k?.startsWith('s');
  const [tx,i]=draft?[null,+d.k.slice(1)]:String(d.k).slice(1).split('.');
  const c=draft?svCu():custs.find(x=>!x.del&&String(x.id)===String(d.cu));
  if(!c||!can('debt')||!cuSeen(c))return null;
  const t=draft?sv:c.txs?.find(x=>!x.del&&String(x.id)===tx),p=t?.pays?.[i];
  if(!p||p.del||d.amount!=null&&+d.amount!==pAmt(p))return null;
  if(d.cw==='1'){
    if(!cwRole(p,c))return null;
    if(p.m==='cust')return {c,t,p,draft};
    if(draft||!t.lk||String(p.cuId)!==String(t.lk.cu))return null;
    const owner=custs.find(x=>!x.del&&String(x.id)===String(t.lk.cu));
    if(!owner||!cuSeen(owner))return null;
    const source=owner.txs?.find(x=>!x.del&&String(x.id)===String(t.lk.tx));
    const orig=source&&cwOriginal(source,t,c.id,false);
    if(!orig||!cwRole(orig,owner)||pAmt(orig)!==-pAmt(p))return null;
    return {c:owner,t:source,p:orig,draft:false}
  }
  if(!trManual(p))return null;
  return {c,t,p,draft}
}
function trPair(d){
  const e=entries.find(x=>!x.del&&String(x.id)===String(d.e));
  const z=e?.settles?.find(x=>!x.del&&String(x.id)===String(d.sid));
  if(!z||+z.amount!==+d.amount||!can('edit')&&!can('debt'))return null;
  const t=pyInvoice(z),p=pySource(t,e.id,z.id);
  if(z.byInv&&(!p||pAmt(p)!==+z.amount||p.del))return null;
  return {e,z,p,t}
}
// v137.9 خواسته صاحب اپ، تأیید صریح شامل مبلغ و مانده و تصویر رسید است.
function trAsk(name,amount,rest,keys,go,photo){
  if(photo)keys=[photo];
  const info=rest==null?'':`<div class="trBalance">ماندهٔ پیش از حواله <b>${fmt(rest+amount)}</b></div>
    <div class="trBalance">ماندهٔ پس از حواله <b>${fmt(rest)}</b></div>`;
  const panel=askWarn({kind:'info',t:'تأیید حواله',sub:esc(name),ok:'بازگشت',goMain:true,goT:'تأیید نهایی حواله',go,
    h:`<div class="trBalance">مبلغ حواله <b>${fmt(amount)} تومان</b></div>${info}
    <small>${keys.length?fmt(keys.length)+' عکس پیوست شده':'بدون عکس'}</small>${keys.length?'<img class="trProof" hidden alt="رسید حواله">':''}`});
  const img=panel?.querySelector('.trProof');
  if(img)(photo?Promise.resolve(photo):imgGet(keys[0])).then(src=>{if(src&&img.isConnected){img.src=src;img.hidden=false}}).catch(()=>{})
}
function trRefresh(){
  memoClear();cuWPRe();wdSync();memoClear();
  if(cur==='sell')svRe();else pyRe()
}
const trChanged=()=>toast('حواله تغییر کرده است. مبلغ و رسید را دوباره بررسی کنید',true);
// v138.7 خواسته صاحب اپ، پس از تأیید موفق فقط رسید همان حواله جای تیک باز شود.
function trRevealReceipt(d,previousY){
  if(cur!=='inv'&&!(cur==='sell'&&d.k?.startsWith('s')))return;
  const photo=Array.from(document.querySelectorAll('#view .d6r [data-act="trPhoto"]')).find(el=>{
    const a=el.dataset;
    if(d.bankEntry!=null)return a.bankEntry===String(d.bankEntry)&&a.cu===String(d.cu);
    return d.sid!=null?a.e===String(d.e)&&a.sid===String(d.sid):a.k===d.k&&a.cu===String(d.cu)
  });
  const button=photo?.closest('.d6r')?.querySelector('.trLine > :is([data-act="trPhoto"],[data-act="rowPhS"])');
  if(!button)return;
  // هنگام ساخت دوبارهٔ سند، تا بارگیری تصویر ممکن است ارتفاع صفحه در آیفون لحظه‌ای کم شود.
  const view=$('view');
  if(view&&previousY>view.scrollTop){
    const clamped=view.scrollTop;
    const restore=()=>{
      if(button.isConnected&&cur==='inv'&&view.scrollTop===clamped)view.scrollTop=previousY
    };
    requestAnimationFrame(()=>{restore();requestAnimationFrame(restore)})
  }
  if(!button.animate||RM())return;
  const tick=document.createElement('span');
  tick.className='trReveal';tick.innerHTML=DOC_TICK;tick.setAttribute('aria-hidden','true');
  button.append(tick);
  button.animate([{transform:'scale(1)'},{transform:'scale(.82)',offset:.28},{transform:'scale(1.06)',offset:.72},{transform:'scale(1)'}],{duration:420,easing:'ease-in-out'});
  const flip=tick.animate([{transform:'rotateY(0)',opacity:1},{transform:'rotateY(88deg)',opacity:0}],{duration:280,easing:'ease-in',fill:'forwards'});
  flip.onfinish=flip.oncancel=()=>tick.remove()
}
function trManualRef(d){return d.cw?null:trReceiptRef(d)}
function trConfirmManual(d){
  const ref=trManualRef(d);if(!ref)return trChanged();
  const {p,c,t,draft}=ref;
  if(trApproved(p))return;
  const sig=JSON.stringify(p),id=draft?t.edit?.no:t.no;
  const e=wdRoots().find(x=>String(x.wd.cu)===String(c.id)&&String(x.wd.no)===String(id)&&x.splitOf==null);
  const match=draft&&t.edit?wdManualCandidate(c,c.txs.find(x=>!x.del&&x.id===t.edit.tx)):null;
  trAsk(p.cuName||cuName(c),Math.abs(pAmt(p)),match?wdManualNet(match):!draft&&e&&pAmt(p)<0?depNet(e):null,xrPh(p),()=>{
    const now=trManualRef(d);
    if(now?.p!==p||now.t!==t||JSON.stringify(p)!==sig||!dpOkCan()||draft&&svConflict(c))return trChanged();
    trStamp(p,ns(),who());
    if(draft)svKeep();
    else{
      c.lastAt=ns();saveCu();
      logA('edit','تأیید حوالهٔ دستی',cuName(c)+' · '+fmt(Math.abs(pAmt(p))),{cu:c.id,tx:t.id})
    }
    const previousY=$('view')?.scrollTop;trRefresh();trRevealReceipt(d,previousY);toast('حواله تأیید شد')
  })
}
function trConfirmPair(d){
  const ref=trPair(d);if(!ref)return trChanged();
  const {e,z,p}=ref;if(z.st!=='wait')return;
  const sig=JSON.stringify([z,p]);
  trAsk(z.name||fullName(e),+z.amount,depNet(e),stImgs(z),()=>{
    const live=trPair(d);
    if(live?.z!==z||live.e!==e||live.p!==p||JSON.stringify([z,p])!==sig||!dpOkCan())return trChanged();
    const previousY=$('view')?.scrollTop;trSetPair(live,true);trRevealReceipt(d,previousY)
  })
}
function trSetPair({e,z,p},ok){
  const at=ns(),by=who();
  if(ok){z.st='ok';z.okAt=at;z.okBy=by;if(z.cuId&&!z.txId)stlTx(e,z)}
  else{z.st='wait';delete z.okAt;delete z.okBy;stlUntx(z)}
  if(p){
    trStamp(p,ok?at:null,by);
    const c=custs.find(x=>String(x.id)===String(z.byInv.cu));if(c)c.lastAt=at;
    saveCu()
  }
  e.updatedAt=at;e.updatedBy=by;stlSync(e);saveE();
  logA('edit',ok?'تأیید حواله':'لغو تأیید حواله',fullName(e)+' ← '+z.name+' | '+fmt(z.amount),{ids:[e.id],cu:z.byInv?.cu,tx:z.byInv?.tx});
  trRefresh();toast(ok?'حواله تأیید شد':'حواله در انتظار تأیید است')
}
ACT.trOk=d=>d.sid!=null?trConfirmPair(d):trConfirmManual(d);
// v137.9 خواسته صاحب اپ، در ردیف بدون عکس هم دوربین و گالری فعال است.
function trPhotoButton(attrs,keys,label,inDocument=false){
  // v138.1 خواسته صاحب اپ، در پرداخت‌های سند جای خالی رسید فقط یک علامت افزودن دارد.
  if(inDocument&&!keys.length)return `<button type="button" class="py7c" data-act="trPhoto"${attrs} aria-label="افزودن عکس ${esc(label)}">${ic('plus')}</button>`
  return `<button type="button" class="py7c${keys.length?' on':''}" data-act="trPhoto"${attrs} aria-label="${keys.length?'رسید':'افزودن عکس'} ${esc(label)}">${ic('cam')}<em>${keys.length?fmt(keys.length):'+'}</em></button>`
}
function trOkButton(attrs,wait){
  // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، تیک کنار ردیف و بدون نوار زیر حواله.
  return wait&&dpOkCan()?trReceiptTick('trOk',attrs):''
}
ACT.trPhoto=d=>{
  // v138.8 خواسته صاحب اپ، در سند تأییدشده مستقیماً گالری همان ردیف بانکی باز شود.
  if(d.bankEntry!=null){
    const {c,t}=cur==='inv'&&invGet()||{},q=wdReceiptItem(d.bankEntry,d.amount,c);
    if(!q||String(c.id)!==d.cu||String(q.b.id)!==d.bank||!t?.pays?.some(p=>p.m==='wd'&&!p.w&&p.wk==='wd'+d.bankEntry&&pAmt(p)===+d.amount))return trChanged();
    return ACT.galIt({id:d.bankEntry})
  }
  if(d.sid!=null){
    const R=trPair(d);if(!R)return trChanged();
    return openGal({k:'st',eid:R.e.id,sid:R.z.id})
  }
  const ref=trReceiptRef(d);if(!ref)return trChanged();
  openGal({k:'manual',d:{...d},p:ref.p})
};
function trGallery(){
  const ref=trReceiptRef(GAL.d);
  if(!ref||ref.p!==GAL.p)return null;
  const {p,c,t,draft}=ref;
  return {keys:xrPh(p),ed:can('debt'),pre:'xr',set:K=>{
    p.imgs=K.slice();p.img=K[0]||'';
    if(draft)svKeep();else{c.lastAt=ns();saveCu()}
  },meta:{name:p.cuName||'حوالهٔ دستی',holder:cuName(c),amount:Math.abs(pAmt(p)),tn:p.tn||'',date:t.date,kind:'rc'}}
}
// v137.9 خواسته صاحب اپ، ردیف کاملاً دستی در جزئیات باز می‌شود و به صف بانک برنمی‌گردد.
function trClosed(id){
  const hit=_wdCovered.get(String(id));
  // v138.2 خواسته صاحب اپ، پرداخت نقدی یک حوالهٔ دستی نیست.
  if(!hit||hit.cashClosed||hit.left!==0||!cuSeen(hit.c))return null;
  return {...hit.e,total:0,settled:0,amount:0,full:true,level:0,issues:[],manualOnly:true}
}
// واریزی‌های قدیمی با مبلغ خالص هم حوالهٔ سند را در فهرست نشان می‌دهند.
function trManualDoc(e){
  // v138.2 خواسته صاحب اپ، ردیف نقدی تسویه‌شده در فهرست حواله‌ها نیاید.
  const h=wdCoverageOf(e);if(h)return h.cashClosed?null:h;
  if(!e.wd||e.splitOf!=null)return null;
  const d=depDoc(e);
  if(!d||!cuSeen(d.c)||d.t.draft||d.t.review||!d.t.pays?.some(p=>trManual(p)&&pAmt(p)<0))return null;
  const {c,t}=d,covered=t.pays.reduce((s,p)=>trManual(p)&&pAmt(p)<0?s-pAmt(p):s,0);
  const raw=entries.find(x=>x.id===e.id&&!x.del);
  if(!raw||+raw.amount!==txD({...t,pays:t.pays.filter(p=>p.m!=='wd')}).r||
    wdRoots().filter(x=>x.splitOf==null&&String(x.wd.cu)===String(c.id)&&String(x.wd.no)===String(t.no)).length!==1)return null;
  return {e:raw,c,t,covered}
}
function trPending(x){
  const h=trManualDoc(x);
  return x.settles?.some(z=>z.st==='wait')||h?.t.pays.some(p=>trManual(p)&&pAmt(p)<0&&!trApproved(p))
}
// v137.9 خواسته صاحب اپ، محاسبهٔ فهرست محلی تا زمان ثبت، بدون تغییر سند یا صف بانک
// نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، وضعیت تأیید پیش‌نویس از خود ردیف‌ها و بدون ثبت واریز خوانده شود.
function trDraftAmounts(doc){
  const sums=new Map();
  if(!doc?.pays?.length)return sums;
  const c=custs.find(x=>!x.del&&x.id===doc.cuId);
  if(!c||!cuSeen(c))return sums;
  const old=doc.edit&&c.txs.find(t=>!t.del&&t.id===doc.edit.tx);
  if(doc.edit&&(!old||doc.edit.source&&doc.edit.source!==svEditSource(old)))return sums;
  const roots=old?wdRoots().filter(e=>e.splitOf==null&&e.wd.cu===c.id&&e.wd.no===old.no):[];
  const add=(p,sign)=>{
    const nm=trManual(p)&&pAmt(p)<0,amt=pAmt(p);
    const from=p.m==='cust'&&amt<0&&rsBk(p,c);
    const id=(nm||from)&&roots.length===1?roots[0].id:p.m==='dep'&&amt>0?p.entId:null;
    if(id==null)return;
    const row=sums.get(id)||{id,amount:0,manual:nm,name:nm?p.cuName:cuName(from||c)};
    row.amount+=sign*Math.abs(amt);
    if(sign>0)row.approved=row.approved!==false&&!p.wt&&trApproved(p);
    if(sign>0&&(nm||from)){row.name=nm?p.cuName:cuName(from);row.manual=nm}
    sums.set(id,row)
  };
  for(const p of old?.pays||[])add(p,-1);
  for(const p of doc.pays)add(p,1);
  for(const [id,r] of sums)if(r.amount<=0)sums.delete(id);
  return sums
}
function trDraftList(){
  const rows=new Map(),seen=new Set();
  for(const doc of [sv||draftLS.get('m_svd',null),...svtL()]){
    if(!doc||doc.tk&&seen.has(doc.tk))continue;
    if(doc.tk)seen.add(doc.tk);
    for(const [id,r] of trDraftAmounts(doc)){
      const prev=rows.get(id);
      rows.set(id,{...r,approved:!!r.approved&&prev?.approved!==false,amount:r.amount+(prev?.amount||0)})
    }
  }
  return rows
}
// فقط برای نمایش در لیست، مبالغ ثبت‌شده و سند بانک بدون تغییر می‌مانند.
function trProject(r,drafts){
  const p=drafts.get(r.id);
  if(!p||r.full||r.sentBid!=null||!(p.amount>0&&p.amount<=r.amount))return r;
  const amount=r.amount-p.amount,z={name:p.name,amount:p.amount,st:'wait',manual:p.manual,local:true};
  return {...r,amount,full:amount===0,settled:r.settled+p.amount,stlW:[...r.stlW,z],settles:[...(r.settles||[]),z]}
}
function trLiveHTML(e,amount,before,name,manual,form=false,approved=false){
  if(!e||!Number.isSafeInteger(amount)||amount<=0||amount>before)return '';
  const line=(n,a,w=false)=>`<div class="trLiveLine${w?' wait':''}"><span>${esc(n)}</span><b>${fmt(a)}</b></div>`;
  const prior=(e.settles||[]).map(z=>line(z.name||'پرداخت قبلی',z.amount,z.st==='wait')).join('');
  const doc=trManualDoc(e);
  const old=doc&&cuSeen(doc.c)?doc.t.pays.filter(p=>trManual(p)&&pAmt(p)<0).map(p=>line(p.cuName,-pAmt(p),!trApproved(p))).join(''):'';
  return `<details class="trLive"><summary>${ic('list')}لیست واریز · مانده بانک<b>${fmt(before-amount)}</b>${ic('chev')}</summary>
    <div class="trMini">پرداخت این واریزی · ${esc(fullName(e))} · تومان</div>
    ${line((manual?'دستی':'سیستمی')+' · '+name,amount,!approved)}
    <div class="trMini">${approved?'تأیید شد':'در انتظار تأیید'} · پیش‌نویس</div>${old}${prior}
    ${line('ماندهٔ پیش از حواله',before)}${line('برای بانک',before-amount)}
    ${form?`<div class="trButtons"><button type="button" class="trOk" data-act="trApproveForm">${ic('check')}تأیید حواله</button><button type="button" class="trOk trCancel" data-act="close">انصراف</button></div>`:''}</details>`
}
function trLiveUpdate(box,html){
  if(!box)return;
  const open=box.querySelector('details')?.open;
  box.innerHTML=html;
  if(open&&box.firstElementChild)box.firstElementChild.open=true
}
function trCheckoutLive(){
  const box=$('trCheckout');
  if(!box||!sv||!CK?.sel)return;
  const s=CK.sel,a=+CK.amount,doc=svCu(),pending=trDraftAmounts(sv);
  let rows=[];
  if(CK.m==='cust'&&(s.k==='nm'||s.k==='cu')&&sv.edit){
    const hits=wdRoots().filter(e=>e.splitOf==null&&e.wd.cu===doc?.id&&e.wd.no===sv.edit.no);
    if(hits.length===1)rows=[{entId:hits[0].id,amount:a}]
  }else if(CK.m==='dep'&&s.k!=='nm'){
    const c=s.k==='cu'&&CU().find(x=>String(x.id)===String(s.id));
    rows=c?oweSplit(c,a).R.filter(p=>p.m==='dep'):[{entId:s.id,amount:a}]
  }
  trLiveUpdate(box,rows.map(r=>{
    const e=entries.find(x=>!x.del&&String(x.id)===String(r.entId));
    if(!e)return '';
    const before=depNet(e)-(pending.get(e.id)?.amount||0);
    if(!a&&before>0)return `<div class="trBefore">ماندهٔ پیش از حواله <b>${fmt(before)} تومان</b></div>`;
    return trLiveHTML(e,+r.amount,before,s.n||cuName(doc),s.k==='nm',false,ckReceiptOK())
  }).join(''))
}
// تأیید نهایی در فرم مبلغ فقط همان فرم و همان مبلغ را ثبت می‌کند.
ACT.trApproveForm=()=>{
  const panel=PX,s=panel?.sel;
  if(!s||panel.busy||panel.loading||!dpOkCan()||!['cu','manual'].includes(s.k))return;
  pxRead();
  const a=panel.amount,r=pxRest(),photo=panel.imgD,ref=entRow(),payer=pxSel();
  if(!payer||!a||a>r||!ref)return;
  trAsk(payer.name,a,r-a,[],()=>{
    if(PX!==panel||s!==PX.sel||!$('pxA')||cur!=='ent'||entRow()?.id!==ref.id||!dpOkCan())return trChanged();
    pxRead();
    if(panel.amount!==a||panel.imgD!==photo||pxRest()!==r||pxSel()?.name!==payer.name)return trChanged();
    ACT.pxSave({review:panel})
  },photo)
};

// نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، وضعیت و تیک حواله در تسویه، ردیف سند و لیست با یک ظاهر مشترک.
function trReceiptText(wait,by){
  return wait?'در انتظار تأیید':'تأیید شد'+(by?' · '+esc(by):'')
}
function trReceiptBadge(wait,by,full=false){
  return `<span class="trBadge ${wait?'pending':'done'}" title="${trReceiptText(wait,by)}">${ic(wait?'clock':'check')}${wait?(full?'منتظر تأیید':'منتظر'):'تأیید شد'}</span>`
}
function trReceiptTick(act,attrs,label='تأیید رسیدن حواله'){
  return `<button type="button" class="sthok trTick" data-act="${act}" ${attrs} title="${esc(label)}" aria-label="${esc(label)}">${DOC_TICK}</button>`
}
