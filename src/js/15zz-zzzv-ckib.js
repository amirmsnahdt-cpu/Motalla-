/* ============ v121.0 حواله به/از مشتری: بانک، شبا و کارت در فهرست دستگاه تسویه ============
   صاحب اپ (عکس فهرست «حواله به مشتری»): «بانک‌ها مشخص باشد؛ فیلترهای جستجو روی همه چیز اعمال شود؛ شبا و کارت و مشخصات حساب را بتوانم داشته باشم —
   هم حواله به مشتری هم حواله از مشتری».
   - ردیف (ckPr2): نام، مبلغ، یک خط بانک با نشان بانک + «بانک X» + چهار رقم آخر شبا + صاحب حساب (+N حساب دیگر)، خط تلفن/گروه؛
     دکمه کوچک «شبا» کنار ردیف (ACT.ckIb) زیر همان ردیف شبا و کارت کامل را باز می‌کند، هر کدام با کپی، و «کپی همه» (صاحب حساب، بانک، شبا، کارت).
   - شخص انتخاب‌شده: نوار بانک زیر سرتیتر دستگاه (ckSelIbH)؛ زدنش همان جزئیات را روی صفحه دستگاه باز می‌کند (ACT.ckIbS).
   - جستجو (ckQM): هر کلمه جستجو باید جایی پیدا شود — متن (نام بانک، صاحب حساب، روز…) یا رقم‌ها (شبا، کارت، مبلغ، فاکتور، تلفن؛ از سه رقم)؛
     «۲۰۷,۱۰۰,۰۰۰» هم مبلغ پیدا می‌کند؛ کلمه‌ها از اول کلمه جور می‌شوند (نام هوشمند جدا با cuHit). */
/* روز برای جستجو: «پس‌فردا» یک کلمه (پسفردا) */
const ckDayW=g=>g==='پس‌فردا'?'پسفردا':g;
/* v121.3: هر کلمه از وسط هم (srN)، جز روزها: «فردا» با «پس‌فردا» جور نمی‌شود */
const CKDW=new Set(['فردا','دیروز','امروز']);
function ckQM(q0){const T=srN(String(q0||'')).replace(/پس ?فردا/g,'پسفردا').split(' ').filter(Boolean).map(w=>w.replace(/^ir(?=\d)/,''))/* v124.2: «IR57…» = رقم‌های شبا */;if(!T.length)return null;const z=T.join('');
  return (tx,dg)=>{const S=' '+srN(tx||'').replace(/پس ?فردا/g,'پسفردا')+' ',D=String(dg||'');
    if(T.every(w=>/^\d+$/.test(w)?(w.length>=3?D.includes(w):S.includes(w)||D.includes(w)):CKDW.has(w)?S.includes(' '+w):S.includes(w)||smL(S).includes(smL(w))))return true;
    return !/\d/.test(z)&&z.length>2&&!T.some(w=>CKDW.has(w))&&S.replace(/ /g,'').includes(z)}}
/* جستجو روی خود حساب: تلفن، گروه، شماره مشتری، مبلغ؛ و (جز noIb) بانک/شبا/کارت/صاحب حساب‌هایش */
function ckCuQ(c,QM,amt,noIb){if(!QM)return true;const A=noIb?[]:cuIbL(c);
  return QM([cuName(c),c.grp||'',...A.map(o=>[ibBk(o),'بانک '+ibBk(o),o.h||''].join(' '))].join(' '),[c.phone,c.cno,amt,...A.map(o=>o.d+'|'+(o.cd||''))].map(z=>toEn(String(z||'')).replace(/\D/g,'')).join('|'))}
const ckIbA=c=>c?cuIbL(c):[];
/* حساب‌های بانکی یک ردیف/شخص: cu = همه شباهای حساب؛ dep = شبای خود واریزی */
function ckIbOf(k,id){if(k==='cu'){const c=CU().find(q=>String(q.id)===String(id));return {A:ckIbA(c),n:c?cuName(c):''}}
  if(k==='dep'){const e=entries.find(q=>String(q.id)===String(id)||'d'+q.id===String(id));return {A:e&&e.iban?[{d:ibD(e.iban),cd:e.card||'',h:holdOf(e)||clean(e.name||''),n:0}]:[],n:e?fullName(e):''}}return {A:[],n:''}}
const ckCard=v=>toEn(String(v||'')).replace(/\D/g,'');
/* کادر حساب (v124.2، صاحب اپ: «اطلاعات مشتری واضح نیست؛ شبا گیج‌کننده است»): پایین هر ردیف، تمام‌عرض: خط اول نشان + «بانک X» + «به نام» صاحب حساب (همیشه، کامل)
   + «N حساب دیگر»، خط دوم شبای کامل چپ‌به‌راست با فاصله‌های چهاررقمی (نه «…۴۹۰۱») */
const ibFull=d=>`<bdi dir="ltr" class="ibg">${esc(ibanSp('IR'+d))}</bdi>`;
const ckCdSp=v=>ckCard(v).replace(/(\d{4})(?=\d)/g,'$1 ');
function ckBkLine(A,nm){const o=A[0];if(!o)return '';const bk=ibBk(o),h=clean(o.h||'')||clean(nm||'');
  return `<span class="ptm-acb"><span class="ptm-bkl">${bankBadge(bk)||`<i class="c6ibx">${ic('bank')}</i>`}<span class="bn">${bk?'بانک '+esc(bk):'بانک نامشخص'}</span>${h?`<span class="hn">به نام ${esc(h)}</span>`:''}${A.length>1?`<u>+${toFa(A.length-1)} حساب</u>`:''}</span>`
    +(o.d?`<span class="ptm-ibl"><i>شبا</i>${ibFull(o.d)}</span>`:o.cd?`<span class="ptm-ibl"><i>کارت</i><bdi dir="ltr" class="ibg">${esc(ckCdSp(o.cd))}</bdi></span>`:'')+`</span>`}
/* v124.2: جزئیات ردیف سند (حواله به واریزی / به حساب مشتری) به جای «بانک: کشاورزی 4259»: بانک، صاحب حساب، شبای کامل، کارت — هر کدام خانه خودش */
function ibDet(o){const d=ibD(o.iban||''),cd=ckCard(o.cd||''),bk=clean(o.bk||(d?ibanBank('IR'+d):'')||'').replace(/^بانک\s*/,'');
  return [bk?'بانک: '+esc(bk):'',o.h?'صاحب حساب: '+esc(o.h):'',d?'شبا: '+ibFull(d):'شبا: ثبت نشده',cd?'کارت: <bdi dir="ltr" class="ibg">'+esc(ckCdSp(cd))+'</bdi>':''].filter(Boolean)}
function ckPr2(z){const key=z.k+':'+z.id,A=z.A||[],op=!!(CK.ibx&&CK.ibx[key]);
  return `<div class="ptm-rw${op?' ibo':''}${A.length?' hib':''}" data-ibk="${esc(key)}"><button type="button" class="ptm-br" data-act="ckPick" data-k="${z.k}" data-id="${z.id}"><span class="ckbi pa">${esc(userInit(z.n||'؟'))}</span><span class="tx"><b>${esc(z.n)}</b>${z.v!=null?`<small>${z.lab} <em${z.ec?' class="'+z.ec+'"':''}>${fmt(z.v)}</em></small>`:''}${z.s?`<small class="s2">${z.s}</small>`:''}</span>${ckBkLine(A,z.n)}</button>${A.length?`<button type="button" class="ptm-ibt${op?' on':''}" data-act="ckIb" data-x="${esc(key)}" aria-expanded="${op}" aria-label="کپی شبا و کارت ${esc(z.n)}">${ic('copy')}<span>کپی</span></button>`:''}${op?ckIbD(A,z.n):''}</div>`}
/* جزئیات: هر حساب = سرتیتر (نشان، صاحب حساب، بانک) + «کپی همه»، شبا کامل، کارت کامل؛ هر خط با کپی */
function ckIbD(A,nm){const L=A.slice(0,6);
  return `<div class="ptm-ibd">${L.map(o=>{const bk=ibBk(o),h=clean(o.h||'')||nm||'',ib='IR'+o.d,cd=ckCard(o.cd),all=[h,bk?'بانک '+bk:'',ibanSp(ib),cd?'کارت '+cd.replace(/(\d{4})(?=\d)/g,'$1 '):''].filter(Boolean).join('\n');
    return `<div class="ptm-ib1"><div class="ibh">${bankBadge(bk)||`<i class="c6ibx">${ic('bank')}</i>`}<span><b>${esc(h||'صاحب حساب نامشخص')}</b><small>${bk?'بانک '+esc(bk):'بانک نامشخص'}${o.n>1?'، '+toFa(o.n)+' واریزی':''}</small></span><button type="button" class="ibc cp" data-cp="${esc(all)}" aria-label="کپی همه">${ic('copy')}<span>کپی همه</span></button></div>
      <button type="button" class="ibv cp" data-cp="${esc(ib)}" aria-label="کپی شبا"><small>شبا</small><bdi dir="ltr">${esc(ibanSp(ib))}</bdi><span class="kcp">${ic('copy')}</span></button>${cd?`<button type="button" class="ibv cp" data-cp="${esc(cd)}" aria-label="کپی کارت"><small>کارت</small><bdi dir="ltr">${esc(cd.replace(/(\d{4})(?=\d)/g,'$1 '))}</bdi><span class="kcp">${ic('copy')}</span></button>`:''}</div>`}).join('')}${A.length>L.length?`<small class="ibm">${toFa(A.length-L.length)} حساب دیگر در صفحه حساب مشتری</small>`:''}</div>`}
/* باز و بسته کردن جزئیات یک ردیف در جا (فهرست دوباره ساخته نمی‌شود؛ کیبورد و جای اسکرول می‌ماند) */
ACT.ckIb=d=>{if(!CK)return;const k=String(d.x||'');const on=!(CK.ibx&&CK.ibx[k]);CK.ibx={...(CK.ibx||{}),[k]:on};
  const w=[...document.querySelectorAll('#posD .ptm-rw')].find(r=>r.dataset.ibk===k);if(!w)return;w.classList.toggle('ibo',on);const b=w.querySelector('.ptm-ibt');if(b){b.classList.toggle('on',on);b.setAttribute('aria-expanded',on?'true':'false')}
  const old=w.querySelector('.ptm-ibd');if(old)old.remove();if(!on)return;const i=k.indexOf(':'),X=ckIbOf(k.slice(0,i),k.slice(i+1));if(!X.A.length)return;
  w.insertAdjacentHTML('beforeend',ckIbD(X.A,X.n));const n=w.querySelector('.ptm-ibd');if(n&&!RM()&&n.animate)n.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:200,easing:'cubic-bezier(.2,.9,.3,1)'});
  const L=w.closest('.ptm-bl');if(L&&n){const r=n.getBoundingClientRect(),R=L.getBoundingClientRect();if(r.bottom>R.bottom)L.scrollBy({top:r.bottom-R.bottom+8,behavior:RM()?'auto':'smooth'})}};
/* شخص انتخاب‌شده: نوار بانک زیر سرتیتر؛ زدن = جزئیات روی صفحه دستگاه */
const ckSelKey=()=>CK&&CK.sel&&CK.sel.k!=='nm'?CK.sel.k+':'+CK.sel.id:'';
/* v124.3 (صاحب اپ، عکس پنجره «حساب‌های بانکی» روی دستگاه: «این قسمت باید بهتر و درست‌تر شود»): پنل روی کلیدها (خالی و تکراری) حذف شد.
   شخص انتخاب‌شده = یک کارت حساب جمع‌وجور روی صفحه دستگاه: نشان + «بانک X» + «به نام» صاحب حساب، ردیف شبا و ردیف کارت (زدن هر ردیف = کپی همان،
   «✓ کپی شد» همان‌جا)، «کپی همه» = صاحب حساب، بانک، شبا، کارت و مبلغ نوشته‌شده؛ چند حساب = «۱ از ۳ ›» حساب بعدی را نشان می‌دهد (CK.ibi) */
function ckSelIbH(){const k=ckSelKey();if(!k)return '';const i=k.indexOf(':'),X=ckIbOf(k.slice(0,i),k.slice(i+1));if(!X.A.length)return '';
  const n=X.A.length,j=CK.ibk===k?Math.min(+CK.ibi||0,n-1):0,o=X.A[j],bk=ibBk(o),h=clean(o.h||'')||X.n,cd=ckCard(o.cd);
  return `<div class="ptm-ibc" data-k="${esc(k)}"><div class="ibch">${bankBadge(bk)||`<i class="c6ibx">${ic('bank')}</i>`}<span class="t"><b>${bk?'بانک '+esc(bk):'حساب بانکی'}</b><small>به نام ${esc(h)}</small></span>${n>1?`<button type="button" class="ibnx" data-act="ckIbS" aria-label="حساب بعدی">${toFa(j+1)} از ${toFa(n)}${ic('back')}</button>`:''}<button type="button" class="iball" data-act="ckIbAll">${ic('copy')}<span>کپی همه</span></button></div>`
    +ckIbRow(o,cd)+`</div>`}
/* یک ردیف برای شماره: شبا یا کارت (برچسب «شبا ⇄ کارت» عوضش می‌کند، CK.ibv)؛ زدن شماره = کپی همان — کارت حساب از نوار قبلی بلندتر نمی‌شود و کلیدها جا دارند */
function ckIbRow(o,cd){const c=CK.ibv==='c'&&cd||!o.d&&cd,v=c?cd:'IR'+o.d;if(!o.d&&!cd)return '';const two=!!(o.d&&cd);
  return `<div class="ibvr"><button type="button" class="ibvt${two?' two':''}" ${two?'data-act="ckIbT"':'disabled'} aria-label="${two?'نمایش '+(c?'شبا':'کارت'):''}">${c?'کارت':'شبا'}${two?ic('swap'):''}</button><button type="button" class="ibvn cp" data-cp="${esc(v)}" aria-label="کپی ${c?'کارت':'شبا'}">${c?`<bdi dir="ltr" class="ibg">${esc(ckCdSp(cd))}</bdi>`:ibFull(o.d)}<span class="kcp">${ic('copy')}</span></button></div>`}
ACT.ckIbT=()=>{if(!CK)return;CK.ibv=CK.ibv==='c'?'i':'c';const c=document.querySelector('#posD .ptm-ibc');if(c)c.outerHTML=ckSelIbH()};
/* حساب بعدی همان شخص: فقط همین کارت عوض می‌شود (مبلغ و کلیدها دست نمی‌خورند) */
ACT.ckIbS=()=>{if(!CK)return;const k=ckSelKey();if(!k)return;const i=k.indexOf(':'),X=ckIbOf(k.slice(0,i),k.slice(i+1)),n=X.A.length;if(n<2)return;
  CK.ibi=((CK.ibk===k?+CK.ibi||0:0)+1)%n;CK.ibk=k;const c=document.querySelector('#posD .ptm-ibc');if(!c)return;c.outerHTML=ckSelIbH();const nw=document.querySelector('#posD .ptm-ibc');if(nw&&!RM()&&nw.animate)nw.animate([{opacity:.3,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.9,.3,1)'})};
/* «کپی همه»: اطلاعات حساب + مبلغ نوشته‌شده روی دستگاه */
ACT.ckIbAll=async(d,ev)=>{if(!CK)return;ckRead();const k=ckSelKey();if(!k)return;const i=k.indexOf(':'),X=ckIbOf(k.slice(0,i),k.slice(i+1));if(!X.A.length)return;
  const j=CK.ibk===k?Math.min(+CK.ibi||0,X.A.length-1):0,o=X.A[j],bk=ibBk(o),h=clean(o.h||'')||X.n,cd=ckCard(o.cd),a=Math.round(+CK.amount||0);
  const t=['به نام '+h,bk?'بانک '+bk:'',o.d?'شبا '+ibanSp('IR'+o.d):'',cd?'کارت '+ckCdSp(cd):'',a>0?'مبلغ '+fmt(a)+' تومان':''].filter(Boolean).join('\n');
  const el=ev&&ev.target&&ev.target.closest('.iball'),ok=await copyText(t);if(ok){depFx(el,true,'کپی شد');toast('اطلاعات حساب'+(a>0?' و مبلغ':'')+' کپی شد ✓')}else{depFx(el,false,'کپی نشد');cpOut(t,'')}};
