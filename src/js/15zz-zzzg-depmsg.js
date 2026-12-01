/* ---- v111.2 پیام اطلاعات واریز به پرداخت‌کننده ----
   صاحب اپ (صفحه واریزی با تسویه «مکرم بهار ۲۷۱٫۷ م · در انتظار تأیید»): «وقتی واریزی از مشتری به مشتری تخصیص می‌دهم، در سند مشتری قسمتی داشته باشم
   که اطلاعات حساب و مبلغ را با زدن یک دکمه برای همان شخص پیام بدهم و ارسال شود».
   روی هر ردیف «حواله به مشتری» (m:'dep') در سند پرداخت‌کننده، و روی ردیف تسویه مشتری در صفحه واریزی، دکمه آبی «پیام به …» →
   پنجره: گیرنده (نام + شماره همراه، از پرونده حساب؛ اگر نیست همان‌جا نوشته و در حساب ذخیره می‌شود)، متن آماده و قابل ویرایش
   (سلام، مبلغ با عدد و به حروف، به نام، بانک، شبا، کارت، بابت سند)، و ارسال با پیامک / واتس‌اپ / بقیه برنامه‌ها / کپی. */
let DPM=null;
IC.chat='<path d="M20 12a8 8 0 0 1-11.8 7L4 20l1.1-3.9A8 8 0 1 1 20 12z"/><path d="M8.5 11h7M8.5 14h4.5"/>';
if(!IC.phone)IC.phone='<path d="M5 4h3.5l1.5 4-2 1.3a10 10 0 0 0 4.7 4.7L14 12l4 1.5V17a2 2 0 0 1-2.2 2A15 15 0 0 1 3 6.2 2 2 0 0 1 5 4z"/>';
const dpmPh=v=>{let d=toEn(String(v||'')).replace(/\D/g,'');if(d.startsWith('0098'))d=d.slice(2);if(d.startsWith('98')&&d.length===12)return d;if(d.startsWith('0')&&d.length===11)return '98'+d.slice(1);if(d.length===10&&d[0]==='9')return '98'+d;return d};
const dpmOk=v=>/^989\d{9}$/.test(dpmPh(v));
/* عدد به حروف فارسی (تا میلیاردها) */
function dpmWords(n){n=Math.round(+n||0);if(!n)return 'صفر';const O=['','یک','دو','سه','چهار','پنج','شش','هفت','هشت','نه'],T=['ده','یازده','دوازده','سیزده','چهارده','پانزده','شانزده','هفده','هجده','نوزده'],D=['','','بیست','سی','چهل','پنجاه','شصت','هفتاد','هشتاد','نود'],H=['','صد','دویست','سیصد','چهارصد','پانصد','ششصد','هفتصد','هشتصد','نهصد'];
  const g3=x=>{const h=Math.floor(x/100),r=x%100,P=[];if(h)P.push(H[h]);if(r>=10&&r<20)P.push(T[r-10]);else{const d=Math.floor(r/10),o=r%10;if(d)P.push(D[d]);if(o)P.push(O[o])}return P.join(' و ')};
  const U=['','هزار','میلیون','میلیارد','هزار میلیارد'],P=[];let i=0;while(n>0&&i<U.length){const x=n%1000;if(x)P.unshift(g3(x)+(U[i]?' '+U[i]:''));n=Math.floor(n/1000);i++}return P.join(' و ')}
function dpmTxt(e,a,c,no){const bk=(e.bankShow||e.bank||ibanBank(e.iban)||'').replace(/^بانک\s*/,''),shop=((cfgRec()||{}).shop||{}).nm||'طلا و جواهر مطلا',nm=c?cuName(c).replace(/\s*\(.*?\)\s*/g,' ').trim():'';
  /* v114.3 (صاحب اپ: «عددها انگلیسی باشد؛ رسید به شماره پیگیری واریزی‌ها فرستاده شود و شماره نوشته شود»): همه رقم‌ها لاتین (en)؛
     شماره پیگیری = «شماره پیگیری واریزی‌ها» در تنظیمات فاکتور (wdt)، وگرنه تلفن فروشگاه */
  const en=v=>toEn(String(v==null?'':v)),cd=en(e.card||'').replace(/\D/g,''),cg=cd.length===16?cd.replace(/(\d{4})(?=\d)/g,'$1 '):en(e.card||'');
  let tr='';try{tr=en(invCfg('sale').wdt||'')}catch(_){}if(!tr)tr=en(((cfgRec()||{}).shop||{}).tel||'');tr=tr.trim();
  const A=['به نام: '+accName(e),bk?'بانک: '+bk:'',e.iban?'شبا: '+en(ibanSp(e.iban)):'',e.card?'کارت: '+cg:'',no!=null&&no!==''?'بابت: سند '+en(no):''].filter(Boolean);
  return [(nm?'سلام '+nm+' عزیز':'سلام')+'،','لطفاً مبلغ '+en(fmt(a))+' تومان ('+dpmWords(a)+' تومان) را به حساب زیر واریز کنید:','',...A,'',tr?'لطفاً پس از واریز، عکس رسید را به شماره '+tr+' بفرستید.':'لطفاً پس از واریز، عکس رسید را بفرستید.','با سپاس، '+shop].join('\n')}
ACT.dpMsg=d=>{const e=entries.find(z=>String(z.id)===String(d.e));if(!e){toast('واریزی پیدا نشد',true);return}const a=+d.a||depAmt(d);if(!(a>0)){toast('اول مبلغ را بنویسید',true);return}
  const c=d.cu!=null&&d.cu!==''?custs.find(z=>String(z.id)===String(d.cu)):(typeof svCu==='function'&&sv?svCu():null);
  const mv=String(d.i||'').match(/^v(.+)\.(\d+)$/),tv=mv&&c?(c.txs||[]).find(x=>String(x.id)===mv[1]):null;
  const no=d.no!=null&&d.no!==''?d.no:tv?tv.no:(sv&&sv.edit&&String(sv.cuId)===String(c&&c.id)?sv.edit.no:'');
  DPM={e:e.id,a,cu:c?c.id:null,ph:c&&c.phone?String(c.phone):'',t:dpmTxt(e,a,c,no!==''&&no!=null?String(no):'')};sheet(dpmHTML());dpmBind()};
function dpmHTML(){const c=DPM.cu!=null?custs.find(z=>String(z.id)===String(DPM.cu)):null,ok=dpmOk(DPM.ph);
  return `<div class="sh-h"><div><b>پیام اطلاعات واریز</b><small class="shsub">${c?'به «'+esc(cuName(c))+'» · ':''}${fmt(DPM.a)} تومان</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
  <div class="dpm"><label class="dpmp"><span>${ic('phone')}</span><input id="dpmP" class="ltr" type="tel" inputmode="tel" value="${esc(toFa(DPM.ph))}" placeholder="شماره همراه گیرنده" autocomplete="off" aria-label="شماره همراه"><em id="dpmPk" class="${ok?'ok':''}">${ok?ic('check'):''}</em></label>
  ${c&&!c.phone?`<small class="dpmn">شماره در حساب «${esc(cuName(c))}» ثبت نیست؛ بعد از ارسال در حسابش ذخیره می‌شود</small>`:''}
  <textarea id="dpmT" rows="10" aria-label="متن پیام">${esc(DPM.t)}</textarea>
  <div class="dpmb"><button type="button" class="s" data-act="dpmGo" data-k="sms">${ic('chat')}<b>پیامک</b></button><button type="button" class="w" data-act="dpmGo" data-k="wa">${ic('chat')}<b>واتس‌اپ</b></button><button type="button" class="o" data-act="dpmGo" data-k="sh">${ic('share')}<b>برنامه‌های دیگر</b></button><button type="button" class="c" data-act="dpmGo" data-k="cp">${ic('copy')}<b>کپی متن</b></button></div></div>`}
function dpmBind(){const P=$('dpmP'),T=$('dpmT');if(P)P.oninput=()=>{DPM.ph=P.value;const k=$('dpmPk'),ok=dpmOk(P.value);if(k){k.className=ok?'ok':'';k.innerHTML=ok?ic('check'):''}};if(T)T.oninput=()=>{DPM.t=T.value}}
ACT.dpmGo=async d=>{if(!DPM)return;const t=($('dpmT')||{}).value||DPM.t,ph=dpmPh(($('dpmP')||{}).value||DPM.ph),k=d.k;
  if((k==='sms'||k==='wa')&&!dpmOk(ph)){toast('شماره همراه گیرنده را درست بنویسید',true);const P=$('dpmP');if(P)P.focus();return}
  /* شماره تازه در حساب پرداخت‌کننده */
  if((k==='sms'||k==='wa')&&DPM.cu!=null){const c=custs.find(z=>String(z.id)===String(DPM.cu));if(c&&!c.phone){c.phone='0'+ph.slice(2);saveCu()}}
  const open=u=>{const a=document.createElement('a');a.href=u;if(/^https?:/.test(u)){a.target='_blank';a.rel='noopener'}document.body.appendChild(a);a.click();a.remove()};
  if(k==='sms'){open('sms:+'+ph+(/iPhone|iPad|iPod/.test(navigator.userAgent)?'&':'?')+'body='+encodeURIComponent(t))}
  else if(k==='wa'){open('https://wa.me/'+ph+'?text='+encodeURIComponent(t))}
  else if(k==='sh'){if(window.AndroidBridge&&AndroidBridge.share){AndroidBridge.share(t)}else if(navigator.share){try{await navigator.share({text:t})}catch(_){return}}else{cpOut(t,'متن پیام کپی شد');return}}
  else{const ok=await copyText(t);if(ok)toast('متن پیام کپی شد');else cpOut(t,'');return}
  logA('msg','پیام اطلاعات واریز',(DPM.cu!=null?cuName(custs.find(z=>String(z.id)===String(DPM.cu))||{})+' | ':'')+fmt(DPM.a)+' تومان'+(k==='sms'?' · پیامک':k==='wa'?' · واتس‌اپ':''),{ids:[DPM.e],...(DPM.cu!=null?{cu:DPM.cu}:{})})};
