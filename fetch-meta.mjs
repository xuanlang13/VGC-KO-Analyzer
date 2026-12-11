import fs from 'node:fs/promises';
import { normalizeMeta } from './core.mjs';
import { SOURCE, getJson } from './meta-store.mjs';

const target = new URL('./data/meta-doubles.json', import.meta.url);
try {
  await fs.access(target);
  console.log('已保留现有环境快照。');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  const raw = await getJson(SOURCE);
  const { generatedAt, rows } = normalizeMeta(raw);
  if (!Number.isFinite(Date.parse(generatedAt)) || rows.length !== 50) {
    throw new Error('上游未返回完整的双打前 50 快照。');
  }
  await fs.writeFile(target, JSON.stringify(raw), { flag: 'wx' });
  console.log('环境快照已保存：' + generatedAt);
}
