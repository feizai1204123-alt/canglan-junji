function A(e, t, a) {
  return Math.max(t, Math.min(a, e));
}
function R(e, t, a) {
  return e + (t - e) * a;
}
function Te(e) {
  let t = e.replace("#", "").trim();
  t.length === 3 &&
    (t = t
      .split("")
      .map((n) => n + n)
      .join(""));
  const a = Number.parseInt(t, 16);
  return [(a >> 16) & 255, (a >> 8) & 255, a & 255];
}
function ot(e, t, a) {
  const n = (i) => A(Math.round(i), 0, 255).toString(16).padStart(2, "0");
  return `#${n(e)}${n(t)}${n(a)}`;
}
function O(e, t) {
  const [a, n, i] = Te(e);
  return ot(a * t, n * t, i * t);
}
function Be(e, t, a) {
  const n = Te(e),
    i = Te(t);
  return ot(R(n[0], i[0], a), R(n[1], i[1], a), R(n[2], i[2], a));
}
function rt(e = "h") {
  return (
    e +
    Math.random().toString(36).slice(2, 8) +
    Date.now().toString(36).slice(-4)
  );
}
const N = {
    infantry: "步兵",
    archer: "弓箭手",
    crossbow: "弩手",
    cavalry: "骑兵",
    horseArcher: "骑射",
    priest: "牧师",
    barbarian: "蛮族",
  },
  At = {
    infantry: "前排承伤",
    archer: "后排齐射",
    crossbow: "远程破甲",
    cavalry: "高速突击",
    horseArcher: "游走骑射",
    priest: "治疗续航",
    barbarian: "近战爆发",
  },
  W = {
    infantry: {
      hp: 1080,
      atk: 49,
      def: 16,
      range: 102,
      speed: 68,
      interval: 1.12,
      soldiers: 8,
    },
    archer: {
      hp: 980,
      atk: 51,
      def: 13,
      range: 440,
      speed: 72,
      interval: 1.18,
      soldiers: 8,
    },
    crossbow: {
      hp: 1e3,
      atk: 53,
      def: 14,
      range: 470,
      speed: 58,
      interval: 1.55,
      soldiers: 6,
    },
    cavalry: {
      hp: 1060,
      atk: 52,
      def: 15,
      range: 112,
      speed: 124,
      interval: 1.16,
      soldiers: 5,
    },
    horseArcher: {
      hp: 990,
      atk: 50,
      def: 13,
      range: 390,
      speed: 116,
      interval: 1.22,
      soldiers: 5,
    },
    priest: {
      hp: 1020,
      atk: 47,
      def: 14,
      range: 90,
      speed: 64,
      interval: 1.45,
      soldiers: 5,
      heal: 0.055,
    },
    barbarian: {
      hp: 1100,
      atk: 52,
      def: 14,
      range: 96,
      speed: 76,
      interval: 1.02,
      soldiers: 6,
    },
  },
  Pe = {
    infantry: ["barbarian"],
    archer: ["infantry", "priest"],
    crossbow: ["cavalry", "horseArcher"],
    cavalry: ["archer", "crossbow", "priest"],
    horseArcher: ["archer", "barbarian"],
    priest: [],
    barbarian: ["infantry", "cavalry"],
  },
  ne = {
    stun: { name: "盾击", desc: "撞击最近的敌军，造成伤害并使其短暂昏迷。" },
    arrowRain: { name: "箭雨", desc: "箭矢覆盖全场，伤害所有敌军。" },
    lightning: { name: "雷霆", desc: "落雷重创一队敌军，并溅射相邻阵列。" },
    charge: { name: "冲锋", desc: "率队突入敌阵，造成重击并短暂震慑。" },
    polymorph: { name: "变形术", desc: "将敌军变成绵羊，期间无法行动。" },
    heal: { name: "圣愈", desc: "治疗我方全部小队。" },
    stomp: { name: "裂地", desc: "重踏地面，伤害并昏迷近处敌军。" },
  },
  Lt = {
    infantry: "stun",
    archer: "arrowRain",
    crossbow: "lightning",
    cavalry: "charge",
    horseArcher: "polymorph",
    priest: "heal",
    barbarian: "stomp",
  };
function re(e) {
  return e === "cavalry" || e === "horseArcher";
}
function Ct(e) {
  return e === "archer" || e === "crossbow" || e === "horseArcher";
}
const He = "#1b140f";
function H(e, t = 1.5) {
  ((e.lineJoin = "round"),
    (e.lineCap = "round"),
    (e.lineWidth = t),
    (e.strokeStyle = He),
    e.stroke());
}
function K(e, t, a, n, i, s) {
  (e.beginPath(),
    e.ellipse(t, a, Math.max(0.6, n), Math.max(0.6, i), 0, 0, Math.PI * 2),
    (e.fillStyle = s),
    e.fill(),
    H(e, 1.45),
    (e.fillStyle = "rgba(255,255,255,0.28)"),
    e.beginPath(),
    e.ellipse(
      t - n * 0.28,
      a - i * 0.32,
      n * 0.28,
      i * 0.22,
      0,
      0,
      Math.PI * 2,
    ),
    e.fill());
}
function j(e, t, a, n, i, s, o) {
  ((e.lineCap = "round"),
    (e.strokeStyle = He),
    (e.lineWidth = s + 2.1),
    e.beginPath(),
    e.moveTo(t, a),
    e.lineTo(n, i),
    e.stroke(),
    (e.strokeStyle = o),
    (e.lineWidth = s),
    e.stroke());
}
function Rt(e) {
  return e < 0.32
    ? R(0.7, -2.15, e / 0.32)
    : e < 0.5
      ? R(-2.15, 0.85, (e - 0.32) / 0.18)
      : R(0.85, 0.55, (e - 0.5) / 0.5);
}
function Gt(e, t, a) {
  const n = e.anim === "walk",
    i = e.anim === "attack",
    s = Math.sin(e.t * Math.PI * 2),
    o = n ? -Math.abs(s) * 1.3 : Math.sin(e.time * 2.2) * -0.35,
    r = (a ? -20 : -12) + o,
    l = r - (a ? 7 : 8.2),
    d = l - 6.6;
  let h = n ? s * 0.72 : 0.12,
    f = n ? -s * 0.72 : -0.12,
    u = n ? 0.45 - s * 0.55 : 0.35,
    w = n ? 0.4 + s * 0.55 : 0.55,
    b = 0;
  return (
    i
      ? (t === "archer" || t === "horseArcher"
          ? ((b =
              e.t < 0.42
                ? e.t / 0.42
                : e.t < 0.58
                  ? 1
                  : Math.max(0, 1 - (e.t - 0.58) / 0.3)),
            (w = R(0.15, -0.55, b)),
            (u = -0.05))
          : t === "crossbow"
            ? ((w = e.t < 0.55 ? -0.05 : 0.35), (u = 0.15))
            : t === "priest"
              ? (w =
                  e.t < 0.45
                    ? R(-0.4, -1.5, e.t / 0.45)
                    : R(-1.5, -0.5, (e.t - 0.45) / 0.55))
              : t === "cavalry"
                ? (w = -0.15)
                : (w = Rt(e.t)),
        a || ((h = 0.28), (f = -0.18)))
      : t === "priest"
        ? (w = -1.15)
        : (t === "archer" || t === "horseArcher" || t === "crossbow") &&
          ((w = 0.15), (u = 0.05)),
    a && ((h = 0.9), (f = 1.15)),
    {
      bob: o,
      hip: r,
      shoulder: l,
      head: d,
      legN: h,
      legF: f,
      armN: u,
      armF: w,
      bow: b,
    }
  );
}
const heroLooks = {
  tobin: ["ridge", "pauldron", "tower", "#d8695d", 1.14],
  milei: ["leaf", "quiver", "leaf", "#9ec77c", 0.9],
  brook: ["goggles", "apron", "fork", "#e5ae58", 1.12],
  duncan: ["crest", "pennon", "split", "#f7f0d9", 1.0],
  naya: ["braid", "scarf", "crest", "#64d4cd", 0.96],
  oran: ["cowl", "stole", "lamp", "#e5c774", 1.04],
  grom: ["horn", "fur", "notch", "#f48a52", 1.2],
  lina: ["feather", "quiver", "wing", "#e9b26e", 0.92],
  kalan: ["visor", "cloak", "kite", "#64c9f5", 1.19],
  iora: ["goggles", "cloak", "rune", "#c5a6ff", 0.98],
  reven: ["crest", "cloak", "wing", "#f66d57", 1.04],
  sewen: ["crown", "stole", "ring", "#fff0af", 0.91],
  velan: ["fox", "scarf", "crest", "#f4a382", 0.89],
  hoke: ["ridge", "fur", "split", "#df784c", 1.23],
  ash: ["wrap", "apron", "plank", "#d4b68c", 1.05],
  xiaohe: ["braid", "quiver", "wing", "#d2bd6d", 0.83],
  tiedan: ["wrap", "apron", "wrap", "#b9956c", 1.04],
  maifu: ["cowl", "pennon", "wrap", "#dba672", 0.97],
  ayi: ["wrap", "scarf", "split", "#a5ded1", 0.9],
  xiaoseng: ["wrap", "stole", "knob", "#d6b88b", 0.94],
  shitou: ["braid", "apron", "notch", "#b78c66", 1.1],
  queer: ["feather", "scarf", "leaf", "#dfc67c", 0.85],
  zhoumeng: ["wrap", "pauldron", "boss", "#c9ac6d", 1.12],
  linxia: ["leaf", "scarf", "split", "#a8c688", 0.93],
  hannu: ["visor", "apron", "triple", "#ef9c64", 1.05],
  zhaole: ["visor", "pennon", "crest", "#82bdd9", 1.03],
  shana: ["feather", "pennon", "wing", "#8de2ce", 0.95],
  mingxin: ["cowl", "apron", "ring", "#a7d794", 1.02],
  batu: ["horn", "pauldron", "split", "#e6a55d", 1.15],
  chengshou: ["ridge", "apron", "plank", "#accbea", 1.16],
  canglan: ["crown", "cloak", "tower", "#94dbff", 1.25],
  shuangxian: ["feather", "cloak", "crest", "#b7f5ff", 0.9],
  leiji: ["crown", "cloak", "fork", "#dcc5ff", 1.03],
  zhuri: ["crown", "pennon", "crest", "#ffdf7a", 1.1],
  shenghui: ["crown", "cloak", "flare", "#ffe6a0", 0.98],
  lieyue: ["horn", "cloak", "flare", "#ffc365", 1.28],
};

// Polygonal miniatures use the existing time-based combat poses.
const miniatureColors = new WeakMap();
function miniaturePalette(style) {
  let palette = miniatureColors.get(style);
  if (!palette) {
    const enamel = Be(style.cloth, "#545553", 0.17);
    const enamelDark = O(enamel, 0.68);
    const metal = Be(style.metal, "#8b969b", 0.24);
    const leather = Be(style.leather, "#292720", 0.24);
    palette = {
      enamel,
      enamelDark,
      enamelLight: Be(enamel, "#d8cdb1", 0.23),
      metal,
      metalDark: O(metal, 0.59),
      metalLight: Be(metal, "#fff7e5", 0.43),
      leather,
      leatherLight: Be(leather, "#c7a47d", 0.29),
      skin: Be(style.skin, "#805438", 0.16),
      skinDark: Be(style.skin, "#674531", 0.49),
      trim: Be(style.trim, "#fff0cd", 0.12),
      horse: style.mount || "#6d5344",
      horseDark: O(style.mount || "#6d5344", 0.68),
      horseLight: Be(style.mount || "#6d5344", "#ddd1b6", 0.22),
      hair: style.hair,
      cape: style.cape || enamelDark,
      wood: style.wood || leather,
      beard: style.beard,
      female: style.female,
    };
    miniatureColors.set(style, palette);
  }
  return palette;
}

function plate(ctx, color, points, outline = true) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let index = 2; index < points.length; index += 2)
    ctx.lineTo(points[index], points[index + 1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (outline) {
    ctx.lineWidth = outline === true ? 0.8 : outline;
    ctx.strokeStyle = "#211f20";
    ctx.stroke();
  }
}

function seam(ctx, color, width, points) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let index = 2; index < points.length; index += 2)
    ctx.lineTo(points[index], points[index + 1]);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function strap(ctx, x1, y1, x2, y2, startWidth, endWidth, color) {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const dx = (y2 - y1) / length,
    dy = (x1 - x2) / length;
  plate(ctx, color, [
    x1 + dx * startWidth,
    y1 + dy * startWidth,
    x2 + dx * endWidth,
    y2 + dy * endWidth,
    x2 - dx * endWidth,
    y2 - dy * endWidth,
    x1 - dx * startWidth,
    y1 - dy * startWidth,
  ]);
}

function miniatureLeg(ctx, x, y, angle, palette, mounted, near, armored) {
  const kneeX = x + Math.sin(angle) * (mounted ? 8.6 : 8.3);
  const kneeY = y + Math.cos(angle) * (mounted ? 6.2 : 8.3);
  const heelX = kneeX + Math.sin(angle * 0.33 - 0.35) * (mounted ? 7.5 : 8);
  const heelY = mounted ? kneeY + 7.6 : -0.9 - Math.max(0, -angle) * 1.8;
  strap(
    ctx,
    x,
    y,
    kneeX,
    kneeY,
    2,
    1.48,
    near ? palette.enamelDark : palette.metalDark,
  );
  strap(
    ctx,
    kneeX,
    kneeY,
    heelX,
    heelY,
    1.57,
    0.93,
    armored ? palette.metalDark : palette.leather,
  );
  plate(ctx, palette.leather, [
    heelX - 1.25,
    heelY - 2,
    heelX + 0.7,
    heelY - 2,
    heelX + 3.5,
    heelY - 0.25,
    heelX + 3.5,
    heelY + 0.7,
    heelX - 1.35,
    heelY + 0.7,
  ]);
  if (near && armored)
    seam(ctx, palette.metalLight, 0.55, [
      kneeX - 0.2,
      kneeY,
      heelX + 0.25,
      heelY - 2,
    ]);
}

function miniatureArm(ctx, x, y, angle, palette, near, armored, bare) {
  const elbow = { x: x + Math.cos(angle) * 5.6, y: y + Math.sin(angle) * 5.6 };
  const hand = {
    x: elbow.x + Math.cos(angle + 0.12) * 6.5,
    y: elbow.y + Math.sin(angle + 0.12) * 6.5,
  };
  strap(
    ctx,
    x,
    y,
    elbow.x,
    elbow.y,
    2.1,
    1.73,
    bare ? palette.skinDark : near ? palette.enamel : palette.enamelDark,
  );
  strap(
    ctx,
    elbow.x,
    elbow.y,
    hand.x,
    hand.y,
    1.64,
    0.95,
    armored ? palette.metalDark : palette.leather,
  );
  plate(ctx, bare ? palette.skin : palette.leatherLight, [
    hand.x - 1.2,
    hand.y - 1.2,
    hand.x + 0.6,
    hand.y - 1.25,
    hand.x + 1.6,
    hand.y - 0.25,
    hand.x + 1.12,
    hand.y + 1.05,
    hand.x - 0.8,
    hand.y + 1.15,
  ]);
  return hand;
}

function miniatureHead(ctx, x, y, palette, headwear, accent, troop, hero) {
  const steel =
    headwear === "crest" ||
    headwear === "ridge" ||
    headwear === "visor" ||
    headwear === "goggles";
  const hood =
    headwear === "leaf" ||
    headwear === "feather" ||
    headwear === "cowl" ||
    headwear === "fox";
  ctx.save();
  ctx.translate(x, y);
  if (steel || hood || headwear === "horn") {
    plate(
      ctx,
      steel ? palette.metalDark : palette.enamelDark,
      [
        -4.25, 4.7, -5.55, -1.2, -4.4, -6, -1, -7, 2.6, -5.25, 4.15, -2.7, 2.6,
        0.2, 2.6, 3.7, 0, 5.5,
      ],
    );
  }
  plate(
    ctx,
    palette.skin,
    [
      -3.1, -2.95, 1.35, -4, 3.05, -2.2, 3.1, -0.65, 4.4, 0.6, 3.2, 1.2, 3.15,
      3.05, 1.55, 4.5, -0.5, 4.4, -2.65, 2.5, -3.45, 0.5,
    ],
  );
  plate(
    ctx,
    palette.skinDark,
    [
      -3.45, 0.5, -1.6, -1.4, -1.55, 1.75, 0.6, 3.5, 2.95, 3, 1.55, 4.5, -0.5,
      4.4, -2.65, 2.5,
    ],
    false,
  );
  if (palette.beard)
    plate(
      ctx,
      palette.hair,
      [
        -1.4, 0.65, 0, 1.95, 3.15, 1.8, 3.4, 3.8, 1.25, 5.95, -0.7, 4.7, -2.25,
        2.3,
      ],
    );
  if (steel) {
    plate(
      ctx,
      palette.metal,
      [
        -4.8, -1.7, -4.45, -5.65, -1.85, -7.05, 1.7, -6.7, 4.1, -3.9, 4.65,
        -1.7, 2.55, -1.3, 1, -0.35, -0.2, 3.15, -2.65, 3.7, -3.9, 0.75,
      ],
    );
    plate(
      ctx,
      palette.metalLight,
      [
        -4.12, -5.2, -1.6, -6.6, 1.45, -6.15, 3.24, -4.72, -0.7, -5.06, -3.75,
        -3.2,
      ],
      false,
    );
    if (headwear === "visor" || headwear === "goggles") {
      const lens = headwear === "goggles" ? accent : palette.metalDark;
      plate(
        ctx,
        palette.metalDark,
        [-1.75, -2.45, 4.3, -2.55, 4.18, -0.35, 2, 0.65, -1.65, 0.2],
      );
      seam(ctx, lens, 0.62, [-0.7, -1.33, 3.73, -1.62]);
      if (headwear === "visor")
        plate(
          ctx,
          palette.metal,
          [0.15, 0.25, 3.9, 0.02, 3.6, 2.88, 1.85, 4.15, -0.5, 3.6],
        );
    } else {
      seam(ctx, "#352922", 0.7, [0.15, -0.6, 2.85, -0.83]);
      if (headwear === "ridge") {
        if (hero)
          plate(
            ctx,
            accent,
            [
              -5.6, -5.9, -6.3, -9.1, -4.6, -11.25, -1.1, -11.1, 1.5, -8.4,
              0.65, -6.8, -1.85, -8.1,
            ],
          );
        else seam(ctx, palette.metalDark, 0.9, [-2.8, -5, -1, -6.6, 1, -6.3]);
      } else {
        plate(
          ctx,
          accent,
          [
            -1.2, -6.75, -3, -9.3, -9.4, -9.6, -12.8, -7.05, -9.2, -7.8, -6.8,
            -6.15, -3.25, -5.75,
          ],
        );
      }
    }
  } else if (hood) {
    plate(
      ctx,
      palette.enamel,
      [
        -5.1, 4.35, -5.3, -0.8, -4.3, -5.5, -0.9, -7.8, 3.3, -6.05, 4.45, -3.15,
        1.4, -4.25, -0.4, -3.65, -2, 0, -2.55, 3.8, -3.7, 6.1,
      ],
    );
    plate(
      ctx,
      palette.enamelLight,
      [
        -4.75, -1.65, -3.6, -5.45, -0.75, -7, 2.95, -5.7, 1.35, -5.05, -1.4,
        -5.3, -3.3, -2.25,
      ],
      false,
    );
    seam(ctx, "#352922", 0.7, [0.85, -1.35, 2.95, -1.68]);
    if (headwear === "leaf" || headwear === "feather") {
      const plume =
        headwear === "feather"
          ? [-4.25, -3.9, -9.6, -4.65, -12.25, -10.7, -8.1, -9.55, -3.25, -6.1]
          : [-4.4, -3.55, -10.5, -7.1, -10.2, -10.9, -6.8, -8.85, -3.35, -5.5];
      plate(ctx, accent, plume);
      seam(ctx, palette.enamelDark, 0.55, [-4.9, -4.9, -8.65, -8.2]);
    } else if (headwear === "fox") {
      plate(
        ctx,
        palette.metalDark,
        [
          -3.7, -2.25, 0.2, -3.3, 3.8, -2.8, 4.2, 0.9, 1.2, 4.2, -1.9, 1.55,
          -2.15, -0.8,
        ],
      );
      seam(ctx, accent, 0.65, [0.9, -1.4, 3.25, -1.7]);
    }
  } else {
    plate(
      ctx,
      palette.hair,
      [
        -3.6, 2, -4.4, -2.2, -3.5, -5.55, -0.65, -6.5, 2, -5.55, 3.35, -3.45,
        1.2, -3.42, -0.7, -2.8, -1.4, 1.7,
      ],
    );
    seam(ctx, "#352922", 0.7, [0.7, -1.45, 2.9, -1.65]);
    if (headwear === "crown") {
      plate(
        ctx,
        palette.metalDark,
        [
          -4.6, -3.55, -4.9, -8.55, -2.25, -6.75, -0.3, -11.5, 1.2, -7.4, 4.2,
          -9.75, 3.7, -3.78,
        ],
      );
      seam(
        ctx,
        accent,
        0.95,
        [
          -4.23, -4.85, -4.3, -7.25, -2.05, -5.85, -0.26, -10.33, 1.15, -6.8,
          3.6, -8.75, 3.12, -4.67, -4.23, -4.85,
        ],
      );
    } else if (headwear === "horn") {
      plate(
        ctx,
        palette.metalDark,
        [
          -4.6, -0.7, -3.8, -6.55, -1, -7.35, 2.3, -6.25, 4.2, -3.45, 2.7,
          -1.35, -1.9, -1.8,
        ],
      );
      plate(
        ctx,
        accent,
        [
          -3.85, -4.27, -6.9, -5, -8.65, -8.4, -8.7, -11.65, -6, -8.45, -3.1,
          -7.3,
        ],
      );
      plate(
        ctx,
        accent,
        [2.3, -5.45, 4.6, -7, 5.5, -9.3, 6.17, -7.38, 4.9, -4.7, 3.3, -3.95],
      );
    } else {
      plate(
        ctx,
        accent,
        [
          -4.35, -3.6, 3.25, -4.1, 3.45, -2.95, -3.65, -2.05, -5.3, -0.7, -5.2,
          -2.4,
        ],
      );
      if (headwear === "braid" || palette.female) {
        plate(
          ctx,
          palette.hair,
          [
            -3.82, -2.15, -5.35, 0.25, -5.26, 4.8, -7.25, 8, -5.27, 9.4, -3.71,
            6.27, -3.62, 2,
          ],
        );
        seam(ctx, accent, 0.7, [-6.17, 6.85, -4.77, 7.2]);
      }
    }
  }
  if (troop === "barbarian" && hero)
    seam(ctx, accent, 0.64, [0.65, 0.18, 1.95, 0.95, 1.25, 1.65]);
  ctx.restore();
}

function miniatureMantle(ctx, palette, type, accent, y, hip, mounted, sway) {
  if (type === "cloak" || type === "scarf") {
    const hem = type === "scarf" ? y + 6 : mounted ? hip + 11 : -2;
    const tail = type === "scarf" ? -18 : -13;
    plate(ctx, palette.cape, [
      2,
      y,
      -4,
      y - 1,
      -8,
      y + 3,
      tail + sway,
      hem,
      -8 + sway * 0.4,
      hem - 1,
      -4,
      hem - 4,
      -1,
      hip + 1,
    ]);
    seam(ctx, accent, 0.65, [-5, y + 1, tail + sway + 1, hem - 1.2]);
  } else if (type === "quiver") {
    strap(ctx, -6, hip + 5, -8.6, y - 3, 2.2, 1.55, palette.leather);
    seam(ctx, palette.trim, 0.65, [
      -10,
      y - 3.7,
      -12.4,
      y - 10,
      -13.25,
      y - 10.8,
    ]);
    seam(ctx, accent, 0.65, [-7.7, y - 3.5, -8.7, y - 11.4, -9.8, y - 12]);
  } else if (type === "pennon") {
    seam(ctx, palette.wood, 1.3, [-7, hip + 2, -9.45, y - 9]);
    plate(ctx, accent, [
      -9.4,
      y - 8.6,
      -16 + sway,
      y - 7.6,
      -13 + sway,
      y - 5.65,
      -17 + sway,
      y - 3.3,
      -9,
      y - 3.7,
    ]);
  } else if (type === "fur") {
    plate(ctx, palette.leatherLight, [
      3,
      y + 0.2,
      1,
      y - 2,
      -6,
      y - 2.2,
      -9,
      y + 0.1,
      -9.8,
      y + 5,
      -7.45,
      y + 4.2,
      -6.55,
      y + 6.2,
      -5,
      y + 4.3,
      -2,
      y + 3.8,
    ]);
  }
}

function miniatureBody(
  ctx,
  joint,
  palette,
  troop,
  mantle,
  accent,
  mounted,
  armored,
  hero,
) {
  const y = joint.shoulder,
    hip = joint.hip,
    robe = troop === "priest";
  if (robe) {
    plate(ctx, palette.enamel, [
      -5.3,
      y,
      -1.5,
      y - 1.2,
      4.5,
      y,
      5.2,
      y + 7,
      5.1,
      hip,
      8.3,
      -2,
      5.5,
      -0.8,
      1.2,
      -2,
      -1.2,
      -0.7,
      -8.2,
      -1.8,
      -5.75,
      hip - 3,
    ]);
    plate(
      ctx,
      palette.enamelDark,
      [
        -5.3,
        y,
        -2.7,
        y + 3,
        -3.45,
        hip - 1,
        -6.4,
        -2.3,
        -8.2,
        -1.8,
        -5.75,
        hip - 3,
      ],
      false,
    );
    seam(ctx, palette.enamelLight, 0.9, [1.4, hip + 1, 5.1, -2.05]);
  } else {
    plate(ctx, troop === "barbarian" ? palette.skinDark : palette.enamel, [
      -6,
      y + 0.65,
      -3.55,
      y - 1.1,
      3.35,
      y - 1.2,
      6.45,
      y + 0.8,
      5.15,
      hip - 0.6,
      2.5,
      hip + 1.65,
      -3.6,
      hip + 1,
      -5,
      hip - 0.9,
    ]);
    if (armored) {
      plate(ctx, palette.metalDark, [
        -4.85,
        y + 0.5,
        3.1,
        y - 0.15,
        5.55,
        y + 1.2,
        4.6,
        hip - 2,
        2.4,
        hip + 0.35,
        -3.7,
        hip - 0.65,
      ]);
      plate(
        ctx,
        palette.enamel,
        [
          -4.35,
          y + 1.1,
          2,
          y + 0.5,
          4.75,
          y + 1.8,
          3.96,
          y + 5.4,
          0.9,
          y + 7.4,
          -3.8,
          y + 5.4,
        ],
        false,
      );
      seam(ctx, palette.metalLight, 0.63, [
        -3.55,
        y + 1.45,
        2.22,
        y + 0.92,
        4.15,
        y + 2.2,
      ]);
      seam(ctx, palette.metal, 0.58, [
        -3.8,
        y + 6.65,
        0.1,
        y + 8,
        4.04,
        y + 6.4,
      ]);
    } else if (troop !== "barbarian") {
      plate(
        ctx,
        palette.enamelDark,
        [
          -5.65,
          y + 1.05,
          -3.35,
          y + 0.2,
          -2.6,
          hip - 1,
          -3.9,
          hip - 0.5,
          -5.15,
          hip - 0.95,
        ],
        false,
      );
    } else {
      seam(ctx, palette.skin, 0.75, [
        -3.25,
        y + 1.3,
        0.55,
        y + 0.65,
        4.75,
        y + 2,
        -1.4,
        y + 3.5,
      ]);
    }
    const tails = mounted ? 3.3 : 5.7;
    if (armored || mantle === "apron") {
      plate(ctx, palette.leather, [
        -3.95,
        hip + 0.15,
        3.9,
        hip - 0.14,
        3.8,
        hip + tails,
        1,
        hip + tails + 0.5,
        0.3,
        hip + 2,
        -1.4,
        hip + tails,
        -4.1,
        hip + tails,
      ]);
    }
  }
  plate(
    ctx,
    palette.leather,
    [
      -4.65,
      hip - 1.8,
      3.85,
      hip - 2.2,
      4.5,
      hip - 0.8,
      3.45,
      hip - 0.3,
      -4.66,
      hip - 0.2,
    ],
    false,
  );
  if (hero) {
    if (mantle === "stole") {
      seam(ctx, accent, 1.4, [-3.25, y + 0.4, -2.65, hip + 0.5, -3.3, hip + 6]);
      seam(ctx, accent, 1.4, [2.55, y + 0.5, 2.25, hip + 0.1, 3.35, hip + 6]);
    } else if (mantle === "apron") {
      plate(ctx, palette.leather, [
        -3.25,
        y + 1.2,
        0.8,
        y + 1.3,
        1.55,
        y + 7.8,
        2.5,
        hip + 5.75,
        -3.55,
        hip + 6.55,
        -4.2,
        y + 7.2,
      ]);
      seam(ctx, accent, 0.65, [
        -3.48,
        y + 7.45,
        0.95,
        y + 7.18,
        1.65,
        hip + 4.9,
      ]);
    } else {
      strap(ctx, -4.65, y + 0.1, 2.1, hip - 0.8, 0.62, 0.68, palette.leather);
      plate(
        ctx,
        accent,
        [0.76, hip - 2.4, 2.66, hip - 2.65, 2.99, hip - 0.44, 0.95, hip - 0.21],
        false,
      );
    }
  }
}

function miniatureShoulder(ctx, joint, palette, mantle, accent, armored, hero) {
  const y = joint.shoulder;
  if (armored || mantle === "pauldron" || mantle === "fur") {
    const broad = mantle === "pauldron" ? 9.2 : 7.3;
    const fill = mantle === "fur" ? palette.leatherLight : palette.metal;
    plate(ctx, fill, [
      -broad,
      y + 0.2,
      -5.2,
      y - 2.45,
      -2.1,
      y - 2.05,
      -0.05,
      y + 0.1,
      -1.6,
      y + 4.25,
      -6.85,
      y + 4.85,
      -broad,
      y + 3.4,
    ]);
    seam(ctx, mantle === "fur" ? accent : palette.metalLight, 0.66, [
      -broad + 0.65,
      y + 0.45,
      -5.17,
      y - 1.6,
      -2.2,
      y - 1.25,
    ]);
    if (hero)
      seam(ctx, accent, 0.8, [
        -broad + 0.5,
        y + 2.85,
        -6.25,
        y + 4.05,
        -2,
        y + 3.56,
      ]);
  }
}

function miniatureShield(ctx, hand, palette, kind, accent) {
  ctx.save();
  ctx.translate(hand.x + 1.1, hand.y + 1.4);
  ctx.rotate(-0.13);
  let rim, face;
  if (kind === "tower") {
    rim = [
      -6.8, -10, -4.5, -10, -4.5, -8.8, -2.15, -8.8, -2.15, -10, 2.2, -10, 2.2,
      -8.8, 4.6, -8.8, 4.6, -10, 6.85, -10, 6.3, 6, 2, 10, -4.85, 8.2, -6.3,
      5.7,
    ];
    face = [
      -5.05, -7.75, 5.25, -7.67, 4.62, 5.45, 1.73, 8, -3.88, 6.65, -4.9, 5.1,
    ];
  } else if (kind === "kite") {
    rim = [0, -10.5, 8.3, -5.7, 5.4, 5.7, 0, 11.9, -5.4, 5.7, -8.3, -5.7];
    face = [0, -8.5, 6.55, -4.85, 4.2, 4.85, 0, 9.4, -4.2, 4.85, -6.55, -4.85];
  } else if (kind === "plank") {
    rim = [
      -6.5, -9.2, -2.15, -8.8, 0, -9.4, 4.2, -8.8, 6.2, -9.05, 5.7, 8.5, 1.4,
      8.2, -2.85, 8.9, -6.2, 8.55,
    ];
    face = [-5, -7.7, 4.65, -7.6, 4.35, 6.95, -4.97, 7.1];
  } else if (kind === "boss") {
    rim = [
      -3.8, -7.8, 3.8, -7.8, 7.75, -3.65, 7.65, 3.7, 3.7, 7.7, -3.7, 7.7, -7.75,
      3.6, -7.75, -3.55,
    ];
    face = [
      -3.4, -6.05, 3.4, -6.05, 5.97, -3.2, 5.97, 3.2, 3.4, 5.9, -3.4, 5.9,
      -5.97, 3.2, -5.97, -3.2,
    ];
  } else {
    rim = [
      -6.3, -7.7, 4.6, -8, 6.8, -4.6, 5.25, 4.6, 0, 9, -4.6, 6, -7.15, -1.8,
    ];
    face = [
      -5.2, -6.35, 3.85, -6.55, 5.3, -4.3, 4.14, 3.8, 0, 7.1, -3.55, 5.09,
      -5.57, -1.76,
    ];
  }
  plate(ctx, palette.metalDark, rim);
  plate(ctx, kind === "plank" ? palette.wood : palette.enamel, face, false);
  seam(ctx, palette.metalLight, 0.64, [
    rim[0] + 0.3,
    rim[1] + 0.82,
    rim[0] + 0.15,
    -3.1,
    face[0] - 0.3,
    4.7,
  ]);
  if (kind === "tower") {
    for (let x = -2.65; x <= 2.65; x += 2.65)
      seam(ctx, accent, 1, [x - 1, 3.2, x + 1, -3.7]);
  } else if (kind === "boss") {
    plate(
      ctx,
      accent,
      [-2.3, -1, 0, -2.6, 2.38, -0.97, 2.4, 1.6, 0, 3, -2.33, 1.44],
    );
  } else if (kind === "plank") {
    seam(
      ctx,
      palette.metalDark,
      0.6,
      [-1.65, -7.3, -1.8, 7, 0.12, 7.1, 0.1, -7.65],
    );
    seam(ctx, accent, 1.2, [-4.7, -2, 4.65, -2.55]);
  } else {
    seam(
      ctx,
      accent,
      1,
      [-2.95, -0.6, 0, -3.6, 2.6, -0.55, 0, 3.5, -2.95, -0.6],
    );
  }
  ctx.restore();
}

function miniatureWeapon(ctx, hand, palette, troop, bow, kind, accent, hero) {
  ctx.save();
  ctx.translate(hand.x, hand.y);
  if (troop === "archer" || troop === "horseArcher") {
    const wing = kind === "wing",
      leaf = kind === "leaf",
      length = leaf ? 16.5 : wing ? 15 : 13;
    const topX = wing ? -1.1 : leaf ? 0.3 : 2;
    const wood = wing || leaf ? accent : palette.wood;
    const limb = [
      topX,
      -length,
      5.5,
      -length * 0.74,
      7.6,
      -length * 0.39,
      8.5,
      0,
      7.15,
      length * 0.4,
      5.45,
      length * 0.73,
      topX,
      length,
    ];
    seam(ctx, "#211f20", hero ? 2.8 : 2.15, limb);
    seam(ctx, wood, hero ? 1.62 : 1.12, limb);
    seam(ctx, palette.metalLight, 0.56, [
      topX,
      -length,
      1.1 - bow * 7.7,
      0,
      topX,
      length,
    ]);
    seam(ctx, palette.leather, 1.3, [8.02, -2.3, 8.4, 0, 8.1, 2.2]);
  } else if (troop === "crossbow") {
    const heavy = kind === "fork",
      triple = kind === "triple",
      arc = heavy ? 8 : triple ? 7.4 : 5.75;
    plate(
      ctx,
      palette.wood,
      [
        -6, -1.75, 4.36, -1.75, 6.75, -0.75, 15, -0.9, 15, 0.75, 7, 0.97, 2.33,
        2.4, -4.65, 1.58,
      ],
    );
    plate(
      ctx,
      palette.metalDark,
      [4.75, -1.45, 12.1, -2.65, 17.2, -0.1, 12.9, 1.85, 5.1, 1.25],
    );
    const limbs = [
      5.55,
      -arc,
      11.35,
      -arc * 0.45,
      13.6,
      0,
      11.35,
      arc * 0.45,
      5.55,
      arc,
    ];
    seam(ctx, "#211f20", 2.55, limbs);
    seam(ctx, heavy ? palette.metalLight : accent, 1.32, limbs);
    seam(ctx, palette.trim, 0.62, [5.55, -arc, 0.55, 0, 5.55, arc]);
    seam(ctx, accent, 0.75, [1.4, -0.6, 16.25, -0.7, 18.35, -0.22]);
    if (triple) seam(ctx, accent, 0.67, [5, 1.1, 14.5, 0.9, 5, 2.4, 14.3, 2.1]);
    if (kind === "rune")
      seam(ctx, accent, 0.82, [4.1, -1.3, 8, -3.2, 9.2, -1.7, 12.15, -3.27]);
  } else if (troop === "priest") {
    ctx.translate(0, 9);
    const tip = kind === "lamp" ? -19 : kind === "flare" ? -20.5 : -18;
    strap(ctx, -2.15, 21, -2.15, tip + 3, 0.96, 0.81, palette.wood);
    seam(ctx, accent, 0.72, [-2.55, 16, -2.55, tip + 3.4]);
    if (kind === "lamp") {
      plate(ctx, palette.metalDark, [
        -5.9,
        tip + 0.8,
        -5.55,
        tip + 6,
        -3.55,
        tip + 7.7,
        -0.75,
        tip + 7.6,
        1.3,
        tip + 5.65,
        1.6,
        tip + 0.85,
        -2.15,
        tip - 2.4,
      ]);
      plate(
        ctx,
        accent,
        [
          -4.78,
          tip + 1.85,
          0.38,
          tip + 1.72,
          0.22,
          tip + 5.47,
          -4.43,
          tip + 5.74,
        ],
        false,
      );
      seam(ctx, palette.metalDark, 0.74, [-2.3, tip + 1.1, -2.35, tip + 6.35]);
    } else if (kind === "ring" || kind === "flare") {
      const ring = [
        -2.2,
        tip - 3,
        1,
        tip - 1.13,
        2.1,
        tip + 2.4,
        -0.12,
        tip + 5.2,
        -4.45,
        tip + 5.1,
        -6.4,
        tip + 2.45,
        -5.3,
        tip - 1.2,
        -2.2,
        tip - 3,
      ];
      seam(ctx, "#211f20", 2.9, ring);
      seam(ctx, accent, 1.5, ring);
      if (kind === "flare")
        plate(ctx, palette.metalLight, [
          -2.2,
          tip - 6.05,
          -0.35,
          tip + 1.45,
          -2.2,
          tip + 4.65,
          -4.05,
          tip + 1.45,
        ]);
    } else {
      plate(ctx, accent, [
        -2,
        tip - 2.3,
        0.3,
        tip + 1.75,
        -2,
        tip + 5.2,
        -4.65,
        tip + 1.75,
      ]);
    }
  } else if (troop === "cavalry") {
    const tip = kind === "split" ? 23.65 : kind === "wing" ? 25.25 : 27.25;
    strap(ctx, -5, 1, tip - 4.5, -0.15, 1, 0.65, palette.wood);
    plate(ctx, palette.metal, [
      tip - 7,
      -2.4,
      tip - 1,
      -1.75,
      tip + 1,
      0,
      tip - 1,
      1.4,
      tip - 7,
      1.6,
      tip - 5.15,
      0.15,
    ]);
    seam(ctx, palette.metalLight, 0.63, [tip - 6, -1.4, tip - 0.2, -0.2]);
    if (kind === "split" || kind === "wing") {
      plate(ctx, accent, [
        tip - 10,
        -0.35,
        tip - 3.7,
        -0.35,
        tip - 5.7,
        4.8,
        tip - 8.25,
        3.48,
        tip - 12.25,
        6.1,
      ]);
    } else if (hero) {
      strap(ctx, 2.9, 0.63, 11.4, 0.11, 1.02, 0.95, accent);
    }
  } else if (troop === "barbarian") {
    strap(ctx, -5.25, 1.75, 15.1, -4.5, 1.12, 0.9, palette.wood);
    const twin = kind === "split" || kind === "flare";
    const blade = twin
      ? [
          9.45, -4.1, 12.6, -9.1, 17.8, -10.8, 20.35, -8, 18, -2.5, 20, 1.1,
          17.25, 4.2, 12.1, 0.2,
        ]
      : [
          9.45, -4.1, 12.2, -8.4, 18.7, -10.4, 20.4, -7, 18.8, -2.55, 16.1, 0.7,
          11.1, -0.3,
        ];
    plate(ctx, palette.metalDark, blade);
    seam(
      ctx,
      palette.metalLight,
      1.04,
      [13.2, -8.47, 18.6, -9.55, 19.1, -7.33, 17.58, -3.27],
    );
    if (twin || kind === "notch")
      seam(
        ctx,
        accent,
        0.84,
        [11.35, -3.9, 14.4, -5.15, 15.2, -2.95, 17.35, -4.25],
      );
  } else {
    ctx.rotate(-0.89);
    const length = kind === "tower" ? 20.4 : kind === "kite" ? 19.3 : 16.5;
    plate(ctx, palette.metal, [
      0.55,
      -1.6,
      length - 4.5,
      -1.26,
      length,
      0,
      length - 4.85,
      1.15,
      0.42,
      1.4,
    ]);
    seam(ctx, palette.metalLight, 0.67, [1.02, -0.45, length - 2.3, -0.15]);
    plate(
      ctx,
      palette.leather,
      [-5.5, -0.97, -0.2, -0.93, -0.15, 0.95, -5.5, 1.1],
    );
    seam(ctx, accent, 1.3, [-0.55, -3.05, -0.3, 3.2]);
  }
  ctx.restore();
}

function _e(ctx, troop, style, pose, stars, mounted, look) {
  const palette = miniaturePalette(style);
  const joint = Gt(pose, troop, mounted);
  const hero = Boolean(look);
  const [headwear, mantle, weapon, accent, breadth] = look ?? [
    troop === "infantry"
      ? "ridge"
      : troop === "cavalry"
        ? "visor"
        : troop === "priest"
          ? "cowl"
          : troop === "barbarian"
            ? "horn"
            : "wrap",
    "",
    "",
    palette.trim,
    1,
  ];
  const armored = troop === "infantry" || troop === "cavalry";
  const robe = troop === "priest";
  const bare = troop === "barbarian";
  joint.hip -= mounted ? 2.1 : 4.1;
  joint.shoulder = joint.hip - (mounted ? 9.2 : 11.1);
  joint.head = joint.shoulder - 5.3;
  ctx.save();
  ctx.scale(0.85 + (breadth - 1) * 0.4, 0.98);
  if (mantle)
    miniatureMantle(
      ctx,
      palette,
      mantle,
      accent,
      joint.shoulder,
      joint.hip,
      mounted,
      Math.sin(pose.t * Math.PI * 2) * 1.55,
    );
  if (!robe)
    miniatureLeg(
      ctx,
      -1.9,
      joint.hip,
      joint.legF,
      palette,
      mounted,
      false,
      armored,
    );
  const weaponHand = miniatureArm(
    ctx,
    -0.25,
    joint.shoulder + 0.8,
    joint.armF,
    palette,
    false,
    armored,
    bare,
  );
  miniatureBody(
    ctx,
    joint,
    palette,
    troop,
    mantle,
    accent,
    mounted,
    armored,
    hero,
  );
  if (!robe)
    miniatureLeg(
      ctx,
      0.7,
      joint.hip + 0.2,
      joint.legN,
      palette,
      mounted,
      true,
      armored,
    );
  const shieldHand = miniatureArm(
    ctx,
    -1.05,
    joint.shoulder + 1.25,
    joint.armN,
    palette,
    true,
    armored,
    bare,
  );
  miniatureShoulder(ctx, joint, palette, mantle, accent, armored, hero);
  miniatureHead(ctx, 1.4, joint.head, palette, headwear, accent, troop, hero);
  miniatureWeapon(
    ctx,
    weaponHand,
    palette,
    troop,
    joint.bow,
    weapon,
    accent,
    hero,
  );
  if (armored)
    miniatureShield(ctx, shieldHand, palette, mounted ? "" : weapon, accent);
  ctx.restore();
}

function miniatureHorseLeg(ctx, x, y, phase, palette, near) {
  const swing = Math.sin(phase) * 4.85;
  const knee = { x: x + swing * 0.46, y: y + 6.65 };
  const hoof = { x: x + swing, y: near ? -0.35 : -1.3 };
  strap(
    ctx,
    x,
    y,
    knee.x,
    knee.y,
    2.3,
    1.04,
    near ? palette.horse : palette.horseDark,
  );
  strap(ctx, knee.x, knee.y, hoof.x, hoof.y, 0.96, 0.74, palette.horseDark);
  plate(ctx, palette.leather, [
    hoof.x - 0.88,
    hoof.y - 1.55,
    hoof.x + 0.74,
    hoof.y - 1.7,
    hoof.x + 1.25,
    hoof.y + 0.32,
    hoof.x - 0.85,
    hoof.y + 0.35,
  ]);
}

function zt(ctx, style, pose, armored, stars) {
  const palette = miniaturePalette(style);
  const phase =
    (pose.anim === "walk" || pose.anim === "attack" ? pose.t : 0.08) *
    Math.PI *
    2;
  const bob = -Math.abs(Math.sin(phase)) * 1.2;
  ctx.save();
  ctx.translate(0, bob);
  miniatureHorseLeg(ctx, -10.3, -14, phase + 0.28, palette, false);
  miniatureHorseLeg(ctx, 9.85, -14, phase + Math.PI, palette, false);
  plate(
    ctx,
    palette.horseDark,
    [
      -13.6, -18, -18.2, -16.25, -22, -10.5, -21, -5.4, -18.83, -7.25, -17.95,
      -12.1, -13.3, -15.35,
    ],
  );
  plate(
    ctx,
    palette.horse,
    [
      -14.8, -18.85, -9.25, -22, 1, -21.3, 7.55, -21.45, 13.8, -25, 16.4, -30.4,
      20.8, -33, 23.14, -35.2, 24.25, -31.9, 25.6, -30.66, 24.7, -27.85, 27.65,
      -23.4, 26.2, -21.3, 23.8, -21.62, 20.43, -24.25, 17.35, -19.1, 13.5,
      -13.84, 7.12, -11.6, -6.9, -13.05, -12.76, -12.05, -15.7, -14.65,
    ],
  );
  plate(
    ctx,
    palette.horseDark,
    [
      8.2, -21.35, 13.85, -25.35, 16.42, -30.4, 20.75, -32.95, 21.85, -29.5,
      19.25, -26.25, 13.8, -18.9, 10.1, -17.1,
    ],
    false,
  );
  plate(
    ctx,
    palette.horseLight,
    [
      -14.25, -18.55, -9.1, -21.35, 1.35, -20.6, 8, -20.7, 6.5, -18.65, 1,
      -17.35, -10.1, -17.65,
    ],
    false,
  );
  plate(
    ctx,
    palette.enamel,
    [
      -7.25, -21.03, 4.66, -21.25, 7.31, -17.1, 5, -12.4, -4.65, -13.5, -6.5,
      -16.05,
    ],
  );
  seam(
    ctx,
    palette.trim,
    0.85,
    [-6.6, -19.9, -5.85, -16.45, -4.43, -14.45, 4.35, -13.45, 6.15, -16.9],
  );
  if (armored) {
    plate(
      ctx,
      palette.metalDark,
      [
        17.25, -30.45, 20.93, -32.4, 23.22, -31, 22.1, -28.56, 17.65, -21.1,
        14.6, -18.9, 14.35, -21.25,
      ],
    );
    seam(
      ctx,
      palette.metalLight,
      0.67,
      [17.75, -29.8, 20.7, -31.55, 22.3, -30.65, 17.7, -22.55],
    );
    if (stars >= 3)
      plate(
        ctx,
        palette.metal,
        [
          10.7, -20, 13.65, -20.5, 13.97, -16.03, 11.88, -13.5, 8.45, -12.8,
          8.13, -15.5,
        ],
      );
  }
  seam(ctx, palette.leather, 0.88, [20.7, -28.75, 24.6, -23.2, 26.05, -24.15]);
  seam(ctx, "#2a2522", 0.76, [22.35, -29.4, 23.6, -29.75]);
  miniatureHorseLeg(ctx, -9.65, -14, phase + Math.PI, palette, true);
  miniatureHorseLeg(ctx, 9.35, -14, phase, palette, true);
  ctx.restore();
}
function Ft(e, t) {
  const a = Math.abs(Math.sin(t * 8)) * 2;
  (e.translate(0, -a),
    K(e, 0, -10, 8, 5, "#f4f1ea"),
    K(e, 8, -11, 3.2, 2.6, "#2c2a28"),
    j(e, -4, -6, -4, 0, 1.6, "#2c2a28"),
    j(e, 4, -6, 4, 0, 1.6, "#2c2a28"));
}
function lt(e, t, a, n, i) {
  const s = i?.stars ?? (i?.hero ? 3 : 2),
    look = i?.hero && i.heroId ? heroLooks[i.heroId] : undefined;
  (e.save(),
    (e.lineJoin = "round"),
    (e.lineCap = "round"),
    n.anim === "die"
      ? (e.rotate(A(n.t, 0, 1) ** 2 * 1.35),
        (e.globalAlpha *= 1 - Math.max(0, n.t - 0.45) * 0.7))
      : n.anim === "stun" && e.translate(Math.sin(n.time * 18) * 0.8, 0),
    i?.sheep
      ? Ft(e, n.time)
      : re(t)
        ? (zt(e, a, n, t === "cavalry", s), _e(e, t, a, n, s, !0, look))
        : _e(e, t, a, n, s, !1, look),
    e.restore());
}
function Bt(e) {
  return new Promise((t, a) => {
    const n = new Image();
    ((n.onload = () => t(n)), (n.onerror = () => a(new Error(e))), (n.src = e));
  });
}
class Nt {
  sheets = new Map();
  ready;
  constructor() {
    this.ready = this.load();
  }
  async load() {
    if (!(typeof fetch > "u" || typeof document > "u" || location.protocol === "file:"))
      try {
        const t = new URL("assets/manifest.json", document.baseURI),
          a = await fetch(t);
        if (!a.ok) return;
        const i = (await a.json()).units ?? {};
        await Promise.all(
          Object.entries(i).map(async ([s, o]) => {
            const r = {};
            for (const l of ["idle", "walk", "attack", "die", "stun"]) {
              const d = o[l];
              if (!d?.length) continue;
              const h = (
                await Promise.all(
                  d.map(async (f) => {
                    try {
                      const u = new URL(
                        f.replace(/^\//, ""),
                        new URL("assets/", document.baseURI),
                      ).toString();
                      return await Bt(
                        f.startsWith("http") || f.startsWith("data:") ? f : u,
                      );
                    } catch {
                      return null;
                    }
                  }),
                )
              ).filter((f) => !!f);
              h.length && (r[l] = h);
            }
            Object.keys(r).length &&
              this.sheets.set(s, {
                displayHeight: o.displayHeight ?? 80,
                frames: r,
              });
          }),
        );
      } catch {}
  }
  sheetFor(t, a, n) {
    return n && t && this.sheets.has(t)
      ? (this.sheets.get(t) ?? null)
      : (this.sheets.get(a) ?? null);
  }
  draw(t, a) {
    if (!a.sheep) {
      const n = this.sheetFor(a.heroId, a.troop, !!a.hero),
        i = n?.frames;
      if (n && i) {
        const s = a.pose.anim === "stun" && !i.stun ? "idle" : a.pose.anim,
          o = i[s] ?? i.idle ?? i.walk;
        if (o?.length) {
          (t.save(),
            a.pose.anim === "stun" &&
              t.translate(Math.sin(a.pose.time * 16) * 1.2, 0),
            a.pose.anim === "die" &&
              !i.die?.length &&
              (t.rotate(a.pose.t * a.pose.t * 1.2),
              (t.globalAlpha *= 1 - Math.max(0, a.pose.t - 0.35) / 0.65)));
          const r = Math.min(
              o.length - 1,
              Math.floor(Math.max(0, a.pose.t) * o.length) % o.length,
            ),
            l = o[r],
            d = n.displayHeight,
            h = d * (l.width / l.height);
          ((t.filter = _t(a)), t.drawImage(l, -h / 2, -d, h, d), t.restore());
          return;
        }
      }
    }
    lt(t, a.troop, a.style, a.pose, {
      hero: a.hero,
      heroId: a.heroId,
      sheep: a.sheep,
      stars: a.stars,
    });
  }
}
function _t(e) {
  const t = [],
    a = e.stars ?? 3;
  if (e.side === "enemy") t.push("hue-rotate(158deg)", "saturate(1.15)");
  else if (e.heroId) {
    let n = 0;
    for (const i of e.heroId) n = (n + i.charCodeAt(0) * 13) % 24;
    t.push(`hue-rotate(${n - 8}deg)`);
  }
  return (
    a <= 1
      ? t.push("saturate(0.7)", "brightness(0.96)")
      : a === 2
        ? t.push("saturate(0.88)")
        : a >= 5
          ? t.push("saturate(1.22)", "contrast(1.06)")
          : a === 4 && t.push("saturate(1.08)"),
    t.join(" ") || "none"
  );
}
const ke = new Nt(),
  Ut = [
    S(
      "ash",
      "阿石",
      "田埂",
      1,
      "infantry",
      "stun",
      "农庄来的盾手，甲是补过的。",
      "#8a6a48",
      "#5a4632",
      "#6b5344",
      !1,
    ),
    S(
      "xiaohe",
      "小禾",
      "短弓",
      1,
      "archer",
      "arrowRain",
      "箭法刚过村塾，风大会射偏。",
      "#3d6a3a",
      "#c47a3a",
      "#6b4a30",
      !0,
    ),
    S(
      "tiedan",
      "铁蛋",
      "旧弩",
      1,
      "crossbow",
      "lightning",
      "弩机是叔公留下的，弦换过两次。",
      "#6a5348",
      "#3a2a22",
      "#7a6248",
      !1,
      !0,
    ),
    S(
      "maifu",
      "马夫二",
      "驿马",
      1,
      "cavalry",
      "charge",
      "骑的是驿站淘汰的马，人比马稳。",
      "#6e5a3a",
      "#4a3828",
      "#8a6844",
      !1,
    ),
    S(
      "ayi",
      "阿依",
      "牧弓",
      1,
      "horseArcher",
      "polymorph",
      "跟着商队走，咒只会一个，还不稳。",
      "#3d7a6a",
      "#2a2420",
      "#c4a06a",
      !0,
    ),
    S(
      "xiaoseng",
      "小僧",
      "扫地",
      1,
      "priest",
      "heal",
      "庙里打杂的，光只够照亮自己的袖口。",
      "#e6dcc4",
      "#8a8070",
      "#c4b48a",
      !1,
      !0,
    ),
    S(
      "shitou",
      "石头",
      "柴斧",
      1,
      "barbarian",
      "stomp",
      "砍柴的，上阵也还是那把斧。",
      "#6a4030",
      "#3a2418",
      "#8a5a32",
      !1,
      !0,
    ),
    S(
      "queer",
      "雀儿",
      "竹弓",
      1,
      "archer",
      "arrowRain",
      "竹弓轻，人更轻，专射没戴盔的。",
      "#7a6a38",
      "#2a2428",
      "#a08050",
      !0,
    ),
    S(
      "zhoumeng",
      "周猛",
      "乡勇",
      2,
      "infantry",
      "stun",
      "乡勇里打头的，盾上钉着家里的门环。",
      "#2a5278",
      "#3a2a22",
      "#8a9aab",
      !1,
      !0,
    ),
    S(
      "linxia",
      "林夏",
      "穿林",
      2,
      "archer",
      "arrowRain",
      "能在林子里分清哪片叶子是人。",
      "#2f6a40",
      "#6a3018",
      "#6a4a30",
      !0,
    ),
    S(
      "hannu",
      "韩弩",
      "连珠",
      2,
      "crossbow",
      "lightning",
      "三枝弩箭叠着上，专打马的胸甲。",
      "#7a3038",
      "#2a2028",
      "#9aa0a8",
      !1,
    ),
    S(
      "zhaole",
      "赵勒",
      "驿骑",
      2,
      "cavalry",
      "charge",
      "勒得住惊马，也勒得住自己的脾气。",
      "#245070",
      "#c4a060",
      "#d0d4dc",
      !1,
    ),
    S(
      "shana",
      "莎娜",
      "风弦",
      2,
      "horseArcher",
      "polymorph",
      "草原上来的斥候，咒比箭先到。",
      "#1f6a68",
      "#1a181c",
      "#d2b48a",
      !0,
    ),
    S(
      "mingxin",
      "明心",
      "药囊",
      2,
      "priest",
      "heal",
      "先问伤口，再问站没站错队。",
      "#f0e6d0",
      "#a89878",
      "#d4c090",
      !1,
      !0,
    ),
    S(
      "batu",
      "巴图",
      "双刃",
      2,
      "barbarian",
      "stomp",
      "两把短斧，脚步比鼓点还重。",
      "#6a3428",
      "#2a1c18",
      "#c08040",
      !1,
      !0,
    ),
    S(
      "chengshou",
      "程守",
      "栅栏",
      2,
      "infantry",
      "stun",
      "守过三年栅栏门，盾比门还宽。",
      "#1e446e",
      "#4a3428",
      "#c5ced6",
      !1,
    ),
    S(
      "canglan",
      "苍澜",
      "军主",
      5,
      "infantry",
      "stun",
      "苍岚城的军主。盾面上是三道风纹。",
      "#14386e",
      "#d7e6f4",
      "#f2f6fb",
      !1,
    ),
    S(
      "shuangxian",
      "霜弦",
      "雪羽",
      5,
      "archer",
      "arrowRain",
      "箭羽是白的，落下去像下了一阵霜。",
      "#d5e4ee",
      "#8fb4c8",
      "#eef3f6",
      !0,
    ),
    S(
      "leiji",
      "雷殛",
      "天弩",
      5,
      "crossbow",
      "lightning",
      "扣动时云会低一低。她说那是弩的脾气。",
      "#2a1848",
      "#c9b6f0",
      "#e6d2a0",
      !0,
    ),
    S(
      "zhuri",
      "逐日",
      "金缰",
      5,
      "cavalry",
      "charge",
      "白马金缰，冲锋时把日头甩在身后。",
      "#f4efe4",
      "#e2b84a",
      "#f7f4ee",
      !1,
    ),
    S(
      "shenghui",
      "圣晖",
      "冕光",
      5,
      "priest",
      "heal",
      "她走过的地方，伤会先亮一下。",
      "#fff8ee",
      "#f0d48a",
      "#fff4d4",
      !0,
    ),
    S(
      "lieyue",
      "裂岳",
      "山君",
      5,
      "barbarian",
      "stomp",
      "一斧下去，坡上的石头会跟着跳。",
      "#2a2428",
      "#1a1412",
      "#e0a060",
      !1,
      !0,
    ),
  ];
function S(e, t, a, n, i, s, o, r, l, d, h, f = !1) {
  const u = ["#6b4a32", "#c4a06a", "#3d3028", "#8a6844", "#f2f0ea", "#4a342c"];
  return {
    id: e,
    name: t,
    title: a,
    stars: n,
    troop: i,
    skill: s,
    blurb: o,
    style: {
      skin: h ? "#f0c4a4" : "#e0b08a",
      hair: l,
      cloth: r,
      cloth2: "#1c2430",
      metal: d,
      leather: "#6a4630",
      trim: n === 5 ? "#f0d78c" : n === 2 ? "#d2b06a" : "#b7a48a",
      plume: n === 5 ? (i === "cavalry" ? "#e23a32" : "#f2efe6") : void 0,
      cape: n === 5 ? r : void 0,
      emblem:
        i === "priest"
          ? "sun"
          : i === "barbarian"
            ? "axe"
            : i === "horseArcher"
              ? "fox"
              : "gale",
      beard: f && !h,
      female: h,
      mount: u[(e.charCodeAt(0) + n) % u.length],
      wood: "#6b4a30",
    },
  };
}
const G = [
  {
    id: "tobin",
    name: "托宾",
    title: "灰墙卫",
    stars: 3,
    troop: "infantry",
    skill: "stun",
    blurb: "在北境城墙上站过三个冬天，盾牌比脸还宽。",
    style: {
      skin: "#e0b08a",
      hair: "#6b3e22",
      cloth: "#1f4e86",
      cloth2: "#16365e",
      metal: "#c5ced8",
      leather: "#6a4630",
      trim: "#e2c06a",
      plume: "#d6453d",
      emblem: "gale",
      beard: !0,
      mount: "#6b4a32",
      wood: "#6d4a2e",
    },
  },
  {
    id: "milei",
    name: "米蕾",
    title: "林风",
    stars: 3,
    troop: "archer",
    skill: "arrowRain",
    blurb: "听得见风里的羽响，箭比话语先到。",
    style: {
      skin: "#f0c2a0",
      hair: "#8a3d22",
      cloth: "#2f6a45",
      cloth2: "#1d4430",
      metal: "#b7c0b4",
      leather: "#7a5232",
      trim: "#d7c48a",
      emblem: "tree",
      female: !0,
      wood: "#6a4428",
    },
  },
  {
    id: "brook",
    name: "布鲁克",
    title: "铁弦",
    stars: 3,
    troop: "crossbow",
    skill: "lightning",
    blurb: "把弩弦拧到会唱歌，专打马腿和盔缝。",
    style: {
      skin: "#d7a27c",
      hair: "#3a2a22",
      cloth: "#7a3040",
      cloth2: "#4a2030",
      metal: "#9aa3ad",
      leather: "#5c3b28",
      trim: "#d2b06a",
      emblem: "star",
      beard: !0,
      wood: "#5e4030",
    },
  },
  {
    id: "duncan",
    name: "邓肯",
    title: "短枪",
    stars: 3,
    troop: "cavalry",
    skill: "charge",
    blurb: "枪不长，马很快，冲进阵里就不回头。",
    style: {
      skin: "#efc3a2",
      hair: "#c4a15a",
      cloth: "#24558f",
      cloth2: "#d8dde4",
      metal: "#d5dbe3",
      leather: "#6e4a30",
      trim: "#e6c56e",
      plume: "#f2efe6",
      emblem: "lion",
      mount: "#7a5236",
      wood: "#6b4630",
    },
  },
  {
    id: "naya",
    name: "娜雅",
    title: "草原弦",
    stars: 3,
    troop: "horseArcher",
    skill: "polymorph",
    blurb: "从东边草原来，箭袋里还夹着一张变形咒。",
    style: {
      skin: "#e8b48c",
      hair: "#1c1a22",
      cloth: "#1f7a78",
      cloth2: "#f0e2c4",
      metal: "#c2b49a",
      leather: "#8a5a32",
      trim: "#e6d7a4",
      emblem: "fox",
      female: !0,
      mount: "#c4a06a",
      wood: "#7a5434",
    },
  },
  {
    id: "oran",
    name: "奥兰",
    title: "晨祷",
    stars: 3,
    troop: "priest",
    skill: "heal",
    blurb: "先给人包扎，再拿杖敲不听话的头盔。",
    style: {
      skin: "#f0c8a8",
      hair: "#c8c2b4",
      cloth: "#f4efe2",
      cloth2: "#d9c48a",
      metal: "#e6d7a2",
      leather: "#8a6844",
      trim: "#c9a24a",
      emblem: "cross",
      beard: !0,
      wood: "#7a5a34",
    },
  },
  {
    id: "grom",
    name: "格罗姆",
    title: "碎骨",
    stars: 3,
    troop: "barbarian",
    skill: "stomp",
    blurb: "斧头有两面，理由通常只有一个。",
    style: {
      skin: "#c48460",
      hair: "#4a2c1c",
      cloth: "#6b3a28",
      cloth2: "#2e241c",
      metal: "#8d949c",
      leather: "#5a3a28",
      trim: "#d27a3a",
      emblem: "axe",
      beard: !0,
      wood: "#5c3c28",
    },
  },
  {
    id: "lina",
    name: "莉娜",
    title: "雀羽",
    stars: 3,
    troop: "archer",
    skill: "arrowRain",
    blurb: "箭羽染成雀色，专往旗手的手腕上扎。",
    style: {
      skin: "#f2c6aa",
      hair: "#22202a",
      cloth: "#8a6a38",
      cloth2: "#3e4a32",
      metal: "#c8c2b0",
      leather: "#6e4c32",
      trim: "#f0d7a0",
      emblem: "star",
      female: !0,
      wood: "#6a4a30",
    },
  },
  {
    id: "kalan",
    name: "卡兰",
    title: "苍岚壁垒",
    stars: 4,
    troop: "infantry",
    skill: "stun",
    blurb: "苍岚城最后一面盾。盾在，门就在。",
    style: {
      skin: "#e8c0a0",
      hair: "#5a4030",
      cloth: "#163e78",
      cloth2: "#d7e4f2",
      metal: "#e6eef6",
      leather: "#5c4030",
      trim: "#f0d78c",
      plume: "#3aa0e0",
      cape: "#1d4e8f",
      emblem: "gale",
      mount: "#5c4638",
      wood: "#5e4030",
    },
  },
  {
    id: "iora",
    name: "伊奥拉",
    title: "雷纹",
    stars: 4,
    troop: "crossbow",
    skill: "lightning",
    blurb: "弩机上刻着雷纹，扣动时天色会暗一暗。",
    style: {
      skin: "#f0c4a6",
      hair: "#3a1848",
      cloth: "#3a2158",
      cloth2: "#1a1028",
      metal: "#d0a06a",
      leather: "#4a3028",
      trim: "#e7c27a",
      plume: "#c9b6f0",
      cape: "#2a1844",
      emblem: "star",
      female: !0,
      wood: "#4a3428",
    },
  },
  {
    id: "reven",
    name: "雷文",
    title: "逐风",
    stars: 4,
    troop: "cavalry",
    skill: "charge",
    blurb: "白马红缨，冲锋时把风甩在后面。",
    style: {
      skin: "#f2c8aa",
      hair: "#8a5a30",
      cloth: "#f4f0e6",
      cloth2: "#1e4f88",
      metal: "#f2f5f8",
      leather: "#6a4830",
      trim: "#d7b25a",
      plume: "#d23a32",
      cape: "#1d4a86",
      emblem: "lion",
      mount: "#f2f0ea",
      wood: "#6b4a30",
    },
  },
  {
    id: "sewen",
    name: "瑟雯",
    title: "圣冕",
    stars: 4,
    troop: "priest",
    skill: "heal",
    blurb: "冠冕是借来的光。她把光分给还站着的人。",
    style: {
      skin: "#f6d0b4",
      hair: "#e0b45a",
      cloth: "#fff8ee",
      cloth2: "#f0d48a",
      metal: "#f2e2b0",
      leather: "#a07848",
      trim: "#e2b84a",
      cape: "#f7f1e2",
      emblem: "sun",
      female: !0,
      wood: "#b08a58",
    },
  },
  {
    id: "velan",
    name: "薇兰",
    title: "狐影",
    stars: 4,
    troop: "horseArcher",
    skill: "polymorph",
    blurb: "没人看清她何时拉的弓，只看见敌人变成了羊。",
    style: {
      skin: "#e8b89a",
      hair: "#2a1218",
      cloth: "#8d2430",
      cloth2: "#1c1216",
      metal: "#c8b8a0",
      leather: "#4a2c24",
      trim: "#e6c98a",
      cape: "#5c1822",
      emblem: "fox",
      female: !0,
      mount: "#4a342c",
      wood: "#5c3828",
    },
  },
  {
    id: "hoke",
    name: "霍克",
    title: "裂石",
    stars: 4,
    troop: "barbarian",
    skill: "stomp",
    blurb: "一脚下去，连寨门的铁钉都会跳起来。",
    style: {
      skin: "#b87452",
      hair: "#1a1a1a",
      cloth: "#2c3138",
      cloth2: "#6a2a22",
      metal: "#d0a06a",
      leather: "#3a2a22",
      trim: "#e0b060",
      cape: "#3a1c18",
      plume: "#e07a32",
      emblem: "axe",
      beard: !0,
      wood: "#4a3428",
    },
  },
];
G.push(...Ut);
const dt = new Map(G.map((e) => [e.id, e]));
function We(e) {
  const t = dt.get(e);
  if (!t) throw new Error("未知英雄 " + e);
  return t;
}
function C(e) {
  return dt.get(e);
}
const Ue = [
  "infantry",
  "archer",
  "crossbow",
  "cavalry",
  "horseArcher",
  "priest",
  "barbarian",
];
function Dt(e) {
  e.innerHTML =
    '<canvas id="gallery" style="width:100%;height:100%;display:block;background:#87a0b0"></canvas>';
  const t = e.querySelector("#gallery"),
    a = () => {
      const n = Math.min(2, window.devicePixelRatio || 1),
        i = e.clientWidth,
        s = e.clientHeight;
      ((t.width = Math.round(i * n)), (t.height = Math.round(s * n)));
      const o = t.getContext("2d");
      if (!o) return;
      (o.setTransform(n, 0, 0, n, 0, 0),
        (o.fillStyle = "#8ea4b4"),
        o.fillRect(0, 0, i, s));
      const r = [
        { anim: "idle", t: 0.2, time: 1 },
        { anim: "walk", t: 0.1, time: 1 },
        { anim: "walk", t: 0.35, time: 1 },
        { anim: "walk", t: 0.62, time: 1 },
        { anim: "attack", t: 0.42, time: 1 },
        { anim: "die", t: 0.45, time: 1 },
      ];
      Ue.forEach((l, d) => {
        const h =
          G.find((u) => u.troop === l && u.stars === 4) ??
          G.find((u) => u.troop === l);
        if (!h) return;
        const f = 70 + d * ((s - 40) / Ue.length);
        ((o.fillStyle = "#1c2836"),
          (o.font = "14px sans-serif"),
          o.fillText(h.name, 8, f - 40),
          r.forEach((u, w) => {
            (o.save(),
              o.translate(90 + w * 120, f),
              o.scale(2.4, 2.4),
              lt(o, l, h.style, u, { hero: !0 }),
              o.restore());
          }));
      });
    };
  (a(), window.addEventListener("resize", a));
}
const x = 20,
  ht = 10,
  pe = 400,
  be = 80,
  ft = 50,
  ct = 30,
  Vt = [0.48, 0.32, 0.14, 0.05, 0.01],
  Xt = [0.2, 0.27, 0.3, 0.15, 0.08],
  Yt = [1, 1.35, 1.8, 2.4, 3.2],
  Kt = [1, 1.2, 1.45, 1.75, 2.1];
function Jt(e) {
  return Yt[e - 1] ?? 1;
}
function De(e) {
  return Kt[e - 1] ?? 1;
}
function qt(e) {
  return [80, 160, 320, 780, 1600][e - 1] ?? 200;
}
const Oe = 10,
  Qt = 0.08;
function we(e) {
  return [8, 9, 10, 11, 12][e - 1] ?? 8;
}
function ue(e, t, a = 0) {
  return Math.min(we(e), Math.max(t, t + Math.max(0, a)));
}
function Zt(e = 0) {
  return 1 + Math.max(0, Math.min(Oe, e)) * Qt;
}
function ut(e, t, a) {
  const n = t + Math.max(0, e);
  if (n >= a) return null;
  const i = Math.max(0, e),
    s = a - n;
  return { gold: 120 + i * 90, gems: s <= 2 ? 6 * (3 - s) : 0 };
}
function mt(e) {
  return e >= Oe
    ? null
    : { gold: 90 + e * 70, gems: e >= 7 ? 6 + (e - 7) * 4 : 0 };
}
function Ie(e) {
  return 50 + e * 30;
}
function Ae(e) {
  return 36 + e * 26;
}
function X(e) {
  return Math.round(e.hp * 0.12 + e.atk * 7 + e.def * 4);
}
function _(e, t, a, n = !1) {
  const i = Jt(e.stars),
    s = Math.max(1, t.level),
    o = 1 + (s - 1) * 0.085,
    r = 1 + (s - 1) * 0.1,
    l = 1 + (s - 1) * 0.07,
    d = 1 + t.weapon * 0.055,
    h = 1 + t.armor * 0.05,
    f = 1 + t.trinket * 0.04,
    u = ue(e.stars, a.soldiers, t.extra ?? 0),
    w = u / a.soldiers,
    b = Zt(t.drill ?? 0);
  let v = a.hp * i * o * h * w * b,
    M = a.atk * i * r * d * w * b,
    y = a.def * i * l * (1 + t.armor * 0.03) * f;
  return (
    n && ((v *= 1.18), (M *= 1.08), (y *= 1.06)),
    {
      hp: v,
      atk: M,
      def: y,
      range: a.range,
      speed: a.speed,
      interval: a.interval,
      soldiers: u,
      heal: a.heal ?? 0,
    }
  );
}
function xt(e, t) {
  const a = t / (t + 55);
  return Math.max(1, e * (1 - a));
}
const Ve = 6,
  ee = 1e3,
  ae = [
    { lane: 2, rank: 0, name: "前排 · 近", hint: "适合步兵、蛮族" },
    { lane: 1, rank: 0, name: "前排 · 中", hint: "适合骑兵突击" },
    { lane: 0, rank: 0, name: "前排 · 远", hint: "适合步兵、蛮族" },
    { lane: 2, rank: 1, name: "后排 · 近", hint: "适合牧师、弩手" },
    { lane: 1, rank: 1, name: "后排 · 中", hint: "适合弓箭、骑射" },
    { lane: 0, rank: 1, name: "后排 · 远", hint: "适合弓箭、弩手" },
  ];
function Xe(e, t) {
  const a = t === 0 ? 210 : 96;
  return e === "player" ? a : ee - a;
}
const pt = "canglan-junji-save-v1",
  bt = ["tobin", "milei", "duncan", "oran"];
const DAILY_SIGN_REWARDS = [
  { gold: 200 },
  { gems: 20 },
  { gold: 300 },
  { gems: 30 },
  { gold: 400 },
  { gems: 40 },
  { heroId: "canglan", duplicateGems: 120 },
];
const DAILY_ORDER_REWARD = { gold: 100, gems: 10 };

function localDailyDate(now) {
  const year = String(now.getFullYear()).padStart(4, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function savedDailyDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return "";
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
    ? value
    : "";
}

function normalizeDailyProgress(daily) {
  const signCount = Number.isInteger(daily?.signCount)
    ? Math.max(0, Math.min(daily.signCount, DAILY_SIGN_REWARDS.length))
    : 0;
  return {
    signCount,
    lastSignDate: savedDailyDate(daily?.lastSignDate),
    finalSignOutcome:
      signCount === DAILY_SIGN_REWARDS.length &&
      ["hero", "duplicate"].includes(daily?.finalSignOutcome)
        ? daily.finalSignOutcome
        : "",
    orderWonDate: savedDailyDate(daily?.orderWonDate),
    orderClaimedDate: savedDailyDate(daily?.orderClaimedDate),
    orderClaims:
      Number.isSafeInteger(daily?.orderClaims) && daily.orderClaims > 0
        ? daily.orderClaims
        : 0,
  };
}

function dailyStatus(save, now = new Date()) {
  const { signCount, lastSignDate, orderWonDate, orderClaimedDate } =
    normalizeDailyProgress(save.daily);
  const date = localDailyDate(now);
  const clockBehind = [lastSignDate, orderWonDate, orderClaimedDate].some(
    (day) => day > date,
  );
  const signedToday = lastSignDate === date;
  const signComplete = signCount === DAILY_SIGN_REWARDS.length;
  let orderStatus = "pending";
  if (clockBehind) orderStatus = "unavailable";
  else if (orderClaimedDate === date) orderStatus = "claimed";
  else if (orderWonDate === date) orderStatus = "ready";
  return {
    date,
    signCount,
    canSign: !clockBehind && !signedToday && !signComplete,
    signedToday,
    signComplete,
    orderStatus,
    clockBehind,
  };
}

function claimDailySign(save, now = new Date()) {
  const status = dailyStatus(save, now);
  if (!status.canSign) return null;
  const reward = DAILY_SIGN_REWARDS[status.signCount];
  const gold = reward.gold ?? 0;
  const duplicate = Boolean(
    reward.heroId && save.heroes.some((hero) => hero.defId === reward.heroId),
  );
  const gems = duplicate ? reward.duplicateGems : (reward.gems ?? 0);
  const heroId = duplicate ? undefined : reward.heroId;
  if (heroId) addDailyHero(save, heroId);
  save.gold += gold;
  save.gems += gems;
  const finalSignOutcome = reward.heroId
    ? duplicate
      ? "duplicate"
      : "hero"
    : "";
  save.daily = {
    ...normalizeDailyProgress(save.daily),
    signCount: status.signCount + 1,
    lastSignDate: status.date,
    finalSignOutcome,
  };
  return { gold, gems, heroId, duplicate };
}

function recordDailyCampaignWin(save, now = new Date()) {
  const status = dailyStatus(save, now);
  if (status.orderStatus !== "pending") return false;
  save.daily = {
    ...normalizeDailyProgress(save.daily),
    orderWonDate: status.date,
  };
  return true;
}

function claimDailyOrder(save, now = new Date()) {
  const status = dailyStatus(save, now);
  if (status.orderStatus !== "ready") return null;
  const { gold, gems } = DAILY_ORDER_REWARD;
  const progress = normalizeDailyProgress(save.daily);
  save.gold += gold;
  save.gems += gems;
  save.daily = {
    ...progress,
    orderClaimedDate: status.date,
    orderClaims: progress.orderClaims + 1,
  };
  return { gold, gems };
}

function addDailyHero(save, heroId) {
  save.heroes.push({
    uid: "daily-sign-" + heroId,
    defId: heroId,
    level: 1,
    weapon: 0,
    armor: 0,
    trinket: 0,
    drill: 0,
    extra: 0,
  });
}

function readStoredGameSave() {
  const value = localStorage.getItem(pt);
  let stored;
  try {
    stored = JSON.parse(value);
  } catch {
    return null;
  }
  return [1, 2, 3, 4].includes(stored?.v) ? stored : null;
}

function dailyRewardTotals(progress) {
  let gold = DAILY_ORDER_REWARD.gold * progress.orderClaims;
  let gems = DAILY_ORDER_REWARD.gems * progress.orderClaims;
  for (const reward of DAILY_SIGN_REWARDS.slice(0, progress.signCount)) {
    gold += reward.gold ?? 0;
    gems += reward.gems ?? 0;
    if (reward.heroId && progress.finalSignOutcome === "duplicate")
      gems += reward.duplicateGems;
  }
  return { gold, gems };
}

function mergePersistedDaily(save, stored) {
  if (!stored?.daily) return;
  const own = normalizeDailyProgress(save.daily);
  const prior = normalizeDailyProgress(stored.daily);
  const latestDate = (first, second) => (first > second ? first : second);
  const merged = {
    signCount: Math.max(own.signCount, prior.signCount),
    lastSignDate: latestDate(own.lastSignDate, prior.lastSignDate),
    finalSignOutcome: own.finalSignOutcome || prior.finalSignOutcome,
    orderWonDate: latestDate(own.orderWonDate, prior.orderWonDate),
    orderClaimedDate: latestDate(own.orderClaimedDate, prior.orderClaimedDate),
    orderClaims: Math.max(own.orderClaims, prior.orderClaims),
  };
  const before = dailyRewardTotals(own);
  const after = dailyRewardTotals(merged);
  save.gold += after.gold - before.gold;
  save.gems += after.gems - before.gems;
  const finalHero = DAILY_SIGN_REWARDS.at(-1).heroId;
  if (
    merged.finalSignOutcome === "hero" &&
    !save.heroes.some((hero) => hero.defId === finalHero)
  ) {
    const assigned = stored.heroes?.find?.(
      (hero) => hero?.defId === finalHero && typeof hero?.uid === "string",
    );
    if (assigned) save.heroes.push({ ...assigned });
    else addDailyHero(save, finalHero);
  }
  save.daily = merged;
}

const pendingDailyClaims = new WeakSet();
async function submitDailyClaim(app, claim, now) {
  const transact = () => {
    const stored = app.persist ? readStoredGameSave() : null;
    const next = stored ? ea(stored) : JSON.parse(JSON.stringify(app.save));
    const reward = claim(next, now);
    if (reward && app.persist && !vt(next))
      return { reward: null, reason: "save-failed" };
    app.save = next;
    return { reward, reason: reward ? "" : "unavailable" };
  };
  if (pendingDailyClaims.has(app))
    return { reward: null, reason: "unavailable" };
  pendingDailyClaims.add(app);
  try {
    const locks = globalThis.navigator?.locks;
    if (!app.persist || !locks?.request) return transact();
    try {
      return await locks.request(pt + "-daily", transact);
    } catch (error) {
      if (["SecurityError", "NotSupportedError"].includes(error.name))
        return transact();
      throw error;
    }
  } catch {
    return { reward: null, reason: "save-failed" };
  } finally {
    pendingDailyClaims.delete(app);
  }
}

function q() {
  const e = bt.map((t) => ({
    uid: "starter-" + t,
    defId: t,
    level: 1,
    weapon: 0,
    armor: 0,
    trinket: 0,
    drill: 0,
    extra: 0,
  }));
  return {
    v: 4,
    lord: "",
    lordNamed: !1,
    gold: 760,
    gems: 100,
    heroes: e,
    formation: [e[0].uid, e[2].uid, null, e[3].uid, e[1].uid, null],
    clears: {},
    pityGold: 0,
    pityGem: 0,
    muted: !1,
    seenHint: !1,
    firstSkillLearned: !1,
    daily: normalizeDailyProgress(),
    stageStars: {},
    chests: {},
    tower: normalizeTower(),
    settings: normalizeSettings(),
    tutorial: { done: !1, step: "recruit", heroUid: null },
    newbieGift: !1,
    inviteGift: !1,
    inviteClaims: 0,
    dboss: normalizeDboss(),
    ach: normalizeAch(),
    stats: normalizeStats(),
    lang: "",
  };
}
function gt() {
  const e = q();
  ((e.lord = "艾德里安"),
    (e.lordNamed = !0),
    (e.gold = 1860),
    (e.gems = 260),
    (e.clears = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }));
  const t = ["kalan", "reven", "hoke", "iora", "sewen", "velan"];
  for (const n of G.map((i) => i.id))
    e.heroes.some((i) => i.defId === n) ||
      e.heroes.push({
        uid: rt("demo"),
        defId: n,
        level: 6,
        weapon: 2,
        armor: 2,
        trinket: 1,
        drill: 0,
        extra: 0,
      });
  for (const n of e.heroes)
    bt.includes(n.defId) && ((n.level = 5), (n.weapon = 2), (n.armor = 1));
  const a = (n) => e.heroes.find((i) => i.defId === n)?.uid ?? null;
  return ((e.formation = t.map(a)), (e.seenHint = !0), (e.tutorial = { done: !0, step: "done", heroUid: null }), (e.newbieGift = !0), e);
}
function ea(e) {
  const t = q(),
    a = Array.isArray(e.heroes)
      ? e.heroes.filter(
          (r) => r && typeof r.uid == "string" && typeof r.defId == "string",
        )
      : t.heroes,
    n = new Set(a.map((r) => r.uid));
  let i = Array.isArray(e.formation) ? e.formation.slice(0, Ve) : t.formation;
  for (; i.length < Ve;) i.push(null);
  const s = new Set();
  i = i.map((r) => (!r || !n.has(r) || s.has(r) ? null : (s.add(r), r)));
  const o = e.v === 1;
  return {
    v: 4,
    lord: normalizeLordState(e).lord,
    lordNamed: normalizeLordState(e).lordNamed,
    gold: Math.max(0, Math.floor(e.gold || 0)),
    gems: Math.max(0, Math.floor(e.gems || 0)),
    heroes: a.map((r) => ({
      uid: r.uid,
      defId: r.defId,
      level: Math.max(1, Math.min(20, Math.floor(r.level || 1))),
      weapon: Math.max(0, Math.min(10, Math.floor(r.weapon || 0))),
      armor: Math.max(0, Math.min(10, Math.floor(r.armor || 0))),
      trinket: Math.max(0, Math.min(10, Math.floor(r.trinket || 0))),
      drill: Math.max(0, Math.min(10, Math.floor(r.drill || 0))),
      extra: Math.max(0, Math.min(12, Math.floor(r.extra || 0))),
    })),
    formation: i,
    stageStars: Object.fromEntries(
      Object.entries(e.stageStars ?? {}).filter(
        ([id, stars]) =>
          /^([1-9]|[12][0-9]|30)$/.test(id) &&
          Number.isInteger(stars) &&
          stars >= 1 &&
          stars <= 3,
      ),
    ),
    clears: e.clears && typeof e.clears == "object" ? e.clears : {},
    pityGold: Math.max(0, Math.floor(o ? 0 : e.pityGold || 0)),
    pityGem: Math.max(0, Math.floor(o ? 0 : e.pityGem || 0)),
    muted: !!e.muted,
    seenHint: !!e.seenHint,
    firstSkillLearned: e.firstSkillLearned === true,
    daily: normalizeDailyProgress(e.daily),
    chests: normalizeChests(e.chests),
    tower: normalizeTower(e.tower),
    settings: normalizeSettings(e.settings),
    tutorial: normalizeTutorial(e),
    newbieGift: e.newbieGift === true,
    inviteGift: e.inviteGift === true,
    inviteClaims: Math.max(0, Math.min(99, Math.floor(e.inviteClaims || 0))),
    dboss: normalizeDboss(e.dboss),
    ach: normalizeAch(e.ach),
    stats: normalizeStats(e.stats),
    lang: normalizeLang(e.lang),
  };
}
function ta() {
  try {
    const e = localStorage.getItem(pt);
    if (!e) return q();
    const t = JSON.parse(e);
    if (!t || (t.v !== 1 && t.v !== 2 && t.v !== 3 && t.v !== 4)) return q();
    const a = ea(t);
    return (t.v !== 4 && vt(a), a);
  } catch {
    return q();
  }
}
function vt(e, resetDaily = false) {
  try {
    if (!resetDaily) mergePersistedDaily(e, readStoredGameSave());
    const value = JSON.stringify(e);
    localStorage.setItem(pt, value);
    return localStorage.getItem(pt) === value;
  } catch {
    return false;
  }
}
function Le(e) {
  let t = 0;
  for (const [a, n] of Object.entries(e.clears))
    n > 0 && (t = Math.max(t, Number(a)));
  return t;
}
function $e(e, t) {
  return t === 1 || Le(e) >= t - 1;
}
let D = null,
  je = !1;
function yt(e) {
  je = e;
  Sound.setMuted(e);
}
function ze() {
  Sound.unlock();
}
function E(e, t, a, n = 0.04, i = 0) {
  if (je || !D) return;
  const s = D.currentTime,
    o = D.createOscillator(),
    r = D.createGain();
  ((o.type = a),
    o.frequency.setValueAtTime(e, s),
    i && o.frequency.exponentialRampToValueAtTime(Math.max(40, e + i), s + t),
    r.gain.setValueAtTime(n, s),
    r.gain.exponentialRampToValueAtTime(1e-4, s + t),
    o.connect(r),
    r.connect(D.destination),
    o.start(s),
    o.stop(s + t + 0.02));
}
const F = {
  click() {
    E(420, 0.05, "square", 0.03);
  },
  hit() {
    E(180, 0.07, "sawtooth", 0.035, -80);
  },
  skill() {
    (E(520, 0.12, "triangle", 0.05, 180), E(780, 0.16, "sine", 0.03, 40));
  },
  heal() {
    E(660, 0.12, "sine", 0.04, 120);
  },
  win() {
    (E(523, 0.12, "triangle", 0.05),
      setTimeout(() => E(659, 0.12, "triangle", 0.05), 110),
      setTimeout(() => E(784, 0.2, "triangle", 0.05), 220));
  },
  lose() {
    (E(392, 0.16, "sawtooth", 0.04, -80),
      setTimeout(() => E(262, 0.22, "triangle", 0.04, -40), 140));
  },
  recruit() {
    (E(880, 0.08, "sine", 0.04),
      setTimeout(() => E(1175, 0.12, "sine", 0.04), 90));
  },
};
async function aa() {
  const e = document.documentElement;
  try {
    document.fullscreenElement == null &&
      (e.requestFullscreen
        ? await e.requestFullscreen()
        : e.webkitRequestFullscreen && (await e.webkitRequestFullscreen()));
  } catch {}
  const t = screen.orientation;
  if (typeof t?.lock != "function") return !1;
  for (const a of ["landscape", "landscape-primary"])
    try {
      return (await t.lock(a), !0);
    } catch {}
  return !1;
}
function na() {
  if (document.getElementById("rotate-gate")) return;
  const e = document.createElement("div");
  ((e.id = "rotate-gate"),
    (e.className = "rotate-gate"),
    (e.innerHTML = `
    <div class="rotate-card">
      <div class="rotate-phone" aria-hidden="true"><span></span></div>
      <h2>请把手机横过来</h2>
      <p>苍岚军纪按横屏铺开战场。转成横向后即可继续。若系统允许，下面的按钮会尝试锁定横屏。</p>
      <button type="button" id="lock-landscape">锁定横屏</button>
      <p class="rotate-note" id="rotate-note"></p>
    </div>`),
    document.body.appendChild(e));
  const t = e.querySelector("#lock-landscape"),
    a = e.querySelector("#rotate-note");
  t?.addEventListener("click", () => {
    (async () => {
      const n = await aa(),
        i = window.matchMedia("(orientation: portrait)").matches;
      !n &&
        i &&
        a &&
        (a.textContent = "这部手机不能代为旋转，请亲手把手机转成横向。");
    })();
  });
}
const kt = {
    field: {
      skyTop: "#6ea6d8",
      skyMid: "#b7d4ea",
      skyHor: "#f6d7a8",
      sun: "#ffe7b5",
      mountain: "#8b9aab",
      mountain2: "#66788c",
      tree: "#2d5a34",
      tree2: "#1d3e24",
      ground: "#4e7a38",
      ground2: "#3c622c",
      path: "#c6a56e",
      grass: "#2a5224",
      cloud: "rgba(255,255,255,0.78)",
    },
    forest: {
      skyTop: "#5d7384",
      skyMid: "#a3b5a6",
      skyHor: "#d7e0d2",
      sun: "#e7e6d4",
      mountain: "#6a767e",
      mountain2: "#4e5a62",
      tree: "#1c3824",
      tree2: "#102216",
      ground: "#3c5a38",
      ground2: "#2c442c",
      path: "#8d7b58",
      grass: "#1e3a22",
      cloud: "rgba(236,240,236,0.55)",
    },
    canyon: {
      skyTop: "#c45d4a",
      skyMid: "#e89268",
      skyHor: "#f6c98a",
      sun: "#fff1c8",
      mountain: "#8d5344",
      mountain2: "#6a3a32",
      tree: "#4a2e24",
      tree2: "#2e1c16",
      ground: "#a15d3c",
      ground2: "#7c432c",
      path: "#d2a074",
      grass: "#6a4028",
      cloud: "rgba(255,236,214,0.45)",
    },
    storm: {
      skyTop: "#1b2433",
      skyMid: "#3c4c62",
      skyHor: "#748294",
      sun: "#c5d0dc",
      mountain: "#2c3644",
      mountain2: "#1a222c",
      tree: "#15201c",
      tree2: "#0c1412",
      ground: "#314038",
      ground2: "#24302c",
      path: "#5c5648",
      grass: "#1a2820",
      cloud: "rgba(190,200,210,0.28)",
    },
  },
  Ye = new Map();
function ia(e, t, a, n, i, s) {
  ((e.fillStyle = s),
    e.fillRect(t - 1.4 * n, a - 6 * n, 2.8 * n, 8 * n),
    (e.fillStyle = i));
  for (let o = 0; o < 3; o++)
    (e.beginPath(),
      e.moveTo(t, a - (28 - o * 7) * n),
      e.lineTo(t + (11 - o) * n, a - (12 - o * 6) * n),
      e.lineTo(t - (11 - o) * n, a - (12 - o * 6) * n),
      e.closePath(),
      e.fill());
}
function sa(e, t, a, n, i) {
  const s = e.createLinearGradient(0, 0, 0, a);
  (s.addColorStop(0, n.skyTop),
    s.addColorStop(0.42, n.skyMid),
    s.addColorStop(0.58, n.skyHor),
    s.addColorStop(0.72, n.ground),
    s.addColorStop(1, n.ground2),
    (e.fillStyle = s),
    e.fillRect(0, 0, t, a));
  const o = a * 0.28,
    r = t * (i === "storm" ? 0.78 : 0.72),
    l = e.createRadialGradient(r, o, 8, r, o, t * 0.28);
  (l.addColorStop(0, n.sun),
    l.addColorStop(1, "rgba(255,255,255,0)"),
    (e.fillStyle = l),
    e.beginPath(),
    e.arc(r, o, t * 0.28, 0, Math.PI * 2),
    e.fill(),
    (e.fillStyle = n.sun),
    e.beginPath(),
    e.arc(r, o, Math.max(10, t * 0.035), 0, Math.PI * 2),
    e.fill());
  const d = a * 0.56;
  ((e.fillStyle = n.mountain2), e.beginPath(), e.moveTo(0, d));
  const h = 7;
  for (let b = 0; b <= h; b++) {
    const v = (t / h) * b,
      M = d - a * (0.08 + ((b * 37) % 5) * 0.018);
    e.lineTo(v, b % 2 === 0 ? M : d - a * 0.03);
  }
  (e.lineTo(t, d + 8),
    e.lineTo(0, d + 8),
    e.fill(),
    (e.fillStyle = n.mountain),
    e.beginPath(),
    e.moveTo(0, d + 4));
  for (let b = 0; b <= 9; b++) {
    const v = (t / 9) * b,
      M = d - a * (0.045 + ((b * 19) % 4) * 0.012);
    (e.lineTo(v + t * 0.03, M), e.lineTo(v + t * 0.08, d - a * 0.01));
  }
  if (
    (e.lineTo(t, d + 20),
    e.lineTo(0, d + 20),
    e.fill(),
    i === "field" &&
      ((e.fillStyle = "rgba(255,255,255,0.55)"),
      e.beginPath(),
      e.moveTo(t * 0.62, d - a * 0.09),
      e.lineTo(t * 0.7, d - a * 0.02),
      e.lineTo(t * 0.6, d - a * 0.03),
      e.fill()),
    i === "storm" || i === "canyon")
  ) {
    const b = i === "storm" ? "#141c28" : "#5a342c",
      v = d + a * 0.02,
      M = t * 0.74,
      y = Math.max(0.8, t / 420);
    ((e.fillStyle = b), e.fillRect(M, v - 26 * y, 40 * y, 26 * y));
    for (let z = 0; z < 4; z++)
      e.fillRect(M + z * 10 * y, v - 34 * y, 6 * y, 10 * y);
    (e.fillRect(M + 26 * y, v - 46 * y, 16 * y, 46 * y),
      e.fillRect(M + 26 * y, v - 54 * y, 6 * y, 10 * y),
      e.fillRect(M + 36 * y, v - 54 * y, 6 * y, 10 * y),
      (e.fillStyle = "#1a120e"),
      e.beginPath(),
      e.arc(M + 16 * y, v - 6 * y, 5 * y, Math.PI, 0),
      e.fill(),
      e.fillRect(M + 11 * y, v - 6 * y, 10 * y, 6 * y));
  }
  const f = d + a * 0.045;
  for (let b = 0; b < 14; b++) {
    const v = ((b * 97) % t) + ((b % 3) - 1) * 8,
      M = 0.7 + (b % 4) * 0.16;
    ia(e, v, f, M, b % 2 ? n.tree : n.tree2, "#1a120c");
  }
  const u = a * 0.64;
  ((e.fillStyle = n.path),
    (e.globalAlpha = 0.55),
    e.beginPath(),
    e.ellipse(t * 0.5, u + a * 0.08, t * 0.46, a * 0.08, 0, 0, Math.PI * 2),
    e.fill(),
    (e.globalAlpha = 1),
    (e.fillStyle = n.grass));
  for (let b = 0; b < 70; b++) {
    const v = (b * 53) % t,
      M = u + ((b * 29) % Math.max(8, a * 0.28));
    e.fillRect(v, M, 1.4, 5 + (b % 4));
  }
  const w = e.createLinearGradient(0, a * 0.8, 0, a);
  (w.addColorStop(0, "rgba(0,0,0,0)"),
    w.addColorStop(1, "rgba(0,0,0,0.28)"),
    (e.fillStyle = w),
    e.fillRect(0, a * 0.75, t, a * 0.25));
}
function wt(e, t, a, n, i) {
  const s = kt[n],
    o = `${n}:${Math.round(t)}x${Math.round(a)}`;
  let r = Ye.get(o);
  if (!r && t > 2 && a > 2) {
    ((r = document.createElement("canvas")),
      (r.width = Math.round(t)),
      (r.height = Math.round(a)));
    const l = r.getContext("2d");
    (l && sa(l, r.width, r.height, s, n), Ye.set(o, r));
  }
  (r
    ? e.drawImage(r, 0, 0, t, a)
    : ((e.fillStyle = s.skyTop), e.fillRect(0, 0, t, a)),
    (e.fillStyle = s.cloud));
  for (let l = 0; l < 4; l++) {
    const d = 8 + l * 3,
      h = ((i * d + l * 180) % (t + 160)) - 80,
      f = a * (0.08 + l * 0.06),
      u = 0.7 + (l % 3) * 0.25;
    (e.beginPath(),
      e.ellipse(h, f, 28 * u, 11 * u, 0, 0, Math.PI * 2),
      e.ellipse(h + 18 * u, f - 4 * u, 18 * u, 12 * u, 0, 0, Math.PI * 2),
      e.ellipse(h - 16 * u, f + 2 * u, 16 * u, 9 * u, 0, 0, Math.PI * 2),
      e.fill());
  }
  if (n !== "storm") {
    ((e.strokeStyle = "rgba(40,40,40,0.45)"), (e.lineWidth = 1));
    for (let l = 0; l < 3; l++) {
      const d = ((i * 18 + l * 140) % (t + 40)) - 20,
        h = a * 0.16 + l * 8;
      (e.beginPath(),
        e.moveTo(d, h),
        e.quadraticCurveTo(d + 5, h - 3, d + 9, h),
        e.moveTo(d + 9, h),
        e.quadraticCurveTo(d + 14, h - 3, d + 18, h),
        e.stroke());
    }
  } else
    Math.sin(i * 0.8) > 0.92 &&
      ((e.fillStyle = "rgba(255,255,255,0.18)"), e.fillRect(0, 0, t, a));
}
function oa(e, t, a, n, i) {
  const s = kt[n];
  ((e.strokeStyle = s.grass), (e.lineWidth = 1.4), (e.lineCap = "round"));
  for (let o = 0; o < 18; o++) {
    const r = (o * 67) % Math.max(1, t),
      l = a - 8 - (o % 4) * 3,
      d = Math.sin(i * 2 + o) * 2;
    (e.beginPath(),
      e.moveTo(r, l + 8),
      e.quadraticCurveTo(r + d, l + 3, r + d * 1.4, l),
      e.stroke());
  }
}
function Ke(e, t, a, n, i, s = 1) {
  (e.save(),
    e.translate(t, a),
    (e.strokeStyle = "#3a2a1c"),
    (e.lineWidth = 2),
    e.beginPath(),
    e.moveTo(0, 0),
    e.lineTo(0, 28),
    e.stroke());
  const o = Math.sin(i * 4) * 3;
  ((e.fillStyle = n),
    e.beginPath(),
    e.moveTo(0, 1),
    e.quadraticCurveTo(10 * s, 4 + o, 18 * s, 2),
    e.quadraticCurveTo(12 * s, 10, 18 * s, 14 + o * 0.4),
    e.quadraticCurveTo(8 * s, 12, 0, 14),
    e.closePath(),
    e.fill(),
    (e.strokeStyle = "rgba(0,0,0,0.35)"),
    (e.lineWidth = 1),
    e.stroke(),
    e.restore());
}
function ge(e, t, a, n, i = 3) {
  const s = Math.min(2, window.devicePixelRatio || 1),
    o = e.clientWidth || Number(e.dataset.w) || 64,
    r = e.clientHeight || Number(e.dataset.h) || 80;
  ((e.width = Math.max(1, Math.round(o * s))),
    (e.height = Math.max(1, Math.round(r * s))));
  const l = e.getContext("2d");
  if (!l) return;
  l.setTransform(s, 0, 0, s, 0, 0);
  drawPortraitBackdrop(l, o, r, t, a, n, i);
  const h = re(t),
    forward = t === "cavalry" || t === "barbarian" || t === "crossbow",
    left = h ? 24 : 16,
    right = h ? (forward ? 39 : 26) : forward ? 32 : 23,
    f = Math.min(
      (r * 0.88) / (h ? 51 : t === "priest" ? 55 : 47),
      (o * 0.91) / (left + right),
    );
  (l.save(),
    l.translate(o * 0.5 + (left - right) * f * 0.5, r * 0.94),
    l.scale(f, f),
    ke.draw(l, {
      troop: t,
      style: a,
      heroId: n,
      hero: !0,
      stars: i,
      pose: { anim: "idle", t: 0.2, time: 1.4 },
    }),
    l.restore());
  drawPortraitFrame(l, o, r, t, n, i);
}
function m(e, t, a, n, i = {}) {
  return {
    name: e,
    troop: t,
    slot: a,
    level: n,
    stars: n <= 1 ? 1 : n <= 2 ? 2 : n <= 6 ? 3 : 4,
    skill: Lt[t],
    ai: !0,
    ...i,
  };
}
const Mt = [
  {
    id: 1,
    name: "暮色农庄",
    desc: "流寇占了麦田边的农舍，盾和弓都还不利索。",
    theme: "field",
    gold: 180,
    gems: 12,
    replayGold: 70,
    replayGems: 3,
    enemies: [
      m("灰帽", "infantry", 0, 1, { ai: !1 }),
      m("短羽", "archer", 4, 1, { ai: !1 }),
    ],
  },
  {
    id: 2,
    name: "松木隘口",
    desc: "林道狭窄，冷箭从松枝后面钻出来。",
    theme: "forest",
    gold: 210,
    gems: 14,
    replayGold: 80,
    replayGems: 3,
    enemies: [
      m("隘口矛手", "infantry", 0, 1, { ai: !1 }),
      m("隘口矛手", "infantry", 1, 2, { ai: !1 }),
      m("林间射手", "archer", 4, 2, { ai: !1 }),
    ],
  },
  {
    id: 3,
    name: "白滩哨所",
    desc: "河滩上的佣兵拒不让路，弩机已经上弦。",
    theme: "field",
    gold: 240,
    gems: 16,
    replayGold: 90,
    replayGems: 4,
    enemies: [
      m("滩头步卒", "infantry", 0, 2, { ai: !1 }),
      m("哨所弩手", "crossbow", 3, 2, { ai: !1 }),
      m("白滩弓手", "archer", 4, 2, { ai: !1 }),
    ],
  },
  {
    id: 4,
    name: "破门寨",
    desc: "血旗督军把寨门卸下来，钉成了一面会走路的墙。",
    theme: "forest",
    gold: 300,
    gems: 22,
    replayGold: 110,
    replayGems: 5,
    enemies: [
      m("寨门蛮兵", "barbarian", 0, 2),
      m("血旗督军", "infantry", 1, 3, { stars: 3, boss: !0, skill: "stun" }),
      m("寨墙弓手", "archer", 4, 2),
    ],
  },
  {
    id: 5,
    name: "鸦鸣谷",
    desc: "峡谷里先听见马蹄，再听见鸦叫。",
    theme: "canyon",
    gold: 320,
    gems: 20,
    replayGold: 120,
    replayGems: 5,
    enemies: [
      m("谷地枪骑", "cavalry", 0, 3),
      m("谷地步卒", "infantry", 1, 3),
      m("崖上骑射", "horseArcher", 4, 3),
      m("鸦羽弓手", "archer", 3, 3),
    ],
  },
  {
    id: 6,
    name: "赤岸渡",
    desc: "渡口被两排弩封死，后面还有人在唱祷词。",
    theme: "canyon",
    gold: 360,
    gems: 24,
    replayGold: 130,
    replayGems: 5,
    enemies: [
      m("渡口盾兵", "infantry", 0, 4),
      m("赤岸斧手", "barbarian", 1, 4),
      m("左弩", "crossbow", 3, 4),
      m("渡口祭司", "priest", 4, 4),
      m("右弩", "crossbow", 5, 4),
    ],
  },
  {
    id: 7,
    name: "风蚀荒原",
    desc: "沙梁后面全是骑射，靠近了才发现还有斧头。",
    theme: "canyon",
    gold: 400,
    gems: 26,
    replayGold: 140,
    replayGems: 6,
    enemies: [
      m("荒原枪骑", "cavalry", 0, 5),
      m("沙暴斧众", "barbarian", 1, 5),
      m("左翼骑射", "horseArcher", 3, 5),
      m("梁上弓手", "archer", 4, 5),
      m("右翼骑射", "horseArcher", 5, 5),
    ],
  },
  {
    id: 8,
    name: "铁棘堡",
    desc: "裂石蛮王守着堡门，铁棘扎进了每一面盾。",
    theme: "storm",
    gold: 460,
    gems: 32,
    replayGold: 160,
    replayGems: 6,
    enemies: [
      m("棘堡步卒", "infantry", 0, 5),
      m("裂石蛮王", "barbarian", 1, 6, { stars: 4, boss: !0, skill: "stomp" }),
      m("堡门枪骑", "cavalry", 2, 5),
      m("棘堡弩手", "crossbow", 3, 5),
      m("堡中祭司", "priest", 4, 5),
      m("棘堡弓手", "archer", 5, 5),
    ],
  },
  {
    id: 9,
    name: "圣泉废墟",
    desc: "礼拜堂塌了，唱诵声却还在两排长矛后面。",
    theme: "forest",
    gold: 480,
    gems: 30,
    replayGold: 170,
    replayGems: 6,
    enemies: [
      m("废墟守卫", "infantry", 0, 6),
      m("废墟守卫", "infantry", 1, 6),
      m("泉边枪骑", "cavalry", 2, 6),
      m("残弩", "crossbow", 3, 6),
      m("左唱诵", "priest", 4, 6),
      m("右唱诵", "priest", 5, 6),
    ],
  },
  {
    id: 10,
    name: "黑云岭",
    desc: "岭上压着黑云，重甲和长枪排到了坡底。",
    theme: "storm",
    gold: 520,
    gems: 34,
    replayGold: 180,
    replayGems: 7,
    enemies: [
      m("岭前枪骑", "cavalry", 0, 7),
      m("岭前枪骑", "cavalry", 1, 7),
      m("黑云步卒", "infantry", 2, 6),
      m("岭上弩手", "crossbow", 3, 7),
      m("岭上骑射", "horseArcher", 4, 7),
      m("黑云斧众", "barbarian", 5, 6),
    ],
  },
  {
    id: 11,
    name: "霜喉营地",
    desc: "草原盟约与蛮族把营火连成了一条线。",
    theme: "canyon",
    gold: 560,
    gems: 36,
    replayGold: 190,
    replayGems: 7,
    enemies: [
      m("霜喉斧众", "barbarian", 0, 7),
      m("霜喉斧众", "barbarian", 1, 7),
      m("营门步卒", "infantry", 2, 7),
      m("左弦", "horseArcher", 3, 7),
      m("右弦", "horseArcher", 4, 7),
      m("营火祭司", "priest", 5, 7),
    ],
  },
  {
    id: 12,
    name: "王城裂门",
    desc: "黑鹫摄政关上了最后的城门。门后就是王旗。",
    theme: "storm",
    gold: 700,
    gems: 50,
    replayGold: 240,
    replayGems: 10,
    enemies: [
      m("城门步卒", "infantry", 0, 8),
      m("黑鹫摄政", "cavalry", 1, 8, { stars: 5, boss: !0, skill: "charge" }),
      m("裂门蛮卫", "barbarian", 2, 8),
      m("城头弩手", "crossbow", 3, 8),
      m("宫中祭司", "priest", 4, 8),
      m("城头骑射", "horseArcher", 5, 8),
    ],
  },
];
function fe(e) {
  if (e >= ARENA_ID_BASE) return ArenaUI.formationStage();
  if (e >= DBOSS_ID_BASE) return currentDailyBoss(ACTIVE_APP.save);
  if (e > TOWER_ID_BASE) return towerStage(e - TOWER_ID_BASE);
  const t = Mt.find((a) => a.id === e);
  if (!t) throw new Error("未知关卡 " + e);
  return t;
}
function ra(e, t) {
  const a = (t % 3) * 0.05;
  return {
    ...e,
    cloth: Be(e.cloth, "#000000", a),
    cloth2: Be(e.cloth2, "#000000", a * 0.6),
    cape: void 0,
    plume: void 0,
    female: !!e.female && t % 3 === 1,
    beard: !e.female && t % 2 === 0,
  };
}
function Ce(e, t = !1) {
  if (t)
    return {
      skin: "#c98962",
      hair: "#1a1a1a",
      cloth: "#3a1218",
      cloth2: "#1a0c10",
      metal: "#8d929c",
      leather: "#2a2118",
      trim: "#e0b34a",
      plume: "#d32222",
      cape: "#6e1420",
      emblem: "wolf",
      beard: e !== "priest",
      female: !1,
      mount: "#2a2422",
      wood: "#4a3424",
    };
  const a =
    e === "priest"
      ? "cross"
      : e === "barbarian"
        ? "axe"
        : e === "horseArcher"
          ? "fox"
          : "wolf";
  return {
    skin: "#d39a72",
    hair: "#2a1c14",
    cloth: O("#9a2a32", e === "archer" ? 0.9 : 1),
    cloth2: "#4a151c",
    metal: "#6e7682",
    leather: "#3a2a22",
    trim: "#c9a15a",
    plume: e === "cavalry" ? "#e8e2d4" : void 0,
    emblem: a,
    beard: e === "infantry" || e === "barbarian",
    female: e === "priest",
    mount: e === "horseArcher" ? "#6a4a32" : "#3d3028",
    wood: "#5c4030",
  };
}
function la(e, t, a) {
  if (t + 1 >= a) return 5;
  let n = Math.random();
  for (let i = 0; i < e.length; i++) if (((n -= e[i]), n <= 0)) return i + 1;
  return 1;
}
function da(e, t) {
  if ((t === "gold" && e.gold < pe) || (t === "gems" && e.gems < be))
    return "poor";
  t === "gold" ? (e.gold -= pe) : (e.gems -= be);
  const a = t === "gold" ? e.pityGold : e.pityGem,
    s = la(t === "gold" ? Vt : Xt, a, t === "gold" ? ft : ct);
  s === 5
    ? t === "gold"
      ? (e.pityGold = 0)
      : (e.pityGem = 0)
    : t === "gold"
      ? (e.pityGold += 1)
      : (e.pityGem += 1);
  const o = G.filter((d) => d.stars === s),
    r = o[Math.floor(Math.random() * o.length)],
    l = e.heroes.find((d) => d.defId === r.id);
  if (l) {
    const d = qt(s);
    e.gold += d;
    const h = s >= 3 && l.level < x;
    return (
      h && (l.level += 1),
      { def: r, duplicate: !0, goldGain: d, leveled: h }
    );
  }
  return (
    e.heroes.push({
      uid: rt(),
      defId: r.id,
      level: 1,
      weapon: 0,
      armor: 0,
      trinket: 0,
      drill: 0,
      extra: 0,
    }),
    { def: r, duplicate: !1, goldGain: 0, leveled: !1 }
  );
}
function ha(e, t) {
  return t.level >= x || e.gold < Ie(t.level)
    ? !1
    : ((e.gold -= Ie(t.level)), (t.level += 1), !0);
}
function fa(e, t, a) {
  return t[a] >= ht || e.gold < Ae(t[a])
    ? !1
    : ((e.gold -= Ae(t[a])), (t[a] += 1), !0);
}
function $t(e, t) {
  return e.gold < t.gold || e.gems < t.gems
    ? !1
    : ((e.gold -= t.gold), (e.gems -= t.gems), !0);
}
function ca(e, t) {
  const a = We(t.defId),
    n = W[a.troop].soldiers,
    i = ut(t.extra, n, we(a.stars));
  return !i || !$t(e, i) ? !1 : ((t.extra += 1), !0);
}
function ua(e, t) {
  const a = mt(t.drill);
  return !a || !$t(e, a) ? !1 : ((t.drill += 1), !0);
}
function ma(e, t) {
  const a = String(t.id),
    n = e.clears[a] || 0,
    i = n === 0,
    s = i ? t.gold : t.replayGold,
    o = i ? t.gems : t.replayGems;
  return (
    (e.gold += s),
    (e.gems += o),
    (e.clears[a] = n + 1),
    { gold: s, gems: o, first: i }
  );
}
let St = null;
function Je(e) {
  St = e;
}
function se(e) {
  St?.(e);
}
function ve(e, t) {
  return e.squads.filter((a) => a.side === t && a.alive);
}
function te(e, t) {
  return e.squads.find((a) => a.id === t);
}
function Fe(e) {
  if (e.hp <= 0) {
    ((e.hp = 0), e.heroAlive && e.corpse.push({ member: 0, t: 0 }));
    for (let s = 1; s <= e.soldiersAlive; s++)
      e.corpse.push({ member: s, t: 0 });
    ((e.heroAlive = !1),
      (e.soldiersAlive = 0),
      (e.alive = !1),
      (e.swing = null),
      (e.dash = null));
    return;
  }
  ((e.alive = !0), (e.heroAlive = !0));
  const t = e.maxHp * 0.38;
  if (e.hp <= t) {
    for (let s = e.soldiersAlive; s >= 1; s--)
      e.corpse.push({ member: s, t: 0 });
    e.soldiersAlive = 0;
    return;
  }
  const a = e.maxHp - t,
    n = (e.hp - t) / a,
    i = A(Math.ceil(n * e.soldierMax - 1e-6), 0, e.soldierMax);
  if (i < e.soldiersAlive)
    for (let s = e.soldiersAlive; s > i; s--)
      e.corpse.push({ member: s, t: 0 });
  e.soldiersAlive = i;
}
let activeBattleRandom = null;
function battleRandom() {
  return activeBattleRandom ? activeBattleRandom() : Math.random();
}
function weeklySeed(date = new Date()) {
  const monday = new Date(date);
  monday.setUTCHours(0, 0, 0, 0);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}
function validWeeklySeed(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && weeklySeed(date) === value;
}
function weeklyBattle(key, preset, muted) {
  const save = q();
  const brooke = {
    uid: "weekly-brook",
    defId: "brook",
    level: 2,
    weapon: 0,
    armor: 0,
    trinket: 0,
    drill: 0,
    extra: 0,
  };
  save.heroes.push(brooke);
  save.heroes.forEach((hero) => {
    hero.level = 2;
  });
  save.muted = muted;
  save.seenHint = true;
  if (preset === "cover") {
    save.formation[5] = save.formation[3];
    save.formation[3] = brooke.uid;
  } else {
    save.formation[5] = brooke.uid;
  }
  const base = fe(5);
  const date = new Date(key + "T00:00:00Z");
  const week = Math.floor(date.getTime() / 604800000);
  const offset = ((week % 3) + 3) % 3;
  const enemies = WEEKLY_CANYON_ENEMIES.map((enemy, index) => ({
    ...enemy,
    level: enemy.level + Number(index === offset),
  }));
  return {
    key,
    preset,
    save,
    timeLimit: 90,
    stage: { ...base, name: "每周残局 · " + base.name, enemies },
  };
}
function weeklyRandom(key) {
  let value = 2166136261;
  for (const char of key)
    value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let mixed = Math.imul(value ^ (value >>> 15), value | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
function withinBattleRandom(random, action) {
  const previous = activeBattleRandom;
  activeBattleRandom = random;
  try {
    return action();
  } finally {
    activeBattleRandom = previous;
  }
}
function battleReport(battle, duration, casts) {
  const squads = battle.squads.filter((squad) => squad.side === "player");
  const heroes = squads.filter((squad) => squad.heroAlive).length;
  const soldiers = squads.reduce(
    (total, squad) => total + squad.soldiersAlive,
    0,
  );
  const totalSoldiers = squads.reduce(
    (total, squad) => total + squad.soldierMax,
    0,
  );
  const stars =
    battle.result === "win"
      ? 1 +
        Number(heroes === squads.length) +
        Number(heroes === squads.length && soldiers * 2 >= totalSoldiers)
      : 0;
  return {
    heroes,
    totalHeroes: squads.length,
    soldiers,
    totalSoldiers,
    seconds: Math.round(duration * 10) / 10,
    stars,
    casts: [...casts.values()],
  };
}
function weeklyBest(key, report) {
  try {
    const storageKey = "canglan-weekly:" + key;
    const prior = JSON.parse(localStorage.getItem(storageKey));
    if (!report) return prior;
    const fields = ["stars", "heroes", "soldiers"];
    const different = prior
      ? fields.find((field) => report[field] !== prior[field])
      : null;
    if (
      prior &&
      (different
        ? report[different] <= prior[different]
        : report.seconds >= prior.seconds)
    )
      return prior;
    localStorage.setItem(storageKey, JSON.stringify(report));
    return report;
  } catch {
    return report ?? null;
  }
}
function showBattleReport(report) {
  if (!report) return "";
  const casts =
    report.casts.map((cast) => `${P(cast.name)} ×${cast.count}`).join(" · ") ||
    "本场没有主动释放技能";
  return `<div class="battle-report">
    <span class="lord-tag">领主 ${P(displayLord(ACTIVE_APP && ACTIVE_APP.save))}</span><span>英雄 ${report.heroes}/${report.totalHeroes}</span><span>士兵 ${report.soldiers}/${report.totalSoldiers}</span><span>用时 ${report.seconds.toFixed(1)} 秒</span>
    <small>${casts}</small>
  </div>`;
}
function showBattleStars(stars) {
  return `<span class="battle-stars" aria-label="${stars} 星">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</span>`;
}
function shareWeeklyReport(challenge, report, button) {
  const preset = challenge.preset === "cover" ? "弩手近阵" : "弩手远阵";
  const stars = report.stars ? `${report.stars} 星通关` : "未攻下";
  let message = `《苍岚军纪》领主${displayLord(ACTIVE_APP && ACTIVE_APP.save)} · 每周残局 · ${challenge.key}\n${preset}｜${stars}｜英雄 ${report.heroes}/${report.totalHeroes}｜士兵 ${report.soldiers}/${report.totalSoldiers}｜${report.seconds.toFixed(1)} 秒`;
  if (/^https?:$/.test(location.protocol)) {
    const link = new URL(location.pathname, location.origin);
    link.searchParams.set("challenge", challenge.key);
    message += "\n" + link.href;
  }
  const showCopyText = () => {
    const modal = button.closest(".modal");
    let field = modal.querySelector(".report-copy-text");
    if (!field) {
      field = document.createElement("textarea");
      field.className = "report-copy-text";
      field.readOnly = true;
      field.setAttribute("aria-label", "可复制的残局战报");
      modal.appendChild(field);
    }
    field.value = message;
    field.focus();
    field.select();
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(message).then(() => {
      button.textContent = "已复制";
    }, showCopyText);
  } else showCopyText();
}
function weeklyView(key) {
  const best = weeklyBest(key);
  const enemyNames = weeklyBattle(key, "cover", true)
    .stage.enemies.map((enemy) => `${P(enemy.name)} Lv.${enemy.level}`)
    .join(" · ");
  return `<section class="weekly-screen">
    <header class="section-head"><h2>每周残局</h2><p>${P(key)} 起 · 鸦鸣谷</p></header>
    <div class="weekly-card">
      <h3>用固定军队攻下鸦鸣谷</h3>
      <p>本周敌军 ${enemyNames}</p>
      <p>双方使用固定阵容。选布鲁克的阵位，在 90 秒内攻下鸦鸣谷。挑战成绩独立记录。</p>
      ${best ? `<p>本地最佳 ${showBattleStars(best.stars)} · ${best.seconds.toFixed(1)} 秒 · ${best.soldiers} 名士兵存活</p>` : ""}
      <div class="row-btns">
        <button type="button" class="btn seal" data-action="weekly-start" data-id="cover">出战 · 弩手近阵</button>
        <button type="button" class="btn gold" data-action="weekly-start" data-id="wide">出战 · 弩手远阵</button>
        <button type="button" class="btn ghost" data-action="go-menu">返回首页</button>
      </div>
    </div>
  </section>`;
}
function oe(e, t, a, n, i = 1) {
  const s = {
    x: t.x + (battleRandom() * 22 - 11),
    lane: t.lane,
    text: a,
    color: n,
    life: 0.8,
    age: 0,
    scale: i,
  };
  (e.texts.push(s),
    e.texts.length > qe && e.texts.splice(0, e.texts.length - qe));
}
const pa = 48,
  ba = 32,
  qe = 20,
  Re = [],
  Ge = [];
function T(e, t) {
  const a = Re.pop() ?? { type: "spark", x: 0, lane: 0, age: 0, life: 0.2 };
  if (
    ((a.type = t.type),
    (a.x = t.x),
    (a.lane = t.lane),
    (a.age = 0),
    (a.life = t.life),
    (a.color = t.color),
    (a.rot = t.rot),
    (a.scale = t.scale),
    e.fx.push(a),
    e.fx.length > pa)
  ) {
    const n = e.fx.shift();
    n && Re.push(n);
  }
}
function U(e, t, a, n) {
  let i = e.atk * a * (0.9 + battleRandom() * 0.2);
  n.advantage !== !1 && e.advantage.includes(t.troop) && (i *= 1.22);
  const s = battleRandom() < (n.critChance ?? 0.12);
  return (
    s && (i *= 1.55),
    (i = xt(i, t.def)),
    t.poly > 0 && (i *= 1.12),
    { amount: i, crit: s }
  );
}
function Y(e, t, a, n, i, s = !1) {
  if (!a.alive || n <= 0) return;
  const o = a.alive,
    r = a.soldiersAlive;
  ((a.hurt = (a.hurt ?? 0) + Math.min(n, Math.max(0, a.hp))), (a.hp -= n), (a.flash = 0.1));
  const l = t ? Math.sign(a.x - t.x) || 1 : a.side === "player" ? -1 : 1;
  ((a.knock = l * (i ? 18 : 10)), Fe(a));
  const d = String(Math.max(1, Math.round(n)));
  (oe(e, a, d, i ? "#ffe14a" : "#fffaf2", i ? 1.7 : 1),
    i && oe(e, a, "暴击", "#ffb020", 0.9),
    T(e, {
      type: "spark",
      x: a.x,
      lane: a.lane,
      life: 0.16,
      rot: battleRandom() * 6,
      scale: i ? 1.3 : 0.85,
    }),
    o && !a.alive
      ? T(e, { type: "dust", x: a.x, lane: a.lane, life: 0.4, scale: 1.1 })
      : r > a.soldiersAlive &&
        T(e, { type: "dust", x: a.x, lane: a.lane, life: 0.28, scale: 0.7 }),
    t && t.alive && !s && (t.morale = Math.min(100, t.morale + 4)),
    (e.shake = Math.min(8, e.shake + (s ? 2.4 : i ? 1.5 : 0.55))),
    se({ type: "hit", skill: s, crit: i, troop: t?.troop, side: a.side }),
    o && !a.alive && se({ type: "die", side: a.side, boss: !!a.boss }));
  battleJuice(e, a, o && !a.alive, i, s);
}
function Ee(e, t) {
  return Math.hypot(e.x - t.x, (e.lane - t.lane) * 86);
}
function me(e, t) {
  const a = t.filter((o) => Math.abs(o.lane - e.lane) < 0.45),
    n = a.length ? a : t;
  let i = null,
    s = 1 / 0;
  for (const o of n) {
    const r = Math.abs(o.x - e.x) + Math.abs(o.lane - e.lane) * 140;
    r < s && ((s = r), (i = o));
  }
  return i;
}
function ga(e) {
  const t = [];
  e.heroAlive && t.push(0);
  for (let a = 1; a <= e.soldiersAlive; a++) t.push(a);
  return t;
}
function va(e) {
  const t = ga(e);
  if (
    !t.length ||
    ((e.nextMember = (e.nextMember + 1) % 20),
    e.heroAlive && e.nextMember % 2 === 0)
  )
    return 0;
  const a = t.filter((n) => n !== 0);
  return a.length ? a[e.nextMember % a.length] : 0;
}
function ie(e, t, a, n, i, s = 0, o = !0) {
  e.preview || se({ type: "shoot", kind: i, side: t.side, troop: t.troop });
  const r = a.x - t.x,
    l = a.lane - t.lane,
    d = i === "bolt" ? 1180 : i === "magic" ? 520 : i === "rain" ? 640 : 680,
    h = i === "bolt" ? 4 : i === "magic" ? 8 : i === "rain" ? 0 : 18,
    f = Ge.pop() ?? {};
  if (
    ((f.id = ++e.seq),
    (f.kind = i),
    (f.x = t.x),
    (f.lane = t.lane),
    (f.sx = t.x + (i === "rain" ? battleRandom() * 36 - 18 : 0)),
    (f.sl = i === "rain" ? a.lane : t.lane),
    (f.tx = a.x),
    (f.tl = a.lane),
    (f.age = 0),
    (f.duration = Math.max(
      i === "bolt" ? 0.1 : 0.16,
      Math.hypot(r, l * 90) / d,
    )),
    (f.delay = s),
    (f.dmg = n.amount),
    (f.crit = n.crit),
    (f.attackerId = t.id),
    (f.targetId = a.id),
    (f.resolved = !1),
    (f.arc = h),
    (f.home = o),
    e.projectiles.push(f),
    e.projectiles.length > ba)
  ) {
    const u = e.projectiles.shift();
    u && Ge.push(u);
  }
}
function ya(e) {
  if (e.result || e.preview) return;
  const t = e.squads.some((n) => n.side === "player" && n.alive),
    a = e.squads.some((n) => n.side === "enemy" && n.alive);
  if (!t || !a) {
    ((e.result = t && !a ? "win" : "lose"), (e.phase = "end"));
    return;
  }
  if (e.time > 120) {
    const n = (i) => {
      const s = e.squads.filter((l) => l.side === i),
        o = s.reduce((l, d) => l + Math.max(0, d.hp), 0),
        r = s.reduce((l, d) => l + d.maxHp, 0) || 1;
      return o / r;
    };
    ((e.result = n("player") >= n("enemy") ? "win" : "lose"),
      (e.phase = "end"));
  }
}
function ye(e, t) {
  const a = te(e, t);
  if (
    !a ||
    !a.alive ||
    !a.heroAlive ||
    a.morale < 100 ||
    a.stun > 0 ||
    a.poly > 0 ||
    e.phase !== "fight"
  )
    return !1;
  const n = a.side === "player" ? "enemy" : "player",
    i = ve(e, n),
    s = ve(e, a.side),
    o = a.skillPower;
  let r = !1;
  if (a.skill === "heal") {
    let l = 0;
    for (const d of s) {
      if (d.hp >= d.maxHp - 1) continue;
      const h = d.maxHp * 0.24 * o;
      ((d.hp = Math.min(d.maxHp, d.hp + h)),
        Fe(d),
        oe(e, d, "+" + Math.round(h), "#8dffb0", 1.1),
        T(e, {
          type: "heal",
          x: d.x,
          lane: d.lane,
          life: 0.7,
          color: "#ffe7a2",
        }),
        l++);
    }
    ((r = l > 0), r && se({ type: "heal" }));
  } else if (a.skill === "arrowRain") {
    if (!i.length) return !1;
    (i.forEach((l, d) => {
      const h = U(a, l, 0.68 * o, { advantage: !1, critChance: 0.08 });
      (ie(e, a, l, h, "rain", d * 0.04, !1),
        ie(e, a, l, { amount: 0, crit: !1 }, "rain", d * 0.04 + 0.07, !1),
        ie(e, a, l, { amount: 0, crit: !1 }, "rain", d * 0.04 + 0.13, !1));
    }),
      T(e, {
        type: "shock",
        x: a.x,
        lane: a.lane,
        life: 0.35,
        scale: 0.6,
        color: "#d7ecff",
      }),
      (r = !0));
  } else if (a.skill === "lightning") {
    const l = i.slice().sort((h, f) => f.hp - h.hp)[0];
    if (!l) return !1;
    const d = U(a, l, 2.45 * o, { advantage: !1, critChance: 0.2 });
    (Y(e, a, l, d.amount, d.crit, !0),
      T(e, { type: "lightning", x: l.x, lane: l.lane, life: 0.45, scale: 1 }));
    for (const h of i)
      if (
        h !== l &&
        Math.abs(h.lane - l.lane) <= 1.05 &&
        Math.abs(h.x - l.x) < 170
      ) {
        const f = U(a, h, 0.8 * o, { advantage: !1, critChance: 0 });
        (Y(e, a, h, f.amount, !1, !0),
          T(e, {
            type: "lightning",
            x: h.x,
            lane: h.lane,
            life: 0.35,
            scale: 0.7,
          }));
      }
    r = !0;
  } else if (a.skill === "stun") {
    const l = me(a, i);
    if (!l) return !1;
    const d = U(a, l, 1.25 * o, { advantage: !0, critChance: 0.15 });
    (Y(e, a, l, d.amount, d.crit, !0),
      (l.stun = Math.max(l.stun, 2.15)),
      T(e, { type: "shock", x: l.x, lane: l.lane, life: 0.4 }),
      (r = !0));
  } else if (a.skill === "stomp") {
    let l = 0;
    for (const d of i)
      if (Math.abs(d.lane - a.lane) <= 1.05 && Math.abs(d.x - a.x) < 160) {
        const h = U(a, d, 1.05 * o, { advantage: !0, critChance: 0.1 });
        (Y(e, a, d, h.amount, h.crit, !0), (d.stun = Math.max(d.stun, 2)), l++);
      }
    if (!l) {
      const d = me(a, i);
      if (!d) return !1;
      const h = U(a, d, 1.1 * o, { advantage: !0 });
      (Y(e, a, d, h.amount, h.crit, !0), (d.stun = Math.max(d.stun, 1.4)));
    }
    (T(e, { type: "fire", x: a.x, lane: a.lane, life: 0.42, scale: 1.15 }),
      (r = !0));
  } else if (a.skill === "polymorph") {
    const l = o > 1.2 ? 3 : 2,
      d = i
        .slice()
        .sort((h, f) => f.atk - h.atk)
        .slice(0, l);
    if (!d.length) return !1;
    for (const h of d)
      ((h.poly = Math.max(h.poly, 3.3 * (o > 1.2 ? 1.12 : 1))),
        (h.swing = null),
        (h.dash = null),
        T(e, { type: "smoke", x: h.x, lane: h.lane, life: 0.55 }));
    r = !0;
  } else if (a.skill === "charge") {
    const l = me(a, i);
    if (!l) return !1;
    const d = Math.sign(l.x - a.x) || (a.side === "player" ? 1 : -1);
    ((a.dash = {
      fromX: a.x,
      toX: l.x - d * a.range * 0.82,
      fromLane: a.lane,
      toLane: l.lane,
      t: 0,
      dur: 0.32,
      targetId: l.id,
      hit: !1,
      power: o,
    }),
      T(e, {
        type: "dash",
        x: a.x,
        lane: a.lane,
        life: 0.32,
        color: a.side === "player" ? "#9fd0ff" : "#ffb0a8",
      }),
      (r = !0));
  }
  return r
    ? ((a.morale = 0),
      oe(e, a, ne[a.skill].name, "#ffe09a", 1.05),
      se({ type: "skill", skill: a.skill, side: a.side, name: a.name }),
      (e.shake = Math.min(8, e.shake + 2)),
      !0)
    : !1;
}
function Z(e, t, a) {
  if (e.swing || e.cooldown > 0) return;
  const n =
    a === "ranged" && e.troop === "crossbow" ? 0.7 : a === "heal" ? 0.55 : 0.5;
  ((e.swing = {
    member: va(e),
    t: 0,
    dur: n,
    resolved: !1,
    kind: a,
    targetId: t.id,
  }),
    (e.cooldown = e.interval * (0.9 + battleRandom() * 0.22)));
}
function ka(e, t, a) {
  const n = t.swing;
  if (n) {
    if (
      ((n.t += a / n.dur),
      !n.resolved && n.t >= (n.kind === "ranged" ? 0.46 : 0.48))
    ) {
      n.resolved = !0;
      const i = te(e, n.targetId);
      if (i && i.alive)
        if (n.kind === "heal") {
          const s = Math.max(10, i.maxHp * t.heal);
          ((i.hp = Math.min(i.maxHp, i.hp + s)),
            Fe(i),
            oe(e, i, "+" + Math.round(s), "#9dffa8", 1),
            T(e, { type: "heal", x: i.x, lane: i.lane, life: 0.45 }),
            se({ type: "heal" }));
        } else if (n.kind === "ranged") {
          const s = U(t, i, 1, { advantage: !0 }),
            o =
              t.troop === "crossbow"
                ? "bolt"
                : t.troop === "priest"
                  ? "magic"
                  : "arrow";
          ie(e, t, i, s, o, 0, !0);
        } else {
          const s = U(t, i, 1, { advantage: !0 });
          Y(e, t, i, s.amount, s.crit, !1);
          const o = Math.atan2(0, i.x - t.x);
          (T(e, {
            type: "slash",
            x: t.x,
            lane: t.lane,
            life: 0.14,
            rot: o,
            scale: t.troop === "barbarian" ? 1.15 : 0.9,
          }),
            t.troop === "cavalry" &&
              T(e, {
                type: "dust",
                x: t.x,
                lane: t.lane,
                life: 0.28,
                scale: 0.8,
              }));
        }
    }
    n.t >= 1 && (t.swing = null);
  }
}
function wa(e, t, a) {
  const n = t.dash;
  if (!n) return !1;
  ((n.t += a / n.dur),
    (t.dust -= a),
    t.dust <= 0 &&
      ((t.dust = 0.05),
      T(e, { type: "dust", x: t.x, lane: t.lane, life: 0.3, scale: 0.9 })));
  const i = A(n.t, 0, 1),
    s = i * i * (3 - 2 * i);
  if (
    ((t.x = n.fromX + (n.toX - n.fromX) * s),
    (t.lane = n.fromLane + (n.toLane - n.fromLane) * s),
    (t.moving = !0),
    i >= 1 && !n.hit)
  ) {
    n.hit = !0;
    const o = te(e, n.targetId);
    if (o?.alive) {
      const r = U(t, o, 1.9 * n.power, { advantage: !0, critChance: 0.18 });
      (Y(e, t, o, r.amount, r.crit, !0),
        (o.stun = Math.max(o.stun, 1.15)),
        T(e, { type: "shock", x: o.x, lane: o.lane, life: 0.35 }));
    }
  }
  return (i >= 1 && (t.dash = null), !0);
}
function Se(e, t, a, n = 1) {
  const i = Math.sign(t.x - e.x) || (e.side === "player" ? 1 : -1),
    s = Ee(e, t),
    o = Math.min(e.speed * n * a, Math.max(0, s - e.range * 0.9));
  ((e.x += i * o), (e.moving = o > 0.2));
}
function Ma(e, t, a) {
  const n = t.side === "player" ? "enemy" : "player",
    i = ve(e, n),
    s = e.phase === "fight";
  if (!i.length) {
    t.moving = !1;
    return;
  }
  const o = i.filter((d) => Math.abs(d.lane - t.lane) < 0.45),
    r = me(t, i);
  if (!r) return;
  o.length || (t.lane += A(r.lane - t.lane, -a * 0.5, a * 0.5));
  const l = Ee(t, r);
  if (t.troop === "priest") {
    const d = ve(e, t.side).filter((f) => f.hp < f.maxHp * 0.9);
    d.sort((f, u) => f.hp / f.maxHp - u.hp / u.maxHp);
    const h = d[0];
    if (h && Ee(t, h) < 250 && l > 110) {
      ((t.moving = !1), s && Z(t, h, "heal"));
      return;
    }
    if (l < 100) {
      const f = t.side === "player" ? -1 : 1;
      ((t.x += f * t.speed * 0.8 * a),
        (t.moving = !0),
        s && l < t.range && Z(t, r, "melee"));
      return;
    }
    l > 190
      ? Se(t, r, a, 0.65)
      : ((t.moving = !1), s && l <= t.range + 8 && Z(t, r, "melee"));
    return;
  }
  if (Ct(t.troop)) {
    if (l <= t.range && l > 100) ((t.moving = !1), s && Z(t, r, "ranged"));
    else if (l <= 100) {
      const h = t.side === "player" ? -1 : 1;
      ((t.side === "player" ? t.x > 46 : t.x < ee - 46)
        ? ((t.x += h * t.speed * 0.7 * a), (t.moving = !0))
        : (t.moving = !1),
        s && Z(t, r, "ranged"));
    } else Se(t, r, a, 1);
    return;
  }
  l <= t.range ? ((t.moving = !1), s && Z(t, r, "melee")) : Se(t, r, a, 1);
}
function Tt(e, t) {
  if (e.preview) return;
  ((t = Math.min(0.05, t)),
    (e.time += t),
    e.phase === "intro" &&
      ((e.intro -= t), e.intro <= 0 && (e.phase = "fight")));
  for (const n of e.squads) {
    if (!n.alive) {
      for (const s of n.corpse) s.t += t / 1.05;
      n.corpse = n.corpse.filter((s) => s.t < 1);
      continue;
    }
    ((n.flash = Math.max(0, n.flash - t)),
      n.knock &&
        ((n.knock *= Math.max(0, 1 - t * 9)),
        Math.abs(n.knock) < 0.4 && (n.knock = 0)));
    for (const s of n.corpse) s.t += t / 1.05;
    if (
      ((n.corpse = n.corpse.filter((s) => s.t < 1)),
      n.stun > 0 && (n.stun -= t),
      n.poly > 0 && (n.poly -= t),
      n.heroAlive &&
        n.stun <= 0 &&
        n.poly <= 0 &&
        e.phase === "fight" &&
        (n.morale = Math.min(100, n.morale + n.moraleRate * t)),
      n.cooldown > 0 && n.stun <= 0 && n.poly <= 0 && (n.cooldown -= t),
      ka(e, n, t),
      e.phase === "end")
    ) {
      n.moving = !1;
      continue;
    }
    if (n.poly > 0) {
      ((n.swing = null),
        (n.x += Math.sin(e.time * 3 + n.phase * 6) * 10 * t),
        (n.moving = !0),
        (n.x = A(n.x, 34, ee - 34)));
      continue;
    }
    if (n.stun > 0) {
      ((n.swing = null), (n.moving = !1));
      continue;
    }
    if (
      (n.ai &&
        n.side === "enemy" &&
        n.morale >= 100 &&
        e.phase === "fight" &&
        ye(e, n.id),
      wa(e, n, t))
    ) {
      ((n.x = A(n.x, 34, ee - 34)), (n.lane = A(n.lane, 0, 2)));
      continue;
    }
    Ma(e, n, t);
    const i = e.squads.filter((s) => s.side === n.side && s !== n && s.alive);
    for (const s of i) {
      const o = n.x - s.x,
        r = n.lane - s.lane;
      Math.abs(o) < 36 &&
        Math.abs(r) < 0.18 &&
        (n.x += Math.sign(o || n.phase - 0.5) * 22 * t);
    }
    ((n.x = A(n.x, 34, ee - 34)),
      (n.lane = A(n.lane, 0, 2)),
      n.moving &&
        ((n.dust -= t),
        n.dust <= 0 &&
          ((n.dust =
            n.troop === "cavalry" || n.troop === "horseArcher" ? 0.12 : 0.2),
          T(e, { type: "dust", x: n.x, lane: n.lane, life: 0.35 }))));
  }
  for (const n of e.projectiles) {
    if (((n.age += t), n.resolved)) continue;
    if (n.home) {
      const s = te(e, n.targetId);
      s?.alive && ((n.tx = s.x), (n.tl = s.lane));
    }
    const i = A((n.age - n.delay) / n.duration, 0, 1);
    if (
      ((n.x = n.sx + (n.tx - n.sx) * i),
      (n.lane = n.sl + (n.tl - n.sl) * i),
      n.age - n.delay >= n.duration && !n.resolved)
    ) {
      n.resolved = !0;
      const s = te(e, n.targetId),
        o = te(e, n.attackerId) ?? null;
      (s?.alive && n.dmg > 0 && Y(e, o, s, n.dmg, n.crit, n.kind === "rain"),
        n.kind === "magic"
          ? T(e, { type: "burst", x: n.tx, lane: n.tl, life: 0.22, scale: 1 })
          : n.kind === "rain" &&
            T(e, {
              type: "spark",
              x: n.tx,
              lane: n.tl,
              life: 0.12,
              scale: 0.7,
            }));
    }
  }
  const a = (n) =>
    n.kind === "arrow"
      ? 0.42
      : n.kind === "bolt"
        ? 0.22
        : n.kind === "magic"
          ? 0.12
          : 0.08;
  e.projectiles = e.projectiles.filter((n) =>
    n.age < n.delay + n.duration + a(n) ? !0 : (Ge.push(n), !1),
  );
  for (const n of e.fx) n.age += t;
  e.fx = e.fx.filter((n) => (n.age < n.life ? !0 : (Re.push(n), !1)));
  for (const n of e.texts) n.age += t;
  ((e.texts = e.texts.filter((n) => n.age < n.life)),
    (e.shake = Math.max(0, e.shake - t * 11)),
    ya(e));
}
function $a(e) {
  const t = e.squads.filter((r) => r.side === "player" && r.alive),
    n = e.squads.filter((r) => r.side === "enemy" && r.alive)[0];
  if (!n) return;
  const i = (r, l, d) => {
    const h = t.find((u) => u.troop === r) ?? t[0];
    if (!h) return;
    ie(e, h, n, { amount: 18, crit: l === "magic" }, l, 0, !1);
    const f = e.projectiles[e.projectiles.length - 1];
    ((f.age = f.duration * d),
      (f.x = f.sx + (f.tx - f.sx) * d),
      (f.lane = f.sl + (f.tl - f.sl) * d));
  };
  (i("archer", "arrow", 0.42),
    i("horseArcher", "arrow", 0.72),
    i("crossbow", "bolt", 0.55),
    i("priest", "magic", 0.48));
  const s =
    t.find((r) => r.troop === "infantry" || r.troop === "barbarian") ?? t[0];
  s &&
    (T(e, {
      type: "slash",
      x: (s.x + n.x) * 0.5,
      lane: (s.lane + n.lane) * 0.5,
      life: 0.2,
      rot: 0,
      scale: 1,
    }),
    T(e, {
      type: "spark",
      x: n.x,
      lane: n.lane,
      life: 0.2,
      rot: 0.6,
      scale: 1,
    }),
    (s.flash = 0.08));
  const o = t.find((r) => r.troop === "priest") ?? t[1];
  o && T(e, { type: "heal", x: o.x, lane: o.lane, life: 0.6 });
}
function Qe(e, t) {
  let a = t;
  for (; a > 0 && !e.result;) {
    const n = Math.min(0.033, a);
    (Tt(e, n), (a -= n));
  }
}
function Ze(e) {
  return {
    ...e,
    corpse: [],
    swing: null,
    dash: null,
    moving: !1,
    dust: battleRandom(),
    knock: 0,
    flash: 0,
    stun: 0,
    poly: 0,
    nextMember: Math.floor(battleRandom() * 4),
    cooldown: e.cooldown ?? battleRandom() * e.interval,
  };
}
function Pt(e, t, a) {
  const n = !!a?.preview,
    i = {
      stageId: t.id,
      stageName: t.name,
      theme: t.theme,
      squads: [],
      projectiles: [],
      fx: [],
      texts: [],
      time: 0,
      phase: n ? "fight" : "intro",
      intro: n ? 0 : 1.15,
      result: null,
      shake: 0,
      preview: n,
      seq: 1,
    },
    s = n ? 0 : 78;
  return (
    e.formation.forEach((o, r) => {
      if (!o) return;
      const l = e.heroes.find((u) => u.uid === o);
      if (!l) return;
      let d;
      try {
        d = We(l.defId);
      } catch {
        return;
      }
      const h = ae[r];
      if (!h) return;
      const f = _(d, l, W[d.troop]);
      i.squads.push(
        Ze({
          id: "p" + r + "-" + l.uid,
          side: "player",
          name: d.name,
          heroId: d.id,
          troop: d.troop,
          style: d.style,
          stars: d.stars,
          level: l.level,
          skill: d.skill,
          skillPower: De(d.stars),
          lane: h.lane,
          x: Xe("player", h.rank) - s,
          hp: f.hp,
          maxHp: f.hp,
          atk: f.atk,
          def: f.def,
          range: f.range,
          speed: f.speed,
          interval: f.interval,
          soldierMax: f.soldiers,
          soldiersAlive: f.soldiers,
          heroAlive: !0,
          alive: !0,
          boss: !1,
          ai: !1,
          morale: 18,
          moraleRate: 5.4,
          phase: battleRandom(),
          heal: f.heal,
          advantage: Pe[d.troop],
        }),
      );
    }),
    t.enemies.forEach((o, r) => {
      const l = ae[o.slot] ?? ae[r % ae.length],
        d = {
          id: "npc-" + t.id + "-" + r,
          name: o.name,
          title: o.boss ? "敌将" : "敌军",
          stars: o.stars,
          troop: o.troop,
          skill: o.skill,
          style: arenaEnemyStyle(o, Ce(o.troop, !!o.boss)),
        },
        h = arenaEnemyHero(o, {
          uid: d.id,
          defId: d.id,
          level: o.level,
          weapon: o.boss ? 2 : Math.floor(o.level / 4),
          armor: Math.floor(o.level / 5),
          trinket: 0,
          drill: 0,
          extra: 0,
        }),
        f = enemyScale(_(d, h, W[o.troop], !!o.boss), o);
      i.squads.push(
        Ze({
          id: "e" + r,
          side: "enemy",
          name: o.name,
          troop: o.troop,
          style: d.style,
          stars: o.stars,
          level: o.level,
          skill: o.skill,
          skillPower: De(o.stars),
          lane: l.lane,
          x: Xe("enemy", l.rank) + s,
          hp: f.hp,
          maxHp: f.hp,
          atk: f.atk,
          def: f.def,
          range: f.range,
          speed: f.speed,
          interval: f.interval,
          soldierMax: f.soldiers,
          soldiersAlive: f.soldiers,
          heroAlive: !0,
          alive: !0,
          boss: !!o.boss,
          ai: o.ai !== !1,
          morale: o.ai === !1 ? 0 : 8,
          moraleRate: o.ai === !1 ? 0 : 5.1,
          phase: battleRandom(),
          heal: f.heal,
          advantage: Pe[o.troop],
        }),
      );
    }),
    i
  );
}
function Sa(e) {
  for (const t of e.squads) t.side === "player" ? (t.x += 170) : (t.x -= 170);
  ((e.phase = "fight"), (e.intro = 0));
}
function Ta(e) {
  (Sa(e), Qe(e, 2.5));
  for (const a of e.squads) a.side === "player" && a.alive && (a.morale = 100);
  const t = e.squads.find(
    (a) =>
      a.side === "player" &&
      a.alive &&
      (a.skill === "lightning" ||
        a.skill === "arrowRain" ||
        a.skill === "stomp"),
  );
  (t && ye(e, t.id), Qe(e, 0.1));
}
const xe =
  '"WenQuanYi Micro Hei", "Droid Sans Fallback", "PingFang SC", "Microsoft YaHei", sans-serif';
function Pa(e, t) {
  if (t <= 0) return { dx: 0, dl: 0 };
  const a = re(e),
    n = a ? 2 : 3,
    i = t - 1,
    s = Math.floor(i / n),
    o = i % n;
  return {
    dx: a ? -(34 + s * 30) : -(16 + s * 15),
    dl: (o - (n - 1) / 2) * (a ? 0.11 : 0.09),
  };
}
function Ia(e, t, a, n, i) {
  if (n !== null) return { anim: "die", t: n, time: a };
  if (e.stun > 0) return { anim: "stun", t: 0, time: a };
  if (e.swing && e.swing.member === t && e.poly <= 0)
    return { anim: "attack", t: A(e.swing.t, 0, 1), time: a };
  const s = re(e.troop) ? 2.15 : 1.65;
  return e.moving || i
    ? { anim: "walk", t: (a * s + e.phase + t * 0.17) % 1, time: a }
    : { anim: "idle", t: (e.phase + t * 0.1) % 1, time: a };
}
function Aa(e, t, a, n, i) {
  e.beginPath();
  for (let s = 0; s < 5; s++) {
    const o = -Math.PI / 2 + (s * 2 * Math.PI) / 5,
      r = t + Math.cos(o) * n,
      l = a + Math.sin(o) * n;
    s === 0 ? e.moveTo(r, l) : e.lineTo(r, l);
    const d = o + Math.PI / 5;
    e.lineTo(t + Math.cos(d) * n * 0.4, a + Math.sin(d) * n * 0.4);
  }
  (e.closePath(), (e.fillStyle = i), e.fill());
}
function It(e, t, a, n, i, s) {
  if (
    (e.clearRect(0, 0, t, a),
    e.save(),
    !s.reduceMotion &&
      n.shake > 0.2 &&
      e.translate(
        (Math.random() - 0.5) * n.shake * 2.2,
        (Math.random() - 0.5) * n.shake * 2.2,
      ),
    wt(e, t, a, n.theme, i),
    s.zoom && s.zoom > 1)
  ) {
    const c = t * 0.46,
      I = a * 0.64;
    (e.translate(c, I), e.scale(s.zoom, s.zoom), e.translate(-c, -I));
  }
  const o = s.hudLeft ?? 10,
    r = s.hudRight ?? 10,
    l = Math.max(80, a - s.hudTop - s.hudBottom),
    d = A(l * 0.085, 18, t >= 960 && a >= 480 ? 36 : 28),
    f = a * 0.56 + Math.max(16, a * 0.1),
    u = a - 30,
    w = -0.16,
    b = 2.16,
    v = (c) => R(f, u, A((c - w) / (b - w), 0, 1)),
    M = Math.max(40, t - o - r),
    y = (c) => o + (c / ee) * M;
  e.fillStyle = "rgba(0,0,0,0.08)";
  for (const c of [0, 1, 2]) {
    const I = v(c);
    (e.beginPath(),
      e.ellipse(
        o + M / 2,
        I + 2,
        M * 0.48,
        Math.max(6, d * 0.12),
        0,
        0,
        Math.PI * 2,
      ),
      e.fill());
  }
  (Ke(e, o + 8, v(0) - d * 0.28, "#2f6fbe", i, 1),
    Ke(e, t - r - 8, v(0) - d * 0.28, "#a33b45", i, -1));
  const z = [];
  for (const c of n.squads) {
    const I = c.side === "player" ? 1 : -1,
      L = (p, k) => {
        const g = Pa(c.troop, p);
        z.push({
          sq: c,
          index: p,
          x: c.x + g.dx * I,
          lane: c.lane + g.dl * 0.85,
          corpse: k,
        });
      };
    c.heroAlive && L(0, null);
    for (let p = 1; p <= c.soldiersAlive; p++) L(p, null);
    for (const p of c.corpse) L(p.member, p.t);
  }
  z.sort((c, I) => v(c.lane) - v(I.lane));
  for (const c of z) {
    const I = v(c.lane),
      L = y(c.x + c.sq.knock),
      p = 0.8 + (A(c.lane, 0, 2) / 2) * 0.3;
    let k = c.index === 0 ? (c.sq.heroId ? 1.22 : 1.08) : 0.92;
    (c.sq.boss && c.index === 0 && (k *= 1.12), re(c.sq.troop) && (k *= 0.82));
    const g = (d / 34) * p * k,
      $ = c.corpse === null ? 1 : 1 - Math.max(0, c.corpse - 0.28) / 0.72;
    if ($ <= 0.02) continue;
    const B = Ia(c.sq, c.index, i, c.corpse, n.preview),
      V = c.index === 0 ? c.sq.style : ra(c.sq.style, c.index);
    if (
      (e.save(),
      (e.globalAlpha = $),
      e.translate(L, I),
      (e.fillStyle = "rgba(20,14,8,0.3)"),
      e.beginPath(),
      e.ellipse(0, 1, 7 * g, 2.2 * g, 0, 0, Math.PI * 2),
      e.fill(),
      c.index === 0 &&
        c.corpse === null &&
        ((e.strokeStyle =
          c.sq.side === "player"
            ? "rgba(90,180,255,0.9)"
            : "rgba(230,80,70,0.9)"),
        (e.lineWidth = 1),
        e.beginPath(),
        e.ellipse(0, 1, 8 * g, 2.6 * g, 0, 0, Math.PI * 2),
        e.stroke()),
      e.scale((c.sq.side === "player" ? 1 : -1) * g, g),
      ke.draw(e, {
        troop: c.sq.troop,
        style: V,
        pose: B,
        hero: c.index === 0,
        heroId: c.sq.heroId,
        stars: c.index === 0 ? c.sq.stars : Math.max(1, c.sq.stars - 1),
        side: c.sq.side,
        sheep: c.sq.poly > 0 && c.corpse === null,
      }),
      e.restore(),
      c.sq.flash > 0 &&
        c.corpse === null &&
        (e.save(),
        (e.globalAlpha = (c.sq.flash / 0.1) * 0.55),
        (e.fillStyle = "#fff"),
        e.beginPath(),
        e.ellipse(
          L,
          I - d * 0.42 * g,
          d * 0.22 * g,
          d * 0.34 * g,
          0,
          0,
          Math.PI * 2,
        ),
        e.fill(),
        e.restore()),
      c.index === 0 && c.corpse === null && c.sq.stun > 0)
    )
      for (let le = 0; le < 3; le++) {
        const Q = i * 5 + le * 2.1;
        Aa(
          e,
          L + Math.cos(Q) * 14 * g,
          I - d * 0.92 * g + Math.sin(Q) * 3,
          3.2,
          "#ffe28a",
        );
      }
    if (
      c.index === 0 &&
      c.sq.heroAlive &&
      c.corpse === null &&
      (c.sq.side === "player" || c.sq.boss)
    ) {
      const Q = A(c.sq.hp / c.sq.maxHp, 0, 1),
        de = I - d * (re(c.sq.troop) ? 1.57 : 1.48) * k * p - 1;
      ((e.fillStyle = "rgba(0,0,0,0.55)"),
        e.fillRect(L - 16 / 2, de, 16, 2),
        (e.fillStyle = Q > 0.55 ? "#7dce6a" : Q > 0.28 ? "#e6c36a" : "#e15b4c"),
        e.fillRect(L - 16 / 2, de, 16 * Q, 2),
        (e.font = `600 ${t >= 960 && a >= 480 ? 10 : 8}px ${xe}`),
        (e.textAlign = "center"),
        (e.lineWidth = 2),
        (e.strokeStyle = "rgba(0,0,0,0.7)"),
        e.strokeText(c.sq.name, L, de - 1),
        (e.fillStyle = c.sq.boss ? "#ffd56a" : "#f4efe4"),
        e.fillText(c.sq.name, L, de - 1));
    }
  }
  for (const c of n.projectiles) La(e, c, y, v, d);
  for (const c of n.fx) Ga(e, c, y, v, d);
  for (const c of n.texts) {
    const I = c.age / c.life,
      L = y(c.x),
      p = v(c.lane) - d * 0.55 - I * 26;
    (e.save(),
      (e.globalAlpha = 1 - I),
      (e.font = `800 ${Math.round(10 * c.scale)}px ${xe}`),
      (e.textAlign = "center"),
      (e.lineWidth = 3),
      (e.strokeStyle = "rgba(0,0,0,0.6)"),
      e.strokeText(c.text, L, p),
      (e.fillStyle = c.color),
      e.fillText(c.text, L, p),
      e.restore());
  }
  (oa(e, t, a, n.theme, i), e.restore());
}
function et(e, t, a, n, i) {
  const s = i * 0.42;
  if (e.kind === "rain")
    return { x: a(R(e.sx, e.tx, t)), y: n(e.tl) - s - (1 - t) * i * 3.2 };
  const o = Math.sin(t * Math.PI) * e.arc * (i / 26);
  return { x: a(R(e.sx, e.tx, t)), y: n(R(e.sl, e.tl, t)) - s - o };
}
function La(e, t, a, n, i) {
  if (t.age < t.delay) return;
  const s = Math.max(0.05, t.duration),
    o = A((t.age - t.delay) / s, 0, 1),
    r = t.resolved ? A((t.age - t.delay - s) / 0.4, 0, 1) : 0;
  if (r >= 1) return;
  const l = et(t, o, a, n, i),
    d = et(t, A(o + 0.06, 0, 1), a, n, i),
    h = Math.atan2(d.y - l.y, d.x - l.x);
  (e.save(),
    (e.globalAlpha = 1 - r),
    e.translate(l.x, l.y),
    e.rotate(h),
    t.resolved &&
      (t.kind === "arrow" || t.kind === "bolt") &&
      e.translate(-2, 0),
    t.kind === "magic" ? Ra(e) : Ca(e, t.kind === "bolt"),
    e.restore());
}
function Ca(e, t) {
  const a = t ? 8 : 14;
  ((e.lineCap = "round"),
    (e.strokeStyle = "#1b140f"),
    (e.lineWidth = t ? 3.1 : 2.5),
    e.beginPath(),
    e.moveTo(-a, 0),
    e.lineTo(t ? 1.4 : 2.2, 0),
    e.stroke(),
    (e.strokeStyle = t ? "#eef2f6" : "#8a5a32"),
    (e.lineWidth = t ? 1.8 : 1.35),
    e.stroke(),
    (e.fillStyle = "#1b140f"),
    e.beginPath(),
    e.moveTo(t ? 0.6 : 1.4, t ? -2.1 : -2.3),
    e.lineTo(t ? 6.2 : 8, 0),
    e.lineTo(t ? 0.6 : 1.4, t ? 2.1 : 2.3),
    e.closePath(),
    e.fill(),
    (e.fillStyle = t ? "#f7fbff" : "#e7edf4"),
    e.beginPath(),
    e.moveTo(t ? 1.2 : 2, t ? -1.2 : -1.4),
    e.lineTo(t ? 5 : 6.6, 0),
    e.lineTo(t ? 1.2 : 2, t ? 1.2 : 1.4),
    e.closePath(),
    e.fill(),
    t ||
      ((e.strokeStyle = "#9a2e28"),
      (e.lineWidth = 1.6),
      e.beginPath(),
      e.moveTo(-a + 0.4, 0),
      e.lineTo(-a + 3.2, -2.6),
      e.moveTo(-a + 0.4, 0),
      e.lineTo(-a + 3.2, 2.6),
      e.stroke()));
}
function Ra(e) {
  ((e.fillStyle = "rgba(150, 90, 255, 0.55)"),
    e.beginPath(),
    e.arc(-8, 0.6, 2.4, 0, Math.PI * 2),
    e.fill(),
    e.beginPath(),
    e.arc(-4.2, -0.3, 3, 0, Math.PI * 2),
    e.fill(),
    (e.fillStyle = "#fff4c4"),
    e.beginPath(),
    e.arc(0, 0, 3.1, 0, Math.PI * 2),
    e.fill(),
    (e.strokeStyle = "#2a1848"),
    (e.lineWidth = 1.4),
    e.beginPath(),
    e.arc(0, 0, 4.3, 0, Math.PI * 2),
    e.stroke(),
    (e.strokeStyle = "#e4c6ff"),
    (e.lineWidth = 1),
    e.stroke());
}
function Ga(e, t, a, n, i) {
  const s = t.age / t.life,
    o = a(t.x),
    r = n(t.lane);
  e.save();
  const l = t.scale ?? 1;
  e.globalAlpha = 1 - s;
  const d = r - i * 0.4;
  if (t.type === "slash")
    (e.translate(o, d),
      e.rotate(t.rot ?? 0),
      (e.strokeStyle = "#1b140f"),
      (e.lineWidth = 3.4),
      (e.lineCap = "round"),
      e.beginPath(),
      e.arc(6, 0, 8 * l, -1.1, 0.9),
      e.stroke(),
      (e.strokeStyle = "#fff6df"),
      (e.lineWidth = 1.8),
      e.stroke());
  else if (t.type === "spark") {
    (e.translate(o, d),
      (e.strokeStyle = "#fffaf0"),
      (e.lineWidth = 1.2),
      (e.lineCap = "round"));
    const h = 4;
    for (let f = 0; f < h; f++) {
      const u = (t.rot ?? 0) + (f / h) * Math.PI * 2;
      (e.beginPath(),
        e.moveTo(Math.cos(u) * 1.5, Math.sin(u) * 1.5),
        e.lineTo(
          Math.cos(u) * (3.5 + s * 5) * l,
          Math.sin(u) * (3.5 + s * 5) * l,
        ),
        e.stroke());
    }
  } else if (t.type === "burst") {
    e.translate(o, d);
    for (let h = 0; h < 5; h++) {
      const f = (h / 5) * Math.PI * 2 + 0.4,
        u = (2 + s * 9) * l;
      ((e.fillStyle = h % 2 ? "#fff6d2" : "#d7b4ff"),
        e.beginPath(),
        e.arc(Math.cos(f) * u, Math.sin(f) * u, 1.6, 0, Math.PI * 2),
        e.fill());
    }
  } else if (t.type === "fire") {
    e.translate(o, r - 2);
    for (let h = 0; h < 7; h++) {
      const f = -Math.PI / 2 + (h - 3) * 0.38,
        u = (4 + s * 16) * l;
      ((e.fillStyle = h % 2 ? "#ffb14a" : "#ffe7a0"),
        e.beginPath(),
        e.arc(
          Math.cos(f) * u,
          Math.sin(f) * u * 0.65,
          2.1 * (1 - s * 0.4),
          0,
          Math.PI * 2,
        ),
        e.fill());
    }
    ((e.strokeStyle = "#ffd27a"),
      (e.lineWidth = 1.4),
      e.beginPath(),
      e.ellipse(0, 2, (8 + s * 14) * l, 3 + s * 2, 0, 0, Math.PI * 2),
      e.stroke());
  } else if (t.type === "shock")
    ((e.strokeStyle = t.color ?? "#ffe1a8"),
      (e.lineWidth = 1.5),
      e.beginPath(),
      e.ellipse(
        o,
        r - 1,
        (6 + s * 10) * l,
        (2.5 + s * 3) * l,
        0,
        0,
        Math.PI * 2,
      ),
      e.stroke());
  else if (t.type === "lightning")
    ((e.strokeStyle = "rgba(170,210,255,0.55)"),
      (e.lineWidth = 3 * l),
      tt(e, o, d),
      (e.strokeStyle = "#f7fbff"),
      (e.lineWidth = 1.3 * l),
      tt(e, o, d));
  else if (t.type === "heal")
    for (let h = 0; h < 5; h++) {
      const f = o + Math.sin(h * 1.7) * (6 + s * 4),
        u = d - ((t.age * 36 + h * 7) % (i * 0.9));
      ((e.fillStyle = h % 2 ? "#b8ffd0" : "#ffe7a4"),
        e.beginPath(),
        e.arc(f, u, 1.5, 0, Math.PI * 2),
        e.fill());
    }
  else
    t.type === "smoke"
      ? ((e.fillStyle = `rgba(230,230,230,${0.4 * (1 - s)})`),
        e.beginPath(),
        e.ellipse(o, d - s * 6, 5 + s * 6, 4 + s * 4, 0, 0, Math.PI * 2),
        e.fill())
      : t.type === "dust"
        ? ((e.fillStyle = `rgba(140,108,64,${0.4 * (1 - s)})`),
          e.beginPath(),
          e.ellipse(
            o,
            r - s * 3,
            (3 + s * 5) * l,
            (1.6 + s * 1.5) * l,
            0,
            0,
            Math.PI * 2,
          ),
          e.fill())
        : t.type === "dash" &&
          ((e.strokeStyle = t.color ?? "#fff"),
          (e.lineWidth = 2),
          (e.globalAlpha = 0.45 * (1 - s)),
          e.beginPath(),
          e.moveTo(o - 16, r - 1),
          e.lineTo(o + 6, r - 1),
          e.stroke());
  e.restore();
}
function tt(e, t, a) {
  e.beginPath();
  let n = t;
  e.moveTo(n, 8);
  const i = 7;
  for (let s = 1; s <= i; s++) {
    const o = R(8, a - 10, s / i);
    ((n = s === i ? t : n + Math.sin(s * 4.3 + a * 0.01) * 16), e.lineTo(n, o));
  }
  e.stroke();
}
const at = [
  "旗帜还在你手里。",
  "这一阵打完，风里只剩你们的脚步。",
  "敌阵散了。把伤员扶起来。",
  "艾瑟兰又记住了一个名字。",
];
function Ea(e, t) {
  const random = t.challenge ? weeklyRandom(t.challenge.key) : null;
  const a = withinBattleRandom(random, () => Pt(t.save, t.stage));
  let carry = 0;
  const casts = new Map();
  let report;
  (t.showcase && !t.hold && Ta(a),
    t.hold && ((a.phase = "fight"), (a.intro = 0)),
    t.seed && $a(a),
    t.forceOutcome && ((a.result = t.forceOutcome), (a.phase = "end")));
  let n = !0,
    i = 0,
    s = !!t.freeze || !!t.forceOutcome,
    o = 1,
    r = 0,
    l = !1,
    d = null,
    h = t.save.seenHint || t.showcase ? 0 : 5.5,
    f = 0;
  const u = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  (yt(t.save.muted),
    Je((p) => {
      if (p.type === "skill" && p.side === "player") {
        const name = ne[p.skill].name,
          key = p.name + ":" + name;
        const entry = casts.get(key) ?? {
          name: p.name + " · " + name,
          count: 0,
        };
        entry.count++;
        casts.set(key, entry);
      }
      Sound.battleEvent(p);
      p.type === "skill" && p.side === "player" && Tutorial.event("skill");
    }));
  const w = a.squads.filter((p) => p.side === "player");
  const tutorialArcher =
    t.stage.id === 1 &&
    !t.save.clears[1] &&
    !t.save.firstSkillLearned &&
    !t.showcase &&
    !t.freeze &&
    !t.hold &&
    !t.forceOutcome
      ? w.find(
          (squad) => squad.heroId === "milei" && squad.skill === "arrowRain",
        )
      : undefined;
  const tutorialKey = tutorialArcher ? w.indexOf(tutorialArcher) + 1 : 0;
  // Give the armies time to enter the battlefield before charging the practice volley.
  const tutorialReadyTime = 3.5;
  let tutorialPending = Boolean(tutorialArcher),
    tutorialReady = false;
  let obHold = !!t.onboard;
  window.__obBattle = t.onboard
    ? { hold(v) { obHold = !!v; }, held: () => obHold, phase: () => a.phase, time: () => a.time, result: () => a.result, speed: () => o }
    : null;
  if (tutorialPending) h = 0;
  e.innerHTML = `
    <div class="battle-screen">
      <canvas id="battle-canvas"></canvas>
      <div class="btop">
        <button type="button" class="hud-btn" data-battle="pause">暂停</button>
        <div class="btop-mid">
          <strong>${t.stage.name}</strong>
          <span id="enemy-left"></span>
        </div>
        <button type="button" class="hud-btn" id="speed-btn" data-battle="speed">×1</button>
      </div>
      <div class="banner" id="intro-banner">战斗开始</div>
      <div class="battle-hint" id="battle-hint" role="status" ${h || tutorialPending ? "" : "hidden"}>${tutorialPending ? "军队会自行交战。等敌军靠近，米蕾就能施放箭雨。" : "点亮的英雄头像可释放技能。军队会自己作战。"}</div>
      <div class="skill-bar" id="skill-bar">
        ${
          w
            .map(
              (p, skillIndex) => `
          <button type="button" class="skill-btn" data-battle="skill" data-id="${p.id}" aria-keyshortcuts="${skillIndex + 1}" title="${ne[p.skill].name}（快捷键 ${skillIndex + 1}）">
            <span class="ring" style="--p:${p.morale}">
              <canvas class="mini r${p.stars}" data-w="40" data-h="40"></canvas>
            </span>
            <em>${ne[p.skill].name}</em>
            <strong>${p.name}</strong>
          </button>`,
            )
            .join("") || '<p class="empty-skill">没有上阵的英雄</p>'
        }
      </div>
      <div class="overlay hidden" id="pause-layer">
        <div class="modal">
          <h2>暂停</h2>
          <p>军阵停在原地。撤退不会获得奖赏。</p>
          <div class="row-btns">
            <button type="button" class="btn seal" data-battle="resume">继续战斗</button>
            <button type="button" class="btn ghost" data-battle="flee">撤退</button>
          </div>
        </div>
      </div>
      <div class="overlay hidden" id="result-layer"></div>
    </div>`;
  const b = e.querySelector("#battle-canvas"),
    v = e.querySelector("#skill-bar");
  v.querySelectorAll("canvas.mini").forEach((p, k) => {
    const g = w[k];
    if (!g) return;
    const $ = g.heroId ? C(g.heroId) : void 0;
    $
      ? ge(p, $.troop, $.style, $.id, $.stars)
      : ge(p, g.troop, g.style, void 0, g.stars);
  });
  const battleHint = e.querySelector("#battle-hint");
  function endTutorial(learned) {
    tutorialPending = false;
    battleHint.hidden = true;
    if (learned) {
      t.save.firstSkillLearned = true;
      t.onHint();
    }
  }
  function usePlayerSkill(squadId) {
    if (
      !s &&
      withinBattleRandom(random, () => ye(a, squadId)) &&
      tutorialPending &&
      squadId === tutorialArcher.id
    )
      endTutorial(true);
  }
  function updateTutorial() {
    if (!tutorialPending) return;
    if (a.phase === "end" || !tutorialArcher.heroAlive) {
      endTutorial(false);
      return;
    }
    if (
      tutorialReady ||
      a.phase !== "fight" ||
      a.time < tutorialReadyTime ||
      !ve(a, "enemy").length
    )
      return;
    tutorialReady = true;
    tutorialArcher.morale = 100;
    battleHint.textContent =
      "箭雨已就绪！点击高亮的米蕾头像，或按 " + tutorialKey + " 释放。";
  }
  const M = (p) => {
    const k = p.target.closest("[data-battle]");
    if (!k) return;
    (p.stopPropagation(), ze());
    const g = k.dataset.battle;
    if (g === "pause")
      ((s = !0), e.querySelector("#pause-layer")?.classList.remove("hidden"));
    else if (g === "resume")
      ((s = !1), e.querySelector("#pause-layer")?.classList.add("hidden"));
    else if (g === "flee") (F.click(), t.onAction("flee"));
    else if (g === "speed") {
      o = o === 1 ? 2 : o === 2 ? 3 : 1;
      const $ = e.querySelector("#speed-btn");
      ($ && ($.textContent = "×" + o), F.click(), Tutorial.event("speed", o));
    } else if (g === "skill") {
      const $ = k.dataset.id;
      $ && usePlayerSkill($);
    } else if (g === "copy" && t.challenge && report)
      shareWeeklyReport(t.challenge, report, k);
    else if (g === "share")
      Share.share({ app: typeof ACTIVE_APP !== "undefined" ? ACTIVE_APP : null, kind: "victory", text: Share.victoryText(t.stage && !t.tower && !t.dboss && !t.arena && !t.challenge ? t.stage.id : 0) });
    else
      (g === "next" ||
        g === "retry" ||
        g === "map" ||
        g === "tavern" ||
        g === "formation") &&
        (F.click(), t.onAction(g));
  };
  e.addEventListener("click", M);
  const y = (p) => {
    if (p.key === " ") {
      (p.preventDefault(), (o = o === 1 ? 2 : o === 2 ? 3 : 1));
      const k = e.querySelector("#speed-btn");
      k && (k.textContent = "×" + o);
    } else if (p.key === "Escape")
      ((s = !s),
        e.querySelector("#pause-layer")?.classList.toggle("hidden", !s));
    else if (p.key >= "1" && p.key <= "6") {
      const k = w[Number(p.key) - 1];
      k && usePlayerSkill(k.id);
    }
  };
  window.addEventListener("keydown", y);
  const z = () => {
    const p = e.querySelector("#result-layer");
    if (!p || !p.classList.contains("hidden") || !a.result) return;
    l ||
      ((l = !0),
      (d = t.settle(a.result, (report ??= battleReport(a, a.time, casts)), a)),
      a.result === "win" ? F.win() : F.lose(),
      Tutorial.event("battle-end", a.result));
    const k = a.result === "win",
      g = t.arena
        ? (k ? "敌军防线已被攻破！" : a.timedOut ? "进攻时间已用尽。" : "对方的防守太稳了，调整阵容再来。")
        : t.dboss
        ? "对首领造成的伤害已计入今日累计。"
        : t.tower
        ? k
          ? `第 ${t.tower.floor} 层已攻下。` + (d?.gold ? "" : "")
          : "这一层守军太强了。去练兵营或升级英雄后再来。"
        : t.challenge
        ? a.timedOut
          ? "进攻时间已用尽。"
          : k
            ? "鸦鸣谷已攻下。"
            : "试试另一种阵型，或把技能留到关键时刻。"
        : k && d?.first && t.stage.id === 1
          ? "下一关可以试着换一个阵位，看看哪一路更稳。"
          : k && d?.first && t.stage.id === 4 && !canyonHero(t.save)
            ? "弩手布鲁克可在下一关布阵页免费入伍。"
            : !k && t.stage.id === 5
              ? "试试让布鲁克守后排近位，奥兰移到后排远位。"
              : k
                ? at[t.stage.id % at.length]
                : "试着调整前后排对位，再战一次。",
      $ =
        t.arena
          ? `<div id="arena-result">${ArenaUI.resultHtml(d)}</div>`
          : t.dboss
          ? dbossLootHtml(d)
          : k && d
          ? `<div class="loot"><span>金币 +${d.gold}</span>${d.gems ? `<span>宝石 +${d.gems}</span>` : ""}<em>${t.tower ? (d.first ? "新纪录" : "试炼奖赏") : d.first ? "首通" : "再战奖赏"}</em></div>${d.chestHint ? `<p class="chest-hint">${d.chestHint}</p>` : ""}`
          : "",
      B =
        k && t.tower
          ? '<button type="button" class="btn seal" data-battle="next">下一层</button>'
          : k && !t.challenge && t.stage.id < STAGE_COUNT
          ? '<button type="button" class="btn seal" data-battle="next">下一关</button>'
          : "",
      V = t.challenge
        ? '<button type="button" class="btn gold" data-battle="copy">复制战报</button>'
        : k
          ? ""
          : '<button type="button" class="btn seal" data-battle="formation">调整阵容</button>';
    ((p.innerHTML = `
      <div class="modal ${k ? "win" : "lose"}">
        <h2>${t.dboss ? "挑战结束" : k ? "胜利" : "败北"}</h2>
        <p class="result-lord">领主 ${P(displayLord(t.save))}</p>
        <p>${g}</p>
        ${$}
        ${showBattleReport(report)}
        ${report?.stars && !t.arena ? `<p class="rating-report">${showBattleStars(report.stars)}<small>二星 · 英雄全员存活　三星 · 另有至少半数士兵存活</small></p>` : ""}
        <div class="row-btns">
          ${B}
          ${k ? '<button type="button" class="btn ghost" data-battle="share">分享战果</button>' : ""}
          <button type="button" class="btn ${k || !t.challenge ? "ghost" : "seal"}" data-battle="retry" ${(t.dboss && d && d.left <= 0) || (t.arena && d && d.left <= 0) ? "disabled" : ""}>${t.arena ? "继续挑战" : "再战"}</button>
          ${V}
          <button type="button" class="btn ghost" data-battle="map">${t.arena ? "返回竞技场" : t.dboss ? "返回首领" : t.tower ? "返回试炼塔" : t.challenge ? "返回残局" : "返回征程"}</button>
        </div>
      </div>`),
      p.classList.remove("hidden"),
      v.classList.add("hidden"));
  };
  t.forceOutcome && z();
  const c = () => {
    const p = a.squads.filter((g) => g.side === "enemy" && g.alive).length,
      k = e.querySelector("#enemy-left");
    (k &&
      (k.textContent = `敌军 ${p}${t.challenge ? " · 剩余 " + Math.max(0, Math.ceil(t.challenge.timeLimit - a.time)) + " 秒" : t.dboss ? " · 剩余 " + Math.max(0, Math.ceil(DBOSS_TIME_LIMIT - a.time)) + " 秒 · 伤害 " + Math.round(dbossLiveDamage(a) * 100) + "%" : t.arena ? " · 剩余 " + Math.max(0, Math.ceil(ARENA_TIME_LIMIT - a.time)) + " 秒" : ""}`),
      v.querySelectorAll(".skill-btn").forEach((g) => {
        const $ = a.squads.find((V) => V.id === g.dataset.id);
        if (!$) return;
        g.querySelector(".ring")?.style.setProperty(
          "--p",
          String(Math.floor($.morale)),
        );
        const B = $.heroAlive && $.morale >= 100 && a.phase === "fight" && !s;
        (g.classList.toggle("ready", B),
          g.classList.toggle(
            "tutorial-ready",
            B && tutorialPending && tutorialReady && $.id === tutorialArcher.id,
          ),
          g.classList.toggle("dead", !$.heroAlive),
          (g.disabled = !$.heroAlive));
      }));
  };
  let I = performance.now();
  const L = (p) => {
    if (!n) return;
    const k = Math.min(0.05, (p - I) / 1e3);
    if (((I = p), !s && !t.freeze && !obHold)) {
      let $ = a.phase === "end" ? 0.45 : o;
      if (a.hitstop > 0) {
        a.hitstop -= k;
        $ = 0.04;
      } else if (a.slowmo > 0) {
        a.slowmo -= k;
        $ = Math.min($, 0.28);
      }
      let B = k * $;
      if (random) {
        carry += B;
        while (carry >= 1 / 60) {
          withinBattleRandom(random, () => Tt(a, 1 / 60));
          if (!a.result && a.time >= t.challenge.timeLimit) {
            a.result = "lose";
            a.phase = "end";
            a.timedOut = true;
          }
          if (a.result && !report) report = battleReport(a, a.time, casts);
          carry -= 1 / 60;
        }
      } else
        for (; B > 0;) {
          const V = Math.min(0.034, B);
          Tt(a, V);
          if (((t.dboss && a.time >= DBOSS_TIME_LIMIT) || (t.arena && a.time >= ARENA_TIME_LIMIT)) && !a.result) {
            a.result = "lose";
            a.phase = "end";
            a.timedOut = true;
          }
          if (a.result && !report) report = battleReport(a, a.time, casts);
          B -= V;
        }
      updateTutorial();
      t.onboard && !a.result &&
        a.squads.forEach((q) => {
          q.side === "player" && q.alive && q.maxHp && q.hp < q.maxHp * 0.5 && (q.hp = q.maxHp * 0.5);
        });
      (h > 0 &&
        ((h -= k),
        h <= 0 &&
          (e.querySelector("#battle-hint")?.setAttribute("hidden", ""),
          t.onHint())),
        a.result && ((r += k), r > 1.05 && z()));
    }
    const g = Ha(b);
    if (g) {
      const $ = b.getBoundingClientRect();
      It(g, $.width, $.height, a, t.freeze ? a.time : p / 1e3, {
        hudTop: 46,
        hudBottom: 12,
        hudLeft: 14,
        hudRight: 142,
        zoom: t.zoom,
        reduceMotion: u,
      });
      drawBattleOverlay(g, $.width, $.height, a, k, u);
    }
    (c(),
      e
        .querySelector("#intro-banner")
        ?.classList.toggle("show", a.phase === "intro" && !t.showcase),
      (i = requestAnimationFrame(L)));
  };
  return (
    (i = requestAnimationFrame(L)),
    {
      destroy() {
        ((n = !1),
          cancelAnimationFrame(i),
          e.removeEventListener("click", M),
          window.removeEventListener("keydown", y),
          Je(null));
      },
    }
  );
}
function Ha(e) {
  const t = e.getBoundingClientRect(),
    a = Math.min(2, window.devicePixelRatio || 1),
    n = Math.max(1, Math.round(t.width * a)),
    i = Math.max(1, Math.round(t.height * a));
  (e.width !== n || e.height !== i) && ((e.width = n), (e.height = i));
  const s = e.getContext("2d");
  return s ? (s.setTransform(a, 0, 0, a, 0, 0), s) : null;
}
function P(e) {
  return e.replace(
    /[&<>"']/g,
    (t) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        t
      ] ?? t,
  );
}
function nt(e) {
  const t = [];
  return (
    e.gold && t.push(`${e.gold} 金币`),
    e.gems && t.push(`${e.gems} 宝石`),
    t.join(" · ")
  );
}
function J(e) {
  return `<span class="stars s${e}" aria-label="${e}星">${"★".repeat(e)}${"☆".repeat(Math.max(0, 5 - e))}</span>`;
}
function it() {
  return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#e2b84a"/><circle cx="12" cy="12" r="6.2" fill="none" stroke="#8a6420" stroke-width="1.4"/><path d="M9 12.5h6M12 8.5v7" stroke="#8a6420" stroke-width="1.5" stroke-linecap="round"/></svg>';
}
function st() {
  return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10l4 6-9 11L3 10z" fill="#3ec6c0"/><path d="M7 4l5 6 5-6M3 10h18" fill="none" stroke="#0d3c40" stroke-width="1.2"/></svg>';
}
function ce(e) {
  const t = C(e.defId);
  return t ? X(_(t, e, W[t.troop])) : 0;
}
const Wa = [
  [9, 32],
  [24, 26],
  [39, 34],
  [54, 26],
  [69, 34],
  [86, 28],
  [86, 72],
  [69, 76],
  [54, 70],
  [39, 76],
  [24, 70],
  [9, 74],
];
const CANYON_STAGE = 5;
function canyonHero(save) {
  return save.heroes.find((hero) => hero.defId === "brook");
}

function recruitCanyonHero(save) {
  if (!$e(save, CANYON_STAGE) || canyonHero(save)) return false;
  save.heroes.push({
    uid: rt("campaign-brook"),
    defId: "brook",
    level: 1,
    weapon: 0,
    armor: 0,
    trinket: 0,
    drill: 0,
    extra: 0,
  });
  return true;
}

function canyonFormation(save) {
  const brook = canyonHero(save);
  if (!brook) return null;
  const oran = save.heroes.find(
    (hero) => hero.defId === "oran" && save.formation.includes(hero.uid),
  );
  const nearRear = 3,
    farRear = 5;
  const moves = [[brook.uid, nearRear]];
  if (oran) moves.push([oran.uid, farRear]);

  const plan = [...save.formation];
  for (const [uid] of moves) {
    const current = plan.indexOf(uid);
    if (current >= 0) plan[current] = null;
  }
  const displaced = [];
  for (const [uid, target] of moves) {
    if (plan[target]) displaced.push(plan[target]);
    plan[target] = uid;
  }
  for (const uid of displaced) {
    const empty = plan.indexOf(null);
    if (empty < 0) return null;
    plan[empty] = uid;
  }
  return plan;
}

function atlasRecruitment(hero) {
  if (hero.id === "canglan") return "酒馆招募；也可累计签到七天领取。";
  if (hero.id === "brook")
    return "酒馆招募；解锁第 5 关后，也可在该关布阵页免费邀请。";
  if (bt.includes(hero.id)) return "新档随军，也可通过酒馆招募。";
  return "在酒馆用金币或宝石招募。";
}
function dailyRewardLabel(reward) {
  if (reward.heroId) return `五星 · ${C(reward.heroId).name}`;
  return nt(reward);
}
function dailyLobbyButton(save) {
  const status = dailyStatus(save);
  const claimable = status.canSign || status.orderStatus === "ready";
  return `<button type="button" class="btn ghost daily-launch" data-action="go-daily" data-claimable="${claimable}"><span>七日军礼</span>${claimable ? "<small>奖励可领</small>" : ""}</button>`;
}
class Oa {
  dailyFeedback = null;
  dailyClaiming = false;
  atlasFilter = "all";
  atlasScroll = 0;
  atlasFocus = null;
  constructor(t, a, n) {
    ((this.root = t),
      (this.save = a),
      (this.persist = n),
      this.root.addEventListener("click", this.onClick),
      this.root.addEventListener("input", this.onInput));
  }
  screen = { id: "menu" };
  toast = null;
  toastTimer = 0;
  modal = null;
  sheet = null;
  picked = null;
  trainUid = null;
  stopLoop = null;
  battle = null;
  rewarded = new Set();
  start(t) {
    (t && (this.screen = t),
      this.screen.id === "train" &&
        this.screen.uid &&
        (this.trainUid = this.screen.uid),
      this.render());
  }
  persistSave(resetDaily = false) {
    (this.persist && vt(this.save, resetDaily), yt(this.save.muted));
  }
  goto(t) {
    ((this.sheet = null),
      (this.modal = null),
      (this.screen = t),
      this.render());
  }
  showToast(t) {
    ((this.toast = t),
      window.clearTimeout(this.toastTimer),
      (this.toastTimer = window.setTimeout(() => {
        ((this.toast = null), this.render());
      }, 2200)),
      this.render());
  }
  clearLoops() {
    (this.stopLoop?.(),
      (this.stopLoop = null),
      this.battle?.destroy(),
      (this.battle = null));
  }
  render() {
    this.clearLoops();
    const t = this.screen,
      a =
        t.id === "campaign" ||
        t.id === "tavern" ||
        t.id === "roster" ||
        t.id === "train" ||
        t.id === "tower" ||
        t.id === "dboss" ||
        t.id === "arena" ||
        t.id === "daily",
      n = t.id !== "menu" && t.id !== "battle";
    ((this.root.innerHTML = `
      <div class="shell ${a ? "with-nav" : ""}">
        ${a ? this.nav() : ""}
        <div class="shell-main">
          ${n ? this.topbar() : ""}
          <div class="screen ${t.id === "battle" ? "battle" : ""}" id="screen">${this.body()}</div>
        </div>
        ${this.toast ? `<div class="toast">${P(this.toast)}</div>` : ""}
        ${this.modal ?? ""}
      </div>`),
      this.after());
  }
  topbar() {
    return `<header class="topbar">
      <button type="button" class="linkish" data-action="go-menu">${P(this.save.lord)}</button>
      <div class="res">${this.res()}</div>
    </header>`;
  }
  res() {
    return `<span class="gold">${it()}<b>${this.save.gold}</b></span><span class="gem">${st()}<b>${this.save.gems}</b></span>`;
  }
  nav() {
    const t = this.screen.id,
      a = (n, i, s) =>
        `<button type="button" class="${t === i ? "on" : ""}" data-action="${n}">${s}</button>`;
    return `<nav class="nav">
      ${a("go-campaign", "campaign", "征程")}
      ${a("go-tavern", "tavern", "酒馆")}
      ${a("go-train", "train", "练兵")}
      ${a("go-roster", "roster", "图鉴")}
      ${a("go-daily", "daily", "军礼")}
    </nav>`;
  }
  body() {
    switch (this.screen.id) {
      case "menu":
        return this.viewMenu();
      case "daily":
        return this.viewDaily();
      case "weekly":
        return weeklyView(this.screen.key);
      case "campaign":
        return this.viewCampaign();
      case "tavern":
        return this.viewTavern();
      case "roster":
        return this.viewRoster();
      case "train":
        return this.viewTrain();
      case "hero":
        return this.viewHero(this.screen.uid);
      case "atlas-hero":
        return this.viewUnavailableHero(this.screen.defId);
      case "formation":
        return this.viewFormation(this.screen.stageId);
      case "tower":
        return this.viewTower();
      case "dboss":
        return this.viewDboss();
      case "arena":
        return this.viewArena();
      case "ach":
        return this.viewAch();
      case "battle":
        return "";
    }
  }
  viewDaily() {
    const status = dailyStatus(this.save);
    const sevenDayGift = DAILY_SIGN_REWARDS[6];
    const hero = C(sevenDayGift.heroId);
    const rewardDays = DAILY_SIGN_REWARDS.map((reward, index) => {
      const day = index + 1;
      const state =
        day <= status.signCount
          ? "claimed"
          : day === status.signCount + 1 && status.canSign
            ? "ready"
            : "pending";
      const caption =
        state === "claimed"
          ? "已领取"
          : state === "ready"
            ? "今日可领"
            : "待解锁";
      const icon = reward.heroId
        ? '<span class="daily-star" aria-hidden="true">★</span>'
        : reward.gold
          ? it()
          : st();
      return `<li class="daily-day${reward.heroId ? " daily-day-hero" : ""}" data-day="${day}" data-state="${state}"><span>第 ${day} 天</span>${icon}<strong>${dailyRewardLabel(reward)}</strong><small>${caption}</small></li>`;
    }).join("");
    const signLabel = status.canSign
      ? "领取今日签到"
      : status.signComplete
        ? "已完成七日签到"
        : status.clockBehind
          ? "等待日期恢复"
          : "今日已签到 · 明日再来";
    const orderCopy = {
      pending: "今天还未取得战役胜利。",
      ready: "已完成军令，可以领取奖励。",
      claimed: "今日军令奖励已领取。",
      unavailable: "设备日期恢复后可继续领取。",
    };
    const orderAction =
      status.orderStatus === "pending"
        ? '<button type="button" class="btn ghost" data-action="daily-go-campaign">前往征程</button>'
        : `<button type="button" class="btn gold" data-action="daily-claim-order" ${status.orderStatus === "ready" ? "" : "disabled"}>${status.orderStatus === "claimed" ? "今日已领取" : status.orderStatus === "unavailable" ? "等待日期恢复" : "领取军令奖励"}</button>`;
    return `<section class="daily-screen" aria-labelledby="daily-heading">
      <header class="daily-heading">
        <div><button type="button" class="linkish back" data-action="go-menu">返回首页</button><h2 id="daily-heading" tabindex="-1">七日军礼</h2><p>每天签到一次，累计七天领五星英雄。漏签后可继续累计。</p></div>
        <div class="daily-progress"><span>签到进度</span><strong>${status.signCount} <small>/ 7 天</small></strong><progress max="7" value="${status.signCount}" aria-label="七日签到进度"></progress></div>
      </header>
      ${status.clockBehind ? '<p class="daily-date-note" role="status">设备日期早于上次记录，请恢复日期后再领取。</p>' : ""}
      <ol class="daily-days" role="list" aria-label="签到奖励">${rewardDays}</ol>
      <section class="daily-hero-preview" aria-labelledby="daily-hero-title">
        <canvas class="portrait r${hero.stars}" data-def="${hero.id}" data-w="94" data-h="106" role="img" aria-label="${P(hero.name)}的全身像"></canvas>
        <div><p class="daily-hero-type">第七天奖励</p><h3 id="daily-hero-title">${P(hero.name)} <small>${P(hero.title)} · ${N[hero.troop]}</small></h3>${J(hero.stars)}<p class="daily-duplicate">已拥有苍澜时，第七天改领 ${sevenDayGift.duplicateGems} 宝石。</p></div>
        <button type="button" class="btn seal" data-action="daily-claim-signin" ${status.canSign ? "" : "disabled"}>${signLabel}</button>
      </section>
      <section class="daily-order" data-order-state="${status.orderStatus}" aria-labelledby="daily-order-title">
        <div><h3 id="daily-order-title">今日军令</h3><p>在任意战役关卡胜利一场，额外获得 <strong>${nt(DAILY_ORDER_REWARD)}</strong>。</p><p>${orderCopy[status.orderStatus]}</p></div>
        ${orderAction}
      </section>
      ${this.dailyFeedback ? `<div class="daily-feedback" role="status" tabindex="-1"><span>${P(this.dailyFeedback.text)}</span>${this.dailyFeedback.heroId ? '<button type="button" class="linkish" data-action="daily-view-hero">查看苍澜</button>' : ""}</div>` : ""}
    </section>`;
  }
  async handleDailyAction(action) {
    if (action === "go-daily") {
      this.dailyFeedback = null;
      this.goto({ id: "daily" });
      this.root.querySelector("#daily-heading")?.focus({ preventScroll: true });
      return;
    }
    if (this.screen.id !== "daily") return;
    if (action === "daily-go-campaign") {
      this.goto({ id: "campaign" });
      return;
    }
    if (action === "daily-view-hero") {
      const hero = this.save.heroes.find(
        (entry) => entry.defId === this.dailyFeedback?.heroId,
      );
      if (hero) {
        this.goto({ id: "hero", uid: hero.uid });
        this.root
          .querySelector("#atlas-profile-heading")
          ?.focus({ preventScroll: true });
      }
      return;
    }
    const signin = action === "daily-claim-signin";
    if ((!signin && action !== "daily-claim-order") || this.dailyClaiming)
      return;
    const screen = this.screen;
    this.dailyClaiming = true;
    let result;
    try {
      result = await submitDailyClaim(
        this,
        signin ? claimDailySign : claimDailyOrder,
      );
    } catch {
      result = { reward: null, reason: "save-failed" };
    } finally {
      this.dailyClaiming = false;
    }
    if (this.screen !== screen) return;
    const { reward, reason } = result;
    if (reward) {
      const text = reward.duplicate
        ? `你已拥有苍澜，七日军礼已发放 ${reward.gems} 宝石。`
        : reward.heroId
          ? `五星英雄 ${C(reward.heroId).name} 已加入军队。`
          : `${signin ? "签到成功" : "军令奖励已领取"}，获得 ${nt(reward)}。`;
      this.dailyFeedback = {
        text,
        heroId: reward.duplicate ? null : reward.heroId,
      };
    } else {
      const text =
        reason === "save-failed"
          ? "保存失败，请检查浏览器存储后重试。"
          : "奖励状态已更新，请查看今日进度。";
      this.dailyFeedback = { text };
    }
    this.render();
    this.root.querySelector(".daily-feedback")?.focus();
  }
  startDailyRefresh() {
    const now = new Date();
    const nextDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );
    const screen = this.screen;
    const originalStatus = JSON.stringify(dailyStatus(this.save, now));
    const refresh = () => {
      if (
        this.screen !== screen ||
        JSON.stringify(dailyStatus(this.save)) === originalStatus
      )
        return;
      this.dailyFeedback = null;
      this.render();
    };
    const timer = window.setTimeout(
      refresh,
      nextDay.getTime() - now.getTime() + 80,
    );
    const onStorage = (event) => {
      if (!this.persist || event.key !== pt || !event.newValue) return;
      try {
        mergePersistedDaily(this.save, JSON.parse(event.newValue));
      } catch {
        return;
      }
      refresh();
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", refresh);
    const stopDiorama = this.stopLoop;
    this.stopLoop = () => {
      stopDiorama?.();
      window.clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", refresh);
    };
  }
  viewMenu() {
    const cleared = Le(this.save),
      nextStage = Mt.find((stage) => stage.id === cleared + 1);
    return `<section class="menu">
      <header class="topbar plain">
        <label class="lord">领主
          <input data-bind="lord" maxlength="8" value="${P(this.save.lord)}" aria-label="领主名字" />
        </label>
        <div class="res">${this.res()}</div>
      </header>
      <div class="menu-main">
        <div class="menu-visual"><canvas id="diorama"></canvas></div>
        <div class="menu-copy">
          <div class="brand">
            <div class="seal-mark">岚</div>
            <h1>苍岚军纪</h1>
            <p>艾瑟兰大陆 · 自建军势</p>
          </div>
          <div class="actions">
            <button type="button" class="btn seal" data-action="continue-campaign">${cleared && nextStage ? "继续第 " + nextStage.id + " 关" : cleared ? "查看征程" : "开始第一战"}</button>
            ${nextStage ? '<button type="button" class="btn ghost" data-action="go-campaign">征程地图</button>' : ""}
            <button type="button" class="btn gold" data-action="go-tavern">酒馆招募</button>
            ${dailyLobbyButton(this.save)}
            <button type="button" class="btn ghost" data-action="weekly-open">每周残局</button>
            <button type="button" class="btn ghost" data-action="go-roster">英雄图鉴</button>
            <button type="button" class="btn ghost" data-action="go-train">练兵营</button>
            <button type="button" class="btn tiny" data-action="mute">${this.save.muted ? "声音：关" : "声音：开"}</button>
            <button type="button" class="btn tiny" data-action="reset-ask">重开纪元</button>
          </div>
          <p class="foot">原创奇幻军势 · 进度保存在这台设备</p>
        </div>
      </div>
    </section>`;
  }
  viewCampaign() {
    const t = Math.min(12, Le(this.save) + 1),
      a = Mt.map((n, i) => {
        const [s, o] = Wa[i],
          r = (this.save.clears[String(n.id)] || 0) > 0,
          l = $e(this.save, n.id),
          d = l && n.id === t && !r,
          h = n.enemies.some((u) => u.boss);
        return `<button type="button" class="${["node", l ? "" : "locked", r ? "cleared" : "", d ? "current" : "", h ? "boss" : ""].filter(Boolean).join(" ")}" style="left:${s}%;top:${o}%" data-action="stage" data-id="${n.id}">
        <b>${n.id}</b>
        <small>${P(n.name)}</small>${this.save.stageStars?.[n.id] ? showBattleStars(this.save.stageStars[n.id]) : ""}
      </button>`;
      }).join("");
    return `<section class="campaign">
      <div class="section-head">
        <h2>征程</h2>
        <p>选择关卡，编排军阵后出征。已通过 ${Le(this.save)} / 12</p>
      </div>
      <div class="campaign-body">
        <div class="map">
          <svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M9 32 L24 26 L39 34 L54 26 L69 34 L86 28 L86 72 L69 76 L54 70 L39 76 L24 70 L9 74" />
          </svg>
          ${a}
        </div>
        ${this.sheet ? this.viewSheet(this.sheet) : ""}
      </div>
    </section>`;
  }
  viewSheet(t) {
    const a = fe(t),
      n = $e(this.save, t);
    let i = 0;
    const s = a.enemies
        .map((l) => {
          const d = _(
            {
              name: l.name,
              stars: l.stars,
              troop: l.troop,
              skill: l.skill,
              style: Ce(l.troop, !!l.boss),
            },
            arenaEnemyHero(l, enemyHero(l)),
            W[l.troop],
            !!l.boss,
          );
          return (
            (i += X(enemyScale(d, l))),
            `<div class="mini-face">
        <canvas class="portrait sm r${l.stars}" data-troop="${l.troop}" data-boss="${l.boss ? "1" : "0"}" data-star="${l.stars}" data-w="52" data-h="64"></canvas>
        <b>${P(l.name)}</b>
        <small>${N[l.troop]} · ${l.level}级</small>
      </div>`
          );
        })
        .join(""),
      o = this.save.formation.reduce((l, d) => {
        const h = d ? this.save.heroes.find((f) => f.uid === d) : void 0;
        return l + (h ? ce(h) : 0);
      }, 0),
      r = !(this.save.clears[String(t)] > 0);
    return `<div class="sheet">
      <div class="sheet-card">
        <header>
          <h3>${P(a.name)}</h3>
          <button type="button" class="linkish" data-action="close-sheet">关闭</button>
        </header>
        <p>${P(a.desc)}</p>
        <div class="face-row">${s}</div>
        <p class="power-line">敌方战力 ${i} · 当前阵容 ${o}</p>
        <p class="power-line">${r ? "首通" : "再战"}奖赏 ${it()}${r ? a.gold : a.replayGold} ${st()}${r ? a.gems : a.replayGems}</p>
        <button type="button" class="btn seal" data-action="to-formation" data-id="${t}" ${n ? "" : "disabled"}>进入布阵</button>
      </div>
    </div>`;
  }
  viewTavern() {
    const t = new Set(this.save.heroes.map((n) => n.defId)).size,
      a = [1, 2, 3, 4, 5]
        .map((n) => {
          const i = G.find((s) => s.stars === n);
          return i
            ? `<figure class="rarity-card r${n}">
        <canvas class="portrait sm r${n}" data-def="${i.id}" data-w="52" data-h="64"></canvas>
        <figcaption>${J(n)}<small>${P(i.name)}</small></figcaption>
      </figure>`
            : "";
        })
        .join("");
    return `<section class="tavern">
      <div class="section-head">
        <h2>旅人酒馆</h2>
        <p>炉火边坐着还没入伍的人。已招募 ${t} / ${G.length}</p>
      </div>
      <div class="rarity-row">${a}</div>
      <article class="pull wood">
        <h3>金币招募</h3>
        <p>一星 48% · 二星 32% · 三星 14% · 四星 5% · 五星 1%</p>
        <p class="pity">五星保底还差 ${Math.max(1, ft - this.save.pityGold)} 次</p>
        <button type="button" class="btn gold" data-action="recruit-gold" ${this.save.gold < pe ? "disabled" : ""}>
          招募一名
          <small>${pe} 金币</small>
        </button>
      </article>
      <article class="pull gemcard">
        <h3>宝石招募</h3>
        <p>一星 20% · 二星 27% · 三星 30% · 四星 15% · 五星 8%</p>
        <p class="pity">五星保底还差 ${Math.max(1, ct - this.save.pityGem)} 次</p>
        <button type="button" class="btn seal" data-action="recruit-gems" ${this.save.gems < be ? "disabled" : ""}>
          招募一名
          <small>${be} 宝石</small>
        </button>
      </article>
      <p class="note">重复的英雄换成金币。三星及以上还会升一级。</p>
    </section>`;
  }
  viewRoster() {
    const owned = new Map();
    for (const entry of this.save.heroes) {
      if (
        C(entry.defId) &&
        (!owned.has(entry.defId) || owned.get(entry.defId).level < entry.level)
      )
        owned.set(entry.defId, entry);
    }
    const filters = [
      ["all", "全部", G.length],
      ["owned", "已拥有", owned.size],
      ["unowned", "未拥有", G.length - owned.size],
    ];
    const cards = G.map((hero) => ({ hero, entry: owned.get(hero.id) }))
      .filter(
        ({ entry }) =>
          this.atlasFilter === "all" ||
          Boolean(entry) === (this.atlasFilter === "owned"),
      )
      .sort(
        (a, b) =>
          Number(Boolean(b.entry)) - Number(Boolean(a.entry)) ||
          b.hero.stars - a.hero.stars ||
          (b.entry?.level ?? 0) - (a.entry?.level ?? 0),
      );
    return `<section class="roster hero-atlas" aria-labelledby="atlas-heading">
      <header class="atlas-header">
        <h2 id="atlas-heading">英雄图鉴</h2>
        <p class="atlas-collection">已收录 <strong>${owned.size}</strong> / ${G.length}</p>
      </header>
      <div class="atlas-filters" role="group" aria-label="按拥有状态筛选英雄">
        ${filters.map(([id, label, count]) => `<button type="button" data-action="atlas-filter" data-id="${id}" aria-pressed="${this.atlasFilter === id}">${label} <span>${count}</span></button>`).join("")}
      </div>
      <div class="atlas-grid" aria-label="英雄列表">
        ${
          cards
            .map(
              ({
                hero,
                entry,
              }) => `<button type="button" class="atlas-card r${hero.stars}" data-action="atlas-open" data-id="${hero.id}" data-owned="${Boolean(entry)}">
          <canvas class="atlas-thumb r${hero.stars}" data-def="${hero.id}" data-w="72" data-h="88" aria-hidden="true"></canvas>
          <span class="atlas-card-copy">
            <strong>${P(hero.name)}</strong>
            <span class="atlas-card-role">${P(hero.title)} · ${N[hero.troop]}</span>
            ${J(hero.stars)}
            <span class="atlas-status ${entry ? "owned" : "unowned"}">${entry ? `已拥有 · ${entry.level} 级` : "未拥有"}</span>
          </span>
        </button>`,
            )
            .join("") || '<p class="atlas-empty">此筛选下暂无英雄。</p>'
        }
      </div>
    </section>`;
  }
  viewUnavailableHero(defId) {
    const hero = C(defId);
    if (!hero)
      return '<button type="button" class="linkish back" data-action="atlas-back">返回图鉴</button><p class="note">找不到这位英雄。</p>';
    const stats = _(
      hero,
      { level: 1, weapon: 0, armor: 0, trinket: 0, drill: 0, extra: 0 },
      W[hero.troop],
    );
    const skill = ne[hero.skill];
    return `<section class="detail atlas-detail" aria-labelledby="atlas-profile-heading">
      <button type="button" class="linkish back" data-action="atlas-back">返回图鉴</button>
      <div class="atlas-profile">
        <canvas class="atlas-portrait portrait r${hero.stars}" data-def="${hero.id}" data-w="230" data-h="270" role="img" aria-label="${P(hero.name)}的全身像"></canvas>
        <div class="atlas-profile-copy">
          <span class="atlas-status unowned">未拥有</span>
          <h2 id="atlas-profile-heading" tabindex="-1">${P(hero.name)}</h2>
          <p class="atlas-profile-type">${P(hero.title)} · ${N[hero.troop]} ${J(hero.stars)}</p>
          <p class="atlas-profile-trait">${At[hero.troop]}</p>
          <p class="atlas-profile-story">${P(hero.blurb)}</p>
          <h3>技能 · ${skill.name}</h3>
          <p>${skill.desc}</p>
          ${Pe[hero.troop].length ? `<p class="atlas-profile-trait">克制 ${Pe[hero.troop].map((troop) => N[troop]).join("、")}</p>` : ""}
          <h3>1 级基础属性</h3>
          <dl class="atlas-stats">
            <div><dt>生命</dt><dd>${Math.round(stats.hp)}</dd></div>
            <div><dt>攻击</dt><dd>${Math.round(stats.atk)}</dd></div>
            <div><dt>防御</dt><dd>${Math.round(stats.def)}</dd></div>
            <div><dt>战力</dt><dd>${X(stats)}</dd></div>
          </dl>
          <h3>招募来源</h3>
          <p>${atlasRecruitment(hero)}</p>
          <div class="atlas-profile-actions">
            <button type="button" class="btn gold" data-action="go-tavern">前往酒馆</button>
            ${hero.id === "brook" && $e(this.save, 5) ? '<button type="button" class="btn ghost" data-action="atlas-brook">前往第 5 关布阵</button>' : ""}
          </div>
        </div>
      </div>
    </section>`;
  }
  restoreAtlasPosition() {
    const grid = this.root.querySelector(".atlas-grid");
    if (!grid) return;
    grid.scrollTop = this.atlasScroll;
    if (!this.atlasFocus) return;
    const id = this.atlasFocus;
    this.atlasFocus = null;
    const candidate = Array.from(
      grid.querySelectorAll('[data-action="atlas-open"]'),
    ).find((button) => button.dataset.id === id);
    const filter = this.root.querySelector(
      '[data-action="atlas-filter"][aria-pressed="true"]',
    );
    (candidate ?? filter)?.focus({ preventScroll: true });
  }
  handleAtlasAction(action, id) {
    if (action === "atlas-filter") {
      if (
        this.screen.id !== "roster" ||
        !["all", "owned", "unowned"].includes(id) ||
        id === this.atlasFilter
      )
        return;
      this.atlasFilter = id;
      this.atlasScroll = 0;
      this.render();
      this.root
        .querySelector('[data-action="atlas-filter"][aria-pressed="true"]')
        ?.focus();
    } else if (action === "atlas-open") {
      if (this.screen.id !== "roster" || !C(id)) return;
      const owned = this.save.heroes
        .filter((hero) => hero.defId === id)
        .sort((a, b) => b.level - a.level)[0];
      this.atlasScroll = this.root.querySelector(".atlas-grid")?.scrollTop ?? 0;
      this.atlasFocus = id;
      this.goto(
        owned
          ? { id: "hero", uid: owned.uid }
          : { id: "atlas-hero", defId: id },
      );
      this.root
        .querySelector("#atlas-profile-heading")
        ?.focus({ preventScroll: true });
    } else if (action === "atlas-back") {
      this.goto({ id: "roster" });
    } else if (
      action === "atlas-brook" &&
      this.screen.id === "atlas-hero" &&
      this.screen.defId === "brook" &&
      $e(this.save, 5)
    ) {
      this.goto({ id: "formation", stageId: 5 });
    }
  }
  viewTrain() {
    const t = this.save.heroes.slice().sort((o, r) => {
      const l = C(o.defId);
      return (C(r.defId)?.stars ?? 0) - (l?.stars ?? 0) || r.level - o.level;
    });
    (!this.trainUid || !t.some((o) => o.uid === this.trainUid)) &&
      (this.trainUid = t[0]?.uid ?? null);
    const a = t
        .map((o) => {
          const r = C(o.defId);
          if (!r) return "";
          const l = ue(r.stars, W[r.troop].soldiers, o.extra);
          return `<button type="button" class="hero-row r${r.stars} ${o.uid === this.trainUid ? "on" : ""}" data-action="select-train" data-uid="${o.uid}">
        <canvas class="portrait r${r.stars}" data-def="${r.id}" data-w="48" data-h="60"></canvas>
        <span>
          <b>${P(r.name)} ${J(r.stars)}</b>
          <small>${N[r.troop]} · 部众 ${l} · 操练 ${o.drill}</small>
        </span>
      </button>`;
        })
        .join(""),
      n = t.find((o) => o.uid === this.trainUid),
      i = n ? C(n.defId) : void 0;
    let s = '<p class="note">名册里还没有英雄。</p>';
    if (n && i) {
      const o = W[i.troop],
        r = o.soldiers,
        l = we(i.stars),
        d = ue(i.stars, r, n.extra),
        h = _(i, n, o),
        f = ut(n.extra, r, l),
        u = mt(n.drill),
        w = f ? _(i, { ...n, extra: n.extra + 1 }, o) : null,
        b = u ? _(i, { ...n, drill: n.drill + 1 }, o) : null,
        v = (M) => !!M && this.save.gold >= M.gold && this.save.gems >= M.gems;
      s = `<div class="train-head">
          <canvas class="portrait r${i.stars}" data-def="${i.id}" data-w="64" data-h="78"></canvas>
          <div>
            <h2>${P(i.name)} ${J(i.stars)}</h2>
            <p>${N[i.troop]} · ${n.level}级 · 战力 ${X(h)}</p>
            <p>部众 ${d} / ${l}（基础 ${Math.min(r, l)}） · 操练 ${n.drill} / ${Oe}</p>
          </div>
        </div>
        <div class="train-cards">
          <article class="train-card">
            <h3>扩编</h3>
            <p>当前 ${d} 人。每多一人，全队生命和攻击按人数增加。</p>
            ${
              w
                ? `<p>生命 ${Math.round(h.hp)} → ${Math.round(w.hp)}<br>攻击 ${Math.round(h.atk)} → ${Math.round(w.atk)}<br>战力 ${X(h)} → ${X(w)}</p>
            <button type="button" class="btn gold" data-action="train-expand" data-uid="${n.uid}" ${v(f) ? "" : "disabled"}>扩编一人<small>${f ? nt(f) : ""}</small></button>`
                : '<p>这部已经满编。</p><button type="button" class="btn gold" disabled>已到星级上限</button>'
            }
          </article>
          <article class="train-card">
            <h3>操练</h3>
            <p>当前 ${n.drill} 级，攻击和生命 +${Math.round(n.drill * 8)}%。</p>
            ${
              b
                ? `<p>下一级 +8%。<br>生命 ${Math.round(h.hp)} → ${Math.round(b.hp)}<br>攻击 ${Math.round(h.atk)} → ${Math.round(b.atk)}<br>战力 ${X(h)} → ${X(b)}</p>
            <button type="button" class="btn seal" data-action="train-drill" data-uid="${n.uid}" ${v(u) ? "" : "disabled"}>操练一级<small>${u ? nt(u) : ""}</small></button>`
                : '<p>操练已经到顶。</p><button type="button" class="btn seal" disabled>已满十级</button>'
            }
          </article>
        </div>`;
    }
    return `<section class="train">
      <div class="section-head"><h2>练兵营</h2><p>点一位英雄，再选择扩编或操练。靠后的档位要花宝石。</p></div>
      <div class="train-list">${a}</div>
      <div class="train-panel">${s}</div>
    </section>`;
  }
  viewHero(t) {
    const a = this.save.heroes.find((d) => d.uid === t);
    if (!a) return '<p class="note">找不到这位英雄。</p>';
    const n = C(a.defId);
    if (!n) return '<p class="note">兵册里没有这份记录。</p>';
    const i = _(n, a, W[n.troop]),
      s = a.level < x ? _(n, { ...a, level: a.level + 1 }, W[n.troop]) : null,
      o = Pe[n.troop],
      r = (d, h) => {
        const f = a[d],
          u = f >= ht,
          w = Ae(f);
        return `<button type="button" class="equip" data-action="equip" data-uid="${t}" data-slot="${d}" ${u || this.save.gold < w ? "disabled" : ""}>
        <b>${h} +${f}</b>
        <small>${u ? "已满级" : w + " 金币"}</small>
      </button>`;
      },
      l = Ie(a.level);
    return `<section class="detail">
      <button type="button" class="linkish back" data-action="atlas-back">返回图鉴</button>
      <div class="detail-top">
        <canvas class="portrait lg r${n.stars}" data-def="${n.id}" data-w="150" data-h="180"></canvas>
        <div>
          <h2 id="atlas-profile-heading" tabindex="-1">${P(n.name)}</h2>
          <p>${J(n.stars)} ${P(n.title)}</p>
          <p class="atlas-status owned">已拥有 · ${a.level} 级</p>
          <p>${N[n.troop]} · ${At[n.troop]}</p>
          <p class="blurb">${P(n.blurb)}</p>
        </div>
      </div>
      <div class="stat-grid">
        <span>生命 ${Math.round(i.hp)}${s ? ` → ${Math.round(s.hp)}` : ""}</span>
        <span>攻击 ${Math.round(i.atk)}${s ? ` → ${Math.round(s.atk)}` : ""}</span>
        <span>防御 ${Math.round(i.def)}${s ? ` → ${Math.round(s.def)}` : ""}</span>
        <span>战力 ${X(i)}</span>
      </div>
      <p class="note">技能「${ne[n.skill].name}」：${ne[n.skill].desc}</p>
      <p class="note">招募来源　${atlasRecruitment(n)}</p>
      <p class="note">${o.length ? "克制 " + o.map((d) => N[d]).join("、") : "不克制特定兵种，负责治疗与续航。"}</p>
      <button type="button" class="btn ghost" data-action="go-train" data-uid="${t}">去练兵营</button>
      <button type="button" class="btn gold" data-action="level-up" data-uid="${t}" ${a.level >= x || this.save.gold < l ? "disabled" : ""}>
        ${a.level >= x ? "已满级" : `升级到 ${a.level + 1} 级`}
        <small>${a.level >= x ? "" : l + " 金币"}</small>
      </button>
      <div class="equip-row">
        ${r("weapon", "武器")}
        ${r("armor", "铠甲")}
        ${r("trinket", "护符")}
      </div>
    </section>`;
  }
  viewFormationIntel(stage) {
    const enemyTroops = new Set(stage.enemies.map((enemy) => enemy.troop));
    const enemyLine = (label, rank) => {
      const units = stage.enemies.filter(
        (enemy) => ae[enemy.slot].rank === rank,
      );
      if (!units.length) return "";
      const labels = units
        .map(
          (enemy) =>
            `<span class="formation-enemy-unit${enemy.boss ? " leader" : ""}" title="${P(enemy.name)} · ${enemy.level} 级">${N[enemy.troop]}${enemy.boss ? " · 首领" : ""}</span>`,
        )
        .join("");
      return `<div class="formation-enemy-line"><strong>${label}</strong>${labels}</div>`;
    };

    const ownedTroops = new Set(
      this.save.heroes.map((hero) => C(hero.defId)?.troop),
    );
    const matches = Object.entries(Pe).flatMap(([troop, advantages]) => {
      if (!ownedTroops.has(troop)) return [];
      const relevant = advantages.filter((advantage) =>
        enemyTroops.has(advantage),
      );
      return relevant.length
        ? [
            `${N[troop]}克制${relevant.map((advantage) => N[advantage]).join("、")}`,
          ]
        : [];
    });
    let advice = matches.length
      ? matches.join(" · ")
      : "将步兵编在前排，给远程部队留出输出位置。";
    let action = "";
    if (stage.id === CANYON_STAGE && $e(this.save, stage.id)) {
      advice =
        "弩手克制骑兵和骑射。推荐布鲁克放后排 · 近，奥兰若上阵则放后排 · 远。";
      if (!canyonHero(this.save)) {
        action =
          '<button type="button" class="btn gold" data-action="recruit-canyon-hero">免费邀请布鲁克入伍</button>';
      } else {
        const plan = canyonFormation(this.save);
        if (!plan) advice += "当前阵容已满，可以手动腾出一位。";
        else if (
          plan.some((uid, index) => uid !== this.save.formation[index])
        ) {
          action =
            '<button type="button" class="btn ghost" data-action="apply-canyon-formation">采用推荐站位</button>';
        }
      }
    }

    return `<aside class="formation-intel" aria-label="敌军与对策">
    <div class="formation-enemy-lines">
      ${enemyLine("敌军前排", 0)}${enemyLine("敌军后排", 1)}
    </div>
    <div class="formation-advice"><p>${advice}</p>${action}</div>
  </aside>`;
  }
  viewFormation(t) {
    const a = fe(t),
      n = ae
        .map((r, l) => {
          const d = this.save.formation[l],
            h = d ? this.save.heroes.find((u) => u.uid === d) : void 0,
            f = h ? C(h.defId) : void 0;
          return `<button type="button" class="slot ${d && d === this.picked ? "on" : ""}" data-action="slot" data-slot="${l}">
        <small>${r.name}</small>
        ${f && h ? `<b>${P(f.name)}</b><em>${N[f.troop]} · 战力 ${ce(h)}</em>` : '<b class="dim">空位</b>'}
        <span class="slot-hint">${r.hint}</span>
      </button>`;
        })
        .join(""),
      i = this.save.heroes
        .map((r) => {
          const l = C(r.defId);
          if (!l) return "";
          const d = this.save.formation.includes(r.uid);
          return `<button type="button" class="pick ${this.picked === r.uid ? "on" : ""}" data-action="pick" data-uid="${r.uid}">
        <canvas class="portrait xs r${l.stars}" data-def="${l.id}" data-w="48" data-h="58"></canvas>
        <b>${P(l.name)}</b>
        ${J(l.stars)}
        <small>${d ? "已上阵" : N[l.troop]}</small>
      </button>`;
        })
        .join(""),
      s = this.save.formation.reduce((r, l) => {
        const d = l ? this.save.heroes.find((h) => h.uid === l) : void 0;
        return r + (d ? ce(d) : 0);
      }, 0),
      o = this.picked
        ? C(this.save.heroes.find((r) => r.uid === this.picked)?.defId ?? "")
        : void 0;
    return `<section class="formation">
      <div class="section-head">
        <h2>布阵 · ${P(a.name)}</h2>
        <p>${o ? `已选择 ${o.name}，点阵位放入` : "先点英雄，再点阵位。点已上阵的位置可撤下。"}</p>
      </div>
      ${this.viewFormationIntel(a)}
      <div class="parade"><canvas id="parade"></canvas></div>
      <div class="slot-grid">${n}</div>
      <div class="picker">${i}</div>
      <div class="form-bar">
        <button type="button" class="btn ghost" data-action="${t >= ARENA_ID_BASE ? "go-arena" : t >= DBOSS_ID_BASE ? "go-dboss" : t > TOWER_ID_BASE ? "go-tower" : "go-campaign"}">返回</button>
        <strong>战力 ${s}</strong>
        <button type="button" class="btn seal" data-action="start-battle" data-id="${t}">${t >= ARENA_ID_BASE ? "保存并返回" : "开战"}</button>
      </div>
    </section>`;
  }
  after() {
    Ext.afterRender(this);
    if (this.screen.id === "roster") this.restoreAtlasPosition();
    if (
      (this.paintCanvases(this.root),
      this.screen.id === "menu" && this.startDiorama(),
      (this.screen.id === "daily" || this.screen.id === "menu") &&
        this.startDailyRefresh(),
      this.screen.id === "formation" && this.startParade(this.screen.stageId),
      this.screen.id === "campaign" &&
        this.root
          .querySelector(".node.current")
          ?.scrollIntoView({ block: "center" }),
      this.screen.id === "battle")
    ) {
      const challenge = this.screen.challenge;
      const tower = this.screen.tower;
      const dboss = this.screen.dboss;
      const arena = this.screen.arena;
      const t = this.root.querySelector("#screen"),
        a = arena ? arena.stage : challenge?.stage ?? (dboss ? currentDailyBoss(this.save) : tower ? towerStage(tower.floor) : fe(this.screen.stageId)),
        n = `${a.id}:${Date.now()}`;
      const startedAt = performance.now();
      arena || Analytics.track(dboss ? "dboss_start" : tower ? "tower_start" : challenge ? "weekly_start" : "stage_start", dboss ? { boss: dbossDef().key, level: a.dboss.level, attempt: dbossStatus(this.save).used } : tower ? { floor: tower.floor } : { stage: a.id });
      this.battle = Ea(t, {
        save: challenge?.save ?? this.save,
        stage: a,
        challenge,
        tower,
        dboss,
        arena,
        showcase: this.screen.showcase,
        freeze: this.screen.freeze,
        hold: this.screen.hold,
        onboard: this.screen.onboard,
        seed: this.screen.seed,
        forceOutcome: this.screen.forceOutcome,
        zoom: this.screen.zoom,
        settle: (i, report, battle) => {
          const seconds = Math.round((performance.now() - startedAt) / 100) / 10;
          if (arena) return ArenaUI.settle(this, arena, i, battle);
          if (dboss) {
            const r = settleDboss(this.save, battle);
            Analytics.track("dboss_end", { boss: dbossDef().key, pct: Math.round(r.frac * 100), total: Math.round(r.total * 100), gold: r.gold, gems: r.gems, killed: r.killed, seconds });
            this.persistSave();
            (r.gold || r.gems) && Sound.sfx.gold();
            return r;
          }
          if (challenge) {
            Analytics.track("weekly_end", { result: i, stars: report.stars, seconds });
            weeklyBest(challenge.key, report);
            return null;
          }
          if (tower) {
            Analytics.track(i === "win" ? "tower_win" : "tower_lose", { floor: tower.floor, seconds });
            if (i !== "win" || this.rewarded.has(n)) return null;
            this.rewarded.add(n);
            const r = settleTower(this.save, tower.floor);
            this.persistSave();
            r.gold && Sound.sfx.gold();
            return r;
          }
          if (!this.screen.showcase && !this.screen.forceOutcome)
            Analytics.track(i === "win" ? "stage_win" : "stage_lose", { stage: a.id, stars: report.stars, seconds });
          if (i !== "win" || this.rewarded.has(n)) return null;
          this.rewarded.add(n);
          const s = ma(this.save, a);
          bumpStat(this.save, "wins");
          if (!this.screen.showcase && !this.screen.forceOutcome)
            recordDailyCampaignWin(this.save);
          const stars = (this.save.stageStars ??= {});
          const chapter = chapterOf(a.id);
          const before = chapterStars(this.save, chapter);
          stars[a.id] = Math.max(stars[a.id] ?? 0, report.stars);
          const after = chapterStars(this.save, chapter);
          const tier = CHEST_TIERS.findIndex((c, idx) => before < c.need && after >= c.need && !this.save.chests?.[chestKey(chapter.id, idx)]);
          if (tier >= 0) s.chestHint = `${chapter.short}星级宝箱（${CHEST_TIERS[tier].need} 星）可以开启了！`;
          Sound.sfx.gold();
          return (this.persistSave(), s);
        },
        onHint: () => {
          ((this.save.seenHint = !0), this.persistSave());
        },
        onAction: (i) => {
          if (arena) {
            if (i === "formation") this.goto({ id: "formation", stageId: ARENA_ID_BASE });
            else ArenaUI.open(this, i === "retry" ? "opponents" : null);
            return;
          }
          if (dboss) {
            if (i === "retry") this.startDboss();
            else if (i === "formation") this.goto({ id: "formation", stageId: DBOSS_ID_BASE });
            else this.goto({ id: "dboss" });
            return;
          }
          if (tower) {
            if (i === "next") this.startTower(tower.floor + 1);
            else if (i === "retry") this.startTower(tower.floor);
            else if (i === "formation") this.goto({ id: "tower" });
            else this.goto({ id: "tower" });
            return;
          }
          if (challenge) {
            if (i === "retry")
              this.goto({ id: "battle", stageId: 5, challenge });
            else if (i === "map" || i === "flee")
              this.goto({ id: "weekly", key: challenge.key });
            return;
          }
          if (i === "formation") {
            this.goto({ id: "formation", stageId: a.id });
            return;
          }
          i === "flee"
            ? (this.showToast("已撤退，没有奖赏"),
              this.goto({ id: "campaign" }))
            : i === "map"
              ? this.goto({ id: "campaign" })
              : i === "tavern"
                ? this.goto({ id: "tavern" })
                : i === "retry"
                  ? this.goto({ id: "battle", stageId: a.id })
                  : i === "next" &&
                    this.goto({
                      id: "formation",
                      stageId: Math.min(STAGE_COUNT, a.id + 1),
                    });
        },
      });
    }
  }
  afterHook() {}
  paintCanvases(t) {
    (t.querySelectorAll("canvas[data-def]").forEach((a) => {
      const n = C(a.dataset.def ?? "");
      n && ge(a, n.troop, n.style, n.id, n.stars);
    }),
      t.querySelectorAll("canvas[data-troop]").forEach((a) => {
        const n = a.dataset.troop;
        ge(
          a,
          n,
          Ce(n, a.dataset.boss === "1"),
          void 0,
          Number(a.dataset.star || 2),
        );
      }));
  }
  startDiorama() {
    const t = this.root.querySelector("#diorama");
    if (!t) return;
    const a = [
      G.find((o) => o.id === "tobin"),
      G.find((o) => o.id === "milei"),
      G.find((o) => o.id === "duncan"),
      G.find((o) => o.id === "oran"),
      G.find((o) => o.id === "grom"),
    ];
    let n = 0,
      i = !0;
    const s = (o) => {
      if (!i) return;
      const r = t.getBoundingClientRect(),
        l = Math.min(2, window.devicePixelRatio || 1),
        d = Math.max(1, r.width),
        h = Math.max(1, r.height);
      ((t.width = Math.round(d * l)), (t.height = Math.round(h * l)));
      const f = t.getContext("2d");
      if (f && d > 2) {
        f.setTransform(l, 0, 0, l, 0, 0);
        const u = o / 1e3;
        wt(f, d, h, "field", u);
        const w = Math.max(0.55, Math.min(1.15, h / 220));
        a.forEach((b, v) => {
          const M = ((u * 36 + v * (d / 5)) % (d + 90)) - 40,
            y = h * (0.72 + (v % 2) * 0.1);
          (f.save(),
            f.translate(M, y),
            f.scale(w, w),
            ke.draw(f, {
              troop: b.troop,
              style: b.style,
              heroId: b.id,
              hero: !0,
              pose: { anim: "walk", t: (u * 1.6 + v * 0.2) % 1, time: u },
            }),
            f.restore());
        });
      }
      n = requestAnimationFrame(s);
    };
    ((n = requestAnimationFrame(s)),
      (this.stopLoop = () => {
        ((i = !1), cancelAnimationFrame(n));
      }));
  }
  startParade(t) {
    const a = this.root.querySelector("#parade");
    if (!a) return;
    const n = fe(t),
      i = Pt(this.save, n, { preview: !0 });
    let s = 0,
      o = !0;
    const r = (l) => {
      if (!o) return;
      const d = a.getBoundingClientRect(),
        h = Math.min(2, window.devicePixelRatio || 1);
      ((a.width = Math.max(1, Math.round(d.width * h))),
        (a.height = Math.max(1, Math.round(d.height * h))));
      const f = a.getContext("2d");
      (f &&
        d.width > 2 &&
        (f.setTransform(h, 0, 0, h, 0, 0),
        It(f, d.width, d.height, i, l / 1e3, { hudTop: 6, hudBottom: 6 })),
        (s = requestAnimationFrame(r)));
    };
    ((s = requestAnimationFrame(r)),
      (this.stopLoop = () => {
        ((o = !1), cancelAnimationFrame(s));
      }));
  }
  onInput = (t) => {
    const a = t.target;
    a.dataset.bind === "lord" &&
      ((this.save.lord = a.value.slice(0, 8) || "领主"), this.persistSave());
  };
  onClick = (t) => {
    const a = t.target.closest("[data-action]");
    if (!a || !this.root.contains(a)) return;
    const n = a.dataset.action;
    if (!n || n === "noop") return;
    (ze(), n !== "slot" && n !== "pick" && F.click());
    if (Ext.handleAction(this, n, a)) return;
    const i = a.dataset.id,
      s = a.dataset.uid;
    if (n === "go-daily" || n.startsWith("daily-")) {
      this.handleDailyAction(n);
      return;
    }
    if (n.startsWith("atlas-")) {
      this.handleAtlasAction(n, i);
      return;
    }
    if (n === "weekly-open") this.goto({ id: "weekly", key: weeklySeed() });
    else if (
      n === "weekly-start" &&
      this.screen.id === "weekly" &&
      (i === "cover" || i === "wide")
    ) {
      this.goto({
        id: "battle",
        stageId: 5,
        challenge: weeklyBattle(this.screen.key, i, this.save.muted),
      });
    } else if (n === "go-menu") this.goto({ id: "menu" });
    else if (n === "continue-campaign") {
      const cleared = Le(this.save),
        nextStage = Mt.find((stage) => stage.id === cleared + 1);
      if (!nextStage) this.goto({ id: "campaign" });
      else if (!cleared && this.save.formation.some(Boolean) && this.save.tutorial?.done)
        this.startBattle(nextStage.id);
      else this.goto({ id: "formation", stageId: nextStage.id });
    } else if (n === "recruit-canyon-hero") {
      if (
        this.screen.id !== "formation" ||
        this.screen.stageId !== CANYON_STAGE
      )
        return;
      if (!recruitCanyonHero(this.save)) return;
      this.persistSave();
      F.recruit();
      this.showToast("布鲁克已入伍，可手动调整或采用推荐站位");
    } else if (n === "apply-canyon-formation") {
      if (
        this.screen.id !== "formation" ||
        this.screen.stageId !== CANYON_STAGE
      )
        return;
      const plan = canyonFormation(this.save);
      if (!plan) return;
      this.save.formation = plan;
      this.picked = null;
      this.persistSave();
      this.showToast("已调整站位");
    } else if (n === "go-campaign") this.goto({ id: "campaign" });
    else if (n === "go-tavern") this.goto({ id: "tavern" });
    else if (n === "go-roster") this.goto({ id: "roster" });
    else if (n === "go-train")
      (s && (this.trainUid = s), this.goto({ id: "train", uid: s }));
    else if (n === "select-train" && s) ((this.trainUid = s), this.render());
    else if (n === "train-expand" && s) this.train(s, "expand");
    else if (n === "train-drill" && s) this.train(s, "drill");
    else if (n === "open-hero" && s) this.goto({ id: "hero", uid: s });
    else if (n === "stage" && i) {
      const o = Number(i);
      if (!$e(this.save, o)) {
        this.showToast("需先通过上一关");
        return;
      }
      ((this.sheet = o), this.render());
    } else
      n === "close-sheet"
        ? ((this.sheet = null), this.render())
        : n === "to-formation" && i
          ? this.goto({ id: "formation", stageId: Number(i) })
          : n === "recruit-gold" || n === "recruit-gems"
            ? this.recruit(n === "recruit-gold" ? "gold" : "gems")
            : n === "close-modal"
              ? ((this.modal = null), this.render())
              : n === "level-up" && s
                ? this.level(s)
                : n === "equip" && s && a.dataset.slot
                  ? this.equip(s, a.dataset.slot)
                  : n === "pick" && s
                    ? ((this.picked = this.picked === s ? null : s),
                      this.render())
                    : n === "slot" && a.dataset.slot
                      ? this.assignSlot(Number(a.dataset.slot))
                      : n === "start-battle" && i
                        ? this.startBattle(Number(i))
                        : n === "mute"
                          ? ((this.save.muted = !this.save.muted),
                            this.persistSave(),
                            this.render())
                          : n === "reset-ask"
                            ? ((this.modal = `<div class="modal-back" data-action="close-modal"><div class="modal" data-action="noop">
        <h2>重开纪元</h2>
        <p>本地存档会被抹掉，英雄、金币和关卡进度都回到最初。</p>
        <div class="row-btns">
          <button type="button" class="btn seal" data-action="reset-yes">确定重开</button>
          <button type="button" class="btn ghost" data-action="close-modal">留下</button>
        </div>
      </div></div>`),
                              this.render())
                            : n === "reset-yes" &&
                              ((this.save = q()),
                              this.persistSave(true),
                              this.goto({ id: "menu" }));
  };
  recruit(t) {
    const a = da(this.save, t);
    if (a === "poor") {
      this.showToast(t === "gold" ? "金币不足" : "宝石不足");
      return;
    }
    (this.persistSave(), F.recruit());
    const n = a.def,
      i = a.duplicate ? "旧识重逢" : "新同伴入伍",
      s = a.duplicate
        ? `已拥有${n.name}，转化为 ${a.goldGain} 金币${a.leveled ? "，并升了一级" : ""}。`
        : `${n.name}加入了军势。${n.blurb}`;
    ((this.modal = `<div class="modal-back" data-action="close-modal"><div class="modal reveal" data-action="noop">
      <p class="eyebrow">${i}</p>
      <canvas class="portrait lg center r${n.stars}" data-def="${n.id}" data-w="150" data-h="180"></canvas>
      <h2>${P(n.name)} ${J(n.stars)}</h2>
      <p>${P(n.title)} · ${N[n.troop]}</p>
      <p>${P(s)}</p>
      <p class="note">技能「${ne[n.skill].name}」</p>
      <button type="button" class="btn seal" data-action="close-modal">收入名册</button>
    </div></div>`),
      this.render());
  }
  train(t, a) {
    const n = this.save.heroes.find((s) => s.uid === t);
    if (!(n && (a === "expand" ? ca(this.save, n) : ua(this.save, n)))) {
      this.showToast("资源不足，或已经练到头");
      return;
    }
    (Analytics.track("train", { kind: a, hero: n.defId, extra: n.extra, drill: n.drill }),
      bumpStat(this.save, "trains"),
      Sound.sfx.train(),
      (this.trainUid = t), this.persistSave(), this.render());
  }
  level(t) {
    const a = this.save.heroes.find((n) => n.uid === t);
    if (!a || !ha(this.save, a)) {
      this.showToast("金币不足或已满级");
      return;
    }
    (Sound.sfx.train(), bumpStat(this.save, "levelUps"), Analytics.track("level_up", { hero: a.defId, level: a.level }), this.persistSave(), this.render());
  }
  equip(t, a) {
    const n = this.save.heroes.find((i) => i.uid === t);
    if (!n || !fa(this.save, n, a)) {
      this.showToast("金币不足或装备已满");
      return;
    }
    (this.persistSave(), this.render());
  }
  assignSlot(t) {
    (this.picked
      ? ((this.save.formation = this.save.formation.map((a) =>
          a === this.picked ? null : a,
        )),
        (this.save.formation[t] = this.picked),
        (this.picked = null))
      : this.save.formation[t] && (this.save.formation[t] = null),
      this.persistSave(),
      this.render());
  }
  startBattle(t) {
    if (t >= ARENA_ID_BASE) return ArenaUI.open(this, "opponents", !0);
    if (t >= DBOSS_ID_BASE) return this.startDboss();
    if (t > TOWER_ID_BASE) return this.startTower(t - TOWER_ID_BASE);
    if (!this.save.formation.some(Boolean)) {
      this.showToast("请至少派出一名英雄");
      return;
    }
    (this.persistSave(), this.goto({ id: "battle", stageId: t }));
  }
  startTower(floor) {
    if (!this.save.formation.some(Boolean)) {
      this.showToast("请至少派出一名英雄");
      return;
    }
    this.persistSave();
    this.goto({ id: "battle", stageId: 0, tower: { floor } });
  }
  startDboss() {
    const st = dbossStatus(this.save);
    if (!st.unlocked) {
      this.showToast(`通过第 ${DBOSS_UNLOCK} 关后开放每日首领`);
      return;
    }
    if (st.left <= 0) {
      this.showToast("今天的挑战次数用完了，明天再来");
      return;
    }
    if (!this.save.formation.some(Boolean)) {
      this.showToast("请至少派出一名英雄");
      return;
    }
    // 开战就扣一次机会，中途退出不能白嫖
    this.save.dboss = { day: st.today, used: st.used + 1, dmg: st.dmg, claimed: st.claimed, best: st.best };
    this.persistSave();
    this.goto({ id: "battle", stageId: 0, dboss: { day: st.today } });
  }
}
async function ja() {
  const e = document.getElementById("app");
  if (!e) return;
  const t = new URLSearchParams(location.search);
  if (t.get("gallery") === "1") {
    Dt(e);
    return;
  }
  const a = t.get("shot"),
    n = t.get("fresh") === "1" || !!a,
    s = n
      ? a === "army"
        ? za()
        : a === "battle" ||
            a === "formation" ||
            a === "result" ||
            a === "roster" ||
            a === "detail" ||
            a === "train" ||
            a === "army" ||
            a === "vfx"
          ? gt()
          : q()
      : ta(),
    o = new Oa(e, s, !n);
  const weekly = t.get("challenge");
  let r = validWeeklySeed(weekly)
    ? { id: "weekly", key: weekly }
    : { id: "menu" };
  (a === "tavern"
    ? (r = { id: "tavern" })
    : a === "campaign"
      ? (r = { id: "campaign" })
      : a === "roster"
        ? (r = { id: "roster" })
        : a === "train"
          ? (r = { id: "train" })
          : a === "army"
            ? (r = { id: "battle", stageId: 1, freeze: !0, hold: !0 })
            : a === "vfx"
              ? (r = {
                  id: "battle",
                  stageId: 7,
                  freeze: !0,
                  hold: !0,
                  seed: !0,
                })
              : a === "formation"
                ? (r = {
                    id: "formation",
                    stageId: Number(t.get("stage") || 7),
                  })
                : a === "battle"
                  ? (r = {
                      id: "battle",
                      stageId: Number(t.get("stage") || 7),
                      showcase: !0,
                      freeze: t.get("freeze") === "1",
                    })
                  : a === "detail"
                    ? (r = {
                        id: "battle",
                        stageId: 7,
                        showcase: !0,
                        freeze: !0,
                        zoom: 1.55,
                      })
                    : a === "result" &&
                      (r = {
                        id: "battle",
                        stageId: 7,
                        showcase: !0,
                        freeze: !0,
                        forceOutcome: "win",
                      }),
    na(),
    await ke.ready,
    Ext.boot(o, !n),
    o.start(Onboard.route(o, r)),
    window.addEventListener("pointerdown", () => ze(), { once: !0 }));
}
function za() {
  const e = gt();
  for (const t of e.formation) {
    if (!t) continue;
    const a = e.heroes.find((s) => s.uid === t);
    if (!a) continue;
    const n = We(a.defId),
      i = W[n.troop].soldiers;
    ((a.extra = Math.max(0, we(n.stars) - i)), (a.drill = 4));
  }
  return e;
}
ja();
