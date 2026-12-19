// v133.7 خواسته صاحب اپ، انتخاب مسیر ثابت برای پشتیبان بدون عکس و ارسال به دراپ‌باکس شخصی مدیر
IC.bkCloud='<path d="M7 18H6a5 5 0 0 1-.7-9.95A7 7 0 0 1 19 9a4.5 4.5 0 0 1-.5 9H17M12 21V10m-4 4 4-4 4 4"/>';
IC.bkFolder='<path d="M3 18V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18"/>';
// v133.7 خواسته صاحب اپ، پوشه‌های فارسی به ترتیب مسیر خوانده شوند.
const bkPathView=dir=>dir.split('/').map(s=>s?`<bdi>${esc(s)}</bdi>`:'').join('/');
const bkCloudTime=ts=>`${relDay(isoOfTs(ts))} · <bdi>${hm(ts)}</bdi>`;
// v134.6 خواسته صاحب اپ، یک پوشه برای هر دو فایل با وضعیت و زمان‌بندی مستقل
function bkCloudProgress(job){
  const pct=job.total?Math.min(99,Math.floor(job.done*100/job.total)):0;
  const label=job.phase==='build'?'ساخت فایل':job.phase==='upload'?'ارسال':job.phase==='verify'?'بررسی فایل':'آماده‌سازی';
  return `<div class="bkCloudProgress" role="status"><b>${label} ${job.total&&job.phase!=='verify'?toFa(pct)+'٪':'…'}</b>
    <div class="bk9bar"><i style="width:${job.phase==='verify'?100:pct}%"></i></div></div>`;
}
function bkCloudRow(c,full){
  const last=full?c.lastFull:c.last, error=full?c.fullError:c.error, job=full&&c.fullJob;
  const label=full?'پشتیبان کامل با عکس':'پشتیبان بدون عکس';
  // v135.3 خواسته صاحب اپ، زمان یکسان در خلاصه و تنظیمات
  const when=full?(c.weekly?'جمعه‌ها · ۰۰:۰۵':'ذخیرهٔ دستی'):(c.nightly?'هر شب · ۰۰:۰۵':'ذخیرهٔ دستی');
  const act=full?'bkCloudFull':'bkCloud';
  return `<div class="bkCloudRow"><div class="bkFast"><div><b>${label}</b><small>${ic(full?'cal':'clock')} ${when}</small></div>
    ${job?bkCloudProgress(job):bkBtn(act,'','btn bkgo sm','bkCloud','ذخیره', 'ذخیرهٔ '+label+' در دراپ‌باکس',!!c.fullJob)}</div>
    ${job?'<div class="bkdNote bkContinue">با بستن برنامه، ذخیره روی سرور ادامه دارد.</div>':''}
    ${error?`<div class="bkdNote err" role="alert">${ic('alert')} ${esc(error)}</div>`:''}
    ${last?`<div class="bkdNote">${ic('check')} آخرین ذخیره ${bkCloudTime(last.at)} · ${fsz(last.size)}</div>`:''}</div>`;
}
function bkDestH(c,at){
  const auth=c.renewal||c;
  if(auth.url&&auth.expiresIn!=null)auth.validUntil??=Date.now()+auth.expiresIn;
  const active=!!c.path;
  const local=BK?.dir?.name;
  const path=active?(c.path==='/'?'پوشهٔ اصلی':`<bdi dir="ltr">${bkPathView(c.path)}</bdi>`):c.connected?'انتخاب پوشه':c.url?(c.automatic?'ادامهٔ ورود به دراپ‌باکس':'ادامه با کد دراپ‌باکس'):local?`این دستگاه · <bdi>${esc(local)}</bdi>`:'اتصال به دراپ‌باکس';
  if(active)return `<div class="bk9f b bkdCard bkPair">
    ${bkCloudRow(c,false)}${bkCloudRow(c,true)}
    <div class="bkdRow"><button class="bkdGo" data-act="bkDest" ${c.fullJob?'disabled':''}><i>${ic('bkFolder')}</i><span>دراپ‌باکس · مسیر مشترک<small>${path}</small></span>${ic('chev')}</button>
    <button class="bkdLocal" data-act="bkData" aria-label="دانلود بدون عکس روی دستگاه" title="${esc(local||'دانلود بدون عکس')}"><span class="bkl">${ic('down')}</span></button></div>
    </div>`;
  return `<div class="bk9f b bkdCard">
    <div class="bkFast"><div><b>پشتیبان بدون عکس</b><small>همهٔ حساب‌ها، سندها و اطلاعات</small>
    ${at?`<small>آخرین دانلود ${bkCloudTime(at)}</small>`:''}</div>
    ${bkBtn('bkData','','btn bkgo sm','down','دانلود سریع')}</div>
    <div class="bkdRow"><button class="bkdGo" data-act="bkDest"><i>${ic('bkFolder')}</i><span>مسیر ذخیره‌سازی<small>${path}</small></span>${ic('chev')}</button></div>
    </div>`}
const bkDbCall=(action,body={})=>api('/api/backup/dropbox',{action,revision:BK?.dropbox?.revision,...body});
// v134.0 خواسته صاحب اپ، مجوز در مرورگر خود کاربر و انتخاب پوشه از درون پشتیبان‌ها
IC.bkNewDir='<path d="M3 18V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z M12 11v6 M9 14h6"/>';
let bkDbBusy=false,bkDbTimer,bkDbChecking;
const bkDbAct=(op,icon,label,extra='')=>`<button type="button" data-act="bkDb" data-do="${op}" aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${ic(icon)}</button>`;
const bkDbLink=(url,label)=>`<a class="btn bkgo" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${ic('open')} ${label}</a>`;
const bkDbConsole='https://www.dropbox.com/developers/apps';
const bkDbSetupLink=label=>`<div class="dbxOpen">${bkDbLink(bkDbConsole,label)}${bkDbAct('copyLink','copy','کپی لینک پنل دراپ‌باکس')}</div>`;
// v134.3 خواسته صاحب اپ، تعویض برنامه و ورود با کد بدون نیاز به نشانی بازگشت
IC.bkKey='<circle cx="8" cy="15" r="5"/><path d="m11.5 11.5 8-8M16 7l3 3m0-6 2 2M7 16h.01"/>';
function bkDbChoice(op,icon,label,extra=''){
  return `<button type="button" class="dbChoice" data-act="bkDb" data-do="${op}">${ic(icon)}<span>${label}</span>${extra}${ic('chev')}</button>`
}
function bkDbIntro(icon,title,desc){
  return `<div class="dbxIntro"><i>${ic(icon)}</i><div><b>${title}</b><small id="bkLoginHint" role="status">${desc}</small></div></div>`
}
function bkDbClient(c){
  if(!c.url)return '';
  const u=new URL(c.url);
  return u.origin==='https://www.dropbox.com'?u.searchParams.get('client_id')||'':'';
}
IC.bkHelp='<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.7 2.5c-1.3.8-1.7 1.2-1.7 2.5M12 17h.01"/>';
const bkHelpTitle=label=>`<summary>${ic('bkHelp')}<span>${label}</span>${ic('chev')}</summary>`;
function bkDbSetup(setup){
  return `${bkDbIntro('bkKey',setup?'برنامهٔ جدید دراپ‌باکس':'راه‌اندازی یک‌باره','از Settings برنامهٔ فعال فقط App key را کپی کن. به رمز یا App secret نیازی نیست.')}
    <label for="bkKey">شناسهٔ برنامه <bdi dir="ltr">App key</bdi></label>
    <div class="bkdInput"><input dir="ltr" id="bkKey" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="شناسه را اینجا بچسبان" enterkeyhint="done"></div>
    <button class="btn bkgo" data-act="bkDb" data-do="manual">ادامه با کد ${ic('chev')}</button>
    <details class="dbHelp">${bkHelpTitle('شناسه را از کجا بگیرم؟')}
      ${bkDbSetupLink('پنل برنامه‌های دراپ‌باکس')}
      <p>برنامهٔ مطلا را باز کن. اگر هنوز آن را نساخته‌ای، از Create app گزینه‌های Scoped access و App folder را انتخاب کن.</p>
      <p>در Permissions فقط این سه مجوز را فعال کن و Save changes را بزن.</p>
      <bdi dir="ltr">account_info.read · files.metadata.read · files.content.write</bdi>
    </details>`
}
// v134.4 خواسته صاحب اپ، گرفتن تأیید تازه از همان حساب بدون حذف تنظیمات قبلی
function bkDbLogin(c){
  const suffix=bkDbClient(c).slice(-4);
  const change=c.editable?bkDbChoice('setup','bkKey','تغییر شناسهٔ برنامه',suffix?`<bdi dir="ltr">…${esc(suffix)}</bdi>`:''):'';
  if(!c.url)return bkDbIntro('bkCloud','آماده‌سازی ورود','کمی صبر کن…')+bkDbChoice(c.preferCode?'manual':'automatic','refresh','تلاش دوباره')+change;
  const more=`${change}<details class="dbHelp">${bkHelpTitle('مشکل در ورود؟')}
    <p>پیام «This app is currently disabled» یعنی برنامه غیرفعال است. ${c.editable?'از «تغییر شناسهٔ برنامه» شناسهٔ برنامهٔ فعال را وارد کن.':'شناسهٔ دراپ‌باکس روی سرور باید به‌روز شود.'}</p>
    ${!c.denied&&!c.ready?bkDbChoice('restart','refresh','دریافت لینک تازه'):''}
    <p>اگر نشانی بازگشت پذیرفته نشد، با کد وارد شو. برای ورود خودکار، این نشانی را در Redirect URIs دراپ‌باکس ثبت کن.</p>
    <button class="dbxCopy" data-act="bkDb" data-do="copy">${ic('copy')} کپی نشانی بازگشت مطلا</button></details>`;
  if(c.denied)return bkDbIntro('undo','اجازهٔ اتصال داده نشد','برای اتصال در دراپ‌باکس روی Allow بزن.')+
    `<button class="btn bkgo" data-act="bkDb" data-do="restart">${ic('refresh')} تلاش دوباره</button>`+bkDbChoice('manual','copy','ورود با کد')+more;
  if(c.ready)return bkDbIntro('clock','تأیید دراپ‌باکس دریافت شد','در حال اتصال به حساب…')+bkDbChoice('finish','refresh','ادامهٔ اتصال')+change;
  if(c.automatic)return bkDbIntro('bkCloud','ورود به حساب','در دراپ‌باکس روی Allow بزن و به مطلا برگرد تا پوشه را انتخاب کنی.')+
    bkDbLink(c.url,'ورود به دراپ‌باکس')+
    `<div id="bkChecking" hidden>${bkDbChoice('finish','refresh','تأیید کردم، ادامه بده')}</div>`+
    bkDbChoice('manual','copy','ورود با کد')+more;
  const help=c.renewing?`<details class="dbHelp">${bkHelpTitle('بررسی شناسه و مجوزها')}
    <p>چهار نویسهٔ آخر App key باید <bdi dir="ltr">${esc(suffix)}</bdi> باشد. در Permissions همان برنامه فقط این سه مجوز را لازم داری.</p>
    <bdi dir="ltr">account_info.read · files.metadata.read · files.content.write</bdi>
    <p>بعد از Save changes، از همین‌جا کد تازه بگیر.</p>
    ${bkDbSetupLink('پنل برنامه‌های دراپ‌باکس')}</details>`:bkDbChoice('automatic','open','ورود بدون کد')+more;
  return `${bkDbIntro('bkCloud',c.renewing?'اجازهٔ ذخیرهٔ پشتیبان':'ورود با کد',c.renewing?'با همان حساب روی Allow بزن و کد تازه را اینجا وارد کن. مسیر ذخیره تغییر نمی‌کند.':'در دراپ‌باکس روی Allow بزن. کدی را که می‌بینی کپی کن و به همین صفحه برگرد.')}
    ${bkDbLink(c.url,c.renewing?'تأیید در دراپ‌باکس':'دریافت کد از دراپ‌باکس')}
    <div id="bkCodeStep">
      <label for="bkCode">کد یک‌بارمصرف دراپ‌باکس</label>
      <div class="bkdInput"><input type="password" dir="ltr" id="bkCode" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="1024" placeholder="کد را اینجا بچسبان" enterkeyhint="done"></div>
      <button class="btn bkgo" data-act="bkDb" data-do="connect" hidden>${ic('bkFolder')} ${c.renewing?'بررسی دسترسی':'اتصال و انتخاب پوشه'}</button>
    </div>
    ${help}`
}
function bkCloudSheet(c,setup=false){
  clearTimeout(bkDbTimer);
  if(c.renewal)c={...c.renewal,renewing:true};
  const cta=c.connected?`<button class="btn bkgo" data-act="bkDb" data-do="save" disabled>${ic('check')} انتخاب</button>`:'';
  const back=setup||c.renewing?bkDbAct('back','back','برگشت'):'';
  const title=c.renewing?'تأیید دوبارهٔ دسترسی':c.connected?'انتخاب پوشه':setup?'تغییر شناسهٔ برنامه':'اتصال به دراپ‌باکس';
  const needsKey=setup||(!c.url&&!c.hasKey&&!c.connected);
  let h='';
  if(c.connected){
    h=`<div class="dbxWho">${ic('bkCloud')}<bdi dir="ltr">${esc(c.email)}</bdi>${bkDbAct('ask','gear','مدیریت اتصال')}</div>
      <div id="bkUnlink" hidden><button data-act="bkDb" data-do="renew">${ic('refresh')} تأیید دوبارهٔ دسترسی</button><button data-act="bkDb" data-do="disconnect">قطع اتصال</button>
      <span>با قطع اتصال، فایل‌های قبلی در دراپ‌باکس می‌مانند.</span></div>
      <div class="dbxBar">${bkDbAct('up','back','پوشهٔ بالاتر','disabled')}<div id="bkCrumbs">دراپ‌باکس</div>
      ${bkDbAct('new','bkNewDir','پوشهٔ تازه','disabled')}</div>
      <div id="bkNewBox" hidden><label for="bkNewName">نام پوشهٔ تازه</label><div class="bkdInput">
        <input id="bkNewName" dir="auto" maxlength="255" placeholder="مثلاً پشتیبان مطلا" autocomplete="off" enterkeyhint="done">
        ${bkDbAct('new','x','انصراف')}</div><small>با تأیید، این پوشه ساخته و انتخاب می‌شود.</small></div>
      <div class="dbxList" id="bkFolders" aria-label="پوشه‌های دراپ‌باکس"></div>
      ${!c.path?`<button type="button" class="dbxQuick" data-act="bkDb" data-do="suggest" hidden>${ic('bkFolder')}<span>انتخاب پوشهٔ پیشنهادی<bdi dir="ltr">/Motalla/Backups</bdi></span>${ic('chev')}</button>`:''}
      <label class="bkdSwitch">${ic('clock')}<span>بدون عکس · هر شب<small>ساعت ۰۰:۰۵ به وقت تهران</small></span>
        <input type="checkbox" role="switch" id="bkNight" ${c.nightly?'checked':''}></label>
      <label class="bkdSwitch">${ic('cal')}<span>کامل با عکس · هر هفته<small>بامداد جمعه، ساعت ۰۰:۰۵ به وقت تهران</small></span>
        <input type="checkbox" role="switch" id="bkWeekly" ${c.weekly?'checked':''}></label>`;
  }else h=needsKey?bkDbSetup(setup):bkDbLogin(c);
  sheet(`<div id="bkDestSheet" class="bkdSheet dbx${c.connected?'':' dbAuth'}"><div class="sh-h">${back}<b>${title}</b>${cta}<button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>
    ${h}<div class="bkdWarn" id="bkCloudMsg" role="status"></div>${!setup&&!c.renewing?bkDirH():''}</div>`);
  $('sheet').scrollTop=0;
  if(c.connected){
    $('bkNewName').oninput=()=>{$('bkCloudMsg').textContent=''};
    $('bkNewName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ACT.bkDb({do:'save'})}};
    return ACT.bkDb({do:'browse',path:c.path||'/'});
  }
  const panel=$('bkDestSheet'),code=$('bkCode');
  const msg=$('bkCloudMsg');
  panel.insertBefore(msg,panel.querySelector(':scope > :is(#bkChecking,.dbChoice,.dbHelp)')||null);
  if(needsKey){
    $('bkKey').oninput=()=>{msg.textContent=''};
    $('bkKey').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ACT.bkDb({do:'manual'})}};
    return;
  }
  if(!c.url&&c.hasKey)return ACT.bkDb({do:c.preferCode?'manual':'automatic'});
  if(code){
    code.oninput=()=>{
      const filled=!!code.value.trim();
      panel.querySelector('[data-do=connect]').hidden=!filled;
      panel.classList.toggle('hasCode',filled);
      $('bkCloudMsg').textContent='';
    };
    code.onkeydown=e=>{if(e.key==='Enter'&&code.value.trim()){e.preventDefault();ACT.bkDb({do:'connect'})}};
  }
  const link=panel.querySelector('a[href^="https://www.dropbox.com/oauth2/authorize"]');
  if(link)link.addEventListener('click',e=>{
    if(c.validUntil&&Date.now()>=c.validUntil){e.preventDefault();ACT.bkDb({do:'restart'});return}
    if(c.automatic){
      $('bkChecking').hidden=false;
      $('bkLoginHint').textContent='پس از تأیید در دراپ‌باکس، پوشه‌های حسابت اینجا نمایش داده می‌شوند.';
      bkDbWatch(1200);
    }else{
      code.value='';code.oninput();
      $('bkLoginHint').textContent=c.renewing?'کد تازه را فقط همین‌جا وارد کن و «بررسی دسترسی» را بزن.':'کد را فقط همین‌جا وارد کن و «اتصال و انتخاب پوشه» را بزن.';
    }
  });
  if(c.ready)bkDbWatch(50);
}
ACT.bkDest=()=>{if(isAdmin()&&BK?.dropbox&&!bkBusy&&!bkDbBusy)bkCloudSheet(BK.dropbox)};
function bkDbBack(){
  const action=$('bkDestSheet')?.querySelector('[data-do=back]')?'back':$('bkUnlink')&&!$('bkUnlink').hidden?'ask':
    $('bkNewBox')&&!$('bkNewBox').hidden?'new':$('bkFolders')?.dataset.path?.length>1?'up':'';
  if(!action)return false;
  ACT.bkDb({do:action});
  return true;
}
function bkDbWatch(ms){
  clearTimeout(bkDbTimer);
  const panel=$('bkDestSheet');
  if(!panel||!panel.querySelector('[data-do=finish]')||!BK?.dropbox?.automatic||BK.dropbox.denied||!BK.dropbox.url)return;
  bkDbTimer=setTimeout(()=>{
    if(panel!==$('bkDestSheet')||document.hidden||cur!=='backups')return;
    if(bkDbBusy)return bkDbWatch(1500);
    bkDbChecking=ACT.bkDb({do:'finish',silent:true}).finally(()=>{bkDbChecking=null});
  },ms);
}
window.addEventListener('pageshow',()=>bkDbWatch(300));
window.addEventListener('focus',()=>bkDbWatch(300));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)bkDbWatch(300)});
function bkDbList(dir,res,more){
  const el=$('bkFolders'),panel=$('bkDestSheet'),crumbs=$('bkCrumbs');
  if(!more){
    el.replaceChildren();el.dataset.path=dir;
    const parts=dir.split('/').filter(Boolean),label=parts.pop()||'دراپ‌باکس';
    crumbs.innerHTML=`${parts.length?`<small><bdi dir="ltr">${bkPathView('/'+parts.join('/'))}</bdi></small>`:''}<bdi>${esc(label)}</bdi>`;
    const quick=panel.querySelector('.dbxQuick');
    if(quick)quick.hidden=dir!=='/';
    panel.querySelector('[data-do=up]').disabled=dir==='/';
    panel.querySelector('[data-do=new]').disabled=false;
    panel.querySelector('[data-do=save]').disabled=false;
    el.scrollTop=0;
  }
  el.querySelector('[data-do=more]')?.remove();
  el.insertAdjacentHTML('beforeend',res.folders.map(p=>`<button data-act="bkDb" data-do="browse" data-path="${esc(p)}">
    ${ic('bkFolder')}<bdi>${esc(p.split('/').pop())}</bdi>${BK.dropbox.path===p?ic('check'):''}${ic('chev')}</button>`).join(''));
  el.dataset.cursor=res.more||'';
  if(res.more)el.insertAdjacentHTML('beforeend',`<button data-act="bkDb" data-do="more">${ic('plus')} پوشه‌های بیشتر</button>`);
  if(!el.children.length)el.innerHTML=`<p>${ic('bkFolder')}زیرپوشه‌ای نیست</p>`;
}
ACT.bkDb=async d=>{
  // لمس تغییر برنامه یا روش ورود هنگام بررسی خودکار از دست نرود.
  if(bkDbChecking&&!d.silent){
    const from=$('bkDestSheet');
    await bkDbChecking;
    if(from!==$('bkDestSheet'))return;
  }
  if(!isAdmin()||bkDbBusy||bkBusy||!BK?.dropbox)return;
  const c=BK.dropbox,quick=d.do==='suggest',manual=d.do==='manual'||(d.do==='restart'&&!c.automatic);
  const action=c.renewal&&d.do==='back'?'cancel':c.renewal&&d.do==='restart'?'renew':
    quick?'save':['manual','automatic','restart'].includes(d.do)?'start':d.do;
  const panel=$('bkDestSheet'),msg=$('bkCloudMsg'),el=$('bkFolders');
  if(!panel||!msg)return;
  const path=el?.dataset.path||'/', parent=path.slice(0,path.lastIndexOf('/'))||'/';
  const newBox=$('bkNewBox'),newName=$('bkNewName');
  const save=panel.querySelector('[data-do=save]');
  if(!d.silent)msg.textContent='';
  if(action==='start'&&$('bkKey')&&!/^[a-zA-Z0-9_-]{6,80}$/.test($('bkKey').value.trim())){
    msg.textContent='شناسهٔ برنامه را از بخش App key در دراپ‌باکس کپی کن.';$('bkKey').focus();return;
  }
  if(action==='ask'){$('bkUnlink').hidden=!$('bkUnlink').hidden;return}
  if(action==='new'){
    newBox.hidden=!newBox.hidden;el.hidden=!newBox.hidden;
    const suggest=panel.querySelector('.dbxQuick');
    if(suggest)suggest.hidden=path!=='/'||!newBox.hidden;
    save.innerHTML=ic('check')+(newBox.hidden?' انتخاب':' ساخت');
    if(!newBox.hidden){newName.value='';newName.focus()}
    return;
  }
  if(action==='setup'||action==='back')return bkCloudSheet(c,action==='setup');
  if(action==='copy')return copyText(c.callback);
  if(action==='copyLink')return copyText(bkDbConsole);
  const browse=['browse','more','up','root'].includes(action);
  const dir=action==='up'?parent:action==='more'?path:d.path||'/';
  const create=action==='save'&&!newBox.hidden;
  if(create&&(!newName.value.trim()||/[\\/]/.test(newName.value))){msg.textContent='نام یک پوشه را وارد کن.';newName.focus();return}
  if(action==='save'&&!quick&&!el.dataset.path)return;
  const schedule=action==='save'?{nightly:$('bkNight').checked,weekly:$('bkWeekly').checked}:{};
  const body=browse?{path:dir,cursor:action==='more'?el.dataset.cursor:null}:
    quick?{path:'/Motalla/Backups',...schedule}:
    action==='start'?{appKey:$('bkKey')?.value.trim()||bkDbClient(c)||undefined,automatic:!manual}:
    action==='connect'?{code:$('bkCode').value.trim()}:
    action==='save'?{path:create?(path==='/'?'':path)+'/'+newName.value.trim():path,existing:!create,...schedule}:{};
  const session=TOKEN,visible=()=>panel===$('bkDestSheet')&&session===TOKEN&&isAdmin()&&cur==='backups';
  if(action==='connect'){
    if(!body.code)return;
    $('bkCode').value='';$('bkCode').oninput();
  }
  bkDbBusy=true;
  if(!d.silent){panel.setAttribute('aria-busy','true');msg.textContent=browse?'در حال دریافت پوشه‌ها…':'در حال بررسی…'}
  try{
    const res=await bkDbCall(browse?'folders':action,body);
    if(!BK||session!==TOKEN||!isAdmin())return;
    if(visible()&&!d.silent)msg.textContent='';
    if(browse){
      if(visible()){
        if(!newBox.hidden){newBox.hidden=true;el.hidden=false;save.innerHTML=ic('check')+' انتخاب'}
        bkDbList(dir,res,action==='more');
      }
      return;
    }
    const auth=res.renewal||res;
    if(auth.url&&auth.expiresIn!=null)auth.validUntil=Date.now()+auth.expiresIn;
    BK.dropbox=res;
    if(action==='finish'&&!res.connected&&!res.denied){
      if(visible()){
        if(!d.silent)msg.textContent='هنوز تأیید دراپ‌باکس نرسیده است.';
        if($('bkChecking')&&!$('bkChecking').hidden)bkDbWatch(3000);
      }
      return;
    }
    bkDbBusy=false;
    if(visible()){
      if(action==='save'||action==='disconnect'){
        closeSheet();
        toast(res.revokeFailed?'اتصال محلی قطع شد. مجوز را از پنل دراپ‌باکس هم حذف کنید.':action==='save'?'پوشهٔ پشتیبان ذخیره شد':'اتصال قطع شد',!!res.revokeFailed);
      }else queueMicrotask(()=>{if(visible())bkCloudSheet(res)});
    }
  }catch(e){
    if(visible()){
      msg.textContent=e.message;
      const grantError=/files\.content\.write|files\.metadata\.read|account_info\.read|دسترسی را دوباره تأیید|دسترسی لازم در دراپ‌باکس/.test(e.message);
      if(c.connected&&!c.renewal&&grantError){
        msg.insertAdjacentHTML('beforeend',`<button class="btn bkgo" data-act="bkDb" data-do="renew">${ic('refresh')} تأیید دوبارهٔ دسترسی</button>`);
        msg.scrollIntoView({block:'nearest'});
        return;
      }
      if((action==='connect'||action==='finish')&&!e.message.includes('غیرفعال')){
        if(grantError){
          const suffix=bkDbClient(c.renewal||c).slice(-4);
          if(suffix)msg.insertAdjacentHTML('beforeend',`<div>پایان App key را در Settings با <bdi dir="ltr">…${esc(suffix)}</bdi> تطبیق بده.</div>`);
        }
        msg.insertAdjacentHTML('beforeend',`<button data-act="bkDb" data-do="restart">${ic('refresh')} ${grantError?'درخواست دسترسی تازه':'شروع دوباره'}</button>`);
      }
      if(browse){
        const suggest=panel.querySelector('.dbxQuick');
        if(suggest&&!el.dataset.path)suggest.hidden=false;
        msg.insertAdjacentHTML('beforeend',`<button data-act="bkDb" data-do="browse" data-path="${esc(dir)}">${ic('refresh')} تلاش دوباره</button>${dir!=='/'?' <button data-act="bkDb" data-do="root">پوشهٔ اصلی</button>':''}`);
      }
    }
  }finally{bkDbBusy=false;panel.removeAttribute('aria-busy');if(!browse&&session===TOKEN&&cur==='backups'&&BK?.dropbox!==c&&(action!=='finish'||BK.dropbox.connected))bkIdle()}
};

// v134.6 خواسته صاحب اپ، وضعیت کار سرور بعد از برگشت به صفحه نیز دیده شود.
let bkFullTimer;
function bkWatchFull(){
  clearTimeout(bkFullTimer);
  if(cur!=='backups'||!isAdmin()||!BK?.dropbox?.fullJob)return;
  const session=TOKEN,c=BK.dropbox;
  bkFullTimer=setTimeout(async()=>{
    if(cur!=='backups'||session!==TOKEN||!isAdmin()||BK?.dropbox!==c)return;
    try{
      const current=await api('/api/backup/dropbox');
      if(cur!=='backups'||session!==TOKEN||!isAdmin()||BK?.dropbox!==c)return;
      BK.dropbox=current;
      const meter=document.querySelector('.bkCloudProgress');
      if(current.fullJob&&meter)meter.outerHTML=bkCloudProgress(current.fullJob);
      else bkPaint(1);
    }catch(e){if(e.status===401||e.status===403)return}
    bkWatchFull();
  },2000);
}
ACT.bkCloud=()=>bkCloudSave(false);
ACT.bkCloudFull=()=>bkCloudSave(true);
async function bkCloudSave(full){
  if(!isAdmin()||!BK?.dropbox?.path||BK.dropbox.fullJob||bkBusy||bkDbBusy)return;
  const session=TOKEN,revision=BK.dropbox.revision,act=full?'bkCloudFull':'bkCloud';
  bkSet(act,'',null,'آماده‌سازی…');
  try{
    await bkSyncPending(act);
    if(!isAdmin()||TOKEN!==session)return;
    bkSet(act,'',null,'ارسال…');
    const res=await bkDbCall(full?'uploadFull':'upload',{revision});
    if(BK&&isAdmin()&&TOKEN===session){
      BK.dropbox=res;
      if(full)bkWatchFull();
      else toast('در دراپ‌باکس ذخیره شد ✓');
    }
  }catch(e){if(BK?.dropbox&&isAdmin()&&TOKEN===session){BK.dropbox[full?'fullError':'error']=e.message;toast(e.message,true)}}
  finally{bkIdle()}
}

// v133.7 خواسته صاحب اپ، مرورگرهای سازگار می‌توانند پوشهٔ این دستگاه را برای دریافت‌های بعدی نگه دارند.
const bkCanPick=()=>isAdmin()&&kvOk()&&typeof window.showDirectoryPicker==='function';
async function bkDir(value){
  const key='backup-folder:'+API_BASE+':'+ME.id,db=await kvDb();
  return new Promise((ok,no)=>{
    const tx=db.transaction('kv',value===undefined?'readonly':'readwrite'),store=tx.objectStore('kv');
    const req=value===undefined?store.get(key):value===null?store.delete(key):store.put(value,key);
    tx.oncomplete=()=>ok(req.result||null);
    tx.onabort=tx.onerror=()=>no(tx.error);
  });
}
function bkDirH(){
  if(!bkCanPick())return '';
  const name=BK?.dir?.name;
  return `<div class="bkdDevice"><button data-act="bkDir" data-do="choose">${ic('bkFolder')}<span>پوشهٔ این دستگاه${name?`<bdi>${esc(name)}</bdi>`:''}</span>${name?'تغییر':'انتخاب'}</button>
    ${name?`<button data-act="bkDir" data-do="clear" aria-label="بازگشت به پوشهٔ پیش‌فرض دانلود">${ic('x')}</button>`:''}</div>`;
}
ACT.bkDir=async d=>{
  if(!bkCanPick()||bkBusy||bkDbBusy||!BK)return;
  const uid=ME.id;
  try{
    const dir=d.do==='clear'?null:await window.showDirectoryPicker({id:'motalla-backups',mode:'readwrite'});
    if(!BK||ME?.id!==uid||!bkCanPick())return;
    await bkDir(dir);
    if(!BK||ME?.id!==uid)return;
    BK.dir=dir;
    closeSheet();bkIdle();toast(dir?'پوشهٔ دانلود ذخیره شد':'دانلود در مسیر پیش‌فرض دستگاه');
  }catch(e){if(e.name!=='AbortError')toast('ذخیرهٔ مسیر ممکن نشد. مجوز پوشه را بررسی کنید.',true)}
};
async function bkWriteDir(dir,name,bytes){
  const suffix=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>x.toString(16).padStart(2,'0')).join('');
  const file=await dir.getFileHandle(name.replace('.json.gz','-'+suffix+'.json.gz'),{create:true});
  const out=await file.createWritable();
  try{await out.write(bytes);await out.close()}catch(e){await out.abort().catch(()=>{});throw e}
  if((await file.getFile()).size!==bytes.length)throw new Error('اندازهٔ فایل ذخیره‌شده درست نیست.');
}
