// v138.3 خواسته صاحب اپ، در خرید دستی صاحب شبا لزوماً مشتریِ سند نیست.
// نام و شناسهٔ مشتری را مستقل از مشخصات پرداخت بررسی کن.
const buyNameKey=name=>hnz(stripName(name||''));
const buyIsNew=d=>!d.cuId&&!!bz.nwN&&nzName(bz.nwN)===nzName(d.name);
function buyOwner(d,fresh=false){
  // v138.5 خواسته صاحب اپ، شناسهٔ خرید دستی هم تابع همان کنترل یکتایی است
  const name=buyNameKey(d.name),phone=cuPhoneKey(d.phone),national=phD(d.nid);
  const known=d.cuId!=null&&d.cuId!=='';
  const unavailable={error:'حساب انتخاب‌شده تغییر کرده است. مشتری را دوباره از فهرست انتخاب کنید.'};
  if(!name)return known?unavailable:{customer:null};
  const all=CU().filter(c=>cuSeen(c)&&c.grp!=='بانک');
  const same=all.filter(c=>buyNameKey(c.name)===name);
  let c=null;
  if(known){
    c=same.find(c=>String(c.id)===String(d.cuId));
    if(!c||fresh)return unavailable
  }else if(!fresh){
    if(same.length>1)return {error:'چند مشتری با این نام وجود دارند. حساب درست را با شمارهٔ مشتری از فهرست انتخاب کنید.'};
    c=same[0]||null
  }
  if(national&&(c?.nid&&phD(c.nid)!==national||cuIdentityHit(c?.id,'nid',national)))
    return {error:'کد ملی با حساب مشتری مطابقت ندارد. اطلاعات مشتری را بررسی کنید.'};
  if(phone&&cuIdentityHit(c?.id,'phone',phone))
    return {error:'این تلفن در حساب دیگری ثبت شده است. شمارهٔ مشتری را اصلاح کنید یا کادر تلفن را خالی بگذارید.'};
  return {customer:c}
}
function buyOwnerNotice(error){
  askWarn({kind:'warn',t:'حساب مشتری را بررسی کنید',h:esc(error)+'<small>سند و واریزی ثبت نشد.</small>',ok:'بازبینی'})
}
// اطلاعات پیش‌فرض مشتری قبلی به نام جدید منتقل نشود.
function bzClearPick(d,name){
  if(bz.nwN&&nzName(name)!==nzName(bz.nwN))bz.nwN='';
  if(!d.pk||nzName(name)===d.pk)return;
  for(const [id,k] of [['bzP','phone'],['bzM','nid']]){
    const el=$(id);
    if(el&&d.filled?.[k]&&phD(el.value)===d.filled[k]){el.value='';el.oninput?.();delete d[k]}
  }
  for(const k of ['cuId','filled','pk','prevIban','iban','card','holder'])delete d[k];
  bz.oldN=''
}
// تنها پیشنهادهای فرم خرید با شناسهٔ مستقل ساخته می‌شوند. نام‌های مشابه با هم ترکیب نشوند.
function bzBuyChoices(){
  const X=sxGet();if(X.buyChoices)return X.buyChoices;
  const byId=new Map(),names=new Map(),history=new Map();
  for(const c of CU()){
    if(!cuSeen(c)||c.grp==='بانک'||!clean(c.name||''))continue;
    const name=clean(c.name),p={name,k:nzName(name),n:0,cuId:String(c.id),number:c.cno,
      phone:phD(c.phone),nid:phD(c.nid),last:String(c.lastAt||'').slice(0,10),bk:c.bk};
    byId.set(p.cuId,p);
    const key=buyNameKey(name);names.set(key,names.has(key)?null:p)
  }
  for(const e of entries){
    if(!e||e.del||e.splitOf!=null||!e.name)continue;
    const key=buyNameKey(e.name),id=mgCu(e);
    let p=id!=null?byId.get(String(id)):names.get(key);
    if(id!=null&&(!p||key!==buyNameKey(p.name)||e.wd&&String(e.wd.cu)!==String(id)))continue;
    if(!p){
      if(names.has(key))continue;
      if(!history.has(key))history.set(key,{name:clean(e.name),k:nzName(e.name),phone:'',nid:'',cuId:'',n:0,last:''});
      p=history.get(key)
    }
    const day=e.entryDate||'';p.n++;if(day>p.last)p.last=day;
    if(!p.cuId){if(!p.phone)p.phone=phD(e.phone);if(!p.nid)p.nid=phD(e.nid)}
    if(e.iban&&day>=(p.bankDay||''))Object.assign(p,{bankDay:day,iban:e.iban,card:e.card||'',holder:e.holder||e.name})
  }
  const people=[...byId.values(),...history.values()];
  for(const p of people)if(!p.iban&&p.bk?.iban)Object.assign(p,{iban:p.bk.iban,card:p.bk.card||'',holder:p.bk.holder||p.name});
  return X.buyChoices=people
}
// v138.3 خواسته صاحب اپ، مغایرت قدیمی فقط با تأیید مدیر در واریزی آزاد و بدون پرداخت اصلاح شود.
function buyEditStamp(x){
  const e=x&&entries.find(z=>z.id===x.id);
  if(e?.kind!=='buy')return '';
  return sj([e.id,e.name,e.amount,e.wd,e.cuId,e.sentBid,e.settles,e.updatedAt,wdFam(e).map(q=>[q.id,q.amount]),depDoc(e)?.t?.id])
}
function buyLinkProblem(x){
  const e=x&&entries.find(q=>q.id===x.id&&!q.del),D=e?.kind==='buy'&&e.splitOf==null&&depDoc(e);
  if(!D||!cuSeen(D.c)||!e.name||!D.c.name||buyNameKey(e.name)===buyNameKey(D.c.name))return null;
  const {c,t}=D,base={e,c,t};
  if(!isAdmin()||t.auto!=='dep'||String(t.entId)!==String(e.id)||String(t.dep)!==String(e.id)||
    String(e.cuId)!==String(c.id)||e.sentBid!=null||e.buys?.length||e.settles?.length||e.closed||
    entBI(e)||depAllocSet().has(String(e.id))||wdFam(e).length!==1||trDraftList().has(e.id)||
    t.pays?.length||t.items?.length||t.printRef||t.review||t.gc||t.draft||t.edOf!=null||
    e.amount!==e.wd.amt||t.total!==-e.amount||txD(t).r!==e.amount||!t.xr?.length||
    !t.xr.every(x=>x.t==='buy'&&x.dpr&&!x.hm&&!x.scrap)||c.grp==='بانک')return base;
  const same=CU().filter(o=>buyNameKey(o.name)===buyNameKey(e.name));
  if(same.length>1||same[0]&&(!cuSeen(same[0])||same[0].grp==='بانک'))return base;
  const to=same[0]||null;
  return {...base,to,stamp:sj([ME.id,e,c.id,c.name,t,to?.id,to?.name,to?.cno])}
}
function buyLinkNotice(x){
  const o=buyLinkProblem(x);if(!o)return '';
  return `<div class="dgap"><div class="dgh"><i>${ic('alert')}</i><span><b>مشتری سند با واریزی فرق دارد</b><small>واریزی «${esc(o.e.name)}» در حساب «${esc(o.c.name)}» ثبت شده است.</small></span></div>
    ${o.stamp?`<div class="dgb"><button type="button" class="dgp" data-act="buyOwnerReview">${ic('users')} بررسی حساب سند</button></div>`:'<small>پیش از پرداخت، مدیر باید اصل سند و وضعیت واریزی را بررسی کند.</small>'}</div>`
}
let buyRepairBusy=false;
ACT.buyOwnerReview=()=>{
  const o=cur==='ent'&&!entEdit&&buyLinkProblem(entRow());
  if(!o?.stamp||buyRepairBusy)return;
  const {e,c,t,to,stamp}=o;
  const label=to?'حساب «'+esc(to.name)+'»'+(to.cno?' · شمارهٔ '+esc(toFa(to.cno)):''):'حساب جدید «'+esc(e.name)+'»';
  const sid=SY.since;
  askWarn({kind:'warn',t:'اصلاح حساب سند '+esc(toFa(t.no)),
    h:'سند خرید <b>'+fmt(e.amount)+' تومان</b> از حساب «'+esc(c.name)+'» به '+label+' منتقل شود؟<small>شمارهٔ سند، مبلغ و شبا ثابت می‌ماند. تلفن و کد ملی از حساب قبلی منتقل نمی‌شود.</small>',
    ok:'انصراف',goT:'تأیید انتقال',go:async()=>{
      if(buyRepairBusy||cur!=='ent'||entEdit||buyLinkProblem(entRow())?.stamp!==stamp||sid!==SY.since||SY.busy||pendN()||!TOKEN||!sid)
        return toast('ابتدا همگام‌سازی و سپس حساب را دوباره بررسی کنید',true);
      buyRepairBusy=true;SY.busy=true;
      const token=TOKEN;
      try{
        const r=await api('/api/buy-account',{since:sid,from:c.id,to:to?.id,create:to?null:nid++,audit:nid++,entry:e.id,tx:t.id,no:t.no,amount:e.amount,name:e.name,previous:c.name});
        if(TOKEN!==token)return;
        if(!r?.changes?.length||r.rejected?.length||r.me?.id!==ME?.id||r.full||r.more||!(r.ver>sid))throw Error();
        applyRemote(r,{});memoClear();cuWPRe();
        const entry=entries.find(x=>x.id===e.id);
        if(!entry||buyNameKey(depDoc(entry)?.c.name)!==buyNameKey(e.name))throw Error();
        if(cur==='ent'&&String(entId)===String(e.id)&&!entEdit)render();
        toast('سند در حساب «'+e.name+'» قرار گرفت')
      }catch(err){
        if(TOKEN===token)toast(err.status===409?err.message:'نتیجهٔ اصلاح تأیید نشد. پس از همگام‌سازی، سند را دوباره بررسی کنید',true)
      }finally{buyRepairBusy=false;SY.busy=false;syncSoon(50)}
    }})
};
