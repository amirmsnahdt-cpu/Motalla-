'use strict';
/* سرور مطلا — بدون وابستگی خارجی (Node.js 22+ و SQLite داخلی) */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');

const PORT = +process.env.PORT || 3000;
process.on('uncaughtException', e => { console.error('uncaught:', e); });
process.on('unhandledRejection', e => { console.error('unhandled:', e); });
const ROOT = path.join(__dirname, '..');
// پوشه داده: اول DATA_DIR، بعد پوشه data کنار برنامه (دیسک لیارا روی همین سوار می‌شود)
function pickDataDir() {
  const C = process.env.DATA_DIR ? [process.env.DATA_DIR] : [path.join(ROOT, 'data'), '/app/data', '/usr/src/app/data'];
  for (const c of C) {
    let p = c;
    try { const l = fs.readlinkSync(c); p = path.resolve(path.dirname(c), l); } catch (e) { /* not a symlink */ }
    try {
      fs.mkdirSync(p, { recursive: true });
      const t = path.join(p, '.w'); fs.writeFileSync(t, '1'); fs.unlinkSync(t);
      return p;
    } catch (e) { console.error('data dir not usable:', c, '->', p, e.code || e.message); }
  }
  throw new Error('no writable data directory (tried ' + C.join(', ') + ')');
}
const DATA_DIR = pickDataDir();
const SESSION_DAYS = 30;   // بعد از ۳۰ روز یک بار نام کاربری و رمز دوباره خواسته می‌شود (گوشی گم‌شده = دسترسی محدود)
const ALLOWED_ORIGINS = new Set(['https://raw.githack.com', ...(process.env.EXTRA_ORIGINS || '').split(',').filter(Boolean)]);
const COLLS = new Set(['entries', 'sources', 'batches', 'creds', 'custs', 'trash', 'audit', 'drafts']);

const films = new DatabaseSync(path.join(DATA_DIR,'doc-films.sqlite')), filmTTL=7*86400000;
films.exec('CREATE TABLE IF NOT EXISTS clips(k TEXT PRIMARY KEY,uid INTEGER,at INTEGER,type TEXT,body BLOB)');
function pruneFilms(){films.prepare('DELETE FROM clips WHERE at<=?').run(Date.now()-filmTTL)}
pruneFilms();
setInterval(pruneFilms,3600000).unref();
const db = new DatabaseSync(path.join(DATA_DIR, 'motalla.db'));
db.exec(`
PRAGMA journal_mode=WAL;
PRAGMA synchronous=NORMAL;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  pass TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  last_login TEXT
);
/* ورود با اثر انگشت: هر گوشی یک کلید ورود؛ روی سرور فقط هش رمزش. خود رمز در Android Keystore گوشی است و فقط با اثر انگشت باز می‌شود */
CREATE TABLE IF NOT EXISTS bio_keys(
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  secret TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_used TEXT,
  device TEXT
);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  device TEXT
);
CREATE TABLE IF NOT EXISTS docs(
  coll TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT,
  deleted INTEGER NOT NULL DEFAULT 0,
  ver INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT,
  PRIMARY KEY(coll, id)
);
CREATE INDEX IF NOT EXISTS docs_ver ON docs(ver);
CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS changes(n INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, user TEXT, coll TEXT NOT NULL, doc TEXT NOT NULL, label TEXT, field TEXT NOT NULL, old TEXT, new TEXT, alert INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS imgs(k TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS imgs_old(n INTEGER PRIMARY KEY AUTOINCREMENT, k TEXT NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL, removed_at TEXT NOT NULL, removed_by TEXT);
/* v78.9: نسخه قبلی حساب مشتری پیش از حذف حساب یا حذف ردیفی از گردشش (۹۰ روز نگه داشته می‌شود) */
CREATE TABLE IF NOT EXISTS docs_old(n INTEGER PRIMARY KEY AUTOINCREMENT, coll TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, removed_at TEXT NOT NULL, removed_by TEXT, why TEXT);
`);

// ستون دسترسی‌ها (برای پایگاه‌داده‌های قدیمی اضافه می‌شود)
try { db.exec('ALTER TABLE users ADD COLUMN perms TEXT'); } catch (e) { /* از قبل هست */ }
try { db.exec('ALTER TABLE users ADD COLUMN av TEXT'); } catch (e) { /* v76.1: کلید عکس پروفایل کاربر */ }
try { db.exec('ALTER TABLE users ADD COLUMN phone TEXT'); } catch (e) { /* v125.8: موبایل برای کد ورود پیامکی */ }
try { db.exec('ALTER TABLE users ADD COLUMN otp INTEGER NOT NULL DEFAULT 0'); } catch (e) { /* v125.8: ورود با کد پیامکی روشن/خاموش */ }
try { db.exec('ALTER TABLE sessions ADD COLUMN pv INTEGER NOT NULL DEFAULT 0'); } catch (e) { /* v78.9: نشست لینک پیش‌نمایش */ }
/* ---------- دسترسی‌ها: مدیر همه را دارد؛ کارمند فقط آنچه مدیر روشن کرده ---------- */
/* v123.2: دسترسی بخش‌های تنظیمات (sh آبشده شرطی، phq عکس اجباری، chat پیام‌رسان، att حضور و غیاب همه، hrs ساعت کاری، chg تغییرات شبا و مبلغ، bkp پشتیبان، ip آی‌پی و لینک نصب).
   کاربران و بازگردانی پشتیبان همیشه فقط مدیر */
const PERMS = ['add', 'edit', 'del', 'split', 'track', 'close', 'unsend', 'debt', 'src', 'bank', 'undo', 'export', 'doc', 'docEd', 'quoteSelf', 'zeroCash', 'growCash', 'zeroGold', 'growGold', 'tradeAll', 'docDel', 'cuEd', 'stock', 'goods', 'rep', 'hist', 'inv', 'sh', 'phq', 'chat', 'att', 'hrs', 'chg', 'bkp', 'ip'];
const DEF_STAFF = ['add', 'edit', 'split', 'track', 'close', 'debt', 'export', 'doc', 'docEd', 'cuEd', 'rep', 'hist', 'sh', 'chat'];
const PMARK = ['v2', 'v3', 'v4'];
/* v124.0: بخش‌های داخل زبانه‌های نوار پایین = کلیدهای «پنهان» (x:…): نبودن کلید یعنی آن بخش را می‌بیند؛ مدیر هیچ‌وقت ندارد.
   x:dep واریزی‌های خانه و لیست‌ها، x:cuSum جمع حساب‌ها، x:bkSum جمع بانک‌ها، x:hAll کار همکاران، x:dash داشبورد، x:r.<گزارش> هر گزارش */
const XK = /^x:[A-Za-z]{1,8}(\.[a-z]{2,6})?$/;
const pOk = x => PERMS.includes(x) || PMARK.includes(x) || XK.test(x);
/* v115.0: کاربرانی که پیش از دسترسی‌های تازه ذخیره شده‌اند (بدون نشان v2) همان کارهای قبلی را می‌توانند (برنامه هم همین permX را دارد) */
/* v123.2: کاربرانی که پیش از دسترسی‌های تنظیمات ذخیره شده‌اند (بدون نشان v3): آبشده شرطی از «حساب مشتریان» (همان قاعده قبلی) و پیام‌رسان برای همه */
function permX(a) { const S = new Set(a);
  if (!S.has('v2')) { if (S.has('debt')) ['doc', 'docEd', 'cuEd'].forEach(k => S.add(k)); if (S.has('del')) S.add('docDel'); if (S.has('src')) ['stock', 'goods'].forEach(k => S.add(k)); S.add('rep'); S.add('hist'); }
  if (!S.has('v3')) { if (S.has('debt')) S.add('sh'); S.add('chat'); }
  /* v123.8: زبانه بانک (bank) تا امروز همراه «بانک‌ها و منابع» (src) بود */
  if (!S.has('v4')) { if (S.has('src')) S.add('bank'); }
  return [...S].filter(x => !PMARK.includes(x)); }
/* حساب مشتریان (سندها، کالا، موجودی و تنظیمات فاکتور در custs ذخیره می‌شوند) */
const CUST_PERMS = ['debt', 'doc', 'docEd', 'docDel', 'cuEd', 'stock', 'goods', 'inv'];
const IMG_PERMS = ['edit', 'track', 'debt', 'del'];
/* v128.2 خواسته صاحب اپ: فقط مدیر کل مجوز نامحدود دارد. مدیر از همان فهرست مجوزهای انتخابی استفاده می‌کند. */
const accountRole = role => role === 'admin' || role === 'manager' ? role : 'staff';
function userPerms(u) {
  if (!u) return [];
  if (u.role === 'admin') return PERMS.slice();
  let p = null; try { p = JSON.parse(u.perms || 'null'); } catch (e) { }
  /* نشان v2 در پاسخ می‌ماند تا برنامه دوباره از روی دسترسی‌های قدیمی گسترش ندهد (بقیه کد فقط P.has(کلید) می‌پرسد) */
  return (Array.isArray(p) ? permX(p.filter(pOk)).filter(x => PERMS.includes(x) || XK.test(x)) : DEF_STAFF.slice()).concat(PMARK);
}
const cleanPerms = v => Array.isArray(v) ? [...new Set(v.map(String).filter(pOk))].slice(0, 120) : null;
const hasPerm = (u, k) => !!u && (u.role === 'admin' || userPerms(u).includes(k));
const now = () => new Date().toISOString();
const q = {
  userCount: db.prepare('SELECT COUNT(*) n FROM users'),
  userByName: db.prepare('SELECT * FROM users WHERE username=?'),
  userById: db.prepare('SELECT * FROM users WHERE id=?'),
  users: db.prepare('SELECT id,username,name,role,perms,active,created_at,last_login,phone,otp FROM users ORDER BY id'),
  addUser: db.prepare('INSERT INTO users(username,name,pass,role,active,created_at,perms) VALUES(?,?,?,?,1,?,?)'),
  addSession: db.prepare('INSERT INTO sessions(token,user_id,created_at,expires_at,device,pv) VALUES(?,?,?,?,?,?)'),
  pvSession: db.prepare('UPDATE sessions SET pv=1, expires_at=MIN(expires_at, ?) WHERE token=?'),
  keepOldDoc: db.prepare('INSERT INTO docs_old(coll,id,data,removed_at,removed_by,why) VALUES(?,?,?,?,?,?)'),
  purgeOldDocs: db.prepare('DELETE FROM docs_old WHERE removed_at<?'),
  session: db.prepare('SELECT s.expires_at, s.pv AS s_pv, u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?'),
  delSession: db.prepare('DELETE FROM sessions WHERE token=?'),
  delUserSessions: db.prepare('DELETE FROM sessions WHERE user_id=?'),
  addBioKey: db.prepare('INSERT INTO bio_keys(id,user_id,secret,created_at,device) VALUES(?,?,?,?,?)'),
  bioKey: db.prepare('SELECT * FROM bio_keys WHERE id=?'),
  delBioKey: db.prepare('DELETE FROM bio_keys WHERE id=? AND user_id=?'),
  delUserBioKeys: db.prepare('DELETE FROM bio_keys WHERE user_id=?'),
  usedBioKey: db.prepare('UPDATE bio_keys SET last_used=? WHERE id=?'),
  trimBioKeys: db.prepare('DELETE FROM bio_keys WHERE user_id=? AND id NOT IN (SELECT id FROM bio_keys WHERE user_id=? ORDER BY created_at DESC LIMIT 10)'),
  delOtherSessions: db.prepare('DELETE FROM sessions WHERE user_id=? AND token<>?'),
  purgeSessions: db.prepare('DELETE FROM sessions WHERE expires_at<?'),
  getDoc: db.prepare('SELECT * FROM docs WHERE coll=? AND id=?'),
  putDoc: db.prepare(`INSERT INTO docs(coll,id,data,deleted,ver,updated_at,updated_by) VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(coll,id) DO UPDATE SET data=excluded.data,deleted=excluded.deleted,ver=excluded.ver,updated_at=excluded.updated_at,updated_by=excluded.updated_by`),
  since: db.prepare('SELECT coll,id,data,deleted,ver FROM docs WHERE ver>? ORDER BY ver LIMIT ?'),
  allLive: db.prepare("SELECT coll,id,data,deleted,ver FROM docs WHERE deleted=0 AND coll<>'audit'"),
  recentAudit: db.prepare("SELECT coll,id,data,deleted,ver FROM docs WHERE deleted=0 AND coll='audit' ORDER BY ver DESC LIMIT 500"),
  /* v117.4: تاریخچه در یک بازه زمانی (گوشی فقط ۴۰۰ ردیف آخر را نگه می‌دارد) */
  auditRange: db.prepare("SELECT id,data,json_extract(data,'$.ts') AS stamp FROM docs WHERE deleted=0 AND coll='audit' AND json_extract(data,'$.ts') >= ? AND json_extract(data,'$.ts') < ? AND (json_extract(data,'$.ts'),id) < (?,?) ORDER BY json_extract(data,'$.ts') DESC,id DESC LIMIT ?"),
  /* v108.2: اثر انگشت داده‌ها برای وارسی گوشی (تعداد و جمع ver هر مجموعه؛ پیش‌نویس تخصیص خالی را گوشی نگه نمی‌دارد) */
  ckSum: db.prepare("SELECT coll, COUNT(*) AS n, SUM(ver) AS x FROM docs WHERE deleted=0 AND coll<>'audit' AND NOT (coll='drafts' AND data LIKE '%\"parts\":[]%') GROUP BY coll"),
  getMeta: db.prepare('SELECT v FROM meta WHERE k=?'),
  setMeta: db.prepare('INSERT INTO meta(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v'),
  getImg: db.prepare('SELECT data FROM imgs WHERE k=?'),
  hasImg: db.prepare('SELECT 1 x FROM imgs WHERE k=?'),
  putImg: db.prepare('INSERT INTO imgs(k,data,updated_at) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at'),
  delImg: db.prepare('DELETE FROM imgs WHERE k=?'),
  // نسخه قبلی هر عکس پیش از حذف یا جایگزینی اینجا نگه داشته می‌شود (۹۰ روز)
  keepOldImg: db.prepare('INSERT INTO imgs_old(k,data,updated_at,removed_at,removed_by) SELECT k,data,updated_at,?,? FROM imgs WHERE k=?'),
  purgeOldImgs: db.prepare('DELETE FROM imgs_old WHERE removed_at<?'),
  // تاریخچه تغییرات فیلدهای حساس روی سرور: فقط افزودنی؛ هیچ مسیری برای ویرایش یا حذفش وجود ندارد
  addChange: db.prepare('INSERT INTO changes(ts,user,coll,doc,label,field,old,new,alert) VALUES(?,?,?,?,?,?,?,?,?)'),
  listChanges: db.prepare('SELECT * FROM changes ORDER BY n DESC LIMIT ?'),
  listChangesB: db.prepare('SELECT * FROM changes WHERE n < ? ORDER BY n DESC LIMIT ?'),
  unseenChanges: db.prepare('SELECT COUNT(*) c FROM changes WHERE alert=1 AND n>?'),
  allDocs: db.prepare('SELECT coll,id,data,deleted,ver,updated_at,updated_by FROM docs WHERE deleted=0 ORDER BY coll,id'),
};
let VER = +(q.getMeta.get('ver') || { v: 0 }).v || 0;
const nextVer = () => { VER += 1; q.setMeta.run('ver', String(VER)); return VER; };
/* v108.2: اثر انگشت فقط وقتی داده عوض شده دوباره حساب می‌شود */
let CKC = null;
function ckSums() { if (CKC && CKC.v === VER) return CKC.s; const s = {}; for (const r of q.ckSum.all()) s[r.coll] = { n: Number(r.n) || 0, x: Number(r.x) || 0 }; CKC = { v: VER, s }; return s; }
function tx(fn) { db.exec('BEGIN IMMEDIATE'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { try { db.exec('ROLLBACK'); } catch (_) { } throw e; } }

/* ---------- رمز عبور ---------- */
function hashPass(p) { const salt = crypto.randomBytes(16); const h = crypto.scryptSync(String(p), salt, 64, { N: 16384, r: 8, p: 1 }); return 'scrypt$' + salt.toString('hex') + '$' + h.toString('hex'); }
function checkPass(p, stored) {
  try { const [alg, s, h] = String(stored).split('$'); if (alg !== 'scrypt') return false; const want = Buffer.from(h, 'hex'); const got = crypto.scryptSync(String(p), Buffer.from(s, 'hex'), want.length, { N: 16384, r: 8, p: 1 }); return crypto.timingSafeEqual(want, got); } catch (e) { return false; }
}
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const pubUser = u => ({ id: u.id, username: u.username, name: u.name, role: u.role, perms: userPerms(u), active: !!u.active, created_at: u.created_at, last_login: u.last_login || null, av: u.av || '', phone: u.phone || '', otp: !!u.otp });

/* ---------- ادغام سه‌طرفه (برای ویرایش هم‌زمان چند کاربر) ---------- */
function stable(v) { if (v === undefined) return 'u'; if (v === null || typeof v !== 'object') return JSON.stringify(v); if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']'; return '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}'; }
const eq = (a, b) => stable(a) === stable(b);
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isIdArr = v => Array.isArray(v) && v.every(x => isObj(x) && x.id !== undefined && x.id !== null);
function merge3(base, mine, theirs) {
  if (eq(mine, base)) return theirs;
  if (eq(theirs, base) || eq(mine, theirs)) return mine;
  if (isObj(mine) && isObj(theirs)) {
    const b = isObj(base) ? base : {}, out = {};
    const keys = new Set([...Object.keys(b), ...Object.keys(mine), ...Object.keys(theirs)]);
    for (const k of keys) {
      const inM = k in mine, inT = k in theirs, inB = k in b;
      if (!inM && inB) { if (inT && !eq(theirs[k], b[k])) out[k] = theirs[k]; continue; }   // حذف محلی
      if (!inT && inB) { if (inM && !eq(mine[k], b[k])) out[k] = mine[k]; continue; }      // حذف از طرف دیگر
      const v = merge3(inB ? b[k] : undefined, inM ? mine[k] : undefined, inT ? theirs[k] : undefined);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if (isIdArr(mine) && isIdArr(theirs) && (base === undefined || base === null || isIdArr(base))) {
    const key = x => String(x.id), B = new Map((base || []).map(x => [key(x), x])), M = new Map(mine.map(x => [key(x), x])), T = new Set(theirs.map(key)), out = [];
    for (const t of theirs) {
      const k = key(t);
      if (M.has(k)) out.push(merge3(B.get(k), M.get(k), t));
      else if (B.has(k)) { if (!eq(t, B.get(k))) out.push(t); }   // محلی حذف شده؛ اگر دیگری تغییرش داده نگه دار
      else out.push(t);
    }
    for (const m of mine) { const k = key(m); if (T.has(k)) continue; if (B.has(k)) { if (!eq(m, B.get(k))) out.push(m); } else out.push(m); }
    return out;
  }
  return mine;
}

/* ---------- مجوزها ---------- */
/* v90.9: «بخش» یک واریزی (splitOf: پرداخت از چند منبع، مانده بعد از کم شدن تسویه مشتری) واریزی تازه نیست: با مجوز «تقسیم» یا «ویرایش»
   ساخته و برداشته می‌شود (قبلاً «ثبت واریزی»/«حذف» می‌خواست؛ کاربر تقسیم بدون آن‌ها مبلغ واریزی اصلی را کم می‌کرد ولی بخش تازه رد می‌شد → مبلغ گم می‌شد).
   شرط: واریزی اصلی روی سرور هست و شبای بخش همان شبای اصلی است (پول به حساب دیگری نمی‌رود). */
const isPiece = d => isObj(d) && d.splitOf !== undefined && d.splitOf !== null && d.splitOf !== '';
function pieceOk(d) { const r = q.getDoc.get('entries', sv(d.splitOf)); if (!r || r.deleted) return false; try { return sv(JSON.parse(r.data).iban) === sv(d.iban); } catch (e) { return false; } }
function deny(user, coll, deleting, theirs, data) {
  if (user.role === 'admin') return null;
  const P = new Set(userPerms(user));
  if (coll === 'sources') return P.has('src') ? null : 'تغییر منابع پرداخت برای حساب شما مجاز نیست';
  if (coll === 'entries' && (P.has('split') || P.has('edit'))) {
    if (deleting && isPiece(theirs)) return null;
    if (!deleting && !theirs && isPiece(data) && pieceOk(data)) return null;
  }
  if (deleting && (coll === 'entries' || coll === 'creds')) return P.has('del') ? null : 'حذف برای حساب شما مجاز نیست';
  if (deleting && coll === 'batches' && theirs && theirs.closed) return P.has('del') ? null : 'حذف لیست بایگانی‌شده برای حساب شما مجاز نیست';
  if (!deleting && !theirs && coll === 'entries' && !P.has('add') && !P.has('undo')) return 'ثبت واریزی برای حساب شما مجاز نیست';
  if (!deleting && coll === 'creds' && !P.has('debt')) return 'تسویه بدهی برای حساب شما مجاز نیست';
  if (coll==='custs' && deleting && theirs?.quoteRequests?.length) return 'حذف درخواست قیمت فقط با مدیر است';
  if (coll === 'custs' && deleting && theirs?.sys === 'cfg' && theirs.docRules) return 'حذف تنظیمات خطاهای سند فقط با مدیر است';
  if (coll === 'custs' && deleting && theirs?.sys === 'cfg' && !P.has('inv')) return 'اجازه حذف تنظیمات چاپ ندارید';
  if (coll === 'custs') { if (deleting) return P.has('del') ? null : 'حذف برای حساب شما مجاز نیست'; return CUST_PERMS.some(k => P.has(k)) ? null : 'حساب مشتریان برای حساب شما مجاز نیست'; }
  // v78.9 امنیت: خالی کردن سطل زباله (حذف دائمی) هم مثل دکمه‌اش در برنامه مجوز «حذف» می‌خواهد
  if (deleting && coll === 'trash') return P.has('del') ? null : 'حذف دائمی برای حساب شما مجاز نیست';
  return null;
}

function auditEditOk(theirs, merged) {
  if (!isObj(merged)) return false;
  const a = { ...theirs }, b = { ...merged }; delete a.undone; delete b.undone;
  return eq(a, b) && (!theirs.undone || !!merged.undone);
}

/* ---------- محدودیت تلاش ورود ---------- */
const fails = new Map();
function throttled(key) { const f = fails.get(key); return f && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 1000) : 0; }
/* IP واقعی: پروکسی لیارا IP اتصال را به آخر X-Forwarded-For اضافه می‌کند؛ مقدارهای قبلی را خود درخواست‌دهنده می‌تواند جعل کند */
function clientIp(req) { const xf = String(req.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean); return xf.length ? xf[xf.length - 1] : String(req.socket.remoteAddress || ''); }
/* سقف دوم مستقل از IP: بیش از ۲۰ رمز اشتباه برای یک نام کاربری در ۱۵ دقیقه → آن نام ۱۵ دقیقه بسته (جلوی حدس رمز از چند IP) */
const userFails = new Map();
function userLocked(u) { const f = userFails.get(u); if (!f) return 0; if (Date.now() - f.t0 > 15 * 60e3 && f.until < Date.now()) { userFails.delete(u); return 0; } return f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 1000) : 0; }
function userFailed(u) { let f = userFails.get(u); if (!f || Date.now() - f.t0 > 15 * 60e3) f = { n: 0, t0: Date.now(), until: 0 }; f.n += 1; if (f.n >= 20) f.until = Date.now() + 15 * 60e3; userFails.set(u, f); }
function failed(key) { const f = fails.get(key) || { n: 0, until: 0 }; f.n += 1; if (f.n >= 5) { f.until = Date.now() + 60_000 * Math.min(15, f.n - 4); } fails.set(key, f); }

/* ---------- ابزار HTTP ---------- */
let APP_VER = '';
let APP_V = 0;
/* v78.8 امنیت: فقط اسکریپت‌های خود برنامه اجرا می‌شوند (فایل‌های همین سرور، کتابخانه Excel از cdnjs، و اسکریپت‌ها/دستگیره‌های
   درون‌خطی ثابت index.html با هش). اگر روزی متنی مخرب وارد صفحه شود، مرورگر اجرایش نمی‌کند. هش‌ها با هر تغییر index.html تازه می‌شوند. */
const CSP_BASE = "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'";
const INLINE_HANDLERS = ['window.print()', 'window.close()', 'event.preventDefault();ACT.pwSave()'];
let CSP = CSP_BASE;
function cspBuild(html) {
  const h = x => "'sha256-" + crypto.createHash('sha256').update(x, 'utf8').digest('base64') + "'";
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => h(m[1]));
  const attrs = [...html.matchAll(/\son[a-z]+="([^"]*)"/g)].map(m => h(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&')));
  CSP = CSP_BASE + "; script-src 'self' https://cdnjs.cloudflare.com 'wasm-unsafe-eval' 'unsafe-hashes' " + [...new Set([...scripts, ...attrs, ...INLINE_HANDLERS.map(h)])].join(' ');
}
function appVersion() { try { const t = fs.readFileSync(path.join(ROOT, 'index.html')); APP_VER = sha(t).slice(0, 12); try { cspBuild(String(t)); } catch (e) { CSP = CSP_BASE; } const m = String(t).match(/const APP_V=(\d+(?:\.\d+)?)/); APP_V = m ? +m[1] : 0; } catch (e) { APP_VER = 'dev'; } return APP_VER; }
appVersion();
function cors(req, res) {
  const o = req.headers.origin;
  if (o && ALLOWED_ORIGINS.has(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS'); res.setHeader('Access-Control-Expose-Headers', 'X-App-Version'); res.setHeader('Access-Control-Max-Age', '86400'); }
}
function send(res, code, obj) { const b = JSON.stringify(obj); res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-App-Version': APP_VER }); res.end(b); }
/* هدرهای امنیتی مرورگر برای همه پاسخ‌ها: اجازه نمایش داخل صفحه سایت دیگر (کلیک‌دزدی) نیست، نوع فایل حدس زده نمی‌شود،
   آدرس صفحه به سایت‌های دیگر فرستاده نمی‌شود، و مرورگر همیشه با HTTPS وصل می‌شود */
function secHeaders(req, res) {
  res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('Permissions-Policy', 'geolocation=(self), microphone=(), payment=(), usb=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https') res.setHeader('Strict-Transport-Security', 'max-age=15552000');
}
/* v78.8 امنیت: هر کارمند در روز حداکثر ۵۰۰ عکس یا ۶۰۰ مگابایت (جلوی پر کردن دیسک سرور)؛ مدیر محدودیت ندارد */
const IMG_DAY = new Map(), IMG_MAX_N = 500, IMG_MAX_B = 600 * 1048576;
/* v126.0: کلید عکس + عکس‌هایی که گوشی‌ها پیدا نکرده‌اند (فقط در حافظه؛ ۳ روز) */
const IMGK = /^[A-Za-z0-9:_\-.]{1,120}$/, IMG_WANT = new Map();
function imgWantL() {
  if (!IMG_WANT.size) return null; const cut = Date.now() - 3 * 864e5, out = [];
  for (const [k, w] of IMG_WANT) { if (w.at < cut || q.hasImg.get(k)) { IMG_WANT.delete(k); continue; } if (out.length < 60) out.push(k); }
  return out.length ? out : null;
}
function imgQuota(uid, bytes) {
  const k = uid + '|' + new Date(Date.now() + 3.5 * 3600e3).toISOString().slice(0, 10), q = IMG_DAY.get(k) || { n: 0, b: 0 };
  if (q.n + 1 > IMG_MAX_N || q.b + bytes > IMG_MAX_B) return false;
  q.n += 1; q.b += bytes; IMG_DAY.set(k, q);
  if (IMG_DAY.size > 500) for (const x of IMG_DAY.keys()) { if (!x.endsWith(k.slice(-10))) IMG_DAY.delete(x); }
  return true;
}
const bad = (res, code, msg) => send(res, code, { error: msg });
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(Object.assign(new Error('too large'), { code: 413 })); req.destroy(); return; } chunks.push(c); });
    req.on('end', () => { try { const s = Buffer.concat(chunks).toString('utf8'); resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(Object.assign(new Error('bad json'), { code: 400 })); } });
    req.on('error', reject);
  });
}
function readRaw(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(Object.assign(new Error('too large'), { code: 413 })); req.destroy(); return; } chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks))); req.on('error', reject);
  });
}
function auth(req) {
  const h = req.headers.authorization || ''; const m = h.match(/^Bearer\s+([a-f0-9]{64})$/i); if (!m) return null;
  const row = q.session.get(sha(m[1])); if (!row || !row.active || row.expires_at < now()) return null;
  /* v78.9 امنیت: نشستی که از لینک پیش‌نمایش (دامنه مشترک githack) استفاده شود، از همان لحظه حداکثر یک ساعت اعتبار دارد */
  if (fromPreview(req) && !row.s_pv) q.pvSession.run(previewExp(), sha(m[1]));
  return { user: row, tokenHash: sha(m[1]) };
}
/* نشست‌های قدیمی (۱۸۰ روزه) به حداکثر ۳۰ روز از همین حالا کوتاه می‌شوند؛ کسی همین الان بیرون نمی‌افتد */
try { const cap = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString(); db.prepare('UPDATE sessions SET expires_at=? WHERE expires_at>?').run(cap, cap); } catch (e) { }
/* نسل کلید امضای فایل نصب اندروید روی سرور (dist/apk-key.txt که workflow ساخت APK می‌نویسد) */
/* v124.6: شماره نسخه آخرین APK (فایل dist/apk-ver.txt را workflow ساخت اندروید می‌نویسد = versionCode)؛ اپ نصب‌شده خودش را با آن مقایسه می‌کند */
function apkVer() { try { return +fs.readFileSync(path.join(ROOT, 'dist', 'apk-ver.txt'), 'utf8').trim() || 0; } catch (e) { return 0; } }
function apkKey() { try { return +fs.readFileSync(path.join(ROOT, 'dist', 'apk-key.txt'), 'utf8').trim() || 1; } catch (e) { return 1; } }
/* لینک‌های پیش‌نمایش (githack) دامنه‌ای مشترک بین همه کاربران گیت‌هاب دارند؛ فقط مدیر می‌تواند از آنجا وارد شود */
const PREVIEW_ORIGIN = 'https://raw.githack.com', fromPreview = req => req.headers.origin === PREVIEW_ORIGIN;
const PREVIEW_MSG = 'لینک پیش‌نمایش فقط برای مدیر است؛ برنامه اصلی را باز کنید';
/* v78.9 امنیت: raw.githack.com دامنه‌ای مشترک بین همه صفحه‌های گیت‌هاب است؛ ورود از پیش‌نمایش فقط یک ساعت می‌ماند */
const PREVIEW_MIN = 60, previewExp = () => new Date(Date.now() + PREVIEW_MIN * 60e3).toISOString();
function newSession(user, req) {
  const pv = fromPreview(req), tok = crypto.randomBytes(32).toString('hex'), exp = pv ? previewExp() : new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  q.addSession.run(sha(tok), user.id, now(), exp, String(req.headers['user-agent'] || '').slice(0, 200), pv ? 1 : 0);
  db.prepare('UPDATE users SET last_login=? WHERE id=?').run(now(), user.id);
  return tok;
}
const validUsername = u => /^[a-zA-Z0-9._-]{3,32}$/.test(u);
const validPass = p => typeof p === 'string' && p.length >= 8 && p.length <= 128;   // فقط برای رمز تازه؛ رمزهای قبلی همچنان کار می‌کنند

/* ---------- همگام‌سازی ---------- */
function rowOut(r) { return { coll: r.coll, id: r.id, ver: r.ver, deleted: !!r.deleted, data: r.deleted ? null : JSON.parse(r.data) }; }
/* فیلدهای اصلی واریزی: تغییرشان بعد از ثبت فقط با مجوز «ویرایش» (مبلغ با «ویرایش» یا «تقسیم»، برای پرداخت از چند منبع) */
const CORE_FIELDS = ['name', 'code', 'iban', 'card', 'holder', 'hnid', 'bank', 'phone', 'nid', 'title', 'amount'], ITEM_FIELDS = ['iban', 'amount', 'name', 'code'];
const ENTRY_FIELD_PERMS = [['payDate', ['edit', 'split']], ['entryDate', ['edit']], ['note', ['edit']], ['settles', ['edit', 'debt', 'track']]];
const sv = v => v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
const diffFields = (a, b, F) => F.filter(f => sv(a && a[f]) !== sv(b && b[f]));
/* مبلغ ردیف لیست با ثبت تسویه مشتری خودکار به «مبلغ واریزی − تسویه‌ها» تغییر می‌کند؛ این تغییرِ سازگار با واریزی روی سرور مجاز و بی‌اعلان است */
function itemRemOk(it) {
  const r = q.getDoc.get('entries', sv(it && it.id)); if (!r || r.deleted) return false;
  const e = JSON.parse(r.data), st = (Array.isArray(e.settles) ? e.settles : []).reduce((s, z) => s + (+(z && z.amount) || 0), 0);
  return +it.amount === Math.max(0, (+e.amount || 0) - st);
}
const itemDiff = (o, it) => diffFields(o, it, ITEM_FIELDS).filter(f => !(f === 'amount' && itemRemOk(it)));
/* ردیف‌های گردش حساب (txs) که در نسخه تازه نیستند (حذف نرم با del:true حذف به حساب نمی‌آید؛ داده می‌ماند) */
function txGone(a, b) { const keep = new Set((b && Array.isArray(b.txs) ? b.txs : []).filter(isObj).map(t => sv(t.id))); return (a && Array.isArray(a.txs) ? a.txs : []).filter(t => isObj(t) && !keep.has(sv(t.id))); }
// v133.1 خواسته صاحب اپ، اجازهٔ مستقل ساخت حساب قلک
const ADDK = { 'قلک': 'qlk', 'همکار': 'col', 'بانک': 'bank', 'هزینه': 'exp', 'سرمایه': 'cap', 'ذوب': 'melt', 'حساب داخلی': 'int' };
// v133.1 خواسته صاحب اپ، کد ملی مقصد در ارسال تازهٔ ماندهٔ سند، حتی برای مدیر
function holderIdOk(v) {
  if (typeof v !== 'string' || !/^\d{10}$/.test(v) || /^(\d)\1{9}$/.test(v)) return false;
  let sum = 0;
  for (let i=0; i<9; i++) sum += +v[i]*(10-i);
  const rem = sum % 11;
  return +v[9] === (rem<2 ? rem : 11-rem);
}
// v138.5 خواسته صاحب اپ، درخواست کارمند به‌تنهایی سند نیست. تصمیم برای هر درخواست یک بار ثبت می‌شود.
function quoteGuard(user,P,prior,c){
  const before=prior?.quoteRequests||[],after=c.quoteRequests||[];
  const admin=user.role==='admin',deny='این درخواست قیمت تغییر کرده یا دسترسی تأیید آن را ندارید';
  if(!Array.isArray(after)||!Array.isArray(before))return deny;
  if(before.length||after.length){
    const map=new Map(after.map(r=>[String(r?.id),r]));
    if(map.size!==after.length)return deny;
    const known=new Set();
    for(const o of before){
      const k=String(o.id),r=map.get(k);known.add(k);
      if(!r)return deny;
      if(eq(o,r))continue;
      if(!admin||o.decision||!['approved','rejected'].includes(r.decision)||!eq(r.doc,o.doc)||!eq(r.transfer,o.transfer))return deny;
      if(r.decision==='approved'&&!c.txs?.some(t=>t.id===r.tx&&t.quoteApproval?.request===r.id))return deny
    }
    const keys=new Set();
    for(const r of after){
      if(!r?.id||!r.doc?.tk||String(r.doc.cuId)!==String(c.id))return deny;
      if(!r.decision){
        const id=r.doc.edit?'edit:'+r.doc.edit.tx:'new:'+r.doc.tk;
        if(keys.has(id))return deny;
        keys.add(id)
      }
      if(known.has(String(r.id)))continue;
      if(!P.has('debt')||!P.has(r.doc.edit?'docEd':'doc')||r.decision||r.user!==user.id||
          r.by!==user.name||!Array.isArray(r.doc.xr)||!r.doc.xr.some(x=>x?.a==='gold'&&x.t==='buy')||
          !Array.isArray(r.doc.items)||!Array.isArray(r.doc.pays)||!Array.isArray(r.issues)||!r.issues.length||
          !r.issues.every(o=>o&&o.kind==='xr'&&['buy','manual','market','madeBuy'].includes(o.code)))return deny
    }
  }
  if(!Array.isArray(c.txs))return;
  const old=new Map((prior?.txs||[]).map(t=>[String(t?.id),t])),seen=new Set();
  for(const t of c.txs){
    if(!t||t.type!=='inv')continue;
    const prev=old.get(String(t.id)),ap=t.quoteApproval;
    const fresh=!eq(prev?.quoteApproval,ap);
    if(!admin&&fresh&&(!P.has('quoteSelf')||!P.has('debt')||!P.has(prev||t.edOf!=null?'docEd':'doc')||
       ap?.user!==user.id||ap.by!==user.name||!ap.at||ap.request||ap.requester||prev?.review||t.review||
       !Array.isArray(ap.issues)||!ap.issues.length||!ap.issues.every(o=>o?.kind==='xr'&&['buy','manual','market','madeBuy'].includes(o.code)&&
         t.xr?.[o.i]?.a==='gold'&&t.xr[o.i].t==='buy')))return deny;
    if(ap?.request&&!t.del){
      if(seen.has(ap.request)||!after.some(r=>r.id===ap.request&&r.tx===t.id&&r.decision==='approved'))return deny;
      seen.add(ap.request)
    }
    if(!admin&&!fresh&&(!prev||!eq(t.xr,prev.xr)||prev.rate!==t.rate||prev.del&&!t.del)&&highPurchase(t))
      return 'خرید بالاتر از خام به تأیید مدیر نیاز دارد';
    if(!admin&&prev?.review&&(!eq(t.xr,prev.xr)||t.rate!==prev.rate||t.total!==prev.total))return deny
  }
}
// v138.5 خواسته صاحب اپ، مقایسه در تراکنش خود سرور، مستقل از گروه‌های قابل مشاهده روی گوشی.
const accountIds=db.prepare(`SELECT id,json_extract(data,'$.phone') AS phone,json_extract(data,'$.nid') AS nid,
 json_extract(data,'$.cno') AS cno,json_extract(data,'$.grp') AS grp,json_extract(data,'$.qlkCode') AS qlkCode
 FROM docs WHERE coll='custs' AND deleted=0 AND NOT coalesce(json_extract(data,'$.del'),0)
 AND coalesce(json_extract(data,'$.sys'),'')=''`);
// v140.2 خواسته صاحب اپ، تشخیص تکرار پس از ادغام و داخل تراکنش، حتی در گروه‌های بسته.
function accountIdentity(c,k){
  if(k==='qlkCode'&&c?.grp!=='قلک')return '';
  const text=String(c?.[k]??'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
  if(k==='qlkCode')return text.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s‌‎‏]+/g,'');
  const d=text.replace(/\D/g,'');
  if(k==='cno')return d.replace(/^0+/,'');
  if(k==='phone')return d.replace(/^(?:(?:00)?98|0)?(9\d{9})$/,'0$1');
  return d?d.padStart(10,'0'):''
}
function accountDuplicate(id,old,c){
  if(c.sys||c.del)return '';
  const labels={nid:'کد ملی',phone:'شماره موبایل',qlkCode:'کد قلک',cno:'شماره مشتری'};
  const fields=[];
  for(const k of Object.keys(labels)){
    // شمارهٔ خودکار دو گوشی طبق روال قبلی در assignNumber یکتا می‌شود.
    if(k==='cno'&&!old&&!c.manualCno)continue;
    if(!c[k]&&!(k==='qlkCode'&&c.grp==='قلک'))continue;
    if(old&&!old.del&&!old.sys&&old[k]===c[k]&&(k!=='qlkCode'||old.grp===c.grp))continue;
    const value=accountIdentity(c,k);
    if(value&&(old?.del||old?.sys||value!==accountIdentity(old,k)))fields.push([k,value])
  }
  if(!fields.length)return '';
  for(const o of accountIds.iterate())if(String(o.id)!==String(id))for(const [k,value] of fields){
    if(value===accountIdentity(o,k))return labels[k]+' قبلاً در حساب دیگری ثبت شده است'
  }
  return ''
}

// v138.5 خواسته صاحب اپ، در همگام‌سازی همکار، فی دستی و مظنهٔ بالای حد خام سند باید از مسیر درخواست بیایند.
const quotePolicy=db.prepare(`SELECT json_extract(data,'$.docRules') rules FROM docs WHERE coll='custs'
 AND deleted=0 AND json_extract(data,'$.sys')='cfg' AND NOT coalesce(json_extract(data,'$.del'),0) LIMIT 1`);
function highPurchase(t){
  if(t.del||t.draft||!(+t.rate>0)||!Array.isArray(t.xr))return false;
  const rows=t.xr.filter(x=>x?.a==='gold'&&x.t==='buy'&&x.cat!=='مرجوعی'&&(!x.dpr||+x.mz||x.pgM));
  if(!rows.length)return false;
  const cfg=JSON.parse(quotePolicy.get()?.rules||'{}');
  function over(rule,v,limit){
    const o=cfg[rule],mode=o?.mode??(rule==='madeBuy'?'warn':'stop');
    const pct=Number.isFinite(o?.limit)&&o.limit>=0&&o.limit<=100?o.limit:rule==='buy'?0:.1;
    return mode==='stop'&&v>limit*(1+pct/100)
  }
  for(const x of rows){
    const rate=+t.rate,ay=+x.ay||750,base=ay>=730&&ay<750&&x.cat!=='آبشده'&&!x.sh?750:ay;
    const basis=x.ayw?1:base/750;
    if(+x.amT>0&&!(+x.am>0)){
      const n=+x.w||+x.n,w=x.ayw?Math.round(n*ay/750*1000)/1000:n;
      const raw=!x.cat||x.pz||['آبشده','متفرقه','تعویض','سکه پارسیان','پولی','قلک'].includes(x.cat);
      if(w>0&&over(raw?'manual':'madeBuy',Math.round(x.amT)/w,rate*basis))return true
    }
    if(x.pgM){
      if(over('buy',Math.round(x.rawPg??x.pg),Math.round(rate*basis)))return true
    }else if(+x.mz>0){
      const quote=+x.mzE&&Math.abs(x.mzE-x.mz)<=8?+x.mzE:+x.mz;
      const raw=+t.mz&&Math.round(t.mz/4.3318)===rate?+t.mz:Math.round(rate*4.3318);
      const f=(!x.pul&&x.cat!=='آبشده'&&!x.ayw&&ay>=700&&ay<750)?ay/750:1;
      const scale=x.mzk==='g'?1/4.3318:1;
      if(over('buy',Math.round(quote*f*scale),Math.round((x.mzk==='g'?rate:raw)*f*basis/(x.ayw?1:ay/750))))return true
    }
  }
  return false
}

function guardDoc(user, P, coll, theirs, merged, id) {
  if(coll==='custs'){
    const reason=accountDuplicate(id,theirs,merged)||quoteGuard(user,P,theirs,merged);
    if(reason)return reason
  }
  if (coll==='entries' && !theirs && !merged.del && merged.splitOf==null && merged.wd &&
      !Object.hasOwn(merged.wd,'w') && +merged.amount>1000000000 && !holderIdOk(merged.hnid))
    return 'برای واریز بالای ۱ میلیارد تومان کد ملی معتبر صاحب حساب الزامی است';
  if (user.role === 'admin') return null;
  // v135.3 خواسته صاحب اپ، تنظیم خطا و تأیید ثبت موقت فقط با مدیر، حتی هنگام همگام‌سازی گوشی قدیمی
  if (coll === 'custs' && (theirs?.sys === 'cfg' || merged?.sys === 'cfg') &&
      (!eq(theirs?.docRules,merged?.docRules) || (theirs?.docRules && (merged?.sys !== 'cfg'||!!theirs.del !== !!merged.del)))) return 'تنظیم خطاهای سند فقط با مدیر است';
  // v132.5 خواسته صاحب اپ، حذف و بازگردانی پیشنهادهای مشترک با مجوز متناظر
  if (coll === 'custs' && merged?.sys === 'cfg' && !eq(theirs?.dsHidden,merged.dsHidden)) {
    const old = theirs?.dsHidden || {}, next = merged.dsHidden || {};
    if (!isObj(next)) return 'فهرست شرح نامعتبر است';
    for (const k of new Set([...Object.keys(old), ...Object.keys(next)])) {
      const a = old[k] || {}, b = next[k] || {};
      if (!isObj(b)) return 'گروه شرح نامعتبر است';
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (a[key] === b[key]) continue;
        if (Object.hasOwn(a,key) && !P.has('undo')) return 'اجازه بازگردانی شرح ندارید';
        if (Object.hasOwn(b,key) && (!P.has('del') || typeof b[key] !== 'string' || !key.startsWith('@'))) return 'اجازه حذف شرح ندارید';
      }
    }
  }
  // The shared config also contains inventory. Check only print fields after merging.
  if (coll === 'custs' && !P.has('inv') && (theirs?.sys === 'cfg' || merged?.sys === 'cfg')) {
    if ((theirs && (theirs.sys !== merged.sys || !!theirs.del !== !!merged.del)) ||
        ['inv','stm','shop'].some(k => !eq(theirs?.[k],merged[k])))
      return 'اجازه تغییر تنظیمات فاکتور و چاپ ندارید';
  }
  if (coll === 'entries' && theirs) {
    for (const f of diffFields(theirs, merged, CORE_FIELDS)) if (f === 'amount' ? !(P.has('edit') || P.has('split')) : !P.has('edit')) return 'ویرایش واریزی برای حساب شما مجاز نیست';
    // v78.8 امنیت: فیلدهای دیگر واریزی هم همان مجوزهایی را می‌خواهند که دکمه‌هایشان در برنامه دارند
    for (const [f, need] of ENTRY_FIELD_PERMS) if (sv(theirs[f]) !== sv(merged[f]) && !need.some(x => P.has(x))) return 'این تغییر واریزی برای حساب شما مجاز نیست';
  }
  /* v126.6: ساختن حساب تازه از نوعی که برای این کاربر بسته است (یا عوض کردن نوع حساب به آن) — کلید پنهان x:add.<کد>.
     «مشتری» و بی‌گروه این‌جا نیست: حسابی که ثبت واریزی خودش می‌سازد هم همین نوع است (آن را «ثبت واریزی» تعیین می‌کند؛ برنامه دکمه‌ها را می‌بندد) */
  if (coll === 'custs' && isObj(merged) && !merged.sys && !merged.del) {
    // v131.1 خواسته صاحب اپ: شناسه ثبت‌کننده در گزارش شخصی قابل انتقال به همکار نیست.
    if (Array.isArray(merged.txs)) {
      const prior = new Map((Array.isArray(theirs?.txs) ? theirs.txs : []).filter(isObj).map(t => [sv(t.id), t]));
      for (const t of merged.txs) {
        if (!isObj(t)) continue;
        const old = prior.get(sv(t.id));
        if (!eq(old?.review ?? null,t.review ?? null) || (t.edOf != null && !old && prior.get(sv(t.edOf))?.review))
          return 'ثبت موقت و تأیید اصلاح سند فقط با مدیر است';
        if (t.type !== 'inv') continue;
        if (old && !eq(old.authorId ?? null, t.authorId ?? null)) return 'ثبت‌کنندهٔ سند را نمی‌توان تغییر داد';
        if (!old && t.authorId != null && t.edOf == null && sv(t.authorId) !== sv(user.id)) return 'ثبت سند به نام همکار مجاز نیست';
      }
    }
    if (!P.has('cuEd') && !eq(theirs?.goldPickup||null,merged.goldPickup||null)) return 'اجازهٔ تغییر نوبت تحویل ندارید';
    if (!P.has('cuEd') && !eq(theirs?.collectBy||null,merged.collectBy||null)) return 'اجازهٔ تغییر تاریخ تسویه ندارید';
    const g = sv(merged.grp).trim(), k = ADDK[g];
    // v133.1 خواسته صاحب اپ، دیدن یک قلک جای مجوز ساخت را نمی‌گیرد.
    if (k==='qlk' && !P.has('cuEd') && theirs?.grp!=='قلک') return 'اجازهٔ ساخت حساب قلک ندارید';
    if (k && P.has('x:add.' + k) && (!theirs || ADDK[sv(theirs.grp).trim()] !== k)) return 'ساختن حساب از نوع «' + g + '» برای حساب شما مجاز نیست';
  }
  /* v78.9 امنیت: «حذف از راه بازنویسی» — بدون مجوز حذف، سند را نمی‌شود با نسخه خالی یا ناقص جایگزین کرد */
  if (theirs && !P.has('del')) {
    if (coll === 'custs') {
      if (sv(theirs.sys) !== sv(merged.sys)) return 'تغییر نوع حساب برای حساب شما مجاز نیست';
      if (!theirs.sys && sv(theirs.name).trim() && !sv(merged.name).trim()) return 'پاک کردن نام حساب برای حساب شما مجاز نیست';
      if (txGone(theirs, merged).length) return 'حذف ردیف گردش حساب برای حساب شما مجاز نیست';
    }
    if (coll === 'entries') for (const f of ['name', 'amount']) if (sv(theirs[f]).trim() && !sv(merged[f]).trim()) return 'پاک کردن واریزی برای حساب شما مجاز نیست';
  }
  if (coll === 'batches' && !P.has('edit')) {
    const old = new Map(((theirs && theirs.items) || []).map(x => [sv(x && x.id), x]));
    for (const it of (merged && Array.isArray(merged.items) ? merged.items : [])) {
      if (!it) continue; const o = old.get(sv(it.id));
      if (o) { if (itemDiff(o, it).length) return 'ویرایش شبا یا مبلغ لیست برای حساب شما مجاز نیست'; continue; }
      // ردیف تازه در لیست: شبایش باید همان شبای ثبت‌شده واریزی روی سرور باشد
      const e = q.getDoc.get('entries', sv(it.id)); if (e && !e.deleted && sv(JSON.parse(e.data).iban) !== sv(it.iban)) return 'شبای ردیف لیست با شبای ثبت‌شده واریزی یکی نیست';
    }
  }
  return null;
}
function logChanges(user, coll, id, theirs, merged, splitIds) {
  const at = now(), name = user.name;
  if (coll === 'entries' && theirs) {
    const lb = sv(merged.name || theirs.name), split = merged.splitOf != null || splitIds.has(id);
    for (const f of diffFields(theirs, merged, CORE_FIELDS)) q.addChange.run(at, name, coll, id, lb, f, sv(theirs[f]), sv(merged[f]), (['iban', 'card', 'holder'].includes(f) || (f === 'amount' && !split)) ? 1 : 0);
  }
  if (coll === 'batches' && theirs) {
    const old = new Map((theirs.items || []).map(x => [sv(x && x.id), x]));
    for (const it of (merged.items || [])) { const o = it && old.get(sv(it.id)); if (!o) continue;
      for (const f of itemDiff(o, it)) q.addChange.run(at, name, coll, id + ':' + sv(it.id), sv(it.name), f, sv(o[f]), sv(it[f]), ['iban', 'amount'].includes(f) ? 1 : 0); }
  }
}
/* v128.4 خواسته صاحب اپ: در همان تراکنش ثبت، شماره‌های اشغال‌شده از جمله حساب‌های حذف نرم را یک بار بخوان. */
const customerNumbers = db.prepare(`SELECT json_extract(data,'$.cno') AS n FROM docs
  WHERE coll='custs' AND deleted=0 AND coalesce(json_extract(data,'$.sys'), '') = ''`);
// v128.6 خواسته صاحب اپ: کد چاپ پیش از ثبت، بین همه گوشی‌ها یکتا و در تکرار درخواست ثابت است.
db.exec('CREATE TABLE IF NOT EXISTS invoice_print (no INTEGER PRIMARY KEY, ref TEXT UNIQUE NOT NULL)');
const printMax = db.prepare('SELECT max(no) AS n FROM invoice_print');
const printByRef = db.prepare('SELECT no FROM invoice_print WHERE ref=?');
// v130.4 خواسته صاحب اپ: بازیابی رزرو همان سند حتی اگر همگام‌سازی شناسه چاپ را از ردیف حذف کرده باشد.
const printByNo = db.prepare('SELECT ref FROM invoice_print WHERE no=?');
const printAdd = db.prepare('INSERT INTO invoice_print(no,ref) VALUES(?,?)');
const invoiceMax = db.prepare(`SELECT max(CAST(json_extract(t.value,'$.no') AS INTEGER)) AS n
 FROM docs d, json_each(d.data,'$.txs') t WHERE d.coll='custs' AND d.deleted=0
 AND t.type='object' AND json_extract(t.value,'$.type')='inv'`);
const printConflict = db.prepare(`SELECT 1 FROM docs d, json_each(d.data,'$.txs') t
 WHERE d.coll='custs' AND d.deleted=0 AND t.type='object' AND json_extract(t.value,'$.type')='inv'
 AND CAST(json_extract(t.value,'$.no') AS INTEGER)=? AND NOT (d.id=? AND CAST(json_extract(t.value,'$.id') AS TEXT)=?)
 AND NOT coalesce(json_extract(t.value,'$.del'),0) AND json_extract(t.value,'$.lk') IS NULL
 AND NOT coalesce(json_extract(t.value,'$.bd'),0) LIMIT 1`);
// v131.1 خواسته صاحب اپ: گزارش شخصی فقط برای صاحب نشست و گروه‌های مجاز.
// فهرست شناسه‌های مجاز برمی‌گردد تا محاسبه و نمایش با ردیف‌های خود برنامه یکی باشد.
// v133.1 خواسته صاحب اپ، مجوز استثنایی برای همان حساب، گروه و کاربر
const tradeCfg = db.prepare(`SELECT json_extract(data,'$.gac') AS groups, json_extract(data,'$.gacOne') AS grants
  FROM docs WHERE coll='custs' AND deleted=0 AND json_extract(data,'$.sys')='cfg' AND NOT coalesce(json_extract(data,'$.del'),0) LIMIT 1`);
let accountCache;
function accountSettings() {
  if (accountCache?.ver !== VER) {
    const row = tradeCfg.get();
    accountCache = {ver:VER, exists:!!row, groups:JSON.parse(row?.groups || '{}'), grants:JSON.parse(row?.grants || '{}')};
  }
  return accountCache;
}
function accountAccess(user) {
  const row = user.role === 'admin' ? null : accountSettings();
  // v133.1 خواسته صاحب اپ، حساب منتخب باید در همان گروه بسته باقی مانده باشد.
  const hidden = row?.groups || {};
  const groups = new Set(Object.keys(hidden).filter(g=>Array.isArray(hidden[g]) && hidden[g].some(u=>String(u)===String(user.id))));
  const grants = row?.grants?.[user.id] || {};
  const ids = new Map();
  for (const id of Object.keys(grants).sort()) {
    const group = grants[id]===true ? 'همکار' : grants[id];
    if (groups.has(group)) ids.set(id,group);
  }
  const blocked = c => !!(c && !c.sys && groups.has(c.grp || '-') && ids.get(String(c.id)) !== (c.grp || '-'));
  const scope = groups.size ? sha(JSON.stringify([user.id,[...groups].sort(),[...ids]])) : '';
  return {scope,blocked};
}
// v136.3 خواسته صاحب اپ، مشخصات حواله فقط برای کسی که اجازهٔ انتخاب بانک را دارد.
const maySelectBank=user=>hasPerm(user,'debt')&&(hasPerm(user,'doc')||hasPerm(user,'docEd'))&&!userPerms(user).includes('x:payBank');
function settlementBank(user,id){
  if(!['string','number'].includes(typeof id)||!String(id).trim())return null;
  const live=(coll,key)=>{
    const row=q.getDoc.get(coll,String(key));
    if(!row||row.deleted)return null;
    const rec=JSON.parse(row.data);
    return rec&&!rec.del&&!rec.sys?rec:null
  };
  const c=live('custs',id);
  if(!c||!c.name||c.grp!=='بانک'||!accountAccess(user).blocked(c))return null;
  const src=c.srcId!=null&&c.srcId!==''?live('sources',c.srcId):null;
  // فقط چهار فیلد مجاز. اعتبارسنجی شبا و تشخیص اختلاف بین منبع و حساب در همان پنجرهٔ قبلی انجام می‌شود.
  const records=[];
  for(const record of [c.bk,c,src&&!src.cash?src:null]){
    if(!isObj(record))continue;
    const fields={};
    for(const k of ['holder','card','iban','acct']){
      const value=record[k];
      if(['string','number'].includes(typeof value)&&String(value).trim())fields[k]=String(value)
    }
    if(Object.keys(fields).length)records.push(fields)
  }
  return {id:c.id,name:c.name,records}
}
const uniqueTradeName=me=>q.users.all().filter(u=>u.name.trim()===me.name.trim()).length===1;
// v138.8 خواسته صاحب اپ، «همه» فقط با مجوز صریح و در محدودهٔ حساب‌های قابل مشاهده
function myTradeIds(me, day, customers, scope='mine') {
  const access = accountAccess(me);
  const all=scope==='all', unique=all||uniqueTradeName(me);
  // v138.8 خواسته صاحب اپ، دو ثبت‌کنندهٔ هم‌نام با شناسه از هم جدا می‌مانند.
  const docs=[],authors=[],ownerKeys=[],byId=new Map(),byName=new Map();
  if(all)for(const u of q.users.all()){
    const n=u.name.trim();
    byId.set(String(u.id),n);
    byName.set(n,byName.has(n)?null:String(u.id));
  }
  for (const id of new Set(customers.map(String))) {
    const row = q.getDoc.get('custs',id);
    if (!row || row.deleted) continue;
    const c = JSON.parse(row.data);
    if (!c || c.del || c.sys || c.grp === 'بانک' || !Array.isArray(c.txs)) continue;
    if (access.blocked(c)) continue;
    const txs = new Map(c.txs.filter(isObj).map(t => [String(t.id), t]));
    for (const t of txs.values()) {
      if (t.date !== day || t.del || t.draft || t.lk || t.bd || t.pd || t.bl || !['inv','sell','buy'].includes(t.type)) continue;
      let first = t;
      const seen = new Set();
      while (first && first.edOf != null && !seen.has(first)) {
        seen.add(first);
        first = txs.get(String(first.edOf));
      }
      if (first && seen.has(first)) continue;
      const owner = first?.authorId ?? t.authorId;
      const name = first?.by0 || first?.by || t.by0;
      const own = owner != null ? String(owner)===String(me.id) : unique && name && String(name).trim()===me.name.trim();
      if (!all&&!own) continue;
      docs.push([id,String(t.id)]);
      if(all){
        const n=String(name||'').trim().slice(0,60);
        const id=owner!=null?String(owner):n&&byName.get(n);
        if(id){
          const label=byId.get(id)||n||'کاربر';
          authors.push(byName.get(label)===id?label:label+' · '+id);
          ownerKeys.push('u:'+id);
        }else{
          authors.push(n?n+' · بدون شناسه':'ثبت‌کننده نامشخص');
          ownerKeys.push('legacy:'+n);
        }
      }
    }
  }
  return { uid:me.id, scope, docs, ambiguous:!unique, ...(all?{authors,ownerKeys}:{}) };
}
function printNumber(me,b) {
  return tx(() => {
    if (b.ref) {
      if (!hasPerm(me,'doc')) throw Object.assign(new Error('دسترسی ثبت سند ندارید'),{code:403});
      if (!/^[a-f0-9]{32}$/.test(b.ref) || !Number.isSafeInteger(b.max) || b.max < 0 || b.max > 999999999)
        throw Object.assign(new Error('درخواست شماره نامعتبر است'),{code:400});
      const old = printByRef.get(b.ref);
      if (old) return old;
      const no = 1 + Math.max(1000,b.max,printMax.get().n,invoiceMax.get().n);
      printAdd.run(no,b.ref);
      return {no};
    }
    const id = String(b.cu), row = q.getDoc.get('custs',id);
    const c = row && !row.deleted && JSON.parse(row.data);
    if (accountAccess(me).blocked(c)) throw Object.assign(new Error('دسترسی این حساب بسته است'),{code:403});
    const rows = Array.isArray(c?.txs) ? c.txs : [];
    const t = rows.find(x=>x && String(x.id)===String(b.tx) && x.type==='inv' && !x.del);
    if (!t || !Number.isSafeInteger(+t.no) || +t.no<=0 || +t.no!==+b.no || printConflict.get(+t.no,id,String(t.id)))
      throw Object.assign(new Error('شماره سند هنوز قطعی نیست؛ پس از همگام‌سازی دوباره چاپ کنید'),{code:409});
    const no = +t.no, held = printByNo.get(no);
    const saved = x=>'saved:'+id+':'+x.id;
    let ref = t.printRef;
    if (held) {
      // فقط همین سند یا زنجیره ویرایش آن اجازه استفاده از رزرو قبلی را دارد.
      const seen = new Set();
      let x = t;
      while (x && !seen.has(x)) {
        if (held.ref===x.printRef || held.ref===saved(x) || held.ref===saved(x)+':no:'+no) break;
        seen.add(x);
        x=x.edOf==null?null:rows.find(y=>y?.type==='inv' && y.del && +y.no===no && String(y.id)===String(x.edOf));
      }
      if (!x || seen.has(x)) return {reserved:true,max:printMax.get().n};
      ref = held.ref;
    } else {
      // اگر در نسخه قدیمی شماره عوض شده، رزرو قبلی محفوظ بماند و فقط شماره فعلی تأیید شود.
      if (typeof ref!=='string' || !ref || printByRef.get(ref)) ref=saved(t);
      if (printByRef.get(ref)) ref=saved(t)+':no:'+no;
      if (printByRef.get(ref)) throw Object.assign(new Error('رزرو چاپ با شماره سند سازگار نیست'),{code:409});
      printAdd.run(no,ref);
    }
    if (t.printRef!==ref) {
      t.printRef=ref;
      q.putDoc.run('custs',id,JSON.stringify(c),0,nextVer(),now(),me.name);
    }
    return {no:+t.no,ref:t.printRef};
  });
}
// v132.6 خواسته صاحب اپ، سند و ماندهٔ منتقل‌شده با هم و روی آخرین موجودی بررسی می‌شوند.
const book=require('./stock-book');
const stockDocs=db.prepare("SELECT data FROM docs WHERE coll='custs' AND deleted=0 AND id<>?");
const stockView={cuName:c=>c.name,xrPh:()=>[],toEn:s=>String(s).replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16)),
  nzName:s=>String(s).trim().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').toLowerCase()};
// v137.0 خواسته صاحب اپ، دو گوشی نمی‌توانند اصلاح کهنه را روی ماندهٔ تازه بنویسند
function guardStockCorrection(user,id,before,after){
  const B=before?.gstk||{},A=after.gstk||{},prior=before?.gstkL||[],L=after.gstkL||[];
  if(eq(A,B)&&eq(L,prior))return '';
  const stale='موجودی هم‌زمان تغییر کرد. ماندهٔ سرور حفظ شد. اصلاح را دوباره بررسی کنید';
  if(!hasPerm(user,'stock')&&!hasPerm(user,'goods'))return 'دسترسی اصلاح موجودی ندارید';
  if(!isObj(A)||!Array.isArray(L)||!Array.isArray(prior)||Object.keys(B).some(k=>!Object.hasOwn(A,k)))return stale;
  const changed=Object.keys(A).filter(k=>!eq(A[k],B[k]));
  const saved=prior.slice(),added=[];
  if(changed.length){
    const accounts=stockDocs.all(id).map(r=>JSON.parse(r.data));
    const moves=new Map(changed.map(k=>[k,[]]));
    book.stockWalk(accounts,before||{},'',(k,w,n,at)=>moves.get(k)?.push({at,w,n}),true);
    for(const k of changed){
      let prev=B[k]||null,w=+prev?.w||0,n=+prev?.n||0;
      const fresh=L.filter(z=>z?.k===k&&typeof z.at==='string'&&z.at>(prev?.at||'')).sort((a,b)=>a.at.localeCompare(b.at));
      const rows=moves.get(k).sort((a,b)=>a.at.localeCompare(b.at));
      let i=0;
      if(!fresh.length)return stale;
      const currency=['USD','EUR','AED'].includes(k)||Array.isArray(after.xa)&&after.xa.some(x=>x?.k===k&&x.c==='f');
      for(const z of fresh){
        if(!Number.isFinite(Date.parse(z.at))||z.at<=(prev?.at||'')||!eq(z.prev,prev))return stale;
        while(i<rows.length&&rows[i].at<=z.at){w+=rows[i].w;n+=rows[i].n;i++}
        if(book.abR3(w)!==z.w0||book.abR3(n)!==z.n0)return stale;
        const valid=(v,p)=>v>=0&&Number.isSafeInteger(Math.round(v*p))&&Math.round(v*p)/p===v;
        if(z.w!==z.w0&&!valid(z.w,1000)||z.n!==z.n0&&!valid(z.n,currency?100:1))return 'وزن یا تعداد اصلاح معتبر نیست';
        prev={w:z.w,n:z.n,at:z.at};w=z.w;n=z.n;added.push(z)
      }
      if(!eq(prev,A[k]))return stale
    }
  }
  // سابقهٔ همکار دیگر در ادغام سه‌طرفهٔ دو کالای متفاوت باقی می‌ماند.
  after.gstkL=added.concat(saved).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  return ''
}
function guardScrap(user,id,before,after){
  if(after?.sys==='cfg'&&(!before||before.sys==='cfg'))return guardStockCorrection(user,id,before,after);
  if(before?.sys==='stockMove')return 'انتقال ثبت‌شده قابل بازنویسی نیست';
  const single=after?.sys==='stockMove';
  if(single&&(before||!hasPerm(user,'stock')||!isObj(after.move)||after.del||after.move.by!==user.name||
      after.move.sht||after.txs?.length))return 'ثبت انتقال موجودی مجاز نیست';
  if(!single&&(after?.sys||after?.del||!Array.isArray(after?.txs)))return '';
  const prior=new Map((Array.isArray(before?.txs)?before.txs:[]).filter(isObj).map(t=>[String(t.id),t]));
  const rows=single?[after.move]:[],pieces=new Set();
  for(const t of after.txs||[]){
    if(t?.type!=='inv'||t.del)continue;
    const old=prior.get(String(t.id))||prior.get(String(t.edOf));
    if(!before?.del&&!old?.del&&old&&eq(old.items,t.items)&&eq(old.xr,t.xr)&&(old.at0||old.at)===(t.at0||t.at))continue;
    for(const list of [t.items,t.xr])if(Array.isArray(list))for(const o of list)if(o?.pc)pieces.add(String(o.pc));
    const moves=book.scrapRecords(t);
    if(!moves.length)continue;
    if(!hasPerm(user,'doc')&&!(old&&hasPerm(user,'docEd')))return 'اجازه ثبت انتقال در سند ندارید';
    rows.push(...moves)
  }
  if(!rows.length&&!pieces.size)return '';
  const accounts=stockDocs.all(id).map(r=>JSON.parse(r.data));accounts.push(after);
  const cfg=accounts.find(c=>c.sys==='cfg'&&!c.del)||{};
  const kind=k=>{
    const xa=(Array.isArray(cfg.xa)?cfg.xa:[]).find(x=>x?.k===k);
    if(xa?.c==='f'||['USD','EUR','AED'].includes(k))return 'fx';
    return xa||['امامی','بهار','نیم','ربع','گرمی'].includes(k)||cfg.gk?.[k]==='سایر'?'count':'weight'
  };
  return book.stockIssue(accounts,cfg,rows,stockView,kind,pieces)
}
// v136.4 خواسته صاحب اپ، نبودن سند یا ردیف کالا در نسخهٔ ارسالی درخواست حذف نیست.
// ویرایش عادی یک نسخهٔ تازه با edOf می‌سازد و حذف صریح اصل سند را نگه می‌دارد.
// v137.1 خواسته صاحب اپ، مجوز ویرایش یا حذف عمومی جای مجوز مدیر برای حذف خرید را نمی‌گیرد.
function purchaseRows(t){return Array.isArray(t?.xr)?t.xr.filter(x=>x?.t==='buy'):[]}
function hasPurchase(t){return !!t&&!t.del&&!t.draft&&(t.type==='buy'||t.type==='inv'&&purchaseRows(t).length>0)}
function purchaseLost(before,after,posted=false){
 if(!after||after.del||after.draft||after.lk||after.bl||after.pd||after.bd)return true;
 if(before.type==='buy')return after.type!=='buy'||before.amount>0&&!(after.amount>0);
 const old=purchaseRows(before),rows=purchaseRows(after);
 if(rows.length<old.length||posted&&after.type!=='inv')return true;
 if(posted&&rows.filter(x=>x.amount>0&&!x.del).length<old.filter(x=>x.amount>0).length)return true;
 const count=new Map();
 for(const x of rows)if(x.pat&&!x.del){
   const key=JSON.stringify([x.pat,x.pby||'']);count.set(key,(count.get(key)||0)+1)
 }
 for(const x of old)if(x.pat){
   const key=JSON.stringify([x.pat,x.pby||'']);if(!count.get(key))return true;
   count.set(key,count.get(key)-1)
 }
 return false
}
function purchaseRemoved(old,c){
 if(!old||old.del||old.sys||!Array.isArray(old.txs)||!old.txs.some(hasPurchase))return false;
 if(!c||c.del||c.sys||!Array.isArray(c.txs))return true;
 const ids=new Map(),next=new Map();
 for(const t of c.txs){
   if(t?.id==null)continue;
   const key=String(t.id);
   if(ids.has(key))return true;
   ids.set(key,t);
   if(t.edOf!=null){
     const parent=String(t.edOf);
     if(!next.has(parent))next.set(parent,[]);
     next.get(parent).push(t)
   }
 }
 for(const parent of old.txs.filter(hasPurchase)){
   let row=ids.get(String(parent.id));
   const seen=new Set();
   while(row?.del){
     const key=String(row.id),children=next.get(key);
     if(row.edBy!==1||seen.has(key)||children?.length!==1)return true;
     seen.add(key);row=children[0]
   }
   if(purchaseLost(parent,row,true))return true
 }
 return false
}
// پیش از نوشتن واریزی، تغییراتی را که به حذف خرید می‌انجامند به همراه پیوندهایشان متوقف کن.
function protectedPurchaseBatch(changes,access){
 const seen=new Map();
 for(const ch of changes){
   if(ch?.coll!=='custs'||ch.id==null)continue;
   const key=String(ch.id),row=q.getDoc.get('custs',key);
   if(!row||row.deleted)continue;
   const before=seen.get(key)||JSON.parse(row.data);
   if(access.blocked(before)||!Array.isArray(before?.txs)||!before.txs.some(hasPurchase))continue;
   if(!isObj(ch.data))return true;
   const candidate=merge3(ch.base??null,ch.data,before);
   if(purchaseRemoved(before,candidate))return true;
   seen.set(key,candidate)
 }
 return false
}

function savedTrade(t){
  return t&&!t.del&&!t.draft&&!t.lk&&!t.bd&&!t.pd&&!t.bl&&!t.auto&&(
    t.type==='buy'||t.type==='sell'||t.type==='inv'&&(
      t.items?.length||Array.isArray(t.xr)&&t.xr.some(x=>x?.t==='buy'||x?.t==='sell')))
}
function tradeIncomplete(old,t,versions){
  if(!t||t.type!==old.type||t.draft||t.lk||t.bd||t.pd||t.bl||t.auto||old.date&&!t.date)return true;
  if(t.del&&!versions.has(String(old.id))&&(t.edBy===1||!t.delAt||!t.delBy))return true;
  if(t.type!=='inv')return old.amount>0&&!(t.amount>0);
  for(const field of ['items','xr']){
    const before=old[field],after=t[field];
    if(!Array.isArray(before)||!before.length)continue;
    if(!Array.isArray(after)||after.length<before.length||after.some(x=>!isObj(x)))return true;
    // ردیف بی‌مبلغ از جمع معاملات و از تاریخچه می‌افتد، حتی اگر تعداد ردیف‌ها یکی باشد.
    const priced=(rows,k)=>rows.filter(r=>field==='items'?r?.tot>0:r?.t===k&&r.amount>0).length;
    for(const k of (field==='items'?['sell']:['buy','sell']))if(priced(after,k)<priced(before,k))return true
  }
  return false
}
// v135.1 خواسته صاحب اپ، دو ویرایش از یک نسخهٔ فاکتور نباید دو مانده بسازند.
// قبل از ثبت واریزی‌ها، شناسهٔ ردیف‌های متعارض و زنجیرهٔ ویرایش محلی را پیدا می‌کنیم.
function invoiceConflicts(changes,user,access,incomplete) {
  const blocked=new Map();
  const index=rows=>new Map((Array.isArray(rows)?rows:[]).filter(t=>t?.type==='inv'&&t.id!=null).map(t=>[String(t.id),t]));
  const fields=t=>t&&[!!t.del,t.items,t.xr,t.pays,t.rate,t.mz,t.tax,t.disc,t.gc];
  for(const ch of changes){
    if(ch?.coll!=='custs'||!isObj(ch.data)||ch.id==null)continue;
    const id=String(ch.id),row=q.getDoc.get('custs',id);
    if(!row||row.deleted)continue;
    const remote=JSON.parse(row.data);
    if(access.blocked(remote)||deny(user,'custs',false,remote,ch.data))continue;
    // v136.4 خواسته صاحب اپ، حتی وقتی نسخهٔ پایه با سرور یکی است هم افتادن ردیف‌ها را بررسی کن.
    const bad=new Set(),children=new Map();
    const sent=new Map((Array.isArray(ch.data.txs)?ch.data.txs:[]).filter(isObj).map(t=>[String(t.id),t]));
    const known=new Set((Array.isArray(ch.base?.txs)?ch.base.txs:[]).map(t=>String(t?.id)));
    // ویرایش‌های آفلاین ممکن است چند نسخه داشته باشند. زنجیره باید به سند دارای ردیف برسد.
    const versions=new Set();
    const revision=t=>{
      if(t?.type!=='inv'||t.edOf==null||String(t.edOf)===String(t.id)||t.draft||t.lk)return false;
      if(![t.items,t.xr,t.pays].some(rows=>Array.isArray(rows)&&rows.some(isObj)))return false;
      // برای اسناد تاریخ‌دار، نسخهٔ بدون تاریخ یا فاقد مبلغ معامله نباید جایگزین شود.
      if(!sent.get(String(t.edOf))?.date)return true;
      return !!t.date&&(!t.items||Array.isArray(t.items)&&t.items.every(r=>r?.tot>0))&&
        (!t.xr||Array.isArray(t.xr)&&t.xr.every(r=>r?.t&&(!['buy','sell'].includes(r.t)||r.amount>0)))
    };
    for(const t of sent.values())if(revision(t)&&(!t.del||t.delAt&&t.delBy&&t.edBy!==1))versions.add(String(t.edOf));
    for(const key of versions){
      const t=sent.get(key);
      if(revision(t)&&t.del&&t.edBy===1)versions.add(String(t.edOf))
    }
    for(const t of Array.isArray(remote.txs)?remote.txs:[]){
      if(!savedTrade(t))continue;
      const key=String(t.id);
      if(!sent.has(key)&&!known.has(key))continue; // سند همکار که هنوز به این گوشی نرسیده
      if(tradeIncomplete(t,sent.get(key),versions))bad.add(key)
    }
    if(bad.size)incomplete.add(id);
    if(!bad.size&&eq(ch.base?.txs,remote.txs))continue;
    const base=index(ch.base?.txs),mine=index(ch.data.txs),server=index(remote.txs);
    for(const [key,t] of mine){
      const b=base.get(key),r=server.get(key);
      // ارسال دوبارهٔ همان شناسه پس از قطع شبکه تعارض نیست.
      if(b||r){
        // بعد از رزرو چاپ ممکن است نسخهٔ پیشین فقط روی سرور مانده باشد.
        if(!b&&r&&!r.del&&t.del&&eq(fields({...t,del:false}),fields(r)))continue;
        if(!eq(fields(b),fields(r))&&!eq(fields(t),fields(b))&&!eq(fields(t),fields(r)))bad.add(key);
        continue;
      }
      if(t.edOf==null)continue;
      const parent=String(t.edOf),start=base.get(parent),now=server.get(parent);
      if(!children.has(parent))children.set(parent,[]);
      children.get(parent).push(key);
      if(start&&(!now||now.del||!eq(fields(start),fields(now))))bad.add(parent);
    }
    for(const [key,t] of base)if(!mine.has(key)&&server.has(key)&&!eq(fields(t),fields(server.get(key))))bad.add(key);
    // چند بار ویرایش آفلاین هم یک شاخه است، حتی اگر ترتیب آرایه عوض شده باشد.
    for(const key of bad)for(const child of children.get(key)||[])bad.add(child);
    if(bad.size)blocked.set(id,bad);
  }
  return blocked;
}
// فقط دادهٔ همان سند و پیوندهای آن از سرور حفظ می‌شود. سند مستقل همکار در همین حساب قابل ثبت است.
function keepServerInvoices(blocked,coll,id,base,mine,remote,merged) {
  if(!blocked.size||!isObj(merged))return false;
  const linked=ref=>ref&&blocked.get(String(ref.cu))?.has(String(ref.tx));
  const isAccount=coll==='custs',field=isAccount?'txs':'settles';
  const own=isAccount?blocked.get(id):undefined;
  if(!isAccount&&coll!=='entries')return false;
  const rows=o=>Array.isArray(o?.[field])?o[field]:[];
  const affected=t=>isAccount?own?.has(String(t?.id))||linked(t?.lk):linked(t?.byInv);
  const keys=new Set();
  for(const o of [base,mine,remote])for(const t of rows(o))if(affected(t))keys.add(String(t.id));
  if(!keys.size&&!own)return false;
  const keep=t=>keys.has(String(t?.id));
  if(keys.size){
    const fromServer=new Map(rows(remote).filter(keep).map(t=>[String(t.id),t]));
    const out=[];
    for(const t of rows(merged)){
      if(!keep(t)){out.push(t);continue}
      const k=String(t.id);
      if(fromServer.has(k)){out.push(fromServer.get(k));fromServer.delete(k)}
    }
    merged[field]=out.concat([...fromServer.values()]);
  }
  if(isAccount&&own)for(const k of ['goldPickup','collectBy']){
    if(![base,mine,remote].some(o=>own.has(String(o?.[k]?.tx))))continue;
    if(remote&&Object.hasOwn(remote,k))merged[k]=remote[k];else delete merged[k];
  }
  return true;
}
const wdMixed=require('./wd-mixed');
// v138.0 خواسته صاحب اپ، محاسبهٔ سهم واریزی اصلی از روی خرید و بخش‌های آن.
// در هر مرحله بخش‌ها را یک بار می‌خوانیم. کنترل قطعی پس از ادغام و با مقادیر ذخیره‌شده انجام می‌شود.
function payoutPieces(changes=[]){
  let index;
  return id=>{
    if(!index){
      const live=new Map();
      for(const row of db.prepare("SELECT id,data FROM docs WHERE coll='entries' AND deleted=0 AND json_extract(data,'$.splitOf') IS NOT NULL").iterate())
        live.set(String(row.id),JSON.parse(row.data));
      for(const ch of changes)if(ch?.coll==='entries'){
        if(ch.data?.splitOf!=null)live.set(String(ch.id),ch.data);
        else live.delete(String(ch.id))
      }
      index=new Map();
      for(const row of live.values())if(!row.del){
        const key=String(row.splitOf);
        if(!index.has(key))index.set(key,[]);
        index.get(key).push(row)
      }
    }
    return index.get(String(id))||[]
  }
}
function priorTransfer(e,t,pieces){
  if(e?.splitOf!=null||!e?.wd||!Array.isArray(t?.pays))return null;
  let pre=-Number(t.total),manual=0;
  for(const p of t.pays){
    if(p?.m==='nm'&&+p.amount<0)manual-=Number(p.amount);
    else if(p?.m!=='wd')pre+=Number(p?.amount)
  }
  if(!manual||pre<=0)return null;
  const rows=pieces(e.id),split=rows.reduce((s,p)=>s+Number(p.amount),0);
  // مبلغ خالصِ ذخیره‌شده دوباره کم نشود. ابهام در جمع، اجازهٔ ارسال نیست.
  if(+e.amount+split<=pre-manual)return null;
  return {rows,valid:Number.isSafeInteger(pre)&&pre===+e.amount+split,manual}
}
const settlementBatch = require('./settlement');
// v137.1 خواسته صاحب اپ، ثبت هم‌زمان دو گوشی. کنترل هنگام ایجاد ارسال جدید، بدون دستکاری پرداخت‌های قبلی.
function pendingTransferCheck(changes){
  const pieces=payoutPieces(changes);
  const read=(coll,id)=>{const r=q.getDoc.get(coll,String(id));return r&&!r.deleted?JSON.parse(r.data):null};
  const proposed=new Map(changes.filter(x=>x?.coll==='custs'&&Array.isArray(x.data?.txs)).map(x=>[String(x.id),x.data]));
  const denied='واریزی با ماندهٔ سند هم‌خوان نیست. ارسال متوقف شد. حساب را به‌روز و رسید را بررسی کنید';
  function linked(e){
    if(e?.splitOf!=null)e=read('entries',e.splitOf);
    return e&&!e.del&&e.wd?.cu!=null&&e.wd?.no!=null?e.wd:null
  }
  function review(wd,amount,reopened){
    if(!wd)return false;
    const c=read('custs',wd.cu),next=proposed.get(String(wd.cu));
    for(const source of [c,next]){
      if(!source||source.del||!Array.isArray(source.txs))continue;
      const t=source.txs.find(z=>z&&!z.del&&z.type==='inv'&&String(z.no)===String(wd.no));
      if(!t||!Array.isArray(t.pays)||!t.pays.some(p=>p?.m==='nm'&&+p.amount<0))continue;
      const gross=-(+t.total||0)+(+t.gc?.r||0);
      if(gross<=0)continue;
      let remaining=gross+t.pays.reduce((s,p)=>s+(+p?.amount||0),0);
      // v138.0 خواسته صاحب اپ، لغو تأیید هم‌زمان در بانک و همان سند، فقط به اندازهٔ همان پرداخت.
      if(source===c&&next&&reopened){
        const after=next.txs.find(z=>z&&!z.del&&z.type==='inv'&&String(z.id)===String(t.id)&&String(z.no)===String(t.no));
        if(Array.isArray(after?.pays))for(const [wk,piece] of reopened){
          const paid=t.pays.filter(p=>p?.wk===wk);
          if(paid.length===1&&paid[0].m==='wd'&&!paid[0].del&&String(paid[0].entId)===piece.root&&
             +paid[0].amount===-piece.amount&&!after.pays.some(p=>p?.wk===wk))remaining+=piece.amount
        }
      }
      if(!Number.isSafeInteger(amount)||amount<=0||amount>Math.max(0,remaining))return true
    }
    return false
  }
  // هنگام ثبت لیست، مبالغ در انتظارِ همین سند در فهرست دیگر هم رزرو شده‌اند.
  const keyOf=wd=>JSON.stringify([String(wd.cu),String(wd.no)]);
  function conflicts(ids,sums,bid){
    if(!ids.size)return false;
    const prev=new Map();
    const st=db.prepare(`SELECT b.id AS bid,CAST(json_extract(j.value,'$.id') AS TEXT) AS eid,
      json_extract(j.value,'$.amount') AS amount,json_extract(j.value,'$.st') AS st
      FROM docs b,json_each(b.data,'$.items') j
      WHERE b.coll='batches' AND b.deleted=0 AND j.type='object'
      AND coalesce(json_extract(j.value,'$.st'),'pending')<>'fail'`);
    for(const row of st.iterate()){
      if(String(row.bid)===String(bid))continue;
      if(ids.has(row.eid))return true;
      if(row.st!=='ok')prev.set(row.eid,+row.amount)
    }
    for(const [id,amount] of prev){
      const wd=linked(read('entries',id)),s=wd&&sums.get(keyOf(wd));
      if(s)s.amount+=amount
    }
    for(const {wd,amount,reopened} of sums.values())if(review(wd,amount,reopened))return true;
    return false
  }
  return (coll,old,data,docId)=>{
    if(coll==='entries'&&data?.sentBid!=null&&String(data.sentBid)!==String(old?.sentBid)){
      const wd=linked(data);
      if(wd){
        const net=+data.amount-(Array.isArray(data.settles)?data.settles:[]).reduce((a,p)=>a+(+p?.amount||0),0);
        const active=read('custs',wd.cu)?.txs?.find(t=>t&&!t.del&&t.type==='inv'&&String(t.no)===String(wd.no));
        const matched=active?.wdMatch;
        const carry=matched&&String(matched.entry)===String(docId)&&+matched.left>0&&+matched.left<net&&active.pays?.some(p=>p?.m==='nm'&&+p.amount<0);
        // v137.6 خواسته صاحب اپ، تطبیق هر دو سند پیش از قبول ماندهٔ بانکی
        let amount=carry?+matched.left:net;
        // v138.0 خواسته صاحب اپ، پیش از کنترل سقف فقط سهم واقعی همین بخش با بانک مقایسه شود.
        const prior=priorTransfer(data,active,pieces);
        if(prior){
          if(!prior.valid)return denied;
          if(prior.rows.length)amount=net-prior.manual;
          else{
            const match=wdMixed(data,active,id=>read('custs',id));
            if(!match||!match.net)return denied;
            amount=match.net
          }
        }
        if(review(wd,amount))return denied
      }
    }
    if(coll!=='batches'||!Array.isArray(data?.items))return null;
    const oldItems=new Map((Array.isArray(old?.items)?old.items:[]).map(x=>[String(x?.id),x]));
    const sums=new Map(),seen=new Set(),ids=new Set();
    if(!data.items.some(it=>it&&it.st!=='ok'&&it.st!=='fail'&&(!oldItems.has(String(it.id))||oldItems.get(String(it.id))?.st!==it.st||+oldItems.get(String(it.id))?.amount!==+it.amount)))return null;
    for(const item of data.items){
      if(!item||item.st==='ok'||item.st==='fail')continue;
      const id=String(item.id),prev=oldItems.get(id);
      const row=read('entries',id),wd=linked(row);if(!wd)continue;
      if(seen.has(id))return denied;
      seen.add(id);
      const k=keyOf(wd);
      const s=sums.get(k)||{wd,amount:0,changed:false};s.amount+=+item.amount;sums.set(k,s);
      if(prev&&prev.st!=='fail'&&prev.st!=='ok'&&+prev.amount===+item.amount)continue;
      if(prev?.st==='ok'&&item.st==='pending'&&+prev.amount===+item.amount){
        s.reopened??=new Map();
        s.reopened.set('wd'+id,{root:String(row.splitOf??row.id),amount:+item.amount})
      }
      s.changed=true;ids.add(id)
    }
    for(const [key,s] of sums)if(!s.changed)sums.delete(key);
    if(conflicts(ids,sums,docId))return denied;
    return null
  }
}

// کنترل قبل از نهایی کردن تراکنش، برای دو ترتیب دریافت پرداخت دستی و فهرست بانکی.
function checkNewPayouts(changes, rejected) {
  const sends=new Map(), changedBatches=new Map(),keys=new Set(),removedBankRows=new Set();
  const read=(coll,id)=>{const r=q.getDoc.get(coll,String(id));return r&&!r.deleted?JSON.parse(r.data):null};
  const key=(cu,no)=>JSON.stringify([String(cu),String(no)]);
  const entryMap=new Map();
  function find(id){
    if(!entryMap.has(String(id)))entryMap.set(String(id),read('entries',id));
    return entryMap.get(String(id));
  }
  function link(e){return (e?.splitOf==null?e:find(e.splitOf))?.wd}
  const bad=new Set(rejected.map(x=>x.coll+'/'+x.id));
  const signature=t=>JSON.stringify([t.total,t.gc?.r,(t.pays||[]).filter(p=>p&&p.m!=='wd').map(p=>[p.m,p.amount,p.del,p.wt])]);
  for(const ch of changes){
    if(!ch?.data||bad.has(ch.coll+'/'+ch.id))continue;
    const id=String(ch.id),d=ch.data;
    // v138.5 خواسته صاحب اپ، رد حساب تکراری یا خرید تأییدنشده نباید واریزی وابسته را در لیست بگذارد.
    if(ch.coll==='entries'&&d.wd?.cu!=null&&!d.del&&bad.has('custs/'+d.wd.cu)&&
       (!eq(ch.base?.wd,d.wd)||ch.base?.del||ch.base?.amount!==d.amount))return false;
    if(ch.coll==='entries'&&d.sentBid!=null&&String(ch.base?.sentBid)!==String(d.sentBid)){
      const e=find(id),wd=link(e);
      if(wd&&e?.sentBid!=null){sends.set(id,String(e.sentBid));keys.add(key(wd.cu,wd.no))}
    }
    if(ch.coll==='custs'&&Array.isArray(d.txs)&&!d.sys){
      const base=new Map((ch.base?.txs||[]).filter(t=>t?.type==='inv'&&!t.del).map(t=>[String(t.no),t]));
      for(const t of d.txs){
        if(t?.type!=='inv'||t.del||t.draft)continue;
        const prev=base.get(String(t.no));
        // v138.0 خواسته صاحب اپ، اگر لغو تأیید بانک رد شد، حذف متناظر از سند هم برگردد.
        if(Array.isArray(prev?.pays)&&prev.pays.some(p=>p?.m==='wd')&&Array.isArray(t.pays)){
          const live=new Set(t.pays.filter(p=>p?.m==='wd'&&!p.del).map(p=>p.wk));
          for(const p of prev.pays)if(p?.m==='wd'&&/^wd[0-9]+$/.test(p.wk)&&!live.has(p.wk)){
            removedBankRows.add(p.wk);keys.add(key(id,t.no))
          }
        }
        if((prev&&signature(t)!==signature(prev))||(!prev&&t.pays?.some(p=>p&&p.m!=='wd'&&p.amount<0))){
          const k=key(id,t.no);keys.add(k)
        }
      }
    }
    if(ch.coll==='batches'&&Array.isArray(d.items)){
      const prev=new Map((ch.base?.items||[]).map(it=>[String(it?.id),it]));
      for(const it of d.items){
        if(!it||it.st==='fail')continue;
        const old=prev.get(String(it.id));
        if(old&&old.st===it.st&&old.amount===it.amount)continue;
        const e=find(it.id),wd=link(e);if(!wd)continue;
        keys.add(key(wd.cu,wd.no));changedBatches.set(id+'/'+it.id,true);
      }
    }
  }
  if(!keys.size)return true;
  // v138.0 خواسته صاحب اپ، مجموع و تک‌تک بخش‌ها پس از ادغام نهایی کنترل شوند.
  const sums=new Map(),used=new Map(),byOwner=new Map(),byEntry=new Map(),checkRoots=new Map();
  for(const row of db.prepare("SELECT id,data FROM docs WHERE coll='batches' AND deleted=0").iterate()){
    const b=JSON.parse(row.data);if(b.del||!Array.isArray(b.items))continue;
    for(const it of b.items){
      if(!it||it.st==='fail')continue;
      const id=String(it.id),e=find(id),wd=link(e);
      if(!wd)continue;
      const k=key(wd.cu,wd.no);if(!keys.has(k))continue;
      const amount=Number(it.amount);
      if(e.del||e.closed||!Number.isSafeInteger(amount)||amount<=0||used.has(id))return false;
      if(changedBatches.has(row.id+'/'+id)&&amount>Number(e.amount))return false;
      used.set(id,String(row.id));
      if(!byOwner.has(String(wd.cu)))byOwner.set(String(wd.cu),read('custs',wd.cu));
      const c=byOwner.get(String(wd.cu));
      const active=c?.txs?.filter(t=>t&&!t.del&&t.type==='inv'&&!t.draft&&String(t.no)===String(wd.no));
      if(!c||c.del||active?.length!==1)return false;
      const t=active[0];
      // v137.6 خواسته صاحب اپ، کنترل دوباره پس از ادغام تمام تغییرات همین درخواست
      if(it.st==='ok'&&removedBankRows.has('wd'+id)&&!t.pays?.some(p=>p?.m==='wd'&&p.wk==='wd'+id&&!p.del))return false;
      byEntry.set(id,it);
      if(changedBatches.has(row.id+'/'+id)||sends.has(id)){
        const root=e.splitOf==null?e:find(e.splitOf);
        checkRoots.set(String(root.id),{root,t})
      }
      if(!sums.has(k))sums.set(k,{t,amount:0,ok:new Map()});
      const sum=sums.get(k);sum.amount+=amount;
      if(it.st==='ok')sum.ok.set('wd'+id,amount)
    }
  }
  for(const [id,bid] of sends)if(used.get(id)!==bid)return false;
  const pieces=payoutPieces();
  for(const {root,t} of checkRoots.values()){
    const prior=priorTransfer(root,t,pieces);
    if(!prior)continue;
    if(!prior.valid)return false;
    const parts=prior.rows.map(row=>({row,item:byEntry.get(String(row.id))}));
    const checked=wdMixed(root,t,cu=>read('custs',cu),byEntry.get(String(root.id)),false,parts);
    if(!checked)return false
  }
  for(const {t,amount,ok} of sums.values()){
    const gross= -Number(t.total)+Number(t.gc?.r??0);
    if(!Number.isSafeInteger(gross)||!Number.isSafeInteger(amount))return false;
    // سند خودکار تسویه مانده پیشین ممکن است ردیف خرید نداشته باشد.
    if(gross<=0&&t.auto==='dep')continue;
    let net=gross;
    for(const p of t.pays||[]){
      if(!p||!Number.isSafeInteger(+p.amount))return false;
      if(p.m==='wd'&&ok.has(p.wk)){
        if(-Number(p.amount)!==ok.get(p.wk))return false;
        ok.delete(p.wk);continue
      }
      net+=Number(p.amount)
    }
    if(!Number.isSafeInteger(net)||gross>0&&amount>net||gross<=0&&t.pays?.some(p=>p?.m==='nm'&&+p.amount<0))return false
  }
  return true
}


// v138.3 خواسته صاحب اپ، اصلاح پیوندِ یک خرید دستی ساده فقط با تأیید مدیر.
// فقط شناسه‌های بازبینی‌شده دریافت می‌شوند. مبلغ، سند و نام را از دادهٔ سرور می‌خوانیم.
function repairManualBuyer(user,b){
  const stop=()=>{throw Object.assign(new Error('اطلاعات یا وضعیت سند تغییر کرده است. حساب مشتری را دوباره بررسی کنید.'),{code:409})};
  if(user.role!=='admin')throw Object.assign(new Error('اصلاح حساب خرید فقط برای مدیر است'),{code:403});
  if(!b||!Number.isSafeInteger(b.since)||b.since<=0||b.since!==VER||!Number.isSafeInteger(b.audit)||b.audit<=0||q.getDoc.get('audit',String(b.audit)))stop();
  const read=(coll,id)=>{const r=q.getDoc.get(coll,String(id));if(!r||r.deleted)stop();const o=JSON.parse(r.data);if(o.del||o.sys||String(o.id)!==String(id))stop();return o};
  const e=read('entries',b.entry),src=read('custs',b.from);
  const same=(a,b)=>a!=null&&b!=null&&String(a)===String(b);
  const key=s=>String(s||'').trim().replace(/^(آقای|آقا|خانم|سرکار خانم|جناب آقای)\s+/,'').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\s]+/g,' ').toLowerCase();
  if(!key(e.name)||!key(src.name)||key(src.name)===key(e.name)||e.name!==b.name||src.name!==b.previous||
     e.kind!=='buy'||e.splitOf!=null||e.sentBid!=null||e.closed||e.settles?.length||e.buys?.length||
     !same(e.wd?.cu,src.id)||!same(e.cuId,src.id)||!same(e.wd?.no,b.no)||!Number.isSafeInteger(e.amount)||
     e.amount<=0||e.amount!==b.amount||e.wd.amt!==e.amount||src.grp==='بانک')stop();
  const docs=(src.txs||[]).filter(t=>!t.del&&t.type==='inv'&&same(t.no,b.no)),t=docs[0];
  if(docs.length!==1||!same(t.id,b.tx)||t.auto!=='dep'||!same(t.entId,e.id)||!same(t.dep,e.id)||t.draft||t.edOf!=null||
     t.printRef||printByNo.get(+t.no)||t.review||t.gc||t.lk||t.bd||t.pd||t.bl||t.pays?.length||t.items?.length||
     t.total!==-e.amount||!t.xr?.length||!t.xr.every(x=>x.t==='buy'&&x.dpr&&x.amount>0&&!x.scrap&&!x.hm)||
     t.xr.reduce((n,x)=>n+x.amount,0)!==e.amount||printConflict.get(+t.no,String(src.id),String(t.id)))stop();
  let dst=null,max=0;
  for(const row of q.allLive.iterate()){
    if(!['custs','entries','drafts','batches'].includes(row.coll))continue;
    const o=JSON.parse(row.data);
    if(row.coll==='custs'&&!o.sys)max=Math.max(max,Number(o.cno)||0);
    if(o.del)continue;
    if(row.coll==='drafts'&&o.parts?.some(p=>p.ids?.some(id=>same(id,e.id))))stop();
    if(row.coll==='batches'&&o.items?.some(i=>same(i.id,e.id)))stop();
    if(row.coll==='entries'&&(same(o.splitOf,e.id)||!same(o.id,e.id)&&same(o.wd?.cu,src.id)&&same(o.wd?.no,t.no)))stop();
    if(row.coll!=='custs'||o.sys)continue;
    if(key(o.name)===key(e.name)){
      if(dst||o.grp==='بانک'||!same(b.to,o.id))stop();
      dst=o
    }
    for(const z of o.txs||[]){
      if(same(z.id,t.id)&&!same(o.id,src.id))stop();
      if(z.del||same(z.id,t.id))continue;
      if(same(z.lk?.tx,t.id)||same(z.entId,e.id)||same(z.dep,e.id)||z.pays?.some(p=>same(p.entId,e.id)))stop()
    }
  }
  const at=now(),to=dst?dst.id:b.create;
  if(!dst&&(b.to!=null||!Number.isSafeInteger(to)||to<=0||q.getDoc.get('custs',String(to))))stop();
  const person=dst||{id:to,cno:max+1,name:e.name,grp:'',phone:'',nid:'',title:'',av:'',idImgs:[],note:'',txs:[],by:user.name,createdAt:at};
  const list=person.txs||[];
  const cn=list.reduce((n,x)=>Math.max(n,Number(x.cn)||0),list.filter(x=>x.type==='inv'&&x.cn==null).length)+1;
  const change=(coll,base,data)=>({coll,id:String(data.id),base,data});
  const changes=[
    change('entries',e,{...e,cuId:to,wd:{...e.wd,cu:to},phone:person.phone||'',nid:person.nid||'',updatedAt:at,updatedBy:user.name}),
    change('custs',src,{...src,lastAt:at,txs:src.txs.filter(x=>x!==t)}),
    change('custs',dst,{...person,lastAt:at,txs:[...list,{...t,cn}]}),
    change('audit',null,{id:b.audit,ts:at,type:'cust',summary:'اصلاح حساب خرید دستی',ids:[e.id],
      detail:'سند '+t.no+' · از «'+src.name+'» به «'+person.name+'» · '+e.amount+' تومان',from:src.id,to,tx:t.id})
  ];
  // مسیر همگام‌سازی معمول، بایگانی نسخهٔ قبل و کنترل همهٔ تغییرات در یک تراکنش
  return doSync(user,{since:b.since,bankTargets:true,changes},true)
}

// v139.3 خواسته صاحب اپ، فقط تطبیق ردیف متصل به حساب مجاز را به همکار برگردان.
// سند، نام و گردش حساب بسته روی سرور می‌ماند. هیچ نتیجه‌ای برای ثبت یا تأیید بانک معتبر نیست.
function visibleWdPeers(c,access){
  if(c.del||c.sys||c.grp==='بانک'||!Array.isArray(c.txs))return [];
  const docs=new Map(),keys=new Set();
  for(const t of c.txs)if(t&&!t.del&&t.id!=null){
    const id=String(t.id);docs.set(id,docs.has(id)?null:t)
  }
  for(const sale of docs.values()){
    if(!sale||sale.draft||sale.review)continue;
    const pin=sale.type==='pin',pays=pin?[sale]:sale.type==='inv'&&Array.isArray(sale.pays)?sale.pays:[];
    for(const p of pays){
      if(!p||!pin&&p.m!=='dep'||p.del||p.entId==null||p.stlId==null)continue;
      const id=String(p.entId),row=q.getDoc.get('entries',id);
      if(!row||row.deleted)continue;
      const e=JSON.parse(row.data);
      if(e.del||e.closed||e.splitOf!=null||!e.wd||!Array.isArray(e.settles)||String(e.id)!==id)continue;
      const z=e.settles.find(x=>x&&String(x.id)===String(p.stlId));
      if(!z||z.del||String(z.byInv?z.byInv.cu:z.cuId)!==String(c.id)||String(z.byInv?z.byInv.tx:z.txId)!==String(sale.id)||
        !(+z.amount>0)||!Number.isSafeInteger(+z.amount)||!wdMixed.peerValid(sale,id,z,c.txs))continue;
      const owner=q.getDoc.get('custs',String(e.wd.cu));
      if(!owner||owner.deleted)continue;
      const dest=JSON.parse(owner.data);
      if(dest.del||dest.sys||access.blocked(dest)||String(dest.id)===String(c.id))continue;
      keys.add(wdMixed.peerKey(e,z))
    }
  }
  return [...keys]
}
// نمونهٔ ۱۴۰٫۱، خواسته صاحب اپ، مجوز حواله پولی به ماندهٔ صفر در تراکنش همگام‌سازی.
// مانده پیش از ثبت، بدون سند معکوس خود ردیف در ویرایش، مستقل از ترتیب ارسال دو حساب
function docTransferCheck(P,blocked){
  const original=new Map(),latest=new Map();
  function read(k){
    if(!latest.has(k)){
      const row=q.getDoc.get('custs',k);
      latest.set(k,row&&!row.deleted?JSON.parse(row.data):null)
    }
    return latest.get(k)
  }
  const prior=k=>original.has(k)?original.get(k):read(k);
  const live=c=>Array.isArray(c?.txs)?c.txs.filter(t=>t&&!t.del):[];
  const linked=(t,id,tx)=>t.lk&&String(t.lk.cu)===id&&String(t.lk.tx)===String(tx);
  function r(t){
    switch(t.type){
      case 'inv':return -(+t.total||0)+(+t.gc?.r||0)+(t.pays||[]).reduce((a,p)=>a+(+p.amount||0),0);
      case 'buy':case 'pin':return +t.amount||0;
      case 'sell':case 'pout':return -(+t.amount||0);
      case 'xf':case 'cv':return +t.r||0;
      default:return 0
    }
  }
  // v140.2 خواسته صاحب اپ، دو جهت را مستقل جمع بزن تا تهاتر یا چند ردیف سقف تسویه را دور نزند.
  const units=n=>Math.round(Number(n||0)*1000);
  function g(t){
    switch(t.type){
      case 'gin':return +t.weight||0;
      case 'gout':return -(+t.weight||0);
      case 'inv':return (+t.ge||0)-(+t.gc?.g||0);
      case 'xf':case 'cv':return +t.g||0;
      default:return 0
    }
  }
  function transfers(t,mirror=false){
    if(t?.type!=='inv'||t.draft||t.del)return [];
    const cash=(t.pays||[]).filter(p=>p&&!p.del&&(mirror?p.m==='lnk'&&p.lm==='cust':p.m==='cust'&&!p.bk));
    const gold=(t.xr||[]).filter(x=>x&&!x.del&&x.hv&&!!x.hm===mirror);
    return [...cash.map(p=>({p,gold:false,v:+p.amount})),...gold.map(p=>{
      const n=Math.round(+p.w*(+p.ay||750)/750*1000),v=p.t==='in'?n:-n;
      const ok=p.a==='gold'&&['in','out'].includes(p.t)&&n>0&&+p.ay>0&&+p.ay<=1000&&units(p.e)===v;
      return {p,gold:true,v:ok?v:NaN}
    })]
  }
  const rowKey=({p,gold,v})=>JSON.stringify([String(p.cuId),gold,v,String(p.xfId)]);
  const groupKey=({p,gold,v})=>JSON.stringify([String(p.cuId),gold,Math.sign(v)]);
  const linkKey=(id,tx)=>JSON.stringify([id,String(tx)]);
  const pieces=payoutPieces(),held=new Map(),used=new Map();
  // وجه مربوط به واریزی تا ثبت سهم پرداختی آن در حساب، وجه آزاد نیست.
  function reserved(id,c){
    if(!held.has(id)){
      const docs=new Map(live(c).filter(t=>t.type==='inv').map(t=>[String(t.no),t]));
      let total=0;
      for(const row of db.prepare("SELECT data FROM docs WHERE coll='entries' AND deleted=0 AND CAST(json_extract(data,'$.wd.cu') AS TEXT)=? AND json_extract(data,'$.splitOf') IS NULL").iterate(id)){
        const e=JSON.parse(row.data);
        if(e.del||e.closed)continue;
        const t=docs.get(String(e.wd.no)),prior=priorTransfer(e,t,pieces);
        const ids=new Set([e.id,...pieces(e.id).map(x=>x.id)].map(String));
        const full=Number(e.amount)+pieces(e.id).reduce((a,p)=>a+Number(p.amount),0);
        const done=(t?.pays||[]).filter(p=>p.m==='wd'&&!p.del&&(ids.has(String(p.wk).slice(2))||String(p.wk).startsWith('wds'+e.id+'.'))).reduce((s,p)=>s-(+p.amount||0),0);
        total+=Math.max(0,full-(prior?.valid?prior.manual:0)-done)
      }
      held.set(id,total)
    }
    return held.get(id)
  }
  function check(id,previous,after){
    if(!after||after.del||after.sys||after.grp==='بانک')return '';
    const old=new Map(live(previous).filter(t=>!t.draft).map(t=>[String(t.id),t]));
    const edited=new Set(),active=new Set(live(after).map(t=>String(t.id)));
    for(const t of live(after)){
      if(t.type!=='inv'||t.draft)continue;
      const same=old.get(String(t.id));
      if(same&&eq(same.pays,t.pays)&&eq(same.xr,t.xr)&&eq(same.lk,t.lk)&&same.ge===t.ge)continue;
      const mirrors=transfers(t,true);
      if(mirrors.length&&!t.lk)return 'پیوند سند مقابل حواله کامل نیست';
      if(mirrors.length){
        const src=String(t.lk.cu),source=live(read(src)).find(z=>String(z.id)===String(t.lk.tx));
        if(!source||mirrors.length!==1||mirrors.some(m=>String(m.p.cuId)!==src||
          !transfers(source).some(o=>o.gold===m.gold&&String(o.p.cuId)===id&&String(o.p.xfId)===String(t.id)&&o.v===-m.v)||
          (m.gold?units(g(t)):r(t))!==m.v))return 'سند اصلی حواله کامل نیست'
      }
      const direct=transfers(t);
      if(!direct.length)continue;
      const prev=same||(t.edOf!=null&&old.get(String(t.edOf)));
      if(prev&&!same){
        if(active.has(String(prev.id))||edited.has(String(prev.id)))return 'نسخهٔ قبلی سند حواله هنوز فعال است';
        edited.add(String(prev.id))
      }
      const was=transfers(prev),before=new Map(),groups=new Map(),linkedIds=new Set();
      for(const o of was)before.set(groupKey(o),(before.get(groupKey(o))||0)+o.v);
      for(const o of direct){
        const {p,gold,v}=o,k=String(p.cuId),base=prior(k),dest=read(k);
        if(!gold&&(base||dest)?.grp==='بانک')continue;
        if(!dest||dest.del||dest.sys||blocked(dest)||id===k||dest.grp==='بانک'||!Number.isSafeInteger(v)||!v)return 'طرف یا مقدار حواله معتبر نیست';
        const peer=live(dest).filter(x=>linked(x,id,t.id)&&String(x.id)===String(p.xfId));
        const mirror=transfers(peer[0],true);
        if(peer.length!==1||mirror.length!==1||mirror[0].gold!==gold||mirror[0].v!==-v||
           String(mirror[0].p.cuId)!==id||(gold?units(g(peer[0])):r(peer[0]))!==-v||linkedIds.has(linkKey(k,p.xfId))){
          if(same&&was.some(z=>rowKey(z)===rowKey(o))&&p.xfId==null)continue;
          return 'سند مقابل حواله کامل نیست'
        }
        linkedIds.add(linkKey(k,p.xfId));
        const key=groupKey(o);
        groups.set(key,{k,gold,v:(groups.get(key)?.v||0)+v})
      }
      for(const [key,{k,gold,v}] of groups){
        const oldV=before.get(key)||0;
        if(oldV===v)continue;
        const base=prior(k),initial=live(base).filter(x=>!prev||!linked(x,id,prev.id));
        const b=gold?units(initial.reduce((s,x)=>s+g(x),0)):Math.round(initial.reduce((s,x)=>s+r(x),0));
        const label=gold?'طلا':'پولی';
        if(!P.has('debt')||!P.has(prev?'docEd':'doc'))return 'دسترسی ثبت یا ویرایش سند فعال نیست';
        if(!b){
          if(!P.has(gold?'zeroGold':'zeroCash')||!gold&&reserved(k,base))return 'دسترسی حواله '+label+' با مانده صفر فعال نیست'
        }else if(Math.sign(b)!==Math.sign(v)){
          if(!P.has(gold?'growGold':'growCash'))return 'دسترسی افزایش طلب یا بدهی '+label+' فعال نیست'
        }else{
          const free=Math.abs(b)-(!gold&&b>0?reserved(k,base):0);
          const delta=Math.abs(v)-Math.abs(oldV);
          if(Math.abs(v)+(used.get(key)||0)>free)return 'حواله '+label+' بیشتر از ماندهٔ آزاد است';
          used.set(key,(used.get(key)||0)+Math.max(0,delta))
        }
      }
    }
    return ''
  }

  return {
    before(id,c){if(!original.has(id))original.set(id,c)},
    verify(rejected){
      for(const [id,before] of original){
        const why=check(id,before,read(id));
        if(why){rejected.push({coll:'custs',id,why});return false}
      }
      return true
    }
  }
}

function doSync(user, body, allRequired=false) {
  const notices=new Map();
  const access = accountAccess(user);
  // تغییر مجوز، حتی بدون تغییر سند، باید نسخهٔ ذخیره‌شده روی گوشی را هم عوض کند.
  // v135.4 خواسته صاحب اپ، مجوز انتخاب مقصد مستقل از نمایش مانده و گردش است
  const maySettle=body.bankTargets===true && maySelectBank(user);
  const peerCheck=!!access.scope&&hasPerm(user,'debt');
  const scope=access.scope+(maySettle&&access.scope?':pay54':'')+(peerCheck?':wd93':'');
  const refresh = Object.hasOwn(body,'peerScope') && body.peerScope !== scope;
  const since = refresh ? 0 : Math.max(0, +body.since || 0), rejected = [], touched = new Set();
  // واریزی‌ها پیش از لیست‌ها: بررسی شبای ردیف تازه لیست با آخرین وضعیت واریزی انجام شود
  const changes = (Array.isArray(body.changes) ? body.changes : []).map((c, i) => [c, i]).sort((a, b) => ((a[0] && a[0].coll) === 'entries' ? 0 : 1) - ((b[0] && b[0].coll) === 'entries' ? 0 : 1) || a[1] - b[1]).map(x => x[0]);
  if (changes.length > 20000) throw Object.assign(new Error('too many changes'), { code: 413 });
  const P = new Set(user.role === 'admin' ? PERMS : userPerms(user));
  const splitIds = new Set(changes.filter(c => c && c.coll === 'entries' && isObj(c.data) && c.data.splitOf != null).map(c => sv(c.data.splitOf)));
  // v122.5: بخشی که حذف می‌شود (ادغام دوباره در واریزی اصلی) هم «تقسیم» است، نه ویرایش مبلغ
  for (const c of changes) if (c && c.coll === 'entries' && (c.data === null || c.data === undefined) && c.id != null) {
    const r = q.getDoc.get('entries', String(c.id)); if (!r || r.deleted) continue;
    try { const d = JSON.parse(r.data); if (d && d.splitOf != null) splitIds.add(sv(d.splitOf)); } catch (_) {}
  }
  tx(() => {
    if(user.role!=='admin'&&protectedPurchaseBatch(changes,access)){
      for(const ch of changes){
        if(!ch||!COLLS.has(ch.coll)||ch.id==null)continue;
        const id=String(ch.id);
        rejected.push({coll:ch.coll,id,why:'بسته ثبت نشد. حذف خرید فقط برای مدیر مجاز است'});
        touched.add(ch.coll+'\u0000'+id)
      }
      return
    }
    const startVersion=VER;db.exec('SAVEPOINT wdVerify');
    const payments=settlementBatch({
      user, P, maySettle, blocked:access.blocked, now:now(), eq,
      load(id) {const r=q.getDoc.get('custs',id);return r&&!r.deleted?JSON.parse(r.data):null},
      write(c) {q.putDoc.run('custs',String(c.id),JSON.stringify(c),0,nextVer(),now(),user.name)},
      maxNo:()=>Math.max(1000,printMax.get().n,invoiceMax.get().n)
    });
    payments.prepare(changes);
    const checkTransfer=pendingTransferCheck(changes);
    const transferGrants=docTransferCheck(P,access.blocked);
    const incomplete=new Set(),conflicts=invoiceConflicts(changes,user,access,incomplete);
    let usedNumbers, maxNumber = 0;
    function assignNumber(record, previous) {
      const proposed = Number(accountIdentity(record,'cno')), old = Number(accountIdentity(previous,'cno'));
      if (!Number.isSafeInteger(proposed) || proposed <= 0 || proposed === old) return;
      if (!usedNumbers) {
        usedNumbers = new Set();
        for (const {n} of customerNumbers.iterate()) {
          const number = Number(accountIdentity({cno:n},'cno'));
          if (!Number.isSafeInteger(number) || number <= 0) continue;
          usedNumbers.add(number);
          maxNumber = Math.max(maxNumber, number);
        }
      }
      const available = !usedNumbers.has(proposed);
      // ارسال دوباره همان حساب پس از قطع اتصال نباید شماره قطعی آن را تغییر دهد.
      record.cno = available ? proposed : Number.isSafeInteger(old) && old > 0 ? old : maxNumber + 1;
      usedNumbers.add(record.cno);
      maxNumber = Math.max(maxNumber, record.cno);
    }
    for (const ch of changes) {
      const coll = String(ch && ch.coll || ''), id = String(ch && ch.id != null ? ch.id : '');
      if (!COLLS.has(coll) || !id || id.length > 80) continue;
      const cur = q.getDoc.get(coll, id), theirs = cur && !cur.deleted ? JSON.parse(cur.data) : null;
      if(coll==='custs')transferGrants.before(id,theirs);
      const deleting = ch.data === null || ch.data === undefined;
      // v132.4 خواسته صاحب اپ، منع تغییر مجوزها و حساب بسته از راه همگام‌سازی
      const why = coll==='custs' && (ch.data?.sys==='gacHidden' || deleting && theirs?.sys==='stockMove' || access.blocked(theirs) ||
        (user.role!=='admin' && deleting && theirs?.sys==='cfg'))
        ? 'این حساب یا دسترسی آن برای شما بسته است' : deny(user, coll, deleting, theirs, ch.data);
      if (why) { rejected.push({ coll, id, why }); touched.add(coll + '\u0000' + id); continue; }
      // v136.4 خواسته صاحب اپ، حساب دارای معاملهٔ فعال نباید با ارسال خالی پاک شود.
      // حذف عادی حساب در برنامه با نگهداری گردش و علامت del انجام می‌شود.
      if(coll==='custs'&&!theirs?.del&&Array.isArray(theirs?.txs)&&
          (deleting||isObj(ch.data)&&(Object.hasOwn(ch.data,'txs')||Array.isArray(ch.base?.txs))&&
            (!Array.isArray(ch.data.txs)||!ch.data.txs.length||!isIdArr(ch.data.txs)&&isIdArr(theirs.txs)))&&
          theirs.txs.some(savedTrade)){
        rejected.push({coll,id,why:'گردش حساب ناقص بود. معامله‌های ثبت‌شده حفظ شدند'});
        touched.add(coll+'\u0000'+id);continue
      }
      if (deleting) {
        if (!cur || cur.deleted) continue;
        if (coll === 'audit') continue;                         // تاریخچه هرگز حذف نمی‌شود
        if (coll === 'custs') {
          const err=payments.plan(theirs,null);
          if(err){rejected.push({coll,id,why:err});touched.add(coll+'\u0000'+id);continue}
        }
        if (coll === 'custs') q.keepOldDoc.run(coll, id, cur.data, now(), user.name, 'delete');
        q.putDoc.run(coll, id, null, 1, nextVer(), now(), user.name);
        PUSH.changed(notices,coll,theirs,null,eq);
      } else {
        if (!isObj(ch.data)) continue;
        // Two editors may change different fields, but a stale amount must never silently win.
        if (coll === 'entries' && theirs && isObj(ch.base) && Object.hasOwn(ch.base,'amount') &&
            Object.hasOwn(ch.data,'amount') && !eq(ch.data.amount,ch.base.amount) &&
            !eq(theirs.amount,ch.base.amount) && !eq(ch.data.amount,theirs.amount)) {
          rejected.push({coll,id,why:'مبلغ واریزی هم‌زمان تغییر کرد. مبلغ سرور حفظ شد. واریزی را دوباره بررسی کنید'});
          touched.add(coll + '\u0000' + id);
          continue;
        }
        const merged = theirs ? merge3(ch.base === undefined ? null : ch.base, ch.data, theirs) : ch.data;
        if (isObj(merged)) merged.id = ch.data.id;
        // v138.5 خواسته صاحب اپ، درخواست، ثبت و واریزی وابسته از هم جدا نشوند.
        if(coll==='custs'&&(!eq(theirs?.quoteRequests,merged?.quoteRequests)||
           merged?.txs?.some?.(t=>t?.quoteApproval&&!theirs?.txs?.some?.(o=>o?.id===t.id&&o.quoteApproval))))allRequired=true;
        if(keepServerInvoices(conflicts,coll,id,ch.base,ch.data,theirs,merged)){
          rejected.push({coll,id,why:coll==='custs'&&incomplete.has(id)?
            'اطلاعات معامله ناقص بود. سند قبلی حفظ شد. گردش حساب را بررسی کنید':
            'سند هم‌زمان تغییر کرد. نسخهٔ سرور حفظ شد. سند را از گردش حساب دوباره باز کنید'});
          touched.add(coll+'\u0000'+id);
        }
        // v78.8 امنیت: ردیف تازه تاریخچه همیشه به نام همان کسی ثبت می‌شود که فرستاده (کارمند نمی‌تواند به نام همکار فعالیت بسازد)
        // v134.7 خواسته صاحب اپ، شناسهٔ انجام‌دهنده کنار نام همان نشست ثبت می‌شود.
        // این مشخصات متعلق به رویداد است و با ویرایش سند یا همگام‌سازی بعدی عوض نمی‌شود.
        if (coll === 'audit' && isObj(merged)) {
          if (!theirs) { merged.user = user.name; merged.actorId = user.id; }
          else {
            for (const k of ['user','actorId']) {
              if (Object.hasOwn(theirs,k)) merged[k]=theirs[k]; else delete merged[k];
            }
          }
        }
        // تاریخچه: کارمند فقط ثبت تازه اضافه می‌کند؛ روی ثبت‌های قبلی تنها علامت «لغو شد» (undone) را می‌تواند بزند
        if (coll === 'audit' && theirs && user.role !== 'admin' && !auditEditOk(theirs, merged)) { rejected.push({ coll, id, why: 'تغییر تاریخچه برای حساب شما مجاز نیست' }); touched.add(coll + '\u0000' + id); continue; }
        if (cur && !cur.deleted && eq(merged, theirs)) { touched.add(coll + '\u0000' + id); continue; }
        if (coll==='custs' && user.role!=='admin' && (
          (merged.id!=null && String(merged.id)!==id) || (theirs && access.blocked(merged)) ||
          ((theirs?.sys==='cfg' || merged.sys==='cfg') && (
            (!theirs && accountSettings().exists) ||
            (theirs && (theirs.sys!==merged.sys || !!theirs.del!==!!merged.del)) ||
            ['gac','gacOne'].some(key=>!eq(theirs?.[key]||{}, merged[key]||{}))
          ))
        )) {
          rejected.push({coll,id,why:'تغییر حساب بسته یا دسترسی همکاران مجاز نیست'});touched.add(coll+'\u0000'+id);continue;
        }
        const g = (coll==='custs'&&user.role!=='admin'&&purchaseRemoved(theirs,merged)&&'حذف خرید فقط برای مدیر مجاز است') || guardDoc(user, P, coll, theirs, merged, id) || checkTransfer(coll,theirs,merged,id) || (coll==='custs' && (guardScrap(user,id,theirs,merged) || payments.plan(theirs,merged,ch))); if (g) { rejected.push({ coll, id, why: g }); touched.add(coll + '\u0000' + id); continue; }
        if (coll === 'custs' && !merged.sys) assignNumber(merged, theirs);
        logChanges(user, coll, id, theirs, merged, splitIds);
        if (coll === 'custs' && theirs && txGone(theirs, merged).length) q.keepOldDoc.run(coll, id, cur.data, now(), user.name, 'tx-removed');
        q.putDoc.run(coll, id, JSON.stringify(merged), 0, nextVer(), now(), user.name);
        PUSH.changed(notices,coll,theirs,merged,eq);
      }
      touched.add(coll + '\u0000' + id);
    }
    payments.commit();
    if(allRequired&&rejected.length||!transferGrants.verify(rejected)||!checkNewPayouts(changes,rejected)){
      db.exec('ROLLBACK TO wdVerify');VER=startVersion;notices.clear();
      const reported=new Set(rejected.map(x=>x.coll+'/'+x.id));
      for(const ch of changes){
        if(!ch||!COLLS.has(ch.coll)||ch.id==null)continue;
        const id=String(ch.id);
        if(!reported.has(ch.coll+'/'+id))rejected.push({coll:ch.coll,id,why:'ثبت و ارسال متوقف شد. مانده واریزی، فهرست بانک و پرداخت سند را بررسی کنید.'});
        touched.add(ch.coll+'\u0000'+id)
      }
    }
    db.exec('RELEASE wdVerify');
  });
  PUSH.sync(user,notices);
  let rows, more = false;
  if (since === 0) rows = q.allLive.all().concat(q.recentAudit.all());
  else { rows = q.since.all(since, 5001); if (rows.length > 5000) { more = true; rows = rows.slice(0, 5000); } }
  const out = rows.map(rowOut), have = new Set(out.map(r => r.coll + '\u0000' + r.id));
  for (const k of touched) { if (have.has(k)) continue; const [c, i] = k.split('\u0000'); const r = q.getDoc.get(c, i); if (r) out.push(rowOut(r)); }
  const ver = more ? rows[rows.length - 1].ver : VER;
  // v139.3 خواسته صاحب اپ، با تغییر تنها یک واریزی هم نتیجهٔ تطبیق طرف بسته را تازه کن.
  if(peerCheck&&since){
    const seen=new Set(out.filter(r=>r.coll==='custs').map(r=>String(r.id)));
    for(const r of out){
      if(r.coll!=='entries'||!r.data?.wd||!Array.isArray(r.data.settles))continue;
      for(const z of r.data.settles){
        const id=z?.byInv?z.byInv.cu:z?.cuId;
        if(!id||seen.has(String(id)))continue;
        seen.add(String(id));
        const doc=q.getDoc.get('custs',String(id));
        if(!doc||doc.deleted)continue;
        const peer=rowOut(doc);
        if(access.blocked(peer.data))out.push(peer)
      }
    }
  }
  // v132.4 خواسته صاحب اپ، به جای پروندهٔ غیرمجاز فقط جای شماره‌ها برای همگام‌سازی حفظ شود.
  // تعداد رکورد و ver برای وارسی ck و جلوگیری از ساخت شماره تکراری ثابت می‌ماند.
  if (access.scope) for (const r of out) {
    if (r.coll!=='custs' || !access.blocked(r.data)) continue;
    const c=r.data;
    const high=(Array.isArray(c.txs)?c.txs:[]).reduce((n,t)=>t?.type==='inv'?Math.max(n,Number(t.no)||0):n,0);
    r.data={id:c.id,sys:'gacHidden',cno:c.cno,gacHigh:high,txs:[]};
    if(peerCheck){
      const linked=visibleWdPeers(c,access);
      if(linked.length)r.data.gacWd=linked
    }
    if(maySettle && c.grp==='بانک' && !c.del && c.name)r.data.payBank=c.name;
  }
  const res = { ver, peerScope:scope, printMax: printMax.get().n, full: since === 0, more, changes: out, rejected, app: APP_VER, v: APP_V, me: pubUser(user) };
  if (P.has('hist')&&P.has('x:hAll'))res.uniqueTradeName=uniqueTradeName(user);
  if (!more) res.ck = ckSums();
  if (hasPerm(user, 'chg')) res.chg = q.unseenChanges.get(+((q.getMeta.get('chg_seen_' + user.id) || {}).v || 0)).c;
  return res;
}

/* ---------- فایل‌های ثابت ---------- */
const STATIC = {
  '/': ['index.html', 'text/html; charset=utf-8'], '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/sw.js': ['sw.js', 'text/javascript; charset=utf-8'], '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/styles.css': ['styles.css', 'text/css; charset=utf-8'], '/icon-512-maskable.png': ['icon-512-maskable.png', 'image/png'], '/manifest.json': ['manifest.json', 'application/manifest+json'],
  '/apple-touch-icon.png': ['apple-touch-icon.png', 'image/png'], '/icon-192.png': ['icon-192.png', 'image/png'], '/icon-512.png': ['icon-512.png', 'image/png'], '/logo-stamp.png': ['logo-stamp.png', 'image/png'],
};
const ZC = new Map();
const pickEnc = req => { const a = String(req.headers['accept-encoding'] || ''); return /\bbr\b/.test(a) ? 'br' : /\bgzip\b/.test(a) ? 'gzip' : ''; };
function zipped(key, buf, enc) {
  const k = enc + '|' + key + '|' + buf.length + '|' + sha(buf).slice(0, 16), hit = ZC.get(k); if (hit) return hit;
  const z = enc === 'br' ? zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length } }) : zlib.gzipSync(buf, { level: 9 });
  for (const x of ZC.keys()) if (x.startsWith(enc + '|' + key.split('|')[0] + '|')) ZC.delete(x);
  ZC.set(k, z); return z;
}
function serveStatic(req, res, p) {
  const bm = /^\/banks\/([A-Za-z_]+\.svg)$/.exec(p);
  if (bm) {
    fs.readFile(path.join(ROOT, 'banks', bm[1]), (err, buf) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=2592000' }); res.end(buf);
    });
    return true;
  }
  /* v85.0: خواندن مبلغ از عکس رسید کارتخوان (tesseract.js، روی خود گوشی) — فایل‌های موتور و زبان از همین سرور، نه CDN */
  const om = /^\/ocr\/(tesseract\.min\.js|worker\.min\.js|tesseract-core-lstm\.wasm\.js|(?:eng|fas)\.traineddata\.gz)$/.exec(p);
  if (om) {
    fs.readFile(path.join(ROOT, 'ocr', om[1]), (err, buf) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': om[1].endsWith('.gz') ? 'application/gzip' : 'application/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=2592000' }); res.end(buf);
    });
    return true;
  }
  const fm = /^\/fonts\/((?:Vazirmatn|Estedad)(?:-[A-Za-z]+)?\.woff2)$/.exec(p);
  if (fm) {
    fs.readFile(path.join(ROOT, 'fonts', fm[1]), (err, buf) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'font/woff2', 'Cache-Control': 'public, max-age=31536000, immutable', 'Access-Control-Allow-Origin': '*' }); res.end(buf);
    });
    return true;
  }
  const s = STATIC[p]; if (!s) return false;
  fs.readFile(path.join(ROOT, s[0]), (err, buf) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    const isApp = s[0] === 'index.html' || s[0] === 'sw.js' || s[0] === 'app.js' || s[0] === 'styles.css';
    if (s[0] === 'index.html') {
      // حالت روز/شب انتخابی کاربر از همان ابتدا در صفحه نوشته می‌شود تا نوار وضعیت آیفون هم‌رنگ برنامه باز شود
      const m = /(?:^|;\s*)m_theme=(light|dark)(?:;|$)/.exec(req.headers.cookie || '');
      if (m) {
        const c = m[1] === 'dark' ? '#0a1222' : '#f5f6f8';
        let h = buf.toString('utf8').replace(/<meta name="theme-color"[^>]*>(<meta name="theme-color"[^>]*>)?/, '<meta name="theme-color" content="' + c + '">').replace('<html ', '<html data-theme="' + m[1] + '" ');
        buf = Buffer.from(h, 'utf8');
      }
    }
    /* v78.7 بهینه‌سازی: فایل‌های متنی فشرده فرستاده می‌شوند (app.js ۱٫۳ مگ → حدود ۳۵۰ کیلو). نسخه فشرده یک بار ساخته و تا عوض شدن فایل نگه داشته می‌شود */
    const enc = /text|javascript|json|svg|xml/.test(s[1]) && buf.length > 1024 ? pickEnc(req) : '';
    if (enc) buf = zipped(s[0] + (s[0] === 'index.html' ? '|' + buf.length + '|' + sha(buf).slice(0, 12) : ''), buf, enc);
    res.writeHead(200, { 'Content-Type': s[1], 'Cache-Control': isApp ? 'no-cache' : 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Vary': 'Accept-Encoding' + (s[0] === 'index.html' ? ', Cookie' : ''), ...(enc ? { 'Content-Encoding': enc } : {}), ...(s[0] === 'index.html' ? { 'X-App-Version': APP_VER } : {}) });
    res.end(buf);
  });
  return true;
}

/* ---------- قیمت لحظه‌ای طلای بازار (tgju) ----------
   سرور (داخل ایران) هر ۳۰ ثانیه حداکثر یک بار از tgju می‌گیرد؛ همه گوشی‌ها همان را می‌بینند.
   g18 = هر گرم ۱۸ عیار، mz = مثقال (مظنه)، هر دو به تومان. اگر tgju در دسترس نبود آخرین قیمت با stale برمی‌گردد.
   v61.91: قیمت گیر می‌کرد چون ajax.json بدون ?rev از کش CDN همان نسخه کهنه را می‌داد. حالا هر بار rev تازه و no-cache
   می‌فرستیم، هر چهار آینه را با هم می‌پرسیم و تازه‌ترین (بر اساس زمان خود بازار ts) را برمی‌داریم. mt = زمان آخرین تغییر بازار. */
const GOLD_TTL = 30e3, GOLD_URLS = ['https://call1.tgju.org/ajax.json', 'https://call2.tgju.org/ajax.json', 'https://call3.tgju.org/ajax.json', 'https://call4.tgju.org/ajax.json'];
let goldLast = null, goldAt = 0, goldBusy = null;
const GOLD_X = [['g24', 'geram24'], ['emami', 'sekee'], ['bahar', 'sekeb'], ['nim', 'nim'], ['rob', 'rob'], ['gerami', 'gerami'], ['usd', 'price_dollar_rl'], ['eur', 'price_eur'], ['aed', 'price_aed']];
const goldNum = v => { const t = String(v == null ? '' : v).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^\d.]/g, ''); const n = +t; return isFinite(n) && n > 0 ? n : 0; };
const goldItem = (cur, k) => { const o = cur && cur[k]; if (!o) return null; const p = goldNum(typeof o === 'object' ? (o.p ?? o.price ?? o.value) : o); return p ? { p: Math.round(p / 10), t: typeof o === 'object' ? String(o.ts || o['t-g'] || o.t || '') : '' } : null; };
/* ts بازار مثل «2026-10-28 10:41:05» به وقت تهران → میلی‌ثانیه (۰ اگر خوانا نبود) */
const goldTime = ts => { const m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?/.exec(String(ts || '')); if (!m) return 0; const t = Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] || '00'}+03:30`); return isFinite(t) ? t : 0; };
function goldParse(j) {
  const cur = j && (j.current || j); const g = goldItem(cur, 'geram18'), m = goldItem(cur, 'mesghal');
  if (!g && !m) return null;
  const MZK = 4.3318, g18 = g ? g.p : Math.round(m.p / MZK), mz = m ? m.p : Math.round(g.p * MZK);
  /* نسبت مثقال به گرم باید حدود ۴٫۳۳ باشد؛ اگر نبود یکی از عددها خراب خوانده شده */
  if (!(mz / g18 > 4.1 && mz / g18 < 4.6)) return null;
  const ts = (g && g.t) || (m && m.t) || '';
  /* v61.93: نرخ‌های دیگر برای پنجره کوچک «نرخ‌های بازار» (سکه، ارز، طلای ۲۴) — فقط آنهایی که tgju فرستاده، به تومان */
  const x = {}; for (const [k, src] of GOLD_X) { const o = goldItem(cur, src); if (o && o.p) x[k] = o.p; }
  return { g18, mz, ts, mt: Math.max(goldTime(g && g.t), goldTime(m && m.t)), x };
}
async function goldOne(u) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 6000);
  try {
    const r = await fetch(u + '?rev=' + Date.now().toString(36), { signal: ac.signal, cache: 'no-store', headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'Cache-Control': 'no-cache', Pragma: 'no-cache' } });
    return r.ok ? goldParse(await r.json()) : null;
  } catch (e) { return null; } finally { clearTimeout(tm); }
}
/* ---------- v116.3 قیمت از سرویس تابان گوهر نفیس (اشتراک مغازه) ----------
   GET https://webservice.tgnsrv.ir/Pr/Get/<نام کاربری>/<رمز> → JSON (ترتیب فیلدها مهم نیست):
   YekGram18 هر گرم ۱۸ (تومان)، YekMesghal17 مظنه (تومان)، سکه‌ها بدون سه صفر (۱۴۹۴۰ = ۱۴٬۹۴۰٬۰۰۰ تومان)، Dollar/Euro/Derham تومان، TimeRead «2022/06/09 11:14:48».
   فقط به آی‌پی ثبت‌شده جواب می‌دهد؛ رد شدن = {"Error":"Unauthorized"}. نام کاربری و رمز فقط از متغیرهای محیطی لیارا (TGN_USER، TGN_PASS) خوانده می‌شود،
   هیچ‌جا در کد یا گزارش نوشته نمی‌شود. اگر جواب نداد، همان tgju قبلی (قیمت قطع نمی‌شود). وضعیت اتصال در tgnSt برای پنجره «آی‌پی خروجی سرور» */
const TGN_URL = 'https://webservice.tgnsrv.ir/Pr/Get/';
let tgnSt = { on: false, ok: false, err: '', at: 0, ts: '' };
/* زمان TimeRead: میلادی «2026-12-02 17:51:00» یا شمسی «1405-09-11 17:51:00» (سال کمتر از ۱۷۰۰ = شمسی) → میلی‌ثانیه به وقت تهران */
function tgnJ2g(jy, jm, jd) {
  jy += 1595; let days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097); days %= 146097;
  if (days > 36524) { gy += 100 * Math.floor(--days / 36524); days %= 36524; if (days >= 365) days++; }
  gy += 4 * Math.floor(days / 1461); days %= 1461; if (days > 365) { gy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
  let gd = days + 1; const sal = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; let gm = 0;
  for (gm = 0; gm < 13 && gd > sal[gm]; gm++) gd -= sal[gm];
  return [gy, gm, gd];
}
function tgnTime(ts) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d\d)(?::(\d\d))?/.exec(String(ts || '')); if (!m) return 0;
  let [y, mo, d] = [+m[1], +m[2], +m[3]]; if (y < 1700) [y, mo, d] = tgnJ2g(y, mo, d);
  const p = n => String(n).padStart(2, '0'), t = Date.parse(`${y}-${p(mo)}-${p(d)}T${p(+m[4])}:${m[5]}:${m[6] || '00'}+03:30`);
  return isFinite(t) && t > 0 ? t : 0;
}
function tgnParse(j) {
  if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
  const n = k => goldNum(j[k]), g18 = Math.round(n('YekGram18')); if (!g18) return null;
  const mz = Math.round(n('YekMesghal17')) || Math.round(g18 * 4.3318);
  if (!(mz / g18 > 4.1 && mz / g18 < 4.6)) return null;
  const x = {}, k3 = k => Math.round(n(k) * 1000), set = (k, v) => { if (v > 0) x[k] = v; };
  set('g24', Math.round(g18 * 1000 / 750)); set('emami', k3('SekehEmam')); set('bahar', k3('SekehTamam')); set('nim', k3('SekehNim')); set('rob', k3('SekehRob')); set('gerami', k3('SekehGerami'));
  set('usd', Math.round(n('Dollar'))); set('eur', Math.round(n('Euro'))); set('aed', Math.round(n('Derham')));
  const ts = String(j.TimeRead || '').replace(/\//g, '-');
  /* v116.4: همه نرخ‌های تابلو (هر کلید عددی همان‌طور که سرویس فرستاده) برای فهرست کامل در برنامه */
  const all = []; for (const k of Object.keys(j)) { if (all.length >= 80 || k === 'TimeRead' || !/^[A-Za-z][\w]{0,39}$/.test(k)) continue; const v = goldNum(j[k]); if (v) all.push([k, v]); }
  return { g18, mz, ts, mt: tgnTime(ts) || Date.now(), x, all, src: 'tgn' };
}
async function tgnOne() {
  const u = process.env.TGN_USER, pw = process.env.TGN_PASS;
  if (!u || !pw) { tgnSt = { on: false, ok: false, err: '', at: Date.now(), ts: '' }; return null; }
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 6000);
  let v = null, err = '';
  try {
    const r = await fetch(TGN_URL + encodeURIComponent(u) + '/' + encodeURIComponent(pw), { signal: ac.signal, cache: 'no-store', headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json', 'Cache-Control': 'no-cache' } });
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { }
    if (j && j.Error) err = String(j.Error).slice(0, 60);
    else if (!r.ok) err = 'HTTP ' + r.status;
    else { v = tgnParse(j); if (!v) err = 'bad'; }
  } catch (e) { err = e && e.name === 'AbortError' ? 'timeout' : 'net'; } finally { clearTimeout(tm); }
  tgnSt = { on: true, ok: !!v, err, at: Date.now(), ts: v ? v.ts : '' };
  return v;
}
async function goldFetch() {
  const t = await tgnOne(); if (t) return t;
  const all = (await Promise.all(GOLD_URLS.map(goldOne))).filter(Boolean);
  const b = all.sort((a, b) => b.mt - a.mt)[0] || null; if (b) b.src = 'tgju'; return b;
}
/* ---------- v112.7 آی‌پی خروجی سرور (صاحب اپ: برای ثبت در سامانه تابان گوهر نفیس) ----------
   سرور از چند سرویس «آی‌پی من چیست» می‌پرسد با همان راهی که به اینترنت می‌رود؛ جواب‌ها کنار هم برمی‌گردند تا اگر یکی فرق داشت دیده شود. ۵ دقیقه نگه داشته می‌شود */
const EGRESS_URLS = ['https://api.ipify.org', 'https://api4.ipify.org', 'https://ifconfig.me/ip', 'https://icanhazip.com', 'https://checkip.amazonaws.com', 'https://ipinfo.io/ip', 'https://ident.me'];
let egressC = null;
async function egressOne(u) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 6000);
  try {
    const r = await fetch(u, { signal: ac.signal, cache: 'no-store', headers: { 'User-Agent': 'curl/8', Accept: 'text/plain' } });
    if (!r.ok) return null; const t = (await r.text()).trim().slice(0, 60);
    return /^(\d{1,3}\.){3}\d{1,3}$/.test(t) || /^[0-9a-f:]{3,}$/i.test(t) ? { s: new URL(u).hostname, ip: t } : null;
  } catch (e) { return null; } finally { clearTimeout(tm); }
}
async function egressIp(force) {
  if (!force && egressC && Date.now() - egressC.at < 300e3) return egressC;
  const R = (await Promise.all(EGRESS_URLS.map(egressOne))).filter(Boolean), n = {};
  for (const x of R) n[x.ip] = (n[x.ip] || 0) + 1;
  const ips = Object.keys(n).sort((a, b) => n[b] - n[a]);
  egressC = { ip: ips[0] || null, ips, all: R, at: Date.now() };
  return egressC;
}
async function goldGet() {
  if (goldLast && Date.now() - goldAt < GOLD_TTL) return { ...goldLast, at: new Date(goldAt).toISOString(), stale: false };
  if (!goldBusy) goldBusy = goldFetch().then(v => { if (v && !(goldLast && goldLast.src === v.src && v.mt && goldLast.mt > v.mt)) goldLast = v; if (v) goldAt = Date.now(); return v; }).finally(() => { goldBusy = null; });
  const v = await goldBusy;
  if (v) return { ...goldLast, at: new Date(goldAt).toISOString(), stale: false };
  return goldLast ? { ...goldLast, at: new Date(goldAt).toISOString(), stale: true } : null;
}

/* ---------- v125.7 فهرست زنده آزمایشگاه‌های ری‌گیری (صاحب اپ: «لیست را به صورت واقعی از سایت بگیرد مثل کیمیا») ----------
   سرور (لیارا، داخل ایران) صفحه‌های عمومی «لیست آزمایشگاه‌های ری‌گیری» را می‌خواند (کیمیا، رازی‌گلد، بازار طلا)، از هر جدول نام و تلفن را
   درمی‌آورد، ادغام می‌کند و یک روز نگه می‌دارد (در meta هم، تا بعد از راه‌اندازی دوباره و قطعی سایت‌ها فهرست قبلی بماند).
   هیچ تلفنی در مخزن نیست؛ فقط به کاربران واردشده داده می‌شود. خواننده عمومی است: جدول با سرستون (نام/تلفن/شهر)، جدول بی‌سرستون،
   ردیف تک‌خانه‌ای = عنوان شهر/استان، و اگر جدولی نبود، خط‌هایی که تلفن دارند */
const LAB_URLS = [['kimia', 'https://kimiadevelop.com/reygiri-labs/'], ['razi', 'https://razigold.com/reygiri-labs/'], ['bazar', 'https://bazaretala.com/reygiri']];
const LAB_TTL = 24 * 3600e3;
let labC = null, labBusy = null, labTry = 0;
try { const m = q.getMeta.get('labs'); if (m && m.v) labC = JSON.parse(m.v); } catch (e) { labC = null; }
const labEn = s => String(s || '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
// v137.1 خواسته صاحب اپ، واکشی فقط برای خواندن متن آزمایشگاه است. هر نویسه را یک بار باز می‌کنیم.
const LAB_ENTITIES = {nbsp:' ',zwnj:'‌',amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'};
function labEntity(match, key) {
  if (key[0] !== '#') return LAB_ENTITIES[key.toLowerCase()] ?? match;
  const n = key[1].toLowerCase()==='x' ? parseInt(key.slice(2),16) : Number(key.slice(1));
  if (n===0 || n>0x10ffff || (n>=0xd800 && n<=0xdfff)) return '�';
  return String.fromCodePoint(n);
}
function labTxt(h) {
  return String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&(nbsp|zwnj|amp|quot|apos|lt|gt|#x[0-9a-f]+|#\d+);/gi, labEntity)
    .split('\n').map(l => l.replace(/[ \t ]+/g, ' ').trim()).filter(Boolean).join('\n');
}
/* تلفن‌های یک خانه: هر خط/جداکننده یک شماره؛ «۰۲۱-۵۵۱۵۶۰۲۶-۷» یک شماره است، برچسب کوتاه («تلفن گویا») کنارش می‌ماند */
function labPhones(t) {
  const out = [];
  for (const part of labEn(t).split(/\n|،|,|;|\||\s+و\s+|\s+-\s+|\s*\/\s*/)) {
    const m = /\+?\d[\d\- ]{2,18}\d/.exec(part); if (!m) continue;
    const v = m[0].replace(/\s+/g, ''), d = v.replace(/\D/g, ''); if (d.length < 4 || d.length > 14) continue;
    const l = part.replace(m[0], '').replace(/[:：\-–()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!out.some(o => o.v.replace(/\D/g, '') === d)) out.push(l && !/\d/.test(l) ? { v, l } : { v });
  }
  return out.slice(0, 5);
}
const LABHDR = { n: /نام|آزمایشگاه|ری.?گیری|ریگیری|عنوان/, t: /تلفن|تماس|شماره|موبایل|همراه/, c: /شهر|استان|منطقه/, a: /آدرس|نشانی/ };
function labRow(cells, M) {
  const C = cells.map(labTxt);
  let ni = M && M.n >= 0 ? M.n : -1, ti = M && M.t >= 0 ? M.t : -1;
  if (ti < 0) { let b = -1, bd = 0; C.forEach((x, i) => { const d = labEn(x).replace(/\D/g, '').length; if (d > bd && d >= 4) { bd = d; b = i; } }); ti = b; }
  if (ni < 0) ni = C.findIndex((x, i) => i !== ti && x && labEn(x).replace(/\D/g, '').length < 4 && /[؀-ۿ]/.test(x));
  if (ni < 0) return null;
  const n = C[ni].split('\n')[0].replace(/\s+/g, ' ').trim(); if (!n || n.length < 2 || n.length > 48 || LABHDR.n.test(n) && LABHDR.t.test(n)) return null;
  const o = { n, t: ti >= 0 ? labPhones(C[ti]) : [] };
  const ci = M && M.c >= 0 ? M.c : -1; if (ci >= 0 && C[ci]) o.c = C[ci].replace(/\s+/g, ' ').slice(0, 30);
  return o;
}
// متن خام اسکریپت، سبک یا نظر نباید به‌عنوان ردیف دفتر تلفن خوانده شود.
// در صورت نبود پایان، ادامهٔ بلوک ناقص را هم نخوان. این خروجی برای نمایش HTML نیست.
function labContent(html) {
  const parts=[], open=/<!--|<(script|style)(?=[\s/>])/ig;
  let start=0, tag;
  while ((tag=open.exec(html))) {
    parts.push(html.slice(start, tag.index));
    const close = !tag[1] ? /--!?>/g : tag[1].toLowerCase()==='style'
      ? /<\/style(?=[\s/>])[^>]*>/ig : /<\/script(?=[\s/>])[^>]*>/ig;
    close.lastIndex=open.lastIndex;
    if (!close.exec(html)) return parts.join(' ');
    start=open.lastIndex=close.lastIndex;
  }
  parts.push(html.slice(start));
  return parts.join(' ');
}
function labParse(html) {
  const s = labContent(String(html || ''));
  const L = []; let tb;
  const TRE = /<table[\s\S]*?<\/table>/gi;
  while ((tb = TRE.exec(s))) {
    const before = s.slice(Math.max(0, tb.index - 1500), tb.index), hm = [...before.matchAll(/<h[2-5][^>]*>([\s\S]*?)<\/h[2-5]>/gi)].pop();
    let reg = hm ? labTxt(hm[1]).replace(/\n/g, ' ') : '';
    if (!reg || reg.length > 24 || /لیست|فهرست|آزمایشگاه|ری.?گیری|ریگیری|طلا/.test(reg)) reg = '';
    let M = null;
    for (const tr of tb[0].match(/<tr[\s\S]*?<\/tr>/gi) || []) {
      const cells = [...tr.matchAll(/<t([hd])([^>]*)>([\s\S]*?)<\/t[hd]>/gi)].map(c => [c[0], c[1], c[3], c[2]]); if (!cells.length) continue;
      const tx = cells.map(c => labTxt(c[2]));
      const isH = cells.every(c => c[1].toLowerCase() === 'h') || (!M && tx.some(x => LABHDR.t.test(x)) && tx.some(x => LABHDR.n.test(x)) && !tx.some(x => labEn(x).replace(/\D/g, '').length >= 4));
      if (isH) { M = {}; for (const k in LABHDR) M[k] = tx.findIndex(x => LABHDR[k].test(x) && (k !== 'n' || !LABHDR.t.test(x))); continue; }
      const ne = tx.filter(Boolean);
      if (ne.length === 1 && (cells.length === 1 || /colspan/i.test(cells[0][3])) && labEn(ne[0]).replace(/\D/g, '').length < 4 && ne[0].length <= 24) { reg = ne[0].replace(/^(استان|شهر)\s+/, ''); continue; }
      const o = labRow(cells.map(c => c[2]), M); if (!o) continue;
      if (!o.c && reg) o.c = reg; L.push(o);
    }
  }
  if (!L.length) { /* بی‌جدول: خط‌هایی که نام و تلفن دارند؛ عنوان‌های کوتاه = شهر */
    let reg = '';
    for (const ln of labTxt(s.replace(/<h[2-5][^>]*>/gi, '\n§').replace(/<\/h[2-5]>/gi, '\n')).split('\n')) {
      if (ln.startsWith('§')) { const r = ln.slice(1).trim(); reg = r.length <= 24 && !/لیست|فهرست|آزمایشگاه|ری.?گیری|طلا/.test(r) ? r : ''; continue; }
      const m = /[0-9۰-۹٠-٩][0-9۰-۹٠-٩\-\s]{5,}/.exec(ln); if (!m || m.index < 2) continue;
      const n = ln.slice(0, m.index).replace(/(شماره\s*)?(تلفن|تماس|موبایل)|[:：\-–]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!n || n.length > 48 || !/[؀-ۿ]/.test(n)) continue;
      const o = { n, t: labPhones(ln.slice(m.index)) }; if (reg) o.c = reg; if (o.t.length) L.push(o);
    }
  }
  return L;
}
const labKey = n => String(n || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[ً-ٰٟ]/g, '').replace(/^آزمایشگاه\s+/, '').replace(/[\s‌\-_.()«»"]/g, '').toLowerCase();
function labMerge(lists) {
  const M = new Map();
  lists.forEach(([k, L]) => L.forEach(o => {
    const z = labKey(o.n); if (!z) return;
    const e = M.get(z); if (!e) { M.set(z, { n: o.n, t: o.t.slice(), c: o.c || '', s: [k] }); return; }
    for (const p of o.t) if (!e.t.some(x => x.v.replace(/\D/g, '') === p.v.replace(/\D/g, ''))) e.t.push(p);
    e.t = e.t.slice(0, 6); if (!e.c && o.c) e.c = o.c; if (!e.s.includes(k)) e.s.push(k);
  }));
  return [...M.values()].sort((a, b) => a.n.localeCompare(b.n, 'fa'));
}
async function labOne(k, u) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 15000);
  try {
    const r = await fetch(u, { signal: ac.signal, redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36', Accept: 'text/html', 'Accept-Language': 'fa-IR,fa;q=0.9' } });
    if (!r.ok) return { k, ok: false, err: 'HTTP ' + r.status, L: [] };
    const h = (await r.text()).slice(0, 4e6), L = labParse(h);
    return { k, ok: L.length >= 5, err: L.length >= 5 ? '' : 'empty', L };
  } catch (e) { return { k, ok: false, err: e && e.name === 'AbortError' ? 'timeout' : 'net', L: [] }; } finally { clearTimeout(tm); }
}
async function labFetch() {
  labTry = Date.now();
  const R = await Promise.all(LAB_URLS.map(([k, u]) => labOne(k, u))), ok = R.filter(x => x.ok);
  const src = R.map(x => ({ k: x.k, ok: x.ok, n: x.L.length, err: x.err }));
  if (!ok.length) { if (labC) labC = { ...labC, src, tried: labTry }; return labC; }
  const L = labMerge(ok.map(x => [x.k, x.L]));
  labC = { at: Date.now(), tried: labTry, src, L };
  try { q.setMeta.run('labs', JSON.stringify(labC)); } catch (e) { }
  return labC;
}
async function labGet(force) {
  const old = !labC || Date.now() - labC.at > LAB_TTL, again = Date.now() - labTry > (force ? 6e5 : 36e5);
  if ((old || force) && again && !labBusy) labBusy = labFetch().finally(() => { labBusy = null; });
  if (!labC && labBusy) await labBusy; else if (force && labBusy) await labBusy;
  return labC;
}

/* ---------- مسیرها ---------- */
/* v122.3: ساعت کاری، حضور و غیاب، پیام‌رسان (server/staff.js) */
// v133.9 خواسته صاحب اپ، اعلان پس از ثبت موفق تغییرات برای دستگاه‌های فعال مدیر کل.
const PUSH = require('./push')({db,send,bad,readBody});
const ST = require('./staff')({ push:PUSH.one, db, q, now, send, bad, readBody, pubUser, hasPerm });
/* v125.8 ورود با کد پیامکی (server/otp.js) */
const OT = require('./otp')({ db, q, now, send, bad, readBody, pubUser, newSession, sha, ST, fromPreview, PREVIEW_MSG });
async function handle(req, res) {
  cors(req, res); secHeaders(req, res);
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  const url = new URL(req.url, 'http://x'), p = url.pathname;
  if (p === '/robots.txt') { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('User-agent: *\nAllow: /api/status\nDisallow: /\n'); return; }
  if (p === '/app.apk' || p === '/android') {
    // فایل نصب اندروید از همین سرور (داخل ایران) دانلود می‌شود؛ فقط اگر نبود به GitHub می‌رود
    const f = path.join(ROOT, 'dist', 'motalla.apk');
    let st = null; try { st = fs.statSync(f); } catch (e) { }
    if (!st) { res.writeHead(302, { Location: 'https://github.com/amirmsnahdt-cpu/Motalla-/releases/download/apk/motalla.apk' }); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'application/vnd.android.package-archive', 'Content-Length': st.size, 'Content-Disposition': 'attachment; filename="motalla.apk"', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(f).pipe(res); return;
  }
  // v63.5: اشتراک رسید پیش از فعال شدن سرویس ورکر به سرور می‌رسد؛ به‌جای صفحه خطا برنامه باز شود (سرویس ورکر دفعه بعد عکس را می‌گیرد)
  if (p === '/share-in' && req.method === 'POST') { req.resume(); res.writeHead(303, { Location: '/index.html' }); res.end(); return; }
  if (!p.startsWith('/api/')) { if (req.method === 'GET' && serveStatic(req, res, p)) return; res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found'); return; }

  // v134.0 خواسته صاحب اپ، بازگشت از مرورگر خارجی بدون انتقال نشست مدیر به آن.
  if(req.method==='GET' && p===cloudBackup.callbackPath)return cloudBackup.returned(url,res);
  if(req.method==='GET' && p==='/api/backup/dropbox/done'){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
    return res.end('<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>بازگشت به مطلا</title><style>body{font:16px/2 system-ui;text-align:center;padding:15vh 16px;color:#16213a}img{border-radius:20px}h1{font-size:21px}</style><img src="/icon-192.png" width="72" alt=""><h1>به مطلا برگردید</h1><p>این پنجره را ببندید و در بخش پشتیبان‌ها ادامه دهید.</p><script src="/api/backup/dropbox/close.js"></script></html>');
  }
  if(req.method==='GET' && p==='/api/backup/dropbox/close.js'){
    res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});
    return res.end('if (location.pathname==="/api/backup/dropbox/done") window.close();');
  }
  if (p === '/api/status' && req.method === 'GET') return send(res, 200, { ok: true, setup: q.userCount.get().n === 0, app: APP_VER, v: APP_V, apkKey: apkKey(), apkV: apkVer() });

  if (p === '/api/setup' && req.method === 'POST') {
    const b = await readBody(req, 1e5);
    if (q.userCount.get().n > 0) return bad(res, 409, 'راه‌اندازی قبلاً انجام شده است');
    const username = String(b.username || '').trim(), name = String(b.name || '').trim();
    if (!validUsername(username)) return bad(res, 400, 'نام کاربری باید ۳ تا ۳۲ حرف انگلیسی یا عدد باشد');
    if (!name) return bad(res, 400, 'نام را بنویسید');
    if (!validPass(b.password)) return bad(res, 400, 'رمز عبور باید حداقل ۸ کاراکتر باشد');
    const r = q.addUser.run(username, name.slice(0, 60), hashPass(b.password), 'admin', now(), null);
    const u = q.userById.get(r.lastInsertRowid);
    tx(() => { [[1, 'بانک سینا', 'سینا'], [2, 'بانک ملی', 'ملی'], [3, 'سینا فلاح', ''], [4, 'بلو بانک', 'بلو']].forEach(([id, n, bk]) => { if (!q.getDoc.get('sources', String(id))) q.putDoc.run('sources', String(id), JSON.stringify({ id, name: n, bank: bk, limit: 0, count: 0 }), 0, nextVer(), now(), name); }); });
    return send(res, 200, { token: newSession(u, req), user: pubUser(u) });
  }

  if (p === '/api/login' && req.method === 'POST') {
    const b = await readBody(req, 1e5), username = String(b.username || '').trim(), ip = clientIp(req), un = username.toLowerCase();
    const key = ip + '|' + un, wait = Math.max(throttled(key), userLocked(un));
    if (wait) return bad(res, 429, 'تلاش زیاد بود؛ ' + Math.ceil(wait / 60) + ' دقیقه دیگر دوباره امتحان کنید');
    const u = q.userByName.get(username);
    if (!u || !checkPass(b.password, u.pass)) { failed(key); userFailed(un); return bad(res, 401, 'نام کاربری یا رمز عبور اشتباه است'); }
    if (!u.active) return bad(res, 403, 'این حساب غیرفعال است؛ با مدیر تماس بگیرید');
    if (fromPreview(req) && u.role !== 'admin') return bad(res, 403, PREVIEW_MSG);
    fails.delete(key);
    { const oh = ST.offFor(u); if (oh) return send(res, 423, { error: ST.offMsg(oh), off: oh }); }
    /* v125.8: ورود پیامکی — گوشی‌ای که نشست معتبر همین کاربر را دارد (وصل کردن Face ID) دوباره کد نمی‌خواهد */
    { const cu = auth(req); if (cu) req._authUser = cu.user; }
    if (!(await OT.gate(req, res, u, 'pw'))) return;
    return send(res, 200, { token: newSession(u, req), user: pubUser(u) });
  }
  if (p.startsWith('/api/login/otp')) { if ((await OT.handle(req, res, p)) === null) return bad(res, 404, 'not found'); return; }

  /* ورود با اثر انگشت: گوشی بعد از تأیید اثر انگشت، کلید ورود خودش را از Keystore باز می‌کند و این‌جا می‌فرستد */
  if (p === '/api/bio/login' && req.method === 'POST') {
    const b = await readBody(req, 1e4), key = clientIp(req) + '|bio', wait = throttled(key);
    if (wait) return bad(res, 429, 'تلاش زیاد بود؛ ' + Math.ceil(wait / 60) + ' دقیقه دیگر دوباره امتحان کنید');
    const k = /^[a-f0-9]{32}$/.test(String(b.id || '')) ? q.bioKey.get(String(b.id)) : null;
    const given = Buffer.from(sha(String(b.secret || '')), 'hex'), saved = k ? Buffer.from(k.secret, 'hex') : null;
    if (!k || !saved || saved.length !== given.length || !crypto.timingSafeEqual(saved, given)) { failed(key); return bad(res, 401, 'ورود با اثر انگشت باطل شده است؛ با نام کاربری و رمز وارد شوید'); }
    const u = q.userById.get(k.user_id);
    if (!u || !u.active) return bad(res, 403, 'این حساب غیرفعال است؛ با مدیر تماس بگیرید');
    if (fromPreview(req) && u.role !== 'admin') return bad(res, 403, PREVIEW_MSG);
    { const oh = ST.offFor(u); if (oh) return send(res, 423, { error: ST.offMsg(oh), off: oh }); }
    fails.delete(key); q.usedBioKey.run(now(), k.id);
    if (!(await OT.gate(req, res, u, 'bio'))) return;
    return send(res, 200, { token: newSession(u, req), user: pubUser(u) });
  }

  { const dm = p.match(/^\/api\/backup\/dl\/([a-f0-9]{36})$/); if (dm && (req.method === 'GET' || req.method === 'HEAD')) return fullDl(req, res, dm[1]); }
  // v135.7 خواسته صاحب اپ، دریافت فقط اعلان‌های همان دستگاه اندروید
  if(p==='/api/push/android'&&!fromPreview(req))return PUSH.poll(req,res);
  const a = auth(req);
  if (!a) return bad(res, 401, 'دوباره وارد شوید');
  const me = a.user;
  if (fromPreview(req) && me.role !== 'admin') return bad(res, 403, PREVIEW_MSG);
  /* v122.3: بیرون از ساعت کاری فقط وضعیت، خروج و ثبت حضور باز است */
  ST.seen(me.id);
  { const oh = ST.offFor(me); if (oh && !ST.OPEN.test(p)) return send(res, 423, { error: ST.offMsg(oh), off: oh }); }
  if (p === '/api/push') {
    if (fromPreview(req)) return bad(res,403,'اعلان را در برنامهٔ اصلی فعال کنید');
    return PUSH.handle(req,res,a);
  }
  if (p === '/api/hours' || p === '/api/att' || p.startsWith('/api/att/') || p.startsWith('/api/chat/')) { const r = await ST.handle(req, res, p, url, me); if (r !== false) return; }

  /* v129.5 خواسته صاحب اپ: فیلم سند خصوصی، جدا از تصاویر مشترک و پشتیبان حساب‌ها */
  const film = /^\/api\/doc-film\/([a-f0-9]{32})$/.exec(p);
  if (film) {
    const key = film[1];
    if (req.method === 'POST') {
      if (!hasPerm(me,'doc') && !hasPerm(me,'docEd')) return bad(res,403,'دسترسی ثبت سند ندارید');
      const type = String(req.headers['content-type']||'').split(';')[0];
      if (!['video/mp4','video/quicktime','video/webm'].includes(type)) return bad(res,415,'قالب فیلم');
      const bytes = await readRaw(req,8388608);
      if (bytes.length<12 || (type==='video/webm'?bytes.readUInt32BE(0)!==0x1a45dfa3:bytes.toString('ascii',4,8)!=='ftyp')) return bad(res,400,'فیلم نامعتبر');
      if (films.prepare('SELECT coalesce(sum(length(body)),0) AS n FROM clips').get().n+bytes.length>512*1048576) return bad(res,507,'فضای فیلم پر است');
      const saved=films.prepare('INSERT OR IGNORE INTO clips VALUES(?,?,?,?,?)').run(key,me.id,Date.now(),type,bytes);
      if (!saved.changes) return bad(res,409,'فیلم تکراری');
      PUSH.one(me,'photo:add');
      return send(res,200,{ok:true});
    }
    if (req.method==='GET' && hasPerm(me,'hist')) {
      const row=films.prepare('SELECT type,body FROM clips WHERE k=? AND at>? AND (uid=? OR ?=1)').get(key,Date.now()-filmTTL,me.id,me.role==='admin'?1:0);
      if(!row)return bad(res,404,'فیلم در دسترس نیست');
      res.writeHead(200,{'Content-Type':row.type,'Cache-Control':'private, no-store','Content-Length':row.body.length});
      return res.end(row.body);
    }
    return bad(res,403,'دسترسی ندارید');
  }
  if (p === '/api/gold' && req.method === 'GET') { const g = await goldGet(); return g ? send(res, 200, g) : bad(res, 503, 'قیمت بازار الان در دسترس نیست'); }
  // v136.3 خواسته صاحب اپ، خواندن مشخصات بانک بسته فقط هنگام درخواست، بدون افزودن آن به همگام‌سازی گوشی.
  if(p==='/api/settlement-bank'&&req.method==='POST'){
    if(!maySelectBank(me)||userPerms(me).includes('x:bankInfo'))return bad(res,403,'دسترسی مشخصات بانکی حواله فعال نیست');
    const body=await readBody(req,2048),info=settlementBank(me,body?.id);
    return info?send(res,200,info):bad(res,404,'بانک انتخاب‌شده در دسترس نیست')
  }
  if (p === '/api/my-trades' && req.method === 'POST') {
    if (!hasPerm(me,'debt') || (me.role !== 'admin' && userPerms(me).includes('x:myTrade'))) return bad(res,403,'دسترسی گزارش شخصی فعال نیست');
    // v138.8 خواسته صاحب اپ، پیش‌فرض گزارش شخصی است و سرور مجوز را برای هر درخواست می‌سنجد.
    const {day, customers, scope='mine'} = await readBody(req, 250000);
    if (scope!=='mine'&&scope!=='all') return bad(res,400,'محدودهٔ گزارش معتبر نیست');
    if (scope==='all'&&!hasPerm(me,'tradeAll')) return bad(res,403,'دسترسی به خرید و فروش دیگران فعال نیست');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(customers) || customers.length > 10000) return bad(res,400,'تاریخ یا فهرست حساب معتبر نیست');
    return send(res,200,myTradeIds(me,day,customers,scope));
  }
  if (p === '/api/me' && req.method === 'GET') return send(res, 200, { user: pubUser(me), app: APP_VER });
  if (p === '/api/logout' && req.method === 'POST') { q.delSession.run(a.tokenHash); return send(res, 200, { ok: true }); }
  /* کلید ورود با اثر انگشت برای همین گوشی (نشست فعلی لازم است)؛ کلید قبلی همین گوشی جداگانه با revoke پاک می‌شود */
  if (p === '/api/bio/enroll' && req.method === 'POST') {
    const id = crypto.randomBytes(16).toString('hex'), secret = crypto.randomBytes(32).toString('hex');
    q.addBioKey.run(id, me.id, sha(secret), now(), String(req.headers['user-agent'] || '').slice(0, 200)); q.trimBioKeys.run(me.id, me.id);
    return send(res, 200, { id, secret });
  }
  if (p === '/api/bio/revoke' && req.method === 'POST') { const b = await readBody(req, 1e4); q.delBioKey.run(String(b.id || ''), me.id); return send(res, 200, { ok: true }); }
  /* v76.1 (خواسته صاحب اپ): هر کاربر نام و عکس پروفایل خودش را عوض می‌کند (عکس = کلید تصویر همان انبار عکس‌ها) */
  if (p === '/api/profile' && req.method === 'POST') {
    const b = await readBody(req, 1e4), name = String(b.name || '').replace(/\s+/g, ' ').trim(), av = String(b.av || '');
    if (!name || name.length > 60) return bad(res, 400, 'نام باید بین ۱ تا ۶۰ حرف باشد');
    if (av && !/^[A-Za-z0-9_.:-]{1,120}$/.test(av)) return bad(res, 400, 'عکس نامعتبر است');
    db.prepare('UPDATE users SET name=?, av=? WHERE id=?').run(name, av || null, me.id);
    if (name!==me.name || (av||null)!==me.av) PUSH.one(me,'user:edit');
    return send(res, 200, { user: pubUser(db.prepare('SELECT * FROM users WHERE id=?').get(me.id)) });
  }
  if (p === '/api/password' && req.method === 'POST') {
    const b = await readBody(req, 1e5);
    if (!checkPass(b.old, me.pass)) return bad(res, 400, 'رمز فعلی اشتباه است');
    if (!validPass(b.password)) return bad(res, 400, 'رمز جدید باید حداقل ۸ کاراکتر باشد');
    db.prepare('UPDATE users SET pass=? WHERE id=?').run(hashPass(b.password), me.id); q.delOtherSessions.run(me.id, a.tokenHash);
    PUSH.one(me,'user:edit'); return send(res, 200, { ok: true });
  }
  // v138.3 خواسته صاحب اپ، اصلاح جداگانه با مجوز مدیر و کنترل نسخهٔ سند
  if (p === '/api/buy-account' && req.method === 'POST') {
    const body=await readBody(req,8192);
    return send(res,200,repairManualBuyer(me,body))
  }
  if (p === '/api/invoice-number' && req.method === 'POST') {
    if (!CUST_PERMS.some(k=>hasPerm(me,k))) return bad(res,403,'دسترسی سند ندارید');
    return send(res,200,printNumber(me,await readBody(req,2048)));
  }
  if (p === '/api/sync' && req.method === 'POST') { const b = await readBody(req, 30e6), iw = imgWantL();
    const result=doSync(me,b);
    if (me.role==='admin' && typeof b?.pushVisible==='boolean') PUSH.presence(a.tokenHash,b.pushVisible);
    return send(res, 200, { ...result, cv: ST.cv(), ar: ST.ar(me), ...(iw ? { iw } : {}) }); }

  /* v124.5 «کوچک کردن عکس‌های قبلی» (فقط مدیر): گوشی مدیر عکس‌ها را صفحه‌به‌صفحه می‌گیرد، با همان کیفیت خوانا دوباره فشرده می‌کند و
     نسخه کوچک‌تر را می‌فرستد. فقط وقتی جایگزین می‌شود که عکس از لحظه خواندن عوض نشده باشد و واقعاً کوچک‌تر باشد؛ نسخه قبلی نگه داشته
     نمی‌شود (هدف آزاد شدن جاست) و زمان عکس عوض نمی‌شود. جای آزادشده داخل پایگاه داده برای عکس‌های تازه دوباره استفاده می‌شود. */
  if (p === '/api/imgs/scan' && req.method === 'GET') {
    if (me.role !== 'admin') return bad(res, 403, 'فقط مدیر دسترسی دارد');
    const after = String(url.searchParams.get('after') || ''), lim = Math.max(1, Math.min(60, +url.searchParams.get('n') || 30));
    /* v124.8: نسخه‌های کوچک («k.t») جزو فهرست نیستند؛ t = آیا این عکس نسخه کوچک روی سرور دارد (گوشی مدیر برای بقیه می‌سازد) */
    const rows = db.prepare("SELECT k, LENGTH(data) n, updated_at at, EXISTS(SELECT 1 FROM imgs b WHERE b.k = imgs.k || '.t') t FROM imgs WHERE k > ? AND k NOT LIKE '%.t' ORDER BY k LIMIT ?").all(after, lim);
    const left = db.prepare("SELECT COUNT(*) c FROM imgs WHERE k > ? AND k NOT LIKE '%.t'").get(after).c;
    return send(res, 200, { rows, left });
  }
  /* v126.0: عکس‌هایی که به سرور نرسیده‌اند. have = کدام کلیدها را سرور ندارد (گوشی‌ای که عکس را دارد بعد می‌فرستد)؛
     want = گوشی بیننده عکس را پیدا نکرد → در فهرست می‌ماند (حداکثر ۳ روز) و با هر همگام‌سازی به همه گوشی‌ها داده می‌شود (iw) */
  if (p === '/api/imgs/have' && req.method === 'POST') {
    const b = await readBody(req, 64e3), K = [...new Set((Array.isArray(b.keys) ? b.keys : []).filter(k => typeof k === 'string' && IMGK.test(k)))].slice(0, 400);
    const has = new Set(); for (let i = 0; i < K.length; i += 100) { const P = K.slice(i, i + 100); for (const r of db.prepare(`SELECT k FROM imgs WHERE k IN (${P.map(() => '?').join(',')})`).all(...P)) has.add(r.k); }
    return send(res, 200, { miss: K.filter(k => !has.has(k)) });
  }
  if (p === '/api/imgs/want' && req.method === 'POST') {
    const b = await readBody(req, 16e3), K = (Array.isArray(b.keys) ? b.keys : []).filter(k => typeof k === 'string' && IMGK.test(k) && !/\.t$/.test(k)).slice(0, 50);
    for (const k of K) if (!q.hasImg.get(k) && !IMG_WANT.has(k)) IMG_WANT.set(k, { at: Date.now(), by: me.name });
    while (IMG_WANT.size > 400) IMG_WANT.delete(IMG_WANT.keys().next().value);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/imgs/compact' && req.method === 'POST') {
    if (me.role !== 'admin') return bad(res, 403, 'فقط مدیر دسترسی دارد');
    const b = await readBody(req, 8e6), k = String(b.k || ''), d = b.data;
    if (!/^[A-Za-z0-9:_\-.]{1,120}$/.test(k) || typeof d !== 'string' || !d.startsWith('data:image/jpeg;base64,')) return bad(res, 400, 'درخواست نامعتبر');
    const old = q.getImg.get(k); if (!old) return send(res, 200, { ok: false, why: 'gone' });
    const at = db.prepare('SELECT updated_at FROM imgs WHERE k=?').get(k).updated_at;
    if (at !== b.at) return send(res, 200, { ok: false, why: 'changed' });
    if (d.length > old.data.length * 0.9) return send(res, 200, { ok: false, why: 'big' });
    db.prepare('UPDATE imgs SET data=? WHERE k=? AND updated_at=?').run(d, k, at);
    return send(res, 200, { ok: true, saved: old.data.length - d.length });
  }
  const im = p.match(/^\/api\/img\/(.{1,200})$/);
  let imk = null; if (im) { try { imk = decodeURIComponent(im[1]); } catch (e) { } }
  if (imk && /^[A-Za-z0-9:_\-.]{1,120}$/.test(imk)) {
    const k = imk;
    if (req.method === 'GET') { const r = q.getImg.get(k); if (r) return send(res, 200, { data: r.data });
      /* v126.0: عکسی که حذف شده ولی سندی هنوز به آن اشاره دارد (مثلاً ویرایشی که ذخیره نشد) از نسخه نگه‌داشته‌شده (imgs_old) دیده می‌شود */
      const o = /\.t$/.test(k) ? null : db.prepare('SELECT data FROM imgs_old WHERE k=? ORDER BY n DESC LIMIT 1').get(k);
      return o ? send(res, 200, { data: o.data, old: 1 }) : bad(res, 404, 'not found'); }
    // عوض‌کردن یا حذف عکسی که از قبل هست فقط با مجوز ویرایش/پیگیری/بدهی/حذف؛ نسخه قبلی همیشه نگه داشته می‌شود
    const mayChange = me.role === 'admin' || userPerms(me).some(x => IMG_PERMS.includes(x));
    if (req.method === 'PUT') {
      const b = await readBody(req, 8e6); if (typeof b.data !== 'string' || !b.data.startsWith('data:image/')) return bad(res, 400, 'bad image');
      const old = q.getImg.get(k);
      if (old && old.data === b.data) return send(res, 200, { ok: true });
      if (old && !mayChange) return bad(res, 403, 'تغییر عکس برای حساب شما مجاز نیست');
      /* v124.8: «k.t» = نسخه کوچک همان عکس (۴۰۰ پیکسل) که گوشی‌ها می‌سازند؛ در سقف روزانه حساب نمی‌شود و نسخه قبلی‌اش نگه داشته نمی‌شود */
      const th = /\.t$/.test(k) && b.data.length <= 160000;
      if (me.role !== 'admin' && !th && !imgQuota(me.id, b.data.length)) return bad(res, 429, 'سقف عکس امروز برای حساب شما پر شده؛ فردا دوباره یا از مدیر بخواهید');
      tx(() => { if (old && !th) q.keepOldImg.run(now(), me.name, k); q.putImg.run(k, b.data, now()); if (old && !th) q.delImg.run(k + '.t'); });
      IMG_WANT.delete(k);
      // v133.9 عکس خصوصی گفتگو همراه پیام فقط به اعضای آن اعلام می‌شود.
      if (!th && !/^c[ma]:/.test(k)) PUSH.one(me,old?'photo:edit':'photo:add');
      return send(res, 200, { ok: true });
    }
    if (req.method === 'DELETE') {
      if (!q.getImg.get(k)) return send(res, 200, { ok: true });
      if (!mayChange) return bad(res, 403, 'حذف عکس برای حساب شما مجاز نیست');
      tx(() => { q.keepOldImg.run(now(), me.name, k); q.delImg.run(k); if (!/\.t$/.test(k)) q.delImg.run(k + '.t'); });
      if (!/\.t$/.test(k) && !/^c[ma]:/.test(k)) PUSH.one(me,'photo:del');
      return send(res, 200, { ok: true });
    }
  }

  /* v117.4: تاریخچه کارها در یک بازه (برای روزهای قدیمی‌تر از ۴۰۰ ردیف آخر روی گوشی) */
  if (p === '/api/audit' && req.method === 'GET') {
    if (me.role !== 'admin' && !userPerms(me).includes('hist')) return bad(res, 403, 'دسترسی به تاریخچه ندارید');
    const f = String(url.searchParams.get('from') || ''), t = String(url.searchParams.get('to') || '9999'), lim = Math.min(5000, Math.max(1, Math.floor(+url.searchParams.get('limit') || 3000)));
    if (!/^[\dTZ:.\-]{0,30}$/.test(f) || !/^[\dTZ:.\-]{1,30}$/.test(t)) return bad(res, 400, 'بازه نادرست');
    // v135.4 خواسته صاحب اپ، صفحه‌بندی پایدار حتی برای زمان ثبت یکسان
    let edge = [t,''];
    const cursor = url.searchParams.get('cursor');
    if (cursor) {
      try { edge = JSON.parse(Buffer.from(cursor,'base64url').toString()); }
      catch { return bad(res,400,'ادامهٔ تاریخچه نامعتبر است'); }
      if (!Array.isArray(edge) || edge.length!==2 || !edge.every(v=>typeof v==='string' && v.length<=80))
        return bad(res,400,'ادامهٔ تاریخچه نامعتبر است');
    }
    const rows = q.auditRange.all(f,t,...edge,lim+1), out = [];
    for (const r of rows.slice(0,lim)) { try { out.push(JSON.parse(r.data)); } catch (e) { } }
    const last=rows[lim-1], more=rows.length>lim;
    return send(res,200,{rows:out,more,...(more?{cursor:Buffer.from(JSON.stringify([last.stamp,last.id])).toString('base64url')}:{})});
  }
  /* ---- مدیریت کاربران (فقط مدیر) ---- */
  if (p === '/api/changes' || p === '/api/changes/seen') {
    if (!hasPerm(me, 'chg')) return bad(res, 403, 'دسترسی «تغییرات شبا و مبلغ» برای حساب شما فعال نیست');
    const key = 'chg_seen_' + me.id, seen = +((q.getMeta.get(key) || {}).v || 0);
    if (req.method === 'GET') {
      // v120.8: before = صفحه بعد (قدیمی‌ترها)؛ docs = فقط تغییرهای این واریزی‌ها (شناسه واریزی، یا ردیف لیست «بسته:واریزی»)
      const lim = Math.min(500, Math.max(1, +url.searchParams.get('limit') || 200)), before = +url.searchParams.get('before') || 0;
      const docs = [...new Set(String(url.searchParams.get('docs') || '').split(',').map(s => s.trim()).filter(s => s && s.length < 40))].slice(0, 400);
      let rows;
      if (docs.length) { const ph = docs.map(() => '?').join(','); rows = db.prepare(`SELECT * FROM changes WHERE doc IN (${ph}) OR (instr(doc, ':') > 0 AND substr(doc, instr(doc, ':') + 1) IN (${ph})) ORDER BY n DESC LIMIT ?`).all(...docs, ...docs, lim); }
      else rows = before > 0 ? q.listChangesB.all(before, lim) : q.listChanges.all(lim);
      return send(res, 200, { rows, seen, more: rows.length === lim });
    }
    if (req.method === 'POST' && p === '/api/changes/seen') { const b = await readBody(req, 1e4), n = Math.max(seen, +b.n || 0); q.setMeta.run(key, String(n)); return send(res, 200, { ok: true, seen: n }); }
  }
  if (p === '/api/labs' && req.method === 'GET') {
    const v = await labGet(url.searchParams.get('f') === '1');
    return v ? send(res, 200, { at: v.at, tried: v.tried || 0, src: v.src || [], L: v.L || [] }) : bad(res, 503, 'فهرست آزمایشگاه‌ها الان از سایت‌ها نیامد');
  }
  if (p === '/api/otp' || p === '/api/otp/test') {
    if (me.role !== 'admin') return bad(res, 403, 'فقط مدیر دسترسی دارد');
    if ((await OT.admin(req, res, p, me)) !== null) return;
  }
  if (p === '/api/egress-ip' && req.method === 'GET') {
    if (!hasPerm(me, 'ip')) return bad(res, 403, 'دسترسی «آی‌پی سرور» برای حساب شما فعال نیست');
    const f = url.searchParams.get('f') === '1', [e] = await Promise.all([egressIp(f), f || !tgnSt.at ? tgnOne() : null]);
    return send(res, 200, { ...e, tgn: tgnSt });
  }
  if (p.startsWith('/api/users') || p.startsWith('/api/backup')) {
    /* v123.2: پشتیبان (دیدن، ساختن، دانلود) با دسترسی bkp؛ کاربران، بارگذاری فایل و بازگردانی فقط مدیر */
    // v133.6 خواسته صاحب اپ، دانلود فوری داده‌ها با همان مجوز پشتیبان، بازگردانی همچنان فقط برای مدیر.
    const bkRead = (p === '/api/backup/data' && req.method === 'GET') || p === '/api/backups' || p === '/api/backup' || p === '/api/backup/full' || p === '/api/backup/saved' || p === '/api/backup/make' || p === '/api/backup/drop' || (/^\/api\/backups\/[^/]+$/.test(p) && req.method === 'GET');
    if (me.role !== 'admin' && !(bkRead && hasPerm(me, 'bkp'))) return bad(res, 403, bkRead ? 'دسترسی «پشتیبان‌ها» برای حساب شما فعال نیست' : 'فقط مدیر دسترسی دارد');
    if (p === '/api/backups' && req.method === 'GET') return send(res, 200, { ...diskInfo(), last: (q.getMeta.get('last_backup') || {}).v || null, lastDl: (q.getMeta.get('last_download') || {}).v || null,
      lastDataDl: q.getMeta.get('last_data_download')?.v || null, full: fullPub(),
      // v133.7 خواسته صاحب اپ، مسیر شخصی فقط برای همان مدیر، حتی همکار مجاز به پشتیبان آن را نمی‌بیند.
      dropbox: me.role === 'admin' ? cloudBackup.state(me.id, a.tokenHash) : undefined });
    // v134.6 خواسته صاحب اپ، وضعیت ارسال فایل عکس‌دار فقط برای مدیر همان اتصال
    if (p === '/api/backup/dropbox' && req.method === 'GET' && me.role === 'admin') return send(res, 200, cloudBackup.state(me.id, a.tokenHash));
    if (p === '/api/backup/dropbox' && req.method === 'POST' && me.role === 'admin') {
      return cloudBackup.handle(me.id, a.tokenHash, await readBody(req, 16384), res, send);
    }
    if (p === '/api/backup/data' && req.method === 'GET') return downloadDataBackup(res);
    if (p === '/api/backup/make' && req.method === 'POST') return send(res, 200, { full: fullStart(me.name) });
    if (p === '/api/backup/make' && req.method === 'GET') return send(res, 200, { full: fullPub() });
    if (p === '/api/backup/drop' && req.method === 'POST') { fullDrop(); return send(res, 200, { ok: true }); }
    if (p === '/api/backup/upload' && req.method === 'POST') {
      const id = String(url.searchParams.get('id') || ''); if (!UP_RE.test(id)) return bad(res, 400, 'درخواست نامعتبر');
      const part = upPath(id, '.part');
      if (url.searchParams.get('restore') === '1') {
        const result=await restoreUpload(id, me.name);
        PUSH.one(me,'other:edit');
        return send(res,200,{ok:true,...result});
      }
      if (url.searchParams.get('done') === '1') {
        if (!fs.existsSync(part)) return bad(res, 404, 'فایل کامل نرسید؛ دوباره انتخاب کنید');
        const js = upPath(id, '.json'); let bk;
        try { try { await bkUnz(part, js); } catch (e) { throw Object.assign(new Error('این فایل پشتیبان بده بستون نیست یا خراب است'), { code: 400 }); } bk = bkScan(js, null); }
        catch (e) { for (const f of [part, js]) try { fs.unlinkSync(f); } catch (_) { } throw e; }
        fs.renameSync(part, upPath(id, '.json.gz')); return send(res, 200, { ok: true, ...backupSummary(bk) });
      }
      // هر تکه با شماره‌اش؛ تکه اول فایل را از نو می‌سازد، بقیه به ترتیب اضافه می‌شوند
      const i = +url.searchParams.get('i'), off = +url.searchParams.get('off'); if (!Number.isInteger(i) || i < 0 || !Number.isInteger(off) || off < 0) return bad(res, 400, 'درخواست نامعتبر');
      const have = i === 0 ? 0 : (fs.existsSync(part) ? fs.statSync(part).size : -1);
      if (have !== off) return bad(res, 409, 'ترتیب بارگذاری به هم خورد؛ دوباره انتخاب کنید');
      const buf = await readRaw(req, 8 * 1048576);
      if (have + buf.length > 1024 * 1048576) return bad(res, 413, 'فایل خیلی بزرگ است');
      if (i === 0) fs.writeFileSync(part, buf); else fs.appendFileSync(part, buf);
      return send(res, 200, { ok: true, size: have + buf.length });
    }
    // گوشی بعد از ذخیره واقعی فایل خبر می‌دهد (دریافت فایل به‌تنهایی یعنی ذخیره شده نیست)
    if (p === '/api/backup/saved' && req.method === 'POST') {
      // v133.6 خواسته صاحب اپ، نسخهٔ بدون عکس یادآور دریافت پشتیبان کامل را عقب نیندازد.
      q.setMeta.run(url.searchParams.get('kind') === 'data' ? 'last_data_download' : 'last_download', now());
      return send(res, 200, { ok: true });
    }
    if (p === '/api/backups' && req.method === 'POST') { const f = makeBackup(true); return send(res, 200, { name: f, ...diskInfo() }); }
    const bm = p.match(/^\/api\/backups\/(motalla-\d{4}-\d{2}-\d{2}(?:-\d{4})?\.json\.gz)$/);
    if (bm && req.method === 'GET') {
      const f = path.join(BK_DIR, bm[1]); if (!fs.existsSync(f)) return bad(res, 404, 'پیدا نشد');
      res.writeHead(200, { 'Content-Type': 'application/gzip', 'Content-Disposition': 'attachment; filename="' + bm[1] + '"', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(res); return;
    }
    if (bm && req.method === 'POST' && url.searchParams.get('restore') === '1') { const n = restoreBackup(bm[1], me.name); PUSH.one(me,'other:edit'); return send(res, 200, { ok: true, changed: n }); }
    if (p === '/api/backup/full' && req.method === 'GET') {
      // نسخه کامل با عکس‌ها (فشرده) برای نگهداری بیرون از سرور
      /* v116.7: جریانی (stream) — قبلاً همه عکس‌ها یک‌جا در حافظه یک رشته می‌شد و همزمان فشرده می‌شد؛ با عکس‌های زیاد
         حافظه سرور تمام می‌شد و لیارا «خطای 502» می‌داد. حالا همان فایل (همان قالب JSON) تکه‌تکه ساخته و فشرده و فرستاده می‌شود */
      return backupFullStream(res);
    }
    if (p === '/api/backup' && req.method === 'GET') {
      const rows = q.allDocs.all().map(r => ({ coll: r.coll, id: r.id, data: JSON.parse(r.data), updated_at: r.updated_at, updated_by: r.updated_by }));
      return send(res, 200, { app: 'motalla', exported_at: now(), users: q.users.all().map(pubUser), docs: rows });
    }
    if (p === '/api/users' && req.method === 'GET') return send(res, 200, { managerRole: true, users: q.users.all().map(pubUser) });
    if (p === '/api/users' && req.method === 'POST') {
      const b = await readBody(req, 1e5), username = String(b.username || '').trim(), name = String(b.name || '').trim(), role = accountRole(b.role);
      if (!validUsername(username)) return bad(res, 400, 'نام کاربری باید ۳ تا ۳۲ حرف انگلیسی، عدد، نقطه یا خط تیره باشد');
      if (!name) return bad(res, 400, 'نام کامل را بنویسید');
      if (!validPass(b.password)) return bad(res, 400, 'رمز عبور باید حداقل ۸ کاراکتر باشد');
      if (q.userByName.get(username)) return bad(res, 409, 'این نام کاربری قبلاً ساخته شده است');
      const ph = OT.phN(b.phone); if (String(b.phone || '').trim() && !ph) return bad(res, 400, 'شماره موبایل درست نیست (مثل ۰۹۱۲۳۴۵۶۷۸۹)');
      if (b.otp && !ph) return bad(res, 400, 'برای ورود با کد پیامکی، شماره موبایل لازم است');
      const r = q.addUser.run(username, name.slice(0, 60), hashPass(b.password), role, now(), JSON.stringify(cleanPerms(b.perms) || DEF_STAFF));
      db.prepare('UPDATE users SET phone=?, otp=? WHERE id=?').run(ph || null, b.otp && ph ? 1 : 0, r.lastInsertRowid);
      PUSH.one(me,'user:add'); return send(res, 200, { user: pubUser(q.userById.get(r.lastInsertRowid)) });
    }
    const um = p.match(/^\/api\/users\/(\d+)$/);
    if (um) {
      const u = q.userById.get(+um[1]); if (!u) return bad(res, 404, 'کاربر پیدا نشد');
      const admins = db.prepare("SELECT COUNT(*) n FROM users WHERE role='admin' AND active=1").get().n;
      if (req.method === 'PATCH') {
        const b = await readBody(req, 1e5);
        if (b.username !== undefined) { const un = String(b.username).trim(); if (un !== u.username) { if (!validUsername(un)) return bad(res, 400, 'نام کاربری باید ۳ تا ۳۲ حرف انگلیسی، عدد، نقطه یا خط تیره باشد'); const ex = q.userByName.get(un); if (ex && ex.id !== u.id) return bad(res, 409, 'این نام کاربری قبلاً ساخته شده است'); db.prepare('UPDATE users SET username=? WHERE id=?').run(un, u.id); } }
        if (b.name !== undefined) { const n = String(b.name).trim(); if (!n) return bad(res, 400, 'نام خالی است'); db.prepare('UPDATE users SET name=? WHERE id=?').run(n.slice(0, 60), u.id); }
        if (b.role !== undefined) { const role = accountRole(b.role); if (u.role === 'admin' && role !== 'admin' && admins <= 1) return bad(res, 400, 'حداقل یک مدیر کل لازم است'); db.prepare('UPDATE users SET role=? WHERE id=?').run(role, u.id); }
        if (b.perms !== undefined) { const pp = cleanPerms(b.perms); if (pp) db.prepare('UPDATE users SET perms=? WHERE id=?').run(JSON.stringify(pp), u.id); }
        if (b.active !== undefined) { const act = b.active ? 1 : 0; if (!act && u.id === me.id) return bad(res, 400, 'نمی‌توانید حساب خودتان را غیرفعال کنید'); if (!act && u.role === 'admin' && admins <= 1) return bad(res, 400, 'حداقل یک مدیر کل فعال لازم است'); db.prepare('UPDATE users SET active=? WHERE id=?').run(act, u.id); if (!act) { q.delUserSessions.run(u.id); q.delUserBioKeys.run(u.id); } }
        if (b.phone !== undefined) { const ph = OT.phN(b.phone); if (String(b.phone || '').trim() && !ph) return bad(res, 400, 'شماره موبایل درست نیست (مثل ۰۹۱۲۳۴۵۶۷۸۹)'); if (!ph && (b.otp === undefined ? u.otp : b.otp)) return bad(res, 400, 'ورود با کد پیامکی روشن است؛ اول آن را خاموش کنید و بعد شماره را پاک کنید'); db.prepare('UPDATE users SET phone=? WHERE id=?').run(ph || null, u.id); }
        if (b.otp !== undefined) { const on = b.otp ? 1 : 0, ph = OT.phN((q.userById.get(u.id) || {}).phone); if (on && !ph) return bad(res, 400, 'برای ورود با کد پیامکی، شماره موبایل لازم است'); db.prepare('UPDATE users SET otp=? WHERE id=?').run(on, u.id);
          /* «دوباره با پیامک وارد شود»: نشست‌ها و اثر انگشت‌های قبلی این همکار باطل می‌شود */
          if (on && b.kick && u.id !== me.id) { q.delUserSessions.run(u.id); q.delUserBioKeys.run(u.id); } }
        if (b.password !== undefined) { if (!validPass(b.password)) return bad(res, 400, 'رمز عبور باید حداقل ۸ کاراکتر باشد'); db.prepare('UPDATE users SET pass=? WHERE id=?').run(hashPass(b.password), u.id); if (u.id !== me.id) { q.delUserSessions.run(u.id); q.delUserBioKeys.run(u.id); } }
        if (b.kick || !eq(u,q.userById.get(u.id))) PUSH.one(me,'user:edit');
        return send(res, 200, { user: pubUser(q.userById.get(u.id)) });
      }
      if (req.method === 'DELETE') {
        if (u.id === me.id) return bad(res, 400, 'نمی‌توانید حساب خودتان را حذف کنید');
        if (u.role === 'admin' && admins <= 1) return bad(res, 400, 'حداقل یک مدیر کل لازم است');
        db.prepare('DELETE FROM users WHERE id=?').run(u.id);
        PUSH.one(me,'user:del'); return send(res, 200, { ok: true });
      }
    }
  }
  return bad(res, 404, 'not found');
}

/* ---------- پشتیبان‌گیری خودکار ----------
   هر شب ساعت ۳ بامداد تهران یک نسخه فشرده از همه اطلاعات (بدون عکس‌ها) در data/backups ساخته می‌شود؛
   ۳۰ نسخه آخر نگه داشته می‌شود. فایل کامل با عکس‌ها جدا از این فهرست است. */
const BK_DIR = path.join(DATA_DIR, 'backups'), BK_KEEP = 30;
try { fs.mkdirSync(BK_DIR, { recursive: true }); } catch (e) { }
const tehranDay = (d = new Date()) => new Date(d.getTime() + 3.5 * 3600e3).toISOString().slice(0, 10);
function backupData(source = db) {
  return { app: 'motalla', kind: 'data', created_at: now(), ver: VER,
    users: source.prepare('SELECT id,username,name,pass,role,perms,active,created_at,last_login FROM users').all(),
    docs: source.prepare('SELECT coll,id,data,updated_at,updated_by FROM docs WHERE deleted=0').all().map(r => ({ ...r, data: JSON.parse(r.data) })) };
}
// v133.6 خواسته صاحب اپ، نسخهٔ تازه با قالب پشتیبان شبانه، بدون خواندن جدول عکس‌ها یا اشغال جای نسخه‌های سرور.
const gzipBackup = require('node:util').promisify(zlib.gzip);
// v133.7 خواسته صاحب اپ، یک قالب قابل بازگردانی برای دستگاه و دراپ‌باکس.
const cloudBackup = require('./dropbox')({ db, dir: DATA_DIR, snapshot: makeDataFile, snapshotFull: makeCloudFull });
// v134.6 خواسته صاحب اپ، تقویم فایل عکس‌دار جدا از چرخهٔ همیشگی پشتیبان داخلی
// v135.3 خواسته صاحب اپ، بررسی دقیق هر شب، مستقل از بررسی نیم‌ساعته برای تلاش دوباره
cloudBackup.scheduleDaily();
async function makeDataFile() {
  const snapshot = backupData();
  // بازگردانی اسناد به رمز نیاز ندارد. هش رمزها در خروجی سریع قرار نمی‌گیرد.
  for (const user of snapshot.users) delete user.pass;
  const stamp = new Date(Date.parse(snapshot.created_at) + 3.5 * 3600e3).toISOString().slice(0, 19).replace('T', '-').replaceAll(':', '');
  const bytes = await gzipBackup(JSON.stringify(snapshot), { level: zlib.constants.Z_BEST_SPEED });
  // v134.5 خواسته صاحب اپ، نام دراپ‌باکس از زمان ثبت‌شده در فایل ساخته شود.
  return { bytes, name: 'motalla-data-' + stamp + '.json.gz', createdAt: snapshot.created_at };
}
async function downloadDataBackup(res) {
  const { bytes: file, name } = await makeDataFile();
  if (res.destroyed) return;
  res.writeHead(200, {
    'Content-Type': 'application/gzip', 'Content-Length': file.length, 'Cache-Control': 'no-store',
    'Content-Disposition': 'attachment; filename="' + name + '"'
  });
  res.end(file);
}
/* v124.5: سر فایل کامل + عکس‌ها یکی‌یکی در یک gzip (هم برای فرستادن مستقیم و هم برای ساختن فایل روی دیسک) */
async function fullWrite(gz, st, onImg, cloudSource) {
  const put = t => new Promise(ok => { if (st.gone) return ok(); if (gz.write(t)) ok(); else gz.once('drain', ok); });
  // v134.6 خواسته صاحب اپ، همان قالب قابل بازگردانی، بدون رمز کاربران در نسخهٔ ابری
  const source = cloudSource || db, d = backupData(source); d.kind = 'full';
  if (cloudSource) {
    for (const user of d.users) delete user.pass;
    st.createdAt = d.created_at;
  }
  const head = JSON.stringify(d); await put(head.slice(0, -1) + ',"imgs":[');
  d.docs = null;
  const sel = source.prepare('SELECT k,data,updated_at FROM imgs WHERE k > ? ORDER BY k LIMIT 25');
  let last = '', first = true;
  for (;;) {
    if (st.gone) return false;
    const rows = sel.all(last); if (!rows.length) break;
    for (const r of rows) { await put((first ? '' : ',') + JSON.stringify({ k: r.k, data: r.data, updated_at: r.updated_at })); first = false; if (onImg) onImg(); if (st.gone) return false; }
    last = rows[rows.length - 1].k;
    await new Promise(r => setImmediate(r));
  }
  await put(']}'); return !st.gone;
}
// v134.6 خواسته صاحب اپ، عکس‌ها و اسناد از یک لحظه خوانده شوند. فایل موقت خصوصی
// مستقل از لینک دانلود است و پس از ارسال یا در شروع بعدی سرور پاک می‌شود.
for (const name of fs.readdirSync(BK_DIR)) {
  if (/^dbx-[a-f0-9]{32}\.tmp$/.test(name)) fs.rmSync(path.join(BK_DIR, name), { force: true });
}
async function makeCloudFull(job) {
  const { n, est } = fullEst(), disk = fs.statfsSync(DATA_DIR);
  if (disk.bavail * disk.bsize - est < 60 * 1048576) throw Object.assign(new Error(), {code:'ENOSPC'});
  const file = path.join(BK_DIR, 'dbx-' + crypto.randomBytes(16).toString('hex') + '.tmp');
  const source = new DatabaseSync(path.join(DATA_DIR, 'motalla.db'), { readOnly: true });
  const gz = zlib.createGzip({ level: zlib.constants.Z_BEST_SPEED }), st = {};
  const written = require('node:stream/promises').pipeline(gz, fs.createWriteStream(file, { flags: 'wx', mode: 0o600 }));
  try {
    source.exec('BEGIN');
    Object.assign(job, { phase: 'build', done: 0, total: n });
    await Promise.race([fullWrite(gz, st, () => { job.done++; }, source), written]);
    gz.end();
    await written;
    return { file, createdAt: st.createdAt, size: fs.statSync(file).size };
  } catch (e) {
    st.gone = true;
    gz.destroy();
    await written.catch(() => {});
    fs.rmSync(file, { force: true });
    throw e;
  } finally { source.close(); }
}
async function backupFullStream(res) {
  const gz = zlib.createGzip({ level: 6 }), st = { gone: false };
  res.on('close', () => { if (!res.writableFinished) { st.gone = true; gz.destroy(); } });
  res.writeHead(200, { 'Content-Type': 'application/gzip', 'Content-Disposition': 'attachment; filename="motalla-full-' + tehranDay() + '.json.gz"', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
  gz.pipe(res);
  try { if (await fullWrite(gz, st)) gz.end(); }
  catch (e) { console.error('full backup failed', e); st.gone = true; gz.destroy(); res.destroy(); }
}
/* v124.5 (صاحب اپ: «پشتیبان‌گیری هنوز انجام نمی‌شود» — دکمه روی «در حال آماده‌سازی» می‌ماند): فرستادن ۲۸۴ مگ در یک درخواست
   طولانی که همزمان ساخته می‌شود، از مسیر لیارا تا گوشی نمی‌رسید و گوشی هم کل فایل را در حافظه نگه می‌داشت.
   حالا فایل کامل اول روی دیسک سرور ساخته می‌شود (پیشرفتش در برنامه دیده می‌شود و با بستن برنامه هم ادامه دارد)، بعد مثل یک فایل عادی
   با حجم معلوم و امکان ادامه دانلود (Range) با یک لینک موقت دانلود می‌شود؛ خود Safari / مرورگر اندروید آن را مستقیم روی گوشی ذخیره می‌کند.
   فقط یک فایل در کار است؛ ۶ ساعت بعد یا با ساختن فایل تازه پاک می‌شود. */
let FULL = null;
const FULL_RE = /^full-[a-f0-9]{16}\.json\.gz(\.tmp)?$/;
function fullClean(keepId) { try { for (const f of fs.readdirSync(BK_DIR)) if (FULL_RE.test(f) && !(keepId && f.startsWith('full-' + keepId))) fs.unlinkSync(path.join(BK_DIR, f)); } catch (e) { } }
fullClean();
function fullEst() {
  const im = db.prepare('SELECT COUNT(*) n, COALESCE(SUM(LENGTH(data)),0) b FROM imgs').get(), dc = db.prepare('SELECT COALESCE(SUM(LENGTH(data)),0) b FROM docs WHERE deleted=0').get().b;
  return { n: im.n, est: Math.round(im.b * 0.78 + dc * 0.3) + 2e6 };
}
function fullPub() {
  const F = FULL; if (!F) return null;
  if (F.state === 'ready' && Date.now() > F.texp) { fullClean(); FULL = null; return null; }
  return { state: F.state, done: F.done, total: F.total, size: F.size, at: F.at, end: F.end || null, name: F.name, err: F.err || null, by: F.by, url: F.state === 'ready' ? '/api/backup/dl/' + F.tok : null, exp: F.texp ? new Date(F.texp).toISOString() : null, dl: F.dl || null };
}
function fullStart(byName) {
  if (FULL && FULL.state === 'build') return fullPub();
  fullClean(); FULL = null;
  const E = fullEst(); let free = 0; try { const s = fs.statfsSync(DATA_DIR); free = s.bavail * s.bsize; } catch (e) { }
  if (free && free - E.est < 60 * 1048576) throw Object.assign(new Error('فضای خالی دیسک سرور برای ساختن فایل کامل کافی نیست (حدود ' + Math.ceil(E.est / 1048576) + ' مگ لازم است). اول عکس‌ها را کوچک کنید یا دیسک را بزرگ‌تر کنید'), { code: 507 });
  const id = crypto.randomBytes(8).toString('hex'), file = path.join(BK_DIR, 'full-' + id + '.json.gz');
  const F = FULL = { id, state: 'build', done: 0, total: E.n, size: 0, at: now(), name: 'motalla-full-' + tehranDay() + '.json.gz', file, by: byName, st: { gone: false } };
  (async () => {
    const gz = zlib.createGzip({ level: 6 }), ws = fs.createWriteStream(file + '.tmp');
    const fin = new Promise((ok, no) => { ws.on('finish', ok); ws.on('error', no); gz.on('error', no); });
    gz.pipe(ws);
    try {
      const ok = await Promise.race([fullWrite(gz, F.st, () => { F.done++; }), fin.then(() => false)]);
      if (!ok) throw new Error('stopped');
      gz.end(); await fin;
      fs.renameSync(file + '.tmp', file); F.size = fs.statSync(file).size;
      F.tok = crypto.randomBytes(18).toString('hex'); F.texp = Date.now() + 6 * 3600e3; F.end = now(); F.state = 'ready';
      console.log('full backup ready', F.size, 'bytes', F.done, 'imgs');
    } catch (e) {
      F.st.gone = true; F.state = 'err'; F.err = /ENOSPC/.test(String((e && e.code) || e)) ? 'دیسک سرور پر شد؛ فایل ساخته نشد' : 'ساخت فایل کامل انجام نشد';
      try { gz.destroy(); ws.destroy(); } catch (_) { } try { fs.unlinkSync(file + '.tmp'); } catch (_) { }
      console.error('full backup build failed', e);
    }
  })();
  return fullPub();
}
function fullDrop() { if (FULL && FULL.st) FULL.st.gone = true; FULL = null; setTimeout(() => fullClean(), 300); }
/* دانلود فایل ساخته‌شده با لینک موقت (بدون سرتیتر ورود: Safari و مرورگر اندروید خودشان دانلود می‌کنند)؛ Range = ادامه دانلود قطع‌شده */
function fullDl(req, res, tok) {
  const F = FULL, gone = () => { res.writeHead(410, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); res.end('این لینک دیگر معتبر نیست؛ در برنامه، صفحه «پشتیبان‌ها»، دوباره «دانلود کامل» را بزنید.'); };
  if (!F || F.state !== 'ready' || !F.tok || F.tok.length !== tok.length || !crypto.timingSafeEqual(Buffer.from(F.tok), Buffer.from(tok)) || Date.now() > F.texp) return gone();
  let st = null; try { st = fs.statSync(F.file); } catch (e) { } if (!st) return gone();
  const size = st.size; let a = 0, b = size - 1, code = 200;
  const rg = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
  if (rg && (rg[1] !== '' || rg[2] !== '')) {
    if (rg[1] === '') a = Math.max(0, size - +rg[2]); else { a = +rg[1]; if (rg[2] !== '') b = Math.min(size - 1, +rg[2]); }
    if (a > b || a >= size) { res.writeHead(416, { 'Content-Range': 'bytes */' + size }); res.end(); return; }
    code = 206;
  }
  const h = { 'Content-Type': 'application/gzip', 'Content-Disposition': 'attachment; filename="' + F.name + '"', 'Content-Length': b - a + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' };
  if (code === 206) h['Content-Range'] = 'bytes ' + a + '-' + b + '/' + size;
  res.writeHead(code, h); if (req.method === 'HEAD') { res.end(); return; }
  const rs = fs.createReadStream(F.file, { start: a, end: b }); rs.on('error', () => res.destroy()); rs.pipe(res);
  res.on('finish', () => { if (b === size - 1) { F.dl = now(); q.setMeta.run('last_download', F.dl); } });
}
function listBackups() {
  try { return fs.readdirSync(BK_DIR).filter(f => /^motalla-\d{4}-\d{2}-\d{2}(?:-\d{4})?\.json\.gz$/.test(f)).sort().reverse().map(f => { const st = fs.statSync(path.join(BK_DIR, f)); return { name: f, day: f.slice(8, 18), size: st.size, at: st.mtime.toISOString() }; }); } catch (e) { return []; }
}
function makeBackup(force) {
  // نسخه شبانه: motalla-روز ؛ نسخه دستی یا قبل از بازگردانی: motalla-روز-ساعت (روی نسخه شبانه نمی‌نویسد)
  const t = new Date(Date.now() + 3.5 * 3600e3).toISOString(), day = t.slice(0, 10), f = path.join(BK_DIR, 'motalla-' + day + (force ? '-' + t.slice(11, 13) + t.slice(14, 16) : '') + '.json.gz');
  if (!force && fs.existsSync(f)) return null;
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(backupData())), { level: 9 });
  fs.writeFileSync(f + '.tmp', gz); fs.renameSync(f + '.tmp', f);
  listBackups().slice(BK_KEEP).forEach(b => { try { fs.unlinkSync(path.join(BK_DIR, b.name)); } catch (e) { } });
  q.setMeta.run('last_backup', now());
  console.log('backup saved', path.basename(f), gz.length, 'bytes');
  return path.basename(f);
}
function diskInfo() {
  let total = 0, free = 0; try { const st = fs.statfsSync(DATA_DIR); total = st.blocks * st.bsize; free = st.bavail * st.bsize; } catch (e) { }
  const sz = f => { try { return fs.statSync(f).size; } catch (e) { return 0; } };
  const dbSize = sz(path.join(DATA_DIR, 'motalla.db')) + sz(path.join(DATA_DIR, 'motalla.db-wal'));
  // v133.6 خواسته صاحب اپ، حجم عکس‌ها از اندازهٔ ذخیره‌شده خوانده شود تا صفحه بدون پیمایش متن عکس‌ها باز شود.
  const imgs = db.prepare("SELECT COALESCE(SUM(k NOT LIKE '%.t'),0) n, COALESCE(SUM(octet_length(data)),0) b FROM imgs").get();
  const bks = listBackups(), old = db.prepare('SELECT COUNT(*) n, COALESCE(SUM(octet_length(data)),0) b FROM imgs_old').get();
  /* v124.5: جای فضا دقیق‌تر: نسخه‌های قبلی عکس‌های عوض‌شده (۹۰ روز)، فضای خالی داخل پایگاه داده (بعد از پاک شدن/کوچک شدن عکس‌ها دوباره برای عکس تازه استفاده می‌شود)، فایل کامل آماده دانلود */
  let fp = 0; try { fp = db.prepare('PRAGMA freelist_count').get().freelist_count * db.prepare('PRAGMA page_size').get().page_size; } catch (e) { }
  let fullSize = 0; try { if (FULL && FULL.file) fullSize = sz(FULL.file) || sz(FULL.file + '.tmp'); } catch (e) { }
  return { total, free, dbSize, imgCount: imgs.n, imgBytes: imgs.b, oldImgCount: old.n, oldImgBytes: old.b, dbFree: fp, fullSize, backups: bks, backupsSize: bks.reduce((a, b) => a + b.size, 0) };
}
// هر ۳۰ دقیقه: اگر ساعت تهران از ۳ گذشته و نسخه امروز ساخته نشده، بساز (بعد از هر راه‌اندازی هم بررسی می‌شود)
function backupTick() {
  // v133.7 خواسته صاحب اپ، ارسال شبانهٔ اختیاری مستقل از پشتیبان محلی، حتی وقتی گوشی خاموش است.
  cloudBackup.tick().catch(() => console.error('Dropbox backup check failed'));
  cleanUploads(); try { fullPub(); } catch (e) { } /* v124.5: فایل کامل منقضی‌شده جای دیسک نگیرد */ try { const h = new Date(Date.now() + 3.5 * 3600e3).getUTCHours(); if (h >= 3 || !listBackups().length) makeBackup(false); } catch (e) { console.error('backup failed', e); } }
setTimeout(backupTick, 60e3).unref(); setInterval(backupTick, 30 * 60e3).unref();
/* بازگردانی: اسناد به وضعیت نسخه پشتیبان برمی‌گردند (کاربران و عکس‌ها دست نمی‌خورند)؛ همه گوشی‌ها با همگام‌سازی بعدی به‌روز می‌شوند */
function restoreBackup(name, byName) {
  const f = path.join(BK_DIR, path.basename(name)); if (!/^motalla-\d{4}-\d{2}-\d{2}(?:-\d{4})?\.json\.gz$/.test(path.basename(name)) || !fs.existsSync(f)) throw Object.assign(new Error('نسخه پشتیبان پیدا نشد'), { code: 404 });
  return restoreDocs(JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8')), byName);
}
/* تاریخچه (audit) فقط افزودنی است: ردیف‌های فعلی تاریخچه با بازگردانی پاک یا عوض نمی‌شوند، فقط ردیف‌های جاافتاده اضافه می‌شوند */
function restoreDocs(bk, byName, extra) {
  makeBackup(true);   // قبل از بازگردانی، از وضعیت فعلی هم نسخه بگیر
  const want = new Map(bk.docs.map(d => [d.coll + '\u0000' + d.id, d])); let n = 0;
  tx(() => {
    for (const r of db.prepare('SELECT coll,id,data FROM docs WHERE deleted=0').all()) {
      const k = r.coll + '\u0000' + r.id, b = want.get(k);
      if (r.coll === 'audit') { want.delete(k); continue; }
      if (!b) { q.putDoc.run(r.coll, r.id, null, 1, nextVer(), now(), byName); n++; }
      else if (JSON.stringify(b.data) !== r.data) { q.putDoc.run(r.coll, r.id, JSON.stringify(b.data), 0, nextVer(), now(), byName); n++; }
      want.delete(k);
    }
    for (const b of want.values()) { if (!COLLS.has(b.coll)) continue; q.putDoc.run(b.coll, String(b.id), JSON.stringify(b.data), 0, nextVer(), now(), byName); n++; }
    if (extra) extra();
  });
  return n;
}
/* فایل پشتیبان بارگذاری‌شده از گوشی مدیر: تکه‌تکه می‌رسد، بررسی می‌شود، بعد با تأیید بازگردانی می‌شود */
const UP_RE = /^[a-f0-9]{16}$/, upPath = (id, ext) => path.join(BK_DIR, 'up-' + id + ext);
/* v116.7: فایل کامل (با عکس‌ها) دیگر یک‌جا در حافظه باز نمی‌شود: اول روی دیسک از حالت فشرده درمی‌آید (bkUnz، جریانی)، بعد bkScan آن را
   تکه‌تکه (۱ مگ) می‌خواند: سر فایل (users/docs، همه کلیدهای پیش از «imgs» در سطح اول) یک JSON عادی می‌شود و عکس‌های آرایه «imgs» یکی‌یکی
   به onImg داده می‌شوند. کلید «imgs» داخل خود اسناد (رسیدهای واریزی) با عمق تشخیص داده می‌شود، نه با جستجوی متن */
async function bkUnz(gz, out) {
  await require('stream/promises').pipeline(fs.createReadStream(gz), zlib.createGunzip(), fs.createWriteStream(out));
}
function bkScan(file, onImg, headOnly) {
  const bad = () => Object.assign(new Error('این فایل پشتیبان بده بستون نیست یا خراب است'), { code: 400 });
  const fd = fs.openSync(file, 'r'), B = Buffer.allocUnsafe(1048576), dec = new (require('string_decoder').StringDecoder)('utf8');
  let depth = 0, inStr = false, esc = false, key = null, isImgsKey = false, mode = 0; // mode 0 سر فایل، 1 داخل آرایه عکس‌ها، 2 تمام
  const head = []; let headLen = 0, cut = -1, obj = null, imgN = 0;
  try {
    outer: for (;;) {
      const n = fs.readSync(fd, B, 0, B.length, null), t = n ? dec.write(B.subarray(0, n)) : dec.end(); if (!n && !t) break;
      let ks = 0, os = 0, hs = 0;
      for (let i = 0; i < t.length; i++) {
        const ch = t.charCodeAt(i);
        if (inStr) { if (esc) esc = false; else if (ch === 92) esc = true; else if (ch === 34) { inStr = false; if (key !== null) key += t.slice(ks, i); } continue; }
        if (ch === 34) { inStr = true; key = mode === 0 && depth === 1 ? '' : null; ks = i + 1; continue; }
        if (mode === 0 && depth === 1) {
          if (ch === 58) { isImgsKey = key === 'imgs'; key = null; continue; }
          if (ch === 44) { cut = headLen + (i - hs); isImgsKey = false; continue; }
        }
        if (ch === 123 || ch === 91) {
          depth++;
          if (mode === 0 && depth === 2 && ch === 91 && isImgsKey) { head.push(t.slice(hs, i)); headLen += i - hs; mode = 1; if (headOnly) break outer; continue; }
          if (mode === 1 && depth === 3 && ch === 123) { obj = []; os = i; }
          continue;
        }
        if (ch === 125 || ch === 93) {
          if (mode === 1 && depth === 3 && ch === 125 && obj) { obj.push(t.slice(os, i + 1)); imgN++; if (onImg) { let o; try { o = JSON.parse(obj.join('')); } catch (e) { throw bad(); } onImg(o); } obj = null; }
          else if (mode === 1 && depth === 2 && ch === 93) mode = 2;
          depth--;
        }
      }
      if (mode === 0) { head.push(t.slice(hs)); headLen += t.length - hs; }
      else if (obj) obj.push(t.slice(os));
      if (inStr && key !== null) key += t.slice(ks);
    }
  } finally { fs.closeSync(fd); }
  let txt = head.join(''); if (mode > 0) { if (cut < 0) throw bad(); txt = txt.slice(0, cut) + '}'; }
  let bk; try { bk = JSON.parse(txt); } catch (e) { throw bad(); }
  if (!bk || bk.app !== 'motalla' || !Array.isArray(bk.docs)) throw Object.assign(new Error('این فایل پشتیبان بده بستون نیست'), { code: 400 });
  bk.imgN = imgN; return bk;
}
function backupSummary(bk) {
  const c = k => bk.docs.filter(d => d.coll === k).length;
  return { created_at: bk.created_at || null, kind: bk.kind || 'data', docs: bk.docs.length, entries: c('entries'), batches: c('batches'), custs: bk.docs.filter(d => d.coll === 'custs' && !(d.data && d.data.sys)).length, imgs: Array.isArray(bk.imgs) ? bk.imgs.length : (bk.imgN || 0) };
}
async function restoreUpload(id, byName) {
  const f = upPath(id, '.json.gz'), js = upPath(id, '.json'); if (!fs.existsSync(f)) throw Object.assign(new Error('فایل بارگذاری‌شده پیدا نشد؛ دوباره انتخاب کنید'), { code: 404 });
  if (!fs.existsSync(js)) await bkUnz(f, js);
  const bk = bkScan(js, null, true), at = now(); let img = 0;
  const n = restoreDocs(bk, byName, () => {
    // عکس‌ها: عکس‌های فایل برمی‌گردند، عکس‌های فعلی پاک نمی‌شوند، و نسخه فعلی هر عکسِ عوض‌شده ۹۰ روز در imgs_old می‌ماند (یکی‌یکی از فایل خوانده می‌شوند)
    bkScan(js, im => {
      if (!im || typeof im.k !== 'string' || typeof im.data !== 'string') return;
      const cur = q.getImg.get(im.k); if (cur && cur.data === im.data) return;
      if (cur) q.keepOldImg.run(at, byName, im.k);
      q.putImg.run(im.k, im.data, im.updated_at || at); img++;
    });
    const aid = Date.now();
    q.putDoc.run('audit', String(aid), JSON.stringify({ id: aid, type: 'restore', user: byName, ts: at, summary: 'بازگردانی از فایل پشتیبان', detail: 'فایل ' + (bk.created_at ? 'ساخته‌شده ' + bk.created_at.slice(0, 16).replace('T', ' ') : 'بدون تاریخ') + ' · ' + bk.docs.length + ' سند' }), 0, nextVer(), at, byName);
  });
  for (const x of [f, js]) try { fs.unlinkSync(x); } catch (e) { }
  return { changed: n, imgs: img };
}
function cleanUploads() { try { for (const f of fs.readdirSync(BK_DIR)) if (/^up-/.test(f) && Date.now() - fs.statSync(path.join(BK_DIR, f)).mtimeMs > 3 * 3600e3) fs.unlinkSync(path.join(BK_DIR, f)); } catch (e) { } }

const server = http.createServer((req, res) => {
  handle(req, res).catch(e => { const code = e && e.code >= 400 && e.code < 600 ? e.code : 500; if (code === 500) console.error(e); try { bad(res, code, code === 413 ? 'حجم درخواست زیاد است' : code === 400 ? 'درخواست نامعتبر' : 'خطای سرور'); } catch (_) { } });
});
setInterval(() => { try { q.purgeSessions.run(now()); q.purgeOldImgs.run(new Date(Date.now() - 90 * 864e5).toISOString()); q.purgeOldDocs.run(new Date(Date.now() - 90 * 864e5).toISOString()); } catch (e) { } }, 6 * 3600e3).unref();
try { fs.watch(path.join(ROOT, 'index.html'), () => setTimeout(appVersion, 200)).unref(); } catch (e) { }
if (require.main === module) server.listen(PORT, process.env.HOST || '0.0.0.0', () => console.log('motalla server on :' + PORT + ' data=' + DATA_DIR + ' app=' + APP_VER));
module.exports = { server, merge3, goldParse, tgnParse, tgnTime, labParse, labMerge, db, smsFake: OT.FAKE };
