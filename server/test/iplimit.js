'use strict';
// Giới hạn kết nối theo IP: node test/iplimit.js
const assert = require('assert');
const { IpLimiter, clientIp, isPrivate } = require('../src/network/ipLimit');

let t = 0;
const mk = (o) => new IpLimiter({ ...o, now: () => t });
const ok = (name) => console.log('  ✓ ' + name);

{ const l = mk({ maxConcurrent: 3, maxPerWindow: 100 });
  for (let i = 0; i < 3; i++) assert(l.tryAcquire('8.8.8.8').ok);
  assert.strictEqual(l.tryAcquire('8.8.8.8').reason, 'concurrent');
  assert(l.tryAcquire('1.1.1.1').ok);
  l.release('8.8.8.8');
  assert(l.tryAcquire('8.8.8.8').ok);
  ok('giới hạn kết nối đồng thời theo từng IP, nhả ra thì nối lại được'); }
{ const l = mk({ maxConcurrent: 100, maxPerWindow: 5, windowMs: 10000 });
  t = 0;
  for (let i = 0; i < 5; i++) { assert(l.tryAcquire('9.9.9.9').ok); l.release('9.9.9.9'); }
  assert.strictEqual(l.tryAcquire('9.9.9.9').reason, 'rate');
  t = 10001;
  assert(l.tryAcquire('9.9.9.9').ok);
  ok('chặn nối-ngắt liên tục trong cửa sổ thời gian, hết cửa sổ thì cho lại'); }
{ const l = mk({ maxConcurrent: 1, maxPerWindow: 1 });
  for (const ip of ['127.0.0.1', '::1', '192.168.1.5', '10.0.0.2', '172.20.1.1', '::ffff:127.0.0.1']) { assert(isPrivate(ip), ip); for (let i = 0; i < 5; i++) assert(l.tryAcquire(ip).ok); }
  assert(!isPrivate('172.32.0.1') && !isPrivate('8.8.8.8'));
  ok('địa chỉ nội bộ (LAN, localhost) không bị giới hạn'); }
{ const req = { headers: { 'x-forwarded-for': '6.6.6.6, 203.0.113.9' }, socket: { remoteAddress: '10.1.2.3' } };
  assert.strictEqual(clientIp(req, true), '203.0.113.9');
  assert.strictEqual(clientIp(req, false), '10.1.2.3');
  assert.strictEqual(clientIp({ headers: {}, socket: { remoteAddress: '::ffff:5.5.5.5' } }, true), '5.5.5.5');
  assert.strictEqual(clientIp({ headers: {} }, false), 'unknown');
  ok('phía sau proxy dùng IP do proxy thêm vào (cuối), không tin phần tử đầu có thể giả mạo'); }
{ const l = mk({ maxPerWindow: 10, windowMs: 1000 }); t = 0; l.tryAcquire('4.4.4.4'); t = 5000; l.sweep();
  assert.strictEqual(l.recent.size, 0); ok('dọn bộ nhớ IP cũ'); }
console.log('\nIP LIMIT OK');
