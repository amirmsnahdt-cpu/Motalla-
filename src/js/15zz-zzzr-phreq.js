/* ============ v120.4 صفحه «عکس اجباری سند» (phreq) ============
   صاحب اپ: «تنظیمات هم برای این بخش می‌خواهم که هر قسمت را بتوانم با تیک زدن خاموش و روشن کنم و برای هر کاربر هم بتوانم تنظیماتش را فعال کنم؛ همه قسمت‌های سند».
   از کشوی تنظیمات (فقط مدیر) مثل «کاربران» بالا می‌آید. بالا: کارت خلاصه و انتخاب «همه کاربران» یا یک کاربر؛ زیرش گروه‌های سند (BPHG) با کلید هر بخش (BPHK).
   «همه کاربران» = cfg.bph.d (فقط فرق با پیش‌فرض ذخیره می‌شود)؛ یک کاربر = cfg.bph.u[نام کاربری] (فقط بخش‌هایی که با «همه» فرق دارد؛ نشان «جدا»).
   هر کلید همان لحظه ذخیره می‌شود (هم‌گام با همه گوشی‌ها) و یک ردیف تاریخچه می‌نویسد که چه کسی چه بخشی را برای چه کسی روشن/خاموش کرد. */
const PHQ={u:''};let PHQU=null;
const phqUsers=()=>{const L=((typeof USERS!=='undefined'&&USERS)||PHQU||[]).filter(u=>u.active!==0&&u.active!==false),seen=new Set(L.map(u=>u.username));
  return [...L,...Object.keys(bphCfg().u||{}).filter(n=>!seen.has(n)).map(n=>({username:n,name:n,active:1}))]};
const phqNm=n=>{const u=phqUsers().find(z=>z.username===n);return u?u.name||n:n};
const phqV=(k,u)=>u?bphUsr(k,u):bphAll(k);
const phqOv=(k,u)=>{const U=u&&(bphCfg().u||{})[u];return !!(U&&Object.prototype.hasOwnProperty.call(U,k))};
const phqOvN=u=>Object.keys(((bphCfg().u||{})[u])||{}).filter(k=>BPHK.some(r=>r[0]===k)).length;
const phqOnN=u=>BPHK.filter(r=>phqV(r[0],u)).length;
/* نوشتن: d = همه کاربران؛ u = یک کاربر (برابر با «همه» = جدا نیست و پاک می‌شود) */
function phqPut(f){const c=cfgRec(1),b=c.bph&&typeof c.bph==='object'?JSON.parse(JSON.stringify(c.bph)):{};b.d=b.d||{};b.u=b.u||{};f(b);
  Object.keys(b.u).forEach(n=>{if(!b.u[n]||!Object.keys(b.u[n]).length)delete b.u[n]});c.bph=b;saveCu()}
const phqG=(b,k)=>Object.prototype.hasOwnProperty.call(b.d,k)?+b.d[k]:bphDef(k);
function phqSetK(b,k,v,u){if(!u){if(v===bphDef(k))delete b.d[k];else b.d[k]=v;return}const U=b.u[u]||(b.u[u]={});if(v===phqG(b,k))delete U[k];else U[k]=v}
const phqWho=u=>u?'برای «'+phqNm(u)+'»':'برای همه کاربران';
function phqSet(k,v){const u=PHQ.u,z=BPHK.find(r=>r[0]===k);if(!z)return;phqPut(b=>phqSetK(b,k,v?1:0,u));
  logA('edit','عکس اجباری · '+(BPHG.find(g=>g[0]===z[3])||['',''])[1]+' › '+z[1]+': '+(v?'روشن':'خاموش'),phqWho(u));phqPaint()}
/* ---------- صفحه ---------- */
function vPhreq(){if(!can('phq'))return '<div class="card empty"><b>دسترسی «عکس اجباری سند» برای حساب شما فعال نیست</b></div>';const u=PHQ.u,on=phqOnN(u),N=BPHK.length,U=phqUsers(),ov=u?phqOvN(u):0;
  const chip=(n,t,sub,x)=>`<button type="button" class="phqc${u===n?' on':''}" data-act="phqU" data-u="${esc(n)}"><span class="phqa">${n?esc(userInit(t)):ic('users')}</span><span class="tx"><b>${esc(t)}</b><small>${sub}</small></span>${x?'<i class="phqd" aria-label="تنظیم جدا"></i>':''}</button>`;
  return `<div class="phq">
  <div class="phqh"><div class="phqhi">${ic('cam')}</div><div class="phqht"><b>عکس اجباری در سند</b><small>ردیف تازه بی‌عکس ثبت نمی‌شود؛ دکمه آخر ردیف «عکس و ثبت» می‌شود</small></div>
    <div class="phqhn"><b id="phqOn">${toFa(String(on))}</b><span>از ${toFa(String(N))} بخش روشن</span></div><div class="phqhw" id="phqWho">${esc(phqWho(u))}${u&&ov?' · '+toFa(String(ov))+' بخش جدا از همه':''}</div></div>
  <div class="phqsh"><b>برای چه کسی؟</b><small>${U.length?'هر کاربر می‌تواند تنظیم جدا داشته باشد':'فهرست کاربران در حال دریافت…'}</small></div>
  <div class="phqs">${chip('','همه کاربران','تنظیم اصلی',0)}${U.map(z=>chip(z.username,z.name||z.username,(z.role==='admin'?'مدیر':'کارمند')+(phqOvN(z.username)?' · جدا':' · مثل همه'),phqOvN(z.username))).join('')}</div>
  ${u?`<div class="phqu"><div class="tx"><b>تنظیم «${esc(phqNm(u))}»</b><small id="phqUs">${ov?toFa(String(ov))+' بخش با تنظیم همه فرق دارد (نشان «جدا»)':'مثل همه کاربران؛ هر کلیدی را عوض کنید فقط برای همین کاربر عوض می‌شود'}</small></div>
    <div class="phqub"><button type="button" class="us2a" data-act="phqUAll" data-v="1">همه روشن</button><button type="button" class="us2a" data-act="phqUAll" data-v="0">همه خاموش</button>${ov?`<button type="button" class="us2a phqr" data-act="phqURes">مثل همه</button>`:''}</div></div>`:''}
  ${BPHG.map(([g,t,i])=>{const L=BPHK.filter(r=>r[3]===g),n=L.filter(r=>phqV(r[0],u)).length;return `<div class="us2g phqg${n?' on':''}" data-g="${g}"><div class="us2gh"><span class="us2gi">${ic(i)}</span><b>${t}</b><em data-gc="${g}">${toFa(String(n))}/${toFa(String(L.length))}</em><button type="button" class="us2a" data-act="phqGrp" data-g="${g}">${n===L.length?'همه خاموش':'همه روشن'}</button></div>
    ${L.map(([k,tt,d])=>`<label class="us2p phqp"><span class="tx"><b>${tt}${`<em class="phqo"${phqOv(k,u)?'':' hidden'} data-o="${k}">جدا</em>`}</b>${d?`<small>${d}</small>`:''}</span><input type="checkbox" data-k="${k}"${phqV(k,u)?' checked':''}><span class="us2tg"></span></label>`).join('')}</div>`}).join('')}
  <div class="phqn">${ic('info')}<span>ردیف‌های قدیمی که عکس نداشتند آزادانه ویرایش می‌شوند. «مانده قبلی»، تخفیف، اضافه و کسر عکس نمی‌خواهند. قطعه‌های اتیکت‌دار که با بارکد به سند اضافه می‌شوند عکس نمی‌خواهند. در کارتخوان و حواله بعد از عکس اول رسید بررسی می‌شود و بعد خودتان «افزودن» را می‌زنید.</span></div></div>`}
const aPhreq=()=>'';
function bindPhreq(){if(!can('phq'))return;const V=$('view');if(V&&!V._phq){V._phq=1;V.addEventListener('change',e=>{const I=e.target;if(cur!=='phreq'||!I||!I.matches||!I.matches('input[data-k]'))return;phqSet(I.dataset.k,I.checked)})}
  if(!((typeof USERS!=='undefined'&&USERS)||PHQU)&&!bindPhreq.ld){bindPhreq.ld=1;api('/api/users').then(j=>{PHQU=j.users||[];if(cur==='phreq')render()}).catch(()=>{}).finally(()=>{bindPhreq.ld=0})}}
/* بعد از هر کلید: شمارنده‌ها و نشان‌ها بدون ساختن دوباره صفحه (حرکت کلید قطع نشود) */
function phqPaint(){const u=PHQ.u,R=document.querySelector('#view .phq');if(!R)return;const t=$('phqOn');if(t)t.textContent=toFa(String(phqOnN(u)));const ov=u?phqOvN(u):0,w=$('phqWho');if(w)w.textContent=phqWho(u)+(u&&ov?' · '+toFa(String(ov))+' بخش جدا از همه':'');
  const us=$('phqUs');if(us)us.textContent=ov?toFa(String(ov))+' بخش با تنظیم همه فرق دارد (نشان «جدا»)':'مثل همه کاربران؛ هر کلیدی را عوض کنید فقط برای همین کاربر عوض می‌شود';
  R.querySelectorAll('.phqg').forEach(G=>{const g=G.dataset.g,L=BPHK.filter(r=>r[3]===g),n=L.filter(r=>phqV(r[0],u)).length,e=G.querySelector('[data-gc]'),b=G.querySelector('[data-act="phqGrp"]');if(e)e.textContent=toFa(String(n))+'/'+toFa(String(L.length));if(b)b.textContent=n===L.length?'همه خاموش':'همه روشن';G.classList.toggle('on',n>0)});
  R.querySelectorAll('[data-o]').forEach(e=>{e.hidden=!phqOv(e.dataset.o,u)});R.querySelectorAll('input[data-k]').forEach(i=>{const v=!!phqV(i.dataset.k,u);if(i.checked!==v)i.checked=v});
  const c=R.querySelector('.phqc.on small');if(c&&u)c.textContent=(((phqUsers().find(z=>z.username===u)||{}).role==='admin')?'مدیر':'کارمند')+(ov?' · جدا':' · مثل همه');if(c&&u){const d=c.closest('.phqc');let x=d.querySelector('.phqd');if(ov&&!x){x=document.createElement('i');x.className='phqd';d.appendChild(x)}else if(!ov&&x)x.remove()}
  const rb=R.querySelector('[data-act="phqURes"]');if(u&&!ov&&rb)rb.remove();else if(u&&ov&&!rb){const B=R.querySelector('.phqub');if(B)B.insertAdjacentHTML('beforeend','<button type="button" class="us2a phqr" data-act="phqURes">مثل همه</button>')}}
ACT.phqU=d=>{PHQ.u=d.u||'';render();const c=document.querySelector('#view .phqc.on');if(c&&c.scrollIntoView)c.scrollIntoView({block:'nearest',inline:'center',behavior:RM()?'auto':'smooth'})};
ACT.phqGrp=d=>{const u=PHQ.u,L=BPHK.filter(r=>r[3]===d.g),all=L.every(r=>phqV(r[0],u)),v=all?0:1;phqPut(b=>L.forEach(r=>phqSetK(b,r[0],v,u)));
  logA('edit','عکس اجباری · '+(BPHG.find(g=>g[0]===d.g)||['',''])[1]+': همه '+(v?'روشن':'خاموش'),phqWho(u));phqPaint()};
ACT.phqUAll=d=>{const u=PHQ.u;if(!u)return;const v=+d.v?1:0;phqPut(b=>BPHK.forEach(r=>phqSetK(b,r[0],v,u)));logA('edit','عکس اجباری · همه بخش‌ها: '+(v?'روشن':'خاموش'),phqWho(u));phqPaint()};
ACT.phqURes=()=>{const u=PHQ.u;if(!u)return;phqPut(b=>{delete b.u[u]});logA('edit','عکس اجباری · مثل همه کاربران',phqWho(u));phqPaint();toast('«'+phqNm(u)+'» از تنظیم همه پیروی می‌کند')};
