/* ---- v110.5 «حساب سند» در جزئیات واریزی ----
   صاحب اپ (سند ۲۸۷۷: خرید ۱٬۰۲۹٫۷ م، حواله ۵۰ م از بانک، واریزی ۹۸۰ م): «۵۰ تومان در لیست پرداخت باید باشه برای این واریزی ۹۸۰ تومان با هر تسویه دیگه».
   واریزیِ ساخته‌شده از یک سند فقط «باقی» بدهی همان سند است؛ این کارت نشان می‌دهد این باقی چطور درآمده:
   خرید سند ± هر پرداخت/دریافت/اضافه/کسرِ همان سند (حواله، نقد، کارتخوان، حواله مشتری، تخفیف…) = مانده سند،
   و مانده سند میان واریزی‌های همان سند (این واریزی، واریزی‌های دیگر، نرفته به لیست) چطور تقسیم شده. فقط نمایش؛ هیچ عددی ذخیره نمی‌شود. */
function depAccH(x){try{
  const e0=entries.find(z=>z.id===famRoot(x))||x;if(!e0||!e0.wd)return '';const D=depDoc(e0);if(!D)return '';const t=D.t,c=D.c;
  /* v110.8: پایه = سند بدون هیچ ردیف پرداخت. ردیف‌های «واریز» (m:'wd') که wdSync برای بخش‌های تأییدشده و تسویه‌ها می‌نویسد هم بدهی را کم می‌کنند؛
     قبلاً در پایه بودند و «خرید و کالاهای سند» بعد از هر تأیید بانک کوچک‌تر نشان داده می‌شد. مانده سند برای واریز = پایه ± پرداخت‌های غیرواریزی. */
  const base={...t,pays:[]},G=Math.round(txD(base).r||0);
  const L=(t.pays||[]).filter(p=>p.m!=='wd').map(p=>({p,v:Math.round((txD({...base,pays:[p]}).r||0)-G)})).filter(o=>o.v);
  if(!L.length)return '';const R=G+L.reduce((s,o)=>s+o.v,0);
  const W=entries.filter(z=>!z.del&&z.splitOf==null&&z.wd&&String(z.wd.cu)===String(c.id)&&String(z.wd.no)===String(t.no)),me=W.find(z=>z.id===e0.id),oth=W.filter(z=>z.id!==e0.id);
  const amM=me?wdFamAmt(me):0,amO=oth.reduce((s,z)=>s+wdFamAmt(z),0),rest=Math.max(0,R-amM-amO);
  const sg=v=>v<0?'−':'+',row=(ic,cls,t1,t2,v,s)=>`<div class="eitr dac ${cls}"><span class="ei">${ic}</span><span class="tx"><b>${t1}</b>${t2?`<small>${t2}</small>`:''}</span><b class="am">${s||''}${fmt(Math.abs(v))} <i>تومان</i></b></div>`;
  const ln=L.map(({p,v})=>{const lb=esc(String(pyLab(p,1)).replace(/ · (طلبکاریم|بدهکاریم)$/,'')),pd=v<0;return row(pd?'↗':'↘',pd?'dpd':'drc',lb,(pd?'پرداخت‌شده در همین سند':'به بدهی همین سند اضافه شد')+(p.tn?' · پیگیری '+esc(toFa(p.tn)):''),v,sg(v)+' ')}).join('');
  const dep=row('◆','dme','این واریزی',me?'واریز به حساب مشتری':'',amM)+(oth.length?row('◆','dot','واریزی‌های دیگر همین سند',toFa(oth.length)+' واریزی',amO):'')+(rest?row('!','drs','نرفته به لیست واریز','هنوز واریزی ندارد',rest):'');
  return `<div class="esec eit dacc"><b>حساب سند ${esc(toFa(String(t.no)))}</b><small class="emeta">این واریزی باقی بدهی همین سند است، بعد از تسویه‌های دیگرش</small>
  <div class="eitl">${row('◆','dby','خرید و کالاهای سند','',G)}${ln}<div class="eitr dac dsm"><span class="ei">=</span><span class="tx"><b>مانده سند برای واریز</b></span><b class="am">${fmt(R)} <i>تومان</i></b></div>${dep}</div>${rsCands(c,t).length&&rsDep(c,t)?`<button class="rsgo" data-act="rsGo" data-cu="${c.id}" data-tx="${t.id}">${ic('check')}<span>حوالهٔ رسیددار، تسویهٔ همین واریزی شود</span></button>`:''}</div>`}catch(err){console.warn('depAccH',err);return ''}}
