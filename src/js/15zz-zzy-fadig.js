/* ===== v110.0 خواننده رقم‌های فارسی رسید (کارتخوان، حواله، واریز) =====
   خواسته صاحب اپ: «عکس رسیدهای کارتخوان درست خوانده نمی‌شود؛ اعداد را نمی‌خواند یا اشتباه می‌خواند».
   علت (آزمایش ۱۸ رسید): موتور tesseract رقم لاتین را خوب می‌خواند (6 از 6) ولی رقم فارسی (۱۲۳) رسید کارتخوان را، به‌خصوص در عکس
   یا عدد درشت و پررنگ، نمی‌شناسد یا رقم‌هایش را جا می‌اندازد. این فایل رقم‌های فارسی/عربی را خودش می‌خواند:
   - سیاه‌وسفید با آستانه محلی، اجزای پیوسته (connected components)، زاویه کجی از روی مرکز اجزا (بی‌چرخاندن عکس)؛
   - خط‌ها از اجزای بلند، اجزای کوچک (صفر فارسی، ویرگول) به نزدیک‌ترین خط؛
   - هر جزء با الگوهای رقم که همین‌جا روی بوم با فونت‌های خود گوشی و وزیرمتن کشیده می‌شوند مقایسه می‌شود (شبکه ۱۲×۱۲ + نسبت ابعاد،
     و در خط: اندازه نسبت به رقم‌های همان خط و جای عمودی — صفر فارسی وسط خط است، ویرگول پایین)؛
   - رقم‌های پشت‌سرهم یک عدد؛ صفر/جداکننده‌های مبهم با قاعده سه‌رقمی حل می‌شوند.
   rcpRead (15zz-zzs2) بعد از tesseract این را صدا می‌زند: عددها به متن اضافه می‌شوند و مبلغ (خط «مبلغ/ریال» در متن tesseract،
   یا عدد سه‌رقمی‌جداشده) اگر پارسر مبلغ مطمئن نداشت جای آن می‌نشیند. همه روی خود گوشی؛ چیزی ذخیره نمی‌شود. */
let FDT=null;
const FDN=12;
const FDV='0123456789';
/* الگوها: هر نویسه با چند فونت (وزیرمتن اپ + فونت‌های خود گوشی) */
function fdTpl(){if(FDT)return FDT;const T=[],S=96,c=document.createElement('canvas');c.width=c.height=S*2;const g=c.getContext('2d',{willReadFrequently:true});
  const F=['400 #px Vazirmatn','700 #px Vazirmatn','900 #px Vazirmatn','#px sans-serif','bold #px sans-serif','#px serif','bold #px serif','#px monospace','bold #px monospace','#px Tahoma','bold #px Tahoma','#px Arial'];
  const CH=[...'۰۱۲۳۴۵۶۷۸۹'].map((ch,i)=>[ch,FDV[i]]).concat([...'٠١٢٣٤٥٦٧٨٩'].map((ch,i)=>[ch,FDV[i]]),[[',',','],['٬',','],['،',','],['.','.'],['٫','.'],['/','/'],[':',':'],['*','*'],['-','-'],['(','x'],[')','x'],['|','x']]);
  for(const f0 of F){const f=f0.replace('#',S);g.font=f;const one=ch=>{g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';g.textBaseline='alphabetic';g.fillText(ch,S*.5,S*1.4);
      const d=g.getImageData(0,0,c.width,c.height).data,W=c.width,H=c.height,B=new Uint8Array(W*H);let x0=W,y0=H,x1=-1,y1=-1;for(let k=0;k<W*H;k++)if(d[k*4]<128){B[k]=1;const x=k%W,y=(k/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
      if(x1<0)return null;return {B,W,x0,y0,w:x1-x0+1,h:y1-y0+1,base:S*1.4}};
    const R=CH.map(([ch,v])=>({v,ch,o:one(ch)})).filter(r=>r.o);
    /* ارتفاع رقم‌های بلند این فونت (۱ تا ۹ فارسی بی ۵) = واحد اندازه */
    const hs=R.filter(r=>'۱۲۳۴۶۷۸۹'.includes(r.ch)).map(r=>r.o.h).sort((a,b)=>a-b),ref=hs[hs.length>>1]||S*.7;
    const bs=R.filter(r=>'۱۲۳۴۶۷۸۹'.includes(r.ch)).map(r=>r.o.y0+r.o.h).sort((a,b)=>a-b),bot=bs[bs.length>>1]||S*1.4;
    for(const r of R){const o=r.o;T.push({v:r.v,ch:r.ch,G:fdGridB(o.B,o.W,o.x0,o.y0,o.w,o.h),ar:Math.log(o.h/o.w),hr:o.h/ref,cy:((o.y0+o.h/2)-(bot-ref))/ref})}}
  FDT=T;return T}
/* شبکه چگالی (جزء در مربع، نسبت ابعاد حفظ) → صاف‌شده و هم‌اندازه */
function fdNorm(G){const N=FDN,O=new Float32Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0,w=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=N||Y>=N)continue;const k=dx||dy?(dx&&dy?.25:.5):1;s+=G[Y*N+X]*k;w+=k}O[y*N+x]=s/w}
  let q=0;for(let i=0;i<O.length;i++)q+=O[i]*O[i];q=Math.sqrt(q)||1;for(let i=0;i<O.length;i++)O[i]/=q;return O}
function fdGridB(B,W,x0,y0,w,h){const s=Math.max(w,h),ox=x0-(s-w)/2,oy=y0-(s-h)/2,G=new Float32Array(FDN*FDN);
  for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){if(!B[y*W+x])continue;G[Math.min(FDN-1,((y-oy)/s*FDN)|0)*FDN+Math.min(FDN-1,((x-ox)/s*FDN)|0)]++}return fdNorm(G)}
function fdGridL(L,W,id,x0,y0,w,h){const s=Math.max(w,h),ox=x0-(s-w)/2,oy=y0-(s-h)/2,G=new Float32Array(FDN*FDN);
  for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){if(L[y*W+x]!==id)continue;G[Math.min(FDN-1,((y-oy)/s*FDN)|0)*FDN+Math.min(FDN-1,((x-ox)/s*FDN)|0)]++}return fdNorm(G)}
/* نزدیک‌ترین الگو؛ z=اطلاعات خط (hr, cy) اگر هست */
function fdBest(G,ar,z,only){const T=fdTpl(),best={};for(const t of T){if(only&&!only.includes(t.v))continue;let d=0;for(let i=0;i<G.length;i++){const e=G[i]-t.G[i];d+=e*e}d+=.35*(ar-t.ar)*(ar-t.ar);
    if(z){d+=.9*(z.hr-t.hr)*(z.hr-t.hr)+.9*(z.cy-t.cy)*(z.cy-t.cy)}if(!(t.v in best)||d<best[t.v])best[t.v]=d}
  const L=Object.entries(best).sort((a,b)=>a[1]-b[1]);return {v:L[0][0],d:L[0][1],d2:L[1]?L[1][1]:9,all:best}}
/* بوم → سیاه‌وسفید (نوشته=۱) با آستانه محلی */
function fdBin(cv){const W0=cv.width,H0=cv.height,long=Math.max(W0,H0),k=long>2200?2200/long:long<1400?Math.min(2.2,1400/long):1,W=Math.round(W0*k),H=Math.round(H0*k),c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high';g.drawImage(cv,0,0,W,H);const p=g.getImageData(0,0,W,H).data,n=W*H,Y=new Float32Array(n);let sm=0;
  for(let i=0,j=0;j<n;i+=4,j++){Y[j]=(p[i]*299+p[i+1]*587+p[i+2]*114)/1000;sm+=Y[j]}if(sm/n<105)for(let j=0;j<n;j++)Y[j]=255-Y[j];
  const S=new Float64Array((W+1)*(H+1));for(let y=0;y<H;y++){let row=0;for(let x=0;x<W;x++){row+=Y[y*W+x];S[(y+1)*(W+1)+x+1]=S[y*(W+1)+x+1]+row}}
  const r=Math.max(10,Math.round(Math.min(W,H)/36)),B=new Uint8Array(n);
  for(let y=0;y<H;y++){const y0=Math.max(0,y-r),y1=Math.min(H,y+r+1);for(let x=0;x<W;x++){const x0=Math.max(0,x-r),x1=Math.min(W,x+r+1),m=(S[y1*(W+1)+x1]-S[y0*(W+1)+x1]-S[y1*(W+1)+x0]+S[y0*(W+1)+x0])/((y1-y0)*(x1-x0)),j=y*W+x;if(Y[j]<m*.86&&m-Y[j]>18)B[j]=1}}
  return {B,W,H,k}}
/* اجزای پیوسته ۸-همسایه */
function fdCC(B,W,H){const L=new Int32Array(W*H),C=[],st=new Int32Array(W*H);let id=0;
  for(let s=0;s<W*H;s++){if(!B[s]||L[s])continue;id++;let sp=0,x0=W,y0=H,x1=0,y1=0,n=0;st[sp++]=s;L[s]=id;
    while(sp){const k=st[--sp],x=k%W,y=(k-x)/W;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(let dy=-1;dy<=1;dy++){const Y=y+dy;if(Y<0||Y>=H)continue;for(let dx=-1;dx<=1;dx++){const X=x+dx;if(X<0||X>=W)continue;const q=Y*W+X;if(B[q]&&!L[q]){L[q]=id;st[sp++]=q}}}}
    C.push({id,x0,y0,w:x1-x0+1,h:y1-y0+1,n})}
  return {L,C}}
const fdMed=A=>{if(!A.length)return 0;const s=A.slice().sort((a,b)=>a-b);return s[s.length>>1]};
/* عددهای فارسی/عربی یک عکس. lines = خط‌های tesseract در مختصات همان عکس {t,y0,y1} (اختیاری) */
function fdScan(cv,lines,opt){const o=opt||{},t0=performance.now();const {B,W,H,k}=fdBin(cv),{L,C}=fdCC(B,W,H);
  const cand=C.filter(c=>c.h>=5&&c.n>=6&&c.h<H/5&&c.w<W/4&&!(c.n>c.w*c.h*.95&&c.w*c.h>1600));
  const hm=fdMed(cand.filter(c=>c.h>=8).map(c=>c.h))||12;
  /* کجی: زاویه‌ای که مرکز اجزای بلند در آن بیشتر روی هم (هم‌خط) می‌افتند */
  const tall=cand.filter(c=>c.h>=hm*.6&&c.h<=hm*3.5);let ang=0,bs=-1;
  for(let a=-9;a<=9;a+=.5){const r=a*Math.PI/180,cs=Math.cos(r),sn=Math.sin(r),bin=Math.max(2,hm*.45),M=new Map();for(const c of tall){const yy=Math.round(((c.y0+c.h/2)*cs-(c.x0+c.w/2)*sn)/bin);M.set(yy,(M.get(yy)||0)+1)}let s=0;for(const v of M.values())s+=v*v;if(s>bs){bs=s;ang=a}}
  const ra=ang*Math.PI/180,cs=Math.cos(ra),sn=Math.sin(ra);for(const c of cand){const X=c.x0+c.w/2,Y=c.y0+c.h/2;c.ry=Y*cs-X*sn;c.rx=X*cs+Y*sn}
  /* خط‌ها: اول اجزای بلند، بعد کوچک‌ها به نزدیک‌ترین خط */
  const LN=[];for(const c of tall.slice().sort((a,b)=>a.ry-b.ry)){let ln=null,bd=1e9;for(const l of LN){const d=Math.abs(c.ry-l.y),ov=Math.min(c.ry+c.h/2,l.y+l.h/2)-Math.max(c.ry-c.h/2,l.y-l.h/2);if((d<Math.max(l.h,c.h)*.45||(c.h<l.h*.7&&ov>=c.h*.5))&&d<bd){bd=d;ln=l}}
    if(!ln){ln={y:c.ry,h:c.h,C:[],sy:0,sh:0};LN.push(ln)}ln.C.push(c);ln.sy+=c.ry;ln.sh+=c.h;ln.y=ln.sy/ln.C.length;ln.h=ln.sh/ln.C.length}
  const tl=new Set(tall);for(const c of cand){if(tl.has(c))continue;let ln=null,bd=1e9;for(const l of LN){const d=Math.abs(c.ry-l.y);if(d<l.h*.85&&d<bd){bd=d;ln=l}}if(ln)ln.C.push(c)}
  const out=[];
  for(const l of LN){if(l.C.length<4)continue;const T=l.C.sort((a,b)=>a.rx-b.rx);
    /* مرحله ۱: شکل تنها → رقم‌های بلند مطمئن → ارتفاع رقم و پایین خط */
    for(const c of T){c.G=fdGridL(L,W,c.id,c.x0,c.y0,c.w,c.h);c.ar=Math.log(c.h/c.w);c.b1=fdBest(c.G,c.ar,null)}
    const big0=T.filter(c=>'123456789'.includes(c.b1.v)&&c.b1.d<.5&&c.h>=l.h*.5),bg9=big0.filter(c=>c.b1.v!=='5'),big=bg9.length?bg9:big0;if(o.dbg&&big.length<2)(o.D=o.D||[]).push({y:Math.round(l.y/k),Hd:0,t:'NOBIG '+T.map(c=>c.b1.v+'|'+c.b1.d.toFixed(2)+'|h'+c.h).join('  ')});if(!big.length||(big.length<2&&big[0].b1.d>.25))continue;
    const Hd=fdMed(big.map(c=>c.h)),Bt=fdMed(big.map(c=>c.ry+c.h/2));
    /* مرحله ۲: با اندازه و جای عمودی */
    for(const c of T){const z={hr:c.h/Hd,cy:((c.ry)-(Bt-Hd))/Hd};c.z=z;c.b=fdBest(c.G,c.ar,z);
      /* دو رقم چسبیده (چاپ پررنگ): جزء پهن با شباهت کم → برش در کم‌جوهرترین ستون */
      if(z.hr>.75&&z.hr<1.2&&c.w>Hd*.9&&c.b.d>.2){const sp=fdSplit(L,W,c,Hd);if(sp){c.sp=sp;continue}}
      /* جزء هم‌قد رقم ولی نزدیک به نشانه (* / -): اگر رقمی هم نزدیک است رقم است */
      if(!FDV.includes(c.b.v)&&c.b.v.length===1&&z.hr>.8&&z.hr<1.15){const dd=fdBest(c.G,c.ar,z,FDV.split(''));if(dd.d<.5&&dd.d<c.b.d+.25)c.b=dd}}
    /* «:» دو نقطه روی هم است (دو جزء)؛ صفر فارسی هیچ‌وقت روی هم نیست */
    for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length&&T[j].rx-T[i].rx<Hd*.35;j++){const a=T[i],b=T[j];if(a.z.hr<.45&&b.z.hr<.45&&Math.abs(a.ry-b.ry)>Hd*.28)a.b=b.b={v:':',d:0,all:{}}}
    /* رشته‌ها: رقم/جداکننده پشت‌سرهم، فاصله کم */
    if(o.dbg)(o.D=o.D||[]).push({y:Math.round(l.y/k),Hd,t:T.map(c=>c.b.v+'|'+c.b.d.toFixed(2)+'|h'+c.z.hr.toFixed(2)+'|c'+c.z.cy.toFixed(2)+'|x'+Math.round(c.rx)).join('  ')});
    let run=[];const flush=()=>{fdRun(run,Hd,out,l,k);run=[]};
    for(let i=0;i<T.length;i++){const c=T[i],b=c.b,dig=FDV.includes(b.v),sep=b.v===','||b.v==='.';
      if(c.sp){const prev=run[run.length-1];if(prev&&c.rx-c.w/2-(prev.rx+prev.w/2)>Hd*1.05)flush();run.push(...c.sp);continue}
      if(b.v.length===2&&c.z.hr<.7&&b.d<.6){const A=b.v[0],Bv=b.v[1],mk=(v,x)=>({...c,b:{v,d:b.d,all:{[v]:0}},z:{hr:.3,cy:c.z.cy},rx:x,w:c.w/2});const prev=run[run.length-1];if(prev&&c.rx-c.w/2-(prev.rx+prev.w/2)>Hd*1.05)flush();run.push(mk(A,c.rx-c.w/4),mk(Bv,c.rx+c.w/4));continue}
      const okD=dig&&(b.v==='0'?c.z.hr<.6&&b.d<.75:(b.d<.38&&c.z.hr>.62&&c.z.hr<1.18)),okS=sep&&c.z.hr<.65&&b.d<.95;
      const prev=run[run.length-1];if(prev&&c.rx-c.w/2-(prev.rx+prev.w/2)>Hd*1.05)flush();
      if(okD||okS)run.push(c);else flush()}
    flush()}
  /* پیوند با خط‌های tesseract (مختصات عکس اصلی) */
  const TL=(lines||[]).filter(x=>x&&x.t!=null);for(const n of out){const yc=(n.y0+n.y1)/2;let on=null,up=null;for(const t of TL){if(yc>=t.y0-2&&yc<=t.y1+2)on=on||t;else if(t.y1<n.y0&&n.y0-t.y1<(n.y1-n.y0)*2.6&&(!up||t.y1>up.y1))up=t}
    n.lt=on?on.t:'';n.ut=up?up.t:''}
  const kwA=/مبلغ|مبلع|ريال|ریال|تومان|amount|rial|جمع|purchase/i,kwX=/پایانه|پذیرنده|پیگیری|پی گیری|مرجع|کارت|تاریخ|ساعت|رهگیری|شماره|terminal|merchant|trace|ref|card|date|time|stan|rrn/i;
  const hl=fdMed(out.map(n=>n.hd))||0;let best=null;
  for(const n of out){const v=n.v,dg=v.length;if(dg<4||dg>13)continue;let s=0;if(n.g)s+=4;if(kwA.test(n.lt))s+=5;else if(kwA.test(n.ut)&&!kwX.test(n.lt))s+=4;if(kwX.test(n.lt)&&!kwA.test(n.lt))s-=6;if(/000$/.test(v))s+=1;if(hl&&n.hd>hl*1.3)s+=2;if(n.q>.5)s-=2;n.s=s;
    if(s>=4&&(!best||s>best.s||(s===best.s&&+v>+best.v)))best=n}
  /* بی کلمه و بی جداکننده: تنها عددی که با ۰۰۰ تمام می‌شود و در خط شماره/تاریخ نیست (اطمینان کم → از کاربر پرسیده می‌شود) */
  if(!best){const C=out.filter(n=>n.v.length>=5&&n.v.length<=12&&/000$/.test(n.v)&&!/^0/.test(n.v)&&!kwX.test(n.lt));if(C.length===1){best=C[0];best.s=4;best.lo=1}}
  const ltx=(lines||[]).map(x=>x.t).join(' '),hT=/تومان|تومن|toman/i.test(ltx),hR=/ریال|ريال|rial/i.test(ltx),tom=hT&&!hR;/* ocr2 uk: واحد فقط وقتی معلوم است که دقیقاً یکی از «ریال»/«تومان» در متن هست */
  const amt=best?(tom?+best.v:Math.round(+best.v/10)):0,c=best?(best.lo?.6:(best.g&&best.s>=9?.92:best.g?.82:best.s>=5?.78:.62)*(best.q<.35?1:.9)*(best.alt.length?.8:1)):0;
  return {nums:out,amt,c:+c.toFixed(2),unit:tom?'toman':'rial',uk:hT!==hR?1:0,raw:best?best.v:'',ang,ms:Math.round(performance.now()-t0),D:o.D}}
/* یک رشته رقم/جداکننده → عدد؛ صفر فارسی و ویرگول هر دو کوچک‌اند → قاعده سه‌رقمی */
function fdRun(R0,Hd,out,l,k){const isS=c=>c.z.hr<.6&&(c.b.v==='0'||c.b.v===','||c.b.v==='.');
  let R=R0.slice();while(R.length&&!FDV.includes(R[0].b.v)&&!isS(R[0]))R.shift();while(R.length&&!FDV.includes(R[R.length-1].b.v)&&!isS(R[R.length-1]))R.pop();
  if(R.filter(c=>!isS(c)).length<1||R.length<4)return;
  /* هزینه: صفر بودن / جداکننده بودن هر جزء کوچک (فاصله تا الگوها، با اندازه و جای عمودی) */
  const cost=(c,as)=>{const a=c.b.all,z=a['0']==null?9:a['0'],s=Math.min(a[',']==null?9:a[','],a['.']==null?9:a['.']);return as==='0'?z:s};
  const solve=R=>{const n=R.length,sm=R.map(isS),pats=[];for(let g1=1;g1<=3;g1++){if((n-g1)%4||n-g1<4)continue;const S=new Set();for(let p=g1;p<n;p+=4)S.add(p);pats.push(S)}pats.push(new Set());let best=null;
    for(const S of pats){let ok=true,cs=0;for(let i=0;i<n;i++){const c=R[i];if(S.has(i)){if(!sm[i]){ok=false;break}cs+=cost(c,',')}else if(sm[i])cs+=cost(c,'0');else if(!FDV.includes(c.b.v)){ok=false;break}}
      /* اول و آخر عدد جداکننده نیست؛ صفرِ تنها در ابتدا هم نه */if(ok&&(!best||cs<best.cs-1e-9))best={S,cs,R}}return best};
  /* جزء کوچک ابتدا/انتها ممکن است ویرگول/نقطه بیرون عدد باشد → بی آن هم امتحان */
  const V=[[R,0]];if(isS(R[R.length-1]))V.push([R.slice(0,-1),cost(R[R.length-1],',')]);if(isS(R[0]))V.push([R.slice(1),cost(R[0],',')]);let B=null;
  for(const [r,dc] of V){if(r.length<4)continue;const b=solve(r);if(!b)continue;const cs=b.cs+dc;if(!B||cs<B.cs)B={...b,cs}}
  if(!B)return;const ch=B.R.map((c,i)=>B.S.has(i)?'':(FDV.includes(c.b.v)&&!isS(c)?c.b.v:'0')),v=ch.join('');if(v.length<4)return;
  /* رقم‌های دودل (دومین الگو تقریباً هم‌فاصله) → عددهای جایگزین با یک رقم عوض‌شده؛ فقط برای «شاید همین است»، نه تأیید خودکار */
  const alt=[];B.R.forEach((c,i)=>{if(!ch[i]||isS(c)||!c.b.all)return;const L=FDV.split('').filter(d=>d!==ch[i]&&c.b.all[d]!=null).sort((a,b)=>c.b.all[a]-c.b.all[b]);const d2=L[0];if(d2!=null&&c.b.all[d2]-c.b.d<.12){const a=ch.slice();a[i]=d2;alt.push(a.join(''))}});
  fdPush(B.R,v,B.S.size>0,Hd,out,l,k,alt.slice(0,8))}
function fdPush(R,v,g,Hd,out,l,k,alt){const D=R.filter(c=>FDV.includes(c.b.v)),q=D.reduce((s,c)=>s+c.b.d,0)/Math.max(1,D.length);
  const y0=Math.min(...R.map(c=>c.y0)),y1=Math.max(...R.map(c=>c.y0+c.h)),x0=Math.min(...R.map(c=>c.x0)),x1=Math.max(...R.map(c=>c.x0+c.w));
  out.push({v,alt:alt||[],g:!!g,q:+q.toFixed(3),hd:Hd/k,y0:y0/k,y1:y1/k,x0:x0/k,x1:x1/k})}
function fdSplit(L,W,c,Hd){const P=new Float32Array(c.w);for(let x=0;x<c.w;x++){let s=0;for(let y=c.y0;y<c.y0+c.h;y++)if(L[y*W+c.x0+x]===c.id)s++;P[x]=s}
  let best=null;for(let x=Math.round(c.w*.25);x<=Math.round(c.w*.75);x++){const v=P[x]+(P[x-1]||0)+(P[x+1]||0);if(!best||v<best.v)best={x,v}}if(!best)return null;
  const part=(a,b)=>{let y0=1e9,y1=-1;for(let y=c.y0;y<c.y0+c.h;y++)for(let x=c.x0+a;x<c.x0+b;x++)if(L[y*W+x]===c.id){if(y<y0)y0=y;if(y>y1)y1=y}if(y1<0)return null;const w=b-a,h=y1-y0+1,G=new Float32Array(FDN*FDN),s=Math.max(w,h),ox=c.x0+a-(s-w)/2,oy=y0-(s-h)/2;
    for(let y=y0;y<=y1;y++)for(let x=c.x0+a;x<c.x0+b;x++)if(L[y*W+x]===c.id)G[Math.min(FDN-1,((y-oy)/s*FDN)|0)*FDN+Math.min(FDN-1,((x-ox)/s*FDN)|0)]++;
    const g=fdNorm(G),ar=Math.log(h/w),z={hr:h/Hd,cy:c.z.cy+((y0+h/2)-(c.y0+c.h/2))/Hd},b2=fdBest(g,ar,z,FDV.split(''));return {...c,x0:c.x0+a,w,y0,h,rx:c.rx-c.w/2+(a+b)/2,b:b2,z,sp:null}};
  const A=part(0,best.x),B=part(best.x,c.w);if(!A||!B)return null;if(A.b.d<.4&&B.b.d<.4&&A.z.hr>.55&&B.z.hr>.55)return [A,B];return null}
/* متن کمکی برای ارزیابی‌ها (rcvNums، prvAmtLine) */
function fdText(F){if(!F||!F.nums.length)return '';const gr=v=>v.replace(/\B(?=(\d{3})+(?!\d))/g,',');
  /* ocr2: جداکننده فقط برای عددی که واقعاً با جداکننده خوانده شده (n.g: الگوی سه‌رقمی جور درآمده — روی ۶۴ رسید رقم‌فارسی این عددها هیچ‌وقت ده‌برابر/یک‌دهم نبودند،
     عددهای بی‌جداکننده ۵ بار یک صفر کم یا زیاد داشتند)؛ واحد فقط وقتی معلوم است */
  return '\n'+F.nums.map(n=>n===F.best||n.v===F.raw?`مبلغ: ${n.g?gr(n.v):n.v}${F.uk===0?'':' '+(F.unit==='toman'?'تومان':'ریال')}`:(n.g?gr(n.v):n.v)).join('\n')}
