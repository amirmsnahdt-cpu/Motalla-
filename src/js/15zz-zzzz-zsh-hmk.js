/* ============ v127.0 سند همکار ============
   صاحب اپ (هشت عکس از سند «دریافت» یک همکار و فاکتور کاغذی همان همکار):
   «وزن خالص طلای ۷۵۰ تحویل گرفته‌شده بدون درصد را هم در سند دریافت و پرداخت داشته باشم؛ عکس فاکتوری که از همکار گرفتم در قسمتی از همین سند
    بخورد؛ کالای تازه‌ای که عکسش را روی ترازو گرفتم، آخر کار همان عکس را برای تأیید نشان بده یا بگو دوباره بگیرم؛ و از روی عکس فاکتور همکار
    ردیف‌ها را برای ما بزند». (اجرت = فی خرید در 15zz-stock و ماشین‌حساب وزن در 15zz-zzzt.)
   ۱) وزن خالص ۷۵۰: ردیف دریافت/پرداخت طلا با اجرت یا سود → زیر نام «خالص n گرم ۷۵۰، اجرت ۵٪»؛ بالای ردیف‌ها جمع خالص و با اجرت.
   ۲) عکس فاکتور طرف حساب: t.fvI / sv.fvI (کلید fv:…)، همان پنجره عکس برنامه (openGal، GAL.k='fv')؛ روی فاکتور چاپ نمی‌شود.
   ۳) خواندن ردیف‌ها: پنجره «ثبت با عکس» همین سند (15zz-zzscan) کارت «فاکتور طرف حساب» دارد. عکس روی همین گوشی خوانده می‌شود:
      خط‌یاب (oclPage) هر خط را جدا و صاف می‌کند، tesseract صفحه چیده‌شده را می‌خواند، تکه‌های هم‌ردیف (نام و درصد راست، «بد/بس» و وزن چپ) یک ردیف
      می‌شوند، وزن‌ها یک بار دیگر درشت‌تر خوانده می‌شوند و از جمع‌های خود فاکتور («جمع درصدها»، «پرداخت ساخته / بد …») برای انتخاب و بررسی استفاده
      می‌شود. هیچ ردیفی خودکار ثبت نمی‌شود: فهرست با تکه عکس هر ردیف و خانه‌های قابل ویرایش نشان داده می‌شود و «افزودن» ردیف‌های تیک‌خورده را
      به سند اضافه می‌کند («بد» = دریافت از همکار، «بس» = پرداخت به همکار؛ درصد = اجرت ٪؛ کالای بی‌نام در فهرست کالاها ساخته می‌شود).
   ۴) عکس کالای تازه: عکسی که در پنجره «کالای تازه» گرفته شد (GNPH)، در پله آخر همان ردیف به‌جای دوربین برای تأیید نشان داده می‌شود. */

/* ---- ۱) وزن خالص ۷۵۰ ---- */
const n7R=v=>Math.round((+v||0)*1000)/1000;
const n7Of=(x,C)=>{if(!x||x.a!=='gold'||x.pv||!xrAjOn(x))return null;const c=C||xrCalc(x,(typeof sv!=='undefined'&&sv&&sv.rate)||0);if(c.q0==null)return null;
  const a=(+c.ajg||0)+(+c.prg||0);return {q0:n7R(c.q0),a:n7R(a),q:n7R(+c.q0+a)}};
const n7H=(x,C)=>{const z=n7Of(x,C);if(!z||!(z.a>0))return '';return ` <i class="pyat n7" title="وزن خالص ۷۵۰ بدون اجرت و سود">خالص ${wFmt(z.q0)}</i>`};
/* جمع دریافت/تحویل طلای سند: خالص ۷۵۰ (بدون درصد) و با اجرت و سود؛ فقط وقتی دست‌کم یک ردیف اجرت یا سود دارد. cf(x) → {q0,q} */
function n7SumH(L,cf){const S={in:{a:0,b:0,n:0,j:0},out:{a:0,b:0,n:0,j:0}};
  (L||[]).forEach(x=>{if(!x||x.a!=='gold'||x.pul||x.pv||x.cat==='مانده قبلی'||!S[x.t])return;const c=cf(x)||{},q=Math.abs(+c.q||0),q0=c.q0!=null?+c.q0:q,s=S[x.t];s.a+=q0;s.b+=q;s.n++;if(q-q0>.0005)s.j++});
  const K=['in','out'].filter(k=>S[k].j&&S[k].n>1);if(!K.length)return '';
  /* v127.2 (صاحب اپ: «باید آیکون کوچک باشد که فضای زیادی نگیرد»): یک چیپ کوچک در نوار ابزار سند؛ زدن = جزئیات */
  return K.map(k=>{const s=S[k],t=(k==='in'?'دریافت طلا':'تحویل طلا')+'، خالص ۷۵۰: '+wFmt(n7R(s.a))+' گرم؛ با اجرت و سود '+wFmt(n7R(s.b))+' گرم، '+toFa(s.n)+' ردیف';return `<button type="button" class="dtk n7 ${k}" data-act="n7Tip" data-t="${esc(t)}" aria-label="${esc(t)}"><i>${ic(k==='in'?'dIn':'coin')}</i><span>خالص <b>${wFmt(n7R(s.a))}</b> گ</span></button>`}).join('')}
ACT.n7Tip=d=>toast(d.t||'');
/* نوار ابزار سند: چیپ‌های کوچک کنار هم (خالص ۷۵۰، فاکتور طرف حساب) زیر «ردیف‌های سند» */
const dtbH=(...P)=>{const h=P.filter(Boolean).join('');return h?`<div class="dtb">${h}</div>`:''};
const n7Sv=()=>n7SumH(sv.xr,x=>{const C=xrCalc(x,sv.rate);return {q:C.e,q0:C.q0}});
const n7Iv=t=>n7SumH(t.xr,x=>({q:+x.e||0,q0:x.q0!=null?+x.q0:null}));

/* ---- ۲) عکس فاکتور طرف حساب ---- */
const fvPhK=t=>Array.isArray(t&&t.fvI)?t.fvI.filter(Boolean):[];
const fvCan=()=>isAdmin()||can('docEd')||can('doc');
function fvGalCtx(){const G=GAL||{};
  if(G.w==='s'){if(!sv)return null;const c=svCu();return{keys:fvPhK(sv),ed:true,pre:'fv',set:K=>{sv.fvI=K;svKeep();if(cur==='sell')setTimeout(()=>{try{svRe()}catch(_){}},0)},meta:{name:'فاکتور طرف حساب'+(c?'، '+cuName(c):''),holder:'',amount:0,tn:'',src:'',date:sv.date,kind:'row'}}}
  const c=custs.find(z=>String(z.id)===String(G.cu)),t=c&&(c.txs||[]).find(z=>String(z.id)===String(G.tx)&&!z.del);if(!t)return null;
  return{keys:fvPhK(t),ed:fvCan(),pre:'fv',set:K=>{t.fvI=K;saveCu();memoClear();setTimeout(render,0)},meta:{name:'فاکتور طرف حساب، '+cuName(c)+'، سند '+toFa(t.no||''),holder:'',amount:0,tn:'',src:'',date:t.date,kind:'row'}}}
const fvRef=(w,cu,tx)=>esc(JSON.stringify(w==='s'?{k:'fv',w:'s'}:{k:'fv',cu,tx}));
const fvStripH=(K,ref)=>`<button type="button" class="dtk fv${K.length?' has':''}" data-act="fvGal" data-ref="${ref}" aria-label="فاکتور طرف حساب${K.length?'، '+toFa(K.length)+' عکس':'؛ افزودن عکس'}">${K.length?`<span class="dtth"><img data-ik="${esc(K[0])}" alt=""></span>`:`<i>${ic('inv')}</i>`}<span>فاکتور همکار</span>${K.length?`<em>${toFa(K.length)}</em>`:`<em class="pl">+</em>`}</button>`;
const fvSvH=()=>{const K=fvPhK(sv),c=svCu();return K.length||(c&&c.grp==='همکار')?fvStripH(K,fvRef('s')):''};
const fvIvH=(c,t)=>{const K=fvPhK(t);return K.length||(c&&c.grp==='همکار'&&!t.del&&fvCan())?fvStripH(K,fvRef('v',c.id,t.id)):''};
ACT.fvGal=d=>{let r=null;try{r=JSON.parse(d.ref)}catch(_){}if(r){if(r.w==='s')try{qaRead()}catch(_){}openGal(r)}};

/* ---- ۳) خواندن ردیف‌ها از عکس فاکتور ---- */
const fvIn=()=>picCam()?`<label class="scbt">${ic('cam')}<span>دوربین</span><input type="file" accept="image/*" capture="environment" data-fv="1"></label><label class="scbt g">${ic('gal')}<span>گالری</span><input type="file" accept="image/*" data-fv="1"></label>`
  :`<label class="scbt">${ic('cam')}<span>گرفتن یا انتخاب عکس</span><input type="file" accept="image/*" data-fv="1"></label>`;
const fvCardH=()=>`<div class="sct f"><i>${ic('inv')}</i><span><b>فاکتور همکار</b><small>عکس روی سند می‌ماند، ردیف‌ها خوانده می‌شود</small></span><div class="scbs">${fvIn()}</div></div>`;
/* رقم: جفت هم‌ارزش عربی/فارسی پشت‌سرهم (٩۹) یک رقم است؛ بعد همه رقم‌ها لاتین */
const fvDig=s=>toEn(String(s||'').replace(/[‎‏‪-‮]/g,'').replace(/([٠-٩])([۰-۹])|([۰-۹])([٠-٩])/g,(m,a,b,c,d)=>{const x=a||c,y=b||d,v=ch=>{const k=ch.charCodeAt(0);return k>=0x6F0?k-0x6F0:k-0x660};return v(x)===v(y)?y:m}));
/* وزن «۵۲/۴۹۰»: ممیز «/»؛ سه رقم اعشار. رقم اضافه (۸۱۷۰، ۷۱۷۰) → اول بی «۱»، بعد بی هر رقم؛ دو رقم (جمع‌ها) → با صفر */
function fvWc(I,D){const v=d=>n7R(+I+(+('0.'+d)));if(D.length===3)return [v(D)];if(D.length===2)return [v(D+'0')];if(D.length!==4)return [];
  const L=[];for(let i=0;i<4;i++)if(D[i]==='1')L.push(D.slice(0,i)+D.slice(i+1));for(let i=1;i<4;i++)if(D[i]===D[i-1])L.push(D.slice(0,i)+D.slice(i+1));for(let i=0;i<4;i++)L.push(D.slice(0,i)+D.slice(i+1));
  return [...new Set(L.map(v))]}
const fvWts=t=>{const s=fvDig(t).replace(/\([^)]*\)/g,' '),R=[];let m;const re=/(\d{1,4})\s*[\/\\]\s*(\d{2,4})(?!\d)/g;while((m=re.exec(s)))R.push({I:m[1],D:m[2],x:fvWc(m[1],m[2])});return R};
const fvSideOf=t=>{const s=' '+String(t||'').replace(/[‎‏_]/g,' ')+' ';return /[\s\d](بس|يس|پس)[\s\d]/.test(s)?'out':/[\s\d](بد|ید|بذ|بل|یذ)[\s\d]/.test(s)?'in':''};
/* درصد «(۲/۵۰ درصد)»: «۲۰/ ۳» (ترتیب برعکس عدد لاتین در متن راست‌به‌چپ) = ۳٫۲۰؛ «۶۱۵۰» (ممیز خوانده‌شده «۱») = ۶٫۵۰ */
function fvPct(t){const s=fvDig(t),m=s.match(/\(\s*([\d\s\/\\.]*?)\s*(?:در\s*ص\s*د|درصد|درصت|در\s*صت|د\s*رصد)/);if(!m)return null;const r=m[1].replace(/\s+/g,'');if(!r)return null;
  let a,b,mm=r.match(/^(\d+)[\/\\.](\d+)$/);if(mm){a=mm[1];b=mm[2];if(a.length>=2&&b.length===1)[a,b]=[b,a];if(b.length===3&&b[0]==='1')b=b.slice(1)}
  else{if(!/^\d+$/.test(r))return null;if(r.length<=2&&+r<=30){a=r;b=''}else if(r.length>=3&&r[1]==='1'){a=r[0];b=r.slice(2)}else if(r.length===3){a=r[0];b=r.slice(1)}else return null}
  const v=+(a+(b?'.'+b:''));return v>0&&v<=40?Math.round(v*100)/100:null}
const fvAy=t=>{const m=fvDig(t).replace(/\([^)]*\)/g,' ').match(/(?:^|\s)(\d{3})(?=\s|$)/g);if(!m)return 0;const v=m.map(x=>+x.trim()).find(v=>v>=600&&v<=1000);return v||0};
/* نام: پیش از پرانتز درصد؛ حروف لاتین، علامت‌ها و رقم‌ها برداشته می‌شوند */
const fvName=t=>{let s=String(t||'').replace(/[‎‏‪-‮]/g,'');const i=s.search(/\(\s*[\d۰-۹٠-٩\s\/\\.]*(در\s*ص|درصد)/);if(i>=0)s=s.slice(0,i);
  return clean((' '+s+' ').replace(/[A-Za-z|!»«“”"'`~؛;:=_*#@^%&?<>{}\[\]\\]/g,' ').replace(/[\d۰-۹٠-٩\/.,،]+/g,' ').replace(/[()]/g,' ').replace(/\s+/g,' ').replace(/(^|\s)(بد|بس|ید|بل|بذ|یس)(?=\s|$)/g,' ')).replace(/^(و|ه|ی|ا)\s+/,'').trim()};
const fvNz=s=>smN(s).replace(/آ/g,'ا').replace(/\s+/g,' ').trim();
/* کالای هم‌نام در فهرست کالاها: یکی بودن یا ≥۷۵٪ واژه‌های یکسان (یک حرف اختلاف در واژه‌های بلند) */
function fvGoods(n){const N=fvNz(n);if(N.length<2)return [];const W=N.split(' ').filter(w=>w.length>1),R=[];
  for(const g of goodsList()){const gN=fvNz(g);if(gN===N){R.push({g,sc:2});continue}const gw=gN.split(' ').filter(w=>w.length>1);if(!gw.length||!W.length)continue;
    const hit=W.filter(w=>gw.some(v=>v===w||(w.length>=4&&v.length>=4&&smDist(w,v,1)<=1))).length,sc=hit/Math.max(W.length,gw.length);if(sc>=.4)R.push({g,sc,o:hit/W.length*.6+hit/gw.length*.4})}
  return R.sort((a,b)=>b.sc-a.sc||b.o-a.o)}
const fvGood=n=>{const L=fvGoods(n);return L.length&&L[0].sc>=.75?L[0].g:''};
async function fvCanvas(src){const im=new Image();im.src=src;await im.decode();const s=Math.min(1,2600/Math.max(im.naturalWidth,im.naturalHeight)),cv=document.createElement('canvas');cv.width=Math.max(8,Math.round(im.naturalWidth*s));cv.height=Math.max(8,Math.round(im.naturalHeight*s));
  cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);return cv}
const fvYield=()=>new Promise(r=>setTimeout(r,30));
/* تکه‌های خط (crop) → ردیف‌ها: هم‌ارتفاع در عکس (key نزدیک) یک ردیف؛ ترتیب راست به چپ */
function fvGroups(P,texts){const C=P.crops.map((c,i)=>({i,l:c.l,c:c.c,y:c.y,t:texts[i]||''}));C.sort((a,b)=>a.l.key-b.l.key);const G=[];
  for(const c of C){const g=G[G.length-1];if(g&&Math.abs(c.l.key-g.k)<Math.max(g.h,c.l.h)*.6){g.C.push(c);g.h=Math.max(g.h,c.l.h)}else G.push({k:c.l.key,h:c.l.h,C:[c]})}
  G.forEach(g=>{const rtl=(g.C[0].l.ux||1)>0;g.C.sort((a,b)=>rtl?b.l.along-a.l.along:a.l.along-b.l.along)});return G}
const fvLines=(R,ys,cs)=>{const T=cs.map(()=>'');for(const l of (R&&R.lines)||[]){const yc=(l.y0+l.y1)/2;const j=ys.findIndex((y,j)=>yc>=y-4&&yc<=y+cs[j].height+4);if(j>=0)T[j]+=(T[j]?' ':'')+l.t}return T};
/* تصویر یک ردیف: تکه‌ها کنار هم، راست به چپ */
function fvImg(g){const T=g.C.map(c=>c.c),h=Math.max(...T.map(c=>c.height)),gap=18,w=T.reduce((s,c)=>s+c.width,0)+gap*(T.length-1);const k=Math.min(1,900/w),cv=document.createElement('canvas');cv.width=Math.max(8,Math.round(w*k));cv.height=Math.max(8,Math.round(h*k));
  const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);let p=w;T.forEach(c=>{p-=c.width;x.drawImage(c,p*k,(h-c.height)/2*k,c.width*k,c.height*k);p-=gap});return cv.toDataURL('image/jpeg',.72)}
async function fvRead(src,prog){const cv=await fvCanvas(src);prog('خط‌های فاکتور پیدا می‌شود…');await fvYield();
  const W=await ocrWorker();let best=null;
  for(const fl of [0,1]){const P=oclPage(fl?oclFlip(cv):cv,{cap:90,max:1500,T:34});if(!P.crops.length)continue;const src2=fl?oclFlip(cv):cv;
    prog(fl?'عکس برعکس بود؛ دوباره خوانده می‌شود…':'نوشته‌های فاکتور خوانده می‌شود…');const R=await ocrRec(W,P.page,6,{lines:1});
    const G=fvGroups(P,fvLines(R,P.crops.map(c=>c.y),P.crops.map(c=>c.c)));
    /* بار دوم: فقط تکه‌های وزن، درشت‌تر */
    const wc=[];G.forEach(g=>g.C.forEach((c,j)=>{if((j>0||g.C.length===1)&&(fvWts(c.t).length||fvSideOf(c.t)))wc.push(c)}));
    if(wc.length){prog('وزن‌ها یک بار دیگر خوانده می‌شود…');try{const cs=wc.map(c=>oclCrop(src2,c.l,P.k,46).c),S=oclStack(cs,46),R2=await ocrRec(W,S.page,6,{lines:1}),T2=fvLines(R2,S.ys,cs);wc.forEach((c,j)=>{c.t2=T2[j]})}catch(_){}}
    const out=fvParse(G);if(!best||out.rows.length>best.rows.length)best=out;if(out.rows.length>=2)break}
  return best||{rows:[],chk:{}}}
function fvParse(G){const rows=[],chk={};
  G.forEach(g=>{const N=g.C[0],L=g.C.length>1?g.C.slice(1):g.C,nt=g.C.length>1?N.t:'',all=g.C.map(c=>c.t+' '+(c.t2||'')).join('  ');
    const W1=[],W2=[];L.forEach(c=>{W1.push(...fvWts(c.t));if(c.t2!=null)W2.push(...fvWts(c.t2))});const sd=fvSideOf(L.map(c=>c.t+' '+(c.t2||'')).join(' '))||'';
    const nm=fvName(nt||N.t),nmR=String(nt||N.t);
    if(/مانده|جمع\s*سند|شنبه|\d{4}\s*\/\s*\d{1,2}\s*\/\s*\d{1,2}|:\d\d\s*:|فاکتور\s*فروش|فاکنور/.test(fvDig(all)))return;
    const pick=()=>{const a=W2[W2.length-1]||W1[W1.length-1],b=W1[W1.length-1];return a?a.x:b?b.x:[]};
    if(/درصد\s*ها|درصدها|\d\s*مورد|مورد\s*$/.test(nmR)&&!/\(/.test(nmR)){const x=pick();if(x.length)chk.p=x[0];return}
    if(/ساخته|ساحته/.test(nmR)||(/آبشده|ابشده|بشده/.test(nmR)&&!/حواله|\(/.test(nmR)&&!fvPct(nmR))){const x=pick();if(x.length)chk.t=x[0];return}
    if(!W1.length&&!W2.length){if(nm.length>=3&&fvPct(nmR)!=null)rows.push({n:nm,p:fvPct(nmR),w:'',sd:sd||'in',ay:fvAy(all)||750,on:0,img:fvImg(g),wr:1});return}
    if(nm.length<2)return;
    /* دو خواندن: یکی بودن = مطمئن؛ وگرنه نامزدها برای جمع فاکتور */
    const a=W1.length?W1[W1.length-1].x:[],b=W2.length?W2[W2.length-1].x:[];let x=[],sure=0;
    if(a.length===1&&b.length===1&&a[0]===b[0]){x=a;sure=1}else{const both=a.filter(v=>b.includes(v));x=[...new Set([...both,...(b.length===1?b:[]),...(a.length===1?a:[]),...b,...a])];sure=both.length===1&&(a.length===1||b.length===1)?1:0}
    if(!x.length)return;const p=fvPct(nmR);
    rows.push({n:nm,p:p==null?'':p,w:x[0],x,sd:sd||'in',ay:fvAy(all)||750,on:x[0]>0?1:0,img:fvImg(g),wr:sure&&p!=null?0:1})});
  /* سطر جمع کل («پرداخت ساخته … بد ۳۸۲/۹۴»): ردیف بی‌درصد «بد» که یکی از عددهایش ≈ جمع وزن‌ها + جمع درصدها */
  if(!(chk.t>0)){const P=rows.filter(r=>r.p!==''&&r.sd==='in'&&r.x),Sw=P.reduce((s,r)=>s+(+r.w||0),0),Sp=chk.p>0?chk.p:P.reduce((s,r)=>s+(+r.w||0)*(+r.p||0)/100,0);
    let bi=-1,bv=0,bd=1.5;rows.forEach((r,i)=>{if(r.p!==''||r.sd!=='in'||!r.x)return;r.x.forEach(v=>{const d=Math.abs(v-(Sw+Sp));if(d<bd){bd=d;bi=i;bv=v}})});if(bi>=0&&P.length>=2){chk.t=bv;rows.splice(bi,1)}}
  fvSolve(rows,chk);
  /* جمع فاکتور تأیید کرد: نامزدهای دیگر وزن لازم نیست */{const I=rows.filter(r=>r.sd==='in'&&r.on),W=I.reduce((s,r)=>s+(+r.w||0),0),P=I.reduce((s,r)=>s+(+r.w||0)*(+r.p||0)/100,0);if(chk.t>0&&Math.abs(W+(chk.p>0?chk.p:P)-chk.t)<=.011&&(!(chk.p>0)||Math.abs(P-chk.p)<=.03))I.forEach(r=>{if(r.p!==''){r.wr=0;r.x=[r.w]}})}
  return {rows,chk}}
/* جمع‌های خود فاکتور: chk.t = کل با درصد، chk.p = جمع درصدها (گرم)؛ ردیف‌های «بد» با نامزد چندگانه به‌گونه‌ای انتخاب می‌شوند که با جمع بخواند */
function fvSolve(R,K){const I=R.filter(r=>r.sd==='in'&&r.x&&r.x.length);if(!(K.t>0))return;const tgt=K.p>0?K.t-K.p:null;
  const f=r=>1+(+r.p||0)/100,sum=()=>I.reduce((s,r)=>s+(+r.w||0)*(tgt!=null?1:f(r)),0),goal=tgt!=null?tgt:K.t;
  const M=I.filter(r=>r.x.length>1).slice(0,10);let bestD=Math.abs(sum()-goal),bestV=M.map(r=>r.w);
  const rec=i=>{if(i===M.length){const d=Math.abs(sum()-goal);if(d<bestD-1e-9){bestD=d;bestV=M.map(r=>r.w)}return}for(const v of M[i].x.slice(0,4)){M[i].w=v;rec(i+1)}};
  if(M.length&&M.length<=8)rec(0);M.forEach((r,i)=>{r.w=bestV[i]})}
/* بررسی با جمع فاکتور (برای کارت بالای فهرست؛ با هر ویرایش تازه می‌شود) */
function fvCheck(){const S=SCN,R=(S&&S.R&&S.R.rows)||[],K=(S&&S.R&&S.R.chk)||{},I=R.filter(r=>r.on&&r.sd==='in');const W=n7R(I.reduce((s,r)=>s+(+r.w||0),0)),P=n7R(I.reduce((s,r)=>s+(+r.w||0)*(+r.p||0)/100,0));
  if(!(K.t>0))return {k:'n',W,P};const tgt=K.p>0?K.t-K.p:K.t-P,d=n7R(W-tgt),dp=K.p>0?n7R(P-K.p):0,ok=Math.abs(d)<=.011&&Math.abs(dp)<=.03;return {k:ok?'ok':'w',W,P,d,dp,K}}
function fvChkH(){const c=fvCheck();
  if(c.k==='ok')return `<div class="fvk ok" id="fvK"><i>${ic('check')}</i><span><b>جمع ردیف‌ها با جمع خود فاکتور یکی است</b><small>وزن ${wFmt(c.W)} گرم، مثل فاکتور. ${c.K.p&&Math.abs(c.dp)>.0005?'درصدها در فاکتور '+wFmt(c.K.p)+' و این‌جا '+wFmt(c.P)+' گرم ('+wFmt(Math.abs(c.dp))+' گرم از گرد کردن هر ردیف)':'درصدها '+wFmt(c.P)+' گرم'}</small></span></div>`;
  if(c.k==='w')return `<div class="fvk w" id="fvK"><i>${ic('info')}</i><span><b>جمع ردیف‌ها با فاکتور ${wFmt(Math.abs(c.d)||Math.abs(c.dp))} گرم فرق دارد</b><small>فاکتور ${wFmt(c.K.t)}${c.K.p?'، درصدها '+wFmt(c.K.p):''}؛ این‌جا وزن ${wFmt(c.W)} + درصد ${wFmt(c.P)}. ردیف‌های زرد را با عکس مقایسه کنید</small></span></div>`;
  return `<div class="fvk n" id="fvK"><i>${ic('info')}</i><span><b>جمع فاکتور خوانده نشد</b><small>هر ردیف را با تکه عکس بالایش مقایسه کنید؛ جمع این‌جا ${wFmt(c.W)} + درصد ${wFmt(c.P)} گرم</small></span></div>`}
const fvGoodTx=(r,i)=>{if(r.sd==='out')return 'پرداخت طلا'+(/ابشده|آبشده/.test(r.n)?'، آبشده':'');const L=fvGoods(r.n),g=L.length&&L[0].sc>=.75?L[0].g:'';if(g)return `${ic('check')}<span>کالای «${esc(g)}»</span>`;
  const near=L.slice().sort((a,b)=>b.o-a.o).slice(0,3);return `<span>${r.n?'کالای تازه «'+esc(r.n)+'» ساخته می‌شود':'نام را بنویسید'}</span>${near.length?`<span class="fvgn"><small>یا:</small>${near.map(z=>`<button type="button" data-act="fvGd" data-i="${i}" data-v="${esc(z.g)}">${esc(z.g)}</button>`).join('')}</span>`:''}`};
function fvRowH(r,i){const f=(k,l,v,m)=>`<label><small>${l}</small><input data-f="${k}" inputmode="${m||'decimal'}" dir="ltr" autocomplete="off" value="${esc(v===''||v==null?'':toFa(String(v)))}"></label>`;
  return `<div class="fvr${r.on?' on':''}${r.wr?' wr':''}" data-i="${i}" style="--i:${Math.min(i,12)}"><div class="fvr1"><button type="button" class="fvck" data-act="fvT" data-i="${i}" aria-pressed="${r.on?'true':'false'}">${ic('check')}</button>
    <input class="fvn" data-f="n" value="${esc(r.n)}" autocomplete="off" placeholder="نام کالا"><button type="button" class="fvsd ${r.sd}" data-act="fvSd" data-i="${i}">${r.sd==='out'?'پرداخت':'دریافت'}</button></div>
    ${r.img?`<img class="fvim" src="${r.img}" alt="">`:''}
    <div class="fvr3">${f('w','وزن · گرم',r.w)}${f('p','اجرت ٪',r.p)}${f('ay','عیار',r.ay,'numeric')}</div>
    ${r.x&&r.x.length>1?`<div class="fvx"><small>شاید:</small>${r.x.slice(0,4).map(v=>`<button type="button" class="${v===+r.w?'on':''}" data-act="fvW" data-i="${i}" data-v="${v}">${wFmt(v)}</button>`).join('')}</div>`:''}
    <div class="fvg" id="fvG${i}">${fvGoodTx(r,i)}</div></div>`}
function fvHTML(){const S=SCN;
  if(S.st==='fvb')return scHead('فاکتور طرف حساب','در حال خواندن…')+`<div class="scw"><div class="scim bz"><img src="${S.img}" alt=""><i class="scln"></i></div><div class="scbz"><span class="scsp"></span><b id="fvPg">${esc(S.pg||'نوشته‌های فاکتور خوانده می‌شود…')}</b><small>فقط روی همین گوشی؛ چند ثانیه تا نیم دقیقه</small></div></div>`;
  const R=(S.R&&S.R.rows)||[],n=R.filter(r=>r.on&&+r.w>0).length;
  if(!R.length)return scHead('فاکتور طرف حساب','ردیفی خوانده نشد')+`<div class="scw"><div class="scim"><img src="${S.img}" alt=""></div><p class="scnt">${ic('info')}<span>ردیفی پیدا نشد. عکس را از روبه‌رو، صاف و با نور کافی بگیرید تا همه خط‌ها خوانا باشد. عکس روی سند ماند.</span></p><button class="lnk" data-act="scBack">عکس دیگر</button></div>`;
  return scHead('ردیف‌های فاکتور',`${toFa(R.length)} ردیف؛ با تکه عکس مقایسه کنید`)+`<div class="scw fvw">${fvChkH()}<div class="fvl">${R.map(fvRowH).join('')}</div>
    <p class="scnt">${ic('padlock')}<span>عکس فاکتور روی همین سند ماند. «بد» = دریافت از همکار، «بس» = پرداخت به همکار؛ درصد = اجرت همان ردیف و فی خرید.</span></p>
    <button class="xgo" data-act="fvAdd" id="fvGo">${ic('check')} افزودن ${toFa(n)} ردیف</button><button class="lnk" data-act="scBack">عکس دیگر</button></div>`}
function fvPaint(i){const k=$('fvK');if(k)k.outerHTML=fvChkH();const R=(SCN&&SCN.R&&SCN.R.rows)||[],n=R.filter(r=>r.on&&+r.w>0).length,b=$('fvGo');if(b)b.innerHTML=ic('check')+' افزودن '+toFa(n)+' ردیف';
  if(i!=null){const g=$('fvG'+i);if(g&&R[i])g.innerHTML=fvGoodTx(R[i],i)}}
ACT.fvGd=d=>{const r=SCN&&SCN.R&&SCN.R.rows[+d.i];if(!r)return;r.n=d.v;const I=document.querySelector(`#sheet .fvr[data-i="${+d.i}"] .fvn`);if(I)I.value=d.v;fvPaint(+d.i)};
ACT.fvT=d=>{const r=SCN&&SCN.R&&SCN.R.rows[+d.i];if(!r)return;r.on=r.on?0:1;const e=document.querySelector(`#sheet .fvr[data-i="${+d.i}"]`);if(e){e.classList.toggle('on',!!r.on);const b=e.querySelector('.fvck');if(b)b.setAttribute('aria-pressed',r.on?'true':'false')}fvPaint()};
ACT.fvSd=d=>{const r=SCN&&SCN.R&&SCN.R.rows[+d.i];if(!r)return;r.sd=r.sd==='out'?'in':'out';const b=document.querySelector(`#sheet .fvr[data-i="${+d.i}"] .fvsd`);if(b){b.className='fvsd '+r.sd;b.textContent=r.sd==='out'?'پرداخت':'دریافت'}fvPaint(+d.i)};
ACT.fvW=d=>{const r=SCN&&SCN.R&&SCN.R.rows[+d.i];if(!r)return;r.w=+d.v;const e=document.querySelector(`#sheet .fvr[data-i="${+d.i}"]`);if(e){const I=e.querySelector('input[data-f="w"]');if(I)I.value=toFa(String(r.w));e.querySelectorAll('.fvx button').forEach(b=>b.classList.toggle('on',+b.dataset.v===r.w))}fvPaint()};
document.addEventListener('input',e=>{const I=e.target,w=I&&I.closest&&I.closest('#sheet .fvr');if(!w||!SCN||!SCN.R)return;const r=SCN.R.rows[+w.dataset.i],k=I.dataset.f;if(!r||!k)return;
  if(k==='n')r.n=I.value;else{const v=decIn(toEn(I.value).replace(/[٫\/]/g,'.').replace(/[^\d.]/g,''));if(I.value!==toFa(v))I.value=toFa(v);r[k]=k==='ay'?(+v||''):v}
  if(k==='w'){w.querySelectorAll('.fvx button').forEach(b=>b.classList.toggle('on',+b.dataset.v===+r.w))}fvPaint(+w.dataset.i)});
ACT.fvAdd=()=>{const S=SCN;if(!S||!S.R||!sv)return;const R=S.R.rows.filter(r=>r.on&&+r.w>0);if(!R.length){toast('ردیفی تیک نخورده یا وزن ندارد',true);return}
  const bad=R.find(r=>r.sd==='in'&&!clean(r.n||''));if(bad){toast('نام کالای همه ردیف‌های دریافت را بنویسید',true);return}
  const bd=R.find(r=>!(+r.ay>=300&&+r.ay<=1000));if(bd){toast('عیار «'+(bd.n||'ردیف')+'» درست نیست',true);return}
  let nw=0;R.forEach(r=>{const nm=clean(r.n||''),g=r.sd==='in'?(fvGood(nm)||nm):'',ab=/ابشده|آبشده/.test(nm);
    if(r.sd==='in'&&!goodsList().includes(g)){const c=cfgRec(1);c.gk={...(c.gk||{}),[g]:'ساخته'};addGoods(g);nw++}
    const o={t:r.sd,a:'gold',pul:false,w:n7R(+r.w),q:0,ay:+r.ay||750,pg:0,pgM:false,cat:r.sd==='in'?g:(ab?'آبشده':'متفرقه')};
    if(r.sd==='out'&&nm)o.ds=nm;if(+r.p>0)o.ajP=Math.round(+r.p*100)/100;/* v131.0 اجرت فاکتور همکار فی خرید نیست */if(abIn(o))o.pid='P'+(nid++);
    sv.xr.push(o)});
  if(nw)saveCu();svKeep();const n=R.length;SCN=null;closeSheet();setTimeout(()=>{try{if(cur==='sell')svRe();else render()}catch(_){render()}},60);
  toast(toFa(n)+' ردیف از فاکتور به سند اضافه شد'+(nw?'، '+toFa(nw)+' کالای تازه':''))};
document.addEventListener('change',async ev=>{const t=ev.target;if(!t||!t.dataset||t.dataset.fv==null)return;const f=(t.files||[])[0];t.value='';if(!f||!SCN||!sv)return;
  let d='';try{d=await shrink(f)}catch(_){toast('این عکس باز نشد؛ عکس دیگری انتخاب کنید',true);return}
  const k=newImgKey('fv');if(await imgPut(k,d)){sv.fvI=[...fvPhK(sv),k];svKeep()}
  const url=URL.createObjectURL(f),tok={st:'fvb',doc:true,img:d,pg:''};SCN=tok;scRe();
  const prog=s=>{if(SCN!==tok)return;tok.pg=s;const e=$('fvPg');if(e)e.textContent=s};
  let R=null;try{R=await fvRead(url,prog)}catch(e){R={rows:[],chk:{}}}finally{URL.revokeObjectURL(url)}
  if(SCN!==tok)return;SCN={st:'fv',doc:true,img:d,R};scRe();if(cur==='sell')setTimeout(()=>{try{svRe()}catch(_){}},0)});

/* ---- ۴) عکس کالای تازه = عکس تأیید ردیف ---- */
let GNPH=null;
const gnphFor=o=>{if(!GNPH||Date.now()-GNPH.at>3*3600e3||!o)return null;const k=o.cat||o.k;return k&&nzName(k)===nzName(GNPH.k)&&!xrPh(o).length?GNPH:null};
const gnphBtn=(ed,gp)=>`<button type="button" class="stnx go stcam stgph" data-act="bphUse" aria-label="تأیید عکس و ${ed?'ذخیره':'ثبت'}"><i class="gpt">${gimImg(gp.key)}</i><span>عکس و ${ed?'ذخیره':'ثبت'}</span></button>`;
ACT.bphUse=()=>{if(cur!=='sell'||!sv||!sv.qa)return;const o=bphCur(),gp=gnphFor(o);if(!gp)return;try{stRead()}catch(_){}
  const S=stSteps(),miss=S.findIndex(s=>!stOk(s));if(miss>=0){sv.qa.st=miss;stRe();toast(S[miss].msg||S[miss].lab+' را بزنید',true);return}
  BPHDRY=1;let ok=0;try{stFinish()}catch(_){}finally{ok=BPHDRY===2;BPHDRY=0}if(!ok)return;
  const key=bphKey(o),ref={k:"row",fin:key};
  sheet(`<div class="gph"><div class="sh-h"><div><b>عکس این ردیف</b><small class="shsub">همان عکسی که موقع ساختن «${esc(gp.k)}» گرفتید</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
    <div class="gphi"><img id="gphI" alt=""><span class="scsp"></span></div><div class="gphr"><small>یا عکس دیگری بگیرید</small>${phPair(ref,{multi:false})}</div><button class="xgo" data-act="gphOk">${ic("check")} تأیید و ثبت</button></div>`);
  const i=$('gphI');imgGet(gp.key).then(v=>{if(i?.isConnected&&v){i.src=v;i.parentElement.classList.add('on')}}).catch(()=>{})};
// v135.1 خواسته صاحب اپ، تأیید عکس از فرم بسته‌شده روی ردیف جدید اجرا نشود.
ACT.gphOk=async()=>{const current=docFormGuard(),i=$('gphI'),o=cur==='sell'&&sv&&sv.qa?bphCur():null,gp=gnphFor(o);if(!gp){closeSheet();return}let v=null;try{v=await imgGet(gp.key)}catch(_){}
  if(!current()||!i?.isConnected)return;
  if(!v){toast('عکس کالا پیدا نشد؛ عکس دیگری بگیرید',true);return}const k=newImgKey('xr');if(!(await imgPut(k,v))){toast('حافظه پر است؛ عکس ذخیره نشد',true);return}
  if(!current()||!i.isConnected||o!==bphCur())return;
  o.imgs=[...xrPh(o),k];o.img=o.imgs[0];GNPH=null;svKeep();closeSheet();setTimeout(()=>{if(current()&&o===bphCur())stFinish()},40)};
