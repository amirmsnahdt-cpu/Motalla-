// v133.7 خواسته صاحب اپ، انتخاب مسیر ثابت برای پشتیبان بدون عکس و ارسال به دراپ‌باکس شخصی مدیر
IC.bkCloud='<path d="M7 18H6a5 5 0 0 1-.7-9.95A7 7 0 0 1 19 9a4.5 4.5 0 0 1-.5 9H17M12 21V10m-4 4 4-4 4 4"/>';
IC.bkFolder='<path d="M3 18V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18"/>';
// v133.7 خواسته صاحب اپ، پوشه‌های فارسی به ترتیب مسیر خوانده شوند.
const bkPathView=dir=>dir.split('/').map(s=>s?`<bdi>${esc(s)}</bdi>`:'').join('/');
const bkCloudTime=ts=>`${relDay(isoOfTs(ts))} · <bdi>${hm(ts)}</bdi>`;
function bkDestH(c,at){
  const active=!!c.path;
  const local=BK?.dir?.name;
  const path=active?(c.path==='/'?'پوشهٔ اصلی':`<bdi dir="ltr">${bkPathView(c.path)}</bdi>`):c.connected?'انتخاب پوشه':c.url?'ادامهٔ اتصال به دراپ‌باکس':local?`این دستگاه · <bdi>${esc(local)}</bdi>`:'اتصال به دراپ‌باکس';
  return `<div class="bk9f b bkdCard">
    <div class="bkFast"><div><b>پشتیبان بدون عکس</b><small>همهٔ حساب‌ها، سندها و اطلاعات</small>
    ${!active&&at?`<small>آخرین دانلود ${bkCloudTime(at)}</small>`:''}</div>
    ${active?bkBtn('bkCloud','','btn bkgo sm','bkCloud','ذخیرهٔ ابری'):bkBtn('bkData','','btn bkgo sm','down','دانلود سریع')}</div>
    <div class="bkdRow"><button class="bkdGo" data-act="bkDest"><i>${ic('bkFolder')}</i><span>${active?'دراپ‌باکس'+(c.nightly?' · هر شب':''):'مسیر ذخیره‌سازی'}<small>${path}</small></span>${ic('chev')}</button>
    ${active?`<button class="bkdLocal" data-act="bkData" aria-label="دانلود روی دستگاه" title="${esc(local||'دانلود روی دستگاه')}"><span class="bkl">${ic('down')}</span></button>`:''}</div>
    ${c.error?`<div class="bkdNote err" role="alert">${esc(c.error)}</div>`:c.last?`<div class="bkdNote">${ic('check')} آخرین ذخیرهٔ ابری ${bkCloudTime(c.last.at)} · ${fsz(c.last.size)}</div>`:''}
    </div>`}
const bkDbCall=(action,body={})=>api('/api/backup/dropbox',{action,revision:BK?.dropbox?.revision,...body});
// v134.0 خواسته صاحب اپ، مجوز در مرورگر خود کاربر و انتخاب پوشه از درون پشتیبان‌ها
IC.bkNewDir='<path d="M3 18V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z M12 11v6 M9 14h6"/>';
let bkDbBusy=false,bkDbTimer;
const bkDbAct=(op,icon,label,extra='')=>`<button type="button" data-act="bkDb" data-do="${op}" aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${ic(icon)}</button>`;
const bkDbLink=(url,label)=>`<a class="btn bkgo" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${ic('open')} ${label}</a>`;
const bkDbConsole='https://www.dropbox.com/developers/apps';
const bkDbSetupLink=label=>`<div class="dbxOpen">${bkDbLink(bkDbConsole,label)}${bkDbAct('copyLink','copy','کپی لینک پنل دراپ‌باکس')}</div>`;
function bkCloudSheet(c,setup=false){
  clearTimeout(bkDbTimer);
  const cta=c.connected?`<button class="btn bkgo" data-act="bkDb" data-do="save" disabled>${ic('check')} انتخاب</button>`:'';
  const back=setup?bkDbAct('back','back','برگشت'):'';
  const title=c.connected?'انتخاب پوشه':setup?'راه‌اندازی مطلا':'مسیر ذخیره‌سازی';
  let h='';
  if(c.connected){
    h=`<div class="dbxWho">${ic('bkCloud')}<bdi dir="ltr">${esc(c.email)}</bdi>${bkDbAct('ask','gear','مدیریت اتصال')}</div>
      <div id="bkUnlink" hidden><span>فایل‌های قبلی در دراپ‌باکس می‌مانند.</span><button data-act="bkDb" data-do="disconnect">قطع اتصال</button></div>
      <div class="dbxBar">${bkDbAct('up','back','پوشهٔ بالاتر','disabled')}<div id="bkCrumbs">دراپ‌باکس</div>
      ${bkDbAct('new','bkNewDir','پوشهٔ تازه','disabled')}</div>
      <div id="bkNewBox" hidden><label for="bkNewName">نام پوشهٔ تازه</label><div class="bkdInput">
        <input id="bkNewName" dir="auto" maxlength="255" placeholder="مثلاً پشتیبان مطلا" autocomplete="off" enterkeyhint="done">
        ${bkDbAct('new','x','انصراف')}</div><small>با تأیید، این پوشه ساخته و انتخاب می‌شود.</small></div>
      <div class="dbxList" id="bkFolders" aria-label="پوشه‌های دراپ‌باکس"></div>
      ${!c.path?`<button type="button" class="dbxQuick" data-act="bkDb" data-do="suggest" hidden>${ic('bkFolder')}<span>انتخاب پوشهٔ پیشنهادی<bdi dir="ltr">/Motalla/Backups</bdi></span>${ic('chev')}</button>`:''}
      <label class="bkdSwitch">${ic('clock')}<span>ذخیرهٔ خودکار هر شب<small>نسخهٔ بدون عکس · ساعت ۳ بامداد تهران</small></span>
        <input type="checkbox" role="switch" id="bkNight" ${c.nightly?'checked':''}></label>`;
  }else if(setup){
    h=`<p>فقط برای راه‌اندازی اولیهٔ مطلا</p>
      ${bkDbSetupLink('پنل برنامه‌های دراپ‌باکس')}
      <label for="bkKey">شناسهٔ عمومی برنامه (App key)</label>
      <div class="bkdInput"><input dir="ltr" id="bkKey" maxlength="80" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <button class="dbxCopy" data-act="bkDb" data-do="copy">${ic('copy')} کپی نشانی بازگشت مطلا</button>
      <details><summary>تنظیمات اتصال</summary><p>نشانی بازگشت را در Redirect URIs ثبت کنید. مجوزهای لازم</p>
      <bdi dir="ltr">account_info.read · files.metadata.read · files.content.write</bdi></details>
      <button class="btn bkgo" data-act="bkDb" data-do="start">${ic('check')} ادامه</button>`;
  }else{
    h=`<div class="dbxIntro"><i>${ic('bkCloud')}</i><div><b>دراپ‌باکس</b><small>یک بار پوشه را انتخاب کن تا پشتیبان‌های بدون عکس در همان پوشه ذخیره شوند.</small></div></div>`;
    if(c.url){
      if(c.denied)h+='<p>مجوز داده نشد. برای اتصال دوباره تلاش کن.</p>';
      else if(c.ready)h+='<p>در حال اتصال…</p>';
      else{
        h+=bkDbLink(c.url,'ورود به دراپ‌باکس');
        if(!c.automatic)h+=`<label for="bkCode">کد تأیید دراپ‌باکس</label><div class="bkdInput"><input type="password" dir="ltr" id="bkCode" autocomplete="off" maxlength="1024"></div>
          <button class="btn sec" data-act="bkDb" data-do="connect">${ic('check')} ادامه</button>`;
      }
      h+=`<div class="dbxTools">${c.automatic&&!c.denied?`<button data-act="bkDb" data-do="finish">${ic('refresh')} بررسی اتصال</button>`:''}
        <button data-act="bkDb" data-do="cancel">${ic('undo')} شروع دوباره</button>
        ${c.editable?bkDbAct('setup','gear','تنظیمات اتصال مطلا'):''}</div>`;
      if(c.hasKey&&c.automatic&&!c.ready)h+='<button type="button" class="dbxCopy" data-act="bkDb" data-do="manual">ورود با کد دراپ‌باکس</button>';
    }else if(c.hasKey){
      h+=`<button class="btn bkgo" data-act="bkDb" data-do="start">${ic('bkCloud')} اتصال به دراپ‌باکس</button>`;
    }else{
      h+=bkDbSetupLink('راه‌اندازی در دراپ‌باکس');
      h+=`<button class="dbxCopy" data-act="bkDb" data-do="setup">${ic('gear')} تنظیمات اتصال مطلا</button>`;
    }
  }
  sheet(`<div id="bkDestSheet" class="bkdSheet dbx"><div class="sh-h">${back}<b>${title}</b>${cta}<button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>
    ${h}<div class="bkdWarn" id="bkCloudMsg" role="status"></div>${!setup?bkDirH():''}</div>`);
  $('sheet').scrollTop=0;
  if(c.connected){
    $('bkNewName').oninput=()=>{$('bkCloudMsg').textContent=''};
    $('bkNewName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ACT.bkDb({do:'save'})}};
    return ACT.bkDb({do:'browse',path:c.path||'/'});
  }
  if(setup)return;
  if(!c.url&&c.hasKey)return ACT.bkDb({do:'start'});
  if(c.url&&c.automatic&&!c.denied){
    const link=$('bkDestSheet').querySelector('a');
    if(link)link.addEventListener('click',()=>bkDbWatch(1200));
    if(c.ready)bkDbWatch(50);
  }
}
ACT.bkDest=()=>{if(isAdmin()&&BK?.dropbox&&!bkBusy&&!bkDbBusy)bkCloudSheet(BK.dropbox)};
function bkDbBack(){
  const action=$('bkKey')?'back':$('bkUnlink')&&!$('bkUnlink').hidden?'ask':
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
    ACT.bkDb({do:'finish',silent:true});
  },ms);
}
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
  if(!isAdmin()||bkDbBusy||bkBusy||!BK?.dropbox)return;
  const quick=d.do==='suggest',manual=d.do==='manual';
  const panel=$('bkDestSheet'),msg=$('bkCloudMsg'),el=$('bkFolders'),action=quick?'save':manual?'start':d.do,c=BK.dropbox;
  if(!panel||!msg)return;
  const path=el?.dataset.path||'/', parent=path.slice(0,path.lastIndexOf('/'))||'/';
  const newBox=$('bkNewBox'),newName=$('bkNewName');
  const save=panel.querySelector('[data-do=save]');
  msg.textContent='';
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
  const body=browse?{path:dir,cursor:action==='more'?el.dataset.cursor:null}:
    quick?{path:'/Motalla/Backups',nightly:$('bkNight').checked}:
    action==='start'?{appKey:$('bkKey')?.value.trim(),automatic:!manual}:
    action==='connect'?{code:$('bkCode').value.trim()}:
    action==='save'?{path:create?(path==='/'?'':path)+'/'+newName.value.trim():path,existing:!create,nightly:$('bkNight').checked}:{};
  const session=TOKEN,visible=()=>panel===$('bkDestSheet')&&session===TOKEN&&isAdmin()&&cur==='backups';
  bkDbBusy=true;
  if(!d.silent){panel.setAttribute('aria-busy','true');msg.textContent=browse?'در حال دریافت پوشه‌ها…':'در حال بررسی…'}
  try{
    const res=await bkDbCall(browse?'folders':action,body);
    if(!BK||session!==TOKEN||!isAdmin())return;
    if(visible())msg.textContent='';
    if(browse){
      if(visible()){
        if(!newBox.hidden){newBox.hidden=true;el.hidden=false;save.innerHTML=ic('check')+' انتخاب'}
        bkDbList(dir,res,action==='more');
      }
      return;
    }
    BK.dropbox=res;
    if(action==='finish'&&!res.connected&&!res.denied){
      if(visible()){if(!d.silent)msg.textContent='هنوز مجوزی دریافت نشده است.';bkDbWatch(2600)}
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
      if(browse){
        const suggest=panel.querySelector('.dbxQuick');
        if(suggest&&!el.dataset.path)suggest.hidden=false;
        msg.insertAdjacentHTML('beforeend',`<button data-act="bkDb" data-do="browse" data-path="${esc(dir)}">${ic('refresh')} تلاش دوباره</button>${dir!=='/'?' <button data-act="bkDb" data-do="root">پوشهٔ اصلی</button>':''}`);
      }
    }
  }finally{bkDbBusy=false;panel.removeAttribute('aria-busy');if(!browse&&session===TOKEN&&cur==='backups'&&BK?.dropbox!==c&&(action!=='finish'||BK.dropbox.connected))bkIdle()}
};

ACT.bkCloud=async()=>{
  if(!isAdmin()||!BK?.dropbox?.path||bkBusy||bkDbBusy)return;
  const uid=ME.id,revision=BK.dropbox.revision;
  bkSet('bkCloud','',null,'آماده‌سازی…');
  try{
    await bkSyncPending('bkCloud');
    if(!isAdmin()||ME.id!==uid)return;
    bkSet('bkCloud','',null,'ارسال…');
    const res=await bkDbCall('upload',{revision});
    if(BK&&isAdmin()&&ME.id===uid){BK.dropbox=res;toast('در دراپ‌باکس ذخیره شد ✓')}
  }catch(e){if(BK?.dropbox&&isAdmin()&&ME.id===uid){BK.dropbox.error=e.message;toast(e.message,true)}}
  finally{bkIdle()}
};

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
