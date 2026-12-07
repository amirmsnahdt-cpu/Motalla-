/* ---- v112.7 آی‌پی خروجی سرور ----
   صاحب اپ: «آی‌پی خروجی سرور را در تنظیمات نشان بده» (برای ثبت در سامانه تابان گوهر نفیس). فقط مدیر.
   سرور (/api/egress-ip) از چند سرویس می‌پرسد با کدام آی‌پی به اینترنت می‌رود؛ همه جواب‌ها کنار هم دیده می‌شوند. */
let EGI=null;
ACT.egIp=d=>{if(!can('ip')){toast('دسترسی «آی‌پی سرور» برای حساب شما فعال نیست',true);return}EGI={busy:1};sheet(egiHTML());egiLoad(d&&d.f)};
ACT.egIpRe=()=>{if(!EGI)return;EGI={busy:1};egiRe();egiLoad(1)};
async function egiLoad(f){try{const r=await api('/api/egress-ip'+(f?'?f=1':''));if(!EGI)return;EGI={r};egiSeen(r)}catch(e){if(!EGI)return;EGI={err:e&&e.message||'سرور جواب نداد'}}egiRe()}
function egiRe(){const s=$('sheet');if(s&&s.querySelector('.egw'))s.innerHTML=egiHTML()}
/* v112.8 (صاحب اپ: «از لحاظ بصری بهتر شود»): کارت آبی آی‌پی اصلی با وضعیت، فهرست همه آی‌پی‌ها با تعداد سرویس و نوار،
   آی‌پی‌هایی که در چند بار پرسیدن دیده شد (EGS، فقط در حافظه)، مراحل تابان گوهر نفیس و دامنه؛ همه با فونت خود برنامه، کپی با «✓ کپی شد» */
if(typeof IC.globe==='undefined')IC.globe='<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>';
const EGS=new Map();
function egiSeen(r){if(!r||!r.ips||EGS.at===r.at)return;EGS.at=r.at;for(const x of r.ips){const o=EGS.get(x)||{n:0};o.n++;EGS.set(x,o)}EGS.k=(EGS.k||0)+1}
/* v116.3 وضعیت اتصال قیمت به تابان گوهر نفیس (از سرور، همراه همین پرسش) */
function egiTgn(t){if(!t)return '';const k=!t.on?'n':t.ok?'ok':'w',h=!t.on?'نام کاربری و رمز هنوز در لیارا گذاشته نشده؛ قیمت‌ها از tgju می‌آید':t.ok?'وصل است؛ قیمت طلا، سکه و ارز از تابان گوهر نفیس می‌آید'+(t.ts?' · ساعت قیمت '+esc(toFa(String(t.ts).slice(11,16))):''):t.err==='Unauthorized'?'اجازه نداد: آی‌پی هنوز ثبت نشده، نام کاربری/رمز اشتباه است یا اشتراک تمام شده؛ تا آن وقت قیمت‌ها از tgju می‌آید':'جواب نداد ('+esc(t.err||'خطا')+')؛ قیمت‌ها از tgju می‌آید';
  return `<div class="egtg ${k}"><span class="egi ${k==='ok'?'g':k==='w'?'w':''}">${ic(k==='ok'?'check':k==='w'?'alert':'globe')}</span><div><b>اتصال قیمت به تابان گوهر نفیس</b><small>${h}</small></div></div>`}
function egiHTML(){const S=EGI||{},r=S.r,ip=r&&r.ip;
  const top=`<div class="sh-h"><div><b>آی‌پی خروجی سرور</b><small class="shsub">آی‌پی‌ای که سرور با آن به سرویس‌های بیرونی وصل می‌شود</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>`;
  const cpb=(v,lab,cls)=>`<button type="button" class="kc ${cls||''}" data-cp="${esc(v)}" aria-label="کپی ${esc(lab||v)}">`;
  let body;
  if(S.busy)body=`<div class="egc egl"><span class="sp"></span><b>در حال پرسیدن از سرور…</b><small>چند سرویس جدا پرسیده می‌شوند</small></div>`;
  else if(S.err)body=`<div class="egc ege"><span class="egi w">${ic('alert')}</span><b>جواب نیامد</b><small>${esc(S.err)}</small><button type="button" class="egb" data-act="egIpRe">${ic('refresh')} دوباره</button></div>`;
  else if(!ip)body=`<div class="egc ege"><span class="egi w">${ic('alert')}</span><b>سرور آی‌پی خروجی خودش را پیدا نکرد</b><small>سرویس‌های «آی‌پی من چیست» از سرور در دسترس نبودند. کمی بعد دوباره امتحان کنید.</small><button type="button" class="egb" data-act="egIpRe">${ic('refresh')} دوباره</button></div>`;
  else{const src=r.all||[],N=src.length,cnt={};for(const x of src)cnt[x.ip]=(cnt[x.ip]||0)+1;
    const ips=r.ips||[ip],many=ips.length>1,seen=[...EGS.keys()],extra=seen.filter(x=>!ips.includes(x)),all=[...ips,...extra],ask=EGS.k||1;
    const row=(x,i)=>{const c=cnt[x]||0,pc=N?Math.round(c/N*100):0;return `${cpb(x,'آی‌پی','egr')}<span class="egn2">${toFa(i+1)}</span><span class="egrt"><bdi dir="ltr">${esc(x)}</bdi><small>${c?`${toFa(c)} از ${toFa(N)} سرویس`:'در پرسیدن قبلی دیده شد'}${ask>1&&EGS.get(x)?` · در ${toFa(EGS.get(x).n)} از ${toFa(ask)} بار`:''}</small><i class="egbar"><em style="width:${c?Math.max(8,pc):4}%"></em></i></span><span class="kcp">${ic('copy')}</span></button>`};
    body=`<div class="egc">
      <div class="egch"><span class="egi">${ic('globe')}</span><small class="egk">آی‌پی خروجی${many?' اصلی':''}</small><span class="egst ${all.length>1?'w':'ok'}">${all.length>1?`${toFa(all.length)} آی‌پی · ثابت نیست`:'یک آی‌پی'}</span></div>
      <b class="egv"><bdi dir="ltr">${esc(ip)}</bdi></b>
      <small class="egt">${toFa(cnt[ip]||0)} از ${toFa(N)} سرویس · ساعت ${esc(toFa(hm(new Date(r.at))))}</small>
      <div class="egbs">${cpb(ip,'آی‌پی','egb p')}${ic('copy')} کپی</button><button type="button" class="egb" data-act="egIpRe">${ic('refresh')} دوباره بپرس</button></div></div>
    ${all.length>1?`<div class="egm"><div class="egmh"><span class="egi w">${ic('alert')}</span><div><b>سرور از ${toFa(all.length)} آی‌پی بیرون می‌رود</b><small>سامانه بیرونی ممکن است هر کدام را ببیند؛ برای همین یک آی‌پی ثابت لازم است.</small></div></div>
      <div class="egrl">${all.map(row).join('')}</div>
      ${cpb(all.join('\n'),'همه آی‌پی‌ها','egca')}${ic('copy')}<span>کپی همه آی‌پی‌ها</span></button></div>`:''}
    <div class="egm egs"><div class="egmh"><span class="egi g">${ic('check')}</span><div><b>برای تابان گوهر نفیس</b><small>آی‌پی‌ای که عوض نشود</small></div></div>
      <ol class="egol"><li><span><b>آی‌پی ثابت خروجی</b> را در لیارا فعال کنید و برنامه را یک بار ری‌استارت کنید.</span></li><li><span>همین‌جا «دوباره بپرس» بزنید؛ باید فقط همان آی‌پی پنل لیارا دیده شود.</span></li><li><span>آن آی‌پی را به تابان گوهر نفیس بدهید تا ثبت کنند.</span></li><li><span>در لیارا › متغیرهای محیطی: <bdi dir="ltr">TGN_USER</bdi> و <bdi dir="ltr">TGN_PASS</bdi> (نام کاربری و رمز سرویس).</span></li></ol>
      ${egiTgn(r.tgn)}
      ${cpb('talayemotalla.ir','دامنه','egr egdm')}<span class="egn2">${ic('globe')}</span><span class="egrt"><small>دامنه برنامه</small><bdi dir="ltr">talayemotalla.ir</bdi></span><span class="kcp">${ic('copy')}</span></button></div>`}
  return top+`<div class="egw">${body}</div>`}
