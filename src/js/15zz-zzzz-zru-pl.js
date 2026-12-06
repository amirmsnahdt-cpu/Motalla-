/* ---- v122.2 تراز خرید و فروش، سود و زیان، تأثیر نوسان طلا (مثل کیمیا) ----
   صاحب اپ (عکس‌های «تراز خرید و فروش»، «سود و زیان» و «تأثیر نوسان طلا › به انتخاب خودم» کیمیا): «این‌ها را هم درست کن».
   tr: جدول کیمیا — هر جنس یک ردیف با خرید، فروش و تراز (خرید − فروش)؛ «طلا (و سکه غیره)» = طلای ۷۵۰ (کالا، متفرقه، آبشده، پارسیان)،
     «طلا و سکه‌ها» = همان + طلای سکه‌های بانکی (CNF: وزن طلای ۹۰۰ هر سکه → ۷۵۰)، «همه سکه‌های بانکی» = بر مبنای یک سکه تمام (نیم ½، ربع ¼، گرمی ۱٫۰۱÷۸٫۱۳۳)،
     بعد هر ارز و سکه. فقط خرید و فروش (پولی هم)، دریافت و تحویل بی‌قیمت نه.
   pl «سود و زیان» به قیمت روز P (همان قیمت گزارش «سود خرید و فروش»: دستی، بازار، آخرین سند):
     کارکرد اجناس = اجرت و سود کالای فروخته‌شده (تومان) و هزینه فی خرید همان کالا (درصد = طلا، تومانی = تومان، از rpFeeIn)؛
     خرید و فروش طلا = خرید: وزن ۷۵۰ × P − مبلغ؛ فروش: مبلغ − وزن ۷۵۰ × P (بخش طلای کالاهای فروخته‌شده هم در فروش)؛
     سکه و ارز = (فروش − خرید) + (تعداد خرید − فروش) × قیمت روز همان جنس؛
     آبشده و متفرقه = کسر عیار متفرقه/تعویض (عیار ۷۰۰ تا ۷۴۹ = کسر مغازه، طلای متفرقه ۷۵۰ فرض شده): ورودی سود طلا، خروجی زیان طلا؛
     حساب‌های داخلی و هزینه = اثر سندهایشان (txD)؛ کسر و اضافه = −مبلغ هر ردیف (تخفیف به مشتری = زیان).
     سود دوره طلا + سود دوره تومان؛ کل به طلا = طلا + تومان ÷ P. */
const CNF={'امامی':[8.133,1],'بهار':[8.133,1],'نیم':[4.0665,.5],'ربع':[2.03325,.25],'گرمی':[1.01,1.01/8.133]};
const plRate=t=>+t.rate||(+t.mz?(+t.mz)/MZK:0);
/* ---------- تراز خرید و فروش ---------- */
function trData(){const G={b:0,s:0,ba:0,sa:0},K={};
  for(const {t} of rpDocs(0)){if(t.type!=='inv')continue;
    (t.items||[]).forEach(it=>{if(!it)return;G.s+=(+it.w||0)*(+it.ay||750)/750;G.sa+=+it.tot||0});
    (t.xr||[]).forEach(x=>{if(!x||rpPv(x)||(x.t!=='sell'&&x.t!=='buy'))return;const a=+x.amount||0;
      if(x.a==='gold'){const q=xrWt(x)*(+x.ay||750)/750;if(x.t==='sell'){G.s+=q;G.sa+=a}else{G.b+=q;G.ba+=a}return}
      const o=K[x.a]||(K[x.a]={b:0,s:0,ba:0,sa:0}),q=parseFloat(x.q)||0;if(x.t==='sell'){o.s+=q;o.sa+=a}else{o.b+=q;o.ba+=a}})}
  return {G,K}}
RPF.tr=function(){xaSync();const {G,K}=trData(),z={b:0,s:0,ba:0,sa:0},X=k=>K[k]||z,coins=Object.keys(XA).filter(k=>XA[k].k!=='f'),cur=Object.keys(XA).filter(k=>XA[k].k==='f');
  const cg=f=>coins.reduce((s,k)=>s+(CNF[k]?f(X(k))*CNF[k][0]*900/750:0),0),cf=f=>coins.reduce((s,k)=>s+(CNF[k]?f(X(k))*CNF[k][1]:0),0);
  const S=G.sa+Object.values(K).reduce((s,o)=>s+o.sa,0),B=G.ba+Object.values(K).reduce((s,o)=>s+o.ba,0);
  const cell=(v,l,f,c)=>`<em class="${c}"><b>${Math.abs(v)<1e-9?'—':f(v)}</b><small>${l}</small></em>`,bal=(b,s,f)=>{const v=b-s;return `<em class="${v>0?'b':v<0?'r':'z'}"><b>${Math.abs(v)<1e-9?'—':f(Math.abs(v))}</b><small>${v>0?'تراز · خرید بیشتر':v<0?'تراز · فروش بیشتر':'تراز'}</small></em>`};
  const row=(t,sub,b,s,f,u)=>rpRow({cls:'rp3r',t:esc(t)+(u?` <small class="rp3u">${esc(u)}</small>`:''),s:sub||'',v:cell(b,'خرید',f,'b')+cell(s,'فروش',f,'r')+bal(b,s,f)});
  const mt=(o)=>o.ba||o.sa?`خرید ${fmt(Math.round(o.ba))} · فروش ${fmt(Math.round(o.sa))} تومان`:'';
  let h=row('طلا (و سکه غیره)',mt(G),G.b,G.s,wFmt,'گرم ۷۵۰')
    +row('طلا و سکه‌ها (سکه‌ها به طلا)','طلای سکه‌های بانکی هم به گرم ۷۵۰',G.b+cg(o=>o.b),G.s+cg(o=>o.s),wFmt,'گرم ۷۵۰')
    +row('همه سکه‌های بانکی','بر مبنای یک سکه تمام (نیم ½، ربع ¼)',cf(o=>o.b),cf(o=>o.s),v=>qFmt(Math.round(v*1000)/1000),'سکه تمام');
  [...cur,...coins].forEach(k=>{const o=X(k);h+=row((XA[k]||{}).t||k,mt(o),o.b,o.s,qFmt,(XA[k]||{}).u||'عدد')});
  return rpBar2({per:1,nf:1})+rpSum([['جمع فروش',fmt(Math.round(S)),'r','تومان'],['جمع خرید',fmt(Math.round(B)),'b','تومان'],['خالص',fmt(Math.round(Math.abs(S-B))),S>=B?'r':'b',S>=B?'فروش بیشتر':'خرید بیشتر']])
   +`<div class="rpls rp3l">${h}</div><div class="rpnote">${ic('info')} فقط خرید و فروش (پولی هم)؛ دریافت و تحویل بی‌قیمت در «کارکرد اجناس» است. تراز = خرید − فروش</div>`};
/* ---------- سود و زیان ---------- */
function plData(){const [P]=pnlPrice('g'),[,t1]=rpRange(),FI=rpFeeIn(t1&&t1<'9999'?t1:''),R={gd:new Map(),tb:{q:0,a:0,n:0},ts:{q:0,a:0,n:0},X:new Map(),mx:new Map(),ia:new Map(),ex:new Map(),adj:new Map(),P};
  const gd=k=>{let o=R.gd.get(k);if(!o)R.gd.set(k,o={k,q:0,w:0,aj:0,pr:0,gv:0,n:0});return o},xo=k=>{let o=R.X.get(k);if(!o)R.X.set(k,o={k,qb:0,ab:0,qs:0,as:0});return o};
  const adj=(tg,c,t,v)=>{let o=R.adj.get(tg);if(!o)R.adj.set(tg,o={tg,v:0,n:0});o.v+=v;o.n++};
  for(const {c,t} of rpDocs(1)){if(c.grp==='سرمایه')continue;
    if(c.grp==='هزینه'||c.grp==='حساب داخلی'){const M=c.grp==='هزینه'?R.ex:R.ia;let o=M.get(c.id);if(!o)M.set(c.id,o={c,v:0,n:0});o.v+=txD(t).r||0;o.n++;continue}
    if(!rpPrim(t)||t.type!=='inv')continue;const bk=c.grp==='بانک',rate=plRate(t);
    (t.pays||[]).forEach(p=>{if(!p)return;if(p.m==='adj')adj(clean(p.why||'')||'بدون برچسب',c,t,-pAmt(p));else if(p.m==='off')adj('تخفیف',c,t,-pAmt(p));else if(p.m==='bkx'&&(p.k==='adj'||p.k==='add'||p.k==='sub'))adj(clean(p.why||'')||'بدون برچسب',c,t,-pAmt(p))});
    if(+t.disc>0&&!(t.pays||[]).some(p=>p&&(p.m==='off'||(p.m==='adj'&&p.why==='تخفیف'))))adj('تخفیف',c,t,-(+t.disc));
    if(bk)continue;
    (t.items||[]).forEach(it=>{if(!it)return;let C=null;try{C=itCalc(it,rate,t.tax)}catch(_){}if(!C)return;const k=it.ab?'آبشده':(it.k||'کالا'),q=(+it.w||0)*(+it.ay||750)/750,o=gd(k);
      o.q+=q;o.w+=+it.w||0;o.aj+=C.aj||0;o.pr+=C.pr||0;o.gv+=C.gold||0;o.n++;R.ts.q+=q;R.ts.a+=C.gold||0;R.ts.n++});
    (t.xr||[]).forEach(x=>{if(!x||rpPv(x))return;const a=+x.amount||0;
      if(x.a==='gold'){const w=xrWt(x),ay=+x.ay||750,q=w*ay/750;
        if(x.t==='sell'){R.ts.q+=q;R.ts.a+=a;R.ts.n++}else if(x.t==='buy'){R.tb.q+=q;R.tb.a+=a;R.tb.n++}
        /* کسر عیار متفرقه/تعویض (نه پارسیان، نه آبشده، نه پولی) */
        if(!x.pul&&!x.pz&&(!x.cat||x.cat==='متفرقه'||x.cat==='تعویض')&&ay>=700&&ay<750){const s=x.t==='buy'||x.t==='in'?1:-1,k=x.cat==='تعویض'?'تعویض':'متفرقه';let o=R.mx.get(k);if(!o)R.mx.set(k,o={k,wi:0,wo:0,g:0,ai:0,ao:0});if(s>0){o.wi+=w;o.ai+=w*ay}else{o.wo+=w;o.ao+=w*ay}o.g+=s*w*(750-ay)/750}
        return}
      if(x.t!=='sell'&&x.t!=='buy')return;const o=xo(x.a),q=parseFloat(x.q)||0;if(x.t==='sell'){o.qs+=q;o.as+=a}else{o.qb+=q;o.ab+=a}})}
  /* هزینه فی خرید کالای فروخته‌شده */
  R.gd.forEach(o=>{const f=FI.get(o.k);o.fg=0;o.ft=0;if(f&&f.f){if(f.a<=100)o.fg=-o.q*f.a/100;else o.ft=-o.w*f.a;o.fb=f.a}});
  return R}
const plV=(v,u,f)=>Math.abs(v)<1e-9?`<em class="z"><b>—</b><small>${u||''}</small></em>`:`<em class="${v>=0?'g':'r'}"><b>${(f||(x=>fmt(Math.round(x))))(Math.abs(v))}</b><small>${Math.abs(v)<1e-9?'':v>0?'سود':'زیان'}${u?' · '+u:''}</small></em>`;
const plPct=v=>toFa(String(Math.round(v*100)/100))+'٪';
RPF.pl=function(){xaSync();const R=plData(),P=R.P;let G=0,M=0,h='';const sec=(t,s)=>`<div class="rpgh2"><b>${t}</b> <small>${s||''}</small></div>`;
  /* کارکرد اجناس */
  const A=[...R.gd.values()].sort((a,b)=>(b.aj+b.pr)-(a.aj+a.pr));if(A.length){let s1=0,g1=0;A.forEach(o=>{s1+=o.aj+o.pr+o.ft;g1+=o.fg});M+=s1;G+=g1;
    h+=sec('کارکرد اجناس','اجرت و سود کالای فروخته‌شده')+A.map(o=>rpRow({cls:'tall',av:`<i class="rpav g">${ic('ring')}</i>`,t:esc(o.k),s:`${wFmt(o.q)} گرم ۷۵۰ · فی فروش ${o.gv?plPct((o.aj+o.pr)/o.gv*100):'—'}${o.fb!=null?' · فی خرید '+(o.fb<=100?plPct(o.fb):fmt(Math.round(o.fb))+' هر گرم'):''}`,v:plV(o.aj+o.pr+o.ft,'تومان')+(o.fg?plV(o.fg,'گرم',wFmt):'')})).join('')}
  /* خرید و فروش طلا */
  const tb=R.tb,ts=R.ts,pb=tb.q?tb.q*P-tb.a:0,ps=ts.q?ts.a-ts.q*P:0,avg=o=>o.q?o.a/o.q:0;if(tb.n||ts.n){M+=(P?pb+ps:0);
    h+=sec('خرید و فروش طلا (و سکه غیره)','به قیمت روز هر گرم '+fmt(Math.round(P)))
     +(tb.n?rpRow({cls:'tall',av:`<i class="rpav b">${ic('arD')}</i>`,t:'خرید، تعویض',s:`${wFmt(tb.q)} گرم ۷۵۰ · میانگین هر گرم ${fmt(Math.round(avg(tb)))} (مظنه ${fmt(Math.round(avg(tb)*MZK))})`,v:P?plV(pb,'تومان'):'<em class="z"><small>قیمت روز نیست</small></em>'}):'')
     +(ts.n?rpRow({cls:'tall',av:`<i class="rpav r">${ic('arU')}</i>`,t:'فروش',s:`${wFmt(ts.q)} گرم ۷۵۰ · میانگین هر گرم ${fmt(Math.round(avg(ts)))} (مظنه ${fmt(Math.round(avg(ts)*MZK))})`,v:P?plV(ps,'تومان'):'<em class="z"><small>قیمت روز نیست</small></em>'}):'')}
  /* سکه و ارز */
  const XL=[...R.X.values()].filter(o=>o.qb||o.qs);if(XL.length){h+=sec('کارکرد ارز و سکه بانکی','به قیمت روز هر جنس');XL.forEach(o=>{const [px]=pnlPrice(o.k),v=(o.as-o.ab)+(o.qb-o.qs)*px;if(px)M+=v;
    h+=rpRow({cls:'tall',av:`<i class="rpav g">${ic('coin')}</i>`,t:esc((XA[o.k]||{}).t||o.k),s:`خرید ${qFmt(o.qb)} · فروش ${qFmt(o.qs)}${o.qb?' · میانگین خرید '+fmt(Math.round(o.ab/o.qb)):''}${o.qs?' · میانگین فروش '+fmt(Math.round(o.as/o.qs)):''}${px?' · قیمت روز '+fmt(Math.round(px)):''}`,v:px?plV(v,'تومان'):`<em class="z" data-act="plPr" data-k="${esc(o.k)}"><small>قیمت روز را بزنید</small></em>`})})}
  /* آبشده و متفرقه: کسر عیار */
  const MX=[...R.mx.values()];if(MX.length){h+=sec('کارکرد آبشده و متفرقه','کسر عیار متفرقه (طلای متفرقه ۷۵۰ فرض شده)');MX.forEach(o=>{G+=o.g;
    h+=rpRow({cls:'tall',av:`<i class="rpav a">${ic('coin')}</i>`,t:esc(o.k),s:`${o.wi?'ورودی '+wFmt(o.wi)+' گرم، عیار میانگین '+toFa(Math.round(o.ai/o.wi)):''}${o.wi&&o.wo?' · ':''}${o.wo?'خروجی '+wFmt(o.wo)+' گرم، عیار میانگین '+toFa(Math.round(o.ao/o.wo)):''}`,v:plV(o.g,'گرم',wFmt)})})}
  /* حساب‌های داخلی، هزینه، کسر و اضافه */
  const IA=[...R.ia.values()];if(IA.length){h+=sec('حساب‌های داخلی','');IA.forEach(o=>{M+=o.v;h+=rpRow({av:rpAv(o.c),t:esc(cuName(o.c)),s:rpN(o.n)+' سند',v:plV(o.v,'تومان'),at:` data-act="rpCu" data-id="${o.c.id}"`})})}
  const EX=[...R.ex.values()];if(EX.length){h+=sec('هزینه‌ها','سندهای حساب‌های هزینه');EX.forEach(o=>{M+=o.v;h+=rpRow({av:rpAv(o.c),t:esc(cuName(o.c)),s:rpN(o.n)+' سند',v:plV(o.v,'تومان'),at:` data-act="rpCu" data-id="${o.c.id}"`})})}
  const AJ=[...R.adj.values()];if(AJ.length){h+=sec('کسر و اضافه','تخفیف و اصلاح‌ها به تفکیک برچسب');AJ.sort((a,b)=>a.v-b.v).forEach(o=>{M+=o.v;h+=rpRow({av:`<i class="rpav r">${ic('tag')}</i>`,t:esc(o.tg),s:rpN(o.n)+' ردیف',v:plV(o.v,'تومان')})})}
  const T=P?G+M/P:G,gx=v=>wFmt(Math.abs(v));
  const pr=`<div class="rpgh2"><b>قیمت روز</b> <small>زدن = تعیین قیمت دستی</small></div>`+rpRow({av:`<i class="rpav g">${ic('ring')}</i>`,t:'طلا · هر گرم ۱۸',s:`مظنه ${fmt(Math.round(P*MZK))} · ${esc(pnlPrice('g')[1])}`,v:`<em class="z"><b>${P?fmt(Math.round(P)):'—'}</b><small>تومان</small></em>`,at:' data-act="plPr" data-k="g"'})
    +XL.map(o=>{const [px,ps]=pnlPrice(o.k);return rpRow({av:`<i class="rpav g">${ic('coin')}</i>`,t:esc((XA[o.k]||{}).t||o.k),s:esc(ps||'قیمت ندارد'),v:`<em class="z"><b>${px?fmt(Math.round(px)):'—'}</b><small>تومان</small></em>`,at:` data-act="plPr" data-k="${esc(o.k)}"`})}).join('');
  return rpBar2({per:1,nf:1})+rpSum([['سود دوره · طلا',gx(G)+' گرم',G>=0?'g':'r',Math.abs(G)<0.0005?'':G>0?'سود':'زیان'],['سود دوره · تومان',fmt(Math.round(Math.abs(M))),M>=0?'g':'r',M>=0?'سود':'زیان'],['کل بر حسب طلا',P?gx(T)+' گرم':'—',T>=0?'g':'r',P?(T>=0?'سود':'زیان')+' · هر گرم '+fmt(Math.round(P)):'قیمت روز نیست']])
   +(h?`<div class="rpls">${h}</div>`:rpEmpty('در این بازه خرید، فروش یا هزینه‌ای نیست'))+`<div class="rpls">${pr}</div>`
   +`<div class="rpnote">${ic('info')} خرید و فروش طلا، سکه و ارز به قیمت روز سنجیده می‌شود (سودِ خرید = ارزش امروز − مبلغ پرداختی)؛ اجرت و سود کالا تومانی، فی خرید درصدی طلایی است؛ سرمایه در سود و زیان نیست</div>`};
ACT.plPr=d=>{RPC.pnl.k=d.k||'g';ACT.pnlPr()};
/* ---------- تأثیر نوسان طلا ---------- */
function gfxAll(){let gOwe=0,gDue=0;for(const c of CU()){if(c.grp==='بانک')continue;const g=cuBal(c).G;if(g>0)gOwe+=g;else gDue+=-g}
  let st=0;try{for(const [k,o] of gdStockAll()){if(XA[k]||gCat(k)==='سایر')continue;st+=+o.w||0}}catch(_){}
  const net=st+gDue-gOwe,P=+rtRef0()||0,v=Math.round(net*P),p1=Math.round(Math.abs(net)*P/100);
  return rpSum([['خالص طلای ما',wFmt(Math.abs(net))+' گرم',net>=0?'g':'r',net>=0?'دارایی':'کسری'],['ارزش به قیمت روز',P?fmt(Math.abs(v)):'—',net>=0?'g':'r',P?'هر گرم '+fmt(P):'قیمت روز در دست نیست'],['هر ۱٪ نوسان',P?fmt(p1):'—','a','تومان']])
   +`<div class="rpls">${rpRow({t:'موجودی طلای مغازه',s:'از صفحه موجودی کالاها (وزن خام)',v:`<em class="${st<0?'r':'g'}"><b>${st<0?'−':''}${wFmt(Math.abs(st))}</b><small>گرم${st<0?' · منفی':''}</small></em>`,at:' data-act="rpGo" data-k="stkp"'})}${rpRow({t:'طلبکاریم از مشتری‌ها',s:'طلایی که باید به ما بدهند',v:`<em class="r"><b>${wFmt(gDue)}</b><small>گرم</small></em>`})}${rpRow({t:'بدهکاریم به مشتری‌ها',s:'طلایی که باید تحویل بدهیم',v:`<em class="b"><b>${wFmt(gOwe)}</b><small>گرم</small></em>`})}</div>`
   +(Object.keys((gdC&&gdC().gstk)||{}).length?'':`<div class="rpnote">${ic('info')} موجودی اولیه کالاها هنوز ثبت نشده؛ موجودی مغازه فقط از سندها حساب شده و ممکن است منفی دیده شود. از «موجودی اجناس» اصلاحش کنید.</div>`)+`<div class="rpnote">${ic('info')} ${net>=0?'با هر ۱۰۰٬۰۰۰ تومان بالا رفتن قیمت هر گرم، دارایی شما '+fmt(Math.round(Math.abs(net)*100000))+' تومان بیشتر می‌شود و با پایین آمدنش همین‌قدر کمتر.':'شما طلا کم دارید: با هر ۱۰۰٬۰۰۰ تومان بالا رفتن قیمت هر گرم، '+fmt(Math.round(Math.abs(net)*100000))+' تومان زیان می‌کنید.'}</div>`}
/* «به انتخاب خودم» کیمیا: تلورانس، بدهکار/بستانکار، شخص/گروه، ارز ردیف (طلا و هر سکه/ارز)؛ موجودی مغازه فقط وقتی شخص انتخاب نشده */
function gfxView(){xaSync();const C=RPC.gfx,ids=C.tab==='p'&&C.ids.length?new Set(C.ids.map(String)):null,gp=C.tab!=='p'&&C.grp.length?new Set(C.grp):null,kd=C.kd.length?C.kd:['g'],tol=C.tol;
  const L=CU().filter(c=>c.grp!=='بانک'&&(!ids||ids.has(String(c.id)))&&(!gp||gp.has(c.grp||''))).map(c=>({c,b:rpBalAt(c,'')})).filter(z=>rpBalOk(C.side==='all'?'all':C.side,z.b,kd,tol));
  const bal=(b,k)=>{const v=k==='g'?b.G:(+(b.X||{})[k]||0);return Math.abs(v)<(k==='g'?(tol?0.01:0.0005):(tol?1:0.001))?0:v};
  const SM=gdStockAll(),stk=k=>{if(k!=='g')return (SM.get(k)||{}).n||0;let s=0;for(const [kk,o] of SM){if(XA[kk]||gCat(kk)==='سایر')continue;s+=+o.w||0}return s},useSt=C.st&&!ids&&!gp;
  const pr=k=>k==='g'?(+rtRef0()||0):pnlPrice(k)[0],qf=k=>k==='g'?wFmt:qFmt,un=k=>k==='g'?'گرم':((XA[k]||{}).u||'عدد'),nm=k=>k==='g'?'طلا':((XA[k]||{}).t||k);
  const cells=[],rowsK=[];let E=0;kd.forEach(k=>{const acc=L.reduce((s,z)=>s-bal(z.b,k),0),st=useSt?stk(k):0,net=st+acc,p=pr(k),v=net*p;E+=Math.abs(v)/100;
    cells.push([nm(k)+' · خالص',(net<0?'<bdi dir="ltr">−'+qf(k)(-net)+'</bdi>':qf(k)(net))+' '+un(k),net>=0?'g':'r',p?'هر ۱٪ = '+fmt(Math.round(Math.abs(v)/100))+' تومان':'قیمت روز نیست']);
    rowsK.push(rpRow({cls:'tall',av:`<i class="rpav g">${ic(k==='g'?'ring':'coin')}</i>`,t:esc(nm(k)),s:`${useSt?'موجودی مغازه '+qf(k)(st)+' · ':''}حساب‌ها ${acc>=0?'طلبکاریم':'بدهکاریم'} ${qf(k)(Math.abs(acc))}${p?' · قیمت '+fmt(Math.round(p)):''}`,v:p?`<em class="${net>=0?'g':'r'}"><b>${fmt(Math.round(Math.abs(v)/100))}</b><small>اثر هر ۱٪ · ${net>=0?'دارایی':'کسری'}</small></em>`:'<em class="z"><small>قیمت روز نیست</small></em>'}))});
  const A=L.map(z=>{let v=0;kd.forEach(k=>{v+=-bal(z.b,k)*pr(k)});return {...z,v}}).filter(z=>kd.some(k=>bal(z.b,k))).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v));
  return rpSum(cells.slice(0,4).concat(cells.length<3?[['حساب',rpN(A.length),'','با این تنظیم']]:[]))+`<div class="rpls">${rowsK.join('')}</div>`
   +(A.length?`<div class="rpgh2"><b>حساب‌ها</b> <small>${rpN(A.length)} حساب · اثر هر ۱٪ نوسان بر طلب/بدهی هر حساب</small></div><div class="rpls">${A.slice(0,300).map(z=>rpRow({av:rpAv(z.c),t:esc(cuName(z.c)),s:kd.filter(k=>bal(z.b,k)).map(k=>`${esc(nm(k))} ${qf(k)(Math.abs(bal(z.b,k)))} ${bal(z.b,k)<0?'طلبکاریم':'بدهکاریم'}`).join(' · '),v:`<em class="${z.v>=0?'r':'b'}"><b>${fmt(Math.round(Math.abs(z.v)/100))}</b><small>اثر ۱٪ · ${z.v>=0?'طلبکاریم':'بدهکاریم'}</small></em>`,at:` data-act="rpCu" data-id="${z.c.id}"`})).join('')}</div>`+rpTrunc(A.length,300,'حساب','با «به انتخاب خودم» کمترش کنید'):rpNone())
   +(!useSt?`<div class="rpnote">${ic('info')} موجودی مغازه ${C.st?'وقتی شخص یا گروه انتخاب شده حساب نمی‌شود':'خاموش است'}</div>`:'')}
RPF.gfx=function(){const C=RPC.gfx;return rpBar2({cl:'انتخاب خودم'})+rpPre([['all','هر چی هست'],['c','به انتخاب خودم']])+(C.pr==='c'?gfxView():gfxAll())};
function gfxCus(sec,C){return sec('نمایش',rpSw(C.tol,'tol','با تلورانس','مانده‌های خیلی کم (زیر ۰٫۰۱ گرم یا یک عدد) حساب نشود')+rpSw(C.st,'st','موجودی مغازه هم حساب شود','فقط وقتی شخص یا گروهی انتخاب نشده'))
  +sec('بدهکار / بستانکار',RPSIDE.map(([v,l,s])=>rpCk(C.side===v,'rpSet',`data-f="side" data-v="${v}"`,l,s,null,ic('users'))).join(''))
  +sec('ارز ردیف'+(C.kd.length?' · '+toFa(C.kd.length)+' انتخاب':' · طلا'),[['g','طلا (گرم)'],...Object.keys(XA).map(k=>[k,XA[k].t||k])].map(([v,l])=>rpCk(C.kd.includes(v),'rpMul',`data-f="kd" data-v="${esc(v)}"`,esc(l),'',null,ic(v==='g'?'ring':'coin'))).join(''))
  +rpPerT(C,c=>c.grp!=='بانک')}
