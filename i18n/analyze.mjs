import fs from 'node:fs';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
const code = fs.readFileSync('src/.bundle.debug.js', 'utf8');
const CJK = /[\u3000-\u303F\u3400-\u9FFF\uFF00-\uFFEF]/;
const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
const ctx = {};
const odd = [];
let lits = 0, tpls = 0;
walk.ancestor(ast, {
  Literal(node, st, anc) {
    if (typeof node.value !== 'string' || !CJK.test(node.value)) return;
    lits++;
    const p = anc[anc.length - 2];
    let kind = p.type;
    if (p.type === 'Property' && p.key === node) kind = 'PropKey';
    if (p.type === 'MethodDefinition' || p.type === 'PropertyDefinition') kind = p.type + (p.key === node ? 'Key' : '');
    ctx[kind] = (ctx[kind] || 0) + 1;
    if (['PropKey', 'SwitchCase', 'BinaryExpression', 'ImportDeclaration', 'ExportNamedDeclaration', 'MemberExpression', 'PropertyDefinitionKey', 'LogicalExpression'].includes(kind) || (p.type==='CallExpression' && p.callee!==node && /^(includes|indexOf|startsWith|endsWith|split|test|replace|match|localeCompare|getItem|setItem|querySelector)$/.test(p.callee.property?.name||''))) {
      const line = code.slice(0, node.start).split('\n').length;
      odd.push(`${kind} L${line}: ${JSON.stringify(node.value).slice(0, 60)} :: ${code.slice(Math.max(0,p.start), Math.min(p.end, p.start+110)).replace(/\n/g,' ')}`);
    }
  },
  TemplateElement(node, st, anc) {
    if (!CJK.test(node.value.cooked ?? node.value.raw)) return;
    tpls++;
    const p = anc[anc.length - 2];
    if (anc[anc.length-3]?.type === 'TaggedTemplateExpression') odd.push('TAGGED ' + node.value.raw.slice(0,50));
  },
});
console.log({ lits, tpls }, ctx);
console.log(odd.join('\n'));
