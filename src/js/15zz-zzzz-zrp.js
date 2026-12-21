/* ---- v122.0 گزارش‌ها مثل کیمیا (صاحب اپ: عکس‌های «به انتخاب خودم» کیمیا — «با گزارشات خودمون چک کن») ----
   دفتر چک: «نوع و وضعیت»؛ دفتر فردایی: شخص/گروه، ارز مبدأ و مقصد، همه دارایی‌ها؛ سهم شرکا: درصد هر شریک از خلاصه وضعیت (تقسیم سهم)؛
   تازه: «گردش موجودی» (صندوق یا هر کالا با مانده بعد از هر ردیف) و «سود خرید و فروش» (هر روز به قیمت روز، مثل کیمیا).
   فقط نمایش؛ تنها چیزی که ذخیره می‌شود درصدهای «تقسیم سهم» است (cfg.shr). */
const rp2Kl=k=>k==='r'?'تومان':k==='g'?'طلا':((XA[k]||{}).t||k);
const rp2U=k=>k==='g'?'گرم':((XA[k]||{}).u||'عدد');
const rp2Q=(k,v)=>k==='g'?wFmt(v):qFmt(v);
const rp2Nm=id=>{const x=custs.find(z=>String(z.id)===String(id));return x?cuName(x):''};
ACT.rp2Set=d=>{const C=rpC();C[d.f]=d.v;if($('sheet')&&!$('ov').classList.contains('hide'))closeSheet();render()};
/* ---------- دفتر چک: نوع و وضعیت ---------- */
const CHQST=[['h','موجود','چک دریافتی در دست، سررسید نرسیده'],['hd','موجود · سررسید رسیده','در دست و سررسیدش رسیده یا گذشته'],['sp','پرداختی','چک دریافتی که به دیگری داده شد'],
  ['np','پاس نشده','چک خودمان، سررسید نرسیده'],['pd','سررسید رسیده','چک خودمان که سررسیدش رسیده یا گذشته'],['bchk','چک · حساب بانک','سند بانکی'],['bchq','در حساب','سند بانکی'],['bpass','پاس شده','سند بانکی'],['bvos','وصول شده','سند بانکی']];
function chqRows(){const R=[],td=todayISO();for(const {c,t} of rpDocs(1)){if(t.type!=='inv')continue;(t.pays||[]).forEach(p=>{if(!p)return;
    if(p.m==='bkx'&&['chk','chq','pass','vos'].includes(p.k)){R.push({c,t,p,ty:['bank'],st:'b'+p.k});return}
    if(p.m!=='chk'||c.grp==='بانک')return;const o=chkOut(p),due=!!p.cd&&p.cd<=td;
    if(!o){const sp=p.ck?chkSpent(p.ck):null;R.push({c,t,p,q:1,sp,ty:[p.ct||'دیگران'],st:sp?'sp':due?'hd':'h'});return}
    if(p.cf)R.push({c,t,p,q:1,ty:[p.ct||'دیگران'],st:'sp'});else R.push({c,t,p,q:1,ty:['own',...(p.ct==='امانی'?['امانی']:[])],st:due?'pd':'np'})})}
  return R.sort((a,b)=>String(b.t.date).localeCompare(String(a.t.date)))}
const chqTyL=()=>[...chkTypes().map(t=>[t,t]),['own','حساب مغازه','چک خودمان از دسته‌چک مغازه'],['bank','چک‌های حساب بانکی','ردیف‌های سند بانکی']];
RPF.chq=function(){const C=RPC.chq,cu=C.pr==='c',A=chqRows(),R=cu?A.filter(z=>(!C.ty.length||z.ty.some(v=>C.ty.includes(v)))&&(!C.st.length||C.st.includes(z.st))):A;
  const lab=k=>({chk:'چک',chq:'در حساب',pass:'پاس شدن',vos:'وصول'})[k]||k,stL=s=>(CHQST.find(z=>z[0]===s)||[])[1]||'',Q=R.filter(z=>z.q),B=R.filter(z=>!z.q),qi=Q.filter(z=>!chkOut(z.p)),qo=Q.filter(z=>chkOut(z.p)),hd=qi.filter(z=>z.st==='h'||z.st==='hd'),sm=L=>L.reduce((s,z)=>s+chkV(z.p),0),tot=B.reduce((s,z)=>s+Math.abs(+z.p.amount||0),0);
  const row=z=>{const {c,t,p,q}=z;if(!q)return rpRow({av:rpAv(c),t:esc(cuName(c)),s:`${lab(p.k)} · ${dates(t.date).fa}${p.why?' · '+esc(p.why):''}`,v:`<em class="b"><b>${fmt(Math.abs(+p.amount||0))}</b><small>تومان</small></em>`,at:` data-act="rpTx" data-cu="${c.id}" data-tx="${t.id}"`});
    const o=chkOut(p),st=o?(p.cf?'پرداختی · از چک «'+esc(p.cfu||'')+'»':stL(z.st)+' · چک مغازه'):z.sp?'پرداختی · به «'+esc(cuName(z.sp.c))+'»':stL(z.st);
    return rpRow({av:rpAv(c),t:esc(cuName(c)),s:`${o?'پرداخت':'دریافت'} چک ${esc(p.ct||'')} · ${[p.cb?esc(p.cb):'',p.cn?esc(toFa(p.cn)):''].filter(Boolean).join(' ')} · سررسید ${p.cd?chkDS(p.cd)+' ('+chkRel(p.cd)+')':'—'} · <b>${st}</b>`,v:`<em class="${o?'r':'b'}"><b>${fmt(chkV(p))}</b><small>${chkAm0(p)?'امانی':'تومان'}</small></em>`,at:` data-act="rpTx" data-cu="${c.id}" data-tx="${t.id}"`})};
  return rpBar2({per:1,cl:'انتخاب خودم'})+rpPre([['all','هر چی هست'],['c','به انتخاب خودم']])
   +rpSum([['چک دریافتی',fmt(sm(qi)),'b',rpN(qi.length)+' چک'],['چک پرداختی',fmt(sm(qo)),'r',rpN(qo.length)+' چک'],['موجود (در دست)',fmt(sm(hd)),'g',rpN(hd.length)+' چک'],...(B.length?[['چک‌های بانکی',fmt(tot),'a',rpN(B.length)+' ردیف']]:[])])+(R.length?`<div class="rpls">${R.map(row).join('')}</div>`:rpNone(['چکی در این بازه ثبت نشده','بازه را بزرگ‌تر کنید یا «به انتخاب خودم» را بردارید']))};
/* ---------- دفتر فردایی: همه دارایی‌ها، مبدأ → مقصد ---------- */
function fwdRows(){const R=[];for(const {c,t} of rpDocs(0)){if(t.type!=='inv')continue;(t.xr||[]).forEach(x=>{if(!x||!x.pul||rpPv(x)||x.cat==='قلک'||!(x.t==='sell'||x.t==='buy'))return;const k=x.a==='gold'?'g':x.a,q=x.a==='gold'?xrWt(x):parseFloat(x.q)||0;
    R.push({c,t,x,k,q,fr:x.t==='sell'?'r':k,to:x.t==='sell'?k:'r'})})}return R}
const rp2Kinds=()=>{xaSync();return [['r','تومان (ریال)'],['g','طلا'],...Object.keys(XA).map(k=>[k,XA[k].t||k])]};
RPF.fwd=function(){const C=RPC.fwd,cu=C.pr==='c',ids=cu&&C.tab==='p'&&C.ids.length?new Set(C.ids.map(String)):null;
  const R=fwdRows().filter(z=>!cu||((ids?ids.has(String(z.c.id)):!C.grp.length||C.grp.includes(z.c.grp||''))&&(!C.fr.length||C.fr.includes(z.fr))&&(!C.to.length||C.to.includes(z.to))));
  const K={};R.forEach(z=>{const o=K[z.k]||(K[z.k]={s:0,b:0,a:0});if(z.x.t==='sell')o.s+=z.q;else o.b+=z.q;o.a+=+z.x.amount||0});
  /* طلا همیشه سه خانه (فروش، خرید، خالص) مثل قبل؛ سکه و ارز فقط وقتی هست، هر کدام یک خانه «خالص» */
  const g=K.g||{s:0,b:0},cells=[['فروش فردایی',wFmt(g.s)+' گرم','r'],['خرید فردایی',wFmt(g.b)+' گرم','b'],['خالص',wFmt(Math.abs(g.s-g.b))+' گرم',g.s>=g.b?'r':'b',g.s>=g.b?'فروش بیشتر':'خرید بیشتر']];
  Object.keys(K).filter(k=>k!=='g').forEach(k=>{const o=K[k],n=o.s-o.b;cells.push([rp2Kl(k)+' · خالص',rp2Q(k,Math.abs(n))+' '+rp2U(k),n>=0?'r':'b',n>=0?'فروش بیشتر':'خرید بیشتر'])});
  return rpBar2({per:1,cl:'انتخاب خودم'})+rpPre([['all','هر چی هست'],['c','به انتخاب خودم']])+rpSum(cells)
   +(R.length?`<div class="rpls">${R.sort((a,b)=>String(b.t.date).localeCompare(String(a.t.date))).map(({c,t,x,k,q,fr,to})=>rpRow({av:rpAv(c),t:esc(cuName(c)),s:`${rp2Kl(fr)} ← ${rp2Kl(to)} · ${x.t==='sell'?'فروش':'خرید'} پولی · ${dates(t.date).fa} · ${fmt(+x.amount||0)} تومان`,v:`<em class="${x.t==='sell'?'r':'b'}"><b>${rp2Q(k,q)}</b><small>${esc(rp2U(k))} ${esc(k==='g'?'':rp2Kl(k))}</small></em>`,at:` data-act="rpTx" data-cu="${c.id}" data-tx="${t.id}"`})).join('')}</div>`:rpNone(['در این بازه فروش یا خرید پولی (فردایی) نیست','بازه را بزرگ‌تر کنید یا «به انتخاب خودم» را بردارید']))};
/* ---------- سهم شرکا: درصد هر شریک از خلاصه وضعیت (کیمیا: سهم طلا، سهم مبلغ) ---------- */
const capPL=()=>CU().filter(c=>c.grp==='سرمایه');
function capPct(L){const S=(cfgRec()||{}).shr||{},has=L.some(c=>S[c.id]!=null);if(has)return new Map(L.map(c=>[c.id,+S[c.id]||0]));
  const B=L.map(c=>Math.abs(cuBal(c).R)),T=B.reduce((s,v)=>s+v,0);return new Map(L.map((c,i)=>[c.id,T>=1?Math.round(B[i]/T*10000)/100:Math.round(10000/L.length)/100]))}
RPF.cap=function(){const C=RPC.cap,L=capPL();if(!L.length)return rpEmpty('حسابی با نوع «سرمایه» تعریف نشده');
  let K;try{K=smCalc(smData(''))}catch(e){console.error(e);return rpEmpty('خلاصه وضعیت ساخته نشد')}
  const pb=C.b!=='t',bg=pb?K.pg:K.g,br=pb?K.pr:K.r,bx=pb?K.px:K.xv,bt=pb?K.pbt:K.bt,P=capPct(L),sp=[...P.values()].reduce((s,v)=>s+v,0),saved=!!((cfgRec()||{}).shr&&L.some(c=>(cfgRec().shr||{})[c.id]!=null));
  const sv2=(v,f,u,w)=>`<em class="${v<-0.0004?'r':'g'}"><b>${v<-0.0004?'−':''}${f(Math.abs(v))}</b><small>${u}${w?' · '+w:''}</small></em>`,wd=v=>v<-0.0004?(pb?'زیان':'منفی'):(pb?'سود':'دارایی');
  const top=`<div class="seg rpseg2 rpkx">${[['p','مانده سود'],['t','کل وضعیت']].map(([v,t])=>`<button class="${(pb?'p':'t')===v?'on':''}" data-act="rp2Set" data-f="b" data-v="${v}">${t}</button>`).join('')}<button data-act="capShr">${ic('split')} تقسیم سهم</button></div>`;
  const head=rpRow({cls:'rpcph',av:`<i class="rpav g">${ic('rep')}</i>`,t:'خلاصه وضعیت · '+(pb?'مانده سود':'کل وضعیت'),s:`تومان ${fmt(Math.abs(Math.round(br)))} ${wd(br)}${Math.abs(bx)>=1?' · سکه و ارز ≈ '+fmt(Math.abs(Math.round(bx)))+' تومان '+wd(bx):''}${bt!=null?' · بر حسب طلا '+wFmt(Math.abs(bt))+' گرم '+wd(bt):''}`,v:sv2(bg,wFmt,'گرم طلا',wd(bg)),at:' data-act="rpGo" data-k="sum"'});
  const rows=L.map(c=>{const p=P.get(c.id)||0,f=p/100,b=cuBal(c);return rpRow({av:rpAv(c),t:esc(cuName(c))+` <i class="rpno2">${toFa(String(p))}٪</i>`,s:`سهم تومان ${fmt(Math.abs(Math.round(br*f)))} ${wd(br*f)}${Math.abs(bx)>=1?' · سکه و ارز ≈ '+fmt(Math.abs(Math.round(bx*f)))+' '+wd(bx*f):''}${bt!=null?' · بر حسب طلا '+wFmt(Math.abs(bt*f))+' گرم '+wd(bt*f):''}<br>مانده حساب: ${Math.abs(b.R)>=1?fmt(Math.abs(b.R))+' تومان '+rpSideT(b.R):'تومان تسویه'}${Math.abs(b.G)>=0.0005?' · '+wFmt(Math.abs(b.G))+' گرم '+rpSideT(b.G):''}`,v:sv2(bg*f,wFmt,'گرم',wd(bg*f)),at:` data-act="rpCu" data-id="${c.id}"`})}).join('');
  return rpBar2({cl:'انتخاب خودم'})+top+rpSum([['سهم طلا · کل',wFmt(Math.abs(bg))+' گرم',bg<0?'r':'g',wd(bg)],['سهم مبلغ · کل',fmt(Math.abs(Math.round(br))),br<0?'r':'g','تومان'],['جمع درصدها',toFa(String(Math.round(sp*100)/100))+'٪',Math.abs(sp-100)<0.01?'g':'r',Math.abs(sp-100)<0.01?(saved?'تقسیم دستی':'به نسبت سرمایه'):'باید ۱۰۰٪ باشد']])
   +`<div class="rpls">${head}${rows}</div><div class="rpnote">${ic('info')} سهم هر شریک = درصد او × ${pb?'مانده سود (کل وضعیت − سرمایه + برداشت)':'کل وضعیت'} همان صفحه «خلاصه وضعیت» (با همان قیمت و همان ردیف‌های کنارگذاشته)؛ طلا و تومان جدا، مثل کیمیا. ${saved?'':'درصدها هنوز دستی تعیین نشده و به نسبت مانده سرمایه هر شریک است؛ از «تقسیم سهم» عوض کنید.'}</div>`};
let CAPS=null;
function capShrHTML(){const L=capPL(),P=CAPS||(CAPS=new Map(capPct(L))),s=[...P.values()].reduce((a,v)=>a+(+v||0),0),ok=Math.abs(s-100)<0.01;
  return `<div class="sh-h"><div><b>تقسیم سهم</b><small class="shsub">درصد هر شریک از سود</small></div><button type="button" class="xgo xtop" data-act="capShrOk"${isAdmin()?'':' disabled'}>${ic('check')} ثبت</button><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="srw"><div class="cufg2">${L.map(c=>`<label class="cufr cpsr"><span class="cufi">${ic('user')}</span><span class="tx"><b>${esc(cuName(c))}</b><small>${esc(c.grp||'')}</small></span><span class="cpsi"><input type="text" inputmode="decimal" data-cps="${c.id}" value="${esc(toFa(String(P.get(c.id)??0)))}"><i>٪</i></span></label>`).join('')}</div>
  <div class="rpnote cpss${ok?' ok':''}" id="cpsS">${ic(ok?'check':'info')} جمع ${toFa(String(Math.round(s*100)/100))}٪${ok?'':' · باید ۱۰۰٪ باشد'}</div>${isAdmin()?'':`<div class="rpnote">${ic('padlock')} فقط مدیر می‌تواند درصدها را عوض کند</div>`}
  <button type="button" class="lnk" data-act="capShrEq">تقسیم مساوی</button></div>`}
ACT.capShr=()=>{CAPS=null;sheet(capShrHTML());capShrBind()};
function capShrBind(){const S=$('sheet');if(!S)return;S.querySelectorAll('input[data-cps]').forEach(I=>{I.oninput=()=>{const v=parseFloat(toEn(I.value).replace(/[٫,]/g,'.'))||0;CAPS.set(isNaN(+I.dataset.cps)?I.dataset.cps:+I.dataset.cps,v);
  const s=[...CAPS.values()].reduce((a,x)=>a+(+x||0),0),ok=Math.abs(s-100)<0.01,E=$('cpsS');if(E){E.className='rpnote cpss'+(ok?' ok':'');E.innerHTML=`${ic(ok?'check':'info')} جمع ${toFa(String(Math.round(s*100)/100))}٪${ok?'':' · باید ۱۰۰٪ باشد'}`}}})}
ACT.capShrEq=()=>{const L=capPL();CAPS=new Map(L.map(c=>[c.id,Math.round(10000/L.length)/100]));sheetKeep(capShrHTML());capShrBind()};
ACT.capShrOk=()=>{if(!isAdmin()){toast('فقط مدیر می‌تواند درصدها را عوض کند',true);return}const L=capPL(),s=[...CAPS.values()].reduce((a,x)=>a+(+x||0),0);if(Math.abs(s-100)>=0.01){toast('جمع درصدها باید ۱۰۰٪ باشد',true);return}
  const r=cfgRec(1);r.shr={};L.forEach(c=>{r.shr[c.id]=Math.round((+CAPS.get(c.id)||0)*100)/100});r.updatedAt=new Date().toISOString();saveCu();logA('cust','تقسیم سهم شرکا',L.map(c=>cuName(c)+' '+r.shr[c.id]+'٪').join(' | '));CAPS=null;closeSheet();render();toast('تقسیم سهم ثبت شد')};
/* ---------- گردش موجودی (کیمیا: «نقدی» یا هر جنس) ---------- */
const movCnt=k=>k!=='cash'&&!!(XA[k]||gCat(k)==='سایر'&&k!=='سکه');
// v132.6 خواسته صاحب اپ، انتقال داخلی در گردش هر دو کالا دیده می‌شود
function movRows(k){const R=[];
  if(k==='cash'){const s=cashSrc();if(!s)return null;if(s.bal!=null)R.push({date:s.balAt?rpIso(new Date(s.balAt)):'',at:String(s.balAt||''),d:+s.bal||0,lb:'موجودی اولیه صندوق',base:1});
    for(const c of custs){if(!c||c.del||c.sys)continue;for(const t of c.txs||[]){if(!t||t.del||t.type!=='inv'||(s.balAt&&String(t.at||'')<s.balAt))continue;(t.pays||[]).forEach(p=>{if(!p)return;const ca=s.cash&&p.m==='cash'&&p.srcId==null;if(!(ca||p.srcId!=null&&p.bdl==null&&String(p.srcId)===String(s.id)))return;const a=+p.amount||0;
      R.push({date:t.date||'',at:String(t.at0||t.at||''),d:a,cu:cuName(c),cuId:c.id,tx:t.id,no:t.no,cn:cnOf(c,t),lb:p.m==='pos'?'کارتخوان':ca?(a<0?'پرداخت نقدی':'دریافت نقدی'):(a<0?'حواله به':'حواله از')})})}}
    try{pyMoves(s).forEach(m=>R.push({date:m.date||'',at:String(m.at||''),d:+m.a||0,cu:rp2Nm(m.cu),cuId:m.cu,tx:m.tx,lb:m.t}))}catch(e){}
    acLed(s).forEach(x=>{const sg=(LT[x.type]||{}).sg||0;if(!sg)return;R.push({date:x.date||String(x.at||'').slice(0,10),at:String(x.at||''),d:sg*(+x.amount||0),no:x.no,lb:(LT[x.type]||{}).t+(x.note?' · '+clean(x.note):'')})})}
  else{
    // v137.0 خواسته صاحب اپ، هر اصلاح یک بار در گردش با اختلاف نسبت به ماندهٔ همان لحظه
    const U=movCnt(k);
    gdStockAll('',(key,w,n,at,dt,cx)=>{
      if(key!==k||!w&&!n)return;
      const {o,c,t,move}=cx,v=U?n:w;
      R.push({date:dt||stockDay(at),at,d:v,n,cu:move&&!t.no?move.by:cuName(c),cuId:c.sys?null:c.id,tx:c.sys?null:t.id,no:t.no,cn:c.sys?null:cnOf(c,t),
        lb:move?stockCaption(move,(v||n)>0):!dt&&o?.sht?(v>0?'ثبت عیار · ورود':'ثبت عیار · خروج'):o?.a?xrLab(o):'فروش · '+(o?.ab?'آبشده':o?.k||'کالا'),ds:o?dsOf(o):'',ph:xrPh(o),i:cx.i})
    });
    for(const z of stockTrail(gdC(),k)){
      R.push({at:z.at||'',date:stockDay(z.at),base:1,fix:z,cu:z.by||'',lb:'اصلاح موجودی · موجودی دستی '+(U?qFmt(z.n):skGram(z.w))})
    }
    R.sort((a,b)=>a.at.localeCompare(b.at)||(+!!a.base)-(+!!b.base));
    let balance=0,count=0;
    for(const r of R){
      if(r.base){
        r.d=abR3((+(U?r.fix.n:r.fix.w)||0)-balance);
        r.n=abR3((+r.fix.n||0)-count)
      }
      r.run=balance=abR3(balance+r.d);
      r.count=count=abR3(count+r.n)
    }
  }

  return R.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.at<b.at?-1:a.at>b.at?1:0)}
RPF.mov=function(){const C=RPC.mov,k=C.k||'cash',R=movRows(k),U=movCnt(k),u=k==='cash'?'تومان':U?((XA[k]||{}).u||'عدد'):'گرم',f3=v=>k==='cash'?fmt(Math.round(v)):U?qFmt(v):wFmt(Math.round(v*1000)/1000),nm=k==='cash'?'نقدی (صندوق)':(stkAll().find(o=>o.k===k)||{t:k}).t;
  const segs=`<div class="seg rpseg2 rpkx"><button class="${k==='cash'?'on':''}" data-act="rp2Set" data-f="k" data-v="cash">نقدی</button>${k!=='cash'?`<button class="on" data-act="rpCus">${esc(nm)}</button>`:''}<button data-act="rpCus">${ic('filter')} انتخاب جنس</button></div>`;
  if(!R)return rpBar2({per:1,cl:'انتخاب خودم'})+segs+rpNone(['صندوق نقدی هنوز ساخته نشده؛ یک بار صفحه بانک‌ها را باز کنید']);
  const [f,t]=rpRange(),op=R.filter(r=>f&&r.date<f).reduce((s,r)=>s+r.d,0),I=R.filter(r=>(!f||r.date>=f)&&r.date<=t);let run=op;I.forEach(r=>{run+=r.d;r.run=run});
  const inn=I.filter(r=>r.d>0).reduce((s,r)=>s+r.d,0),out=-I.filter(r=>r.d<0).reduce((s,r)=>s+r.d,0),L=C.asc?I:I.slice().reverse(),sg=v=>v<0?'<bdi dir="ltr">−'+f3(Math.abs(v))+'</bdi>':f3(v);
  let h='',last='';L.forEach(r=>{if(r.date!==last){last=r.date;h+=`<div class="fday">${r.date?esc(dates(r.date).fa):'بدون تاریخ'}</div>`}
    h+=rpRow({av:r.cuId!=null?rpAv({name:r.cu}):`<i class="rpav g">${ic(r.base?'check':'swap')}</i>`,t:esc(r.cu||r.lb),s:[r.cu?esc(r.lb):'',r.ds?esc(r.ds):'',!U&&r.n?gdSg2(r.n,qFmt)+' عدد · مانده '+gdSgn(r.count,qFmt)+' عدد':'',r.no?'کد سند '+toFa(String(r.no)):'',r.cn?'سند '+toFa(String(r.cn)):''].filter(Boolean).join(' · '),v:`<em class="${r.d<0?'r':'g'}"><b><bdi dir="ltr">${r.d<0?'−':'+'}${f3(Math.abs(r.d))}</bdi></b><small>مانده ${sg(r.run)}</small></em>`,at:r.tx!=null&&r.cuId!=null?` data-act="rpTx" data-cu="${r.cuId}" data-tx="${r.tx}"`:''})});
  return rpBar2({per:1,cl:'انتخاب خودم'})+segs+(k==='cash'?'':skHistoryWarning(f||t,[k]))+rpSum([['مانده ابتدای بازه',sg(op),op<0?'r':'a',u],['ورود · '+rpN(I.filter(r=>r.d>0).length),f3(inn),'g',u],['خروج · '+rpN(I.filter(r=>r.d<0).length),f3(out),'r',u],['مانده پایان بازه',sg(run),run<0?'r':'a',u]])
   +(I.length?`<div class="rpls">${h}</div>`:rpNone(['در این بازه ورود و خروجی برای «'+esc(nm)+'» نیست','بازه را بزرگ‌تر کنید یا جنس دیگری انتخاب کنید']))};
/* ---------- سود خرید و فروش (کیمیا: هر روز — گران‌ترین فروش، ارزان‌ترین خرید، جمع و فی خرید و فروش، سود و زیان به قیمت روز) ----------
   سود و زیان = (جمع فروش − جمع خرید) + (مقدار خرید − مقدار فروش) × قیمت روز  — یعنی هر خرید و فروش به قیمت امروز سنجیده می‌شود.
   طلا به گرم ۷۵۰ (قیمت هر گرم ۱۸)؛ کالای فروخته‌شده فقط با ارزش طلایش (اجرت و سود در «سود فروش»). */
function pnlData(){const C=RPC.pnl,M=new Map(),add=(k,d,s,q,a)=>{if(!(q>0)||!(a>0))return;let o=M.get(k);if(!o)M.set(k,o=new Map());let z=o.get(d);if(!z)o.set(d,z={qb:0,ab:0,qs:0,as:0,mx:0,mn:0,n:0});const p=a/q;
    if(s){z.qs+=q;z.as+=a;if(p>z.mx)z.mx=p}else{z.qb+=q;z.ab+=a;if(!z.mn||p<z.mn)z.mn=p}z.n++};
  for(const {t} of rpDocs(0)){if(t.type!=='inv'||!rpPrim(t)||!t.date)continue;const rate=+t.rate||(+t.mz?(+t.mz)/MZK:0);
    if(C.it)(t.items||[]).forEach(it=>{if(!it)return;const q=(+it.w||0)*(+it.ay||750)/750,g=itCalc(it,rate,t.tax).gold;add('g',t.date,1,q,g)});
    (t.xr||[]).forEach(x=>{if(!x||rpPv(x)||!(x.t==='sell'||x.t==='buy'))return;const g=x.a==='gold',q=g?xrWt(x)*(+x.ay||750)/750:parseFloat(x.q)||0;add(g?'g':x.a,t.date,x.t==='sell',q,+x.amount||0)})}
  return M}
function pnlPrice(k){const C=RPC.pnl;if(k==='g')return [+C.P||+rtRef0()||0,+C.P?'قیمت دستی':typeof glOk==='function'&&glOk()?(GL.src==='tgn'?'تابان گوهر':'بازار زنده'):'نرخ آخرین سند'];
  const m=(C.xp||{})[k];if(+m)return [+m,'قیمت دستی'];const g=GL&&GL.x&&+GL.x[SMXG[k]];if(g)return [g,'بازار'];const l=+(smLastXp('')||{})[k];return l?[Math.round(l),'آخرین سند']:[0,'']}
RPF.pnl=function(){const C=RPC.pnl,M=pnlData(),k=C.k||'g',D=M.get(k)||new Map(),[P,ps]=pnlPrice(k),q3=v=>rp2Q(k,v),pu=k==='g'?'هر گرم ۱۸':'هر '+rp2U(k);
  const K=['g',...[...M.keys()].filter(x=>x!=='g')];if(k!=='g'&&!K.includes(k))K.push(k);
  const segs=`<div class="seg rpseg2 rpkx">${K.map(x=>`<button class="${x===k?'on':''}" data-act="rp2Set" data-f="k" data-v="${esc(x)}">${esc(rp2Kl(x))}</button>`).join('')}</div>`;
  const L=[...D.entries()].sort((a,b)=>b[0].localeCompare(a[0])).map(([d,z])=>({d,...z,pl:Math.round(z.as-z.ab+P*(z.qb-z.qs))}));
  const T=L.reduce((s,z)=>{s.qb+=z.qb;s.ab+=z.ab;s.qs+=z.qs;s.as+=z.as;s.pl+=z.pl;return s},{qb:0,ab:0,qs:0,as:0,pl:0});
  const pv=v=>`<em class="${v<0?'r':'g'}"><b>${fmt(Math.abs(v))}</b><small>${v<0?'زیان':'سود'}</small></em>`;
  const pc=`<div class="rpcard rppnp">${ic('rep')}<span><small>قیمت روز · ${esc(pu)}</small><b>${P?fmt(P):'—'}</b><em>${esc(ps||'قیمتی پیدا نشد؛ دستی بزنید')}${k==='g'&&P?' · مظنه '+fmt(Math.round(P*MZK)):''}</em></span><button type="button" class="lnk" data-act="pnlPr">تغییر</button></div>`;
  const rows=L.map(z=>rpRow({av:`<i class="rpav g">${ic('cal')}</i>`,t:esc(dates(z.d).fa),s:[z.qb?`خرید ${q3(z.qb)} · فی ${fmt(Math.round(z.ab/z.qb))}`:'',z.qs?`فروش ${q3(z.qs)} · فی ${fmt(Math.round(z.as/z.qs))}`:''].filter(Boolean).join(' — ')+'<br>'+[z.mx?'گران‌ترین فروش '+fmt(Math.round(z.mx)):'',z.mn?'ارزان‌ترین خرید '+fmt(Math.round(z.mn)):''].filter(Boolean).join(' · '),v:P?pv(z.pl):'<em class="z"><small>قیمت روز لازم است</small></em>'})).join('');
  return rpBar2({per:1,cl:'انتخاب خودم'})+segs+(L.length?rpSum([['سود و زیان',P?fmt(Math.abs(T.pl)):'—',T.pl<0?'r':'g',P?(T.pl<0?'زیان':'سود')+' · تومان':'قیمت روز لازم است'],['جمع خرید',q3(T.qb)+' '+rp2U(k),'b',(k==='g'?'عیار ۷۵۰ · ':'')+(T.qb?'فی '+fmt(Math.round(T.ab/T.qb)):'')],['جمع فروش',q3(T.qs)+' '+rp2U(k),'r',(k==='g'?'عیار ۷۵۰ · ':'')+(T.qs?'فی '+fmt(Math.round(T.as/T.qs)):'')]])+pc+`<div class="rpls">${rows}</div>`
   +`<div class="rpnote">${ic('info')} سود و زیان = (فروش − خرید) + (مقدار خرید − مقدار فروش) × قیمت روز؛ یعنی هر خرید و فروش به قیمت امروز سنجیده می‌شود (مثل کیمیا). ${k==='g'?(C.it?'کالاهای فروخته‌شده با ارزش طلایشان آمده‌اند؛ اجرت و سودشان در «سود فروش» است.':'کالاهای فروخته‌شده حساب نشده‌اند.'):''} «مانده قبلی» و دریافت/تحویل بی‌پول حساب نمی‌شود.</div>`
   :pc+rpNone(['در این بازه خرید و فروش «'+esc(rp2Kl(k))+'» نیست','بازه یا جنس را عوض کنید']))};
let PNLP=null;
ACT.pnlPr=()=>{const C=RPC.pnl,k=C.k||'g',[P]=pnlPrice(k);sheet(`<div class="sh-h"><div><b>قیمت روز</b><small class="shsub">${esc(rp2Kl(k))} · ${k==='g'?'هر گرم ۱۸':'هر '+esc(rp2U(k))}</small></div><button type="button" class="xgo xtop" data-act="pnlPrOk">${ic('check')} ثبت</button><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="srw"><div class="ss9pr"><span class="t"><b>قیمت روز</b><small>${k==='g'?'هر گرم ۱۸ عیار · تومان':'تومان'}</small></span><input id="pnlP" type="text" inputmode="numeric" value="${P?fmt(P):''}" placeholder="قیمت"></div><button type="button" class="lnk" data-act="pnlPr0">برگشت به قیمت خودکار</button></div>`);const I=$('pnlP');if(I)I.oninput=()=>{const v=num(I.value);I.value=v?fmt(v):''}};
ACT.pnlPrOk=()=>{const C=RPC.pnl,k=C.k||'g',v=num(($('pnlP')||{}).value||'');if(k==='g')C.P=v||0;else{C.xp=C.xp||{};C.xp[k]=v||0}closeSheet();render()};
ACT.pnlPr0=()=>{const C=RPC.pnl,k=C.k||'g';if(k==='g')C.P=0;else if(C.xp)delete C.xp[k];closeSheet();render()};
/* ---------- پنجره‌های «به انتخاب خودم» این گزارش‌ها ---------- */
function rp2Cus(k,sec,C){
  if(k==='chq'){const A=chqRows(),nT=v=>A.filter(z=>z.ty.includes(v)).length,nS=v=>A.filter(z=>z.st===v).length;
    return `<div class="rpnote">${ic('info')} هیچ تیک = همه؛ «برگشتی» هنوز در برنامه ثبت نمی‌شود</div>`+sec('نوع'+(C.ty.length?' · '+toFa(C.ty.length)+' انتخاب':' · همه'),chqTyL().map(([v,l,s])=>rpCk(C.ty.includes(v),'rpMul',`data-f="ty" data-v="${esc(v)}"`,esc(l),s||'',nT(v),ic(v==='own'?'padlock':v==='bank'?'bank':'cheq'))).join(''))
     +sec('وضعیت'+(C.st.length?' · '+toFa(C.st.length)+' انتخاب':' · همه'),CHQST.map(([v,l,s])=>rpCk(C.st.includes(v),'rpMul',`data-f="st" data-v="${v}"`,l,s,nS(v),ic('cheq'))).join(''))}
  if(k==='fwd'){const A=fwdRows(),G=groupsList(),kl=rp2Kinds();
    return sec('ارز مبدأ'+(C.fr.length?' · '+toFa(C.fr.length)+' انتخاب':' · همه'),kl.map(([v,l])=>rpCk(C.fr.includes(v),'rpMul',`data-f="fr" data-v="${esc(v)}"`,esc(l),'',A.filter(z=>z.fr===v).length,ic(v==='r'?'debt':'coin'))).join(''))
     +sec('ارز مقصد'+(C.to.length?' · '+toFa(C.to.length)+' انتخاب':' · همه'),kl.map(([v,l])=>rpCk(C.to.includes(v),'rpMul',`data-f="to" data-v="${esc(v)}"`,esc(l),'',A.filter(z=>z.to===v).length,ic(v==='r'?'debt':'coin'))).join(''))
     +rpTabH(C.tab,[['g','گروه',C.grp.length],['p','شخص',C.ids.length]])
     +(C.tab==='p'?rpPickH(C,'حساب‌ها',c=>c.grp!=='بانک'):sec('گروه حساب‌ها'+(C.grp.length?' · '+toFa(C.grp.length)+' انتخاب':' · همه'),G.map(g=>rpCk(C.grp.includes(g),'rpMul',`data-f="grp" data-v="${esc(g)}"`,esc(g),'',null,ic('users'))).join('')))}
  if(k==='mov'){const GN={g:'طلای خام',m:'طلای ساخته',o:'غیر طلا',c:'سکه',f:'ارز'},A=stkAll();let h=sec('نمایش',rpSw(C.asc,'asc','به ترتیب تاریخ','قدیم بالا؛ خاموش = جدید بالا'))+sec('نقدی',rpCk(C.k==='cash','rp2Set',`data-f="k" data-v="cash"`,'نقدی (صندوق مغازه)','دریافت و پرداخت نقدی',null,ic('debt')));
    for(const g of ['g','m','o','c','f']){const L=A.filter(o=>o.g===g);if(L.length)h+=sec(GN[g],L.map(o=>rpCk(C.k===o.k,'rp2Set',`data-f="k" data-v="${esc(o.k)}"`,esc(o.t),'موجودی '+(o.isX?qFmt(o.n):wFmt(o.w)),null,ic(g==='c'||g==='f'?'coin':'ring'))).join(''))}return h}
  if(k==='pnl'){const M=pnlData(),K=['g',...Object.keys(XA)];
    return sec('نمایش',rpSw(C.it,'it','کالاهای فروخته‌شده هم','فروش کالا با ارزش طلایش جزو فروش طلا'))+sec('تراز کدام جنس',K.map(x=>rpCk(C.k===x,'rp2Set',`data-f="k" data-v="${esc(x)}"`,esc(rp2Kl(x)),M.has(x)?toFa(M.get(x).size)+' روز با خرید و فروش':'در این بازه نیست',null,ic(x==='g'?'ring':'coin'))).join(''))}
  if(k==='cap')return sec('پایه سهم',[['p','مانده سود','کل وضعیت − سرمایه + برداشت'],['t','کل وضعیت','همه دارایی و بدهی']].map(([v,l,s])=>rpCk(C.b===v,'rp2Set',`data-f="b" data-v="${v}"`,l,s,null,ic('split'))).join(''));
  return ''}
