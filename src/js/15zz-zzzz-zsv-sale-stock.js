// v134.1 خواسته صاحب اپ، انتخاب از موجودی واقعی در فروش و دیدن مانده کنار تعداد یا وزن
function saleStockKey(a){
  if(a.x){
    const x=a.x;
    if(x.pul||x.t!=='sell'||x.hv||x.ga)return '';
    return x.a!=='gold'?x.a:x.pz?'سکه پارسیان':x.sh===1?STK_SH:x.cat;
  }
  return a.ab&&a.sh===1?STK_SH:a.k||''
}
// مقادیر سند باز تا قبل از ذخیره در مانده لحاظ شوند. هنگام ویرایش فقط تفاوت با سند ذخیره‌شده حساب می‌شود.
function saleStockDelta(){
  const a=sv.qa||{},delta=new Map(),old=sv.edit&&svCu()?.txs?.find(t=>String(t.id)===String(sv.edit.tx));
  const add=(t,sign)=>stockWalk([{txs:[t]}],gdC(),'',(k,w,n)=>{
    const d=delta.get(k)||{w:0,n:0};d.w+=sign*w;d.n+=sign*n;delta.set(k,d)
  },true);
  if(old)add(old,-1);
  if(sv.items.length||sv.xr?.length)add({type:'inv',at:old?.at0||old?.at||ns(),date:sv.date,
    items:sv.items.filter((o,i)=>a.i!==i),xr:(sv.xr||[]).filter((o,i)=>a.x?.i!==i).map(x=>x.am?{...x,n:xrCalc(x,sv.rate).n}:x)},1);
  return delta
}
function saleRemaining(r,delta){
  const d=delta.get(r.k),w=abR3((r.w||0)+(d?.w||0)),n=abR3((r.n||0)+(d?.n||0));
  return {...r,w,n,v:r.isX?n:w}
}
function saleStockList(){
  const delta=saleStockDelta(),hidden=new Set(gdC().ghide||[]);
  return stkAll().map(r=>saleRemaining(r,delta)).filter(r=>r.v>0&&!hidden.has(r.k))
}
// v135.2 خواسته صاحب اپ، موجودی هر نوع کالا با احتساب بقیهٔ ردیف‌های همین سند
function docStock(k,delta){
  return saleRemaining({...gdStockAll().get(k),k,isX:!!GPU(k)},delta)
}
// v135.7 خواسته صاحب اپ، فقط فروش و پرداخت کالا فهرست موجودی دارند
const docShowsStock=d=>d==='sell'||d==='out';
// کلید ورودی نسخه‌های قبلی برای باز کردن پیش‌نویس در پلهٔ درست هم لازم است
const docListAvailable=(a,k)=>!!k&&!a.ab&&!a.pk&&!dkBk()&&!dkIO()&&!gdC().ghide?.includes(k);
function docListKey(a){
  const x=a.x;
  if(!x||x.hv||x.ga||x.cat==='مانده قبلی'||x.cat==='مرجوعی'||x.pul&&x.a==='gold'||abOutX(x))return '';
  return x.a==='gold'?gtGK(x):x.a
}
// v139.5 خواسته صاحب اپ، آبشده انتخابگر تکهٔ خودش را دارد. ریز ورودی‌ها فقط برای سه سکهٔ بانکی بماند.
function docLotMode(a){
  if(a.p||a.pv||a.x&&!docShowsStock(a.x.t))return '';
  const k=saleStockKey(a)||docListKey(a);
  if(!docListAvailable(a,k))return '';
  return ['ربع','نیم','امامی'].includes(a.x?.a)?'list':'sum'
}
function docStockBar(a,onlyTotal=false){
  const x=a.x;
  if(a.p||a.pv||x&&(!docShowsStock(x.t)||x.ga||x.hv||x.cat==='مانده قبلی'||x.pul&&x.a==='gold'))return '';
  const k=x?x.a==='gold'?gtGK(x):x.a:a.ab&&a.sh===1?STK_SH:a.k;
  if(!k)return '';
  const r=docStock(k,saleStockDelta());
  const amount=z=>`<b class="${z.v<0||z.n<0?'low':!z.v?'zero':''}">${gdStkTx(k,z)}</b>`;
  const current=`<span>${ic('skBox')}موجودی ${amount(r)}</span>`;
  if(onlyTotal)return `<div class="docStock">${current}</div>`;
  const o=x?{...x,n:xrCalc(x,sv.rate).n}:a;
  // از همان دفتر موجودی برای پیش‌بینی استفاده می‌شود، از جمله تاریخ اصلاح انبار و عیار شرطی.
  const old=sv.edit&&svCu()?.txs?.find(t=>String(t.id)===String(sv.edit.tx));
  const pending={type:'inv',at:old?.at0||old?.at||ns(),date:sv.date,items:x?[]:[o],xr:x?[o]:[]};
  const d=new Map();
  stockWalk([{txs:[pending]}],gdC(),'',(key,w,n)=>{
    const b=d.get(key)||{w:0,n:0};b.w+=w;b.n+=n;d.set(key,b)
  },true);
  const next=saleRemaining(r,d),changed=next.v!==r.v||next.n!==r.n;
  return `<div class="docStock">${current}${changed?`<span class="forecast">${next.v<0||next.n<0?ic('alert'):''}پس از ردیف ${amount(next)}</span>`:x?.pul?'<small>بدون جابه‌جایی کالا</small>':''}</div>`
}
// v134.8 خواسته صاحب اپ، انتخاب ورودی همین کالا در پلهٔ اول فروش.
// برای اسناد قدیمیِ بدون پیوند، همان ترتیب قدیمی انبار به کار می‌رود.
function saleLots(a,k){
  const c=svCu();if(!c)return [];
  const old=sv.edit&&c.txs?.find(t=>String(t.id)===String(sv.edit.tx));
  const pending={id:old?.id||'pending',type:'inv',at:old?.at0||old?.at||ns(),date:sv.date,
    items:sv.items.map((o,i)=>a.i===i?{w:0}:o),xr:sv.xr.map((o,i)=>a.x?.i===i?null:o)};
  const {P,over}=gdPieces(k,{old,c:{id:c.id,name:c.name,txs:[pending]}});
  const U=!!GPU(k),b=gdC().gstk?.[k];
  let shortage=over+Math.max(0,-(+(U?b?.n:b?.w)||0));
  const out=[],accounts=new Map(custs.map(c=>[c.id,c]));
  for(const p of P){
    const used=Math.min(p.av,shortage);shortage-=used;
    if(p.av-used<.0005)continue;
    if(p.cuId!=null&&!cuSeen(accounts.get(p.cuId)))continue;
    out.push({...p,av:abR3(p.av-used)})
  }
  return out.reverse()
}
// دوباره درست پیش از ثبت، چون ممکن است همکار دیگری همان ورودی را فروخته باشد.
function saleDocumentError(){
  for(const [i,it] of sv.items.entries())if(it.stockLot){
    const err=saleLotError({...it,i});if(err)return err
  }
  for(const [i,x] of sv.xr.entries())if(x.stockLot){
    const err=saleLotError({x:{...x,i}});if(err)return err
  }
  return ''
}
function saleLotError(a){
  const o=a.x||a,k=saleStockKey(a);
  if(!o.stockLot||!k)return '';
  const p=saleLots(a,k).find(p=>p.lotKey===o.stockLot);
  if(!p)return 'ورودی انتخاب‌شده دیگر موجود نیست. موجودی را دوباره انتخاب کنید';
  if((GPU(k)?+o.q:+o.w)>p.av+.0004||!GPU(k)&&p.n>0&&+o.cnt>(p.left??p.n))return 'مقدار فروش از ماندهٔ ورودی انتخاب‌شده بیشتر است';
  return ''
}
function saleLotStep(a){
  if(docLotMode(a)!=='list')return [];
  const o=a.x||a,sale=saleStockKey(a),k=sale||docListKey(a);
  // در پرداخت، لمس ورودی انبار هیچ‌کدام از اعداد سند را پر نمی‌کند.
  const readOnly=!sale;
  const unit=GPU(k)?XA[k]?.u||'عدد':'گرم',fmtV=GPU(k)?qFmt:wFmt;
  const pick=v=>{
    if(readOnly)return v==='-';
    if(v==='-'){delete o.stockLot;return}
    const p=saleLots(a,k).find(p=>p.lotKey===v);
    if(!p){toast('ورودی تغییر کرده؛ دوباره انتخاب کنید',true);return false}
    o.stockLot=v;o.amT='';o.amB=null;
    if(GPU(k))o.q=String(p.av);
    else{
      o.w=String(p.av);if(ayValid(p.ay))o.ay=p.ay;
      if(ajCounted(o))o.cnt=(p.left??p.n)>0?String(p.left??p.n):'';
    }
    if(p.ds)o.ds=p.ds
  };
  const opts=q=>{
    const rows=saleLots(a,k).map(p=>{
      const title=p.ds||p.cu||(p.base?'موجودی اولیه':k);
      const note=[p.ds&&p.cu,p.tx==='pending'?'همین سند':'',p.no?'سند '+toFa(p.no):'',p.date?payLab(p.date):'',p.ay?'عیار '+toFa(p.ay):'',!GPU(k)&&p.n?fmt(p.left??p.n)+' عدد':''].filter(Boolean).join(' · ');
      return {p,t:title,sub:note,v:p.lotKey}
    }).filter(r=>!q||srHit([r.t,r.sub,r.p.av,fmtV(r.p.av)].join(' '),q));
    return rows.concat({v:'-',t:'ادامه بدون انتخاب'})
  };
  const tbl=(L,v)=>{
    const rows=L.filter(o=>o.p),limit=a.stockLimit||30;
    return `<div class="lotList"><div class="lotHead">${ic('skBox')}${esc(XA[k]?.t||k)}<small>${fmt(rows.length)} ورودی</small></div>${docStockBar(a)}
      ${rows.slice(0,limit).map(r=>{
        const ph=r.p.ph?.length?r.p.ph:gimOf(k)?[gimOf(k)]:[];
        const body=`${skPhH(ph,r.t)}<span><b>${esc(r.t)}</b><small>${esc(r.sub)}</small></span><strong>${fmtV(r.p.av)} ${esc(unit)}</strong>`;
        return readOnly?`<div class="lotRow lotView">${body}</div>`:`<button type="button" class="lotRow" data-act="stPickV" data-v="${esc(r.v)}" aria-pressed="${r.v===v}">${body}${ic('chev')}</button>`
      }).join('')||'<small class="lotEmpty">ورودی موجودی پیدا نشد</small>'}
      ${rows.length>limit?'<button class="lotMore" data-act="saleLotMore">نمایش بیشتر</button>':''}
      <button type="button" class="lotMore" data-act="stPickV" data-v="-">${readOnly?'ادامه به ثبت ردیف':'ادامه بدون انتخاب'}${ic('chev')}</button></div>`
  };
  return [stS('stockLot','موجودی','','pick',()=>o.stockLot||'',pick,{opt:1,search:1,opts,tbl,lab0:v=>v?'انتخاب شد':'فهرست',ph:'جستجوی موجودی، شرح یا شماره سند…'})]
}
ACT.saleLotMore=()=>{
  const a=sv?.qa,s=a&&stSteps()[a.st||0],list=$('stPk');
  if(!list||s?.k!=='stockLot')return;
  a.stockLimit=(a.stockLimit||30)+30;
  const y=list.firstElementChild?.scrollTop||0;list.innerHTML=stPick(s);list.firstElementChild.scrollTop=y
};
