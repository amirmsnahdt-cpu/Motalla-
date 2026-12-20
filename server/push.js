'use strict';
// v133.9 خواسته صاحب اپ، تنظیم اعلان خارج از برنامه به تفکیک دستگاه مدیر کل.
const web = require('./web-push');
const crypto = require('node:crypto');
// v135.7 خواسته صاحب اپ، اندروید فقط اعلان‌های همین نشست را با شناسهٔ مستقل می‌گیرد.
const nativeEndpoint=key=>'android:'+crypto.createHash('sha256').update(key).digest('hex');
const isNative=row=>!!row?.endpoint.startsWith('android:');
const names = {doc:'سند', account:'حساب', dep:'واریزی یا تسویه', bank:'حساب یا لیست بانکی',
  stock:'تغییر موجودی', photo:'پیوست', att:'رکورد حضور و غیاب', chat:'پیام',
  user:'کاربر یا دسترسی', other:'تغییر دیگر'};
const actions = {add:'ثبت', edit:'ویرایش', del:'حذف'};
function parsePrefs(p) {
  function flags(o,allowed) {
    return Array.isArray(o) && o.length && o.every(k=>typeof k==='string' && Object.hasOwn(allowed,k)) ? [...new Set(o)] : null;
  }
  const groups=flags(p?.groups,names), ops=flags(p?.ops,actions);
  if (groups && ops) return {groups,ops,own:p.own!==false,by:p.by===true};
}

// فقط نوع عملیات پذیرفته‌شده، بدون متن سند، مشخصات بانکی، نام مشتری و محتوای پیام.
function changed(events,coll,before,after,eq) {
  const op = !after || after.del && !before?.del ? 'del' : !before || before.del && !after.del ? 'add' : 'edit';
  const add = (group,kind=op) => {
    const key=group+':'+kind;
    events.set(key,(events.get(key)||0)+1);
  };
  if (coll==='audit') {
    // تغییرات خود حساب‌ها و ردیف تاریخچهٔ همان عمل نباید دو اعلان بسازند.
    if (!before && ['acc','sync'].includes(after?.type)) return;
    if (!eq(before?.undone,after?.undone) || !before) add('audit');
    return;
  }
  if (coll!=='custs') return add(({entries:'dep',trash:'dep',creds:'account',sources:'bank',batches:'bank'})[coll]||'other');
  const sys=after?.sys||before?.sys;
  if (sys==='cfg') {
    const diff=k=>!eq(before?.[k],after?.[k]);
    if (['gac','gacOne'].some(diff)) add('user');
    if (['goods','gstk','gfee'].some(diff)) add('stock');
    if (Object.keys({...before,...after}).some(k=>!['goods','gstk','gfee','gac','gacOne','id','sys','updatedAt'].includes(k)&&diff(k))) add('other');
    return;
  }
  if (sys) return add(({bc:'stock',stockMove:'stock',ch:'bank',py:'dep'})[sys]||'other');
  const txs=o=>Array.isArray(o?.txs)?o.txs.filter(t=>t&&!t.del):[];
  const old=txs(before), fresh=txs(after);
  if (!eq(old,fresh)) {
    const keyed=list=>new Map(list.map(t=>[String(t.id),t]));
    const a=keyed(old), b=keyed(fresh), edited=new Set(fresh.filter(t=>t.edOf!=null).map(t=>String(t.edOf)));
    for (const [k,t] of b) {
      if (!a.has(k)) add('doc',t.edOf!=null?'edit':'add');
      else if (!eq(a.get(k),t)) add('doc','edit');
    }
    for (const k of a.keys()) if (!b.has(k)&&!edited.has(k)) add('doc','del');
  }
  if (op!=='edit'||eq(old,fresh)||Object.keys({...before,...after}).some(k=>
    !['txs','lastAt','updatedAt','updatedBy','cnLast'].includes(k)&&!eq(before?.[k],after?.[k]))) add('account');
}

module.exports=function pushService({db,send,bad,readBody}) {
  // جدول‌های خصوصی سرور، خارج از داده‌های همگام‌شده و پشتیبان‌های کاربران.
  db.exec(`CREATE TABLE IF NOT EXISTS push_key(id INTEGER PRIMARY KEY, private TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS push_devices(
      sid TEXT PRIMARY KEY REFERENCES sessions(token) ON DELETE CASCADE,
      endpoint TEXT UNIQUE NOT NULL, keys TEXT NOT NULL, prefs TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS push_queue(
      id INTEGER PRIMARY KEY AUTOINCREMENT, sid TEXT NOT NULL REFERENCES push_devices(sid) ON DELETE CASCADE,
      body TEXT NOT NULL, expires INTEGER NOT NULL, due INTEGER NOT NULL, tries INTEGER DEFAULT 0, waiting INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS push_due ON push_queue(due);`);
  const identity=web.vapid(db), live=new Map(), testing=new Map();
  const valid=`SELECT p.*,u.id uid FROM push_devices p JOIN sessions s ON p.sid=s.token JOIN users u ON u.id=s.user_id
    WHERE u.role='admin' AND u.active=1 AND coalesce(s.pv,0)=0 AND s.expires_at>?`;
  const list=db.prepare(valid), get=db.prepare(valid+' AND p.sid=?');
  const remove=db.prepare('DELETE FROM push_devices WHERE sid=? AND endpoint=?');
  const insert=db.prepare('INSERT INTO push_queue(sid,body,expires,due,waiting) VALUES(?,?,?,?,?)');
  const webQueue="FROM push_queue WHERE sid NOT IN (SELECT sid FROM push_devices WHERE endpoint LIKE 'android:%')";
  const due=db.prepare('SELECT * '+webQueue+' AND due<=? ORDER BY due,id LIMIT 10');
  const nativeDevice=db.prepare(valid+' AND p.endpoint=?');
  const trim=db.prepare('DELETE FROM push_queue WHERE sid=? AND (expires<=? OR id<=? OR id IN (SELECT id FROM push_queue WHERE sid=? ORDER BY id DESC LIMIT -1 OFFSET 100))');
  const pending=db.prepare('SELECT id,body,due FROM push_queue WHERE sid=? ORDER BY id');
  const drop=db.prepare('DELETE FROM push_queue WHERE id=?');
  const clear=db.prepare('DELETE FROM push_queue WHERE sid=? AND waiting=1');
  const release=db.prepare('UPDATE push_queue SET due=?,waiting=0 WHERE sid=? AND waiting=1');
  const again=db.prepare('UPDATE push_queue SET due=?,tries=tries+1,waiting=0 WHERE id=?');
  const next=db.prepare('SELECT min(due) AS time '+webQueue);
  const later=()=>new Date().toISOString();
  const active=sid=>get.get(later(),sid);
  let timer,busy=false;
  async function deliver(device,msg) {
    const sub=web.subscription({endpoint:device.endpoint,keys:JSON.parse(device.keys)});
    if (!sub) return 410;
    try { return await web.deliver(identity(),sub,msg); } catch { return 503; }
  }
  function schedule() {
    if (busy) return;
    clearTimeout(timer);
    const t=next.get().time;
    if (t!=null) timer=setTimeout(run,Math.max(1,t-Date.now())).unref();
  }
  async function run() {
    if (busy) return;
    busy=true;
    try {
      await Promise.all(due.all(Date.now()).map(async j=>{
        const row=active(j.sid);
        if (!row || j.expires<=Date.now()) return drop.run(j.id);
        const status=await deliver(row,JSON.parse(j.body));
        if (status===404||status===410) remove.run(j.sid,row.endpoint);
        if ((status>=500 || status===429 || status===408) && j.tries<5) again.run(Date.now()+15000*2**j.tries,j.id);
        else drop.run(j.id);
      }));
    } catch { console.warn('ارسال اعلان انجام نشد'); }
    finally { busy=false; schedule(); }
  }
  schedule();

  // اگر برنامه ناگهان بسته شد و فرصت پیام خروج نداشت، اعلان معطل یک همگام‌سازی نمی‌ماند.
  function presence(sid,visible) {
    if (visible) { live.set(sid,Date.now()); clear.run(sid); }
    else { live.delete(sid); if (release.run(Date.now(),sid).changes) schedule(); }
  }
  function publish(actor,types,members) {
    try {
      if (!types?.size) return;
      const at=Date.now();
      for (const [id,t] of live) if (at-t>9000) live.delete(id);
      const events=[...types].map(([key,count])=>[...key.split(':'),count]);
      for (const row of list.all(later())) {
        if (members && !members.includes(row.uid)) continue;
        const p=JSON.parse(row.prefs);
        if (!p.own && actor.id===row.uid) continue;
        const hits=events.filter(([g,o])=>p.groups.includes(g==='audit'?'other':g)&&p.ops.includes(o));
        if (!hits.length) continue;
        const labels=hits.map(([g,o,n])=>actions[o]+' '+(n>1?n.toLocaleString('fa-IR')+' ':'')+(names[g]||'فعالیت'));
        const body=labels.slice(0,4).join('، ')+(labels.length>4?' و موارد دیگر':'');
        const by=p.by?String(actor.name||'').slice(0,50):'';
        const wait=live.has(row.sid);
        const android=isNative(row);
        insert.run(row.sid,JSON.stringify({body,by,at}),at+(android?86400000:1800000),at+(wait?7500:0),+wait);
        if(android)trim.run(row.sid,at,0,row.sid);
      }
      schedule();
    } catch { console.warn('ثبت اعلان ممکن نشد'); }
  }
  function sync(actor,types) {
    if (types.size===0) return;
    if ([...types.keys()].some(t=>!t.startsWith('audit:'))) for (const t of types.keys()) if (t.startsWith('audit:')) types.delete(t);
    publish(actor,types);
  }
  const one=(actor,event,members)=>publish(actor,new Map([[event,1]]),members);
  // رسید پس از نمایش توسط خود برنامهٔ اندروید فرستاده می‌شود. کلید دستگاه مجوز حساب نیست.
  async function poll(req,res) {
    if(req.method!=='POST')return bad(res,405,'روش نامعتبر');
    const key=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization||'')?.[1];
    if(!key)return bad(res,401,'اشتراک نامعتبر');
    const b=await readBody(req,256);
    const device=nativeDevice.get(later(),nativeEndpoint(key));
    if(!device)return bad(res,401,'اشتراک نامعتبر');
    const {sid}=device, at=Date.now(), ack=Number.isSafeInteger(b?.ack)&&b.ack>0?b.ack:0;
    trim.run(sid,at,ack,sid);
    const messages=[];
    for(const row of pending.all(sid)){
      if(row.due>at)break;
      messages.push({id:row.id,...JSON.parse(row.body)});
    }
    return send(res,200,{messages});
  }
  async function handle(req,res,a) {
    const sid=a.tokenHash;
    if (a.user.role!=='admin'||a.user.s_pv) return bad(res,403,'تنظیم اعلان فقط برای مدیر کل در برنامهٔ اصلی فعال است');
    if (req.method==='GET') {
      const row=active(sid);
      return send(res,200,{publicKey:identity().publicKey, native:isNative(row), device:row?JSON.parse(row.keys).p256dh:null, prefs:row?JSON.parse(row.prefs):null});
    }
    if (req.method!=='POST') return bad(res,405,'روش نامعتبر');
    const b=await readBody(req,8192);
    if (b?.action==='away') { presence(sid,false);return send(res,200,{ok:true}); }
    if (b?.action==='off') {
      db.prepare('DELETE FROM push_devices WHERE sid=?').run(sid);
      live.delete(sid);testing.delete(sid);
      return send(res,200,{ok:true});
    }
    if (b?.action==='test') {
      const row=active(sid);
      if (!row) return bad(res,409,'ابتدا اعلان این دستگاه را روشن کنید');
      const t=Date.now();
      if (t-(testing.get(sid)||0)<5000) return bad(res,429,'چند ثانیه صبر کنید');
      for (const [k,v] of testing) if (t-v>=5000) testing.delete(k);
      testing.set(sid,t);
      if(isNative(row))return send(res,200,{ok:true,native:true});
      const status=await deliver(row,{test:true,body:'اعلان آزمایشی مطلا',at:t});
      if (status===410||status===404) { remove.run(sid,row.endpoint);return bad(res,410,'اشتراک منقضی شده، دوباره فعال کنید'); }
      if (status<200||status>299) return bad(res,502,'سرویس اعلان در دسترس نیست. دوباره امتحان کنید');
      return send(res,200,{ok:true});
    }
    const p=parsePrefs(b?.prefs);
    if (!p) return bad(res,400,'حداقل یک بخش و یک نوع تغییر را انتخاب کنید');
    if (b.action==='native') {
      const deviceKey=crypto.randomBytes(32).toString('hex');
      db.prepare('INSERT OR REPLACE INTO push_devices(sid,endpoint,keys,prefs) VALUES(?,?,?,?)')
        .run(sid,nativeEndpoint(deviceKey),'{}',JSON.stringify(p));
      presence(sid,true);
      return send(res,200,{prefs:p,deviceKey});
    }
    if (b.action==='on') {
      const sub=web.subscription(b.sub);
      if (!sub) return bad(res,400,'اشتراک مرورگر معتبر نیست');
      db.prepare('INSERT OR REPLACE INTO push_devices(sid,endpoint,keys,prefs) VALUES(?,?,?,?)')
        .run(sid,sub.endpoint,JSON.stringify(sub.keys),JSON.stringify(p));
      presence(sid,true);
    } else if (b.action==='save') {
      if (!active(sid)) return bad(res,409,'اعلان این دستگاه خاموش است');
      db.prepare('UPDATE push_devices SET prefs=? WHERE sid=?').run(JSON.stringify(p),sid);
      db.prepare('DELETE FROM push_queue WHERE sid=?').run(sid);
    } else return bad(res,400,'عملیات نامعتبر');
    return send(res,200,{prefs:p});
  }
  return {handle,poll,sync,one,changed,presence};
};
