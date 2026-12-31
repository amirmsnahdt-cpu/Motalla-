/* تست مرورگر (Playwright): سرور را با داده موقت بالا می‌آورد، با یک مدیر آزمایشی وارد می‌شود،
   چند واریزی ساختگی می‌سازد و همه صفحه‌ها را باز می‌کند؛ هر خطای جاوااسکریپت = شکست.
   اجرا: node tests/smoke.mjs        (نیاز: پکیج playwright و مرورگر chromium)
   SMOKE_DARK=1 و SMOKE_WIDTH=700 حالت تیره و عرض دیگر را می‌آزمایند.
   با --styles out.json سبک محاسبه‌شده همه عناصر هر صفحه را هم ذخیره می‌کند (برای مقایسه CSS قبل/بعد). */
import { checkCache } from './cache-check.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'motalla-smoke-'));
const PORT = 3900 + Math.floor(Math.random() * 90), BASE = 'http://127.0.0.1:' + PORT;
const si = process.argv.indexOf('--styles'), STYLES = si > 0 ? process.argv[si + 1] : null;
const VIEWS = ['home', 'bdoc', 'find', 'entry', 'bulk', 'list', 'lday', 'split1', 'split3', 'srcview', 'part', 'track', 'batch', 'day',
  'ent', 'buy', 'banks', 'bank', 'custs', 'cust', 'sell', 'inv', 'debt', 'cred', 'cwiz', 'pwiz', 'audit', 'users', 'settings', 'backups', 'invset', 'stock', 'att', 'chats', 'chat'];

const srv = spawn(process.execPath, ['--experimental-sqlite', '--disable-warning=ExperimentalWarning', 'server/server.js'],
  { cwd: ROOT, env: { ...process.env, DATA_DIR: DATA, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: 'inherit' });
const fail = [];
let browser;
try {
  for (let i = 0; ; i++) { try { if ((await fetch(BASE + '/api/status')).ok) break; } catch (e) { } if (i > 50) throw new Error('server did not start'); await new Promise(r => setTimeout(r, 200)); }
  const s = await (await fetch(BASE + '/api/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'tester', name: 'آزمایش', password: 'secret123' }) })).json();
  browser = await chromium.launch();
  if (!STYLES) await checkCache(browser,BASE);
  const page = await browser.newPage({ viewport: { width: +(process.env.SMOKE_WIDTH || 390), height: 844 }, colorScheme: process.env.SMOKE_DARK ? 'dark' : 'light', locale: 'fa-IR', timezoneId: 'Asia/Tehran' });
  // تست به اینترنت دست نمی‌زند (قیمت tgju، کتابخانه‌های cdn): هر درخواست بیرون از سرور آزمایشی قطع می‌شود تا نتیجه در CI و محلی یکی باشد
  await page.route(u => !String(u).startsWith(BASE), r => r.abort());
  page.on('pageerror', e => fail.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) fail.push('console: ' + m.text()); });
  await page.addInitScript(([t, u]) => { if (!localStorage.getItem('m_token')) { localStorage.setItem('m_token', t); localStorage.setItem('m_me', JSON.stringify(u)); } }, [s.token, s.user]);
  await page.goto(BASE + '/index.html'); await page.waitForTimeout(1500);
  // v138.4 خواسته صاحب اپ، جهت کارتخوان، جدایی از واریز و تجمیع امن منبع
  if(!STYLES)await page.evaluate(()=>{
    const saved={custs,sources,entries,batches,drafts,ldKey,ldQ,sv,CK};
    const ok=(v,n)=>{if(!v)throw Error('تسویه · '+n)};
    try{
      const day='2025-03-22',iban='IR800120000000000000000111';
      const c={id:1001,name:'مشتری آزمایشی',grp:'مشتری',txs:[]};
      const b={id:1002,name:'بانک آزمایشی',grp:'بانک',srcId:'4',txs:[]};
      const so={id:4,name:'منبع نمونه',own:1};
      custs=[c,b];entries=[];batches=[];drafts={};sources=[so];ldKey=day;ldQ='';memoClear();
      const t={id:1101,type:'inv',no:1001,total:-200000000,items:[],xr:[],pays:[],date:day};
      c.txs=[t];sv=invSv(c,t);
      const card=pyNew('pos',{dir:'out'}),receipt=pyNew('pos',{dir:'in'});
      ok(card.m==='hav'&&payOnCustomerPos(card)&&card.cuId===b.id&&receipt.m==='pos'&&!payOnCustomerPos(receipt),'حساب پایانه');
      const p={...card,amount:-200000000};
      ok(txD({...t,pays:[p]}).r===0&&txD({...t,pays:[{...receipt,amount:200000000}]}).r===400000000,'علامت برداشت و دریافت');
      ok(txD({...t,pays:[{...p,amount:-120000000},{m:'cash',amount:-80000000}]}).r===0,'پرداخت ترکیبی');
      const D={c,t,L:[p,{m:'cash',amount:-80},{m:'adj',why:'تخفیف',amount:-1},{...receipt,amount:115500000}].map(p=>({p,v:p.amount}))};
      const out=depPayoutRows(D);
      ok(out?.paid===200000081&&out.L.length===3&&out.L[0].p===p&&out.L.every(o=>o.v<0),'نقد، کارتخوان مشتری و کسر، بدون دریافت');
      ok(!depPayoutRows({...D,L:[D.L[3]]})&&D.L.length===4,'دریافت فقط از نمایش واریزی خارج شود');
      D.L.push({p:{m:'nm',cuName:'آزمایش',amount:-100},v:-100});
      ok(depPayoutRows(D)?.paid===200000181&&depPayoutRows(D).L.length===4,'حفظ حواله و رسید');
      const e={id:301,name:'آزمایشی',amount:10000000,entryDate:day,payDate:day,iban,sentBid:501};
      const z={id:401,cuId:b.id,name:b.name,st:'ok',amount:32200000,byInv:{cu:b.id,tx:1201}};
      const r={...e,id:302,amount:z.amount,settles:[z]};delete r.sentBid;
      entries=[e,r];batches=[{id:501,pay:day,items:[{id:e.id,amount:e.amount,src:so.name,pid:601,st:'ok'}]}];
      drafts[day]=[{id:601,src:so,ids:[e.id],sent:true,bid:501}];
      b.txs=[{id:1201,type:'inv',no:1201,dk:'in',total:0,date:day,pays:[{m:'dep',amount:z.amount,entId:r.id,stlId:z.id}]}];
      sv=null;CK=null;
      // v138.4 خواسته صاحب اپ، دو مسیر از یک حساب، هر کدام دقیقاً یک بار در مانده.
      bkDepSync(b,1);memoClear();
      ok(srcBk(so)===b&&bkSrcOf(b)===so&&b.txs.length===2&&!bkDepSync(b,1),'اتصال لیست و سند به یک حساب بانکی');
      ok(bkCuBal(b)===-42200000&&srcBal(so)===-42200000,'ماندهٔ یک حساب پس از دو پرداخت');
      const renderList=()=>{memoClear();const h=document.createElement('div');h.innerHTML=vLday();return h};
      const state=()=>JSON.stringify([custs,sources,entries,batches,drafts]);
      const prev=state(),h=renderList();
      ok(h.querySelectorAll('.hubg').length===1&&h.querySelector('.hubg .v b')?.textContent===fmt(42200000),'یک کارت برای دو مسیر');
      ok(state()===prev&&hubData(day).tot===42200000&&ldData(day).G[0].rows.length===1,'بدون ارسال یا شمارش مضاعف');
      z.st='wait';const pending=renderList();
      ok(pending.querySelector('.hubg.gpe')&&!pending.querySelector('[data-act=hubOkAll]'),'انتظار تأیید سند');
      b.srcId=7;ok(renderList().querySelectorAll('.hubg').length===2,'منبع دیگر');
      delete b.srcId;b.bk={iban};so.iban=iban;
      ok(renderList().querySelectorAll('.hubg').length===1,'شبای یکتا');
      sources.push({...so,id:8,name:'منبع دیگر'});
      ok(renderList().querySelectorAll('.hubg').length===2,'شبای مشترک منبع');
      const coin={a:'gold',t:'sell',cat:'سکه پارسیان',pz:1,cnt:1};
      ok(tkFixed(coin)&&tkFixed({t:'buy',a:'gold',cat:'متفرقه'})&&!tkFixed({a:'gold',cat:'حواله'}),'محدودهٔ ثبات فرم')
    }finally{({custs,sources,entries,batches,drafts,ldKey,ldQ,sv,CK}=saved);memoClear()}
  });
  // v138.4 نمایش قیمت نهایی ردیف پولی، شمارهٔ رسید در متن ساده و ثابت ماندن صفحه‌کلید حواله
  if(!STYLES)await page.evaluate(()=>{
    const saved={custs,entries,sv,CK};
    const ok=(v,n)=>{if(!v)throw Error('فرم تسویه · '+n)};
    try{
      const inv={all:{wdt:'۰۹۱۲-۰۰۰-۰۰۰۰'}},c={id:1001,name:'مشتری نمونه',grp:'مشتری',txs:[]};
      const day=todayISO(),e={id:99,name:'مقصد نمونه',amount:765000000,iban:'IR800120000000000000000111',bank:'ملت',entryDate:day,payDate:day,settles:[]};
      custs=[c,{id:1002,sys:'cfg',inv,shop:{tel:'021-0000-0000'}}];entries=[e];memoClear();
      const message=()=>dpmTxt(e,e.amount,c,1);
      for(const value of ['۰۹۱۲-۰۰۰-۰۰۰۰','+98 912 000 0000','٠٠٩٨٩١٢٠٠٠٠٠٠٠','09120000000']){
        inv.all.wdt=value;
        ok(message().includes('\n09120000000\n')&&dpmPh(value)==='989120000000','شمارهٔ یکپارچه');
      }
      inv.all.wdt='09120000000، 09120000001';
      ok(message().includes('\n09120000000\n09120000001\n'),'چند شمارهٔ پیگیری');
      inv.all.wdt='';ok(message().includes('\n02100000000\n'),'شمارهٔ فروشگاه');
      sv=svBlank(c.id);sv.rate=24867000;sv.mz=mzOf(sv.rate);
      for(const t of ['sell','buy']){
        const x=xrNew(t,'gold',{cat:'متفرقه',ay:750,pul:true,w:'60',pp:.5,amT:1500000000});
        sv.qa={x};const C=xrCalc(x,sv.rate),stored={...x,...C,q750:C.q},before=JSON.stringify(stored);
        for(const row of [stLive(),xrDet(x,C,sv.rate),xrDet(stored,stored,sv.rate)])
          ok(row.includes(fmt(25000000)),t+' فی دستی در فرم و ردیف');
        ok(JSON.stringify(stored)===before&&C.amount===1500000000&&C.q===60,'تغییر نکردن مبلغ و وزن');
        if(t==='sell')sv.xr=[x];
      }
      delete sv.qa;
      CK={m:'dep',tg:'f',sel:{k:'dep',id:e.id},amount:e.amount};
      sheet(ckHTML());ckBind();
      const body=$('posD').querySelector('.ptm-body'),keys=body.querySelector('.ptm-keys');
      ok(body.scrollHeight<=body.clientHeight+1&&keys.offsetHeight>170&&keys.offsetTop+keys.offsetHeight<=body.clientHeight+1,'کلیدهای حواله');
      const top=keys.offsetTop;
      const panel=$('trCheckout').querySelector('details');ok(panel,'پیش‌نمایش بانک');panel.open=true;
      ok(keys.offsetTop===top&&body.scrollHeight<=body.clientHeight+1,'ریز حواله');
      panel.open=false;ACT.ckK({k:'c'});ok(keys.offsetTop===top,'پاک کردن مبلغ');
    }finally{closeSheet();({custs,entries,sv,CK}=saved);memoClear()}
  });
  // v139.9 خواسته صاحب اپ، دو پرداخت دستی در یک سند، بدون برگشت به صف پرداخت.
  if(!STYLES)await page.evaluate(()=>{
    const saved={entries,custs,drafts,batches,fQ,fS,fD,fT,fP,fF,ldQ,ldKey,arcQ,arcD};
    try{
      const day='2025-03-22',amount=300000000,name='گیرنده نمونه',no=5252;
      const t={id:522,no,type:'inv',dk:'buy',date:day,at:day+'T05:10:00Z',total:-amount,items:[],
        xr:[{t:'buy',a:'gold',w:1,ay:735,cat:'متفرقه',amount,amT:amount,pg:amount}],
        pays:[{m:'nm',cuName:'فرستنده 35271',amount:-105000000,okAt:day,tn:'91234678'},
              {m:'nm',cuName:'فرستنده 35196',amount:-195000000,okAt:day}]};
      custs=[{id:512,name,cno:1856,grp:'مشتری',txs:[t]}];
      entries=[{id:517,name,amount,iban:'IR800120000000000000000111',entryDate:day,payDate:day,settles:[],wd:{cu:512,no,amt:amount}}];
      batches=[];drafts={};ldKey=day;fS=fD=fT=fP=arcD='';fF='all';memoClear();
      for(const [q,n] of [['گیرنده',2],['۵۲۵۲',2],['۳۵۱۹۶',1],['۱۰۵٬۰۰۰٬۰۰۰',1],['91234678',1]]){
        ldQ=fQ=arcQ=q;
        for(const render of [findHTML,arcBody,vLday]){
          const div=document.createElement('div');div.innerHTML=render();
          if(div.querySelectorAll('.ldManual').length!==n)throw Error('جست‌وجوی حواله '+q+' '+render.name)
        }
      }
      if(validated().length||wdClosedList().length!==1||t.pays.length!==2)throw Error('دوباره‌شماری حواله');
    }finally{({entries,custs,drafts,batches,fQ,fS,fD,fT,fP,fF,ldQ,ldKey,arcQ,arcD}=saved);memoClear()}
  });
  // v138.3 خواسته صاحب اپ، جلوگیری از دوباره‌شماری خرید، به‌ویژه پس از تخصیص و اصلاح مبلغ
  if (!STYLES) await page.evaluate(() => {
    const saved={entries,custs,drafts,batches};
    const day='2025-03-22',iban='IR800120000000000000000111';
    const ok=(v,why)=>{if(!v)throw Error('واریزی تکراری · '+why)};
    try{
      batches=[];drafts={};custs=[];
      const values=[750000000,615000000,1330000000,1140000000];
      const input=values.map((amount,i)=>({name:'نمونه '+i,entryDate:day,payDate:day,code:String(6001+i),iban,amount}));
      entries=input.map((x,i)=>({...x,id:i+1,cuId:i+11,wd:{cu:i+11,no:50+i,amt:x.amount}}));
      custs=entries.map(e=>({id:e.cuId,name:e.name,txs:[{id:201+e.id,no:e.wd.no,auto:'dep',entId:e.id,dep:e.id,
        type:'inv',total:-e.amount,xr:[{t:'buy',a:'کالا',q:1,dpr:1,amount:e.amount}],pays:[]}]}));
      // v138.3 خواسته صاحب اپ، شبا و تلفنِ مشتری اول حساب خرید مشتری دوم را تعیین نمی‌کنند.
      const phone='09120000000';
      const a=custs[0],b=custs[1];
      a.phone=phone;a.bk={iban,holder:b.name};
      ok(buyOwner({name:b.name,iban}).customer===b,'شبای استفاده‌شده در حساب دیگر');
      ok(buyOwner({name:a.name,holder:b.name,iban}).customer===a,'صاحب حساب جدا از مشتری سند');
      ok(buyOwner({name:b.name,phone,iban}).error,'تلفن مشتری اول');
      ok(buyOwner({name:b.name,cuId:a.id}).error,'شناسه کهنه');
      ok(buyOwner({name:'نمونه تازه',iban}).customer===null,'حساب تازه با شبای مشترک');
      const twin={...b,id:590,txs:[]};custs.push(twin);
      ok(buyOwner({name:b.name}).error,'هم‌نام بدون انتخاب');
      ok(buyOwner({name:b.name,cuId:twin.id}).customer===twin,'شناسهٔ حساب هم‌نام');
      ok(!buyOwner({name:b.name},true).customer,'افتتاح هم‌نام دیگر');
      custs.pop();delete a.phone;delete a.bk;
      const first=entries[0],again={...input[0],code:'۶۰۰۱',iban:'IR80 0120 0000 0000 0000 0001 11'};
      memoClear();
      ok(mgFind(input[0])===first,'خرید مستقل پیش از تخصیص');
      // v138.3 خواسته صاحب اپ، خرید دستی قبل از تخصیص با یک شماره‌سند و بدون شماره‌فاکتور.
      const manual={...input[0],code:'',cuId:first.cuId};
      first.code='';
      ok(buyRepeatPlan([manual]).duplicates[0]?.hit===first,'تکرار پیش از تخصیص با همان سند');
      ok(cuBal(a).R===manual.amount&&wdSpl(a).al===0,'مبلغ قبل از تخصیص');
      first.code=input[0].code;
      const part={id:99,pay:day,src:{id:5,name:'نمونه بانک'},ids:entries.map(e=>e.id)};
      drafts[day]=[part];memoClear();
      const savedState=JSON.stringify([custs,entries,drafts]);
      const added={...input[0],code:'7241'};
      for(let n=0;n<3;n++){
        const plan=buyRepeatPlan([...input,added,added]);
        ok(plan.duplicates.length===5&&plan.fresh.length===1&&plan.fresh[0]===added,'فقط خرید تازه');
        ok(!buyRepeatPlan([again]).fresh.length,'رقم فارسی و فاصلهٔ شبا');
        ok(input.every(x=>!mgFind(x)),'افزوده نشدن به تخصیص');
        const d=hubData(day);
        ok(d.tot===3835000000&&d.G.length===1&&d.G[0].sum===d.tot,'جمع تخصیص و لیست');
        ok(custs.every((c,i)=>cuBal(c).R===values[i]&&wdSpl(c).al===values[i]),'ماندهٔ هر مشتری');
        memoClear();
      }
      ok(savedState===JSON.stringify([custs,entries,drafts]),'عدم تغییر سابقه');
      for(const delta of [{cuId:15},{name:'نمونه دیگر'},{code:'7001'},{amount:100},{iban:'IR11'},{payDate:'2025-03-23'}])
        ok(buyRepeatPlan([{...input[0],...delta}]).fresh.length===1,'خرید مستقل');
      part.ids=['1'];ok(!mgFind(input[0]),'شناسهٔ متنی تخصیص');
      drafts={};first.buys=[{code:'6901',amount:450000000},{code:'6902',amount:300000000}];
      ok(buyRepeatPlan([{...input[0],...first.buys[1]}]).duplicates.length===1,'تشخیص جزء خرید تجمیعی');
      first.amount=450000000;memoClear();
      ok(!mgFind(input[0])&&!mgOk(first),'برنگشتن مبلغ پیش از ویرایش');
      delete first.buys;entries.push({...input[0],id:9,amount:300000000,splitOf:1});memoClear();
      ok(buyRepeatPlan([input[0]]).duplicates.length===1,'اصل خرید تقسیم‌شده');
      ok(buyRepeatPlan([{...input[0],amount:300000000}]).fresh.length===1,'سهم بانک خرید تازه نیست');
      const noIban={...input[0],code:'',iban:'',cuId:11};
      entries=[{...noIban,id:1}];
      ok(buyRepeatPlan([noIban]).duplicates.length===1,'شناسهٔ مشتری بدون شبا و فاکتور');
      ok(buyRepeatPlan([{...noIban,cuId:22}]).duplicates.length===0,'هم‌نام با حساب دیگر');
      entries=[{...input[0],id:1,del:true}];memoClear();
      ok(!buyRepeatPlan([input[0]]).duplicates.length,'ردیف حذف‌شده');
    }finally{({entries,custs,drafts,batches}=saved);memoClear()}
  });
  // v137.6 خواسته صاحب اپ، سند ذخیره‌شدهٔ قدیمی با یک حواله و یک تسویه، بدون ویرایش یا ثبت دوباره
  if (!STYLES) await page.evaluate(() => {
    const saved={custs,entries,batches,drafts,cur,custId,entId,PX,sv};
    try {
      const day='2025-03-22',paid=85900000,net=345330000;
      const sale={id:202,type:'inv',no:4772,date:day,total:paid,pays:[{m:'dep',stlId:81,entId:920,amount:paid}]};
      const buy={id:201,type:'inv',no:4750,date:day,total:-631230000,pays:[
        {m:'nm',dir:'out',amount:-200000000},{m:'wd',dir:'out',wk:'wds920.81',entId:920,amount:-paid}
      ]};
      const e={id:920,name:'گیرندهٔ نمونه',entryDate:day,payDate:day,amount:631230000,wd:{cu:101,no:4750,amt:631230000},
        settles:[{id:81,st:'ok',amount:paid,cuId:102,byInv:{cu:102,tx:202}}]};
      const c={id:101,name:e.name,grp:'مشتری',txs:[buy]},buyer={id:102,name:'پرداخت‌کنندهٔ نمونه',grp:'مشتری',txs:[sale]};
      entries=[e];custs=[c,buyer];batches=[];drafts={};
      const verify=()=>{
        memoClear();
        if(validated()[0].amount!==net||wdState(e).pend!==net||depNet(e)!==net||wdReviewOf(e)||cuBal(c).R!==net||cuBal(buyer).R!==0)throw Error('مغایرت محاسبهٔ حوالهٔ قدیمی');
      };
      // نمونهٔ ۱۳۹٫۴ خواسته صاحب اپ، رنگ واقعی منوی تأیید حواله باید در هر دو مسیر سبز بماند.
      const probe=document.createElement('div');
      probe.style.cssText='position:fixed;inset-inline-start:-5000px;width:360px;visibility:hidden';
      document.body.append(probe);
      try{
        for(const inDoc of [true,false]){
          const prior={m:'nm',dir:'out',cuName:'نمونه اول',amount:-41500000,okAt:day};
          const next={m:'nm',dir:'out',cuName:'نمونه دوم',amount:-93500000};
          const row={...e,amount:inDoc?145000000:103500000,wd:{...e.wd,amt:inDoc?145000000:103500000},
            settles:inDoc?[]:[{manual:true,name:next.cuName,id:99,amount:93500000,st:'wait',date:day}]};
          const doc={...buy,total:-145000000,pays:[prior,inDoc?next:
            {m:'wd',dir:'out',wk:'wds'+row.id+'.99',entId:row.id,nm:next.cuName,w:1,amount:-93500000}]};
          if(inDoc)doc.wdMatch={entry:row.id,left:10000000};
          entries=[row];custs=[{...c,txs:[doc]}];entId=row.id;memoClear();
          probe.innerHTML=entPay(validated().find(x=>x.id===row.id));
          const act=inDoc?'depTrOk':'stlOk';
          const ok=probe.querySelector('.py7l .swb[data-act="'+act+'"]');
          if(!ok||getComputedStyle(ok).backgroundColor!=='rgb(23, 128, 73)')
            throw Error('رنگ تأیید در پرداخت این واریزی باید سبز بماند '+act);
          const copy=ok.parentElement.querySelector('[data-act="'+(inDoc?'depTrCopy':'pyCp')+'"]');
          if(!copy||getComputedStyle(copy).backgroundColor!=='rgb(184, 134, 43)')
            throw Error('رنگ کپی در پرداخت این واریزی باید طلایی بماند '+act);
        }
      }finally{probe.remove();entries=[e];custs=[c,buyer];entId=saved.entId;memoClear()}
      for(const meta of [undefined,{entry:920,left:431230000}]){
        buy.wdMatch=meta;
        const before=JSON.stringify([custs,entries]);
        verify();verify();
        if(JSON.stringify([custs,entries])!==before)throw Error('بازخوانی نباید سند را تغییر دهد')
      }
      // v138.2 خواسته صاحب اپ، فروش هم‌مبلغ به جای پرداخت نقدی حساب نشود. تسویه فقط برای ردیف آزاد همان سند است.
      {
        const amount=5900000,doc={id:41,no:6101,type:'inv',total:-20900000,
          xr:[{t:'sell',amount:106200000},{t:'sell',amount:9400000},{t:'sell',amount},{t:'buy',amount:142400000}],
          pays:[-10000000,-amount,-5000000].map(amount=>({m:'cash',amount}))};
        const root={id:71,wd:{cu:c.id,no:doc.no,amt:amount},amount,name:c.name,entryDate:day,payDate:day,settles:[]};
        const other={id:42,no:6102,type:'inv',total:-amount,pays:[]},sender={...c,txs:[doc,other]};
        const snapshot={entries,custs,batches,drafts};
        try{
          const check=(closed,label,change=()=>{})=>{
            const [r,person]=structuredClone([root,sender]),t=person.txs[0];
            entries=[r];custs=[person];batches=[];drafts={};change(r,t,person);
            const before=JSON.stringify([custs,entries,batches,drafts]);
            for(let i=0;i<2;i++){
              memoClear();
              const visible=validated().some(x=>x.id===r.id);
              if(closed&&(dayEntries(day).some(x=>x.id===r.id)||flowState(day).un!==entries.length-1))throw Error("شمارش روز تسویه نقدی");
              if(visible===closed||!!wdCoverageOf(r)?.cashClosed!==closed)throw Error('تشخیص تسویه نقدی '+label);
              if(closed&&(wdPend(person,t.no)||depNet(r)||wdReviewOf(r)||trClosed(r.id)||trManualDoc(r)||wdClosedList().length||
                txD(t).r||cuBal(person).R!==amount))throw Error('مانده پس از تسویه نقدی '+label);
            }
            if(before!==JSON.stringify([custs,entries,batches,drafts]))throw Error('تغییر بی‌اجازه در بازخوانی سند')
          };
          check(true,'سند قبلی با طلب در سند دیگر');
          // v138.4 خواسته صاحب اپ، واریزی آزاد با پرداخت قطعی روی کارتخوان مشتری نیز صفر می‌شود.
          const card={m:'hav',why:POS_PAY,amount:-amount,cuId:901,bk:1};
          check(true,'کارتخوان مشتری',(r,t)=>t.pays[1]=card);
          check(false,'کارتخوان بدون مبدأ',(r,t)=>t.pays[1]={...card,cuId:null});
          check(false,'کارتخوان در انتظار',(r,t)=>t.pays[1]={...card,wt:1});
          check(false,'کارتخوان و تخصیص قبلی',(r,t)=>{t.pays[1]=card;drafts[day]=[{ids:[r.id],src:{id:5}}]});
          check(true,'دو پرداخت نقدی',(r,t)=>t.pays.splice(1,1,{m:'cash',amount:-2900000},{m:'cash',amount:-3000000}));
          check(true,'هم‌مبلغ در دو سند',(r,t)=>{
            entries.push({...r,id:72,wd:{...r.wd,no:other.no}});memoClear();
            if(wdPend(sender,other.no)!==amount||!validated().some(x=>x.id===72))throw Error('حذف واریزی سند دیگر')
          });
          check(false,'فروش بدون پرداخت',(r,t)=>t.pays.splice(1,1));
          check(false,'یک تومان باقی',(r,t)=>t.pays[1].amount++);
          check(false,'دریافت به جای پرداخت',(r,t)=>t.pays[1].amount=amount);
          check(false,'تأیید نشده',(r,t)=>t.pays[1].wt=1);
          check(false,'پرداخت حذف شده',(r,t)=>t.pays[1].del=true);
          check(false,'سند موقت',(r,t)=>t.draft=true);
          check(false,'پیوند مشتری',r=>r.wd.cu=999);
          check(false,'سند تکراری',(r,t,p)=>p.txs.push({...t,id:43}));
          check(false,'واریز تکراری',r=>entries.push({...r,id:72}));
          check(false,'تقسیم',r=>entries.push({id:72,splitOf:r.id,amount:200000}));
          check(false,'حواله باز',r=>r.settles.push({id:7,amount:100,st:'wait'}));
          check(false,'تخصیص بانک',r=>drafts[day]=[{ids:[String(r.id)],src:{id:5}}]);
          check(false,'ارسال',r=>r.sentBid=5);
          for(const st of ['pending','ok','fail'])check(false,'سابقهٔ بانک '+st,r=>batches.push({id:5,items:[{id:r.id,st,amount}]}));
          // v138.2 خواسته صاحب اپ، بازگشت از ویرایش و تخصیص قبلی نباید اصل واریزی را تغییر دهد.
          const pending={...doc,items:[],xr:[{t:'buy',a:'ربع',n:1,q:1,pg:20900000,amount:20900000,amT:20900000}],pays:doc.pays.filter((_,i)=>i!==1)};
          const person={...sender,txs:[pending]};
          entries=[root];custs=[person];batches=[];drafts={};memoClear();
          const savedDraft=sv;
          try{
            sv=invSv(person,pending);
            // v138.2 خواسته صاحب اپ، همان ماندهٔ قبلی و نهایی بلافاصله با هر تغییر ردیف محاسبه می‌شود.
            const balance=(previous,current)=>{
              const [,p,d,f]=svBalL().find(z=>z[0]==='r');
              if(p!==previous||d!==current||f!==previous+current||svRBal()!==f)throw Error('ماندهٔ نهایی پیش از ثبت')
            };
            balance(0,amount);
            sv.pays.push({...doc.pays[1]});
            balance(0,0);
            if(!wdCashPreview(person)||wdPend(person)!==amount||wdRowsHTML(person,doc.no).length)throw Error('واریزی قدیمی پس از افزودن نقد');
            person.txs.push(other);balance(amount,0);person.txs.pop();
            sv.pays.at(-1).amount+=1000000;balance(0,1000000);
            if(wdCashPreview(person))throw Error('تسویهٔ ناقص');
            sv.pays.at(-1).amount-=1000000;balance(0,0);
            sv.pays.pop();balance(0,amount);
            if(wdCashPreview(person)||wdPend(person)!==amount)throw Error('بازگشت از تسویهٔ نقدی');
            sv.pays.push(doc.pays[1]);
            drafts[day]=[{id:77,ids:[root.id],src:{id:5,name:'نمونه'}}];memoClear();
            if(wdCashPreview(person))throw Error('پیش‌نمایش پرداخت تخصیص‌یافته');
            person.txs=[doc];memoClear();
            const before=JSON.stringify([entries,drafts]);
            if(!wdFit(person,doc.no,amount,amount,{own:0,dR:-amount})||wdPend(person)!==amount||
               !wdReviewOf(root)||before!==JSON.stringify([entries,drafts]))throw Error('حذف تخصیص در زمان ثبت سند')
          }finally{sv=savedDraft}
        }finally{({entries,custs,batches,drafts}=snapshot);memoClear()}
      }
      // v138.0 خواسته صاحب اپ، سند قدیمی بدون نشان تطبیق باید بعد از تخصیص و تقسیم نیز فقط یک بار محاسبه شود.
      {
        const keep=buy.wdMatch;
        try{
          delete buy.wdMatch;
          buy.pays.push({m:'nm',dir:'out',amount:-200000000},{m:'wd',dir:'out',amount:-100000000,wk:'wds920.82',w:1,entId:920});
          e.settles.push({id:82,manual:true,st:'wait',amount:100000000});
          drafts={[day]:[{id:77,ids:[e.id],src:{id:1,name:'نمونه'}}]};
          const stable=()=>{
            memoClear();
            const sum=validated().reduce((s,z)=>s+z.amount,0);
            if(sum!==45330000||wdPend(c)!==sum||cuBal(c).R!==sum||wdSpl(c).al!==sum||wdReviewOf(e))throw Error('مغایرت پس از تخصیص یا تقسیم');
            if(e.settles[1].st!=='wait'||!buy.pays[3].w)throw Error('تغییر وضعیت بدون تأیید');
          };
          stable();
          if(stlRoom(e)!==45330000)throw Error('سقف تسویه باید همان خالص پرداخت باشد');
          if(!aPartSplit(validated()[0],25000000))throw Error('تقسیم مبلغ خالص انجام نشد');
          drafts[day][0].ids=entries.map(r=>r.id);
          stable();
          if(depNet(e)!==25000000||stlRoom(e)!==25000000)throw Error('سهم بخش اصلی از خالص واریزی');
          batches=[{id:64,items:validated().map(r=>({id:r.id,amount:r.amount,st:'pending'}))}];
          e.sentBid=64;stable();
          const piece=batches[0].items[1];
          piece.st='ok';
          buy.pays.push({m:'wd',dir:'out',amount:-piece.amount,wk:'wd'+piece.id,entId:e.id});
          memoClear();
          if(wdPend(c)!==25000000||wdReviewOf(e)||cuBal(c).R!==25000000)throw Error('تأیید بخش دوم نباید حواله را به صف برگرداند');
          buy.pays.pop();piece.st='pending';stable();
          batches[0].items[0].amount++;
          memoClear();
          if(!wdReviewOf(e))throw Error('مبلغ واقعی بیشتر از مانده باید متوقف شود');
          batches[0].items[0].amount--;
          sale.pays[0].stlId=880;
          memoClear();
          if(!wdReviewOf(e)||stlRoom(e))throw Error('پیوند نامعتبر نباید تطبیق داده شود');
          const snapshot=JSON.stringify([entries,batches]);
          if(stlSync(e)||JSON.stringify([entries,batches])!==snapshot)throw Error('هنگام مغایرت نباید ماندهٔ تازه ایجاد شود')
        }finally{
          buy.pays.splice(2);buy.wdMatch=keep;sale.pays[0].stlId=81;e.settles.splice(1);
          delete e.sentBid;delete e.updatedAt;delete e.updatedBy;e.amount=631230000;entries=[e];drafts={};batches=[];memoClear()
        }
      }
      // v138.1 خواسته صاحب اپ، دو حواله هم‌مبلغ، دریافت قدیمی، و بازخوانی ردیف بانکی پس از ارسال.
      {
        const original=buy.pays,match=buy.wdMatch;
        try{
          const transfers=['اول','دوم'].map(cuName=>({m:'nm',cuName,dir:'out',amount:-200000000}));
          transfers[0].imgs=['sample'];
          transfers.forEach(p=>trStamp(p,'2025-03-22T10:00:00Z','آزمایشی'));
          buy.pays=[...transfers,original[1],{m:'wd',dir:'out',amount:-100000000,wk:'wds920.82',entId:920}];
          buy.wdMatch={entry:920,left:131230000};
          buyer.txs.push({id:205,type:'pin',amount:100000000,entId:920,stlId:82});
          e.settles.push({id:82,st:'ok',amount:100000000,cuId:buyer.id,txId:205});
          const it={id:920,amount:45330000,total:231230000,st:'pending'};
          e.sentBid=64;batches=[{id:64,items:[it]}];memoClear();
          const snapshot=JSON.stringify([custs,entries,batches]);
          for(let n=0;n<2;n++){
            if(entItSync(e,false)||wdNeedsRefresh()||wdPend(c)!==45330000||wdReviewOf(e)||depNet(e)!==45330000||cuBal(c).R!==45330000)
              throw Error('بازخوانی واریزی، مبلغ حواله‌های تأییدشده را برگرداند');
          }
          if(JSON.stringify([custs,entries,batches])!==snapshot)throw Error('تغییر ردیف بانکی بدون درخواست');
          const box=document.createElement('div');box.innerHTML=depDocPayRows(depDocPay(e));
          const [photo,empty]=box.querySelectorAll('button[data-act=trPhoto]');
          const svg=document.createRange().createContextualFragment(ic('plus')).firstElementChild;
          if(photo?.querySelector('em')?.textContent!=='۱'||!empty?.querySelector('svg')?.isEqualNode(svg)||empty.querySelector('em')||
             !empty.getAttribute('aria-label')?.includes('افزودن عکس')||trManualRef(empty.dataset)?.p!==transfers[1])
            throw Error('علامت افزودن عکس باید روی حوالهٔ دوم باشد');
          // v138.5 خواسته صاحب اپ، حوالهٔ در انتظار فقط یک راه تأیید و همهٔ کارهای همان ردیف را دارد.
          const pending={...transfers[1]};trStamp(pending,null);
          const pay=depDocPay(e);
          box.innerHTML=depDocPayRows({...pay,t:{...pay.t,pays:[pending]},L:[{p:pending,v:pAmt(pending)}]});
          if(box.querySelector('.trOk,[data-act=trOk]')||['depTrOk','depTrCopy','depTrEdit','depTrRemove','trPhoto'].some(k=>box.querySelectorAll('[data-act="'+k+'"]').length!==1))
            throw Error('تأیید تکراری یا گزینهٔ گمشده در حوالهٔ در انتظار');
          it.amount=445330000;it.total=631230000;it.settled=185900000;memoClear();
          if(!wdNeedsRefresh()||!wdReviewOf(e)||entItSync(e,false)||it.amount!==445330000)
            throw Error('ناهماهنگی واقعی فقط باید با سرور بررسی شود');
          it.amount=45330000;it.total=231230000;buyer.txs[1].amount--;memoClear();
          if(!wdReviewOf(e)||entItSync(e,false)||it.amount!==45330000)throw Error('رسید نامعتبر به بانک منتقل شد')
        }finally{
          buy.pays=original;buy.wdMatch=match;e.settles.splice(1);buyer.txs.splice(1);
          delete e.sentBid;batches=[];memoClear()
        }
      }
      sale.pays[0].stlId=82;memoClear();
      if(!wdReviewOf(e))throw Error('حوالهٔ بدون پیوند باید متوقف شود');
      sale.pays[0].stlId=81;
      // v137.7 خواسته صاحب اپ، حوالهٔ دوم از جستجوی واریزی یا ویرایش مستقیم همین خرید
      Object.assign(buy,{dk:'buy',rate:24950000,mz:108078410,items:[],
        xr:[{t:'buy',a:'gold',w:26.1,ay:750,cat:'متفرقه',amT:631230000,amount:631230000,n:26.1}]});
      cur='ent';entId=e.id;PX={step:1,q:'مشتری کد شماره',tab:'cu',more:{}};memoClear();
      if(pxManualDoc()?.amount!==net||!pxBalanceList().includes('data-act="pxManual"'))throw Error('جستجو باید حوالهٔ دستی را نشان دهد');
      // v137.8 خواسته صاحب اپ، انتخاب دستی به فرم مبلغ همان واریزی می‌رود و حسابی نمی‌سازد.
      const sheetBody=$('sheet'),before=JSON.stringify([custs,entries]),prev=PX;
      try{
        PX={...prev};
        ACT.pxManual({id:String(e.id),tx:String(buy.id),amount:String(net)});
        if(cur!=='ent'||sv!==saved.sv||PX.step!==2||PX.sel?.k!=='manual'||!pxManualMatch(PX.sel)||
          $('pxA')?.value!=='345,330,000'||!sheetBody.querySelector('[data-act=pxSave]')||
          !sheetBody.querySelector('[data-act=pxMore][data-f=img]'))throw Error('فرم مبلغ حوالهٔ دستی');
        ACT.pxAmt({v:'300000000'});
        if(!$('pxAv').innerText.includes(fmt(45330000)))throw Error('پیش‌نمایش ماندهٔ حوالهٔ دستی');
        // v137.9 خواسته صاحب اپ، نمایش لیست و مبلغ در فرم قبل از ثبت، بدون تأیید یا پرداخت واقعی.
        if(!$('trForm')?.textContent.includes(fmt(45330000))||!$('trForm').querySelector('[data-act=trApproveForm]')||
          !$('trForm').textContent.includes(fmt(paid)))throw Error('پیش‌نمایش پرداخت‌های واریزی');
        if(before!==JSON.stringify([custs,entries]))throw Error('پیش از ثبت نباید حساب تغییر کند');
        buy.pays[0].cuName='تغییر هم‌زمان';
        if(pxManualMatch(PX.sel))throw Error('تغییر سند در زمان ورود مبلغ');
        delete buy.pays[0].cuName;
        e.sentBid=5;memoClear();
        if(pxManualMatch(PX.sel))throw Error('تخصیص هم‌زمان در فرم مبلغ');
        delete e.sentBid;memoClear();
      }finally{sheetBody.replaceChildren();PX=prev}
      sv=invSv(c,buy);
      sv.pays.push({m:'nm',dir:'out',cuName:'نمونه',amount:-300000000});
      // v137.9 خواسته صاحب اپ، پیش‌نویس از روی ماندهٔ آزاد کم شود، تغییر مبلغ تأیید پیشین را منتقل نکند.
      const draft=sv.pays.at(-1),q=trDraftList(),row=hubData(PD(e),q).rows.find(r=>r.id===e.id);
      if(q.get(e.id)?.amount!==300000000||row?.amount!==45330000||!row.stlW.at(-1)?.local||
        depNet(e)!==net||trApproved(draft)||e.settles.length!==1)throw Error('ماندهٔ پیش‌نویس در لیست واریز');
      trStamp(draft,ns(),who());
      if(!trApproved(draft))throw Error('حواله پس از تأیید صریح');
      draft.amount--;
      if(trApproved(draft))throw Error('انتقال تأیید قبلی به مبلغ جدید');
      draft.amount++;trStamp(draft,null);
      const oldPay={m:'cust',cuId:buyer.id,amount:paid,pat:ns(),okAt:ns()},oldDoc={pays:[oldPay]};
      for(const next of [{...oldPay,amount:paid+1},{...oldPay,pat:ns()+'x'}]){
        delete next.okAt;cwMark(c,{pays:[next]},oldDoc);
        if(next.okAt||!next.wt||rsSt(next,buyer)!=='wait')throw Error('تأیید خودکار یک حوالهٔ دیگر')
      }
      for(const link of [undefined,{id:e.id,amount:net}]){
        sv.edit.manualEntry=link;
        const match=wdManualCandidate(c,buy);
        if(!match||wdManualNet(match)!==45330000||wdSaveConflict(c)||!wdManualPreview(c).includes(fmt(45330000)))throw Error('مانده پس از حوالهٔ دوم');
      }
      sv.pays.at(-1).amount=-net-1;
      if(!wdSaveConflict(c))throw Error('حواله بیشتر از مانده');
      sv.pays.at(-1).amount=-300000000;
      e.sentBid=5;memoClear();
      if(pxManualDoc()||!wdSaveConflict(c))throw Error('حواله روی واریزی ارسال‌شده');
      delete e.sentBid;e.settles[0].st='wait';memoClear();
      if(pxManualDoc()||!wdSaveConflict(c))throw Error('تسویهٔ در انتظار');
      e.settles[0].st='ok';cur='cust';custId=c.id;sv=null;custs=[c];memoClear();
      const changes=[c,buyer,e].map(data=>({coll:data===e?'entries':'custs',id:String(data.id),data}));
      const local=wdCheckLocal(c);
      if(!local||wdCheckProject(local,changes)?.manual!==200000000)throw Error('بررسی هر دو طرف حواله پیش از محاسبه');
      sale.pays[0].stlId=82;
      if(wdCheckProject(local,changes))throw Error('پیوند نامعتبر در بازبینی');
      sale.pays[0].stlId=81;custs=[c,buyer];
      delete buy.wdMatch;e.amount=431230000;verify();
      if(trManualDoc(e)?.covered!==200000000)throw Error('حوالهٔ سند قدیمی با ماندهٔ خالص');
      // v137.9 خواسته صاحب اپ، گزینهٔ دستی برای سند خودکار و عادی، با جستجو و بدون جستجو.
      cur='ent';sv=null;
      for(const [a,auto] of [[24900000,'dep'],[100000000,'']]){
        const t={...buy,pays:[],auto,total:-a,xr:[{...buy.xr[0],amount:a,amT:a}]};
        const entry={...e,settles:[],amount:a,wd:{...e.wd,amt:a}};
        entries=[entry];custs=[{...c,txs:[t]},buyer];memoClear();
        for(const str of ['','مشتری']){
          PX={step:1,q:str,tab:'cu',more:{}};
          if(pxManualTarget()?.amount!==a||!pxBalanceList().includes('data-act="pxManual"'))throw Error('نبود حواله دستی '+a)
        }
        entry.sentBid=5;memoClear();
        if(pxManualTarget())throw Error('حواله دستی برای مبلغ ارسال شده')
      }
    } finally {({custs,entries,batches,drafts,cur,custId,entId,PX,sv}=saved);memoClear()}
  });
  // v137.7 خواسته صاحب اپ، بارگذاری اول، جابه‌جایی عکس و پاسخ دیرهنگام
  if (!STYLES) await page.evaluate(async()=>{
    const read=imgGet,gal=GAL,keys=['sample-view-1','sample-view-2'],canvas=document.createElement('canvas');
    const make=height=>{canvas.height=height;return canvas.toDataURL()};
    const small=make(40),full=make(160),next=make(120);
    try{
      GAL={k:'view',keys:[keys[0]],name:'نمونه'};
      keys.forEach(k=>thKeep(k,small));
      let calls=0;
      imgGet=async()=>++calls===1?null:full;
      await zvOpen(0);
      if(calls!==2||$('zvi').naturalHeight!==160||document.querySelector('.zvStatus'))throw Error('بارگذاری عکس اصلی');
      GAL.keys=keys;ZVC.delete(keys[0]);
      let release;
      const slow=new Promise(r=>release=r);
      imgGet=async k=>k===keys[0]?slow:next;
      const first=zvOpen(0);
      await zvOpen(1);
      release(full);await first;
      if(ZV.k!==keys[1]||$('zvi').naturalHeight!==120)throw Error('جایگزینی نادرست عکس بعدی');
    }finally{
      zvClose();imgGet=read;GAL=gal;
      keys.forEach(k=>{THM.delete(k);ZVC.delete(k)});
    }
  });
  // داده ساختگی (بدون اطلاعات واقعی مشتری)
  await page.evaluate(() => {
    const t = new Date().toISOString();
    for (let i = 1; i <= 4; i++) entries.push({ id: nid++, name: 'مشتری آزمایشی ' + i, code: '', amount: i * 1500000, card: '', bank: '', iban: '', title: '', settles: [], payDate: dateVal, entryDate: dateVal, createdBy: who(), updatedBy: who(), updatedAt: t });
    saveE(); render();
  });
  await page.waitForTimeout(500);
  // خواسته صاحب اپ، محاسبات واقعی برنامه در هر دو اندازه، با دادهٔ ساختگی
  if (!STYLES) await page.evaluate(() => {
    const row = {t:'buy', a:'gold', w:15, ay:735, cat:'متفرقه'};
    const price = xrCalc(row, 24978000);
    const weight = xrCalc({...row, ayw:true}, 24978000);
    if (price.n !== 15 || price.q !== 14.7 || price.pg !== 24478440 ||
        price.amount !== 367176600 || weight.amount !== price.amount || weight.pg !== 24978000)
      throw Error('buy price / assay / net weight');
    const doc = {type:'inv', id:41, total:-83200000, pays:[{m:'nm', amount:-83200000}]};
    const partial = {type:'inv', id:42, total:-368200000,
      pays:[{m:'cash', amount:-40000000}, {m:'wd', amount:-46500000}]};
    const txs = [doc, partial, {...partial, id:43, del:true}];
    if (txD(doc).r !== 0 || txD(partial).r !== 281700000 || cuBal({txs}).R !== 281700000 ||
        cuBal({txs}, new Set(['42'])).R !== 0) throw Error('transfer / partial / edited balance');
    partial.pays.push({m:'cash', amount:-281699999});
    if (cuBal({txs}).R !== 1) throw Error('one toman remaining');
  });
  const out = {};
  for (const v of VIEWS) {
    await page.evaluate(n => { try { if (typeof closeSheet === 'function') closeSheet() } catch (e) { } go(n) }, v).catch(e => fail.push(v + ': ' + e.message));
    await page.waitForTimeout(STYLES ? 1200 : 450);
    if (STYLES) out[v] = await page.evaluate(() => {
      const props = [...getComputedStyle(document.body)].filter(p => !p.startsWith('--') && !/^(transition|animation)/.test(p));
      return [...document.querySelectorAll('body *')].map(el => { const c = getComputedStyle(el); return el.tagName + '.' + el.className + '|' + props.map(p => c.getPropertyValue(p)).join(';'); });
    });
  }
  // v140.4 خواسته صاحب اپ، جمع آخر PDF فقط از مانده‌های قابل نمایش همان ردیف‌های خروجی است.
  if(!STYLES)await page.evaluate(()=>{
    const row=(code,bal)=>({code,c:{},bk:{},name:'نمونه',group:'قلک',bal});
    const rows=[row('1',{G:.101,R:500}),row('2',{G:-.012,R:-500}),row('3',{G:.002,R:0}),row('4',null)];
    const check=(items,expected)=>{
      const html=cuExportPdf({iso:todayISO(),scope:'آزمون',rows:items});
      const doc=new DOMParser().parseFromString(html,'text/html');
      const values=[...doc.querySelectorAll('.totals .num')].map(e=>toEn(e.textContent).replace(/[,،\s]/g,''));
      if(doc.querySelectorAll('.totals .summary').length!==Number(!!expected.length)||
         doc.querySelectorAll('tbody[data-c]').length!==items.length||JSON.stringify(values)!==JSON.stringify(expected))throw Error('جمع فهرست '+JSON.stringify(values))
    };
    check(rows,['0.012','500','0.103','500','0.091بدهکاریم','تسویه']);
    check(rows.slice(1,2),['0.012','500','0','0','0.012طلبکاریم','500طلبکاریم']);
    check([row('5',{G:0,R:0})],['0','0','0','0','تسویه','تسویه']);
    const fx=(id,USD,coin=0)=>row(id,{G:0,R:0,X:{USD,'ربع':coin,EUR:0}});
    check([fx('1',.1,-2),fx('2',.2),fx('3',-.3),row('4',null)],['0.3','2','0','0','0.3','0','0','0','تسویه','2طلبکاریم','تسویه','تسویه']);
    check(rows.slice(-1),[]);
  });
  // v139.7 خواسته صاحب اپ، در ویرایش سند، جست‌وجوی «حواله به» به تعداد اسم‌های مشابه دوباره مبلغ‌ها را محاسبه نکند.
  if(!STYLES)await page.evaluate(()=>{
    const saved={custs,entries,drafts,batches,sv},index=oweIx;
    try{
      const account=(id,name,r)=>({id,cno:id,name,grp:'مشتری',txs:r?[{id:id+1000,type:'inv',pays:[{m:'prev',amount:r}],items:[],xr:[]}]:[]});
      custs=[account(26,'مشتری سند',200000000),account(535,'علی نمونه',200000000),account(123,'علیرضا نمونه',300000000),
        account(129,'علی بدهکار',-700000),...Array.from({length:50},(_,i)=>account(3000+i,'علی تسویه '+i,0))];
      entries=[];drafts={};batches=[];sv={cuId:26,edit:{tx:51,no:5113},pays:[]};memoClear();
      let count=0;oweIx=()=>{count++;return index()};
      const check=(q,want)=>{
        count=0;const actual=peerInOpts(q).map(z=>z.v).join(',');
        if(actual!==want||count!==1)throw Error('جستجوی حواله به '+q+' '+actual+' / '+count)
      };
      check('علی','123,535');check('علي رضا','123');check('۵۳۵','535');check('تسویه','');check('بدهکار','');
      sv.pays=[{m:'cust',cuId:535,amount:200000000}];check('علی','123');
      if(!peerInOpts('۵۳۵',0).some(z=>z.v===535))throw Error('ویرایش حواله');
    }finally{oweIx=index;({custs,entries,drafts,batches,sv}=saved);memoClear()}
  });
  // v130.5 خواسته صاحب اپ: نمایش یک ردیف با حفظ مبالغ مستقل دو سند.
  if(!STYLES)await page.evaluate(()=>{
    const iban='IR70'+'012'.padEnd(22,'0'),r={id:1,wd:{cu:23,no:4094},iban,payDate:todayISO(),amount:1620960000},
      s={...r,id:2,wd:{cu:23,no:4107},amount:1145130000},before=JSON.stringify([r,s]);
    const pair=(x,am=new Map())=>wdDisplayGroups([r,x],false,am);
    const g=pair(s);
    if(g.length!==1||sum(g[0])!==2766090000||g[0][1]!==s||before!==JSON.stringify([r,s]))throw Error('wd invoice breakdown');
    const body='013'.padEnd(22,'0'),other='IR'+String(98-Number(BigInt(body+'182700')%97n)).padStart(2,'0')+body;
    for(const patch of [{wd:{...s.wd,cu:24}},{wd:r.wd},{iban:other},{iban:''},{payDate:isoAdd(todayISO(),1)},{sentBid:1},{settled:1},{level:2},{splitOf:3}]){
      if(pair({...s,...patch}).length!==2)throw Error('wd unsafe grouping '+JSON.stringify(patch));
    }
    if(pair(s,new Map([[2,{src:'bank'}]])).length!==2)throw Error('wd mixed allocation');
  });
  // v132.5 خواسته صاحب اپ، حذف فقط از پیشنهادهای همان کالا
  if(!STYLES)await page.evaluate(()=>{
    const nc=custs.length,rec=cfgRec(),saved=rec?.dsHidden;
    const o={k:'متفرقه',ds:'گوشواره'},d='زنجیر نمونه و گوشواره',it={k:o.k,ds:d},other={k:'آویز',ds:d};
    try{
      const r=cfgRec(1);
      custs.push({id:98281,name:'نمونه',txs:[{type:'inv',id:14,items:[it,other]}]});
      r.dsHidden={[dsKey(o)]:{[tkId('زنجیر نمونه')]:'زنجیر نمونه',[tkId('پلاک')]:'پلاک'}};
      if(tkSug(o).includes('زنجیر نمونه')||tkSug(o).includes('پلاک')||!tkSug(o).includes('گوشواره'))throw Error('description filters');
      if(!tkSug(other).includes('زنجیر نمونه')||!goodsList().includes('پلاک')||o.ds!=='گوشواره'||it.ds!==d)throw Error('description scope');
      if(srDs(srQ('زنجیر نمونه')).some(x=>x.gid==='g:misc'))throw Error('removed description suggested');
      delete r.dsHidden[dsKey(o)];
      if(!tkSug(o).includes('زنجیر نمونه')||!tkSug(o).includes('پلاک'))throw Error('description restore');
    }finally{if(rec)rec.dsHidden=saved;custs.splice(nc);DSIX=null;TKC=null;memoClear()}
  });
  // v132.4 خواسته صاحب اپ، حساب منتخب مستقل از کل گروه و مجوز ساخت
  if(!STYLES)await page.evaluate(()=>{
    const prev=ME,start=custs.length,rec=cfgRec(),saved=rec&&{gac:rec.gac,gacOne:rec.gacOne},keep=sv,uid=817;
    const a={id:8121,name:'همکار اول',grp:'همکار',txs:[]},b={...a,id:8122,name:'همکار دوم'};
    try{
      const r=cfgRec(1);custs.push(a,b);
      r.gac={...(r.gac||{}),'همکار':[uid]};r.gacOne={[uid]:{[a.id]:true}};GACM=null;
      ME={...prev,id:uid,role:'staff',perms:['debt','doc','cuEd','v2','v3','v4']};memoClear();
      if(!cuSeen(a)||cuSeen(b)||!groupsList().includes('همکار')||cuAddGs().includes('همکار'))throw Error('peer selection');
      sv=svBlank(b.id);if(svCu())throw Error('hidden peer document');
      sv=svBlank(a.id);if(svCu()!==a)throw Error('selected peer document');
      // v133.0 خواسته صاحب اپ، کنترل‌های مستقل دیدن و ساخت در پنجرهٔ دسترسی پرسنل
      const u={id:uid,name:'آزمایشی',perms:['debt','cuEd','x:add.bank']};
      if(!gacControl(u,'مشتری',true).includes('aria-pressed="true"')||!gacControl(u,'بانک',true).includes('aria-pressed="false"')||!gacControl(u,'همکار',false).includes('aria-pressed="false"'))throw Error('independent access controls');
      // v133.1 خواسته صاحب اپ، گروه‌های گوناگون و قلک جدا از فهرست عمومی
      const jar={...a,id:8123,grp:'قلک'},melt={...a,id:8124,grp:'ذوب'},normal={...a,id:8125,grp:'مشتری'};
      custs.push(jar,melt,normal);r.gac['قلک']=[uid];r.gac['ذوب']=[uid];
      Object.assign(r.gacOne[uid],{8123:'قلک',8124:'ذوب'});GACM=null;memoClear();
      if(!cuSeen(jar)||!cuSeen(melt)||cuSeen({...melt,grp:'قلک'})||cuSeen({...jar,id:8126}))throw Error('account selection');
      if(cuGOk('',jar)||!cuGOk('قلک',jar)||!cuGOk('',normal)||!groupsList().includes('قلک')||cuAddGs().includes('قلک'))throw Error('savings filter');
      if(!CUTY.some(([g])=>g==='قلک')||cuAddK('قلک')!=='x:add.qlk')throw Error('savings type');
      ME=prev;gacSet('همکار',uid,true);gacSet('همکار',uid,false);
      if(gacHas(uid,a)||!gacHas(uid,jar)||!gacHas(uid,melt))throw Error('stale peer grant');
    }finally{ME=prev;sv=keep;if(rec)Object.assign(rec,saved);custs.splice(start);GACM=null;memoClear()}
  });
  // v132.3 خواسته صاحب اپ، جستجوی شبا و انتخاب حساب در فرم واریز، بدون آمیختن مشتری‌های هم‌نام
  if(!STYLES)await page.evaluate(()=>{
    const nc=custs.length,ne=entries.length,keep={sv,WD,CK};
    const ib=(bank,s)=>{const body=bank+String(s).padStart(19,'0');return 'IR'+String(98-Number(BigInt(body+'182700')%97n)).padStart(2,'0')+body};
    const a=ib('012',19857),b=ib('017',16759),z=ib('015',2222),name='مشتری نمونه',holder='سارا نمونه';
    const c={id:9391,name,grp:'مشتری',txs:[],bk:{iban:a,holder:'مریم نمونه',card:'6104330000000007',at:'2026-01-02T00:00:00Z'}};
    const ok=(v,k)=>{if(!v)throw Error('customer IBAN '+k)};
    try{
      custs.push(c,{id:9392,name,txs:[]},{id:9393,name,txs:[]});
      const add=(id,cuId,iban,more={})=>entries.push({id,cuId,name,iban,entryDate:'2026-03-01',holder,settles:[],...more});
      add(10,c.id,b,{holder:'گیرنده قبلی',hnid:'1234567891',card:'1111111111111111'});
      add(11,null,b,{wd:{cu:c.id,no:1},entryDate:'2026-03-02'});
      add(12,9392,z);add(13,c.id,z,{del:true});add(14,c.id,z,{splitOf:11});add(15,null,z);
      add(16,c.id,'IR00'+z.slice(4));memoClear();
      const L=cibHistory(c).filter(cibValid),row=L.find(o=>'IR'+o.d===b);
      ok(L.length===2&&row?.n===2&&row.h===holder&&!row.ni&&!row.cd,'owner, dedup and scope');
      ok(!wdBank(custs.at(-1))&&wdBank(c).d===a.slice(2),'no match by name');
      for(const q of ['سارا ۷۵۹','ملی','سارا نمونه',name,toFa(ibanSp(b)),b])ok(cibMatch(c,q)(row),'query '+q);
      ok(!cibMatch(c,'سارا ملت')(row)&&cibMatch(c,'ملت ۰۰۰۷')(L.find(o=>o.d===a.slice(2))),'same bank');
      const before=JSON.stringify([entries,c]);
      sv=svBlank(c.id);CK={tg:'f'};WD={cu:c.id,max:3000000,amount:1500000,pay:todayISO(),...wdRecipient(c,wdBank(c))};
      wdShow();ACT.wdHis();$('wdQ').value='سارا';$('wdQ').oninput();
      ok($('wdHits').querySelectorAll('button').length===1,'live search');
      ACT.wdUseIb({id:9392,ib:z.slice(2)});ok(WD.iban===a.slice(2),'cross customer');
      ACT.wdUseIb({id:c.id,ib:row.d});
      ok(WD.iban===row.d&&WD.holder===holder&&!WD.card&&!WD.hnid&&WD.amount===1500000&&WD.pay===todayISO(),'selection');
      ok(JSON.stringify([entries,c])===before,'selection must not post');
      // v133.1 خواسته صاحب اپ، مبلغ واقعی واریز ملاک است. تغییر مبلغ همان لحظه خطا را به‌روز می‌کند.
      WD.max=2000000000;WD.amount=1000000001;wdShow();
      const M=$('wdM'),A=$('wdA');
      ok(M.required,'required above limit');ACT.wdSave();
      ok(M.getAttribute('aria-invalid')==='true'&&$('wdMv').textContent.includes('میلیارد')&&document.activeElement===M,'missing ID');
      A.value='۱۰۰۰۰۰۰۰۰۰';A.oninput();ok(!M.required&&wdCheckNid(num(A.value))&&!$('wdMv').textContent,'exact limit');
      A.value='۱۰۰۰۰۰۰۰۰۱';A.oninput();M.value='۰۰۰۰۰۰۰۰۰۰';M.oninput();ACT.wdSave();
      ok(!wdCheckNid(num(A.value))&&JSON.stringify([entries,c])===before,'invalid ID must not post');
      M.value='۰۱۲۳۴۵۶۷۸۹';M.oninput();ok(wdCheckNid(num(A.value))&&WD.hnid==='0123456789','valid ID');
      WD.hnA=1;WD.hnF=hnz(WD.holder);$('wdH').value='گیرندهٔ جدید';$('wdH').dispatchEvent(new Event('input'));
      ok(!M.value&&!wdCheckNid(num(A.value)),'recipient changed');
      cibRemember(c,b);c.bk={iban:b,holder,at:ns()};CIBC=null;
      ok(cibHistory(c).some(o=>o.past&&o.d===a.slice(2)),'profile history');
    }finally{closeSheet();sv=keep.sv;WD=keep.WD;CK=keep.CK;custs.splice(nc);entries.splice(ne);CIBC=null;memoClear()}
  });
  // v131.8 خواسته صاحب اپ، ماندهٔ سند در ردیف تسویه مستقل از سهم بانک، تعداد رسید و سندهای دیگر
  if(!STYLES)await page.evaluate(()=>{
      // v139.6 خواسته صاحب اپ، امانت در کنار پولی کردن طلا، حتی با ماندهٔ سکه و ارز همه در یک صفحه بمانند.
      const prior={sv,CK},nc=custs.length,box=document.createElement('div');
      const c={id:139601,cno:139601,name:'مشتری نمونه',grp:'مشتری',txs:[]};
      const ok=(v,k)=>{if(!v)throw Error(k)};
      try{
        custs.push(c);memoClear();CK={tg:'f',m:''};
        sv=svBlank(c.id);sv.rate=24623000;
        sv.xr=[xrNew('sell','gold',{cat:'دستبند',w:'8.5',ay:750,amT:210700000}),xrNew('in','gold',{cat:'آبشده',w:'6.039',ay:750})];
        // v140.2 خواسته صاحب اپ، با حذف هر روش، گزینهٔ بعدی بدون خانهٔ خالی در ترتیب قبلی بنشیند.
        const settleMethods=()=>{
          box.innerHTML=ckHTML();
          ok(!box.querySelector('.ckPages,[data-act=ckPage]')&&box.querySelectorAll('.cko3').length===1,'فهرست واحد تسویه');
          const grid=box.querySelector('.cko3'),tiles=[...grid.querySelectorAll('.ckti')];
          ok(+grid.style.getPropertyValue('--ckRows')===Math.min(5,Math.ceil(tiles.length/2))&&grid.classList.contains('ckLong')===(tiles.length>10),'تعداد واقعی ردیف‌های تسویه');
          ok(tiles.every(t=>!t.style.gridColumnStart&&!t.style.gridColumnEnd),'همهٔ روش‌ها حتی روش تکی در یک ستون');
          ok(!grid.querySelector('[data-m=amn]')?.style.gridColumn,'امانت نباید هر دو ستون را بگیرد');
          return tiles.map(e=>e.dataset.m).join(',')
        };
        ok(ckRest()===210700000&&ckGold()===-6.039&&settleMethods()==='pos,hav,ghv,dep,off,cash,gx,gd,rg,qlk,gp,qgp,amn','سیزده گزینه تسویه با پولی کردن قلک');
        sv.xr.push(xrNew('out','ربع',{q:'2'}),xrNew('in','USD',{q:'100'}));
        ok(settleMethods()==='pos,hav,ghv,dep,off,cash,gx,gd,rg,qlk,gp,qgp,x:ربع,xp:ربع,x:USD,xp:USD,amn','تسویه سکه و ارز');
        // v140.2 با انتخاب یک نوع مانده، فقط روش‌های همان دارایی در سند چندمانده‌ای بماند.
        const priorScope=CK;
        CK={m:'',unit:'g',tg:'f'};
        ok(settleMethods()==='ghv,gd,gp,qgp','طلای انتخابی بدون تبدیل از تومان');
        CK.unit='r';
        ok(settleMethods()==='pos,hav,dep,off,cash,gx,rg,qlk,amn','تومان انتخابی بدون پولی کردن طلا');
        CK.unit='USD';
        ok(settleMethods()==='x:USD,xp:USD','تسویه فقط ارز انتخابی');
        CK.unit='ربع';
        ok(settleMethods()==='x:ربع,xp:ربع','تسویه فقط سکه انتخابی');
        CK=priorScope;
        // v140.2 خواسته صاحب اپ، سقف خرید قلک همان مانده نهایی مثبت طلای مشتری است.
        sv=svBlank(c.id);sv.rate=24200000;sv.mz=mzOf(sv.rate);
        sv.xr=[xrNew('sell','gold',{cat:'متفرقه',w:'1',ay:750,amT:24200000})];
        sv.pays=[{m:'cash',amount:20200000}];
        const hasJar=()=>{box.innerHTML=ckHTML();return !!box.querySelector('[data-act=ckM][data-m=qlk]')};
        ok(ckRest()===4000000&&!hasJar(),'بدون طلای مشتری');
        // نمونهٔ ۱۴۰٫۵، حوالهٔ پولی بدون فروش، آخرین دکمهٔ «تبدیل به طلا» نباید تمام‌عرض شود.
        const held=sv;
        sv=svBlank(c.id);sv.pays=[{m:'cust',amount:-100000000}];CK.unit='r';
        ok(settleMethods()==='pos,hav,dep,off,cash,gx,rg','هفت روش ماندهٔ صد میلیون تومانی');
        sv=held;delete CK.unit;
        ok(settleMethods()==='pos,hav,ghv,dep,off,cash,gx,rg,amn','چیدمان دریافت بدون مانده طلا');
        const priorGold={id:139602,type:'gin',weight:.165,date:todayISO(),at:ns()};
        c.txs.push(priorGold);memoClear();
        ok(hasJar()&&ckJarGold()===.165,'طلای قبلی مشتری');
        const j=xrNew('buy','gold',{pul:true,cat:'قلک',ay:750,am:4000000,_jarBuy:1});
        ok(!ckJarWeightError(j,xrCalc(j,sv.rate)),'خرید به اندازه موجودی');
        ok(!!ckJarWeightError(j,xrCalc(j,20000000)),'خرید بیش از موجودی');
        sv.xr.push(j);
        ok(!ckJarGold()&&!ckRest()&&!hasJar(),'تسویه کامل پول و طلا');
        ok(!ckJarWeightError({...j,i:1},xrCalc(j,sv.rate)),'ویرایش همان ردیف');
        sv.rate=20000000;ok(!!svErr()?.includes('قلک'),'تغییر نرخ پیش از ثبت نهایی');
        sv.rate=24200000;sv.xr.pop();priorGold.type='gout';memoClear();
        ok(!hasJar(),'مشتری بدهکار طلا');
        ok(settleMethods()==='pos,hav,ghv,dep,off,cash,gx,gd,rg,gp,qgp,amn','پیوستگی روش‌ها بدون تبدیل به قلک');
        priorGold.type='gin';memoClear();
        sv.xr.push(xrNew('out','gold',{w:'.165',ay:750}));
        ok(!hasJar(),'مصرف طلای قبلی در سند جاری');
        sv.xr.pop();c.txs=[];memoClear();
        sv.xr.push(xrNew('in','gold',{w:'.165',ay:750}));
        ok(hasJar(),'طلای دریافت شده در سند جاری');
        sv.pays[0].amount=28200000;sv.xr.pop();
        ok(ckOut()&&hasJar(),'فروش قلک بدون مانده قبلی');
        // v140.3 خواسته صاحب اپ، واریز به حساب مشتری در ابتدای منوی عمومی و ماندهٔ تومانی.
        ok(settleMethods()==='wd,pos,hav,ghv,cust,off,cash,rg,qlk','واریز در ابتدای تسویهٔ پرداخت');
        CK={...CK,unit:'r'};
        ok(settleMethods()==='wd,pos,hav,cust,off,cash,rg,qlk','واریز در ابتدای تسویهٔ تومان');
        CK=priorScope;
        // v140.2 خواسته صاحب اپ، پولی کردن قلک از خود مانده طلا حتی با مانده نقدی صفر.
        const hasCashJar=()=>{box.innerHTML=ckHTML();return !!box.querySelector('[data-m=qgp]')};
        ok(!hasCashJar(),'طلای صفر');
        sv.pays[0].amount=24200000;sv.xr.push(xrNew('in','gold',{w:'.165',ay:750}));
        ok(ckRest()===0&&hasCashJar()&&!hasJar(),'پولی کردن قلک مستقل از تومان');
        CK.tg='p';ok(!hasCashJar(),'مانده قبلی صفر');
        CK.tg='d';ok(hasCashJar(),'مانده طلای سند');
        c.txs=[{...priorGold,type:'gout',weight:.065}];memoClear();
        ok(ckJarCashWeight(ckGold())===.1,'مانده خالص پس از کسر بدهی قبلی');
        c.txs[0].weight=.165;memoClear();ok(!hasCashJar(),'طلای مصرف شده');
        CK.tg='f';c.txs[0].weight=.33;memoClear();ok(hasCashJar()&&ckGold()===.165,'پولی کردن بدهی طلا');
      }finally{sv=prior.sv;CK=prior.CK;custs.length=nc;memoClear()}
  });
  if(!STYLES)await page.evaluate(()=>{
    const saved={sv,CK,GAL},nc=custs.length,ne=entries.length;
    try{
      const D=todayISO(),at=ns();
      const p={m:'dep',amount:2090000000,entId:902,stlId:84,entName:'مقصد آزمایشی'};
      const t={id:901,no:4098,type:'inv',total:2250000000,ge:90.398,pays:[p,{m:'cash',amount:50000000}],items:[],xr:[],date:D,at};
      const c={id:937,cno:937,name:'مشتری آزمایشی با نام خانوادگی طولانی',grp:'مشتری',txs:[t],lastAt:at};
      const z={id:84,name:c.name,cuId:c.id,st:'wait',date:D,amount:p.amount,byInv:{cu:c.id,tx:t.id}};
      const e={id:902,name:'مقصد آزمایشی',amount:2497000000,code:'4095',card:'',iban:'',bank:'',title:'',payDate:D,entryDate:D,settles:[z],createdBy:who(),updatedBy:who(),updatedAt:at};
      custs.push(c);entries.push(e);memoClear();
      const ok=(v,k)=>{if(!v)throw Error('partial payment '+k)};
      const box=document.createElement('div'),html=()=>{
        box.innerHTML=entPay(validated().find(x=>x.id===e.id));
        // v133.3 خواسته صاحب اپ، ویرایش، تأیید و تخصیص دوباره نباید کادر مانده را زیر ردیف برگرداند.
        ok(!box.querySelector('.py7r .pyRest,.py7r.withRest,.py7r [data-act=pyNext]'),'no inline balance');
        const rest=document.createElement('div');rest.innerHTML=pyInvoiceRest(e,z);
        return rest.querySelector('.pyRest')
      };
      c.txs.push({id:951,type:'sell',amount:7500000,date:D});
      // v133.3 خواسته صاحب اپ، در جزئیات رسید، فقط در صورت تغییر مبلغ ماندهٔ تخصیص داریم.
      const icon=k=>{const el=document.createElement('span');el.innerHTML=ic(k);return el.firstElementChild.isEqualNode(box.querySelector('[data-act=galSt] svg'))};
      ok(!html()&&icon('plus'),'new transfer');
      z.imgs=['first','second','third'];
      ok(!html()&&icon('cam'),'photos alone');
      const originalRow=box.querySelector('.py7r').outerHTML;
      // v132.7 خواسته صاحب اپ، ماندهٔ تخصیص هرگز از جمع سند یا مشتری حدس زده نمی‌شود.
      z.edAt=at;
      ok(!html(),'unknown historical allocation');
      p.allocBase=z.allocBase=2200000000;
      const before=JSON.stringify([e,c]),row=html();
      // v133.3 خواسته صاحب اپ، ظاهر دقیقاً همان نسخهٔ قبل از ویرایش است و کار اضافی پشت کشیدن قرار دارد.
      const nextBtn=box.querySelector('.swa.r [data-act=pyNext]');
      ok(box.querySelector('.py7r').outerHTML===originalRow&&box.querySelector('.py7r .tx small').textContent.includes(toFa(t.no)),'unchanged row with invoice');
      ok(nextBtn&&pyNextGet(nextBtn.dataset)?.amount===110000000&&box.querySelector('.py7c em')?.textContent===toFa(3),'swipe allocation and receipt');
      ok(box.querySelector('.swa.l [data-act=stlAmtEd]')&&box.querySelector('.swa.l [data-act=stlDelI]'),'edit and delete retained');
      ok(row?.textContent.includes(fmt(110000000))&&row.textContent.includes(toFa(t.no)),'invoice amount');
      ok(box.querySelector('.py7r.b .py7v')?.textContent.includes(fmt(407000000)),'bank share');
      GAL={k:'st',eid:e.id,sid:z.id};
      box.innerHTML=galHTML();
      ok(box.querySelector('.pyRest b')?.textContent===row.querySelector('b').textContent,'gallery balance');
      ok(JSON.stringify([e,c])===before,'gallery mutated payment');
      z.st='ok';z.imgs=[];ok(html()?.textContent.includes(fmt(110000000))&&icon('plus'),'approval counted twice');
      t.pays.push({m:'cash',amount:110000000});ok(html()?.textContent.includes(fmt(110000000)),'unrelated cash');t.pays.pop();
      t.gc={r:40000000};ok(html()?.textContent.includes(fmt(110000000)),'unrelated conversion');delete t.gc;
      const cash=t.pays.pop();t.total=1210887842;p.amount=z.amount=p.allocBase=z.allocBase=1150000000;
      ok(txD(t).r===-60887842&&html()?.querySelector('b').textContent.startsWith(fmt(0))&&!box.querySelector('[data-act=pyNext]'),'sale remainder excluded');
      z.amount=p.amount=1050000000;
      ok(html()?.textContent.includes(fmt(100000000))&&!box.textContent.includes(fmt(160887842)),'only changed share');
      const ref={e:e.id,sid:z.id},payment={m:'hav',amount:70000000,allocFrom:ref,bk:1,cuName:'بانک نمونه'};
      const child={id:952,type:'inv',no:4099,at,date:D,total:0,pays:[payment]};
      c.txs.push(child);
      ok(html()?.textContent.includes(fmt(30000000))&&box.querySelector('.py7l > .pyDest .py7b')?.textContent.includes(fmt(70000000)),'partial separate document');
      ok(pyAllocationError(c,[{...payment,amount:30000001}])&&!pyAllocationError(c,[{...payment,amount:30000000}]),'child limit');
      ok(pyAllocationError(c,[{...p,amount:1080000001}],t.id)&&!pyAllocationError(c,[{...p,amount:1080000000}],t.id),'source limit');
      ok(pyEditMax(e,z,pyEditLink(e,z))===1080000000,'edit cap');
      const third={...child,id:953,no:4100,pays:[{m:'dep',entId:903,amount:30000000,allocFrom:ref}]};
      c.txs.push(third);
      // v132.8 خواسته صاحب اپ، هر مقصد کنار پرداخت اول، بدون تکرار ماندهٔ صفر یا مبلغ در جمع
      ok(html()?.querySelector('b').textContent.startsWith(fmt(0))&&box.querySelectorAll('.py7l > .pyDest').length===2&&!box.querySelector('[data-act=pyNext],.py7r .py7r,.pyFollow'),'split complete');
      ok(box.querySelector('.pyDest [data-act="pyDestGal"]')?.dataset.tx===String(child.id)&&box.querySelector('.pyDest.w .py7v')?.textContent.includes(fmt(30000000)),'destination receipt and status');
      ok(box.querySelector('.py7k .k')?.textContent.includes(fmt(1050000000)),'no duplicate total');
      third.del=true;ok(html()?.textContent.includes(fmt(30000000)),'undo second destination');
      child.del=true;ok(html()?.textContent.includes(fmt(100000000)),'undo first destination');
      c.txs.splice(-2);t.pays.push(cash);t.total=2250000000;z.amount=p.amount=2090000000;p.allocBase=z.allocBase=2200000000;
      t.del=true;ok(!html(),'deleted document');delete t.del;
      ok(!pyInvoiceRest(e,{...z,id:12})&&!pyInvoiceRest(e,{...z,byInv:null}),'wrong link');
      c.grp='بانک';ok(!pyInvoiceRest(e,z),'bank');c.grp='مشتری';c.txs.pop();
      sv=svBlank(c.id);sv.rate=24891000;sv.edit={tx:t.id,no:t.no};
      sv.xr=[xrNew('sell','gold',{w:'90.398',am:t.total,ay:750,pul:true})];
      sv.pays=t.pays.slice();CK={tg:'f',m:''};GAL=null;
      sheet(ckHTML());
      // v138.0 خواسته صاحب اپ، حذف فقط با آیکون، متن راهنما برای صفحه‌خوان
      for(const edit of [sv.edit,null]){
        const original=sv.edit;
        sv.edit=edit;box.innerHTML=ckHTML();sv.edit=original;
        const del=box.querySelector('.ckw [data-act="ckDiscard"]');
        ok(del?.querySelector('svg')&&!del.textContent.trim()&&del.getAttribute('aria-label')===(edit?'لغو ویرایش این سند':'دور انداختن پیش‌نویس'),'checkout discard icon')
      }
      const tiles=[...$('sheet').querySelectorAll('.cko3 .ckti')];
      ok(tiles.length>=8&&ckRest()===110000000,'checkout');
      // v140.3 خواسته صاحب اپ، پنجرهٔ تسویه در گوشی از بالاترین نقطهٔ امن باز شود.
      if(innerWidth<=560){
        const probe=document.createElement('div');
        probe.style.height='calc(100dvh - env(safe-area-inset-top,0px))';
        document.body.append(probe);
        const available=probe.offsetHeight;probe.remove();
        ok(Math.abs($('sheet').offsetHeight-available)<=1,'ارتفاع پنجرهٔ تسویه در گوشی');
      }
      const grid=tiles[0].parentNode;
      ok(getComputedStyle(grid).gridTemplateColumns.split(' ').length===2&&tiles.every(t=>getComputedStyle(t).flexDirection==='row'),'دو ستون و آیکون کنار نام روش');
      ok(grid.scrollHeight<=grid.clientHeight+1&&grid.scrollWidth<=grid.clientWidth+1,'fixed settlement grid');
      for(const t of tiles){
        ok(t.offsetHeight>=44,'touch size');
        for(const u of tiles)if(t!==u)ok(Math.abs(t.offsetLeft-u.offsetLeft)>=t.offsetWidth+5||Math.abs(t.offsetTop-u.offsetTop)>=t.offsetHeight+5,'overlap');
      }
      // v131.9 خواسته صاحب اپ، فقط ماندهٔ همین سند به مقصد دیگر
      const next={e:e.id,sid:z.id,tx:t.id,amount:110000000};
      const dest={...e,id:903,name:'مقصد دوم',amount:135000000,settles:[]};
      entries.push(dest);memoClear();
      sv=svBlank(c.id);CK={m:'dep',tg:'d',next,sel:{k:'dep',id:dest.id}};
      const keep=JSON.stringify([e,c,dest]);
      ok(pyNextGet(next)&&!pyNextGet({...next,amount:1}),'stale amount');
      ok(!pyNextCheck(next.amount)&&pyNextCheck(next.amount+1),'limit');
      box.innerHTML=ckList();
      ok(!box.querySelector('[data-id="902"]')&&box.querySelector('[data-id="903"]'),'destinations');
      CK.sel.id=e.id;ok(pyNextCheck(1),'same entry');
      ok(JSON.stringify([e,c,dest])===keep,'selection mutated invoice');
    }finally{
      closeSheet();custs.splice(nc);entries.splice(ne);sv=saved.sv;CK=saved.CK;GAL=saved.GAL;memoClear()
    }
  });
  // v131.7 خواسته صاحب اپ، ماندهٔ روی کارت و شمارندهٔ فیلتر یکی باشند. واریز فروشنده دوباره باز نشود.
  if(!STYLES)await page.evaluate(()=>{
    const saved={F:cuF,q:cuQ,dt:cuDt,me:ME,g:GACM},accounts=custs.splice(0),payments=entries.splice(0);
    try{
      const D=todayISO(),at=ns();
      const add=(id,name,r,g,pays=[],grp='مشتری',extra={})=>{
        const t={id:10000+id,no:3000+id,type:'inv',total:-r,ge:g,pays,items:[],xr:[],date:D,at,...extra};
        const c={id,cno:id,name,grp,txs:[t],lastAt:at};custs.push(c);return c
      };
      const dep=(amount,entId)=>({m:'dep',amount,entId,stlId:84});
      const pending=(id,cu,tx,amount,wd)=>({id,name:'آزمایشی',amount,payDate:D,entryDate:D,wd,settles:[{id:84,cuId:cu,st:'wait',amount,byInv:{cu,tx}}]});
      add(352,'همکار آزمایشی',-229200000,0,[dep(229200000,5001)],'همکار');
      add(1422,'مشتری الف',-2200000000,90.398,[dep(444700000,5002),dep(1755300000,5003)]);
      add(1418,'مشتری ب',-700000000,39.8,[dep(700000000,5004)]);
      add(1413,'مشتری پ',-132000000,0,[dep(132000000,5005)]);
      add(20,'مشتری ت',-25000000,502.004,[],'مشتری (سرمایه)');
      add(1231,'مشتری ث',-10196198,0,[],'');
      add(1414,'مشتری ج',-100000,0);
      add(880,'طلای اول',0,-0.736);
      add(1313,'طلای دوم',0,-6.696);
      const seller=add(1333,'فروشنده آزمایشی',817700000,0,[{m:'cash',amount:-373000000},{m:'wd',amount:-444700000,wk:'wds5002.84',entId:5002,w:1}], 'مشتری',{no:3882});
      entries.push(pending(5001,352,10352,229200000),pending(5002,1422,11422,444700000,{cu:1333,no:3882,amt:444700000}),pending(5003,1422,11422,1755300000),pending(5004,1418,11418,700000000),pending(5005,1413,11413,132000000));
      for(const [id,amount] of [[121,385000000],[133,11400000],[155,100000000]]){
        add(id,'طلبکار آزمایشی '+id,amount,0);
        entries.push({id:id+6000,name:'آزمایشی',amount,payDate:D,entryDate:D,wd:{cu:id,no:id+3000,amt:amount},settles:[{st:'wait',amount,id:91}]})
      }
      add(2003,'تسویه آزمایشی',0,0);
      add(2004,'طلبکار بدون گروه',500000,0,[],'');
      add(2005,'بانک نمونه',-900000000,0,[],'بانک');
      add(2006,'فقط ارز',0,0,[],'مشتری',{xe:{USD:200}});
      memoClear();
      const original=JSON.stringify([custs,entries]),expected={
        rd:[352,1422,1418,1413,20,1231,1414],rc:[121,133,155,2004],gd:[880,1313],gc:[1422,1418,20],wp:[121,133,155],z:[1333,2003]
      };
      expected['']=custs.filter(c=>c.id!==2005).map(c=>c.id);
      expected.bal=expected[''].filter(id=>!expected.z.includes(id));
      const eq=(x,y,n)=>{if(JSON.stringify(x)!==JSON.stringify(y))throw Error(n+' '+JSON.stringify(x)+' != '+JSON.stringify(y))};
      const check=(b,g,ids,q='',dt='')=>{
        cuQ=q;cuDt=dt;cuF={b,g};
        const data=cuFilterData(false),{B}=data,box=document.createElement('div');
        eq(B.map(([c])=>c.id),ids,'filter '+b+' '+g+' '+q);
        box.innerHTML=cuFSheetHTML(data);
        for(const sel of ['[data-b].on em','[data-g].on em'])eq(box.querySelector(sel)?.textContent,fmt(ids.length),'sheet '+sel+' '+g);
        if(!box.querySelector('.cufbar .xgo').textContent.includes(fmt(ids.length)))throw Error('wrong button count');
        return B
      };
      for(const [b] of CUFB){
        const ids=expected[b];check(b,'',ids);
        for(const g of ['مشتری','همکار','-'])check(b,g,ids.filter(id=>(custs.find(c=>c.id===id).grp||'-')===g))
      }
      const B=check('rd','',expected.rd);
      eq(B.reduce((n,[,b])=>n-b.R,0),3296496198,'cash total');
      if(!cuSumHTML(B).includes('data-v="3296496198"'))throw Error('wrong summary');
      eq(dueList('r',false).length,6,'customers');eq(dueList('r',true).length,7,'customers and colleagues');
      eq(dueList('r',true).reduce((s,a)=>s-a.parts.r,0),3296496198,'all');eq(dueList('r',false).reduce((s,a)=>s-a.parts.r,0),3067296198,'only');
      eq([cuBal(seller).R,cuWait(seller).v,wdPend(seller),cuWP.has('1333'),cuWA.has('1333'),pendMap().has('1333')],[0,0,0,false,false,false],'allocated seller');
      check('rd','بانک',[2005]);check('rd','همکار',[352],'۳۵۲');check('rc','',[],'۳۵۲');check('rd','',expected.rd,'',D);check('rd','',[],'',isoAdd(D,-1));
      check('rd','',[1422],'۲٬۲۰۰٬۰۰۰٬۰۰۰');
      check('rd','همکار',[352],'۳۵۲');
      const box=document.createElement('div');
      box.innerHTML=cuListHTML(cuFilterData(false));
      eq(box.querySelectorAll('[data-act=cuOpen][data-id="352"]').length,1,'exact account displayed once');
      check('rc','',[],'۳۳۵۲');
      eq(cuInvHits(cuQ,cuFilterData(false).ids).length,0,'invoice outside balance filter');
      eq(JSON.stringify([custs,entries]),original,'filter mutated accounts');
      ME={...ME,id:798,role:'staff'};GACM={u:ME.id,role:ME.role,v:DVN.m_custs||0,n:custs.length,s:new Set(['همکار'])};
      check('rd','',expected.rd.slice(1));check('rd','',[],'۳۵۲');eq(dueList('r',true).length,6,'hidden group');
      ME=saved.me;GACM=null;
      entries[0].settles[0].st='ok';memoClear();check('rd','',expected.rd.slice(1));check('wp','',expected.wp);
      seller.txs[0].total-=5000000;memoClear();check('rc','',[1333,...expected.rc]);check('wp','',expected.wp);
      eq(cuBal(seller).R,5000000,'only unallocated remainder');
      // v137.6 خواسته صاحب اپ، نمایش ماندهٔ قلک فقط در جستجوی مشتریان، بدون اثر روی سندهای عمومی
      const jar=add(2020,'قلک آزمایشی',-15000000,2.4,[],'قلک');
      jar.qlkCode='001792';jar.phone='09000000175';memoClear();
      eq(groupsList().slice(0,3),['مشتری','همکار','قلک'],'group order');
      check('rd','',expected.rd.slice(1));check('','',expected['']);
      for(const q of ['۲۰۲۰','001792','۰۰۱۷۹۲','٠٠١٧٩٢','قلک آزمایشی','۰۹۰۰۰۰۰۰۱۷۵']){
        check('','',[2020],q);
        const data=cuFilterData(false);box.innerHTML=cuListHTML(data);
        const item=box.querySelector('[data-act=cuOpen][data-id="2020"]');
        if(!item||!item.textContent.includes('۰۰۱۷۹۲')||!item.textContent.includes('۲۰۲۰')||
            !item.querySelector('.cbn[data-v="2.4"]')||!item.querySelector('.cbn[data-v="15000000"]')||box.querySelector('.cusum')||data.ids.has(2020))
          throw Error('jar identity or balance '+q)
      }
      box.innerHTML=svCuRows([jar],pendMap());
      if(!box.querySelector('[data-act=svCu]')||!box.textContent.includes('۰۰۱۷۹۲')||box.querySelector('.c6v,.c6z'))throw Error('jar in document search');
      check('rd','',[],'۰۰۱۷۹۲');check('','',[],'۱۵۰۰۰۰۰۰');check('','',[],'۵۰۲۰');
      ME={...ME,id:798,role:'staff'};GACM={u:ME.id,role:ME.role,v:DVN.m_custs||0,n:custs.length,s:new Set(['قلک'])};
      check('','',[],'۰۰۱۷۹۲');ME=saved.me;GACM=null;
      eq(cuJarCode({...jar,grp:'ذوب'}),'','no other group code');
      eq(cuLastDoc()[0].id,2006,'general last invoice');
      check('rd','قلک',[2020]);
      eq(cuLastDoc()[0].id,2020,'savings last invoice');
      box.innerHTML=cuListHTML();
      // v138.5 خواسته صاحب اپ، نمایش مانده در خود گروه قلک حتی با جستجوی خالی
      if(!box.querySelector('[data-id="2020"] .cbn[data-v="2.4"]')||!box.querySelector('.cusum [data-v="15000000"]'))throw Error('jar balance inside group without search');
      check('','قلک',[2020],'۰۰۱۷۹۲');box.innerHTML=cuListHTML();
      if(!box.querySelector('[data-id="2020"] .cbn[data-v="2.4"]')||!box.querySelector('.cusum [data-v="15000000"]'))throw Error('jar balance with search');
      const prev={CUF,cuT,cuEd};
      try{
        box.innerHTML=cuFormHTML(jar);
        if(box.querySelector('#cuQlk')?.inputMode!=='numeric'||toEn(box.querySelector('#cuQlk').value)!=='001792')throw Error('jar keyboard')
      }finally{({CUF,cuT,cuEd}=prev)}
    }finally{
      custs.splice(0,custs.length,...accounts);entries.splice(0,entries.length,...payments);
      cuF=saved.F;cuQ=saved.q;cuDt=saved.dt;ME=saved.me;GACM=saved.g;memoClear();cuWPRe()
    }
  });
  // v131.4 خواسته صاحب اپ، دو شعبه هم‌نام و جزئیات مستقل از انتخاب مقصد
  if(!STYLES)await page.evaluate(async()=>{
    const oldCK=CK,oldSv=sv,start=custs.length,count=sources.length;
    try{
      const body='012010'.padEnd(22,'0'),iban='IR'+String(98-Number(BigInt(body+'182700')%97n)).padStart(2,'0')+body;
      const card=Array.from('0123456789',d=>'610433000000000'+d).find(luhn);
      const bank={id:90001,grp:'بانک',name:'بانک ملت تست',txs:[],srcId:90003,bk:{iban,holder:'نمونه',acct:'001234567890'}};
      const other={...bank,id:90002,srcId:null,bk:null};
      const source={id:90003,bank:'ملت',card,iban};
      sources.push(source);custs.push(bank,other);memoClear();
      sv=svBlank(0);CK={m:'hav',amount:1234,tn:'0700',srcId:other.id};const before=JSON.stringify(CK);
      if(Object.keys(shopBankDetails(other).fields).length)throw Error('bank details leaked by name');
      const detail=shopBankDetails(bank);
      if(detail.conflict||detail.fields.card!==card||detail.fields.acct!=='001234567890'||Object.values(detail.invalid).some(Boolean))throw Error('linked bank fields');
      ACT.shopInfo({id:bank.id});
      const box=$('shopDetails');
      if(!box||box.querySelectorAll('[data-copy-field]').length!==4||!box.textContent.includes(bank.bk.acct))throw Error('shop dialog');
      // v132.5 خواسته صاحب اپ، بازخورد فقط روی آخرین کپی موفق و حفظ صفر ابتدای شماره
      const prior=Object.getOwnPropertyDescriptor(navigator,'clipboard'),writes=[];
      try{
        Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{writes.push(v);if(writes.length===3)throw Error('denied')}}});
        const copy=async key=>{box.querySelector('[data-copy-field="'+key+'"]').click();await Promise.resolve()};
        await copy('acct');await copy('iban');
        if(writes[0]!==bank.bk.acct||writes[1]!==iban||box.querySelectorAll('.copied').length!==1||!box.querySelector('.copied .cpdone[data-copy-field=iban]'))throw Error('shop copy state');
        await copy('card');
        if(box.querySelector('.copied,.cpdone')||!box.querySelector('output').textContent.includes('نگه'))throw Error('shop copy refused');
        window.getSelection().removeAllRanges()
      }finally{if(prior)Object.defineProperty(navigator,'clipboard',prior);else delete navigator.clipboard}
      await new Promise(resolve=>{box.addEventListener('close',resolve,{once:true});box.querySelector('.shopClose').click()});
      if(JSON.stringify(CK)!==before)throw Error('bank preview changed transfer');
      source.iban='IR00'+body;
      if(!shopBankDetails(bank).conflict||!shopBankDetails({...bank,bk:null}).invalid.iban)throw Error('unsafe bank fields');
      CK.m='cash';if(shopBankLookup(bank.id))throw Error('wrong payment mode');
      CK.m='pos';bank.del=1;if(shopBankLookup(bank.id))throw Error('deleted bank');
    }finally{$('shopDetails')?.close();custs.splice(start);sources.splice(count);CK=oldCK;sv=oldSv;memoClear()}
  });
  // v131.3 تأیید تقویم با تیک سند، انصراف بدون دستکاری ورودی
  if(!STYLES)await page.evaluate(async()=>{
    const field=document.createElement('input');field.value='۱۳۷۵/۰۶/۱۵';
    const open=()=>{cuBirthPicker(field);return $('birthWheel')};
    const tap=(box,cls)=>new Promise(resolve=>{
      box.addEventListener('close',resolve,{once:true});box.querySelector(cls).click()
    });
    let box=open();const btn=box.querySelector('.birthOK.sthok'),rect=btn.getBoundingClientRect();
    if(!btn.getAttribute('aria-label')||btn.textContent.trim()||!btn.querySelector('path.ck')||Math.min(rect.width,rect.height)<44)throw Error('birthday confirm icon');
    box.querySelectorAll('.birthRoll')[2].children[15].click();
    await tap(box,'.birthX');
    if(field.value!=='۱۳۷۵/۰۶/۱۵')throw Error('birthday cancel');
    box=open();box.querySelectorAll('.birthRoll')[2].children[15].click();
    await tap(box,'.birthOK');
    if(field.value!=='۱۳۷۵/۰۶/۱۶')throw Error('birthday confirm');
    await tap(open(),'.birthClear');
    if(field.value)throw Error('birthday clear');
  });
  // v131.2 خواسته صاحب اپ، اجرت هر عدد، مانده دوگانه و حفظ مبلغ سند قبلی
  if(!STYLES)await page.evaluate(()=>{
    const keep=sv,start=custs.length,ok=(v,k)=>{if(!v)throw Error('counted fee '+k)};
    try{
      const c={id:'fee142',grp:'همکار',name:'آزمایشی',txs:[]},cat='دستبند چرم';
      custs.push(c);sv=svBlank(c.id);sv.rate=24544000;
      const x=xrNew('in','gold',{cat,w:40.45,ay:750,cnt:380,ajP:9,ajT:400});
      const C=xrCalc(x,sv.rate);
      ok(C.amount===152000&&C.ajg===3.641&&C.e===44.091,'receipt');
      ok(xrCalc({...x,ajT:400000},0).amount===152000000,'large fee');
      ok(xrCalc({...x,t:'out'},0).e===-44.091,'out');
      ok(xrCalc({...x,ay:735},0).q0===39.641,'purity');
      const o={...x,...ajFields(x)};delete o.ajEach;sv.xr=[o];
      ok(!svMoneyError()&&svTot().rest===-152000,'receipt balance');
      const {t}=svDraftTx();t.id=142;c.txs.push(t);
      ok(txD(t).r===152000&&txD(t).g===44.091,'customer balance');
      const sum=1082321504,det=xrDet(t.xr[0],{...C,q:undefined},t.rate);
      ok(xrCost(t.xr[0],t.xr[0],t.rate).sum===sum&&det.includes(fmt(sum))&&det.includes('تمام‌شده هر عدد')&&rpPctL(t).includes(fmt(152000)),'cost');
      ok(!xrCost(o,C,0).sum,'no rate');
      const print=invDoc(c,t);
      ok(print.includes(fmt(152000))&&print.includes(qFmt(380)+' عدد'),'printed amount and quantity');
      const parsian={...t.xr[0],pz:1,cat:'پارسیان',t:'buy',w:2,n:2,cnt:5,amount:50000000};
      c.txs.push({...t,id:143,xr:[parsian]});
      const fi=rpFeeIn().get('سکه پارسیان');
      ok(fi.w&&fi.l===25000000,'parsian stock in grams');
      c.txs.pop();
      ok(Math.round(rpFeeIn().get(cat).l)===Math.round(sum/40.45),'stock cost per gram');
      sv=invSv(c,t);
      ok(svTot().rest===-152000&&ajEditFields(sv.xr[0]).ajT===400,'reload');
      sv.xr.push({...o,t:'out'});
      ok(!svTot().rest&&!svTot().ge,'opposite rows');
      const old={...o,ajUnit:undefined,ajT:400};
      ok(xrCalc(old,0).amount===400&&ajFields({...old,...ajEditFields(old)}).ajT===400,'old total');
      const a={k:cat,w:2,ay:750,cnt:380,ajP:9,ajT:400,pp:7};
      const sale=qaIt(a),calc=itCalc(sale,1000000,true);
      ok(sale.ajT===152000&&calc.aj===332000&&calc.pr===163240&&calc.tax===49524&&calc.tot===2544764,'sale tax');
      const edit={...sale,...ajEditFields(sale),amT:123456};
      stCountSet(edit)('380');ok(edit.amT===123456,'unchanged manual total');
      stCountSet(edit)('381');ok(!edit.amT&&qaIt(edit).ajT===152400,'recount');
      ok(qaIt({...a,cnt:'',k:'متفرقه'}).ajT===400,'weight only');
      for(const ajEach of [undefined,true,false]){
        const pz={...a,pz:1,k:'سکه پارسیان',ajEach},price=ajEach?152000:400;
        ok(qaIt(pz).ajT===price&&xrCalc(xrNew('in','gold',{...pz,cat:'پارسیان'}),0).amount===price,'parsian');
        ok(qaIt({...pz,...ajEditFields(qaIt(pz))}).ajT===price,'parsian edit');
        // v132.2 خواسته صاحب اپ، سود ثابت و اجرت هر کدام تیک جدا دارند
        for(const ppEach of [false,true]){
          const form={...pz,ppEach,ppT:400},it=qaIt(form),sum=ppEach?152000:400;
          const cc=itCalc(it,1000000,true),base=itCalc(qaIt(pz),1000000,true);
          ok(it.ppT===sum&&cc.aj===base.aj&&cc.pr===base.pr+sum&&cc.tax===Math.round((cc.pr+cc.aj)*.1),'profit & tax');
          const reopen={...pz,...ppEditFields(it)};
          ok(+reopen.ppT===400&&reopen.ppEach===ppEach&&qaIt(reopen).ppT===sum,'profit edit');
        }
      }
      const piece={...a,ajT:0,ppEach:true,ppT:400,lf:'ppT'};
      sv.rate=1000000;sv.tax=false;
      const amt=itCalc(qaIt(piece),sv.rate,false).tot;
      stItAm(piece).set(amt+3800);
      ok(+piece.ppT===410&&qaIt(piece).ppT===155800,'manual per piece');
      stCountSet(piece)('381');
      ok(!piece.amT&&qaIt(piece).ppT===156210,'profit recount');
      ok(ajInputError({...piece,cnt:''})&&ajInputError({...piece,ppT:Number.MAX_SAFE_INTEGER}),'profit validation');
      sv.items=[{...qaIt(piece),cnt:37}];ok(svMoneyError(),'stale profit total');
      for(const cnt of [0.5,-1,Number.MAX_SAFE_INTEGER])ok(ajInputError({...a,cnt}),'unsafe');
      sv.items=[{...sale,cnt:37}];ok(svMoneyError(),'stale total');
    }finally{custs.splice(start);sv=keep;memoClear()}
  });
  // v131.1 خواسته صاحب اپ: گروه مشتری، تاریخ دقیق، سند مختلط و کلید گزارش شخصی
  if(!STYLES)await page.evaluate(()=>{
    const today=todayISO(),later=isoAdd(today,2),start=custs.length,at=ns(),me=ME;
    try{
      for(const [i,day] of [today,today,later,'',today].entries()){
        const t={id:100+i,type:'inv',no:100+i,ge:1.75,date:today,at,total:250,items:[{tot:450}],xr:[{t:'buy',a:'gold',amount:150}],disc:50,pays:[]};
        const c={id:'follow'+i,name:'آزمایشی '+i,grp:i===4?'همکار':'مشتری',txs:[t]};
        if(day){c.collectBy={day,orig:{r:at}};c.goldPickup={day,tx:t.id}}
        custs.push(c)
      }
      memoClear();
      const test=a=>String(a.c.id).startsWith('follow');
      for(const rows of [pickupList().filter(test),dueList('r').filter(test)]){
        if(rows.length!==4||rows[3].kind!=='none'||rows[2].day!==later||rows.some(a=>a.c.grp==='همکار'))throw Error('customer dates');
        if((followByDay(rows,()=>'', '').match(/fday followHead/g)||[]).length!==3)throw Error('date sections');
        followDay=today;if(rows.filter(a=>followMatch(a,'all')).length!==2)throw Error('exact date');followDay=''
      }
      if(homeDeadlines().some(a=>test(a)&&a.c.grp==='همکار'))throw Error('colleague alert');
      // v131.9 خواسته صاحب اپ، تفکیک داخل فهرست و تگ زیر نام
      // v140.2 خواسته صاحب اپ، گروه واقعی در طلب و حفظ قواعد تحویل.
      const prior=[followGroup,dueAsset,dueGroupKey,dueByGroup,RPT.q];RPT.q='';
      try{
        dueAsset='r';
        for(const [g,n] of [['customer',4],['peer',1],['all',5]]){
          followGroup=g;dueGroupKey=g==='all'?'':g==='peer'?'همکار':'مشتری';
          for(const k of ['pickup','dues']){
            const rows=followRows(k).filter(test);
            if(rows.length!==n||rows.some(a=>g!=='all'&&(a.c.grp==='همکار')!==(g==='peer')))throw Error('balance group '+g+' '+k);
            const el=document.createElement('div');el.innerHTML=RPF[k]();
            for(const a of rows){
              const tag=el.querySelector('[data-id="'+a.c.id+'"] .rpt small .followTag');
              if(tag?.textContent!==a.c.grp)throw Error('balance tag '+k)
            }
          }
        }
        const sample=custs[start],orig=sample.grp;
        sample.grp='قلک';sample.qlkCode='01461';dueGroupKey='قلک';dueByGroup=true;
        const el=document.createElement('div');el.innerHTML=RPF.dues();
        if(followRows('dues').filter(test).length!==1||!el.querySelector('[data-id="follow0"] .followTag')?.innerText.includes('قلک')||!el.querySelector('.dueGH'))throw Error('jar in balances');
        sample.grp=orig;delete sample.qlkCode
      }finally{[followGroup,dueAsset,dueGroupKey,dueByGroup,RPT.q]=prior}
      const mixed={...custs[start],txs:[{...custs[start].txs[0],ge:-1}]};
      if(dueInfo(mixed,{R:-250,G:-1},false,'g').day)throw Error('cash date applied to gold');
      const trade=myTradeRows(today,new Set([JSON.stringify(['follow0','100'])]));
      if(trade.length!==1||trade[0].s!==400||trade[0].b!==150)throw Error('personal trade totals');
      const report=myTradeHTML({rows:trade,day:today,tab:''});
      if(!report.includes('tradeIcon trade-both')||(report.match(/data-act="tradeDoc"/g)||[]).length!==1)throw Error('mixed trade badge');
      for(const tab of ['b','s'])if(!myTradeHTML({rows:trade,day:today,tab}).includes('tradeIcon trade-'+tab))throw Error('trade badge '+tab);
      ME={...me,role:'staff',perms:['debt','v2','v3','v4']};
      if(!myTradeAllowed()||!myTradeActions().includes('data-act="myTrade"'))throw Error('own report without general reports');
      ME.perms.push('x:myTrade');
      if(myTradeAllowed()||myTradeActions().includes('data-act="myTrade"'))throw Error('hidden trade report');
    }finally{custs.splice(start);ME=me;followDay='';memoClear()}
  });
  // v134.9 خواسته صاحب اپ، سند ثبت‌شده یا حذف‌شده با پیش‌نویس باز گوشی دوباره ثبت نشود.
  if(!STYLES)await page.evaluate(()=>{
    const saved=sv,prior=custs,local=draftLS.get('m_svd',null),parked=svtL();
    const c={id:91101,name:'حساب آزمایشی',grp:'مشتری',txs:[]};
    try{
      custs=[c];memoClear();sv=svBlank(c.id);sv.rate=25000000;sv.mz=mzOf(sv.rate);svFix();
      sv.xr.push(xrNew('sell','gold',{pul:true,w:15,ay:750,cat:'پولی',amT:375000000}));
      sv.pickPlan={cu:c.id,day:isoAdd(todayISO(),4),weight:15,prior:undefined};
      svKeep();
      const draft=draftLS.get('m_svd',null),t=svDraftTx().t;
      Object.assign(t,{type:'inv',draft:false,id:91102,draftKey:draft.tk,at:ns()});
      delete t.delivery;
      c.txs.push(t);memoClear();
      const sameAmount=structuredClone(draft);
      sameAmount.tk=svtKey();sameAmount.xr[0].pat='2026-01-03T03:04:05.125Z';
      const other={...draft,cuId:91103};
      svtSet([draft,sameAmount,other]);
      svReconcile();
      if(sv||draftLS.get('m_svd',null)||svtCount()!==2||svtL()[0].tk!==sameAmount.tk||svtL()[1].cuId!==other.cuId)throw Error('wrong open draft after posting');
      if(!svDraftLinked(draft,t)||svDraftLinked(sameAmount,t)||svDraftLinked({...draft,edit:{tx:t.id}},t))throw Error('draft identity');
      delete t.draftKey;t.del=true;memoClear();
      const edit={...draft,tk:svtKey(),edit:{tx:t.id}};
      svtSet([edit,sameAmount]);draftLS.set('m_svd',draft);
      svReconcile();
      if(svDraft(c)||svtCount()!==1||svtL()[0].tk!==sameAmount.tk||cuBal(c).G||c.txs.length!==1)throw Error('old deleted invoice reappeared');
      const noStamp=structuredClone(draft);delete noStamp.xr[0].pat;
      if(svDraftLinked(noStamp,t))throw Error('amount match erased an unrelated draft');
      sv=sameAmount;draftLS.set('m_svd',sv);KV.hold.m_svd=JSON.stringify(sv);
      svDiscardLocal(sv);
      if(sv||draftLS.get('m_svd',null)||svtCount()||KV.hold.m_svd)throw Error('pending write restored discarded draft');
      const box=document.createElement('div');
      sv=sameAmount;box.innerHTML=pickupTools({draft:sv,has:true,linked:t.id,dismissed:true});
      // v138.0 خواسته صاحب اپ، دکمهٔ حذف پیش‌نویس در موعد تسویه
      const del=box.querySelector('[data-act="ckDiscard"][data-pickup="1"]');
      if(!del?.getAttribute('aria-label')||del.textContent.trim())throw Error('pickup discard icon');
      // v138.0 خواسته صاحب اپ، ردیف سند بانکی و کشیدن ردیف سند مشتری
      const priorBank=BD;
      try{
        const r={k:'in',a:400000,n:'واریز نمونه'};
        BD={sid:-22,rows:[r],e:{...r,i:0}};
        const editor=document.createElement('div');
        editor.innerHTML=bdQHTML()+bdRowsHTML()+swW('',{del:'svRowDel',data:{k:'xr',i:0}});
        for(const sel of ['.stdel[data-act=bdRowDel]','.swb[data-act=bdRowDel]','.swb[data-act=svRowDel]']){
          const b=editor.querySelector(sel);
          if(!b?.getAttribute('aria-label')||!b.querySelector('svg')||b.textContent.trim()||b.dataset.i!=='0')
            throw Error('row discard icon '+sel)
        }
      }finally{BD=priorBank}
      for(const action of ['pickupRemove','pickupDismiss','ckDiscard']){
        if(!box.querySelector('[data-act="'+action+'"] svg'))throw Error('missing date action icon '+action)
      }
    }finally{
      sv=saved;custs=prior;draftLS.set('m_svd',local);svtSet(parked);memoClear()
    }
  });
  // v134.8 خواسته صاحب اپ، جستجوی شبا در همهٔ بخش‌ها و حفظ وزن واقعی خرید و مبلغ دستی
  if(!STYLES)await page.evaluate(()=>{
    const keep=sv,prior=custs,oldEntries=entries,filters=cuF,query=cuQ,date=cuDt;
    const c={id:88601,grp:'مشتری',name:'آزمایشی الف',txs:[]};
    const b={...c,id:88602,name:'آزمایشی ب',txs:[]},d={...b,id:88603,name:'آزمایشی پ',txs:[]};
    const iban='IR00017'+'0'.repeat(19);
    try{
      custs=[c,b,d];
      entries=[{id:80,wd:{cu:c.id}},{id:81,splitOf:80},{id:82,splitOf:81,iban},
        {id:83,splitOf:80,cuId:b.id,iban},{id:84,cuId:d.id,iban,del:true},
        {id:85,splitOf:86,iban},{id:86,splitOf:85,iban}];
      cuF={g:'',b:''};cuQ='ملي';cuDt='';memoClear();
      const hits=()=>cuFilterData(false).B.map(([cc])=>cc.id).sort().join();
      if(hits()!=='88601,88602')throw Error('split banks '+hits());
      entries=entries.filter(e=>e.id!==82);memoClear();
      if(hits()!=='88602')throw Error('split owner override '+hits());
      sv=svBlank(c.id);sv.rate=25000000;
      const x=xrNew('buy','gold',{w:.15,ay:900,pz:1,cnt:1,cat:'سکه پارسیان'});
      sv.qa={x};const steps=stSteps();
      if(steps.some(z=>z.k==='cost750'))throw Error('فی ۷۵۰ نباید ورودی خرید باشد');
      steps.find(z=>z.k==='amT').set(4680000);sv.qa=null;
      const calc=xrCalc(x,sv.rate),cost=xrGramRates(x,calc,sv.rate);
      if(+x.w!==.15||calc.amount!==4680000||cost.basis!==.18||cost.final!==26000000)throw Error('physical purchase cost '+JSON.stringify(cost));
      const buy={id:91,at:ns(),type:'inv',items:[],xr:[{...x,imgs:['test-photo']}]};
      c.txs.push(buy);memoClear();
      const item={k:'سکه پارسیان',pz:1,cnt:1,ay:900,w:.15},lots=saleLots(item,item.k);
      if(lots.length!==1||lots[0].av!==.15||lots[0].ph[0]!=='test-photo')throw Error('sale lot with photo');
      sv.items=[{...item,stockLot:lots[0].lotKey}];
      if(saleDocumentError()||saleLots(item,item.k).length)throw Error('lot consumed twice');
      buy.del=true;memoClear();
      if(!saleDocumentError())throw Error('missing lot at commit');
      sv.tk='local-test';buy.draftKey=sv.tk;
      if(!svConflict(c))throw Error('duplicate draft');
      sv.edit={tx:buy.id};
      if(!svConflict(c))throw Error('deleted edit became new invoice');
      delete buy.del;memoClear();if(svConflict(c))throw Error('live invoice edit');
      const plan={id:92,type:'inv',at:ns(),ge:15,total:0,items:[],xr:[],pays:[]};
      b.txs.push(plan);b.goldPickup={skip:{tx:plan.id,weight:15}};memoClear();
      if(!pickupInfo(b)?.dismissed||pickupList().some(a=>a.c===b)||cuBal(b).G!==15)throw Error('dismissed delivery changed balance');
      plan.ge=16;memoClear();if(!pickupList().some(a=>a.c===b))throw Error('new balance stayed dismissed')
    }finally{custs=prior;entries=oldEntries;cuF=filters;cuQ=query;cuDt=date;sv=keep;memoClear();cuWPRe()}
  });
  // v134.1 خواسته صاحب اپ، فقط ماندهٔ مثبت در فروش، بدون احتساب دوبارهٔ سند در حال ویرایش
  if(!STYLES)await page.evaluate(()=>{
    const keep=sv, prior=custs;
    const c={id:'stock134',name:'آزمایشی',grp:'مشتری',txs:[{id:101,type:'inv',at:ns(),items:[],
      xr:[{a:'نیم',t:'buy',q:5},{a:'نیم',t:'sell',q:1},{a:'ربع',t:'out',q:2},{a:'USD',t:'in',q:30},
        {a:'gold',t:'buy',w:11,cat:'حلقهٔ نمونه'},{a:'gold',t:'sell',w:11,cat:'حلقهٔ نمونه'},
        {a:'gold',t:'sell',w:4,pul:true,cat:'قلک'}]}]};
    const cfg={sys:'cfg',id:'cfg134',ghide:['پنهان'],gstk:{'پنهان':{w:2},'النگو':{w:12,n:4},'جعبه نمونه':{n:2}},gk:{'جعبه نمونه':'سایر'}};
    try {
      custs=[cfg,c];memoClear();
      sv=svBlank(c.id);sv.qa={...qaBlank(),d:'sell'};
      const value=k=>saleStockList().find(r=>r.k===k)?.v;
      if(value('نیم')!==4||value('USD')!==30||value('النگو')!==12||value('جعبه نمونه')!==2||value('ربع')||value('پنهان')||value('حلقهٔ نمونه')||value('قلک'))throw Error('available stock');
      sv.xr=[{a:'نیم',t:'sell',q:4}];sv.items=[{k:'النگو',w:2.4,cnt:1}];
      if(value('نیم')||value('النگو')!==9.6)throw Error('pending sales');
      sv.qa.x={...sv.xr[0],i:0};
      if(value('نیم')!==4)throw Error('pending row edit');
      sv.qa=qaBlank();sv.edit={tx:101};sv.items=[];sv.xr=c.txs[0].xr.slice();
      if(value('نیم')!==4||value('USD')!==30)throw Error('current invoice counted twice');
      sv.xr.splice(1,1);
      if(value('نیم')!==5)throw Error('undo in draft');
    } finally {sv=keep;custs=prior;memoClear()}
  });
  // v131.0 خواسته صاحب اپ: فی و اجرت دستی، مالیات و مانده پس از ذخیره و باز کردن سند
  if(!STYLES)await page.evaluate(()=>{
    const keep=sv,scan=SCN,c={id:'fee131',name:'آزمایشی',grp:'مشتری',txs:[]},cat='دستبند';
    custs.push(c);
    try{
      sv=svBlank(c.id);sv.rate=24544000;
      const x=xrNew('in','gold',{cat,w:5,ajP:8,fb:8,fs:9,ajT:5000});
      const rateRow=xrNew('buy','gold',{cat:'متفرقه',w:5,ay:735,mzk:'g'});
      const rateField=stMz(rateRow,stBuyF(rateRow)),initial=rateField.get();
      for(const delta of [1,-1,0]){
        rateField.set(initial+delta);
        if(rateField.get()!==initial+delta||xrCalc(rateRow,sv.rate).amount!==5*(initial+delta))throw Error('exact purchase rate');
      }
      const fees=gdFeeSteps(x);
      if(fees.length!==2||fees[0].get()!==8||fees[1].get()!==9)throw Error('explicit fees');
      for(const f of fees)f.set('');
      if('fb' in x||'fs' in x||gdFeeSteps(x).some(f=>f.get()!==''))throw Error('cleared fees returned');
      if(stDecimal(fees[0],'۲۴٬۳۰۰٬۰۰۰')!=='24300000'||stDecimal(fees[1],'۸٫۵')!=='8.5')throw Error('fee input');
      if(xrCalc(x,sv.rate).e!==5.4||xrCalc({...x,t:'out'},sv.rate).e!==-5.4||xrCalc(x,sv.rate).amount!==5000)throw Error('gold receipt');
      for(const tax of [false,true])for(const field of ['ajP','ajT']){
        sv.tax=tax;
        const a={k:cat,w:4.36,ay:750,ajP:10,ajT:125000,lf:field,pp:7};
        for(const v of [1,1300,130000000,130000000,120000000,100000000]){
          stItAm(a).set(v);
          const z=itCalc(qaIt(a),sv.rate,tax);
          if(a.ajP!==10||a.ajT!==125000||z.aj!==10826184||z.tot!==v||z.tax<0||z.gold+z.aj+z.pr+z.tax!==v)throw Error('manual total changed fee or tax');
        }
        stItAm(a).set('');
        if(a.pp!==7||a.amT||a.ajP!==10||a.ajT!==125000)throw Error('clear manual amount');
      }
      sv.tax=true;sv.items=[{k:cat,ay:750,w:1,amT:24544005,pp:7}];svFix();svFix();
      if(svTot().total!==24544005)throw Error('legacy tax rounding');
      SCN={job:'buy',kd:cat,rt:24544001,w:6.88,ay:735,ajP:16,ajT:100};scDefs();SCN.ay=735;
      if(SCN.ajP||SCN.ajT||scCalc().tot!==xrCalc(xrNew('buy','gold',{cat,w:6.88,ay:735}),24544001).amount)throw Error('scale purchase');
      sv.xr=[x,xrNew('buy','امامی',{q:2,pg:70000000,amT:139999999}),xrNew('sell','gold',{w:2,ay:750,cat:'قلک',pul:true,pp:0.5})];
      sv.pays=[{m:'cash',amount:200000},{m:'cash',amount:-50000}];sv.disc=1000;
      const A=svTot(),{t}=svDraftTx();t.id=131;c.txs.push(t);
      if(svMoneyError()||txD(t).r!==-A.rest||txD(t).g!==7.4||A.paid!==150000||A.xs!==49333440||A.xb!==140004999)throw Error('mixed invoice '+JSON.stringify(A)+svMoneyError());
      sv=invSv(c,t);
      if(svMoneyError()||sv.xr[1].pg!==70000000||svTot().rest!==A.rest||svTot().tax!==A.tax)throw Error('invoice edit '+svMoneyError());
      sv.disc=999999999;if(!svMoneyError())throw Error('discount limit');sv.disc=0;
      sv.items[0].ajP=NaN;if(!svMoneyError())throw Error('invalid fee');sv.items[0].ajP=0;
      sv.xr[0].fs=-1;if(!svMoneyError())throw Error('negative fee');
    }finally{custs.splice(custs.indexOf(c),1);sv=keep;SCN=scan}
  });
  // v135.0 خواسته صاحب اپ، جستجوی عکس ابتدا فقط انتخاب عکس دارد و فیلترها با یک لمس باز می‌شوند.
  if(!STYLES)await page.evaluate(()=>{
    const saved=PHS;
    try{
      PHS={f:'a',w:''};
      const root=document.createElement('div');root.innerHTML=phsHTML();
      if(!root.querySelector('[data-phs]')||root.querySelector('#phsW'))throw Error('photo picker');
      Object.assign(PHS,{expand:true,busy:true,qd:{},n:4,m:12});root.innerHTML=phsHTML();
      if(!root.querySelector('#phsW')||!root.querySelector('.phsimg.scan')||root.querySelector('progress')?.value!==4)throw Error('photo search progress')
    }finally{PHS=saved}
  });
  // v130.3 مبلغِ فروش پولی با عبور از وزن گرد شده تغییر نکند.
  if(!STYLES)await page.evaluate(()=>{
    const keep=sv,savedCK=CK,{c,t}=invSample('ab'),iban='IR'+String(98-Number(BigInt('0120000000000000000000182700')%97n)).padStart(2,'0')+'0120000000000000000000';
    const e={id:'iban133',iban,name:'نمونه',amount:1200000};
    entries.push(e);
    try{
      sv=svBlank();sv.rate=24890000;
      const x=xrNew('sell','gold',{w:'60.265',pul:true,am:1500000000,ay:750,cat:'متفرقه'});
      sv.qa={x};const steps=stSteps(),w=steps.find(s=>s.k==='w');
      w.set('60.2650');
      if(xrCalc(x,sv.rate).amount!==1500000000)throw Error('rounded weight overwrote fixed amount');
      w.set('61');if(xrCalc(x,sv.rate).amount!==61*sv.rate)throw Error('intentional edit ignored');
      // v130.9 خواسته صاحب اپ: بازتولید فروش با اجرت قبلی ۱۶٪، بدون تغییر اصل سند
      const old={k:'متفرقه',w:4.36,ay:750,ajP:16,ajT:0,pp:7};
      sv.items.push(old);
      const fresh={...old,ajG:1000,amB:{},fb:9,fs:4};qaNewCharges(fresh);
      if(fresh.ajP||fresh.ajG||fresh.amB||fresh.fb||fresh.fs||qaBlank().ajP||gdFee(old.k)||itCalc(old,24544000,false).tot!==132823095)throw Error('misc sale fee');
      old.ajP=0;old.ajT=240000;
      if(qaBlank().ajT||!gdNoFee('متفرقه‌')||gdNoFee('دستبند'))throw Error('misc fixed fee');
      sv.items.pop();
      // v130.8 خواسته صاحب اپ: متفرقه ۶٫۸۸ گرم با مبلغ دستی، بدون فی تکراری کالا
      const misc=xrNew('buy','gold',{w:'6.88',amT:167000000,ay:750,cat:'متفرقه',fb:24300000});
      sv.qa={x:misc};sv.rate=24300000;
      const calc=xrCalc(misc,sv.rate);
      if(stSteps().some(z=>['fb','fs'].includes(z.k))||calc.amount!==167000000||xrGramRates(misc,calc,sv.rate).final!==24273256)throw Error('misc fee');
      sv.rate=24890000;sv.qa={x};
      if(!cuBirthISO('۱۳۷۵۰۶۱۵')||cuBirthISO('۱۴۰۰/۱۲/۳۰')!==null||cuBirthISO('۲۰۰۰/۰۱/۰۱')!==null)throw Error('birth');
      const p={m:'dep',entId:e.id,entName:e.name,amount:e.amount};
      t.pays=[p];
      if(invDestination(p)!==iban||!invDoc(c,t,{S:{wdi:1}}).includes(iban.replace(/(.{4})(?=.)/g,'$1 ')))throw Error('missing transfer IBAN '+iban);
      if(invDoc(c,t,{S:{wdi:0}}).includes('شبای مقصد'))throw Error('hidden IBAN');
      // v135.0 خواسته صاحب اپ، نام و شماره کامل حواله و جدایی مبلغ از تقسیم بانکی
      const parse=html=>new DOMParser().parseFromString(html,'text/html');
      e.holder='دارنده حساب آزمایشی با نام خانوادگی بلند و چندبخشی';
      p.tn='1234567890123456';p.pat=ns();
      const receipt=parse(invDoc(c,t,{S:{wdi:1,tn:1,paper:'a5'}})),row=receipt.querySelector('.r.hav');
      if(!row||!row.querySelector('.havOwner')?.textContent.includes(e.holder)||row.querySelector('.havMeta .wib')?.textContent.replace(/\s/g,'')!==iban||!row.querySelector('.havTime'))throw Error('transfer metadata');
      CK={m:'dep',sel:{k:'dep',id:e.id}};
      const ac=parse(ckIbRow({d:iban.slice(2)},'')),num=ac.querySelector('.ibvn');
      if(num.dataset.cp!==iban||num.querySelector('.ckDigits').textContent.replace(/\s/g,'')!==iban)throw Error('copy account digits');
      const ch=(field,old,v,alert=1)=>({field,old,new:v,doc:e.id,user:'آزمایش',ts:p.pat,n:10,alert});
      const audit=chgEvs([ch('iban',iban,iban.slice(0,-1)+'8'),ch('amount','2500000','1000000')],0);
      const html=parse(chgCard(audit[0],chgEMap(),{feed:true}));
      if(audit.length!==1||html.querySelectorAll('.cgside').length!==4||html.querySelector('.after .cgib u')?.textContent!=='8'||!html.body.textContent.includes('کاهش '+fmt(1500000)))throw Error('before and after');
      const split=chgEvs([ch('amount','2500000','1000000',0)],0)[0];
      if(!CHFL.sp[1](split)||CHFL.am[1](split)||!chgFieldH(split.L[0]).includes('جمع واریزی ثابت ماند'))throw Error('split or edit');
      const part={id:'part133',splitOf:e.id,iban};entries.push(part);
      try{
        e.iban='IR000';memoClear();
        if(invDestination({m:'wd',entId:e.id,wk:'wd'+part.id})!==iban)throw Error('wrong split destination');
      }finally{entries.pop();memoClear()}
      e.iban='IR000';if(invDestination(p))throw Error('invalid IBAN');
    }finally{CK=savedCK;sv=keep;entries.splice(entries.indexOf(e),1)}
  });
  if (!STYLES) await page.evaluate(async()=>{
    const keep=sv,read=rcvOne;
    try{
      const {c,t}=invSample('ab'),item=t.items[0];
      item.lab='آزمایشگاه نمونه تست';
      const z=nzName(item.lab);
      asyIx().Z.set(z,{T:[{t:'021-0000-0000'}]});
      Object.assign(item,invLabContact(item));asyIx().Z.delete(z);
      if(!invDoc(c,t).includes('021-0000-0000'))throw Error('missing phone');
      item.lab='آزمایشگاه دیگر تست';
      if(invDoc(c,t).includes('021-0000-0000'))throw Error('stale phone');
      sv=svBlank();sv.pays=[{m:'cash',amount:-1000}];
      if(svMoneyError())throw Error('valid payment');
      sv.pays[0].amount=Number.MAX_SAFE_INTEGER+1;if(!svMoneyError())throw Error('overflow');
      sv.pays=[];sv.rate=1000;sv.items=[{w:2,ay:750}];sv.disc=2100;
      if(!svMoneyError())throw Error('discount');
      sv.disc=0;sv.edit={tx:'missing'};if(!svMoneyError())throw Error('stale edit');
      sv=svBlank();const x={m:'pos',amount:0,imgs:['test-photo']};sv.qa={p:x};
      rcvOne=async()=>({t:'fill',a:4000,c:1});
      await prvGo(x,'','test-photo');
      if(x.amount||!$('wrnp'))throw Error('OCR silent fill');
      x.amount=2000;ACT.warnGo();
      if(x.amount!==2000||x.rv)throw Error('stale OCR');
      warnClose(1);
      rcvOne=async()=>({t:'ok',a:2000,c:1});
      await prvGo(x,'','test-photo');
      if(!prvOk(x)||$('wrnp'))throw Error('duplicate confirmation');
      const it={id:'rcv-98',st:'pending',amount:4000,imgs:['first','second']};
      const batch={id:'rcv-98',items:[it]};
      batches.push(batch);entries.push({id:it.id,amount:4000});
      try{
        const part=(k,tn)=>({k,u:'',r:{t:'part',a:2000,ck:{tn,ib:1}}});
        rcvDecide(it.id,[part('first','01234'),part('second','01234')]);
        if(it.st==='ok'||!$('wrnp'))throw Error('repeated receipt');
        warnClose(1);
        rcvDecide(it.id,[part('first','01234'),part('second','01235')]);
        if(it.st!=='ok'||$('wrnp')||!$('toast').classList.contains('show'))throw Error('two receipts');
        rcvUndo();
        if(it.st!=='pending')throw Error('undo receipt');
        const stamp=rcvStamp(rcvQ(it.id));it.amount=5000;
        rcvOk(it.id,{k:'second',stamp,r:{}},[],'man');
        if(it.st==='ok')throw Error('stale bank receipt');
        warnClose(1)
      }finally{batches.pop();entries.pop();saveB()}
      toastHide()
    }finally{sv=keep;rcvOne=read}
  });
  if(!STYLES)await page.evaluate(async()=>{
    const t={id:88,type:'inv',ge:24.77,at:'2026-01-01'},c={id:'pickup-test',grp:'مشتری',txs:[t],goldPickup:{tx:88,day:todayISO(),time:'10:00'}};
    // v130.6 چاپ شرطی پیام، بدون زمان تکی حتی روی سند قدیمی
    const sample=invSample('ab'),printPickup=(delivery,pickMsg)=>invDoc(sample.c,{...sample.t,delivery},{S:{pickMsg}});
    if(!printPickup(c.goldPickup,'').includes('گالری')||printPickup(null,'آزمایش تحویل').includes('آزمایش تحویل')||!printPickup(c.goldPickup,'تحویل ویژه').includes('تحویل ویژه')||pickupText(c.goldPickup).includes(':'))throw Error('delivery note');
    if(!pickupInfo(c)?.p)throw Error('missing pickup');
    if(rpOk('pickup')&&!dueHome().includes('homePickup'))throw Error('missing home delivery list');
    // v130.2 خواسته صاحب اپ: نوبت تسویه و اعتبارسنجی پیش از ثبت
    const oldSv=sv;
    custs.push(c);
    try{
      sv=svBlank(c.id);sv.pays=[{m:'cash',amount:-33000000}];
      const p=sv.pickPlan={cu:c.id,weight:24.77,day:todayISO(),prior:JSON.stringify(c.goldPickup)};
      const draft=svDraftTx().t;
      if(pickupError(c)||!stmtDesc(draft).includes(dates(p.day).fa)||'time' in draft.delivery||pickupInfo(c).kind!=='today'||c.goldPickup.time!=='10:00'||!checkoutPickup(c,24.77).includes('ckDelivery'))throw Error('pickup draft');
      p.day=isoAdd(todayISO(),-1);if(!pickupError(c))throw Error('expired pickup');
      p.day=isoAdd(todayISO(),1);p.weight=1;if(!pickupError(c))throw Error('changed weight');
      p.weight=24.77;p.prior='';if(!pickupError(c))throw Error('concurrent pickup');
      delete sv.pickPlan;if(checkoutPickup(c,0))throw Error('settled pickup');
    }finally{sv=oldSv;custs.splice(custs.indexOf(c),1);memoClear()}
    c.txs.push({type:'gout',weight:4,at:'2026-01-02'});
    if(pickupInfo(c).weight!==20.77)throw Error('partial delivery');
    t.del=true;c.txs.push({...t,id:89,edOf:88,del:false});
    if(!pickupInfo(c).p)throw Error('lost appointment after edit');
    c.txs.push({type:'gout',weight:20.77,at:'2026-01-03'});
    if(pickupInfo(c))throw Error('delivered pickup still active');
    c.txs.push({type:'inv',ge:2,at:'2026-01-04',id:90});
    if(pickupInfo(c).p)throw Error('stale pickup');
    const mirror={id:123},a={m:'cust',wt:1,cuId:2,xfId:122},b={...a,xfId:123};
    if(cwOriginal({pays:[a,b]},mirror,2)!==b)throw Error('wrong pending transfer');
    const f={name:'invoice.pdf',_pb:{PP:[{b:new Uint8Array([0]),w:1,h:1,x:0,y:0,iw:595,ih:397}],PW:210*72/25.4,PH:140*72/25.4,MX:0,MY:0}};
    const pdf=await iosPrintFile(f,1).text();
    if(!pdf.includes('/MediaBox [0 0 419.5276 595.2756]')||!pdf.includes('/CropBox [0 0 419.5276 595.2756]')||!pdf.includes('/Rotate 90'))throw Error('iOS A5');
    const a4={_pb:{...f._pb,PW:297*72/25.4,PH:210*72/25.4}};
    if(iosPrintFile(a4,1)!==a4)throw Error('changed A4');
  });
  if(!STYLES)await page.evaluate(()=>{
    const prev=ME,local=LS.getItem('m_prcal'),printer=LS.getItem('m_prn');
    try{
      ME={...prev,role:'staff',perms:['debt','export']};applyPerms();
      if(['pvAdj','pvaReset','pvaN','prnPick','prnIpGo','prnDel','invSet','ivSave'].some(k=>canAct(k,{})))throw Error('settings permission');
      if(!canAct('pvPrint',{})||!canAct('pvShareP',{}))throw Error('normal print disabled');
      ACT.pvAdj();ACT.prnPick();ACT.pvaReset();prLocSet({i:{v:[120]}});prnSave({h:'test'});
      if(PVA.on||LS.getItem('m_prcal')!==local||LS.getItem('m_prn')!==printer)throw Error('local print settings');
      ME.perms.push('inv');if(!canAct('pvAdj',{})||!canAct('invSetDoc',{}))throw Error('authorized settings');
    }finally{ME=prev;applyPerms()}
  });
  // v129.7 طلب و سررسید به تفکیک دورهٔ باز مانده
  if (!STYLES) await page.evaluate(()=>{
    const c={id:'due-test',grp:'مشتری',txs:[{id:1,type:'sell',amount:100,at:'2026-01-01'}]};
    c.collectBy={day:todayISO(),orig:dueInfo(c,null,true)};
    c.txs.push({id:2,type:'pin',amount:40,at:'2026-01-02'});
    if(dueInfo(c).kind!=='today'||dueInfo(c).parts.r!==-60)throw Error('partial payment');
    c.txs.push({id:3,type:'pin',amount:60,at:'2026-01-03'});
    if(dueInfo(c))throw Error('settled account');
    c.txs.push({id:4,type:'sell',amount:10,at:'2026-01-04'});
    if(dueInfo(c).day)throw Error('old due date');
    c.txs=[{id:5,type:'gout',weight:3.308},{id:6,type:'buy',amount:12}];
    if(dueInfo(c).keys.join()!=='g'||dueInfo(c).parts.g!==-3.308)throw Error('separate gold debt');
  });
  // v129.1 شمارش مستقل ثبت و ویرایش، جایگزینی عکس و پاسخ‌های پل چاپ
  if (!STYLES) await page.evaluate(async () => {
    const t={no:123,xr:[{t:'buy',imgs:['a']}],fvI:['b']};
    const x={type:'cust',summary:'سند خرید ۱۲۳',detail:'حساب آزمایشی',user:'الف',bill:hsBill(t,null)};
    const edit={...x,bill:hsBill({...t,fvI:['c']},t)};
    const flag=hsMeta(x).tags;
    const draft={items:[],xr:[],pays:[]},oldPage=cur;
    try{
      cur='sell';hfObserve(draft,'buy');
      draft.xr.push({t:'buy',a:'gold',w:31,ay:750,note:'excluded'});hfObserve(draft);
      draft.xr[0].w=30;hfObserve(draft);
      draft.xr.pop();
      const trace=hfObserve(draft,null,true);
      if(trace.steps.length!==4||!trace.steps[2][1].includes('ویرایش')||!trace.steps[3][1].includes('حذف')||JSON.stringify(trace).includes('excluded'))throw Error('document replay');
      if(hfObserve(draft,null,true))throw Error('stale steps');
    }finally{cur=oldPage}
    if(!flag.buy||!flag.bill||!flag.photo||flag.doc||x.bill.add!==2)throw Error('invoice classification');
    if(hsMeta(edit).tags.bill||!hsMeta(edit).tags.photo||edit.bill.del!==1||edit.bill.add!==1)throw Error('photo replacement');
    if(!hsMeta({type:'cust',summary:'سند ۱۲۴'}).tags.doc)throw Error('new document');
    if(hsMeta({type:'cust',summary:'پرداخت خودکار از واریزی'}).tags.doc)throw Error('automatic payment');
    const old=window.AndroidBridge;
    try {
      window.AndroidBridge={prnInfo:h=>setTimeout(()=>__prn('info',{ok:true,h}),20)};
      const r=await Promise.all([prnInfoP('one'),prnInfoP('two')]);
      if(r[0].h!=='one'||r[1].h!=='two')throw Error('printer response order');
    } finally {window.AndroidBridge=old}
  });
  // v137.0 خواسته صاحب اپ، کسری تعداد، سکهٔ وزنی، کنترل ورودی و تغییر بین بررسی و ثبت
  if(!STYLES)await page.evaluate(()=>{
    const saved=custs,old=SKX;
    const cfg={sys:'cfg',id:'cfg137',gstk:{},gstkL:[]},day='2026-03-05',at=day+'T10:00:00.000Z';
    const invoice={type:'inv',id:9001,no:9001,date:day,at,items:[],xr:[
      {a:'gold',t:'buy',cat:'سکه',w:1.35,cnt:2},
      {a:'gold',t:'buy',cat:'سکه پارسیان',pz:1,w:1.5,cnt:2},
      {a:'gold',t:'sell',cat:'سکه پارسیان',pz:1,w:.5,cnt:3},
      {a:'gold',t:'in',cat:'النگو',w:2}
    ]},c={id:'a137',name:'نمونه',txs:[invoice]};
    const ok=(v,m)=>{if(!v)throw Error('موجودی ۱۳۷ · '+m)};
    try{
      custs=[cfg,c,{sys:'stockMove',id:'mv137',move:{from:'النگو',w:1,n:0,at,date:day}}];memoClear();SMDC.clear();
      ok(stkAll().find(z=>z.k==='سکه')?.w===1.35&&movRows('سکه')[0].d===1.35,'سکهٔ وزنی');
      ok(smData().R.some(r=>r.t==='سکه'&&r.w===1.35),'وزن در خلاصه');
      const p=stkAll().find(z=>z.k==='سکه پارسیان');
      ok(p.w===1&&p.n===-1&&skMatch(p,'neg')&&!skMatch(p,'pos')&&!skMatch(p,'zero'),'کسری تعداد');
      ok(rpLastMove().get('متفرقه')===day,'تاریخ مقصد');
      for(const s of ['-۲٫۵','۱,۲۵','۱٫۲۳۴۵','۲..۳'])ok(skParse(s,3).error,s);
      ok(skParse('۱٫۵',0).error&&skParse('۲٫۳۵',2).value===2.35,'دقت سکه و ارز');
      ok(skParse('۱٬۲۳۴٫۵۶۷',3).value===1234.567&&skParse('۱،۲۵',3).value===1.25,'ارقام فارسی');
      ACT.stkFix({k:'متفرقه'});ACT.skZero();ok(!cfg.gstkL.length,'صفر بدون ثبت');
      $('skW').value='۰٫۶';ACT.skSave();ok(SKX.review&&!cfg.gstkL.length,'تأیید جدا');
      invoice.xr.push({a:'gold',t:'buy',cat:'متفرقه',w:3});
      ACT.skConfirm();ok(SKX.conflict&&!cfg.gstkL.length,'تداخل');
      ACT.docRules();$('drSearch').value='وزن';drFilter();
      ok(!$('docRules').querySelector('[data-key="weight"]').hidden&&$('docRules').querySelector('[data-key="buy"]').hidden,'جست‌وجوی تنظیمات')
    }finally{closeSheet();custs=saved;SKX=old;memoClear();SMDC.clear()}
  });
  // v128.9 تکه، گردش و مانده خالص آبشده
  if (!STYLES) await page.evaluate(() => {
    const c={id:nid++,name:'آزمایش آبشده',txs:[]};
    const config=cfgRec(1),before=config.gstk,old=sv;
    const day=i=>'2026-03-0'+i,stamp=i=>day(i)+'T10:00:00Z';
    const doc=(i,xr,items=[])=>{const t={id:nid++,no:1000+i,type:'inv',at:stamp(i),date:day(i),items,xr,pays:[]};c.txs.push(t);return t};
    const gold=(t,w,extra)=>({a:'gold',cat:'آبشده',t,w,ay:750,...extra});
    const check=(test,msg)=>{if(!test)throw Error(msg)};
    custs.push(c);
    try {
      // v129.0 وزن ترازو، عیار صحیح و کسر از موجودی
      config.gstk={};
      sv=svBlank(c.id);sv.rate=25500000;
      // v132.6 خواسته صاحب اپ، انتقال با وزن ترازو، مستقل از معادل ۷۵۰ و ماندهٔ مشتری
      doc(1,[gold('in',20,{pid:'M1',ay:748}),gold('in',4,{cat:'متفرقه'})]);
      const row={...qaBlank(),k:'آبشده',ab:1,ay:748,w:'18.7',pc:'M1'};
      memoClear();
      check(!qaIt(row).scrap&&scrapBalance(row)===1.3,'فروش معمولی بدون انتقال');
      row.scrap={whole:20,w:1.3};row.w='18.5';
      check(qaIt(row).scrap.w===1.5,'محاسبه مانده پس از تغییر فروش');
      row.scrap={w:1.3};
      const line=qaIt(row),scrapSale=doc(2,[],[line]);memoClear();
      check(abBase('').find(p=>p.key==='M1').av===.2&&gdStockAll().get('متفرقه').w===5.3,'وزن واقعی و مانده تکه');
      check(gdPieces('متفرقه').P.some(p=>p.av===1.3&&p.tx===scrapSale.id),'پیوند گردش متفرقه با سند');
      check(movRows('متفرقه').some(p=>p.d===1.3&&p.tx===scrapSale.id),'گردش وزن متفرقه');
      check(itCalc(line,sv.rate,false).tot===itCalc({...line,scrap:undefined},sv.rate,false).tot,'انتقال در مبلغ فروش اثر ندارد');
      sv.edit={tx:scrapSale.id};sv.items=[{...line,scrap:{w:1.5}}];
      check(!abDocError(),'ویرایش بدون کسر تکراری');
      sv.items[0].scrap.w=1.501;check(abDocError(),'کنترل سقف تکه در ویرایش');
      scrapSale.del=true;memoClear();
      check(abBase('').find(p=>p.key==='M1').av===20&&gdStockAll().get('متفرقه').w===4,'برگشت در حذف سند');
      c.txs=[];sv=svBlank(c.id);sv.rate=25500000;memoClear();
      const x=xrNew('buy','gold',{cat:'آبشده',w:'31',pid:'T1'});
      sv.qa={x};const steps=stSteps(),ay=steps.find(s=>s.k==='ay');
      check(ay&&!steps.some(s=>s.k==='w75')&&x.ay===750,'وزن معادل نباید ورودی باشد');
      ay.set(760.1);check(!stOk(ay),'رد عیار اعشاری');
      ay.set(1000);check(stOk(ay),'عیار چهاررقمی');
      ay.set(750);const calc=xrCalc(x,sv.rate);
      check(calc.amount===790500000&&calc.n===31&&calc.q===31,'وزن ترازو ۳۱');
      doc(1,[{...x,n:30},gold('in',5,{pid:'T2'}),gold('in',4,{pid:'T3',sh:1}),gold('in',8,{cat:'متفرقه'})]);
      const sold=doc(2,[gold('sell',30),gold('out',2,{cat:'متفرقه'})]);
      doc(3,[],[{k:'آبشده',ab:1,pc:'T1',w:2}]);memoClear();
      const left=k=>abBase('').find(p=>p.key===k).av;
      check(left('T1')===0&&left('T2')===4&&left('T3')===4&&abLedger().net[0]===4,'اولویت تکه قطعی و تفکیک شرطی');
      check(abStkHTML('آبشده').includes('تخمینی')&&gdPieces('متفرقه').P[0].av===6,'گردش کالا');
      // v130.1 سوابق قبل از صفر کردن وارد انبار و انتخاب فروش نمی‌شوند.
      config.gstk={"آبشده":{at:stamp(3),w:0},"متفرقه":{at:stamp(3),w:0}};memoClear();
      check(skHistory("آبشده").length===2&&!abBase("").some(p=>!p.sh)&&skHistory("متفرقه").length===1&&!gdPieces("متفرقه").P.length,"تفکیک سوابق از انبار");
      doc(4,[gold("buy",2,{pid:"new"})]);memoClear();
      check(skHistory("آبشده").length===2&&abLedger().net[0]===2&&abStkHTML("آبشده").includes("sqarchive"),"خرید پس از صفر کردن");
      c.txs.pop();config.gstk={};memoClear();
      check(smAbAy(4,day(3)).estimated,'گزارش تاریخی خروج بی‌نشان');
      sv.xr=[gold('out',1,{pc:'T2',ay:775})];check(abDocError(),'عیار نامنطبق با تکه');
      sv.xr=[gold('out',1,{ay:760.1})];check(abDocError(),'رد ذخیره عیار اعشاری');
      sv.xr=[];
      sold.xr[0].w=10;memoClear();check(left('T1')===19,'ویرایش فروش');
      sold.del=true;memoClear();check(left('T1')===29,'حذف فروش');
      c.txs=[];memoClear();
      config.gstk={'آبشده':{at:stamp(1),w:0},[STK_SH]:{at:stamp(1),w:0}};
      doc(2,[],[{ab:1,k:'آبشده',w:7.76}]);
      const buy=doc(3,[gold('buy',10,{pid:'P1',ang:'112',lab:'الف'}),gold('in',5,{pid:'P2',sh:1})]);
      memoClear();
      check(abBase('').find(p=>p.key==='P1').av===10&&gdStockAll().get('آبشده').w===2.24,'خروج پیش از خرید');
      check(abStkHTML('آبشده').includes('data-tx="'+buy.id+'"')&&abStkHTML(STK_SH).includes('شرطی'),'باز کردن سند');
      const sale=doc(4,[gold('out',2,{pc:'P1'})]);
      doc(5,[],[{ab:1,k:'آبشده',w:1.75,ang:'۱۱۲',lab:'الف'}]);
      doc(6,[gold('sell',4,{pul:true})]);
      memoClear();
      check(abBase('').find(p=>p.key==='P1').av===6.25,'خروج با شناسه و انگ یکتا');
      check(abBase(sale.id).find(p=>p.key==='P1').av===8.25,'ویرایش خروج');
      sv=svBlank(c.id);sv.xr=[gold('out',4,{pc:'P1'}),gold('out',2.251,{pc:'P1'})];
      check(abDocError(),'برداشت اضافه در دو ردیف');
      sv.xr[1].w=2.25;check(!abDocError(),'برداشت تا سقف تکه');
      config.gstk['آبشده']={at:stamp(6),w:3};
      Object.assign(buy.xr[1],{sh:2,sht:stamp(7),ay:740});
      memoClear();
      check(abLedger().net[0]===8&&abLedger().net[1]===0&&abBase('').some(p=>p.key==='P2'&&p.av===5),'تغییر عیار پس از اصلاح');
      check(abLedger('',day(6)).net[1]===5,'گزارش قبل از تعیین عیار');
      buy.del=true;memoClear();
      check(abBase('').length===1&&abBase('')[0].base,'حذف سند خرید');
    } finally {sv=old;config.gstk=before;custs.splice(custs.indexOf(c),1);memoClear()}
  });
  // v128.8 فی قلک باید از نرخ ثبت‌شده به دست بیاید، حتی وقتی وزن گرد شده است.
  if (!STYLES) await page.evaluate(() => {
    const {c,t}=invSample('sale');
    Object.assign(t,{items:[],rate:25100000,total:55000000,pays:[]});
    const render=(pp,qlRate,cat='قلک')=>{
      const x={a:'gold',t:'sell',cat,pul:true,ay:750,pp,am:t.total};
      const {n,pg,q,amount,e}=xrCalc(x,t.rate);
      t.xr=[{...x,n,pg,q750:q,amount,e}];
      return invDoc(c,t,{S:{qlRate,crt:'n',g18:0,mz:0}});
    };
    if (!render(0.5,1).includes(fmt(25225500))||!render(0,1).includes(fmt(25100000))||
        render(0.5,0).includes('فی تمام‌شده هر گرم')||render(0.5,1,'پولی').includes('فی تمام‌شده هر گرم'))
      throw Error('فی تمام‌شده قلک');
  });
  // v129.3 نرخ خام، درصد و فی نهایی
  if (!STYLES) await page.evaluate(() => {
    const {c,t}=invSample('sale');
    Object.assign(t,{items:[],rate:24632000,pays:[]});
    for(const [x,unit] of [[{t:'sell',cat:'قلک',pul:true,pp:.5,w:.2,amT:4960000},24800000],
      [{t:'buy',cat:'متفرقه',w:1.95,amT:47600000},24410256],[{t:'buy',cat:'آبشده',w:10.01,amT:242000000},24175824]]){
      Object.assign(x,{ay:750,a:'gold'});
      const C=xrCalc(x,t.rate);
      t.xr=[{...x,...C}];t.total=C.amount;
      const h=invDoc(c,t,{S:{g18:0,mz:0,rt:'g'}}),d=xrDet(x,C,t.rate);
      if(!h.includes(fmt(unit))||!h.includes(fmt(t.rate))||!d.includes(fmt(unit))||!d6Spec(d).includes('gramFinal'))throw Error('فی '+x.cat+' '+d);
      if(x.pp&&!(h.indexOf('فی خام هر گرم')<h.indexOf('سود درصدی')&&h.indexOf('سود درصدی')<h.indexOf('فی تمام‌شده هر گرم')))throw Error('ترتیب نرخ‌ها');
      if(!x.pp&&invDoc(c,t,{S:{buyRate:0}}).includes('فی تمام‌شده هر گرم'))throw Error('کلید خرید');
    }
    if(xrGramRates({a:'gold',t:'buy'},{amount:25709000},t.rate))throw Error('بدون وزن');
  });
  // v136.0 خواسته صاحب اپ، عبور از وزن یا تعداد با مبلغ، لمس شرح و ثبت مستقیم ممکن نیست.
  if(!STYLES)await page.evaluate(()=>{
    const saved=sv;
    const ok=(v,msg)=>{if(!v)throw Error(msg)};
    const custom='سکهٔ وزنی آزمایشی';
    XA[custom]={t:custom,k:'c',u:'عدد',x:1};
    try{
      sv=svBlank(0);sv.rate=25000000;
      const fields=x=>{sv.qa={x};return stSteps()};
      const step=(x,k)=>fields(x).find(s=>s.k===k);
      for(const dir of ['buy','sell']){
        for(const cat of ['آبشده','متفرقه','انگشتر','سکه پارسیان','سکه']){
          const x=xrNew(dir,'gold',{cat,am:2300000});
          ok(!stOk(step(x,'w'))&&docIdentityError({xr:[x]}),'عبور از وزن با مبلغ '+dir+' '+cat);
          if(cat.startsWith('سکه')){
            x.w=.1;delete x.am;
            ok(!stOk(step(x,'cnt'))&&docIdentityError({xr:[x]}),'سکه بدون تعداد');
            x.cnt=1;
            ok(!docIdentityError({xr:[x]}),'سکه با وزن و تعداد');
          }
        }
        for(const code of ['امامی','بهار','نیم','ربع','گرمی']){
          const x=xrNew(dir,code,{q:1.5});
          ok(!step(x,'w')&&!stOk(step(x,'q'))&&docIdentityError({xr:[x]}),'تعداد اعشاری سکه');
          x.q=1;ok(stOk(step(x,'q'))&&!docIdentityError({xr:[x]}),'سکهٔ بانکی باید فقط تعداد بخواهد');
        }
        const x=xrNew(dir,custom,{q:2,pg:4500000});
        ok(!stOk(step(x,'w'))&&docIdentityError({xr:[x]}),'سکهٔ وزنی بدون وزن');
        step(x,'w').set('.3');step(x,'ay').set(900);
        ok(!docIdentityError({xr:[x]})&&xrCalc(x,sv.rate).amount===9000000,'جمع تغییر کرد');
        if(dir==='buy')ok(buyUnitPrice(x,xrCalc(x,sv.rate),INVD)?.final===25000000,'فی سکهٔ وزنی');
        const fx=xrNew(dir,'USD',{q:.5});
        ok(stOk(step(fx,'q'))&&!docIdentityError({xr:[fx]}),'ارز اعشاری');
        const pul=xrNew(dir,'gold',{pul:true,am:5000000});
        ok(stOk(step(pul,'w'))&&!docIdentityError({xr:[pul]}),'پولی باید مبلغ را بپذیرد');
      }
    }finally{sv=saved;delete XA[custom]}
  });
  // v135.4 خواسته صاحب اپ، مبنای فاکتور، جزئیات و فرم خرید، وزن ترازو است.
  if(!STYLES)await page.evaluate(()=>{
    const {c,t}=invSample('buy'),saved=sv,prev=custs;
    try{
      // v136.0 خواسته صاحب اپ، انتخاب دستی وزن ترازو همچنان معتبر است.
      custs=[{id:12345,sys:'cfg',inv:{all:{buyPricing:{'g:متفرقه':{mode:'scale'}}}}}];
      sv=svBlank(c.id);t.rate=sv.rate=25045000;t.mz=sv.mz=mzOf(t.rate);
      for(const [w,ay,amount,unit] of [[4.09,735,99800000,24400978],[3.53,735,86132000,24400000],[.15,900,4680000,31200000],[1.75,750,42000000,24000000]]){
        const x=xrNew('buy','gold',{w,ay,cat:'متفرقه',mzk:'g'});
        sv.qa={x};const steps=stSteps(),rate=steps.findIndex(z=>z.k==='mz');
        if(rate<0||steps[rate+1]?.k!=='amT'||steps.some(s=>s.k==='cost750'))throw Error('پله‌های خرید');
        steps[rate+1].set(amount);
        const C=xrCalc(x,t.rate);
        if(C.amount!==amount||C.n!==w||!xrDet(x,C,t.rate).includes(fmt(unit))||/وزن ۷۵۰|گرم ۷۵۰/.test(stLive()))throw Error('مبلغ و وزن خرید '+w);
        t.xr=[{...x,...C,q750:C.q}];t.pays=[];t.total=-amount;
        const before=JSON.stringify(t),print=(cw7,buyRate)=>invDoc(c,t,{S:{buyPricing:invCfg('buy').buyPricing,cw7,buyRate,cay:'n',crt:'n'}});
        const off=print('n',1),on=print('y',1),auto=print('a',1),none=print('n',0);
        if(!off.includes(fmt(unit))||!on.includes(fmt(unit))||!auto.includes(fmt(unit))||
           off.includes('وزن ۷۵۰')||off.includes('گرم ۷۵۰')||!on.includes('وزن ۷۵۰')||
           none.includes('فی تمام‌شده')||none.includes('وزن ۷۵۰')||before!==JSON.stringify(t))throw Error('تنظیم ستون و فی '+w);
        if(w===4.09&&off.includes(fmt(24900200)))throw Error('فی تبدیل‌شده در فاکتور');
      }
      const receipt=invSample('rcp');
      for(const ex of [0,1]){
        const h=invDoc(receipt.c,receipt.t,{S:{cw7:'n',ex}});
        if(/وزن ۷۵۰|گرم ۷۵۰/.test(h))throw Error('نمایش دوباره در شرح یا جمع تحویل')
      }
    }finally{sv=saved;custs=prev}
  });
  // v135.5 خواسته صاحب اپ، تنظیمات ذخیره‌شده مرجع فرم، شرح و خروجی فاکتور است
  if(!STYLES)await page.evaluate(()=>{
    const keep=custs,prev=sv;
    try{
      const inv={buy:{cw7:'n',crt:'n',cay:'n'},all:{buyPricing:{'g:متفرقه':{mode:'scale'}},buyRate:0,mz:0,g18:0}};
      custs=[{id:12345,sys:'cfg',inv}];
      const {c,t}=invSample('buy');sv=svBlank(c.id);sv.rate=t.rate=25045000;t.mz=mzOf(t.rate);
      const x=xrNew('buy','gold',{w:'4.09',ay:735,amT:99800000,cat:'متفرقه'}),C=xrCalc(x,t.rate);
      Object.assign(t,{items:[],xr:[{...x,...C,q750:C.q}],pays:[],total:-C.amount});
      const doc=()=>new DOMParser().parseFromString(invDoc(c,t),'text/html').body.textContent;
      const saved=JSON.stringify(t),steps=()=>{sv.qa={x};return stSteps().find(z=>z.k==='cost750')};
      if(steps()||/وزن ۷۵۰|فی خام|تمام‌شده|مظنه/.test(xrDet(x,C,t.rate)+stLive()+doc()))throw Error('ردیف پیش‌فرض');
      Object.assign(inv.all,{rowCost750:1,rowWeight:'y',rowRaw:'y',rowFinal:'y'});
      const step=steps();if(!step||!xrDet(x,C,t.rate).includes('وزن ۷۵۰')||!stLive().includes(fmt(24400978))||/وزن ۷۵۰|تمام‌شده/.test(doc()))throw Error('تفکیک چاپ و فرم');
      step.set(step.get());if(x.amT!=99800000)throw Error('گرد کردن نباید مبلغ را عوض کند');
      step.set(25000000);if(x.amT!==100200000||+x.w!==4.09||+x.ay!==735)throw Error('فی تبدیل اختیاری');
      x.amT=99800000;
      Object.assign(inv.all,{rowCost750:0,rowRaw:'a',rowWeight:'a',rowFinal:'a',buyRate:1});
      Object.assign(inv.buy,{cw7:'y',crt:'y',rt:'m'});
      if(steps()||!stLive().includes('وزن ۷۵۰')||!doc().includes('وزن ۷۵۰')||doc().includes('فی خام هر گرم')||!doc().includes(fmt(24400978)))throw Error('پیروی از تنظیمات فاکتور و مظنه');
      inv.buy.rt='g';
      if(!doc().includes('فی خام هر گرم')||!doc().includes(fmt(t.rate)))throw Error('فی خام برحسب گرم');
      inv.buy.crt='n';inv.buy.cw7='n';
      if(/وزن ۷۵۰|فی خام/.test(doc()+xrDet(x,C,t.rate))||!doc().includes(fmt(24400978))||saved!==JSON.stringify(t))throw Error('بازگشت به تیک‌های فاکتور');
      const ab=invSample('ab');Object.assign(ab.t.items[0],{lab:'آزمایشگاه نمونه تست',ang:'86741',ay:731});
      const rendered=opts=>new DOMParser().parseFromString(invDoc(ab.c,ab.t,{S:opts}),'text/html').body.textContent;
      if(/آزمایشگاه نمونه تست|۸۶۷۴۱|عیار ۷۳۱/.test(rendered({cay:'n',clab:'n',cang:'n',ex:1})))throw Error('ستون خاموش در شرح آبشده');
      if(!rendered({clab:'y',cang:'y',ex:0}).includes('آزمایشگاه نمونه تست'))throw Error('ستون روشن آزمایشگاه');
    }finally{custs=keep;sv=prev}
  });
  // v135.6 خواسته صاحب اپ، فقط یک ورودی فاکتور، نمونه زنده و فی خرید از مشتری در سند قبلی
  if(!STYLES)await page.evaluate(()=>{
    const prev={custs,IS,sv};
    try{
      const menu=document.createElement('div');menu.innerHTML=vSettings();
      if(menu.querySelectorAll('[data-act=invSet]').length!==1||menu.querySelector('[data-act=invSet][data-entry]'))throw Error('ورودی تکراری ردیف سند');
      const {c,t}=invSample('buy'),rate=25010000,x={a:'gold',t:'buy',cat:'متفرقه',w:'2.5',ay:735,ayw:true};
      const C=xrCalc(x,rate);
      Object.assign(t,{items:[],xr:[{...x,...C,q750:C.q}],pays:[],rate,mz:mzOf(rate),total:-C.amount});
      const cfg={sys:'cfg',id:192,inv:{buy:{cw7:'n'},all:{rowFinal:'y',buyPricing:{'g:متفرقه':{mode:'scale'}}}}};
      custs=[cfg,c];const before=JSON.stringify(custs),fee=fmt(24509800);
      ivOpen({p:'buy',doc:{cu:c.id,tx:t.id,p:'buy'}});IS.sec='entry';
      if(C.amount!==61274500||!ivRowDemo().includes(fee)||ivRowDemo().includes('وزن ۷۵۰'))throw Error('پیش‌نمایش خرید قبلی');
      Object.assign(IS.W.buy,{rowWeight:'y',rowFinal:'n',rowRaw:'n',rowCost750:1});
      const demo=ivRowDemo();
      if(!demo.includes(wFmt(2.45))||demo.includes(fee)||!demo.includes('ورود فی گرم ۷۵۰')||demo.includes('فی خام'))throw Error('پیش‌نمایش تغییرات ذخیره نشده');
      const dom=document.createElement('div');dom.innerHTML=ivDet(c,t);
      const text=dom.querySelector('.gramFinal')?.textContent;
      sv=svBlank(c.id);sv.rate=rate;sv.xr=[x];
      if(!text?.includes(fee)||!text.includes('فی خرید')||text.includes('۷۵۰')||!invDoc(c,t).includes(fee)||!svRowDet().includes(fee))throw Error('فی خرید واقعی در جزئیات و چاپ');
      if(JSON.stringify(custs)!==before)throw Error('پیش‌نمایش نباید تنظیمات یا سند را ذخیره کند');
    }finally{custs=prev.custs;IS=prev.IS;sv=prev.sv}
  });
  // v135.6 خواسته صاحب اپ، مبنای هر کالا و محل نمایش مستقل، با همان وزن گرد شدهٔ سند
  if(!STYLES)await page.evaluate(()=>{
    if(new Set(IVSEC.map(([k])=>k)).size!==IVSEC.length)throw Error('تب تکراری تنظیم فاکتور');
    const {c,t}=invSample('buy'),rate=25010000;
    const gold=(cat,w,ay,amount)=>{const x={a:'gold',t:'buy',cat,w,ay,amT:amount};const C=xrCalc(x,rate);return {...x,...C,q750:C.q}};
    const ab=gold('آبشده',17.52,740,426000000),misc=gold('متفرقه',2.5,735,61274500);
    const pz={...gold('پارسیان',.15,900,4500000),pz:1,cnt:2};
    const coin={a:'امامی',t:'buy',q:2,n:2,amount:20000000,pg:10000000};
    const rule={'g:سکه پارسیان':{mode:'scale'},'g:آبشده':{mode:'scale',view:'note'},'g:متفرقه':{mode:'750',view:'off'},'a:امامی':{mode:'750',weight:9.76}};
    const S=invClean({...INVD,buyPricing:rule});
    const price=(x,s=INVD)=>buyUnitPrice(x,x,s)?.final;
    if(price(ab)!==24644221||price({...ab,q:''})!==24644221||price(ab,S)!==24315068||price(misc)!==25010000||price(pz)!==25000000||price(misc,S)!==25010000||
       price(pz,S)!==30000000||price(coin)!==10000000||price(coin,S)!==1024590)throw Error('مبنای مستقل فی خرید');
    if(price({...ab,q750:0})||price({...misc,t:'sell'})||price(coin,invClean({buyPricing:{'a:امامی':{mode:'scale'}}})))throw Error('فی بدون وزن یا خرید');
    const changed={...ab,w:20};if(buyUnitPrice(changed,xrCalc(changed,rate),INVD).basis!==19.733)throw Error('وزن قدیمی بعد از ویرایش');
    Object.assign(t,{items:[],xr:[ab,misc,pz,coin],pays:[],rate,total:-511774500});
    const saved=JSON.stringify(t),render=s=>new DOMParser().parseFromString(invDoc(c,t,{S:{...s,crt:'n',ex:0,mz:0,g18:0}}),'text/html').body;
    const mix=render(INVD),custom=render(S);
    if(!mix.textContent.includes(fmt(24644221))||!mix.textContent.includes(fmt(25010000))||mix.textContent.includes('فی و مبنا')||!mix.textContent.includes('فی تمام‌شده هر گرم')||
       !custom.textContent.includes(fmt(1024590))||!custom.textContent.includes(fmt(30000000))||
       !Array.from(custom.querySelectorAll('.nm')).some(n=>n.textContent.includes(fmt(24315068)))||
       custom.textContent.includes(fmt(25010000))||custom.textContent.includes(fmt(24509800))||
       render({...S,buyRate:0}).textContent.includes(fmt(24315068))||saved!==JSON.stringify(t))throw Error('نمایش فی در سند ترکیبی');
    // v136.0 خواسته صاحب اپ، ۷۵۰ برای خرید وزنی، واحد در همان سطر و عیار کنار نام
    const ordinary=gold('انگشتر',2,750,50000000);
    t.xr.push(ordinary,{...ordinary,cat:'پارسیان',pz:1,cnt:2});
    if(INVD.buyAy!=='off'||Array.from(render(INVD).querySelectorAll('.nm')).some(n=>n.textContent.includes('عیار')))throw Error('عیار پیش‌فرض در شرح خرید');
    const withAssay=v=>Array.from(render({...INVD,buyAy:'coins',buyPricing:{'a:امامی':{assay:v}}}).querySelectorAll('.nm')).find(n=>n.textContent.includes('امامی')).textContent;
    if(withAssay(0).includes('عیار')||withAssay(1001).includes('عیار')||!withAssay(900).includes('عیار ۹۰۰'))throw Error('عیار چاپی سکه');
    coin.ay=895;
    if(!withAssay(900).includes('عیار ۸۹۵'))throw Error('عیار خود سند باید اولویت داشته باشد');
    delete coin.ay;
    const body=render({...INVD,buyAy:'coins'}),names=Array.from(body.querySelectorAll('.nm'),n=>n.textContent);
    const inline=(n,u)=>Array.from(body.querySelectorAll('.r .priceUnit')).some(el=>
      el.textContent===u&&el.parentElement.textContent.includes(fmt(n))&&!el.closest('.d'));
    if(!inline(24644221,'گرم')||!inline(25010000,'گرم')||!inline(25000000,'گرم')||!inline(10000000,'عدد')||
       !names.some(n=>n.includes('پارسیان')&&n.includes('عیار ۷۵۰'))||
       !names.some(n=>n.includes('متفرقه')&&n.includes('عیار ۷۳۵'))||
       names.some(n=>n.includes('انگشتر')&&n.includes('عیار'))||
       render({...INVD,buyAy:'diff'}).textContent.includes('عیار ۷۵۰')||
       render({...INVD,buyAy:'off'}).textContent.includes('عیار ۷۳۵')||
       render({...INVD,buyGramUnit:0}).querySelector('.priceUnit')?.textContent==='گرم')throw Error('واحد یا عیار شرح خرید');
  });
  // فاکتور نمونهٔ خرید و تعویض، فقط عیار خودکار از شرح حذف شود و تعداد سکه جا بگیرد.
  if(!STYLES)await page.evaluate(()=>{
    for(const swap of [true,false]){
      const {c,t}=invSample(swap?'sale':'buy'),rate=24000000;
      const buy=(cat,w,ds,more={})=>{
        const x={a:'gold',t:'buy',cat,w,ay:swap?740:735,sw:swap?1:0,ds,...more},m=xrCalc(x,rate);
        return {...x,...m,q750:m.q}
      };
      const item=(k,w,ds,more={})=>{
        const i={k,w,ay:750,ds,pp:1,ajP:0,ajT:0,...more},m=itCalc(i,rate,false);
        return {...i,gold:m.gold,ajv:m.aj,prv:m.pr,taxv:m.tax,tot:m.tot}
      };
      const items=swap?[item('النگو مهیار',17.32,''),item('سکه پارسیان',.07,'طلاپارس',{pz:1,cnt:1})]:[];
      const xr=[buy('متفرقه',18.52,'النگو'),buy('پارسیان',1,'لوکس',{cnt:2,pz:1})];
      const total=items.reduce((a,b)=>a+b.tot,0)-xr.reduce((a,b)=>a+b.amount,0);
      Object.assign(t,{rate,mz:mzOf(rate),items,xr,pays:[{m:'cash',amount:total}],total,tax:false,ge:0});
      c.txs=[t];const saved=JSON.stringify(t),S={...INVD,...INVT[invProf(t)]};
      const read=s=>new DOMParser().parseFromString(invDoc(c,t,{S:s}),'text/html').body;
      const after=read(S),before=read({...S,buyAy:'coins'}),name=swap?'تعویض':'خرید';
      const cell=Array.from(after.querySelectorAll('.nm')).find(n=>n.textContent.includes('لوکس'));
      if(!cell?.textContent.includes('۲ عدد')||!cell.textContent.includes(name)||!after.textContent.includes('النگو')||
         !before.textContent.includes(swap?'عیار ۷۴۰':'عیار ۷۳۵')||
         Array.from(after.querySelectorAll('.nm')).some(n=>n.textContent.includes('عیار'))||
         saved!==JSON.stringify(t))throw Error(name+'، شرح، تعداد و عیار سکه');
      if(swap&&!cell.closest('.r').classList.contains('t2'))throw Error('جای تعداد سکه در فاکتور ترکیبی');
    }
  });

  // v135.7 خواسته صاحب اپ، رنگ مبلغ و عنوان و جهت مبدأ حواله مستقل از رنگ فرم است.
  if(!STYLES)await page.evaluate(()=>{
    const keep={custs,sv,IS};
    const c=(name,g,r,grp='مشتری')=>({id:nid++,name,grp,txs:[{id:nid++,type:'xf',at:ns(),date:svBlank(0).date,g,r}]});
    const self=c('مبدأ',-2,-30),credit=c('طلب طلا',-10,800),debt=c('بدهی طلا',6.696,-5100);
    const root=document.createElement('div');root.id='qa';document.body.appendChild(root);
    try{
      custs=[self,credit,debt,c('تسویه',0,0),c('بانک',-10,-50,'بانک')];memoClear();sv=svBlank(self.id);
      for(const dir of ['in','out']){
        const x=xrNew(dir,'gold',{hv:1,cat:'حواله'}),list=remitPeers('',dir);
        if(list.length!==3||!list.some(o=>o.c===credit&&o.g===-10&&o.r===800)||
            !list.some(o=>o.c===debt&&o.g===6.696&&o.r===-5100)||!list.some(o=>!o.r&&!o.g))throw Error('فهرست حواله '+dir);
        if(ghvSteps(x)[0].remit!==dir)throw Error('جهت حواله '+dir);
        root.style.setProperty('--blu','var(--red)');root.innerHTML='<div id="stPk">'+remitList('',dir)+'</div>';
        const color=s=>getComputedStyle(root.querySelector(s)).color;
        if(root.querySelectorAll('.cashPeer .remitLine').length!==3||!root.querySelector('.remitLine.zr')||
           color('.kg.c b')===color('.kg.d b')||color('.kg.c b')!==color('.kr.c b')||color('.kg.d b')!==color('.kr.d b'))throw Error('رنگ حواله '+dir);
      }
      const zero=custs.find(o=>o.name==='تسویه');
      for(const dir of ['in','out']){
        sv.xr=[xrNew(dir,'gold',{hv:1,cuId:zero.id,w:12,ay:750})];
        if(ckPeerReview(self))throw Error('محدودیت مانده صفر طلا '+dir);
        sv.pays=[{m:'cust',amount:dir==='in'?2000000:-2000000,cuId:zero.id}];
        // نمونهٔ ۱۴۰٫۱، خواسته صاحب اپ، ماندهٔ صفر با مجوز مثبت، فقط در سند
        const current=ME;
        try{
          if(!isAdmin()||ckPeerReview(self))throw Error('حواله با مانده صفر برای مدیر '+dir);
          ME={...current,role:'staff',perms:['debt','doc','v2','v3','v4']};
          if(!ckPeerReview(self))throw Error('محدودیت پولی رعایت نشد '+dir);
          ME.perms.push('zeroCash');
          if(!ckPeerReview(self))throw Error('مجوز پول نباید طلا را باز کند '+dir);
          ME.perms.push('zeroGold');
          if(ckPeerReview(self))throw Error('مجوز حواله با مانده صفر '+dir);
          sv.pays[0].cuId=dir==='in'?credit.id:debt.id;
          if(!ckPeerReview(self))throw Error('مجوز مانده صفر نباید سقف غیرصفر را حذف کند '+dir);
        }finally{ME=current}
        sv.pays=[];sv.xr=[]
      }
      if(peerInOpts("تسویه").length||peerInOpts("بدهی طلا").length||!peerInOpts("طلب طلا").some(o=>o.v===credit.id))throw Error("جهت حواله پولی");
      const x=xrNew('out','gold',{hv:1,cuId:credit.id,w:10,ay:750});
      sv.xr.push(x);
      if(remitPeers('','out').find(o=>o.c===credit).g!==0||remitPeers('','out',0).find(o=>o.c===credit).g!==-10)throw Error('مانده پس از حوالهٔ طلا');
      ivOpen({p:'sale'});
      if(IS.sec!=='menu'||!ivMenu().includes('هنگام خرید')||!ivMenu().includes('هنگام فروش'))throw Error('تنظیم جداگانهٔ ردیف‌ها');
      IS.sec='sellEntry';const X=ivPreviewDoc(),before=JSON.stringify(X.t);
      const old=IS.W.sale.rowWeight;
      IS.W.sale.sellWeight=0;ivShSync();
      if(ivSaleDemo(X).includes('وزن ۷۵۰')||IS.W.sale.rowWeight!==old||IS.W.ab.sellWeight!==0)throw Error('کلید مستقل فروش');
      IS.W.sale.sellWeight=1;IS.W.sale.ttl='عنوان آزمایشی';IS.shop.nm='فروشگاه آزمایشی';
      const preview=ivPreviewHTML(X);
      if(!ivSaleDemo(X).includes('وزن ۷۵۰')||!preview.includes('عنوان آزمایشی')||!preview.includes('فروشگاه آزمایشی')||JSON.stringify(X.t)!==before)throw Error('پیش‌نمایش زندهٔ فاکتور');
    }finally{root.remove();custs=keep.custs;sv=keep.sv;IS=keep.IS;memoClear()}
  });
  // v128.7 حواله دوطرفه، اصلاح یک‌طرفه و ثابت ماندن موجودی فیزیکی
  if (!STYLES) await page.evaluate(() => {
    const a = {id:nid++, name:'حساب آزمایش اول', txs:[]};
    const b = {id:nid++, name:'حساب آزمایش دوم', txs:[]};
    custs.push(a,b);
    for (const dir of ['out','in']) {
      const sign = dir === 'out' ? -1 : 1;
      const methods = dkFixed(dir).filter(x=>x.g==='m').map(x=>x.id);
      if (methods[0]!=='m:cust'||methods[1]!=='h:g') throw Error('جای حواله در فهرست');
      sv = svBlank(a.id);
      sv.xr.push(xrNew(dir,'gold',{hv:1,cat:'حواله',cuId:b.id,cuName:b.name,ay:740,w:1.5}),
        xrNew(dir,'gold',{ga:1,cat:sign<0?'کسر طلا':'اضافه طلا',why:'اصلاح حساب',ay:750,w:0.125}));
      sv.pays.push({m:'cust',cuId:b.id,cuName:b.name,amount:sign*750000},
        {m:'adj',why:'اصلاح حساب',amount:sign*20000});
      const {t} = svCommit();
      const other = b.txs.filter(x=>x.lk?.tx===t.id&&!x.del);
      if (txD(t).g!==sign*1.605||txD(t).r!==sign*770000||other.length!==2||
          other.reduce((s,x)=>s+txD(x).g,0)!==-sign*1.48||
          other.reduce((s,x)=>s+txD(x).r,0)!==-sign*750000) throw Error('مانده حواله '+dir);
      sv = invSv(a,t);
      if (svTot().ge!==t.ge||!invDoc(a,t).includes(t.xr[1].cat)) throw Error('ویرایش یا چاپ اصلاح طلا');
      sv = null;
    }
    gdStockAll(null,(_k,_w,_n,_at,_dt,ctx)=>{
      if (ctx?.c===a||ctx?.c===b) throw Error('اثر حواله یا اصلاح بر موجودی');
    });
    if ([a,b].some(c=>cuBal(c).R||cuBal(c).G)) throw Error('مانده نهایی حساب‌ها');
  });
  // v132.2 خواسته صاحب اپ، تاریخچهٔ سند با رویداد تک‌عکس و بدون شرح
  if(!STYLES)await page.evaluate(()=>{
    const t={type:'inv',id:929,no:4223,dk:'buy',date:todayISO(),at:ns(),rate:25154000,total:-9850000,items:[],xr:[{t:'buy',a:'gold',cat:'سکه پارسیان',ay:750,pul:true,w:.4,n:.4,amount:9850000}],pays:[{m:'cash',amount:-3850000}]};
    const c={id:990,name:'نمونه آزمایشی',grp:'مشتری',txs:[t]};
    const x={id:777,ts:t.at,user:who(),type:'cust',summary:invTitle(t),detail:c.name,cu:c.id,tx:t.id,bill:{...hsBill(t,null),add:1}};
    custs.push(c);
    try{
      const panel=z=>hsDocPanel(z,hsMeta(z));
      const html=panel(x);
      if(![invTitle(t),'عکس',fmt(9850000),fmt(3850000),fmt(6000000)].every(s=>html.includes(s)))throw Error('photo event invoice details');
      if(!hsRowH({...x,bill:hsBill(t,null)},1).includes('جزئیات سند'))throw Error('document without changes');
      if(panel({...x,tx:928}).includes(fmt(3850000)))throw Error('different history document');
      const ch=hsRowsL(t).map(r=>['n','doc',c.name,t.no,'ردیف','',r,['c',c.id,t.id]]);
      const many=panel({...x,ch});
      if(many.split(fmt(3850000)).length!==2||many.indexOf(fmt(9850000))>many.indexOf(fmt(3850000)))throw Error('duplicate or unordered invoice lines');
      const old=panel({...x,tx:null,cu:null,bill:null,ch});
      if(!old.includes(fmt(6000000)))throw Error('legacy document link');
    }finally{custs.pop()}
  });
  // v134.7 خواسته صاحب اپ، مغایرت نام فرستنده و ثبت‌کننده و شمارهٔ تکراری سند
  if(!STYLES)await page.evaluate(()=>{
    const ts=ns(),prev={...HS},oldAudit=audit;
    const t={id:8151,no:6107,type:'inv',dk:'buy',date:todayISO(),at:ts,by:'ثبت‌کننده الف',authorId:101,
      xr:[{a:'gold',t:'buy',amount:500000}],items:[],pays:[],del:true};
    const edited={...t,id:8152,edOf:t.id,by0:t.by,by:'ویرایشگر ب',del:false};
    const c={id:8150,grp:'مشتری',name:'مشتری یک',txs:[t,edited]};
    const other={...edited,id:8161,authorId:102,by0:undefined,edOf:undefined};
    const d={id:8160,grp:'مشتری',name:'مشتری دو',txs:[other]};
    const row={id:'hist-test-a',ts,user:other.by,actorId:102,type:'cust',summary:invTitle(t),detail:c.name,cu:c.id,tx:t.id,bill:hsBill(t,null)};
    const edit={...row,id:'hist-edit',tx:edited.id,bill:hsBill(edited,t)};
    const otherRow={...row,id:'hist-test-b',cu:d.id,tx:other.id,detail:d.name};
    const savedCustomers=custs;custs=[d,c];
    try{
      audit=[row,edit];
      Object.assign(HS,{f:'',t:'',us:[other.by],ks:[],kind:'buy',ev:'all',q:'',srv:null});
      HS.srv={k:hsKey(),rows:[otherRow,row]};
      const only=id=>{const L=hsFilt(hsRange());if(L.length!==1||L[0].id!==id)throw Error('wrong staff activity '+id)};
      only(otherRow.id);
      HS.us=[t.by];only(row.id);
      if(hsExRows()[0][3]!==t.by||!hsChooser(hsRange()).includes(t.by)||row.user!==other.by)throw Error('wrong export or mutated history');
      if(tlFind(row)?.tx!==edited.id||tlFind({...row,tx:99999})||tlFind({...row,cu:null,tx:null,detail:''}))throw Error('wrong invoice link');
      HS.us=[other.by];HS.kind='all';HS.ev='e';only(edit.id);
      const sale={...row,bill:{...row.bill,buy:false,sell:true}};
      if(hsActivity(sale).user!==t.by||hsActivity(edit).user!==other.by)throw Error('sale or edit actor');
      HS.us=[];HS.ev='all';HS.kind='buy';other.by=t.by;
      const owners=hsFilt(hsRange()).map(r=>r.user);
      if(owners.length!==2||new Set(owners).size!==2)throw Error('merged namesakes');
      HS.us=[owners[0]];if(hsFilt(hsRange()).length!==1)throw Error('namesake filter');
      const mine={...row,actorId:ME.id,user:who(),bill:{...row.bill,edit:true}};
      if(!hsVisibleActivity(mine,null,true)||hsVisibleActivity({...mine,actorId:-9},null,true)||
         hsVisibleActivity({...row,actorId:ME.id},null,true))throw Error('personal history restriction');
    }finally{custs=savedCustomers;audit=oldAudit;Object.assign(HS,prev)}
  });
  // v130.6 خواسته صاحب اپ: باز و بسته کردن جزئیات تاریخچه نباید ردیف یا موقعیت آن را عوض کند.
  if(!STYLES)await page.evaluate(()=>{
    closeSheet();
    const x={id:'hs-stable',ts:new Date().toISOString(),user:who(),type:'cust',summary:'حساب آزمایشی',ch:[['n','c','نمونه',1,'حساب تازه','','نمونه']]};
    audit.unshift(x);
    try{
      const v=$('view');
      v.innerHTML='<div style="height:1500px"></div>'+hsRowH(x,1)+'<div style="height:1500px"></div>';
      v.scrollTop=1200;
      const b=v.querySelector('.hffocus'),top=b.getBoundingClientRect().top;
      for(const open of [true,false]){
        b.click();
        if(!b.isConnected||!!v.querySelector('.hs9x')!==open||Math.abs(top-b.getBoundingClientRect().top)>1)throw Error('history scroll');
      }
    }finally{audit.shift()}
  });
  // v136.3 خواسته صاحب اپ، سندهای چند روز با یک روز واریز و بخش‌های بانکی یک واریزی
  if(!STYLES)await page.evaluate(()=>{
    const before={custs,entries,audit,hs:{...HS},me:ME},day=isoAdd(todayISO(),1),old=isoAdd(day,-4),now=todayISO();
    const tx=(id,no,date,user,fields={})=>({id,no,date,type:'inv',by0:user,authorId:user==='من'?ME.id:99071,xr:[{t:'buy',amount:5000}],...fields});
    const dep=(id,cu,no,amount,payDate=day,extra={})=>({id,amount,payDate,entryDate:old,wd:{cu,no,amt:99999},...extra});
    const check=(v,why)=>{if(!v)throw Error('واریزی خرید · '+why)};
    try{
      custs=[{id:655,name:'آزمایش اول',grp:'مشتری',txs:[tx(1,41,old,'من',{del:true}),tx(2,41,old,'من',{edOf:1}),tx(3,43,now,'همکار',{draft:1}),tx(4,44,old,'همکار',{del:true}),tx(5,45,now,'همکار',{xr:[{t:'sell',amount:7800}]}),tx(6,46,old,'من')]},
        {id:656,name:'آزمایش دوم',grp:'مشتری',txs:[tx(7,41,now,'همکار',{items:[{tot:200}]})]}];
      entries=[dep(100,655,41,1100),{id:101,splitOf:100,amount:200,payDate:day},
        {id:102,splitOf:100,amount:900,payDate:old},{id:103,splitOf:100,amount:800,payDate:day,del:true},
        dep(104,655,41,700),dep(105,655,41,70,day,{del:true}),dep(106,656,41,3000),
        dep(107,655,43,400),dep(108,655,44,450),dep(109,655,45,500),dep(110,655,46,90,old),dep(111,657,41,45)];
      audit=[];memoClear();
      Object.assign(HS,{kind:'buyPay',payDay:day,f:now,t:now,us:[],q:'',ks:[],ev:'all'});
      const json=JSON.stringify([custs,entries]),a=hsPayReport();
      check(a.rows.length===2&&a.count===3&&a.total===5000,'تعداد یا مبلغ');
      check(a.days.get(old).count===2&&a.days.get(now).count===1,'روزهای خرید');
      check(a.rows[0].tx===2&&a.rows[0]._pay.join()==='1300,700','نسخهٔ زنده و بخش‌های بانکی');
      check(hsPayTable(a).length===3&&hsX(a.rows[0].id).tx===2,'خروجی و پیوند سند');
      // v136.5 خواسته صاحب اپ، سند چندموعدی و خرید بدون واریزی هر کدام یک خریدند.
      custs[0].txs.push(tx(8,47,old,'من'));
      Object.assign(HS,{kind:'buy',f:old,t:old,init:1});
      const purchases=hsFilt(hsRange()),g=hsBuyGroups(purchases,false);
      check(purchases.length===3&&purchases.reduce((s,x)=>s+x._buy,0)===15000,'جمع روز خرید');
      check(g.get(day).rows.length===1&&g.get(day).count===2&&g.get(day).total===2000,'دو واریزی از یک سند');
      check(g.get(old).rows.length===2&&g.get(old).total===990&&g.get('').rows.length===1,'موعد دوم و خرید بدون واریزی');
      check(hsBuyGroups(a.rows,true).get(old).total===2000,'گروه‌بندی معکوس');
      const dates=hsBuyTiming(g,false).get(purchases.find(x=>x.tx===2).id);
      check(dates.includes(hsD(day))&&dates.includes(hsD(old)),'تاریخ‌های یک خرید');
      ACT.hsBuyList({});
      const lines=[...$('sheet').querySelectorAll('.hsBuyList button')];
      check(lines.length===3&&lines.some(b=>b.textContent.includes(dates))&&lines.some(b=>b.textContent.includes('بدون واریزی')),'فهرست کل خریدها');
      closeSheet();
      ACT.hsBuyList({day});
      check($('sheet').querySelectorAll('.hsBuyList button').length===1&&$('sheet').textContent.includes('۲ واریزی'),'فهرست تاریخ انتخابی');
      closeSheet();
      custs[0].txs.pop();Object.assign(HS,{kind:'buyPay',f:now,t:now});
      HS.us=[a.rows[0].user];check(hsPayReport().total===2000,'پرسنل');
      HS.us=[];HS.q='دوم';check(hsPayReport().count===1,'جستجو');
      HS.q='';HS.payDay=old;const b=hsPayReport();check(b.total===990&&b.count===2,'بخش تاریخ دیگر');
      HS.payDay=day;check(json===JSON.stringify([custs,entries]),'تغییر اطلاعات');
      entries[0].payDate=old;check(hsPayReport().total===3900,'تغییر تاریخ واریزی');
      ME={...ME,role:'staff',perms:['v2','v3','v4','debt','hist','x:hAll']};
      check(hsPayReport().count===2,'محدودیت کارمند');
      ME={...ME,perms:[...ME.perms,'x:dep']};check(!hsPayReport().count&&!hsBuyGroups(purchases,false).size,'دسترسی واریزی');
    }finally{
      custs=before.custs;entries=before.entries;audit=before.audit;ME=before.me;delete HS.payDay;Object.assign(HS,before.hs);memoClear()
    }
  });
  // خواسته صاحب اپ، مشتری این آزمون فقط در حافظهٔ مرورگر است. پاسخ همگام‌سازی
  // نباید در میانهٔ آزمون برگشت، آن را با فهرست خالی سرور موقت جایگزین کند.
  if (!STYLES) {
    const syncEnabled = await page.evaluate(() => { const prior=SY.boot; SY.boot=false; return prior });
    await page.waitForFunction(() => !SY.busy, null, {timeout:5000});
    try {
      // v136.2 خواسته صاحب اپ، برگشت از حساب بازشده از خانه به فهرست مشتریان، بدون باز شدن دوبارهٔ حساب.
      await page.evaluate(()=>{
        closeSheet();go('home');
        const date=todayISO();
        custs.push({id:901174,name:'سررسید آزمایشی',grp:'مشتری',collectBy:{day:date,orig:{r:'due-test'}},txs:[{id:'due-test',date,type:'sell',amount:12000}]},
          {id:901175,name:'تحویل آزمایشی',grp:'مشتری',txs:[{id:'gold-test',date,type:'gin',weight:2}]});
        memoClear();
        ACT.deadlineGo({id:'901174',kind:'due'});
        if(cur!=='cust'||!window.__androidBack()||cur!=='custs'||!$('cuq')||history.state.n!=='custs')throw Error('برگشت اندروید از حساب سررسید');
      });
      await page.goBack();
      await page.evaluate(()=>{
        if(cur!=='home')throw Error('تکرار حساب پس از خروج از فهرست');
        ACT.homePickupGo({id:'901175'});
        if(cur!=='cust')throw Error('ورود به حساب تحویل');
      });
      await page.goBack();
      await page.evaluate(()=>{
        if(cur!=='custs'||!$('cuq')||history.state.n!=='custs')throw Error('برگشت مرورگر از حساب تحویل');
        custs=custs.filter(c=>c.id!==901174&&c.id!==901175);memoClear()
      });
      // v136.7 خواسته صاحب اپ، بعد از واریز، برگشت فاکتور ← حساب ← مشتریان نباید فرم سند را باز کند.
      for(const route of ['account','list','iban']){
        const snapshot=await page.evaluate(route=>{
          const {c,t}=invSample('buy');c.id=901176;c.cno=901176;c.grp='مشتری';
          closeSheet();go('home');custs.push(c);memoClear();go('custs');
          if(route!=='list')ACT.cuOpen({id:c.id});
          sv=invSv(c,t);PARENT.sell=cur;go('sell');sv.sig0=svSig();
          if(route!=='iban')ckOpen('f');
          WD={cu:c.id,amount:5000,max:5000,pay:todayISO(),holder:c.name,iban:'',card:''};
          wdShow();WD=null;svGoDoc();
          if(cur!=='inv'||sv)throw Error('فاکتور پس از واریز');
          const draft=svBlank('other');draft.pays=[{m:'cash',amount:12345}];
          draftLS.set('m_svd',draft);return JSON.stringify([c.txs,entries,draft])
        },route);
        const settled=()=>page.waitForFunction(()=>cuPopTo===null,null,{timeout:3000});
        await settled();
        for(const n of ['cust','custs','home']){
          if(route==='list'||n==='home')await page.goBack();
          else await page.evaluate(()=>window.__androidBack());
          await settled();
          await page.evaluate(({n,snapshot,route})=>{
            const c=custs.find(x=>x.id===901176);
            if(cur!==n||history.state?.n!==n||sv||n==='custs'&&!$('cuq'))throw Error('برگشت '+route+' از حساب به '+n+' رفت به '+cur);
            if(JSON.stringify([c.txs,entries,draftLS.get('m_svd',null)])!==snapshot)throw Error('تغییر سند یا پیش‌نویس هنگام برگشت');
            if(n==='home'){custs.splice(custs.indexOf(c),1);draftLS.set('m_svd',null);memoClear()}
          },{n,snapshot,route})
        }
      }
    } finally {
      await page.evaluate(prior => { SY.boot=prior }, syncEnabled);
    }
  }
  // v133.2 خواسته صاحب اپ، برگشت یک مرحله از انتخاب حساب و از فرم تازه، بدون ثبت حساب یا واریزی
  if(!STYLES)await page.evaluate(()=>{
    closeSheet();go('custs');
    const before=cuListState(),n=custs.length,m=entries.length,keep={...GAC};
    const c={id:901173,cno:7221,name:'قلک آزمایشی',grp:'قلک',txs:[]};
    try{
      custs.push(c);cuQ='آزمایشی';cuF={g:'قلک',b:''};cuLim=90;render();
      ACT.cuOpen({id:c.id});back();
      // v134.2 خواسته صاحب اپ، بازگشت از مشتری نام جستجوشده را برنمی‌گرداند.
      if(cur!=='custs'||cuQ!==''||$('cuq')?.value!==''||cuF.g!=='قلک'||cuLim!==90||document.querySelector('.c6q0.hadd'))throw Error('account list origin');
      Object.assign(GAC,{v:'u',key:'',U:[{id:972,name:'آزمایشی',role:'staff'}],peer:'',group:'',q:'آزمایشی',stack:[],drawer:null});
      gacShow();ACT.gacDetail({id:'972'});$('gaQ').value='قلک';$('gaQ').dispatchEvent(new Event('input'));
      gacStep('972','972','قلک');window.__androidBack();
      if(GAC.peer||GAC.key!=='972'||$('gaQ').value!=='قلک')throw Error('staff detail origin');
      ACT.gacReturn();if(GAC.key||$('gaQ').value!=='آزمایشی')throw Error('staff list origin');
      ACT.close();cuQ='آزمایشی';render();ACT.cuNewQ();ACT.cuNT({g:'قلک'});
      // v133.3 خواسته صاحب اپ، عوض کردن نوع حساب در پیش‌نویس کد دستی را حذف نمی‌کند.
      $('cuQlk').value='۰۰۳۲';$('cuA').value='پیش‌نویس';window.__androidBack();
      if(!CUNT||!$('cntp')||cur!=='custs')throw Error('account type origin');
      ACT.cuNT({g:'ذوب'});
      if($('cuQlk').value!=='۰۰۳۲'||!$('cuQlk').closest('.f6r').classList.contains('hide')||$('cuA')?.value!=='پیش‌نویس'||$('cuG')?.value!=='ذوب')throw Error('changed type lost draft');
      ACT.close();ACT.cuTypeX();
      if(custs.length!==n+1||entries.length!==m||cur!=='custs'||cuQ!=='آزمایشی')throw Error('back changed accounts')
    }finally{
      closeSheet();cuTypeClose(1);custs.splice(n);Object.assign(GAC,keep);cuListRestore(before);memoClear()
    }
  });
  // v133.4 خواسته صاحب اپ، تغییر درخواست شخصی بدون باز کردن قفل یا بستن پنجره‌های دیگر.
  await page.evaluate(() => {
    const off = WH.off, cfg = ATD.cfg, box = document.createElement('div');
    try {
      ATD.cfg = { on: true, ask: true };
      WH.off = { from: '14:00', to: '16:00', until: new Date(Date.now() + 3600000).toISOString() };
      for (const ask of [false, true]) {
        WH.off.attAsk = ask;
        box.innerHTML = whLockHTML();
        if (!!box.querySelector('[data-act=atdOpen]') !== ask || !box.querySelector('[data-act=whRe]')) throw Error('lock attendance action');
        box.innerHTML = permList('staff', ['v2','v3','v4', ...(ask ? [] : ['x:attAsk'])]);
        if (box.querySelector('[data-x="x:attAsk"]')?.checked !== ask) throw Error('personal attendance switch');
      }
    } finally { WH.off = off; ATD.cfg = cfg; }
  });
  // v133.5 خواسته صاحب اپ، تخفیف از مشتری حتی وقتی زودتر وارد شده، آخرین ردیف دریافت است.
  if (!STYLES) await page.evaluate(() => {
    const before = sv, c = {id:nid++, name:'آزمایش تخفیف', grp:'مشتری', txs:[]};
    custs.push(c);
    try {
      sv = svBlank(c.id);
      Object.assign(sv,{rate:25000000, mz:mzOf(25000000), tax:false});
      sv.items.push({k:'گوشواره', w:0.77, ay:750, ajP:10.5, pp:7, amT:23108014});
      const discount = {m:'adj',why:'تخفیف',amount:108014}, pos = {m:'pos',amount:23000000};
      sv.pays.push(discount,pos);
      const html = h => new DOMParser().parseFromString(h,'text/html');
      const labels = h => Array.from(html(h).querySelectorAll('.d6t>b'), e=>e.textContent).join('|');
      const checkOrder = text => {
        if (!text.includes('کارتخوان') || text.indexOf('تخفیف')<text.indexOf('کارتخوان')) throw Error('جای تخفیف '+text);
      };
      checkOrder(labels(svRowsHTML()));
      const ck = ckRows();
      if (ck[0].i!==1 || ck[1].i!==0 || sv.pays[0]!==discount) throw Error('شناسهٔ ردیف تسویه');
      const {t:draft} = svDraftTx();
      if (draft.pays[0].m!=='pos'||sv.pays[0]!==discount||svTot().rest!==0) throw Error('ترتیب پیش‌نویس');
      const {t} = svCommit();
      if(t.pays[0].m!=='pos'||t.pays[1].amount!==108014||txD(t).r||docDisc(t)!==108014) throw Error('ثبت و ماندهٔ تخفیف');
      const old = {...t,pays:[discount,pos]};
      checkOrder(labels(ivDet(c,old)));
      checkOrder(stmtLines(old).map(z=>z[1]).join('|'));
      const print = html(invDoc(c,old,{S:{py:1,sum:1,cap:'y',dpf:1}}));
      const rows = [...print.querySelectorAll('.r .nm>b')].map(e=>e.textContent);
      const idx = rows.indexOf('تخفیف');
      if(idx<1||!rows[idx-1].includes('کارتخوان')||rows[idx+1]!=='جمع دریافت'||!print.querySelector('.r.sm .am')?.textContent.includes(fmt(23108014))||old.pays[0]!==discount) throw Error('تصویر فاکتور '+rows);
      const mix = [{m:'off',amount:20},pos,{m:'adj',why:'اصلاح',amount:5},{m:'off',amount:-6},{m:'cash',amount:50},discount];
      if(orderedDocPays(mix).map(p=>p.amount).join()!=='23000000,5,-6,50,20,108014') throw Error('ترتیب دریافت‌های ترکیبی');
      const legacy = {...t,disc:108014,total:23000000,pays:[pos]};
      checkOrder(labels(ivDet(c,legacy)));
      if(docDisc(legacy)!==108014||txD(legacy).r) throw Error('تخفیف قدیمی');
    } finally { sv=before; custs.splice(custs.indexOf(c),1); memoClear(); }
  });
  // v133.8 خواسته صاحب اپ، دو ثبت‌کننده، ویرایش سند و سابقه‌ای که زمان ردیف نداشته است.
  if (!STYLES) await page.evaluate(() => {
    const before=sv, actor=user, c={id:nid++,name:'آزمون ردیف',grp:'مشتری',txs:[]};
    const parse=h=>new DOMParser().parseFromString(h,'text/html');
    custs.push(c);
    try {
      sv=svBlank(c.id);sv.rate=25000000;
      user='ثبت اول';
      sv.items.push({k:'کالا',w:1,ay:750,ajP:0,pp:7});
      sv.pays.push({m:'cash',amount:200000});
      stampDocRows(sv);
      const at=sv.items[0].pat;
      if(!at||sv.pays[0].pby!==user)throw Error('مشخصات ثبت اولیه');
      const t={...svDraftTx().t,id:nid++,draft:0,by:user,at};
      t.items.push({k:'قدیمی',w:1,ay:750});
      c.txs.push(t);
      user='ثبت دوم';sv=invSv(c,t);
      sv.xr.push(xrNew('in','gold',{w:'1.2',ay:750,cat:'متفرقه'}));
      stampDocRows(sv);
      if(sv.items[0].pat!==at||sv.items[0].pby!==t.by||sv.pays[0].pby!==t.by||sv.items[1].pat||sv.items[1].pby||sv.xr[0].pby!==user)throw Error('ویرایش نام ثبت‌کننده را تغییر داد');
      const html=parse(svRowsHTML()), find=k=>html.querySelector('[data-key="'+k+'"]').closest('.d6r');
      if(!find('sit1').querySelector('.drWho small')?.textContent.includes('ثبت سند'))throw Error('مشخصات سند قدیمی');
      if(find('sxr0').querySelector('.drWho b').textContent!==user||!find('sxr0').querySelector('.drTime bdi').textContent.includes(':'))throw Error('زمان و نام ردیف طلا');
      if(html.querySelectorAll('.drCredit').length!==4||html.querySelector('button button,.drTool:not([aria-label])')||[...html.querySelectorAll('.drTool,.d8c')].some(b=>!b.querySelector('svg')))throw Error('ابزارهای آیکونی سند');
      if(parse(svDetHTML()).querySelectorAll('.drCredit').length!==4)throw Error('برگهٔ جزئیات فاکتور');
      if(parse(rowCredit({pat:at,pby:'<img>'})).querySelector('img'))throw Error('نام ثبت‌کننده');
      const {t:saved}=svCommit();
      if(saved.items[1]._ld||saved.items[1].pat||saved.xr[0].pby!==user||saved.items[0].pat!==at)throw Error('سوابق بعد از ثبت');
      const names=[...parse(ivDet(c,saved)).querySelectorAll('.drWho b')].map(e=>e.textContent);
      if(names.join('|')!=='ثبت اول|ثبت اول|ثبت دوم|ثبت اول')throw Error('ثبت‌کنندهٔ سند و ردیف '+names);
      // v133.8 خواسته صاحب اپ، ضمناً اصلاح مبلغ واریزی نباید ثبت‌کنندهٔ خرید را عوض کند.
      const e={id:nid++,name:c.name,amount:1000000,weight:1,items:[],settles:[],entryDate:todayISO()};
      const purchase=depDocMake(e,c).t;
      user='ویرایشگر';
      e.amount+=100000;depDocFix(e,100000);
      const edited=depDoc(e).t.xr[0];
      if(edited.pby!==purchase.xr[0].pby||edited.pat!==purchase.xr[0].pat||edited.amount!==1100000)throw Error('اصلاح ردیف خرید واریزی');
      const bank=bdOrigin({at,by:t.by,pat:sv.xr[0].pat,pby:user});
      if(bank.pby!==user||bank.pat!==sv.xr[0].pat)throw Error('مشخصات ردیف بانکی');
    } finally {user=actor;sv=before;custs.splice(custs.indexOf(c),1);memoClear()}
  });
  // v135.1 خواسته صاحب اپ، سند چندنوعی در ویرایش، تغییر فرم، تسویه و همگام‌سازی
  if (!STYLES) await page.evaluate(async()=>{
    // پاسخ همگام‌سازی تست قبلی نباید وسط آزمایش حساب‌های موقت را عوض کند.
    SY.boot=false;
    for(let i=0;SY.busy&&i<100;i++)await new Promise(r=>setTimeout(r,50));
    if(SY.busy)throw Error('همگام‌سازی قبلی تمام نشد');
    window.__wauto=1;warnClose(true);closeSheet();
    const bank={id:nid++,name:'پست بانک (نمونه)',bank:'سینا',grp:'بانک',txs:[]};
    const sina={...bank,id:nid++,name:'بانک سینا (نمونه)',txs:[]};
    custs.push(bank,sina);
    const c={id:nid++,name:'آزمایش سند',grp:'مشتری',txs:[]};custs.push(c);memoClear();ACT.svNew({cu:c.id,fresh:1});
    sv.rate=25000000;
    sv.items=[
      {k:'النگو',w:2,ay:750,pp:7,cat:'نو',imgs:['item-a']},
      {k:'گردنبند',w:5,ay:750,pp:8,cat:'نو',imgs:['item-b']},
      {k:'انگشتر',w:4,ay:750,pp:7,cat:'نو',imgs:['item-c']},
      {k:'سکه پارسیان',pz:1,cnt:2,w:0.3,ay:750,pp:5,cat:'نو',imgs:['item-d']},
      {k:'آبشده',ab:1,lab:'نمونه',ang:'۱۲۳',w:3,ay:755,pp:0,cat:'آبشده',imgs:['item-e']}];
    sv.xr=[
      {a:'USD',t:'buy',q:22,pg:70000},
      {a:'امامی',t:'sell',q:2,pg:44000000},
      {a:'EUR',t:'out',q:5},
      {a:'نیم',t:'in',q:1},
      {t:'buy',a:'کالا',nt:'نمونه کالا',dpr:1,q:1,amT:1800000,pg:1800000},
      {a:'gold',t:'buy',cat:'پارسیان',w:0.15,ay:900,pz:1,cnt:1},
      {a:'gold',t:'buy',cat:'مرجوعی',w:1.75,ay:750},
      {a:'gold',t:'buy',cat:'تعویض',w:2,ay:740},
      {a:'gold',t:'out',cat:'متفرقه',w:2,ay:750},
      {a:'gold',t:'in',cat:'آبشده',lab:'نمونه',ang:'100',w:3,ay:750},
      {a:'gold',t:'sell',cat:'قلک',w:5,ay:750,pul:true},
      {a:'gold',t:'sell',cat:'',w:1,ay:750,pul:true}].map((x,i)=>({...x,imgs:['row-x'+i]}));
    sv.pays=[
      {m:'cash',amount:200000},
      {m:'cash',amount:-35000},
      {m:'hav',amount:-65000,srcId:100,tn:'555',ds:'تست'},
      {m:'pos',amount:990000,cuId:bank.id,cuName:bank.name,bk:1},
      {m:'nm',cuName:'طرف حواله',amount:650000},
      {m:'chk',ct:'امانی',cdir:'in',amount:0,cv:8000000,cb:'ملت',cn:'123',cd:todayISO(),ck:'ex'}];
    svKeep();render();
    const log=[],ok=(b,msg)=>{if(!b)throw Error(msg)};
    // v136.1 خواسته صاحب اپ، دو و سه صفر در مبلغ خرید دو سکه، هر بار دقیقاً یک ورودی
    {
      const prior=JSON.stringify([sv.items,sv.xr,sv.pays]);
      ACT.dkD({d:'buy'});ACT.dkF({id:'a:امامی'});
      const x=sv.qa.x;
      x.q='2';x.pg=247000000;
      sv.qa.st=stSteps().findIndex(s=>s.k==='amT');stRe();
      const I=$('stI');I.focus();I.select();
      const key=z=>document.querySelector('#z3bar button[data-z="'+z+'"]');
      const set=v=>{I.value=v;I.dispatchEvent(new Event('input',{bubbles:true}))};
      const read=()=>xrCalc(x,sv.rate).amount;
      ok(I.value==='494,000,000'&&read()===494000000,'مبلغ اولیهٔ سکه');
      key('00').click();
      ok(I.value==='49,400,000,000'&&read()===49400000000,'دو صفر با فعال‌سازی مستقیم دکمه');
      set('494');I.setSelectionRange(0,0);key('000').click();
      ok(I.value==='494,000'&&read()===494000,'سه صفر با مکان‌نمای ابتدا');
      const press=t=>key('000').dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,isPrimary:true,pointerType:'touch',pointerId:6,detail:1}));
      for(const type of ['pointerdown','pointerup','click'])press(type);
      ok(I.value==='494,000,000'&&read()===494000000&&document.activeElement===I,'هر لمس فقط یک بار');
      set('1234');I.setSelectionRange(3,3);key('00').click();
      ok(I.value==='120,034'&&read()===120034&&I.selectionStart===5,'دو صفر وسط مبلغ');
      ok(x.pg===247000000&&+x.q===2&&prior===JSON.stringify([sv.items,sv.xr,sv.pays]),'تعداد، نرخ یا ردیف دیگر تغییر کرد');
      ACT.qaCancel();
    }
    // v135.9 خواسته صاحب اپ، کلیک موبایل بعد از جابه‌جایی فهرست ممکن است به «پولی» برسد.
    for(const d of ['sell','buy']){
      ACT.dkD({d});
      const row=id=>document.querySelector('#qKs [data-id="g:'+id+'"]');
      const press=(type,el)=>{
        const r=el.getBoundingClientRect();
        el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:5,
          isPrimary:true,detail:1,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
      };
      const before=JSON.stringify([sv.items,sv.xr,sv.pays]);
      // پیش از لمس، ردیف باید داخل محدودهٔ دید گوشی باشد.
      for(let i=0;i<60;i++){
        const el=row('misc'),r=el.getBoundingClientRect();
        if(el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))break;
        await new Promise(requestAnimationFrame);
      }
      for(const refresh of [false,true]){
        press('pointerdown',row('misc'));
        if(refresh)gdRe();
        press('pointerup',row('pul'));press('click',row('pul'));
        ok(!stKind()&&sv.qa.d===d&&before===JSON.stringify([sv.items,sv.xr,sv.pays]),'لمس متفرقه به پولی تبدیل شد '+d);
      }
      press('pointerdown',row('misc'));press('pointercancel',row('misc'));press('click',row('misc'));
      ok(!stKind(),'لغو لمس '+d);
      for(const type of ['pointerdown','pointerup','click'])press(type,row('misc'));
      ok(stTag().it==='متفرقه'&&!sv.qa.x?.pul,'انتخاب متفرقه '+d);
      // v136.0 خواسته صاحب اپ، همان فرم خرید متفرقه با وزن خالی در همهٔ مسیرها روی وزن می‌ماند.
      if(d==='buy'){
        const F=sv.qa,steps=stSteps(),idx=k=>steps.findIndex(s=>s.k===k);
        F.st=idx('w');F.stMax=idx('ds');stRe();
        for(const act of [ACT.stNext,()=>ACT.stGo({i:idx('ds')}),ACT.stFin,ACT.xrSave,svFlush]){
          act();
          ok(sv.qa===F&&F.st===idx('w')&&$('stI').getAttribute('aria-invalid')==='true'&&
            $('quoteAlert').textContent.includes('وزن')&&before===JSON.stringify([sv.items,sv.xr,sv.pays]),'ردیف خرید ناقص');
          warnClose(true)
        }
        $('stI').value='2.5';$('stI').dispatchEvent(new Event('input',{bubbles:true}));ACT.stNext();
        ok(F.st===idx('ds')&&!$('stI').hasAttribute('aria-invalid'),'اصلاح خطای وزن')
      }
      ACT.stBack0();row('pul').click();
      ok(sv.qa.x?.pul&&sv.qa.x.t===d,'انتخاب صریح پولی '+d);
      ACT.qaCancel();
    }
    for(const [d,choice,kind,label] of [
      ['sell','g:pz','it','سکه پارسیان'],['sell','g:abs','ab','آبشده شرطی'],
      ['buy','g:pz','xr','سکه پارسیان'],['swap','g:misc','xr','متفرقه'],
      ['ret','','xr','طلای برگشتی'],['in','a:USD','xr','دلار'],['out','a:نیم','xr','نیم سکه']
    ]){
      ACT.svItEdit({i:0});ACT.dkD({d});if(choice)ACT.dkF({id:choice});
      ok(stKind()===kind&&stTag().D[0]===d&&stTag().it===label&&!sv.qa.editRow&&!sv.qa.w,'انتخاب '+d+' '+choice);
      ACT.qaCancel();
    }
    // v139.4 خواسته صاحب اپ، مبلغ ردیف پولیِ تازه از بازار و ردیف‌های قبلی از نرخ خودشان.
    {
      const current=sv, savedMarket=GL;
      try{
        const quote={g18:24595000,mz:106540621,at:new Date().toISOString(),mt:Date.now()};
        const old={id:11991,type:'inv',no:49,rate:25950000,mz:112410210,date:todayISO(),items:[],pays:[],
          xr:[{a:'gold',t:'sell',cat:'',pul:true,ay:750,w:1,pg:25950000,n:1,amount:25950000,e:1}]};
        sv=invSv(c,old);
        const start=d=>{ACT.dkD({d});ACT.dkF({id:'g:pul'});const x=sv.qa.x;x.w='1';x.pp='';return x};
        const amount=x=>xrCalc(x,sv.rate).amount;
        for(const d of ['sell','buy']){
          GL=quote;
          const x=start(d),step=stSteps().find(s=>s.k==='mz');
          if(d==='sell')ok(xrWarn(x)?.t.includes('نرخ سند')&&!xrWarn(x)?.h.includes('نرخ روز'),'مبنای هشدار فروش پولی');
          ok(step.get()===24595000&&x.mz===106540621&&amount(x)===24595000,'پولی تازه با نرخ بازار '+d);
          ok(sv.rate===25950000&&sv.mz===112410210&&amount(sv.xr[0])===25950000,'حفظ ردیف قبلی');
          GL={...quote,g18:24599000,mz:106557948};
          sv.qa.st=stSteps().findIndex(s=>s.k==='mz');stRe();glPaint();
          ok(document.getElementById('stPv').querySelector('[data-v="24599000"]')&&num(document.getElementById('stI').value)===24595000,'به‌روزرسانی پیشنهاد بازار');
          ok(amount(x)===24595000,'حفظ نرخ انتخاب‌شدهٔ ردیف باز');
          step.set(106557948);ok(amount(x)===24599000,'مظنه واردشده');
          step.set(25950000);ok(amount(x)===25950000,'انتخاب نرخ سند');
          ACT.qaCancel();
        }
        sv.rate=8000000;sv.mz=mzOf(sv.rate);const older=start('sell');const q=stSteps().find(s=>s.k==='mz');q.set(8000000);q.set(24599000);
        ok(older.mzk==='g'&&amount(older)===24599000,'تشخیص واحد نرخ بازار با سند قدیمی');ACT.qaCancel();sv.rate=25950000;sv.mz=mzOf(sv.rate);
        ACT.svXrEdit({i:0});ok(amount(sv.qa.x)===25950000,'حفظ نرخ ردیف قبلی در ویرایش');ACT.qaCancel();
        for(const g of [null,{...quote,stale:true},{...quote,err:1},{...quote,at:new Date(Date.now()-600000).toISOString()}]){
          GL=g;ok(amount(start('sell'))===25950000,'بازار نامعتبر جایگزین نرخ سند نشود');ACT.qaCancel()
        }
        GL=quote;sv.rk='g';sv.rate=24400000;sv.mz=mzOf(sv.rate);
        ok(amount(start('buy'))===24400000,'تغییر دستی سرسند محفوظ بماند');ACT.qaCancel()
      }finally{GL=savedMarket;sv=current;svKeep();qaRe()}
    }
    // v138.4 خواسته صاحب اپ، تعویض با عیار و فی ۷۴۰، بدون تغییر خرید عادی یا نرخ دستی.
    const quoteBefore=[sv.rate,sv.mz,sv.rk];
    sv.rate=24867000;sv.mz=mzOf(sv.rate);sv.rk='g';
    for(const [id,w,amount] of [['g:pz','1.5',36803160],['g:misc','0.94',23063314]]){
      ACT.dkD({d:'swap'});ACT.dkF({id});
      const x=sv.qa.x;
      x.w=w;if(x.pz)x.cnt=2;
      const C=xrCalc(x,sv.rate),price=docGoldRate(x,C,sv.rate);
      ok(x.ay===740&&dkOfX(x)==='swap'&&C.pg===24535440&&C.amount===amount,'عیار و مبلغ تعویض '+id);
      ok(stSteps().find(s=>s.k==='mz').get()===C.pg&&price.final===C.pg&&price.basis===+w&&
        xrDet(x,C,sv.rate).includes(price.label+': '+dtT(C.pg))&&stLive().includes(fmt(C.pg)),'فی ردیف تعویض '+id);
      const row={...x,n:C.n,q750:C.q,pg:C.pg,amount:C.amount},dom=document.createElement('div');
      dom.innerHTML=d6Spec(xrDet(row,{n:C.n,pg:C.pg,amount:C.amount},sv.rate));
      ok(dom.querySelector('.gramFinal')?.textContent.includes(fmt(C.pg))&&dom.textContent.includes('فی تعویض گرم ۷۴۰'),'فی ذخیره شدهٔ تعویض '+id);
      ok(invSwapPrice(row,{...INVD,swapRate:'750'}).basis===C.q&&invSwapPrice(row,{...INVD,swapRate:'off'})===null,'حفظ تنظیم چاپ');
      const tiny={...x,w:0.1},calc=xrCalc(tiny,24867003);
      ok(docGoldRate(tiny,calc,24867003).final===24535443&&calc.amount===2453544,'فی تعویض پیش از گرد شدن');
      const typed={...x,amT:+w*24000000};
      ok(docGoldRate(typed,xrCalc(typed,sv.rate),sv.rate).final===24000000,'مبلغ دستی تعویض');
      const old={...x,ay:735};
      ok(xrCalc(old,sv.rate).pg===24369660,'حفظ عیار قبلی');
      ok(xrCalc({...x,ayw:1},sv.rate).pg===sv.rate,'اثر اختیاری روی وزن');
      ACT.qaCancel();
      ACT.dkD({d:'buy'});ACT.dkF({id});
      ok(sv.qa.x.ay===735&&xrCalc(sv.qa.x,sv.rate).pg===24369660,'خرید عادی '+id);
      ACT.qaCancel()
    }
    ACT.dkD({d:'swap'});ACT.dkF({id:'g:ab'});
    ok(sv.qa.x.ay===750,'حفظ عیار آبشده');ACT.qaCancel();
    [sv.rate,sv.mz,sv.rk]=quoteBefore;
    ACT.svItEdit({i:0});sv.qa.st=2;ACT.svXrEdit({i:0});ok(!sv.qa.k&&sv.qa.i==null&&!sv.qa.st&&stTag().D[0]==='buy','خرید');
    ACT.svPayEdit({i:1});ok(!sv.qa.x&&!sv.qa.k&&stTag().D[0]==='out','پرداخت');ACT.qaCancel();
    ACT.svItEdit({i:1});const old=sv.items.shift();ACT.qaDel();ok(sv.items[1].k==='انگشتر','حذف اشتباه');sv.qa.w='3';ok(!svFlush()&&sv.items[1].w===4,'ویرایش اشتباه');
    sv.items.unshift(old);ACT.qaCancel();warnClose(true);
    const id=(r)=>[r.k,r.t,r.a,r.nt,r.m,!!r.ab,!!r.pz,!!r.pul,r.cat||'',r.ay||0,+(r.w||0),+(r.q||0),r.cnt||0,r.pat,r.pby,r.imgs?.join(),r.ds,r.dpr,r.ck,r.ct,r.cdir,r.cv,r.cn,r.cuId,r.tn||'',r.amount||0];
    const all=()=>JSON.stringify([sv.items.map(id),sv.xr.map(id),sv.pays.map(id)]);
    for(const [list,method] of [['items','svItEdit'],['xr','svXrEdit'],['pays','svPayEdit']]){
      for(let i=0;i<sv[list].length;i++){
        const was=all(),orig=id(sv[list][i]);ACT[method]({i});
        if(!svFlush()){log.push(['blocked',list,i,document.querySelector('#toast')?.textContent]);ACT.qaCancel();warnClose(true);continue}
        if(was!==all())log.push(['changed',list,i,orig,id(sv[list][i])]);
      }
    }
    ok(!pyNew('pos').cuId&&!pyNew('hav').cuId,'انتخاب ناخواسته حساب');
    ok(bkAvH(bank).includes('Postbank.svg')&&bkAvH(sina).includes('Sina.svg'),'نشان بانک');
    for(const name of ['پست بانک','پست‌بانک','پستبانک','پست-بانک'])ok(bkNameBank(name+' (نمونه)')==='پست بانک','نام پست بانک');
    for(const name of BK_PICK)ok(bkNameBank('بانک '+name+' (نمونه)')===name,'تشخیص '+name);
    ok(!bkNameBank('مهدی'),'نام غیر بانک');
    ACT.svItEdit({i:0});sv.qa.k='گردنبند';ok(!svFlush()&&sv.items[0].k==='النگو','تغییر بی‌اجازه کالا');ACT.qaCancel();warnClose(true);
    ACT.svXrEdit({i:1});sv.qa.x.t='buy';ok(!svFlush()&&sv.xr[1].t==='sell','تغییر بی‌اجازه نوع معامله');ACT.qaCancel();warnClose(true);
    ACT.svXrEdit({i:1});sv.qa.x.q=5;svKeep();sv=JSON.parse(JSON.stringify(sv));svFix();render();ok(svFlush()&&+sv.xr[1].q===5,'بازگشایی فرم ویرایش');
    const n=sv.xr.length;GTK={w:'f',m:'dl',wt:'1',ay:750,cat:'حذف‌شده'};ok(!gkAddCore()&&sv.xr.length===n,'تبدیل جنس به آبشده');GTK=null;warnClose(true);
    ACT.svPayEdit({i:0});ACT.stFin();ACT.svItEdit({i:1});await new Promise(r=>setTimeout(r,510));ok(sv.qa.k==='گردنبند'&&sv.qa.i===1,'تأیید با تأخیر');ACT.qaCancel();
    pvStart({dir:'in',r:'200000',g:'1',xs:[{k:'USD',v:'8'}]});ACT.pvSave();const G=pvGroups(sv.pays,sv.xr).L.at(-1);ok(G&&G.x.length===2&&G.p.length===1,'مانده قبلی');
    ACT.svPvEdit({i:G.id});ok(svFlush()&&pvGroups(sv.pays,sv.xr).L.length===1,'ویرایش مانده قبلی');
    ok(svCu()===c,'حساب آزمایشی سند باز '+sv?.cuId+' / '+c.id+' '+custs.includes(c));
    const before=all(); const err=svMoneyError();const {t}=svCommit();sv=invSv(c,t);const after=all();
    if(before!==after)log.push('roundtrip');
    ok(!log.length&&!err,'تغییر ردیف '+JSON.stringify(log)+err);
    const remote=t.items[1].k;t.items[1].k='تغییر همکار';ok(svConflict(c),'تداخل سند');t.items[1].k=remote;
    // v136.4 خواسته صاحب اپ، شکست ساخت ردیف تازه نباید نسخهٔ قطعی یا طرف مقابل را حذف کند.
    const lab=invLabContact,prior=JSON.stringify([custs,entries]);
    let interrupted=false;
    try{
      invLabContact=()=>{throw Error('توقف آزمایشی')};
      svCommit()
    }catch(e){interrupted=e.message==='توقف آزمایشی'}finally{invLabContact=lab}
    ok(interrupted&&!t.del&&JSON.stringify([custs,entries])===prior,'حفظ اصل سند در خطای آماده‌سازی');
    const saved=svCommit().t;sv=invSv(c,saved);ok(all()===after&&saved.edOf===t.id,'ویرایش و بازخوانی سند');
    // v136.4 خواسته صاحب اپ، کشیدن ردیف سند قبلی و تغییر مقصد حین تأیید
    ACT.svRowDel({k:'it',i:0});
    ok(!!$('sheet').querySelector('[data-act=yes]')&&all()===after,'انتظار تأیید ردیف فروش');
    const pending=confirmCb;
    closeSheet();confirmCb=null;
    sv.items.reverse();pending();sv.items.reverse();
    ok(all()===after,'لغو حذف پس از جابه‌جایی ردیف');
    sv.xr[0].t='';let refused=false;
    try{svCommit()}catch(e){refused=e.message.includes('نوع معامله')}
    ok(refused&&!saved.del&&c.txs.filter(t=>!t.del).length===1,'رد سند ناقص پیش از تغییر سند قبلی');
  });
  // v135.2 خواسته صاحب اپ، ماندهٔ کالا، کنترل خرید در همهٔ مسیرها و فایل با/بدون عکس
  if(!STYLES)await page.evaluate(async()=>{
    const check=(v,m)=>{if(!v)throw Error(m)};
    const c={id:nid++,name:'نمونهٔ کنترل سند',grp:'مشتری',txs:[]};
    custs.push(c);sv=svBlank(c.id);sv.rate=25000000;sv.mz=mzOf(sv.rate);sv.live=0;sv.qa=qaBlank();
    const savedGL=GL;GL=null;
    const cfg=cfgRec(true);
    cfg.gstk={USD:{n:2850,at:ns()},'نیم':{n:5,at:ns()},'امامی':{n:17,at:ns()},'سکه پارسیان':{n:15,w:8.6,at:ns()}};
    // حرکت آزمایشی بعد از اصلاح انبار، مستقل از سندهای ساخته شده در آزمون قبل
    await new Promise(r=>setTimeout(r,20));
    memoClear();window.__gsc=null;
    sv.xr=[xrNew('buy','USD',{q:22,pg:70000}),xrNew('sell','امامی',{q:2,pg:44000000}),xrNew('out','نیم',{q:1}),xrNew('sell','USD',{q:500,pul:true,pg:70000})];
    sv.items=[{k:'سکه پارسیان',pz:1,cnt:2,w:0.3,ay:750,pp:5}];
    const delta=saleStockDelta(),n=k=>docStock(k,delta).n;
    check(n('USD')===2872&&n('امامی')===15&&n('نیم')===4,'مانده مستقل دلار، نیم و امامی');
    check(n('سکه پارسیان')===13&&docStock('سکه پارسیان',delta).w===8.3,'تعداد و وزن پارسیان');
    check(srTopHTML(srQ('دلار'),['sell','buy']).includes(qFmt(2872)),'دلار در تشخیص');
    const before=svSig();sv.qa={x:xrNew('sell','USD',{q:1350})};
    check(docStockBar(sv.qa).includes(qFmt(1522))&&svSig()===before,'پیش‌بینی مانده بدون تغییر سند');
    sv.qa={x:{...sv.xr[0],i:0}};check(docStock('USD',saleStockDelta()).n===2850,'ویرایش بدون دو بار شمردن');
    const x=xrNew('buy','gold',{cat:'آبشده',w:10,ay:748,mz:mzOf(26500000),mzk:'mz'});
    sv.xr=[x];sv.items=[];sv.qa=qaBlank();
    check(xrWarn({...x}).hard&&svMoneyError().includes('خام'),'قیمت خطرناک پیش از هشدار تکراری');
    check(buyQuoteError({...x,amT:220000000})?.field==='mz','مبلغ دستی نباید مظنهٔ نادرست را پنهان کند');
    check(!buyQuoteError({...x,mz:sv.mz})&&buyQuoteError({...x,mz:sv.mz+1})?.price===sv.mz+1,'مرز دقیق مظنهٔ خام');
    const oldCount=c.txs.length;let blocked=false;
    try{svCommit()}catch(e){blocked=e.message.includes('خام')}
    check(blocked&&c.txs.length===oldCount,'رد ثبت مستقیم پیش از تغییر حساب');
    sv.qa={...qaBlank(),x:{...x},d:'buy'};sv.qa.choice=docChoice(sv.qa);render();
    window.__wauto=1;check(!svAuto('bg')&&sv.xr.length===1&&!c.txs.length,'ثبت خودکار خرید گران');
    check(!$('wrnp')?.querySelector('.wrngo'),'خطای مسدودکننده قابل رد کردن نیست');warnClose(true);
    sv.qa=qaBlank();sv.xr=[];
    check(!buyQuoteError({...x,mz:0})&&!buyQuoteError({...x,t:'sell'})&&!buyQuoteError({...x,cat:'مرجوعی'}),'نرخ معتبر، فروش و برگشت');
    check(buyQuoteError({...x,mz:0,amT:260000000})?.field==='amT','مبلغ دستی بالاتر از خام');
    check(!buyQuoteError({...x,mz:0,ay:900,pz:1,cat:'پارسیان',w:.15,amT:4500000}),'خرید پارسیان ۹۰۰');
    check(!buyQuoteError({...x,mz:0,cat:'متفرقه',ay:735,amT:250000000}),'کسر قراردادی خرید');
    GL={at:ns(),g18:23500000,mz:mzOf(23500000)};
    check(buyQuoteError({...x,mz:0})?.live,'کنترل نرخ تازه');
    GL.stale=true;check(!buyQuoteError({...x,mz:0}),'بازار کهنه مبنای رد نیست');GL=savedGL;
    sv.qa.d='buy';ACT.dkF({id:'g:missing'});check(!sv.qa.x,'کلید اشتباه نباید متفرقه شود');warnClose(true);
    check(!srGid('x:gold:نام ناشناخته')&&srGid('x:gold:متفرقه')==='g:misc'&&srGid('x:gold:انگشتر:سفید',new Set(['انگشتر:سفید']))==='k:انگشتر:سفید','نوع کالای شرح قبلی');
    c.txs.push({type:'inv',xr:[{a:'gold',cat:'آبشده',sh:1,ds:'آزمون شرطی'},{a:'gold',pul:true,ds:'آزمون پولی'},{a:'USD',pul:true,ds:'آزمون ارز پولی'}]});DSIX=null;
    const matches=srDs(srQ('آزمون'));
    check(matches.some(v=>v.gid==='g:abs'&&v.d==='آزمون شرطی')&&matches.some(v=>v.gid==='g:pul'&&v.d==='آزمون پولی')&&!matches.some(v=>v.d==='آزمون ارز پولی'),'شرح نباید به تحویل عادی تبدیل شود');
    c.txs.pop();DSIX=null;
    check(docIdentityError({pays:[{m:'unknown',amount:1}]})&&docIdentityError({cuId:4,pays:[{m:'cust',cuId:4,amount:120}]}),'نوع یا مقصد نامعتبر');
    const p={m:'cust',cuId:c.id,amount:100,dir:'out'};sv.qa={p};
    check(stSteps().find(s=>s.k==='cuId').set('missing')===false&&p.cuId===c.id,'مقصد حذف‌شده');
    warnClose(true);sv.qa=qaBlank();
    const iso=todayISO(),id=nid++,bid=nid++,r={id,bid,name:'آزمون',code:'0007',tn:'00010',iban:'00023',bank:'نمونه',amount:45000,st:'ok',src:'بانک',imgs:['r1','r2']};
    const G=[{name:r.src,rows:[r]}];batches.push({id:bid,date:iso,closed:true,items:[r]});
    const {refs}=dayPack(iso,{G,FS:[]});check(refs.length===2,'عکس‌های واریزی انتخاب‌شده');
    const real=imgGet,canvas=document.createElement('canvas'),pic=canvas.toDataURL(),requests=[];
    try{
      imgGet=async k=>{if(!r.imgs.includes(k))return real(k);requests.push(k);return pic};
      INVNOPH=1;const text=await dayReport(iso,G,[],null,null,refs);
      check(!requests.length&&!text.includes('<figure>')&&text.includes('<!--phn:2-->'),'PDF بدون عکس');
      INVNOPH=0;const pdf=await dayReport(iso,G,[],null,null,refs);
      check(requests.join(',')==='r1,r2'&&pdf.split('<figure>').length===3,'PDF با عکس '+JSON.stringify([requests,pdf.split('<figure>').length]));
      const plain=dayXlsx(iso,G,[]),withPics=dayXlsx(iso,G,[],await dayImages(refs));
      const decode=b=>new TextDecoder().decode(b);
      check(decode(plain).includes('rightToLeft="1"')&&decode(plain).includes('00010')&&!decode(plain).includes('xl/media/'),'Excel بدون عکس');
      check(decode(withPics).includes('xl/media/r2.jpg')&&decode(withPics).includes('رسیدها'),'Excel با عکس');
      imgGet=async k=>r.imgs.includes(k)?null:real(k);
      check(await dayImages(refs).then(()=>false,e=>!!e.reportMsg),'خطای عکس گم‌شده');
    }finally{imgGet=real;INVNOPH=0;batches.pop();window.__wauto=0}
  });
  // v139.5 خواسته صاحب اپ، خطاب مشتری در چاپ و جداکنندهٔ تلفن فرم حساب
  if(!STYLES)await page.evaluate(()=>{
    for(const [name,title,expected] of [
      ['حسین نمونه','','جناب آقای حسین نمونه'],['خدیجه نمونه','','سرکار خانم خدیجه نمونه'],
      ['آقای حسن نمونه','جناب آقای','جناب آقای حسن نمونه'],['خانم نمونه','','سرکار خانم نمونه'],
      // v140.4 خواسته صاحب اپ، نمونهٔ مهلا با و بدون عنوان در تمام قالب‌های چاپ
      ['مهلا نمونه','','سرکار خانم مهلا نمونه'],['مَهـلا نمونه','','سرکار خانم مَهـلا نمونه'],
      ['مه‌لا نمونه','','سرکار خانم مه‌لا نمونه'],['مهلا‌نمونه','','سرکار خانم مهلا‌نمونه'],
      ['کیان نمونه','','جناب آقای کیان نمونه'],['كيان نمونه','','جناب آقای كيان نمونه'],
      ['خانم مهلا نمونه','سرکار خانم','سرکار خانم مهلا نمونه'],['جناب آقای آقای کیان نمونه','','جناب آقای کیان نمونه'],
      ['نام آزمایشی','خانم','سرکار خانم نام آزمایشی'],['نام آزمایشی','آقای','جناب آقای نام آزمایشی'],
      ['مهلا نمونه','دکتر','دکتر مهلا نمونه'],['نام نامشخص','','نام نامشخص'],
      ['رجب پاکزاد','','جناب آقای رجب پاکزاد'],['آرزو نمونه','','سرکار خانم آرزو نمونه'],
      ['سرکار خانوم مریم نمونه','خانم','سرکار خانم مریم نمونه'],['آقاي رجب پاکزاد','','جناب آقای رجب پاکزاد'],
      ['فروشگاه نمونه','','فروشگاه نمونه']]){
      for(const prof of ['buy','sale','ab','pul','rcp']){
        const {c,t}=invSample(prof);c.name=name;c.title=title;
        const text=invDoc(c,t,{prof}),heads=new DOMParser().parseFromString(text,'text/html').querySelectorAll('.cu > .f:first-child > b');
        if(!heads.length||[...heads].some(e=>e.textContent!==expected)||c.name!==name||c.title!==title)throw Error('خطاب در چاپ '+prof)
      }
    }
    const p=document.createElement('input');
    for(const v of ['۰۹۱۲۰۰۰۰۰۰۰','+98 912 000 0000','0912-000-0000']){
      p.value=v;
      if(cuMobileInput(p)!=='09120000000'||p.value!=='0912-000-0000')throw Error('تلفن حساب')
    }
    // v140.5 خواسته صاحب اپ، اولین ورودی تلفن حساب، اصلاح و حفظ تشخیص تکراری.
    p.value='';
    const enter=v=>{p.value=v;cuMobileInput(p,{data:v,inputType:'insertFromPaste'})};
    enter('تاریخ ۱۴۰۵/۰۵/۰۵ تلفن ۰۹۳۷ ۰۰۰ ۸۲۰۳ کد ۱۲۳۴');
    if(p.value!=='0937-000-8203'||p.cuPhoneError)throw Error('متن مخاطب');
    enter('12345678901234567890123');
    if(!p.cuPhoneError||p.value!=='0937-000-8203')throw Error('عدد طولانی');
    enter('09370008203 و 09120000000');
    if(!p.cuPhoneError)throw Error('چند تلفن');
    enter('+98 912 000 0000');
    if(p.value!=='0912-000-0000'||p.cuPhoneError)throw Error('اصلاح تلفن');
  });
  // v135.3 خواسته صاحب اپ، اثر مالی فقط با تیک تأیید مدیر و اصلاح در همان سند
  if(!STYLES)await page.evaluate(()=>{
    const check=(v,m)=>{if(!v)throw Error(m)};
    const c={id:nid++,name:'آزمون تأیید خرید',grp:'مشتری',txs:[]};
    const cfg=cfgRec(true),saved=cfg.docRules,adminUser=ME,market=GL;
    const active=()=>c.txs.filter(t=>!t.del);
    const stock=()=>gdStockAll().get('آبشده')?.w||0;
    const approve=()=>{check($('drAccept'),'تیک تأیید موجود نیست');$('drAccept').click();ACT.warnGo()};
    try{
      closeSheet();warnClose(true);GL=null;svtSet([]);custs.push(c);memoClear();window.__gsc=null;
      sv=svBlank(c.id);sv.rate=25000000;sv.mz=mzOf(sv.rate);sv.live=0;sv.qa=qaBlank();
      PARENT.sell='cust';cur='sell';svKeep();render();
      const pz=xrNew('buy','gold',{cat:'پارسیان',pz:1,cnt:2,w:.15,ay:900});
      // v135.7 خواسته صاحب اپ، فهرست موجودی فقط در فروش و پرداخت
      for(const d of ['buy','in','swap','sell','out']){
        const show=d==='out'||d==='sell',t=d==='swap'?'buy':d;
        sv.qa={...qaBlank(),d};
        const menu=document.createElement('div');menu.innerHTML=dkList();
        check(!!menu.querySelector('.dkst b')===show,'مانده در انتخاب کالا برای '+d);
        // v139.5 خواسته صاحب اپ، ریز موجودی فقط در آبشده و ربع، نیم و امامی
        for(const row of [pz,xrNew(t,'USD'),...['امامی','ربع','نیم','بهار','گرمی'].map(k=>xrNew(t,k)),xrNew(t,'gold',{cat:'متفرقه'}),xrNew(t,'gold',{cat:'انگشتر'}),xrNew(t,'gold',{cat:'آبشده'})]){
          const a=sv.qa={...qaBlank(),d,x:{...row,t}};
          const steps=stSteps(),first=steps[0]?.k,stock=row.cat==='آبشده'?'pc':['ربع','نیم','امامی'].includes(row.a)?'stockLot':'';
          check((show&&stock)?first===stock:!steps.some(z=>['pc','stockLot'].includes(z.k)),'پله موجودی '+d+' '+(row.cat||row.a));
          if(show&&!stock){
            const tree=document.createElement('div');tree.innerHTML=stHTML();
            check(!tree.querySelector('.lotList')&&tree.querySelector('.docStock b')?.textContent===gdStkTx(row.a==='gold'?gtGK(row):row.a,docStock(row.a==='gold'?gtGK(row):row.a,saleStockDelta())),'جمع موجودی '+d+' '+(row.cat||row.a))
          }
          if(!show)check(!docStockBar(a),'مانده در ورودی '+d);
        }
      }
      const oldSale=sv.qa={...qaBlank(),k:'سکه پارسیان',pz:1,cnt:'2',w:'0.3',st:2,stMax:3,stockStep:2,stockLot:'old'};
      stHTML();stHTML();
      check(stSteps()[oldSale.st].k==='w'&&oldSale.stMax===2&&oldSale.stockLot==='old'&&oldSale.w==='0.3','حفظ پله و پیوند پیش‌نویس فروش');
      const pay=xrNew('out','نیم'),lot=saleLotStep({x:pay})[0],src=JSON.stringify(pay);
      check(lot?.k==='stockLot'&&lot.tbl(lot.opts(''),'').includes('lotView')&&lot.set('نامعتبر')===false&&JSON.stringify(pay)===src,'فهرست پرداخت فقط خواندنی');
      const draft=sv.qa={...qaBlank(),d:'buy',x:xrNew('buy','gold',{cat:'متفرقه',w:'2.56',ay:735}),st:1,stMax:2,stockStep:1};
      stHTML();stHTML();
      check(stSteps()[draft.st].k==='w'&&draft.stMax===1&&draft.x.w==='2.56','حفظ پله و وزن پیش‌نویس خرید قبلی');
      sv.qa=qaBlank();
      const x=xrNew('buy','gold',{cat:'آبشده',w:10,ay:750,mz:116000000,mzk:'mz',img:'img1',imgs:['img1']});
      sv.xr=[x];svKeep();
      const w=stock(),amount=xrCalc(x,sv.rate).amount;
      cfg.docRules={buy:{mode:'warn'}};
      check(!xrWarn(x).hard&&buyQuoteError({...x,amT:260000000})?.code==='manual','اولویت توقف فی دستی بر هشدار مظنه');
      cfg.docRules={buy:{mode:'off'},rawRate:{mode:'off'}};
      check(!buyQuoteError(x)&&!docReviewIssues().length,'خاموش کردن مستقل دو کنترل');
      cfg.docRules={buy:{mode:'stop',limit:8},rawRate:{mode:'warn'}};
      check(!buyQuoteError(x)&&!docReviewIssues().length,'حد مجاز قابل تنظیم');
      cfg.docRules={temporary:false};
      check(svMoneyError(true)&&!tempAllowed(),'ثبت موقت خاموش');
      cfg.docRules={temporary:true};
      ME={...adminUser,role:'staff',perms:DEF_STAFF.slice()};check(!tempAllowed()&&!svMoneyError(true)&&svMoneyError(),'همکار فقط می‌تواند درخواست بفرستد');
      // v138.5 خواسته صاحب اپ، دسترسی قیمت اجازهٔ ثبت خودکار نیست.
      ME.perms.push('quoteSelf');check(!tempAllowed()&&!svMoneyError(true)&&svMoneyError(),'همکار مجاز هم باید تأیید کند');ME=adminUser;
      const ay=x.ay;x.ay=200;check(svMoneyError(true).includes('عیار'),'عیار نامعتبر قابل رد کردن نیست');x.ay=ay;
      sv.reviewHold=1;svKeep();check(!svMoneyError(true)&&svMoneyError(),'فقط ادامه به تسویه');
      check(!svAuto('bg')&&!active().length&&!cuBal(c).R&&stock()===w,'پس‌زمینه بدون تأیید');
      svFinish();check($('drAccept')&&$('wrnp').querySelector('.wrngo').disabled,'ثبت بدون تیک غیرفعال است');
      ACT.warnGo();check(!active().length,'نادیده گرفتن فراخوانی بدون تیک');warnClose(true);
      svFinish();x.w=12;approve();check(!active().length,'تغییر ردیف حین تأیید');x.w=10;warnClose(true);
      svFinish();approve();ACT.warnGo();
      const t=active()[0];
      check(active().length===1&&t.review?.issues[0]?.code==='buy'&&t.review.user===ME.id&&docReviewList().some(z=>z.t===t),'ثبت یک‌باره و علامت خرید');
      check(cuBal(c).R===amount&&Math.abs(stock()-w-10)<.0001,'اثر موقت روی حساب و موجودی');
      sv=invSv(c,t);sv.sig0=svSig();sv.xr[0].mz=0;svKeep();cur='sell';render();
      check(!svAuto('bg')&&active()[0]===t,'اصلاح بدون تأیید جای سند قبلی نمی‌نشیند');
      svFinish();approve();
      check(active().length===1&&active()[0].no===t.no&&!active()[0].review&&!docReviewList().some(z=>z.c===c),'برداشتن علامت با اصلاح همان شماره');
      check(cuBal(c).R===250000000&&Math.abs(stock()-w-10)<.0001,'پس از اصلاح فقط یک‌بار حساب شود');
    }finally{ME=adminUser;GL=market;cfg.docRules=saved;warnClose(true)}
  });
  // v135.4 خواسته صاحب اپ، سندهای روز و مالک واقعی حتی با تاریخچه ناقص، تکرار و ویرایش
  if(!STYLES)await page.evaluate(async()=>{
    SY.boot=false;while(SY.busy)await new Promise(r=>setTimeout(r,40));GL=null;
    const day=isoAdd(todayISO(),-1),ts=day+'T10:00:00.000Z',after=ns(),by=who(),authorId=ME.id;
    const base={type:'inv',by,authorId,items:[],pays:[],date:day,at:ts};
    const buy={a:'gold',cat:'آبشده',t:'buy',amount:200000000,w:8,ay:750,n:8};
    const c={id:101,name:'نمونهٔ خرید',grp:'مشتری',txs:[]};
    const t=(id,no,tx)=>({...base,id,no,xr:[{...buy}],...tx});
    c.txs=[t(10,4400),t(11,4404),t(12,4405,{del:true,xr:[],pays:[{m:'cash',amount:100}]}),t(13,4405,{edOf:12,by0:by,by:'ویرایشگر',at:after,at0:ts}),t(14,4407,{items:[{k:'النگو',w:1,tot:25000000}],disc:20000}),t(15,4409,{at:after}),t(16,4417,{del:true}),t(17,4418,{lk:true}),t(18,4419,{draft:true}),t(19,4420,{date:todayISO()}),t(20,4421,{by:'همکار دیگر',authorId:authorId+1})];
    const row=(id,tt,old)=>({id,type:'cust',user:tt.by,actorId:tt.authorId,cu:c.id,tx:tt.id,bill:hsBill(tt,old),summary:invTitle(tt),detail:c.name,ts:tt.at});
    closeSheet();custs=[c];audit=[row(1,c.txs[0]),row(2,c.txs[2]),row(3,c.txs[3],c.txs[2]),row(4,c.txs[4]),row(5,c.txs[5]),row(6,c.txs[6]),row(7,c.txs[9]),row(8,c.txs[10]),row(9,c.txs[0])];
    Object.assign(HS,{f:day,t:day,init:1,us:[by],ks:[],kind:'buy',ev:'all',q:'',srv:null});histTab='ev';memoClear();go('audit');
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const list=()=>hsFilt(hsRange()),nos=()=>list().map(x=>x.bill.no).sort().join();
    check(nos()==='4400,4404,4405,4407,4409','شماره سندهای دیروز');
    check(nos()===myTradeRows(day).filter(z=>z.t.authorId===ME.id&&z.b).map(z=>z.t.no).sort().join(),'گزارش شخصی');
    check(hsExRows().length===5&&list().every(x=>hsDay(x)===day),'تاریخ و خروجی خرید');
    check(tlFind(list().find(x=>x.bill.no===4405))?.tx===13,'پیوند آخرین نسخه');
    // v136.5 خواسته صاحب اپ، نوار تاریخ خرید و واریز در جای ثابت، با شمارندهٔ همان فهرست
    const top=()=>['.hsPaySwitch','.hsPayDate','.hsPayCard','#hsQ'].map(s=>document.querySelector('#view '+s).getBoundingClientRect().top);
    check(document.querySelector('#view .hsBuyCount').textContent.includes('۵'),'شمارنده');
    const before=top();ACT.hsKind({v:'buyPay'});
    check(top().every((v,i)=>Math.abs(v-before[i])<1),'جهش به واریز');
    ACT.hsKind({v:'buy'});check(top().every((v,i)=>Math.abs(v-before[i])<1)&&nos()==='4400,4404,4405,4407,4409','بازگشت به خرید');
    HS.kind='sell';check(nos()==='4407','سند ترکیبی');
    // v136.4 خواسته صاحب اپ، جستجوی کالای ثبت‌شده و شرح آن روی نسخهٔ فعلی سند
    HS.q='النگو';check(nos()==='4407','جستجوی کالای فروش');
    c.txs[3].xr[0].ds='زردیس و لوکس';c.txs[3].no0=3754;
    HS.kind='buy';HS.q='زرديس';check(nos()==='4405','جستجوی شرح خرید پس از ویرایش');
    HS.q='۳۷۵۴';check(nos()==='4405','شمارهٔ پیش از رفع تکرار');
    HS.q='';
    HS.kind='bill';check(list().length===5,'فاکتور بدون تکرار');
    HS.q='۴۴۰۴';check(nos()==='4404','جستجوی شماره');
    HS.q='';HS.kind='all';check(!list().some(x=>x.bill.edit)&&list().some(x=>x.bill.no===4420),'رویداد مستقل از تاریخ سند');
    HS.f=HS.t=todayISO();check(list().some(x=>x.bill.edit),'زمان ویرایش امروز');HS.f=HS.t=day;
    HS.kind='buy';HS.us=[];check(list().length===6,'همه همکاران');
    HS.us=[by];HS.srv={k:hsKey(),rows:[row(10,c.txs[1]),audit[0]]};
    check(nos()==='4400,4404,4405,4407,4409','ادغام با بایگانی');
    audit=[];HS.srv=null;HS.kind='all';
    check(nos()==='4400,4404,4405,4407,4409'&&list().every(x=>x._derived&&x._s&&hsX(x.id))&&!audit.length,'سند بدون رخداد فقط در نمایش');
    audit=[row(10,c.txs[1])];check(list().length===5&&list().filter(x=>x._derived).length===4,'جایگزینی با رخداد واقعی');
  });
  // v136.4 خواسته صاحب اپ، لمس روی نام با صفحه‌کلید باز، بدون کلیک ثانویهٔ اندروید
  if(!STYLES)await page.evaluate(async()=>{
    SY.boot=false;closeSheet();GL=null;
    const c={id:50117,name:'آزمایش شرح',grp:'مشتری',txs:[]};
    custs.push(c);memoClear();go('custs');ACT.svNew({cu:c.id,fresh:1});
    sv.live=0;sv.rate=24620000;sv.mz=mzOf(sv.rate);svKeep();render();
    const check=(v,k)=>{if(!v)throw Error('شرح کالا · '+k)};
    for(const d of ['sell','buy']){
      ACT.dkD({d});ACT.dkF({id:'g:pz'});
      const o=sv.qa.x||sv.qa;o.cnt=1;o.w='.05';
      sv.qa.st=stSteps().findIndex(s=>s.k==='ds');stRe();
      const input=$('stI');
      const write=q=>{input.value=q;input.dispatchEvent(new Event('input',{bubbles:true}))};
      const selected=n=>[...$('stTk').querySelectorAll('[aria-pressed=true]')].some(b=>b.dataset.v===n);
      write('زردی');
      input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}));
      check(tkCur()?.tko===o,'ثبت واژهٔ در حال تایپ');
      const pick=async (n,mode)=>{
        const b=$('stTk').querySelector('[data-v="'+n+'"]');
        b.scrollIntoView({block:'center',behavior:'instant'});
        const pt=()=>{const r=b.getBoundingClientRect();return new Touch({target:b,identifier:8,clientX:r.left+r.width/2,clientY:r.top+r.height/2})};
        for(let i=0;i<60&&!b.contains(document.elementFromPoint(pt().clientX,pt().clientY));i++)await new Promise(requestAnimationFrame);
        const p=pt(),send=(type,t=p)=>b.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:type==='touchstart'||type==='touchmove'?[t]:[],changedTouches:[t]}));
        send('touchstart');
        if(mode==='paint')write('زردی');
        if(mode==='move')send('touchmove',new Touch({target:b,identifier:8,clientX:p.clientX,clientY:p.clientY+22}));
        send(mode==='cancel'?'touchcancel':'touchend')
      };
      await pick('زردیس','cancel');await pick('زردیس','move');check(!o.ds,'لغو و پیمایش');
      await pick('زردیس','paint');check(o.ds==='زردیس'&&selected('زردیس')&&!input.value,'تأیید نام موجود');
      write('لوکس');check(selected('زردیس'),'حفظ تیک قبلی حین جستجو');
      await pick('لوکس');check(o.ds==='زردیس و لوکس'&&selected('لوکس'),'انتخاب دوم');
      await pick('زردیس');check(o.ds==='لوکس'&&!selected('زردیس'),'برداشتن فقط یک تیک');
      check((draftLS.get('m_svd').qa.x||draftLS.get('m_svd').qa).ds==='لوکس','حفظ انتخاب در پیش‌نویس');
      ACT.qaCancel()
    }
  });
  // v137.6 خواسته صاحب اپ، شرح خرید متفرقه بدون پرش و بدون ثبت تکهٔ جستجو.
  if (!STYLES) {
    await page.evaluate(()=>{
      SY.boot=false;closeSheet();GL=null;
      const c={id:50118,name:'نمونهٔ متفرقه',grp:'مشتری',txs:[]};
      custs.push(c);memoClear();go('custs');ACT.svNew({cu:c.id,fresh:1});
      sv.live=0;sv.rate=24620000;sv.mz=mzOf(sv.rate);svKeep();render();
      ACT.dkD({d:'buy'});ACT.dkF({id:'g:misc'});
      sv.qa.x.w='1.32';sv.qa.st=stSteps().findIndex(s=>s.k==='ds');stRe()
    });
    const input=page.locator('#stI');
    if(await page.locator('#qa .tkConfirm').count())throw Error('شرح خرید متفرقه · تیک جدا');
    await input.fill('انگش');
    // v138.4 خواسته صاحب اپ، شرح بدون کادر جدید و با نشانگر در خود ورودی.
    await input.evaluate(i=>{
      const css=getComputedStyle(i),r=i.getBoundingClientRect(),tick=$('stTk').querySelector('[data-act="stTk"] i');
      if(!i.closest('.tkQuery')||css.boxShadow!=='none'||parseFloat(css.borderTopWidth)||css.backgroundColor!=='rgba(0, 0, 0, 0)'||i.dir!=='rtl'||document.activeElement!==i||r.bottom>tick.getBoundingClientRect().top)
        throw Error('قاب اضافه یا همپوشانی شرح و اولین تیک')
    });
    const ring=page.locator('#stTk [data-v="انگشتر"]').first();
    // v138.0 خواسته صاحب اپ، تغییر تایپ در حین لمس مربع اول هم باید یک‌بار انتخاب کند
    await ring.locator('i').click({timeout:3500});
    await page.evaluate(()=>{
      if(sv.qa.x.ds!=='انگشتر')throw Error('اولین تیک شرح');
      const i=$('stI');
      if($('view').scrollTop>1||i.closest('.st3').getAnimations().length)throw Error('جابجایی فیلد شرح');
      const change=value=>{i.value=value;i.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertCompositionText'}))};
      document.querySelector('#stTk [data-v="انگشتر"]').click();
      change('انگش');
      const tick=document.querySelector('#stTk [data-act="stTk"] i'),r=tick.getBoundingClientRect();
      const point={clientX:r.x+r.width/2,clientY:r.y+r.height/2,identifier:9};
      const touch=(type,touches)=>{
        const e=new Event(type,{bubbles:true,cancelable:false});
        Object.defineProperties(e,{touches:{value:touches},changedTouches:{value:[point]}});
        tick.dispatchEvent(e)
      };
      touch('touchstart',[point]);change('انگشتر');touch('touchend',[])
    });
    await page.evaluate(()=>{
      if(tkCur()?.tko!==sv.qa.x||sv.qa.x.ds!=='انگشتر'||$('stI').value!==''||sv.qa.dq||document.activeElement!==$('stI'))
        throw Error('شرح خرید متفرقه · انتخاب مستقیم و پاک‌سازی جستجو')
    });
    await input.fill('گوش');
    await page.locator('#stTk [data-v="گوشواره"] i').first().click({timeout:3500});
    await input.fill('پلاک');await input.press('Enter');
    await page.evaluate(()=>{
      const x=sv.qa.x;
      if(tkCur()?.tko!==x||x.ds!=='انگشتر و گوشواره و پلاک'||+x.w!==1.32||+x.ay!==735)
        throw Error('شرح خرید متفرقه · اشکال در تأیید چند نام');
      ACT.stNext();
      if(stSteps()[sv.qa.st]?.k!=='ay'||x.ds.includes('انگش و'))throw Error('شرح خرید متفرقه · بعدی');
      ACT.qaCancel()
    })
  }
  // تسویهٔ باز هنگام همگام‌سازی، انتخاب محدود، حذف مقصد حین ورود مبلغ
  if(!STYLES)await page.evaluate(async()=>{
    SY.boot=false;while(SY.busy)await new Promise(r=>setTimeout(r,40));GL=null;
    closeSheet();const c={id:103,name:'نمونهٔ تسویه',grp:'مشتری',txs:[]};custs.push(c);
    ME={...ME,role:'staff',perms:['debt','doc','docEd','v2','v3','v4']};applyPerms();
    go('custs');ACT.svNew({cu:c.id,fresh:1});sv.live=0;sv.rate=25000000;sv.mz=mzOf(sv.rate);sv.items=[{k:'دستبند',w:.112,ay:750,pp:0}];svKeep();render();ACT.svSave();
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const b={id:391,name:'بانک نمونه',grp:'بانک',txs:[]};
    const hidden={id:'0054',sys:'gacHidden',payBank:'بانک دیگر',txs:[]};
    for(const m of ['pos','hav']){
      ACT.ckM({m});check($('ckPl')&&$('ckS'),'فهرست خالی');
      $('ckS').value='نمونه';$('ckS').oninput();
      custs.push(b,hidden);remoteRefresh();
      const find=id=>document.querySelector('#ckPl [data-act="ckSrc"][data-id="'+id+'"]');
      check(find(391)&&!find('0054')&&$('ckS').value==='نمونه','به‌روزرسانی با حفظ جستجو');
      $('ckS').value='';$('ckS').oninput();
      check(find('0054')&&!find('0054').querySelector('.ckbv')&&!shopBankLookup('0054')&&!bkCus().includes(hidden),'حفظ دسترسی');
      ACT.ckSrc({id:'0054'});check(CK.srcId==='0054'&&$('posD'),'شناسه مقصد');
      // v136.3 خواسته صاحب اپ، نمایش مشخصات کنار حساب محدود فقط در حواله و با تیک روشن
      const info=()=>document.querySelector('#sheet .shopHead .shopInfo');
      check(!!info()===(m==='hav'),'دکمه مشخصات کنار حساب انتخاب‌شده');
      if(m==='hav'){
        const original=api,prior=ME.perms,details={id:hidden.id,name:hidden.payBank,records:[{holder:'دارنده نمونه',acct:'00123'}]};
        try{
          api=async(path,o)=>{check(path==='/api/settlement-bank'&&o.id===hidden.id,'نشانی و حساب');return details};
          const before=JSON.stringify(CK);
          await ACT.shopInfo({id:hidden.id});
          check($('shopDetails')?.textContent.includes('00123')&&JSON.stringify(CK)===before,'نمایش بدون تغییر حواله');
          const removed=new Promise(resolve=>$('shopDetails').addEventListener('close',resolve,{once:true}));
          ME.perms=[...prior,'x:bankInfo'];ckRefreshBanks();
          check(!$('shopDetails')?.open&&!info()&&!shopBankLookup(hidden.id)&&CK.srcId===hidden.id,'بستن مجوز هنگام تسویه');
          await removed;
          ME.perms=prior;ckRefreshBanks();check(info(),'فعال‌سازی دوباره');
          const reading=ACT.shopInfo({id:hidden.id});
          ME.perms=[...prior,'x:bankInfo'];ckRefreshBanks();await reading;
          check(!$('shopDetails'),'پاسخ دیرهنگام بعد از لغو دسترسی');
          ME.perms=prior;ckRefreshBanks();await ACT.shopInfo({id:hidden.id});
          check($('shopDetails')?.open,'باز شدن دوباره اطلاعات بانک');
          hidden.payBank='بانک با نام تازه';shopBankRefresh(ckBkL().find(o=>o.id===hidden.id));
          check(!$('shopDetails')?.open,'بسته شدن مشخصات قدیمی پس از تغییر نام بانک');
          hidden.payBank=details.name;
          check(!JSON.stringify(hidden).includes('00123'),'عدم ذخیره مشخصات در حساب محدود')
        }finally{ME.perms=prior;api=original}
      }
      $('ckA').value='1,200,000';
      custs.pop();remoteRefresh();ACT.ckAdd();
      check(!sv.pays.length&&CK.pl&&CK.amount===1200000&&!CK.srcId,'عدم تغییر خودکار مقصد');
      custs.pop();CK={m:''};ckRe()
    }
    custs.push(hidden);
    ACT.ckM({m:'pos'});ACT.ckSrc({id:'0054'});ACT.ckAdd();
    check(sv.pays[0]?.cuId==='0054'&&!svErr(),'تسویه با بانک محدود');
    const {t}=svCommit();
    check(t.pays[0].amount===2800000&&t.pays[0].settleOnly&&!hidden.txs.length,'ثبت بدون تغییر حساب پنهان');
    // v140.4 خواسته صاحب اپ، حساب تسویهٔ محدود هنگام ویرایش رسید سند هم قابل انتخاب است.
    closeSheet();CK=null;
    for(const m of ['hav','pos']){
      sv=invSv(c,t);
      const old={m,bk:1,cuId:hidden.id,cuName:hidden.payBank,amount:46300000,img:'old',imgs:['old']};
      sv.pays=[old];render();ACT.svPayEdit({i:0});ACT.stGo({i:0});
      const selector='#stPk [data-act="stPickV"][data-v="0054"]';
      const pick=()=>document.querySelector(selector);
      check(pick()?.classList.contains('on')&&!pick().querySelector('.stpv')&&
        document.querySelector('#qa .stp b')?.textContent===hidden.payBank,'نام بانک انتخاب‌شده بدون مانده');
      const p=sv.qa.p;p.imgs=[...p.imgs,'new'];
      ME.perms.push('x:payBank');ckRefreshBanks();ACT.pySave();
      check(!pick()&&sv.qa.p===p&&sv.pays[0]===old&&xrPh(old).length===1,'مجوز لغوشده در حین افزودن عکس');
      warnClose(1);ME.perms.pop();ckRefreshBanks();
      check(pick()&&sv.qa.p===p&&p.amount===46300000,'بازگشت مقصد بدون از دست دادن عکس و مبلغ');
      ACT.stPickV({v:hidden.id});ACT.pySave();
      const saved=sv.pays[0];
      check(saved!==old&&saved.m===m&&saved.cuId===hidden.id&&saved.amount===46300000&&
        xrPh(saved).join(',')==='old,new'&&!hidden.txs.length,'ثبت عکس قبلی و جدید با همان حساب محدود')
    }

  });
  if (STYLES) fs.writeFileSync(STYLES, JSON.stringify(out));
} catch (e) { fail.push(String(e && e.stack || e)); }
finally { if (browser) await browser.close(); srv.kill(); fs.rmSync(DATA, { recursive: true, force: true }); }
if (fail.length) { console.error('SMOKE FAILED:\n' + [...new Set(fail)].join('\n')); process.exit(1); }
console.log('smoke ok: ' + VIEWS.length + ' صفحه بدون خطا');
