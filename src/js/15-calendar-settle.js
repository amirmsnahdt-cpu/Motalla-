/* ===== تقویم شمسی (ماهانه) ===== */
let cal={y:1405,m:1,sel:'',cb:null};
function openCal(iso,cb,o){const[y,m]=g2j(iso);cal={y,m,sel:iso,cb,o:o||{}};// v140.4 خواسته صاحب اپ، تقویم معاملات روز در همان پنجره و بدون انیمیشن بستن و باز شدن.
  if(!o?.inPlace||$('ov').classList.contains('hide'))return sheet(calHTML());
  const box=$('sheet');
  box.classList.remove('swap');
  box.innerHTML=calHTML();
  box.scrollTop=0
}
function calHTML(){const{y,m}=cal,n=jDays(y,m),[gy,gm,gd]=j2g(y,m,1),first=(new Date(gy,gm-1,gd).getDay()+1)%7,t=todayISO(),cells=[],HS=typeof cevHolSet==='function'?cevHolSet(y,m):null;/* v122.2: تعطیل رسمی قرمز (بانک‌ها بسته) */
  for(let i=0;i<first;i++)cells.push('<span></span>');
  for(let d=1;d<=n;d++){const[a,b,c]=j2g(y,m,d),iso=a+'-'+p2(b)+'-'+p2(c);cells.push(`<button class="cd${iso===cal.sel?' on':''}${iso===t?' td':''}${cal.o&&cal.o.marks&&cal.o.marks.has(iso)?' mk':''}${(cells.length%7)===6?' fr':''}${HS&&HS.has(iso)?' hl':''}" data-act="calPick" data-iso="${iso}">${toFa(d)}</button>`)}
  const q=(o,l)=>{const iso=isoAdd(t,o);return `<button class="cq${iso===cal.sel?' on':''}" data-act="calPick" data-iso="${iso}">${l}</button>`};
  const O=cal.o||{};return `<div class="sh-h"><div><b>${O.title||'تاریخ واریز'}</b>${O.sub?`<small class="shsub">${O.sub}</small>`:''}</div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="cqs">${(O.q||[[0,'امروز'],[1,'فردا'],[2,'پس‌فردا']]).map(([o,l])=>q(o,l)).join('')}</div>${O.top||''}
  <div class="calh"><button class="ib0" data-act="calMv" data-d="-1" aria-label="ماه قبل">${ic('back')}</button><b>${JM[m-1]} ${toFa(y)}</b><button class="ib0" data-act="calMv" data-d="1" aria-label="ماه بعد">${ic('back').replace('class="i"','class="i flip"')}</button></div>
  <div class="calw">${['ش','ی','د','س','چ','پ','ج'].map(w=>`<span>${w}</span>`).join('')}</div><div class="calg">${cells.join('')}</div>${typeof cevCalH==='function'?cevCalH(y,m):''}`}
ACT.calMv=d=>{let m=cal.m+(+d.d),y=cal.y;if(m<1){m=12;y--}if(m>12){m=1;y++}cal.m=m;cal.y=y;$('sheet').innerHTML=calHTML()};
ACT.dpQ=d=>{setDp(isoAdd(todayISO(),+d.o),dp.t);buildWheels()};
ACT.calPick=d=>{const cb=cal.cb;cal.sel=d.iso;if(!cal.o?.inPlace||!cb)closeSheet();if(cb)cb(d.iso)};

ACT.entCommit=()=>entCommit();
ACT.entDraftOff=()=>{eD=null;const v=$('view'),y=v.scrollTop;render();v.scrollTop=y};
ACT.entPay=()=>{const x=entRow();openCal((x&&x.payDate)||todayISO(),v=>{tmpISO=v;dpMode='epay';ACT.dok()})};
ACT.entEditOn=()=>{const x=entRow();if(!x)return;const e=entries.find(y=>y.id===x.id);fPay=(e&&(e.payDate||e.entryDate))||todayISO();entEdit=true;render();$('view').scrollTop=0};
ACT.eePay=()=>openCal(fPay||todayISO(),iso=>{fPay=iso;const l=$('eePayL');if(l)l.textContent=payLab(iso)+'، '+dates(iso).fa});
ACT.entEditOff=()=>{entEdit=false;render()};
ACT.entSave=()=>entSave();
ACT.eeT=d=>{eeTitle=d.t;$('ettl').innerHTML=eeTitles()};
function entSetSt(id,st){const e=entries.find(y=>String(y.id)===String(id));if(!e)return;const q=entBI(e);if(!q){toast('این واریزی هنوز ارسال نشده است',true);return}if(q.b.closed){toast('لیست این واریزی بسته شده؛ از پیگیری بازش کنید',true);return}
  const old=q.it.st;q.it.st=st;q.it.at=new Date().toISOString();saveB();const v=$('view'),y=v.scrollTop;render();v.scrollTop=y;
  toast(st==='ok'?'«'+fullName(e)+'» تسویه شد ✓':'تأیید «'+fullName(e)+'» برداشته شد','', 'برگرداندن',()=>{q.it.st=old;saveB();const v2=$('view'),y2=v2.scrollTop;render();v2.scrollTop=y2})}
ACT.entOk=d=>entSetSt(d.id,'ok');
ACT.entUnok=d=>entSetSt(d.id,'pending');
ACT.entEditGo=d=>{ACT.openEnt(d);ACT.entEditOn()};
ACT.fPay=d=>{fPay=d.iso;updPay()};
ACT.fPayPick=()=>openCal(fPay||payDef(),iso=>ACT.fPay({iso}));
/* v91.9 (گزارش صاحب اپ: «برای مانده یک سند و حساب جدا باز شد؛ مانده باید در همان حساب باشد»): «مانده» یک واریزی تازه نیست، بخشی از همان واریزی است —
   زدن روی ردیف مانده (لیست واریز، جستجو، حساب مشتری…) همان صفحه واریزی اصلی را باز می‌کند و ردیف مانده در «پرداخت این واریزی» چشمک می‌زند */
/* v122.5 (صاحب اپ: «در مشخصات واریزی نوع کالایی که خریداری شده را نشان نمی‌دهد»): هر بخش جداشده (نه فقط مانده) هم صفحه واریزی اصلی را باز می‌کند —
   صفحه یک بخش فقط مبلغ همان بخش را داشت، اقلام خرید (روی ریشه) و جمع کل خانواده را نه؛ ردیف همان بخش در «پرداخت این واریزی» چشمک می‌زند */
const remRootOf=id=>{const e=entries.find(z=>String(z.id)===String(id));if(!e||e.splitOf==null)return null;const r=entries.find(z=>!z.del&&z.id===e.splitOf);return r&&validated().some(y=>y.id===r.id)?r:null};
ACT.openEnt=d=>{{const r=remRootOf(d.id);if(r){const pid=d.id;d={...d,id:r.id};pyFlash=isNaN(+pid)?pid:+pid;setTimeout(()=>{pyFlash=null},1800);setTimeout(()=>{const el=document.querySelector('#py7 .py7r.nw')||document.querySelector('#py7 .py7r.rm')||$('py7');if(el&&cur==='ent')try{el.scrollIntoView({block:'center',behavior:RM()?'auto':'smooth'})}catch(_){}},420)}}
  {const e0=entries.find(z=>String(z.id)===String(d.id));if(e0&&typeof depDocHeal==='function')depDocHeal(e0)}
  /* v110.7 (صاحب اپ، صفحه واریزی ۲۸۷۷: «سند ۵۰ باید اینجا در قسمت پرداخت واریزی بخورد، نه آن‌جا»): با باز کردن واریزی، حوالهٔ رسیددارِ سندش خودکار تسویهٔ همین واریزی می‌شود (15zz-zzzd) */
  {const e0=entries.find(z=>String(z.id)===String(d.id)),r0=e0&&(e0.splitOf!=null?entries.find(z=>z.id===e0.splitOf):e0);if(r0&&r0.wd&&typeof rsConv==='function'){const D=depDoc(r0);if(D&&rsCands(D.c,D.t).length&&rsDep(D.c,D.t))rsConv(D.c.id,D.t.id)}}
  if(cur==='inv'&&invV)DST.push({k:'inv',inv:{...invV},cu:custId,p:PARENT.inv});entItSync(entries.find(z=>String(z.id)===String(d.id)),true)/* v72.0: ردیف‌های کهنه قبل از این نسخه با باز کردن درست می‌شوند */;entId=d.id;entEdit=false;eD=null;PARENT.ent=['find','part','srcview','batch','list','split1','lday','cust','inv','bank'].includes(cur)?cur:cur==='sell'&&custId?'cust':'home';go('ent')};
/* v70.2: دکمه حذف حالا در سرتیتر است؛ برای جلوگیری از زدن اشتباهی، تأیید می‌خواهد (به سطل بازیابی می‌رود) */
ACT.entDel=d=>{const x=entries.find(z=>String(z.id)===String(d.id));if(!x)return;if(typeof wdMergeDel==='function'&&wdMergeDel(x,()=>{closeSheet();navBack=true;go(PARENT.ent||'home')}))return;askConfirm('واریزی «'+fullName(x)+'» ('+fmt(x.amount)+' تومان) حذف شود؟ به سطل بازیابی می‌رود.','حذف',()=>{closeSheet();navBack=true;go(PARENT.ent||'home');delEntry(d.id)})};
ACT.fF=d=>{fF=d.f;fN=120;render()};
ACT.arcCal=()=>{const M=new Set();validated().forEach(r=>{M.add(PD(r));M.add(r.entryDate)});openCal(arcD||qDate(arcQ)||todayISO(),iso=>{arcD=iso;arcQ='';render();$('view').scrollTop=0},{title:'لیست‌های کدام روز؟',sub:'روزهای نقطه‌دار لیست دارند',q:[[-1,'دیروز'],[0,'امروز'],[1,'فردا']],marks:M})};
ACT.arcClr=()=>{arcQ='';arcD='';arcN=120;render()};
/* v66.6: باز و بسته شدن کارت ماه بدون ساختن دوباره صفحه (انیمیشن ارتفاع با grid-rows؛ بستن: لیست‌ها جمع می‌شوند و کارت ماه در دید می‌ماند) */
ACT.arcMo=d=>{const k=+d.mo,box=document.querySelector(`.armo[data-mo="${k}"]`);if(!box){arcMo.has(k)?arcMo.delete(k):arcMo.add(k);render();return}
  const inn=box.querySelector('.armi'),h=box.querySelector('.armh');
  if(arcMo.has(k)){arcMo.delete(k);box.classList.remove('open');h.setAttribute('aria-expanded','false');
    const r=h.getBoundingClientRect();if(r.top<70)h.scrollIntoView({block:'start',behavior:RM()?'auto':'smooth'});
    clearTimeout(box._t);box._t=setTimeout(()=>{if(!box.classList.contains('open'))inn.innerHTML=''},RM()?0:420)}
  else{arcMo.add(k);clearTimeout(box._t);const L=listsData().filter(x=>arcMK(x.iso)===k);inn.innerHTML=L.map(listRowM).join('');
    void box.offsetHeight;box.classList.add('open');h.setAttribute('aria-expanded','true');
    if(!RM())inn.querySelectorAll('.arcd').forEach((el,i)=>el.animate([{opacity:0,translate:'0 -10px'},{opacity:1,translate:'0 0'}],{duration:340,delay:Math.min(i,8)*35,easing:'cubic-bezier(.32,.72,0,1)',fill:'backwards'}))}};
ACT.arcMore=()=>{if(!liteDone())arcN+=120;const r=$('arcRes');if(r)r.innerHTML=arcBody();else render()};
/* v90.9: ACT.cuStl قدیمی (پنجره «تسویه از فهرست واریزی‌ها») از اینجا برداشته شد — از v71.3 تعریف تازه در 15z-cu-find جایش را گرفته بود و این یکی هرگز اجرا نمی‌شد */
/* v65.0: از صفحه مشتری هم «سند دریافت» (همان پنل پرداخت، مرحله مبلغ) */
ACT.cuStlPick=d=>{const c=curCu(),r=validated().find(z=>String(z.id)===String(d.id));if(!c||!r)return;entId=r.id;PX={step:2,q:'',sel:{k:'cu',id:c.id},amount:Math.min(r.amount,cuBal(c).R<0?-cuBal(c).R:r.amount),tn:'',note:'',imgD:'',bz:false,dir:1};sheet(pxHTML());pxBind()};
/* v60.6: پرداخت‌کننده: همان جستجوی کامل صفحه مشتریان (همه مشخصات + افراد واریزی/خرید بدون حساب)، نتیجه زیر همان فیلد */
let STP=[];
function stlChips(){cuWPRe();const z=stl,L=CU(),q0=(z.q||'').trim(),q=nzName(toEn(q0)),dOk=pDig(q0);
  if(z.cuId||z.newName)return '';
  /* v61.93 (خواسته صاحب اپ): بدون چیپ‌های زیر جستجو؛ زدن اول = فهرست آخرین حساب‌ها با مانده (بدون کیبورد)، زدن دوم = تایپ */
  if(!q){if(!z.open)return '';const M=L.slice().sort((a,b)=>String(b.lastAt||b.createdAt||'').localeCompare(String(a.lastAt||a.createdAt||''))).slice(0,8);
    return M.length?`<div class="stsug"><div class="stsh">آخرین حساب‌ها · برای جستجو دوباره بزنید</div>${M.map(c=>`<button class="stsr" data-act="stlCu" data-id="${c.id}">${cuAvH(c)}<span class="tx"><b>${esc(cuName(c))}</b><small>${[c.grp?esc(c.grp):'',c.phone?'<bdi dir="ltr">'+esc(toFa(c.phone))+'</bdi>':''].filter(Boolean).join('، ')||'حساب مشتری'}</small></span>${cuBalMini(c,cuWP.get(String(c.id)))}</button>`).join('')}</div>`:''}
  const C=L.filter(c=>cuHit(c,q,dOk)).sort((a,b)=>nzName(b.name).startsWith(q)-nzName(a.name).startsWith(q)).slice(0,6);STP=memPeople(q,dOk,6);/* v118.7 حساب‌های شبیه */const SM=C.length<4?cuSim(L,q,5,new Set(C.map(c=>String(c.id)))):[];
  const row=(act,data,av,m,name,sub,ex)=>`<button class="stsr" data-act="${act}" ${data}><span class="c6a${m?' m':''}">${esc(av)}</span><span class="tx"><b>${esc(name)}</b><small>${sub}</small></span>${ex||''}</button>`;
  const sub=o=>[o.phone?'<bdi dir="ltr">'+esc(toFa(o.phone))+'</bdi>':'',o.nid?'کد ملی <bdi dir="ltr">'+esc(toFa(o.nid))+'</bdi>':''].filter(Boolean).join('، ');
  return `<div class="stsug">${C.map(c=>row('stlCu',`data-id="${c.id}"`,userInit(c.name),0,cuName(c),[c.grp?esc(c.grp):'',sub(c)].filter(Boolean).join('، ')||'حساب مشتری',cuBalMini(c,cuWP.get(String(c.id))))).join('')}${SM.length?cuSimH(SM,q,'stsh')+SM.map(c=>row('stlCu',`data-id="${c.id}"`,userInit(cuName(c)),0,cuName(c),[c.grp?esc(c.grp):'',sub(c)].filter(Boolean).join('، ')||'حساب مشتری',cuBalMini(c,cuWP.get(String(c.id))))).join(''):''}
    ${STP.length?`<div class="stsh">از واریزی‌ها و خریدها</div>`+STP.map((p,i)=>row('stlMem',`data-i="${i}"`,userInit(p.name),1,p.name,[sub(p),p.n?fmt(p.n)+' واریزی':''].filter(Boolean).join('، ')||'بدون حساب')).join(''):''}
    ${!/^\d+$/.test(toEn(q0))&&!C.some(c=>nzName(c.name)===q)?`<button class="stsr nw" data-act="stlCu" data-id="new"><span class="c6a">+</span><span class="tx"><b>«${esc(q0)}»</b><small>نام تازه، بدون حساب</small></span></button>`:''}</div>`}
ACT.stlMem=d=>{const p=STP[+d.i];if(!p)return;stlRead();stl.cuId='';stl.name=p.name;stl.q=p.name;stl.newName=true;if(!stl.phone)stl.phone=p.phone||'';stlRe(1)};
/* v66.5 (خواسته صاحب اپ: «ویرایش تسویه مینیمال‌تر و قشنگ‌تر»): همان چیدمان پنل پرداخت —
   کارت مسیر «پرداخت‌کننده → فروشنده» (یا جستجو تا وقتی انتخاب نشده)، یک کادر مبلغ بزرگ با «کل مانده / طلب ما» و مانده زنده،
   فیلدهای اختیاری (تلفن، فاکتور، پیگیری، رسید، یادداشت) فقط وقتی مقدار دارند یا با یک لمس باز شوند؛ پایین ذخیره و یک ردیف کوچک دیدن رسید / حذف */
function stlRest(){const z=stl;if(z.bz)return Math.max(0,num(bz.d.amount||0)-(bz.d.settles||[]).reduce((a,o,i)=>i===z.i?a:a+(+o.amount||0),0));const e=stlE();if(!e)return 0;const own=z.i!=null&&(e.settles||[])[z.i]?+(e.settles[z.i].amount)||0:0;return Math.max(0,own+stlRoom(e))}
function stlHTML(){const z=stl,who0=z.bz?clean(bz.d.name||''):fullName(entRow()||{}),c=z.cuId&&custs.find(q=>String(q.id)===String(z.cuId)),sel=!!(c||z.newName),nm=c?cuName(c):z.name||'',rest=stlRest(),a=+z.amount||0,R=c?cuBal(c).R:0,owe=R<0?Math.min(rest,-R):0,M=z.more||{},ed=z.i!=null,K=stImgs(z),hasImg=!!(z.imgD||K.length);
  const chip=(v,t)=>v>0?`<button type="button" class="${a===v?'on':''}" data-act="stlAmt" data-v="${v}">${t} · ${fmt(v)}</button>`:'';
  const O=[['phone','شماره تماس','tel',!!z.phone&&!c],['inv','فاکتور فروش','inv',!!z.inv],['tn','شماره پیگیری','list',!!z.tn],['img','رسید','cam',hasImg],['note','یادداشت','edit',!!z.note]],on=k=>{const o=O.find(x=>x[0]===k);return o[3]||M[k]};
  const F={phone:`<div class="ef px8f"><label for="stP">شماره تماس</label><input id="stP" class="ltr" inputmode="tel" value="${esc(z.phone||'')}" autocomplete="off"></div>`,
    inv:`<div class="ef px8f"><label for="stI">فاکتور فروش</label><input id="stI" class="ltr" inputmode="numeric" value="${esc(z.inv||'')}" autocomplete="off"></div>`,
    tn:`<div class="ef px8f"><label for="stT">شماره پیگیری</label><input id="stT" class="ltr" inputmode="numeric" value="${esc(z.tn||'')}" autocomplete="off"></div>`,
    img:`<div class="ef px8f"><label>رسید</label><div class="stimg st9i${hasImg?' on':''}">${z.imgD?`<img src="${z.imgD}" alt="">`:K.length?`<img data-ik="${esc(K[0])}" alt="">`:`<i>${ic('cam')}</i>`}<span>${hasImg?(K.length>1?toFa(K.length)+' رسید · ':'')+'تغییر رسید':'عکس رسید'}</span>${phPair(null,{cls:'sm',attr:'data-stf="1"',multi:false})}</div></div>`,
    note:`<div class="ef px8f"><label for="stN">یادداشت</label><input id="stN" value="${esc(z.note||'')}" autocomplete="off"></div>`};
  const st=ed&&!z.bz?`<em class="st9s ${z.st==='wait'?'w':'k'}">${z.st==='wait'?'در انتظار تأیید':'تأیید شده'}</em>`:'';
  return `<div class="px7w px8 st9"><div class="sh-h"><div><b>${ed?'ویرایش تسویه':'تسویه از مشتری'} ${st}</b><small class="shsub">مشتری مستقیم به «${esc(who0)}» پرداخت کرده · از مانده بانکی کم می‌شود</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  ${sel?`<div class="px8r"><button type="button" class="px8p" data-act="stlCu" data-id="" aria-label="تغییر پرداخت‌کننده"><span class="py7a${c?'':' m'}">${esc(userInit(nm||'؟'))}</span><span class="tx"><small>پرداخت‌کننده</small><b>${esc(nm)}</b><em>${c&&c.phone?'<bdi dir="ltr">'+esc(toFa(c.phone))+'</bdi> · ':''}${c?(R?`<b class="${R<0?'r':'b'}">${R<0?'طلب ما':'بدهی ما'} ${fmt(Math.abs(R))}</b>`:'حساب تسویه است'):'بدون حساب'}</em></span><span class="px8ch">تغییر</span></button>
    <span class="px8ar" aria-hidden="true">${ic('down')}</span>
    <div class="px8p to"><span class="py7a">${esc(userInit(who0||'؟'))}</span><span class="tx"><small>به</small><b>${esc(who0)}</b><em>مانده بانکی ${fmt(rest)}</em></span></div></div>`
  :`<div class="ef st9q"><label for="stQ">پرداخت‌کننده</label><div class="fsearch stq">${ic('search')}<input id="stQ" type="search" enterkeyhint="search" value="${esc(z.q||'')}" placeholder="نام، تلفن یا گروه مشتری…" autocomplete="off"></div><div id="stCs">${stlChips()}</div></div>`}
  <div class="px8a"><small>مبلغ پرداختی</small><label class="px8i"><input id="stA" class="ltr" inputmode="numeric" autocomplete="off" enterkeyhint="done" aria-label="مبلغ" value="${a?a.toLocaleString('en-US'):''}"><i>تومان</i></label>
    <div class="px7qa px8q">${chip(rest,'کل مانده')}${owe&&owe!==rest?chip(owe,'به اندازه طلب ما'):''}</div><div class="px8l" id="stAv"></div></div>
  ${O.some(o=>!on(o[0]))?`<div class="px8m">${O.filter(o=>!on(o[0])).map(([k,t])=>`<button type="button" data-act="stlMore" data-f="${k}">${ic('plus')}<span>${t}</span></button>`).join('')}</div>`:''}
  <div class="px8fs">${O.filter(o=>on(o[0])).map(o=>F[o[0]]).join('')}</div>
  ${z.bz?`<button class="xgo" data-act="bzStlSave">${ic('check')} ${ed?'ذخیره تسویه':'افزودن تسویه'}</button>`:`<button class="xgo" data-act="stlSave">${ic('check')} ${ed?'ذخیره تغییرات':'ثبت و کسر از مانده'}</button>`}
  ${ed&&!z.bz&&((c&&!isPy(c))||stlDoc())?`<div class="st9a st9n">${c&&!isPy(c)?`<button data-act="stlCuGo">${ic('users')}<span>حساب مشتری</span></button>`:''}${stlDoc()?`<button data-act="stlDocGo">${ic('inv')}<span>دیدن سند</span></button>`:''}</div>`:''}
  ${ed&&!z.bz?`<div class="st9a">${K.length?`<button data-act="stlImg">${ic('eye')}<span>دیدن رسید</span></button>`:''}<button class="d" data-act="stlDel">${ic('trash')}<span>حذف این تسویه</span></button></div>`:''}</div>`}
/* v66.5 (خواسته صاحب اپ): از پنجره تسویه مستقیم به حساب مشتری و سند همان تسویه */
function stlDoc(){const z=stl;if(!z)return null;const f=(cu,tx)=>{const c=custs.find(q=>String(q.id)===String(cu)),t=c&&(c.txs||[]).find(q=>String(q.id)===String(tx)&&!q.del);return t?{cu:c.id,tx:t.id}:null};return (z.byInv&&f(z.byInv.cu,z.byInv.tx))||(z.cuId&&z.txId&&f(z.cuId,z.txId))||null}
ACT.stlCuGo=()=>{const id=stl&&stl.cuId;if(!id||isPy(custs.find(x=>String(x.id)===String(id))))return;stl=null;closeSheet();custId=id;go('cust')};
ACT.stlDocGo=()=>{const D=stlDoc();if(!D)return;stl=null;invOpen(D.cu,D.tx)};
function stlAv(){const A=$('stA'),h=$('stAv');if(!A||!h)return;const a=num(A.value),r=stlRest();stl.amount=a;h.className='px8l'+(a>r?' bad':a?' ok':'');h.innerHTML=!a?'':a>r?'بیشتر از مانده بانکی ('+fmt(r)+')':`<span>مانده بانکی بعد از این <b>${fmt(r-a)}</b></span>`;document.querySelectorAll('#sheet .px8q button').forEach(b=>b.classList.toggle('on',+b.dataset.v===a))}
function stlRe(dir){const sh=$('sheet');sh.innerHTML=stlHTML();stlBind();phPaint(sh);const W=sh.querySelector('.st9');if(dir&&W&&!RM()&&W.animate)W.animate([{opacity:0,transform:`translateX(${dir*-16}px)`},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.9,.25,1)'})}
ACT.stlAmt=d=>{const A=$('stA');if(!A)return;A.value=(+d.v).toLocaleString('en-US');stlAv();const h=A.closest('.px8i');if(h&&!RM()&&h.animate)h.animate([{transform:'scale(1.03)'},{transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.9,.25,1)'})};
ACT.stlMore=d=>{stlRead();(stl.more=stl.more||{})[d.f]=1;stlRe(0);const f=[...document.querySelectorAll('#sheet .px8fs .px8f')].find(x=>x.querySelector(d.f==='img'?'#stF':'#st'+({phone:'P',inv:'I',tn:'T',note:'N'})[d.f]));if(!f)return;if(!RM()&&f.animate)f.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.9,.25,1)'});const i=f.querySelector('input:not([type=file])');if(i)i.focus();else{const fi=f.querySelector('input[type=file]');if(fi)fi.click()}};
function stlRead(){const g=id=>{const el=$(id);return el?el.value:undefined};if($('stQ')&&!stl.cuId)stl.q=g('stQ');if($('stP'))stl.phone=toEn(g('stP')).replace(/[^\d+]/g,'');if($('stI'))stl.inv=toEn(g('stI')).trim();if($('stA'))stl.amount=num(g('stA'));if($('stT'))stl.tn=toEn(g('stT')).trim();if($('stN'))stl.note=clean(g('stN'))}
function stlBind(){const Q=$('stQ'),A=$('stA'),F=$('stF');if(Q&&!stl.cuId&&!stl.newName){stl.open=0;const re=()=>{const c=$('stCs');if(c){c.innerHTML=stlChips();phPaint(c)}};
    kb2(Q,()=>!!stl.open||!!clean(Q.value),()=>{stl.open=1;re();try{$('stCs').scrollIntoView({block:'nearest',behavior:RM()?'auto':'smooth'})}catch(_){}});
    const out=e=>{if(!Q.isConnected){document.removeEventListener('pointerdown',out,true);return}if(!stl.open||clean(Q.value)||document.activeElement===Q)return;const w=Q.closest('.ef');if(w&&w.contains(e.target))return;stl.open=0;Q.readOnly=true;re()};document.addEventListener('pointerdown',out,true)}
  if(Q){Q.oninput=()=>{stl.q=Q.value;if(stl.cuId||stl.newName){stl.cuId='';stl.name='';stl.newName=false}clearTimeout(Q._t);Q._t=setTimeout(()=>{const c=$('stCs');if(c)c.innerHTML=stlChips()},120)};const C=$('stCs');if(C)C.onpointerdown=e=>{if(e.target.closest('.tch,.stsr'))e.preventDefault()}}if(A){A.oninput=()=>{const v=num(A.value);A.value=v?v.toLocaleString('en-US'):'';stlAv()};A.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();A.blur()}};stlAv()}
  document.querySelectorAll('#sheet input[data-stf]').forEach(F=>{F.onchange=async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;try{stl.imgD=await shrink(f);stlRead();(stl.more=stl.more||{}).img=1;stlRe(0)}catch(z){toast('این عکس خوانده نشد',true)}}})}
/* v72.0 (باگ گزارش‌شده: واریزی ۸ میلیون نوشته شده بود، به ۱۸ ویرایش شد، ولی ردیف بانکِ ارسال‌شده در «پرداخت این واریزی» و پیگیری ۸ ماند):
   ردیف پیگیری (batch item) هنگام ارسال از روی واریزی کپی می‌شود؛ ویرایش واریزی آن را به‌روز نمی‌کرد. اینجا مبلغ (و با info نام، فاکتور، شبا) دوباره از خود واریزی گرفته می‌شود.
   همان قاعده stlSync: مبلغ ردیف = مبلغ واریزی − تسویه مستقیم مشتری، total = مبلغ واریزی. فقط وقتی فرق دارد چیزی ذخیره می‌شود. */
// v138.1 خواسته صاحب اپ، نسخهٔ قبلی گاهی بعد از رد مبلغ اضافی، روی گوشی همان مبلغ را با شمارهٔ نسخهٔ درست نگه می‌داشت.
// فقط در حضور این الگو یک بار دادهٔ اصلی از سرور خوانده شود. مبلغِ محلی سند، مبنای بازنویسی بانک نیست.
function wdNeedsRefresh(){
  const sent=new Set();
  for(const b of batches)for(const it of b.items||[]){
    if(it&&+it.total>0&&+it.amount===+it.total-Number(it.settled||0))sent.add(String(it.id))
  }
  if(!sent.size)return false;
  const byCu=new Map(custs.filter(c=>c&&!c.del).map(c=>[String(c.id),c]));
  return entries.some(e=>{
    if(!e?.wd||e.del||!sent.has(String(e.id)))return false;
    const t=depDoc(e,byCu)?.t;
    if(!Array.isArray(t?.pays)||!t.pays.some(p=>p?.m==='nm'&&+p.amount<0))return false;
    const left=t.pays.reduce((n,p)=>p?.m==='wd'?n:n+Number(p?.amount),-Number(t.total));
    return +e.amount>left
  })
}
// v138.1 خواسته صاحب اپ، باز کردن واریزی و دریافت تغییرات سرور نباید مبلغ ارسالی بانک را دوباره از خرید ناخالص بسازد.
// در سند دارای حواله، سهم بانک قبلاً موقع ارسال کنترل شده است. در نبود سند کامل هم مبلغ را دست نمی‌زنیم.
function entItSync(e,info,byCu){
  if(!e||!e.sentBid)return false;
  const t=e.wd&&depDoc(e,byCu)?.t;
  const keepAmount=e.wd&&(!t||t.draft||t.review||t.wdMatch||!Array.isArray(t.pays)||t.pays.some(p=>p?.m==='nm'&&+p.amount<0));
  const st=stlSum(e),tot=+e.amount||0,rem=Math.max(0,tot-st);let ch=false;
  batches.forEach(b=>b.items.forEach(it=>{if(it.id!==e.id)return;
    if(!keepAmount&&(+it.amount!==rem||(it.total!=null&&+it.total!==tot))){it.amount=rem;it.total=tot;it.settled=st;it.settles=e.settles;ch=true}
    if(info){const bk=ibanBank(e.iban||'')||e.bank||'',V={name:e.name,title:e.title||'',code:e.code||'',iban:e.iban||'',bank:bk};for(const f in V)if((it[f]||'')!==V[f]){it[f]=V[f];ch=true}}}));
  if(ch)saveB();return ch}
/* همه ردیف‌های کهنه (از قبل از این نسخه، یا رسیده از گوشی دیگر) یکجا؛ بعد از هر همگام‌سازی. مثال واقعی: ردیف هنوز «بهاره جعفری · ۸٬۰۰۰٬۰۰۰» بود */
/* v84.8 (خواسته صاحب اپ: «از ریشه، دیگر چنین مشکلی نباشد»): واریزی‌ای که در یک لیست ارسال (batch) هست ولی نشانه ارسالش (sentBid)
   در همگام‌سازی گم شده، در لیست «تخصیص‌نیافته» دیده می‌شد و می‌شد دوباره فرستاد. نشانه از روی خود batch برگردانده می‌شود
   (فقط این جهت: حذف ارسال همیشه اول ردیف batch را برمی‌دارد، پس batch مرجع است). واریزی پاک‌شده دست نمی‌خورد */
function sentBidFix(){const IM=new Map();for(const b of batches)for(const x of b.items||[])if(!IM.has(x.id))IM.set(x.id,b.id);let n=0;
  for(const e of entries){if(e.del)continue;const bid=IM.get(e.id);if(bid!=null&&e.sentBid!==bid&&!(e.sentBid!=null&&batches.some(b=>b.id===e.sentBid&&(b.items||[]).some(x=>x.id===e.id)))){e.sentBid=bid;n++}}
  if(n)saveE();return n}
function entItSyncAll(){try{sentBidFix()}catch(_){}/* v88.9: بعد از هر داده تازه از سرور، نسخه‌های دوتایی یک سند و سند روز کارتخوان مرتب می‌شود */try{if(typeof posDaySyncQ==='function')posDaySyncQ()}catch(_){}
  // v138.1 خواسته صاحب اپ، هر بار همگام‌سازی فقط یک بار فهرست مشتریان را بساز.
  const byCu=new Map(custs.filter(c=>c&&!c.del).map(c=>[String(c.id),c]));
  let n=0;
  for(const e of entries)if(e.sentBid&&batches.some(b=>b.id===e.sentBid))try{if(entItSync(e,true,byCu))n++}catch(_){}
  return n
}
/* v90.9 (خواسته صاحب اپ: «مشتری کمتر از ۸۸۵ واریز کرد؛ بعد از ویرایش مبلغ باید مانده در نظر بگیرد که از حساب بانکی واریز کنم، ولی مستقیم
   به واریزی بانکی اضافه می‌کند»): مبلغ بخش بانکیِ ارسال‌شده (ردیف لیست پیگیری) با کم یا حذف شدن تسویه مشتری دیگر بزرگ نمی‌شود.
   اختلاف یک «مانده» می‌شود = بخش تازه همان واریزی (splitOf، بدون بانک، rem:1) که در لیست واریز «تخصیص‌نخورده» می‌آید و بانکش را
   خودتان انتخاب می‌کنید. برعکس، وقتی تسویه مشتری بیشتر شود اول از همین مانده آزاد کم می‌شود (بخش صفرشده برداشته می‌شود).
   قاعده داده عوض نشده: مبلغ ردیف لیست = مبلغ واریزی − تسویه‌ها؛ برای ثابت ماندنش مبلغ خود واریزی به اندازه مانده کم و به بخش مانده داده می‌شود
   (جمع خانواده همان می‌ماند). ردیف «ناموفق» ثابت نیست (پولی نرفته)؛ لیست بایگانی‌شده همیشه ثابت است. */
const stlSum=e=>(e&&e.settles||[]).reduce((s,z)=>s+(+z.amount||0),0);
const depBkFix=e=>{const q=e&&e.sentBid!=null?entBI(e):null;return q&&q.it.amount!=null&&(q.it.st!=='fail'||q.b.closed)?q:null};
const depFreeP=e=>{if(!e)return [];const A=depAllocSet();return entries.filter(z=>!z.del&&z.splitOf===e.id&&z.id!==e.id&&z.sentBid==null&&!A.has(String(z.id)))};
const depFreeSum=e=>depFreeP(e).reduce((a,z)=>a+(+z.amount||0),0);
/* جای خالی برای بیشتر شدن تسویه‌های مشتری: مانده بانکی خود واریزی (مگر واریز بانکی‌اش تأیید یا بایگانی شده باشد) + مانده آزاد */
// v138.0 خواسته صاحب اپ، سقف تسویه همان سهم باقیماندهٔ ردیف است. حوالهٔ قبلی دوباره قابل خرج نیست.
function stlRoom(e){
  if(!e||e.wd&&wdReviewOf(e))return 0;
  const total=wdCoverageOf(e)?.left??(+e.amount||0),q=depBkFix(e);
  return (q&&(q.it.st==='ok'||q.b.closed)?0:Math.max(0,total-stlSum(e)))+depFreeSum(e)
}
/* ساختن مانده یعنی «واریزی تازه (بخش)» + تغییر مبلغ واریزی؛ سرور همین دو مجوز را می‌خواهد */
const remCan=()=>isAdmin()||can('edit')||can('split');
const REMNO='واریز بانکی این واریزی ثبت شده؛ با این تغییر باید «مانده» جدا شود و حساب شما مجوز ویرایش واریزی ندارد';
function depRemAdd(e,d){const now=new Date().toISOString(),P=depFreeP(e);if(P.length){const p=P[P.length-1];p.amount=(+p.amount||0)+d;p.updatedAt=now;p.updatedBy=who();return p}
  const t=todayISO(),pd=e.payDate||e.entryDate||t,n={id:nid++,splitOf:e.id,name:e.name,title:e.title||'',code:e.code||'',iban:e.iban||'',card:e.card||'',bank:e.bank||'',holder:e.holder||'',phone:e.phone||'',nid:e.nid||'',entryDate:e.entryDate,payDate:pd>t?pd:t,amount:d,settles:[],note:'',rem:1,createdBy:who(),updatedBy:who(),updatedAt:now};entries.push(n);return n}
function depRemTake(e,need){let got=0;const now=new Date().toISOString(),dead=new Set();for(const p of depFreeP(e).reverse()){if(need<=0)break;const k=Math.min(+p.amount||0,need);if(!(k>0))continue;p.amount=(+p.amount||0)-k;p.updatedAt=now;p.updatedBy=who();need-=k;got+=k;if(!(p.amount>0))dead.add(p.id)}
  if(dead.size)entries=entries.filter(z=>!dead.has(z.id));return got}
// v137.6 خواسته صاحب اپ، تجدید تسویهٔ سنددار مبلغ حوالهٔ قبلی را به صف برنگرداند.
function stlSync(e){const st=stlSum(e),base=wdCoverageOf(e)?.left;let tot=base??(+e.amount||0),raw=tot-st,rem=Math.max(0,raw),ch=0;const q=depBkFix(e);
  if(q){const sent=+q.it.amount||0;
    // v138.0 خواسته صاحب اپ، هنگام ناهماهنگی دو طرف، تغییر رسید یا تأیید نباید مابه‌التفاوت ساختگی بسازد.
    if(e.wd&&base==null&&raw!==sent&&wdReviewOf(e))return 0;
    if(raw>sent){const d=raw-sent;e.amount=tot=tot-d;depRemAdd(e,d);rem=sent;ch=d}
    else if(raw<sent){const k=depRemTake(e,sent-raw);if(k){e.amount=tot=tot+k;rem=Math.max(0,tot-st);ch=-k}}}
  else if(raw<0){const k=depRemTake(e,-raw);if(k){e.amount=tot=tot+k;rem=Math.max(0,tot-st);ch=-k}}/* تسویه‌ها از مبلغ خود واریزی بیشتر شده و مانده آزاد هست */
  batches.forEach(b=>b.items.forEach(it=>{if(it.id===e.id){it.amount=rem;it.settled=st;it.settles=e.settles;it.total=tot}}));saveB();if(ch){alloc=null;saveE()}return ch}
// v132.7 خواسته صاحب اپ، تسویهٔ سنددار فقط با ویرایش هم‌زمان سند و تخصیص عوض شود.
ACT.stlOpen=d=>{const x=stlE();if(!x)return;const z=(x.settles||[])[+d.i];if(!z)return;if(z.byInv)return ACT.stlAmtEd({e:x.id,i:d.i});stl={...z,i:+d.i,q:z.cuId?'':z.name,newName:!z.cuId&&!!z.name};sheet(stlHTML());stlBind();phPaint($('sheet'))};
ACT.stlCu=d=>{stlRead();const clr=!d.id;if(d.id==='new'){stl.cuId='';stl.name=clean(stl.q||'');stl.newName=true}else if(clr){stl.cuId='';stl.name='';stl.q='';stl.newName=false}else{const c=custs.find(z=>String(z.id)===String(d.id));if(c){stl.cuId=c.id;stl.name=cuName(c);stl.newName=false;if(!stl.phone)stl.phone=c.phone||''}}stlRe(clr?-1:1);if(clr)setTimeout(()=>{const Q=$('stQ');if(Q){stl.open=1;const c2=$('stCs');if(c2){c2.innerHTML=stlChips();phPaint(c2)}}},60)};
ACT.stlImg=async()=>{const k=stl&&stl.img;if(!k)return;const v=await imgGet(k);if(!v){toast('عکس پیدا نشد',true);return}sheet(`<div class="sh-h"><b>رسید ${esc(stl.name||'')}</b><button class="x" data-act="stlBack">×</button></div><img src="${v}" class="rcpt" style="max-height:70vh" alt="رسید">`)};
ACT.stlBack=()=>{sheet(stlHTML());stlBind();phPaint($('sheet'))};
ACT.stlSave=async()=>{stlRead();const x=entRow(),e=x&&entries.find(z=>z.id===x.id);if(!e)return;const o0=stl.i!=null?(e.settles||[])[stl.i]:null,own0=o0?+o0.amount||0:0;const name=clean(stl.name||stl.q||'');if(!name){toast('پرداخت‌کننده را انتخاب یا نامش را بنویسید',true);return}const a=+stl.amount||0;if(!a){toast('مبلغ را وارد کنید',true);return}
  /* v90.9: بیشتر شدن تا «جای خالی» (مانده بانکیِ تأییدنشده + مانده آزاد)؛ کمتر شدن روی واریز بانکیِ ثبت‌شده = «مانده» */
  if(a>own0+stlRoom(e)){toast(stlBkLock(e)?STLLK:'جمع تسویه‌ها از مبلغ کل این واریزی بیشتر می‌شود',true);return}
  if(a<own0&&depBkFix(e)&&!remCan()){toast(REMNO,true);return}
  const S=e.settles=(e.settles||[]).slice();
  const now=new Date().toISOString(),old=stl.i!=null?S[stl.i]:null,z={...(old||{}),st:old?(old.st||'ok'):'wait',id:(old&&old.id)||nid++,name,phone:stl.phone||'',inv:stl.inv||'',amount:a,tn:stl.tn||'',note:stl.note||'',cuId:stl.cuId||'',date:(old&&old.date)||todayISO(),at:now,by:who()};
  if(stl.imgD){const k=newImgKey('stl:'+z.id);if(await imgPut(k,stl.imgD)){z.imgs=stImgs(z).concat([k]);z.img=z.imgs[0]}else toast('حافظه پر است؛ عکس ذخیره نشد',true)}
  if(old&&old.cuId&&old.txId){const oc=custs.find(c=>String(c.id)===String(old.cuId)),ot=oc&&(oc.txs||[]).find(t=>t.id===old.txId);if(ot){ot.del=true;oc.lastAt=now}}
  delete z.txId;if(z.cuId&&z.st!=='wait'&&!z.byInv){const c=custs.find(q=>String(q.id)===String(z.cuId));if(c){const t={id:nid++,type:'pin',kind:'',weight:0,ppg:0,amount:a,note:'تسویه واریزی «'+fullName(e)+'»'+(z.inv?' · فاکتور '+z.inv:'')+(z.tn?' · پیگیری '+z.tn:''),date:todayISO(),at:now,by:who(),entId:e.id,stlId:z.id,img:z.img||''};(c.txs=c.txs||[]).push(t);c.lastAt=now;z.txId=t.id;saveCu()}}
  if(old)S[stl.i]=z;else S.push(z);e.updatedAt=now;e.updatedBy=who();saveE();const rm=stlSync(e);logA('edit','تسویه از مشتری',fullName(e)+' ← '+name+' | '+fmt(a)+' تومان'+(rm>0?' | مانده '+fmt(rm):''));stl=null;closeSheet();const v=$('view'),y=v.scrollTop;render();v.scrollTop=y;const r=entRow();toast(rm>0?remMsg(rm):z.st==='wait'?'ثبت شد · از مانده کم شد، در انتظار تأیید':r&&r.full?'تسویه کامل شد ✓':'ثبت شد · مانده بانکی '+fmt(r?r.amount:0)+' تومان')};
const remMsg=d=>fmt(d)+' تومان «مانده» شد · بانکش را از همین صفحه یا لیست واریز انتخاب کنید';
ACT.stlDel=()=>{const x=entRow(),e=x&&entries.find(z=>z.id===x.id);if(!e||stl.i==null)return;if(depBkFix(e)&&!remCan()){toast(REMNO,true);return}askConfirm(depBkFix(e)?'این تسویه حذف شود؟ مبلغش «مانده» می‌شود (واریز بانکیِ ثبت‌شده عوض نمی‌شود) و بانکش را خودتان انتخاب می‌کنید.':'این تسویه حذف شود؟ مبلغ دوباره به مانده بانکی برمی‌گردد.','حذف',()=>{const S=e.settles=(e.settles||[]).slice(),old=S[stl.i];stlDocOff(old);if(old&&old.cuId&&old.txId){const oc=custs.find(c=>String(c.id)===String(old.cuId)),ot=oc&&(oc.txs||[]).find(t=>t.id===old.txId);if(ot){ot.del=true;oc.lastAt=new Date().toISOString();saveCu()}}S.splice(stl.i,1);e.updatedAt=new Date().toISOString();saveE();const rm=stlSync(e);stl=null;closeSheet();render();toast(rm>0?'تسویه حذف شد · '+remMsg(rm):'تسویه حذف شد')})};
ACT.ldRc=()=>{const P=ldPick();if(!P.G.length&&!P.FS.length){toast('واریزی‌ای انتخاب نشده',true);return}const items=P.G.flatMap(g=>g.rows).concat(P.FS.map(r=>({...r,img:false})));openRcpts(rcOf(items),'رسیدهای '+pdHead(ldKey))};
ACT.rcView=async d=>{const r=RC[+d.i];if(!r)return;const v=await imgGet(r.key);if(!v){toast('عکس پیدا نشد',true);return}sheet(`<div class="sh-h"><div><b>${esc(r.name)}</b><small class="shsub">${fmt(r.amount)} تومان${r.tn?' · پیگیری '+esc(r.tn):''}</small></div><button class="x" data-act="rcBack">×</button></div><img src="${v}" class="rcpt" style="max-height:62vh" alt="رسید"><div class="txacts"><label>${ic('edit')} تغییر رسید<input type="file" accept="image/*" data-rce="${d.i}" hidden></label><button data-act="rcSave1" data-i="${d.i}">${ic('down')} ذخیره</button><button data-act="rcShare1" data-i="${d.i}">${ic('open')} اشتراک</button></div>`)};
ACT.rcBack=()=>{if(RC.one){closeSheet();return}openRcpts(RC,RCT)};
ACT.rcSave1=async d=>{const r=RC[+d.i];if(r)rcDown(await rcFiles([r]))};
ACT.rcShare1=async d=>{const r=RC[+d.i];if(r)rcShare(await rcFiles([r]),r.name)};
ACT.rcSaveAll=async()=>rcDown(await rcFiles(RC));
ACT.rcShareAll=async()=>rcShare(await rcFiles(RC),RCT);
ACT.ldQClr=()=>{ldQ='';const v=$('view'),y=v.scrollTop;render();v.scrollTop=y};
function stlTx(e,z){if(z.byInv)return;/* تسویه ساخته‌شده از سند فروش: اثرش در خود سند است */const c=custs.find(q=>String(q.id)===String(z.cuId));if(!c)return;const now=new Date().toISOString(),t={id:nid++,type:'pin',kind:'',weight:0,ppg:0,amount:+z.amount||0,note:'تسویه واریزی «'+fullName(e)+'»'+(z.inv?' · فاکتور '+z.inv:'')+(z.tn?' · پیگیری '+z.tn:''),date:todayISO(),at:now,by:who(),entId:e.id,stlId:z.id,img:z.img||''};(c.txs=c.txs||[]).push(t);c.lastAt=now;z.txId=t.id;saveCu()}
function stlUntx(z){if(!z.cuId||!z.txId)return;const c=custs.find(q=>String(q.id)===String(z.cuId)),t=c&&(c.txs||[]).find(q=>q.id===z.txId);if(t){t.del=true;c.lastAt=new Date().toISOString();saveCu()}delete z.txId}
const stlE=()=>{const x=entRow();return x&&entries.find(z=>z.id===x.id)};
const stlDone=(e,msg)=>{e.updatedAt=new Date().toISOString();e.updatedBy=who();saveE();const rm=stlSync(e);const v=$('view'),y=v.scrollTop;render();v.scrollTop=y;toast(rm>0?remMsg(rm):msg)};
// v137.9 خواسته صاحب اپ، کشیدن ردیف و دکمهٔ تأیید هر دو وضعیت مبدأ و مقصد را هماهنگ کنند.
ACT.stlOk=d=>{
  const e=stlE(),z=e?.settles?.[+d.i];if(!z||!can('edit'))return;
  trConfirmPair({e:e.id,sid:z.id,amount:z.amount})
};
ACT.stlUnok=d=>{
  const e=stlE(),z=e?.settles?.[+d.i];if(!z||!can('edit'))return;
  const pair=trPair({e:e.id,sid:z.id,amount:z.amount});
  if(!pair)return trChanged();
  trSetPair(pair,false)
};
ACT.stlDelI=d=>{const e=stlE();if(!e)return;const z0=(e.settles||[])[+d.i];if(!z0)return;if(depBkFix(e)&&!remCan()){toast(REMNO,true);return}askConfirm((z0.st==='wait'?'این تسویه رد شود؟':'این تسویه حذف شود؟')+' مبلغ '+fmt(z0.amount)+(depBkFix(e)?' «مانده» می‌شود (واریز بانکیِ ثبت‌شده «'+fullName(e)+'» عوض نمی‌شود) و بانکش را خودتان انتخاب می‌کنید.':' دوباره به مانده «'+fullName(e)+'» برمی‌گردد.'),z0.st==='wait'?'رد':'حذف',()=>{const S=e.settles=(e.settles||[]).slice(),z=S[+d.i];if(!z)return;stlUntx(z);stlDocOff(z);S.splice(+d.i,1);stlDone(e,'مبلغ به مانده برگشت')})};
ACT.entTkF=d=>ACT.entTkQ({id:d.id,st:'fail'});
ACT.rcEntAll=d=>{const x=validated().find(z=>String(z.id)===String(d.id))||trClosed(d.id);if(!x)return;// v137.2 خواسته صاحب اپ، فهرست رسیدها مطابق کارت‌های پرداخت همان واریزی
  // v138.4 خواسته صاحب اپ، رسیدهای همین تفکیک هم با ردیف‌های آن یکی باشند.
  openRcpts(d.pay==='1'?depReceipts(x,depPayoutRows(depDocPay(x))):rcOfEnt(x),'رسیدهای '+fullName(x))};
ACT.fV=d=>{fV=d.v;fN=120;render()};
ACT.fG=d=>{fG=d.g;fN=120;render()};
ACT.fCal=()=>{const M=new Set(validated().map(fTK));const tg=k=>`<button class="${fG===k?'on':''}" data-act="fCalG" data-g="${k}">${k==='pay'?'تاریخ واریز':'تاریخ ثبت'}</button>`;
  openCal(fT||todayISO(),iso=>{fT=iso;fP='';fD='';fN=120;render();$('view').scrollTop=0},{title:'جستجوی تاریخ',sub:'روزهای نقطه‌دار واریزی دارند',q:[[-1,'دیروز'],[0,'امروز'],[1,'فردا']],marks:M,top:`<div class="seg calg2">${tg('entry')}${tg('pay')}</div>`})};
ACT.fCalG=d=>{fG=d.g;cal.o.marks=new Set(validated().map(fTK));cal.o.top=`<div class="seg calg2">${['entry','pay'].map(k=>`<button class="${fG===k?'on':''}" data-act="fCalG" data-g="${k}">${k==='pay'?'تاریخ واریز':'تاریخ ثبت'}</button>`).join('')}</div>`;$('sheet').innerHTML=calHTML()};
ACT.ldTog=d=>{ldOpen.has(d.k)?ldOpen.delete(d.k):ldOpen.add(d.k);const g=document.querySelector(`.ldg [data-act="ldTog"][data-k="${CSS.escape(d.k)}"]`);if(g)g.closest('.ldg').classList.toggle('open',ldOpen.has(d.k));else render()};
/* خروجی لیست روز: هر واریزی با تیک انتخاب می‌شود؛ پیش‌فرض همه واریزی‌های تخصیص‌داده‌شده */
function ldXHTML(){const d=ldData(ldKey),X=ldX,G=d.G.slice().sort((a,b)=>(a.name==='تخصیص نیافته')-(b.name==='تخصیص نیافته'));
  const all=[...G.flatMap(g=>g.rows),...d.FS],sel=all.filter(r=>X.has(r.id)),amt=r=>r.full?(r.total||r.amount||0):(+r.amount||0),tot=sel.reduce((a,r)=>a+amt(r),0);
  const grp=(k,name,rows,ico)=>{const n=rows.filter(r=>X.has(r.id)).length,st=n===rows.length?' on':n?' part':'';const sm=rows.filter(r=>X.has(r.id)).reduce((a,r)=>a+amt(r),0);
    /* v60: هر منبع یک بخش جدا (کارت گرد) با سرتیتر چسبان مثل فهرست‌های iOS؛ هنگام اسکرول سرتیتر همان منبع بالا می‌ماند و بخش بعدی آن را کنار می‌زند */
    return `<section class="x6s${k==='تخصیص نیافته'?' un':k==='__full'?' fs':''}"><button class="x6g" data-act="ldXG" data-k="${esc(k)}"><span class="x6c${st}">${ic('check')}</span><span class="x6i">${esc(userInit(name))}</span><span class="tx"><b>${esc(name)}</b><small>${fmt(n)} از ${fmt(rows.length)} واریزی</small></span><span class="x6sum">${fmt(sm)}<i>تومان</i></span>${ico||''}</button>${rows.map(r=>`<button class="x6r${X.has(r.id)?' on':''}" data-act="ldXR" data-id="${r.id}"><span class="x6c">${ic('check')}</span><span class="tx"><b>${esc(r.name||fullName(r)||'—')}</b><small>${[r.code?'فاکتور '+esc(toEn(r.code)):'',r.st&&r.st!=='none'?esc(ldSt(r)[0]):''].filter(Boolean).join(' · ')||'&nbsp;'}</small></span><span class="v">${fmt(amt(r))}</span></button>`).join('')}</section>`};
  return `<div class="sh-h"><div><b>خروجی ${esc(pdHead(ldKey))}</b><small class="shsub">${fmt(sel.length)} واریزی انتخاب شده · ${fmt(tot)} تومان</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="x6top"><b>واریزی‌ها</b><button data-act="ldXAll">${sel.length===all.length?'هیچ‌کدام':'همه'}</button></div>
  <div class="x6l">${G.map(g=>grp(g.name,g.name==='تخصیص نیافته'?'تخصیص‌نیافته':g.name,g.rows)).join('')}${d.FS.length?grp('__full','تسویه با مشتری',d.FS):''}</div>
  <div class="x6t"><button data-act="ldText"${sel.length?'':' disabled'}>${ic('copy')}<span><b>متن</b><small>تلگرام و واتس‌اپ</small></span></button><button data-act="ldPdf"${sel.length?'':' disabled'}>${ic('paste')}<span><b>PDF</b><small>جدول به تفکیک منبع</small></span></button><button data-act="ldRc"${sel.length?'':' disabled'}>${ic('cam')}<span><b>رسیدها</b><small>تکی یا گروهی</small></span></button><button data-act="ldXls"${sel.length?'':' disabled'}>${ic('list')}<span><b>Excel</b><small>هر منبع یک برگه</small></span></button></div>`}
const ldXRe=()=>{const L=document.querySelector('#sheet .x6l'),y=L?L.scrollTop:0;$('sheet').innerHTML=ldXHTML();const L2=document.querySelector('#sheet .x6l');if(L2)L2.scrollTop=y};
ACT.ldExp=()=>{const d=ldData(ldKey);if(!d.rows.length){toast('این لیست واریزی ندارد',true);return}ldX=ldXDef(d);sheet(ldXHTML())};
ACT.ldXR=d=>{const id=+d.id||d.id;[...ldX].some(x=>String(x)===String(id))?[...ldX].forEach(x=>{if(String(x)===String(id))ldX.delete(x)}):ldX.add(id);ldXRe()};
ACT.ldXG=d=>{const D=ldData(ldKey),rows=d.k==='__full'?D.FS:((D.G.find(g=>g.name===d.k)||{}).rows||[]),on=rows.every(r=>ldX.has(r.id));rows.forEach(r=>on?ldX.delete(r.id):ldX.add(r.id));ldXRe()};
ACT.ldXAll=()=>{const D=ldData(ldKey),all=[...D.G.flatMap(g=>g.rows),...D.FS];ldX=all.every(r=>ldX.has(r.id))?new Set():new Set(all.map(r=>r.id));ldXRe()};
/* v79.1 (خواسته صاحب اپ: «سه نقطه هر منبع کار نمی‌کند؛ برای خروجی همان منبع باشد، دکمه بالا خروجی کل لیست»):
   «⋯» هر منبع = منوی خروجی فقط واریزی‌های همان منبع (متن، PDF، Excel، رسیدها) یا انتخاب دقیق‌تر در همان پنجره خروجی */
ACT.ldSrc=(d,e)=>{const b=e&&e.target.closest('[data-act]'),D=ldData(ldKey),g=D.G.find(x=>x.name===d.k);if(!g||!g.rows.length){toast('این منبع واریزی ندارد',true);return}
  const k=d.k;popMenu(b,[['ldSrcGo',ic('copy'),'متن برای تلگرام و واتس‌اپ',{k,x:'t'}],['ldSrcGo',ic('paste'),'PDF',{k,x:'p'}],['ldSrcGo',ic('list'),'Excel',{k,x:'x'}],['ldSrcGo',ic('cam'),'رسیدها',{k,x:'r'}],['ldSrcGo',ic('check'),'انتخاب واریزی‌ها…',{k,x:'s'}]])};
ACT.ldSrcGo=d=>{const D=ldData(ldKey),g=D.G.find(x=>x.name===d.k);if(!g)return;ldX=new Set(g.rows.map(r=>r.id));
  if(d.x==='t')ACT.ldText();else if(d.x==='p')ACT.ldPdf();else if(d.x==='x')ACT.ldXls();else if(d.x==='r')ACT.ldRc();else sheet(ldXHTML())};
ACT.ldText=()=>{const P=ldPick();txtGen=()=>dayTxt(ldKey,P.G,P.FS,P.T);txtName=fileBase(ldKey);openText()};
// v135.2 خواسته صاحب اپ، هر دو خروجی از یک انتخاب ثابت تهیه می‌شوند
ACT.ldPdf=()=>dayPdfOpen(ldKey,ldPick());
ACT.ldXls=()=>dayExcelOpen(ldKey,ldPick());
ACT.fTClr=()=>{fT='';fN=120;render()};
ACT.fP=d=>{fP=fP===d.iso?'':d.iso;if(fP)fG='pay';fN=120;render()};
ACT.fPClr=()=>{fP='';render()};
ACT.payList=d=>ACT.arcDay(d);
ACT.fS=d=>{fS=fS===d.s?'':d.s;fR=0;fN=120;render()};
ACT.fR=d=>{fR=+d.r||0;fN=120;render()};
/* v61.97: پنجره فیلتر جستجوی واریزی‌ها (findSheetHTML در 03) */
ACT.fOpen=()=>sheet(findSheetHTML());
ACT.fX=d=>{const a=d.a;if(a==='fP'){if(d.iso==='-'){if(!fP)return;d.iso=fP}}if(a==='fS'){if(d.s==='-'){if(!fS)return;d.s=fS}}ACT[a](d);const S=$('sheet');if(S&&S.querySelector('.ffs'))sheetKeep(findSheetHTML())};
ACT.fClrAll=()=>{fF='all';fP='';fS='';fR=0;fN=120;render();const S=$('sheet');if(S&&S.querySelector('.ffs'))sheetKeep(findSheetHTML())};
ACT.spLists=()=>{spTab='lists';go('split1')};
ACT.spTab=d=>{spTab=d.t;AM=null;render();$('view').scrollTop=0};
ACT.arcDay=d=>{ldKey=d.iso;ldX=null;ldOpen=new Set();ldQ='';go('lday')};
ACT.fDClr=()=>{fD='';render()};
ACT.fClr=()=>{fQ='';fN=120;render()};
ACT.findMore=()=>{if(!liteDone())fN+=200;$('fres').innerHTML=findHTML()};
/* v73.5 (خواسته صاحب اپ): آواتار بالا = کشوی کناری «حساب کاربری» مثل اپ Claude با همه تنظیمات (15ze)؛ تنظیمات از نوار پایین برداشته شد */
ACT.acct=()=>{if(!ME){showAuth();return}if(document.documentElement.classList.contains('cdon')&&CD.open){cdClose();return}cdOpen(0,'me')};
// v133.6 خواسته صاحب اپ، دانلود سریع بدون عکس از تنظیمات پشتیبان.
ACT.bkData=()=>{if(can('bkp'))return bkFetch('/api/backup/data','motalla-data-'+todayISO()+'.json.gz','','bkData')};
ACT.bkLoad=()=>{BK=null;loadBk();render()};
ACT.bkTog=(d,e)=>{const r=e.target.closest('.hrow');if(!r)return;r.classList.toggle('open')?bkOpen.add(d.n):bkOpen.delete(d.n)};
// v133.6 خواسته صاحب اپ، نوع فایلِ ذخیره‌شده از منوی اشتراک آیفون حفظ شود.
ACT.bkShare=async()=>{const k=bkReady;if(!k)return;try{await navigator.share({files:[k.f],title:k.name});bkReady=null;closeSheet();toast('پشتیبان ذخیره شد ✓');bkSaved(k.dataOnly)}catch(e){if(e&&e.name==='AbortError')return;toast('ذخیره انجام نشد: '+(e&&e.message||''),true)}};
ACT.bkUpPick=()=>{if(bkBusy)return;const i=document.createElement('input');i.type='file';i.style.display='none';i.onchange=()=>{const f=i.files&&i.files[0];i.remove();if(f)bkUpload(f)};document.body.appendChild(i);i.click()};
ACT.bkUpGo=()=>{const u=bkUp;if(!u)return;askConfirm('مطمئنید؟ اطلاعات برنامه به وضعیت این فایل برمی‌گردد (از وضعیت فعلی پشتیبان گرفته می‌شود).','بله، بازگردانی',async()=>{
  bkSet('bkUpPick','',null,'در حال بازگردانی…');try{const r=await fetch(API_BASE+'/api/backup/upload?id='+u.id+'&restore=1',{method:'POST',headers:{Authorization:'Bearer '+TOKEN},cache:'no-store'});let j=null;try{j=await r.json()}catch(e){}if(!r.ok)throw new Error((j&&j.error)||('خطای سرور ('+r.status+')'));
    bkUp=null;closeSheet();await refreshAll();bkBusy=null;await loadBk();toast(j.changed||j.imgs?'بازگردانی انجام شد ✓ '+toFa(j.changed)+' مورد'+(j.imgs?' و '+toFa(j.imgs)+' عکس':''):'اطلاعات برنامه از قبل با این فایل یکی بود ✓')}catch(e){bkIdle();toast('بازگردانی انجام نشد: '+e.message,true)}})};
ACT.bkDl=d=>bkFetch('/api/backups/'+d.n,d.n,d.n);
ACT.bkFull=()=>bkMake();/* v124.5: فایل کامل روی سرور ساخته و با لینک مستقیم دانلود می‌شود (15zz-zzzz-zrz-bk) */
ACT.bkRestore=d=>askConfirm('همه واریزی‌ها، لیست‌ها و حساب‌ها به وضعیت این نسخه برمی‌گردند و تغییرات بعد از آن کنار می‌روند (قبلش از وضعیت فعلی نسخه گرفته می‌شود). ادامه می‌دهید؟','بله، بازگردانی',async()=>{
  toast('در حال بازگردانی…');try{const j=await api('/api/backups/'+d.n+'?restore=1',{});await syncNow();BK=await api('/api/backups');render();toast('بازگردانی انجام شد ✓ · '+toFa(j.changed)+' مورد تغییر کرد')}catch(e){toast(e.message,true)}});
$('view').addEventListener('scroll',homeCmp,{passive:true});
{let ly=0;$('view').addEventListener('scroll',()=>{const v=$('view'),y=v.scrollTop,a=$('act');const eh=cur==='ent'&&!!a&&!!a.querySelector('[data-act="cpEnt"]');/* v60.3: در جزئیات واریزی، «کپی همه/ویرایش» با اسکرول به پایین پنهان و با اسکرول به بالا یا رسیدن به انتها پیدا می‌شود */
  if(eh&&v.scrollHeight-y-v.clientHeight<24){a.classList.remove('hid');ly=y;return}
  if(!a||!(cur==='banks'||cur==='split1'||cur==='custs'||eh)){if(a&&cur==='ent')a.classList.remove('hid');ly=y;return}if(y>ly+6&&y>40)a.classList.add('hid');else if(y<ly-6||y<=10)a.classList.remove('hid');ly=y},{passive:true})}addEventListener('resize',()=>{if(cur==='home')homeLayout()});
try{sysDark.addEventListener('change',()=>paintBars())}catch(e){}
/* ---------- لیست واحد: ارسال، تأیید گروهی، بایگانی ---------- */
/* تخصیص قدیمی که ردیف‌هایی از تاریخ واریز دیگر هم دارد، موقع ارسال جدا می‌شود تا هر بخش در لیست خودش بماند */
function partOwnPay(p){const M=vMap(),other={};p.ids.forEach(id=>{const r=M.get(id);if(r&&PD(r)!==ldKey)(other[PD(r)]=other[PD(r)]||[]).push(id)});
  Object.keys(other).forEach(k=>{const ids=other[k];p.ids=p.ids.filter(id=>!ids.includes(id));addPart({...p,id:nid++,ids,sent:false,bid:undefined,param:{...(p.param||{})}},k)});p.pay=ldKey}
async function hubSendParts(P){P=P.filter(p=>!p.sent&&p.ids.length);if(!P.length||wdBlock(P.flatMap(p=>p.ids)))return;P.forEach(partOwnPay);saveD();txtGen=null;
  const A=partsAlloc(P),sc=P.length>1?'all':'0';expCtx={A,sc};const ok=await copyText(withCtx(txt)),ids=P.map(p=>p.id),b=commitParts(ids,true);if(!b)return;
  if(!ok){expCtx={A,sc};openText();toast('ارسال شد؛ متن را از اینجا کپی کنید');return}
  toast('متن کپی شد و '+fmt(P.reduce((a,p)=>a+p.ids.length,0))+' واریزی ارسال شد','','برگرداندن',()=>uncommitParts(ids));if(b){const v=$('view'),y=v.scrollTop;render();v.scrollTop=y}}
ACT.hubSend=d=>hubSendParts(parts().filter(p=>p.src.name===d.k));
ACT.hubSendAll=()=>hubSendParts(parts());
/* باز و بسته شدن منبع بدون ساختن دوباره صفحه؛ حرکت کوتاه با CSS (با «کاهش حرکت» حذف می‌شود) */
ACT.hubTog=(d,e)=>{const el=e&&e.target.closest('.hubg');const g=hubData(ldKey).G.find(z=>z.name===d.k),o=d.k==='__full'||d.k==='__cu'||String(d.k).indexOf('__bk')===0?!hubOpen.get(d.k):!(g&&hubIsOpen(g));hubOpen.set(d.k,o);if(el){el.classList.toggle('open',o);const b=el.querySelector('.ldm');if(b)b.setAttribute('aria-expanded',o)}else{const v=$('view'),y=v.scrollTop;render();v.scrollTop=y}};
ACT.hubOkAll=d=>{const g=hubData(ldKey).G.find(z=>z.name===d.k);if(!g)return;const L=g.rows.filter(z=>z.bi&&z.st==='pending'&&!z.bi.b.closed).map(z=>z.bi.x);if(!L.length)return;const now=new Date().toISOString();L.forEach(x=>{x.st='ok';x.at=now});saveB();logA('track','تأیید گروهی',d.k+' | '+fmt(L.length)+' واریزی');const v=$('view'),y=v.scrollTop;render();v.scrollTop=y;toast(fmt(L.length)+' واریز تسویه شد','','برگرداندن',()=>{L.forEach(x=>x.st='pending');saveB();render()})};
/* بایگانی یک لیست: پیگیری‌هایی که فقط ردیف همین لیست را دارند بسته می‌شوند؛ پیگیری قدیمی مشترک بین چند لیست، ردیف‌های این لیست را به پیگیری جدید می‌دهد (کلید عکس‌ها همراه ردیف می‌رود) */
function hubClose(k){const M=vMap(),now=new Date().toISOString(),inK=x=>{const r=M.get(x.id);return r?PD(r)===k:(x.pay||'')===k},touched=[];
  batches.filter(b=>!b.closed&&b.items.some(inK)).forEach(b=>{let t=b;
    if(!b.items.every(inK)){const mv=b.items.filter(inK);mv.forEach(x=>{x.imgs=itImgs(b,x)});t={id:nid++,date:k,pay:k,createdAt:now,by:who(),items:mv};b.items=b.items.filter(x=>!inK(x));batches.unshift(t);
      const S=new Set(mv.map(x=>x.id));entries.forEach(e=>{if(S.has(e.id)&&e.sentBid===b.id)e.sentBid=t.id});allParts().forEach(p=>{if(p.bid===b.id&&p.ids.length&&p.ids.every(id=>S.has(id)))p.bid=t.id})}
    const c=bStat(t);t.closed=now;t.arch={ok:c.ok,fail:c.fail,pending:c.pending,all:c.all,okSum:c.okSum||0,by:who()};touched.push(t)});
  saveE();saveB();saveD();return touched}
ACT.hubArch=()=>{const d=hubData(ldKey);if(!d.sent)return;const go2=()=>{const T=hubClose(ldKey);logA('close','بایگانی لیست',pdHead(ldKey)+' | موفق '+fmt(d.ok)+' از '+fmt(d.rows.length));const v=$('view'),y=v.scrollTop;render();v.scrollTop=y;toast(T.length?'لیست بایگانی شد':'چیزی برای بایگانی نبود')};
  d.pend||d.un.length||d.dr.length?askConfirm([d.pend?fmt(d.pend)+' واریزی هنوز «در انتظار» است':'',d.un.length||d.dr.length?fmt(d.un.length+d.none)+' واریزی هنوز ارسال نشده':''].filter(Boolean).join(' و ')+'. با همین وضعیت بایگانی شود؟','بایگانی',go2):go2()};
ACT.hubReopen=()=>{const M=vMap();let n=0;batches.forEach(b=>{if(b.closed&&b.items.some(x=>{const r=M.get(x.id);return r?PD(r)===ldKey:x.pay===ldKey})){delete b.closed;n++}});saveB();logA('close','بازگشایی لیست',pdHead(ldKey));render();toast(n?'لیست برای ویرایش باز شد':'لیست بسته‌ای نبود')};
