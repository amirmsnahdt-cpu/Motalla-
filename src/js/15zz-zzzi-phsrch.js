/* ---- v112.6 جستجو با عکس کالا ----
   صاحب اپ: «گاهی طلایی از مشتری خریده می‌شود و بدل است؛ از روی کالایی که دستمان است مشتری را پیدا کنم و با عکس جستجو کنم در بین کالاهای مغازه».
   هر عکس ردیف کالا (خرید/دریافت/فروش/تحویل طلا و سکه، ردیف کالای فروش) یک «اثر» کوچک دارد (phdMake): رنگ کالا (Lab)، شکل (نسبت و پرشدگی)،
   جهت لبه‌ها (هیستوگرام چرخش‌ناپذیر) و هش تصویری ۶۳ بیتی (چهار چرخش هنگام جستجو). اثرها فقط روی همین گوشی نگه داشته می‌شوند
   (IndexedDB «motalla_phd»؛ در پیش‌نمایش githack فقط در حافظه) — عکس تازه همان لحظه اثر می‌گیرد، عکس‌های قدیمی هنگام اولین جستجو.
   امتیاز = شباهت تصویر، و اگر وزن کالا زده شود نزدیکی وزن بیشترین اثر را دارد. نتیجه‌ها با عکس کنار هم دیده می‌شوند تا چشم تأیید کند. */
const PHDM=new Map();let PHDB=null;
function phdDb(){if(PVW||!window.indexedDB)return Promise.resolve(null);if(PHDB)return PHDB;PHDB=new Promise(res=>{try{const r=indexedDB.open('motalla_phd',1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('d')}catch(_){}};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(_){res(null)}});return PHDB}
async function phdGet(k){if(PHDM.has(k))return PHDM.get(k);const db=await phdDb();if(!db)return null;const v=await new Promise(res=>{try{const q=db.transaction('d').objectStore('d').get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)}catch(_){res(null)}});if(v)PHDM.set(k,v);return v}
async function phdPut(k,v){PHDM.set(k,v);const db=await phdDb();if(!db)return;try{db.transaction('d','readwrite').objectStore('d').put(v,k)}catch(_){}}
const phdImg=src=>new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src});
/* اثر یک عکس: {h:[هش‌ها برای ۰/۹۰/۱۸۰/۲۷۰ درجه], c:[L,a,b], o:[۱۲ جهت], r:نسبت کوتاه به بلند, f:پرشدگی} */
async function phdMake(src,rot){const im=await phdImg(src);if(!im||!im.naturalWidth)return null;const M=160,sc=Math.min(1,M/Math.max(im.naturalWidth,im.naturalHeight)),W=Math.max(8,Math.round(im.naturalWidth*sc)),H=Math.max(8,Math.round(im.naturalHeight*sc));
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,W,H);const P=g.getImageData(0,0,W,H).data;
  /* زمینه = میانه رنگ لبه‌های عکس؛ کالا = هر جا که رنگش از زمینه دور است */
  const B=[[],[],[]];for(let x=0;x<W;x++)for(const y of [0,1,H-2,H-1]){const i=(y*W+x)*4;B[0].push(P[i]);B[1].push(P[i+1]);B[2].push(P[i+2])}for(let y=0;y<H;y++)for(const x of [0,1,W-2,W-1]){const i=(y*W+x)*4;B[0].push(P[i]);B[1].push(P[i+1]);B[2].push(P[i+2])}
  const md=a=>{a.sort((p,q)=>p-q);return a[a.length>>1]},bg=B.map(md),T=46;let n=0,x0=W,y0=H,x1=0,y1=0;const mk=new Uint8Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,d=Math.hypot(P[i]-bg[0],P[i+1]-bg[1],P[i+2]-bg[2]);if(d>T){mk[y*W+x]=1;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
  if(n<W*H*.02||n>W*H*.9){x0=0;y0=0;x1=W-1;y1=H-1;mk.fill(1);n=W*H}
  const bw=x1-x0+1,bh=y1-y0+1;
  /* رنگ کالا (Lab میانگین پیکسل‌های کالا) */
  let L=0,A=0,Bb=0,c=0;const lin=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)},f3=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
  for(let y=y0;y<=y1;y+=2)for(let x=x0;x<=x1;x+=2){if(!mk[y*W+x])continue;const i=(y*W+x)*4,r=lin(P[i]),gg=lin(P[i+1]),b=lin(P[i+2]),X=(r*.4124+gg*.3576+b*.1805)/.9505,Y=r*.2126+gg*.7152+b*.0722,Z=(r*.0193+gg*.1192+b*.9505)/1.089;const fy=f3(Y);L+=116*fy-16;A+=500*(f3(X)-fy);Bb+=200*(fy-f3(Z));c++}
  c=c||1;
  /* برش کالا به ۳۲×۳۲ خاکستری برای هش و جهت لبه‌ها */
  const S=32,cc=document.createElement('canvas');cc.width=S;cc.height=S;const gc=cc.getContext('2d',{willReadFrequently:true});gc.fillStyle='rgb('+bg.join(',')+')';gc.fillRect(0,0,S,S);const side=Math.max(bw,bh);gc.drawImage(cv,x0-(side-bw)/2,y0-(side-bh)/2,side,side,0,0,S,S);
  const Q=gc.getImageData(0,0,S,S).data,G=new Float32Array(S*S);for(let i=0;i<S*S;i++)G[i]=Q[i*4]*.299+Q[i*4+1]*.587+Q[i*4+2]*.114;
  const rotG=(a,k)=>{let b=a;for(let t=0;t<k;t++){const o=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++)o[x*S+(S-1-y)]=b[y*S+x];b=o}return b};
  const hash=a=>{const C=[];for(let u=0;u<8;u++)for(let v=0;v<8;v++){let s=0;for(let y=0;y<S;y++){const cy=Math.cos((2*y+1)*u*Math.PI/(2*S));for(let x=0;x<S;x++)s+=a[y*S+x]*cy*Math.cos((2*x+1)*v*Math.PI/(2*S))}C.push(s)}C.shift();const m=C.slice().sort((p,q)=>p-q)[31];let h='';for(let i=0;i<63;i+=7){let b=0;for(let j=0;j<7;j++)b=b*2+(C[i+j]>m?1:0);h+=b.toString(16).padStart(2,'0')}return h};
  const O=new Array(12).fill(0);let es=0;for(let y=1;y<S-1;y++)for(let x=1;x<S-1;x++){const gx=G[y*S+x+1]-G[y*S+x-1],gy=G[(y+1)*S+x]-G[(y-1)*S+x],m=Math.hypot(gx,gy);if(m<8)continue;let t=Math.atan2(gy,gx);if(t<0)t+=Math.PI;O[Math.min(11,Math.floor(t/Math.PI*12))]+=m;es+=m}
  const mx=O.indexOf(Math.max(...O)),Os=O.map((_,i)=>Math.round(O[(i+mx)%12]/(es||1)*100));
  return {h:rot?[0,1,2,3].map(k=>hash(rotG(G,k))):[hash(G)],c:[Math.round(L/c),Math.round(A/c),Math.round(Bb/c)],o:Os,r:+(Math.min(bw,bh)/Math.max(bw,bh)).toFixed(2),f:+(n/(bw*bh)).toFixed(2)}}
const phdHam=(a,b)=>{let d=0;for(let i=0;i<a.length;i+=2){let x=parseInt(a.substr(i,2),16)^parseInt(b.substr(i,2),16);while(x){d+=x&1;x>>=1}}return d};
/* شباهت دو اثر، ۰ تا ۱ */
function phdSim(q,s){const hd=Math.min(...q.h.map(h=>phdHam(h,s.h[0]))),sH=Math.max(0,1-hd/30),dE=Math.hypot(q.c[0]-s.c[0],q.c[1]-s.c[1],q.c[2]-s.c[2]),sC=Math.exp(-dE/14);
  let it=0,a=0,b=0;for(let i=0;i<12;i++){it+=Math.min(q.o[i],s.o[i]);a+=q.o[i];b+=s.o[i]}const sO=it/Math.max(1,Math.max(a,b)),sS=Math.max(0,1-Math.abs(q.r-s.r)*1.4-Math.abs(q.f-s.f)*.8);
  return .3*sH+.28*sC+.24*sO+.18*sS}
/* عکس تازه ردیف (15b) → اثر همان لحظه ساخته می‌شود */
function phdAdd(keys,urls){(keys||[]).forEach((k,i)=>{const u=urls&&urls[i];if(k&&u)setTimeout(async()=>{try{const d=await phdMake(u);if(d)phdPut(k,d)}catch(_){}},300+i*120)})}
/* همه ردیف‌های عکس‌دار کالا در سندهای زنده (بانک‌ها و آینه‌ها نه) */
function phsRows(f){const R=[];for(const c of CU()){if(c.grp==='بانک')continue;for(const t of (c.txs||[])){if(t.del||t.type!=='inv'||t.lk||t.bd||t.pd||t.bl)continue;
  (t.items||[]).forEach((it,i)=>{const K=xrPh(it);if(K.length&&(f==='a'||f==='s'))R.push({c,t,K,s:1,w:+it.w||0,u:'گرم',lab:esc(it.k+dsP(it)),j:'فروش'})});
  (t.xr||[]).forEach((x,i)=>{const K=xrPh(x);if(!K.length||x.pul)return;const s=x.t==='sell'||x.t==='out';if(f==='b'&&s||f==='s'&&!s)return;const g=x.a==='gold';R.push({c,t,K,s:s?1:0,w:g?+x.w||0:+(x.n!=null?x.n:x.q)||0,u:g?'گرم':((XA[x.a]||{}).u||'عدد'),lab:esc(String(xrLab(x)).replace(/ · (طلبکاریم|بدهکاریم)$/,'')+dsP(x)),j:{buy:dkOfX(x)==='swap'?'تعویض':'خرید',sell:'فروش',in:'دریافت',out:'تحویل'}[x.t]||''})})}}
  return R}
// v135.0 خواسته صاحب اپ، انتخاب مستقیم عکس و نمایش اختیاری وزن و نوع معامله
let PHS=null;
const phsOptions=[['a','همه'],['b','خرید و دریافت'],['s','فروش و تحویل']];
ACT.phsOpen=()=>{PHS={f:'a',w:''};sheet(phsHTML());phsBind()};
function phsHTML(){
  const S=PHS,R=S.res,filter=[S.f==='a'?'':phsOptions.find(o=>o[0]===S.f)[1],S.w?toFa(S.w)+' گرم':''].filter(Boolean).join(' · ');
  const top=`<div class="sh-h"><b>جست‌وجو با عکس کالا</b><button type="button" class="phsfilter" data-act="phsFilter" aria-label="فیلتر نوع و وزن" aria-expanded="${!!S.expand}">${ic('filter')}</button><button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>`;
  const ctl=`<div class="phsc">${S.expand?`<div class="phsf">${phsOptions.map(([k,l])=>`<button type="button" class="${S.f===k?'on':''}" aria-pressed="${S.f===k}" data-act="phsF" data-f="${k}">${l}</button>`).join('')}</div>
    <label class="phsw"><span>وزن اختیاری</span><input id="phsW" class="ltr" inputmode="decimal" placeholder="۳.۲۵" value="${esc(S.w)}" autocomplete="off"><b>گرم</b></label>`:filter?`<button type="button" data-act="phsFilter" class="phstag">${ic('filter')}${esc(filter)}${ic('edit')}</button>`:''}</div>`;
  if(!S.q&&!S.busy)return top+ctl+`<div class="phsb">${phCam()?`<label class="phsbt cam">${ic('cam')}<span>دوربین</span><input type="file" accept="image/*" capture="environment" data-phs hidden></label>`:''}<label class="phsbt gal">${ic('gal')}<span>گالری</span><input type="file" accept="image/*" data-phs hidden></label></div>`;
  return top+ctl+`<div class="phsq"><span class="phsimg${S.busy?' scan':''}">${S.q?`<img src="${S.q}" alt="عکس کالای شما">`:ic('search')}</span>
    <div><b role="status">${S.busy?(S.qd?'در حال مقایسه':'آماده‌سازی عکس'):toFa(R.length)+' نتیجه'}</b>
    ${S.busy?`<small>${phsProgress(S)}</small><progress aria-label="پیشرفت مقایسه" max="${S.m||1}" value="${S.n}"></progress>`:`<small>${S.missing?toFa(S.missing)+' عکس باز نشد':toFa(S.n)+' عکس بررسی شد'}</small>`}</div>
    <button type="button" class="phsre" data-act="phsNew">${ic('cam')}عکس دیگر</button></div>
    ${R&&!R.length?`<div class="phse">${!S.m?'عکسی در این دسته نیست':S.missing===S.m?'عکس‌ها باز نشدند. اتصال را بررسی کنید.':'کالای مشابهی پیدا نشد'}</div>`:''}
    ${R&&R.length?`<div class="phsl">${R.map((r,i)=>{const p=Math.round(r.sc*100),cl=p>=75?'hi':p>=55?'md':'lo',dw=S.w&&r.w&&r.u==='گرم'?Math.abs(r.w-parseFloat(toEn(S.w))):null;
      return `<button type="button" class="phsr" data-act="phsGo" data-i="${i}"><span class="phst" data-gks="${esc(r.k)}" data-gn="${esc(cuName(r.c))}"><img data-ik="${esc(r.k)}" alt=""></span><span class="tx"><b>${esc(cuName(r.c))}</b><small><em class="${r.s?'s':'b'}">${r.j}</em>${r.lab}${r.w?' · '+esc(r.u==='گرم'?wFmt(r.w):toFa(r.w))+' '+r.u:''}</small><small class="d">${esc(dates(r.t.date).fa)} · سند ${toFa(r.t.no)}${dw!=null?` · <i class="${dw<=.02?'ok':''}">اختلاف وزن ${dw<=.0005?'ندارد':wFmt(Math.round(dw*1000)/1000)}</i>`:''}</small></span><span class="phsp ${cl}">${toFa(p)}٪</span></button>`}).join('')}</div>`:''}`}
const phsLive=S=>S===PHS&&!$('ov').classList.contains('hide')&&$('sheet').querySelector('.phsc');
const phsProgress=S=>S.m?toFa(S.n)+' از '+toFa(S.m)+' عکس':'';
function phsRe(){
  if(!phsLive(PHS))return;const s=$('sheet'),w=$('phsW'),pos=w&&document.activeElement===w?w.selectionStart:null;
  s.innerHTML=phsHTML();phsBind();
  if(pos!=null&&$('phsW')){$('phsW').focus();$('phsW').setSelectionRange(pos,pos)}
  phPaint(s)
}
function phsBind(){const w=$('phsW');if(w)w.oninput=()=>{
  const S=PHS;S.w=toEn(w.value).replace(/[٫/]/g,'.').replace(/[^\d.]/g,'').replace(/(\..*)\./g,'$1');
  clearTimeout(phsBind.t);if(S.res)phsBind.t=setTimeout(()=>{if(phsLive(S))phsRank()},250)
}}
ACT.phsFilter=()=>{PHS.expand=!PHS.expand;phsRe()};
ACT.phsF=d=>{if(!PHS||d.f===PHS.f)return;PHS.f=d.f;if(PHS.qd)phsRun();else phsRe()};
ACT.phsNew=()=>{PHS={f:PHS.f,w:PHS.w};phsRe()};
ACT.phsGo=d=>{const r=PHS&&PHS.res&&PHS.res[+d.i];if(!r)return;closeSheet();invOpen(r.c.id,r.t.id)};
document.addEventListener('change',async ev=>{
  const t=ev.target;if(!t||!t.dataset||t.dataset.phs==null||!PHS)return;const f=t.files&&t.files[0];t.value='';if(!f)return;
  const S=PHS={f:PHS.f,w:PHS.w,busy:1,n:0};phsRe();
  try{
    const img=await shrink(f);if(!phsLive(S))return;
    const desc=await phdMake(img,1);if(!phsLive(S))return;
    if(!desc)throw Error();S.q=img;S.qd=desc;await phsRun()
  }catch(_){if(phsLive(S)){ACT.phsNew();toast('عکس خوانده نشد',true)}}
});
// v135.0 خواسته صاحب اپ، جست‌وجوی قبلی بعد از تغییر عکس، دسته یا بستن پنجره نتیجه‌ای ننویسد
async function phsRun(){
  const L=[];phsRows(PHS.f).forEach((r,row)=>r.K.forEach(k=>L.push({...r,row,k})));
  const S=PHS={...PHS,all:L,busy:1,n:0,m:L.length,res:null,missing:0};phsRe();
  let i=0;
  const step=async()=>{while(i<L.length&&phsLive(S)){
    const x=L[i++];
    try{
      let d=await phdGet(x.k);
      if(!d&&phsLive(S)){const src=await imgGet(x.k);if(src&&phsLive(S)){d=await phdMake(src);if(d)phdPut(x.k,d)}}
      x.d=d
    }catch(_){x.d=null}
    if(!phsLive(S))return;
    if(!x.d)S.missing++;
    S.n++;
    const b=$('sheet').querySelector('.phsq progress');
    if(b){b.value=S.n;b.previousElementSibling.textContent=phsProgress(S)}
    if(S.n%20===0)await new Promise(r=>setTimeout(r,0))
  }};
  await Promise.all([step(),step(),step()]);if(!phsLive(S))return;S.busy=0;phsRank()
}
/* رتبه: شباهت تصویر؛ با وزن، نزدیکی وزن (۳٪ یا ۰٫۰۵ گرم) بیشترین سهم را دارد. هر ردیف یک بار (بهترین عکسش) */
function phsRank(){const S=PHS;if(!S||!S.all)return;const qw=parseFloat(toEn(S.w||''))||0,best=new Map();
  for(const x of S.all){if(!x.d)continue;const v=phdSim(S.qd,x.d);let sc=v;if(qw&&x.w&&x.u==='گرم'){const tol=Math.max(.05,qw*.03),wf=Math.exp(-Math.abs(x.w-qw)/tol);sc=.55*wf+.45*v}const id=x.row;const o=best.get(id);if(!o||o.sc<sc)best.set(id,{...x,sc})}
  S.res=[...best.values()].sort((a,b)=>b.sc-a.sc).filter(r=>r.sc>=.35).slice(0,30);phsRe()}
