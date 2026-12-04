// 从 parts/*.txt（序号§英文）按当前提取的 key 顺序生成 en.json（键 = 中文原文）。仅用于首次生成/批量导入。
import fs from 'node:fs';
const keys = JSON.parse(fs.readFileSync(process.argv[2] || '/tmp/i18n-keys.json', 'utf8'));
const en = {};
let bad = 0;
for (const f of fs.readdirSync('i18n/parts').sort()) {
  for (const line of fs.readFileSync('i18n/parts/' + f, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const m = line.match(/^(\d+)§(.*)$/s);
    if (!m) { console.log('BAD LINE', line); bad++; continue; }
    const k = keys[+m[1]];
    if (k === undefined) { console.log('NO KEY', m[1]); bad++; continue; }
    const v = m[2].replace(/\\n/g, '\n');
    const ph = (s) => (s.match(/\{\d+\}/g) || []).sort().join(',');
    if (ph(k) !== ph(v)) { console.log('PLACEHOLDER MISMATCH', m[1], k, '=>', v); bad++; }
    en[k] = v;
  }
}
const miss = keys.filter((k) => !(k in en));
console.log('keys', keys.length, 'translated', Object.keys(en).length, 'missing', miss.length, 'problems', bad);
if (miss.length) console.log(miss.slice(0, 20));
fs.writeFileSync('i18n/en.json', JSON.stringify(en, null, 1));
fs.writeFileSync('i18n/zh.json', JSON.stringify(Object.fromEntries(keys.map((k) => [k, k])), null, 1));
