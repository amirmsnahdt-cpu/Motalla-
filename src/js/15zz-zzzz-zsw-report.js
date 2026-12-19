// v135.2 خواسته صاحب اپ، انتخاب ثابت فهرست و عکس‌های مربوط به همان واریزی‌ها
function dayReceipts(G,FS){
  const refs=[];
  function take(x,src){
    const seen=new Set();
    for(const r of rcOf([x])){
      if(!r.key||seen.has(r.key))continue;
      seen.add(r.key);refs.push({...r,code:x.code,src})
    }
  }
  for(const g of G)for(const x of g.rows)take(x,g.name);
  for(const x of FS)take({...x,bid:null},'تسویه با مشتری');
  return refs
}
function dayPack(iso,P){
  const data=JSON.parse(JSON.stringify(P||{G:dayGroups(iso),FS:fullSettled(iso)}));
  data.refs=dayReceipts(data.G,data.FS);
  return data
}
function dayPdfOpen(iso,P){
  const {G,FS,T,reg,refs}=dayPack(iso,P);
  const build=pv=>dayReport(iso,G,FS,T,reg,refs,pv);
  build.phn=refs.length;closeSheet();openPrint(build)
}
// تعداد محدودی تصویر هم‌زمان باز بماند. عکس اصلی و رکورد بانکی دست نمی‌خورند.
async function dayImage(ref,active){
  const src=await imgGet(ref.key);
  if(!active()||!src)return null;
  const im=new Image();
  await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=src});
  if(!active()||!im.naturalWidth||!im.naturalHeight)return null;
  const k=Math.min(1,1200/Math.max(im.naturalWidth,im.naturalHeight)),canvas=document.createElement('canvas');
  const w=canvas.width=Math.max(1,Math.round(im.naturalWidth*k)),h=canvas.height=Math.max(1,Math.round(im.naturalHeight*k));
  try{
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(im,0,0,w,h);
    const v=canvas.toDataURL('image/jpeg',.9);
    return v.startsWith('data:image/jpeg;base64,')?{ref,v,w,h}:null
  }finally{canvas.width=canvas.height=0}
}
async function dayImages(refs,{active=()=>true,progress=()=>{}}={}){
  if(!refs.length)return [];
  const images=[];let index=0,done=0,missing=0;
  const report=()=>progress('دریافت عکس رسیدها',fmt(done)+' از '+fmt(refs.length)+' عکس');
  async function worker(){
    while(active()&&index<refs.length){
      const i=index++;let timer;
      try{
        const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),15000)});
        images[i]=await Promise.race([dayImage(refs[i],active),timeout])
      }catch{images[i]=null}finally{clearTimeout(timer)}
      if(!active())return;
      if(!images[i])missing++;
      done++;report()
    }
  }
  report();await Promise.all(Array.from({length:Math.min(3,refs.length)},worker));
  if(!active())return [];
  if(missing)throw Object.assign(new Error('Missing receipt'),{reportMsg:fmt(missing)+' عکس دریافت نشد. دوباره تلاش کنید یا «با عکس» را خاموش کنید.'});
  return images
}
function dayExcelOpen(iso,P){
  const data=dayPack(iso,P),n=data.refs.length;
  sheet(`<div class="sh-h"><div><b>خروجی Excel</b><small class="shsub">${dates(iso).fa} · ${fmt(data.G.reduce((s,g)=>s+g.rows.length,data.FS.length))} واریزی</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
    <div id="dayExcel"><button type="button" class="xlsPh" role="switch" aria-checked="false" data-act="dayExcelPh" ${n?'':'disabled'}>${ic('cam')}<span><b>با عکس رسیدها</b><small>${n?fmt(n)+' عکس در برگهٔ جداگانه':'رسیدی به این واریزی‌ها پیوست نشده است'}</small></span><i>${ic('check')}</i></button>
    <div role="status" aria-live="polite" class="xlsStatus"></div>
    <button class="xgo" data-act="dayExcelSave" disabled>${ic('down')} ذخیره Excel</button></div>`);
  const root=$('dayExcel');root.report={iso,data};dayExcelPrepare(root)
}
async function dayExcelPrepare(root){
  const {iso,data}=root.report,job=root.job=(root.job||0)+1;
  const active=()=>root.isConnected&&root===$('dayExcel')&&root.job===job&&!$('ov').classList.contains('hide');
  const saveBtn=document.querySelector('#sheet .xgo[data-act=dayExcelSave]'),status=root.querySelector('.xlsStatus');
  const photos=root.querySelector('.xlsPh').getAttribute('aria-checked')==='true';
  const progress=(t,m='')=>{if(active())status.innerHTML=`<i class="pvsp"></i>${esc(t+' '+m)}`};
  saveBtn.disabled=true;root.file=null;progress('ساخت فایل Excel…');
  try{
    await new Promise(r=>setTimeout(r,40));if(!active())return;
    const pics=photos?await dayImages(data.refs,{active,progress}):[];
    if(!active())return;
    progress('چیدن برگه‌ها…');await new Promise(r=>setTimeout(r,20));if(!active())return;
    root.file=dayXlsx(iso,data.G,data.FS,pics);
    status.innerHTML=`${ic('check')} آمادهٔ ذخیره · ${pics.length?fmt(pics.length)+' عکس':'بدون عکس'}`;
    saveBtn.disabled=false
  }catch(e){
    if(active())status.innerHTML=`<span role="alert">${ic('alert')} ${esc(e.reportMsg||'فایل ساخته نشد.')} <button data-act="dayExcelSave">تلاش دوباره</button></span>`
  }
}
ACT.dayExcelPh=()=>{
  const root=$('dayExcel'),btn=root?.querySelector('.xlsPh');if(!btn||btn.disabled)return;
  btn.setAttribute('aria-checked',String(btn.getAttribute('aria-checked')!=='true'));dayExcelPrepare(root)
};
ACT.dayExcelSave=async()=>{
  const root=$('dayExcel');if(!root)return;
  if(!root.file){dayExcelPrepare(root);return}
  const job=root.job,btn=document.querySelector('#sheet .xgo[data-act=dayExcelSave]');if(btn.disabled)return;
  btn.disabled=true;
  const ok=await save(fileBase(root.report.iso)+'.xlsx',root.file,'فایل Excel آماده شد');
  if($('dayExcel')===root&&job===root.job){if(ok===false)btn.disabled=false;else closeSheet()}
};
