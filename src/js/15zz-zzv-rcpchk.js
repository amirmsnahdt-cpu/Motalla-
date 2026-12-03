/* ---------- v108.8 بررسی خودکار رسید واریز بانکی ----------
   خواسته صاحب اپ: «عکس رسید که آپلود می‌شود عکس را بررسی کند؛ مبلغ تومانی سیستم را با یک صفر اضافه (ریال) چک کند؛ اگر درست بود اعلام کند،
   عکس را اتچ کند و تأیید واریزی را بزند؛ اگر درست نبود اخطار بدهد؛ اگر ناخوانا بود تأیید را به کاربر بسپارد؛ واریزی‌های چندتایی هم ساز و کار خودش».
   همه چیز روی خود گوشی (همان موتور خواندن رسید 15zv/15zz-zzs2). عکس همیشه پیوست می‌شود (مثل قبل)؛ فقط وضعیت «واریز شد» خودکار است.
   روش: «تأیید» است نه «حدس» — مبلغ واریزی را می‌دانیم، پس در متن رسید دنبال همان عدد (ریال = تومان×۱۰، یا خود تومان) و همان شبا می‌گردیم.
   چرخش: عکس کاغذ رسید معمولاً کج/خوابیده گرفته می‌شود؛ جهت خط‌ها از روی تصویر حدس زده می‌شود (rcvAxis) و حداکثر سه جهت خوانده می‌شود.
   چندتایی:
   - یک رسید برای چند واریزی (مثلاً «شبای واریز اول/دوم» بانک سینا): واریزی‌های تأییدنشده همان لیست که شبایشان در رسید هست یک گروه‌اند؛
     جمعشان (یا مبلغ تک‌تکشان) روی رسید باشد = همه با همین عکس تأیید می‌شوند.
   - چند رسید برای یک واریزی (سقف حواله): مبلغ هر رسید ذخیره می‌شود (it.rv)؛ وقتی جمع رسیدها = مبلغ واریزی، تأیید می‌شود؛ تا آن وقت «مانده» را می‌گوید. */
let RCVB=0;const RCVQ=[];
const rcvEn=s=>String(s||'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
/* همه عددهای رسید (با جداکننده ۳ رقمی یا بی‌جداکننده) */
/* v108.9: خواننده عددهای لاتین داخل خط فارسی را گاهی گروه‌به‌گروه برعکس می‌نویسد («3 980 000 000» → «000 000 980 3»، شبا «IR32 0210 …» → «… 0210 32»)؛
   پس هر رشته گروه‌های رقمی یک خط (جداشده با فاصله/خط تیره) یک‌بار هم برعکس خوانده می‌شود. حرف O/o میان رقم‌ها = صفر */
const rcvFix=t=>rcvEn(t).replace(/(\d)[Oo](?=[\dOo])/g,'$10').replace(/(\d[Oo]*)[Oo](?=\d)/g,'$10');
function rcvRuns(t){const R=[];rcvFix(t).split(/\n/).forEach(l=>{(l.match(/\d+(?:[ \-–]+\d+)+/g)||[]).forEach(m=>{const g=m.split(/[ \-–]+/);if(g.length>1)R.push(g)})});return R}
function rcvNums(t){const s=rcvFix(t),N=new Set(),add=v=>{if(v.length>=4&&v.length<=14)N.add(+v)};
  (s.match(/\d{1,3}(?:[,٬.'’،]\s?\d{3})+|\d{4,}/g)||[]).forEach(m=>add(m.replace(/\D/g,'')));
  /* «3 980 000 000» با فاصله، و برعکسش */
  rcvRuns(t).forEach(g=>{const ok=G=>G.length>1&&G[0].length<=3&&G.slice(1).every(x=>x.length===3);if(ok(g))add(g.join(''));const r=g.slice().reverse();if(ok(r))add(r.join(''))});return N}
const rcvDS=t=>rcvFix(t).replace(/\D/g,'');
/* همان متن با گروه‌های برعکس‌شده هر خط (برای شبا) */
const rcvDS2=t=>rcvFix(t).split(/\n/).map(l=>l.replace(/\d+(?:[ \-–]+\d+)+/g,m=>m.split(/[ \-–]+/).reverse().join(''))).join(' ').replace(/\D/g,'');
/* شبا در متن: ۲۴ رقم پشت هم با حداکثر ۲ رقم اشتباه، یا ۲۲ رقم آخر (حساب) با حداکثر ۱ اشتباه — «IR32» گاهی «IRFY» خوانده می‌شود */
function rcvIbHit(ib,DS){const d=rcvEn(ib).replace(/\D/g,'');if(d.length<20)return 0;const tr=(x,e)=>{if(DS.length<x.length)return 0;for(let i=0;i+x.length<=DS.length;i++){let m=0;for(let j=0;j<x.length&&m<=e;j++)if(DS.charCodeAt(i+j)!==x.charCodeAt(j))m++;if(m<=e)return 1}return 0};
  return tr(d,2)||tr(d.slice(-22),1)}
const rcvIbT=(ib,t)=>ib?(rcvIbHit(ib,rcvDS(t))||rcvIbHit(ib,rcvDS2(t))):0;
const rcvIbOf=x=>{const e=entries.find(z=>String(z.id)===String(x.id));return (e&&e.iban)||x.iban||''};
const rcvR=v=>fmt(v*10)+' ریال';
/* جهت خط‌های متن: تغییر سطرهای تیره/روشن در جهت عمود بر خط‌ها زیاد است → اگر ستون‌ها پرتغییرتر باشند عکس خوابیده است */
function rcvAxis(im){try{const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,k=Math.min(1,360/Math.max(W,H)),w=Math.max(8,Math.round(W*k)),h=Math.max(8,Math.round(H*k)),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(im,0,0,w,h);const D=g.getImageData(0,0,w,h).data;
  const L=new Float32Array(w*h);let mu=0;for(let i=0;i<w*h;i++){const v=D[i*4]*.3+D[i*4+1]*.59+D[i*4+2]*.11;L[i]=v;mu+=v}mu/=w*h;const R=new Float32Array(h),C=new Float32Array(w),th=mu-28;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(L[y*w+x]<th){R[y]++;C[x]++}const sv=(A,n)=>{let s=0;for(let i=1;i<A.length;i++)s+=Math.abs(A[i]-A[i-1]);return s/Math.max(1,n)};
  const r=sv(R,h)/w,cc=sv(C,w)/h;return cc>r*1.12?1:0}catch(e){return 0}}
function rcvRot(im,deg){const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,s=deg%180!==0,c=document.createElement('canvas');c.width=s?H:W;c.height=s?W:H;const g=c.getContext('2d');g.translate(c.width/2,c.height/2);g.rotate(deg*Math.PI/180);g.drawImage(im,-W/2,-H/2);return c.toDataURL('image/jpeg',.92)}
/* ارزیابی یک متن خوانده‌شده برای یک ردیف لیست */
/* v110.0 عدد رقم‌فارسی با یک رقم دودل (مثلاً ۳/۴) همان مبلغ مورد انتظار است → «خوانا نبود، نگاه کنید»، نه «اشتباه» */
/* v111.8 (صاحب اپ: «۳۹۳,۰۰۰,۰۰۰,۰۵۰ ریال» برای واریزی ۳۹٫۳ م): خواننده گاهی یک گروه سه‌رقمی بی‌ربط (نقطه‌های «:» یا حرف کنار عدد) ته عدد می‌چسباند.
   rcvPre: مبلغ واریزی ابتدای یک عدد خوانده‌شده است و فقط گروه‌های سه‌رقمیِ «غیرصفر» اضافه دارد (۰۰۰ اضافه = واقعاً هزار برابر، قبول نیست).
   rcvNear: عدد خوانده‌شده خیلی شبیه مبلغ است (یکی دو رقم فرق، یا یکی داخل دیگری) → «اشتباه» گفته نمی‌شود، از کاربر پرسیده می‌شود */
const rcvTg=v=>v>0?[String(v*10),String(v)]:[];
function rcvPre(N,v){const T=rcvTg(v);for(const n of N){const d=String(n);for(const t of T){if(d.length>t.length&&d.startsWith(t)&&(d.length-t.length)%3===0&&t.length>=7&&!/^0+$/.test(d.slice(t.length)))return 1}}return 0}
function rcvNear(R,A,mk){mk=mk||2;if(!(R>0&&A>0))return 0;for(const a of rcvTg(A))for(const r of [String(R*10),String(R)]){if(r.includes(a)||a.includes(r))return 1;
  if(r.length===a.length){let k=0;for(let i=0;i<r.length;i++)if(r[i]!==a[i])k++;if(k<=mk)return 1}
  if(Math.abs(r.length-a.length)===1){const [L,S]=r.length>a.length?[r,a]:[a,r];for(let i=0;i<L.length;i++)if(L.slice(0,i)+L.slice(i+1)===S)return 1}}return 0}
const rcvAlt=(F,v)=>!!F&&v>0&&(F.nums||[]).some(n=>(n.alt||[]).includes(String(v*10))||(n.alt||[]).includes(String(v)));
if(!IC.info)IC.info='<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.2"/>';
/* v118.3 (صاحب اپ: رسید درست بود ولی «مبلغ درست است ولی شبا فرق دارد» آمد — شبای مبدا، یعنی حساب خود مغازه، به‌جای شبای مقصد خوانده شد؛
   «تمام اطلاعات عکس را باید چک کند»): همه شباهای معتبر روی رسید جدا پیدا می‌شوند (هر سطر جدا، گروه‌ها به هر دو ترتیب؛ رقم کنترل + کد بانک شناخته‌شده).
   شبایی که مال مغازه است (شبای منبع‌ها و حساب‌های بانکی) یا بانکش همان بانک منبع این لیست است = «مبدا» و هیچ‌وقت «فرق دارد» نمی‌شود.
   «فرق دارد» فقط وقتی است که شبای واریزی پیدا نشد و یک شبای دیگرِ غیر مغازه روی رسید هست. نام صاحب حساب هم روی رسید گشته می‌شود. */
const RCVFR=/مبدا|مبدأ|مبداء|پرداخت ?کننده|پرداخت‌کننده|از حساب|برداشت از|واریز ?کننده|واریزکننده|فرستنده/;
function rcvIbAll(text,P){const S=new Map(),add=(d,fr)=>{if(d.length!==24)return;const i='IR'+d;if(ibanOk(i)&&ibanBank(i))S.set(i,(S.get(i)||0)||fr)};
  rcvFix(text).split(/\n/).forEach(l=>{const fr=RCVFR.test(l)?1:0;[l.replace(/\D/g,''),l.replace(/\d+(?:[ \-–]+\d+)+/g,m=>m.split(/[ \-–]+/).reverse().join('')).replace(/\D/g,'')].forEach(d=>{if(d.length<24||d.length>40)return;for(let i=0;i+24<=d.length;i++)add(d.slice(i,i+24),fr)})});
  if(P&&P.toIban&&ibanOk(P.toIban)&&!S.has(P.toIban))S.set(P.toIban,0);return S}
const rcvIbD=x=>String(x||'').replace(/\D/g,'');
function rcvOwnIb(){const S=new Set(),ad=v=>{v=rcvIbD(v);if(v.length===24)S.add(v)};(sources||[]).forEach(s=>ad(s.iban));try{bkCus().forEach(c=>ad(c.bk&&c.bk.iban))}catch(e){}return S}
const rcvSrcOf=it=>(sources||[]).find(s=>s.name===it.src)||null;
/* بانک منبع لیست: خود منبع، یا حساب بانکی وصل به آن، یا از نامش («بانک سینا داداشی» = سینا) */
const rcvSrcBk=so=>{if(!so)return '';let b=acBank(so);if(!b){const c=srcBk(so);if(c)b=bkOfCu(c)}if(!b&&typeof bkNameBank==='function')b=bkNameBank(so.name||'');return b||''};
const RCVHN=/^(خانم|آقای|اقای|آقا|اقا|جناب|سرکار|حاج|حاجی|سید|سیده|شرکت)$/;
function rcvNmHit(text,names){const T=' '+nzName(rcvFix(text)).replace(/[^ء-ی ]/g,' ').replace(/\s+/g,' ')+' ';
  for(const n of names){const W=[...new Set(nzName(n).replace(/[()«»\-]/g,' ').split(/\s+/).filter(w=>w.length>=3&&!RCVHN.test(w)))];if(!W.length)continue;
    const f=W.filter(w=>T.includes(' '+w+' ')||(w.length>=5&&T.includes(w))).length;if(f>=Math.min(2,W.length))return 1}return 0}
/* همه چیزهایی که روی رسید با این واریزی سنجیده می‌شود */
function rcvFacts(q,text,P){const it=q.it,e=entries.find(z=>String(z.id)===String(it.id)),ib=rcvIbOf(it),ibD=rcvIbD(ib),own=rcvOwnIb(),so=rcvSrcOf(it),sbN=rcvSrcBk(so),sb=canon(sbN);
  const others=q.b.items.filter((x,j)=>j!==q.i).map(x=>rcvIbD(rcvIbOf(x))).filter(d=>d.length===24),near=(a,b)=>{if(a.length!==b.length)return 0;let n=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i]&&++n>2)return 0;return 1};
  const I=rcvIbAll(text,P),oI=[],fI=[];I.forEach((fr,i)=>{const d=rcvIbD(i);if(ibD&&near(d,ibD))return;if(others.some(o=>near(d,o)))return;const bk=canon(ibanBank(i));if(fr||own.has(d)||(sb&&bk===sb))oI.push(i);else fI.push(i)});
  const names=[e&&e.holder,e&&e.name,it.holder,it.name].filter(Boolean),nm=names.length?rcvNmHit(text,names):0;
  const rb=[P&&P.fromBank,P&&P.bank].filter(Boolean).map(canon),bk=sb?(oI.length||rb.includes(sb)||nzName(text).includes(nzName(sbN||'#'))?1:0):0;
  const tn=P&&P.tn&&(+(P.conf&&P.conf.tn)||0)>=.8?String(P.tn):'';
  return {ib,oI,fI,nm,bk,sb:sbN,tn}}
function rcvEval(q,text,P,F){const it=q.it,A=+it.amount||0,N=rcvNums(text),DS=rcvDS(text),pa=+(P&&P.amount)||0,pc=(P&&P.conf&&P.conf.amount)||0;
  const has=v=>v>0&&(N.has(v*10)||N.has(v)||pa===v);const ib=rcvIbOf(it),ibHit=rcvIbT(ib,text);
  const X=rcvFacts(q,text,P),ibBad=!!(ib&&!ibHit&&X.fI.length),tI=X.fI[0]||'',ck=k=>({ck:{am:k,ib:ib?(ibHit?1:ibBad?-1:0):null,nm:X.nm,bk:X.bk,fi:X.fI[0]||'',oi:X.oI[0]||'',tn:X.tn,sb:X.sb}});
  const G=q.b.closed?[]:q.b.items.map((x,j)=>({x,j})).filter(o=>o.j!==q.i&&o.x.st!=='ok'&&o.x.st!=='fail'&&rcvIbOf(o.x)&&rcvIbT(rcvIbOf(o.x),text));
  const S=A+G.reduce((s,o)=>s+(+o.x.amount||0),0);
  if(G.length&&(has(S)||(has(A)&&G.every(o=>has(+o.x.amount)))))return {t:'grp',a:S,G:G.map(o=>o.j),ib:ibHit,c:1,...ck(1)};
  /* مبلغ درست: فقط وقتی شبای مقصد یا نام صاحب حساب هم روی رسید هست خودکار تأیید می‌شود؛ وگرنه یک لمس کاربر */
  if(has(A))return {t:ibBad?'ibx':(ibHit||X.nm)?'ok':'amt',a:A,ib:ibHit,tI,c:1,...ck(1)};
  /* مبلغ + یک گروه اضافه ته عدد: با شبای درست = همان مبلغ؛ بی شبا = پرسیدن */
  if(rcvPre(N,A))return ibHit&&!ibBad?{t:'ok',a:A,ib:ibHit,tI,c:.9,pre:1,...ck(1)}:{t:'unk',a:0,ib:ibHit,tI,c:0,alt:1,...ck(0)};
  if(rcvAlt(F,A))return {t:'unk',a:0,ib:ibHit,tI,c:0,alt:1,...ck(0)};
  const R=pc>=.6?pa:0;
  /* مبلغ رسید = این واریزی + چند واریزی تأییدنشده دیگر همین لیست و همین منبع (شبایشان ناخوانا) → یک گروه پیشنهادی؛ فقط وقتی یک جواب دارد */
  if(R>A&&!ibBad&&!q.b.closed){const O=q.b.items.map((x,j)=>({x,j})).filter(o=>o.j!==q.i&&o.x.st!=='ok'&&o.x.st!=='fail'&&o.x.src===it.src&&+o.x.amount>0).slice(0,14),need=R-A,F=[];
    const dfs=(i,left,pick)=>{if(F.length>1)return;if(left===0&&pick.length){F.push(pick.slice());return}if(i>=O.length||pick.length>=4||left<0)return;pick.push(O[i]);dfs(i+1,left-(+O[i].x.amount),pick);pick.pop();dfs(i+1,left,pick)};dfs(0,need,[]);
    if(F.length===1)return {t:'grq',a:R,G:F[0].map(o=>o.j),ib:ibHit,c:pc,...ck(0)}}
  /* «اشتباه» فقط با خواندن مطمئن و عددی که شبیه مبلغ نیست؛ وگرنه زرد و پرسیدن (قبلاً خواندن نیمه‌مطمئن هم قرمز می‌شد) */
  /* v118.3: شبای مقصد روی رسید + خواندن مطمئن + مبلغ کمتر و نه یک‌رقم‌فرق = پرداخت بخشی (۳۹۸ از ۷۹۶)، نه «مطمئن نخواندم» */
  if(R>0&&R<A&&ibHit&&!ibBad&&!rcvNear(R,A,1))return {t:'part',a:R,ib:ibHit,tI,c:pc,...ck(0)};
  if(R>0&&rcvNear(R,A))return {t:'unk',a:0,ib:ibHit,tI,c:0,alt:1,rd:R,...ck(0)};
  if(R>0&&R<A&&!ibBad)return {t:'part',a:R,ib:ibHit,tI,c:pc,...ck(0)};
  if(R>0&&pc>=.85)return {t:'bad',a:R,ib:ibHit,tI,c:pc,...ck(-1)};
  if(R>0)return {t:'unk',a:0,ib:ibHit,tI,c:0,rd:R,...ck(0)};
  return {t:'unk',a:0,ib:ibHit,tI,c:0,...ck(0)}}
/* فهرست سنجش‌ها برای کارت‌ها و پنجره رسید: مبلغ · شبای مقصد · صاحب حساب · بانک مبدا · پیگیری */
function rcvCkH(r,it){const c=r&&r.ck;if(!c)return '';const e=entries.find(z=>String(z.id)===String(it.id)),hn=(e&&e.holder)||it.holder||it.name||'',row=(s,l,v)=>`<p class="${s>0?'y':s<0?'n':'q'}"><i>${ic(s>0?'check':s<0?'x':'info')}</i><span>${l}</span><b>${v}</b></p>`,A=+it.amount||0;
  const L=[row(c.am,'مبلغ',c.am>0?'درست · '+fmt(A)+' تومان':c.am<0?'روی رسید '+fmt(r.a||0)+' تومان':'روی رسید پیدا نشد')];
  if(c.ib!=null)L.push(row(c.ib,'شبای مقصد',c.ib>0?'درست است':c.ib<0?`<bdi class="ltr">${esc(c.fi||'')}</bdi>`:'روی رسید خوانده نشد'));
  L.push(row(c.nm?1:0,'صاحب حساب',esc(hn)+(c.nm?' · روی رسید هست':' · خوانده نشد')));
  if(c.oi)L.push(row(1,'شبای مبدا',`<bdi class="ltr">…${esc(String(c.oi).slice(-6))}</bdi> · حساب مغازه${c.sb?' «'+esc(c.sb)+'»':''}`));else if(c.bk&&c.sb)L.push(row(1,'بانک مبدا',esc(c.sb)));
  if(c.tn)L.push(row(1,'پیگیری',`<bdi class="ltr">${esc(c.tn)}</bdi>`));
  return `<div class="rcvk">${L.join('')}</div>`}
const RCVP={ok:5,grp:5,amt:4.5,ibx:4,grq:4,bad:3,part:3,unk:0};
/* یک عکس: حداکثر سه جهت، تا رسیدن به نتیجه قطعی */
const RCVKW=/مبلغ|ریال|ريال|تومان|شبا|مقصد|پیگیری|رهگیری|مرجع|تاریخ|انتقال|واریز|کارت|حساب|بانک|موفق|گیرنده|ذینفع|مبدا|تراکنش/g;
const rcvKw=t=>(String(t||'').match(RCVKW)||[]).length;
/* v111.8 سرعت (صاحب اپ: «دیر جواب می‌دهد»): عکس دوربین (۴۰۰۰px) یک بار به ۲۰۰۰px کوچک می‌شود (چرخاندن و خواندن روی همان)؛
   خواندن هر جهت همین که مبلغ و شبا پیدا شد می‌ایستد (stop)؛ کل بررسی یک عکس سقف زمانی دارد (RCVT) و جهت بعدی بعد از آن امتحان نمی‌شود */
const RCVT=24000;
function rcvSm(im){const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,k=Math.min(1,2000/Math.max(W,H));if(k>=1)return im;const c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);return c}
async function rcvOne(u,ev,tick){let im;try{im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=u})}catch(e){return {t:'unk',a:0,c:0}}
  im=rcvSm(im);const t0=performance.now(),ax=rcvAxis(im),ord=ax?[270,90,0]:[0,270,90];let best={t:'unk',a:0,c:0};const W=await ocrWorker();
  const stop=(t,P)=>{const r=ev(t,P||{},null);return r.t==='ok'&&!r.pre||r.t==='grp'};
  for(let n=0;n<ord.length;n++){if(n&&performance.now()-t0>RCVT)break;tick&&tick(n);const d=ord[n];let R;try{R=await rcpRead(d?rcvRot(im,d):(im instanceof HTMLCanvasElement?im:u),W,{maxTries:n?1:2,budgetMs:n?9000:14000,stop})}catch(e){continue}
    const r=ev(R.text||'',R.parsed||{},R.fd);r.deg=d;r.kw=rcvKw(R.text);if(RCVP[r.t]>RCVP[best.t]||(RCVP[r.t]===RCVP[best.t]&&(r.c>best.c||(r.c===best.c&&(r.ib||0)>(best.ib||0)))))best=r;
    /* متن در همین جهت درست خوانده شد (چند کلمه رسید) → چرخاندن بی‌فایده است */if(r.kw>=3&&RCVP[best.t]<=RCVP[r.t]&&!(r.t==='fill'&&r.c<.8))break;
    if(best.t==='ok'||best.t==='grp'||best.t==='ibx'||best.t==='grq'||(best.c>=.85&&RCVP[best.t]>=3))break}
  return best}
const rcvQ=eid=>{const e=entries.find(z=>String(z.id)===String(eid));return e?entBI(e):null};
/* شروع: بعد از افزودن عکس به رسید واریز بانکی (15b) */
function rcvRun(eid,keys,urls){if(!keys||!keys.length||!can('track'))return;if(RCVB){RCVQ.push([eid,keys,urls]);return}RCVB=1;rcvGo(eid,keys,urls).catch(e=>{rcvPill('');if(typeof toastBg==='function')toastBg('بررسی رسید انجام نشد',true)}).finally(()=>{RCVB=0;const n=RCVQ.shift();if(n)rcvRun(...n)})}
function rcvPill(s){let p=$('rcvp');if(!s){if(p)p.remove();return}if(!p){p=document.createElement('div');p.id='rcvp';p.setAttribute('role','status');document.body.appendChild(p)}p.innerHTML=`<i class="rcvsp"></i><span>${s}</span>`}
async function rcvGo(eid,keys,urls){const q0=rcvQ(eid);if(!q0)return;const nm=q0.it.name||'';const out=[];
  for(let i=0;i<keys.length;i++){const lab='بررسی رسید «'+esc(nm)+'»'+(keys.length>1?' · '+toFa(i+1)+' از '+toFa(keys.length):'');rcvPill(lab+'…');
    const r=await rcvOne(urls[i],(t,P,F)=>{const q=rcvQ(eid);return q?rcvEval(q,t,P,F):{t:'unk',a:0,c:0}},n=>rcvPill(lab+(n?' · چرخاندن عکس':'')+'…'));out.push({k:keys[i],u:urls[i],r})}
  rcvPill('');rcvDecide(eid,out)}
/* تصمیم: ثبت نتیجه هر عکس در it.rv، بعد تأیید / هشدار / سپردن به کاربر */
function rcvDecide(eid,out){const q=rcvQ(eid);if(!q)return;const it=q.it,A=+it.amount||0,rv=it.rv&&typeof it.rv==='object'?it.rv:{},now=new Date().toISOString();
  out.forEach(o=>{rv[o.k]={t:o.r.t,a:o.r.a||0,at:now,by:who(),...(o.r.ck?{ck:o.r.ck}:{})}});const live=new Set(itImgs(q.b,it));Object.keys(rv).forEach(k=>{if(!live.has(k))delete rv[k]});it.rv=rv;saveB();/* v118.3: پنجره رسید (اگر باز است) نتیجه بررسی را همان لحظه نشان دهد */try{if(GAL&&GAL.k==='it'&&String(GAL.eid)===String(eid)&&$('sheet').querySelector('.galg'))$('sheet').innerHTML=galHTML(),galThumbs()}catch(e){}
  const best=out.reduce((b,o)=>!b||RCVP[o.r.t]>RCVP[b.r.t]?o:b,null),r=best.r;
  const sum=Object.values(rv).filter(v=>['ok','part','man'].includes(v.t)).reduce((s,v)=>s+(v.t==='ok'?A:v.a),0);
  if(r.t==='grp')return rcvOk(eid,best,r.G);
  if(r.t==='ok'||(sum===A&&out.some(o=>o.r.t==='part')))return rcvOk(eid,best,[],r.t==='ok'?'':'multi');
  const img=`<span class="rcvim" style="background-image:url(${best.u})"></span>`,exp=`<span>مبلغ واریزی</span><b>${fmt(A)} تومان</b><small>${rcvR(A)}</small>`,CK=rcvCkH(r,it);
  /* v118.3: مبلغ درست است ولی شبای مقصد و نام صاحب حساب روی رسید خوانده نشد → یک لمس کاربر (شبای مبدای مغازه دیگر «فرق دارد» نمی‌شود) */
  if(r.t==='amt')return askWarn({kind:'warn',ico:'info',t:'مبلغ رسید درست است',sub:'شبای مقصد و نام صاحب حساب را روی عکس نگاه کنید و تأیید کنید',h:`<div class="rcvc">${img}<div class="rcvg">${exp}</div></div>${CK}`,ok:'فعلاً نه',goT:'رسید درست است · تأیید',goMain:1,go:()=>rcvOk(eid,best,[],'man')});
  if(r.t==='ibx')return askWarn({kind:'warn',ico:'alert',t:'مبلغ درست است ولی شبای مقصد فرق دارد',sub:esc(it.name||''),h:`<div class="rcvc">${img}<div class="rcvg">${exp}<span>شبای مقصد رسید</span><b class="ltr">${esc(r.tI)}</b><small>شبای واریزی: <span class="ltr">${esc(rcvIbOf(it))}</span></small></div></div>${CK}`,ok:'بررسی می‌کنم',goT:'رسید درست است · تأیید',goMain:1,go:()=>rcvOk(eid,best,[],'man')});
  if(r.t==='grq'){const its=[it,...r.G.map(j=>q.b.items[j])];return askWarn({kind:'info',ico:'info',t:'این رسید برای '+toFa(its.length)+' واریزی است؟',sub:'مبلغ رسید با جمع این واریزی‌ها یکی است',h:`<div class="rcvc">${img}<div class="rcvg"><span>روی رسید</span><b>${rcvR(r.a)}</b><small>برابر ${fmt(r.a)} تومان</small>${its.map(x=>`<span>${esc(x.name||'')}</span><b>${fmt(+x.amount||0)}</b>`).join('')}</div></div>`,ok:'نه',goT:'بله · همه تأیید شود',goMain:1,go:()=>rcvOk(eid,best,r.G,'man')})}
  if(r.t==='bad')return askWarn({kind:'err',ico:'alert',t:'مبلغ رسید با واریزی یکی نیست',sub:esc(it.name||''),h:`<div class="rcvc">${img}<div class="rcvg"><span>روی رسید</span><b class="rd">${rcvR(r.a)}</b><small>برابر ${fmt(r.a)} تومان</small>${exp}</div></div>${CK}<button type="button" class="rcvdel" data-act="rcvDel" data-e="${esc(String(eid))}" data-k="${esc(best.k)}">${ic('trash')} حذف این عکس از رسیدها</button>`,ok:'متوجه شدم',goT:'با این حال تأیید',go:()=>rcvOk(eid,best,[],'man')});
  if(r.t==='part'){const rest=A-sum;return askWarn({kind:'info',ico:'info',t:'رسید بخشی از مبلغ است',sub:esc(it.name||''),h:`<div class="rcvc">${img}<div class="rcvg"><span>این رسید</span><b>${fmt(r.a)} تومان</b><small>${rcvR(r.a)}</small><span>جمع رسیدها</span><b>${fmt(sum)} از ${fmt(A)}</b><small>${rest>0?'مانده '+fmt(rest)+' تومان · رسید بعدی را اضافه کنید':'بیشتر از مبلغ واریزی'}</small></div></div>${CK}`,ok:'رسید بعدی را می‌زنم',goT:'همین کافی است · تأیید',go:()=>rcvOk(eid,best,[],'man')})}
  /* ناخوانا: تأیید با کاربر */
  return askWarn({kind:'warn',ico:'info',t:r.rd||r.alt?'مبلغ رسید را مطمئن نخواندم':'مبلغ رسید خوانا نبود',sub:r.ib?'شبای مقصد روی رسید درست است؛ فقط مبلغ را روی عکس نگاه کنید':'عکس را نگاه کنید؛ اگر این مبلغ روی رسید هست تأیید کنید',h:`<div class="rcvc">${img}<div class="rcvg">${exp}${r.rd?`<span>خوانده شد · مطمئن نیست</span><b>${rcvR(r.rd)}</b>`:''}${it.tn?`<span>پیگیری</span><b class="ltr">${esc(it.tn)}</b>`:''}</div></div>${CK}`,ok:'فعلاً نه',goT:'روی رسید همین است · تأیید',goMain:1,go:()=>rcvOk(eid,best,[],'man')})}
/* تأیید واریزی (و واریزی‌های گروه) + اعلام */
function rcvOk(eid,best,G,how){const q=rcvQ(eid);if(!q)return;const b=q.b,now=new Date().toISOString(),L=[q.i,...(G||[])],prev=[];
  if(b.closed){toast('رسید درست است · لیست بسته شده و وضعیتش عوض نمی‌شود');return}
  for(const j of L){const x=b.items[j];if(!x)continue;prev.push({j,st:x.st,at:x.at,tn:x.tn||'',imgs:Array.isArray(x.imgs)?x.imgs.slice():null,img:x.img});
    if(j!==q.i){const K=itImgs(b,x);if(!K.includes(best.k)){K.push(best.k);x.imgs=K;x.img=true}}
    x.rv=x.rv&&typeof x.rv==='object'?x.rv:{};if(how==='man'||!x.rv[best.k]||x.rv[best.k].t==='unk'){const c0=x.rv[best.k]&&x.rv[best.k].ck;x.rv[best.k]={t:how==='man'?'man':'ok',a:+x.amount||0,at:now,by:who(),...(c0?{ck:c0}:{})}}
    if(x.st!=='ok'){x.st='ok';x.at=now;x.okRc=how==='man'?'man':'auto'}
    /* v118.3: شماره پیگیری خوانده‌شده از رسید، اگر خالی بود */if(j===q.i&&!x.tn&&best.r&&best.r.ck&&best.r.ck.tn)x.tn=best.r.ck.tn}
  saveB();const its=L.map(j=>b.items[j]).filter(Boolean),tot=its.reduce((s,x)=>s+(+x.amount||0),0);
  logA('edit',how==='man'?'تأیید واریز با رسید (دستی)':'تأیید خودکار واریز با رسید',its.map(x=>x.name).join('، ')+' | '+fmt(tot)+' تومان',{ids:its.map(x=>x.id),imgs:[best.k]});
  if(typeof batchId!=='undefined'&&batchId===b.id&&typeof itemIdx!=='undefined'&&L.includes(itemIdx)&&$('itstp')){tmpSt='ok';try{itStPaint()}catch(e){}}
  try{galRefresh()}catch(e){}if(['ent','lday'].includes(cur)&&!$('itstp')){const v=$('view'),y=v.scrollTop;render();v.scrollTop=y}
  const was=prev.every(p=>p.st==='ok');RCVU=was?null:{b:b.id,prev};const img=`<span class="rcvim" style="background-image:url(${best.u})"></span>`;
  askWarn({kind:'ok',ico:'check',t:was?'رسید درست است':how==='man'?'واریزی تأیید شد':its.length>1?'رسید درست است · '+toFa(its.length)+' واریزی تأیید شد':'رسید درست است · واریزی تأیید شد',sub:how==='multi'?'جمع رسیدها با مبلغ واریزی یکی است':'',
    h:`<div class="rcvc">${img}<div class="rcvg">${its.map(x=>`<span>${esc(x.name||'')}</span><b>${fmt(+x.amount||0)} تومان</b><small>${rcvR(+x.amount||0)}${how!=='man'&&(x!==its[0]||(best.r&&best.r.ib))?' · شبای مقصد درست است':''}</small>`).join('')}</div></div>${best.r&&best.r.ck?rcvCkH(best.r,q.it):''}`,
    ok:'عالی',...(was?{}:{goT:'لغو تأیید',go:rcvUndo}),auto:9000})}
let RCVU=null;
function rcvUndo(){const u=RCVU;RCVU=null;if(!u)return;const b=batches.find(z=>z.id===u.b);if(!b||b.closed)return;
  u.prev.forEach(p=>{const x=b.items[p.j];if(!x)return;x.st=p.st;x.at=p.at;if('tn' in p){if(p.tn)x.tn=p.tn;else delete x.tn}if(p.j!==u.prev[0].j){if(p.imgs)x.imgs=p.imgs;else delete x.imgs;x.img=p.img}delete x.okRc});
  saveB();logA('edit','لغو تأیید خودکار رسید',b.items[u.prev[0].j]?b.items[u.prev[0].j].name:'',{});if(batchId===b.id&&$('itstp')){tmpSt=u.prev[0].st==='ok'?'ok':'pending';try{itStPaint()}catch(e){}}
  try{galRefresh()}catch(e){}if(['ent','lday'].includes(cur)&&!$('itstp')){const v=$('view'),y=v.scrollTop;render();v.scrollTop=y}toast('تأیید برداشته شد')}
ACT.rcvDel=d=>{const q=rcvQ(d.e);if(!q)return;const K=itImgs(q.b,q.it).filter(k=>k!==d.k);q.it.imgs=K;q.it.img=K.length>0;if(q.it.rv)delete q.it.rv[d.k];q.it.at=new Date().toISOString();saveB();
  logA('edit','حذف رسید نادرست',q.it.name||'',{ids:[q.it.id]});ACT.warnX();try{galRefresh()}catch(e){}toast('عکس از رسیدها برداشته شد')};

/* v118.3 (صاحب اپ: «برای این قسمت هم دکمه تأیید می‌خواهم، برای واریزی‌هایی که عکس را می‌فرستم»): پنجره «رسید واریز بانکی» زیر عکس‌ها
   وضعیت همین واریزی را دارد — تأییدنشده: نتیجه بررسی آخرین عکس (مبلغ، شبای مقصد، صاحب حساب، مبدا، پیگیری) + «تأیید واریز» و «بررسی دوباره»؛
   تأییدشده: چه کسی/کی (خودکار با رسید یا دستی) + «لغو تأیید». لیست بسته: فقط وضعیت. */
function rcvGalBar(){if(!GAL||GAL.k!=='it')return '';const q=rcvQ(GAL.eid);if(!q)return '';const it=q.it,K=itImgs(q.b,it),rv=it.rv&&typeof it.rv==='object'?it.rv:{},lk=[...K].reverse().find(k=>rv[k]&&rv[k].ck),v=lk&&rv[lk],tk=can('track'),cl=q.b.closed;
  /* v118.5: تأیید / لغو تأیید در سرتیتر پنجره است (rcvGalHd)؛ این کارت فقط وضعیت، فهرست بررسی و «بررسی دوباره» */
  if(it.st==='ok'){const by=it.okRc==='auto'?'خودکار با رسید':it.okRc==='man'?'دستی با رسید':'';return `<div class="rcvgb ok"><div class="rcvgs"><i>${ic('check')}</i><span><b>واریز تأیید شده</b><small>${[by,it.at?dates(String(it.at).slice(0,10)).fa+' '+toFa(String(it.at).slice(11,16)):''].filter(Boolean).join(' · ')}</small></span></div>${v?rcvCkH({ck:v.ck,a:v.a},it):''}${cl?'<small class="rcvgn">لیست بسته شده؛ وضعیت عوض نمی‌شود</small>':''}</div>`}
  const st=it.st==='fail'?'«انجام نشد» ثبت شده':'در انتظار تأیید',ag=tk&&!cl&&K.length;
  return `<div class="rcvgb"><div class="rcvgs"><i>${ic('info')}</i><span><b>${st}</b><small>${K.length?v?'نتیجه بررسی خودکار آخرین عکس':tk&&!cl?'عکس رسید را نگاه کنید و از بالا «تأیید واریز» را بزنید':'عکس رسید را نگاه کنید':'اول عکس رسید را اضافه کنید'}</small></span>${ag?`<button type="button" class="rcvgu rb" data-act="rcvAgain" aria-label="بررسی دوباره رسید">${ic('refresh')}<span>بررسی دوباره</span></button>`:''}</div>${v?rcvCkH({ck:v.ck,a:v.a},it):''}
  ${cl?'<small class="rcvgn">لیست بسته شده؛ وضعیت عوض نمی‌شود</small>':''}</div>`}
/* v118.5: دکمه سرتیتر پنجره رسید — در انتظار + عکس = «تأیید واریز» سبز؛ تأییدشده = «لغو تأیید» */
function rcvGalHd(){if(!GAL||GAL.k!=='it'||typeof can!=='function'||!can('track'))return '';const q=rcvQ(GAL.eid);if(!q||q.b.closed)return '';const it=q.it;
  if(it.st==='ok')return `<button type="button" class="xgo xtop rcvhu" data-act="rcvUn" aria-label="لغو تأیید واریز">${ic('undo')}<span>لغو تأیید</span></button>`;
  return itImgs(q.b,it).length?`<button type="button" class="xgo xtop rcvho" data-act="rcvMan" aria-label="تأیید واریز">${ic('check')}<span class="l">تأیید واریز</span><span class="s">تأیید</span></button>`:''}
ACT.rcvMan=async()=>{if(!GAL||GAL.k!=='it'||!can('track'))return;const eid=GAL.eid,q=rcvQ(eid);if(!q)return;const K=itImgs(q.b,q.it);if(!K.length){toast('اول عکس رسید را اضافه کنید',true);return}
  const k=K[K.length-1],u=await imgGet(k).catch(()=>''),rv=q.it.rv||{};rcvOk(eid,{k,u:u||'',r:rv[k]&&rv[k].ck?{ck:rv[k].ck,a:rv[k].a}:{}},[],'man')};
ACT.rcvUn=()=>{if(!GAL||GAL.k!=='it'||!can('track'))return;const eid=GAL.eid,q0=rcvQ(eid);if(!q0||q0.b.closed||q0.it.st!=='ok')return;
  askWarn({kind:'warn',ico:'alert',t:'تأیید این واریز برداشته شود؟',sub:esc(q0.it.name||'')+' · '+fmt(+q0.it.amount||0)+' تومان',ok:'نه',goT:'بله · لغو تأیید',go:()=>rcvUn0(eid)})};
function rcvUn0(eid){const q=rcvQ(eid);if(!q||q.b.closed||q.it.st!=='ok')return;
  const x=q.it;x.st='pending';x.at=new Date().toISOString();delete x.okRc;saveB();logA('edit','لغو تأیید واریز',(x.name||'')+' | '+fmt(+x.amount||0)+' تومان',{ids:[x.id]});
  if(typeof batchId!=='undefined'&&batchId===q.b.id&&$('itstp')){tmpSt='pending';try{itStPaint()}catch(e){}}try{galRefresh()}catch(e){}toast('تأیید برداشته شد')}
ACT.rcvAgain=async()=>{if(!GAL||GAL.k!=='it'||!can('track'))return;const eid=GAL.eid,q=rcvQ(eid);if(!q)return;const K=itImgs(q.b,q.it);if(!K.length)return;const U=[];for(const k of K)U.push(await imgGet(k).catch(()=>''));
  const L=K.map((k,i)=>[k,U[i]]).filter(o=>o[1]);if(!L.length){toast('عکس‌ها روی این گوشی نیست',true);return}rcvRun(eid,L.map(o=>o[0]),L.map(o=>o[1]))};
