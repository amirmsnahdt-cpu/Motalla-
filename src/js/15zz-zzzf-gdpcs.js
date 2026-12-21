/* ---- v110.9 موجودی هر کالا مثل آبشده ----
   صاحب اپ (عکس صفحه «موجودی کالاها» و پنجره اصلاح موجودی آبشده با «آبشده‌های موجود»): «لیست موجودی کالاها را می‌خواهم مثل آبشده».
   در پنجره «اصلاح موجودی» هر کالا (ساخته، متفرقه، سکه پارسیان، غیر طلا، سکه، ارز) حالا:
   ۱) «… های موجود»: هر ورودی (خرید/دریافت با همان کالا، یا موجودی اصلاح‌شده) یک تکه است؛ خروجی‌ها (فروش/تحویل) از قدیمی‌ترین تکه کم می‌شوند
      (مثل abBase)؛ تکه‌های باقی‌مانده با «از مشتری · روز · سند» و وزن/تعداد. اگر بیش از ورودی فروخته شده، کارت قرمز «بیش از ورودی فروخته شده».
   ۲) «گردش این کالا»: آخرین حرکت‌ها (+ ورود / − خروج) با مشتری، روز و شماره سند؛ زدن ردیف = دیدن همان سند.
   فقط نمایش؛ حساب موجودی همان gdStockAll است (همان کلید هر ردیف، همان مبنای cfg.gstk). */
const GPU=k=>XA[k]||k!=='سکه'&&gCat(k)==='سایر';
// v132.6 خواسته صاحب اپ، اتصال گردش متفرقه به سند مبدأ
function gdMoves(k,draft){if(!k||k==='آبشده'||(typeof STK_SH!=='undefined'&&k===STK_SH))return [];const L=[];
  // v134.8 خواسته صاحب اپ، سند در حال ویرایش فقط یک بار در ماندهٔ هر ورودی اثر دارد.
  const collect=(key,w,n,at,date,ctx)=>{
    if(draft?.old&&ctx?.t===draft.old)return;
    if(key!==k||!ctx)return;
    const {c,t,o,i}=ctx,v=GPU(k)?n:w;if(!v)return;
    const lotKey=JSON.stringify([c.id,t.at0||t.at||t.id,o.pat||i,i]);
    L.push({lotKey,lot:o.stockLot,at,date,s:v>0?1:-1,w:Math.abs(w),n:Math.abs(n),move:ctx.move,cu:ctx.move?stockCaption(ctx.move,v>0):cuName(c),cuId:c.id,tx:t.id,no:t.no,ds:dsOf(o),ay:+o.ay||0,i,ph:xrPh(o)})
  };
  gdStockAll('',collect,true);
  if(draft)stockWalk([draft.c],gdC(),'',collect,true);
  return L.sort((a,b2)=>a.at<b2.at?-1:a.at>b2.at?1:0)}
/* تکه‌های موجود (FIFO) */
function gdPieces(k,draft){
  const U=GPU(k),M=gdMoves(k,draft),b=(gdC().gstk||{})[k],P=[],lots=new Map();
  let over=0,first=0;
  if(b&&(+b.w||+b.n)){
    const base={base:1,lotKey:'base:'+String(b.at||''),at:String(b.at||''),date:stockDay(b.at),w:+b.w||0,n:+b.n||0,av:U?+b.n||0:+b.w||0};
    P.push(base);lots.set(base.lotKey,base)
  }
  for(const m of M){
    let rest=U?m.n:m.w,count=m.n;
    if(m.s>0){
      const p={...m,av:rest,left:m.n};
      P.push(p);lots.set(m.lotKey,p);continue
    }
    const take=p=>{
      if(!p||p.av<=0||rest<=0)return;
      const used=Math.min(p.av,rest);
      if(!U&&p.n){const n=Math.min(p.left??p.n,count);p.left=(p.left??p.n)-n;count-=n}
      p.av=abR3(p.av-used);rest=abR3(rest-used)
    };
    if(m.lot)take(lots.get(m.lot));
    while(rest>0&&first<P.length){take(P[first]);if(P[first].av<=0)first++}
    over+=rest
  }
  return {P:P.filter(p=>p.av>0.0004),over:abR3(over),M}
}
/* v129.2 خواسته صاحب اپ: خالص انبار، علت اختلاف و سند هر حرکت در دو نمای مجزا. */ function gdPcsHTML(k,tab){
  const {P,M}=gdPieces(k);return skPanel(k,tab,P,M,false)
}
// v130.1 خواسته صاحب اپ: ورودی‌های قبل از اصلاح فقط برای مشاهده سند هستند و به موجودی یا انتخاب فروش برنمی‌گردند.
function skHistory(k){
  const cutoff=gdC().gstk?.[k]?.at,U=GPU(k),rows=[];
  if(!cutoff)return rows;
  gdStockAll('',(key,w,n,at,date,ctx)=>{
    if(key!==k||at>String(cutoff)||!ctx||ctx.move||(U?n:w)<=0)return;
    const {c,t,o}=ctx;
    if(!['buy','in'].includes(o.t)||!cuSeen(c))return;
    rows.push({old:o.t==='buy'?'خرید':'دریافت',at,date:date||t.date,cu:cuName(c),cuId:c.id,tx:t.id,no:t.no,
      av:U?n:w,w,n,sh:k===STK_SH,ay:+o.ay||0,lab:o.lab,ang:o.ang,ds:dsOf(o),ph:xrPh(o)})
  });
  return rows.sort((a,b)=>b.at.localeCompare(a.at))
}
// v137.0 خواسته صاحب اپ، جمع ورود و خروج و ماندهٔ پس از هر گردش، همراه با سابقهٔ اصلاح‌ها
function skMovementPanel(k,r,M){
  const rows=movRows(k).sort((a,b)=>a.at.localeCompare(b.at)||(+!!a.base)-(+!!b.base));
  const unit=skUnit(r),qty=(v,s)=>skAmt(v,unit,s);
  const sum=sg=>abR3(rows.reduce((a,z)=>a+(sg*z.d>0?Math.abs(z.d):0),0));
  const flags=new Map(M.filter(m=>m.over||m.unknown||m.estimated).map(m=>[m.tx+'|'+m.i,m.over?'بیش از وزن تکه':m.unknown?'خروج بدون تکهٔ مشخص':'تخمینی']));
  const html=rows.reverse().map(z=>{
    const incoming=(z.d||z.n)>0,link=z.tx!=null&&z.cuId!=null;
    const info=[z.date?payLab(z.date):'',z.cu].filter(Boolean).join(' · ');
    const title=(z.base?'اصلاح دستی':z.lb|| (incoming?'ورود':'خروج'))+(z.no?' · سند '+toFa(String(z.no)):'');
    const note=z.base&&z.fix.gap?'سابقهٔ قبل از این اصلاح کامل نیست':!z.base&&(z.run<0||z.count<0)?'ماندهٔ منفی':!incoming&&flags.get(z.tx+'|'+z.i);
    return `<${link?`button type="button" data-act="gdMvGo" data-cu="${esc(z.cuId)}" data-tx="${esc(z.tx)}"`:'div'} class="sqitem ${incoming?'in':'out'}">
      ${z.ph?.length?skPhH(z.ph,z.cu):`<span class="sqicon">${ic(z.base?'edit':incoming?'dIn':'dOut')}</span>`}
      <span class="sqmid"><b>${esc(title)}</b><small>${esc(info)}</small>${z.ds?`<small>${esc(z.ds)}</small>`:''}${note?`<em>${note}</em>`:''}</span>
      <span class="sqqty"><strong>${qty(z.d,true)}</strong><small>مانده ${qty(z.run)}</small>${!r.isX&&r.cn?`<small>${skAmt(z.n,'عدد',true)} · مانده ${gdSgn(z.count,qFmt)}</small>`:''}</span>
      ${link?ic('chev'):''}</${link?'button':'div'}>`
  }).join('');
  return skHeadline(r)+`<div class="sqlist">${skCell(ic('dIn')+' ورودی‌ها',qty(sum(1)),'skGreen')}${skCell(ic('dOut')+' خروجی‌ها',qty(sum(-1)),'skRed')}</div>
    <div class="sqcaption"><b>گردش به ترتیب ثبت</b><small>${fmt(rows.length)} حرکت</small></div>
    <div class="sqlist">${html||'<p class="sqhint">گردشی ثبت نشده است</p>'}</div>
    <p class="sqhint">آخرین حرکت بالاست. ${rows.some(z=>z.base)?'اختلاف اصلاح‌ها هم در جمع آمده است. ':''}برای دیدن سند روی ردیف آن بزنید.</p>`
}
function skPanel(k,tab,P,M,ab){
  const r=stkAll().find(z=>z.k===k);
  if(!r)return '';
  if(tab==='moves')return skMovementPanel(k,r,M);
  const U=!ab&&GPU(k),unit=U?esc(XA[k]?.u||'عدد'):'گرم',fmtV=U?qFmt:skGram,stock=gdStockAll().get(k);
  const net=abR3((U?stock?.n:stock?.w)||0),sum=abR3(P.reduce((s,p)=>s+p.av,0)),diff=abR3(sum-net);
  const amt=(v,signed=false)=>`<bdi dir="ltr">${signed?gdSg2(v,fmtV):gdSgn(v,fmtV)}</bdi> <small>${unit}</small>`;
  const rows=P.slice().reverse();
  const head=skHeadline(r)+`<div class="sqlist">${skCell('جمع ردیف‌های باقی‌مانده',amt(sum))}${skCell('اختلاف با مانده',amt(diff,true),diff?'skRed':'skGreen')}</div>`;
  const warning=diff?`<div class="sqalert">${ic('info')}<div><b>${amt(Math.abs(diff))} اختلاف</b><p>${diff>0?'بخشی از خروج به ورودی مشخصی وصل نیست.':'جمع تکه‌ها کمتر از خالص انبار است.'} سندهای گردش را بررسی کنید.</p></div></div>`:'';
  const hint=(ab?M.some(p=>p.estimated):M.some(p=>p.s<0&&!p.lot))&&P.length?'<p class="sqhint">خروج‌های بدون تکهٔ مشخص به‌صورت تخمینی از قدیمی‌ترین ورودی‌ها کم شده‌اند.</p>':'';
  const item=p=>{
    const d=p.av,cls='piece',full=U?p.n:p.w;
    const desc=[p.old,p.move?.n?qFmt(p.move.n)+' عدد · '+wFmt(p.move.w)+' گرم':p.move?.by,p.base?'اصلاح دستی':'',p.sh?'شرطی':!U&&p.ay?'عیار '+toFa(String(p.ay))+(ab&&!ayValid(p.ay)?' · نیاز به بررسی':''):'',p.lab,p.ang?'انگ '+toFa(String(p.ang)):'',p.ds].filter(Boolean).join(' · ');
    const info=[p.date?payLab(p.date):'',p.no?'سند '+toFa(String(p.no)):''].filter(Boolean).join(' · ');
    const note=p.unknown?'خروج بدون تکه مشخص':p.over?'بیش از وزن تکه':p.estimated?'تخمینی':'';
    const name=p.base?'موجودی اولیه':p.cu||'سند انبار';
    const local=p.base||p.move&&!p.no;
    return `<${local?'div':`button type="button" data-act="gdMvGo" data-cu="${esc(String(p.cid??p.cuId))}" data-tx="${esc(String(p.tx))}"`} class="sqitem ${p.old?'sqold':cls}">
    ${p.ph?.length?skPhH(p.ph,name):`<span class="sqicon">${ic(p.base?'edit':'skBox')}</span>`}
    <span class="sqmid"><b>${esc(name)}</b><small>${esc(info)}</small><span>${esc(desc)}</span>${note?`<em>${note}</em>`:''}</span>
    <span class="sqqty"><strong>${amt(d)}</strong>${p.av<full-.0004?`<small>از ${fmtV(full)}</small>`:''}</span>${local?'':ic('chev')}</${local?'div':'button'}>`
  };
  const past=skHistory(k);
  return head+warning+hint+(r.n<0&&!U?`<p class="skError">${qFmt(-r.n)} عدد کسری تعداد</p>`:'')+`<div class="sqcaption"><b>ردیف‌های موجود</b><small>${fmt(rows.length)} ردیف</small></div>
  <div class="sqlist">${rows.map(item).join('')||'<p class="sqhint">موردی در انبار باقی نمانده است</p>'}</div>
  <button class="skBack" data-act="skTab" data-tab="moves">${ic('sort')} مشاهدهٔ گردش</button>`+(past.length?`
  <div class="sqoldhead">${ic('sort')} سوابق خرید و دریافت · ${fmt(past.length)} ردیف</div>
  <div class="sqlist sqarchive"><p>مقدار اولیه پیش از آخرین اصلاح · خارج از موجودی فعلی</p>${past.map(item).join('')}</div>`:'')
}
/* v128.9 خواسته صاحب اپ: باز کردن سند اصلی از موجودی و برگشت به فهرست */ ACT.gdMvGo=d=>{
  const c=custs.find(z=>!z.del&&String(z.id)===String(d.cu)),t=c?.txs?.find(x=>!x.del&&String(x.id)===String(d.tx));
  if(!c||!t||!cuSeen(c)){toast('سند در دسترس نیست',true);return}
  SKX=null;invOpen(c.id,t.id)
};
