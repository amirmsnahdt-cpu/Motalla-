// v137.6 خواسته صاحب اپ، تطبیق حوالهٔ قبلی با دو طرف تسویهٔ سنددار، مشترک بین گوشی و سرور
// v137.7 خواسته صاحب اپ، فقط برای بررسی امکان اولین حوالهٔ دستی، سند می‌تواند هنوز ردیف دستی نداشته باشد.
function wdMixed(e,t,findCustomer,it,firstManual=false){
  if(!e?.wd||e.closed||e.del||e.splitOf!=null||!Array.isArray(e.settles)||!e.settles.length||
    !t||t.del||t.type!=='inv'||String(e.wd.no)!==String(t.no)||t.auto==='dep'||t.draft||t.lk||t.pd||t.bd||t.bl||t.gc||t.review||!Array.isArray(t.pays))return null;
  let pre=-Number(t.total),manual=0,settled=0;
  if(!Number.isSafeInteger(pre)||pre<=0)return null;
  const rows=new Map(),id=String(e.id);
  for(const p of t.pays){
    if(!p||p.del||p.wt&&!p.okAt||!Number.isSafeInteger(+p.amount))return null;
    if(p.m==='wd'){
      if(String(p.entId)!==id||!p.wk||rows.has(p.wk))return null;
      rows.set(p.wk,+p.amount)
    }else if(p.m==='nm'&&+p.amount<0)manual-=+p.amount;
    else pre+=+p.amount
  }
  const left=pre-manual;
  if(pre!==+e.amount||!Number.isSafeInteger(pre)||!Number.isSafeInteger(manual)||(!firstManual&&manual<=0)||left<=0)return null;
  if(t.wdMatch&&(String(t.wdMatch.entry)!==id||+t.wdMatch.left!==left))return null;
  for(const z of e.settles){
    if(!z?.id||z.del||!['ok','wait'].includes(z.st)||!Number.isSafeInteger(+z.amount)||+z.amount<=0)return null;
    const link=z.byInv,key='wds'+id+'.'+z.id;
    if(!link?.cu||!link.tx||String(link.cu)===String(e.wd.cu)||z.cuId&&String(z.cuId)!==String(link.cu)||rows.get(key)!==-Number(z.amount))return null;
    const source=findCustomer(link.cu);
    if(!source||source.del||source.sys||source.grp==='بانک'||!Array.isArray(source.txs))return null;
    const docs=source.txs.filter(d=>d&&!d.del&&String(d.id)===String(link.tx));
    const sale=docs[0];
    if(docs.length!==1||sale.type!=='inv'||sale.draft||sale.review||!Array.isArray(sale.pays))return null;
    const pays=sale.pays.filter(p=>p?.m==='dep'&&String(p.stlId)===String(z.id));
    if(pays.length!==1||pays[0].del||String(pays[0].entId)!==id||+pays[0].amount!==+z.amount)return null;
    rows.delete(key);settled+=+z.amount
  }
  if(it?.st==='ok'&&rows.get('wd'+id)===-Number(it.amount)&&+it.amount===left-settled)rows.delete('wd'+id);
  if(rows.size||settled>left)return null;
  return {left,net:left-settled}
}
if(typeof module!=='undefined'&&module.exports)module.exports=wdMixed;
