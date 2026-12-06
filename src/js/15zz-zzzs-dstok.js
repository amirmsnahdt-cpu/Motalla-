/* ============ v120.5 شرح ردیف = چند نام جدا (مثل سکه پارسیان) ============
   صاحب اپ (عکس شرح «زردیس و لوکس» و شرح «انگشتر»): «در سرچ پارسیان وقتی دو تا اسم را تیک می‌زنم نمی‌توانم اسم جدید اضافه کنم؛
   سرچ شرح‌های دیگر هم شبیه پارسیان باشد، به تفکیک».
   ریشه مشکل: فیلد پله «شرح» خودِ متن کامل شرح بود («زردیس و لوکس »)؛ با زدن فیلد همه متن انتخاب می‌شد و اولین حرفِ نام تازه همه را پاک می‌کرد،
   و نام تازه فقط با نوشتن « و » پیش از آن شناخته می‌شد. حالا شرح = چند نام جدا (tkSplit/tkJoin با « و ») و فیلد فقط «جستجو یا نام تازه» است (sv.qa.dq):
   نام‌های انتخاب‌شده چیپ آبی با تیک‌اند (زدن = برداشتن)، زیرشان فهرست نام‌های همین کالا (شرح‌های قبلی همین کالا تکه‌تکه، tkSug؛ پارسیان: فهرست آزمایشگاه‌ها؛
   متفرقه/تعویض/مرجوعی: نام کالاهای مغازه هم)، با تایپ فیلتر می‌شود و اولِ ردیف «+ افزودن «…»» می‌آید. «بعدی»، Enter، رفتن به پله دیگر یا ثبت ردیف
   متن نوشته‌شده را هم نام تازه می‌کند (stTkC). هر کالا فهرست خودش را دارد (dsKey). */
const tkSplit=v=>clean(String(v||'').replace(/[،,]/g,' و ')).split(/\s+و\s+/).map(s=>clean(s.replace(/^و\s+/,'').replace(/\s+و$/,''))).filter(s=>s&&s!=='و');
const tkJoin=T=>T.filter(Boolean).join(' و ');
const tkPz=o=>!!o&&(!!o.pz||o.k==='سکه پارسیان');
const tkSeed=o=>!!o&&!tkPz(o)&&(o.k==='متفرقه'||(o.a==='gold'&&!o.pul&&['متفرقه','تعویض','مرجوعی',''].includes(o.cat||'')));
let TKC=null;
function tkSug(o){const I=dsIx(),k=dsKey(o)+(tkPz(o)?'|pz':'');if(!TKC||TKC.ix!==I||TKC.lab!==(typeof LABC!=='undefined'&&LABC))TKC={ix:I,lab:typeof LABC!=='undefined'&&LABC,m:new Map()};let L=TKC.m.get(k);if(L)return L;
  const M=new Map(),add=(n,c,t,ord)=>{n=clean(n||'');if(!n||n.length>40)return;const z=nzName(n);const e=M.get(z)||{n,c:0,t:'',o:ord==null?1e6+M.size:ord};e.c+=c;if(t>e.t)e.t=t;if(ord!=null&&ord<e.o)e.o=ord;M.set(z,e)};
  const keys=tkPz(o)?['x:gold:pz','i:سکه پارسیان']:[dsKey(o)];keys.forEach(kk=>{for(const x of ((I.K.get(kk)||new Map()).values()))tkSplit(x.d).forEach(n=>add(n,x.n,String(x.t||'')))});
  if(tkPz(o))labL().forEach((n,i)=>add(n,0,'',i));else if(tkSeed(o)){try{goodsList().filter(g=>!['آبشده','سکه','سکه پارسیان','متفرقه'].includes(g)).forEach((n,i)=>add(n,0,'',5e5+i))}catch(_){}}
  L=[...M.values()].sort((a,b)=>b.c-a.c||String(b.t).localeCompare(String(a.t))||a.o-b.o).map(e=>e.n);TKC.m.set(k,L);return L}
function tkH(o,q){const T=tkSplit(o.ds),sel=new Set(T.map(nzName)),qc=clean(q||''),qn=nzName(qc),L=tkSug(o),rest=L.filter(n=>!sel.has(nzName(n))&&(!qn||nzName(n).includes(qn))).slice(0,60),ex=!qn||sel.has(qn)||L.some(n=>nzName(n)===qn);
  const C=(n,on)=>`<button type="button" class="stlbc${on?' on':''}" data-act="stTk" data-v="${esc(n)}">${on?ic('check'):''}<span>${esc(n)}</span></button>`;
  return `<div class="stlbs">${ex?'':`<button type="button" class="stlbc nw" data-act="stTkAdd">${ic('plus')}<span>افزودن «${esc(qc)}»</span></button>`}${T.map(n=>C(n,1)).join('')}${T.length&&rest.length?'<i class="stlbd"></i>':''}${rest.map(n=>C(n,0)).join('')}${!rest.length&&!T.length&&!qc?`<span class="stlbe">${tkPz(o)?'نامی نیست؛':'شرحی برای این کالا ثبت نشده؛'} بنویسید و «بعدی» بزنید</span>`:''}</div>`}
function tkPaint(o,q){const G=$('stTk');if(!G)return;G.innerHTML=tkH(o,q);const R=G.querySelector('.stlbs');if(R)R.scrollLeft=0;const I=$('stI');G.querySelectorAll('.stlbc').forEach(b=>{b.onpointerdown=b.onmousedown=e=>{if(I&&document.activeElement===I)e.preventDefault()}})}
const tkCur=()=>{if(!sv||!sv.qa)return null;const S=stSteps(),s=S[Math.min(sv.qa.st||0,S.length-1)];return s&&s.tko?s:null};
/* نام‌ها را به شرح اضافه می‌کند (تکراری نه)؛ پارسیان: نام تازه به فهرست مشترک آزمایشگاه‌ها هم می‌رود */
function tkAdd(o,v,keep){const T=tkSplit(o.ds),S=new Set(T.map(nzName));tkSplit(v).forEach(n=>{if(S.has(nzName(n)))return;T.push(n);S.add(nzName(n));if(keep&&tkPz(o)&&typeof labAdd==='function')labAdd(n)});o.ds=tkJoin(T)}
/* متن مانده در فیلد = نام تازه (پیش از رفتن به پله دیگر یا ثبت) */
function stTkC(){const s=tkCur();if(!s)return;const I=$('stI'),q=clean(I?I.value:sv.qa.dq||'');sv.qa.dq='';if(I)I.value='';if(q){tkAdd(s.tko,q);svKeep()}}
function tkAfter(s){const I=$('stI');sv.qa.dq='';if(I){I.value='';try{I.focus({preventScroll:true})}catch(_){}}svKeep();stPaint();tkPaint(s.tko,'');try{navigator.vibrate&&navigator.vibrate(6)}catch(_){}}
ACT.stTk=d=>{const s=tkCur();if(!s)return;const o=s.tko,n=clean(d.v||''),T=tkSplit(o.ds),i=T.findIndex(z=>nzName(z)===nzName(n));if(i>=0)T.splice(i,1);else T.push(n);o.ds=tkJoin(T);tkAfter(s)};
ACT.stTkAdd=()=>{const s=tkCur();if(!s)return;const I=$('stI'),q=clean(I?I.value:sv.qa.dq||'');if(!q)return;tkAdd(s.tko,q,1);tkAfter(s);toast('«'+q+'» به شرح اضافه شد')};
