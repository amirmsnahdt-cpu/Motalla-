/* ============ v65.0 (خواسته صاحب اپ): هر واریزی = حساب مشتری + سند؛ پرداخت یک واریزی در یک بخش ============
   ۱) هر واریزی تازه (پنجره خرید، فرم ثبت، چسباندن لیست) به حساب مشتری‌اش وصل می‌شود (پیدا کردن با تلفن یا نام یکتا، وگرنه حساب تازه)
      و یک سند «خرید» در همان حساب می‌خورد (t.auto:'dep'، t.entId). پیوند واریزی ↔ سند همان e.wd={cu,no,amt} است (15q-wd)،
      پس تأیید بانک و تسویه‌های تأییدشده خودکار ردیف پرداخت سند می‌شوند و مانده حساب صفر می‌شود.
   ۲) «تسویه از مشتری» یک سند «دریافت» در حساب پرداخت‌کننده است با ردیف m:'dep' (همان حواله دوطرفه سند فروش، byInv)؛
      قابل چاپ مثل همه سندها. حذف تسویه سندش را برمی‌دارد و حذف/بازگردانی واریزی سندهایش را هم.
   ۳) جزئیات واریزی: یک بخش «پرداخت این واریزی» (مشتری‌ها + بانک) و یک پنل جستجو؛ سندها با سازوکار همان سند دستی (svCommit) ساخته می‌شوند.
   فقط واریزی‌های تازه خودکار؛ برای واریزی قبلی دکمه «ساخت سند» در جزئیات هست. */

/* کالای بدون وزن یا «سایر» در سند: یک ردیف خرید پولی بدون اثر جنسی (k:'o' در فهرست سکه/ارز نمی‌آید) */
if(!XA['کالا'])XA['کالا']={t:'کالا',s:'کالا',u:'مورد',k:'o'};
const COINK={'تمام امامی':'امامی','تمام بهار':'بهار','نیم':'نیم','ربع':'ربع','گرمی':'گرمی'};
function depXr(e){let I=(e.items||[]).filter(z=>+z.amt);/* اقلام فقط اگر جمعشان همان مبلغ واریزی است (بعد از ویرایش مبلغ، یک ردیف طلا با وزن و مبلغ تازه) */if(!I.length||Math.round(I.reduce((s,z)=>s+(+z.amt||0),0))!==Math.round(+e.amount||0))I=[{k:'طلا',q:e.weight||'',amt:+e.amount||0}];
  /* v103.4: هر ردیف ساخته‌شده از واریزی نشان dpr دارد تا بعد از ویرایش سند هم معلوم باشد کدام ردیف «خرید همین واریزی» است */
  return I.map(z=>{const a=Math.round(+z.amt||0),q=parseFloat(toEn(String(z.q||'')))||0;
    if(z.k==='طلا'&&q>0)return xrNew('buy','gold',{w:String(q),ay:750,amT:a,cat:z.t||'متفرقه',dpr:1});
    if(z.k==='سکه'&&COINK[z.t])return xrNew('buy',COINK[z.t],{q:String(q||1),amT:a,dpr:1});
    if((z.k==='دلار'||z.k==='یورو')&&q>0)return xrNew('buy',z.k==='دلار'?'USD':'EUR',{q:String(q),amT:a,dpr:1});
    return xrNew('buy','کالا',{q:'1',amT:a,nt:clean([z.k==='سایر'?'':z.k,z.t||'',z.n||''].filter(Boolean).join(' '))||'خرید',dpr:1})})}

/* ---------- حساب مشتری ---------- */
const phD=p=>toEn(String(p||'')).replace(/\D/g,'');
function cuFindBy(o){const A=CU(),ph=phD(o.phone),nm=nzName(stripName(o.name||''));
  if(o.cuId!=null&&o.cuId!==''){const c=A.find(c=>String(c.id)===String(o.cuId));if(c)return c}
  if(ph.length===11){const c=A.find(c=>phD(c.phone)===ph);if(c)return c}
  if(nm){const L=A.filter(c=>nzName(c.name)===nm||nzName(cuName(c))===nm);if(L.length===1)return L[0]}return null}
// v138.5 خواسته صاحب اپ، در افتتاح حساب از واریزی هم شمارهٔ تکراری ثبت نشود
function cuMakeBy(o,why){
  for(const [k,v] of [['phone',cuPhoneKey(o.phone)],['nid',dg(o.nid||'')]]){
    const hit=cuIdentityHit(null,k,v);
    if(hit){toast(cuIdentityMsg(hit,k),true);return null}
  }
  const now=ns(),iban=o.iban&&ibanOk(o.iban)?o.iban:'',c={id:nid++,title:o.title||'',name:clean(stripName(o.name||'')),phone:cuPhoneKey(o.phone).length===11?cuPhoneKey(o.phone):'',nid:toEn(o.nid||''),note:'',grp:'',av:'',idImgs:[],txs:[],createdAt:now,lastAt:now,by:who()};
  if(iban||o.card)c.bk={iban,card:o.card||'',holder:clean(o.holder||'')||c.name,at:now};
  custs.push(c);logA('cust','افتتاح حساب مشتری'+(why?' ('+why+')':''),cuName(c));return c}
const cuOf=(o,why)=>cuFindBy(o)||cuMakeBy(o,why);

/* ---------- ساخت سند با همان سازوکار سند دستی (svCommit)، بدون دست زدن به سند باز کاربر ---------- */
function docMake(c,set){const S0=sv;let R=null;window.__docMk=(window.__docMk||0)+1;try{sv=svBlank(c.id);sv.rate=0;sv.mz=0;set(sv);R=svCommit()}finally{sv=S0;window.__docMk--}return R}
// v136.7 خواسته صاحب اپ، در برگشت به فهرست مشتریان، حساب از نمایهٔ همین درخواست خوانده می‌شود.
const depDoc=(e,byCu)=>{if(!e||!e.wd)return null;const id=String(e.wd.cu),c=byCu?byCu.get(id):custs.find(z=>!z.del&&String(z.id)===id),t=c&&(c.txs||[]).find(t=>!t.del&&t.type==='inv'&&String(t.no)===String(e.wd.no));return t?{c,t}:null};
/* سند خرید فروشنده برای یک واریزی (e باید در entries باشد) */
/* v71.0: سند خرید همان شماره سیستمی خرید (e.sno) را می‌گیرد تا هر خرید یک شماره داشته باشد (اگر آن شماره قبلاً سند دیگری است، شماره بعدی) */
function depDocMake(e,c){const R=docMake(c,s=>{s.dk='buy';s.date=e.entryDate||todayISO();s.xr=depXr(e);if(+e.sno)s.no0=+e.sno});R.t.auto='dep';R.t.entId=e.id;R.t.dep=e.id;
  e.wd={cu:c.id,no:R.t.no,amt:+e.amount||0,w:String(e.weight||'')};e.cuId=c.id;saveCu();saveE();return R}
/* بعد از ویرایش مبلغ/وزن واریزی: سند خودکارش با همان شماره دوباره ساخته می‌شود (ردیف‌های پرداخت می‌مانند).
   v91.9 (باگ ریشه‌ای): مبلغ خرید = e.wd.amt است، نه مبلغ خود واریزی اصلی. وقتی بخشی از واریزی جدا می‌شود (مانده بعد از کم شدن تسویه مشتری،
   پرداخت از چند بانک) مبلغ واریزی اصلی کم می‌شود ولی خرید همان است؛ قبلاً اولین ویرایش بعدی، سند خرید فروشنده را به اندازه همان بخش کوچک می‌کرد
   (بدهی ما به فروشنده گم می‌شد). حالا فقط «تغییری که کاربر در مبلغ داده» (d) روی مبلغ خرید می‌نشیند */
/* v103.4 (صاحب اپ، سند ۲۲۵۴: «مبلغش کلاً ۴۶ بوده، تسویه هم شده ولی مانده دارد»): ریشه — سند خودکار واریزی با اولین باز و ذخیره شدن
   (ویرایش سند، تسویه از روی مانده) نشان auto را از دست می‌داد؛ از آن به بعد اصلاح مبلغ واریزی فقط wd.amt را عوض می‌کرد و ردیف خرید سند
   همان مبلغ قدیمی می‌ماند (۹۲ در برابر واریزی ۴۶ → ۴۶ میلیون بدهی ساختگی). حالا «سند زاده‌شده از واریزی» (depLine) با هر ویرایشی شناخته
   می‌شود (t.dep که svCommit نگه می‌دارد؛ سندهای قدیمی از زنجیره ویرایش edOf) و تغییر مبلغ واریزی فقط روی ردیف‌های خرید همان واریزی (dpr)
   می‌نشیند؛ بقیه ردیف‌ها و پرداخت‌هایی که کاربر اضافه کرده دست نمی‌خورند. */
function depLine(e,D){D=D||depDoc(e);if(!D||!e)return null;const id=String(e.id),t=D.t;if((t.auto==='dep'&&String(t.entId)===id)||(t.dep!=null&&String(t.dep)===id))return D;
  const T=D.c.txs||[];let r=t,n=0;while(r&&r.edOf!=null&&n++<40){r=T.find(z=>String(z.id)===String(r.edOf));if(r&&r.auto==='dep'&&String(r.entId)===id)return D}return null}
/* شماره ردیف‌های «خرید همین واریزی» در سند: ردیف‌های نشان‌دار؛ سند قدیمی = ردیف‌های خریدی که در نسخه خودکار اول زنجیره بوده‌اند */
function depRowsIx(e,D){const t=D.t,X=t.xr||[],M=X.map((x,i)=>x.dpr?i:-1).filter(i=>i>=0);if(M.length)return M;
  if(t.auto==='dep'&&String(t.entId)===String(e.id))return X.map((x,i)=>x.t==='buy'?i:-1).filter(i=>i>=0);
  const T=D.c.txs||[];let r=t,n=0;while(r.edOf!=null&&n++<40){const q=T.find(z=>String(z.id)===String(r.edOf));if(!q)break;r=q}
  const k1=x=>[x.t,x.a,x.cat||'',x.nt||''].join('|'),k2=x=>k1(x)+'|'+Math.round(+x.amount||+x.amT||0),O=(r.xr||[]).filter(x=>x.t==='buy');
  for(const k of [k2,k1]){const used=new Set(),I=[];X.forEach((x,i)=>{if(x.t!=='buy')return;const j=O.findIndex((q,qi)=>!used.has(qi)&&k(q)===k(x));if(j>=0){used.add(j);I.push(i)}});if(I.length)return I}return []}
const depBuyOf=(e,D)=>depRowsIx(e,D).reduce((a,i)=>a+Math.round(+((D.t.xr||[])[i]||{}).amount||0),0);
/* بعد از ویرایش مبلغ/وزن واریزی: مبلغ خرید همین واریزی در سندش d تومان عوض می‌شود (پایه = ردیف‌های خرید خود سند، نه نسخه ذخیره‌شده) */
function depDocFix(e,d){const D=depLine(e);d=Math.round(+d||0);
  if(!D){/* v102.5: واریزی «واریز به مشتری» از سند معمولی — سند دست نمی‌خورد ولی wd.amt همراه مبلغ واریزی می‌رود */if(e&&e.wd&&d){e.wd.amt=Math.max(0,Math.round(+e.wd.amt||0)+d);saveE()}return}
  const t=D.t,pure=t.auto==='dep'&&String(t.entId)===String(e.id)&&!(t.items||[]).length&&(t.xr||[]).every(x=>x.t==='buy'),base=depBuyOf(e,D)||Math.round(+e.wd.amt||+e.amount||0),want=Math.max(0,base+d);
  if(pure){if(want===base&&String(e.wd.w||'')===String(e.weight||''))return;
    // v133.8 خواسته صاحب اپ، در بازسازی خرید با اصلاح مبلغ واریزی، ثبت‌کنندهٔ قبلی حفظ می‌شود.
    const R=docMake(D.c,s=>{
      s.edit={tx:t.id,no:t.no};s.dk='buy';s.date=t.date;
      const prev=t.xr||[];
      s.xr=depXr({...e,amount:want});
      if(s.xr.length===prev.length)s.xr.forEach((x,i)=>Object.assign(x,rowOrigin(prev[i])));
      else if(s.xr.length===1&&prev.length){
        // اگر چند قلم به یک ردیف خلاصه شدند، فقط مشخصات مشترک قابل انتساب است.
        const first=prev[0],same=prev.every(x=>x.pby===first.pby&&x.pat===first.pat);
        Object.assign(s.xr[0],same?rowOrigin(first):{_ld:1});
      }
      s.pays=(t.pays||[]).map(p=>({...p,...rowOrigin(p)}));
    });R.t.auto='dep';R.t.entId=e.id;R.t.dep=e.id}
  else{if(!d)return;const I=depRowsIx(e,D);if(!I.length)return;
    const R=docMake(D.c,s=>{Object.assign(s,invSv(D.c,t));s.edit={tx:t.id,no:t.no};let left=d;
      for(let j=I.length-1;j>=0&&left;j--){const x=s.xr[I[j]];if(!x)continue;const cur=Math.round(+((t.xr||[])[I[j]]||{}).amount||+x.amT||0),nv=Math.max(0,cur+left);left-=nv-cur;x.amT=nv;x.dpr=1;if(left>0)break}});R.t.dep=e.id}
  e.wd.amt=Math.max(0,Math.round(+e.wd.amt||base)+d);e.wd.w=String(e.weight||'');saveCu();saveE()}
/* سند زاده‌شده از واریزی که بدهی ما در آن بیشتر از واریزی‌های در راهش است (مثل سند ۲۲۵۴ پیش از این نسخه): کارت «مبلغ خرید با مبلغ واریزی یکی نیست» */
function depGap(e){try{if(!e||!e.wd||e.splitOf!=null||e.del)return null;const D=depLine(e);if(!D)return null;memoClear();
    const P=depBuyOf(e,D),F=wdFamAmt(e);if(!(P>F))return null;const own=wdRoots().filter(z=>z.wd&&String(z.wd.cu)===String(D.c.id)&&String(z.wd.no)===String(D.t.no));
    const pend=own.reduce((a,z)=>a+wdState(z).pend,0),owe=Math.round(txD(D.t).r||0),gap=Math.min(P-F,owe-pend);if(!(gap>=1))return null;
    if(e.wd.gk===P+'|'+F)return null;return {D,P,F,gap}}catch(_){return null}}
function depGapHTML(e){const G=depGap(e);if(!G)return '';const {P,F,gap}=G;
  return `<div class="dgap"><div class="dgh"><i>${ic('info')}</i><span><b>مبلغ خرید این سند با مبلغ واریزی یکی نیست</b><small>خرید ${fmt(P)} · واریزی ${fmt(F)} · ${fmt(gap)} تومان بدهی ما به این مشتری در هیچ واریزی نیست</small></span></div>
  <div class="dgb"><button class="dgp" data-act="depGapFix" data-id="${e.id}">${ic('check')}<span>خرید ${fmt(P-gap)} بوده؛ سند اصلاح شود</span></button><button class="dgs" data-act="depGapOk" data-id="${e.id}">درست است؛ بقیه جدا پرداخت می‌شود</button></div></div>`}
ACT.depGapFix=d=>{const e=entries.find(z=>String(z.id)===String(d.id)),G=depGap(e);if(!G)return;if(!can('debt')&&!can('edit')){toast('دسترسی اصلاح سند برای حساب شما فعال نیست',true);return}
  askConfirm('مبلغ خرید سند '+toFa(G.D.t.no)+' از '+fmt(G.P)+' به '+fmt(G.P-G.gap)+' تومان اصلاح شود؟ بدهی ما به این مشتری '+fmt(G.gap)+' تومان کم می‌شود.','اصلاح سند',()=>{
    const no=G.D.t.no,c=G.D.c;depDocFix(e,-G.gap);if(e.wd)e.wd.amt=wdFamAmt(e);saveE();logA('edit','اصلاح مبلغ خرید سند از روی واریزی',cuName(c)+' | سند '+toFa(no)+' | '+fmt(G.P)+' → '+fmt(G.P-G.gap)+' تومان',{ids:[e.id],cu:c.id});memoClear();const N=depDoc(e);if(cur==='inv'&&N)invOpen(N.c.id,N.t.id);else render();toast('سند '+toFa(no)+' اصلاح شد ✓')})};
ACT.depGapOk=d=>{const e=entries.find(z=>String(z.id)===String(d.id)),G=depGap(e);if(!G)return;e.wd.gk=G.P+'|'+G.F;saveE();render();toast('ثبت شد؛ این اختلاف دیگر نشان داده نمی‌شود')};
/* ترمیم سندی که با همان باگ کوچک شده: واریزی اصلی «مانده» زنده دارد و مبلغ خرید ثبت‌شده درست برابر مبلغ خود واریزی اصلی شده
   (یعنی بعد از جدا شدن مانده یک بار با مبلغ کم‌شده دوباره ساخته شده) → مبلغ مانده به سند برمی‌گردد. در حالت سالم این دو هیچ‌وقت برابر نیستند */
/* v110.1: ترمیم خودکار خاموش شد — هیچ سندی بی‌صدا بزرگ نمی‌شود (همین نوع «ترمیم» با داده‌ای که از دو گوشی رسیده بود می‌توانست بدهی را دو برابر کند).
   اختلاف خرید و واریزی را کارت depGap (و فهرست dupL) نشان می‌دهد و با تأیید کاربر اصلاح می‌شود */
function depDocHeal(e){return 0}
function depDocHeal0(e){try{if(!e||!e.wd||e.splitOf!=null)return 0;const D=depDoc(e);if(!D||D.t.auto!=='dep'||String(D.t.entId)!==String(e.id))return 0;
    const rm=entries.filter(z=>!z.del&&z.rem&&z.splitOf===e.id).reduce((a,z)=>a+(+z.amount||0),0);if(!(rm>0)||Math.round(+e.wd.amt||0)!==Math.round(+e.amount||0))return 0;
    depDocFix(e,rm);return rm}catch(_){return 0}}
/* سند «دریافت» پرداخت‌کننده: ردیف حواله به فروشنده همین واریزی → تسویه byInv روی واریزی (ckDepApply در svCommit) */
function payDocMake(e,c,a,o){o=o||{};const p={m:'dep',amount:Math.round(a),entId:e.id,entName:fullName(e),...(o.st==='ok'?{okAt:ns(),okBy:who()}:{})};if(o.tn)p.tn=o.tn;if(o.imgs&&o.imgs.length){p.imgs=o.imgs.slice();p.img=o.imgs[0]}
  /* v106.2 (صاحب اپ: «سند تسویه در همان سند بخورد، نه یک سند دریافت جدا»): اگر پرداخت‌کننده فاکتور بازی دارد که هنوز به ما بدهکار است، این دریافت ردیف همان فاکتور می‌شود */
  const T=payDocTarget(c,a,e);if(T){try{const old=new Set((T.pays||[]).filter(q=>q.m==='dep').map(q=>String(q.stlId)));
      const R=docMake(c,s=>{Object.assign(s,invSv(c,T));s.edit={tx:T.id,no:T.no};s.pays=(s.pays||[]).concat([p])});const t=R.t,np=(t.pays||[]).find(q=>q.m==='dep'&&String(q.entId)===String(e.id)&&!old.has(String(q.stlId)));
      const z=np&&(e.settles||[]).find(s=>s.id===np.stlId);if(z){z.note=o.note||'';if(o.st==='ok'){z.st='ok';z.okAt=ns();z.okBy=who()}stlSync(e)}saveCu();saveE();return {c,t,z,into:1}}catch(err){console.warn('payDocTarget',err)}}
  const R=docMake(c,s=>{s.dk='in';s.date=todayISO();s.pays=[p]});const t=R.t;t.auto='stl';t.entId=e.id;
  const z=(e.settles||[]).find(s=>s.id===(t.pays[0]||{}).stlId);if(z){z.inv='';z.note=o.note||'';if(o.st==='ok'){z.st='ok';z.okAt=ns();z.okBy=who()}stlSync(e)}saveCu();saveE();return {c,t,z}}
/* v106.2: فاکتور باز پرداخت‌کننده که این دریافت مال آن است — سندی که مشتری هنوز در آن به ما بدهکار است (cuOpenMap)؛ اول همان مبلغ، بعد قدیمی‌ترین که جا دارد، بعد بزرگ‌ترین مانده باز */
function payDocTarget(c,a,e){try{if(!c||c.sys||c.grp==='بانک'||!(a>0))return null;const M=cuOpenMap(c),L=[];
    for(const t of c.txs||[]){if(!t||t.del||t.type!=='inv'||t.auto||t.lk||t.bd||t.pd||t.bl||t.dep||t.fix||t.posm)continue;if(e&&String(t.entId)===String(e.id))continue;const o=M.get(String(t.id)),r=o&&o.r;if(r&&r.v<0&&r.rem>0)L.push({t,rem:r.rem,k:String(t.date||'')+'|'+String(t.at0||t.at||'')})}
    if(!L.length)return null;const ex=L.filter(o=>Math.abs(o.rem-a)<1).sort((x,y)=>x.k<y.k?1:-1)[0];if(ex)return ex.t;
    const fit=L.filter(o=>o.rem>=a).sort((x,y)=>x.k<y.k?-1:1)[0];if(fit)return fit.t;return L.sort((x,y)=>y.rem-x.rem)[0].t}catch(_){return null}}
/* واریزی تازه → حساب + سند؛ تسویه‌های همراهش → سند دریافت هر پرداخت‌کننده */
function depLink(e,o){o=o||{};try{const S=(o.settles||[]).filter(s=>+s.amount>0);
    // v98.6: «مشتری هم‌نام دیگر» در خرید دستی = حساب تازه، حتی اگر حسابی با همین نام هست
    // v138.3 خواسته صاحب اپ، تلفن اشخاص دیگر در ساخت سند اولویت ندارد.
    const choice=e.kind==='buy'?buyOwner({...e,cuId:o.cuId??e.cuId},o.nwCu):
      {customer:o.nwCu?null:cuFindBy({cuId:o.cuId,name:e.name,phone:e.phone,nid:e.nid})};
    if(choice.error)return buyOwnerNotice(choice.error);
    const c=choice.customer||cuMakeBy({cuId:o.cuId,name:e.name,title:e.title,phone:e.phone,nid:e.nid,iban:e.iban,card:e.card,holder:e.holder},'از واریزی');if(!c)return null;depDocMake(e,c);
    for(const s of S){const pc=pyOf({cuId:s.cuId,name:s.name,phone:s.phone});payDocMake(e,pc,+s.amount,{tn:s.tn||'',note:s.note||'',imgs:stImgs(s),st:s.st||'wait'})}
    return c}catch(err){toast('واریزی ثبت شد، اما سند حساب مشتری ساخته نشد',true);return null}}
/* حذف تسویه از سمت واریزی: سند خودکارش حذف، در سند دستی فقط همان ردیف */
function stlDocOff(z){if(!z||!z.byInv)return;const c=custs.find(q=>String(q.id)===String(z.byInv.cu)),t=c&&(c.txs||[]).find(q=>String(q.id)===String(z.byInv.tx)&&!q.del);if(!t)return;const now=ns();
  if(t.auto==='stl'){t.del=true;t.delAt=now;t.delBy=who()}else t.pays=(t.pays||[]).filter(p=>!(p.m==='dep'&&p.stlId===z.id));c.lastAt=now;saveCu()}
/* حذف واریزی (سطل) → سندهای خودکارش هم حذف؛ بازگردانی → برمی‌گردند */
function depDocTrash(L){const S=new Set(L.map(e=>String(e.id))),now=ns();let n=0;for(const c of custs)for(const t of c.txs||[])if(!t.del&&t.auto&&S.has(String(t.entId))){t.del=true;t.delAt=now;t.delBy=who();t.delEnt=t.entId;c.lastAt=now;n++}if(n)saveCu()}
function depDocBack(L){const S=new Set(L.map(e=>String(e.id))),now=ns();let n=0;for(const c of custs)for(const t of c.txs||[])if(t.del&&t.delEnt!=null&&S.has(String(t.delEnt))){t.del=false;delete t.delAt;delete t.delBy;delete t.delEnt;c.lastAt=now;n++}if(n)saveCu()}

/* ---------- جزئیات واریزی: پیوند به سند مشتری ---------- */
function entDocLink(x){const e=entries.find(z=>z.id===famRoot(x))||x,D=depDoc(e);
  if(D)return `<button class="py7doc" data-act="depDocGo" data-id="${e.id}"><span class="py7di">${ic('inv')}</span><span class="tx"><b>${esc(invTitle(D.t))}</b><small>در حساب «${esc(cuName(D.c)||('حساب شماره '+toFa(D.c.cno||'')))}» · ${(b=>b.R?balLab(b.R)+' '+fmt(Math.abs(b.R))+' تومان':'حساب تسویه است')(cuBal(D.c))}</small></span>${ic('back').replace('class="i"','class="i flip"')}</button>`+depGapHTML(e)+(typeof dupEntHTML==='function'?dupEntHTML(e):'');
  return can('edit')&&!x.splitOf?`<button class="py7doc nw" data-act="depDocNew" data-id="${e.id}"><span class="py7di">${ic('plus')}</span><span class="tx"><small>این واریزی هنوز سند ندارد</small><b>ساخت حساب و سند در حساب مشتری</b></span></button>`:''}
ACT.depDocGo=d=>{const e=entries.find(z=>String(z.id)===String(d.id)),D=depDoc(e);if(D)invOpen(D.c.id,D.t.id)};
ACT.depDocNew=d=>{const e=entries.find(z=>String(z.id)===String(d.id));if(!e||depDoc(e))return;
  // v138.3 خواسته صاحب اپ، در ساخت مجدد سند خرید دستی هم همان مشتری بازبینی شود.
  const owner=()=>e.kind==='buy'?buyOwner(e):{customer:cuFindBy({name:e.name,phone:e.phone})};
  const match=owner();if(match.error)return buyOwnerNotice(match.error);
  const c=match.customer;askConfirm((c?'سند خرید در حساب «'+cuName(c)+'» ثبت شود؟':'حساب «'+clean(e.name)+'» باز و سند خرید در آن ثبت شود؟')+' مبلغ '+fmt(+e.amount||0)+' تومان.','ثبت سند',()=>{
    if(!entries.includes(e)||e.del||depDoc(e)||owner().customer!==c)return toast('اطلاعات واریزی تغییر کرد. دوباره بررسی کنید',true);
    const cc=c||cuMakeBy({name:e.name,title:e.title,phone:e.phone,nid:e.nid,iban:e.iban,card:e.card,holder:e.holder},'از واریزی');if(!cc)return;const R=depDocMake(e,cc);wdSync();
    logA('edit','ساخت سند برای واریزی',fullName(e)+' | '+invTitle(R.t));pyRe();toast(invTitle(R.t)+' در حساب «'+cuName(cc)+'» ثبت شد','','دیدن سند',()=>invOpen(cc.id,R.t.id))})};

/* ---------- بخش یکپارچه «پرداخت این واریزی» ---------- */
/* v87.1 (خواسته صاحب اپ: «از بانک مهر واریز و تخصیص شده ولی «مشتری» آورده»): تسویه‌ای که پرداخت‌کننده‌اش حساب نوع بانک است
   (سند همان حساب بانک) پرداخت بانکی است، نه مشتری به مشتری: برچسب «بانک»، لوگوی بانک، در جمع «از بانک» و در لیست واریز گروه جدا */
const stlBkC=z=>{if(!z)return null;const id=z.byInv&&z.byInv.cu!=null?z.byInv.cu:z.cuId;if(id==null||id==='')return null;const c=custs.find(q=>String(q.id)===String(id));return c&&c.grp==='بانک'&&!c.del?c:null};
let pyFlash=null;
/* «افزودن پرداخت» (تسویه از مشتری) برای این واریزی باز است؟ — همان شرط دکمه؛ پنجره یکپارچه هم زبانه «حساب مشتری» را با همین نشان می‌دهد */
/* v103.8 (خواسته صاحب اپ، ویدیو «پرداخت از کجا؟»: «در این قسمت حساب مشتری نداریم که بخواهیم بزنیم»): وقتی بخش اصلی واریزی ارسال/تأیید شده
   ولی بخشی از آن هنوز آزاد است (مانده یا بخش بدون ارسال)، پرداخت از حساب مشتری هم ممکن است — فقط به اندازه همان بخش‌های آزاد.
   pyLockR = بخش اصلی دیگر جای تسویه ندارد؛ pyPcFree = بخش‌های ارسال‌نشده غیر از اصلی که مشتری می‌تواند بپردازد */
function pyLockR(x){const rootId=famRoot(x),xr=validated().find(z=>z.id===rootId)||x;return !!((xr.sentBid&&stOf(xr.id)==='ok')||(xr.sentBid&&(q0=>!q0||ssLock(q0.it)||q0.b.closed)(entBI(xr))))}
const pyPcFree=x=>{const rid=famRoot(x);return famOf(x).filter(r=>r.id!==rid&&!r.sentBid&&r.amount>0)};
function pyAddOk(x){if(!x||!can('edit'))return false;const rootId=famRoot(x);if(x.id!==rootId||x.full)return false;
  if(!(x.amount>0)||pyLockR(x))return can('split')&&pyPcFree(x).length>0;return true}
// v131.8 خواسته صاحب اپ، ماندهٔ همان سند کنار رسید مشتری. مبلغ حواله از قبل در txD حساب شده است.
// عکس‌ها فقط مدرک پرداخت‌اند؛ مبلغ را از تعداد عکس یا از ماندهٔ بانکی واریزی حدس نمی‌زنیم.
function pyInvoice(z){
  const ref=z.byInv;
  if(!ref)return null;
  const c=custs.find(q=>String(q.id)===String(ref.cu));
  return c&&!c.del&&cuSeen(c)?(c.txs||[]).find(t=>String(t.id)===String(ref.tx)&&!t.del&&!t.draft):null
}
// v132.7 خواسته صاحب اپ، سقف متعلق به یک تخصیص است. فقط سندهای دریافتِ وصل به همان ردیف آن را مصرف می‌کنند.
const pySameRef=(p,e,sid)=>p?.allocFrom&&String(p.allocFrom.e)===String(e)&&String(p.allocFrom.sid)===String(sid);
function pyChildren(c,e,sid){
  const list=[];
  for(const t of c?.txs||[]){
    if(t.del||t.draft||t.lk||t.type!=='inv')continue;
    for(const p of t.pays||[])if(pySameRef(p,e,sid)&&pAmt(p)>0)list.push({t,p})
  }
  return list
}
const pyUsed=list=>list.reduce((v,o)=>v+pAmt(o.p),0);
const pySource=(t,e,sid)=>t?.pays?.find(p=>p.m==='dep'&&String(p.entId)===String(e)&&String(p.stlId)===String(sid));
function pyEditLink(e,z){
  const t=pyInvoice(z),p=pySource(t,e.id,z.id);
  if(!p||pAmt(p)!==+z.amount)return null;
  const c=custs.find(o=>String(o.id)===String(z.byInv.cu));
  if(p.allocFrom){
    const {e:id,sid}=p.allocFrom;
    const origin=c.txs.find(v=>!v.del&&pySource(v,id,sid));
    const first=pySource(origin,id,sid);
    const max=first?.allocBase?first.allocBase-pAmt(first)-pyUsed(pyChildren(c,id,sid))+pAmt(p):pAmt(p);
    return {c,t,p,max}
  }
  const base=+(p.allocBase??z.allocBase??z.amount),used=pyUsed(pyChildren(c,e.id,z.id));
  return {c,t,p,base,used,max:used?base-used:Infinity}
}
const pyEditMax=(e,z,link)=>Math.min(+z.amount+stlRoom(e),link?.max??Infinity);
// ویرایش سند مبدأ یا سند دریافت جداگانه نباید همان مانده را دوبار مصرف کند.
function pyAllocationError(c,pays,edit){
  const limit='جمع واریزها بیشتر از مبلغ تخصیص است. سندهای مرتبط را بررسی کنید';
  for(const p of pays){
    if(p.allocFrom){
      const {e,sid}=p.allocFrom;
      const origin=c?.txs?.find(t=>!t.del&&pySource(t,e,sid));
      const first=pySource(origin,e,sid);
      if(!first?.allocBase||!['dep','cust','hav'].includes(p.m)||pAmt(p)<=0||
          p.m==='dep'&&String(p.entId)===String(e))return 'مبدأ یا مقصد این تخصیص معتبر نیست';
      const other=pyChildren(c,e,sid).filter(x=>String(x.t.id)!==String(edit));
      const sum=pays.reduce((n,q)=>n+(pySameRef(q,e,sid)?pAmt(q):0),0);
      if(sum+pyUsed(other)+pAmt(first)>first.allocBase)return limit
    }else if(p.m==='dep'&&p.stlId!=null){
      const old=c?.txs?.find(t=>!t.del&&String(t.id)===String(edit));
      const base=pySource(old,p.entId,p.stlId)?.allocBase;
      if(!base)continue;
      const used=pyUsed(pyChildren(c,p.entId,p.stlId));
      if(used&&used+pAmt(p)>base)return limit
    }
  }
  return ''
}
function pyAllocation(e,z,t){
  if(!z?.edAt||!t||t.type!=='inv'||t.auto&&t.auto!=='stl'||stlBkC(z)||!can('debt')||z.del||z.id==null||!(z.amount>0))return null;
  const row=pySource(t,e.id,z.id),c=custs.find(o=>String(o.id)===String(z.byInv?.cu));
  if(!row||row.allocFrom||pAmt(row)!==+z.amount||!c||c.del||!cuSeen(c))return null;
  const base=+(row.allocBase??z.allocBase);
  // رکورد قدیمی بدون مبلغ اولیه، مبنای قابل اتکا برای حوالهٔ تازه ندارد.
  if(!Number.isSafeInteger(base)||base<=0||z.allocBase!=null&&base!==+z.allocBase)return null;
  const list=pyChildren(c,e.id,z.id),amount=Math.max(0,base-pAmt(row)-pyUsed(list));
  return {c,list,amount}
}
function pyReceipts(c,list){
  if(!list.length)return '';
  return '<div class="pyFollow">'+list.map(({t,p})=>{
    const name=p.m==='dep'?p.entName:p.cuName;
    return `<button type="button" data-act="cuInv" data-cu="${esc(c.id)}" data-tx="${esc(t.id)}"><i>${ic(p.bk?'bank':'swap')}</i><span><b>${esc(name||'حواله')}</b><small>سند دریافت ${toFa(t.no)}</small></span><strong>${fmt(pAmt(p))} <small>تومان</small></strong>${ic('chev')}</button>`
  }).join('')+'</div>'
}
// v132.8 خواسته صاحب اپ، سند هر مقصد یک ردیف مستقل در فهرست پرداخت است.
// ردیف‌های مقصد فقط نمایش سندند و دوباره وارد جمع تسویه‌های واریزی مبدأ نمی‌شوند.
function pyDestSettlement(c,t,p){
  if(p.m!=='dep'||p.stlId==null)return null;
  const e=entries.find(x=>!x.del&&String(x.id)===String(p.entId));
  return e?.settles?.find(z=>!z.del&&String(z.id)===String(p.stlId)&&String(z.byInv?.cu)===String(c.id)&&String(z.byInv?.tx)===String(t.id))
}
function pyDestRows({c,list}){
  return list.map(({t,p})=>{
    const z=pyDestSettlement(c,t,p),bank=!!p.bk||p.m==='hav';
    const name=esc((p.m==='dep'?p.entName:p.cuName)||(bank?'بانک':'حساب مشتری'));
    const wait=z?z.st==='wait':p.m==='dep'?!p.okAt:!!p.wt;
    const state=wait?'در انتظار تأیید':z||p.okAt?'تأیید شد':'ثبت شد';
    const n=z?stImgs(z).length:pyPhs(p).length;
    const attrs=`data-cu="${esc(c.id)}" data-tx="${esc(t.id)}"`;
    const gallery=n||(z?can('edit'):p.m!=='dep'&&can('docEd'))?
      `<button class="py7c${n?' on':''}" data-act="pyDestGal" ${attrs} data-i="${t.pays.indexOf(p)}" aria-label="${n?'رسیدهای':'ثبت رسید'} ${name}">${ic(n?'cam':'plus')}${n>1?`<em>${toFa(n)}</em>`:''}</button>`:'';
    return `<div class="py7r pyDest ${wait?'w':'k'}">
      <button class="py7b" data-act="cuInv" ${attrs}>
        <span class="py7a${bank?' bk':''}">${bank?ic('bank'):esc(userInit(p.entName||p.cuName||'م'))}</span>
        <span class="tx"><b>${name}</b><small>سند دریافت ${esc(toFa(t.no))}</small></span>
        <span class="py7v"><em class="py9t ${bank?'b':'c'}">${bank?'بانک':'مشتری'}</em><b>${fmt(pAmt(p))}<i>تومان</i></b><small>${state}</small></span>
      </button>${gallery}</div>`
  }).join('')
}
function pyDestPayment(d){
  const c=custs.find(x=>!x.del&&String(x.id)===String(d.cu));
  if(!c||!cuSeen(c)||!can('debt'))return null;
  const t=c.txs?.find(x=>!x.del&&!x.draft&&!x.lk&&String(x.id)===String(d.tx)),p=t?.pays?.[+d.i];
  if(!p?.allocFrom||String(p.allocFrom.e)!==String(entId))return null;
  return {c,t,p}
}
ACT.pyDestGal=d=>{
  const x=pyDestPayment(d);
  if(!x)return toast('سند دریافت در دسترس نیست',true);
  const {c,t,p}=x;
  if(p.m==='dep'){
    if(pyDestSettlement(c,t,p))return openGal({k:'st',eid:p.entId,sid:p.stlId});
    return openGal({k:'view',keys:pyPhs(p),name:p.entName})
  }
  openGal({k:'dest',cu:c.id,tx:t.id,i:d.i})
};
function pyDestGalCtx(){
  const x=pyDestPayment(GAL);if(!x)return null;
  const {c,t,p}=x;
  return {keys:pyPhs(p),ed:can('docEd'),pre:'xr',
    set:K=>{if(!can('docEd')||t.del)return;
      p.imgs=K.slice();p.img=K[0]||'';t.updatedAt=c.lastAt=new Date().toISOString();saveCu()},
    meta:{name:p.cuName,holder:p.cuName,amount:pAmt(p),tn:p.tn||'',src:'',date:t.date,kind:'rc'}}
}
// v133.3 خواسته صاحب اپ، مانده فقط در جزئیات رسید می‌ماند. ردیف پرداخت با ویرایش مبلغ تغییر شکل نمی‌دهد.
function pyInvoiceRest(e,z){
  const t=pyInvoice(z),part=pyAllocation(e,z,t);
  if(!part)return '';
  const label=`<span>${ic('inv')}مانده تخصیص · سند ${esc(toFa(t.no||''))}</span>`;
  return `<span class="pyRest${part.amount?' due':''}">${label}<b>${fmt(part.amount)} <small>تومان</small></b></span>`
}
const pyCanNext=t=>can('doc')&&can('debt')&&!t.legacy&&!t.lk&&!t.bd&&!t.bl&&!t.pd;
function pyNextGet(d){
  const e=entries.find(x=>!x.del&&String(x.id)===String(d.e));
  const z=e?.settles?.find(x=>String(x.id)===String(d.sid)),t=z&&pyInvoice(z);
  if(!t||!pyCanNext(t)||String(t.id)!==String(d.tx))return null;
  const part=pyAllocation(e,z,t);
  return part?.amount>0&&part.amount===+d.amount?{e,z,t,...part}:null
}
ACT.pyNext=d=>{
  const x=pyNextGet(d);
  if(!x)return toast('مانده یا دسترسی تغییر کرده است. واریزی را دوباره باز کنید.',true);
  const {e,z,t,amount}=x;
  const attrs=` data-e="${esc(e.id)}" data-sid="${esc(z.id)}" data-tx="${esc(t.id)}" data-amount="${amount}"`;
  sheet(`<div class="sh-h"><div><b>مقصد مانده تخصیص · سند ${toFa(t.no)}</b><small class="shsub">${esc(z.name||'')}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
    <div class="pyNextSum"><span>${ic('inv')} مانده قابل حواله</span><strong>${fmt(amount)} تومان</strong></div>
    <div class="pyNextOpts">${EQG([EQT('pyNextGo','users','حساب مشتری','b',attrs+' data-m="dep"'),EQT('pyNextGo','bank','بانک مغازه','v',attrs+' data-m="hav"')])}</div>
    <div class="pyNextNote">${ic('info')} برای این مقصد سند دریافت جداگانه ثبت می‌شود. مبلغ و رسیدهای قبلی محفوظ می‌مانند.</div>`)
};
ACT.pyNextGo=d=>{
  const x=pyNextGet(d);
  if(!x||!['dep','hav'].includes(d.m))return toast('مانده یا دسترسی تغییر کرده است',true);
  const {c,z,t,amount}=x;
  const current=sv||draftLS.get('m_svd',null),parked=svtL(),same=o=>o?.edit&&String(o.edit.tx)===String(t.id);
  if(same(current)||parked.some(same))return toast('این سند پیش‌نویس باز دارد. از سندهای باز ادامه دهید.',true);
  if(current&&(current.cuId||svtRows(current))){
    if(parked.length>=SVT_MAX-1)return toast('ابتدا یکی از سندهای باز را ببندید',true);
    if(sv)svtPark();else svtKeepOld(current)
  }
  // v132.7 برای هر مقصد یک سند تازه از مسیر معمول دریافت و سند طرف مقابل
  ACT.svNew({cu:c.id,fresh:1});
  if(cur!=='sell'||sv?.edit||String(sv?.cuId)!==String(c.id))return;
  PARENT.sell='ent';sv.dk='in';ckOpen('d');
  ACT.ckM({m:d.m,next:{e:x.e.id,sid:z.id,tx:t.id,amount}})
};
// از مسیر «حساب دیگر» فقط مقصدهای قابل پرداخت، با کنترل دوباره در زمان افزودن
function pyNextOther(x,src){
  return String(x.id)!==String(src.id)&&!(src.iban&&x.iban&&ibD(x.iban)===ibD(src.iban))&&!(src.card&&x.card&&x.card===src.card)
}
function pyNextCheck(a){
  const x=pyNextGet(CK.next);
  if(!x||!sv||sv.edit||String(sv.cuId)!==String(x.c.id)||svtRows(sv)||!['hav','dep'].includes(CK.m))return 'مانده تخصیص تغییر کرده است. واریزی را دوباره باز کنید.';
  if(!Number.isSafeInteger(a)||a<=0||a>x.amount)return 'مبلغ را در محدودهٔ مانده تخصیص وارد کنید';
  if(CK.m==='hav')return CK.pk&&!CK.pb&&ckBkL().some(c=>String(c.id)===String(CK.srcId))?'':'حساب بانک مغازه را انتخاب کنید';
  const s=CK.sel;
  if(!s)return 'حساب دیگری را انتخاب کنید';
  const L=oweAccts('');
  if(s.k==='cu'&&L.some(o=>String(o.c.id)===String(s.id)&&o.f>=a))return '';
  if(s.k==='dep'&&[...oweDeps(''),...L.flatMap(o=>o.D)].some(([r,v])=>String(r.id)===String(s.id)&&pyNextOther(r,x.e)&&a<=v))return '';
  return 'مقصد دیگر در دسترس نیست یا مبلغ از ظرفیت آن بیشتر است'
}
// v132.7 تنها ردیف انتخابی با مبلغ واقعی به سند دریافت تازه منتقل می‌شود.
function pyNextSave(){
  const {e,sid}=CK.next;
  if(sv.pays.length!==1){sv.pays=[];return toast('یک مقصد برای این سند انتخاب کنید',true)}
  sv.pays[0].allocFrom={e,sid};
  const err=svErr();
  if(err){sv.pays=[];return toast(err,true)}
  if(!svAuto('leave')){sv.pays=[];svKeep();return}
  CK=null;CKMSG=null;ckFin=0;closeSheet();entId=e;alloc=null;memoClear();
  go('ent');
  requestAnimationFrame(()=>{if(cur==='ent')$('py7')?.scrollIntoView({block:'center'})})
}
// v140.2 خواسته صاحب اپ، «کل خرید» و جمع پایین واریزی از یک محاسبه و با احتساب پرداخت‌های سند.
function depPaySummary(x){const F=famOf(x),e=entries.find(z=>z.id===x.id)||x,tot=(wdCoverageOf(e)?.left??(+e.amount||0))+(x.id===famRoot(x)?F.filter(r=>r.id!==e.id).reduce((a,r)=>a+(+r.amount||0),0):0);
  // v138.4 خواسته صاحب اپ، نمودار فقط سهم‌های واقعی همین واریزی را می‌شمارد.
  const doc=depDocPay(x),DP=depPayoutRows(doc),T2=tot+(DP?.paid||0);
  return {F,e,tot,doc,DP,T2}
}
function entPay(x,summary=depPaySummary(x)){
  const {F,e,tot,doc,DP,T2}=summary,S=e.settles||[],ed=can('edit'),A=allocMap(),sent=F.some(r=>r.sentBid);
  const open=!x.full&&x.amount>0&&!(x.sentBid&&stOf(x.id)==='ok'),canAdd=ed&&open;if(!S.length&&!tot&&!x.manualOnly)return '';
  const SC=S.filter(z=>!stlBkC(z)),cOk=SC.filter(z=>z.st!=='wait').reduce((a,z)=>a+(+z.amount||0),0),cW=SC.filter(z=>z.st==='wait').reduce((a,z)=>a+(+z.amount||0),0);
  const bk=F.length>1?F.map(r=>({r,s:famSrc(r,A)})):[{r:x,s:famSrc(x,A)}],bOk=bk.filter(o=>o.s&&o.s.sent&&o.s.st==='ok').reduce((a,o)=>a+(+o.r.amount||0),0),bAll=Math.max(0,tot-cOk-cW);/* bAll شامل تسویه‌های بانکی هم هست (SC فقط مشتری) */
  // نمایش سهم پرداخت‌کنندهٔ قبلی بدون تغییر مبلغ واریزی یا افزودن پرداخت
  const prior=DP?DP.L.filter(({p,v})=>p.m==='wd'&&p.nm&&v<0):[];
  const posted=prior.reduce((a,{v})=>a-v,0),queued=prior.reduce((a,{v,p})=>p.w?a-v:a,0);
  // v137.9 خواسته صاحب اپ، سهم منتظر تأیید در نمودار یک بار رزرو می‌شود.
  const waiting=(DP?.L||[]).reduce((sum,{p,v})=>trManual(p)&&v<0&&!trApproved(p)?sum-v:sum,0);
  const dp=(DP?DP.paid:0)-posted-waiting,shownConfirmed=cOk+posted-queued,shownWait=cW+queued+waiting;
  const rv=wdReviewOf(x);
  if(rv?.missing)return '<div class="esec py7" id="py7">'+wdReviewCard(rv)+'</div>';
  if(rv){
    const src=doc?DP:depPayoutRows({c:rv.c,t:rv.t,L:rv.t.pays.filter(p=>p.m!=='wd').map(p=>({p,v:pAmt(p)}))});
    return `<div class="esec py7" id="py7"><b class="py7t">پرداخت‌های سند</b>
      <small class="py7sb">${rv.gross>0?'خرید سند '+fmt(rv.gross)+' تومان · ':''}سند ${toFa(rv.t.no)}</small>
      <div class="py7l">${src?depDocPayRows(src):''}</div>${wdReviewCard(rv)}
      <button class="rvLink" data-act="depDocGo" data-id="${rv.root.id}">${ic('inv')} بررسی اصل سند ${toFa(rv.t.no)}</button></div>`
  }
  const pc=v=>T2?Math.max(0,Math.min(100,v/T2*100)).toFixed(2)+'%':'0%';
  // v133.3 خواسته صاحب اپ، همان ردیف اولیه با شماره سند، مبلغ واقعی و رسید. مقصدهای قبلی ردیف جدا دارند.
  const cuRow=(z,i)=>{
    const w=z.st==='wait',n=stImgs(z).length,t=pyInvoice(z),part=pyAllocation(e,z,t);
    const sub=[t?invTitle(t):z.cuId?'حساب مشتری':'بدون حساب',z.tn?'پیگیری '+esc(toFa(z.tn)):''].filter(Boolean).join(' · ');
    const receipt=n||can('track'),bc=stlBkC(z);
    const avatar=bc?`<span class="py7a bk">${bkAvH(bc)||ic('bank')}</span>`:`<span class="py7a">${esc(userInit(z.name||'؟'))}</span>`;
    const tag=z.manual?'<em class="py9t d">دستی</em>':bc?'<em class="py9t b">بانک</em>':'<em class="py9t c">مشتری</em>';
    const amount=`<b>${fmt(z.amount)}<i>تومان</i></b>`;
    const state=`<small>${bc?(w?'در انتظار تأیید':'تأیید شد'):trReceiptBadge(w,z.okBy)}</small>`;
    const customer=`${avatar}<span class="tx"><b>${esc(z.name||'—')}</b><small>${sub}</small></span><span class="py7v">${tag}${amount}${state}</span>`;
    // v137.2 خواسته صاحب اپ، اگر عکس فقط در سند پرداخت‌کننده مانده، همان رسید را به‌جای دکمه خالی نشان بده.
    const linked=!n?depInvoiceKeys(e,z,t):[];
    const attr=trLink(e,z);
    const count=n||linked.length;
    const gallery=ed&&z.id!=null?`<button type="button" class="py7c${count?' on':''}" data-act="galSt" data-i="${i}"${attr} aria-label="${count?fmt(count)+' رسید تسویه':'ثبت رسید تسویه'}">${ic(count?'cam':'plus')}${count>1?`<em>${toFa(count)}</em>`:''}</button>`:linked.length?`<button type="button" class="py7c on" data-act="rowPhS" data-ks="${esc(linked.join(','))}" data-n="${esc(z.name||'رسید')}" aria-label="دیدن رسید سند">${ic('cam')}${linked.length>1?`<em>${toFa(linked.length)}</em>`:''}</button>`:receipt?`<button class="py7c${n?' on':''}" data-act="galSt" data-i="${i}" aria-label="${n?fmt(n)+' رسید تسویه':'ثبت رسید تسویه'}">${ic(n?'cam':'plus')}${n>1?`<em>${toFa(n)}</em>`:''}</button>`:'';
    // «حساب دیگر» با کشیدن به چپ و فقط برای ماندهٔ واقعی همین تخصیص در دسترس است.
    const next=part?.amount>0&&pyCanNext(t),data={i,k:'c',e:x.id};
    const r=ed?[w?['stlOk','تأیید','check','#178049']:['stlUnok','لغو تأیید','undo','#6b7385']]:[];
    r.push(['pyCp','کپی','copy','#b8862b']);
    if(next){
      Object.assign(data,{sid:z.id,tx:t.id,amount:part.amount});
      r.push(['pyNext','حساب دیگر','swap','color-mix(in srgb,var(--vio) 62%,var(--navy))'])
    }
    const l=ed?[...(w?[['stlAmtEd','ویرایش مبلغ','edit','#3b6fd6']]:[]),['stlDelI',w?'رد':'حذف',w?'undo':'trash','#d23c48']]:[];
    // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، تأیید از همان منوی کشیدن در دسترس است.
    const check=w&&!(ed&&can('edit'))&&z.id!=null&&!bc?trOkButton(attr,true):'';
    return swW(`<div class="py7r${part?.list.length?' pyOrigin':''} ${w?'w':'k'}${pyFlash!=null&&String(pyFlash)===String(z.id)?' nw':''}"><button class="py7b" data-act="pyOpen" data-i="${i}" aria-label="${z.byInv?'دیدن سند ':''}${esc(z.name||'')}">${customer}</button>${gallery}${check}</div>`,
      {r,l,data})+(part?.list.length?pyDestRows(part):'')
  };
  /* v69.6 (خواسته صاحب اپ: «همه نحوه تسویه‌ها در یک لیست، ولی نوعشان جدا؛ واریزی دو بار نخورد»):
     یک فهرست برای همه: تسویه از مشتری، هر بخش واریز بانکی (ارسال‌شده یا نه) و مانده. کارت جدای «واریز بانکی» دیگر نیست.
     هر ردیف برچسب نوع دارد (مشتری / بانک / مانده). کارها با کشیدن:
       بانک ارسال‌نشده: به چپ = ثبت واریز (ارسال همین یکی)، به راست = تغییر بانک یا ویرایش/برداشتن بخش؛ زدن = انتخاب یا تغییر بانک (همه یا بخشی از مبلغ)
       بانک ارسال‌شده: به چپ = تأیید / لغو تأیید، به راست = ویرایش بانک و مبلغ، ناموفق، برگرداندن به تخصیص؛ زدن = رسید و شماره پیگیری
       مشتری: به چپ = تأیید، به راست = رد/حذف؛ زدن = سند یا ویرایش */
  const rootId=famRoot(x),edB=can('split')&&!x.full,tk=can('track');
  const bkSt=(s,q)=>q?(q.it.st==='ok'?['k','واریز شد']:q.it.st==='fail'?['f','ناموفق']:['w','در انتظار تأیید']):s?['d','آماده ارسال']:['n','بانک انتخاب نشده'];
  const bkAv=s=>(so=>so&&acBank(so)?bankBadge(acBank(so)):ic('bank'))(s&&sources.find(z=>z.name===s.name));
  const multi=bk.length>1,hasCu=S.length>0;
  // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ. برچسب سند لیست و باز کردن همان سند با کشیدن ردیف.
  const bankProof=bk.some(o=>o.r.sentBid)?bkListProof():null;
  const bkRow=({r,s},k)=>{const root=r.id===rootId,q=r.sentBid?entBI(r):null,st=bkSt(s,q),lk=q&&ssLock(q.it),cl=q&&q.b.closed,n=q?itImgs(q.b,q.it).length:0;
    /* v90.9: «مانده» = بخش بدون بانک، وقتی بخش دیگری بانک دارد (مثلاً بعد از کم شدن تسویه مشتری) — جدا و قرمز دیده می‌شود */
    const proof=q&&bankProof&&bankProof(q.b,q.it);
    const remP=!q&&!s&&bk.some(o=>o.r.sentBid||o.s);
    const tag=proof?.t?'سند '+esc(toFa(proof.t.no))+(proof.t.date?' · '+esc(bkListDate(proof.t)):''):remP?'مانده':root&&hasCu&&!multi?'مانده · بانک':'بانک',ttl=remP?'مانده پرداخت‌نشده':s?esc(s.name):'انتخاب بانک',
      sub=[remP?(edB?'بزنید و بانک را انتخاب کنید':'بانک انتخاب نشده'):st[1],PD(r)!==PD(x)?'واریز '+esc(payLab(PD(r))):'',q&&q.it.tn?'پیگیری '+esc(toFa(q.it.tn)):''].filter(Boolean).join(' · ');
    /* v77.3 (باگ گزارش‌شده): بخشی از واریزی به بانک‌ها رفته (ارسال‌شده) و مانده اصلی هنوز بانک ندارد — ردیف مانده قابل زدن نبود و
       «افزودن پرداخت › بانک» هم بسته بود. حالا مانده اصلی ارسال‌نشده همیشه بانک می‌گیرد (زدن = انتخاب/تغییر بانک؛ با بانک = ثبت واریز) */
    const rootFree=edB&&!r.sentBid&&F.some(z=>z.sentBid);/* v90.9: هر بخش ارسال‌نشده (نه فقط اصلی) — مانده هم بانک می‌گیرد */
    const act=q?`data-act="itOpen" data-b="${q.b.id}" data-i="${q.i}"`:rootFree?(s&&tk?`data-act="bkGo" data-id="${r.id}"`:`data-act="entMove" data-id="${r.id}"`):!edB||F.some(z=>z.sentBid)?(s&&tk?`data-act="bkGo" data-id="${r.id}"`:''):root||!s?`data-act="entMove" data-id="${r.id}"`:`data-act="pkEdit" data-id="${r.id}"`;
    const cam=q?(n||tk?`<button class="py7c${n?' on':''}" data-act="galIt" data-id="${r.id}" aria-label="رسیدهای واریز">${ic(n?'cam':'plus')}${n>1?`<em>${toFa(n)}</em>`:''}</button>`:''):s&&tk?`<button class="py7c" data-act="bkGo" data-id="${r.id}" aria-label="ثبت واریز و رسید">${ic('plus')}</button>`:'';
    const row=`<div class="py7r b py9 ${st[0]}${remP?' rm':''}${pyFlash!=null&&String(pyFlash)===String(r.id)?' nw':''}"><${act?'button':'div'} class="py7b" ${act}><span class="py7a bk">${remP?ic('plus'):bkAv(s)}</span><span class="tx"><b>${ttl}</b><small>${sub}</small></span><span class="py7v"><em class="py9t ${remP?'r':'b'}">${tag}</em><b>${fmt(q&&q.it.amount!=null?+q.it.amount:r.amount)}<i>تومان</i></b></span></${act?'button':'div'}>${cam}</div>`;
    let R=[],L=[];
    if(q){if(tk&&!cl)R=q.it.st==='ok'?[['entTkQ','لغو تأیید','undo','#6b7385']]:[['entTkQ','تأیید','check','#178049']];
      if(edB&&!cl){const xr=validated().find(z=>z.id===rootId);if(xr&&ssCan(xr)&&!lk)L.push(['sentSplit','منابع','split','#7a4fd6']);if(tk&&q.it.st!=='fail'&&q.it.st!=='ok')L.push(['entTkF','ناموفق','x','#d23c48']);if(xr)L.push(['entUnalloc','حذف تخصیص','x','#d23c48'])/* v69.13: همیشه دیده می‌شود؛ اگر قفل است، دلیلش گفته می‌شود · v98.2: روی هر بخش، فقط همان بخش */}}
    else{if(s&&tk)R=[['bkGo','ثبت واریز','check','#178049']];
      /* بخشی ارسال شده باشد: مبلغ بخش‌های ارسال‌نشده از بانک اصلی ارسال‌شده کم/زیاد نمی‌شود؛ اول این بخش هم ثبت شود، بعد «ویرایش» همه بخش‌ها */
      if(rootFree)L=[['entMove',s?'تغییر بانک':'انتخاب بانک','swap','#3b6fd6'],...(s?[['entUnalloc','حذف تخصیص','x','#d23c48']]:[])];
      if(edB&&!F.some(z=>z.sentBid))L=root||!s?[['entMove',s?'تغییر بانک':'انتخاب بانک','swap','#3b6fd6'],...(s?[['entUnalloc','حذف تخصیص','x','#d23c48']]:[])]:[['pkEdit','تغییر بانک','swap','#3b6fd6'],['entUnalloc','حذف تخصیص','x','#d23c48']]}
    if(!q&&can('split')&&!x.full)L=[...L,['pkDate','تاریخ واریز','cal','#7a4fd6']];/* v78.0 */
    if((q||s)&&!cl&&pceOk(r.id))L=[['pceOpen','ویرایش مبلغ','edit','#3b6fd6'],...L];/* v126.1: مبلغ همین بانک، بدون حذف و تخصیص دوباره */
    R=[...R,!q&&s&&tk?['pyCpSend','کپی و ارسال','copy','#b8862b']:['pyCp','کپی','copy','#b8862b']];/* v77.2: کپی با کشیدن به چپ؛ v77.8: بخش آماده ارسال = کپی و ارسال همان‌جا */
    if(proof?.t)R.push(['bkListDoc','سند بانک','inv','var(--blu)']);
    return swW(row,{r:R,l:L,data:{id:r.id,...(proof?.t?{tx:proof.t.id}:{}),st:'ok',b:q?q.b.id:'',i:q?q.i:'',k:'b',e:x.id}})};
  const bkS=bk.filter(o=>bk.length<2||o.r.sentBid||o.s||(+o.r.amount||0)>0).sort((p,q)=>(p.r.id===rootId)-(q.r.id===rootId)||p.r.id-q.r.id);
  const bFree=bk.some(o=>o.r.sentBid||o.s)?bk.filter(o=>!o.r.sentBid&&!o.s).reduce((a,o)=>a+(+o.r.amount||0),0):0,bBank=Math.max(0,bAll-bFree);
  const head=shownWait?'<em class="py7st w">در انتظار تأیید</em>':x.full?'<em class="py7st ok">تسویه کامل</em>':'';
  const xr=validated().find(z=>z.id===rootId)||x,addOk=pyAddOk(x),rc=depReceipts(x,DP);
  return `<div class="esec py7" id="py7"><div class="py7h"><b class="py7t">پرداخت این واریزی</b>${head||rc.length?`<span class="py7hc">${head}${rc.length?`<button class="stladd sh" data-act="rcEntAll" data-pay="1" data-id="${x.id}">${ic('open')} رسیدها <i>${toFa(rc.length)}</i></button>`:''}</span>`:''}</div>
  <small class="py7sb">${DP?'جمع '+fmt(T2)+' تومان، '+toFa(DP.L.length)+' ردیف پرداخت در سند':'جمع '+fmt(tot)+' تومان'}${SC.length?'، '+toFa(SC.length)+' تسویه از مشتری':''}${S.length>SC.length?'، '+toFa(S.length-SC.length)+' تسویه از حساب بانکی':''}</small>
  <div class="py7bar" role="img" aria-label="${esc((dp?'در سند '+fmt(dp)+' تومان، ':'')+'از مشتری '+fmt(shownConfirmed+shownWait)+' تومان، '+(bOk===bBank?'از بانک ':'برای بانک ')+fmt(bBank)+' تومان'+(bFree?'، مانده '+fmt(bFree)+' تومان':''))}">${dp>0?`<i class="d" style="--w:${pc(dp)}"></i>`:''}<i class="k" style="--w:${pc(shownConfirmed)}"></i><i class="w" style="--w:${pc(shownWait)}"></i><i class="b${bOk>=bBank&&bBank?' ok':''}" style="--w:${pc(bBank)}"></i>${bFree?`<i class="r" style="--w:${pc(bFree)}"></i>`:''}</div>
  ${shownWait?`<div class="py7k">${dp?'<span class="d">در سند '+fmt(dp)+'</span>':''}${shownConfirmed?'<span class="k">از مشتری '+fmt(shownConfirmed)+'</span>':''}<span class="w">در انتظار ${fmt(shownWait)}</span><span class="b">برای بانک ${fmt(bBank)}</span>${bFree?'<span class="r">مانده '+fmt(bFree)+'</span>':''}</div>`:prior.length&&dp>0&&bBank>0&&!bFree?`<div class="py7k priorBreakdown">
   <span class="d">${DP.L.filter(o=>!prior.includes(o)).every(o=>o.p.m==='cash')?'نقدی':'در سند'}<b>${fmt(dp)}</b></span>
   <span class="k${shownWait&&!shownConfirmed?' w':''}">از مشتری<b>${fmt(shownConfirmed+shownWait)}</b></span>
   <span class="b">${bOk===bBank?'از بانک':'برای بانک'}<b>${fmt(bBank)}</b></span>
  </div>`:`<div class="py7k">${dp?`<span class="d">در سند ${fmt(dp)}</span>`:''}${shownConfirmed+shownWait?`<span class="k${shownWait&&!shownConfirmed?' w':''}">از مشتری ${fmt(shownConfirmed+shownWait)}</span>`:''}<span class="b">${bOk===bBank?'از بانک':'برای بانک'} ${fmt(bBank)}</span>${bFree?`<span class="r">مانده ${fmt(bFree)}</span>`:''}</div>`}
  <div class="py7l">${DP?depDocPayRows(DP):''}${S.map(cuRow).join('')}${!x.manualOnly&&(bAll||!S.length)?bkS.map(bkRow).join(''):''}</div>
  ${(()=>{/* v127.4 قانون صاحب اپ: کارت بزرگ «افزودن پرداخت» → آیکون‌های کوچک (از حساب مشتری · از بانک مغازه · یکی کردن بخش‌ها) */
    const T=[addOk&&EQT('pyAdd','users','از حساب مشتری','b',' data-t="cu"'),addOk&&can('split')&&EQT('pyAdd','bank','از بانک مغازه','v',' data-t="bk"'),
      multi&&can('split')&&!F.some(r=>r.sentBid)&&!x.full&&EQT('paySplitUndo','split','یکی کردن بخش‌ها','a',` data-id="${x.id}"`)].filter(Boolean);
    return T.length?`<div class="py7q"><span class="py7qh">${ic('plus')}افزودن پرداخت · همه یا بخشی از مبلغ</span>${EQG(T)}</div>`:''})()}
  ${(ed||tk)&&(bAll||!S.length)?`<div class="py9h">${ic('back').replace('class="i"','class="i flip"')}<span>ردیف را بکشید: به چپ ${sent?'تأیید':'ثبت واریز'} و کپی · به راست ${sent?'ویرایش مبلغ، ناموفق، حذف تخصیص':'ویرایش مبلغ، تغییر بانک، حذف تخصیص'}</span></div>`:''}
</div>`}
/* v68.8: ردیف پیگیری یک واریزی؛ اگر هنوز ارسال نشده، فقط همین واریزی (جدا از بقیه همان منبع) به پیگیری می‌رود */
function bkItem(e){const b=e&&e.sentBid&&batches.find(z=>z.id===e.sentBid),i=b?b.items.findIndex(x=>x.id===e.id):-1;return i<0?null:{b,i,it:b.items[i]}}
function bkSend(e){if(wdBlock([e.id]))return null;let p=null;for(const d in drafts){p=(drafts[d]||[]).find(z=>z&&!z.sent&&(z.ids||[]).includes(e.id));if(p)break}if(!p)return null;
  const k0=ldKey;ldKey=PD(e);try{if(p.ids.length>1)p=moveTo([e.id],p,p.src,'new');commitParts([p.id],true)}finally{ldKey=k0}
  const q=bkItem(e);if(q){const pid=p.id;toast('واریز بانکی ثبت شد · رسید و پیگیری را وارد کنید','','برگرداندن',()=>{const k1=ldKey;ldKey=PD(e);try{uncommitParts([pid])}finally{ldKey=k1}closeSheet();pyRe()})}return q}
ACT.bkGo=d=>{const e=entries.find(z=>String(z.id)===String(d.id));if(!e||!can('track'))return;let q=bkItem(e);if(!q){q=bkSend(e);if(q)pyRe()/* v69.6: ردیف همان لحظه «در انتظار تأیید» می‌شود (قبلاً تا بستن صفحه کهنه می‌ماند) */}if(!q){toast('اول بانک این واریزی را انتخاب کنید',true);return}openItem(q.b.id,q.i)};
ACT.pyOpen=d=>{const e=stlE(),z=e&&(e.settles||[])[+d.i];if(!z)return;if(z.byInv&&custs.some(c=>String(c.id)===String(z.byInv.cu)&&(c.txs||[]).some(t=>String(t.id)===String(z.byInv.tx)&&!t.del))){invOpen(z.byInv.cu,z.byInv.tx);return}ACT.stlOpen(d)};
function pyRe(){const v=$('view'),y=v?v.scrollTop:0;render();if(v)v.scrollTop=y}

/* ---------- پنل «پرداخت از کجا؟»: مرحله ۱ جستجو (فهرست = اسکرول خود پنل، جستجو چسبیده بالا)، مرحله ۲ مبلغ و رسید ---------- */
let PX=null;
const pxRest=()=>{if(PX.bz)return Math.max(0,num(bz.d.amount||0)-bzStlSum());const x=entRow();if(!x)return 0;if(PX.pg!=null){const r=famOf(x).find(z=>String(z.id)===String(PX.pg));return r&&!r.sentBid?Math.max(0,+r.amount||0):0}if(PX.sel&&PX.sel.k==='bk'){const L=pkL(x);return Math.max(0,(L[0]?+L[0].amount:0)+(PX.edit!=null?pkCur()+pkFree(L):0))}return pxCuCap(x)};
/* سقف پرداخت از حساب مشتری: بخشی که رویش زده شده (اگر آزاد است) = همان بخش؛ وگرنه مانده بخش اصلی + بخش‌های بی‌بانک آزاد؛ بخش اصلی قفل = فقط بخش‌های آزاد */
const pxCuPc=x=>PX&&PX.pc!=null?pyPcFree(x).find(r=>String(r.id)===String(PX.pc))||null:null;
function pxCuCap(x){const pc=pxCuPc(x);if(pc)return Math.max(0,+pc.amount||0);const e=entries.find(z=>z.id===famRoot(x)),fr=e?depFreeSum(e):0;
  if(!(x.amount>0)||pyLockR(x))return Math.max(0,pyPcFree(x).reduce((a,r)=>a+(+r.amount||0),0));return Math.max(0,(+x.amount||0)+fr)}
/* پرداخت مشتری از یک بخش مشخص: همان بخش به اندازه a کم و بخش اصلی همان‌قدر زیاد می‌شود؛ تسویه روی بخش اصلی نشسته و خالص آن ثابت می‌ماند
   (ردیف ارسال‌شده بانک تکان نمی‌خورد)؛ جمع خانواده و سند فروشنده عوض نمی‌شود. بخش صفرشده از تخصیص و فهرست برداشته می‌شود */
function pxPcMove(x,a){const pc=pxCuPc(x),lk=pyLockR(x)||!(x.amount>0);let need=a;const L=pc?[pc]:lk?pyPcFree(x).slice().sort((p,q)=>(pkSrcOf(p.id)?1:0)-(pkSrcOf(q.id)?1:0)):[];if(!L.length)return 0;
  const root=entries.find(z=>z.id===famRoot(x));if(!root)return 0;const now=new Date().toISOString(),dead=[];let got=0;
  for(const r of L){if(need<=0)break;const e=entries.find(z=>z.id===r.id);if(!e||e.sentBid!=null)continue;const k=Math.min(+e.amount||0,need);if(!(k>0))continue;e.amount=(+e.amount||0)-k;e.updatedAt=now;e.updatedBy=who();need-=k;got+=k;if(!(e.amount>0))dead.push(e.id)}
  if(got){root.amount=(+root.amount||0)+got;root.updatedAt=now;dead.forEach(id=>wdPartRm(id));if(dead.length)entries=entries.filter(z=>!dead.includes(z.id));alloc=null}return got}
/* ---------- v66.0 (خواسته صاحب اپ): «بخشی از مبلغ از بانک دیگر» بدون پنجره چند منبع ----------
   بخش‌ها همان واریزی‌های همراه (splitOf) هستند و با psApply ساخته می‌شوند؛ این فقط راه ساده‌تر ثبت است:
   بانک را بزنید، مبلغ را بزنید؛ از مانده بانک اصلی کم می‌شود و در «پرداخت این واریزی» یک ردیف با مانده می‌آید. */
const pkSid=n=>{const s=sources.find(z=>z.name===n);return s?String(s.id):''};
/* منبع هر بخش از خود تخصیص (شناسه حساب، نه فقط نام) */
const pkSrcOf=id=>{for(const L of Object.values(drafts||{}))for(const p of L||[])if((p.ids||[]).includes(id)&&p.src)return p.src.id!=null?String(p.src.id):pkSid(p.src.name);return ''};
function pkL(x){return famOf(x).map(r=>({id:r.id,src:pkSrcOf(r.id),amount:+r.amount||0}))}
/* مانده‌های بدون بانکِ خانواده، جز واریزی اصلی و بخشی که ویرایش می‌شود */
const pkFree=L=>L.reduce((q,l,i)=>i>0&&String(l.id)!==String(PX.edit)&&!l.src?q+(+l.amount||0):q,0);
const pkCur=()=>{const x=entRow(),L=x?pkL(x):[],l=L.find(z=>String(z.id)===String(PX.edit));return l?l.amount:0};
function pkGo(x,L,msg){PS={root:famRoot(x),name:fullName(x),pay:PD(x),R:L.reduce((a,l)=>a+(+l.amount||0),0),L:L.map(l=>({src:l.src,amount:l.amount}))};psApply();if(msg)toast(msg)}
/* a تومان از بانک srcId؛ edit = شناسه بخشی که ویرایش می‌شود */
function pkSave(x,srcId,a,edit){const L=pkL(x);if(!L.length)return false;if(L.some((l,i)=>i&&!l.amount))return false;srcId=String(srcId);
  if(edit!=null){const j=L.findIndex(l=>String(l.id)===String(edit));if(j<1)return false;
    /* v99.0: مبلغ یک بخش بانکی مستقیم عوض می‌شود و هیچ بانک دیگری بی‌خبر زیاد نمی‌شود:
       کم کردن → مبلغ کم‌شده «مانده» (بدون بانک) می‌شود (اگر واریزی اصلی خودش بانک ندارد، همان مانده اصلی است)؛
       زیاد کردن → اول از مانده‌های بدون بانک برداشته می‌شود، بعد از واریزی اصلی (که در پنجره هم همین نوشته می‌شود)؛ همه مبلغ → همان بانک اصلی می‌شود */
    const cur=L[j].amount,FR=L.map((l,i)=>i).filter(i=>i>0&&i!==j&&!L[i].src),free=FR.reduce((q,i)=>q+L[i].amount,0),tot=L[0].amount+cur+free;if(a>tot)return false;let fr=0;
    if(a===tot){L[0].amount=tot;L[0].src=srcId;[j,...FR].sort((p,q)=>q-p).forEach(i=>L.splice(i,1))}
    else if(a<cur){fr=cur-a;L[j].amount=a;L[j].src=srcId;if(!L[0].src)L[0].amount+=fr;else if(FR.length)L[FR[0]].amount+=fr;else L.push({src:'',amount:fr})}
    else{let need=a-cur;L[j].amount=a;L[j].src=srcId;for(const i of FR.slice().reverse()){if(need<=0)break;const t=Math.min(L[i].amount,need);L[i].amount-=t;need-=t}L[0].amount-=need;FR.filter(i=>!(L[i].amount>0)).sort((p,q)=>q-p).forEach(i=>L.splice(i,1))}
    pkGo(x,L,'بخش «'+srcName(srcId)+'» '+fmt(a)+' تومان شد'+(fr?' · '+fmt(fr)+' مانده بدون بانک':''));return true}
  if(a>L[0].amount)return false;const j=L.findIndex((l,i)=>i>0&&l.src===srcId);
  if(a===L[0].amount){if(j>0){L[0].amount+=L[j].amount;L.splice(j,1)}L[0].src=srcId;pkGo(x,L,'همه مبلغ بانکی از «'+srcName(srcId)+'»');return true}
  L[0].amount-=a;if(j>0)L[j].amount+=a;else L.push({src:srcId,amount:a});pkGo(x,L,fmt(a)+' تومان از «'+srcName(srcId)+'» · '+(L[0].src?'بقیه '+fmt(L[0].amount)+' در «'+srcName(L[0].src)+'»':fmt(L[0].amount)+' مانده بدون بانک'));return true}
/* ---------- v98.2 (خواسته صاحب اپ: «تقسیم بین چند بانک از همین صفحه هم بشود») ----------
   هر کار روی همان بخشی است که رویش زده شده (نه همیشه واریزی اصلی)، پس وقتی بخشی از واریزی ارسال شده هم کار می‌کند:
   pcGive(id,srcId,a): a تومان از بخش ارسال‌نشده id به بانک srcId می‌رود؛ همه مبلغ = همان بخش جابه‌جا می‌شود، کمتر = یک بخش تازه با همان مبلغ
   برای آن بانک ساخته می‌شود و بقیه سر جای خودش (با بانک قبلی یا بدون بانک) می‌ماند. جمع واریزی، تسویه‌های مشتری و بخش‌های دیگر دست نمی‌خورد.
   famTidy(rootId): بخش‌های ارسال‌نشده بدون بانک (مانده‌ها) با یک تاریخ واریز یکی می‌شوند؛ بخش‌های بانک‌دار دست نمی‌خورند (دو حواله جدا از یک بانک ممکن است عمدی باشد). */
function famTidy(rootId){const now=new Date().toISOString(),G=new Map(),dead=new Set();
  entries.forEach(e=>{if((e.id===rootId||e.splitOf===rootId)&&!e.del&&e.sentBid==null&&!pkSrcOf(e.id)){const k=e.payDate||e.entryDate||'';if(!G.has(k))G.set(k,[]);G.get(k).push(e)}});
  G.forEach(L=>{if(L.length<2)return;const keep=L.find(e=>e.id===rootId)||L.slice().sort((a,b)=>a.id-b.id)[0];
    L.forEach(e=>{if(e===keep||e.id===rootId||(e.settles||[]).length)return;keep.amount=(+keep.amount||0)+(+e.amount||0);if(e.unlk)keep.unlk=(keep.unlk||[]).concat(e.unlk);dead.add(e.id)});keep.updatedAt=now;keep.updatedBy=who()});
  if(!dead.size)return 0;entries=entries.filter(e=>!dead.has(e.id));memoClear();alloc=null;return dead.size}
function pcGive(id,srcId,a){const x=validated().find(r=>String(r.id)===String(id)),e=x&&entries.find(z=>z.id===x.id),so=sources.find(z=>String(z.id)===String(srcId)&&!z.cash);
  if(!x||!e||!so||e.sentBid!=null||x.full||!can('split'))return null;a=Math.round(+a||0);const net=+x.amount||0,cur0=pkSrcOf(e.id);if(!(a>0)||a>net||cur0===String(so.id))return null;
  const rid=famRoot(x),root=entries.find(z=>z.id===rid)||e,now=new Date().toISOString(),k0=ldKey;let tid=e.id;
  if(a<net){e.amount=(+e.amount||0)-a;e.updatedAt=now;e.updatedBy=who();
    const n={id:nid++,splitOf:root.id,name:root.name,title:root.title||'',code:root.code||'',iban:root.iban||'',card:root.card||'',bank:root.bank||'',holder:root.holder||'',phone:root.phone||'',nid:root.nid||'',entryDate:root.entryDate,payDate:e.payDate||root.payDate||root.entryDate,amount:a,settles:[],note:'',createdBy:who(),updatedBy:who(),updatedAt:now};
    entries.push(n);tid=n.id;memoClear();alloc=null}
  ldKey=PD(x);const own=tid===e.id?allParts().find(p=>!p.sent&&(p.ids||[]).includes(e.id))||null:null;moveTo([tid],own,so,null,1);ldKey=k0;
  famTidy(rid);saveE();saveD();memoClear();alloc=null;
  logA('split',a<net?'بخشی از واریزی به بانک':own?'تغییر بانک بخش':'تخصیص به منبع',fullName(x)+' | '+fmt(a)+' تومان | '+(cur0&&own?srcName(cur0)+' ← ':'')+so.name+(a<net?' | بقیه '+fmt(net-a)+(cur0?' در «'+srcName(cur0)+'»':' بدون بانک'):''));return {id:tid,rest:net-a,cur:cur0}}
/* بخشی که در زبانه «بانک‌های مغازه» بانک می‌گیرد (همه یا بخشی از مبلغش): همان که رویش زده شده؛ وگرنه مانده بدون بانک؛
   وقتی بخشی ارسال شده، هر بخش ارسال‌نشده. null = مسیر قدیمی «بانک اصلی» (واریزی ارسال‌نشده‌ای که روی ردیف اصلی‌اش زده شده یا مانده ندارد) */
function pxFreeP(){const x=entRow();if(!x||!PX)return null;const F=famOf(x),rid=famRoot(x),U=F.filter(r=>!r.sentBid&&r.amount>0),pcR=PX.pc!=null?U.find(r=>String(r.id)===String(PX.pc)):null,nb=U.find(r=>!pkSrcOf(r.id)&&(r.id!==rid||F.some(z=>z.sentBid)));
  if(F.some(r=>r.sentBid))return pcR||nb||U[0]||null;if(pcR)return pcR.id!==rid&&!pkSrcOf(pcR.id)?pcR:null;return nb||null}
ACT.pxPcPick=d=>{pxRead();const x=validated().find(r=>String(r.id)===String(d.e));if(!x||x.sentBid)return;const a0=PX.typed?+PX.amount||0:0;PX.sel={k:'bk',id:d.id};PX.pg=x.id;PX.edit=null;PX.keep=null;/* v99.0: مبلغی که کاربر زده با عوض کردن بانک به «کل مبلغ» برنمی‌گردد */PX.amount=a0>0&&a0<=(+x.amount||0)?a0:+x.amount||0;PX.step=2;pxRe(1)};
ACT.pkEdit=d=>{const x=entRow();if(!x)return;const L=pkL(x),l=L.find(z=>String(z.id)===String(d.id));if(!l)return;PX={step:2,q:'',sel:{k:'bk',id:l.src},amount:l.amount,tn:'',note:'',imgD:'',bz:false,dir:1,edit:l.id,more:{}};sheet(pxHTML());pxBind()};
/* از صفحه لیست/تخصیص: همان پنل، فقط بانک‌ها */
ACT.pkFrom=d=>{closeSheet();entId=d.id;setTimeout(()=>{PX={step:1,q:'',sel:null,amount:0,tn:'',note:'',imgD:'',bz:false,dir:1,only:'bk',more:{}};sheet(pxHTML());pxBind()},60)};
const pxWho=()=>PX.bz?clean(bz.d.name||''):fullName(entRow()||{});
function pxOpen(bzMode,tab){if(wdBlock([entId]))return;PX={step:1,q:'',sel:null,amount:0,tn:'',note:'',imgD:'',bz:!!bzMode,dir:1,more:{}};if(tab)PX.tab=tab;sheet(pxHTML());pxBind()}
ACT.pyAdd=d=>pxOpen(false,d&&(d.t==='bk'||d.t==='cu')?d.t:'');
const cuSub=c=>[c.grp?esc(c.grp):'',c.phone?'<bdi dir="ltr">'+esc(toFa(c.phone))+'</bdi>':''].filter(Boolean).join(' · ')||'حساب مشتری';
let PXM=[];
/* v69.7 (خواسته صاحب اپ): پنل «پرداخت از کجا؟» دو بخش جدا با دکمه بالا سمت چپ — «مشتری»: فقط حساب‌هایی که از آن‌ها طلبکاریم
   (با جستجو، حساب‌های دیگر و نام تازه هم جدا زیرش)، «بانک»: حساب‌های بانک مغازه. هر حساب یک کارت جدا مثل صفحه حساب مشتریان.
   جستجو: همه کلمه‌ها (به هر ترتیب) در نام، تلفن، گروه یا عنوان؛ یا ۳ رقم به بالا از تلفن/کد ملی؛ ی/ک عربی و فاصله‌ها یکسان. */
const pxMe=()=>PX.bz?String(bz.d.cuId||''):(e=>e&&e.wd?String(e.wd.cu):'')(entries.find(z=>String(z.id)===String(entId)));
/* v93.3 (خواسته صاحب اپ: «حساب‌های بانکی در مشتری نباید باشد»): حساب‌های نوع «بانک» در بخش «حساب مشتری» نمی‌آیند؛ جایشان بخش «بانک‌های مغازه» است */
const pxCuAll=()=>CU().filter(c=>c.grp!=='بانک'&&cuSeen(c));
const pxOwe=()=>{const me=pxMe();return pxCuAll().filter(c=>String(c.id)!==me).map(c=>({c,b:cuBal(c)})).filter(o=>o.b.R<0||o.b.G<0).sort((a,b)=>a.b.R-b.b.R||a.b.G-b.b.G)}/* v69.9: طلب طلا هم طلب است */;
const pxCuOk=()=>PX.bz||pyAddOk(entRow());
const pxSegOn=()=>!(PX.only==='bk'||PX.bz||!can('split')||!pxCuOk());
function pxTab(){if(PX.only==='bk')return 'bk';if(PX.bz||!can('split'))return 'cu';if(!pxCuOk())return 'bk';return PX.tab||'cu'}
/* v93.4 (خواسته صاحب اپ: «انتخاب بانک و افزودن پرداخت یک پنجره باشد؛ تخصیص به منبع جدا لازم نیست»): «انتخاب/تغییر بانک» هر واریزیِ ارسال‌نشده
   همین پنجره را روی زبانه بانک باز می‌کند. pc = همان بخشی که رویش زده شده (مانده بدون بانک هم بانک می‌گیرد). بخش فرعیِ بانک‌دار = ویرایش همان بخش */
function pxUni(x){if(!x||x.sentBid||!can('split'))return false;const root=famRoot(x),F=famOf(x),sent=F.some(r=>r.sentBid);entId=root;
  if(x.id!==root&&!sent&&pkSrcOf(x.id)){ACT.pkEdit({id:x.id});return true}
  PX={step:1,q:'',sel:null,amount:0,tn:'',note:'',imgD:'',bz:false,dir:1,tab:'bk',pc:x.id,more:{}};sheet(pxHTML());pxBind();return true}
ACT.pxUnalloc=d=>{PX=null;closeSheet();setTimeout(()=>ACT.entUnalloc({id:d.id}),90)};
/* v69.9 (خواسته صاحب اپ): دکمه دوبخشی تازه — یک «قرص» آبی زیر دو دکمه که با فنر به سمت انتخاب‌شده می‌لغزد (بدون ساختن دوباره پنل، پس پرش ندارد) */
const pxSegHTML=tb=>`<div class="px9seg" role="tablist" style="--i:${tb==='bk'?1:0}"><i class="px9th" aria-hidden="true"></i><button type="button" role="tab" class="${tb==='cu'?'on':''}" aria-selected="${tb==='cu'}" data-act="pxTab" data-t="cu">${ic('users')}<span>حساب مشتری</span>${(n=>n?`<em>${toFa(n)}</em>`:'')((PX.bz?pxOwe().length:pxCuAll().filter(c=>{if(String(c.id)===pxMe())return false;const b=cuBal(c);const r=Math.round(b.R-cuWait(c).v);return Number.isSafeInteger(r)&&r<0}).length))}</button><button type="button" role="tab" class="${tb==='bk'?'on':''}" aria-selected="${tb==='bk'}" data-act="pxTab" data-t="bk">${ic('bank')}<span>بانک‌های مغازه</span></button></div>`;
ACT.pxTab=d=>{pxRead();if(pxTab()===d.t)return;PX.tab=d.t;PX.q='';PX.dt='';PX.fo=0;PX.fg='';PX.fk='';PX.fb=0;const W=$('sheet').querySelector('.px9');if(!W){pxRe(0);return}
  const S=W.querySelector('.px9seg');if(S){S.style.setProperty('--i',d.t==='bk'?1:0);S.querySelectorAll('button').forEach(b=>{const on=b.dataset.t===d.t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)})}
  pxTopRe();const L=$('pxL');if(L){L.innerHTML=pxList();L.scrollTop=0;if(!RM()&&L.animate)L.animate([{opacity:0},{opacity:1}],{duration:180,easing:'ease-out'})}};
/* v69.9 (خواسته صاحب اپ): جستجو دقیقاً مثل جستجوی واریزی‌ها — ذره‌بین، فیلد، ×، تقویم، «فیلتر»؛ با حاله آبی.
   تقویم: مشتری = حساب‌هایی که آن روز گردش دارند، بانک = حساب‌هایی که آن روز حواله/برداشت دارند. فیلتر زیر جستجو باز می‌شود. */
const pxFN=()=>pxTab()==='bk'?(PX.fb?1:0):(PX.fg?1:0)+(PX.fk?1:0);
function pxTopHTML(){const tb=pxTab(),n=pxFN(),G=tb==='cu'?groupsList().filter(g=>clean(g)):[];
  const bar=`<div class="fwrap pxfw"><div class="fsearch">${ic('search')}<input id="pxQ" type="search" placeholder="${tb==='bk'?'نام بانک یا حساب…':PX.bz?'نام، تلفن یا گروه مشتری…':'نام، شماره مشتری یا مبلغ…'}" value="${esc(PX.q||'')}" autocomplete="off" enterkeyhint="search" aria-label="جستجو" aria-controls="pxL"><button class="x${PX.q?'':' hide'}" data-act="pxQClr" aria-label="پاک کردن">×</button><button class="fcal${PX.dt?' on':''}" data-act="pxCal" aria-label="جستجوی تاریخ">${ic('cal')}</button><button class="cufbtn${n||PX.fo?' on':''}" data-act="pxFlt" aria-label="فیلتر" aria-expanded="${!!PX.fo}">${ic('filter')}<span>فیلتر</span>${n?`<em>${toFa(n)}</em>`:''}</button></div></div>`;
  const chip=(act,v,on,t)=>`<button type="button" class="${on?'on':''}" data-act="${act}" data-v="${esc(v)}">${t}</button>`;
  const fp=PX.fo?`<div class="pxfp">${tb==='bk'?`<div class="pxfr"><small>نمایش</small><div>${chip('pxFb','0',!PX.fb,'همه حساب‌ها')}${chip('pxFb','1',!!PX.fb,'فقط با مانده ثبت‌شده')}</div></div>`:
    `${PX.bz?`<div class="pxfr"><small>نوع طلب</small><div>${chip('pxFk','',!PX.fk,'همه')}${chip('pxFk','r',PX.fk==='r','طلب مبلغ')}${chip('pxFk','g',PX.fk==='g','طلب طلا')}</div></div>`:''}${G.length?`<div class="pxfr"><small>گروه</small><div>${chip('pxFg','',!PX.fg,'همه')}${G.map(g=>chip('pxFg',g,PX.fg===g,esc(g))).join('')}</div></div>`:''}`}</div>`:'';
  const act=[PX.dt?`<div class="fdate">${ic('cal')} ${tb==='bk'?'گردش':'گردش حساب'}: ${esc(relDay(PX.dt))}، ${esc(dates(PX.dt).fa)}<button data-act="pxDtClr" aria-label="حذف">×</button></div>`:'',
    !PX.fo&&PX.fk?`<div class="fdate">${ic('filter')} ${PX.bz?(PX.fk==='g'?'طلب طلا':'طلب مبلغ'):({g:'طلا',d:'بدهی پولی',r:'طلب پولی'}[PX.fk])}<button data-act="pxFk" data-v="" aria-label="حذف">×</button></div>`:'',
    !PX.fo&&PX.fg?`<div class="fdate">${ic('filter')} گروه «${esc(PX.fg)}»<button data-act="pxFg" data-v="" aria-label="حذف">×</button></div>`:'',
    !PX.fo&&PX.fb?`<div class="fdate">${ic('filter')} فقط با مانده ثبت‌شده<button data-act="pxFb" data-v="0" aria-label="حذف">×</button></div>`:''].join('');
  return bar+`<div id="pxFa">${fp+act}</div>`}
/* v69.10 (خواسته صاحب اپ: «باز هم موقع سوییچ و سرچ می‌پره»): فیلد جستجو دیگر از نو ساخته نمی‌شود (ساختن دوباره، کیبورد آیفون را
   می‌بست و صفحه می‌پرید)؛ فقط متن راهنما، ×، تقویم، شمار فیلتر و بخش فیلترها عوض می‌شوند */
function pxTopRe(focus){const T=$('pxTop'),Q=$('pxQ');if(!T)return;if(!Q){T.innerHTML=pxTopHTML();pxBindQ();return}
  const H=document.createElement('div');H.innerHTML=pxTopHTML();const tb=pxTab();if(Q.value!==(PX.q||''))Q.value=PX.q||'';Q.placeholder=tb==='bk'?'نام بانک یا حساب…':PX.bz?'نام، تلفن یا گروه مشتری…':'نام، شماره مشتری یا مبلغ…';
  const F=T.querySelector('.fsearch'),NF=H.querySelector('.fsearch');['.x','.fcal','.cufbtn'].forEach(k=>{const o=F.querySelector(k),n=NF.querySelector(k);if(o&&n&&o.outerHTML!==n.outerHTML)o.replaceWith(n)});
  const A=$('pxFa'),NA=H.querySelector('#pxFa');if(A&&NA&&A.innerHTML!==NA.innerHTML)A.innerHTML=NA.innerHTML;if(focus)Q.focus()}
ACT.pxMoreAccounts=()=>{if(!PX)return;if(!liteDone())PX.lim=(PX.lim||40)+120;const L=$('pxL');if(L){const y=L.scrollTop;L.innerHTML=pxList();if(typeof phPaint==='function')phPaint(L);L.scrollTop=y}};
function pxListRe(){const L=$('pxL');if(L){L.innerHTML=pxList();L.scrollTop=0}}
const pxFRe=()=>{pxTopRe();pxListRe()};
ACT.pxFlt=()=>{pxRead();PX.fo=PX.fo?0:1;pxTopRe();const F=document.querySelector('#pxFa .pxfp');if(F&&!RM()&&F.animate)F.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.9,.25,1)'})};
ACT.pxFk=d=>{pxRead();PX.fk=d.v||'';pxFRe()};ACT.pxFg=d=>{pxRead();PX.fg=d.v||'';pxFRe()};ACT.pxFb=d=>{pxRead();PX.fb=+d.v?1:0;pxFRe()};
ACT.pxQClr=()=>{PX.q='';pxTopRe(true);pxListRe()};ACT.pxDtClr=()=>{pxRead();PX.dt='';pxFRe()};
/* تقویم همان پنجره سراسری است؛ بعد از انتخاب یا بستن، همین پنل با همان بخش برمی‌گردد */
ACT.pxCal=()=>{pxRead();const P=PX,tb=pxTab(),M=new Set();if(tb==='bk'){ownL().forEach(s=>{srcMoves(s).forEach(m=>m.date&&M.add(m.date));(s.led||[]).forEach(x=>!x.del&&x.date&&M.add(x.date))});bkCus().forEach(c=>(c.txs||[]).forEach(t=>!t.del&&t.date&&M.add(t.date)))}else pxCuAll().forEach(c=>(c.txs||[]).forEach(t=>!t.del&&t.date&&M.add(t.date)));
  openCal(P.dt||todayISO(),iso=>{PX=P;PX.dt=iso;PX.step=1;sheet(pxHTML());pxBind(true)},{title:tb==='bk'?'گردش بانک در روز':'حساب‌هایی که این روز گردش دارند',marks:M})};
const pxCuDay=c=>!PX.dt||(c.txs||[]).some(t=>!t.del&&t.date===PX.dt);
const pxCuF=(c,b)=>(!PX.fg||(c.grp||'')===PX.fg)&&(!PX.fk||(PX.fk==='g'?b.G<0:b.R<0))&&pxCuDay(c);
const pxBkDay=s=>!PX.dt||srcMoves(s).some(m=>m.date===PX.dt)||(s.led||[]).some(x=>!x.del&&x.date===PX.dt);
const pxTok=q=>nzName(toEn(clean(q||''))).split(/\s+/).filter(Boolean);
const pxHitC=(c,T,dOk)=>{if(!T.length)return true;const h=nzName(toEn(cuHay(c)));return T.every(t=>h.includes(t))||smHit(c,T.join(' '))||dOk(cuHay(c))};
/* v69.8 (خواسته صاحب اپ): فهرست مشتری‌ها دقیقاً همان فهرست صفحه «حساب مشتریان» (همان ردیف cuRowH و همان سبک، .cuLs) */
/* v93.4 (خواسته صاحب اپ: «ظاهرشان مرتب‌تر»): مشتری و بانک یک شکل ردیف دارند — نشان گرد، نام یک‌خطی، یک خط ریز، و مبلغ در یک کادر کوچک در انتها */
const pxRow=o=>`<${o.tag||'button type="button"'} class="pxu${o.tag?'':' px7o'}${o.cls?' '+o.cls:''}"${o.at||''} style="--r:${Math.min(o.ri||0,8)}">${o.av}<span class="pxut"><b>${esc(o.nm)}</b><small>${o.sub||''}</small></span>${o.v||''}</${o.tag?'div':'button'}>`;
const pxAvT=(nm,ex)=>`<span class="pxua"${ex||''}>${esc(userInit(nm||'؟'))}</span>`;
/* v93.6 (خواسته صاحب اپ، با عکس: «لیست بانک‌های مغازه هم باید به این شکل باشد»): هر دو زبانه همان کارت فهرست حساب‌ها را دارند (cuRowH: شماره، نام، گروه، کادر «مبلغ · طلبکاریم»،
   برای بانک‌ها لوگو و نقش کم‌رنگ پشت کارت). ردیف فشرده pxRow فقط برای چیزهایی که حساب ندارند می‌ماند (منبع بدون حساب بانکی، افراد بدون حساب، پرداخت‌کننده تازه، بانک فعلی) */
function pxCuL(B){const PW=pendMap();return `<div class="cuLs"><div class="c6l c6lb cuL">${B.map(([c,b],ri)=>cuRowH(c,b,ri,PW,{act:'pxPick',k:'cu',sw:false,cls:'px7o'})).join('')}</div></div>`}
const pxGh=(t,n)=>`<div class="c6gh px9g">${t}${n?` <i>${toFa(n)}</i>`:''}</div>`;
/* v137.1 خواسته صاحب اپ، فقط انتخاب حساب در جزئیات واریزی.
   ماندهٔ نمایشی مثل فهرست حساب‌ها است. در سقف تسویه سهم انتظار دوباره خرج نمی‌شود. */
function pxPendingAmounts(){
 const byId=new Map();
 for(const e of entries)if(!e.del)for(const z of e.settles||[]){
   if(z&&z.st==='wait'&&!z.byInv&&z.cuId!=null&&z.cuId!==''){
     const key=String(z.cuId);byId.set(key,(byId.get(key)||0)+Math.max(0,+z.amount||0))
   }
 }
 return byId
}
function pxBalance(c,raw=cuBal(c),pending=pxPendingAmounts()){
 const waiting=cuWait(c).v,R=Math.round(raw.R-waiting),G=raw.G;
 const locked=pending.get(String(c.id))||0;
 const reserved=cuWait(c).L.reduce((s,o)=>s+Math.max(0,o.a),0);
 return {c,raw,R,G,available:Math.max(0,-R-locked-reserved),kind:R<0?'r':R>0?'d':G?'g':'zero'}
}
function pxAccount(id){
 const c=CU().find(z=>String(z.id)===String(id));
 return c&&c.grp!=='بانک'&&cuSeen(c)&&String(c.id)!==pxMe()?c:null
}
function pxReason(row){
 if(!row)return 'حساب در دسترس نیست';
 if(row.R>0)return 'مغازه به این مشتری بدهکار است';
 if(row.G&&!row.R)return 'طلا منبع پرداخت تومانی نیست';
 if(!row.available)return 'مبلغی برای تسویهٔ این واریزی آزاد نیست';
 return ''
}
ACT.pxViewOnly=d=>{const c=pxAccount(d.id);toast(pxReason(c&&pxBalance(c))||'مانده تغییر کرده است. فهرست را دوباره بررسی کنید',true)};
// v137.6 خواسته صاحب اپ، حوالهٔ دستی از همین سند خرید، بدون ایجاد حساب یا انتقال بین دو مشتری
// v137.8 خواسته صاحب اپ، وضعیت سند هم هنگام انتخاب و هم در فرم قدیمی مبلغ بررسی شود.
function pxManualDoc(step=1){
  if(!PX||PX.step!==step||PX.bz||pxTab()!=='cu'||!can('debt'))return null;
  const x=entRow(),D=x&&depDoc(x);
  if(!D||!pyAddOk(x)||!cuSeen(D.c)||D.t.draft||D.t.legacy||!(D.t.total<0))return null;
  const {c,t}=D,amount=+x.amount;
  if(!Number.isSafeInteger(amount)||amount<=0||txD(t).r!==amount||!Array.isArray(t.pays))return null;
  // v137.7 خواسته صاحب اپ، ردیف سیستمی فقط پس از تطبیق در wdManualRoot مانع ثبت دستی نیست.
  if(t.pays.some(p=>!p||p.del||p.wt&&!p.okAt||!Number.isSafeInteger(+p.amount)))return null;
  if(wdManualRoot(c,t)?.id!==x.id)return null;
  return {c,t,amount,id:x.id}
}
// v137.9 خواسته صاحب اپ، سند خودکار، واریزی مستقل و بخش آزاد هم فرم دستی دارند.
// برای این موارد نام و رسید روی خود واریزی می‌ماند. سند خرید خودکار و حساب طرف دستی ویرایش نمی‌شوند.
function pxManualTarget(step=1){
  const doc=pxManualDoc(step);
  if(doc){
    // v139.3 خواسته صاحب اپ، حوالهٔ قبلی از اصل واریزی کم شده است.
    // فقط وقتی ردیف‌های تأییدشده دقیقاً ماندهٔ آزاد همین سند را می‌سازند، تسویه را روی خود واریزی ثبت کن.
    const {c,t,id,amount}=doc,e=entries.find(x=>x.id===id&&!x.del);
    // نمونهٔ ۱۳۹٫۴ خواسته صاحب اپ، کنترل مشترک با ویرایش سند، حتی پس از جایگزینی واریزی.
    if(wdNetEntry(c,t,e,amount)&&pxCuCap(entRow())===amount){
      const source=JSON.stringify([e.wd,e.amount,e.updatedAt,e.settles,e.sentBid,t.total,t.wdMatch,svEditSource(t)]);
      return {...doc,standalone:true,netEntry:true,e,source}
    }
    return {...doc,source:svEditSource(t)}
  }
  if(!PX||PX.step!==step||PX.bz||pxTab()!=='cu'||!can('edit'))return null;
  const x=entRow(),e=x&&entries.find(y=>!y.del&&y.id===x.id);
  if(!e||!pyAddOk(x)||e.closed||wdReviewOf(e)||wdCoverageOf(e))return null;
  // v137.9 خواسته صاحب اپ، مبلغ رزروشدهٔ بانک با ثبت دستی تغییر نکند.
  const part=pxCuPc(x)||e;
  if(part.sentBid!=null||entBI(part)||allocMap().has(part.id))return null;
  const D=depDoc(e),amount=pxCuCap(x);
  if(!Number.isSafeInteger(amount)||amount<=0||PX.pc!=null&&!pxCuPc(x)||!pxCuPc(x)&&amount>+x.amount)return null;
  if(e.wd&&(!D||!cuSeen(D.c)||D.t.draft||D.t.review||D.t.del||D.t.lk||D.t.bd||D.t.bl||D.t.pd))return null;
  // نمونهٔ ۱۳۹٫۴ خواسته صاحب اپ، ردیف دستی تأییدنشده از مسیر جایگزین هم دوباره مصرف نشود.
  if(e.wd&&D.t.pays?.some(p=>trManual(p)&&pAmt(p)<0)&&
    (txD(D.t).r<amount||!e.settles?.length&&+e.amount===amount&&txD(D.t).r===amount&&
      D.t.pays.some(p=>trManual(p)&&pAmt(p)<0&&!trApproved(p))))return null;
  const source=JSON.stringify([e.wd,e.amount,e.updatedAt,e.settles,e.sentBid,pxCuPc(x)?.id,
    famOf(x).map(r=>[r.id,r.amount,r.sentBid]),D&&svEditSource(D.t)]);
  return {standalone:true,c:D?.c,t:D?.t,id:x.id,e,amount,source}
}
ACT.pxManual=d=>{
  if(!PX||cur!=='ent'||wdBlock([entId]))return;
  pxRead();
  const n=clean(PX.q||''),D=pxManualTarget();
  if(!D||String(D.id)!==d.id||String(D.t?.id??'')!==d.tx||D.amount!==+d.amount)return toast('سند یا ماندهٔ واریزی تغییر کرده است. دوباره بررسی کنید',true);
  if(!n){$('pxQ')?.focus();return toast('نام یا کد طرف حواله را در جستجو بنویسید')}
  // v137.8 خواسته صاحب اپ، تسویه با فرم قبلی و بدون ساختن حساب برای نام دستی
  const {c,t,id,amount}=D;
  if(t&&pxManualDraft(t))return toast('ویرایش قبلی این سند را ابتدا تمام کنید',true);
  PX.sel={k:'manual',name:n,cu:c?.id,tx:t?.id,source:D.source,standalone:!!D.standalone,id,amount};
  Object.assign(PX,{step:2,amount,typed:0,tn:'',note:'',imgD:'',more:{}});
  pxRe(1)
};
function pxManualDraft(t){
  return [sv,...svtL(),draftLS.get('m_svd',null)].some(o=>o?.edit&&String(o.edit.tx)===String(t.id))
}
function pxManualMatch(s){
  const D=pxManualTarget(2);
  if(!D||D.id!==s.id||D.c?.id!==s.cu||D.t?.id!==s.tx||D.amount!==s.amount||
    !!D.standalone!==s.standalone||D.source!==s.source||D.t&&pxManualDraft(D.t))return null;
  return D
}
// v137.8 خواسته صاحب اپ، ثبت از همین فرم روی سند خرید با کنترل‌های حوالهٔ دستی و حفظ پیش‌نویس باز
async function pxManualSave(panel,s,a,approved){
  if(panel.busy)return;
  if(panel.loading)return toast('تا آماده شدن رسید صبر کنید',true);
  const input=$('pxA'),{tn,note,imgD}=panel;
  if(!input||!Number.isSafeInteger(a)||a<=0||a>s.amount)return toast('مبلغ حواله را بررسی کنید',true);
  if(!imgD&&bphOn('mU'))return toast('عکس رسید حواله را اضافه کنید',true);
  const changed='سند یا واریزی تغییر کرده است. دوباره بررسی کنید';
  if(!pxManualMatch(s))return toast(changed,true);
  panel.busy=1;
  let key='',R;
  try{
    if(imgD){
      key=newImgKey('stl:'+s.id);
      if(!await imgPut(key,imgD))return toast('رسید ذخیره نشد. دوباره تلاش کنید',true)
    }
    if(PX!==panel||panel.sel!==s||cur!=='ent'||$('pxA')!==input||!input.isConnected)return;
    pxRead();
    if(panel.amount!==a||panel.tn!==tn||panel.note!==note||panel.imgD!==imgD)return toast('اطلاعات فرم تغییر کرد. دوباره ثبت کنید',true);
    if(wdBlock([s.id]))return;
    const D=pxManualMatch(s);
    if(!D||!imgD&&bphOn('mU'))return toast(changed,true);
    const ok=approved&&dpOkCan()?{okAt:ns(),okBy:who()}:{};
    // v139.3 خواسته صاحب اپ، سند و ماندهٔ واقعی را حتی در واریزی خالص دوباره بسنج.
    if(D.netEntry){
      const keep=sv;
      try{
        sv=invSv(D.c,D.t);
        if(svTot().rest!==-D.amount||svConflict(D.c)||wdReviewOf(D.e))return toast(changed,true)
      }finally{sv=keep}
    }
    if(D.standalone){
      // v137.9 خواسته صاحب اپ، بدون ساختن مشتری صوری و بدون دست زدن به مبلغ تخصیص قبلی.
      const e=D.e,now=ns(),z={id:nid++,manual:true,name:s.name,st:ok.okAt?'ok':'wait',...ok,amount:a,tn,note,
        by:who(),date:todayISO(),at:now,...(key?{img:key,imgs:[key]}:{})};
      if(pxPcMove(entRow(),a))memoClear();
      e.settles=[...(e.settles||[]),z];e.updatedAt=now;e.updatedBy=who();
      R={z};memoClear();stlSync(e);saveE();wdSync();
      logA('edit',ok.okAt?'تأیید حوالهٔ دستی':'حوالهٔ دستی در انتظار تأیید',fullName(e)+' · '+fmt(a),{ids:[e.id]})
    }else{
    const keep=sv;
    try{
      sv=invSv(D.c,D.t);
      if(svTot().rest!==-D.amount)return toast(changed,true);
      sv.edit.manualEntry={id:D.id,amount:D.amount};
      sv.pays.push({m:'nm',cuName:s.name,dir:'out',amount:-a,tn,note,...ok,...(key?{img:key,imgs:[key]}:{})});
      const error=svErr();
      if(error)return toast(error,true);
      R=svCommit()
    }finally{sv=keep}
    }
  }finally{
    panel.busy=0;
    if(key&&!R)imgDel(key)
  }
  PX=null;closeSheet();memoClear();cuWPRe();
  if(!entRow()&&R.t)invOpen(R.c.id,R.t.id);
  else{pyRe();$('py7')?.scrollIntoView({block:'nearest'})}
  toast(approved?'حوالهٔ دستی تأیید شد':'حوالهٔ دستی ثبت شد · در انتظار تأیید')
}
function pxBalanceList(){
 const q=clean(PX.q||''),T=pxTok(q),dOk=pDig(q),me=pxMe(),filters=PX.dt||PX.fg||PX.fk;
 const num=toEn(q).replace(/[\s,،٬]/g,'').replace('٫','.'),value=/^\d+(\.\d+)?$/.test(num)&&+num>0?+num:0;
 const no=/^#?\d{1,7}$/.test(num)?String(+num.replace('#','')):'',groups={r:[]},out=[];
 // v137.6 خواسته صاحب اپ، گزینهٔ مستقل دستی در جستجوی پرداخت، بدون تغییر فهرست طلب‌های پولی
 const doc=pxManualTarget();
 if(doc)out.push(pxRow({cls:'nw',at:` data-act="pxManual" data-id="${esc(String(doc.id))}" data-tx="${esc(String(doc.t?.id??''))}" data-amount="${doc.amount}"`,
   av:`<span class="pxua">${ic('edit')}</span>`,nm:'حوالهٔ دستی'+(q?' از «'+q+'»':''),
   sub:(doc.t?'سند '+esc(toFa(doc.t.no)):'همین واریزی')+' · '+(q?'بدون تغییر حساب دیگر':'نام یا کد را در جستجو بنویسید'),v:`<span class="pxuk">${ic('chev')}</span>`}));
 if(!doc&&can('edit'))out.push('<div class="pxperm">'+ic('padlock')+'حوالهٔ دستی · ماندهٔ آزاد، پیوند سند یا دسترسی حساب را بررسی کنید</div>');
 const permits=pxCuAll(),pending=pxPendingAmounts();cuWPRe();
 for(const c of permits){
  if(String(c.id)===me||PX.fg&&gacK(c)!==PX.fg||!pxCuDay(c))continue;
  const raw=cuBal(c),o=pxBalance(c,raw,pending);
  if(o.kind!=='r'||!Number.isSafeInteger(o.R))continue;
  if(!T.length&&o.kind==='zero')continue;
  const exact=!!no&&String(c.cno)===no;
  if(T.length&&!exact&&!(value&&Math.abs(o.R)===value)&&!pxHitC(c,T,dOk))continue;
  groups[o.kind].push({...o,exact})
 }
 const L=groups.r,n=L.length;
 L.sort((a,b)=>+b.exact-+a.exact||a.R-b.R||a.c.cno-b.c.cno);
 const max=liteCap(n,PX.lim||40,8);
 PXM=[];
 if(n){
   // v137.2 خواسته صاحب اپ، کارت اصلی حساب با مانده‌ها کنار هم، فقط برای مشتریان دارای طلب پولی
   const PW=pendMap();
   const cards=L.slice(0,max).map((o,i)=>{
     const ok=o.available>0;
     const note=o.available< -o.R?(ok?'قابل تسویه '+fmt(o.available)+' تومان':'در انتظار تأیید · غیرقابل انتخاب'):'';
     return cuRowH(o.c,o.raw,i,PW,{act:ok?'pxPick':'pxViewOnly',k:'cu',sw:false,cls:ok?'px7o':'pxReadOnly',at:ok?'':' aria-disabled="true"',note})
   });
   out.push(`<div class="pxbalhead r"><b>طلب پولی ما <i>${fmt(n)}</i></b><small>تسویه از مشتری</small></div>
     <div class="cuLs"><div class="c6l c6lb cuL">${cards.join('')}</div></div>`);
   if(n>max)out.push(`<button type="button" class="cumore" data-act="pxMoreAccounts">${ic('chev')}<span>${fmt(n-max)} حساب دیگر</span></button>`)
 }else if(doc&&q)out.push(`<div class="pxperm">${ic('info')}حساب دارای طلب پولی با این مشخصات پیدا نشد.</div>`);
 else out.push(`<div class="px7e px9e">${ic('search')}<b>${T.length||filters?'طلب پولی با این مشخصات پیدا نشد':'طلب پولی برای نمایش نیست'}</b><small>گروه، تاریخ و دسترسی حساب را بررسی کنید</small></div>`);
 if(gacMe().size)out.push(`<div class="pxperm">${ic('padlock')}فقط حساب‌های مجاز شما نمایش داده می‌شوند</div>`);
 return out.join('')
}
function pxCuList(){if(!PX.bz)return pxBalanceList();const q0=clean(PX.q||''),T=pxTok(q0),dOk=pDig(q0),me=pxMe(),O=pxOwe().filter(o=>pxHitC(o.c,T,dOk)&&pxCuF(o.c,o.b)),out=[],fl=!!(PX.dt||PX.fg||PX.fk);
  /* v99.1: فهرست بدهکارها ۴۰ تا ۴۰ تا می‌آید (قبلاً همه با هم ساخته می‌شد و پنجره را کُند می‌کرد)؛ هنگام تایپ فقط چند ردیف اول */
  const ON=liteCap(O.length,PX.lim||40,8);
  if(O.length)out.push(pxGh(T.length?'طلب ما · نتیجه جستجو':'طلب ما از این مشتری‌ها',O.length),pxCuL(O.slice(0,ON).map(o=>[o.c,o.b])),O.length>ON?`<button type="button" class="cumore" data-act="pxMoreAccounts">${ic('chev')}<span>${fmt(O.length-ON)} حساب دیگر</span></button>`:'');
  else if(!T.length)out.push(fl?`<div class="px7e px9e">${ic('filter')}<b>با این فیلتر حسابی نیست</b><small>تاریخ یا فیلتر را بردارید</small></div>`:`<div class="px7e px9e">${ic('check')}<b>از هیچ مشتری‌ای طلب نداریم</b><small>برای مشتری دیگر یا نام تازه، نامش را جستجو کنید</small></div>`);
  if(T.length||dOk('')){const seen=new Set(O.map(o=>String(o.c.id))),C=pxCuAll().filter(c=>String(c.id)!==me&&!seen.has(String(c.id))&&pxHitC(c,T,dOk)&&(!PX.dt&&!PX.fg||pxCuF(c,{R:-1,G:-1}))).sort((a,b)=>(nzName(b.name).startsWith(T[0]||'#')-nzName(a.name).startsWith(T[0]||'#'))||String(b.lastAt||'').localeCompare(String(a.lastAt||'')));C.length=Math.min(C.length,liteCap(C.length,30,6));
    if(C.length)out.push(pxGh('حساب‌های دیگر · طلبی از آن‌ها نداریم',C.length),pxCuL(C.map(c=>[c,cuBal(c)])));
    PXM=memPeople(T.join(' '),dOk,6);PXM.length=Math.min(PXM.length,liteCap(PXM.length,6,3));if(PXM.length)out.push(pxGh('از واریزی‌ها و خریدها · بدون حساب'),`<div class="pxul">${PXM.map((p,i)=>pxRow({ri:i,cls:'mm',at:` data-act="pxPick" data-k="mem" data-id="${i}"`,av:pxAvT(p.name),nm:p.name,sub:`<span>${[p.phone?'<bdi dir="ltr">'+esc(toFa(p.phone))+'</bdi>':'',p.n?toFa(p.n)+' واریزی':''].filter(Boolean).join(' · ')||'بدون حساب'}</span>`})).join('')}</div>`);
    if(T.length&&cuAddOk('مشتری')&&!/^\d+$/.test(toEn(q0))&&![...O.map(o=>o.c),...C].some(c=>nzName(c.name)===T.join(' ')))out.push(`<div class="pxul">${pxRow({cls:'nw',at:' data-act="pxPick" data-k="new" data-id=""',av:`<span class="pxua">${ic('plus')}</span>`,nm:'پرداخت‌کننده تازه: «'+q0+'»',sub:'<span>بدون باز کردن حساب؛ فقط سند تسویه ثبت می‌شود</span>'})}</div>`)}
  return out.join('')}
/* دکمه‌های ردیف «بانک فعلی»: «مبلغ» (کم کردن مبلغ همین بانک، بقیه مانده می‌شود) و «برداشتن» (حذف تخصیص همین بخش) */
const pxCurBt=r=>can('split')&&!r.full&&(r.sentBid?unallocCan(r):!!pkSrcOf(r.id))?`<span class="pxub">${!r.sentBid&&+r.amount>1?`<button type="button" class="pxux am" data-act="pxKeep" data-id="${r.id}">${ic('edit')}<span>مبلغ</span></button>`:''}<button type="button" class="pxux" data-act="pxUnalloc" data-id="${r.id}">${ic('x')}<span>برداشتن</span></button></span>`:`<span class="pxuk">${ic('check')}</span>`;
function pxBkList(){const x=entRow(),q0=clean(PX.q||''),q=nzName(toEn(q0)),out=[];if(!x)return '';const F=famOf(x),sent=F.some(r=>r.sentBid);
  if(PX.bz||!can('split'))return `<div class="px7e px9e">${ic('bank')}<b>اینجا بانکی برای انتخاب نیست</b></div>`;
  const xr=validated().find(z=>z.id===famRoot(x))||x;if(xr.id!==famRoot(x)||!(xr.amount>0))return `<div class="px7e px9e">${ic('bank')}<b>بانک را از واریزی اصلی عوض کنید</b></div>`;
  /* v77.3: مانده اصلی هنوز ارسال نشده (بقیه بخش‌ها ارسال‌شده) → انتخاب بانک برای همین مانده */
  /* v93.3 (خواسته صاحب اپ: «قسمت حساب‌های بانکی مثل همان حساب‌های بانک سندها باشد؛ مانده‌ها با مانده حساب‌های بانک یکی باشد؛ واریز از بانک دیگر مغازه منبع خودش را بسازد»):
     فهرست = حساب‌های نوع «بانک» با مانده خود همان حساب (bkCuBal، همان عدد کارت بانک)، هر کدام به منبع واریز خودش وصل (pxBkSrc: منبع وصل‌شده، هم‌نام، یا منبع تازه که همان لحظه ساخته می‌شود)؛
     منبع‌های قدیمی که حساب بانکی ندارند جدا زیرش می‌آیند. انتخاب هر کدام همان مسیر قبلی «بخش بانکی» است (pxPick / pxSentBk / pxPcPick با شناسه منبع). */
  /* v118.2: عدد هر بانک = قابل تخصیص (موجودی کارت بانک − واریزی‌های در صف ارسال همان بانک)؛ بخش/خانوادهٔ همین واریزی جزو صف حساب نمی‌شود چون همین کار عوضش می‌کند */
  let EX=new Set(famOf(x).map(r=>String(r.id)));const qOf=so=>so?acQue(so,EX):{t:0,n:0};
  const A=pxBkAll(q,q0),bkAv=(bk,nm)=>bk&&bkLogo(bk)?`<span class="pxua lg">${bankBadge(bk,'lg')}</span>`:pxAvT(nm),row=(o,ri,act,ex,sub0)=>{const c=o.c,so=o.s,bk=c?bkOfCu(c):acBank(so),nm=c?cuName(c):so.name,m=c?null:acSum(so),Qr=c?{t:0}:qOf(so),v=c?bkCuBal(c):m.known?Math.round(m.fin)-Qr.t:null;
    return pxRow({ri,at:` data-act="pxBkGo" data-a="${act}"${ex||''} ${c?`data-cu="${c.id}"`:`data-id="${so.id}"`}`,av:bkAv(bk,nm),nm,sub:`<span>${esc(sub0||(c?(bk&&!canon(nm).includes(canon(bk))?'بانک '+bk:'حساب بانکی مغازه'):'منبع واریز · بدون حساب بانکی'))}</span>`,
      v:`<span class="pxuv ${v==null?'z':v<0?'r':'n'}">${v==null?'<small>مانده ثبت نشده</small>':`<small>${c?'مانده بانک':Qr.t?'قابل تخصیص':'مانده منبع'}</small><b>${v<0?'−':''}${fmt(Math.abs(v))}<i>تومان</i></b>`}</span>`})};
  const lst=(L,act,ex,subF)=>{const a=L.filter(o=>o.c),b=L.filter(o=>!o.c);return (a.length?`<div class="cuLs"><div class="c6l c6lb cuL">${a.map((o,i)=>{const Q=qOf(o.s),b0=cuBal(o.c),b=Q.t?{...b0,R:(+b0.R||0)+Q.t}:b0;return cuRowH(o.c,b,i,null,{act:'pxBkGo',sw:false,cls:'px7o',at:` data-a="${act}"${ex||''} data-cu="${o.c.id}"`,note:[subF&&subF(o)||'',Q.t?'قابل تخصیص · '+toFa(Q.n)+' واریزی در صف کم شد':''].filter(Boolean).join('، ')})}).join('')}</div></div>`:'')+(b.length?pxGh('منبع‌های دیگر · بدون حساب بانکی',b.length)+`<div class="pxul">${b.map((o,i)=>row(o,i,act,ex,subF&&subF(o))).join('')}</div>`:'')};
  /* بخشی که هنوز بانک ندارد و باید یک‌جا بانک بگیرد: همان بخشی که رویش زده شده (pc) یا مانده اصلیِ ارسال‌نشده وقتی بقیه ارسال شده‌اند */
  const free=pxFreeP();
  if(free){EX=new Set([String(free.id)]);if(!A.length)return `<div class="px7e px9e">${ic('bank')}<b>${q?'بانکی با «'+esc(q0)+'» نیست':'بانکی در مغازه تعریف نشده'}</b></div>`;
    const fs=pkSrcOf(free.id),A2=fs?A.filter(o=>!(o.s&&String(o.s.id)===fs)):A;
    const cur0=fs&&!q?(so=>so?pxGh('بانک فعلی این بخش')+`<div class="pxul">${pxRow({tag:'div',cls:'cur',av:bkAv(acBank(so),so.name),nm:so.name,sub:`<span>${fmt(free.amount)} تومان</span>`,v:pxCurBt(free)})}</div>`:'')(sources.find(z=>String(z.id)===fs)):'';
    return cur0+pxGh(fs?'الان از «'+esc(srcName(fs))+'» · همه یا بخشی از بانک دیگر':'همه یا بخشی از کدام بانک؟',A2.filter(o=>o.c).length||A2.length)+lst(A2,'pxPcPick',` data-e="${free.id}"`)}
  if(sent&&!ssCan(xr))return F.some(r=>!r.sentBid)?`<div class="px7e px9e">${ic('bank')}<b>بخشی هنوز ثبت واریز نشده</b><small>اول ردیف‌های بانکی «آماده ارسال» را با کشیدن به چپ ثبت واریز کنید، بعد بانک یا مبلغ را عوض کنید</small></div>`:`<div class="px7e px9e">${ic('check')}<b>بخش‌های بانکی تأیید شده یا رسید دارند</b><small>بانک یا مبلغ قفل است</small></div>`;
  const L=pkL(xr),main=sent?'':(L[0]?L[0].src:''),B=A.filter(o=>!(o.s&&String(o.s.id)===main)&&(o.c?(!PX.dt||(o.c.txs||[]).some(t=>!t.del&&t.date===PX.dt)):pxBkDay(o.s)&&(!PX.fb||o.s.bal!=null)));
  /* بانک فعلی واریزی: بالای فهرست، با «برداشتن» (همان حذف تخصیص) */
  const mo=main&&!q?A.find(o=>o.s&&String(o.s.id)===main)||(so=>so?{c:null,s:so}:null)(sources.find(z=>String(z.id)===main)):null;
  if(mo){const c=mo.c,nm=c?cuName(c):mo.s.name,bk=c?bkOfCu(c):acBank(mo.s);out.push(pxGh('بانک فعلی این واریزی'),`<div class="pxul">${pxRow({tag:'div',cls:'cur',av:bkAv(bk,nm),nm,sub:`<span>${fmt(L[0].amount)} تومان</span>`,v:pxCurBt(xr)})}</div>`)}
  if(!B.length){out.push(`<div class="px7e px9e">${ic('bank')}<b>${q?'بانکی با «'+esc(q0)+'» نیست':'بانک دیگری در مغازه تعریف نشده'}</b></div>`);return out.join('')}
  out.push(pxGh(sent?'بخشی از مبلغ به این بانک · بقیه در بانک فعلی':mo?'تغییر بانک یا بخشی از مبلغ از بانک دیگر':'واریز از کدام بانک؟ · همه یا بخشی از مبلغ',B.filter(o=>o.c).length||B.length));
  out.push(lst(B,sent?'pxSentBk':'pxPick','',o=>{const has=!sent&&o.s&&L.find((l,i)=>i&&l.src===String(o.s.id));return has?'الان '+fmt(has.amount)+' تومان از این حساب':''}));
  return out.join('')}
/* v99.0 (خواسته صاحب اپ: «باز همه را تخصیص داد»): مبلغ بانکِ یک بخش ارسال‌نشده را می‌شود کم کرد — بخش با همان بانک a تومان می‌ماند و بقیه «مانده» (بدون بانک) می‌شود.
   قبلاً تنها راه «برداشتن» کل بانک و انتخاب دوباره با مبلغ بود. همان aPartSplit تخصیص لیست + یکی شدن مانده‌ها (famTidy)؛ جمع خانواده عوض نمی‌شود. */
function pcKeep(id,a){const x=validated().find(r=>String(r.id)===String(id)),e=x&&entries.find(z=>z.id===x.id);if(!x||!e||e.sentBid!=null||x.full||!can('split'))return null;
  a=Math.round(+a||0);const net=+x.amount||0,bk=pkSrcOf(e.id);if(!bk||!(a>0)||a>=net)return null;const rid=famRoot(x);if(!aPartSplit(x,a))return null;
  memoClear();alloc=null;famTidy(rid);saveE();saveD();memoClear();alloc=null;logA('split','کم کردن مبلغ یک بانک',fullName(x)+' | «'+srcName(bk)+'» '+fmt(a)+' | مانده بدون بانک '+fmt(net-a));return {id:e.id,rest:net-a,src:bk}}
ACT.pxKeep=d=>{pxRead();const x=validated().find(r=>String(r.id)===String(d.id)),bk=x&&pkSrcOf(x.id);if(!x||x.sentBid||!bk)return;PX.sel={k:'bk',id:bk};PX.pg=x.id;PX.keep=x.id;PX.edit=null;PX.amount=+x.amount||0;PX.typed=0;PX.step=2;pxRe(1);setTimeout(()=>{const A=$('pxA');if(A&&A.isConnected){A.focus();try{A.select()}catch(_){}}},300)};
/* همه بانک‌های قابل انتخاب: حساب‌های نوع بانک (با منبع وصل‌شده‌شان، اگر باشد) + منبع‌هایی که حساب بانکی ندارند */
function pxBkAll(q,q0){const BC=bkCus(),used=new Set(),O=[];BC.forEach(c=>{const so=c.srcId!=null?sources.find(z=>String(z.id)===String(c.srcId)&&!z.cash):null;if(so)used.add(String(so.id));if(!q||nzName(toEn(cuName(c)+' '+bkOfCu(c))).includes(q)||(so&&bkHit(so,q0)))O.push({c,s:so||null})});
  O.sort((a,b)=>bkCuBal(b.c)-bkCuBal(a.c));ownL().forEach(so=>{if(used.has(String(so.id)))return;if(BC.some(c=>c.srcId==null&&!c.srcNo&&bkSimNm(c.name)===bkSimNm(so.name)))return;if(!q||bkHit(so,q0))O.push({c:null,s:so})});return O}
/* منبع واریزِ یک حساب بانکی: همان که وصل است؛ وگرنه منبع هم‌نام؛ وگرنه یک منبع تازه به نام همان حساب ساخته و وصل می‌شود (فقط با دسترسی حساب‌های بانکی) */
function pxBkSrc(c){let so=bkSrcFor(c);
  if(!so){if(!can('src')){toast('«'+cuName(c)+'» هنوز منبع واریز ندارد؛ اولین بار مدیر باید از همین‌جا انتخابش کند',true);return null}so=bkSrcMake(c);saveS();logA('src','منبع واریز تازه از حساب بانکی',so.name)}
  if(String(c.srcId)!==String(so.id)||c.srcNo){c.srcId=so.id;c.srcAt=c.srcAt||'';delete c.srcNo;saveCu()}return so}
ACT.pxBkGo=d=>{let id=d.id;if(d.cu){const c=bkCus().find(z=>String(z.id)===String(d.cu));if(!c)return;const so=pxBkSrc(c);if(!so)return;id=so.id}const f=ACT[d.a];if(f)f({...d,k:'bk',id:String(id)})};
function pxList(){return pxTab()==='bk'?pxBkList():pxCuList()}
/* واریزی ارسال‌شده: بانک انتخاب‌شده در پنجره منابع با مبلغ خالی می‌آید (بقیه در بانک فعلی) */
ACT.pxSentBk=d=>{const x=entRow();if(!x)return;const id=famRoot(x);PX=null;closeSheet();setTimeout(()=>ACT.sentSplit({id,to:d.id}),80)};
function pxSel(){const s=PX.sel;if(!s)return null;if(s.k==='bk'){const z=sources.find(o=>String(o.id)===String(s.id));if(!z)return null;const bk=acBank(z);return {bk:z,name:z.name,av:bk?bankBadge(bk,'lg'):ic('bank'),sub:bkSub(z),bal:'',R:0}}if(s.k==='cu'){const c=PX.bz?CU().find(z=>String(z.id)===String(s.id)):pxAccount(s.id);if(!c)return null;const R=PX.bz?cuBal(c).R:-pxBalance(c).available;return {c,name:cuName(c),sub:cuSub(c),bal:R?`<b class="${R<0?'r':'b'}">${R<0?'طلب ما':'بدهی ما'} ${fmt(Math.abs(R))} تومان</b>`:'<b>حساب تسویه است</b>',R}}return {c:null,name:s.name,sub:'پرداخت‌کننده تسویه · حساب مشتری باز نمی‌شود',bal:'',R:0}}
function pxHTML(){const rest=pxRest(),who0=pxWho();
  if(PX.step===1){const tb=pxTab(),seg=pxSegOn()?pxSegHTML(tb):'';
    return `<div class="px7w s1 px9"><div class="sh-h px9h"><div><b>پرداخت از کجا؟</b><small class="shsub">${(fp=>fp?'این بخش «'+esc(who0)+'»: '+fmt(fp.amount):'مانده بانکی «'+esc(who0)+'»: '+fmt(rest))(tb==='bk'?pxFreeP():null)} تومان</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  ${seg}<div class="px7q" id="pxTop">${pxTopHTML()}</div>
  <div class="px7l" id="pxL" role="listbox">${pxList()}</div></div>`}
  /* v66.0 (خواسته صاحب اپ: «فیلدها دونه‌دونه، خودکار پر بشه و بعد مبلغ»): مسیر «از → به» خودکار پر است، بعد یک عدد بزرگ با دکمه‌های
     آماده، و فیلدهای اختیاری فقط وقتی لازم است با یک لمس باز می‌شوند */
  const S=pxSel()||{name:'',sub:'',bal:'',R:0},bkm=PX.sel&&PX.sel.k==='bk',owe=S.R<0?Math.min(rest,-S.R):0,a=+PX.amount||0,M=PX.more||{},x=entRow(),pgm=PX.pg!=null,L0=bkm&&x&&!pgm?pkL(x)[0]:null,pgS=pgm?pkSrcOf(PX.pg):'';
  const limit=(!PX.bz&&S.c)?owe:rest,half=limit>1?Math.round(limit/2):0,chip=(v,t)=>v>0?`<button type="button" class="${a===v?'on':''}" data-act="pxAmt" data-v="${v}">${t} · ${fmt(v)}</button>`:'';
  const opt=[['tn','شماره پیگیری','list'],['img','رسید','cam'],['note','یادداشت','edit']].filter(o=>!bkm);
  const fld={tn:`<div class="ef px8f"><label for="pxT">شماره پیگیری</label><input id="pxT" class="ltr" inputmode="numeric" autocomplete="off" value="${esc(PX.tn)}"></div>`,
    img:`<div class="ef px8f"><label>رسید</label><div class="stimg${PX.imgD?' on':''}">${PX.imgD?`<img src="${PX.imgD}" alt="">`:`<i>${ic('cam')}</i>`}<span>${PX.imgD?'تغییر رسید':'عکس رسید'}</span>${phPair(null,{cls:'sm',attr:'data-pxf="1"',multi:false})}</div></div>`,
    note:`<div class="ef px8f"><label for="pxN">یادداشت</label><input id="pxN" autocomplete="off" value="${esc(PX.note)}"></div>`};
  /* v69.8 (خواسته صاحب اپ: «طراحی تخصیص درست‌تر و راحت‌تر»): یک کارت مسیر فشرده (از → به، زدن = تغییر)، مبلغ بزرگ وسط با
     دکمه‌های آماده زیرش، فیلدهای اختیاری کوچک، و دکمه ثبت که همیشه پایین پنجره دیده می‌شود. بدون متن راهنمای اضافه. */
  const kp=PX.keep!=null,ttl=kp?'مبلغ این بانک':bkm?(PX.edit!=null?'ویرایش بخش بانکی':'تخصیص به بانک'):PX.bz?'تسویه از مشتری':'تسویه از مشتری',
    main=pgm?srcName(pgS):bkm&&L0&&L0.src?srcName(L0.src):'',toSub=kp?'بقیه «مانده» می‌شود · بدون بانک':bkm?(main?'بقیه در «'+esc(main)+'»':'بقیه بدون بانک می‌ماند'):'مانده بانکی '+fmt(rest);
  return `<div class="px7w s2 px10"><div class="sh-h"><div><b>${ttl}</b><small class="shsub">${esc(who0)} · ${pgm?'این بخش':'مانده بانکی'} ${fmt(rest)} تومان</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <button type="button" class="pxr" data-act="pxBack" aria-label="تغییر ${bkm?'بانک':'پرداخت‌کننده'}">
    <span class="pxr1"><span class="py7a${bkm?' bk':''}">${bkm?S.av:esc(userInit(S.name||'؟'))}</span><span class="tx"><small>${bkm?'از بانک':'پرداخت‌کننده'}</small><b>${esc(S.name)}</b>${!bkm&&S.bal?`<em>${S.bal}</em>`:''}</span></span>
    <span class="pxra" aria-hidden="true">${ic('back').replace('class="i"','class="i flip"')}</span>
    <span class="pxr1 to"><span class="tx"><small>به</small><b>${esc(who0)}</b><em>${toSub}</em></span></span>
    <span class="pxrc">تغییر</span></button>
  <div class="pxam"><label class="pxin"><input id="pxA" class="ltr" inputmode="numeric" autocomplete="off" enterkeyhint="done" placeholder="۰" aria-label="مبلغ" value="${a?a.toLocaleString('en-US'):''}"><i>تومان</i></label>
    <div class="px8l" id="pxAv"></div>
    <div class="px7qa px8q pxch">${kp?'':chip(limit,limit<rest?'طلب آزاد':'همه')}${half&&half!==rest?chip(half,'نصف'):''}${owe&&owe!==limit&&owe!==half?chip(owe,'به اندازه طلب ما'):''}</div></div>
  ${opt.length?`<div class="px8m pxop">${opt.map(([k,t,i])=>M[k]?'':`<button type="button" data-act="pxMore" data-f="${k}">${ic(i)}<span>${t}</span></button>`).join('')}</div><div class="px8fs">${opt.filter(([k])=>M[k]).map(([k])=>fld[k]).join('')}</div>`:''}
  <div id="trForm" class="trLiveBox"></div><div class="pxgo"><button class="xgo" data-act="pxSave">${ic('check')} ${kp?'ثبت مبلغ':bkm?(PX.edit!=null?'ذخیره':'ثبت تخصیص'):PX.bz?'افزودن تسویه':'ثبت تسویه'}</button></div></div>`}
function pxRead(){const g=id=>{const el=$(id);return el?el.value:undefined};if(g('pxQ')!==undefined)PX.q=g('pxQ');if(g('pxA')!==undefined)PX.amount=num(g('pxA'));if(g('pxT')!==undefined)PX.tn=toEn(g('pxT')).trim();if(g('pxN')!==undefined)PX.note=clean(g('pxN'))}
function pxAv(){const A=$('pxA'),h=$('pxAv');if(!A||!h)return;const a=num(A.value),r=pxRest(),bk=PX.sel&&PX.sel.k==='bk'&&sources.find(z=>String(z.id)===String(PX.sel.id)),f=bk?srcBal(bk):null;
  const pgm=PX.pg!=null,kp=PX.keep!=null,ed=PX.edit!=null,x0=bk&&!pgm?entRow():null,m0=x0?pkL(x0)[0]:null,ms=m0?m0.src:'',cu=ed?pkCur():0;
  /* v99.0: زیر مبلغ روشن گفته می‌شود بقیه کجا می‌ماند — «مانده بدون بانک» یا «در بانک فعلی»؛ و وقتی همه مبلغ می‌رود هم همین را می‌گوید */
  let tx='مانده بانکی بعد از این',v=r-a;
  if(bk){const inB=n=>'در «'+esc(srcName(n))+'» می‌ماند';
    if(kp)tx=a===r?'مبلغ همان است':'مانده بدون بانک';
    else if(pgm){const ps=pkSrcOf(PX.pg);tx=a===r?'همه این بخش از همین بانک · چیزی نمی‌ماند':ps?inB(ps):'مانده بدون بانک'}
    else if(ed&&ms){const fre=x0?pkFree(pkL(x0)):0,need=a-cu;if(a===cu)tx='مبلغ همان است';else if(need<=fre){tx='مانده بدون بانک';v=fre-need}else{tx=inB(ms);v=m0.amount-(need-fre)}}
    else tx=a===r?'همه مبلغ از همین بانک · چیزی نمی‌ماند':ms?inB(ms):'مانده بدون بانک'}
  /* v118.2: زیر مبلغ، حساب بانک هم روشن است: موجودی کارت بانک − واریزی‌های در صف ارسال همین بانک (بدون بخشی که همین کار عوضش می‌کند) = قابل تخصیص، و بعد از این واریزی */
  const sg=v=>(v<0?'−':'')+fmt(Math.abs(v)),Q=bk&&f!=null?acQue(bk,new Set([PX.keep,PX.pg,PX.edit].filter(z=>z!=null).map(String))):null,F=Q?f-Q.t:0;
  const bq=Q?`<div class="pxbq"><small>موجودی «${esc(bk.name)}» <b>${sg(f)}</b>${Q.t?`، در صف ارسال همین بانک ${toFa(Q.n)} واریزی <b class="q">−${fmt(Q.t)}</b>`:'، واریزی دیگری در صف این بانک نیست'}</small><div class="pxbq3"><span><small>قابل تخصیص الان</small><b class="${F<0?'n':''}">${sg(F)}</b></span><span class="af${F-a<0?' ng':''}"><small>${kp||pgm?'بعد از این بخش':'بعد از این واریزی'}</small><b>${sg(F-a)}</b></span></div></div>`:'';
  // v137.9 خواسته صاحب اپ، فهرست و مانده روی هر تغییر مبلغ قبل از ثبت به روز می‌شوند.
  if(!PX.bz&&['manual','cu'].includes(PX.sel?.k)){
    const payer=pxSel(),manual=PX.sel.k==='manual';
    trLiveUpdate($('trForm'),payer&&(manual||a<=-payer.R)?trLiveHTML(entRow(),a,r,payer.name,manual,true):'')
  }
  if(!PX.bz&&PX.sel?.k==='cu'){
    const free=-(pxSel()?.R||0);
    if(a>free){h.textContent='بیشتر از طلب آزاد مشتری ('+fmt(free)+' تومان)';h.className='px8l bad';return}
  }
  h.innerHTML=(!a?'':a>r?`<span>بیشتر از ${pgm?'این بخش':'مانده بانکی'} (${fmt(r)})</span>`:`<span>${tx}${/چیزی نمی‌ماند|همان است/.test(tx)?'':` <b>${fmt(v)}</b>`}</span>`)+bq;h.className='px8l'+(a>r?' bad':a?' ok':'')+(bq?' hbq':'');
  document.querySelectorAll('#sheet .px8q button').forEach(b=>b.classList.toggle('on',+b.dataset.v===a))}
// v137.8 خواسته صاحب اپ، رسید و پیگیری در فرم قدیمی به هر ترتیبی باز شوند.
ACT.pxMore=d=>{pxRead();(PX.more=PX.more||{})[d.f]=1;$('sheet').innerHTML=pxHTML();pxBind(true);const field=d.f==='img'?'[data-pxf]':d.f==='tn'?'#pxT':'#pxN';
  const f=$('sheet').querySelector(field)?.closest('.px8f');if(f){if(!RM()&&f.animate)f.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.9,.25,1)'});const i=f.querySelector('input:not([type=file])');if(i)i.focus();else{const fi=f.querySelector('input[type=file]');if(fi)fi.click()}}};
// v137.7 خواسته صاحب اپ، در جستجو گاهی WebKit بعد از لمس روی ردیف دستی کلیک نمی‌فرستد.
function pxManualTouch(list,selector='[data-act="pxManual"],[data-act="ckNm"],[data-act="pxPick"][data-k="cu"],[data-act="pxBkGo"]'){
  if(list._manualTouch)return;
  list._manualTouch=true;
  let press;
  list.addEventListener('touchstart',ev=>{
    // v137.9 خواسته صاحب اپ، لمس مشتری در جستجو هم مثل انتخاب دستی بدون جا افتادن کلیک
    // نمونهٔ ۱۳۸٫۶، خواسته صاحب اپ، لمس بانک در WebKit مثل انتخاب مشتری فقط یک بار انجام شود.
    const row=ev.target.closest(selector),t=ev.touches[0];
    press=row&&ev.touches.length===1?{row,id:t.identifier,x:t.clientX,y:t.clientY,top:list.scrollTop}:null
  },{passive:true});
  list.addEventListener('touchmove',ev=>{
    const t=ev.touches[0];
    if(press&&(ev.touches.length!==1||Math.hypot(t.clientX-press.x,t.clientY-press.y)>10))press=null
  },{passive:true});
  list.addEventListener('touchcancel',()=>{press=null});
  list.addEventListener('touchend',ev=>{
    const start=press,t=ev.changedTouches[0];press=null;
    if(!start||!t||t.identifier!==start.id||ev.touches.length||start.top!==list.scrollTop||
      !start.row.isConnected||Math.hypot(t.clientX-start.x,t.clientY-start.y)>10||
      !start.row.contains(document.elementFromPoint(t.clientX,t.clientY)))return;
    if(ev.cancelable)ev.preventDefault();
    start.row.click()
  },{passive:false})
}
function pxBind(still){const W=$('sheet').querySelector('.px7w');if(W&&!still&&!RM()&&W.animate)W.animate([{opacity:0,transform:`translateX(${PX.dir*-18}px)`},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.9,.25,1)'});
  if(PX.step===1){if(W&&!still&&!RM()){W.classList.add('in');setTimeout(()=>W.classList.remove('in'),700)}pxBindQ();const L=$('pxL');if(L)pxManualTouch(L);if(L)L.onpointerdown=e=>{if(e.target.closest('.px7o'))e.preventDefault()};return}
  const A=$('pxA');if(A){A.oninput=()=>{const v=num(A.value);A.value=v?v.toLocaleString('en-US'):'';PX.amount=v;PX.typed=1;pxAv()};A.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();A.blur()}};pxAv();if(!PX.amount&&!still)setTimeout(()=>{if(A.isConnected)A.focus()},280)}
  // v137.8 خواسته صاحب اپ، رسید دیررس به فرم یا پرداخت‌کنندهٔ بعدی منتقل نشود.
  const panel=PX,sel=PX.sel;
  document.querySelectorAll('#sheet input[data-pxf]').forEach(F=>{F.onchange=async e=>{
    const f=e.target.files?.[0];e.target.value='';
    if(!f||panel!==PX||panel.sel!==sel||panel.busy||panel.loading)return;
    panel.loading=1;
    try{
      const data=await shrink(f);
      if(panel!==PX||panel.sel!==sel||panel.step!==2||!$('pxA'))return;
      panel.imgD=data;pxRead();panel.more.img=1;$('sheet').innerHTML=pxHTML();pxBind(true)
    }catch(z){if(panel===PX&&panel.sel===sel)toast('این عکس خوانده نشد',true)}
    finally{panel.loading=0}
  }})}
function pxBindQ(){const Q=$('pxQ');if(!Q)return;const W=Q.closest('.px9');if(W&&!W._pd){W._pd=1;W.addEventListener('pointerdown',e=>{if(document.activeElement===Q&&e.target.closest('.px9seg button,.pxfr button,.cufbtn,.x,.fdate button'))e.preventDefault()})}Q.oninput=()=>{PX.q=Q.value;const x=Q.parentNode.querySelector('.x');if(x)x.classList.toggle('hide',!PX.q);PX.lim=40;liteType(Q,()=>{const L=$('pxL');if(L&&L.isConnected&&PX){const y=LITE.on?0:L.scrollTop;L.innerHTML=pxList();if(typeof phPaint==='function')phPaint(L);L.scrollTop=y}},100)};Q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!PX.bz&&pxTab()==='cu'){clearTimeout(Q._t);liteDone();pxListRe();const hits=document.querySelectorAll('#pxL [data-k="cu"]');if(hits.length!==1||hits[0].dataset.act!=='pxPick')return;hits[0].click();return}
    const b=document.querySelector('#pxL .px7o');if(b)b.click()}}}
function pxRe(dir){PX.dir=dir==null?1:dir;$('sheet').innerHTML=pxHTML();pxBind()}
ACT.pxPick=d=>{pxRead();if(d.k==='bk'){PX.keep=null;PX.sel={k:'bk',id:d.id};const x=entRow(),L=x?pkL(x):[],has=L.find((l,i)=>i&&l.src===String(d.id));if(has&&PX.edit==null)PX.edit=has.id;/* v78.1 (خواسته صاحب اپ: «در تخصیص مبالغ دیفالت مبلغ مورد نظر باشه»): بانک تازه = کل مانده بانکی از پیش نوشته شده */PX.amount=PX.edit!=null?pkCur():Math.min(pxRest(),+PX.amount||pxRest())||0;PX.step=2;pxRe(1);return}
  if(d.k==='cu')PX.sel={k:'cu',id:d.id};else if(d.k==='mem'){const p=PXM[+d.id];if(!p)return;const c=cuFindBy({name:p.name,phone:p.phone});PX.sel=c?{k:'cu',id:c.id}:{k:'mem',name:p.name,phone:p.phone||'',nid:p.nid||''}}
  else PX.sel={k:'new',name:clean(PX.q)};
  const S=pxSel(),r=pxRest();
  if(!PX.bz&&PX.sel.k==='cu'){
    if(!S||S.R>=0||!pxCuOk()){PX.sel=null;pxListRe();return toast('حساب یا مبلغ آزاد را دوباره بررسی کنید',true)}
    PX.amount=Math.min(-S.R,r);PX.typed=0
  }
  if(!PX.amount)PX.amount=S&&S.R<0?Math.min(r,-S.R):r;PX.step=2;pxRe(1)};
ACT.pxBack=()=>{pxRead();PX.step=1;
  // v137.8 خواسته صاحب اپ، با تغییر طرف دستی، اطلاعات رسید و مبلغ برای حساب بعدی نماند.
  if(PX.sel?.k==='manual')Object.assign(PX,{sel:null,amount:0,tn:'',note:'',imgD:'',typed:0,more:{}});
  if(PX.keep!=null){PX.typed=0;PX.keep=null}if(PX.sel&&PX.sel.k==='bk'){PX.tab='bk';PX.edit=null;PX.pg=null}pxRe(-1);setTimeout(()=>{const q=$('pxQ');if(q)q.focus()},260)};
ACT.pxAmt=d=>{const A=$('pxA');if(!A)return;PX.typed=1;PX.amount=+d.v;A.value=(+d.v).toLocaleString('en-US');pxAv();const h=A.closest('.px8i');if(h&&!RM()&&h.animate)h.animate([{transform:'scale(1.03)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.9,.25,1)'})};
// v137.8 خواسته صاحب اپ، پرداخت دستی فقط روی سند اصلی ثبت شود.
ACT.pxSave=async d=>{if(!PX||PX.step!==2||PX.busy||wdBlock([entId]))return;if(PX.loading)return toast('تا آماده شدن رسید صبر کنید',true);pxRead();const a=Math.round(PX.amount||0),r=pxRest(),s=PX.sel;if(!s){PX.step=1;pxRe(-1);return}if(!a){toast('مبلغ را وارد کنید',true);$('pxA').focus();return}if(a>r){toast('بیشتر از '+(PX.pg!=null?'این بخش':'مانده بانکی')+' ('+fmt(r)+') است',true);$('pxA').focus();return}
  // v137.9 خواسته صاحب اپ، دکمهٔ ثبت عادی تأیید حواله نیست.
  const approved=d?.review===PX&&dpOkCan();
  if(s.k==='manual')return pxManualSave(PX,s,a,approved);
  if(s.k==='bk'){const x=entRow();if(!x)return;if(PX.keep!=null){const kid=PX.keep;if(a===r){PX=null;closeSheet();return}PX=null;closeSheet();const R=pcKeep(kid,a);if(!R){toast('این تغییر ممکن نیست؛ این بخش همین الان عوض شد',true);return}pyFlash=R.id;pyRe();toast('«'+srcName(R.src)+'» '+fmt(a)+' تومان شد · '+fmt(R.rest)+' مانده بدون بانک');setTimeout(()=>{pyFlash=null},1600);return}
    if(PX.pg!=null){const pg=PX.pg;PX=null;closeSheet();const R=pcGive(pg,s.id,a);if(!R){toast('این تغییر ممکن نیست؛ این بخش همین الان عوض شد یا مبلغ بیشتر است',true);return}pyFlash=R.id;pyRe();toast(R.rest?fmt(a)+' تومان از «'+srcName(s.id)+'» · '+fmt(R.rest)+(R.cur?' در «'+srcName(R.cur)+'» ماند':' مانده بدون بانک'):'«'+srcName(s.id)+'» برای '+fmt(a)+' تومان انتخاب شد');setTimeout(()=>{pyFlash=null},1600);return}const ed=PX.edit;PX=null;closeSheet();if(!pkSave(x,s.id,a,ed))toast('این تغییر ممکن نیست؛ یکی از بخش‌ها ارسال شده یا مبلغ بیشتر است',true);return}
  if(PX.bz){const S=pxSel();bz.d.settles=(bz.d.settles||[]).concat([{name:S.name,phone:s.phone||(S.c&&S.c.phone)||'',cuId:S.c?S.c.id:'',amount:a,tn:PX.tn,note:PX.note,imgD:PX.imgD||'',inv:''}]);PX=null;closeSheet();bzStlRe();toast('تسویه اضافه شد · با ثبت واریزی سندش صادر می‌شود');return}
  const x=entRow(),e=x&&entries.find(z=>z.id===x.id);if(!e)return;if(PX.busy)return;
  const panel=PX,input=$('pxA'),photo=PX.imgD,{note,tn}=PX,source=JSON.stringify(e);
  const allowed=()=>panel===PX&&cur==='ent'&&entRow()?.id===x.id&&JSON.stringify(e)===source&&panel.note===note&&panel.tn===tn&&panel.step===2&&panel.sel===s&&$('pxA')===input&&input.isConnected&&panel.amount===a&&panel.imgD===photo&&pyAddOk(entRow())&&a>0&&Number.isSafeInteger(a)&&a<=pxRest()&&(s.k==='cu'?a<=(pxSel()?.R||0)*-1:!cuFindBy(s));
  if(!allowed())return toast('دسترسی، ماندهٔ آزاد مشتری یا مبلغ واریزی را بررسی کنید',true);
  PX.busy=1;
  let K=[],used=false;try{if(PX.imgD){const k=newImgKey('stl:'+e.id+'.'+Date.now());if(await imgPut(k,PX.imgD))K=[k];else return toast('حافظه پر است؛ عکس ذخیره نشد',true)}
    if(PX===panel&&input.isConnected)pxRead();
    if(!allowed()||wdBlock([x.id])||entries.find(z=>z.id===x.id)!==e)return toast('اطلاعات واریزی تغییر کرد. دوباره بررسی کنید',true);
    const c=s.k==='cu'?pxAccount(s.id):pyOf({name:s.name,phone:s.phone});if(!c){toast('حساب پیدا نشد',true);return}
    if(pxPcMove(x,a))memoClear();const R=payDocMake(e,c,a,{tn:PX.tn,note:PX.note,imgs:K,st:approved&&dpOkCan()?'ok':'wait'});used=true;e.updatedAt=ns();e.updatedBy=who();saveE();
    logA('edit','تسویه از مشتری (سند)',fullName(e)+' ← '+cuName(c)+' | '+fmt(a)+' تومان | '+invTitle(R.t));pyFlash=R.z?R.z.id:null;PX=null;closeSheet();pyRe();
    setTimeout(()=>{pyFlash=null},1400);const el=$('py7');if(el&&!RM())try{el.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(_){}
    toast(invTitle(R.t)+' در حساب «'+cuName(c)+'» ثبت شد','','دیدن سند',()=>invOpen(c.id,R.t.id))}finally{panel.busy=0;if(!used&&K.length)imgDel(K[0])}};

/* v77.1 (خواسته صاحب اپ): کپی متنی هر تخصیص جدا با مبلغ خودش — بخش بانکی: مشخصات حساب مشتری + مبلغ همان بخش + بانک مبدأ؛
   تسویه از مشتری: پرداخت‌کننده، گیرنده، شبا، مبلغ همان تسویه، سند و پیگیری */
ACT.pyCp=d=>{const e=validated().find(z=>String(z.id)===String(d.e))||entries.find(z=>String(z.id)===String(d.e));if(!e)return;
  if(d.k==='b'){const r=validated().find(z=>String(z.id)===String(d.id))||entries.find(z=>String(z.id)===String(d.id));if(!r)return;const q=r.sentBid?entBI(r):null,am=q&&q.it.amount!=null?+q.it.amount:+r.amount||0,s=famSrc(r,allocMap());
    const base=entTxt({...e,...r,name:e.name,iban:r.iban||e.iban,card:r.card||e.card,holder:r.holder||e.holder,code:r.code||e.code,payDate:r.payDate||e.payDate,amount:am});
    cpOut(base+(s&&s.name?'\nاز حساب: '+s.name:'')+(q&&q.it.tn?'\nپیگیری: '+Mo(toEn(q.it.tn)):''),'بخش '+fmt(am)+' تومان کپی شد');return}
  const S=(entries.find(z=>z.id===e.id)||e).settles||[],z=S[+d.i];if(!z)return;
  const dt=z.byInv&&(()=>{const c=custs.find(q=>String(q.id)===String(z.byInv.cu)),t=c&&(c.txs||[]).find(q=>String(q.id)===String(z.byInv.tx)&&!q.del);return t?invTitle(t):''})();
  return pyCopyPayment(e,z,dt)};
// v138.5 خواسته صاحب اپ، اطلاعات کپی برای حوالهٔ سند و تسویهٔ فهرست با یک قالب.
function pyCopyPayment(e,z,dt){
  return cpOut('پرداخت از: '+Bo(z.name||'—')+'\nبه: '+Bo(accName(e))+'\nمبلغ: '+Bo(N(z.amount)+' تومان')+(e.iban?'\nشبا: '+Mo(ibanSp(e.iban)):'')+(e.card?'\nکارت: '+Mo(e.card):'')+(dt?'\nسند: '+dt:'')+(z.tn?'\nپیگیری: '+Mo(toEn(z.tn)):'')+(z.st==='wait'?'\nوضعیت: در انتظار تأیید':''),'تسویه '+fmt(z.amount)+' تومان کپی شد')}


/* v77.8 (خواسته صاحب اپ): «کپی و ارسال» در جزئیات واریزی — متن همین بخش کپی و همین بخش ارسال می‌شود (بدون رفتن به لیست واریز) */
ACT.pyCpSend=async d=>{const r=entries.find(z=>String(z.id)===String(d.id));if(!r||!can('track'))return;await ACT.pyCp({...d,k:'b'});
  const q=bkSend(r);if(!q){toast('اول بانک این بخش را انتخاب کنید',true);return}pyRe();toast('کپی شد و این بخش برای واریز ارسال شد ✓')};
