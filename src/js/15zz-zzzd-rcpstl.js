/* ---- v110.6 حواله‌ی بانکیِ رسیددار = تسویه‌ی خودِ واریزی ----
   صاحب اپ (سند ۲۸۷۷: خرید ۱٬۰۳۰ م، حواله ۵۰ م از بانک مهر با عکس رسید، واریزی ۹۸۰ م): «باید سندهای تسویه که رسید دارد بخورد» → «تسویه خود واریزی شود».
   پیش از این، حواله‌ای که در خودِ سند فروشنده به او پرداخت می‌شد بدهی سند را کم می‌کرد و wdFit واریزی را کوچک می‌کرد (۱٬۰۳۰ → ۹۸۰)؛
   حالا وقتی آن حواله از یک حساب بانکیِ مغازه است و عکس رسید دارد و سند واریزیِ ارسال‌نشده‌ای دارد:
     ۱) ردیف حواله از سند فروشنده برداشته می‌شود (آینه‌اش در حساب بانک هم با ویرایش سند برداشته می‌شود)،
     ۲) واریزی به اندازه همان حواله بزرگ می‌شود (wdAdj؛ مبلغ کل واریزی همان بدهی سند می‌ماند)،
     ۳) در حساب همان بانک یک سند «پرداخت به واریزی» (m:'dep') با همان رسید و پیگیری ساخته می‌شود (payDocMake) → تسویهٔ تأییدشده روی واریزی (byInv)،
        مثل هر واریزی دیگری که از حساب بانکی پرداخت شده (v87.1/v93.3): در صفحه واریزی «بانک»، در لیست واریز زیر «پرداخت از حساب‌های بانکی · مهر».
   حساب‌ها همان است: بانک همان ۵۰ م کمتر، فروشنده همان ۹۸۰ م طلب (ردیف «واریز» سند با wdSync)، به لیست بانک فقط ۹۸۰ م می‌رود.
   خودکار بعد از ثبت/ویرایش سند (svCommit)؛ برای سندهای قبلی دکمه روی کارت «حساب سند» صفحه واریزی (ACT.rsGo). حواله بی‌رسید مثل قبل می‌ماند. */
/* v114.5 (صاحب اپ، همان سند ۲۸۷۷: «حواله به حساب «مولایی تهران دلار» ۹۸۰ م» ردیف پرداخت سند شد و واریزی ۵۰ م ماند — «واریزی‌ها و حواله‌ها از بانک،
   همه و همه باید در «پرداخت این واریزی» بخورد و این اشتباه دوباره پیش نیاید»): هر پرداختِ بیرونیِ سندی که واریزیِ ارسال‌نشده دارد تسویهٔ خود واریزی می‌شود:
   حواله از حساب بانکی مغازه (با رسید یا بی‌رسید؛ تأییدشده، چون پول از بانک رفته) و حواله از حساب مشتری دیگر (m:'cust'؛ اگر حواله هنوز «در انتظار تأیید» بود
   تسویه هم در انتظار می‌ماند). wdFit در svCommit برای این سندها اجرا نمی‌شود (rsWill) تا واریزی پیش از تبدیل کوچک یا حذف نشود */
function rsBk(p,c0){if(!p||!(pAmt(p)<0))return null;const c=p.cuId!=null&&custs.find(z=>!z.del&&!z.sys&&String(z.id)===String(p.cuId));if(!c||(c0&&String(c.id)===String(c0.id)))return null;
  if(p.m==='hav')return p.bk&&c.grp==='بانک'?c:null;if(p.m==='cust')return c;return null}
// v137.9 خواسته صاحب اپ، ساخت سند به تنهایی تأیید حواله نیست
const rsSt=(p,bk)=>bk.grp==='بانک'||p.m==='hav'||p.okAt?'ok':'wait';
function rsDep(c,t){return entries.filter(e=>!e.del&&e.splitOf==null&&e.wd&&String(e.wd.cu)===String(c.id)&&String(e.wd.no)===String(t.no)&&e.sentBid==null&&!e.closed)
  .sort((a,b)=>(+b.amount||0)-(+a.amount||0))[0]||null}
function rsCands(c,t){if(!c||!t||t.del||c.grp==='بانک'||t.lk||t.bd||t.pd||t.bl)return [];return (t.pays||[]).map((p,i)=>({p,i,bk:rsBk(p,c)})).filter(o=>o.bk)}
const rsWill=(c,t)=>{try{return !window.__docMk&&!!rsCands(c,t).length&&!!rsDep(c,t)}catch(_){return false}};
const rsSig=p=>[p.m,Math.round(pAmt(p)),String(p.cuId),((p.imgs&&p.imgs.length?p.imgs:[p.img])||[]).join(','),p.tn||''].join('|');
function rsConv(cuId,tid,quiet){try{if(!can('edit')&&!can('debt'))return 0;const c=custs.find(z=>!z.del&&String(z.id)===String(cuId));if(!c)return 0;
    const t=(c.txs||[]).find(x=>!x.del&&String(x.id)===String(tid));if(!t)return 0;const C=rsCands(c,t);if(!C.length)return 0;const e0=rsDep(c,t);if(!e0)return 0;
    const S=new Set(C.map(o=>rsSig(o.p)));let gone=0;
    const R=docMake(c,s=>{Object.assign(s,invSv(c,t));s.edit={tx:t.id,no:t.no};const n0=(s.pays||[]).length;s.pays=(s.pays||[]).filter(q=>!S.has(rsSig(q)));gone=n0-s.pays.length});
    if(!R||!gone)return 0;let n=0,sum=0;
    for(const {p,bk} of C){const e=entries.find(z=>z.id===e0.id);if(!e)break;const a=-Math.round(pAmt(p));if(!(a>0))continue;
      /* v110.8: همان حواله یک بار تسویه می‌شود (گوشی دیگری با داده کهنه آن را دوباره پیدا کند فقط ردیف از سند برداشته می‌شود) */
      const k=rsSig(p),dup=(e.settles||[]).some(z=>z&&!z.del&&z.rsk===k);
      /* واریزی فقط تا جای خالی بدهی سند بزرگ می‌شود (مانده سند بدون ردیف‌های «واریز» − جمع واریزی‌های همین سند) */
      {const tt=(c.txs||[]).find(x=>!x.del&&String(x.id)===String(R.t.id))||R.t,gap=Math.round(txD({...tt,pays:(tt.pays||[]).filter(q=>q.m!=='wd')}).r||0)
        -entries.filter(z=>!z.del&&z.splitOf==null&&z.wd&&String(z.wd.cu)===String(c.id)&&String(z.wd.no)===String(tt.no)).reduce((s2,z)=>s2+wdFamAmt(z),0);
        const g=Math.min(a,Math.max(0,gap));if(g>0)wdAdj(e,g)}
      if(dup)continue;const im=(p.imgs&&p.imgs.length?p.imgs:[p.img]).filter(Boolean);
      const r=payDocMake(e,bk,a,{tn:p.tn||'',imgs:im,note:'حواله '+(cuName(bk)||'بانک')+' · '+invTitle(R.t),st:rsSt(p,bk)});if(r&&r.z)r.z.rsk=k;n++;sum+=a}
    memoClear();saveE();saveCu();
    if(n){logA('stl','حواله = تسویه واریزی',cuName(c)+' | '+invTitle(R.t)+' | '+fmt(sum)+' تومان',{cu:c.id,tx:R.t.id,ids:[e0.id]});
      if(!quiet)toast('حواله '+fmt(sum)+' تومان، تسویهٔ واریزی شد · به بانک '+fmt(Math.max(0,depNet(entries.find(z=>z.id===e0.id)||e0)))+' تومان می‌رود')}
    return n}catch(err){console.warn('rsConv',err);return 0}}
/* بعد از ثبت هر سند (نه سندهای خودکار): اگر حواله رسیددار دارد، همان لحظه تسویه واریزی شود */
function rsAfter(c,t){if(window.__docMk||!c||!t)return;try{if(!rsCands(c,t).length||!rsDep(c,t))return}catch(_){return}
  const cu=c.id,no=t.no;setTimeout(()=>{const cc=custs.find(z=>String(z.id)===String(cu)),tt=cc&&(cc.txs||[]).find(x=>!x.del&&x.type==='inv'&&String(x.no)===String(no));if(!tt)return;
    if(rsConv(cu,tt.id)){if(cur==='inv'&&typeof invV!=='undefined'&&invV&&String(invV.cu)===String(cu)){const nt=(cc.txs||[]).find(x=>!x.del&&x.type==='inv'&&String(x.no)===String(no));if(nt)invV={cu,tx:nt.id}}render()}},60)}
/* کارت «حساب سند» صفحه واریزی: سند قبلی که حواله رسیددار دارد */
ACT.rsGo=d=>{const n=rsConv(d.cu,d.tx);if(!n){toast('حواله یا واریزیِ ارسال‌نشده‌ای برای این سند نبود',true);return}render()};
