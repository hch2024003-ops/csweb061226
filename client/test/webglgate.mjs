// Cổng kiểm tra WebGL2: node test/webglgate.mjs
import assert from 'assert';
import { detectWebGL, gateMessage } from '../src/ui/webglGate.js';

const ok = (n) => console.log('  ✓ ' + n);
const gl2 = (renderer, lose = { loseContext() { lose.called = true; } }) => ({
  getContext: (t) => (t === 'webgl2' ? { getExtension: (n) => (n === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 1 } : n === 'WEBGL_lose_context' ? lose : null), getParameter: () => renderer } : null),
});
{ const lose = { loseContext() { lose.called = true; } };
  const r = detectWebGL(() => gl2('ANGLE (AMD Radeon RX 6600)', lose));
  assert(r.ok && !r.software && /Radeon/.test(r.renderer)); assert(lose.called, 'phải giải phóng context thử');
  ok('card thật: ok, không phải phần mềm, giải phóng context thử'); }
for (const name of ['Google SwiftShader', 'llvmpipe (LLVM 15)', 'Microsoft Basic Render Driver', 'ANGLE (Microsoft, WARP)']) {
  assert(detectWebGL(() => gl2(name)).software, name);
}
ok('nhận diện bộ vẽ phần mềm (SwiftShader, llvmpipe, Basic Render, WARP)');
{ const r = detectWebGL(() => ({ getContext: (t) => (t === 'webgl' ? {} : null) })); assert(!r.ok && r.reason === 'webgl1-only'); ok('chỉ có WebGL 1 => báo riêng'); }
{ const r = detectWebGL(() => ({ getContext: () => null })); assert(!r.ok && r.reason === 'none'); ok('không có WebGL => reason none'); }
{ const r = detectWebGL(() => { throw new Error('boom'); }); assert(!r.ok && r.reason === 'error' && /boom/.test(r.error)); ok('lỗi bất ngờ không làm sập, trả reason error'); }
{ const m = gateMessage({ reason: 'none' }); assert(m.steps.length >= 3 && /WebGL2/.test(m.title)); const m1 = gateMessage({ reason: 'webgl1-only' }); assert(/WebGL 1/.test(m1.title)); ok('thông báo có hướng dẫn sửa bằng tiếng Việt'); }
console.log('\nWEBGL GATE OK');
