/* ---- خط‌یاب عکس: «صفحه بازچینی‌شده» برای خواندن کارت بانکی و رسید ----
   صاحب اپ: «با عکس کارت همه اطلاعات بدون خطا بیاید؛ بررسی رسید درست اسکن کند و بخواند».
   ریشه خطاهای قبلی (اندازه‌گیری روی ۱۶۳ عکس کارت و ۱۳۰ عکس رسید ساختگی): tesseract کل عکس را یک‌جا می‌خواند؛ کارتِ کج، با پرسپکتیو،
   برق نور، زمینه میز یا زمینه تیره را «عکس» حساب می‌کرد و هیچ خطی نمی‌خواند (کارت‌های سخت: ۳ از ۳۰).
   روش: (۱) آستانه محلی در هر دو قطب (نوشته تیره روی روشن و روشن روی تیره)، (۲) تکه‌های به‌هم‌پیوسته (fdCC)،
   (۳) زنجیره تکه‌های هم‌قد و هم‌ردیف = یک خط نوشته با زاویه خودش (افقی یا عمودی، هر کدام بیشتر بود)،
   (۴) هر خط جدا بریده، صاف، هم‌اندازه (حدود ۳۴ پیکسل)، زمینه یکدست و «سیاه روی سفید» می‌شود،
   (۵) خط‌ها زیر هم در یک صفحه سفید چیده می‌شوند و tesseract همان صفحه تمیز را می‌خواند (PSM 6).
   چیزی حدس زده نمی‌شود: این فقط تصویر را برای خواندن آماده می‌کند؛ پذیرفتن عدد با همان قاعده‌های رقم کنترلی است. */
function oclWork(cv,maxLong){const W0=cv.width,H0=cv.height,k=Math.min(1,maxLong/Math.max(W0,H0)),W=Math.max(8,Math.round(W0*k)),H=Math.max(8,Math.round(H0*k)),c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(cv,0,0,W,H);const p=g.getImageData(0,0,W,H).data,n=W*H,Y=new Uint8Array(n);for(let i=0,j=0;j<n;i+=4,j++)Y[j]=(p[i]*77+p[i+1]*150+p[i+2]*29)>>8;return {Y,W,H,k}}
/* local mean threshold, both polarities: D = darker than its surroundings, L = lighter; A = how far from the local mean */
function oclBin(Y,W,H){const n=W*H,S=new Uint32Array((W+1)*(H+1));for(let y=0;y<H;y++){let row=0;const o=(y+1)*(W+1),q=y*(W+1);for(let x=0;x<W;x++){row+=Y[y*W+x];S[o+x+1]=S[q+x+1]+row}}
  const r=Math.max(10,Math.round(Math.min(W,H)/34)),D=new Uint8Array(n),L=new Uint8Array(n),A=new Uint8Array(n);
  for(let y=0;y<H;y++){const y0=Math.max(0,y-r),y1=Math.min(H,y+r+1);for(let x=0;x<W;x++){const x0=Math.max(0,x-r),x1=Math.min(W,x+r+1),m=(S[y1*(W+1)+x1]-S[y0*(W+1)+x1]-S[y1*(W+1)+x0]+S[y0*(W+1)+x0])/((y1-y0)*(x1-x0)),j=y*W+x,v=Y[j],d=v-m;
      A[j]=d<0?(d<-255?255:-d):(d>255?255:d);if(d<-16&&v<m*.87)D[j]=1;else if(d>16&&v>m*1.13)L[j]=1}}return {D,L,A}}
function oclCC(B,A,W,H){const R=fdCC(B,W,H),S=new Float64Array(R.C.length+1),Lb=R.L;for(let j=0;j<Lb.length;j++){const id=Lb[j];if(id)S[id]+=A[j]}R.C.forEach(c=>{c.cn=S[c.id]/c.n});return R.C}
/* chains of neighbouring components = text lines. vert: lines run top-to-bottom (photo turned 90°) */
function oclLines(C,W,H,vert,pol){const A=[],ALL=[],LW=vert?H:W,LH=vert?W:H;for(const c of C){const a=vert?{x0:c.y0,y0:c.x0,w:c.h,h:c.w,n:c.n,cn:c.cn}:{x0:c.x0,y0:c.y0,w:c.w,h:c.h,n:c.n,cn:c.cn};
    if(a.h>LH*.2||a.w>LW*.5||a.n<4)continue;a.cx=a.x0+a.w/2;a.cy=a.y0+a.h/2;if(a.h>=3)ALL.push(a);
    if(a.h<7||a.n<8||a.w>a.h*12)continue;if(a.n>a.w*a.h*.78&&a.w>a.h*.55&&a.w<a.h*1.8&&a.h>14)continue;A.push(a)}
  A.sort((p,q)=>p.x0-q.x0);const N=A.length,P=new Int32Array(N);for(let i=0;i<N;i++)P[i]=i;const find=i=>{while(P[i]!==i){P[i]=P[P[i]];i=P[i]}return i};
  for(let i=0;i<N;i++){const a=A[i],ax1=a.x0+a.w;let best=-1,bg=1e9;for(let j=i+1;j<N;j++){const b=A[j],gap=b.x0-ax1;if(gap>2.1*Math.max(a.h,24))break;const hm=Math.max(a.h,b.h),hn=Math.min(a.h,b.h);if(gap>2.1*hm||hn<hm*.33)continue;
      const ov=Math.min(a.y0+a.h,b.y0+b.h)-Math.max(a.y0,b.y0);if(ov<hn*.5)continue;if(gap<-Math.min(a.w,b.w)*.6)continue;if(gap<bg){bg=gap;best=j}}
    if(best>=0){const x=find(i),y=find(best);if(x!==y)P[x]=y}}
  const G=new Map();for(let i=0;i<N;i++){const r=find(i);let g=G.get(r);if(!g)G.set(r,g=[]);g.push(A[i])}
  const out=[];for(const M of G.values()){if(M.length<3)continue;const hs=M.map(a=>a.h).sort((p,q)=>p-q),h=hs[Math.floor(hs.length*.6)],T=M.filter(a=>a.h>=h*.6&&a.h<=h*1.6);if(T.length<3)continue;
    let sx=0,sy=0,sxx=0,sxy=0,cn=0;for(const a of T){sx+=a.cx;sy+=a.cy;sxx+=a.cx*a.cx;sxy+=a.cx*a.cy;cn+=a.cn}const n=T.length,den=n*sxx-sx*sx,b=Math.abs(den)<1e-6?0:(n*sxy-sx*sy)/den,al=(sy-b*sx)/n;if(Math.abs(b)>.36)continue;
    let x0=1e9,x1=-1e9,lo=1e9,hi=-1e9,res=0;for(const a of M){x0=Math.min(x0,a.x0);x1=Math.max(x1,a.x0+a.w)}for(const a of T){const d=a.cy-(al+b*a.cx);res+=d*d;lo=Math.min(lo,d-a.h/2);hi=Math.max(hi,d+a.h/2)}res=Math.sqrt(res/n);
    if(x1-x0<h*2.4||res>h*.45)continue;
    /* letters the chain missed (low or small ones at the ends, dots): inside the band and next to the line */
    for(let ch=1,it=0;ch&&it<6;it++){ch=0;for(const a of ALL){if(a.x0>=x0&&a.x0+a.w<=x1)continue;if(a.h>h*1.7||a.x0>x1+h*1.5||a.x0+a.w<x0-h*1.5)continue;const d=a.cy-(al+b*a.cx);if(d-a.h/2<lo-h*.3||d+a.h/2>hi+h*.3)continue;if(a.x0<x0){x0=a.x0;ch=1}if(a.x0+a.w>x1){x1=a.x0+a.w;ch=1}}}
    const cs=1/Math.sqrt(1+b*b),mx=(x0+x1)/2,my=al+b*mx+(lo+hi)/2*cs;
    const ln=vert?{mx:my,my:mx,ux:b*cs,uy:cs}:{mx,my,ux:cs,uy:b*cs};ln.len=(x1-x0)/cs;ln.th=(hi-lo)*cs;ln.h=h;ln.n=T.length;ln.pol=pol;ln.cn=cn/n;out.push(ln)}
  return out}
/* pieces of one row (label … value) become one line; the same line found in both polarities keeps the stronger one */
function oclRows(Ls){const U=Ls.slice().sort((a,b)=>b.len-a.len),R=[];
  for(const l of U){let put=0;for(const r of R){const dx=l.mx-r.mx,dy=l.my-r.my,s=dx*r.ux+dy*r.uy,d=-dx*r.uy+dy*r.ux,hm=Math.max(r.h,l.h),dot=Math.abs(l.ux*r.ux+l.uy*r.uy);if(dot<.985||Math.abs(d)>hm*.45)continue;
      const a0=s-l.len/2,a1=s+l.len/2,b0=-r.len/2,b1=r.len/2,ov=Math.min(a1,b1)-Math.max(a0,b0);
      if(l.pol!==r.pol){if(ov>Math.min(l.len,r.len)*.5){if(l.cn>r.cn*1.15&&l.n>=r.n*.6){const keep={...l};Object.assign(r,keep)}put=1;break}continue}
      if(Math.min(l.h,r.h)<hm*.6)continue;if(ov<-hm*7)continue;const n0=Math.min(a0,b0),n1=Math.max(a1,b1),mid=(n0+n1)/2;r.mx+=r.ux*mid;r.my+=r.uy*mid;r.len=n1-n0;r.th=Math.max(r.th,l.th);r.n+=l.n;r.cn=Math.max(r.cn,l.cn);put=1;break}
    if(!put)R.push({...l})}
  return R}
/* one line cut out of the photo: turned level, text ~T px high, dark on white, background flattened */
function oclCrop(src,ln,k,T){const h0=ln.h/k,s=Math.max(.3,Math.min(3,T/h0)),Lw=(ln.len+ln.h*2)/k,Th=(ln.th+ln.h*.9)/k,dw=Math.min(2800,Math.ceil(Lw*s)),dh=Math.ceil(Th*s),c=document.createElement('canvas');c.width=dw;c.height=dh;
  const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.fillStyle=ln.pol?'#000':'#fff';g.fillRect(0,0,dw,dh);g.translate(dw/2,dh/2);g.scale(s,s);g.rotate(-Math.atan2(ln.uy,ln.ux));g.translate(-ln.mx/k,-ln.my/k);g.drawImage(src,0,0);
  const im=g.getImageData(0,0,dw,dh),p=im.data,n=dw*dh,G=new Float32Array(n);for(let i=0,j=0;j<n;i+=4,j++){const y=(p[i]*77+p[i+1]*150+p[i+2]*29)/256;G[j]=ln.pol?255-y:y}
  const bg=new Float32Array(dw),hist=new Uint16Array(256);for(let x=0;x<dw;x++){hist.fill(0);for(let y=0;y<dh;y++)hist[G[y*dw+x]|0]++;let acc=0,q=dh*.2,v=255;for(;v>0;v--){acc+=hist[v];if(acc>=q)break}bg[x]=Math.max(24,v)}
  const sm=new Float32Array(dw),R=Math.max(4,Math.round(T*.9));let run=0,cnt=0;for(let x=0;x<Math.min(dw,R+1);x++){run+=bg[x];cnt++}for(let x=0;x<dw;x++){if(x>0){const a=x+R,b=x-R-1;if(a<dw){run+=bg[a];cnt++}if(b>=0){run-=bg[b];cnt--}}sm[x]=run/cnt}
  const hs=new Uint32Array(256);for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){const j=y*dw+x,v=Math.min(255,G[j]/sm[x]*255);G[j]=v;hs[v|0]++}
  let acc=0,lo=0;for(;lo<255;lo++){acc+=hs[lo];if(acc>=n*.03)break}const span=Math.max(30,235-lo);
  for(let i=0,j=0;j<n;i+=4,j++){const v=Math.max(0,Math.min(255,(G[j]-lo)/span*255));p[i]=p[i+1]=p[i+2]=v;p[i+3]=255}g.setTransform(1,0,0,1,0,0);g.putImageData(im,0,0);return {c,con:235-lo}}
/* photo -> page of clean lines */
function oclPage(cv,o){o=o||{};const t0=performance.now(),{Y,W,H,k}=oclWork(cv,o.max||1280),{D,L,A}=oclBin(Y,W,H),cd=oclCC(D,A,W,H),cl=oclCC(L,A,W,H);
  const sc=X=>X.reduce((s,l)=>s+(l.n>=5?l.n:0),0),h=[...oclLines(cd,W,H,0,0),...oclLines(cl,W,H,0,1)],v=[...oclLines(cd,W,H,1,0),...oclLines(cl,W,H,1,1)],vert=o.vert!=null?o.vert:sc(v)>sc(h)*1.25;
  let Ls=oclRows(vert?v:h);Ls.sort((a,b)=>b.n*b.h-a.n*a.h);Ls=Ls.slice(0,o.cap||40);
  /* reading order: across the common direction of the lines */
  let ux=0,uy=0;Ls.forEach(l=>{ux+=l.ux*l.len;uy+=l.uy*l.len});const un=Math.hypot(ux,uy)||1;ux/=un;uy/=un;Ls.forEach(l=>{l.key=-l.mx*uy+l.my*ux;l.along=l.mx*ux+l.my*uy});Ls.sort((a,b)=>a.key-b.key);
  const T=o.T||34,crops=Ls.map(l=>({l,...oclCrop(cv,l,k,T)})).filter(x=>x.con>=(o.minCon||28));
  const S=oclStack(crops.map(x=>x.c),T);crops.forEach((x,i)=>{x.y=S.ys[i]});
  return {page:S.page,crops,k,lines:crops.length,vert,ms:Math.round(performance.now()-t0),sh:sc(h),sv:sc(v)}}
function oclStack(Cs,T){const m=24,gap=Math.round(T*.7),PW=Math.max(200,...Cs.map(c=>c.width))+2*m,PH=Cs.reduce((s,c)=>s+c.height+gap,0)+2*m,pg=document.createElement('canvas');pg.width=PW;pg.height=PH;const g=pg.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,PW,PH);
  const ys=[];let y=m;for(const c of Cs){g.drawImage(c,m,y);ys.push(y);y+=c.height+gap}return {page:pg,ys}}
/* خواندن دوم برای تأیید: خط‌هایی از صفحه که y وسطشان داده شده، دوباره و با اندازه دیگر از عکس اصلی بریده می‌شوند. fl = صفحه وارونه خوانده شده بود */
function oclAgain(cv,P,ys,T,fl){const C=[];(ys||[]).forEach(y=>{if(y==null)return;const yy=fl?P.page.height-y:y,x=P.crops.find(c=>yy>=c.y-8&&yy<=c.y+c.c.height+8);if(x&&!C.includes(x))C.push(x)});if(!C.length)return null;
  return oclStack(C.map(x=>oclCrop(cv,fl?{...x.l,ux:-x.l.ux,uy:-x.l.uy}:x.l,P.k,T).c),T).page}
function oclFlip(pg){const c=document.createElement('canvas');c.width=pg.width;c.height=pg.height;const g=c.getContext('2d',{willReadFrequently:true});g.translate(c.width,c.height);g.rotate(Math.PI);g.drawImage(pg,0,0);return c}
/* هر خواننده (worker) یک عکس در هر لحظه؛ حالت صفحه‌بندی (PSM) و فهرست حروف مجاز در همان نوبت گذاشته و برگردانده می‌شود،
   تا خواندن هم‌زمانِ جای دیگر برنامه (بررسی رسید) با تنظیم این‌جا خوانده نشود. o: {lines:1 → {text,lines:[{t,y0,y1}]}, par:{…}} */
function ocrLock(W){if(W.__lk)return;W.__lk=Promise.resolve();const rec=W.recognize.bind(W);W.__rec=rec;W.recognize=(...a)=>{const p=W.__lk.then(()=>rec(...a));W.__lk=p.catch(()=>{});return p}}
function ocrRec(W,img,psm,o){ocrLock(W);o=o||{};const p=W.__lk.then(async()=>{const par=o.par||null;await W.setParameters({tessedit_pageseg_mode:String(psm||3),...(par||{})});
    try{const r=await W.__rec(img,{},{text:true,blocks:!!(o.lines||o.full),hocr:false,tsv:false});if(o.full)return r;const text=(r&&r.data&&r.data.text)||'';if(!o.lines)return text;
      const L=[];try{for(const b of r.data.blocks||[])for(const q of b.paragraphs||[])for(const l of q.lines||[]){const t=String(l.text||'').replace(/\s*\n\s*/g,' ').trim(),bb=l.bbox||{};if(t)L.push({t,y0:bb.y0||0,y1:bb.y1||0,x0:bb.x0||0,x1:bb.x1||0})}}catch(_){}
      return {text,lines:L}}
    finally{try{const B={tessedit_pageseg_mode:'3'};if(par)for(const k in par)B[k]='';await W.setParameters(B)}catch(_){}}});W.__lk=p.catch(()=>{});return p}
