/* ============ v121.8 «خلاصه وضعیت» (مثل کیمیا) ============
   صاحب اپ (عکس «خلاصه وضعیت» کیمیا): «یک قسمت می‌خواهم تحت عنوان خلاصه وضعیت که وضعیت‌ها را نشان بدهد؛ هر چیزی را موجودی، بدهکار و بستانکارش را
   داشته باشم و نتیجتاً مانده سود و کل وضعیت بر حسب طلا».
   گزارش sum (اول گروه «حساب‌ها» و کارت بالای همه گزارش‌ها). سه بخش، هر ردیف با طلا (گرم ۷۵۰)، تومان، سکه و ارز و «بر حسب طلا»:
   (۱) موجودی مغازه: آبشده (عیار تکه‌ها، abBase)، آبشده شرطی و متفرقه و پارسیان و طلای ساخته (وزن خام = ۷۵۰؛ همان قاعده ذوب v115.5)، سکه و ارز (تعداد)،
       غیر طلا فقط تعداد (قیمت ندارد، در جمع نیست)؛ (۲) صندوق نقدی و چک‌هایی که هنوز سررسید نشده (دریافتیِ در دست = دارایی، پرداختیِ دسته‌چک خودمان = بدهی؛
       چک سررسیدگذشته فرض: از بانک رد شده، در حساب بانک دیده می‌شود)؛ (۳) بدهکار و بستانکار حساب‌ها به تفکیک نوع حساب (مشتری، همکار، بانک، ذوب، داخلی، …).
   هزینه‌ها پولِ خرج‌شده است، دارایی نیست: پیش‌فرض در جمع نیست. سرمایه جدا: کل وضعیت = دارایی و طلب − بدهی؛ مانده سود = کل وضعیت − سرمایه شرکا.
   تبدیل: قیمت هر گرم ۱۸ عیار (rtRef0: بازار زنده یا نرخ آخرین سند)، سکه و ارز به قیمت بازار (GL.x) یا آخرین قیمت سندها؛ هر دو در پنجره «قیمت تبدیل» عوض می‌شود
   (فقط برای همین صفحه، چیزی ذخیره نمی‌شود). فقط نمایش است. */
const SMXG={'امامی':'emami','بهار':'bahar','نیم':'nim','ربع':'rob','گرمی':'gerami',USD:'usd',EUR:'eur',AED:'aed'};
const SMOFF0=['a:هزینه'];
/* v121.9 «به انتخاب خودم» مثل کیمیا (عکس صاحب اپ): تا تاریخ (at)، «خلاصه» (sum: ۱ = هر نوع یک ردیف، ۰ = هر کالا، سکه، ارز و حساب جدا)،
   «مانده سرمایه و برداشت» (cap: ۱ = سرمایه و برداشت شرکا دو ردیف جدا و «مانده سود»؛ ۰ = فقط کل وضعیت). off = ردیف‌های بیرون از جمع */
RPC.sum={off:SMOFF0.slice(),P:0,xp:{},at:'',sum:1,cap:1};
let SMO=new Set(),SMSM=1;const SMDC=new Map();
const smOffL=()=>RPC.sum.off||SMOFF0;
const SMGT={'مشتری':'حساب‌های مشتری','همکار':'همکاران','بانک':'بانک‌ها','ذوب':'ذوب','حساب داخلی':'حساب‌های داخلی','هزینه':'هزینه‌ها','سرمایه':'سرمایه شرکا'};
const SMGI={'مشتری':'user','همکار':'users','بانک':'bank','ذوب':'ring','حساب داخلی':'swap','هزینه':'tag','سرمایه':'coin'};
/* آخرین قیمت هر سکه/ارز در سندها تا آن روز (فروش یا خرید، مبلغ ÷ تعداد) — وقتی قیمت بازار نیست یا گزارش برای روز گذشته است */
function smLastXp(cut){const M={},T={};for(const c of custs){if(!c||c.del||c.sys)continue;for(const t of c.txs||[]){if(!t||t.del||t.type!=='inv'||(cut&&(!t.date||t.date>cut)))continue;const at=String(t.date||'')+'|'+String(t.at0||t.at||'');
  for(const x of t.xr||[]){if(!x||x.a==='gold'||!XA[x.a]||x.pul||(x.t!=='sell'&&x.t!=='buy'))continue;const q=parseFloat(x.q)||0,a=+x.amount||0;if(!(q>0&&a>0))continue;if(!T[x.a]||at>T[x.a]){T[x.a]=at;M[x.a]=a/q}}}}return M}
/* نرخ هر گرم ۱۸ آخرین سندِ تا آن روز */
function smRateAt(cut){let b='',r=0;for(const c of custs){if(!c||c.del||c.sys)continue;for(const t of c.txs||[]){if(!t||t.del||t.type!=='inv'||!(+t.rate>0)||!t.date||t.date>cut)continue;const k=t.date+'|'+(t.at0||t.at||'');if(k>b){b=k;r=+t.rate}}}return r}
/* صندوق در پایان یک روز = مانده الان − حرکت‌های بعد از آن روز */
function smCashAt(s,cut){const v=acFin(s);if(v==null||!cut)return v;let d=0;try{srcMoves(s).forEach(m=>{if(String(m.date||'')>cut)d+=+m.a||0});acLed(s).forEach(x=>{if(String(x.date||String(x.at||'').slice(0,10))<=cut)return;const a=+x.amount||0;if(x.type==='out')d-=a;else if(x.type==='in'||x.type==='pos')d+=a})}catch(e){}return v-d}
/* عیار میانگین آبشده: امروز = تکه‌های موجود (abBase)؛ روز گذشته = تازه‌ترین تکه‌های واردشده تا آن روز به اندازه موجودی (اول‌ورود‌اول‌خروج) */
function smAbAy(W,cut){if(!cut){let s=0,a=0,n=0;try{for(const p of abBase('')){if(p.sh||!(p.av>0.0004))continue;s+=p.av;a+=p.av*(+p.ay||750);n++}}catch(_){}return {ay:s>0.0004?a/s:750,n}}
  const L=[];for(const c of custs){if(!c||c.del||c.sys)continue;for(const t of c.txs||[]){if(!t||t.del||t.type!=='inv'||!t.date||t.date>cut)continue;(t.xr||[]).forEach(x=>{if(abIn(x)&&x.sh!==1)L.push({d:t.date+'|'+(t.at0||t.at||''),w:xrWt(x),ay:+x.ay||750})})}}
  L.sort((a,b)=>a.d<b.d?1:-1);let left=W,s=0,a=0,n=0;for(const p of L){if(left<=0.0004)break;const u=Math.min(p.w,left);s+=u;a+=u*p.ay;left-=u;n++}return {ay:s>0.0004?a/s:750,n}}
const smZ=()=>({gp:0,gm:0,rp:0,rm:0,xp:{},xm:{},n:0,np:0,nm:0,A:[]});
const smAdd=(o,v,u)=>{if(v>=0)o[u+'p']+=v;else o[u+'m']-=v};
const smSig=()=>Object.values(DVN).join()+'|'+custs.length+'|'+(typeof sources!=='undefined'?sources.length:0)+'|'+todayISO();
/* ---- داده (حافظه تا وقتی داده عوض نشده؛ برای هر «تا تاریخ» جدا) ---- */
function smData(cut){cut=cut&&cut<todayISO()?cut:'';const sig=smSig()+'|'+cut;if(SMDC.has(sig))return SMDC.get(sig);
  const R=[],ref=cut||todayISO();
  /* (۱) موجودی */
  let M=new Map(),S=[];try{M=gdStockAll(cut);S=stkAll()}catch(e){console.error(e)}const st=k=>M.get(k)||{w:0,n:0},grp={};S.forEach(z=>grp[z.k]=z.g);
  for(const k of M.keys())if(!grp[k])grp[k]=XA[k]?(XA[k].k==='f'?'f':'c'):gCat(k)==='سایر'?'o':['آبشده',STK_SH,'متفرقه','سکه پارسیان'].includes(k)?'g':'m';
  const keys=g=>Object.keys(grp).filter(k=>grp[k]===g);
  {const W=+st('آبشده').w||0,{ay,n}=smAbAy(Math.max(0,W),cut),o={...smZ(),id:'s:ab',sec:'s',t:'آبشده',ico:'coin',stk:'g',w:W,ay};smAdd(o,W*ay/750,'g');
    o.sub=(n?toFa(n)+' تکه · ':'')+'وزن خام '+(W<0?'منفی ':'')+wFmt(Math.abs(W))+' گرم'+(Math.abs(ay-750)>0.5?' · عیار میانگین '+toFa(Math.round(ay)):'');R.push(o)}
  [[STK_SH,'s:sh','وزن خام؛ عیارش هنوز ثبت نشده'],['متفرقه','s:mx','وزن خام (به‌عنوان ۷۵۰)'],['سکه پارسیان','s:pz','وزن خام']].forEach(([k,id,sb])=>{const x=st(k),o={...smZ(),id,sec:'s',t:k,ico:k==='سکه پارسیان'?'coin':'ring',stk:'g',w:+x.w||0};smAdd(o,+x.w||0,'g');
    o.sub=(+x.w<0?'منفی · ':'')+sb+(k==='سکه پارسیان'&&x.n?' · '+qFmt(x.n)+' عدد':'');if(Math.abs(o.w)>0.0004||k==='متفرقه')R.push(o)});
  {const o={...smZ(),id:'s:mk',sec:'s',t:'طلای ساخته',ico:'ring',stk:'m',K:[]};let w=0,neg=0;
    keys('m').forEach(k=>{const v=+st(k).w||0;if(Math.abs(v)<=0.0004)return;w+=v;if(v<0)neg++;const c={...smZ(),id:'s:m:'+k,pid:'s:mk',sec:'s',t:k,ico:'ring',stk:'m',w:v};smAdd(c,v,'g');c.sub=(v<0?'منفی · ':'')+'وزن خام'+(st(k).n?' · '+qFmt(st(k).n)+' عدد':'');o.K.push(c)});
    o.K.sort((a,b)=>Math.abs(b.w)-Math.abs(a.w));smAdd(o,w,'g');o.w=w;o.sub=toFa(o.K.length)+' قلم کالا · وزن خام'+(neg?' · '+toFa(neg)+' قلم منفی':'');R.push(o)}
  [['c','s:c','سکه'],['f','s:f','ارز']].forEach(([g,id,t])=>{const L=keys(g).filter(k=>Math.abs(+st(k).n||0)>=0.005);if(!L.length)return;const o={...smZ(),id,sec:'s',t:'موجودی '+t,ico:'coin',stk:g,K:[]};
    L.forEach(k=>{const v=+st(k).n||0,c={...smZ(),id:'s:'+g+':'+k,pid:id,sec:'s',t:(XA[k]||{}).t||k,ico:'coin',stk:g};if(v>0){o.xp[k]=(o.xp[k]||0)+v;c.xp[k]=v}else{o.xm[k]=(o.xm[k]||0)-v;c.xm[k]=-v}c.sub=(v<0?'منفی · ':'')+qFmt(Math.abs(v))+' '+esc((XA[k]||{}).u||'عدد');o.K.push(c)});
    o.sub=L.map(k=>qFmt(st(k).n)+' '+((XA[k]||{}).s||k)).join('، ');R.push(o)});
  {const L=keys('o').filter(k=>Math.abs(+st(k).n||0)>=0.005);if(L.length){const o={...smZ(),id:'s:o',sec:'s',t:'کالای غیر طلا',ico:'tag',stk:'o',info:1};o.sub=L.slice(0,4).map(k=>qFmt(st(k).n)+' '+k).join('، ')+(L.length>4?' و '+toFa(L.length-4)+' قلم دیگر':'')+' · قیمت ندارد، در جمع نیست';R.push(o)}}
  /* (۲) صندوق و چک */
  try{const cs=typeof cashSrc==='function'?cashSrc():null,v=cs?smCashAt(cs,cut):null;if(v!=null){const o={...smZ(),id:'k:cash',sec:'k',t:'صندوق نقدی',ico:'cash',sub:'پول نقد مغازه (از سندها و صندوق)'};smAdd(o,Math.round(v),'r');R.push(o)}}catch(e){}
  try{const C=(typeof chkAll==='function'?chkAll(1):[]).filter(z=>!cut||(z.t.date&&z.t.date<=cut)),sp=new Set(C.filter(z=>chkOut(z.p)&&z.p.cf!=null).map(z=>String(z.p.cf))),qi={...smZ(),id:'q:in',sec:'k',t:'چک‌های دریافتی در دست',ico:'cheq',Q:[]},qo={...smZ(),id:'q:out',sec:'k',t:'چک‌های پرداختی',ico:'cheq',Q:[]};let pi=0,po=0;
    for(const z of C){const p=z.p;if(chkAm0(p))continue;const due=!p.cd||String(p.cd)>=ref;if(!chkOut(p)){if(p.ck!=null&&sp.has(String(p.ck)))continue;if(!due){pi++;continue}qi.rp+=chkV(p);qi.Q.push(z)}else{if(p.cf!=null)continue;if(!due){po++;continue}qo.rm+=chkV(p);qo.Q.push(z)}}
    qi.n=qi.Q.length;qo.n=qo.Q.length;qi.sub=toFa(qi.n)+' چک سررسیدنشده'+(pi?' · '+toFa(pi)+' چک سررسیدگذشته حساب نشد (فرض: به بانک رفته)':'');qo.sub=toFa(qo.n)+' چک دسته‌چک خودمان، سررسید نشده'+(po?' · '+toFa(po)+' چک سررسیدگذشته حساب نشد':'');
    if(qi.n||pi)R.push(qi);if(qo.n||po)R.push(qo)}catch(e){console.error(e)}
  /* (۳) حساب‌ها به تفکیک نوع؛ سرمایه جدا: «سرمایه» = آورده شرکا (اثر سندهایی که مغازه را بدهکار شرکا کرده)، «برداشت» = برداشت‌ها (اثر وارونه) */
  const G=new Map(),ci={...smZ(),id:'c:in',sec:'cap',g:'سرمایه',t:'سرمایه',ico:'coin'},co={...smZ(),id:'c:out',sec:'cap',g:'سرمایه',t:'برداشت',ico:'coin'};let nc=0;
  for(const c of CU()){const g=c.grp||'مشتری',b=cut?rpBalAt(c,cut):cuBal(c),R0=Math.round(+b.R||0),G0=+b.G||0,X=b.X||{};
    if(g==='سرمایه'){nc++;for(const t of c.txs||[]){if(!t||t.del||t.draft||(cut&&t.date&&t.date>cut))continue;const d=txD(t);if(d.r>0)ci.rm+=d.r;else co.rp-=d.r||0;if(d.g>0)ci.gm+=d.g;else co.gp-=d.g||0;for(const k in d.x||{}){const v=+d.x[k]||0;if(v>0)ci.xm[k]=(ci.xm[k]||0)+v;else if(v<0)co.xp[k]=(co.xp[k]||0)-v}}
      if(Math.abs(R0)>=1||Math.abs(G0)>=0.0005||Object.values(X).some(v=>Math.abs(+v)>=0.005))ci.A.push({c,R:R0,G:G0,X});continue}
    let o=G.get(g);if(!o){o={...smZ(),id:'a:'+g,g};G.set(g,o)}o.n++;let pp=0,mm=0;
    if(R0<=-1){o.rp+=-R0;pp=1}else if(R0>=1){o.rm+=R0;mm=1}
    if(G0<=-0.0005){o.gp+=-G0;pp=1}else if(G0>=0.0005){o.gm+=G0;mm=1}
    for(const k in X){const v=+X[k]||0;if(v<=-0.005){o.xp[k]=(o.xp[k]||0)-v;pp=1}else if(v>=0.005){o.xm[k]=(o.xm[k]||0)+v;mm=1}}
    if(pp)o.np++;if(mm)o.nm++;if(pp||mm)o.A.push({c,R:R0,G:G0,X})}
  const ord=['مشتری','همکار','بانک','ذوب','حساب داخلی',...[...G.keys()].filter(g=>!CUTY.some(z=>z[0]===g)).sort(),'هزینه'];
  for(const g of ord){const o=G.get(g);if(!o)continue;o.sec='a';o.t=SMGT[g]||'گروه «'+g+'»';o.ico=SMGI[g]||'users';
    o.sub=g==='بانک'?toFa(o.n)+' حساب بانکی · طلبکاریم = پول ما در بانک':g==='هزینه'?toFa(o.n)+' حساب · پولی که خرج شده؛ دارایی نیست':toFa(o.n)+' حساب'+(o.np?' · '+toFa(o.np)+' طلبکاریم':'')+(o.nm?' · '+toFa(o.nm)+' بدهکاریم':'');R.push(o)}
  if(nc){ci.n=co.n=nc;ci.sub='آورده شرکا · '+toFa(nc)+' حساب سرمایه';co.sub='برداشت شرکا از همان حساب‌ها';R.push(ci,co)}
  let lx={};try{lx=smLastXp(cut)}catch(_){}
  const D={sig,cut,R,lx,P0:cut?smRateAt(cut):0};SMDC.set(sig,D);if(SMDC.size>4)SMDC.delete(SMDC.keys().next().value);return D}
/* قیمت‌ها: دستی، یا (امروز) بازار زنده / نرخ آخرین سند، یا (روز گذشته) نرخ آخرین سندِ تا آن روز */
const smP=D=>+RPC.sum.P||(D&&D.cut?D.P0:+rtRef0())||0;
const smPSrc=D=>RPC.sum.P?'قیمت دستی':D&&D.cut?'نرخ آخرین سند تا '+dates(D.cut).fa:typeof glOk==='function'&&glOk()?(GL.src==='tgn'?'تابان گوهر':'بازار زنده'):'نرخ آخرین سند';
function smXp(k,D){const C=RPC.sum.xp||{};if(+C[k])return [+C[k],'دستی'];const g=!(D&&D.cut)&&GL&&GL.x&&+GL.x[SMXG[k]];if(g)return [g,'بازار'];const l=D&&+D.lx[k];if(l)return [Math.round(l),'آخرین سند'];return [0,'']}
/* ---- جمع‌ها (با تنظیم‌ها؛ هر بار) ---- */
function smCalc(D,noCap){D=D||smData(RPC.sum.at);const C=RPC.sum,P=smP(D),off=new Set(smOffL()),cap=!noCap&&!!C.cap,xv=o=>{let v=0,np=0;for(const k in o.xp){const [p]=smXp(k,D);if(p)v+=o.xp[k]*p;else np=1}for(const k in o.xm){const [p]=smXp(k,D);if(p)v-=o.xm[k]*p;else np=1}return [v,np]};
  const val=(o,of)=>{const [v,np]=xv(o);o.V={g:o.gp-o.gm,r:o.rp-o.rm,xv:v,np,bt:P?(o.gp-o.gm)+(o.rp-o.rm+v)/P:null};o.off=!o.info&&of;return [v,np]};
  const T={gp:0,gm:0,rp:0,rm:0,xv:0,np:0};const KR=[];
  for(const o of D.R){const of=off.has(o.id),[v,np]=val(o,of);(o.K||[]).forEach(c=>val(c,of));
    if(o.sec==='cap'){KR.push(o);continue}if(o.info||o.off)continue;T.gp+=o.gp;T.gm+=o.gm;T.rp+=o.rp;T.rm+=o.rm;T.xv+=v;if(np)T.np=1}
  const g=T.gp-T.gm,r=T.rp-T.rm,tm=Math.round(g*P+r+T.xv),bt=P?g+(r+T.xv)/P:null;
  /* سرمایه خالص (مثبت = مغازه به شرکا بدهکار است) = سرمایه − برداشت */
  const cg=KR.reduce((s,o)=>s+o.gm-o.gp,0),cr=KR.reduce((s,o)=>s+o.rm-o.rp,0),cx=-KR.reduce((s,o)=>s+o.V.xv,0),cbt=P?cg+(cr+cx)/P:null,K=cap&&KR.length?KR:null;
  return {D,P,T,g,r,xv:T.xv,tm,bt,cap,K,cg,cr,cx,cbt,pg:g-cg,pr:r-cr,px:T.xv-cx,pbt:bt!=null&&cbt!=null?bt-cbt:null,ptm:Math.round((g-cg)*P+(r-cr)+(T.xv-cx))}}
/* ---- نمایش ---- */
const smW=(v,f)=>(f||fmt)(Math.abs(v));
const smSideW=(o,plus)=>o.sec==='cap'?(o.id==='c:in'?'سرمایه':'برداشت'):o.sec==='s'?(plus?'موجودی':'منفی'):o.sec==='k'&&o.id!=='q:out'?(plus?'دارایی':'منفی'):(plus?'طلبکاریم':'بدهکاریم');
const smCls=(o,plus)=>o.sec==='cap'?(o.id==='c:in'?'b':'r'):o.sec==='s'?(plus?'a':'r'):(plus?'r':'b');
/* یک ستون: طلا یا تومان یا سکه — دو طرف */
function smCell(o,u){const L=[];
  if(u==='g'){if(o.gp>0.0004)L.push([o.gp,1]);if(o.gm>0.0004)L.push([o.gm,0]);return L.length?`<span class="ss9c ss9cg"><i>طلا · گرم</i><span class="ss9e">${L.map(([v,p])=>`<em class="${smCls(o,p)}"><b>${smW(v,wFmt)}</b><u>${smSideW(o,p)}</u></em>`).join('')}</span></span>`:'<span class="ss9c ss9cg e"></span>'}
  if(u==='r'){if(o.rp>=1)L.push([o.rp,1]);if(o.rm>=1)L.push([o.rm,0]);return L.length?`<span class="ss9c ss9cr"><i>تومان</i><span class="ss9e">${L.map(([v,p])=>`<em class="${smCls(o,p)}"><b>${smW(Math.round(v))}</b><u>${smSideW(o,p)}</u></em>`).join('')}</span></span>`:'<span class="ss9c ss9cr e"></span>'}
  const A=[...Object.keys(o.xp).map(k=>[k,o.xp[k],1]),...Object.keys(o.xm).map(k=>[k,o.xm[k],0])];if(!A.length)return '<span class="ss9c ss9cx e"></span>';
  return `<span class="ss9c ss9cx"><i>سکه و ارز</i><span class="ss9e">${A.map(([k,v,p])=>`<em class="${smCls(o,p)}"><b>${qFmt(v)}</b><u>${esc((XA[k]||{}).s||k)} · ${smSideW(o,p)}</u></em>`).join('')}${o.V&&o.V.xv?`<em class="z"><b>${fmt(Math.round(Math.abs(o.V.xv)))}</b><u>تومان ارزش</u></em>`:''}${o.V&&o.V.np?'<em class="z"><u>قیمت بعضی نیست</u></em>':''}</span></span>`}
function smVal(o){if(o.info)return `<span class="ss9v"><em class="z"><b>—</b><small>در جمع نیست</small></em></span>`;const v=o.V||{};if(v.bt==null)return `<span class="ss9v"><em class="z"><b>—</b><small>قیمت روز نیست</small></em></span>`;
  const p=v.bt>=0,z=Math.abs(v.bt)<0.0005,cl=z?'z':o.sec==='cap'?(o.id==='c:in'?'b':'r'):o.sec==='s'?(p?'a':'r'):(p?'r':'b');
  return `<span class="ss9v"><em class="${cl}"><b>${smW(v.bt,wFmt)}</b><small>${z?'صفر':o.sec==='cap'?(o.id==='c:in'?'سرمایه':'برداشت'):o.sec==='s'?(p?'موجودی':'منفی'):(p?'طلبکاریم':'بدهکاریم')} · گرم</small></em>${o.off?'<i class="ss9no">در جمع نیست</i>':''}</span>`}
/* ردیف باز است؟ «خلاصه» روشن: فقط ردیف‌هایی که زده شده؛ خاموش: همه باز، مگر بسته شده */
const smOpen=o=>RPC.sum.sum?SMO.has(o.id):!SMO.has(o.id);
function smRow(o){const can=((o.sec==='a'||o.sec==='cap')&&o.A&&o.A.length)||(o.Q&&o.Q.length)||(o.stk&&o.stk!=='o'),op=can&&!o.stk&&smOpen(o);
  const body=`<span class="ss9i">${ic(o.ico||'list')}</span><span class="ss9t"><b>${esc(o.t)}</b><small>${o.sub||''}</small></span>${smVal(o)}${o.sec==='s'&&(o.stk==='g'||o.stk==='m')?'':`<span class="ss9cs">${smCell(o,'g')}${smCell(o,'r')}${smCell(o,'x')}</span>`}`;
  return `<div class="ss9rw s-${o.sec}${o.pid?' kid':''}${o.off?' off':''}${op?' op':''}"><button type="button" class="ss9r" data-act="smOp" data-id="${esc(o.id)}"${can?'':' disabled'}>${body}${can&&!o.stk?`<span class="ss9ch">${ic('chev')}</span>`:''}</button>${op?smDet(o):''}</div>`}
/* باز شدن ردیف: حساب‌های همان نوع (بزرگ‌ترها اول) یا چک‌ها */
function smDet(o){const D=smData(RPC.sum.at),P=smP(D);
  if(o.Q){const L=o.Q.slice().sort((a,b)=>String(a.p.cd||'').localeCompare(String(b.p.cd||'')));return `<div class="ss9d">${L.slice(0,20).map(({c,t,p})=>rpRow({cls:'ss9m',av:rpAv(c),t:esc(cuName(c)),s:`سررسید ${p.cd?chkDS(p.cd):'—'} · ${[p.cb?esc(p.cb):'',p.cn?esc(toFa(p.cn)):''].filter(Boolean).join(' ')}`,v:`<em class="${chkOut(p)?'b':'r'}"><b>${fmt(chkV(p))}</b><small>تومان</small></em>`,at:` data-act="rpTx" data-cu="${c.id}" data-tx="${t.id}"`})).join('')}${L.length>20?`<div class="ss9mo">${toFa(L.length-20)} چک دیگر · در «دفتر چک»</div>`:''}</div>`}
  if(!o.A)return '';const bt=a=>{let x=0;for(const k in a.X){const [p]=smXp(k,D);x+=(+a.X[k]||0)*p}return P?-(a.G+(a.R+x)/P):-(a.R)},L=o.A.map(a=>({...a,b:bt(a)})).sort((x,y)=>Math.abs(y.b)-Math.abs(x.b)),N=25;
  const part=a=>[Math.abs(a.G)>=0.0005?`<i class="${a.G<0?'r':'b'}">${wFmt(Math.abs(a.G))} گرم</i>`:'',Math.abs(a.R)>=1?`<i class="${a.R<0?'r':'b'}">${fmt(Math.abs(a.R))} تومان</i>`:'',...Object.keys(a.X).filter(k=>Math.abs(+a.X[k]||0)>=0.005).map(k=>`<i class="${a.X[k]<0?'r':'b'}">${qFmt(Math.abs(a.X[k]))} ${esc((XA[k]||{}).s||k)}</i>`)].join('');
  return `<div class="ss9d">${o.sec==='cap'?'<div class="ss9mo">مانده هر شریک (سرمایه − برداشت)</div>':''}${L.slice(0,N).map(a=>rpRow({cls:'ss9m',av:rpAv(a.c),t:esc(cuName(a.c)),s:`<span class="rppl">${part(a)}</span>`,v:P?`<em class="${Math.abs(a.b)<0.0005?'z':a.b>0?'r':'b'}"><b>${wFmt(Math.abs(a.b))}</b><small>گرم · ${a.b>0?'طلبکاریم':'بدهکاریم'}</small></em>`:'',at:` data-act="rpCu" data-id="${a.c.id}"`})).join('')}
    ${L.length>N?`<button type="button" class="ss9mo" data-act="smBal" data-g="${esc(o.g)}">${toFa(L.length-N)} حساب دیگر · همه در «مانده حساب و مدت»</button>`:L.length?'':'<div class="ss9mo">حسابی مانده ندارد</div>'}</div>`}
/* «خلاصه» خاموش: ردیف‌های گروهی (طلای ساخته، سکه، ارز) به ردیف هر کالا باز می‌شوند */
const smRows=L=>RPC.sum.sum?L:L.flatMap(o=>o.K&&o.K.length?o.K:[o]);
const smSec=(t,n,L)=>L.length?`<div class="rpgh2 ss9h">${t}${n?`<i>${n}</i>`:''}</div><div class="ss9l"><div class="ss9th"><span></span><span>شرح</span><span>طلا · گرم ۷۵۰</span><span>تومان</span><span>سکه و ارز</span><span>بر حسب طلا</span></div>${smRows(L).map(smRow).join('')}</div>`:'';
/* کارت جمع کل */
function smFoot(K){const line=(l,g,r,x,cls)=>`<div class="ss9fr${cls?' '+cls:''}"><span class="l">${l}</span><span class="v">${Math.abs(g)>=0.0005?`<em class="${g<0?'n':''}"><b><bdi dir="ltr">${g<0?'−':''}${wFmt(Math.abs(g))}</bdi></b> گرم</em>`:''}${Math.abs(r)>=1?`<em class="${r<0?'n':''}"><b><bdi dir="ltr">${r<0?'−':''}${fmt(Math.round(Math.abs(r)))}</bdi></b> تومان</em>`:''}${Math.abs(x)>=1?`<em class="${x<0?'n':''}"><b><bdi dir="ltr">${x<0?'−':''}${fmt(Math.round(Math.abs(x)))}</bdi></b> تومان (ارزش)</em>`:''}${Math.abs(g)<0.0005&&Math.abs(r)<1&&Math.abs(x)<1?'<em>صفر</em>':''}</span></div>`;
  const big=(l,bt,tm,cl)=>`<div class="ss9fb ${cl}"><small>${l}</small>${bt==null?'<b>—</b><i>برای تبدیل، قیمت روز را بزنید</i>':`<b><bdi>${bt<0?'−':''}${wFmt(Math.abs(bt))}</bdi><u>گرم ۷۵۰</u></b><i>برابر <bdi dir="ltr">${tm<0?'−':''}${fmt(Math.abs(tm))}</bdi> تومان</i>`}</div>`;
  const ci=K.K&&K.K.find(o=>o.id==='c:in'),co=K.K&&K.K.find(o=>o.id==='c:out');
  return `<div class="ss9f"><div class="ss9fh">${ic('rep')}<b>جمع کل</b><small>${K.D.cut?'پایان '+esc(dates(K.D.cut).fa):'دارایی و طلب − بدهی'}</small></div>
    ${line('طلا',K.g,0,0)}${line('تومان',0,K.r,0)}${Math.abs(K.xv)>=1||K.T.np?line('سکه و ارز',0,0,K.xv):''}
    ${big('کل وضعیت بر حسب طلا',K.bt,K.tm,K.bt!=null&&K.bt<0?'n':'')}
    ${K.cap?(ci?line('− سرمایه',-ci.gm,-ci.rm,ci.V?ci.V.xv:0,'cap'):'')+(co&&(co.gp>0.0004||co.rp>=1||Object.keys(co.xp).length)?line('+ برداشت',co.gp,co.rp,co.V?co.V.xv:0,'cap'):'')
      +big('مانده سود'+(K.K?' (کل وضعیت − سرمایه + برداشت)':' (حساب سرمایه تعریف نشده)'),K.pbt,K.ptm,'p'+(K.pbt!=null&&K.pbt<0?' n':'')):''}</div>`}
function smPCard(K,D){const X=new Set();D.R.forEach(o=>{if(o.info||o.off)return;Object.keys(o.xp).forEach(k=>X.add(k));Object.keys(o.xm).forEach(k=>X.add(k))});const xs=[...X].map(k=>{const [p,s]=smXp(k,D);return `${esc((XA[k]||{}).s||k)} ${p?fmt(p):'—'}${s==='دستی'?' (دستی)':''}`}).join(' · ');
  return `<button type="button" class="ss9p" data-act="smPr"><span class="ss9pi">${ic('coin')}</span><span class="tx"><b>تبدیل با هر گرم ۱۸ عیار ${K.P?fmt(K.P):'—'} تومان</b><small>${esc(smPSrc(D))}${!D.cut&&typeof glOk==='function'&&glOk()&&!RPC.sum.P?' · '+esc(glTime()):''}${xs?' · '+xs:''}</small></span><em>${ic('edit')} تغییر</em></button>`}
/* نوار بالای صفحه مثل کیمیا: تاریخ + «به انتخاب خودم» */
function smBar(){const C=RPC.sum,o=smOffL().filter(x=>!SMOFF0.includes(x)).length+SMOFF0.filter(x=>!smOffL().includes(x)).length,tx=[C.sum?'خلاصه':'ریز',C.cap?'با سرمایه و برداشت':'بدون سرمایه',o?toFa(o)+' تغییر در ردیف‌ها':''].filter(Boolean).join(' · ');
  return `<div class="ss9b"><button type="button" class="ss9bt${C.at?' on':''}" data-act="rpAt"><span class="i">${ic('cal')}</span><span class="tx"><small>تا تاریخ</small><b>${C.at?esc(dates(C.at).fa):'امروز · همین حالا'}</b></span></button><button type="button" class="ss9bt${!C.sum||!C.cap||o?' on':''}" data-act="rpCus"><span class="i">${ic('filter')}</span><span class="tx"><small>به انتخاب خودم</small><b>${tx}</b></span></button></div>`}
RPF.sum=function(){const C=RPC.sum;if(C.at&&C.at>=todayISO())C.at='';if(SMSM!==C.sum){SMSM=C.sum;SMO.clear()}
  const D=smData(C.at),K=smCalc(D),S=D.R.filter(o=>o.sec==='s'),Kk=D.R.filter(o=>o.sec==='k'),A=D.R.filter(o=>o.sec==='a'),Cp=D.R.filter(o=>o.sec==='cap');
  const pc=K.pbt==null?'':K.pbt<0?'b':'g',bd=(v,f,u)=>v==null?'—':`<bdi dir="ltr">${v<0?'−':''}${f(Math.abs(v))}</bdi>${u||''}`,when=D.cut?'پایان '+esc(dates(D.cut).fa):'همین حالا';
  const hero=K.cap?[['کل وضعیت بر حسب طلا',bd(K.bt,wFmt,' گرم'),K.bt!=null&&K.bt<0?'b':'a',when],['مانده سود',bd(K.pbt,wFmt,' گرم'),pc,K.K?'سرمایه خالص '+(K.cbt==null?'—':bd(K.cbt,wFmt,' گرم')):'حساب سرمایه تعریف نشده'],['کل وضعیت به تومان',K.bt==null?'—':bd(K.tm,fmt),'','هر گرم ۱۸ عیار '+(K.P?fmt(K.P):'—')+' · مانده سود '+(K.pbt==null?'—':bd(K.ptm,fmt))]]
    :[['کل وضعیت بر حسب طلا',bd(K.bt,wFmt,' گرم'),K.bt!=null&&K.bt<0?'b':'a',when],['کل وضعیت به تومان',K.bt==null?'—':bd(K.tm,fmt),'','هر گرم ۱۸ عیار '+(K.P?fmt(K.P):'—')]];
  return rpSum(hero)+smBar()+smPCard(K,D)
   +`<div class="ss9w">${smSec('موجودی مغازه','',S)}${smSec('صندوق و چک','',Kk)}${smSec('بدهکار و بستانکار حساب‌ها',toFa(A.reduce((s,o)=>s+o.n,0))+' حساب',A)}${K.cap?smSec('سرمایه و برداشت',Cp.length?toFa(Cp[0].n)+' حساب':'',Cp):''}${smFoot(K)}</div>`
   +(S.some(o=>!o.info&&o.gm>0.0004)||S.some(o=>Object.keys(o.xm).length)?`<div class="rpnote ss9wn">${ic('alert')} موجودی منفی یعنی بیشتر از آنچه در سندها وارد شده فروخته یا تحویل شده — معمولاً موجودی اولیه ثبت نشده. از «موجودی کالاها» اصلاح کنید تا کل وضعیت درست شود.</div>`:'')
   +`<div class="rpnote">${ic('info')} طلا = گرم ۷۵۰؛ آبشده با عیار تکه‌هایش، بقیه طلای مغازه با وزن خام. سکه و ارز با قیمت ${D.cut?'آخرین سند تا همان روز':'بازار یا آخرین سند'}${K.T.np?' (قیمت بعضی پیدا نشد و صفر حساب شد)':''}. ${smOffL().includes('a:هزینه')?'هزینه‌ها پولِ خرج‌شده است و در جمع نیست. ':''}چک سررسیدگذشته از بانک رد شده فرض می‌شود.${D.cut?' «تا تاریخ»: سندهای بعد از آن روز حساب نمی‌شود.':''}</div>`};
/* ---- کارها ---- */
const smFind=(D,id)=>{for(const o of D.R){if(o.id===id)return o;for(const c of o.K||[])if(c.id===id)return c}return null};
ACT.smOp=d=>{const id=String(d.id||''),D=smData(RPC.sum.at),o=smFind(D,id);if(!o)return;
  if(o.stk&&o.stk!=='o'){STK.f=o.stk==='g'||o.stk==='m'||o.stk==='c'||o.stk==='f'?o.stk:'all';STK.q='';meRet='rpt';closeSheet();go('stock');return}
  if(SMO.has(id))SMO.delete(id);else SMO.add(id);const w=[...document.querySelectorAll('#view .ss9r')].find(b=>b.dataset.id===id),rw=w&&w.closest('.ss9rw');
  if(rw){smCalc(D);const T=document.createElement('template');T.innerHTML=smRow(o);const n=T.content.firstElementChild;rw.replaceWith(n);const dd=n.querySelector('.ss9d');if(dd&&!RM()&&dd.animate)dd.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.3,1.2,.5,1)'})}else render()};
ACT.smBal=d=>{const C=RPC.bal;C.pr='c';C.grp=[d.g];C.side='bal';C.at=RPC.sum.at||'';ACT.rpGo({k:'bal'})};
/* پنجره «به انتخاب خودم» (مثل کیمیا): خلاصه، مانده سرمایه و برداشت، و کدام ردیف‌ها در جمع باشد */
function smCusH(sec){const C=RPC.sum,D=smData(C.at),L=D.R.filter(o=>!o.info&&o.sec!=='cap'),off=smOffL();
  const grp=(t,f)=>{const R=L.filter(f);return R.length?sec(t,R.map(o=>rpCk(!off.includes(o.id),'rpMul',`data-f="off" data-v="${esc(o.id)}"`,esc(o.t),o.id==='a:هزینه'?'پولِ خرج‌شده؛ معمولاً در جمع نمی‌آید':'',null,ic(o.ico||'list'))).join('')):''};
  return sec('نمایش',rpSw(C.sum,'sum','خلاصه','خاموش = هر کالا و هر حساب جدا')+rpSw(C.cap,'cap','مانده سرمایه و برداشت','سرمایه و برداشت جدا + مانده سود'))
    +sec('تا تاریخ',`<button type="button" class="cufr${C.at?' on':''}" data-act="smAt"><span class="cufi">${ic('cal')}</span><span class="tx"><b>${C.at?esc(dates(C.at).fa):'امروز · همین حالا'}</b><small>وضعیت در پایان یک روز</small></span><span class="cufc">${ic('edit')}</span></button>${C.at?`<button type="button" class="cufr" data-act="smAt0"><span class="cufi">${ic('refresh')}</span><span class="tx"><b>برگشت به امروز</b></span></button>`:''}`)
    +grp('موجودی مغازه در جمع',o=>o.sec==='s')+grp('صندوق و چک در جمع',o=>o.sec==='k')+grp('حساب‌ها در جمع',o=>o.sec==='a')
    +`<button type="button" class="btn sec ss9df" data-act="smDef">${ic('refresh')} همه پیش‌فرض</button><div class="rpnote">${ic('info')} ردیف خاموش در صفحه می‌ماند ولی در «کل وضعیت» و «مانده سود» حساب نمی‌شود.</div>`}
ACT.smAt=()=>{const C=RPC.sum;openCal(C.at||todayISO(),iso=>{C.at=iso>=todayISO()?'':iso;render();setTimeout(()=>ACT.rpCus(),60)},{title:'وضعیت تا تاریخ',sub:'خلاصه وضعیت در پایان این روز',q:[[0,'امروز'],[-1,'دیروز'],[-30,'یک ماه پیش']]})};
ACT.smAt0=()=>{RPC.sum.at='';render();rpCusRe()};
ACT.smDef=()=>{const C=RPC.sum;C.off=SMOFF0.slice();C.sum=1;C.cap=1;C.at='';rpCusRe()};
/* پنجره قیمت تبدیل (فقط همین صفحه؛ ذخیره نمی‌شود) */
function smPrHTML(){const C=RPC.sum,D=smData(C.at),X=new Set();D.R.forEach(o=>{Object.keys(o.xp).forEach(k=>X.add(k));Object.keys(o.xm).forEach(k=>X.add(k))});const g0=D.cut?D.P0:+rtRef0()||0;
  const inp=(id,l,sub,v,ph,at)=>`<label class="f6r ss9pr"><span class="t"><b>${l}</b><small>${sub}</small></span><input ${at} id="${id}" inputmode="numeric" autocomplete="off" value="${v?fmt(v):''}" placeholder="${ph?fmt(ph):'قیمت'}"></label>`;
  return `<div class="sh-h"><div><b>قیمت تبدیل</b><small class="shsub">خلاصه وضعیت · فقط همین صفحه</small></div><button type="button" class="xgo xtop" data-act="smPrOk">${ic('check')} اعمال</button><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="srw">${inp('smPg','هر گرم ۱۸ عیار','خالی = '+(g0?fmt(g0)+' تومان · '+esc(D.cut?'آخرین سند تا آن روز':typeof glOk==='function'&&glOk()?'بازار':'آخرین سند'):'قیمتی در دست نیست'),C.P,g0,'')}
  ${[...X].map(k=>{const g=!D.cut&&GL&&GL.x&&+GL.x[SMXG[k]],l=+D.lx[k]||0;return inp('smx_'+k,esc((XA[k]||{}).t||k),'خالی = '+(g?fmt(g)+' بازار':l?fmt(Math.round(l))+' آخرین سند':'قیمتی نیست، صفر حساب می‌شود'),(C.xp||{})[k],g||Math.round(l),`data-smx="${esc(k)}"`)}).join('')}
  ${C.P||Object.keys(C.xp||{}).length?`<button type="button" class="btn sec" data-act="smPr0">${ic('refresh')} برگشت به قیمت بازار</button>`:''}</div>`}
ACT.smPr=()=>{sheet(smPrHTML());document.querySelectorAll('#sheet .ss9pr input').forEach(i=>i.addEventListener('input',()=>{const v=num(i.value);i.value=v?fmt(v):''}))};
ACT.smPrOk=()=>{const C=RPC.sum,g=$('smPg');C.P=g?num(g.value)||0:0;C.xp={};document.querySelectorAll('#sheet [data-smx]').forEach(i=>{const v=num(i.value);if(v>0)C.xp[i.dataset.smx]=v});closeSheet();render()};
ACT.smPr0=()=>{RPC.sum.P=0;RPC.sum.xp={};closeSheet();render()};
/* ---- کارت بالای «همه گزارش‌ها» (همیشه امروز) ---- */
/* عدد کارت از حافظه؛ اگر داده تازه است، کارت اول بدون عدد رسم می‌شود و بعد از باز شدن صفحه پر می‌شود (زبانه گزارش کند نشود) */
const smHubV=()=>{const K=smCalc(smData(''),1);return K.bt==null?'—':`<bdi dir="ltr">${K.bt<0?'−':''}${wFmt(Math.abs(K.bt))}</bdi>`};
function smHubHTML(){let v='…';if(SMDC.has(smSig()+'|'))try{v=smHubV()}catch(e){console.error(e)}else setTimeout(()=>{const b=document.querySelector('#view .ss9hv b');if(!b)return;try{b.innerHTML=smHubV()}catch(e){console.error(e)}},380);
  return `<button type="button" class="ss9hub" data-act="rpGo" data-k="sum"><span class="ss9hi">${ic('gauge')}</span><span class="tx"><b>خلاصه وضعیت</b><small>موجودی، طلب و بدهی · کل وضعیت و مانده سود</small></span><span class="ss9hv"><small>کل وضعیت</small><b>${v}</b><u>گرم ۷۵۰</u></span></button>`}
/* ---- PDF و Excel با ستون‌های کیمیا ---- */
function smRowsX(){const D=smData(RPC.sum.at),K=smCalc(D),secT={s:'موجودی مغازه',k:'صندوق و چک',a:'بدهکار و بستانکار حساب‌ها',cap:'سرمایه و برداشت'},R=[];let last='';
  const xT=(o,m)=>Object.keys(o[m]).map(k=>qFmt(o[m][k])+' '+((XA[k]||{}).s||k)).join('، ');
  for(const o of smRows(D.R.filter(o=>o.sec!=='cap'||K.cap))){const s=o.sec;if(s!==last){last=s;R.push({h:secT[s]})}const v=o.V||{};R.push({t:o.t+(o.off?' (در جمع نیست)':'')+(o.info?' (در جمع نیست)':''),s:clean(String(o.sub||'').replace(/<[^>]+>/g,'')),gp:o.gp,gm:o.gm,rp:o.rp,rm:o.rm,x:[xT(o,'xp'),xT(o,'xm')].filter(Boolean).join(' / '),xv:v.xv||0,bt:o.info?null:v.bt,cap:o.sec==='cap',st:o.sec==='s'})}
  return {D,K,R}}
function smPdfHTML(){const {K,R}=smRowsX(),f3=v=>Math.abs(v)>=0.0005?wFmt(v):'',f0=v=>Math.abs(v)>=1?fmt(Math.round(v)):'',sg=(v,f)=>v==null?'—':Math.abs(v)<0.0005?'۰':'<bdi dir="ltr">'+(v<0?'−':'')+f(Math.abs(v))+'</bdi>';let i=0;
  const body=R.map(r=>r.h?`<tr class="gh"><td colspan="9">${esc(r.h)}</td></tr>`:`<tr><td class="n">${fmt(++i)}</td><td class="ds"><b>${esc(r.t)}</b>${r.s?`<small>${esc(r.s)}</small>`:''}</td><td>${f3(r.gp)}</td><td>${f3(r.gm)}</td><td>${f0(r.rp)}</td><td>${f0(r.rm)}</td><td class="x">${esc(r.x)}${r.xv?`<small>${sg(r.xv,v=>fmt(Math.round(v)))} تومان</small>`:''}</td><td class="bt">${r.bt==null?'—':sg(r.bt,wFmt)}</td></tr>`).join('');
  const tr=(l,g,r,x,bt,tm,c)=>`<tr class="${c||''}"><td class="ds"><b>${l}</b></td><td>${sg(g,wFmt)}</td><td>${sg(r,v=>fmt(Math.round(v)))}</td><td>${Math.abs(x)<1?'':sg(x,v=>fmt(Math.round(v)))}</td><td class="bt">${bt==null?'—':sg(bt,wFmt)}</td><td>${tm==null||bt==null?'':sg(tm,fmt)}</td></tr>`;
  const html=`<section class="pg">${pdfTop('گزارش',dates())}<h1>خلاصه وضعیت</h1><div class="sub"><span class="rg">${K.D.cut?'وضعیت در پایان '+esc(dates(K.D.cut).fa):'وضعیت همین حالا'}</span><span class="rg">تبدیل با هر گرم ۱۸ عیار ${K.P?fmt(K.P):'—'} تومان · ${esc(smPSrc(K.D))}</span><span class="rg">طلا = گرم ۷۵۰؛ مثبت = موجودی و طلب، منفی = بدهی</span></div>
  <table class="sm9"><thead><tr><th rowspan="2">#</th><th rowspan="2" class="ds">شرح</th><th colspan="2">طلا · گرم ۷۵۰</th><th colspan="2">تومان</th><th rowspan="2">سکه و ارز</th><th rowspan="2">بر حسب طلا</th></tr><tr><th>طلبکاریم / موجودی</th><th>بدهکاریم</th><th>طلبکاریم / موجودی</th><th>بدهکاریم</th></tr></thead>
  <tbody>${body}</tbody></table><h2 class="sm9h">جمع کل</h2><table class="sm9 sm9s"><thead><tr><th class="ds">شرح</th><th>طلا · گرم ۷۵۰</th><th>تومان</th><th>سکه و ارز (ارزش تومان)</th><th>بر حسب طلا · گرم</th><th>برابر تومان</th></tr></thead><tbody>${tr('کل وضعیت (دارایی و طلب − بدهی)',K.g,K.r,K.xv,K.bt,K.tm,'k')}${K.cap?(K.K?tr('سرمایه خالص (سرمایه − برداشت)',K.cg,K.cr,K.cx,K.cbt,K.cbt==null?null:Math.round(K.cbt*K.P)):'')+tr('مانده سود'+(K.K?' (کل وضعیت − سرمایه + برداشت)':' (حساب سرمایه تعریف نشده)'),K.pg,K.pr,K.px,K.pbt,K.ptm,'k'):''}</tbody></table>${pdfFoot()}</section>`;
  const css=`.pg{max-width:none!important}table.sm9{width:100%;border-collapse:collapse;margin-top:3mm}.sm9 th{text-align:center;padding:1.1mm 1mm;font-size:7pt}.sm9 th.ds{text-align:right}.sm9 td{font-size:7.6pt;padding:1.2mm 1.2mm;vertical-align:top;border-bottom:.15mm solid #a89a7c;text-align:left;white-space:nowrap;font-feature-settings:"tnum"}
  .sm9 td.n{color:#544c42;text-align:center;width:7mm}.sm9 td.ds{text-align:right;white-space:normal;width:62mm}.sm9 td.ds b{font-weight:700;display:block}.sm9 td small{display:block;font-size:6.4pt;color:#38322b;font-weight:500}
  .sm9 td.x{white-space:normal;max-width:40mm}.sm9 td.bt{font-weight:800}.sm9 tr.gh td{background:#f4ecd8;font-weight:800;color:#5a3f08;border-bottom:.3mm solid #a87b1f;text-align:right}
  .sm9s td{font-weight:800}.sm9s tr.k td{background:#f4ecd8;font-size:8.6pt}.sm9s td.ds{width:auto}h2.sm9h{margin:5mm 0 0;break-after:avoid}.sm9 thead{display:table-header-group}.sm9 tr{break-inside:avoid}`;
  return pdfDoc('خلاصه وضعیت '+dates().fa,html).replace(/@page\{size:A5 landscape;[^}]*\}/,'@page{size:A4 landscape;margin:9mm 9mm}').replace('</head>','<style>'+css+'</style></head>')}
function smXls(){if(typeof XLSX==='undefined'){toast('برای Excel اینترنت لازم است',true);return}const {K,R}=smRowsX(),n=(v,d)=>v==null?'':Math.abs(v)<(d?0.0005:1)?'':d?Math.round(v*1000)/1000:Math.round(v);
  const A=[['خلاصه وضعیت — مطلا'],['تاریخ گزارش',dates().fa],['وضعیت',K.D.cut?'پایان '+dates(K.D.cut).fa:'همین حالا'],['هر گرم ۱۸ عیار',K.P||'',smPSrc(K.D)],[],['ردیف','شرح','جزئیات','طلا طلبکاریم/موجودی (گرم ۷۵۰)','طلا بدهکاریم (گرم ۷۵۰)','تومان طلبکاریم/موجودی','تومان بدهکاریم','سکه و ارز','ارزش سکه و ارز (تومان)','بر حسب طلا (گرم)']];
  let i=0;R.forEach(r=>{if(r.h){A.push(['',r.h]);return}A.push([++i,r.t,r.s,n(r.gp,1),n(r.gm,1),n(r.rp),n(r.rm),r.x,n(r.xv),r.bt==null?'':Math.round(r.bt*1000)/1000])});
  A.push([],['','جمع (خالص)','مثبت = دارایی و طلب، منفی = بدهی؛ بدون ردیف‌های بیرون از جمع و سرمایه',n(K.g,1),'',n(K.r),'','',n(K.xv),''],['','کل وضعیت بر حسب طلا','','','','','','','',K.bt==null?'':Math.round(K.bt*1000)/1000],['','کل وضعیت به تومان','','','',K.bt==null?'':K.tm]);
  if(K.cap){if(K.K)A.push(['','سرمایه خالص (سرمایه − برداشت)','',n(K.cg,1),'',n(K.cr),'','',n(K.cx),K.cbt==null?'':Math.round(K.cbt*1000)/1000]);
  A.push(['','مانده سود','',n(K.pg,1),'',n(K.pr),'','',n(K.px),K.pbt==null?'':Math.round(K.pbt*1000)/1000],['','مانده سود به تومان','','','',K.pbt==null?'':K.ptm])}
  const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};const ws=XLSX.utils.aoa_to_sheet(A);ws['!cols']=[{wch:6},{wch:30},{wch:44},{wch:16},{wch:16},{wch:18},{wch:18},{wch:24},{wch:18},{wch:16}];
  for(const k in ws){const cl=ws[k];if(k[0]!=='!'&&cl&&typeof cl.v==='number'&&Math.abs(cl.v)>=1000)cl.z=Number.isInteger(cl.v)?'#,##0':'#,##0.###'}XLSX.utils.book_append_sheet(wb,ws,'خلاصه وضعیت');save('خلاصه وضعیت '+dates().fa.replace(/[\\/:*?"<>|]/g,'-')+'.xlsx',XLSX.write(wb,{bookType:'xlsx',type:'array'}),'فایل Excel «خلاصه وضعیت» آماده شد')}
