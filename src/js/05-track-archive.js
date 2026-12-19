/* ---------- عکس رسید (IndexedDB با پشتیبان) ---------- */
let _db=null;
// v134.8 خواسته صاحب اپ، بازگشت از دوربین نباید روی باز شدن پایگاه محلی یا تراکنش نیمه‌کاره بماند.
function idb(){
  if(_db)return _db;
  const opening=new Promise((res,rej)=>{
    const r=indexedDB.open('motalla',1);
    let expired=false;
    const timeout=setTimeout(()=>{expired=true;rej(new Error('image database timeout'))},6500);
    r.onupgradeneeded=()=>r.result.createObjectStore('img');
    r.onerror=()=>{clearTimeout(timeout);rej(r.error)};
    r.onsuccess=()=>{
      clearTimeout(timeout);const db=r.result;
      if(expired){db.close();return}
      db.onversionchange=db.onclose=()=>{if(_db===opening)_db=null;db.close()};
      res(db)
    }
  });
  _db=opening;
  opening.catch(()=>{if(_db===opening)_db=null});
  return opening
}
/* v78.9 امنیت: در پیش‌نمایش (githack، دامنه مشترک) عکس‌ها در IndexedDB نوشته نمی‌شوند؛ فقط در حافظه همین زبانه.
   پایگاه قدیمی پیش‌نمایش فقط برای خواندن عکس‌های هنوز‌آپلودنشده می‌ماند و وقتی صف خالی شد پاک می‌شود */
const IMEM=new Map();
if(PVW){let n=0;const t=setInterval(()=>{n++;let q=[];try{q=JSON.parse(LS.getItem('m_imgq')||'[]')}catch(e){}if(!q.length){clearInterval(t);const d=_db;_db=null;Promise.resolve(d).then(x=>{try{x&&x.close()}catch(e){}}).catch(()=>{}).finally(()=>{try{indexedDB.deleteDatabase('motalla')}catch(e){}})}else if(n>120)clearInterval(t)},30e3)}
async function imgPut(k,v){if(PVW){try{LS.setItem('m_img_'+k,v)}catch(e){IMEM.set(k,v)}return true}try{const db=await idb();await new Promise((res,rej)=>{const t=db.transaction('img','readwrite');t.objectStore('img').put(v,k);
    const timer=setTimeout(()=>{try{t.abort()}catch(_){}rej(new Error('image write timeout'))},8000);
    t.oncomplete=()=>{clearTimeout(timer);res()};t.onerror=t.onabort=()=>{clearTimeout(timer);rej(t.error)}});return true}catch(e){try{LS.setItem('m_img_'+k,v);return true}catch(x){return false}}}
async function imgGet(k){let v=null;if(PVW){v=IMEM.get(k)||null;if(!v){try{v=LS.getItem('m_img_'+k)}catch(e){}}if(v)return v}try{const db=await idb();v=await new Promise(res=>{const r=db.transaction('img').objectStore('img').get(k);r.onsuccess=()=>res(r.result||null);r.onerror=()=>res(null)})}catch(e){}if(!v){try{v=LS.getItem('m_img_'+k)}catch(e){}}return v}
async function imgDel(k){IMEM.delete(k);try{const db=await idb();db.transaction('img','readwrite').objectStore('img').delete(k)}catch(e){}try{LS.removeItem('m_img_'+k)}catch(e){}}
const ikey=(b,x)=>b.id+':'+x.id;
// v134.8 خواسته صاحب اپ، تصویر اصلی در حافظه به رشتهٔ بزرگ تبدیل نمی‌شود و خطای بوم بی‌پاسخ نمی‌ماند.
function shrink(file){
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(file),im=new Image();
    const timer=setTimeout(()=>finish(null),20000);
    function finish(data){
      clearTimeout(timer);im.onload=im.onerror=null;URL.revokeObjectURL(url);
      if(data&&data.startsWith('data:image/'))resolve(data);else reject(new Error('image decode failed'))
    }
    im.onerror=()=>finish(null);
    im.onload=()=>{
      const c=document.createElement('canvas');
      try{
        const sc=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));
        c.width=Math.max(1,Math.round(im.naturalWidth*sc));c.height=Math.max(1,Math.round(im.naturalHeight*sc));
        c.getContext('2d').drawImage(im,0,0,c.width,c.height);finish(c.toDataURL('image/jpeg',.76))
      }catch(_){finish(null)}finally{c.width=c.height=0}
    };
    im.src=url
  })
}
/* ---------- ارسال: واریزی‌ها از تقسیم خارج و وارد پیگیری می‌شوند ---------- */
function commitAlloc(A,quiet){if(!A||!A.res)return null;let b=A.bid&&batches.find(x=>x.id===A.bid);if(b)return b;
  const items=[],used={};A.res.forEach(R=>{if(R.src.id!=null)used[R.src.id]=sum(R.items);R.items.forEach(r=>items.push({id:r.id,name:r.name,code:r.code||'',amount:r.amount,iban:r.iban,bank:r.bankShow||'',src:R.src.name,st:'pending'}))});
  if(!items.length)return null;
  b={id:nid++,date:A.D.iso,createdAt:new Date().toISOString(),by:who(),items,limSnap:sources.map(s=>({id:s.id,limit:+s.limit||0}))};batches.unshift(b);batches=batches.slice(0,200);A.bid=b.id;
  const S=new Set(items.map(x=>x.id));entries.forEach(e=>{if(S.has(e.id))e.sentBid=b.id});saveE();
  sources.forEach(s=>{if(used[s.id]!=null)s.limit=Math.max(0,(+s.limit||0)-used[s.id])});saveS();saveB();
  logA('batch','ارسال و انتقال به پیگیری',dates(b.date).fa+' | '+fmt(items.length)+' واریزی | '+fmt(sum(items))+' تومان',{bid:b.id});
  if(!quiet)toast(fmt(items.length)+' واریزی به پیگیری رفت','','برگرداندن',()=>undoCommit(b.id));
  dockPaint();return b}
function undoCommit(bid){const b=batches.find(x=>x.id===bid);if(!b)return;
  entries.forEach(e=>{if(e.sentBid===bid)delete e.sentBid});(b.limSnap||[]).forEach(o=>{const s=sources.find(x=>x.id===o.id);if(s)s.limit=o.limit});
  batches=batches.filter(x=>x.id!==bid);if(alloc&&alloc.bid===bid)delete alloc.bid;saveE();saveS();saveB();
  logA('uncommit','برگرداندن ارسال',dates(b.date).fa+' | '+fmt(b.items.length)+' واریزی');toast('ارسال برگشت؛ واریزی‌ها دوباره در تقسیم هستند');
  if(cur==='batch')go('split1');else render()}
const autoTrack=()=>{if(txtGen||!expCtx||!expCtx.track)return;if(expCtx.parts)commitParts(expCtx.parts);else if(expCtx.A===alloc)commitAlloc(alloc)};
/* ---------- گام‌ها: ثبت ← تقسیم ← پیگیری ← بایگانی ---------- */
function flowState(d){d=d||dateVal;const has=entries.some(e=>e.entryDate===d),un=entries.filter(e=>e.entryDate===d&&!e.sentBid).length,bs=batches.filter(b=>b.date===d),op=bs.filter(b=>!b.closed).length,cl=bs.filter(b=>b.closed).length;
  const step=!has?1:un&&!bs.length?(cur==='split1'||cur==='split3'?2:1):op?3:un?2:cl?4:1;return{has,un,bs:bs.length,op,cl,step}}
function ring(c,size){const p=c.all?c.ok/c.all*100:0,f=c.all?c.fail/c.all*100:0;return `<div class="ring" style="--s:${size||64}px;background:conic-gradient(var(--ok) 0 ${p}%,var(--red) ${p}% ${p+f}%,var(--ringbg) ${p+f}% 100%)"><span><b>${toFa(Math.round(p))}٪</b></span></div>`}
/* ---------- صفحه پیگیری ---------- */
let gQ='',gF='all';
function gResults(){const q=gQ.trim(),qn=norm(q),qd=toEn(q).replace(/\D/g,''),D3=qd.length>=3,R=[];if(!q)return R;
  const setHit=S=>(S||[]).some(z=>norm(z.name).includes(qn)||(D3&&(String(z.inv||'').includes(qd)||String(z.phone||'').includes(qd)||String(z.amount).includes(qd))));
  batches.forEach(b=>b.items.forEach((x,i)=>{const hit=[x.name,x.code,x.src,x.bank].some(v=>norm(v).includes(qn))||(D3&&(String(x.amount).includes(qd)||String(x.total||'').includes(qd)||(x.iban||'').includes(qd)||String(x.tn||'').includes(qd)||String(x.code||'').includes(qd)))||setHit(x.settles);
    if(hit)R.push({k:'b',b,x,i,date:b.date,st:x.st})}));
  validated().filter(r=>r.full).forEach(r=>{const hit=[r.name,r.code].some(v=>norm(v).includes(qn))||(D3&&(String(r.total).includes(qd)||String(r.code||'').includes(qd)))||setHit(r.settles);if(hit)R.push({k:'f',r,date:r.entryDate,st:'ok'})});
  return R.sort((a,b)=>a.date<b.date?1:-1)}
function gHTML(){const all=gResults(),c={all:all.length,ok:0,fail:0,pending:0};all.forEach(z=>c[z.st]++);const L=all.filter(z=>gF==='all'||z.st===gF),q=gQ.trim();
  let h=`<div class="chips">${[['all','همه'],['ok','تسویه شده'],['fail','ناموفق'],['pending','در انتظار']].map(([k,t])=>`<button class="chip${k==='fail'?' r':''}${gF===k?' on':''}" data-act="gFilter" data-f="${k}">${t} ${fmt(c[k])}</button>`).join('')}</div>`;
  if(!L.length)return h+`<div class="card empty">${ic('search')}<b>چیزی با «${esc(q)}» پیدا نشد</b>نام، چند رقم از مبلغ، شماره فاکتور، شماره پیگیری یا شبا را امتحان کنید.</div>`;
  h+=`<div class="sres"><span>${ic('search')} <b>«${esc(q)}»</b> — ${fmt(L.length)} واریزی، ${fmt(L.reduce((s,z)=>s+(z.k==='b'?z.x.amount:z.r.total),0))} تومان</span></div>`;
  L.forEach(z=>{if(z.k==='b'){const x=z.x,S=ST[x.st];h+=`<button class="gres ${x.st}" data-act="itOpen" data-b="${z.b.id}" data-i="${z.i}"><span class="tx"><span class="nmh"><b>${hl(fullName(x),q)}</b>${holdLine(x)}</span><small>${relDay(z.date)}، ${dates(z.date).fa} — ${hl(x.src,q)}${x.code?' — فاکتور '+hl(toEn(x.code),q):''}</small>${x.tn?`<small>پیگیری <bdi dir="ltr">${hl(x.tn,q)}</bdi>${x.time?'، ساعت '+toFa(x.time):''}</small>`:''}${(x.settles||[]).length?`<small>${esc(x.settles.map(setLine).join('؛ '))}</small>`:''}</span><span class="v"><b>${fmt(x.amount)}</b><span class="pill ${x.st==='ok'?'okp':x.st==='fail'?'rd':'gd'}">${x.st==='ok'?'تسویه شده':S[0]}</span>${z.b.closed?'<small>بایگانی</small>':''}</span></button>`}
    else{const r=z.r;h+=`<button class="gres ok" data-act="edit" data-id="${r.id}"><span class="tx"><b>${hl(fullName(r),q)}</b><small>${relDay(z.date)}، ${dates(z.date).fa} — تسویه با مشتری</small><small>${esc(r.settles.map(setLine).join('؛ '))}</small></span><span class="v"><b>${fmt(r.total)}</b><span class="pill okp">تسویه با مشتری</span></span></button>`}});
  return h}
function trowHTML(x,q,qd,b){if(!b.closed)return tkRow(x,q,qd,b);const hit=qd&&qd.length>=3&&String(x.amount).includes(qd);
  if(!b.closed)return `<div class="tc ${x.st}"><div class="r1"><div class="tx"><span class="nmh"><b>${q?hl(x.name,q):esc(x.name)}</b>${holdLine(x)}</span><small>${x.code?'فاکتور '+esc(toEn(x.code))+'، ':''}${esc(x.bank)}، شبا <bdi dir="ltr">…${esc(x.iban.slice(-4))}</bdi>${x.requeued?'، <span style="color:var(--pri)">برای واریز مجدد منتقل شد</span>':''}</small></div><div class="am">${hit?'<mark>'+fmt(x.amount)+'</mark>':fmt(x.amount)}</div>
  <button class="tb ok${x.st==='ok'?' on':''}" data-act="tkSet" data-i="${x.i}" data-st="ok" aria-label="انجام شد">${ic('check')}</button><button class="tb no${x.st==='fail'?' on':''}" data-act="tkSet" data-i="${x.i}" data-st="fail" aria-label="انجام نشد">×</button></div>
  <div class="r2"><input class="tni ltr" data-tn="${x.i}" inputmode="numeric" enterkeyhint="done" autocomplete="off" placeholder="شماره پیگیری" value="${esc(x.tn||'')}">
  <button class="mb${x.time?' on':''}" data-act="tkTime" data-i="${x.i}">${ic('clock')}<span>${x.time?toFa(x.time):'ساعت'}</span></button>
  <label class="mb${x.img?' on':''}">${ic('cam')}<span>${x.img?'رسید ✓':'رسید'}</span><input type="file" accept="image/*" data-img="${x.i}"></label>
  ${x.img?`<button class="mb" data-act="viewImg" data-b="${b.id}" data-id="${x.id}" aria-label="دیدن رسید">${ic('eye')}</button>`:''}<button class="mb" data-act="itOpen" data-b="${b.id}" data-i="${x.i}" aria-label="جزئیات بیشتر">⋯</button></div></div>`;
const det=[x.tn?'پیگیری <bdi dir="ltr">'+esc(x.tn)+'</bdi>':'',x.time?'ساعت '+toFa(x.time):'',x.img?'📎 رسید':''].filter(Boolean).join('، ');
  return `<div class="trow ${x.st}"><div class="tx" data-act="itOpen" data-b="${b.id}" data-i="${x.i}"><span class="nmh"><b>${q?hl(x.name,q):esc(x.name)}</b>${holdLine(x)}</span><small>${det?`<span class="det">${det}</span>`:`${x.code?'فاکتور '+esc(toEn(x.code))+'، ':''}${esc(x.bank)}، شبا <bdi dir="ltr">…${esc(x.iban.slice(-4))}</bdi>`}${x.requeued?'، <span style="color:var(--pri)">برای واریز مجدد منتقل شد</span>':''}</small></div><div class="am">${qd&&qd.length>=3&&String(x.amount).includes(qd)?'<mark>'+fmt(x.amount)+'</mark>':fmt(x.amount)}</div>
  ${b.closed?stMark(x.st):`<button class="tb ok${x.st==='ok'?' on':''}" data-act="tkSet" data-i="${x.i}" data-st="ok" aria-label="انجام شد">${ic('check')}</button><button class="tb no${x.st==='fail'?' on':''}" data-act="tkSet" data-i="${x.i}" data-st="fail" aria-label="انجام نشد">×</button>`}</div>`}
function refreshBatch(){const y=window.scrollY;render();const t=$('tlist');if(t)t.innerHTML=tlistHTML();window.scrollTo(0,y)}
/* ---------- جزئیات هر واریزی: شماره پیگیری، ساعت، عکس ---------- */
/* v60.3: پنل جزئیات واریز بانکی (از رسید) — بازطراحی: بدون دکمه‌های سه‌گانه وضعیت؛ با شماره پیگیری «انجام شد» می‌شود،
   «انجام نشد» یک گزینه آرام پایین پنل است. شماره پیگیری دکمه پاک کردن دارد، ساعت با «الان»، عکس‌ها همین‌جا (چند عکس، دوربین) بدون بستن پنل. */
const itStLab=(st,tn)=>st==='fail'?['f','انجام نشد']:st==='ok'||tn?['k','انجام شد']:['w','در انتظار پیگیری'];
function itStPaint(){const t=$('itn'),p=$('itstp');if(!t||!p)return;const s=itStLab(tmpSt,t.value.trim());p.className='itst '+s[0];p.querySelector('b').textContent=s[1];const c=$('itnx');if(c)c.classList.toggle('hide',!t.value)}
function itGalHTML(){const c=galCtx();if(!c)return '';const K=c.keys;
  return K.map((k,i)=>`<button class="galt" data-act="galView" data-i="${i}" aria-label="دیدن عکس ${toFa(i+1)}"><span class="galim" id="gal${i}"></span><i>${toFa(i+1)}</i></button>`).join('')+galAddHTML(c)}
async function openItem(bid,i){const b=batches.find(z=>z.id==bid);if(!b)return;const x=b.items[+i];if(!x)return;batchId=b.id;itemIdx=+i;tmpSt=x.st==='fail'?'fail':x.st;tmpImg=undefined;GAL={k:'it',eid:x.id};
  const s0=itStLab(x.st,x.tn);
  sheet(`<div class="sh-h"><div><b>${esc(x.name)}</b><small class="shsub">واریز بانکی${x.src?' · '+esc(x.src):''}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="itf">
  <div class="ithero"><b>${fmt(x.amount)}<i>تومان</i></b><span class="ithc">${x.bank?bankBadge(x.bank)+'<span>'+esc(x.bank)+'</span>':''}</span><span class="itst ${s0[0]}" id="itstp"><i></i><b>${s0[1]}</b></span></div>
  <div class="itg"><label class="itr" for="itn"><span>شماره پیگیری</span><span class="itv"><input id="itn" class="ltr" inputmode="numeric" autocomplete="off" enterkeyhint="done" value="${esc(x.tn||'')}" placeholder="شماره پیگیری"><button type="button" class="itx${x.tn?'':' hide'}" id="itnx" data-act="itTnClr" aria-label="پاک کردن شماره پیگیری">×</button></span></label>
  <label class="itr" for="itt"><span>ساعت واریز</span><span class="itv"><input id="itt" type="time" class="ltr" value="${esc(x.time||'')}"><button type="button" class="itnow" data-act="itNow">الان</button></span></label></div>
  <div class="ith">رسید <i>${itImgs(b,x).length?toFa(itImgs(b,x).length)+' عکس · برای بزرگ‌نمایی بزنید':'یک یا چند عکس'}</i></div>
  <div class="galg itgal" id="itgal">${itGalHTML()}</div>
  <div class="ith">یادداشت <i>اختیاری</i></div>
  <div class="itg"><input id="itno" class="itno" value="${esc(x.note||'')}" placeholder="توضیح (اختیاری)"></div>
  <button class="xgo" data-act="itSave">${ic('check')} ${cur==='ent'&&tmpSt!=='fail'?'تأیید واریز':'ذخیره'}</button>
  <button class="itfail" data-act="itFail">${tmpSt==='fail'?'برگرداندن به «در انتظار»':'این واریز انجام نشد'}</button>${!b.closed&&typeof pceOk==='function'&&pceOk(x.id)?`<button class="link itless" data-act="pceOpen" data-id="${x.id}">ویرایش مبلغ این بانک (کم یا زیاد)</button>`:''}</div>`);
  galThumbs();
  $('itn').oninput=()=>{$('itn').value=toEn($('itn').value).replace(/[^\dA-Za-z\-]/g,'');if($('itn').value&&tmpSt!=='ok')tmpSt='ok';itStPaint()};
}
async function saveItem(){const b=curB();if(!b)return;const x=b.items[itemIdx];x.tn=toEn($('itn').value).trim();x.time=$('itt').value;x.note=clean($('itno').value);
  x.st=tmpSt==='fail'?'fail':x.tn||tmpSt==='ok'||cur==='ent'?'ok':'pending';/* v68.8: از صفحه جزئیات واریزی دکمه = «تأیید واریز» */x.at=new Date().toISOString();
  if(tmpImg===null){await imgDel(ikey(b,x));x.img=false}else if(typeof tmpImg==='string'){const ok=await imgPut(ikey(b,x),tmpImg);if(ok)x.img=true;else toast('حافظه پر است؛ عکس ذخیره نشد',true)}
  saveB();GAL=null;closeSheet();if(cur==='day')render();else if(cur==='ent'){const v=$('view'),y=v.scrollTop;render();v.scrollTop=y}else refreshBatch();toast(x.st==='ok'?'ذخیره شد · انجام شد ✓':x.st==='fail'?'ذخیره شد · انجام نشد':'ذخیره شد')}
function viewImg(bid,id){const b=batches.find(z=>z.id==bid),x=b&&b.items.find(z=>z.id==id);if(!x)return;openGal({k:'it',eid:x.id})}
/* ---------- بایگانی روزانه ---------- */
const fullSettled=iso=>validated().filter(r=>r.entryDate===iso&&r.full);
const dayBatches=iso=>batches.filter(b=>b.date===iso&&b.closed);
function dayGroups(iso){const by={};dayBatches(iso).forEach(b=>b.items.forEach(x=>(by[x.src]=by[x.src]||[]).push({...x,bid:b.id})));return Object.keys(by).map(k=>({name:k,rows:by[k]}))}
function dayTxt(iso,G0,FS0,T0){const G=G0||dayGroups(iso),D=dates(iso),it=G.flatMap(g=>g.rows),c=bStat({items:it});
  const sentN=it.filter(x=>x.st&&x.st!=='none').length;let t=Bo('مطلا | '+(T0||'لیست روزانه واریز'))+'\nتاریخ واریز: '+D.fa+'  |  '+D.en+'\nتعداد: '+toFa(c.all)+' واریزی'+(sentN?' (موفق '+toFa(c.ok)+(c.fail?'، ناموفق '+toFa(c.fail):'')+(c.pending?'، در انتظار '+toFa(c.pending):'')+')':'')+'\n'+Bo('مجموع کل: '+N(c.sum)+' تومان')+(sentN?'\n'+Bo('واریز شده: '+N(c.okSum)+' تومان'):'')+'\n'+DLINE+'\n';
  G.forEach(g=>{const gs=k=>g.rows.filter(x=>x.st===k);t+='\n'+Bo('◆ منبع واریزی: '+g.name)+'\nتعداد: '+toFa(g.rows.length)+'  |  جمع: '+N(sum(g.rows))+' تومان\n'+[['ok','✅ تسویه شده'],['fail','❌ ناموفق'],['pending','⏳ در انتظار'],['none','⚪ ارسال نشده']].filter(([k])=>gs(k).length).map(([k,l])=>l+': '+toFa(gs(k).length)+' ('+N(sum(gs(k)))+' تومان)').join('  |  ')+'\n'+LINE+'\n';
    g.rows.forEach((x,i)=>{t+='\n'+Bo(toFa(i+1)+'. '+accName(x))+'\nشماره فاکتور: '+(toEn(x.code||'')||'—')+'\nمبلغ: '+Bo(N(x.amount)+' تومان')+'\nشماره شبا:\n'+Mo(ibanSp(x.iban))+(hnidOf(x)?'\nکد ملی صاحب حساب: '+Mo(hnidOf(x)):'')+(x.settled?'\nمبلغ کل: '+N(x.total)+' تومان\nنحوه تسویه:\n'+x.settles.map(z=>'• '+setLine(z)).join('\n')+'\n• باقی‌مانده از طریق بانک: '+N(x.amount)+' تومان':'')+'\nوضعیت: '+ST[x.st][1]+' '+ST[x.st][0]+'\nنوع تسویه: '+setType(x)+(x.tn?'\nشماره پیگیری: '+Mo(x.tn):'')+(x.time?'\nساعت واریز: '+x.time:'')+(x.note?'\nیادداشت: '+x.note:'')+'\n\n'+LINE+'\n'});
    t+=Bo('◆ جمع '+g.name+': '+N(sum(g.rows))+' تومان')+'\n'});
  const F=FS0||fullSettled(iso);if(F.length){t+='\n'+Bo('◆ تسویه کامل از طریق مشتری ('+toFa(F.length)+')')+'\n'+LINE+'\n';F.forEach((r,i)=>{t+='\n'+Bo(toFa(i+1)+'. '+accName(r))+'\nشماره فاکتور: '+(toEn(r.code||'')||'—')+'\nمبلغ کل: '+N(r.total)+' تومان\nنحوه تسویه:\n'+r.settles.map(z=>'• '+setLine(z)).join('\n')+'\n\n'+LINE+'\n'})}
  return t+'\n'+DLINE+'\n'+Bo('مجموع کل: '+N(c.sum)+' تومان')+'\n'+Bo('واریز شده: '+N(c.okSum)+' تومان')+(c.fail?'\nناموفق: '+toFa(c.fail)+' واریزی':'')+'\n'}
function dayXlsx(iso,G0,FS0){const G=G0||dayGroups(iso),D=dates(iso),wb=XLSX.utils.book_new();wb.Workbook={Views:[{RTL:true}]};const used={};
  const nm=n=>{let b=n.replace(/[\\\/?*\[\]:]/g,'').slice(0,28)||'sheet',k=b,i=1;while(used[k])k=b+(++i);used[k]=1;return k};
  const a=[['منبع','تعداد','جمع (تومان)','موفق','ناموفق','تاریخ شمسی','تاریخ میلادی']];G.forEach(g=>{const c=bStat({items:g.rows});a.push([g.name,c.all,c.sum,c.ok,c.fail,D.fa,D.iso])});
  const s=XLSX.utils.aoa_to_sheet(a);s['!cols']=[{wch:18},{wch:8},{wch:18},{wch:8},{wch:8},{wch:16},{wch:14}];XLSX.utils.book_append_sheet(wb,s,nm('خلاصه'));
  G.forEach(g=>{const r=[['ردیف','نام','شماره فاکتور','مبلغ (تومان)','بانک مقصد','شماره شبا','وضعیت','نوع تسویه','شماره پیگیری','ساعت واریز','یادداشت','منبع','تاریخ']];
    g.rows.forEach((x,i)=>r.push([i+1,x.name,x.code,x.amount,x.bank,x.iban,ST[x.st][0],setType(x),x.tn||'',x.time||'',x.note||'',g.name,D.fa]));r.push(['','جمع','',sum(g.rows),'','','','','','','','','']);
    const w=XLSX.utils.aoa_to_sheet(r);w['!cols']=[{wch:6},{wch:22},{wch:12},{wch:16},{wch:12},{wch:30},{wch:12},{wch:20},{wch:20},{wch:10},{wch:20},{wch:14},{wch:14}];for(let k=2;k<=r.length;k++)if(w['D'+k])w['D'+k].z='#,##0';XLSX.utils.book_append_sheet(wb,w,nm(g.name))});
  if(FS0&&FS0.length){const f=[['ردیف','نام','شماره فاکتور','مبلغ کل (تومان)','نوع تسویه','نحوه تسویه']];FS0.forEach((x,i)=>f.push([i+1,x.name,x.code||'',x.total,setType(x),(x.settles||[]).map(setLine).join('؛ ')]));const w=XLSX.utils.aoa_to_sheet(f);w['!cols']=[{wch:6},{wch:22},{wch:12},{wch:16},{wch:20},{wch:50}];XLSX.utils.book_append_sheet(wb,w,nm('تسویه با مشتری'))}
  return XLSX.write(wb,{bookType:'xlsx',type:'array'})}
function openDayExport(iso){sheet(`<div class="sh-h"><b>خروجی لیست روزانه — ${dates(iso).fa}</b><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <button class="opt big" data-act="dayText">${ic('copy')}<span><b>متن کامل با شماره پیگیری</b><small>برای تلگرام، واتس‌اپ یا بایگانی</small></span></button>
  <button class="opt big" data-act="dayPdf">${ic('paste')}<span><b>PDF با رسیدها</b><small>جدول کامل + عکس رسیدها، بعد «چاپ» ← ذخیره PDF</small></span></button>
  <button class="opt big" data-act="dayXls"${typeof XLSX==='undefined'?' disabled':''}>${ic('list')}<span><b>Excel</b><small>${typeof XLSX==='undefined'?'برای Excel اینترنت لازم است':'یک برگه برای هر منبع'}</small></span></button>`)}
function tkReportText(b){const c=bStat(b),f=b.items.filter(x=>x.st==='fail'),p=b.items.filter(x=>x.st==='pending');
  let t=Bo('مطلا | گزارش پیگیری واریز')+'\nتاریخ لیست: '+dates(b.date).fa+'\nموفق: '+toFa(c.ok)+' از '+toFa(c.all)+'  —  '+Bo(N(c.okSum)+' تومان')+'\n';
  if(f.length){t+='\n'+Bo('ناموفق ('+toFa(f.length)+'):')+'\n';f.forEach((x,i)=>t+=toFa(i+1)+'. '+accName(x)+' — '+N(x.amount)+' تومان — '+x.src+'\n'+Mo(ibanSp(x.iban))+'\n')}
  if(p.length){t+='\n'+Bo('در انتظار تأیید ('+toFa(p.length)+'):')+'\n';p.forEach((x,i)=>t+=toFa(i+1)+'. '+accName(x)+' — '+N(x.amount)+' تومان\n')}
  return t}

/* ============ تخصیص منبع‌به‌منبع ============ */
let drafts=ls.get('m_drafts',{}),partId=null,aSt=null;
const saveD=()=>ls.set('m_drafts',drafts);
/* هر لیست = یک تاریخ واریز (ldKey)، حتی اگر واریزی‌ها در روزهای مختلف ثبت شده باشند.
   تخصیص‌های قدیمی در drafts زیر تاریخ ثبت مانده‌اند؛ عضویت هر تخصیص از تاریخ واریز ردیف‌هایش خوانده می‌شود، پس داده جابه‌جا نمی‌شود. */
const vMap=()=>{const V=validated();if(vMap.V!==V){vMap.V=V;vMap.M=new Map(V.map(r=>[r.id,r]))}return vMap.M};
const partIn=(p,k,M)=>{const pp=partPay(p,M);if(pp)return pp===k;return (p.ids||[]).some(id=>{const r=M.get(id);return r&&PD(r)===k})};
function parts(k){k=k||ldKey;const M=vMap(),out=[];for(const d in drafts)(drafts[d]||[]).forEach(p=>{if(p&&p.src&&partIn(p,k,M))out.push(p)});return out.sort((a,b)=>String(a.at||'').localeCompare(String(b.at||''))||a.id-b.id)}
const allParts=()=>Object.values(drafts).flatMap(a=>(a||[]).filter(p=>p&&p.src));
function addPart(p,k){k=k||ldKey;p.pay=k;drafts[k]=(drafts[k]||[]).concat([p])}
function delPart(p){for(const d in drafts){const a=drafts[d];if(a&&a.includes(p))drafts[d]=a.filter(z=>z!==p)}}
const findPart=id=>allParts().find(p=>p.id===id);
const partRows=p=>{const m=vMap();return p.ids.map(id=>m.get(id)).filter(Boolean)};
const methLabel=p=>methLabel0(p)+((p.param||{}).count?'، '+fmt(p.param.count)+' واریزی':'');
function remainList(){const used=new Set(parts().filter(p=>!(aSt&&aSt.editPid===p.id)).flatMap(p=>p.ids));return splitList().filter(r=>!used.has(r.id))}
const methLabel0=p=>{const q=p.param||{};return p.method==='amount'?'سقف '+fmt(q.amount):p.method==='range'?(q.min?'از '+fmt(q.min):'')+(q.max?' تا '+fmt(q.max):''):p.method==='bank'?'هم‌بانک: '+(q.bank||''):'انتخاب دستی'};
const calB=iso=>{const D=dates(iso);return `<span class="cal2"><b>${toFa(D.jd)}</b><small>${JM[D.jm-1]}</small></span>`};
function openSplitPick(){closeSheet();go('split1')}
const lbar=()=>`<button class="lbar" data-act="splitPick">${calB(dateVal)}<span class="tx"><small>لیست در حال تقسیم</small><b>${relDay(dateVal)}، ${dates(dateVal).fa}</b></span><span class="chg">تغییر لیست</span></button>`;
const fwd=()=>ic('back').replace('class="i"','class="i flip"');
let spTab='split';
let arcQ='',arcD='';
/* داده و کارت فشرده هر لیست (بر اساس تاریخ واریز) — مشترک بین «لیست‌ها» و «تاریخچه» */
function listsData(){const days={},CL=new Set();AM=AM||allocMap();batches.forEach(b=>{if(b.closed)b.items.forEach(i=>CL.add(i.id))});validated().forEach(r=>{const k=PD(r);(days[k]=days[k]||[]).push(r)});
  return Object.keys(days).sort().reverse().map(iso=>{const R=days[iso],ok=R.filter(r=>stOf(r.id)==='ok'||r.full),fl=R.filter(r=>stOf(r.id)==='fail'),closed=R.some(r=>CL.has(r.id)),eds=[...new Set(R.map(r=>r.entryDate))].sort(),una=R.filter(r=>!r.full&&r.level<2&&!AM.get(r.id)),sent=R.filter(r=>r.sentBid),bad=R.filter(r=>r.level===2);const done=R.length>0&&ok.length===R.length;return{iso,R,ok,fl,closed,done,eds,una,sent,bad}})}
const listCard=d=>{const D=dates(d.iso),pc=d.R.length?d.ok.length/d.R.length*100:0,reg=d.eds.length===1&&d.eds[0]===d.iso?'':'ثبت '+d.eds.map(e=>relDay(e)).join('، ')+' · ';return `<button class="arcd${d.done?' ok':''}" data-act="arcDay" data-iso="${d.iso}"><span class="cal2"><b>${toFa(D.jd)}</b><small>${JM[D.jm-1]}</small></span><span class="tx"><b>${esc(pdHead(d.iso))}</b><small>${esc(reg)}${fmt(d.R.length)} واریزی · ${fmt(d.ok.length)} تسویه${d.fl.length?'، '+fmt(d.fl.length)+' ناموفق':''}${d.closed?' · بایگانی شده':''}${!d.done&&d.una.length?' · <em class="lcu">'+fmt(d.una.length)+' تخصیص نیافته</em>':''}${d.bad.length?' · <em class="lcb">'+fmt(d.bad.length)+' خطادار</em>':''}</small><span class="ptbar" style="width:100%;margin-top:6px"><i class="ok" style="width:${pc}%"></i><i class="no" style="width:${d.R.length?d.fl.length/d.R.length*100:0}%"></i></span></span><span class="v">${fmt(sum(d.R))}<small>${d.done?'تسویه کامل ✓':'در جریان'}</small></span></button>`};
/* v62.6 (خواسته صاحب اپ): جستجوی «لیست‌های واریز» مثل جستجوی صفحه اول — تاریخ لیست‌ها را فیلتر می‌کند،
   هر عبارت دیگر (نام، فاکتور، تلفن، مبلغ، شبا، کارت، منبع، پیگیری…) واریزی‌ها را با همان تطبیق صفحه اول نشان می‌دهد */
let arcN=120;
function arcRows(q0){const q=toEn(String(q0||'').trim()).toLowerCase(),qd=q.replace(/\D/g,'');if(!q)return [];AM=AM||allocMap();const BI=new Map();batches.forEach(b=>b.items.forEach(it=>{if(!BI.has(it.id))BI.set(it.id,{b,it})}));
  return validated().filter(x=>{const H=findHayC(x,AM.get(x.id),BI);return H.t.includes(q)||(!/\d/.test(q)&&srHitS(H.sr||(H.sr=srN(H.t)),srQ(q0)))||(qd.length>=2&&/^[\d\s,.\-\/+]+$/.test(q)&&H.d.some(v=>v.includes(qd)))})
   .sort((a,b)=>{const ka=PD(a),kb=PD(b);return ka<kb?1:ka>kb?-1:(b.id-a.id)})}
function arcRowsHTML(all){if(!all.length)return `<div class="bempty">${ic('search')}<b>چیزی پیدا نشد</b><span>نام، فاکتور، تلفن، مبلغ یا بخشی از شبا را امتحان کنید</span></div>`;
  const AN=liteCap(all.length,arcN,12),L=all.slice(0,AN);let h=`<div class="spsec"><div><b>نتیجه جستجو</b><small>${fmt(all.length)} واریزی · ${fmt(sum(all))} تومان</small></div></div>`,last=null;
  L.forEach(x=>{const k=PD(x);if(k!==last){if(last!==null)h+='</div>';last=k;const dl=all.filter(z=>PD(z)===last);h+=`<div class="fday sticky pd hit"><span>${esc(pdHead(last))}</span><small>${fmt(dl.length)} واریزی · <b>${fmt(sum(dl))}</b> تومان</small></div><div class="blist fcard hit">`}h+=homeRow(x)});if(last!==null)h+='</div>';
  return h+(all.length>AN?`<button class="btn sec" style="width:100%;margin-top:10px" data-act="arcMore">نمایش بیشتر (${fmt(all.length-AN)} مورد دیگر)</button>`:'')}
/* v62.7: هنگام تایپ فقط نتیجه‌ها (#arcRes) عوض می‌شود؛ خانه جستجو دوباره ساخته نمی‌شود تا صفحه‌کلید عددی آیفون به حروف نپرد */
function vArch(){return `<div class="fsearch">${ic('search')}<input id="arq" type="search" placeholder="نام، فاکتور، تلفن، مبلغ، شبا یا تاریخ…" value="${esc(arcQ)}" autocomplete="off" enterkeyhint="search"><button class="x${arcQ?'':' hide'}" data-act="arcClr" aria-label="پاک کردن">×</button><button class="fcal${arcD?' on':''}" data-act="arcCal" aria-label="انتخاب تاریخ">${ic('cal')}</button></div><div id="arcRes">${arcBody()}</div>`}
let arcMo=new Set();
const arcMK=iso=>{const D=dates(iso);return D.jy*100+D.jm};
/* v79.5 (خواسته صاحب اپ: «زیرشاخه هر ماه مرتب‌تر»): روزهای داخل یک ماه = ردیف‌های فشرده یک‌خطی داخل همان کارت ماه
   (بدون تورفتگی و قاب جدا؛ سال و «بایگانی شده» تکراری حذف؛ نوار پیشرفت فقط برای لیستی که هنوز کامل نشده) */
const listRowM=d=>{const D=dates(d.iso),pc=d.R.length?d.ok.length/d.R.length*100:0,wd=(D.wd||'').replace(/\s*\d.*$/,''),reg=d.eds.length===1&&d.eds[0]===d.iso?'':' · ثبت '+d.eds.map(e=>dates(e).wd||relDay(e)).join('، ');
  return `<button class="armr${d.done?' ok':''}" data-act="arcDay" data-iso="${d.iso}"><span class="armd"><b>${toFa(D.jd)}</b><small>${esc(wd)}</small></span><span class="tx"><b>${fmt(d.R.length)} واریزی${d.fl.length?' · <em class="lcb">'+fmt(d.fl.length)+' ناموفق</em>':''}${!d.done&&d.una.length?' · <em class="lcu">'+fmt(d.una.length)+' تخصیص نیافته</em>':''}</b><small>${esc(reg.replace(/^ · /,''))||'ثبت همان روز'}</small>${d.done?'':`<span class="ptbar"><i class="ok" style="width:${pc}%"></i></span>`}</span><span class="v">${fmt(sum(d.R))}<small>${d.done?ic('check')+'تسویه':'در جریان'}</small></span></button>`};
function arcMonthsHTML(LF){const cm=arcMK(todayISO()),G=[];LF.forEach(d=>{const k=arcMK(d.iso),g=G[G.length-1];if(g&&g.k===k)g.L.push(d);else G.push({k,L:[d]})});
  return G.map(g=>{if(g.k>=cm)return g.L.map(listCard).join('');
    const jy=Math.floor(g.k/100),jm=g.k%100,R=g.L.flatMap(d=>d.R),dn=g.L.filter(d=>d.done).length,all=dn===g.L.length,op=arcMo.has(g.k),pc=R.length?R.filter(r=>stOf(r.id)==='ok'||r.full).length/R.length*100:0;
    return `<div class="armo${op?' open':''}${all?' ok':''}" data-mo="${g.k}"><button class="armh" data-act="arcMo" data-mo="${g.k}" aria-expanded="${op}"><span class="cal2"><b>${JM[jm-1]}</b><small>${toFa(jy)}</small></span><span class="tx"><b>واریزهای ${JM[jm-1]} ${toFa(jy)}</b><small>${fmt(g.L.length)} لیست · ${fmt(R.length)} واریزی</small><span class="ptbar" style="width:100%;margin-top:6px"><i class="ok" style="width:${pc}%"></i></span></span><span class="v">${fmt(sum(R))}<small>${all?'تسویه کامل ✓':fmt(g.L.length-dn)+' در جریان'}</small></span><i class="chev">${ic('back')}</i></button><div class="armb"><div class="armi">${op?g.L.map(listRowM).join(''):''}</div></div></div>`}).join('')}
function arcBody(){const aq=arcD||qDate(arcQ),tq=!aq&&arcQ.trim()?arcQ:'';if(tq)return arcRowsHTML(arcRows(tq));/* v99.1: جستجوی متنی به فهرست لیست‌ها نیازی ندارد (قبلاً هر بار ساخته می‌شد) */
  const L=listsData(),card=listCard,LF=aq?L.filter(d=>d.iso===aq||d.eds.includes(aq)):L,open=LF.filter(d=>!d.done),done=LF.filter(d=>d.done);
  const top=`${tq?arcRowsHTML(arcRows(tq)):''}${tq?'':aq?`<div class="fdate">${ic('cal')} لیست‌های ${esc(relDay(aq))}، ${esc(dates(aq).fa)}<button data-act="arcClr" aria-label="حذف">×</button></div>`:''}${aq&&!LF.length?'<div class="spempty" style="padding:20px 8px"><b>برای این تاریخ لیستی نیست</b></div>':''}`;
  if(tq)return top;
  /* همه لیست‌ها به ترتیب تاریخ واریز، جدیدترین بالا؛ هر لیست همه واریزی‌های آن روز واریز است */
  /* v66.6 (خواسته صاحب اپ): لیست‌های ماه جاری (و ماه‌های بعد) باز می‌مانند؛ ماه‌های گذشته هر کدام یک کارت ماه فشرده‌اند
     که با لمس، لیست‌های آن ماه با انیمیشن زیرش باز می‌شوند و با لمس دوباره به کارت ماه برمی‌گردند. با فیلتر تاریخ گروه‌بندی نمی‌شود. */
  return top+(LF.length?`<div class="spsec"><div><b>لیست‌ها</b><small>${fmt(LF.length)} لیست · ${fmt(open.length)} در جریان · جدیدترین بالا</small></div></div>${aq?LF.map(card).join(''):arcMonthsHTML(LF)}`:'')+(!L.length?'<div class="spempty"><div class="spill">'+ic('list')+'</div><b>هنوز لیستی ثبت نشده</b><span>با «ورود حساب» در صفحه اول شروع کنید.</span></div>':'')}
