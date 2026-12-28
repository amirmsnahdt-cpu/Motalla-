// v137.6 خواسته صاحب اپ، تطبیق حوالهٔ قبلی با دو طرف تسویهٔ سنددار، مشترک بین گوشی و سرور
// v137.7 خواسته صاحب اپ، فقط برای بررسی امکان اولین حوالهٔ دستی، سند می‌تواند هنوز ردیف دستی نداشته باشد.
// v138.0 خواسته صاحب اپ، تخصیص بانک نباید حوالهٔ قبلی را به صف برگرداند.
// در ردیف‌های تقسیم‌شده، خرید با کل خانواده تطبیق داده می‌شود و سهم هر بخش مستقل می‌ماند.
// v139.3 خواسته صاحب اپ، نتیجهٔ تطبیق حواله برای همکار بدون ارسال سند حساب بسته.
// کلید فقط از شناسه‌ها و مبلغ موجود روی خود واریزی ساخته می‌شود.
function wdPeerKey(e,z){
  const ref=z.byInv?[String(z.byInv.cu),String(z.byInv.tx)]:['pin',String(z.cuId),String(z.txId)];
  return JSON.stringify([String(e.id),String(e.wd.cu),String(e.wd.no),String(z.id),...ref,+z.amount])
}
function wdPeerValid(sale,id,z,txs){
  if(!sale||sale.del||sale.draft||sale.review)return false;
  if(!z.byInv)return !z.manual&&z.st==='ok'&&sale.type==='pin'&&String(sale.entId)===id&&
    String(sale.stlId)===String(z.id)&&+sale.amount===+z.amount&&
    !txs.some(d=>d&&d!==sale&&!d.del&&d.type==='pin'&&String(d.entId)===id&&String(d.stlId)===String(z.id));
  if(sale.type!=='inv'||!Array.isArray(sale.pays))return false;
  const pays=sale.pays.filter(q=>q?.m==='dep'&&String(q.stlId)===String(z.id));
  return pays.length===1&&!pays[0].del&&String(pays[0].entId)===id&&+pays[0].amount===+z.amount
}
function wdMixed(e,t,findCustomer,it,firstManual=false,parts=[],readPeers=false){
  if(!e?.wd||e.closed||e.del||e.splitOf!=null||!Array.isArray(e.settles??[])||
    !t||t.del||t.type!=='inv'||String(e.wd.no)!==String(t.no)||t.auto==='dep'||t.draft||t.lk||t.pd||t.bd||t.bl||t.gc||t.review||!Array.isArray(t.pays))return null;
  let pre=-Number(t.total),manual=0,settled=0,split=0;
  if(!Number.isSafeInteger(pre)||pre<=0||!Number.isSafeInteger(+e.amount)||+e.amount<=0)return null;
  const rows=new Map(),id=String(e.id),ids=new Set([id]);
  for(const p of t.pays){
    if(!p||p.del||p.wt&&!p.okAt||!Number.isSafeInteger(+p.amount))return null;
    if(p.m==='wd'){
      if(!p.wk||rows.has(p.wk))return null;
      rows.set(p.wk,p)
    }else if(p.m==='nm'&&+p.amount<0)manual-=+p.amount;
    else pre+=+p.amount
  }
  // ردیف قطعی بانک ممکن است هنوز در مرحلهٔ همگام‌سازی روی سند ننشسته باشد.
  const bank=(r,item,n)=>{
    const key='wd'+r.id,p=rows.get(key);
    if(!item)return !p;
    if(!n||+item.amount!==n||item.id!=null&&String(item.id)!==String(r.id))return false;
    if(!p)return true;
    // v138.0 خواسته صاحب اپ، در ردیف بانکی کلید به بخش و شناسهٔ واریز به ریشهٔ همان سند اشاره می‌کند.
    if(item.st!=='ok'||String(p.entId)!==id||+p.amount!==-n||p.w)return false;
    rows.delete(key);return true
  };
  for(const {row,item} of parts){
    if(!row||row.del||row.closed||row.id==null||ids.has(String(row.id))||row.wd||String(row.splitOf)!==id||
      row.settles!=null&&(!Array.isArray(row.settles)||row.settles.length)||!Number.isSafeInteger(+row.amount)||+row.amount<=0||
      !bank(row,item,+row.amount))return null;
    ids.add(String(row.id));split+=+row.amount
  }
  const familyLeft=pre-manual,left=familyLeft-split;
  if(pre!==+e.amount+split||!Number.isSafeInteger(pre)||!Number.isSafeInteger(split)||!Number.isSafeInteger(manual)||
     (!firstManual&&manual<=0)||left<0||!left&&(parts.length||(e.settles||[]).length))return null;
  // v138.1 خواسته صاحب اپ، شناسهٔ واریز ثابت است. ماندهٔ ذخیره‌شده پیش از ویرایش فقط یک محاسبهٔ قبلی است.
  // در صورت اختلاف فقط پس از تطبیق مبلغ و تأیید حواله‌های فعلی و همهٔ پیوندهای زیر، از ماندهٔ جدید استفاده شود.
  const cached=t.wdMatch;
  if(cached){
    if(String(cached.entry)!==id||!(typeof cached.left==='number'||typeof cached.left==='string'&&/^\d+$/.test(cached.left))||
      !Number.isSafeInteger(+cached.left)||+cached.left<0)return null;
    if(+cached.left!==familyLeft){
      const current=t.pays.filter(p=>p.m==='nm'&&+p.amount<0);
      if(!current.length||current.some(p=>!p.okAt||p.okAmount!=null&&
        (p.okAmount!==+p.amount||p.okName!==p.cuName)))return null
    }
  }
  for(const z of e.settles||[]){
    if(!z?.id||z.del||!['ok','wait'].includes(z.st)||!Number.isSafeInteger(+z.amount)||+z.amount<=0)return null;
    const link=z.byInv,key='wds'+id+'.'+z.id,p=rows.get(key);
    if(!p||String(p.entId)!==id||+p.amount!==-Number(z.amount))return null;
    // v138.0 خواسته صاحب اپ، ثبت دستی روی خود واریزی باید ردیف متناظر با همان وضعیت در خرید داشته باشد.
    if(!link&&z.manual===true&&!z.cuId&&!z.txId){
      if(!!p.w!==(z.st==='wait'))return null
    }else{
      // v138.1 خواسته صاحب اپ، دریافت‌های قدیمی با شناسهٔ تسویه و واریزی ثبت شده‌اند.
      // ردیف دریافت و ردیف فاکتور، هر کدام باید با ثبت متناظر خود تطبیق پیدا کنند.
      const owner=link?link.cu:z.cuId,tx=link?link.tx:z.txId;
      if(!owner||!tx||String(owner)===String(e.wd.cu)||z.cuId&&String(z.cuId)!==String(owner))return null;
      const source=findCustomer(owner);
      if(!source||source.del||String(source.id)!==String(owner)||source.grp==='بانک'||!Array.isArray(source.txs))return null;
      if(!link&&(p.w||z.manual||z.st!=='ok'))return null;
      if(source.sys){
        if(!readPeers||source.sys!=='gacHidden'||!Array.isArray(source.gacWd)||!source.gacWd.includes(wdPeerKey(e,z)))return null;
        rows.delete(key);settled+=+z.amount;continue
      }
      const docs=source.txs.filter(d=>d&&!d.del&&String(d.id)===String(tx));
      const sale=docs[0];
      if(docs.length!==1||!wdPeerValid(sale,id,z,source.txs))return null
    }
    rows.delete(key);settled+=+z.amount
  }
  if(!Number.isSafeInteger(settled)||settled>left||!bank(e,it,left-settled)||rows.size)return null;
  return {left,net:left-settled}
}
if(typeof module!=='undefined'&&module.exports)module.exports=Object.assign(wdMixed,{peerKey:wdPeerKey,peerValid:wdPeerValid});
