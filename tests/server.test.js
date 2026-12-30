/* تست‌های خودکار سرور — بدون هیچ پکیج اضافه (node:test).
   اجرا: node --experimental-sqlite --disable-warning=ExperimentalWarning --test tests/
   هر اجرا یک پوشه داده موقت و جدا می‌سازد؛ به داده واقعی دست نمی‌زند. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'motalla-test-'));
process.env.SMS_PROV = 'fake';   // v125.8: پیامک‌های کد ورود به‌جای پنل واقعی در حافظه می‌ماند
const { server, merge3, goldParse, tgnParse, tgnTime, labParse, labMerge, smsFake } = require('../server/server.js');

let base = '';
test.before(() => new Promise(r => server.listen(0, '127.0.0.1', () => { base = 'http://127.0.0.1:' + server.address().port; r(); })));
test.after(() => { server.closeAllConnections(); server.close(); fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true }); });

async function api(p, { method = 'GET', body, token } = {}) {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { }
  return { status: r.status, j };
}
const IMG = 'data:image/png;base64,iVBORw0KGgo=', IMG2 = 'data:image/png;base64,AAAA';
let admin = '', staff = '', viewer = '';

test('وضعیت و فایل‌های ثابت', async () => {
  const s = await api('/api/status'); assert.equal(s.status, 200); assert.equal(s.j.ok, true); assert.ok(s.j.v > 0); assert.ok(s.j.apkKey >= 1);
  const r = await fetch(base + '/index.html'); assert.equal(r.status, 200);
  for (const f of ['/app.js', '/styles.css', '/sw.js', '/manifest.json']) assert.equal((await fetch(base + f)).status, 200, f);
  assert.equal((await fetch(base + '/server/server.js')).status, 404);
});

test('فایل‌های برنامه فشرده فرستاده می‌شوند و بعد از باز شدن عین فایل اصلی‌اند', async () => {
  const http = require('node:http'), zlib = require('node:zlib');
  const get = (p, ae) => new Promise((ok, no) => http.get(base + p, { headers: { 'Accept-Encoding': ae } }, r => { const c = []; r.on('data', x => c.push(x)); r.on('end', () => ok({ h: r.headers, b: Buffer.concat(c) })); }).on('error', no));
  const orig = fs.readFileSync(path.join(__dirname, '..', 'app.js'));
  const br = await get('/app.js', 'gzip, deflate, br'); assert.equal(br.h['content-encoding'], 'br'); assert.ok(br.b.length < orig.length / 2); assert.ok(zlib.brotliDecompressSync(br.b).equals(orig));
  const gz = await get('/app.js', 'gzip'); assert.equal(gz.h['content-encoding'], 'gzip'); assert.ok(zlib.gunzipSync(gz.b).equals(orig));
  const raw = await get('/app.js', 'identity'); assert.equal(raw.h['content-encoding'], undefined); assert.ok(raw.b.equals(orig));
});

test('بدون ورود، API بسته است', async () => {
  assert.equal((await api('/api/sync', { method: 'POST', body: {} })).status, 401);
  assert.equal((await api('/api/backups')).status, 401);
  assert.equal((await api('/api/img/x')).status, 401);
});

test('راه‌اندازی، ورود و ساخت کاربر', async () => {
  const s = await api('/api/setup', { method: 'POST', body: { username: 'boss', name: 'مدیر', password: 'secret123' } });
  assert.equal(s.status, 200); admin = s.j.token;
  assert.equal((await api('/api/setup', { method: 'POST', body: { username: 'x2', name: 'x', password: 'secret123' } })).status, 409);
  assert.equal((await api('/api/login', { method: 'POST', body: { username: 'boss', password: 'wrong-pass' } })).status, 401);
  for (const [u, perms] of [['clerk', ['add', 'edit', 'track']], ['viewer', ['add']]]) {
    assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: u, name: u, password: 'secret123', perms } })).status, 200);
  }
  staff = (await api('/api/login', { method: 'POST', body: { username: 'clerk', password: 'secret123' } })).j.token;
  viewer = (await api('/api/login', { method: 'POST', body: { username: 'viewer', password: 'secret123' } })).j.token;
  assert.ok(staff && viewer);
  assert.equal((await api('/api/users', { token: staff })).status, 403);
});

test('همگام‌سازی و ادغام ویرایش هم‌زمان', async () => {
  const add = await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [{ coll: 'entries', id: 'e1', data: { id: 'e1', amt: 100, name: 'الف' } }] } });
  assert.equal(add.status, 200); assert.deepEqual(add.j.rejected || [], []);
  // دو کاربر از یک نسخه پایه، دو فیلد متفاوت را عوض می‌کنند؛ هر دو باید بمانند
  const b = { id: 'e1', amt: 100, name: 'الف' };
  await api('/api/sync', { method: 'POST', token: admin, body: { since: 0, changes: [{ coll: 'entries', id: 'e1', base: b, data: { ...b, amt: 200 } }] } });
  const r = await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [{ coll: 'entries', id: 'e1', base: b, data: { ...b, name: 'ب' } }] } });
  const doc = r.j.docs ? r.j.docs.find(d => d.coll === 'entries' && d.id === 'e1') : null;
  const all = JSON.stringify(r.j);
  assert.ok(doc ? doc.data.amt === 200 && doc.data.name === 'ب' : all.includes('"amt":200') && all.includes('"name":"ب"'));
  assert.deepEqual(merge3({ a: 1, b: 1 }, { a: 2, b: 1 }, { a: 1, b: 3 }), { a: 2, b: 3 });
});

test('کارمند بدون مجوز حذف، واریزی را حذف نمی‌کند', async () => {
  const r = await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [{ coll: 'entries', id: 'e1', data: null }] } });
  assert.equal(r.j.rejected.length, 1);
});

test('تاریخچه: فقط افزودن و علامت «لغو شد»', async () => {
  // v134.7 خواسته صاحب اپ، نام و شناسهٔ واقعی حتی بعد از ویرایش یا ارسال دوباره باقی بماند.
  const ev = { id: 'a1', type: 'add', user: 'جعلی', actorId: -1, ts: '2026-10-18T00:00:00Z', summary: 'ثبت' };
  let r = await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [{ coll: 'audit', id: 'a1', data: ev }] } });
  assert.deepEqual(r.j.rejected || [], []);
  const a1 = r.j.changes.find(c => c.coll === 'audit' && c.id === 'a1'); assert.notEqual(a1.data.user, 'جعلی', 'نام ثبت‌کننده را سرور می‌گذارد، نه گوشی'); assert.equal(a1.data.user, r.j.me.name);
  assert.equal(a1.data.actorId,r.j.me.id);
  r = await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [{ coll: 'audit', id: 'a1', base: ev, data: { ...ev, summary: 'دستکاری' } }] } });
  assert.equal(r.j.rejected.length, 1, 'ویرایش متن تاریخچه باید رد شود');
  r = await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [{ coll: 'audit', id: 'a1', base: ev, data: { ...ev, undone: true } }] } });
  assert.deepEqual(r.j.rejected || [], [], 'علامت لغو مجاز است');
  r = await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [{ coll: 'audit', id: 'a1', data: null }] } });
  const all = JSON.stringify(r.j); assert.ok(all.includes('دستکاری') === false && all.includes('a1'));
});

test('تاریخچه در یک بازه زمانی', async () => {
  const mk = (id, ts) => ({ coll: 'audit', id, data: { id, type: 'edit', ts, summary: 'بازه ' + id } });
  await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [mk('b1', '2026-09-01T08:00:00Z'), mk('b2', '2026-09-02T08:00:00Z'), mk('b3', '2026-09-03T08:00:00Z')] } });
  let r = await api('/api/audit?from=2026-09-02T00:00:00Z&to=2026-09-03T00:00:00Z', { token: staff });
  assert.equal(r.status, 200); assert.deepEqual(r.j.rows.map(x => x.id), ['b2']);
  r = await api('/api/audit?from=2026-09-01T00:00:00Z&to=2026-09-04T00:00:00Z&limit=2', { token: staff });
  assert.deepEqual(r.j.rows.map(x => x.id), ['b3', 'b2'], 'تازه‌ترین اول'); assert.equal(r.j.more, true);
  // v135.4 خواسته صاحب اپ، دو رخداد در یک میلی‌ثانیه در صفحه‌بندی بایگانی جا نمانند
  await api('/api/sync',{method:'POST',token:staff,body:{since:0,changes:[mk('b4','2026-09-02T08:00:00Z')]}});
  const path='/api/audit?from=2026-09-01T00:00:00Z&to=2026-09-04T00:00:00Z&limit=2';
  const page=(await api(path,{token:staff})).j;
  assert.ok(page.more&&page.cursor,'ادامهٔ تاریخچه');
  const next=(await api(path+'&cursor='+encodeURIComponent(page.cursor),{token:staff})).j;
  assert.equal(next.more,false);
  assert.deepEqual([...page.rows,...next.rows].map(x=>x.id),['b3','b4','b2','b1']);
  assert.equal((await api(path+'&cursor=bad',{token:staff})).status,400);
  assert.equal((await api('/api/audit?from=x;drop&to=1', { token: staff })).status, 400);
  assert.equal((await api('/api/audit')).status, 401);
});

test('عکس‌ها: مجوز تغییر و نگهداری نسخه قبلی', async () => {
  assert.equal((await api('/api/img/r1', { method: 'PUT', token: viewer, body: { data: IMG } })).status, 200, 'عکس تازه را همه می‌توانند بفرستند');
  assert.equal((await api('/api/img/r1', { method: 'PUT', token: viewer, body: { data: IMG } })).status, 200, 'ارسال دوباره همان عکس');
  assert.equal((await api('/api/img/r1', { method: 'PUT', token: viewer, body: { data: IMG2 } })).status, 403);
  assert.equal((await api('/api/img/r1', { method: 'DELETE', token: viewer })).status, 403);
  assert.equal((await api('/api/img/r1', { method: 'PUT', token: staff, body: { data: IMG2 } })).status, 200);
  assert.equal((await api('/api/img/r1', { method: 'DELETE', token: staff })).status, 200);
  // v126.0: عکس حذف‌شده‌ای که هنوز خواسته می‌شود (سندی به آن اشاره دارد) از نسخه نگه‌داشته‌شده دیده می‌شود
  const gone = await api('/api/img/r1', { token: staff }); assert.equal(gone.status, 200); assert.equal(gone.j.old, 1); assert.equal(gone.j.data, IMG2);
  assert.equal((await api('/api/img/nothere1', { token: staff })).status, 404);
  const { db } = require('../server/server.js');
  const old = db.prepare('SELECT data FROM imgs_old WHERE k=? ORDER BY n').all('r1').map(x => x.data);
  assert.deepEqual(old, [IMG, IMG2], 'هر دو نسخه قبلی نگه داشته شده');
});

test('عکس‌هایی که به سرور نرسیده‌اند: have، want و فهرست iw در همگام‌سازی', async () => {
  assert.equal((await api('/api/img/xr:hv1aaaa', { method: 'PUT', token: staff, body: { data: IMG } })).status, 200);
  const h = await api('/api/imgs/have', { method: 'POST', token: viewer, body: { keys: ['xr:hv1aaaa', 'xr:hv2bbbb', 'bad key!', 5] } });
  assert.equal(h.status, 200); assert.deepEqual(h.j.miss, ['xr:hv2bbbb'], 'فقط کلید درست و نبوده');
  // گوشی بیننده پیدا نکرد → همه گوشی‌ها در همگام‌سازی می‌بینند
  assert.equal((await api('/api/imgs/want', { method: 'POST', token: viewer, body: { keys: ['xr:hv2bbbb', 'xr:hv1aaaa', 'xr:hv2bbbb.t'] } })).status, 200);
  let s = await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [] } });
  assert.deepEqual(s.j.iw, ['xr:hv2bbbb'], 'عکسی که سرور دارد یا نسخه کوچک خواسته نمی‌شود');
  // گوشی‌ای که عکس را دارد می‌فرستد → از فهرست بیرون می‌رود
  assert.equal((await api('/api/img/xr:hv2bbbb', { method: 'PUT', token: staff, body: { data: IMG } })).status, 200);
  s = await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [] } });
  assert.equal(s.j.iw, undefined);
  assert.equal((await api('/api/imgs/have', { method: 'POST', body: { keys: ['x'] } })).status, 401);
});

test('پشتیبان: ساخت، فهرست و ثبت زمان دانلود', async () => {
  assert.equal((await api('/api/backups', { token: staff })).status, 403);
  const mk = await api('/api/backups', { method: 'POST', token: admin }); assert.equal(mk.status, 200);
  let l = await api('/api/backups', { token: admin }); assert.ok(l.j.backups.length >= 1); assert.equal(l.j.lastDl, null);
  const r = await fetch(base + '/api/backup/full', { headers: { Authorization: 'Bearer ' + admin } }); assert.equal(r.status, 200); await r.arrayBuffer();
  l = await api('/api/backups', { token: admin }); assert.equal(l.j.lastDl, null, 'fetching alone is not a saved backup');
  assert.equal((await api('/api/backup/saved', { method: 'POST', token: staff })).status, 403);
  assert.equal((await api('/api/backup/saved', { method: 'POST', token: admin })).status, 200);
  l = await api('/api/backups', { token: admin }); assert.ok(l.j.lastDl);
});

// v133.6 خواسته صاحب اپ، سند و کلید عکس بماند، محتوای عکس وارد دانلود سریع نشود.
test('پشتیبان بدون عکس، مستقل از کامل و شبانه، با بازگردانی اسناد و حفظ عکس فعلی', async () => {
  const { gunzipSync } = require('node:zlib');
  const headers = { Authorization: 'Bearer ' + admin };
  const path = '/api/backup/data';
  assert.equal((await api(path)).status, 401);
  assert.equal((await api(path, { token: staff })).status, 403);
  const k = 'xr:quickbak1', id = 'quickbak1';
  const picture = data => api('/api/img/' + k, { method: 'PUT', token: admin, body: { data } });
  assert.equal((await picture(IMG)).status, 200);
  const doc = { id, name: 'حساب آزمایشی', txs: [{ id: 'testinv', type: 'inv', items: [{ imgs: [k] }], pays: [{ m: 'pos', amt: 5000 }] }] };
  const sync = changes => api('/api/sync', { method: 'POST', token: admin, body: { since: 0, changes } });
  const put = data => sync([{ coll: 'custs', id, data }]);
  assert.equal((await put(doc)).status, 200);
  const list = async () => (await api('/api/backups', { token: admin })).j;
  const before = await list();
  const r = await fetch(base + path, { headers });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(r.headers.get('content-type'), 'application/gzip');
  assert.match(r.headers.get('content-disposition'), /motalla-data-[0-9-]+[.]json[.]gz/);
  const buf = Buffer.from(await r.arrayBuffer());
  assert.equal(buf.length, +r.headers.get('content-length'));
  const text = gunzipSync(buf).toString(), data = JSON.parse(text);
  assert.equal(data.kind, 'data');
  assert.ok(!('imgs' in data) && !text.includes('data:image/'));
  assert.ok(data.users.length && data.users.every(u => !('pass' in u)));
  const find = rows => rows.find(d => d.coll === 'custs' && d.id === id).data;
  assert.deepEqual(find(data.docs).txs, doc.txs);
  const full = JSON.parse(gunzipSync(await (await fetch(base + '/api/backup/full', { headers })).arrayBuffer()));
  assert.ok(full.imgs.some(im => im.k === k && im.data === IMG));
  assert.deepEqual(data.docs, full.docs);
  const after = await list();
  assert.deepEqual(after.backups, before.backups);
  assert.deepEqual(after.full, before.full);
  assert.equal(after.lastDataDl, null);
  assert.equal((await api('/api/backup/saved?kind=data', { method: 'POST', token: admin })).status, 200);
  const saved = await list();
  assert.ok(saved.lastDataDl);
  assert.equal(saved.lastDl, before.lastDl);
  assert.equal((await picture(IMG2)).status, 200);
  assert.equal((await put({ ...doc, name: 'پس از پشتیبان' })).status, 200);
  const rows = async () => { const { j } = await sync([]); return j.docs || j.changes; };
  assert.equal(find(await rows()).name, 'پس از پشتیبان');
  const upload = (q, body) => fetch(base + '/api/backup/upload?id=da7a133600001000&' + q, { method: 'POST', headers, body });
  assert.equal((await upload('i=0&off=0', buf)).status, 200);
  const summary = await (await upload('done=1')).json();
  assert.equal(summary.kind, 'data');
  assert.equal(summary.imgs, 0);
  assert.equal((await upload('restore=1')).status, 200);
  assert.deepEqual(find(await rows()), find(data.docs));
  assert.equal((await api('/api/img/' + k, { token: admin })).j.data, IMG2);
});


// v133.7 خواسته صاحب اپ، پوشهٔ شخصی دراپ‌باکس، رعایت مجوز و حفظ نسخه‌های قبلی
test('مسیر پشتیبان بدون عکس در دراپ‌باکس و ذخیرهٔ اختیاری شبانه', async t => {
  const { db } = require('../server/server.js'), fake = require('./dropbox-fake')();
  t.after(() => fake.restore());
  const post = (body, token = admin) => api('/api/backup/dropbox', { token, method: 'POST', body });
  const state = async () => (await api('/api/backups', { token: admin })).j.dropbox;
  assert.equal((await post({ action: 'start' }, '')).status, 401);
  assert.equal((await post({ action: 'start' }, staff)).status, 403);
  const auth = await post({ action: 'start', appKey: 'exampleKey' });
  const url = new URL(auth.j.url);
  assert.equal(url.origin, 'https://www.dropbox.com');
  assert.equal(url.searchParams.get('token_access_type'), 'offline');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  const other = (await api('/api/login', { body: { username: 'boss', password: 'secret123' }, method: 'POST' })).j.token;
  assert.equal((await post({ action: 'connect', code: 'synthetic-code' }, other)).status, 400);
  const c = (await post({ action: 'connect', code: 'synthetic-code' })).j;
  assert.ok(c.connected && !c.path && !c.nightly);
  assert.equal(fake.challenge, url.searchParams.get('code_challenge'));
  assert.ok(!JSON.stringify(c).includes('synthetic-'));
  const conf = db.prepare("SELECT v FROM meta WHERE k LIKE 'dropbox_%'").get().v;
  assert.ok(!conf.includes('synthetic-refresh'));
  let revision = c.revision;
  const action = (action, opts = {}) => post({ action, revision, ...opts });
  assert.equal((await action('upload')).status, 400);
  assert.deepEqual((await action('folders', { path: '/' })).j.folders, ['/گزارش‌ها', '/آرشیو']);
  for (const path of ['../test', '/a//b', '/a/../b', 'https://example.com', '', '/bad\npath']) {
    assert.equal((await action('save', { path })).status, 400);
  }
  const path = '/حساب‌ها/اسناد';
  const save = (await action('save', { path })).j;
  assert.equal(save.path, path);
  assert.equal(save.nightly, false);
  assert.ok(fake.folders.has(path));
  assert.equal((await action('upload')).status, 409);
  assert.equal(fake.saved.length, 0);
  revision = save.revision;
  const up = await action('upload');
  assert.equal(up.status, 200);
  assert.equal(fake.saved.length, 1);
  assert.equal(fake.saved[0].path, path + '/' + up.j.last.name);
  assert.equal(fake.saved[0].mode, 'add');
  const doc = JSON.parse(require('node:zlib').gunzipSync(fake.saved[0].body));
  assert.equal(doc.kind, 'data');
  // v134.5 خواسته صاحب اپ، زمان نام نسخهٔ دستی از زمان داخل خود فایل و به وقت تهران است.
  const iran = new Date(Date.parse(doc.created_at) + 3.5 * 3600e3);
  const time = iran.toISOString().slice(11,19).replaceAll(':','-');
  const day = iran.toLocaleDateString('fa-IR-u-nu-latn',{timeZone:'UTC',year:'numeric',month:'2-digit',day:'2-digit'}).replaceAll('/','-');
  assert.equal(up.j.last.name, day+'_'+time+'.json.gz');
  assert.ok(!doc.imgs && doc.docs.length && !doc.users.some(u => 'pass' in u));
  assert.ok(!JSON.stringify(doc).includes('synthetic-'));
  assert.equal((await action('upload')).status, 200);
  assert.notEqual(fake.saved[0].path, fake.saved[1].path);
  const prev = (await state()).last;
  fake.corrupt = true;
  assert.equal((await action('upload')).status, 502);
  assert.deepEqual((await state()).last, prev);
  fake.corrupt = false;
  fake.folders.delete(path);
  assert.equal((await action('upload')).status, 409);
  fake.expired = true;
  assert.equal((await action('upload')).status, 409);
  fake.expired = false;
  const again = require('../server/dropbox')({ db, dir: process.env.DATA_DIR,
    snapshot: async () => ({ bytes: fake.saved[0].body, createdAt: '2026-03-20T20:30:01.000Z' }) });
  const count = fake.saved.length;
  const date = new Date(Date.now() + 86400000 * 2); date.setUTCHours(1, 0, 0, 0);
  await again.tick(date);
  assert.equal(fake.saved.length, count);
  const next = await action('save', { path: '/آرشیو', nightly: true });
  assert.equal(next.j.nightly, true);
  assert.ok(!next.j.last);
  revision = next.j.revision;
  await again.tick(date); await again.tick(date);
  assert.equal(fake.saved.length, count + 1);
  // v134.5 نیمه‌شب نوروز در تهران و تکرار همان زمان بدون جایگزینی فایل قبلی
  assert.equal(fake.saved.at(-1).path,'/آرشیو/1405-01-01_00-00-01.json.gz');
  await again.tick(new Date(+date + 86400000));
  assert.equal(fake.saved.length,count+2);
  assert.match(fake.saved.at(-1).path,/^\/آرشیو\/1405-01-01_00-00-01-[a-f0-9]+\.json\.gz$/);
  assert.equal((await state()).last.name,fake.saved.at(-1).path.split('/').pop());
  assert.equal((await action('disconnect')).j.connected, false);
  assert.ok(fake.revoked);
  await again.tick(new Date(+date + 2*86400000));
  assert.equal(fake.saved.length, count + 2);
  assert.equal((await state()).connected, false);
});


// v134.1 خواسته صاحب اپ، اتصال قدیمی، مسیر پیشنهادی و خطاهای واقعی متن ساده
test('دراپ‌باکس با اتصال قبلی، ساخت مسیر تو در تو و تشخیص مجوز بدون افشای جزئیات', async t => {
  const fake = require('./dropbox-fake')();
  t.after(() => fake.restore());
  const post = body => api('/api/backup/dropbox', { token: admin, method: 'POST', body });
  await post({action:'start', appKey:'exampleKey'});
  const c=(await post({action:'connect',code:'synthetic-code'})).j;
  const save = revision => post({action:'save',revision,path:'/Motalla/Backups',nightly:true});
  const first=(await save(c.revision)).j;
  assert.ok(first.nightly && fake.folders.has('/Motalla') && fake.folders.has(first.path));
  assert.equal(fake.refreshes||0,0);
  const id=fake.folders.get(first.path);
  const second=(await save(first.revision)).j;
  assert.equal(second.path,first.path);
  assert.equal(fake.folders.get(second.path),id);
  fake.createError='Your app does not have permission for this endpoint. Required scope files.content.write. synthetic-private-value';
  const denied=await save(second.revision);
  assert.equal(denied.status,409);
  assert.match(denied.j.error,/files\.content\.write/);
  assert.doesNotMatch(denied.j.error,/synthetic-private-value/);
  // v134.4 اتصال‌های قدیمی فقط ایمیل داشتند. بازگشت از تأیید با ایمیل دیگر پذیرفته نشود.
  await post({action:'renew',revision:second.revision});
  fake.email='different@example.com';
  const mismatch=await post({action:'connect',revision:second.revision,code:'synthetic-code'});
  assert.equal(mismatch.status,409);
  assert.doesNotMatch(mismatch.j.error,/different|synthetic/);
  fake.email=null;
  const same=await post({action:'cancel',revision:second.revision});
  assert.equal(same.j.path,second.path);
  assert.equal(same.j.revision,second.revision);
  fake.createError='synthetic-internal-error';
  const error=await save(second.revision);
  assert.match(error.j.error,/ساخت پوشه/);
  assert.doesNotMatch(error.j.error,/synthetic-/);
  assert.equal((await post({action:'upload',revision:second.revision})).status,200);
  assert.ok(fake.saved[0].path.startsWith(first.path+'/'));
  assert.equal((await post({action:'disconnect',revision:second.revision})).j.hasKey,true);
});

// v134.0 خواسته صاحب اپ، اتصال مستقیم از مرورگر فقط برای همان نشست مدیر
test('بازگشت از دراپ‌باکس، انتخاب پوشه و اتصال دوباره بدون ورود شناسه', async t => {
  const fake = require('./dropbox-fake')();
  t.after(() => fake.restore());
  const post = (body, token = admin) => api('/api/backup/dropbox', { token, method: 'POST', body });
  const other = (await api('/api/login', { body: { username: 'boss', password: 'secret123' }, method: 'POST' })).j.token;
  const start = async () => {
    const r = (await post({ action: 'start', automatic: true, appKey: 'exampleKey' })).j;
    const q = new URL(r.url).searchParams;
    assert.ok(r.automatic && q.get('state'));
    assert.equal(q.get('redirect_uri'), 'https://talayemotalla.ir/api/backup/dropbox/return');
    return q;
  };
  const callback = (state, response = 'code=synthetic-code') => fetch(base +
    '/api/backup/dropbox/return?state=' + state + '&' + response, { redirect: 'manual' });
  const denied = (await start()).get('state');
  assert.equal((await callback('invalid')).status, 400);
  assert.equal((await callback(denied, 'error=access_denied')).status, 303);
  assert.equal((await callback(denied)).status, 400);
  assert.equal((await post({ action: 'finish' })).j.denied, true);
  const canceled = (await start()).get('state');
  await post({ action: 'cancel' });
  assert.equal((await callback(canceled)).status, 400);
  const q = await start(), state = q.get('state');
  assert.equal((await post({ action: 'finish' })).j.connected, false);
  assert.equal((await post({ action: 'connect', code: 'synthetic-code' })).status, 400);
  assert.equal((await post({ action: 'cancel' }, other)).j.url, '');
  const ret = await callback(state);
  assert.equal(ret.status, 303);
  assert.equal(ret.headers.get('location'), '/api/backup/dropbox/done');
  assert.equal(ret.headers.get('cache-control'), 'no-store');
  assert.equal(ret.headers.get('referrer-policy'), 'no-referrer');
  assert.equal((await callback(state)).status, 400);
  assert.equal((await post({ action: 'finish' }, staff)).status, 403);
  assert.equal((await post({ action: 'finish' }, other)).status, 409);
  const c = (await post({ action: 'finish' })).j;
  assert.ok(c.connected && !c.nightly && !c.path);
  assert.equal(fake.redirect, q.get('redirect_uri'));
  assert.equal(fake.challenge, q.get('code_challenge'));
  assert.equal(fake.client, q.get('client_id'));
  assert.ok(!JSON.stringify(c).includes('synthetic-'));
  const save = (path, existing) => post({ action: 'save', revision: c.revision, path, existing });
  assert.equal((await save('/حذف شده', true)).status, 409);
  assert.ok(!fake.folders.has('/حذف شده'));
  assert.equal((await save('/آرشیو', false)).status, 409);
  const chosen = (await save('/گزارش‌ها/اسناد', true)).j;
  assert.equal(chosen.path, '/گزارش‌ها/اسناد');
  assert.equal(fake.saved.length, 0);
  assert.ok((await post({ action: 'disconnect', revision: chosen.revision })).j.hasKey);
  const reconnect = (await post({ action: 'start', automatic: true })).j;
  assert.equal(new URL(reconnect.url).searchParams.get('client_id'), fake.client);
  await post({ action: 'cancel' });
});

// v134.3 خواسته صاحب اپ، تعویض برنامهٔ غیرفعال و ادامه با شناسهٔ جدید در هر دو روش
test('دراپ‌باکس با تغییر برنامه و روش ورود، فقط درخواست تازه را قبول می‌کند', async t => {
  const fake = require('./dropbox-fake')();
  t.after(() => fake.restore());
  const post = body => api('/api/backup/dropbox', { token: admin, method: 'POST', body });
  const begin = async body => new URL((await post({ action:'start', ...body })).j.url).searchParams;
  const callback = q => fetch(base+'/api/backup/dropbox/return?code=synthetic-code&state='+q.get('state'), {redirect:'manual'});
  const old = await begin({automatic:true,appKey:'exampleOld'});
  const updated = await begin({automatic:true,appKey:'exampleNew'});
  assert.equal((await callback(old)).status,400);
  assert.equal(updated.get('client_id'),'exampleNew');
  const manual = await begin({automatic:false});
  assert.equal((await callback(updated)).status,400);
  assert.equal(manual.get('client_id'),'exampleNew');
  assert.ok(!manual.has('redirect_uri') && !manual.has('state'));
  assert.notEqual(manual.get('code_challenge'),updated.get('code_challenge'));
  fake.tokenError='This app is currently disabled. synthetic-private-value';
  const error=await post({action:'connect',code:'synthetic-code'});
  assert.equal(error.status,409);
  assert.match(error.j.error,/غیرفعال/);
  assert.doesNotMatch(error.j.error,/synthetic/);
  fake.tokenError=null;
  const retry=await begin({automatic:false,appKey:'exampleWorking'});
  const c=(await post({action:'connect',code:'synthetic-code'})).j;
  assert.ok(c.connected && !JSON.stringify(c).includes('synthetic-'));
  assert.equal(fake.client,'exampleWorking');
  assert.equal(fake.redirect,null);
  assert.equal(fake.challenge,retry.get('code_challenge'));
  const out=(await post({action:'disconnect',revision:c.revision})).j;
  assert.ok(out.hasKey && out.preferCode);
  await begin({appKey:'exampleAborted'});
  await post({action:'cancel'});
  assert.equal((await begin({})).get('client_id'),'exampleWorking');
  await post({action:'cancel'});
});

// v134.4 خواسته صاحب اپ، دریافت مجوز نوشتن بعد از اتصال ناقص، بدون جابه‌جایی مقصد
test('دراپ‌باکس مجوز واقعی را بررسی می‌کند و تأیید دوباره فقط همان حساب را به‌روز می‌کند', async t => {
  const fake = require('./dropbox-fake')();
  t.after(() => fake.restore());
  const post = (body,token=admin) => api('/api/backup/dropbox',{token,method:'POST',body});
  const state = async (token=admin) => (await api('/api/backups',{token})).j.dropbox;
  const other = (await api('/api/login',{body:{username:'boss',password:'secret123'},method:'POST'})).j.token;
  const grant='account_info.read files.metadata.read files.content.write';
  const begin = async () => post({action:'start',appKey:'exampleScopes'});
  const code={action:'connect',code:'synthetic-code'};
  const first=new URL((await begin()).j.url);
  assert.equal(first.searchParams.get('scope'),grant);
  assert.equal(first.searchParams.get('force_reapprove'),'true');
  fake.scope='account_info.read files.metadata.read';
  const refused=await post(code);
  assert.equal(refused.status,409);
  assert.match(refused.j.error,/files\.content\.write/);
  assert.equal((await state()).connected,false);
  fake.accountId='synthetic-account';
  fake.scope=grant;
  await begin();
  const c=(await post(code)).j;
  assert.equal(c.connected,true);
  const saved=(await post({action:'save',revision:c.revision,path:'/آرشیو',existing:true,nightly:true})).j;
  const revision=saved.revision;
  const renew=()=>post({action:'renew',revision,appKey:'ignoreThisKey'});
  assert.equal((await post({action:'renew',revision:c.revision})).status,409);
  assert.equal((await post({action:'renew',revision},staff)).status,403);
  const started=(await renew()).j, q=new URL(started.renewal.url).searchParams;
  assert.equal(q.get('client_id'),'exampleScopes');
  assert.equal(q.get('scope'),grant);
  assert.equal(q.get('force_reapprove'),'true');
  assert.ok(!q.has('redirect_uri') && !q.has('state'));
  assert.equal((await state(other)).renewal,undefined);
  assert.notEqual((await post({...code,revision},other)).status,200);
  assert.equal((await post({action:'cancel',revision})).j.renewal,undefined);
  assert.notEqual((await post({...code,revision})).status,200);
  await renew();
  fake.scope='account_info.read files.content.write';
  assert.match((await post({...code,revision})).j.error,/files\.metadata\.read/);
  fake.scope=grant;
  fake.accountId='synthetic-other';
  await renew();
  assert.equal((await post({...code,revision})).status,409);
  const unchanged=await state();
  assert.equal(unchanged.revision,revision);
  assert.equal(unchanged.path,saved.path);
  assert.equal(unchanged.nightly,true);
  assert.equal(fake.saved.length,0);
  fake.accountId='synthetic-account';
  const retry=(await renew()).j;
  const connected=(await post({...code,revision})).j;
  assert.ok(connected.connected && connected.nightly && !connected.renewal);
  assert.equal(fake.challenge,new URL(retry.renewal.url).searchParams.get('code_challenge'));
  assert.notEqual(connected.revision,revision);
  assert.equal(connected.path,saved.path);
  assert.ok(!JSON.stringify(connected).includes('synthetic-'));
  assert.equal(fake.saved.length,0);
  const upload=()=>post({action:'upload',revision:connected.revision});
  fake.refreshScope='account_info.read files.metadata.read';
  assert.match((await upload()).j.error,/files\.content\.write/);
  assert.equal(fake.saved.length,0);
  fake.refreshScope=grant;
  assert.equal((await upload()).status,200);
  assert.ok(fake.saved[0].path.startsWith('/آرشیو/'));
  assert.equal((await post({action:'disconnect',revision:connected.revision})).j.connected,false);
});

// v134.6 خواسته صاحب اپ، دو نسخه در پوشهٔ مشترک، با زمان‌بندی و نتیجهٔ مستقل
test('دراپ‌باکس با عکس، ارسال دستی چندبخشی و جمعه ۰۰:۰۵ تهران', async t => {
  const { db } = require('../server/server.js'), fake = require('./dropbox-fake')();
  const endpoint='/api/backup/dropbox', dir=process.env.DATA_DIR, folder='/آرشیو';
  const post=(body,token=admin)=>api(endpoint,{method:'POST',token,body});
  const status=async()=> (await api(endpoint,{token:admin})).j;
  const config=()=>JSON.parse(db.prepare("SELECT v FROM meta WHERE k LIKE 'dropbox_%'").get().v);
  const img = 'data:image/jpeg;base64,'+require('node:crypto').randomBytes(4500000).toString('base64');
  t.after(()=>{fake.restore();db.prepare("DELETE FROM imgs WHERE k='cloud-full-test'").run()});
  db.prepare("INSERT INTO imgs(k,data,updated_at) VALUES('cloud-full-test',?,?)").run(img,new Date().toISOString());
  assert.equal((await api(endpoint,{token:staff})).status,403);
  assert.equal((await post({action:'uploadFull'},staff)).status,403);
  await post({action:'start',appKey:'exampleKey'});
  const c=(await post({action:'connect',code:'synthetic-code'})).j;
  assert.equal((await post({action:'uploadFull',revision:c.revision})).status,400);
  const saved=(await post({action:'save',revision:c.revision,path:folder,existing:true,weekly:true,nightly:true})).j;
  const {revision}=saved;
  assert.ok(saved.weekly && saved.nightly);
  const due=config().nextFull, local=new Date(due + 3.5*3600e3);
  assert.equal(local.getUTCDay(),5);
  assert.equal(local.toISOString().slice(11),'00:05:00.000Z');
  const fast=(await post({action:'upload',revision})).j.last;
  assert.equal((await post({action:'uploadFull',revision:c.revision})).status,409);
  const finish=async()=>{
    for(let i=0;i<500;i++){
      const state=await status();
      if(!state.fullJob) return state;
      await new Promise(resolve=>setTimeout(resolve,15));
    }
    assert.fail('full upload timeout');
  };
  const tmp=()=>fs.readdirSync(path.join(dir,'backups')).filter(f=>f.startsWith('dbx-'));
  let lost=false;
  fake.onAppend=()=>{if(!lost){lost=true;throw Error('response lost')}};
  assert.ok((await post({action:'uploadFull',revision})).j.fullJob);
  assert.equal((await post({action:'uploadFull',revision})).status,409);
  const result=await finish();
  assert.equal(result.fullError,'');
  assert.equal(fake.chunks,2);
  assert.equal(fake.saved.length,2);
  assert.deepEqual(tmp(),[]);
  assert.deepEqual(result.last,fast);
  assert.equal(config().nextFull,due);
  const f=fake.saved[1], full=JSON.parse(require('node:zlib').gunzipSync(f.body));
  assert.equal(f.path,folder+'/'+result.lastFull.name);
  assert.match(result.lastFull.name,/^\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d-full\.json\.gz$/);
  assert.equal(result.lastFull.size,f.body.length);
  assert.equal(full.kind,'full');
  assert.ok(full.docs.length && !full.users.some(u=>'pass' in u));
  assert.equal(full.imgs.find(i=>i.k==='cloud-full-test').data,img);
  assert.ok(!JSON.stringify(full).includes('synthetic-refresh'));
  db.prepare("DELETE FROM imgs WHERE k='cloud-full-test'").run();
  fake.corrupt=true;
  await post({action:'uploadFull',revision});
  const failed=await finish();
  assert.match(failed.fullError,/صحت/);
  assert.deepEqual(failed.lastFull,result.lastFull);
  assert.deepEqual(tmp(),[]);
  fake.corrupt=false;
  // در نبود گوشی و پس از راه‌اندازی دوباره، فقط یک بار در موعد مقرر
  const restart=()=>require('../server/dropbox')({db,dir,
    snapshot:async()=>({createdAt:full.created_at,bytes:fake.saved[0].body}),
    snapshotFull:async()=>{
      const file=path.join(dir,'mock-test-full.tmp');
      fs.writeFileSync(file,f.body);
      return {file,size:f.body.length,createdAt:full.created_at};
    }});
  const service=restart(), n=fake.saved.length;
  await service.tick(new Date(due-1));
  assert.equal(fake.saved.length,n);
  // v135.3 خواسته صاحب اپ، جمعه هر دو فایل و شب‌های دیگر فقط اطلاعات
  await service.tick(new Date(due));
  await restart().tick(new Date(due+10000));
  assert.equal(fake.saved.length,n+2);
  assert.deepEqual(fake.saved[n].body,fake.saved[0].body);
  assert.deepEqual(fake.saved.at(-1).body,f.body);
  assert.notEqual(fake.saved.at(-1).path,f.path);
  assert.equal(config().nextFull,due+7*864e5);
  await service.tick(new Date(due+175*60e3));
  await restart().tick(new Date(due+864e5-1));
  assert.equal(fake.saved.length,n+2);
  await restart().tick(new Date(due+864e5));
  await service.tick(new Date(due+864e5+1000));
  assert.equal(fake.saved.length,n+3);
  assert.deepEqual(fake.saved.at(-1).body,fake.saved[0].body);
  const moved=(await post({action:'save',revision,path:'/گزارش‌ها',existing:true,weekly:false,nightly:false})).j;
  assert.ok(!moved.last && !moved.lastFull && !moved.weekly);
  await service.tick(new Date(due+8*864e5));
  assert.equal(fake.saved.length,n+3);
  await post({action:'disconnect',revision:moved.revision});
});

test('بازگردانی از فایل پشتیبان: تکه‌تکه، بررسی، بازگردانی؛ تاریخچه و عکس‌های فعلی می‌مانند', async () => {
  const zlib = require('zlib'), H = t => ({ Authorization: 'Bearer ' + t, 'Content-Type': 'application/octet-stream' });
  const up = (t, q, body) => fetch(base + '/api/backup/upload?' + q, { method: 'POST', headers: H(t), body });
  await api('/api/sync', { method: 'POST', token: admin, body: { since: 0, changes: [{ coll: 'entries', id: 'rx1', data: { id: 'rx1', amt: 5, name: 'قبل' } }] } });
  const full = await (await fetch(base + '/api/backup/full', { headers: { Authorization: 'Bearer ' + admin } })).arrayBuffer();
  // بعد از پشتیبان: تغییر واریزی، یک واریزی تازه و یک ردیف تاریخچه
  await api('/api/sync', { method: 'POST', token: admin, body: { since: 0, changes: [{ coll: 'entries', id: 'rx1', data: { id: 'rx1', amt: 9, name: 'بعد' } }, { coll: 'entries', id: 'rx2', data: { id: 'rx2', amt: 1 } }, { coll: 'audit', id: 'ax9', data: { id: 'ax9', type: 'add', summary: 'بعد از پشتیبان' } }] } });
  const id = 'a1b2c3d4e5f60718', buf = Buffer.from(full), half = Math.ceil(buf.length / 2);
  assert.equal((await up(staff, 'id=' + id + '&i=0&off=0', buf.subarray(0, half))).status, 403);
  assert.equal((await up(admin, 'id=' + id + '&i=1&off=0', buf.subarray(half))).status, 409, 'out of order chunk');
  assert.equal((await up(admin, 'id=' + id + '&i=0&off=0', buf.subarray(0, half))).status, 200);
  assert.equal((await up(admin, 'id=' + id + '&i=1&off=' + half, buf.subarray(half))).status, 200);
  const s = await (await up(admin, 'id=' + id + '&done=1')).json(); assert.equal(s.kind, 'full'); assert.ok(s.entries >= 1);
  const r = await up(admin, 'id=' + id + '&restore=1'); assert.equal(r.status, 200);
  const all = (await api('/api/sync', { method: 'POST', token: admin, body: { since: 0, changes: [] } })).j;
  const docs = all.docs || all.changes || [];
  const get = (c, i) => docs.find(d => d.coll === c && d.id === i);
  assert.equal(get('entries', 'rx1').data.name, 'قبل');
  assert.ok(!get('entries', 'rx2') || get('entries', 'rx2').deleted);
  const { db } = require('../server/server.js');
  assert.ok(db.prepare("SELECT 1 FROM docs WHERE coll='audit' AND id='ax9' AND deleted=0").get(), 'audit added after the backup is kept');
  assert.ok(db.prepare("SELECT 1 FROM docs WHERE coll='audit' AND data LIKE '%بازگردانی از فایل%'").get(), 'restore is logged');
  assert.equal((await up(admin, 'id=' + id + '&restore=1')).status, 404, 'upload is consumed');
  // فایل نامربوط رد می‌شود
  const bid = 'ffffffffffffffff';
  await up(admin, 'id=' + bid + '&i=0&off=0', zlib.gzipSync(Buffer.from('{"x":1}')));
  assert.equal((await up(admin, 'id=' + bid + '&done=1')).status, 400);
  assert.equal((await up(admin, 'id=' + bid + '&i=0&off=0', Buffer.from('not gzip'))).status, 200);
  assert.equal((await up(admin, 'id=' + bid + '&done=1')).status, 400);
});

test('امنیت: کارمند بدون مجوز ویرایش، شبا و مبلغ را عوض نمی‌کند؛ تغییرها روی سرور ثبت و به مدیر اعلام می‌شوند', async () => {
  const sync = (t, changes) => api('/api/sync', { method: 'POST', token: t, body: { since: 0, changes } });
  const IB = 'IR000000000000000000000001', IB2 = 'IR000000000000000000000002';
  // کارمندی که فقط پیگیری دارد
  assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: 'tracker', name: 'پیگیر', password: 'secret123', perms: ['track', 'add'] } })).status, 200);
  const tr = (await api('/api/login', { method: 'POST', body: { username: 'tracker', password: 'secret123' } })).j.token;
  const e0 = { id: 's1', name: 'مشتری', amount: 1000, iban: IB, settles: [] };
  assert.equal((await sync(tr, [{ coll: 'entries', id: 's1', data: e0 }])).j.rejected.length, 0, 'add is allowed');
  let r = await sync(tr, [{ coll: 'entries', id: 's1', base: e0, data: { ...e0, iban: IB2 } }]);
  assert.equal(r.j.rejected.length, 1); assert.equal(r.j.changes.find(c => c.coll === 'entries' && c.id === 's1').data.iban, IB, 'server keeps the old IBAN');
  r = await sync(tr, [{ coll: 'entries', id: 's1', base: e0, data: { ...e0, amount: 5 } }]); assert.equal(r.j.rejected.length, 1);
  // کارهای عادی پیگیری (تسویه، وضعیت) همچنان مجاز است
  const e1 = { ...e0, status: 'ok', settles: [{ amount: 200 }] };
  r = await sync(tr, [{ coll: 'entries', id: 's1', base: e0, data: e1 }]); assert.equal(r.j.rejected.length, 0);
  // v78.8: تاریخ واریز و یادداشت بدون مجوز ویرایش/تقسیم رد می‌شود
  r = await sync(tr, [{ coll: 'entries', id: 's1', base: e1, data: { ...e1, payDate: '2026-12-01' } }]); assert.equal(r.j.rejected.length, 1, 'payDate needs edit/split');
  r = await sync(tr, [{ coll: 'entries', id: 's1', base: e1, data: { ...e1, note: 'x' } }]); assert.equal(r.j.rejected.length, 1, 'note needs edit');
  // لیست پیگیری: ردیف تازه با شبای جعلی رد، با شبای درست قبول؛ مبلغ مانده بعد از تسویه مجاز، مبلغ دلخواه رد
  r = await sync(tr, [{ coll: 'batches', id: 'b1', data: { id: 'b1', items: [{ id: 's1', iban: IB2, amount: 1000 }] } }]); assert.equal(r.j.rejected.length, 1);
  const b0 = { id: 'b1', items: [{ id: 's1', iban: IB, amount: 1000, name: 'مشتری' }] };
  r = await sync(tr, [{ coll: 'batches', id: 'b1', data: b0 }]); assert.equal(r.j.rejected.length, 0);
  r = await sync(tr, [{ coll: 'batches', id: 'b1', base: b0, data: { id: 'b1', items: [{ ...b0.items[0], amount: 800 }] } }]); assert.equal(r.j.rejected.length, 0, 'remaining after settlement');
  const b1 = { id: 'b1', items: [{ ...b0.items[0], amount: 800 }] };
  r = await sync(tr, [{ coll: 'batches', id: 'b1', base: b1, data: { id: 'b1', items: [{ ...b1.items[0], amount: 50 }] } }]); assert.equal(r.j.rejected.length, 1);
  r = await sync(tr, [{ coll: 'batches', id: 'b1', base: b1, data: { id: 'b1', items: [{ ...b1.items[0], iban: IB2 }] } }]); assert.equal(r.j.rejected.length, 1);
  // کارمند با مجوز ویرایش می‌تواند؛ و تغییر ثبت می‌شود
  r = await sync(staff, [{ coll: 'entries', id: 's1', base: e1, data: { ...e1, iban: IB2 } }]); assert.equal(r.j.rejected.length, 0);
  const lg = await api('/api/changes', { token: admin }); assert.equal(lg.status, 200);
  const row = lg.j.rows.find(x => x.doc === 's1' && x.field === 'iban'); assert.ok(row); assert.equal(row.old, IB); assert.equal(row.new, IB2); assert.equal(row.user, 'clerk'); assert.equal(row.alert, 1);
  assert.ok(!lg.j.rows.some(x => x.coll === 'batches' && x.field === 'amount'), 'settlement-driven amount is not an alert');
  // اعلان به مدیر و «دیدم»
  let a = await sync(admin, []); assert.ok(a.j.chg >= 1);
  assert.equal((await api('/api/changes', { token: staff })).status, 403);
  assert.equal((await api('/api/changes/seen', { method: 'POST', token: admin, body: { n: Math.max(...lg.j.rows.map(x => x.n)) } })).status, 200);
  a = await sync(admin, []); assert.equal(a.j.chg, 0);
  assert.equal((await sync(staff, [])).j.chg, undefined, 'staff gets no count');
  // v120.8: سابقه یک واریزی (docs) و صفحه‌بندی (before)
  r = await sync(staff, [{ coll: 'entries', id: 's1', base: { ...e1, iban: IB2 }, data: { ...e1, iban: IB2, amount: 900 } }]); assert.equal(r.j.rejected.length, 0);
  const d1 = await api('/api/changes?docs=s1', { token: admin }); assert.equal(d1.status, 200);
  assert.ok(d1.j.rows.length >= 2 && d1.j.rows.every(x => x.doc === 's1' || String(x.doc).endsWith(':s1')), 'only this deposit');
  assert.equal((await api('/api/changes?docs=nothing', { token: admin })).j.rows.length, 0);
  const p1 = await api('/api/changes?limit=1', { token: admin }); assert.equal(p1.j.rows.length, 1); assert.equal(p1.j.more, true);
  const p2 = await api('/api/changes?limit=1&before=' + p1.j.rows[0].n, { token: admin }); assert.equal(p2.j.rows.length, 1); assert.ok(p2.j.rows[0].n < p1.j.rows[0].n, 'older page');
  assert.equal((await api('/api/changes?docs=s1', { token: staff })).status, 403);
});

test('امنیت: قفل ورود با IP جعلی دور زده نمی‌شود، رمز تازه ۸ حرفی، هدرهای امنیتی', async () => {
  const login = (xff, pw) => fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': xff + ', 10.0.0.7' }, body: JSON.stringify({ username: 'viewer', password: pw }) });
  for (let i = 0; i < 5; i++) await login('1.1.1.' + i, 'nope-' + i);
  assert.equal((await login('9.9.9.9', 'secret123')).status, 429, 'changing the forged first IP does not reset the lock');
  assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: 'short', name: 's', password: 'abc123' } })).status, 400);
  assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: 'longok', name: 's', password: 'abcd1234' } })).status, 200);
  const h = await fetch(base + '/index.html', { headers: { 'X-Forwarded-Proto': 'https' } });
  assert.equal(h.headers.get('x-frame-options'), 'DENY'); assert.match(h.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.ok(h.headers.get('strict-transport-security')); assert.equal(h.headers.get('referrer-policy'), 'same-origin');
  assert.equal((await fetch(base + '/api/status')).headers.get('x-frame-options'), 'DENY');
});

test('پیش‌نمایش githack فقط برای مدیر؛ نشست ۳۰ روزه', async () => {
  const P = { Origin: 'https://raw.githack.com', 'Content-Type': 'application/json' };
  const lg = (u) => fetch(base + '/api/login', { method: 'POST', headers: P, body: JSON.stringify({ username: u, password: 'secret123' }) });
  assert.equal((await lg('clerk')).status, 403, 'staff cannot log in from preview');
  const ad = await lg('boss'); assert.equal(ad.status, 200, 'admin can log in from preview');
  assert.equal((await fetch(base + '/api/me', { headers: { ...P, Authorization: 'Bearer ' + staff } })).status, 403, 'staff token rejected from preview');
  assert.equal((await fetch(base + '/api/me', { headers: { Authorization: 'Bearer ' + staff } })).status, 200, 'staff still fine in the real app');
  const { db } = require('../server/server.js');
  const max = db.prepare('SELECT MAX(expires_at) m FROM sessions').get().m;
  assert.ok(Date.parse(max) <= Date.now() + 30 * 864e5 + 60e3, 'sessions last at most 30 days');
});

test('ورود با اثر انگشت: کلید دستگاه، خروج، باطل شدن', async () => {
  const k = await api('/api/bio/enroll', { method: 'POST', token: staff, body: {} });
  assert.equal(k.status, 200); assert.match(k.j.id, /^[a-f0-9]{32}$/); assert.ok(k.j.secret.length >= 64);
  const { db } = require('../server/server.js');
  assert.notEqual(db.prepare('SELECT secret FROM bio_keys WHERE id=?').get(k.j.id).secret, k.j.secret, 'only a hash is stored');
  assert.equal((await api('/api/bio/enroll', { method: 'POST', body: {} })).status, 401, 'enroll needs a session');
  // خروج عادی کلید را باطل نمی‌کند → ورود با اثر انگشت بعد از خروج
  const s1 = await api('/api/login', { method: 'POST', body: { username: 'clerk', password: 'secret123' } });
  await api('/api/logout', { method: 'POST', token: s1.j.token });
  const b = await api('/api/bio/login', { method: 'POST', body: { id: k.j.id, secret: k.j.secret } });
  assert.equal(b.status, 200); assert.equal(b.j.user.username, 'clerk');
  assert.equal((await api('/api/me', { token: b.j.token })).status, 200);
  assert.equal((await api('/api/bio/login', { method: 'POST', body: { id: k.j.id, secret: 'f'.repeat(64) } })).status, 401, 'wrong secret');
  assert.equal((await api('/api/bio/login', { method: 'POST', body: { id: 'x', secret: k.j.secret } })).status, 401, 'bad id');
  // کاربر دیگر نمی‌تواند کلید این کاربر را باطل کند
  await api('/api/bio/revoke', { method: 'POST', token: viewer, body: { id: k.j.id } });
  assert.equal((await api('/api/bio/login', { method: 'POST', body: { id: k.j.id, secret: k.j.secret } })).status, 200);
  // خاموش کردن اثر انگشت روی گوشی
  await api('/api/bio/revoke', { method: 'POST', token: staff, body: { id: k.j.id } });
  assert.equal((await api('/api/bio/login', { method: 'POST', body: { id: k.j.id, secret: k.j.secret } })).status, 401);
  // رمز تازه از طرف مدیر → همه ورودهای اثر انگشت آن کاربر باطل
  const k2 = await api('/api/bio/enroll', { method: 'POST', token: staff, body: {} });
  const uid = db.prepare("SELECT id FROM users WHERE username='clerk'").get().id;
  assert.equal((await api('/api/users/' + uid, { method: 'PATCH', token: admin, body: { password: 'secret123' } })).status, 200);
  assert.equal((await api('/api/bio/login', { method: 'POST', body: { id: k2.j.id, secret: k2.j.secret } })).status, 401, 'admin reset revokes');
  staff = (await api('/api/login', { method: 'POST', body: { username: 'clerk', password: 'secret123' } })).j.token;
});

test('قیمت تابان گوهر نفیس: تومان، سکه بدون سه صفر، رد پاسخ خطا و عدد خراب', () => {
  const g = tgnParse({ YekGram18: 1442800, YekMesghal18: 6648900, SekehRob: 5520, SekehNim: 8520, SekehEmam: 14500, SekehTamam: 14940, SekehGerami: 3050, YekMesghal17: 6250000, Dollar: 30000, Euro: 33000, Derham: 8000, TimeRead: '2022/06/09 11:14:48' });
  assert.equal(g.g18, 1442800); assert.equal(g.mz, 6250000); assert.equal(g.src, 'tgn');
  assert.equal(g.x.emami, 14500000); assert.equal(g.x.bahar, 14940000); assert.equal(g.x.rob, 5520000); assert.equal(g.x.usd, 30000); assert.equal(g.x.aed, 8000);
  assert.ok(g.mt > 0, 'TimeRead read');
  assert.ok(g.all.some(([k, v]) => k === 'SekehEmam' && v === 14500) && !g.all.some(([k]) => k === 'TimeRead'), 'all board fields');
  assert.equal(tgnTime('1405-09-11 17:51:00'), tgnTime('2026-12-02 17:51:00'), 'Jalali TimeRead');
  assert.ok(tgnTime('2026-12-02 17:51:00') === Date.parse('2026-12-02T17:51:00+03:30'));
  assert.equal(tgnParse({ Error: 'Unauthorized' }), null);
  assert.equal(tgnParse({ YekGram18: 1442800, YekMesghal17: 99 }), null, 'bad ratio rejected');
  assert.equal(tgnParse({ YekGram18: 1442800 }).mz, Math.round(1442800 * 4.3318));
});

test('فهرست آزمایشگاه‌ها از سایت: جدول با سرستون، چند تلفن، ردیف عنوان شهر، صفحه بی‌جدول، ادغام', () => {
  /* شماره‌ها ساختگی‌اند (۰۰۰…)؛ شکل جدول مثل صفحه‌های واقعی (TablePress: «نام آزمایشگاه | شماره تماس»، چند شماره با <br>) */
  const h = `<h2>لیست آزمایشگاه های ری گیری کشور</h2><table><thead><tr><th>نام آزمایشگاه</th><th>شماره تماس</th></tr></thead><tbody>
  <tr><td>آلفا اصفهان</td><td>۰۳۱-۰۰۰۰۰۰۰۱<br />
  ۰۹۰۰۰۰۰۰۰۰۱</td></tr><tr><td>بتا</td><td>021-00000002-7</td></tr><tr><td colspan="2">مشهد</td></tr>
  <tr><td>گاما (گاما زر)</td><td>05100000003تلفن گویا<br/>05100000004 تلفن مغازه</td></tr><tr><td>دلتا &amp; شرکا</td><td></td></tr></tbody></table>`;
  const L = labParse(h);
  assert.equal(L.length, 4);
  assert.deepEqual(L[0], { n: 'آلفا اصفهان', t: [{ v: '031-00000001' }, { v: '09000000001' }] });
  assert.equal(L[1].t[0].v, '021-00000002-7', 'extension kept in one number');
  assert.equal(L[2].c, 'مشهد', 'single-cell row = city of the rows after it');
  assert.deepEqual(L[2].t, [{ v: '05100000003', l: 'تلفن گویا' }, { v: '05100000004', l: 'تلفن مغازه' }]);
  assert.equal(L[3].n, 'دلتا & شرکا'); assert.deepEqual(L[3].t, []);
  const P = labParse('<h3>تبریز</h3><p>آزمایشگاه امگا: ۰۴۱-۰۰۰۰۰۰۰۵</p><p>متن بی‌شماره</p>');
  assert.deepEqual(P, [{ n: 'آزمایشگاه امگا', t: [{ v: '041-00000005' }], c: 'تبریز' }]);
  const M = labMerge([['a', L], ['b', [{ n: 'آلفا  اصفهان', t: [{ v: '03100000001' }, { v: '031-00000009' }] }]]]);
  const al = M.find(o => o.n === 'آلفا اصفهان');
  assert.equal(M.length, 4); assert.deepEqual(al.s, ['a', 'b']); assert.equal(al.t.length, 3, 'same number not doubled');
});

test('قیمت لحظه‌ای طلا: خواندن پاسخ tgju (ریال → تومان) و رد عدد خراب؛ بدون ورود بسته', async () => {
  const g = goldParse({ current: { geram18: { p: '243,425,000', ts: '2026-10-27 20:15:00' }, mesghal: { p: '1,054,500,000' } } });
  assert.deepEqual([g.g18, g.mz], [24342500, 105450000]);
  assert.equal(goldParse({ current: { geram18: { p: '243,425,000' } } }).mz, Math.round(24342500 * 4.3318), 'missing mesghal derived');
  assert.equal(goldParse({ current: { geram18: { p: '243,425,000' }, mesghal: { p: '24,000' } } }), null, 'bad ratio rejected');
  assert.equal(g.mt, Date.parse('2026-10-27T20:15:00+03:30'), 'market time read as Tehran time');
  assert.deepEqual(goldParse({ current: { geram18: { p: '243,425,000' }, sekee: { p: '1,100,000,000' }, price_dollar_rl: { p: '1,050,000' } } }).x, { emami: 110000000, usd: 105000 }, 'extra rates in toman');
  assert.equal(goldParse({}), null);
  assert.equal((await api('/api/gold')).status, 401);
  const r = await api('/api/gold', { token: admin }); assert.ok(r.status === 200 || r.status === 503, 'answers even when tgju is unreachable');
});

test('هر کاربر نام و عکس پروفایل خودش را عوض می‌کند', async () => {
  const r = await api('/api/profile', { method: 'POST', token: admin, body: { name: '  مدیر  تازه ', av: 'meav:abc123' } });
  assert.equal(r.status, 200); assert.equal(r.j.user.name, 'مدیر تازه'); assert.equal(r.j.user.av, 'meav:abc123');
  assert.equal((await api('/api/me', { token: admin })).j.user.av, 'meav:abc123');
  assert.equal((await api('/api/profile', { method: 'POST', token: admin, body: { name: '' } })).status, 400);
  assert.equal((await api('/api/profile', { method: 'POST', token: admin, body: { name: 'x', av: '<script>' } })).status, 400);
  const d = await api('/api/profile', { method: 'POST', token: admin, body: { name: 'مدیر', av: '' } }); assert.equal(d.j.user.av, '');
  assert.equal((await api('/api/profile', { method: 'POST', body: { name: 'x' } })).status, 401);
});

test('امنیت v78.9: بدون مجوز حذف، حساب مشتری/واریزی با نسخه خالی پاک نمی‌شود؛ سطل زباله فقط با حذف', async () => {
  const mk = async (u, perms) => { assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: u, name: u, password: 'secret123', perms } })).status, 200); return (await api('/api/login', { method: 'POST', body: { username: u, password: 'secret123' } })).j.token; };
  const acct = await mk('acct9', ['add', 'edit', 'split', 'track', 'close', 'debt', 'export']), deler = await mk('deler9', ['edit', 'debt', 'del']);
  const sync = (token, changes) => api('/api/sync', { method: 'POST', token, body: { since: 0, changes } });
  const get = async (coll, id) => ((await sync(admin, [])).j.changes.find(c => c.coll === coll && c.id === id) || {}).data;
  const C = { id: 'cu9', name: 'مشتری نمونه', phone: '0000', txs: [{ id: 1, type: 'in', amount: 100 }, { id: 2, type: 'out', amount: 50 }] };
  await sync(admin, [{ coll: 'custs', id: 'cu9', data: C }]);
  // بازنویسی با نسخه خالی، بدون ردیف‌ها، بی‌نام یا سیستمی = رد
  for (const bad of [{ id: 'cu9' }, { ...C, txs: [C.txs[0]] }, { ...C, name: '' }, { ...C, sys: 'cfg' }]) {
    const r = await sync(acct, [{ coll: 'custs', id: 'cu9', base: C, data: bad }]);
    assert.equal(r.j.rejected.length, 1, JSON.stringify(bad));
  }
  assert.deepEqual(await get('custs', 'cu9'), C, 'customer untouched');
  // کار عادی همچنان مجاز: ردیف تازه، ویرایش تلفن، حذف نرم ردیف (del:true) مثل ویرایش سند
  const C2 = { ...C, phone: '1111', txs: [{ ...C.txs[0], del: true }, C.txs[1], { id: 3, type: 'inv', amount: 70 }] };
  assert.equal((await sync(acct, [{ coll: 'custs', id: 'cu9', base: C, data: C2 }])).j.rejected.length, 0);
  assert.deepEqual(await get('custs', 'cu9'), C2);
  // با مجوز حذف: حذف ردیف مجاز است و نسخه قبلی نگه داشته می‌شود
  const C3 = { ...C2, txs: C2.txs.slice(1) };
  assert.equal((await sync(deler, [{ coll: 'custs', id: 'cu9', base: C2, data: C3 }])).j.rejected.length, 0);
  const { db } = require('../server/server.js');
  const old = db.prepare("SELECT * FROM docs_old WHERE coll='custs' AND id='cu9' ORDER BY n DESC").get();
  assert.ok(old && old.why === 'tx-removed' && JSON.parse(old.data).txs.length === 3, 'previous copy kept');
  assert.equal((await sync(deler, [{ coll: 'custs', id: 'cu9', data: null }])).j.rejected.length, 0);
  assert.equal(db.prepare("SELECT why FROM docs_old WHERE coll='custs' AND id='cu9' ORDER BY n DESC").get().why, 'delete');

  // واریزی: خالی کردن بدون مجوز حذف رد؛ ویرایش عادی مجاز
  const E = { id: 9901, name: 'واریزی نمونه', amount: 5000000, iban: 'IR000000000000000000000000', settles: [] };
  await sync(admin, [{ coll: 'entries', id: '9901', data: E }]);
  assert.equal((await sync(acct, [{ coll: 'entries', id: '9901', base: E, data: { id: 9901 } }])).j.rejected.length, 1);
  assert.equal((await sync(acct, [{ coll: 'entries', id: '9901', base: E, data: { ...E, amount: '' } }])).j.rejected.length, 1);
  assert.deepEqual(await get('entries', '9901'), E);
  assert.equal((await sync(acct, [{ coll: 'entries', id: '9901', base: E, data: { ...E, name: 'نام تازه', amount: 6000000 } }])).j.rejected.length, 0);

  // سطل زباله: حذف دائمی فقط با مجوز حذف
  await sync(admin, [{ coll: 'trash', id: 'tr9', data: { id: 'tr9', item: { name: 'x' } } }]);
  assert.equal((await sync(acct, [{ coll: 'trash', id: 'tr9', data: null }])).j.rejected.length, 1);
  assert.ok(await get('trash', 'tr9'), 'trash item still there');
  assert.equal((await sync(deler, [{ coll: 'trash', id: 'tr9', data: null }])).j.rejected.length, 0);
  assert.equal(await get('trash', 'tr9'), undefined);
});

test('امنیت v78.9: ورود از پیش‌نمایش githack فقط یک ساعت؛ نشست قدیمی هم با اولین استفاده از آنجا کوتاه می‌شود', async () => {
  const { db } = require('../server/server.js');
  const P = { Origin: 'https://raw.githack.com', 'Content-Type': 'application/json' };
  const exp = tok => Date.parse(db.prepare('SELECT expires_at e FROM sessions WHERE token=?').get(require('node:crypto').createHash('sha256').update(tok).digest('hex')).e);
  const pv = (await (await fetch(base + '/api/login', { method: 'POST', headers: P, body: JSON.stringify({ username: 'boss', password: 'secret123' }) })).json()).token;
  assert.ok(exp(pv) <= Date.now() + 3600e3 + 5e3, 'preview login lasts one hour');
  const main = (await api('/api/login', { method: 'POST', body: { username: 'boss', password: 'secret123' } })).j.token;
  assert.ok(exp(main) > Date.now() + 29 * 864e5, 'real app login still 30 days');
  assert.equal((await fetch(base + '/api/me', { headers: { ...P, Authorization: 'Bearer ' + main } })).status, 200);
  assert.ok(exp(main) <= Date.now() + 3600e3 + 5e3, 'a token used from the preview is cut to one hour');
  assert.equal((await api('/api/me', { token: admin })).status, 200, 'other sessions untouched');
});

test('v90.9 بخش واریزی (splitOf): با مجوز تقسیم ساخته و برداشته می‌شود، فقط با همان شبای واریزی اصلی', async () => {
  const sync = (t, changes) => api('/api/sync', { method: 'POST', token: t, body: { since: 0, changes } });
  const IB = 'IR000000000000000000000071', IB2 = 'IR000000000000000000000072';
  assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: 'splitter', name: 'تقسیم', password: 'secret123', perms: ['split'] } })).status, 200);
  const sp = (await api('/api/login', { method: 'POST', body: { username: 'splitter', password: 'secret123' } })).j.token;
  const root = { id: 'pr1', name: 'فروشنده', amount: 1000, iban: IB, settles: [] };
  assert.equal((await sync(admin, [{ coll: 'entries', id: 'pr1', data: root }])).j.rejected.length, 0);
  // واریزی تازه (بدون splitOf) هنوز «ثبت واریزی» می‌خواهد
  assert.equal((await sync(sp, [{ coll: 'entries', id: 'px1', data: { id: 'px1', name: 'تازه', amount: 5, iban: IB } }])).j.rejected.length, 1, 'plain new entry needs add');
  // بخش با شبای دیگر یا واریزی اصلی ناموجود رد می‌شود
  assert.equal((await sync(sp, [{ coll: 'entries', id: 'pp0', data: { id: 'pp0', splitOf: 'pr1', name: 'فروشنده', amount: 300, iban: IB2 } }])).j.rejected.length, 1, 'other iban rejected');
  assert.equal((await sync(sp, [{ coll: 'entries', id: 'pp9', data: { id: 'pp9', splitOf: 'nope', name: 'فروشنده', amount: 300, iban: IB } }])).j.rejected.length, 1, 'missing root rejected');
  // بخش درست + کم شدن مبلغ اصلی در یک درخواست: هر دو پذیرفته می‌شوند (جمع خانواده ثابت)
  const r = await sync(sp, [{ coll: 'entries', id: 'pr1', base: root, data: { ...root, amount: 700 } }, { coll: 'entries', id: 'pp1', data: { id: 'pp1', splitOf: 'pr1', name: 'فروشنده', amount: 300, iban: IB, settles: [] } }]);
  assert.deepEqual(r.j.rejected || [], []);
  // برداشتن بخش (یکی کردن / مصرف مانده) بدون مجوز «حذف»
  assert.deepEqual((await sync(sp, [{ coll: 'entries', id: 'pp1', data: null }])).j.rejected || [], []);
  // ولی واریزی اصلی را بدون مجوز حذف نمی‌تواند حذف کند
  assert.equal((await sync(sp, [{ coll: 'entries', id: 'pr1', data: null }])).j.rejected.length, 1);
});

test('حذف کاربر: اطلاعاتی که ثبت کرده می‌ماند، فقط ورودش بسته می‌شود', async () => {
  assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: 'gone', name: 'رفتنی', password: 'secret123', perms: ['add', 'edit', 'debt'] } })).status, 200);
  const t = (await api('/api/login', { method: 'POST', body: { username: 'gone', password: 'secret123' } })).j.token;
  await api('/api/sync', { method: 'POST', token: t, body: { since: 0, changes: [{ coll: 'entries', id: 'g1', data: { id: 'g1', name: 'ثبت رفتنی', amount: 100 } }, { coll: 'custs', id: 'gc1', data: { id: 'gc1', name: 'مشتری رفتنی', txs: [{ id: 1, type: 'inv', total: -5 }] } }, { coll: 'audit', id: 'ga1', data: { id: 'ga1', type: 'add', user: 'x', summary: 'ثبت' } }] } });
  const id = (await api('/api/users', { token: admin })).j.users.find(u => u.username === 'gone').id;
  assert.equal((await api('/api/users/' + id, { method: 'DELETE', token: admin })).status, 200);
  assert.equal((await api('/api/sync', { method: 'POST', token: t, body: { since: 0, changes: [] } })).status, 401, 'login of the deleted user is closed');
  const all = (await api('/api/sync', { method: 'POST', token: admin, body: { since: 0, changes: [] } })).j.changes;
  for (const [c, i] of [['entries', 'g1'], ['custs', 'gc1'], ['audit', 'ga1']]) assert.ok(all.some(r => r.coll === c && r.id === i && r.data), c + ' kept');
});

/* v122.3: ساعت کاری، حضور و غیاب، پیام‌رسان */
test('دسترسی بخش‌های تنظیمات: هر کلید فقط همان بخش؛ کاربران و بازگردانی فقط مدیر؛ کاربران قدیمی پیام‌رسان دارند', async () => {
  assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: 'setp', name: 'تنظیم‌دار', password: 'secret123', perms: ['v2', 'v3', 'hrs', 'bkp', 'chg', 'att'] } })).status, 200);
  const t = (await api('/api/login', { method: 'POST', body: { username: 'setp', password: 'secret123' } })).j.token;
  const me = (await api('/api/me', { token: t })).j.user; assert.ok(!me.perms.includes('chat'), 'chat off when not given');
  assert.equal((await api('/api/chat/sync?v=0', { token: t })).status, 403, 'chat closed');
  assert.equal((await api('/api/hours', { method: 'POST', token: t, body: { on: false, adm: [1] } })).status, 200, 'hours with hrs');
  assert.ok((await api('/api/hours', { token: t })).j.users, 'sees users list');
  assert.equal((await api('/api/backups', { token: t })).status, 200, 'backups list with bkp');
  // v133.7 خواسته صاحب اپ، مجوز عمومی پشتیبان، دسترسی به مقصد خصوصی مدیر نمی‌دهد.
  assert.equal((await api('/api/backups', { token: t })).j.dropbox, undefined);
  assert.equal((await api('/api/backup/dropbox', { token: t, method: 'POST', body: {action:'start'} })).status, 403);
  // v133.6 خواسته صاحب اپ، همکار مجاز به پشتیبان می‌تواند نسخهٔ بدون عکس بگیرد.
  const quick = await fetch(base + '/api/backup/data', { headers: { Authorization: 'Bearer ' + t } });
  assert.equal(quick.status, 200); await quick.arrayBuffer();
  assert.equal((await api('/api/backups/motalla-2020-01-01.json.gz?restore=1', { method: 'POST', token: t })).status, 403, 'restore admin only');
  assert.equal((await api('/api/backup/upload?id=abc&i=0&off=0', { method: 'POST', token: t })).status, 403, 'upload admin only');
  assert.equal((await api('/api/users', { token: t })).status, 403, 'users admin only');
  assert.equal((await api('/api/changes', { token: t })).status, 200, 'changes with chg');
  assert.equal((await api('/api/att/list?from=2026-01-01&to=2026-01-02', { token: t })).status, 200, 'att report with att');
  assert.equal((await api('/api/changes', { token: staff })).status, 403, 'staff without chg');
  assert.equal((await api('/api/backups', { token: staff })).status, 403, 'staff without bkp');
  assert.equal((await api('/api/hours', { method: 'POST', token: staff, body: { on: false } })).status, 403, 'staff without hrs');
  assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: 'oldp', name: 'قدیمی', password: 'secret123', perms: ['v2', 'debt', 'doc'] } })).status, 200);
  const t2 = (await api('/api/login', { method: 'POST', body: { username: 'oldp', password: 'secret123' } })).j.token, p2 = (await api('/api/me', { token: t2 })).j.user.perms;
  assert.ok(p2.includes('chat') && p2.includes('sh'), 'saved before v3: chat + conditional gold kept');
  assert.equal((await api('/api/chat/sync?v=0', { token: t2 })).status, 200);
  for (const u of (await api('/api/users', { token: admin })).j.users.filter(x => x.username === 'setp' || x.username === 'oldp')) await api('/api/users/' + u.id, { method: 'DELETE', token: admin });
});
test('ساعت کاری: کاربر بیرون از ساعت قفل است، مدیر نه؛ باز کردن موقت', async () => {
  const P = {}; for (const x of new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date())) P[x.type] = x.value;
  const m = (+P.hour % 24) * 60 + +P.minute, f = (m + 1440 - 60) % 1440, t = (m + 60) % 1440, hh = x => String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0');
  assert.equal((await api('/api/hours', { method: 'POST', token: staff, body: { on: true } })).status, 403);
  const s = await api('/api/hours', { method: 'POST', token: admin, body: { on: true, f: hh(f), t: hh(t), d: [0, 1, 2, 3, 4, 5, 6] } }); assert.equal(s.status, 200); assert.ok(s.j.closed);
  const sy = await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [] } }); assert.equal(sy.status, 423); assert.ok(sy.j.off.until);
  const lg = await api('/api/login', { method: 'POST', body: { username: 'clerk', password: 'secret123' } }); assert.equal(lg.status, 423, 'login closed');
  assert.equal((await api('/api/me', { token: staff })).status, 200, 'state still readable');
  const st = await api('/api/hours', { token: staff }); assert.equal(st.status, 200); assert.ok(st.j.off); assert.equal(st.j.h.ex, undefined, 'staff do not see the exempt list');
  assert.equal((await api('/api/sync', { method: 'POST', token: admin, body: { since: 0, changes: [] } })).status, 200, 'admin always open');
  const me = (await api('/api/me', { token: staff })).j.user;
  assert.equal((await api('/api/hours', { method: 'POST', token: admin, body: { tmp: { uid: me.id } } })).status, 200);
  assert.equal((await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [] } })).status, 200, 'temporarily open');
  await api('/api/hours', { method: 'POST', token: admin, body: { tmp: { uid: me.id, off: 1 }, ex: [me.id] } });
  assert.equal((await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [] } })).status, 200, 'always allowed user');
  await api('/api/hours', { method: 'POST', token: admin, body: { ex: [] } });
  assert.equal((await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [] } })).status, 423);
  assert.equal((await api('/api/hours', { method: 'POST', token: admin, body: { f: '10:00', t: '10:00' } })).status, 400, 'same from/to refused');
  /* v123.1: مدیر دیگر هم می‌تواند طبق ساعت قفل شود؛ خود مدیر ذخیره‌کننده نه؛ همه مدیرها هم نه */
  assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: 'boss2', name: 'مدیر دوم', password: 'secret123', role: 'admin' } })).status, 200);
  const a2 = (await api('/api/login', { method: 'POST', body: { username: 'boss2', password: 'secret123' } })).j.token, a2id = (await api('/api/me', { token: a2 })).j.user.id, a1id = (await api('/api/me', { token: admin })).j.user.id;
  assert.equal((await api('/api/sync', { method: 'POST', token: a2, body: { since: 0, changes: [] } })).status, 200, 'admin free by default');
  const g = await api('/api/hours', { token: admin }); assert.ok(g.j.users.some(u => u.id === a2id && u.role === 'admin'), 'admins listed');
  const s2 = await api('/api/hours', { method: 'POST', token: admin, body: { adm: [a2id, a1id] } }); assert.equal(s2.status, 200); assert.deepEqual(s2.j.h.adm, [a2id], 'own id is never added');
  assert.equal((await api('/api/sync', { method: 'POST', token: a2, body: { since: 0, changes: [] } })).status, 423, 'included admin locked');
  assert.equal((await api('/api/sync', { method: 'POST', token: admin, body: { since: 0, changes: [] } })).status, 200, 'saving admin open');
  await api('/api/hours', { method: 'POST', token: admin, body: { adm: [] } });
  assert.equal((await api('/api/sync', { method: 'POST', token: a2, body: { since: 0, changes: [] } })).status, 200, 'admin free again');
  await api('/api/hours', { method: 'POST', token: admin, body: { on: false } });
  assert.equal((await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [] } })).status, 200);
  const del = (await api('/api/users', { token: admin })).j.users.find(u => u.username === 'boss2'); await api('/api/users/' + del.id, { method: 'DELETE', token: admin });
});
test('حضور و غیاب: فقط داخل محدوده مغازه، ساعت سرور، ورود/خروج به نوبت', async () => {
  assert.equal((await api('/api/att', { method: 'POST', token: staff, body: { kind: 'in', lat: 35.7, lng: 51.4 } })).status, 400, 'off');
  assert.equal((await api('/api/att/cfg', { method: 'POST', token: staff, body: { on: true } })).status, 403);
  assert.equal((await api('/api/att/cfg', { method: 'POST', token: admin, body: { on: true } })).status, 400, 'no location yet');
  assert.equal((await api('/api/att/cfg', { method: 'POST', token: admin, body: { on: true, lat: 35.7, lng: 51.4, r: 80 } })).status, 200);
  assert.equal((await api('/api/att', { method: 'POST', token: staff, body: { kind: 'out', lat: 35.7, lng: 51.4, acc: 10 } })).status, 409, 'out before in');
  assert.equal((await api('/api/att', { method: 'POST', token: staff, body: { kind: 'in', lat: 35.71, lng: 51.4, acc: 10 } })).status, 403, 'far away');
  assert.equal((await api('/api/att', { method: 'POST', token: staff, body: { kind: 'in', lat: 35.7, lng: 51.4, acc: 500 } })).status, 400, 'poor accuracy');
  const a = await api('/api/att', { method: 'POST', token: staff, body: { kind: 'in', lat: 35.7003, lng: 51.4002, acc: 12 } }); assert.equal(a.status, 200); assert.equal(a.j.rec.kind, 'in'); assert.ok(a.j.rec.dist < 60);
  assert.equal((await api('/api/att', { method: 'POST', token: staff, body: { kind: 'in', lat: 35.7, lng: 51.4, acc: 10 } })).j.same, true, 'double tap');
  const o = await api('/api/att', { method: 'POST', token: staff, body: { kind: 'out', lat: 35.7, lng: 51.4, acc: 10 } }); assert.equal(o.status, 200);
  const g = await api('/api/att', { token: staff }); assert.equal(g.j.today.length, 2); assert.equal(g.j.cfg.r, 80);
  const d = g.j.day, L = await api('/api/att/list?from=' + d + '&to=' + d, { token: admin }); assert.equal(L.status, 200); assert.equal(L.j.rows.length, 2);
  assert.equal((await api('/api/att/list?from=' + d + '&to=' + d, { token: staff })).status, 403);
  const me = (await api('/api/me', { token: staff })).j.user;
  // بعد از نیمه‌شب، یک ساعت قبل ممکن است دیروز باشد. گزارش همان روز تهران را بخوان.
  const manualAt = new Date(Date.now() - 3600e3);
  const manualDay = manualAt.toLocaleDateString('sv-SE', { timeZone: 'Asia/Tehran' });
  assert.equal((await api('/api/att/man', { method: 'POST', token: admin, body: { uid: me.id, kind: 'in', at: manualAt.toISOString(), note: 'فراموش کرد' } })).status, 200);
  assert.equal((await api('/api/att/list?from=' + manualDay + '&to=' + manualDay, { token: admin })).j.rows.filter(r => r.man && r.at === manualAt.toISOString()).length, 1);
});
test('حضور بیرون از مغازه: درخواست همکار، اجازه یا رد مدیر', async () => {
  const far = { lat: 35.71, lng: 51.4, acc: 15 };
  const r1 = await api('/api/att/req', { method: 'POST', token: staff, body: { kind: 'in', ...far, note: 'خرید برای مغازه' } }); assert.equal(r1.status, 200); assert.equal(r1.j.req.st, 'w'); assert.ok(r1.j.req.dist > 1000);
  assert.equal((await api('/api/att/req', { method: 'POST', token: staff, body: { kind: 'in', lat: 35.7001, lng: 51.4, acc: 10 } })).status, 409, 'inside = normal check-in');
  assert.equal((await api('/api/att', { token: staff })).j.req.st, 'w');
  const sy = await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [] } }); assert.ok(sy.j.ar && sy.j.ar.v > 0); assert.equal(sy.j.ar.n, undefined, 'staff gets no count');
  assert.equal((await api('/api/sync', { method: 'POST', token: admin, body: { since: 0, changes: [] } })).j.ar.n, 1);
  assert.equal((await api('/api/att/reqs', { token: staff })).status, 403);
  assert.equal((await api('/api/att/req/ok', { method: 'POST', token: staff, body: { n: r1.j.req.n } })).status, 403);
  const L = await api('/api/att/reqs', { token: admin }); assert.equal(L.j.reqs.length, 1); assert.equal(L.j.reqs[0].note, 'خرید برای مغازه');
  const ok = await api('/api/att/req/ok', { method: 'POST', token: admin, body: { n: r1.j.req.n } }); assert.equal(ok.status, 200); assert.equal(ok.j.rec.kind, 'in'); assert.ok(ok.j.rec.man); assert.ok(/^با اجازه/.test(ok.j.rec.note));
  assert.equal((await api('/api/att/req/ok', { method: 'POST', token: admin, body: { n: r1.j.req.n } })).status, 409, 'once');
  let g = await api('/api/att', { token: staff }); assert.equal(g.j.last.kind, 'in'); assert.equal(g.j.req.st, 'ok');
  assert.equal((await api('/api/att/req', { method: 'POST', token: staff, body: { kind: 'in', ...far } })).status, 409, 'already in');
  const r2 = await api('/api/att/req', { method: 'POST', token: staff, body: { kind: 'out', ...far } }); assert.equal(r2.status, 200);
  assert.equal((await api('/api/att/req/no', { method: 'POST', token: admin, body: { n: r2.j.req.n } })).status, 200);
  g = await api('/api/att', { token: staff }); assert.equal(g.j.req.st, 'no'); assert.equal(g.j.last.kind, 'in', 'refused = nothing recorded');
  const r3 = await api('/api/att/req', { method: 'POST', token: staff, body: { kind: 'out', ...far } }); assert.equal(r3.status, 200);
  assert.equal((await api('/api/att', { method: 'POST', token: staff, body: { kind: 'out', lat: 35.7, lng: 51.4, acc: 10 } })).status, 200);
  g = await api('/api/att', { token: staff }); assert.equal(g.j.req.st, 'x', 'normal check-out cancels the request');
  const r4 = await api('/api/att/req', { method: 'POST', token: staff, body: { kind: 'in' } }); assert.equal(r4.status, 200, JSON.stringify(r4.j)); assert.equal(r4.j.req.dist, null, 'no position');
  const c4 = await api('/api/att/req/cancel', { method: 'POST', token: staff, body: { n: r4.j.req.n } }); assert.equal(c4.j.req.st, 'x');
  assert.equal((await api('/api/att/req/ok', { method: 'POST', token: admin, body: { n: r4.j.req.n } })).status, 409, 'cancelled');
  assert.equal((await api('/api/att/reqs', { token: admin })).j.reqs.length, 0);
});
test('پیام‌رسان: گفتگوی دونفره خصوصی، گروه، کانال فقط مدیر می‌نویسد، عکس، ویرایش و حذف', async () => {
  const s0 = await api('/api/chat/sync?v=0', { token: staff }); assert.equal(s0.status, 200);
  const U = s0.j.users, ad = U.find(u => u.username !== 'clerk' && u.role === 'admin'), cl = U.find(u => u.username === 'clerk'), vw = U.find(u => u.username === 'viewer');
  const dm = (await api('/api/chat/dm', { method: 'POST', token: staff, body: { uid: ad.id } })).j.chat; assert.equal(dm.kind, 'dm');
  assert.equal((await api('/api/chat/dm', { method: 'POST', token: admin, body: { uid: cl.id } })).j.chat.id, dm.id, 'same dm both ways');
  const m1 = await api('/api/chat/send', { method: 'POST', token: staff, body: { chat: dm.id, text: 'سلام', cid: 'c1' } }); assert.equal(m1.status, 200);
  assert.equal((await api('/api/chat/send', { method: 'POST', token: staff, body: { chat: dm.id, text: 'سلام', cid: 'c1' } })).j.msg.n, m1.j.msg.n, 'retry does not duplicate');
  assert.equal((await api('/api/chat/hist?chat=' + dm.id, { token: viewer })).status, 404, 'others cannot read a dm');
  assert.ok(!(await api('/api/chat/sync?v=0', { token: viewer })).j.chats.some(c => c.id === dm.id));
  const a1 = await api('/api/chat/sync?v=0', { token: admin }); assert.ok(a1.j.msgs.some(m => m.text === 'سلام'));
  const gr = (await api('/api/chat/new', { method: 'POST', token: staff, body: { kind: 'group', title: 'فروشنده‌ها', members: [ad.id, vw.id] } })).j.chat; assert.equal(gr.members.length, 3);
  assert.equal((await api('/api/chat/new', { method: 'POST', token: staff, body: { kind: 'channel', title: 'اطلاعیه' } })).status, 403, 'only admin makes channels');
  const ch = (await api('/api/chat/new', { method: 'POST', token: admin, body: { kind: 'channel', title: 'اطلاعیه', members: [cl.id] } })).j.chat;
  assert.equal((await api('/api/chat/send', { method: 'POST', token: staff, body: { chat: ch.id, text: 'من؟' } })).status, 403);
  assert.equal((await api('/api/chat/send', { method: 'POST', token: admin, body: { chat: ch.id, text: 'قیمت امروز', img: 'cm:abc123' } })).status, 200);
  const v1 = s0.j.v, inc = await api('/api/chat/sync?v=' + v1, { token: staff });
  assert.ok(inc.j.chats.some(c => c.id === ch.id) && inc.j.msgs.some(m => m.text === 'قیمت امروز' && m.img === 'cm:abc123'));
  assert.equal((await api('/api/chat/edit', { method: 'POST', token: admin, body: { n: m1.j.msg.n, text: 'x' } })).status, 403, 'edit only own');
  assert.equal((await api('/api/chat/edit', { method: 'POST', token: staff, body: { n: m1.j.msg.n, text: 'سلام خوبید؟' } })).j.msg.edited != null, true);
  const v2 = inc.j.v; assert.equal((await api('/api/chat/del', { method: 'POST', token: staff, body: { n: m1.j.msg.n } })).status, 200);
  const inc2 = await api('/api/chat/sync?v=' + v2, { token: admin }); const dl = inc2.j.msgs.find(m => m.n === m1.j.msg.n); assert.ok(dl && dl.del && dl.text === undefined);
  assert.equal((await api('/api/chat/upd', { method: 'POST', token: staff, body: { chat: gr.id, rm: [vw.id] } })).status, 200);
  const vg = await api('/api/chat/sync?v=' + v2, { token: viewer }); assert.ok(vg.j.chats.some(c => c.id === gr.id && c.gone), 'removed member told');
  assert.equal((await api('/api/chat/read', { method: 'POST', token: admin, body: { chat: dm.id, n: m1.j.msg.n } })).status, 200);
});
// v133.4 خواسته صاحب اپ، درخواست شخصی روی صفحهٔ قفل در همان نشست عوض می‌شود.
test('دکمه حضور روی قفل تابع درخواست شخصی است و لغو درخواست، قفل را باز نمی‌کند', async () => {
  const account = { username: 'attcheck', password: 'secret123' };
  const perms = ['debt', 'v2', 'v3', 'v4'];
  await api('/api/users', { method: 'POST', token: admin, body: { ...account, name: 'آزمایشی', perms } });
  const { token, user } = (await api('/api/login', { method: 'POST', body: account })).j;
  const hh = delta => new Date(Date.now() + (210 + delta) * 60000).toISOString().slice(11, 16);
  const post = (path, body) => api(path, { method: 'POST', token: admin, body });
  const att = body => post('/api/att/cfg', body);
  const days = [0, 1, 2, 3, 4, 5, 6];
  try {
    await att({ lat: 35.7, lng: 51.4, on: true, ask: true, must: true });
    await post('/api/hours', { on: true, w: [{ f: hh(-10), t: hh(20), d: days }] });
    for (const disabled of [true, false]) {
      const body = { perms: disabled ? [...perms, 'x:attAsk'] : perms };
      assert.equal((await api('/api/users/' + user.id, { method: 'PATCH', token: admin, body })).status, 200);
      assert.equal((await api('/api/hours', { token })).j.off.attAsk, !disabled);
      const locked = await api('/api/sync', { method: 'POST', token, body: { since: 0, changes: [] } });
      assert.equal(locked.status, 423);
      assert.equal(locked.j.off.attAsk, !disabled);
      assert.equal((await api('/api/att', { token })).j.need, false);
    }
    await att({ ask: false });
    assert.equal((await api('/api/hours', { token })).j.off.attAsk, false);
  } finally {
    await att({ on: false, ask: true, must: false });
    await post('/api/hours', { on: false, w: [{ f: '22:00', t: '09:00', d: days }] });
    await api('/api/users/' + user.id, { method: 'DELETE', token: admin });
  }
});
test('چند بازه بسته، انتخاب کاربر برای هر بازه، خروج خودکار و درخواست دوباره ورود', async () => {
  const P = {}; for (const x of new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date())) P[x.type] = x.value;
  const m = (+P.hour % 24) * 60 + +P.minute, day = `${P.year}-${P.month}-${P.day}`, hh = x => { x = ((x % 1440) + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
  if (m < 40 || m > 1380) return; /* نزدیک نیمه‌شب تهران بازه‌ها به روز دیگر می‌افتند */
  await api('/api/users', { method: 'POST', token: admin, body: { username: 'perw', name: 'بازه‌ای', password: 'secret123' } });
  const staff = (await api('/api/login', { method: 'POST', body: { username: 'perw', password: 'secret123' } })).j.token;
  const sid = (await api('/api/me', { token: staff })).j.user.id, D = [0, 1, 2, 3, 4, 5, 6];
  const far = { f: hh(m + 300), t: hh(m + 360), d: D };
  let r = await api('/api/hours', { method: 'POST', token: admin, body: { on: true, w: [far, { f: hh(m - 10), t: hh(m + 20), d: D, no: [sid] }] } }); assert.equal(r.status, 200); assert.equal(r.j.h.w.length, 2);
  assert.equal((await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [] } })).status, 200, 'not chosen for the closed period');
  const hs = await api('/api/hours', { token: staff }); assert.equal(hs.j.h.mine.length, 1, 'staff sees only own periods'); assert.equal(hs.j.h.w, undefined);
  await api('/api/hours', { method: 'POST', token: admin, body: { w: [far, { f: hh(m - 10), t: hh(m + 20), d: D }] } });
  assert.equal((await api('/api/sync', { method: 'POST', token: staff, body: { since: 0, changes: [] } })).status, 423, 'chosen → locked');
  assert.equal((await api('/api/hours', { method: 'POST', token: admin, body: { w: [{ f: '10:00', t: '10:00', d: D }] } })).status, 400);
  assert.equal((await api('/api/hours', { method: 'POST', token: admin, body: { w: [] } })).status, 400);
  /* خروج خودکار: ورود ۳۰ دقیقه پیش، بازه‌ای که ۲۰ دقیقه پیش شروع و ۵ دقیقه پیش تمام شده */
  await api('/api/att/cfg', { method: 'POST', token: admin, body: { lat: 35.7, lng: 51.4, on: true } });
  assert.equal((await api('/api/att/man', { method: 'POST', token: admin, body: { uid: sid, kind: 'in', at: new Date(Date.now() - 30 * 60e3).toISOString(), day } })).status, 200);
  await api('/api/hours', { method: 'POST', token: admin, body: { w: [far, { f: hh(m - 20), t: hh(m - 5), d: D }] } });
  const g = await api('/api/att', { token: staff }); assert.equal(g.status, 200);
  assert.equal(g.j.last.kind, 'out', 'auto check-out'); assert.equal(g.j.last.by, 'ساعت کاری');
  assert.ok(Math.abs(Date.parse(g.j.last.at) - (Date.now() - 20 * 60e3)) < 90e3, 'at the start of the period');
  assert.equal(g.j.need, true, 'asks again after the period');
  assert.equal((await api('/api/att', { token: staff })).j.today.filter(x => x.by === 'ساعت کاری').length, 1, 'only once');
  assert.equal((await api('/api/att', { token: admin })).j.need, false, 'admin not asked');
  const orig = (await api('/api/me', { token: staff })).j.user.perms;
  for (const hide of [true,false]) {
    const perms = hide ? [...orig, 'x:attAsk'] : orig;
    assert.equal((await api('/api/users/' + sid, { method:'PATCH', token:admin, body:{perms} })).status,200);
    assert.equal((await api('/api/att', {token:staff})).j.need,!hide);
    assert.equal((await api('/api/att/list', {token:staff})).status,403);
  }
  await api('/api/att/cfg', { method: 'POST', token: admin, body: { ask: false } });
  assert.equal((await api('/api/att', { token: staff })).j.need, false, 'ask off');
  assert.equal((await api('/api/att', { token: staff })).j.cfg.ask, false);
  await api('/api/att/cfg', { method: 'POST', token: admin, body: { ask: true, on: false } });
  await api('/api/hours', { method: 'POST', token: admin, body: { on: false, w: [{ f: '22:00', t: '09:00', d: D }] } });
  await api('/api/users/' + sid, { method: 'DELETE', token: admin });
});

test('زبانه بانک: کاربران قدیمی با «بانک‌ها و منابع» زبانه بانک را دارند؛ تازه‌ها فقط اگر داده شود', async () => {
  const mk = async (u, perms) => { assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: u, name: u, password: 'secret123', perms } })).status, 200);
    const t = (await api('/api/login', { method: 'POST', body: { username: u, password: 'secret123' } })).j.token; return (await api('/api/me', { token: t })).j.user.perms; };
  assert.ok((await mk('nbk1', ['v2', 'v3', 'src', 'debt'])).includes('bank'), 'old src user keeps the bank tab');
  assert.ok(!(await mk('nbk2', ['v2', 'v3', 'debt'])).includes('bank'), 'old user without src: no bank tab');
  assert.ok(!(await mk('nbk3', ['v2', 'v3', 'v4', 'src'])).includes('bank'), 'new user: bank only when given');
  const p4 = await mk('nbk4', ['v2', 'v3', 'v4', 'bank']); assert.ok(p4.includes('bank') && !p4.includes('src'), 'bank without src');
});
test('بخش‌های داخل زبانه‌ها: کلیدهای پنهان x: نگه داشته می‌شوند، کلید بی‌ربط نه؛ مدیر هیچ‌کدام را ندارد', async () => {
  assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: 'nsx1', name: 'nsx1', password: 'secret123', perms: ['v2', 'v3', 'v4', 'rep', 'hist', 'x:dep', 'x:r.prof', 'x:hAll', 'x:bad key', 'x:r.toolongkey', 'junk'] } })).status, 200);
  const t = (await api('/api/login', { method: 'POST', body: { username: 'nsx1', password: 'secret123' } })).j.token, p = (await api('/api/me', { token: t })).j.user.perms;
  for (const k of ['x:dep', 'x:r.prof', 'x:hAll', 'rep', 'hist']) assert.ok(p.includes(k), 'keeps ' + k);
  for (const k of ['x:bad key', 'x:r.toolongkey', 'junk']) assert.ok(!p.includes(k), 'drops ' + k);
  const a = (await api('/api/me', { token: admin })).j.user.perms; assert.ok(!a.some(k => k.startsWith('x:')), 'admin sees everything');
});

test('اجازه ساختن حساب تازه برای هر نوع: نوع بسته رد می‌شود (تازه یا عوض کردن نوع)، «مشتری» و حساب‌های قبلی آزاد', async () => {
  assert.equal((await api('/api/users', { method: 'POST', token: admin, body: { username: 'nad1', name: 'nad1', password: 'secret123', perms: ['v2', 'v3', 'v4', 'debt', 'doc', 'docEd', 'cuEd', 'x:add.exp', 'x:add.bank'] } })).status, 200);
  const t = (await api('/api/login', { method: 'POST', body: { username: 'nad1', password: 'secret123' } })).j.token;
  assert.ok((await api('/api/me', { token: t })).j.user.perms.includes('x:add.exp'), 'key kept');
  const put = (id, data, base) => api('/api/sync', { method: 'POST', token: t, body: { since: 0, changes: [{ coll: 'custs', id, data, ...(base ? { base } : {}) }] } });
  let r = await put('ca1', { id: 'ca1', name: 'هزینه برق', grp: 'هزینه', txs: [] }); assert.equal((r.j.rejected || []).length, 1, 'new expense account refused');
  r = await put('ca2', { id: 'ca2', name: 'بانک تازه', grp: 'بانک', txs: [] }); assert.equal((r.j.rejected || []).length, 1, 'new bank account refused');
  r = await put('ca3', { id: 'ca3', name: 'همکار', grp: 'همکار', txs: [] }); assert.deepEqual(r.j.rejected || [], [], 'allowed type');
  r = await put('ca4', { id: 'ca4', name: 'مشتری خودکار', grp: '', txs: [] }); assert.deepEqual(r.j.rejected || [], [], 'customer always allowed on the server');
  const b4 = { id: 'ca4', name: 'مشتری خودکار', grp: '', txs: [] };
  r = await put('ca4', { ...b4, grp: 'هزینه' }, b4); assert.equal((r.j.rejected || []).length, 1, 'changing type to a closed one refused');
  /* حسابی که مدیر از نوع بسته ساخته: کارمند ویرایشش می‌کند */
  const ex = { id: 'ca5', name: 'هزینه آب', grp: 'هزینه', txs: [] };
  assert.deepEqual((await api('/api/sync', { method: 'POST', token: admin, body: { since: 0, changes: [{ coll: 'custs', id: 'ca5', data: ex }] } })).j.rejected || [], []);
  r = await put('ca5', { ...ex, note: 'ویرایش' }, ex); assert.deepEqual(r.j.rejected || [], [], 'editing an existing closed-type account is fine');
  r = await api('/api/sync', { method: 'POST', token: admin, body: { since: 0, changes: [{ coll: 'custs', id: 'ca6', data: { id: 'ca6', name: 'بانک مدیر', grp: 'بانک', txs: [] } }] } }); assert.deepEqual(r.j.rejected || [], [], 'admin makes any type');
});

test('پشتیبان کامل روی سرور ساخته و با لینک موقت (با ادامه دانلود) گرفته می‌شود؛ کوچک کردن عکس‌ها', async () => {
  const zlib = require('node:zlib');
  const big = 'data:image/jpeg;base64,' + 'A'.repeat(4000);
  assert.equal((await api('/api/img/bkfull1', { method: 'PUT', token: admin, body: { data: big } })).status, 200);
  const mk = await api('/api/backup/make', { method: 'POST', token: admin, body: {} }); assert.equal(mk.status, 200); assert.ok(mk.j.full);
  let f = mk.j.full; for (let i = 0; i < 100 && f.state === 'build'; i++) { await new Promise(r => setTimeout(r, 50)); f = (await api('/api/backup/make', { token: admin })).j.full; }
  assert.equal(f.state, 'ready'); assert.ok(f.url && /^\/api\/backup\/dl\/[a-f0-9]{36}$/.test(f.url));
  const r = await fetch(base + f.url); assert.equal(r.status, 200); assert.equal(r.headers.get('accept-ranges'), 'bytes');
  const buf = Buffer.from(await r.arrayBuffer()); assert.equal(+r.headers.get('content-length'), buf.length);
  const j = JSON.parse(zlib.gunzipSync(buf).toString('utf8')); assert.equal(j.kind, 'full'); assert.ok(j.imgs.some(x => x.k === 'bkfull1' && x.data === big));
  const pr = await fetch(base + f.url, { headers: { Range: 'bytes=10-29' } }); assert.equal(pr.status, 206); assert.ok(Buffer.from(await pr.arrayBuffer()).equals(buf.subarray(10, 30)));
  assert.ok((await api('/api/backups', { token: admin })).j.lastDl, 'دانلود کامل ثبت شد');
  assert.equal((await fetch(base + '/api/backup/dl/' + 'a'.repeat(36))).status, 410);
  assert.equal((await api('/api/backup/make', { method: 'POST', token: staff, body: {} })).status, 403);
  assert.equal((await api('/api/backup/drop', { method: 'POST', token: admin, body: {} })).status, 200);
  assert.equal((await fetch(base + f.url)).status, 410, 'بعد از پاک کردن، لینک کار نمی‌کند');
  // کوچک کردن: فقط مدیر، فقط کوچک‌تر، فقط اگر عکس از لحظه خواندن عوض نشده باشد
  const sc = await api('/api/imgs/scan?n=60', { token: admin }); assert.equal(sc.status, 200); const row = sc.j.rows.find(x => x.k === 'bkfull1'); assert.ok(row && row.n === big.length);
  assert.equal((await api('/api/imgs/scan', { token: staff })).status, 403);
  const small = 'data:image/jpeg;base64,' + 'B'.repeat(1000);
  assert.equal((await api('/api/imgs/compact', { method: 'POST', token: admin, body: { k: 'bkfull1', data: small, at: '2000-01-01' } })).j.why, 'changed');
  assert.equal((await api('/api/imgs/compact', { method: 'POST', token: admin, body: { k: 'bkfull1', data: big + 'AA', at: row.at } })).j.why, 'big');
  const ok = await api('/api/imgs/compact', { method: 'POST', token: admin, body: { k: 'bkfull1', data: small, at: row.at } }); assert.equal(ok.j.ok, true);
  assert.equal((await api('/api/img/bkfull1', { token: admin })).j.data, small);
  assert.equal((await api('/api/imgs/scan?n=60', { token: admin })).j.rows.find(x => x.k === 'bkfull1').at, row.at, 'زمان عکس عوض نمی‌شود');
});

test('ورود با کد پیامکی: کد، کد اشتباه، ارسال دوباره، اثر انگشت، دیدن کد توسط مدیر، مدیر بدون پیامک', async () => {
  const mk = b => api('/api/users', { method: 'POST', token: admin, body: { name: 'پیامکی', password: 'secret123', perms: ['add'], ...b } });
  assert.equal((await mk({ username: 'otpx', phone: '12345' })).status, 400, 'شماره خراب');
  assert.equal((await mk({ username: 'otpx', otp: true })).status, 400, 'کد پیامکی بدون شماره');
  const c = await mk({ username: 'otpu', phone: '+98 ۹۱۲ ۰۰۰ ۰۰۰۱', otp: true }); assert.equal(c.status, 200);
  assert.equal(c.j.user.phone, '09120000001'); assert.equal(c.j.user.otp, true);
  const last = () => smsFake[smsFake.length - 1];
  const login = () => api('/api/login', { method: 'POST', body: { username: 'otpu', password: 'secret123' } });
  let l = await login(); assert.equal(l.status, 200); assert.ok(!l.j.token, 'بدون کد نشست نمی‌دهد'); assert.ok(l.j.otp && l.j.otp.t);
  assert.equal(l.j.otp.ph, '0912•••0001'); assert.equal(l.j.otp.ok, true); assert.equal(last().ph, '09120000001');
  const code = last().code, t = l.j.otp.t, bad = code === '11111' ? '22222' : '11111';
  const w = await api('/api/login/otp', { method: 'POST', body: { t, code: bad } }); assert.equal(w.status, 400); assert.equal(w.j.left, 4);
  assert.equal((await api('/api/login/otp/re', { method: 'POST', body: { t } })).status, 429, 'ارسال دوباره زودتر از یک دقیقه');
  const pend = await api('/api/otp', { token: admin }); assert.equal(pend.status, 200); assert.equal(pend.j.on, true); assert.ok(pend.j.pend.some(x => x.username === 'otpu' && x.code === code), 'مدیر کد را می‌بیند');
  assert.equal((await api('/api/otp', { token: staff })).status, 403);
  const fa = code.replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const ok = await api('/api/login/otp', { method: 'POST', body: { t, code: fa } }); assert.equal(ok.status, 200); assert.ok(ok.j.token);
  const tok = ok.j.token; assert.equal((await api('/api/me', { token: tok })).status, 200);
  assert.equal((await api('/api/login/otp', { method: 'POST', body: { t, code } })).status, 410, 'کد یک بار مصرف');
  // همان گوشی با نشست معتبر (وصل کردن Face ID) کد نمی‌خواهد
  const re = await api('/api/login', { method: 'POST', token: tok, body: { username: 'otpu', password: 'secret123' } }); assert.ok(re.j.token);
  // ۵ بار اشتباه = ورود باطل
  l = await login(); let r; for (let i = 0; i < 5; i++) r = await api('/api/login/otp', { method: 'POST', body: { t: l.j.otp.t, code: last().code === '11111' ? '22222' : '11111' } });
  assert.equal(r.status, 410);
  // اثر انگشت هم کد می‌خواهد
  const en = await api('/api/bio/enroll', { method: 'POST', token: tok, body: {} }); assert.equal(en.status, 200);
  const b = await api('/api/bio/login', { method: 'POST', body: { id: en.j.id, secret: en.j.secret } }); assert.equal(b.status, 200); assert.ok(!b.j.token && b.j.otp);
  assert.ok((await api('/api/login/otp', { method: 'POST', body: { t: b.j.otp.t, code: last().code } })).j.token);
  // پنل پیامک کار نکند: همکار پشت در می‌ماند ولی مدیر کدش را می‌بیند؛ مدیر خودش بدون کد وارد می‌شود
  process.env.SMS_FAKE_FAIL = '1';
  try {
    l = await login(); assert.equal(l.j.otp.ok, false); assert.ok(l.j.otp.err);
    const pc = (await api('/api/otp', { token: admin })).j.pend.find(x => x.username === 'otpu'); assert.ok(pc && pc.code && !pc.ok);
    assert.ok((await api('/api/login/otp', { method: 'POST', body: { t: l.j.otp.t, code: pc.code } })).j.token);
    const me = (await api('/api/me', { token: admin })).j.user;
    assert.equal((await api('/api/users/' + me.id, { method: 'PATCH', token: admin, body: { phone: '09120000009', otp: true } })).status, 200);
    const al = await api('/api/login', { method: 'POST', body: { username: 'boss', password: 'secret123' } }); assert.ok(al.j.token, 'مدیر پشت در نمی‌ماند');
    assert.equal((await api('/api/users/' + me.id, { method: 'PATCH', token: admin, body: { otp: false } })).status, 200);
  } finally { delete process.env.SMS_FAKE_FAIL; }
  // خاموش کردن با «دوباره با پیامک»: نشست‌های قبلی باطل
  const uid = c.j.user.id;
  assert.equal((await api('/api/users/' + uid, { method: 'PATCH', token: admin, body: { otp: true, kick: true } })).status, 200);
  assert.equal((await api('/api/me', { token: tok })).status, 401);
  assert.equal((await api('/api/users/' + uid, { method: 'PATCH', token: admin, body: { phone: '' } })).status, 400, 'روشن است؛ شماره پاک نمی‌شود');
  assert.equal((await api('/api/users/' + uid, { method: 'PATCH', token: admin, body: { phone: '', otp: false } })).status, 200);
  assert.equal((await api('/api/users/' + uid, { method: 'PATCH', token: admin, body: { otp: true } })).status, 400, 'بدون شماره روشن نمی‌شود');
  const t2 = await api('/api/otp/test', { method: 'POST', token: admin, body: { phone: '09120000002' } }); assert.equal(t2.j.ok, true); assert.equal(last().ph, '09120000002');
});

test('مدیر قابل تنظیم فقط دسترسی‌های انتخاب‌شده را دارد و جای آخرین مدیر کل را نمی‌گیرد', async () => {
  const account = { username: 'testmanager', password: 'secret123' };
  const created = await api('/api/users', { method:'POST', token:admin, body:{...account,name:'مدیر آزمایشی',role:'manager',perms:['att']} });
  assert.equal(created.status,200);
  assert.equal(created.j.user.role,'manager');
  const token=(await api('/api/login',{method:'POST',body:account})).j.token;
  const report='/api/att/list?from=2026-01-01&to=2026-01-02';
  assert.equal((await api(report,{token})).status,200);
  assert.equal((await api('/api/users',{token})).status,403);
  const path='/api/users/'+created.j.user.id;
  assert.equal((await api(path,{method:'PATCH',token:admin,body:{perms:[]}})).status,200);
  assert.equal((await api(report,{token})).status,403);
  const self=(await api('/api/me',{token:admin})).j.user;
  assert.equal((await api('/api/users/'+self.id,{method:'PATCH',token:admin,body:{role:'manager'}})).status,400);
  assert.equal((await api(path,{method:'DELETE',token:admin})).status,200);
});

test('افتتاح هم‌زمان دو حساب با یک شماره پیشنهادی و ارسال مجدد', async () => {
  const account = (id, name) => ({ coll:'custs',id,data:{id,name,cno:810001,txs:[]} });
  const a=account('81001','مشتری اول'), b=account('81002','مشتری دوم');
  const sync = (token,changes) => api('/api/sync',{method:'POST',token,body:{since:0,changes}});
  const read = (response,id) => response.j.changes.find(r=>r.coll==='custs' && r.id===id).data;
  const u = await api('/api/users',{method:'POST',token:admin,body:{username:'cashdesk',name:'پرسنل آزمایش',password:'secret123',perms:['cuEd']}});
  const other=(await api('/api/login',{method:'POST',body:{username:'cashdesk',password:'secret123'}})).j.token;
  const pair=await Promise.all([sync(admin,[a]),sync(other,[b])]);
  for(const r of pair)assert.deepEqual(r.j.rejected,[]);
  const nums=pair.map((r,i)=>read(r,[a,b][i].id).cno);
  assert.deepEqual([...nums].sort(),[810001,810002]);
  const again=await sync(admin,[a,b,account('81003','سوم'),account('81004','چهارم')]);
  assert.deepEqual([a,b].map(x=>read(again,x.id).cno),nums);
  assert.equal(read(again,'81003').cno,810003);
  assert.equal(read(again,'81004').cno,810004);
  assert.equal(read(again,b.id).name,b.data.name);
  await api('/api/users/'+u.j.user.id,{method:'DELETE',token:admin});
});

test('رزرو هم‌زمان کد چاپ، تکرار چاپ و ثبت معکوس', async () => {
  const reserve=body=>api('/api/invoice-number',{method:'POST',token:admin,body});
  const refs=['a'.repeat(32),'b'.repeat(32)];
  const pair=await Promise.all(refs.map(ref=>reserve({ref,max:3913})));
  const nums=pair.map(r=>r.j.no);
  assert.deepEqual(nums.slice().sort((a,b)=>a-b),[3914,3915]);
  assert.equal((await reserve({ref:refs[0],max:4000})).j.no,nums[0]);
  for(const i of [1,0,2]){
    const id=String(83000+i),t={type:'inv',id:900+i,no:nums[i]||3916,printRef:refs[i]};
    const r=await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes:[{coll:'custs',id,data:{id,name:'آزمایش',txs:[t]}}]}});
    assert.deepEqual(r.j.rejected,[]);
    const query={cu:id,tx:t.id,no:t.no};
    assert.equal((await reserve(query)).j.no,t.no);
    assert.equal((await reserve(query)).j.no,t.no);
    assert.equal((await reserve({...query,no:t.no+1})).status,409);
  }
  assert.equal((await reserve({ref:'c'.repeat(32),max:1000})).j.no,3917);
});

test('فیلم سند خصوصی است و پیوست قبلی جایگزین نمی‌شود',async()=>{
  const url=base+'/api/doc-film/'+'ab'.repeat(16);
  const bytes=Buffer.from('1a45dfa3000000000000000000000000','hex');
  const get=token=>fetch(url,{headers:{Authorization:'Bearer '+token}});
  const post=token=>fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'video/webm'},body:bytes});
  assert.equal((await post(admin)).status,200);
  assert.equal((await post(admin)).status,409);
  assert.equal((await get(viewer)).status,404);
  assert.deepEqual(Buffer.from(await (await get(admin)).arrayBuffer()),bytes);
});

test('ویرایش همزمان مبلغ واریزی و حفظ ویرایش مستقل', async () => {
  const id='test-amount-98', old={id,amount:2000,name:'نمونه'};
  const put=async(data,base)=> (await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes:[{coll:'entries',id,base,data}]}})).j;
  await put(old,null);
  await put({...old,amount:4000},old);
  const conflict=await put({...old,amount:6000},old);
  assert.match(conflict.rejected[0].why,/هم‌زمان/);
  assert.equal(conflict.changes.find(x=>x.id===id).data.amount,4000);
  const independent=await put({...old,name:'تازه'},old);
  const row=independent.changes.find(x=>x.id===id).data;
  assert.equal(row.amount,4000);
  assert.equal(row.name,'تازه');
});

test('تنظیمات چاپ فقط با مجوز inv و مستقل از تغییر کالا',async()=>{
  const make=async(username,perms)=>{
    const created=await api('/api/users',{method:'POST',token:admin,body:{name:username,username,password:'secret123',perms}});
    assert.equal(created.status,200);
    return (await api('/api/login',{method:'POST',body:{username,password:'secret123'}})).j.token
  };
  const limited=await make('printlimited',['debt','goods','del','export']),allowed=await make('printeditor',['inv']);
  const id='print-config-test',base={id,sys:'cfg',inv:{all:{pski:101}},shop:{nm:'نمونه'},stm:{},goods:[]};
  const save=async(token,prev,data,key=id)=>{
    const res=await api('/api/sync',{method:'POST',token,body:{since:0,changes:[{coll:'custs',id:key,base:prev,data}]}});
    assert.equal(res.status,200);return res.j.rejected||[]
  };
  assert.equal((await save(limited,null,base)).length,1);
  assert.deepEqual(await save(allowed,null,base),[]);
  // v135.3 خواسته صاحب اپ، همکار با مجوز چاپ یا سند هم نمی‌تواند تأیید مدیر را ایجاد کند
  const prefs={...base,docRules:{temporary:false}};
  assert.equal((await save(allowed,base,prefs)).length,1);
  assert.deepEqual(await save(admin,base,prefs),[]);
  assert.equal((await save(limited,prefs,base)).length,1);
  for(const data of [null,{...base,del:true},{...base,inv:{}},{...base,stm:{size:2}},{...base,shop:{}}])
    assert.equal((await save(limited,base,data)).length,1);
  assert.deepEqual(await save(allowed,base,{...base,inv:{all:{pski:103}}}),[]);
  assert.deepEqual(await save(limited,base,{...base,goods:['نمونه']}),[]);
  const res=await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes:[]}});
  const cfg=res.j.changes.find(x=>x.id===id).data;
  assert.equal(cfg.inv.all.pski,103);assert.equal(cfg.goods.length,1);
  assert.equal(cfg.docRules.temporary,false);
  const k='review-test',t={id:123,type:'inv',no:10001,total:120,pays:[],items:[],xr:[]};
  const normal={id:k,name:'آزمون تأیید مدیر',txs:[t]};
  const flag={...t,review:{by:'مدیر',issues:[{code:'buy',title:'خرید',text:'آزمون'}]}},marked={...normal,txs:[flag]};
  assert.deepEqual(await save(allowed,null,normal,k),[]);
  assert.equal((await save(allowed,normal,marked,k)).length,1);
  assert.deepEqual(await save(admin,normal,marked,k),[]);
  assert.equal((await save(allowed,marked,normal,k)).length,1);
  const edit={...normal,txs:[{...flag,del:true},{...t,id:124,edOf:123}]};
  assert.equal((await save(allowed,marked,edit,k)).length,1);
  assert.deepEqual(await save(admin,marked,edit,k),[]);
});

test('چاپ دوباره سند ۴۱۰۸ پس از همگام‌سازی نسخه فاقد شناسه چاپ', async () => {
  const id='9104108',t={type:'inv',id:1799000000004108,no:4108,pays:[],items:[]};
  const sync=async(base,data)=>{
    const r=await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes:[{coll:'custs',id,base,data}]}});
    assert.deepEqual(r.j.rejected,[]);
  };
  const print=no=>api('/api/invoice-number',{method:'POST',token:admin,body:{cu:id,tx:t.id,no}});
  const c={id,name:'نمونه چاپ',txs:[t]};
  await sync(undefined,c);
  const first=await print(4108);
  assert.equal(first.status,200);
  const printed={...c,txs:[{...t,printRef:first.j.ref}]};
  await sync(printed,c);
  const again=await print(4108);
  const changed={...c,txs:[{...t,no:4109}]};
  await sync(c,changed);
  const mismatch=await print(4109);
  assert.equal(mismatch.status,200);
  assert.equal(mismatch.j.no,4109);
  assert.notEqual(mismatch.j.ref,first.j.ref);
  assert.deepEqual(again.j,first.j);
  assert.equal((await print(4108)).status,409);
  assert.deepEqual((await print(4109)).j,mismatch.j);
  const other={...c,txs:[{...t,id:555}]};
  await sync(changed,other);
  const conflict=await api('/api/invoice-number',{method:'POST',token:admin,body:{cu:id,tx:555,no:4108}});
  assert.equal(conflict.j.reserved,true);
  const edited={...c,txs:[{...t,del:true},{...t,id:556,edOf:t.id}]};
  await sync(other,edited);
  const repeat=await api('/api/invoice-number',{method:'POST',token:admin,body:{cu:id,tx:556,no:4108}});
  assert.deepEqual(repeat.j,first.j);
});

test('گزارش شخصی به ثبت‌کننده، روز سند و دسترسی مشتریان محدود است',async()=>{
  const day='2026-03-20',id='my-trade-customer',perms=['debt','v2','v3','v4'];
  const create=async username=>{
    const body={username,name:'کاربر گزارش',perms,password:'secret123'};
    const a=await api('/api/users',{method:'POST',token:admin,body});
    assert.equal(a.status,200);
    return a.j.user.id
  };
  const uid=await create('trader141');
  const token=(await api('/api/login',{method:'POST',body:{username:'trader141',password:'secret123'}})).j.token;
  const report=token=>api('/api/my-trades',{method:'POST',token,body:{day,customers:[id,id],uid:999}});
  const t={type:'inv',date:day,by:'کاربر گزارش',items:[{tot:100}]};
  const data={id,name:'آزمایشی',grp:'مشتری',txs:[
    {...t,id:1,authorId:uid,by:'نام قدیمی',del:true},
    {...t,id:2,by:'ویرایشگر',edOf:1},
    {...t,id:3,authorId:999},
    {...t,id:4,date:'2026-03-19'},
    {...t,id:5,draft:true},
    {...t,id:6},
    {...t,id:7,lk:{cu:'other'}},
    {...t,id:8,by0:'ثبت کننده دیگر'}
  ]};
  const sync=await api('/api/sync',{method:'POST',token:admin,body:{changes:[{coll:'custs',id,data}]}});
  assert.equal(sync.status,200);
  assert.equal((await report(viewer)).status,403);
  assert.deepEqual((await report(token)).j.docs,[[id,'2'],[id,'6']]);
  const changed={...data,txs:data.txs.map(t=>t.id===3?{...t,authorId:uid}:t)};
  const edit=await api('/api/sync',{method:'POST',token,body:{changes:[{coll:'custs',id,base:data,data:changed}]}});
  assert.equal(edit.j.rejected.length,1);
  assert.deepEqual((await report(token)).j.docs,[[id,'2'],[id,'6']]);
  await create('trader142');
  const same=await report(token);
  assert.deepEqual(same.j.docs,[[id,'2']]);
  assert.equal(same.j.ambiguous,true);
  const off=await api('/api/users/'+uid,{method:'PATCH',token:admin,body:{perms:[...perms,'x:myTrade']}});
  assert.equal(off.status,200);
  assert.equal((await report(token)).status,403);
});

// v132.4 خواسته صاحب اپ، مجوز یک حساب همکار و بازپس‌گیری آن در همگام‌سازی و گزارش
test('دسترسی به یک همکار، بدون دسترسی به همکار دیگر یا امکان تغییر مجوز',async()=>{
  const username='onePeer154',password='secret123',day='2026-03-20';
  const create=await api('/api/users',{method:'POST',token:admin,body:{name:'همکار منتخب',username,password,perms:['debt','doc','docEd','del','inv','v2','v3','v4','x:add.col']}});
  assert.equal(create.status,200);
  const uid=create.j.user.id,token=(await api('/api/login',{method:'POST',body:{username,password}})).j.token;
  const sync=async(token,changes=[],more={})=>{
    const r=await api('/api/sync',{method:'POST',token,body:{changes,...more}});
    assert.equal(r.status,200);return r.j
  };
  const doc=(s,id)=>s.changes.find(ch=>ch.id===id&&ch.coll==='custs')?.data;
  const put=(data,base=null)=>({coll:'custs',id:(data||base).id,base,data});
  const base=(await sync(admin)).changes.find(ch=>ch.data?.sys==='cfg')?.data||{id:'one-cfg',sys:'cfg'};
  const a={id:'one-a',name:'اول',grp:'همکار',txs:[{id:12,type:'inv',no:99100,authorId:uid,date:day}]};
  const b={...a,id:'one-b',name:'دوم'},cfg={...base,gac:{...base.gac,'همکار':[uid]},gacOne:{[uid]:{[a.id]:true}}};
  assert.deepEqual((await sync(admin,[put(cfg,base),put(a),put(b)])).rejected,[]);
  const before=await sync(token),closed=doc(before,b.id);
  assert.equal(doc(before,a.id).name,a.name);assert.equal(closed.sys,'gacHidden');assert.equal(closed.name,undefined);assert.deepEqual(closed.txs,[]);assert.equal(closed.gacHigh,99100);
  assert.equal(doc(await sync(admin),b.id).name,b.name);
  const report=async()=>(await api('/api/my-trades',{method:'POST',token,body:{day,customers:[a.id,b.id]}})).j.docs;
  assert.deepEqual(await report(),[[a.id,'12']]);
  const edited={...a,txs:[...a.txs,{id:13,type:'inv',authorId:uid,date:day}]};
  assert.deepEqual((await sync(token,[put(edited,a)])).rejected,[]);
  for(const change of [put({...b,grp:'مشتری'},b),put(null,b),put({...cfg,gacOne:{[uid]:{[b.id]:true}}},cfg),put({...cfg,gac:{}},cfg),put(null,cfg),put({id:'extra-peer-config',sys:'cfg'}),put({...b,id:'one-c'})]){
    const r=await sync(token,[change]);assert.equal(r.rejected.length,1);assert.equal(doc(r,b.id).sys,'gacHidden')
  }
  const swap={...cfg,gacOne:{[uid]:{[b.id]:true}}};
  await sync(admin,[put(swap,cfg)]);
  const after=await sync(token,[],{since:before.ver,peerScope:before.peerScope});
  assert.ok(after.full);assert.equal(doc(after,b.id).name,b.name);assert.equal(doc(after,a.id).sys,'gacHidden');
  assert.deepEqual(await report(),[[b.id,'12']]);
  const delta=await sync(token,[],{since:after.ver,peerScope:after.peerScope});assert.equal(delta.full,false);
  await sync(admin,[put(base,swap)]);
});

// v133.1 خواسته صاحب اپ، انتخاب تکی در همهٔ گروه‌ها با حفظ دسترسی‌های قبلی
test('انتخاب تکی در گروه‌های مختلف به گروه دیگر یا ساخت حساب قلک مجوز نمی‌دهد',async()=>{
  const username='oneAccount1331',password='secret123';
  const create=await api('/api/users',{method:'POST',token:admin,body:{name:'کاربر آزمایشی',username,password,perms:['debt','cuEd','doc','docEd','x:add.qlk']}});
  assert.equal(create.status,200);
  const uid=create.j.user.id,token=(await api('/api/login',{method:'POST',body:{username,password}})).j.token;
  const sync=async(token,changes=[],more={})=>{
    const r=await api('/api/sync',{method:'POST',token,body:{changes,...more}});
    assert.equal(r.status,200);return r.j
  };
  const doc=(s,id)=>s.changes.find(ch=>ch.id===id&&ch.coll==='custs')?.data;
  const put=(data,base=null)=>({coll:'custs',id:data.id,base,data});
  const base=(await sync(admin)).changes.find(ch=>ch.data?.sys==='cfg')?.data||{id:'one-cfg',sys:'cfg'};
  const groups=['مشتری','همکار','بانک','هزینه','سرمایه','ذوب','حساب داخلی','قلک','نمونه','-'];
  const list=groups.map((g,i)=>({id:'acct-'+i,name:'منتخب '+i,grp:g==='-'?'':g,txs:[]}));
  const others=list.map(c=>({...c,id:c.id+'-x'}));
  const grants=Object.fromEntries(list.map((c,i)=>[c.id,groups[i]==='همکار'?true:groups[i]]));
  const cfg={...base,gac:Object.fromEntries(groups.map(g=>[g,[uid]])),gacOne:{[uid]:grants}};
  assert.deepEqual((await sync(admin,[put(cfg,base),...[...list,...others].map(c=>put(c))])).rejected,[]);
  try{
    const before=await sync(token);
    for(const c of list)assert.equal(doc(before,c.id).name,c.name);
    for(const c of others)assert.equal(doc(before,c.id).sys,'gacHidden');
    const changed={...list[0],grp:'ذوب'};
    assert.equal((await sync(token,[put({...others[0],name:'دیگر'},others[0]),put({...list[7],id:'no-qlk'}),put(changed,list[0])])).rejected.length,3);
    const next={...cfg,gacOne:{[uid]:{...grants}}};delete next.gacOne[uid][list[7].id];
    assert.deepEqual((await sync(admin,[put(changed,list[0]),put(next,cfg)])).rejected,[]);
    const revoked=await sync(token,[],{since:before.ver,peerScope:before.peerScope});
    assert.ok(revoked.full);
    for(const i of [0,7])assert.equal(doc(revoked,list[i].id).sys,'gacHidden');
    for(const i of [1,5,8,9])assert.equal(doc(revoked,list[i].id).name,list[i].name)
  }finally{await sync(admin,[put(base,doc(await sync(admin),base.id))])}
});

// v133.1 خواسته صاحب اپ، حد پرداخت و کد ملی صاحب حساب مقصد روی سرور
test('واریز تازهٔ مانده بالای یک میلیارد فقط با کد ملی معتبر صاحب حساب ثبت می‌شود',async()=>{
  const send=async(id,amount,extra={})=>{
    const data={id,amount,kind:'buy',wd:{cu:'test',no:65,amt:amount},...extra};
    const r=await api('/api/sync',{method:'POST',token:admin,body:{changes:[{coll:'entries',id,base:null,data}]}});
    assert.equal(r.status,200);return r.j.rejected
  };
  const n=1000000000;
  assert.deepEqual(await send('nid-low',n-1),[]);
  assert.deepEqual(await send('nid-limit',n),[]);
  for(const extra of [{},{nid:'0123456789',holder:'گیرندهٔ دیگر'},{hnid:'0123456788'},{hnid:'1111111111'}]){
    const r=await send('nid-above',n+1,extra);assert.equal(r.length,1);assert.match(r[0].why,/کد ملی/)
  }
  assert.deepEqual(await send('nid-above',n+1,{hnid:'0123456789'}),[]);
});

// v132.5 خواسته صاحب اپ، مجوز حذف و بازگردانی شرح‌ها جداست
test('شرح‌های پیشنهادی فقط با مجوز متناظر حذف یا بازگردانده می‌شوند',async()=>{
  async function login(username,perm){
    const body={name:username,username,password:'secret123',perms:['debt','doc',perm]};
    assert.equal((await api('/api/users',{method:'POST',token:admin,body})).status,200);
    return (await api('/api/login',{method:'POST',body})).j.token
  }
  const del=await login('dsRemove','del'),undo=await login('dsRestore','undo');
  async function sync(token,changes=[]){
    const r=await api('/api/sync',{method:'POST',token,body:{changes}});
    assert.equal(r.status,200);return r.j
  }
  const before=(await sync(admin)).changes.find(c=>c.data?.sys==='cfg').data;
  const after={...before,dsHidden:{'i:متفرقه':{'@پلاک':'پلاک','@زنجیر':'زنجیر'}}};
  const hide={coll:'custs',id:before.id,base:before,data:after};
  const restore={...hide,base:after,data:before};
  assert.equal((await sync(undo,[hide])).rejected.length,1);
  assert.deepEqual((await sync(del,[hide])).rejected,[]);
  assert.equal((await sync(del,[restore])).rejected.length,1);
  assert.deepEqual((await sync(admin)).changes.find(c=>c.data?.sys==='cfg').data.dsHidden,after.dsHidden);
  assert.deepEqual((await sync(undo,[restore])).rejected,[]);
  assert.deepEqual((await sync(admin)).changes.find(c=>c.data?.sys==='cfg').data.dsHidden,before.dsHidden);
});

// v132.6 خواسته صاحب اپ، دو گوشی نمی‌توانند یک مانده را دوبار مصرف کنند.
test('انتقال در همان سند، کنترل تکه و مجوز انبار',async()=>{
  const send=async(data,token=admin,base)=>{
    const r=await api('/api/sync',{method:'POST',token,body:{changes:[{coll:'custs',id:data.id,data,base}]}});
    assert.equal(r.status,200);return r.j.rejected
  };
  const date='2026-03-05',at=date+'T12:15:00.000Z',pc='bar-test-1';
  const c=(id,items,xr=[])=>({id,name:'آزمایش',txs:[{type:'inv',id:id+'-inv',date,at,items,xr,pays:[]}]});
  const bar={a:'gold',t:'in',cat:'آبشده',ay:748,w:20,pid:pc};
  assert.deepEqual(await send(c('stock-input',[],[bar,{...bar,pid:'bar-test-2'},{a:'امامی',t:'in',q:1}])),[]);
  const sale={k:'آبشده',ab:1,pc,ay:748,w:18.7,scrap:{w:1.3}};
  assert.equal((await send(c('too-much',[{...sale,scrap:{w:1.301}}]))).length,1);
  assert.equal((await send(c('negative',[{...sale,scrap:{w:-1}}]))).length,1);
  const a=c('sale-test',[sale]);
  assert.deepEqual(await send(a),[]);
  assert.deepEqual(await send(a),[]);
  assert.equal((await send(c('late-transfer',[{...sale,w:1}]))).length,1);
  assert.equal((await send(c('late-sale',[{...sale,w:1,scrap:undefined}]))).length,1);
  const b=c(a.id,[{...sale,w:18,scrap:{w:2}}]);
  assert.deepEqual(await send(b,admin,a),[]);
  const move={date,at,from:'امامی',n:1,w:8.125,countOnly:true,by:'مدیر'};
  const one={id:'coin-transfer',sys:'stockMove',move,txs:[]};
  const body={username:'warehouseTest',password:'secret123',name:'آزمون',perms:['doc','debt']};
  assert.equal((await api('/api/users',{method:'POST',token:admin,body})).status,200);
  const login=await api('/api/login',{method:'POST',body});
  assert.equal((await send({...one,move:{...move,by:body.name}},login.j.token)).length,1);
  assert.deepEqual(await send(one),[]);
  assert.equal((await send({...one,id:'extra-coin'})).length,1);
});

// v133.9 خواسته صاحب اپ، فرستندهٔ آزمایشی به سرویس بیرونی متصل نمی‌شود.
test('اعلان گوشی، مجوز، فیلتر، حریم خصوصی، خروج و تحویل به مرورگر',async t=>{
  const crypto=require('node:crypto'), receiver=crypto.createECDH('prime256v1');
  const sub={endpoint:'https://fcm.googleapis.com/fcm/send/mock-device',keys:{
    p256dh:receiver.generateKeys('base64url'),auth:crypto.randomBytes(16).toString('base64url')}};
  const calls=[], real=global.fetch;
  let status=201;
  t.mock.method(global,'fetch',async(url,options)=>{
    if(String(url).startsWith(base+'/'))return real(url,options);
    if(url!==sub.endpoint)throw Error('تماس بیرونی مجاز نیست');
    calls.push(options);return new Response(null,{status});
  });
  const post=(path,body,token=admin)=>api('/api/'+path,{method:'POST',token,body});
  const phone=(await post('login',{username:'boss',password:'secret123'})).j.token;
  assert.ok(phone);
  const push=(action,body={})=>post('push',{action,...body},phone);
  const info=async()=>(await api('/api/push',{token:phone})).j;
  assert.equal((await api('/api/push')).status,401);
  assert.equal((await api('/api/push',{token:staff})).status,403);
  const {publicKey,prefs:initial}=await info();
  assert.equal(initial,null);
  const prefs={groups:['dep','chat','photo'],ops:['add','edit','del'],by:false,own:false};
  for(const endpoint of ['http://127.0.0.1','https://fcm.googleapis.com.example.org/fcm/send/1','https://fcm.googleapis.com/other']){
    assert.equal((await push('on',{sub:{...sub,endpoint},prefs})).status,400);
  }
  assert.equal((await push('on',{sub,prefs:{...prefs,groups:[]}})).status,400);
  assert.equal((await post('push',{action:'on',prefs,sub},staff)).status,403);
  assert.equal((await push('on',{sub,prefs})).status,200);
  assert.deepEqual((await info()).prefs,prefs);
  assert.equal((await push('test')).status,200);
  assert.equal((await push('test')).status,429);
  // بررسی سازگاری امضای VAPID و محتوای دریافتی با کلید همین مرورگر ساختگی
  function read(i){
    const {headers,body,redirect}=calls[i];
    assert.equal(redirect,'error');
    assert.equal(headers['Content-Encoding'],'aes128gcm');
    const [,jwt,key]=/^vapid t=(.+), k=(.+)$/.exec(headers.Authorization);
    assert.equal(key,publicKey);
    const raw=Buffer.from(key,'base64url'), [h,p,sig]=jwt.split('.');
    const pub=crypto.createPublicKey({format:'jwk',key:{kty:'EC',crv:'P-256',
      x:raw.subarray(1,33).toString('base64url'),y:raw.subarray(33).toString('base64url')}});
    assert.ok(crypto.verify('sha256',Buffer.from(h+'.'+p),{key:pub,dsaEncoding:'ieee-p1363'},Buffer.from(sig,'base64url')));
    assert.equal(JSON.parse(Buffer.from(p,'base64url')).aud,'https://fcm.googleapis.com');
    assert.equal(body.readUInt32BE(16),4096);assert.equal(body[20],65);
    const salt=body.subarray(0,16),sender=body.subarray(21,86);
    const ikm=crypto.hkdfSync('sha256',receiver.computeSecret(sender),Buffer.from(sub.keys.auth,'base64url'),
      Buffer.concat([Buffer.from('WebPush: info\0'),receiver.getPublicKey(),sender]),32);
    const d=crypto.createDecipheriv('aes-128-gcm',crypto.hkdfSync('sha256',ikm,salt,'Content-Encoding: aes128gcm\0',16),
      crypto.hkdfSync('sha256',ikm,salt,'Content-Encoding: nonce\0',12));
    d.setAuthTag(body.subarray(-16));
    const data=Buffer.concat([d.update(body.subarray(86,-16)),d.final()]);
    assert.equal(data.at(-1),2);
    return JSON.parse(data.subarray(0,-1));
  }
  assert.equal(read(0).test,true);
  async function waitFor(n){
    for(let i=0;i<80&&calls.length<n;i++)await new Promise(r=>setTimeout(r,15));
    await new Promise(r=>setTimeout(r,45));
    assert.equal(calls.length,n);
  }
  const data={id:'pn-entry',name:'محرمانه',amt:111111,iban:'شماره حساب'};
  const change=(x,token=staff,prev)=>post('sync',{changes:[{coll:'entries',id:data.id,data:x,base:prev}]},token);
  assert.deepEqual((await change(data)).j.rejected,[]);
  await post('sync',{pushVisible:true},phone);
  await push('away');
  await waitFor(1);
  const edited={...data,amt:222222};
  assert.deepEqual((await change(edited,staff,data)).j.rejected,[]);
  await waitFor(2);
  assert.deepEqual(read(1),{by:'',body:'ویرایش واریزی یا تسویه',at:read(1).at});
  await change(edited);
  assert.equal((await change(null)).j.rejected.length,1);
  await change(data,admin,edited);
  await waitFor(2);
  const only={...prefs,groups:['doc'],ops:['edit'],by:true,own:true};
  assert.equal((await push('save',{prefs:only})).status,200);
  const c={id:'pn-ct',name:'نام محرمانه',txs:[{id:123,type:'inv',date:'2026-03-05',items:[],xr:[],pays:[]}]};
  const sync=(data,base)=>post('sync',{changes:[{coll:'custs',id:c.id,data,base}]});
  assert.deepEqual((await sync(c)).j.rejected,[]);
  await waitFor(2);
  const v2={...c,txs:[{...c.txs[0],del:true},{...c.txs[0],id:124,edOf:123}]};
  assert.deepEqual((await sync(v2,c)).j.rejected,[]);
  await waitFor(3);
  assert.equal(read(2).body,'ویرایش سند');
  assert.equal(read(2).by,(await api('/api/me',{token:admin})).j.user.name);
  await push('save',{prefs});
  const uid=async token=>(await api('/api/me',{token})).j.user.id;
  const message=async to=>{
    const chat=(await post('chat/dm',{uid:await uid(to)},staff)).j.chat;
    assert.equal((await post('chat/send',{chat:chat.id,text:'متن محرمانه'},staff)).status,200);
  };
  assert.equal((await api('/api/img/cm:7:example',{method:'PUT',token:staff,body:{data:IMG}})).status,200);
  await message(viewer);
  await waitFor(3);
  await message(admin);
  await waitFor(4);
  assert.equal(read(3).body,'ثبت پیام');
  const docs=['pn-other-1','pn-other-2'].map(id=>({id,coll:'entries',data:{id,amt:50}}));
  assert.deepEqual((await post('sync',{changes:docs},staff)).j.rejected,[]);
  await waitFor(5);
  assert.equal(read(4).body,'ثبت ۲ واریزی یا تسویه');
  status=410;
  await change(edited,staff,data);
  await waitFor(6);
  assert.equal((await info()).prefs,null);
  await push('on',{sub,prefs});
  await push('off');
  assert.equal((await info()).prefs,null);
  await push('on',{sub,prefs});
  await push('away');
  await post('logout',{},phone);
  await change(data,staff,edited);
  await waitFor(6);
});

// v135.7 خواسته صاحب اپ، اعلان در پوستهٔ اندروید با دسترسی محدود به همان دستگاه
test('اعلان اندروید، محدودیت دستگاه و رویداد و قطع اشتراک',async()=>{
  const send=(path,body,token)=>api('/api/'+path,{method:'POST',token,body});
  const phone=(await send('login',{username:'boss',password:'secret123'})).j.token;
  const prefs={groups:['account'],ops:['add'],by:false,own:true};
  const action=(action,token=phone)=>send('push',{action,prefs},token);
  const poll=(key,ack=0)=>send('push/android',{ack},key);
  assert.equal((await action('native',staff)).status,403);
  const key=(await action('native')).j.deviceKey;
  assert.match(key,/^[0-9a-f]{64}$/);
  assert.equal((await api('/api/me',{token:key})).status,401);
  assert.equal((await poll(phone)).status,401);
  assert.equal((await api('/api/push',{token:phone})).j.native,true);
  assert.equal((await action('test')).j.native,true);
  await action('away');
  const customer={id:'native-demo',name:'نام محرمانه',txs:[]};
  const change=(data,base)=>send('sync',{changes:[{id:customer.id,coll:'custs',data,base}]},admin);
  await change(customer);
  await change({...customer,name:'نام دوم'},customer);
  const {messages}= (await poll(key)).j;
  assert.equal(messages.length,1);
  assert.equal(messages[0].body,'ثبت حساب');
  assert.equal(messages[0].by,'');
  assert.doesNotMatch(JSON.stringify(messages),/محرمانه/);
  assert.deepEqual((await poll(key)).j.messages,messages);
  assert.deepEqual((await poll(key,messages[0].id)).j.messages,[]);
  await action('off');
  assert.equal((await poll(key)).status,401);
  const renewed=(await action('native')).j.deviceKey;
  assert.notEqual(key,renewed);
  await send('logout',{},phone);
  assert.equal((await poll(renewed)).status,401);
});

// v135.1 خواسته صاحب اپ، دو نسخهٔ رقیب یک فاکتور نباید هر دو در مانده اثر بگذارند.
test('تداخل ردیف‌های سند، ارسال مجدد و حفظ سند مستقل در همان حساب', async () => {
  const cust=(id,txs)=>({coll:'custs',id,data:{id,name:'آزمایش',grp:'مشتری',txs}});
  const inv=(id,k,extra={})=>({id,type:'inv',items:[{k,w:1,ay:750}],xr:[],pays:[],...extra});
  const send=async(...changes)=>(await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes}})).j;
  const live=(res,id)=>res.changes.find(ch=>ch.id===id).data.txs.filter(t=>!t.del);
  const a='conflict-a',b='conflict-b',old=inv(1,'انگشتر'),first=cust(a,[old]),other=cust(b,[]);
  await send(first,other);
  const edit=(id,k,more=[])=>({...cust(a,[{...old,del:true,edBy:1},inv(id,k,{edOf:1}),...more]),base:first.data});
  const winner=edit(2,'النگو');
  await send(winner);
  const retry=await send(winner);
  assert.equal(retry.rejected.length,0);
  assert.deepEqual(live(retry,a).map(t=>t.id),[2]);
  const dep={coll:'entries',id:'conflict-ent',data:{id:'conflict-ent',amount:5000,settles:[]}};
  await send(dep);
  const mirrored={...cust(b,[inv(6,'حواله',{lk:{cu:a,tx:3}})]),base:other.data};
  const link={...dep,base:dep.data,data:{...dep.data,settles:[{id:7,amount:5000,byInv:{cu:a,tx:3}}]}};
  const clash=await send(mirrored,link,edit(3,'گردنبند',[inv(4,'دستبند')]));
  assert.match(clash.rejected.find(ch=>ch.id===a)?.why||'',/هم‌زمان/);
  assert.deepEqual(live(clash,a).map(t=>t.items[0].k).sort(),['النگو','دستبند'].sort());
  assert.deepEqual(live(clash,b),[]);
  assert.deepEqual(clash.changes.find(ch=>ch.id===dep.id).data.settles,[]);
  const id='conflict-direct',base=cust(id,[old]);
  await send(base);
  const overwrite=k=>({...cust(id,[inv(1,k)]),base:base.data});
  await send(overwrite('گردنبند'));
  const r=await send(overwrite('النگو'));
  assert.match(r.rejected[0].why,/هم‌زمان/);
  assert.equal(live(r,id)[0].items[0].k,'گردنبند');
});

// v136.4 خواسته صاحب اپ، همگام‌سازی ناقص نباید خرید یا فروش ثبت‌شده را پاک کند.
test('حفظ معامله در ارسال ناقص، قطع ویرایش و ارسال هم‌زمان سند مستقل',async()=>{
  const id='trade-preserve',day='2026-12-19';
  const sale={id:61,type:'inv',no:5061,date:day,items:[{k:'النگو',w:1,tot:50}],xr:[],pays:[]};
  const buy={...sale,id:62,no:5062,items:[],xr:[{t:'buy',a:'gold',amount:70,w:1,ay:750}]};
  const account=txs=>({id,name:'آزمایش گردش',grp:'مشتری',txs});
  const send=async(base,data)=>{
    const r=await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes:[{coll:'custs',id,base,data}]}});
    assert.equal(r.status,200);
    return {txs:r.j.changes.find(ch=>ch.id===id).data.txs,rejected:r.j.rejected}
  };
  const original=account([sale,buy]);
  assert.deepEqual((await send(null,original)).rejected,[]);
  for(const rows of [[],undefined,null,[sale,{...buy,xr:[]}],[{...sale,items:[]},buy],
    [sale,{...buy,xr:[{}]}],[{...sale,items:[{k:'النگو'}]},buy],
    [sale,{...buy,del:true,edBy:1}],[{...sale,date:''},buy],
    [sale,{...buy,del:true,edBy:1},{...buy,id:64,edOf:buy.id,xr:[]}],
    [sale,{...buy,del:true,edBy:1},{...buy,id:64,edOf:buy.id,xr:[{t:'buy'}]}],
    [sale,{...buy,del:true,edBy:1},{...buy,id:64,edOf:buy.id,date:''}]]){
    const r=await send(original,account(rows));
    assert.deepEqual(r.txs,original.txs);
    assert.equal(r.rejected.length,1)
  }
  const missing=await send(original,null);
  assert.equal(missing.rejected.length,1);assert.deepEqual(missing.txs,original.txs);
  const invalid=await send(null,account([{type:'inv',items:[],xr:[]}]));
  assert.equal(invalid.rejected.length,1);assert.deepEqual(invalid.txs,original.txs);
  const third={...sale,id:63,no:5063},extra=await send(original,account([sale,third]));
  assert.deepEqual(extra.txs.map(t=>t.id).sort(),[61,62,63]);
  assert.equal(extra.rejected.length,1);
  const next=account([{...sale,del:true,edBy:1},buy,third,{...sale,id:64,edOf:sale.id}]);
  const ok=await send(account(extra.txs),next);
  assert.deepEqual(ok.rejected,[]);
  assert.deepEqual(ok.txs.filter(t=>!t.del).map(t=>t.id),[62,63,64]);
  const gone=account(next.txs.map(t=>t===buy?{...t,del:true,delAt:day+'T12:00:00Z',delBy:'مدیر'}:t));
  assert.deepEqual((await send(next,gone)).txs,gone.txs);
  assert.deepEqual((await send(gone,next)).txs,next.txs);
  const offline=account([{...buy,id:66,edOf:65},...next.txs.map(t=>t===buy?{...t,del:true,edBy:1}:t),
    {...buy,id:65,edOf:buy.id,del:true,edBy:1}]);
  const synced=await send(next,offline);
  assert.deepEqual(synced.rejected,[]);
  assert.deepEqual(synced.txs.filter(t=>!t.del).map(t=>t.id).sort(),[63,64,66])
});

// v135.4 خواسته صاحب اپ، انتخاب مقصد بدون خواندن یا ویرایش مستقیم حساب بانک
test('تسویهٔ بانکی همکار، بدون مانده و گردش، تکرار، ویرایش و پس گرفتن مجوز',async()=>{
  const username='terminal1354',password='secret123',perms=['debt','doc','docEd','del'];
  const uid=(await api('/api/users',{method:'POST',token:admin,body:{name:'همکار فروش',username,password,perms}})).j.user.id;
  const token=(await api('/api/login',{method:'POST',body:{username,password}})).j.token;
  const sync=async(token,changes=[],more={})=>{
    const r=await api('/api/sync',{method:'POST',token,body:{bankTargets:true,changes,...more}});
    assert.equal(r.status,200);return r.j
  };
  const doc=(s,id)=>s.changes.find(ch=>ch.id===id&&ch.coll==='custs')?.data;
  const put=(data,base=null)=>({coll:'custs',id:data.id,base,data});
  const base=(await sync(admin)).changes.find(ch=>ch.data?.sys==='cfg')?.data||{id:'one-cfg',sys:'cfg'};
  const cfg={...base,gac:{...base.gac,'بانک':[uid],'همکار':[uid]}};
  // v136.3 خواسته صاحب اپ، اطلاعات بانکی مقصد مجزا از مجوز تسویه
  const b={id:'bank54',name:'بانک نمونه',grp:'بانک',phone:'secret',bk:{holder:'دارنده نمونه',acct:'00123',note:'secret'},card:'00001234',txs:[{id:100,type:'inv',no:900,cn:1,pays:[{m:'cash',amount:157}]}]};
  const c={id:'payer54',grp:'مشتری',name:'خریدار',txs:[]},other={...c,id:'other54',grp:'همکار'};
  const date='2026-12-19',at=date+'T09:00:00Z';
  const pay={m:'pos',bk:1,cuId:b.id,cuName:b.name,amount:2800000};
  const inv={id:101,type:'inv',by:'همکار فروش',no:4501,items:[],xr:[],date,at,pays:[pay,{...pay,m:'hav',amount:-600000,xfId:102}]};
  const fresh={...c,txs:[inv]},second={...c,id:'buyer54',txs:[{...inv,id:104,no:4502,pays:[{...pay,amount:129}]}]};
  const live=async()=>doc(await sync(admin),b.id).txs.filter(t=>!t.del);
  assert.deepEqual((await sync(admin,[put(cfg,base),put(b),put(c),put(other)])).rejected,[]);
  try{
    const old=await sync(token,[],{bankTargets:false});
    assert.equal(doc(old,b.id).payBank,undefined);
    const r=await sync(token,[],{since:old.ver,peerScope:old.peerScope});
    assert.ok(r.full);
    assert.deepEqual(doc(r,b.id),{id:b.id,sys:'gacHidden',gacHigh:900,txs:[],payBank:b.name});
    assert.equal(doc(r,other.id).payBank,undefined);
    const details=id=>api('/api/settlement-bank',{method:'POST',token,body:{id}});
    assert.deepEqual((await details(b.id)).j,{id:b.id,name:b.name,records:[{holder:b.bk.holder,acct:b.bk.acct},{card:b.card}]});
    assert.equal((await details(other.id)).status,404);
    assert.equal((await details(c.id)).status,404);
    const denyInfo=await api('/api/users/'+uid,{method:'PATCH',token:admin,body:{perms:[...perms,'x:bankInfo']}});
    assert.equal(denyInfo.status,200);
    assert.equal((await details(b.id)).status,403);
    assert.equal(doc(await sync(token),b.id).payBank,b.name);
    assert.equal((await api('/api/users/'+uid,{method:'PATCH',token:admin,body:{perms}})).status,200);
    assert.equal((await details(b.id)).status,200);
    assert.equal((await sync(token,[put({...b,txs:[]},b)])).rejected.length,1);
    const sent={...c,txs:[{...inv,pays:inv.pays.map(p=>({...p,settleOnly:1}))}]};
    const post=[put(sent,c),put(second)];
    for(let i=0;i<2;i++){
      const saved=await sync(token,post);
      assert.deepEqual(saved.rejected,[]);
      assert.deepEqual(doc(saved,b.id).txs,[]);
      const rows=await live();
      assert.equal(rows.length,3);
      assert.deepEqual(rows.find(t=>t.pd===date).pays.map(p=>p.amount),[-2800000,-129]);
      assert.equal(rows.find(t=>t.id===102).pays[0].amount,600000);
    }
    const edited={...fresh,txs:[{...inv,pays:[{...pay,amount:5600}]}]};
    assert.deepEqual((await sync(token,[put(edited,fresh)])).rejected,[]);
    const rows=await live();
    assert.equal(rows.length,2);
    assert.deepEqual(rows.find(t=>t.pd).pays.map(p=>p.amount).sort((a,b)=>a-b),[-5600,-129]);
    for(const bad of [{amount:0},{amount:-1},{cuId:other.id},{cuName:'بانک دیگر'},{m:'hav',xfId:100}]){
      assert.equal((await sync(token,[put({...c,txs:[{...inv,pays:[{...pay,...bad}]}]},edited)])).rejected.length,1)
    }
    assert.deepEqual(await live(),rows);
    const collision={...c,txs:[{...inv,pays:[{...pay,cuId:'missing54',settleOnly:1}]}]};
    assert.equal((await sync(token,[put(collision,edited)])).rejected.length,1);
    const removed={...c,txs:[{...edited.txs[0],del:true}]};
    assert.deepEqual((await sync(token,[put(removed,edited)])).rejected,[]);
    assert.deepEqual((await live()).find(t=>t.pd).pays.map(p=>p.amount),[-129]);
    // پرداخت دوم همین مشتری در روز بعد با تغییر اولی جابجا نشود.
    const extra={...inv,id:205,no:4503,pays:[{...pay,amount:143,pat:'2026-12-19T21:00:00Z'}]};
    const both={...c,txs:[edited.txs[0],extra]};
    assert.deepEqual((await sync(token,[put(both,removed)])).rejected,[]);
    const later=(await live()).find(t=>t.pd==='2026-12-20');
    assert.deepEqual(later.pays.map(p=>p.amount),[-143]);
    const one={...c,txs:[removed.txs[0],extra]};
    assert.deepEqual((await sync(token,[put(one,both)])).rejected,[]);
    assert.deepEqual((await live()).find(t=>t.pd==='2026-12-20'),later);
    assert.deepEqual((await sync(token,[put(removed,one)])).rejected,[]);
    assert.deepEqual((await live()).find(t=>t.pd).pays.map(p=>p.amount),[-129]);
    const prior=await sync(token);
    assert.equal((await api('/api/users/'+uid,{method:'PATCH',token:admin,body:{perms:[...perms,'x:payBank']}})).status,200);
    const off=await sync(token,[],{since:prior.ver,peerScope:prior.peerScope});
    assert.ok(off.full);assert.equal(doc(off,b.id).payBank,undefined);
    assert.equal((await details(b.id)).status,403);
    assert.equal((await sync(token,[put(edited,removed)])).rejected.length,1);
    assert.ok(doc(await sync(admin),c.id).txs[0].del)
  }finally{await sync(admin,[put(base,doc(await sync(admin),base.id))])}
});
// v137.0 خواسته صاحب اپ، کنترل ماندهٔ تاریخ‌دار و هم‌زمانی دو گوشی
test('موجودی تاریخی و آبشده با دو اصلاح و مرز نیمه‌شب تهران',()=>{
  const {stockWalk,stockBars,stockBasesAt}=require('../server/stock-book');
  const k='آبشده',at=d=>`2026-03-0${d}T12:00:00.000Z`;
  const c={txs:[1,3,5].map((d,i)=>({id:i,type:'inv',at:at(d),date:at(d).slice(0,10),xr:[{a:'gold',cat:k,t:i===2?'out':'in',w:[10,2,3][i]}]}))};
  const b={at:at(2),w:8,n:0},last={at:at(4),w:14,n:0};
  const cfg={gstk:{[k]:last},gstkL:[{...last,k,w0:10,n0:0,prev:b},{...b,k,w0:10,n0:0,prev:null}]};
  const view={cuName:()=>'',xrPh:()=>[],toEn:x=>x,nzName:x=>x};
  for(const [d,w] of [[0,0],[1,10],[2,8],[3,10],[4,14],[5,11]]){
    const cut=d?at(d).slice(0,10):'2026-02-28';
    assert.equal(stockWalk([c],cfg,cut).get(k)?.w||0,w);
    assert.equal(stockBars([c],cfg,'',cut,view).net[0],w)
  }
  const missing=[];
  stockBasesAt({gstk:cfg.gstk},'2026-03-02',missing);
  assert.deepEqual(missing,[k]);
  const night={at:'2026-03-01T20:30:00.000Z',w:1,n:0};
  assert.equal(stockWalk([c],{gstk:{[k]:night}},'2026-03-01').get(k).w,10)
});
test('اصلاح موجودی کهنه رد شود، سابقهٔ دو کالای مستقل و اصلاح‌های آفلاین بماند',async()=>{
  const sync=async(...changes)=>{
    const res=await api('/api/sync',{method:'POST',token:admin,body:{changes}});
    assert.equal(res.status,200);return res.j
  };
  const get=async()=> (await sync()).changes.find(x=>x.data?.sys==='cfg')?.data;
  const put=(data,base)=>({coll:'custs',id:data.id,data,base});
  const initial=await get()||{id:'cfg137',sys:'cfg'},k='طلای آزمایش ۱۳۷',other='قطعه آزمایش ۱۳۷';
  const at=d=>`2026-04-${d}T09:00:00.000Z`;
  const fix=(cfg,key,d,w0,w,n=0)=>{
    const b={at:at(d),w,n};
    return {...cfg,gstk:{...cfg.gstk,[key]:b},gstkL:[{...b,k:key,by:'مدیر',w0,n0:0,prev:cfg.gstk?.[key]||null},...(cfg.gstkL||[])]}
  };
  const inv={id:'in137',name:'آزمون',txs:[{id:'buy137',type:'inv',at:at(10),date:'2026-04-10',items:[],xr:[{a:'gold',t:'buy',cat:k,w:10}],pays:[]}]};
  assert.deepEqual((await sync(put(inv))).rejected,[]);
  for(const data of [fix(initial,k,11,0,9),fix(initial,k,11,10,-1),fix(initial,k,11,10,1.2345),fix(initial,k,11,10,8,1.5)])
    assert.equal((await sync(put(data,initial))).rejected.length,1);
  const a=fix(initial,k,11,10,8),b=fix(initial,other,12,0,4);
  assert.deepEqual((await sync(put(a,initial))).rejected,[]);
  assert.equal((await sync(put(fix(initial,k,13,10,7),initial))).rejected.length,1);
  assert.deepEqual((await sync(put(b,initial))).rejected,[]);
  const merged=await get();
  assert.equal(merged.gstk[k].w,8);assert.equal(merged.gstk[other].w,4);
  assert.equal(merged.gstkL.filter(x=>[k,other].includes(x.k)).length,2);
  const pending=fix(fix(merged,k,14,8,9),k,15,9,0);
  assert.deepEqual((await sync(put(pending,merged))).rejected,[]);
  const end=await get();assert.equal(end.gstk[k].w,0);
  assert.deepEqual(end.gstkL.filter(x=>x.k===k).map(x=>x.w),[0,9,8])
});

test('پرداخت دستی و دو گوشی با اطلاعات متفاوت',async()=>{
 const A=83200000;
 const call=async(changes,token=admin)=>{let r=await api('/api/sync',{method:'POST',token,body:{since:0,changes}});assert.equal(r.status,200);return r.j};
 const change=(coll,data,base=null)=>({coll,id:String(data.id),base,data});
 const id=9201692;
 const c={id,name:'آزمایش دو گوشی',grp:'مشتری',txs:[{id:72164,type:'inv',no:4004656,total:-A,date:'2026-12-21',at:'2026-12-21T11:55:00Z',pays:[]}]};
 const e={id:9204656,name:c.name,amount:A,wd:{cu:id,no:c.txs[0].no,amt:A},entryDate:'2026-12-21',payDate:'2026-12-21',settles:[]};
 const paid=(c,amount)=>({...c,txs:[{...c.txs[0],pays:[{m:'nm',dir:'out',cuName:'طرف آزمایشی',amount:-amount,pat:'2026-12-21T12:38:00Z',rv:{t:'checked'}}]}]});
 const saved=(s,k,id)=>s.changes.find(r=>r.coll===k&&String(r.id)===String(id))?.data;
 let s=await call([change('custs',c),change('entries',e)]);
 assert.deepEqual(s.rejected,[]);
 const old=saved(s,'custs',id),done=paid(old,A);
 const batch={id:880991,date:e.entryDate,items:[{id:e.id,st:'pending',amount:A,src:'بانک آزمایشی'}]};
 const submit=[change('entries',{...e,sentBid:batch.id},e),change('batches',batch)];
 s=await call([change('custs',done,old)]);
 assert.deepEqual(s.rejected,[]);
 for(let i=0;i<2;i++){
   s=await call(submit);
   assert.deepEqual(s.rejected.map(r=>r.coll).sort(),['batches','entries']);
   assert.equal(saved(s,'entries',e.id).sentBid,undefined);
   assert.equal(saved(s,'batches',batch.id),undefined);
   const live=saved(s,'custs',id);
   assert.equal(live.txs.length,1);assert.equal(live.txs[0].pays.length,1);
   assert.equal(live.txs[0].pays[0].amount,-A);
   assert.equal(live.txs[0].total,-A)
 }
 const prev=saved(s,'custs',id);
 const partial=paid(prev,20000000);
 s=await call([change('custs',partial,prev),change('entries',{...e,amount:A-20000000,wd:{...e.wd,amt:A-20000000}},e)]);
 assert.deepEqual(s.rejected,[]);
 const smaller={...batch,items:[{...batch.items[0],amount:A-20000000}]};
 const ent=saved(s,'entries',e.id);
 s=await call([change('entries',{...ent,sentBid:batch.id},ent),change('batches',smaller)]);
 assert.deepEqual(s.rejected,[]);
 assert.equal(saved(s,'batches',batch.id).items[0].amount,63200000);

 // تکرار همان درخواست مجاز است و مبلغ دوم ایجاد نمی‌کند.
 s=await call([change('batches',smaller,smaller)]);
 assert.deepEqual(s.rejected,[]);
 const duplicate={...smaller,id:880992};
 s=await call([change('batches',duplicate)]);
 assert.equal(s.rejected.length,1,'ارسال همان واریزی در فهرست دوم رد شود');
 assert.equal(saved(s,'batches',duplicate.id),undefined);
 assert.equal(saved(s,'batches',smaller.id).items.length,1);
 // برای سندی که با پرداخت دستی و واریزی اول پوشش داده شده است، شمارهٔ تازه مجوز پرداخت نمی‌شود.
 const extra={...ent,id:9204657,amount:20000000,wd:{...ent.wd,amt:20000000}};
 const other={...smaller,id:880993,items:[{...smaller.items[0],id:extra.id,amount:extra.amount}]};
 s=await call([change('entries',extra),change('batches',other)]);
 assert.equal(s.rejected.length,1);
 assert.equal(saved(s,'batches',other.id),undefined);
 assert.equal(saved(s,'entries',extra.id).amount,20000000);
 assert.equal(saved(s,'custs',id).txs[0].pays.length,1);
});

// v137.1 خواسته صاحب اپ، ترتیب ثبت و تلاش دوبارهٔ دو دستگاه
for(const [i,kind] of ['reverse','cash','partial','resend','missing','concurrent'].entries())test(kind, async()=>{
 const A=83200000;
 const call=async(changes,token=admin)=>{let r=await api('/api/sync',{method:'POST',token,body:{since:0,changes}});assert.equal(r.status,200);return r.j};
 const change=(coll,data,base=null)=>({coll,id:String(data.id),base,data});
 const id=9301692+i;
 const c={id,name:'آزمایش دو گوشی',grp:'مشتری',txs:[{id:73164+i,type:'inv',no:4104656+i,total:-A,date:'2026-12-21',at:'2026-12-21T11:55:00Z',pays:[]}]};
 const e={id:9304656+i,name:c.name,amount:A,wd:{cu:id,no:c.txs[0].no,amt:A},entryDate:'2026-12-21',payDate:'2026-12-21',settles:[]};
 const paid=(c,amount)=>({...c,txs:[{...c.txs[0],pays:[{m:'nm',dir:'out',cuName:'طرف آزمایشی',amount:-amount,pat:'2026-12-21T12:38:00Z',rv:{t:'checked'}}]}]});
 const saved=(s,k,id)=>s.changes.find(r=>r.coll===k&&String(r.id)===String(id))?.data;
 let s=await call([change('custs',c),change('entries',e)]);
 assert.deepEqual(s.rejected,[]);
 const old=saved(s,'custs',id),done=paid(old,A);
 const batch={id:890991+i,date:e.entryDate,items:[{id:e.id,st:'pending',amount:A,src:'بانک آزمایشی'}]};
 const submit=[change('entries',{...e,sentBid:batch.id},e),change('batches',batch)];
 if(kind==='reverse'){
   s=await call(submit);assert.deepEqual(s.rejected,[]);
   s=await call([change('custs',done,old)]);
   assert.ok(s.rejected.length,'manual after reserved transfer should stop');
   assert.equal(saved(s,'custs',id).txs[0].pays.length,0);
   assert.equal(saved(s,'batches',batch.id).items[0].amount,A);
 }else if(kind==='cash'){
   done.txs[0].pays[0]={m:'cash',amount:-A};
   s=await call([change('custs',done,old)]);assert.deepEqual(s.rejected,[]);
   s=await call(submit);assert.ok(s.rejected.length,'paid in cash must not resend');
   assert.equal(saved(s,'entries',e.id).sentBid,undefined);
   assert.equal(saved(s,'batches',batch.id),undefined);
 }else if(kind==='partial'){
   const part=paid(old,20000000);part.txs[0].wdMatch={entry:e.id,left:A-20000000};
   s=await call([change('custs',part,old)]);assert.deepEqual(s.rejected,[]);
   s=await call(submit);assert.ok(s.rejected.length);
   assert.equal(saved(s,'batches',batch.id),undefined);
   assert.equal(saved(s,'entries',e.id).sentBid,undefined,'row should not be marked sent when batch is denied');
   const smaller={...batch,items:[{...batch.items[0],amount:A-20000000}]};
   s=await call([submit[0],change('batches',smaller)]);
   assert.deepEqual(s.rejected,[]);assert.equal(saved(s,'entries',e.id).sentBid,batch.id);
   assert.equal(saved(s,'batches',batch.id).items[0].amount,63200000);
 }else if(kind==='resend'){
   s=await call([change('custs',done,old)]);assert.deepEqual(s.rejected,[]);
   s=await call([change('custs',done,old)]);assert.equal(saved(s,'custs',id).txs[0].pays.length,1);
   s=await call([change('batches',{...batch,items:[{...batch.items[0],st:'ok'}]})]);assert.ok(s.rejected.length,'new confirmed duplicate');assert.equal(saved(s,'batches',batch.id),undefined)
 }else if(kind==='missing'){
   const missing={...e,id:945822,wd:{...e.wd,no:85255}};
   const b={...batch,items:[{...batch.items[0],id:missing.id}]};
   s=await call([change('entries',{...missing,sentBid:b.id}),change('batches',b)]);
   assert.ok(s.rejected.length);assert.equal(saved(s,'batches',batch.id),undefined);
 }else if(kind==='concurrent'){
   const [one,two]=await Promise.all([call(submit),call([change('custs',done,old)])]);
   assert.equal(+!!one.rejected.length+ +!!two.rejected.length,1);
   const get=await call([]);const money=saved(get,'custs',id).txs[0].pays.length?A:0;
   assert.equal(money+(saved(get,'batches',batch.id)?.items[0].amount||0),A)
 }
})

test('خواندن فهرست آزمایشگاه یک بار متن را برمی‌گرداند و توضیحات را کنار می‌گذارد',()=>{
  const header='<h2>یزد</h2>';
  const main='<p>نام &amp;lt; &#x627;لف &#160;: ۰۳۵-۰۰۰۰۰۰۰۱</p>';
  const other='<p>نمونه نامرتبط ۰۳۵-۰۰۰۰۰۰۰۲</p>';
  const rows=labParse(header+'<StYle media="all">'+other+'</style ><!--'+other+'-->'+main+'<script>'+other);
  assert.equal(rows.length,1);
  assert.equal(rows[0].n,'نام &lt; الف');
  assert.equal(rows[0].c,'یزد');
  assert.doesNotThrow(()=>labParse('<p>نمونه &#99999999; ۰۳۵-۰۰۰۰۰۰۰۱</p>'));
});

// v137.6 خواسته صاحب اپ، دو تسویه روی همان خرید به یک واریز خالص منتهی می‌شوند.
test('تطبیق حوالهٔ قبلی و فروش سنددار در یک واریزی',async()=>{
 const call=async changes=>{const r=await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes}});assert.equal(r.status,200);return r.j};
 const change=(coll,data,base=null)=>({coll,id:String(data.id),base,data});
 const day='2026-12-22',id=9312313,buyer=9312314,amount=631230000,prior=200000000,paid=85900000,net=345330000;
 const e={id:9312315,name:'نمونه',amount,wd:{cu:id,no:4750001,amt:amount},entryDate:day,payDate:day,
   settles:[{id:241,st:'ok',amount:paid,cuId:buyer,byInv:{cu:buyer,tx:9312320}}]};
 const c={id,name:e.name,grp:'مشتری',txs:[{id:9312319,type:'inv',no:e.wd.no,total:-amount,date:day,wdMatch:{entry:e.id,left:amount-prior},
   pays:[{m:'nm',dir:'out',cuName:'طرف حواله',amount:-prior},{m:'wd',dir:'out',amount:-paid,entId:e.id,wk:'wds'+e.id+'.241'}]}]};
 const b={id:buyer,name:'مشتری نمونه',grp:'مشتری',txs:[{id:9312320,type:'inv',no:4750002,total:paid,date:day,pays:[{m:'dep',amount:paid,entId:e.id,stlId:241}]}]};
 const match=require('../server/wd-mixed');
 const check=()=>match(e,c.txs[0],n=>n===buyer?b:null);
 assert.deepEqual(check(),{left:431230000,net});
 // v137.7 خواسته صاحب اپ، پس از دو حواله فقط خالص مانده قابل ارسال است.
 for(const added of [300000000,net,net+1]){
   const t=c.txs[0],left=amount-prior-added;
   const candidate={...t,wdMatch:{entry:e.id,left},pays:[...t.pays,{m:'nm',amount:-added,dir:'out'}]};
   assert.deepEqual(match(e,candidate,n=>n===buyer?b:null),added>net?null:{left,net:net-added})
 }
 const first={...c.txs[0],wdMatch:undefined,pays:c.txs[0].pays.slice(1)};
 assert.equal(match(e,first,()=>b),null);
 assert.deepEqual(match(e,first,()=>b,null,true),{left:amount,net:amount-paid});
 b.txs[0].pays[0].stlId=242;assert.equal(check(),null);b.txs[0].pays[0].stlId=241;
 c.txs[0].pays.push({...c.txs[0].pays[1]});assert.equal(check(),null);c.txs[0].pays.pop();
 const batch={id:9312321,date:day,items:[{id:e.id,st:'pending',amount:net,src:'بانک آزمایشی'}]};
 const submit=v=>[change('entries',{...e,sentBid:batch.id},e),change('batches',{...batch,items:[{...batch.items[0],amount:v}]})];
 const saved=(s,k,id)=>s.changes.find(r=>r.coll===k&&String(r.id)===String(id))?.data;
 let s=await call([change('custs',b),change('custs',c),change('entries',e)]);
 assert.deepEqual(s.rejected,[]);
 for(const v of [545330000,431230000,net+1]){
   s=await call(submit(v));assert.ok(s.rejected.length);assert.equal(saved(s,'batches',batch.id),undefined);assert.equal(saved(s,'entries',e.id).sentBid,undefined)
 }
 s=await call(submit(net));assert.deepEqual(s.rejected,[]);assert.equal(saved(s,'batches',batch.id).items[0].amount,net);
 s=await call([change('batches',{...batch,id:9312322})]);assert.ok(s.rejected.length);assert.equal(saved(s,'batches',9312322),undefined)
});

// v138.0 خواسته صاحب اپ، درخواست تکراری یا تقسیم بعد از حواله نباید مبلغ اصلی را دوباره قابل پرداخت کند.
test('تخصیص خالص سند قدیمی بعد از حواله‌های دستی، رزرو و تقسیم',async()=>{
 const call=async changes=>{const r=await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes}});assert.equal(r.status,200);return r.j};
 const change=(coll,data,base=null)=>({coll,id:String(data.id),base,data});
 const day='2026-01-21',id=9344101,buyer=9344102,total=631230000,paid=85900000,net=45330000,part=20330000;
 const e={id:9344103,name:'نمونهٔ چند پرداخت',amount:total,wd:{cu:id,no:9344104,amt:total},entryDate:day,payDate:day,
   settles:[{id:241,st:'ok',amount:paid,cuId:buyer,byInv:{cu:buyer,tx:9344105}},{id:242,st:'wait',amount:100000000,manual:true,name:'نمونه'}]};
 const c={id,name:e.name,grp:'مشتری',txs:[{id:9344106,type:'inv',no:e.wd.no,total:-total,date:day,pays:[
   {m:'nm',dir:'out',cuName:'یک',amount:-200000000},{m:'nm',dir:'out',cuName:'دو',amount:-200000000},
   {m:'wd',dir:'out',amount:-paid,entId:e.id,wk:'wds'+e.id+'.241'},{m:'wd',dir:'out',amount:-100000000,entId:e.id,wk:'wds'+e.id+'.242',w:1}]}]};
 const b={id:buyer,name:'نمونهٔ فروش',grp:'مشتری',txs:[{id:9344105,type:'inv',no:9344107,total:paid,date:day,pays:[{m:'dep',amount:paid,entId:e.id,stlId:241}]}]};
 const row={...e,amount:total-part},child={id:9344108,name:e.name,amount:part,entryDate:day,payDate:day,splitOf:e.id,settles:[]};
 const batch={id:9344109,date:day,items:[row,child].map(r=>({id:r.id,amount:r===row?net-part:part,st:'pending',src:'آزمایش'}))};
 const get=(s,k,id)=>s.changes.find(r=>r.coll===k&&String(r.id)===String(id))?.data;
 const send=(a,b)=>[change('entries',{...row,sentBid:batch.id},row),change('entries',{...child,sentBid:batch.id},child),
    change('batches',{...batch,items:batch.items.map((it,i)=>({...it,amount:i?b:a}))})];
 let s=await call([change('custs',b),change('custs',c),change('entries',row),change('entries',child)]);
 assert.deepEqual(s.rejected,[]);
 for(const amounts of [[425000000,part],[net-part+1,part],[net-part-1,part+1]]){
   s=await call(send(...amounts));assert.ok(s.rejected.length);assert.equal(get(s,'batches',batch.id),undefined);assert.equal(get(s,'entries',e.id).sentBid,undefined)
 }
 const request=send(net-part,part);
 s=await call(request);assert.deepEqual(s.rejected,[]);
 assert.equal(get(s,'batches',batch.id).items.reduce((sum,z)=>sum+z.amount,0),net);
 const again=await call(request);
 assert.equal(get(again,'batches',batch.id).items.length,2);
 assert.equal(get(again,'custs',c.id).txs[0].pays.length,4);
 assert.equal(get(again,'entries',e.id).settles[1].st,'wait');
 // v138.0 خواسته صاحب اپ، تأیید و برگشت بخش دوم نباید حوالهٔ قبلی را زنده کند.
 const confirm=structuredClone(batch),customer=structuredClone(c);
 confirm.items[1].st='ok';
 customer.txs[0].pays.push({m:'wd',dir:'out',entId:e.id,wk:'wd'+child.id,amount:-part});
 s=await call([change('batches',confirm,batch),change('custs',customer,c)]);
 assert.deepEqual(s.rejected,[]);
 assert.equal(get(s,'batches',batch.id).items[1].st,'ok');
 assert.equal(get(s,'custs',id).txs[0].pays.length,5);
 const missing=await call([change('batches',batch,confirm)]);
 assert.ok(missing.rejected.length);assert.equal(get(missing,'batches',batch.id).items[1].st,'ok');
 const inflated=structuredClone(batch);inflated.items[1].amount++;
 const extra=await call([change('batches',inflated,confirm),change('custs',c,customer)]);
 assert.ok(extra.rejected.length);assert.equal(get(extra,'batches',batch.id).items[1].st,'ok');
 assert.equal(get(extra,'custs',id).txs[0].pays.length,5);
 s=await call([change('batches',batch,confirm),change('custs',c,customer)]);
 assert.deepEqual(s.rejected,[]);
 assert.equal(get(s,'custs',id).txs[0].pays.length,4);
 assert.equal(get(s,'entries',e.id).settles[1].st,'wait')
});

// v138.1 خواسته صاحب اپ، سند ویرایش‌شده با دو حواله، یک فاکتور و یک دریافت قدیمیِ مشتری
test('ماندهٔ کهنه بعد از تأیید حواله‌ها فقط با تطابق هر دو طرف و مبلغ واقعی بانک اصلاح می‌شود',async()=>{
 const match=require('../server/wd-mixed');
 const date='2026-02-01',id=9355101,cu=9355102,buyer=9355103,net=45330000;
 const e={id,name:'آزمایشی',amount:631230000,entryDate:date,payDate:date,wd:{no:9355104,cu,amt:631230000},
   settles:[{id:81,amount:85900000,st:'ok',cuId:buyer,byInv:{cu:buyer,tx:9355105}},{id:82,amount:100000000,st:'ok',cuId:buyer,txId:9355106}]};
 const t={id:9355107,no:e.wd.no,type:'inv',total:-e.amount,date,wdMatch:{entry:id,left:131230000},pays:[
   ...['یک','دو'].map(cuName=>({m:'nm',dir:'out',cuName,amount:-200000000,okAt:date,okName:cuName,okAmount:-200000000})),
   ...e.settles.map(z=>({m:'wd',dir:'out',entId:id,wk:'wds'+id+'.'+z.id,amount:-z.amount}))]};
 const c={id:cu,name:e.name,grp:'مشتری',txs:[t]};
 const pin={id:9355106,type:'pin',date,entId:id,stlId:82,amount:100000000};
 const b={id:buyer,name:'نمونهٔ پرداخت',grp:'مشتری',txs:[
   {id:9355105,type:'inv',no:9355108,date,total:85900000,pays:[{m:'dep',entId:id,stlId:81,amount:85900000}]},pin]};
 const check=({row=e,doc=t,src=b,amount=net}={})=>match(row,doc,n=>n===buyer?src:null,{id,amount,st:'pending'});
 assert.deepEqual(check(),{left:231230000,net});
 for(const amount of [net-1,net+1,445330000])assert.equal(check({amount}),null);
 for(const wdMatch of [{entry:id+1,left:131230000},{entry:id,left:null},{entry:id,left:'x'}])assert.equal(check({doc:{...t,wdMatch}}),null);
 for(const delta of [{okAt:null},{okAmount:-200000001},{okName:'دیگری'}]){
   const doc=structuredClone(t);Object.assign(doc.pays[0],delta);assert.equal(check({doc}),null)
 }
 for(const delta of [{amount:99999999},{stlId:83},{entId:id+1},{type:'pout'},{del:true},{draft:true},{review:{}}])
   assert.equal(check({src:{...b,txs:[b.txs[0],{...pin,...delta}]}}),null);
 assert.equal(check({src:{...b,txs:[...b.txs,{...pin,id:7}]}}),null);
 const row=structuredClone(e);row.settles[1].st='wait';assert.equal(check({row}),null);
 const part={id:9355110,splitOf:id,amount:pin.amount};
 const parts=[{row:part,item:{id:part.id,st:'ok',amount:pin.amount}}];
 const doc=structuredClone(t);doc.pays.at(-1).wk='wd'+part.id;
 assert.deepEqual(match({...e,amount:e.amount-part.amount,settles:e.settles.slice(0,1)},doc,()=>b,{id,amount:net},false,parts),{left:131230000,net});
 const change=(coll,data,base=null)=>({coll,id:String(data.id),data,base});
 const call=async changes=>{const r=await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes}});assert.equal(r.status,200);return r.j};
 const send=amount=>[change('entries',{...e,sentBid:9355109},e),change('batches',{id:9355109,date,items:[{id,amount,st:'pending',src:'آزمایش'}]})];
 const batch=r=>r.changes.find(ch=>ch.coll==='batches'&&String(ch.id)==='9355109')?.data;
 assert.deepEqual((await call([change('custs',b),change('custs',c),change('entries',e)])).rejected,[]);
 for(const amount of [445330000,net+1]){
   const bad=await call(send(amount));assert.ok(bad.rejected.length);assert.equal(batch(bad),undefined)
 }
 const r=await call(send(net));assert.deepEqual(r.rejected,[]);assert.equal(batch(r).items[0].amount,net);
 const inflated=structuredClone(batch(r));inflated.items[0].amount=445330000;
 const retry=await call([change('batches',inflated,batch(r))]);
 assert.ok(retry.rejected.length);assert.equal(batch(retry).items[0].amount,net)
});

// v138.3 خواسته صاحب اپ، مغایرت مشتری خرید دستی با نام صاحب شبا اشتباه گرفته نشود.
for(const [i,mode] of ['new','existing','ambiguous','allocated','sent','paid','split','changed','wrongTarget','printed'].entries())
test('اصلاح حساب خرید دستی · '+mode,async()=>{
  const base=9462000+i*10,A=base+1,B=base+2,id=base+3,tid=base+4,no=base+5,amount=99320000;
  const name='نمونه دوم '+i,previous='نمونه اول '+i,iban='IR800120000000000000000111';
  const t={id:tid,type:'inv',dk:'buy',no,cn:1,auto:'dep',entId:id,dep:id,total:-amount,items:[],
    date:'2026-01-02',at:'2026-01-02T10:00:00Z',pays:[],xr:[{t:'buy',a:'gold',w:4,dpr:1,amount}]};
  const source={id:A,name:previous,phone:'0912000000'+i,bk:{iban,holder:name},txs:[t]};
  const e={id,amount,iban,name,kind:'buy',entryDate:t.date,payDate:t.date,phone:source.phone,cuId:A,wd:{cu:A,no,amt:amount}};
  const entry=(coll,data,base=null)=>({coll,id:String(data.id),base,data});
  const changes=[entry('custs',source),entry('entries',e)];
  if(mode==='existing'||mode==='ambiguous')changes.push(entry('custs',{id:B,name,txs:[]}));
  if(mode==='ambiguous')changes.push(entry('custs',{id:base+6,name,txs:[]}));
  if(mode==='allocated')changes.push(entry('drafts',{id:'day'+i,parts:[{ids:[String(id)]}]}));
  if(mode==='paid')e.settles=[{id:base+7,amount:500,st:'ok'}];
  if(mode==='split')changes.push(entry('entries',{id:base+7,amount:50,splitOf:id,iban}));
  if(mode==='printed')t.printRef='reserved';
  const call=async(changes=[])=>{const r=await api('/api/sync',{method:'POST',token:admin,body:{changes,since:0}});
    assert.equal(r.status,200);assert.deepEqual(r.j.rejected,[]);return r.j};
  let old=await call(changes);
  if(mode==='sent'){
    const batch={id:base+7,date:t.date,items:[{id,amount,st:'pending',src:'آزمایش'}]};
    old=await call([entry('entries',{...e,sentBid:batch.id},e),entry('batches',batch)]);
  }
  const body={since:old.ver,entry:id,from:A,previous,name,tx:tid,no,amount,audit:base+8,
    to:mode==='existing'||mode==='ambiguous'?B:mode==='wrongTarget'?A:null,create:B};
  const fix=token=>api('/api/buy-account',{method:'POST',token,body});
  if(mode==='new')assert.equal((await fix(staff)).status,403);
  if(mode==='changed')await call([entry('entries',{...e,note:'تازه'},e)]);
  const result=await fix(admin),ok=mode==='new'||mode==='existing';
  assert.equal(result.status,ok?200:409,JSON.stringify(result.j.error));
  if(ok){assert.deepEqual(result.j.rejected,[]);assert.equal((await fix(admin)).status,409)}
  const data=(await call()).changes;
  const get=(coll,id)=>data.find(r=>r.coll===coll&&r.id===String(id))?.data;
  const a=get('custs',A),b=get('custs',B),z=get('entries',id);
  if(mode==='sent'){assert.equal(z.sentBid,base+7);assert.equal(get('batches',base+7).items[0].amount,amount)}
  assert.deepEqual(a.bk,source.bk);assert.equal(z.amount,amount);assert.equal(z.iban,iban);
  assert.equal(z.cuId,ok?B:A);assert.equal(z.wd.cu,z.cuId);assert.equal(z.wd.no,no);
  assert.equal(z.phone,ok?'':source.phone);
  assert.equal(a.txs.length,ok?0:1);assert.equal(b?.txs.length||0,ok?1:0);
  assert.deepEqual((ok?b:a).txs[0],t);assert.equal(!!get('audit',body.audit),ok);
  if(ok)assert.equal(get('audit',body.audit).actorId,1);
});

// v138.5 خواسته صاحب اپ، دو ثبت هم‌زمان با شناسهٔ یکسان فقط یک حساب باز می‌کنند.
test('یکتایی موبایل و کد ملی بین قلک و مشتری و حفظ ویرایش خود حساب',async()=>{
  async function send(c,base=null){
    const res=await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes:[{coll:'custs',id:String(c.id),data:c,base}]}});
    assert.equal(res.status,200);return res.j.rejected
  }
  for(const [id,k,x,y] of [[974711,'phone','09123456716','+۹۸ ۹۱۲۳۴۵۶۷۱۶'],[974721,'nid','0013546201','۰۰۱۳۵۴۶۲۰۱']]){
    const a={id,name:'نمونهٔ حساب',grp:'قلک',txs:[],[k]:x},b={...a,id:id+1,grp:'مشتری',[k]:y};
    const results=await Promise.all([send(a),send(b)]);
    assert.equal(results.filter(r=>!r.length).length,1);
    const win=results[0].length?b:a;
    assert.deepEqual(await send({...win,note:'یادداشت'},win),[]);
    const z={id:id+2,grp:'قلک',name:'بدون شماره',txs:[]};
    assert.deepEqual(await send(z),[]);
    assert.equal((await send({...z,[k]:x},z)).length,1)
  }
});
test('کارمند نمی‌تواند تأیید مدیر را جایگزین درخواست قیمت کند',async()=>{
  const send=async data=>(await api('/api/sync',{method:'POST',token:staff,body:{since:0,changes:[
    {coll:'custs',id:String(data.id),data,base:null}]}})).j.rejected;
  const c={id:975599,name:'نمونهٔ قیمت',grp:'مشتری',txs:[]};
  const t={id:975511,type:'inv',dk:'buy',no:975512,items:[],pays:[],rate:24653000,total:-24719000,
    xr:[{a:'gold',t:'buy',w:1,ay:750,cat:'متفرقه',amT:24719000,amount:24719000}]};
  assert.equal((await send({...c,txs:[t]})).length,1);
  assert.equal((await send({...c,txs:[{...t,quoteApproval:{user:1}}]})).length,1);
  assert.equal((await send({...c,quoteRequests:[{id:'x',user:1,doc:{tk:1,cuId:c.id}}]})).length,1)
});

// v138.5 خواسته صاحب اپ، با رد حساب تکراری، واریزی همان حساب هم نباید مستقل ثبت شود.
test('شمارهٔ مشترک در ثبت همزمان حساب و واریزی باعث واریزی بی‌سند نمی‌شود',async()=>{
  const send=async changes=>(await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes}})).j;
  const row=(coll,data)=>({coll,id:String(data.id),data,base:null});
  const first={id:975610,name:'حساب آزمایشی الف',phone:'09120009983',grp:'مشتری',txs:[]};
  const second={...first,id:975611,name:'حساب آزمایشی ب',phone:'۰۰۹۸۹۱۲۰۰۰۹۹۸۳',grp:'قلک'};
  assert.deepEqual((await send([row('custs',first)])).rejected,[]);
  const entry={id:975612,name:second.name,amount:900000,wd:{cu:second.id,no:975613,amt:900000},settles:[]};
  const r=await send([row('entries',entry),row('custs',second)]);
  assert(r.rejected.some(x=>x.coll==='custs'&&/موبایل/.test(x.why)));
  assert(r.rejected.some(x=>x.coll==='entries'&&x.id===String(entry.id)));
  const snapshot=await send([]);
  assert(!snapshot.changes.some(x=>x.coll==='entries'&&x.id===String(entry.id)));
});
test('همکار دارای مجوز، فقط با تأیید صریح خودش خرید بالای خام را ثبت می‌کند',async()=>{
  const username='price_test',password='secret123',name='همکار نمونه مجاز';
  const perms=['debt','cuEd','doc','docEd','add','quoteSelf','v2','v3','v4'];
  assert.equal((await api('/api/users',{method:'POST',token:admin,body:{username,password,name,perms}})).status,200);
  const {token,user}=(await api('/api/login',{method:'POST',body:{username,password}})).j;
  const t={id:975621,type:'inv',dk:'buy',no:975622,items:[],pays:[],rate:24653000,total:-24719000,
    xr:[{a:'gold',t:'buy',w:1,ay:750,cat:'متفرقه',amT:24719000,amount:24719000}]};
  const send=async tx=>(await api('/api/sync',{method:'POST',token,body:{since:0,changes:[
    {coll:'custs',id:'975623',data:{id:975623,grp:'مشتری',name:'نمونهٔ ثبت قیمت',txs:[tx]},base:null}]}})).j.rejected;
  const quoteApproval={by:name,user:user.id,at:new Date().toISOString(),issues:[{kind:'xr',code:'manual',i:0}]};
  assert.equal((await send(t)).length,1);
  assert.equal((await send({...t,quoteApproval:{...quoteApproval,user:1}})).length,1);
  assert.deepEqual(await send({...t,quoteApproval}),[]);
});

// v138.8 خواسته صاحب اپ، آزمون تفکیک و مجوز خرید و فروش
test('گزارش شخصی و همه، اعطا و لغو مجوز، تشابه نام و حساب بسته',async()=>{
 const day='2026-03-19',username='trade_scope_demo',password='secret123',name='کاربر آزمایشی ۱۳۸۸';
 const perm=['debt','hist','rep','v2','v3','v4'];
 const create=async un=> (await api('/api/users',{method:'POST',token:admin,body:{name,username:un,password,perms:perm}})).j.user.id;
 const uid=await create(username),other=await create('scope_same_demo');
 const token=(await api('/api/login',{method:'POST',body:{username,password}})).j.token;
 const patch=async(perms,role='staff')=>{const r=await api('/api/users/'+uid,{method:'PATCH',token:admin,body:{perms,role}});assert.equal(r.status,200)};
 const sync=async(changes=[])=>{const r=await api('/api/sync',{method:'POST',token:admin,body:{changes}});assert.equal(r.status,200);assert.deepEqual(r.j.rejected||[],[]);return r.j};
 const put=(data,base=null)=>({coll:'custs',id:data.id,data,base});
 const old=(await sync()).changes.find(x=>x.data?.sys==='cfg')?.data||{id:'cfgScope',sys:'cfg'};
 const tx={date:day,type:'inv',by:name,authorId:uid,items:[{tot:60000}]}
 const a={id:'tradeScopeA',grp:'مشتری',name:'نمونه الف',txs:[{...tx,id:1},{...tx,id:2,authorId:other},{...tx,id:3,del:true},{...tx,id:4,draft:true},{...tx,id:5,date:'2026-03-18'},{...tx,id:6,lk:{cu:21}},{...tx,id:7,authorId:null},{...tx,id:8,by:'ویرایش',authorId:other,edOf:3},{...tx,id:9,type:'sell',authorId:other,amount:14000},{...tx,id:10,edOf:10},{...tx,id:11,type:'buy',amount:12000}]};
 const b={id:'tradeScopeB',name:'نمونه ب',grp:'همکار',txs:[{...tx,id:12,authorId:other}]}
 const cfg={...old,gac:{...old.gac,'همکار':[uid]},gacOne:{...old.gacOne,[uid]:{stranger:true}}};
 await sync([put(cfg,old),put(a),put(b)]);
 try{
  const request=(who,scope,more={})=>api('/api/my-trades',{method:'POST',token:who,body:{day,scope,customers:[a.id,a.id,b.id],...more}});
  const nums=r=>r.j.docs.map(i=>i[1]);
  assert.deepEqual(nums(await request(token)),['1','8','11']);
  assert.deepEqual(nums(await request(token,'mine',{uid:other,all:true})),['1','8','11']);
  assert.equal((await request(token,'all',{role:'admin',perms:['tradeAll']})).status,403);
  assert.equal((await request(token,'someone')).status,400);
  assert.equal((await request(token,['all'])).status,400);
  assert.equal((await request(token,'all')).j.docs,undefined);
  assert.equal((await request(token,'all')).j.authors,undefined);
  const own=await request(admin,'mine');assert.equal(own.j.scope,'mine');assert.equal(own.j.authors,undefined);
  const global=await request(admin,'all');assert.equal(global.j.scope,'all');
  assert.deepEqual(nums(global),['1','2','7','8','9','11','12']);
  await patch([...perm,'tradeAll']);
  const group=await request(token,'all');assert.equal(group.status,200);assert.deepEqual(nums(group),['1','2','7','8','9','11']);
  assert.equal(group.j.authors[3],name+' · '+uid);assert.notEqual(group.j.authors[0],group.j.authors[1]);assert.deepEqual(group.j.ownerKeys,['u:'+uid,'u:'+other,'legacy:'+name,'u:'+uid,'u:'+other,'u:'+uid]);
  assert.deepEqual(nums(await request(token,'all',{day:'2026-03-18'})),['5']);
  assert.deepEqual(nums(await request(token,'mine')),['1','8','11']);
  await patch(perm);
  assert.equal((await request(token,'all')).status,403);
  assert.deepEqual(nums(await request(token)),['1','8','11']);
  await patch(perm,'manager');
  assert.equal((await request(token,'all')).status,403);
  await patch([...perm,'tradeAll'],'manager');
  assert.equal((await request(token,'all')).status,200);
  await patch([...perm,'tradeAll','x:myTrade']);
  assert.equal((await request(token,'all')).status,403);
  assert.equal((await request(token,'mine')).status,403);
  await patch(['tradeAll','v2','v3','v4']);
  assert.equal((await request(token,'all')).status,403);
 }finally{await sync([put(old,cfg)])}
});

// v140.2 خواسته صاحب اپ، دو ثبت، ویرایش، بازیابی، و یک بستهٔ همگام‌سازی.
test('یکی بودن هر شناسه به تنهایی جلوی ثبت دوبارهٔ حساب را می‌گیرد',async()=>{
  async function send(items){
    const res=await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes:items.map(([data,base=null])=>({coll:'custs',id:String(data.id),data,base}))}});
    assert.equal(res.status,200);return res.j.rejected
  }
  for(const [id,k,x,y,label] of [[987100,'nid','0013546210','۱۳۵۴۶۲۱۰','کد ملی'],[987110,'phone','09123456182','٠٠٩٨ ٩١٢٣٤٥٦١٨٢','شماره موبایل'],[987120,'qlkCode','008321','۰۰۸۳۲۱','کد قلک'],[987130,'cno',998275,'۹۹۸۲۷۵','شماره مشتری']]){
    const a={id,name:'هم‌نام آزمایشی',grp:'قلک',txs:[],[k]:x,...(k==='cno'?{manualCno:true}:{})};
    const b={...a,id:id+1,[k]:y,grp:k==='qlkCode'?'قلک':'همکار'};
    const result=await Promise.all([send([[a]]),send([[b]])]);
    assert.equal(result.flat().length,1,k);
    assert.ok(result.flat()[0].why.includes(label),k);
    const win=result[0].length?b:a;
    assert.deepEqual(await send([[{...win,note:'یادداشت'},win]]),[]);
    const z={id:id+2,name:'هم‌نام آزمایشی',grp:'قلک',txs:[]};
    assert.deepEqual(await send([[z]]),[]);
    assert.equal((await send([[{...a,id:z.id},z]])).length,1,k);
    const gone={...a,id:id+3,del:true,...(k==='cno'?{cno:998276}:{})};
    assert.deepEqual(await send([[gone]]),[]);
    assert.equal((await send([[{...a,id:gone.id,del:false},gone]])).length,1,k)
  }
  const p={id:987160,name:'آزمایشی',grp:'قلک',qlkCode:'۰۰۷۹۵۱',txs:[]};
  const errs=await send([[p],[{...p,id:p.id+1,qlkCode:'007951'}]]);
  assert.equal(errs.length,1);assert.match(errs[0].why,/کد قلک/);
  const c={...p,id:p.id+2,grp:'مشتری'};
  assert.deepEqual(await send([[c]]),[]);
  assert.equal((await send([[{...c,grp:'قلک'},c]])).length,1);
  assert.deepEqual(await send([[{...p,id:p.id+3,qlkCode:'7951'}]]),[]);
})
test('کلید ذخیرهٔ حساب در تشخیص تکرار ملاک است و یک کد ملی با تلفن متفاوت دوباره ثبت نمی‌شود',async()=>{
  const send=async(id,data)=>{
    const res=await api('/api/sync',{method:'POST',token:admin,body:{since:0,changes:[{coll:'custs',id:String(id),base:null,data}]}});
    assert.equal(res.status,200);return res.j.rejected
  };
  const x={id:988162,name:'حساب آزمایشی یک',nid:'0013546279',phone:'09120001234',grp:'قلک',txs:[]};
  assert.deepEqual(await send(x.id,x),[]);
  const y={...x,name:'حساب آزمایشی دو',phone:'09120001235',grp:'مشتری',nid:'۰۰۱۳۵۴۶۲۷۹'};
  for(const id of [x.id,x.id+1]){
    const rejected=await send(x.id+1,{...y,id});
    assert.equal(rejected.length,1);assert.match(rejected[0].why,/کد ملی/)
  }
})
