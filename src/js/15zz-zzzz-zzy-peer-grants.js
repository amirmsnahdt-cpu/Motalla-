// v140.2 خواسته صاحب اپ، دو مجوز مستقل برای هر دارایی فقط در سند مشتری.
// مبنا ماندهٔ طرف مقابل پیش از سند است. ردیف‌های تسویهٔ هم‌جهت یک سقف مشترک دارند.
function peerGrant(key){
  return can('debt')&&can(sv?.edit?'docEd':'doc')&&can(key)&&!dkBk()
}
function peerCashExtra(c,dir,I,PW){
  if(!ckEligiblePeer(c))return '';
  const r=cuBal(c).R+cuOwnLk(c);
  if(!r)return zeroCashPeer(c,I,PW)?'zeroCash':'';
  return ((dir==='in')===(r<0))&&peerGrant('growCash')?'growCash':''
}
const goldUnits=v=>Math.round(Number(v||0)*1000);
function peerGoldBase(c){
  let g=goldUnits(cuBal(c).G);
  if(sv?.edit)for(const t of c.txs||[]){
    if(!t.del&&t.lk&&String(t.lk.tx)===String(sv.edit.tx)&&String(t.lk.cu)===String(sv.cuId))g-=goldUnits(txD(t).g)
  }
  return g
}
function peerGoldRule(c,dir,skip){
  if(!ckEligiblePeer(c)||!can('debt')||!can(sv.edit?'docEd':'doc'))return {cap:0};
  const base=peerGoldBase(c),sign=dir==='in'?1:-1;
  if(!base||base*sign<0){
    const key=base?'growGold':'zeroGold';
    return {extra:peerGrant(key)?key:'',cap:0}
  }
  let cap=Math.abs(base);
  (sv.xr||[]).forEach((x,i)=>{
    if(i!==skip&&x?.hv&&!x.hm&&x.t===dir&&String(x.cuId)===String(c.id))
      cap-=Math.abs(goldUnits(xrCalc(x,sv.rate).e))
  });
  return {cap:Math.max(0,cap)}
}
const peerGoldBlocked='برای این جهت حوالهٔ طلا ماندهٔ آزاد یا دسترسی ندارید';
function peerGoldError(x){
  const c=ghvCu(x),rule=peerGoldRule(c,x.t,x.i);
  if(rule.extra)return '';
  if(!rule.cap)return peerGoldBlocked;
  return Math.abs(goldUnits(xrCalc(x,sv.rate).e))>rule.cap?'حداکثر وزن آزاد '+wFmt(rule.cap/1000)+' گرم با عیار ۷۵۰ است':''
}
function peerReviewRows(old){
  const group=(pays,xr)=>{
    const rows=new Map();
    function add(id,amount,gold){
      const key=JSON.stringify([String(id),gold,Math.sign(amount)]);
      const item=rows.get(key)||{id:String(id),gold,v:0};
      item.v+=amount;rows.set(key,item)
    }
    for(const p of pays||[])if(p.m==='cust'&&!p.bk&&!p.del)add(p.cuId,pAmt(p),false);
    for(const x of xr||[])if(x?.hv&&!x.hm&&!x.del)add(x.cuId,goldUnits(xrCalc(x,sv.rate).e),true);
    return rows
  };
  const prev=group(old?.pays,old?.xr);
  for(const [key,{id,gold,v}] of group(sv.pays,sv.xr)){
    const c=CU().find(z=>String(z.id)===id);
    if(!gold&&c?.grp==='بانک')continue;
    if(!ckEligiblePeer(c))return 'طرف حواله دیگر در دسترس نیست';
    if(!v)return 'مقدار حواله باید مثبت باشد';
    if(prev.get(key)?.v===v)continue;
    const base=gold?peerGoldBase(c):cuBal(c).R+cuOwnLk(c);
    if(!base){
      if(gold?peerGrant('zeroGold'):zeroCashPeer(c))continue;
      return gold?'دسترسی حواله طلا با مانده صفر فعال نیست':'دسترسی حواله پولی با مانده صفر فعال نیست'
    }
    if(Math.sign(v)!==Math.sign(base)){
      if(peerGrant(gold?'growGold':'growCash'))continue;
      return gold?'دسترسی افزایش طلب یا بدهی طلا فعال نیست':'دسترسی افزایش طلب یا بدهی پولی فعال نیست'
    }
    const cap=Math.max(0,Math.abs(base)-(!gold&&base>0?cuDepPend(c):0));
    if(Math.abs(v)>cap)return gold?'وزن حواله از ماندهٔ قابل استفاده بیشتر است':'مبلغ حواله از ماندهٔ قابل استفاده بیشتر است'
  }
  return ''
}
