// فقط هنگام ساخت بستهٔ جایگزین لیارا، پیش از اجرای برنامه
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync, lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';

const repo = 'amirmsnahdt-cpu/Motalla-';
async function download(url, timeout) {
  const response = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(timeout)});
  if (!response.ok) throw Error('HTTP '+response.status);
  return Buffer.from(await response.arrayBuffer());
}

// فقط فایل‌های فهرست انتشار را در پوشهٔ موقت باز کن و پس از تطبیق تک‌تکشان به برنامه بده.
async function checkout(dir, revision, files) {
  const archive = join(dir,'source.tar.gz');
  const bytes = await download('https://codeload.github.com/'+repo+'/tar.gz/'+revision,90000);
  writeFileSync(archive,bytes);
  const names = files.map(file=>'Motalla--'+revision+'/'+file);
  execFileSync('tar',['-xzf',archive,'--strip-components=1','-C',dir,'--',...names],
    {stdio:'ignore',timeout:45000});
}

export async function restoreAssets(assets, revision, compact) {
  const dir = mkdtempSync(join(tmpdir(),'motalla-build-'));
  const files = Object.keys(assets);
  function save(file, data) {
    if (createHash('sha256').update(data).digest('hex')!==assets[file]) return false;
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,data);
    return true;
  }
  async function restore(file) {
    const path = join(dir,file);
    if (lstatSync(path,{throwIfNoEntry:false})?.isFile() && save(file,readFileSync(path))) return;
    const urls = [
      'https://raw.githubusercontent.com/'+repo+'/'+revision+'/'+file,
      'https://raw.githack.com/'+repo+'/'+revision+'/'+file
    ];
    if (file.startsWith('ocr/') || file.startsWith('fonts/') || file.startsWith('banks/'))
      urls.unshift('https://talayemotalla.ir/'+file);
    for (const url of urls) {
      try {
        if (save(file,await download(url,45000))) return;
      } catch { /* منبع دیگر هم باید دقیقاً با فایل مخزن همسان باشد */ }
    }
    throw Error('دریافت یا بررسی فایل انتشار ناموفق بود ' + file);
  }
  try {
    if (compact) {
      try { await checkout(dir,revision,files); }
      catch { console.log('Checking individual files against the release manifest'); }
    }
    for (let i=0;i<files.length;i+=5) await Promise.all(files.slice(i,i+5).map(restore));
    console.log('Verified release files:',files.length);
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
