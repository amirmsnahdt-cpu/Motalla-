/* ============ v120.5 شرح ردیف = چند نام جدا (مثل سکه پارسیان) ============
   صاحب اپ (عکس شرح «زردیس و لوکس» و شرح «انگشتر»): «در سرچ پارسیان وقتی دو تا اسم را تیک می‌زنم نمی‌توانم اسم جدید اضافه کنم؛
   سرچ شرح‌های دیگر هم شبیه پارسیان باشد، به تفکیک».
   ریشه مشکل: فیلد پله «شرح» خودِ متن کامل شرح بود («زردیس و لوکس »)؛ با زدن فیلد همه متن انتخاب می‌شد و اولین حرفِ نام تازه همه را پاک می‌کرد،
   و نام تازه فقط با نوشتن « و » پیش از آن شناخته می‌شد. حالا شرح = چند نام جدا (tkSplit/tkJoin با « و ») و فیلد فقط «جستجو یا نام تازه» است (sv.qa.dq):
   نام‌های انتخاب‌شده چیپ آبی با تیک‌اند (زدن = برداشتن)، زیرشان فهرست نام‌های همین کالا (شرح‌های قبلی همین کالا تکه‌تکه، tkSug؛ پارسیان: فهرست آزمایشگاه‌ها؛
   متفرقه/تعویض/مرجوعی: نام کالاهای مغازه هم)، با تایپ فیلتر می‌شود و اولِ ردیف «+ افزودن «…»» می‌آید. «بعدی»، Enter، رفتن به پله دیگر یا ثبت ردیف
   متن نوشته‌شده را هم نام تازه می‌کند (stTkC). هر کالا فهرست خودش را دارد (dsKey). */
const tkSplit=v=>clean(String(v||'').replace(/[،,]/g,' و ')).split(/\s+و\s+/).map(s=>clean(s.replace(/^و\s+/,'').replace(/\s+و$/,''))).filter(s=>s&&s!=='و');
const tkJoin=T=>T.filter(Boolean).join(' و ');
const tkPz=o=>!!o&&(!!o.pz||o.k==='سکه پارسیان');
const tkSeed=o=>!!o&&!tkPz(o)&&(o.k==='متفرقه'||(o.a==='gold'&&!o.pul&&['متفرقه','تعویض','مرجوعی',''].includes(o.cat||'')));
let TKC=null;
function tkSource(o){const I=dsIx(),k=dsKey(o)+(tkPz(o)?'|pz':'');if(!TKC||TKC.ix!==I||TKC.lab!==(typeof LABC!=='undefined'&&LABC))TKC={ix:I,lab:typeof LABC!=='undefined'&&LABC,m:new Map()};let L=TKC.m.get(k);if(L)return L;
  const M=new Map(),add=(n,c,t,ord)=>{n=clean(n||'');if(!n||n.length>40)return;const z=nzName(n);const e=M.get(z)||{n,c:0,t:'',o:ord==null?1e6+M.size:ord};e.c+=c;if(t>e.t)e.t=t;if(ord!=null&&ord<e.o)e.o=ord;M.set(z,e)};
  const keys=tkPz(o)?['x:gold:pz','i:سکه پارسیان']:[dsKey(o)];keys.forEach(kk=>{for(const x of ((I.K.get(kk)||new Map()).values()))tkSplit(x.d).forEach(n=>add(n,x.n,String(x.t||'')))});
  if(tkPz(o))labL().forEach((n,i)=>add(n,0,'',i));else if(tkSeed(o)){try{goodsList().filter(g=>!['آبشده','سکه','سکه پارسیان','متفرقه'].includes(g)).forEach((n,i)=>add(n,0,'',5e5+i))}catch(_){}}
  L=[...M.values()].sort((a,b)=>b.c-a.c||String(b.t).localeCompare(String(a.t))||a.o-b.o).map(e=>e.n);TKC.m.set(k,L);return L}
// v137.6 خواسته صاحب اپ، در خرید متفرقه فقط خود گزینه‌ها تیک می‌خورند.
const tkMisc=o=>o?.t==='buy'&&o.a==='gold'&&!o.pul&&o.cat==='متفرقه';
// v138.4 خواسته صاحب اپ، جای تایپ و هدف لمس در شرح پارسیان و خرید متفرقه یکسان بماند.
const tkFixed=o=>tkMisc(o)||tkPz(o);
// v137.6 خواسته صاحب اپ، کلید جستجو انتخاب دقیق یا نام تازه را در همین پله نگه می‌دارد.
function tkMiscEnter(o){
  const q=clean($('stI')?.value||'');
  if(!q||tkCur()?.tko!==o)return;
  const names=tkSug(o),exact=names.find(n=>srN(n)===srN(q));
  if(!exact&&names.some(n=>srHit(n,q)))return;
  tkAdd(o,exact||q,1);tkAfter({tko:o})
}
/* v127.5 خواسته صاحب اپ: تیک واضح و جستجوی شرح سکه با اولویت نام دقیق */ function tkH(o,q){
  const T=tkSplit(o.ds),sel=new Set(T.map(srN)),qc=clean(q||''),Q=srQ(qc),L=tkSug(o);
  const rest=L.filter(n=>!sel.has(srN(n))&&srHit(n,Q));
  if(Q)rest.sort((a,b)=>srRank(a,Q)-srRank(b,Q));
  const add=Q&&!sel.has(Q.s)&&!L.some(n=>srN(n)===Q.s);
  // v136.4 خواسته صاحب اپ، هنگام جستجوی نام بعدی تیک‌های انتخاب قبلی در دید بمانند.
  const C=(n,on)=>`<button type="button" class="stlbc${on?' on':''}" aria-pressed="${!!on}" data-act="stTk" data-v="${esc(n)}"><i>${on?ic('check'):''}</i><span>${srHl(n,Q)}</span></button>`;
  return `<div class="stlbs${tkFixed(o)?' tkStable':''}">${tkManageH(o,L)}${T.map(n=>C(n,1)).join('')}${rest.slice(0,60).map(n=>C(n,0)).join('')}${add?`<button type="button" class="stlbc nw" data-act="stTkAdd">${ic('plus')}<span>افزودن «${esc(qc)}»</span></button>`:''}${!L.length&&!T.length&&!Q?'<span class="stlbe">شرح تازه بنویسید و بعدی بزنید</span>':''}</div>`}
// v138.0 خواسته صاحب اپ، لمس گزینه‌های شرح و دکمه‌های همین پله در سافاری
function tkNativeTap(e,b){
  // v140.2 خواسته صاحب اپ، لمس بعدی و تیک ردیف تبدیل به قلک با صفحه‌کلید باز.
  if(e.pointerType==='touch'&&ckJarEditors.has(sv?.qa?.x))return true;
  // v139.5 خواسته صاحب اپ، در پلهٔ موجودی، لمس ورودی سکه یا بعدیِ وزن و تعداد در سافاری به کلیک برسد.
  if(e.pointerType==='touch'&&b.matches('.lotRow,.lotMore,.stnx,.stp')&&b.closest('.stw')?.querySelector('.docStock'))return true;
  // v139.0 خواسته صاحب اپ، در ماندهٔ قبلی لمس «بعدی» و تأیید شرح در سافاری به کلیک برسد.
  if(e.pointerType==='touch'&&sv?.qa?.pv&&b.matches('.stnx,.stp,[data-act=stFin]'))return true;
  // v138.5 خواسته صاحب اپ، در ویرایش حواله هم لمس بعدی و ذخیره در سافاری به کلیک برسد.
  if(e.pointerType==='touch'&&b.matches('.stnx,.stp')&&depTransferEditors.has(sv?.qa?.p))return true;
  return e.pointerType==='touch'&&(b.matches('.stdel.docTrash')||tkFixed(sv?.qa?.x||sv?.qa)&&b.matches('.stnx,.stp,.stlbc,.tkTools'))
}
function tkPaint(o,q){const G=$('stTk');if(!G)return;
  if(G._tkPress){G._tkPress.repaint=true;return}
  G.innerHTML=tkH(o,q);const R=G.querySelector('.stlbs');if(R)R.scrollLeft=0;const I=$('stI');G.querySelectorAll('.stlbc').forEach(b=>{b.onpointerdown=b.onmousedown=e=>{if(I&&document.activeElement===I&&!tkNativeTap(e,b))e.preventDefault()}})}
// v136.4 خواسته صاحب اپ، صفحه‌کلید اندروید گاهی پس از لمس نام کلیک نمی‌فرستد.
// لمس را روی همان نام تمام کن، حتی اگر پایان تایپ فهرست را دوباره ساخته باشد.
function tkTouchStart(e){
  const b=e.target.closest('button[data-act="stTk"],button[data-act="stTkAdd"]');
  if(!b||b.disabled||e.touches.length!==1)return;
  const start=e.touches[0],current=docFormGuard(),o=tkCur()?.tko;
  const input=$('stI'),query=input?.value,act=b.dataset.act,name=b.dataset.v,pressed=b.getAttribute('aria-pressed');
  // v137.6 خواسته صاحب اپ، تا پایان لمس، تکمیل کلمه توسط کیبورد نام زیر انگشت را عوض نکند.
  const list=tkFixed(o)?b.closest('#stTk'):null;
  if(list?._tkPress){list._tkPress.multi=true;return}
  const press=list?(list._tkPress={}):null;
  // v138.0 خواسته صاحب اپ، با شروع لمس تازه، محافظ کلیک تکراری قبلی برداشته شود.
  list?._tkClear?.();
  let moved=false;
  const far=p=>Math.hypot(p.clientX-start.clientX,p.clientY-start.clientY)>10;
  const move=ev=>{if(ev.touches.length!==1||far(ev.touches[0]))moved=true};
  const end=ev=>{
    b.removeEventListener('touchmove',move);
    b.removeEventListener('touchend',end);
    b.removeEventListener('touchcancel',end);
    if(list)list._tkPress=null;
    const valid=()=>current()&&o&&tkCur()?.tko===o&&input===$('stI');
    let picked=false;
    try{
      if(ev.type!=='touchend'||!ev.cancelable&&!list)return;
      if(ev.cancelable)ev.preventDefault(); // کلیک دوم مرورگر روی گزینهٔ جایگزین اجرا نشود.
      const p=ev.changedTouches[0];
      if(moved||press?.multi||ev.touches.length||!p||p.identifier!==start.identifier||far(p)||!valid()||
         !$('ov').classList.contains('hide'))return;
      const hit=document.elementFromPoint(p.clientX,p.clientY)?.closest('#stTk button');
      if(!hit||hit.dataset.act!==act||hit.dataset.v!==name||hit.getAttribute('aria-pressed')!==pressed)return;
      if(act==='stTkAdd'&&query!==input.value)return;
      // v138.0 خواسته صاحب اپ، وقتی پایان لمس قابل لغو نیست هم نام زیر انگشت انتخاب شود.
      // اگر مرورگر پس از بازسازی فهرست کلیک هم فرستاد، همان لمس گزینهٔ دوم را تغییر ندهد.
      if(list&&!ev.cancelable){
        const clear=()=>{list.removeEventListener('click',duplicate,true);clearTimeout(timer);delete list._tkClear};
        const duplicate=event=>{
          if(!event.isTrusted||!event.detail||far(event))return;
          event.preventDefault();event.stopImmediatePropagation();clear()
        };
        const timer=setTimeout(clear,480);
        list.addEventListener('click',duplicate,true);list._tkClear=clear
      }
      hit.click();picked=true
    }finally{
      if(!picked&&press?.repaint&&valid()&&list===$('stTk'))tkPaint(o,input.value)
    }
  };
  b.addEventListener('touchmove',move,{passive:true});
  b.addEventListener('touchend',end,{passive:false});
  b.addEventListener('touchcancel',end,{passive:true})
}
const tkCur=()=>{if(!sv||!sv.qa)return null;const S=stSteps(),s=S[Math.min(sv.qa.st||0,S.length-1)];return s&&s.tko?s:null};
/* نام‌ها را به شرح اضافه می‌کند (تکراری نه)؛ پارسیان: نام تازه به فهرست مشترک آزمایشگاه‌ها هم می‌رود */
function tkAdd(o,v,keep){const T=tkSplit(o.ds),S=new Set(T.map(srN));tkSplit(v).forEach(n=>{if(S.has(srN(n)))return;T.push(n);S.add(srN(n));if(keep&&tkPz(o)&&typeof labAdd==='function')labAdd(n)});o.ds=tkJoin(T)}
/* متن مانده در فیلد = نام تازه (پیش از رفتن به پله دیگر یا ثبت) */
function stTkC(){const s=tkCur();if(!s)return;const I=$('stI'),q=clean(I?I.value:sv.qa.dq||'');sv.qa.dq='';if(I)I.value='';if(q){
  const o=s.tko,coin=tkPz(o)||(XA[o.a]||{}).k==='c';
  // v127.5 خواسته صاحب اپ: تکه نام جستجوشده شرح تازه نشود؛ افزودن صریح همچنان ممکن است
  if((coin||tkMisc(o))&&tkSug(o).some(n=>srHit(n,q))&&!tkSug(o).some(n=>srN(n)===srN(q)))return;
  tkAdd(o,q);svKeep()}}
function tkAfter(s,keepList=false){const I=$('stI');sv.qa.dq='';if(I){I.value='';try{I.focus({preventScroll:true})}catch(_){}}svKeep();stPaint();if(!keepList)tkPaint(s.tko,'');try{navigator.vibrate&&navigator.vibrate(6)}catch(_){}}
ACT.stTk=(d,e)=>{const s=tkCur();if(!s)return;const o=s.tko,n=clean(d.v||''),T=tkSplit(o.ds),i=T.findIndex(z=>srN(z)===srN(n));if(i>=0)T.splice(i,1);else T.push(n);o.ds=tkJoin(T);
  // v137.6 خواسته صاحب اپ، پس از انتخاب، جستجو خالی و آمادهٔ نام بعدی است. بدون جستجو جای گزینه ثابت می‌ماند.
  const button=tkFixed(o)&&!$('stI')?.value&&e?.target?.closest('#stTk [data-act=stTk]');
  if(button){
    const on=i<0;
    button.classList.toggle('on',on);button.setAttribute('aria-pressed',String(on));
    button.querySelector('i').innerHTML=on?ic('check'):''
  }
  tkAfter(s,!!button)
};
ACT.stTkAdd=()=>{const s=tkCur();if(!s)return;const I=$('stI'),q=clean(I?I.value:sv.qa.dq||'');if(!q)return;tkAdd(s.tko,q,1);tkAfter(s);toast('«'+q+'» به شرح اضافه شد')};

// v132.5 خواسته صاحب اپ، مدیریت جمعی پیشنهادها؛ شرح ثبت‌شده و فهرست کالاها دست نمی‌خورند.
const tkScope=k=>k==='x:gold:pz'?'i:سکه پارسیان':k;
const tkId=n=>'@'+srN(n);
const tkRemoved=k=>cfgRec()?.dsHidden?.[tkScope(k)]||{};
const tkSug=o=>{
  const hidden=tkRemoved(dsKey(o));
  return tkSource(o).filter(n=>!hidden[tkId(n)])
};
const tkEditOk=undo=>can(undo?'undo':'del');
function tkManageH(o,L){
  if(!tkEditOk(false)&&!tkEditOk(true)||!L.length&&!Object.keys(tkRemoved(dsKey(o))).length)return '';
  return `<button type="button" class="tkTools" data-act="tkManage" title="مدیریت شرح‌ها" aria-label="حذف و بازگردانی شرح‌ها" aria-haspopup="dialog">${ic('trash')}</button>`
}
function tkPanel(){
  const m=$('tkPanel')?.model,s=tkCur();
  return m&&s?.tko===m.o&&m.key===tkScope(dsKey(m.o))?m:null
}
function tkSelection(m){
  const b=$('tkApply'),n=m.ids.size;
  b.disabled=!n||!tkEditOk(m.undo);
  // v138.0 خواسته صاحب اپ، آیکون حذف شرح با تعداد انتخاب‌ها، بازگردانی مثل قبل
  b.setAttribute('aria-label',(m.undo?'بازگردانی':'حذف')+(n?' '+fmt(n):'')+' شرح');
  b.title=b.getAttribute('aria-label');
  b.innerHTML=m.undo?ic('undo')+'بازگردانی'+(n?' '+fmt(n):''):ic('trash')+(n?'<em>'+fmt(n)+'</em>':'');
  b.classList.toggle('restore',m.undo)
}
function tkChoices(){
  const m=tkPanel();if(!m)return;
  const Q=srQ($('tkSearch').value),gone=tkRemoved(m.key);
  const names=m.undo?Object.values(gone):tkSug(m.o);
  const L=names.filter(n=>srHit(n,Q));
  $('tkList').innerHTML=L.map(n=>{
    const yes=m.ids.has(tkId(n));
    return `<button type="button" data-act="tkMark" data-v="${esc(n)}" aria-pressed="${yes}"><i>${ic('check')}</i><span>${srHl(n,Q)}</span></button>`
  }).join('')||`<div class="empty">${Q?'شرح پیدا نشد':m.undo?'شرح حذف‌شده‌ای نیست':'پیشنهادی باقی نمانده'}</div>`;
  $('tkList').scrollTop=0;tkSelection(m)
}
ACT.tkManage=()=>{
  const s=tkCur();if(!s||!tkEditOk(false)&&!tkEditOk(true))return;
  const o=s.tko,key=tkScope(dsKey(o)),gone=tkRemoved(key),undo=!tkEditOk(false)||(!tkSug(o).length&&tkEditOk(true));
  const title=o.k||o.cat||XA[o.a]?.t||'این کالا';
  sheet(`<div class="sh-h"><div><b>مدیریت شرح‌ها</b><small class="shsub">${esc(title)}</small></div><button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>
    <button class="xgo" id="tkApply" data-act="tkApply" disabled></button>
    <div id="tkPanel"><div class="seg">${['پیشنهادها','حذف‌شده‌ها'].map((l,i)=>`<button type="button" data-act="tkTab" data-i="${i}" class="${i===+undo?'on':''}" aria-pressed="${i===+undo}">${ic(i?'undo':'list')}${l} ${fmt(i?Object.keys(gone).length:tkSug(o).length)}</button>`).join('')}</div>
    <div class="fsearch">${ic('search')}<input type="search" id="tkSearch" aria-label="جستجوی شرح" placeholder="جستجوی شرح…" autocomplete="off"></div>
    <small id="tkHint"></small><div id="tkList"></div></div>`);
  $('tkPanel').model={o,key,ids:new Set(),undo};
  $('tkSearch').oninput=tkChoices;ACT.tkTab({i:+undo})
};
ACT.tkTab=d=>{
  const m=tkPanel();if(!m)return;
  m.undo=!!+d.i;m.ids.clear();$('tkSearch').value='';
  for(const b of $('tkPanel').querySelectorAll('[data-act=tkTab]')){
    const on=+b.dataset.i===+m.undo;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)
  }
  $('tkHint').textContent=!tkEditOk(m.undo)?'مجوز این کار را ندارید.':'فقط پیشنهادهای این کالا برای همه تغییر می‌کند. شرح سندها حفظ می‌شود.';
  tkChoices()
};
ACT.tkMark=(d,e)=>{
  const m=tkPanel(),b=e.target.closest('[data-act=tkMark]');if(!m||!b||!tkEditOk(m.undo))return;
  const id=tkId(d.v);if(m.ids.has(id))m.ids.delete(id);else m.ids.add(id);
  b.setAttribute('aria-pressed',m.ids.has(id));tkSelection(m)
};
ACT.tkApply=()=>{
  const m=tkPanel();if(!m||!m.ids.size||!tkEditOk(m.undo))return;
  const gone={...tkRemoved(m.key)},names=m.undo?Object.values(gone):tkSug(m.o);
  const selected=names.filter(n=>m.ids.has(tkId(n)));if(!selected.length){closeSheet();return}
  for(const n of selected){if(m.undo)delete gone[tkId(n)];else gone[tkId(n)]=n}
  const r=cfgRec(1);r.dsHidden={...r.dsHidden,[m.key]:gone};saveCu();
  const msg=fmt(selected.length)+' شرح '+(m.undo?'بازگردانده شد':'از پیشنهادها حذف شد');
  logA('edit','پیشنهادهای شرح',msg+' · '+selected.join('، '));
  closeSheet();
  // عبارت جستجو بعد از حذف با زدن «بعدی» به شرح ردیف اضافه نشود.
  sv.qa.dq='';if($('stI'))$('stI').value='';svKeep();tkPaint(m.o,'');toast(msg)
};
