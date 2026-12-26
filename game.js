// Gingerbread Adventure - version web (Canvas, sans dépendance)
// Menu : 1 = Aventure (6 niveaux), 2 = Mode infini (score = plateformes foulées)
// Flèches / A-D = bouger, Espace / Haut / W = sauter (2x = double saut)
// Echap = menu. N = niveau suivant (test, aventure). index.html#3 = démarre au niveau 3.

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const SPEED = 300, ACCEL = 2000, FRICTION = 2400;
const ICE_ACCEL = 450, ICE_FRICTION = 150; // sur la glace : on démarre doucement et on glisse longtemps
const JUMP_VELOCITY = -640, GRAVITY = 1500, MAX_FALL = 900;
const COYOTE_TIME = 0.1, JUMP_BUFFER = 0.1;
const W = 32, H = 56; // taille de la hitbox

const ENDLESS_THEME = LEVELS[1].theme;

let mode = "menu";            // "menu" | "adventure" | "endless"
let levelIndex = 0;
let level, platforms, goal, spawn, checkpoint, gen;
let won = false, dead = false, camX = 0, score = 0;
let coins = [], coinCount = 0, coinTotal = 0, coinFlash = 0, hazards = [];
const bestCoins = JSON.parse(localStorage.getItem("gingerbreadCoins") || "{}");
let best = parseInt(localStorage.getItem("gingerbreadBest") || "0", 10);
const p = { floor: null, x: 0, y: 0, vx: 0, vy: 0, onFloor: false, jumpsLeft: 2, coyote: 0, buffer: 0, facing: 1 };
// Le Grinch qui nous poursuit (hitbox 40x60, coordonnées = coin haut-gauche)
const chaser = { x: 0, y: 0, w: 40, h: 60, speed: 100, vy: 0, onFloor: false, cool: 0 };
const CHASE_BEHIND = 450, CHASE_MAX_GAP = 900;

function resetChaser(x, y) { chaser.x = x - CHASE_BEHIND; chaser.y = y - 4; chaser.vy = 0; chaser.onFloor = false; }

function resetPlayer(x, y) {
  p.x = x; p.y = y; p.vx = p.vy = 0; p.jumpsLeft = 2; p.onFloor = false; p.coyote = 0; p.buffer = 0;
}

function loadLevel(i) {
  mode = "adventure";
  levelIndex = i;
  level = buildLevel(LEVELS[i]);
  platforms = level.platforms;
  hazards = level.hazards;
  coins = level.coins; coinTotal = level.coinTotal; coinCount = 0;
  goal = level.goal;
  spawn = level.spawn;
  checkpoint = { x: spawn.x, y: spawn.y };
  resetPlayer(spawn.x, spawn.y);
  chaser.speed = 100 + i * 15;   // plus rapide à chaque niveau (reste < vitesse du joueur)
  resetChaser(spawn.x, spawn.y);
  camX = 0; won = false;
}

function startEndless() {
  mode = "endless";
  gen = createGenerator({ seed: Math.floor(Math.random() * 100000) + 1, theme: ENDLESS_THEME }, true);
  gen.extend(2500);
  platforms = gen.plats;
  coins = gen.coins; coinCount = 0; coinTotal = 0; hazards = gen.hazards;
  platforms[0].stepped = true;           // la plateforme de départ ne compte pas
  level = { name: "Mode infini", theme: ENDLESS_THEME };
  goal = null;
  resetPlayer(100, 543);
  resetChaser(100, 543);
  chaser.speed = 110;
  camX = 0; score = 0; dead = false;
}

// Toute mort en aventure (chute, pics, Grinch, bonhomme de neige) : on recommence le niveau depuis le début
function respawn() { loadLevel(levelIndex); p.inv = 1; }

// Mort (pics, bonhomme de neige) : retour au point de reprise, ou fin de partie en mode infini
function killPlayer() {
  if (p.inv > 0) return;
  if (mode === "adventure") respawn();
  else {
    dead = true;
    if (score > best) { best = score; localStorage.setItem("gingerbreadBest", String(best)); }
  }
}

// Un bonhomme de neige nous percute : on recommence le niveau depuis le tout début
function restartFromStart() {
  if (p.inv > 0) return;
  if (mode === "adventure") { loadLevel(levelIndex); p.inv = 1; }
  else killPlayer();
}

function updateHazards(dt) {
  p.inv = (p.inv || 0) - dt;
  const pr = { x: p.x + 4, y: p.y + 4, w: W - 8, h: H - 8 };
  for (const h of hazards) {
    if (h.x + h.w < p.x - 600 || h.x > p.x + 900) continue;
    if (h.type === "spike") {
      if (rectHit(pr, { x: h.x + 5, y: h.y + 8, w: h.w - 10, h: h.h - 8 })) killPlayer();
    } else if (h.type === "spring") {
      h.squash -= dt;
      if (p.vy >= 0 && rectHit(pr, h) ) { p.vy = -950; p.jumpsLeft = 1; p.onFloor = false; h.squash = 0.2; }
    } else if (h.type === "enemy" && h.alive) {
      h.x += h.dir * 60 * dt;
      if (h.x < h.min) { h.x = h.min; h.dir = 1; } else if (h.x > h.max) { h.x = h.max; h.dir = -1; }
      if (rectHit(pr, h)) {
        if (p.vy > 0 && p.y + H - h.y < 30) {            // saut sur la tête : il est écrasé
          h.alive = false; p.vy = -520; p.jumpsLeft = 1;
          if (mode === "endless") score += 3; else coinFlash = 0.25;
        } else restartFromStart(); // touché de côté par un bonhomme de neige
      }
    }
  }
}

const rectHit = (a, r) => a.x < r.x + r.w && a.x + a.w > r.x && a.y < r.y + r.h && a.y + a.h > r.y;
const CHASE_AIR_SPEED = 280; // en l'air il avance vite pour franchir les trous

function chaserJump(v = JUMP_VELOCITY) {
  if (chaser.onFloor) { chaser.vy = v; chaser.onFloor = false; }
}

function relocateChaser() {
  // tombé dans un trou : on le replace sur la plateforme derrière nous
  let spot = null;
  for (const r of platforms) {
    if (r.x + r.w < p.x - 200 && (!spot || r.x > spot.x)) spot = r;
  }
  if (spot) { chaser.x = spot.x + spot.w - 80; chaser.y = spot.y - chaser.h - 2; }
  else resetChaser(checkpoint ? checkpoint.x : 100, 543);
  chaser.vy = 0; chaser.onFloor = false;
}

function updateChaser(dt) {
  if (mode === "endless") chaser.speed = Math.min(260, 110 + score * 2.5);
  const c = chaser;
  // Si on l'a dépassé (on est derrière lui), il est désorienté et ralenti
  c.dazed = p.x + W < c.x;
  const slow = c.dazed ? 0.35 : 1;
  const speed = (c.onFloor ? c.speed : Math.max(c.speed, CHASE_AIR_SPEED)) * slow;
  c.cool -= dt;

  // --- décisions : sauter les trous, les marches, et nous suivre en l'air ---
  if (c.onFloor) {
    const feet = c.y + c.h;
    const lookX = c.x + c.w + 20 + c.speed * 0.25;
    let ground = false;
    for (const r of platforms) {
      if (lookX >= r.x && lookX <= r.x + r.w && r.y >= feet - 140) { ground = true; break; }
    }
    const dx = p.x - c.x;
    const playerAbove = p.y + H < c.y + c.h - 10;
    if (!ground) chaserJump();                                   // trou devant
    else if (playerAbove && c.cool <= 0 && dx > -20 && dx < 90) { chaserJump(-430); c.cool = 1.5; } // petit saut pour nous attraper (moins haut que le tien)
  }

  // --- horizontal + murs (marches trop hautes) ---
  c.x += speed * dt;
  c.x = Math.max(c.x, p.x - CHASE_MAX_GAP);
  for (const r of platforms) {
    if (rectHit(c, r)) {
      c.x = r.x - c.w;
      if (c.onFloor) chaserJump();
    }
  }
  // --- vertical ---
  if (c.x + c.w <= 0) { c.y = 600 - c.h; c.vy = 0; c.onFloor = true; return; } // il arrive de hors-niveau (départ)
  c.vy = Math.min(c.vy + GRAVITY * dt, MAX_FALL);
  c.y += c.vy * dt;
  c.onFloor = false;
  for (const r of platforms) {
    if (rectHit(c, r)) {
      if (c.vy > 0) { c.y = r.y - c.h; c.onFloor = true; }
      else if (c.vy < 0) c.y = r.y + r.h;
      c.vy = 0;
    }
  }
  if (c.y > 1000) relocateChaser();

  // --- écrasé ? Atterrir sur sa tête le repousse et nous fait rebondir ---
  if (overlaps(p.x, p.y, c) && p.vy > 0 && p.y + H - c.y < 30) {
    c.x -= 350; c.cool = 1.5;
    p.vy = -480; p.jumpsLeft = 1;
    return;
  }
  // --- attrapé ? ---
  if (overlaps(p.x, p.y, c)) {
    if (mode === "adventure") respawn();
    else { dead = true; if (score > best) { best = score; localStorage.setItem("gingerbreadBest", String(best)); } }
  }
}

// --- Entrées ---
const keys = {};
let jumpPressed = false, jumpReleased = false, skipPressed = false;
let pressed = {}; // touches pressées depuis la dernière frame
const isJumpKey = k => k === "Space" || k === "ArrowUp" || k === "KeyW" || k === "Enter";
addEventListener("keydown", e => {
  if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
  if (!keys[e.code]) {
    pressed[e.code] = true;
    if (isJumpKey(e.code)) jumpPressed = true;
  }
  keys[e.code] = true;
});
addEventListener("keyup", e => {
  keys[e.code] = false;
  if (isJumpKey(e.code)) jumpReleased = true;
});

// --- Physique ---
function overlaps(x, y, r) {
  return x < r.x + r.w && x + W > r.x && y < r.y + r.h && y + H > r.y;
}
function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function nextLevel() { loadLevel(levelIndex < LEVELS.length - 1 ? levelIndex + 1 : 0); }

function update(dt) {
  const pr = pressed; pressed = {};

  if (mode === "menu") {
    if (pr.Digit1 || pr.Numpad1 || pr.Space || pr.Enter) loadLevel(0);
    else if (pr.Digit2 || pr.Numpad2) startEndless();
    jumpPressed = false; jumpReleased = false;
    return;
  }
  if (pr.Escape) { mode = "menu"; return; }

  if (mode === "adventure" && pr.KeyN) { nextLevel(); return; }
  if (won) {
    if (jumpPressed) nextLevel();
    jumpPressed = false; jumpReleased = false;
    return;
  }
  if (dead) {
    if (jumpPressed) startEndless();
    jumpPressed = false; jumpReleased = false;
    return;
  }

  p.coyote -= dt;
  // Quitter le sol sans sauter coûte le premier saut
  if (!p.onFloor && p.coyote <= 0 && p.jumpsLeft > 1) p.jumpsLeft = 1;
  if (p.onFloor) { p.coyote = COYOTE_TIME; p.jumpsLeft = 2; }

  p.buffer = jumpPressed ? JUMP_BUFFER : p.buffer - dt;
  jumpPressed = false;

  if (p.buffer > 0) {
    if (p.coyote > 0) { p.vy = JUMP_VELOCITY; p.jumpsLeft = 1; p.coyote = 0; p.buffer = 0; }
    else if (p.jumpsLeft > 0) { p.vy = JUMP_VELOCITY; p.jumpsLeft--; p.buffer = 0; }
  }
  if (jumpReleased && p.vy < -150) p.vy *= 0.5; // saut variable
  jumpReleased = false;

  const onIce = p.onFloor && p.floor && p.floor.ice;
  const dir = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  if (dir !== 0) {
    p.facing = dir;
    const target = dir * SPEED;
    const acc = onIce ? ICE_ACCEL : ACCEL;
    p.vx += Math.sign(target - p.vx) * Math.min(acc * dt, Math.abs(target - p.vx));
  } else {
    const fr = onIce ? ICE_FRICTION : FRICTION;
    p.vx -= Math.sign(p.vx) * Math.min(fr * dt, Math.abs(p.vx));
  }
  p.vy = Math.min(p.vy + GRAVITY * dt, MAX_FALL);

  // Axe X
  p.x += p.vx * dt;
  for (const r of platforms) {
    if (overlaps(p.x, p.y, r)) {
      if (p.vx > 0) p.x = r.x - W; else if (p.vx < 0) p.x = r.x + r.w;
      p.vx = 0;
    }
  }
  // Axe Y
  p.y += p.vy * dt;
  p.onFloor = false; p.floor = null;
  for (const r of platforms) {
    if (overlaps(p.x, p.y, r)) {
      if (p.vy > 0) {
        p.y = r.y - H; p.onFloor = true; p.floor = r;
        if (mode === "adventure") {
          if (r.ground && r.w >= 300) checkpoint = { x: r.x + 40, y: r.y - H - 1 };
        } else if (!r.stepped) { r.stepped = true; score++; } // +1 par nouvelle plateforme
      } else if (p.vy < 0) p.y = r.y + r.h;
      p.vy = 0;
    }
  }
  if (p.x < 0) { p.x = 0; p.vx = 0; }
  // pièces : ramassées au contact
  for (const c of coins) {
    if (c.taken) continue;
    const nx = clampNum(c.x, p.x, p.x + W), ny = clampNum(c.y, p.y, p.y + H);
    if ((c.x - nx) ** 2 + (c.y - ny) ** 2 < 16 * 16) {
      c.taken = true; coinCount += c.v; coinFlash = 0.25;
      if (mode === "endless") score += 2 * c.v;
    }
  }
  coinFlash -= dt;
  updateHazards(dt);
  updateChaser(dt);

  if (mode === "adventure") {
    if (p.x > level.endX - W) { p.x = level.endX - W; p.vx = 0; } // mur invisible
    if (p.y > 1000) respawn();
    if (overlaps(p.x, p.y, goal)) {
      won = true;
      if (coinCount > (bestCoins[levelIndex] || 0)) { bestCoins[levelIndex] = coinCount; localStorage.setItem("gingerbreadCoins", JSON.stringify(bestCoins)); }
    }
    const t = clampNum(p.x + W / 2 - canvas.width / 2, 0, level.endX - canvas.width);
    camX += (t - camX) * Math.min(1, 8 * dt);
  } else {
    // Infini : on génère devant, on supprime derrière, on meurt en tombant
    gen.extend(p.x + 2500);
    if (platforms.length > 80 && platforms[0].x + platforms[0].w < camX - 600) {
      platforms.shift();
      for (let i = coins.length - 1; i >= 0; i--) if (coins[i].x < camX - 800) coins.splice(i, 1);
      for (let i = hazards.length - 1; i >= 0; i--) if (hazards[i].x < camX - 800) hazards.splice(i, 1);
    }
    if (p.y > 1000) {
      dead = true;
      if (score > best) { best = score; localStorage.setItem("gingerbreadBest", String(best)); }
    }
    const t = Math.max(0, p.x - 400);
    camX += (t - camX) * Math.min(1, 8 * dt);
  }
}

// --- Rendu ---
function drawTree() { drawGoalTree(goal); }

const menuButtons = [
  { x: 360, y: 290, w: 560, h: 70, label: `Aventure (${LEVELS.length} niveaux)`, action: () => loadLevel(0) },
  { x: 360, y: 380, w: 560, h: 70, label: "Mode infini (meilleur score)", action: startEndless },
  ...LEVELS.map((_, i) => ({ x: 200 + i * 90, y: 520, w: 70, h: 60, label: String(i + 1), action: () => loadLevel(i) })),
];
const menuBtn = { x: 1170, y: 16, w: 94, h: 36 };
let mouse = { x: -1, y: -1 };
const hit = (b, m) => m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h;
function canvasPos(e) {
  const b = canvas.getBoundingClientRect();
  return { x: (e.clientX - b.left) * canvas.width / b.width, y: (e.clientY - b.top) * canvas.height / b.height };
}
canvas.addEventListener("mousemove", e => { mouse = canvasPos(e); });
canvas.addEventListener("mousedown", e => {
  const m = canvasPos(e);
  if (mode === "menu") { for (const b of menuButtons) if (hit(b, m)) { b.action(); return; } }
  else if (hit(menuBtn, m)) mode = "menu";
  else if (won || dead) jumpPressed = true;
});

function centerText(text, y, size, bold) {
  ctx.font = `${bold ? "bold " : ""}${size}px sans-serif`;
  ctx.fillText(text, canvas.width / 2, y);
}

function centerTextAt(text, x, y, size) {
  ctx.font = `${size}px sans-serif`;
  ctx.fillText(text, x, y);
}

function draw(dt) {
  ctx.textAlign = "center";
  if (mode === "menu") {
    drawBackground(ENDLESS_THEME, dt);
    drawSnow(dt);
    ctx.fillStyle = "#fff";
    centerText("Gingerbread Adventure", 190, 72, true);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    centerText("Fuis le Grinch !", 240, 28, false);
    for (const b of menuButtons) {
      ctx.fillStyle = hit(b, mouse) ? "#e62633" : "rgba(255,255,255,0.18)";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = "#fff";
      centerTextAt(b.label, b.x + b.w / 2, b.y + b.h / 2 + 12, b.h > 65 ? 34 : 28);
    }
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    centerText("Choisis un niveau :", 500, 22, false);
    ctx.fillStyle = "#ffd24a";
    centerText(`Record : ${best}`, 640, 28, false);
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    centerText("Flèches : bouger   Espace : sauter (x2)   Echap : menu   (ou clique)", 690, 20, false);
    return;
  }

  drawBackground(level.theme, dt);
  ctx.save();
  ctx.translate(-Math.round(camX), 0);
  for (const r of platforms) {
    if (r.x + r.w < camX - 10 || r.x > camX + canvas.width + 10) continue;
    drawPlatform(r);
  }
  drawHazards(hazards);
  drawCoins(coins);
  if (mode === "adventure") drawTree();
  drawChaser();
  drawPlayer();
  ctx.restore();
  drawSnow(dt);

  // Bouton menu + alerte quand le Grinch est hors écran derrière nous
  ctx.textAlign = "center";
  ctx.fillStyle = hit(menuBtn, mouse) ? "#e62633" : "rgba(255,255,255,0.2)";
  ctx.fillRect(menuBtn.x, menuBtn.y, menuBtn.w, menuBtn.h);
  ctx.fillStyle = "#fff"; centerTextAt("Menu", menuBtn.x + menuBtn.w / 2, menuBtn.y + 26, 20);
  if (chaser.x + chaser.w < camX) {
    const d = Math.round((p.x - chaser.x) / 50);
    ctx.fillStyle = "#ff4444"; ctx.textAlign = "left"; ctx.font = "bold 22px sans-serif";
    ctx.fillText(`◀ Grinch ${d} m`, 16, 360);
  }

  ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = "bold 24px sans-serif";
  if (mode === "adventure") {
    ctx.fillText(`Niveau ${levelIndex + 1}/${LEVELS.length} : ${level.name}`, 24, 40);
    const prog = clampNum(p.x / level.endX, 0, 1);
    ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(24, 54, 300, 8);
    ctx.fillStyle = "#ffd24a"; ctx.fillRect(24, 54, 300 * prog, 8);
    drawCoinIcon(34, 90); ctx.textAlign = "left"; ctx.fillStyle = coinFlash > 0 ? "#fff" : "#ffd24a"; ctx.font = "bold 24px sans-serif";
    ctx.fillText(`${coinCount} / ${coinTotal}`, 52, 98);
  } else {
    ctx.fillText(`Score : ${score}`, 24, 44);
    ctx.fillStyle = "#ffd24a"; ctx.font = "20px sans-serif";
    ctx.fillText(`Record : ${best}`, 24, 72);
    drawCoinIcon(34, 102); ctx.textAlign = "left"; ctx.fillStyle = coinFlash > 0 ? "#fff" : "#ffd24a"; ctx.font = "bold 24px sans-serif";
    ctx.fillText(`${coinCount}`, 52, 110);
  }

  ctx.textAlign = "center";
  if (won || dead) {
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    if (won) {
      const last = levelIndex === LEVELS.length - 1;
      centerText(last ? "Joyeux Noël ! Tu as gagné !" : "Niveau terminé !", 330, 64, true);
      ctx.fillStyle = "#ffd24a";
      centerText(`Pièces : ${coinCount} / ${coinTotal}` + (coinCount >= coinTotal ? "  ★ Toutes !" : `   (record ${bestCoins[levelIndex] || 0})`), 395, 32, false);
      ctx.fillStyle = "#fff";
      centerText(last ? "Espace : rejouer depuis le début" : "Espace : niveau suivant", 450, 28, false);
    } else {
      centerText("Tombé !", 300, 64, true);
      centerText(`Score : ${score}   (pièces : ${coinCount})`, 370, 40, false);
      ctx.fillStyle = "#ffd24a";
      centerText(score >= best && score > 0 ? "Nouveau record !" : `Record : ${best}`, 420, 28, false);
      ctx.fillStyle = "#fff";
      centerText("Espace : rejouer   Echap : menu", 480, 28, false);
    }
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  update(dt);
  draw(dt);
  requestAnimationFrame(loop);
}

const startLevel = parseInt(location.hash.slice(1), 10);
if (startLevel >= 1 && startLevel <= LEVELS.length) loadLevel(startLevel - 1);
requestAnimationFrame(loop);
