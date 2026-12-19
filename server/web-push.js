'use strict';
// v133.9 خواسته صاحب اپ، Web Push استاندارد با توابع داخلی Node، بدون سرویس یا کلید شخص ثالث.
const crypto = require('node:crypto');
const b64 = b => Buffer.from(b).toString('base64url');
const decode = s => Buffer.from(s, 'base64url');

// مقصد، فقط سرویس پوش مرورگر است. آدرس دلخواه کاربر یا تغییر مسیر پذیرفته نمی‌شود.
function subscription(sub) {
  try {
    if (typeof sub?.endpoint !== 'string' || sub.endpoint.length > 2048) return;
    const u = new URL(sub.endpoint);
    if (u.protocol !== 'https:' || u.username || u.password || u.port || u.hash || u.pathname === '/' || u.href !== sub.endpoint) return;
    const host = u.hostname;
    const ok = host === 'fcm.googleapis.com' && /^\/(fcm\/send|wp)\//.test(u.pathname) ||
      host === 'web.push.apple.com' || host === 'updates.push.services.mozilla.com' ||
      /^[a-z0-9-]+\.notify\.windows\.com$/.test(host);
    if (!ok) return;
    const {auth, p256dh} = sub.keys;
    if (typeof auth !== 'string' || typeof p256dh !== 'string' ||
        !/^[\w-]{22}={0,2}$/.test(auth) || !/^[\w-]{87}=?$/.test(p256dh)) return;
    const point = decode(p256dh);
    if (point.length !== 65 || point[0] !== 4 || decode(auth).length !== 16) return;
    crypto.ECDH.convertKey(point, 'prime256v1');
    return {endpoint:u.href, keys:{auth,p256dh}};
  } catch { return; }
}

// RFC 8291 و 8188، هر اعلان یک رکورد رمزگذاری‌شده و یک جفت کلید موقت مستقل دارد.
function encrypt(keys, data) {
  const receiver = decode(keys.p256dh), sender = crypto.createECDH('prime256v1');
  const pub = sender.generateKeys(), shared = sender.computeSecret(receiver), salt = crypto.randomBytes(16);
  const info = Buffer.concat([Buffer.from('WebPush: info\0'),receiver,pub]);
  const ikm = crypto.hkdfSync('sha256',shared,decode(keys.auth),info,32);
  const expand = (type,len) => crypto.hkdfSync('sha256',ikm,salt,'Content-Encoding: '+type+'\0',len);
  const cipher = crypto.createCipheriv('aes-128-gcm',expand('aes128gcm',16),expand('nonce',12));
  const msg = Buffer.from(JSON.stringify(data));
  if (msg.length > 3800) throw Error('push message too large');
  const header = Buffer.alloc(5); header.writeUInt32BE(4096); header[4] = pub.length;
  return Buffer.concat([salt,header,pub,cipher.update(msg),cipher.update(Buffer.from([2])),cipher.final(),cipher.getAuthTag()]);
}

// RFC 8292، کلید امضا در پایگاه داده سرور باقی می‌ماند و در فایل پشتیبان حساب‌ها نمی‌آید.
function vapid(db) {
  let saved;
  return () => {
    if (saved) return saved;
    const get = db.prepare('SELECT private FROM push_key WHERE id=1');
    if (!get.get()) {
      const pair = crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
      db.prepare('INSERT OR IGNORE INTO push_key(id,private) VALUES(1,?)').run(pair.privateKey.export({format:'pem',type:'pkcs8'}));
    }
    const key = crypto.createPrivateKey(get.get().private);
    const pub = crypto.createPublicKey(key).export({format:'jwk'});
    const publicKey = b64(Buffer.concat([Buffer.from([4]),decode(pub.x),decode(pub.y)]));
    function sign(aud) {
      const jwt = b64('{"typ":"JWT","alg":"ES256"}')+'.'+b64(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+3600,sub:'https://talayemotalla.ir/'}));
      const signature = crypto.sign('sha256',Buffer.from(jwt),{key,dsaEncoding:'ieee-p1363'});
      return 'vapid t='+jwt+'.'+b64(signature)+', k='+publicKey;
    }
    saved = {publicKey,sign};
    return saved;
  };
}

async function deliver(identity, sub, data) {
  const res = await fetch(sub.endpoint,{
    method:'POST', redirect:'error', signal:AbortSignal.timeout(9000),
    headers:{Authorization:identity.sign(new URL(sub.endpoint).origin),TTL:'1800',Urgency:'normal',
      'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream'},
    body:encrypt(sub.keys,data)
  });
  await res.body?.cancel();
  return res.status;
}

module.exports = {subscription, vapid, deliver};
