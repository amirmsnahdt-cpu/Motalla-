/* ---- v110.9 موجودی هر کالا مثل آبشده ----
   صاحب اپ (عکس صفحه «موجودی کالاها» و پنجره اصلاح موجودی آبشده با «آبشده‌های موجود»): «لیست موجودی کالاها را می‌خواهم مثل آبشده».
   در پنجره «اصلاح موجودی» هر کالا (ساخته، متفرقه، سکه پارسیان، غیر طلا، سکه، ارز) حالا:
   ۱) «… های موجود»: هر ورودی (خرید/دریافت با همان کالا، یا موجودی اصلاح‌شده) یک تکه است؛ خروجی‌ها (فروش/تحویل) از قدیمی‌ترین تکه کم می‌شوند
      (مثل abBase)؛ تکه‌های باقی‌مانده با «از مشتری · روز · سند» و وزن/تعداد. اگر بیش از ورودی فروخته شده، کارت قرمز «بیش از ورودی فروخته شده».
   ۲) «گردش این کالا»: آخرین حرکت‌ها (+ ورود / − خروج) با مشتری، روز و شماره سند؛ زدن ردیف = دیدن همان سند.
   فقط نمایش؛ حساب موجودی همان gdStockAll است (همان کلید هر ردیف، همان مبنای cfg.gstk). */
const GPU=k=>XA[k]||gCat(k)==='سایر';/* کالای شمارشی (بدون وزن) */
// v132.6 خواسته صاحب اپ، اتصال گردش متفرقه به سند مبدأ
function gdMoves(k){if(!k||k==='آبشده'||(typeof STK_SH!=='undefined'&&k===STK_SH))return [];const L=[];
  /* v129.0 خواسته صاحب اپ: گردش کالا و مانده انبار یک منبع داشته باشند. */ gdStockAll('',(key,w,n,at,date,ctx)=>{
    if(key!==k||!ctx)return;
    const {c,t,o,i}=ctx,v=GPU(k)?n:w;if(!v)return;
    L.push({at,date,s:v>0?1:-1,w:Math.abs(w),n:Math.abs(n),move:ctx.move,cu:ctx.move?stockCaption(ctx.move,v>0):cuName(c),cuId:c.id,tx:t.id,no:t.no,ds:dsOf(o),ay:+o.ay||0,i,ph:xrPh(o)})
  },true);
  return L.sort((a,b2)=>a.at<b2.at?-1:a.at>b2.at?1:0)}
/* تکه‌های موجود (FIFO) */
function gdPieces(k){const U=GPU(k),M=gdMoves(k),b=(gdC().gstk||{})[k],P=[];let over=0;const v=o=>U?o.n:o.w;
  if(b&&(+b.w||+b.n))P.push({base:1,at:String(b.at||''),date:b.at?String(b.at).slice(0,10):'',w:+b.w||0,n:+b.n||0,av:U?+b.n||0:+b.w||0});
  for(const m of M){if(m.s>0){P.push({...m,av:v(m)});continue}let r=v(m);for(const p of P){if(r<=0)break;if(p.av<=0)continue;const d=Math.min(p.av,r);p.av-=d;r-=d}if(r>0)over+=r}
  return {P:P.filter(p=>p.av>0.0004),over:Math.round(over*1000)/1000,M}}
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
function skPanel(k,tab,P,M,ab){
  const U=!ab&&GPU(k),unit=U?esc(XA[k]?.u||'عدد'):'گرم',fmtV=U?qFmt:wFmt,stock=gdStockAll().get(k);
  const net=abR3((U?stock?.n:stock?.w)||0),sum=abR3(P.reduce((s,p)=>s+p.av,0)),diff=abR3(sum-net);
  const amt=(v,signed=false)=>`<bdi dir="ltr">${signed?gdSg2(v,fmtV):gdSgn(v,fmtV)}</bdi> <small>${unit}</small>`;
  const delta=p=>ab?p.delta:p.s*(U?p.n:p.w);
  const bad=new Set();
  let balance=+(gdC().gstk?.[k]?.[U?'n':'w']||0);
  for(const p of M){
    const d=delta(p);balance=abR3(balance+d);
    if(p.unknown||p.over||!ab&&d<0&&balance<0){bad.add(p)}
  }
  const moving=tab==='moves',rows=moving?M.slice().reverse():P.slice().reverse();
  const head=`<div class="sqbalance"><div><span>${ic('skScale')} موجودی خالص</span><strong>${amt(net)}</strong></div><div><span>${ic('skBox')} جمع ${fmt(P.length)} ${U?'ردیف':'تکه'}</span><strong>${amt(sum)}</strong></div></div>`;
  const warning=diff?`<div class="sqalert">${ic('info')}<div><b>${amt(Math.abs(diff))} اختلاف</b><p>${diff>0?'بخشی از خروج به ورودی مشخصی وصل نیست.':'جمع تکه‌ها کمتر از خالص انبار است.'} سندهای گردش را بررسی کنید.</p>${moving?'':`<button data-act="skTab" data-tab="moves">بررسی گردش ${ic('chev')}</button>`}</div></div>`:'';
  const hint=ab&&M.some(p=>p.estimated)?'<p class="sqhint">خروج‌های بدون تکهٔ مشخص به‌صورت تخمینی از قدیمی‌ترین ورودی‌ها کم شده‌اند.</p>':'';
  const item=p=>{
    const d=moving?delta(p):p.av,cls=moving?d>0?'in':'out':'piece',full=U?p.n:p.w;
    const desc=[p.old,p.move?.n?qFmt(p.move.n)+' عدد · '+wFmt(p.move.w)+' گرم':p.move?.by,moving?(d>0?'ورود':'خروج'):p.base?'اصلاح دستی':'',p.sh?'شرطی':!U&&p.ay?'عیار '+toFa(String(p.ay))+(ab&&!ayValid(p.ay)?' · نیاز به بررسی':''):'',p.lab,p.ang?'انگ '+toFa(String(p.ang)):'',p.ds].filter(Boolean).join(' · ');
    const info=[p.date?payLab(p.date):'',p.no?'سند '+toFa(String(p.no)):''].filter(Boolean).join(' · ');
    const note=p.unknown?'خروج بدون تکه مشخص':p.over?'بیش از وزن تکه':bad.has(p)?'مانده منفی پس از خروج':p.estimated?'تخمینی':'';
    const name=p.base?'موجودی اولیه':p.cu||'سند انبار';
    const local=p.base||p.move&&!p.no;
    return `<${local?'div':`button type="button" data-act="gdMvGo" data-cu="${esc(String(p.cid??p.cuId))}" data-tx="${esc(String(p.tx))}"`} class="sqitem ${p.old?'sqold':cls}">
    ${!moving&&p.ph?.length?skPhH(p.ph,name):`<span class="sqicon">${ic(moving?d>0?'dIn':'dOut':p.base?'edit':'skBox')}</span>`}
    <span class="sqmid"><b>${esc(name)}</b><small>${esc(info)}</small><span>${esc(desc)}</span>${note?`<em>${note}</em>`:''}</span>
    <span class="sqqty"><strong>${amt(d,moving)}</strong>${!moving&&p.av<full-.0004?`<small>از ${fmtV(full)}</small>`:''}</span>${local?'':ic('chev')}</${local?'div':'button'}>`
  };
  const past=moving?[]:skHistory(k);
  return head+warning+hint+`<div class="sqcaption"><b>${moving?'گردش':U?'ردیف‌های موجود':'تکه‌های موجود'} ${esc(XA[k]?.t||k)}</b><small>${moving?fmt(rows.length)+' حرکت':P.some(p=>!p.base&&(!p.move||p.no))?'لمس ردیف برای دیدن سند':''}</small></div>
  <div class="sqlist">${rows.map(item).join('')||`<p class="sqhint">${moving?'گردشی ثبت نشده است':'موردی در انبار باقی نمانده است'}</p>`}</div>`+(past.length?`
  <div class="sqoldhead">${ic('sort')} سوابق خرید و دریافت · ${fmt(past.length)} ردیف</div>
  <div class="sqlist sqarchive"><p>مقدار اولیه پیش از آخرین اصلاح · خارج از موجودی فعلی</p>${past.map(item).join('')}</div>`:'')
}
/* v128.9 خواسته صاحب اپ: باز کردن سند اصلی از موجودی و برگشت به فهرست */ ACT.gdMvGo=d=>{
  const c=custs.find(z=>!z.del&&String(z.id)===String(d.cu)),t=c?.txs?.find(x=>!x.del&&String(x.id)===String(d.tx));
  if(!c||!t||!cuSeen(c)){toast('سند در دسترس نیست',true);return}
  SKX=null;invOpen(c.id,t.id)
};
