// v133.7 خواسته صاحب اپ، انتخاب مسیر ثابت برای پشتیبان بدون عکس و ارسال به دراپ‌باکس شخصی مدیر
IC.bkCloud='<path d="M7 18H6a5 5 0 0 1-.7-9.95A7 7 0 0 1 19 9a4.5 4.5 0 0 1-.5 9H17M12 21V10m-4 4 4-4 4 4"/>';
IC.bkFolder='<path d="M3 18V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18"/>';
// v133.7 خواسته صاحب اپ، پوشه‌های فارسی به ترتیب مسیر خوانده شوند.
const bkPathView=dir=>dir.split('/').map(s=>s?`<bdi>${esc(s)}</bdi>`:'').join('/');
const bkCloudTime=ts=>`${relDay(isoOfTs(ts))} · <bdi>${hm(ts)}</bdi>`;
function bkDestH(c,at){
  const active=!!c.path;
  const local=BK?.dir?.name;
  const path=active?`<bdi dir="ltr">${bkPathView(c.path)}</bdi>`:c.connected?'انتخاب پوشه':c.url?'تکمیل اتصال':local?`این دستگاه · <bdi>${esc(local)}</bdi>`:'اتصال به دراپ‌باکس';
  return `<div class="bk9f b bkdCard">
    <div class="bkFast"><div><b>پشتیبان بدون عکس</b><small>همهٔ حساب‌ها، سندها و اطلاعات</small>
    ${!active&&at?`<small>آخرین دانلود ${bkCloudTime(at)}</small>`:''}</div>
    ${active?bkBtn('bkCloud','','btn bkgo sm','bkCloud','ذخیرهٔ ابری'):bkBtn('bkData','','btn bkgo sm','down','دانلود سریع')}</div>
    <div class="bkdRow"><button class="bkdGo" data-act="bkDest"><i>${ic('bkFolder')}</i><span>${active?'دراپ‌باکس'+(c.nightly?' · هر شب':''):'مسیر ذخیره‌سازی'}<small>${path}</small></span>${ic('chev')}</button>
    ${active?`<button class="bkdLocal" data-act="bkData" aria-label="دانلود روی دستگاه" title="${esc(local||'دانلود روی دستگاه')}"><span class="bkl">${ic('down')}</span></button>`:''}</div>
    ${c.error?`<div class="bkdNote err" role="alert">${esc(c.error)}</div>`:c.last?`<div class="bkdNote">${ic('check')} آخرین ذخیرهٔ ابری ${bkCloudTime(c.last.at)} · ${fsz(c.last.size)}</div>`:''}
    </div>`}
const bkDbCall=(action,body={})=>api('/api/backup/dropbox',{action,revision:BK?.dropbox?.revision,...body});
let bkDbBusy=false;
function bkCloudSheet(c){
  const home='https://www.dropbox.com/developers/apps/create';
  let h='';
  if(c.connected){
    h=`<div class="bkdAccount">${ic('bkCloud')}<bdi dir="ltr">${esc(c.email)}</bdi></div>
      <label for="bkPath">پوشهٔ دراپ‌باکس</label>
      <div class="bkdInput"><input dir="ltr" id="bkPath" maxlength="1500" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="/Motalla/Backups" value="${esc(c.path||'/Motalla/Backups')}">
      <button data-act="bkDb" data-do="browse" aria-label="انتخاب پوشه">${ic('bkFolder')}</button></div>
      <small>پوشه را انتخاب کنید یا مسیر را بنویسید. پوشهٔ تازه هنگام ثبت مسیر ساخته می‌شود.</small>
      <div id="bkFolders" hidden></div>
      <label class="bkdSwitch">${ic('clock')}<span>ذخیرهٔ خودکار هر شب<small>حدود ساعت ۳ بامداد به وقت تهران</small></span>
        <input type="checkbox" role="switch" id="bkNight" ${c.nightly?'checked':''}></label>
      <div class="bkdWarn" id="bkCloudMsg" role="alert"></div>
      <button class="btn bkgo" data-act="bkDb" data-do="save">${ic('check')} ثبت مسیر</button>
      <button class="bkdUnlink" data-act="bkDb" data-do="ask">قطع اتصال دراپ‌باکس</button>`;
  }else if(c.url){
    h=`<div class="bkdLead">مجوز دسترسی را در دراپ‌باکس تأیید کنید. کدی را که نمایش می‌دهد اینجا وارد کنید.</div>
      <a class="btn bkgo" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${ic('open')} ورود به دراپ‌باکس</a>
      <label for="bkCode">کد تأیید دراپ‌باکس</label><div class="bkdInput"><input type="password" dir="ltr" id="bkCode" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="1024"></div>
      <div class="bkdWarn" id="bkCloudMsg" role="alert"></div>
      <button class="btn sec" data-act="bkDb" data-do="connect">${ic('check')} تأیید و انتخاب پوشه</button>
      <button class="bkdUnlink" data-act="bkDb" data-do="cancel">شروع دوباره</button>`;
  }else{
    h=`<div class="bkdAccount">${ic('bkCloud')} دراپ‌باکس</div>
      <div class="bkdLead">پوشه را یک‌بار انتخاب کنید تا هر بار نسخهٔ بدون عکس در همان مسیر ذخیره شود.</div>
      ${c.hasKey?'':`<label for="bkKey">کلید عمومی برنامه در دراپ‌باکس</label>
      <div class="bkdInput"><input dir="ltr" id="bkKey" maxlength="80" placeholder="App key" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <details><summary>کلید را از کجا بگیرم؟</summary>
      <ol><li>در <a href="${home}" target="_blank" rel="noopener noreferrer">پنل دراپ‌باکس ${ic('open')}</a> یک برنامه با <bdi>Scoped access</bdi> و <bdi>App folder</bdi> بسازید.</li>
      <li>در <bdi>Permissions</bdi> گزینه‌های <bdi>account_info.read</bdi>، <bdi>files.metadata.read</bdi> و <bdi>files.content.write</bdi> را فعال کنید و <bdi>Submit</bdi> را بزنید.</li>
      <li>از <bdi>Settings</bdi> فقط <bdi>App key</bdi> برنامهٔ خودتان را اینجا بچسبانید. مسیر از پوشهٔ برنامه در <bdi>Apps</bdi> شروع می‌شود.</li></ol></details>`}
      <div class="bkdWarn" id="bkCloudMsg" role="alert"></div>
      <button class="btn bkgo" data-act="bkDb" data-do="start">${ic('bkCloud')} اتصال به دراپ‌باکس</button>`;
  }
  sheet(`<div id="bkDestSheet" class="bkdSheet"><div class="sh-h"><b>مسیر ذخیره‌سازی</b><button class="x" data-act="close" aria-label="بستن">${ic('x')}</button></div>${h}${!c.url?bkDirH():''}</div>`);
  $('sheet').scrollTop=0;
  if($('bkPath'))$('bkPath').oninput=()=>{$('bkFolders').hidden=true};
}
ACT.bkDest=()=>{if(isAdmin()&&BK?.dropbox&&!bkBusy&&!bkDbBusy)bkCloudSheet(BK.dropbox)};
function bkDbList(dir,res,more){
  const el=$('bkFolders');el.hidden=false;
  const parent=dir.slice(0,dir.lastIndexOf('/'))||'/';
  const b=(action,icon,label,value)=>`<button data-act="bkDb" data-do="${action}" data-path="${esc(value)}">${ic(icon)}<bdi>${esc(label)}</bdi></button>`;
  if(!more)el.innerHTML=`<div>${dir!=='/'?b('browse','back','پوشهٔ بالاتر',parent):''}${b('pick','check','انتخاب همین پوشه',dir)}</div><bdi dir="ltr">${bkPathView(dir)}</bdi>`;
  el.querySelector('[data-do="more"]')?.remove();
  el.insertAdjacentHTML('beforeend',res.folders.map(p=>b('browse','bkFolder',p.split('/').pop(),p)).join('')+
    (res.more?b('more','plus','پوشه‌های بیشتر',dir):''));
  el.dataset.cursor=res.more||'';
  if(!more){el.scrollTop=0;el.scrollIntoView({block:'nearest'})}
}
ACT.bkDb=async d=>{
  if(!isAdmin()||bkDbBusy||bkBusy||!BK?.dropbox)return;
  const panel=$('bkDestSheet'),msg=$('bkCloudMsg'),action=d.do;if(!panel||!msg)return;
  const ask=panel.querySelector('[data-do="ask"]');if(ask)ask.hidden=false;
  if(action==='browse'&&!d.path&&!$('bkFolders').hidden){$('bkFolders').hidden=true;return}
  if(action==='save'&&!$('bkFolders').hidden){msg.textContent='اول پوشه را با تیک انتخاب کنید.';return}
  if(action==='pick'){$('bkPath').value=d.path;$('bkFolders').hidden=true;msg.textContent='';return}
  if(action==='ask'){
    msg.innerHTML=`<span>اتصال و ذخیرهٔ شبانه قطع می‌شود. فایل‌های قبلی در دراپ‌باکس می‌مانند.</span><button class="btn red" data-act="bkDb" data-do="disconnect">قطع اتصال</button>`;
    ask.hidden=true;msg.scrollIntoView({block:'nearest'});return;
  }
  const browse=action==='browse'||action==='more',dir=d.path||'/';
  const body=browse?{path:dir,cursor:action==='more'?$('bkFolders').dataset.cursor:null}:
    action==='start'?{appKey:$('bkKey')?.value.trim()}:
    action==='connect'?{code:$('bkCode').value.trim()}:
    action==='save'?{path:$('bkPath').value.trim(),nightly:$('bkNight').checked}:{};
  const uid=ME.id;
  bkDbBusy=true;panel.setAttribute('aria-busy','true');msg.textContent='در حال بررسی…';
  try{
    const res=await bkDbCall(browse?'folders':action,body);
    if(!isAdmin()||ME.id!==uid)return;
    const visible=panel===$('bkDestSheet')&&!$('ov').classList.contains('hide');
    if(browse){if(visible){msg.textContent='';bkDbList(dir,res,action==='more')}return}
    if(BK)BK.dropbox=res;
    if(visible){
      if(action==='save'||action==='disconnect'){
        closeSheet();
        toast(res.revokeFailed?'اتصال محلی قطع شد. مجوز را از پنل دراپ‌باکس هم حذف کنید.':action==='save'?'مسیر ذخیره شد':'اتصال قطع شد',!!res.revokeFailed);
      }else bkCloudSheet(res);
    }
    if(cur==='backups')bkIdle();
  }catch(e){msg.textContent=e.message;const btn=panel.querySelector('[data-do="ask"]');if(btn)btn.hidden=false}
  finally{bkDbBusy=false;panel.removeAttribute('aria-busy')}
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
