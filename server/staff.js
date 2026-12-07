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

module.exports = function staff({ db, q, now, send, bad, readBody, pubUser, hasPerm }) {
  const may = (u, k) => !!u && (u.role === 'admin' || (hasPerm ? hasPerm(u, k) : false));
  db.exec(`
CREATE TABLE IF NOT EXISTS att(n INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, name TEXT, kind TEXT NOT NULL, at TEXT NOT NULL, day TEXT NOT NULL,
  lat REAL, lng REAL, acc REAL, dist REAL, man INTEGER NOT NULL DEFAULT 0, by TEXT, note TEXT, del INTEGER NOT NULL DEFAULT 0, dev TEXT);
CREATE INDEX IF NOT EXISTS att_day ON att(day);
CREATE INDEX IF NOT EXISTS att_uid ON att(uid, n);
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
  /* adm (v123.1) = مدیرهایی که مثل کارمند طبق ساعت قفل می‌شوند (پیش‌فرض: هیچ مدیری قفل نمی‌شود) */
  const HDEF = { on: false, f: '22:00', t: '09:00', d: [0, 1, 2, 3, 4, 5, 6], ex: [], adm: [], tmp: {} };
  const hGet = () => { const h = { ...HDEF, ...meta('hours', {}) }; h.ex = Array.isArray(h.ex) ? h.ex.map(Number) : []; h.adm = Array.isArray(h.adm) ? h.adm.map(Number) : []; h.tmp = h.tmp && typeof h.tmp === 'object' ? h.tmp : {}; h.d = Array.isArray(h.d) ? h.d.map(Number).filter(x => x >= 0 && x < 7) : HDEF.d; return h; };
  /* پنجره بسته: از f تا t (اگر f بعد از t است یعنی از شب تا صبح روز بعد)؛ روزهای d = روزی که بسته شدن از آن شروع می‌شود */
  function closedAt(h, ms) {
    const f = hm(h.f), t = hm(h.t); if (f == null || t == null || f === t) return null;
    const T = teh(ms), on = w => h.d.includes(((w % 7) + 7) % 7);
    let shut = false;
    if (f > t) shut = (T.m >= f && on(T.wd)) || (T.m < t && on(T.wd - 1)); else shut = T.m >= f && T.m < t && on(T.wd);
    if (!shut) return null;
    const left = ((t - T.m + 1440) % 1440) || 1440, base = ms - (ms % 60000);
    return { from: h.f, to: h.t, until: new Date(base + left * 60000).toISOString() };
  }
  const exempt = (h, u, ms) => !u || (u.role === 'admin' && !h.adm.includes(u.id)) || h.ex.includes(u.id) || (+(h.tmp[u.id] || 0) > ms);
  function offFor(u, ms = Date.now()) { const h = hGet(); if (!h.on || exempt(h, u, ms)) return null; return closedAt(h, ms); }
  const fa = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const offMsg = o => `ساعت کاری برنامه تمام شده؛ از ساعت ${fa(o.from)} تا ${fa(o.to)} ورود به برنامه بسته است`;
  /* مسیرهایی که در ساعت بسته هم باز است: وضعیت خود کاربر، خروج، و ثبت خروج حضور و غیاب */
  const OPEN = /^\/api\/(me|logout|hours|att)$/;

  /* ================= حضور و غیاب ================= */
  const ADEF = { on: false, lat: null, lng: null, r: 80, nm: 'مغازه' };
  const aGet = () => ({ ...ADEF, ...meta('att', {}) });
  const R = Math.PI / 180, dist = (a, b, c, d) => { const x = Math.sin((c - a) * R / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin((d - b) * R / 2) ** 2; return 6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)); };
  const qa = {
    add: db.prepare('INSERT INTO att(uid,name,kind,at,day,lat,lng,acc,dist,man,by,note,dev) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)'),
    last: db.prepare('SELECT * FROM att WHERE uid=? AND del=0 ORDER BY at DESC, n DESC LIMIT 1'),
    day: db.prepare('SELECT * FROM att WHERE uid=? AND day=? AND del=0 ORDER BY at, n'),
    range: db.prepare('SELECT * FROM att WHERE day>=? AND day<=? AND del=0 ORDER BY at, n'),
    one: db.prepare('SELECT * FROM att WHERE n=?'),
    del: db.prepare('UPDATE att SET del=1, note=COALESCE(note,\'\')||? WHERE n=?'),
  };
  const aOut = r => r && { n: r.n, uid: r.uid, name: r.name, kind: r.kind, at: r.at, day: r.day, dist: r.dist == null ? null : Math.round(r.dist), acc: r.acc == null ? null : Math.round(r.acc), man: !!r.man, by: r.by || '', note: r.note || '' };
  const dayOk = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));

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
    if (p === '/api/hours' && req.method === 'GET') {
      const h = hGet(), ms = Date.now(), o = { t: now(), h: { on: !!h.on, f: h.f, t: h.t, d: h.d }, ex: exempt(h, me, ms), off: offFor(me, ms), tmp: +(h.tmp[me.id] || 0) || 0 };
      if (hrs) { o.h.ex = h.ex; o.h.adm = h.adm; o.h.tmp = h.tmp; o.users = userAll.all().filter(u => u.active).map(u => ({ id: u.id, name: u.name, username: u.username, role: u.role, av: u.av || '' })); o.closed = closedAt(h, ms); }
      return send(res, 200, o);
    }
    if (p === '/api/hours' && req.method === 'POST') {
      if (!hrs) return bad(res, 403, 'دسترسی «ساعت کاری برنامه» برای حساب شما فعال نیست');
      const b = await readBody(req, 2e4), h = hGet();
      if (b.f != null) { if (hm(b.f) == null) return bad(res, 400, 'ساعت بسته شدن نادرست است'); h.f = String(b.f).padStart(5, '0'); }
      if (b.t != null) { if (hm(b.t) == null) return bad(res, 400, 'ساعت باز شدن نادرست است'); h.t = String(b.t).padStart(5, '0'); }
      if (hm(h.f) === hm(h.t)) return bad(res, 400, 'ساعت بسته شدن و باز شدن یکی است');
      if (b.on != null) h.on = !!b.on;
      if (Array.isArray(b.d)) { const d = [...new Set(b.d.map(Number).filter(x => Number.isInteger(x) && x >= 0 && x < 7))]; if (!d.length) return bad(res, 400, 'دست‌کم یک روز را انتخاب کنید'); h.d = d.sort(); }
      if (Array.isArray(b.ex)) h.ex = [...new Set(b.ex.map(Number).filter(x => Number.isInteger(x) && x > 0))];
      /* مدیرهای قفل‌شونده: خود مدیرِ ذخیره‌کننده را نمی‌شود از این‌جا اضافه/حذف کرد؛ دست‌کم یک مدیر فعال همیشه آزاد می‌ماند */
      /* قفل کردن مدیرها فقط با خود مدیر؛ کارمندِ دارای دسترسی «ساعت کاری» فقط کارمندها را تنظیم می‌کند */
      if (Array.isArray(b.adm) && admin) {
        const A = userAll.all().filter(u => u.active && u.role === 'admin').map(u => u.id), was = h.adm.includes(me.id);
        const n = [...new Set(b.adm.map(Number).filter(x => Number.isInteger(x) && A.includes(x) && x !== me.id))]; if (was) n.push(me.id);
        if (A.length && A.every(x => n.includes(x))) return bad(res, 400, 'دست‌کم یک مدیر باید همیشه بتواند وارد شود');
        h.adm = n.sort((x, y) => x - y);
      }
      /* باز کردن موقت برای یک کاربر: تا ساعت باز شدن بعدی (یا until داده‌شده، حداکثر ۲۴ ساعت) */
      if (b.tmp && typeof b.tmp === 'object') { const uid = toInt(b.tmp.uid); if (uid) { if (b.tmp.off) delete h.tmp[uid]; else { const c = closedAt({ ...h, on: true }, Date.now()), lim = Date.now() + 24 * 3600e3, u = Date.parse(b.tmp.until || '') || (c ? Date.parse(c.until) : Date.now() + 3 * 3600e3); h.tmp[uid] = Math.min(lim, u); } } }
      for (const k of Object.keys(h.tmp)) if (+h.tmp[k] < Date.now()) delete h.tmp[k];
      setMeta('hours', h);
      return send(res, 200, { ok: true, h: { on: !!h.on, f: h.f, t: h.t, d: h.d, ex: h.ex, adm: h.adm, tmp: h.tmp }, closed: closedAt(h, Date.now()) });
    }

    /* ---- حضور و غیاب ---- */
    if (p === '/api/att' && req.method === 'GET') {
      const a = aGet(), T = teh(Date.now());
      return send(res, 200, { t: now(), day: T.d, cfg: { on: !!a.on, lat: a.lat, lng: a.lng, r: a.r, nm: a.nm }, last: aOut(qa.last.get(me.id)), today: qa.day.all(me.id, T.d).map(aOut) });
    }
    if (p === '/api/att' && req.method === 'POST') {
      const b = await readBody(req, 1e4), a = aGet(), kind = b.kind === 'out' ? 'out' : b.kind === 'in' ? 'in' : '';
      if (!kind) return bad(res, 400, 'نوع ثبت نادرست است');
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
      return send(res, 200, { ok: true, rec: aOut(qa.one.get(r.lastInsertRowid)) });
    }
    if (p === '/api/att/cfg' && req.method === 'POST') {
      if (!attA) return bad(res, 403, 'دسترسی «حضور و غیاب همه» برای حساب شما فعال نیست');
      const b = await readBody(req, 1e4), a = aGet();
      if (b.on != null) a.on = !!b.on;
      if (b.lat != null || b.lng != null) { const lat = Number(b.lat), lng = Number(b.lng); if (!isNum(lat) || !isNum(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return bad(res, 400, 'موقعیت نادرست است'); a.lat = lat; a.lng = lng; }
      if (b.r != null) { const r = Number(b.r); if (!isNum(r) || r < 15 || r > 2000) return bad(res, 400, 'شعاع باید بین ۱۵ تا ۲۰۰۰ متر باشد'); a.r = Math.round(r); }
      if (b.nm != null) a.nm = clean(b.nm, 40) || 'مغازه';
      if (a.on && (!isNum(a.lat) || !isNum(a.lng))) return bad(res, 400, 'اول موقعیت مغازه را تعیین کنید');
      setMeta('att', a);
      return send(res, 200, { ok: true, cfg: { on: !!a.on, lat: a.lat, lng: a.lng, r: a.r, nm: a.nm } });
    }
    if (p === '/api/att/list' && req.method === 'GET') {
      if (!attA) return bad(res, 403, 'دسترسی «حضور و غیاب همه» برای حساب شما فعال نیست');
      const f = String(url.searchParams.get('from') || ''), t = String(url.searchParams.get('to') || '');
      if (!dayOk(f) || !dayOk(t)) return bad(res, 400, 'بازه نادرست');
      return send(res, 200, { rows: qa.range.all(f, t).map(aOut), users: userAll.all().map(u => ({ id: u.id, name: u.name, username: u.username, role: u.role, active: !!u.active, av: u.av || '' })), day: teh(Date.now()).d });
    }
    if (p === '/api/att/man' && req.method === 'POST') {
      if (!attA) return bad(res, 403, 'دسترسی «حضور و غیاب همه» برای حساب شما فعال نیست');
      const b = await readBody(req, 1e4), uid = toInt(b.uid), kind = b.kind === 'out' ? 'out' : b.kind === 'in' ? 'in' : '', ms = Date.parse(b.at || '');
      const u = uid && userOne.get(uid); if (!u) return bad(res, 400, 'کاربر پیدا نشد'); if (!kind || !Number.isFinite(ms)) return bad(res, 400, 'زمان یا نوع نادرست است');
      if (ms > Date.now() + 60e3) return bad(res, 400, 'زمان آینده را نمی‌شود ثبت کرد');
      const r = qa.add.run(uid, u.name, kind, new Date(ms).toISOString(), dayOk(b.day) ? b.day : teh(ms).d, null, null, null, null, 1, me.name, clean(b.note, 200) || null, null);
      return send(res, 200, { ok: true, rec: aOut(qa.one.get(r.lastInsertRowid)) });
    }
    if (p === '/api/att/del' && req.method === 'POST') {
      if (!attA) return bad(res, 403, 'دسترسی «حضور و غیاب همه» برای حساب شما فعال نیست');
      const b = await readBody(req, 1e4), r = qa.one.get(toInt(b.n)); if (!r) return bad(res, 404, 'پیدا نشد');
      qa.del.run(' [حذف ' + me.name + ' ' + now() + ']', r.n); return send(res, 200, { ok: true });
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
      return send(res, 200, { msg: mOut(qc.msg.get(r.lastInsertRowid)), v: CV });
    }
    if (p === '/api/chat/edit' && req.method === 'POST') {
      const b = await readBody(req, 2e4), m = qc.msg.get(toInt(b.n)), c = m && get(m.chat);
      if (!m || !c || m.del || m.sys) return bad(res, 404, 'پیام پیدا نشد'); if (m.uid !== me.id) return bad(res, 403, 'فقط پیام خودتان را می‌توانید ویرایش کنید');
      const text = clean(b.text, 4000); if (!text && !m.img) return bad(res, 400, 'پیام خالی است');
      const v = cvNext(); qc.msgEdit.run(text || null, now(), v, m.n); qc.touch.run(c.upd, v, c.id);
      return send(res, 200, { msg: mOut(qc.msg.get(m.n)), v: CV });
    }
    if (p === '/api/chat/del' && req.method === 'POST') {
      const b = await readBody(req, 1e4), m = qc.msg.get(toInt(b.n)), c = m && get(m.chat);
      if (!m || !c) return bad(res, 404, 'پیام پیدا نشد'); if (m.uid !== me.id && !isAdm(c, me)) return bad(res, 403, 'فقط پیام خودتان را می‌توانید پاک کنید');
      const v = cvNext(); qc.msgDel.run(v, m.n); qc.touch.run(c.upd, v, c.id);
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
      return send(res, 200, { chat: cOut(qc.one.get(r.lastInsertRowid)), v: CV });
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
      return send(res, 200, { chat: cOut(qc.one.get(c.id)), v: CV });
    }
    if (p === '/api/chat/leave' && req.method === 'POST') {
      const b = await readBody(req, 1e4), c = get(b.chat); if (!c) return bad(res, 404, 'گفتگو پیدا نشد');
      if (c.kind === 'dm') return bad(res, 400, 'از گفتگوی دونفره نمی‌شود بیرون رفت');
      let mem = jp(c.members, []).filter(x => x !== me.id), adm = jp(c.admins, []).filter(x => x !== me.id), owner = c.owner;
      if (owner === me.id) { owner = adm[0] || mem[0] || null; if (owner && !adm.includes(owner)) adm.push(owner); }
      qc.upd.run(c.title, c.about, c.av, JSON.stringify(mem), JSON.stringify(adm), owner, now(), cvNext(), mem.length ? 0 : 1, c.id);
      if (mem.length) sysMsg(c.id, me.id, 'از ' + (c.kind === 'channel' ? 'کانال' : 'گروه') + ' بیرون رفت');
      return send(res, 200, { ok: true, v: CV });
    }
    if (p === '/api/chat/rm' && req.method === 'POST') {
      const b = await readBody(req, 1e4), c = get(b.chat); if (!c) return bad(res, 404, 'گفتگو پیدا نشد');
      if (c.kind === 'dm' || !(admin || c.owner === me.id)) return bad(res, 403, 'فقط سازنده ' + (c.kind === 'channel' ? 'کانال' : 'گروه') + ' یا مدیر برنامه می‌تواند پاکش کند');
      qc.upd.run(c.title, c.about, c.av, c.members, c.admins, c.owner, now(), cvNext(), 1, c.id);
      return send(res, 200, { ok: true, v: CV });
    }
    return bad(res, 404, 'not found');
  }
  return { offFor, offMsg, OPEN, handle, seen: id => SEEN.set(id, Date.now()), cv: () => CV, teh, closedAt };
};
