// v131.1 خواسته صاحب اپ: خرید و فروش شخصی کنار آخرین سند. تاریخ، تاریخ خود سند است.
// v131.4 خواسته صاحب اپ، نشان گزارش شخصی و نشان اختصاصی هر نوع معامله
IC.myTrade='<path d="M3 9h11l1 11H2L3 9Zm2.5 2V7a3 3 0 0 1 6 0v4M15 4h3l4 4-5 5"/><circle cx="17.5" cy="7.5" r=".7"/>';
const myTradeAllowed=()=>!!ME&&can('debt')&&secOk('x:myTrade');
// v138.8 خواسته صاحب اپ، مدیر کل و افراد مجاز بین خودم و همه جابه‌جا می‌شوند.
const myTradeAll=()=>myTradeAllowed()&&can('tradeAll');
function myTradeActions(){
  const last=cuLastBtn();
  if(!myTradeAllowed())return last;
  return `<div class="myTradeActions"><button type="button" class="tradeShortcut" data-act="myTrade" aria-label="خرید و فروش من" title="خرید و فروش من">${ic('myTrade')}</button>${last}</div>`
}
let myTradeState=null;
const myTradeKey=(c,t)=>JSON.stringify([String(c.id),String(t.id)]);
function myTradeRows(day,allowed){
  const rows=[];
  for(const c of CU()){
    if(c.grp==='بانک'||!cuSeen(c))continue;
    for(const t of c.txs||[]){
      // v135.4 خواسته صاحب اپ، روز مشخص و بازهٔ تاریخچه از یک شرط استفاده می‌کنند
      if(!rpPrim(t)||!t.date||t.del||t.draft||!['inv','sell','buy'].includes(t.type))continue;
      if(typeof day==='string'?t.date!==day:(day.from&&t.date<day.from||day.to&&t.date>day.to))continue;
      if(allowed&&!allowed.has(myTradeKey(c,t)))continue;
      const {b,s}=rpDocSum(t);if(!b&&!s)continue;
      // تخفیف فقط از فروش کسر می‌شود، دریافتی و پرداختی وارد جمع معاملات نمی‌شوند.
      const discount=s&&t.type==='inv'?Math.min(s,Math.max(0,docDisc(t))):0;
      rows.push({c,t,b,s:s-discount,discount})
    }
  }
  return rows.sort((a,b)=>String(b.t.at0||b.t.at||'').localeCompare(String(a.t.at0||a.t.at||'')))
}
const myTradeActive=S=>S&&S===myTradeState&&myTradeAllowed()&&S.uid===ME.id&&cur==='custs'&&(!S.all||myTradeAll());
// v138.8 خواسته صاحب اپ، جمع و ریز هر نفر بر پایهٔ ثبت‌کنندهٔ اصلی همان اسناد مجاز
function tradePeople(S){
  const groups=new Map();
  for(const r of S.rows){
    let g=groups.get(r.ownerKey);
    if(!g){g={key:r.ownerKey,name:r.author,b:0,s:0,count:0};groups.set(g.key,g)}
    g.b+=r.b;g.s+=r.s;g.count++
  }
  return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'fa'))
}
function tradeBreakdown(S){
  if(!S.all)return '';
  if(S.person)return `<button type="button" class="tradeBack" data-act="tradePerson">${ic('users')}${esc(S.person.name)}<span>همهٔ پرسنل ${ic('back')}</span></button>`;
  if(!S.rows.length)return '';
  return `<section class="tradeBreak"><div class="tradeGrid"><b>به تفکیک پرسنل</b><span class="trade-b">خرید</span><span class="trade-s">فروش</span></div>${tradePeople(S).map(g=>`<button type="button" class="tradeGrid" data-act="tradePerson" data-owner="${esc(g.key)}"><span>${esc(g.name)}<small>${fmt(g.count)} سند</small></span><b class="trade-b">${fmt(g.b)}</b><b class="trade-s">${fmt(g.s)}</b>${ic('back')}</button>`).join('')}</section>`
}
// v140.0 خواسته صاحب اپ، در ریز خرید و فروش ساعت ثبت اولیهٔ فاکتور، حتی پس از ویرایش.
const tradeHour=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tehran',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function tradeTime(t){
  const at=t.at0||t.at;
  if(!at||typeof at==='string'&&!/[T ]\d{2}:\d{2}/.test(at))return '';
  const d=new Date(at);
  if(!Number.isFinite(d.getTime()))return '';
  return `<time dir="ltr" datetime="${d.toISOString()}" title="ساعت ثبت به وقت تهران" class="tradeTime">${toFa(tradeHour.format(d))}${ic('clock')}</time>`
}
function myTradeHTML(S){
  const {day,tab,all,person}=S;
  const rows=person?S.rows?.filter(r=>r.ownerKey===person.key):S.rows;
  if(all&&!myTradeAll())return '';
  const scope=myTradeAll()?`<div class="tradeScope" role="group" aria-label="ثبت‌کنندهٔ سند"><button data-act="tradeScope" data-s="mine" aria-pressed="${!all}">${ic('user')}خودم</button><button data-act="tradeScope" data-s="all" aria-pressed="${!!all}">${ic('users')}همه</button></div>`:'';
  const tiles=[['b','خرید','dBuy'],['s','فروش','dSell']];
  const match=(r,k)=>k==='b'?r.b>0:r.s>0||r.discount>0;
  const header=`<div class="sh-h tradeHead"><i class="tradeIcon">${ic('myTrade')}</i><div><b>${person?'خرید و فروش':all?'خرید و فروش همه':'خرید و فروش من'}</b><small class="shsub">${ic(all?'users':'user')}${person?esc(person.name):all?'همهٔ پرسنل':esc(ME.name)} · به تومان</small></div><button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>`;
  const bar=`<div class="tradeDays"><button data-act="tradeCal">${ic('cal')}${esc(dates(day).fa)}${ic('chev')}</button>${[[0,'امروز'],[-1,'دیروز']].map(([n,l])=>`<button data-act="tradeDay" data-n="${n}" aria-pressed="${day===isoAdd(todayISO(),n)}">${l}</button>`).join('')}</div>`;
  const wrap=h=>header+'<div class="myTrade">'+scope+bar+h+'</div>';
  if(!rows)return wrap(S.error?`<p role="alert">${esc(S.error)}</p><button class="btn" data-act="tradeRetry">${ic('back')} تلاش دوباره</button>`:'<p role="status">در حال دریافت گزارش…</p>');
  const cards=tiles.map(([k,label,icon])=>{
    const list=rows.filter(r=>match(r,k));
    return `<button class="trade-${k}" data-act="tradeTab" data-k="${k}" aria-pressed="${k===tab}"><span><i class="tradeIcon">${ic(icon)}</i>${label}<small>${fmt(list.length)} سند</small></span><b>${fmt(list.reduce((sum,r)=>sum+r[k],0))}</b></button>`
  }).join('');
  const chosen=tab?rows.filter(r=>match(r,tab)):rows;
  const list=chosen.map(r=>{
    const {c,t}=r,doc=t.type==='inv',el=doc?'button':'div';
    const sides=tiles.filter(([k])=>tab?k===tab:match(r,k));
    const badge=sides.length===1?sides[0]:['both','خرید و فروش','myTrade'];
    const values=sides.map(([k,label])=>`<b class="trade-${k}"><small>${label}</small> ${fmt(r[k])}</b>`).join('');
    return `<${el} class="tradeRow"${doc?` data-act="tradeDoc" data-cu="${esc(c.id)}" data-tx="${esc(t.id)}"`:''}><i class="tradeIcon trade-${badge[0]}" aria-hidden="true">${ic(badge[2])}</i><span class="tradePerson">${esc(cuName(c))}<small>${ic('inv')}${t.no?'سند '+esc(toFa(t.no)):'ثبت قدیمی'}${tradeTime(t)}${r.discount&&tab!=='b'?' · تخفیف '+fmt(r.discount):''}</small>${all&&!person?`<small class="tradeAuthor">${ic('user')}${esc(r.author||'ثبت‌کننده نامشخص')}</small>`:''}</span><span class="tradeValue">${values}</span>${doc?ic('back'):''}</${el}>`
  }).join('');
  return wrap(`${person?tradeBreakdown(S):''}<div class="tradeTotals">${cards}</div>${person?'':tradeBreakdown(S)}<div class="tradeTitle"><b>${ic('list')}${tab==='s'?'فروش‌ها':tab==='b'?'خریدها':'همه معاملات'} · ${fmt(chosen.length)} سند</b>${tab?`<button data-act="tradeTab" data-k="">${ic('x')} نمایش همه</button>`:''}</div>${list||`<p class="tradeEmpty">${ic('inv')}برای این روز معامله‌ای ثبت نشده است.</p>`}${S.ambiguous?'<p>اسناد قدیمیِ بدون شناسه به دلیل تشابه نام نمایش داده نمی‌شوند.</p>':''}${S.missing?'<p>بعضی سندهای شما هنوز همگام نشده‌اند. پس از همگام‌سازی دوباره گزارش بگیرید.</p>':''}`)
}
// v138.8 خواسته صاحب اپ، مجوز فقط برای همین گزارش و با بررسی سرور
async function myTradeShow(day,all=false,tab='',person=null){
  if(!myTradeAllowed()||cur!=='custs')return;
  if(all&&!myTradeAll())return;
  const S=myTradeState={uid:ME.id,day,all,tab,person:all?person:null,rows:null};
  sheet(myTradeHTML(S));
  try{
    if(pendN())await syncNow();
    if(!myTradeActive(S))return;
    const candidates=myTradeRows(day);
    const res=await api('/api/my-trades',{day,scope:all?'all':'mine',customers:[...new Set(candidates.map(a=>String(a.c.id)))]});
    if(!myTradeActive(S))return;
    if(res.uid!==S.uid)throw Error('کاربر تغییر کرده است. گزارش را دوباره باز کنید.');
    if(all&&res.scope!=='all')throw Error('گزارش همه در دسترس نیست.');
    if(all&&(!Array.isArray(res.ownerKeys)||!Array.isArray(res.authors)||res.ownerKeys.length!==res.docs.length||res.authors.length!==res.docs.length))throw Error('اطلاعات ثبت‌کننده کامل نیست.');
    const ids=new Set(),authors=new Map();
    res.docs.forEach((pair,i)=>{const key=JSON.stringify(pair);ids.add(key);if(all)authors.set(key,{author:res.authors[i],ownerKey:res.ownerKeys[i]})});
    S.rows=myTradeRows(day,ids);
    if(all)for(const r of S.rows)Object.assign(r,authors.get(myTradeKey(r.c,r.t)));
    S.ambiguous=res.ambiguous;
    S.missing=!all&&candidates.some(({c,t})=>t.authorId===S.uid&&!ids.has(myTradeKey(c,t)))
  }catch(e){S.error=e.message||'گزارش دریافت نشد'}
  if(myTradeActive(S)&&$('sheet')?.querySelector('.myTrade')&&!$('ov').classList.contains('hide'))sheetKeep(myTradeHTML(S))
}
ACT.myTrade=()=>myTradeShow(todayISO());
ACT.tradePerson=d=>{
  const S=myTradeState;if(!myTradeActive(S)||!S.all||!S.rows)return;
  const person=d.owner?tradePeople(S).find(g=>g.key===d.owner):null;
  if(d.owner&&!person)return;
  return myTradeShow(S.day,true,'',person)
};
ACT.tradeScope=d=>{
  const S=myTradeState;
  if(!myTradeActive(S)||!myTradeAll()||!['mine','all'].includes(d.s)||(!S.person&&S.all===(d.s==='all')))return;
  return myTradeShow(S.day,d.s==='all',S.tab)
};
ACT.tradeRetry=()=>{const S=myTradeState;if(myTradeActive(S))return myTradeShow(S.day,S.all,S.tab,S.person)};
ACT.tradeDay=d=>{const S=myTradeState;if(myTradeActive(S))return myTradeShow(isoAdd(todayISO(),d.n==='-1'?-1:0),S.all,'',S.person)};
ACT.tradeCal=()=>{
  const S=myTradeState;if(!myTradeActive(S))return;
  openCal(S.day,day=>{
    if(!myTradeActive(S))return;
    if(day>todayISO()){toast('امروز یا یکی از روزهای گذشته را انتخاب کنید',true);day=S.day}
    myTradeShow(day,S.all,'',S.person)
  },{title:'تاریخ سند',sub:S.all?'خرید و فروش همه':'خرید و فروش من',q:[[0,'امروز'],[-1,'دیروز'],[-7,'هفته پیش']]})
};
ACT.tradeTab=d=>{
  const S=myTradeState;if(!myTradeActive(S)||!S.rows)return;
  S.tab=S.tab===d.k?'':d.k;sheetKeep(myTradeHTML(S))
};
ACT.tradeDoc=async d=>{
  const S=myTradeState;if(!myTradeActive(S)||!S.rows)return;
  const r=S.rows.find(({c,t,ownerKey})=>(!S.person||ownerKey===S.person.key)&&String(c.id)===d.cu&&String(t.id)===d.tx);
  if(!r||S.opening)return;
  // v138.8 خواسته صاحب اپ، سند دیگران پس از لغو دسترسی از فهرست باز نماند.
  if(S.all){
    S.opening=true;
    try{
      const res=await api('/api/my-trades',{day:S.day,scope:'all',customers:[String(r.c.id)]});
      if(!myTradeActive(S))return;
      if(res.uid!==S.uid||res.scope!=='all'||!res.docs.some((pair,i)=>JSON.stringify(pair)===myTradeKey(r.c,r.t)&&res.ownerKeys?.[i]===r.ownerKey))return myTradeShow(S.day,true,S.tab,S.person)
    }catch(e){
      if(myTradeActive(S)){toast(e.message||'دسترسی بررسی نشد',true);return myTradeShow(S.day)}
      return
    }finally{S.opening=false}
    if($('ov').classList.contains('hide')||!$('sheet')?.querySelector('.myTrade'))return
  }
  const c=CU().find(c=>c.id===r.c.id);
  if(!c||!cuSeen(c)||!c.txs?.some(t=>t.id===r.t.id&&t.date===S.day&&t.type==='inv'&&!t.del&&!t.draft))return myTradeShow(S.day,S.all,S.tab,S.person);
  invOpen(c.id,r.t.id);PARENT.inv='custs'
};
