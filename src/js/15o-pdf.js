/* ============ v61.72 (خواسته صاحب اپ): PDF واقعی A5 روی آیفون ============
   سافاری آیفون اندازه کاغذ @page را نادیده می‌گیرد و چاپ / ذخیره PDF همیشه A4 یا Letter درمی‌آید.
   پس خود برنامه فایل PDF با صفحه دقیق A5 می‌سازد (بدون کتابخانه بیرونی):
   ۱) برگه در یک iframe پنهان با عرض دقیق محتوای A5 چیده می‌شود (فونت‌ها و عکس‌ها بار می‌شوند)؛
   ۲) جای شکستن صفحه‌ها فقط زیر ردیف‌ها و بلوک‌ها پیدا می‌شود (ردیفی نصف نمی‌شود؛ هر بخش گزارش صفحه تازه)؛
   ۳) هر صفحه با SVG foreignObject روی canvas کشیده می‌شود (فونت‌ها و لوگو داخلش data: هستند) و JPEG می‌شود؛
   ۴) PDF با صفحه‌های A5 ساخته می‌شود. «چاپ / ذخیره PDF» روی آیفون همین فایل را در منوی اشتراک می‌دهد
      (چاپ، ذخیره در Files، تلگرام…) و چاپگر کاغذ A5 می‌گیرد. اگر ساختن نشد، روش قبلی (پنجره چاپ). */
const PDFK={html:'',p:null,file:null};
const pdfDataUrl=async u=>{const r=await fetch(u);if(!r.ok)throw new Error('fetch '+u);const b=await r.blob();return await new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(f.result);f.onerror=rej;f.readAsDataURL(b)})};
const pdfEsc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
/* v61.84: اندازه کاغذ و حاشیه‌ها از @page خود برگه (پیش‌نمایش، PDF و چاپ اندروید همه از همین می‌خوانند تا شکل یکی باشد) */
function pageSpec(html){/* v97.5: اندازه دلخواه «size:210mm 140mm» */const cz=String(html).match(/@page\{size:([\d.]+)mm ([\d.]+)mm(?:;margin:([\d.]+)mm(?: ([\d.]+)mm)?)?/);if(cz){const mv=cz[3]!=null?+cz[3]:8;return{a4:false,land:+cz[1]>+cz[2],mmW:+cz[1],mmH:+cz[2],mv,mh:cz[4]!=null?+cz[4]:mv,cz:1}}const m=String(html).match(/@page\{size:(A4|A5)( landscape)?(?:;margin:([\d.]+)mm(?: ([\d.]+)mm)?)?/)||[,'A5',' landscape'],a4=m[1]==='A4',land=!!m[2],sw=a4?210:148,sh=a4?297:210,mv=m[3]!=null?+m[3]:a4?10:8,mh=m[4]!=null?+m[4]:mv;
  return{a4,land,mmW:land?sh:sw,mmH:land?sw:sh,mv,mh}}
/* v90.6 «برگه‌های آماده»: برگه‌ای که خودش صفحه‌هایش را چیده (هر صفحه یک <section class="sht"> دقیقاً هم‌اندازه کاغذ، مثل فاکتور) بریده نمی‌شود:
   هر section یک صفحه کامل PDF است، بدون حاشیه سفید و بدون جست‌وجوی جای برش — رنگ کاغذ و قاب تا لبه می‌رود و چیدمان همان پیش‌نمایش می‌ماند. */
/* v129.7 خواسته صاحب اپ: تثبیت فونت و اندازه‌ها پیش از چاپ اول آیفون */ async function prStable(d){
  const frame=()=>new Promise(resolve=>{const t=setTimeout(resolve,150);requestAnimationFrame(()=>{clearTimeout(t);resolve()})});
  d.body.getBoundingClientRect();
  if(d.fonts){
    await Promise.all([...d.fonts].filter(f=>/Vazirmatn/i.test(f.family)).map(f=>f.load()));
    await d.fonts.ready
  }
  await Promise.all([...d.images].map(im=>im.decode?im.decode().catch(()=>{}):im.complete?null:new Promise(r=>{im.onload=im.onerror=r})));
  await frame();d.body.getBoundingClientRect();await frame()
}
async function pdfMake(html,title,keep){
  const Q=pageSpec(html),SHM=/<section class="sht"/.test(html);if(SHM){Q.mv=0;Q.mh=0}
  const mmW=Q.mmW,mmH=Q.mmH,PX=96/25.4,
    W=Math.round((mmW-2*Q.mh)*PX),H=Math.round((mmH-2*Q.mv)*PX),S=SHM?4:3/* v104.4: برگه فاکتور ~۳۸۴ dpi (قبلاً ~۲۹۰) */,base=location.href.replace(/[^/]*$/,'');
  const f=document.createElement('iframe');f.setAttribute('aria-hidden','true');f.style.cssText=`position:fixed;left:-20000px;top:0;width:${W}px;height:${H}px;border:0;opacity:0;pointer-events:none`;document.body.appendChild(f);
  try{
    await new Promise(r=>{f.onload=r;f.srcdoc=html.replace(/<head>/i,'<head><base href="'+base+'">').replace(/<button class="pb"[^>]*>.*?<\/button>/,'')});
    const d=f.contentDocument;
    if(isIOS())await prStable(d);else await Promise.all([d.fonts&&d.fonts.ready,...[...d.images].filter(i=>!i.complete).map(i=>new Promise(r=>{i.onload=i.onerror=r}))]);
    await new Promise(r=>setTimeout(r,120));
    /* سبک‌ها: @page و دکمه‌ها کنار؛ همه url(...)ها (فونت‌ها، لوگو) data: می‌شوند تا داخل SVG کار کنند */
    let css=[...d.querySelectorAll('style')].map(s=>s.textContent).join('\n').replace(/@page\{[^}]*\}/g,'').replace(/@media print\{/g,'@media all{');
    const U=[...new Set([...css.matchAll(/url\((['"]?)([^)'"]+)\1\)/g)].map(m=>m[2]).filter(u=>!/^data:/.test(u)))];
    for(const u of U){try{const du=await pdfDataUrl(new URL(u,base).href);css=css.split(u).join(du)}catch(e){}}
    const B=d.body.cloneNode(true);B.querySelectorAll('script,.pb,.pb0').forEach(n=>n.remove());
    for(const im of B.querySelectorAll('img')){const s=im.getAttribute('src');if(s&&!/^data:/.test(s)){try{im.setAttribute('src',await pdfDataUrl(new URL(s,base).href))}catch(e){}}}
    /* v61.81 (خواسته صاحب اپ: «هر صفحه درست از وسط کات بشه که جزئیات از بین نره»):
       قبلاً کل برگه یک تصویر بود و از جاهایی که در iframe اندازه گرفته شده بود بریده می‌شد؛ روی آیفون چیدمان داخل SVG چند پیکسل
       در هر ردیف با iframe فرق دارد و این فرق تا ته صفحه جمع می‌شد → برش از وسط ردیف. حالا هر صفحه جدا ساخته می‌شود:
       ۱) جای برش فقط زیر ردیف‌ها و بلوک‌ها (و نه وسط بلوکی که break-inside:avoid دارد، نه زیر عنوانی که break-after:avoid دارد)،
          با ۱۶ پیکسل جای خالی ته صفحه برای همان اختلاف کوچک؛
       ۲) برای هر صفحه، عنصرهایی که کاملاً بیرون از آن صفحه‌اند پنهان می‌شوند (سرستون جدول همیشه می‌ماند و در هر صفحه تکرار می‌شود)
          و صفحه از بالا چیده و کشیده می‌شود؛ پس هیچ ردیفی نصف نمی‌شود و اختلاف از صفحه‌ای به صفحه بعد نمی‌رود. */
    const T=d.body.getBoundingClientRect().top,total=Math.ceil(Math.max(d.body.scrollHeight,d.body.getBoundingClientRect().bottom-T)),HU=H-16;
    const EL=[...d.body.querySelectorAll('*')],RC=EL.map(el=>{const r=el.getBoundingClientRect(),cs=d.defaultView.getComputedStyle(el);return {t:r.top-T,b:r.bottom-T,h:r.height,abs:/absolute|fixed/.test(cs.position),th:el.closest('thead')?el.closest('table'):null,av:(cs.breakInside==='avoid'||cs.pageBreakInside==='avoid'),aa:(cs.breakAfter==='avoid'||cs.pageBreakAfter==='avoid')}});
    const cand=new Set([total]),force=new Set(),bad=[];
    EL.forEach((el,i)=>{const r=RC[i];if(!r.h||r.abs)return;if(el.matches('tr,.hd,.mt,h4,.sm,.bl,.sg,.ft,.ed,.top,h1,h2,.sub,.bar,.kp,.sign,.foot,.rc figure,.pg>*,.pg,.stbr,tbody,li,p')&&!r.aa)cand.add(Math.round(r.b));if(r.av&&r.h<HU*.9)bad.push([r.t+2,r.b-2])});
    d.querySelectorAll('section.pg').forEach(el=>{const r=el.getBoundingClientRect();force.add(Math.round(r.bottom-T))});
    const C=[...cand].filter(y=>y>0&&!bad.some(([a,b])=>y>a&&y<b)).sort((a,b)=>a-b),pages=[];let y0=0;
    /* ارتفاع سرستون تکرارشده جدولی که از صفحه قبل ادامه دارد (از جای صفحه کم می‌شود) */
    const headH=y=>{let h=0;d.querySelectorAll('thead').forEach(th=>{const tb=th.closest('table').getBoundingClientRect(),r=th.getBoundingClientRect();if(tb.top-T<y-1&&tb.bottom-T>y+1&&r.bottom-T<=y+1)h=Math.max(h,r.height)});return h};
    /* v61.84 (خواسته صاحب اپ: «PDF دقیقاً همان شکل پیش‌نمایش»): برگه‌ای که کمی از یک صفحه بلندتر است (تا ۱.۴ برابر)
       نمی‌شکند؛ همان یک صفحه کمی کوچک‌تر کشیده می‌شود تا شکل و چیدمان دقیقاً همان پیش‌نمایش بماند */
    const SHS=SHM?[...d.querySelectorAll('section.sht')].map(el=>{const r=el.getBoundingClientRect();return [r.top-T,r.bottom-T]}):[];
    const FIT=!SHS.length&&!force.size&&total>HU&&total<=HU*1.4;if(SHS.length)pages.push(...SHS);else if(FIT)pages.push([0,total]);
    while(!SHS.length&&!FIT&&y0<total-30){const lim=y0+HU-(y0?headH(y0):0);let y1;const fz=[...force].filter(y=>y>y0+4&&y<=lim).sort((a,b)=>a-b)[0];
      if(fz)y1=fz;else if(lim<total){const ok=C.filter(y=>y>y0+40&&y<=lim);y1=ok.length?ok[ok.length-1]:lim}else y1=total;
      pages.push([y0,Math.min(y1,total)]);y0=y1;
      /* فاصله سفید پیش از بخش تازه (حاشیه section) صفحه جدا نمی‌سازد */const nx=EL.map((e,i)=>RC[i]).filter(r=>r.h&&!r.abs&&r.t>=y0-1).reduce((m,r)=>Math.min(m,r.t),Infinity);if(isFinite(nx)&&nx>y0&&nx-y0<H*.5&&![...force].some(y=>y>y0&&y<nx))y0=Math.floor(nx)}
    /* body به div تبدیل می‌شود؛ قاعده‌های body (فونت، رنگ، اندازه) روی همان div بنشینند */css=css.replace(/(^|[}\s,;])(html|body)(?=\s*[{,.:#\[\s])/g,'$1.__pb');
    if(isIOS())css=css.replace(/font-display:\s*swap/g,'font-display:block')+' .__pb{-webkit-text-size-adjust:100%}';
    const cssE=pdfEsc(css),imgs=[];
    const draw=async(svg,hp)=>{const im=new Image();await new Promise((res,rej)=>{im.onload=res;im.onerror=()=>rej(new Error('svg'));im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
      /* فونت‌های داخل SVG کمی بعد از onload آماده می‌شوند (سافاری و کروم)؛ اگر زود کشیده شود با فونت پیش‌فرض کش می‌شود */
      if(isIOS()&&im.decode)await im.decode().catch(()=>{});
      {const c0=document.createElement('canvas');c0.width=c0.height=4;c0.getContext('2d').drawImage(im,0,0,4,4);await new Promise(r=>setTimeout(r,imgs.length?250:700))}
      const cv=document.createElement('canvas');cv.width=W*S;cv.height=hp*S;const x=cv.getContext('2d');
      if(isIOS()&&!imgs.length){
        /* رسم آزمایشی در اندازهٔ کامل برای گرم شدن فونت‌های SVG در WebKit */ x.drawImage(im,0,0,W,hp,0,0,cv.width,cv.height);x.getImageData(0,0,1,1);
        await new Promise(r=>setTimeout(r,240))
      }
      for(let k=0;k<2;k++){x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.drawImage(im,0,0,W,hp,0,0,cv.width,cv.height);if(!k)await new Promise(r=>setTimeout(r,60))}
      /* v104.4 (خواسته صاحب اپ: «کیفیت چاپ و رنگ‌ها بهتر شود»): JPEG خط‌ها و نوشته‌های رنگی ریز (قرمز، آبی، طلایی روی کرم) را مات می‌کرد
         (رنگ نیم‌وضوح ذخیره می‌شود). برگه‌های فاکتور: برای چاپ (اندروید و چاپ مستقیم) نسخه بی‌افت PNG نگه داشته می‌شود و داخل PDF عکس
         بی‌افت Flate (pdfFlate) گذاشته می‌شود؛ مرورگری که CompressionStream ندارد همان JPEG با کیفیت ۰٫۹۵ */
      const j=cv.toDataURL('image/jpeg',SHM?.95:.9),fz=SHM?await pdfFlate(x,cv.width,cv.height):null;
      /* v119.8 (صاحب اپ: «چاپ آیفون کم‌رنگ‌تر از اندروید است؛ هر دو یک کیفیت؛ قسمت‌های رنگی در چاپ یکدست شده»): نسخه چاپی برگه = همان عکس با «رنگ چاپ» (prTone):
         کاغذ سفید، زمینه کم‌رنگ (عنوان ستون‌ها، نوار گروه، ردیف‌های حساب) خاکستری روشن، زمینه پررنگ (ردیف جمع، مانده نهایی) خاکستری تیره‌تر، خط و نوشته پررنگ.
         فایل اشتراک (j، fz) رنگی و دست‌نخورده می‌ماند؛ چاپ آیفون (pdfShare(1))، چاپ اندروید (pdfPrintAnd) و چاپ مستقیم همین نسخه را می‌گیرند. */
      let pn='',ft=null;if(SHM){const D=x.getImageData(0,0,cv.width,cv.height);prTone(D.data);x.putImageData(D,0,0);if(keep)pn=cv.toDataURL('image/png');ft=await pdfFlateD(D.data,cv.width,cv.height)}
      imgs.push({b:fz||Uint8Array.from(atob(j.split(',')[1]),c=>c.charCodeAt(0)),fl:!!fz,bt:ft,w:cv.width,h:cv.height,hp,j:keep?j:'',pn,pt:SHM?1:0})};
    // v140.2 خواسته صاحب اپ، سرستون و شماره صفحه برای جدول حساب‌ها؛ فقط ردیف‌های همین صفحه را رسم کن.
    const directory=B.dataset.directory==='table'?Array.from(B.querySelectorAll('tbody'),(node,i)=>{
      const rect=d.body.querySelector('table').tBodies[i].getBoundingClientRect();
      return {node,y:rect.top-T,end:rect.bottom-T}
    }):null;
    let pageNo=0;
    for(const [a,b] of pages){
      const P=B.cloneNode(!directory);
      if(directory){
        const table=B.querySelector('table'),part=table.cloneNode(false);
        part.append(table.querySelector('colgroup').cloneNode(true),table.tHead.cloneNode(true));
        part.querySelector('aside em').append(' · صفحه '+fmt(++pageNo)+' از '+fmt(pages.length));
        for(const {node,y,end} of directory)if(end>a+1&&y<b-1)part.append(node.cloneNode(true));
        P.append(part)
      }else{
      const E2=[...P.querySelectorAll('*')];
      /* همان ترتیب عنصرها در iframe و در نسخه (اسکریپت‌ها و دکمه‌ها قبلاً از نسخه برداشته شده‌اند؛ با ترتیب نسبی تطبیق داده می‌شود) */
      let k=0;EL.forEach((el,i)=>{if(el.matches('script,.pb,.pb0')||el.closest('.pb,.pb0'))return;const e2=E2[k++];if(!e2)return;const r=RC[i];if(!r.h||r.abs)return;
        if(r.th){const tr=r.th.getBoundingClientRect();if(tr.bottom-T>a+1&&tr.top-T<b-1)return}/* سرستون جدولی که در این صفحه هست */
        if(r.b<=a+1||r.t>=b-1)e2.style.setProperty('display','none','important')});
      }
      const xml=new XMLSerializer().serializeToString(P).replace(/^<body/,'<div class="__pb"').replace(/<\/body>$/,'</div>');
      const hp=SHS.length?H:FIT?Math.ceil(total+8):Math.min(H,Math.max(1,Math.ceil(b-a+(a?headH(a):0)+8)));
      await draw(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${hp}"><foreignObject x="0" y="0" width="${W}" height="${hp}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;margin:0;background:#fff;direction:rtl"><style>${cssE}</style>${xml}</div></foreignObject></svg>`,hp)}
    const pt=v=>v*72/25.4,PW=pt(mmW),PH=pt(mmH),MX=pt(Q.mh),MY=pt(Q.mv),IW=PW-2*MX,IH=PH-2*MY;
    const PP=imgs.map(o=>{if(SHS.length)return{...o,iw:IW,ih:IH,x:MX,k:1};let iw=IW,ih=IW*o.hp/W;if(ih>IH){const k=IH/ih;iw*=k;ih=IH}return{...o,iw,ih,x:MX+(IW-iw)/2,k:iw/IW}});
    /* v99.3 «تنظیم جای چاپ» برای آیفون: آنجا چاپ از خود همین فایل PDF است، پس عکس صفحه داخل صفحه PDF کوچک/بزرگ و جابه‌جا می‌شود (اندازه صفحه همان کاغذ می‌ماند).
       اپ اندروید فایل PDF را دست نمی‌زند (pdfPrintAnd فقط هنگام چاپ اعمال می‌کند). */
    const CI=isIOS()&&!window.AndroidBridge?prCal(mmW,mmH,'i'):null;if(CI)PP.forEach(o=>{const kx=CI.kx,ky=CI.ky;o.x=PW*(1-kx)/2+o.x*kx+pt(CI.x);o.y=PH*(1-ky)/2+MY*ky+pt(CI.y);o.iw*=kx;o.ih*=ky;o.r=CI.r||0});
    const blob=pdfBuild(PP,PW,PH,MX,MY,isIOS()&&mmW===210&&mmH===148);
    const fl=new File([blob],String(title||'motalla').replace(/[\\/:*?"<>|]/g,'-').replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632)/* v61.87: عددهای نام فایل ارسالی انگلیسی */+'.pdf',{type:'application/pdf'});
    /* keep: عکس صفحه‌ها هم برگردانده می‌شود (چاپ اندروید همان صفحه‌ها را چاپ می‌کند تا دقیقاً همان PDF باشد) */
    fl._pb={PP,PW,PH,MX,MY};if(keep)fl._pages=PP.map(o=>({j:o.j,pn:o.pn,pt:o.pt,wmm:(mmW-2*Q.mh)*o.k,hmm:(mmW-2*Q.mh)*o.k*o.hp/W})),fl._spec=Q;return fl}
  finally{f.remove()}}
/* PDF ساده: هر صفحه A5 یک عکس JPEG (DCTDecode) بالای صفحه با حاشیه */
/* عکس صفحه بی‌افت برای PDF: پیکسل‌های RGB با zlib (CompressionStream 'deflate' = همان FlateDecode پی‌دی‌اف) */
/* v119.8 «رنگ چاپ»: منحنی روشنایی (کاغذ ≥۲۴۴ → سفید؛ زمینه کم‌رنگ ۲۳۰ → ۲۱۰؛ زمینه پررنگ ۲۰۷ → ۱۷۰؛ خط و نوشته ≈ ۰٫۵۳×) و رنگ هر نقطه با همان نسبت تیره/روشن می‌شود
   (رنگ چاپگر رنگی حفظ می‌شود؛ چاپگر سیاه‌وسفید فاصله خاکستری‌ها را می‌گیرد) */
const PTL=(()=>{const P=[[0,0],[150,80],[195,148],[207,170],[230,210],[238,226],[244,255],[255,255]],t=new Float32Array(256);for(let v=0;v<256;v++){let i=1;while(P[i][0]<v)i++;const [a,A]=P[i-1],[b,B]=P[i];t[v]=b===a?B:A+(B-A)*(v-a)/(b-a)}return t})();
function prTone(d){for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],L=(r*299+g*587+b*114)/1000,T=PTL[L|0];
  if(T<L){const k=T/(L||1);d[i]=r*k;d[i+1]=g*k;d[i+2]=b*k}else if(T>L){const k=(255-T)/(255-L||1);d[i]=255-(255-r)*k;d[i+1]=255-(255-g)*k;d[i+2]=255-(255-b)*k}}}
async function pdfFlateD(D,w,h){try{if(typeof CompressionStream!=='function')return null;const R=new Uint8Array(w*h*3);for(let i=0,k=0;i<D.length;i+=4){R[k++]=D[i];R[k++]=D[i+1];R[k++]=D[i+2]}
  const st=new Blob([R]).stream().pipeThrough(new CompressionStream('deflate'));return new Uint8Array(await new Response(st).arrayBuffer())}catch(e){return null}}
async function pdfFlate(x,w,h){try{if(typeof CompressionStream!=='function')return null;const D=x.getImageData(0,0,w,h).data,R=new Uint8Array(w*h*3);for(let i=0,k=0;i<D.length;i+=4){R[k++]=D[i];R[k++]=D[i+1];R[k++]=D[i+2]}
  const st=new Blob([R]).stream().pipeThrough(new CompressionStream('deflate'));return new Uint8Array(await new Response(st).arrayBuffer())}catch(e){return null}}
// v134.8 خواسته صاحب اپ، کاغذ استاندارد عمودی با جهت افقی PDF برای تشخیص AirPrint
function pdfBuild(P,PW,PH,M,MY,a5Turn=false){if(MY==null)MY=M;const enc=new TextEncoder(),parts=[],off=[];let len=0;const put=x=>{const u=typeof x==='string'?enc.encode(x):x;parts.push(u);len+=u.length};
  const obj=(n,body)=>{off[n]=len;put(n+' 0 obj\n');if(Array.isArray(body))body.forEach(put);else put(body);put('\nendobj\n')};
  const n=P.length,f=v=>(Math.round(v*10000)/10000).toString();put('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n');
  obj(1,'<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None /PickTrayByPDFSize true >> >>');
  obj(2,`<< /Type /Pages /Count ${n} /Kids [${P.map((_,i)=>(3+i*3)+' 0 R').join(' ')}] >>`);
  P.forEach((p,i)=>{const pg=3+i*3,ct=pg+1,im=pg+2,x0=p.x!=null?p.x:M,y0=PH-(p.y!=null?p.y:MY)-p.ih,fi=-(p.r||0)*Math.PI/180,cs=Math.cos(fi),sn=Math.sin(fi),cx=x0+p.iw/2,cy=y0+p.ih/2,/* v99.6 چرخش جبرانی دور مرکز عکس */s=p.r?`q ${f(p.iw*cs)} ${f(p.iw*sn)} ${f(-p.ih*sn)} ${f(p.ih*cs)} ${f(cx-(p.iw/2*cs-p.ih/2*sn))} ${f(cy-(p.iw/2*sn+p.ih/2*cs))} cm /Im0 Do Q`:`q ${f(p.iw)} 0 0 ${f(p.ih)} ${f(x0)} ${f(y0)} cm /Im0 Do Q`;
    const box=a5Turn?'[0 0 '+f(PH)+' '+f(PW)+']':'[0 0 '+f(PW)+' '+f(PH)+']';
    obj(pg,`<< /Type /Page /Parent 2 0 R /MediaBox ${box} /CropBox ${box} ${a5Turn?'/TrimBox '+box+' /Rotate 90 ':''}/Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`);
    const stream=a5Turn?'q 0 1 -1 0 '+f(PH)+' 0 cm '+s+' Q':s;
    obj(ct,[`<< /Length ${stream.length} >>\nstream\n`,stream,'\nendstream']);
    obj(im,[`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter ${p.fl?'/FlateDecode':'/DCTDecode'} /Length ${p.b.length} >>\nstream\n`,p.b,'\nendstream'])});
  const N=3+n*3,xr=len;put(`xref\n0 ${N}\n0000000000 65535 f \n`);for(let i=1;i<N;i++)put(String(off[i]).padStart(10,'0')+' 00000 n \n');
  put(`trailer\n<< /Size ${N} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);return new Blob(parts,{type:'application/pdf'})}
const pdfTitle=h=>(String(h).match(/<title>([^<]*)<\/title>/)||[])[1]||'مطلا';
/* از openPrint: وقتی پیش‌نمایش آماده شد، روی آیفون PDF هم ساخته می‌شود (دکمه‌ها تا آماده شدنش صبر می‌کنند) */
/* v61.84: اندروید هم همان PDF را می‌سازد (اشتراک = فایل PDF برای تلگرام/واتساپ؛ چاپ = همان صفحه‌ها) */
const pdfOn=()=>isIOS()||!!window.AndroidBridge;
// v137.1 خواسته صاحب اپ، فقط محتوای عنوان را یک بار به متن تبدیل کن
const pdfTtl=h=>new DOMParser().parseFromString('<title>'+pdfTitle(h)+'</title>','text/html').title;
function pdfPrep(html){PDFK.html=html;PDFK.file=null;PDFK.p=pdfMake(html,pdfTtl(html),!!window.AndroidBridge).then(fl=>{if(PDFK.html===html)PDFK.file=fl;return fl}).catch(e=>{if(PDFK.html===html)PDFK.file=false;return false});return PDFK.p}
/* «چاپ / ذخیره PDF» و «اشتراک» روی آیفون: همان لحظه منوی اشتراک با فایل PDF A5 (چاپ هم داخلش هست) */
/* v116.2: cp = برای «چاپ» با چند نسخه، فایل PDF با صفحه‌های تکرارشده (اشتراک همیشه یک نسخه) */
/* v119.8: چاپ (cp) همیشه نسخه «رنگ چاپ» صفحه‌ها (bt) را می‌گیرد؛ اشتراک همان فایل رنگی */
// قالب ۲۱×۱۴ را بدون کشیدگی وسط کاغذ استاندارد A5 قرار بده. فایل اشتراک اندازهٔ خود قالب را دارد.
function iosPrintFile(fl,copies){
  const B=fl?._pb;if(!B)return fl;
  const short=Math.abs(B.PW*25.4/72-210)<.01&&Math.abs(B.PH*25.4/72-140)<.01;
  const turn=short||Math.abs(B.PW*25.4/72-210)<.01&&Math.abs(B.PH*25.4/72-148)<.01;
  if(!turn&&copies===1&&!B.PP.some(o=>o.bt))return fl;
  const height=short?148*72/25.4:B.PH,offset=(height-B.PH)/2;
  const pages=B.PP.map(o=>({...o,...(o.bt?{b:o.bt,fl:true}:{}),y:(o.y??B.MY)+offset}));
  return new File([pdfBuild(copies>1?pvCpRep(pages):pages,B.PW,height,B.MX,B.MY,turn)],fl.name,{type:'application/pdf'})
}
function pdfShare(cp){let fl=PDFK.file;if(cp&&isIOS())fl=iosPrintFile(fl,PVCP);if(!fl||!navigator.canShare||!navigator.canShare({files:[fl]}))return false;
  navigator.share({files:[fl],title:fl.name.replace(/\.pdf$/,'')}).catch(e=>{if(e&&e.name!=='AbortError')toast('اشتراک PDF انجام نشد',true)});return true}

/* v61.84 اندروید: «اشتراک» = فایل PDF در پنجره برنامه‌ها (پل shareFiles با نوع application/pdf؛ اپ تازه pdfShare دارد).
   اپ قدیمی (shareFiles فقط عکس) → PDF در Download/Motalla ذخیره می‌شود و نسخه تازه پیشنهاد می‌شود. */
const pdfB64=fl=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(fl)});
const andPdfOk=()=>{const B=window.AndroidBridge;try{return !!(B&&B.pdfShare&&B.pdfShare())}catch(e){return false}};
async function pdfShareAnd(){const fl=PDFK.file,B=window.AndroidBridge;if(!fl||!B)return false;let d;try{d=await pdfB64(fl)}catch(e){return false}
  if(andPdfOk()){try{B.shareFiles(JSON.stringify([{d,n:fl.name,m:'application/pdf'}]),fl.name.replace(/\.pdf$/,''))}catch(e){toast('اشتراک PDF انجام نشد',true)}return true}
  /* v61.86: اپ قدیمی فقط عکس می‌فرستد → همان صفحه‌های سند به شکل عکس مستقیم در پنجره ارسال (بدون ذخیره)؛ برای PDF نسخه تازه اپ */
  if(B.shareFiles&&fl._pages&&fl._pages.length){let ok=false;try{ok=B.shareFiles(JSON.stringify(fl._pages.map((p,i)=>({d:p.j.split(',')[1],n:fl.name.replace(/\.pdf$/,'')+(fl._pages.length>1?' - '+(i+1):'')+'.jpg',m:'image/jpeg'}))),fl.name.replace(/\.pdf$/,''))}catch(e){}
    if(ok!==false){setTimeout(()=>toast('سند به شکل عکس ارسال شد؛ برای ارسال فایل PDF نسخه تازه اپ را نصب کنید',false,'نسخه تازه',()=>{closePrint();ACT.getApk()}),600);return true}}
  if(B.saveFile&&B.saveFile(fl.name,d,'application/pdf'))setTimeout(()=>toast('PDF در Download/Motalla ذخیره شد؛ برای ارسال مستقیم، نسخه تازه اپ را نصب کنید',false,'نسخه تازه',()=>{closePrint();ACT.getApk()}),400);
  else toast('ذخیره PDF انجام نشد',true);return true}
/* چاپ اندروید: خود صفحه‌های PDF (هر صفحه یک عکس با اندازه دقیق کاغذ) → دقیقاً همان شکل پیش‌نمایش و فایل */
function pdfPrintAnd(){const fl=PDFK.file,B=window.AndroidBridge;if(!fl||!fl._pages||!B||!B.printHtml||!B.version)return false;const Q=fl._spec;
  /* v99.3 (دو عکس صاحب اپ از فاکتورهای چاپ‌شده: «همه را این‌جوری چاپ می‌کند»): سیستم چاپ اندروید حاشیه چاپگر را به صفحه می‌دهد، صفحه را به همان اندازه کوچک می‌کند و از گوشه می‌چیند
     (شبیه‌سازی با حاشیه ۱۱ و ۳ میلی‌متر دقیقاً همان برگه را داد). «تنظیم جای چاپ» همین‌جا، فقط روی برگه‌ای که به چاپگر می‌رود، اعمال می‌شود: عکس صفحه k برابر و (x,y) میلی‌متر جابه‌جا
     داخل همان صفحه؛ بدون تنظیم، همان HTML قبلی. */
  /* v99.4 (صاحب اپ با برگه ۲۱×۱۴ چاپ گرفت و برگه «درست‌تر» شد: از روی عکس، وسط کاغذ و ۹۶٪؛ همان چاپگر برگه A5 را ۹۴٪ و چسبیده به گوشه چاپ می‌کرد):
     وقتی اندازه صفحه برگه دقیقاً همان کاغذ است، سیستم چاپ حاشیه چاپگر را داخل صفحه می‌برد؛ وقتی کمی فرق دارد، خودش صفحه را وسط کاغذ می‌نشاند.
     پس برگه A5 افقی هم مثل ۲۱×۱۴ با اندازه میلی‌متری و یک میلی‌متر کوتاه‌تر از کاغذ فرستاده می‌شود (چیزی از قاب بریده نمی‌شود).
     kx/ky = عرض و ارتفاع جدا (تنظیم «کشیدن»). */
  /* PB = قد صفحه‌ای که به چاپ می‌رود برای برگه‌های افقیِ ۲۱ سانتی (A5 و ۲۱×۱۴): ۱۴۷ میلی‌متر = یک میلی‌متر کمتر از کاغذ A5. برگه وسط همین صفحه می‌نشیند
     (۲۱×۱۴: ۳٫۵ میلی‌متر بالا و پایین، همان جایی که سیستم چاپ خودش می‌گذاشت؛ A5: نیم میلی‌متر از حاشیه سفید بریده می‌شود) و اگر «ارتفاع چاپ» بیشتر شود جا برای بلند شدن دارد. */
  /* v113.9 (عکس صاحب اپ: پنجره چاپ اندروید «ISO A5» عمودی و برگه افقی کوچک بالای صفحه): اپ اندروید اندازه کاغذ پنجره را از متن «@page{size:A5 landscape» می‌خواند
     (MainActivity.pageSize)؛ صفحه ۲۱۰×۱۴۷ میلی‌متری را نمی‌شناخت و کاغذ را A5 عمودی می‌گذاشت. حالا یک توضیح CSS با همان متن جلوی صفحه می‌آید → پنجره از اول A5 افقی است
     و صفحه ۱۴۷ میلی‌متری در کاغذ ۱۴۸ میلی‌متری، صد درصد و وسط چاپ می‌شود (بدون APK تازه). */
  const C=prCal(Q.mmW,Q.mmH,'a'),kx=C?C.kx:1,ky=C?C.ky:1,n2=v=>(+v).toFixed(2),PB=!Q.a4&&Q.land&&Math.abs(Q.mmW-210)<1&&Q.mmH>=120&&Q.mmH<=148.5?147:0,HB=PB||Q.mmH,
    pz=`${(Q.cz||PB)&&Q.land?`/*@page{size:${Q.a4?'A4':'A5'} landscape}*/`:''}@page{size:${Q.cz||PB?Q.mmW+'mm '+n2(HB)+'mm':(Q.a4?'A4':'A5')+(Q.land?' landscape':'')};margin:0}html,body{margin:0;padding:0;background:#fff}`;
  const css=C||PB?`${pz}.p{width:${Q.mmW}mm;height:${n2(HB)}mm;overflow:hidden;page-break-after:always;break-after:page}.p:last-child{page-break-after:auto;break-after:auto}.q{width:${n2(Q.mmW*kx)}mm;height:${n2(Q.mmH*ky)}mm;margin:${n2((HB-Q.mmH*ky)/2+(C?C.y:0))}mm 0 0 ${n2(Q.mmW*(1-kx)/2+(C?C.x:0))}mm;box-sizing:border-box;padding:${n2(Q.mv*ky)}mm ${n2(Q.mh*kx)}mm;overflow:hidden${C&&C.r?`;transform:rotate(${C.r}deg);transform-origin:50% 50%`:''}}img{display:block}`
    :`${pz}.p{width:${Q.mmW}mm;height:${Q.mmH}mm;box-sizing:border-box;padding:${Q.mv}mm ${Q.mh}mm;overflow:hidden;page-break-after:always;break-after:page}.p:last-child{page-break-after:auto;break-after:auto}img{display:block}`;
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>${pdfEsc(fl.name.replace(/\.pdf$/,''))}</title><style>${css}</style></head><body>${pvCpRep(fl._pages).map(p=>{const im=`<img src="${p.pn||p.j}" style="width:${n2(p.wmm*kx)}mm;height:${n2(p.hmm*ky)}mm;margin:0 auto">`;return `<div class="p">${C||PB?`<div class="q">${im}</div>`:im}</div>`}).join('')}</body></html>`;
  toast('در حال آماده‌سازی چاپ…');try{B.printHtml(html,fl.name.replace(/\.pdf$/,''))}catch(e){toast('چاپ در این گوشی ممکن نشد',true)}return true}
