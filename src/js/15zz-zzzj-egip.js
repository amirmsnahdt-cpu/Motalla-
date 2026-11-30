/* ---- v112.7 آی‌پی خروجی سرور ----
   صاحب اپ: «آی‌پی خروجی سرور را در تنظیمات نشان بده» (برای ثبت در سامانه تابان گوهر نفیس). فقط مدیر.
   سرور (/api/egress-ip) از چند سرویس می‌پرسد با کدام آی‌پی به اینترنت می‌رود؛ همه جواب‌ها کنار هم دیده می‌شوند. */
let EGI=null;
ACT.egIp=d=>{if(!isAdmin()){toast('فقط مدیر',true);return}EGI={busy:1};sheet(egiHTML());egiLoad(d&&d.f)};
ACT.egIpRe=()=>{if(!EGI)return;EGI={busy:1};egiRe();egiLoad(1)};
async function egiLoad(f){try{const r=await api('/api/egress-ip'+(f?'?f=1':''));if(!EGI)return;EGI={r}}catch(e){if(!EGI)return;EGI={err:e&&e.message||'سرور جواب نداد'}}egiRe()}
function egiRe(){const s=$('sheet');if(s&&s.querySelector('.egw'))s.innerHTML=egiHTML()}
function egiHTML(){const S=EGI||{},r=S.r,ip=r&&r.ip;
  const top=`<div class="sh-h"><div><b>آی‌پی خروجی سرور</b><small class="shsub">آی‌پی‌ای که سرور برنامه با آن به سرویس‌های بیرونی وصل می‌شود</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>`;
  let body;
  if(S.busy)body=`<div class="egc egl"><span class="sp"></span><b>در حال پرسیدن از سرور…</b></div>`;
  else if(S.err)body=`<div class="egc ege"><b>نشد</b><small>${esc(S.err)}</small><button type="button" class="egb" data-act="egIpRe">${ic('refresh')} دوباره</button></div>`;
  else if(!ip)body=`<div class="egc ege"><b>سرور نتوانست آی‌پی خروجی خودش را پیدا کند</b><small>سرویس‌های «آی‌پی من چیست» از سرور در دسترس نبودند. کمی بعد دوباره امتحان کنید یا از پشتیبانی لیارا بپرسید.</small><button type="button" class="egb" data-act="egIpRe">${ic('refresh')} دوباره</button></div>`;
  else{const many=r.ips.length>1,src=r.all||[];
    body=`<div class="egc"><small class="egk">آی‌پی خروجی</small><b class="egv ltr">${esc(ip)}</b>
      <div class="egbs"><button type="button" class="egb p cp" data-cp="${esc(ip)}">${ic('copy')} کپی</button><button type="button" class="egb" data-act="egIpRe">${ic('refresh')} دوباره بپرس</button></div>
      <small class="egt">${toFa(src.length)} سرویس جواب داد${many||src.length<2?'':' و همه یک آی‌پی گفتند'} · ${esc(hm(new Date(r.at)))}</small></div>
    ${many?`<div class="egn w"><b>سرویس‌ها آی‌پی‌های متفاوت گفتند</b><small>یعنی سرور از بیش از یک آی‌پی بیرون می‌رود. همه را به تابان گوهر بدهید، یا از لیارا آی‌پی ثابت خروجی بگیرید.</small><div class="egal">${r.ips.map(x=>`<span class="ltr cp" data-cp="${esc(x)}">${esc(x)}</span>`).join('')}</div></div>`:''}
    <div class="egn"><b>نکته</b><small>در لیارا آی‌پی خروجی معمولاً ثابت نیست و ممکن است بعد از ارسال نسخه تازه یا جابه‌جایی سرور عوض شود. اگر سامانه تابان گوهر فقط از یک آی‌پی ثابت جواب می‌دهد، «آی‌پی ثابت خروجی» را از پنل یا پشتیبانی لیارا بگیرید و بعد همین‌جا دوباره ببینید.</small></div>
    <div class="egn"><b>دامنه برنامه</b><small class="ltr egd cp" data-cp="talayemotalla.ir">talayemotalla.ir</small></div>`}
  return top+`<div class="egw">${body}</div>`}
