// Kiểm tra bản quyền trước khi bán: node tools/license-audit.mjs [--write]
//  1) Mọi file tài nguyên nhị phân trong client/assets phải thuộc một mục trong client/assets/licenses.json (khớp theo tiền tố đường dẫn).
//  2) Quét mã/tài liệu tìm tên nhãn hiệu và nội dung tham chiếu tài sản của bên thứ ba.
//  3) Liệt kê bản đồ trong tools/commercial-blocklist.json.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const assets = path.join(root, 'client/assets');
const BIN = /\.(png|jpe?g|webp|glb|gltf|ktx2|ogg|mp3|wav|woff2?|ttf|otf|svg)$/i;
const lic = JSON.parse(fs.readFileSync(path.join(assets, 'licenses.json'), 'utf8'));
const prefixes = Object.keys(lic);

const uncovered = [];
const covered = new Map();
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!BIN.test(e.name)) continue;
    const rel = path.relative(assets, p).split(path.sep).join('/');
    const hit = prefixes.find((x) => rel.startsWith(x));
    if (hit) covered.set(hit, (covered.get(hit) || 0) + 1);
    else uncovered.push(rel);
  }
})(assets);

const TERMS = [
  [/counter-?strike|counter-?terrorist/i, 'Nhãn hiệu Counter-Strike (Valve)'],
  [/\bvalve\b/i, 'Tham chiếu Valve'],
  [/\bcs_[a-z0-9_]+|\bde_[a-z0-9_]+|\bas_[a-z]{4,}/i, 'Tên bản đồ gốc của Valve (cs_/de_/as_)'],
  [/\bawp\b|desert ?eagle|\bak-?47\b|\bm4a1\b|\bglock\b|\bmp5\b|\bm249\b/i, 'Tên súng/nhãn hiệu nhà sản xuất'],
];
const hits = new Map();
const SKIP = new Set(['node_modules', '.git', 'dist', 'release']);
(function scan(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) { scan(p); continue; }
    if (!/\.(js|mjs|cjs|json|md|html|yaml|yml|txt|bat)$/i.test(e.name)) continue;
    if (/(package-lock|licenses)\.json$|license-audit\.mjs$|DEPLOY-RENDER|COMMERCIAL-READINESS|ASSETS-LICENSE-AUDIT|commercial-blocklist/i.test(e.name)) continue;
    if (fs.statSync(p).size > 2_000_000) continue;
    const txt = fs.readFileSync(p, 'utf8');
    for (const [re, label] of TERMS) {
      const m = txt.match(re);
      if (m) { const k = label; if (!hits.has(k)) hits.set(k, []); hits.get(k).push(`${path.relative(root, p).split(path.sep).join('/')} ("${m[0]}")`); }
    }
  }
})(root);

const block = JSON.parse(fs.readFileSync(path.join(root, 'tools/commercial-blocklist.json'), 'utf8'));
const lines = [];
const log = (s = '') => { console.log(s); lines.push(s); };
log('# Kiểm tra bản quyền tài nguyên (tự sinh bởi tools/license-audit.mjs)\n');
log(`## 1. Tài nguyên đã có giấy phép (${prefixes.length} mục)`);
for (const k of prefixes) log(`- \`${k}\`: ${lic[k].name} - ${lic[k].author || '?'} - ${lic[k].source || ''} (${covered.get(k) || 0} file)`);
log(`\n## 2. Tài nguyên CHƯA có giấy phép trong licenses.json (${uncovered.length} file)`);
if (!uncovered.length) log('- Không có.');
const byDir = new Map();
for (const f of uncovered) { const d = f.split('/').slice(0, 3).join('/'); byDir.set(d, (byDir.get(d) || 0) + 1); }
for (const [d, n] of [...byDir].sort()) log(`- \`${d}\`: ${n} file - cần xác định nguồn gốc và giấy phép hoặc thay thế`);
log('\n## 3. Tên/nhãn hiệu cần xử lý trong mã và tài liệu');
if (!hits.size) log('- Không có.');
for (const [label, files] of hits) { log(`- **${label}** (${files.length} file): ${files.slice(0, 6).join(', ')}${files.length > 6 ? ', ...' : ''}`); }
log('\n## 4. Bản đồ bị loại khỏi bản thương mại (HACHIHI_COMMERCIAL=1)');
for (const id of block.maps) log(`- \`${id}\`: ${block.reason[id] || ''}`);
if (process.argv.includes('--write')) {
  fs.writeFileSync(path.join(root, 'docs/ASSETS-LICENSE-AUDIT.md'), lines.join('\n') + '\n', 'utf8');
  console.log('\nĐã ghi docs/ASSETS-LICENSE-AUDIT.md');
}
process.exit(uncovered.length || hits.size ? 1 : 0);
