'use strict';
// v133.7 خواسته صاحب اپ، دراپ‌باکس ساختگی برای آزمون محلی. هیچ فایل یا کلیدی از دستگاه بیرون نمی‌رود.
const crypto = require('node:crypto');
const digest = value => crypto.createHash('sha256').update(value).digest();
module.exports = function fakeDropbox() {
  const local = global.fetch, folders = new Map([['/گزارش‌ها', 'id:1'], ['/گزارش‌ها/اسناد', 'id:2'], ['/آرشیو', 'id:3']]);
  const mock = { folders, saved: [], restore() { global.fetch = local; } };
  // v134.6 خواسته صاحب اپ، بازسازی ارسال چندبخشی و محاسبهٔ مستقل هش دراپ‌باکس
  const sessions = new Map(), block = 4 * 1024 * 1024;
  const commit = (meta, body) => {
    if(meta.mode==='add' && !meta.autorename && mock.saved.some(f=>f.path===meta.path))
      return Response.json({error_summary:'path/conflict/file/...'},{status:409});
    mock.saved.push({ ...meta, body });
    const hashes = [];
    for (let i=0;i<body.length;i+=block) hashes.push(digest(body.subarray(i,i+block)));
    return ok({size:body.length,content_hash:mock.corrupt?'bad':digest(Buffer.concat(hashes)).toString('hex')});
  };
  const ok = data => Response.json(data);
  global.fetch = async (url, opts = {}) => {
    const u = new URL(url);
    if (u.hostname === '127.0.0.1') return local(url, opts);
    if (typeof url !== 'string' || u.protocol !== 'https:' || opts.method !== 'POST') throw Error('unexpected network request');
    const { headers, body } = opts;
    if (url === 'https://api.dropboxapi.com/oauth2/token') {
      // v134.3 خواسته صاحب اپ، پاسخ خطای برنامهٔ غیرفعال
      if (mock.tokenError) return new Response(mock.tokenError,{status:400});
      if (body.get('grant_type') === 'authorization_code' && body.get('code') === 'synthetic-code') {
        mock.redirect = body.get('redirect_uri');
        mock.client = body.get('client_id');
        mock.challenge = digest(body.get('code_verifier')).toString('base64url');
        // v134.4 خواسته صاحب اپ، مجوز واقعی ممکن است با موارد درخواستی تفاوت داشته باشد.
        return ok({ access_token: 'synthetic-access', refresh_token: 'synthetic-refresh', expires_in:14400, scope:mock.scope });
      }
      if (!mock.expired && body.get('grant_type') === 'refresh_token' && body.get('refresh_token') === 'synthetic-refresh') {
        mock.refreshes=(mock.refreshes||0)+1;
        return ok({ access_token: 'synthetic-access', expires_in:14400, scope:mock.refreshScope });
      }
      return Response.json({ error: 'invalid_grant' }, { status: 400 });
    }
    if (headers.Authorization !== 'Bearer synthetic-access') throw Error('bad auth');
    if (url.startsWith('https://content.dropboxapi.com/2/files/upload')) {
      const arg = headers['Dropbox-API-Arg'];
      if (/[^\x20-\x7e]/.test(arg)) throw Error('non-ASCII header');
      // v134.5 خواسته صاحب اپ، دو نسخه با زمان یکسان نباید روی هم نوشته شوند.
      const meta=JSON.parse(arg);
      if (u.pathname==='/2/files/upload') return commit(meta,body);
      if (u.pathname==='/2/files/upload_session/start' && !body.length) {
        const session_id=crypto.randomUUID();
        sessions.set(session_id,{bytes:0,chunks:[]});
        return ok({session_id});
      }
      const {session_id,offset}=meta.cursor, s=sessions.get(session_id);
      if (offset!==s.bytes) return Response.json({error:{'.tag':'incorrect_offset',correct_offset:s.bytes}},{status:409});
      if (u.pathname==='/2/files/upload_session/append_v2' && body.length>0 && body.length<=block) {
        s.chunks.push(Buffer.from(body)); s.bytes+=body.length;
        if (mock.onAppend) await mock.onAppend(s.chunks.length);
        return ok(null);
      }
      if (u.pathname==='/2/files/upload_session/finish' && !body.length) {
        sessions.delete(session_id);
        mock.chunks=s.chunks.length;
        return commit(meta.commit,Buffer.concat(s.chunks));
      }
      throw Error('unexpected upload route');
    }
    if (u.hostname !== 'api.dropboxapi.com') throw Error('unexpected host');
    const input = JSON.parse(body);
    const metadata = p => ({ '.tag': 'folder', id: folders.get(p), path_display: p });
    switch (u.pathname) {
      case '/2/users/get_current_account': return ok({ email: mock.email || 'demo@example.com', email_verified: true, account_id:mock.accountId });
      case '/2/files/get_metadata':
        return folders.has(input.path) ? ok(metadata(input.path)) : Response.json({ error_summary: 'path/not_found/...' }, { status: 409 });
      case '/2/files/create_folder_v2':
        // v134.1 ساخت پوشهٔ دراپ‌باکس نوع ثابت دارد و روی نام تکراری خطا می‌دهد.
        if (mock.createError) return new Response(mock.createError, {status:400});
        if (folders.has(input.path)) return Response.json({ error_summary:'path/conflict/folder/...' },{status:409});
        if (input.path.lastIndexOf('/')>0 && !folders.has(input.path.slice(0,input.path.lastIndexOf('/'))))
          return Response.json({ error_summary:'path/not_found/...' },{status:409});
        folders.set(input.path, 'id:created-' + folders.size);
        return ok({ metadata: { id:folders.get(input.path), path_display:input.path } });
      case '/2/files/list_folder': return ok({ entries: [...folders.keys()].filter(p => p.slice(0, p.lastIndexOf('/')) === input.path).map(metadata)
        .concat([{ '.tag': 'file', path_display: '/hidden-file' }]), has_more: false });
      case '/2/auth/token/revoke': mock.revoked = true; return ok(null);
      default: throw Error('unexpected route');
    }
  };
  return mock;
};
