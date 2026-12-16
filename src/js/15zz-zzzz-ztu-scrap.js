// v132.6 خواسته صاحب اپ، ماندهٔ ترازو در همان سند به متفرقه می‌رود. فروش و حساب طرف هیچ ردیف اضافه‌ای ندارند.
const scrapEligible=r=>!!r&&r.k!=='متفرقه'&&r.g!=='f';
const scrapText=o=>o.scrap?'متفرقه برای ذوب: '+wFmt(o.scrap.w)+' گرم'+(o.scrap.n?' · '+qFmt(o.scrap.n)+' عدد':''):'';
const scrapCurrent=()=>sv?.qa?.x||sv?.qa;
const scrapWeight=o=>o.a?xrCalc(o,sv.rate).n:+o.w||0;
function scrapBalance(o){
  if(!o?.pc||!scrapBar(scrapKey(o)))return 0;
  const piece=abList(o).find(p=>p.key===String(o.pc)),used=scrapWeight(o);
  return piece&&used>0?Math.max(0,abR3(piece.av-used)):0
}
function scrapFields(o){
  if(!o.scrap||!scrapKey(o))return {};
  const s={...o.scrap};
  if(s.whole)s.w=abR3(s.whole-scrapWeight(o));
  return s.w>0?{scrap:s}:{}
}
function scrapH(){
  const o=scrapCurrent(),k=scrapKey(o);
  if(!k||!can('doc')||XA[k]?.k==='f')return '';
  const bar=scrapBar(k),left=bar?scrapBalance(o):0,s=scrapFields(o).scrap;
  if(bar&&!left&&!s)return '';
  if(!bar&&!s){
    if(!(scrapWeight(o)>0)||!['w','q','cnt'].includes(stSteps()[sv.qa.st||0]?.k))return '';
    const r=gdStockAll().get(k);if(!r||(GPU(k)?r.n<=(o.a&&o.a!=='gold'?+o.q:+o.cnt||0):r.w<=scrapWeight(o)))return ''
  }
  const msg=s?wFmt(s.w)+' گرم'+(s.n?' · '+qFmt(s.n)+' عدد':''):bar?'مانده '+wFmt(left)+' گرم':'وزن ترازو';
  return `<div class="scpLine${s?' on':''}"><button type="button" data-act="${bar||s?'scrapToggle':'scrapForm'}" aria-pressed="${!!s}"><i>${ic(s?'check':'skScrap')}</i><span>متفرقه برای ذوب<small>${msg}</small></span></button>
    <button type="button" data-act="scrapForm" aria-label="تعیین وزن ترازو">${ic('skScale')}</button></div>`
}
function scrapSet(o,s){
  if(s)o.scrap=s;else delete o.scrap;
  svKeep();stPaint()
}
ACT.scrapToggle=()=>{
  const o=scrapCurrent();if(!o||!can('doc'))return;
  if(scrapFields(o).scrap)return scrapSet(o,null);
  const w=scrapBalance(o);if(w>0)scrapSet(o,{w,whole:abR3(w+scrapWeight(o))})
};
const scrapLauncher=r=>`<button type="button" class="scpLaunch" data-act="scrapStock" data-k="${esc(r.k)}">${ic('swap')} انتقال به متفرقه برای ذوب ${ic('back')}</button>`;
function scrapDocError(){
  const parts=[...(sv.items||[]),...(sv.xr||[])].filter(o=>o.scrap);
  if(!parts.length)return '';
  const snapshot={id:'draft',type:'inv',at:ns(),date:sv.date,items:sv.items,xr:sv.xr.map(x=>({...x,n:xrCalc(x,sv.rate).n}))};
  const all=stockPreview(snapshot),rows=scrapRecords(snapshot);
  return stockIssue(all,gdC(),rows,{toEn,nzName,cuName,xrPh},scrapKind)
}
function stockPreview(snapshot){
  const c=svCu();if(!c)return custs;
  const txs=(c.txs||[]).filter(t=>String(t.id)!==String(sv.edit?.tx));
  if(snapshot){
    const old=sv.edit&&(c.txs||[]).find(t=>String(t.id)===String(sv.edit.tx));
    if(old)snapshot.at0=old.at0||old.at;
    txs.push(snapshot)
  }
  return custs.map(x=>x===c?{...c,txs}:x)
}
const scrapKind=k=>XA[k]?.k==='f'?'fx':GPU(k)?'count':gdCnt(k)?'both':'weight';
function scrapLimits(r,o,pc){
  const k=r.k;
  if(scrapBar(k)){
    const p=(o?abList(o):abBase('')).find(z=>z.key===pc&&!!z.sh===(k===STK_SH));
    return {w:o?scrapBalance(o):p?.av||0,n:0,p}
  }
  if(!o)return {w:r.w,n:r.n};
  const base=stockWalk(stockPreview(null),gdC()).get(k)||{w:0,n:0};
  const z={w:base.w,n:base.n};
  const sub=a=>{
    if(scrapKey(a)!==k)return;
    const s=a===o?null:a.scrap;
    z.w=abR3(z.w-(r.isX?0:scrapWeight(a))-(s?.w||0));
    z.n=abR3(z.n-(a.a&&a.a!=='gold'?+a.q||0:+a.cnt||0)-(s?.n||0))
  };
  sv.items.forEach((v,i)=>{if(o.a||i!==o.i)sub(v)});
  sv.xr.forEach((v,i)=>{if(!o.a||i!==o.i)sub(v)});
  sub(o);return z
}
function scrapOpen(r,o,pc){
  if(!scrapEligible(r))return;
  const {w,n,p}=scrapLimits(r,o,pc),bar=scrapBar(r.k),s=o&&scrapFields(o).scrap;
  if(bar&&!p)return toast('تکهٔ انتخاب‌شده دیگر موجود نیست',true);
  const counted=r.isX||r.cn&&n>0;
  const preset=s?.w||(bar&&w>0?w:'');
  const label=p?abNm(p):r.t;
  sheet(`<div class="sh-h"><div><b>متفرقه برای ذوب</b><small class="shsub">${esc(label)}</small></div><button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>
    <button type="button" class="xgo" data-act="scrapApply">${ic('check')}${o?'تأیید':'ثبت انتقال'}</button>
    <div id="scpForm">
      <div class="scpPath"><span>${stkIc(r)}${esc(r.t)}</span>${ic('back')}<span>${ic('skScrap')}متفرقه</span></div>
      <label>${ic('skScale')} وزن ترازو <input id="scpW" dir="ltr" inputmode="decimal" value="${esc(String(preset))}" placeholder="۰" autocomplete="off"> گرم</label>
      ${counted?`<label>${ic('skBox')} تعداد خروج <input id="scpN" dir="ltr" inputmode="numeric" value="${+s?.n||(r.isX||n===1?1:'')}" placeholder="۰" autocomplete="off"> عدد</label>`:''}
      <div class="sqpair" id="scpRest"></div>
      <small>${o?'همراه همین سند ثبت می‌شود. مبلغ و ماندهٔ مشتری تغییر نمی‌کند.':'فقط موجودی انبار تغییر می‌کند. این انتقال مستقل از سند فروش است.'}</small>
    </div>`);
  const root=$('scpForm');root.state={r,o,pc,w,n,at:p?.at};
  root.oninput=scrapRead;for(const el of root.querySelectorAll('input'))selOnFocus(el);
  scrapRead()
}
function scrapRead(){
  const root=$('scpForm');if(!root)return;
  const {r,w:max,n:available}=root.state,qty=$('scpN');
  const v=toEn($('scpW').value.trim()).replace(/[٫/]/g,'.'),q=qty?toEn(qty.value.trim()):'0';
  const w=+v,n=+q,rest=r.isX?available-n:abR3(max-w);
  const valid=/^(?:\d+|\d*\.\d{1,3})$/.test(v)&&w>0&&w<1e7&&rest>=0&&(!qty||/^\d+$/.test(q)&&n>0&&n<=available);
  root.querySelector('#scpRest').innerHTML=valid?
    `<div><small>ماندهٔ ${esc(r.t)}</small><b>${r.isX?qFmt(rest)+' عدد':wFmt(rest)+' گرم'}</b></div><div><small>ورود به متفرقه</small><b>${wFmt(w)} گرم</b></div>`:
    `<small>موجودی قابل انتقال ${r.isX?qFmt(available)+' عدد':wFmt(Math.max(0,max))+' گرم'}${!r.isX&&qty?' · '+qFmt(available)+' عدد':''}</small>`;
  $('sheet').querySelector('[data-act=scrapApply]').disabled=!valid;
  return valid?{w,n,countOnly:r.isX,title:r.t}:null
}
ACT.scrapForm=()=>{
  const o=scrapCurrent();if(!o||!can('doc'))return;
  const r=stkAll().find(z=>z.k===scrapKey(o));if(r)scrapOpen(r,o,String(o.pc||''))
};
ACT.scrapStock=d=>{
  if(!stkCan())return;
  const r=stkAll().find(z=>z.k===d.k);if(!scrapEligible(r))return;
  if(!scrapBar(r.k)||d.pc)return scrapOpen(r,null,d.pc||'');
  const P=abBase('').filter(z=>z.av>0&&!!z.sh===(r.k===STK_SH));
  sheet(`<div class="sh-h"><div><b>انتقال به متفرقه</b><small class="shsub">تکهٔ آبشده را انتخاب کنید</small></div><button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>
    <div class="sqlist">${P.map(p=>`<button type="button" class="sqitem piece" data-act="scrapStock" data-k="${esc(r.k)}" data-pc="${esc(p.key)}"><span class="sqicon">${ic('skBar')}</span><span class="sqmid"><b>${esc(abNm(p))}</b><small>${esc(abSub(p))}</small></span><b>${wFmt(p.av)} گرم</b>${ic('chev')}</button>`).join('')}</div>`)
};
ACT.scrapApply=()=>{
  const root=$('scpForm'),s=scrapRead();if(!root||!s||root.state.done)return;
  const {r,o,pc,at}=root.state,live=stkAll().find(z=>z.k===r.k);
  if(!live||!(o?can('doc')&&scrapCurrent()===o:stkCan()))return;
  const {w,n,p}=scrapLimits(live,o,pc);
  if(at!==p?.at||!r.isX&&s.w>w||s.n&&s.n>n)return toast('موجودی تغییر کرده است. دوباره بررسی کنید',true);
  if(o){closeSheet();scrapSet(o,s);return}
  const move={...s,from:r.k,at:ns(),date:todayISO(),pc,by:who(),ay:p?.ay,ang:p?.ang,lab:p?.lab};
  const rec={sys:'stockMove',id:nid++,move,txs:[]};
  const error=stockIssue([...custs,rec],gdC(),[move],{cuName,xrPh,nzName,toEn},scrapKind);
  if(error)return toast(error,true);
  root.state.done=true;custs.push(rec);saveCu();memoClear();
  logA('cust','انتقال به متفرقه',r.t+' · '+wFmt(s.w)+' گرم'+(s.n?' · '+qFmt(s.n)+' عدد':''));
  closeSheet();stkRe();gdRe();toast('به متفرقه اضافه شد')
};
