// Kiểm tra repo đã sẵn sàng để đưa lên GitHub và deploy Render: node tools/check-deploy.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0;
const ok = (name, cond, extra = '') => {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name + (extra ? '  ' + extra : ''));
  if (!cond) fails++;
};
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(root, p));

console.log('Cấu hình Render / Node');
const pkg = JSON.parse(read('package.json'));
for (const d of ['express', 'ws', 'three', 'esbuild']) ok(`package.json có dependency "${d}" (Render cần để build và chạy)`, !!(pkg.dependencies && pkg.dependencies[d]));
ok('script "start" chạy server', /server\/server\.js/.test(pkg.scripts.start || ''));
ok('script "build" đóng gói client', /client\/build\.js/.test(pkg.scripts.build || ''));
const yml = exists('render.yaml') ? read('render.yaml') : '';
ok('render.yaml tồn tại', !!yml);
ok('render.yaml: type web + runtime node', /type:\s*web/.test(yml) && /runtime:\s*node/.test(yml));
ok('render.yaml: build đóng gói client', /buildCommand:.*client\/build\.js/.test(yml));
ok('render.yaml: start chạy server', /startCommand:\s*node server\/server\.js/.test(yml));
ok('render.yaml: có healthCheckPath /health', /healthCheckPath:\s*\/health/.test(yml));
const server = read('server/server.js');
ok('server đọc cổng từ biến môi trường PORT (Render cấp)', /PORT/.test(read('server/src/config.js')) && /process\.env\[env\]/.test(read('server/src/config.js')));
ok('server lắng nghe 0.0.0.0', /0\.0\.0\.0/.test(server));
ok('server có /health', /\/health/.test(server));
ok('server phục vụ client (index.html, /dist, /assets) và WebSocket cùng một cổng', /express\.static/.test(server) && /new WebSocketServer\(\{ server/.test(server));

console.log('Client chạy bằng trình duyệt');
const cfg = read('client/src/config.js');
ok('client tự nối về chính địa chỉ trang (same-origin, wss khi https)', /window\.location\.host/.test(cfg) && /wss:\/\//.test(cfg));
const html = read('client/index.html');
ok('index.html nạp dist/bundle.js', /dist\/bundle\.js/.test(html));
for (const m of html.matchAll(/(?:src|href)="((?:assets\/|style\.css)[^"]*)"/g)) ok(`file "${m[1]}" được index.html tham chiếu tồn tại`, exists('client/' + m[1]));

console.log('Dữ liệu và kích thước');
const cm = path.join(root, 'client/assets/maps');
const sm = path.join(root, 'server/src/maps');
const names = fs.readdirSync(sm).filter((f) => f.endsWith('.json'));
let same = true;
for (const f of names) {
  const a = path.join(cm, f);
  if (!fs.existsSync(a) || fs.readFileSync(a, 'utf8') !== fs.readFileSync(path.join(sm, f), 'utf8')) { same = false; console.log('    lệch: ' + f); }
}
ok(`${names.length} bản đồ: client và server giống từng byte`, same);
let big = [];
let total = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['node_modules', '.git', 'dist', 'release'].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else { const s = fs.statSync(p).size; total += s; if (s > 50 * 1024 * 1024) big.push(`${path.relative(root, p)} (${(s / 1048576).toFixed(0)} MB)`); }
  }
})(root);
ok(`không có file nào > 50 MB (GitHub giới hạn 100 MB mỗi file)`, big.length === 0, big.join(', '));
console.log(`    tổng dung lượng mã nguồn + tài nguyên: ${(total / 1048576).toFixed(1)} MB`);
const gi = read('.gitignore');
ok('.gitignore bỏ node_modules và client/dist (Render tự build)', /node_modules\//.test(gi) && /client\/dist\//.test(gi));
ok('có workflow CI GitHub Actions', exists('.github/workflows/ci.yml'));

console.log(fails ? `\n${fails} mục CHƯA đạt` : '\nSẵn sàng deploy');
process.exit(fails ? 1 : 0);
