// v140.2 خواسته صاحب اپ، محاسبات ثابت فقط تا تغییر همان فرم، داده یا دسترسی معتبرند.
// این داده‌ها فقط برای نمایش پیشنهادهاست. انتخاب و ثبت از توابع حسابداری زنده استفاده می‌کنند.
const docIndexes=new WeakMap();
function docSearchIndex(owner,kind,build){
  const payments=sv?.pays?.map(p=>[p.m,p.cuId,p.entId,pAmt(p)]);
  const gold=kind.startsWith('gold:')?sv?.xr?.map(x=>x.hv&&!x.hm?[x.cuId,xrCalc(x,sv.rate).e]:null):null;
  const key=[kind,sv,sv?.cuId,sv?.edit?.tx,sv?.rate,sv?.date,
    JSON.stringify(payments),JSON.stringify(gold),sxGet(),gacMe(),ME,ME?.role,JSON.stringify(ME?.perms),
    batches,batches.length,drafts,JSON.stringify(DVN),todayISO(),cuWaitM()];
  const last=docIndexes.get(owner);
  if(last&&key.every((v,i)=>last.key[i]===v))return last.data;
  const data=build();
  data.text=new Map();data.bank=new WeakMap();
  docIndexes.set(owner,{key,data});
  return data
}
// هر کادر فقط آخرین ورودی را رسم می‌کند. تا آن زمان انتخاب ردیف قبلی مجاز نیست.
function docSearchPaint(input,list,paint){
  if(!list)return;
  clearTimeout(input._docTimer);
  list.inert=true;
  const run=()=>{
    if(input._docPaint!==run)return;
    clearTimeout(input._docTimer);input._docPaint=null;
    try{if(input.isConnected&&list.isConnected)paint()}
    finally{list.inert=false}
  };
  input._docPaint=run;
  input._docTimer=setTimeout(run,4)
}
function docSearchWarm(data,rows,gold){
  if(data.started)return;
  data.started=true;
  let i=0,j=0;
  const owner=sv.qa,valid=docFormGuard(),index=sxGet();
  function warm(){
    if(!valid()||index!==sxGet()||docIndexes.get(owner)?.data!==data||owner.st>0)return;
    const stop=performance.now()+4;
    while(i<rows.length){
      const c=rows[i].c;
      if(!j){
        smAcc(c);
        const h=ckAccountKey(c,false,data);
        const row=ckSearchText(h.tx,data);
        row.loose??=smL(row.S);row.flat??=row.S.replace(/ /g,'')
      }
      if(gold)while(j<(c.txs||[]).length){
        const t=c.txs[j++];
        if(!t.del&&!t.draft&&!t.review&&t.date)cuTxHayC(t);
        if(performance.now()>stop)break
      }
      if(!gold||j>=(c.txs||[]).length){j=0;i++}
      if(performance.now()>stop)break
    }
    if(i<rows.length)setTimeout(warm,6)
  }
  setTimeout(warm,30)
}
