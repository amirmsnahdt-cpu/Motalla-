/* ---- v122.2 مناسبت‌های تقویم ----
   صاحب اپ (عکس «مناسبت‌های تقویم» کیمیا که «هیچ نتیجه‌ای» داد): «مناسبت‌های تقویم را می‌خواهم که دقیق کار کند و مناسبت‌ها را به ما بگوید».
   شمسی: تبدیل خود برنامه (j2g/g2j). قمری: تقویم قمری رسمی ایران (نه ام‌القری عربستان که گاهی یک روز فرق دارد) از جدول CEVH؛
   تا پایان ۱۴۰۵ (CEVH.off) رسمی است، بعدش «پیش‌بینی»؛ بعد از پایان جدول از تقویم قمری مرورگر و «تقریبی». میلادی: مستقیم.
   تعطیل‌ها قرمز (بانک‌ها بسته‌اند — برای روز واریز مهم است)، روزهای مهم فروش طلا (روز زن و مادر، روز پدر، ازدواج، یلدا، سپندارمذگان، ولنتاین…) طلایی.
   همین داده در تقویم انتخاب تاریخ (calHTML: روز تعطیل قرمز + فهرست مناسبت‌های ماه) و نوار کوچک صفحه اصلی (cevHomeHTML) هم هست. */
const HJM=['محرم','صفر','ربیع‌الاول','ربیع‌الثانی','جمادی‌الاول','جمادی‌الثانی','رجب','شعبان','رمضان','شوال','ذی‌القعده','ذی‌الحجه'];
let HJS=null;
/* شروع ماه‌های قمری: [سال، ماه، روز شروع میلادی، طول، a: ۰ رسمی / ۱ پیش‌بینی / ۲ تقریبی] */
function hjS(){if(HJS)return HJS;const L=[];let d=CEVH.g0,y=CEVH.y0,m=1;for(const b of CEVH.b){const n=b==='1'?30:29;L.push({y,m,s:d,n,a:d>CEVH.off?1:0});d=isoAdd(d,n);if(++m>12){m=1;y++}}
  /* بعد از جدول رسمی: تقویم قمری مرورگر (ام‌القری) — تقریبی */
  try{const F=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{year:'numeric',month:'numeric',day:'numeric'}),P=iso=>{const o={};F.formatToParts(new Date(iso+'T12:00:00')).forEach(x=>o[x.type]=+x.value);return o};
    let last={y:m===1?y:y,m,s:d,n:30,a:2};L.push(last);let cur=isoAdd(d,1);for(let i=0;i<1300;i++){const o=P(cur);if(o.day===1&&o.year>0){last.n=Math.round((new Date(cur+'T12:00:00')-new Date(last.s+'T12:00:00'))/864e5);if(last.n<29||last.n>30)last.n=Math.min(30,Math.max(29,last.n));const ny=last.m===12?last.y+1:last.y,nm=last.m%12+1;last={y:ny,m:nm,s:cur,n:30,a:2};L.push(last);cur=isoAdd(cur,25);continue}cur=isoAdd(cur,1)}L.pop()}catch(_){}
  return HJS=L}
/* تاریخ قمری یک روز (null = بیرون از جدول) */
function hjOf(iso){const L=hjS();let lo=0,hi=L.length-1,f=-1;while(lo<=hi){const k=(lo+hi)>>1;if(L[k].s<=iso){f=k;lo=k+1}else hi=k-1}if(f<0)return null;const M=L[f],d=Math.round((new Date(iso+'T12:00:00')-new Date(M.s+'T12:00:00'))/864e5)+1;if(d>M.n&&f===L.length-1)return null;return {y:M.y,m:M.m,d,a:M.a}}
const hjTx=h=>h?toFa(h.d)+' '+HJM[h.m-1]:'';
const cevDow=iso=>new Date(iso+'T12:00:00').getDay();
/* روز یک رویداد در یک ماهِ معلوم: روزهای ماه داده‌شده (لیست iso)؛ d>0 همان روز، ۰ آخر ماه، کدهای روز هفته */
function cevPick(days,d){if(!days.length)return '';if(d>0)return days[d-1]||'';if(d===0)return days[days.length-1];
  if(d<=-1000){const v=-1000-d,w=v%10-1,k=Math.floor(v/10);for(let i=days.length-1;i>=0;i--)if(cevDow(days[i])===w)return k?isoAdd(days[i],-k):days[i];return ''}
  const v=-100-d,n=Math.floor(v/10),w=v%10-1;let c=0;for(const x of days)if(cevDow(x)===w&&++c===n)return x;return ''}
const cevPDays=(y,m)=>{const n=jDays(y,m),L=[];for(let d=1;d<=n;d++){const[a,b,c]=j2g(y,m,d);L.push(a+'-'+p2(b)+'-'+p2(c))}return L};
const cevGDays=(y,m)=>{const L=[],n=new Date(y,m,0).getDate();for(let d=1;d<=n;d++)L.push(y+'-'+p2(m)+'-'+p2(d));return L};
/* همه مناسبت‌های بازه [f,t] به ترتیب روز: {iso,t (عنوان),f (پرچم),c (تقویم),a (قمری پیش‌بینی/تقریبی)} */
let CEVC=null;
function cevList(f,t){const k=f+'|'+t;if(CEVC&&CEVC.k===k)return CEVC.L;const R=[],add=(iso,e,a)=>{if(iso&&iso>=f&&iso<=t)R.push({iso,t:e[1],f:e[0],c:e[2],a:a||0})};
  const[y0]=g2j(f),[y1]=g2j(t),PD=new Map(),pd=(y,m)=>{const q=y+'/'+m;if(!PD.has(q))PD.set(q,cevPDays(y,m));return PD.get(q)};
  const HL=hjS().filter(M=>isoAdd(M.s,M.n-1)>=f&&M.s<=t);
  for(const e of CEV){const[,,c,m,d,yy]=e;
    if(c==='P'){for(let y=y0;y<=y1;y++){if(yy&&yy!==y)continue;add(cevPick(pd(y,m),d),e)}}
    else if(c==='G'){for(let y=+f.slice(0,4);y<=+t.slice(0,4);y++)add(cevPick(cevGDays(y,m),d),e)}
    else for(const M of HL){if(M.m!==m)continue;const days=[];for(let i=0;i<M.n;i++)days.push(isoAdd(M.s,i));add(cevPick(days,d),e,M.a)}}
  R.sort((a,b)=>a.iso.localeCompare(b.iso)||((b.f&1)-(a.f&1))||((b.f&2)-(a.f&2)));CEVC={k,L:R};return R}
/* روزهای تعطیل رسمی یک ماه شمسی (برای تقویم انتخاب تاریخ) */
function cevHolSet(y,m){try{const D=cevPDays(y,m);return new Set(cevList(D[0],D[D.length-1]).filter(e=>e.f&1).map(e=>e.iso))}catch(_){return null}}
const cevRel=iso=>{const n=Math.round((new Date(iso+'T12:00:00')-new Date(todayISO()+'T12:00:00'))/864e5);return n===0?'امروز':n===1?'فردا':n===2?'پس‌فردا':n===-1?'دیروز':n>0?toFa(n)+' روز دیگر':toFa(-n)+' روز پیش'};
const cevTt=s=>s.replace(/\s*\((\d|[۰-۹])[^)]*ه\.?[قش]\)/g,'').replace(/\s*\([^()]*سال (?:قبل|بعد) از هجرت\)/g,'').replace(/\s+/g,' ').trim();
/* ---------- گزارش «مناسبت‌های تقویم» ---------- */
function cevRange(p){const t=todayISO();if(p==='td')return [t,t];if(p==='tm')return [isoAdd(t,1),isoAdd(t,1)];
  if(p==='wk'){const w=(cevDow(t)+1)%7;return [isoAdd(t,-w),isoAdd(t,6-w)]}/* هفته ایرانی: شنبه تا جمعه */
  if(p==='m'){const[y,m]=g2j(t),[a,b,c]=j2g(y,m,1),[e,f,g]=j2g(y,m,jDays(y,m));return [a+'-'+p2(b)+'-'+p2(c),e+'-'+p2(f)+'-'+p2(g)]}
  return [t,isoAdd(t,365)]}
RPF.cal=function(){const C=RPC.cal,[f,t]=cevRange(C.pr),k=C.k||'a',L0=cevList(f,t),L=L0.filter(e=>k==='h'?(e.f&1):k==='i'?(e.f&3):true),td=todayISO();
  const nx=cevList(td,isoAdd(td,400)).find(e=>e.f&1),tdE=cevList(td,td).filter(e=>e.f&3);
  const seg=`<div class="seg rpseg2 rpkx cevp">${[['td','امروز'],['tm','فردا'],['wk','این هفته'],['m','این ماه'],['all','یک سال']].map(([v,l])=>`<button class="${C.pr===v?'on':''}" data-act="rp2Set" data-f="pr" data-v="${v}">${l}</button>`).join('')}</div>`
   +`<div class="seg rpseg3 cevk">${[['a','همه'],['h','تعطیل‌ها'],['i','روزهای فروش']].map(([v,l])=>`<button type="button" class="${k===v?'on':''}" data-act="rp2Set" data-f="k" data-v="${v}">${l}</button>`).join('')}</div>`;
  const D=new Map();L.forEach(e=>{if(!D.has(e.iso))D.set(e.iso,[]);D.get(e.iso).push(e)});
  let h='';for(const [iso,E] of D){const dd=dates(iso),hj=hjOf(iso),hol=E.some(e=>e.f&1)||cevDow(iso)===5;
    h+=`<div class="fday cevd${hol?' hol':''}${iso===td?' td':''}"><b>${esc(dd.wd)}، ${esc(dd.fa)}</b><small>${hj?esc(hjTx(hj))+' · ':''}${esc(cevRel(iso))}${hol?' · <em>تعطیل</em>':''}</small></div>`;
    E.forEach(e=>{const tag=[e.f&1?'<i class="r">تعطیل رسمی</i>':'',e.f&2?'<i class="a">مهم برای فروش</i>':'',e.c==='H'?`<i class="b">قمری${e.a===1?' · پیش‌بینی':e.a===2?' · تقریبی':''}</i>`:e.c==='G'?'<i>میلادی</i>':'',e.f&4?'<i>ایران باستان</i>':''].join('');
      h+=rpRow({cls:'tall cevr'+(e.f&1?' hl':e.f&2?' im':''),av:`<i class="rpav ${e.f&1?'r':e.f&2?'g':'b'}">${ic(e.f&1?'cal':e.f&2?'ring':'list')}</i>`,t:esc(cevTt(e.t)),s:`<span class="rppl">${tag}</span>`})})}
  const nd=nx?Math.round((new Date(nx.iso+'T12:00:00')-new Date(td+'T12:00:00'))/864e5):0;
  return rpBar2({nf:1})+seg+rpSum([['امروز',tdE.length?esc(cevTt(tdE[0].t)).slice(0,40):'مناسبتی نیست',tdE.some(e=>e.f&1)?'r':tdE.length?'a':'',esc(dates(td).wd)+' · '+esc(hjTx(hjOf(td)))],['تعطیل رسمی بعدی',nx?(nd?rpN(nd)+' روز دیگر':'امروز'):'—','r',nx?esc(cevTt(nx.t)).slice(0,46)+' · '+esc(dates(nx.iso).fa):''],['مناسبت در بازه',rpN(L.length),'',rpN(L.filter(e=>e.f&1).length)+' تعطیل رسمی']])
   +(h?`<div class="rpls cevl">${h}</div>`:rpNone(['در این بازه مناسبتی در تقویم رسمی نیست','«این ماه» یا «یک سال» را بزنید']))
   +`<div class="rpnote">${ic('info')} از تقویم رسمی ایران (مرکز تقویم دانشگاه تهران، ۱۴۰۵)؛ تاریخ‌های قمری با تقویم قمری رسمی ایران${hjS().some(M=>M.a&&M.s<=t&&isoAdd(M.s,M.n)>=f)?'؛ «پیش‌بینی» = بعد از ۱۴۰۵، ممکن است یک روز جابه‌جا شود':''}</div>`};
/* ---------- صفحه اصلی: مناسبت امروز/فردا و تعطیلی نزدیک (بانک‌ها) ---------- */
function cevHomeHTML(){try{const td=todayISO(),L=cevList(td,isoAdd(td,3)),a=L.find(e=>e.iso===td&&(e.f&3))||L.find(e=>e.iso===isoAdd(td,1)&&(e.f&3))||L.find(e=>e.f&1);if(!a)return '';
  const r=cevRel(a.iso),hl=a.f&1;return `<button type="button" class="bhev${hl?' hl':''}" data-act="cevGo">${ic(hl?'cal':'ring')}<span><b>${esc(r)}${hl?' تعطیل رسمی':''}</b> · ${esc(cevTt(a.t))}</span></button>`}catch(_){return ''}}
ACT.cevGo=()=>{RPC.cal.pr='wk';ACT.rpGo({k:'cal'})};
/* ---------- تقویم انتخاب تاریخ: مناسبت‌های ماهِ باز ---------- */
function cevCalH(y,m){try{const D=cevPDays(y,m),L=cevList(D[0],D[D.length-1]).filter(e=>e.f&3);if(!L.length)return '';
  return `<div class="calev">${L.map(e=>`<div class="${e.f&1?'hl':'im'}"><b>${toFa(g2j(e.iso)[2])}</b><span>${esc(cevTt(e.t))}</span>${e.f&1?'<em>تعطیل</em>':''}</div>`).join('')}</div>`}catch(_){return ''}}
