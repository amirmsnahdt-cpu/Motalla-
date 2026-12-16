/* ---- v126.4 دسترسی همکاران به گروه‌های حساب (صاحب اپ: «دسترسی‌های این قسمت هم برای پرسنل خودم؛ در نوار ابزار هم خودم بدهم کی به کی دسترسی داشته باشد») ----
   داده: cfg.gac (14-customers: gacR، gacMe، cuSeen). دو راه تنظیم، هر دو همان داده:
   (۱) کشوی «حساب‌ها» (۱۵ze): دکمه سپر کنار «+» و جستجو → پنجره gacHTML با دو نما «به تفکیک گروه» (هر گروه + تراشه همکاران) و
       «به تفکیک همکار» (هر همکار + تراشه گروه‌ها). هر لمس همان لحظه ذخیره می‌شود؛ ردیف گروه در کشو قفل کوچک «N نفر نمی‌بینند» می‌گیرد.
   (۲) صفحه هر کاربر، زیر زبانه «مشتریان»: «گروه‌های حسابی که می‌بیند» (تراشه‌ها؛ با «ذخیره» همان کاربر نوشته می‌شود). */
const GAC={v:'g',U:null};
const gacOn=(g,uid)=>!(gacR()[g]||[]).map(Number).includes(+uid);
// v132.4 خواسته صاحب اپ، بستن دوبارهٔ گروه، تیک‌های تکی قدیمی را فعال نکند.
function gacSet(g,uid,show){const r=cfgRec(1);
  if(g==='همکار'&&r.gacOne?.[uid]){r.gacOne={...r.gacOne};delete r.gacOne[uid]}
  const M={...(r.gac||{})},L=new Set((M[g]||[]).map(Number));if(show)L.delete(+uid);else L.add(+uid);
  if(L.size)M[g]=[...L].sort((a,b)=>a-b);else delete M[g];r.gac=M;GACM=null}
const gacGs=()=>{const G=groupsList(1),A=CU();return [...G,...(A.some(c=>!c.grp)?['-']:[])].map(g=>[g,g==='-'?'بدون گروه':g,A.filter(c=>gacK(c)===g).length])};
const gacStaff=()=>(GAC.U||[]).filter(u=>u.role!=='admin'&&u.active!==false&&u.active!==0);
async function gacUsers(f){if(!f&&GAC.U)return GAC.U;try{GAC.U=(USERS&&USERS.length?USERS:(await api('/api/users')).users)||[]}catch(e){GAC.U=GAC.U||[]}return GAC.U}
const gacNoT=(g)=>{const n=gacStaff().filter(u=>!gacOn(g,u.id)).length;return n?toFa(String(n))+(g==='همکار'?' نفر محدود':' نفر نمی‌بیند'):'همه می‌بینند'};
function gacGrpH(){const S=gacStaff(),G=gacGs();return G.map(([g,l,n])=>{const off=S.filter(u=>!gacOn(g,u.id)).length;
  return `<div class="gacg${off?' gaclk':''}"><div class="gach"><span class="gaci">${ic(g==='-'?'user':g==='بانک'?'bank':'users')}</span><span class="tx"><b>${esc(l)}</b><small>${toFa(fmt(n))} حساب</small></span><em>${esc(gacNoT(g))}</em></div>
   <div class="gacl">${S.map(u=>{const on=gacOn(g,u.id);return `<button type="button" class="gacc${on?' on':''}" data-act="gacT" data-g="${esc(g)}" data-u="${u.id}" aria-pressed="${on}"><i>${on?ic('check'):ic('x')}</i><span>${esc(u.name)}</span></button>`}).join('')}</div>${g==='همکار'?gacOneButton():''}${CUAK[g]?gacMkRow('حساب تازه «'+esc(g)+'» می‌سازد',S.map(u=>gacMkC(u,g)).join('')):''}</div>`}).join('')}
function gacUsrH(){const S=gacStaff(),G=gacGs();return S.map(u=>{const off=G.filter(([g])=>!gacOn(g,u.id)).length;
  return `<div class="gacg${off?' gaclk':''}"><div class="gach"><span class="gaci av">${esc(userInit(u.name))}</span><span class="tx"><b>${esc(u.name)}</b><small>@${esc(u.username||'')}</small></span><em>${off?toFa(String(off))+' گروه بسته':'همه گروه‌ها'}</em></div>
   <div class="gacl">${G.map(([g,l])=>{const on=gacOn(g,u.id);return `<button type="button" class="gacc${on?' on':''}" data-act="gacT" data-g="${esc(g)}" data-u="${u.id}" aria-pressed="${on}"><i>${on?ic('check'):ic('x')}</i><span>${esc(l)}</span></button>`}).join('')}</div>${gacOneButton(u)}${gacMkRow('حساب تازه می‌سازد',CUTY.map(([g])=>gacMkC(u,g).replace('<span>'+esc(u.name)+'</span>','<span>'+esc(g)+'</span>')).join(''))}</div>`}).join('')}
function gacBodyH(){if(!GAC.U)return '<div class="empty"><span class="spin"></span></div>';const S=gacStaff();
  if(!S.length)return `<div class="gace">${ic('users')}<b>هنوز حسابی با دسترسی قابل تنظیم ندارید</b><small>مدیران کل همه حساب‌ها را می‌بینند؛ برای پرسنل از «کاربران» حساب بسازید</small><button type="button" class="gacnu" data-act="go" data-n="users">${ic('plus')}<span>افزودن همکار</span></button></div>`;
  return (GAC.v==='u'?gacUsrH():gacGrpH())+`<p class="gacn">${ic('info')}<span>تیک سبز = می‌بیند. به‌جز حساب‌های منتخب همکار، حساب گروه بسته در فهرست، جستجو، انتخاب مشتری سند، حواله و گزارش‌های آن همکار نمی‌آید و صفحه‌اش باز نمی‌شود. «می‌سازد» = دکمه حساب تازه از همان نوع (جستجو، سند، حواله، کارتخوان، بانک) برای آن همکار هست. مدیران کل همه را می‌بینند و می‌سازند.</span></p>`}
function gacHTML(){return `<div class="sh-h"><div><b>دسترسی همکاران</b><small class="shsub">کدام همکار کدام گروه حساب را ببیند و بسازد</small></div></div>
  <div class="seg gacsg">${[['g','به تفکیک گروه'],['u','به تفکیک همکار']].map(([v,l])=>`<button type="button" class="${GAC.v===v?'on':''}" data-act="gacV" data-v="${v}">${l}</button>`).join('')}</div><div class="gac" id="gacS">${gacBodyH()}</div>`}
function gacPaint(){const S=$('gacS');if(S)S.innerHTML=gacBodyH()}
ACT.gacOpen=async()=>{if(!isAdmin())return;GAC.v=GAC.v||'g';sheet(gacHTML());await gacUsers(1);gacPaint()};
ACT.gacV=d=>{GAC.v=d.v==='u'?'u':'g';document.querySelectorAll('#sheet .gacsg button').forEach(b=>b.classList.toggle('on',b.dataset.v===GAC.v));gacPaint()};
ACT.gacT=(d,e)=>{if(!isAdmin())return;const g=d.g,u=+d.u,on=!gacOn(g,u);gacSet(g,u,on);saveCu();
  const nm=((GAC.U||[]).find(x=>x.id===u)||{}).name||'';logA('edit','دسترسی گروه حساب',(nm||'همکار')+': «'+(g==='-'?'بدون گروه':g)+'» '+(on?'باز شد':'بسته شد'));
  if(g==='همکار'&&$('gacS')){const y=$('sheet').scrollTop;gacPaint();$('sheet').scrollTop=y;return}
  const b=e&&e.target&&e.target.closest('.gacc');if(b){b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);const i=b.querySelector('i');if(i)i.innerHTML=on?ic('check'):ic('x');
    const C=b.closest('.gacg');if(C){const L=[...C.querySelectorAll('[data-act=gacT]')],off=L.filter(x=>!x.classList.contains('on')).length;C.classList.toggle('gaclk',!!off);const em=C.querySelector('.gach em');
      if(em)em.textContent=GAC.v==='u'?(off?toFa(String(off))+' گروه بسته':'همه گروه‌ها'):gacNoT(g)}}};
/* کشوی حساب‌ها: قفل کوچک کنار گروهی که دست‌کم یک همکار نمی‌بیند (فقط مدیر) */
function gacDrL(g){if(!isAdmin())return '';const n=Object.prototype.hasOwnProperty.call(gacR(),g)?(gacR()[g]||[]).length:0;return n?`<i class="cdlk" title="${toFa(String(n))} همکار نمی‌بیند">${ic('padlock')}${toFa(String(n))}</i>`:''}
/* صفحه کاربر: زیر زبانه «مشتریان»، تراشه گروه‌ها (data-gac)؛ با ذخیره کاربر نوشته می‌شود */
function usGacH(uid,adm){const G=gacGs();if(!G.length)return '';
  return `<div class="usxr usgac"><small>گروه‌های حسابی که می‌بیند${adm?' · مدیر همه را می‌بیند':''}</small><div class="usxg"><div>${G.map(([g,l,n])=>`<label class="usxc"><input type="checkbox" data-gac="${esc(g)}"${adm||!uid||gacOn(g,uid)?' checked':''}${adm?' disabled':''}><span>${esc(l)} <small>${toFa(fmt(n))}</small></span></label>`).join('')}</div></div></div>`}
function gacFromSheet(uid){const I=[...document.querySelectorAll('#uperms input[data-gac]')];if(!uid||!I.length)return;let ch=0;
  for(const i of I){const g=i.dataset.gac;if(gacOn(g,uid)!==i.checked){gacSet(g,uid,i.checked);ch=1}}if(ch)saveCu()}

/* ---- v126.6 اجازه ساختن حساب تازه برای هر نوع حساب (صاحب اپ: «دسترسی‌های اضافه کردن حساب‌های مختلف در نرم‌افزار هم می‌خواهم؛ در همه قسمت‌های مربوط اعمال شود») ----
   کلیدهای x:add.<کد> در دسترسی کاربر (14-customers: CUAK، cuAddK، cuAddOk). سه جای تنظیم، همه همان کلید:
   (۱) صفحه کاربر، زیر «مشتریان»: تراشه «حساب تازه‌ای که می‌سازد» (با «ذخیره»)؛ (۲) کشوی حساب‌ها › سپر: زیر هر گروه، همکارانی که حساب تازه از آن می‌سازند
   و در نمای «به تفکیک همکار» ردیف دوم؛ هر لمس همان لحظه روی سرور ذخیره می‌شود؛ (۳) «دسترسی‌های من» برای خود کارمند. */
const usAddH=(P,adm)=>`<div class="usxr usadd"><small>حساب تازه‌ای که می‌سازد${adm?' · مدیر همه را می‌سازد':' · با «ساختن/ویرایش حساب»'}</small><div class="usxg"><div>${CUTY.map(([g,i])=>{const k=cuAddK(g);return `<label class="usxc"><input type="checkbox" data-x="${k}" data-g="n"${adm||!P.has(k)?' checked':''}${adm?' disabled':''}><span>${ic(i)}${esc(g)}</span></label>`}).join('')}</div></div></div>`;
const gacMkOn=(u,g)=>{const k=cuAddK(g),P=u.perms||[];return P.includes('cuEd')&&(!k||!P.includes(k))};
const gacMkC=(u,g)=>{const base=(u.perms||[]).includes('cuEd'),on=gacMkOn(u,g);return `<button type="button" class="gacc mk${on?' on':''}${base?'':' na'}" data-act="gacMk" data-g="${esc(g)}" data-u="${u.id}" aria-pressed="${on}"${base?'':' title="«ساختن/ویرایش حساب» برای این همکار بسته است"'}><i>${on?ic('plus'):ic('x')}</i><span>${esc(u.name)}</span></button>`};
const gacMkRow=(t,h)=>`<div class="gacml">${ic('plus')}<span>${t}</span></div><div class="gacl mk">${h}</div>`;
ACT.gacMk=async(d,e)=>{if(!isAdmin())return;const u=(GAC.U||[]).find(x=>x.id===+d.u),k=cuAddK(d.g);if(!u||!k)return;
  if(!(u.perms||[]).includes('cuEd')){toast('«ساختن/ویرایش حساب» برای «'+u.name+'» بسته است؛ اول در صفحه کاربر روشنش کنید',true);return}
  const P=new Set(u.perms||[]),on=P.has(k);if(on)P.delete(k);else P.add(k);const b=e&&e.target&&e.target.closest('.gacc');if(b)b.disabled=true;
  try{const j=await api('/api/users/'+u.id,{perms:[...P]},'PATCH');Object.assign(u,j.user);if(typeof USERS!=='undefined'&&USERS)USERS=USERS.map(x=>x.id===u.id?j.user:x);
    logA('edit','اجازه ساختن حساب',u.name+': ساختن حساب «'+d.g+'» '+(on?'باز شد':'بسته شد'));
    document.querySelectorAll('#sheet .gacc.mk[data-u="'+u.id+'"][data-g="'+(window.CSS&&CSS.escape?CSS.escape(d.g):d.g)+'"]').forEach(x=>{const o=gacMkOn(u,d.g);x.classList.toggle('on',o);x.setAttribute('aria-pressed',o);const i=x.querySelector('i');if(i)i.innerHTML=o?ic('plus'):ic('x')})}
  catch(err){toast((err&&err.message)||'ذخیره نشد',true)}finally{if(b)b.disabled=false}};

// v132.4 خواسته صاحب اپ، انتخاب حساب‌های مجاز داخل کارت همکار و نمای هر کاربر
const gacPeers=()=>CU().filter(c=>c.grp==='همکار');
const gacHas=(uid,c)=>cfgRec()?.gacOne?.[uid]?.[c.id]===true;
function gacOneButton(u){
  const peers=gacPeers(),n=u?peers.filter(c=>gacHas(u.id,c)).length:
    gacStaff().filter(x=>!gacOn('همکار',x.id)&&peers.some(c=>gacHas(x.id,c))).length;
  if(u&&gacOn('همکار',u.id))return '';
  return `<button type="button" class="gacOneB" data-act="gacPick" data-u="${u?.id||''}">${ic('user')}<span>حساب‌های منتخب همکار</span>${n?`<em>${fmt(n)} ${u?'حساب':'نفر'}</em>`:''}${ic('back')}</button>`
}
function gacOneRows(u,q){
  const open=gacOn('همکار',u.id),match=ckQM(q),L=gacPeers().filter(c=>ckCuQ(c,match));
  return L.map(c=>{
    const yes=open||gacHas(u.id,c);
    return `<button type="button" class="gacOneR${yes?' on':''}" data-act="gacGrant" data-u="${u.id}" data-id="${esc(c.id)}" aria-pressed="${yes}" ${open?'disabled':''}>
      <span class="gaci">${esc(userInit(cuName(c)))}</span><span class="tx"><b>${esc(cuName(c))}</b><small>${esc([c.cno?'کد '+toFa(c.cno):'',c.phone?toFa(c.phone):''].filter(Boolean).join(' · '))}</small></span><i>${ic(yes?'check':'plus')}</i></button>`
  }).join('')||'<div class="empty">حساب همکاری پیدا نشد</div>'
}
function gacOneDraw(){
  const target=$('gacOneList'),u=gacStaff().find(x=>String(x.id)===$('gacStaff')?.value);
  if(!target||!u||!isAdmin())return;
  const open=gacOn('همکار',u.id),n=gacPeers().filter(c=>gacHas(u.id,c)).length;
  $('gacOneInfo').textContent=open?'کل گروه برای این کاربر باز است. برای انتخاب تکی، ابتدا تیک گروه «همکار» را بردارید.':
    fmt(n)+' حساب منتخب · '+((u.perms||[]).includes('debt')?'مجوزهای سند و ویرایش این کاربر حفظ می‌شود.':'دسترسی «مشتریان» این کاربر هم باید فعال باشد.');
  target.innerHTML=gacOneRows(u,$('gacOneQ').value)
}
ACT.gacPick=d=>{
  if(!isAdmin())return;
  const S=gacStaff(),u=S.find(x=>String(x.id)===d.u)||S.find(x=>!gacOn('همکار',x.id))||S[0];if(!u)return;
  GAC.y=$('sheet').scrollTop;
  sheet(`<div class="sh-h"><div><b>حساب‌های منتخب همکار</b><small class="shsub">تغییر هر تیک همان لحظه ذخیره می‌شود</small></div><button class="x" data-act="gacReturn" aria-label="بازگشت">${ic('back')}</button></div>
    <div class="gacOne"><label for="gacStaff">${ic('users')}<b>پرسنل</b><select id="gacStaff">${S.map(x=>`<option value="${x.id}"${x.id===u.id?' selected':''}>${esc(x.name)}${S.some(y=>y.id!==x.id&&y.name===x.name)?' · '+esc(x.username||x.id):''}${gacOn('همکار',x.id)?' · کل گروه':''}</option>`).join('')}</select>${ic('chev')}</label>
    <p id="gacOneInfo"></p><div class="fsearch">${ic('search')}<input id="gacOneQ" type="search" placeholder="نام، کد یا تلفن همکار…" aria-label="جستجوی حساب همکار" autocomplete="off"></div>
    <div id="gacOneList"></div></div>`);
  $('sheet').scrollTop=0;$('gacStaff').onchange=()=>{$('gacOneQ').value='';gacOneDraw()};$('gacOneQ').oninput=gacOneDraw;gacOneDraw()
};
ACT.gacReturn=()=>{if(!isAdmin())return;sheet(gacHTML());$('sheet').scrollTop=GAC.y||0};
ACT.gacGrant=d=>{
  if(!isAdmin()||$('gacStaff')?.value!==String(d.u))return;
  const u=gacStaff().find(x=>String(x.id)===String(d.u)),c=gacPeers().find(x=>String(x.id)===String(d.id));
  if(!u||!c||gacOn('همکار',u.id))return;
  const r=cfgRec(1),map={...r.gacOne},ids={...map[u.id]},on=!gacHas(u.id,c);
  if(on)ids[c.id]=true;else delete ids[c.id];
  if(Object.keys(ids).length)map[u.id]=ids;else delete map[u.id];
  r.gacOne=map;GACM=null;saveCu();
  logA('edit','دسترسی حساب همکار',u.name+' · '+cuName(c)+' · '+(on?'باز شد':'بسته شد'));gacOneDraw()
};
