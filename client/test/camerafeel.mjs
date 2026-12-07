// Cảm giác camera: node test/camerafeel.mjs
import assert from 'assert';
import { CameraFeel, FEEL } from '../src/game/cameraFeel.js';

const step = (f, secs, s, dt = 1 / 60) => { let o; for (let t = 0; t < secs; t += dt) o = f.update(dt, s); return o; };
const idle = { speed: 0, lateral: 0, vy: 0, grounded: true, scoped: false, onLadder: false, crouching: false };
const run = { ...idle, speed: 5.6 };
let n = 0;
const ok = (name, c, extra = '') => { assert(c, name + ' ' + extra); console.log('  ✓ ' + name); n++; };

{ const f = new CameraFeel(1); const o = step(f, 2, idle);
  ok('đứng yên: không nhún, không nghiêng', Math.abs(o.dy) < 1e-6 && Math.abs(o.dx) < 1e-6 && Math.abs(o.roll) < 1e-6 && o.fov === 0); }
{ const f = new CameraFeel(1); let min = 9, max = -9, maxX = 0;
  for (let t = 0; t < 4; t += 1 / 60) { const o = f.update(1 / 60, run); if (t > 1) { min = Math.min(min, o.dy); max = Math.max(max, o.dy); maxX = Math.max(maxX, Math.abs(o.dx)); } }
  ok('chạy: nhún dọc có biên độ ~±' + FEEL.bobY + ' m', max - min > FEEL.bobY * 1.2 && max - min < FEEL.bobY * 2.4, `biên độ=${(max - min).toFixed(3)}`);
  ok('chạy: nhún ngang nhỏ hơn nhún dọc', maxX > 0.003 && maxX <= FEEL.bobX * 1.2);
  ok('chạy: nhún không vượt 4 cm (không ảnh hưởng ngắm)', max < 0.04 && min > -0.06); }
{ const f = new CameraFeel(1); let maxWalk = 0, maxRun = 0;
  step(f, 1, { ...idle, speed: 2.8 });
  for (let t = 0; t < 2; t += 1 / 60) maxWalk = Math.max(maxWalk, Math.abs(f.update(1 / 60, { ...idle, speed: 2.8 }).dy));
  const g = new CameraFeel(1); step(g, 1, run);
  for (let t = 0; t < 2; t += 1 / 60) maxRun = Math.max(maxRun, Math.abs(g.update(1 / 60, run).dy));
  ok('đi bộ nhún nhẹ hơn chạy', maxWalk < maxRun); }
{ const f = new CameraFeel(1); let amp = 0;
  step(f, 1, { ...run, scoped: true }); for (let t = 0; t < 2; t += 1 / 60) amp = Math.max(amp, Math.abs(f.update(1 / 60, { ...run, scoped: true }).dy));
  ok('ngắm ống kính: nhún gần như tắt', amp < 0.008, `amp=${amp.toFixed(4)}`); }
{ const f = new CameraFeel(1); const oR = step(f, 1, { ...idle, lateral: 5.6 }); const g = new CameraFeel(1); const oL = step(g, 1, { ...idle, lateral: -5.6 });
  ok('đi ngang phải/trái nghiêng ngược chiều', oR.roll * oL.roll < 0 && Math.abs(oR.roll) > 0.01 && Math.abs(oR.roll) < 0.03); }
{ const f = new CameraFeel(1);
  step(f, 0.5, { ...idle, grounded: false, vy: -12 }); // đang rơi
  let o = f.update(1 / 60, { ...idle, grounded: true, vy: 0 });
  let low = 0; for (let t = 0; t < 0.3; t += 1 / 60) { o = f.update(1 / 60, idle); low = Math.min(low, o.dy); }
  ok('rơi nhanh rồi chạm đất: camera hụt xuống rồi hồi', low < -0.04 && low >= -FEEL.landMax - 0.01, `hụt=${low.toFixed(3)}`);
  o = step(f, 1, idle);
  ok('hụt tiếp đất hồi về 0 sau 1 giây', Math.abs(o.dy) < 0.002 && Math.abs(o.pitch) < 0.002);
  const g = new CameraFeel(1); step(g, 0.3, { ...idle, grounded: false, vy: -2 }); g.update(1 / 60, idle); let sm = 0; for (let t = 0; t < 0.3; t += 1 / 60) sm = Math.min(sm, g.update(1 / 60, idle).dy);
  ok('nhảy thấp (vy -2) tiếp đất không hụt', sm > -0.002); }
{ const f = new CameraFeel(0); const o = step(f, 1, run); ok('intensity 0 tắt hoàn toàn', o.dy === 0 && o.roll === 0 && o.fov === 0 && o.pitch === 0); }
{ const f = new CameraFeel(1); const o = step(f, 2, run); ok('chạy hết tốc độ giãn FOV ~' + FEEL.fovRun + '°', o.fov > 1.2 && o.fov <= FEEL.fovRun + 0.05); }
{ const f = new CameraFeel(1); let bad = false;
  for (let i = 0; i < 20000; i++) { const o = f.update(i % 7 === 0 ? 0.5 : 1 / 60, { speed: Math.random() * 9, lateral: Math.random() * 12 - 6, vy: Math.random() * 30 - 20, grounded: Math.random() < 0.6, scoped: Math.random() < 0.2, onLadder: false, crouching: Math.random() < 0.3 }); if (![o.dy, o.dx, o.roll, o.pitch, o.fov].every(Number.isFinite) || Math.abs(o.dy) > 0.3) bad = true; }
  ok('dữ liệu ngẫu nhiên/khung dài: luôn hữu hạn và có giới hạn', !bad); }
console.log(`\nCAMERA FEEL OK (${n} kiểm tra)`);
