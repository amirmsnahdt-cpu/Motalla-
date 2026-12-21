import {it, expect} from 'vitest';
import {spawnSync} from 'node:child_process';
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parse} from 'yaml';

const cwd = fileURLToPath(new URL('../../', import.meta.url));
const jobs = parse(readFileSync(cwd + '.github/workflows/deploy-liara.yml', 'utf8')).jobs;
const version = Number(readFileSync(cwd + 'index.html','utf8').match(/const APP_V=([\d.]+)/)[1]);
const sha = '1'.repeat(40);
const success = {head_sha:sha, status:'completed', conclusion:'success'};

// اجرای همان فرمان‌های گردش کار با پاسخ‌های ساختگی، بدون دسترسی به شبکه یا کلیدها
function simulate(script, env) {
  const fixtures = [
    'curl() { echo "$SERVER"; }',
    'git() { echo "$CHANGES"; }',
    'gh() { if [[ "$2" == */commits/main ]]; then echo "$HEAD"; else echo "$RESULT"; fi; }'
  ].join('\n');
  const dir = mkdtempSync(join(tmpdir(), 'motalla-plan-'));
  const output = join(dir,'result');
  try {
    const run = spawnSync('bash',['-eo', 'pipefail', '-c', fixtures + '\n' + script], {
      cwd,encoding:'utf8', env:{PATH:process.env.PATH, GITHUB_OUTPUT:output,
        GITHUB_REPOSITORY:'demo/app', GITHUB_SHA:sha, ...env}
    });
    return {...run, output:existsSync(output) ? readFileSync(output,'utf8') : ''};
  } finally { rmSync(dir,{recursive:true,force:true}); }
}

it.each([
  ['schedule', version, false],
  ['schedule', version-1, true],
  ['workflow_dispatch', version, true]
])('تصمیم انتشار %s برای نسخهٔ %s', (event, v, shouldRun) => {
  const out = simulate(jobs.plan.steps.at(-1).run, {GITHUB_EVENT_NAME:event, SERVER:JSON.stringify({v})});
  expect(out.status, out.stderr).toBe(0);
  expect(out.output.includes('required=true')).toBe(shouldRun);
});
it('پاسخ نامعتبر سرور مجوز انتشار شبانه نمی‌دهد', () => {
  const out = simulate(jobs.plan.steps.at(-1).run,{GITHUB_EVENT_NAME:'schedule',SERVER:'{}'});
  expect(out.status).not.toBe(0);
  expect(out.output).not.toContain('required=true');
});
it.each([
  ['موفقیت',success,sha,'',true],
  ['شکست', {...success,conclusion:'failure'},sha,'',false],
  ['لغو', {...success,conclusion:'cancelled'},sha,'',false],
  ['در حال اجرا', {...success,status:'in_progress'},sha,'',false],
  ['نبود نتیجه',null,sha,'',false],
  ['نتیجهٔ نسخهٔ دیگر',{...success,head_sha:'other'},sha,'',false],
  ['تغییر شاخه پس از آزمون',success,'other','',false],
  ['تغییر فایل محلی',success,sha,' M app.js',false]
])('کنترل گیت‌هاب پیش از انتشار / %s', (_, run, head, changes, allowed) => {
  const result = JSON.stringify({workflow_runs:run?[run]:[]});
  const out = simulate(jobs.deploy.steps.at(-2).run, {RESULT:result, HEAD:head, CHANGES:changes});
  expect(out.status === 0, out.stderr).toBe(allowed);
});
