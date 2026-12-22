// v137.7 خواسته صاحب اپ، بازبینی مغایرت از حساب مشتری، بدون ایجاد سند یا تأیید پرداخت.
const wdCheckAccess=c=>!!(c&&!c.del&&!c.sys&&cur==='cust'&&curCu()===c&&cuSeen(c)&&can('edit')&&can('debt'));
const wdCheckButton=c=>wdCheckAccess(c)?`<button type="button" class="revGo" data-act="revStart">${ic('list')} بررسی و محاسبهٔ مجدد <span>${ic('back')}</span></button>`:'';
const wdCheckChanged='اطلاعات واریزی تغییر کرد. پیش از هر اقدامی، دوباره بررسی کنید.';
const wdCheckMissing='حواله با هر دو سند تطبیق پیدا نکرد. مبلغ و رسید را در سند بررسی کنید.';
function wdCheckLocal(c){
  if(!wdCheckAccess(c))return null;
  const open=wdPendL(c),row=open.length===1&&open[0],e=row?.e;
  if(!e||!wdReviewOf(e)||e.splitOf!=null||e.closed||e.sentBid!=null||entBI(e)||allocMap().has(e.id)||wdFam(e).length!==1)return null;
  const txs=(c.txs||[]).filter(t=>t&&!t.del&&t.type==='inv'&&String(t.no)===String(e.wd.no));
  if(txs.length!==1||!e.settles?.length||e.settles.some(z=>!z?.byInv||z.st!=='ok'))return null;
  const t=txs[0],amount=row.S.pend,net=txD(t).r;
  if(!(net>0&&amount>net&&cuBal(c).R===net)||cuWait(c).v)return null;
  const ids=new Set(e.settles.map(z=>String(z.byInv.cu)));
  const peers=custs.filter(o=>ids.has(String(o.id)));
  if(peers.some(o=>o.del||o.sys||!cuSeen(o)))return null;
  if(Object.keys(SY.pend).some(k=>k==='entries|'+e.id||k==='custs|'+c.id||k.startsWith('custs|')&&ids.has(k.slice(6))))return null;
  return {e,c,t,ids,amount,net,stamp:sj([ME.id,SY.peerScope,e,amount,net,t,peers])}
}
// پاسخ مجاز همان همگام‌سازی عادی خوانده می‌شود. در این درخواست هیچ ویرایشی ارسال نمی‌شود.
async function wdCheckRead(since){
  if(!TOKEN||!SY.boot)throw Error();
  const r=await api('/api/sync',{since,peerScope:SY.peerScope,bankTargets:true,changes:[]});
  const m=r?.me,permissions=permX(m?.perms||[]);
  if(!m?.active||m.id!==ME?.id||m.role!=='admin'&&(!permissions.includes('debt')||!permissions.includes('edit'))||
     r.peerScope!==SY.peerScope||r.more||r.full!==(since===0)||!Number.isSafeInteger(r.ver)||r.ver<since||!Array.isArray(r.changes))throw Error();
  return r
}
function wdCheckProject(local,changes){
  const {c,t,e,ids,net}=local,rows=changes.filter(x=>x.coll==='entries'&&!x.deleted&&!x.data?.del).map(x=>x.data);
  const related=rows.filter(x=>String(x.wd?.cu)===String(c.id)&&String(x.wd.no)===String(t.no));
  const linked=id=>String(id)===String(e.id);
  const queue=list=>list.filter(o=>!o.del&&String(o.wd?.cu)===String(c.id)).map(o=>sj(o)).sort();
  if(sj(queue(rows))!==sj(queue(entries)))return null;
  if(related.length!==1||sj(related[0])!==sj(e)||rows.some(x=>linked(x.splitOf)))return null;
  const people=new Map(),updates=[];
  for(const x of changes){
    if(x.deleted)continue;
    if(x.coll==='batches'&&x.data.items?.some(i=>linked(i.id)))return null;
    if(x.coll==='drafts'&&x.data.parts?.some(p=>p.ids?.some(linked)))return null;
    if(x.coll!=='custs')continue;
    people.set(String(x.id),x.data);
    if(ids.has(String(x.id)))updates.push(x)
  }
  const account=people.get(String(c.id));
  const docs=account?.txs?.filter(o=>!o.del&&o.type==='inv'&&String(o.no)===String(t.no));
  if(!account||account.del||account.sys||!cuSeen(account)||docs?.length!==1||sj(docs[0])!==sj(t)||cuBal(account).R!==net)return null;
  const checked=wdConfirmedMixed(e,t,people);
  if(!checked||checked.net!==net||checked.left>=e.amount||updates.length!==ids.size)return null;
  const lines=e.settles.map(z=>{
    const sale=people.get(String(z.byInv.cu)).txs.find(o=>!o.del&&String(o.id)===String(z.byInv.tx));
    return {amount:z.amount,no:sale.no}
  });
  return {updates,lines,manual:e.amount-checked.left}
}
function wdCheckHeader(c,t){
  return `<div class="sh-h"><div><b>بررسی مغایرت</b><small class="shsub">${t?'سند خرید '+esc(toFa(t.no))+' · ':''}${esc(cuName(c))}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>`
}
function wdCheckStop(c,t,reason){
  if(!wdCheckAccess(c))return closeSheet();
  sheet(wdCheckHeader(c,t)+`<section class="ckRev"><div class="revWarn"><strong>${ic('alert')} ارسال همچنان متوقف است</strong><p>${esc(reason)}</p></div>${t?`<button class="rvLink" data-act="revDoc" data-tx="${esc(t.id)}">${ic('inv')} مشاهدهٔ سند خرید ${esc(toFa(t.no))}</button>`:''}</section>`)
}
ACT.revDoc=d=>{
  const c=curCu();if(!wdCheckAccess(c))return;
  const t=c.txs.find(x=>!x.del&&x.type==='inv'&&String(x.id)===d.tx);
  if(t){closeSheet();invOpen(c.id,t.id)}
};
function wdCheckSheet(local,value,ver){
  const {c,t,amount,net}=local;
  const detail=(label,n,extra='')=>`<div class="ckRevLine"><div><b>${label}</b>${extra?'<small>'+esc(extra)+'</small>':''}</div><b>${fmt(Math.abs(n))} <small>تومان</small></b></div>`;
  const other=+local.e.amount+Number(t.total);
  sheet(wdCheckHeader(c,t)+`<section class="ckRev">
    <div class="revInput">${detail('خرید',-t.total)}
    ${other?detail(other>0?'سایر دریافت‌ها':'سایر پرداخت‌ها',other):''}
    ${detail('حوالهٔ دستی',value.manual,'ثبت‌شده در سند خرید')}
    ${value.lines.map(z=>detail('حوالهٔ مشتری',z.amount,'فروش '+toFa(z.no)+' · تأیید شده')).join('')}</div>
    <div class="revBalance">${detail('مبلغ فعلی صف',amount)}${detail('ماندهٔ محاسبه‌شده',net)}
    <p>${ic('check')} با ماندهٔ حساب مطابقت دارد</p></div>
    <p class="revNotice">فقط مبلغ صف به‌روز می‌شود. هیچ پرداخت یا تأیید تازه‌ای ثبت نمی‌شود.</p>
    <button class="revApply" data-act="revApply">${ic('refresh')} تأیید و محاسبهٔ مجدد</button></section>`);
  $('sheet').querySelector('.revApply')._check={local,updates:value.updates,ver}
}
const wdCheckOpen=node=>node.isConnected&&$('sheet').contains(node)&&!$('ov').classList.contains('hide');
ACT.revStart=async()=>{
  const c=curCu();if(!wdCheckAccess(c))return;
  const local=wdCheckLocal(c);
  if(!local)return wdCheckStop(c,wdPendL(c).map(o=>wdReviewOf(o.e)).find(r=>r?.t?.id)?.t,'پیوند یکتا و آزاد پیدا نشد. سند، وضعیت تخصیص و همگام‌سازی را بررسی کنید.');
  const {t}=local;
  sheet(wdCheckHeader(c,t)+'<p class="revNotice" role="status">در حال بررسی دو طرف حواله…</p>');
  const loading=$('sheet').querySelector('.revNotice');
  try{
    const r=await wdCheckRead(0);
    if(!wdCheckOpen(loading))return;
    if(wdCheckLocal(c)?.stamp!==local.stamp)return wdCheckStop(c,t,wdCheckChanged);
    const value=wdCheckProject(local,r.changes);
    if(!value)return wdCheckStop(c,t,wdCheckMissing);
    wdCheckSheet(local,value,r.ver)
  }catch(_){if(wdCheckOpen(loading))wdCheckStop(c,t,'بررسی کامل نشد. اتصال و دسترسی حساب را بررسی کنید.')}
};
ACT.revApply=async()=>{
  const button=$('sheet').querySelector('.revApply'),check=button?._check;
  if(!check||button.disabled||!wdCheckOpen(button))return;
  button.disabled=true;
  const {local,updates,ver}=check,{c,e,t,net}=local;
  try{
    const r=await wdCheckRead(ver);
    if(!wdCheckOpen(button))return;
    const affected=x=>x.coll==='batches'||x.coll==='drafts'||
      x.coll==='entries'&&(String(x.id)===String(e.id)||String(x.data?.wd?.cu)===String(c.id)||String(x.data?.splitOf)===String(e.id))||
      x.coll==='custs'&&(String(x.id)===String(c.id)||local.ids.has(String(x.id))||x.data?.sys==='cfg');
    if(SY.busy||r.changes.some(affected)||wdCheckLocal(c)?.stamp!==local.stamp)
      return wdCheckStop(c,t,wdCheckChanged);
    // تنها نسخهٔ خوانده‌شدهٔ طرف حواله را در حافظهٔ گوشی تازه کن. نشانگر همگام‌سازی جلو نمی‌رود.
    applyRemote({changes:updates,ver:SY.since},{},true);
    memoClear();cuWPRe();
    if(wdPend(c)!==net||cuBal(c).R!==net||wdReviewOf(e))return wdCheckStop(c,t,wdCheckMissing);
    closeSheet();render();toast('مبلغ صف با ماندهٔ حساب تطبیق داده شد')
  }catch(_){if(wdCheckOpen(button))wdCheckStop(c,t,'اطلاعات واریزی تأیید نشد. دوباره بررسی کنید.')}
};
