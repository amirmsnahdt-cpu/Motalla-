'use strict';
// v135.4 خواسته صاحب اپ، سند مقابل بانکی در همان تراکنشِ ثبت مشتری ساخته شود.
// فقط بانک‌های بسته را سرور تکمیل می‌کند. مسیر عادی همچنان lnkMirror و posDaySync است.
const tehran=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'});
const day=ts=>Number.isFinite(Date.parse(ts))?tehran.format(new Date(ts)):'';
const same=(a,b)=>String(a)===String(b);
function payments(c){
  const map=new Map();
  if(!c||c.del||c.sys||!Array.isArray(c.txs))return map;
  for(const t of c.txs){
    if(!t||t.del||t.type!=='inv'||t.draft||t.lk||t.pd||t.bl||t.bd||!Array.isArray(t.pays))continue;
    for(const p of t.pays){
      if(!p?.bk||!['pos','hav'].includes(p.m))continue;
      const key=String(p.cuId);
      if(!map.has(key))map.set(key,[]);
      map.get(key).push({tx:t.id,no:t.no,date:t.date,at:t.at,at0:t.at0,edOf:t.edOf,p});
    }
  }
  return map;
}
const denied='اجازهٔ تسویه با این بانک را ندارید. حساب را دوباره انتخاب کنید';
const invalid='مشخصات تسویهٔ بانکی تغییر کرده است. مبلغ و بانک را دوباره بررسی کنید';
module.exports=function settlementBatch({user,P,maySettle,blocked,now,eq,load,write,maxNo}){
  const pending=new Map(), requested=new WeakMap();
  const restricted=blocked({grp:'بانک',id:''});
  const byTx=rows=>{
    const groups=new Map();
    for(const row of rows){
      const key=String(row.tx);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(row);
    }
    return groups;
  };
  // نشان مسیر ارسال جزو دادهٔ مالی نیست. پیش از مقایسهٔ نسخه‌ها آن را جدا می‌کنیم
  // تا اگر پاسخ گوشی نرسید، ارسال دوبارهٔ همان سند تعارض کاذب نسازد.
  function prepare(changes){
    for(const ch of changes){
      if(ch?.coll!=='custs')continue;
      const ids=new Set();
      for(const doc of [ch.data,ch.base]){
        if(!Array.isArray(doc?.txs))continue;
        for(const t of doc.txs)if(Array.isArray(t?.pays))for(const p of t.pays)if(p?.settleOnly){
          if(doc===ch.data)ids.add(String(p.cuId));
          delete p.settleOnly;
        }
      }
      if(ids.size)requested.set(ch,ids);
    }
  }
  function plan(before,after,ch){
    const flagged=requested.get(ch);
    if(!restricted&&!flagged||!before?.txs&&!after?.txs)return;
    const c=after||before,old=payments(before),next=payments(after),work=[];
    for(const id of new Set([...old.keys(),...next.keys()])){
      // فقط سندهایی که پرداختشان عوض شده است. پرداخت‌های قدیمی همان مشتری دست‌نخورده بمانند.
      const was=byTx(old.get(id)||[]),is=byTx(next.get(id)||[]);
      const prev=[],rows=[];
      for(const key of new Set([...was.keys(),...is.keys()])){
        const a=was.get(key)||[],b=is.get(key)||[];
        if(!eq(a,b)){prev.push(...a);rows.push(...b)}
      }
      if(!prev.length&&!rows.length)continue;
      const bank=pending.get(id)||load(id);
      // در صورت لغو مجوز یا تغییر گروه حین کار، مقصد جدید خودکار انتخاب نشود.
      if(!blocked(bank)){
        if(flagged?.has(id)&&rows.length)return invalid;
        continue;
      }
      if((!maySettle&&(rows.length||!P.has('docDel')&&!P.has('del')))||bank.grp!=='بانک'||bank.del||c.id==null||same(c.id,id)||!Array.isArray(bank.txs))return denied;
      const prior=new Set((Array.isArray(before?.txs)?before.txs:[]).map(t=>String(t?.id)));
      const links=new Set();
      for(const row of rows){
        const {tx,no,date,p,edOf}=row;
        if(!prev.some(r=>eq(r,row))){
          const editing=prior.has(String(tx))||edOf!=null&&prior.has(String(edOf));
          if(!P.has(editing?'docEd':'doc'))return denied;
        }
        if(tx==null||!no||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isSafeInteger(p.amount)||!p.amount||
           p.m==='pos'&&p.amount<0||p.cuName!==bank.name&&!prev.some(r=>same(r.tx,tx)&&eq(r.p,p)))return invalid;
        if(p.m==='hav'){
          const key=String(p.xfId);
          if(!p.xfId||links.has(key)||bank.txs.some(t=>same(t.id,key)&&(!same(t.lk?.cu,c.id)||!same(t.lk?.tx,tx))))return invalid;
          links.add(key);
        }
      }
      if(!P.has('docEd')&&!P.has('docDel')&&!P.has('del')&&prev.some(r=>!rows.some(n=>eq(r,n))))return denied;
      work.push({id,bank,prev,rows});
    }
    // اعتبارسنجی همهٔ مقصدها پیش از تغییر اولین بانک
    for(const {id,bank,prev,rows} of work){
      reconcile(bank,c,prev,rows,user,now);
      pending.set(id,bank);
    }
  }
  function commit(){
    let number;
    for(const bank of pending.values()){
      for(const t of bank.txs)if(t.pd&&t.no===null){number??=maxNo();t.no=++number}
      bank.lastAt=now;
      write(bank);
    }
  }
  return {prepare,plan,commit};
};

function reconcile(bank,c,prev,rows,user,now){
  const txs=bank.txs,retire=t=>Object.assign(t,{del:true,delAt:now,delBy:'خودکار'});
  const invoice=(id,date,no,extra)=>{
    const cn=1+txs.reduce((n,t)=>t.type==='inv'?Math.max(n,Number(t.cn)||0):n,txs.filter(t=>t.type==='inv'&&t.cn==null&&!t.edOf).length);
    const t={id,type:'inv',dk:'in',no,date,rate:0,mz:0,items:[],xr:[],tax:false,disc:0,sub:0,total:0,
      pays:[],note:'',at:now,by:user.name,cn,...extra};
    txs.push(t);
    return t;
  };
  const revive=t=>{if(t.del){t.del=false;delete t.delAt;delete t.delBy;delete t.delSrc}};
  const affected=new Set([...prev,...rows].map(r=>String(r.tx)));
  const oldLinks=new Set(prev.filter(r=>r.p.m==='hav').map(r=>String(r.p.xfId)));
  const keep=new Set(rows.filter(r=>r.p.m==='hav').map(r=>String(r.p.xfId)));
  const days=new Map();
  for(const {p,tx,no,date,at,at0} of rows){
    const link={m:'lnk',lm:p.m,amount:-p.amount,cuId:c.id,cuName:c.name||'',...(p.pat?{pat:p.pat,pby:p.pby}:{})};
    if(p.m==='hav'){
      const t=txs.find(x=>same(x.id,p.xfId))||invoice(p.xfId,date,no,{lk:{cu:c.id,tx},at:at||now});
      revive(t);
      t.no=no;t.date=date;t.dk=p.amount>0?'out':'in';
      t.pays=[{...link,...(p.why?{why:p.why}:{}),...(p.tn?{tn:p.tn}:{}),...(p.wt?{wt:1}:{}),...(p.okAt?{okAt:p.okAt,okBy:p.okBy}:{})}];
    }else{
      const paid=day(p.pat),key=paid>day(at0||at||now)&&paid>date?paid:date;
      if(!days.has(key))days.set(key,[]);
      days.get(key).push({...link,lcu:c.id,ltx:tx,no,...(Array.isArray(p.imgs)&&p.imgs.length?{imgs:p.imgs,img:p.imgs[0]}:{})});
    }
  }
  // ردیف‌های سایر مشتریان در کارتخوان روز دست‌نخورده می‌مانند.
  for(const t of txs){
    if(t.del)continue;
    if(same(t.lk?.cu,c.id)&&affected.has(String(t.lk.tx))&&oldLinks.has(String(t.id))&&!keep.has(String(t.id)))retire(t);
    if(!t.pd)continue;
    const rest=t.pays.filter(p=>!same(p.lcu,c.id)||!affected.has(String(p.ltx)));
    if(rest.length===t.pays.length&&!days.has(t.pd))continue;
    t.pays=rest.concat(days.get(t.pd)||[]);days.delete(t.pd);
    t.edAt=now;
    if(!t.pays.length)retire(t);
  }
  for(const [key,pays] of days){
    let id=Date.now()*1000+Math.floor(Math.random()*1000);
    while(txs.some(t=>same(t.id,id)))id++;
    const t=txs.findLast(x=>x.del&&x.pd===key&&x.delBy==='خودکار')||
      invoice(id,key,null,{pd:key,at:key+'T23:00:00.000Z',by:'خودکار'});
    revive(t);t.pays=pays;
  }
}
