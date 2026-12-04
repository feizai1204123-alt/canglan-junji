// 构建期国际化：把打包后源码里所有含中日韩字符的字符串字面量 / 模板字符串 / "字面量 + 表达式" 拼接，
// 改写成 __t("中文原文") / __tf("含 {0} 占位符的中文原文", 表达式…)。
// 词典键 = 中文原文（含 {n} 占位符，去掉首尾空白）；zh 模式原样返回，en 模式查 en.json。
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

export const CJK = /[\u3000-\u303F\u3400-\u9FFF\uFF00-\uFFEF]/;
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
const norm = (s, html) => (html ? s.trim().replace(/\s*\n\s*/g, ' ') : s.trim());
const isTr = (n) => n.type === 'CallExpression' && n.callee.type === 'Identifier' && (n.callee.name === '__tf' || n.callee.name === '__t');

// tokens: {text} | {expr: 源码}；返回 items: {text} | {expr} | {tr:{key, exprs}}
function buildItems(tokens, html, keys) {
  const normK = (c) => norm(c, html);
  const items = [];
  let run = null;
  const open = () => (run ??= { segs: [''], exprs: [] });
  const close = () => {
    if (!run) return;
    const r = run; run = null;
    if (r.segs.some((s) => CJK.test(s))) {
      let full = r.segs.map((s, i) => (i < r.exprs.length ? s + '{' + i + '}' : s)).join('');
      const lead = full.match(/^\s*/)[0], trail = full.slice(lead.length).match(/\s*$/)[0];
      const core = full.slice(lead.length, full.length - trail.length);
      const key = normK(core);
      keys.add(key);
      if (lead) items.push({ text: lead });
      items.push({ tr: { key, exprs: r.exprs } });
      if (trail) items.push({ text: trail });
    } else {
      r.segs.forEach((s, i) => { if (s) items.push({ text: s }); if (i < r.exprs.length) items.push({ expr: r.exprs[i] }); });
    }
  };
  for (const tk of tokens) {
    if ('text' in tk) {
      const parts = html ? tk.text.split(/([<>"])/) : [tk.text];
      parts.forEach((part, j) => {
        if (j % 2 === 1) { close(); items.push({ text: part }); }
        else { open(); run.segs[run.segs.length - 1] += part; }
      });
    } else {
      open(); run.exprs.push(tk.expr); run.segs.push('');
    }
  }
  close();
  return items;
}
const call = (tr) => (tr.exprs.length ? `__tf(${JSON.stringify(tr.key)},${tr.exprs.join(',')})` : `__t(${JSON.stringify(tr.key)})`);

export function transform(code) {
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
  const keys = new Set();
  const edits = [];
  const render = (s, e) => {
    let out = '', pos = s;
    for (const ed of edits) {
      if (ed.start < pos || ed.end > e) continue;
      out += code.slice(pos, ed.start) + ed.build();
      pos = ed.end;
    }
    return out + code.slice(pos, e);
  };
  const rn = (n) => render(n.start, n.end);
  const strLit = (n) => n.type === 'Literal' && typeof n.value === 'string';
  const manual = new Set(); // 手写 __t/__tf 的第一个参数
  walk.simple(ast, { CallExpression(n) { if (isTr(n) && strLit(n.arguments[0])) { manual.add(n.arguments[0]); keys.add(n.arguments[0].value); } } });

  walk.ancestor(ast, {
    Literal(node, st, anc) {
      if (!strLit(node) || !CJK.test(node.value) || manual.has(node)) return;
      const p = anc[anc.length - 2];
      if (p.type === 'Property' && p.key === node && !p.computed) return;
      const html = /[<>]/.test(node.value);
      edits.push({ start: node.start, end: node.end, build() {
        const items = buildItems([{ text: node.value }], html, keys);
        if (items.length === 1 && items[0].tr) return call(items[0].tr);
        return '(' + items.map((it) => (it.tr ? call(it.tr) : JSON.stringify(it.text))).join('+') + ')';
      } });
    },
    TemplateLiteral(node) {
      const text = node.quasis.map((q) => q.value.cooked).join('');
      if (!CJK.test(text)) return;
      edits.push({ start: node.start, end: node.end, build() {
        const html = /[<>]/.test(text);
        const tokens = [];
        node.quasis.forEach((q, i) => {
          tokens.push({ text: q.value.cooked });
          if (i < node.expressions.length) tokens.push({ expr: rn(node.expressions[i]) });
        });
        return '`' + buildItems(tokens, html, keys).map((it) => (it.tr ? '${' + call(it.tr) + '}' : 'expr' in it ? '${' + it.expr + '}' : esc(it.text))).join('') + '`';
      } });
    },
    BinaryExpression(node, st, anc) {
      if (node.operator !== '+') return;
      const parent = anc[anc.length - 2];
      if (parent && parent.type === 'BinaryExpression' && parent.operator === '+' && parent.left === node) return; // 只处理最外层
      const ops = [];
      let n = node;
      while (n.type === 'BinaryExpression' && n.operator === '+') { ops.unshift(n.right); n = n.left; }
      ops.unshift(n);
      const f = ops.findIndex(strLit);
      if (f < 0) return;
      if (!ops.slice(f).some((o) => strLit(o) && CJK.test(o.value) && !manual.has(o))) return;
      edits.push({ start: node.start, end: node.end, build() {
        const tokens = [];
        if (f > 0) tokens.push({ expr: '(' + render(ops[0].start, ops[f - 1].end) + ')' });
        for (let i = f; i < ops.length; i++) tokens.push(strLit(ops[i]) ? { text: ops[i].value } : { expr: '(' + rn(ops[i]) + ')' });
        const html = tokens.some((t) => 'text' in t && /[<>]/.test(t.text));
        const items = buildItems(tokens, html, keys);
        const parts = items.map((it) => (it.tr ? call(it.tr) : 'expr' in it ? it.expr : JSON.stringify(it.text)));
        if (items[0] && 'expr' in items[0]) parts.unshift('""');
        return '(' + parts.join('+') + ')';
      } });
    },
  });
  edits.sort((a, b) => a.start - b.start || b.end - a.end);
  return { code: render(0, code.length), keys: [...keys] };
}
