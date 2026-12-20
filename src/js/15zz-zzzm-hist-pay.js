// v136.3 خواسته صاحب اپ، خریدهای همهٔ روزها برای یک تاریخ واریز. فقط خواندنی، مستقل از بازهٔ تاریخ سند.
const hsPayCan=()=>can('hist')&&can('debt')&&secOk('x:dep');
const hsPayDay=()=>HS.payDay||(HS.f&&HS.f===HS.t?HS.f:todayISO());
const hsPayKey=(cu,no)=>JSON.stringify([String(cu),String(no)]);
function hsPayDocs(day){
  // هر ریشه یک واریزی است. هر بخش بانکی با مبلغ خودش فقط در روز خودش جمع می‌شود.
  const roots=new Map(),parts=new Map(),docs=new Map();
  for(const e of entries)if(e&&!e.del&&e.id!=null&&e.splitOf==null&&e.wd?.cu!=null&&e.wd.no)roots.set(String(e.id),e);
  for(const e of entries){
    if(!e||e.del||e.id==null||!(+e.amount>0)||!Number.isSafeInteger(+e.amount))continue;
    const id=String(e.splitOf??e.id),root=roots.get(id);
    if(!root||(e.payDate||PD(root))!==day)continue;
    parts.set(id,(parts.get(id)||0)+Number(e.amount))
  }
  for(const [id,amount] of parts){
    const {cu,no}=roots.get(id).wd,key=hsPayKey(cu,no);
    if(!docs.has(key))docs.set(key,[]);
    docs.get(key).push(amount)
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
  for(const [key,id] of matches)if(id)allowed.set(id,docs.get(key));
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
// v136.3 خواسته صاحب اپ، روز واریز جدا از بازهٔ اصلی خرید می‌ماند.
function hsPaySwitch(){
  if(!hsPayCan())return '';
  const pay=HS.kind==='buyPay';
  return `<div class="hsPaySwitch" role="group" aria-label="مبنای تاریخ خرید">
    <button type="button" data-act="hsKind" data-v="buy" aria-pressed="${!pay}">${ic('inv')}تاریخ سند</button>
    <button type="button" data-act="hsKind" data-v="buyPay" aria-pressed="${pay}">${ic('cal')}تاریخ واریز</button></div>`
}
function hsPaySelect(day){
  if(HS.kind!=='buyPay'||!hsPayCan())return;
  HS.payDay=day;HS.lim=40;render();$('view').scrollTop=0
}
ACT.hsPayDate=d=>{
  if(!hsPayCan())return;
  if(d.step)return hsPaySelect(isoAdd(hsPayDay(),Number(d.step)));
  openCal(hsPayDay(),hsPaySelect,{title:'تاریخ واریز',sub:'خریدهای همهٔ روزها برای این تاریخ',q:[[-1,'دیروز'],[0,'امروز'],[1,'فردا'],[2,'پس‌فردا']]})
};
function hsPayPage(){
  if(!hsPayCan())return '<div class="card empty">دسترسی به واریزی‌ها فعال نیست.</div><button class="btn sec" data-act="hsKind" data-v="buy">تاریخ سند</button>';
  const {rows,day,count,total,users,days}=hsPayReport();
  const people=[...users].sort((a,b)=>Number(HS.us.includes(b[0]))-Number(HS.us.includes(a[0]))||b[1]-a[1]);
  const filtered=HS.us.length||HS.q;
  const label=payLab(day),date=dates(day);
  const title=['دیروز','امروز','فردا','پس‌فردا'].includes(label)?label:date.wd;
  let h=`<div class="rpw rpp hs9w hsPay"><div class="hfmenu">
    <div class="hfhead"><b>واریزی‌های خرید</b><button type="button" data-act="hsAll">همه فعالیت‌ها ${ic('list')}</button></div>
    ${hsPaySwitch()}
    <div class="hsPayCard" aria-live="polite">
      <div class="hsPayDate"><button type="button" data-act="hsPayDate" data-step="-1" aria-label="روز قبل">${ic('back')}</button>
      <button type="button" data-act="hsPayDate" aria-label="انتخاب تاریخ واریز">${ic('cal')}${esc(title+'، '+date.fa)}${ic('chev')}</button>
      <button type="button" data-act="hsPayDate" data-step="1" aria-label="روز بعد">${ic('back')}</button></div>
      <div class="hsPayNums"><div><strong>${fmt(count)}</strong> واریزی</div><div><strong>${fmt(rows.length)}</strong> سند خرید</div></div>
      <div class="hsPayTotal"><span>${filtered?'جمع انتخاب':'جمع واریزی‌ها'}</span><b>${fmt(total)} <small>تومان</small></b></div>
    </div>
    ${people.length?`<div class="rqpeople"><b>به تفکیک پرسنل</b><small>تعداد واریزی</small></div>
      <div class="hfusers rqnames" aria-label="پرسنل"><button data-act="hsWho" aria-pressed="${!HS.us.length}">${ic('user')}همه افراد</button>${people.map(([u,n])=>`<button data-act="hsWho" data-v="${esc(u)}" aria-pressed="${HS.us.includes(u)}">${esc(u)} <b>${fmt(n)}</b></button>`).join('')}</div>`:''}</div>
    <div class="stmbar rpsb"><div class="fsearch stms2">${ic('search')}<input id="hsQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="نام، شماره سند، پرسنل، مبلغ…" value="${esc(HS.q)}">${HS.q?'<button type="button" class="x" data-act="hsQClr" aria-label="پاک کردن جستجو">×</button>':''}</div></div>`;
  const O=HS.o==='d'?rows.slice().reverse():rows,V=O.slice(0,HS.lim);
  HS.cur={O,NO:new Map(rows.map((x,i)=>[x,i+1])),pay:days};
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
