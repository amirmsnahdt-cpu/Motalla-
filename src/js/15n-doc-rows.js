/* ============ v61.61 (خواسته صاحب اپ) ============
   ۱) ردیف‌های سند: یک بار زدن = جزئیات زیر ردیف با حرکت باز/بسته؛ دو بار زدن = ویرایش (d6Tap، حالت باز در D6OP).
   ۲) مانده قبلی یک واحد در دریافت/پرداخت: تومان و طلا با هم، و هر مانده دیگر (دلار، سکه…) با «+».
      ذخیره همان ساختار قبلی است (pay m:'prev' و xr با cat 'مانده قبلی' و pul) با کلید گروه مشترک pv؛
      در فهرست ردیف‌ها یک ردیف دیده می‌شود و با هم ویرایش/حذف می‌شوند. حساب‌ها هیچ تغییری نمی‌کنند.
   ۳) جدول مانده‌های پایین (v61.63): همه مانده‌ها همیشه زیر هم — مبلغ، طلا، بعد دلار و سکه. */
// v133.8 خواسته صاحب اپ، مشخصات ثبت هر ردیف مستقل از آخرین ویرایش یا تأیید حواله است.
function rowOrigin(o){
  return o&&o.pat?{pat:o.pat,pby:o.pby}:o?{_ld:1,...(o.pby?{pby:o.pby}:{})}:{};
}
function stampDocRows(d){
  if(!d)return;
  for(const rows of [d.items,d.xr,d.pays])for(const o of rows||[])pyStamp(o);
}
// v133.8 خواسته صاحب اپ، باز کردن پیش‌نویس با نسخهٔ تازه، نام کاربر فعلی را به ردیف قدیمی نمی‌دهد.
function rowDraftRestore(d){
  if(d.rowLog)return;
  const unchanged=d.sig0&&d.sig0===svSig();
  for(const rows of [d.items,d.xr,d.pays])for(const o of rows||[])if(o&&!o.pat)o._ld=1;
  d.rowLog=1;
  if(unchanged)d.sig0=svSig();
}
function rowDraftDoc(c){
  return rowDocOrigin(c,sv.edit&&c?.txs?.find(t=>String(t.id)===String(sv.edit.tx)));
}
function rowDocOrigin(c,t){
  if(!t||t.draft)return null;
  return {pat:txAt(t).a,pby:txBy(c,t).a};
}
function rowCredit(row,doc){
  const has=row?.pby||row?.pat,origin=has?row:doc;
  const by=origin?.pby||'',at=origin?.pat,tm=at&&txHm(at),day=tm?pyAtD(origin):'';
  if(!by&&!tm)return `<span class="drCredit empty">${ic('user')} مشخصات ثبت ردیف موجود نیست</span>`;
  const label=has?'ثبت ردیف':'ثبت سند';
  return `<span class="drCredit" aria-label="${label}"><span class="drWho">${ic('user')}${has?'':`<small>${label}</small>`}<b>${esc(by||'نامشخص')}</b></span>
    <span class="drTime">${tm?`${ic('cal')}${day}<bdi>${ic('clock')}${tm}</bdi>`:'زمان نامشخص'}</span></span>`;
}
const rowPrev=(group,d)=>d.pays?.[group.p[0]]||d.xr?.[group.x[0]];
// v133.8 خواسته صاحب اپ، دکمهٔ مشترک آیکونی با نام قابل خواندن برای صفحه‌خوان و راهنمای اشاره‌گر.
function rowTool(act,icon,label,attrs='',tone=''){
  return `<button type="button" class="depbb drTool ${tone}" data-act="${act}" ${attrs} title="${esc(label)}" aria-label="${esc(label)}">${ic(IC[icon]?icon:'inv')}</button>`;
}
IC.drScale='<path d="M4 20h16l-2-9H6zM3 5q9 5 18 0M12 8v3"/><circle cx="12" cy="15.5" r="2"/>';
IC.drPercent='<path d="M5 19 19 5"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>';
IC.drLab='<path d="M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8"/>';
IC.drNumber='<path d="M10 3 6 21M18 3l-4 18M4 9h17M3 15h17"/>';
IC.drAssay='<path d="m3 9 5-5h8l5 5-9 12zM3 9h18M12 21 9 9l3-5 3 5-3 12"/>';
IC.drTrend='<path d="M3 18h18M4 14l5-5 4 3 7-8m-6 0h6v6"/>';
function rowSpecIcon(label){
  const k=/وزن|گرم/.test(label)&&!/(فی|قیمت|بها|تمام‌شده)/.test(label)?'drScale':
    /عیار/.test(label)?'drAssay':/آزمایشگاه/.test(label)?'drLab':/پیگیری|تعداد|انگ|شماره|کد/.test(label)?'drNumber':
    /سود|اجرت|مالیات|درصد|تخفیف/.test(label)?'drPercent':/مظنه|قیمت|فی |بها|تمام‌شده/.test(label)?'drTrend':
    /مبلغ|مقدار|تومان|مانده|کل واریزی|جمع /.test(label)?'cash':/تاریخ|روز/.test(label)?'cal':/ساعت|زمان/.test(label)?'clock':
    /صاحب|مشتری|فروشنده|به نام|دریافت از|واریز به|پرداخت‌کننده|ثبت‌کننده/.test(label)?'user':/بانک|حساب|شبا|منبع/.test(label)?'bank':
    /کارت/.test(label)?'card':/سند|فاکتور/.test(label)?'inv':/روش|تشخیص|حواله/.test(label)?'swap':
    /شرح|علت|یادداشت|توضیح|ویرایش/.test(label)?'edit':/وضعیت|تأیید|تسویه/.test(label)?'check':/طلا|سکه/.test(label)?'coin':'tag';
  return ic(IC[k]?k:'inv');
}

const D6OP=new Set();let D6T={k:'',t:0};
ACT.d6Tap=(d,e)=>{const b=e&&e.target&&e.target.closest('.d6rb'),r=b&&b.closest('.d6r');if(!r)return;const k=d.key||'',now=Date.now();
  /* دو بار زدن پشت هم روی همان ردیف = ویرایش (باز/بسته شدن زدن اول برمی‌گردد) */
  if(d.a&&ACT[d.a]&&D6T.k===k&&now-D6T.t<380){D6T={k:'',t:0};d6Set(r,k,!r.classList.contains('op'));ACT[d.a](d);return}
  D6T={k,t:now};d6Set(r,k,!r.classList.contains('op'))};
function d6Set(r,k,on){r.classList.toggle('op',on);const b=r.querySelector('.drOpen');if(b)b.setAttribute('aria-expanded',on?'true':'false');if(k){if(on)D6OP.add(k);else D6OP.delete(k)}
  if(on&&!RM()){const x=r.querySelector('.d8xi');if(x&&x.animate)x.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.9,.25,1)'});
    setTimeout(()=>{if(!r.isConnected)return;const R=r.getBoundingClientRect(),A=$('act'),bot=(A&&A.offsetHeight?A.getBoundingClientRect().top:innerHeight)-8;if(R.bottom>bot)scrollBy({top:Math.min(R.bottom-bot,R.top-80),behavior:'smooth'})},320)}}

/* ----- مانده قبلی (یک واحد) ----- */
function pvGroups(pays,xr){const M=new Map(),sp=new Set(),sx=new Set(),G=id=>{if(!M.has(id))M.set(id,{id,p:[],x:[],dir:''});return M.get(id)};
  (pays||[]).forEach((p,i)=>{if(p&&p.pv&&p.m==='prev'){const g=G(String(p.pv));g.p.push(i);sp.add(i);if(!g.dir)g.dir=pAmt(p)<0?'out':'in'}});
  (xr||[]).forEach((x,i)=>{if(x&&x.pv&&x.cat==='مانده قبلی'){const g=G(String(x.pv));g.x.push(i);sx.add(i);if(!g.dir)g.dir=x.t==='out'?'out':'in'}});
  return {L:[...M.values()],sp,sx}}
/* v61.62: مثل بقیه ردیف‌ها کنار نام فقط مبلغ و طلا (اگر هیچ‌کدام نبود، اولین مانده دیگر)؛ بقیه در جزئیات */
const pvEffs=(G,pays,xr,eOf)=>{const E=[...G.p.map(i=>[pAmt(pays[i]),'r']),...G.x.map(i=>xr[i]).map(x=>[eOf(x),x.a==='gold'?'g':x.a])].filter(z=>z[0]).sort((a,b)=>balRk(a[1])-balRk(b[1])),M=E.filter(z=>z[1]==='r'||z[1]==='g');return (M.length?M:E.slice(0,1)).map(z=>d6Eff(z[0],z[1])).join('')};
/* جزئیات ردیف مانده قبلی (مثل بقیه ردیف‌ها): مبلغ، طلا، و هر مانده دیگر */
function pvSub(G,pays,xr){const L=[],ds=pvDs(G,pays,xr);G.p.forEach(i=>{const v=Math.abs(pAmt(pays[i]));if(v)L.push('مبلغ: '+fmt(v)+' تومان')});
  G.x.map(i=>xr[i]).sort((a,b)=>balRk(a.a==='gold'?'g':a.a)-balRk(b.a==='gold'?'g':b.a)).forEach(x=>{if(x.a==='gold'){const w=parseFloat(x.w)||0;if(w)L.push('طلا: '+wFmt(w)+' گرم')}else{const q=parseFloat(x.q)||0;if(q)L.push(esc((XA[x.a]||{t:x.a}).t)+': '+qFmt(q)+' '+esc((XA[x.a]||{}).u||''))}});if(ds)L.push('شرح: '+esc(ds));return L.join(' · ')}
/* v98.6 شرح مانده قبلی روی اولین ردیف گروه نگه داشته می‌شود (مثل عکس‌ها) */
const pvDs=(G,pays,xr)=>{const o=[...G.p.map(i=>pays[i]),...G.x.map(i=>xr[i])].find(z=>z&&z.ds);return o?o.ds:''};
/* عکس‌های مانده قبلی روی اولین ردیف گروهش نگه داشته می‌شود */
const pvPh=(G,pays,xr)=>[...G.p.map(i=>pays[i]),...G.x.map(i=>xr[i])].reduce((K,o)=>K.concat(o?xrPh(o):[]),[]);
const pvHas=p=>!!(+p.r||parseFloat(p.g)||(p.xs||[]).some(z=>parseFloat(z.v)));
/* v61.62: ورود مانده قبلی با همان پله‌ها (stHTML، stSteps کلید pv): مبلغ · طلا · مانده‌های اضافه · «+ مانده دیگر» */
// v135.1 خواسته صاحب اپ، جای ردیف به‌تنهایی برای ویرایش یا حذف کافی نیست.
// تصویر ردیف فقط داخل فرم پیش‌نویس است، در سند ثبت‌شده ذخیره نمی‌شود.
// پاسخ دیررس دوربین، اسکن و انیمیشن به فرم تازه منتقل نشود.
function docFormGuard(){
  const doc=sv,a=doc?.qa,x=a?.x,p=a?.p,d=a?.d,cu=doc?.cuId;
  return ()=>cur==='sell'&&!!a&&sv===doc&&sv.cuId===cu&&sv.qa===a&&a.x===x&&a.p===p&&a.d===d
}
function docRows(kind){return kind==='it'?sv.items:kind==='xr'?sv.xr:kind==='py'?sv.pays:null}
function docRowSource(kind,i){
  if(kind==='pv'){
    const p=sv.pays.filter(z=>z.m==='prev'&&String(z.pv)===i),x=sv.xr.filter(z=>z.cat==='مانده قبلی'&&String(z.pv)===i);
    return p.length||x.length?JSON.stringify([p,x]):''
  }
  return Number.isInteger(i)&&i>=0?JSON.stringify(docRows(kind)?.[i]):''
}
// نام و نوع انتخابی فقط در مسیر انتخاب صریح کاربر عوض می‌شوند.
function docChoice(a){
  const x=a.x,p=a.p;
  if(a.pv)return JSON.stringify(['pv',a.pv.dir,a.pv.gid]);
  if(p)return JSON.stringify(['py',p.m==='dep'?'cust':p.m,p.dir,p.k]);
  if(x)return JSON.stringify(['xr',x.t,x.a,x.nt,x.cat,!!x.sw,!!x.hv,!!x.pul,!!x.pz]);
  return a.k?JSON.stringify(['it',a.k,!!a.ab,!!a.pz]):''
}
function docRowPin(kind,i){
  if(i==null||i==='')return;
  stampDocRows(sv);
  sv.qa.editRow={kind,i,source:docRowSource(kind,i)}
}
function docRowOK(kind,form){
  const a=sv.qa,pin=a.editRow,i=kind==='pv'?form.gid:form.i;
  if((!a.choice||a.choice===docChoice(a))&&[a.k,a.x,a.p,a.pv].filter(Boolean).length===1&&(kind==='it'?a.k&&form===a:form===(kind==='pv'?a.pv:kind==='py'?a.p:a.x))){
    if(!pin&&(i==null||kind==='pv'&&!i))return true;
    if(pin&&pin.kind===kind&&pin.i===i&&pin.source&&pin.source===docRowSource(kind,i))return true
  }
  toast('ردیف تغییر کرده است. ویرایش را ببندید و ردیف را دوباره باز کنید',true);return false
}
// v136.4 خواسته صاحب اپ، در ویرایش سند ثبت‌شده حذف کالا فقط با تأیید همان ردیف.
const docTradeRow=(kind,row)=>!!row&&(kind==='it'||kind==='xr'&&['buy','sell'].includes(row.t));
// v137.1 خواسته صاحب اپ، مجوز ویرایش یا حذف عمومی جای مجوز مدیر برای حذف خرید را نمی‌گیرد.
function purchaseRows(t){return Array.isArray(t?.xr)?t.xr.filter(x=>x?.t==='buy'):[]}
function hasPurchase(t){return !!t&&!t.del&&!t.draft&&(t.type==='buy'||t.type==='inv'&&purchaseRows(t).length>0)}
function purchaseLost(before,after,posted=false){
 if(!after||after.del||after.draft||after.lk||after.bl||after.pd||after.bd)return true;
 if(before.type==='buy')return after.type!=='buy'||before.amount>0&&!(after.amount>0);
 const old=purchaseRows(before),rows=purchaseRows(after);
 if(rows.length<old.length||posted&&after.type!=='inv')return true;
 if(posted&&rows.filter(x=>x.amount>0&&!x.del).length<old.filter(x=>x.amount>0).length)return true;
 const count=new Map();
 for(const x of rows)if(x.pat&&!x.del){
   const key=JSON.stringify([x.pat,x.pby||'']);count.set(key,(count.get(key)||0)+1)
 }
 for(const x of old)if(x.pat){
   const key=JSON.stringify([x.pat,x.pby||'']);if(!count.get(key))return true;
   count.set(key,count.get(key)-1)
 }
 return false
}

const purchaseMsg='حذف خرید فقط برای مدیر مجاز است';
const buyLocked=t=>!isAdmin()&&hasPurchase(t);
const buyRowLocked=(kind,i)=>kind==='xr'&&!isAdmin()&&sv?.xr?.[i]?.t==='buy';
function docRemoveChecked(kind,i,remove){
  if(buyRowLocked(kind,i))return toast(purchaseMsg,true);
  const row=docRows(kind)?.[i];
  if(!row)return;
  if(!sv.edit||!docTradeRow(kind,row))return remove();
  const current=docFormGuard(),tx=sv.edit.tx,source=docRowSource(kind,i);
  const title=kind==='it'?row.k:row.cat||XA[row.a]?.t||'کالا';
  askConfirm('ردیف «'+title+'» از سند '+toFa(sv.edit.no)+' حذف شود؟','حذف ردیف',()=>{
    if(buyRowLocked(kind,i)||!current()||sv.edit?.tx!==tx||docRows(kind)?.[i]!==row||docRowSource(kind,i)!==source||
        !svCu()||svConflict(svCu())||!can('docEd')){
      toast('ردیف حذف نشد. سند را دوباره بررسی کنید',true);return
    }
    remove()
  })
}
function docRowRemove(kind,form){
  if(!form||form.i==null||!docRowOK(kind,form))return;
  const doc=sv,i=form.i;
  docRemoveChecked(kind,i,()=>{
    if(!docRowOK(kind,form))return;
    const [row]=docRows(kind).splice(i,1);qaDone();
    docRowUndo(doc,kind,i,row)
  })
}
function docRowUndo(doc,kind,i,row){
  toast(kind==='it'?'«'+row.k+'» از سند حذف شد':'ردیف حذف شد','','بازگردانی',()=>{
    if(sv!==doc||cur!=='sell')return;
    if(kind==='dc'){if(sv.disc)return;sv.disc=row}
    else docRows(kind).splice(i,0,row);
    svKeep();svRe()
  })
}
function pvStart(p){qaRead();const d=p.gid?p.dir:sv.qa.d||p.dir;sv.qa={...qaBlank(),d,pv:{dir:p.dir,r:p.r||'',g:p.g||'',xs:p.xs||[],gid:p.gid||'',ds:p.ds||'',...(p.imgs&&p.imgs.length?{imgs:p.imgs,img:p.imgs[0]}:{})},st:0,stMax:p.gid?1+(p.xs||[]).length:0};docRowPin('pv',p.gid);svKeep();stRe();
  const q=$('qa');if(q&&p.gid)q.scrollIntoView({behavior:'smooth',block:'center'})}
ACT.svPvEdit=d=>{const id=String(d.i),G=pvGroups(sv.pays,sv.xr||[]).L.find(z=>z.id===id);if(!G)return;const p={dir:G.dir,gid:id,r:'',g:'',xs:[]};
  if(G.p.some(i=>pyTagK(sv.pays[i])!==G.dir)||G.x.some(i=>sv.xr[i].t!==G.dir))return toast('جهت ردیف‌های مانده قبلی یکسان نیست. سند را بررسی کنید',true);
  G.p.forEach(i=>{p.r=String((+p.r||0)+Math.abs(pAmt(sv.pays[i])))});
  G.x.forEach(i=>{const x=sv.xr[i];if(x.a==='gold')p.g=String(Math.round(((parseFloat(p.g)||0)+(parseFloat(x.w)||0))*1000)/1000);else p.xs.push({k:x.a,v:String(x.q||'')})});
  p.imgs=pvPh(G,sv.pays,sv.xr||[]);p.ds=pvDs(G,sv.pays,sv.xr||[]);pvStart(p)};
function pvDrop(gid){const id=String(gid),pi=[],xi=[];sv.pays.forEach((p,i)=>{if(String(p.pv||'')===id&&p.m==='prev')pi.push([i,p])});(sv.xr||[]).forEach((x,i)=>{if(String(x.pv||'')===id&&x.cat==='مانده قبلی')xi.push([i,x])});
  sv.pays=sv.pays.filter((p,i)=>!pi.some(z=>z[0]===i));sv.xr=(sv.xr||[]).filter((x,i)=>!xi.some(z=>z[0]===i));return{pi,xi}}
ACT.pvSave=()=>{if($('stI'))stRead();const p=sv.qa.pv;if(!p||!docRowOK('pv',p))return;if(!pvHas(p)){toast('مبلغ یا طلای مانده قبلی را بزنید',true);const I=$('pvR');if(I)I.focus();return}
  if(p.xs.some(z=>parseFloat(z.v)&&!XA[z.k]))return toast('نوع سکه یا ارز مانده قبلی را بررسی کنید',true);
  const gid=p.gid||('p'+Date.now().toString(36)),sg=p.dir==='out'?-1:1;// v133.8 خواسته صاحب اپ، «مانده قبلی» حتی بعد از ویرایش یک ردیف است.
  const prev=p.gid&&pvDrop(p.gid),reg=prev?rowOrigin(prev.pi[0]?.[1]||prev.xi[0]?.[1]):rowOrigin(pyStamp({}));
  if(+p.r)sv.pays.push({...reg,m:'prev',amount:sg*Math.round(+p.r),pv:gid});
  if(parseFloat(p.g))sv.xr.push(xrNew(p.dir,'gold',{...reg,cat:'مانده قبلی',pul:true,ay:750,w:String(Math.round(parseFloat(p.g)*1000)/1000),pv:gid,fd:p.dir}));
  p.xs.forEach(z=>{if(parseFloat(z.v)&&XA[z.k])sv.xr.push(xrNew(p.dir,z.k,{...reg,cat:'مانده قبلی',pul:true,q:String(parseFloat(z.v)),pv:gid,fd:p.dir}))});
  {const K=xrPh(p),f=sv.pays.find(z=>String(z.pv||'')===gid&&z.m==='prev')||(sv.xr||[]).find(z=>String(z.pv||'')===gid&&z.cat==='مانده قبلی');if(K.length&&f){f.imgs=K;f.img=K[0]}if(p.ds&&f)f.ds=p.ds}
  D6OP.delete('spv'+gid);qaDone();toast(p.gid?'مانده قبلی ذخیره شد':'مانده قبلی به سند اضافه شد')};
function pvDel(gid){
  if(!gid||!docRowSource('pv',String(gid)))return;
  if(sv.qa.pv&&String(sv.qa.pv.gid)===String(gid)&&!docRowOK('pv',sv.qa.pv))return;
  const doc=sv,R=pvDrop(gid);if(sv.qa.pv&&String(sv.qa.pv.gid)===String(gid))sv.qa=qaBlank();svKeep();qaRe();svRe();
  toast('مانده قبلی حذف شد','','بازگردانی',()=>{if(sv!==doc||cur!=='sell'||docRowSource('pv',String(gid)))return;R.pi.forEach(([i,o])=>sv.pays.splice(Math.min(i,sv.pays.length),0,o));R.xi.forEach(([i,o])=>sv.xr.splice(Math.min(i,sv.xr.length),0,o));svKeep();svRe()})}
ACT.pvDel=d=>pvDel(d.i);

/* ============ v61.62 (خواسته صاحب اپ): آبشده شرطی ============
   آبشده‌ای که عیارش هنوز درنیامده: در سند با ۷۵۰ حساب می‌شود (ردیف sh:1، پله عیار ندارد).
   در تنظیمات (زیر پروفایل) «آبشده شرطی»: همه ردیف‌های باز از همه حساب‌ها، گروه‌شده با شماره انگ
   (یک تکه آبشده که از یکی خریده و به دیگری فروخته شده = یک گروه). عیار واقعی یک بار زده می‌شود و در همه همان سندها می‌نشیند:
   ردیف sh:2 با عیار تازه، مبلغ‌ها، جمع سند و اثر طلا دوباره حساب می‌شوند (همان محاسبه ثبت سند؛ مبلغ دستی کنار می‌رود). */
function shRows(){const R=[];CU().forEach(c=>(c.txs||[]).forEach(t=>{if(t.type!=='inv'||t.del)return;
  (t.items||[]).forEach((it,i)=>{if(it.ab&&it.sh===1)R.push({c,t,k:'it',i,o:it})});
  (t.xr||[]).forEach((x,i)=>{if(x.a==='gold'&&x.cat==='آبشده'&&x.sh===1)R.push({c,t,k:'xr',i,o:x})})}));return R}
function shGroups(cu){const M=new Map();shRows().forEach(r=>{const a=clean(toEn(String(r.o.ang||''))),key=a?'a:'+a:'r:'+r.t.id+':'+r.k+r.i;
  if(!M.has(key))M.set(key,{key,ang:a,lab:'',w:0,at:'',rows:[]});const g=M.get(key);g.rows.push(r);if(!g.lab&&r.o.lab)g.lab=r.o.lab;g.w=Math.max(g.w,parseFloat(r.o.w)||0);if(String(r.t.date||'')>g.at)g.at=String(r.t.date||'')});
  return [...M.values()].filter(g=>cu==null||g.rows.some(r=>String(r.c.id)===String(cu))).sort((a,b)=>b.at.localeCompare(a.at))}
const shN=()=>{try{return shGroups().length}catch(e){return 0}};
const shKind=r=>r.k==='it'?'sell':r.o.t==='buy'?'buy':r.o.t==='in'?'in':r.o.t==='out'?'out':'sell';
function shHTML(cu){const G=shGroups(cu),C=cu!=null&&CU().find(z=>String(z.id)===String(cu));
  const card=(g,n)=>`<div class="shg" data-g="${esc(g.key)}" style="--i:${n}"><div class="shgh"><span class="shgi">${ic('coin')}</span><div class="shgt"><b>${g.ang?'انگ '+esc(g.ang):'بدون شماره انگ'}</b><small>${g.lab?'آزمایشگاه '+esc(g.lab)+' · ':''}${wFmt(g.w)} گرم · فعلاً ۷۵۰</small></div></div>
    <div class="shgr">${g.rows.map(r=>`<button type="button" class="shr" data-act="shDoc" data-cu="${esc(r.c.id)}" data-tx="${esc(r.t.id)}">${dkTag(shKind(r))}<span class="shrn"><b>${esc(cuName(r.c))}</b><small>${esc(invTitle(r.t))} · ${esc(dates(r.t.date).fa)}</small></span><i>${ic('back')}</i></button>`).join('')}</div>
    <div class="shin"><label class="shf"><small>عیار واقعی</small><input class="ltr" data-g="${esc(g.key)}" inputmode="numeric" placeholder="" autocomplete="off" enterkeyhint="done"></label><button type="button" class="shok" data-act="shSet" data-g="${esc(g.key)}">${ic('check')}<span>ثبت عیار</span></button></div>
    <div class="shpv" data-g="${esc(g.key)}"></div></div>`;
  return `<div class="sh-h"><div><b>آبشده شرطی</b><small class="shsub">${C?esc(cuName(C))+' · ':''}عیار درنیامده · فعلاً با ۷۵۰ حساب شده</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="shl">${G.length?G.map(card).join(''):`<div class="shnone">${ic('check')}<b>آبشده شرطی باز نیست</b><small>در سند: فروش، خرید، دریافت یا پرداخت › «آبشده شرطی»</small></div>`}</div>`}
function shBind(){document.querySelectorAll('#sheet .shin input').forEach(I=>{I.oninput=()=>{I.value=decIn(I.value);const k=I.dataset.g,g=shGroups().find(z=>z.key===k),P=[...document.querySelectorAll('#sheet .shpv')].find(z=>z.dataset.g===k);if(!g||!P)return;const ay=parseFloat(I.value)||0;
    P.innerHTML=ayValid(ay)?`<span>وزن ۷۵۰: <b>${wFmt(Math.round(g.w*ay/750*1000)/1000)}</b> گرم <small>(به جای ${wFmt(g.w)})</small></span>`:'';P.classList.toggle('on',!!P.innerHTML)};
  I.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ACT.shSet({g:I.dataset.g})}}})}
let shCu=null;
ACT.shOpen=d=>{shCu=d&&d.cu!=null&&d.cu!==''?d.cu:null;sheet(shHTML(shCu));shBind()};
/* v61.65 (خواسته صاحب اپ): در حساب مشتریان و گردش حساب هر مشتری، فهرست آبشده‌های شرطی باز؛ زدن = پنجره ثبت عیار
   (عیار در سند همان آبشده در همه حساب‌ها اثر می‌گذارد) */
function shBanner(cu){const G=shGroups(cu);if(!G.length)return '';const R=cu==null?[]:G.flatMap(g=>g.rows.filter(r=>String(r.c.id)===String(cu)).map(r=>({g,r})));
  return `<button type="button" class="shbn" data-act="shOpen" data-cu="${cu==null?'':esc(cu)}"><span class="shgi">${ic('coin')}</span><span class="shbt"><b>آبشده شرطی</b><small>${toFa(G.length)} آبشده منتظر عیار${cu==null?' · همه حساب‌ها':''}</small>${R.length?`<span class="shbl">${R.slice(0,4).map(({g,r})=>`<span>${dkTag(shKind(r))}<b>${wFmt(parseFloat(r.o.w)||0)} گرم</b><small>${g.ang?'انگ '+esc(g.ang):esc(invTitle(r.t))}</small></span>`).join('')}${R.length>4?`<small>و ${toFa(R.length-4)} مورد دیگر</small>`:''}</span>`:''}</span><span class="shbg">ثبت عیار</span></button>`}
ACT.shDoc=d=>{closeSheet();invOpen(isNaN(+d.cu)?d.cu:+d.cu,isNaN(+d.tx)?d.tx:+d.tx)};
ACT.shSet=d=>{const I=[...document.querySelectorAll('#sheet .shin input')].find(z=>z.dataset.g===d.g),ay=+decIn(I&&I.value);
  if(!ayValid(ay)){toast(ayMsg,true);if(I)I.focus();return}const g=shGroups().find(z=>z.key===d.g);if(!g)return;
  const T=new Map();g.rows.forEach(r=>{const k=r.c.id+'|'+r.t.id;if(!T.has(k))T.set(k,{c:r.c,t:r.t,R:[]});T.get(k).R.push(r)});
  askConfirm(`عیار ${toFa(ay)} برای ${g.ang?'انگ '+toFa(g.ang):'این آبشده'} در ${toFa(T.size)} سند ثبت شود؟`,'ثبت عیار',()=>{
    T.forEach(({c,t,R})=>shFix(c,t,R,ay));saveCu();
    logA('cust','عیار آبشده شرطی',(g.ang?'انگ '+g.ang+' | ':'')+'عیار '+ay+' | '+[...T.values()].map(z=>cuName(z.c)+' '+invTitle(z.t)).join('، '));
    toast('عیار '+toFa(ay)+' در '+toFa(T.size)+' سند نشست');render();setTimeout(()=>{sheet(shHTML(shCu));shBind()},60)})};
function shFix(c,t,R,ay){const keep=sv;try{sv=invSv(c,t);R.forEach(r=>{const o=(r.k==='it'?sv.items:sv.xr)[r.i];if(!o||o.sh!==1)return;
      /* اثر تبدیل عیار بر همین ردیف (برای نمایش در جزئیات سند): مبلغ و طلای ۷۵۰ پیش و پس از عیار تازه */
      const eff=()=>{if(r.k==='it')return {r:itCalc(o,sv.rate,sv.tax).tot,g:0};const C=xrCalc(o,sv.rate);return {r:C.amount||0,g:o.t==='in'||o.t==='out'?C.q||0:0}};/* تغییر مبلغ همین ردیف و وزن ۷۵۰ آن (منفی = کمتر شد) */
      delete o.amT;delete o.amN;delete o.amF;if(r.k==='xr'&&parseFloat(o.w)>0)delete o.am;const b=eff();o.ay=ay;o.sh=2;o.sht=new Date().toISOString();/* v95.1: زمان ثبت عیار — موجودی از «آبشده شرطی» به «آبشده» در همین لحظه می‌رود */const a2=eff(),dr=Math.round(a2.r-b.r),dg=Math.round((a2.g-b.g)*1000)/1000;o.shd={};if(dr)o.shd.r=dr;if(dg)o.shd.g=dg});
    const T=svTot(),items=sv.items.map(it=>{const c2=itCalc(it,sv.rate,sv.tax),J=ajPT(it);return{...it,ajP:J.P,ajT:J.T,gold:c2.gold,ajv:c2.aj,prv:c2.pr,taxv:c2.tax,tot:c2.tot}}),
      xr=sv.xr.map(x=>{const C=xrCalc(x,sv.rate);return{...x,pg:C.pg,n:C.n,q750:x.a==='gold'?C.q:undefined,amount:C.amount,e:C.e,q0:C.q0,ajg:C.ajg,prg:C.prg}});
    t.items=items;t.xr=xr;t.sub=T.sub;t.total=T.total;t.disc=T.disc;if(T.ge)t.ge=T.ge;else delete t.ge;if(Object.keys(T.xe).length)t.xe=T.xe;else delete t.xe;
    if(t.gc&&T.rest>0&&t.rate)t.gc={r:T.rest,g:Math.round(T.rest/t.rate*1000)/1000};t.shAt=ns();c.lastAt=ns()}finally{sv=keep}}

/* ============ v61.75 (خواسته صاحب اپ): حواله به فروشنده واریزی (m:'dep') دوطرفه ============
   جزئیات ردیف سند: طرف حواله (همان شخص واریزی خرید)، بانک/شبا، تاریخ واریز، کل واریزی، مانده بانکی و وضعیت تسویه روی آن واریزی.
   عکس رسید: هر عکسی که روی تسویه واریزی (صفحه جزئیات واریزی) اضافه شود روی ردیف همان سند هم می‌نشیند و برعکس (ckDepApply). */
const depEnt=p=>entries.find(z=>String(z.id)===String(p.entId));
const depName=p=>{const e=depEnt(p);return clean((p.entName||'')||(e?fullName(e):''))||'واریزی'};
function depSub(p,txId){const {e,z}=dpStl(p,txId);if(!e)return 'واریزی پیدا نشد';
  const st=(e.settles||[]).reduce((a,s)=>a+(+s.amount||0),0);
  return ['واریز به: '+esc(fullName(e)),...ibDet({iban:e.iban,cd:e.card,h:clean(e.holder||'')||fullName(e),bk:e.bankShow||e.bank})/* v124.2 */,'تاریخ واریز: '+esc(dates(PD(e)).fa),'کل واریزی: '+fmt(+e.amount||0)+' تومان','مانده بانکی: '+fmt(Math.max(0,(+e.amount||0)-st))+' تومان',
    // v133.8 خواسته صاحب اپ، وضعیت تأیید یک بار در نوار اصلی می‌آید.
    !z&&!p.okAt?'تسویه روی واریزی: با ثبت سند':'',e.sentBid?'ارسال‌شده به بانک':''].filter(Boolean).join(' · ')}
function depImgSync(z,K){if(!z||!z.byInv)return;const c=custs.find(q=>String(q.id)===String(z.byInv.cu)),t=c&&(c.txs||[]).find(x=>String(x.id)===String(z.byInv.tx)&&!x.del);if(!t)return;
  let ch=false;(t.pays||[]).forEach(p=>{if(p.m==='dep'&&p.stlId===z.id){p.imgs=K.slice();p.img=K[0]||'';if(!K.length){delete p.imgs;delete p.img}ch=true}});if(ch){c.lastAt=new Date().toISOString();saveCu()}
  if(typeof sv!=='undefined'&&sv&&sv.edit&&String(sv.edit.tx)===String(t.id))(sv.pays||[]).forEach(p=>{if(p.m==='dep'&&p.stlId===z.id){p.imgs=K.slice();p.img=K[0]||''}})}
/* مانده قابل حواله یک واریزی: مانده بانکی + تسویه‌هایی که خود همین سند (در ویرایش) قبلاً روی آن گذاشته (وگرنه ویرایش سند رد می‌شد) */
/* v90.9: واریزی‌ای که واریز بانکی‌اش ثبت شده: فقط تسویه خود همین سند + «مانده آزاد» در دسترس است (مبلغ بانکیِ ثبت‌شده نه) */
/* v115.9: مانده آزادِ بخش‌های دیگر همان واریزی (بی‌بانک، تخصیص‌نخورده) هم قابل حواله است؛ OWFP = فهرست آماده oweIx در همان لحظه */
let OWFP=null;
const depFrS=x=>{if(OWFP)return (OWFP.get(x.id)||{s:0}).s;const e=entries.find(z=>z.id===x.id);return e?depFreeSum(e):0};
const depAvail=x=>{const own=sv&&sv.edit?(x.settles||[]).filter(z=>z.byInv&&String(z.byInv.tx)===String(sv.edit.tx)).reduce((a,z)=>a+(+z.amount||0),0):0;if(x.sentBid)return own+depFrS(x);return (x.full&&!own?0:(+x.amount||0))+own+depFrS(x)};
/* ============ v71.2 رفع باگ (خواسته صاحب اپ): «دریافت › حواله به مشتری» از حساب پرداخت‌کننده ============
   بدهی ما به فروشنده‌ای که واریزی دارد (سند خرید e.wd) با همان واریزی پرداخت می‌شود. اگر حواله مشتری به حساب خود فروشنده
   (m:'cust') نوشته می‌شد، حساب فروشنده کم می‌شد ولی واریزی هنوز کامل از بانک می‌رفت = دو بار پرداخت. پس:
   - cuDepPend(c): بخشی از طلب مشتری که پشتش واریزی هست (مانده تأییدنشده هر واریزی با سند خرید همین مشتری، wdState.pend)
   - طلب آزاد مشتری = مانده − همان بخش؛ فقط این مقدار با حواله به حساب خودش پرداخت می‌شود و بقیه فقط روی واریزی (m:'dep')
   - فهرست طرف حواله (پله‌ها و پنجره تسویه): واریزی‌های ارسال‌نشده + مشتری‌هایی که طلب آزاد دارند، مثل همان پنجره تسویه سند */
const cuDepPend=(c,I)=>{if(I)return I.pend.get(String(c.id))||0;let a=0;for(const e of entries){if(e.del||!e.wd||String(e.wd.cu)!==String(c.id))continue;if(e.splitOf!=null&&entries.some(z=>z.id===e.splitOf&&z.wd))continue;a+=wdState(e).pend}return a};
/* v88.5: در ویرایش سند، حواله ثبت‌شده همین سند (سند آینه در حساب طرف مقابل) دوباره به طلب آزاد برمی‌گردد — قبلاً دو بار کم می‌شد */
const cuOwnLk=c=>sv&&sv.edit?(c.txs||[]).filter(t=>!t.del&&t.lk&&String(t.lk.tx)===String(sv.edit.tx)).reduce((s,t)=>s-(t.pays||[]).reduce((a,p)=>a+pAmt(p),0),0):0;
const cuFree=(c,skip,I)=>Math.max(0,Math.round(cuBal(c).R+cuOwnLk(c)-cuDepPend(c,I)-(sv?sv.pays.filter((p,i)=>i!==skip&&p.m==='cust'&&String(p.cuId)===String(c.id)).reduce((s,p)=>s+pAmt(p),0):0)));
const depLeft=(x,skip)=>Math.max(0,Math.round(depAvail(x)-(sv?sv.pays.filter((p,i)=>i!==skip&&p.m==='dep'&&String(p.entId)===String(x.id)).reduce((s,p)=>s+pAmt(p),0):0)));
/* v71.3 (خواسته صاحب اپ: «هر حسابی که مانده دارد و تخصیص داده نشده باید در فهرست بدهکاریم باشد»):
   یک فهرست برای همه جا (پنجره تسویه سند، پنجره مانده صفحه مشتری، پله‌های ردیف): هر حساب مشتری که به او بدهکاریم یک ردیف،
   بدون سقف تعداد؛ قابل حواله = طلب آزاد + مانده واریزی‌های ارسال‌نشده خودش (واریزی ارسال‌شده به بانک دیگر تخصیص خورده و حساب نمی‌شود).
   واریزی‌ای که حساب مشتری ندارد جدا زیر «واریزی‌های ارسال‌نشده» می‌آید. oweSplit مبلغ را اول از طلب آزاد (حواله به حساب)،
   بعد از واریزی‌ها (حواله به واریزی، m:'dep') برمی‌دارد تا هیچ مبلغی دو بار پرداخت نشود. */
/* v82.9 (خواسته صاحب اپ: «فقط مشتری‌هایی که واریزی‌شان تخصیص داده نشده و فقط در لیست واریزی هستند، یا مانده دارند و در لیست نیستند»):
   واریزی‌ای که به منبعی تخصیص خورده (در یکی از تخصیص‌های ارسال‌نشده) دیگر قابل حواله نیست — depFreeOk */
const depAllocSet=()=>{const S=new Set();Object.values(drafts||{}).forEach(L=>(L||[]).forEach(p=>{if(!p.sent)(p.ids||[]).forEach(id=>S.add(String(id)))}));return S};
/* v84.8: بخشی از همان واریزی که ارسال شده (sentBid) هم یعنی تخصیص خورده */
/* v115.9 (صاحب اپ: «در لیست ۹ واریزی بود، در حواله به مشتری یکی کمتر»): واریزی‌ای که خودش تخصیص نخورده ولی بخش دیگرش تخصیص/ارسال شده
   هم قابل حواله است (مبلغ خودش آزاد است) — قبلاً کل خانواده کنار گذاشته می‌شد (depFreeOk/busy حذف شد؛ قاعده در oweIx) */
/* v110.9: به ترتیب روز لیست (نزدیک‌ترین اول) */
const cuDeps0=(c,skip,I)=>{if(!I)I=oweIx();
  if(!ckEligiblePeer(c)||cuDepPend(c,I)>Math.max(0,cuBal(c).R))return [];
  return (I.byCu.get(String(c.id))||[]).map(x=>[x,depLeft(x,skip)]).filter(z=>z[1]>0)};
const cuDeps=(c,skip,I)=>cuDeps0(c,skip,I).map((z,i)=>[z,i]).sort((a,b)=>{const p=PD(a[0][0])||'',q=PD(b[0][0])||'';return p<q?-1:p>q?1:a[1]-b[1]}).map(z=>z[0]);
/* v100.9 (ویدیوی صاحب اپ: «حواله به مشتری لگ دارد، دکمه بار اول کار نمی‌کند»): oweAccts برای هر حساب همه واریزی‌ها را دوباره می‌گشت و برای هر واریزی
   دوباره همه را (depFreeOk) — با ۹۰۰ حساب و ۴۰۰۰ واریزی ۱۲ ثانیه روی کامپیوتر. حالا یک بار در هر فراخوانی یک فهرست آماده ساخته می‌شود:
   تخصیص‌ها، ریشه‌هایی که بخشی از آن‌ها تخصیص/ارسال شده، واریزی‌های آزاد هر حساب و «در انتظار» هر حساب (cuDepPend) */
function oweIx(){const A=depAllocSet(),byId=new Map(),FP=new Map();entries.forEach(z=>{byId.set(z.id,z);if(!z.del&&z.splitOf!=null&&z.sentBid==null&&!A.has(String(z.id))&&+z.amount>0){const f=FP.get(z.splitOf)||{s:0,d:''},d=PD(z)||'';f.s+=+z.amount;if(!f.d||d&&d<f.d)f.d=d;FP.set(z.splitOf,f)}});
  OWFP=FP;queueMicrotask(()=>{if(OWFP===FP)OWFP=null});
  /* واریزی ارسال‌شده فقط وقتی که بخش آزاد (مانده) دارد؛ تخصیص‌خورده هیچ‌وقت */
  const flagged=wdReviewIndex();const ok=x=>!x.del&&!flagged.has(String(x.id))&&!A.has(String(x.id))&&(!x.sentBid||FP.has(x.id)),byCu=new Map(),pend=new Map();
  validated().forEach(x=>{if(x.splitOf!=null||!x.wd||!ok(x))return;const k=String(x.wd.cu);if(!byCu.has(k))byCu.set(k,[]);byCu.get(k).push(x)});
  entries.forEach(e=>{if(e.del||!e.wd)return;if(e.splitOf!=null){const r=byId.get(e.splitOf);if(r&&r.wd)return}const k=String(e.wd.cu);pend.set(k,(pend.get(k)||0)+wdState(e).pend)});
  return {A,ok,byCu,pend}}
function oweAccts(q,skip,I=oweIx()){const dOk=pDig(q||''),nq=nzName(toEn(q||'')),me=String(sv&&sv.cuId);
  return CU().filter(c=>String(c.id)!==me&&c.grp!=='بانک'&&cuSeen(c)&&(!nq||cuHit(c,nq,dOk))).map(c=>{const f=cuFree(c,skip,I),D=cuDeps(c,skip,I);return {c,f,D,a:f+D.reduce((s,z)=>s+z[1],0)}}).filter(o=>o.a>0).sort((x,y)=>y.a-x.a)}
const oweDeps=(q,skip,I=oweIx())=>{const dOk=pDig(q||''),nq=nzName(toEn(q||'')),me=String(sv&&sv.cuId),CS=new Set(custs.map(c=>String(c.id)));return validated().filter(x=>x.splitOf==null&&I.ok(x)&&!(x.wd&&CS.has(String(x.wd.cu)))&&!(x.wd&&String(x.wd.cu)===me)).map(x=>[x,depLeft(x,skip)]).filter(([x,r])=>r>0&&(!nq||nzName(fullName(x)+' '+(x.holder||'')).includes(nq)||dOk([x.phone,x.iban,x.code,x.card].join(' ')))).sort((a,b)=>String(PD(b[0])).localeCompare(String(PD(a[0]))))};
const oweSub=o=>[o.c.grp?esc(o.c.grp):'',o.D.length?(o.f?'آزاد '+fmt(o.f)+' · ':'')+'واریزی '+ddTx(o.D):'',o.c.phone?'<bdi dir="ltr">'+esc(toFa(o.c.phone))+'</bdi>':''].filter(Boolean).join('، ')||'حساب مشتری';
/* مبلغ a از حساب c: ردیف‌های پرداخت (اول طلب آزاد، بعد هر واریزی ارسال‌نشده) */
function oweSplit(c,a,skip){const R=[];let r=Math.round(a);const f=Math.min(r,cuFree(c,skip));if(f>0){R.push({m:'cust',amount:f,cuId:c.id,cuName:cuName(c)});r-=f}
  for(const [x,l] of cuDeps(c,skip)){if(r<=0)break;const v=Math.min(r,l);R.push({m:'dep',amount:v,entId:x.id,entName:fullName(x)});r-=v}return {R,rest:r}}
/* گزینه‌های پله «طرف حواله» وقتی مشتری سند پول را به شخص دیگری داده (dir:'in') */
// v139.7 خواسته صاحب اپ، «حواله به» هنگام تایپ فقط از بین طرف‌های مجاز همان ردیف جست‌وجو شود.
// برای همهٔ حساب‌ها و واریزی‌ها یک بار وضعیت مالی را بخوان، نه برای هر نام مشابه.
function peerInOpts(q,skip,I=oweIx(),data){
  const accounts=data?.owing||oweAccts('',skip,I),free=data?.freeDeps||oweDeps('',skip,I);
  const query=toEn(q||'').replace(/(\d)[.\-/](?=\d)/g,'$1');
  const match=ckQM(query,data),digits=pDig(query),name=nzName(query),rows=[];
  const depositHit=(x,amount,c)=>!match||match(
    [c&&cuName(c),fullName(x),x.holder,ddBk(x),x.bank,ddLab(ddK(x))].filter(Boolean).join(' '),
    [x.iban,x.card,x.code,x.wd?.no,amount,x.phone,c?.phone,c?.cno].map(s=>toEn(String(s||'')).replace(/\D/g,'')).join('|')
  );
  for(const o of accounts){
    const c=o.c;
    const hit=!match||ckCuQ(c,match,o.a)||cuHit(c,name,digits);
    const deposits=hit?o.D:o.D.filter(([x,l])=>depositHit(x,l,c));
    if(!hit&&!deposits.length)continue;
    const multiple=o.D.length>1||o.D.length&&o.f>0;
    if(hit||!multiple)rows.push(data?{v:c.id}:{v:c.id,t:cuName(c),sub:[oweSub(o).replace(/<[^>]+>/g,''),cuIbTx(c)].filter(Boolean).join(' · '),amt:fmt(o.a),lab:'بدهکاریم',ico:'user',cls:'c'});
    if(multiple)for(const [x,l] of deposits)rows.push({peer:c.id,v:'d'+x.id,t:cuName(c)+' · واریزی '+ddLab(ddK(x)),sub:[ddBk(x),o.D.length>1&&fullName(x)!==cuName(c)?fullName(x):''].filter(Boolean).join('، ')||'واریزی ارسال‌نشده',amt:fmt(l),lab:'بدهکاریم',ico:'bank',bk:x.iban?ibanBank(x.iban):'',cls:'c'})
  }
  free.sort((a,b)=>ddK(a[0])<ddK(b[0])?-1:ddK(a[0])>ddK(b[0])?1:0);
  for(const [x,r] of free)if(depositHit(x,r))rows.push({v:'d'+x.id,t:fullName(x),sub:['واریزی '+payLab(PD(x)),ddBk(x)].filter(Boolean).join('، '),amt:fmt(r),lab:'بدهکاریم',ico:'bank',bk:x.iban?ibanBank(x.iban):'',cls:'c'});
  return rows
}
// v135.1 خواسته صاحب اپ، انتخاب منقضی یا مبهم نباید واریزی دیگری را جایگزین کند.
function peerInSet(p,v){const s=String(v||'');if(s[0]==='d'){const x=validated().find(z=>String(z.id)===s.slice(1));if(!ckAvailableDeposit(x,oweIx())||!(depLeft(x,p.i)>0)){toast('واریزی را دوباره انتخاب کنید',true);return false}if(String(p.entId)!==String(x.id))delete p.stlId;p.m='dep';p.entId=x.id;p.entName=fullName(x);delete p.cuId;delete p.cuName;const r=depLeft(x,p.i);p.amount=Math.min(pyLeft(p)||r,r);return}
  const c=CU().find(z=>String(z.id)===s&&cuSeen(z)&&String(z.id)!==String(sv.cuId));if(!c){toast('حساب را دوباره انتخاب کنید',true);return false}const I=oweIx(),f=cuFree(c,p.i,I),D=cuDeps(c,p.i,I);
  if(!ckEligiblePeer(c)||!f&&!D.length&&!peerCashExtra(c,"in",I)){toast('مانده یا دسترسی حساب تغییر کرد. دوباره انتخاب کنید',true);return false}
  if(!(f>0)&&D.length>1){toast('این حساب چند واریزی دارد. واریزی مورد نظر را از زیر نام حساب انتخاب کنید');return false}
  /* طلب آزاد ندارد ولی واریزی ارسال‌نشده دارد → همان واریزی (یک ردیف = یک طرف؛ بقیه در ردیف بعدی) */
  if(!(f>0)&&D.length){const [x,l]=D[0];if(String(p.entId)!==String(x.id))delete p.stlId;p.m='dep';p.entId=x.id;p.entName=fullName(x);delete p.cuId;delete p.cuName;p.amount=Math.min(pyLeft(p)||l,l);if(D.length>1||D.reduce((a,z)=>a+z[1],0)<pyLeft(p))toast('حواله روی واریزی «'+fullName(x)+'» نشست؛ بقیه را در ردیف بعد بزنید');return}
  p.m='cust';p.cuId=c.id;p.cuName=cuName(c);delete p.entId;delete p.entName;delete p.stlId;p.amount=!f&&+p.amount?p.amount:pyLeft(p);pyCuCap(p)}

/* ============ v61.77 (خواسته صاحب اپ): از همان پنل حواله، اطلاعات حساب فروشنده واریزی با «مبلغ همین حواله» کپی یا فرستاده شود ============
   (نه مانده واریزی) تا مشتری پرداخت‌کننده واریز کند؛ و دکمه رفتن به خود واریزی. در جزئیات ردیف سند، سند ثبت‌شده و فرم تسویه. */
function depTxt(e,amt,payer){const bk=e.bankShow||e.bank||ibanBank(e.iban)||'';
  return 'مطلا | اطلاعات واریز'+'\nواریز به: '+Bo(accName(e))+(bk?'\nبانک: '+bk:'')+(e.iban?'\nشبا: '+Mo(ibanSp(e.iban)):'')+(e.card?'\nکارت: '+Mo(e.card):'')+(hnidOf(e)?'\nکد ملی صاحب حساب: '+Mo(hnidOf(e)):'')+'\nمبلغ: '+Bo(N(amt)+' تومان')+(payer?'\nپرداخت‌کننده: '+payer:'')}
const depBar=(entId,src,i,cu)=>{const a=` data-e="${esc(entId)}" data-s="${src}"${i!=null?` data-i="${esc(i)}"`:''}${cu!=null?` data-cu="${esc(cu)}"`:''}`;
  /* v111.2: اول «پیام به …» (پنجره پیامک/واتس‌اپ به خود پرداخت‌کننده) */
  const pc=cu!=null&&cu!==''?custs.find(z=>String(z.id)===String(cu)):(typeof svCu==='function'&&sv?svCu():null);
  // v133.8 خواسته صاحب اپ، چهار عمل واریزی در نوار آیکونی مشترک.
  return rowTool('dpMsg','chat',pc?'پیام به '+cuName(pc):'پیام اطلاعات واریز',a,'primary')+
    rowTool('depCp','copy','کپی اطلاعات واریز',a)+rowTool('depSh','share','ارسال',a)+
    rowTool('depGo','open','مشاهدهٔ واریزی',`data-e="${esc(entId)}"`)};
const depActs=(p,k,c)=>depEnt(p)?depBar(p.entId,'p',k,c?c.id:null):'';
/* مبلغ: فرم تسویه = مبلغ نوشته‌شده؛ ردیف سند = مبلغ همان ردیف؛ سند ثبت‌شده = مبلغ همان ردیف */
function depAmt(d){if(d.s==='ck'){ckRead();return +CK.amount||0}const k=String(d.i||'');if(k[0]==='s'){const p=sv&&sv.pays[+k.slice(1)];return p?pAmt(p):0}
  const m=k.match(/^v(.+)\.(\d+)$/);if(m){const c=custs.find(z=>String(z.id)===String(d.cu)),t=c&&(c.txs||[]).find(x=>String(x.id)===m[1]),p=t&&(t.pays||[])[+m[2]];return p?pAmt(p):0}return 0}
function depMsg(d){const e=entries.find(z=>String(z.id)===String(d.e));if(!e){toast('واریزی پیدا نشد',true);return ''}const a=depAmt(d);if(!a){toast('اول مبلغ را بنویسید',true);return ''}
  const c=d.cu!=null&&d.cu!==''?custs.find(z=>String(z.id)===String(d.cu)):(typeof svCu==='function'&&sv?svCu():null);return depTxt(e,a,c?cuName(c):'')}
/* v61.78 (خواسته صاحب اپ): بازخورد دکمه — کپی: سبز با تیک «کپی شد» و پرش؛ ارسال: تپش کوتاه؛ بعد از ۱.۸ ثانیه به حالت اول */
// v133.8 خواسته صاحب اپ، حتی با چند ضربهٔ پشت سر هم شکل اصلی دکمه حفظ می‌شود.
function depFx(el,ok,txt){if(!el)return;const L=el.querySelector('span'),I=el.querySelector('svg');if(el._t0==null){el._t0=L?L.textContent:'';el._i0=I?I.outerHTML:''}clearTimeout(el._tm);
  el.classList.remove('ok','bad');void el.offsetWidth;el.classList.add(ok?'ok':'bad');if(L)L.textContent=txt;if(I&&ok)I.outerHTML=ic('check');
  el._tm=setTimeout(()=>{el.classList.remove('ok','bad');const L2=el.querySelector('span'),I2=el.querySelector('svg');if(L2)L2.textContent=el._t0;if(I2&&el._i0)I2.outerHTML=el._i0},1800)}
ACT.depCp=async(d,e)=>{const t=depMsg(d);if(!t)return;const el=e&&e.target&&e.target.closest('.depbb'),ok=await copyText(t);
  if(ok){depFx(el,true,'کپی شد');toast('اطلاعات واریز با مبلغ '+fmt(depAmt(d))+' تومان کپی شد')}else{depFx(el,false,'کپی نشد');cpOut(t,'')}};
ACT.depSh=(d,e)=>{const t=depMsg(d);if(!t)return;depFx(e&&e.target&&e.target.closest('.depbb'),true,'آماده ارسال');if(window.AndroidBridge&&AndroidBridge.share){AndroidBridge.share(t);return}if(navigator.share)navigator.share({text:t}).catch(()=>{});else cpOut(t,'اطلاعات واریز کپی شد')};
// v133.2 خواسته صاحب اپ، برگشت از جزئیات واریزیِ داخل فهرست شبا
ACT.depGo=d=>{
  const source=cibPosition();closeSheet();ACT.openEnt({id:isNaN(+d.e)?d.e:+d.e});
  if(source&&cur==='ent'&&cuTop()?.child==='ent'){cuTop().iban=source;PARENT.ent=cuTop().from}
};

/* ============ v61.80 (خواسته صاحب اپ): «در همه سندها همه جزئیات را داشته باشم وقتی روی ردیف می‌زنم» ============
   جزئیات کامل هر ردیف (همان قالب «برچسب: مقدار» که d6Spec خانه‌خانه نشان می‌دهد) — در صفحه سند و سند ثبت‌شده.
   کالا: تعداد، وزن، عیار، وزن ۷۵۰، مظنه، هر گرم ۱۸، بهای طلا، اجرت، سود، مالیات، مبلغ، آزمایشگاه، انگ، توضیح.
   طلا/سکه/ارز (فروش، خرید، دریافت، تحویل آبشده…): نوع، دسته، وزن یا تعداد، عیار، وزن ۷۵۰، مظنه، هر گرم، مبلغ، اثر بر طلا/جنس، انگ، آزمایشگاه.
   دریافت/پرداخت: روش، مبلغ، حساب یا کارتخوان، طرف حواله، پیگیری. */
const dtT=v=>fmt(Math.round(+v||0))+' تومان';
/* v102.8 (خواسته صاحب اپ، به ترتیب ستون‌های کیمیا): تشخیص · شرح · وزن · عیار · فی · ٪ اجرت · قیمت طلا · عیار قیمت · ٪ سود · تعداد · وزن ۷۵۰ · مبلغ؛
   بقیه (مظنه، بهای طلا، مالیات، آزمایشگاه، انگ…) بعد از مبلغ */
// v132.6 خواسته صاحب اپ، وزن داخلی متفرقه جدا از وزن فروش در جزئیات ردیف
function itDet(it,rate,tax,saved){const c=saved&&it.tot!=null?{gold:+it.gold||0,aj:+it.ajv||0,pr:+it.prv||0,tax:+it.taxv||0,tot:+it.tot||0,fx:+it.amT>0?1:0}:itCalc(it,rate,tax),r=+it.mz?(+it.mz)/MZK:(+rate||0),ay=+it.ay||750,w=+it.w||0,J=ajPT(it);
  // v135.7 خواسته صاحب اپ، جزئیات فروش باز و ذخیره‌شده با همان کلیدهای فروش
  const S=invCfg(it.ab?'ab':'sale');
  return [scrapText(it),'تشخیص: فروش'+(it.sh===1?' شرطی':''),'شرح: '+esc(it.k||'کالا')+esc(dsP(it)),'وزن: '+wFmt(w)+' گرم',shAyL(it)||'عیار: '+toFa(ay),
    S.sellFees&&!it.ab&&J.T?'اجرت تومانی: '+ajExpr(it,J.T):'',S.sellFees&&!it.ab&&J.P?'٪ اجرت: '+toFa(J.P)+'٪'+(c.aj?' = '+dtT(Math.round((c.gold||0)*J.P/100)):''):'',S.sellFees&&!it.ab&&!J.P&&!J.T?'اجرت: ۰':'',
    S.sellRaw&&r?'قیمت طلا: '+dtT(r):'',S.sellRaw&&r?'عیار قیمت: '+toFa(750):'',S.sellFees?'٪ سود: '+prLab(it)+(c.pr&&(+it.pp||!+it.ppT)?' = '+dtT(c.pr):''):'',
    +it.cnt?'تعداد: '+qFmt(it.cnt)+' عدد':'',S.sellWeight?'وزن ۷۵۰: '+wFmt(Math.round(w*ay/750*1000)/1000)+' گرم':'','مبلغ: '+dtT(c.tot),S.sellFinal?ajCostText(c.tot,costWeight750(w,ay),it.cnt):'',c.fx?'مبلغ دستی':'',
    S.sellRaw&&r?'مظنه: '+fmt(Math.round(r*MZK))+' تومان':'',S.sellFees&&c.gold?'بهای طلا: '+dtT(c.gold):'',S.sellFees&&c.tax?'مالیات: '+dtT(c.tax):'',shEff(it),
    it.lab?'آزمایشگاه '+esc(it.lab):'',it.ang?'انگ '+esc(it.ang):''].filter(Boolean).join(' · ')}
function xrDet(x,C,rate){const g=x.a==='gold',m=x.t==='sell'||x.t==='buy',u=g?'گرم':((XA[x.a]||{}).u||'واحد'),ay=+x.ay||750,q=C.q!=null?C.q:x.q750!=null?+x.q750:(g?Math.round((+C.n||0)*ay/750*1000)/1000:C.n),r=+x.mz?(+x.mz)/MZK:(+rate||0),aj=C.q0!=null;
  const cost=xrCost(x,C,rate),nm={sell:'فروش',buy:'خرید',in:'دریافت',out:'پرداخت (تحویل)'}[x.t]||x.t,kn=g?(x.ga?xrLab(x):x.hv?(x.t==='in'?'حواله طلا به «':'حواله طلا از «')+(x.cuName||'')+'»':x.cat||'متفرقه'):((XA[x.a]||{t:x.a}).t);
  /* قیمت طلا: با مظنه = هر گرم ۱۸ و عیار قیمت ۷۵۰؛ نرخ دستی هر گرم = همان نرخ با عیار خود ردیف */
  const pM=g&&(x.pgM||!r),rates=docGoldRate(x,C,rate),pr=rates?.raw!=null?rates.raw:pM?+C.pg||0:r;
  const sell=g&&x.t==='sell'?invCfg(x.cat==='آبشده'?'ab':'sale'):null;
  const opts=sell?{weight:!!sell.sellWeight,raw:!!sell.sellRaw,final:!!sell.sellFinal}:g&&x.t==='buy'&&!x.pul?buyRowPrefs(x):null;
  const counted=!g&&m&&buyUnitPrice(x,C);
  // v138.7 خواسته صاحب اپ، در فروش پولی طلای بدون دسته فقط شرح واردشده نمایش داده شود.
  const plainPul=g&&x.t==='sell'&&x.pul&&!x.cat&&!x.ga&&!x.hv,ds=plainPul?clean(x.ds||''):'';
  const desc=plainPul?(ds?'شرح: '+esc(ds):''):'شرح: '+esc(kn)+esc(dsP(x));
  return [scrapText(x),'تشخیص: '+nm+(x.pul?' پولی':''),desc,
    g?(x.pz&&+x.cnt?'وزن کل: ':'وزن: ')+wFmt(C.n)+' گرم':'مقدار: '+qFmt(C.n)+' '+u,g?(shAyL(x)||'عیار: '+toFa(ay)):'',
    /* v115.6 (صاحب اپ: «محاسبات ۷۴۰ باید در جزئیات باشه»): خروج متفرقه با عیار ۷۵۰ (حساب ذوب) — معادل همان وزن با عیار ۷۴۰ هم دیده شود */g&&x.t==='out'&&(x.cat||'متفرقه')==='متفرقه'&&ay===750&&+C.n?'با عیار ۷۴۰: '+wFmt(Math.round(C.n*740/750*1000)/1000)+' گرم ۷۵۰':'',
    aj&&!m&&C.amount?'اجرت تومانی: '+ajExpr(x,C.amount):'',aj&&+x.ajP?'٪ اجرت: '+toFa(String(+x.ajP))+'٪'+(C.ajg?' = '+wFmt(C.ajg)+' گرم':''):'',
    // v138.4 خواسته صاحب اپ، عیار نرخ خام از مبنای فی تعویض جدا باشد.
    m&&g&&opts?.raw!==false&&pr?(rates?.raw!=null?'فی خام هر گرم: ':'قیمت طلا: ')+dtT(pr):'',m&&g&&opts?.raw!==false&&pr?(xrSwap740(x)?'عیار نرخ خام: ':'عیار قیمت: ')+toFa(pM?ay:750):'',counted?(counted.view==='off'?'':counted.label+': '+dtT(counted.final)):m&&!g?'فی هر '+u+': '+dtT(C.pg):'',
    x.pul&&x.t==='sell'&&(!sell||sell.sellFees)&&+x.pp?'٪ سود: '+toFa(String(+x.pp))+'٪'+(C.prT?' = '+dtT(C.prT):''):'',aj&&+x.pp?'٪ سود: '+toFa(String(+x.pp))+'٪'+(C.prg?' = '+wFmt(C.prg)+' گرم':''):'',+x.cnt?'تعداد: '+qFmt(x.cnt)+' عدد':'',
    (!sell||sell.sellFees)&&rates&&rates.manual&&rates.pp&&rates.raw&&rates.withProfit!==rates.final?'فی طبق درصد سود: '+dtT(rates.withProfit):'',
    // v135.6 خواسته صاحب اپ، فی خرید از مشتری جدا از فی خام و وزن معادل
    rates&&(opts?opts.final:rates.view!=='off')?(rates.label||'فی تمام‌شده هر گرم')+': '+dtT(rates.final):'',
    g&&opts?.weight!==false?'وزن ۷۵۰: '+wFmt(C.q0!=null?C.q0:q)+' گرم':'',
    m?'مبلغ: '+dtT(C.amount):'',!m&&C.amount&&!aj?'مبلغ: '+dtT(C.amount)+' '+docRowSide(xrR(x,C.amount)):'',C.fx||(+x.amT>0&&!+x.am)?'مبلغ دستی':'',
    m&&g&&opts?.raw!==false&&r&&!pM?'مظنه: '+fmt(Math.round(r*MZK))+' تومان':'',
    cost?'وزن تمام‌شده: '+wFmt(cost.g)+' گرم':'',
    cost?.sum?'معادل با نرخ سند: '+dtT(cost.sum)+' · '+ajCostText(cost.sum,costWeight750(C.n,x.ay),x.cnt):'',
    aj&&!m&&C.amount?'اثر بر تومان: '+dtT(C.amount)+' '+docRowSide(xrR(x,C.amount)):'',
    C.e?'اثر بر '+(g?'طلا':esc((XA[x.a]||{t:x.a}).t))+': '+(g?wFmt(Math.abs(C.e))+' گرم ۱۸':qFmt(Math.abs(C.e))+' '+u)+' '+docRowSide(C.e):'',shEff(x),
    x.lab?'آزمایشگاه '+esc(x.lab):'',x.ang?'انگ '+esc(x.ang):'',x.note?'توضیح: '+esc(x.note):''].filter(Boolean).join(' · ')}
// v133.8 خواسته صاحب اپ، اطلاعات ثبت فقط زیر جزئیات نمایش داده می‌شود.
function pyDet(p,txId){if(p.m==='dep')return depSub(p,txId);if(p.m==='chk')return chkDet(p);{const cd=cwDet(p,txId);if(cd)return cd}const a=pAmt(p),out=a<0,M=PM[p.m]||PM.cash,ch=p.chId&&custs.find(z=>String(z.id)===String(p.chId)),Y=p.cuId&&custs.find(z=>String(z.id)===String(p.cuId));
  // v138.4 خواسته صاحب اپ، روش برداشت از حساب مغازه در سند مشخص بماند.
  return ['تشخیص: '+(out?'پرداخت':'دریافت'),'روش: '+(payOnCustomerPos(p)?POS_PAY:p.m==='wd'?'واریز بانکی (لیست واریزی)':p.m==='cust'?'حواله دوطرفه بین حساب‌ها':p.m==='nm'?'حواله دستی':M.t),'مبلغ: '+dtT(Math.abs(a)),
    p.srcId!=null?'حساب ما: '+esc(srcName(p.srcId)):'',ch?(p.m==='pos'?'کارتخوان: ':'حساب: ')+esc(ch.name):'',p.m==='wd'&&p.src?'از بانک: '+esc(p.src):'',p.m==='wd'&&p.nm?'تسویه از: '+esc(p.nm):'',
    Y?(payOnCustomerPos(p)?'از حساب ما: ':(p.m==='cust'||p.lm==='cust')?(out?'از حساب: ':'به حساب: '):(out?'به حساب: ':'از حساب: '))+esc(cuName(Y)):'',p.m==='nm'&&p.cuName?'طرف حواله: '+esc(p.cuName):'',p.m==='gold'?'وزن: '+wFmt(p.w)+' گرم':'',p.m==='gold'?'عیار: '+toFa(p.ay||750):'',
    p.m==='off'?'صفر کردن مانده':'',p.tn?'پیگیری '+esc(p.tn):'',p.rv&&p.rv.t?(p.rv.t==='ok'?'رسید بررسی شد · مبلغ درست':'رسید تأیید شد'):'',p.note?'توضیح: '+esc(p.note):''].filter(Boolean).join(' · ')}
/* دکمه‌های زیر جزئیات دریافت/پرداخت: حواله دوطرفه → حساب و ردیف طرف مقابل؛ واریز بانکی → خود واریزی */
/* v104.1: حواله مشتری به مشتری در انتظار تأیید — نوار زرد با دکمه تأیید (در سند ثبت‌شده؛ هر دو طرف) و خط «تأیید شد» بعد از آن */
// v133.8 خواسته صاحب اپ، دسترسی به سند مبدا و طرف مقابل و حذف با همان مجوز قبلی.
function rowLinks(p,c,txId,no,chat=false){
  const from=c?esc(c.id):'',cu=esc(p.cuId),tx=esc(txId),del=txId!=null&&can('docDel');
  if(p.m==='lnk'&&p.cuId){
    return rowTool('lkGo','open','سند اصلی '+(p.cuName||''),`data-cu="${cu}" data-tx="${tx}" data-fc="${from}"`)+
      (del&&c&&(chat||p.lm==='cust'||p.lm==='hav')?rowTool('lkDel','trash','حذف حواله از هر دو طرف',`data-cu="${from}" data-tx="${tx}"`,'danger'):'');
  }
  if((chat||p.m==='cust'||p.bk)&&p.cuId){
    const Y=custs.find(z=>String(z.id)===String(p.cuId));if(!Y)return '';
    return rowTool('xfGo','open','حساب '+cuName(Y),`data-cu="${cu}" data-x="${esc(p.xfId||'')}" data-fc="${from}" data-no="${esc(no??'')}"`)+
      (del&&p.xfId!=null&&p.m!=='pos'&&(!chat||c)?rowTool('cwDel','trash','حذف حواله از هر دو طرف',`data-cu="${from}" data-tx="${tx}" data-x="${esc(p.xfId)}"`,'danger'):'');
  }
  return '';
}
function pyActs(p,c,txId,no){
  const cb=cwBar(p,c,txId,no);if(cb)return cb;
  if(p.m==='lnk'&&p.ltx!=null)return rowTool('xfInv','inv','سند '+toFa(p.no??'')+' '+(p.cuName||''),`data-cu="${esc(p.lcu)}" data-tx="${esc(p.ltx)}"`);
  const eid=p.m==='dls'?p.eid:p.m==='wd'?p.entId:null;
  return eid!=null?rowTool('depGo','open','مشاهدهٔ واریزی',`data-e="${esc(eid)}"`):rowLinks(p,c,txId,no);
}
/* ردیف حواله در حساب طرف مقابل (xf با inv) — با شماره سند پیدا می‌شود چون ویرایش سند شناسه‌اش را عوض می‌کند */
function xfFind(Y,fc,no,xid){const T=(Y.txs||[]).filter(z=>!z.del&&(z.type==='xf'||z.type==='inv'&&z.lk));let x=xid&&T.find(z=>String(z.id)===String(xid));if(x)return x;
  const C=custs.find(z=>String(z.id)===String(fc));return T.find(z=>(z.inv||z.lk)&&String((z.inv||z.lk).cu)===String(fc)&&(()=>{const t=C&&(C.txs||[]).find(q=>String(q.id)===String((z.inv||z.lk).tx));return t&&String(t.no)===String(no)})())||null}
ACT.xfGo=d=>{const Y=custs.find(z=>String(z.id)===String(d.cu));if(!Y){toast('حساب طرف حواله پیدا نشد',true);return}closeSheet();{const x0=xfFind(Y,d.fc,d.no,d.x);if(x0&&x0.type==='inv'&&(cur==='inv'||cur==='cust')){invOpen(Y.id,x0.id);return}}/* v91.1: مستقیم به سند طرف مقابل؛ برگشت = همان جای اول */custId=Y.id;go('cust');setTimeout(()=>{if(cur!=='cust'||String(custId)!==String(Y.id))return;const x=xfFind(Y,d.fc,d.no,d.x);if(x){if(x.type==='inv')invOpen(Y.id,x.id);else xfShow(Y,x)}},380)};
/* سند طرف مقابل → سند اصلی */
ACT.lkGo=d=>{const c=custs.find(z=>String(z.id)===String(d.fc)),t=c&&(c.txs||[]).find(z=>String(z.id)===String(d.tx));if(t&&t.lk){const C=custs.find(z=>String(z.id)===String(t.lk.cu));if(C)invOpen(C.id,t.lk.tx)}};
ACT.xfInv=d=>{closeSheet();invOpen(isNaN(+d.cu)?d.cu:+d.cu,isNaN(+d.tx)?d.tx:+d.tx)};

// v139.9 خواسته صاحب اپ، در ردیف سند همهٔ مشتری‌های مجاز دیده شوند؛ فقط سهم آزاد را می‌توان انتخاب کرد.
// نمونهٔ ۱۴۰٫۱، خواسته صاحب اپ، مجوز حساب صفر فقط برای ردیف حوالهٔ پولی سند مشتری
function zeroCashPeer(c,I,PW){
  if(!can('zeroCash')||!can('debt')||!can(sv?.edit?'docEd':'doc')||dkBk()||!ckEligiblePeer(c))return false;
  const k=String(c.id);
  if(cuBal(c).R+cuOwnLk(c)!==0||cuDepPend(c,I)||cuDisplayWait(c)||(PW||pendMap()).get(k))return false;
  if(!PW)cuWPRe();
  return !cuWA.get(k)&&!cuWF.get(k)
}
function docCashList(s){
  const a=sv.qa,p=a.p,q=clean(a.sq||''),name=nzName(toEn(q)),digits=pDig(q);
  const incoming=p.dir==='in',data=docSearchIndex(a,'cash:'+p.dir+':'+p.i,()=>{
    const PW=pendMap(),ix=incoming?oweIx():null,base=[],owing=[];
    cuWPRe();
    for(const c of CU()){
      if(!ckEligiblePeer(c))continue;
      const raw=cuBal(c),free=incoming?cuFree(c,p.i,ix):ckOpenClaim(c,p.i),deps=incoming?cuDeps(c,p.i,ix):[];
      const cap=free+(deps.length===1&&!free?deps[0][1]:0);
      const total=free+deps.reduce((s,z)=>s+z[1],0);
      if(incoming&&total>0)owing.push({c,f:free,D:deps,a:total});
      base.push({c,raw,cap,extra:!cap&&peerCashExtra(c,p.dir,ix,PW),amt:Math.abs(raw.R-cuDisplayWait(c))})
    }
    return {PW,ix,base,owing,freeDeps:incoming?oweDeps('',p.i,ix):[]}
  });
  const {base,PW,ix}=data,match=ckQM(q,data);
  docSearchWarm(data,base,false);
  const accounts=[],extra=[],grouped=new Map(),hits=new Set();
  if(incoming)for(const opt of peerInOpts(q,p.i,ix,data)){
    if(opt.peer==null){if(String(opt.v)[0]==='d')extra.push(opt);else hits.add(String(opt.v));continue}
    const k=String(opt.peer);
    if(!grouped.has(k))grouped.set(k,[]);
    grouped.get(k).push(opt);hits.add(k)
  }
  for(const {c,raw,cap,extra:grant,amt} of base){
    const k=String(c.id),exact=!!name&&String(c.cno)===name,options=grouped.get(k)||[];
    const zero=!options.length&&grant,available=cap||options.length;
    const state=[cuWA.get(k)?'تخصیص خورده':'',cuWF.get(k)?'در لیست منتظر تخصیص تخصیص نخورده':'',PW.get(k)?'در انتظار تایید':'',available?'مانده آزاد':'بدون مانده آزاد',cuZero(raw)?'تسویه':''].join(' ');
    if(match&&!exact&&!hits.has(k)&&!ckCuQ(c,match,amt)&&!cuHit(c,name,digits)&&!match(state,String(cap)))continue;
    accounts.push({c,raw,exact,cap,options,available,zero})
  }
  accounts.sort((a,b)=>b.exact-a.exact||Number(!!b.available)-Number(!!a.available)||b.cap-a.cap||String(b.c.lastAt||'').localeCompare(String(a.c.lastAt||''))||(+a.c.cno||0)-(+b.c.cno||0));
  const n=a.cashQuery===q?a.cashLimit||30:30;
  const dep=o=>`<button type="button" class="cashDep" data-act="stPickV" data-v="${esc(o.v)}"><span>${esc(o.t)}<small>${esc(o.sub)}</small></span><b>${o.amt} تومان</b></button>`;
  const card=(o,i)=>{
    const {c,raw,cap,options,zero}=o,selectable=cap||zero;
    const label=zero==='growCash'?'افزایش '+(incoming?'طلب':'بدهی')+' پولی':zero?'حواله با مانده صفر':cap?'قابل حواله '+fmt(cap)+' تومان':options.length?'واریزی را انتخاب کنید':'بدون مبلغ آزاد برای این حواله';
    const at=selectable?' data-v="'+esc(c.id)+'"':' aria-disabled="true"';
    const info=`<span class="cashCap${selectable?' open':''}">${label}</span>`;
    const content=cuRowH(c,raw,i,PW,{asAccount:true,sw:false,act:selectable?'stPickV':'cashInfo',at});
    return `<div class="cashPeer">${content.replace('</button>',info+'</button>')}${options.map(dep).join('')}</div>`
  };
  const rows=accounts.slice(0,n).map(card).join('');
  const more=accounts.length>n?`<button class="remitMore" type="button" data-act="docCashMore">نمایش ${fmt(accounts.length-n)} حساب دیگر</button>`:'';
  const empty=!rows&&!extra.length?'<div class="remitNone">حسابی پیدا نشد</div>':'';
  const add=stAddOk(s)&&!accounts.some(o=>nzName(toEn(cuName(o.c)))===name)?pkAddRow(s.add.t,q,'stPkAdd'):'';
  return `<div class="docCash cuLs"><div class="c6l c6lb cuL">${rows}</div>${more}${extra.length?'<div class="c6gh">واریزی‌های بدون حساب</div>'+extra.map(dep).join(''):''}${empty}${add}</div>`
}
ACT.docCashMore=()=>{
  const el=$('stPk'),a=sv?.qa,box=el?.querySelector('.docCash');
  if(!a?.p||!box)return;
  const s=stSteps()[a.st||0];if(!s?.docCash)return;
  const top=box.scrollTop,q=clean(a.sq||'');
  a.cashLimit=(a.cashQuery===q?a.cashLimit||30:30)+30;a.cashQuery=q;
  el.innerHTML=docCashList(s);el.querySelector('.docCash').scrollTop=top
};
ACT.cashInfo=()=>toast('برای این جهت حواله مبلغ آزاد وجود ندارد یا باید واریزی را انتخاب کنید');
function docCashCap(p){
  if(p.m==='dep'){
    const x=validated().find(r=>String(r.id)===String(p.entId));
    return ckAvailableDeposit(x,oweIx())?depLeft(x,p.i):0
  }
  const c=CU().find(z=>String(z.id)===String(p.cuId));
  return !ckEligiblePeer(c)?0:p.dir==='in'?cuFree(c,p.i):ckOpenClaim(c,p.i)
}
