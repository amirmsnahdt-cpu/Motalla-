/* ============ v121.3 جستجوی همه‌جا: از وسط اسم، در شرح‌ها، به هر ترتیب ============
   صاحب اپ: «سرچ انجین‌های اپ باید هر چیزی در اسم و چیزهای مختلف را پیدا کند؛ مثلاً «النگوآینه ای دامله» — با نوشتن «دامله» بیاید بالا و نشان بدهد».
   ریشه: در کادر «تشخیص» سند، تا کار (فروش، خرید…) انتخاب نشده بود فقط نام خود کارها جستجو می‌شد؛ کالاها و شرح ردیف‌ها اصلاً نه.
   (۱) srQ / srHit: هر کلمه جستجو جایی در متن باشد (وسط کلمه هم)، به هر ترتیب؛ یا کل جستجو بدون فاصله («النگوآینه» = «النگو آینه»)؛
       نوشتار یکسان (smN: ي/ی، ك/ک، نیم‌فاصله، اعراب)، رقم با یا بی جداکننده (۱۲۳,۰۰۰ = 123000)، هم‌صداها (smL: ص/س، ذ/ز، ح/ه…) آخرین راه.
       srRank = ترتیب نتیجه‌ها: اول اسم، بعد اول یک کلمه، بعد وسط کلمه.
   (۲) کادر تشخیص بدون کار (srTopHTML): کالاهای مغازه، آبشده/متفرقه/سکه/ارز/نقد… و شرح‌هایی که قبلاً در سندها نوشته شده (dsIx)،
       هر ردیف با کلیدهای کار (فروش، خرید، پرداخت، دریافت، تعویض)؛ زدن خود ردیف = کار اول. داخل هر کار هم شرح‌های همان کالاها پیدا می‌شوند
       (srDsRows). زدن ردیف شرح = همان ردیف سند با شرح پرشده (ACT.dkGo).
   (۳) همین قاعده: موجودی کالاها، اتیکت‌ها، گزارش‌ها، تاریخچه، جستجوی سندها در حساب‌ها، فهرست‌های انتخاب پله‌ها، چیپ‌های شرح، فهرست حواله دستگاه تسویه. */
const srN=s=>smN(s).replace(/(\d)[,٬،](?=\d)/g,'$1').replace(/\s+/g,' ').trim();
const SRQC=new Map();
function srQ(q0){const k=String(q0==null?'':q0);if(SRQC.has(k))return SRQC.get(k);const s=srN(k),Q=s?{s,T:s.split(' '),z:s.replace(/ /g,''),L:null}:null;if(SRQC.size>60)SRQC.clear();SRQC.set(k,Q);return Q}
/* S = متن یکسان‌شده (srN) */
function srHitS(S,Q,tight,Z){if(!Q)return true;if(Q.T.every(w=>S.includes(w)))return true;if(Q.z.length>1&&(Z!=null?Z:S.replace(/ /g,'')).includes(Q.z))return true;if(tight)return false;
  if(!Q.L)Q.L=Q.T.map(smL);const SL=smL(S);return Q.L.every(w=>SL.includes(w))||(Q.z.length>2&&SL.replace(/ /g,'').includes(smL(Q.z)))}
const srHit=(tx,Q)=>{if(typeof Q==='string')Q=srQ(Q);return !Q||srHitS(srN(tx),Q)};
function srRank(tx,Q){if(typeof Q==='string')Q=srQ(Q);if(!Q)return 0;const S=srN(tx);return S.startsWith(Q.s)?0:(' '+S).includes(' '+Q.T[0])?1:Q.T.every(w=>S.includes(w))?2:3}
/* پررنگ کردن تکه پیداشده در خود متن (nzName با متن clean یک‌به‌یک است) */
function srHl(t,Q){const c=clean(String(t||''));if(!Q)return esc(c);const n=nzName(c),w=[...Q.T].sort((a,b)=>b.length-a.length).find(x=>x.length>1&&n.includes(x));if(!w)return esc(c);const i=n.indexOf(w);
  return esc(c.slice(0,i))+'<u class="srhl">'+esc(c.slice(i,i+w.length))+'</u>'+esc(c.slice(i+w.length))}
/* ---- کادر تشخیص ---- */
/* شناسه کالا از کلید شرح (dsKey در 15k) */
// v135.2 خواسته صاحب اپ، نام کامل کالا حفظ شود و شرح نامشخص به «متفرقه» تغییر نکند
function srGid(key,goods=new Set(goodsList())){
  if(key.startsWith('i:')){
    const n=key.slice(2);
    return n==='ab'||n==='آبشده'?'g:ab':n==='متفرقه'?'g:misc':n==='سکه پارسیان'?'g:pz':goods.has(n)?'k:'+n:''
  }
  if(!key.startsWith('x:'))return '';
  if(!key.startsWith('x:gold:')){
    const a=key.slice(2,-1);return key.endsWith(':')&&Object.hasOwn(XA,a)?'a:'+a:''
  }
  const c=key.slice(7);
  if(c==='pz'||c==='سکه پارسیان')return 'g:pz';
  if(c==='آبشده')return 'g:ab';
  if(c==='قلک')return 'g:qlk';
  if(c==='متفرقه')return 'g:misc';
  return c&&!['مانده قبلی','تعویض','مرجوعی','حواله'].includes(c)&&goods.has(c)?'k:'+c:''
}
/* کارهایی که این کالا در آن‌ها هست: [[کار، action، v]] به ترتیب کاشی‌ها */
function srJobs(gid,ORD,FX){const J=[];for(const d of ORD){if(d==='ret')continue;
    if(gid.startsWith('k:')){if(d==='sell')J.push([d,'qaK',gid.slice(2)]);else if(['buy','swap','in','out'].includes(d))J.push([d,'dkF',gid])}
    else if((FX[d]||[]).some(z=>z.id===gid))J.push([d,'dkF',gid])}return J}
const srJT=d=>{const z=(typeof DKA==='function'?DKA():DK).find(x=>x[0]===d);return z?z[1]:d};
/* یک ردیف: دکمه اصلی (کار اول) + کلیدهای کار */
function srRow(o,J){const [d0,a0,v0]=J[0],ds=o.ds?` data-ds="${esc(o.ds)}"`:'';const ico=o.ico||'ring';
  let h=`<div class="sr9${o.ds?' ds':''}"><button type="button" class="bzsr dkrw sr9m" data-act="dkGo" data-d="${d0}" data-a="${a0}" data-v="${esc(v0)}"${ds}><span class="av">${ic(ico)}</span><span class="tx"><b>${o.th}</b><small>${o.sub||''}</small></span></button>`;
  if(J.length>1)h+=`<div class="sr9j">${J.map(([d,a,v])=>`<button type="button" class="sr9c k-${d}" data-act="dkGo" data-d="${d}" data-a="${a}" data-v="${esc(v)}"${ds}>${esc(srJT(d))}</button>`).join('')}</div>`;
  h+='</div>';return o.k?gimRow(h,o.k):h}
/* شرح‌های قبلی که با جستجو جور می‌شوند → [{gid,d,n,t}] (هر کالا+شرح یک بار) */
function srDs(Q,ok){if(!Q)return [];const I=dsIx(),M=new Map(),hidden=cfgRec()?.dsHidden,goods=new Set(goodsList());
  for(const [key,m] of I.K){const base=srGid(key,goods);// v132.5 خواسته صاحب اپ، شرح حذف‌شده از جستجوی پیشنهادهای سند هم برنگردد.
    const gone=hidden?.[tkScope(key)];
    for(const x of m.values()){const gid=x.mode??base;if(!gid||(ok&&!ok(gid)))continue;const S=srN(x.d);if(!srHitS(S,Q)||gone&&tkSplit(x.d).some(n=>gone[tkId(n)]))continue;const k=gid+'|'+S,o=M.get(k);if(o){o.n+=x.n;if(x.t>o.t)o.t=x.t}else M.set(k,{gid,d:x.d,n:x.n,t:x.t,r:srRank(x.d,Q)})}}
  return [...M.values()].sort((a,b)=>a.r-b.r||b.n-a.n||String(b.t).localeCompare(String(a.t)))}
/* عنوان کالا از شناسه */
function srTitle(gid,FX){if(gid.startsWith('k:'))return gid.slice(2);for(const d in FX){const z=FX[d].find(x=>x.id===gid);if(z)return z.t}return XA[gid.slice(2)]?XA[gid.slice(2)].t:gid}
function srIco(gid,FX){if(gid.startsWith('k:'))return 'ring';for(const d in FX){const z=FX[d].find(x=>x.id===gid);if(z)return z.ico}return 'coin'}
const srSh=(t,n,ico)=>`<div class="stsh dksh sr9h">${ic(ico||'search')}<b>${t}</b>${n?`<i>${toFa(n)}</i>`:''}</div>`;
/* بدون کار: کالاها/ردیف‌ها با نام + شرح‌های قبلی */
function srTopHTML(Q,ORD){if(!Q)return '';const FX={};ORD.forEach(d=>{if(d!=='ret')FX[d]=dkFixed(d)});
  /* ردیف‌های ثابت (آبشده، متفرقه، نقد، حواله…) — با عنوان؛ یک عنوان در چند کار = یک ردیف با چند کلید */
  const T=new Map();for(const d in FX)for(const z of FX[d]){if(!srHit(z.t,Q))continue;const o=T.get(z.t)||{t:z.t,ico:z.ico,id:z.id,J:[],r:srRank(z.t,Q),u:0};if(!o.J.some(j=>j[0]===d))o.J.push([d,'dkF',z.id]);T.set(z.t,o)}
  const A=[...T.values()].map(o=>({...o,J:ORD.map(d=>o.J.find(j=>j[0]===d)).filter(Boolean),k:''}));
  for(const k of goodsList()){if(['آبشده','سکه','سکه پارسیان','متفرقه'].includes(k)||!srHit(k,Q))continue;const J=srJobs('k:'+k,ORD,FX);if(J.length)A.push({t:k,ico:'ring',J,r:srRank(k,Q),u:(svUsed[k]||0),k})}
  A.sort((a,b)=>a.r-b.r||b.u-a.u);const N=A.slice(0,14);
  // v135.2 خواسته صاحب اپ، جستجوی مستقیم سکه و ارز هم مانده هر نوع را نشان می‌دهد
  // v135.7 خواسته صاحب اپ، مانده فقط برای نتایج دارای فروش یا پرداخت
  const delta=ORD.some(docShowsStock)?saleStockDelta():null,stock=o=>{
    const k=o.k||gdKeyOf(o.id);
    return k&&o.J.some(([d])=>docShowsStock(d))?'موجودی '+gdStkTx(k,docStock(k,delta)):esc(o.J.map(j=>srJT(j[0])).join('، '))
  };
  let h='';if(N.length)h+=srSh('کالا و ردیف',A.length,'coin')+N.map(o=>srRow({th:srHl(o.t,Q),sub:stock(o),ico:o.ico,k:o.k},o.J)).join('');
  const D=srDs(Q,gid=>srJobs(gid,ORD,FX).length>0).slice(0,10);
  if(D.length)h+=srSh('در شرح ردیف‌های قبلی',D.length,'inv')+D.map(o=>srRow({th:esc(srTitle(o.gid,FX)),sub:'شرح: '+srHl(o.d,Q)+(o.n>1?' · '+toFa(o.n)+' بار':''),ico:srIco(o.gid,FX),ds:o.d,k:o.gid.startsWith('k:')?o.gid.slice(2):''},srJobs(o.gid,ORD,FX))).join('');
  return h}
/* داخل یک کار: شرح‌های قبلی کالاهای همین فهرست */
function srDsRows(Q,D0){if(!Q)return '';const FX={[D0]:dkFixed(D0)},ORD=[D0],L=srDs(Q,gid=>srJobs(gid,ORD,FX).length>0).slice(0,10);if(!L.length)return '';
  return srSh('در شرح ردیف‌های قبلی',L.length,'inv')+L.map(o=>srRow({th:esc(srTitle(o.gid,FX)),sub:'شرح: '+srHl(o.d,Q)+(o.n>1?' · '+toFa(o.n)+' بار':''),ico:srIco(o.gid,FX),ds:o.d,k:o.gid.startsWith('k:')?o.gid.slice(2):''},srJobs(o.gid,ORD,FX).slice(0,1))).join('')}
/* زدن: کار را باز می‌کند، همان کالا را می‌زند و (ردیف شرح) شرح را می‌گذارد */
ACT.dkGo=d=>{const D=String(d.d||'');if(!D||!sv||!sv.qa)return;if(sv.qa.d!==D)ACT.dkD({d:D});if(sv.qa.d!==D)return;
  if(d.a==='qaK')ACT.qaK({k:d.v});else if(ACT.dkF({id:d.v})===false)return;
  const ds=clean(d.ds||'');if(!ds)return;const a=sv.qa,o=a.x||(a.k&&!a.p&&!a.pv?a:null);if(o&&!clean(o.ds||'')){o.ds=ds;svKeep();qaRe()}};
