// v134.1 خواسته صاحب اپ، انتخاب از موجودی واقعی در فروش و دیدن مانده کنار تعداد یا وزن
const ssGroups=[['all','همه','skBox'],['c','سکه','skCoin'],['m','ساخته','ring'],['g','طلای خام','skBar'],['f','ارز','usd'],['o','سایر','tag']];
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
  const a=sv.qa,delta=new Map(),old=sv.edit&&svCu()?.txs?.find(t=>String(t.id)===String(sv.edit.tx));
  const add=(t,sign)=>stockWalk([{txs:[t]}],gdC(),'',(k,w,n)=>{
    const d=delta.get(k)||{w:0,n:0};d.w+=sign*w;d.n+=sign*n;delta.set(k,d)
  },true);
  if(old)add(old,-1);
  if(sv.items.length||sv.xr?.length)add({type:'inv',at:old?.at0||old?.at||ns(),date:sv.date,
    items:sv.items.filter((o,i)=>a.i!==i),xr:(sv.xr||[]).filter((o,i)=>a.x?.i!==i)},1);
  return delta
}
function saleRemaining(r,delta){
  const d=delta.get(r.k),w=abR3((r.w||0)+(d?.w||0)),n=abR3((r.n||0)+(d?.n||0));
  return {...r,w,n,v:r.isX?n:w}
}
function saleStockBtn(a,step){
  if(dkBk()||dkIO()||a.pk||!svCu())return '';
  const k=saleStockKey(a);
  if(step&&(!k||!['q','w','cnt','pc'].includes(step.k)))return '';
  let amount='';
  if(k){
    const stock=gdStockAll().get(k),r=saleRemaining({...stock,k,isX:!!GPU(k)},saleStockDelta());
    amount=`<span class="ssAmount${r.v<=0?' zero':''}">${r.v>0?stkVal(r):'ناموجود'}</span>`
  }
  return `<button type="button" class="ssOpen" data-act="saleStock" aria-haspopup="dialog">${ic('skBox')}<b>کالاهای موجود</b>${amount}${ic('chev')}</button>`
}
function saleStockList(){
  const delta=saleStockDelta(),hidden=new Set(gdC().ghide||[]);
  return stkAll().map(r=>saleRemaining(r,delta)).filter(r=>r.v>0&&!hidden.has(r.k))
}
function saleStockPanel(){
  const m=$('ssPanel')?.model;
  return cur==='sell'&&m&&sv?.qa===m.a&&svCu()?.id===m.cu?m:null
}
function saleStockPaint(m){
  const Q=srQ($('ssQ').value);
  const hits=m.list.filter(r=>(m.group==='all'||r.g===m.group)&&(!Q||srHit(r.t+' '+r.k,Q)))
    .sort((a,b)=>(b.k===m.key)-(a.k===m.key)||srRank(a.t,Q)-srRank(b.t,Q)||String(b.la).localeCompare(String(a.la))||a.t.localeCompare(b.t,'fa'));
  $('ssResultCount').textContent=fmt(hits.length);
  $('ssItems').innerHTML=hits.slice(0,m.limit).map(r=>{
    const same=r.k===m.key,extra=!r.isX&&r.n>0?`${qFmt(r.n)} عدد`:'';
    const group=ssGroups.find(g=>g[0]===r.g)?.[1]||'';
    const row=`<button type="button" class="ssRow${same?' selected':''}" data-act="salePick" data-k="${esc(r.k)}">
      <span class="av">${stkIc(r)}</span>
      <span class="ssInfo"><b>${esc(r.t)}</b><small>${[group,extra,same?'در حال فروش':''].filter(Boolean).join(' · ')}</small></span>
      <strong>${stkVal(r)}</strong>${ic(same?'check':'chev')}</button>`;
    return gimRow(row,r.k)
  }).join('')+(hits.length>m.limit?`<button type="button" class="ssMore" data-act="saleMore">${ic('plus')} نمایش بیشتر</button>`:'')||
    `<div class="ssEmpty">${ic('skBox')}${m.list.length?'کالایی با این مشخصات پیدا نشد':'کالایی با موجودی مثبت ثبت نشده است'}</div>`
}
ACT.saleStock=()=>{
  if(cur!=='sell'||!svCu()||stTag().D[0]!=='sell'||dkBk()||dkIO()||sv.qa.pk)return;
  qaRead();
  const a=sv.qa,key=saleStockKey(a),list=saleStockList();
  const m={a,key,list,cu:svCu().id,group:'all',limit:40};
  const groups=ssGroups.filter(([g])=>g==='all'||list.some(r=>r.g===g));
  sheet(`<div id="ssPanel"><div class="sh-h">${ic('skBox')}<b>کالاهای موجود</b><span id="ssResultCount"></span><button type="button" class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>
    <div class="ssFind">${ic('search')}<input type="search" id="ssQ" aria-label="جستجوی کالا" placeholder="نام کالا، سکه یا ارز…" autocomplete="off"></div>
    ${groups.length>2?`<div class="ssTabs">${groups.map(([g,name,s])=>`<button type="button" data-act="saleGroup" data-g="${g}" aria-pressed="${g==='all'}">${ic(s)}${name}</button>`).join('')}</div>`:''}
    <div id="ssItems"></div></div>`);
  $('ssPanel').model=m;
  $('ssQ').oninput=()=>{m.limit=40;saleStockPaint(m);$('ssItems').scrollTop=0};
  saleStockPaint(m)
};
ACT.saleGroup=d=>{
  const m=saleStockPanel();if(!m)return;
  m.group=d.g;m.limit=40;
  $('ssPanel').querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.g===m.group)));
  saleStockPaint(m);$('ssItems').scrollTop=0
};
ACT.saleMore=()=>{const m=saleStockPanel();if(m){m.limit+=40;saleStockPaint(m)}};
ACT.salePick=d=>{
  const m=saleStockPanel();if(!m)return;
  const a=m.a,o=a.x||a,k=d.k;
  if(k===m.key){closeSheet();return}
  if(o.i!=null){toast('برای فروش کالای دیگر، ابتدا ویرایش این ردیف را تمام کنید.',true);return}
  const choose=()=>{
    if(cur!=='sell'||sv?.qa!==a||svCu()?.id!==m.cu)return;
    const r=saleStockList().find(z=>z.k===k);
    if(!r){toast('موجودی این کالا تغییر کرده است. فهرست را دوباره باز کنید.',true);return}
    closeSheet();
    sv.qa={...qaBlank(),d:'sell'};
    const id=r.g==='c'||r.g==='f'?'a:'+k:k===STK_SH?'g:abs':k==='آبشده'?'g:ab':k==='متفرقه'?'g:misc':k==='سکه پارسیان'?'g:pz':'';
    if(id)ACT.dkF({id});
    else if(r.g==='o')xrStart(xrNew('sell',k,{fl:'one',fd:'sell'}));
    else ACT.qaK({k,fromStock:true});
  };
  if(m.key&&(o.w||o.q||o.cnt||o.ds||a.dq||o.ang||o.lab||o.amT||o.ajP||o.ajT||o.bc||o.pc||o.pg&&!o.pgA||xrPh(o).length)){
    askConfirm('با تغییر کالا اطلاعات واردشده در این ردیف پاک می‌شود. کالا عوض شود؟','تغییر کالا',choose);
  }else choose()
};
