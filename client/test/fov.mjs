// Góc nhìn (FOV) do người chơi chỉnh: node test/fov.mjs
import assert from 'assert';
import * as scope from '../src/ui/scope.js';

const ok = (n) => console.log('  ✓ ' + n);
assert.strictEqual(scope.BASE_FOV, 75); ok('mặc định 75°');
assert.strictEqual(scope.setBaseFov(90), 90); assert.strictEqual(scope.BASE_FOV, 90); ok('đặt 90° và mọi nơi import thấy giá trị mới (liên kết sống)');
assert.strictEqual(scope.setBaseFov(500), scope.FOV_MAX); ok('chặn trên ' + scope.FOV_MAX + '°');
assert.strictEqual(scope.setBaseFov(1), scope.FOV_MIN); ok('chặn dưới ' + scope.FOV_MIN + '°');
assert.strictEqual(scope.setBaseFov('abc'), scope.FOV_DEFAULT); assert.strictEqual(scope.setBaseFov(undefined), scope.FOV_DEFAULT); ok('giá trị rác quay về mặc định');
assert.strictEqual(scope.setBaseFov('82.6'), 83); ok('làm tròn số nguyên, nhận cả chuỗi từ localStorage');
console.log('\nFOV OK');
