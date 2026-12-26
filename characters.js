// Personnages : bonhomme en pain d'épices et Grinch, avec animation de marche.
// Utilise ctx, p, chaser, W, H définis dans game.js.

function limb(x1, y1, x2, y2, w, fill, outline) {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.lineCap = "butt";
}

function rrect(x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}

function icingTrim(x1, y1, x2, y2) { // glaçage en pointillés le long d'un membre
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
  ctx.setLineDash([0.1, 4.5]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.setLineDash([]); ctx.lineCap = "butt";
}

// ---------- Bonhomme en pain d'épices ----------
function drawPlayer() {
  const t = performance.now() / 1000;
  const moving = p.onFloor && Math.abs(p.vx) > 30;
  const phase = p.x * 0.075;
  const s = moving ? Math.sin(phase) : 0, c = moving ? Math.cos(phase) : 0;
  const rising = !p.onFloor && p.vy < 0;
  const bob = moving ? -Math.abs(c) * 2.5 : (p.onFloor ? Math.sin(t * 3) * 0.8 : 0);
  const COOKIE = "#c9863f", DARK = "#7a4518", LIGHT = "#e3a864";

  ctx.save();
  ctx.translate(p.x + W / 2, p.y + H / 2 + bob);
  ctx.scale(p.facing, 1);
  ctx.rotate(clampNum(p.vx / SPEED, -1, 1) * 0.08); // légère inclinaison dans le sens de la course

  // écharpe (la queue flotte derrière)
  const tail = Math.abs(p.vx) * 0.03 + 6, wave = Math.sin(t * 9) * 2;

  // jambes
  const hipY = 14;
  for (const side of [-1, 1]) {
    const ph = side * s;
    let fx = side * 5 + ph * 9, fy = 27 - Math.max(0, side * c) * 5;
    if (!p.onFloor) { fx = side * (rising ? 4 : 9); fy = rising ? 22 : 27; }
    limb(side * 5, hipY, fx, fy, 9, COOKIE, DARK);
    icingTrim(side * 5, hipY + 3, fx, fy - 2);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(fx + 1.5, fy + 1, 6, 3, 0, 0, Math.PI * 2); ctx.fill(); // chausson glacé
  }

  // bras (derrière le corps pour celui du fond)
  const arm = (side, front) => {
    const ph = -side * s;
    let hx = side * 13 + ph * 7, hy = 9 - Math.abs(ph) * 1;
    if (!p.onFloor) { hx = side * (rising ? 19 : 22); hy = rising ? -17 : 1; }
    limb(side * 11, -4, hx, hy, 8, front ? COOKIE : "#b57434", DARK);
    icingTrim(side * 11, -3, hx, hy);
  };
  arm(-1, false);

  // corps
  const bg = ctx.createLinearGradient(-14, 0, 14, 0);
  bg.addColorStop(0, "#b8762f"); bg.addColorStop(0.5, LIGHT); bg.addColorStop(1, "#b8762f");
  ctx.fillStyle = bg; rrect(-14, -10, 28, 28, 9); ctx.fill();
  ctx.strokeStyle = DARK; ctx.lineWidth = 1.5; ctx.stroke();
  icingTrim(-11, 14, 11, 14);
  // boutons (bonbons gélifiés)
  for (const [by, col] of [[-1, "#e62633"], [8, "#2fb35a"]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, by, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.beginPath(); ctx.arc(-1, by - 1, 1, 0, Math.PI * 2); ctx.fill();
  }
  arm(1, true);

  // tête
  const hg = ctx.createRadialGradient(-4, -26, 2, 0, -20, 17);
  hg.addColorStop(0, LIGHT); hg.addColorStop(1, COOKIE);
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, -20, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = DARK; ctx.lineWidth = 1.5; ctx.stroke();
  // yeux avec reflet
  for (const ex of [3, 11]) {
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(ex, -23, 3, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2a1a0a"; ctx.beginPath(); ctx.arc(ex + 1, -22.5, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex + 1.6, -23.4, 0.6, 0, Math.PI * 2); ctx.fill();
  }
  // joues + sourire
  ctx.fillStyle = "rgba(255,110,110,0.45)";
  ctx.beginPath(); ctx.arc(0, -16, 2.6, 0, Math.PI * 2); ctx.arc(13, -16, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(7, -17, 5, 0.25, Math.PI - 0.25); ctx.stroke(); ctx.lineCap = "butt";
  // glaçage sur la tête
  icingTrim(-9, -31, 9, -33);

  // écharpe rouge + queue qui flotte
  ctx.fillStyle = "#d62828"; rrect(-12, -9, 24, 6, 3); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-8, -6); ctx.quadraticCurveTo(-8 - tail * 0.6, -8 + wave, -10 - tail, -3 + wave * 1.5);
  ctx.lineTo(-10 - tail + 1, 2 + wave * 1.5); ctx.quadraticCurveTo(-8 - tail * 0.5, -1 + wave, -5, -2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillRect(-12, -7, 24, 1.2);

  ctx.restore();
}

// ---------- Grinch ----------
function drawChaser() {
  const t = performance.now() / 1000;
  const run = chaser.onFloor ? chaser.x * 0.06 : 0;
  const s = Math.sin(run), c = Math.cos(run);
  const air = !chaser.onFloor;
  const FUR = "#5fae4a", FUR_D = "#3d7f33", FUR_L = "#8fd37a";

  ctx.save();
  ctx.translate(chaser.x + chaser.w / 2, chaser.y + chaser.h / 2);
  if (chaser.dazed) ctx.rotate(Math.sin(t * 8) * 0.12);
  else ctx.rotate(0.1); // penché vers l'avant

  // jambes fines et longues
  for (const side of [-1, 1]) {
    const ph = side * s;
    let fx = side * 3 + ph * 11, fy = 29 - Math.max(0, side * c) * 7;
    if (air) { fx = side * 8 + 4; fy = 24 + side * 2; }
    limb(side * 4, 14, fx, fy, 7, FUR_D, "#27561f");
    ctx.fillStyle = FUR_D; ctx.beginPath(); ctx.ellipse(fx + 4, fy + 1, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill(); // grands pieds
  }

  // bras tendus vers l'avant, doigts crochus
  for (const side of [-1, 1]) {
    const ph = side * s * 0.5;
    const hx = 26 + ph * 3, hy = -2 + (side > 0 ? 4 : -2) + ph * 2 + (air ? -6 : 0);
    limb(7, -3, hx, hy, 6, side > 0 ? FUR : FUR_D, "#27561f");
    ctx.strokeStyle = "#27561f"; ctx.lineWidth = 1.8; ctx.lineCap = "round";
    for (const a of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 7 * Math.cos(a + 0.4), hy + 7 * Math.sin(a + 0.4)); ctx.stroke(); }
    ctx.lineCap = "butt";
  }

  // corps : gros ventre plus clair
  const bg = ctx.createRadialGradient(-2, 4, 3, 0, 6, 22);
  bg.addColorStop(0, FUR_L); bg.addColorStop(1, FUR);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 6, 15, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#27561f"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = FUR_D; ctx.lineWidth = 1; // poils
  for (let i = 0; i < 14; i++) {
    const a = i * 0.9, rx = Math.cos(a) * 13, ry = 6 + Math.sin(a) * 15;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 2.5, ry + 3); ctx.stroke();
  }

  // oreilles pointues
  ctx.fillStyle = FUR; ctx.strokeStyle = "#27561f"; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(-23, -31); ctx.lineTo(-8, -12); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -20); ctx.lineTo(27, -31); ctx.lineTo(12, -12); ctx.fill(); ctx.stroke();

  // tête
  const hg = ctx.createRadialGradient(0, -22, 2, 2, -17, 18);
  hg.addColorStop(0, FUR_L); hg.addColorStop(1, FUR);
  ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(2, -16, 14, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#27561f"; ctx.lineWidth = 1.5; ctx.stroke();
  // yeux jaunes à pupille fendue
  for (const ex of [-3, 9]) {
    ctx.fillStyle = "#f4e04a"; ctx.beginPath(); ctx.ellipse(ex, -17, 4.2, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(200,0,0,0.55)"; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(ex - 4, -17); ctx.lineTo(ex - 1.5, -17.5); ctx.moveTo(ex + 4, -17); ctx.lineTo(ex + 1.5, -16.5); ctx.stroke();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.ellipse(ex + 1, -17, 0.9, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  }
  // sourcils méchants
  ctx.strokeStyle = "#1c3a16"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-8, -25); ctx.lineTo(0, -20.5); ctx.moveTo(14, -25); ctx.lineTo(6, -20.5); ctx.stroke(); ctx.lineCap = "butt";
  // nez + sourire sournois avec dents
  ctx.fillStyle = FUR_D; ctx.beginPath(); ctx.arc(3, -12, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2a0e0e"; ctx.beginPath(); ctx.moveTo(-7, -7); ctx.quadraticCurveTo(3, 2, 14, -8); ctx.quadraticCurveTo(3, -4, -7, -7); ctx.fill();
  ctx.fillStyle = "#fff";
  for (const tx of [-3, 2, 7, 11]) { ctx.beginPath(); ctx.moveTo(tx - 1.2, -5.8); ctx.lineTo(tx + 1.2, -5.8); ctx.lineTo(tx, -3); ctx.fill(); }

  // bonnet de Père Noël qui retombe
  ctx.fillStyle = "#d62828"; ctx.strokeStyle = "#8a1010"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-10, -26); ctx.quadraticCurveTo(0, -48, 12, -38 + Math.sin(t * 5) * 1.5);
  ctx.quadraticCurveTo(24, -30 + Math.sin(t * 5), 20, -20); ctx.lineTo(14, -29); ctx.quadraticCurveTo(2, -30, -10, -26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff"; rrect(-12, -29, 28, 6, 3); ctx.fill(); // bordure en fourrure
  ctx.beginPath(); ctx.arc(20, -20 + Math.sin(t * 5), 4.2, 0, Math.PI * 2); ctx.fill(); // pompon

  // désorienté : étoiles qui tournent
  if (chaser.dazed) {
    ctx.fillStyle = "#ffd24a"; ctx.font = "bold 18px sans-serif"; ctx.textAlign = "center";
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + i * 2.1;
      ctx.fillText("\u2605", 4 + Math.cos(a) * 16, -42 + Math.sin(a) * 5);
    }
  }
  ctx.restore();
}
