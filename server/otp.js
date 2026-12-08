/* v125.8 ورود با کد پیامکی (خواسته صاحب اپ: «بچه‌ها با ورودشان به شماره‌ای که برای لاگین وارد می‌کنند پیامک بیاید و عدد را بزنند و بعد وارد شوند»)
   - هر کاربر: شماره موبایل (users.phone) و کلید «ورود با کد پیامکی» (users.otp) — فقط مدیر تنظیم می‌کند
   - بعد از رمز درست (یا اثر انگشت)، به‌جای نشست یک «چالش» ساخته می‌شود: کد ۵ رقمی، ۳ دقیقه، ۵ بار امتحان، ارسال دوباره بعد از ۶۰ ثانیه، حداکثر ۶ پیامک در ساعت
   - سرویس پیامک فقط از متغیرهای محیطی لیارا: SMS_PROV (kavenegar | smsir | ippanel | melipayamak)، SMS_KEY، SMS_TPL، SMS_FROM (فقط ippanel)، SMS_VAR (نام متغیر قالب)
     کلید هرگز در مخزن، گزارش‌ها یا پاسخ‌ها نیست
   - پشتیبان: کد هر ورودِ در انتظار در حافظه سرور است و مدیر آن را در «ورود با پیامک» می‌بیند (اگر پیامک نرسید یا اعتبار پنل تمام شد، کسی پشت در نمی‌ماند)
   - مدیر وقتی سرویس پیامک کار نمی‌کند بدون کد وارد می‌شود (صاحب مغازه هیچ‌وقت پشت در برنامه خودش نمی‌ماند) */
const crypto = require('node:crypto');

module.exports = function otp({ db, q, now, send, bad, readBody, pubUser, newSession, sha, ST, fromPreview, PREVIEW_MSG }) {
  const env = process.env;
  const PROV = String(env.SMS_PROV || '').toLowerCase().trim(), KEY = String(env.SMS_KEY || '').trim(), TPL = String(env.SMS_TPL || '').trim(),
    FROM = String(env.SMS_FROM || '').trim(), VAR = String(env.SMS_VAR || '').trim();
  const NAMES = { kavenegar: 'کاوه‌نگار', smsir: 'اس‌ام‌اس دات آی‌آر', ippanel: 'آی‌پی‌پنل (فراز اس‌ام‌اس)', melipayamak: 'ملی پیامک', fake: 'آزمایشی' };
  const TTL = 180e3, GAP = 60e3, HOUR_MAX = 6, TRIES = 5;
  const FAKE = [];   // فقط برای تست‌های خودکار (SMS_PROV=fake)

  const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const fa2en = s => String(s == null ? '' : s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  /* شماره موبایل ایران به شکل 09xxxxxxxxx؛ هر چیز دیگر = خالی */
  function phN(s) {
    let d = fa2en(s).replace(/\D/g, '');
    if (d.startsWith('0098')) d = d.slice(4); else if (d.startsWith('98') && d.length === 12) d = d.slice(2);
    if (d.length === 10 && d[0] === '9') d = '0' + d;
    return /^09\d{9}$/.test(d) ? d : '';
  }
  const mask = ph => ph ? ph.slice(0, 4) + '•••' + ph.slice(-4) : '';
  const conf = () => PROV === 'fake' || !!(P[PROV] && KEY && TPL && (PROV !== 'ippanel' || FROM));

  async function jget(r) { const t = await r.text(); try { return JSON.parse(t); } catch (e) { return { _t: t.slice(0, 200) }; } }
  const TO = () => AbortSignal.timeout(12e3);
  const P = {
    async kavenegar(ph, code) {
      const r = await fetch('https://api.kavenegar.com/v1/' + encodeURIComponent(KEY) + '/verify/lookup.json?' + new URLSearchParams({ receptor: ph, token: code, template: TPL }), { signal: TO() });
      const j = await jget(r), st = j && j.return ? +j.return.status : r.status;
      return st === 200 ? { ok: true } : { ok: false, err: (j && j.return && j.return.message) || j._t || ('HTTP ' + r.status) };
    },
    async smsir(ph, code) {
      const r = await fetch('https://api.sms.ir/v1/send/verify', { method: 'POST', signal: TO(), headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'x-api-key': KEY },
        body: JSON.stringify({ mobile: ph, templateId: +TPL || TPL, parameters: [{ name: VAR || 'CODE', value: code }] }) });
      const j = await jget(r);
      return r.ok && +j.status === 1 ? { ok: true } : { ok: false, err: j.message || j._t || ('HTTP ' + r.status) };
    },
    async ippanel(ph, code) {
      const r = await fetch('https://edge.ippanel.com/v1/api/send', { method: 'POST', signal: TO(), headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: KEY },
        body: JSON.stringify({ sending_type: 'pattern', from_number: FROM, code: TPL, recipients: ['+98' + ph.slice(1)], params: { [VAR || 'code']: code } }) });
      const j = await jget(r), m = j && j.meta;
      return r.ok && !(m && m.status === false) ? { ok: true } : { ok: false, err: (m && (m.message || (m.errors && JSON.stringify(m.errors)))) || j._t || ('HTTP ' + r.status) };
    },
    async melipayamak(ph, code) {
      const r = await fetch('https://console.melipayamak.com/api/send/shared/' + encodeURIComponent(KEY), { method: 'POST', signal: TO(), headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bodyId: +TPL || TPL, to: ph, args: [code] }) });
      const j = await jget(r);
      return r.ok && +j.recId > 20 ? { ok: true } : { ok: false, err: j.status || j._t || ('HTTP ' + r.status) };
    },
    async fake(ph, code) { FAKE.push({ ph, code, at: Date.now() }); if (FAKE.length > 50) FAKE.shift(); return env.SMS_FAKE_FAIL ? { ok: false, err: 'اعتبار پنل کافی نیست' } : { ok: true }; },
  };
  async function sms(ph, code) {
    if (!conf()) return { ok: false, err: 'سرویس پیامک روی سرور تنظیم نشده است' };
    try { return await P[PROV](ph, code); }
    catch (e) { return { ok: false, err: e && e.name === 'TimeoutError' ? 'سرویس پیامک جواب نداد' : 'اتصال به سرویس پیامک برقرار نشد' }; }
  }

  /* چالش‌های ورود در انتظار (فقط حافظه؛ با راه‌اندازی دوباره سرور، کاربر یک بار دیگر رمز را می‌زند) */
  const CH = new Map(), SENT = new Map(), BADC = new Map();
  function sweep() { const t = Date.now(); for (const [k, c] of CH) if (c.exp < t - 10 * 60e3) CH.delete(k); for (const M of [SENT, BADC]) for (const [k, L] of M) { const F = L.filter(x => x > t - 3600e3); if (F.length) M.set(k, F); else M.delete(k); } }
  /* کد اشتباه برای هر کاربر: بیش از ۱۵ بار در یک ساعت = تا یک ساعت ورود پیامکی بسته (حدس زدن کد با ساختن ورودهای پشت سر هم ممکن نیست) */
  const badN = uid => (BADC.get(uid) || []).filter(x => x > Date.now() - 3600e3).length;
  const badAdd = uid => { const L = BADC.get(uid) || []; L.push(Date.now()); BADC.set(uid, L); };
  setInterval(sweep, 5 * 60e3).unref();
  const sentN = uid => (SENT.get(uid) || []).filter(x => x > Date.now() - 3600e3).length;
  async function fire(c, u) {
    const L = SENT.get(u.id) || []; if (sentN(u.id) >= HOUR_MAX) return { ok: false, err: 'در یک ساعت گذشته پیامک زیادی فرستاده شد', lim: 1 };
    c.code = String(crypto.randomInt(10000, 100000)); c.h = sha(c.t + c.code); c.exp = Date.now() + TTL; c.tries = 0; c.sent = Date.now();
    L.push(Date.now()); SENT.set(u.id, L);
    const r = await sms(u.phone, c.code); c.ok = r.ok; c.err = r.ok ? '' : String(r.err || '').slice(0, 160);
    if (!r.ok) console.log('[otp] پیامک ورود «' + u.username + '» فرستاده نشد: ' + c.err);
    return r;
  }
  const pub = c => ({ t: c.t, ph: mask(c.ph), ttl: Math.max(0, Math.round((c.exp - Date.now()) / 1000)), rs: Math.max(0, Math.ceil((c.sent + GAP - Date.now()) / 1000)), ok: !!c.ok, err: c.ok ? '' : c.err });

  /* بعد از رمز درست: true = نشست بده؛ وگرنه پاسخ همین‌جا فرستاده شده */
  async function gate(req, res, u, how) {
    if (!u.otp) return true;
    /* همان گوشی که نشست معتبرِ همین کاربر را دارد (مثلاً وصل کردن Face ID) دوباره کد نمی‌خواهد */
    if (req._authUser && req._authUser.id === u.id) return true;
    const ph = phN(u.phone);
    if (badN(u.id) >= 15) { bad(res, 429, 'کد زیادی اشتباه زده شد؛ یک ساعت دیگر دوباره امتحان کنید'); return false; }
    if (sentN(u.id) >= HOUR_MAX && !(u.role === 'admin' && !conf())) { bad(res, 429, 'در یک ساعت گذشته پیامک زیادی فرستاده شد؛ کمی بعد دوباره وارد شوید'); return false; }
    if (!ph) { if (u.role === 'admin') return true; bad(res, 403, 'شماره موبایل برای ورود پیامکی ثبت نشده؛ با مدیر تماس بگیرید'); return false; }
    if (u.role === 'admin' && !conf()) return true;
    for (const [k, c] of CH) if (c.uid === u.id) CH.delete(k);
    const c = { t: crypto.randomBytes(16).toString('hex'), uid: u.id, ph, how, at: now(), dev: String(req.headers['user-agent'] || '').slice(0, 160) };
    CH.set(c.t, c);
    const r = await fire(c, u);
    if (!r.ok && u.role === 'admin') { CH.delete(c.t); return true; }
    send(res, 200, { otp: pub(c) });
    return false;
  }

  async function handle(req, res, p) {
    if (p === '/api/login/otp' && req.method === 'POST') {
      const b = await readBody(req, 1e4), c = CH.get(String(b.t || ''));
      if (!c || c.exp < Date.now()) { if (c) CH.delete(c.t); return bad(res, 410, 'زمان کد تمام شد؛ دوباره وارد شوید'); }
      const code = fa2en(b.code).replace(/\D/g, '');
      const ok = code.length === 5 && crypto.timingSafeEqual(Buffer.from(sha(c.t + code), 'hex'), Buffer.from(c.h, 'hex'));
      if (!ok) {
        c.tries += 1; badAdd(c.uid);
        if (c.tries >= TRIES) { CH.delete(c.t); return bad(res, 410, 'کد ۵ بار اشتباه زده شد؛ دوباره وارد شوید'); }
        return send(res, 400, { error: 'کد اشتباه است؛ ' + fa(TRIES - c.tries) + ' بار دیگر فرصت دارید', left: TRIES - c.tries });
      }
      CH.delete(c.t);
      const u = q.userById.get(c.uid);
      if (!u || !u.active) return bad(res, 403, 'این حساب غیرفعال است؛ با مدیر تماس بگیرید');
      if (fromPreview(req) && u.role !== 'admin') return bad(res, 403, PREVIEW_MSG);
      { const oh = ST.offFor(u); if (oh) return send(res, 423, { error: ST.offMsg(oh), off: oh }); }
      return send(res, 200, { token: newSession(u, req), user: pubUser(u) });
    }
    if (p === '/api/login/otp/re' && req.method === 'POST') {
      const b = await readBody(req, 1e4), c = CH.get(String(b.t || ''));
      if (!c || c.exp < Date.now() - 10 * 60e3) return bad(res, 410, 'زمان ورود تمام شد؛ دوباره وارد شوید');
      const w = c.sent + GAP - Date.now(); if (w > 0) return send(res, 429, { error: fa(Math.ceil(w / 1000)) + ' ثانیه دیگر دوباره بفرستید', otp: pub(c) });
      const u = q.userById.get(c.uid); if (!u || !u.active) { CH.delete(c.t); return bad(res, 403, 'این حساب غیرفعال است'); }
      const r = await fire(c, { ...u, phone: c.ph });
      if (r.lim) return send(res, 429, { error: r.err, otp: pub(c) });
      return send(res, 200, { otp: pub(c) });
    }
    return null;
  }

  /* مدیر: وضعیت سرویس، ورودهای در انتظار (با کد، برای وقتی پیامک نرسید) و پیامک آزمایشی */
  const TEST = { t: 0 };
  async function admin(req, res, p, me) {
    if (p === '/api/otp' && req.method === 'GET') {
      const t = Date.now(), pend = [];
      for (const c of CH.values()) if (c.exp > t) { const u = q.userById.get(c.uid); if (u) pend.push({ name: u.name, username: u.username, at: c.at, code: c.code, ph: mask(c.ph), ok: !!c.ok, err: c.ok ? '' : c.err, left: Math.round((c.exp - t) / 1000), how: c.how }); }
      return send(res, 200, { on: conf(), prov: PROV, pn: NAMES[PROV] || PROV || '', tpl: !!TPL, key: !!KEY, from: !!FROM, pend });
    }
    if (p === '/api/otp/test' && req.method === 'POST') {
      const b = await readBody(req, 1e4), ph = phN(b.phone);
      if (!ph) return bad(res, 400, 'شماره موبایل درست نیست (مثل ۰۹۱۲۳۴۵۶۷۸۹)');
      if (Date.now() - TEST.t < 20e3) return bad(res, 429, 'کمی صبر کنید و دوباره امتحان کنید');
      TEST.t = Date.now();
      const code = String(crypto.randomInt(10000, 100000)), r = await sms(ph, code);
      return send(res, 200, { ok: r.ok, err: r.ok ? '' : String(r.err || '').slice(0, 200), code: r.ok ? code : '', ph: mask(ph) });
    }
    return null;
  }

  return { gate, handle, admin, phN, conf, FAKE };
};
