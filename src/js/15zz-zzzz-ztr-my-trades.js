// v131.1 خواسته صاحب اپ: خرید و فروش شخصی کنار آخرین سند. تاریخ، تاریخ خود سند است.
// v131.4 خواسته صاحب اپ، نشان گزارش شخصی و نشان اختصاصی هر نوع معامله
IC.myTrade='<path d="M3 9h11l1 11H2L3 9Zm2.5 2V7a3 3 0 0 1 6 0v4M15 4h3l4 4-5 5"/><circle cx="17.5" cy="7.5" r=".7"/>';
const myTradeAllowed=()=>!!ME&&can('debt')&&secOk('x:myTrade');
// v138.8 خواسته صاحب اپ، مدیر کل و افراد مجاز بین خودم و همه جابه‌جا می‌شوند.
const myTradeAll=()=>myTradeAllowed()&&can('tradeAll');
// v140.2 خواسته صاحب اپ، میانبرهای هم‌تراز در نوار حساب‌ها با عنوان خوانا.
IC.tradeDay='<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7.5 3v4m9-4v4M3 10h18M8 17v-2m4 2v-4m4 4v-3"/>';
IC.cuOut='<path d="M12 3v11m-4-4 4 4 4-4M4 13v4a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4v-4"/>';
function myTradeActions(){
  const trade=myTradeAllowed()?`<button type="button" data-act="myTrade" aria-label="معاملات روز، خرید و فروش من"><i>${ic('tradeDay')}</i>معاملات روز</button>`:'';
  const out=cuExportAllowed()?`<button type="button" data-act="cuExport" aria-label="خروجی مشتریان، اکسل و PDF"><i>${ic('cuOut')}</i>خروجی</button>`:'';
  return `<div class="myTradeActions cuTools" role="group" aria-label="کارهای حساب مشتریان">${trade}${out}${cuLastBtn()}</div>`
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
  // نمونهٔ ۱۴۰٫۱، خواسته صاحب اپ، جمع‌های قابل مقایسه و دسترسی مستقیم به سندهای هر نفر
  const people=tradePeople(S);
  return `<details class="tradeBreak"${S.folded?'':' open'}>
    <summary>${ic('users')}به تفکیک پرسنل<small>${fmt(people.length)} نفر</small>${ic('chev')}</summary>
    <div class="tradeGrid"><b>ثبت‌کننده</b><span class="trade-b">خرید</span><span class="trade-s">فروش</span></div>
    ${people.map(g=>`<button type="button" class="tradeGrid" data-act="tradePerson" data-owner="${esc(g.key)}"><span>${esc(g.name)}<small>${fmt(g.count)} سند</small></span>${['b','s'].map(k=>`<b style="--td:${Math.max(1,fmt(g[k]).length/13)}" class="trade-${k}${g[k]?'':' zero'}"><bdi dir="ltr">${fmt(g[k])}</bdi></b>`).join('')}${ic('back')}</button>`).join('')}
  </details>`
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
// نمونهٔ ۱۴۰٫۵، خواسته صاحب اپ، جمع همهٔ اسناد مجاز حفظ شود و ردیف‌های بلند به‌تدریج ساخته شوند.
function myTradeHTML(S,page){
  const {day,tab,all,person}=S;
  const rows=person?S.rows?.filter(r=>r.ownerKey===person.key):S.rows;
  if(all&&!myTradeAll())return '';
  const scope=myTradeAll()?`<div class="tradeScope" role="group" aria-label="ثبت‌کنندهٔ سند"><button data-act="tradeScope" data-s="mine" aria-pressed="${!all}">${ic('user')}خودم</button><button data-act="tradeScope" data-s="all" aria-pressed="${!!all}">${ic('users')}همه</button></div>`:'';
  const tiles=[['b','خرید','dBuy'],['s','فروش','dSell']];
  const match=(r,k)=>k==='b'?r.b>0:r.s>0||r.discount>0;
  const header=`<div class="sh-h tradeHead"><i class="tradeIcon">${ic('myTrade')}</i><div><b>${person?'خرید و فروش':all?'خرید و فروش همه':'خرید و فروش من'}</b><small class="shsub">${ic(all?'users':'user')}${person?esc(person.name):all?'همهٔ پرسنل':esc(ME.name)} · به تومان</small></div><button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>`;
  const bar=`<div class="tradeDays"><button data-act="tradeCal">${ic('cal')}${esc(dates(day).fa)}${ic('chev')}</button>${[[0,'امروز'],[-1,'دیروز']].map(([n,l])=>`<button data-act="tradeDay" data-n="${n}" aria-pressed="${day===isoAdd(todayISO(),n)}">${l}</button>`).join('')}</div>`;
  const wrap=h=>header+'<div class="myTrade tradeReport">'+scope+bar+h+'</div>';
  if(!rows)return wrap(S.error?`<p role="alert">${esc(S.error)}</p><button class="btn" data-act="tradeRetry">${ic('back')} تلاش دوباره</button>`:'<p role="status">در حال دریافت گزارش…</p>');
  const cards=tiles.map(([k,label,icon])=>{
    const list=rows.filter(r=>match(r,k));
    const total=fmt(list.reduce((sum,r)=>sum+r[k],0));
    return `<button class="trade-${k}" data-act="tradeTab" data-k="${k}" aria-pressed="${k===tab}"><span><i class="tradeIcon">${ic(icon)}</i>${label}<small>${fmt(list.length)} سند</small></span><b dir="ltr" style="--td:${Math.max(7,total.length*.54)}">${total}</b><i class="tradeWater" aria-hidden="true">${ic(icon)}</i></button>`
  }).join('');
  const chosen=tab?rows.filter(r=>match(r,tab)):rows;
  const rowsHTML=list=>list.map(r=>{
    const {c,t}=r,doc=t.type==='inv',el=doc?'button':'div';
    const sides=tiles.filter(([k])=>tab?k===tab:match(r,k));
    const badge=sides.length===1?sides[0]:['both','خرید و فروش','myTrade'];
    const values=sides.map(([k,label])=>`<b class="trade-${k}"><small>${label}</small> <bdi dir="ltr">${fmt(r[k])}</bdi></b>`).join('');
    return `<${el} class="tradeRow"${doc?` data-act="tradeDoc" data-cu="${esc(c.id)}" data-tx="${esc(t.id)}"`:''}><i class="tradeIcon trade-${badge[0]}" aria-hidden="true">${ic(badge[2])}</i><span class="tradePerson"><strong>${esc(cuName(c))}</strong><small class="tradeMeta"><span>${ic('inv')}${t.no?'سند '+esc(toFa(t.no)):'ثبت قدیمی'}</span>${tradeTime(t)}</small>${r.discount&&tab!=='b'?`<small class="tradeDiscount">تخفیف ${fmt(r.discount)}</small>`:''}${all&&!person?`<small class="tradeAuthor">${ic('user')}${esc(r.author||'ثبت‌کننده نامشخص')}</small>`:''}</span><span class="tradeValue">${values}</span>${doc?ic('back'):''}</${el}>`
  }).join('');
  let end=chosen.length;
  if(page){
    const target=page.tx==null?-1:chosen.findIndex(r=>String(r.t.id)===page.tx&&String(r.c.id)===page.cu);
    end=Math.min(end,Math.max(48,Math.ceil(page.top/54)+24,target+20));
    if(end<chosen.length)page.append=ledger=>{
      const next=Math.min(end+32,chosen.length);
      ledger.insertAdjacentHTML('beforeend',rowsHTML(chosen.slice(end,next)));
      end=next;
      if(end===chosen.length)page.append=null
    }
  }
  const list=rowsHTML(chosen.slice(0,end));
  return wrap(`${person?tradeBreakdown(S):''}<div class="tradeTotals">${cards}</div>${person?'':tradeBreakdown(S)}<div class="tradeTitle"><b>${ic('list')}${tab==='s'?'فروش‌ها':tab==='b'?'خریدها':'همه معاملات'} <small>${fmt(chosen.length)} سند</small></b>${tab?`<button data-act="tradeTab" data-k="">${ic('x')} نمایش همه</button>`:''}</div><div class="tradeLedger">${list||`<p class="tradeEmpty">${ic('inv')}برای این روز معامله‌ای ثبت نشده است.</p>`}</div>${S.ambiguous?'<p>اسناد قدیمیِ بدون شناسه به دلیل تشابه نام نمایش داده نمی‌شوند.</p>':''}${S.missing?'<p>بعضی سندهای شما هنوز همگام نشده‌اند. پس از همگام‌سازی دوباره گزارش بگیرید.</p>':''}`)
}
// v140.1 خواسته صاحب اپ، پنجره هنگام تعویض خودم و همه جمع نشود.
// فقط ورودی محاسبه در همین روز و پنجره مشترک است. مجوز هر محدوده را سرور تعیین می‌کند.
function tradeVisible(){
  return !$('ov').classList.contains('hide')&&$('sheet').querySelector('.myTrade')
}
// v140.4 خواسته صاحب اپ، انتخاب تاریخِ گزارش را در همان پنجره انجام بده.
const tradeCalendar=()=>cal.o?.inPlace&&!$('ov').classList.contains('hide')&&$('sheet').querySelector('.calg');
const tradePoolValid=p=>p&&p.source===custs&&p.version===DVN.m_custs&&p.user===ME;
function tradeDraw(S,top=0,hold=0,restore){
  const box=$('sheet'),page={top,tx:restore?.tx,cu:restore?.cu},html=myTradeHTML(S,page);
  tradeUnbindRows();
  if(!tradeVisible()&&!tradeCalendar())sheet(html);
  else{
    // sheetKeep برای هر بار تعویض، scrollTop همهٔ فرزندان را می‌خواند.
    box.classList.remove('swap');
    box.innerHTML=html
  }
  if(hold){
    const body=box.querySelector('.myTrade');
    body.style.minHeight=hold+'px';
    body.style.alignContent='start'
  }
  if(page.append){
    const ledger=box.querySelector('.tradeLedger');
    const more=()=>{
      if(!ledger.isConnected||!myTradeActive(S)||!page.append){tradeUnbindRows();return}
      if(box.scrollHeight-box.scrollTop<box.clientHeight*2.5)page.append(ledger)
    };
    box.addEventListener('scroll',more,{passive:true});
    tradeRowsOff=()=>box.removeEventListener('scroll',more)
  }
  box.scrollTop=top
}
let tradeRowsOff=null;
function tradeUnbindRows(){tradeRowsOff?.();tradeRowsOff=null}
// v140.4 خواسته صاحب اپ، حفظ تاریخ، فیلتر و جای فهرست پس از بازبینی دسترسی.
function tradeRefreshScope(){
  const S=myTradeState,box=$('sheet'),group=box.querySelector('.tradeBreak');
  const pos={top:box.scrollTop,folded:group?!group.open:!!S.folded,owner:S.person?.key};
  // روی سندِ در حال مشاهده برگرد، حتی اگر بالاتر از آن سند دیگری اضافه شده باشد.
  const rect=box.getBoundingClientRect();
  const el=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2)?.closest('[data-act=tradeDoc]');
  if(el&&box.contains(el))Object.assign(pos,{cu:el.dataset.cu,tx:el.dataset.tx,offset:el.offsetTop-pos.top});
  S.pool=null;
  return myTradeShow(S.day,S.all,S.tab,null,pos)
}
function tradeRestore(pos){
  if(!myTradeAllowed()||cur!=='custs'||!$('ov').classList.contains('hide'))return;
  if(pos.all&&!myTradeAll())return myTradeShow(pos.day);
  return myTradeShow(pos.day,pos.all,pos.tab,null,pos)
}
async function myTradeShow(day,all=false,tab='',person=null,restore=null){
  if(!myTradeAllowed()||cur!=='custs'||all&&!myTradeAll())return;
  const prev=myTradeState,box=$('sheet'),open=tradeVisible();
  const hold=open?Math.min(open.offsetHeight,box.offsetHeight-open.offsetTop):tradeCalendar()?cal.o.height:restore?.height;
  const S=myTradeState={uid:ME.id,day,all,tab,person:all?person:null,rows:null,folded:!!restore?.folded};
  const active=()=>myTradeActive(S)&&tradeVisible();
  // هنگام بازبینی مجوزها، دادهٔ قبلی فوراً حذف شود و قاب در جای قبلی بماند.
  const y=restore?.top||0;
  tradeDraw(S,y,hold?hold+y:0);
  if(y){
    const status=box.querySelector('.myTrade [role=status]');
    if(status)status.style.marginBlockStart=y+'px';
    box.scrollTop=y
  }
  try{
    if(pendN())await syncNow();
    if(!active())return;
    const scope=all?'all':'mine';
    const pool=S.pool=open&&prev?.day===day&&tradePoolValid(prev.pool)?prev.pool:
      {source:custs,version:DVN.m_custs,user:ME,rows:myTradeRows(day),pending:{}};
    // در لمس‌های سریع فقط درخواست در حال اجرای همان محدوده را به اشتراک بگذار.
    if(!pool.pending[scope]){
      const customers=[...new Set(pool.rows.map(a=>String(a.c.id)))];
      pool.pending[scope]=api('/api/my-trades',{day,scope,customers}).finally(()=>{delete pool.pending[scope]})
    }
    const res=await pool.pending[scope];
    if(!active())return;
    if(res.uid!==S.uid)throw Error('کاربر تغییر کرده است. گزارش را دوباره باز کنید.');
    if(res.scope!==scope)throw Error('گزارش در دسترس نیست.');
    if(all&&(!Array.isArray(res.ownerKeys)||!Array.isArray(res.authors)||res.ownerKeys.length!==res.docs.length||res.authors.length!==res.docs.length))throw Error('اطلاعات ثبت‌کننده کامل نیست.');
    const ids=new Map(res.docs.map((pair,i)=>[JSON.stringify(pair),i]));
    const candidates=tradePoolValid(pool)?pool.rows:myTradeRows(day);
    const rows=[];
    for(const r of candidates){
      const i=ids.get(myTradeKey(r.c,r.t));
      if(i===undefined||!cuSeen(r.c))continue;
      rows.push(all?{...r,author:res.authors[i],ownerKey:res.ownerKeys[i]}:r)
    }
    S.rows=rows;
    if(restore?.owner&&all){
      const match=rows.find(r=>r.ownerKey===restore.owner);
      S.person={key:restore.owner,name:match?.author||'بدون معامله'}
    }
    S.ambiguous=res.ambiguous;
    S.missing=!all&&candidates.some(({c,t})=>t.authorId===S.uid&&!ids.has(myTradeKey(c,t)))
  }catch(e){S.error=e.message||'گزارش دریافت نشد'}
  if(!active())return;
  if(S.error)S.retry=restore;
  tradeDraw(S,restore?.top||0,0,restore);
  // جای خود سند را نگه دار، حتی وقتی ردیفی بالاتر از آن اضافه یا حذف شده است.
  if(restore?.tx!=null&&S.rows){
    const row=Array.from(box.querySelectorAll('[data-act=tradeDoc]')).find(el=>el.dataset.cu===restore.cu&&el.dataset.tx===restore.tx);
    if(row)box.scrollTop=row.offsetTop-restore.offset
  }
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
ACT.tradeRetry=()=>{const S=myTradeState;if(myTradeActive(S))return myTradeShow(S.day,S.all,S.tab,S.person,S.retry)};
function tradeChooseDay(S,day){
  if(!myTradeActive(S)){if(tradeCalendar())closeSheet();return}
  if(day>todayISO()){toast('امروز یا یکی از روزهای گذشته را انتخاب کنید',true);day=S.day}
  // همان روز و همان محدوده فقط اگر داده و دسترسی تغییر نکرده باشد.
  if(day===S.day&&S.rows&&tradePoolValid(S.pool)&&!pendN()&&S.rows.every(r=>cuSeen(r.c))){
    S.tab='';tradeDraw(S);return
  }
  return myTradeShow(day,S.all,'',S.person)
}
ACT.tradeDay=d=>tradeChooseDay(myTradeState,isoAdd(todayISO(),d.n==='-1'?-1:0));
ACT.tradeCal=()=>{
  const S=myTradeState,body=tradeVisible();
  if(!myTradeActive(S)||!body)return;
  const height=Math.min(body.offsetHeight,$('sheet').offsetHeight-body.offsetTop);
  openCal(S.day,day=>tradeChooseDay(S,day),{
    inPlace:true,height,title:'تاریخ سند',sub:S.all?'خرید و فروش همه':'خرید و فروش من',
    q:[[0,'امروز'],[-1,'دیروز'],[-7,'هفته پیش']]
  })
};
ACT.tradeTab=d=>{
  const S=myTradeState;if(!myTradeActive(S)||!S.rows)return;
  const group=$('sheet')?.querySelector('.tradeBreak');
  if(group)S.folded=!group.open;
  S.tab=S.tab===d.k?'':d.k;tradeDraw(S,$('sheet').scrollTop)
};
ACT.tradeDoc=async (d,event)=>{
  const S=myTradeState;if(!myTradeActive(S)||!S.rows)return;
  const r=S.rows.find(({c,t,ownerKey})=>(!S.person||ownerKey===S.person.key)&&String(c.id)===d.cu&&String(t.id)===d.tx);
  if(!r||S.opening||!tradeVisible())return;
  const clicked=event?.target?.closest('[data-act=tradeDoc]')||
    Array.from($('sheet').querySelectorAll('[data-act=tradeDoc]')).find(el=>el.dataset.cu===d.cu&&el.dataset.tx===d.tx);
  if(!clicked)return;
  // v138.8 خواسته صاحب اپ، سند دیگران پس از لغو دسترسی از فهرست باز نماند.
  if(S.all){
    S.opening=true;
    try{
      const res=await api('/api/my-trades',{day:S.day,scope:'all',customers:[String(r.c.id)]});
      if(!myTradeActive(S)||!tradeVisible()||!clicked.isConnected)return;
      if(res.uid!==S.uid||res.scope!=='all'||!res.docs.some((pair,i)=>JSON.stringify(pair)===myTradeKey(r.c,r.t)&&res.ownerKeys?.[i]===r.ownerKey))return myTradeShow(S.day,true,S.tab,S.person)
    }catch(e){
      if(myTradeActive(S)&&tradeVisible()&&clicked.isConnected){toast(e.message||'دسترسی بررسی نشد',true);return myTradeShow(S.day)}
      return
    }finally{S.opening=false}
    if($('ov').classList.contains('hide')||!$('sheet')?.querySelector('.myTrade'))return
  }
  const c=CU().find(c=>c.id===r.c.id);
  if(!c||!cuSeen(c)||!c.txs?.some(t=>t.id===r.t.id&&t.date===S.day&&t.type==='inv'&&!t.del&&!t.draft))return myTradeShow(S.day,S.all,S.tab,S.person);
  // v140.1 خواسته صاحب اپ، جای گزارش فقط روی همان پلهٔ برگشت در حافظه بماند.
  const box=$('sheet'),group=box.querySelector('.tradeBreak');
  const pos={day:S.day,all:S.all,tab:S.tab,owner:S.person?.key,folded:group?!group.open:!!S.folded,
    top:box.scrollTop,height:box.offsetHeight-box.querySelector('.myTrade').offsetTop,
    cu:d.cu,tx:d.tx,offset:clicked.offsetTop-box.scrollTop};
  myTradeState=null;
  invOpen(c.id,r.t.id);PARENT.inv='custs';
  const frame=cuTop();
  if(cur==='inv'&&frame?.from==='custs'&&frame.child==='inv'&&frame.user===S.uid)frame.trade=pos
};
