// v131.4 خواسته صاحب اپ، مشخصات بانک مغازه از خود فهرست حواله بدون تغییر مقصد
function shopAccountInput(input){
  const n=toEn(input.value).trim();
  if(n&&!/^\d+(?:[. /-]+\d+)*$/.test(n)){
    toast('شماره حساب را با رقم وارد کنید',true);input.focus();return null
  }
  return n.replace(/\s/g,'')
}
// از نام بانک یا سابقه واریزهای مشتری، شماره یا صاحب حساب حدس زده نمی‌شود.
// v136.3 خواسته صاحب اپ، برای بانک محدود فقط اطلاعات مجاز همان درخواست را بخوان.
function shopBankDetails(c,records){
  const src=records?null:bkSrcOf(c),data=records||[c.bk,c,src&&!src.cash&&!src.del?src:null].filter(Boolean);
  const fields={};let conflict=false;
  for(const rec of data){
    for(const k of ['iban','card','acct','holder']){
      let v=clean(String(rec[k]??''));if(!v)continue;
      if(k==='holder'&&v===clean(c.name||'')&&bkNameBank(v))continue;
      if(k!=='holder')v=toEn(v).replace(/\s/g,'');
      if(k==='iban')v='IR'+v.replace(/^ir/i,'');
      if(k==='card')v=v.replace(/-/g,'');
      const norm=x=>k==='holder'?nzName(x):k==='acct'?x.replace(/[-./]/g,''):x;
      if(fields[k]&&norm(fields[k])!==norm(v))conflict=true;
      else fields[k]=v
    }
  }
  const {iban,card}=fields;
  const derived=iban&&ibanOk(iban)&&acctOf(iban);
  if(derived&&fields.acct&&fields.acct.replace(/[-./]/g,'')!==derived)conflict=true;
  if(derived&&!fields.acct)fields.acct=derived;
  const invalid={
    iban:!!iban&&!ibanOk(iban),
    card:!!card&&(!/^\d{16}$/.test(card)||!luhn(card)||/^0+$/.test(card)),
    acct:!!fields.acct&&!/^\d+(?:[./-]\d+)*$/.test(fields.acct)
  };
  return {fields,conflict,invalid}
}
// v136.3 خواسته صاحب اپ، مجوز جزئیات حواله مستقل از انتخاب بانک و مشاهدهٔ گردش است.
function shopCanRead(c){
  if(!ME||!can('debt')||!CK||!['hav','pos'].includes(CK.m)||!c||c.grp!=='بانک'||c.del)return false;
  if(CK.m==='hav'&&!secOk('x:bankInfo'))return false;
  if(c.settleOnly)return CK.m==='hav'&&ckCanTarget()&&!!CK.pk&&String(CK.srcId)===String(c.id);
  return !c.sys&&cuSeen(c)
}
function shopBankLine(c,button,head=false){
  if(!shopCanRead(c))return button;
  return `<div class="shopLine${head?' shopHead':''}">${button}<button type="button" class="shopInfo" data-act="shopInfo" data-id="${esc(c.id)}" aria-label="جزئیات بانکی ${esc(cuName(c))}" aria-haspopup="dialog">${ic('info')}</button></div>`
}
function shopBankLookup(id){
  const c=ckBkL().find(z=>String(z.id)===String(id));
  return shopCanRead(c)?c:null
}
// v136.3 خواسته صاحب اپ، با تغییر مجوز فقط نشان اطلاعات کنار بانک عوض شود.
function shopBankRefresh(selected){
  const box=$('shopDetails');
  if(box?.open&&box.dataset.havId){
    const bank=shopBankLookup(box.dataset.havId);
    if(!bank||bank.name!==box.dataset.havName)box.close()
  }
  const head=$('posH');
  if(!head||!selected||CK.m!=='hav')return;
  const wrap=head.closest('.shopHead');
  if(!!wrap!==shopCanRead(selected))(wrap||head).outerHTML=shopBankLine(selected,head.outerHTML,true)
}
async function shopRestrictedDetails(c){
  const state=CK,token=TOKEN;
  let info;
  try{info=await api('/api/settlement-bank',{id:c.id})}
  catch(e){if(token===TOKEN&&CK===state)toast(e.message||'دریافت مشخصات بانکی انجام نشد',true);return null}
  const current=shopBankLookup(c.id);
  if(token!==TOKEN||CK!==state||!current?.settleOnly||!$('posH')||$('ov').classList.contains('hide'))return null;
  if(String(info?.id)!==String(c.id)||info.name!==current.name||info.name!==c.name||!Array.isArray(info.records)){
    toast('مشخصات بانک تغییر کرده است. بانک را دوباره انتخاب کنید',true);return null
  }
  return shopBankDetails(c,info.records)
}
ACT.shopInfo=async d=>{
  const c=shopBankLookup(d.id);if(!c||$('shopDetails'))return;
  const details=c.settleOnly?await shopRestrictedDetails(c):shopBankDetails(c);
  if(!details||$('shopDetails'))return;
  const {fields,conflict,invalid}=details;
  const box=document.createElement('dialog');
  if(CK.m==='hav'){box.dataset.havId=String(c.id);box.dataset.havName=c.name}
  box.id='shopDetails';box.dir='rtl';box.setAttribute('aria-labelledby','shopTitle');
  const items=[['holder','صاحب حساب','user'],['card','شماره کارت','card'],['iban','شماره شبا','bank'],['acct','شماره حساب','inv']];
  const rows=items.map(([k,label,icon])=>{
    const v=fields[k],bad=invalid[k],copy=v&&!bad&&!conflict;
    const value=!v?'ثبت نشده':bad?'نیاز به بررسی':k==='card'?grp4(v):k==='iban'?'IR'+ibanGroups(v.slice(2)):v;
    return `<div class="shopField"><span class="shopGlyph">${ic(icon)}</span><div><small>${label}</small><bdi dir="${k==='holder'||!v||bad?'rtl':'ltr'}" class="${bad?'bad':!v?'missing':''}">${esc(value)}</bdi></div>
      ${copy?`<button type="button" data-copy-field="${k}" aria-label="کپی ${label}">${ic('copy')}</button>`:''}</div>`
  }).join('');
  box.innerHTML=`<header><span class="shopLogo">${bkAvH(c)||ic('bank')}</span><div><small>مشخصات بانکی مغازه</small><b id="shopTitle" tabindex="-1" autofocus>${esc(cuName(c))}</b></div><button type="button" class="shopClose" aria-label="بستن مشخصات بانکی">${ic('x')}</button></header>
    ${conflict?`<p role="alert">${ic('alert')}اطلاعات بانکی این حساب یکسان نیست. پیش از واریز، مشخصات حساب و منبع متصل را بررسی کنید.</p>`:rows}
    <output role="status"></output>`;
  const status=box.querySelector('output');
  // v132.5 خواسته صاحب اپ، فقط مقدار واقعاً کپی‌شده سبز شود و بازخورد خودش پایان یابد.
  let timer,attempt=0;
  function resetCopy(){
    clearTimeout(timer);
    const prev=box.querySelector('.shopField.copied');
    if(prev){
      prev.classList.remove('copied');
      const b=prev.querySelector('[data-copy-field]');b.classList.remove('cpdone');b.innerHTML=ic('copy')
    }
    status.textContent=''
  }
  box.onclose=()=>{attempt++;clearTimeout(timer);box.remove()};
  box.onkeydown=e=>e.stopPropagation();
  box.onclick=async e=>{
    e.stopPropagation();
    if(e.target.closest('.shopClose')||e.target===box&&e.clientY<box.getBoundingClientRect().top){box.close();return}
    const b=e.target.closest('[data-copy-field]');if(!b)return;
    const current=shopBankLookup(d.id);
    // v136.3 خواسته صاحب اپ، برای کپی از بانک محدود مجوز و اطلاعات را دوباره از سرور بگیر.
    const fresh=current&&(current.settleOnly?await shopRestrictedDetails(current):shopBankDetails(current));
    if(!box.open)return;
    if(!fresh||JSON.stringify(fresh)!==JSON.stringify(details)){
      box.close();toast('مشخصات حساب تغییر کرده است. جزئیات را دوباره باز کنید',true);return
    }
    const key=b.dataset.copyField;
    if(conflict||invalid[key]||!fields[key])return;
    const seq=++attempt;resetCopy();
    // شماره‌ها را با صفرهای ابتدایی و بدون تبدیل خودکار به تلفن کپی کن.
    try{
      await navigator.clipboard.writeText(fields[key]);
      if(seq!==attempt||!box.open)return;
      b.innerHTML=ic('check');b.classList.add('cpdone');b.closest('.shopField').classList.add('copied');
      status.textContent=items.find(a=>a[0]===key)[1]+' کپی شد';
      timer=setTimeout(resetCopy,1500)
    }catch(_){
      if(seq!==attempt||!box.open)return;
      const range=document.createRange();range.selectNodeContents(b.parentNode.querySelector('bdi'));
      const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
      status.textContent='برای کپی، روی مقدار انتخاب‌شده نگه دارید'
    }
  };
  document.body.append(box);box.showModal();
}
