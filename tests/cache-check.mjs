// v137.1 خواسته صاحب اپ، خواندن نسخهٔ قبلی، ذخیرهٔ امن و توقف در خرابی حافظه، فقط در مرورگر آزمایشی
import assert from 'node:assert/strict';
export async function checkCache(browser,base) {
  const page=await browser.newPage({serviceWorkers:'block'});
  try {
    await page.route(u=>!String(u).startsWith(base+'/'),r=>r.abort());
    await page.goto(base+'/api/status');
    await page.evaluate(async()=>{
      localStorage.setItem('m_entries',JSON.stringify([{id:771,name:'آزمایش',iban:'IR-DEMO-771',amount:125}]));
      localStorage.setItem('m_pend',JSON.stringify({'entries|771':null}));
      localStorage.setItem('m_atdp','{}');
      localStorage.setItem('m_kvf','["m_custs"]');
      await new Promise((ok,fail)=>{
        const req=indexedDB.open('motalla_kv',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('kv');
        req.onerror=()=>fail(req.error);
        req.onsuccess=()=>{
          const db=req.result,tx=db.transaction('kv','readwrite');
          tx.objectStore('kv').put(JSON.stringify([{id:882,name:'نمونه',txs:[]}]),'m_custs');
          tx.oncomplete=()=>{db.close();ok()};tx.onabort=()=>fail(tx.error)
        }
      });
    });
    await page.goto(base+'/index.html');
    const ready=()=>page.waitForFunction(()=>typeof SY!=='undefined'&&SY.boot===1);
    await ready();
    assert.deepEqual(await page.evaluate(async()=>{
      const db=await kvDb(),key=await kvRead(db,KV_KEY),record=await kvRead(db,'m_entries');
      return [entries[0]?.iban,custs[0]?.id,Object.keys(SY.pend),key.extractable,key.algorithm.name,record.v,record.data instanceof ArrayBuffer,
        ['m_entries','m_custs','m_pend','m_atdp'].every(k=>localStorage.getItem(k)===null)]
    }),['IR-DEMO-771',882,['entries|771'],false,'AES-GCM',1,true,true]);
    assert.deepEqual(await page.evaluate(async()=>{
      const db=await kvDb(),first=await kvRead(db,'m_entries');
      entries[0].amount=321;saveE();
      draftLS.set('m_svd',{iban:'IR-DEMO-882'});draftLS.set('m_svp',[]);rawSet('m_since',6);
      const waiting=localStorage.getItem('m_since')!=='6';
      await KV.q;
      const second=await kvRead(db,'m_entries');
      return [waiting,localStorage.getItem('m_since'),String(first.iv)!==String(second.iv),localStorage.getItem('m_svd')===null]
    }),[true,'6',true,true]);
    await page.reload();await ready();
    assert.deepEqual(await page.evaluate(()=>[entries[0].amount,draftLS.get('m_svd').iban,custs[0].id]),[321,'IR-DEMO-882',882]);
    assert.deepEqual(await page.evaluate(()=>{
      const sample=printDocument('<title>نمونه &amp;lt;</title><p>طلا</p><button class="pb">چاپ</button>');
      return [sample.title,sample.body.textContent,pdfTtl('<title>الف &amp;lt; ب &amp; ج</title>'),
        Array.from({length:64},genPass).every(p=>/^[abcdefghjkmnpqrstuvwxyz23456789]{4}-[abcdefghjkmnpqrstuvwxyz23456789]{4}$/.test(p))]
    }),['نمونه &lt;','طلا','الف &lt; ب & ج',true]);
    assert.deepEqual(await page.evaluate(async()=>{
      const keys=new Set(Array.from({length:64},svtKey));
      const draft={items:[{ay:750}],q:'طلا & نقره'};
      draftLS.set('m_svd',draft);draft.items[0].ay=735;
      draftLS.get('m_svd').items[0].ay=740;
      const btn=document.createElement('button');document.body.appendChild(btn);
      popMenu(btn,[['cuEdit',ic('edit'),draft.q,{id:20}]]);
      const el=document.querySelector('#pmenu button');
      const result=[keys.size,draftLS.get('m_svd').items[0].ay,el.textContent,el.dataset.act,el.dataset.id,!!el.querySelector('svg')];
      el.remove();btn.remove();await KV.q;
      return result
    }),[64,750,'طلا & نقره','cuEdit','20',true]);
    // نقص خواندن یک رکورد نباید مجوز جایگزینی دفتر یا آغاز همگام‌سازی شود.
    await page.evaluate(async()=>{
      const db=await kvDb();
      await new Promise((ok,fail)=>{
        const tx=db.transaction('kv','readwrite');
        tx.objectStore('kv').put({v:0},'m_entries');
        tx.oncomplete=ok;tx.onabort=()=>fail(tx.error)
      })
    });
    await page.reload();
    await page.locator('#storageBlocked').waitFor();
    await page.waitForTimeout(1200);
    assert.equal(await page.locator('#storageBlocked').isVisible(),true);
    assert.equal(await page.evaluate(()=>SY.boot),0);
    assert.equal(await page.evaluate(async()=>(await kvRead(await kvDb(),'m_entries')).v),0);
  } finally { await page.context().close() }
}
