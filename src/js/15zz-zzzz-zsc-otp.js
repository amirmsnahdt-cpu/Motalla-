/* ---- v125.8 ورود با کد پیامکی (سرور: server/otp.js) ----
   خواسته صاحب اپ: «بچه‌ها با ورودشان به شماره‌ای که برای لاگین وارد می‌کنند پیامک بیاید و عدد را بزنند و بعد وارد شوند».
   ورود: بعد از رمز (یا اثر انگشت) اگر سرور {otp} برگرداند، همان کارت ورود مرحله «کد ورود» می‌شود: ۵ خانه، پر شدن خودکار
   از پیامک (one-time-code / WebOTP)، ثبت خودکار با رقم پنجم، ارسال دوباره بعد از یک دقیقه، برگشت به رمز.
   مدیر: در تنظیمات › «ورود با کد پیامکی» وضعیت سرویس، روشن/خاموش هر همکار، کدهای ورودِ در انتظار (اگر پیامک نرسید) و پیامک آزمایشی؛
   در پنجره هر همکار: شماره موبایل و کلید «ورود با کد پیامکی». */
const OTPL=5;let OTP=null,OTPS=null;
const otpEn=v=>toEn(String(v||'')).replace(/\D/g,'');
function otpStep(o,pw){if(OTP&&OTP.iv)clearInterval(OTP.iv);if(OTP&&OTP.ac)try{OTP.ac.abort()}catch(e){}
  OTP={t:o.t,ph:o.ph,ok:o.ok,err:o.err,exp:Date.now()+(o.ttl||180)*1e3,rs:Date.now()+(o.rs||60)*1e3,pw:pw||'',busy:0};otpDraw();
  OTP.iv=setInterval(otpTick,500);otpWeb()}
function otpDraw(){const a=$('auth'),O=OTP;if(!a||!O)return;a.classList.remove('hide');
  a.innerHTML=`<form class="authc otpc" id="authf" action="#" autocomplete="on"><div class="amk amlg" role="img" aria-label="طلای مطلا"></div><b class="atl">کد ورود</b>
  <small class="ast">کد ${toFa(String(OTPL))} رقمی به <bdi dir="ltr">${esc(O.ph)}</bdi> پیامک شد</small>
  ${O.ok?'':`<div class="msg warn otpw">پیامک فرستاده نشد${O.err?' ('+esc(O.err)+')':''}. کد را از مدیر بپرسید؛ مدیر آن را در «تنظیمات › ورود با کد پیامکی» می‌بیند.</div>`}
  <label class="otpbx" for="aotp"><input id="aotp" class="ltr" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" maxlength="${OTPL+4}" aria-label="کد ورود" spellcheck="false">
  <span class="otpcs" aria-hidden="true">${'<i></i>'.repeat(OTPL)}</span></label>
  <small class="otpt" id="aotpt"></small>
  <div id="aerr"></div><button class="btn agob" id="abtn" type="submit"><span class="agt">ورود</span><i class="agsp" aria-hidden="true"></i><svg class="agok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
  <div class="otpa"><button type="button" class="otpr" id="aotpr" data-act="otpRe"></button><button type="button" class="otpk" data-act="otpBack">${ic('back')}<span>برگشت به رمز</span></button></div></form>`;
  const f=$('authf'),i=$('aotp');f.addEventListener('submit',e=>{e.preventDefault();otpGo()});
  i.addEventListener('input',()=>{const v=otpEn(i.value).slice(0,OTPL);if(i.value!==v)i.value=v;otpCells();const e=$('aerr');if(e&&v.length<OTPL)e.innerHTML='';if(v.length===OTPL)otpGo()});
  ['focus','blur','keyup','click','select'].forEach(k=>i.addEventListener(k,otpCells));otpCells();otpTick();setTimeout(()=>{const x=$('aotp');if(x)x.focus()},90)}
function otpCells(){const i=$('aotp'),C=document.querySelectorAll('#authf .otpcs i');if(!i||!C.length)return;const v=otpEn(i.value),fo=document.activeElement===i;
  C.forEach((c,k)=>{c.textContent=v[k]?toFa(v[k]):'';c.classList.toggle('on',fo&&(k===Math.min(v.length,OTPL-1)));c.classList.toggle('fl',!!v[k])})}
function otpTick(){const O=OTP;if(!O)return;const t=$('aotpt'),r=$('aotpr');if(!t&&!r){clearInterval(O.iv);return}
  const mm=s=>toFa(Math.floor(s/60)+':'+String(s%60).padStart(2,'0')),left=Math.ceil((O.exp-Date.now())/1e3),w=Math.ceil((O.rs-Date.now())/1e3);
  if(t){t.innerHTML=left>0?'کد تا <bdi dir="ltr">'+mm(left)+'</bdi> دیگر معتبر است':'زمان کد تمام شد؛ «ارسال دوباره» یا «برگشت به رمز» را بزنید';t.classList.toggle('bad',left<=0)}
  if(r){r.disabled=w>0||!!O.busy;r.innerHTML=w>0?'ارسال دوباره تا <bdi dir="ltr">'+mm(w)+'</bdi>':ic('refresh')+'<span>ارسال دوباره کد</span>'}}
async function otpGo(){const O=OTP,i=$('aotp');if(!O||!i||O.busy)return;const c=otpEn(i.value);if(c.length!==OTPL){authErr('کد '+toFa(String(OTPL))+' رقمی را بزنید');return}
  O.busy=1;authBusy();i.blur();
  try{const r=await api('/api/login/otp',{t:O.t,code:c});otpEnd();loggedIn(r);if(O.pw)pwhSet(O.pw)}
  catch(e){O.busy=0;if(e.status===410){otpEnd();authForm('login',e.message);return}authErr(e.message);const x=$('aotp');if(x){x.value='';otpCells();x.focus()}}}
function otpEnd(){if(!OTP)return;clearInterval(OTP.iv);if(OTP.ac)try{OTP.ac.abort()}catch(e){}OTP=null}
/* اندروید کروم: اگر قالب پیامک خط آخرش «@دامنه #کد» باشد، کد خودش پر می‌شود (آیفون از autocomplete=one-time-code) */
function otpWeb(){if(!('OTPCredential' in window)||!navigator.credentials)return;const O=OTP;try{O.ac=new AbortController();
  navigator.credentials.get({otp:{transport:['sms']},signal:O.ac.signal}).then(c=>{if(OTP!==O||!c||!c.code)return;const i=$('aotp');if(i){i.value=otpEn(c.code).slice(0,OTPL);otpCells();otpGo()}}).catch(()=>{})}catch(e){}}
ACT.otpRe=async()=>{const O=OTP;if(!O||O.busy||Date.now()<O.rs)return;O.busy=1;otpTick();
  try{const r=await api('/api/login/otp/re',{t:O.t});const o=r.otp;O.ok=o.ok;O.err=o.err;O.exp=Date.now()+o.ttl*1e3;O.rs=Date.now()+o.rs*1e3;O.busy=0;
    const w=document.querySelector('#authf .otpw');if(o.ok){if(w)w.remove();toast('کد تازه پیامک شد')}else otpDraw();otpTick()}
  catch(e){O.busy=0;if(e.status===410){otpEnd();authForm('login',e.message);return}otpTick();authErr(e.message)}};
ACT.otpBack=()=>{otpEnd();authForm('login')};

/* ---------- مدیر: پنجره «ورود با کد پیامکی» ---------- */
async function otpLoad(){try{OTPS=await api('/api/otp')}catch(e){OTPS={err:e.message}}return OTPS}
const otpProvTx=()=>OTPS&&!OTPS.err?(OTPS.on?'سرویس پیامک وصل است'+(OTPS.pn?' · '+OTPS.pn:''):'سرویس پیامک روی سرور تنظیم نشده'):'';
function otpSub(){const L=(USERS||[]).filter(u=>u.active&&u.otp).length;return USERS?(L?toFa(String(L))+' همکار با کد پیامکی':'خاموش · بعد از رمز، کد پیامکی'):'بعد از رمز، کد پیامکی به موبایل همکار'}
function otpHTML(){const S=OTPS,U=(USERS||[]).filter(u=>u.active),on=U.filter(u=>u.otp).length;
  const st=!S?`<div class="otps ld"><span class="sp"></span><b>در حال بررسی سرویس پیامک…</b></div>`:S.err?`<div class="otps bad">${ic('alert')}<span><b>وضعیت سرویس گرفته نشد</b><small>${esc(S.err)}</small></span></div>`
    :S.on?`<div class="otps ok">${ic('check')}<span><b>سرویس پیامک وصل است</b><small>${esc(S.pn||S.prov)}؛ کد ${toFa(String(OTPL))} رقمی، ۳ دقیقه، ۵ بار امتحان</small></span></div>`
    :`<div class="otps off">${ic('alert')}<span><b>سرویس پیامک هنوز روی سرور تنظیم نشده</b><small>تا تنظیم نشده، کد همکاران فقط پایین همین پنجره دیده می‌شود (پیامک نمی‌رود).</small></span></div>`;
  const P=(S&&S.pend)||[];
  const pend=P.length?`<div class="otpg"><div class="otph">${ic('clock')}<b>ورودهای در انتظار کد</b><small>اگر پیامک نرسید، کد را به همکار بگویید</small></div>${P.map(p=>`<div class="otpp${p.ok?'':' nf'}"><span class="av">${esc(userInit(p.name))}</span><span class="tx"><b>${esc(p.name)}</b><small>${p.how==='bio'?'اثر انگشت، ':''}<bdi dir="ltr">${esc(p.ph)}</bdi>، ${p.ok?'پیامک رفت':'پیامک نرفت'+(p.err?' ('+esc(p.err)+')':'')}، تا ${toFa(String(Math.max(1,Math.ceil(p.left/60))))} دقیقه</small></span><b class="cd ltr">${esc(p.code||'')}</b></div>`).join('')}</div>`:'';
  const rows=U.map(u=>{const ph=u.phone||'';return `<div class="otpu"><span class="av">${esc(userInit(u.name))}</span><button type="button" class="tx" data-act="userEdit" data-id="${u.id}"><b>${esc(u.name)}${u.role==='admin'?' <em>مدیر</em>':''}</b><small>${ph?`<bdi dir="ltr">${esc(ph)}</bdi>`:'<i>شماره موبایل ثبت نشده؛ بزنید</i>'}</small></button><label class="us2p otpsw"><input type="checkbox" data-otpu="${u.id}"${u.otp?' checked':''}${ph?'':' disabled'}><span class="us2tg"></span></label></div>`}).join('');
  const help=`<details class="otphelp"${S&&!S.err&&!S.on?' open':''}><summary>${ic('info')}<b>راه‌اندازی سرویس پیامک</b></summary><ol>
    <li>از یکی از پنل‌های پیامک ایرانی حساب بگیرید: <b>کاوه‌نگار</b>، <b>اس‌ام‌اس دات آی‌آر</b>، <b>آی‌پی‌پنل (فراز اس‌ام‌اس)</b> یا <b>ملی پیامک</b>.</li>
    <li>در پنل یک «قالب / پترن کد تأیید» بسازید تا تأیید شود؛ متن پیشنهادی:<span class="otptx ltrv">کد ورود بده بستون: %token%<br>@${esc(location.host)} #%token%</span><small>به‌جای %token% همان نامی را بگذارید که پنل برای متغیر می‌خواهد. خط آخر اختیاری است (در کروم اندروید کد خودش پر می‌شود).</small></li>
    <li>در لیارا › برنامه › تنظیمات › متغیرهای محیطی بگذارید: <span class="otpenv ltr">SMS_PROV</span> = kavenegar یا smsir یا ippanel یا melipayamak، <span class="otpenv ltr">SMS_KEY</span> = کلید API پنل، <span class="otpenv ltr">SMS_TPL</span> = نام/شماره قالب، و فقط برای آی‌پی‌پنل <span class="otpenv ltr">SMS_FROM</span> = شماره خط. اگر نام متغیر قالب چیز دیگری است <span class="otpenv ltr">SMS_VAR</span>.</li>
    <li>این‌جا «پیامک آزمایشی» را بزنید. بعد برای هر همکار شماره و کلید را روشن کنید.</li></ol><small class="otpn">کلید API را هیچ‌جای دیگری (چت، پیام، کد) نفرستید؛ فقط در لیارا.</small></details>`;
  return `<div class="otpw2"><div class="sh-h"><div class="tx"><b>ورود با کد پیامکی</b><small>${on?toFa(String(on))+' همکار با کد':'برای همکاران روشن کنید'}</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  ${st}${pend}
  <div class="otpg"><div class="otph">${ic('users')}<b>همکاران</b><small>روشن = بعد از رمز، کد پیامکی لازم است</small></div>${rows||'<div class="muted">کاربری نیست</div>'}
  <label class="us2p otpk2"><span class="tx"><b>با روشن کردن، از گوشی‌هایش بیرون برود</b><small>تا همین حالا یک بار با کد پیامکی وارد شود (وگرنه از ورود بعدی)</small></span><input type="checkbox" id="otpKick"><span class="us2tg"></span></label></div>
  <div class="otpg"><div class="otph">${ic('phone')}<b>پیامک آزمایشی</b><small>برای دیدن این‌که پنل درست کار می‌کند</small></div>
  <div class="otptest"><input id="otpT" class="ltr" inputmode="tel" placeholder="09120000000" value="${esc((ME&&ME.phone)||'')}"><button type="button" class="btn sec" data-act="otpTest">ارسال</button></div><div id="otpTR"></div></div>
  ${help}</div>`}
function otpPaint(){const w=document.querySelector('#sheet .otpw2');if(!w)return false;const h=otpHTML();if(h===otpPaint.h&&w.isConnected)return true;otpPaint.h=h;
  const sc=$('sheet'),y=sc?sc.scrollTop:0,ti=$('otpT'),tv=ti?ti.value:'',k=$('otpKick'),kv=k&&k.checked,tr=$('otpTR'),trh=tr?tr.innerHTML:'',fo=document.activeElement&&document.activeElement.id==='otpT',dt=w.querySelector('.otphelp'),dop=dt&&dt.open;
  w.outerHTML=h;const t2=$('otpT');if(t2){t2.value=tv;if(fo)t2.focus()}const k2=$('otpKick');if(k2)k2.checked=kv;const r2=$('otpTR');if(r2)r2.innerHTML=trh;const d2=document.querySelector('#sheet .otphelp');if(d2&&dt)d2.open=dop;if(sc)sc.scrollTop=y;return true}
ACT.otpOpen=async()=>{if(!isAdmin()){toast('فقط مدیر',true);return}otpPaint.h='';sheet(otpHTML());if(!USERS)loadUsers().then(()=>otpPaint());await otpLoad();otpPaint();
  clearInterval(ACT.otpOpen.iv);ACT.otpOpen.iv=setInterval(async()=>{if(!otpPaint()){clearInterval(ACT.otpOpen.iv);return}if(document.hidden)return;await otpLoad();otpPaint()},5000)};
ACT.otpTest=async()=>{const i=$('otpT'),r=$('otpTR');if(!i||!r)return;const v=i.value.trim();if(!v){toast('شماره موبایل را بنویسید',true);i.focus();return}
  r.innerHTML='<div class="otptr ld"><span class="sp"></span>در حال ارسال…</div>';
  try{const j=await api('/api/otp/test',{phone:v});r.innerHTML=j.ok?`<div class="otptr ok">${ic('check')}<span>پیامک به <bdi dir="ltr">${esc(j.ph)}</bdi> رفت؛ کد <b class="ltr">${esc(j.code)}</b> باید برسد.</span></div>`:`<div class="otptr bad">${ic('alert')}<span>نرفت: ${esc(j.err||'خطای نامعلوم')}</span></div>`}
  catch(e){r.innerHTML=`<div class="otptr bad">${ic('alert')}<span>${esc(e.message)}</span></div>`}};
document.addEventListener('change',async e=>{const c=e.target.closest&&e.target.closest('input[data-otpu]');if(!c)return;const id=+c.dataset.otpu,on=c.checked,k=$('otpKick'),b={otp:on};if(on&&k&&k.checked&&id!==ME.id)b.kick=true;
  c.disabled=true;try{const j=await api('/api/users/'+id,b,'PATCH');USERS=(USERS||[]).map(x=>x.id===j.user.id?j.user:x);if(j.user.id===ME.id){ME={...ME,...j.user};rawSet('m_me',ME)}toast(on?'ورود «'+j.user.name+'» از این به بعد با کد پیامکی است':'کد پیامکی «'+j.user.name+'» خاموش شد');otpPaint()}
  catch(err){c.checked=!on;toast(err.message,true)}finally{c.disabled=false}});

/* پنجره همکار: شماره موبایل + کلید ورود پیامکی */
function usOtpH(u,ed){const ph=u.phone||'',on=!!u.otp;
  return `<div class="us2c us2o"><div class="us2t">${ic('phone')}<b>موبایل و ورود با پیامک</b></div>
  <label class="us2f"><span>شماره موبایل</span><input id="uph" class="ltr" inputmode="tel" value="${esc(ph)}" placeholder="09120000000" autocomplete="off"></label>
  <label class="us2p us2ac"><span class="tx"><b>ورود با کد پیامکی</b><small>بعد از رمز، یک کد ${toFa(String(OTPL))} رقمی به همین شماره پیامک می‌شود</small></span><input type="checkbox" id="uotp"${on?' checked':''}><span class="us2tg"></span></label>
  ${ed&&!on&&u.id!==ME.id?`<label class="us2p us2ac uokk" hidden><span class="tx"><b>همین حالا از گوشی‌هایش بیرون برود</b><small>تا یک بار با کد پیامکی وارد شود</small></span><input type="checkbox" id="ukick"><span class="us2tg"></span></label>`:''}
  <small class="us2uh" id="uotph">${OTPS&&!OTPS.err&&!OTPS.on?'سرویس پیامک هنوز روی سرور تنظیم نشده؛ تا آن موقع کد ورود در «تنظیمات › ورود با کد پیامکی» دیده می‌شود.':''}</small></div>`}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='uotp'){const k=document.querySelector('#sheet .uokk');if(k)k.hidden=!e.target.checked;if(e.target.checked){const p=$('uph');if(p&&!otpEn(p.value)){toast('اول شماره موبایل را بنویسید',true);p.focus()}}}});
/* مقدارهای این بخش برای ساختن/ذخیره همکار */
function usOtpRead(ed,old){const p=$('uph'),o=$('uotp'),k=$('ukick');if(!p||!o)return {};const b={phone:p.value.trim(),otp:o.checked};if(ed&&o.checked&&!(old&&old.otp)&&k&&k.checked)b.kick=true;return b}
