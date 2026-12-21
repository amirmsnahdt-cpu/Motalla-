import {it, expect} from 'vitest';
import {createRequire} from 'node:module';
const {stockWalk, stockDay} = createRequire(import.meta.url)('../../server/stock-book.js');

const gold = (w, more={}) => ({t:'buy', a:'gold', cat:'متفرقه', w, ay:735, ...more});
const inv = (id, xr, more={}) => ({id, type:'inv', xr, ...more});
const book = (txs, cfg={}, day) => stockWalk([{id:1,txs}], cfg, day);

it('وزن واقعی ترازو مستقل از وزن معادل عیار و تا یک میلی‌گرم است', () => {
  const x = gold(15, {n:14.7});
  expect(book([inv(1,[x, gold(14.999, {t:'sell'})])]).get('متفرقه').w).toBe(0.001);
});
it('تکرار اعشار نباید کسری ساختگی بسازد', () => {
  const rows = Array.from({length:1000}, () => gold(0.001));
  expect(book([inv(1,[...rows, gold(1,{t:'out'})])]).get('متفرقه').w).toBe(0);
});
it('ردیف پولی، حواله، ماندهٔ قبلی و سند حذف‌شده موجودی فیزیکی نمی‌سازند', () => {
  const a = inv(1, [gold(3,{pul:true}),gold(4,{hv:true}),gold(5,{cat:'مانده قبلی'})]);
  expect(book([a,inv(2,[gold(10)],{del:true})]).size).toBe(0);
});
it('خروج بیشتر از موجودی کسری را حفظ می‌کند', () => {
  expect(book([inv(1,[gold(2),gold(2.003,{t:'out'})])]).get('متفرقه').w).toBe(-0.003);
});
it('ورود و خروج وزنی و شمارشی جدا می‌ماند', () => {
  const map = book([inv(1,[gold(2.11,{cnt:2}),gold(1.02,{t:'sell',cnt:1}),
    {a:'سکه',t:'buy',q:3},{a:'سکه',t:'out',q:2}])]);
  expect(map.get('متفرقه')).toMatchObject({w:1.09,n:1});
  expect(map.get('سکه')).toMatchObject({w:0,n:1});
});
it('اصلاح موجودی فقط گردش پس از مبنا را اضافه می‌کند', () => {
  const at='2026-03-20T20:29:59Z', next='2026-03-20T20:30:00Z';
  expect(stockDay(next)).toBe('2026-03-21');
  const cfg = {gstk:{'متفرقه':{w:12.123,at}}};
  const txs = [inv(1,[gold(10)],{at}),inv(2,[gold(0.03)],{at:next})];
  expect(book(txs,cfg,'2026-03-20').get('متفرقه').w).toBe(12.123);
  expect(book(txs,cfg,'2026-03-21').get('متفرقه').w).toBe(12.153);
});
