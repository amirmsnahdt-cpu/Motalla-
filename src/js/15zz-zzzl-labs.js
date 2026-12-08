/* ---- v113.6 فهرست آزمایشگاه‌ها: شرح سکه پارسیان و پله «آزمایشگاه» ----
   صاحب اپ: «برای سکه‌های پارسیان که خریده می‌شود لیست اسامی باشد که با انتخابشان در شرح بیاید و هر بار که دستی نوشته شد به لیست اضافه شود؛
   در آزمایشگاه عیارسنجی هم لیست آزمایشگاه‌ها (زردیس، نوین، لوکس، ایران زمین، طلاپارس)؛ لیست افقی با جستجو؛ انتخاب‌شده‌ها سمت راست و پررنگ».
   یک فهرست مشترک: LAB0 + نام‌های تازه در cfg.labs (همگام بین گوشی‌ها) + نام‌هایی که در سندها به کار رفته، به ترتیب دفعات.
   شرح سکه پارسیان = چندانتخابی (نام‌ها با « و » کنار هم، متن آزاد هم می‌ماند)؛ پله «آزمایشگاه» = یک انتخاب و رفتن به پله بعد.
   جستجو = همان چیزی که در فیلد پله نوشته می‌شود (در شرح: تکه آخر بعد از « و »). نام ناشناخته با «+ افزودن» یا هنگام ثبت ردیف به فهرست می‌رود */
const LAB0=['زردیس','نوین','لوکس','ایران زمین','طلاپارس'];
let LABC=null;
function labL(){const r=cfgRec()||{},sig=custs.length+'|'+((typeof DVN!=='undefined'&&DVN.m_custs)||0)+'|'+((r.labs||[]).length);if(LABC&&LABC.sig===sig&&LABC.ref===custs)return LABC.L;
  const M=new Map(),add=(n,c)=>{n=clean(n||'');if(!n||n.length>24)return;const k=nzName(n);const o=M.get(k)||{n,c:0,o:M.size};o.c+=c;M.set(k,o)};
  LAB0.forEach(n=>add(n,0));(r.labs||[]).forEach(n=>add(n,0));
  const known=()=>[...M.values()];
  try{for(const c of CU())for(const t of (c.txs||[])){if(t.del||t.type!=='inv')continue;
    for(const o of [...(t.items||[]),...(t.xr||[])]){if(o.lab)add(o.lab,1);if(o.pz&&dsOf(o))labParse(dsOf(o),known()).sel.forEach(n=>add(n,1))}}}catch(e){}
  const L=[...M.values()].sort((a,b)=>b.c-a.c||a.o-b.o).map(o=>o.n);LABC={sig,ref:custs,L};return L}
/* متن را به کلمه‌ها می‌شکند و نام‌های فهرست را (تا سه کلمه) پیدا می‌کند؛ «،» و «,» هم جداکننده‌اند */
function labParse(v,L){const W=clean(String(v||'').replace(/[،,]/g,' و ')).split(/\s+/).filter(Boolean),N=(L||labL()).map(n=>typeof n==='string'?n:n.n),
    Z=N.map(n=>({n,w:nzName(n).split(' ')})).sort((a,b)=>b.w.length-a.w.length),T=[];
  for(let i=0;i<W.length;){if(W[i]==='و'){T.push({s:1});i++;continue}let hit=null;
    for(const z of Z){if(i+z.w.length<=W.length&&z.w.every((w,j)=>nzName(W[i+j])===w)){hit=z;break}}
    if(hit){T.push({n:hit.n,w:W.slice(i,i+hit.w.length)});i+=hit.w.length}else{T.push({f:W[i]});i++}}
  let q=[];for(let i=T.length-1;i>=0&&T[i].f;i--)q.unshift(T[i].f);
  return {T,sel:T.filter(t=>t.n).map(t=>t.n),q:/\s$/.test(String(v||''))?'':q.join(' ')}}
const labJoin=T=>{const o=[];T.forEach(t=>{if(t.s){if(o.length&&o[o.length-1]!=='و')o.push('و')}else o.push(...(t.w||[t.f]))});while(o[0]==='و')o.shift();while(o[o.length-1]==='و')o.pop();return o.join(' ')};
function labH(s,v){const L=labL(),m=s.lbo.m,P=m?labParse(v,L):null,sel=m?P.sel:L.filter(n=>nzName(n)===nzName(v)),q=m?P.q:(sel.length?'':clean(v||'')),qn=nzName(q);
  const rest=L.filter(n=>!sel.includes(n)&&(!qn||nzName(n).includes(qn))),ex=qn&&L.some(n=>nzName(n)===qn);
  const C=n=>`<button type="button" class="stlbc${sel.includes(n)?' on':''}" data-act="stLbT" data-v="${esc(n)}">${sel.includes(n)?ic('check'):''}<span>${esc(n)}</span></button>`;
  return `<div class="stlbs">${sel.map(C).join('')}${sel.length&&rest.length?'<i class="stlbd"></i>':''}${rest.map(C).join('')}${q&&!ex?`<button type="button" class="stlbc nw" data-act="stLbAdd" data-v="${esc(q)}">${ic('plus')}<span>افزودن «${esc(q)}»</span></button>`:''}${!rest.length&&!sel.length&&!q?'<span class="stlbe">نامی نیست</span>':''}</div>`}
function labPaint(s,v){const G=$('stLb');if(!G)return;G.innerHTML=labH(s,v);const R=G.querySelector('.stlbs');if(R)R.scrollLeft=0}
function labCur(){if(!sv||!sv.qa)return null;const S=stSteps();return S[Math.min(sv.qa.st||0,S.length-1)]||null}
function labSet(v,go){const I=$('stI');if(!I)return;I.value=v;if(I.oninput)I.oninput();if(go)ACT.stNext();else try{const n=I.value.length;I.setSelectionRange(n,n)}catch(_){}}
ACT.stLbT=d=>{const s=labCur();if(!s||!s.lbo)return;const I=$('stI'),v=I?I.value:'',n=d.v;
  if(!s.lbo.m){labSet(n,1);return}
  const P=labParse(v),T=P.T;if(P.sel.includes(n)){const i=T.findIndex(t=>t.n===n);T.splice(i,1);const j=labJoin(T);labSet(j?j+' ':'');return}
  while(T.length&&T[T.length-1].f)T.pop();T.push({s:1},{n,w:n.split(' ')});labSet(labJoin(T)+' ')};
function labAdd(n){n=clean(n||'');if(!n||n.length>24||labL().some(x=>nzName(x)===nzName(n)))return false;const r=cfgRec(1);r.labs=[...(r.labs||[]),n];LABC=null;saveCu();return true}
ACT.stLbAdd=d=>{const s=labCur();if(!s||!s.lbo)return;const n=clean(d.v||'');if(!n)return;const I0=$('stI'),T0=labParse(I0?I0.value:'').T;labAdd(n);
  if(!s.lbo.m){labSet(n,1);toast('«'+n+'» به فهرست آزمایشگاه‌ها اضافه شد');return}
  /* متن پیش از افزودن خوانده شد (T0)؛ بعد از افزودن همان تکه نام شناخته می‌شد و دو بار می‌آمد */
  const T=T0;while(T.length&&T[T.length-1].f)T.pop();T.push({s:1},{n,w:n.split(' ')});labSet(labJoin(T)+' ');toast('«'+n+'» به فهرست اضافه شد')};
/* هنگام ثبت ردیف: آزمایشگاه تازه و تکه‌های تازه شرح سکه پارسیان (جداشده با « و ») به فهرست می‌روند */
function labLearn(o){if(!o)return;try{let nw=0;/* v125.1: آزمایشگاه آبشده به فهرست ری‌گیری (cfg.asy)، نه فهرست پارسیان */if(o.lab&&(o.ab||o.cat==='آبشده')&&typeof asyAdd==='function'){if(asyAdd(o.lab))nw=1}else if(o.lab&&labAdd(o.lab))nw=1;
  if(o.pz&&dsOf(o)){const P=labParse(dsOf(o)),G=[];let cur=[];P.T.forEach(t=>{if(t.s){if(cur.length)G.push(cur);cur=[]}else cur.push(t)});if(cur.length)G.push(cur);
    G.forEach(g=>{if(g.every(t=>t.f)){const n=g.map(t=>t.f).join(' ');if(n.split(' ').length<=3&&labAdd(n))nw=1}})}
  return nw}catch(e){}}
