/* ---------- تغییرات شبا و مبلغ (فقط مدیر) ----------
   سرور هر تغییر فیلدهای اصلی واریزی (و شبا/مبلغ ردیف‌های لیست پیگیری) را بعد از ثبت، با «چه کسی، کی، از چه به چه» ثبت می‌کند.
   این فهرست فقط روی سرور است و از گوشی قابل ویرایش یا حذف نیست. CHG = تعداد تغییرهای شبا/مبلغ که مدیر هنوز ندیده.
   v120.8 (صاحب اپ، عکس پنجره قدیمی: «خوانا و قابل فهم نیست؛ شکل بهتر؛ بشود به حساب ارجاع کرد و حساب را دید؛ اطلاعات قبلی شبا و مبلغ در حساب دیده شود»):
   - صفحه کامل `chg` (از کشوی تنظیمات مثل «کاربران» بالا می‌آید): هر ویرایش = یک کارت (ردیف‌های هم‌زمان یک کاربر روی یک واریزی با هم، chgEvs)،
     بالای کارت واریزی (نام، مبلغ، روز پرداخت، مشتری)، زیرش هر فیلد با «قبلی» خط‌خورده و «جدید» پررنگ (رقم‌های عوض‌شده شبا/کارت زیرخط‌دار، تفاوت مبلغ)،
     پایین: چه کسی و کی + دکمه‌های «واریزی» و «حساب مشتری». روزبه‌روز، جستجو، فیلتر (تازه، شبا و کارت، مبلغ، سایر)، «قدیمی‌ترها» (before)، «دیدم» بالای صفحه.
   - صفحه واریزی: بخش «سابقه تغییر بعد از ثبت» (chgEntH، همه بخش‌های همان واریزی).
   - پنجره حساب‌های بانکی مشتری (cuIbsHTML): «شباهای قبلی» + سابقه تغییر واریزی‌های همان حساب (chgCuH)؛ صفحه حساب مشتری دکمه این پنجره را دارد. */
let CHG=0;
const CHF={name:'نام',code:'شماره فاکتور',iban:'شبا',card:'شماره کارت',holder:'صاحب حساب',hnid:'کد ملی صاحب حساب',bank:'بانک',phone:'تلفن',nid:'کد ملی',title:'عنوان',amount:'مبلغ'};
const CHO=['amount','iban','card','holder','hnid','bank','name','code','phone','nid','title'],CHI={amount:'coin',iban:'bank',card:'card',holder:'user',hnid:'info',bank:'bank',name:'user',code:'tag',phone:'info',nid:'info',title:'tag'};
const CHFL={all:['همه',()=>1],nw:['تازه',g=>g.nw],ib:['شبا و کارت',g=>g.L.some(z=>/^(iban|card|holder|hnid|bank)$/.test(z.field))],am:['مبلغ',g=>g.L.some(z=>z.field==='amount'&&!z.sp)],sp:['تقسیم بین بانک‌ها',g=>g.sp],ot:['سایر',g=>g.L.some(z=>!/^(iban|card|holder|hnid|bank|amount)$/.test(z.field))]};
function chgNote(n){if(!can('chg')||n==null)return;const was=CHG;CHG=+n||0;if(was!==CHG&&(cur==='home'||cur==='settings')){const v=$('view');if(!v)return;const y=v.scrollTop;render();v.scrollTop=y}}
const CG={rows:null,seen:0,more:false,period:'all',f:'all',q:'',err:'',ld:0};
const chgDy=ts=>new Date((Date.parse(ts)||0)+3.5*3600e3).toISOString().slice(0,10);/* روز به وقت تهران */
const chgDay=ts=>{const d=chgDy(ts);return relDay(d)+'، '+dates(d).fa};
const chgNewN=()=>CG.rows?chgEvs(CG.rows).filter(g=>g.nw).length:0;
/* ردیف‌های یک ذخیره (همان لحظه، همان کاربر، همان واریزی) = یک رویداد؛ ردیف لیست («بسته:واریزی») با همان فیلد و مقدار فقط یک بار */
function chgEvs(R,seen){seen=seen==null?CG.seen:seen;const M=new Map(),out=[];
  for(const x of R||[]){const dc=String(x.doc||''),it=dc.includes(':'),eid=it?dc.split(':').pop():dc,k=x.ts+'|'+(x.user||'')+'|'+eid;let g=M.get(k);
    if(!g){g={k,ts:x.ts,user:x.user||'',eid,bid:it?dc.split(':')[0]:'',label:x.label||'',L:[],n:x.n,al:0,nw:0};M.set(k,g);out.push(g)}
    const d=g.L.find(z=>z.field===x.field&&z.old===x.old&&z.new===x.new);if(d){if(it)d.bt=1;else d.en=1}else g.L.push({field:x.field,old:x.old==null?'':String(x.old),new:x.new==null?'':String(x.new),bt:it?1:0,en:it?0:1,sp:!it&&x.field==='amount'&&!x.alert?1:0});
    if(!it&&x.label)g.label=x.label;if(x.alert&&!(!it&&x.field==='amount'&&chgSpOld(eid,x)))g.al=1;if(x.alert&&x.n>seen&&!(!it&&x.field==='amount'&&chgSpOld(eid,x)))g.nw=1;g.n=Math.max(g.n,x.n)}
  out.forEach(g=>{for(const z of g.L)if(!z.sp&&z.en&&!z.bt&&z.field==='amount'&&chgSpOld(g.eid,{ts:g.ts,old:z.old,new:z.new}))z.sp=1;g.sp=g.L.length&&g.L.every(z=>z.sp)?1:0;g.L.sort((a,b)=>(CHO.indexOf(a.field)+99)%99-(CHO.indexOf(b.field)+99)%99)});CHSP=null;return out}
/* v122.5 (صاحب اپ: «بعد از اینکه مانده تخصیص خورده باز هنوز قبلی/جدید دارد»): کم شدن مبلغ اصلی واریزی وقتی بخشی از آن به بانک دیگر رفت «ویرایش» نیست؛
   جمع واریزی همان می‌ماند. سرور این ردیف‌ها را بی‌هشدار (alert=0) ثبت می‌کند (z.sp)؛ برای ردیف‌های قدیمی‌تر: مبلغ کم شده و همان لحظه (±۱۵۰ ثانیه) بخشی از همین واریزی ساخته شده */
let CHSP=null;
function chgSpOld(eid,x){if(!(+x.new<+x.old))return false;if(!CHSP){CHSP=new Map();for(const e of entries.concat(trash||[]))if(e&&e.splitOf!=null){const t=entAt(e);if(!t)continue;const k=String(e.splitOf);(CHSP.get(k)||CHSP.set(k,[]).get(k)).push(t.getTime())}}
  const e=entries.find(z=>String(z.id)===String(eid));if(e&&e.splitOf!=null)return false;const T=CHSP.get(String(eid)),t=Date.parse(x.ts)||0;return !!(T&&T.some(v=>Math.abs(v-t)<150e3))}
/* خط یک تقسیم: کم شدن مبلغ اصلی = بخشی جدا شد؛ زیاد شدن = بخشی برگشت (ادغام) */
function chgSpH(z,g){const a=+z.old||0,b=+z.new||0,d=Math.abs(b-a);return `<div class="cgsp"><span class="cgspi">${ic('split')}</span><span class="tx"><b>تقسیم بین بانک‌ها</b><small>${b<a?fmt(d)+' تومان جدا شد و به بانک دیگر رفت':fmt(d)+' تومان از بخش دیگر برگشت'}؛ جمع واریزی همان ماند</small>${g?`<small class="cgspu">${esc(g.user||'—')}، ${esc(entDayL(chgDy(g.ts)))} ساعت <bdi>${hm(g.ts)}</bdi></small>`:''}</span><span class="cgspv"><s>${fmt(a)}</s><b>${fmt(b)}</b></span></div>`}
/* v123.9 (صاحب اپ، عکس سه کارت بزرگ «تقسیم بین بانک‌ها»: «این قسمت باید اسکرولی باشد، شسته‌رفته و قابل فهم، با رنگ‌ها بازی شود»):
   تقسیم‌ها در صفحه واریزی = یک خط زمانی فشرده که خودش اسکرول می‌خورد (تازه‌ترین بالا، سرتیتر روز)؛ هر ردیف: مبلغ بزرگ + برچسب رنگی
   «رفت به بانک دیگر» (بنفش = رنگ «تخصیص‌شده» مسیر پرداخت) یا «برگشت» (طلایی = «در لیست»)، مقصد با لوگوی بانک و وضعیتش (بخشی که همان لحظه ساخته شد،
   chgSpMatch)، و یک خط کوچک: بخش اصلی قبلی ← جدید · کاربر. سرتیتر بخش: وضعیت با رنگ (سبز = شبا و مبلغ دست‌نخورده، کهربایی = ویرایش شده) */
const CGTI={o:'<path d="M14 4h6v6"/><path d="M20 4l-8.5 8.5"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',i:'<path d="M20 4l-8.5 8.5"/><path d="M11 6.5v6h6"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>'};
const cgtIc=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${CGTI[k]}</svg>`;
/* بخشی که هر «جدا شد» ساخت: بخش همین واریزی که همان لحظه (±۱۵۰ ثانیه) ساخته شده، اول هم‌مبلغ؛ هر بخش فقط یک بار. برگشت: بخشی که همان لحظه حذف شد */
function chgSpMatch(S){const M=new Map(),used=new Set();let A=null;try{A=allocMap()}catch(_){}const all=entries.concat(trash||[]);
  for(const g of S)for(const z of g.L){if(!z.sp)continue;const a=+z.old||0,b=+z.new||0,d=Math.abs(b-a),t=Date.parse(g.ts)||0,e=entries.find(x=>String(x.id)===String(g.eid))||(trash||[]).find(x=>String(x.id)===String(g.eid)),root=String(e&&e.splitOf!=null?e.splitOf:g.eid);
    let best=null,bs=1e15;for(const p of all){if(!p||p.splitOf==null||String(p.splitOf)!==root||String(p.id)===String(g.eid)||used.has(String(p.id)+(b<a?'o':'i')))continue;
      const tt=b<a?entAt(p):(p.deletedAt?new Date(p.deletedAt):null);if(!tt||isNaN(tt))continue;const dt=Math.abs(tt.getTime()-t);if(dt>150e3)continue;if(Math.round(+p.amount||0)!==Math.round(d))continue;if(dt<bs){bs=dt;best=p}}
    if(!best){if(b<a){/* بخش بعداً پاک و ادغام شده (در سطل نیست): همان مبلغ بعدتر «برگشت» خورده */const bk=S.slice(0,S.indexOf(g)).some(h=>h.L.some(y=>y.sp&&+y.new>+y.old&&Math.round(+y.new-+y.old)===Math.round(d)&&!used.has('b'+h.k)&&used.add('b'+h.k)));if(bk)M.set(z,{live:false})}continue}used.add(String(best.id)+(b<a?'o':'i'));const live=entries.some(x=>String(x.id)===String(best.id));let src=null;if(live&&A)try{src=famSrc(best,A)}catch(_){}
    M.set(z,{p:best,live,src,ok:!!(src&&src.sent&&src.st==='ok')})}
  return M}
function chgTlRow(g,z,m){const a=+z.old||0,b=+z.new||0,d=Math.abs(b-a),o=b<a;let to='';
  if(o){if(m&&!m.live)to=`<span class="cgtw">${ic('restore')}بعداً به همین واریزی برگشت</span>`;
    else if(m&&m.src&&m.src.st!=='fail'){const st=m.ok?'واریز شد':m.src.sent?'ارسال شده':'تخصیص خورده';to=`${bankBadge((typeof bkNameBank==='function'&&bkNameBank(m.src.name))||m.src.name)||`<i class="cgtb">${ic('bank')}</i>`}<span class="cgtn">به «${esc(m.src.name)}»</span><em class="cgts${m.ok?' ok':m.src.sent?' sn':''}">${st}</em>`}
    else to=`<i class="cgtb">${ic('bank')}</i><span class="cgtn">${m?'بخش جدا · هنوز بانک ندارد':'به بخش دیگر همین واریزی'}</span>`}
  else to=`<i class="cgtb">${ic('split')}</i><span class="cgtn">${m&&m.p?'برگشت: بخش «'+fmt(+m.p.amount||d)+'» حذف و به این بخش اضافه شد':'برگشت از بخش دیگر به این بخش'}</span>`;
  return `<div class="cgtr ${o?'o':'i'}"><div class="cgtx">
    <div class="cgt1"><span class="cgtd">${cgtIc(o?'o':'i')}</span><b>${fmt(d)}</b><small>تومان</small><time>${hm(g.ts)}</time></div>
    <div class="cgt2">${to}</div>
    <div class="cgt3"><span>بخش اصلی <s>${fmt(a)}</s> ← <b>${fmt(b)}</b></span><span class="u">${ic('user')}${esc(g.user||'—')}</span></div></div></div>`}
function chgTlH(S){const M=chgSpMatch(S);let h='',d0='';for(const g of S){const d=chgDy(g.ts);if(d!==d0){d0=d;h+=`<div class="cgth"><b>${esc(relDay(d))}</b><span>${esc(dates(d).fa)}</span></div>`}for(const z of g.L)if(z.sp)h+=chgTlRow(g,z,M.get(z))}
  setTimeout(cgTlFit,0);return `<div class="cgtl"><div class="cgtls">${h}</div></div>`}
/* سایه بالا/پایین فقط وقتی واقعاً ادامه دارد */
function cgTlFit(){document.querySelectorAll('.cgtl').forEach(w=>{const s=w.firstElementChild;if(!s)return;const p=()=>{const m=s.scrollHeight>s.clientHeight+2;w.classList.toggle('sct',m&&s.scrollTop>4);w.classList.toggle('scb',m&&s.scrollTop+s.clientHeight<s.scrollHeight-4)};if(!s._cgt){s._cgt=1;s.addEventListener('scroll',p,{passive:true})}p()})}
/* ---------- نمایش مقدارها ---------- */
const chgDig=v=>toEn(String(v||'')).replace(/[\s-]/g,'').replace(/^IR/i,'');
function chgMark(s,o){if(!o||o.length!==s.length)return esc(s);{let k=0;for(let i=0;i<s.length;i++)if(s[i]!==o[i])k++;if(k>8)return esc(s)}/* شبای کاملاً تازه: بی‌رنگ؛ فقط چند رقم عوض‌شده رنگ می‌گیرد */let h='',on=0;for(let i=0;i<s.length;i++){const d=s[i]!==' '&&s[i]!==o[i];if(d&&!on){h+='<u>';on=1}else if(!d&&on){h+='</u>';on=0}h+=esc(s[i])}return h+(on?'</u>':'')}
function chgVal(f,v,o,nw,feed){if(v===''||v==null)return `<i class="cgx">${nw?'پاک شد':'نداشت'}</i>`;
  if(f==='iban'){const d=chgDig(v),ib='IR'+d,bk=ibanBank(ib),sp=feed&&!/^\d{24}$/.test(d)?ib:ibanSp(ib),so=o?ibanSp('IR'+chgDig(o)):'';return `<span class="cgib"><bdi dir="ltr">${nw||feed?chgMark(sp,so):esc(sp)}</bdi><small>${bankBadge(bk)||''}${bk?'بانک '+esc(bk):'بانک نامشخص'}</small></span>`}
  if(f==='card'){const g=s=>toEn(String(s||'')).replace(/\D/g,'').replace(/(\d{4})(?=\d)/g,'$1 '),sp=g(v),bk=typeof bankOfCard==='function'?bankOfCard(String(v).replace(/\D/g,'')):'';return `<span class="cgib"><bdi dir="ltr">${nw||feed?chgMark(sp,g(o)):esc(sp)}</bdi>${bk?`<small>${bankBadge(bk)||''}بانک ${esc(bk)}</small>`:''}</span>`}
  if(f==='amount'){const a=+v||0,b=+o||0,df=a-b;return `<span class="cgam"><b>${fmt(a)}</b><i>تومان</i>${!feed&&nw&&o!==''&&o!=null&&df?`<em class="${df>0?'up':'dn'}">${fmt(Math.abs(df))} ${df>0?'بیشتر':'کمتر'}</em>`:''}</span>`}
  if(/^(phone|nid|hnid)$/.test(f))return `<bdi dir="ltr">${esc(toFa(v))}</bdi>`;return esc(v)}
const chgEMap=()=>{const M=new Map();for(const e of entries)M.set(String(e.id),e);return M};
const chgCuOf=e=>{const id=e?mgCu(e):null;return id==null||id===''?null:custs.find(c=>String(c.id)===String(id)&&!c.del)||null};
// v135.0 خواسته صاحب اپ، تفکیک ویرایش از تقسیم و نمایش اختلاف همان لحظه، مستقل از مانده فعلی
function chgFieldH(z){
  const money=z.field==='amount',delta=money&&z.old!==''&&z.new!==''?Number(z.new)-Number(z.old):0;
  const title=z.sp?'تقسیم بین بانک‌ها':(CHF[z.field]||esc(z.field))+(z.new===''?' حذف شد':z.old===''?' اضافه شد':' تغییر کرد');
  const digits=/^(iban|card)$/.test(z.field),old=chgDig(z.old),now=chgDig(z.new);
  const changed=digits&&old&&old.length===now.length?[...old].filter((d,i)=>d!==now[i]).length:0;
  const diff=delta?`<strong>${ic(delta>0?'arU':'arD')}${z.sp?(delta>0?'برگشت':'جداسازی'):(delta>0?'افزایش':'کاهش')} ${fmt(Math.abs(delta))} تومان</strong>`:changed?`<strong>${toFa(changed)} رقم متفاوت</strong>`:'';
  const value=n=>`<div class="cgside ${n?'after':'before'}"><span>${n?'بعد':'قبل'}</span><div>${chgVal(z.field,n?z.new:z.old,n?z.old:z.new,n,true)}</div></div>`;
  return `<section class="cgdiff ${digits?'num':''}"><div class="cgwhat"><b>${ic(z.sp?'split':CHI[z.field]||'edit')}${title}</b>${diff}</div>
    ${z.sp?'<small>فقط سهم بخش اصلی تغییر کرد. جمع واریزی ثابت ماند.</small>':z.bt?`<small>${z.en?'در واریزی و لیست واریز':'در لیست واریز'}</small>`:''}
    ${value(0)}${value(1)}</section>`
}
/* کارت یک رویداد. o.noEnt = همان صفحه واریزی؛ o.day = روز هم کنار ساعت */
function chgCard(g,EM,o){o=o||{};const e=EM.get(String(g.eid)),r=e&&e.splitOf!=null?EM.get(String(e.splitOf)):null,c=chgCuOf(r||e),nm=(e&&(fullName(e)||e.name))||g.label||'—',lst=g.L.every(z=>!z.en);
  const sub=o.feed?(e?[r?'بخشی از واریزی':'',g.L.some(z=>z.field==='amount')?'':'مبلغ فعلی '+fmt(+e.amount||0)+' تومان'].filter(Boolean).join(' · '):'واریزی حذف یا ادغام شده'):e?[fmt(+e.amount||0)+' تومان',(typeof payLab==='function'&&payLab(PD(e)))||dates(PD(e)).fa,r?'بخشی از واریزی':''].filter(Boolean).join(' · '):'واریزی دیگر نیست (حذف یا ادغام شده)';
  return `<div class="cge${g.nw?' nw':g.al?' al':''}"><div class="cgeh"><span class="cgea" style="--h:${(String(nm).split('').reduce((s,ch)=>s+ch.charCodeAt(0),0)*37)%360}">${esc(userInit(nm))}</span><span class="tx"><b>${esc(nm)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>${o.feed?`<time>${ic('clock')}<bdi>${hm(g.ts)}</bdi></time>`:''}${g.nw?'<em class="cgnw">تازه</em>':lst?'<em class="cgls">لیست واریز</em>':''}</div>
  <div class="cgel">${g.L.map(z=>o.feed?chgFieldH(z):z.sp?chgSpH(z):`<div class="cgf f-${z.field}"><div class="cgfh"><span class="cgfi">${ic(CHI[z.field]||'edit')}</span><b>${CHF[z.field]||esc(z.field)}</b>${z.bt&&z.en?'<small>در واریزی و لیست واریز</small>':z.bt?'<small>در لیست واریز</small>':''}</div>
    <div class="cgfv"><div class="o"><small>قبلی</small><div>${chgVal(z.field,z.old,z.new,0)}</div></div><div class="n"><small>جدید</small><div>${chgVal(z.field,z.new,z.old,1)}</div></div></div></div>`).join('')}</div>
  <div class="cgef"><span class="cgu">${o.feed?`${ic('edit')}ویرایشگر <b>${esc(g.user||'—')}</b>`:`<i>${esc(userInit(g.user||'؟'))}</i><span><b>${esc(g.user||'—')}</b><small>${o.day?esc(chgDay(g.ts))+' · ':''}ساعت <bdi>${hm(g.ts)}</bdi></small></span>`}</span>
    <span class="cgeb">${e&&!o.noEnt?`<button type="button" class="cgbt" data-act="chgEnt" data-id="${esc(String((r||e).id))}">${ic('eye')}<span>واریزی</span></button>`:''}${c&&!o.noCu?`<button type="button" class="cgbt cu" data-act="chgCu" data-id="${c.id}">${ic('user')}<span>${esc(cuName(c))}</span></button>`:''}</span></div></div>`}
/* ---------- صفحه ---------- */
async function chgLoad(more){if(CG.ld)return;CG.ld=1;CG.err='';const mn=more&&CG.rows&&CG.rows.length?CG.rows[CG.rows.length-1].n:0;
  try{const r=await api('/api/changes?limit=300'+(mn?'&before='+mn:''));const R=r.rows||[];CG.rows=mn?[...(CG.rows||[]),...R]:R;CG.more=!!r.more;CG.seen=+r.seen||0}catch(e){CG.err=e.message||'خطا';if(!CG.rows)CG.rows=null}
  CG.ld=0;if(cur==='chg'){const v=$('view'),y=v?v.scrollTop:0;render();if(v&&more)v.scrollTop=y}}
function chgHit(g,EM){const q=CG.q.trim();if(!q)return true;const qn=nzName(toEn(q)),qd=toEn(q).replace(/\D/g,'');const e=EM.get(String(g.eid)),c=chgCuOf(e);
  if(nzName(g.label+' '+g.user+' '+(e?(e.name||'')+' '+(e.holder||''):'')+' '+(c?cuName(c):'')+' '+g.L.filter(z=>!/^(iban|card|amount|phone|nid)$/.test(z.field)).map(z=>z.old+' '+z.new).join(' ')).includes(qn))return true;return qd.length>=3&&g.L.some(z=>(chgDig(z.old)+' '+chgDig(z.new)).includes(qd))}
// v135.0 خواسته صاحب اپ، فیلترهای تاریخچه و شمارش ویرایش‌ها در بازه انتخابی به وقت تهران
function chgFeedH(){
  const EM=chgEMap(),A=chgEvs(CG.rows),t=todayISO(),week=new Date(Date.parse(t)-6*864e5).toISOString().slice(0,10);
  const hits=A.filter(g=>chgHit(g,EM)),D=[['all','همهٔ روزها','clock',()=>true],['today','امروز','cal',g=>chgDy(g.ts)===t],['week','۷ روز اخیر','pickDateOff',g=>chgDy(g.ts)>=week&&chgDy(g.ts)<=t]];
  const B=hits.filter(D.find(d=>d[0]===CG.period)[3]),L=B.filter((CHFL[CG.f]||CHFL.all)[1]);
  const icons={all:'list',nw:'bell',ib:'bank',am:'coin',sp:'split',ot:'more'};
  const btn=(k,l,i,n,period)=>`<button type="button" class="cgcf" data-act="chgF" data-${period?'period':'f'}="${k}" aria-pressed="${(period?CG.period:CG.f)===k}">${ic(i)}<b>${toFa(n)}</b><span>${l}</span></button>`;
  const datesH=D.map(([k,l,i,f])=>btn(k,l,i,hits.filter(f).length,true)).join('');
  const cats=Object.entries(CHFL).map(([k,[l,f]])=>btn(k,k==='sp'?'تقسیم بانکی':l,icons[k],B.filter(f).length)).join('');
  const more=CG.more?`<button type="button" class="cgmore" data-act="chgMore"${CG.ld?' disabled':''}>${ic('clock')}<span>${CG.ld?'در حال دریافت…':'تغییرهای قدیمی‌تر'}</span></button>`:'';
  return `<div class="cgdates">${datesH}</div><div class="cgc">${cats}</div><div id="cgL">${chgListH(A,L,EM)}${CG.err?`<div class="msg bad">${esc(CG.err)}</div>`:''}${more}</div>`
}
function chgListH(A,L,EM){
  if(!A.length)return `<div class="cgn">${ic('check')}<b>هنوز تغییری ثبت نشده</b><small>هر تغییری که بعد از ثبت واریزی روی شبا، کارت، صاحب حساب یا مبلغ زده شود این‌جا می‌آید.</small></div>`;
  if(!L.length)return `<div class="cgn">${ic('search')}<b>چیزی پیدا نشد</b><small>${CG.q?'نام، کاربر یا چند رقم از شبا را بنویسید':'در این دسته تغییری نیست'}</small></div>`;
  const days=new Map();for(const g of L){const d=chgDy(g.ts);if(!days.has(d))days.set(d,[]);days.get(d).push(g)}
  return [...days].map(([d,list])=>`<div class="cgd">${ic('cal')}<b>${esc(relDay(d))}</b><span>${esc(dates(d).fa)}</span><small>${toFa(list.length)} تغییر</small></div>${list.map(g=>chgCard(g,EM,{feed:true})).join('')}`).join('')
}
function vChg(){if(!can('chg'))return '<div class="card empty"><b>دسترسی «تغییرات شبا و مبلغ» برای حساب شما فعال نیست</b></div>';if(PARENT.ent==='chg')PARENT.ent='home';if(PARENT.cust==='chg')PARENT.cust='custs';
  if(!CG.rows){if(!CG.ld&&!CG.err)setTimeout(()=>chgLoad(),0);return `<div class="cg">${CG.err?`<div class="msg bad">${esc(CG.err)}</div><button type="button" class="cgmore" data-act="chgRe">${ic('refresh')}<span>دوباره</span></button>`:'<div class="cgn ld"><b>در حال دریافت تغییرها…</b></div>'}</div>`}
  return `<div class="cg"><div class="fsearch cgs">${ic('search')}<input id="cgQ" type="search" aria-label="جست‌وجوی تغییرها" placeholder="نام، ویرایشگر، مبلغ، شبا یا کارت" value="${esc(CG.q)}" autocomplete="off" enterkeyhint="search"></div>
    <div id="cgFeed">${chgFeedH()}</div></div>`}
const aChg=()=>'';
function chgRefresh(){const L=$('cgFeed');if(L)L.innerHTML=chgFeedH()}
function bindChg(){const Q=$('cgQ');if(Q)Q.oninput=()=>{CG.q=Q.value;chgRefresh()}}
ACT.chgOpen=()=>{meRet=null;CG.rows=null;go('chg')};
ACT.chgRe=()=>{CG.rows=null;CG.err='';render()};
ACT.chgMore=()=>chgLoad(1);
ACT.chgF=d=>{if(d.period)CG.period=d.period;else CG.f=d.f||'all';chgRefresh()};
ACT.chgSeen=async()=>{const mx=(CG.rows||[]).reduce((m,x)=>Math.max(m,x.n),0);try{await api('/api/changes/seen',{n:mx});CG.seen=Math.max(CG.seen,mx);if(CG.f==='nw'&&!chgNewN())CG.f='all';chgNote(0);if(cur==='chg')render();toast('تغییرها دیده شد ✓')}catch(e){toast(e.message,true)}};
ACT.chgEnt=d=>{const f=cur;closeSheet();ACT.openEnt({id:isNaN(+d.id)?d.id:+d.id});if(cur==='ent'&&f==='chg')PARENT.ent='chg'};
ACT.chgCu=d=>{const f=cur;closeSheet();ACT.cuOpen({id:d.id});if(cur==='cust'&&f==='chg')PARENT.cust='chg'};
/* ---------- سابقه در صفحه واریزی و حساب مشتری (بارگیری با شناسه‌ها؛ یک دقیقه نگه داشته می‌شود) ---------- */
const CGX=new Map();
function chgFetch(ids,slot,draw){const k=ids.join(','),o=CGX.get(k);if(o&&Date.now()-o.t<60e3)return o.rows;if(!o||!o.ld){CGX.set(k,{t:o?o.t:0,rows:o?o.rows:null,ld:1});
    api('/api/changes?limit=300&docs='+encodeURIComponent(k)).then(r=>{CGX.set(k,{t:Date.now(),rows:r.rows||[],seen:+r.seen||0});const S=$(slot);if(S)S.outerHTML=draw()}).catch(()=>{CGX.set(k,{t:Date.now(),rows:[]});const S=$(slot);if(S)S.outerHTML=draw()})}
  return o?o.rows:null}
function chgEntH(x){if(!can('chg')||!x)return '';let F;try{F=famOf(x).map(r=>String(r.id))}catch(_){F=[]}const ids=[...new Set([String(x.id),...F])].slice(0,60);
  const hd=(cls,st,sub)=>`<div class="cgeh2"><span class="cgehi">${ic('clock')}</span><span class="tx"><b>سابقه تغییر بعد از ثبت</b><span class="cgsr">${st}<small>${sub}</small></span></span></div>`;
  const draw=()=>{const R=chgFetch(ids,'cgEnt',draw);if(R==null)return `<div class="esec cgsec cgs2" id="cgEnt">${hd('','','در حال دریافت…')}</div>`;
    const A0=chgEvs(R,1e15),EM=chgEMap(),A=A0.filter(g=>!g.sp),S=A0.filter(g=>g.sp),nS=S.reduce((n,g)=>n+g.L.filter(z=>z.sp).length,0);
    const st=A.length?`<em class="cgst w">${ic('edit')}${toFa(String(A.length))} ویرایش</em>`:`<em class="cgst ok">${ic('check')}شبا و مبلغ دست‌نخورده</em>`;
    const sub=A.length?'قبلی خط‌خورده، جدید پررنگ':nS?'فقط بین بانک‌ها تقسیم شد':'بعد از ثبت عوض نشده';
    const tl=nS?`<div class="cgtt"><b>${ic('split')}تقسیم بین بانک‌ها</b><span>${toFa(String(nS))} بار · جمع واریزی همان ماند</span></div>${chgTlH(S)}`:'';
    return `<div class="esec cgsec cgs2${A.length?'':' z'}" id="cgEnt">${hd('',st,sub)}${A.length?`<div class="cgin">${A.map(g=>chgCard(g,EM,{noEnt:1,day:1,noCu:1})).join('')}</div>`:''}${tl}</div>`};
  return draw()}
/* پنجره حساب‌های بانکی مشتری: شباهایی که دیگر روی هیچ واریزی این حساب نیست (قبلی) + سابقه تغییرها */
function chgCuH(c){if(!can('chg')||!c)return '';const ids=entries.filter(e=>!e.del&&String(mgCu(e))===String(c.id)).map(e=>String(e.id)).slice(-300);if(!ids.length)return '';
  const draw=()=>{const R=chgFetch(ids,'cgCu',draw);if(R==null)return `<div class="cib2 cgsec" id="cgCu"><b>شباهای قبلی و سابقه تغییر</b><small class="cgss">در حال دریافت…</small></div>`;
    const A=chgEvs(R,1e15).filter(g=>!g.sp),EM=chgEMap(),now=new Set(cuIbL(c).map(o=>o.d)),old=new Map();
    for(const g of A.slice().reverse())for(const z of g.L)if(z.field==='iban'&&z.old){const d=ibD(z.old);if(d.length>=20&&!now.has(d)&&!old.has(d))old.set(d,{d,g,to:z.new})}
    if(!A.length)return `<div class="cib2 cgsec z" id="cgCu"><b>شباهای قبلی و سابقه تغییر</b><small class="cgss">${ic('check')} شبا و مبلغ واریزی‌های این حساب بعد از ثبت عوض نشده</small></div>`;
    return `<div class="cib2 cgsec" id="cgCu"><b>شباهای قبلی و سابقه تغییر</b><small class="cgss">${toFa(String(A.length))} ویرایش روی واریزی‌های این حساب</small>
      ${old.size?`<div class="cgold">${[...old.values()].map(o=>{const ib='IR'+o.d,bk=ibanBank(ib);return `<div class="cgoi">${bankBadge(bk)||`<i class="c6ibx">${ic('bank')}</i>`}<span><bdi dir="ltr">${esc(ibanSp(ib))}</bdi><small>شبای قبلی · ${bk?'بانک '+esc(bk)+' · ':''}عوض شد ${esc(chgDay(o.g.ts))} توسط ${esc(o.g.user||'—')}${o.to?' به …'+toFa(chgDig(o.to).slice(-4)):''}</small></span></div>`}).join('')}</div>`:''}
      <div class="cgin">${A.slice(0,30).map(g=>chgCard(g,EM,{day:1,noCu:1})).join('')}</div>${A.length>30?`<small class="cgss">${toFa(String(A.length-30))} ویرایش قدیمی‌تر در صفحه «تغییرات شبا و مبلغ»</small>`:''}</div>`};
  return draw()}
/* صفحه حساب مشتری: یک ردیف باریک «حساب‌های بانکی» (شبای تازه‌ترین، تعداد) → همان پنجره cuIbs با شباهای قبلی و سابقه تغییر */
// v132.3 خواسته صاحب اپ، دسترسی به جستجوی سابقهٔ شبا از حساب همین مشتری
function cuIbBtn(c){const L=cibHistory(c);if(!L.length)return '';const o=L[0],bk=ibBk(o);
  return `<button type="button" class="cuibb" data-act="cuIbs" data-id="${c.id}">${bankBadge(bk)||`<i class="c6ibx">${ic('bank')}</i>`}<span class="tx"><b>حساب‌های بانکی و سابقه شبا</b><small>${esc([bk?'بانک '+bk:'',ibTail(o),ibHold(o,c)].filter(Boolean).join(' · '))}${L.length>1?' · +'+toFa(String(L.length-1))+' حساب':''}</small></span>${ic('back').replace('class="i"','class="i flip"')}</button>`}
