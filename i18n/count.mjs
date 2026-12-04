import fs from 'node:fs';
import { transform } from './transform.mjs';
const code = fs.readFileSync('src/.bundle.debug.js', 'utf8');
const { code: out, keys } = transform(code);
console.log('unique keys', keys.length, 'total chars', keys.join('').length);
fs.writeFileSync('/tmp/i18n-out.js', out);
fs.writeFileSync('/tmp/i18n-keys.json', JSON.stringify(keys, null, 0));
