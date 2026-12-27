/* ============ v124.2 «حواله به مشتری»: تأیید روی خود ردیف سند (بدون باز کردن) ============
   صاحب اپ (عکس ردیف «حواله · محسن تقوی…» و صفحه واریزی): «دکمه‌ای برای تأیید واریزی باید داشته باشد که تأیید بخورد، وگرنه باید بروم توی واریزی تا تأیید بزنم».
   تا حالا نوار تأیید (dpOkH / cwOk) فقط بعد از باز کردن ردیف دیده می‌شد. حالا زیر عنوان ردیف بسته، کنار ساعت ثبت، یک برچسب:
   زرد «در انتظار تأیید · تأیید» (زدن = همان تأیید رسیدن حواله: ACT.dpOk برای حواله به واریزی، ACT.cwOk برای حواله مشتری به مشتری؛
   در سند بازِ ثبت‌نشده، حواله مشتری به مشتری همان‌جا okAt می‌گیرد و با ثبت سند تأییدشده می‌نشیند) یا سبز «تأیید شد». */
/* حواله مشتری به مشتریِ سند باز: با ثبت سند «در انتظار تأیید» می‌شود؟ (همان شرط cwMark) */
function cwWill(p,c){if(!c||p.m!=='cust'||p.bk||p.okAt)return false;const Y=custs.find(z=>String(z.id)===String(p.cuId));if(!Y||Y.grp==='بانک'||c.grp==='بانک')return false;
  if(sv&&sv.edit){const O=(c.txs||[]).find(t=>String(t.id)===String(sv.edit.tx)),o=cwPrior(O,p);if(o)return !!o.wt}return true}
/* k = 's'+i (سند باز) | 'v'+txId+'.'+pi (سند ثبت‌شده) */
// v138.5 خواسته صاحب اپ، نوار زیر حوالهٔ ثبت‌شده در سرتیتر جا بگیرد و نام تأییدکننده در جزئیات بماند.
function trRowState(wait,by,act,attrs,photo='',allowed=true){
  const detail=trReceiptText(wait,by);
  return {
    badge:trReceiptBadge(wait,by),
    action:wait&&allowed&&dpOkCan()?trReceiptTick(act,attrs):'',
    info:`<div class="trInfo ${wait?'pending':'done'}">${ic(wait?'clock':'check')}${detail}</div>`,
    photo
  }
}
function pyOkP(p,k,c){if(!p)return '';const s=String(k||'')[0]==='s';let st='',by=p.okBy;
  // v137.9 خواسته صاحب اپ، وضعیت مشترک در سند مبدأ، سند مقصد و فهرست
  // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ. پس از تأیید، نشان روی ردیف پرداخت نهایی بماند.
  if(p.m==='wd'&&/^wd[0-9]+$/.test(p.wk)&&!p.w){
    // v138.8 خواسته صاحب اپ، رسید واریز بانک از همان ردیف لیست در سند باز شود.
    const id=p.wk.slice(2),q=!s&&wdReceiptItem(id,pAmt(p),c);
    const photo=q?rowTool('trPhoto','cam','رسید واریز بانک',`data-bank-entry="${esc(id)}" data-amount="${pAmt(p)}" data-cu="${esc(c.id)}" data-bank="${esc(q.b.id)}"`):'';
    return trRowState(false,p.okBy,'','',photo)
  }
  const pair=trSettlement(p);
  if(pair||trManual(p)){
    const {e,z}=pair||{},wait=z?z.st==='wait':!trApproved(p);
    const attr=z?trLink(e,z):' data-k="'+esc(k)+'" data-cu="'+esc(c.id)+'" data-amount="'+pAmt(p)+'"';
    const name=z?z.okBy:p.okBy;
    // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، در پیش‌نویس و سند، یک وضعیت و یک تیک کنار خود حواله.
    return trRowState(wait,name,'trOk',attr,!s&&can('debt')?rowTool('trPhoto','cam','رسید حواله',attr):'',!!z||can('debt')&&cuSeen(c))
  }
  if(p.m==='dep'){const tx=s?(sv&&sv.edit&&sv.edit.tx):String(k).slice(1).split('.')[0],{e,z}=dpStl(p,tx);if(!e)return '';if(z)by=z.okAt&&(z.okBy||z.by);if(s&&p.confirmDraft)by=p.okBy;st=z&&s&&(p.confirmDraft||pAmt(p)!==+z.amount)?(p.okAt?'k':'w'):z?(z.st==='wait'?'w':'k'):(p.okAt?'k':'w')}
  else if(cwRole(p,c)){const Y=custs.find(z=>String(z.id)===String(p.cuId));if(!Y||Y.grp==='بانک'||c.grp==='بانک')return '';st=p.wt?'w':p.okAt?'k':s&&cwWill(p,c)?'w':''}
  // v133.8 خواسته صاحب اپ، یک وضعیت برای حالت باز و بسته، نام تأییدکننده جدا از ثبت‌کننده.
  if(!st)return '';
  const a=`data-k="${esc(k)}"${c?` data-cu="${esc(c.id)}"`:''}`;
  if(p.m==='dep'){
    // v138.8 خواسته صاحب اپ، رسید تسویه از سند پرداخت‌کننده هم در دسترس باشد.
    const {e,z}=s?{}:dpStl(p,String(k).slice(1).split('.')[0]);
    const photo=z?.id!=null&&!z.del&&+z.amount===pAmt(p)&&can('edit')?rowTool('trPhoto','cam','رسید حواله',trLink(e,z)):'';
    return trRowState(st==='w',by,'pyOkGo',a,photo)
  }
  // v138.8 خواسته صاحب اپ، حوالهٔ دوطرفه هم در جای عکس تأیید شود.
  const d={k,cu:c.id,amount:pAmt(p),cw:'1'},ref=trReceiptRef(d);
  const photo=ref?rowTool('trPhoto','cam','رسید حواله',a+' data-cw="1" data-amount="'+d.amount+'"'):'';
  return {...trRowState(st==='w',by,'pyOkGo',a,photo),linkedPhotos:ref&&xrPh(ref.p)}
}
ACT.pyOkGo=d=>{if(!dpOkCan()){toast('اجازه تأیید ندارید؛ از مدیر بخواهید',true);return}const k=String(d.k||'');let p=null,c=null;
  if(k[0]==='s'){p=sv&&sv.pays[+k.slice(1)];c=typeof svCu==='function'?svCu():null}
  else if(k[0]==='v'){const [tx,pi]=k.slice(1).split('.');c=custs.find(z=>String(z.id)===String(d.cu));const t=c&&(c.txs||[]).find(z=>String(z.id)===String(tx)&&!z.del);p=t&&(t.pays||[])[+pi];
    if(p&&p.m!=='dep'){ACT.cwOk({cu:d.cu,tx,i:pi});return}}
  if(!p){toast('این ردیف پیدا نشد',true);return}if(p.m==='dep'){ACT.dpOk(d);return}
  if(!cwRole(p,c)){toast('این ردیف حواله مشتری نیست',true);return}const Y=custs.find(z=>String(z.id)===String(p.cuId)),a=Math.abs(pAmt(p));
  const doc=sv,sig=JSON.stringify(p);
  if(!doc||!Y||Y.del||!cuSeen(c)||svConflict(c))return trChanged();
  trAsk(cwReceiptLabel(c,Y,p),a,null,xrPh(p),()=>{
    if(!dpOkCan()||doc!==sv||svCu()!==c||sv.pays[+k.slice(1)]!==p||JSON.stringify(p)!==sig||svConflict(c))return trChanged();
    const previousY=$('view')?.scrollTop;
    trStamp(p,ns(),who());delete p.wt;
    if(typeof svKeep==='function')svKeep();memoClear();closeSheet();if(cur==='sell'&&typeof svRe==='function')svRe();else render();trRevealReceipt(d,previousY);toast('حواله تأیید شد ✓ · با ثبت سند تأییدشده می‌نشیند')})};
