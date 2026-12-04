// Monte Carlo for recruit rates. Mirrors la() / pity / newbieTenPull in src.
const OLD_GEM = [0.12, 0.22, 0.33, 0.23, 0.1];
const GOLD = [0.48, 0.32, 0.14, 0.05, 0.01];
const GEM = [0.2, 0.27, 0.3, 0.15, 0.08];
const GOLD_PITY = 50;
const OLD_GEM_PITY = 20;
const GEM_PITY = 30;

function la(table, pity, cap) {
  if (pity + 1 >= cap) return 5;
  let n = Math.random();
  for (let i = 0; i < table.length; i++) {
    n -= table[i];
    if (n <= 0) return i + 1;
  }
  return 1;
}

function rollStarNoFive(table) {
  const cut = table.slice(0, 4);
  const sum = cut.reduce((a, b) => a + b, 0);
  return la(
    cut.map((p) => p / sum),
    0,
    999,
  );
}

function newbieTen(table) {
  const stars = [];
  let has5 = false;
  for (let i = 0; i < 10; i++) {
    let s = la(table, 0, 999);
    if (s === 5) {
      if (has5) s = rollStarNoFive(table);
      else has5 = true;
    }
    stars.push(s);
  }
  if (!has5) stars[Math.floor(Math.random() * 10)] = 5;
  if (!stars.some((s) => s === 4)) {
    let idx = 0;
    for (let i = 1; i < 10; i++) {
      if (stars[i] !== 5 && (stars[idx] === 5 || stars[i] < stars[idx])) idx = i;
    }
    stars[idx] = 4;
  }
  return stars;
}

function oldNewbieTen(table) {
  const stars = [];
  for (let i = 0; i < 10; i++) stars.push(la(table, 0, 999));
  if (!stars.includes(5)) stars[Math.floor(Math.random() * 10)] = 5;
  if (!stars.some((s) => s === 4)) stars[stars.indexOf(Math.min(...stars))] = 4;
  return stars;
}

function tally(arr) {
  const c = [0, 0, 0, 0, 0, 0];
  for (const s of arr) c[s]++;
  return c;
}

function pct(n, d) {
  return ((100 * n) / d).toFixed(2) + "%";
}

function stream(table, cap, n) {
  const c = [0, 0, 0, 0, 0, 0];
  let pity = 0;
  let fiveGaps = [];
  let since = 0;
  for (let i = 0; i < n; i++) {
    const s = la(table, pity, cap);
    c[s]++;
    since++;
    if (s === 5) {
      fiveGaps.push(since);
      since = 0;
      pity = 0;
    } else pity += 1;
  }
  const avgGap = fiveGaps.length
    ? fiveGaps.reduce((a, b) => a + b, 0) / fiveGaps.length
    : NaN;
  return { c, fives: fiveGaps.length, avgGap, maxGap: fiveGaps.length ? Math.max(...fiveGaps) : 0 };
}

function summarizePulls(label, table, cap, n) {
  const r = stream(table, cap, n);
  const parts = [1, 2, 3, 4, 5].map((s) => `${s}★ ${pct(r.c[s], n)}`).join("  ");
  console.log(
    `${label}: ${parts}  |  有效五星 ${pct(r.fives, n)}  平均出货 ${r.avgGap.toFixed(1)} 抽  最久 ${r.maxGap} 抽  (保底 ${cap})`,
  );
  return r;
}

function summarizeNewbie(label, fn, table, n) {
  const card = [0, 0, 0, 0, 0, 0];
  const fiveCounts = {};
  const fourCounts = {};
  let bad5 = 0,
    bad4 = 0;
  for (let i = 0; i < n; i++) {
    const stars = fn(table);
    const t = tally(stars);
    for (let s = 1; s <= 5; s++) card[s] += t[s];
    fiveCounts[t[5]] = (fiveCounts[t[5]] || 0) + 1;
    fourCounts[t[4]] = (fourCounts[t[4]] || 0) + 1;
    if (t[5] !== 1) bad5++;
    if (t[4] < 1) bad4++;
  }
  const total = n * 10;
  const parts = [1, 2, 3, 4, 5].map((s) => `${s}★ ${pct(card[s], total)}`).join("  ");
  const fiveHist = Object.keys(fiveCounts)
    .sort((a, b) => a - b)
    .map((k) => `${k}个:${pct(fiveCounts[k], n)}`)
    .join("  ");
  const fourHist = Object.keys(fourCounts)
    .sort((a, b) => a - b)
    .map((k) => `${k}个:${pct(fourCounts[k], n)}`)
    .join("  ");
  console.log(`${label}: ${parts}  (按卡，共 ${total} 张)`);
  console.log(`  每次十连的五星个数: ${fiveHist}  |  违规(不是恰好1个): ${bad5}/${n}`);
  console.log(`  每次十连的四星个数: ${fourHist}  |  违规(少于1个): ${bad4}/${n}`);
}

console.log("=== 基础表（单抽，不含保底）===");
for (const [name, table] of [
  ["旧宝石", OLD_GEM],
  ["新宝石", GEM],
  ["金币(未改)", GOLD],
]) {
  const parts = table.map((p, i) => `${i + 1}★ ${(p * 100).toFixed(1)}%`).join("  ");
  console.log(`${name}: ${parts}`);
}

console.log("\n=== 旧新手十连（10% 五星，只保底至少1个五星，1万次）===");
summarizeNewbie("旧新手十连", oldNewbieTen, OLD_GEM, 10_000);

console.log("\n=== 新新手十连（宝石新概率，恰好1个五星，1万次）===");
summarizeNewbie("新新手十连", newbieTen, GEM, 10_000);

console.log("\n=== 常规单抽长流（含保底，各 10 万次）===");
summarizePulls("旧宝石 保底20", OLD_GEM, OLD_GEM_PITY, 100_000);
summarizePulls("新宝石 保底30", GEM, GEM_PITY, 100_000);
summarizePulls("金币    保底50", GOLD, GOLD_PITY, 100_000);
