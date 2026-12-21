// خواسته صاحب اپ، نتیجهٔ خالی، ناقص، لغوشده یا مربوط به نسخهٔ دیگر اجازهٔ انتشار ندارد.
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

export function verifyJobs(jobs, sha) {
  const required = ['core', 'browser', 'safety', 'codeql'];
  if (!/^[a-f0-9]{40}$/.test(sha) || !jobs || Object.keys(jobs).length !== required.length ||
      required.some(id => jobs[id]?.result !== 'success' || jobs[id].outputs?.sha !== sha))
    throw Error('Incomplete checks or wrong revision');
  return 'verified_sha=' + sha;
}

export function verifyServer(tap) {
  const count = key => Number(tap.match(new RegExp('^# ' + key + ' ([0-9]+)$','m'))?.[1]);
  if (!(count('tests') > 0) || count('tests') !== count('pass') ||
      ['fail','cancelled','skipped','todo'].some(k => count(k) !== 0))
    throw Error('Incomplete server test report');
}

export function verifyVitest(report) {
  if (report.success !== true || !(report.numTotalTests > 0) ||
      report.numPassedTests !== report.numTotalTests || report.numFailedTestSuites !== 0 ||
      !report.testResults?.length || report.testResults.some(s => s.status !== 'passed' ||
        !s.assertionResults?.length || s.assertionResults.some(t => t.status !== 'passed')))
    throw Error('Incomplete Vitest report');
}

export function verifyScan(scan) {
  if (!scan.runs?.length) throw Error('Missing CodeQL run');
  for (const run of scan.runs) {
    if (run.tool?.driver?.name !== 'CodeQL' || !Array.isArray(run.results) ||
        run.invocations?.some(i => !i.executionSuccessful))
      throw Error('Incomplete CodeQL analysis');
    if (run.results.length) {
      for (const r of run.results) console.error('CodeQL', r.ruleId, r.locations?.[0]?.physicalLocation?.artifactLocation?.uri);
      throw Error('CodeQL findings: ' + run.results.length);
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [kind, path] = process.argv.slice(2);
  const read = p => readFileSync(p, 'utf8');
  switch (kind) {
    case 'jobs': console.log(verifyJobs(JSON.parse(process.env.CHECK_RESULTS), process.env.GITHUB_SHA)); break;
    case 'server': verifyServer(read(path)); break;
    case 'vitest': verifyVitest(JSON.parse(read(path))); break;
    case 'codeql': {
      const files = readdirSync(path).filter(f => f.endsWith('.sarif'));
      if (!files.length) throw Error('Missing SARIF output');
      for (const f of files) verifyScan(JSON.parse(read(join(path, f))));
      break;
    }
    default: throw Error('Unknown report type');
  }
}
