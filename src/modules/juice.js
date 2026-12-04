// ===== 打击感：顿帧、慢动作、震屏、闪白 =====
function battleJuice(e, target, killed, crit, skill) {
  if (e.preview) return;
  if (skill && e.time - (e.lastSkillStop ?? -9) > 0.25) {
    e.hitstop = Math.max(e.hitstop || 0, 0.055);
    e.lastSkillStop = e.time;
  } else if (crit && e.time - (e.lastCritStop ?? -9) > 0.7) {
    e.hitstop = Math.max(e.hitstop || 0, 0.03);
    e.lastCritStop = e.time;
  }
  if (skill) e.shake = Math.min(10, e.shake + 1.2);
  if (!killed) return;
  const enemiesLeft = e.squads.some((squad) => squad.side === "enemy" && squad.alive);
  const playersLeft = e.squads.some((squad) => squad.side === "player" && squad.alive);
  if (target.boss) {
    e.slowmo = Math.max(e.slowmo || 0, 1.1);
    e.hitstop = 0.12;
    e.shake = 10;
    e.flashScreen = 0.55;
    e.banner = { text: "敌将击破", age: 0, life: 1.6, color: "#ffd75a" };
    oe(e, target, "击破！", "#ffd34a", 1.8);
  }
  if (target.side === "enemy" && !enemiesLeft && playersLeft) {
    e.slowmo = Math.max(e.slowmo || 0, 1.3);
    e.hitstop = Math.max(e.hitstop || 0, 0.1);
    e.shake = 10;
    e.flashScreen = Math.max(e.flashScreen || 0, 0.4);
    if (!e.banner) e.banner = { text: "最后一击", age: 0, life: 1.4, color: "#fff2c0" };
  } else if (!target.boss) {
    e.shake = Math.min(10, e.shake + 1.4);
  }
}
function drawBattleOverlay(g, w, h, a, dt, reduceMotion) {
  if (a.flashScreen > 0) {
    g.save();
    g.fillStyle = `rgba(255,248,230,${Math.min(0.6, a.flashScreen) * (reduceMotion ? 0.4 : 1)})`;
    g.fillRect(0, 0, w, h);
    g.restore();
    a.flashScreen = Math.max(0, a.flashScreen - dt * 2.2);
  }
  if (a.slowmo > 0 && !reduceMotion) {
    // 慢动作时四周压暗
    const grad = g.createRadialGradient(w / 2, h * 0.6, h * 0.3, w / 2, h * 0.6, w * 0.7);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.45, a.slowmo * 0.4)})`);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }
  const b = a.banner;
  if (b) {
    b.age += dt;
    const k = b.age / b.life;
    if (k >= 1) {
      a.banner = null;
      return;
    }
    const scale = k < 0.12 ? 1.6 - (k / 0.12) * 0.6 : 1;
    const alpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
    g.save();
    g.globalAlpha = alpha;
    g.translate(w * 0.46, h * 0.36);
    g.scale(scale, scale);
    g.font = `900 ${Math.round(Math.min(44, h * 0.11))}px ${getComputedStyle(document.documentElement).getPropertyValue("--sans") || "sans-serif"}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 6;
    g.strokeStyle = "rgba(40,10,6,0.85)";
    g.strokeText(b.text, 0, 0);
    g.fillStyle = b.color;
    g.fillText(b.text, 0, 0);
    g.restore();
  }
}
