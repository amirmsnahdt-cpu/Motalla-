// v131.1 خواسته صاحب اپ: خرید و فروش شخصی کنار آخرین سند. تاریخ، تاریخ خود سند است.
IC.myTrade='<path d="M4 20V4m0 16h16M9 15v-4m5 4V6m5 9V9"/>';
const myTradeAllowed=()=>!!ME&&can('debt')&&secOk('x:myTrade');
function myTradeActions(){
  const last=cuLastBtn();
  if(!myTradeAllowed())return last;
  return `<div class="myTradeActions"><button type="button" class="culast" data-act="myTrade">${ic('myTrade')}خرید و فروش من</button>${last}</div>`
}
let myTradeState=null;
const myTradeKey=(c,t)=>JSON.stringify([String(c.id),String(t.id)]);
function myTradeRows(day,allowed){
  const rows=[];
  for(const c of CU()){
    if(c.grp==='بانک'||!cuSeen(c))continue;
    for(const t of c.txs||[]){
      if(!rpPrim(t)||t.date!==day||t.del||t.draft||!['inv','sell','buy'].includes(t.type))continue;
      if(allowed&&!allowed.has(myTradeKey(c,t)))continue;
      const {b,s}=rpDocSum(t);if(!b&&!s)continue;
      // تخفیف فقط از فروش کسر می‌شود، دریافتی و پرداختی وارد جمع معاملات نمی‌شوند.
      const discount=s&&t.type==='inv'?Math.min(s,Math.max(0,docDisc(t))):0;
      rows.push({c,t,b,s:s-discount,discount})
    }
  }
  return rows.sort((a,b)=>String(b.t.at0||b.t.at||'').localeCompare(String(a.t.at0||a.t.at||'')))
}
const myTradeActive=S=>S&&S===myTradeState&&myTradeAllowed()&&S.uid===ME.id&&cur==='custs';
function myTradeHTML(S){
  const {day,rows,tab}=S;
  const tiles=[['b','خرید','dBuy'],['s','فروش','dSell']];
  const match=(r,k)=>k==='b'?r.b>0:r.s>0||r.discount>0;
  const header=`<div class="sh-h"><div><b>خرید و فروش من</b><small class="shsub">${esc(ME.name)} · به تومان</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>`;
  const bar=`<div class="tradeDays"><button data-act="tradeCal">${ic('cal')}${esc(dates(day).fa)}${ic('chev')}</button>${[[0,'امروز'],[-1,'دیروز']].map(([n,l])=>`<button data-act="tradeDay" data-n="${n}" aria-pressed="${day===isoAdd(todayISO(),n)}">${l}</button>`).join('')}</div>`;
  const wrap=h=>header+'<div class="myTrade">'+bar+h+'</div>';
  if(!rows)return wrap(S.error?`<p role="alert">${esc(S.error)}</p><button class="btn" data-act="tradeRetry">${ic('back')} تلاش دوباره</button>`:'<p role="status">در حال دریافت گزارش…</p>');
  const cards=tiles.map(([k,label,icon])=>{
    const list=rows.filter(r=>match(r,k));
    return `<button class="trade-${k}" data-act="tradeTab" data-k="${k}" aria-pressed="${k===tab}"><span>${ic(icon)}${label}<small>${fmt(list.length)} سند</small></span><b>${fmt(list.reduce((sum,r)=>sum+r[k],0))}</b></button>`
  }).join('');
  const chosen=tab?rows.filter(r=>match(r,tab)):rows;
  const list=chosen.map(r=>{
    const {c,t}=r,doc=t.type==='inv',el=doc?'button':'div';
    const values=tiles.filter(([k])=>tab?k===tab:match(r,k)).map(([k,label])=>`<b class="trade-${k}"><small>${label}</small> ${fmt(r[k])}</b>`).join('');
    return `<${el} class="tradeRow"${doc?` data-act="tradeDoc" data-cu="${esc(c.id)}" data-tx="${esc(t.id)}"`:''}><span>${esc(cuName(c))}<small>${t.no?'سند '+esc(toFa(t.no)):'ثبت قدیمی'}${r.discount&&tab!=='b'?' · تخفیف '+fmt(r.discount):''}</small></span><span>${values}</span>${doc?ic('back'):''}</${el}>`
  }).join('');
  return wrap(`<div class="tradeTotals">${cards}</div><div class="tradeTitle"><b>${tab==='s'?'فروش‌ها':tab==='b'?'خریدها':'همه معاملات'} · ${fmt(chosen.length)} سند</b>${tab?'<button data-act="tradeTab" data-k="">نمایش همه</button>':''}</div>${list||'<p>برای این روز معامله‌ای ثبت نشده است.</p>'}${S.ambiguous?'<p>اسناد قدیمیِ بدون شناسه به دلیل تشابه نام نمایش داده نمی‌شوند.</p>':''}${S.missing?'<p>بعضی سندهای شما هنوز همگام نشده‌اند. پس از همگام‌سازی دوباره گزارش بگیرید.</p>':''}`)
}
async function myTradeShow(day){
  if(!myTradeAllowed()||cur!=='custs')return;
  const S=myTradeState={uid:ME.id,day,tab:'',rows:null};
  sheet(myTradeHTML(S));
  try{
    if(pendN())await syncNow();
    if(!myTradeActive(S))return;
    const candidates=myTradeRows(day);
    const res=await api('/api/my-trades',{day,customers:[...new Set(candidates.map(a=>String(a.c.id)))]});
    if(!myTradeActive(S))return;
    if(res.uid!==S.uid)throw Error('کاربر تغییر کرده است. گزارش را دوباره باز کنید.');
    const ids=new Set(res.docs.map(pair=>JSON.stringify(pair)));
    S.rows=myTradeRows(day,ids);
    S.ambiguous=res.ambiguous;
    S.missing=candidates.some(({c,t})=>t.authorId===S.uid&&!ids.has(myTradeKey(c,t)))
  }catch(e){S.error=e.message||'گزارش دریافت نشد'}
  if(myTradeActive(S)&&$('sheet')?.querySelector('.myTrade')&&!$('ov').classList.contains('hide'))sheetKeep(myTradeHTML(S))
}
ACT.myTrade=()=>myTradeShow(todayISO());
ACT.tradeRetry=()=>myTradeShow(myTradeState?.day||todayISO());
ACT.tradeDay=d=>myTradeShow(isoAdd(todayISO(),d.n==='-1'?-1:0));
ACT.tradeCal=()=>{
  const S=myTradeState;if(!myTradeActive(S))return;
  openCal(S.day,day=>{
    if(!myTradeActive(S))return;
    if(day>todayISO()){toast('امروز یا یکی از روزهای گذشته را انتخاب کنید',true);day=S.day}
    myTradeShow(day)
  },{title:'تاریخ سند',sub:'خرید و فروش من',q:[[0,'امروز'],[-1,'دیروز'],[-7,'هفته پیش']]})
};
ACT.tradeTab=d=>{
  const S=myTradeState;if(!myTradeActive(S)||!S.rows)return;
  S.tab=S.tab===d.k?'':d.k;sheetKeep(myTradeHTML(S))
};
ACT.tradeDoc=d=>{
  const S=myTradeState;if(!myTradeActive(S)||!S.rows)return;
  const r=S.rows.find(({c,t})=>String(c.id)===d.cu&&String(t.id)===d.tx);
  if(!r)return;
  const c=CU().find(c=>c.id===r.c.id);
  if(!c||!cuSeen(c)||!c.txs?.some(t=>t.id===r.t.id&&t.date===S.day&&t.type==='inv'&&!t.del&&!t.draft))return myTradeShow(S.day);
  invOpen(c.id,r.t.id);PARENT.inv='custs'
};
