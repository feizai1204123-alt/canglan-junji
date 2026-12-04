import fs from 'node:fs';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
const code = fs.readFileSync('src/.bundle.debug.js', 'utf8');
const CJK = /[\u3000-\u303F\u3400-\u9FFF\uFF00-\uFFEF]/;
const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
const keys = JSON.parse(fs.readFileSync('/tmp/i18n-keys.json','utf8'));
const idx = new Map(keys.map((k,i)=>[k,i]));
const out = [];
const flat = (s)=>s.replace(/\s+/g,' ');
walk.ancestor(ast, {
  TemplateElement(node, st, anc) {
    const text = node.value.cooked; if (!CJK.test(text)) return;
    const tpl = anc[anc.length-2];
    const i = tpl.quasis.indexOf(node);
    const hasPrev = i>0, hasNext = i<tpl.quasis.length-1;
    // chunks
    const chunks = text.split(/[<>"]/);
    // determine first/last chunk adjacency
    const parts = text.split(/(?=[<>"])|(?<=[<>"])/);
    parts.forEach((pc,j)=>{
      if(!CJK.test(pc)) return;
      const first = j===0, last = j===parts.length-1;
      if ((first && hasPrev) || (last && hasNext)) {
        const k = pc.trim().replace(/\s*\n\s*/g,' ');
        out.push(`${idx.get(k)}\t${k}\t<= ${flat(code.slice(Math.max(tpl.start, node.start-35), Math.min(tpl.end, node.end+60)))}`);
      }
    });
  },
  Literal(node, st, anc) {
    if (typeof node.value!=='string'||!CJK.test(node.value)) return;
    const p = anc[anc.length-2];
    if (p.type==='BinaryExpression' || (p.type==='LogicalExpression')) {
      const k = node.value.trim();
      out.push(`${idx.get(k)}\t${k}\t+ ${flat(code.slice(p.start, Math.min(p.end, p.start+130)))}`);
    }
  }
});
console.log(out.join('\n'));
