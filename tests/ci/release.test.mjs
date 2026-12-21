import {describe, expect, it} from 'vitest';
import {parse} from 'yaml';
import {readFileSync, readdirSync} from 'node:fs';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const cwd = fileURLToPath(new URL('../../', import.meta.url));
const sha = execFileSync('git', ['rev-parse', 'HEAD'], {cwd, encoding: 'utf8'}).trim();
const other = '0'.repeat(40);
const workflows = resolve(cwd, '.github/workflows');
const read = file => readFileSync(resolve(workflows, file), 'utf8');
const release = parse(read('deploy-liara.yml'));
const tests = parse(read('tests.yml'));
const required = ['core', 'browser', 'safety', 'codeql'];

describe('اجازهٔ انتشار', () => {
  it('فقط یک مسیر انتشار دارد و تست‌ها به کلید لیارا دسترسی ندارند', () => {
    const routes = readdirSync(workflows).filter(file => /\.ya?ml$/.test(file)
      && /LIARA_API_TOKEN|liara-deploy|liara deploy/.test(read(file)));
    expect(routes).toEqual(['deploy-liara.yml']);
    expect(Object.keys(release.on).sort()).toEqual(['schedule', 'workflow_dispatch']);
    expect(release.on.schedule).toHaveLength(3);
    expect(release.jobs.verify.uses).toBe('./.github/workflows/tests.yml');
    expect(release.jobs.verify.secrets).toBeUndefined();
    expect(release.jobs.deploy.needs).toBe('verify');
    expect(release.jobs.deploy.if).toContain("needs.verify.result == 'success'");
    expect(release.jobs.deploy.if).toContain('needs.verify.outputs.verified_sha == github.sha');
    expect(release.jobs.deploy.if).toContain("github.ref == 'refs/heads/main'");
    expect(release.jobs.deploy.steps.filter(s => s.env?.LIARA_API_TOKEN)).toHaveLength(1);
    expect(release.jobs.deploy.steps.at(-1).env.MOTALLA_VERIFIED_SHA).toContain('needs.verify.outputs.verified_sha');
    expect(release.jobs.deploy.steps.at(-1).run).toContain('node tools/liara-deploy.mjs');
    expect(read('deploy-liara.yml')).not.toContain('continue-on-error');
  });

  it('هیچ کار یا آزمونی از شرط نهایی کنار گذاشته نمی‌شود', () => {
    const jobs = tests.jobs;
    expect(tests.on.workflow_call.outputs.verified_sha.value).toContain('jobs.gate.outputs.verified_sha');
    expect([...jobs.gate.needs].sort()).toEqual([...required].sort());
    expect(Object.keys(jobs).filter(k => k !== 'gate').sort()).toEqual([...required].sort());
    for (const id of required) {
      expect(jobs[id].if).toBeUndefined();
      for (const step of jobs[id].steps) expect(step.if).toBeUndefined();
    }
    const source = read('tests.yml');
    expect(source).not.toMatch(/continue-on-error|secrets\.|\|\|\s*true/);
    for (const tool of ['build.py --check', 'npm test', 'npm audit', 'tests/smoke.mjs',
      'SMOKE_DARK=1', 'ci/load', 'gitleaks', 'codeql-action/analyze', 'check-results.mjs']) {
      expect(source).toContain(tool);
    }
  });
  const clean = () => Object.fromEntries(required.map(k => [k, {result:'success', outputs:{sha}}]));
  function gate(jobs) {
    return spawnSync(process.execPath, ['tools/check-results.mjs','jobs'], {
      cwd, env: {GITHUB_SHA: sha, CHECK_RESULTS: JSON.stringify(jobs)}, encoding:'utf8'
    });
  }
  it('برای چهار نتیجهٔ سالمِ یک نسخه فقط همان شناسه را برمی‌گرداند', () => {
    const out = gate(clean());
    expect(out.status, out.stderr).toBe(0);
    expect(out.stdout.trim()).toBe('verified_sha=' + sha);
  });
  for (const field of required) {
    it.each(['failure','cancelled','skipped','missing','wrong-sha','no-output'])(
      field + ' / %s اجازهٔ انتشار ندارد', reason => {
        const jobs = clean();
        if (reason === 'missing') delete jobs[field];
        else if (reason === 'wrong-sha') jobs[field].outputs.sha = other;
        else if (reason === 'no-output') delete jobs[field].outputs;
        else jobs[field].result = reason;
        const out = gate(jobs);
        expect(out.status).toBe(1);
        expect(out.stderr).toContain('Incomplete checks');
        expect(out.stdout.trim()).toBe('');
      });
  }
  it.each([
    ['محلی', {GITHUB_ACTIONS:'false'}],
    ['شاخهٔ دیگر', {GITHUB_REF:'refs/heads/demo'}],
    ['بدون نتیجه', {MOTALLA_VERIFIED_SHA:''}],
    ['نسخهٔ دیگر', {MOTALLA_VERIFIED_SHA:other}],
    ['کد متفاوت روی دیسک', {MOTALLA_VERIFIED_SHA:other, GITHUB_SHA:other}]
  ])('قبل از خواندن توکن متوقف می‌شود / %s', (_, overrides) => {
    const out = spawnSync(process.execPath, ['tools/liara-deploy.mjs'], {
      cwd, encoding:'utf8', env: {PATH:process.env.PATH, GITHUB_ACTIONS:'true',
        GITHUB_REF:'refs/heads/main', GITHUB_SHA:sha, MOTALLA_VERIFIED_SHA:sha, ...overrides}
    });
    expect(out.status).toBe(1);
    expect(out.stderr).toContain('Unverified release');
  });
});
