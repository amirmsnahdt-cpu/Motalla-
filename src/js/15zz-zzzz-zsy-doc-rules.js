// v135.3 خواسته صاحب اپ، تنظیمات مشترک خطاهای سند، با پیش‌فرض سازگار با نسخهٔ قبل
IC.drStop='<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8zM8 12h8"/>';
const DOC_RULES=[
 ['قیمت و مظنه','coin',[
   ['buy','خرید بالاتر از طلای خام','اختلاف مجاز با خام سند',0,'٪',100],
   ['manual','فی دستی خرید طلای خام و پارسیان','اختلاف مجاز با خام سند',.1,'٪',100],
   ['madeBuy','فی دستی خرید طلای ساخته','اختلاف مجاز با خام سند',.1,'٪',100],
   ['market','خرید بالاتر از خام بازار','اختلاف مجاز با نرخ تازه',.3,'٪',100],
   ['header','اختلاف نرخ سند و بازار','اختلاف مجاز',4,'٪',100],
   ['itemRate','اختلاف نرخ کالا و سند','اختلاف مجاز',3,'٪',100],
   ['rawRate','اختلاف نرخ ردیف طلا و سند','اختلاف مجاز',6,'٪',100]
 ]],
 ['فروش، اجرت و سود','debt',[
   ['loss','فروش زیر ارزش طلا'],['profit','سود منفی'],['zero','سود صفر'],
   ['wage','اجرت کمتر از فی خرید'],['floor','فروش کمتر از فی خرید'],
   ['below','فروش طلا زیر خام','اختلاف مجاز',.1,'٪',100],
   ['ajP','اجرت زیاد','حداکثر اجرت',40,'٪',1000],['pp','سود زیاد','حداکثر سود',40,'٪',1000]
 ]],
 ['سکه و ارز','usd',[
   ['cost','خرید بالاتر از فی فروش'],['liveFx','اختلاف با نرخ بازار','اختلاف مجاز',3,'٪',1000],
   ['lastFx','اختلاف با آخرین نرخ این دستگاه','اختلاف مجاز',15,'٪',1000]
 ]],
 ['ردیف و تاریخ','cal',[
   ['duplicate','ردیف تکراری طلا، سکه یا ارز'],['weight','وزن زیاد','حداکثر وزن',3000,'گرم',1000000],
   ['future','تاریخ آینده','روزهای مجاز',0,'روز',3650],['past','تاریخ گذشته','روزهای مجاز',2,'روز',3650]
 ]]
];
const docRuleDefs=Object.fromEntries(DOC_RULES.flatMap(g=>g[2]).map(r=>[r[0],r]));
const docModes={stop:'توقف',warn:'هشدار',off:'خاموش'};
const ruleConfig=()=>cfgRec()?.docRules||{};
const ruleDefault=k=>['buy','market','manual'].includes(k)?'stop':'warn';
function ruleMode(k,c=ruleConfig()){
  const m=c[k]?.mode;return Object.hasOwn(docModes,m)?m:ruleDefault(k)
}
function ruleLimit(k,c=ruleConfig()){
  const v=c[k]?.limit,r=docRuleDefs[k];
  return Number.isFinite(v)&&v>=0&&v<=r[5]&&(r[4]!=='روز'||Number.isInteger(v))?v:r[3]
}
const tempAllowed=()=>isAdmin()&&ruleConfig().temporary!==false;
const ruleHard=k=>ruleMode(k)==='stop';
// هر کنترل مستقل است. خاموش کردن یا تأیید یک پیام، کنترل بعدی را حذف نمی‌کند.
function docIssuePick(issues){
  let first=null;
  for(const [code,w] of issues){
    const mode=code?ruleMode(code):'stop';
    if(mode==='off')continue;
    const issue={...w,code,hard:mode==='stop'?1:0};
    if(issue.hard)return issue;
    if(!first)first=issue
  }
  return first
}
function ruleRow([key,title,label,base,unit,max],cfg){
  const mode=ruleMode(key,cfg);
  return `<details class="drRow" data-key="${key}"><summary>${ic('chev')}<span>${title}</span><b data-mode="${mode}">${docModes[mode]}</b></summary>
    <div class="drOpts" role="group" aria-label="${title}">${Object.entries(docModes).map(([m,t])=>`<button type="button" data-act="drMode" data-m="${m}" aria-pressed="${m===mode}">${ic(m==='stop'?'drStop':m==='warn'?'alert':'x')}${t}</button>`).join('')}</div>
    ${label?`<label class="drLimit">${label}<input type="text" inputmode="${unit==='روز'?'numeric':'decimal'}" autocomplete="off" dir="ltr" value="${ruleLimit(key,cfg)}">${unit}</label>`:''}
    <small class="drMeaning">${drDescription[mode]}</small></details>`
}
// v137.0 خواسته صاحب اپ، جست‌وجو بدون بازسازی فیلدهای ویرایش‌شده
const drDescription={stop:'ثبت عادی مجاز نیست.',warn:'با تأیید می‌توان ادامه داد.',off:'پیام این قانون نمایش داده نمی‌شود.'};
const drTemporaryText=on=>on?'پس از تأیید، حساب و در صورت تحویل، موجودی تغییر می‌کند.':'تا رفع خطاهای مسدودکننده، ثبت انجام نمی‌شود.';
function drFilter(){
  const root=$('docRules'),q=srQ($('drSearch').value);
  let count=0;
  for(const group of root.querySelectorAll('section')){
    const rows=group.querySelectorAll('.drRow'),title=group.querySelector('h3').textContent;
    let hits=0;
    for(const row of rows){
      const def=docRuleDefs[row.dataset.key];
      row.hidden=!!q&&!srHit([title,def[1],def[2],row.querySelector('summary b').textContent].join(' '),q);
      if(!row.hidden)hits++
    }
    group.hidden=!!q&&!hits;count+=hits
  }
  root.querySelector('.drReset').hidden=!!q;$('drEmpty').hidden=!!count
}
function drHTML(c){
  return `<button type="button" class="drTemp" role="switch" aria-checked="${c.temporary!==false}" data-act="drTemp">${ic('clock')}<span><b>ثبت موقت با تأیید مدیر</b><small>${drTemporaryText(c.temporary!==false)}</small></span><i aria-hidden="true"></i></button>
    <div class="drLegend">${Object.entries(drDescription).map(([m,t])=>`<div><b data-mode="${m}">${docModes[m]}</b>${t}</div>`).join('')}</div>
    <label class="drFind">${ic('search')}<input type="search" id="drSearch" autocomplete="off" placeholder="جست‌وجو در ${fmt(Object.keys(docRuleDefs).length)} قانون، مثلاً وزن" aria-label="جست‌وجوی قانون"></label>
    <p id="drEmpty" hidden>قانونی پیدا نشد.</p>
    ${DOC_RULES.map(([group,icon,rows])=>`<section><h3>${ic(icon)}${group}</h3>${rows.map(r=>ruleRow(r,c)).join('')}</section>`).join('')}
    <section><h3>${ic('gear')}نمایش و اعتبار نرخ</h3>
      <label class="drLimit">اعتبار نرخ بازار<input id="drMinutes" inputmode="numeric" dir="ltr" value="${ruleMinutes(c)}">دقیقه</label>
      ${[['inline','پیام کنار فیلد و ردیف'],['buzz','لرزش هنگام خطا']].map(([k,t])=>`<label class="drCheck">${t}<input type="checkbox" data-flag="${k}" ${c[k]===false?'':'checked'}></label>`).join('')}
    </section>
    <section><h3>${ic('info')}کنترل‌های ثابت</h3><small>ردیف ناقص، مبلغ یا عیار نامعتبر، طرف حساب نامشخص، مغایرت تخصیص، ورودی ناموجود انبار و تداخل ویرایش با ثبت موقت هم قابل رد کردن نیستند.</small></section>
    <button class="drReset" data-act="drReset">${ic('restore')} بازگشت به پیش‌فرض‌ها</button>`
}
const ruleMinutes=(c=ruleConfig())=>Number.isInteger(c.minutes)&&c.minutes>=1&&c.minutes<=1440?c.minutes:20;
ACT.docRules=()=>{
  if(!isAdmin())return;
  const cfg=ruleConfig();
  sheet(`<div class="sh-h"><b>تنظیم خطاهای سند</b><button class="xgo xtop" data-act="drSave" aria-label="ذخیره تنظیمات خطا">${ic('check')} ذخیره</button><button class="x" data-act="close" aria-label="انصراف">${ic('x')}</button></div><div id="docRules">${drHTML(cfg)}</div>`);
  $('docRules').base=JSON.stringify(cfg);$('drSearch').oninput=drFilter
};
ACT.drTemp=()=>{const b=$('docRules')?.querySelector('.drTemp');if(b){const on=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',String(on));b.querySelector('small').textContent=drTemporaryText(on)}};
ACT.drMode=(d,e)=>{
  const row=e.target.closest('.drRow');if(!row||!Object.hasOwn(docModes,d.m))return;
  const b=row.querySelector('summary b');b.dataset.mode=d.m;b.textContent=docModes[d.m];row.querySelector('.drMeaning').textContent=drDescription[d.m];
  row.querySelectorAll('.drOpts button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.m===d.m)))
};
ACT.drReset=()=>{const root=$('docRules');if(!root)return;root.innerHTML=drHTML({});$('drSearch').oninput=drFilter;root.scrollTop=0;toast('برای اعمال پیش‌فرض‌ها، ذخیره را بزنید')};
function drRead(input,min,max,whole){
  const str=toEn(input.value.trim()).replace(/[٫,]/g,'.'),v=Number(str);
  if(!/^(?:\d+|\d*\.\d+)$/.test(str)||v<min||v>max||whole&&!Number.isInteger(v)){
    if($('drSearch')){$('drSearch').value='';drFilter()}
    input.focus();input.setAttribute('aria-invalid','true');throw Error('عدد '+(whole?'صحیح ':'')+'بین '+fmt(min)+' و '+fmt(max)+' وارد کنید')
  }
  input.removeAttribute('aria-invalid');return v
}
ACT.drSave=()=>{
  const root=$('docRules');if(!isAdmin()||!root)return;
  if(root.base!==JSON.stringify(ruleConfig()))return toast('تنظیمات تغییر کرده است. دوباره باز کنید',true);
  const cfg={...ruleConfig(),temporary:root.querySelector('.drTemp').getAttribute('aria-checked')==='true'};
  try{
    for(const row of root.querySelectorAll('.drRow')){
      const k=row.dataset.key,def=docRuleDefs[k],input=row.querySelector('input'),mode=row.querySelector('summary b').dataset.mode;
      cfg[k]={mode};
      if(input){
        try{cfg[k].limit=drRead(input,0,def[5],def[4]==='روز')}
        catch(err){row.open=true;input.focus();throw err}
      }
    }
    cfg.minutes=drRead($('drMinutes'),1,1440,true);
    root.querySelectorAll('[data-flag]').forEach(x=>cfg[x.dataset.flag]=x.checked)
  }catch(err){return toast(err.message,true)}
  const old=ruleConfig(),changes=Object.keys(docRuleDefs).filter(k=>ruleMode(k,old)!==ruleMode(k,cfg)||ruleLimit(k,old)!==ruleLimit(k,cfg)).map(k=>docRuleDefs[k][1]+' · '+docModes[cfg[k].mode]+(cfg[k].limit!=null?' '+toFa(String(cfg[k].limit))+' '+docRuleDefs[k][4]:''));
  cfgRec(1).docRules=cfg;saveCu();
  logA('edit','تنظیم خطاهای سند','ثبت موقت '+(cfg.temporary?'روشن':'خاموش')+' · '+changes.join('، '));
  closeSheet();toast('تنظیمات خطاهای سند ذخیره شد')
};
