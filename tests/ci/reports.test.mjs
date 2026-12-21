import {it, expect} from 'vitest';
import {verifyServer, verifyVitest, verifyScan} from '../../tools/check-results.mjs';

const tap = '# tests 2\n# pass 2\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n';
it('گزارش کامل سرور پذیرفته می‌شود', () => expect(() => verifyServer(tap)).not.toThrow());
it.each(['fail','skipped','todo','cancelled'])('گزارش سرور با یک مورد %s رد می‌شود', k => {
  expect(() => verifyServer(tap.replace(k+' 0', k+' 1'))).toThrow();
});
it('گزارش خالی یا ناقص سرور رد می‌شود', () => {
  for (const s of ['',tap.replaceAll('2','0'),tap.slice(0,-9),tap.replace('pass 2','pass 1')])
    expect(() => verifyServer(s)).toThrow();
});
it('موفقیت کلی با آزمون اجرا نشده کافی نیست', () => {
  const row = {status:'passed'};
  const report = {success:true,numTotalTests:1,numPassedTests:1,numFailedTestSuites:0,
    testResults:[{status:'passed',assertionResults:[row]}]};
  expect(() => verifyVitest(report)).not.toThrow();
  for (row.status of ['failed','skipped','pending','todo']) expect(() => verifyVitest(report)).toThrow();
  expect(() => verifyVitest({...report, testResults:[]})).toThrow();
});
it('گزارش امنیتی باید کامل، معتبر و بدون یافته باشد', () => {
  const run = {tool:{driver:{name:'CodeQL'}},results:[]};
  expect(() => verifyScan({runs:[run]})).not.toThrow();
  for (const runs of [[],[{}],[{...run,results:[{ruleId:'example'}]}],
    [{...run,invocations:[{executionSuccessful:false}]}]])
    expect(() => verifyScan({runs})).toThrow();
});
