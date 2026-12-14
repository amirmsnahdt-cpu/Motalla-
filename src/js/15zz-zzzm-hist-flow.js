/* v129.1 خواسته صاحب اپ: فاکتورهای روز به تفکیک فرد و مرور چندثانیه‌ای از خود رخداد، بدون ضبط گوشی یا ذخیره عکس در تاریخچه. */ const hsKinds=[['all','همه','list'],['bill','فاکتورها','inv'],['photo','عکس‌ها','cam'],['buy','خرید','skBar'],['sell','فروش','tag'],['doc','سند جدید','edit']];
function hsPics(t){
  if(!t)return [];
  return [...new Set([t,...(t.items||[]),...(t.xr||[]),...(t.pays||[])].flatMap(x=>xrPh(x)).concat(amnPhK(t),fvPhK(t)).filter(Boolean))]
}
function hsPicDiff(a,b){
  const A=new Set(hsPics(a)),B=new Set(hsPics(b));
  const add=[...B].filter(k=>!A.has(k)).length,del=[...A].filter(k=>!B.has(k)).length;
  return {add,del}
}
function hsBill(t,old){
  const xr=t.xr||[],buy=t.dk==='buy'||xr.some(x=>x.t==='buy'),sell=t.dk==='sell'||!!t.items?.length||xr.some(x=>x.t==='sell');
  return {buy,sell,no:t.no,edit:!!old,...hsPicDiff(old,t)}
}
function hsFlags(x,m){
  const b=x.bill,created=b?!b.edit:m.ev==='n'&&!/بازگردانی|ویرایش|حذف/.test(x.summary||'');
  const doc=created&&!m.au&&(!!b||m.k==='doc'||m.L.some(z=>z[1]==='doc'&&z[0]==='n'&&z[4]!=='ردیف'));
  const label=[x.summary,...m.L.filter(z=>z[1]==='doc').map(z=>z[4])].join(' ');
  const buy=doc&&(b?b.buy:/(?:سند|فاکتور) خرید/.test(label)),sell=doc&&(b?b.sell:/(?:سند|فاکتور) فروش/.test(label));
  const photo=!!(b?.add||b?.del||m.L.some(z=>/عکس|تصویر|رسید/.test(z[4])&&/عکس|تصویر/.test(z.slice(4,7).join(' ')))||/^(افزودن|ثبت|حذف|تغییر|بارگذاری) (عکس|تصویر)/.test(x.summary||''));
  const bill=!!(buy||sell||doc&&/فاکتور/.test(label));
  return {all:true,bill,buy,sell,doc:doc&&!bill,photo}
}
function hsChooser(all){
  const C={},U=new Map();
  for(const x of hsFilt(all,false,true,true)){
    const tags=hsMeta(x).tags,u=x.user||'—';
    if(tags[HS.kind])U.set(u,(U.get(u)||0)+1);
    if(!HS.us.length||HS.us.includes(u))for(const [k] of hsKinds)if(tags[k])C[k]=(C[k]||0)+1
  }
  for(const u of HS.us)if(!U.has(u))U.set(u,0);
  const people=[...U].sort((a,b)=>Number(HS.us.includes(b[0]))-Number(HS.us.includes(a[0]))||b[1]-a[1]);
  return `<div class="hfmenu"><div class="hfhead"><b>فعالیت‌ها</b><button data-act="hsRange">${ic('cal')}${esc(hsPer())}${ic('chev')}</button></div>
    <div class="hfgrid">${hsKinds.map(([k,t,i])=>`<button data-act="hsKind" data-v="${k}" aria-pressed="${HS.kind===k}"><span>${ic(i)}${fmt(C[k]||0)}</span>${t}</button>`).join('')}</div>
    ${people.length&&HS.kind!=='all'?`<div class="rqpeople"><b>به تفکیک پرسنل</b><small>برای دیدن جزئیات، نام را بزنید</small></div>`:''}
    <div ${people.length?'':'hidden'} class="hfusers${HS.kind==='all'?'':' rqnames'}"  aria-label="پرسنل"><button data-act="hsWho" aria-pressed="${!HS.us.length}">${ic('user')}همه افراد</button>${people.map(([u,n])=>`<button data-act="hsWho" data-v="${esc(u)}" aria-pressed="${HS.us.includes(u)}">${esc(u)} <b>${fmt(n)}</b></button>`).join('')}</div></div>`
}
ACT.hsKind=d=>{HS.kind=d.v;HS.lim=40;render()};
ACT.hsWho=d=>{HS.us=d.v&&!(HS.us.length===1&&HS.us[0]===d.v)?[d.v]:[];HS.lim=40;render()};
const hsTitle=(x,m)=>hsWhat(x,m,HSEV[m.ev][0])||'فعالیت';
function hsFocus(x,m){
  const z=m.L.find(v=>/عکس|رسید/.test(v[4])&&HS.kind==='photo')||m.L.find(v=>v[4]==='ردیف')||m.L[0];
  return z?[z[4],z[6]||z[5]].filter(Boolean).join(' · '):m.D.map(p=>p.join(' ')).join(' · ')
}
function hsReplay(x){
  const m=hsMeta(x),title=hsTitle(x,m),name=m.s||HSK[m.k]||'فعالیت',tag=HSEV[m.ev][0];
  const change=m.L.find(z=>z[5]&&z[6]),rows=m.L.filter(z=>z[4]==='ردیف');
  const entries=m.L.length?m.L.map(z=>[z[4],z[6]||z[5]]):m.D;
  const line=([k,v])=>`<div><small>${esc(k)}</small><b>${esc(v||'—')}</b></div>`;
  const frame=(i,t,content)=>`<section class="hfstep" data-step="${i}"><strong>${t}</strong>${content}</section>`;
  const one=frame(0,'فعالیت ثبت‌شده',line(['کاربر',x.user||'—'])+line(['زمان',hsD(isoOfTs(x.ts))+' · '+hm(x.ts)])+line(['موضوع',title]));
  const two=change?frame(1,'قبل از تغییر',line([change[4],change[5]])):frame(1,rows.length?'ردیف‌های سند':'جزئیات فعالیت',(rows.length?rows.map(z=>[z[4],z[6]||z[5]]):entries).slice(0,3).map(line).join('')||line(['','جزئیات بیشتری ذخیره نشده']));
  const end=entries.filter(r=>r[0]!=='ردیف').slice(-2);
  const three=frame(2,change?'بعد از تغییر':'نتیجه',change?line([change[4],change[6]]):line([tag,title])+(end.length?end.map(line).join(''):line(['وضعیت',x.undone?'لغو شد':'در تاریخچه ثبت شد'])));
  return `<div class="sh-h"><div><b>مرور فعالیت</b><small class="shsub">بازسازی از تاریخچه · ۶ ثانیه</small></div><button class="x" data-act="close" aria-label="بستن">×</button></div>
    <div id="hfplayer"><div class="hfscreen"><header>${ic(m.tags.photo?'cam':m.k==='doc'?'inv':'list')}<b>${esc(name)}</b><span>${esc(m.r)}</span></header>${one+two+three}</div>
    <div class="hfcontrols"><button data-act="hsPause"></button><input type="range" id="hfseek" min="0" max="6000" step="10" value="0" dir="ltr" aria-label="زمان پخش"><span id="hftime" dir="ltr"></span></div>
    <button class="hffull" data-act="hsDetails" data-ev="${esc(x.id)}">همه جزئیات فعالیت ${ic('chev')}</button></div>`
}
ACT.hsDetails=d=>{if(!hsRange().some(x=>String(x.id)===String(d.ev)))return;closeSheet();ACT.tlOpen(d)};
ACT.hsPlay=d=>{
  const x=hsRange().find(z=>String(z.id)===String(d.ev));if(!x)return;
  sheet(hsReplay(x));
  const root=$('hfplayer'),bar=$('hfseek'),tm=$('hftime'),btn=root.querySelector('button'),frames=root.querySelectorAll('.hfstep');
  let at=0,start=0,raf=0,playing=false,idx=-1;
  function paint(){
    const next=Math.min(2,Math.floor(at/2000));
    if(next!==idx){idx=next;frames.forEach((f,i)=>f.hidden=i!==idx)}
    bar.value=at;tm.textContent=toFa(Math.floor(at/1000))+' / ۶';
    const label=playing?'مکث':at>=6000?'تکرار':'پخش';if(btn.textContent!==label)btn.textContent=label
  }
  function tick(now){
    if(!root.isConnected||$('ov').classList.contains('hide'))return;
    at=Math.min(6000,Math.max(0,now-start));playing=at<6000;paint();if(playing)raf=requestAnimationFrame(tick)
  }
  root.togglePlay=()=>{cancelAnimationFrame(raf);playing=!playing;if(playing){if(at>=6000)at=0;start=performance.now()-at;raf=requestAnimationFrame(tick)}paint()};
  bar.oninput=()=>{cancelAnimationFrame(raf);playing=false;at=+bar.value;paint()};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)paint();else root.togglePlay()
};
ACT.hsPause=()=>$('hfplayer')?.togglePlay();
function hsPhotoLog(out,a,b,k,nm,ref,l){
  const {add,del}=hsPicDiff(a,b);if(!add&&!del)return;
  hsP(out,a?'e':'n',k,nm,ref,k==='doc'?'عکس سند':'عکس رسید','',[add?fmt(add)+' عکس اضافه شد':'',del?fmt(del)+' عکس حذف شد':''].filter(Boolean).join(' · '),l)
}
