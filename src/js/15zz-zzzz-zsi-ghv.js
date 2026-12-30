/* ---- v127.1 حواله طلا بین حساب‌ها ----
   صاحب اپ: «حواله طلایی هم داریم که از مشتری می‌خورد؛ مثلاً حواله طلایی وزن طلا از همکاری به همکار دیگر؛ در سندها و دریافت حواله هم».
   ردیف «حواله طلا» = ردیف طلای دریافت/پرداخت (xr in/out، cat «حواله») با hv:1 و طرف دیگر (cuId, cuName):
   • سند «دریافت» › «حواله طلا به مشتری»: مشتری سند به جای ما به حساب دیگری طلا می‌دهد → مشتری سند طلبکار طلا، طرف دیگر بدهکار طلا.
   • سند «پرداخت» › «حواله طلا از مشتری»: حساب دیگری به جای ما به مشتری سند طلا می‌دهد → برعکس.
   با ثبت سند، در حساب طرف دیگر خودکار یک سند طرف مقابل ساخته می‌شود (مثل حواله تومانی lnkMirror): ردیف مخالف با hm:1، t.lk = سند اصلی، ge = اثر طلا.
   طلا وارد مغازه نمی‌شود: موجودی کالا، تکه‌های کالا و گزارش‌های کالا آن را حساب نمی‌کنند (x.hv)؛ اجرت و سود ندارد؛ عکس اجباری ندارد.
   ویرایش و حذف از سند اصلی؛ «حذف از هر دو طرف» از هر دو سند. */
const ghvCu=x=>x&&x.cuId!=null&&x.cuId!==''?custs.find(z=>String(z.id)===String(x.cuId)&&!z.del):null;
// v139.9 خواسته صاحب اپ، انتخاب از همهٔ مشتری‌ها در تسویهٔ طلا و ویرایش حواله.
function ghvSteps(x){return [remitParty(x),
  stS('w','وزن','گرم','dec',()=>x.w,v=>x.w=v,{pzc:1}),stDsS(x),stS('ay','عیار','','int',()=>x.ay??750,stAyX(x))]}
/* سند طرف مقابل در حساب دیگر (از svCommit بعد از حواله‌های تومانی) */
function ghvMirror(c,t,x,no,now){const Y=custs.find(z=>String(z.id)===String(x.cuId));if(!Y||Y===c||Y.del)return null;
  const T=x.t==='in'?'out':'in',e=Math.round(-(+x.e||0)*1000)/1000;
  const r={t:T,a:'gold',pul:false,w:+x.w||0,q:0,ay:+x.ay||750,pg:0,pgM:false,cat:'حواله',hv:1,hm:1,cuId:c.id,cuName:cuName(c),n:x.n,q750:x.q750,amount:0,e};
  // v133.8 خواسته صاحب اپ، مشخصات ثبت حواله در هر دو طرف یکسان است.
  Object.assign(r,rowOrigin(x));delete r._ld;
  if(x.ds)r.ds=x.ds;if(Array.isArray(x.imgs)&&x.imgs.length){r.imgs=x.imgs.slice();r.img=x.imgs[0]}
  const m={id:nid++,type:'inv',dk:T,no,date:t.date||sv.date,rate:0,mz:0,items:[],xr:[r],tax:false,disc:0,sub:0,total:0,pays:[],note:'',lk:{cu:c.id,tx:t.id},at:now,by:who(),cn:cnNext(Y)};
  if(e)m.ge=e;(Y.txs=Y.txs||[]).push(m);Y.lastAt=now;return m}
function ghvCommit(c,t,no,now){for(const x of t.xr||[]){if(!x)continue;delete x.xfId;if(!x.hv||x.hm||x.cuId==null||x.cuId==='')continue;const m=ghvMirror(c,t,x,no,now);if(m)x.xfId=m.id}}
/* دکمه‌های ردیف حواله طلا در سند ثبت‌شده: رفتن به طرف دیگر + حذف از هر دو طرف */
function ghvBarH(x,c,t){if(!x||!x.hv||!c||!t||t.del)return '';const dl=can('docDel');
  // v133.8 خواسته صاحب اپ، ابزارهای حواله طلا.
  if(x.hm)return rowTool('lkGo','open','سند اصلی',`data-fc="${esc(c.id)}" data-tx="${esc(t.id)}"`)+
    (dl?rowTool('lkDel','trash','حذف از هر دو طرف',`data-cu="${esc(c.id)}" data-tx="${esc(t.id)}"`,'danger'):'');
  const Y=ghvCu(x);if(!Y)return '';
  const a=`data-cu="${esc(Y.id)}" data-x="${esc(x.xfId??'')}"`;
  return rowTool('ghvGo','open','سند '+cuName(Y),a)+(dl&&x.xfId!=null?rowTool('ghvDel','trash','حذف از هر دو طرف',a,'danger'):'')}
ACT.ghvGo=d=>{const Y=custs.find(z=>String(z.id)===String(d.cu)&&!z.del);if(!Y){toast('حساب طرف حواله پیدا نشد',true);return}closeSheet();const m=(Y.txs||[]).find(z=>String(z.id)===String(d.x)&&!z.del);if(m){invOpen(Y.id,m.id);return}custId=Y.id;go('cust')};
ACT.ghvDel=d=>{const Y=custs.find(z=>String(z.id)===String(d.cu)),m=Y&&(Y.txs||[]).find(z=>String(z.id)===String(d.x)&&!z.del);if(!m){toast('سند طرف مقابل این حواله پیدا نشد؛ ردیف را از خود سند ویرایش کنید',true);return}ghvDelBoth(m,Y)};
/* حذف حواله طلا از هر دو طرف (t = سند طرف مقابل، mc = حساب آن): ردیف از سند اصلی با ویرایش عادی برداشته می‌شود، پس سند طرف مقابل هم با آن می‌رود */
function ghvDelBoth(t,mc){if(!t||!t.lk||t.del)return false;
  const C=custs.find(z=>String(z.id)===String(t.lk.cu)),T=C&&(C.txs||[]).find(z=>String(z.id)===String(t.lk.tx)&&!z.del);
  const one=()=>{t.del=true;t.delAt=new Date().toISOString();t.delBy=who();saveCu();logA('cust','حذف حواله طلا',(mc?cuName(mc):'')+' | سند '+toFa(t.no||''),{cu:mc&&mc.id});const v=$('view'),y=v?v.scrollTop:0;render();if(v)v.scrollTop=y;toast('حذف شد')};
  if(!C||!T){askConfirm('سند اصلی این حواله طلا پیدا نشد؛ همین طرف حذف شود؟','حذف',one);return true}
  const IX=new Set();(T.xr||[]).forEach((x,i)=>{if(x&&x.hv&&!x.hm&&String(x.xfId)===String(t.id))IX.add(i)});
  if(!IX.size){askConfirm('ردیف این حواله در سند اصلی «'+cuName(C)+'» پیدا نشد؛ همین طرف حذف شود؟','حذف',one);return true}
  const w=[...IX].reduce((s,i)=>s+(+T.xr[i].w||0),0),rest=(T.items||[]).length+(T.xr||[]).length+(T.pays||[]).length-IX.size;
  askConfirm('حذف حواله طلا '+wFmt(w)+' گرم\nاز هر دو حساب برداشته می‌شود:\n• «'+cuName(C)+'» (سند '+toFa(T.no)+')\n• «'+(mc?cuName(mc):'طرف مقابل')+'»\n'+(rest?'بقیه ردیف‌های سند '+toFa(T.no)+' سر جایش می‌ماند.':'سند '+toFa(T.no)+' ردیف دیگری ندارد و کامل حذف می‌شود.')+'\nمانده طلای هر دو حساب به قبل از این حواله برمی‌گردد.','حذف از هر دو طرف',()=>{
    const msg=cuName(C)+' ← → '+(mc?cuName(mc):'')+' | '+wFmt(w)+' گرم | سند '+toFa(T.no);
    if(!rest){const at=new Date().toISOString(),L=txLinked(C,T);T.del=true;T.delAt=at;T.delBy=who();L.forEach(x=>{x.t.del=true;x.t.delAt=at;x.t.delBy=who()});const DU=invDepOff(T);posDaySyncAll(1);saveCu();
      logA('cust','حذف حواله طلا از هر دو طرف',msg,{cu:C.id});if(cur==='inv')back();else{const v=$('view'),y=v?v.scrollTop:0;render();if(v)v.scrollTop=y}
      toast('حواله طلا از هر دو طرف حذف شد','','بازگردانی',()=>{T.del=false;L.forEach(x=>x.t.del=false);DU();posDaySyncAll(1);saveCu();render()});return}
    let R=null;try{R=docMake(C,s=>{Object.assign(s,invSv(C,T));s.edit={tx:T.id,no:T.no};s.xr=(s.xr||[]).filter((q,i)=>!IX.has(i))})}catch(e){console.error(e)}
    if(!R||!R.t){toast('سند «'+cuName(C)+'» ذخیره نشد؛ حواله را از خود آن سند حذف کنید',true);invOpen(C.id,T.id);return}
    if(!t.del){t.del=true;t.delAt=new Date().toISOString();t.delBy=who();saveCu()}
    logA('cust','حذف حواله طلا از هر دو طرف',msg,{cu:C.id,tx:R.t.id});
    if(cur==='inv')back();else{const v=$('view'),y=v?v.scrollTop:0;render();if(v)v.scrollTop=y}toast('حواله طلا از هر دو طرف حذف شد · سند «'+cuName(C)+'» به‌روز شد')});
  return true}

// v139.9 خواسته صاحب اپ، فقط انتخابگر حوالهٔ طلا با ماندهٔ حساب‌های مجاز.
// v139.9 خواسته صاحب اپ، جست‌وجو در همهٔ حساب‌های مجاز پیش از محدودکردن تعداد کارت‌ها.
function remitFilter(q,PW,data){
  const key=nzName(toEn(q)).replace(/٫/g,'.').replace(/(\d)[,٬،](?=\d)/g,'$1');
  if(!key)return null;
  const day=cuQDate(key),digits=pDig(key),match=ckQM(key,data);
  const number=key.replace(/^#|\s/g,''),numeric=/^\d+(?:\.\d+)?$/.test(number);
  const code=/^(?:کد|شماره مشتری)\s*[:#]?\s*(\d+)$/.exec(key);
  const inv=/^(?:(?:شماره |کد )?(?:سند|فاکتور)\s*[:#]?\s*|#)(\d+)$/.exec(key);
  const typed=CUFB.find(([k,t])=>k&&nzName(t)===key);
  return (c,r,g,x)=>{
    const id=String(c.id),account={R:Math.round(r-cuDisplayWait(c)),G:g,X:x};
    const hasTx=fn=>(c.txs||[]).some(t=>!t.del&&!t.draft&&!t.review&&fn(t));
    if(code)return String(c.cno||'').startsWith(code[1]);
    if(inv)return hasTx(t=>t.type==='inv'&&String(t.no??'').startsWith(inv[1]));
    if(day)return cuJarExact(c,key)||hasTx(t=>t.date===day);
    if(typed)return cuFOk(typed[0],account,c,PW);
    const allocated=cuWA.get(id)||0,free=cuWF.get(id)||0,wait=PW.get(id)||0;
    if(/^تخصیص ?(?:یافته|شده|خورده)$/.test(key))return !!allocated;
    if(/^(?:منتظر تخصیص|تخصیص ?(?:نیافته|نشده|نخورده))$/.test(key))return !!free;
    if(cuHit(c,key,digits))return true;
    const values=[account.R,g,...Object.values(x),allocated,free,wait];
    if(numeric&&values.some(v=>v&&String(Math.abs(v)).includes(number)))return true;
    if(!key.includes('.')&&ckCuQ(c,match,Math.abs(account.R)))return true;
    if(!numeric&&match){
      let info=data?.labels.get(c);
      if(!info){
        const names=[account.R&&'تومان',g&&'طلا گرم',...Object.keys(x).filter(k=>x[k]).map(k=>XA[k]?.t||k),
          ...[account.R,g,...Object.values(x)].filter(Boolean).map(ourLab),
          allocated&&'تخصیص شده تخصیص خورده',free&&'در لیست منتظر تخصیص تخصیص نخورده',wait&&'در انتظار تایید'];
        info={text:[cuName(c),c.grp,...names].filter(Boolean).join(' '),
          digits:[c.cno,c.phone,...values.filter(Boolean).map(Math.abs)].join('|')};
        data?.labels.set(c,info)
      }
      if(match(info.text,info.digits))return true
    }
    if(!numeric&&key.length<2&&!digits.qd)return false;
    return hasTx(t=>numeric&&String(t.no??'').startsWith(number)||t.date&&cuTxHit(t,key,digits))
  }
}
function remitPeers(q,dir,skipGold,PW=pendMap()){
  cuWPRe();
  const name=nzName(toEn(clean(q||''))),match=remitFilter(name,PW);
  const changes=new Map();
  const adjust=(id,r,g)=>{
    const key=String(id),v=changes.get(key)||{r:0,g:0};v.r+=r;v.g+=g;changes.set(key,v)
  };
  // ابتدا اثر نسخهٔ قبلی سند را برگردان، سپس سهم ردیف‌های دیگر همین پیش‌نویس را کم کن.
  const prev=sv.edit&&svCu()?.txs?.find(t=>String(t.id)===String(sv.edit.tx)&&!t.del);
  for(const x of prev?.xr||[])if(x?.hv&&!x.hm&&x.xfId!=null)adjust(x.cuId,0,+x.e||0);
  (sv.xr||[]).forEach((x,i)=>{if(x?.hv&&!x.hm&&i!==skipGold)adjust(x.cuId,0,-xrCalc(x,sv.rate).e)});
  (sv.pays||[]).forEach((p,i)=>{if(p.m==='cust')adjust(p.cuId,-pAmt(p),0)});
  const rows=[];
  for(const c of CU()){
    if(!ckEligiblePeer(c))continue;
    const d=changes.get(String(c.id)),b=cuBal(c);
    const r=Math.round(b.R+cuOwnLk(c)+(d?.r||0)),g=Math.round((b.G+(d?.g||0))*1000)/1000;
    const exact=!!name&&String(c.cno??'')===name;
    if(match&&!exact&&!match(c,r,g,b.X))continue;
    const relevant=dir==='in'?g>0:g<0;
    rows.push({c,r,g,x:b.X,exact,relevant})
  }
  return rows.sort((a,b)=>b.exact-a.exact||b.relevant-a.relevant||(+a.c.cno||0)-(+b.c.cno||0))
}
// v139.9 خواسته صاحب اپ، کارت مشترک حوالهٔ پولی و طلایی، بدون سقف پولی برای وزن.
function remitList(q,dir){
  const form=sv.qa||{},data=docSearchIndex(form,'gold:'+dir+':'+form.x?.i,()=>{
    const PW=pendMap();
    return {PW,labels:new WeakMap(),base:remitPeers('',dir,form.x?.i,PW)}
  });
  const {PW,base}=data,name=nzName(toEn(clean(q||''))),match=remitFilter(name,PW,data);
  docSearchWarm(data,base,true);
  const exact=c=>String(c.cno??'')===name;
  const rows=!match?base:base.filter(({c,r,g,x})=>exact(c)||match(c,r,g,x));
  if(match)rows.sort((a,b)=>exact(b.c)-exact(a.c));
  const limit=form.peerQuery===q?form.peerLimit||50:50;
  const opts=rows.slice(0,limit).map(({c,r,g,x},i)=>{
    const rule=peerGoldRule(c,dir,form.x?.i),open=rule.extra||rule.cap;
    const card=cuRowH(c,{R:r,G:g,X:x},i,PW,{asAccount:true,sw:false,act:open?'stPickV':'goldInfo',
      cls:'remitLine',at:open?' data-v="'+esc(c.id)+'"':' aria-disabled="true"'});
    const label=rule.extra==='zeroGold'?'حواله با مانده صفر':rule.extra==='growGold'?'افزایش '+(dir==='in'?'طلب':'بدهی')+' طلا':
      open?'قابل حواله '+wFmt(rule.cap/1000)+' گرم ۷۵۰':'بدون دسترسی یا ماندهٔ آزاد برای این حواله';
    const info='<span class="cashCap'+(open?' open':'')+'">'+label+'</span>';
    return '<div class="cashPeer">'+card.replace('</button>',info+'</button>')+'</div>'
  });
  const more=rows.length>limit?`<button type="button" class="remitMore" data-act="remitMore">نمایش بیشتر · ${fmt(rows.length-limit)} حساب دیگر</button>`:'';
  return `<div class="remitList docCash cuLs"><div class="c6l c6lb cuL">${opts.join('')||'<div class="remitNone">حسابی پیدا نشد</div>'}</div>${more}</div>`
}
ACT.remitMore=()=>{
  const el=$('stPk'),a=sv?.qa;if(!el||!a?.x?.hv)return;
  const q=a.sq||'',pos=el.querySelector('.remitList')?.scrollTop||0;
  a.peerLimit=(a.peerQuery===q?a.peerLimit||50:50)+50;a.peerQuery=q;
  el.innerHTML=remitList(q,a.x.t);el.querySelector('.remitList').scrollTop=pos
};
ACT.goldInfo=()=>toast(peerGoldBlocked,true);
function remitParty(x){
  const dir=x.t;
  return stS('cuId',dir==='in'?'حواله به':'حواله از','','pick',()=>x.cuId,v=>{
    const c=CU().find(z=>String(z.id)===String(v));
    if(!ckEligiblePeer(c)){toast('طرف حواله دیگر در دسترس نیست',true);return false}
    const rule=peerGoldRule(c,dir,x.i);
    if(!rule.extra&&!rule.cap){toast(peerGoldBlocked,true);return false}
    x.cuId=c.id;x.cuName=cuName(c)
  },{search:1,remit:dir,ph:'نام، کد، تلفن، بانک، سند، وزن…',lab0:()=>x.cuName||''})
}
