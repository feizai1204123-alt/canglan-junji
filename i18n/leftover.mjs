// 静态检查：改写后的代码里，还有哪些中文字符串没被 __t()/__tf() 包住（注释不算）
import fs from 'node:fs';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import { transform } from './transform.mjs';
const full = fs.readFileSync('src/.bundle.debug.js', 'utf8');
const { code } = transform(full);
const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
const CJK = /[\u3400-\u9fff\uff00-\uffef\u3000-\u303f]/;
const out = [];
walk.fullAncestor(ast, (node, _s, anc) => {
  const isStr = node.type === 'Literal' && typeof node.value === 'string';
  const isTpl = node.type === 'TemplateElement';
  if (!(isStr || isTpl)) return;
  const text = isStr ? node.value : node.value.cooked;
  if (!CJK.test(text)) return;
  const wrapped = anc.some((a) => a.type === 'CallExpression' && a.callee.type === 'Identifier' && (a.callee.name === '__t' || a.callee.name === '__tf'));
  if (!wrapped) out.push({ at: code.slice(0, node.start).split('\n').length, text: text.slice(0, 60) });
});
console.log('unwrapped CJK strings:', out.length);
for (const o of out) console.log(o.at, JSON.stringify(o.text));
