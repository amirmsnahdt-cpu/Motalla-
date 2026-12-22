/* ============ v121.1 تأیید «حواله به مشتری» در خود سند ============
   صاحب اپ (عکس صفحه واریزی با «حسین شفاهی · در انتظار تأیید»): «در قسمت سند وقتی به مشتری واریز می‌شود باید بشود تأیید زد که دوباره این‌جا تأیید نخواهد».
   (۱) هنگام ثبت: در دستگاه «حواله به مشتری / حواله از مشتری» بعد از انتخاب شخص، روی کاغذ دستگاه کلید «رسید را دیدم · تأیید» (CK.okr) — ردیف‌های
       ساخته‌شده p.okAt/okBy می‌گیرند؛ ckDepApply تسویه تازه واریزی را همان‌جا «تأیید شده» می‌سازد و حواله مشتری به مشتری (m:'cust') دیگر wt نمی‌گیرد (cwMark).
   (۲) بعد از ثبت: ردیف «حواله به واریزی» در سند (باز یا ثبت‌شده) نوار زرد «در انتظار تأیید · زدن = تأیید رسیدن حواله» دارد (dpOkH، مثل حواله مشتری به مشتری v104.2)؛
       زدنش (ACT.dpOk) تسویه همان واریزی را تأیید می‌کند (st:'ok'، همان کار «تأیید» صفحه واریزی) و بعد سبز «تأیید شد · نام» می‌شود.
   مجوز: مثل cwOk — ویرایش یا حساب‌ها (edit / debt). */
const dpOkCan=()=>can('edit')||can('debt');
/* تسویه همین ردیف روی واریزی: با stlId، یا (سند ثبت‌شده) byInv همین سند */
function dpStl(p,txId){const e=depEnt(p);if(!e)return {e:null,z:null};const S=e.settles||[];
  const z=(p.stlId!=null&&S.find(s=>s.id===p.stlId))||(txId!=null&&S.find(s=>s.byInv&&String(s.byInv.tx)===String(txId)&&Math.abs((+s.amount||0)-Math.abs(pAmt(p)))<1))||null;return {e,z}}
// v133.8 خواسته صاحب اپ، نوار تکراری تأیید حذف شد. pyOkP همین فرمان را صدا می‌زند.
ACT.dpOk=d=>{if(!dpOkCan()){toast('اجازه تأیید ندارید؛ از مدیر بخواهید',true);return}const k=String(d.k||'');let p=null,c=null,t=null;
  if(k[0]==='s'){p=sv&&sv.pays[+k.slice(1)];c=typeof svCu==='function'?svCu():null}
  else if(k[0]==='v'){const [tx,pi]=k.slice(1).split('.');c=custs.find(z=>String(z.id)===String(d.cu));t=c&&(c.txs||[]).find(z=>String(z.id)===String(tx)&&!z.del);p=t&&(t.pays||[])[+pi]}
  if(!p||p.m!=='dep'){toast('این ردیف پیدا نشد',true);return}const {e,z}=dpStl(p,t?t.id:(sv&&sv.edit&&sv.edit.tx));if(!e){toast('واریزی این حواله پیدا نشد',true);return}
  // v137.9 خواسته صاحب اپ، تأیید ردیف موجود به هر دو طرف و تأیید مبلغ تازه فقط به همان پیش‌نویس تعلق دارد.
  if(z&&pAmt(p)===+z.amount&&(!sv||t||!svConflict(c))){
    const ref={e:e.id,sid:z.id,amount:z.amount};
    if(t)return trConfirmPair(ref);
    const pair=trPair(ref);
    if(!pair||pair.t?.id!==sv?.edit?.tx)return trChanged()
  }
  if(t||!sv||!cuSeen(c)||svConflict(c))return trChanged();
  const doc=sv,sig=JSON.stringify(p);
  trAsk(fullName(e),pAmt(p),Math.max(0,depNet(e)+(z?+z.amount:0)-pAmt(p)),xrPh(p),()=>{
    if(!dpOkCan()||doc!==sv||sv.pays[+k.slice(1)]!==p||JSON.stringify(p)!==sig||svConflict(c))return trChanged();
    trStamp(p,ns(),who());p.confirmDraft=true;
    svKeep();svRe();toast('حواله تأیید شد · با ثبت سند روی واریزی اعمال می‌شود')
  })
};
/* کلید روی کاغذ دستگاه: «رسید را دیدم · تأیید» */
/* v124.2 (صاحب اپ: «دکمه‌ای برای تأیید واریزی باید داشته باشد»): کلید روشن/خاموش آشکار «تأیید رسیدن حواله» به جای برچسب زرد «رسیده؟ تأیید» */
const ckOkrH=()=>CK&&(CK.m==='dep'||CK.m==='cust')&&CK.sel&&CK.sel.k!=='nm'&&dpOkCan()?`<button type="button" class="ptm-okr okr2${CK.okr?' on':''}" data-act="ckOkr" role="switch" aria-checked="${CK.okr?'true':'false'}"><i class="okrs" aria-hidden="true"><i></i></i><span>${CK.okr?'<i class="ow">رسیدن </i>حواله تأیید شد':'تأیید <i class="ow">رسیدن </i>حواله'}</span></button>`:'';
ACT.ckOkr=()=>{if(!CK)return;CK.okr=!CK.okr;CK.okrAmount=CK.amount;CK.okrSel=CK.sel;const b=document.querySelector('#posD .ptm-okr');if(b){b.outerHTML=ckOkrH();const n=document.querySelector('#posD .ptm-okr');if(n&&!RM()&&n.animate)n.animate([{transform:'scale(.9)'},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,1.3,.4,1)'})}};
/* ckAdd: ردیف‌های تازه همین افزودن */
function ckOkrPut(n0){if(!CK||!CK.okr||!dpOkCan()||CK.okrAmount!==CK.amount||CK.okrSel!==CK.sel)return;const now=new Date().toISOString(),me=who();sv.pays.slice(n0).forEach(p=>{if(p.m==='dep'||p.m==='cust'){p.okAt=now;p.okBy=me;delete p.wt}})}
