/* ---- v110.5 «حساب سند» در جزئیات واریزی ----
   صاحب اپ (سند ۲۸۷۷: خرید ۱٬۰۲۹٫۷ م، حواله ۵۰ م از بانک، واریزی ۹۸۰ م): «۵۰ تومان در لیست پرداخت باید باشه برای این واریزی ۹۸۰ تومان با هر تسویه دیگه».
   واریزیِ ساخته‌شده از یک سند فقط «باقی» بدهی همان سند است؛ این کارت نشان می‌دهد این باقی چطور درآمده:
   خرید سند ± هر پرداخت/دریافت/اضافه/کسرِ همان سند (حواله، نقد، کارتخوان، حواله مشتری، تخفیف…) = مانده سند،
   و مانده سند میان واریزی‌های همان سند (این واریزی، واریزی‌های دیگر، نرفته به لیست) چطور تقسیم شده. فقط نمایش؛ هیچ عددی ذخیره نمی‌شود. */
function depAccH(x){try{if(depDocPay(x))return '';
  const e0=entries.find(z=>z.id===famRoot(x))||x;if(!e0||!e0.wd)return '';const D=depDoc(e0);if(!D)return '';const t=D.t,c=D.c;
  /* v110.8: پایه = سند بدون هیچ ردیف پرداخت. ردیف‌های «واریز» (m:'wd') که wdSync برای بخش‌های تأییدشده و تسویه‌ها می‌نویسد هم بدهی را کم می‌کنند؛
     قبلاً در پایه بودند و «خرید و کالاهای سند» بعد از هر تأیید بانک کوچک‌تر نشان داده می‌شد. مانده سند برای واریز = پایه ± پرداخت‌های غیرواریزی. */
  const base={...t,pays:[]},G=Math.round(txD(base).r||0);
  const L=(t.pays||[]).filter(p=>p.m!=='wd').map(p=>({p,v:Math.round((txD({...base,pays:[p]}).r||0)-G)})).filter(o=>o.v);
  if(!L.length)return '';const R=G+L.reduce((s,o)=>s+o.v,0);
  const W=entries.filter(z=>!z.del&&z.splitOf==null&&z.wd&&String(z.wd.cu)===String(c.id)&&String(z.wd.no)===String(t.no)),me=W.find(z=>z.id===e0.id),oth=W.filter(z=>z.id!==e0.id);
  const amM=me?wdFamAmt(me):0,amO=oth.reduce((s,z)=>s+wdFamAmt(z),0),rest=Math.max(0,R-amM-amO);
  const sg=v=>v<0?'−':'+',row=(ic,cls,t1,t2,v,s)=>`<div class="eitr dac ${cls}"><span class="ei">${ic}</span><span class="tx"><b>${t1}</b>${t2?`<small>${t2}</small>`:''}</span><b class="am">${s||''}${fmt(Math.abs(v))} <i>تومان</i></b></div>`;
  const ln=L.map(({p,v})=>{const lb=esc(String(pyLab(p,1)).replace(/ · (طلبکاریم|بدهکاریم)$/,'')),pd=v<0;return row(pd?'↗':'↘',pd?'dpd':'drc',lb,(pd?'پرداخت‌شده در همین سند':'به بدهی همین سند اضافه شد')+(p.tn?' · پیگیری '+esc(toFa(p.tn)):''),v,sg(v)+' ')}).join('');
  const dep=row('◆','dme','این واریزی',me?'واریز به حساب مشتری':'',amM)+(oth.length?row('◆','dot','واریزی‌های دیگر همین سند',toFa(oth.length)+' واریزی',amO):'')+(rest?row('!','drs','نرفته به لیست واریز','هنوز واریزی ندارد',rest):'');
  return `<div class="esec eit dacc"><b>حساب سند ${esc(toFa(String(t.no)))}</b><small class="emeta">این واریزی باقی بدهی همین سند است، بعد از تسویه‌های دیگرش</small>
  <div class="eitl">${row('◆','dby','خرید و کالاهای سند','',G)}${ln}<div class="eitr dac dsm"><span class="ei">=</span><span class="tx"><b>مانده سند برای واریز</b></span><b class="am">${fmt(R)} <i>تومان</i></b></div>${dep}</div>${rsCands(c,t).length&&rsDep(c,t)?`<button class="rsgo" data-act="rsGo" data-cu="${c.id}" data-tx="${t.id}">${ic('check')}<span>حواله‌ها تسویهٔ همین واریزی شود</span></button>`:''}</div>`}catch(err){console.warn('depAccH',err);return ''}}

/* v119.5 (صاحب اپ، عکس جزئیات واریزی: «این پرداخت و دریافت‌ها باید در قسمت زیر باشد»): وقتی این واریزی تنها واریزیِ سندش است،
   پرداخت/دریافت‌های خودِ سند (نقد، کارتخوان، حواله، تخفیف…) ردیف‌های «پرداخت این واریزی» هستند — نه کارت جدای «حساب سند».
   خرید سند = پرداخت‌های همان سند + تسویه‌ها + بخش‌های بانکی + مانده. فقط نمایش؛ هیچ عددی ذخیره نمی‌شود. */
// v137.1 خواسته صاحب اپ، سند ۴۶۴۶. پرداختی را فقط وقتی از فهرست سند کنار بگذار که خود ردیف بانکی یا تسویه‌اش در همین بخش نمایش دارد.
function depVisiblePayments(root,t){
  const listed=new Set();
  for(const z of famOf(root))listed.add('wd'+z.id);
  (root.settles||[]).forEach((z,i)=>listed.add('wds'+root.id+'.'+(z.id||i)));
  return (t.pays||[]).filter(p=>{
    if(!p||p.m!=='wd')return !!p;
    const k=String(p.wk||'');
    if(k&&listed.has(k))return false;
    if(k)listed.add(k);
    return true
  })
}
function depDocPay(x){try{const e0=entries.find(z=>z.id===famRoot(x))||x;if(!e0||!e0.wd)return null;const D=depDoc(e0);if(!D)return null;const t=D.t,c=D.c;
  const W=entries.filter(z=>!z.del&&z.splitOf==null&&z.wd&&String(z.wd.cu)===String(c.id)&&String(z.wd.no)===String(t.no));if(W.length!==1||W[0].id!==e0.id)return null;
  const base={...t,pays:[]},G=Math.round(txD(base).r||0);const L=depVisiblePayments(e0,t).map(p=>({p,v:Math.round((txD({...base,pays:[p]}).r||0)-G)})).filter(o=>o.v);
  if(!L.length)return null;return {c,t,G,L,paid:-L.reduce((s,o)=>s+o.v,0)}}catch(err){console.warn('depDocPay',err);return null}}
// v137.2 خواسته صاحب اپ، رسید و پرداخت سند با همان کارت واریزی، بدون ایجاد تسویهٔ جدید
function depRowPhotos(D,p){
  if(!D?.c||!can('debt')||!cuSeen(D.c))return [];
  if(p.m==='wd'){
    const m=/^wds(.+)\.([^.]+)$/.exec(String(p.wk||''));
    if(m){
      const e=entries.find(x=>String(x.id)===m[1]&&!x.del),z=e?.settles?.find((x,i)=>String(x.id||i)===m[2]);
      if(!z||String(e.wd?.cu)!==String(D.c.id)||String(e.wd?.no)!==String(D.t.no))return xrPh(p);
      const keys=z.byInv&&!pyInvoice(z)?stImgs(z):wdStPh(z);return keys.length?keys:xrPh(p)
    }
  }
  return [...new Set(pyPhs(p).filter(Boolean))]
}
function depInvoiceKeys(e,z,t){
  if(!t||!can('debt')||z.id==null)return [];
  const keys=(t.pays||[]).filter(p=>p?.m==='dep'&&String(p.entId)===String(e.id)&&String(p.stlId)===String(z.id)).flatMap(xrPh);
  return [...new Set(keys.filter(Boolean))]
}
function depReceipts(x,D){
  const out=rcOfEnt(x),seen=new Set(out.map(r=>r.key));
  const e=entries.find(r=>r.id===x.id)||x;
  for(const z of e.settles||[]){
    const t=pyInvoice(z);
    for(const key of depInvoiceKeys(e,z,t)){
      if(seen.has(key))continue;
      seen.add(key);
      out.push({key,name:z.name+' · '+invTitle(t),amount:z.amount,tn:z.tn||'',date:z.date,kind:'cust',docOnly:true})
    }
  }
  for(const {p,v} of D?.L||[]){
    for(const key of depRowPhotos(D,p)){
      if(seen.has(key))continue;
      seen.add(key);
      out.push({key,name:pyLab(p)+' · سند '+toFa(D.t.no),amount:Math.abs(v),tn:p.tn||'',date:D.t.date,kind:'doc',docOnly:true})
    }
  }
  return out
}
// v138.4 خواسته صاحب اپ، همهٔ پرداخت‌های ما به مشتری، از جمله نقد و کارتخوان مشتری، دیده شوند.
// جهت را از اثر واقعی ردیف روی مانده می‌گیریم. دریافت‌ها فقط از این نمایش و رسیدهایش خارج می‌شوند.
function depPayoutRows(D){
  if(!D)return null;
  const L=D.L.filter(({p,v})=>v<0&&!p.del);
  return L.length?{...D,L,paid:L.reduce((sum,o)=>sum-o.v,0)}:null
}
// v138.5 خواسته صاحب اپ، حوالهٔ در سند شمارهٔ تسویه ندارد. عمل را فقط روی همان پرداخت زنده انجام بده.
function depTransferEditable(t){
  return canAct('invEdit')&&!t.legacy&&!t.lk&&!t.bl&&!t.pd&&!t.bd&&!t.draft
}
function depTransferSwipe(row,D,p,wait){
  const r=[['depTrCopy','کپی','copy','#b8862b']],l=[];
  if(trManual(p)&&(wait?dpOkCan():can('edit')))r.unshift(wait?['depTrOk','تأیید','check','#178049']:['depTrUndo','لغو تأیید','undo','#6b7385']);
  if(depTransferEditable(D.t)){
    l.push(['depTrEdit','ویرایش','edit','#3b6fd6']);
    if(can('edit'))l.push(['depTrRemove',wait?'رد':'حذف',wait?'undo':'trash','#d23c48'])
  }
  return swW(row,{r,l,data:{e:entId,cu:D.c.id,k:'v'+D.t.id+'.'+D.t.pays.indexOf(p),amount:pAmt(p),
    name:p.cuName||'',payer:p.cuId??'',method:p.m,pat:p.pat||'',ok:p.okAt||''}})
}
function depTransferLive(d){
  if(cur!=='ent'||String(entId)!==String(d.e)||!d.k?.startsWith('v'))return;
  const e=entries.find(x=>!x.del&&String(x.id)===String(d.e)),doc=e&&depDocPay(e);
  if(!doc||!can('debt')||!cuSeen(doc.c)||String(doc.c.id)!==String(d.cu))return;
  const {c,t}=doc,p=t.pays.find((v,i)=>'v'+t.id+'.'+i===d.k);
  if(!p||p.del||p.m!==d.method||!['nm','cust'].includes(p.m)||pAmt(p)>=0||pAmt(p)!==+d.amount||
     String(p.cuName||'')!==d.name||String(p.cuId??'')!==d.payer||String(p.pat||'')!==d.pat||String(p.okAt||'')!==d.ok)return;
  if(doc.L.some(o=>o.p===p&&o.v<0))return {c,t,p,e}
}
ACT.depTrCopy=d=>{
  const ref=depTransferLive(d);if(!ref)return trChanged();
  const {p,t,e}=ref;
  const name=p.cuName||(p.m==='cust'?custs.find(x=>!x.del&&String(x.id)===String(p.cuId)&&cuSeen(x))?.name:'');
  return pyCopyPayment(e,{name,amount:Math.abs(pAmt(p)),tn:p.tn,st:trManual(p)&&!trApproved(p)?'wait':'ok'},invTitle(t))
};
ACT.depTrOk=d=>d.method==='nm'&&depTransferLive(d)&&dpOkCan()?ACT.trOk(d):trChanged();
ACT.depTrUndo=d=>{
  const ref=depTransferLive(d);
  if(!ref||!trManual(ref.p)||!can('edit')||!trApproved(ref.p))return trChanged();
  const {p,c,t}=ref,sig=JSON.stringify(p);
  askConfirm('تأیید حوالهٔ '+fmt(Math.abs(pAmt(p)))+' تومانی لغو شود؟ مبلغ در انتظار تأیید می‌ماند.','لغو تأیید',()=>{
    if(depTransferLive(d)?.p!==p||!can('edit')||JSON.stringify(p)!==sig)return trChanged();
    trStamp(p,null);c.lastAt=ns();saveCu();
    logA('edit','لغو تأیید حوالهٔ دستی',cuName(c)+' · '+fmt(Math.abs(pAmt(p))),{cu:c.id,tx:t.id});
    trRefresh();toast('حواله در انتظار تأیید است')
  })
};
// v138.5 خواسته صاحب اپ، فقط ویرایش بازشده از کشیدن حواله، بدون ذخیرهٔ نشان روی سند.
const depTransferEditors=new WeakSet();
function depTransferEdit(d,remove){
  const ref=depTransferLive(d);
  if(!ref||!depTransferEditable(ref.t)||remove&&!can('edit'))return trChanged();
  const {c,t,p}=ref,i=t.pays.indexOf(p);
  // روی پیش‌نویس باز، جای ردیف ممکن است تغییر کرده باشد.
  const prev=sv||draftLS.get('m_svd',null),same=o=>o?.edit&&String(o.edit.tx)===String(t.id);
  if(same(prev)||svtL().some(same))return toast('ویرایش این سند از قبل باز است. از بخش اسناد باز ادامه دهید',true);
  if(prev)svtKeepOld(prev);
  invOpen(c.id,t.id);ACT.invEdit();
  if(cur!=='sell'||!same(sv)||sv.cuId!==c.id||sv.pays[i]?.m!==p.m||sv.pays[i].cuId!==p.cuId||pAmt(sv.pays[i])!==pAmt(p)||sv.pays[i].cuName!==p.cuName)return trChanged();
  if(remove)ACT.svRowDel({k:'py',i});
  else{
    ACT.svPayEdit({i});
    if(sv.qa?.p?.i===i)depTransferEditors.add(sv.qa.p)
  }
}
ACT.depTrEdit=d=>depTransferEdit(d,false);
ACT.depTrRemove=d=>{
  const ref=depTransferLive(d);
  if(!ref||!depTransferEditable(ref.t)||!can('edit'))return trChanged();
  const sig=JSON.stringify(ref.p);
  askConfirm('حوالهٔ '+fmt(Math.abs(pAmt(ref.p)))+' تومانی از سند '+toFa(ref.t.no)+' برداشته شود؟ تغییر پس از ذخیرهٔ سند اعمال می‌شود.','برداشتن از سند',()=>{
    if(JSON.stringify(depTransferLive(d)?.p)!==sig)return trChanged();
    depTransferEdit(d,true)
  })
};
function depDocPayRows(D){
  return D.L.map(({p,v})=>{
    // v137.9 خواسته صاحب اپ، برای ثبت دستی حتی پیش از پیوست عکس، رسید و تأیید در دسترس باشند.
    const manual=trManual(p),M=payOnCustomerPos(p)?PM.pos:PM[p.m]||PM.cash,pd=v<0,cross=p.m==='wd'&&!!p.nm,wait=manual?!trApproved(p):p.m==='wd'&&p.w;
    const attr=manual?trAttr(D.c,D.t,p):'';
    const label=cross?'تسویه از «'+p.nm+'»':String(pyLab(p,1)).replace(/ · (طلبکاریم|بدهکاریم)$/,'');
    const sub=['سند '+toFa(String(D.t.no)),p.pat?pyAtD(p).replace(/\s\S+$/,'')+' '+hm(p.pat):'',p.tn?'پیگیری '+toFa(p.tn):''].filter(Boolean).join(' · ');
    const status=wait?'در انتظار تأیید':manual?'تأیید شد':!pd?'به بدهی اضافه شد':cross||p.rv?.t==='ok'?'تأیید شد':p.m==='adj'?'کسر شد':'پرداخت شد';
    const keys=depRowPhotos(D,p);
    // v138.1 خواسته صاحب اپ، دکمهٔ افزودن عکس همین ردیف.
    const photo=manual&&can('debt')&&cuSeen(D.c)?trPhotoButton(attr,keys,label,true):keys.length?`<button type="button" class="py7c on" data-act="rowPhS" data-ks="${esc(keys.join(','))}" data-n="${esc(label)}" aria-label="دیدن رسید ${esc(label)}">${ic('cam')}${keys.length>1?`<em>${toFa(keys.length)}</em>`:''}</button>`:'';
    const body=`<span class="py7a">${cross?esc(userInit(p.nm)):ic(M.i)}</span><span class="tx"><b>${esc(label)}</b><small>${esc(sub)}</small></span><span class="py7v"><em class="py9t ${cross?'c':'d'}">${cross?'مشتری':'در سند'}</em><b>${pd?'':'+ '}${fmt(Math.abs(v))}<i>تومان</i></b><small>${manual?trReceiptBadge(wait,p.okBy):status}</small></span>`;
    const link=can('debt')&&cuSeen(D.c);
    // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، در ردیف بدون منوی کشیدن هم تأیید در همان سطر بماند.
    const swipe=(manual||p.m==='cust')&&pd&&pAmt(p)<0&&D.G!=null;
    const check=link&&manual&&!swipe?trOkButton(attr,wait):'';
    const row=`<div class="py7r dd ${wait?'w':pd?'k':'up'}">${link?`<button type="button" class="py7b" data-act="xfInv" data-cu="${esc(D.c.id)}" data-tx="${esc(D.t.id)}">${body}</button>`:`<div class="py7b">${body}</div>`}${photo}${check}</div>`;
    if(!link)return row;
    // v138.5 خواسته صاحب اپ، تأیید حوالهٔ قابل کشیدن فقط در منوی همان ردیف باشد.
    if(swipe)return depTransferSwipe(row,D,p,wait);
    return row
  }).join('')
}
