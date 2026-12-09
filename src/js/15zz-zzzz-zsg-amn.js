/* v126.7 «امانت نزد مغازه» — صاحب اپ (عکس فاکتور فروش ۳۶۹۳ با زنجیر و پلاک روی آن): «طلایی که می‌بینی امانت گذاشته مغازه؛ بخشی برای مانده‌هایی که مشتری به ما بدهکار است
   و طلاهایی که هست — مثلاً این زنجیر و پلاک را امانت گرفتم تا تسویه شود؛ هر کدام که مانده و امانت مانده با تیک امانت بخورد و طلبکار امانی باشد از ما؛ و قید شود که طلا امانت مانده».
   هر ردیف فروش (کالا، یا فروش طلا/سکه/ارز که پولی نیست) یک تیک دارد: o.amn = {s:1 امانت نزد مغازه | s:2 تحویل مشتری شد, at, by, d, db}.
   اثر حسابداری ندارد: فروش سر جایش است و مشتری مبلغش را بدهکار است؛ کالا مال مشتری است و تا تسویه نزد مغازه می‌ماند (مشتری «طلبکار امانی» است).
   جاها: ردیف سند باز و سند ثبت‌شده (نوار تیک در جزئیات ردیف)، نمای کلی تسویه (چیپ هر ردیف فروش)، کارت «امانت نزد مغازه» در حساب مشتری با «تحویل شد»،
   برچسب در فهرست مشتریان، گزارش «امانت مشتریان»، و در فاکتور: «امانت» کنار ردیف + یک خط زیر حساب مشتری (15zx) */
IC.amn='<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M12 9.6v.8M14.4 12h-.8M7 19v2M17 19v2M7 8.5v7"/>';
const amnOk=(o,K)=>!!o&&(K==='it'||(K==='xr'&&o.t==='sell'&&!o.pul&&!o.pv));
const amnOn=o=>!!(o&&o.amn&&o.amn.s===1);
const amnDn=o=>!!(o&&o.amn&&o.amn.s===2);
const amnNm=(o,K)=>K==='it'?String(o.k||'')+dsP(o):String(xrLab(o)||'').replace(/^فروش\s+/,'')+dsP(o);
/* نام کوتاه چیپ: شرح کالا اگر هست (دو «متفرقه» از هم پیدا باشند)، وگرنه نام */
const amnSh=(o,K)=>dsOf(o)||amnNm(o,K);
const amnG=(o,K)=>K==='it'||o.a==='gold';
const amnQ=(o,K)=>amnG(o,K)?wFmt(+o.w||0)+' گرم':qFmt(+o.q||0)+' '+((XA[o.a]||{}).u||'عدد');
/* سندهای زنده حساب (نه آینه، نه سند روز کارتخوان/لیست بانک) */
const amnTx=c=>(c.txs||[]).filter(t=>t&&t.type==='inv'&&!t.del&&!t.lk&&!t.pd&&!t.bl&&!t.bd);
function amnL(c,s){const L=[],w=s||1;amnTx(c).forEach(t=>{(t.items||[]).forEach((o,i)=>{if(o&&o.amn&&o.amn.s===w)L.push({c,t,K:'it',i,o})});(t.xr||[]).forEach((o,i)=>{if(amnOk(o,'xr')&&o.amn&&o.amn.s===w)L.push({c,t,K:'xr',i,o})})});
  return L.sort((a,b)=>String(a.t.date+(a.t.at0||a.t.at||'')).localeCompare(String(b.t.date+(b.t.at0||b.t.at||''))))}
/* جمع: گرم طلا و تعداد هر سکه/ارز */
function amnSum(L){let g=0;const X={};L.forEach(z=>{if(amnG(z.o,z.K))g+=+z.o.w||0;else X[z.o.a]=(X[z.o.a]||0)+(+z.o.q||0)});return {n:L.length,g:Math.round(g*1000)/1000,X}}
const amnSumTx=S=>[S.g?wFmt(S.g)+' گرم طلا':'',...Object.keys(S.X).map(k=>qFmt(S.X[k])+' '+((XA[k]||{}).t||k))].filter(Boolean).join('، ');
/* همه حساب‌ها: id → خلاصه امانت (برای فهرست مشتریان)؛ تا داده عوض نشده دوباره ساخته نمی‌شود */
let AMNM=null;
function amnMap(){const v=DVN.m_custs||0;if(AMNM&&AMNM.v===v&&AMNM.n===custs.length)return AMNM.m;const m=new Map();
  CU().forEach(c=>{const L=amnL(c);if(L.length)m.set(String(c.id),amnSum(L))});AMNM={v,n:custs.length,m};return m}
const amnCan=()=>isAdmin()||can('docEd')||can('doc');
const amnWhen=a=>{try{const D=dates(String(a.at||'').slice(0,10));return (D&&D.fa?D.fa.replace(/ [۰-۹]{4}$/,''):'')+(a.by?' · '+a.by:'')}catch(_){return ''}};
/* v126.9 (صاحب اپ: «طراحی این قسمت‌ها را این‌جوری درست نکن؛ مینیمال و شکیل، جایگذاری درست»): همه‌چیز با قطعه‌های خود برنامه —
   برچسب کوچک «امانت» کنار برچسب «فروش» ردیف (خط اضافه نمی‌سازد)، دو چیپ جمع‌وجور در جزئیات ردیف (مثل چیپ‌های ردیف حواله)،
   یک کاشی «امانت نزد مغازه» میان کاشی‌های تسویه که صفحه خودش را دارد، کارت ساده حساب مشتری، و عکس‌ها در همان پنجره عکس همیشگی برنامه */
const amnTg=o=>amnOn(o)?`<em class="d6k amtg" title="امانت نزد مغازه">${ic('amn')}<span>امانت</span></em>`:amnDn(o)?`<em class="d6k amtg dn" title="امانت تحویل شد">${ic('amn')}<span>تحویل شد</span></em>`:'';
const amnTagW=(tag,o)=>{const t=amnTg(o);return t?`<span class="amtgw">${tag||''}${t}</span>`:tag};
const amnRef=(w,cu,tx,ck)=>esc(JSON.stringify(w==='s'?{k:'amn',w:'s',...(ck?{ck:1}:{})}:{k:'amn',cu,tx}));
const amnPhC=(n,ref)=>`<span class="depbb" role="button" data-act="amnGal" data-ref="${ref}">${ic('cam')}<span>${n?toFa(n)+' عکس امانت':'عکس امانت'}</span></span>`;
/* چیپ‌های جزئیات ردیف: w = s (سند باز) | v (سند ثبت‌شده؛ src = همان سند برای شمار عکس‌ها) */
function amnBarH(o,K,i,w,cu,tx,src){if(!amnOk(o,K))return '';const on=amnOn(o),at=`data-act="amnT" data-w="${w}" data-k="${K}" data-i="${i}"${cu!=null?` data-cu="${esc(String(cu))}" data-tx="${esc(String(tx))}"`:''}`,n=amnPhK(w==='s'?sv:src).length,ref=amnRef(w,cu,tx);
  if(amnDn(o))return `<span class="depb amb"><span class="depbb amc dn">${ic('check')}<span>تحویل شد، ${esc(amnWhen({at:o.amn.d,by:o.amn.db}))}</span></span><span class="depbb amc" role="button" ${at}>${ic('undo')}<span>برگشت به امانت</span></span>${n?amnPhC(n,ref):''}</span>`;
  return `<span class="depb amb"><span class="depbb amc${on?' on':''}" role="button" ${at} aria-pressed="${on}">${ic(on?'check':'amn')}<span>امانت نزد مغازه</span></span>${on||n?amnPhC(n,ref):''}</span>`}
ACT.amnGal=d=>{let r=null;try{r=JSON.parse(d.ref)}catch(_){}if(!r)return;if(r.ck&&typeof ckRead==='function')ckRead();openGal(r)};
/* تسویه: کاشی «امانت نزد مغازه» (وقتی مشتری بدهکار می‌ماند یا ردیفی امانت است) و صفحه خودش */
CKIC.amn=['a',IC.amn];
const amnSvL=()=>{const L=[];if(!sv)return L;(sv.items||[]).forEach((o,i)=>L.push({o,K:'it',i}));(sv.xr||[]).forEach((o,i)=>{if(amnOk(o,'xr'))L.push({o,K:'xr',i})});return L};
function amnCkT(r){const L=amnSvL();if(!L.length)return [];const n=L.filter(z=>amnOn(z.o)).length;if(!(r>0||n))return [];return [['amn',n?'امانت نزد مغازه · '+toFa(n)+' قلم':'امانت نزد مغازه','amn']]}
const amnCkN=()=>{const n=amnSvL().filter(z=>amnOn(z.o)).length;return n?toFa(n)+' قلم امانت است':'هنوز چیزی امانت نیست'};
function amnCkPage(){const c=svCu(),L=amnSvL(),K=amnPhK(sv),ref=amnRef('s',null,null,1);
  return `<div class="ckw ckfo m-amn"><div class="sh-h"><button type="button" class="shbk" data-act="ckM" data-m="" aria-label="برگشت به تسویه">${ic('back')}</button><div><b>امانت نزد مغازه</b><small class="shsub" id="amnKn">${amnCkN()}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <p class="amni">کالایی که مشتری نبرد و تا تسویه حساب نزد مغازه می‌ماند را روشن کنید. مانده حساب عوض نمی‌شود.</p>
  <div class="aml">${L.map(z=>{const P=xrPh(z.o),on=amnOn(z.o);return `<button type="button" class="amr${on?' on':''}" data-act="amnT" data-w="s" data-k="${z.K}" data-i="${z.i}" data-c="1" aria-pressed="${on}">${P.length?`<span class="amri"><img data-ik="${esc(P[0])}" alt=""></span>`:`<span class="amri e">${ic('amn')}</span>`}<span class="tx"><b>${esc(amnNm(z.o,z.K))}</b><small>${amnQ(z.o,z.K)}</small></span><i class="amsw" aria-hidden="true"></i></button>`}).join('')}</div>
  <button type="button" class="amph" data-act="amnGal" data-ref="${ref}">${K.length?`<span class="amphs">${K.slice(0,3).map(k=>`<img data-ik="${esc(k)}" alt="">`).join('')}</span>`:`<span class="amri e">${ic('cam')}</span>`}<span class="tx"><b>عکس طلای امانتی</b><small>${K.length?toFa(K.length)+' عکس؛ دیدن و افزودن':'دوربین یا گالری؛ چند عکس هم می‌شود'}</small></span>${ic('back').replace('class="i"','class="i flip"')}</button>
  <button class="xgo" data-act="ckM" data-m="">${ic('check')} تأیید</button></div>`}
/* کارت حساب مشتری: ساده، هم‌شکل کارت‌های دیگر حساب */
function amnCuH(c){if(!c||c.grp==='بانک')return '';const L=amnL(c);if(!L.length)return '';const S=amnSum(L),R=Math.round(+cuBal(c).R||0),ok=amnCan(),T=[...new Set(L.map(z=>z.t))];
  const ph=T.map(t=>{const n=amnPhK(t).length;if(!n&&!ok)return '';return `<span class="depbb" role="button" data-act="amnGal" data-ref="${amnRef('v',c.id,t.id)}">${ic('cam')}<span>${T.length>1?'سند '+toFa(t.no||'')+'، ':''}${n?toFa(n)+' عکس':'عکس امانت'}</span></span>`}).join('');
  return `<div class="amz"><div class="amzh"><span class="amzi">${ic('amn')}</span><b>امانت نزد مغازه</b><small>${toFa(S.n)} قلم، ${esc(amnSumTx(S))}</small></div>
    ${L.map(z=>{const P=xrPh(z.o);return `<div class="amzr">${P.length?`<span class="amri txph" data-gks="${esc(P.join(','))}" data-gn="${esc(amnNm(z.o,z.K))}"><img data-ik="${esc(P[0])}" alt=""></span>`:`<span class="amri e">${ic('amn')}</span>`}<button type="button" class="amzb" data-act="invOpenA" data-cu="${c.id}" data-tx="${z.t.id}"><b>${esc(amnNm(z.o,z.K))}</b><small>${amnQ(z.o,z.K)}، سند ${toFa(z.t.no||'')}، ${rpDaysTx(z.t.date)}</small></button>${ok?`<button type="button" class="amzg" data-act="amnGive" data-cu="${c.id}" data-tx="${z.t.id}" data-k="${z.K}" data-i="${z.i}">تحویل</button>`:''}</div>`}).join('')}
    <div class="amzf"><small class="${R<0?'r':'z'}">${R<0?'مشتری '+fmt(-R)+' تومان بدهکار است':'حساب تومانی تسویه است؛ امانت را تحویل دهید'}</small><span class="depb">${ph}${ok&&L.length>1?`<span class="depbb amc" role="button" data-act="amnGive" data-cu="${c.id}" data-all="1">${ic('check')}<span>تحویل همه</span></span>`:''}</span></div></div>`}
ACT.amnT=(d,e)=>{const K=d.k==='xr'?'xr':'it',i=+d.i;let o=null,c=null,t=null;
  if(d.w==='s'){o=sv&&(K==='it'?sv.items:sv.xr||[])[i]}
  else{if(!(isAdmin()||can('docEd'))){toast('اجازه ویرایش سند برای حساب شما فعال نیست',true);return}c=custs.find(z=>String(z.id)===String(d.cu));t=c&&(c.txs||[]).find(z=>String(z.id)===String(d.tx)&&!z.del);o=t&&(K==='it'?t.items:t.xr||[])[i]}
  if(!amnOk(o,K)){toast('این ردیف پیدا نشد',true);return}
  const now=new Date().toISOString(),was=o.amn?{...o.amn}:null;if(amnDn(o))o.amn={s:1,at:o.amn.at||now,by:o.amn.by||who()};else if(amnOn(o))delete o.amn;else o.amn={s:1,at:now,by:who()};
  try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}
  if(d.w==='s'){svKeep();if(d.c){const b=e&&e.target&&e.target.closest('.amr');if(b){b.classList.toggle('on',amnOn(o));b.setAttribute('aria-pressed',String(amnOn(o)))}const N=$('amnKn');if(N)N.textContent=amnCkN();return}svRe();return}
  saveCu();memoClear();logA('edit',amnOn(o)?'امانت نزد مغازه':was&&was.s===2?'برگشت به امانت':'برداشتن امانت',cuName(c)+' | '+invTitle(t)+' | '+amnNm(o,K)+' '+amnQ(o,K),{cu:c.id,tx:t.id});render();
  toast(amnOn(o)?'امانت شد · «'+amnNm(o,K)+'» تا تسویه نزد مغازه می‌ماند':'از امانت برداشته شد')};
/* تحویل امانت به مشتری (یک ردیف یا همه) */
ACT.amnGive=d=>{if(!amnCan()){toast('اجازه ویرایش سند برای حساب شما فعال نیست',true);return}const c=custs.find(z=>String(z.id)===String(d.cu));if(!c)return;
  const L=amnL(c).filter(z=>d.all||String(z.t.id)===String(d.tx)&&z.K===d.k&&z.i===+d.i);if(!L.length)return;const S=amnSum(L),b=cuBal(c),R=Math.round(+b.R||0);
  const msg=(L.length===1?'«'+amnNm(L[0].o,L[0].K)+'» '+amnQ(L[0].o,L[0].K):toFa(L.length)+' قلم ('+amnSumTx(S)+')')+' به «'+cuName(c)+'» تحویل داده شد؟'+(R<0?'\nمشتری هنوز '+fmt(-R)+' تومان بدهکار است.':'');
  askConfirm(msg,'تحویل شد',()=>{const now=new Date().toISOString(),old=L.map(z=>({...z.o.amn}));L.forEach(z=>{z.o.amn={...z.o.amn,s:2,d:now,db:who()}});saveCu();memoClear();
    logA('edit','تحویل امانت به مشتری',cuName(c)+' | '+L.map(z=>amnNm(z.o,z.K)+' '+amnQ(z.o,z.K)).join('، ')+(R<0?' | مانده '+fmt(-R)+' تومان بدهکار':''),{cu:c.id,tx:L[0].t.id});render();
    toast('امانت تحویل شد ✓','','لغو',()=>{L.forEach((z,j)=>{z.o.amn=old[j]});saveCu();memoClear();render()})})};
const rpDaysTx=d=>{const n=Math.max(0,Math.round((new Date(todayISO())-new Date(d))/864e5));return n?toFa(n)+' روز':'امروز'};
/* برچسب فهرست مشتریان */
function amnRowPH(c){if(!c||c.grp==='بانک')return '';const S=amnMap().get(String(c.id));if(!S)return '';return `<i class="amnrp">${ic('amn')}امانت ${S.g?wFmt(S.g)+' گ':toFa(S.n)+' قلم'}</i>`}
/* گزارش «امانت مشتریان» */
RPF.amn=function(){const C=RPC.amn,v=C.v||'o',s=v==='d'?2:1,R=[];CU().filter(c=>c.grp!=='بانک'&&(typeof cuSeen!=='function'||cuSeen(c))).forEach(c=>amnL(c,s).forEach(z=>R.push(z)));
  if(v==='d')R.sort((a,b)=>String(b.o.amn.d||'').localeCompare(String(a.o.amn.d||'')));
  const S=amnSum(R),cs=[...new Set(R.map(z=>String(z.c.id)))],owe=cs.reduce((a,id)=>{const c=R.find(z=>String(z.c.id)===id).c,r=Math.round(+cuBal(c).R||0);return a+(r<0?-r:0)},0);
  const seg=`<div class="seg rpseg2">${[['o','امانت نزد مغازه'],['d','تحویل‌شده']].map(([k,t])=>`<button class="${v===k?'on':''}" data-act="rp2Set" data-f="v" data-v="${k}">${t}</button>`).join('')}</div>`;
  return rpBar2({nf:1})+seg+rpSum([['قلم',rpN(R.length),'a',amnSumTx(S)||'—'],['مشتری',rpN(cs.length),'',v==='o'?'طلبکار امانی':'تحویل گرفتند'],['طلب ما از آن‌ها',fmt(owe),'r','تومان، مانده امروز']])
   +(R.length?`<div class="rpls">${R.map(({c,t,o,K})=>{const r=Math.round(+cuBal(c).R||0),dd=v==='d'?'تحویل '+amnWhen({at:o.amn.d,by:o.amn.db}):rpDaysTx(t.date)+' امانت';
       return rpRow({av:rpAv(c),t:esc(cuName(c))+' · '+esc(amnNm(o,K)),s:`سند ${toFa(t.no||'')}، ${esc(dates(t.date).fa)}، ${esc(dd)}${r<0?'، بدهکار '+fmt(-r)+' تومان':'، حساب تسویه'}`,v:`<em class="a"><b>${amnQ(o,K).replace(/ .*/,'')}</b><small>${esc(amnQ(o,K).replace(/^\S+ /,''))}</small></em>`,at:` data-act="rpTx" data-cu="${c.id}" data-tx="${t.id}"`})}).join('')}</div>`
     :rpEmpty(v==='o'?'هیچ کالایی امانت نزد مغازه نیست':'امانت تحویل‌شده‌ای نیست'))};
/* v126.8 عکس‌های امانت — صاحب اپ: «قسمت عکس هم که از طلا گرفته می‌شود می‌خواهم؛ بتوانم چند تا عکس اضافه کنم».
   عکس‌ها مال کل سند است (زنجیر و پلاک کنار هم): t.amnI / sv.amnI. همان پنجره عکس برنامه (openGal: دوربین، گالری چندتایی، پیش‌نمایش، نمایشگر با حذف/چرخش/برش)
   با نوع GAL.k='amn' در galCtx؛ در فاکتور در نوار عکس‌ها. */
const amnPhK=t=>Array.isArray(t&&t.amnI)?t.amnI.filter(Boolean):[];
function amnGalCtx(){const G=GAL||{};
  if(G.w==='s'){if(!sv)return null;const c=svCu();return{keys:amnPhK(sv),ed:true,pre:'amn',set:K=>{sv.amnI=K;svKeep();if(!G.ck&&cur==='sell')setTimeout(()=>{try{svRe()}catch(_){}},0)},meta:{name:'امانت نزد مغازه'+(c?'، '+cuName(c):''),holder:'',amount:0,tn:'',src:'',date:sv.date,kind:'row'}}}
  const c=custs.find(z=>String(z.id)===String(G.cu)),t=c&&(c.txs||[]).find(z=>String(z.id)===String(G.tx)&&!z.del);if(!t)return null;
  return{keys:amnPhK(t),ed:amnCan(),pre:'amn',set:K=>{t.amnI=K;saveCu();memoClear();setTimeout(render,0)},meta:{name:'امانت نزد مغازه، '+cuName(c)+'، سند '+toFa(t.no||''),holder:'',amount:0,tn:'',src:'',date:t.date,kind:'row'}}}
