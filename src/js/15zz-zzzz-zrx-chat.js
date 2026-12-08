/* ---- v122.3 پیام‌رسان داخلی مغازه، شبیه تلگرام (سرور: server/staff.js، /api/chat/*) ----
   صاحب اپ: «یک قسمت چت بین کاربران مغازه مثل تلگرام: گروه، پروفایل هر کاربر، پیام و عکس فرستادن، کانال؛ طراحی مثل تلگرام».
   صفحه‌ها: «chats» (فهرست گفتگوها، همکاران، جستجو، دسته‌ها) و «chat» (گفتگو: حباب‌ها، روزها، پاسخ، عکس، ✓✓، ویرایش و حذف).
   داده: CHT روی همین گوشی (LS m_cht، فقط برای همان کاربر)؛ هر بار نسخه پیام‌رسان سرور (cv در همگام‌سازی 10) عوض شود
   یا هر ۲٫۵ ثانیه در صفحه‌های پیام‌رسان، تغییرها از /api/chat/sync?v= گرفته می‌شود. پیام فرستاده‌شده اول روی صفحه می‌آید
   (cid) و اگر اینترنت نبود با «دوباره» یا خودکار بعد از وصل شدن فرستاده می‌شود؛ عضویت و اجازه‌ها را سرور تعیین می‌کند. */
FULLP.add('chats');SLIDEP.add('chats');FULLP.add('chat');SLIDEP.add('chat');
TITLES.chats='پیام‌رسان';TITLES.chat='گفتگو';PARENT.chats='home';PARENT.chat='chats';
const CHT={v:0,me:0,C:new Map(),M:new Map(),RD:new Map(),U:new Map(),P:new Map(),dt:0,open:0,f:'a',q:'',ld:0,fl:0,rp:null,ed:null,dr:{},hm:new Map(),hl:0,nt:0,sv:0,lr:{},ud:0,ic:new Map(),miss:new Map(),g:null,pk:null,pc:null};
const CHH=['#e17076','#eda86c','#a695e7','#7bc862','#5fbec0','#65aadd','#ee7aae'];
const chtHue=id=>CHH[Math.abs(+id||0)%CHH.length];
/* حرف اول نام؛ «ه» تنها شبیه «۵» دیده می‌شود → شکل آغازی «هـ». گروه و کانال: حرف اول دو کلمه اول (مثل تلگرام) */
function chtIni(nm,two){const W=String(nm||'').trim().split(/\s+/).filter(Boolean);if(!W.length)return '؟';let t=[...W[0]][0];if(two&&W[1])t+=[...W[1]][0];return t==='ه'?'ه\u200d':t}
/* ---------- داده ---------- */
function chtLoad(){try{const o=JSON.parse(LS.getItem('m_cht')||'null');if(!o||!ME||o.me!==ME.id)return;CHT.v=o.v||0;CHT.me=o.me;
  for(const c of o.C||[])CHT.C.set(c.id,c);for(const k of Object.keys(o.M||{}))CHT.M.set(+k,o.M[k]);for(const [c,u,n] of o.R||[])chtRd(c,u,n);for(const u of o.U||[])CHT.U.set(u.id,u);
  for(const p of o.P||[]){p.st='f';CHT.P.set(p.cid,p)}}catch(e){}}
function chtSave(){clearTimeout(CHT.sv);CHT.sv=setTimeout(()=>{try{const M={};for(const [k,a] of CHT.M)M[k]=a.slice(-40);const R=[];for(const [c,m] of CHT.RD)for(const [u,n] of m)R.push([c,u,n]);
  LS.setItem('m_cht',JSON.stringify({v:CHT.v,me:CHT.me,C:[...CHT.C.values()],M,R,U:[...CHT.U.values()],P:[...CHT.P.values()]}))}catch(e){}},500)}
function chtReset(){CHT.v=0;CHT.C.clear();CHT.M.clear();CHT.RD.clear();CHT.U.clear();CHT.P.clear();CHT.hm.clear();CHT.open=0;CHT.me=ME?ME.id:0}
function chtRd(c,u,n){let m=CHT.RD.get(c);if(!m)CHT.RD.set(c,m=new Map());if(!(m.get(u)>=n))m.set(u,n)}
const chtMyRd=c=>{const m=CHT.RD.get(c);return (m&&m.get(CHT.me))||0};
/* پیام‌ها به ترتیب شماره؛ پیامی که دوباره بیاید (ویرایش، حذف) جای قبلی را می‌گیرد */
function chtPut(m){let a=CHT.M.get(m.chat);if(!a)CHT.M.set(m.chat,a=[]);if(m.cid&&m.uid===CHT.me)CHT.P.delete(m.cid);
  let lo=0,hi=a.length;while(lo<hi){const md=(lo+hi)>>1;if(a[md].n<m.n)lo=md+1;else hi=md}if(a[lo]&&a[lo].n===m.n){a[lo]=m;return false}a.splice(lo,0,m);return true}
async function chtPull(){if(!TOKEN||!ME||!can('chat')||CHT.ld||(typeof whHeld==='function'&&whHeld()))return;if(CHT.me&&CHT.me!==ME.id)chtReset();CHT.ld=1;let again=0;
  try{const j=await api('/api/chat/sync?v='+CHT.v);if(CHT.v&&(j.reset||j.v<CHT.v)){CHT.v=0;again=1}else chtApply(j)}catch(e){}finally{CHT.ld=0}
  if(again)return chtPull();if([...CHT.P.values()].some(p=>p.st==='f'&&!p.bad))chtFlush()}
function chtApply(j){const fresh=!CHT.v;if(fresh){CHT.C.clear();CHT.M.clear();CHT.RD.clear()}CHT.me=j.me;CHT.dt=(j.t||Date.now())-Date.now();
  CHT.U.clear();for(const u of j.users||[])CHT.U.set(u.id,u);let chg=fresh;
  for(const c of j.chats||[]){chg=1;if(c.gone){CHT.C.delete(c.id);CHT.M.delete(c.id);if(cur==='chat'&&CHT.open===c.id){toast('این گفتگو دیگر در دسترس شما نیست',true);go('chats')}}else CHT.C.set(c.id,c)}
  const nw=[];for(const m of j.msgs||[]){chg=1;if(chtPut(m)&&!fresh&&m.uid!==CHT.me&&!m.sys&&!m.del)nw.push(m)}
  for(const r of j.reads||[]){chg=1;chtRd(r.chat,r.uid,r.n)}
  if(fresh)for(const [k,a] of CHT.M)CHT.hm.set(k,a.length>=60);CHT.v=j.v||CHT.v;if(chg)chtSave();chtUi(nw,chg)}
/* نسخه پیام‌رسان سرور در هر همگام‌سازی (10) */
function chtCv(cv){if(cv!=null&&ME&&TOKEN&&cv!==CHT.v)chtPull()}
const chtAll=id=>{const a=CHT.M.get(id)||[],p=[...CHT.P.values()].filter(x=>x.chat===id).sort((x,y)=>x.at<y.at?-1:1);return p.length?a.concat(p):a};
function chtLast(c){const a=chtAll(c.id);return a[a.length-1]||null}
function chtUn(c){const a=CHT.M.get(c.id)||[],r=chtMyRd(c.id);let n=0;for(let i=a.length-1;i>=0&&a[i].n>r;i--){const m=a[i];if(m.uid!==CHT.me&&!m.del&&!m.sys)n++}return n}
function chtUnread(){let n=0;for(const c of CHT.C.values())n+=chtUn(c);return n}
const chtOther=c=>c.kind==='dm'?CHT.U.get((c.members||[]).find(x=>x!==CHT.me)):null;
const chtNm=uid=>uid===CHT.me?'شما':((CHT.U.get(uid)||{}).name||'همکار سابق');
function chtTitle(c){if(!c)return '';if(c.kind==='dm'){const u=chtOther(c);return u?u.name:'همکار سابق'}return c.title||(c.kind==='channel'?'کانال':'گروه')}
const chtAdm=c=>!!c&&(isAdmin()||c.owner===CHT.me||(c.admins||[]).includes(CHT.me));
const chtCanPost=c=>!!c&&(c.kind!=='channel'||chtAdm(c));
const chtSrv=()=>Date.now()+CHT.dt;
const chtOn=u=>!!u&&!!u.seen&&chtSrv()-u.seen<65e3;
/* ---------- زمان و روز ---------- */
const chtDay=at=>{const d=new Date(at);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const chtToday=()=>chtDay(Date.now());
function chtDdiff(iso){return Math.round((new Date(chtToday()+'T12:00:00')-new Date(iso+'T12:00:00'))/864e5)}
function chtJd(iso,yr){const j=g2j(iso);return toFa(String(j[2]))+' '+JM[j[1]-1]+(yr&&j[0]!==g2j(chtToday())[0]?' '+toFa(String(j[0])):'')}
const chtHm=at=>hm(Date.parse(at));
function chtDayL(iso){const n=chtDdiff(iso);if(!n)return 'امروز';if(n===1)return 'دیروز';return (n<7?esc(dates(iso).wd)+'، ':'')+chtJd(iso,1)}
function chtTm(at){const d=chtDay(at),n=chtDdiff(d);if(!n)return chtHm(at);if(n===1)return 'دیروز';if(n<7)return esc(dates(d).wd);return chtJd(d)}
function chtSeen(u){if(!u)return 'همکار سابق';if(chtOn(u))return 'آنلاین';if(!u.seen)return 'آخرین بازدید: مدتی پیش';const d=chtSrv()-u.seen;
  if(d<3600e3)return 'آخرین بازدید '+toFa(String(Math.max(1,Math.round(d/60e3))))+' دقیقه پیش';const ms=u.seen-CHT.dt,dy=chtDay(ms),n=chtDdiff(dy);
  return 'آخرین بازدید '+(!n?'امروز ساعت '+hm(ms):n===1?'دیروز ساعت '+hm(ms):chtJd(dy,1))}
/* ---------- آواتار و عکس‌ها ---------- */
function chtImgTag(k,cls){const s=CHT.ic.get(k);return `<img class="${cls||''}" data-ck="${esc(k)}"${s?` src="${s}"`:''} alt="" draggable="false">`}
function chtAvUH(uid,sz){const u=CHT.U.get(uid)||{};const nm=u.name||'؟';return `<span class="mgx-av" style="--s:${sz}px;--h:${chtHue(uid)}"><span class="i0">${esc(chtIni(nm))}</span>${u.av?chtImgTag(u.av):''}${sz>=40&&uid!==CHT.me&&chtOn(u)?'<i class="mgx-on"></i>':''}</span>`}
function chtAvH(c,sz){if(c.kind==='dm'){const u=chtOther(c);return u?chtAvUH(u.id,sz):`<span class="mgx-av" style="--s:${sz}px;--h:#9aa3b2"><span class="i0">${ic('user')}</span></span>`}
  return `<span class="mgx-av${c.kind==='channel'?' ch':' gp'}" style="--s:${sz}px;--h:${chtHue(c.id+3)}"><span class="i0">${c.title?esc(chtIni(c.title,1)):ic(c.kind==='channel'?'mega':'users')}</span>${c.av?chtImgTag(c.av):''}</span>`}
/* حافظه کوچک عکس‌ها: دوباره ساختن فهرست پیام‌ها عکس را چشمک‌زن نمی‌کند؛ عکسی که هنوز روی سرور نرسیده بعداً دوباره خوانده می‌شود */
async function chtImgs(root){for(const im of (root||document).querySelectorAll('img[data-ck]:not([src])')){const k=im.dataset.ck,ms=CHT.miss.get(k);if(ms&&Date.now()-ms<8000)continue;
    let v=CHT.ic.get(k);if(!v){v=await imgGet(k);if(v){CHT.ic.set(k,v);if(CHT.ic.size>90)CHT.ic.delete(CHT.ic.keys().next().value)}}
    if(v){for(const x of document.querySelectorAll('img[data-ck="'+CSS.escape(k)+'"]:not([src])'))x.src=v;CHT.miss.delete(k)}else{CHT.miss.set(k,Date.now());im.closest('.mgx-bim')&&im.closest('.mgx-bim').classList.add('ld')}}}
const chtDim=k=>{const m=/:(\d{2,5})x(\d{2,5})$/.exec(k||'');return m?[+m[1],+m[2]]:[4,3]};
/* ---------- فهرست گفتگوها ---------- */
function chtList(){return [...CHT.C.values()].map(c=>{const m=chtLast(c);return {c,t:m?(m.at||''):(c.upd||c.created_at||'')}}).sort((a,b)=>a.t<b.t?1:-1).map(x=>x.c)}
function chtPvT(c,m){if(!m)return '';if(m.del)return 'پیام حذف شد';if(m.sys)return ((CHT.U.get(m.uid)||{}).name||'همکار سابق')+' '+(m.text||'');let s=(m.text||'').replace(/\s+/g,' ').trim();if(m.img)s='عکس'+(s?' · '+s:'');return s}
function chtPvH(c,m){if(!m)return `<i>${c.kind==='channel'?'کانال ساخته شد':c.kind==='group'?'گروه ساخته شد':'هنوز پیامی نیست'}</i>`;
  const who=m.sys||m.del?'':m.uid===CHT.me?'<b>شما: </b>':c.kind==='group'?`<b>${esc(chtNm(m.uid))}: </b>`:'';
  return who+(m.img&&!m.del?`<span class="mgx-pi">${ic('gal')}</span>`:'')+`<span class="${m.sys||m.del?'sy':''}">${esc(chtPvT(c,m).slice(0,120))}</span>`}
function chtOthRd(c,n){const R=CHT.RD.get(c.id);if(!R)return false;for(const [u,x] of R)if(u!==CHT.me&&x>=n)return true;return false}
function chtTickH(c,m){if(m.st==='s')return `<i class="mgx-tk pd">${ic('clock')}</i>`;if(m.st==='f')return `<i class="mgx-tk er">${ic('alert')}</i>`;const rd=chtOthRd(c,m.n);return `<i class="mgx-tk${rd?' rd':''}">${ic(rd?'dbl':'check')}</i>`}
function chtRowH(c){const m=chtLast(c),un=chtUn(c),mine=m&&m.uid===CHT.me&&!m.sys&&!m.del;
  return `<button type="button" class="mgx-r${un?' un':''}" data-act="chtOpen" data-id="${c.id}">${chtAvH(c,52)}<span class="mgx-rt"><span class="l1">${c.kind==='channel'?`<i class="mgx-k">${ic('mega')}</i>`:c.kind==='group'?`<i class="mgx-k">${ic('users')}</i>`:''}<b>${esc(chtTitle(c))}</b>${mine?chtTickH(c,m):''}<time>${m?chtTm(m.at):''}</time></span>
    <span class="l2"><span class="pv">${chtPvH(c,m)}</span>${un?`<em class="mgx-ub">${toFa(un>99?'99+':String(un))}</em>`:''}</span></span></button>`}
const CHTF=[['a','همه'],['d','خصوصی'],['g','گروه‌ها'],['c','کانال‌ها']],chtFk={d:'dm',g:'group',c:'channel'};
function chtFlH(){const L=[...CHT.C.values()],K=new Set(L.map(c=>c.kind));if(K.size<2)return '';return CHTF.filter(([k])=>k==='a'||K.has(chtFk[k])).map(([k,l])=>{const un=L.filter(c=>k==='a'||c.kind===chtFk[k]).reduce((s,c)=>s+chtUn(c),0);
  return `<button type="button" class="${CHT.f===k?'on':''}" data-act="chtF" data-k="${k}">${l}${un?`<em>${toFa(String(un))}</em>`:''}</button>`}).join('')}
const chtUsers=()=>[...CHT.U.values()].filter(u=>u.id!==CHT.me).sort((a,b)=>(chtOn(b)-chtOn(a))||((b.seen||0)-(a.seen||0))||a.name.localeCompare(b.name,'fa'));
function chtPplH(){const U=chtUsers();if(!U.length)return '';return `<div class="mgx-pp" role="list">${U.map(u=>`<button type="button" role="listitem" class="mgx-p" data-act="chtDm" data-u="${u.id}">${chtAvUH(u.id,54)}<span>${esc(String(u.name).split(/\s+/)[0])}</span></button>`).join('')}</div>`}
function chtsListH(){const Q=CHT.q.trim();let L=chtList();if(CHT.f!=='a'&&!Q)L=L.filter(c=>c.kind===chtFk[CHT.f]);
  if(Q){const q=srQ(Q),L2=L.filter(c=>srHit(chtTitle(c)+' '+(c.about||''),q)),U=chtUsers().filter(u=>srHit(u.name+' '+u.username,q));
    let h=L2.map(chtRowH).join('');if(U.length)h+=`<div class="mgx-sh2">همکاران</div>`+U.map(u=>`<button type="button" class="mgx-r" data-act="chtDm" data-u="${u.id}">${chtAvUH(u.id,52)}<span class="mgx-rt"><span class="l1"><b>${esc(u.name)}</b></span><span class="l2"><span class="pv${chtOn(u)?' on':''}">${esc(chtSeen(u))}</span></span></span></button>`).join('');
    return h||`<div class="mgx-e">${ic('search')}<b>چیزی پیدا نشد</b><small>نام همکار، گروه یا کانال را بنویسید</small></div>`}
  if(!L.length)return `<div class="mgx-e">${ic('chat')}<b>${CHT.C.size?'گفتگویی در این دسته نیست':'هنوز گفتگویی ندارید'}</b><small>${CHT.U.size>1?'یکی از همکاران بالا را بزنید یا با «✎» گروه بسازید':'وقتی همکار دیگری کاربر برنامه شد این‌جا با او گفتگو کنید'}</small></div>`;
  return L.map(chtRowH).join('')}
function vChats(){if(!CHT.v&&!CHT.ld)setTimeout(chtPull,0);return `<div class="mgx" id="mgxS"><div class="fsearch mgx-q">${ic('search')}<input id="mgxQ" type="search" placeholder="جستجوی همکار، گروه یا کانال" value="${esc(CHT.q)}" autocomplete="off" enterkeyhint="search"></div>
  <div id="mgxPP">${CHT.q?'':chtPplH()}</div><div class="mgx-fl" id="mgxF">${CHT.q?'':chtFlH()}</div><div id="mgxCL" class="mgx-cl">${CHT.v||CHT.C.size?chtsListH():'<div class="mgx-e"><span class="spin"></span></div>'}</div></div>`}
function aChats(){return `<button type="button" class="mgx-fab" data-act="chtNew" aria-label="گفتگو یا گروه تازه">${ic('edit')}</button>`}
function chtsPaint(){if(cur!=='chats')return;const L=$('mgxCL'),P=$('mgxPP'),F=$('mgxF');if(L)L.innerHTML=chtsListH();if(P)P.innerHTML=CHT.q?'':chtPplH();if(F)F.innerHTML=CHT.q?'':chtFlH();chtImgs($('view'))}
function chtsBind(){const I=$('mgxQ');if(I)I.oninput=()=>{CHT.q=I.value;chtsPaint()};chtImgs($('view'));chtBadge()}
ACT.chtF=d=>{CHT.f=d.k;chtsPaint()};
ACT.chtOpen=d=>chtGo(+d.id);
ACT.chtGo0=()=>{CHT.q='';go('chats')};
function chtGo(id){if(!CHT.C.has(id))return;CHT.open=id;const a=CHT.M.get(id)||[],r=chtMyRd(id),f=a.find(m=>m.n>r&&m.uid!==CHT.me&&!m.sys&&!m.del);CHT.ud=f?f.n:0;CHT.rp=null;CHT.ed=null;
  try{closeSheet()}catch(e){}if(cur==='chat')render();else go('chat')}
ACT.chtDm=async d=>{const uid=+d.u;const ex=[...CHT.C.values()].find(c=>c.kind==='dm'&&(c.members||[]).includes(uid));if(ex){chtGo(ex.id);return}
  try{const j=await api('/api/chat/dm',{uid});CHT.C.set(j.chat.id,j.chat);chtGo(j.chat.id);chtPull()}catch(e){toast(e.message,true)}};
/* ---------- صفحه گفتگو ---------- */
function chtEmo(t){try{return !!t&&t.length<=24&&/^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u.test(t.trim())}catch(e){return false}}
function chtRqH(c,n){const a=CHT.M.get(c.id)||[],m=a.find(x=>x.n===n);return `<button type="button" class="mgx-rq" data-act="chtJump" data-n="${n}" style="--h:${m?chtHue(m.uid):'#9aa3b2'}"><b>${m?esc(chtNm(m.uid)):'پیام'}</b><span>${m?esc(chtPvT(c,m).slice(0,90)||'عکس'):'پیام قبلی'}</span></button>`}
function chtBimH(k){const [w,h]=chtDim(k);return `<button type="button" class="mgx-bim" data-act="chtImg" data-k="${esc(k)}" style="aspect-ratio:${w}/${h}">${chtImgTag(k)}</button>`}
function chtMsgH(c,m,first,last,grp){const me=m.uid===CHT.me,k=m.n!=null?`data-n="${m.n}"`:`data-cid="${esc(m.cid)}"`,cls='mgx-m '+(me?'me':'ot')+(first?' f':'')+(last?' l':'')+(grp&&!me?' gp':'');
  const av=grp&&!me?`<span class="mgx-ma">${last?`<button type="button" data-act="chtUser" data-u="${m.uid}" aria-label="${esc(chtNm(m.uid))}">${chtAvUH(m.uid,34)}</button>`:''}</span>`:'';
  if(m.del)return `<div class="${cls} dl" ${k}>${av}<div class="mgx-b"><span class="mgx-tx dt">${ic('trash')}<span>این پیام حذف شد</span></span><span class="mgx-mt">${chtHm(m.at)}</span></div></div>`;
  const nm=grp&&!me&&first?`<b class="mgx-nm" style="--h:${chtHue(m.uid)}">${esc(chtNm(m.uid))}</b>`:'',big=!m.img&&!m.reply&&chtEmo(m.text);
  const mt=`<span class="mgx-mt">${m.edited?'<i>ویرایش‌شده</i>':''}<span>${chtHm(m.at)}</span>${me?chtTickH(c,m):''}</span>`;
  return `<div class="${cls}${big?' big':''}${m.img&&!m.text?' io':''}${m.img?' hi':''}" ${k} id="${m.n!=null?'mgxm'+m.n:'mgxp'+esc(m.cid)}">${av}<div class="mgx-b" data-act="chtMsg" ${k}>${nm}${m.reply?chtRqH(c,m.reply):''}${m.img?chtBimH(m.img):''}${m.text?`<span class="mgx-tx" dir="auto">${esc(m.text)}</span>`:''}${mt}</div></div>`}
function chtMsgsH(c){const A=chtAll(c.id),grp=c.kind!=='dm';if(!A.length)return `<div class="mgx-st">${chtAvH(c,72)}<b>${esc(chtTitle(c))}</b><small>${c.kind==='dm'?'هنوز پیامی نفرستاده‌اید؛ اولین پیام را بنویسید':c.kind==='channel'?(chtCanPost(c)?'اولین پیام کانال را بگذارید':'هنوز پیامی در کانال نیست'):'گروه آماده است؛ اولین پیام را بنویسید'}</small></div>`;
  let h='',pd='',prev=null;for(let i=0;i<A.length;i++){const m=A[i],nx=A[i+1],d=chtDay(m.at);
    if(d!==pd){h+=`<div class="mgx-dy"><span>${chtDayL(d)}</span></div>`;pd=d;prev=null}
    if(CHT.ud&&m.n===CHT.ud)h+=`<div class="mgx-ud" id="mgxUd"><span>پیام‌های خوانده‌نشده</span></div>`;
    if(m.sys){h+=`<div class="mgx-sy"><span>${esc((CHT.U.get(m.uid)||{}).name||'همکار سابق')} ${esc(m.text||'')}</span></div>`;prev=null;continue}
    const gap=(a,b)=>Date.parse(b.at)-Date.parse(a.at)>5*60e3,first=!prev||prev.uid!==m.uid||gap(prev,m),last=!nx||nx.sys||nx.uid!==m.uid||chtDay(nx.at)!==d||gap(m,nx)||(CHT.ud&&nx.n===CHT.ud);
    h+=chtMsgH(c,m,first,last,grp);prev=m}return h}
function chtOlderH(c){const a=CHT.M.get(c.id)||[];if(CHT.hm.get(c.id)===false||a.length<20)return a.length?`<div class="mgx-beg">${ic('chat')}<span>آغاز گفتگو</span></div>`:'';return `<div class="mgx-beg ld"><span class="spin"></span></div>`}
function chtSub(c){if(c.kind==='dm')return chtSeen(chtOther(c));const n=(c.members||[]).length,on=(c.members||[]).filter(u=>u!==CHT.me&&chtOn(CHT.U.get(u))).length;return toFa(String(n))+(c.kind==='channel'?' دنبال‌کننده':' عضو')+(on?'، '+toFa(String(on))+' آنلاین':'')}
function vChat(){const c=CHT.C.get(CHT.open);if(!c)return `<div class="card empty"><b>گفتگو پیدا نشد</b></div>`;return `<div class="mgx-cv" id="mgxV"><div id="mgxO">${chtOlderH(c)}</div><div id="mgxL" class="mgx-ml">${chtMsgsH(c)}</div></div>`}
function aChat(){const c=CHT.C.get(CHT.open);if(!c)return '';const dn=`<button type="button" class="mgx-dn" id="mgxDn" data-act="chtDown" aria-label="پایین گفتگو">${ic('chev')}<em></em></button>`;
  if(!chtCanPost(c))return `<div class="mgxc ro">${dn}<span>${ic('mega')}فقط مدیران این کانال پیام می‌گذارند</span></div>`;
  return `<div class="mgxc" id="mgxC">${dn}<div class="mgxc-x" id="mgxX">${chtCtxH()}</div><div class="mgxc-r"><label class="mgxc-b at" aria-label="فرستادن عکس">${ic('clip2')}<input type="file" accept="image/*" multiple data-chtf hidden></label>
    <textarea id="mgxT" rows="1" dir="auto" placeholder="${c.kind==='channel'?'پیام به کانال':'پیام'}" maxlength="4000" enterkeyhint="enter">${esc(CHT.dr[c.id]||'')}</textarea><button type="button" class="mgxc-b sd" data-act="chtSend" aria-label="فرستادن">${ic('send')}</button></div></div>`}
function chtCtxH(){const c=CHT.C.get(CHT.open);if(CHT.ed){const m=(CHT.M.get(CHT.open)||[]).find(x=>x.n===CHT.ed);return `<div class="mgxc-q ed">${ic('edit')}<span><b>ویرایش پیام</b><small>${esc((m&&m.text||'').slice(0,80))}</small></span><button type="button" data-act="chtCtxX" aria-label="لغو">${ic('x')}</button></div>`}
  if(CHT.rp){const m=(CHT.M.get(CHT.open)||[]).find(x=>x.n===CHT.rp);return m?`<div class="mgxc-q" style="--h:${chtHue(m.uid)}">${ic('reply')}<span><b>پاسخ به ${esc(chtNm(m.uid))}</b><small>${esc(chtPvT(c,m).slice(0,80)||'عکس')}</small></span><button type="button" data-act="chtCtxX" aria-label="لغو">${ic('x')}</button></div>`:''}return ''}
function chtCtxPaint(){const X=$('mgxX');if(X)X.innerHTML=chtCtxH()}
ACT.chtCtxX=()=>{if(CHT.ed){CHT.ed=null;const T=$('mgxT');if(T){T.value=CHT.dr[CHT.open]||'';chtGrow(T)}}CHT.rp=null;chtCtxPaint()};
function chtHd(){const T=document.querySelector('#bar .tt2'),c=CHT.C.get(CHT.open);if(!T||cur!=='chat'||!c)return;T.classList.add('mgx-hd');
  T.innerHTML=`<button type="button" class="mgx-hb" data-act="chtInfo">${chtAvH(c,40)}<span class="tx"><b>${esc(chtTitle(c))}</b><small id="mgxHs" class="${c.kind==='dm'&&chtOn(chtOther(c))?'on':''}">${esc(chtSub(c))}</small></span></button>`}
function chtHdSt(){const s=$('mgxHs'),c=CHT.C.get(CHT.open);if(s&&c){s.textContent=chtSub(c);s.classList.toggle('on',c.kind==='dm'&&chtOn(chtOther(c)))}}
const chtNearB=V=>V.scrollHeight-V.scrollTop-V.clientHeight<110;
function chtBind(){const V=$('view'),c=CHT.C.get(CHT.open);chtHd();chtVV();if(!V||!c)return;chtImgs(V);const T=$('mgxT');
  if(T){chtGrow(T);T.oninput=()=>{if(!CHT.ed)CHT.dr[c.id]=T.value;chtGrow(T);chtSdBtn()};
    T.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();ACT.chtSend()}};chtSdBtn()}
  const sc=()=>{const U=CHT.ud&&$('mgxUd');if(U&&U.offsetTop>V.clientHeight*.6)V.scrollTop=Math.max(0,U.offsetTop-70);else V.scrollTop=V.scrollHeight;chtDnPaint()};sc();requestAnimationFrame(sc);setTimeout(()=>{sc();if(V.scrollTop<260)chtOlder(c)},220);
  chtMarkRead(c)}
function chtSdBtn(){const T=$('mgxT'),C=$('mgxC');if(C&&T)C.classList.toggle('ty',!!T.value.trim())}
function chtGrow(T){T.style.height='auto';T.style.height=Math.min(140,Math.max(40,T.scrollHeight))+'px'}
function chtPaint(){const L=$('mgxL'),V=$('view'),c=CHT.C.get(CHT.open);if(cur!=='chat'||!L||!V||!c)return;const nb=chtNearB(V),st=V.scrollTop;
  L.innerHTML=chtMsgsH(c);const O=$('mgxO');if(O)O.innerHTML=chtOlderH(c);chtImgs(L);if(nb)V.scrollTop=V.scrollHeight;else V.scrollTop=st;chtDnPaint();chtMarkRead(c);chtHdSt()}
/* پایین‌ترین پیام دیده‌شده = خوانده شد (فقط وقتی همین گفتگو باز و برنامه جلوی چشم است) */
function chtMarkRead(c){if(!c||cur!=='chat'||CHT.open!==c.id||document.hidden)return;const a=CHT.M.get(c.id)||[],m=a[a.length-1];if(!m||m.n<=chtMyRd(c.id))return;
  const V=$('view');if(V&&!chtNearB(V)&&CHT.ud)return;chtRd(c.id,CHT.me,m.n);chtBadge();chtSave();clearTimeout(CHT.lr[c.id]);CHT.lr[c.id]=setTimeout(()=>api('/api/chat/read',{chat:c.id,n:m.n}).catch(()=>{}),350)}
function chtDnPaint(){const B=$('mgxDn'),V=$('view'),c=CHT.C.get(CHT.open);if(!B||!V||!c)return;const show=!chtNearB(V);B.classList.toggle('on',show);const un=chtUn(c);const e=B.querySelector('em');if(e)e.textContent=un&&show?toFa(String(un)):''}
ACT.chtDown=()=>{const V=$('view');if(!V)return;CHT.ud=0;V.scrollTo({top:V.scrollHeight,behavior:RM()?'auto':'smooth'});setTimeout(()=>chtMarkRead(CHT.C.get(CHT.open)),400)};
/* اسکرول گفتگو: نزدیک بالا = پیام‌های قدیمی‌تر؛ پایین = خوانده شد */
$('view')&&$('view').addEventListener('scroll',()=>{if(cur!=='chat')return;const V=$('view'),c=CHT.C.get(CHT.open);if(!c)return;chtDnPaint();if(chtNearB(V))chtMarkRead(c);if(V.scrollTop<260)chtOlder(c)},{passive:true});
async function chtOlder(c){if(CHT.hl||CHT.hm.get(c.id)===false)return;const a=CHT.M.get(c.id)||[];if(a.length<20){CHT.hm.set(c.id,false);return}CHT.hl=1;
  try{const j=await api('/api/chat/hist?chat='+c.id+'&before='+a[0].n);for(const m of j.msgs||[])chtPut(m);CHT.hm.set(c.id,!!j.more);
    /* خط «خوانده‌نشده» روی اولین پیام خوانده‌نشده، حتی اگر در بخش قدیمی‌تر باشد */if(CHT.ud&&CHT.open===c.id){const r=chtMyRd(c.id),f=(j.msgs||[]).filter(m=>m.n>r&&m.uid!==CHT.me&&!m.sys&&!m.del).sort((x,y)=>x.n-y.n)[0];if(f&&f.n<CHT.ud)CHT.ud=f.n}
    const V=$('view');if(cur==='chat'&&CHT.open===c.id&&V){const h0=V.scrollHeight,s0=V.scrollTop;const L=$('mgxL'),O=$('mgxO');if(L)L.innerHTML=chtMsgsH(c);if(O)O.innerHTML=chtOlderH(c);V.scrollTop=s0+(V.scrollHeight-h0);chtImgs(L)}}
  catch(e){}finally{CHT.hl=0}}
/* آیفون: صفحه کلید روی صفحه می‌آید و صفحه کوچک نمی‌شود → قاب برنامه هم‌اندازه بخش دیدنی می‌شود تا جای نوشتن بالای صفحه کلید بماند */
function chtVV(){const ap=$('app'),vv=window.visualViewport;if(!ap)return;const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const on=cur==='chat'&&vv&&ios&&innerHeight-vv.height>120;if(on){const V=$('view'),nb=V&&chtNearB(V);ap.style.top=vv.offsetTop+'px';ap.style.height=vv.height+'px';ap.style.bottom='auto';if(nb&&V)V.scrollTop=V.scrollHeight}
  else if(ap.style.height){ap.style.top='';ap.style.height='';ap.style.bottom=''}}
if(window.visualViewport){visualViewport.addEventListener('resize',chtVV);visualViewport.addEventListener('scroll',chtVV)}
/* ---------- فرستادن ---------- */
const chtCid=()=>'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
ACT.chtSend=async()=>{const T=$('mgxT'),c=CHT.C.get(CHT.open);if(!T||!c)return;const tx=T.value.trim();if(!tx){T.focus();return}
  if(CHT.ed){const n=CHT.ed,m=(CHT.M.get(c.id)||[]).find(x=>x.n===n);CHT.ed=null;T.value=CHT.dr[c.id]||'';chtGrow(T);chtCtxPaint();chtSdBtn();if(!m||m.text===tx)return;
    const old=m.text;m.text=tx;m.edited=new Date().toISOString();chtPaint();try{const j=await api('/api/chat/edit',{n,text:tx});chtPut(j.msg);chtSave();chtPaint()}catch(e){m.text=old;chtPaint();toast(e.message,true)}return}
  T.value='';CHT.dr[c.id]='';chtGrow(T);chtSdBtn();const rp=CHT.rp;CHT.rp=null;chtCtxPaint();chtQueue({chat:c.id,text:tx,img:'',reply:rp||null});
  if(matchMedia('(pointer:coarse)').matches)T.focus({preventScroll:true})};
function chtQueue(o){const p={...o,cid:chtCid(),uid:CHT.me,at:new Date(chtSrv()).toISOString(),st:'s'};CHT.P.set(p.cid,p);CHT.ud=0;chtSave();const V=$('view');chtPaint();if(V)V.scrollTop=V.scrollHeight;chtFlush();return p}
async function chtFlush(){if(CHT.fl)return;CHT.fl=1;try{for(const p of [...CHT.P.values()]){if(p.bad||(p.st==='f'&&!p.re&&!navigator.onLine))continue;p.st='s';p.re=0;
    try{if(p.img&&!p.up){const v=CHT.ic.get(p.img)||await imgGet(p.img);if(!v){p.bad=1;p.st='f';toast('عکس این پیام روی گوشی پیدا نشد',true);continue}await api('/api/img/'+encodeURIComponent(p.img),{data:v},'PUT');p.up=1}
      const j=await api('/api/chat/send',{chat:p.chat,text:p.text,img:p.img||'',reply:p.reply,cid:p.cid});CHT.P.delete(p.cid);chtPut(j.msg);chtRd(p.chat,CHT.me,j.msg.n)}
    catch(e){p.st='f';if(e&&e.status>=400&&e.status<500&&e.status!==423){p.bad=1;toast(e.message,true)}}
    chtPaint();if(cur==='chats')chtsPaint()}}finally{CHT.fl=0;chtSave()}}
window.addEventListener('online',()=>setTimeout(()=>{if(ME&&CHT.P.size)chtFlush();chtPull()},800));
/* عکس: کوچک می‌شود، اندازه‌اش در کلید می‌ماند (حباب پیش از رسیدن عکس جای درست را دارد)، اول روی سرور می‌رود و بعد پیام فرستاده می‌شود */
document.addEventListener('change',async e=>{const t=e.target;if(!t||!t.matches)return;
  if(t.matches('input[data-chtf]')){const F=[...(t.files||[])].slice(0,10);t.value='';if(!F.length)return;const L=[];for(const f of F){try{L.push(await chtShrink(f))}catch(er){}}if(!L.length){toast('عکس خوانده نشد',true);return}CHT.pk={L,cap:($('mgxT')||{}).value||''};sheet(chtPicHTML());chtPicBind();return}
  if(t.matches('input[data-chtav]')){const f=(t.files||[])[0];t.value='';if(!f)return;try{const o=await chtShrink(f,640);const k='ca:'+CHT.me+':'+chtCid();CHT.ic.set(k,o.d);await chtLocPut(k,o.d);try{await api('/api/img/'+encodeURIComponent(k),{data:o.d},'PUT')}catch(er){toast(er.message||'عکس فرستاده نشد',true);return}if(CHT.g){CHT.g.av=k;chtGrpRe()}}catch(er){toast('عکس خوانده نشد',true)}}});
function chtShrink(f,mx){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{const m=mx||1600,sc=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(im.width*sc));c.height=Math.max(1,Math.round(im.height*sc));c.getContext('2d').drawImage(im,0,0,c.width,c.height);res({d:c.toDataURL('image/jpeg',.82),w:c.width,h:c.height})};im.src=fr.result};fr.readAsDataURL(f)})}
function chtPicHTML(){const P=CHT.pk;return `<div class="sh-h"><div><b>فرستادن ${P.L.length>1?toFa(String(P.L.length))+' عکس':'عکس'}</b><small class="shsub">${esc(chtTitle(CHT.C.get(CHT.open)))}</small></div></div>
  <div class="mgx-pk"><div class="mgx-pkg n${Math.min(P.L.length,4)}">${P.L.map((o,i)=>`<div class="mgx-pki"><img src="${o.d}" alt=""><button type="button" data-act="chtPkX" data-i="${i}" aria-label="برداشتن">${ic('x')}</button></div>`).join('')}</div>
  <label class="mgx-pkc"><span>توضیح زیر عکس (اختیاری)</span><textarea id="mgxPc" rows="2" dir="auto" maxlength="4000">${esc(P.cap)}</textarea></label>
  <button type="button" class="xgo" data-act="chtPkGo">${ic('send')}<span>فرستادن</span></button></div>`}
function chtPicBind(){}
ACT.chtPkX=d=>{const P=CHT.pk;if(!P)return;P.L.splice(+d.i,1);if(!P.L.length){closeSheet();return}P.cap=($('mgxPc')||{}).value||P.cap;sheet(chtPicHTML())};
ACT.chtPkGo=async()=>{const P=CHT.pk,c=CHT.C.get(CHT.open);if(!P||!c)return;const cap=(($('mgxPc')||{}).value||'').trim();CHT.pk=null;closeSheet();
  const T=$('mgxT');if(T&&cap&&T.value.trim()===cap){T.value='';CHT.dr[c.id]='';chtGrow(T);chtSdBtn()}
  const rp=CHT.rp;CHT.rp=null;chtCtxPaint();
  for(let i=0;i<P.L.length;i++){const o=P.L[i],k='cm:'+CHT.me+':'+chtCid()+':'+o.w+'x'+o.h;CHT.ic.set(k,o.d);await chtLocPut(k,o.d);
    chtQueue({chat:c.id,text:i===P.L.length-1?cap:'',img:k,reply:i?null:rp})}};
/* فقط روی همین گوشی (همان کار imgPut بی‌فرستادن): فرستادن به سرور یک بار در chtFlush پیش از خود پیام */
async function chtLocPut(k,v){if(PVW){IMEM.set(k,v);return}try{const db=await idb();await new Promise((res,rej)=>{const t=db.transaction('img','readwrite');t.objectStore('img').put(v,k);t.oncomplete=res;t.onerror=()=>rej(t.error)})}catch(e){IMEM.set(k,v)}}
/* ---------- منوی پیام (زدن روی حباب) ---------- */
ACT.chtMsg=(d,e)=>{const c=CHT.C.get(CHT.open);if(!c)return;const el=e&&e.target&&e.target.closest('.mgx-b');if(d.cid){const p=CHT.P.get(d.cid);if(!p)return;
    chtMenu(el,[['chtRe','refresh','دوباره بفرست',{cid:d.cid}],['chtPDel','trash','حذف',{cid:d.cid},1]]);return}
  const n=+d.n,m=(CHT.M.get(c.id)||[]).find(x=>x.n===n);if(!m||m.del)return;const I=[];
  if(chtCanPost(c))I.push(['chtRp','reply','پاسخ',{n}]);if(m.text)I.push(['chtCp','copy','کپی متن',{n}]);if(m.img)I.push(['chtImg','gal','دیدن عکس',{k:m.img}]);
  if(m.uid===CHT.me&&(m.text||m.img))I.push(['chtEd','edit',m.text?'ویرایش':'افزودن توضیح',{n}]);if(m.uid===CHT.me||chtAdm(c))I.push(['chtDel','trash','حذف برای همه',{n},1]);
  if(m.uid!==CHT.me&&c.kind!=='dm')I.push(['chtUser','user','پروفایل '+chtNm(m.uid),{u:m.uid}]);chtMenu(el,I,m)};
function chtMenu(el,I,m){chtMenuX();if(!el||!I.length)return;const o=document.createElement('div');o.className='mgx-mo';o.id='mgxMo';
  o.innerHTML=`<div class="mgx-mn" role="menu">${m?`<div class="mgx-mh">${esc(chtNm(m.uid))} · ${chtHm(m.at)}${m.edited?' · ویرایش‌شده':''}</div>`:''}${I.map(([a,icn,l,dd,red])=>`<button type="button" role="menuitem" class="mgx-mi${red?' red':''}" data-act="${a}"${Object.entries(dd||{}).map(([k,v])=>` data-${k}="${esc(String(v))}"`).join('')}>${ic(icn)}<span>${esc(l)}</span></button>`).join('')}</div>`;
  document.body.appendChild(o);el.classList.add('sel');const r=el.getBoundingClientRect(),mn=o.firstChild,mh=mn.offsetHeight,mw=mn.offsetWidth,vh=window.visualViewport?visualViewport.height:innerHeight;
  let top=r.bottom+8;if(top+mh>vh-12)top=Math.max(12,r.top-mh-8);mn.style.top=top+'px';const me=el.closest('.mgx-m.me');let left=me?r.left:r.right-mw;left=Math.max(10,Math.min(innerWidth-mw-10,left));mn.style.left=left+'px';
  mn.style.transformOrigin=(top<r.top?'50% 100%':'50% 0');o.addEventListener('click',ev=>{if(!ev.target.closest('.mgx-mi'))chtMenuX();else setTimeout(chtMenuX,0)});
  try{if(navigator.vibrate)navigator.vibrate(8)}catch(e){}}
function chtMenuX(){const o=$('mgxMo');if(o)o.remove();document.querySelectorAll('.mgx-b.sel').forEach(x=>x.classList.remove('sel'))}
document.addEventListener('keydown',e=>{if(e.key==='Escape')chtMenuX()});
ACT.chtRp=d=>{CHT.rp=+d.n;CHT.ed=null;chtCtxPaint();const T=$('mgxT');if(T)T.focus()};
ACT.chtCp=d=>{const m=(CHT.M.get(CHT.open)||[]).find(x=>x.n===+d.n);if(!m)return;const t=m.text||'';const ok=()=>toast('متن کپی شد ✓');
  try{navigator.clipboard.writeText(t).then(ok,()=>{chtCpOld(t);ok()})}catch(e){chtCpOld(t);ok()}};
function chtCpOld(t){const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(e){}a.remove()}
ACT.chtEd=d=>{const m=(CHT.M.get(CHT.open)||[]).find(x=>x.n===+d.n);if(!m)return;CHT.ed=m.n;CHT.rp=null;chtCtxPaint();const T=$('mgxT');if(T){T.value=m.text||'';chtGrow(T);chtSdBtn();T.focus();try{T.setSelectionRange(T.value.length,T.value.length)}catch(e){}}};
ACT.chtDel=d=>askConfirm('این پیام برای همه حذف شود؟','حذف',async()=>{const m=(CHT.M.get(CHT.open)||[]).find(x=>x.n===+d.n);if(!m)return;try{await api('/api/chat/del',{n:m.n});m.del=true;chtSave();chtPaint();chtPull()}catch(e){toast(e.message,true)}});
ACT.chtRe=d=>{const p=CHT.P.get(d.cid);if(!p)return;p.bad=0;p.re=1;p.st='s';chtPaint();chtFlush()};
ACT.chtPDel=d=>{CHT.P.delete(d.cid);chtSave();chtPaint()};
ACT.chtJump=d=>{const n=+d.n,e=$('mgxm'+n);if(!e){toast('این پیام قدیمی‌تر است و این‌جا نیست');return}e.scrollIntoView({block:'center',behavior:RM()?'auto':'smooth'});e.classList.remove('fl');void e.offsetWidth;e.classList.add('fl')};
ACT.chtImg=async d=>{chtMenuX();const k=d.k;if(!k)return;const o=document.createElement('div');o.className='gimv mgx-iv';o.setAttribute('role','dialog');o.innerHTML=`<img alt=""><button type="button" class="gimvx" aria-label="بستن">${ic('x')}</button>`;
  o.addEventListener('click',e=>{e.stopPropagation();o.remove()});document.body.appendChild(o);const v=CHT.ic.get(k)||await imgGet(k);const im=o.querySelector('img');if(v&&im)im.src=v;else{o.remove();toast('عکس هنوز نرسیده؛ کمی بعد دوباره بزنید',true)}};
/* ---------- گفتگو یا گروه تازه ---------- */
function chtUserRow(u,act,extra){return `<button type="button" class="mgx-ur" data-act="${act}" data-u="${u.id}">${chtAvUH(u.id,44)}<span class="tx"><b>${esc(u.name)}</b><small class="${chtOn(u)?'on':''}">${esc(chtSeen(u))}</small></span>${extra||''}</button>`}
ACT.chtNew=()=>{const U=chtUsers();sheet(`<div class="sh-h"><div><b>پیام تازه</b><small class="shsub">گفتگو با یک همکار، یا گروه بسازید</small></div></div><div class="mgx-nw">
  <button type="button" class="mgx-nwb" data-act="chtGrp" data-k="group"><span class="mgx-ni g">${ic('users')}</span><span class="tx"><b>گروه تازه</b><small>چند همکار با هم گفتگو کنند</small></span></button>
  ${isAdmin()?`<button type="button" class="mgx-nwb" data-act="chtGrp" data-k="channel"><span class="mgx-ni c">${ic('mega')}</span><span class="tx"><b>کانال تازه</b><small>اطلاعیه برای همه؛ فقط مدیران کانال می‌نویسند</small></span></button>`:''}
  <div class="mgx-sh2">همکاران</div>${U.length?U.map(u=>chtUserRow(u,'chtDm')).join(''):'<div class="mgx-e"><b>همکار دیگری نیست</b><small>کاربر تازه را مدیر از «کاربران» می‌سازد</small></div>'}</div>`);chtImgs($('sheet'))};
ACT.chtGrp=d=>{CHT.g={k:d.k==='channel'?'channel':'group',title:'',about:'',av:'',mem:new Set(d.k==='channel'?chtUsers().map(u=>u.id):[]),q:''};chtGrpRe()};
function chtGrpHTML(){const G=CHT.g,ch=G.k==='channel',U=chtUsers(),q=G.q.trim(),Q=q?srQ(q):null,L=Q?U.filter(u=>srHit(u.name+' '+u.username,Q)):U;
  return `<div class="sh-h"><div><b>${ch?'کانال تازه':'گروه تازه'}</b><small class="shsub">${toFa(String(G.mem.size))} ${ch?'دنبال‌کننده':'عضو'} + شما</small></div></div><div class="mgx-gf">
  <div class="mgx-gh"><label class="mgx-gav" aria-label="عکس">${G.av?chtImgTag(G.av):`<span>${ic('cam')}</span>`}<input type="file" accept="image/*" data-chtav hidden></label>
   <div class="mgx-gi"><input id="mgxGn" maxlength="60" placeholder="${ch?'نام کانال':'نام گروه'}" value="${esc(G.title)}" autocomplete="off"><input id="mgxGa" maxlength="300" placeholder="توضیح (اختیاری)" value="${esc(G.about)}" autocomplete="off"></div></div>
  ${G.mem.size?`<div class="mgx-gc">${[...G.mem].map(id=>`<button type="button" data-act="chtGm" data-u="${id}">${chtAvUH(id,26)}<span>${esc(chtNm(id))}</span>${ic('x')}</button>`).join('')}</div>`:''}
  <div class="mgx-sh2">${ch?'چه کسانی کانال را ببینند':'اعضای گروه'}<button type="button" class="mgx-all" data-act="chtGall">${G.mem.size===U.length?'برداشتن همه':'همه همکاران'}</button></div>
  <div class="fsearch mgx-q sm">${ic('search')}<input id="mgxGq" type="search" placeholder="جستجوی همکار" value="${esc(G.q)}" autocomplete="off"></div>
  <div class="mgx-gl">${L.map(u=>chtUserRow(u,'chtGm',`<i class="mgx-ck${G.mem.has(u.id)?' on':''}">${ic('check')}</i>`)).join('')||'<div class="mgx-e"><b>پیدا نشد</b></div>'}</div>
  <button type="button" class="xgo" data-act="chtGrpGo">${ic('check')}<span>ساختن</span></button></div>`}
function chtGrpRe(){const G=CHT.g;if(!G)return;const n=$('mgxGn'),a=$('mgxGa');if(n)G.title=n.value;if(a)G.about=a.value;const S=$('sheet'),y=S?S.scrollTop:0,qf=document.activeElement&&document.activeElement.id==='mgxGq';
  sheet(chtGrpHTML());const S2=$('sheet');if(S2)S2.scrollTop=y;chtImgs(S2);const Q=$('mgxGq');if(Q){/* v125.3: فقط فهرست عوض می‌شود؛ ساختن دوباره کادر جستجو وسط تایپ، حرف‌ها را در کیبورد اندروید جابه‌جا می‌کرد */Q.oninput=()=>{G.q=Q.value;const S3=$('sheet'),gl=S3&&S3.querySelector('.mgx-gl');if(!gl){chtGrpRe();return}const T=document.createElement('div');T.innerHTML=chtGrpHTML();const n=T.querySelector('.mgx-gl');if(n){gl.innerHTML=n.innerHTML;chtImgs(gl)}};if(qf){Q.focus();try{Q.setSelectionRange(Q.value.length,Q.value.length)}catch(e){}}}}
ACT.chtGm=d=>{const G=CHT.g;if(!G)return;const id=+d.u;G.mem.has(id)?G.mem.delete(id):G.mem.add(id);chtGrpRe()};
ACT.chtGall=()=>{const G=CHT.g,U=chtUsers();G.mem=G.mem.size===U.length?new Set():new Set(U.map(u=>u.id));chtGrpRe()};
ACT.chtGrpGo=async()=>{const G=CHT.g;if(!G)return;G.title=(($('mgxGn')||{}).value||'').trim();G.about=(($('mgxGa')||{}).value||'').trim();if(!G.title){toast('نام '+(G.k==='channel'?'کانال':'گروه')+' را بنویسید',true);const n=$('mgxGn');if(n)n.focus();return}
  try{const j=await api('/api/chat/new',{kind:G.k,title:G.title,about:G.about,members:[...G.mem],av:G.av||''});CHT.C.set(j.chat.id,j.chat);CHT.g=null;logA('add',(G.k==='channel'?'کانال':'گروه')+' پیام‌رسان: '+G.title,toFa(String(G.mem.size+1))+' عضو');chtGo(j.chat.id);chtPull()}catch(e){toast(e.message,true)}};
/* ---------- پروفایل همکار و اطلاعات گروه/کانال ---------- */
ACT.chtUser=d=>{chtMenuX();const u=CHT.U.get(+d.u);if(!u){toast('این همکار دیگر کاربر برنامه نیست',true);return}const me=u.id===CHT.me,dm=[...CHT.C.values()].find(c=>c.kind==='dm'&&(c.members||[]).includes(u.id)),here=cur==='chat'&&dm&&CHT.open===dm.id;
  sheet(`<div class="sh-h"><div><b>${me?'پروفایل من':'پروفایل همکار'}</b></div></div><div class="mgx-pf"><div class="mgx-pfh" style="--h:${chtHue(u.id)}">${chtAvUH(u.id,104)}<b>${esc(u.name)}</b><small class="${chtOn(u)&&!me?'on':''}">${me?'شما':esc(chtSeen(u))}</small></div>
   <div class="mgx-pfl"><div><small>نام کاربری</small><b class="ltr">@${esc(u.username||'')}</b></div><div><small>نقش</small><b>${u.role==='admin'?'مدیر برنامه':'کاربر'}</b></div>${chtCommon(u.id)}</div>
   ${me?`<button type="button" class="xgo" data-act="meEdit">${ic('edit')}<span>ویرایش من</span></button>`:here?'':`<button type="button" class="xgo" data-act="chtDm" data-u="${u.id}">${ic('chat')}<span>پیام</span></button>`}</div>`);chtImgs($('sheet'))};
function chtCommon(uid){const G=[...CHT.C.values()].filter(c=>c.kind!=='dm'&&(c.members||[]).includes(uid));return G.length?`<div><small>گروه‌های مشترک</small><b>${G.map(c=>esc(chtTitle(c))).join('، ')}</b></div>`:''}
ACT.chtInfo=()=>{const c=CHT.C.get(CHT.open);if(!c)return;if(c.kind==='dm'){const u=chtOther(c);if(u)ACT.chtUser({u:u.id});return}sheet(chtInfoHTML(c));chtImgs($('sheet'))};
function chtInfoHTML(c){const ad=chtAdm(c),ch=c.kind==='channel',M=(c.members||[]).map(id=>({id,u:CHT.U.get(id)})).sort((a,b)=>(b.id===c.owner)-(a.id===c.owner)||((c.admins||[]).includes(b.id)-(c.admins||[]).includes(a.id))||(chtOn(b.u)-chtOn(a.u)));
  const role=id=>id===c.owner?'سازنده':(c.admins||[]).includes(id)?'مدیر':'';
  return `<div class="sh-h"><div><b>${ch?'اطلاعات کانال':'اطلاعات گروه'}</b></div></div><div class="mgx-pf"><div class="mgx-pfh" style="--h:${chtHue(c.id+3)}">${chtAvH(c,104)}<b>${esc(chtTitle(c))}</b><small>${esc(chtSub(c))}</small></div>
   ${c.about?`<div class="mgx-pfa">${esc(c.about)}</div>`:''}
   ${ad?`<div class="mgx-pfr"><button type="button" class="mgx-pfb s" data-act="chtEdG">${ic('edit')}<span>ویرایش</span></button><button type="button" class="mgx-pfb s" data-act="chtAdd">${ic('plus')}<span>${ch?'افزودن دنبال‌کننده':'افزودن عضو'}</span></button></div>`:''}
   <div class="mgx-sh2">${toFa(String(M.length))} ${ch?'دنبال‌کننده':'عضو'}</div><div class="mgx-gl">${M.map(o=>o.u?`<button type="button" class="mgx-ur" data-act="chtMem" data-u="${o.id}">${chtAvUH(o.id,44)}<span class="tx"><b>${esc(o.id===CHT.me?o.u.name+' (شما)':o.u.name)}</b><small class="${chtOn(o.u)&&o.id!==CHT.me?'on':''}">${esc(o.id===CHT.me?'':chtSeen(o.u))}</small></span>${role(o.id)?`<em class="mgx-rl">${role(o.id)}</em>`:''}</button>`:'').join('')}</div>
   <div class="mgx-pfr d"><button type="button" class="mgx-pfb r" data-act="chtLeave">${ic('door')}<span>${ch?'بیرون رفتن از کانال':'بیرون رفتن از گروه'}</span></button>${isAdmin()||c.owner===CHT.me?`<button type="button" class="mgx-pfb r" data-act="chtRm">${ic('trash')}<span>${ch?'پاک کردن کانال':'پاک کردن گروه'}</span></button>`:''}</div></div>`}
ACT.chtMem=(d,e)=>{const c=CHT.C.get(CHT.open),id=+d.u;if(!c)return;if(id===CHT.me||!chtAdm(c)){ACT.chtUser({u:id});return}const isA=(c.admins||[]).includes(id),own=id===c.owner,el=e&&e.target&&e.target.closest('.mgx-ur');
  const I=[['chtUser','user','پروفایل',{u:id}],['chtDm','chat','پیام خصوصی',{u:id}]];if(!own){I.push(['chtAdmT','gear',isA?'برداشتن از مدیران':'مدیر '+(c.kind==='channel'?'کانال':'گروه'),{u:id}]);I.push(['chtKick','door','بیرون کردن',{u:id},1])}chtMenu(el,I)};
async function chtUpd(b,msg){const c=CHT.C.get(CHT.open);if(!c)return null;try{const j=await api('/api/chat/upd',{chat:c.id,...b});CHT.C.set(j.chat.id,j.chat);chtPull();if(msg)toast(msg);return j.chat}catch(e){toast(e.message,true);return null}}
ACT.chtAdmT=async d=>{const c=CHT.C.get(CHT.open);if(!c)return;const id=+d.u,A=new Set(c.admins||[]);A.has(id)?A.delete(id):A.add(id);const n=await chtUpd({adm:[...A]},A.has(id)?'مدیر شد ✓':'از مدیران برداشته شد');if(n&&$('sheet')){sheet(chtInfoHTML(n));chtImgs($('sheet'))}};
ACT.chtKick=d=>askConfirm(chtNm(+d.u)+' از '+(CHT.C.get(CHT.open)||{}).title+' بیرون شود؟','بیرون کردن',async()=>{const n=await chtUpd({rm:[+d.u]},'بیرون شد');if(n){sheet(chtInfoHTML(n));chtImgs($('sheet'))}});
ACT.chtAdd=()=>{const c=CHT.C.get(CHT.open);if(!c)return;const U=chtUsers().filter(u=>!(c.members||[]).includes(u.id));CHT.pc=new Set();
  sheet(`<div class="sh-h"><div><b>${c.kind==='channel'?'افزودن دنبال‌کننده':'افزودن عضو'}</b></div></div><div class="mgx-gf"><div class="mgx-gl">${U.length?U.map(u=>chtUserRow(u,'chtAddT',`<i class="mgx-ck" id="mgxCk${u.id}">${ic('check')}</i>`)).join(''):'<div class="mgx-e"><b>همه همکاران عضو هستند</b></div>'}</div>${U.length?`<button type="button" class="xgo" data-act="chtAddGo">${ic('check')}<span>افزودن</span></button>`:''}</div>`);chtImgs($('sheet'))};
ACT.chtAddT=d=>{const id=+d.u,S=CHT.pc;S.has(id)?S.delete(id):S.add(id);const k=$('mgxCk'+id);if(k)k.classList.toggle('on',S.has(id))};
ACT.chtAddGo=async()=>{if(!CHT.pc||!CHT.pc.size){toast('همکاری انتخاب نشده',true);return}const n=await chtUpd({add:[...CHT.pc]},'اضافه شد ✓');if(n){sheet(chtInfoHTML(n));chtImgs($('sheet'))}};
ACT.chtEdG=()=>{const c=CHT.C.get(CHT.open);if(!c)return;CHT.g={k:c.kind,title:c.title,about:c.about||'',av:c.av||'',ed:1,mem:new Set(),q:''};chtEdRe()};
function chtEdRe(){const G=CHT.g;sheet(`<div class="sh-h"><div><b>ویرایش ${G.k==='channel'?'کانال':'گروه'}</b></div></div><div class="mgx-gf"><div class="mgx-gh"><label class="mgx-gav" aria-label="عکس">${G.av?chtImgTag(G.av):`<span>${ic('cam')}</span>`}<input type="file" accept="image/*" data-chtav hidden></label>
  <div class="mgx-gi"><input id="mgxGn" maxlength="60" placeholder="نام" value="${esc(G.title)}"><input id="mgxGa" maxlength="300" placeholder="توضیح (اختیاری)" value="${esc(G.about)}"></div></div>${G.av?`<button type="button" class="mgx-pfb r s" data-act="chtAvX">${ic('trash')}<span>برداشتن عکس</span></button>`:''}
  <button type="button" class="xgo" data-act="chtEdGo">${ic('check')}<span>ذخیره</span></button></div>`);chtImgs($('sheet'))}
ACT.chtAvX=()=>{if(CHT.g){CHT.g.av='';chtEdRe()}};
ACT.chtEdGo=async()=>{const G=CHT.g;if(!G)return;const t=(($('mgxGn')||{}).value||'').trim(),a=(($('mgxGa')||{}).value||'').trim();if(!t){toast('نام را بنویسید',true);return}const n=await chtUpd({title:t,about:a,av:G.av||''},'ذخیره شد ✓');if(n){CHT.g=null;chtHd();sheet(chtInfoHTML(n));chtImgs($('sheet'))}};
ACT.chtLeave=()=>{const c=CHT.C.get(CHT.open);if(!c)return;askConfirm('از «'+chtTitle(c)+'» بیرون می‌روید؟','بیرون رفتن',async()=>{try{await api('/api/chat/leave',{chat:c.id});CHT.C.delete(c.id);CHT.M.delete(c.id);chtSave();closeSheet();go('chats');chtPull()}catch(e){toast(e.message,true)}})};
ACT.chtRm=()=>{const c=CHT.C.get(CHT.open);if(!c)return;askConfirm('«'+chtTitle(c)+'» و همه پیام‌هایش برای همه پاک شود؟','پاک کردن',async()=>{try{await api('/api/chat/rm',{chat:c.id});CHT.C.delete(c.id);CHT.M.delete(c.id);chtSave();logA('del',(c.kind==='channel'?'کانال':'گروه')+' پیام‌رسان: '+chtTitle(c),'');closeSheet();go('chats');chtPull()}catch(e){toast(e.message,true)}})};
/* ---------- نشانه‌ها و اعلان ---------- */
function chtHomeBtn(){if(!ME||!can('chat'))return '';const n=chtUnread();return `<button class="ib0 hsr0 hcht" data-act="chtGo0" aria-label="پیام‌رسان${n?'، '+toFa(String(n))+' پیام تازه':''}">${ic('chat')}<em class="hchb"${n?'':' hidden'}>${n?toFa(n>99?'99+':String(n)):''}</em></button>`}
function chtBadge(){const n=chtUnread();for(const b of document.querySelectorAll('#bar .hcht .hchb')){b.hidden=!n;b.textContent=n?toFa(n>99?'99+':String(n)):''}}
function chtUi(nw,chg){if(chg){chtBadge();if(cur==='chats')chtsPaint();else if(cur==='chat')chtPaint()}else if(cur==='chat')chtHdSt();else if(cur==='chats'&&!CHT.q){const sg=chtUsers().filter(chtOn).map(u=>u.id).join(),P=$('mgxPP');if(P&&sg!==CHT.osg){CHT.osg=sg;P.innerHTML=chtPplH();chtImgs(P)}}
  const L=(nw||[]).filter(m=>!(cur==='chat'&&CHT.open===m.chat));if(!L.length||document.hidden||!$('auth').classList.contains('hide'))return;
  const m=L[L.length-1],c=CHT.C.get(m.chat);if(!c)return;const many=new Set(L.map(x=>x.chat)).size>1;
  ntPill({ico:'chat',cls:'mgxn',t:many?toFa(String(L.length))+' پیام تازه':(chtNm(m.uid)+(c.kind!=='dm'?' در '+chtTitle(c):'')+': '+(chtPvT(c,m)||'عکس')).slice(0,90),tap:()=>many?(CHT.q='',go('chats')):chtGo(m.chat)})}
/* هر ۲٫۵ ثانیه در صفحه‌های پیام‌رسان؛ بقیه جاها با همگام‌سازی برنامه (cv) */
setInterval(()=>{if(ME&&TOKEN&&!document.hidden&&(cur==='chat'||cur==='chats'))chtPull()},2500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ME&&TOKEN){chtPull();if(cur==='chat')chtMarkRead(CHT.C.get(CHT.open))}});
chtLoad();setTimeout(()=>{if(ME&&TOKEN)chtPull()},1800);

/* زدن «فرستادن» صفحه‌کلید را نمی‌بندد */
document.addEventListener('pointerdown',e=>{const t=e.target;if(t&&t.closest&&t.closest('.mgxc-b.sd')&&document.activeElement&&document.activeElement.id==='mgxT')e.preventDefault()},true);
