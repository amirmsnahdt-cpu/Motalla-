/* ============ v117.4 «تاریخچه کارها» به سبک کیمیا (خواسته صاحب اپ: «به تفکیک همه چی لیست شده؛ با زدن روی سند و همان قسمت می‌رود؛
   میخوام تاریخچه به این شکل درست و رفته رفته باشه») ============
   ۱) ثبت «قبلی ← جدید»: هر کار کاربر (15zl: AUDC) نسخه اول هر رکوردی را که عوض می‌کند نگه می‌دارد (AUDC.o)؛ در پایان کار
      audChg فرق‌ها را فیلد به فیلد می‌سازد و روی ردیف تاریخچه همان کار می‌گذارد (x.ch = [[رویداد، نوع، طرف، شناسه، فیلد، قبلی، جدید، پیوند]]).
      ردیفی که logA در همان کار نوشته تا پایان کار به سرور نمی‌رود (window.__audh در syncNow)، پس یک‌بار و کامل فرستاده می‌شود.
   ۲) صفحه: بازه تاریخ (پیش‌فرض امروز)، جستجو، رویداد (ثبت/ویرایش/حذف/وارد نشده)، «انتخاب» (کاربر، نوع، ترتیب)، ردیف‌های شماره‌دار
      به ترتیب زمان، هر ردیف با تغییرهایش؛ زدن ردیف = خود سند/واریزی/حساب. روزهای قدیمی‌تر از ۴۰۰ ردیف آخر گوشی از سرور (/api/audit). */
const HSMAX=26;
const hsS=v=>{if(v==null||v===''||v===false)return '';v=clean(String(v));return v.length>70?v.slice(0,69)+'…':v};
const hsM=r=>{r=Math.round(+r||0);return !r?'تسویه':fmt(Math.abs(r))+' تومان '+(r>0?'بدهکاریم':'طلبکاریم')};
const hsG=g=>{g=Math.round((+g||0)*1000)/1000;return !g?'تسویه':wFmt(Math.abs(g))+' گرم '+(g>0?'بدهکاریم':'طلبکاریم')};
const hsD=v=>{try{return v?dates(v).fa:''}catch(e){return hsS(v)}};
function hsP(out,ev,k,s,r,f,o,n,l){if(out.length>=HSMAX)return;o=hsS(o);n=hsS(n);if(o===n&&ev==='e')return;out.push([ev,k,hsS(s),r==null||r===''?'':toFa(String(r)),f,o,n,l||0])}
/* خلاصه اثر یک سند */
function hsEff(t){try{const d=txD(t),P=[];if(Math.round(d.r))P.push(hsM(d.r));if(Math.abs(+d.g||0)>=.0005)P.push(hsG(d.g));if(d.x)for(const k in d.x)if(+d.x[k])P.push(qFmt(Math.abs(d.x[k]))+' '+((XA[k]||{}).s||k)+' '+(d.x[k]>0?'بدهکاریم':'طلبکاریم'));return P.join(' · ')||'بدون اثر بر مانده'}catch(e){return ''}}
const hsDT=t=>{try{return t.type==='inv'?invTitle(t).replace(/\s*[\d۰-۹]+\s*$/,'').trim()||'سند':({buy:'خرید',sell:'فروش',pin:'دریافت',pout:'پرداخت',gin:'دریافت طلا',gout:'تحویل طلا',xf:'انتقال',cv:'تبدیل'})[t.type]||'سند'}catch(e){return 'سند'}};
// v132.2 خواسته صاحب اپ، در پنجرهٔ سند مبلغ انتهای شرح بلند قطع نشود
function hsRowsL(t,full=false){if(!t||t.type!=='inv')return [];try{return stmtLines(t).map(L=>{const[ty,nm,q,u,,,,,amt]=L,qq=+q?(u==='گرم'?wFmt(q):qFmt(q))+' '+(u||''):'';const text=[String(nm||'').startsWith(ty)?'':ty,nm,qq].filter(Boolean).join(' ')+(+amt?' · '+fmt(Math.abs(amt)):'');return full?text:hsS(text)})}catch(e){return []}}
/* ردیف‌های دو نسخه یک سند: آنچه کم شد، آنچه اضافه شد (هم‌نوع و هم‌نام = یک ردیف «ویرایش») */
function hsRowDiff(a,b){const A=hsRowsL(a),B=hsRowsL(b),cnt=new Map();B.forEach(x=>cnt.set(x,(cnt.get(x)||0)+1));const del=[];A.forEach(x=>{const n=cnt.get(x)||0;if(n)cnt.set(x,n-1);else del.push(x)});
  const cnt2=new Map();A.forEach(x=>cnt2.set(x,(cnt2.get(x)||0)+1));const add=[];B.forEach(x=>{const n=cnt2.get(x)||0;if(n)cnt2.set(x,n-1);else add.push(x)});
  const key=s=>s.split(' ').slice(0,2).join(' '),P=[];for(const d of del){const i=add.findIndex(x=>key(x)===key(d));if(i>=0){P.push([d,add[i]]);add.splice(i,1)}else P.push([d,''])}add.forEach(x=>P.push(['',x]));return P}
/* ---- حساب مشتری / بانکی و سندهایش ---- */
const HSCF=[['name','نام'],['title','عنوان'],['phone','تلفن',v=>v?toFa(v):''],['nid','کد ملی',v=>v?toFa(v):''],['grp','نوع حساب'],['cno','شماره مشتری',v=>v?toFa(v):''],['note','یادداشت'],['card','کارت',v=>v?toFa(v):''],['iban','شبا'],['bank','بانک'],['srcId','منبع واریز',v=>v==null?'':(typeof srcName==='function'?srcName(v):v)]];
function hsCu(o,n,out){const c=n||o;if(!c)return;const nm=cuName(c)||c.name||'',bk=c.grp==='بانک',K=bk?'bank':'acc',cn=c.cno||'';
  const L=(ev,f,a,b,k,ref,l)=>hsP(out,ev,k||K,nm,ref!==undefined?ref:cn,f,a,b,l||['a',c.id]);
  if(!o)L('n',bk?'حساب بانکی تازه':'حساب تازه','',[c.name,c.grp,c.phone?toFa(c.phone):''].filter(Boolean).join(' · '));
  else if(!n)L('d',bk?'حساب بانکی':'حساب',nm,'');
  else{if(!o.del&&n.del)L('d','حذف حساب',nm,'');else if(o.del&&!n.del)L('n','بازگردانی حساب','',nm);
    for(const [k,lab,f] of HSCF){const a=o[k],b=n[k];if(sj(a)!==sj(b))L('e',lab,f?f(a):a,f?f(b):b)}}
  const Om=new Map(((o&&o.txs)||[]).map(t=>[String(t.id),t])),Nm=new Map(((n&&n.txs)||[]).map(t=>[String(t.id),t])),ed=new Set();
  const dl=t=>['c',c.id,t.id],DN=(t,lab)=>{L('n',hsDT(t),'',(lab?lab+' · ':'')+hsEff(t),'doc',t.no||'',dl(t));hsPhotoLog(out,null,t,'doc',nm,t.no,dl(t));hsRowsL(t).slice(0,8).forEach(r=>L('n','ردیف','',r,'doc',t.no||'',dl(t)))},
    DD=t=>L('d',hsDT(t),hsEff(t),'','doc',t.no||'',['a',c.id]),
    DE=(a,b)=>{const n0=out.length,ref=b.no||a.no||'',l=dl(b);if(String(a.date||'')!==String(b.date||''))L('e','تاریخ سند',hsD(a.date),hsD(b.date),'doc',ref,l);
      if(+a.rate!==+b.rate&&(+a.rate||+b.rate))L('e','هر گرم ۱۸',a.rate?fmt(a.rate):'',b.rate?fmt(b.rate):'','doc',ref,l);
      hsPhotoLog(out,a,b,'doc',nm,ref,l);
      for(const [x,y] of hsRowDiff(a,b))L(x&&y?'e':x?'d':'n','ردیف',x,y,'doc',ref,l);
      const A=txD(a),B=txD(b);if(Math.round(A.r)!==Math.round(B.r))L('e','اثر سند · تومان',hsM(A.r),hsM(B.r),'doc',ref,l);if(Math.abs((+A.g||0)-(+B.g||0))>=.0005)L('e','اثر سند · طلا',hsG(A.g),hsG(B.g),'doc',ref,l);
      if(out.length===n0)L('e',hsDT(b),'','تغییر جزئی (تأیید، پیوند یا شماره)','doc',ref,l)};
  for(const [id,t] of Nm){if(Om.has(id)||t.del)continue;const p=t.edOf!=null&&Om.get(String(t.edOf));if(p){ed.add(String(t.edOf));DE(p,t)}else DN(t)}
  for(const [id,t] of Nm){const p=Om.get(id);if(!p||ed.has(id))continue;if(!p.del&&t.del)DD(p);else if(p.del&&!t.del)DN(t,'بازگردانی');else if(!t.del&&sj(p)!==sj(t))DE(p,t)}
  for(const [id,p] of Om)if(!Nm.has(id)&&!p.del&&!ed.has(id))DD(p);
  if(o&&n){const a=cuBal(o),b=cuBal(n);if(Math.round(a.R)!==Math.round(b.R))L('e','مانده حساب · تومان',hsM(a.R),hsM(b.R));if(Math.abs(a.G-b.G)>=.0005)L('e','مانده حساب · طلا',hsG(a.G),hsG(b.G));
    for(const k of new Set([...Object.keys(a.X||{}),...Object.keys(b.X||{})]))if((+a.X[k]||0)!==(+b.X[k]||0))L('e','مانده '+((XA[k]||{}).s||k),qFmt(Math.abs(+a.X[k]||0)),qFmt(Math.abs(+b.X[k]||0)))}}
/* ---- رکورد تنظیمات، اتیکت‌ها، کارتخوان‌ها (custs با sys) ---- */
// v133.0 خواسته صاحب اپ، نام فارسی دسترسی تکی در پیام تغییر و تاریخچه
const HSCFG={goods:'فهرست کالا',groups:'گروه‌ها',inv:'تنظیمات فاکتور',stm:'تنظیمات صورت‌حساب',gfee:'فی کالا',gstk:'موجودی کالا',gstkL:'',gcnt:'کالای شمارشی',labs:'آزمایشگاه‌ها',cmg:'قیمت فروش سکه',shop:'مشخصات مغازه',adj:'علت‌های اصلاح',accChk:'',gsh:'',cuT:'نوع حساب',gac:'',gacOne:'حساب‌های منتخب'};
function hsSys(o,n,out){const c=n||o;if(!c)return;
  if(c.sys==='bc'){const s=r=>r?[r.code,r.k,r.w?wFmt(r.w)+' گرم':'',r.ay?'عیار '+toFa(r.ay):''].filter(Boolean).join(' · '):'';hsP(out,!o?'n':!n||n.del?'d':'e','tag',c.k||'اتیکت',c.code||'','اتیکت',o?s(o):'',n&&!n.del?s(n):'',0);return}
  if(c.sys==='ch'){hsP(out,!o?'n':!n?'d':'e','bank',c.name||'کارتخوان','','کارتخوان',o?o.name:'',n?n.name:'',0);return}
  const K=new Set([...Object.keys(o||{}),...Object.keys(n||{})]);
  for(const k of K){if(['id','sys','at','updatedAt','by','ver'].includes(k)||HSCFG[k]==='')continue;const a=(o||{})[k],b=(n||{})[k];if(sj(a)===sj(b))continue;if(k==='txs'){hsCu({id:c.id,name:c.name,txs:o?.txs},{id:c.id,name:c.name,txs:n?.txs},out);continue}const lab=HSCFG[k]||k;
    if(a&&b&&typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)){for(const q of new Set([...Object.keys(a),...Object.keys(b)])){const x=a[q],y=b[q];if(sj(x)===sj(y))continue;
      const v=z=>z==null?'':typeof z!=='object'?(typeof z==='number'?(k==='gstk'?wFmt(z):fmt(z)):z):k==='gstk'?[z.w!=null?wFmt(z.w)+' گرم':'',z.n!=null?toFa(z.n)+' عدد':''].filter(Boolean).join(' · '):k==='gfee'?[z.b!=null?'خرید '+toFa(z.b):'',z.s!=null?'فروش '+toFa(z.s):''].filter(Boolean).join(' · '):'تغییر کرد';
      hsP(out,x==null?'n':y==null?'d':'e','set',lab,'',/^[a-z0-9]+$/i.test(q)?lab:lab+' «'+q+'»',v(x),v(y),0)}continue}
    if(Array.isArray(a)||Array.isArray(b)){const A=(a||[]).map(z=>typeof z==='object'?sj(z):String(z)),B=(b||[]).map(z=>typeof z==='object'?sj(z):String(z));const rm=A.filter(z=>!B.includes(z)),ad=B.filter(z=>!A.includes(z));
      const lb=z=>{try{const p=JSON.parse(z);return typeof p==='object'&&p?(p.n||p.name||p.k||'مورد'):z}catch(e){return z}};rm.slice(0,4).forEach(z=>hsP(out,'d','set',lab,'',lab,lb(z),'',0));ad.slice(0,4).forEach(z=>hsP(out,'n','set',lab,'',lab,'',lb(z),0));if(!rm.length&&!ad.length)hsP(out,'e','set',lab,'',lab,'','ترتیب عوض شد',0);continue}
    hsP(out,a==null?'n':b==null?'d':'e','set',lab,'',lab,typeof a==='object'?'':a,typeof b==='object'?'تغییر کرد':b,0)}}
/* ---- واریزی ---- */
const HSEF=[['name','نام'],['amount','مبلغ',fmt],['total','کل خرید',fmt],['iban','شبا',v=>v?toEn(v):''],['card','کارت',v=>v?toFa(v):''],['holder','صاحب حساب'],['bank','بانک'],['payDate','تاریخ واریز',hsD],['entryDate','تاریخ ثبت',hsD],['code','فاکتور',v=>v?toFa(toEn(v)):''],['note','یادداشت'],['phone','تلفن',v=>v?toFa(v):''],['weight','وزن',v=>+v?wFmt(v):''],['ppg','فی',v=>+v?fmt(v):'']];
function hsEnt(o,n,out){const e=n||o;if(!e)return;const nm=(typeof fullName==='function'?fullName(e):'')||e.name||'',ref=e.code?toEn(e.code):'',l=['e',e.id],pc=e.splitOf!=null,F=pc?'بخش واریزی':'واریزی';
  const S=x=>[x.name,+x.amount?fmt(x.amount):'',ibanBank(x.iban)||x.bank||'',x.payDate?hsD(x.payDate):''].filter(Boolean).join(' · ');
  if(!o){hsP(out,'n','dep',nm,ref,F,'',S(n),l);hsPhotoLog(out,o,n,'dep',nm,ref,l);return}if(!n){hsP(out,'d','dep',nm,ref,F,S(o),'',0);return}
  for(const [k,lab,f] of HSEF){const a=o[k],b=n[k];if(String(a==null?'':a)!==String(b==null?'':b))hsP(out,'e','dep',nm,ref,(pc?'بخش · ':'')+lab,f?f(a):a,f?f(b):b,l)}
  const st=x=>{const L=(x.settles||[]);return L.length?fmt(L.reduce((s,z)=>s+(+z.amount||0),0))+' ('+toFa(L.length)+' تسویه'+(L.some(z=>z.st==='wait')?'، در انتظار':'')+')':''};if(st(o)!==st(n))hsP(out,'e','dep',nm,ref,'تسویه از مشتری',st(o),st(n),l);
  hsPhotoLog(out,o,n,'dep',nm,ref,l)}
/* ---- لیست واریز (batch): ارسال، وضعیت، پیگیری، رسید ---- */
const HSST={pending:'منتظر واریز',ok:'واریز شد',fail:'ناموفق'};
function hsBat(o,n,out){const b=n||o;if(!b)return;const Om=new Map(((o&&o.items)||[]).map(x=>[String(x.id),x])),Nm=new Map(((n&&n.items)||[]).map(x=>[String(x.id),x])),D=hsD(b.pay||b.date);
  const P=(ev,x,f,a,c)=>hsP(out,ev,'list',x.name||'',x.code?toEn(x.code):'',f,a,c,['e',x.id]);
  if(!o&&Nm.size>6)hsP(out,'n','list','لیست '+D,'','ارسال لیست','',toFa(Nm.size)+' واریزی · '+fmt([...Nm.values()].reduce((s,x)=>s+(+x.amount||0),0)),0);
  for(const [id,x] of Nm){const p=Om.get(id);if(!p){hsPhotoLog(out,null,x,'list',x.name,x.code,['e',x.id]);P('n',x,'ارسال به لیست واریز','',[x.src,fmt(x.amount)].filter(Boolean).join(' · '));continue}
    if((p.st||'pending')!==(x.st||'pending'))P('e',x,'وضعیت واریز',HSST[p.st||'pending']||p.st,HSST[x.st||'pending']||x.st);
    if(String(p.tn||'')!==String(x.tn||''))P('e',x,'شماره پیگیری',p.tn?toFa(p.tn):'',x.tn?toFa(x.tn):'');
    if(+p.amount!==+x.amount)P('e',x,'مبلغ در لیست',fmt(p.amount),fmt(x.amount));if(p.src!==x.src)P('e',x,'منبع',p.src,x.src);
    hsPhotoLog(out,p,x,'list',x.name,x.code,['e',x.id])}
  for(const [id,p] of Om)if(!Nm.has(id))P('d',p,'برداشتن از لیست',[p.src,fmt(p.amount)].filter(Boolean).join(' · '),'')}
/* ---- تخصیص (drafts) ---- */
function hsAl(o,n,out,EM){const nm=p=>(p.src&&(p.src.name||(typeof srcName==='function'&&p.src.id!=null?srcName(p.src.id):'')))||'منبع',
  v=p=>{const ids=p.ids||[];return toFa(ids.length)+' واریزی · '+fmt(ids.reduce((s,id)=>s+(EM.get(String(id))||0),0))};
  const Om=new Map(((o&&o.parts)||[]).map(p=>[String(p.id),p])),Nm=new Map(((n&&n.parts)||[]).map(p=>[String(p.id),p]));
  for(const [id,p] of Nm){const q=Om.get(id);if(!q)hsP(out,'n','al',nm(p),'','تخصیص به «'+nm(p)+'»','',v(p),0);else if(sj(q.ids)!==sj(p.ids)||!!q.sent!==!!p.sent)hsP(out,'e','al',nm(p),'',(p.sent&&!q.sent?'ارسال ':'')+'تخصیص به «'+nm(p)+'»',v(q),v(p)+(p.sent?' · ارسال شد':''),0)}
  for(const [id,q] of Om)if(!Nm.has(id))hsP(out,'d','al',nm(q),'','تخصیص به «'+nm(q)+'»',v(q),'',0)}
/* ---- حساب بانکی قدیمی (sources) ---- */
function hsSrc(o,n,out){const s=n||o;if(!s)return;const nm=s.name||'منبع',P=(ev,f,a,b)=>hsP(out,ev,'bank',nm,'',f,a,b,0);
  if(!o){P('n','حساب بانکی / منبع','',nm);return}if(!n){P('d','حساب بانکی / منبع',nm,'');return}
  for(const [k,lab,f] of [['name','نام'],['bal','موجودی',fmt],['limit','سقف',fmt],['iban','شبا']])if(sj(o[k])!==sj(n[k]))P('e',lab,f&&o[k]!=null?f(o[k]):o[k],f&&n[k]!=null?f(n[k]):n[k]);
  const lb=l=>[l.no?'سند '+toFa(l.no):'',l.type==='in'?'واریز':l.type==='out'?'برداشت':'',fmt(+l.amount||+l.a||0),l.note||''].filter(Boolean).join(' · ');
  const Om=new Map((o.led||[]).map(l=>[String(l.id),l])),Nm=new Map((n.led||[]).map(l=>[String(l.id),l]));
  for(const [id,l] of Nm){const p=Om.get(id);if(!p&&!l.del)P('n','ردیف بانک','',lb(l));else if(p&&!p.del&&l.del)P('d','ردیف بانک',lb(p),'');else if(p&&!l.del&&lb(p)!==lb(l))P('e','ردیف بانک',lb(p),lb(l))}}
/* فرق‌های یک کار کاربر (15zl: AUDC.k = رکوردهای عوض‌شده، AUDC.o = نسخه اول هر کدام) */
function audChg(A){const out=[];let EM=null;
  for(const [kk,x] of A.k){if(out.length>=HSMAX)break;const c=x[0],id=x[1];if(c==='audit'||!SYNC[c])continue;let o=null;const oj=A.o&&A.o.get(kk);if(oj){try{o=JSON.parse(oj)}catch(e){}}
    const n=(SYNC[c].get()||[]).find(r=>r&&String(r.id)===String(id))||null;if(!o&&!n)continue;
    try{if(c==='custs'){((n||o).sys?hsSys:hsCu)(o,n,out)}else if(c==='entries')hsEnt(o,n,out);else if(c==='batches')hsBat(o,n,out);
      else if(c==='drafts'){if(!EM){EM=new Map();for(const e of entries)EM.set(String(e.id),+e.amount||0)}hsAl(o,n,out,EM)}
      else if(c==='sources')hsSrc(o,n,out);else if(c==='trash'&&!n&&o&&!entries.some(e=>String(e.id)===String(id)))hsP(out,'d','tr',o.name||'','','حذف دائمی از سطل',[o.name,fmt(o.amount)].join(' · '),'',0)}catch(e){console.warn('audChg',c,e)}}
  return out.slice(0,HSMAX)}
/* پایان کار: ردیف‌های logA همان کار تغییرها را می‌گیرند (فقط اولی) و آزاد می‌شوند تا به سرور بروند */
function audChAttach(A,CH){const R=(A.rows||[]).map(id=>audit.find(a=>String(a.id)===String(id))).filter(Boolean);if(R.length&&CH&&CH.length&&!R[0].ch){R[0].ch=CH;HSMC.delete(R[0]);saveAud();hsDone(R[0])}
  const H=window.__audh;if(H)(A.rows||[]).forEach(id=>H.delete(String(id)));if(typeof syncSoon==='function')try{syncSoon()}catch(e){}}

/* ================= صفحه ================= */
/* v118.0 (صاحب اپ: «به‌روز نیست و فعالیت‌های قدیمی را نشان می‌دهد»): پیش‌فرض تازه‌ترین بالا؛ انتخاب روی همین گوشی می‌ماند */
const HS={kind:'all',op:new Set(),f:'',t:'',q:'',ev:'all',us:[],ks:[],lim:40,o:(()=>{try{return LS.getItem('m_hso')==='a'?'a':'d'}catch(e){return 'd'}})(),seen:null,srv:null,ld:0,er:'',init:0,d:null};
const HSEV={n:['ثبت','#178049'],e:['ویرایش','#b7791f'],d:['حذف','#d23c48'],o:['سایر','#6b7385']};
const HSK={doc:'سند',acc:'حساب',dep:'واریزی',bank:'بانک',list:'لیست واریز',al:'تخصیص',set:'تنظیمات',tr:'سطل',tag:'اتیکت',msg:'پیام',o:'سایر'};
function hsInit(){if(HS.init)return;HS.init=1;HS.f=HS.t=todayISO()}
const hsKey=()=>[ME?.id,SY.peerScope,secOk('x:hAll'),HS.f,HS.t].join('|');
const hsUtc=(iso,end)=>iso?new Date(iso+'T00:00:00').getTime()+(end?864e5:0):null;
/* ردیف‌های قدیمی (بدون ch): رویداد و نوع از نوع ردیف و متنش */
// v137.3 خواسته صاحب اپ، تطبیق فنی در شمار ثبت، ویرایش یا تأیید حسابداری قرار نمی‌گیرد.
function hsEv0(x){if(tlWdSync(x))return 'o';const t=x.type,s=String(x.summary||'');
  if(['add','bulk','restore','batch'].includes(t))return 'n';if(['del','clear','purge'].includes(t))return 'd';
  if(['edit','merge','split','undo','uncommit','track','stl','close','alloc','requeue','debt'].includes(t))return /حذف/.test(s)?'d':'e';
  if(t==='cust'||t==='src'||t==='bc'){if(/حذف/.test(s))return 'd';if(/ویرایش|اصلاح|تغییر|تنظیمات/.test(s))return 'e';return 'n'}return 'o'}
function hsK0(x){const t=x.type;if(t==='cust'){if(x.tx!=null||/سند|فاکتور|حواله|رسید|کارتخوان|تسویه|دریافت|پرداخت/.test(String(x.summary||'')))return 'doc';if(/تنظیمات|کالا|سکه/.test(String(x.summary||'')))return 'set';return 'acc'}
  if(t==='src')return 'bank';if(t==='batch'||t==='track'||t==='uncommit'||t==='close'||t==='requeue')return 'list';if(t==='split'||t==='alloc')return 'al';if(t==='bc')return 'tag';if(t==='msg')return 'msg';
  if(['add','bulk','edit','del','clear','purge','merge','restore','undo','stl'].includes(t))return 'dep';return 'o'}
const HSMC=new WeakMap();
function hsMeta(x){let m=HSMC.get(x);if(m)return m;let L=Array.isArray(x.ch)?x.ch:[];
  if(!L.length&&x.type==='edit'&&x.before&&x.after)L=Object.keys(FN).filter(k=>String(x.before[k]||'')!==String(x.after[k]||'')).map(k=>['e','dep',x.after.name||x.before.name||'',x.after.code?toEn(x.after.code):'',FN[k],k==='amount'?fmt(x.before[k]):hsS(x.before[k]),k==='amount'?fmt(x.after[k]):hsS(x.after[k]),(x.ids||[]).length?['e',x.ids[0]]:0]);
  /* v129.1 خواسته صاحب اپ: شرح قابل فهم به جای نام فنی فیلد و ثبت عکس‌ها بدون نگهداری خود عکس. */ L=L.filter(z=>Array.isArray(z)&&HSEV[z[0]]).map(z=>z[4]==='txs'||z[2]==='txs'?[z[0],'doc',z[2]==='txs'?'':z[2],z[3],'تغییر سند','','جزئیات ردیف ذخیره نشده',z[7]]:z);
  if(x.bill&&(x.bill.add||x.bill.del)&&!L.some(z=>z[4]==='عکس سند'))L=L.concat([[x.bill.edit?'e':'n','doc',String(x.detail||'').split(' | ')[0],toFa(String(x.bill.no||'')),'عکس سند','',[x.bill.add?fmt(x.bill.add)+' عکس اضافه شد':'',x.bill.del?fmt(x.bill.del)+' عکس حذف شد':''].filter(Boolean).join(' · '),['c',x.cu,x.tx]]]);
  const core=L.filter(z=>z[4]!=='ردیف'&&!/^مانده/.test(z[4])),evs=new Set((core.length?core:L).map(z=>z[0])),ev=x.bill?(x.bill.edit?'e':'n'):L.length?(evs.size===1?[...evs][0]:'e'):hsEv0(x),k=x.bill?'doc':L.length?L[0][1]:hsK0(x);
  const parts=String(x.detail||'').split(' | ').filter(p=>p&&p!=='txs');let s=L.length?L[0][2]:'',r=L.length?L.find(z=>z[3])?.[3]||'':'';
  if(x.bill){r=toFa(String(x.bill.no||''));s=parts[0]||s}
  if(tlWdSync(x))r=toFa(hsWdParts(x).no);
  if(!s){const c=x.cu!=null&&custs.find(z=>String(z.id)===String(x.cu));s=c?cuName(c):(parts[0]||'')}if(!r){const n=tlNum(x);r=n?toFa(n):''}
  // v136.4 خواسته صاحب اپ، شرح ردیف‌های فعلی هم قابل جستجو باشد، بدون تغییر متن رخداد.
  const mkTxt=()=>toFa([tlWdSync(x)?'همگام‌سازی واریزی با سند '+x.summary:x.summary,x.detail,x.user,s,r,x._goods,HSK[k],HSEV[ev][0],...L.flat().filter(z=>typeof z==='string')].join(' ')).replace(/ي/g,'ی').replace(/ك/g,'ک');
  /* v118.0: ردیف‌های قدیمی (بدون «قبلی ← جدید») = بخش‌های شرح همان کار، هر کدام یک خط («برچسب: مقدار» جدا می‌شود) */
  const D=L.length?[]:parts.slice(parts[0]&&parts[0]===s?1:0).slice(0,4).map(p=>{const q=p.match(/^([^:：]{2,22})[:：]\s*(.+)$/);return q?[q[1],toFa(q[2])]:['',toFa(p)]});
  const au=/خودکار/.test(String(x.summary||''))||x.type==='sync';
  m={ev,k,s,r,L,D,au,get txt(){const v=mkTxt();Object.defineProperty(m,'txt',{value:v});return v}};m.tags=hsFlags(x,m);HSMC.set(x,m);return m}
// v134.7 خواسته صاحب اپ، پیوند قطعی سند با حساب و شناسهٔ تراکنش است.
// سابقهٔ قدیمی فقط در صورت تطبیق یکتای شماره و حساب قابل پیگیری است.
// v137.3 خواسته صاحب اپ، شماره فقط از عنوان کامل سند در شرح قدیمی، هرگز از مبلغ یا تاریخ.
function hsWdParts(x){
  const [name,title,amount,...rest]=String(x.detail||'').split(' | ');
  const code=!rest.length&&toEn((title||'').trim()).match(/^(?:سند(?: خرید| دریافت)?|فاکتور فروش)\s+([1-9]\d{0,11})$/);
  return {name:(name||'').trim(),title:code?toFa(title.trim()):'',no:code?code[1]:'',
    amount:!rest.length&&/^[۰-۹٠-٩0-9٬,]+ تومان(?: تأییدشده)?$/.test(amount||'')?toFa(amount.split(' تومان')[0])+' تومان':''}
}
function hsDocMatch(x,index){
  if(!can('hist')||!can('debt'))return null;
  const allowed=c=>c&&!c.del&&!c.sys&&cuSeen(c);
  const account=id=>index?index.get(String(id)):custs.find(c=>String(c.id)===String(id));
  let cu=x.cu,tx=x.tx;
  if(tx==null&&!tlWdSync(x)){
    const links=(Array.isArray(x.ch)?x.ch:[]).filter(z=>z?.[1]==='doc'&&z[7]?.[0]==='c'&&z[7][2]!=null).map(z=>z[7]);
    if(links.length){
      const [,id,tid]=links[0];
      if(cu!=null&&String(cu)!==String(id)||links.some(l=>String(l[1])!==String(id)||String(l[2])!==String(tid)))return null;
      cu=id;tx=tid;
    }
  }
  if(tx!=null){
    const c=account(cu);
    if(!allowed(c))return null;
    const t=c.txs?.find(z=>String(z.id)===String(tx)&&!z.draft);
    return t&&(!tlWdSync(x)||t.type==='inv'&&rpPrim(t))?{c,t}:null
  }
  const no=tlWdSync(x)?hsWdParts(x).no:x.bill?.no||tlNum(x),nm=String(x.detail||'').split(' | ')[0].trim();
  if(!no||x.type!=='cust'||cu==null&&!nm)return null;
  let match=null;
  for(const c of cu==null?custs:[account(cu)]){
    if(!allowed(c)||cu==null&&cuName(c)!==nm)continue;
    for(const t of c.txs||[]){
      if(t.type!=='inv'||t.draft||!rpPrim(t)||(+t.no!==+no&&+t.no0!==+no))continue;
      if(match)return null;
      match={c,t}
    }
  }
  return match
}
// نسخهٔ ویرایش‌شده فقط از زنجیرهٔ همان تراکنش باز شود، حتی هنگام تکرار شماره.
function hsLiveDoc(x){
  const ref=hsDocMatch(x);
  if(!ref)return null;
  const {c,t}=ref;
  if(!t.del)return {k:'inv',cu:c.id,tx:t.id};
  const children=new Map(),live=[],seen=new Set(),pending=[t];
  for(const v of c.txs)if(v.edOf!=null&&v.type===t.type&&!v.draft){
    const k=String(v.edOf);
    if(!children.has(k))children.set(k,[]);
    children.get(k).push(v)
  }
  while(pending.length){
    const v=pending.pop(),id=String(v.id);
    if(seen.has(id))return null;
    seen.add(id);
    if(!v.del)live.push(v);
    if(children.has(id))pending.push(...children.get(id))
  }
  return live.length===1?{k:'inv',cu:c.id,tx:live[0].id}:null
}
// فقط رویداد ثبت سند به ثبت‌کنندهٔ اول تعلق دارد. ویرایش، حذف و عکسِ بعدی با انجام‌دهنده می‌ماند.
// نسخهٔ نمایشی را عوض می‌کنیم تا سابقهٔ اصلی و صف همگام‌سازی دست‌نخورده بمانند.
function hsActivity(x,index){
  if(!x||x.type!=='cust'||x.bill?.edit)return x;
  if(!x.bill){
    const m=hsMeta(x);
    if(m.ev!=='n'||!(m.tags.buy||m.tags.sell||m.tags.doc)||/بازگردانی|حذف|ویرایش|عکس|رسید/.test(x.summary||''))return x
  }
  const ref=hsDocMatch(x,index);
  if(!ref||ref.t.type!=='inv'||!rpPrim(ref.t))return x;
  const {c,t}=ref,by=txBy(c,t).a;
  if(!by)return x;
  const actorId=t.authorId??(x.user===by?x.actorId:undefined);
  return x.user===by&&x.actorId===actorId?x:{...x,user:by,actorId}
}
const hsMine=x=>x.actorId!=null?String(x.actorId)===String(ME?.id):x.user===who();
// تطبیق نام سند نباید دسترسی به جزئیات فعالیت همکار دیگری بدهد.
function hsVisibleActivity(raw,index,own=!secOk('x:hAll')){
  if(!raw||own&&!hsMine(raw))return null;
  // v137.3 خواسته صاحب اپ، نسخهٔ نمایشی است. زمان و شناسهٔ ذخیره‌شده برای پیگیری محفوظ‌اند.
  if(tlWdSync(raw)){
    if(own||!can('hist')||!can('debt'))return null;
    return {...raw,user:'سیستم',actorId:null,ch:[]}
  }
  const x=hsActivity(raw,index);
  return own&&!hsMine(x)?null:x
}
// v135.4 خواسته صاحب اپ، شمارش خرید و فروش از همان سندهای گزارش شخصی.
// گزارش معاملات بر اساس تاریخ سند است. رویدادهای ویرایش، حذف، عکس و ساعت واقعی در «همه» محفوظ‌اند.
const hsDealKind=k=>k==='buy'||k==='sell'||k==='bill';
const hsDay=x=>x._docDay||isoOfTs(x.ts);
const hsTime=x=>x._noTime?'—':hm(x.ts);
// v136.4 خواسته صاحب اپ، حتی وقتی رویداد اولیه روی این گوشی نیست، کالا و شرح سند از تاریخچه پیدا شود.
function hsTradeSearch(t){
  const words=[t.no0];
  for(const it of t.items||[])words.push(it.k,it.ds,it.bc);
  for(const x of t.xr||[])if(x?.t==='buy'||x?.t==='sell')words.push(x.cat,x.ds,x.a==='gold'?'طلا':XA[x.a]?.t||x.a);
  return words.filter(Boolean).join(' ')
}
// v136.3 خواسته صاحب اپ، در گزارش تاریخ واریز فقط سندهای پیوندخورده، از هر تاریخ خرید.
function hsTradeViews(log,own,index,allowed){
  if(!can('hist')||!can('debt'))return log;
  const creates=new Map(),chains=new Map(),out=[];
  for(const x of log){
    if(x.type!=='cust'||x.undone||x.bill?.edit||!x.bill&&!(hsMeta(x).ev==='n'&&hsIsDoc(x,hsMeta(x))))continue;
    const ref=hsDocMatch(x,index);if(!ref)continue;
    const key=myTradeKey(ref.c,ref.t);
    if(!creates.has(key)||x.bill&&!creates.get(key).bill)creates.set(key,x)
  }
  for(const {c,t,b,s,discount} of myTradeRows(allowed?{}:{from:HS.f,to:HS.t},allowed)){
    if(t.id==null)continue;
    let first=t;
    if(t.edOf!=null){
      if(!chains.has(c))chains.set(c,new Map(c.txs.filter(Boolean).map(z=>[String(z.id),z])));
      const chain=chains.get(c),seen=new Set();
      while(first?.edOf!=null&&!seen.has(first)){seen.add(first);first=chain.get(String(first.edOf))}
      if(seen.has(first))continue
    }
    const original=creates.get(myTradeKey(c,first||t));
    const uid=first?.authorId??t.authorId??original?.actorId;
    const me=uid!=null&&String(uid)===String(ME?.id);
    const by=me?ME.name:first?.by0||first?.by||t.by0||original?.user||'ثبت‌کننده نامشخص';
    if(own&&!me&&!(uid==null&&SY.uniqueOwner===String(ME?.id)&&by.trim()===ME.name.trim()))continue;
    const sell=s>0||discount>0,buy=b>0;
    const title=buy&&sell?'سند خرید و فروش':buy?'سند خرید':'فاکتور فروش';
    const value=[buy?'خرید '+fmt(b):'',sell?'فروش '+fmt(s):'',discount?'تخفیف '+fmt(discount):''].filter(Boolean).join(' · ');
    const at=first?.at0||first?.at||t.at0||original?.ts||t.at,valid=Number.isFinite(Date.parse(at));
    // فقط پیوند قطعی به ثبت نخست، امکان علامت زدن رویداد واقعی را می‌دهد.
    const id=original?.id??'trade-'+encodeURIComponent(myTradeKey(c,t));
    out.push({id,type:'cust',user:by,actorId:uid,cu:c.id,tx:t.id,ts:valid?at:t.date+'T12:00:00',_noTime:!valid,
      _docDay:t.date,_derived:!original,_s:!original||original._s,_deal:value,_edited:!!t.edOf,
      // v136.5 خواسته صاحب اپ، مبلغ خرید سند ترکیبی بدون فروش و تسویه
      _buy:b,_goods:HS.q?hsTradeSearch(t):'',
      bill:{no:t.no,buy,sell,edit:false,film:original?.bill?.film,trace:original?.bill?.trace},
      summary:title+(t.no?' '+toFa(t.no):' قدیمی'),detail:cuName(c)+' | '+value+' تومان'})
  }
  return out.sort((x,y)=>x._docDay.localeCompare(y._docDay)||Date.parse(x.ts)-Date.parse(y.ts)||String(x.id).localeCompare(String(y.id)))
}
function hsViewRows(all,kind=HS.kind){return hsDealKind(kind)?all.deals||all:all}
function hsX(id){
  // v136.3 خواسته صاحب اپ، جزئیات و پیوند به همان خرید روز واریز.
  if(HS.kind==='buyPay')return hsPayRows().find(x=>String(x.id)===String(id));
  if(hsDealKind(HS.kind)||String(id).startsWith('trade-'))return hsViewRows(hsRange()).find(x=>String(x.id)===String(id));
  return hsVisibleActivity(audit.find(a=>String(a.id)===String(id))||(HS.srv?.k===hsKey()&&HS.srv.rows.find(a=>String(a.id)===String(id)))||null)}
// همه ردیف‌های بازه از گوشی و سرور
function hsRange(){
  const a=hsUtc(HS.f),b=hsUtc(HS.t,1),M=new Map(),own=!secOk('x:hAll');
  const index=new Map(custs.map(c=>[String(c.id),c])),names=new Map();
  const add=(raw,archive)=>{
    if(!raw?.ts||raw.type==='acc'||M.has(String(raw.id)))return;
    const v=Date.parse(raw.ts);
    if(!Number.isFinite(v)||a!=null&&v<a||b!=null&&v>=b)return;
    const x=hsVisibleActivity(raw,index,own);
    if(!x)return;
    if(x.actorId!=null){
      if(!names.has(x.user))names.set(x.user,new Set());
      names.get(x.user).add(String(x.actorId))
    }
    M.set(String(x.id),archive?{...x,_s:1}:x)
  };
  for(const x of audit)add(x,false);
  if(HS.srv&&HS.srv.k===hsKey())for(const x of HS.srv.rows)add(x,true);
  // v135.4 خواسته صاحب اپ، تفکیک هم‌نام‌ها در هر دو نما و یک نام ثابت برای هر شناسه
  const raw=[...M.values()],trades=hsTradeViews(raw,own,index);
  const primary=new Map();
  for(const x of trades)if(x.actorId!=null&&x.user){
    const id=String(x.actorId);
    if(!names.has(x.user))names.set(x.user,new Set());
    names.get(x.user).add(id);primary.set(id,x.user)
  }
  const label=x=>{
    if(x.actorId==null)return x;
    const id=String(x.actorId),name=primary.get(id)||x.user;
    const user=names.get(name)?.size>1?name+' · '+toFa(id):name;
    return x.user===user?x:{...x,user}
  };
  // وقتی رخداد ثبت در بایگانی نیست، «همه» هم سند را با برچسب جدا و فقط خواندنی نشان دهد.
  // با رسیدن رخداد واقعی، ردیف نمایشی کنار می‌رود. در تاریخچهٔ ذخیره‌شده چیزی نوشته نمی‌شود.
  // v136.4 خواسته صاحب اپ، جستجوی «همه» هم همان شرح را فقط به رخداد ثبت مرتبط کند.
  if(HS.q){
    const goods=new Map(trades.filter(x=>!x._derived&&x._goods).map(x=>[String(x.id),x._goods]));
    for(let i=0;i<raw.length;i++){
      const text=goods.get(String(raw[i].id));
      if(text)raw[i]={...raw[i],_goods:text}
    }
  }
  const rows=raw.concat(trades.filter(x=>x._derived&&!M.has(String(x.id)))).map(label);
  const dayKey=new Map(rows.map(x=>[x,hsDay(x)]));
  rows.sort((p,q)=>dayKey.get(p).localeCompare(dayKey.get(q))||Date.parse(p.ts)-Date.parse(q.ts)||String(p.id).localeCompare(String(q.id)));
  Object.defineProperty(rows,'deals',{value:trades.map(label)});
  return rows
}
// v135.4 خواسته صاحب اپ، بایگانی مستقل از اندازهٔ حافظهٔ گوشی و با ادامهٔ پایدار
function hsNeed(){
  if(!TOKEN||!SY.boot||!can('hist'))return false;
  const start=hsUtc(HS.f);
  if(start==null||HS.f<todayISO())return true;
  return audit.length>=380&&!audit.some(x=>x.ts&&Date.parse(x.ts)<start)
}
const hsPending=()=>hsNeed()&&(HS.srv?.k!==hsKey()||HS.srv.more);
async function hsFetch(){
  const k=hsKey(),token=TOKEN;
  if(!hsPending()||HS.ld===k)return;
  const request=HS.request={};HS.ld=k;HS.er='';HS.erKey='';
  const a=hsUtc(HS.f),b=hsUtc(HS.t,1);
  const path='/api/audit?from='+encodeURIComponent(a==null?'':new Date(a).toISOString())+'&to='+encodeURIComponent(b==null?'9999':new Date(b).toISOString())+'&limit=3000';
  const current=()=>HS.request===request&&hsKey()===k&&TOKEN===token&&can('hist')&&HS.ld===k;
  try{
    // در بازه‌های خیلی بلند کنترل بارگیری پانزده هزار ردیف بعدی با کاربر است.
    for(let i=0;i<5;i++){
      const prev=HS.srv?.k===k?HS.srv:null,cursor=prev?.cursor;
      const r=await api(path+(cursor?'&cursor='+encodeURIComponent(cursor):''));
      if(!current())return;
      if(!Array.isArray(r?.rows)||r.more&&(!r.cursor||r.cursor===cursor))throw Error('بایگانی ناقص');
      HS.srv={k,rows:(prev?.rows||[]).concat(r.rows),more:!!r.more,cursor:r.cursor,at:Date.now()};
      if(!r.more)break
    }
  }catch(e){if(current()){HS.erKey=k;HS.er='دریافت تاریخچه کامل نشد. '+(e?.net?'اتصال اینترنت را بررسی کنید.':'دوباره تلاش کنید.')}}
  finally{
    if(HS.request===request)HS.ld=0;
    if(HS.request===request&&hsKey()===k&&TOKEN===token&&cur==='audit'&&histTab==='ev'){
      const v=$('view'),y=v?.scrollTop||0;hsPaintQ();if(v)v.scrollTop=y
    }
  }
}
ACT.hsRetry=()=>{hsFetch();hsPaintQ()};
function hsCanExport(){
  if(hsDealKind(HS.kind)&&can('debt')||!hsPending())return true;
  hsFetch();toast('پس از دریافت کامل تاریخچه دوباره خروجی بگیرید',true);return false
}
const hsQn=q=>toFa(clean(q||'')).replace(/ي/g,'ی').replace(/ك/g,'ک');
function hsFilt(L,skipEv,skipKind,skipUser){const q=hsQn(HS.q),U=new Set(HS.us),K=new Set(HS.ks);return (skipKind?L:hsViewRows(L)).filter(x=>{const m=hsMeta(x);if(!skipKind&&!m.tags[HS.kind])return false;if(!skipUser&&U.size&&!U.has(x.user||'—'))return false;if(K.size&&!K.has(m.k))return false;
  if(!skipEv){if(HS.ev==='todo'){if(x._s||tlWdSync(x)||x.undone||tlDone(x))return false}else if(HS.ev!=='all'&&m.ev!==HS.ev)return false}
  if(q&&!q.split(/\s+/).every(w=>m.txt.includes(w))&&!srHit(m.txt,q))return false;return true})}
const hsPer=()=>{const q=stmQk().find(o=>o[2]===HS.f&&o[3]===HS.t);if(q)return q[1]==='همه تاریخ‌ها'?'همه روزها':q[1];return HS.f&&HS.t?(HS.f===HS.t?dates(HS.f).fa:'از '+dates(HS.f).fa+' تا '+dates(HS.t).fa):HS.f?'از '+dates(HS.f).fa:HS.t?'تا '+dates(HS.t).fa:'همه روزها'};
const hsFN=()=>(HS.us.length?1:0)+(HS.ks.length?1:0);
function hsChL(m,max){const L=m.L;if(!L.length)return '';const S=L.slice(0,max||L.length),k=L.length-S.length;
  return `<span class="hs9cs">${S.map(z=>`<span class="hs9c c-${z[0]}"><i>${esc(z[4])}${z[2]&&z[2]!==m.s?` <u>${esc(z[2])}</u>`:''}</i>${z[5]?`<s>${esc(z[5])}</s>`:''}${z[5]&&z[6]?'<em>←</em>':''}${z[6]?`<b>${esc(z[6])}</b>`:''}</span>`).join('')}${k>0?`<span class="hs9mo">${toFa(k)} تغییر دیگر · جزئیات</span>`:''}</span>`}
/* ردیف تازه: زمان اولین دیده شدن نگه داشته می‌شود تا اگر صفحه پشت سر هم دوباره ساخته شد (همگام‌سازی) روشن شدن از نو شروع نشود */
const HSNEW=new Map();function hsNewMs(x){const id=String(x.id);if(HS.seenOk&&HS.seen&&!HS.seen.has(id)&&!HSNEW.has(id))HSNEW.set(id,Date.now());const t=HSNEW.get(id);if(t==null)return 0;const e=Date.now()-t;if(e>1800){HSNEW.delete(id);return 0}return e+1}
/* عنوان «چه کاری»: ردیف‌های خودکار تاریخچه (15zl، auto:1) متن «دکمه · صفحه» دارند → «ثبت حساب · «حساب تازه»» */
function hsWhat(x,m,lab){const sm=String(x.summary||'').replace(/\btxs\b/g,'سندها');if(!x.auto)return sm||lab;const q=(sm.match(/«([^»]{1,40})»/)||[])[1]||'',K=HSK[m.k]||'',t=(m.ev==='o'?lab:HSEV[m.ev][0])+(K?' '+K:'');return q&&!q.includes(K)&&!t.includes(q)?t+' · «'+q+'»':t}
/* v118.6 (صاحب اپ: «تاریخچه باید بهتر بشه»؛ ویدئو: هر کار یک کارت بلند ۵ تا ۱۵ خطی بود و در هر صفحه فقط سه کار دیده می‌شد):
   هر کار = خط ۱ «چه کاری» + دکمه «وارد نشده» (یک لمس = وارد سیستم شد)، خط ۲ «روی چه کسی · شناسه · کاربر · ساعت»، بعد حداکثر دو تغییر؛
   بقیه تغییرها با «N تغییر دیگر» در همان‌جا باز می‌شود (HS.op) — لمس ردیف همان سند/حساب را باز می‌کند */
const hsLn=(z,m)=>`<span class="hs9y c-${z[0]}"><i>${esc(z[4])}${z[2]&&z[2]!==m.s?` <u>${esc(z[2])}</u>`:''}</i><span>${z[5]?`<s>${esc(z[5])}</s>`:''}${z[5]&&z[6]?'<em>←</em>':''}${z[6]?`<b>${esc(z[6])}</b>`:''}</span></span>`;
const hsDetailLines=m=>m.L.length?m.L.map(z=>hsLn(z,m)):m.D.map(z=>`<span class="hs9y c-i">${z[0]?`<i>${esc(z[0])}</i>`:''}<span><b>${esc(z[1])}</b></span></span>` );
// v132.2 خواسته صاحب اپ، جزئیات خود سند در همان ردیف تاریخچه، حتی اگر رخداد فقط عکس باشد.
const hsIsDoc=(x,m)=>!!(x.bill||m.k==='doc'||x.tx!=null&&x.cu!=null||m.L.some(z=>z[1]==='doc'));
function hsDocPanel(x,m){
  const line=(k,v)=>`<span class="hs9y c-i"><i>${esc(k)}</i><span><b>${esc(v)}</b></span></span>`;
  if(!hsIsDoc(x,m))return hsDetailLines(m).join('');
  let changes=m;
  // برای سند ویرایش‌شده فقط نسخهٔ مربوط به همین رخداد را بخوان، نه آخرین سند هم‌شماره.
  const t=hsDocMatch(x)?.t;
  const out=[];
  if(t){
    const bill=t.type==='inv',title=bill?invTitle(t):hsDT(t);
    out.push(`<div class="hsDocTitle">${ic('inv')}<b>${esc(title)}</b><small>${esc(hsD(t.date))}</small></div>`);
    // ردیف‌های ثبت اصلی را دوباره نمایش نده؛ اختلاف‌های ویرایش و اطلاعات عکس مستقل می‌مانند.
    const rows=hsRowsL(t,true);
    if(m.ev==='n'&&rows.length){
      const seen=new Map();
      for(const row of rows){const key=hsS(row);seen.set(key,(seen.get(key)||0)+1)}
      changes={...m,L:m.L.filter(z=>{
        if(z[4]!=='ردیف'||z[0]!=='n'||!seen.get(z[6])||z[7]&&String(z[7][2])!==String(t.id))return true;
        seen.set(z[6],seen.get(z[6])-1);return false
      })}
    }
    // v136.3 خواسته صاحب اپ، مبلغ تک‌تک واریزی‌های روز انتخابی کنار جزئیات خرید.
    if(x._pay)x._pay.forEach((v,i)=>out.push(line('واریزی '+fmt(i+1)+' · '+hsD(hsPayDay()),fmt(v)+' تومان')));
    for(const text of rows)out.push(line('ردیف',text));
    if(x.bill&&rows.length&&!m.L.length&&m.D.some(z=>z[1].startsWith('جمع ')))changes={...m,D:[]};
    if(+t.rate)out.push(line('هر گرم ۱۸',fmt(t.rate)+' تومان'));
    if(+t.total)out.push(line('جمع سند',fmt(Math.abs(t.total))+' تومان'));
    if(!m.L.some(z=>z[4]===hsDT(t)))out.push(line('اثر سند',hsEff(t)));
  }else if(!m.L.some(z=>z[4]==='ردیف')){
    // رخداد قدیمیِ بدون پیوند قطعی فقط از متن بایگانی خود رخداد پر می‌شود.
    if(m.L.length)for(const text of String(x.detail||'').split(' | ').slice(1))if(text&&text!=='txs')out.push(line('شرح',toFa(text)));
    if(!out.length&&!m.D.length)out.push(line('سند','جزئیات بیشتری در این رخداد ذخیره نشده است'))
  }
  return out.concat(hsDetailLines(changes)).join('')
}
// v137.3 خواسته صاحب اپ، هر دو محل لمس به خود سند می‌روند. زمان این ردیف فقط زمان تطبیق است.
function hsWdRow(x,no){
  const {name,title,amount}=hsWdParts(x),id=esc(x.id);
  const inner=`<div class="hs9r hfrow e-o" data-no="${no}" style="--ec:var(--mut)">
    <button class="hfmain" data-act="hsGo" data-ev="${id}"><span class="hficon">${ic('inv')}</span><span><b>همگام‌سازی واریزی با سند</b><small>${esc([name,title].filter(Boolean).join(' · '))}</small></span><time>سیستم</time></button>
    <button class="hffocus" data-act="hsGo" data-ev="${id}"><span>${esc(amount||'واریزی مرتبط')}</span><em>مشاهدهٔ سند</em>${ic('chev')}</button>
    <div class="hffoot"><span>پرداخت جدیدی نیست</span><small>زمان همگام‌سازی · ${hsTime(x)}</small></div></div>`;
  return swW(inner,{r:[],l:[['hsGo','سند','inv','#3b6fd6']],data:{ev:x.id}})
}
function hsRowH(x,no){if(tlWdSync(x))return hsWdRow(x,no);const m=hsMeta(x),E=HSEV[m.ev],id=String(x.id),dn=!x._s&&tlDone(x),pend=typeof SY!=='undefined'&&SY.pend&&(('audit|'+x.id) in SY.pend);
  const lab=m.ev==='o'?((EVT[x.type]||[])[0]||'سایر'):E[0],nw=hsNewMs(x),what=hsWhat(x,m,lab),op=HS.op.has(id);
  const doc=hsIsDoc(x,m),count=m.L.length||m.D.length;
  const sub=m.s&&m.s!==x.summary&&!what.includes(m.s)?m.s:'';
  const st=x._s?'':x.undone?'<em class="hs9a u">لغو شد</em>':pend?'<em class="hs9a q">در صف ارسال</em>':dn?`<em class="hs9a ok">${ic('check')}وارد شد</em>`:canAct('tlChk')?`<button type="button" class="hs9a w" data-act="tlChk" data-ev="${esc(x.id)}" aria-label="وارد سیستم حسابداری شد">${ic('clock')}وارد نشده</button>`:`<em class="hs9a w">${ic('clock')}وارد نشده</em>`;
  const focus=x._deal||hsFocus(x,m)||(doc?'مشاهدهٔ سند':''),icon=m.tags.photo&&HS.kind==='photo'?'cam':m.tags.buy?'skBar':m.tags.sell?'tag':m.k==='doc'?'inv':m.k==='bank'?'bank':m.k==='acc'?'user':'list';
  // v136.5 خواسته صاحب اپ، کنار هر سند هر دو تاریخ را در فهرست خرید نشان بده.
  const timing=HS.cur?.schedule?.get(x.id);
  const inner=`<div class="hs9r hfrow e-${m.ev}${x.undone?' und':''}${nw?' hs9new':''}${op?' op':''}" data-no="${no}" style="--ec:var(${({n:'--ok',e:'--warn',d:'--red'})[m.ev]||'--mut'})">
    <button class="hfmain" data-act="hsGo" data-ev="${esc(id)}"><span class="hficon">${ic(icon)}</span><span><b>${esc(what)}</b><small>${esc([sub,m.r&&!what.includes(String(m.r))?m.r:''].filter(Boolean).join(' · ')||HSK[m.k]||lab)}</small></span><time>${hsTime(x)}</time></button>
    ${timing?`<div class="hsBuyTiming"><span>${ic('inv')}خرید ${esc(hsD(x._docDay))}</span><span>${ic('cal')}${timing}</span></div>`:''}
    ${focus?`<button class="hffocus" data-act="hsOp" data-ev="${esc(id)}" aria-expanded="${op}"><span>${esc(focus)}</span>${doc||count>1?`<em>${op?'بستن':doc?'جزئیات سند':fmt(count)+' مورد'}</em>`:''}${ic('chev')}</button>`:''}
    ${op?`<div class="hs9x">${hsDocPanel(x,m)}</div>`:''}
    <div class="hffoot"><span>${esc(x.user||'—')}</span><small>${x._derived?'از روی سند':x._deal?(x._edited?'سند ویرایش‌شده':'تاریخ سند'):m.au?'خودکار':esc(lab)}</small>${st}${x.bill?.trace?.steps?.length||m.L.length?`<button class="hfplay" data-act="hfSim" data-ev="${esc(id)}">${ic('clock')}${x.bill?.trace?.steps?.length?'شبیه‌سازی':'تغییرات'}</button>`:''}${x.bill?.film&&(isAdmin()||ME?.id===x.bill.film.uid)&&Date.now()-Date.parse(x.ts)<604800000?`<button class="hfplay" data-act="hsPlay" data-ev="${esc(id)}">${ic('dcVideo')} فیلم سند</button>`:''}</div></div>`;
  const R=x._s||x.undone?[]:dn?[['tlUn','لغو تأیید','undo','#6b7385']]:[['tlChk','وارد شد','check','#178049']],Lf=[[x._deal?'hsGo':'tlOpen','جزئیات','inv','#3b6fd6']];
  /* قد تقریبی ردیف برای وقتی بیرون از دید است (content-visibility): برگشت به همان‌جای اسکرول دقیق‌تر می‌شود */const est=130+(op?count*22:0);
  return swW(inner,{r:R,l:Lf,data:{ev:x.id}}).replace('class="swr','style="contain-intrinsic-size:auto '+est+'px" class="swr')}
/* باز و بسته کردن بقیه تغییرهای یک کار، بدون ساختن دوباره کل صفحه */
// v130.6 خواسته صاحب اپ: دکمه و قاب کشویی در جای خود بمانند تا مرورگر لنگر پیمایش را گم نکند.
ACT.hsOp=(d,e)=>{
  const id=String(d.ev),x=hsX(id),view=$('view');
  const btn=e?.target?.closest?.('.hffocus')||Array.from(view.querySelectorAll('.hffocus')).find(b=>b.dataset.ev===id);
  if(!x||!btn||!btn.isConnected)return;
  const row=btn.closest('.hs9r'),top=btn.getBoundingClientRect().top,open=!row.classList.contains('op');
  const m=hsMeta(x);
  if(open){
    HS.op.add(id);
    const detail=document.createElement('div');detail.className='hs9x';detail.innerHTML=hsDocPanel(x,m);btn.after(detail)
  }else{
    HS.op.delete(id);row.querySelector('.hs9x')?.remove()
  }
  row.classList.toggle('op',open);btn.setAttribute('aria-expanded',String(open));
  const label=btn.querySelector('em');if(label)label.textContent=open?'بستن':hsIsDoc(x,m)?'جزئیات سند':fmt(m.L.length||m.D.length)+' مورد';
  const drift=btn.getBoundingClientRect().top-top;
  if(Math.abs(drift)>0.5)view.scrollTop+=drift
};
function hsPage(){hsInit();
  // v136.3 خواسته صاحب اپ، فقط نمای تاریخ واریزِ خرید از روزهای مختلف جمع می‌شود.
  if(HS.kind==='buyPay')return hsPayPage();
  const all=hsRange(),base=hsFilt(all,1),C={all:base.length,n:0,e:0,d:0,todo:0};
  for(const x of base){C[hsMeta(x).ev]=(C[hsMeta(x).ev]||0)+1;if(!x._s&&!tlWdSync(x)&&!x.undone&&!tlDone(x))C.todo++}
  const L=hsFilt(all),k=hsKey(),failed=HS.erKey===k,need=hsPending()&&HS.srv?.k!==k&&!failed;
  if(need&&HS.ld!==k)setTimeout(()=>{if(hsKey()===k&&HS.erKey!==k)hsFetch()},0);
  const cell=(k,l,cl)=>`<button type="button" class="${cl||''}${HS.ev===k?' on':''}" data-act="hsEv" data-v="${k}" aria-pressed="${HS.ev===k?'true':'false'}"><small>${l}</small><b>${fmt(C[k]||0)}</b></button>`;
  /* v118.6: بالای صفحه جمع‌وجور — نوار چهار شمارنده (لمس = فقط همان‌ها)، جستجو + انتخاب + بازه، یک خط «بازه · تعداد · ترتیب» */
  // v136.5 خواسته صاحب اپ، خلاصه و فهرست دقیقاً از همان خریدهای قابل مشاهده ساخته می‌شوند.
  const buying=HS.kind==='buy'&&hsPayCan();
  const events=`<div class="hs9k4" role="group" aria-label="نوع کار">${cell('n','ثبت','hn')}${cell('e','ویرایش','he')}${cell('d','حذف','hd')}${cell('todo','وارد نشده','ht')}</div>`;
  let h=buying?`<div class="rpw rpp hs9w hsPurchase">${hsBuyHead(L)}`:`<div class="rpw rpp hs9w">${hsChooser(all)}${events}`;
  h+=`<div class="stmbar rpsb"><div class="fsearch stms2">${ic('search')}<input id="hsQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="${buying?'نام، سند، پرسنل، مبلغ…':'جستجو: نام، شماره سند، کاربر، مبلغ…'}" value="${esc(HS.q)}">${HS.q?`<button type="button" class="x" data-act="hsQClr" aria-label="پاک کردن جستجو">×</button>`:''}<button type="button" class="cufbtn${hsFN()?' on':''}" data-act="hsFilt" aria-label="به انتخاب خودم">${ic('filter')}<span>انتخاب</span>${hsFN()?`<em>${toFa(hsFN())}</em>`:''}</button><button type="button" class="cufbtn on" data-act="hsRange" aria-label="بازه تاریخ">${ic('cal')}<span>${esc(hsPer())}</span></button></div></div>`;
  let schedule;
  if(buying){
    const users=new Map();
    for(const x of hsFilt(all,false,false,true))users.set(x.user,(users.get(x.user)||0)+1);
    for(const u of HS.us)if(!users.has(u))users.set(u,0);
    const groups=hsBuyGroups(L,false);
    schedule=hsBuyTiming(groups,false);
    h+=hsBuySchedule(L,false,groups)+dueShortcut(todayISO())+hsBuyPeople(users,false)+events
  }
  const flt=HS.kind!=='all'||HS.ev!=='all'||hsFN()||HS.q;
  h+=`<div class="hs9ml"><span><b>${esc(hsPer())}</b> · ${fmt(L.length)}${hsDealKind(HS.kind)?' سند · تاریخ سند':(flt?' از '+fmt(all.length):'')+' کار'}</span>${flt?`<button type="button" class="lnk" data-act="hsAll">نمایش همه</button>`:''}<button type="button" class="hs9ord" data-act="hsOrd">${ic('sort')}${HS.o==='d'?'تازه‌ها بالا':'قدیمی‌ها بالا'}</button></div>`;
  if(HS.ev==='todo'&&C.todo)h+=`<div class="hs9todo"><span>${fmt(C.todo)} کار هنوز وارد سیستم حسابداری نشده</span><button type="button" class="btn sm" data-act="tlChkAll">${ic('check')} تأیید همه</button></div>`;
  if(HS.ld===k||need)h+=`<div role="status" class="hs9er">${ic('clock')} در حال دریافت تاریخچه…</div>`;
  else if(failed||HS.srv?.k===k&&HS.srv.more)h+=`<div class="hs9er">${ic('info')}<span>${failed?esc(HS.er):'نمایش بخشی از تاریخچه'}</span><button class="lnk" data-act="hsRetry">${failed?'تلاش دوباره':'ادامهٔ دریافت'}</button></div>`;
  if(!L.length&&hsPending()&&!hsDealKind(HS.kind))return h+'</div>';
  /* v125.3: بازه پیش‌فرض «امروز» است؛ جستجوی یک نام که دیروز کار داشته هیچ نمی‌آورد و کاربر خیال می‌کرد جستجو خراب است → تعداد پیداشده‌ها در روزهای دیگر + یک لمس برای همه روزها */
  const oth=HS.q&&(HS.f||HS.t)?hsOth():0,othH=oth?`<button type="button" class="hs9oth" data-act="hsQAll">${ic('search')}<span>${L.length?'در روزهای دیگر هم':'در روزهای دیگر'} <b>${fmt(oth)}</b> کار با «<bdi>${esc(clean(HS.q))}</bdi>» پیدا شد</span><em>جستجو در همه روزها</em></button>`:'';
  if(!L.length&&oth)return h+othH+`<div class="stmno hs9no hs9no2">${ic('clock')}<b>${esc(hsPer())} کاری با این جستجو نیست</b></div></div>`;
  if(!L.length)return h+othH+`<div class="stmno hs9no">${ic('clock')}<b>${all.length?'کاری با این انتخاب پیدا نشد':'در این بازه کاری ثبت نشده'}</b><small>${all.length?'جستجو یا انتخاب را عوض کنید':'بازه را بزرگ‌تر کنید'}</small>${all.length&&flt?`<button type="button" class="lnk" data-act="hsAll">نمایش همه این بازه</button>`:''}</div></div>`;
  h+=othH;
  /* ردیف تازه (از همکار یا کار خود کاربر) وقتی همین صفحه با همین انتخاب باز است، یک بار روشن می‌شود */
  const sk=[hsKey(),HS.kind,HS.ev,HS.q,HS.us.join(','),HS.ks.join(','),HS.o].join('|');HS.seenOk=HS.seenK===sk;HS.seenK=sk;
  const NO=new Map();L.forEach((x,i)=>NO.set(x,i+1));const O=HS.o==='d'?L.slice().reverse():L,V=O.slice(0,HS.lim),DC=new Map();L.forEach(x=>{const d=hsDay(x);DC.set(d,(DC.get(d)||0)+1)});
  HS.cur={O,NO,DC};/* برای «ردیف‌های بعدی» بدون ساختن دوباره صفحه (hsMore) */
  if(buying)HS.cur.schedule=schedule;
  h+=`<div class="hs9hd"><span>#</span><span>ساعت</span><span>رویداد</span><span>نوع</span><span>کاربر</span><span>تراکنش · شناسه</span><span>شرح و تغییرها (قبلی ← جدید)</span></div>`;
  h+=hsChunk(V,'');
  /* v118.1 (روانی): اول ۴۰ ردیف، با رسیدن به ته فهرست ۶۰ ردیف دیگر خودش اضافه می‌شود (hsMoreObs) */
  if(L.length>HS.lim)h+=`<button class="cumore" id="hsMoreB" data-act="hsMore">${ic('chev')}<span>${fmt(L.length-HS.lim)} کار دیگر</span></button>`;
  HS.seen=new Set(V.map(x=>String(x.id)));
  return h+`<div class="tlnt hs9nt">${tlNtBtn()}</div></div>`}
/* بعد از رسم: جستجو در جا (کیبورد بسته نمی‌شود) */
/* v125.3 (صاحب اپ، عکس تاریخچه: «سرچ این قسمت درست کار نمی‌کند»): علت = بعد از هر مکث تایپ کل صفحه دوباره ساخته می‌شد و فیلد جستجو هم؛
   فوکوس دوباره روی فیلد تازه، «انتخاب همه» سراسری (16-boot) را روشن می‌کرد، پس حرف بعدی کل متن را پاک می‌کرد و جستجو همیشه یک حرف بود
   (یک حرف = تقریباً همه کارها)؛ در اندروید نوشتن نیمه‌کاره کیبورد هم با ساخته شدن دوباره فیلد از بین می‌رفت.
   حالا فیلد دست نمی‌خورد: فقط شمارنده‌ها، دکمه ×، خط خلاصه و فهرست زیر نوار جستجو عوض می‌شوند (hsPaintQ). */
function hsPaintQ(){const V=$('view'),w=V&&V.querySelector('.hs9w'),bar=w&&w.querySelector('.stmbar');if(!bar){render();return}
  const T=document.createElement('div');T.innerHTML=hsPage();const n=T.querySelector('.hs9w');if(!n){render();return}
  w.querySelector('.hfmenu')?.replaceWith(n.querySelector('.hfmenu'));
  // v136.5 خواسته صاحب اپ، فیلترهای خرید همراه فهرست زیر جستجو جایگزین می‌شوند.
  const k0=w.querySelector('.hs9k4'),k1=n.querySelector('.hs9k4');
  if(k0&&k1&&!w.classList.contains('hsPurchase'))k0.replaceWith(k1);
  const b0=bar.querySelector('.x'),b1=n.querySelector('.stmbar .x'),I=$('hsQ');if(b0&&!b1)b0.remove();else if(!b0&&b1&&I)I.after(b1);
  while(bar.nextSibling)bar.nextSibling.remove();const bar1=n.querySelector('.stmbar'),F=document.createDocumentFragment();let x=bar1?bar1.nextSibling:null;while(x){const nx=x.nextSibling;F.appendChild(x);x=nx}bar.after(F);
  if(typeof phPaint==='function')try{phPaint(w)}catch(e){}hsMoreObs()}
function hsBindQ(){hsMoreObs();const I=$('hsQ');if(!I||I._hs)return;I._hs=1;
  /* کادر جستجو دست نمی‌خورد، پس وسط نوشتن یک کلمه در کیبورد اندروید (composition) هم فهرست بی‌خطر به‌روز می‌شود */
  const run=()=>{clearTimeout(I._t);I._t=setTimeout(()=>{if(!I.isConnected||HS.q===I.value)return;HS.q=I.value;HS.lim=40;const v=$('view'),y=v?v.scrollTop:0;hsPaintQ();if(v)v.scrollTop=Math.min(y,v.scrollHeight)},200)};
  I.addEventListener('compositionend',run);
  I.oninput=run;I.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(I._t);HS.q=I.value;hsPaintQ();I.blur()}}}
ACT.hsQClr=()=>{HS.q='';HS.lim=40;const I=$('hsQ');if(I&&I.isConnected){I.value='';hsPaintQ();I.focus()}else render()};
ACT.hsEv=d=>{HS.ev=HS.ev===d.v&&d.v!=='all'?'all':d.v;HS.lim=40;render()};
function hsOth(){const f=HS.f,t=HS.t,a=hsUtc(f),b=hsUtc(t,1);let n=0;HS.f=HS.t='';try{n=hsFilt(hsRange()).filter(x=>{const v=x._docDay?hsUtc(x._docDay):Date.parse(x.ts);return !((a==null||v>=a)&&(b==null||v<b))}).length}finally{HS.f=f;HS.t=t}return n}
ACT.hsQAll=()=>{HS.f=HS.t='';HS.d=null;HS.lim=40;render();const v=$('view');if(v)v.scrollTop=0};
ACT.hsAll=()=>{HS.kind='all';HS.ev='all';HS.us=[];HS.ks=[];HS.q='';HS.lim=40;render()};
ACT.hsOrd=()=>{HS.o=HS.o==='d'?'a':'d';try{LS.setItem('m_hso',HS.o)}catch(e){}render();const v=$('view');if(v)v.scrollTop=0};
/* یک تکه از فهرست: سرتیتر روز (اگر روز عوض شد) + ردیف‌ها؛ last = روز آخرین ردیفِ قبلی */
// v136.3 خواسته صاحب اپ، تفکیک واریزی‌های یک روز بر پایهٔ روز خرید در تمام صفحه‌های فهرست.
function hsChunk(V,last){const C=HS.cur;let h='',open=false;for(const x of V){const d=hsDay(x);if(d!==last||!open){if(open)h+='</div>';if(d!==last)h+=`<div class="fday sticky hs9dh"><span>${esc(relDay(d)+'، '+dates(d).fa)}</span><small>${C.pay?fmt(C.pay.get(d).docs)+' خرید · '+fmt(C.pay.get(d).count)+' واریزی':fmt(C.DC.get(d)||0)+(C.schedule?' سند خرید':' کار')}</small></div>`;last=d;open=true;h+='<div class="hs9l">'}h+=hsRowH(x,C.NO.get(x))}return open?h+'</div>':h}
/* v118.6 (روانی): «کارهای بعدی» فقط به ته فهرست اضافه می‌شود — قبلاً کل صفحه (همه ردیف‌های قبلی) از نو ساخته می‌شد و اسکرول یک مکث ۰٫۷ ثانیه‌ای داشت */
ACT.hsMore=()=>{const b=$('hsMoreB'),C=HS.cur;if(!b||!C||cur!=='audit'){HS.lim+=60;render();return}const a=HS.lim,V=C.O.slice(a,a+30);HS.lim+=30;
  const T=document.createElement('template');T.innerHTML=hsChunk(V,a?hsDay(C.O[a-1]):'');b.before(T.content);V.forEach(x=>HS.seen&&HS.seen.add(String(x.id)));
  if(C.O.length>HS.lim){const n=b.querySelector('span');if(n)n.textContent=fmt(C.O.length-HS.lim)+(C.pay?' سند دیگر':' کار دیگر');hsMoreObs()}else{moreObsOff();b.remove()}};
/* زدن ردیف = خود سند / واریزی / حساب (مثل کیمیا)؛ پیدا نشد = جزئیات کار */
// v138.5 خواسته صاحب اپ، در بازگشت از سند همان فهرست روز دوباره از داده‌های زنده ساخته شود.
let hsLeavingList=null;
ACT.hsGo=d=>{const x=hsX(d.ev);if(!x)return;
  if(tlWdSync(x))return tlWdOpen(x);
  // v134.7 خواسته صاحب اپ، ردیف تاریخچه و جزئیات به یک سند اشاره کنند.
  const m=hsMeta(x);
  if(x.bill||x.cu!=null&&x.tx!=null||x.type==='cust'&&hsIsDoc(x,m)){
    const ref=hsLiveDoc(x);
    if(ref){
      const box=cur==='audit'&&!$('ov').classList.contains('hide')&&$('sheet').querySelector('.hsBuyList');
      if(!box)return tlGoF(ref);
      const {kind,f,t,payDay,us,q,ks,ev,lim,o}=HS;
      hsLeavingList={day:box.dataset.day,top:$('sheet').scrollTop,inner:box.scrollTop,
        filter:{kind,f,t,payDay,us:[...us],q,ks:[...ks],ev,lim,o}};
      try{return tlGoF(ref)}finally{hsLeavingList=null}
    }
    return ACT.tlOpen(d)
  }
  const l=(m.L.find(z=>z[7]&&z[7][0]==='c')||m.L.find(z=>z[7])||[])[7];
  if(l){if(l[0]==='c'){const c=custs.find(z=>String(z.id)===String(l[1])),t=c&&(c.txs||[]).find(z=>String(z.id)===String(l[2]));if(t&&!t.del){invOpen(c.id,t.id);PARENT.inv='audit';return}}
    if(l[0]==='e'&&entries.some(z=>String(z.id)===String(l[1]))){ACT.openEnt({id:entries.find(z=>String(z.id)===String(l[1])).id});PARENT.ent='audit';return}}
  const f=tlFind(x);if(f){tlGoF(f);return}
  const a=l&&(l[0]==='a'||l[0]==='c')?l[1]:x.cu;if(a!=null&&custs.some(z=>String(z.id)===String(a)&&!z.del)){ACT.cuOpen({id:a});PARENT.cust='audit';return}
  ACT.tlOpen(d)};
/* بازه تاریخ — همان پنجره گزارش‌ها */
const hsCnt=(f,t)=>{const s=[HS.f,HS.t];HS.f=f;HS.t=t;let n=0;try{n=hsFilt(hsRange()).length}catch(e){}HS.f=s[0];HS.t=s[1];return n};
function hsRangeHTML(){const D=HS.d||{f:HS.f,t:HS.t},Q=stmQk(),on=Q.find(o=>o[2]===D.f&&o[3]===D.t),n=D.f&&D.t?Math.round((new Date(D.t+'T12:00:00')-new Date(D.f+'T12:00:00'))/864e5)+1:0;
  const side=(w,l)=>{const v=D[w];return `<button type="button" class="srd${v?' on':''}" data-act="hsCal" data-w="${w}"><small>${l}</small><b>${v?esc(dates(v).fa):w==='f'?'اول':'امروز'}</b><em>${v?esc(dates(v).wd):'بدون محدودیت'}</em>${v?`<i data-act="hsDClr" data-w="${w}" role="button" aria-label="برداشتن">×</i>`:''}</button>`};
  return `<div class="sh-h"><div><b>بازه تاریخ</b><small class="shsub">تاریخچه کارها</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="srw sr2"><div class="srn"><span class="srni">${ic('cal')}</span><span><b>${D.f||D.t?(D.f?esc(dates(D.f).fa):'اول')+' تا '+(D.t?esc(dates(D.t).fa):'امروز'):'همه روزها'}</b><small>${n?fmt(n)+' روز · ':''}${fmt(hsCnt(D.f,D.t))} کار روی این گوشی</small></span></div>
  <div class="f6h">بازه‌های آماده</div><div class="cufg2">${Q.map(([k,l,f,t])=>`<button type="button" class="cufr${on&&on[0]===k?' on':''}" data-act="hsQk" data-k="${k}"><span class="cufi">${ic(k==='all'?'list':'cal')}</span><span class="tx"><b>${k==='all'?'همه روزها':l}</b>${f?`<small>${f===t?esc(dates(f).fa):esc(dates(f).fa)+' تا '+esc(dates(t).fa)}</small>`:''}</span><em>${fmt(hsCnt(f,t))} کار</em><span class="cufc">${ic('check')}</span></button>`).join('')}</div><div class="f6h">بازه دلخواه</div><div class="srs">${side('f','از')}<span class="sra">${ic('back')}</span>${side('t','تا')}</div>
  <button type="button" class="btn gold srgo xgo" data-act="hsApply">${ic('check')} نمایش این بازه</button></div>`}
ACT.hsRange=()=>{hsInit();HS.d={f:HS.f,t:HS.t};sheet(hsRangeHTML())};
ACT.hsQk=d=>{const o=stmQk().find(x=>x[0]===d.k);if(!o)return;HS.f=o[2];HS.t=o[3];HS.d=null;HS.lim=40;closeSheet();render();const v=$('view');if(v)v.scrollTop=0};
ACT.hsDClr=d=>{if(!HS.d)return;HS.d[d.w]='';sheetKeep(hsRangeHTML())};
ACT.hsCal=d=>{const w=d.w,D=HS.d||(HS.d={f:HS.f,t:HS.t});openCal(D[w]||(w==='f'&&D.t?D.t:todayISO()),iso=>{D[w]=iso;if(D.f&&D.t&&D.f>D.t){if(w==='f')D.t=iso;else D.f=iso}sheet(hsRangeHTML())},{title:w==='f'?'از تاریخ':'تا تاریخ',sub:'بازه تاریخچه',q:[[0,'امروز'],[-1,'دیروز'],[-7,'یک هفته پیش']]})};
ACT.hsApply=()=>{const D=HS.d;if(D){HS.f=D.f||'';HS.t=D.t||''}HS.d=null;HS.lim=40;closeSheet();render();const v=$('view');if(v)v.scrollTop=0};
/* «به انتخاب خودم»: کاربر، نوع، ترتیب */
function hsFiltHTML(){const all=hsViewRows(hsRange()),U=new Map(),K=new Map();for(const x of all){U.set(x.user||'—',(U.get(x.user||'—')||0)+1);const k=hsMeta(x).k;K.set(k,(K.get(k)||0)+1)}const n=hsFilt(all).length;
  const row=(a,v,l,i,c,on)=>`<button type="button" class="cufr${on?' on':''}" data-act="${a}" data-v="${esc(v)}"><span class="cufi">${ic(i)}</span><span class="tx"><b>${esc(l)}</b></span><em>${fmt(c)}</em><span class="cufc">${ic('check')}</span></button>`;
  return `<div class="sh-h"><div><b>به انتخاب خودم</b><small class="shsub">${esc(hsPer())} · چند مورد با هم</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="srw"><div class="f6h">کاربر</div><div class="cufg2">${[...U].sort((a,b)=>b[1]-a[1]).map(([u,c])=>row('hsFU',u,u,'user',c,HS.us.includes(u))).join('')||'<div class="muted">کاری در این بازه نیست</div>'}</div>
  <div class="f6h">نوع</div><div class="cufg2">${[...K].sort((a,b)=>b[1]-a[1]).map(([k,c])=>row('hsFK',k,HSK[k]||k,{doc:'inv',acc:'user',dep:'plus',bank:'bank',list:'track',al:'split',set:'gear',tr:'trash',tag:'tag',msg:'share'}[k]||'list',c,HS.ks.includes(k))).join('')}</div>
  <div class="f6h">اعلان‌های بالای صفحه</div><div class="cufg2"><button type="button" class="cufr${hsBnOn()?' on':''}" data-act="hsBn"><span class="cufi">${ic('bell')}</span><span class="tx"><b>خلاصه آنچه عوض شد، بالای صفحه</b><small>بعد از ثبت هر کار روی همین گوشی: چه چیزی از چه به چه شد</small></span><span class="cufc">${ic('check')}</span></button><button type="button" class="cufr${tlBnOn()?' on':''}" data-act="tlBn"><span class="cufi">${ic('users')}</span><span class="tx"><b>اعلان کار همکاران، بالای صفحه</b><small>یک خط کوچک و کوتاه؛ نشان قرمز روی «تاریخچه» همیشه هست</small></span><span class="cufc">${ic('check')}</span></button></div>
  <div class="cufbar">${hsFN()?`<button class="btn sec" data-act="hsFClr">پاک کردن</button>`:''}<button class="xgo" data-act="close">${ic('check')} نمایش ${fmt(n)} کار</button></div></div>`}
ACT.hsFilt=()=>sheet(hsFiltHTML());
const hsTg=(A,v)=>A.includes(v)?A.filter(z=>z!==v):A.concat([v]);
ACT.hsFU=d=>{HS.us=hsTg(HS.us,d.v);HS.lim=40;render();sheetKeep(hsFiltHTML())};
ACT.hsFK=d=>{HS.ks=hsTg(HS.ks,d.v);HS.lim=40;render();sheetKeep(hsFiltHTML())};
ACT.hsFClr=()=>{HS.us=[];HS.ks=[];render();sheetKeep(hsFiltHTML())};
/* ---- خروجی: همان ستون‌های کیمیا، هر تغییر یک سطر ---- */
function hsExRows(){const L=hsFilt(hsRange()),R=[];L.forEach((x,i)=>{const m=hsMeta(x),D=hsDay(x),lab=m.ev==='o'?((EVT[x.type]||[])[0]||'سایر'):HSEV[m.ev][0],b=[toFa(i+1),dates(D).fa,hsTime(x),x.user||'',x._derived?'از روی سند':lab,HSK[m.k]||'',m.s||'',m.r||'',x.summary||''];
  // v137.3 خواسته صاحب اپ، خروجی هم زمان تطبیق را پرداخت یک کاربر معرفی نکند.
  if(tlWdSync(x)){const v=hsWdParts(x);R.push([...b.slice(0,4),'همگام‌سازی','سند',v.name,toFa(v.no),'زمان همگام‌سازی واریزی با سند، بدون پرداخت جدید','مبلغ تطبیق','',v.amount]);return}
  if(!m.L.length)R.push([...b,x._deal?'معامله':'','',x._deal||'']);else m.L.forEach((z,j)=>R.push(j?['','','','',HSEV[z[0]][0],HSK[z[1]]||'',z[2]!==m.s?z[2]:'',z[3]!==m.r?z[3]:'','',z[4],z[5],z[6]]:[...b,z[4],z[5],z[6]]))});return R}
const HSCOL=['#','تاریخ','ساعت','کاربر','رویداد','نوع','تراکنش','شناسه','شرح','فیلد','مقدار قبلی','مقدار جدید'];
const hsFile=()=>('تاریخچه کارها '+hsPer()).replace(/[\\/:*?"<>|]/g,'-');
function hsPdfHTML(R){const html=`<section class="pg">${pdfTop('تاریخچه کارها',dates())}<div class="sub"><span class="rg">${esc(hsPer())}</span>${HS.q?'<span class="rg">جستجو: '+esc(HS.q)+'</span>':''}${HS.us.length?'<span class="rg">کاربر: '+esc(HS.us.join('، '))+'</span>':''}<span class="rg">${fmt(R.filter(r=>r[0]).length)} کار</span></div>
  <table class="hst"><thead><tr>${HSCOL.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${R.map(r=>`<tr class="${r[0]?'f':''}">${r.map((v,i)=>`<td class="c${i}">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>${pdfFoot()}</section>`;
  const css=`table.hst{width:100%;border-collapse:collapse;margin-top:3mm;table-layout:auto}.hst th{font-size:6.6pt;padding:1.1mm .8mm;text-align:right;white-space:nowrap}.hst td{font-size:6.6pt;padding:.9mm .8mm;vertical-align:top;border-bottom:.12mm solid #a89a7c}
  .hst tr.f td{border-top:.3mm solid #7d6232}.hst td.c0{text-align:center;color:#544c42;width:6mm}.hst td.c1,.hst td.c2{white-space:nowrap}.hst td.c4{font-weight:800}.hst td.c10{color:#8b1a2b;text-decoration:line-through}.hst td.c11{font-weight:800}.hst thead{display:table-header-group}.hst tr{break-inside:avoid}`;
  return pdfDoc(hsFile(),html).replace(/@page\{size:A5 landscape;[^}]*\}/,'@page{size:A4 landscape;margin:8mm 8mm}').replace('</head>','<style>'+css+'</style></head>')}
// v136.3 خواسته صاحب اپ، خروجی گزارش روز واریز با همان فیلترهای صفحه.
ACT.hsPdf=()=>{if(HS.kind==='buyPay')return hsPayExport(true);if(!hsCanExport())return;const R=hsExRows();if(!R.length){toast('کاری برای چاپ نیست',true);return}openPrint(()=>hsPdfHTML(R))};
ACT.hsXls=()=>{if(HS.kind==='buyPay')return hsPayExport(false);if(!hsCanExport())return;const R=hsExRows();if(!R.length){toast('کاری برای Excel نیست',true);return}if(typeof XLSX==='undefined'){toast('برای Excel اینترنت لازم است',true);return}
  const wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};const A=[['تاریخچه کارها — مطلا'],['بازه',hsPer()],[],HSCOL,...R.map(r=>r.map((v,i)=>i===0&&v?+toEn(v):v))];
  const ws=XLSX.utils.aoa_to_sheet(A);ws['!cols']=[{wch:6},{wch:14},{wch:7},{wch:12},{wch:9},{wch:10},{wch:22},{wch:10},{wch:30},{wch:16},{wch:28},{wch:28}];XLSX.utils.book_append_sheet(wb,ws,'تاریخچه');save(hsFile()+'.xlsx',XLSX.write(wb,{bookType:'xlsx',type:'array'}),'فایل Excel تاریخچه آماده شد')};
/* جزئیات یک کار: همه تغییرها (پنجره tlDocHTML) */
function hsChH(x){const m=hsMeta(x);if(!m.L.length)return '';return `<div class="kvh">تغییرها · قبلی ← جدید</div><div class="hs9cd">${hsChL(m)}</div>`}
/* دومین تابع صفحه (متن #act) — خالی؛ وصل کردن جستجو بعد از رسم */
function aAudit(){if(histTab==='ev')setTimeout(hsBindQ,0);return ''}

/* ===== v118.0 خلاصه کار برای خود کاربر (صاحب اپ: «کاربری که کار ثبت را انجام می‌دهد حتماً بفهمد چه اتفاقی می‌افتد») =====
   بعد از هر کار کاربر که چیزی را عوض کرد (audEnd در 15zl)، بالای صفحه یک کارت کوتاه: چه کاری، روی چه کسی، و تا سه تغییر «قبلی ← جدید».
   زدن = جزئیات کامل همان کار؛ کشیدن یا ۶ ثانیه = بسته. خاموش/روشن در «به انتخاب خودم» صفحه تاریخچه (همین گوشی، m_hsbn). */
const hsBnOn=()=>{try{return LS.getItem('m_hsbn')!=='0'}catch(e){return true}};
ACT.hsBn=()=>{try{LS.setItem('m_hsbn',hsBnOn()?'0':'1')}catch(e){}sheetKeep(hsFiltHTML());toast(hsBnOn()?'خلاصه هر کار روشن شد':'خلاصه هر کار خاموش شد')};
function hsDone(x){try{if(!x||!hsBnOn()||window.__audbg)return;const m=hsMeta(x),L=m.L.filter(z=>z[5]||z[6]);if(!L.length)return;const E=HSEV[m.ev];
  /* v118.6: قرص کوچک یک‌خطی (ntPill در 15zg) به‌جای کارت چندخطی؛ وقتی همان کار پیام خودش را بالای صفحه داده، دوباره چیزی نمی‌آید */
  const T=$('toast');if(T&&T.classList.contains('show'))return;
  const z=L[0],one=z[5]&&z[6]?z[4]+': '+z[5]+' ← '+z[6]:z[6]?z[4]+': '+z[6]:z[4]+' برداشته شد',hd=String(x.summary||'').includes(E[0])?x.summary:E[0]+' شد · '+(x.summary||'');
  ntPill({cls:'own',col:E[1],ico:m.ev==='d'?'trash':'check',t:hd+(L.length===1&&one.length<34?' · '+one:''),n:L.length>1?toFa(L.length)+' تغییر':'',ms:2200,tap:()=>ACT.tlOpen({ev:x.id})})}catch(e){console.warn('hsDone',e)}}

/* v118.1: دکمه «N کار دیگر» وقتی نزدیک دیده شدن است خودش ردیف‌های بعدی را می‌آورد */
function hsMoreObs(){moreObs($('hsMoreB'),()=>cur==='audit'&&histTab==='ev',()=>ACT.hsMore())}
