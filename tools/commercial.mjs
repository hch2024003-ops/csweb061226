// Chạy build/server ở chế độ thương mại, dùng được trên Windows/Linux/macOS: node tools/commercial.mjs build | start
import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv[2];
const cmd = mode === 'build' ? ['client/build.js', '--min'] : mode === 'start' ? ['server/server.js'] : null;
if (!cmd) { console.error('Dùng: node tools/commercial.mjs build | start'); process.exit(2); }
const r = spawnSync(process.execPath, cmd, { cwd: root, stdio: 'inherit', env: { ...process.env, HACHIHI_COMMERCIAL: '1' } });
process.exit(r.status ?? 1);
