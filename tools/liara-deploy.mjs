// v135.8 خواسته صاحب اپ، در صورت قطع ارتباط فقط آپلود منبع تکرار شود.
// ساخت و پیگیری نسخه و تنظیم دیسک‌ها همچنان با CLI رسمی لیارا انجام می‌شود.
import {createHash} from 'node:crypto';
import {execFileSync, spawn} from 'node:child_process';
import {mkdtempSync, readdirSync, readFileSync, rmSync, statSync, unlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

// خواسته صاحب اپ، پیش از بارگذاری ابزار لیارا همان نسخهٔ آزموده را کنترل کن.
const revision = process.env.GITHUB_SHA;
if (process.env.GITHUB_ACTIONS !== 'true' || process.env.GITHUB_REF !== 'refs/heads/main' ||
    !/^[a-f0-9]{40}$/.test(revision) || process.env.MOTALLA_VERIFIED_SHA !== revision ||
    execFileSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8'}).trim() !== revision)
  throw Error('Unverified release');

const cli = join(process.env.RUNNER_TEMP, 'liara', 'node_modules', '@liara', 'cli');
const {default: Deploy} = await import(pathToFileURL(join(cli, 'lib/commands/deploy.js')));
const token = process.env.LIARA_API_TOKEN;
const app = process.env.LIARA_APP || 'motalla';
if (!token || /[\r\n]/.test(token) || !/^[a-z0-9-]+$/.test(app))
  throw Error('تنظیمات انتشار ناقص است');

function smallerBundle(source, dir, compact) {
  const stage = mkdtempSync(join(dir,'stage-'));
  execFileSync('tar',['-xzf',source,'-C',stage]);
  // در کوچک‌ترین بسته، فهرست تأییدشدهٔ همان کامیت به‌همراه مشخصات Node فرستاده می‌شود.
  const files = compact ? readdirSync(stage,{recursive:true}).filter(file=>
    !file.startsWith('.') && file!=='package.json' && statSync(join(stage,file)).isFile())
    : ['ocr/tesseract-core-lstm.wasm.js','ocr/eng.traineddata.gz','ocr/fas.traineddata.gz'];
  const hashes = {};
  for (const file of files) {
    const path = join(stage,file);
    hashes[file] = createHash('sha256').update(readFileSync(path)).digest('hex');
    unlinkSync(path);
  }
  // هوک ساخت فقط در نسخهٔ موقت افزوده می‌شود. فایل اجرایی برنامه تغییری ندارد.
  const restore = readFileSync(new URL('./liara-assets.mjs',import.meta.url),'utf8');
  const command = 'await restoreAssets(' + JSON.stringify(hashes) + ',' + JSON.stringify(revision) + ',' + compact + ');';
  writeFileSync(join(stage,'liara_pre_build.sh'),
    "#!/bin/sh\nset -eu\nnode --input-type=module <<'JS'\n" + restore + '\n' + command + '\nJS\n',
    {mode:0o755,flag:'wx'});
  const out = join(dir,'reduced.tar.gz');
  execFileSync('tar',['-czf',out,'-C',stage,'.']);
  return out;
}

async function sendSource(file, attempt) {
  // ارسال با طول معلوم، بدون دنبال‌کردن تغییر مسیر یا ثبت توکن و بدنهٔ پاسخ در گزارش
  const proc = spawn('curl', [
    '--disable',
    '--silent','--ipv4','--http1.1','--connect-timeout','20','--max-time',attempt===3?'240':'150',
    '--header','@-','--header','Expect:',
    '--form','file=@' + file + ';type=application/gzip',
    '--write-out','\n%{http_code} %{size_upload} %{time_total} %{time_starttransfer} %{time_appconnect}',
    'https://api.iran.liara.ir/v2/projects/' + app + '/sources'
  ], {stdio:['pipe','pipe','ignore']});
  let output='';
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', chunk=>{ output+=chunk; });
  const result = new Promise((resolve,reject)=>{
    proc.on('error',reject);
    proc.on('close', (code,signal)=>signal ? reject(Error('بارگذاری قطع شد')) : resolve(code));
  });
  proc.stdin.on('error',()=>{});
  proc.stdin.end('Authorization: Bearer ' + token + '\n');
  const status=await result;
  output=output.trimEnd();
  const split = output.lastIndexOf('\n');
  const [http, bytes, seconds, response, connected] = output.slice(split+1).split(' ').map(Number);
  console.log('Upload',attempt,'archive',statSync(file).size,'bytes sent',bytes,
    'HTTP',http,'curl',status,'seconds',seconds,'TLS',connected,'first response',response);
  if (!status && http>=200 && http<300) {
    let sourceID;
    try { sourceID = JSON.parse(output.slice(0,split)).sourceID; } catch {}
    if (typeof sourceID !== 'string'||!sourceID) throw Error('شناسهٔ معتبر منبع برنگشت');
    return sourceID;
  }
  const transient = [6,7,18,28,35,52,55,56].includes(status) ||
    [408,413,500,502,503,504,520,522,524].includes(http);
  if (!transient) throw Error('بارگذاری رد شد. کد HTTP ' + http);
}

class LiaraDeploy extends Deploy {
  async upload(project, source) {
    if (project!==app) throw Error('نام برنامه با مقصد انتشار همخوانی ندارد');
    const dir = mkdtempSync(join(tmpdir(),'motalla-upload-'));
    try {
      for (let attempt=1; attempt<=3; attempt++) {
        const file = attempt===1 ? source : smallerBundle(source,dir,attempt===3);
        const id = await sendSource(file,attempt);
        if (id) return id;
      }
      throw Error('بارگذاری کامل نشد. درخواست ساخت ارسال نشد');
    } finally {
      rmSync(dir,{recursive:true,force:true});
      unlinkSync(source);
    }
  }
}

await LiaraDeploy.run(['--app='+app,'--api-token='+token,'--region=iran','--no-app-logs'],cli);
