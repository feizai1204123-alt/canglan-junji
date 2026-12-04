// ===== 英雄卡面：每位英雄专属底纹 + 稀有度光晕与边框 =====
const RARITY_COLORS = { 1: "#9aa1aa", 2: "#5fbf72", 3: "#4f97ea", 4: "#b072f0", 5: "#f3c443" };
const TROOP_GLYPH = { infantry: "步", archer: "弓", crossbow: "弩", cavalry: "骑", horseArcher: "射", priest: "牧", barbarian: "蛮" };
function heroHash(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
function drawPortraitBackdrop(g, w, h, troop, style, heroId, stars) {
  const rarity = RARITY_COLORS[stars] ?? RARITY_COLORS[3];
  const enemy = !heroId;
  const base = enemy ? "#4a1a20" : style?.cloth ?? "#31445a";
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, Be(base, "#ffffff", 0.12));
  grad.addColorStop(0.55, O(base, 0.55));
  grad.addColorStop(1, "#0b0f15");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  const seed = heroHash(heroId ?? troop);
  const pattern = seed % 5;
  g.save();
  g.globalAlpha = 0.16;
  g.strokeStyle = Be(style?.trim ?? "#e6c36a", "#ffffff", 0.2);
  g.fillStyle = g.strokeStyle;
  g.lineWidth = Math.max(1, w / 48);
  const cx = w / 2, cy = h * 0.42;
  if (pattern === 0) {
    // 放射光芒
    const rays = 10 + (seed % 6);
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * Math.PI * 2 + (seed % 100) / 50;
      g.beginPath();
      g.moveTo(cx, cy);
      g.arc(cx, cy, Math.max(w, h), a0, a0 + Math.PI / rays);
      g.closePath();
      g.fill();
    }
  } else if (pattern === 1) {
    for (let x = -h; x < w + h; x += w / 6) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + h * 0.7, h);
      g.stroke();
    }
  } else if (pattern === 2) {
    const step = w / 7;
    for (let y = step / 2; y < h; y += step)
      for (let x = ((y / step) % 2) * step * 0.5; x < w; x += step) {
        g.beginPath();
        g.arc(x, y, step * 0.16, 0, Math.PI * 2);
        g.fill();
      }
  } else if (pattern === 3) {
    for (let r = w * 0.18; r < Math.max(w, h); r += w * 0.16) {
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.stroke();
    }
  } else {
    const step = h / 7;
    for (let y = -step; y < h + step; y += step) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w / 2, y + step * 0.6);
      g.lineTo(w, y);
      g.stroke();
    }
  }
  g.restore();
  // 稀有度光晕
  const glow = g.createRadialGradient(cx, h * 0.45, 2, cx, h * 0.45, Math.max(w, h) * 0.62);
  glow.addColorStop(0, rarity + (stars >= 4 ? "88" : "55"));
  glow.addColorStop(1, rarity + "00");
  g.fillStyle = glow;
  g.fillRect(0, 0, w, h);
  // 脚下阴影
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.beginPath();
  g.ellipse(w / 2, h * 0.93, w * 0.3, h * 0.035, 0, 0, Math.PI * 2);
  g.fill();
}
function drawPortraitFrame(g, w, h, troop, heroId, stars) {
  const rarity = RARITY_COLORS[stars] ?? RARITY_COLORS[3];
  const lw = Math.max(1.5, Math.min(3, w / 30));
  g.save();
  g.strokeStyle = rarity;
  g.lineWidth = lw;
  g.strokeRect(lw / 2, lw / 2, w - lw, h - lw);
  if (stars >= 4) {
    g.strokeStyle = stars === 5 ? "rgba(255,240,180,0.7)" : "rgba(230,200,255,0.55)";
    g.lineWidth = 1;
    g.strokeRect(lw + 1.5, lw + 1.5, w - lw * 2 - 3, h - lw * 2 - 3);
    // 四角宝石
    const s = Math.max(3, w / 18);
    g.fillStyle = stars === 5 ? "#fff1b0" : "#e7c8ff";
    for (const [x, y] of [[lw, lw], [w - lw, lw], [lw, h - lw], [w - lw, h - lw]]) {
      g.beginPath();
      g.moveTo(x, y - s);
      g.lineTo(x + s, y);
      g.lineTo(x, y + s);
      g.lineTo(x - s, y);
      g.closePath();
      g.fill();
    }
  }
  if (w >= 44 && heroId) {
    const r = Math.max(7, w / 9);
    const x = r + lw + 1, y = r + lw + 1;
    g.fillStyle = "rgba(10,14,20,0.78)";
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = rarity;
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = "#f4efe4";
    g.font = `800 ${Math.round(r * 1.15)}px ${"PingFang SC, Noto Sans SC, sans-serif"}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(TROOP_GLYPH[troop] ?? "兵", x, y + 0.5);
  }
  g.restore();
}
