'use strict';
// v133.7 خواسته صاحب اپ، مسیر دائمی پشتیبان بدون عکس در دراپ‌باکس خود مدیر.
// ورود PKCE بدون رمز برنامه. هیچ رمز، توکن یا مسیر شخصی وارد اسناد و فایل پشتیبان نمی‌شود.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const hash = data => crypto.createHash('sha256').update(data).digest();
const nonce = () => crypto.randomBytes(32).toString('base64url');
// v134.6 خواسته صاحب اپ، بامداد جمعه ۰۰:۰۵ به وقت تهران، مستقل از پشتیبان هر شب.
const iranOffset = 3.5 * 3600e3;
// v135.3 خواسته صاحب اپ، روزانه و جمعه هر دو ساعت ۰۰:۰۵ تهران
function nextNight(date) {
  const d = new Date(date.getTime() + iranOffset);
  d.setUTCHours(0, 5, 0, 0);
  const next = d.getTime() - iranOffset;
  return next > date.getTime() ? next : next + 86400000;
}
function nextFriday(date) {
  const d = new Date(date.getTime() + iranOffset);
  d.setUTCDate(d.getUTCDate() + (5 - d.getUTCDay() + 7) % 7);
  d.setUTCHours(0, 5, 0, 0);
  const next = d.getTime() - iranOffset;
  return next > date.getTime() ? next : next + 7 * 86400000;
}
const scopes = 'account_info.read files.metadata.read files.content.write';
const api = 'https://api.dropboxapi.com';
// v134.0 خواسته صاحب اپ، بازگشت مستقیم به مطلا بدون وارد کردن کد روی گوشی.
// دامنهٔ ثبت‌شده ثابت است تا از Host، پارامتر درخواست یا لینک پیش‌نمایش گرفته نشود.
const callbackPath='/api/backup/dropbox/return';
const callback='https://talayemotalla.ir'+callbackPath;
// v134.5 خواسته صاحب اپ، نام کوتاه با تاریخ شمسی و زمان تهران در ابتدای نام فایل دراپ‌باکس
const backupClock = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
  timeZone:'Asia/Tehran', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
});
function backupStamp(createdAt) {
  const parts = backupClock.formatToParts(new Date(createdAt));
  const {year,month,day,hour,minute,second} = Object.fromEntries(parts.map(p=>[p.type,p.value]));
  return [year,month,day].join('-') + '_' + [hour,minute,second].join('-');
}
class DropboxError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}
const issue = (message, status = 400) => new DropboxError(message, status);
const loginAgain = 'اتصال دراپ‌باکس معتبر نیست. اتصال را قطع کنید و دوباره وارد شوید.';
const safeError = e => e instanceof DropboxError ? e.message : 'ارتباط با دراپ‌باکس برقرار نشد. دوباره تلاش کنید.';

// v134.4 خواسته صاحب اپ، مجوزهای اعطاشده با تیک‌های پنل برنامه یکسان فرض نشوند.
const requiredScopes=scopes.split(' ');
function missingScope(scope,stage) {
  const reason=scope==='files.content.write'?'ذخیرهٔ پشتیبان':scope==='files.metadata.read'?'دیدن پوشه‌ها':'بررسی حساب';
  return issue('هنگام '+stage+'، دراپ‌باکس مجوز '+reason+' ('+scope+') را نداد. دسترسی را دوباره تأیید کن.',409);
}
function checkGrant(t,stage) {
  // اگر پاسخ OAuth فهرست را ندهد، نتیجهٔ خود عملیات ملاک است.
  if(typeof t.scope!=='string')return;
  const granted=new Set(t.scope.trim().split(/\s+/));
  const missing=requiredScopes.find(s=>!granted.has(s));
  if(missing)throw missingScope(missing,stage);
}

function folder(raw) {
  if (typeof raw !== 'string' || !raw.trim()) throw issue('مسیر پوشه را وارد کنید.');
  const p = raw.trim().replace(/^\/|\/$/g, '');
  if (!p && raw.trim() === '/') return '';
  const parts = p.split('/');
  if (p.length > 1500 || parts.length > 40 || parts.some(s => !s || s.length > 255 || s.trim() !== s ||
      /[\x00-\x1f\x7f\\:*?"<>|\u202a-\u202e\u2066-\u2069]|\.$/.test(s))) {
    throw issue('مسیر معتبر نیست. نام پوشه‌ها را با / جدا کنید.');
  }
  return '/' + p;
}
function contentHash(bytes) {
  const blocks = crypto.createHash('sha256'), block = 4 * 1024 * 1024;
  for (let i = 0; i < bytes.length; i += block) blocks.update(hash(bytes.subarray(i, i + block)));
  return blocks.digest('hex');
}
// v134.1 خواسته صاحب اپ، تفکیک خطای مجوز و مسیر. متن دریافتی ممکن است محرمانه باشد.
async function request(url, headers, body, allowMissing = false) {
  const stage = url.endsWith('/oauth2/token') ? (body.get('grant_type') === 'refresh_token' ? 'تمدید دسترسی' : 'ورود') :
    url.endsWith('/files/create_folder_v2') ? 'ساخت پوشه' : url.endsWith('/files/get_metadata') ? 'بررسی مسیر' :
    url.includes('/files/list_folder') ? 'دریافت پوشه‌ها' : url.includes('/files/upload') ? 'ارسال پشتیبان' : 'بررسی حساب';
  let r, raw;
  try {
    r = await fetch(url, { method: 'POST', headers, body, redirect: 'error', signal: AbortSignal.timeout(Buffer.isBuffer(body) ? 120000 : 20000) });
    raw = await r.text();
  } catch {
    throw issue('ارتباط سرور با دراپ‌باکس هنگام ' + stage + ' قطع شد. دوباره تلاش کنید.',502);
  }
  let result;
  try { result = JSON.parse(raw); } catch { /* پاسخ‌های متنی خطای ۴۰۰ */ }
  if (r.ok && (result || url.endsWith('/auth/token/revoke') || url.endsWith('/upload_session/append_v2'))) return result;
  const detail = raw.toLowerCase();
  if (allowMissing && r.status === 409 && (detail.includes('path/not_found') || result?.error?.path?.['.tag']==='not_found')) return null;
  if (/missing_scope|required[ _]scope|permission for this endpoint|does not have.*scope/.test(detail)) {
    const needed=result?.error?.required_scope || result?.error?.missing_scope?.required_scope;
    const scope=requiredScopes.includes(needed)?needed:requiredScopes.find(s=>detail.includes(s));
    if(scope)throw missingScope(scope,stage);
    throw issue('دراپ‌باکس هنگام '+stage+' دسترسی نداد. دسترسی را دوباره تأیید کن.',409);
  }
  // v134.3 خواسته صاحب اپ، در صورت غیرفعال بودن برنامه، تغییر روش ورود کمکی نمی‌کند.
  if (/app is (currently )?disabled|disabled_app|app_disabled/.test(detail))
    throw issue('برنامه در دراپ‌باکس غیرفعال است. برای اتصال، شناسهٔ برنامهٔ فعال را وارد کنید.',409);
  if (detail.includes('invalid_client')) throw issue('شناسهٔ برنامهٔ دراپ‌باکس معتبر نیست. App key را بررسی کنید.',409);
  if (r.status === 401 || detail.includes('invalid_grant')) throw issue(loginAgain, 409);
  if (detail.includes('malformed_path')) throw issue('نام یا مسیر پوشه معتبر نیست. پوشهٔ دیگری انتخاب کنید.',400);
  if (detail.includes('path/conflict')) {
    const e=issue('این نام در دراپ‌باکس وجود دارد. فهرست را تازه کنید یا نام دیگری بدهید.',409);
    e.folderConflict=detail.includes('path/conflict/folder') || result?.error?.path?.conflict?.['.tag']==='folder';
    e.fileConflict=/path\/conflict\/file\b/.test(detail) || result?.error?.path?.conflict?.['.tag']==='file';
    throw e;
  }
  // v134.6 خواسته صاحب اپ، اگر پاسخ تکهٔ پذیرفته‌شده نرسید، با فاصلهٔ تأییدشدهٔ دراپ‌باکس ادامه بده.
  if (r.status === 409 && result?.error?.['.tag'] === 'incorrect_offset') {
    const e = issue('ترتیب ارسال فایل کامل به هم خورد. دوباره تلاش کنید.',409);
    e.offset = result.error.correct_offset;
    throw e;
  }
  if (r.status === 403 || detail.includes('scope')) throw issue('دسترسی لازم در دراپ‌باکس فعال نیست. مجوزهای برنامه را بررسی کنید.', 409);
  if (r.status === 507 || detail.includes('insufficient_space')) throw issue('فضای دراپ‌باکس کافی نیست.', 409);
  if (r.status === 409) throw issue('پوشه در دسترس نیست یا اجازهٔ نوشتن ندارید. مسیر را بررسی کنید.', 409);
  if (r.status === 429) throw issue('دراپ‌باکس موقتاً شلوغ است. کمی بعد تلاش کنید.', 429);
  throw issue('خطا هنگام '+stage+' در دراپ‌باکس (HTTP '+r.status+'). '+(r.status>=500?'کمی بعد تلاش کنید.':'مجوز اتصال را بررسی کنید.'), 502);
}
const token = params => request(api + '/oauth2/token', { 'Content-Type': 'application/x-www-form-urlencoded' }, new URLSearchParams(params));
const rpc = (access, method, params) => request(api + '/2/' + method, { Authorization: 'Bearer ' + access,
  'Content-Type': 'application/json' }, JSON.stringify(params), method === 'files/get_metadata');
// v134.1 خواسته صاحب اپ، ساخت مسیر پیشنهادی از ریشه به ترتیب، حتی اگر پوشهٔ بالایی هنوز نیست.
async function ensureFolder(access, dest) {
  if (!dest) return '';
  let current='',info;
  for (const part of dest.slice(1).split('/')) {
    current+='/'+part;
    try {
      info=(await rpc(access,'files/create_folder_v2',{path:current,autorename:false})).metadata;
    } catch (e) {
      if (!e.folderConflict) throw e;
      info=await rpc(access,'files/get_metadata',{path:current});
      if (info?.['.tag'] !== 'folder') throw issue('این مسیر پوشه نیست.');
    }
    // create_folder_v2 فقط FolderMetadata می‌دهد و برچسب نوع الزامی ندارد.
    if (!info?.id || (info['.tag'] && info['.tag']!=='folder')) throw issue('ساخت پوشه تأیید نشد.',502);
  }
  return info.id;
}
// v134.6 خواسته صاحب اپ، مسیر و سیاست جلوگیری از بازنویسی برای هر دو نوع فایل یکی است.
const commitTo = path => ({ path, mode: 'add', autorename: false, strict_conflict: true, mute: true });
function contentRequest(access, method, params, bytes) {
  // هدر دراپ‌باکس باید فقط ASCII باشد، از جمله برای پوشه‌های فارسی.
  const arg = JSON.stringify(params)
    .replace(/[^\x20-\x7e]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  return request('https://content.dropboxapi.com/2/files/' + method, {
    Authorization: 'Bearer ' + access, 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': arg
  }, bytes);
}
function verifyUpload(r, size, digest) {
  if (r?.size !== size || r.content_hash !== digest) throw issue('صحت فایل در دراپ‌باکس تأیید نشد. دوباره تلاش کنید.', 502);
}
async function upload(access, dest, bytes) {
  if (bytes.length > 150000000) throw issue('حجم این نسخه بیش از حد مجاز دراپ‌باکس است. دانلود روی دستگاه را بزنید.');
  verifyUpload(await contentRequest(access, 'upload', commitTo(dest), bytes), bytes.length, contentHash(bytes));
}
// v134.6 خواسته صاحب اپ، فایل عکس‌دار بزرگ‌تر از سقف ۱۵۰ مگ، در تکه‌های ۴ مگی
// مستقیم از سرور ارسال می‌شود. دراپ‌باکس پس از تأیید همهٔ تکه‌ها یک فایل می‌سازد.
async function uploadFull(access, dest, { file, size }, job, guard, checkFolder) {
  const send = (method, params, bytes = Buffer.alloc(0)) => {
    guard();
    return contentRequest(access, 'upload_session/' + method, params, bytes);
  };
  const { session_id } = await send('start', { close: false });
  if (!session_id) throw issue('شروع ارسال فایل کامل تأیید نشد.',502);
  const cursor = { session_id, offset: 0 }, blocks = crypto.createHash('sha256');
  Object.assign(job, { phase: 'upload', done: 0, total: size });
  const reader = await fs.promises.open(file, 'r');
  try {
    const buf = Buffer.alloc(4 * 1024 * 1024);
    while (cursor.offset < size) {
      const length = Math.min(buf.length, size - cursor.offset);
      let n = 0;
      while (n < length) {
        const { bytesRead } = await reader.read(buf, n, length - n, cursor.offset + n);
        if (!bytesRead) throw issue('فایل کامل ناقص است. دوباره ذخیره کنید.',502);
        n += bytesRead;
      }
      const chunk = buf.subarray(0, length);
      blocks.update(hash(chunk));
      for (let attempt = 0; ; attempt++) {
        try {
          await send('append_v2', { cursor, close: false }, chunk);
          break;
        } catch (e) {
          if (attempt && e.offset === cursor.offset + length) break;
          if (attempt >= 2 || ![429,502].includes(e.status)) throw e;
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
        }
      }
      cursor.offset += length;
      job.done = cursor.offset;
    }
  } finally { await reader.close(); }
  job.phase = 'verify';
  await checkFolder();
  const r = await send('finish', { cursor, commit: commitTo(dest) });
  verifyUpload(r, size, blocks.digest('hex'));
}
module.exports = function createDropbox({ db, dir, snapshot, snapshotFull, appKey = process.env.DROPBOX_APP_KEY || '' }) {
  // v133.7 کلید روی دیسک پایدار و بیرون از پایگاه داده و پشتیبان‌ها، توکن رمز شده در meta.
  const file = path.join(dir, '.dropbox-key');
  const get = db.prepare('SELECT v FROM meta WHERE k=?'), set = db.prepare('INSERT OR REPLACE INTO meta(k,v) VALUES(?,?)');
  const del = db.prepare('DELETE FROM meta WHERE k=?'), key = id => 'dropbox_' + id;
  const admins = db.prepare("SELECT id FROM users WHERE active=1 AND role='admin'");
  const permitted = db.prepare("SELECT id FROM users WHERE id=? AND active=1 AND role='admin'");
  function encrypt(id, value) {
    if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(32), { flag: 'wx', mode: 0o600 });
    const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', fs.readFileSync(file), iv);
    c.setAAD(Buffer.from(key(id)));
    return Buffer.concat([iv, c.update(value, 'utf8'), c.final(), c.getAuthTag()]).toString('base64');
  }
  function decrypt(id, encrypted) {
    try {
      const b = Buffer.from(encrypted, 'base64'), c = crypto.createDecipheriv('aes-256-gcm', fs.readFileSync(file), b.subarray(0, 12));
      c.setAAD(Buffer.from(key(id))); c.setAuthTag(b.subarray(-16));
      return Buffer.concat([c.update(b.subarray(12, -16)), c.final()]).toString('utf8');
    } catch { throw issue(loginAgain, 409); }
  }
  const read = id => JSON.parse(get.get(key(id))?.v || 'null');
  const save = (id, config) => set.run(key(id), JSON.stringify(config));
  const pending = new Map(), busy = new Set(), fullJobs = new Map();
  // v134.6 خواسته صاحب اپ، فقط مسیر قبلیِ یکتایی که ذخیرهٔ موفق داشته است.
  // اگر چند مسیر وجود دارد مدیر در همان انتخابگر پوشه زمان‌بندی را روشن می‌کند.
  const existing = admins.all().map(({id}) => ({ id, c:read(id) })).filter(({c})=>c?.path);
  for (const {id,c} of existing) {
    if (c.weekly !== undefined) continue;
    c.weekly = existing.length === 1 && !!c.last;
    if (c.weekly) c.nextFull = nextFriday(new Date());
    save(id,c);
  }
  // v134.0 ورود به یک نشست مدیر وابسته است. تب خارجی فقط پاسخ یک‌بارمصرف را پس می‌دهد.
  const keyName=id=>'dbx_client_'+id;
  // v134.3 خواسته صاحب اپ، روش ورود موفق هر مدیر در اتصال بعدی هم در دسترس باشد.
  const manualName=id=>'dbx_manual_'+id;
  const configured=id=>appKey.trim() || get.get(keyName(id))?.v || '';
  function current(id,session) {
    const p=pending.get(id);
    if(p && p.expires<=Date.now())pending.delete(id);
    else if(p && session===p.session)return p;
  }
  function start(id,session,input,automatic,previous) {
    // تغییر روش، شناسهٔ عمومی همان نشست را نگه می‌دارد اما درخواست قبلی را باطل می‌کند.
    const client=previous?.client || appKey.trim() || (input==null ? current(id,session)?.client || configured(id) : String(input).trim());
    if (!/^[a-zA-Z0-9_-]{6,80}$/.test(client)) throw issue('شناسهٔ برنامه را از بخش App key در دراپ‌باکس کپی کنید.');
    const verifier=nonce(), challenge=hash(verifier).toString('base64url');
    const params=new URLSearchParams({client_id:client,response_type:'code',token_access_type:'offline',
      code_challenge_method:'S256',code_challenge:challenge,scope:scopes,force_reapprove:'true'});
    const state=automatic?nonce():null;
    if(state){params.set('state',state);params.set('redirect_uri',callback)}
    pending.set(id,{session,client,verifier,state,revision:previous?.revision,expires:Date.now()+10*60000,
      url:'https://www.dropbox.com/oauth2/authorize?'+params.toString().replace(/\+/g,'%20')});
  }
  function state(id,session) {
    const c=read(id),p=current(id,session);
    if(!c)return {connected:false,hasKey:!!configured(id),editable:!appKey.trim(),callback,automatic:!!p?.state,
      preferCode:get.get(manualName(id))?.v===configured(id),
      expiresIn:p?Math.max(0,p.expires-Date.now()):0,
      url:p?.url||'',ready:!!p?.code,denied:!!p?.denied};
    const renewal=p && p.revision===c.revision ? {url:p.url,expiresIn:Math.max(0,p.expires-Date.now())} : undefined;
    // v134.6 خواسته صاحب اپ، وضعیت دو پشتیبان جداست و مسیر یکی است.
    const fullJob = fullJobs.get(id);
    const fullError = c.fullPending && !fullJob ? 'ارسال نسخهٔ کامل متوقف شد. دوباره ذخیره کنید.' : c.fullError;
    return { connected:true,email:c.email,path:c.path,nightly:c.nightly,last:c.last,error:c.error,revision:c.revision,renewal,
      fullJob, fullError, lastFull:c.lastFull, weekly:!!c.weekly };
  }
  function returned(url,res) {
    const state=url.searchParams.get('state'), code=url.searchParams.get('code');
    const p=state && [...pending.values()].find(x=>x.state===state);
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cache-Control','no-store');
    if(!p||p.expires<=Date.now()||p.code||p.denied||(!url.searchParams.has('error')&&(!code||code.length>1024))){
      res.writeHead(400,{'Content-Type':'text/plain; charset=utf-8'});
      res.end('این درخواست معتبر نیست یا زمان آن تمام شده است. از بخش پشتیبان‌های مطلا دوباره وصل شوید.');
      return;
    }
    if(url.searchParams.has('error'))p.denied=true;
    else p.code=code;
    // هیچ کد یا مشخصات حساب در صفحهٔ بازگشت نمایش داده نمی‌شود.
    res.writeHead(303,{Location:'/api/backup/dropbox/done'});
    res.end();
  }
  async function connect(id,session,input,previous) {
    const p=current(id,session);
    if (!p || p.revision!==previous?.revision) throw issue('زمان اتصال تمام شد. دوباره شروع کنید.');
    const code=p.state?p.code:input;
    if (typeof code !== 'string'||!code.trim()) throw issue('ابتدا مجوز دراپ‌باکس را تأیید کنید.');
    const t = await token({ grant_type: 'authorization_code', client_id: p.client, code_verifier: p.verifier, code: code.trim(), ...(p.state?{redirect_uri:callback}:{}) })
      .catch(e => { if (e.message===loginAgain) throw issue('کد معتبر نیست یا منقضی شده. مجوز تازه بگیرید.'); throw e; });
    if (!t.refresh_token || !t.access_token) throw issue('دراپ‌باکس مجوز ذخیرهٔ دائمی نداد.');
    checkGrant(t,'ورود');
    const me = await rpc(t.access_token, 'users/get_current_account', null);
    if (!me.email || me.email_verified === false) throw issue('ابتدا ایمیل حساب دراپ‌باکس را تأیید کنید.');
    // v134.4 فقط دسترسی همان حساب تمدید شود. پیوندهای قدیمی فقط ایمیل تأییدشده دارند.
    if(previous && (previous.accountId ? previous.accountId!==me.account_id :
      previous.email.toLowerCase()!==me.email.toLowerCase()))
      throw issue('این حساب دراپ‌باکس با حساب قبلی فرق دارد. با همان حساب دوباره تأیید کن.',409);
    if(!permitted.get(id)||current(id,session)!==p||read(id)?.revision!==previous?.revision||
      !db.prepare('SELECT 1 FROM sessions WHERE token=? AND user_id=? AND expires_at>?').get(session,id,new Date().toISOString()))
      throw issue('نشست تغییر کرده است. دوباره وارد مطلا شوید.',409);
    const config={ path:null,nightly:false,weekly:false,...previous,client:p.client,email:me.email,accountId:me.account_id,
      secret:encrypt(id,t.refresh_token),revision:nonce(),error:'' };
    save(id, config);
    remember(id,config,t);
    if(!appKey.trim())set.run(keyName(id),p.client);
    if(!previous){
      if(p.state)del.run(manualName(id));
      else set.run(manualName(id),p.client);
    }
    pending.delete(id);
  }
  // v134.1 مجوز کوتاه‌مدت فقط در حافظه برای مرور و ساخت پوشه، وابسته به اتصال همین مدیر.
  const temporary = new Map();
  function remember(id,c,t) {
    const ttl = Math.min(+t.expires_in || 0, 14400) - 90;
    if (ttl>0) temporary.set(id,{ secret:c.secret, value:t.access_token, until:Date.now()+1000*ttl });
  }
  async function access(id, c, reuse = false, revoking = false) {
    const active=temporary.get(id);
    if (reuse && active?.secret===c.secret && active.until>Date.now()) return active.value;
    const t = await token({ grant_type: 'refresh_token', client_id: c.client, refresh_token: decrypt(id, c.secret) });
    if (!t.access_token) throw issue(loginAgain, 409);
    if(!revoking)checkGrant(t,'تمدید دسترسی');
    if (reuse) remember(id,c,t);
    return t.access_token;
  }
  // v134.6 خواسته صاحب اپ، هر دو نسخه به پوشهٔ ثبت‌شدهٔ همان مدیر می‌روند.
  function guardUpload(id,c) {
    if (!permitted.get(id) || read(id)?.revision !== c.revision) throw issue('مسیر یا دسترسی مدیر تغییر کرده است.', 409);
  }
  async function checkDestination(a,c) {
    if (!c.folderId) return;
    const f = await rpc(a, 'files/get_metadata', { path: c.path });
    if (!f || f.id !== c.folderId) throw issue('پوشه جابه‌جا یا حذف شده است. مسیر را دوباره انتخاب کنید.', 409);
  }
  async function saveNamed(c, stamp, uploadAs) {
    const prefix = c.path === '/' ? '/' : c.path + '/';
    let filename = stamp + '.json.gz';
    try { await uploadAs(prefix + filename); }
    catch (e) {
      if (!e.fileConflict) throw e;
      filename = stamp + '-' + crypto.randomBytes(5).toString('hex') + '.json.gz';
      await uploadAs(prefix + filename);
    }
    return filename;
  }
  async function sendBackup(id, c, day) {
    try {
      const a = await access(id, c);
      await checkDestination(a,c);
      const { createdAt, bytes } = await snapshot();
      const filename = await saveNamed(c, backupStamp(createdAt), dest => {
        guardUpload(id,c);
        return upload(a, dest, bytes);
      });
      c.last = { name: filename, at: new Date().toISOString(), size: bytes.length };
      c.error = '';
      if (day) c.day = day;
    } catch (e) {
      c.error = safeError(e);
      throw e;
    } finally { if (read(id)?.revision === c.revision) save(id, c); }
  }
  // v134.6 خواسته صاحب اپ، کار روی سرور ادامه دارد حتی اگر گوشی صفحه را ببندد.
  async function sendFull(id, c, job, scheduled) {
    let full;
    try {
      const a = await access(id, c);
      await checkDestination(a,c);
      guardUpload(id,c);
      full = await snapshotFull(job);
      const name = await saveNamed(c, backupStamp(full.createdAt) + '-full', dest =>
        uploadFull(a, dest, full, job, () => guardUpload(id,c), () => checkDestination(a,c)));
      c.lastFull = { name, at: new Date().toISOString(), size: full.size };
      if (scheduled) c.nextFull = nextFriday(scheduled);
      c.fullError = '';
    } catch (e) {
      c.fullError = e.code === 'ENOSPC' ? 'فضای دیسک سرور برای ساخت پشتیبان کامل کافی نیست.' : safeError(e);
    } finally {
      if (full) await fs.promises.rm(full.file, {force:true}).catch(() => console.error('Dropbox temporary file cleanup failed'));
      delete c.fullPending;
      if (read(id)?.revision === c.revision) save(id,c);
    }
  }
  function startFull(id,c,scheduled) {
    if (fullJobs.size) throw issue('یک پشتیبان کامل در حال ارسال است. کمی بعد تلاش کنید.',409);
    const job = { phase: 'prepare', done: 0, total: 0 };
    c.fullPending = true;
    c.fullError = '';
    save(id,c);
    fullJobs.set(id,job);
    return sendFull(id,c,job,scheduled).catch(() => console.error('Dropbox backup status unavailable')).finally(() => fullJobs.delete(id));
  }
  async function perform(id, session, body) {
    const c = read(id), action = body?.action;
    if (!c) {
      if (action === 'start') start(id,session,body.appKey,body.automatic===true);
      else if (action === 'connect') await connect(id,session,body.code);
      else if (action === 'finish') {
        const p=current(id,session);
        if(!p?.state)throw issue('مهلت ورود تمام شد. دوباره وصل شوید.',409);
        if(p.code) {
          try { await connect(id,session); } catch(e) { pending.delete(id);throw e; }
        }
      } else if (action === 'cancel') {
        if(current(id,session))pending.delete(id);
      }
      else throw issue('ابتدا دراپ‌باکس را وصل کنید.');
    } else {
      if (body.revision !== c.revision) throw issue('تنظیمات تغییر کرده است. صفحهٔ پشتیبان را دوباره باز کنید.', 409);
      // v134.4 خواسته صاحب اپ، تا تأیید موفق، تنظیمات و مجوز پیشین دست‌نخورده می‌ماند.
      if (action === 'renew') start(id,session,null,false,c);
      else if (action === 'connect') await connect(id,session,body.code,c);
      else if (action === 'cancel') {
        if(current(id,session)?.revision===c.revision)pending.delete(id);
      } else if (action === 'disconnect') {
        if(!appKey.trim()&&c.client)set.run(keyName(id),c.client);
        del.run(key(id)); pending.delete(id);
        // حتی اگر شبکه قطع باشد، دسترسی روی این سرور همان لحظه حذف می‌شود.
        try {
          const a = await access(id, c, true, true);
          await rpc(a, 'auth/token/revoke', null);
        } catch { return { ...state(id, session), revokeFailed: true }; }
        finally { temporary.delete(id); }
      } else if (action === 'folders') {
        const a = await access(id, c, true);
        const r = body.cursor ? await rpc(a, 'files/list_folder/continue', { cursor: body.cursor })
          : await rpc(a, 'files/list_folder', { path: folder(body.path), limit: 250 });
        return { folders: r.entries.filter(f => f['.tag'] === 'folder').map(f => f.path_display), more: r.has_more ? r.cursor : null };
      } else if (action === 'save') {
        const dest = folder(body.path);
        // v134.0 انتخاب از فهرست، پوشهٔ حذف‌شده را بی‌خبر دوباره نمی‌سازد.
        const a=await access(id,c,true);
        let folderId='';
        if(body.existing && dest) {
          const info=await rpc(a,'files/get_metadata',{path:dest});
          if(!info?.id || info['.tag']!=='folder')throw issue('پوشه در دسترس نیست. پوشهٔ دیگری انتخاب کنید.',409);
          folderId=info.id;
        } else if (body.existing === false) {
          if (!dest) throw issue('نام پوشه را وارد کنید.');
          const created=await rpc(a,'files/create_folder_v2',{path:dest,autorename:false});
          folderId=created?.metadata?.id;
          if (!folderId) throw issue('ساخت پوشه تأیید نشد.',502);
        } else folderId=await ensureFolder(a,dest);
        if(!permitted.get(id)||read(id)?.revision!==c.revision)throw issue('تنظیمات تغییر کرده است.',409);
        if (c.path !== (dest || '/') || c.folderId !== folderId) {
          delete c.last;
          delete c.lastFull;
          delete c.fullPending;
          delete c.fullError;
        }
        if (body.nightly === true && !c.nightly) {
          const local = tehran(new Date());
          c.day = local.slice(11, 16) < '00:05' ? null : local.slice(0, 10);
        }
        if (typeof body.weekly === 'boolean' && body.weekly !== c.weekly) {
          c.weekly = body.weekly;
          if (c.weekly) c.nextFull = nextFriday(new Date());
          else delete c.nextFull;
        }
        Object.assign(c, { path: dest || '/', folderId, nightly: body.nightly === true, revision: nonce(), error: '' });
        save(id, c);
      } else if (action === 'uploadFull' && c.path) startFull(id,c);
      else if (action === 'upload' && c.path) await sendBackup(id, c);
      else throw issue('ابتدا مسیر ذخیره را مشخص کنید.');
    }
    return state(id, session);
  }
  async function handle(id, session, body, res, send) {
    if (busy.has(id) || fullJobs.has(id)) return send(res, 409, { error: 'یک عملیات دراپ‌باکس در جریان است. کمی بعد تلاش کنید.' });
    busy.add(id);
    try { return send(res, 200, await perform(id, session, body)); }
    catch (e) { temporary.delete(id); return send(res, e instanceof DropboxError ? e.status : 502, { error: safeError(e) }); }
    finally { busy.delete(id); }
  }
  const tehran = date => new Date(date.getTime() + iranOffset).toISOString();
  async function tick(date = new Date()) {
    const local = tehran(date), day = local.slice(0, 10);
    for (const { id } of admins.all()) {
      if (busy.has(id) || fullJobs.has(id)) continue;
      const c = read(id);
      if (!c?.path) continue;
      busy.add(id);
      try {
        if (c.nightly && local.slice(11, 16) >= '00:05' && c.day !== day) {
          try { await sendBackup(id, c, day); } catch { /* چرخهٔ بعد تکرار می‌کند */ }
        }
        // ذخیرهٔ دستی موعد خودکار را عقب نمی‌اندازد. موعد فقط پس از تأیید فایل جلو می‌رود.
        if (c.weekly && c.nextFull <= +date && !fullJobs.size) await startFull(id,c,date);
      } finally { busy.delete(id); }
    }
  }
  // چرخهٔ نیم‌ساعته در صورت راه‌اندازی مجدد یا خطا، نوبت عقب‌افتاده را جبران می‌کند.
  function scheduleDaily() {
    const now = new Date();
    setTimeout(() => {
      scheduleDaily();
      tick().catch(() => console.error('Dropbox scheduled backup check failed'));
    }, nextNight(now) - now.getTime()).unref();
  }
  return { handle, state, tick, scheduleDaily, returned, callbackPath };
};
