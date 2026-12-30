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
function ckSearchText(tx,index){
  let row=index?.text.get(tx);
  if(!row){
    row={S:' '+srN(tx||'').replace(/پس ?فردا/g,'پسفردا')+' '};
    index?.text.set(tx,row)
  }
  return row
}
function ckQM(q0,index){const T=srN(String(q0||'')).replace(/پس ?فردا/g,'پسفردا').split(' ').filter(Boolean).map(w=>w.replace(/^ir(?=\d)/,''))/* v124.2: «IR57…» = رقم‌های شبا */;if(!T.length)return null;const z=T.join('');
  const loose=T.map(w=>smL(w)),join=!/\d/.test(z)&&z.length>2&&!T.some(w=>CKDW.has(w));
  const qm=(tx,dg)=>{
    const row=ckSearchText(tx,index);
    const {S}=row,D=String(dg||'');
    if(T.every((w,i)=>/^\d+$/.test(w)?(w.length>=3?D.includes(w):S.includes(w)||D.includes(w)):CKDW.has(w)?S.includes(' '+w):S.includes(w)||(row.loose??=smL(S)).includes(loose[i])))return true;
    return join&&(row.flat??=S.replace(/ /g,'')).includes(z)
  };
  qm.index=index;qm.digits=T.some(w=>/^\d+$/.test(w));
  return qm
}
/* v140.2 خواسته صاحب اپ، مشخصات جستجو یک بار در هر فرم، مبلغ هر گزینه مستقل است. */
const ckDigits=z=>toEn(String(z||'')).replace(/\D/g,'');
function ckAccountKey(c,noIb,index){
  const found=index?.bank.get(c);
  if(found&&found.noIb===!!noIb)return found;
  const A=noIb?[]:cuIbL(c);
  const h={noIb:!!noIb,tx:[cuName(c),c.grp||'',...A.map(o=>[ibBk(o),'بانک '+ibBk(o),o.h||''].join(' '))].join(' '),
    head:[c.phone,c.cno].map(ckDigits).join('|')+'|',tail:A.map(o=>'|'+ckDigits(o.d+'|'+(o.cd||''))).join('')};
  index?.bank.set(c,h);
  return h
}
function ckCuQ(c,QM,amt,noIb){
  if(!QM)return true;
  const h=ckAccountKey(c,noIb,QM.index);
  return QM(h.tx,QM.digits===false?'':h.head+ckDigits(amt)+h.tail)
}
const ckIbA=c=>c?cuIbL(c):[];
/* حساب‌های بانکی یک ردیف/شخص: cu = همه شباهای حساب؛ dep = شبای خود واریزی */
function ckIbOf(k,id){if(k==='cu'){const c=CU().find(q=>String(q.id)===String(id));return {A:ckIbA(c),n:c?cuName(c):''}}
  if(k==='dep'){const e=entries.find(q=>String(q.id)===String(id)||'d'+q.id===String(id));return {A:e&&e.iban?[{d:ibD(e.iban),cd:e.card||'',h:holdOf(e)||clean(e.name||''),n:0,ni:hnidOf(e)||(holdOf(e)?'':toEn(e.nid||'').replace(/\D/g,''))}]:[],n:e?fullName(e):''}}return {A:[],n:''}}
const ckCard=v=>toEn(String(v||'')).replace(/\D/g,'');
/* کادر حساب (v124.2، صاحب اپ: «اطلاعات مشتری واضح نیست؛ شبا گیج‌کننده است»): پایین هر ردیف، تمام‌عرض: خط اول نشان + «بانک X» + «به نام» صاحب حساب (همیشه، کامل)
   + «N حساب دیگر»، خط دوم شبای کامل چپ‌به‌راست با فاصله‌های چهاررقمی (نه «…۴۹۰۱») */
const ibFull=d=>`<bdi dir="ltr" class="ibg">${esc(ibanSp('IR'+d))}</bdi>`;
const ckCdSp=v=>ckCard(v).replace(/(\d{4})(?=\d)/g,'$1 ');
function ckBkLine(A,nm){const o=A[0];if(!o)return '';const bk=ibBk(o),h=clean(o.h||'')||clean(nm||'');
  return `<span class="ptm-acb"><span class="ptm-bkl">${bankBadge(bk)||`<i class="c6ibx">${ic('bank')}</i>`}<span class="bn">${bk?'بانک '+esc(bk):'بانک نامشخص'}</span>${h?`<span class="hn">به نام ${esc(h)}</span>`:''}${A.length>1?`<u>+${toFa(A.length-1)} حساب</u>`:''}</span>`
    +(o.d?`<span class="ptm-ibl"><i>شبا</i>${ckBankDigits(o.d)}</span>`:o.cd?`<span class="ptm-ibl"><i>کارت</i>${ckBankDigits('',o.cd)}</span>`:'')+`</span>`}
/* v124.2: جزئیات ردیف سند (حواله به واریزی / به حساب مشتری) به جای «بانک: کشاورزی 4259»: بانک، صاحب حساب، شبای کامل، کارت — هر کدام خانه خودش */
function ibDet(o){const d=ibD(o.iban||''),cd=ckCard(o.cd||''),bk=clean(o.bk||(d?ibanBank('IR'+d):'')||'').replace(/^بانک\s*/,'');
  return [bk?'بانک: '+esc(bk):'',o.h?'صاحب حساب: '+esc(o.h):'',d?'شبا: '+ibFull(d):'شبا: ثبت نشده',cd?'کارت: <bdi dir="ltr" class="ibg">'+esc(ckCdSp(cd))+'</bdi>':''].filter(Boolean)}
function ckPr2(z){const key=z.k+':'+z.id,A=z.A||[],op=!!(CK.ibx&&CK.ibx[key]);
  return `<div class="ptm-rw${op?' ibo':''}${A.length?' hib':''}" data-ibk="${esc(key)}"><button type="button" class="ptm-br" data-act="ckPick" data-k="${z.k}" data-id="${z.id}"><span class="ckbi pa">${esc(userInit(z.n||'؟'))}</span><span class="tx"><b>${esc(z.n)}</b>${z.v!=null?`<small>${z.lab} <em${z.ec?' class="'+z.ec+'"':''}>${fmt(z.v)}</em></small>`:''}${z.s?`<small class="s2">${z.s}</small>`:''}</span>${ckBkLine(A,z.n)}</button>${A.length?`<button type="button" class="ptm-ibt${op?' on':''}" data-act="ckIb" data-x="${esc(key)}" aria-expanded="${op}" aria-label="کپی شبا و کارت ${esc(z.n)}">${ic('copy')}<span>کپی</span></button>`:''}${op?ckIbD(A,z.n):''}</div>`}
/* جزئیات: هر حساب = سرتیتر (نشان، صاحب حساب، بانک) + «کپی همه»، شبا کامل، کارت کامل؛ هر خط با کپی */
function ckIbD(A,nm){const L=A.slice(0,6);
  return `<div class="ptm-ibd">${L.map(o=>{const bk=ibBk(o),h=clean(o.h||'')||nm||'',ib='IR'+o.d,cd=ckCard(o.cd),all=[h,bk?'بانک '+bk:'',ibanSp(ib),cd?'کارت '+cd.replace(/(\d{4})(?=\d)/g,'$1 '):''].filter(Boolean).join('\n');
    return `<div class="ptm-ib1"><div class="ibh">${bankBadge(bk)||`<i class="c6ibx">${ic('bank')}</i>`}<span><b>${esc(h||'صاحب حساب نامشخص')}</b><small>${bk?'بانک '+esc(bk):'بانک نامشخص'}${o.n>1?'، '+toFa(o.n)+' واریزی':''}</small></span><button type="button" class="ibc cp" data-cp="${esc(all)}" aria-label="کپی همه">${ic('copy')}</button></div>
      <button type="button" class="ibv cp" data-cp="${esc(ib)}" aria-label="کپی شبا"><small>شبا</small>${ckBankDigits(o.d)}<span class="kcp">${ic('copy')}</span></button>${cd?`<button type="button" class="ibv cp" data-cp="${esc(cd)}" aria-label="کپی کارت"><small>کارت</small>${ckBankDigits('',cd)}<span class="kcp">${ic('copy')}</span></button>`:''}</div>`}).join('')}${A.length>L.length?`<small class="ibm">${toFa(A.length-L.length)} حساب دیگر در صفحه حساب مشتری</small>`:''}</div>`}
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
// v135.0 خواسته صاحب اپ، اطلاعات و کپی با آیکون، شماره با گروه‌های ثابت چپ به راست
function ckSelIbH(){const k=ckSelKey();if(!k)return '';const i=k.indexOf(':'),X=ckIbOf(k.slice(0,i),k.slice(i+1));if(!X.A.length)return '';
  const n=X.A.length,j=CK.ibk===k?Math.min(+CK.ibi||0,n-1):0,o=X.A[j],bk=ibBk(o),h=clean(o.h||'')||X.n,cd=ckCard(o.cd);
  return `<div class="ptm-ibc" data-k="${esc(k)}"><div class="ibch"><button type="button" class="ibop" data-act="ckIbF" aria-label="مشخصات کامل حساب">${bankBadge(bk)||`<i class="c6ibx">${ic('bank')}</i>`}<span class="t"><b>${bk?'بانک '+esc(bk):'حساب بانکی'}</b><small>به نام ${esc(h)}</small></span><i class="ibmo">${ic('info')}</i></button>${n>1?`<button type="button" class="ibnx" data-act="ckIbS" aria-label="حساب بعدی">${toFa(j+1)} از ${toFa(n)}${ic('back')}</button>`:''}<button type="button" class="iball" data-act="ckIbAll" aria-label="کپی مشخصات حساب و مبلغ" title="کپی مشخصات حساب و مبلغ">${ic('copy')}</button></div>`
    +ckIbRow(o,cd)+`</div>`}
/* یک ردیف برای شماره: شبا یا کارت (برچسب «شبا ⇄ کارت» عوضش می‌کند، CK.ibv)؛ زدن شماره = کپی همان — کارت حساب از نوار قبلی بلندتر نمی‌شود و کلیدها جا دارند */
function ckBankDigits(d,cd){
  const groups=(cd?ckCdSp(cd):ibanSp('IR'+d)).split(' '),mid=cd?2:4;
  return `<bdi dir="ltr" class="ibg ckDigits${cd?' cardno':''}"><span>${esc(groups.slice(0,mid).join(' '))}</span> <span>${esc(groups.slice(mid).join(' '))}</span></bdi>`
}
function ckIbRow(o,cd){const c=CK.ibv==='c'&&cd||!o.d&&cd,v=c?cd:'IR'+o.d;if(!o.d&&!cd)return '';const two=!!(o.d&&cd);
  return `<div class="ibvr"><button type="button" class="ibvt${two?' two':''}" ${two?'data-act="ckIbT"':'disabled'} aria-label="${two?'نمایش '+(c?'شبا':'کارت'):(c?'کارت':'شبا')}">${c?'کارت':'شبا'}${two?ic('swap'):''}</button><button type="button" class="ibvn cp" data-cp="${esc(v)}" aria-label="کپی ${c?'کارت':'شبا'}">${ckBankDigits(o.d,c?cd:'')}<span class="kcp">${ic('copy')}</span></button></div>`}
ACT.ckIbT=()=>{if(!CK)return;CK.ibv=CK.ibv==='c'?'i':'c';const c=document.querySelector('#posD .ptm-ibc');if(c)c.outerHTML=ckSelIbH()};
/* حساب بعدی همان شخص: فقط همین کارت عوض می‌شود (مبلغ و کلیدها دست نمی‌خورند) */
ACT.ckIbS=()=>{if(!CK)return;const k=ckSelKey();if(!k)return;const i=k.indexOf(':'),X=ckIbOf(k.slice(0,i),k.slice(i+1)),n=X.A.length;if(n<2)return;
  CK.ibi=((CK.ibk===k?+CK.ibi||0:0)+1)%n;CK.ibk=k;const c=document.querySelector('#posD .ptm-ibc');if(!c)return;c.outerHTML=ckSelIbH();const nw=document.querySelector('#posD .ptm-ibc');if(nw&&!RM()&&nw.animate)nw.animate([{opacity:.3,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.9,.3,1)'})};
/* «کپی همه»: اطلاعات حساب + مبلغ نوشته‌شده روی دستگاه */
ACT.ckIbAll=async(d,ev)=>{if(!CK)return;ckRead();const k=ckSelKey();if(!k)return;const i=k.indexOf(':'),X=ckIbOf(k.slice(0,i),k.slice(i+1));if(!X.A.length)return;
  const j=CK.ibk===k?Math.min(+CK.ibi||0,X.A.length-1):0,o=X.A[j],bk=ibBk(o),h=clean(o.h||'')||X.n,cd=ckCard(o.cd),a=Math.round(+CK.amount||0);
  const t=['به نام '+h,bk?'بانک '+bk:'',o.d?'شبا '+ibanSp('IR'+o.d):'',cd?'کارت '+ckCdSp(cd):'',o.ni?'کد ملی صاحب حساب '+o.ni:'',a>0?'مبلغ '+fmt(a)+' تومان':''].filter(Boolean).join('\n');
  const el=ev&&ev.target&&ev.target.closest('.iball'),ok=await copyText(t);if(ok){depFx(el,true,'کپی شد');toast('اطلاعات حساب'+(a>0?' و مبلغ':'')+' کپی شد ✓')}else{depFx(el,false,'کپی نشد');cpOut(t,'')}};
/* v124.4 (صاحب اپ: «مشخصات را می‌خواهم در همان پنجره، وقتی زدی رویش باز شود و اطلاعات را کامل بشود دید»): زدن کارت حساب شخص انتخاب‌شده
   = مشخصات کامل روی صفحه همان دستگاه، جای مبلغ و کلیدها (مثل فهرست بانک‌ها؛ پنجره تازه‌ای باز نمی‌شود): شخص (نام، شماره مشتری، گروه، تلفن، مانده حساب)،
   واریزی (نام، مانده، روز واریز، سند)، مبلغ همین حواله، و همه حساب‌های بانکی با شبا و کارت کامل (زدن هر ردیف = کپی) و «کپی همه» هر حساب؛
   «برگشت به مبلغ»، دوباره زدن سرتیتر یا دکمه برگشت گوشی، صفحه مبلغ را برمی‌گرداند (CK.ibf = کلید همان شخص؛ شخص دیگر = بسته) */
const ckIbfOn=()=>!!(CK&&CK.ibf&&CK.ibf===ckSelKey());
function ckSelWho(){const s=CK&&CK.sel;let e=null,c=null;if(!s)return {e,c};
  if(s.k==='dep'){e=entries.find(q=>String(q.id)===String(s.id)||'d'+q.id===String(s.id))||null;const ci=e?mgCu(e):null;c=ci!=null?CU().find(z=>String(z.id)===String(ci))||null:null}
  else if(s.k==='cu')c=CU().find(z=>String(z.id)===String(s.id))||null;return {e,c}}
const ckIbfR=(l,v,cp,cls)=>v?(cp?`<button type="button" class="ibfr cp${cls?' '+cls:''}" data-cp="${esc(cp)}"><small>${l}</small><span class="v">${v}</span><span class="kcp">${ic('copy')}</span></button>`:`<div class="ibfr${cls?' '+cls:''}"><small>${l}</small><span class="v">${v}</span></div>`):'';
function ckIbfTxt(o,nm,a){const bk=ibBk(o),h=clean(o.h||'')||nm||'',cd=ckCard(o.cd);return ['به نام '+h,bk?'بانک '+bk:'',o.d?'شبا '+ibanSp('IR'+o.d):'',cd?'کارت '+ckCdSp(cd):'',o.ni?'کد ملی صاحب حساب '+o.ni:'',a>0?'مبلغ '+fmt(a)+' تومان':''].filter(Boolean).join('\n')}
function ckIbFull(){const k=ckSelKey();if(!k)return '';const i=k.indexOf(':'),X=ckIbOf(k.slice(0,i),k.slice(i+1)),{e,c}=ckSelWho(),out=ckOut(),a=Math.round(+CK.amount||0),I=oweIx();
  const n=X.A.length,j=CK.ibk===k?Math.min(+CK.ibi||0,Math.max(0,n-1)):0,nm=X.n||(c?cuName(c):''),ph=(c&&c.phone)||(e&&e.phone)||'',tl=ph?telL(ph):[];
  const r=c?Math.round(cuBal(c).R||0):0,bal=!c?'':r>0?`<em class="kb">بدهکاریم ${fmt(r)}</em>`:r<0?`<em class="kr">طلبکاریم ${fmt(-r)}</em>`:'<em class="kz">تسویه</em>';
  let dep='';if(e){const no=e.wd&&e.wd.no,cap=ckSelCap(),dn=fullName(e);dep=`<div class="ibfb"><div class="ibft">${ic('bank')}<b>واریزی</b>${no?`<em>سند ${toFa(no)}</em>`:''}</div>`
    +(dn&&dn!==nm?ckIbfR('به نام واریزی',esc(dn)):'')+ckIbfR('مانده این واریزی',`<b class="n">${fmt(cap)}</b> <i>تومان</i>`,String(cap),'am')+ckIbfR('روز واریز',esc(ddLab(PD(e))))+`</div>`}
  else if(c&&!out){const f=cuFree(c,undefined,I),D=cuDeps(c,undefined,I);if(f>0||D.length)dep=`<div class="ibfb"><div class="ibft">${ic('bank')}<b>بدهی ما به او</b></div>`+(f>0?ckIbfR('آزاد، بیرون از لیست',`<b class="n">${fmt(f)}</b> <i>تومان</i>`,String(f),'am'):'')+(D.length?ckIbfR('واریزی‌های در راه',esc(ddTx(D))):'')+`</div>`}
  const acc=X.A.map((o,x)=>{const bk=ibBk(o),h=clean(o.h||'')||nm||'',cd=ckCard(o.cd),on=n>1&&x===j;
    return `<div class="ibfa${on?' on':''}"><div class="ibfh">${bankBadge(bk)||`<i class="c6ibx">${ic('bank')}</i>`}<span class="t"><b>${bk?'بانک '+esc(bk):'بانک نامشخص'}</b><small>به نام ${esc(h||'نامشخص')}${o.n>0?'، '+toFa(o.n)+' واریزی تا حالا':''}</small></span>${n>1?(on?`<em class="ibfs">${ic('check')}همین حساب</em>`:`<button type="button" class="ibfu" data-act="ckIbU" data-i="${x}">انتخاب</button>`):''}</div>`
      +(o.d?ckIbfR('شبا',ckBankDigits(o.d),'IR'+o.d,'ibw'):ckIbfR('شبا','<i class="ibfn">ثبت نشده</i>'))+(cd?ckIbfR('کارت',ckBankDigits('',cd),cd,'ibw'):'')
      +ckIbfR('صاحب حساب',esc(h),h)+(o.ni?ckIbfR('کد ملی صاحب حساب',`<bdi dir="ltr" class="ibg">${esc(toFa(o.ni))}</bdi>`,o.ni):'')+`<button type="button" class="ibfc cp" data-cp="${esc(ckIbfTxt(o,nm,a))}">${ic('copy')}<span>کپی همه اطلاعات این حساب${a>0?' با مبلغ':''}</span><span class="kcp"></span></button></div>`}).join('');
  return `<div class="ptm-ibf" id="ckIbf"><div class="ibfo"><button type="button" class="ibfx" data-act="ckIbF">${ic('back')}<span>برگشت به مبلغ</span></button><span class="ibfa0">${a>0?`مبلغ این حواله <b>${fmt(a)}</b>`:'مبلغ هنوز زده نشده'}</span></div>
    <div class="ibfp"><span class="ckbi pa">${esc(userInit(nm||'؟'))}</span><span class="t"><b>${esc(nm||'بدون نام')}</b><small>${[c&&c.cno?'مشتری '+toFa(c.cno):'',c&&c.grp?esc(c.grp):'',e&&!c?'واریزی بدون حساب':''].filter(Boolean).join('، ')||'حساب مشتری'}</small></span>${bal}</div>
    <div class="ibfl">${n?`حساب‌های بانکی${n>1?' · '+toFa(n):''}`:'حساب بانکی ثبت نشده'}</div>${acc}${dep}${tl.length?ckIbfR('تلفن',telH(ph),tl.join(', ')):''}</div>`}
ACT.ckIbF=()=>{if(!CK)return;ckRead();const k=ckSelKey();CK.ibf=CK.ibf===k?'':k;CK.kbT=Date.now()+350;CK.noan=1;ckRe();CK.noan=0;
  const f=$('ckIbf');if(f&&!RM()&&f.animate)f.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.9,.3,1)'})};
/* حساب دیگر همان شخص را برای این حواله انتخاب کن (کارت جمع‌وجور هم همان را نشان می‌دهد)؛ مشخصات باز می‌ماند */
ACT.ckIbU=d=>{if(!CK)return;const k=ckSelKey();if(!k)return;CK.ibi=+d.i||0;CK.ibk=k;const f=$('ckIbf'),y=f?f.scrollTop:0;if(!f)return;f.outerHTML=ckIbFull();const g=$('ckIbf');if(g)g.scrollTop=y;toast('این حساب برای حواله انتخاب شد ✓')};
