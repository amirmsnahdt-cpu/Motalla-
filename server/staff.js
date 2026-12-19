'use strict';
/* ---- v122.3 کارکنان: ساعت کاری برنامه، حضور و غیاب با موقعیت مغازه، پیام‌رسان داخلی ----
   صاحب اپ: «از ساعتی که انتخاب می‌کنم (مثلاً ۱۰ شب تا ۹ صبح) کاربرها قفل شوند و اجازه ورود نداشته باشند»؛
   «ساعت ورود و خروج بچه‌ها؛ با رسیدن به لوکیشن مغازه بتوانند حضورشان را بزنند و سیستم تاریخ و ساعت را ثبت کند»؛
   «چت بین کاربران مغازه مثل تلگرام: گروه، پروفایل، پیام، عکس، کانال».
   همه تصمیم‌ها این‌جا روی سرور گرفته می‌شود (ساعت سرور، فاصله تا مغازه، عضویت گفتگو)؛ برنامه فقط نشان می‌دهد. */
const TZF = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false });
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/* ساعت تهران: روز (YYYY-MM-DD)، دقیقه از نیمه‌شب، روز هفته (یکشنبه ۰ … شنبه ۶) */
function teh(ms) { const o = {}; for (const x of TZF.formatToParts(new Date(ms))) o[x.type] = x.value; return { d: `${o.year}-${o.month}-${o.day}`, m: (+o.hour % 24) * 60 + (+o.minute), wd: WD.indexOf(o.weekday) }; }
const hm = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const toInt = v => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : 0; };
const jp = (s, d) => { try { const v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } };

// v133.9 خواسته صاحب اپ، خبر تغییرهای پرسنل و پیام پس از ثبت روی سرور
module.exports = function staff({ push=()=>{}, db, q, now, send, bad, readBody, pubUser, hasPerm }) {
  const may = (u, k) => !!u && (u.role === 'admin' || (hasPerm ? hasPerm(u, k) : false));
  db.exec(`
CREATE TABLE IF NOT EXISTS att(n INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, name TEXT, kind TEXT NOT NULL, at TEXT NOT NULL, day TEXT NOT NULL,
  lat REAL, lng REAL, acc REAL, dist REAL, man INTEGER NOT NULL DEFAULT 0, by TEXT, note TEXT, del INTEGER NOT NULL DEFAULT 0, dev TEXT);
CREATE INDEX IF NOT EXISTS att_day ON att(day);
CREATE INDEX IF NOT EXISTS att_uid ON att(uid, n);
CREATE TABLE IF NOT EXISTS att_req(n INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, name TEXT, kind TEXT NOT NULL, at TEXT NOT NULL,
  lat REAL, lng REAL, acc REAL, dist REAL, note TEXT, st TEXT NOT NULL DEFAULT 'w', by TEXT, done TEXT, rec INTEGER);
CREATE INDEX IF NOT EXISTS att_req_st ON att_req(st, n);
CREATE INDEX IF NOT EXISTS att_req_uid ON att_req(uid, n);
CREATE TABLE IF NOT EXISTS chats(id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, title TEXT, about TEXT, av TEXT, owner INTEGER,
  members TEXT NOT NULL, admins TEXT NOT NULL DEFAULT '[]', dmk TEXT UNIQUE, created_at TEXT NOT NULL, upd TEXT NOT NULL, del INTEGER NOT NULL DEFAULT 0, v INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS msgs(n INTEGER PRIMARY KEY AUTOINCREMENT, chat INTEGER NOT NULL, uid INTEGER NOT NULL, at TEXT NOT NULL, text TEXT, img TEXT,
  reply INTEGER, edited TEXT, del INTEGER NOT NULL DEFAULT 0, sys TEXT, cid TEXT, v INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS msgs_chat ON msgs(chat, n);
CREATE INDEX IF NOT EXISTS msgs_v ON msgs(v);
CREATE TABLE IF NOT EXISTS chat_reads(chat INTEGER NOT NULL, uid INTEGER NOT NULL, n INTEGER NOT NULL, v INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(chat, uid));
`);
  const meta = (k, d) => jp((q.getMeta.get(k) || {}).v, d), setMeta = (k, v) => q.setMeta.run(k, JSON.stringify(v));
  const userAll = db.prepare('SELECT id,username,name,role,active,av FROM users ORDER BY id');
  const userOne = db.prepare('SELECT id,username,name,role,active,av FROM users WHERE id=?');

  /* ================= ساعت کاری ================= */
  /* v123.3 (صاحب اپ: «ساعت ۱۳:۳۰ قفل شود تا ۱۶ دوباره باز شود؛ برای قفل کاربران مختلف قسمتی که کاربران را انتخاب کنم»):
     چند «بازه بسته» w. هر بازه: f تا t (اگر f بعد از t است یعنی تا صبح روز بعد)، d = روزهایی که بازه از آن شروع می‌شود،
     no = کارمندهایی که این بازه قفلشان نمی‌کند، ad = مدیرهایی که این بازه قفلشان می‌کند (مدیر پیش‌فرض آزاد است).
     tmp = باز کردن موقت یک کاربر تا لحظه‌ای مشخص. داده نسخه‌های قبل (f,t,d,ex,adm) خودکار یک بازه می‌شود. */
  const ids = a => Array.isArray(a) ? [...new Set(a.map(Number).filter(x => Number.isInteger(x) && x > 0))] : [];
  const days = a => Array.isArray(a) ? [...new Set(a.map(Number).filter(x => Number.isInteger(x) && x >= 0 && x < 7))].sort() : [];
  const hh = (v, d) => hm(v) != null ? String(v).padStart(5, '0') : d;
  const wNorm = w => ({ f: hh(w.f, '22:00'), t: hh(w.t, '09:00'), d: days(w.d).length ? days(w.d) : [0, 1, 2, 3, 4, 5, 6], no: ids(w.no), ad: ids(w.ad) });
  const hGet = () => { const r = meta('hours', {}) || {}, h = { on: !!r.on, tmp: r.tmp && typeof r.tmp === 'object' ? { ...r.tmp } : {} };
    h.w = Array.isArray(r.w) && r.w.length ? r.w.map(wNorm) : [wNorm({ f: r.f, t: r.t, d: r.d, no: r.ex, ad: r.adm })]; return h; };
  const inW = (w, u) => !!u && (u.role === 'admin' ? w.ad.includes(u.id) : !w.no.includes(u.id));
  const exempt = (h, u, ms) => !u || (+(h.tmp[u.id] || 0) > ms);
  function wShut(w, T) { const f = hm(w.f), t = hm(w.t); if (f == null || t == null || f === t) return false; const on = x => w.d.includes(((x % 7) + 7) % 7);
    return f > t ? (T.m >= f && on(T.wd)) || (T.m < t && on(T.wd - 1)) : T.m >= f && T.m < t && on(T.wd); }
  /* بازه بسته در لحظه ms (برای کاربر u؛ بی u = هر بازه‌ای). اگر چند بازه با هم بسته‌اند، دیرترین باز شدن */
  function closedAt(h, ms, u) {
    const T = teh(ms), base = ms - (ms % 60000); let best = null;
    for (const w of h.w) { if (u && !inW(w, u)) continue; if (!wShut(w, T)) continue;
      const left = ((hm(w.t) - T.m + 1440) % 1440) || 1440, until = base + left * 60000;
      if (!best || until > best.x) best = { x: until, o: { from: w.f, to: w.t, until: new Date(until).toISOString() } }; }
    return best ? best.o : null;
  }
  // v133.4 خواسته صاحب اپ، هم پاسخ قفل و هم بررسی دوباره، تنظیم شخصی ثبت ورود را به خود همکار می‌دهند.
  function offFor(u, ms = Date.now()) {
    const h = hGet();
    if (!h.on || exempt(h, u, ms)) return null;
    const off = closedAt(h, ms, u);
    return off ? { ...off, attAsk: attPromptOn(u, aGet()) } : null;
  }
  /* ساعت تهران ← لحظه (ایران از ۱۴۰۱ ساعت تابستانی ندارد: همیشه ‎+03:30) */
  const dAdd = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const tms = (d, s) => Date.parse(d + 'T' + s + ':00+03:30');
  const wdOf = d => new Date(d + 'T12:00:00Z').getUTCDay();
  /* لحظه‌های شروع (k='s') یا پایان (k='e') بازه‌های کاربر u که بعد از a و تا b هستند */
  function wEdges(h, u, a, b, k) { const out = []; if (!h.on || !u) return out; const d1 = teh(b).d;
    for (let d = dAdd(teh(a).d, -1), i = 0; d <= d1 && i < 40; d = dAdd(d, 1), i++) for (const w of h.w) { if (!inW(w, u) || !w.d.includes(wdOf(d))) continue;
      const s = tms(d, w.f), e = tms(d, w.t) + (hm(w.t) <= hm(w.f) ? 864e5 : 0), x = k === 's' ? s : e; if (x > a && x <= b) out.push(x); }
    return out.sort((x, y) => x - y); }
  const fa = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const offMsg = o => `ساعت کاری برنامه تمام شده؛ از ساعت ${fa(o.from)} تا ${fa(o.to)} ورود به برنامه بسته است`;
  /* مسیرهایی که در ساعت بسته هم باز است: وضعیت خود کاربر، خروج، و ثبت خروج حضور و غیاب */
  const OPEN = /^\/api\/(me|logout|hours|att)$/;

  /* ================= حضور و غیاب ================= */
  /* ask = اول برنامه ثبت ورود را بخواهد (v123.3)؛ must = تا ورود ثبت نشده برنامه باز نشود */
  const ADEF = { on: false, lat: null, lng: null, r: 80, nm: 'مغازه', ask: true, must: false };
  const aCfg = a => ({ on: !!a.on, lat: a.lat, lng: a.lng, r: a.r, nm: a.nm, ask: a.ask !== false, must: !!a.must });
  const aGet = () => ({ ...ADEF, ...meta('att', {}) });
  const R = Math.PI / 180, dist = (a, b, c, d) => { const x = Math.sin((c - a) * R / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin((d - b) * R / 2) ** 2; return 6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)); };
  const qa = {
    add: db.prepare('INSERT INTO att(uid,name,kind,at,day,lat,lng,acc,dist,man,by,note,dev) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)'),
    last: db.prepare('SELECT * FROM att WHERE uid=? AND del=0 ORDER BY at DESC, n DESC LIMIT 1'),
    day: db.prepare('SELECT * FROM att WHERE uid=? AND day=? AND del=0 ORDER BY at, n'),
    range: db.prepare('SELECT * FROM att WHERE day>=? AND day<=? AND del=0 ORDER BY at, n'),
    one: db.prepare('SELECT * FROM att WHERE n=?'),
    del: db.prepare('UPDATE att SET del=1, note=COALESCE(note,\'\')||? WHERE n=?'),
    rqAdd: db.prepare('INSERT INTO att_req(uid,name,kind,at,lat,lng,acc,dist,note) VALUES(?,?,?,?,?,?,?,?,?)'),
    rqOne: db.prepare('SELECT * FROM att_req WHERE n=?'),
    rqMine: db.prepare('SELECT * FROM att_req WHERE uid=? ORDER BY n DESC LIMIT 1'),
    rqWait: db.prepare("SELECT * FROM att_req WHERE st='w' ORDER BY n"),
    rqRecent: db.prepare("SELECT * FROM att_req WHERE st<>'w' AND at>=? ORDER BY n DESC LIMIT 40"),
    rqCnt: db.prepare("SELECT COUNT(*) c FROM att_req WHERE uid=? AND at>=?"),
    rqSet: db.prepare('UPDATE att_req SET st=?, by=?, done=?, rec=? WHERE n=?'),
    rqDrop: db.prepare("UPDATE att_req SET st='x', done=?, by=? WHERE uid=? AND st='w'"),
  };
  const aOut = r => r && { n: r.n, uid: r.uid, name: r.name, kind: r.kind, at: r.at, day: r.day, dist: r.dist == null ? null : Math.round(r.dist), acc: r.acc == null ? null : Math.round(r.acc), man: !!r.man, by: r.by || '', note: r.note || '' };
  const dayOk = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
  /* v126.3 (صاحب اپ: «حضور فقط در همین لوکیشن بخورد؛ اگر در لوکیشن نیست حضور نخورد تا من اجازه‌اش را صادر کنم»):
     ثبت بیرون از محدوده همچنان رد می‌شود؛ همکار به جایش «درخواست اجازه» می‌فرستد (موقعیت و فاصله‌اش همراهش)، مدیر (دسترسی att)
     «اجازه و ثبت» (ثبت با زمان همان درخواست، دستی، با نام مدیر) یا «رد» می‌زند. st: w منتظر · ok ثبت شد · no رد شد · x لغو/بی‌اثر.
     ARV = نسخه درخواست‌ها؛ با هر همگام‌سازی به برنامه می‌رود تا مدیر همان لحظه خبردار شود و همکار نتیجه را ببیند. */
  let ARV = +meta('attrv', 0) || 0;
  const arNext = () => { ARV += 1; setMeta('attrv', ARV); return ARV; };
  const rqOut = r => r && { n: r.n, uid: r.uid, name: r.name, kind: r.kind, at: r.at, dist: r.dist == null ? null : Math.round(r.dist), acc: r.acc == null ? null : Math.round(r.acc),
    lat: r.lat, lng: r.lng, note: r.note || '', st: r.st, by: r.by || '', done: r.done || null, rec: r.rec || null };
  /* آیا ثبت kind برای کاربر الان با آخرین ثبتش جور است؟ (همان قاعده ثبت عادی) */
  function attFit(u, kind, ms) { const last = qa.last.get(u.id), T = teh(ms), today = qa.day.all(u.id, T.d), lt = today[today.length - 1];
    if (kind === 'in' && lt && lt.kind === 'in') return 'ورود امروز ساعت ' + fa(String(teh(Date.parse(lt.at)).m / 60 | 0).padStart(2, '0')) + ':' + fa(String(teh(Date.parse(lt.at)).m % 60).padStart(2, '0')) + ' ثبت شده';
    if (kind === 'out' && !(last && last.kind === 'in' && ms - Date.parse(last.at) < 20 * 3600e3)) return 'ورودی باز ندارد؛ خروج لازم نیست';
    return ''; }
  /* v123.3: «ورود» بازی که بازه بسته شروع شده → خروج خودکار در همان لحظه شروع (ثبت با by «ساعت کاری»)؛
     بعد از باز شدن دوباره (مثلاً ساعت ۱۶) کاربر باید دوباره ورود بزند */
  function autoOut(u, ms = Date.now(), h = hGet()) { if (!u || !h.on) return; const last = qa.last.get(u.id); if (!last || last.kind !== 'in') return;
    const S = wEdges(h, u, Date.parse(last.at), ms, 's').find(x => !(+(h.tmp[u.id] || 0) > x)); if (!S) return;
    qa.add.run(u.id, u.name || last.name, 'out', new Date(S).toISOString(), last.day, null, null, null, null, 1, 'ساعت کاری', 'خروج خودکار با شروع ساعت بسته', null); }
  const autoAll = () => { try { const h = hGet(); if (h.on) for (const u of userAll.all()) if (u.active) autoOut(u, Date.now(), h); } catch (e) { } };
  setInterval(autoAll, 120e3).unref?.();
  /* آیا اول برنامه باید ثبت ورود بخواهد؟ از آخرین باز شدن (پایان آخرین بازه بسته، یا اول امروز) هیچ ثبتی نیست و الان داخل نیست */
  // v133.4 خواسته صاحب اپ، درخواست شخصی ثبت ورود مستقل از مجوز مدیریت حضور و ساعت کاری است.
  function attPromptOn(u, a) {
    return !!u && (u.role === 'admin' || !may(u, 'x:attAsk')) && !!a.on && a.ask !== false && isNum(a.lat);
  }
  function attNeed(u, ms = Date.now()) { const a = aGet(), h = hGet(); if (!attPromptOn(u, a)) return false;
    if (u.role === 'admin' && !(h.on && h.w.some(w => inW(w, u)))) return false; if (offFor(u, ms)) return false;
    const T = teh(ms), E = Math.max(tms(T.d, '00:00'), ...wEdges(h, u, ms - 2 * 864e5, ms, 'e')), last = qa.last.get(u.id);
    if (!last) return true; const at = Date.parse(last.at); if (last.kind === 'in' && ms - at < 20 * 3600e3) return false; return at < E; }

  /* ================= پیام‌رسان ================= */
  let CV = +meta('chatv', 0) || 0;
  const cvNext = () => { CV += 1; setMeta('chatv', CV); return CV; };
  const SEEN = new Map();
  const qc = {
    all: db.prepare('SELECT * FROM chats WHERE del=0'),
    any: db.prepare('SELECT * FROM chats'),
    one: db.prepare('SELECT * FROM chats WHERE id=?'),
    dm: db.prepare('SELECT * FROM chats WHERE dmk=?'),
    add: db.prepare('INSERT INTO chats(kind,title,about,av,owner,members,admins,dmk,created_at,upd,v) VALUES(?,?,?,?,?,?,?,?,?,?,?)'),
    upd: db.prepare('UPDATE chats SET title=?, about=?, av=?, members=?, admins=?, owner=?, upd=?, v=?, del=? WHERE id=?'),
    touch: db.prepare('UPDATE chats SET upd=?, v=? WHERE id=?'),
    msgAdd: db.prepare('INSERT INTO msgs(chat,uid,at,text,img,reply,sys,cid,v) VALUES(?,?,?,?,?,?,?,?,?)'),
    msg: db.prepare('SELECT * FROM msgs WHERE n=?'),
    byCid: db.prepare('SELECT * FROM msgs WHERE chat=? AND uid=? AND cid=?'),
    msgEdit: db.prepare('UPDATE msgs SET text=?, edited=?, v=? WHERE n=?'),
    msgDel: db.prepare('UPDATE msgs SET del=1, v=? WHERE n=?'),
    since: db.prepare('SELECT * FROM msgs WHERE v>? ORDER BY v LIMIT 3000'),
    lastOf: db.prepare('SELECT * FROM msgs WHERE chat=? ORDER BY n DESC LIMIT ?'),
    before: db.prepare('SELECT * FROM msgs WHERE chat=? AND n<? ORDER BY n DESC LIMIT ?'),
    readSet: db.prepare('INSERT INTO chat_reads(chat,uid,n,v) VALUES(?,?,?,?) ON CONFLICT(chat,uid) DO UPDATE SET n=MAX(n, excluded.n), v=excluded.v'),
    readsSince: db.prepare('SELECT * FROM chat_reads WHERE v>?'),
    readsAll: db.prepare('SELECT * FROM chat_reads'),
  };
  const cOut = c => ({ id: c.id, kind: c.kind, title: c.title || '', about: c.about || '', av: c.av || '', owner: c.owner, members: jp(c.members, []), admins: jp(c.admins, []), created_at: c.created_at, upd: c.upd, del: !!c.del });
  const mOut = m => m.del ? { n: m.n, chat: m.chat, uid: m.uid, at: m.at, del: true } : { n: m.n, chat: m.chat, uid: m.uid, at: m.at, text: m.text || '', img: m.img || '', reply: m.reply || null, edited: m.edited || null, sys: m.sys || null, cid: m.cid || null };
  const isMem = (c, uid) => jp(c.members, []).includes(uid);
  const isAdm = (c, u) => u.role === 'admin' || c.owner === u.id || jp(c.admins, []).includes(u.id);
  const mayPost = (c, u) => c.kind !== 'channel' || isAdm(c, u);
  const IMG = /^[A-Za-z0-9:_\-.]{1,120}$/;
  const clean = (s, n) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
  const activeIds = () => new Set(userAll.all().filter(u => u.active).map(u => u.id));
  const sysMsg = (chat, uid, text) => { const v = cvNext(); qc.msgAdd.run(chat, uid, now(), text, null, null, 'sys', null, v); qc.touch.run(now(), v, chat); };
  const uName = id => { const u = userOne.get(id); return u ? u.name : 'کاربر'; };

  async function handle(req, res, p, url, me) {
    const admin = me.role === 'admin', hrs = may(me, 'hrs'), attA = may(me, 'att');
    /* ---- ساعت کاری ---- */
    const wPub = w => ({ f: w.f, t: w.t, d: w.d });
    const hOut = (h, ms) => { const mine = h.w.filter(w => inW(w, me)); const o = { on: !!h.on, mine: mine.map(wPub), f: (mine[0] || h.w[0]).f, t: (mine[0] || h.w[0]).t, d: (mine[0] || h.w[0]).d };
      /* نسخه‌های قبل برنامه (۱۲۳٫۱ و قبل) فقط یک بازه و ex/adm را می‌شناسند */
      if (hrs) Object.assign(o, { w: h.w, ex: h.w[0].no, adm: h.w[0].ad, tmp: h.tmp }); return o; };
    if (p === '/api/hours' && req.method === 'GET') {
      const h = hGet(), ms = Date.now(), o = { t: now(), h: hOut(h, ms), ex: exempt(h, me, ms) || !h.w.some(w => inW(w, me)), off: offFor(me, ms), tmp: +(h.tmp[me.id] || 0) || 0 };
      if (hrs) { o.users = userAll.all().filter(u => u.active).map(u => ({ id: u.id, name: u.name, username: u.username, role: u.role, av: u.av || '' })); o.closed = closedAt(h, ms); }
      return send(res, 200, o);
    }
    if (p === '/api/hours' && req.method === 'POST') {
      if (!hrs) return bad(res, 403, 'دسترسی «ساعت کاری برنامه» برای حساب شما فعال نیست');
      const b = await readBody(req, 4e4), h = hGet(), old = h.w;
      const A = userAll.all().filter(u => u.active && u.role === 'admin').map(u => u.id);
      /* مدیرهای قفل‌شونده: فقط مدیر تعیین می‌کند؛ خود مدیرِ ذخیره‌کننده را نمی‌شود اضافه کرد (اگر از قبل بوده، می‌ماند) */
      const adOf = (v, k) => { const was = (old[k] || { ad: [] }).ad; if (!admin || !Array.isArray(v)) return was.slice(); const n = ids(v).filter(x => A.includes(x) && x !== me.id); if (was.includes(me.id)) n.push(me.id); return n.sort((x, y) => x - y); };
      if (Array.isArray(b.w)) {
        if (!b.w.length || b.w.length > 6) return bad(res, 400, 'بین ۱ تا ۶ بازه بسته می‌شود تعریف کرد');
        const W = [];
        for (let k = 0; k < b.w.length; k++) { const x = b.w[k] || {}, f = hm(x.f), t = hm(x.t);
          if (f == null || t == null) return bad(res, 400, 'ساعت بازه ' + fa(k + 1) + ' نادرست است'); if (f === t) return bad(res, 400, 'در بازه ' + fa(k + 1) + ' ساعت بسته شدن و باز شدن یکی است');
          const d = days(x.d); if (!d.length) return bad(res, 400, 'برای بازه ' + fa(k + 1) + ' دست‌کم یک روز را انتخاب کنید');
          W.push({ f: hh(x.f), t: hh(x.t), d, no: ids(x.no), ad: adOf(x.ad, k) }); }
        h.w = W;
      } else {
        /* برنامه قدیمی: یک بازه */
        const w0 = { ...h.w[0] };
        if (b.f != null) { if (hm(b.f) == null) return bad(res, 400, 'ساعت بسته شدن نادرست است'); w0.f = hh(b.f); }
        if (b.t != null) { if (hm(b.t) == null) return bad(res, 400, 'ساعت باز شدن نادرست است'); w0.t = hh(b.t); }
        if (hm(w0.f) === hm(w0.t)) return bad(res, 400, 'ساعت بسته شدن و باز شدن یکی است');
        if (Array.isArray(b.d)) { const d = days(b.d); if (!d.length) return bad(res, 400, 'دست‌کم یک روز را انتخاب کنید'); w0.d = d; }
        if (Array.isArray(b.ex)) w0.no = ids(b.ex);
        if (Array.isArray(b.adm)) w0.ad = adOf(b.adm, 0);
        h.w = [w0, ...h.w.slice(1)];
      }
      if (A.length && A.every(x => h.w.some(w => w.ad.includes(x)))) return bad(res, 400, 'دست‌کم یک مدیر باید همیشه بتواند وارد شود');
      if (b.on != null) h.on = !!b.on;
      /* باز کردن موقت برای یک کاربر: تا باز شدن بازه‌ای که الان قفلش کرده (یا until داده‌شده، حداکثر ۲۴ ساعت) */
      if (b.tmp && typeof b.tmp === 'object') { const uid = toInt(b.tmp.uid), tu = uid && userOne.get(uid); if (tu) { if (b.tmp.off) delete h.tmp[uid]; else { const c = closedAt(h, Date.now(), tu) || closedAt(h, Date.now()), lim = Date.now() + 24 * 3600e3, u = Date.parse(b.tmp.until || '') || (c ? Date.parse(c.until) : Date.now() + 3 * 3600e3); h.tmp[uid] = Math.min(lim, u); } } }
      for (const k of Object.keys(h.tmp)) if (+h.tmp[k] < Date.now()) delete h.tmp[k];
      const f0 = h.w[0]; setMeta('hours', { on: h.on, w: h.w, tmp: h.tmp, f: f0.f, t: f0.t, d: f0.d });
      push(me,'other:edit'); return send(res, 200, { ok: true, h: hOut(h, Date.now()), closed: closedAt(h, Date.now()) });
    }

    /* ---- حضور و غیاب ---- */
    if (p === '/api/att' && req.method === 'GET') {
      autoOut(me); const a = aGet(), T = teh(Date.now());
      const rq = qa.rqMine.get(me.id), rqOk = rq && (rq.st === 'w' || Date.now() - Date.parse(rq.done || rq.at) < 12 * 3600e3);
      return send(res, 200, { t: now(), day: T.d, cfg: aCfg(a), last: aOut(qa.last.get(me.id)), today: qa.day.all(me.id, T.d).map(aOut), need: attNeed(me), req: rqOk ? rqOut(rq) : null, arv: ARV });
    }
    if (p === '/api/att' && req.method === 'POST') {
      const b = await readBody(req, 1e4), a = aGet(), kind = b.kind === 'out' ? 'out' : b.kind === 'in' ? 'in' : '';
      if (!kind) return bad(res, 400, 'نوع ثبت نادرست است'); autoOut(me);
      if (!a.on) return bad(res, 400, 'حضور و غیاب خاموش است');
      if (!isNum(a.lat) || !isNum(a.lng)) return bad(res, 400, 'موقعیت مغازه هنوز تنظیم نشده؛ از مدیر بخواهید');
      const lat = Number(b.lat), lng = Number(b.lng), acc = Number(b.acc);
      if (!isNum(lat) || !isNum(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return bad(res, 400, 'موقعیت گوشی خوانده نشد؛ مکان‌یاب (GPS) را روشن کنید');
      if (isNum(acc) && acc > 150) return bad(res, 400, 'موقعیت دقیق نیست (' + fa(Math.round(acc)) + ' متر)؛ چند ثانیه صبر کنید یا کنار پنجره بروید');
      const d = dist(a.lat, a.lng, lat, lng), slack = isNum(acc) ? Math.min(Math.max(acc, 0), 40) : 0;
      if (d - slack > a.r) return bad(res, 403, 'بیرون از محدوده ' + (a.nm || 'مغازه') + ' هستید (' + fa(Math.round(d)) + ' متر فاصله)؛ ثبت فقط داخل ' + (a.nm || 'مغازه') + ' ممکن است');
      const ms = Date.now(), T = teh(ms), last = qa.last.get(me.id), today = qa.day.all(me.id, T.d), lt = today[today.length - 1];
      if (last && last.kind === kind && ms - Date.parse(last.at) < 120e3) return send(res, 200, { ok: true, rec: aOut(last), same: true });
      if (kind === 'in' && lt && lt.kind === 'in') return bad(res, 409, 'ورود امروز ساعت ' + fa(teh(Date.parse(lt.at)).m / 60 | 0) + ':' + fa(String(teh(Date.parse(lt.at)).m % 60).padStart(2, '0')) + ' ثبت شده؛ اول خروج را بزنید');
      if (kind === 'out' && !(last && last.kind === 'in' && ms - Date.parse(last.at) < 20 * 3600e3)) return bad(res, 409, 'ورودی باز ندارید؛ اول «ثبت ورود» را بزنید');
      const r = qa.add.run(me.id, me.name, kind, new Date(ms).toISOString(), kind === 'out' && last ? last.day : T.d, lat, lng, isNum(acc) ? acc : null, d, 0, null, null, String(req.headers['user-agent'] || '').slice(0, 160));
      if (qa.rqDrop.run(now(), 'ثبت داخل ' + (a.nm || 'مغازه'), me.id).changes) arNext();
      push(me,'att:add'); return send(res, 200, { ok: true, rec: aOut(qa.one.get(r.lastInsertRowid)) });
    }
    /* ---- درخواست اجازه ثبت بیرون از محدوده ---- */
    if (p === '/api/att/req' && req.method === 'POST') {
      const b = await readBody(req, 1e4), a = aGet(), kind = b.kind === 'out' ? 'out' : b.kind === 'in' ? 'in' : '';
      if (!kind) return bad(res, 400, 'نوع ثبت نادرست است'); autoOut(me);
      if (!a.on) return bad(res, 400, 'حضور و غیاب خاموش است');
      if (!isNum(a.lat) || !isNum(a.lng)) return bad(res, 400, 'موقعیت مغازه هنوز تنظیم نشده؛ از مدیر بخواهید');
      const ms = Date.now(), why = attFit(me, kind, ms); if (why) return bad(res, 409, why.replace('ندارد؛ خروج لازم نیست', 'ندارید؛ اول ورود لازم است'));
      const lat = Number(b.lat), lng = Number(b.lng), acc = Number(b.acc), has = isNum(lat) && isNum(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
      const d = has ? dist(a.lat, a.lng, lat, lng) : null;
      if (has && isNum(acc) && acc <= 150 && d - Math.min(Math.max(acc, 0), 40) <= a.r) return bad(res, 409, 'داخل محدوده ' + (a.nm || 'مغازه') + ' هستید؛ خود دکمه «ثبت ' + (kind === 'in' ? 'ورود' : 'خروج') + '» را بزنید');
      if (qa.rqCnt.get(me.id, new Date(ms - 864e5).toISOString()).c >= 12) return bad(res, 429, 'امروز درخواست زیادی فرستاده‌اید؛ به مدیر بگویید');
      qa.rqDrop.run(now(), 'درخواست تازه', me.id);
      const r = qa.rqAdd.run(me.id, me.name, kind, new Date(ms).toISOString(), has ? lat : null, has ? lng : null, has && isNum(acc) ? acc : null, d, clean(b.note, 120) || null);
      arNext(); push(me,'att:add'); return send(res, 200, { ok: true, req: rqOut(qa.rqOne.get(r.lastInsertRowid)), arv: ARV });
    }
    if (p === '/api/att/req/cancel' && req.method === 'POST') {
      const b = await readBody(req, 1e4), r = qa.rqOne.get(toInt(b.n));
      if (!r || r.uid !== me.id) return bad(res, 404, 'درخواست پیدا نشد'); if (r.st !== 'w') return send(res, 200, { ok: true, req: rqOut(r) });
      qa.rqSet.run('x', me.name, now(), null, r.n); arNext(); push(me,'att:del'); return send(res, 200, { ok: true, req: rqOut(qa.rqOne.get(r.n)), arv: ARV });
    }
    if (p === '/api/att/reqs' && req.method === 'GET') {
      if (!attA) return bad(res, 403, 'دسترسی «حضور و غیاب همه» برای حساب شما فعال نیست');
      return send(res, 200, { reqs: qa.rqWait.all().map(rqOut), done: qa.rqRecent.all(new Date(Date.now() - 864e5).toISOString()).map(rqOut), arv: ARV, cfg: aCfg(aGet()) });
    }
    if ((p === '/api/att/req/ok' || p === '/api/att/req/no') && req.method === 'POST') {
      if (!attA) return bad(res, 403, 'دسترسی «حضور و غیاب همه» برای حساب شما فعال نیست');
      const b = await readBody(req, 1e4), r = qa.rqOne.get(toInt(b.n)); if (!r) return bad(res, 404, 'درخواست پیدا نشد');
      if (r.st !== 'w') return bad(res, 409, r.st === 'ok' ? 'این درخواست قبلاً ثبت شده' : r.st === 'no' ? 'این درخواست قبلاً رد شده' : 'این درخواست لغو شده');
      if (p.endsWith('/no')) { qa.rqSet.run('no', me.name, now(), null, r.n); arNext(); push(me,'att:edit'); return send(res, 200, { ok: true, req: rqOut(qa.rqOne.get(r.n)), arv: ARV }); }
      const u = userOne.get(r.uid); if (!u) return bad(res, 404, 'کاربر پیدا نشد'); autoOut(u);
      const ms = Date.now(), why = attFit(u, r.kind, ms);
      if (why) { qa.rqSet.run('x', me.name, now(), null, r.n); arNext(); return bad(res, 409, 'لازم نیست: ' + why); }
      const last = qa.last.get(u.id), at = Math.min(Date.now(), Math.max(Date.parse(r.at), last ? Date.parse(last.at) + 1 : 0)), a = aGet();
      const nt = 'با اجازه ' + me.name + ' · ' + (r.dist == null ? 'بدون موقعیت' : (r.dist >= 1000 ? fa((r.dist / 1000).toFixed(1)).replace('.', '٫') + ' کیلومتر' : fa(Math.round(r.dist)) + ' متر') + ' بیرون از ' + (a.nm || 'مغازه')) + (r.note ? ' · ' + r.note : '');
      const day = r.kind === 'out' && last ? last.day : teh(at).d;
      const w = qa.add.run(u.id, u.name || r.name, r.kind, new Date(at).toISOString(), day, r.lat, r.lng, r.acc, r.dist, 1, me.name, nt.slice(0, 200), null);
      qa.rqSet.run('ok', me.name, now(), Number(w.lastInsertRowid), r.n); arNext();
      push(me,'att:edit'); return send(res, 200, { ok: true, req: rqOut(qa.rqOne.get(r.n)), rec: aOut(qa.one.get(w.lastInsertRowid)), arv: ARV });
    }
    if (p === '/api/att/cfg' && req.method === 'POST') {
      if (!attA) return bad(res, 403, 'دسترسی «حضور و غیاب همه» برای حساب شما فعال نیست');
      const b = await readBody(req, 1e4), a = aGet();
      if (b.on != null) a.on = !!b.on;
      if (b.lat != null || b.lng != null) { const lat = Number(b.lat), lng = Number(b.lng); if (!isNum(lat) || !isNum(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return bad(res, 400, 'موقعیت نادرست است'); a.lat = lat; a.lng = lng; }
      if (b.r != null) { const r = Number(b.r); if (!isNum(r) || r < 15 || r > 2000) return bad(res, 400, 'شعاع باید بین ۱۵ تا ۲۰۰۰ متر باشد'); a.r = Math.round(r); }
      if (b.nm != null) a.nm = clean(b.nm, 40) || 'مغازه';
      if (b.ask != null) a.ask = !!b.ask; if (b.must != null) a.must = !!b.must;
      if (a.on && (!isNum(a.lat) || !isNum(a.lng))) return bad(res, 400, 'اول موقعیت مغازه را تعیین کنید');
      setMeta('att', a);
      push(me,'att:edit'); return send(res, 200, { ok: true, cfg: aCfg(a) });
    }
    if (p === '/api/att/list' && req.method === 'GET') {
      if (!attA) return bad(res, 403, 'دسترسی «حضور و غیاب همه» برای حساب شما فعال نیست');
      const f = String(url.searchParams.get('from') || ''), t = String(url.searchParams.get('to') || '');
      if (!dayOk(f) || !dayOk(t)) return bad(res, 400, 'بازه نادرست'); autoAll();
      return send(res, 200, { rows: qa.range.all(f, t).map(aOut), users: userAll.all().map(u => ({ id: u.id, name: u.name, username: u.username, role: u.role, active: !!u.active, av: u.av || '' })), day: teh(Date.now()).d });
    }
    if (p === '/api/att/man' && req.method === 'POST') {
      if (!attA) return bad(res, 403, 'دسترسی «حضور و غیاب همه» برای حساب شما فعال نیست');
      const b = await readBody(req, 1e4), uid = toInt(b.uid), kind = b.kind === 'out' ? 'out' : b.kind === 'in' ? 'in' : '', ms = Date.parse(b.at || '');
      const u = uid && userOne.get(uid); if (!u) return bad(res, 400, 'کاربر پیدا نشد'); if (!kind || !Number.isFinite(ms)) return bad(res, 400, 'زمان یا نوع نادرست است');
      if (ms > Date.now() + 60e3) return bad(res, 400, 'زمان آینده را نمی‌شود ثبت کرد');
      const r = qa.add.run(uid, u.name, kind, new Date(ms).toISOString(), dayOk(b.day) ? b.day : teh(ms).d, null, null, null, null, 1, me.name, clean(b.note, 200) || null, null);
      push(me,'att:add'); return send(res, 200, { ok: true, rec: aOut(qa.one.get(r.lastInsertRowid)) });
    }
    if (p === '/api/att/del' && req.method === 'POST') {
      if (!attA) return bad(res, 403, 'دسترسی «حضور و غیاب همه» برای حساب شما فعال نیست');
      const b = await readBody(req, 1e4), r = qa.one.get(toInt(b.n)); if (!r) return bad(res, 404, 'پیدا نشد');
      qa.del.run(' [حذف ' + me.name + ' ' + now() + ']', r.n); push(me,'att:del'); return send(res, 200, { ok: true });
    }

    /* ---- پیام‌رسان ---- */
    if (!p.startsWith('/api/chat')) return false;
    if (!may(me, 'chat')) return bad(res, 403, 'دسترسی «پیام‌رسان» برای حساب شما فعال نیست');
    const act = activeIds();
    const mine = () => qc.all.all().filter(c => isMem(c, me.id));
    const get = id => { const c = qc.one.get(toInt(id)); return c && !c.del && isMem(c, me.id) ? c : null; };
    if (p === '/api/chat/sync' && req.method === 'GET') {
      const v0 = Math.max(0, +url.searchParams.get('v') || 0), M = mine(), ids = new Set(M.map(c => c.id));
      const users = userAll.all().filter(u => u.active).map(u => ({ id: u.id, name: u.name, username: u.username, role: u.role, av: u.av || '', seen: SEEN.get(u.id) || 0 }));
      let chats, msgs, reads, reset = false;
      if (!v0) { chats = M.map(cOut); msgs = []; for (const c of M) msgs.push(...qc.lastOf.all(c.id, 60).map(mOut)); reads = qc.readsAll.all().filter(r => ids.has(r.chat)); }
      else {
        /* گفتگوهایی که عوض شده‌اند؛ اگر کاربر از گفتگویی بیرون رفته یا گفتگو پاک شده، فقط «gone» */
        chats = qc.any.all().filter(c => c.v > v0).map(c => isMem(c, me.id) && !c.del ? cOut(c) : { id: c.id, gone: true });
        const S = qc.since.all(v0); if (S.length >= 3000) reset = true;
        msgs = S.filter(m => ids.has(m.chat)).map(mOut);
        /* گفتگوی تازه (مثلاً عضو شده) = آخرین پیام‌هایش هم */
        for (const c of chats) if (!c.gone && ids.has(c.id)) { const known = msgs.some(m => m.chat === c.id); const C = qc.one.get(c.id); if (C && C.created_at && !known) msgs.push(...qc.lastOf.all(c.id, 60).map(mOut)); }
        reads = qc.readsSince.all(v0).filter(r => ids.has(r.chat));
      }
      return send(res, 200, { v: CV, reset, chats, msgs, reads: reads.map(r => ({ chat: r.chat, uid: r.uid, n: r.n })), users, me: me.id, t: Date.now() });
    }
    if (p === '/api/chat/hist' && req.method === 'GET') {
      const c = get(url.searchParams.get('chat')); if (!c) return bad(res, 404, 'گفتگو پیدا نشد');
      const before = toInt(url.searchParams.get('before')) || 1e15, rows = qc.before.all(c.id, before, 60);
      return send(res, 200, { msgs: rows.map(mOut), more: rows.length === 60 });
    }
    if (p === '/api/chat/send' && req.method === 'POST') {
      const b = await readBody(req, 2e4), c = get(b.chat); if (!c) return bad(res, 404, 'گفتگو پیدا نشد');
      if (!mayPost(c, me)) return bad(res, 403, 'در این کانال فقط مدیران کانال پیام می‌گذارند');
      const text = clean(b.text, 4000), img = b.img && IMG.test(String(b.img)) ? String(b.img) : null, cid = b.cid ? String(b.cid).slice(0, 40) : null;
      if (!text && !img) return bad(res, 400, 'پیام خالی است');
      if (cid) { const old = qc.byCid.get(c.id, me.id, cid); if (old) return send(res, 200, { msg: mOut(old), v: CV }); }
      let reply = toInt(b.reply) || null; if (reply) { const r = qc.msg.get(reply); if (!r || r.chat !== c.id) reply = null; }
      const v = cvNext(), r = qc.msgAdd.run(c.id, me.id, now(), text || null, img, reply, null, cid, v); qc.touch.run(now(), v, c.id);
      qc.readSet.run(c.id, me.id, Number(r.lastInsertRowid), v);
      push(me,'chat:add',jp(c.members,[])); return send(res, 200, { msg: mOut(qc.msg.get(r.lastInsertRowid)), v: CV });
    }
    if (p === '/api/chat/edit' && req.method === 'POST') {
      const b = await readBody(req, 2e4), m = qc.msg.get(toInt(b.n)), c = m && get(m.chat);
      if (!m || !c || m.del || m.sys) return bad(res, 404, 'پیام پیدا نشد'); if (m.uid !== me.id) return bad(res, 403, 'فقط پیام خودتان را می‌توانید ویرایش کنید');
      const text = clean(b.text, 4000); if (!text && !m.img) return bad(res, 400, 'پیام خالی است');
      const v = cvNext(); qc.msgEdit.run(text || null, now(), v, m.n); qc.touch.run(c.upd, v, c.id);
      if ((text||null)!==m.text) push(me,'chat:edit',jp(c.members,[]));
      return send(res, 200, { msg: mOut(qc.msg.get(m.n)), v: CV });
    }
    if (p === '/api/chat/del' && req.method === 'POST') {
      const b = await readBody(req, 1e4), m = qc.msg.get(toInt(b.n)), c = m && get(m.chat);
      if (!m || !c) return bad(res, 404, 'پیام پیدا نشد'); if (m.uid !== me.id && !isAdm(c, me)) return bad(res, 403, 'فقط پیام خودتان را می‌توانید پاک کنید');
      const v = cvNext(); qc.msgDel.run(v, m.n); qc.touch.run(c.upd, v, c.id);
      if (!m.del) push(me,'chat:del',jp(c.members,[]));
      return send(res, 200, { ok: true, v: CV });
    }
    if (p === '/api/chat/read' && req.method === 'POST') {
      const b = await readBody(req, 1e4), c = get(b.chat); if (!c) return bad(res, 404, 'گفتگو پیدا نشد');
      const n = toInt(b.n); if (n) qc.readSet.run(c.id, me.id, n, cvNext()); return send(res, 200, { ok: true, v: CV });
    }
    if (p === '/api/chat/dm' && req.method === 'POST') {
      const b = await readBody(req, 1e4), uid = toInt(b.uid); if (!uid || uid === me.id || !act.has(uid)) return bad(res, 400, 'کاربر پیدا نشد');
      const k = Math.min(uid, me.id) + '-' + Math.max(uid, me.id); let c = qc.dm.get(k);
      if (!c) { const r = qc.add.run('dm', null, null, null, me.id, JSON.stringify([me.id, uid]), '[]', k, now(), now(), cvNext()); c = qc.one.get(r.lastInsertRowid); }
      else if (c.del || !isMem(c, me.id)) { qc.upd.run(c.title, c.about, c.av, JSON.stringify([me.id, uid]), c.admins, c.owner, now(), cvNext(), 0, c.id); c = qc.one.get(c.id); }
      return send(res, 200, { chat: cOut(c), v: CV });
    }
    if (p === '/api/chat/new' && req.method === 'POST') {
      const b = await readBody(req, 2e4), kind = b.kind === 'channel' ? 'channel' : 'group', title = clean(b.title, 60);
      if (!title) return bad(res, 400, 'نام ' + (kind === 'channel' ? 'کانال' : 'گروه') + ' را بنویسید');
      if (kind === 'channel' && !admin) return bad(res, 403, 'کانال را فقط مدیر برنامه می‌سازد');
      const mem = [...new Set([me.id, ...(Array.isArray(b.members) ? b.members.map(toInt) : [])].filter(x => act.has(x)))];
      const av = b.av && IMG.test(String(b.av)) ? String(b.av) : null;
      const r = qc.add.run(kind, title, clean(b.about, 300) || null, av, me.id, JSON.stringify(mem), JSON.stringify([me.id]), null, now(), now(), cvNext());
      sysMsg(Number(r.lastInsertRowid), me.id, (kind === 'channel' ? 'کانال' : 'گروه') + ' «' + title + '» را ساخت');
      push(me,'chat:add',mem); return send(res, 200, { chat: cOut(qc.one.get(r.lastInsertRowid)), v: CV });
    }
    if (p === '/api/chat/upd' && req.method === 'POST') {
      const b = await readBody(req, 2e4), c = get(b.chat); if (!c) return bad(res, 404, 'گفتگو پیدا نشد');
      if (c.kind === 'dm') return bad(res, 400, 'گفتگوی دونفره تنظیم ندارد');
      if (!isAdm(c, me)) return bad(res, 403, 'فقط مدیر ' + (c.kind === 'channel' ? 'کانال' : 'گروه') + ' می‌تواند تغییر دهد');
      let mem = jp(c.members, []), adm = jp(c.admins, []); const added = [], gone = [];
      if (Array.isArray(b.add)) for (const x of b.add.map(toInt)) if (act.has(x) && !mem.includes(x)) { mem.push(x); added.push(x); }
      if (Array.isArray(b.rm)) for (const x of b.rm.map(toInt)) if (x !== c.owner && mem.includes(x)) { mem = mem.filter(y => y !== x); adm = adm.filter(y => y !== x); gone.push(x); }
      if (Array.isArray(b.adm)) adm = [...new Set([c.owner, ...b.adm.map(toInt).filter(x => mem.includes(x))])];
      const title = b.title != null ? (clean(b.title, 60) || c.title) : c.title, about = b.about != null ? (clean(b.about, 300) || null) : c.about;
      const av = b.av !== undefined ? (b.av && IMG.test(String(b.av)) ? String(b.av) : null) : c.av;
      qc.upd.run(title, about, av, JSON.stringify(mem), JSON.stringify(adm), c.owner, now(), cvNext(), 0, c.id);
      if (added.length) sysMsg(c.id, me.id, added.map(uName).join('، ') + ' را اضافه کرد');
      if (gone.length) sysMsg(c.id, me.id, gone.map(uName).join('، ') + ' را بیرون کرد');
      if (b.title != null && title !== c.title) sysMsg(c.id, me.id, 'نام را «' + title + '» گذاشت');
      push(me,'chat:edit',mem); return send(res, 200, { chat: cOut(qc.one.get(c.id)), v: CV });
    }
    if (p === '/api/chat/leave' && req.method === 'POST') {
      const b = await readBody(req, 1e4), c = get(b.chat); if (!c) return bad(res, 404, 'گفتگو پیدا نشد');
      if (c.kind === 'dm') return bad(res, 400, 'از گفتگوی دونفره نمی‌شود بیرون رفت');
      let mem = jp(c.members, []).filter(x => x !== me.id), adm = jp(c.admins, []).filter(x => x !== me.id), owner = c.owner;
      if (owner === me.id) { owner = adm[0] || mem[0] || null; if (owner && !adm.includes(owner)) adm.push(owner); }
      qc.upd.run(c.title, c.about, c.av, JSON.stringify(mem), JSON.stringify(adm), owner, now(), cvNext(), mem.length ? 0 : 1, c.id);
      if (mem.length) sysMsg(c.id, me.id, 'از ' + (c.kind === 'channel' ? 'کانال' : 'گروه') + ' بیرون رفت');
      push(me,'chat:edit',mem); return send(res, 200, { ok: true, v: CV });
    }
    if (p === '/api/chat/rm' && req.method === 'POST') {
      const b = await readBody(req, 1e4), c = get(b.chat); if (!c) return bad(res, 404, 'گفتگو پیدا نشد');
      if (c.kind === 'dm' || !(admin || c.owner === me.id)) return bad(res, 403, 'فقط سازنده ' + (c.kind === 'channel' ? 'کانال' : 'گروه') + ' یا مدیر برنامه می‌تواند پاکش کند');
      qc.upd.run(c.title, c.about, c.av, c.members, c.admins, c.owner, now(), cvNext(), 1, c.id);
      push(me,'chat:del',jp(c.members,[])); return send(res, 200, { ok: true, v: CV });
    }
    return bad(res, 404, 'not found');
  }
  /* برای پاسخ همگام‌سازی: نسخه درخواست‌ها، و برای کسی که دسترسی «حضور و غیاب همه» دارد تعداد درخواست‌های منتظر */
  const ar = u => { const o = { v: ARV }; if (may(u, 'att')) o.n = qa.rqWait.all().length; return o; };
  return { offFor, offMsg, OPEN, handle, seen: id => SEEN.set(id, Date.now()), cv: () => CV, ar, teh, closedAt };
};
