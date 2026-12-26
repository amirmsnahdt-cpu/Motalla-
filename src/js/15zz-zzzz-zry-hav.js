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
function trRowState(wait,by,act,attrs,photo=''){
  const label=wait?'در انتظار تأیید':'تأیید شد';
  const detail=label+(!wait&&by?' · '+esc(by):'');
  return {
    badge:`<span class="trBadge ${wait?'pending':'done'}" title="${detail}">${ic(wait?'clock':'check')}${wait?'منتظر':label}</span>`,
    action:wait&&dpOkCan()?rowTool(act,'check','تأیید رسیدن حواله',attrs,'primary'):'',
    info:`<div class="trInfo ${wait?'pending':'done'}">${ic(wait?'clock':'check')}${detail}</div>`,
    photo
  }
}
function pyOkP(p,k,c){if(!p)return '';const s=String(k||'')[0]==='s';let st='',by=p.okBy;
  // v137.9 خواسته صاحب اپ، وضعیت مشترک در سند مبدأ، سند مقصد و فهرست
  const pair=trSettlement(p);
  if(pair||trManual(p)){
    const {e,z}=pair||{},wait=z?z.st==='wait':!trApproved(p);
    const attr=z?trLink(e,z):' data-k="'+esc(k)+'" data-cu="'+esc(c.id)+'" data-amount="'+pAmt(p)+'"';
    const name=z?z.okBy:p.okBy;
    if(!s)return trRowState(wait,name,'trOk',attr,can('debt')?rowTool('trPhoto','cam','رسید حواله',attr):'');
    return `<div class="drState ${wait?'wait':'done'}">${ic(wait?'clock':'check')}${wait?'در انتظار تأیید':'تأیید شد'+(name?' · '+esc(name):'')}
      ${wait&&dpOkCan()?rowTool('trOk','check','تأیید رسیدن حواله',attr,'primary'):''}
      </div>`
  }
  if(p.m==='dep'){const tx=s?(sv&&sv.edit&&sv.edit.tx):String(k).slice(1).split('.')[0],{e,z}=dpStl(p,tx);if(!e)return '';if(z)by=z.okAt&&(z.okBy||z.by);if(s&&p.confirmDraft)by=p.okBy;st=z&&s&&(p.confirmDraft||pAmt(p)!==+z.amount)?(p.okAt?'k':'w'):z?(z.st==='wait'?'w':'k'):(p.okAt?'k':'w')}
  else if(cwRole(p,c)){const Y=custs.find(z=>String(z.id)===String(p.cuId));if(!Y||Y.grp==='بانک'||c.grp==='بانک')return '';st=p.wt?'w':p.okAt?'k':s&&cwWill(p,c)?'w':''}
  // v133.8 خواسته صاحب اپ، یک وضعیت برای حالت باز و بسته، نام تأییدکننده جدا از ثبت‌کننده.
  if(!st)return '';
  const a=`data-k="${esc(k)}"${c?` data-cu="${esc(c.id)}"`:''}`;
  if(!s&&p.m==='dep')return trRowState(st==='w',by,'pyOkGo',a);
  if(st==='k')return `<span class="drState done">${ic('check')}تأیید شد${by?' · '+esc(by):''}</span>`;
  return `<div class="drState wait">${ic('clock')}در انتظار تأیید${dpOkCan()?rowTool('pyOkGo','check','تأیید رسیدن حواله',a,'primary'):''}</div>`}
ACT.pyOkGo=d=>{if(!dpOkCan()){toast('اجازه تأیید ندارید؛ از مدیر بخواهید',true);return}const k=String(d.k||'');let p=null,c=null;
  if(k[0]==='s'){p=sv&&sv.pays[+k.slice(1)];c=typeof svCu==='function'?svCu():null}
  else if(k[0]==='v'){const [tx,pi]=k.slice(1).split('.');c=custs.find(z=>String(z.id)===String(d.cu));const t=c&&(c.txs||[]).find(z=>String(z.id)===String(tx)&&!z.del);p=t&&(t.pays||[])[+pi];
    if(p&&p.m!=='dep'){ACT.cwOk({cu:d.cu,tx,i:pi});return}}
  if(!p){toast('این ردیف پیدا نشد',true);return}if(p.m==='dep'){ACT.dpOk(d);return}
  if(!cwRole(p,c)){toast('این ردیف حواله مشتری نیست',true);return}const Y=custs.find(z=>String(z.id)===String(p.cuId)),a=Math.abs(pAmt(p));
  askConfirm('رسیدن حواله «'+(Y?cuName(Y):'')+'» '+(pAmt(p)<0?'به':'از')+' «'+(c?cuName(c):'')+'» به مبلغ '+fmt(a)+' تومان تأیید شود؟','تأیید رسید',()=>{p.okAt=new Date().toISOString();p.okBy=who();delete p.wt;
    if(typeof svKeep==='function')svKeep();memoClear();closeSheet();if(cur==='sell'&&typeof svRe==='function')svRe();else render();toast('حواله تأیید شد ✓ · با ثبت سند تأییدشده می‌نشیند')})};
