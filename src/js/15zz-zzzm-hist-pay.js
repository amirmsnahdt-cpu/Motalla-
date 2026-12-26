// v136.3 خواسته صاحب اپ، خریدهای همهٔ روزها برای یک تاریخ واریز. فقط خواندنی، مستقل از بازهٔ تاریخ سند.
const hsPayCan=()=>can('hist')&&can('debt')&&secOk('x:dep');
const hsPayDay=()=>HS.payDay||(HS.f&&HS.f===HS.t?HS.f:todayISO());
const hsPayKey=(cu,no)=>JSON.stringify([String(cu),String(no)]);
// v136.5 خواسته صاحب اپ، در نمای خرید، موعدهای همان سند را از یک بار مرور لیست‌ها بگیر.
function hsPayDocs(day,selected){
  if(!hsPayCan())return new Map();
  // هر ریشه یک واریزی است. هر بخش بانکی با مبلغ خودش فقط در روز خودش جمع می‌شود.
  const roots=new Map(),parts=new Map(),docs=new Map();
  for(const e of entries)if(e&&!e.del&&e.id!=null&&e.splitOf==null&&e.wd?.cu!=null&&e.wd.no)roots.set(String(e.id),e);
  for(const e of entries){
    if(!e||e.del||e.id==null||!(+e.amount>0)||!Number.isSafeInteger(+e.amount))continue;
    const id=String(e.splitOf??e.id),root=roots.get(id);
    if(!root||selected&&!selected.has(hsPayKey(root.wd.cu,root.wd.no)))continue;
    const due=e.payDate||PD(root),when=due&&Number.isFinite(Date.parse(due+'T12:00:00'))?due:'';
    if(day&&when!==day)continue;
    if(!parts.has(id))parts.set(id,new Map());
    const dates=parts.get(id);
    dates.set(when,(dates.get(when)||0)+Number(e.amount))
  }
  for(const [id,dates] of parts){
    const {cu,no}=roots.get(id).wd,key=hsPayKey(cu,no);
    if(!docs.has(key))docs.set(key,new Map());
    const schedule=docs.get(key);
    for(const [when,amount] of dates){
      if(!schedule.has(when))schedule.set(when,[]);
      schedule.get(when).push(amount)
    }
  }
  // شمارهٔ تنها کافی نیست. در یک حساب نیز به دو سند زندهٔ هم‌شماره مبلغ تکراری نسبت نده.
  const matches=new Map(),allowed=new Map();
  for(const c of CU()){
    if(c.grp==='بانک'||!cuSeen(c))continue;
    for(const t of c.txs||[]){
      if(!rpPrim(t)||t.type!=='inv'||t.del||t.draft||!t.no||t.id==null)continue;
      const key=hsPayKey(c.id,t.no);
      if(docs.has(key))matches.set(key,matches.has(key)?null:myTradeKey(c,t))
    }
  }
  for(const [key,id] of matches)if(id)allowed.set(id,day?docs.get(key).get(day):docs.get(key));
  return allowed
}
function hsPayRows(){
  if(!hsPayCan())return [];
  const allowed=hsPayDocs(hsPayDay());
  if(!allowed.size)return [];
  const own=!secOk('x:hAll'),index=new Map(custs.map(c=>[String(c.id),c]));
  const log=audit.filter(x=>x?.type==='cust').map(x=>hsVisibleActivity(x,index,own)).filter(Boolean);
  const rows=hsTradeViews(log,own,index,allowed).filter(x=>x.bill.buy);
  const names=new Map(),byId=new Map();
  for(const x of rows)if(x.actorId!=null){
    const uid=String(x.actorId);
    if(!names.has(x.user))names.set(x.user,new Set());
    names.get(x.user).add(uid);byId.set(uid,x.user)
  }
  for(const x of rows){
    const uid=String(x.actorId),name=byId.get(uid)||x.user;
    if(x.actorId!=null)x.user=names.get(name)?.size>1?name+' · '+toFa(uid):name;
    x._pay=allowed.get(hsPayKey(x.cu,x.tx));
    const sum=x._pay.reduce((s,n)=>s+n,0);
    x._deal=fmt(x._pay.length)+' واریزی · '+fmt(sum)+' تومان';
    x._payTotal=sum;
    x._s=1
  }
  return rows
}
function hsPayReport(){
  const q=hsQn(HS.q),users=new Map(),days=new Map(),rows=[];
  let count=0,total=0;
  for(const x of hsPayRows()){
    if(q){
      const txt=hsMeta(x).txt+' '+x._deal+' '+toFa([x._payTotal,...x._pay].join(' '));
      if(!q.split(/\s+/).every(w=>txt.includes(w))&&!srHit(txt,q))continue
    }
    const n=x._pay.length,day=x._docDay;
    users.set(x.user,(users.get(x.user)||0)+n);
    if(HS.us.length&&!HS.us.includes(x.user))continue;
    rows.push(x);count+=n;total+=x._payTotal;
    if(!days.has(day))days.set(day,{count:0,docs:0});
    const group=days.get(day);group.count+=n;group.docs++
  }
  for(const u of HS.us)if(!users.has(u))users.set(u,0);
  return {rows,days,users,count,total,day:hsPayDay()}
}
// v136.5 خواسته صاحب اپ، سند چندموعدی در هر روز فقط یک بار در فهرست می‌آید.
function hsBuyGroups(rows,pay){
  const groups=new Map();
  if(!rows.length||!hsPayCan())return groups;
  const plans=pay?null:hsPayDocs(null,new Set(rows.map(x=>hsPayKey(x.cu,x.bill.no))));
  for(const x of rows){
    const schedule=pay?[[x._docDay,x._pay]]:plans.get(hsPayKey(x.cu,x.tx))||[['',[]]];
    for(const [date,amounts] of schedule){
      const day=date||(amounts.length?'unknown':'');
      if(!groups.has(day))groups.set(day,{rows:[],count:0,total:0});
      const g=groups.get(day),sum=amounts.reduce((a,b)=>a+b,0);
      g.rows.push({x,count:amounts.length,sum:amounts.length?sum:x._buy});g.count+=amounts.length;g.total+=sum
    }
  }
  return groups
}
function hsBuyDate(day,short=false){
  if(!day)return 'بدون واریزی';
  if(day==='unknown')return 'بدون تاریخ';
  const date=dates(day),label=payLab(day);
  const title=['دیروز','امروز','فردا','پس‌فردا'].includes(label)?label:date.wd;
  return short?`${esc(title)}<small>${esc(date.fa)}</small>`:esc(title+'، '+date.fa)
}
// v138.5 خواسته صاحب اپ، سند مشترک در جمع فقط در اولین موعد شمرده شود. هر واریزی در روز خودش می‌ماند.
function hsBuyOverlap(groups){
  const days=[...groups.keys()].sort((a,b)=>a===b?0:(a||'~')<(b||'~')?-1:1);
  const seen=new Set(),shared=new Set(),again=new Map();
  for(const day of days){
    for(const {x} of groups.get(day).rows){
      if(seen.has(x)){shared.add(x);again.set(day,(again.get(day)||0)+1)}
      seen.add(x)
    }
  }
  return {days,shared,again}
}
function hsBuySchedule(rows,pay,groups){
  if(!groups.size)return '';
  const {days,shared,again}=hsBuyOverlap(groups),multi=shared.size;
  return `<section class="hsBuySchedule">
    <div class="hsBuyCaption">${ic(pay?'inv':'cal')}${pay?'این خریدها چه روزی انجام شدند؟':'واریز این خریدها چه روزی است؟'}</div>
    <div class="hsBuyCols"><span>${pay?'تاریخ خرید':'تاریخ واریز'}</span><span>سند</span><span>واریزی</span><span>مبلغ واریز (تومان)</span></div>
    ${days.map(day=>{
      const g=groups.get(day),extra=again.get(day)||0;
      return `<button type="button" class="hsBuyCols" data-act="hsBuyList" data-day="${esc(day)}"><span>${hsBuyDate(day,true)}</span><b>${fmt(g.rows.length-extra)}${extra?`<small>+ ${fmt(extra)} مشترک</small>`:''}</b><span>${fmt(g.count)}</span><strong>${g.count?fmt(g.total):'—'}</strong>${ic('back')}</button>`
    }).join('')}
    ${multi?`<small>${ic('info')}از ${fmt(rows.length)} سند یکتا، ${fmt(multi)} سند چند موعد دارد. هر سند را فقط در اولین موعد شمرده‌ایم.<button type="button" class="lnk" data-act="hsBuyList" data-day="shared">دیدن مشترک‌ها</button></small>`:''}
  </section>`
}
// v136.5 خواسته صاحب اپ، در فهرست کل هر سند فقط یک بار با همهٔ موعدهایش دیده می‌شود.
function hsBuyTiming(groups,pay){
  const schedule=new Map();
  for(const day of [...groups.keys()].sort()){
    const text=pay?hsD(hsPayDay()):day&&day!=='unknown'?hsD(day):'';
    for(const {x} of groups.get(day).rows){
      const prev=schedule.get(x.id);
      const when=text?esc(text):day?'بدون تاریخ':'بدون واریزی مرتبط';
      schedule.set(x.id,(prev?prev+'، ':day?'واریز ':'')+when)
    }
  }
  return schedule
}
ACT.hsBuyList=d=>{
  const pay=HS.kind==='buyPay';
  if(!hsPayCan()||!pay&&HS.kind!=='buy')return;
  const rows=pay?hsPayReport().rows:hsFilt(hsRange()),groups=hsBuyGroups(rows,pay);
  const shared=d.day==='shared',all=d.day==null||shared,group=groups.get(d.day);
  const overlap=hsBuyOverlap(groups);
  const selected=shared?rows.filter(x=>overlap.shared.has(x)):rows;
  if(!selected.length||!all&&!group)return;
  const schedule=all?hsBuyTiming(groups,pay):null;
  const list=all?selected.map(x=>({x,count:x._pay?.length||0,sum:pay?x._payTotal:x._buy})):group.rows;
  const title=shared?'خریدهای چندموعدی':all?(pay?'واریز '+hsBuyDate(hsPayDay()):'خریدهای '+esc(hsPer())):
    pay?'خرید '+hsBuyDate(d.day):d.day?'واریز '+hsBuyDate(d.day):'خریدهای بدون واریزی مرتبط';
  const count=list.reduce((s,r)=>s+r.count,0),total=list.reduce((s,r)=>s+r.sum,0);
  if(HS.o==='d')list.reverse();
  sheet(`<div class="sh-h"><div><b>${title}</b><small class="shsub">${fmt(list.length)} سند خرید${overlap.again.get(d.day)?' (شامل '+fmt(overlap.again.get(d.day))+' مشترک)':''}${count?' · '+fmt(count)+' واریزی':''} · ${fmt(total)} تومان</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
    <div class="hsBuyList"${d.day!=null?` data-day="${esc(d.day)}"`:''}>${list.map(({x,count,sum})=>`<button type="button" data-act="hsGo" data-ev="${esc(x.id)}">
      <span><b>${esc(hsMeta(x).s)}</b><small>سند ${esc(toFa(x.bill.no||'—'))} · ${esc(x.user)}${overlap.shared.has(x)?' · چندموعدی':''}</small></span>
      <span><b>${fmt(sum)} تومان</b><small>${count?fmt(count)+' واریزی':'مبلغ خرید'}</small></span>
      <small>${ic('inv')}خرید ${esc(hsD(x._docDay))} · ${all?schedule.get(x.id):count?'واریز '+hsBuyDate(pay?hsPayDay():d.day):'بدون واریزی مرتبط'}</small>${ic('back')}
    </button>`).join('')}</div>`)
};
// v136.5 خواسته صاحب اپ، انتخابگر، تقویم و خلاصه در هر دو نما هم‌جایند.
function hsPaySwitch(){
  const pay=HS.kind==='buyPay';
  return `<div class="hsPaySwitch" role="group" aria-label="مبنای تاریخ گزارش خرید">
    <button type="button" data-act="hsKind" data-v="buy" aria-pressed="${!pay}">${ic('inv')}تاریخ خرید</button>
    <button type="button" data-act="hsKind" data-v="buyPay" aria-pressed="${pay}">${ic('cal')}تاریخ واریز</button></div>`
}
function hsPaySelect(day){
  if(HS.kind!=='buyPay'||!hsPayCan())return;
  HS.payDay=day;HS.lim=40;render()
}
ACT.hsPayDate=d=>{
  if(!hsPayCan()||HS.kind!=='buyPay')return;
  if(d.step)return hsPaySelect(isoAdd(hsPayDay(),Number(d.step)));
  openCal(hsPayDay(),hsPaySelect,{title:'تاریخ واریز',sub:'خریدهای همهٔ روزها برای این تاریخ',q:[[-1,'دیروز'],[0,'امروز'],[1,'فردا'],[2,'پس‌فردا']]})
};
ACT.hsBuyStep=d=>{
  if(HS.kind!=='buy'||!HS.f||HS.f!==HS.t||!hsPayCan())return;
  HS.f=HS.t=isoAdd(HS.f,Number(d.step));HS.lim=40;render()
};
function hsBuyHead(rows,report){
  const pay=!!report,day=pay?report.day:HS.f&&HS.f===HS.t?HS.f:'';
  const total=pay?report.total:rows.reduce((s,x)=>s+x._buy,0);
  const step=pay?'hsPayDate':'hsBuyStep';
  const filtered=HS.us.length||HS.q||!pay&&(HS.ev!=='all'||HS.ks.length);
  return `<div class="hfmenu hsBuyHead">
    <div class="hfhead"><b>${ic('skBar')}گزارش خرید</b><button type="button" data-act="hsAll">همه فعالیت‌ها ${ic('list')}</button></div>
    ${hsPaySwitch()}
    <div class="hsPayDate${day?'':' range'}">
      ${day?`<button type="button" data-act="${step}" data-step="-1" aria-label="روز قبل">${ic('back')}</button>`:''}
      <button type="button" data-act="${pay?'hsPayDate':'hsRange'}" aria-label="${pay?'انتخاب تاریخ واریز':'انتخاب تاریخ خرید'}">${ic('cal')}<span>${day?hsBuyDate(day):esc(hsPer())}</span>${ic('chev')}</button>
      ${day?`<button type="button" data-act="${step}" data-step="1" aria-label="روز بعد">${ic('back')}</button>`:''}
    </div>
    <div class="hsPayCard" aria-live="polite">
      <div class="hsBuyCount"><small>${ic(pay?'bank':'inv')}${pay?'تعداد واریزی':'تعداد خرید'}</small>
        <b>${fmt(pay?report.count:rows.length)} <span>${pay?'واریزی':'سند'}</span></b></div>
      <div><small>${pay?'جمع واریزی‌ها':'جمع مبلغ خرید'}${filtered?' · فیلترشده':''}</small><b>${fmt(total)} <span>تومان</span></b></div>
      <p>${pay?'از '+fmt(rows.length)+' سند خرید':'با هر تاریخ واریز'}<button data-act="hsBuyList" type="button" ${rows.length?'':'disabled'}>فهرست خریدها ${ic('back')}</button></p>
    </div></div>`
}
function hsBuyPeople(users,pay){
  const people=[...users].sort((a,b)=>b[1]-a[1]);
  if(!people.length)return '';
  return `<div class="hfmenu hsBuyPeople"><div class="rqpeople"><b>${ic('user')}به تفکیک پرسنل</b><small>${pay?'تعداد واریزی':'تعداد سند خرید'}</small></div>
    <div class="hfusers rqnames" aria-label="پرسنل"><button data-act="hsWho" aria-pressed="${!HS.us.length}">${ic('user')}همه افراد <b>${fmt(people.reduce((s,p)=>s+p[1],0))}</b></button>${people.map(([u,n])=>`<button data-act="hsWho" data-v="${esc(u)}" aria-pressed="${HS.us.includes(u)}">${esc(u)} <b>${fmt(n)}</b></button>`).join('')}</div></div>`
}
function hsPayPage(){
  if(!hsPayCan())return '<div class="card empty">دسترسی به واریزی‌ها فعال نیست.</div><button class="btn sec" data-act="hsKind" data-v="buy">تاریخ سند</button>';
  const report=hsPayReport(),{rows,count,users,days}=report;
  const filtered=HS.us.length||HS.q,groups=hsBuyGroups(rows,true);
  let h=`<div class="rpw rpp hs9w hsPay hsPurchase">${hsBuyHead(rows,report)}
    <div class="stmbar rpsb"><div class="fsearch stms2">${ic('search')}<input id="hsQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="نام، شماره سند، پرسنل، مبلغ…" value="${esc(HS.q)}">${HS.q?'<button type="button" class="x" data-act="hsQClr" aria-label="پاک کردن جستجو">×</button>':''}</div></div>
    ${hsBuySchedule(rows,true,groups)}${hsBuyPeople(users,true)}`;
  const O=HS.o==='d'?rows.slice().reverse():rows,V=O.slice(0,HS.lim);
  HS.cur={O,NO:new Map(rows.map((x,i)=>[x,i+1])),pay:days,schedule:hsBuyTiming(groups,true)};
  if(!count)return h+`<div class="stmno hs9no">${ic('cal')}<b>${filtered?'واریزی با این انتخاب پیدا نشد':'برای این تاریخ واریزی خریدی ثبت نشده است'}</b>
    <button type="button" class="lnk" data-act="${filtered?'hsPayClear':'hsPayDate'}">${filtered?'پاک کردن فیلترها':'انتخاب تاریخ دیگر'}</button></div></div>`;
  h+=`<div class="hs9ml"><b>به تفکیک تاریخ خرید</b>${filtered?'<button class="lnk" data-act="hsPayClear">پاک کردن فیلترها</button>':''}<button type="button" class="hs9ord" data-act="hsOrd">${ic('sort')}${HS.o==='d'?'تازه‌ها بالا':'قدیمی‌ها بالا'}</button></div>`;
  h+=hsChunk(V,'');
  if(rows.length>HS.lim)h+=`<button class="cumore" id="hsMoreB" data-act="hsMore">${ic('chev')}<span>${fmt(rows.length-HS.lim)} سند دیگر</span></button>`;
  return h+'</div>'
}
ACT.hsPayClear=()=>{HS.us=[];HS.q='';HS.lim=40;render()};
// v136.3 خواسته صاحب اپ، یک ردیف برای هر واریزی در خروجی همان گزارش
const hsPayTable=r=>r.rows.flatMap(x=>x._pay.map(amount=>[hsD(r.day),hsD(x._docDay),toFa(x.bill.no),hsMeta(x).s,x.user,amount]));
function hsPayExport(print){
  const r=hsPayReport();
  if(!r.count)return toast('واریزی برای خروجی پیدا نشد',true);
  const title='واریزی‌های خرید',file=title+' '+r.day;
  const head=['تاریخ واریز','تاریخ خرید','شماره سند','مشتری','پرسنل','مبلغ (تومان)'],rows=hsPayTable(r);
  const totals=[hsD(r.day),fmt(r.rows.length)+' سند خرید',fmt(r.count)+' واریزی','','جمع',r.total];
  if(print){
    const row=(v,tag)=>'<tr>'+v.map((s,i)=>`<${tag}>${esc(i===5&&typeof s==='number'?fmt(s):s)}</${tag}>`).join('')+'</tr>';
    const html=`<section class="pg">${pdfTop(title,dates())}<table style="width:100%"><thead>${row(head,'th')}</thead><tbody>${rows.map(a=>row(a,'td')).join('')}${row(totals,'th')}</tbody></table>${pdfFoot()}</section>`;
    return openPrint(()=>pdfDoc(file,html))
  }
  if(typeof XLSX==='undefined')return toast('برای Excel اینترنت لازم است',true);
  const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([head,...rows,totals]);
  wb.Workbook={Views:[{RTL:true}]};ws['!cols']=[19,19,15,28,21,22].map(wch=>({wch}));
  XLSX.utils.book_append_sheet(wb,ws,title);save(file+'.xlsx',XLSX.write(wb,{bookType:'xlsx',type:'array'}),'فایل Excel آماده شد')
}
