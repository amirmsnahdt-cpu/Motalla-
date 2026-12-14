/* ---- v110.9 موجودی هر کالا مثل آبشده ----
   صاحب اپ (عکس صفحه «موجودی کالاها» و پنجره اصلاح موجودی آبشده با «آبشده‌های موجود»): «لیست موجودی کالاها را می‌خواهم مثل آبشده».
   در پنجره «اصلاح موجودی» هر کالا (ساخته، متفرقه، سکه پارسیان، غیر طلا، سکه، ارز) حالا:
   ۱) «… های موجود»: هر ورودی (خرید/دریافت با همان کالا، یا موجودی اصلاح‌شده) یک تکه است؛ خروجی‌ها (فروش/تحویل) از قدیمی‌ترین تکه کم می‌شوند
      (مثل abBase)؛ تکه‌های باقی‌مانده با «از مشتری · روز · سند» و وزن/تعداد. اگر بیش از ورودی فروخته شده، کارت قرمز «بیش از ورودی فروخته شده».
   ۲) «گردش این کالا»: آخرین حرکت‌ها (+ ورود / − خروج) با مشتری، روز و شماره سند؛ زدن ردیف = دیدن همان سند.
   فقط نمایش؛ حساب موجودی همان gdStockAll است (همان کلید هر ردیف، همان مبنای cfg.gstk). */
const GPU=k=>XA[k]||gCat(k)==='سایر';/* کالای شمارشی (بدون وزن) */
function gdMoves(k){if(!k||k==='آبشده'||(typeof STK_SH!=='undefined'&&k===STK_SH))return [];const L=[],b=(gdC().gstk||{})[k];
  for(const c of custs){if(!c||c.del||c.sys)continue;for(const t of c.txs||[]){if(!t||t.del||t.type!=='inv')continue;const at=t.at0||t.at;if(b&&b.at&&String(at||'')<=String(b.at))continue;
      const R=(o,s,w,n,i)=>L.push({at:String(at||''),date:t.date||'',s,w:+w||0,n:+n||0,cu:cuName(c),cuId:c.id,tx:t.id,no:t.no,ds:typeof dsOf==='function'?dsOf(o):'',ay:+o.ay||0,i,ph:xrPh(o)});
      (t.items||[]).forEach((it,i)=>{if(it&&it.k===k)R(it,-1,+it.w||0,+it.cnt||0,'i'+i)});
      (t.xr||[]).forEach((x,i)=>{if(!x||x.pul||x.ga||x.hv||x.cat==='مانده قبلی')return;const s=x.t==='buy'||x.t==='in'?1:-1;
        if(x.a==='gold'){if(x.cat==='مانده قبلی'||(x.cat==='آبشده'&&!x.pz))return;const kk=x.pz?'سکه پارسیان':!x.cat||x.cat==='تعویض'||x.cat==='مرجوعی'?'متفرقه':x.cat;if(kk===k)R(x,s,xrWt(x),+x.cnt||0,'x'+i)}
        else if(x.a===k)R(x,s,0,parseFloat(x.q)||0,'x'+i)})}}
  return L.sort((a,b2)=>a.at<b2.at?-1:a.at>b2.at?1:0)}
/* تکه‌های موجود (FIFO) */
function gdPieces(k){const U=GPU(k),M=gdMoves(k),b=(gdC().gstk||{})[k],P=[];let over=0;const v=o=>U?o.n:o.w;
  if(b&&(+b.w||+b.n))P.push({base:1,at:String(b.at||''),date:b.at?String(b.at).slice(0,10):'',w:+b.w||0,n:+b.n||0,av:U?+b.n||0:+b.w||0});
  for(const m of M){if(m.s>0){P.push({...m,av:v(m)});continue}let r=v(m);for(const p of P){if(r<=0)break;if(p.av<=0)continue;const d=Math.min(p.av,r);p.av-=d;r-=d}if(r>0)over+=r}
  return {P:P.filter(p=>p.av>0.0004),over:Math.round(over*1000)/1000,M}}
const gdQ=(k,v)=>GPU(k)?qFmt(v)+' '+esc((XA[k]||{}).u||'عدد'):wFmt(Math.round(v*1000)/1000)+' گرم';
const gdMvLab=m=>m.s>0?(m.i[0]==='i'?'ورود':'خرید / دریافت'):(m.i[0]==='i'?'فروش':'فروش / تحویل');
function gdPcsHTML(k){if(!k||k==='آبشده')return '';let R;try{R=gdPieces(k)}catch(err){console.warn('gdPieces',err);return ''}const {P,over,M}=R;if(!P.length&&!over&&!M.length)return '';const U=GPU(k);
  /* v121.5: تکه‌های موجود به شکل جدول ستونی (مثل آبشده و کیمیا): موجودی · عیار · شرح · دریافتی از (روز و سند زیرش) */
  const PH=P.some(p=>p.ph&&p.ph.length),ph0=PH?['عکس']:[],pw=PH?'40px ':'';
  const pc=P.length?`<div class="abpl gdpl"><div class="abph"><b>${esc(k)} · موجود</b><small>${toFa(P.length)} ${U?'ردیف':'تکه'} · ${gdQ(k,P.reduce((s,p)=>s+p.av,0))}</small></div>${skTblH(U?[...ph0,'موجودی','شرح','دریافتی از']:[...ph0,'موجودی','عیار','شرح','دریافتی از'],P.map(p=>{const full=U?p.n:p.w,part=p.av<full-0.0004,
      who=skC2(esc(p.base?'موجودی قبلی':p.cu||(p.i&&p.i[0]==='i'?'ورود':'خرید')),esc(p.base?'اصلاح موجودی'+(p.date?' · '+payLab(p.date):''):[p.date?payLab(p.date):'',p.no?'سند '+toFa(String(p.no)):''].filter(Boolean).join(' · ')));
      const q=skC2(U?qFmt(p.av):wFmt(Math.round(p.av*1000)/1000),part?'از '+(U?qFmt(full):wFmt(full)):U?esc((XA[k]||{}).u||'عدد'):'گرم');
      const f=PH?[skPhH(p.ph,p.cu)]:[];return {a:p.base?'':`data-act="gdMvGo" data-cu="${esc(String(p.cuId))}" data-tx="${esc(String(p.tx))}"`,c:U?[...f,q,skC2(esc(p.ds||'—')),who]:[...f,q,skC2(p.ay?toFa(String(p.ay)):'—'),skC2(esc(p.ds||'—')),who]}}),
    U?pw+'minmax(58px,.9fr) minmax(0,1.2fr) minmax(0,1.4fr)':pw+'minmax(58px,1fr) minmax(36px,.55fr) minmax(0,1.25fr) minmax(0,1.4fr)')}</div>`:'';
  const ov=over>0.0004?`<div class="bf3d r gdov"><span class="bf3di">${ic('x')}</span><span class="tx"><b>${gdQ(k,over)} بیش از ورودی فروخته شده</b><small>خرید یا موجودی قبلی این کالا ثبت نشده؛ با «اصلاح موجودی» درست می‌شود</small></span></div>`:'';
  const ML=M.slice(-25).reverse();
  const mv=ML.length?`<div class="abpl gdml"><div class="abph"><b>گردش این کالا</b><small>${toFa(M.length)} حرکت${M.length>ML.length?' · '+toFa(ML.length)+' آخر':''}</small></div>${ML.map(m=>`<button type="button" class="abpr gdmr ${m.s>0?'in':'out'}" data-act="gdMvGo" data-cu="${esc(String(m.cuId))}" data-tx="${esc(String(m.tx))}"><span class="gdms">${m.s>0?'+':'−'}</span><span class="tx"><b>${esc(gdMvLab(m))}${m.ds?' · '+esc(m.ds):''}</b><small>${esc([m.cu,m.date?payLab(m.date):'',m.no?'سند '+toFa(String(m.no)):''].filter(Boolean).join(' · '))}</small></span><span class="abpv"><b>${U?qFmt(m.n):wFmt(m.w)}</b><small>${U?esc((XA[k]||{}).u||'عدد'):'گرم'+(m.ay?' · عیار '+toFa(String(m.ay)):'')}</small></span></button>`).join('')}</div>`:'';
  return ov+pc+mv}
/* v128.9 خواسته صاحب اپ: باز کردن سند اصلی از موجودی و برگشت به فهرست */ ACT.gdMvGo=d=>{
  const c=custs.find(z=>!z.del&&String(z.id)===String(d.cu)),t=c?.txs?.find(x=>!x.del&&String(x.id)===String(d.tx));
  if(!c||!t||!cuSeen(c)){toast('سند در دسترس نیست',true);return}
  SKX=null;invOpen(c.id,t.id)
};
