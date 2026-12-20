// فقط داخل بستهٔ کوچک انتشار، پیش از ساخت در لیارا اجرا می‌شود.
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';

const digest = data => createHash('sha256').update(data).digest('hex');
export async function restoreAssets(assets, revision) {
  for (const [file, hash] of Object.entries(assets)) {
    const live = file === 'dist/motalla.apk' ? 'app.apk' : file;
    const urls = [
      'https://talayemotalla.ir/' + live,
      'https://raw.githubusercontent.com/amirmsnahdt-cpu/Motalla-/' + revision + '/' + file
    ];
    let verified = false;
    for (const url of urls) {
      try {
        const response = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(45000)});
        if (!response.ok) continue;
        const data = Buffer.from(await response.arrayBuffer());
        if (digest(data) !== hash) continue;
        writeFileSync(file, data);
        verified = true;
        break;
      } catch { /* منبع دیگر هم باید دقیقاً با فایل مخزن همسان باشد */ }
    }
    if (!verified) throw Error('دریافت یا بررسی فایل انتشار ناموفق بود ' + file);
    console.log('Verified', file);
  }
}
