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
/* k = 's'+i (سند باز) | 'v'+txId+'.'+pi (سند ثبت‌شده) */
function dpOkH(p,k,c){const tx=String(k||'')[0]==='v'?String(k).slice(1).split('.')[0]:(sv&&sv.edit&&sv.edit.tx);const {e,z}=dpStl(p,tx);if(!e)return '';
  const ok=z?z.st!=='wait':!!p.okAt,by=z?(z.okBy||z.by):p.okBy;
  if(ok)return `<span class="d8eb d8wk">${ic('check')}<span>رسیدن حواله تأیید شد${by&&(z?z.okAt:p.okAt)?' · '+esc(by):''}</span></span>`;
  const a=` data-k="${esc(k)}"${c?` data-cu="${esc(c.id)}"`:''}`;
  return dpOkCan()?`<span class="d8eb d8wt" role="button" data-act="dpOk"${a}>${ic('clock')}<span>در انتظار تأیید · زدن = تأیید رسیدن حواله</span><small>با تأیید، روی واریزی «${esc(fullName(e))}» هم تأییدشده می‌نشیند</small></span>`
    :`<span class="d8eb d8wt">${ic('clock')}<span>در انتظار تأیید</span><small>تأیید با مدیر یا کسی که اجازه ویرایش دارد</small></span>`}
ACT.dpOk=d=>{if(!dpOkCan()){toast('اجازه تأیید ندارید؛ از مدیر بخواهید',true);return}const k=String(d.k||'');let p=null,c=null,t=null;
  if(k[0]==='s'){p=sv&&sv.pays[+k.slice(1)];c=typeof svCu==='function'?svCu():null}
  else if(k[0]==='v'){const [tx,pi]=k.slice(1).split('.');c=custs.find(z=>String(z.id)===String(d.cu));t=c&&(c.txs||[]).find(z=>String(z.id)===String(tx)&&!z.del);p=t&&(t.pays||[])[+pi]}
  if(!p||p.m!=='dep'){toast('این ردیف پیدا نشد',true);return}const {e,z}=dpStl(p,t?t.id:(sv&&sv.edit&&sv.edit.tx));if(!e){toast('واریزی این حواله پیدا نشد',true);return}
  askConfirm('رسیدن حواله «'+(c?cuName(c):'')+'» به واریزی «'+fullName(e)+'» به مبلغ '+fmt(Math.abs(pAmt(p)))+' تومان تأیید شود؟','تأیید رسید',()=>{const now=new Date().toISOString(),me=who();
    p.okAt=now;p.okBy=me;if(z&&z.st==='wait'){z.st='ok';z.okAt=now;z.okBy=me;e.updatedAt=now;e.updatedBy=me;stlSync(e);saveE()}
    if(t)saveCu();else if(typeof svKeep==='function')svKeep();memoClear();
    logA('edit','تأیید تسویه از مشتری',fullName(e)+' ← '+(c?cuName(c):'')+' | '+fmt(Math.abs(pAmt(p)))+(t&&t.no!=null?' | سند '+t.no:''),{cu:c&&c.id,tx:t&&t.id,ids:[e.id]});
    closeSheet();if(cur==='sell'&&typeof svRe==='function')svRe();else render();toast('حواله تأیید شد ✓'+(z?'':' · با ثبت سند روی واریزی تأییدشده می‌نشیند'))})};
/* کلید روی کاغذ دستگاه: «رسید را دیدم · تأیید» */
/* v124.2 (صاحب اپ: «دکمه‌ای برای تأیید واریزی باید داشته باشد»): کلید روشن/خاموش آشکار «تأیید رسیدن حواله» به جای برچسب زرد «رسیده؟ تأیید» */
const ckOkrH=()=>CK&&(CK.m==='dep'||CK.m==='cust')&&CK.sel&&CK.sel.k!=='nm'&&dpOkCan()?`<button type="button" class="ptm-okr okr2${CK.okr?' on':''}" data-act="ckOkr" role="switch" aria-checked="${CK.okr?'true':'false'}"><i class="okrs" aria-hidden="true"><i></i></i><span>${CK.okr?'<i class="ow">رسیدن </i>حواله تأیید شد':'تأیید <i class="ow">رسیدن </i>حواله'}</span></button>`:'';
ACT.ckOkr=()=>{if(!CK)return;CK.okr=!CK.okr;const b=document.querySelector('#posD .ptm-okr');if(b){b.outerHTML=ckOkrH();const n=document.querySelector('#posD .ptm-okr');if(n&&!RM()&&n.animate)n.animate([{transform:'scale(.9)'},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,1.3,.4,1)'})}};
/* ckAdd: ردیف‌های تازه همین افزودن */
function ckOkrPut(n0){if(!CK||!CK.okr)return;const now=new Date().toISOString(),me=who();sv.pays.slice(n0).forEach(p=>{if(p.m==='dep'||p.m==='cust'){p.okAt=now;p.okBy=me;delete p.wt}})}
