/* ---- v122.1 کارکرد اجناس، کارکرد اشخاص، دفتر روزانه، هزینه‌ها و دفتر شرطی مثل کیمیا ----
   صاحب اپ (۱۶ عکس «به انتخاب خودم» کیمیا): «خرید خالص و فروش خالص هم در این قسمت‌ها مهم است و باید برایش طراحی شود؛ با ترازهای خودمان چک کن».
   گردش کالا (gtRows): هر ردیف کالای سندهای بازه (حساب‌های غیربانکی، سند inv) با نوعش —
     خروجی: فروش s (کالا و ردیف فروش طلا/سکه/ارز)، پرداخت o (تحویل بی‌قیمت)؛ ورودی: خرید b، تعویض w، دریافت i (دریافت بی‌قیمت)، دریافت مرجوعی rt (کالای پس‌آورده).
     پولی (فردایی) و «مانده قبلی» گردش کالا نیست. کلید کالا مثل موجودی (gdStockAll)؛ مرجوعیِ انتخاب‌شده از فروش‌های قبلی (x.rf) به نام همان کالای فروخته‌شده برمی‌گردد.
   خالص: نوع‌های هم‌جهت با «خروجی خالص/ورودی خالص» جمع، نوع‌های جهت مخالف کم —
     فروش خالص = فروش − دریافت مرجوعی؛ خرید خالص = خرید + تعویض (طلای کهنه‌ای که در تعویض گرفته‌ایم هم خرید است).
   در کیمیا «پرداخت مرجوعی، خرید مرجوعی، سازنده، ارز ردیف، گیرنده، فقط چاپ‌نشده‌ها» هم هست؛ این‌ها در برنامه ثبت نمی‌شود. */
const GTT=[['s','فروش','o','کالا و طلا، سکه، ارز فروخته‌شده'],['o','پرداخت','o','تحویل طلا، سکه یا ارز بی‌قیمت'],['b','خرید','i','خرید طلا، سکه و ارز'],['w','تعویض','i','طلای کهنه در تعویض'],['i','دریافت','i','دریافت طلا، سکه یا ارز بی‌قیمت'],['rt','دریافت مرجوعی','i','کالایی که مشتری پس آورده']];
const gtDir=ty=>(GTT.find(z=>z[0]===ty)||[])[2];
const gtTL=ty=>(GTT.find(z=>z[0]===ty)||[])[1]||ty;
const GTG={g:'طلای خام',m:'طلای ساخته',o:'غیر طلا',c:'سکه',f:'ارز'};
const gtGK=x=>x.pz?'سکه پارسیان':!x.cat||x.cat==='تعویض'||x.cat==='مرجوعی'?'متفرقه':x.cat==='آبشده'&&x.sh===1?STK_SH:x.cat;
/* عدد با علامت منفی (چپ عدد، داخل bdi تا در متن راست‌به‌چپ جابه‌جا نشود) */
const gtSg=(v,f)=>v<0?`<bdi dir="ltr">−${f(-v)}</bdi>`:f(v);
const gtR=v=>fmt(Math.round(v));
function gtRows(){const R=[],GM=new Map();try{stkAll().forEach(o=>GM.set(o.k,o.g))}catch(_){}
  const grp=k=>GM.get(k)||(XA[k]?(XA[k].k==='f'?'f':'c'):gCat(k)==='سایر'?'o':'m'),NO=new Map();
  /* مرجوعیِ انتخاب‌شده از فروش‌ها: «شماره سند:i/x ردیف» → کالای همان ردیف فروش */
  const rfK=(c,x)=>{const m=/^(.+):([ix])(\d+)$/.exec(String(x.rf||''));if(!m)return '';let N=NO.get(c.id);if(!N){N=new Map();(c.txs||[]).forEach(t=>{if(t&&!t.del&&t.type==='inv'&&t.no!=null)N.set(String(t.no),t)});NO.set(c.id,N)}
    const t=N.get(m[1]),o=t&&(m[2]==='i'?t.items:t.xr||[])[+m[3]];if(!o)return '';return m[2]==='i'?(o.ab?(o.k||'آبشده'):o.k||''):(o.a==='gold'?gtGK(o):'')};
  for(const {c,t} of rpDocs(0)){if(t.type!=='inv')continue;
    (t.items||[]).forEach(it=>{if(!it)return;const k=it.ab?(it.sh===1?STK_SH:(it.k||'آبشده')):(it.k||'کالا'),g=grp(k),n=+it.cnt||0;R.push({c,t,o:it,ty:'s',k,g,cnt:g==='o'||g==='c'||g==='f',w:+it.w||0,n,ay:+it.ay||750,a:+it.tot||0})});
    (t.xr||[]).forEach(x=>{if(!x||x.pul||rpPv(x))return;const ty=x.t==='sell'?'s':x.t==='out'?'o':x.t==='in'?'i':x.t==='buy'?(x.sw||x.cat==='تعویض'?'w':x.cat==='مرجوعی'?'rt':'b'):'';if(!ty)return;
      if(x.a==='gold'){const k=(ty==='rt'&&rfK(c,x))||gtGK(x),g=grp(k);R.push({c,t,o:x,ty,k,g,cnt:false,w:xrWt(x),n:+x.cnt||0,ay:+x.ay||750,a:+x.amount||0})}
      else{const g=grp(x.a);R.push({c,t,o:x,ty,k:x.a,g,cnt:true,w:0,n:parseFloat(x.q)||0,ay:0,a:+x.amount||0})}})}
  R.forEach(z=>{z.q=z.cnt?z.n:z.w;z.u=z.cnt?((XA[z.k]||{}).u||'عدد'):'گرم';z.w7=z.cnt?0:z.w*z.ay/750});return R}
/* حالت خالص هر گزارش: فروش خالص / خرید خالص / به انتخاب خودم */
const gtMode=C=>C.pr==='ns'?{dir:'o',ty:['s','rt']}:C.pr==='nb'?{dir:'i',ty:['b','w']}:{dir:C.dir||'o',ty:C.ty||[]};
const gtFm=M=>{const P=M.ty.filter(t=>gtDir(t)===M.dir).map(gtTL),N=M.ty.filter(t=>gtDir(t)!==M.dir).map(gtTL);return (P.join(' + ')||'—')+(N.length?' − '+N.join(' − '):'')};
const gtTit=C=>C.pr==='ns'?'فروش خالص':C.pr==='nb'?'خرید خالص':(C.dir==='i'?'ورودی خالص':'خروجی خالص');
function gtFilt(R,C){const ids=C.tab==='p'&&C.ids.length?new Set(C.ids.map(String)):null,gp=C.tab!=='p'&&C.grp.length?new Set(C.grp):null,gk=C.gt==='k'&&C.gk.length?new Set(C.gk):null,gg=C.gt==='g'&&C.gg.length?new Set(C.gg):null,ay=C.ay&&C.ay.length?new Set(C.ay.map(String)):null;
  return R.filter(z=>(!ids||ids.has(String(z.c.id)))&&(!gp||gp.has(z.c.grp||''))&&(!gk||gk.has(z.k))&&(!gg||gg.has(z.g))&&(!ay||(!z.cnt&&ay.has(String(z.ay)))))}
/* جمع خالص به تفکیک کالا (isP=0) یا حساب (isP=1) */
function gtNet(R,M,isP){const sg=ty=>gtDir(ty)===M.dir?1:-1,K=new Map(),T={gw:0,g7:0,a:0,X:{},n:0};
  for(const z of R){if(!M.ty.includes(z.ty))continue;const s=sg(z.ty),id=isP?String(z.c.id):z.k;let o=K.get(id);if(!o)K.set(id,o={id,c:z.c,k:z.k,g:z.g,cnt:z.cnt,u:z.u,q:0,w7:0,a:0,n:0,gw:0,g7:0,X:{},T:{}});
    o.n++;o.a+=s*z.a;T.a+=s*z.a;T.n++;const P=o.T[z.ty]||(o.T[z.ty]={q:0,a:0,gw:0,X:{}});P.a+=z.a;
    if(z.cnt){o.X[z.k]=(o.X[z.k]||0)+s*z.n;T.X[z.k]=(T.X[z.k]||0)+s*z.n;P.X[z.k]=(P.X[z.k]||0)+z.n}else{o.gw+=s*z.w;o.g7+=s*z.w7;T.gw+=s*z.w;T.g7+=s*z.w7;P.gw+=z.w}
    if(!isP){o.q+=s*z.q;o.w7+=s*z.w7;P.q+=z.q}}
  return {K,T,sg}}
/* صفحه خالص کارکرد اجناس / اشخاص */
function gtView(isP){const C=rpC(),M=gtMode(C);let R=gtRows();if(C.pr==='c')R=gtFilt(R,C);const {K,T,sg}=gtNet(R,M,isP),tt=gtTit(C),cl=M.dir==='o'?'r':'b';
  const A=[...K.values()].sort((x,y)=>Math.abs(y.a)-Math.abs(x.a)||Math.abs(isP?y.gw:y.q)-Math.abs(isP?x.gw:x.q));
  const pill=(ty,P,u,cnt)=>{const s=sg(ty),c=gtDir(ty)==='o'?'r':'b',q=isP?[P.gw?wFmt(P.gw)+' گرم':'',...Object.keys(P.X).map(k=>qFmt(P.X[k])+' '+esc((XA[k]||{}).t||k))].filter(Boolean).join('، '):(cnt?qFmt(P.q):wFmt(P.q))+' '+esc(u);return `<i class="${c}">${s<0?'− ':''}${gtTL(ty)} ${q}${P.a?' · '+gtR(P.a):''}</i>`};
  const xs=Object.keys(T.X).filter(k=>Math.abs(T.X[k])>=0.001);
  const cells=[[tt+' طلا',gtSg(T.gw,wFmt)+' گرم',cl,'عیار ۷۵۰: '+gtSg(T.g7,wFmt)],[tt+' مبلغ',gtSg(T.a,gtR),cl,'تومان'],[isP?'حساب':'قلم',rpN(A.length),'',rpN(T.n)+' ردیف'],...xs.slice(0,3).map(k=>[tt+' · '+((XA[k]||{}).t||k),gtSg(T.X[k],qFmt),cl,(XA[k]||{}).u||'عدد'])];
  const rows=A.map(o=>{const tys=GTT.map(z=>z[0]).filter(t=>o.T[t]),sp=`<span class="rppl">${tys.map(t=>pill(t,o.T[t],o.u,o.cnt)).join('')}${!isP&&!o.cnt&&Math.abs(o.w7-o.q)>=0.0005?`<i class="a">عیار ۷۵۰: ${gtSg(o.w7,wFmt)}</i>`:''}</span>`;
    if(isP){const xq=Object.keys(o.X).filter(k=>Math.abs(o.X[k])>=0.001);return rpRow({cls:'tall',av:rpAv(o.c),t:esc(cuName(o.c)),s:sp,v:(Math.abs(o.gw)>=0.0005?`<em class="${cl}"><b>${gtSg(o.gw,wFmt)}</b><small>گرم طلا</small></em>`:'')+xq.map(k=>`<em class="${cl}"><b>${gtSg(o.X[k],qFmt)}</b><small>${esc((XA[k]||{}).t||k)}</small></em>`).join('')+(o.a||(!o.gw&&!xq.length)?`<em class="z"><b>${gtSg(o.a,gtR)}</b><small>تومان</small></em>`:''),at:` data-act="rpCu" data-id="${o.c.id}"`})}
    return rpRow({cls:'tall',av:`<i class="rpav g">${ic(o.cnt?'coin':'ring')}</i>`,t:esc(o.k===STK_SH?'آبشده شرطی':o.k),s:`<small class="rpgg">${esc(GTG[o.g]||'')}</small>`+sp,v:`<em class="${cl}"><b>${gtSg(o.q,o.cnt?qFmt:wFmt)}</b><small>${esc(o.u)}</small></em>`+(o.a?`<em class="z"><b>${gtSg(o.a,gtR)}</b><small>تومان</small></em>`:'')})});
  return rpBar2({per:1,cl:'انتخاب خودم'})+rpPre([['all','هر چی هست'],['ns','فروش خالص'],['nb','خرید خالص'],['c','به انتخاب خودم']])+rpSum(cells)
   +`<div class="rpnote rpfm">${ic('info')} ${tt} = ${gtFm(M)}${M.ty.includes('w')&&M.dir==='i'?' (طلای کهنه‌ای که در تعویض گرفته‌ایم هم خرید است)':''}؛ پولی و «مانده قبلی» جزو گردش کالا نیست</div>`
   +(A.length?`<div class="rpls">${rows.join('')}</div>`:rpNone(['در این بازه ردیفی از این نوع نیست','بازه را بزرگ‌تر کنید یا «به انتخاب خودم» را عوض کنید']))}
/* ---------- کارکرد اشخاص ---------- */
RPF.ppl=function(){const C=RPC.ppl;if(C.pr!=='all')return gtView(1);
  const M=new Map();for(const {c,t} of rpDocs(0)){const o=M.get(c.id)||{c,n:0,s:0,b:0,i:0,o:0,gi:0,go:0,pi:0,po:0},d=rpDocSum(t);o.n++;for(const k in d)o[k]+=d[k];M.set(c.id,o)}
  const A=[...M.values()].sort((x,y)=>(y.s+y.b)-(x.s+x.b)),t=k=>A.reduce((s,o)=>s+o[k],0);
  const part=(l,v,c)=>v?`<i class="${c}">${l} ${fmt(Math.round(v))}</i>`:'';
  return rpBar2({per:1,cl:'انتخاب خودم'})+rpPre([['all','هر چی هست'],['ns','فروش خالص'],['nb','خرید خالص'],['c','به انتخاب خودم']])+rpSum([['فروش',fmt(t('s')),'r','تومان'],['خرید',fmt(t('b')),'b','تومان'],['حساب فعال',rpN(A.length),'']])
   +(A.length?`<div class="rpls">${A.map(o=>rpRow({cls:'tall',av:rpAv(o.c),t:esc(cuName(o.c)),s:`<span class="rppl">${rpN(o.n)} سند ${part('فروش',o.s,'r')}${part('خرید',o.b,'b')}${part('دریافت',o.i,'b')}${part('پرداخت',o.o,'r')}${part('مانده قبلی بدهکاریم',o.pi,'b')}${part('مانده قبلی طلبکاریم',o.po,'r')}${o.gi?`<i class="a">دریافت طلا ${wFmt(o.gi)}</i>`:''}${o.go?`<i class="a">تحویل طلا ${wFmt(o.go)}</i>`:''}</span>`,v:`<em class="z"><b>${fmt(Math.round(o.s+o.b))}</b><small>گردش</small></em>`,at:` data-act="rpCu" data-id="${o.c.id}"`})).join('')}</div>`:rpEmpty())};
/* ---------- کارکرد اجناس ---------- */
RPF.gds=function(){const C=RPC.gds;if(C.pr!=='all')return gtView(0);
  const M=new Map(),G=k=>{let o=M.get(k);if(!o){o={k,sw:0,sa:0,bw:0,ba:0,iw:0,ow:0,n:0,u:'گرم'};M.set(k,o)}return o};
  for(const {t} of rpDocs(0)){if(t.type!=='inv')continue;(t.items||[]).forEach(it=>{const o=G(it.k||'کالا');o.sw+=+it.w||0;o.sa+=+it.tot||0;o.n++});
    (t.xr||[]).forEach(x=>{if(!x||rpPv(x))return;const g=x.a==='gold',k=g?(x.pul?'طلای پولی':x.pz?'سکه پارسیان':(x.cat==='تعویض'||x.cat==='مرجوعی'?'متفرقه':x.cat||'متفرقه')):((XA[x.a]||{}).t||x.a),o=G(k),q=g?xrWt(x):(parseFloat(x.q)||0);if(!g)o.u=(XA[x.a]||{}).u||'عدد';o.n++;
      if(x.t==='sell'){o.sw+=q;o.sa+=+x.amount||0}else if(x.t==='buy'){o.bw+=q;o.ba+=+x.amount||0}else if(x.t==='in')o.iw+=q;else if(x.t==='out')o.ow+=q})}
  const A=[...M.values()].sort((x,y)=>(y.sa+y.ba)-(x.sa+x.ba)||(y.sw+y.bw)-(x.sw+x.bw)),W=(v,u)=>u==='گرم'?wFmt(v):qFmt(v);
  const sw=A.filter(o=>o.u==='گرم').reduce((s,o)=>s+o.sw,0),bw=A.filter(o=>o.u==='گرم').reduce((s,o)=>s+o.bw,0);
  return rpBar2({per:1,cl:'انتخاب خودم'})+rpPre([['all','هر چی هست'],['ns','فروش خالص'],['nb','خرید خالص'],['c','به انتخاب خودم']])+rpSum([['طلای فروخته',wFmt(sw)+' گرم','r'],['طلای خریده',wFmt(bw)+' گرم','b'],['قلم',rpN(A.length),'']])
   +(A.length?`<div class="rpls">${A.map(o=>rpRow({cls:'tall',av:`<i class="rpav g">${ic(o.u==='گرم'?'ring':'coin')}</i>`,t:esc(o.k),s:`<span class="rppl">${o.sw?`<i class="r">فروش ${W(o.sw,o.u)} ${o.u}</i>`:''}${o.bw?`<i class="b">خرید ${W(o.bw,o.u)} ${o.u}</i>`:''}${o.iw?`<i class="a">دریافت ${W(o.iw,o.u)}</i>`:''}${o.ow?`<i class="a">تحویل ${W(o.ow,o.u)}</i>`:''}</span>`,v:(o.sa?`<em class="z"><b>${fmt(Math.round(o.sa))}</b><small>فروش · تومان</small></em>`:'')+(o.ba?`<em class="z"><b>${fmt(Math.round(o.ba))}</b><small>خرید · تومان</small></em>`:'')})).join('')}</div>`:rpEmpty())};
/* ---------- دفتر روزانه ---------- */
const DYT=[['i','دریافت'],['o','پرداخت'],['b','خرید'],['s','فروش'],['rt','دریافت مرجوعی'],['w','تعویض'],['chq','در حساب'],['pass','پاس شدن'],['vos','وصول']];
const DYS=[['cash','نقدی'],['hav','حواله'],['pos','کارتخوان'],['chk','چک'],['pul','پولی (فردایی)'],['adj','کسر و اضافه']];
/* نوع‌ها، روش‌ها و کالاهای یک سند (برای فیلترهای دفتر روزانه) */
function dyInfo(t){const T=new Set(),S=new Set(),K=new Set();
  if(t.type!=='inv'){const m={sell:'s',buy:'b',pin:'i',pout:'o',gin:'i',gout:'o'}[t.type];if(m)T.add(m);if(t.type==='pin'||t.type==='pout')S.add('cash');return {T,S,K}}
  (t.items||[]).forEach(it=>{if(!it)return;T.add('s');K.add(it.ab?(it.sh===1?STK_SH:(it.k||'آبشده')):(it.k||'کالا'))});
  (t.xr||[]).forEach(x=>{if(!x||rpPv(x))return;const ty=x.t==='sell'?'s':x.t==='out'?'o':x.t==='in'?'i':x.t==='buy'?(x.sw||x.cat==='تعویض'?'w':x.cat==='مرجوعی'?'rt':'b'):'';if(ty)T.add(ty);if(x.pul){S.add('pul');return}K.add(x.a==='gold'?gtGK(x):x.a)});
  (t.pays||[]).forEach(p=>{if(!p||rpPv(p))return;const a=pAmt(p),m=p.m;
    if(m==='bkx'&&['chq','pass','vos'].includes(p.k))T.add(p.k);else if(m==='chk')T.add(chkOut(p)?'o':'i');else if(a>0)T.add('i');else if(a<0)T.add('o');
    if(m==='cash')S.add('cash');else if(m==='hav'||m==='cust'||m==='dep'||m==='nm'||(m==='lnk'&&p.lm!=='pos'))S.add('hav');else if(m==='pos'||(m==='lnk'&&p.lm==='pos')||(m==='bkx'&&p.k==='bpos'))S.add('pos');
    else if(m==='chk'||(m==='bkx'&&p.k==='chk'))S.add('chk');else if(m==='adj'||m==='off'||(m==='bkx'&&(p.k==='adj'||p.k==='add'||p.k==='sub')))S.add('adj')});
  if(+t.disc)S.add('adj');return {T,S,K}}
const rpBy=(c,t)=>{try{return (txBy(c,t)||{}).a||''}catch(_){return t.by0||t.by||''}};
/* فیلتر «به انتخاب خودم» دفتر روزانه (null = همه) */
function dyPass(){const C=RPC.day;if(C.pr!=='c')return null;const ids=C.tab==='p'&&C.ids.length?new Set(C.ids.map(String)):null,gp=C.tab!=='p'&&C.grp.length?new Set(C.grp):null;let GM=null;
  if(C.gt==='g'&&C.gg.length){GM=new Map();try{stkAll().forEach(o=>GM.set(o.k,o.g))}catch(_){}}
  return ({c,t})=>{if(ids&&!ids.has(String(c.id)))return false;if(gp&&!gp.has(c.grp||''))return false;if(C.us.length&&!C.us.includes(rpBy(c,t)))return false;
    if(!C.ty.length&&!C.sp.length&&!(C.gt==='k'?C.gk.length:C.gg.length))return true;const I=dyInfo(t);
    if(C.ty.length&&!C.ty.some(v=>I.T.has(v)))return false;if(C.sp.length&&!C.sp.some(v=>I.S.has(v)))return false;
    if(C.gt==='k'&&C.gk.length&&!C.gk.some(v=>I.K.has(v)))return false;if(GM&&![...I.K].some(k=>C.gg.includes(GM.get(k)||(XA[k]?(XA[k].k==='f'?'f':'c'):'m'))))return false;return true}}
RPF.day=function(){/* بازبینی گزارش‌ها: فهرست = هر سندِ هر حساب یک بار (طرف دوم حواله‌ها و سندهای خودکار بانک تکرار نمی‌شود)؛ جمع‌ها = حساب‌های غیربانکی، «مانده قبلی» دریافت یا پرداخت نیست */
  const C=RPC.day,F=dyPass(),L=rpDocs(1).filter(z=>rpPrim(z.t)&&(!F||F(z))).sort((a,b)=>String(b.t.date+(b.t.at||'')).localeCompare(String(a.t.date+(a.t.at||''))));if(F&&C.asc)L.reverse();
  /* جمع‌ها مثل قبل از همه سندهای حساب‌های غیربانکی (طرف دوم حواله مشتری به مشتری هم دریافت/پرداختِ همان حساب است)، با همان فیلتر */
  let S=0,I=0,O=0;rpDocs(0).forEach(z=>{if(F&&!F(z))return;const d=rpDocSum(z.t);S+=d.s;I+=d.i;O+=d.o});
  const ttl=t=>t.type==='inv'?(typeof dnKind==='function'?dnKind(t):invTitle(t)).trim()+' '+toFa(t.no||''):({sell:'فروش',buy:'خرید',pin:'دریافت وجه',pout:'پرداخت وجه',gin:'دریافت طلا',gout:'تحویل طلا'})[t.type]||'سند';
  const cu=C.pr==='c';let last='',h='';L.slice(0,500).forEach(({c,t})=>{if(t.date!==last){last=t.date;const r=relDay(t.date);h+=`<div class="fday">${['امروز','دیروز','فردا'].includes(r)?r+'، ':''}${esc(dates(t.date).fa)}</div>`}
    let r;if(cu&&C.sum){const d=txD(t),by=rpBy(c,t);r=rpRow({av:rpAv(c),t:esc(cuName(c)),s:esc(ttl(t))+(by?' · '+esc(by):''),v:Math.abs(d.r||0)>=1?rpVal(d.r,'تومان'):Math.abs(d.g||0)>=0.0005?rpVal(d.g,'گرم',wFmt):'<em class="z"><small>بی‌اثر</small></em>',at:` data-act="rpTx" data-cu="${c.id}" data-tx="${t.id}"`})}
    else{r=rpTxRow(c,t);const ex=cu?(C.pct?rpPctL(t):'')+(C.cp?rpCpL(c,t):''):'';if(ex&&r.endsWith('</div>'))r=r.slice(0,-6)+ex+'</div>'}h+=r});
  return rpBar2({per:1,cl:'انتخاب خودم'})+rpPre([['all','هر چی هست'],['c','به انتخاب خودم']])+rpSum([['سند',rpN(L.length),''],['فروش',fmt(S),'r','تومان'],['دریافت',fmt(I),'b','تومان'],['پرداخت',fmt(O),'r','تومان']])
   +(L.length?`<div class="rpls">${h}</div>`+rpTrunc(L.length,500,'سند','تازه‌ترها آمده؛ برای بقیه بازه را کوتاه‌تر کنید'):cu?rpNone():rpEmpty())};
/* ---------- هزینه‌ها: سندهای حساب‌های «هزینه» + کسر و اضافه‌های برچسب‌دار (تخفیف، هزینه بانکی، …) — برچسب‌های کیمیا همان علت‌های کسر و اضافه است ---------- */
function expRows(){const A=[],J=[];for(const {c,t} of rpDocs(1)){if(c.grp==='هزینه'){A.push({c,t});continue}if(t.type!=='inv'||!rpPrim(t))continue;
    (t.pays||[]).forEach(p=>{if(!p)return;let g;if(p.m==='adj')g=p.why;else if(p.m==='off')g='تخفیف';else if(p.m==='bkx'&&(p.k==='adj'||p.k==='add'||p.k==='sub'))g=p.why;else return;const a=pAmt(p);if(!a)return;J.push({c,t,p,a,tg:clean(g||'')||'بدون برچسب'})})}
  return {A,J}}
function expFilt(X){const C=RPC.exp;if(C.pr!=='c')return X;const ids=C.tab==='p'&&C.ids.length?new Set(C.ids.map(String)):null,gp=C.tab!=='p'&&C.grp.length?new Set(C.grp):null,sel=C.tg.length||C.ha.length;
  const ok=z=>(!ids||ids.has(String(z.c.id)))&&(!gp||gp.has(z.c.grp||''))&&(!C.us.length||C.us.includes(rpBy(z.c,z.t)));
  return {A:X.A.filter(z=>ok(z)&&(!sel||C.ha.map(String).includes(String(z.c.id)))),J:X.J.filter(z=>ok(z)&&(!sel||C.tg.includes(z.tg)))}}
RPF.exp=function(){const C=RPC.exp,{A,J}=expFilt(expRows());A.sort((a,b)=>String(b.t.date).localeCompare(String(a.t.date)));
  const tot=A.reduce((s,z)=>s+(txD(z.t).r||0),0),jp=J.filter(z=>z.a>0).reduce((s,z)=>s+z.a,0),jm=J.filter(z=>z.a<0).reduce((s,z)=>s-z.a,0);
  const G=new Map();J.forEach(z=>{let o=G.get(z.tg);if(!o)G.set(z.tg,o={tg:z.tg,L:[],p:0,m:0});o.L.push(z);if(z.a>0)o.p+=z.a;else o.m-=z.a});
  let h='';if(A.length){h+=`<div class="rpgh2"><b>حساب‌های هزینه</b> <small>${rpN(A.length)} سند · ${fmt(Math.abs(tot))} تومان</small></div>`;let last='';A.forEach(({c,t})=>{if(t.date!==last){last=t.date;h+=`<div class="fday">${esc(dates(t.date).fa)}</div>`}h+=rpTxRow(c,t)})}
  [...G.values()].sort((a,b)=>(b.p+b.m)-(a.p+a.m)).forEach(o=>{h+=`<div class="rpgh2"><b>${esc(o.tg)}</b> <small>${rpN(o.L.length)} ردیف${o.p?' · اضافه '+fmt(o.p):''}${o.m?' · کسر '+fmt(o.m):''}</small></div>`;
    o.L.sort((a,b)=>String(b.t.date).localeCompare(String(a.t.date))).forEach(({c,t,a})=>{h+=rpRow({av:rpAv(c),t:esc(cuName(c)),s:`${a>0?'اضافه':'کسر'} · ${esc(o.tg)} · ${dates(t.date).fa}${t.no?' · سند '+toFa(t.no):''}`,v:`<em class="${a>0?'b':'r'}"><b>${fmt(Math.abs(a))}</b><small>${a>0?'اضافه':'کسر'}</small></em>`,at:` data-act="rpTx" data-cu="${c.id}" data-tx="${t.id}"`})})});
  return rpBar2({per:1,cl:'انتخاب خودم'})+rpPre([['all','هر چی هست'],['c','به انتخاب خودم']])
   +rpSum([['جمع هزینه‌ها',fmt(Math.abs(tot)),'r','تومان'],['سند',rpN(A.length),''],['کسر و اضافه',fmt(jp+jm),'a',rpN(J.length)+' ردیف برچسب‌دار']])
   +(h?`<div class="rpls">${h}</div>`:C.pr==='c'?rpNone():rpEmpty('حساب هزینه‌ای در این بازه سند ندارد'))};
/* ---------- دفتر شرطی: «آبشده شرطی» (عیار نخورده) و «جواب‌دار» (عیارش ثبت شده) ---------- */
const CDD=[['b','خرید'],['i','دریافت'],['s','فروش'],['o','تحویل']];
const cdTy=o=>o.ab||o.t==='sell'?'s':o.t==='out'?'o':o.t==='buy'?'b':'i';
function cdRows(v){const C=RPC.cond,R=[],[f,tt]=rpRange(),ids=C.tab==='p'&&C.ids.length?new Set(C.ids.map(String)):null,gp=C.tab!=='p'&&C.grp.length?new Set(C.grp):null;
  for(const c of CU()){if(!cuSeen(c))continue;if(ids&&!ids.has(String(c.id)))continue;if(gp&&!gp.has(c.grp||''))continue;for(const t of (c.txs||[])){if(!t||t.del||t.type!=='inv')continue;
    [...(t.items||[]),...(t.xr||[])].forEach(o=>{if(!o||!(v==='o'?o.sh===1:o.sh===2))return;const ty=cdTy(o);if(C.d.length&&!C.d.includes(ty))return;let d=t.date||'';if(v==='r'){d=o.sht?rpIso(new Date(o.sht)):t.date||'';if(d<f||d>tt)return}R.push({c,t,o,ty,d})})}}
  return R}
const cdWt=o=>o.a?xrWt(o):(+o.w||0);
RPF.cond=function(){const C=RPC.cond,v=C.v||'o',R=cdRows(v),out=z=>z.ty==='s'||z.ty==='o',wi=R.filter(z=>!out(z)).reduce((s,z)=>s+cdWt(z.o),0),wo=R.filter(out).reduce((s,z)=>s+cdWt(z.o),0),TL={b:'خرید',i:'دریافت',s:'فروش',o:'تحویل'};
  const seg=`<div class="seg rpseg2">${[['o','آبشده شرطی'],['r','جواب‌دار']].map(([k,t])=>`<button class="${v===k?'on':''}" data-act="rp2Set" data-f="v" data-v="${k}">${t}</button>`).join('')}</div>`;
  if(v==='o'){R.sort((a,b)=>String(a.t.date).localeCompare(String(b.t.date)));
    return rpBar2({cl:'انتخاب خودم'})+seg+rpSum([['خرید و دریافت',wFmt(wi)+' گرم','b','شرطی باز'],['فروش و تحویل',wFmt(wo)+' گرم','r','شرطی باز'],['ردیف',rpN(R.length),'','از هر تاریخی']])
     +(R.length?`<div class="rpls">${R.map(({c,t,o,ty})=>rpRow({av:rpAv(c),t:esc(cuName(c)),s:`${TL[ty]} · ${dates(t.date).fa} · ${rpN(rpDays(t.date))} روز${o.ang?' · انگ '+esc(toFa(o.ang)):''}${o.lab?' · '+esc(o.lab):''}`,v:`<em class="a"><b>${wFmt(cdWt(o))}</b><small>گرم</small></em>`,at:` data-act="rpTx" data-cu="${c.id}" data-tx="${t.id}"`})).join('')}</div>`:rpEmpty('آبشده شرطی بازی نیست'))}
  /* جواب‌دار: عیار ثبت‌شده و اثرش بر حساب (shd: تغییر مبلغ و طلای ۷۵۰ همان ردیف) — بازه بر پایه روز ثبت عیار */
  R.sort((a,b)=>String(b.d).localeCompare(String(a.d)));const dr=R.reduce((s,z)=>s+(+(z.o.shd||{}).r||0),0),dg=R.reduce((s,z)=>s+(+(z.o.shd||{}).g||0),0);
  return rpBar2({per:1,cl:'انتخاب خودم'})+seg+rpSum([['خرید و دریافت',wFmt(wi)+' گرم','b','جواب گرفته'],['فروش و تحویل',wFmt(wo)+' گرم','r','جواب گرفته'],['ردیف',rpN(R.length),'',dg?'اثر طلا '+gtSg(dg,wFmt)+' گرم':dr?'اثر مبلغ '+gtSg(dr,gtR):'روز ثبت عیار در بازه']])
   +(R.length?`<div class="rpls">${R.map(({c,t,o,ty,d})=>{const e=o.shd||{},ef=[e.g?'طلا '+gtSg(+e.g,wFmt)+' گرم':'',e.r?'مبلغ '+gtSg(+e.r,gtR):''].filter(Boolean).join('، ');
       return rpRow({av:rpAv(c),t:esc(cuName(c)),s:`${TL[ty]} · سند ${dates(t.date).fa} · عیار ثبت ${d?dates(d).fa:'—'}${o.ang?' · انگ '+esc(toFa(o.ang)):''}${ef?' · اثر '+ef:''}`,v:`<em class="a"><b>${wFmt(cdWt(o))}</b><small>عیار ${toFa(o.ay||'')}</small></em>`,at:` data-act="rpTx" data-cu="${c.id}" data-tx="${t.id}"`})}).join('')}</div>`:rpNone(['در این بازه عیار هیچ آبشده شرطی ثبت نشده','بازه را بزرگ‌تر کنید']))};
/* ---------- پنجره «به انتخاب خودم» این گزارش‌ها ---------- */
const rpPerT=(C,G)=>rpTabH(C.tab,[['p','شخص',C.ids.length],['g','گروه',C.grp.length]])+(C.tab==='p'?rpPickH(C,'حساب‌ها',G):`<div class="f6h">گروه حساب‌ها${C.grp.length?' · '+toFa(C.grp.length)+' انتخاب':' · همه'}</div><div class="cufg2">${groupsList().map(g=>rpCk(C.grp.includes(g),'rpMul',`data-f="grp" data-v="${esc(g)}"`,esc(g),'',null,ic('users'))).join('')}</div>`);
const rpUsL=L=>{const M=new Map();L.forEach(({c,t})=>{const u=rpBy(c,t);if(u)M.set(u,(M.get(u)||0)+1)});return [...M.entries()].sort((a,b)=>b[1]-a[1])};
const rpAllB=(f,n,on)=>rpCk(on,'rpSelAll',`data-f="${f}"`,'انتخاب همه','',null,ic('check'));
function rp3Cus(k,sec,C){
  if(k==='gds'||k==='ppl'){const R=gtRows(),n=ty=>R.filter(z=>z.ty===ty).length,GK=new Map(),AY=new Map();R.forEach(z=>{GK.set(z.k,{g:z.g,n:((GK.get(z.k)||{}).n||0)+1});if(!z.cnt)AY.set(String(z.ay),(AY.get(String(z.ay))||0)+1)});
    const dir=`<div class="seg rpseg3">${[['o','خروجی خالص'],['i','ورودی خالص']].map(([v,t])=>`<button type="button" class="${C.dir===v?'on':''}" data-act="gtDirS" data-v="${v}">${t}</button>`).join('')}</div>`;
    return `<div class="f6h">نمایش</div>${dir}<div class="rpnote rpfm">${ic('info')} ${C.dir==='i'?'ورودی خالص':'خروجی خالص'} = ${gtFm({dir:C.dir,ty:C.ty})} · تیک‌های هم‌جهت جمع، جهت دیگر کم می‌شود</div>`
     +sec('نوع ردیف'+(C.ty.length?' · '+toFa(C.ty.length)+' انتخاب':''),rpAllB('ty',0,C.ty.length===GTT.length)+GTT.map(([v,l,d,s])=>rpCk(C.ty.includes(v),'rpMul',`data-f="ty" data-v="${v}"`,l,(d===C.dir?'جمع می‌شود · ':'کم می‌شود · ')+s,n(v),ic(d==='o'?'arU':'arD'))).join(''))
     +rpTabH(C.gt,[['k','جنس',C.gk.length],['g','گروه جنس',C.gg.length]],'gt')
     +(C.gt==='k'?sec('جنس'+(C.gk.length?' · '+toFa(C.gk.length)+' انتخاب':' · همه'),[...GK.entries()].sort((a,b)=>b[1].n-a[1].n).map(([v,o])=>rpCk(C.gk.includes(v),'rpMul',`data-f="gk" data-v="${esc(v)}"`,esc(v===STK_SH?'آبشده شرطی':v),esc(GTG[o.g]||''),o.n,ic(o.g==='c'||o.g==='f'?'coin':'ring'))).join('')||'<div class="rpem"><b>در این بازه کالایی نیست</b></div>')
       :sec('گروه جنس'+(C.gg.length?' · '+toFa(C.gg.length)+' انتخاب':' · همه'),Object.keys(GTG).map(v=>rpCk(C.gg.includes(v),'rpMul',`data-f="gg" data-v="${v}"`,GTG[v],'',R.filter(z=>z.g===v).length,ic(v==='c'||v==='f'?'coin':'ring'))).join('')))
     +sec('محدود به عیار'+(C.ay.length?' · '+toFa(C.ay.length)+' انتخاب':' · همه'),[...AY.entries()].sort((a,b)=>+b[0]-+a[0]).map(([v,c])=>rpCk(C.ay.includes(v),'rpMul',`data-f="ay" data-v="${v}"`,'عیار '+toFa(v),'',c,ic('ring'))).join('')||'<div class="rpem"><b>ردیف طلایی در بازه نیست</b></div>')
     +rpPerT(C,c=>c.grp!=='بانک')}
  if(k==='day'){const L=rpDocs(1).filter(z=>rpPrim(z.t)),I=L.map(z=>dyInfo(z.t)),nT=v=>I.filter(x=>x.T.has(v)).length,nS=v=>I.filter(x=>x.S.has(v)).length,GK=new Map();I.forEach(x=>x.K.forEach(k=>GK.set(k,(GK.get(k)||0)+1)));
    return sec('نمایش',rpSw(C.sum,'sum','خلاصه','یک خط برای هر سند')+rpSw(C.asc,'asc','به ترتیب تاریخ','قدیم بالا')+rpSw(C.pct,'pct','چاپ درصدها در ردیف جدا','زیر هر سند: وزن، اجرت و سود هر کالا')+rpSw(C.cp,'cp','در حواله، اسم شخص مقابل','زیر هر سند: حواله از/به چه کسی'))
     +sec('نوع سند'+(C.ty.length?' · '+toFa(C.ty.length)+' انتخاب':' · همه'),rpAllB('ty',0,C.ty.length===DYT.length)+DYT.map(([v,l])=>rpCk(C.ty.includes(v),'rpMul',`data-f="ty" data-v="${v}"`,l,'',nT(v),ic('list'))).join(''))
     +sec('انتخاب ویژه'+(C.sp.length?' · '+toFa(C.sp.length)+' انتخاب':' · همه'),DYS.map(([v,l])=>rpCk(C.sp.includes(v),'rpMul',`data-f="sp" data-v="${v}"`,l,'',nS(v),ic(v==='chk'?'cheq':v==='pos'?'card':'debt'))).join(''))
     +rpTabH(C.gt,[['k','جنس',C.gk.length],['g','گروه جنس',C.gg.length]],'gt')
     +(C.gt==='k'?sec('جنس'+(C.gk.length?' · '+toFa(C.gk.length)+' انتخاب':' · همه'),[...GK.entries()].sort((a,b)=>b[1]-a[1]).map(([v,c])=>rpCk(C.gk.includes(v),'rpMul',`data-f="gk" data-v="${esc(v)}"`,esc(v===STK_SH?'آبشده شرطی':(XA[v]||{}).t||v),'',c,ic(XA[v]?'coin':'ring'))).join('')||'<div class="rpem"><b>در این بازه کالایی نیست</b></div>')
       :sec('گروه جنس'+(C.gg.length?' · '+toFa(C.gg.length)+' انتخاب':' · همه'),Object.keys(GTG).map(v=>rpCk(C.gg.includes(v),'rpMul',`data-f="gg" data-v="${v}"`,GTG[v],'',null,ic(v==='c'||v==='f'?'coin':'ring'))).join('')))
     +sec('کاربر (ثبت‌کننده)'+(C.us.length?' · '+toFa(C.us.length)+' انتخاب':' · همه'),rpUsL(L).map(([u,c])=>rpCk(C.us.includes(u),'rpMul',`data-f="us" data-v="${esc(u)}"`,esc(u),'',c,ic('user'))).join('')||'<div class="rpem"><b>نام ثبت‌کننده در سندهای بازه نیست</b></div>')
     +rpPerT(C)}
  if(k==='exp'){const X=expRows(),TG=new Map();bdReasons().forEach(g=>TG.set(g,0));X.J.forEach(z=>TG.set(z.tg,(TG.get(z.tg)||0)+1));const HA=CU().filter(c=>c.grp==='هزینه'),nA=id=>X.A.filter(z=>String(z.c.id)===String(id)).length;
    return `<div class="rpnote">${ic('info')} هیچ تیک = همه؛ با تیک برچسب یا حساب هزینه فقط همان‌ها می‌آید</div>`
     +sec('برچسب‌ها (علت کسر و اضافه)'+(C.tg.length?' · '+toFa(C.tg.length)+' انتخاب':''),[...TG.entries()].sort((a,b)=>b[1]-a[1]).map(([v,c])=>rpCk(C.tg.includes(v),'rpMul',`data-f="tg" data-v="${esc(v)}"`,esc(v),'',c,ic('tag'))).join(''))
     +(HA.length?sec('حساب‌های هزینه'+(C.ha.length?' · '+toFa(C.ha.length)+' انتخاب':''),HA.map(c=>rpCk(C.ha.map(String).includes(String(c.id)),'rpMul',`data-f="ha" data-v="${c.id}"`,esc(cuName(c)),'',nA(c.id),ic('tag'))).join('')):'')
     +sec('کاربر (ثبت‌کننده)'+(C.us.length?' · '+toFa(C.us.length)+' انتخاب':' · همه'),rpUsL([...X.A,...X.J]).map(([u,c])=>rpCk(C.us.includes(u),'rpMul',`data-f="us" data-v="${esc(u)}"`,esc(u),'',c,ic('user'))).join('')||'<div class="rpem"><b>نام ثبت‌کننده در سندهای بازه نیست</b></div>')
     +rpPerT(C)}
  if(k==='gfx'&&typeof gfxCus==='function')return gfxCus(sec,C);
  if(k==='cond')return sec('نوع ردیف'+(C.d.length?' · '+toFa(C.d.length)+' انتخاب':' · همه'),CDD.map(([v,l])=>rpCk(C.d.includes(v),'rpMul',`data-f="d" data-v="${v}"`,l,'',cdRows(C.v||'o').filter(z=>z.ty===v).length,ic('coin'))).join(''))+rpPerT(C,c=>c.grp!=='بانک');
  return ''}
/* «خروجی خالص / ورودی خالص»: با عوض شدن جهت، تیک‌ها به حالت معمول همان جهت برمی‌گردد (فروش − مرجوعی / خرید + تعویض) */
ACT.gtDirS=d=>{const C=rpC();C.dir=d.v;C.ty=d.v==='i'?['b','w']:['s','rt'];if(C.pr)C.pr='c';rpCusRe()};
ACT.rpSelAll=d=>{const C=rpC(),L=(RPT.k==='day'?DYT:GTT).map(z=>z[0]);C[d.f]=(C[d.f]||[]).length===L.length?[]:L.slice();if(C.pr)C.pr='c';rpCusRe()};
