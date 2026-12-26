// Moteur de rendu illustré (Master Pass) — toutes les critiques expertes intégrées :
// - Montagnes alpines continues sans encoche en V, silhouettes uniques par biome, névés fondus
// - Aurore boréale volumétrique en rideaux de plasma verticaux (ZÉRO bord dur)
// - 5 archétypes botaniques de sapins asymétriques avec neige pondérée côté lune & ancrage strict
// - Lac alpin optique avec rive organique + ombre de ligne d'eau + reflets alignés par fenêtre
// - Terrain biseauté avec retombée de neige latérale, glaçons en grappes organiques, bois sans neige dans l'atelier
// - Éclairage réel des lampadaires sur la neige, poussières dorées en intérieur (ZÉRO neige en intérieur)
// - Neige stratifiée en profondeur (ne recouvre plus la coupe souterraine des plateformes)

const VIEW_W = 1280, VIEW_H = 720;

const fract = v => v - Math.floor(v);
const hash = n => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = t => t * t * (3 - 2 * t);

function valueNoise1D(x, seed = 0) {
  const i = Math.floor(x);
  const f = smoothstep(x - i);
  return lerp(hash(i + seed * 97.3), hash(i + 1 + seed * 97.3), f);
}

function ridgeNoise(x, seed = 0, sharp = 1.75) {
  let sum = 0, amp = 0.56, freq = 1, norm = 0;
  for (let o = 0; o < 4; o++) {
    const n = valueNoise1D(x * freq, seed + o * 31.7);
    const r = 1 - Math.abs(n * 2 - 1);
    sum += Math.pow(r, sharp) * amp;
    norm += amp;
    freq *= 2.04;
    amp *= 0.45;
  }
  return sum / norm;
}

// ---------- 5 archétypes botaniques de sapins enneigés (neige pondérée côté lune, zéro rayures zèbre !) ----------
const spruceCache = new Map();

function buildSpruceSprite(variant, foliageCol, snowCol, shadowCol, trunkCol) {
  const cw = 220, ch = 290;
  const oc = document.createElement("canvas");
  oc.width = cw;
  oc.height = ch;
  const g = oc.getContext("2d");

  const cx = cw * 0.5;
  const base = ch - 12;
  const arch = variant % 5; // 0: élancé, 1: large cèdre neigeux, 2: penché au vent, 3: jeune sapin touffu, 4: majestueux
  const h = ch - (arch === 3 ? 62 : 34);
  const seed = variant * 73.1 + 19.7;
  const lean = arch === 2 ? 16 : (hash(seed + 1) - 0.5) * 9;
  const widthMul = [0.76, 1.12, 0.92, 1.02, 0.96][arch];
  const tiers = [6, 5, 6, 5, 6][arch];

  // Tronc légèrement courbé visible à la base
  g.fillStyle = trunkCol;
  g.beginPath();
  g.moveTo(cx - 8, base);
  g.quadraticCurveTo(cx - 4 + lean * 0.15, base - h * 0.25, cx - 3 + lean * 0.4, base - h * 0.48);
  g.lineTo(cx + 3 + lean * 0.4, base - h * 0.48);
  g.quadraticCurveTo(cx + 4 + lean * 0.15, base - h * 0.25, cx + 8, base);
  g.closePath();
  g.fill();

  for (let i = 0; i < tiers; i++) {
    const frac = i / (tiers - 1);
    const tierY = base - h * (0.14 + frac * 0.78) + (hash(seed + i * 23) - 0.5) * 8;
    const tierCx = cx + lean * Math.pow(frac, 1.15);
    const tierH = h * lerp(0.28, 0.15, frac);
    const wProf = Math.pow(1 - frac * 0.80, 0.82);
    const halfW = 72 * widthMul * wProf * (0.86 + hash(seed + i * 7) * 0.26);
    const leftW = halfW * (0.82 + hash(seed + i * 13) * 0.34);
    const rightW = halfW * (0.84 + hash(seed + i * 19) * 0.34);
    const droop = tierH * lerp(0.32, 0.14, frac);

    // 1. Silhouette touffue organique (grappes arrondies/déchiquetées, pas des triangles en scie)
    g.fillStyle = foliageCol;
    g.beginPath();
    g.moveTo(tierCx, tierY - tierH * 0.85);
    g.quadraticCurveTo(tierCx + rightW * 0.55, tierY - tierH * 0.18, tierCx + rightW, tierY + droop);
    const tufts = Math.max(4, Math.round(lerp(7, 4, frac)));
    for (let k = tufts - 1; k >= 0; k--) {
      const u0 = k / tufts;
      const um = (k + 0.5) / tufts;
      const x0 = lerp(tierCx - leftW, tierCx + rightW, u0);
      const xm = lerp(tierCx - leftW, tierCx + rightW, um);
      const archY = Math.sin(um * Math.PI) * tierH * 0.14;
      const jy = (hash(seed + i * 41 + k * 7) - 0.5) * 9;
      const yBase = tierY + droop * (1 - Math.sin(u0 * Math.PI) * 0.38) + archY;
      g.quadraticCurveTo(xm, yBase + 9 + jy, x0, yBase - 1 + jy * 0.5);
    }
    g.quadraticCurveTo(tierCx - leftW * 0.55, tierY - tierH * 0.18, tierCx, tierY - tierH * 0.85);
    g.closePath();
    g.fill();

    // 2. Volume cylindrique : ombre profonde à gauche & dessous, lueur douce côté lune (droite)
    const vol = g.createLinearGradient(tierCx - leftW, tierY + droop, tierCx + rightW, tierY - tierH * 0.5);
    vol.addColorStop(0, "rgba(0, 6, 16, 0.42)");
    vol.addColorStop(0.52, "rgba(0, 0, 0, 0.12)");
    vol.addColorStop(1, "rgba(255, 255, 255, 0.08)");
    g.fillStyle = vol;
    g.fill();

    // 3. Congères de neige sculptées, PONDÉRÉES vers le haut-droit (côté lune), laissant le flanc gauche sombre !
    if (snowCol) {
      g.save();
      g.beginPath();
      // La neige couvre surtout la moitié droite éclairée et quelques poches à gauche (jamais une barre blanche horizontale !)
      const snowLeftFrac = 0.42 + hash(seed + i * 31) * 0.28;
      const sxLeft = tierCx - leftW * snowLeftFrac;
      const sxRight = tierCx + rightW * 0.90;
      g.moveTo(tierCx + 1, tierY - tierH * 0.84);
      g.quadraticCurveTo(tierCx + rightW * 0.50, tierY - tierH * 0.24, sxRight, tierY + droop * 0.52);
      const lobes = Math.max(3, Math.round(lerp(5, 3, frac)));
      for (let k = lobes - 1; k >= 0; k--) {
        const u0 = k / lobes;
        const um = (k + 0.5) / lobes;
        const x0 = lerp(sxLeft, sxRight, u0);
        const xm = lerp(sxLeft, sxRight, um);
        const dropCurve = tierY + droop * lerp(0.18, 0.44, um) - Math.sin(um * Math.PI) * tierH * 0.22;
        const puff = lerp(11, 5, frac) * (0.65 + hash(seed + i * 29 + k * 13) * 0.65);
        g.quadraticCurveTo(xm, dropCurve + puff, x0, dropCurve - 1);
      }
      g.quadraticCurveTo(tierCx - leftW * snowLeftFrac * 0.45, tierY - tierH * 0.35, tierCx + 1, tierY - tierH * 0.84);
      g.closePath();

      const sg = g.createLinearGradient(sxLeft, tierY + droop * 0.5, sxRight, tierY - tierH * 0.75);
      sg.addColorStop(0, shadowCol);
      sg.addColorStop(0.45, snowCol);
      sg.addColorStop(1, snowCol);
      g.fillStyle = sg;
      g.fill();
      g.restore();
    }
  }

  // Cime organique enneigée sur son versant droit
  const tipX = cx + lean;
  const tipY = base - h;
  g.fillStyle = foliageCol;
  g.beginPath();
  g.moveTo(tipX, tipY - 11);
  g.quadraticCurveTo(tipX + 6, tipY + 6, tipX + 9, tipY + 18);
  g.lineTo(tipX - 8, tipY + 18);
  g.quadraticCurveTo(tipX - 5, tipY + 5, tipX, tipY - 11);
  g.closePath(); g.fill();
  if (snowCol) {
    g.fillStyle = snowCol;
    g.beginPath();
    g.moveTo(tipX, tipY - 11);
    g.quadraticCurveTo(tipX + 6, tipY + 4, tipX + 7, tipY + 11);
    g.quadraticCurveTo(tipX + 2, tipY + 14, tipX - 2, tipY + 8);
    g.closePath(); g.fill();
  }

  return oc;
}

function getSpruceSprite(variant, foliageCol, snowCol, shadowCol, trunkCol) {
  const v = ((variant % 5) + 5) % 5;
  const key = `${v}|${foliageCol}|${snowCol || ""}|${shadowCol || ""}|${trunkCol}`;
  let spr = spruceCache.get(key);
  if (!spr) {
    spr = buildSpruceSprite(v, foliageCol, snowCol, shadowCol, trunkCol);
    spruceCache.set(key, spr);
  }
  return spr;
}

function drawSpruce(x, baseY, h, variant, foliageCol, snowCol, shadowCol, trunkCol, sway = 0, alpha = 1) {
  const spr = getSpruceSprite(variant, foliageCol, snowCol, shadowCol, trunkCol);
  const scale = h / 252;
  const dw = spr.width * scale;
  const dh = spr.height * scale;
  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  ctx.translate(x, baseY);
  if (sway !== 0) ctx.transform(1, 0, sway, 1, 0, 0);
  ctx.drawImage(spr, -dw * 0.5, -dh + 12 * scale, dw, dh);
  ctx.restore();
}

// ---------- Ciel, étoiles, lune réaliste, nuages rim-lit, aurore volumétrique ----------
const stars = Array.from({ length: 180 }, (_, i) => {
  const tintRoll = hash(i + 1700);
  const col = tintRoll < 0.18 ? "#ffe7c2" : tintRoll < 0.36 ? "#c7e4ff" : "#ffffff";
  return {
    x: hash(i) * VIEW_W,
    y: hash(i + 500) * 375,
    r: 0.55 + Math.pow(hash(i + 900), 2.0) * 2.0,
    ph: hash(i + 1300) * 6.28,
    sp: 0.9 + hash(i + 2100) * 2.0,
    col,
    cross: i < 5, // Éclats en croix réservés aux 5 étoiles les plus brillantes uniquement
  };
});

let shootingStar = { active: false, timer: 4.5, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.6 };

function updateShootingStar(dt) {
  if (!shootingStar.active) {
    shootingStar.timer -= dt;
    if (shootingStar.timer <= 0) {
      shootingStar.active = true;
      shootingStar.x = 220 + Math.random() * 880;
      shootingStar.y = 35 + Math.random() * 140;
      shootingStar.vx = -380 - Math.random() * 220;
      shootingStar.vy = 105 + Math.random() * 85;
      shootingStar.life = 0;
      shootingStar.maxLife = 0.5 + Math.random() * 0.35;
      shootingStar.timer = 7 + Math.random() * 11;
    }
  } else {
    shootingStar.life += dt;
    shootingStar.x += shootingStar.vx * dt;
    shootingStar.y += shootingStar.vy * dt;
    if (shootingStar.life >= shootingStar.maxLife) shootingStar.active = false;
  }
}

function getMoonPos(moon) {
  if (!moon) return null;
  if (typeof mode !== "undefined" && mode === "menu") {
    return { x: 1126, y: 98, r: moon.r * 0.94 };
  }
  return { x: moon.x - (camX * 0.012 % 240) * 0.12, y: moon.y, r: moon.r };
}

// Lune réaliste : mers lunaires fondues en dégradés doux (fini les 5 pois gris !)
function drawMoon(moon, t) {
  if (!moon) return;
  const pos = getMoonPos(moon);
  const { x: mx, y: my, r } = pos;

  const outer = ctx.createRadialGradient(mx, my, r * 0.4, mx, my, r * 5.2);
  outer.addColorStop(0, moon.glow);
  outer.addColorStop(0.32, moon.glow.replace(/[\d.]+\)$/, "0.14)"));
  outer.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = outer;
  ctx.beginPath(); ctx.arc(mx, my, r * 5.2, 0, Math.PI * 2); ctx.fill();

  const inner = ctx.createRadialGradient(mx, my, r * 0.82, mx, my, r * 1.9);
  inner.addColorStop(0, "rgba(255,252,240,0.44)");
  inner.addColorStop(1, "rgba(255,252,240,0)");
  ctx.fillStyle = inner;
  ctx.beginPath(); ctx.arc(mx, my, r * 1.9, 0, Math.PI * 2); ctx.fill();

  ctx.save();
  ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.clip();
  const disc = ctx.createRadialGradient(mx - r * 0.22, my - r * 0.26, r * 0.08, mx, my, r * 1.12);
  disc.addColorStop(0, "#ffffff");
  disc.addColorStop(0.68, moon.color);
  disc.addColorStop(1, "#cfc6b2");
  ctx.fillStyle = disc;
  ctx.fillRect(mx - r, my - r, r * 2, r * 2);

  // Mers lunaires organiques fondues en dégradés radiaux doux (aucun cercle plat)
  const maria = [
    [-0.24, -0.20, 0.46, 0.085],
    [0.20, -0.06, 0.36, 0.075],
    [0.14, 0.32, 0.32, 0.065],
    [-0.26, 0.22, 0.28, 0.055],
  ];
  for (const [dx, dy, mr, op] of maria) {
    const px = mx + dx * r, py = my + dy * r, pr = mr * r;
    const mg = ctx.createRadialGradient(px, py, pr * 0.1, px, py, pr);
    mg.addColorStop(0, `rgba(115, 124, 150, ${op})`);
    mg.addColorStop(0.6, `rgba(115, 124, 150, ${op * 0.45})`);
    mg.addColorStop(1, "rgba(115, 124, 150, 0)");
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Aurore boréale volumétrique en rideaux de plasma verticaux (ZÉRO bord dur haut ou bas !)
function drawAurora(aurora, t) {
  if (!aurora) return;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const cols = aurora.colors;
  for (let band = 0; band < cols.length; band++) {
    const baseY = 175 + band * 34;
    const speed = 0.26 + band * 0.09;
    const par = 0.022 + band * 0.01;
    const off = camX * par;
    const count = 46;
    const step = (VIEW_W + 160) / count;
    for (let i = 0; i <= count; i++) {
      const sx = -80 + i * step;
      const wx = (sx + off) * 0.0038;
      const footY = baseY
        + Math.sin(wx + t * speed + band * 2.2) * 34
        + Math.cos(wx * 1.9 - t * speed * 0.65) * 15;
      const rayH = 125 + Math.sin(wx * 2.8 + t * 0.7 + band) * 44;
      const pulse = 0.48 + 0.52 * Math.sin(wx * 2.1 - t * 0.85 + band * 1.7 + i * 0.18);
      const rx = step * 1.45;
      const ry = rayH * 0.62;
      const cy = footY - rayH * 0.45;

      ctx.save();
      ctx.translate(sx, cy);
      ctx.scale(1, ry / rx);
      const pg = ctx.createRadialGradient(0, rx * 0.24, 2, 0, 0, rx);
      pg.addColorStop(0, cols[band]);
      pg.addColorStop(0.38, cols[band].replace(/[\d.]+\)$/, "0.18)"));
      pg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.58 * pulse;
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

// Nuages de ciel volumétriques avec liseré argenté face à la lune (fini les soucoupes volantes !)
function drawSkyClouds(t, par = 0.035, yBase = 148, opacity = 0.20) {
  const off = camX * par + t * 5.5;
  const spacing = 420;
  const first = Math.floor(off / spacing) - 1;
  const last = Math.ceil((off + VIEW_W) / spacing) + 1;
  ctx.save();
  for (let k = first; k <= last; k++) {
    if (hash(k * 13.1) < 0.34) continue;
    const x = k * spacing + hash(k * 7.3) * 150 - off;
    const y = yBase + (hash(k * 19.7) - 0.5) * 76;
    const sc = 0.72 + hash(k * 23.1) * 0.55;

    ctx.save();
    ctx.globalAlpha = opacity;
    const drawCloudShape = (ox, oy) => {
      ctx.beginPath();
      ctx.moveTo(x - 68 * sc + ox, y + 12 * sc + oy);
      ctx.quadraticCurveTo(x - 74 * sc + ox, y - 4 * sc + oy, x - 44 * sc + ox, y - 8 * sc + oy);
      ctx.quadraticCurveTo(x - 28 * sc + ox, y - 30 * sc + oy, x + 2 * sc + ox, y - 22 * sc + oy);
      ctx.quadraticCurveTo(x + 26 * sc + ox, y - 34 * sc + oy, x + 48 * sc + ox, y - 10 * sc + oy);
      ctx.quadraticCurveTo(x + 74 * sc + ox, y - 6 * sc + oy, x + 70 * sc + ox, y + 12 * sc + oy);
      ctx.closePath();
    };
    // Liseré argenté côté lune (légèrement décalé vers la droite/haut)
    drawCloudShape(2, -1.5);
    ctx.fillStyle = "rgba(225, 240, 255, 0.42)";
    ctx.fill();
    // Corps du nuage dégradé crépusculaire
    drawCloudShape(0, 0);
    const cg = ctx.createLinearGradient(x, y - 30 * sc, x, y + 14 * sc);
    cg.addColorStop(0, "rgba(130, 152, 198, 0.72)");
    cg.addColorStop(1, "rgba(38, 52, 92, 0.78)");
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// ---------- Montagnes alpines continues sans AUCUNE encoche en V ni triangle origami ----------
function sampleMountainHeights(par, base, amp, freq, seed, sharp = 1.75) {
  const off = camX * par;
  const step = 14;
  const pts = [];
  for (let sx = -260; sx <= VIEW_W + 260; sx += step) {
    const wx = sx + off;
    const r = ridgeNoise(wx * freq, seed, sharp);
    const broad = valueNoise1D(wx * freq * 0.34, seed + 19.1);
    const y = base - (r * 0.76 + broad * 0.24) * amp;
    pts.push({ sx, wx, y });
  }
  return pts;
}

function drawAlpineRange(par, base, amp, freq, seed, sharp, lightCol, shadowCol, snowCol, mistCol, clipBottom = VIEW_H) {
  const pts = sampleMountainHeights(par, base, amp, freq, seed, sharp);

  ctx.save();
  // 1. Silhouette globale de la chaîne (face à l'ombre)
  ctx.beginPath();
  ctx.moveTo(pts[0].sx, clipBottom);
  for (const pt of pts) ctx.lineTo(pt.sx, pt.y);
  ctx.lineTo(pts[pts.length - 1].sx, clipBottom);
  ctx.closePath();
  ctx.fillStyle = shadowCol;
  ctx.fill();
  ctx.clip();

  // 2. Éclairage alpin soyeux : dégradé directionnel doux + névés fondus sur les versants face à la lune (ZÉRO polygone tranchant !)
  const bodyGrad = ctx.createLinearGradient(0, base - amp, 0, clipBottom);
  bodyGrad.addColorStop(0, lightCol);
  bodyGrad.addColorStop(0.45, shadowCol);
  bodyGrad.addColorStop(1, shadowCol);
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, base - amp - 10, VIEW_W, clipBottom - (base - amp) + 20);
  ctx.globalAlpha = 1;

  let i = 0;
  while (i < pts.length - 1) {
    if (pts[i + 1].y <= pts[i].y) { i++; continue; }
    const start = i;
    while (i < pts.length - 1 && pts[i + 1].y >= pts[i].y - 0.8) i++;
    const end = i;
    if (end - start < 2) continue;

    const pTop = pts[start];
    const pBot = pts[end];
    const runH = pBot.y - pTop.y;
    if (runH < 10) continue;

    // Bande de versant éclairé qui suit exactement la crête descendante et se fond à 0 % vers le bas
    const bandDepth = Math.min(110, runH * 0.9 + 34);
    const litG = ctx.createLinearGradient(pTop.sx, pTop.y, pTop.sx - 18, pBot.y + bandDepth);
    litG.addColorStop(0, lightCol);
    litG.addColorStop(0.5, lightCol);
    litG.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = litG;
    ctx.beginPath();
    ctx.moveTo(pTop.sx, pTop.y - 2);
    for (let k = start + 1; k <= end; k++) ctx.lineTo(pts[k].sx, pts[k].y - 2);
    for (let k = end; k >= start; k--) {
      const frac = (k - start) / (end - start);
      const depth = bandDepth * Math.sin(frac * Math.PI * 0.85 + 0.15);
      ctx.lineTo(pts[k].sx - depth * 0.25, pts[k].y + depth);
    }
    ctx.closePath();
    ctx.fill();

    // Fin névé lumineux fondu sur la crête haute face à la lune
    const elev = (base - pTop.y) / amp;
    if (snowCol && elev > 0.45) {
      const str = smoothstep(Math.min(1, (elev - 0.45) / 0.40));
      const snowDepth = 26 * str + 10;
      const sg = ctx.createLinearGradient(pTop.sx, pTop.y, pTop.sx, pBot.y + snowDepth);
      sg.addColorStop(0, snowCol);
      sg.addColorStop(0.6, snowCol.replace(/[\d.]+\)$/, `${(0.22 * str).toFixed(2)})`));
      sg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      const sEnd = Math.min(end, start + Math.max(2, Math.round((end - start) * 0.78)));
      ctx.moveTo(pTop.sx, pTop.y - 1);
      for (let k = start + 1; k <= sEnd; k++) ctx.lineTo(pts[k].sx, pts[k].y - 1);
      for (let k = sEnd; k >= start; k--) {
        const frac = (k - start) / Math.max(1, sEnd - start);
        const d = snowDepth * (1 - frac * 0.65);
        ctx.lineTo(pts[k].sx - d * 0.2, pts[k].y + d);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. Brume atmosphérique douce au pied des montagnes
  if (mistCol) {
    const mg = ctx.createLinearGradient(0, clipBottom - 145, 0, clipBottom);
    mg.addColorStop(0, "rgba(255,255,255,0)");
    mg.addColorStop(1, mistCol);
    ctx.fillStyle = mg;
    ctx.fillRect(0, clipBottom - 145, VIEW_W, 145);
  }
  ctx.restore();
  return pts;
}

// ---------- Silhouette monumentale du Grand Sapin de Noël (Niveau 10 !) ----------
function drawGrandTreeSilhouette(t) {
  const cx = 640 - (camX * 0.04 % 360);
  const baseY = 556;
  ctx.save();
  // Halo chaleureux lointain
  const aura = ctx.createRadialGradient(cx, 250, 20, cx, 290, 310);
  aura.addColorStop(0, "rgba(255, 224, 130, 0.14)");
  aura.addColorStop(1, "rgba(255, 224, 130, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(cx, 290, 310, 0, Math.PI * 2); ctx.fill();

  drawSpruce(cx, baseY, 445, 4, "#132930", "#6c76ab", "#2f3363", "#12101e", Math.sin(t * 0.6) * 0.005, 0.85);

  // Guirlandes dorées lointaines scintillantes
  ctx.strokeStyle = "rgba(255, 224, 132, 0.34)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const gy = 170 + i * 54;
    const gw = 24 + i * 24;
    ctx.beginPath();
    ctx.moveTo(cx - gw, gy);
    ctx.quadraticCurveTo(cx, gy + 18, cx + gw, gy);
    ctx.stroke();
    // Petites lumières sur la guirlande
    for (let j = 0; j < 5; j++) {
      const u = (j + 0.5) / 5;
      const lx = lerp(cx - gw, cx + gw, u);
      const ly = gy + 4 * u * (1 - u) * 18;
      const pulse = 0.45 + 0.55 * Math.sin(t * 2.5 + i * 1.9 + j * 1.3);
      ctx.fillStyle = j % 2 === 0 ? `rgba(255, 232, 140, ${0.75 * pulse})` : `rgba(255, 130, 145, ${0.65 * pulse})`;
      ctx.beginPath(); ctx.arc(lx, ly, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Étoile sommitale lointaine
  const sg = ctx.createRadialGradient(cx, 92, 2, cx, 92, 34);
  sg.addColorStop(0, "rgba(255, 246, 185, 0.9)");
  sg.addColorStop(1, "rgba(255, 224, 120, 0)");
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(cx, 92, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff4bd";
  ctx.beginPath(); ctx.arc(cx, 92, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- Chalets alpins (vraie cheminée en pierre, porte, fenêtres avec reflets alignés !) ----------
function getVisibleChalets(par, waterY) {
  const off = camX * par;
  const spacing = 290;
  const first = Math.floor(off / spacing) - 1;
  const last = Math.ceil((off + VIEW_W) / spacing) + 1;
  const list = [];
  for (let k = first; k <= last; k++) {
    const h0 = hash(k * 17.3 + 4.1);
    if (h0 < 0.36) continue;
    const x = k * spacing + hash(k * 9.7) * 105 - off;
    const w = 48 + hash(k * 29.1) * 32;
    const h = 28 + hash(k * 37.3) * 18;
    const y = waterY - 2 - hash(k * 11.9) * 8;
    const lit = hash(k * 43.7) > 0.14;
    const cols = w > 64 ? 3 : 2;
    const winXs = [];
    for (let i = 0; i < cols; i++) winXs.push(x + (i + 0.5) * (w / cols));
    list.push({ k, x, y, w, h, lit, winXs });
  }
  return list;
}

function drawAlpineVillage(chalets, t, silhouetteCol, snowCol) {
  for (const ch of chalets) {
    const { x, y, w, h, lit, k, winXs } = ch;
    const roofH = h * 0.62;
    const chX = x + w * 0.72;
    const chTopY = y - h - roofH * 0.78;

    // Vraie cheminée en pierre bien visible sur le toit + fumée qui en sort !
    ctx.fillStyle = "#26324d";
    ctx.fillRect(chX - 4.5, chTopY, 9, roofH * 0.72);
    ctx.fillStyle = snowCol;
    ctx.fillRect(chX - 5.5, chTopY - 2, 11, 2.5);
    if (lit) {
      ctx.save();
      for (let s = 0; s < 5; s++) {
        const age = ((t * 0.28 + s * 0.2 + hash(k * 5)) % 1);
        const sx = chX + Math.sin(t * 1.1 + s + k) * 5 + age * 22;
        const sy = chTopY - 3 - age * 46;
        ctx.globalAlpha = (1 - age) * 0.14;
        ctx.fillStyle = "#dce8f8";
        ctx.beginPath(); ctx.arc(sx, sy, 3 + age * 8.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Corps du chalet
    ctx.fillStyle = silhouetteCol;
    ctx.fillRect(x, y - h, w, h + 6);
    // Petite porte en bois sombre
    ctx.fillStyle = "rgba(8, 14, 28, 0.7)";
    ctx.fillRect(x + w * 0.5 - 4, y - 11, 8, 12);

    // Toit pentu + épais manteau de neige
    ctx.fillStyle = silhouetteCol;
    ctx.beginPath();
    ctx.moveTo(x - 7, y - h + 2);
    ctx.lineTo(x + w * 0.5, y - h - roofH);
    ctx.lineTo(x + w + 7, y - h + 2);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = snowCol;
    ctx.lineWidth = 4.2; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - 7, y - h + 1);
    ctx.lineTo(x + w * 0.5, y - h - roofH);
    ctx.lineTo(x + w + 7, y - h + 1);
    ctx.stroke();

    // Fenêtres dorées chaudes avec halo doux
    if (lit) {
      const flicker = 0.88 + 0.12 * Math.sin(t * 2.4 + k * 3.1);
      for (const wxCenter of winXs) {
        const wx = wxCenter - 4, wy = y - h * 0.68;
        const halo = ctx.createRadialGradient(wxCenter, wy + 5, 1, wxCenter, wy + 5, 22);
        halo.addColorStop(0, `rgba(255, 200, 105, ${0.36 * flicker})`);
        halo.addColorStop(1, "rgba(255, 185, 80, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(wxCenter, wy + 5, 22, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = `rgba(255, 224, 140, ${0.94 * flicker})`;
        ctx.fillRect(wx, wy, 8, 9);
        ctx.fillStyle = silhouetteCol;
        ctx.fillRect(wx + 3.5, wy, 1, 9);
        ctx.fillRect(wx, wy + 4, 8, 1);
      }
    }
  }
}

// ---------- Lac alpin optique (rive organique + ombre de ligne d'eau + reflets alignés par fenêtre !) ----------
function drawAlpineWater(theme, t, mountainPts, chalets) {
  const w = theme.water;
  if (!w) return;
  const wy = w.y;
  const wh = VIEW_H - wy;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, wy, VIEW_W, wh);
  ctx.clip();

  // 1. Dégradé Fresnel profond
  const wg = ctx.createLinearGradient(0, wy, 0, VIEW_H);
  wg.addColorStop(0, w.top);
  wg.addColorStop(0.45, w.bottom);
  wg.addColorStop(1, "#040814");
  ctx.fillStyle = wg;
  ctx.fillRect(0, wy, VIEW_W, wh);

  // 2. Reflet inversé adouci de la chaîne de montagnes
  if (mountainPts && mountainPts.length > 1) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    const rg = ctx.createLinearGradient(0, wy, 0, wy + 100);
    rg.addColorStop(0, "#050b1a");
    rg.addColorStop(1, "rgba(5, 11, 26, 0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(mountainPts[0].sx, wy);
    for (const pt of mountainPts) {
      const dist = Math.max(0, wy - pt.y);
      const ry = wy + dist * 0.44 + Math.sin(t * 1.0 + pt.sx * 0.032) * 1.4;
      ctx.lineTo(pt.sx, Math.min(VIEW_H, ry));
    }
    ctx.lineTo(mountainPts[mountainPts.length - 1].sx, wy);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // 3. Reflet doux de l'aurore boréale
  if (theme.aurora) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const col = theme.aurora.colors[0];
    const ag = ctx.createLinearGradient(0, wy, 0, wy + wh * 0.62);
    ag.addColorStop(0, col); ag.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = ag;
    ctx.fillRect(0, wy, VIEW_W, wh * 0.62);
    ctx.restore();
  }

  // 4. Quelques rides de surface très subtiles
  ctx.save();
  for (let i = 0; i < 28; i++) {
    const f = hash(i * 29.7);
    const ry = wy + 10 + Math.pow(f, 1.35) * (wh - 20);
    const drift = Math.sin(t * (0.6 + f * 0.5) + i * 2.3) * 14;
    const rx = ((hash(i * 13.3) * (VIEW_W + 160) - camX * (0.16 + f * 0.12) + drift) % (VIEW_W + 160) + (VIEW_W + 160)) % (VIEW_W + 160) - 80;
    const len = 18 + f * 48;
    ctx.globalAlpha = 0.035 + 0.03 * Math.sin(t * 1.0 + i);
    ctx.fillStyle = i % 3 === 0 ? "rgba(210, 232, 255, 0.8)" : "rgba(0, 5, 16, 0.9)";
    ctx.beginPath(); ctx.ellipse(rx, ry, len, 0.9 + f * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // 5. Chemin de lumière lunaire scintillant (strictement sous la lune)
  const moonPos = getMoonPos(theme.moon);
  if (moonPos) {
    const mx = moonPos.x;
    ctx.save();
    const glow = ctx.createRadialGradient(mx, wy + 10, 4, mx, wy + 52, 165);
    glow.addColorStop(0, "rgba(235, 245, 255, 0.22)");
    glow.addColorStop(1, "rgba(235, 245, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(mx, wy + 52, 165, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = w.shimmer || "#e8f2ff";
    for (let i = 0; i < 38; i++) {
      const f = i / 38;
      const ry = wy + 4 + Math.pow(f, 1.42) * (wh - 18);
      const spread = 10 + f * 52;
      const phase = t * (1.05 + (i % 5) * 0.22) + i * 2.13;
      const sway = Math.sin(phase) * spread * 0.42;
      const len = (14 + (1 - f) * 24) * (0.55 + 0.45 * Math.sin(phase * 0.7 + i));
      const alpha = (0.12 + (1 - f) * 0.34) * (0.65 + 0.35 * Math.cos(phase * 0.8));
      ctx.globalAlpha = alpha * w.reflectAlpha;
      ctx.beginPath(); ctx.ellipse(mx + sway, ry, len * 0.5, 0.85 + f * 0.95, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // 6. Reflets dorés alignés INDIVIDUELLEMENT sous chaque fenêtre illuminée de chalet (fini le chemin de pierres centré !)
  if (chalets && chalets.length) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const ch of chalets) {
      if (!ch.lit) continue;
      for (let wi = 0; wi < ch.winXs.length; wi++) {
        const wx = ch.winXs[wi];
        // Colonne lumineuse douce + fines rides tremblantes alignées exactement sous la fenêtre
        const colG = ctx.createLinearGradient(wx, wy, wx, wy + 52);
        colG.addColorStop(0, "rgba(255, 206, 112, 0.28)");
        colG.addColorStop(1, "rgba(255, 206, 112, 0)");
        ctx.fillStyle = colG;
        ctx.fillRect(wx - 5, wy + 2, 10, 50);

        for (let r = 0; r < 6; r++) {
          const f = r / 6;
          const ry = wy + 5 + f * 44;
          const sway = Math.sin(t * 1.6 + r * 1.5 + ch.k + wi) * (1.8 + f * 3.5);
          const rw = (4.5 + f * 5.5) * (0.7 + 0.3 * Math.sin(t * 1.3 + r + wi));
          ctx.globalAlpha = (1 - f) * 0.44;
          ctx.fillStyle = "#ffd685";
          ctx.beginPath(); ctx.ellipse(wx + sway, ry, rw, 1.0, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // 7. Ombre sombre de ligne d'eau (AO rive mouillée) + brume très douce
  const aoLine = ctx.createLinearGradient(0, wy, 0, wy + 10);
  aoLine.addColorStop(0, "rgba(2, 6, 16, 0.58)");
  aoLine.addColorStop(1, "rgba(2, 6, 16, 0)");
  ctx.fillStyle = aoLine;
  ctx.fillRect(0, wy, VIEW_W, 10);
  ctx.restore();

  // Rive enneigée organique et ondulée (fini la barre droite tirée à la règle !)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, wy + 2);
  for (let sx = 0; sx <= VIEW_W + 24; sx += 24) {
    const wx = sx + camX * 0.20;
    const bankH = 2.5 + valueNoise1D(wx * 0.009, 4.7) * 9.5 + valueNoise1D(wx * 0.025, 11.3) * 3.5;
    ctx.lineTo(sx, wy - bankH);
  }
  ctx.lineTo(VIEW_W + 24, wy + 2);
  ctx.closePath();
  const bankG = ctx.createLinearGradient(0, wy - 14, 0, wy + 2);
  bankG.addColorStop(0, theme.forest.farSnow || "#b8cfe8");
  bankG.addColorStop(1, theme.forest.far || "#1c3357");
  ctx.fillStyle = bankG;
  ctx.fill();
  ctx.restore();
}

// Colline enneigée continue sous une couche de forêt (garantit que ZÉRO sapin ne flotte jamais dans le vide !)
function drawForestHill(par, baseY, amp, topCol, botCol, seed) {
  const off = camX * par;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H + 10);
  for (let sx = -20; sx <= VIEW_W + 40; sx += 28) {
    const wx = sx + off;
    const y = baseY - valueNoise1D(wx * 0.0045, seed) * amp - valueNoise1D(wx * 0.012, seed + 7.1) * amp * 0.35;
    ctx.lineTo(sx, y);
  }
  ctx.lineTo(VIEW_W + 40, VIEW_H + 10);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, baseY - amp, 0, VIEW_H);
  g.addColorStop(0, topCol);
  g.addColorStop(0.28, botCol);
  g.addColorStop(1, botCol);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

function getForestHillY(wx, baseY, amp, seed) {
  return baseY - valueNoise1D(wx * 0.0045, seed) * amp - valueNoise1D(wx * 0.012, seed + 7.1) * amp * 0.35;
}

// ---------- Intérieurs riches & variés : Cuisine de Mamie + Atelier du Père Noël ----------
function drawKitchenBackdrop(t) {
  const par = 0.14;
  const off = camX * par;
  const spacing = 440;
  const first = Math.floor(off / spacing) - 1;
  const last = Math.ceil((off + VIEW_W) / spacing) + 1;

  ctx.save();
  ctx.fillStyle = "rgba(255, 200, 145, 0.032)";
  for (let sx = -((off * 0.5) % 48); sx < VIEW_W; sx += 48) ctx.fillRect(sx, 0, 20, 445);
  ctx.fillStyle = "#2b130c"; ctx.fillRect(0, 0, VIEW_W, 34);
  ctx.fillStyle = "rgba(255, 196, 130, 0.12)"; ctx.fillRect(0, 34, VIEW_W, 3);

  ctx.fillStyle = "rgba(38, 15, 10, 0.54)"; ctx.fillRect(0, 442, VIEW_W, VIEW_H - 442);
  ctx.fillStyle = "rgba(255, 200, 140, 0.14)"; ctx.fillRect(0, 439, VIEW_W, 5);
  ctx.strokeStyle = "rgba(20, 7, 4, 0.35)"; ctx.lineWidth = 2;
  for (let sx = -((off) % 72); sx < VIEW_W; sx += 72) {
    ctx.beginPath(); ctx.moveTo(sx, 444); ctx.lineTo(sx, VIEW_H); ctx.stroke();
  }

  for (let k = first; k <= last; k++) {
    const x = k * spacing + 110 - off;
    const wy = 88, ww = 164, wh = 236;

    // Fenêtre cintrée ouverte sur un VRAI paysage extérieur continu (différent à chaque fenêtre !)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, wy + wh); ctx.lineTo(x, wy + 74);
    ctx.arc(x + ww * 0.5, wy + 74, ww * 0.5, Math.PI, 0);
    ctx.lineTo(x + ww, wy + wh); ctx.closePath();
    ctx.clip();

    const ng = ctx.createLinearGradient(0, wy, 0, wy + wh);
    ng.addColorStop(0, "#081430"); ng.addColorStop(0.65, "#1f3d6e"); ng.addColorStop(1, "#3d6194");
    ctx.fillStyle = ng; ctx.fillRect(x, wy, ww, wh);

    // Sapins extérieurs variés décalés par l'indice de fenêtre k
    const treeCount = 2 + (Math.abs(k) % 2);
    for (let ti = 0; ti < treeCount; ti++) {
      const tx = x + 22 + hash(k * 23 + ti * 11) * (ww - 44);
      const th = 72 + hash(k * 37 + ti * 17) * 44;
      drawSpruce(tx, wy + wh + 10, th, Math.abs(k * 3 + ti), "#132a47", "#9cb8d9", "#4f6d94", "#101824", 0, 0.9);
    }

    // Neige qui tombe DEHORS uniquement (derrière la vitre !)
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    for (let f = 0; f < 18; f++) {
      const fx = x + ((hash(k * 31 + f) * ww + t * 14) % ww);
      const fy = wy + ((hash(k * 47 + f + 9) * wh + t * (22 + (f % 3) * 10)) % wh);
      ctx.beginPath(); ctx.arc(fx, fy, 1.4, 0, Math.PI * 2); ctx.fill();
    }
    const frost = ctx.createRadialGradient(x + ww * 0.5, wy + wh * 0.55, 28, x + ww * 0.5, wy + wh * 0.55, 130);
    frost.addColorStop(0, "rgba(255,255,255,0)"); frost.addColorStop(1, "rgba(220,242,255,0.28)");
    ctx.fillStyle = frost; ctx.fillRect(x, wy, ww, wh);
    ctx.restore();

    // Faisceau diagonal doux de clair de lune entrant par la fenêtre !
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const beam = ctx.createLinearGradient(x + ww * 0.5, wy + wh * 0.4, x - 90, VIEW_H);
    beam.addColorStop(0, "rgba(180, 215, 255, 0.09)");
    beam.addColorStop(1, "rgba(180, 215, 255, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x + 12, wy + wh); ctx.lineTo(x + ww - 12, wy + wh);
    ctx.lineTo(x + ww - 165, VIEW_H); ctx.lineTo(x - 165, VIEW_H);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // Cadre en bois + rebord + bougie variée
    ctx.strokeStyle = "#3a190f"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x, wy + wh); ctx.lineTo(x, wy + 74);
    ctx.arc(x + ww * 0.5, wy + 74, ww * 0.5, Math.PI, 0); ctx.lineTo(x + ww, wy + wh); ctx.closePath(); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + ww * 0.5, wy); ctx.lineTo(x + ww * 0.5, wy + wh);
    ctx.moveTo(x, wy + 132); ctx.lineTo(x + ww, wy + 132); ctx.stroke();
    ctx.fillStyle = "#4d2315"; rrect(x - 10, wy + wh - 2, ww + 20, 11, 3); ctx.fill();

    const cx = x + (Math.abs(k) % 2 === 0 ? ww * 0.74 : ww * 0.28), cy = wy + wh - 2;
    const flick = 0.85 + 0.15 * Math.sin(t * 7 + k * 3);
    const cg = ctx.createRadialGradient(cx, cy - 22, 2, cx, cy - 22, 34);
    cg.addColorStop(0, `rgba(255, 224, 130, ${0.52 * flick})`); cg.addColorStop(1, "rgba(255, 190, 80, 0)");
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy - 22, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff3d6"; ctx.fillRect(cx - 4, cy - 17, 8, 17);
    ctx.fillStyle = "#ffcf4d"; ctx.beginPath(); ctx.ellipse(cx, cy - 22, 3, 5.5 * flick, 0, 0, Math.PI * 2); ctx.fill();

    // Étagère variée selon la travée k (bocaux, bols empilés, poêles de cuivre brillantes, rouleau, pots de confiture)
    const sx = x + ww + 48;
    ctx.fillStyle = "#3a190e"; rrect(sx, 258, 178, 11, 3); ctx.fill();
    const bay = ((k % 3) + 3) % 3;
    if (bay === 0) {
      // Bocal à biscuits + rouleau à pâtisserie + poêle de cuivre à reflet métallique
      ctx.fillStyle = "rgba(255, 232, 200, 0.24)"; rrect(sx + 16, 220, 30, 38, 7); ctx.fill();
      ctx.fillStyle = "#6e3218"; rrect(sx + 20, 214, 22, 7, 2); ctx.fill();
      ctx.fillStyle = "#8f5127"; rrect(sx + 74, 245, 64, 13, 6); ctx.fill();
      ctx.fillStyle = "#5c2e12"; ctx.fillRect(sx + 62, 249, 12, 5); ctx.fillRect(sx + 138, 249, 12, 5);
    } else if (bay === 1) {
      // Bols en céramique empilés + pot de confiture rouge
      ctx.fillStyle = "#d9c2a3"; ctx.beginPath(); ctx.arc(sx + 48, 246, 22, 0, Math.PI); ctx.fill();
      ctx.fillStyle = "#b83939"; ctx.beginPath(); ctx.arc(sx + 48, 236, 16, 0, Math.PI); ctx.fill();
      ctx.fillStyle = "rgba(215, 58, 66, 0.55)"; rrect(sx + 106, 226, 26, 32, 5); ctx.fill();
      ctx.fillStyle = "#f5e3c6"; rrect(sx + 104, 222, 30, 6, 2); ctx.fill();
    } else {
      // Théière en cuivre + 2 petits pots d'épices
      ctx.fillStyle = "rgba(214, 124, 62, 0.58)"; ctx.beginPath(); ctx.arc(sx + 56, 242, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e8a060"; ctx.fillRect(sx + 50, 221, 12, 5);
      ctx.fillStyle = "rgba(255, 226, 180, 0.25)"; rrect(sx + 108, 232, 18, 26, 4); rrect(sx + 134, 236, 18, 22, 4); ctx.fill();
    }
    // Poêle & casserole de cuivre suspendues (ovales plats avec manche & liseré brillant — plus des boules !)
    for (const [dx, rx, ry, len] of [[38, 20, 12, 26], [122, 16, 16, 32]]) {
      ctx.strokeStyle = "#2b120b"; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(sx + dx, 269); ctx.lineTo(sx + dx, 269 + len); ctx.stroke();
      const pg = ctx.createRadialGradient(sx + dx - rx * 0.35, 269 + len + ry * 0.5, 2, sx + dx, 269 + len + ry, Math.max(rx, ry));
      pg.addColorStop(0, "rgba(255, 185, 118, 0.68)");
      pg.addColorStop(0.6, "rgba(176, 88, 42, 0.58)");
      pg.addColorStop(1, "rgba(74, 28, 12, 0.6)");
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.ellipse(sx + dx, 269 + len + ry, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255, 215, 165, 0.32)"; ctx.lineWidth = 1.2; ctx.stroke();
    }
  }

  const hearth = ctx.createLinearGradient(0, VIEW_H - 220, 0, VIEW_H);
  hearth.addColorStop(0, "rgba(255, 130, 45, 0)");
  hearth.addColorStop(1, `rgba(255, 148, 58, ${0.22 + 0.04 * Math.sin(t * 3.1)})`);
  ctx.fillStyle = hearth; ctx.fillRect(0, VIEW_H - 220, VIEW_W, 220);
  ctx.restore();
}

function drawWorkshopBackdrop(t) {
  const par = 0.20;
  const off = camX * par;
  const span = 350;
  const first = Math.floor(off / span) - 1;
  const last = Math.ceil((off + VIEW_W) / span) + 1;
  const bulbCols = ["#ff5c5c", "#ffd966", "#5ee887", "#7ad7ff"];

  ctx.save();
  ctx.fillStyle = "rgba(255, 196, 120, 0.03)";
  for (let sx = -((off * 0.6) % 52); sx < VIEW_W; sx += 52) ctx.fillRect(sx, 0, 22, VIEW_H);

  for (let k = first; k <= last; k++) {
    const bx = k * span + 32 - off;
    const bw = span - 64;
    if (Math.abs(k) % 2 === 0) {
      const cx = bx + bw * 0.5, cy = 245, rad = 68;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.clip();
      const ng = ctx.createLinearGradient(0, cy - rad, 0, cy + rad);
      ng.addColorStop(0, "#0a1636"); ng.addColorStop(1, "#2a4c82");
      ctx.fillStyle = ng; ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      for (let f = 0; f < 16; f++) {
        const fx = cx - rad + ((hash(k * 17 + f) * rad * 2 + t * 14) % (rad * 2));
        const fy = cy - rad + ((hash(k * 31 + f) * rad * 2 + t * 24) % (rad * 2));
        ctx.beginPath(); ctx.arc(fx, fy, 1.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      // Rayon lunaire doux entrant par la fenêtre ronde
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const beam = ctx.createLinearGradient(cx, cy, cx - 120, VIEW_H);
      beam.addColorStop(0, "rgba(180, 220, 255, 0.08)"); beam.addColorStop(1, "rgba(180, 220, 255, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(cx - 48, cy + 48); ctx.lineTo(cx + 48, cy + 48); ctx.lineTo(cx - 95, VIEW_H); ctx.lineTo(cx - 210, VIEW_H); ctx.closePath(); ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "#33100d"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - rad, cy); ctx.lineTo(cx + rad, cy); ctx.moveTo(cx, cy - rad); ctx.lineTo(cx, cy + rad); ctx.stroke();
    } else {
      // Étagères de jouets VARIÉES par travée (casse-noisette, cheval à bascule, boule à neige, train, cadeaux, ours)
      const bay = ((Math.floor(k / 2) % 3) + 3) % 3;
      for (let row = 0; row < 2; row++) {
        const sy = row === 0 ? 222 : 326;
        ctx.fillStyle = "rgba(42, 13, 10, 0.78)";
        rrect(bx + 16, sy, bw - 32, 10, 3); ctx.fill();
        const variant = (bay + row) % 3;
        if (variant === 0) {
          // Cadeaux empilés + train en bois + ours
          ctx.fillStyle = "rgba(195, 56, 46, 0.55)"; rrect(bx + 32, sy - 30, 30, 30, 3); ctx.fill();
          ctx.fillStyle = "rgba(255, 212, 98, 0.55)"; ctx.fillRect(bx + 45, sy - 30, 4, 30);
          ctx.fillStyle = "rgba(62, 152, 96, 0.52)"; rrect(bx + 94, sy - 24, 42, 20, 4); ctx.fill();
          ctx.fillStyle = "rgba(25, 10, 8, 0.7)";
          ctx.beginPath(); ctx.arc(bx + 104, sy - 3, 5, 0, Math.PI * 2); ctx.arc(bx + 126, sy - 3, 5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(155, 86, 42, 0.58)";
          ctx.beginPath(); ctx.arc(bx + 190, sy - 14, 13, 0, Math.PI * 2); ctx.arc(bx + 190, sy - 30, 9.5, 0, Math.PI * 2);
          ctx.arc(bx + 182, sy - 38, 4, 0, Math.PI * 2); ctx.arc(bx + 198, sy - 38, 4, 0, Math.PI * 2); ctx.fill();
        } else if (variant === 1) {
          // Casse-noisette + boule à neige lumineuse + pile de paquets bleus
          ctx.fillStyle = "rgba(205, 48, 56, 0.58)"; rrect(bx + 44, sy - 34, 18, 34, 3); ctx.fill();
          ctx.fillStyle = "rgba(32, 26, 36, 0.75)"; rrect(bx + 45, sy - 48, 16, 14, 2); ctx.fill();
          ctx.fillStyle = "rgba(180, 228, 255, 0.28)"; ctx.beginPath(); ctx.arc(bx + 122, sy - 20, 17, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(92, 46, 20, 0.7)"; rrect(bx + 108, sy - 7, 28, 7, 2); ctx.fill();
          ctx.fillStyle = "rgba(68, 135, 205, 0.52)"; rrect(bx + 178, sy - 26, 34, 26, 3); ctx.fill();
          ctx.fillStyle = "rgba(255, 212, 100, 0.55)"; ctx.fillRect(bx + 193, sy - 26, 4, 26);
        } else {
          // Cheval à bascule + bocaux de bonbons + tambour de Noël
          ctx.strokeStyle = "rgba(155, 92, 46, 0.65)"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(bx + 62, sy - 16, 22, 0.35, Math.PI - 0.35); ctx.stroke();
          ctx.fillStyle = "rgba(165, 96, 48, 0.6)"; rrect(bx + 48, sy - 28, 28, 14, 5); ctx.fill();
          ctx.fillStyle = "rgba(218, 62, 68, 0.58)"; rrect(bx + 126, sy - 26, 28, 26, 4); ctx.fill();
          ctx.fillStyle = "rgba(255, 224, 135, 0.6)"; ctx.fillRect(bx + 126, sy - 26, 28, 5);
          ctx.fillStyle = "rgba(255, 232, 200, 0.26)"; rrect(bx + 188, sy - 34, 24, 34, 6); ctx.fill();
        }
      }
    }
  }

  ctx.fillStyle = "rgba(38, 12, 8, 0.56)"; ctx.fillRect(0, 0, VIEW_W, 32);
  for (let k = first; k <= last; k++) {
    const px = k * span - off;
    ctx.fillRect(px - 11, 0, 22, VIEW_H);
    ctx.beginPath(); ctx.moveTo(px + 11, 32); ctx.lineTo(px + 58, 32); ctx.lineTo(px + 11, 82); ctx.closePath(); ctx.fill();
  }

  // Guirlandes chaleureuses avec halos lumineux généreux
  for (let k = first; k <= last; k++) {
    const x0 = k * span - off, x1 = x0 + span, y0 = 64, sag = 68;
    ctx.strokeStyle = "rgba(28, 12, 10, 0.78)"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) * 0.5, y0 + sag * 2, x1, y0); ctx.stroke();
    const bulbs = 7;
    for (let i = 1; i < bulbs; i++) {
      const u = i / bulbs;
      const bx = lerp(x0, x1, u);
      const by = y0 + 4 * u * (1 - u) * sag;
      const col = bulbCols[(Math.abs(k * 7 + i)) % bulbCols.length];
      const pulse = 0.76 + 0.24 * Math.sin(t * 2.8 + k * 2 + i * 1.1);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const g = ctx.createRadialGradient(bx, by + 5, 1, bx, by + 5, 38);
      g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.48 * pulse;
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by + 5, 38, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx, by + 5, 4.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.beginPath(); ctx.arc(bx - 1, by + 3.5, 1.3, 0, Math.PI * 2); ctx.fill();
    }
  }

  const hearth = ctx.createLinearGradient(0, VIEW_H - 210, 0, VIEW_H);
  hearth.addColorStop(0, "rgba(255, 130, 45, 0)");
  hearth.addColorStop(1, `rgba(255, 152, 58, ${0.22 + 0.04 * Math.sin(t * 2.9)})`);
  ctx.fillStyle = hearth; ctx.fillRect(0, VIEW_H - 210, VIEW_W, 210);
  ctx.restore();
}

function drawForestMoonbeams(t) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const off = camX * 0.22;
  const span = 310;
  const first = Math.floor(off / span) - 1;
  const last = Math.ceil((off + VIEW_W) / span) + 1;
  for (let k = first; k <= last; k++) {
    if (hash(k * 19.3) < 0.36) continue;
    const x = k * span + hash(k * 7.1) * 120 - off;
    const w = 95 + hash(k * 11.7) * 85;
    const pulse = 0.042 + 0.018 * Math.sin(t * 0.7 + k * 2.1);
    ctx.save();
    ctx.translate(x + 90, 0);
    ctx.rotate(0.28);
    const hg = ctx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
    hg.addColorStop(0, "rgba(180, 245, 225, 0)");
    hg.addColorStop(0.5, `rgba(190, 248, 232, ${pulse * 1.45})`);
    hg.addColorStop(1, "rgba(180, 245, 225, 0)");
    ctx.fillStyle = hg;
    ctx.fillRect(-w * 0.5, -40, w, VIEW_H + 120);
    ctx.restore();
  }
  ctx.restore();
}

// Silhouettes de château de pain d'épices VARIÉES (fini le copier-coller identique !)
function drawGingerbreadCastleSilhouette(t) {
  const par = 0.16;
  const off = camX * par;
  const span = 680;
  const first = Math.floor(off / span) - 1;
  const last = Math.ceil((off + VIEW_W) / span) + 1;
  ctx.save();
  for (let k = first; k <= last; k++) {
    const cx = k * span + 280 - off;
    const base = 585;
    const variant = ((k % 2) + 2) % 2;
    const towers = variant === 0
      ? [{ dx: -98, w: 46, h: 175, spire: 64 }, { dx: 0, w: 78, h: 258, spire: 98 }, { dx: 96, w: 48, h: 192, spire: 70 }]
      : [{ dx: -76, w: 58, h: 225, spire: 82 }, { dx: 68, w: 62, h: 240, spire: 88 }, { dx: 140, w: 38, h: 155, spire: 56 }];

    // Rempart + arche de sucre d'orge centrale
    const wallG = ctx.createLinearGradient(0, base - 140, 0, base + 20);
    wallG.addColorStop(0, "#63321e"); wallG.addColorStop(1, "#381814");
    ctx.fillStyle = wallG;
    ctx.fillRect(cx - 108, base - 126, 235, 156);
    ctx.fillStyle = "rgba(255, 240, 218, 0.58)";
    for (let bx = cx - 96; bx <= cx + 108; bx += 22) { rrect(bx, base - 134, 12, 10, 3); ctx.fill(); }

    for (const tw of towers) {
      const tx = cx + tw.dx - tw.w * 0.5;
      const ty = base - tw.h;
      const tg = ctx.createLinearGradient(tx, ty, tx + tw.w, ty);
      tg.addColorStop(0, "#4a2218"); tg.addColorStop(0.65, "#6e3820"); tg.addColorStop(1, "#87472a");
      ctx.fillStyle = tg; ctx.fillRect(tx, ty, tw.w, tw.h + 30);

      // Flèche conique + liseré de glaçage festonné + bonbon
      ctx.fillStyle = "#421b18";
      ctx.beginPath(); ctx.moveTo(tx - 8, ty + 2); ctx.lineTo(cx + tw.dx, ty - tw.spire); ctx.lineTo(tx + tw.w + 8, ty + 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255, 242, 220, 0.78)"; ctx.lineWidth = 3.2; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(tx - 8, ty + 2); ctx.lineTo(cx + tw.dx, ty - tw.spire); ctx.lineTo(tx + tw.w + 8, ty + 2); ctx.stroke();
      ctx.fillStyle = "rgba(255, 244, 224, 0.68)";
      for (let sx = tx - 4; sx < tx + tw.w + 2; sx += 11) { ctx.beginPath(); ctx.arc(sx + 5, ty + 3, 4.5, 0, Math.PI); ctx.fill(); }
      ctx.fillStyle = tw.h > 230 ? "#ffd65c" : "#e63946";
      ctx.beginPath(); ctx.arc(cx + tw.dx, ty - tw.spire - 4, 4.4, 0, Math.PI * 2); ctx.fill();

      const glow = 0.85 + 0.15 * Math.sin(t * 2 + k + tw.dx);
      const wy = ty + 42;
      const halo = ctx.createRadialGradient(cx + tw.dx, wy + 8, 2, cx + tw.dx, wy + 8, 28);
      halo.addColorStop(0, `rgba(255, 214, 120, ${0.42 * glow})`); halo.addColorStop(1, "rgba(255, 214, 120, 0)");
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx + tw.dx, wy + 8, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255, 228, 152, ${0.92 * glow})`;
      ctx.beginPath(); ctx.arc(cx + tw.dx, wy, 7.5, Math.PI, 0); ctx.lineTo(cx + tw.dx + 7.5, wy + 20); ctx.lineTo(cx + tw.dx - 7.5, wy + 20); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

// Mer de nuages crépusculaire indigo-lavande profonde (contraste maximal avec les plateformes blanches !)
function drawCloudSea(t) {
  const layers = [
    { par: 0.10, y: 486, colTop: "#6a6ea8", colMid: "#444880", colBot: "#292d5c", amp: 42, step: 78, seed: 4.1 },
    { par: 0.24, y: 572, colTop: "#8487bd", colMid: "#575c96", colBot: "#34396b", amp: 48, step: 92, seed: 12.7 },
  ];
  for (const ly of layers) {
    const off = camX * ly.par + t * (5 + ly.par * 14);
    const first = Math.floor(off / ly.step) - 2;
    const last = Math.ceil((off + VIEW_W) / ly.step) + 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-120, VIEW_H + 20);
    let prevX = first * ly.step - off;
    let prevY = ly.y - valueNoise1D(first * 0.42, ly.seed) * ly.amp;
    ctx.lineTo(prevX, prevY);
    for (let k = first + 1; k <= last; k++) {
      const cx = k * ly.step - off;
      const cy = ly.y - valueNoise1D(k * 0.42, ly.seed) * ly.amp;
      const midX = lerp(prevX, cx, 0.35 + hash(k * 13.7 + ly.seed) * 0.3);
      const puff = 14 + hash(k * 17.3 + ly.seed) * 32;
      ctx.quadraticCurveTo(midX, Math.min(prevY, cy) - puff, cx, cy);
      prevX = cx; prevY = cy;
    }
    ctx.lineTo(VIEW_W + 120, VIEW_H + 20);
    ctx.closePath();

    const g = ctx.createLinearGradient(0, ly.y - ly.amp - 32, 0, VIEW_H);
    g.addColorStop(0, ly.colTop); g.addColorStop(0.4, ly.colMid); g.addColorStop(1, ly.colBot);
    ctx.fillStyle = g; ctx.fill();

    // Fin liseré crépusculaire doux sur la crête des nuages lointains
    ctx.strokeStyle = "rgba(225, 224, 255, 0.35)"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.restore();
  }
}

// ---------- Forêt en parallaxe STRICTEMENT ancrée au sol ----------
function drawForestLayerAnchored(par, baseY, hillAmp, hillSeed, size, spacing, foliageCol, snowCol, shadowCol, trunkCol, t, density = 0.76, alpha = 1) {
  const off = camX * par;
  const first = Math.floor(off / spacing) - 2;
  const last = Math.ceil((off + VIEW_W) / spacing) + 2;
  for (let k = first; k <= last; k++) {
    if (hash(k * 11.7 + par * 213) > density) continue;
    const wx = k * spacing + hash(k * 5.3 + par * 91) * spacing * 0.68;
    const x = wx - off;
    const groundY = hillAmp > 0 ? getForestHillY(wx, baseY, hillAmp, hillSeed) + 6 : baseY + hash(k * 23.3) * 6;
    const h = size * (0.70 + hash(k * 19.1 + par * 47) * 0.60);
    const variant = Math.floor(hash(k * 37.9 + par * 17) * 5);
    const sway = Math.sin(t * 1.05 + k * 1.7 + par * 5) * 0.013;
    drawSpruce(x, groundY, h, variant, foliageCol, snowCol, shadowCol, trunkCol, sway, alpha);
  }
}

function drawBackground(theme, dt) {
  const t = performance.now() / 1000;
  updateShootingStar(dt);

  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, theme.sky[0]);
  g.addColorStop(0.55, theme.sky[1]);
  g.addColorStop(1, theme.sky[2] || theme.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const starOpacity = (theme.biome === "kitchen" || theme.biome === "workshop") ? 0 : 1;
  if (starOpacity > 0) {
    for (const s of stars) {
      const tw = 0.34 + 0.66 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      const sx = ((s.x - camX * 0.018) % VIEW_W + VIEW_W) % VIEW_W;
      ctx.globalAlpha = tw * starOpacity;
      ctx.fillStyle = s.col;
      if (s.cross) {
        ctx.fillRect(sx - s.r * 2.2, s.y - 0.5, s.r * 4.4, 1);
        ctx.fillRect(sx - 0.5, s.y - s.r * 2.2, 1, s.r * 4.4);
      }
      ctx.beginPath(); ctx.arc(sx, s.y, s.r * 0.65, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (shootingStar.active && starOpacity > 0.5) {
    const u = shootingStar.life / shootingStar.maxLife;
    const al = Math.sin(u * Math.PI);
    ctx.save();
    const sg = ctx.createLinearGradient(shootingStar.x, shootingStar.y, shootingStar.x - shootingStar.vx * 0.16, shootingStar.y - shootingStar.vy * 0.16);
    sg.addColorStop(0, `rgba(255, 252, 240, ${al * 0.9})`); sg.addColorStop(1, "rgba(255, 252, 240, 0)");
    ctx.strokeStyle = sg; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(shootingStar.x, shootingStar.y);
    ctx.lineTo(shootingStar.x - shootingStar.vx * 0.16, shootingStar.y - shootingStar.vy * 0.16); ctx.stroke();
    ctx.restore();
  }

  if (theme.aurora) drawAurora(theme.aurora, t);

  if (theme.biome !== "kitchen" && theme.biome !== "workshop") {
    drawMoon(theme.moon, t);
    drawSkyClouds(t, 0.032, 148, theme.biome === "clouds" ? 0.38 : 0.16);
  }

  if (theme.biome === "kitchen") { drawKitchenBackdrop(t); return; }
  if (theme.biome === "workshop") { drawWorkshopBackdrop(t); return; }

  const waterY = theme.water ? theme.water.y : VIEW_H;
  const m = theme.mountains;
  const f = theme.forest;
  const mSeed = m.seed || 1.7;
  const mSharp = m.sharp || 1.75;

  // Chaîne alpine lointaine (silhouette propre à chaque biome !)
  drawAlpineRange(0.06, Math.min(480, waterY - 10), 225, 0.0020, mSeed, mSharp, m.farLight, m.farShadow, m.snow, theme.mist, waterY + 6);

  // Niveau 10 : le Grand Sapin géant se dresse majestueusement au loin !
  if (theme.biome === "tree") drawGrandTreeSilhouette(t);

  // Chaîne alpine intermédiaire
  const midPts = drawAlpineRange(0.14, Math.min(542, waterY + 8), 152, 0.0029, mSeed + 6.7, mSharp * 0.92, m.midLight, m.midShadow, m.snow, theme.mist, waterY + 6);

  if (theme.biome === "castle") drawGingerbreadCastleSilhouette(t);
  if (theme.biome === "clouds") drawCloudSea(t);

  let chalets = null;
  if (theme.water) {
    // Rive boisée lointaine ancrée proprement sur le banc neigeux — ZÉRO sapin flottant dans l'eau !
    drawForestLayerAnchored(0.20, waterY + 2, 0, 0, 74, 86, f.far, f.farSnow, m.midShadow, "#151a26", t, 0.72, 0.88);
    if (theme.biome === "village") {
      chalets = getVisibleChalets(0.22, waterY);
      drawAlpineVillage(chalets, t, f.mid, f.midSnow);
    }
    drawAlpineWater(theme, t, midPts, chalets);
  } else if (theme.biome !== "clouds") {
    // Collines continues sous chaque couche de forêt (ZÉRO tronc suspendu dans le vide !)
    drawForestHill(0.24, 608, 36, f.farSnow, f.far, 3.3);
    drawForestLayerAnchored(0.24, 608, 36, 3.3, 124, 122, f.far, f.farSnow, m.midShadow, "#111c1a", t, 0.74, 0.90);
    if (theme.mist) {
      const hm = ctx.createLinearGradient(0, 490, 0, 670);
      hm.addColorStop(0, "rgba(0,0,0,0)"); hm.addColorStop(1, theme.mist);
      ctx.fillStyle = hm; ctx.fillRect(0, 490, VIEW_W, 180);
    }
    if (theme.biome === "forest") drawForestMoonbeams(t);
    drawForestHill(0.40, 682, 32, f.midSnow, f.mid, 9.7);
    drawForestLayerAnchored(0.40, 682, 32, 9.7, 168, 195, f.mid, f.midSnow, f.far, "#0c1514", t, 0.56, 0.94);
  }
}

// ---------- Météo stratifiée : couche milieu (DERRIÈRE les plateformes) + bokeh doux (DEVANT) ----------
const snowFlakes = Array.from({ length: 220 }, (_, i) => {
  const layer = i < 100 ? 0 : i < 188 ? 1 : 2;
  return {
    x: hash(i + 2000) * (VIEW_W + 40),
    y: hash(i + 3000) * VIEW_H,
    layer,
    r: [1.0, 1.9, 5.2][layer] * (0.75 + hash(i + 3500) * 0.5),
    v: [24, 54, 102][layer] * (0.8 + hash(i + 4000) * 0.4),
    ph: hash(i + 5000) * 6.28,
  };
});

function updateWeather(dt, theme) {
  const t = performance.now() / 1000;
  const ambient = theme ? theme.ambient : "snow";
  const isIndoor = ambient === "kitchenMotes" || ambient === "workshopSparkles";
  for (const f of snowFlakes) {
    if (isIndoor) {
      // Poussières dorées chaleureuses flottant doucement dans l'air intérieur (ZÉRO neige en intérieur !)
      f.y -= f.v * 0.18 * dt;
      f.x += Math.sin(t * 0.9 + f.ph) * 18 * dt;
      if (f.y < -12) { f.y = VIEW_H + 10; f.x = Math.random() * VIEW_W; }
    } else {
      f.y += f.v * dt;
      f.x += (Math.sin(t * 0.8 + f.ph) * 18 + 20 * (f.layer + 1) * 0.35) * dt;
      if (f.y > VIEW_H + 14) { f.y = -10; f.x = Math.random() * VIEW_W; }
    }
    f.x = ((f.x % (VIEW_W + 40)) + (VIEW_W + 40)) % (VIEW_W + 40);
  }
}

function drawWeatherLayer(theme, foreground) {
  const t = performance.now() / 1000;
  const density = theme && theme.snowDensity != null ? theme.snowDensity : 1;
  const ambient = theme ? theme.ambient : "snow";
  const isIndoor = ambient === "kitchenMotes" || ambient === "workshopSparkles";
  const count = Math.floor(snowFlakes.length * Math.min(1, density));

  ctx.save();
  for (let i = 0; i < count; i++) {
    const f = snowFlakes[i];
    if (foreground ? f.layer !== 2 : f.layer === 2) continue;
    const sx = ((f.x - camX * [0.06, 0.18, 0.45][f.layer]) % (VIEW_W + 40) + (VIEW_W + 40)) % (VIEW_W + 40) - 20;

    if (isIndoor) {
      const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.6 + f.ph));
      const rad = foreground ? f.r * 0.65 : f.r * 0.85;
      const col = ambient === "workshopSparkles" && i % 3 === 0 ? "255, 232, 155" : "255, 206, 128";
      const mg = ctx.createRadialGradient(sx, f.y, 0.2, sx, f.y, rad * 2.2);
      mg.addColorStop(0, `rgba(${col}, ${(foreground ? 0.42 : 0.62) * pulse})`);
      mg.addColorStop(1, `rgba(${col}, 0)`);
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(sx, f.y, rad * 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (foreground) {
      // Flocon bokeh très doux au premier plan
      const bg = ctx.createRadialGradient(sx, f.y, 0.4, sx, f.y, f.r);
      bg.addColorStop(0, "rgba(255,255,255,0.34)");
      bg.addColorStop(0.55, "rgba(230,244,255,0.14)");
      bg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(sx, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    } else {
      const sparkle = (ambient === "diamondDust" || ambient === "sparkles") ? (0.55 + 0.45 * Math.sin(t * 6 + f.ph)) : 1;
      ctx.globalAlpha = (f.layer === 0 ? 0.38 : 0.72) * sparkle;
      ctx.fillStyle = ambient === "sparkles" && i % 3 === 0 ? "#ffe7a3" : "#ffffff";
      ctx.beginPath(); ctx.arc(sx, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawSnow(dt, theme) {
  updateWeather(dt, theme);
  drawWeatherLayer(theme, false);
  drawWeatherLayer(theme, true);
}

function drawVignette(theme) {
  const vig = ctx.createRadialGradient(VIEW_W * 0.5, VIEW_H * 0.48, VIEW_W * 0.34, VIEW_W * 0.5, VIEW_H * 0.5, VIEW_W * 0.72);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, (theme && theme.vignette) || "rgba(4, 8, 20, 0.38)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// ---------- Décors posés sur les plateformes (éclairage réel au sol, variés par niveau !) ----------
function isNearHazard(px, py) {
  if (typeof hazards === "undefined" || !hazards) return false;
  for (const h of hazards) {
    if (Math.abs((h.x + h.w * 0.5) - px) < 76 && Math.abs((h.y + h.h) - py) < 60) return true;
  }
  if (typeof goal !== "undefined" && goal && Math.abs((goal.x + goal.w * 0.5) - px) < 120) return true;
  return false;
}

function drawIndoorCandleLantern(x, y, seed) {
  const t = performance.now() / 1000;
  const flick = 0.88 + 0.12 * Math.sin(t * 5.2 + seed);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const lg = ctx.createRadialGradient(x, y - 24, 3, x, y - 24, 72);
  lg.addColorStop(0, `rgba(255, 224, 130, ${0.52 * flick})`);
  lg.addColorStop(0.5, `rgba(255, 175, 72, ${0.18 * flick})`);
  lg.addColorStop(1, "rgba(255, 175, 72, 0)");
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(x, y - 24, 72, 0, Math.PI * 2); ctx.fill();
  // Flaque de lumière dorée sur le sol
  const pool = ctx.createRadialGradient(x, y + 1, 2, x, y + 1, 46);
  pool.addColorStop(0, `rgba(255, 220, 128, ${0.42 * flick})`);
  pool.addColorStop(1, "rgba(255, 200, 96, 0)");
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.ellipse(x, y + 1, 46, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "#5c3512"; rrect(x - 11, y - 6, 22, 6, 2); ctx.fill();
  ctx.fillStyle = "#fff2c2"; rrect(x - 8, y - 30, 16, 24, 2); ctx.fill();
  ctx.strokeStyle = "#8a561e"; ctx.lineWidth = 2; rrect(x - 8, y - 30, 16, 24, 2); ctx.stroke();
  ctx.fillStyle = "#6e3f14"; ctx.beginPath(); ctx.moveTo(x - 11, y - 30); ctx.lineTo(x, y - 40); ctx.lineTo(x + 11, y - 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffba33"; ctx.beginPath(); ctx.ellipse(x, y - 21, 3, 5.5 * flick, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawMiniGingerbreadHouse(x, y) {
  ctx.save();
  ctx.fillStyle = "#a35c24"; ctx.strokeStyle = "#5c2b0a"; ctx.lineWidth = 1.5;
  rrect(x - 20, y - 32, 40, 32, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#7a3b12";
  ctx.beginPath(); ctx.moveTo(x - 25, y - 30); ctx.lineTo(x, y - 54); ctx.lineTo(x + 25, y - 30); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "#fff8eb"; ctx.lineWidth = 4.2; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(x - 24, y - 31); ctx.lineTo(x, y - 54); ctx.lineTo(x + 24, y - 31); ctx.stroke();
  ctx.fillStyle = "#ffcf70";
  ctx.beginPath(); ctx.arc(x, y - 12, 6, Math.PI, 0); ctx.lineTo(x + 6, y); ctx.lineTo(x - 6, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e62633";
  ctx.beginPath(); ctx.arc(x - 12, y - 18, 3, 0, Math.PI * 2); ctx.arc(x + 12, y - 18, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawProp(kind, x, y, h, seed, biome = "village") {
  const t = performance.now() / 1000;
  const indoor = biome === "kitchen" || biome === "workshop";

  ctx.save();
  ctx.fillStyle = "rgba(14, 28, 56, 0.22)";
  ctx.beginPath(); ctx.ellipse(x, y + 1, kind === 0 ? 28 : 18, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  if (indoor && kind === 3) { drawIndoorCandleLantern(x, y, seed); return; }
  if (indoor && kind === 4) {
    if (biome === "workshop") { drawProp(1, x, y, h, seed, "village"); return; }
    drawMiniGingerbreadHouse(x, y); return;
  }
  if (indoor && kind === 0) {
    ctx.fillStyle = "#b82c34"; rrect(x - 10, y - 14, 20, 14, 3); ctx.fill();
    drawSpruce(x, y - 11, 56 + h * 22, Math.floor(h * 5), "#1d6e35", "#fff8ea", "#d4c2a5", "#4a2e1b", 0, 0.98);
    return;
  }

  switch (kind) {
    case 0: {
      const th = 78 + h * 44;
      const sway = Math.sin(t * 1.3 + seed) * 0.016;
      drawSpruce(x, y + 2, th, Math.floor(h * 5), "#16572e", "#f7fbff", "#a4c2de", "#4a2e1b", sway, 0.96);
      break;
    }
    case 1: {
      const s = 26 + h * 12;
      const palettes = [
        ["#d92638", "#941420", "#ffd65c"],
        ["#2478cc", "#154b87", "#fff2cc"],
        ["#25944c", "#14592c", "#e62633"],
        ["#9b3bc9", "#5c1d7d", "#ffd65c"],
      ];
      const [body, dark, rib] = palettes[Math.floor(h * 3.99)];
      const bx = x - s * 0.5, by = y - s;
      const bg = ctx.createLinearGradient(bx, by, bx + s, by);
      bg.addColorStop(0, body); bg.addColorStop(0.75, body); bg.addColorStop(1, dark);
      ctx.fillStyle = bg; rrect(bx, by, s, s, 3); ctx.fill();
      ctx.fillStyle = body; rrect(bx - 2, by - 2, s + 4, 8, 2); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(bx, by + 6, s, 2);
      ctx.fillStyle = rib; ctx.fillRect(x - 3, by - 2, 6, s + 2); ctx.fillRect(bx, by + s * 0.48, s, 5);
      ctx.strokeStyle = rib; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(x - 6, by - 6, 6, 3.8, -0.35, 0, Math.PI * 2); ctx.ellipse(x + 6, by - 6, 6, 3.8, 0.35, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = rib; ctx.beginPath(); ctx.arc(x, by - 4, 3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 2: {
      ctx.save(); ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(95, 16, 22, 0.45)"; ctx.lineWidth = 10.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 48); ctx.arc(x + 11, y - 48, 11, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = "#fff8f5"; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 48); ctx.arc(x + 11, y - 48, 11, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = "#df2434"; ctx.lineWidth = 8; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 48); ctx.arc(x + 11, y - 48, 11, Math.PI, 0); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 2, y - 2); ctx.lineTo(x - 2, y - 48); ctx.arc(x + 11, y - 48, 13, Math.PI, -0.4); ctx.stroke();
      ctx.fillStyle = "#f4f9ff"; ctx.beginPath(); ctx.ellipse(x, y + 1, 10, 3.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      break;
    }
    case 3: { // Lampadaire victorien : halo fondu + VRAIE flaque de lumière dorée sur la neige !
      const flick = 0.92 + 0.08 * Math.sin(t * 3.4 + seed);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      // Faisceau doux radial (fini le trapèze dur !)
      const softBeam = ctx.createRadialGradient(x, y - 62, 6, x, y - 34, 86);
      softBeam.addColorStop(0, `rgba(255, 226, 145, ${0.42 * flick})`);
      softBeam.addColorStop(0.5, `rgba(255, 198, 96, ${0.15 * flick})`);
      softBeam.addColorStop(1, "rgba(255, 190, 80, 0)");
      ctx.fillStyle = softBeam;
      ctx.beginPath(); ctx.arc(x, y - 48, 86, 0, Math.PI * 2); ctx.fill();

      // Flaque de lumière dorée projetée directement sur la neige au pied du lampadaire !
      const pool = ctx.createRadialGradient(x, y + 1, 3, x, y + 1, 58);
      pool.addColorStop(0, `rgba(255, 224, 132, ${0.46 * flick})`);
      pool.addColorStop(0.6, `rgba(255, 196, 92, ${0.18 * flick})`);
      pool.addColorStop(1, "rgba(255, 190, 80, 0)");
      ctx.fillStyle = pool;
      ctx.beginPath(); ctx.ellipse(x, y + 1, 58, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#222634";
      ctx.fillRect(x - 6, y - 8, 12, 8);
      ctx.fillRect(x - 2.5, y - 80, 5, 74);
      ctx.fillStyle = "#fff4c7";
      ctx.beginPath(); ctx.moveTo(x - 6, y - 78); ctx.lineTo(x - 8, y - 92); ctx.lineTo(x + 8, y - 92); ctx.lineTo(x + 6, y - 78); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#222634"; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = "#1c202c";
      ctx.beginPath(); ctx.moveTo(x - 11, y - 92); ctx.lineTo(x, y - 101); ctx.lineTo(x + 11, y - 92); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#f2f8ff";
      ctx.beginPath(); ctx.moveTo(x - 9, y - 93); ctx.quadraticCurveTo(x, y - 103, x + 9, y - 93); ctx.quadraticCurveTo(x, y - 95, x - 9, y - 93); ctx.fill();
      break;
    }
    default: { // Panneau Pôle Nord avec veinage bois & flèche rayée rouge/blanche peinte
      ctx.fillStyle = "#5c361e"; ctx.fillRect(x - 3, y - 58, 6, 58);
      ctx.fillStyle = "#85512c";
      ctx.beginPath(); ctx.moveTo(x - 19, y - 52); ctx.lineTo(x + 16, y - 52); ctx.lineTo(x + 25, y - 44);
      ctx.lineTo(x + 16, y - 36); ctx.lineTo(x - 19, y - 36); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#3d2211"; ctx.lineWidth = 1.4; ctx.stroke();
      // Veinage bois & petite flèche rouge/crème peinte
      ctx.fillStyle = "#d92534"; ctx.fillRect(x - 13, y - 46, 22, 4);
      ctx.fillStyle = "#fff5e6"; ctx.fillRect(x - 13, y - 46, 6, 4); ctx.fillRect(x - 1, y - 46, 6, 4);
      ctx.fillStyle = "#f5faff"; ctx.beginPath(); ctx.ellipse(x, y - 53, 18, 3.5, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#1e7a3c"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y - 24, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#e62633"; ctx.beginPath(); ctx.arc(x, y - 17, 2.6, 0, Math.PI * 2); ctx.fill();
      break;
    }
  }
}

// ---------- Glaçons en grappes organiques fusionnées (fini les triangles en papier !) ----------
function drawIcicleClusters(x, y, w, step, seedMul, alpha = 0.90) {
  for (let sx = x + 18; sx < x + w - 18; sx += step) {
    if (hash(sx * seedMul) < 0.34) continue;
    const members = hash(sx * 2.3) > 0.45 ? 2 : 3;
    for (let m = 0; m < members; m++) {
      const ox = (m - (members - 1) * 0.5) * 6.5;
      const ih = (m === 0 ? 15 : 9) + hash(sx * 1.37 + m * 17) * (m === 0 ? 18 : 11);
      const hw = (m === 0 ? 3.8 : 2.6) + hash(sx * 2.1 + m) * 1.4;
      const cx = sx + ox;
      const ig = ctx.createLinearGradient(cx - hw, y, cx + hw, y + ih);
      ig.addColorStop(0, `rgba(246, 253, 255, ${alpha})`);
      ig.addColorStop(0.45, `rgba(176, 228, 252, ${alpha * 0.88})`);
      ig.addColorStop(1, `rgba(110, 182, 228, ${alpha * 0.52})`);
      ctx.fillStyle = ig;
      ctx.beginPath();
      // Racine arrondie qui fusionne doucement dans la neige
      ctx.moveTo(cx - hw * 1.3, y - 2);
      ctx.quadraticCurveTo(cx - hw * 0.5, y + ih * 0.45, cx, y + ih);
      ctx.quadraticCurveTo(cx + hw * 0.5, y + ih * 0.45, cx + hw * 1.3, y - 2);
      ctx.closePath(); ctx.fill();
      // Reflet spéculaire cristallin
      ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.85})`;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx - hw * 0.25, y + 1); ctx.lineTo(cx, y + ih * 0.72); ctx.stroke();
    }
  }
}

function drawIcePlatform(r) {
  const t = performance.now() / 1000;
  ctx.save();
  rrect(r.x, r.y, r.w, r.h, 12);
  ctx.clip();

  const gr = ctx.createLinearGradient(0, r.y, 0, r.y + Math.min(r.h, 250));
  gr.addColorStop(0, "#dff8ff"); gr.addColorStop(0.14, "#7cccf0");
  gr.addColorStop(0.55, "#2b73a8"); gr.addColorStop(1, "#102b4a");
  ctx.fillStyle = gr; ctx.fillRect(r.x, r.y, r.w, r.h);

  ctx.fillStyle = "rgba(255,255,255,0.18)";
  for (let sx = r.x - 220; sx < r.x + r.w + 40; sx += 84) {
    ctx.beginPath();
    ctx.moveTo(sx, r.y + 260); ctx.lineTo(sx + 26, r.y + 260);
    ctx.lineTo(sx + 150, r.y); ctx.lineTo(sx + 124, r.y);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "rgba(225, 248, 255, 0.30)"; ctx.lineWidth = 1.2;
  for (let sx = r.x + 28; sx < r.x + r.w - 28; sx += 68) {
    const cy = r.y + 26 + hash(sx * 0.7) * 58;
    ctx.beginPath(); ctx.moveTo(sx, cy); ctx.lineTo(sx + 16, cy + 12); ctx.lineTo(sx + 28, cy + 7); ctx.stroke();
  }
  // Rim-light lunaire sur la falaise droite
  ctx.strokeStyle = "rgba(235, 252, 255, 0.45)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(r.x + r.w - 1, r.y + 10); ctx.lineTo(r.x + r.w - 1, r.y + r.h); ctx.stroke();
  ctx.restore();

  const topG = ctx.createLinearGradient(0, r.y - 2, 0, r.y + 11);
  topG.addColorStop(0, "#ffffff"); topG.addColorStop(0.55, "#dff6ff"); topG.addColorStop(1, "#8bd4f5");
  ctx.fillStyle = topG; rrect(r.x - 2, r.y - 2, r.w + 4, 12, 6); ctx.fill();

  ctx.fillStyle = "#ffffff";
  const count = Math.max(2, Math.floor(r.w / 58));
  for (let i = 0; i < count; i++) {
    const a = Math.pow(0.5 + 0.5 * Math.sin(t * 2.8 + i * 2.1 + r.x * 0.03), 2);
    const sx = r.x + 20 + hash(r.x * 0.13 + i * 7) * Math.max(10, r.w - 40);
    ctx.globalAlpha = a * 0.95;
    ctx.fillRect(sx - 5, r.y + 1, 10, 1.4); ctx.fillRect(sx - 0.7, r.y - 3.5, 1.4, 10);
  }
  ctx.globalAlpha = 1;
  drawIcicleClusters(r.x, r.y + 9, r.w, 38, 0.91, 0.92);
}

// ---------- Terrain multi-matériaux biseauté (avec retombée latérale + AO + zéro neige dans l'atelier !) ----------
function drawGroundMaterial(r) {
  const mat = r.mat || "snowEarth";
  const t = performance.now() / 1000;

  ctx.save();
  rrect(r.x, r.y, r.w, r.h, 12);
  ctx.clip();

  const gr = ctx.createLinearGradient(0, r.y, 0, r.y + Math.min(r.h, 250));
  gr.addColorStop(0, r.c);
  gr.addColorStop(1, r.dark || "#1a2030");
  ctx.fillStyle = gr;
  ctx.fillRect(r.x, r.y, r.w, r.h);

  if (mat === "cookie") {
    // Grain de biscuit épicé fin et organique + bords dorés/caramélisés
    for (let tx = r.x + 12; tx < r.x + r.w - 10; tx += 22) {
      for (let row = 0; row < 4; row++) {
        const ty = r.y + 22 + row * 30 + hash(tx + row * 19) * 20;
        const rad = 0.9 + hash(tx * 1.3 + row) * 2.0;
        ctx.fillStyle = (row + Math.floor(tx)) % 3 === 0 ? "rgba(255, 215, 160, 0.14)" : "rgba(64, 24, 4, 0.24)";
        ctx.beginPath(); ctx.arc(tx + hash(row + tx) * 9, ty, rad, 0, Math.PI * 2); ctx.fill();
      }
    }
    const sideL = ctx.createLinearGradient(r.x, 0, r.x + 22, 0);
    sideL.addColorStop(0, "rgba(62, 22, 4, 0.48)"); sideL.addColorStop(1, "rgba(62, 22, 4, 0)");
    ctx.fillStyle = sideL; ctx.fillRect(r.x, r.y, 22, r.h);
    const sideR = ctx.createLinearGradient(r.x + r.w - 22, 0, r.x + r.w, 0);
    sideR.addColorStop(0, "rgba(62, 22, 4, 0)"); sideR.addColorStop(1, "rgba(62, 22, 4, 0.48)");
    ctx.fillStyle = sideR; ctx.fillRect(r.x + r.w - 22, r.y, 22, r.h);
  } else if (mat === "timber") {
    // Établi / parquet de l'atelier du Père Noël : planches chaleureuses, veines de bois, clous en laiton (ZÉRO NEIGE !)
    ctx.strokeStyle = "rgba(30, 10, 4, 0.52)"; ctx.lineWidth = 2;
    for (let py = r.y + 32; py < r.y + 240; py += 32) {
      ctx.beginPath(); ctx.moveTo(r.x, py); ctx.lineTo(r.x + r.w, py); ctx.stroke();
      // Veines subtiles du bois
      ctx.strokeStyle = "rgba(255, 196, 130, 0.06)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(r.x, py - 14); ctx.lineTo(r.x + r.w, py - 14); ctx.stroke();
      ctx.strokeStyle = "rgba(30, 10, 4, 0.52)"; ctx.lineWidth = 2;
    }
    // Joints verticaux décalés + clous en laiton
    ctx.fillStyle = "rgba(255, 212, 128, 0.45)";
    for (let px = r.x + 24; px < r.x + r.w - 16; px += 92) {
      ctx.beginPath();
      ctx.arc(px, r.y + 22, 2.2, 0, Math.PI * 2);
      ctx.arc(px + 44, r.y + 54, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mat === "ice") {
    // Glace arctique translucide : plans de fracture diagonaux + bulles d'air givrées (fini les fanions !)
    ctx.strokeStyle = "rgba(218, 248, 255, 0.24)"; ctx.lineWidth = 1.3;
    for (let sx = r.x + 18; sx < r.x + r.w - 18; sx += 58) {
      const cy = r.y + 24 + hash(sx * 0.7) * 72;
      ctx.beginPath();
      ctx.moveTo(sx, cy); ctx.lineTo(sx + 18, cy + 16); ctx.lineTo(sx + 38, cy + 9);
      ctx.moveTo(sx + 18, cy + 16); ctx.lineTo(sx + 10, cy + 34);
      ctx.stroke();
    }
    // Reflets glacés diagonaux doux + petites bulles emprisonnées
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    for (let sx = r.x - 120; sx < r.x + r.w + 40; sx += 110) {
      ctx.beginPath(); ctx.moveTo(sx, r.y + 220); ctx.lineTo(sx + 32, r.y + 220); ctx.lineTo(sx + 125, r.y); ctx.lineTo(sx + 93, r.y); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "rgba(235, 252, 255, 0.24)";
    for (let sx = r.x + 20; sx < r.x + r.w - 20; sx += 44) {
      ctx.beginPath(); ctx.arc(sx, r.y + 30 + hash(sx * 1.9) * 85, 1.5 + hash(sx) * 2.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (mat === "grandTree") {
    // Écorce de cèdre texturée + branches de sapin et guirlande festive (Niveau 10 : L'ascension du grand sapin !)
    ctx.strokeStyle = "rgba(18, 8, 4, 0.45)"; ctx.lineWidth = 2.2;
    for (let sx = r.x + 14; sx < r.x + r.w - 8; sx += 26) {
      ctx.beginPath();
      ctx.moveTo(sx, r.y + 10);
      ctx.quadraticCurveTo(sx + (hash(sx) - 0.5) * 10, r.y + 90, sx + (hash(sx + 3) - 0.5) * 8, r.y + 220);
      ctx.stroke();
    }
    // Touffes d'aiguilles vert sapin accrochées sous la neige
    ctx.fillStyle = "#195c34";
    for (let sx = r.x + 12; sx < r.x + r.w - 12; sx += 42) {
      ctx.beginPath(); ctx.ellipse(sx, r.y + 18, 22, 10, (hash(sx) - 0.5) * 0.3, 0, Math.PI * 2); ctx.fill();
    }
    // Guirlande lumineuse festive accrochée le long de la branche !
    ctx.strokeStyle = "rgba(255, 214, 96, 0.65)"; ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let sx = r.x + 10; sx < r.x + r.w - 10; sx += 64) {
      const nx = Math.min(r.x + r.w - 10, sx + 64);
      ctx.moveTo(sx, r.y + 16); ctx.quadraticCurveTo((sx + nx) * 0.5, r.y + 34, nx, r.y + 16);
    }
    ctx.stroke();
    const cols = ["#ff4a58", "#ffd54f", "#4be8be", "#59c4ff"];
    for (let sx = r.x + 42; sx < r.x + r.w - 20; sx += 64) {
      const col = cols[Math.floor(Math.abs(sx) / 64) % cols.length];
      const pulse = 0.72 + 0.28 * Math.sin(t * 3.5 + sx * 0.05);
      ctx.fillStyle = col; ctx.globalAlpha = pulse;
      ctx.beginPath(); ctx.arc(sx, r.y + 25, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (mat === "cloud") {
    // Nuages lumineux moelleux avec sous-ombres lavande douces
    for (let row = 0; row < 3; row++) {
      const sy = r.y + 26 + row * 42;
      ctx.fillStyle = row % 2 === 0 ? "rgba(255, 255, 255, 0.36)" : "rgba(115, 130, 190, 0.16)";
      ctx.beginPath(); ctx.moveTo(r.x, sy + 42); ctx.lineTo(r.x, sy);
      for (let sx = r.x; sx < r.x + r.w; sx += 48) {
        const nx = Math.min(r.x + r.w, sx + 48);
        const puff = 10 + hash(sx * 0.3 + row * 19) * 12;
        ctx.quadraticCurveTo((sx + nx) * 0.5, sy - puff, nx, sy);
      }
      ctx.lineTo(r.x + r.w, sy + 42); ctx.closePath(); ctx.fill();
    }
  } else {
    // Blocs de granit alpin facettés + crevasses sombres (fini les galets ovales uniformes !)
    for (let row = 0; row < 3; row++) {
      const sy = r.y + 24 + row * 44;
      let bx = r.x + (row % 2 ? -18 : 0);
      while (bx < r.x + r.w) {
        const bw = 46 + hash(bx * 0.17 + row * 31) * 44;
        const bh = 38 + hash(bx * 0.29 + row * 11) * 8;
        const shade = (hash(bx * 0.41 + row * 7) - 0.5) * 0.14;
        ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade * 0.6})` : `rgba(0,8,22,${-shade * 1.4})`;
        rrect(bx + 2, sy, bw - 4, bh - 4, 5); ctx.fill();
        ctx.strokeStyle = "rgba(0, 8, 22, 0.24)"; ctx.lineWidth = 1.2; ctx.stroke();
        bx += bw;
      }
    }
  }

  // Ombre d'occlusion ambiante douce sous la corniche + liseré lunaire sur le bord droit de la falaise
  const ao = ctx.createLinearGradient(0, r.y + 4, 0, r.y + 26);
  ao.addColorStop(0, "rgba(0, 6, 18, 0.42)"); ao.addColorStop(1, "rgba(0, 6, 18, 0)");
  ctx.fillStyle = ao; ctx.fillRect(r.x, r.y + 4, r.w, 22);

  // Bord droit légèrement éclairé par la lune, bord gauche légèrement ombré
  ctx.strokeStyle = "rgba(235, 246, 255, 0.26)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(r.x + r.w - 1, r.y + 10); ctx.lineTo(r.x + r.w - 1, r.y + r.h); ctx.stroke();
  ctx.strokeStyle = "rgba(0, 6, 18, 0.35)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(r.x + 1, r.y + 10); ctx.lineTo(r.x + 1, r.y + r.h); ctx.stroke();
  ctx.restore();

  // ---- Surface supérieure : moulure bois + guirlande dans l'Atelier, ou corniche neige/glaçage enveloppante ailleurs ----
  if (mat === "timber") {
    // Moulure d'établi en chêne poli + fine guirlande de sapin & dorure (ZÉRO neige en intérieur !)
    const topG = ctx.createLinearGradient(0, r.y - 4, 0, r.y + 12);
    topG.addColorStop(0, "#e6a45c"); topG.addColorStop(0.55, "#b56a2c"); topG.addColorStop(1, "#5c2c0e");
    ctx.fillStyle = topG;
    rrect(r.x - 4, r.y - 4, r.w + 8, 15, 5); ctx.fill();
    ctx.strokeStyle = "#3d1b07"; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = "rgba(255, 236, 190, 0.38)";
    ctx.fillRect(r.x + 2, r.y - 2, r.w - 4, 2.5);
    return;
  }

  // Corniche de neige / glaçage royal qui ENVELOPPE doucement les coins gauche & droit de la falaise !
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(r.x - 4, r.y + 16);
  ctx.quadraticCurveTo(r.x - 5, r.y - 5, r.x + 10, r.y - 5);
  for (let sx = r.x + 20; sx < r.x + r.w - 14; sx += 36) {
    const lift = (hash(sx * 0.31) - 0.5) * 2.2;
    ctx.lineTo(sx, r.y - 5 + lift);
  }
  ctx.lineTo(r.x + r.w - 10, r.y - 5);
  ctx.quadraticCurveTo(r.x + r.w + 5, r.y - 5, r.x + r.w + 4, r.y + 16);
  // Retombée latérale droite naturelle
  ctx.quadraticCurveTo(r.x + r.w - 2, r.y + 19, r.x + r.w - 6, r.y + 10);
  // Retombée inférieure organique
  for (let sx = r.x + r.w - 6; sx > r.x + 6; sx -= 28) {
    const nextX = Math.max(r.x + 6, sx - 28);
    const midX = (sx + nextX) * 0.5;
    const hang = 8 + hash(midX * 0.19) * 12;
    const pinch = 5 + hash(nextX * 0.27) * 5;
    ctx.quadraticCurveTo(midX, r.y + hang, nextX, r.y + pinch);
  }
  // Retombée latérale gauche naturelle
  ctx.quadraticCurveTo(r.x + 2, r.y + 19, r.x - 4, r.y + 16);
  ctx.closePath();

  const sg = ctx.createLinearGradient(0, r.y - 6, 0, r.y + 18);
  sg.addColorStop(0, "#ffffff");
  sg.addColorStop(0.55, r.top || "#f5faff");
  sg.addColorStop(1, r.topShadow || "#b6cde6");
  ctx.fillStyle = sg; ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.88)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(r.x + 8, r.y - 4); ctx.lineTo(r.x + r.w - 8, r.y - 4); ctx.stroke();

  if (mat === "cookie") {
    const sprCols = ["#e62633", "#2fb35a", "#ffd24a", "#52b2ff"];
    for (let sx = r.x + 18; sx < r.x + r.w - 18; sx += 32) {
      if (hash(sx * 0.43) < 0.35) continue;
      const sy = r.y + 1 + hash(sx * 0.71) * 6;
      const ang = (hash(sx * 0.91) - 0.5) * 1.4;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
      ctx.fillStyle = sprCols[Math.floor(hash(sx * 1.23) * sprCols.length)];
      rrect(-3, -1.2, 6, 2.4, 1.2); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();

  if (mat !== "cookie" && mat !== "cloud") {
    drawIcicleClusters(r.x, r.y + 12, r.w, 46, 0.71, 0.86);
  }
}

function drawPlatform(r) {
  const biome = (typeof level !== "undefined" && level && level.theme) ? level.theme.biome : "village";
  if (r.ground && r.ice) {
    drawIcePlatform(r);
  } else if (r.ground) {
    if (r.w >= 300) {
      const n = r.w > 500 ? 3 : 2;
      const seedOff = (r.seed || 1) * 37.3;
      for (let i = 0; i < n; i++) {
        const hx = hash(r.x * 0.013 + i * 17 + seedOff);
        const hk = hash(r.x * 0.031 + i * 5 + seedOff * 1.7);
        const hh = hash(r.x * 0.07 + i + seedOff * 0.5);
        if (hx < 0.16) continue;
        const px = r.x + 56 + hx * (r.w - 112);
        if (isNearHazard(px, r.y)) continue;
        drawProp(Math.floor(hk * 5), px, r.y - 2, hh, r.x * 0.01 + i * 3 + seedOff, biome);
      }
    }
    drawGroundMaterial(r);
  } else {
    // Plateforme sucre d'orge 3D cylindrique + neige sculptée qui épouse la courbe (fini la barre blanche flottante !)
    ctx.save();
    ctx.fillStyle = "rgba(0, 6, 18, 0.30)";
    rrect(r.x + 2, r.y + 5, r.w, r.h, 12); ctx.fill();

    ctx.beginPath(); rrect(r.x, r.y, r.w, r.h, 12); ctx.clip();
    ctx.fillStyle = "#fff9f5"; ctx.fillRect(r.x, r.y, r.w, r.h);

    ctx.fillStyle = r.c;
    for (let sx = r.x - r.h; sx < r.x + r.w + 10; sx += 26) {
      ctx.beginPath();
      ctx.moveTo(sx, r.y + r.h); ctx.lineTo(sx + 13, r.y + r.h);
      ctx.lineTo(sx + 13 + r.h, r.y); ctx.lineTo(sx + r.h, r.y);
      ctx.closePath(); ctx.fill();
    }

    // Reflet de glaçage sucré cylindrique brillant + ombre inférieure
    const cyl = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    cyl.addColorStop(0, "rgba(255,255,255,0.58)");
    cyl.addColorStop(0.24, "rgba(255,255,255,0.18)");
    cyl.addColorStop(0.62, "rgba(0,0,0,0)");
    cyl.addColorStop(1, "rgba(18, 6, 22, 0.42)");
    ctx.fillStyle = cyl; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.restore();

    ctx.strokeStyle = "rgba(45, 12, 18, 0.36)"; ctx.lineWidth = 1.2;
    rrect(r.x, r.y, r.w, r.h, 12); ctx.stroke();

    // Petit nappage de neige douce qui épouse naturellement les extrémités arrondies
    if (biome !== "workshop") {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(r.x + 2, r.y + 6);
      ctx.quadraticCurveTo(r.x + 4, r.y - 3, r.x + 14, r.y - 3);
      ctx.lineTo(r.x + r.w - 14, r.y - 3);
      ctx.quadraticCurveTo(r.x + r.w - 4, r.y - 3, r.x + r.w - 2, r.y + 6);
      for (let sx = r.x + r.w - 6; sx > r.x + 6; sx -= 22) {
        const nx = Math.max(r.x + 6, sx - 22);
        const hang = 4 + hash(sx * 0.41) * 5;
        ctx.quadraticCurveTo((sx + nx) * 0.5, r.y + hang, nx, r.y + 2);
      }
      ctx.closePath();
      const ng = ctx.createLinearGradient(0, r.y - 3, 0, r.y + 8);
      ng.addColorStop(0, "#ffffff"); ng.addColorStop(1, "#c7ddf5");
      ctx.fillStyle = ng; ctx.fill();
      ctx.restore();
    }
  }

  if (mode === "endless" && r.stepped) {
    const gg = ctx.createLinearGradient(r.x, r.y - 4, r.x, r.y + 3);
    gg.addColorStop(0, "#fff2a6"); gg.addColorStop(1, "#e6a817");
    ctx.fillStyle = gg; rrect(r.x + 4, r.y - 4, r.w - 8, 4, 2); ctx.fill();
  }
}

// ---------- Grand Sapin d'arrivée ----------
function drawGoalTree(goal) {
  const t = performance.now() / 1000;
  const cx = goal.x + goal.w * 0.5;
  const base = goal.y + goal.h;

  ctx.save();
  const gl = ctx.createRadialGradient(cx, goal.y + 35, 10, cx, goal.y + 45, 175);
  gl.addColorStop(0, "rgba(255, 232, 145, 0.42)");
  gl.addColorStop(0.5, "rgba(255, 200, 95, 0.14)");
  gl.addColorStop(1, "rgba(255, 200, 95, 0)");
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, goal.y + 45, 175, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "rgba(10, 22, 42, 0.28)";
  ctx.beginPath(); ctx.ellipse(cx, base + 2, 54, 7, 0, 0, Math.PI * 2); ctx.fill();

  drawSpruce(cx, base + 2, goal.h * 1.24, 1, "#197836", "#f7fbff", "#a9c7e2", "#4e2e16", Math.sin(t * 1.1) * 0.008, 1);

  ctx.strokeStyle = "rgba(255, 215, 95, 0.85)"; ctx.lineWidth = 2.2;
  for (const [gy, gw] of [[goal.y + 22, 18], [goal.y + 52, 32], [goal.y + 84, 44]]) {
    ctx.beginPath(); ctx.moveTo(cx - gw, gy); ctx.quadraticCurveTo(cx, gy + 13, cx + gw, gy); ctx.stroke();
  }

  const ornaments = [
    [-16, 30, "#ff3b4a"], [14, 34, "#ffd54f"],
    [-26, 60, "#42b4ff"], [4, 58, "#ff3b4a"], [26, 64, "#5ef29a"],
    [-34, 92, "#ffd54f"], [-10, 95, "#ff3b4a"], [15, 92, "#42b4ff"], [34, 96, "#ffd54f"],
  ];
  for (let i = 0; i < ornaments.length; i++) {
    const [ox, oy, col] = ornaments[i];
    const lx = cx + ox, ly = goal.y + oy;
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.8 + i * 1.1);
    const og = ctx.createRadialGradient(lx, ly, 1, lx, ly, 14);
    og.addColorStop(0, col); og.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.42 * pulse; ctx.fillStyle = og;
    ctx.beginPath(); ctx.arc(lx, ly, 14, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(lx, ly, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath(); ctx.arc(lx - 1.4, ly - 1.4, 1.3, 0, Math.PI * 2); ctx.fill();
  }

  drawProp(1, cx - 28, base, 0.1, 1);
  drawProp(1, cx + 26, base, 0.4, 2);

  const sy = goal.y - 26;
  const starGlow = ctx.createRadialGradient(cx, sy, 2, cx, sy, 38);
  starGlow.addColorStop(0, "rgba(255, 248, 190, 0.9)");
  starGlow.addColorStop(0.5, "rgba(255, 212, 74, 0.35)");
  starGlow.addColorStop(1, "rgba(255, 212, 74, 0)");
  ctx.fillStyle = starGlow; ctx.beginPath(); ctx.arc(cx, sy, 38, 0, Math.PI * 2); ctx.fill();

  ctx.save(); ctx.translate(cx, sy); ctx.rotate(Math.sin(t * 1.5) * 0.08);
  const sg = ctx.createLinearGradient(-12, -14, 12, 14);
  sg.addColorStop(0, "#fff8c2"); sg.addColorStop(0.5, "#ffd43b"); sg.addColorStop(1, "#d98a16");
  ctx.fillStyle = sg; ctx.strokeStyle = "#8a5208"; ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? 6.5 : 16;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

// ---------- Pièces d'or & diamants ----------
function drawCoins(list) {
  const t = performance.now() / 1000;
  for (const c of list) {
    if (c.taken || c.x < camX - 40 || c.x > camX + VIEW_W + 40) continue;
    const bob = Math.sin(t * 3.2 + c.x * 0.045) * 3.5;
    const y = c.y + bob;
    if (c.v >= 5) {
      const pulse = 0.8 + 0.2 * Math.sin(t * 5 + c.x);
      const gl = ctx.createRadialGradient(c.x, y, 2, c.x, y, 36);
      gl.addColorStop(0, `rgba(145, 240, 255, ${0.65 * pulse})`); gl.addColorStop(1, "rgba(145, 240, 255, 0)");
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(c.x, y, 36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#59d5ff";
      ctx.beginPath(); ctx.moveTo(c.x, y - 15); ctx.lineTo(c.x + 13, y - 4); ctx.lineTo(c.x, y + 16); ctx.lineTo(c.x - 13, y - 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#c9f6ff";
      ctx.beginPath(); ctx.moveTo(c.x, y - 15); ctx.lineTo(c.x - 13, y - 4); ctx.lineTo(c.x - 2, y - 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath(); ctx.moveTo(c.x, y - 15); ctx.lineTo(c.x + 5, y - 4); ctx.lineTo(c.x - 2, y - 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#2297d1";
      ctx.beginPath(); ctx.moveTo(c.x + 13, y - 4); ctx.lineTo(c.x, y + 16); ctx.lineTo(c.x + 3, y - 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(c.x, y - 15); ctx.lineTo(c.x + 13, y - 4); ctx.lineTo(c.x, y + 16); ctx.lineTo(c.x - 13, y - 4); ctx.closePath(); ctx.stroke();
      continue;
    }

    const spin = Math.cos(t * 3.8 + c.x * 0.032);
    const wdt = Math.abs(spin) * 8.5 + 1.8;
    const gl = ctx.createRadialGradient(c.x, y, 1, c.x, y, 18);
    gl.addColorStop(0, "rgba(255, 224, 110, 0.28)"); gl.addColorStop(1, "rgba(255, 224, 110, 0)");
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(c.x, y, 18, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#a66c08";
    ctx.beginPath(); ctx.ellipse(c.x + (spin >= 0 ? 1.4 : -1.4), y, wdt + 1, 11, 0, 0, Math.PI * 2); ctx.fill();
    const cg = ctx.createLinearGradient(c.x - wdt, y - 10, c.x + wdt, y + 10);
    cg.addColorStop(0, "#fff2a8"); cg.addColorStop(0.5, "#ffd038"); cg.addColorStop(1, "#d99210");
    ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(c.x, y, wdt, 10, 0, 0, Math.PI * 2); ctx.fill();
    if (wdt > 4.2) {
      ctx.strokeStyle = "rgba(166, 108, 8, 0.55)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(c.x, y, wdt * 0.68, 6.8, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.beginPath(); ctx.ellipse(c.x - wdt * 0.28, y - 3.2, Math.max(1, wdt * 0.28), 3, -0.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCoinIcon(x, y, r = 10) {
  ctx.save();
  ctx.fillStyle = "#9e6606"; ctx.beginPath(); ctx.arc(x + 1, y + 1, r, 0, Math.PI * 2); ctx.fill();
  const cg = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  cg.addColorStop(0, "#fff2a6"); cg.addColorStop(0.5, "#ffd038"); cg.addColorStop(1, "#d48d0e");
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(158, 102, 6, 0.6)"; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#9e6606"; ctx.font = `bold ${Math.round(r * 1.05)}px Georgia, serif`; ctx.textAlign = "center";
  ctx.fillText("★", x, y + r * 0.38);
  ctx.restore();
}

// ---------- Dangers : cristaux de glace sculptés en grappes, ressorts festifs, bonhommes de neige ----------
function drawCrystalShard(cx, baseY, hw, h, lean = 0) {
  const tipX = cx + lean, tipY = baseY - h;
  const gL = ctx.createLinearGradient(cx - hw, tipY, cx, baseY);
  gL.addColorStop(0, "#ffffff"); gL.addColorStop(0.45, "#b3e8ff"); gL.addColorStop(1, "#4aa4de");
  ctx.fillStyle = gL;
  ctx.beginPath(); ctx.moveTo(cx - hw, baseY); ctx.lineTo(tipX, tipY); ctx.lineTo(cx + lean * 0.25, baseY); ctx.closePath(); ctx.fill();

  const gR = ctx.createLinearGradient(cx, tipY, cx + hw, baseY);
  gR.addColorStop(0, "#d8f4ff"); gR.addColorStop(0.55, "#4296d6"); gR.addColorStop(1, "#18528a");
  ctx.fillStyle = gR;
  ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.lineTo(cx + hw, baseY); ctx.lineTo(cx + lean * 0.25, baseY); ctx.closePath(); ctx.fill();

  ctx.strokeStyle = "#174b7d"; ctx.lineWidth = 1.15;
  ctx.beginPath(); ctx.moveTo(cx - hw, baseY); ctx.lineTo(tipX, tipY); ctx.lineTo(cx + hw, baseY); ctx.closePath(); ctx.stroke();
  // Éclat de cristal sur l'arête centrale
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(tipX, tipY + 1); ctx.lineTo(cx + lean * 0.25, baseY - 2); ctx.stroke();
}

function drawHazards(list) {
  const t = performance.now() / 1000;
  for (const h of list) {
    if (h.x + h.w < camX - 40 || h.x > camX + VIEW_W + 40) continue;
    if (h.type === "spike") {
      const count = Math.round(h.w / 26);
      for (let i = 0; i < count; i++) {
        const cx = h.x + i * 26 + 13;
        const by = h.y + h.h;
        ctx.fillStyle = "rgba(12, 32, 62, 0.30)";
        ctx.beginPath(); ctx.ellipse(cx, by + 1, 14, 3.8, 0, 0, Math.PI * 2); ctx.fill();
        // Grappe de 3 cristaux (2 éclats latéraux + pointe principale)
        drawCrystalShard(cx - 7, by, 5.5, h.h * 0.56, -3);
        drawCrystalShard(cx + 7, by, 5.5, h.h * 0.62, 3);
        drawCrystalShard(cx, by, 8.5, h.h, 0);
      }
    } else if (h.type === "spring") {
      const sq = Math.max(0, h.squash) / 0.22;
      const topY = h.y + 2 + sq * 9;
      ctx.fillStyle = "#1d733a"; rrect(h.x - 1, h.y + h.h - 6, h.w + 2, 6, 2); ctx.fill();
      ctx.strokeStyle = "#dce4ee"; ctx.lineWidth = 3.2; ctx.lineCap = "round";
      ctx.beginPath();
      const n = 4; ctx.moveTo(h.x + 6, h.y + h.h - 6);
      for (let i = 1; i <= n; i++) ctx.lineTo(h.x + (i % 2 ? h.w - 6 : 6), h.y + h.h - 6 - (h.h - 6 - (topY - h.y)) * i / n);
      ctx.stroke();
      const pg = ctx.createLinearGradient(0, topY - 6, 0, topY + 4);
      pg.addColorStop(0, "#ff4a58"); pg.addColorStop(1, "#b81422");
      ctx.fillStyle = pg; rrect(h.x - 3, topY - 5, h.w + 6, 8.5, 4); ctx.fill();
      ctx.fillStyle = "#ffd65c"; ctx.fillRect(h.x + h.w * 0.5 - 3, topY - 5, 6, 8.5);
      ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.fillRect(h.x + 1, topY - 4, h.w - 2, 2);
    } else if (h.type === "enemy" && h.alive) {
      drawSnowmanEnemy(h, t);
    }
  }
}

// ---------- Particules & VFX (double saut sucré-givré asymétrique, fini les 10 croix + !) ----------
const FX = (() => {
  const parts = [];
  const texts = [];

  function spawn(p) {
    if (parts.length > 360) parts.shift();
    parts.push(p);
  }

  function emitSnowPuff(x, y, count = 6, spreadVx = 80, upVy = 70, color = "#f4f9ff") {
    for (let i = 0; i < count; i++) {
      spawn({
        kind: "puff",
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * spreadVx * 2,
        vy: -Math.random() * upVy - 15,
        r: 2.5 + Math.random() * 4.2,
        life: 0, maxLife: 0.28 + Math.random() * 0.25,
        g: 180, color,
      });
    }
  }

  function emitDoubleJump(x, y) {
    // Onde givrée-dorée douce + bouffées de sucre glace asymétriques + poussière d'étoiles variée
    spawn({ kind: "ring", x, y, r: 8, maxR: 42, life: 0, maxLife: 0.30, color: "#fff4cf" });
    emitSnowPuff(x, y, 8, 105, 65, "#fff8e8");
    for (let i = 0; i < 11; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 115;
      spawn({
        kind: "dotGlow", x: x + (Math.random() - 0.5) * 16, y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd * 0.5 + 10,
        r: 1.8 + Math.random() * 2.8,
        life: 0, maxLife: 0.32 + Math.random() * 0.28,
        g: 110, color: i % 3 === 0 ? "#ffe07d" : "#ffffff",
      });
    }
  }

  function emitSparkle(x, y, color = "#ffd859", count = 9) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 125;
      spawn({
        kind: i % 3 === 0 ? "star" : "dotGlow", x, y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 35,
        r: 2.0 + Math.random() * 2.8,
        life: 0, maxLife: 0.34 + Math.random() * 0.26,
        g: 210, color: i % 3 === 0 ? "#ffffff" : color,
      });
    }
  }

  function emitCrumbs(x, y) {
    const cols = ["#c9823c", "#8f4e18", "#e3a864", "#ffffff", "#e62633"];
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 220;
      spawn({
        kind: "crumb", x, y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 120,
        r: 2.5 + Math.random() * 4,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 14,
        life: 0, maxLife: 0.55 + Math.random() * 0.4,
        g: 780, color: cols[i % cols.length],
      });
    }
  }

  function emitSnowmanBurst(x, y) {
    emitSnowPuff(x, y, 18, 170, 210, "#ffffff");
    spawn({ kind: "hat", x, y: y - 28, vx: (Math.random() - 0.5) * 160, vy: -310, rot: 0, vr: (Math.random() > 0.5 ? 1 : -1) * 9, life: 0, maxLife: 1.1, g: 820 });
    spawn({ kind: "carrot", x, y: y - 18, vx: (Math.random() > 0.5 ? 1 : -1) * 140, vy: -240, rot: 0, vr: 12, life: 0, maxLife: 0.95, g: 760 });
  }

  function emitSpringPop(x, y) {
    spawn({ kind: "ring", x, y, r: 6, maxR: 46, life: 0, maxLife: 0.3, color: "#ff6b78" });
    emitSparkle(x, y, "#ffd65c", 10);
  }

  function emitVictoryConfetti(x, y) {
    const cols = ["#ff3b4a", "#ffd54f", "#3be07b", "#59d5ff", "#ffffff"];
    for (let i = 0; i < 65; i++) {
      const a = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.1;
      const spd = 160 + Math.random() * 340;
      spawn({
        kind: "confetti", x, y: y - 40,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 120,
        w: 5 + Math.random() * 5, h: 3 + Math.random() * 3,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12,
        life: 0, maxLife: 1.4 + Math.random() * 1.1,
        g: 360, color: cols[i % cols.length],
      });
    }
  }

  function addText(x, y, text, color = "#ffd859") {
    texts.push({ x, y, text, color, life: 0, maxLife: 0.85 });
  }

  function clear() { parts.length = 0; texts.length = 0; }

  function update(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.maxLife) { parts.splice(i, 1); continue; }
      if (p.kind !== "ring") {
        p.vy += (p.g || 0) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === "confetti") p.vx *= 1 - 0.9 * dt;
        if (p.vr) p.rot += p.vr * dt;
      }
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      t.life += dt;
      t.y -= 48 * dt;
      if (t.life >= t.maxLife) texts.splice(i, 1);
    }
  }

  function drawWorld() {
    ctx.save();
    for (const p of parts) {
      const u = p.life / p.maxLife;
      const al = 1 - u * u;
      ctx.globalAlpha = al;
      if (p.kind === "puff") {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + u * 0.5), 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === "ring") {
        const rad = lerp(p.r, p.maxR, Math.sqrt(u));
        ctx.strokeStyle = p.color; ctx.lineWidth = 3.5 * (1 - u);
        ctx.beginPath(); ctx.ellipse(p.x, p.y, rad, rad * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === "dotGlow") {
        const s = p.r * (1 - u * 0.45);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === "star") {
        const s = p.r * (1 - u * 0.5);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - s * 1.4, p.y - 0.7, s * 2.8, 1.4);
        ctx.fillRect(p.x - 0.7, p.y - s * 1.4, 1.4, s * 2.8);
      } else if (p.kind === "crumb" || p.kind === "confetti") {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        if (p.kind === "crumb") ctx.fillRect(-p.r * 0.5, -p.r * 0.5, p.r, p.r * 0.85);
        else ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
        ctx.restore();
      } else if (p.kind === "hat") {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = "#1b1e26"; ctx.fillRect(-9, -2, 18, 4); ctx.fillRect(-6, -12, 12, 10);
        ctx.fillStyle = "#d92534"; ctx.fillRect(-6, -4, 12, 2.5);
        ctx.restore();
      } else if (p.kind === "carrot") {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = "#ff8519";
        ctx.beginPath(); ctx.moveTo(-5, -2.5); ctx.lineTo(7, 0); ctx.lineTo(-5, 2.5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    ctx.textAlign = "center";
    for (const ft of texts) {
      const u = ft.life / ft.maxLife;
      ctx.globalAlpha = u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8;
      ctx.font = "bold 19px Georgia, serif";
      ctx.strokeStyle = "rgba(10, 14, 28, 0.85)"; ctx.lineWidth = 3.5;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  return {
    emitSnowPuff, emitDoubleJump, emitSparkle, emitCrumbs,
    emitSnowmanBurst, emitSpringPop, emitVictoryConfetti,
    addText, clear, update, drawWorld,
  };
})();
