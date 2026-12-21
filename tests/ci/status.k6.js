import http from 'k6/http';
import {check} from 'k6';

export const options = {
  vus: 4, iterations: 40, maxDuration: '20s',
  thresholds: {
    checks: ['rate==1'], http_req_failed: ['rate==0'],
    iterations: ['count==40'], http_req_duration: ['p(95)<2000']
  }
};

export default function () {
  const res = http.get('http://127.0.0.1:' + __ENV.LOCAL_PORT + '/api/status',
    {redirects:0, timeout:'4s'});
  check(res, {
    'local status OK': r => r.status === 200,
    'new temporary database': r => r.json('setup') === true,
    'application version present': r => r.json('ok') === true && Number(r.json('v')) > 0
  });
}
