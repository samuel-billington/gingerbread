// Personnages unifiés (Master Pass) : contours teintés cohérents, rim-light lunaire,
// ombres de contact bleutées, écharpe souple multi-segments (gravité + ondulation organique),
// Grinch à fourrure ébouriffée expressive et Bonhomme de neige à bras bien lisibles.

function limb(x1, y1, x2, y2, w, fill, outline) {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = w + 3.0;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.strokeStyle = fill;
  ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.lineCap = "butt";
}

function rrect(x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function icingTrim(x1, y1, x2, y2) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.setLineDash([0.1, 4.6]);
  ctx.strokeStyle = "rgba(86, 40, 10, 0.36)";
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(x1, y1 + 1.2); ctx.lineTo(x2, y2 + 1.2); ctx.stroke();
  ctx.strokeStyle = "#fffdf8";
  ctx.lineWidth = 2.3;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// Ombre de contact douce bleutée projetée sur la plateforme sous les pieds
function drawGroundShadow(cx, footY, baseRx) {
  if (typeof platforms === "undefined" || !platforms) return;
  let bestY = null;
  for (const r of platforms) {
    if (cx >= r.x - 6 && cx <= r.x + r.w + 6 && r.y >= footY - 10 && r.y <= footY + 260) {
      if (bestY === null || r.y < bestY) bestY = r.y;
    }
  }
  if (bestY === null) return;
  const dist = Math.max(0, bestY - footY);
  const k = Math.max(0.20, 1 - dist / 220);
  ctx.save();
  const sg = ctx.createRadialGradient(cx, bestY - 1, 1, cx, bestY - 1, baseRx * k * 1.15);
  sg.addColorStop(0, `rgba(22, 40, 74, ${0.42 * k})`);
  sg.addColorStop(0.65, `rgba(22, 40, 74, ${0.22 * k})`);
  sg.addColorStop(1, "rgba(22, 40, 74, 0)");
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.ellipse(cx, bestY - 1, baseRx * k * 1.15, 5.2 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------- Chaîne Verlet souple pour l'écharpe (retombe naturellement à l'arrêt, ondule en courant !) ----------
const scarfTrail = Array.from({ length: 7 }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
let scarfInited = false;

function resetScarf(x, y) {
  for (let i = 0; i < scarfTrail.length; i++) {
    scarfTrail[i].x = x - i * 3.5;
    scarfTrail[i].y = y + i * 2.8;
    scarfTrail[i].px = scarfTrail[i].x;
    scarfTrail[i].py = scarfTrail[i].y;
  }
  scarfInited = true;
}

function updateScarf(dt, anchorX, anchorY, facing, vx, vy = 0) {
  if (!scarfInited) resetScarf(anchorX, anchorY);
  const t = performance.now() / 1000;
  const segLen = 4.6;
  const speedFrac = Math.min(1, Math.abs(vx) / SPEED);
  // À l'arrêt : l'écharpe retombe doucement sous la gravité avec un léger souffle.
  // En course : elle s'envole en vague sinusoïdale souple. En chute : elle fouette vers le haut !
  const breezeX = -facing * (18 + speedFrac * 150) + Math.sin(t * 2.4) * 14;
  const gravityY = 175 * (1 - speedFrac * 0.72) - clampNum(vy * 0.25, -90, 140);

  scarfTrail[0].x = anchorX;
  scarfTrail[0].y = anchorY;

  for (let i = 1; i < scarfTrail.length; i++) {
    const n = scarfTrail[i];
    const ox = (n.x - n.px) * 0.84;
    const oy = (n.y - n.py) * 0.84;
    n.px = n.x;
    n.py = n.y;
    const wave = Math.sin(t * (7 + speedFrac * 6) - i * 0.9) * (16 + speedFrac * 38);
    n.x += ox + breezeX * dt * dt * 24;
    n.y += oy + (gravityY + wave) * dt * dt * 16;
  }

  // 4 itérations de contrainte de longueur pour une courbure de tissu fluide
  for (let iter = 0; iter < 4; iter++) {
    scarfTrail[0].x = anchorX;
    scarfTrail[0].y = anchorY;
    for (let i = 1; i < scarfTrail.length; i++) {
      const a = scarfTrail[i - 1], b = scarfTrail[i];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const diff = (d - segLen) / d;
      if (i === 1) {
        b.x -= dx * diff;
        b.y -= dy * diff;
      } else {
        a.x += dx * diff * 0.35;
        a.y += dy * diff * 0.35;
        b.x -= dx * diff * 0.65;
        b.y -= dy * diff * 0.65;
      }
    }
  }
}

// ---------- Bonhomme en pain d'épices ----------
function drawGingerbreadAt(cx, cy, opts) {
  const {
    facing = 1, vx = 0, vy = 0, onFloor = true, walkPhase = 0,
    sx = 1, sy = 1, flipAngle = 0, scared = false, celebrating = false,
    useWorldScarf = false, alpha = 1,
  } = opts;
  const t = performance.now() / 1000;
  const moving = onFloor && Math.abs(vx) > 25;
  const s = moving ? Math.sin(walkPhase) : 0;
  const c = moving ? Math.cos(walkPhase) : 0;
  const rising = !onFloor && vy < 0;
  const bob = moving ? -Math.abs(c) * 2.8 : (onFloor ? Math.sin(t * 3.2) * 0.85 : 0);

  const COOKIE = "#cb823a", DARK = "#5e2f0e", LIGHT = "#ebb370", TOAST = "#9c561c";

  // Queue d'écharpe Verlet fluide (courbe quadratique continue)
  if (useWorldScarf && scarfInited) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const traceScarf = () => {
      ctx.beginPath();
      ctx.moveTo(scarfTrail[0].x, scarfTrail[0].y);
      for (let i = 1; i < scarfTrail.length - 1; i++) {
        const mx = (scarfTrail[i].x + scarfTrail[i + 1].x) * 0.5;
        const my = (scarfTrail[i].y + scarfTrail[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(scarfTrail[i].x, scarfTrail[i].y, mx, my);
      }
      const last = scarfTrail[scarfTrail.length - 1];
      ctx.lineTo(last.x, last.y);
    };
    ctx.strokeStyle = "#7a1017";
    ctx.lineWidth = 8.4;
    traceScarf(); ctx.stroke();

    ctx.strokeStyle = "#e02836";
    ctx.lineWidth = 6.0;
    traceScarf(); ctx.stroke();

    ctx.strokeStyle = "#ffe38c";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 5]);
    traceScarf(); ctx.stroke();
    ctx.setLineDash([]);

    const tail = scarfTrail[scarfTrail.length - 1];
    const prev = scarfTrail[scarfTrail.length - 2];
    const ang = Math.atan2(tail.y - prev.y, tail.x - prev.x);
    ctx.strokeStyle = "#ffe38c";
    ctx.lineWidth = 1.6;
    for (const da of [-0.32, 0, 0.32]) {
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(tail.x + Math.cos(ang + da) * 5.2, tail.y + Math.sin(ang + da) * 5.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, cy + H * 0.5);
  ctx.scale(sx, sy);
  ctx.translate(0, -H * 0.5 + bob);
  ctx.scale(facing, 1);
  if (flipAngle !== 0) ctx.rotate(flipAngle);
  else ctx.rotate(clampNum(vx / SPEED, -1, 1) * 0.095);

  // Écharpe souple drapée sur le diorama du menu (retombe en courbe S naturelle)
  if (!useWorldScarf) {
    const wave = Math.sin(t * 3.8) * 3.5;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = "#7a1017"; ctx.lineWidth = 8.4;
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.bezierCurveTo(-16, -2 + wave * 0.4, -18, 9 + wave * 0.6, -24, 14 + wave);
    ctx.stroke();
    ctx.strokeStyle = "#e02836"; ctx.lineWidth = 6.0;
    ctx.stroke();
    ctx.strokeStyle = "#ffe38c"; ctx.lineWidth = 1.5; ctx.setLineDash([3.5, 4.5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Jambes + chaussons glacés
  const hipY = 14;
  for (const side of [-1, 1]) {
    const ph = side * s;
    let fx = side * 5 + ph * 9.5, fy = 26.5 - Math.max(0, side * c) * 5.5;
    if (!onFloor) { fx = side * (rising ? 4 : 9); fy = rising ? 21 : 26; }
    limb(side * 5, hipY, fx, fy, 9, side < 0 ? "#b36e2c" : COOKIE, DARK);
    icingTrim(side * 5, hipY + 3, fx, fy - 2);
    ctx.fillStyle = "#fffdf8";
    ctx.strokeStyle = "rgba(110, 62, 22, 0.52)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(fx + 1.8, fy + 1.2, 6.2, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Bras arrière & avant
  const drawArm = (side, front) => {
    const ph = -side * s;
    let hx = side * 13 + ph * 8, hy = 8.5 - Math.abs(ph) * 1.2;
    if (celebrating) { hx = side * 18; hy = -16 + Math.sin(t * 10 + side) * 3; }
    else if (!onFloor) { hx = side * (rising ? 18 : 21); hy = rising ? -16 : 0; }
    limb(side * 10.5, -4, hx, hy, 8, front ? COOKIE : "#ad6a2a", DARK);
    icingTrim(side * 10.5, -3, hx, hy);
  };
  drawArm(-1, false);

  // Corps biscuit 3D avec léger rim-light lunaire
  const bg = ctx.createRadialGradient(2, -3, 3, 0, 4, 21);
  bg.addColorStop(0, LIGHT);
  bg.addColorStop(0.65, COOKIE);
  bg.addColorStop(1, TOAST);
  ctx.fillStyle = bg;
  rrect(-14, -10, 28, 28, 9.5);
  ctx.fill();
  ctx.strokeStyle = DARK; ctx.lineWidth = 1.6; ctx.stroke();

  // Grains d'épices subtils
  ctx.fillStyle = "rgba(95, 44, 10, 0.28)";
  for (const [gx, gy] of [[-8, -2], [7, 2], [-6, 9], [8, 11], [-3, 13]]) {
    ctx.beginPath(); ctx.arc(gx, gy, 0.85, 0, Math.PI * 2); ctx.fill();
  }

  icingTrim(-11, 14, 11, 14);

  // Boutons bonbons gélifiés 3D
  for (const [by, col, rim] of [[-1, "#eb2838", "#8f111c"], [8.5, "#28b85a", "#146630"]]) {
    ctx.fillStyle = "rgba(80, 36, 8, 0.35)";
    ctx.beginPath(); ctx.arc(0.8, by + 1.2, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.strokeStyle = rim; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, by, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath(); ctx.ellipse(-1.1, by - 1.2, 1.3, 0.8, -0.5, 0, Math.PI * 2); ctx.fill();
  }

  drawArm(1, true);

  // Tête biscuit 3D + rim-light crémeux haut-droite
  const hg = ctx.createRadialGradient(3, -25, 2, 0, -20, 17);
  hg.addColorStop(0, LIGHT);
  hg.addColorStop(0.68, COOKIE);
  hg.addColorStop(1, TOAST);
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(0, -20, 15.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = DARK; ctx.lineWidth = 1.6; ctx.stroke();
  // Rim-light lunaire subtil
  ctx.strokeStyle = "rgba(255, 245, 220, 0.45)";
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, -20, 14.1, -1.25, 0.15); ctx.stroke();

  const blinkCycle = t % 4.3;
  const blinking = blinkCycle > 4.18 && !scared;
  const lookX = scared ? -1.1 : 1.1;

  for (const ex of [2.6, 10.6]) {
    if (blinking) {
      ctx.strokeStyle = "#3a1d08"; ctx.lineWidth = 1.8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(ex - 2.6, -22.5); ctx.quadraticCurveTo(ex, -21, ex + 2.6, -22.5); ctx.stroke();
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.ellipse(ex, -23, 3.1, 3.7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#261408";
      ctx.beginPath(); ctx.arc(ex + lookX, -22.5, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ex + lookX + 0.6, -23.5, 0.75, 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.strokeStyle = "#fffdf8"; ctx.lineWidth = 2; ctx.lineCap = "round";
  if (scared) {
    ctx.beginPath(); ctx.moveTo(0, -27.5); ctx.lineTo(5, -29); ctx.moveTo(8, -29); ctx.lineTo(13, -27.5); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(3, -29.5, 5.5, -28); ctx.moveTo(8, -28); ctx.quadraticCurveTo(10.5, -29.5, 13, -28); ctx.stroke();
  }

  ctx.fillStyle = "rgba(255, 105, 115, 0.45)";
  ctx.beginPath(); ctx.ellipse(-0.5, -16.5, 2.8, 2.1, 0, 0, Math.PI * 2); ctx.ellipse(12.8, -16.5, 2.8, 2.1, 0, 0, Math.PI * 2); ctx.fill();

  if (scared) {
    ctx.fillStyle = "#5c2116";
    ctx.beginPath(); ctx.ellipse(6.8, -14.8, 2.8, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fffdf8"; ctx.lineWidth = 1.4; ctx.stroke();
  } else if (!onFloor || celebrating) {
    ctx.fillStyle = "#7a251c";
    ctx.beginPath(); ctx.arc(6.8, -16.5, 4.4, 0.05, Math.PI - 0.05); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#fffdf8"; ctx.lineWidth = 1.8; ctx.stroke();
  } else {
    ctx.strokeStyle = "#fffdf8"; ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.arc(6.8, -17, 4.8, 0.22, Math.PI - 0.22); ctx.stroke();
  }
  ctx.lineCap = "butt";

  icingTrim(-9, -31.5, 9, -33.2);

  // Col d'écharpe tricoté
  ctx.fillStyle = "#e02836"; ctx.strokeStyle = "#7a1017"; ctx.lineWidth = 1.2;
  rrect(-12.5, -9.5, 25, 6.5, 3.2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffe38c";
  ctx.fillRect(-11, -7.2, 22, 1.5);

  ctx.restore();
}

function drawPlayer() {
  if (typeof deathTimer !== "undefined" && deathTimer > 0) return;
  const cx = p.x + W * 0.5;
  const cy = p.y + H * 0.5;
  drawGroundShadow(cx, p.y + H, 16);
  const scared = chaser && (p.x - (chaser.x + chaser.w)) < 175 && (p.x - chaser.x) > -40 && !chaser.dazed;
  const invAlpha = p.inv > 0 ? (0.58 + 0.42 * Math.sin(performance.now() * 0.03)) : 1;
  drawGingerbreadAt(cx, cy, {
    facing: p.facing, vx: p.vx, vy: p.vy, onFloor: p.onFloor,
    walkPhase: p.x * 0.075, sx: p.sx || 1, sy: p.sy || 1,
    flipAngle: p.flipAngle || 0, scared, celebrating: won,
    useWorldScarf: true, alpha: invAlpha,
  });
}

// ---------- Le Grinch (fourrure touffue éclatante, rim-light lunaire, pose dynamique) ----------
function drawGrinchAt(cx, cy, opts) {
  const {
    facing = 1, runPhase = 0, onFloor = true, dazed = false,
    targetX = cx + 200, targetY = cy, hatLag = 0, scale = 1,
  } = opts;
  const t = performance.now() / 1000;
  const s = onFloor ? Math.sin(runPhase) : 0;
  const c = onFloor ? Math.cos(runPhase) : 0;
  const air = !onFloor;

  // Teinte vert pomme-émeraude plus lumineuse et expressive pour ne JAMAIS sombrer dans la nuit !
  const FUR = "#66c24a", FUR_D = "#3c8a2c", FUR_L = "#a6eb88", OUT = "#1c4714";

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(facing * scale, scale);
  if (dazed) ctx.rotate(Math.sin(t * 9) * 0.14);
  else ctx.rotate(0.14);

  // Jambes élancées et grands pieds velus
  for (const side of [-1, 1]) {
    const ph = side * s;
    let fx = side * 3 + ph * 13, fy = 29 - Math.max(0, side * c) * 8;
    if (air) { fx = side * 9 + 4; fy = 23 + side * 2.5; }
    limb(side * 4, 14, fx, fy, 7.2, side < 0 ? FUR_D : FUR, OUT);
    ctx.fillStyle = side < 0 ? FUR_D : FUR; ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(fx + 5.5, fy + 1.5, 9.5, 3.8, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Bras décalés dynamiques (l'un tendu vers l'avant pour attraper, l'autre balancé en contre-appui !)
  const drawGrinchArm = (side) => {
    const ph = side * s;
    const hx = side > 0 ? (28 + ph * 5) : (16 - ph * 9);
    const hy = side > 0 ? (-6 + ph * 3 + (air ? -8 : 0)) : (5 - ph * 4 + (air ? -4 : 0));
    limb(side > 0 ? 8 : -2, -3, hx, hy, 6.4, side > 0 ? FUR : FUR_D, OUT);
    // Doigts crochus expressifs
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.9; ctx.lineCap = "round";
    const baseAng = side > 0 ? 0.1 : 0.4;
    for (const a of [-0.45, 0.0, 0.42]) {
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(hx + 4 * Math.cos(a + baseAng), hy + 4 * Math.sin(a + baseAng), hx + 7.5 * Math.cos(a + baseAng + 0.25), hy + 7.5 * Math.sin(a + baseAng + 0.25));
      ctx.stroke();
    }
    ctx.lineCap = "butt";
  };
  drawGrinchArm(-1);

  // Corps en poire avec vraies touffes de fourrure sur les flancs (silhouette organique !)
  const bg = ctx.createRadialGradient(3, 3, 3, 0, 7, 23);
  bg.addColorStop(0, FUR_L); bg.addColorStop(0.68, FUR); bg.addColorStop(1, FUR_D);
  ctx.fillStyle = bg; ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-10, -7);
  ctx.lineTo(-16, -2); ctx.lineTo(-13, 3);
  ctx.lineTo(-19, 10); ctx.lineTo(-15, 14);
  ctx.quadraticCurveTo(-13, 24, 0, 24);
  ctx.quadraticCurveTo(14, 24, 17, 14);
  ctx.lineTo(20, 10); ctx.lineTo(15, 4);
  ctx.lineTo(18, -1); ctx.lineTo(11, -7);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Rim-light lunaire sur le ventre / épaule droite
  ctx.strokeStyle = "rgba(225, 255, 200, 0.48)";
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(11, -5); ctx.quadraticCurveTo(17, 5, 14, 16); ctx.stroke();

  // Col de manteau rouge du Père Noël en velours + bordure blanche moelleuse
  ctx.fillStyle = "#d92232"; ctx.strokeStyle = "#7a0e16"; ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-13, -7); ctx.quadraticCurveTo(0, 2, 13, -7);
  ctx.lineTo(15, 0); ctx.quadraticCurveTo(0, 8, -15, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.fillStyle = "#f7faff";
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.arc(i * 4, -6 + Math.abs(i) * 0.35, 3.2, 0, Math.PI * 2); ctx.fill();
  }

  drawGrinchArm(1);

  // Oreilles pointues velues
  ctx.fillStyle = FUR; ctx.strokeStyle = OUT; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-10, -20); ctx.quadraticCurveTo(-20, -28, -24, -32); ctx.lineTo(-9, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, -20); ctx.quadraticCurveTo(22, -28, 26, -32); ctx.lineTo(12, -12); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Tête expressive avec joues touffues et rim-light
  const hg = ctx.createRadialGradient(2, -22, 2, 2, -17, 19);
  hg.addColorStop(0, FUR_L); hg.addColorStop(0.65, FUR); hg.addColorStop(1, FUR_D);
  ctx.fillStyle = hg; ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-11, -24);
  ctx.quadraticCurveTo(-15, -16, -14, -12);
  ctx.lineTo(-19, -9); ctx.lineTo(-14, -6);
  ctx.quadraticCurveTo(-10, -1, 3, -1);
  ctx.quadraticCurveTo(14, -1, 17, -6);
  ctx.lineTo(20, -10); ctx.lineTo(15, -13);
  ctx.quadraticCurveTo(16, -24, 11, -28);
  ctx.quadraticCurveTo(1, -33, -11, -24);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // Suivi du regard vers le joueur
  const ang = Math.atan2(targetY - (cy - 17), (targetX - cx) * facing);
  const pdx = clampNum(Math.cos(ang) * 1.4, -1.5, 1.8);
  const pdy = clampNum(Math.sin(ang) * 1.1, -1.2, 1.2);

  // Yeux ambre-or luisants avec éclat
  for (const ex of [-2.8, 9.2]) {
    ctx.fillStyle = "#ffec4f"; ctx.strokeStyle = "#7a5e04"; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(ex, -17.5, 4.5, 3.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (dazed) {
      ctx.strokeStyle = "#181818"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(ex, -17.5, 2, t * 8, t * 8 + Math.PI * 1.4); ctx.stroke();
    } else {
      ctx.fillStyle = "#111";
      ctx.beginPath(); ctx.ellipse(ex + pdx, -17.5 + pdy, 1.1, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ex + pdx + 0.8, -19.0 + pdy, 0.9, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Sourcils touffus méchants
  ctx.strokeStyle = "#132e0f"; ctx.lineWidth = 3.2; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-8.5, -24.5); ctx.lineTo(0.8, -20.5);
  ctx.moveTo(14.5, -24.5); ctx.lineTo(5.5, -20.5);
  ctx.stroke();

  // Nez + sourire malicieux lisible
  ctx.fillStyle = FUR_D;
  ctx.beginPath(); ctx.ellipse(3.2, -12.5, 2.6, 1.9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#330c10";
  ctx.beginPath();
  ctx.moveTo(-8, -7.8);
  ctx.quadraticCurveTo(3.5, 1.8, 14.2, -8.5);
  ctx.quadraticCurveTo(3.5, -3.5, -8, -7.8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fffde8";
  for (const tx of [-3.2, 1.8, 6.8, 11]) {
    ctx.beginPath(); ctx.moveTo(tx - 1.3, -6.0); ctx.lineTo(tx + 1.3, -6.0); ctx.lineTo(tx, -2.8); ctx.closePath(); ctx.fill();
  }

  // Bonnet de Père Noël en velours rouge avec rim-light lunaire
  const bobHat = Math.sin(t * 5.5) * 2 + hatLag;
  const hatG = ctx.createLinearGradient(-10, -48, 20, -20);
  hatG.addColorStop(0, "#f23545"); hatG.addColorStop(1, "#99111c");
  ctx.fillStyle = hatG; ctx.strokeStyle = "#690911"; ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-11, -26);
  ctx.quadraticCurveTo(-2, -50 + bobHat * 0.4, 13, -39 + bobHat * 0.7);
  ctx.quadraticCurveTo(26, -30 + bobHat, 22, -19 + bobHat);
  ctx.lineTo(15, -28 + bobHat * 0.5);
  ctx.quadraticCurveTo(2, -30, -11, -26);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.fillStyle = "#f7faff"; ctx.strokeStyle = "#a3b8cf"; ctx.lineWidth = 1.0;
  rrect(-13, -30, 29, 6.8, 3.4); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(22, -19 + bobHat, 4.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (dazed) {
    ctx.fillStyle = "#ffd64a"; ctx.strokeStyle = "#7a4a00"; ctx.lineWidth = 2;
    ctx.font = "bold 17px Georgia, serif"; ctx.textAlign = "center";
    for (let i = 0; i < 3; i++) {
      const a = t * 4.5 + i * 2.09;
      const sx = 3 + Math.cos(a) * 18, sy = -44 + Math.sin(a) * 5.5;
      ctx.strokeText("★", sx, sy); ctx.fillText("★", sx, sy);
    }
  }
  ctx.restore();
}

function drawChaser() {
  const cx = chaser.x + chaser.w * 0.5;
  const cy = chaser.y + chaser.h * 0.5;
  drawGroundShadow(cx, chaser.y + chaser.h, 20);
  const hatLag = clampNum(chaser.vy * 0.015, -8, 10);
  drawGrinchAt(cx, cy, {
    facing: 1,
    runPhase: chaser.x * 0.062,
    onFloor: chaser.onFloor,
    dazed: !!chaser.dazed,
    targetX: p.x + W * 0.5,
    targetY: p.y + H * 0.5,
    hatLag,
  });
}

// ---------- Bonhomme de neige ennemi (contour ardoise unifié, bras bien lisibles, chapeau sculpté) ----------
function drawSnowmanEnemy(h, t) {
  const cx = h.x + h.w * 0.5;
  const baseY = h.y + h.h;
  const hop = Math.abs(Math.sin(t * 7.5 + (h.phase || 0)));
  const b = hop * 3.5;
  const squashX = 1 + (1 - hop) * 0.07;
  const squashY = 1 - (1 - hop) * 0.07;

  // Ombre douce bleutée cohérente avec les autres personnages
  ctx.save();
  const shG = ctx.createRadialGradient(cx, baseY, 1, cx, baseY, 18 * squashX);
  shG.addColorStop(0, "rgba(22, 40, 74, 0.38)");
  shG.addColorStop(1, "rgba(22, 40, 74, 0)");
  ctx.fillStyle = shG;
  ctx.beginPath(); ctx.ellipse(cx, baseY, 18 * squashX, 4.8, 0, 0, Math.PI * 2); ctx.fill();

  ctx.translate(cx, baseY);
  ctx.scale(h.dir * squashX, squashY);

  // Bras en bois chaud avec liseré clair (bien visibles même devant un lac sombre !)
  const armWave = Math.sin(t * 10 + (h.phase || 0)) * 5;
  const drawBranchArm = (x1, y1, x2, y2, fx, fy) => {
    ctx.lineCap = "round";
    ctx.strokeStyle = "#3a1e0c"; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.moveTo((x1 + x2) * 0.6, (y1 + y2) * 0.6); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.strokeStyle = "#b5743c"; ctx.lineWidth = 2.2;
    ctx.stroke();
  };
  drawBranchArm(-10, -20 - b, -22, -26 - b - armWave, -20, -32 - b - armWave);
  drawBranchArm(10, -20 - b, 22, -24 - b + armWave, 21, -30 - b + armWave);

  // Boules de neige 3D avec contour ardoise cohérent avec le style illustré du jeu
  const drawSnowBall = (by, rad) => {
    const sg = ctx.createRadialGradient(rad * 0.3, by - rad * 0.3, rad * 0.15, 0, by, rad * 1.1);
    sg.addColorStop(0, "#ffffff");
    sg.addColorStop(0.64, "#eaf4ff");
    sg.addColorStop(1, "#8fb2d4");
    ctx.fillStyle = sg;
    ctx.strokeStyle = "#486b8f";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, by, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };
  drawSnowBall(-14 - b, 15.5);

  ctx.fillStyle = "#1b202b";
  ctx.beginPath(); ctx.arc(4, -18 - b, 2.1, 0, Math.PI * 2); ctx.arc(4.5, -11 - b, 2.1, 0, Math.PI * 2); ctx.fill();

  drawSnowBall(-35 - b, 11);

  // Écharpe rouge tricotée + frange
  const scWave = Math.sin(t * 11 + (h.phase || 0)) * 2.5;
  ctx.fillStyle = "#df2636"; ctx.strokeStyle = "#7a1017"; ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-8, -26 - b);
  ctx.quadraticCurveTo(-15, -24 - b + scWave, -21, -21 - b + scWave * 1.3);
  ctx.lineTo(-19, -17 - b + scWave * 1.3);
  ctx.quadraticCurveTo(-13, -20 - b + scWave, -7, -23 - b);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  rrect(-10.5, -27.5 - b, 21, 4.8, 2.2); ctx.fill(); ctx.stroke();

  // Chapeau haut-de-forme sculpté avec rebord courbé, reflet brillant & houx
  ctx.save();
  ctx.translate(0, -45 - b);
  ctx.rotate(-0.08);
  const hatG = ctx.createLinearGradient(-8, -14, 8, -2);
  hatG.addColorStop(0, "#3a4254"); hatG.addColorStop(0.5, "#1d222e"); hatG.addColorStop(1, "#11151f");
  ctx.fillStyle = hatG; ctx.strokeStyle = "#0b0e14"; ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-7.5, -2); ctx.lineTo(-6, -15); ctx.quadraticCurveTo(0, -16.5, 6, -15); ctx.lineTo(7.5, -2);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Rebord courbé
  ctx.beginPath(); ctx.ellipse(0, -1.5, 11.5, 2.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Ruban rouge & houx
  ctx.fillStyle = "#e02836"; ctx.fillRect(-6.8, -5.5, 13.6, 2.8);
  ctx.fillStyle = "#26a64c"; ctx.beginPath(); ctx.ellipse(-5, -5.2, 3.6, 1.8, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ff4554"; ctx.beginPath(); ctx.arc(-3.2, -4.6, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Yeux de charbon + sourcils froncés
  ctx.fillStyle = "#151924";
  ctx.beginPath(); ctx.arc(2.2, -37.5 - b, 2.0, 0, Math.PI * 2); ctx.arc(7.8, -37.5 - b, 2.0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#151924"; ctx.lineWidth = 2.1; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-0.5, -42 - b); ctx.lineTo(5.2, -39.5 - b); ctx.moveTo(10.5, -42 - b); ctx.lineTo(5.8, -39.5 - b); ctx.stroke();

  // Nez carotte conique ombré
  const ng = ctx.createLinearGradient(7, -36 - b, 7, -30 - b);
  ng.addColorStop(0, "#ffad42"); ng.addColorStop(1, "#c74c00");
  ctx.fillStyle = ng; ctx.strokeStyle = "#8a3200"; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(7.5, -35 - b); ctx.lineTo(20.5, -32.8 - b); ctx.lineTo(7.5, -30.5 - b); ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.restore();
}
