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
/* برچسب کنار نام ردیف (سند باز و ثبت‌شده) */
const amnPH=o=>amnOn(o)?` <i class="amnp">${ic('amn')}امانت</i>`:amnDn(o)?` <i class="amnp d">${ic('check')}امانت تحویل شد</i>`:'';
const amnWhen=a=>{try{const D=dates(String(a.at||'').slice(0,10));return (D&&D.fa?D.fa.replace(/ [۰-۹]{4}$/,''):'')+(a.by?' · '+a.by:'')}catch(_){return ''}};
/* نوار تیک در جزئیات ردیف: w = s (سند باز) | v (سند ثبت‌شده) */
function amnBarH(o,K,i,w,cu,tx){if(!amnOk(o,K))return '';const on=amnOn(o),dn=amnDn(o),at=`data-act="amnT" data-w="${w}" data-k="${K}" data-i="${i}"${cu!=null?` data-cu="${esc(String(cu))}" data-tx="${esc(String(tx))}"`:''}`;
  if(dn)return `<span class="amnb dn"><i class="amnk">${ic('check')}</i><span class="tx"><b>امانت به مشتری تحویل شد</b><small>${esc(amnWhen({at:o.amn.d,by:o.amn.db}))}</small></span><span class="amnu" role="button" ${at}>برگشت به امانت</span></span>`;
  return `<span class="amnb${on?' on':''}" role="button" ${at} aria-pressed="${on}"><i class="amnk">${ic('amn')}</i><span class="tx"><b>امانت نزد مغازه</b><small>${on?'فروخته شد و تا تسویه نزد مغازه می‌ماند، '+esc(amnWhen(o.amn)):'مشتری کالا را نبرد و تا تسویه حساب نزد مغازه می‌ماند؟'}</small></span><i class="amns" aria-hidden="true"></i></span>`}
/* چیپ‌های نمای کلی تسویه: هر ردیف فروش سند باز */
function amnCkH(r){if(!sv)return '';const L=[];(sv.items||[]).forEach((o,i)=>L.push({o,K:'it',i}));(sv.xr||[]).forEach((o,i)=>{if(amnOk(o,'xr'))L.push({o,K:'xr',i})});
  if(!L.length||!(r>0||L.some(z=>amnOn(z.o))||amnPhK(sv).length))return '';const n=L.filter(z=>amnOn(z.o)).length;
  return `<div class="amnks"><div class="amnkh">${ic('amn')}<b>امانت نزد مغازه تا تسویه</b><small id="amnKn">${n?toFa(n)+' قلم امانت':'کالایی که مشتری نبرد را بزنید'}</small></div><div class="amnkl">${L.map(z=>`<button type="button" class="amnck${amnOn(z.o)?' on':''}" data-act="amnT" data-w="s" data-k="${z.K}" data-i="${z.i}" data-c="1" aria-pressed="${amnOn(z.o)}"><i>${ic('check')}</i><span><span>${esc(amnSh(z.o,z.K))}</span><b>${amnQ(z.o,z.K)}</b></span></button>`).join('')}</div>${amnPhH(amnPhK(sv),{k:'amn',w:'s',ck:1},true)}</div>`}
ACT.amnT=(d,e)=>{const K=d.k==='xr'?'xr':'it',i=+d.i;let o=null,c=null,t=null;
  if(d.w==='s'){o=sv&&(K==='it'?sv.items:sv.xr||[])[i]}
  else{if(!(isAdmin()||can('docEd'))){toast('اجازه ویرایش سند برای حساب شما فعال نیست',true);return}c=custs.find(z=>String(z.id)===String(d.cu));t=c&&(c.txs||[]).find(z=>String(z.id)===String(d.tx)&&!z.del);o=t&&(K==='it'?t.items:t.xr||[])[i]}
  if(!amnOk(o,K)){toast('این ردیف پیدا نشد',true);return}
  const now=new Date().toISOString(),was=o.amn?{...o.amn}:null;if(amnDn(o))o.amn={s:1,at:o.amn.at||now,by:o.amn.by||who()};else if(amnOn(o))delete o.amn;else o.amn={s:1,at:now,by:who()};
  try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}
  if(d.w==='s'){svKeep();if(d.c){const b=e&&e.target&&e.target.closest('.amnck');if(b){b.classList.toggle('on',amnOn(o));b.setAttribute('aria-pressed',String(amnOn(o)))}const N=$('amnKn');if(N){const n=[...(sv.items||[]),...(sv.xr||[])].filter(amnOn).length;N.textContent=n?toFa(n)+' قلم امانت':'کالایی که مشتری نبرد را بزنید'}return}svRe();return}
  saveCu();memoClear();logA('edit',amnOn(o)?'امانت نزد مغازه':was&&was.s===2?'برگشت به امانت':'برداشتن امانت',cuName(c)+' | '+invTitle(t)+' | '+amnNm(o,K)+' '+amnQ(o,K),{cu:c.id,tx:t.id});render();
  toast(amnOn(o)?'امانت شد · «'+amnNm(o,K)+'» تا تسویه نزد مغازه می‌ماند':'از امانت برداشته شد')};
/* تحویل امانت به مشتری (یک ردیف یا همه) */
ACT.amnGive=d=>{if(!amnCan()){toast('اجازه ویرایش سند برای حساب شما فعال نیست',true);return}const c=custs.find(z=>String(z.id)===String(d.cu));if(!c)return;
  const L=amnL(c).filter(z=>d.all||String(z.t.id)===String(d.tx)&&z.K===d.k&&z.i===+d.i);if(!L.length)return;const S=amnSum(L),b=cuBal(c),R=Math.round(+b.R||0);
  const msg=(L.length===1?'«'+amnNm(L[0].o,L[0].K)+'» '+amnQ(L[0].o,L[0].K):toFa(L.length)+' قلم ('+amnSumTx(S)+')')+' به «'+cuName(c)+'» تحویل داده شد؟'+(R<0?'\nمشتری هنوز '+fmt(-R)+' تومان بدهکار است.':'');
  askConfirm(msg,'تحویل شد',()=>{const now=new Date().toISOString(),old=L.map(z=>({...z.o.amn}));L.forEach(z=>{z.o.amn={...z.o.amn,s:2,d:now,db:who()}});saveCu();memoClear();
    logA('edit','تحویل امانت به مشتری',cuName(c)+' | '+L.map(z=>amnNm(z.o,z.K)+' '+amnQ(z.o,z.K)).join('، ')+(R<0?' | مانده '+fmt(-R)+' تومان بدهکار':''),{cu:c.id,tx:L[0].t.id});render();
    toast('امانت تحویل شد ✓','','لغو',()=>{L.forEach((z,j)=>{z.o.amn=old[j]});saveCu();memoClear();render()})})};
/* کارت حساب مشتری */
function amnCuH(c){if(!c||c.grp==='بانک')return '';const L=amnL(c);if(!L.length)return '';const S=amnSum(L),R=Math.round(+cuBal(c).R||0),ok=amnCan();
  const st=R<0?`<span class="amnst r">مشتری ${fmt(-R)} تومان بدهکار است</span>`:`<span class="amnst z">${ic('check')}حساب تومانی تسویه است؛ امانت را تحویل دهید</span>`;
  return `<div class="amnc"><div class="amnh"><i class="amnhi">${ic('amn')}</i><span class="tx"><b>امانت مشتری نزد مغازه</b><small>طلبکار امانی از ما، ${toFa(S.n)} قلم، ${esc(amnSumTx(S))}</small></span></div>${st}
    <div class="amnl">${L.map((z,j)=>{const D=dates(z.t.date),P=xrPh(z.o),T=[...new Set(L.map(y=>y.t))],last=!L[j+1]||L[j+1].t!==z.t;return `${T.length>1&&(!j||L[j-1].t!==z.t)?`<div class="amndn">سند ${toFa(z.t.no||'')}</div>`:''}<div class="amnr">${P.length?`<span class="amnri txph" data-gks="${esc(P.join(','))}" data-gn="${esc(amnNm(z.o,z.K))}"><img data-ik="${esc(P[0])}" alt="">${P.length>1?`<em>${toFa(P.length)}</em>`:''}</span>`:''}<button type="button" class="amnrb" data-act="invOpenA" data-cu="${c.id}" data-tx="${z.t.id}"><span class="tx"><b>${esc(amnNm(z.o,z.K))}</b><small>سند ${toFa(z.t.no||'')}، ${esc(D.fa)}، ${rpDaysTx(z.t.date)}</small></span><em>${amnQ(z.o,z.K)}</em></button>${ok?`<button type="button" class="amng" data-act="amnGive" data-cu="${c.id}" data-tx="${z.t.id}" data-k="${z.K}" data-i="${z.i}">تحویل شد</button>`:''}</div>${last?amnPhH(amnPhK(z.t),{k:'amn',cu:c.id,tx:z.t.id},ok):''}`}).join('')}</div>
    ${ok&&L.length>1?`<button type="button" class="amna" data-act="amnGive" data-cu="${c.id}" data-all="1">${ic('check')}همه را تحویل دادم</button>`:''}</div>`}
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
   عکس‌های امانت مال کل سند است (مثل عکس زنجیر و پلاک کنار هم روی فاکتور): t.amnI / sv.amnI = کلید عکس‌ها. همان مسیر عکس‌های برنامه:
   دکمه‌های دوربین و گالری (phPair، چندتایی)، پیش‌نمایش و تأیید (picOk)، ذخیره در galCtx با نوع GAL.k='amn'، نمایشگر بزرگ با حذف/چرخش/برش (zvOpen).
   جاها: کارت امانت در تسویه، کارت بالای ردیف‌های سند (باز و ثبت‌شده)، کارت حساب مشتری (هر سند جدا) و نوار عکس فاکتور. */
const amnPhK=t=>Array.isArray(t&&t.amnI)?t.amnI.filter(Boolean):[];
function amnGalCtx(){const G=GAL||{};
  if(G.w==='s'){if(!sv)return null;const c=svCu();return{keys:amnPhK(sv),ed:true,pre:'amn',set:K=>{sv.amnI=K;svKeep();if(!G.ck&&cur==='sell')setTimeout(()=>{try{svRe()}catch(_){}},0)},meta:{name:'امانت نزد مغازه'+(c?'، '+cuName(c):''),holder:'',amount:0,tn:'',src:'',date:sv.date,kind:'row'}}}
  const c=custs.find(z=>String(z.id)===String(G.cu)),t=c&&(c.txs||[]).find(z=>String(z.id)===String(G.tx)&&!z.del);if(!t)return null;
  return{keys:amnPhK(t),ed:amnCan(),pre:'amn',set:K=>{t.amnI=K;saveCu();memoClear();setTimeout(render,0)},meta:{name:'امانت نزد مغازه، '+cuName(c)+'، سند '+toFa(t.no||''),holder:'',amount:0,tn:'',src:'',date:t.date,kind:'row'}}}
/* نوار عکس: کاشی هر عکس (زدن = نمایشگر بزرگ از همان عکس) + دوربین و گالری */
function amnPhH(K,ref,ed){const R=esc(JSON.stringify(ref));if(!K.length&&!ed)return '';
  return `<div class="amnps">${K.map((k,i)=>`<button type="button" class="amnt" data-act="amnPhV" data-i="${i}" data-ref="${R}" aria-label="عکس امانت ${toFa(i+1)}"><img data-ik="${esc(k)}" alt=""></button>`).join('')}${ed?phPair(ref,{cls:'amnpp'}):''}${!K.length?'<small class="amnpn">عکس طلای امانتی؛ چند عکس هم می‌شود</small>':''}</div>`}
ACT.amnPhV=d=>{let r=null;try{r=JSON.parse(d.ref)}catch(_){}if(!r)return;GAL=r;zvOpen(+d.i||0)};
/* کارت بالای ردیف‌های سند: w = s (سند باز) | v (سند ثبت‌شده) */
function amnDocH(w,c,t){const src=w==='s'?sv:t;if(!src)return '';const L=[];(src.items||[]).forEach(o=>{if(amnOn(o))L.push({o,K:'it'})});(src.xr||[]).forEach(o=>{if(amnOn(o)&&amnOk(o,'xr'))L.push({o,K:'xr'})});const K=amnPhK(src);
  if(!L.length&&!K.length)return '';const S=amnSum(L),ref=w==='s'?{k:'amn',w:'s'}:{k:'amn',cu:c.id,tx:t.id},ed=w==='s'||(!t.del&&amnCan());
  return `<div class="amnd"><div class="amndh"><i class="amnhi">${ic('amn')}</i><span class="tx"><b>امانت نزد مغازه</b><small>${L.length?toFa(S.n)+' قلم، '+esc(amnSumTx(S))+'؛ تا تسویه حساب':'هیچ ردیفی تیک امانت ندارد'}${K.length?'، '+toFa(K.length)+' عکس':''}</small></span></div>${amnPhH(K,ref,ed)}</div>`}
