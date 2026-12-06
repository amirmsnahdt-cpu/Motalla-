/* ============ v121.6 چک دریافتی و پرداختی در سند مشتری (مثل کیمیا) ============
   صاحب اپ (دو عکس کیمیا: «دریافت › چک» با «نوع چک: دیگران / امانی» و خانه‌های تاریخ چک، شماره چک، نام بانک، شعبه بانک، شماره حساب):
   «برای دریافت و پرداخت چک هم این‌جوری می‌خواهم درست بشود با این مشخصه‌ها».
   ردیف پول تازه m:'chk' در فهرست «دریافت» و «پرداخت» هر سند مشتری. پله‌ها: نوع چک → (پرداخت: چک‌های در دست) → تاریخ چک → شماره چک
   → نام بانک → شعبه (اختیاری) → شماره حساب (اختیاری) → مبلغ.
   داده ردیف: ct نوع، cd تاریخ (ISO میلادی، نمایش شمسی)، cn شماره، cb بانک، cbr شعبه، cac حساب، cv مبلغ چک (همیشه)، cdir جهت (in/out)،
   ck شناسه ثابت چک دریافتی، cf = شناسه چک دریافتی‌ای که با این ردیف به دیگری داده شد (خرج شد).
   amount = اثر بر حساب مثل نقد (دریافت +، پرداخت −)؛ «امانی» = چک نزد ما امانت است و روی مانده اثر ندارد (amount 0، مبلغ در cv).
   نوع‌های تازه در cfg.chkT ذخیره می‌شوند (همه گوشی‌ها). چک‌های در دست = چک‌های دریافتیِ سندهای زنده که هنوز در ردیف پرداختی (cf) خرج نشده‌اند. */
IC.cheq='<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h6M6 14h8M15.5 14.5c1-1.6 1.8-1.6 2.4 0s1.4.6 1.6-.4"/>';
PM.chk={t:'چک',i:'cheq'};
const CHKT0=['دیگران','امانی'];
const chkAm0=p=>!!p&&p.ct==='امانی';
const chkOut=p=>{const d=p&&(p.cdir||p.dir);return d?d==='out':pAmt(p)<0};
const chkV=p=>+p.cv||Math.abs(pAmt(p))||+p.amount||0;
/* ---- نوع چک ---- */
function chkTypes(){const c=cfgRec(),S=new Set(CHKT0);((c&&c.chkT)||[]).forEach(t=>{t=clean(t);if(t)S.add(t)});return [...S]}
function chkTAdd(n){n=clean(n).replace(/^چک\s+/,'');if(!n)return '';if(!chkTypes().includes(n)){const c=cfgRec(1);c.chkT=[...(c.chkT||[]),n];saveCu()}return n}
const chkTSub=t=>t==='امانی'?'نزد ما امانت است · روی مانده اثر ندارد':t==='دیگران'?'چک شخص دیگر · مثل نقد روی مانده اثر دارد':'مثل نقد روی مانده اثر دارد';
function chkTOpts(q){const Q=srQ(q);return chkTypes().filter(t=>!Q||srHit(t,Q)).map(t=>({v:t,t,sub:chkTSub(t),ico:t==='امانی'?'padlock':'cheq'}))}
/* ---- تاریخ چک ---- */
function chkMo(iso,n){let [y,m,d]=g2j(iso);m+=n;while(m>12){m-=12;y++}while(m<1){m+=12;y--}d=Math.min(d,jDays(y,m));const [a,b,c]=j2g(y,m,d);return a+'-'+p2(b)+'-'+p2(c)}
const chkDL=iso=>{if(!iso)return '';const D=dates(iso);return toFa(D.jd)+' '+JM[D.jm-1]+' '+toFa(D.jy)};
const chkDS=iso=>{if(!iso)return '';const D=dates(iso),[jy]=g2j(todayISO());return toFa(D.jd)+' '+JM[D.jm-1]+(D.jy!==jy?' '+toFa(D.jy):'')};
function chkRel(iso){if(!iso)return '';const n=Math.round((new Date(iso+'T12:00:00')-new Date(todayISO()+'T12:00:00'))/864e5);
  return !n?'امروز':n===1?'فردا':n===-1?'دیروز':n>0?toFa(n)+' روز دیگر':toFa(-n)+' روز گذشته'}
/* نوشتن تاریخ: ۱۴۰۵/۱۰/۲۰، ۰۵/۱۰/۲۰، ۲۰/۱۰/۱۴۰۵، ۱۴۰۵۱۰۲۰، ۱۰/۲۰ (امسال) */
function chkParse(q){let s=toEn(String(q||'')).trim();if(/^\d{8}$/.test(s))s=s.slice(0,4)+'/'+s.slice(4,6)+'/'+s.slice(6);
  const P=s.replace(/[^\d\/\-.\s]/g,' ').split(/[\/\-.\s]+/).filter(Boolean).map(Number);if(P.length<2||P.length>3)return '';
  const [jy0]=g2j(todayISO());let y,m,d;if(P.length===3){if(P[2]>31)[d,m,y]=P;else [y,m,d]=P}else{[m,d]=P;y=jy0}
  if(y<100)y+=1400;if(y<1300||y>1500||m<1||m>12||d<1||d>jDays(y,m))return '';const [a,b,c]=j2g(y,m,d);return a+'-'+p2(b)+'-'+p2(c)}
function chkDOpts(q,cur){const t=todayISO(),R=[],seen=new Set(),add=(iso,rl)=>{if(!iso||seen.has(iso))return;seen.add(iso);R.push({v:iso,t:chkDL(iso),sub:[rl||chkRel(iso),dates(iso).wd].filter(Boolean).join(' · '),ico:'cal'})};
  const qi=chkParse(q);if(qi)add(qi);if(cur)add(cur);
  add(t,'امروز');add(isoAdd(t,1),'فردا');add(isoAdd(t,7),'یک هفته بعد');add(chkMo(t,1),'یک ماه بعد');add(chkMo(t,2),'دو ماه بعد');add(chkMo(t,3),'سه ماه بعد');add(chkMo(t,6),'شش ماه بعد');
  R.push({v:'cal',t:'انتخاب از تقویم',sub:'هر روز دیگر · یا تاریخ را بنویسید: ۱۴۰۵/۱۰/۲۰',ico:'cal',act:'chkCal'});return R}
ACT.chkCal=()=>{const a=sv.qa,p=a&&a.p;if(!p||p.m!=='chk')return;stRead();openCal(p.cd||todayISO(),iso=>{const q=sv.qa;if(!q||q.p!==p)return;p.cd=iso;q.sq='';const S=stSteps(),i=S.findIndex(s=>s.k==='cd');if(i>=0){q.st=Math.min(i+1,S.length-1);q.stMax=Math.max(q.stMax||0,q.st)}svKeep();stRe()},{title:'تاریخ چک',q:[[0,'امروز'],[1,'فردا'],[7,'هفته بعد']]})};
/* ---- بانک ---- */
function chkUsedBanks(){const M=new Map();for(const z of chkAll(1))if(z.p.cb)M.set(z.p.cb,(M.get(z.p.cb)||0)+1);return [...M.entries()].sort((a,b)=>b[1]-a[1]).map(z=>z[0])}
function chkBOpts(q){const Q=srQ(q),U=chkUsedBanks(),L=[...new Set([...U,...BK_PICK])];return L.filter(b=>!Q||srHit(b+' بانک '+b,Q)).map(b=>({v:b,t:b,bk:b,sub:U.includes(b)?'بانک · قبلاً در چک‌ها':'بانک'}))}
/* ---- چک‌ها در سندها ---- */
/* همه ردیف‌های چک در سندهای زنده حساب‌های غیربانکی؛ all=0 → سندی که الان باز و در حال ویرایش است کنار می‌رود (ردیف‌هایش از sv.pays می‌آید) */
function chkAll(all){const ex=!all&&sv&&sv.edit&&sv.edit.tx!=null?String(sv.edit.tx):null,R=[];
  for(const c of CU()){if(c.grp==='بانک')continue;for(const t of (c.txs||[])){if(!t||t.del||t.type!=='inv'||(ex&&String(t.id)===ex))continue;(t.pays||[]).forEach((p,i)=>{if(p&&p.m==='chk')R.push({c,t,p,i})})}}return R}
function chkFind(f){for(const z of chkAll(1))if(f(z.p))return z;return null}
const chkSpent=ck=>chkFind(p=>chkOut(p)&&String(p.cf)===String(ck));
const chkRecv=ck=>chkFind(p=>!chkOut(p)&&String(p.ck)===String(ck));
/* چک‌های دریافتی که هنوز خرج نشده‌اند (skipI = ردیف همین سند که الان ویرایش می‌شود) */
function chkHand(skipI){const O=(sv&&sv.pays||[]).map((p,i)=>({c:svCu(),t:{id:'',no:sv.edit?sv.edit.no:null,date:sv.date},p,i,op:1})).filter(z=>z.p&&z.p.m==='chk'),A=[...chkAll(),...O],U=new Set();
  A.forEach(z=>{if(z.op&&z.i===skipI)return;if(chkOut(z.p)&&z.p.cf)U.add(String(z.p.cf))});return A.filter(z=>z.p.ck&&!chkOut(z.p)&&!U.has(String(z.p.ck)))}
function chkHandOpts(q,p){const Q=srQ(q),L=chkHand(p.i).filter(z=>!Q||srHit([cuName(z.c||{}),z.p.cn,z.p.cb,z.p.ct,fmt(chkV(z.p)),chkDL(z.p.cd),z.p.cbr].join(' '),Q)).sort((a,b)=>String(a.p.cd||'').localeCompare(String(b.p.cd||'')));
  return [...L.map(z=>({v:z.p.ck,t:'',z})),{v:'-',t:'چک تازه',z:null}]}
function chkTblH(L,v){const R=L.map(o=>{if(!o.z)return {a:'data-act="stPickV" data-v="-"',cls:'sk0',c:[ic('plus'),'<b>چک تازه · از دسته‌چک خودمان</b><small>چکی که در این فهرست نیست</small>']};const p=o.z.p,a0=chkAm0(p),no=o.z.t.no,
      bn=[p.cb||'',p.cn?toFa(p.cn):''].filter(Boolean).join(' '),wh=[o.z.t.date?chkDS(o.z.t.date):'',no!=null&&no!==''?'سند '+toFa(String(no)):o.z.op?'همین سند':''].filter(Boolean).join(' · ');
    return {a:`data-act="stPickV" data-v="${esc(p.ck)}"`,on:String(p.ck)===String(v),cls:a0?'chka':'',c:[skC2(fmt(chkV(p)),esc(a0?'امانی':p.ct&&p.ct!==CHKT0[0]?p.ct:'تومان')),skC2(p.cd?chkDS(p.cd):'—',chkRel(p.cd)),
      `<b class="ltr">${p.cn?esc(toFa(p.cn)):'—'}</b><small>${esc(p.cb||'')}</small>`,`<b>${esc(cuName(o.z.c||{})||'—')}</b><small>${bn?`<i class="skn">${esc(bn)}${wh?' · ':''}</i>`:''}${esc(wh)}</small>`]}});
  return skTblH(['مبلغ','سررسید','شماره · بانک','دریافتی از<i class="skn"> · چک</i>'],R,'','ck4 skpk')}
function chkUse(p,v){if(!v||v==='-'){delete p.cf;delete p.cfu;return}const z=chkHand(p.i).find(y=>String(y.p.ck)===String(v));if(!z)return;
  p.cf=z.p.ck;p.cfu=cuName(z.c||{});['ct','cd','cn','cb','cbr','cac'].forEach(k=>{p[k]=z.p[k]||''});p.amount=chkV(z.p);/* همه خانه‌ها پر شد → پله مبلغ (stPickV یکی جلو می‌برد) */sv.qa.st=chkSteps(p).length-2}
const chkCfLab=(p,v)=>!v?'':v==='-'?'چک تازه':'چک '+(p.cn?toFa(p.cn):'')+(p.cfu?' · '+p.cfu:'');
/* ---- پله‌ها (15k stSteps → K==='py' && m==='chk') ---- */
function chkSteps(p){if(!p.ct)p.ct=CHKT0[0];const H=p.dir==='out'&&(p.cf||chkHand(p.i).length);
  return [stS('ct','نوع چک','','pick',()=>p.ct||'',v=>{p.ct=v},{search:1,opts:q=>chkTOpts(q),lab0:v=>v||'',add:{t:'نوع چک',fn:n=>chkTAdd(n)},ent:q=>{const L=chkTOpts(q);if(L.length)p.ct=L[0].v}}),
    ...(H?[stS('cf','چک‌های در دست','','pick',()=>p.cf||'',v=>chkUse(p,v),{opt:1,search:1,opts:q=>chkHandOpts(q,p),lab0:v=>chkCfLab(p,v),ph:'نام، شماره، بانک یا مبلغ',tbl:(L,v)=>chkTblH(L,v)})]:[]),
    stS('cd','تاریخ چک','','pick',()=>p.cd||'',v=>{if(v&&v!=='cal')p.cd=v},{search:1,opts:q=>chkDOpts(q,p.cd),lab0:v=>v?chkDS(v):'',ph:'بنویسید: ۱۴۰۵/۱۰/۲۰ یا انتخاب کنید',ent:q=>{const i=chkParse(q);if(i)p.cd=i}}),
    stS('cn','شماره چک','','dig',()=>p.cn||'',v=>p.cn=v,{ph:'شماره چک یا شناسه صیاد'}),
    stS('cb','نام بانک','','pick',()=>p.cb||'',v=>p.cb=v,{search:1,opts:q=>chkBOpts(q),lab0:v=>v||'',add:{t:'بانک',fn:n=>clean(n).replace(/^بانک\s*/,'')},ent:q=>{const L=chkBOpts(q);p.cb=L.length?L[0].v:clean(q).replace(/^بانک\s*/,'')}}),
    stS('cbr','شعبه بانک','','text',()=>p.cbr||'',v=>p.cbr=clean(v||''),{opt:1,ph:'نام یا کد شعبه · اختیاری'}),
    stS('cac','شماره حساب','','dig',()=>p.cac||'',v=>p.cac=v,{opt:1,ph:'شماره حساب · اختیاری'}),
    stS('amount','مبلغ چک','تومان','num',()=>p.amount,v=>p.amount=v)]}
/* کادر مبلغ پنجره ورود ردیف */
function chkLiveTx(p){return [p.ct?'چک '+esc(p.ct):'',p.cb?esc(p.cb):'',p.cn?esc(toFa(p.cn)):'',p.cd?'سررسید '+chkDS(p.cd)+' ('+chkRel(p.cd)+')':'',p.cfu?'از چک‌های دریافتی «'+esc(p.cfu)+'»':''].filter(Boolean).join(' · ')}
function chkLiveA(p){const v=+p.amount||0,D=chkLiveTx(p);return `<div class="stam z"><small>چک امانی · روی مانده اثر ندارد</small><span class="fz"><b${fitS((v?fmt(v):'—')+' تومان')}>${v?fmt(v):'—'}<i>تومان</i></b></span>${D?`<em>${D}</em>`:''}</div>`}
/* ---- ثبت ---- */
function chkErr(p){if(!clean(p.ct||''))return 'نوع چک را انتخاب کنید';if(!p.cd)return 'تاریخ چک را بزنید';if(!String(p.cn||'').trim())return 'شماره چک را بزنید';if(!clean(p.cb||''))return 'نام بانک را انتخاب کنید';
  if(p.dir==='out'&&p.cf){const z=chkHand(p.i).find(y=>String(y.p.ck)===String(p.cf));if(!z)return 'این چک دیگر در دست نیست (در سند دیگری خرج شده)';if(Math.round(+p.amount||0)!==Math.round(chkV(z.p)))return 'مبلغ این چک '+fmt(chkV(z.p))+' تومان است'}
  return ''}
function chkPut(o,p,amt){const out=p.dir==='out';o.amount=chkAm0(p)?0:(out?-amt:amt);o.cv=amt;o.cdir=out?'out':'in';o.ct=clean(p.ct||CHKT0[0]);
  ['cd','cn','cb','cbr','cac'].forEach(k=>{const v=String(p[k]==null?'':p[k]).trim();if(v)o[k]=v});if(out){if(p.cf){o.cf=p.cf;if(p.cfu)o.cfu=p.cfu}}else o.ck=p.ck||('C'+(nid++))}
/* ---- نمایش ---- */
function chkLab(p,long){const o=chkOut(p),t=p.ct||CHKT0[0];
  if(!long)return 'چک '+t+(p.cb||p.cn?' · '+[p.cb,p.cn?toFa(p.cn):''].filter(Boolean).join(' '):'');
  return [(o?'پرداخت چک ':'دریافت چک ')+t,p.cb?'بانک '+p.cb:'',p.cn?'شماره '+toFa(p.cn):'',p.cd?'سررسید '+chkDL(p.cd):'',chkAm0(p)?'بدون اثر بر مانده':''].filter(Boolean).join(' · ')}
const chkAmH=p=>`<span class="d6e chz"><small>امانی · بی‌اثر</small><span class="fz"><b>${fmt(chkV(p))}</b></span><i>تومان</i></span>`;
function chkDet(p){const o=chkOut(p),R=['تشخیص: '+(o?'پرداخت چک':'دریافت چک'),'نوع چک: '+esc(p.ct||CHKT0[0]),'مبلغ چک: '+dtT(chkV(p)),p.cd?'تاریخ چک: '+chkDL(p.cd)+'، '+chkRel(p.cd):'',p.cn?'شماره چک: '+esc(toFa(p.cn)):'',p.cb?'بانک: '+esc(p.cb):'',p.cbr?'شعبه: '+esc(p.cbr):'',p.cac?'شماره حساب: '+esc(toFa(p.cac)):'',chkAm0(p)?'اثر بر مانده: ندارد (امانی)':''];
  if(!o&&p.ck){const s=chkSpent(p.ck);R.push(s?'وضعیت: خرج شد، سند '+(s.t.no!=null?toFa(String(s.t.no)):'')+' «'+esc(cuName(s.c))+'»':'وضعیت: در دست')}
  if(o&&p.cf){const r=chkRecv(p.cf);R.push('از چک‌های دریافتی «'+esc(r?cuName(r.c):(p.cfu||''))+'»'+(r&&r.t.no!=null?'، سند '+toFa(String(r.t.no)):''))}
  return R.filter(Boolean).join(' · ')}
