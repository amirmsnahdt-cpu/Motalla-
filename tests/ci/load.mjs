// فقط نمونهٔ محلی برنامه، پورت آزاد، پایگاه موقت و بدون ارسال گزارش استفاده
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const data = mkdtempSync(join(tmpdir(), 'motalla-load-'));
process.env.DATA_DIR = data;
process.env.SMS_PROV = 'fake';
try {
  const {default:{server}} = await import('../../server/server.js');
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const script = fileURLToPath(new URL('./status.k6.js', import.meta.url));
    const proc = spawn('k6', ['run', '--quiet', '--no-usage-report',
      '-e', 'LOCAL_PORT=' + server.address().port, script], {stdio:'inherit'});
    const [code] = await once(proc, 'exit');
    if (code !== 0) throw Error('k6 failed');
  } finally { server.close(); }
} finally { rmSync(data, {recursive:true, force:true}); }
