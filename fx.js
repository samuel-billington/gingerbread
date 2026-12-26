// Rendu décoratif : ciel étoilé, montagnes et forêts en parallaxe, neige,
// plateformes enneigées avec glaçons, et décors (cadeaux, bonhommes de neige, lampadaires...).
// Utilise ctx, canvas, camX et mode définis dans game.js.

const fract = v => v - Math.floor(v);
const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);

// ---------- Ciel ----------
const stars = Array.from({ length: 140 }, (_, i) => ({
  x: hash(i) * 1280, y: hash(i + 500) * 420, r: 0.6 + hash(i + 900) * 1.4, ph: hash(i + 1300) * 6.28,
}));

function drawMountains(par, base, amp, fill, snowCap) {
  const off = camX * par;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, canvas.height);
  const pts = [];
  for (let sx = 0; sx <= canvas.width + 20; sx += 20) {
    const wx = sx + off;
    const y = base - (Math.sin(wx * 0.004) * 0.5 + 0.5) * amp - Math.abs(Math.sin(wx * 0.011 + 2)) * amp * 0.4;
    pts.push([sx, y]);
    ctx.lineTo(sx, y);
  }
  ctx.lineTo(canvas.width, canvas.height);
  ctx.fill();
  if (snowCap) { // neige sur les sommets
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = 1; i < pts.length - 1; i++) {
      if (pts[i][1] < pts[i - 1][1] && pts[i][1] < pts[i + 1][1] && pts[i][1] < base - amp * 0.75) {
        ctx.beginPath();
        ctx.moveTo(pts[i][0] - 26, pts[i][1] + 22); ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i][0] + 26, pts[i][1] + 22);
        ctx.lineTo(pts[i][0] + 10, pts[i][1] + 16); ctx.lineTo(pts[i][0], pts[i][1] + 24); ctx.lineTo(pts[i][0] - 12, pts[i][1] + 15);
        ctx.fill();
      }
    }
  }
}

function drawPine(x, base, h, fill, snow) {
  const w = h * 0.45;
  ctx.fillStyle = fill;
  for (let i = 0; i < 3; i++) {
    const top = base - h + i * h * 0.26, bw = w * (0.55 + i * 0.28), bh = h * 0.42;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x - bw, top + bh); ctx.lineTo(x + bw, top + bh); ctx.fill();
  }
  ctx.fillRect(x - h * 0.04, base - h * 0.12, h * 0.08, h * 0.12);
  if (snow) {
    ctx.fillStyle = snow;
    for (let i = 0; i < 3; i++) {
      const top = base - h + i * h * 0.26, bw = w * (0.55 + i * 0.28) * 0.55;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x - bw, top + h * 0.2); ctx.lineTo(x + bw, top + h * 0.2); ctx.fill();
    }
  }
}

function drawForest(par, base, size, fill, snow, spacing) {
  const off = camX * par;
  const first = Math.floor(off / spacing) - 1, last = Math.ceil((off + canvas.width) / spacing) + 1;
  for (let k = first; k <= last; k++) {
    if (hash(k * 7 + par * 100) < 0.25) continue;
    const x = k * spacing + hash(k + 3) * spacing * 0.6 - off;
    drawPine(x, base, size * (0.7 + hash(k + 11) * 0.7), fill, snow);
  }
}

function drawBackground(theme, dt) {
  const t = performance.now() / 1000;
  const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, theme.sky[0]); g.addColorStop(1, theme.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // étoiles scintillantes
  ctx.fillStyle = "#fff";
  for (const s of stars) {
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + s.ph));
    const sx = ((s.x - camX * 0.02) % 1280 + 1280) % 1280;
    ctx.fillRect(sx, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  // lune et halo
  const mg = ctx.createRadialGradient(1060, 120, 10, 1060, 120, 130);
  mg.addColorStop(0, "rgba(255,250,220,0.5)"); mg.addColorStop(1, "rgba(255,250,220,0)");
  ctx.fillStyle = mg; ctx.fillRect(900, 0, 320, 280);
  ctx.fillStyle = "#fffbe6"; ctx.beginPath(); ctx.arc(1060, 120, 36, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.07)";
  ctx.beginPath(); ctx.arc(1048, 112, 8, 0, Math.PI * 2); ctx.arc(1072, 130, 6, 0, Math.PI * 2); ctx.fill();

  // décors en parallaxe : montagnes lointaines, collines, forêts
  drawMountains(0.08, 520, 230, "rgba(255,255,255,0.13)", true);
  drawMountains(0.18, 600, 160, "rgba(0,0,0,0.22)", false);
  drawForest(0.30, 650, 120, "rgba(0,0,0,0.30)", "rgba(255,255,255,0.35)", 150);
  drawForest(0.55, 700, 180, "rgba(0,0,0,0.42)", "rgba(255,255,255,0.45)", 230);
}

// ---------- Neige (3 couches, avec vent) ----------
const snow = Array.from({ length: 260 }, (_, i) => {
  const layer = i % 3; // 0 loin, 1 milieu, 2 près
  return { x: hash(i + 2000) * 1280, y: hash(i + 3000) * 720, layer,
    r: [1, 1.8, 3][layer], v: [30, 60, 110][layer] * (0.8 + hash(i + 4000) * 0.4), ph: hash(i + 5000) * 6.28 };
});

function drawSnow(dt) {
  const t = performance.now() / 1000;
  ctx.fillStyle = "#fff";
  for (const f of snow) {
    f.y += f.v * dt;
    f.x += (Math.sin(t * 0.7 + f.ph) * 20 + 25 * (f.layer + 1) * 0.4) * dt; // dérive + vent
    if (f.y > 730) { f.y = -6; f.x = Math.random() * 1280; }
    f.x = ((f.x % 1300) + 1300) % 1300;
    const sx = ((f.x - camX * [0.05, 0.15, 0.4][f.layer]) % 1300 + 1300) % 1300 - 10;
    ctx.globalAlpha = [0.45, 0.7, 0.95][f.layer];
    if (f.layer === 0) ctx.fillRect(sx, f.y, f.r, f.r);
    else { ctx.beginPath(); ctx.arc(sx, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

// ---------- Plateformes ----------
function drawProp(kind, x, y, h) { // (x, y) = pied de l'objet
  switch (kind) {
    case 0: drawPine(x, y, 70 + h * 40, "#1d6b34", "#ffffff"); break;
    case 1: { // cadeau
      const s = 26 + h * 14, col = ["#e62633", "#2b8fe6", "#ffd24a", "#33b359"][Math.floor(h * 3.99)];
      ctx.fillStyle = col; ctx.fillRect(x - s / 2, y - s, s, s);
      ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(x - 3, y - s, 6, s); ctx.fillRect(x - s / 2, y - s / 2 - 3, s, 6);
      ctx.beginPath(); ctx.arc(x - 6, y - s - 3, 6, 0, Math.PI * 2); ctx.arc(x + 6, y - s - 3, 6, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 2: { // canne en sucre d'orge
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 7; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46); ctx.arc(x + 10, y - 46, 10, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = "#e62633"; ctx.lineWidth = 7; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46); ctx.arc(x + 10, y - 46, 10, Math.PI, 0); ctx.stroke();
      ctx.setLineDash([]); ctx.lineCap = "butt";
      break;
    }
    case 3: { // bonhomme de neige
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(x, y - 14, 16, 0, Math.PI * 2); ctx.arc(x, y - 38, 12, 0, Math.PI * 2); ctx.arc(x, y - 56, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#222"; ctx.fillRect(x - 4, y - 59, 2, 2); ctx.fillRect(x + 3, y - 59, 2, 2);
      ctx.fillStyle = "#ff8c1a"; ctx.beginPath(); ctx.moveTo(x, y - 55); ctx.lineTo(x + 12, y - 53); ctx.lineTo(x, y - 51); ctx.fill();
      ctx.fillStyle = "#222"; ctx.fillRect(x - 9, y - 68, 18, 4); ctx.fillRect(x - 6, y - 78, 12, 10); // chapeau
      ctx.fillStyle = "#e62633"; ctx.fillRect(x - 9, y - 47, 18, 4);                                   // écharpe
      break;
    }
    default: { // lampadaire lumineux
      const t = performance.now() / 1000;
      ctx.fillStyle = "#2a2a35"; ctx.fillRect(x - 2, y - 90, 4, 90); ctx.fillRect(x - 8, y - 96, 16, 8);
      const lg = ctx.createRadialGradient(x, y - 84, 2, x, y - 84, 70);
      lg.addColorStop(0, `rgba(255,220,130,${0.55 + 0.1 * Math.sin(t * 3 + x)})`); lg.addColorStop(1, "rgba(255,220,130,0)");
      ctx.fillStyle = lg; ctx.fillRect(x - 70, y - 154, 140, 140);
      ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(x, y - 84, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawIce(r) {
  const t = performance.now() / 1000;
  const gr = ctx.createLinearGradient(0, r.y, 0, r.y + Math.min(r.h, 240));
  gr.addColorStop(0, "#d8f4ff"); gr.addColorStop(0.15, "#8fd3f5"); gr.addColorStop(1, "#1d4f7a");
  ctx.fillStyle = gr; ctx.fillRect(r.x, r.y, r.w, r.h);
  // reflets diagonaux
  ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  for (let sx = r.x - 200; sx < r.x + r.w; sx += 90) {
    ctx.beginPath(); ctx.moveTo(sx, r.y + 260); ctx.lineTo(sx + 22, r.y + 260); ctx.lineTo(sx + 142, r.y); ctx.lineTo(sx + 120, r.y); ctx.fill();
  }
  ctx.restore();
  // surface brillante
  ctx.fillStyle = "#f4fcff"; ctx.fillRect(r.x, r.y - 2, r.w, 6);
  ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillRect(r.x, r.y + 6, r.w, 3);
  // étincelles
  ctx.fillStyle = "#fff";
  for (let i = 0; i < Math.floor(r.w / 60); i++) {
    const a = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7 + r.x);
    const sx = r.x + 20 + hash(r.x + i) * (r.w - 40);
    ctx.globalAlpha = a; ctx.fillRect(sx - 4, r.y + 1, 8, 1.5); ctx.fillRect(sx - 0.75, r.y - 3, 1.5, 8);
  }
  ctx.globalAlpha = 1;
  // glaçons
  ctx.fillStyle = "rgba(230,250,255,0.95)";
  for (let sx = r.x + 10; sx < r.x + r.w - 10; sx += 26) {
    if (hash(sx * 0.9) < 0.3) continue;
    const ih = 10 + hash(sx) * 20;
    ctx.beginPath(); ctx.moveTo(sx - 4, r.y + 10); ctx.lineTo(sx, r.y + 10 + ih); ctx.lineTo(sx + 4, r.y + 10); ctx.fill();
  }
}

function drawPlatform(r) {
  if (r.ground && r.ice) {
    drawIce(r);
  } else if (r.ground) {
    // décors posés dessus (déterministes selon la position)
    if (r.w >= 300) {
      const n = r.w > 500 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const hx = hash(r.x * 0.013 + i * 17), hk = hash(r.x * 0.031 + i * 5), hh = hash(r.x * 0.07 + i);
        if (hx < 0.2) continue;
        drawProp(Math.floor(hk * 5), r.x + 40 + hx * (r.w - 80), r.y + 2, hh);
      }
    }
    // corps avec dégradé vers le bas
    const gr = ctx.createLinearGradient(0, r.y, 0, r.y + Math.min(r.h, 260));
    gr.addColorStop(0, r.c); gr.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = r.c; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = gr; ctx.fillRect(r.x, r.y, r.w, r.h);
    // petites taches de texture
    ctx.fillStyle = "rgba(0,0,0,0.10)";
    for (let tx = r.x + 14; tx < r.x + r.w - 10; tx += 46) {
      const ty = r.y + 34 + hash(tx) * 90;
      ctx.beginPath(); ctx.arc(tx, ty, 3 + hash(tx + 1) * 4, 0, Math.PI * 2); ctx.fill();
    }
    // couche de neige festonnée
    ctx.fillStyle = r.top;
    ctx.beginPath(); ctx.moveTo(r.x, r.y - 2);
    for (let sx = r.x; sx < r.x + r.w; sx += 22) {
      const bump = 8 + hash(sx) * 10;
      ctx.lineTo(sx, r.y - 2); ctx.quadraticCurveTo(sx + 11, r.y + bump * 1.6, Math.min(sx + 22, r.x + r.w), r.y - 2);
    }
    ctx.lineTo(r.x + r.w, r.y - 6); ctx.lineTo(r.x, r.y - 6); ctx.fill();
    ctx.fillRect(r.x, r.y - 4, r.w, 10);
    // glaçons
    ctx.fillStyle = "rgba(220,245,255,0.9)";
    for (let sx = r.x + 10; sx < r.x + r.w - 10; sx += 30) {
      if (hash(sx * 0.7) < 0.4) continue;
      const ih = 8 + hash(sx) * 16;
      ctx.beginPath(); ctx.moveTo(sx - 4, r.y + 12); ctx.lineTo(sx, r.y + 12 + ih); ctx.lineTo(sx + 4, r.y + 12); ctx.fill();
    }
  } else {
    // plateforme sucre d'orge : bâton à rayures obliques
    ctx.save();
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(r.x, r.y, r.w, r.h, 12) : ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    ctx.fillStyle = "#fff"; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = r.c;
    for (let sx = r.x - r.h; sx < r.x + r.w; sx += 26) {
      ctx.beginPath(); ctx.moveTo(sx, r.y + r.h); ctx.lineTo(sx + 13, r.y + r.h); ctx.lineTo(sx + 13 + r.h, r.y); ctx.lineTo(sx + r.h, r.y); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(r.x, r.y, r.w, 5); // reflet
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.9)"; // petite neige dessus
    ctx.fillRect(r.x + 6, r.y - 3, r.w - 12, 4);
  }
  if (mode === "endless" && r.stepped) { ctx.fillStyle = "#ffd24a"; ctx.fillRect(r.x, r.y - 2, r.w, 3); }
}

// ---------- Sapin d'arrivée ----------
function drawGoalTree(goal) {
  const t = performance.now() / 1000;
  const cx = goal.x + goal.w / 2;
  const gl = ctx.createRadialGradient(cx, goal.y + 50, 10, cx, goal.y + 50, 140);
  gl.addColorStop(0, "rgba(255,230,140,0.35)"); gl.addColorStop(1, "rgba(255,230,140,0)");
  ctx.fillStyle = gl; ctx.fillRect(cx - 140, goal.y - 90, 280, 280);
  drawPine(cx, goal.y + goal.h, goal.h * 1.1, "#1f8a3b", "rgba(255,255,255,0.9)");
  const cols = ["#e62633", "#ffd24a", "#2b8fe6", "#fff"];
  for (let i = 0; i < 12; i++) { // guirlande de lumières clignotantes
    const a = hash(i) * 6.28, rr = 8 + hash(i + 40) * 26;
    const lx = cx + Math.cos(a) * rr * 0.9, ly = goal.y + 30 + hash(i + 80) * 70;
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i);
    ctx.fillStyle = cols[i % 4]; ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffd700"; // étoile à 5 branches
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? 6 : 14, a = -Math.PI / 2 + i * Math.PI / 5;
    ctx.lineTo(cx + Math.cos(a) * rr, goal.y - 8 + Math.sin(a) * rr);
  }
  ctx.fill();
}

// ---------- Pièces ----------
function drawCoins(list) {
  const t = performance.now() / 1000;
  for (const c of list) {
    if (c.taken || c.x < camX - 30 || c.x > camX + canvas.width + 30) continue;
    const bob = Math.sin(t * 3 + c.x * 0.05) * 3;
    const y = c.y + bob;
    if (c.v >= 5) { // diamant
      const gl = ctx.createRadialGradient(c.x, y, 2, c.x, y, 30);
      gl.addColorStop(0, "rgba(140,230,255,0.6)"); gl.addColorStop(1, "rgba(140,230,255,0)");
      ctx.fillStyle = gl; ctx.fillRect(c.x - 30, y - 30, 60, 60);
      ctx.fillStyle = "#6fdcff"; ctx.beginPath(); ctx.moveTo(c.x, y - 13); ctx.lineTo(c.x + 12, y - 3); ctx.lineTo(c.x, y + 14); ctx.lineTo(c.x - 12, y - 3); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.moveTo(c.x, y - 13); ctx.lineTo(c.x - 12, y - 3); ctx.lineTo(c.x - 3, y - 3); ctx.fill();
      continue;
    }
    const wdt = Math.abs(Math.cos(t * 4 + c.x * 0.03)) * 8 + 1.5; // rotation
    ctx.fillStyle = "#b8860b"; ctx.beginPath(); ctx.ellipse(c.x, y, wdt + 1.5, 10.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd24a"; ctx.beginPath(); ctx.ellipse(c.x, y, wdt, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.ellipse(c.x - wdt * 0.3, y - 3, wdt * 0.35, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCoinIcon(x, y) {
  ctx.fillStyle = "#b8860b"; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd24a"; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#b8860b"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillText("$", x, y + 4);
}

// ---------- Dangers ----------
function drawHazards(list) {
  const t = performance.now() / 1000;
  for (const h of list) {
    if (h.x + h.w < camX - 30 || h.x > camX + canvas.width + 30) continue;
    if (h.type === "spike") {
      for (let i = 0; i < Math.round(h.w / 26); i++) {
        const x = h.x + i * 26;
        const g = ctx.createLinearGradient(x, h.y, x, h.y + h.h);
        g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#6ab8ee");
        ctx.fillStyle = g; ctx.strokeStyle = "#2f7fc0"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x, h.y + h.h); ctx.lineTo(x + 13, h.y); ctx.lineTo(x + 26, h.y + h.h); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (h.type === "spring") {
      const sq = Math.max(0, h.squash) / 0.2;          // 1 = écrasé
      const topY = h.y + 3 + sq * 8;
      ctx.fillStyle = "#2f8f4a"; ctx.fillRect(h.x, h.y + h.h - 5, h.w, 5);        // socle
      ctx.strokeStyle = "#cfd6df"; ctx.lineWidth = 3; ctx.beginPath();            // ressort
      const n = 4;
      ctx.moveTo(h.x + 6, h.y + h.h - 5);
      for (let i = 1; i <= n; i++) ctx.lineTo(h.x + (i % 2 ? h.w - 6 : 6), h.y + h.h - 5 - (h.h - 5 - (topY - h.y)) * i / n);
      ctx.stroke();
      ctx.fillStyle = "#e62633"; rrect(h.x - 2, topY - 4, h.w + 4, 7, 3); ctx.fill(); // plateau rouge
      ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(h.x + 2, topY - 3, h.w - 4, 2);
    } else if (h.type === "enemy" && h.alive) {
      ctx.save();
      ctx.translate(h.x + h.w / 2, h.y + h.h);
      ctx.scale(h.dir, 1);
      const b = Math.abs(Math.sin(t * 8 + h.x)) * 2;
      ctx.fillStyle = "#fff"; ctx.strokeStyle = "#9bb8d6"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(0, -13 - b, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -35 - b, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#222"; ctx.fillRect(-8, -49 - b, 16, 4); ctx.fillRect(-5.5, -58 - b, 11, 10);          // chapeau
      ctx.fillStyle = "#e62633"; ctx.fillRect(-10, -27 - b, 20, 4);                                            // écharpe
      ctx.fillStyle = "#111"; ctx.fillRect(1, -38 - b, 3, 3); ctx.fillRect(6, -38 - b, 3, 3);                  // yeux
      ctx.strokeStyle = "#111"; ctx.lineWidth = 1.6;                                                          // sourcils fâchés
      ctx.beginPath(); ctx.moveTo(0, -42 - b); ctx.lineTo(5, -40 - b); ctx.moveTo(10, -42 - b); ctx.lineTo(6, -40 - b); ctx.stroke();
      ctx.fillStyle = "#ff8c1a"; ctx.beginPath(); ctx.moveTo(8, -34 - b); ctx.lineTo(19, -32 - b); ctx.lineTo(8, -30 - b); ctx.fill(); // nez
      ctx.restore();
    }
  }
}
