// Tên của một bản dựng: SHA của git và mã băm nội dung cả thư mục dist, để số đo và ảnh nào cũng truy ngược được về đúng bản.   node tools/ban_dung.mjs [dist]
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
export function banDung(dist) {
  const goc = path.resolve(dist || process.env.DIST || fileURLToPath(new URL('../dist', import.meta.url))), h = createHash('sha256'), tep = []; const quet = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) quet(p); else tep.push(p); } }; quet(goc); tep.sort();
  for (const f of tep) h.update(path.relative(goc, f).split(path.sep).join('/') + '\0' + createHash('sha256').update(fs.readFileSync(f)).digest('hex') + '\n'); let sha = null; try { sha = execSync('git rev-parse HEAD', { cwd: path.dirname(fileURLToPath(import.meta.url)) }).toString().trim(); } catch { /* không có git */ }
  return { ma_nguon: sha, bam: h.digest('hex'), so_tep: tep.length };
}
if (import.meta.url === `file://${process.argv[1]}`) console.log(JSON.stringify(banDung(process.argv[2])));
