// v133.0 خواسته صاحب اپ، دسترسی از فهرست پرسنل یا گروه حساب
const GAC={v:'u',U:null};
const gacOn=(g,uid)=>!(gacR()[g]||[]).map(Number).includes(+uid);
// v132.4 خواسته صاحب اپ، بستن دوبارهٔ گروه، تیک‌های تکی قدیمی را فعال نکند.
function gacSet(g,uid,show){const r=cfgRec(1);
  if(g==='همکار'&&r.gacOne?.[uid]){r.gacOne={...r.gacOne};delete r.gacOne[uid]}
  const M={...(r.gac||{})},L=new Set((M[g]||[]).map(Number));if(show)L.delete(+uid);else L.add(+uid);
  if(L.size)M[g]=[...L].sort((a,b)=>a-b);else delete M[g];r.gac=M;GACM=null}
const gacGs=()=>{const G=groupsList(1),A=CU();return [...G,...(A.some(c=>!c.grp)?['-']:[])].map(g=>[g,g==='-'?'بدون گروه':g,A.filter(c=>gacK(c)===g).length])};
const gacStaff=()=>(GAC.U||[]).filter(u=>u.role!=='admin'&&u.active!==false&&u.active!==0);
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
   و در نمای پرسنل ستون ساخت؛ هر لمس همان لحظه روی سرور ذخیره می‌شود؛ (۳) «دسترسی‌های من» برای خود کارمند. */
const usAddH=(P,adm)=>`<div class="usxr usadd"><small>حساب تازه‌ای که می‌سازد${adm?' · مدیر همه را می‌سازد':' · با «ساختن/ویرایش حساب»'}</small><div class="usxg"><div>${CUTY.map(([g,i])=>{const k=cuAddK(g);return `<label class="usxc"><input type="checkbox" data-x="${k}" data-g="n"${adm||!P.has(k)?' checked':''}${adm?' disabled':''}><span>${ic(i)}${esc(g)}</span></label>`}).join('')}</div></div></div>`;
const gacMkOn=(u,g)=>{const k=cuAddK(g),P=u.perms||[];return P.includes('cuEd')&&(!k||!P.includes(k))};
// v133.0 خواسته صاحب اپ، هر بار فقط یک فهرست. رفتن به ردیف و برگشت هیچ مجوزی را تغییر نمی‌دهد.
const gacPeers=()=>CU().filter(c=>c.grp==='همکار');
const gacHas=(uid,c)=>cfgRec()?.gacOne?.[uid]?.[c.id]===true;
const gacUser=id=>gacStaff().find(u=>String(u.id)===String(id));
const gacPending=new Set();
const gacIcon=g=>CUTY.find(([k])=>k===g)?.[1]||(g==='-'?'user':'list');
const gacWho=u=>`<span class="gaci av">${esc(userInit(u.name))}</span>`;
const gacLabel=(name,sub)=>`<span class="gaName"><b>${esc(name)}</b>${sub?`<small>${sub}</small>`:''}</span>`;
const gacLogin=u=>u.username?`<bdi dir="ltr">@${esc(u.username)}</bdi>`:'';
const gacHit=(q,u)=>srN(u.name+' '+(u.username||'')).includes(q);
function gacIndex(S,G,q){
  const users=GAC.v==='u',rows=users?S.filter(u=>gacHit(q,u)):G.filter(([,l])=>srN(l).includes(q));
  return rows.map(row=>{
    const [g,l,n]=users?[]:row,id=users?row.id:g;
    const count=users?G.filter(([k])=>gacOn(k,id)).length:S.filter(u=>gacOn(g,u.id)).length;
    return `<button type="button" class="gaRow" data-act="gacDetail" data-id="${esc(id)}">
      ${users?gacWho(row):`<span class="gaci">${ic(gacIcon(g))}</span>`}
      ${users?gacLabel(row.name,gacLogin(row)):gacLabel(l,fmt(n)+' حساب')}
      <span class="gaCount">${ic('eye')}${fmt(count)} ${users?'گروه':'نفر'}</span>${ic('back')}</button>`
  }).join('')
}
function gacControl(u,g,create){
  const allowed=!create||u.perms?.includes('cuEd'),yes=create?gacMkOn(u,g):gacOn(g,u.id);
  const title=(create?'ساخت ':'مشاهدهٔ ')+(g==='-'?'بدون گروه':g)+' برای '+u.name;
  return `<button type="button" class="gaTick${create?' mk':''}" data-act="${create?'gacMk':'gacT'}" data-g="${esc(g)}" data-u="${u.id}" aria-pressed="${yes}" aria-label="${esc(title)}"${!allowed?' disabled title="مجوز ساختن حساب بسته است"':create&&gacPending.has(u.id)?' disabled aria-busy="true"':''}><i>${!allowed?ic('padlock'):yes?ic('check'):''}</i></button>`
}
function gacRules(S,G,q){
  const byUser=GAC.v==='u',owner=byUser&&gacUser(GAC.key),peers=gacPeers();
  if(byUser&&!owner)return '';
  const rows=byUser?G.filter(([,l])=>srN(l).includes(q)):S.filter(u=>gacHit(q,u));
  return rows.map(row=>{
    const u=byUser?owner:row,[g,name]=byUser?row:[GAC.key,u.name],one=g==='همکار'&&!gacOn(g,u.id);
    const n=one&&peers.filter(c=>gacHas(u.id,c)).length;
    const label=one?`<span class="gaLink">${n?fmt(n)+' حساب منتخب':'انتخاب حساب'}${ic('back')}</span>`:byUser?'':gacLogin(u);
    const content=(byUser?`<span class="gaci">${ic(gacIcon(g))}</span>`:gacWho(u))+gacLabel(!byUser&&one&&S.some(x=>x.id!==u.id&&x.name===name)?name+' · '+(u.username||u.id):name,label);
    return `<div class="gaRule">${one?`<button type="button" data-act="gacPick" data-u="${u.id}" class="gaItem">${content}</button>`:`<div class="gaItem">${content}</div>`}
      ${gacControl(u,g,false)}${CUAK[g]?gacControl(u,g,true):'<span class="gaDash">−</span>'}</div>`
  }).join('')
}
function gacOneRows(u,q){
  const match=ckQM(q);
  return gacPeers().filter(c=>ckCuQ(c,match)).map(c=>{
    const yes=gacHas(u.id,c);
    return `<button type="button" class="gaRow gaOne" data-act="gacGrant" data-u="${u.id}" data-id="${esc(c.id)}" aria-pressed="${yes}">
      <span class="gaci av">${esc(userInit(cuName(c)))}</span>${gacLabel(cuName(c),esc([c.cno?'کد '+toFa(c.cno):'',c.phone?toFa(c.phone):''].filter(Boolean).join(' · ')))}<i>${ic(yes?'check':'plus')}</i></button>`
  }).join('')
}
function gacPaint(){
  const list=$('gacS');if(!list||!isAdmin())return;
  const S=gacStaff(),G=gacGs(),q=srN($('gaQ').value);
  if(!GAC.U){list.innerHTML=GAC.error?`<div class="gace">${ic('refresh')}دریافت فهرست ممکن نشد<button type="button" class="gacnu" data-act="gacOpen">تلاش دوباره</button></div>`:'<div class="empty"><span class="spin"></span></div>';return}
  if(!S.length){list.innerHTML=`<div class="gace">${ic('users')}<b>هنوز پرسنلی اضافه نشده</b><button type="button" class="gacnu" data-act="go" data-n="users">${ic('plus')}افزودن همکار</button></div>`;return}
  let h;
  if(GAC.peer){
    const u=gacUser(GAC.peer);
    if(!u||gacOn('همکار',u.id)){list.innerHTML='<div class="empty">امکان انتخاب تکی وجود ندارد</div>';return}
    const n=gacPeers().filter(c=>gacHas(u.id,c)).length;
    $('gaSelected').textContent=fmt(n)+' حساب منتخب';
    h=gacOneRows(u,q)
  }else h=GAC.key?gacRules(S,G,q):gacIndex(S,G,q);
  list.innerHTML=h||`<div class="empty">${q?'نتیجه‌ای پیدا نشد':'حسابی وجود ندارد'}</div>`
}
function gacShow(){
  const peer=gacUser(GAC.peer),byUser=GAC.v==='u',k=GAC.key,detail=k&&!peer;
  const heading=peer?'حساب‌های منتخب':!k?'دسترسی همکاران':byUser?gacUser(k)?.name:k==='-'?'بدون گروه':k;
  const hint=peer?peer.name:detail?'ذخیرهٔ خودکار':'';
  const placeholder=peer?'نام، کد یا تلفن همکار':(detail?!byUser:byUser)?'نام یا شناسهٔ پرسنل':'جستجوی گروه حساب';
  const prev=GAC.stack.length;
  sheet(`<div class="sh-h gaHead">${prev?`<button type="button" data-act="gacReturn" aria-label="بازگشت">${ic('back')}</button>`:`<span class="gaci">${ic('shield')}</span>`}
    ${gacLabel(heading,esc(hint))}<button type="button" data-act="close" aria-label="بستن">${ic('x')}</button></div>
    <div class="gaWrap">
    ${!k?`<div class="seg gaTabs">${[['u','user','پرسنل'],['g','users','گروه‌ها']].map(([v,i,t])=>`<button type="button" class="${GAC.v===v?'on':''}" data-act="gacV" data-v="${v}" aria-pressed="${GAC.v===v}">${ic(i)}${t}</button>`).join('')}</div>`:''}
    <div class="fsearch">${ic('search')}<input type="search" id="gaQ" value="${esc(GAC.q)}" placeholder="${placeholder}…" aria-label="${placeholder}" autocomplete="off"></div>
    ${peer?`<div class="gaNote">${ic('check')}<span id="gaSelected" aria-live="polite"></span>${peer.perms?.includes('debt')?'':'<small>مجوز مشتریان بسته است</small>'}</div>`:''}
    ${detail?`<div class="gaColumns"><span>${byUser?'گروه حساب':'پرسنل'}</span><span>${ic('eye')}دیدن</span><span>${ic('plus')}ساخت</span></div>`:''}
    <div id="gacS"></div></div>`);
  $('sheet').scrollTop=0;
  $('gaQ').oninput=e=>{GAC.q=e.target.value;gacPaint();$('gacS').scrollTop=0};gacPaint()
}
ACT.gacOpen=async()=>{
  if(!isAdmin())return;
  Object.assign(GAC,{U:null,key:'',peer:'',q:'',stack:[],error:false});
  gacShow();
  try{GAC.U=(await api('/api/users')).users||[]}catch(e){GAC.error=true}
  gacPaint()
};
ACT.gacV=d=>{if(!isAdmin()||GAC.key||GAC.v===d.v)return;GAC.v=d.v==='g'?'g':'u';GAC.q='';gacShow()};
function gacStep(key,peer){
  GAC.stack.push({key:GAC.key,q:GAC.q,top:$('gacS').scrollTop});
  Object.assign(GAC,{key,peer,q:''});gacShow()
}
ACT.gacDetail=d=>{
  if(!isAdmin()||GAC.key||!(GAC.v==='u'?gacUser(d.id):gacGs().some(([k])=>k===d.id)))return;
  gacStep(d.id,'')
};
ACT.gacPick=d=>{if(isAdmin()&&gacUser(d.u)&&!gacOn('همکار',d.u))gacStep(GAC.key,d.u)};
ACT.gacReturn=()=>{
  if(!isAdmin()||!GAC.stack.length)return;
  const p=GAC.stack.pop();Object.assign(GAC,{key:p.key,q:p.q,peer:''});gacShow();$('gacS').scrollTop=p.top
};
function gacRefresh(b){
  if(!$('gacS'))return;
  const list=$('gacS'),top=list.scrollTop,focus=b&&document.activeElement===b;
  gacPaint();list.scrollTop=top;
  if(!b)return;
  const x=[...list.querySelectorAll('button')].find(x=>['act','u','id','g'].every(k=>x.dataset[k]===b.dataset[k]));
  if(x&&!x.disabled){x.classList.add('popped');if(focus)x.focus({preventScroll:true})}
}
ACT.gacT=(d,e)=>{
  const u=gacUser(d.u),g=d.g;
  if(!isAdmin()||!u||!gacGs().some(([k])=>k===g))return;
  const on=!gacOn(g,u.id);gacSet(g,u.id,on);saveCu();
  logA('edit','دسترسی گروه حساب',u.name+' · '+(g==='-'?'بدون گروه':g)+' '+(on?'باز شد':'بسته شد'));
  gacRefresh(e.target.closest('button'))
};
ACT.gacMk=async(d,e)=>{
  const u=gacUser(d.u),k=cuAddK(d.g);
  if(!isAdmin()||!u||!k||!u.perms?.includes('cuEd')||gacPending.has(u.id))return;
  const b=e.target.closest('button'),P=new Set(u.perms),on=P.has(k);
  if(on)P.delete(k);else P.add(k);
  gacPending.add(u.id);gacRefresh(b);
  try{
    const j=await api('/api/users/'+u.id,{perms:[...P]},'PATCH');
    Object.assign(u,j.user);if(typeof USERS!=='undefined'&&USERS)USERS=USERS.map(x=>x.id===u.id?j.user:x);
    logA('edit','اجازه ساختن حساب',u.name+' · '+d.g+' '+(on?'باز شد':'بسته شد'))
  }catch(err){toast(err.message||'ذخیره نشد',true)}
  finally{gacPending.delete(u.id);gacRefresh(b)}
};
ACT.gacGrant=(d,e)=>{
  if(!isAdmin()||!$('gacS')||GAC.peer!==String(d.u))return;
  const u=gacUser(d.u),c=gacPeers().find(x=>String(x.id)===String(d.id));
  if(!u||!c||gacOn('همکار',u.id))return;
  const r=cfgRec(1),map={...r.gacOne},ids={...map[u.id]},on=!gacHas(u.id,c);
  if(on)ids[c.id]=true;else delete ids[c.id];
  if(Object.keys(ids).length)map[u.id]=ids;else delete map[u.id];
  r.gacOne=map;GACM=null;saveCu();
  logA('edit','دسترسی حساب همکار',u.name+' · '+cuName(c)+' · '+(on?'باز شد':'بسته شد'));gacRefresh(e.target.closest('button'))
};
