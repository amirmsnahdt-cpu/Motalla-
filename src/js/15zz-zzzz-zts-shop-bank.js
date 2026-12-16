// v131.4 خواسته صاحب اپ، مشخصات بانک مغازه از خود فهرست حواله بدون تغییر مقصد
function shopAccountInput(input){
  const n=toEn(input.value).trim();
  if(n&&!/^\d+(?:[. /-]+\d+)*$/.test(n)){
    toast('شماره حساب را با رقم وارد کنید',true);input.focus();return null
  }
  return n.replace(/\s/g,'')
}
// از نام بانک یا سابقه واریزهای مشتری، شماره یا صاحب حساب حدس زده نمی‌شود.
function shopBankDetails(c){
  const src=bkSrcOf(c),data=[c.bk,c,src&&!src.cash&&!src.del?src:null].filter(Boolean);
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
const shopCanRead=c=>!!(ME&&can('debt')&&CK&&['hav','pos'].includes(CK.m)&&c&&c.grp==='بانک'&&!c.del&&!c.sys&&cuSeen(c));
function shopBankLine(c,button,head=false){
  if(!shopCanRead(c))return button;
  return `<div class="shopLine${head?' shopHead':''}">${button}<button type="button" class="shopInfo" data-act="shopInfo" data-id="${esc(c.id)}" aria-label="جزئیات بانکی ${esc(cuName(c))}" aria-haspopup="dialog">${ic('info')}</button></div>`
}
function shopBankLookup(id){
  const c=ckBkL().find(z=>String(z.id)===String(id));
  return shopCanRead(c)?c:null
}
ACT.shopInfo=d=>{
  const c=shopBankLookup(d.id);if(!c||$('shopDetails'))return;
  const details=shopBankDetails(c),{fields,conflict,invalid}=details;
  const box=document.createElement('dialog');
  box.id='shopDetails';box.dir='rtl';box.setAttribute('aria-labelledby','shopTitle');
  const items=[['holder','صاحب حساب','user'],['card','شماره کارت','card'],['iban','شماره شبا','bank'],['acct','شماره حساب','inv']];
  const rows=items.map(([k,label,icon])=>{
    const v=fields[k],bad=invalid[k],copy=v&&!bad&&!conflict;
    const value=!v?'ثبت نشده':bad?'نیاز به بررسی':k==='card'?grp4(v):k==='iban'?'IR'+ibanGroups(v.slice(2)):v;
    return `<div class="shopField"><span class="shopGlyph">${ic(icon)}</span><div><small>${label}</small><bdi dir="${k==='holder'||!v||bad?'rtl':'ltr'}" class="${bad?'bad':!v?'missing':''}">${esc(value)}</bdi></div>
      ${copy?`<button type="button" data-copy-field="${k}" aria-label="کپی ${label}">${ic('copy')}</button>`:''}</div>`
  }).join('');
  box.innerHTML=`<header><span class="shopLogo">${bkAvH(c)||ic('bank')}</span><div><small>مشخصات بانکی مغازه</small><b id="shopTitle" tabindex="-1" autofocus>${esc(cuName(c))}</b></div><button type="button" class="shopClose" aria-label="بستن مشخصات بانکی">${ic('x')}</button></header>
    ${conflict?`<p role="alert">${ic('bad')}اطلاعات بانکی این حساب یکسان نیست. پیش از واریز، مشخصات حساب و منبع متصل را بررسی کنید.</p>`:rows}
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
    if(!current||JSON.stringify(shopBankDetails(current))!==JSON.stringify(details)){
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
