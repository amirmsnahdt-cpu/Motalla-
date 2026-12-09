/* ---- v127.1 حواله طلا بین حساب‌ها ----
   صاحب اپ: «حواله طلایی هم داریم که از مشتری می‌خورد؛ مثلاً حواله طلایی وزن طلا از همکاری به همکار دیگر؛ در سندها و دریافت حواله هم».
   ردیف «حواله طلا» = ردیف طلای دریافت/پرداخت (xr in/out، cat «حواله») با hv:1 و طرف دیگر (cuId, cuName):
   • سند «دریافت» › «حواله طلا به مشتری»: مشتری سند به جای ما به حساب دیگری طلا می‌دهد → مشتری سند طلبکار طلا، طرف دیگر بدهکار طلا.
   • سند «پرداخت» › «حواله طلا از مشتری»: حساب دیگری به جای ما به مشتری سند طلا می‌دهد → برعکس.
   با ثبت سند، در حساب طرف دیگر خودکار یک سند طرف مقابل ساخته می‌شود (مثل حواله تومانی lnkMirror): ردیف مخالف با hm:1، t.lk = سند اصلی، ge = اثر طلا.
   طلا وارد مغازه نمی‌شود: موجودی کالا، تکه‌های کالا و گزارش‌های کالا آن را حساب نمی‌کنند (x.hv)؛ اجرت و سود ندارد؛ عکس اجباری ندارد.
   ویرایش و حذف از سند اصلی؛ «حذف از هر دو طرف» از هر دو سند. */
const ghvCu=x=>x&&x.cuId!=null&&x.cuId!==''?custs.find(z=>String(z.id)===String(x.cuId)&&!z.del):null;
/* فهرست طرف حواله: اول کسانی که این حواله حسابشان را صاف‌تر می‌کند (به آن‌ها طلا بدهکاریم / از آن‌ها طلا طلبکاریم)، با مانده طلای هر حساب */
function ghvOpts(q,x){const IN=x.t==='in',dOk=pDig(q),nq=nzName(toEn(q||'')),c0=String(sv&&sv.cuId);
  const L=CU().filter(c=>String(c.id)!==c0&&c.grp!=='بانک'&&(typeof cuSeen!=='function'||cuSeen(c))&&(!nq||cuHit(c,nq,dOk))).map(c=>[c,Math.round((cuBal(c).G||0)*1000)/1000]);
  const fit=z=>IN?z[1]>0:z[1]<0,P=L.filter(fit).sort((a,b)=>IN?b[1]-a[1]:a[1]-b[1]),O=L.filter(z=>!fit(z)).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
  return [...P,...O].slice(0,nq?30:40).map(([c,g])=>({v:c.id,t:cuName(c),sub:[c.grp||'',c.phone?toFa(c.phone):''].filter(Boolean).join('، ')||'حساب مشتری',amt:g?wFmt(Math.abs(g))+' گرم':'۰',lab:g?'طلا · '+ourLab(g):'طلا · تسویه',ico:'user',cls:g<0?'d':g>0?'c':'z'}))}
function ghvSteps(x){return [stS('cuId',x.t==='in'?'حواله به':'حواله از','','pick',()=>x.cuId,v=>{x.cuId=v;const c=CU().find(z=>String(z.id)===String(v));x.cuName=c?cuName(c):''},
    {search:1,ph:x.t==='in'?'طلا به حساب چه کسی؟ نام، شماره…':'طلا از حساب چه کسی؟ نام، شماره…',opts:q=>ghvOpts(q,x),lab0:v=>((CU().find(c=>String(c.id)===String(v))||{}).name),add:{t:'مشتری',form:1}}),
  stS('w','وزن','گرم','dec',()=>x.w,v=>x.w=v,{pzc:1}),stDsS(x),stS('ay','عیار','','int',()=>x.ay||750,stAyX(x))]}
/* سند طرف مقابل در حساب دیگر (از svCommit بعد از حواله‌های تومانی) */
function ghvMirror(c,t,x,no,now){const Y=custs.find(z=>String(z.id)===String(x.cuId));if(!Y||Y===c||Y.del)return null;
  const T=x.t==='in'?'out':'in',e=Math.round(-(+x.e||0)*1000)/1000;
  const r={t:T,a:'gold',pul:false,w:+x.w||0,q:0,ay:+x.ay||750,pg:0,pgM:false,cat:'حواله',hv:1,hm:1,cuId:c.id,cuName:cuName(c),n:x.n,q750:x.q750,amount:0,e};
  if(x.ds)r.ds=x.ds;if(Array.isArray(x.imgs)&&x.imgs.length){r.imgs=x.imgs.slice();r.img=x.imgs[0]}
  const m={id:nid++,type:'inv',dk:T,no,date:t.date||sv.date,rate:0,mz:0,items:[],xr:[r],tax:false,disc:0,sub:0,total:0,pays:[],note:'',lk:{cu:c.id,tx:t.id},at:now,by:who(),cn:cnNext(Y)};
  if(e)m.ge=e;(Y.txs=Y.txs||[]).push(m);Y.lastAt=now;return m}
function ghvCommit(c,t,no,now){for(const x of t.xr||[]){if(!x)continue;delete x.xfId;if(!x.hv||x.hm||x.cuId==null||x.cuId==='')continue;const m=ghvMirror(c,t,x,no,now);if(m)x.xfId=m.id}}
/* دکمه‌های ردیف حواله طلا در سند ثبت‌شده: رفتن به طرف دیگر + حذف از هر دو طرف */
function ghvBarH(x,c,t){if(!x||!x.hv||!c||!t||t.del)return '';const dl=can('docDel');
  if(x.hm)return `<span class="depb"><span class="depbb g" role="button" data-act="lkGo" data-fc="${esc(c.id)}" data-tx="${esc(t.id)}">${ic('open')}<span>سند اصلی</span></span>${dl?`<span class="depbb dl" role="button" data-act="lkDel" data-cu="${esc(c.id)}" data-tx="${esc(t.id)}">${ic('trash')}<span>حذف از هر دو طرف</span></span>`:''}</span>`;
  const Y=ghvCu(x);if(!Y)return '';
  return `<span class="depb"><span class="depbb g" role="button" data-act="ghvGo" data-cu="${esc(Y.id)}" data-x="${esc(x.xfId!=null?x.xfId:'')}">${ic('open')}<span>سند «${esc(cuName(Y))}»</span></span>${dl&&x.xfId!=null?`<span class="depbb dl" role="button" data-act="ghvDel" data-cu="${esc(Y.id)}" data-x="${esc(x.xfId)}">${ic('trash')}<span>حذف از هر دو طرف</span></span>`:''}</span>`}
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
