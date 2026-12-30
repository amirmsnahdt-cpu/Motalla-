/* ============ v61.7: جزئیات ردیف پله‌به‌پله ============
   بالای نوار: عملیات (مثلاً «فروش › آبشده») و ردیف پله‌ها (هر پله با مقدارش؛ زدن = برگشت و ویرایش همان لحظه).
   خود نوار فقط یک فیلد دارد (بدون برچسب داخلش) + دکمه بعدی. زیرش: وزن، مظنه و مبلغ زنده.
   مقادیر همان قبلی‌اند (sv.qa / qa.x / qa.p) و ثبت با qaAdd / xrSave / pySave. */
const stKind=()=>{const a=sv.qa;return a.pv?'pv':a.p?'py':a.x?'xr':a.k?(a.ab?'ab':'it'):''};
const stS=(k,lab,u,type,get,set,o)=>({k,lab,u,type:k==='ay'?'dec':type,get,set,...(o||{}),...(k==='ay'?{need:()=>!ayValid(get()),msg:ayMsg}:{})});
/* مظنه ردیف: پیش‌فرض مظنه بالای سند؛ اگر عوض شود فقط برای همین ردیف ذخیره می‌شود */
/* v61.10: مثل نرخ بالای سند، خودش تشخیص می‌دهد عدد «مظنه» (هر مثقال) است یا «هر گرم ۱۸» (با مقایسه با نرخ بالای سند)
   و دیگری را زیرش می‌نویسد. ذخیره همیشه به صورت مظنه است (o.mz)؛ o.mzk فقط یادش می‌ماند کاربر به چه شکل زده (ذخیره نمی‌شود). */
const stMzK=o=>o.mzk||rtK();
// v131.0 خواسته صاحب اپ: نرخ دقیق هر ردیف تا آخر محاسبه حفظ شود، حتی اختلاف یک تومان.
const stMzV=(o,k)=>{const m=mzX(o);return k==='g'?(m?m/MZK:+sv.rate||0):(m||sv.mz||mzOf(sv.rate)||0)};
/* v61.25: در خرید طلا مظنه «مظنه خرید» است: مظنه روز × عیار/۷۵۰ (۷۳۵ / ۷۴۰) — مبلغ خرید تبدیل می‌شود، وزن نه.
   ذخیره همان مظنه ۱۸ است (o.mz)؛ فقط نمایش و ورود به شکل خرید. f = ضریب عیار */
/* v61.60 (خواسته صاحب اپ): در خرید آبشده عیار روی وزن اثر می‌گذارد (وزن ۷۵۰) نه روی قیمت — مظنه همان مظنه روز می‌ماند */
/* v110.9 (صاحب اپ: «عیار متفرقه وقتی تغییر می‌کند روی قیمت اثر بگذارد؛ ۱٫۹۵۰ گرم به عیار ۹۹۵ با قیمت خریدی که می‌زنم درست حساب شود»):
   فقط عیار ۷۰۰ تا ۷۴۹ کسر خرید مغازه است (۷۳۵ / ۷۴۰) و نرخ به شکل «هر گرم خرید» زده می‌شود؛ عیار دیگر (۹۹۵، ۸۷۵…) خلوص است:
   نرخ همان مظنه/هر گرم ۱۸ است و مبلغ = وزن × هر گرم ۱۸ × عیار/۷۵۰ (xrCalc) */
const stBuyF=x=>{if(!(x&&x.a==='gold'&&x.t==='buy'&&!x.pul&&x.cat!=='آبشده')||x.ayw)return 1;const a=+x.ay||750;return a>=700&&a<750?a/750:1};
// v130.3 خواسته صاحب اپ: بازخوانی وزن گرد شده یا نرخ نمایشی نباید مبلغ دقیق را پاک کند.
// v138.4 خواسته صاحب اپ، مبنای ۷۴۰ کنار فی یا مظنهٔ همان پلهٔ تعویض دیده شود.
const stMz=(o,f)=>{f=f||1;const B=f!==1,k0=stMzK(o);return stS('mz',(k0==='g'?'هر گرم ':'مظنه ')+(B?(xrSwap740(o)?'۷۴۰':'خرید'):(k0==='g'?'۱۸':'')),'تومان','num',()=>Math.round((stMzV(o,stMzK(o))||0)*f)||'',v0=>{if(+v0===Math.round((stMzV(o,stMzK(o))||0)*f))return;const v=Math.round((+v0||0)/f);
  // v139.4 خواسته صاحب اپ، در سند قدیمی نرخ گرمِ بازار با مثقال اشتباه نشود.
  const pul=pulEditRow(o),unit=stMzK(o);
  const known=pul&&(v===Math.round(stMzV({},unit))||glOk()&&v===+(unit==='g'?GL.g18:GL.mz));
  const k=v&&!known?rtDetect(v,(pul&&pulFreshGram())||+sv.rate||+ls.get('m_rate',0)||0):unit;o.mzk=k;const m=v?(k==='mz'?v:mzOf(v)):0,base=stMzV({},k);const old=mzX(o);
  o.mz=!m||+v0===Math.round(base*f)?'':m;/* v106.2: نرخ دقیقِ تایپ‌شده (بی‌گرد کردن) — ۱ گرم × ۲۴٬۸۰۰٬۰۰۰ دقیقاً همان مبلغ شود، نه ۲۴٬۷۹۹٬۹۹۹ */o.mzE=o.mz&&v0?(k==='mz'?(+v0)/f:(+v0)/f*MZK):'';if(mzX(o)!==old)o.amT=''},{mz:1})};
/* v61.25: پله «مبلغ» برای همه ردیف‌های پولی — پیش‌فرض مبلغ حساب‌شده؛ اگر عوض شود مبلغ ثابت می‌ماند و نرخ نهایی هر گرم/عدد از آن درمی‌آید */
const stAmT=x=>stS('amT','مبلغ','تومان','num',()=>xrCalc(x,sv.rate).amount||'',v=>{v=Math.round(+v||0);if(v&&v===xrCalc(x,sv.rate).amount)return;if(x.a==='gold'&&(+x.am||x.pul&&!parseFloat(x.w))){x.am=v||'';x.amT='';return}const b=xrCalc({...x,amT:''},sv.rate).amount;x.amT=!v||v===b?'':v},{opt:1,need:()=>x.a==='gold'&&!parseFloat(x.w)&&!(x.pul&&+x.am),msg:x.pul?'وزن یا مبلغ را بزنید':'وزن را وارد کنید',...(x.a==='gold'&&x.pul&&!parseFloat(x.w)?{nopt:1,ph:'مبلغ (تومان) · وزن خالی است، مبلغ را بزنید'}:{})});
/* v61.27: پله «مبلغ» برای کالای فروش و آبشده — مبلغ عوض شود جمع ثابت می‌ماند (it.amT)؛ عوض کردن وزن/عیار/اجرت/سود مبلغ دستی را پاک می‌کند */
/* v61.29: مبلغ دستی درصد سود را هم با مظنه و وزن همان ردیف دوباره حساب می‌کند (کمتر = سود کمتر، بیشتر = سود بیشتر)؛
   درصد تا دو رقم اعشار در a.pp می‌نشیند و مبلغ دقیق در a.amT می‌ماند */
// v131.0 خواسته صاحب اپ: گرد کردن جمع فقط روی سود اعمال می‌شود، اجرت دستی ثابت می‌ماند.
// v132.2 خواسته صاحب اپ، مبلغ دستی با جمع سود محاسبه و با نرخ هر عدد به فرم برگردانده شود
function stItRnd(a,b,S){const g=b.gold,p=(+a.pp||0)/100,T=ppFields(a).ppT;
  const f=a.lf==='ppT'||(a.lf!=='pp'&&T>0)?'ppT':'pp';
  const toPp=()=>{const base=g+b.aj;if(base>0){a.pp=Math.round((S-b.aj-ppFields(a).ppT)/base*10000)/100;if(a.pp<0){a.pp=Math.round((S-b.aj)/base*10000)/100;a.ppT=''}}};
  if(f==='ppT'){const n=S-b.aj-Math.round((g+b.aj)*p);const cnt=a.ppEach?+a.cnt:1;
    if(n>=0&&cnt>0&&n%cnt===0){a.ppT=String(n/cnt);return}
    if(n<0)a.ppT='';toPp();return}
  toPp()}
const stItAm=a=>stS('amT','مبلغ','تومان','num',()=>{const c=itCalc(qaIt(a),sv.rate,sv.tax);return c.tot||''},v=>{/* v118.8 رفع باگ (ویدئوی صاحب اپ: مبلغ ۳۱۲,۰۰۰,۰۰۰ تایپ شد، اجرت «NaN/Infinity» و سود −۱۰۰٪ شد): این تابع با هر حرف تایپ‌شده اجرا می‌شود؛
     قبلاً هر حرف اجرت/سود را روی نتیجه حرف قبلی حساب می‌کرد («۳» تومان → سود −۱۰۰٪ → بقیه حرف‌ها روی همان خراب). حالا هر بار از همان اجرت/سودی که کاربر زده (amB) حساب می‌شود؛
     amB با عوض شدن وزن/عیار/نرخ/کالا یا زدن دوباره اجرت/سود (stLf) از نو گرفته می‌شود */
  if(+v>0&&+v===itCalc(qaIt(a),sv.rate,sv.tax).tot)return;
  const AMK=['pp','ppT','amN0'],sig=[a.k,a.w,a.cnt,ajByCount(a),!!a.ppEach,a.ay,a.mz,a.mzE,a.ab?1:0,sv.tax?1:0,sv.rate].join('|');
  if(!a.amB||a.amB.sig!==sig)a.amB={sig,...Object.fromEntries(AMK.map(k=>[k,a[k]]))};else AMK.forEach(k=>{a[k]=a.amB[k]});
  v=Math.round(+v||0);const it={...qaIt(a),amT:0},b=itCalc(it,sv.rate,sv.tax);
  if(!v||v===b.tot){a.amT='';return}const t=sv.tax&&!it.ab;
  /* v115.8 (بررسی کامل حساب): با مالیات، مبلغ پیش از مالیات طوری انتخاب می‌شود که «پیش از مالیات + ۱۰٪ گرد‌شده» دقیقاً همان مبلغ تایپ‌شده شود
     (قبلاً گاهی ۱ تومان بیشتر/کمتر)؛ زیر بهای طلا مالیاتی نیست (itCalc مالیات منفی نمی‌گیرد) */
  let S=v-b.gold,ex=1;a.amN0=0;if(t&&S>0){S=Math.round(S/1.1);ex=0;for(const d of [0,1,-1,2,-2]){const s2=S+d;if(s2>=0&&b.gold+s2+Math.round(s2*0.1)===v){S=s2;ex=1;break}}}/* v61.46: مبلغ تایپ‌شده با مالیات است؛ پیش از مالیات نگه داشته می‌شود */
  if(it.ab){const base=b.gold+b.aj;if(base>0)a.pp=Math.round((S-b.aj)/base*10000)/100}else stItRnd(a,b,S);/* عدد نامعتبر هیچ‌وقت در اجرت/سود نمی‌نشیند */if(['ajP','ajT','pp','ppT'].some(k=>a[k]!==''&&a[k]!=null&&!isFinite(+a[k])))AMK.forEach(k=>{a[k]=a.amB[k]});/* هیچ مبلغ پیش از مالیاتی دقیقاً به این عدد نمی‌رسد (پله‌های ۱٫۱ تومانی): خود مبلغ با مالیات نگه داشته می‌شود (amN0 → itCalc مالیات = باقی‌مانده) */if(ex)a.amT=b.gold+S;else{a.amT=v;a.amN0=1}},{opt:1});
/* پله‌های اجرت/سود: آخرین خانه‌ای که کاربر زده (a.lf) */
const stLf=(a,k)=>v=>{if(stNv(v)!==stNv(a[k])){a.lf=k;a.amB=null}stCl(a,k)(v)};
const stNv=x=>x===''||x==null||(typeof x==='string'&&!x.trim())?'':isNaN(+toEn(String(x)))?String(x):+toEn(String(x));
/* v61.60: تعداد (دلار، سکه، قطعه) با جداکننده هزارگان: ۲,۰۰۰ */
const grpIn=v=>{const r=decIn(toEn(String(v==null?'':v)).replace(/,/g,'')),i=r.split('.');return (i[0]?(+i[0]).toLocaleString('en-US'):(r.includes('.')?'0':''))+(r.includes('.')?'.'+i.slice(1).join(''):'')};
/* v129.0 خواسته صاحب اپ: وزن معادل فقط نمایش داده شود و عیار ترازو را تغییر ندهد. */
const stCl=(o,k)=>v=>{if(stNv(v)!==stNv(o[k]))o.amT='';o[k]=v};
/* v94.9 (گزارش صاحب اپ: «در سند خرید وقتی عیار تغییر می‌کند مبلغ درست اعمال نمی‌شود»):
   (۱) عوض شدن عیار در ردیف طلا مبلغ دستی (amT) را پاک می‌کند — مثل وزن و نرخ؛ قبلاً مبلغ دستی می‌ماند و عیار تازه اثری نداشت.
   (۲) «تعداد» فقط عدد کامل است (۰.۶ در تعداد = وزنی که جای اشتباه نوشته شده؛ وزن خالی می‌ماند و مبلغ درنمی‌آمد).
   (۳) سکه پارسیان وزن کل لازم دارد (راه «وزن خالی = فقط مبلغ» برایش نیست). (۴) وقتی وزن خالی است پله مبلغ «اختیاری» نمی‌نویسد */
const stAyX=x=>v=>{const n=+v;if(n!==(+x.ay||0))x.amT='';x.ay=n};
// v131.2 خواسته صاحب اپ: فقط تغییر مؤثر در جمع اجرت، مبلغ دستی را آزاد می‌کند.
const stCountSet=o=>v=>{
  const before=ajFields(o).ajT,profit=ppFields(o).ppT;o.cnt=v;
  if(before!==ajFields(o).ajT||profit!==ppFields(o).ppT){o.amT='';o.amB=null}
};
const stAjLabel=o=>ajCounted(o)&&ajByCount(o)?'اجرت هر عدد':'اجرت تومانی';
function stAjEachH(o){
  if(!ajPz(o)&&!o.ajLegacy)return '';
  const on=!!ajByCount(o);
  return `<button type="button" class="ajEach" role="checkbox" aria-checked="${on}" data-act="stAjEach"><i>${on?ic('check'):''}</i><span>اجرت تومانی در تعداد ضرب شود</span><small>${on?qFmt(+o.cnt||0)+' عدد':o.ajLegacy?'مبلغ ثبت‌شده کل است':'مبلغ کل'}</small></button>`
}
ACT.stAjEach=()=>{
  stRead();const o=sv.qa.x||sv.qa;if(!ajPz(o)&&!o.ajLegacy)return;
  const before=ajFields(o).ajT;o.ajEach=!ajByCount(o);
  if(before!==ajFields(o).ajT){o.amT='';o.amB=null}
  svKeep();stRe()
};
// v132.2 خواسته صاحب اپ، سود تومانی تیک جدا دارد و سود درصدی عوض نمی‌شود
function stPpEachH(o){
  if(!ajCounted(o)||o.ab)return '';
  return `<button type="button" class="ajEach" role="checkbox" aria-checked="${!!o.ppEach}" data-act="stPpEach"><i>${o.ppEach?ic('check'):''}</i><span>سود تومانی در تعداد ضرب شود</span><small>${o.ppEach?qFmt(+o.cnt||0)+' عدد':'مبلغ کل'}</small></button>`
}
ACT.stPpEach=()=>{
  const a=sv.qa;if(stKind()!=='it'||!ajCounted(a))return;
  stRead();a.ppEach=!a.ppEach;a.amT='';a.amB=null;
  svKeep();stRe()
};
const stCntN=o=>({need:()=>ajBadCount(o)||o.ppEach&&!(+o.cnt>0)||ajByCount(o)&&(+o.ajT>0||ajPz(o))&&!(+o.cnt>0),msg:'تعداد را به صورت عدد صحیح و بیشتر از صفر وارد کنید'});
/* v94.2 (خواسته صاحب اپ: «شرح کالا در همان قالب پله‌ها باشد؛ مثلاً بعد از وزن بیاید و نوشته شود»): «شرح» یک پله معمولیِ اختیاری است، درست بعد از وزن (سکه و ارز: بعد از تعداد)؛
   با «بعدی» خالی هم رد می‌شود. (خط جدای زیر سرتیتر و پله دُمِ نسخه ۹۴.۰ برداشته شد) */
const stDsS=o=>stS('ds','شرح','','text',()=>o.ds,v=>o.ds=clean(v||''),{opt:1,ph:tkPz(o)?'جستجو یا نام تازه':'جستجو یا شرح تازه',tko:o});/* v120.5: شرح = چند نام جدا با چیپ، فیلد فقط جستجو/نام تازه (15zz-zzzs؛ پارسیان: فهرست آزمایشگاه‌ها) */
/* v112.1 (صاحب اپ: «شرح حافظه داشته باشد و چیزهایی که وارد می‌شود را پیشنهاد بدهد»): شرح‌های قبلی همه سندها، اول همان کالا
   (همان کالای ساخته / آبشده / متفرقه / همان سکه یا ارز)، بعد بقیه؛ به ترتیب دفعات و تازگی. با تایپ فیلتر می‌شود؛ زدن = پر شدن و پله بعد */
const dsKey=o=>!o?'':o.a?'x:'+o.a+':'+(o.pz?'pz':o.a==='gold'?(o.cat||''):''):'i:'+(o.ab?'ab':(o.k||''));
let DSIX=null;
function dsIx(){const sig=custs.length+'|'+((typeof DVN!=='undefined'&&DVN.m_custs)||0);if(DSIX&&DSIX.sig===sig&&DSIX.ref===custs)return DSIX;
  // v135.2 خواسته صاحب اپ، شرح قدیمی نباید نوع شرطی یا پولی را به تحویل عادی تبدیل کند
  const K=new Map(),A=new Map(),put=(M,k,d,at,kk,row)=>{
    let m=M.get(k);if(!m)M.set(k,m=new Map());
    const o=m.get(d)||{d,n:0,t:'',k:kk||k};
    if(row){
      const mode=row.sh===1?'g:abs':row.pul?(row.a==='gold'&&!row.cat?'g:pul':row.cat==='قلک'?'g:qlk':''):undefined;
      if(!o.n)o.mode=mode;else if(o.mode!==mode)o.mode=''
    }
    o.n++;if(at>o.t){o.t=at;o.k=kk||k}m.set(d,o)
  };
  try{for(const c of CU())for(const t of (c.txs||[])){if(t.del||t.type!=='inv')continue;const at=String(t.at0||t.at||t.date||'');
    for(const it of (t.items||[])){const d=dsOf(it);if(d){put(K,dsKey(it),d,at,null,it);put(A,'',d,at,dsKey(it))}}
    for(const x of (t.xr||[])){const d=dsOf(x);if(d){put(K,dsKey(x),d,at,null,x);put(A,'',d,at,dsKey(x))}}}}catch(e){}
  return DSIX={sig,ref:custs,K,A}}
/* v120.5: پیشنهاد شرح‌های کامل (dsSug/dsSugH، v112.1–v115.2) جای خود را به نام‌های جدا داد — 15zz-zzzs tkSug/tkH */
/* v128.3 خواسته صاحب اپ: سود پولی و قلک با ورود عدد اعمال شود، خالی یا صفر یعنی نرخ خام */ function stPulProfit(x){
  return stS('pp','سود','٪','dec',()=>x.pp??'',v=>{
    if((+v||0)!==(+x.pp||0))x.amT='';
    x.pp=v
  },{opt:1,kg:'pp',ph:'خالی یا صفر = نرخ خام',fm:v=>+v?null:'خام'})
}
/* v128.7 خواسته صاحب اپ: کسر و اضافه با علت مشترک و واحد مستقل، بدون تبدیل پول و وزن */ function adjReason(o){return stS('why','علت','','pick',()=>o.why,v=>o.why=v,{search:1,opts:q=>{
  const nq=nzName(toEn(q||''));return bdReasons().filter(t=>!nq||nzName(t).includes(nq)).map(t=>({v:t,t,ico:'tag'}))
},lab0:v=>v||'',add:{t:'علت',fn:n=>clean(n)}})}
// نمونهٔ ۱۴۰٫۱، خواسته صاحب اپ، دو مقدار اختیاری برای اضافهٔ جدید مشتری
function adjPair(p){return p?.m==='adj'&&p.dir==='in'&&p.i==null&&!dkBk()}
function adjTabs(a){
  if(adjPair(a.p))return '';
  const g=!!a.x?.ga,o=g?a.x:a.p;
  if(!o||(!g&&o.m!=='adj')||o.i!=null)return '';
  return '<div class="adjUnits" role="group" aria-label="واحد کسر و اضافه">'+[['r','cash','تومان'],['g','coin','گرم طلا']].map(([v,i,t])=>
    `<button type="button" data-act="adjUnit" data-v="${v}" aria-pressed="${g===(v==='g')}">${ic(i)}${t}</button>`).join('')+'</div>'
}
ACT.adjUnit=d=>{
  const a=sv.qa,g=d.v==='g',o=a.x||a.p;
  if(adjPair(a.p)||!o||o.i!=null||(!o.ga&&o.m!=='adj')||g===!!o.ga)return;
  stRead();
  const dir=o.t||o.dir,why=o.why||'',keep={why,imgs:o.imgs,img:o.img};
  if(o.ga)a.adjWeight=o.w;else a.adjAmount=o.amount;
  if(g){a.p=null;a.x=xrNew(dir,'gold',{...keep,w:a.adjWeight||'',ga:1,cat:dir==='out'?'کسر طلا':'اضافه طلا',ay:750,fd:dir})}
  else{a.x=null;a.p=pyNew('adj',{...keep,dir,fl:1});a.p.amount=a.adjAmount||''}
  a.st=a.stMax=why?1:0;a.sq='';svKeep();qaRe()
};
// v135.5 خواسته صاحب اپ، پلهٔ اختیاری فقط با تیک تنظیمات، بدون جابه‌جایی پله‌ها هنگام همگام‌سازی
const stBuyOptions=new WeakMap();
function stBuy750(a,x){
  if(x.t!=='buy'||x.pul)return [];
  if(!stBuyOptions.has(a))stBuyOptions.set(a,buyRowPrefs(x).entry);
  if(!stBuyOptions.get(a)||(+x.ay||750)===750||!(+x.w>0)||+x.am)return [];
  const basis=()=>costWeight750(xrCalc(x,sv.rate).n,x.ay);
  const get=()=>basis()?Math.round(xrCalc(x,sv.rate).amount/basis())||'':'';
  return [stS('cost750','فی گرم ۷۵۰','تومان','num',get,v=>{
    if(!+v||+v===get()||!basis()||!+x.w||+x.am)return;
    x.amT=Math.round(+v*basis())
  },{opt:1,ph:'فی معادل ۷۵۰'})]
}
// v136.0 خواسته صاحب اپ، یک خطا برای بعدی، لمس مستقیم پله، تیک و ثبت از بالای سند
function stMeasureOK(to=Infinity){
  const a=sv.qa,b=tradeMeasureError(a.x||a);
  if(!b)return true;
  const S=stSteps(),i=S.findIndex(s=>s.k===b.field);
  if(i>=to)return true;
  if(i<0)toast(b.msg,true);else stepInvalid(S,i);
  return false
}
function stSteps(){
  const a=sv.qa,o=a.x||a,S=stFields();
  if(!goodsTrade(o))return S;
  const b=tradeMeasureError(o);
  for(const s of S){
    if(s.k==='cnt'&&countedGold(o))s.opt=0;
    if(s.k===b?.field){s.need=()=>true;s.msg=b.msg}
  }
  return S
}
function stFields(){const a=sv.qa,K=stKind();
  // v134.8 خواسته صاحب اپ، موجودی با عکس پس از انتخاب نوع کالای فروش
  if(K==='it')return [...saleLotStep(a),...(ajCounted(a)||countedGold(a)?[stS('cnt','تعداد','عدد','dec',()=>a.cnt,stCountSet(a),{grp:1,...(a.pz?{pzc:1}:{opt:1}),...stCntN(a)})]:[]),stS('w',a.pz?'وزن کل':'وزن','گرم','dec',()=>a.w,stCl(a,'w'),{pzc:1}),stDsS(a),stS('ay','عیار','','int',()=>a.ay??750,stCl(a,'ay')),stMz(a),/* v61.60: اجرت درصدی و تومانی برای همه کالاها (ساخته، سایر/دست دوم، متفرقه، پارسیان) */stS('ajP','اجرت ٪','٪','dec',()=>a.ajP,stLf(a,'ajP'),{opt:1,kg:'aj'}),stS('ajT',stAjLabel(a),'تومان','num',()=>a.ajT,stLf(a,'ajT'),{kg:'aj',opt:1}),stS('pp','سود ٪','٪','dec',()=>a.pp,stLf(a,'pp'),{opt:1,kg:'pp'}),stS('ppT',a.ppEach?'سود هر عدد':'سود تومان','تومان','num',()=>a.ppT,stLf(a,'ppT'),{opt:1,kg:'pp',ph:a.ppEach?'سود هر عدد به تومان':'سود ثابت تومانی · اختیاری'}),stItAm(a)];
  if(K==='ab')return [...stPcS(a),stS('w','وزن آبشده','گرم','dec',()=>a.w,stCl(a,'w'),{...stPcN(a),pzc:1}),stDsS(a),...(a.sh===1?[]:[stS('ay','عیار','','int',()=>a.ay??750,stCl(a,'ay'))]),stMz(a),stS('pp','سود','٪','dec',()=>a.pp,stCl(a,'pp'),{opt:1}),stItAm(a),stS('lab','آزمایشگاه','','text',()=>a.lab,v=>a.lab=v,{opt:1,asy:1}),stS('ang','شماره انگ','','dig',()=>a.ang,v=>a.ang=v,{opt:1})];
  if(K==='xr'){const x=a.x,g=x.a==='gold',m=x.t==='sell'||x.t==='buy',pcx=abOutX(x),ab=x.cat==='آبشده'?[stS('lab','آزمایشگاه','','text',()=>x.lab,v=>x.lab=v,{opt:1,asy:1}),stS('ang','شماره انگ','','dig',()=>x.ang,v=>x.ang=v,{opt:1})]:[];
    /* خرید/فروش طلا (پولی و غیرپولی): مظنه، وزن، عیار، مبلغ. v61.56 (خواسته صاحب اپ): وزن و مبلغ جدا — پله وزن فقط گرم است (۱۰۰۰ = یک کیلو، نه مبلغ)؛
       v136.0 خواسته صاحب اپ، فقط در پولی و قلک وزن از روی مبلغ محاسبه می‌شود */
    /* v90.9 (خواسته صاحب اپ: «خرید و فروش اول وزن گرفته شود بعد قیمت»): ترتیب مثل کالای ساخته — وزن، عیار، بعد نرخ (هر گرم/مظنه)، بعد مبلغ */
    if(g&&m)return [...(pcx?stPcS(x):saleLotStep(a)),...(x.cat==='مرجوعی'?stRfS(x):[]),...(!x.pul&&countedGold(x)?[stS('cnt','تعداد','عدد','dec',()=>x.cnt,v=>x.cnt=v,{grp:1,...(x.pz?{pzc:1}:{opt:1}),...stCntN(x)})]:[]),stS('w',x.cat==='آبشده'?'وزن ترازو':'وزن','گرم','dec',()=>x.w,v=>{if(stNv(v)===stNv(x.w))return;x.amT='';x.w=v;x.am=''},{...(x.pul?{wOr:x,ph:'وزن (گرم) · خالی = فقط مبلغ'}:{ph:countedGold(x)?'وزن کل (گرم)':'وزن (گرم)',pzc:1}),fm:v=>x.pul&&!+v&&+x.am?'از مبلغ: '+wFmt(xrCalc(x,sv.rate).n)+' گرم':null,...(pcx?stPcN(x):{}),...(x.cat==='مرجوعی'?stRfN(x):{})}),stDsS(x),...(x.sh===1?[]:[stS('ay','عیار','','int',()=>x.ay??750,stAyX(x),x.t==='buy'&&!x.pul&&!x.pgM?{ayo:x}:{})]),stMz(x,stBuyF(x)),...stBuy750(a,x),...(x.pul&&x.t==='sell'?[stPulProfit(x)]:[]),stAmT(x),...ab,...gdFeeSteps(x)];
    if(g&&x.ga)return [adjReason(x),stS('w','وزن ۷۵۰','گرم','dec',()=>x.w,v=>x.w=v,{pzc:1})];
    if(g&&x.hv)return ghvSteps(x);/* v127.1 حواله طلا (15zz-zzzz-zsi) */
    if(g)return [...(pcx?stPcS(x):saleLotStep(a)),...(ajCounted(x)&&!x.pul?[stS('cnt','تعداد','عدد','dec',()=>x.cnt,stCountSet(x),{grp:1,...(ajPz(x)?{pzc:1}:{opt:1}),...stCntN(x)})]:[]),stS('w',x.cat==='آبشده'?'وزن ترازو':'وزن','گرم','dec',()=>x.w,v=>x.w=v,{...(pcx?stPcN(x):{}),...(x.pul||x.cat==='مانده قبلی'?{}:{pzc:1})}),stDsS(x),...(x.sh===1?[]:[stS('ay','عیار','','int',()=>x.ay??750,stAyX(x),x.t==='buy'&&!x.pul&&!x.pgM?{ayo:x}:{})]),
      /* v91.7: دریافت/تحویل طلا — اجرت و سود مثل فروش، فقط بدون مظنه (درصدها به طلا، اجرت تومانی به تومان)؛ آبشده فقط سود */
      ...(xrAjOn(x)?[...(x.cat==='آبشده'?[]:[stS('ajP','اجرت','٪','dec',()=>x.ajP,v=>x.ajP=v,{opt:1,ph:'اجرت ٪ · به طلا حساب می‌شود'}),stS('ajT',stAjLabel(x),'تومان','num',()=>x.ajT,v=>x.ajT=v,{opt:1})]),stS('pp','سود','٪','dec',()=>x.pp,v=>x.pp=v,{opt:1,ph:'سود ٪ · به طلا حساب می‌شود'})]:[]),...ab,...gdFeeSteps(x)];
    return [...saleLotStep(a),stS('q','تعداد',(XA[x.a]||{}).u||'عدد','dec',()=>x.q,stCl(x,'q'),{grp:1}),
      ...(goodsTrade(x)&&weighedCoin(x.a)?[
        stS('w','وزن کل','گرم','dec',()=>x.coinW,v=>x.coinW=v,{ph:'وزن کل سکه‌ها (گرم)'}),
        stS('ay','عیار','','int',()=>x.coinAy,v=>x.coinAy=+v)
      ]:[]),stDsS(x),...(m?[stS('pg','نرخ هر '+((XA[x.a]||{}).u||'عدد'),'تومان','num',()=>x.pg||'',v=>{if(+v!==+x.pg){x.amT='';x.pgA=0}x.pg=v}),stAmT(x)]:[])]}
  /* v61.62 (خواسته صاحب اپ): مانده قبلی هم پله‌به‌پله مثل بقیه ردیف‌ها: مبلغ · طلا · هر مانده اضافه‌شده · «+ مانده دیگر» */
  if(K==='pv'){const p=a.pv,used=new Set(p.xs.map(z=>z.k)),av=[...FXS(),...COINS()].filter(k=>!used.has(k));
    return [stS('r','مبلغ','تومان','num',()=>p.r,v=>p.r=v?String(v):'',{opt:1,nopt:1}),stS('g','طلا','گرم','dec',()=>p.g,v=>p.g=v,{opt:1,nopt:1,ph:'طلا (گرم ۷۵۰)'}),
      ...p.xs.map(z=>stS('x:'+z.k,(XA[z.k]||{t:z.k}).t,(XA[z.k]||{}).u||'عدد','dec',()=>z.v,v=>z.v=v,{opt:1,nopt:1,grp:1})),
      /* v98.6 (خواسته صاحب اپ: «در مانده قبلی شرح می‌خواهم») */stS('ds','شرح','','text',()=>p.ds,v=>p.ds=clean(v||''),{opt:1,ph:'شرح · مثلاً مانده دفتر قدیم'}),
      ...(av.length?[stS('add','مانده دیگر','','pick',()=>'',v=>{if(!XA[v]||p.xs.some(z=>z.k===v))return;p.xs.push({k:v,v:''});a.st=1+p.xs.length-1},{opt:1,nopt:1,add0:1,fm:()=>'＋ دلار، سکه',opts:()=>av.map(k=>({v:k,t:XA[k].t,sub:XA[k].k==='f'?'ارز':'سکه',ico:XA[k].k==='f'?'usd':'coin'}))})]:[])]}
  if(K==='py'){const p=a.p,R=[];if(p.m==='chk')return chkSteps(p);/* v121.6 چک */
    if(adjPair(p))return [adjReason(p),
      stS('amount','مبلغ','تومان','num',()=>p.amount,v=>p.amount=v,{opt:1,nopt:1,ph:'مبلغ (تومان)'}),
      stS('g','طلا','گرم','dec',()=>p.g,v=>p.g=v,{opt:1,nopt:1,pzc:1,ph:'طلا (گرم ۷۵۰)'})];
    if(p.m==='adj'||p.m==='bkx'&&(BKX[p.k]||[])[2])R.push(adjReason(p));
    /* v83.2 (خواسته صاحب اپ): کارتخوان و حواله بانکی = یکی از حساب‌های نوع «بانک» (در حساب‌های مشتری)؛ سند دوطرفه در همان حساب بانک (xf) */
    if(p.m==='pos'||p.m==='hav')R.push(stS('cuId',payOnCustomerPos(p)?'حساب مبدأ':p.m==='pos'?'حساب کارتخوان':'حساب بانک','','pick',()=>p.bk?p.cuId:(p.srcId!=null&&p.srcId!==''?'s'+p.srcId:p.chId?'c'+p.chId:''),v=>{const c=docBankById(v);if(!c){toast('حساب بانک را دوباره انتخاب کنید',true);return false}p.cuId=c.id;p.cuName=cuName(c);p.bk=1;delete p.srcId;p.chId=''},{search:1,bankPick:1,opts:bkCuOpts,lab0:v=>{v=String(v||'');if(v[0]==='s')return (sources.find(z=>String(z.id)===v.slice(1))||{}).name||'';if(v[0]==='c')return (CH('pos').find(z=>String(z.id)===v.slice(1))||{}).name||'';return esc(docBankById(v)?.name||'')},add:{t:'حساب بانک',fn:n=>bkCuNew(n)}}));
    /* v61.47 (خواسته صاحب اپ): مانده هر مشتری با رنگ (قرمز طلبکاریم، آبی بدهکاریم)؛ مبلغ خودکار = مانده سند/حساب،
       اگر صفر بود مانده همان مشتری انتخاب‌شده؛ عدد دلخواه که زده شود همان کسر می‌شود */
    if((p.m==='cust'||p.m==='dep')&&p.dir==='in'&&!dkBk())R.push(stS('cuId','حواله به','','pick',()=>p.m==='dep'?'d'+p.entId:p.cuId,v=>peerInSet(p,v),{search:1,docCash:1,opts:q=>peerInOpts(q,p.i),lab0:v=>String(v||'')[0]==='d'?(p.entName||depName(p)):((CU().find(c=>String(c.id)===String(v))||{}).name),add:{t:'مشتری',form:1}}));
    // v139.9 خواسته صاحب اپ، پرداخت حواله در سند با فهرست کامل و کنترل مبلغ آزاد.
    else if(p.m==='cust'&&!dkBk())R.push(stS('cuId','حواله از','','pick',()=>p.cuId,v=>{
      const c=CU().find(z=>String(z.id)===String(v)),cap=ckOpenClaim(c,p.i);
      if(!cap&&!peerCashExtra(c,"out")){toast('مانده یا دسترسی حساب تغییر کرد. دوباره انتخاب کنید',true);return false}
      p.cuId=c.id;p.cuName=cuName(c);p.amount=cap?Math.min(pyLeft(p)||cap,cap):p.amount||pyLeft(p)
    },{search:1,docCash:1,lab0:v=>((CU().find(c=>String(c.id)===String(v))||{}).name),add:{t:'مشتری',form:1}}));
    else if(p.m==='cust')R.push(stS('cuId',dkBk()?'حساب':'حواله از','','pick',()=>p.cuId,v=>{const c=CU().find(z=>String(z.id)===String(v)&&cuSeen(z)&&String(z.id)!==String(sv.cuId));
      if(!c){toast('این حساب در دسترس نیست. طرف حواله را دوباره انتخاب کنید',true);return false}
      p.cuId=c.id;p.cuName=cuName(c);p.amount=pyLeft(p);if(!dkBk()){if(p.dir==='in')pyCuCap(p);else if(!+p.amount)p.amount=Math.abs(cuBal(c).R)||0}},{search:1,opts:q=>{const dOk=pDig(q),nq=nzName(toEn(q||''));/* v71.2: حواله از مشتری دیگر — اول کسانی که از آنها طلبکاریم (بیشترین طلب بالا) */const L=CU().filter(c=>String(c.id)!==String(sv.cuId)&&cuSeen(c)&&(!nq||cuHit(c,nq,dOk))).map(c=>[c,cuBal(c).R]),D=L.filter(z=>z[1]<0).sort((a,b)=>a[1]-b[1]),O=L.filter(z=>z[1]>=0);return (dkBk()?[...D,...O].slice(0,nq?25:30):[...D,...O].slice(0,nq?30:40)).map(z=>z[0]).map(c=>{const r=cuBal(c).R;return {v:c.id,t:cuName(c),sub:[c.grp||'',c.phone?toFa(c.phone):''].filter(Boolean).join('، ')||'حساب مشتری',ico:c.grp==='بانک'?'bank':'user',...(c.grp==='بانک'?{amt:r?fmt(Math.abs(r)):'۰',lab:ourLab(r),cls:r<0?'d':r>0?'c':'z'}:balPv(c,'r'))}})},lab0:v=>((CU().find(c=>String(c.id)===String(v))||{}).name),add:{t:'مشتری',form:1}}));
    if(p.m==='nm')R.push(stS('cuName',p.dir==='out'?'حواله از':'حواله به','','text',()=>p.cuName,v=>p.cuName=v));
    R.push(stS('amount','مبلغ','تومان','num',()=>p.amount,v=>p.amount=v));
    if(p.m==='bkx'&&!(BKX[p.k]||[])[2])R.push(stS('why','شرح','','text',()=>p.why,v=>p.why=v,{opt:1,ph:p.k==='bpos'?'شرح (اختیاری): نام مشتری، شماره پایانه…':'شرح (اختیاری): شماره چک، پیگیری…'}));
    if(p.m==='hav')R.push(stS('tn','پیگیری','','text',()=>p.tn,v=>p.tn=v,{opt:1}));
    return R}
  return []}
const stFmt=(s,v)=>s.fm&&s.fm(v)!=null?s.fm(v):s.type==='wam'?(+v>=1000?fmt(+v)+' تومان':(+v?toFa(String(v))+' گرم':'')):s.type==='pick'?(s.lab0&&s.lab0(v))||'':s.type==='num'?(+v?fmt(+v):''):s.type==='dec'?(v===''||v==null||!+v?'':(s.grp?qFmt(v):toFa(String(v)))+(s.u&&s.u!=='تومان'?' '+s.u:'')):s.type==='int'?(+v?toFa(String(v)):''):esc(v||'');
/* عملیات و کالا (بالای نوار، بیرون از فیلد) */
/* v61.61 (خواسته صاحب اپ): بالای پنجره ورود ردیف دکمه «برگشت» (یک مرحله عقب: پله قبلی ← فهرست جنس‌ها ← فهرست کارها)؛
   «انصراف» کل همین ردیفِ در حال ورود را دور می‌ریزد و پنجره به حالت اول برمی‌گردد (ردیف ثبت‌شده با انصراف حذف نمی‌شود) */
/* v69.2 (خواسته صاحب اپ): در ورود پله‌ای، دکمه بزرگ «افزودن به سند» پایین برداشته شد؛ به‌جایش تیک بالای کادر سمت چپ (کنار «انصراف») — زدن = آبی به سبز با کشیده شدن تیک، بعد ثبت */
/* v78.9 (خواسته صاحب اپ: «برگشت جای بهتر، انصراف در همه سندها یکسان، فضا ساده‌تر»): برگشت = یک دکمه گرد فقط با فلش در ابتدای ردیف،
   «انصراف» در همه حالت‌ها همان دکمه خاکستری انتهای ردیف (در مرحله‌ها کنار ✓) */
function stHead(D,it,canBack,ok){return `<div class="sthd k-${D[0]}"><button type="button" class="sthb" data-act="stUp" aria-label="برگشت" title="برگشت">${ic('back')}</button><button type="button" class="sthk${it?' two':''}" data-act="${it?'stBack0':'stUp'}" aria-label="تغییر نوع"><span class="sthi">${ic(D[2])}</span>${it?`<span class="stht"><small>${D[1]}</small><b>${esc(it)}</b></span>`:`<b>${D[1]}</b>`}</button>${ok?`<button type="button" class="sthx" data-act="stCancel">انصراف</button><button type="button" class="sthok${ok.cam?' cam':''}" data-act="stFin" aria-label="${ok.cam?'عکس و ثبت':ok.ed?'ذخیره تغییرات':'افزودن به سند'}">${/* v120.4: عکس لازم = دوربین */ok.cam?ic('cam'):DOC_TICK}</button>`:'<button type="button" class="sthx" data-act="qaCancel">انصراف</button>'}</div>`}
const stTag=()=>{const a=sv.qa,K=stKind(),d=a.pv?a.pv.dir:a.d||(a.x&&a.x.fd)||(a.p&&a.p.dir)||(a.x?(a.x.cat==='تعویض'||(a.x.sw&&a.x.t==='buy')?'swap':a.x.cat==='مرجوعی'?'ret':a.x.t):'sell');
  const D=DKA().find(z=>z[0]===d)||DK.find(z=>z[0]===d)||DK[0];let it='';if(K==='it')it=a.k;else if(K==='ab')it=a.sh===1?'آبشده شرطی':'آبشده';else if(K==='xr'){const x=a.x;it=x.cat==='تعویض'?'متفرقه':x.cat==='مرجوعی'?'طلای برگشتی':x.a==='gold'?(x.hv?'حواله طلا':x.pz?'سکه پارسیان':x.cat==='مانده قبلی'?'مانده قبلی طلا':x.sh===1&&x.cat==='آبشده'?'آبشده شرطی':x.pul&&x.cat==='قلک'?'قلک':x.pul?'پولی':x.cat||'طلا'):((x.pul?'پولی ':'')+(x.nt||(XA[x.a]||{}).t||x.a))}else if(K==='pv')it='مانده قبلی';else if(K==='py')it=payOnCustomerPos(a.p)?POS_PAY:a.p.m==='bkx'?(a.p.why||bkxLab(a.p)):dkBk()&&a.p.m==='cust'?'حواله':dkBk()&&a.p.m==='cash'?'نقدی':a.p.m==='cust'?'حواله پولی':a.p.m==='adj'?((a.p.dir==='out'?'کسر':'اضافه')+(a.p.why?' · '+a.p.why:'')):dkST(d==='out'?'out':'in',a.p.m)||(PM[a.p.m]||{}).t||'';
  return {D,it}};
/* v61.11: زیر نوار یک کادر مبلغ مثل پنجره تسویه: مبلغ بزرگ با رنگ اثرش (قرمز = طلبکار می‌شویم، آبی = بدهکار می‌شویم)
   و مشخصات (وزن، مظنه، عیار…) فقط یک خط کوچک زیرش؛ خانه‌های جدا برای مشخصات حذف شد (در ردیف پله‌ها هست) */
const stDir=()=>{const a=sv.qa,K=stKind();if(K==='it'||K==='ab')return -1;if(K==='xr'){const t=a.x.t;return t==='sell'||t==='out'?-1:1}if(K==='py')return a.p.dir==='out'?-1:1;if(K==='pv')return a.pv.dir==='out'?-1:1;return 0};
// v138.4 خواسته صاحب اپ، عنوان نرخ تعویض با خانهٔ هر گرم یکی باشد.
const stMzTx=(o,f)=>{f=f||1;const B=f!==1?(xrSwap740(o)?' ۷۴۰':' خرید'):'',k=stMzK(o),v=Math.round(stMzV(o,k)*f),w=Math.round(stMzV(o,k==='g'?'mz':'g')*f);return v?(k==='g'?'هر گرم'+B+' ':'مظنه'+B+' ')+fmt(v)+(w?' ('+(k==='g'?'مظنه'+B+' ':'هر گرم'+B+' ')+fmt(w)+')':'')+(+o.mz?' <b class="own">این ردیف</b>':''):''};
/* v61.98 (خواسته صاحب اپ): هنگام ویرایش مبلغ یا مظنه/نرخ، مبنا دیده شود تا خطا کم شود — مبلغ حساب‌شده (و اختلاف مبلغ دستی با آن)،
   قیمت لحظه‌ای بازار و نرخ سند؛ زدن روی هر مبنا همان عدد را در فیلد می‌گذارد */
function stRefHTML(){const a=sv.qa,S=stSteps(),cur=S[Math.min(a.st||0,S.length-1)];if(!cur)return '';const K=stKind(),R=[];
  const chip=(l,v,on)=>v?`<button type="button" class="strf${on?' on':''}" data-act="stRefSet" data-v="${Math.round(v)}"><small>${l}</small><b>${fmt(Math.round(v))}</b></button>`:'';
  if(cur.k==='amT'){let base=0,now=0;if(K==='it'||K==='ab'){const it=qaIt(a);base=itCalc({...it,amT:0},sv.rate,sv.tax).tot||0;now=itCalc(it,sv.rate,sv.tax).tot||0}else if(K==='xr'){const x=a.x;base=xrCalc({...x,amT:''},sv.rate).amount||0;now=xrCalc(x,sv.rate).amount||0}
    if(base){R.push(chip('مبلغ حساب‌شده',base,now===base));if(now&&now!==base)R.push(`<span class="strd ${now>base?'up':'dn'}"><small>اختلاف</small><b>${now>base?'+':'−'} ${fmt(Math.abs(now-base))}</b></span>`)}}
  if(cur.mz){const o=K==='xr'?a.x:a,f=K==='xr'?stBuyF(a.x):1,k=stMzK(o),g=k==='g';const mk=glOk()?Math.round((g?GL.g18:GL.mz)*f):0,dc=Math.round((g?(+sv.rate||0):(+sv.mz||mzOf(sv.rate)||0))*f),cv=+cur.get()||0;
    if(mk)R.push(chip('بازار'+(glOld()?'':' · زنده'),mk,cv===mk));if(dc&&dc!==mk)R.push(chip('نرخ سند',dc,cv===dc))}
  /* v126.5: نرخ سکه و ارز — نرخ زنده تابان گوهر (سکه: خرید تابلو و فروش مغازه) و آخرین نرخ همین گوشی */
  if(cur.k==='pg'&&K==='xr'&&a.x&&a.x.a!=='gold'){const x=a.x,cv=+cur.get()||0,b=xrMk(x.a,'buy'),src=GL&&GL.src==='tgn'?'تابان گوهر':'بازار',l=+ls.get('m_px_'+x.a,0)||0;
    if(b){if((XA[x.a]||{}).k==='c'){R.push(chip('خرید '+src,b,cv===b));const sp=xrMk(x.a,'sell');if(sp)R.push(chip('فروش مغازه',sp,cv===sp))}else R.push(chip(src+' · زنده',b,cv===b))}
    if(l&&R.length<2&&!R.some(h=>h.includes('data-v="'+l+'"')))R.push(chip('آخرین نرخ شما',l,cv===l))}
  return R.length?`<div class="strs">${R.join('')}</div>`:''}
ACT.stRefSet=d=>{const I=$('stI');if(!I)return;const v=+d.v||0;I.value=v?v.toLocaleString('en-US'):'';if(I.oninput)I.oninput();try{I.focus({preventScroll:true});const n=I.value.length;I.setSelectionRange(n,n)}catch(_){}};
function stAjCost(sum,w,cnt,ay,title,final){
  if(!(sum>0&&w>0))return '';
  const cell=(title,n,unit)=>`<span><small>${title}</small><b>${fmt(unit??Math.round(sum/n))} <small>تومان</small></b></span>`;
  return `<div class="ajCost">${ic('tag')}${cell(title||(+ay&&+ay!==750?'تمام‌شده گرم ۷۵۰':'تمام‌شده هر گرم'),w,final)}${+cnt?cell('تمام‌شده هر عدد',cnt):''}</div>`
}
function stLive(){const a=sv.qa,K=stKind(),D=[];let am=0,finalCost='';stLive.bk='';
  // v135.7 خواسته صاحب اپ، تنظیمات فروش فقط روی اطلاعات نمایشی اثر دارند
  if(K==='it'||K==='ab'){const S=invCfg(K==='ab'?'ab':'sale'),it=qaIt(a),c=sv.rate||+it.mz?itCalc(it,sv.rate,sv.tax):null;am=c&&c.tot||0;
    if(it.w)D.push(wFmt(it.w)+' گرم'+(S.sellWeight&&it.ay!=750?' (۷۵۰: '+wFmt(Math.round(it.w*it.ay/750*1000)/1000)+')':''));D.push(c&&c.fx?'<b class="own">مبلغ دستی</b>':S.sellRaw?stMzTx(a):'');
    if(S.sellFees&&+it.ajUnit)D.push('اجرت '+ajExpr(it,it.ajT));
    if(S.sellFees&&+it.ppUnit)D.push('سود '+ppExpr(it));
    if(S.sellFinal&&c&&it.w)finalCost=stAjCost(c.tot,costWeight750(it.w,it.ay),it.cnt,it.ay);
    /* v115.3: بهای طلا، اجرت و سود هر کدام جدا (درصد و تومان جدا) */if(S.sellFees&&c&&c.gold&&K==='it'){const J=ajPT(it),f=v=>fmt(Math.round(v)),P=[];P.push(`<span class="stbg"><i>طلا</i>${f(c.gold)}</span>`);
      if(c.aj)P.push(`<span class="stbg aj"><i>${J.P?'اجرت '+toFa(String(Math.round(J.P*100)/100))+'٪'+(J.T?' + '+fmt(Math.round(J.T))+' ت':''):'اجرت تومانی'}</i>${f(c.aj)}</span>`);
      if(c.pr)P.push(`<span class="stbg pp"><i>${+it.pp?'سود '+toFa(String(Math.round(it.pp*100)/100))+'٪'+(+it.ppT?' + '+fmt(Math.round(+it.ppT))+' ت':''):'سود تومانی'}</i>${f(c.pr)}</span>`);
      if(c.tax)P.push(`<span class="stbg"><i>مالیات</i>${f(c.tax)}</span>`);stLive.bk=`<div class="stbk">${P.join('')}</div>`}}
  else if(K==='xr'){const x=a.x,C=xrCalc(x,sv.rate),g=x.a==='gold',m=x.t==='sell'||x.t==='buy';
    const sell=g&&x.t==='sell'?invCfg(x.cat==='آبشده'?'ab':'sale'):null;
    const opts=g&&x.t==='buy'&&!x.pul?buyRowPrefs(x):null;
    const raw=opts?opts.raw:!sell||sell.sellRaw;
    if(g&&m){am=C.amount||0;if(C.n)D.push((x.cat==='آبشده'?'وزن ترازو ':'')+wFmt(C.n)+' گرم'+(+x.am?' <b class="calc">حساب‌شده</b>':'')+(x.cat==='آبشده'&&!x.pul&&C.q&&x.sh!==1&&(sell?sell.sellWeight:opts?.weight!==false)?' · عیار '+toFa(String(+x.ay||750))+' · معادل ۷۵۰ <b>'+wFmt(C.q)+' گرم</b>':''));if(+x.rfP&&!C.fx)D.push('<b class="own">به قیمت فروش</b> هر گرم '+fmt(C.pg)+(x.rfI?' · '+esc(x.rfI):''));else if(C.fx&&(!raw||x.t==='buy'&&x.cat==='متفرقه'&&C.n)){D.push('<b class="own">مبلغ دستی</b>')}else if(C.fx){const B=stBuyF(x)!==1?' خرید':'';D.push('هر گرم'+B+' '+fmt(C.pg)+' (مظنه'+B+' '+fmt(Math.round(C.pg*MZK))+') <b class="own">مبلغ دستی</b>')}else{if(raw)D.push(stMzTx(x,stBuyF(x)));if(raw&&+x.am&&C.prT)D.push('هر گرم با سود '+fmt(Math.round(C.pg*(1+x.pp/100))));if(C.prT&&(!sell||sell.sellFees))D.push('سود '+toFa(String(+x.pp))+'٪ <b>'+fmt(C.prT)+'</b> تومان');const ay=+x.ay||750;if(x.ayw&&opts?.weight&&C.q&&x.cat!=='آبشده')D.push('عیار روی وزن · وزن ۷۵۰ <b>'+wFmt(C.q)+'</b>'+(raw?' × هر گرم <b>'+fmt(C.pg)+'</b>':''));else if(raw&&stBuyF(x)===1&&ay!==750&&!x.pul&&x.cat!=='آبشده'&&C.pg)D.push('عیار '+toFa(String(ay))+' · هر گرم این طلا <b>'+fmt(C.pg)+'</b>')}}
    if(opts&&C.n){
      if(opts.weight&&(!x.ayw||C.fx)&&x.cat!=='آبشده')D.push('وزن ۷۵۰ <b>'+wFmt(costWeight750(C.n,x.ay))+' گرم</b>');
      // v135.6 خواسته صاحب اپ، فی نمایش‌داده‌شده با همان مبنای انتخابی فاکتور
      const price=opts.final&&buyUnitPrice(x,C);
      // v138.4 خواسته صاحب اپ، نرخ پله و جزئیات ردیف حتی در وزن کسری یکی بماند.
      if(price)finalCost=stAjCost(C.amount,price.basis,x.cnt,null,price.label,price.final)
    }
    else if(g&&m&&(!sell||sell.sellFinal)){
      const price=docGoldRate(x,C,sv.rate);
      if(price&&price.view!=='off')finalCost=stAjCost(C.amount,price.basis,x.cnt,x.ay,price.label,price.final)
    }
    else if(g&&!m){if(C.n)D.push(wFmt(C.n)+' گرم');if(C.q)D.push('معادل ۷۵۰: '+wFmt(C.q0!=null?C.q0:C.q));if(x.t==='out'&&(x.cat||'متفرقه')==='متفرقه'&&(+x.ay||750)===750&&C.n)D.push('با عیار ۷۴۰: '+wFmt(Math.round(C.n*740/750*1000)/1000));const J=xrAjTx(x,C);if(J)D.push(J);
      const cost=xrCost(x,C,sv.rate);if(cost?.sum)finalCost=stAjCost(cost.sum,costWeight750(C.n,x.ay),x.cnt,x.ay);
      return `<div class="stam g ${C.n?(stDir()<0?'d':'c'):'z'}"><small>${C.n?(stDir()<0?'طلبکار می‌شویم':'بدهکار می‌شویم'):'وزن را بزنید'}</small><b>${C.q?wFmt(C.q):'—'}<i>گرم ۷۵۰</i></b>${C.amount?`<b class="stam2">${fmt(C.amount)}<i>تومان اجرت</i></b>`:''}${D.length?`<em>${D.join(' · ')}</em>`:''}${finalCost}</div>`}
    else if(!g){if(C.n)D.push(qFmt(C.n));const price=buyUnitPrice(x,C);
      if(price&&price.mode!=='unit'&&price.view!=='off')D.push(price.label+' '+fmt(price.final));
      if(m&&C.pg)D.push('نرخ '+fmt(C.pg)+(C.fx?' <b class="own">مبلغ دستی</b>':xrMk(x.a,x.t)===C.pg?' · '+(GL.src==='tgn'?'تابان گوهر':'بازار'):''));am=m?C.amount||0:0;
      if(!m)return `<div class="stam ${C.n?(stDir()<0?'d':'c'):'z'}"><small>${C.n?(stDir()<0?'طلبکار می‌شویم':'بدهکار می‌شویم'):'تعداد را بزنید'}</small><b>${C.n?qFmt(C.n):'—'}</b></div>`}}
  else if(K==='py'&&adjPair(a.p)){
    const r=+a.p.amount,g=+a.p.g;
    return `<div class="stam ${r||g?'c':'z'}"><small>${r||g?'بدهکار می‌شویم':'مبلغ یا طلا را بزنید'}</small><span class="fz"><b${fitS(r?fmt(r)+' تومان':g?wFmt(g)+' گرم ۷۵۰':'—')}>${r?fmt(r):g?wFmt(g):'—'}<i>${!r&&g?'گرم ۷۵۰':'تومان'}</i></b></span>${r&&g?`<em>طلا <b>${wFmt(g)}</b> گرم ۷۵۰</em>`:''}</div>`
  }
  else if(K==='py'){am=+a.p.amount||0;if(a.p.m==='chk'){if(chkAm0(a.p))return chkLiveA(a.p);D.push(chkLiveTx(a.p))}}
  else if(K==='pv'){const p=a.pv,dd=stDir()<0?'d':'c',L=[];if(parseFloat(p.g))L.push('طلا <b>'+wFmt(p.g)+'</b> گرم');p.xs.forEach(z=>{if(parseFloat(z.v))L.push(esc((XA[z.k]||{t:z.k}).t)+' <b>'+qFmt(z.v)+'</b>')});
    const r=+p.r||0,any=r||L.length;return `<div class="stam ${any?dd:'z'}"><small>${any?(dd==='d'?'طلبکار می‌شویم':'بدهکار می‌شویم'):'مبلغ، طلا یا مانده دیگر را بزنید'}</small><span class="fz"><b${fitS((r?fmt(r):'—')+' تومان')}>${r?fmt(r):'—'}<i>تومان</i></b></span>${L.length?`<em>${L.join(' · ')}</em>`:''}</div>`}
  else return '';
  const d=am?(stDir()<0?'d':'c'):'z',E=D.filter(Boolean),ai=K==='xr'||K==='it'||K==='ab'?stSteps().findIndex(z=>z.k==='amT'):-1;
  return `<div class="stam ${d}${ai>=0&&sv.qa.st!==ai?' tap':''}"${ai>=0&&sv.qa.st!==ai&&am?` data-act="stGo" data-i="${ai}" role="button" aria-label="ویرایش مبلغ"`:''}><small>${am?(d==='d'?'طلبکار می‌شویم':'بدهکار می‌شویم'):'مبلغ این ردیف'}</small><span class="fz"><b${fitS((am?fmt(am):'—')+' تومان')}>${am?fmt(am):'—'}<i>تومان</i></b></span>${E.length?`<em>${E.join(' · ')}</em>`:''}${stLive.bk||''}${finalCost}</div>`}
// v132.6 خواسته صاحب اپ، گزینهٔ متفرقه همراه پیش‌نمایش وزن به‌روز می‌شود
function stHTML(){const a=sv.qa,S=stSteps(),n=S.length;
  // v135.3 خواسته صاحب اپ، با افزوده شدن فهرست، پلهٔ پیش‌نویس نسخهٔ قبل جابه‌جا نشود
  if(!a.stockStep&&S[0]?.k==='stockLot'&&!saleStockKey(a)&&a.st!=null){a.st++;if(a.stMax!=null)a.stMax++}
  // v135.7 خواسته صاحب اپ، با حذف پلهٔ موجودی، پیش‌نویس ورودی روی همان فیلد بماند
  if(a.stockStep===1&&a.x&&!docShowsStock(a.x.t)&&docListAvailable(a,docListKey(a))){
    if(a.st!=null)a.st=Math.max(0,a.st-1);
    if(a.stMax!=null)a.stMax=Math.max(0,a.stMax-1);
    a.sq=''
  }
  // v139.5 خواسته صاحب اپ، پس از حذف فهرست، پله و اعداد پیش‌نویس قبلی حفظ شوند.
  if((a.stockStep===1||a.stockStep===2)&&docLotMode(a)==='sum'){
    if(a.st!=null)a.st=Math.max(0,a.st-1);
    if(a.stMax!=null)a.stMax=Math.max(0,a.stMax-1);
    a.sq=''
  }
  a.stockStep=3;
  /* v125.9: فهرست آزمایشگاه‌ها پیش از رسیدن به پله‌اش آماده می‌شود */if(typeof asyWarm==='function'&&S.some(z=>z.asy))asyWarm();/* v125.0: پله اختیاریِ بی‌گزینه (skip0) اول باز نمی‌شود */if(a.st==null){a.st=S.findIndex(z=>!z.skip0);if(a.st<0)a.st=0}if(a.st>=n)a.st=0;if(a.stMax==null)a.stMax=a.st;const i=a.st,cur=S[i],T=stTag(),ed=a.i!=null||(a.x&&a.x.i!=null)||(a.p&&a.p.i!=null)||!!(a.pv&&a.pv.gid),last=i===n-1||!!(S[i+1]&&S[i+1].add0);
  const seg=S.map((s,k)=>{const v=stFmt(s,s.get()),reach=k<=Math.max(a.stMax,i)||ed;return `<button type="button" class="stp${s.kg?' kg-'+s.kg:''}${k===i?' on':''}${v&&k!==i?' dn':''}${reach?'':' fu'}" data-act="stGo" data-i="${k}"${reach?'':' disabled'}><small>${esc(s.lab)}</small><b${!v&&k!==i&&s.opt&&!s.nopt?' class="op"':String(v||'').length>8?' class="ln'+(s.type==='text'?' tx':'')+'"':''} style="--c:${Math.max(4,String(v||'').length)}">${v||(k===i?'…':s.opt&&!s.nopt?'اختیاری':'—')}</b></button>`}).join('');
  /* v119.6 (صاحب اپ: شبکه v119.1 جای زیاد می‌گیرد، «ردیف باشد»): پله‌ها یک ردیف کوچک‌اند که داخل خود قاب اسکرول می‌شود (`strw`)؛ پله فعلی همیشه در دید است (stStrip)
     v120.2 (صاحب اپ، عکس: «این قسمت‌ها نباید از کادر بزند بیرون»): هم‌پهنا؛ `--k` خانه کامل در دید (پهن‌تر `--k2`)، اسکرول فقط خانه‌به‌خانه، متن داخل خانه کوتاه یا ریز می‌شود */
  const val=cur.get(),ph=cur.ph?cur.ph:cur.type==='wam'?'وزن (گرم) یا مبلغ (تومان)':cur.mz?(stBuyF(sv.qa.x)!==1?'مظنه خرید یا هر گرم خرید (تومان)':'مظنه یا هر گرم ۱۸ (تومان)'):cur.lab+(cur.u?' ('+cur.u+')':'')+(cur.opt?' · اختیاری':''),
    inp=cur.type==='pick'?`<input id="stI" class="stin" type="search" placeholder="${esc(cur.ph||'جستجوی '+cur.lab+'…')}" autocomplete="off" enterkeyhint="search" value="${esc(a.sq||'')}">`:`<input class="stkb" data-kbn="-1" aria-hidden="true" tabindex="-1" ${cur.type==='text'?'':cur.k==='ay'?'inputmode="numeric"':'inputmode="decimal"'} autocomplete="off"><input id="stI" data-kb="${stKbT(cur)}" ${cur.type==='num'?'data-z3 ':''}${tkFixed(cur.tko)?'dir="rtl" aria-label="جستجو یا شرح تازه" spellcheck="false" autocorrect="off" autocapitalize="off" ':''}class="stin${cur.type==='text'?'':' ltr'}" ${cur.type==='text'?'':cur.k==='ay'?'inputmode="numeric"':'inputmode="decimal"'} value="${cur.tko?esc(a.dq||''):cur.type==='wam'?(+val>=1000?Number(val).toLocaleString('en-US'):esc(val||'')):cur.type==='num'?(+val?Number(val).toLocaleString('en-US'):''):cur.grp?esc(grpIn(val)):esc(val==null?'':String(val))}" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="${tkMisc(cur.tko)?'search':last?'done':'next'}"><input class="stkb" data-kbn="1" aria-hidden="true" tabindex="-1" ${cur.type==='text'?'':cur.k==='ay'?'inputmode="numeric"':'inputmode="decimal"'} autocomplete="off">`;
  const canFin=S.every(s=>s.need&&s.need()?false:s.wOr||s.opt||s.type==='int'||stFmt(s,s.get()));
  // v140.0 خواسته صاحب اپ، فلش «بعدی» فقط در مرحلهٔ وزن پرداخت حوالهٔ طلا رنگ دکمه را بگیرد.
  const goldOutWeight=a.x?.hv&&a.x.t==='out'&&cur.k==='w';
  // v138.4 خواسته صاحب اپ، جای ردیف را از ابتدا تا پایان ویرایش ثابت نگه دار، از جمله هنگام تعویض صفحه‌کلید عیار.
  return `<div class="stw${S.some(z=>tkFixed(z.tko))?' tkSteps':''}">${stHead(T.D,T.it,1,{ed,cam:bphNeed(bphCur())})}${adjTabs(a)}<div class="stps strw" style="--k:${Math.min(n,4)};--k2:${Math.min(n,6)};--k3:${Math.min(n,3)}">${seg}</div>
    <div class="fsearch sm st3${goldOutWeight?' goldOutWeight':''}${tkFixed(cur.tko)?' tkQuery':''}">${cur.type==='pick'?ic('search'):''}${inp}${cur.pzc?pzcBtnH():''}${/* v119.2 (صاحب اپ، عکس «آبشده موجود»): پله انتخابی هم دکمه «بعدی» دارد — بدون انتخاب از فهرست هم می‌شود رفت */''}${last&&typeof bphNeed==='function'&&bphNeed(bphCur())?bphBtn(ed,bphCur()):`<button type="button" class="stnx${last?' go':''}" data-act="stNext">${last?ic('check')+'<span>'+(ed?'ذخیره':'افزودن')+'</span>':'<span>بعدی</span>'+ic('back').replace('class="i"','class="i flip"')}</button>`}${stPhIn()}</div>
    <div id="quoteAlert" role="alert"></div>
    ${['cnt','w','q'].includes(cur.k)&&docLotMode(a)==='sum'?docStockBar(a,true):''}
    ${cur.type==='pick'?`<div id="stPk"${cur.goldPeer?' class="goldPeer"':''}>${stPick(cur)}</div>`:''}${cur.tko?`<div class="stlb" id="stTk">${tkH(cur.tko,a.dq||'')}</div>`:''}${cur.lbo?`<div class="stlb" id="stLb">${labH(cur,val)}</div>`:''}${cur.asy&&typeof asyH==='function'?`<div class="stas" id="stAs">${asyH(val)}</div>`:''}${cur.ayo?ayoH(cur.ayo):''}${cur.k==='ajT'?stAjEachH(a.x||a):cur.k==='ppT'?stPpEachH(a):''}
    <div class="stlv" id="stPv">${scrapH()}${stLive()}${stRefHTML()}</div>
    ${stPhRow()}
    ${ed&&!buyRowLocked(stKind(),a.x?.i)?`<div class="stft"><button type="button" class="stdel docTrash" data-act="stDel" title="حذف ردیف" aria-label="حذف ردیف">${ic('trash')}</button></div>`:''}
</div>`}
/* v69.2 (خواسته صاحب اپ): «+ عکس» داخل همان کادر فیلد، در انتهای آن (با شمار عکس‌ها)؛ عکس‌های زده‌شده ردیف کوچکی زیر کادر مبلغ */
function stPhIn(){const x=phT();if(!x)return '';const n=xrPh(x).length;return n?`<button type="button" class="stphin has" data-act="rowGal" aria-label="عکس‌ها">${ic('cam')}<i>${toFa(n)}</i></button>`:phPair({k:'row'},{cls:'sm'})}/* v104.7: بی‌عکس = دو دکمه مستقیم دوربین/گالری؛ با عکس = همان دکمه شمارنده (دیدن و افزودن) */
function stPhRow(){const x=phT();if(!x)return '';const K=xrPh(x);if(!K.length)return '';return `<div class="stph2 only"><span class="stphl2">${K.map((k,i)=>`<button type="button" class="stpht${typeof prvCls==='function'?prvCls(x,k):''}" data-act="rowPhV" data-i="${i}" aria-label="دیدن عکس"><img data-ik="${esc(k)}" alt=""></button>`).join('')}</span></div>`}
/* v61.30: همه فهرست‌های انتخابی (کارتخوان، حساب ما، مشتری…) جستجو دارند و فهرست زیرش دیده می‌شود */
/* v61.31: هر فهرست انتخابی ردیف «افزودن» هم دارد (کارتخوان، حساب ما، مشتری): نام را در جستجو بنویسید و بزنید */
const pkAddRow=(t,q,act)=>`<button type="button" class="bzsr dkrw nw" data-act="${act}"><span class="av">${ic('plus')}</span><span class="tx"><b>${q?'افزودن «'+esc(q)+'»':t+' تازه'}</b><small>${q?t+' تازه':'نامش را در جستجو بنویسید'}</small></span></button>`;
/* v127.3 (صاحب اپ: «مانده‌ها را طلایی و پولی هم می‌خواهم»): ردیف حساب در فهرست‌های انتخاب، مانده طلا و تومان هر دو (اول همان که این ردیف جابه‌جا می‌کند) */
const stPv1=(a,l,c)=>`<span class="stpv ${c||''}"><b>${a}</b><small>${l||''}</small></span>`;
const stPvH=o=>o.amt==null?'':o.amt2!=null?`<span class="stpv2">${stPv1(o.amt,o.lab,o.cls)}${stPv1(o.amt2,o.lab2,o.cls2)}</span>`:stPv1(o.amt,o.lab,o.cls);
// v135.8 خواسته صاحب اپ، فقط حوالهٔ طلا ماندهٔ طلای سند باز را می‌فرستد
const balPv=(c,f,gold)=>{const b=cuBal(c),r=Math.round(b.R||0),g=gold??Math.round((b.G||0)*1000)/1000,R=r?{a:fmt(Math.abs(r)),l:'تومان · '+ourLab(r),c:r<0?'d':'c'}:null,G=g?{a:wFmt(Math.abs(g))+(gold==null?' گ':' گرم'),l:'طلا · '+ourLab(g),c:g<0?'d':'c'}:null,L=(f==='g'?[G,R]:[R,G]).filter(Boolean);
  if(!L.length)return {amt:'۰',lab:'تسویه',cls:'z'};const o={amt:L[0].a,lab:L[0].l,cls:L[0].c};if(L[1]){o.amt2=L[1].a;o.lab2=L[1].l;o.cls2=L[1].c}return o};
// v140.4 خواسته صاحب اپ، به‌روز شدن حساب‌های بانک بدون تعویض فرم یا از دست رفتن رسید.
function docBankRefresh(){
  const p=sv?.qa?.p;
  if(cur!=='sell'||!p||!['hav','pos'].includes(p.m)||!$('stI'))return;
  const step=stSteps()[sv.qa.st||0],el=$('stPk');
  if(step?.bankPick&&el){
    const html=stPick(step);
    if(html!==el.innerHTML)el.innerHTML=html
  }
  const b=document.querySelector('#qa .stp b');
  if(b&&p.bk)b.textContent=docBankById(p.cuId)?.name||'…'
}
function stPick(s){if(s.docCash)return docCashList(s);if(s.remit)return remitList(sv.qa.sq||'',s.remit);const q=sv.qa.sq||'',qn=nzName(toEn(clean(q))),L0=s.opts(q),L=s.search||!qn?L0:L0.filter(o=>srHit(o.t+' '+(o.sub||''),q)),v=s.get();
  if(s.bankPick&&!L.length&&!stAddOk(s))return ckBankEmpty(qn);
  if(s.add){const ex=qn&&L.some(o=>nzName(toEn(o.t))===qn);return `<div class="bzsug cbl dkl">${L.map(o=>`<button type="button" class="bzsr dkrw${String(o.v)===String(v)?' on':''}" data-act="${o.act||'stPickV'}" data-v="${esc(o.v)}"><span class="av">${o.bk?bankBadge(o.bk):ic(o.ico||'check')}</span><span class="tx"><b>${esc(o.t)}</b><small class="${o.cls||''}">${esc(o.sub||'')}</small></span>${stPvH(o)}</button>`).join('')}${ex||!stAddOk(s)?'':pkAddRow(s.add.t,clean(q),'stPkAdd')}</div>`}
  if(!L.length&&L0.length)return '<div class="eh" style="padding:8px">چیزی پیدا نشد</div>';if(!L.length)return `<div class="eh" style="padding:8px">${s.k==='chId'?'کارتخوانی تعریف نشده؛ نامش را بنویسید و «افزودن» بزنید':s.goldPeer?s.empty:'موردی نیست'}</div>${s.k==='chId'?`<div class="fsearch sm chadd">${ic('plus')}<input id="pyCn" placeholder="نام کارتخوان تازه" autocomplete="off"><button class="lnk" data-act="stChAdd">افزودن</button></div>`:''}`;
  if(s.tbl)return `<div class="bzsug cbl dkl stpg sktw">${s.tbl(L,v)}</div>`;/* v121.5: فهرست جدول‌وار (آبشده موجود) */
  let gh0=null;/* v115.4: سرتیتر گروه (مثلاً روز فروش) وقتی گزینه‌ها gh دارند */
  return `<div class="bzsug cbl dkl${L.some(o=>o.gh)?' stpg':''}">${L.map(o=>`${o.gh&&o.gh!==gh0?`<div class="stpgh">${esc(gh0=o.gh)}</div>`:''}<button type="button" class="bzsr dkrw${String(o.v)===String(v)?' on':''}" data-act="${o.act||'stPickV'}" data-v="${esc(o.v)}"><span class="av">${o.bk?bankBadge(o.bk):ic(o.ico||'check')}</span><span class="tx"><b>${esc(o.t)}</b><small class="${o.cls||''}">${esc(o.sub||'')}</small></span>${stPvH(o)}</button>`).join('')}</div>`}
// v131.0 خواسته صاحب اپ: فی تومانی با جداکنندهٔ هزارگان و فی درصدی اعشاری
const stDecimal=(s,t)=>s.grp?grpIn(t):['fb','fs'].includes(s.k)&&/^\d{1,3}([,٬]\d{3}){2,}$/.test(toEn(t))?toEn(t).replace(/[,٬]/g,''):decIn(t);
function stRead(){const a=sv.qa,S=stSteps(),s=S[Math.min(a.st||0,S.length-1)],I=$('stI');if(!s||!I||s.type==='pick')return;const t=I.value;
  // عبور از خانهٔ بدون تغییر، مبلغ دستی یا سود منفی را بازنویسی نکند
  if(I._stKey===s.k&&I._stInitial===t&&['num','dec','int','wam'].includes(s.type))return;
  I._stInitial=null;if(s.tko){a.dq=t;return}
  if(s.type==='wam'){const v=toEn(t).replace(/,/g,'');s.set(+v>=1000?{am:Math.round(+v)}:decIn(v));return}
  s.set(s.k==='ay'?+decIn(t):s.type==='num'?num(t):s.type==='dec'?(s.grp?decIn(toEn(t).replace(/,/g,'')):stDecimal(s,t)):s.type==='int'?(+toEn(t).replace(/\D/g,'')||750):s.type==='dig'?toEn(t).replace(/\D/g,''):clean(t))}
/* مقدار پله فعلی در ردیف پله‌ها همان لحظه نوشته می‌شود */
// v135.2 خواسته صاحب اپ، محاسبهٔ مانده با تغییر تعداد یا وزن بدون تغییر مقدار ورودی
function stPaint(){const P=$('stPv');if(P)numMorph('#stPv .stam .fz>b',()=>{const Q=$('stPv');if(Q)Q.innerHTML=scrapH()+stLive()+stRefHTML()});const a=sv.qa,S=stSteps();/* v61.57: همه پله‌ها تازه می‌شوند (مثلاً مبلغ که زده شود، پله وزن «از مبلغ: … گرم» را نشان می‌دهد) */document.querySelectorAll('#qa .stp').forEach((el,k)=>{const s=S[k],b=el.querySelector('b');if(!s||!b)return;const v=stFmt(s,s.get());b.innerHTML=v||(k===a.st?'…':'—');el.classList.toggle('dn',!!v&&k!==a.st)});stPackQ()
  if(S[a.st]&&S[a.st].mz){const l=document.querySelector('#qa .stp.on small');if(l)l.textContent=S[a.st].lab}quotePaint(S)}
/* v66.7 (خواسته صاحب اپ): رسیدن به هر پله عددی (عیار، وزن/گرم خام، مبلغ و هر گرم ۱۸، انگ) کل مقدار را انتخاب می‌کند تا با اولین رقم عوض شود؛
   پله متنی مکان‌نما را آخر متن می‌گذارد. با onfocus (نه addEventListener) چون همان فیلد بین پله‌ها می‌ماند و شنونده‌ها روی هم جمع می‌شدند */
function stSel(I,s){try{const n=I.value.length;if(s&&/^(int|num|dec|wam|dig)$/.test(s.type))I.setSelectionRange(0,n);else I.setSelectionRange(n,n)}catch(_){}}
function stBind(){phPaint($('qa'));const I=$('stI'),a=sv.qa;if(!I)return;const S=stSteps(),s=S[Math.min(a.st||0,S.length-1)];quotePaint(S);
  // v139.8 خواسته صاحب اپ، لمس نتیجهٔ «حواله به» هنگام تایپ در وب‌کیت گاهی کلیک نمی‌سازد.
  if(s.docCash&&$('stPk'))pxManualTouch($('stPk'),'[data-act="stPickV"],[data-act="docCashMore"],[data-act="cashInfo"]');
  // نمونهٔ ۱۴۰٫۱، خواسته صاحب اپ، لمس فرم اضافه و حواله پولی زیر صفحه‌کلید وب‌کیت
  const bankForm=['hav','pos'].includes(a.p?.m);
  if(bankForm||adjPair(a.p)||a.p?.m==='cust'&&!a.p.bk&&!dkBk()){
    const panel=I.closest('.stw');
    if(panel)pxManualTouch(panel,'[data-act="stGo"],[data-act="stFin"],[data-act="stNext"],[data-act="pzcOpen"]'+(s.bankPick||adjPair(a.p)?',[data-act="stPickV"],[data-act="stPkAdd"]':''))
  }
  if(a.x?.hv){
    const panel=I.closest('.stw');
    if(panel)pxManualTouch(panel,'.remitLine,.remitMore,[data-act="stGo"],[data-act="stFin"],[data-act="stNext"]')
  }
  if(s.type==='pick'){const current=docFormGuard();I.oninput=()=>{
    a.sq=I.value;
    const P=$('stPk');
    if(s.remit||s.docCash)docSearchPaint(I,P,()=>{if(current())P.innerHTML=stPick(s)});
    else if(P)P.innerHTML=stPick(s)
  };/* v121.6: پله انتخابی با ent (تاریخ چک، بانک): Enter = همان متن نوشته‌شده */if(s.remit)I.onkeydown=e=>{
    if(e.key==='Enter'&&clean(I.value)){e.preventDefault();I._docPaint?.();const rows=$('stPk')?.querySelectorAll('[data-act="stPickV"]');
      const first=rows?.[0],acct=first&&CU().find(c=>String(c.id)===first.dataset.v);
      if(first&&($('stPk').querySelectorAll('.remitLine').length===1||acct&&String(acct.cno)===toEn(clean(I.value))))first.click()}
  };else if(s.ent)I.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ACT.stNext()}};return}
  // v138.0 خواسته صاحب اپ، جای فیلد شرح پیش از گرفتن فوکوس و باز شدن کیبورد نهایی شود.
  if(I.closest(".tkSteps"))qaPin();
  I._stKey=s.k;I._stInitial=I.value;
  // v138.4 خواسته صاحب اپ، انتخاب دستی محل نشانگر در شرح را بازنویسی نکن.
  I.onfocus=tkFixed(s.tko)?null:()=>setTimeout(()=>{if(I===document.activeElement&&I._stKey===s.k)stSel(I,s)},0);I.oninput=()=>{if(s.type==='num'){const pos=I.selectionStart||0,b=toEn(I.value.slice(0,pos)).replace(/\D/g,'').length,v=num(I.value);I.value=v?v.toLocaleString('en-US'):'';let p=0,d=0;while(p<I.value.length&&d<b){if(/\d/.test(I.value[p]))d++;p++}try{I.setSelectionRange(p,p)}catch(_){}}
    else if(s.type==='wam'){const v=toEn(I.value).replace(/,/g,'');if(+v>=1000&&/^\d+$/.test(v))I.value=(+v).toLocaleString('en-US');else I.value=decIn(I.value)}else if(s.type==='dec')I.value=stDecimal(s,I.value);else if(s.type==='int')I.value=toEn(I.value).replace(/\D/g,'').slice(0,3);else if(s.type==='dig')I.value=toEn(I.value).replace(/\D/g,'');stRead();svKeep();
    // v138.4 خواسته صاحب اپ، تایپ عبارت جستجو مبلغ یا شرح منتخب را تغییر نمی‌دهد.
    if(!tkFixed(s.tko))stPaint();
    if(s.tko)tkPaint(s.tko,I.value);if(s.lbo)labPaint(s,I.value);if(s.asy&&typeof asyPaint==='function')asyPaint(I.value)};
  // v136.4 خواسته صاحب اپ، تأیید واژهٔ در حال تایپ اندروید از پلهٔ شرح خارج نشود.
  if(s.tko)$('stTk')?.addEventListener('touchstart',tkTouchStart,{passive:true});
  I.onkeydown=e=>{
    if(e.key!=='Enter'||s.tko&&(e.isComposing||e.keyCode===229))return;
    e.preventDefault();
    if(tkMisc(s.tko)){if(!e.repeat)tkMiscEnter(s.tko);return}
    ACT.stNext()
  };
  /* v61.94 (خواسته صاحب اپ): «بعدی» روی خود کیبورد — فلش‌های ⌃⌄ بالای کیبورد آیفون به این دو فیلد نامرئی می‌روند و پله را عوض می‌کنند؛
     در اندروید کلید «بعدی» کیبورد همان Enter است. فوکوس همیشه روی همان فیلد می‌ماند (کیبورد بسته و باز نمی‌شود). */
  document.querySelectorAll('#qa .stkb').forEach(k=>{k.onfocus=()=>{const n=+k.dataset.kbn,J=$('stI');if(J)try{J.focus({preventScroll:true})}catch(_){J.focus()}if(n>0){if(tkMisc(s.tko))tkMiscEnter(s.tko);else ACT.stNext()}else if((sv.qa.st||0)>0)ACT.stUp()}});
  document.querySelectorAll('#qa .stnx,#qa .stp,#qa .stdone,#qa .stdsc,#qa .stlbc,#qa .stayb,#qa .stpzc').forEach(b=>{b.onpointerdown=b.onmousedown=e=>{
    // v138.0 خواسته صاحب اپ، در خرید متفرقه کلیک لمسی «بعدی» با جلوگیری از pointerdown در سافاری از دست نرود.
    if(tkNativeTap(e,b))return;
    if(document.activeElement===I)e.preventDefault()
  }});/* v125.1: فهرست آزمایشگاه‌ها هم کیبورد را نمی‌بندد */{const As=$('stAs');if(As)As.onpointerdown=As.onmousedown=e=>{if(e.target.closest&&e.target.closest('.asyr,.asys button')&&document.activeElement===I)e.preventDefault()}}}
const stKbT=s=>!s?'':s.type==='pick'?'pick':s.type==='text'?'text':'num';
/* v61.94 (خواسته صاحب اپ): با «بعدی» پنجره نمی‌پرد — اگر نوع کیبورد پله بعد همان است، فقط تکه‌ها عوض می‌شوند و همان فیلد
   (با همان فوکوس و کیبورد) می‌ماند؛ ردیف پله‌ها فقط افقی جابه‌جا می‌شود (scrollIntoView عمودی صفحه را تکان می‌داد) */
function stPatch(O,I0){const T=document.createElement('div');T.innerHTML=stHTML();const N=T.firstElementChild;if(!N)return false;const nI=N.querySelector('#stI'),o3=O.querySelector('.st3'),n3=N.querySelector('.st3');if(!nI||!o3||!n3)return false;
  [...I0.attributes].forEach(at=>{if(!nI.hasAttribute(at.name))I0.removeAttribute(at.name)});[...nI.attributes].forEach(at=>{if(I0.getAttribute(at.name)!==at.value)I0.setAttribute(at.name,at.value)});I0.value=nI.getAttribute('value')||'';
  nI.replaceWith(I0);o3.className=n3.className;o3.replaceChildren(...n3.childNodes);O.className=N.className;O.replaceChildren(...[...N.childNodes].map(n=>n===n3?o3:n));return true}
/* v67.0 (خواسته صاحب اپ: «پله فعال کامل دیده نمی‌شود»): پله فعال وسط ردیف می‌آید و اگر نزدیک لبه است دست‌کم کامل و با فاصله دیده می‌شود.
   مقصد محاسبه و در بازه اسکرول (راست‌به‌چپ: منفی) محدود می‌شود؛ اسکرول نرم آیفون گاهی وسط راه می‌ایستاد، پس بعدش یک بار بررسی و اصلاح می‌شود. */
function stStrip(){stPack();const w=document.querySelector('#qa .stps'),o=w&&w.querySelector('.stp.on');if(!o)return;
  /* v120.7: صفحه‌ای که پله فعال در آن است از سرش (pg0، stPack) در دید می‌آید */
  const pg=()=>{let p=o;while(p&&!(p.classList&&p.classList.contains('pg0')))p=p.previousElementSibling;return p||o};
  const tgt=()=>{const r=pg().getBoundingClientRect(),q=w.getBoundingClientRect(),c=getComputedStyle(w),max=w.scrollWidth-w.clientWidth,rtl=c.direction==='rtl',lo=rtl?-max:0,hi=rtl?0:max;
    const d=rtl?r.right-(q.right-(parseFloat(c.paddingRight)||0)):r.left-(q.left+(parseFloat(c.paddingLeft)||0));return Math.max(lo,Math.min(hi,w.scrollLeft+d))};
  const ok=()=>{const r=o.getBoundingClientRect(),q=w.getBoundingClientRect();return r.left>=q.left-1&&r.right<=q.right+1};
  const t=tgt();if(Math.abs(t-w.scrollLeft)<2)return;try{w.scrollTo({left:t,behavior:RM()?'auto':'smooth'})}catch(_){w.scrollLeft=t}
  clearTimeout(w._fx);w._fx=setTimeout(()=>{if(o.isConnected&&!ok())w.scrollLeft=tgt()},520)}
/* v66.9 (خواسته صاحب اپ: «همش میره از اول می‌پره»): ردیف پله‌ها با هر «بعدی» از نو ساخته می‌شد و اسکرول افقی‌اش به اول برمی‌گشت،
   بعد تا پله فعال می‌لغزید — حالا جای اسکرول قبلی نگه داشته می‌شود و فقط از همان‌جا تا پله تازه نرم می‌رود */
function stRe(){const sp=document.querySelector('#qa .stps'),sl=sp?sp.scrollLeft:null,gh=stGhost(),bw=qaDir==='bw',O=document.querySelector('#qa .stw'),I0=$('stI'),S0=stSteps(),c0=S0[Math.min(sv.qa.st||0,S0.length-1)],kb=stKbT(c0);
  let same=false;if(O&&I0&&I0.isConnected&&kb!=='pick'&&I0.dataset.kb===kb){qaDir='';same=stPatch(O,I0);if(same){stBind();phPaint($('qa'));if(document.activeElement!==I0&&$('ov').classList.contains('hide'))try{I0.focus({preventScroll:true})}catch(_){}stSel(I0,c0)}}
  if(!same){qaRe();const I=$('stI');if(I&&document.activeElement!==I&&$('ov').classList.contains('hide')&&!(c0&&c0.type==='pick'&&!c0.search)){try{I.focus({preventScroll:true})}catch(_){I.focus()}}}
  if(sl!=null){const np=document.querySelector('#qa .stps');if(np&&np!==sp){stPack();np.scrollLeft=sl}}stSlide(bw,gh);stStrip();qaPin()}
/* v61.98 (خواسته صاحب اپ): رفتن به پله بعد نرم و پیدا — تصویر فیلد قبلی به سمت راست محو می‌شود و فیلد تازه از چپ می‌آید
   (در راست‌به‌چپ «بعدی» سمت چپ است)، کادر مبلغ کمی بعدش، و پله فعال در ردیف بالا یک بار می‌پرد */
/* v66.8 (خواسته صاحب اپ: «مثل Liquid Glass اپل، روان؛ الان می‌پرد و انگار خطا دارد»):
   علت پرش: تصویر فیلد قبلی position:fixed روی body بود و در آیفون با کیبورد باز (viewport جابه‌جا) بالای پنل می‌افتاد؛
   و وقتی پنل کامل دوباره ساخته می‌شد کل پنل هم یک بار محو و ظاهر می‌شد. حالا:
   ۱) تصویر فیلد قبلی داخل خود پنل (#qa، absolute) و با محو + تاری کم‌کم کنار می‌رود؛ فیلد تازه از تاری روشن می‌شود (بدون پرش جا).
   ۲) پله فعال در ردیف بالا: یک «عدسی شیشه‌ای» از پله قبلی تا پله تازه با فنر می‌لغزد و کمی کش می‌آید (حس مایع)، بعد در همان پله می‌نشیند.
   ۳) کادر مبلغ جابه‌جا نمی‌شود؛ فقط عددش می‌شمارد (numMorph). */
function stGhost(){const q=$('qa'),c=q&&q.querySelector('.st3');if(!c||RM()||c.closest('.tkSteps'))return null;const Q=q.getBoundingClientRect(),r=c.getBoundingClientRect(),g=c.cloneNode(true);
  g.removeAttribute('id');g.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));const I=$('stI'),gi=g.querySelector('.stin');if(gi&&I)gi.value=I.value;
  g.classList.add('stgh');g.style.cssText=`position:absolute;left:${r.left-Q.left}px;top:${r.top-Q.top}px;width:${r.width}px;height:${r.height}px;margin:0;pointer-events:none;z-index:6`;
  const o=q.querySelector('.stp.on');g._k=o?[...o.parentNode.children].indexOf(o):-1;q.appendChild(g);return g}
const STE='cubic-bezier(.32,.72,0,1)';
function stSlide(bw,gh){const q=$('qa');if(q)q.classList.remove('swap','bw');if(gh&&q&&!gh.isConnected)q.appendChild(gh);const d=bw?-1:1,k0=gh?gh._k:-1;
  if(gh&&gh.animate){gh.animate([{opacity:1,filter:'blur(0)',transform:'none'},{opacity:0,filter:'blur(6px)',transform:`translateX(${d*22}px) scale(.97)`}],{duration:240,easing:'ease-out',fill:'forwards'}).onfinish=()=>gh.remove();setTimeout(()=>{if(gh.isConnected)gh.remove()},420)}else if(gh)gh.remove();if(RM())return;
  // v138.0 خواسته صاحب اپ، لایهٔ نشانگر آیفون نباید از کادر ورودی جا بماند.
  const c=q&&!q.querySelector('.tkSteps')&&q.querySelector('.st3:not(.tkQuery)');if(c&&c.animate)c.animate([{opacity:0,filter:'blur(8px)',transform:`translateX(${-d*18}px) scale(.985)`},{opacity:1,filter:'blur(0)',transform:'none'}],{duration:420,delay:40,easing:STE,fill:'backwards'});
  const v=q&&q.querySelector('#stPv');if(v&&v.animate)v.animate([{opacity:.6},{opacity:1}],{duration:300,easing:'ease-out'});
  stLens(k0)}
/* عدسی شیشه‌ای ردیف پله‌ها: داخل خود ردیف (absolute) تا با اسکرول افقی همراه باشد */
function stLens(k0){const w=document.querySelector('#qa .stps'),o=w&&w.querySelector('.stp.on');if(!o||!w.animate)return;const L=[...w.children].filter(x=>x.classList.contains('stp')),k=L.indexOf(o),f=L[k0];
  if(!f||k0===k){o.animate([{transform:'scale(.96)'},{transform:'none'}],{duration:320,easing:STE});return}
  w.querySelectorAll('.stlens').forEach(x=>x.remove());const z=document.createElement('i');z.className='stlens';w.appendChild(z);w.classList.add('lensing');
  const box=e=>({left:e.offsetLeft+'px',top:e.offsetTop+'px',width:e.offsetWidth+'px',height:e.offsetHeight+'px'}),A=box(f),B=box(o),
    mid={left:Math.min(f.offsetLeft,o.offsetLeft)+'px',top:(o.offsetTop+o.offsetHeight*.06)+'px',width:(Math.max(f.offsetLeft+f.offsetWidth,o.offsetLeft+o.offsetWidth)-Math.min(f.offsetLeft,o.offsetLeft))+'px',height:(o.offsetHeight*.88)+'px'};
  Object.assign(z.style,B);/* v75.8 (خواسته صاحب اپ: «لیکوئید نباشد»): همان لغزیدن، بدون کش آمدن مایع */const an=z.animate([{...A},{...B}],{duration:420,easing:STE});
  const end=()=>{z.remove();w.classList.remove('lensing');o.animate([{transform:'scale(1.04)'},{transform:'none'}],{duration:280,easing:STE})};an.onfinish=end;an.oncancel=()=>{z.remove();w.classList.remove('lensing')}}
function stFinish(){stTkC();const K=stKind();if(K==='pv'){ACT.pvSave();return}if(K==='it'||K==='ab')ACT.qaAdd();else if(K==='xr')ACT.xrSave();else if(K==='py')ACT.pySave()}
/* v71.4 رفع باگ («تأیید پنجره را نمی‌بندد»): انتخاب از فهرست (pick) با هر شناسه‌ای درست است؛ قبلاً با +get بررسی می‌شد و
   واریزی (شناسه «d…») عدد نبود → تأیید هر بار به پله «حواله به» برمی‌گشت */
const stOk=s=>s.need&&s.need()?false:s.wOr?true:s.opt||s.type==='int'||(s.type==='wam'?(+sv.qa.x.w||+sv.qa.x.am):s.type==='text'?s.get():s.type==='pick'?(v=>v!==''&&v!=null&&v!=='dundefined')(s.get()):+s.get());
ACT.stNext=()=>{stRead();stTkC();const a=sv.qa,S=stSteps(),i=Math.min(a.st||0,S.length-1),s=S[i];
  /* v121.6: پله انتخابی با «ent» — متن نوشته‌شده (تاریخ چک، نام بانک) با Enter/«بعدی» همان انتخاب می‌شود */if(s&&s.type==='pick'&&s.ent&&clean(a.sq||'')){s.ent(clean(a.sq));a.sq=''}
  if(!stMeasureOK(i+1))return;
  if(!stOk(s)){stepInvalid(S,i);return}
  if(s.type==='int')s.set(+s.get()||750);
  /* v61.82 (خواسته صاحب اپ): در مانده قبلی «بعدی» بعد از آخرین مقدار به «+ دلار، سکه» نمی‌رود؛ همان «افزودن به سند» است */
  if(i>=S.length-1||(S[i+1]&&S[i+1].add0)){stFinish();return}
  /* برگشت برای ویرایش: بعد از «بعدی» به همان جایی می‌رود که بودید */
  let nx=i+1;if(a.stMax>i){nx=Math.min(a.stMax,S.length-1);for(let k=i+1;k<nx;k++)if(!stOk(S[k])){nx=k;break}}
  a.st=Math.min(nx,S.length-1);a.stMax=Math.max(a.stMax||0,a.st);svKeep();stRe()};
/* v69.2: تیک بالا — اول همه پله‌ها بررسی می‌شود؛ درست بود: دکمه سبز می‌شود و تیک کشیده می‌شود، بعد ثبت. اگر ثبت به هر دلیل انجام نشد، دکمه به حال قبل برمی‌گردد */
ACT.stFin=()=>{stRead();stTkC();const S=stSteps(),miss=S.findIndex(s=>!stOk(s));if(miss>=0){stepInvalid(S,miss);return}
  /* v120.4: عکس لازم → پله آخر و همان لحظه دوربین (بدون مکث انیمیشن، تا لمس کاربر از دست نرود) */if(bphNeed(bphCur())){if((sv.qa.st||0)!==S.length-1){sv.qa.st=S.length-1;stRe()}stFinish();return}
  const b=document.querySelector('#qa .sthok');if(!b||RM()){stFinish();return}if(b.classList.contains('go'))return;
  // v135.1 خواسته صاحب اپ، تأیید با تأخیر فقط روی فرم همان ردیف اجرا شود.
  b.classList.add('go');const w=b.closest('.stw'),current=docFormGuard();if(w)w.classList.add('okd');setTimeout(()=>{if(current()&&b.isConnected&&!w?.classList.contains('bye'))stFinish();if(b.isConnected){b.classList.remove('go');if(w)w.classList.remove('okd')}},430)};
/* v69.2: انصراف از بالای کادر — کادر کمی کوچک و محو می‌شود، بعد بسته */
ACT.stCancel=()=>{const w=document.querySelector('#qa .stw');if(!w||RM()||w.classList.contains('bye')){ACT.qaCancel();return}const current=docFormGuard();w.classList.add('bye');setTimeout(()=>{if(current()&&w.isConnected)ACT.qaCancel()},220)};
ACT.stGo=d=>{stRead();stTkC();const a=sv.qa;if(+d.i>(a.st||0)&&!stMeasureOK(+d.i))return;a.stMax=Math.max(a.stMax||0,a.st||0);a.st=+d.i;a.sq='';svKeep();stRe()};
ACT.stPickV=d=>{const a=sv.qa,S=stSteps(),s=S[Math.min(a.st||0,S.length-1)];if(!s||s.type!=='pick'||s.set(d.v)===false)return;a.sq='';if(a.p&&a.p.m==='cust')pyCuCap(a.p);if(a.p&&!a.p.amount&&!adjPair(a.p))a.p.amount=pyLeft(a.p);a.st=(a.st||0)+1;a.stMax=Math.max(a.stMax||0,a.st);svKeep();stRe()};
/* v126.6: ردیف «+ افزودن» پله‌ها: حساب بانک = اجازه ساختن «بانک»، فرم مشتری = اجازه دست‌کم یک نوع غیربانکی؛ بقیه (نوع چک، بانک چک) آزاد */
const stAddOk=s=>!s||!s.add?false:s.add.form?cuAddC():s.add.t==='حساب بانک'?cuAddOk('بانک'):true;
ACT.stPkAdd=()=>{const a=sv.qa,S=stSteps(),i=Math.min(a.st||0,S.length-1),s=S[i];if(!s||!s.add)return;if(!stAddOk(s)){toast('ساختن حساب تازه برای شما باز نیست؛ از مدیر بخواهید',true);return}const n=clean(a.sq||'');
  if(s.add.form){if(!svCu()){toast('اول مشتری سند را انتخاب کنید',true);return}cuRet='peer';sheet(cuFormHTML({name:n}));cuBind();setTimeout(()=>{const f=$(n?'cuP':'cuN');if(f)f.focus()},320);return}
  if(!n){toast('نام '+s.add.t+' را در جستجو بنویسید',true);const I=$('stI');if(I)I.focus();return}
  const id=s.add.fn(n);if(id==null||id==='')return;a.sq='';s.set(id);if(s.k==='srcId')ls.set('m_src_hav',id);if(s.k==='chId')ls.set('m_ch_pos',id);toast('«'+n+'» اضافه شد');ACT.stNext()};
/* مشتری تازه از فهرست «حواله از/به مشتری»: بعد از ذخیره همان‌جا انتخاب می‌شود */
function stPeerNew(c){/* v128.7 خواسته صاحب اپ: حساب تازه طرف حواله طلا هم انتخاب شود */const p=sv.qa&&(sv.qa.x?.hv?sv.qa.x:sv.qa.p);if(!p)return;if(p.m==='dep'){p.m='cust';delete p.entId;delete p.entName;delete p.stlId}p.cuId=c.id;p.cuName=cuName(c);sv.qa.sq='';svKeep();ACT.stNext()}
ACT.stChAdd=()=>{const n=$('pyCn'),name=clean((n&&n.value)||'');if(!name){toast('نام کارتخوان را بنویسید',true);return}const r=chNew(name,'pos');if(r){sv.qa.p.chId=r.id;sv.qa.st=1;svKeep();stRe();toast('«'+name+'» اضافه شد')}};
ACT.stDel=()=>{const K=stKind();if(K==='pv'){if(sv.qa.pv.gid)pvDel(sv.qa.pv.gid);return}if(K==='it'||K==='ab')ACT.qaDel();else if(K==='xr')ACT.xrDel();else if(K==='py')ACT.pyDel()};
ACT.stBack0=()=>{const a=sv.qa;sv.qa={...qaBlank(),d:a.d||(a.pv&&a.pv.dir)||(a.x&&a.x.fd)||(a.p&&a.p.dir)||''};svKeep();qaDir='bw';qaRe('qK')};
/* برگشت یک مرحله: پله قبلی؛ از پله اول به فهرست جنس‌ها (ردیف ثبت‌شده‌ای که ویرایش می‌شود: بستن بدون تغییر)؛ از فهرست جنس‌ها به فهرست کارها */
ACT.stUp=()=>{try{stRead();stTkC()}catch(_){}const a=sv.qa,ed=a.i!=null||(a.x&&a.x.i!=null)||(a.p&&a.p.i!=null)||(a.pv&&a.pv.gid);
  if(a.k||a.x||a.p||a.pv){if((a.st||0)>0){stRead();a.stMax=Math.max(a.stMax||0,a.st);a.st--;a.sq='';svKeep();qaDir='bw';stRe();return}if(ed){ACT.qaCancel();return}ACT.stBack0();return}
  if(a.pk){a.pk='';a.q='';svKeep();qaDir='bw';qaRe();return}
  qaRead();sv.qa={...qaBlank()};dkOpen=true;svKeep();qaDir='bw';qaRe();dkShow()};
/* انصراف = کل ردیف در حال ورود کنار می‌رود (ویرایش ردیف ثبت‌شده: بدون تغییر بسته می‌شود) */
ACT.qaCancel=()=>{sv.qa=qaBlank();dkOpen=false;svKeep();qaDir='bw';qaRe()};
/* v61.60 (خواسته صاحب اپ، فیلم اندروید): وقتی کیبورد باز است نوار مانده پایین سند (#act) پنهان می‌شود تا جا نگیرد —
   در اندروید صفحه با کیبورد کوچک می‌شود و نوار بالای کیبورد می‌آمد. تشخیص: فیلد تایپی فوکوس دارد و ارتفاع دید ۱۴۰px+ کم شده */
let kbBase=0;
function kbChk(){const vv=window.visualViewport,h=Math.round(vv?vv.height:innerHeight),ae=document.activeElement,
  ed=!!ae&&!ae.readOnly&&((ae.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|file|range)$/i.test(ae.type||''))||ae.tagName==='TEXTAREA'||ae.isContentEditable);
  if(!ed||!kbBase)kbBase=Math.max(h,ed?kbBase:0);const on=ed&&kbBase-h>140&&(cur==='sell'||cur==='inv');
  document.documentElement.classList.toggle('kbo',on);
  /* v111.8 (صاحب اپ، اندروید): با باز شدن کیبورد صفحه کوچک می‌شود و نوار معلق پایین (#dock) بالای کیبورد می‌آمد → در هر صفحه‌ای پشت کیبورد پنهان شود */
  document.documentElement.classList.toggle('kbd',ed&&kbBase-h>140)}
(()=>{const f=()=>setTimeout(kbChk,60);if(window.visualViewport)visualViewport.addEventListener('resize',kbChk);addEventListener('resize',kbChk);
  addEventListener('orientationchange',()=>{kbBase=0;f()});document.addEventListener('focusin',f);document.addEventListener('focusout',f)})();

/* ===== v92.9 (خواسته صاحب اپ: «قسمت سند زدن وقتی می‌رسد باید در آن قالب ثابت شود و تکان نخورد و بعد از تأیید اسکرول شود») =====
   تا وقتی پنجره ورود ردیف (فهرست تشخیص باز یا پله‌های قرمز/آبی) باز است، صفحه سند یک بار نرم می‌رود تا پنجره بالای صفحه بنشیند و همان‌جا قفل می‌شود:
   با «بعدی»، باز شدن کیبورد یا عوض شدن قد پنجره، صفحه دیگر بالا و پایین نمی‌پرد (#view.qapin بی‌اسکرول؛ هر اسکرول ناخواسته به جای قفل برمی‌گردد).
   اگر پنجره از جای دیدنی بلندتر باشد قفل نمی‌شود (فقط بالا می‌نشیند) تا چیزی پشت کیبورد گیر نکند. جاپرکن #qasp نمی‌گذارد صفحه کوتاه مانع بالا آمدن پنجره شود.
   با تأیید/افزودن یا انصراف قفل باز می‌شود؛ بعد از افزودن، صفحه نرم تا ردیف تازه می‌رود (qaAfter). */
let QPIN=null;
/* v95.9 (باگ گزارش‌شده با عکس: «دو سه بار روی تشخیص می‌زنم، کادرها به هم می‌ریزد»): قفل پنجره سه راه فرار داشت —
   (۱) بستن فهرست با زدن بیرون از کادر قفل را برنمی‌داشت (صفحه خالی با جستجوی چسبیده به بالا)؛ (۲) با بیرون رفتن از سند، QPIN و کلاس qapin روی #view می‌ماند
   و صفحه حساب و فهرست مشتری‌ها هم به همان جا می‌پرید و اسکرول نمی‌شد؛ (۳) تایمر قفل بعد از ترک صفحه هم اجرا می‌شد. حالا qaPinned() همه جا بررسی می‌شود،
   render() بیرون از سند قفل را برمی‌دارد، و با برداشتن قفل صفحه به جای قبل از قفل برمی‌گردد (y0) */
const qaPinned=()=>!!(QPIN||$('qasp')||document.documentElement.classList.contains('qapn')||($('view')&&$('view').classList.contains('qapin')));
function qaUnpin(){const V=$('view'),y0=QPIN&&cur==='sell'?QPIN.y0:null;QPIN=null;clearTimeout(qaPin.t);document.documentElement.classList.remove('qapn');if(V)V.classList.remove('qapin');const sp=$('qasp');if(sp)sp.remove();if(V&&y0!=null)V.scrollTop=y0}
/* v120.2: عدد خانه پله‌ها کامل دیده شود — اگر جا نشد، خود خانه قلم را ریزتر می‌کند (هیچ رقمی بریده نمی‌شود) */
/* v120.7 (صاحب اپ، عکس خانه «مبلغ ۱۰۰٬۰۰۰٬۰۰۰» ریزشده: «کادرها به اندازه نوشته‌ها بزرگ شود و کش بیاید؛ مبلغ کوچک نشود»): stFitB (ریز کردن عدد) برداشته شد.
   هر خانه به اندازه نوشته‌اش است (کمتر از سهم برابر نه، CSS)؛ خانه‌ها صفحه‌صفحه چیده می‌شوند: هر صفحه دقیقاً پهنای ردیف را پر می‌کند (جای اضافه بین خانه‌های
   همان صفحه پخش می‌شود) و اسکرول فقط از سر صفحه‌ها می‌ایستد (pg0) — پس هیچ خانه‌ای نیمه دیده نمی‌شود و عدد هیچ‌وقت ریز یا بریده نیست. پهنا از used width (بی‌اثر transform) */
function stPack(){const w=document.querySelector('#qa .stps.strw');if(!w)return;const B=[...w.querySelectorAll('.stp')];if(!B.length)return;
  /* v122.3 (ویدیوی صاحب اپ: «این پریدن بعد از عوض شدن صفحه»): پاک کردن پهناها برای اندازه‌گیری، ردیف را کوتاه می‌کرد و مرورگر اسکرول را به صفحه اول
     برمی‌گرداند (پیش از رنگ شدن)، بعد stStrip دوباره تا صفحه دوم می‌لغزید — جای اسکرول نگه داشته و بعد از چیدن برگردانده می‌شود */
  /* همان خانه‌ها با همان نوشته و همان پهنای ردیف = چیدمان عوض نمی‌شود؛ دوباره چیدن، اسکرول نرمِ در حال اجرا را قطع می‌کرد */
  const sig=w.clientWidth+'|'+B.map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join('|');if(w._pk===sig&&B[0].style.flex)return;
  const sl0=w.scrollLeft,sn0=w.style.scrollSnapType;w.style.scrollSnapType='none';
  B.forEach(b=>{b.style.flex='';b.style.maxWidth='';b.classList.remove('pg0')});const cs=getComputedStyle(w),W=w.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0),g=parseFloat(cs.columnGap)||6;if(!(W>20)){w.style.scrollSnapType=sn0;return}
  const N=B.map(b=>{const c=getComputedStyle(b);let x=parseFloat(c.width)||b.offsetWidth;if(c.boxSizing!=='border-box')x+=['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth'].reduce((t,k)=>t+(parseFloat(c[k])||0),0);return Math.min(W,x)});
  /* کمترین تعداد صفحه (حریصانه)، بعد همان تعداد صفحه طوری تقسیم می‌شود که بیشترین کشِ هر خانه کم باشد (نه یک خانه تنها و پهن در صفحه آخر) */
  const n=B.length,tw=(i,j)=>{let t=0;for(let k=i;k<=j;k++)t+=N[k];return t+g*(j-i)};let P=0;for(let i=0;i<n;){let j=i;while(j+1<n&&tw(i,j+1)<=W+.5)j++;P++;i=j+1}
  const F=[...Array(n+1)].map(()=>Array(P+1).fill(Infinity)),C=[...Array(n+1)].map(()=>Array(P+1).fill(-1));F[0][0]=0;
  for(let p=1;p<=P;p++)for(let j=1;j<=n;j++)for(let i=j-1;i>=0;i--){const t=tw(i,j-1);if(t>W+.5)break;const c=Math.max(F[i][p-1],(W-t)/(j-i));if(c<F[j][p]){F[j][p]=c;C[j][p]=i}}
  const G=[];if(C[n][P]>=0){for(let j=n,p=P;p>0;p--){const i=C[j][p];G.unshift([i,j-1]);j=i}}else{for(let i=0;i<n;){let j=i;while(j+1<n&&tw(i,j+1)<=W+.5)j++;G.push([i,j]);i=j+1}}
  G.forEach(([i,j])=>{const ex=(W-tw(i,j))/(j-i+1);for(let k=i;k<=j;k++){B[k].style.flex='0 0 '+Math.max(0,N[k]+ex-.01).toFixed(2)+'px';B[k].style.maxWidth='none'}B[i].classList.add('pg0')});
  w._pk=sig;if(Math.abs(w.scrollLeft-sl0)>.5)w.scrollLeft=sl0;w.style.scrollSnapType=sn0}
let stPkR=0;const stPackQ=()=>{if(stPkR)return;stPkR=requestAnimationFrame(()=>{stPkR=0;stStrip()})};
function qaPin(){stPack();const V=$('view'),q=$('qa');if(!V||!q||cur!=='sell'||!(q.querySelector('.stw')||q.querySelector('.dkbox.open'))){if(qaPinned())qaUnpin();return}
  /* نوار مانده پایین سند تا بسته شدن پنجره کنار می‌رود (مثل وقتی کیبورد باز است) تا پنجره همیشه جا شود و قفل بماند */document.documentElement.classList.add('qapn');
  let sp=$('qasp');if(!sp||sp.parentNode!==V){sp=document.createElement('div');sp.id='qasp';sp.setAttribute('aria-hidden','true');V.appendChild(sp)}
  const vv=window.visualViewport,vr=V.getBoundingClientRect(),avail=Math.max(120,Math.min(V.clientHeight,(vv?vv.height+vv.offsetTop:innerHeight)-vr.top));sp.style.height=Math.round(avail)+'px';
  const y=Math.max(0,Math.round(q.getBoundingClientRect().top-vr.top+V.scrollTop)-8),fits=q.getBoundingClientRect().height<=avail-12,first=!QPIN;
  if(!qaPin.on){qaPin.on=1;V.addEventListener('scroll',()=>{if(!QPIN)return;if(cur!=='sell'||!$('qa')){qaUnpin();return}if(QPIN.lock&&Math.abs(V.scrollTop-QPIN.y)>1)V.scrollTop=QPIN.y},{passive:true});
    if(vv)vv.addEventListener('resize',()=>{if(QPIN)qaPin()})}
  clearTimeout(qaPin.t);QPIN={y,lock:false,fits,y0:first?V.scrollTop:QPIN.y0};
  const lock=()=>{if(!QPIN)return;if(cur!=='sell'||!q.isConnected||!(q.querySelector('.stw')||q.querySelector('.dkbox.open'))){qaUnpin();return}V.scrollTop=QPIN.y;QPIN.lock=QPIN.fits;V.classList.toggle('qapin',QPIN.fits)};
  /* v127.9 حرکت سند با آیکون هماهنگ است */if(first&&!RM()&&!q.classList.contains('dkEntering')&&Math.abs(V.scrollTop-y)>4){V.classList.remove('qapin');requestAnimationFrame(()=>{try{V.scrollTo({top:y,behavior:'smooth'})}catch(_){V.scrollTop=y}});qaPin.t=setTimeout(lock,420)}else lock()}
/* بعد از افزودن ردیف: صفحه تا ردیف تازه (کلیدی که قبلاً نبود) نرم می‌رود */
function qaAfter(K){setTimeout(()=>{if(cur!=='sell'||QPIN)return;const R=[...document.querySelectorAll('#svRows [data-fk]')],el=R.find(e=>!K.has(e.dataset.fk))||R[R.length-1];if(el&&el.scrollIntoView)try{el.scrollIntoView({behavior:RM()?'auto':'smooth',block:'center'})}catch(_){}},90)}

/* v114.2: تیک «اثر عیار» زیر پله عیار ردیف خرید طلا — روی قیمت (پیش‌فرض) یا روی وزن (xrCalc) */
function ayoH(x){const w=!!x.ayw;return `<div class="stayo"><span>اثر عیار</span><button type="button" class="stayb${w?'':' on'}" data-act="stAyM" data-v="p">روی قیمت</button><button type="button" class="stayb${w?' on':''}" data-act="stAyM" data-v="w">روی وزن</button><em>${w?'هر گرم ثابت؛ عیار وزن ۷۵۰ را عوض می‌کند':'وزن ثابت؛ عیار قیمت هر گرم را عوض می‌کند'}</em></div>`}
ACT.stAyM=d=>{const a=sv.qa,x=a&&a.x;if(!x)return;try{stRead()}catch(_){}const w=d.v==='w'?1:0;if(!!x.ayw===!!w)return;if(w)x.ayw=1;else delete x.ayw;x.amT='';stRe()};
